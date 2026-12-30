"use client";

import { FileUp } from "lucide-react";
import { useRef, useState } from "react";
import { DEMO_TODAY } from "@/lib/demo";
import { semesterLabel } from "@/lib/domain/semester";
import { formatGrade } from "@/lib/format";
import { updatePlan } from "@/lib/store";
import { extractText } from "@/lib/transcript/extract";
import { parseTranscript, planFromTranscript, type Transcript } from "@/lib/transcript/parse";
import type { SemesterId } from "@/lib/domain/types";

type Step = { name: "choose"; error?: string } | { name: "reading" } | { name: "review"; transcript: Transcript };

const CURRENT = (DEMO_TODAY.slice(0, 4) + "-2") as SemesterId;

export function ImportDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState<Step>({ name: "choose" });

  const read = async (file: Blob) => {
    setStep({ name: "reading" });
    try {
      const transcript = parseTranscript(await extractText(file));
      setStep(
        transcript.recognized.length
          ? { name: "review", transcript }
          : { name: "choose", error: "In dieser Datei stehen keine bekannten Module. Nimm das Datenblatt aus dem Prüfungsportal." },
      );
    } catch {
      setStep({ name: "choose", error: "Die Datei lässt sich nicht lesen. Wähle ein PDF, das nicht passwortgeschützt ist." });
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
        <FileUp size={16} aria-hidden /> Leistungsnachweis einlesen
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="import-title"
        className="m-auto w-[min(34rem,calc(100vw-2rem))] rounded-xl p-6 text-ink backdrop:bg-ink/50"
      >
        <h2 id="import-title" className="text-xl font-bold">
          Leistungsnachweis einlesen
        </h2>
        {step.name === "review" ? (
          <Review
            transcript={step.transcript}
            onBack={() => setStep({ name: "choose" })}
            onAccept={() => {
              updatePlan(() => planFromTranscript(step.transcript, CURRENT));
              dialog.current?.close();
            }}
          />
        ) : (
          <>
            <p className="mt-2 text-muted">
              Dein Datenblatt wird direkt in diesem Browser gelesen. Es wird nicht hochgeladen und nicht gespeichert.
            </p>
            {step.name === "choose" && step.error && (
              <p role="alert" className="mt-3 rounded-md bg-alert-soft p-3 text-[0.9375rem] text-alert">
                {step.error}
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <label className={`btn btn-primary focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-action ${step.name === "reading" ? "opacity-50" : "cursor-pointer"}`}>
                {step.name === "reading" ? "Wird gelesen …" : "PDF auswählen"}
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
                onClick={async () => read(await (await fetch("/beispiel-leistungsnachweis.pdf")).blob())}
              >
                Beispiel verwenden
              </button>
              <button type="button" className="btn ml-auto" onClick={() => dialog.current?.close()}>
                Schließen
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}

function Review({ transcript, onBack, onAccept }: { transcript: Transcript; onBack: () => void; onAccept: () => void }) {
  const { recognized, unknown } = transcript;
  return (
    <>
      <p className="mt-2 text-muted">{recognized.length} Module erkannt. Dein bisheriger Plan wird ersetzt, du kannst das rückgängig machen.</p>
      <ul className="mt-4 max-h-72 divide-y divide-line overflow-y-auto border-y border-line text-[0.9375rem]">
        {recognized.map((r) => (
          <li key={r.module.id} className="flex justify-between gap-4 py-2 pr-2">
            <span>{r.module.name}</span>
            <span className="shrink-0 text-muted">
              {semesterLabel(r.semester)}, {r.failed ? "nicht bestanden" : r.grade ? formatGrade(r.grade) : "bestanden"}
            </span>
          </li>
        ))}
      </ul>
      {unknown.length > 0 && (
        <p className="mt-3 text-[0.9375rem] text-muted">Nicht zugeordnet, bitte selbst ergänzen: {unknown.join(", ")}.</p>
      )}
      <div className="mt-5 flex justify-between gap-3">
        <button type="button" className="btn" onClick={onBack}>
          Andere Datei
        </button>
        <button type="button" className="btn btn-primary" onClick={onAccept}>
          Plan übernehmen
        </button>
      </div>
    </>
  );
}
