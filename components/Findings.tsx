"use client";

import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import Link from "next/link";
import type { Audit, Finding } from "@/lib/domain/audit";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/store";

/** `standalone`: next to the list of unchecked rules no link to it is needed. */
export function Findings({ audit, standalone = false }: { audit: Audit; standalone?: boolean }) {
  const { pack } = useApp();
  const { t } = useI18n();
  const missing = pack.total - audit.covered;
  const problems = audit.findings.filter((f) => f.severity === "problem");
  const notes = audit.findings.filter((f) => f.severity === "note");
  const unchecked = pack.data.limits?.length ?? 0;
  return (
    <section aria-live="polite" aria-label={t.plan.findings} className="panel p-4" data-testid="findings" data-complete={audit.complete}>
      {audit.complete && audit.graduation ? (
        <div className="flex gap-3">
          <CheckCircle2 className="mt-0.5 shrink-0 text-good" size={22} aria-hidden />
          <div>
            <h2 className="text-lg leading-snug font-bold">{t.plan.done}</h2>
            <p className="mt-1 text-[0.9375rem] text-muted">{t.plan.doneText(pack.total, t.semester(audit.graduation))}</p>
          </div>
        </div>
      ) : (
        <>
          <h2 className="text-lg leading-snug font-bold">{missing > 0.01 ? t.plan.missing(missing) : t.plan.almost}</h2>
          {problems.length > 0 ? <List findings={problems} /> : <p className="mt-1 text-[0.9375rem] text-muted">{t.plan.noConflict(pack.total)}</p>}
        </>
      )}
      {notes.length > 0 && (
        <>
          <h3 className="mt-5 text-[0.9375rem] font-bold">{t.plan.notes}</h3>
          <List findings={notes} />
        </>
      )}
      {!standalone && unchecked > 0 && (
        <p className="mt-4 text-[0.9375rem]">
          <Link href="/check#limits" className="link">
            {t.check.limits(unchecked)}
          </Link>
        </p>
      )}
    </section>
  );
}

/** Red and a triangle only for what stands between the student and the degree. */
function List({ findings }: { findings: Finding[] }) {
  const { pack } = useApp();
  const { t } = useI18n();
  return (
    <ul className="mt-3 grid gap-3">
      {findings.map((f) => {
        const [title, detail] = t.finding(pack, f);
        const problem = f.severity === "problem";
        const Icon = problem ? AlertTriangle : Info;
        return (
          <li key={`${f.kind}-${title}`} data-kind={f.kind} data-severity={f.severity} className="flex gap-2.5 text-[0.9375rem]">
            <Icon className={`mt-0.5 shrink-0 ${problem ? "text-alert" : "text-muted"}`} size={17} strokeWidth={2.4} aria-hidden />
            <div>
              <p className="font-semibold">{title}</p>
              <p className="mt-0.5 text-muted">{detail}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
