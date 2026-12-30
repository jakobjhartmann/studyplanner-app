"use client";

import { FileUp } from "lucide-react";
import { useRef, useState } from "react";
import { semesterAt } from "@/lib/domain/semester";
import { useI18n } from "@/lib/i18n";
import { BASE_PATH } from "@/lib/site";
import { startOwnPlan, updatePlan, useApp } from "@/lib/store";
import { extractText } from "@/lib/transcript/extract";
import { parseTranscript, planFromTranscript, type Transcript } from "@/lib/transcript/muenster";

type Step = { name: "choose"; error?: string } | { name: "reading" } | { name: "review"; transcript: Transcript; sample: boolean };

export function ImportDialog() {
  const { pack, today } = useApp();
  const { t } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState<Step>({ name: "choose" });

  const read = async (file: Blob, sample = false) => {
    setStep({ name: "reading" });
    try {
      const transcript = parseTranscript(pack, await extractText(file));
      setStep(
        transcript.recognized.length
          ? { name: "review", transcript, sample }
          : { name: "choose", error: t.transcript.nothing },
      );
    } catch {
      setStep({ name: "choose", error: t.transcript.unreadable });
    }
  };

  return (
    <>
      <button
        type="button"
        className="btn"
        onClick={() => {
          setStep({ name: "choose" });
          dialog.current?.showModal();
        }}
      >
        <FileUp size={16} aria-hidden /> {t.transcript.action}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="import-title"
        className="m-auto w-[min(34rem,calc(100vw-2rem))] rounded-[3px] p-6 text-ink backdrop:bg-ink/50"
      >
        <h2 id="import-title" className="text-xl font-bold">
          {t.transcript.action}
        </h2>
        {step.name === "review" ? (
          <Review
            transcript={step.transcript}
            onBack={() => setStep({ name: "choose" })}
            onAccept={() => {
              // The sample belongs to the demo and its frozen day. A real transcript starts a real plan.
              const current = semesterAt(step.sample ? today : new Date().toLocaleDateString("sv-SE"));
              const plan = planFromTranscript(step.transcript, current);
              if (step.sample) updatePlan(() => plan);
              else startOwnPlan(plan);
              dialog.current?.close();
            }}
          />
        ) : (
          <>
            <p className="mt-2 text-muted">
              {t.transcript.intro}
            </p>
            {step.name === "choose" && step.error && (
              <p role="alert" className="mt-3 rounded-[3px] bg-alert-soft p-3 text-[0.9375rem] text-alert">
                {step.error}
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <label className={`btn btn-primary focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-action ${step.name === "reading" ? "opacity-50" : "cursor-pointer"}`}>
                {step.name === "reading" ? t.transcript.reading : t.transcript.choose}
                <input
                  type="file"
                  accept="application/pdf"
                  className="sr-only"
                  disabled={step.name === "reading"}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void read(file);
                  }}
                />
              </label>
              <button
                type="button"
                className="btn"
                disabled={step.name === "reading"}
                onClick={async () => read(await (await fetch(`${BASE_PATH}/sample-transcript.pdf`)).blob(), true)}
              >
                {t.transcript.sample}
              </button>
              <button type="button" className="btn ml-auto" onClick={() => dialog.current?.close()}>
                {t.transcript.close}
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}

function Review({ transcript, onBack, onAccept }: { transcript: Transcript; onBack: () => void; onAccept: () => void }) {
  const { t, grade } = useI18n();
  const { recognized, unknown } = transcript;
  return (
    <>
      <p className="mt-2 text-muted">{t.transcript.found(recognized.length)}</p>
      <ul className="mt-4 max-h-72 divide-y divide-line overflow-y-auto border-y border-line text-[0.9375rem]">
        {recognized.map((r) => (
          <li key={r.module.id} className="flex justify-between gap-4 py-2 pr-2">
            <span>{r.module.name}</span>
            <span className="shrink-0 text-muted">
              {t.semester(r.semester)}, {r.failed ? t.plan.failed : r.grade ? grade(r.grade) : t.plan.passed}
            </span>
          </li>
        ))}
      </ul>
      {unknown.length > 0 && (
        <p className="mt-3 text-[0.9375rem] text-muted">{t.transcript.unknown(unknown.join(", "))}</p>
      )}
      <div className="mt-5 flex justify-between gap-3">
        <button type="button" className="btn" onClick={onBack}>
          {t.transcript.other}
        </button>
        <button type="button" className="btn btn-primary" onClick={onAccept}>
          {t.transcript.accept}
        </button>
      </div>
    </>
  );
}
