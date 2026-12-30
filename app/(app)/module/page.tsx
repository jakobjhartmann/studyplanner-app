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
  const { t, text, title, about, percent } = useI18n();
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
          <Empty title={t.module.unknown} text={t.module.unknownText(about(pack.data).short)} />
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
        <PageTitle title={title(m)}>{m.code}</PageTitle>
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
          <Handbook module={m} />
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

/** The handbook in its own words, and whether it means it. */
function Handbook({ module: { id, requires, minCredits } }: { module: Module }) {
  const { pack } = useApp();
  const { t, text, title } = useI18n();
  if (pack.isOwn(id)) return <p className="text-muted">{t.module.ownEntry}</p>;
  return (
    <section data-testid="handbook">
      <h2 className="text-lg font-bold">{t.module.handbook}</h2>
      {!requires && !minCredits && <p className="mt-1 text-muted">{t.module.noRequired}</p>}
      {minCredits && (
        <div className="mb-5">
          <Quote of={minCredits} />
          <p className="mt-3 font-semibold text-alert">{t.module.minCredits(minCredits.credits)}</p>
          <p className="text-[0.9375rem] text-muted">{t.module.requiredText}</p>
        </div>
      )}
      {requires && <Quote of={requires} />}
      {requires && (
        <>
          <p className={`mt-3 font-semibold ${requires.type === "required" ? "text-alert" : ""}`}>{t.module[requires.type]}</p>
          <p className="text-[0.9375rem] text-muted">{requires.note ? text(requires.note) : requires.type === "recommended" ? t.module.recommendedText : requires.modules ? t.module.requiredText : t.module.requiredUnchecked}</p>
          <ul className="mt-2">
            {(requires.modules ?? []).map(pack.module).map((m) => (
              <li key={m.id} data-tone={pack.tone(m.area)} className="flex items-center gap-2.5 border-b border-line py-2">
                <span aria-hidden className="swatch" />
                <Link href={`/module?id=${encodeURIComponent(m.id)}`} className="hover:underline">
                  {title(m)}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function Quote({ of }: { of: { quote?: string; quoteEn?: string; page?: number } }) {
  const { t, quote } = useI18n();
  const said = quote(of);
  if (!said) return null;
  return (
    <blockquote className="mt-2 border-l-4 border-line pl-3">
      <p lang={said.translated ? "en" : "de"}>{t.module.quote(said.text)}</p>
      {(said.translated || of.page) && (
        <footer className="mt-0.5 text-sm text-muted">{said.translated ? t.module.translated(of.page) : t.module.page(of.page!)}</footer>
      )}
    </blockquote>
  );
}
