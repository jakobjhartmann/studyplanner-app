"use client";

import { AlertTriangle, LoaderCircle } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { Progress } from "@/lib/jobs";

/** What Claude Code is doing right now, or why it stopped. */
export function JobProgress({ progress, onCancel }: { progress: Progress; onCancel: () => void }) {
  const { t } = useI18n();
  if (progress.state === "running") {
    // Rendered again with every answer of the server, so the clock keeps up.
    // eslint-disable-next-line react-hooks/purity
    const minutes = Math.floor((Date.now() - progress.startedAt) / 60_000);
    return (
      <div className="rounded-[3px] bg-action-soft p-4" role="status" data-testid="job">
        <p className="flex items-center gap-2.5 font-semibold">
          <LoaderCircle size={18} aria-hidden className="shrink-0 animate-spin text-action" />
          {t.programs.stage[progress.stage]}
        </p>
        <p className="mt-1 text-[0.9375rem] text-muted">
          {[progress.pages > 0 && t.programs.pages(progress.pages), t.programs.elapsed(minutes)].filter(Boolean).join(", ")}
        </p>
        <p className="mt-2 text-[0.9375rem]">{t.programs.keepOpen}</p>
        <button type="button" className="btn mt-3" onClick={onCancel}>
          {t.programs.stop}
        </button>
      </div>
    );
  }
  if (progress.state === "done") return null;
  return (
    <div className="rounded-[3px] bg-alert-soft p-4" role="alert">
      <p className="flex gap-2 font-semibold text-alert">
        <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden /> {t.programs.failed[progress.reason] ?? t.programs.failed.claude}
      </p>
      {progress.detail && <p className="mt-2 max-h-40 overflow-y-auto text-sm break-words whitespace-pre-line">{progress.detail}</p>}
    </div>
  );
}
