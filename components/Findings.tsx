"use client";

import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { Audit } from "@/lib/domain/audit";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/store";

export function Findings({ audit }: { audit: Audit }) {
  const { pack } = useApp();
  const { t } = useI18n();
  const missing = pack.total - audit.covered;
  return (
    <section aria-live="polite" aria-label={t.plan.findings} className="panel p-4" data-testid="findings" data-complete={audit.complete}>
      {audit.complete && audit.graduation ? (
        <div className="flex gap-3">
          <CheckCircle2 className="mt-0.5 shrink-0 text-action" size={22} aria-hidden />
          <div>
            <h2 className="text-lg leading-snug font-bold">{t.plan.done}</h2>
            <p className="mt-1 text-[0.9375rem] text-muted">{t.plan.doneText(pack.total, t.semester(audit.graduation))}</p>
          </div>
        </div>
      ) : (
        <>
          <h2 className="text-lg leading-snug font-bold">{missing > 0.01 ? t.plan.missing(missing) : t.plan.almost}</h2>
          <ul className="mt-3 grid gap-3">
            {audit.findings.map((f) => {
              const [title, detail] = t.finding(pack, f);
              return (
                <li key={`${f.kind}-${title}`} data-kind={f.kind} className="flex gap-2.5 text-[0.9375rem]">
                  <AlertTriangle className="mt-0.5 shrink-0 text-alert" size={17} strokeWidth={2.4} aria-hidden />
                  <div>
                    <p className="font-semibold">{title}</p>
                    <p className="mt-0.5 text-muted">{detail}</p>
                  </div>
                </li>
              );
            })}
            {audit.findings.length === 0 && <li className="text-[0.9375rem] text-muted">{t.plan.noConflict(pack.total)}</li>}
          </ul>
        </>
      )}
    </section>
  );
}
