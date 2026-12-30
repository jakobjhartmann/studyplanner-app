"use client";

import Link from "next/link";
import { useMemo } from "react";
import { PageTitle } from "@/components/Shell";
import { Findings } from "@/components/Findings";
import { audit } from "@/lib/domain/audit";
import { getModule } from "@/lib/domain/catalog";
import { AREAS, getArea, TOTAL_ECTS } from "@/lib/domain/regulation";
import { compareSemesters, semesterLabel } from "@/lib/domain/semester";
import { formatGrade } from "@/lib/format";
import { useApp } from "@/lib/store";

const WIDEST = Math.max(...AREAS.map((a) => a.required));

export default function GraduationPage() {
  const { plan } = useApp();
  const result = useMemo(() => audit(plan), [plan]);
  const placed = [...plan.semesters]
    .sort((a, b) => compareSemesters(a.id, b.id))
    .flatMap((s) => s.entries.map((e) => ({ ...e, semester: s.id, module: getModule(e.moduleId) })))
    .filter((e) => e.status !== "nicht_bestanden");

  return (
    <>
      <PageTitle title="Abschluss-Check">
        {result.earned} ECTS bestanden, {result.covered - result.earned} geplant, {TOTAL_ECTS} nötig. Die Balken sind im selben
        Maßstab gezeichnet.
      </PageTitle>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="grid gap-9">
          {result.areas.map((a) => {
            const share = (n: number) => `${(Math.min(n, a.required) / a.required) * 100}%`;
            const modules = placed.filter((e) => e.module.area === a.id);
            return (
              <section key={a.id} data-area={a.id} aria-labelledby={`area-${a.id}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h2 id={`area-${a.id}`} className="text-lg font-bold">
                    {getArea(a.id).name}
                  </h2>
                  <p className={a.missing ? "font-semibold text-alert" : "text-muted"}>
                    {a.missing ? `${a.missing} von ${a.required} ECTS fehlen` : `${a.required} ECTS abgedeckt`}
                  </p>
                </div>
                <div
                  className="mt-2 flex h-7 gap-[2px] overflow-hidden rounded-[5px] bg-white ring-1 ring-line"
                  style={{ width: `${(a.required / WIDEST) * 100}%` }}
                  role="img"
                  aria-label={`${a.earned} ECTS bestanden, ${a.planned} geplant, ${a.missing} offen`}
                >
                  {a.earned > 0 && <span style={{ width: share(a.earned), background: "var(--area)" }} />}
                  {a.planned > 0 && (
                    <span
                      style={{
                        width: share(a.planned),
                        background: "color-mix(in srgb, var(--area) 28%, white)",
                      }}
                    />
                  )}
                </div>
                <ul className="mt-3 grid gap-x-8 text-[0.9375rem] sm:grid-cols-2">
                  {modules.map((e) => (
                    <li key={e.id} className="flex justify-between gap-3 border-b border-line py-1.5">
                      <Link href={`/module/${e.moduleId}`} className="min-w-0 truncate hover:underline">
                        {e.module.name}
                      </Link>
                      <span className="shrink-0 text-muted">
                        {e.status === "geplant"
                          ? `geplant ${semesterLabel(e.semester)}`
                          : e.grade
                            ? `bestanden, ${formatGrade(e.grade)}`
                            : "bestanden"}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
        <aside className="grid gap-4 lg:sticky lg:top-6">
          <Findings audit={result} />
          <Link href="/plan" className="btn btn-primary">
            Plan bearbeiten
          </Link>
          <p className="text-sm text-muted">
            Grundlage sind die Studienverlaufspläne im Modulhandbuch PO 2022. Nicht geprüft wird, ob deine Wahlmodule zu
            vollständigen Tracks passen.
          </p>
        </aside>
      </div>
    </>
  );
}
