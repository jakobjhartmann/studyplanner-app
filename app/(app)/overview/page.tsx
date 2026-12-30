"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Findings } from "@/components/Findings";
import { PageTitle } from "@/components/Shell";
import { phaseOf } from "@/lib/deadlines";
import { audit } from "@/lib/domain/audit";
import { currentGrade } from "@/lib/domain/gpa";
import { summaryOf } from "@/lib/domain/statistics";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/store";

export default function OverviewPage() {
  const { pack, plan, demo, today } = useApp();
  const { t, text, title, about, grade: formatGrade, percent, day } = useI18n();
  const result = useMemo(() => audit(pack, plan), [pack, plan]);
  const grade = currentGrade(pack, plan);
  const now = plan.semesters.find((s) => s.id === plan.current);
  const upcoming = (pack.data.deadlines ?? [])
    .filter((d) => d.kind !== "lectures" && phaseOf(d, today).state !== "over")
    .sort((a, b) => a.from.localeCompare(b.from))
    .slice(0, 3);

  return (
    <>
      <PageTitle title={demo && pack.data.demo ? t.overview.hello(pack.data.demo.name) : t.nav.overview}>
        {t.overview.status(t.semester(plan.current), about(pack.data).short, day(today), demo)}
      </PageTitle>

      <section aria-label={t.overview.progress(result.earned - result.pending, pack.total)} className="mb-8">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-6">
          <p className="text-xl font-bold">{t.overview.progress(result.earned - result.pending, pack.total)}</p>
          {grade !== null && <p className="text-xl font-bold">{t.overview.average(formatGrade(grade, 2))}</p>}
        </div>
        <div className="flex h-10 gap-[2px] overflow-hidden rounded-[3px] bg-white ring-1 ring-line" aria-hidden>
          {result.areas
            .filter((a) => a.earned > 0)
            .map((a) => (
              <span
                key={a.id}
                data-tone={pack.tone(a.id)}
                title={`${text(pack.area(a.id).name)}: ${t.credits(a.earned)}`}
                className="fill"
                style={{ width: `${(a.earned / pack.total) * 100}%` }}
              />
            ))}
        </div>
        {result.pending > 0 && <p className="mt-2 text-[0.9375rem] text-muted">{t.overview.pending(result.pending)}</p>}
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
          {result.areas.map((a) => (
            <li key={a.id} data-tone={pack.tone(a.id)} className="flex items-center gap-1.5">
              <span aria-hidden className="swatch" />
              {text(pack.area(a.id).short)} {t.overview.ofRequired(a.earned, a.required)}
            </li>
          ))}
        </ul>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section aria-labelledby="now">
          <h2 id="now" className="text-xl font-bold">
            {t.overview.now}
          </h2>
          <ul className="panel mt-3 divide-y divide-line">
            {now?.entries.map((e) => {
              const m = pack.module(e.moduleId);
              const stats = summaryOf(pack, m.id);
              return (
                <li key={e.id} data-tone={pack.tone(m.area)} className="flex items-center gap-3 px-4 py-3">
                  <span aria-hidden className="swatch" />
                  <Link href={`/module?id=${encodeURIComponent(m.id)}`} className="min-w-0 flex-1 truncate font-semibold hover:underline">
                    {title(m)}
                  </Link>
                  <span className="shrink-0 text-[0.9375rem] text-muted">
                    {stats ? t.overview.failShare(percent(stats.failRate)) : pack.data.statistics ? t.overview.noStatistics : t.credits(m.credits)}
                  </span>
                </li>
              );
            })}
            {!now?.entries.length && <li className="px-4 py-3 text-muted">{t.overview.nothing}</li>}
          </ul>
        </section>
        <div className="grid gap-6">
          <div>
            <h2 className="mb-3 text-xl font-bold">{t.overview.plan}</h2>
            <Findings audit={result} />
            <Link href="/plan" className="btn btn-primary mt-3 w-full">
              {t.overview.openPlan}
            </Link>
          </div>
          {upcoming.length > 0 && (
            <section aria-labelledby="next">
              <h2 id="next" className="text-xl font-bold">
                {t.overview.next}
              </h2>
              <ul className="panel mt-3 divide-y divide-line">
                {upcoming.map((d) => {
                  const phase = phaseOf(d, today);
                  return (
                    <li key={d.id} className="px-4 py-3">
                      <p className="font-semibold">{text(d.title)}</p>
                      <p className="text-[0.9375rem] text-muted">
                        {phase.state === "running" ? t.overview.left(phase.days, day(d.to)) : t.overview.ahead(phase.days, day(d.from))}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
