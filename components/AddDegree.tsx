"use client";

import { AlertTriangle, ClipboardCopy, FileText, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useClaude, useJob } from "@/lib/jobs";
import type { PackData } from "@/lib/pack/schema";
import { addOwnPack } from "@/lib/store";
import { extractPages } from "@/lib/transcript/extract";
import { FileDrop } from "./FileDrop";
import { ClaudeNotice } from "./ClaudeNotice";
import { JobProgress } from "./JobProgress";

type Kind = "handbook" | "regulations" | "statistics";
const KINDS: Kind[] = ["handbook", "regulations", "statistics"];

/** Turns the student's PDFs into a degree the app can work with. */
export function AddDegree({ onAdded }: { onAdded: (summary: string) => void }) {
  const { t, lang } = useI18n();
  const claude = useClaude();
  const job = useJob("pack");
  const { progress, clear } = job;
  const [university, setUniversity] = useState("");
  const [degree, setDegree] = useState("");
  const [files, setFiles] = useState<Record<Kind, File[]>>({ handbook: [], regulations: [], statistics: [] });
  const [full, setFull] = useState(false);
  const [unreadable, setUnreadable] = useState<string | null>(null);
  const running = progress?.state === "running";
  const stillMissing = [!university.trim() && t.programs.university, !degree.trim() && t.programs.degree, !files.handbook.length && t.programs.files.handbook[0]].filter(
    (v) => v !== false,
  );

  useEffect(() => {
    if (progress?.state !== "done") return;
    void addOwnPack(progress.data as PackData).then((stored) => {
      clear();
      if (stored) onAdded(progress.summary);
      else setFull(true);
    });
  }, [progress, clear, onAdded]);

  const send = async () => {
    setUnreadable(null);
    const form = new FormData();
    form.set("university", university);
    form.set("degree", degree);
    form.set("language", lang);
    for (const kind of KINDS) {
      for (const file of files[kind]) {
        const pages = await extractPages(file).catch(() => []);
        // A scan has pages without text. Claude Code could look at them, but only slowly and with mistakes.
        if (!pages.some((text) => text.trim())) return setUnreadable(file.name);
        form.append("files", file, `${t.programs.files[kind][0]}: ${file.name}`);
        form.append("texts", JSON.stringify(pages));
      }
    }
    void job.start(form);
  };

  return (
    <div className="grid gap-5" data-testid="add-degree">
      {running ? (
        <JobProgress progress={progress} onCancel={job.cancel} />
      ) : (
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t.programs.university} placeholder={t.programs.universityExample} value={university} onChange={setUniversity} />
            <Field label={t.programs.degree} placeholder={t.programs.degreeExample} value={degree} onChange={setDegree} />
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {KINDS.map((kind) => (
              <li key={kind} className="upload grid items-center gap-x-4 gap-y-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto]" data-kind={kind}>
                <div>
                  <p className="font-semibold">{t.programs.files[kind][0]}</p>
                  <p className="text-[0.9375rem] text-muted">{t.programs.files[kind][1]}</p>
                  {files[kind].map((file) => (
                    <p key={file.name} className="mt-1 flex items-center gap-2 text-[0.9375rem]">
                      <FileText size={16} aria-hidden className="shrink-0 text-action" />
                      <span className="truncate">{file.name}</span>
                      <button
                        type="button"
                        className="rounded-[2px] p-1 text-muted hover:text-ink"
                        aria-label={t.programs.removeFile(file.name)}
                        onClick={() => setFiles((f) => ({ ...f, [kind]: f[kind].filter((x) => x !== file) }))}
                      >
                        <X size={15} aria-hidden />
                      </button>
                    </p>
                  ))}
                </div>
                <FileDrop
                  label={t.programs.addFile}
                  accept="application/pdf"
                  multiple={kind === "statistics"}
                  onFiles={(added) => setFiles((f) => ({ ...f, [kind]: kind === "statistics" ? [...f[kind], ...added] : added }))}
                />
              </li>
            ))}
          </ul>
          {progress && <JobProgress progress={progress} onCancel={job.cancel} />}
          {unreadable && <JobProgress progress={{ state: "failed", reason: "unreadable", detail: unreadable }} onCancel={job.cancel} />}
          {full && (
            <p role="alert" className="font-semibold text-alert">
              {t.programs.full}
            </p>
          )}
          {claude === "missing" || claude === "old" ? (
            <ClaudeNotice claude={claude} />
          ) : (
            <div>
              <button type="submit" className="btn btn-primary" disabled={!claude || stillMissing.length > 0}>
                {t.programs.convert}
              </button>
              {stillMissing.length > 0 && <p className="mt-2 text-[0.9375rem]">{t.programs.stillMissing(stillMissing)}</p>}
              <p className="mt-2 max-w-[60ch] text-sm text-muted">{t.programs.duration}</p>
              <p className="mt-2 max-w-[60ch] text-sm text-muted">{t.programs.convertPrivacy}</p>
            </div>
          )}
        </form>
      )}
      {!running && <OtherAi university={university} degree={degree} onAdded={() => onAdded("")} />}
    </div>
  );
}

function Field({ label, value, placeholder, onChange }: { label: string; value: string; placeholder: string; onChange: (value: string) => void }) {
  return (
    <label className="grid gap-1 text-sm font-semibold">
      {label}
      <input className="field w-full font-normal" value={value} maxLength={120} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

/** Everything a chat needs in one text: who is asking, the instructions and the format. */
async function instructions(intro: string): Promise<string> {
  const [prompt, schema] = await Promise.all(
    ["studypack-prompt.md", "studypack.schema.json"].map(async (file) => {
      const response = await fetch(`/${file}`);
      if (!response.ok) throw new Error(file);
      return response.text();
    }),
  );
  return `${intro}\n\n${prompt}\n## JSON schema\n\n\`\`\`json\n${schema.trim()}\n\`\`\`\n`;
}

/** Without Claude Code: any chat, and the file it returns. */
function OtherAi({ university, degree, onAdded }: { university: string; degree: string; onAdded: () => void }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState<"prompt" | "errors" | "failed" | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [problem, setProblem] = useState<"nothing" | "cut" | undefined>();
  const [busy, setBusy] = useState(false);
  const [pasted, setPasted] = useState("");

  const open = async (raw: string) => {
    setBusy(true);
    setErrors([]);
    setProblem(undefined);
    // The validator is only needed here, so it is not part of the regular download.
    const { readPack } = await import("@/lib/pack/read");
    const result = readPack(raw);
    setBusy(false);
    if (!result.ok) {
      setErrors(result.errors);
      setProblem(result.problem);
    } else if (await addOwnPack(result.data)) onAdded();
    else setErrors([t.programs.full]);
  };

  const copy = async (what: "prompt" | "errors") => {
    try {
      const list = `Fix these errors in the study pack:\n\n${errors.map((e) => `- ${e}`).join("\n")}`;
      await navigator.clipboard.writeText(what === "prompt" ? await instructions(t.programs.intro(university.trim(), degree.trim())) : list);
      setCopied(what);
    } catch {
      setCopied("failed");
    }
  };

  return (
    <details className="border-t border-line pt-4">
      <summary className="font-semibold text-action">{t.programs.otherWay}</summary>
      <p className="mt-2 text-muted">{t.programs.otherWayText}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" className="btn" onClick={() => void copy("prompt")}>
          <ClipboardCopy size={16} aria-hidden /> {copied === "prompt" ? t.programs.copied : t.programs.copy}
        </button>
        <FileDrop
          label={busy ? t.programs.checking : t.programs.choose}
          accept=".json,application/json,text/plain"
          disabled={busy}
          onFiles={async ([file]) => open(await file.text())}
        />
        {copied === "failed" && (
          <span className="text-[0.9375rem]">
            {t.programs.copyFailed}{" "}
            <a className="link" href="/studypack-prompt.md">
              {t.programs.copyLink}
            </a>
          </span>
        )}
      </div>
      <details className="mt-3">
        <summary className="text-[0.9375rem] font-semibold text-action">{t.programs.paste}</summary>
        <textarea
          aria-label={t.programs.pasteLabel}
          className="field mt-2 h-36 w-full p-3 font-mono text-sm"
          spellCheck={false}
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
        />
        <button type="button" className="btn mt-2" disabled={busy || !pasted.trim()} onClick={() => void open(pasted)}>
          {t.programs.check}
        </button>
      </details>
      {errors.length > 0 && (
        <div role="alert" className="mt-4 rounded-[3px] bg-alert-soft p-4" data-testid="pack-errors">
          <p className="flex gap-2 font-bold text-alert">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden /> {problem ? t.programs[problem] : t.programs.errors(errors.length)}
          </p>
          <ul className="mt-2 grid max-h-64 gap-1.5 overflow-y-auto text-sm" lang="en">
            {errors.map((e) => (
              <li key={e} className="break-words">
                {e}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[0.9375rem]">{problem === "cut" ? t.programs.cutHint : t.programs.errorsHint}</p>
          <button type="button" className="btn mt-2" onClick={() => void copy("errors")}>
            <ClipboardCopy size={16} aria-hidden /> {copied === "errors" ? t.programs.copiedErrors : t.programs.copyErrors}
          </button>
        </div>
      )}
    </details>
  );
}
