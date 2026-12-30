"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { GradeChart } from "@/components/GradeChart";
import { AddTo } from "@/components/ModulePicker";
import { Empty, PageTitle } from "@/components/Shell";
import type { Module } from "@/lib/domain/pack";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/store";

/** The id sits in the query, because imported packs have modules this build knows nothing about. */
export default function ModulePage() {
  return (
    <Suspense>
      <ModuleView />
    </Suspense>
  );
}

function ModuleView() {
  const id = useSearchParams().get("id") ?? "";
  const { pack } = useApp();
  const { t, text, percent } = useI18n();
  const back = (
    <Link href="/modules" className="link text-[0.9375rem]">
      {t.module.all}
    </Link>
  );
  if (!pack.has(id)) {
    return (
      <>
        {back}
        <div className="mt-4">
          <Empty title={t.module.unknown} text={t.module.unknownText(pack.data.short)} />
        </div>
      </>
    );
  }
  const m = pack.module(id);
  const exams = pack.statistics(id);
  const facts = [
    [t.module.area, text(pack.area(m.area).name)],
    [t.module.size, t.credits(m.credits)],
    [t.module.offered, t.term(m.term)],
    [t.module.share, pack.weight(id) ? percent(pack.share(id), 1) : t.module.ungraded],
  ];
  return (
    <>
      {back}
      <div className="mt-3">
        <PageTitle title={m.name}>{m.code}</PageTitle>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {exams.length > 0 ? <GradeChart key={id} exams={exams} /> : <Empty title={t.module.noChart} text={t.module.noChartText} />}
        <div className="grid gap-8">
          <dl>
            {facts.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-line py-2">
                <dt className="text-muted">{k}</dt>
                <dd className="text-right font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <PlanStatus moduleId={id} />
          <ModuleLinks
            title={m.requires?.type === "required" ? t.module.required : t.module.recommended}
            modules={(m.requires?.modules ?? []).map(pack.module)}
            empty={t.module.noRequired}
          />
          <ModuleLinks title={t.module.helps} modules={pack.dependentsOf(id)} empty={t.module.noHelps} />
        </div>
      </div>
    </>
  );
}

function PlanStatus({ moduleId }: { moduleId: string }) {
  const { plan } = useApp();
  const { t } = useI18n();
  const at = plan.semesters.find((s) => s.entries.some((e) => e.moduleId === moduleId && e.status !== "failed"));
  const entry = at?.entries.find((e) => e.moduleId === moduleId && e.status !== "failed");
  return (
    <section>
      <h2 className="mb-2 text-lg font-bold">{t.module.inPlan}</h2>
      {at && entry ? (
        <p>{entry.status === "passed" ? t.module.passedIn(t.semester(at.id)) : t.module.plannedIn(t.semester(at.id))}</p>
      ) : (
        <AddTo moduleId={moduleId} />
      )}
    </section>
  );
}

function ModuleLinks({ title, modules, empty }: { title: string; modules: Module[]; empty: string }) {
  const { pack } = useApp();
  return (
    <section>
      <h2 className="text-lg font-bold">{title}</h2>
      {modules.length === 0 && <p className="mt-1 text-muted">{empty}</p>}
      <ul className="mt-1">
        {modules.map((m) => (
          <li key={m.id} data-tone={pack.tone(m.area)} className="flex items-center gap-2.5 border-b border-line py-2">
            <span aria-hidden className="swatch" />
            <Link href={`/module?id=${encodeURIComponent(m.id)}`} className="hover:underline">
              {m.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
