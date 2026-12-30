"use client";

import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { semesterAt } from "@/lib/domain/semester";
import { useI18n } from "@/lib/i18n";
import { useClaude, useJob } from "@/lib/jobs";
import { startExample, startOwnPlan, useApp } from "@/lib/store";
import { answerSchema, fromAnswer, withoutName, withoutPersonalLines } from "@/lib/transcript/ai";
import { extractPages } from "@/lib/transcript/extract";
import { parseTranscript } from "@/lib/transcript/muenster";
import { agrees, ownModules, planFromTranscript, type Check, type Row, type Transcript } from "@/lib/transcript/transcript";
import { ClaudeNotice } from "./ClaudeNotice";
import { FileDrop } from "./FileDrop";
import { JobProgress } from "./JobProgress";

type Step =
  | { name: "choose"; error?: string }
  | { name: "reading" }
  | { name: "consent"; text: string; person: string }
  | { name: "review"; transcript: Transcript; sample: boolean };

/** From the PDF of the exam office to a plan. Nothing is taken over before the student has seen every line. */
export function TranscriptImport({ onDone }: { onDone: () => void }) {
  const { pack, packKey, plan, demo, hasPlan } = useApp();
  const { t } = useI18n();
  const claude = useClaude();
  const job = useJob(`transcript:${packKey}`);
  const { progress, clear } = job;
  const [step, setStep] = useState<Step>({ name: "choose" });
  const builtIn = pack.data.transcript === "muenster";

  const show = useCallback(
    (transcript: Transcript, sample = false) =>
      setStep(transcript.rows.length ? { name: "review", transcript, sample } : { name: "choose", error: t.transcript.nothing }),
    [t],
  );

  useEffect(() => {
    if (progress?.state !== "done") return;
    // The answer comes from outside React, and it is only used once.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    show(fromAnswer(pack, answerSchema.parse(progress.data)));
    clear();
  }, [progress, clear, pack, show]);

  const read = async (file: Blob, sample = false) => {
    setStep({ name: "reading" });
    try {
      const text = (await extractPages(file)).join("\n");
      if (builtIn) show(parseTranscript(pack, text), sample);
      else setStep(text.trim() ? { name: "consent", text: withoutPersonalLines(text), person: "" } : { name: "choose", error: t.transcript.nothing });
    } catch {
      setStep({ name: "choose", error: t.transcript.unreadable });
    }
  };

  if (progress && progress.state !== "done") {
    return (
      <div className="grid gap-3">
        <JobProgress progress={progress} onCancel={job.cancel} />
        {progress.state === "failed" && (
          <button type="button" className="btn justify-self-start" onClick={clear}>
            {t.transcript.other}
          </button>
        )}
      </div>
    );
  }

  if (step.name === "review") {
    return (
      <Review
        transcript={step.transcript}
        note={step.sample ? hasPlan && t.transcript.sampleTarget : hasPlan && t.transcript.keeps}
        onBack={() => setStep({ name: "choose" })}
        onAccept={(rows) => {
          // The sample belongs to the example and its frozen day. Only a real transcript changes a real plan.
          const today = (step.sample && pack.data.demo?.today) || new Date().toLocaleDateString("sv-SE");
          const next = planFromTranscript(pack, rows, semesterAt(today), demo || step.sample ? undefined : plan);
          (step.sample ? startExample : startOwnPlan)(next, ownModules(rows));
          onDone();
        }}
      />
    );
  }

  if (step.name === "consent") {
    // Taken out of what is shown, so what is on the screen is exactly what gets sent.
    const shown = withoutName(step.text, step.person);
    return (
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData();
          form.set("transcript", shown);
          form.set("modules", JSON.stringify(pack.modules.filter((m) => !pack.isOwn(m.id)).map(({ id, code, name, credits }) => ({ id, code, name, credits }))));
          void job.start(form);
          setStep({ name: "choose" });
        }}
      >
        <p>{t.transcript.askAi}</p>
        <label className="grid gap-1 text-sm font-semibold">
          {t.transcript.askAiName}
          <input
            name="person"
            className="field w-full font-normal"
            autoComplete="off"
            value={step.person}
            onChange={(e) => setStep({ ...step, person: e.target.value })}
          />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          {t.transcript.askAiLabel}
          <textarea
            className="field h-64 w-full p-3 font-mono text-[0.8125rem] font-normal"
            value={shown}
            spellCheck={false}
            onChange={(e) => setStep({ ...step, text: e.target.value })}
          />
        </label>
        <p className="text-[0.9375rem] text-muted">{t.transcript.askAiText}</p>
        <div className="flex flex-wrap justify-between gap-3">
          <button type="button" className="btn" onClick={() => setStep({ name: "choose" })}>
            {t.transcript.other}
          </button>
          <button type="submit" className="btn btn-primary" disabled={claude !== "ready" || !shown.trim()}>
            {t.transcript.askAiAction}
          </button>
        </div>
        {(claude === "missing" || claude === "old") && <ClaudeNotice claude={claude} />}
      </form>
    );
  }

  return (
    <div className="grid gap-3">
      <p className="text-muted">
        {builtIn ? `${t.transcript.whatMuenster} ${t.transcript.localOnly}` : t.transcript.what}
      </p>
      {step.name === "choose" && step.error && (
        <p role="alert" className="rounded-[3px] bg-alert-soft p-3 text-[0.9375rem] text-alert">
          {step.error}
        </p>
      )}
      <FileDrop
        primary
        label={step.name === "reading" ? t.transcript.reading : t.transcript.choose}
        hint={t.transcript.drop}
        accept="application/pdf"
        disabled={step.name === "reading"}
        onFiles={([file]) => void read(file)}
      />
      {builtIn && (
        <button
          type="button"
          className="link justify-self-start text-[0.9375rem]"
          data-testid="sample"
          disabled={step.name === "reading"}
          onClick={async () => read(await (await fetch("/sample-transcript.pdf")).blob(), true)}
        >
          {t.transcript.sample}
        </button>
      )}
    </div>
  );
}

function Compare({ label, check, format }: { label: string; check: Check; format: (n: number) => string }) {
  const { t } = useI18n();
  if (check.printed === null) return null;
  const same = agrees(check);
  return (
    <div className="border-t-2 border-ink pt-2">
      <dt className="font-semibold">{label}</dt>
      <dd className="mt-1 grid grid-cols-2 gap-3 text-[0.9375rem] text-muted">
        <span>
          <span className="block text-2xl leading-tight font-bold text-ink">{format(check.printed)}</span>
          {t.transcript.printed}
        </span>
        <span>
          <span className={`block text-2xl leading-tight font-bold ${same ? "text-ink" : "text-alert"}`}>{check.read === null ? "–" : format(check.read)}</span>
          {t.transcript.read}
        </span>
      </dd>
    </div>
  );
}

type ReviewProps = { transcript: Transcript; note: string | false; onBack: () => void; onAccept: (rows: Row[]) => void };

function Review({ transcript, note, onBack, onAccept }: ReviewProps) {
  const { pack } = useApp();
  const { t, text, title, titleLang, grade, number } = useI18n();
  const [rows, setRows] = useState(transcript.rows);
  const [skipped, setSkipped] = useState<string[]>([]);
  const checks = [agrees(transcript.credits), agrees(transcript.average)].filter((c) => c !== null);
  const verdict = checks.length === 0 ? "nothingPrinted" : checks.every(Boolean) ? "match" : "mismatch";
  const pending = useMemo(() => rows.filter((r) => r.status === "passed" && !r.counted).reduce((n, r) => n + r.module.credits, 0), [rows]);
  const own = new Set(ownModules(rows).map((m) => m.id));
  const setArea = (id: string, area: string) => {
    setSkipped((all) => (area ? all.filter((s) => s !== id) : [...all, id]));
    if (area) setRows((all) => all.map((r) => (r.module.id === id ? { ...r, module: { ...r.module, area } } : r)));
  };

  return (
    <div className="grid gap-4" data-testid="review" data-verdict={verdict}>
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        <Compare label={t.transcript.printedCredits} check={transcript.credits} format={number} />
        <Compare label={t.transcript.printedAverage} check={transcript.average} format={(n) => grade(n)} />
      </dl>
      <p className={`flex gap-2 font-semibold ${verdict === "mismatch" ? "text-alert" : ""}`}>
        {verdict === "match" && <CheckCircle2 size={19} aria-hidden className="mt-0.5 shrink-0 text-good" />}
        {verdict === "mismatch" && <AlertTriangle size={19} aria-hidden className="mt-0.5 shrink-0" />}
        {t.transcript[verdict]}
      </p>
      {pending > 0 && <p className="text-[0.9375rem] text-muted">{t.transcript.pending(pending)}</p>}
      {transcript.unread.length > 0 && (
        <div className="rounded-[3px] bg-alert-soft p-3 text-[0.9375rem]">
          <p className="font-semibold text-alert">{t.transcript.unread}</p>
          <ul className="mt-1">
            {transcript.unread.map((l, i) => (
              <li key={i} className="break-words">
                {l}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="max-h-[45vh] overflow-auto border-y border-line">
        <table className="w-full text-[0.9375rem]">
          <thead className="sticky top-0 bg-surface text-left text-sm text-muted">
            <tr>
              <th className="py-2 pr-3 font-semibold">{t.transcript.module}</th>
              <th className="py-2 pr-3 font-semibold max-sm:hidden">{t.transcript.semester}</th>
              <th className="py-2 pr-3 text-right font-semibold">{t.transcript.printedCredits}</th>
              <th className="py-2 text-right font-semibold">{t.transcript.result}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.module.id} data-row={r.module.id} data-tone={pack.tone(r.module.area)} className={`align-top ${skipped.includes(r.module.id) ? "opacity-45" : ""}`}>
                <td className="w-full py-2 pr-3">
                  <span className="flex gap-2.5">
                    <span aria-hidden className="swatch mt-1" />
                    <span className="min-w-0 hyphens-auto [overflow-wrap:anywhere]" lang={titleLang(r.module)}>
                      {title(r.module)}
                      <span className="block text-sm text-muted">
                        {own.has(r.module.id) ? (
                          <>
                            {t.transcript.own},{" "}
                            <select
                              className="max-w-44 truncate border-b border-edge bg-transparent"
                              aria-label={t.transcript.areaFor(title(r.module))}
                              value={skipped.includes(r.module.id) ? "" : r.module.area}
                              onChange={(e) => setArea(r.module.id, e.target.value)}
                            >
                              {pack.areas.map((a) => (
                                <option key={a.id} value={a.id}>
                                  {text(a.name)}
                                </option>
                              ))}
                              <option value="">{t.transcript.skip}</option>
                            </select>
                          </>
                        ) : (
                          text(pack.area(r.module.area).name)
                        )}
                      </span>
                    </span>
                  </span>
                </td>
                <td className="py-2 pr-3 whitespace-nowrap max-sm:hidden">{t.semester(r.semester)}</td>
                <td className="py-2 pr-3 text-right">{number(r.module.credits)}</td>
                <td className="min-w-20 py-2 text-right sm:whitespace-nowrap">
                  {r.status === "failed" ? (
                    <span className="font-semibold text-alert">{t.plan.failed}</span>
                  ) : r.status === "started" ? (
                    t.transcript.started
                  ) : (
                    <>
                      {r.grade === undefined ? t.plan.passed : grade(r.grade)}
                      {!r.counted && <span className="block text-sm text-muted">{t.plan.pending}</span>}
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" className="btn" onClick={onBack}>
          {t.transcript.other}
        </button>
        {note && <p className="text-sm text-muted">{note}</p>}
        <button type="button" className="btn btn-primary" onClick={() => onAccept(rows.filter((r) => !skipped.includes(r.module.id)))}>
          {t.transcript.accept}
        </button>
      </div>
    </div>
  );
}
