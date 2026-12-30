"use client";

import Link from "next/link";
import { useState } from "react";
import { PageTitle } from "@/components/Shell";
import { currentGrade, neededAverage, project } from "@/lib/domain/gpa";
import { typicalGrade } from "@/lib/domain/statistics";
import { useI18n } from "@/lib/i18n";
import { assumeGrade, clearAssumptions, useApp } from "@/lib/store";

export default function SimulationPage() {
  const { pack, plan, assumptions } = useApp();
  const { t, grade: formatGrade, percent } = useI18n();
  const { grades } = pack;
  const [bestGrade, worstGrade] = [grades[0], grades.at(-1)!];
  const goals = grades.slice(1, Math.max(2, Math.ceil(grades.length * 0.7)));
  const [choice, setTarget] = useState<number | null>(null);
  const target = choice !== null && goals.includes(choice) ? choice : goals[Math.min(2, goals.length - 1)];

  const assume = (id: string) => assumptions[id] ?? typicalGrade(pack, id);
  const now = currentGrade(pack, plan);
  const { expected, best, worst } = project(pack, plan, assume);
  const needed = neededAverage(pack, plan, target);
  const ungraded = plan.semesters
    .flatMap((s) => s.entries)
    .filter((e) => e.status === "passed" && e.grade === undefined && pack.weight(e.moduleId) > 0).length;
  const position = (grade: number) => `${((grade - bestGrade) / (worstGrade - bestGrade)) * 100}%`;
  const open = plan.semesters
    .flatMap((s) => s.entries)
    .filter((e) => e.status === "planned" && pack.weight(e.moduleId) > 0)
    .sort((a, b) => pack.weight(b.moduleId) - pack.weight(a.moduleId));
  const todayText = now !== null && best !== null && worst !== null && t.simulation.today(formatGrade(now, 2), formatGrade(best, 2), formatGrade(worst, 2));

  return (
    <>
      <PageTitle
        title={t.simulation.title}
        actions={
          <button type="button" className="btn" onClick={clearAssumptions} disabled={Object.keys(assumptions).length === 0}>
            {t.simulation.reset}
          </button>
        }
      >
        {pack.data.statistics ? t.simulation.lead : t.simulation.leadPlain(formatGrade(typicalGrade(pack, pack.modules[0].id)))}
      </PageTitle>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_25rem]">
        <section aria-label={t.simulation.modules} className="panel order-2 divide-y divide-line lg:order-1">
          {open.length === 0 && <p className="p-5 text-muted">{t.simulation.nothing}</p>}
          {open.map((e) => {
            const m = pack.module(e.moduleId);
            const grade = assume(m.id);
            return (
              <label
                key={e.id}
                data-tone={pack.tone(m.area)}
                data-sim={m.id}
                className="grid items-center gap-x-5 gap-y-1 px-4 py-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(9rem,18rem)_2.5rem]"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span aria-hidden className="swatch" />
                  <span className="truncate font-semibold">{m.name}</span>
                  <span className="ml-auto shrink-0 text-sm text-muted">{percent(pack.share(m.id), 1)}</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={grades.length - 1}
                  value={grades.indexOf(grade)}
                  aria-label={t.simulation.gradeFor(m.name)}
                  aria-valuetext={formatGrade(grade)}
                  onChange={(ev) => assumeGrade(m.id, grades[Number(ev.target.value)])}
                  className="h-8 w-full accent-action"
                />
                <output className="text-right text-lg font-bold">{formatGrade(grade)}</output>
              </label>
            );
          })}
        </section>

        <aside className="order-1 grid gap-4 lg:sticky lg:top-6 lg:order-2">
          <section className="panel p-5" aria-live="polite">
            <h2 className="text-lg font-bold">{t.simulation.expected}</h2>
            <p className="mt-1 text-6xl font-bold tracking-tight" data-testid="projected">
              {expected === null ? t.simulation.open : formatGrade(expected, 2)}
            </p>
            {expected !== null && best !== null && worst !== null && (
              <>
                <div className="relative mt-7 mb-2 h-3 rounded-full bg-ground" aria-hidden>
                  <span
                    className="absolute inset-y-0 rounded-full bg-action/30"
                    style={{ left: position(best), right: `calc(100% - ${position(worst)})` }}
                  />
                  {now !== null && <span className="absolute -inset-y-1.5 w-[3px] -translate-x-1/2 bg-ink" style={{ left: position(now) }} />}
                  <span
                    className="absolute top-1/2 size-5 -translate-1/2 rounded-full bg-action ring-3 ring-white transition-[left]"
                    style={{ left: position(expected) }}
                  />
                </div>
                <div className="flex justify-between text-sm text-muted" aria-hidden>
                  <span>{formatGrade(bestGrade)}</span>
                  <span>{formatGrade(worstGrade)}</span>
                </div>
                <p className="mt-3 text-[0.9375rem] text-muted">
                  {todayText ? (
                    <>
                      {todayText[0]}
                      <strong className="text-ink">{todayText[1]}</strong>
                      {todayText[2]}
                    </>
                  ) : (
                    t.simulation.range(formatGrade(best, 2), formatGrade(worst, 2))
                  )}
                </p>
              </>
            )}
            {ungraded > 0 && (
              <p className="mt-3 border-t border-line pt-3 text-[0.9375rem]">
                {t.simulation.ungraded(ungraded)}{" "}
                <Link href="/plan" className="link">
                  {t.simulation.addGrades}
                </Link>
              </p>
            )}
          </section>
          <section className="panel p-5">
            <label className="flex items-center justify-between gap-3">
              <span className="text-lg font-bold">{t.simulation.target}</span>
              <select className="field" value={target} onChange={(e) => setTarget(Number(e.target.value))}>
                {goals.map((g) => (
                  <option key={g} value={g}>
                    {formatGrade(g)}
                  </option>
                ))}
              </select>
            </label>
            <p className="mt-3 text-[0.9375rem] text-muted">
              {needed === null
                ? t.simulation.fixed
                : needed < bestGrade
                  ? t.simulation.impossible
                  : needed > worstGrade
                    ? t.simulation.certain
                    : t.simulation.needed(formatGrade(needed, 2))}
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
