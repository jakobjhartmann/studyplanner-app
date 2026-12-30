"use client";

import { FileUp, X } from "lucide-react";
import { useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { TranscriptImport } from "./TranscriptImport";

export function ImportDialog() {
  const { t } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  // A new key starts the import from the beginning.
  const [visit, setVisit] = useState(0);
  return (
    <>
      <button
        type="button"
        className="btn"
        onClick={() => {
          setVisit((n) => n + 1);
          dialog.current?.showModal();
        }}
      >
        <FileUp size={16} aria-hidden /> {t.transcript.action}
      </button>
      <dialog ref={dialog} aria-labelledby="import-title" className="m-auto w-[min(44rem,calc(100vw-1.5rem))] rounded-[3px] p-6 text-ink backdrop:bg-ink/50">
        <div className="mb-3 flex items-start justify-between gap-4">
          <h2 id="import-title" className="text-xl font-bold">
            {t.transcript.action}
          </h2>
          <button type="button" className="rounded-[2px] p-1 text-muted hover:text-ink" aria-label={t.transcript.close} onClick={() => dialog.current?.close()}>
            <X size={20} aria-hidden />
          </button>
        </div>
        {visit > 0 && <TranscriptImport key={visit} onDone={() => dialog.current?.close()} />}
      </dialog>
    </>
  );
}
