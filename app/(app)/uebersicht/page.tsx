"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Findings } from "@/components/Findings";
import { PageTitle } from "@/components/Shell";
import { DEADLINES, formatDate, phaseOf } from "@/lib/deadlines";
import { DEMO_STUDENT, DEMO_TODAY } from "@/lib/demo";
import { audit } from "@/lib/domain/audit";
import { getModule } from "@/lib/domain/catalog";
import { currentGrade } from "@/lib/domain/gpa";
import { AREAS, TOTAL_ECTS } from "@/lib/domain/regulation";
import { semesterLabel } from "@/lib/domain/semester";
import { statisticsFor, summarize } from "@/lib/domain/statistics";
import { formatGrade, formatPercent } from "@/lib/format";
import { useApp } from "@/lib/store";

export default function OverviewPage() {
  const { plan } = useApp();
  const result = useMemo(() => audit(plan), [plan]);
  const grade = currentGrade(plan);
  const now = plan.semesters.find((s) => s.id === plan.current);
  const upcoming = DEADLINES.filter((d) => d.group !== "Semester" && phaseOf(d, DEMO_TODAY).state !== "vorbei").slice(0, 3);

  return (
    <>
      <PageTitle title={`Hallo ${DEMO_STUDENT.name}`}>
        {semesterLabel(plan.current)}, {DEMO_STUDENT.program}. Demo-Stand: {formatDate(DEMO_TODAY)}.
      </PageTitle>

      <section aria-label="Fortschritt" className="mb-8">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-6">
          <p className="text-xl font-bold">
            {result.earned} von {TOTAL_ECTS} ECTS bestanden
          </p>
          {grade !== null && <p className="text-xl font-bold">Schnitt {formatGrade(grade, 2)}</p>}
        </div>
        <div
          className="flex h-10 gap-[2px] overflow-hidden rounded-md bg-white ring-1 ring-line"
          role="img"
          aria-label={result.areas.map((a) => `${AREAS.find((x) => x.id === a.id)!.short}: ${a.earned} von ${a.required}`).join(", ")}
        >
          {result.areas
            .filter((a) => a.earned > 0)
            .map((a) => (
              <span
                key={a.id}
                data-area={a.id}
                title={`${AREAS.find((x) => x.id === a.id)!.name}: ${a.earned} ECTS`}
                style={{ width: `${(a.earned / TOTAL_ECTS) * 100}%`, background: "var(--area)" }}
              />
            ))}
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
          {result.areas.map((a) => (
            <li key={a.id} data-area={a.id} className="flex items-center gap-1.5">
              <span aria-hidden className="size-3 rounded-[3px]" style={{ background: "var(--area)" }} />
              {AREAS.find((x) => x.id === a.id)!.short} {a.earned} von {a.required}
            </li>
          ))}
        </ul>
      </section>

      <div className="grid items-start gap-8 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section aria-labelledby="now">
          <h2 id="now" className="text-xl font-bold">
            Dieses Semester
          </h2>
          <ul className="panel mt-3 divide-y divide-line">
            {now?.entries.map((e) => {
              const m = getModule(e.moduleId);
              const stats = summarize(statisticsFor(m.id));
              return (
                <li key={e.id} data-area={m.area} className="flex items-center gap-3 px-4 py-3">
                  <span aria-hidden className="size-3 shrink-0 rounded-[3px]" style={{ background: "var(--area)" }} />
                  <Link href={`/module/${m.id}`} className="min-w-0 flex-1 truncate font-semibold hover:underline">
                    {m.name}
                  </Link>
                  <span className="shrink-0 text-[0.9375rem] text-muted">
                    {stats ? `${formatPercent(stats.failRate)} fallen durch` : "keine Statistik"}
                  </span>
                </li>
              );
            })}
            {!now?.entries.length && <li className="px-4 py-3 text-muted">Für dieses Semester ist nichts geplant.</li>}
          </ul>
        </section>
        <div className="grid gap-6">
          <div>
            <h2 className="mb-3 text-xl font-bold">Dein Plan</h2>
            <Findings audit={result} />
            <Link href="/plan" className="btn btn-primary mt-3 w-full">
              Semesterplan öffnen
            </Link>
          </div>
          <section aria-labelledby="next">
            <h2 id="next" className="text-xl font-bold">
              Nächste Fristen
            </h2>
            <ul className="panel mt-3 divide-y divide-line">
              {upcoming.map((d) => {
                const phase = phaseOf(d, DEMO_TODAY);
                return (
                  <li key={d.id} className="px-4 py-3">
                    <p className="font-semibold">{d.title}</p>
                    <p className="text-[0.9375rem] text-muted">
                      {phase.state === "laeuft"
                        ? `noch ${phase.days} Tage, bis ${formatDate(d.to)}`
                        : `in ${phase.days} Tagen, ab ${formatDate(d.from)}`}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
