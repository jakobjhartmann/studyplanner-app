"use client";

import { AlertTriangle, ClipboardCopy, FileUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { BASE_PATH, REPO_URL } from "@/lib/site";
import { addOwnPack, useApp } from "@/lib/store";

type Copied = "prompt" | "errors" | "failed" | null;

/** Everything an AI needs in one text: who is asking, the instructions and the format. */
async function instructions(intro: string): Promise<string> {
  const [prompt, schema] = await Promise.all(
    ["studypack-prompt.md", "studypack.schema.json"].map(async (file) => {
      const response = await fetch(`${BASE_PATH}/${file}`);
      if (!response.ok) throw new Error(file);
      return response.text();
    }),
  );
  return `${intro}${prompt}\n## JSON schema\n\n\`\`\`json\n${schema.trim()}\n\`\`\`\n`;
}

export function AddDegree() {
  const { pack, packKey } = useApp();
  const { t } = useI18n();
  const [copied, setCopied] = useState<Copied>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [problem, setProblem] = useState<"nothing" | "cut" | undefined>();
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [pasted, setPasted] = useState("");
  const [university, setUniversity] = useState("");
  const [degree, setDegree] = useState("");

  const open = async (raw: string) => {
    setBusy(true);
    setErrors([]);
    setProblem(undefined);
    // The validator is only needed here, so it is not part of the regular download.
    const { readPack } = await import("@/lib/pack/read");
    const result = readPack(raw);
    if (!result.ok) {
      setErrors(result.errors);
      setProblem(result.problem);
    } else if (await addOwnPack(result.data)) setPasted("");
    else setErrors([t.programs.full]);
    setBusy(false);
  };

  const copy = async (what: "prompt" | "errors") => {
    try {
      await navigator.clipboard.writeText(what === "prompt" ? await instructions(`${t.programs.intro(university.trim(), degree.trim())}\n\n`) : `Fix these errors in the study pack:\n\n${errors.map((e) => `- ${e}`).join("\n")}`);
      setCopied(what);
    } catch {
      setCopied("failed");
    }
  };

  const [who, convert, load] = t.steps;
  return (
    <section aria-labelledby="add" className="scroll-mt-6">
      <h2 id="add" className="mb-3 text-xl font-bold">
        {t.programs.addTitle}
      </h2>
      <ol className="panel divide-y divide-line">
        <Step n={1} title={who[0]} text={who[1]}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-semibold">
              {t.programs.university}
              <input
                className="field w-full font-normal"
                autoComplete="organization"
                value={university}
                maxLength={80}
                placeholder={t.programs.universityExample}
                onChange={(e) => {
                  setUniversity(e.target.value);
                  setCopied(null);
                }}
              />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              {t.programs.degree}
              <input
                className="field w-full font-normal"
                value={degree}
                maxLength={120}
                placeholder={t.programs.degreeExample}
                onChange={(e) => {
                  setDegree(e.target.value);
                  setCopied(null);
                }}
              />
            </label>
          </div>
        </Step>
        <Step n={2} title={convert[0]} text={convert[1]}>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" className="btn btn-primary" onClick={() => void copy("prompt")}>
              <ClipboardCopy size={16} aria-hidden /> {copied === "prompt" ? t.programs.copied : t.programs.copy}
            </button>
            {copied === "failed" && <span className="text-[0.9375rem]">{t.programs.copyFailed}</span>}
            <a className="link text-[0.9375rem]" href={`${BASE_PATH}/studypack-prompt.md`}>
              {t.programs.copyLink}
            </a>
          </div>
          <p className="mt-3 text-sm text-muted">{t.programs.privacy}</p>
        </Step>
        <Step n={3} title={load[0]} text={load[1]}>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={async (e) => {
              e.preventDefault();
              setOver(false);
              const file = e.dataTransfer.files[0];
              if (file) await open(await file.text());
            }}
            className={`flex flex-wrap items-center gap-3 rounded-[3px] border-2 border-dashed p-4 ${over ? "border-action bg-action-soft" : "border-line"}`}
          >
            <label className="btn cursor-pointer focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-action">
              <FileUp size={16} aria-hidden /> {busy ? t.programs.checking : t.programs.choose}
              <input
                type="file"
                accept=".json,application/json,text/plain"
                className="sr-only"
                disabled={busy}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) await open(await file.text());
                }}
              />
            </label>
            <span className="text-muted">{t.programs.drop}</span>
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
          {packKey.startsWith("own/") && errors.length === 0 && (
            <div className="mt-4 rounded-[3px] bg-action-soft p-4 text-[0.9375rem]">
              <p className="font-bold">{t.programs.opened(pack.data.degree)}</p>
              <p className="mt-1">{t.programs.checked}</p>
              <Link href="#begin" className="btn btn-primary mt-3">
                {t.begin.action}
              </Link>
              {REPO_URL && (
                <a className="link ml-4 inline-block" href={`${REPO_URL}/blob/main/CONTRIBUTING.md`}>
                  {t.programs.share}
                </a>
              )}
            </div>
          )}
        </Step>
      </ol>
    </section>
  );
}

function Step({ n, title, text, children }: { n: number; title: string; text: string; children?: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 p-5">
      <span className="text-2xl leading-none font-bold text-action" aria-hidden>
        {n}
      </span>
      <div>
        <h3 className="text-lg leading-tight font-bold">{title}</h3>
        <p className="mt-1 text-muted">{text}</p>
        {children && <div className="mt-4">{children}</div>}
      </div>
    </li>
  );
}
