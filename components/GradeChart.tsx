"use client";

import { useState } from "react";
import { GRADE_STEPS, summarize, type ExamStatistic } from "@/lib/domain/statistics";
import { formatGrade, formatPercent } from "@/lib/format";

const ALL = "alle";

export function GradeChart({ exams }: { exams: ExamStatistic[] }) {
  const [choice, setChoice] = useState(exams.at(-1)!.semester);
  const [active, setActive] = useState<number | null>(null);
  const shown = choice === ALL ? exams : exams.filter((e) => e.semester === choice);
  const counts = GRADE_STEPS.map((_, i) => shown.reduce((n, e) => n + e.grades[i], 0));
  const summary = summarize(shown)!;
  const max = Math.max(...counts);

  return (
    <section className="panel p-5" aria-labelledby="chart-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="chart-title" className="text-xl font-bold">
            {formatPercent(summary.failRate)} sind durchgefallen
          </h2>
          <p className="mt-1 text-muted">
            {summary.failed.toLocaleString("de-DE")} von {summary.participants.toLocaleString("de-DE")} Teilnahmen
            {summary.passedAverage && `, Schnitt der Bestandenen ${formatGrade(summary.passedAverage, 2)}`}
          </p>
        </div>
        <label>
          <span className="sr-only">Prüfungssemester</span>
          <select className="field" value={choice} onChange={(e) => setChoice(e.target.value)}>
            {[...exams].reverse().map((e) => (
              <option key={e.semester}>{e.semester}</option>
            ))}
            {exams.length > 1 && <option value={ALL}>Alle Semester</option>}
          </select>
        </label>
      </div>
      <div className="mt-8 flex h-64 items-end gap-[3px] border-b-2 border-ink" onMouseLeave={() => setActive(null)} aria-hidden>
        {counts.map((n, i) => {
          const failed = i === counts.length - 1;
          return (
            <div key={GRADE_STEPS[i]} className="relative flex h-full flex-1 items-end" onMouseEnter={() => setActive(i)}>
              <div
                className={`relative w-full rounded-t-[4px] transition-[height] ${failed ? "bg-alert" : "bg-action"} ${active !== null && active !== i ? "opacity-45" : ""}`}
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
        {GRADE_STEPS.map((g) => (
          <span key={g} className="flex-1">
            {formatGrade(g)}
          </span>
        ))}
      </div>
      <details className="mt-5 text-[0.9375rem]">
        <summary className="font-semibold text-action">Als Tabelle</summary>
        <table className="mt-3 w-full max-w-sm">
          <thead className="text-left text-muted">
            <tr>
              <th className="py-1 font-semibold">Note</th>
              <th className="py-1 text-right font-semibold">Anzahl</th>
            </tr>
          </thead>
          <tbody>
            {counts.map((n, i) => (
              <tr key={GRADE_STEPS[i]} className="border-t border-line">
                <td className="py-1">{formatGrade(GRADE_STEPS[i])}</td>
                <td className="py-1 text-right">{n}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
