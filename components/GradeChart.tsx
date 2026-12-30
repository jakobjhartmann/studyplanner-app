"use client";

import { useState } from "react";
import type { ExamStatistic } from "@/lib/domain/pack";
import { compareSemesters } from "@/lib/domain/semester";
import { summarize } from "@/lib/domain/statistics";
import type { SemesterId } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/store";

const ALL = "all";

export function GradeChart({ exams }: { exams: ExamStatistic[] }) {
  const { pack } = useApp();
  const { t, grade: formatGrade, percent } = useI18n();
  const semesters = exams.map((e) => e.semester as SemesterId).sort(compareSemesters);
  const [choice, setChoice] = useState<string>(semesters.length > 1 ? ALL : semesters[0]);
  const [active, setActive] = useState<number | null>(null);
  const shown = choice === ALL ? exams : exams.filter((e) => e.semester === choice);
  const counts = pack.gradeSteps.map((_, i) => shown.reduce((n, e) => n + e.counts[i], 0));
  const summary = summarize(pack, shown);
  const max = Math.max(1, ...counts);

  return (
    <section className="panel p-5" aria-labelledby="chart-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="chart-title" className="text-xl font-bold">
            {t.module.failedShare(percent(summary?.failRate ?? 0))}
          </h2>
          <p className="mt-1 text-muted">
            {t.module.participants(summary?.failed ?? 0, summary?.participants ?? 0, summary?.passedAverage ? formatGrade(summary.passedAverage, 2) : null)}
          </p>
        </div>
        <label>
          <span className="sr-only">{t.module.examSemester}</span>
          <select className="field" value={choice} onChange={(e) => setChoice(e.target.value)}>
            {exams.length > 1 && <option value={ALL}>{t.module.allSemesters}</option>}
            {[...semesters].reverse().map((id) => (
              <option key={id} value={id}>
                {t.semester(id)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="mt-8 flex h-64 items-end gap-[3px] border-b-2 border-ink" onMouseLeave={() => setActive(null)} aria-hidden>
        {counts.map((n, i) => {
          const failed = i === counts.length - 1;
          return (
            <div key={pack.gradeSteps[i]} className="relative flex h-full flex-1 items-end" onMouseEnter={() => setActive(i)}>
              <div
                className={`relative w-full rounded-t-[2px] transition-[height] ${failed ? "bg-alert" : "bg-mark"} ${active !== null && active !== i ? "opacity-45" : ""}`}
                style={{ height: `${(n / max) * 100}%` }}
              >
                {(failed || active === i) && (
                  <span className="absolute inset-x-0 -top-6 text-center text-sm font-bold whitespace-nowrap">{n}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-[3px] text-center text-sm text-muted" aria-hidden>
        {pack.gradeSteps.map((g) => (
          <span key={g} className="flex-1">
            {formatGrade(g)}
          </span>
        ))}
      </div>
      <details className="mt-5 text-[0.9375rem]">
        <summary className="font-semibold text-action">{t.module.table}</summary>
        <table className="mt-3 w-full max-w-sm">
          <thead className="text-left text-muted">
            <tr>
              <th className="py-1 font-semibold">{t.module.grade}</th>
              <th className="py-1 text-right font-semibold">{t.module.count}</th>
            </tr>
          </thead>
          <tbody>
            {counts.map((n, i) => (
              <tr key={pack.gradeSteps[i]} className="border-t border-line">
                <td className="py-1">{formatGrade(pack.gradeSteps[i])}</td>
                <td className="py-1 text-right">{n}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
