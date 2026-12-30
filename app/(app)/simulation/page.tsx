"use client";

import { useState } from "react";
import { PageTitle } from "@/components/Shell";
import { getModule } from "@/lib/domain/catalog";
import { currentGrade, neededAverage, PASSING_GRADES, project } from "@/lib/domain/gpa";
import { gradeWeight } from "@/lib/domain/regulation";
import { typicalGrade } from "@/lib/domain/statistics";
import { formatGrade, formatPercent } from "@/lib/format";
import { assumeGrade, clearAssumptions, useApp } from "@/lib/store";

const position = (grade: number) => `${((grade - 1) / 3) * 100}%`;

export default function SimulationPage() {
  const { plan, assumptions } = useApp();
  const [target, setTarget] = useState(2);
  const assume = (id: string) => assumptions[id] ?? typicalGrade(id);
  const now = currentGrade(plan);
  const { expected, best, worst } = project(plan, assume);
  const needed = neededAverage(plan, target);
  const open = plan.semesters
    .flatMap((s) => s.entries)
    .filter((e) => e.status === "geplant" && gradeWeight(getModule(e.moduleId)) > 0)
    .sort((a, b) => gradeWeight(getModule(b.moduleId)) - gradeWeight(getModule(a.moduleId)));

  return (
    <>
      <PageTitle
        title="Simulation"
        actions={
          <button type="button" className="btn" onClick={clearAssumptions} disabled={Object.keys(assumptions).length === 0}>
            Auf typische Noten zurücksetzen
          </button>
        }
      >
        Was macht welche Note mit deinem Schnitt? Vorbelegt ist die typische Note aller, die bestanden haben.
      </PageTitle>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_25rem]">
        <section aria-label="Offene Module" className="panel order-2 divide-y divide-line lg:order-1">
          {open.length === 0 && <p className="p-5 text-muted">Es ist nichts mehr offen. Plane Module ein, um zu simulieren.</p>}
          {open.map((e) => {
            const m = getModule(e.moduleId);
            const grade = assume(m.id);
            return (
              <label
                key={e.id}
                data-area={m.area}
                data-sim={m.id}
                className="grid items-center gap-x-5 gap-y-1 px-4 py-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(9rem,18rem)_2.5rem]"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span aria-hidden className="size-3 shrink-0 rounded-[3px]" style={{ background: "var(--area)" }} />
                  <span className="truncate font-semibold">{m.name}</span>
                  <span className="ml-auto shrink-0 text-sm text-muted">{formatPercent(gradeWeight(m) / 180, 1)}</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={PASSING_GRADES.length - 1}
                  value={PASSING_GRADES.findIndex((g) => g === grade)}
                  aria-label={`Note für ${m.name}`}
                  aria-valuetext={formatGrade(grade)}
                  onChange={(ev) => assumeGrade(m.id, PASSING_GRADES[Number(ev.target.value)])}
                  className="h-8 w-full accent-action"
                />
                <output className="text-right text-lg font-bold">{formatGrade(grade)}</output>
              </label>
            );
          })}
        </section>

        <aside className="order-1 grid gap-4 lg:sticky lg:top-6 lg:order-2">
          <section className="panel p-5" aria-live="polite">
            <h2 className="text-lg font-bold">Voraussichtliche Endnote</h2>
            <p className="mt-1 text-6xl font-bold tracking-tight" data-testid="projected">
              {expected === null ? "offen" : formatGrade(expected, 2)}
            </p>
            {now !== null && expected !== null && best !== null && worst !== null && (
              <>
                <div className="relative mt-7 mb-2 h-3 rounded-full bg-ground" aria-hidden>
                  <span
                    className="absolute inset-y-0 rounded-full bg-action/30"
                    style={{ left: position(best), right: `calc(100% - ${position(worst)})` }}
                  />
                  <span className="absolute -inset-y-1.5 w-[3px] -translate-x-1/2 bg-ink" style={{ left: position(now) }} />
                  <span
                    className="absolute top-1/2 size-5 -translate-1/2 rounded-full bg-action ring-3 ring-white transition-[left]"
                    style={{ left: position(expected) }}
                  />
                </div>
                <div className="flex justify-between text-sm text-muted" aria-hidden>
                  <span>1,0</span>
                  <span>4,0</span>
                </div>
                <p className="mt-3 text-[0.9375rem] text-muted">
                  Heute stehst du bei <strong className="text-ink">{formatGrade(now, 2)}</strong> (Strich). Möglich ist noch alles
                  zwischen {formatGrade(best, 2)} und {formatGrade(worst, 2)}.
                </p>
              </>
            )}
          </section>
          <section className="panel p-5">
            <label className="flex items-center justify-between gap-3">
              <span className="text-lg font-bold">Mein Ziel</span>
              <select className="field" value={target} onChange={(e) => setTarget(Number(e.target.value))}>
                {[1.3, 1.5, 1.7, 2, 2.3, 2.5].map((g) => (
                  <option key={g} value={g}>
                    {formatGrade(g)}
                  </option>
                ))}
              </select>
            </label>
            <p className="mt-3 text-[0.9375rem] text-muted">
              {needed === null
                ? "Es ist nichts mehr offen, das den Schnitt ändern kann."
                : needed < 1
                  ? "Mit den offenen Modulen ist dieses Ziel nicht mehr erreichbar."
                  : needed > 4
                    ? "Das erreichst du mit jeder bestandenen Note."
                    : `Dafür brauchst du in den offenen Modulen im Schnitt eine ${formatGrade(needed, 2)}.`}
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
