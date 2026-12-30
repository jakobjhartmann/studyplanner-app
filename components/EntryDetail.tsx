"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { moveEntry, removeEntry, setResult, settle } from "@/lib/domain/plan";
import { compareSemesters } from "@/lib/domain/semester";
import { summaryOf } from "@/lib/domain/statistics";
import type { Entry, SemesterId } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n";
import { updatePlan, useApp } from "@/lib/store";

type Props = {
  entry: Entry;
  semester: SemesterId;
  onClose: () => void;
};

export function EntryDetail({ entry, semester, onClose }: Props) {
  const { pack, plan } = useApp();
  const { t, text, title, grade: formatGrade, percent } = useI18n();
  const m = pack.module(entry.moduleId);
  const stats = summaryOf(pack, m.id);
  const since = pack.statistics(m.id).map((e) => e.semester as SemesterId).sort(compareSemesters)[0];
  const graded = pack.weight(m.id) > 0;
  const targets = plan.semesters.filter((s) => compareSemesters(s.id, plan.current) >= 0 || s.id === semester);
  const canHaveResult = compareSemesters(semester, plan.current) <= 0 || entry.status === "passed";

  const choose = (value: string) => {
    if (value === "planned") updatePlan((p) => setResult(p, entry.id, "planned"));
    else if (value === "failed") {
      updatePlan((p) => setResult(p, entry.id, "failed"));
      // A failed attempt gets a new id, so the selection would point to nothing.
      onClose();
    } else updatePlan((p) => setResult(p, entry.id, "passed", value === "ok" ? undefined : Number(value)));
  };

  return (
    <section
      className="panel fixed inset-x-0 bottom-0 z-40 max-h-[75vh] overflow-y-auto rounded-b-none p-4 shadow-2xl lg:static lg:max-h-none lg:rounded-b-[3px] lg:shadow-none"
      aria-label={t.plan.details(title(m))}
      data-testid="detail"
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-lg leading-snug font-bold">{title(m)}</h2>
        <button type="button" onClick={onClose} aria-label={t.plan.close} className="rounded-[2px] p-1 text-muted hover:text-ink">
          <X size={18} aria-hidden />
        </button>
      </div>
      <p className="mt-1 text-[0.9375rem] text-muted">
        {t.plan.facts(text(pack.area(m.area).name), m.credits, graded ? percent(pack.share(m.id), 1) : null)}
      </p>
      {stats && (
        <p className="mt-2 text-[0.9375rem]">{t.plan.statistics(percent(stats.failRate), stats.participants, t.semester(since))}</p>
      )}

      {entry.pending && (
        <div className="mt-3 text-[0.9375rem]">
          <p>{t.plan.pendingText}</p>
          <button type="button" className="btn mt-2" onClick={() => updatePlan((p) => settle(p, entry.id))}>
            {t.plan.settle}
          </button>
        </div>
      )}
      {entry.parts && (
        <div className="mt-4 text-[0.9375rem]">
          <h3 className="text-sm font-semibold">{t.plan.exams}</h3>
          <ul className="mt-1 divide-y divide-line border-y border-line">
            {entry.parts.map((part) => (
              <li key={`${part.name}-${part.semester}`} className="flex justify-between gap-3 py-1.5">
                <span className="min-w-0">
                  {part.name}
                  <span className="block text-sm text-muted">
                    {t.semester(part.semester)}, {t.credits(part.credits)}
                  </span>
                </span>
                <span className={`shrink-0 ${part.passed ? "" : "font-semibold text-alert"}`}>
                  {!part.passed ? t.plan.failed : part.grade === undefined ? t.plan.passed : formatGrade(part.grade)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {entry.status !== "failed" && (
        <div className="mt-4 grid gap-3">
          {canHaveResult && (
            <label className="grid gap-1 text-sm font-semibold">
              {t.plan.result}
              <select
                className="field font-normal"
                name="result"
                value={entry.status === "planned" ? "planned" : (entry.grade ?? "ok")}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="planned">{t.plan.open}</option>
                {graded &&
                  pack.grades.map((g) => (
                    <option key={g} value={g}>
                      {t.plan.passedWith(formatGrade(g))}
                    </option>
                  ))}
                {entry.grade !== undefined && !pack.grades.includes(entry.grade) && (
                  <option value={entry.grade}>{t.plan.passedWith(formatGrade(entry.grade))}</option>
                )}
                <option value="ok">{graded ? t.plan.passedNoGrade : t.plan.passedPlain}</option>
                <option value="failed">{t.plan.failedOption}</option>
              </select>
            </label>
          )}
          {entry.status === "planned" && (
            <label className="grid gap-1 text-sm font-semibold">
              {t.plan.semester}
              <select
                className="field font-normal"
                name="semester"
                value={semester}
                onChange={(e) => updatePlan((p) => moveEntry(p, entry.id, e.target.value as SemesterId))}
              >
                {targets.map((s) => (
                  <option key={s.id} value={s.id}>
                    {t.semester(s.id)}
                  </option>
                ))}
              </select>
              <span className="font-normal text-muted">{t.plan.offered(t.term(m.term))}</span>
            </label>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/module?id=${encodeURIComponent(m.id)}`} className="link text-[0.9375rem]">
          {t.plan.modulePage}
        </Link>
        <button
          type="button"
          className="text-[0.9375rem] font-semibold text-alert hover:underline"
          onClick={() => {
            updatePlan((p) => removeEntry(p, entry.id));
            onClose();
          }}
        >
          {t.plan.remove}
        </button>
      </div>
    </section>
  );
}
