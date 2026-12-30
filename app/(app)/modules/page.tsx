"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { matches } from "@/components/ModulePicker";
import { PageTitle } from "@/components/Shell";
import type { Module } from "@/lib/domain/pack";
import { compareSemesters } from "@/lib/domain/semester";
import { summaryOf, type Summary } from "@/lib/domain/statistics";
import type { SemesterId, Term } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/store";

type Sort = "handbook" | "fail" | "grade";

export default function ModulesPage() {
  return (
    <Suspense>
      <Modules />
    </Suspense>
  );
}

function Modules() {
  const { pack } = useApp();
  const { t, text, title, about, number, grade, percent } = useI18n();
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [area, setArea] = useState(params.get("area") ?? "");
  const [term, setTerm] = useState<Term | "">((params.get("term") as Term) ?? "");
  const [sort, setSort] = useState<Sort>((params.get("sort") as Sort) ?? "handbook");

  // The filters live in the address, so the way back from a module finds them again.
  useEffect(() => {
    const set = Object.entries({ q: query, area, term, sort: sort === "handbook" ? "" : sort }).filter(([, value]) => value);
    window.history.replaceState(null, "", set.length ? `?${new URLSearchParams(set)}` : window.location.pathname);
  }, [query, area, term, sort]);

  const all = useMemo(() => pack.modules.map((module) => ({ module, stats: summaryOf(pack, module.id) })), [pack]);
  const exams = useMemo(
    () => Object.values(pack.data.statistics ?? {}).flat().map((e) => e.semester as SemesterId).sort(compareSemesters),
    [pack],
  );
  const rows = useMemo(() => {
    const found = all.filter(
      ({ module: m }) => matches(m, query) && (!area || m.area === area) && (!term || m.term === term || m.term === "both"),
    );
    if (sort === "handbook") return found;
    const value = ({ stats }: { module: Module; stats: Summary | null }) =>
      (sort === "fail" ? stats?.failRate : stats?.passedAverage) ?? Number.POSITIVE_INFINITY;
    return [...found].sort((a, b) => value(a) - value(b));
  }, [all, query, area, term, sort]);

  return (
    <>
      <PageTitle title={t.modules.title}>
        {t.modules.lead(pack.modules.filter((m) => !pack.isOwn(m.id)).length, `${about(pack.data).degree}, ${about(pack.data).regulation}`)}
        {exams.length > 0 && t.modules.leadStatistics(t.semester(exams[0]), t.semester(exams.at(-1)!))}
      </PageTitle>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="grid min-w-56 flex-1 gap-1 text-sm font-semibold">
          {t.modules.search}
          <input
            type="search"
            className="field font-normal"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.plan.searchPlaceholder}
          />
        </label>
        <label className="grid min-w-0 gap-1 text-sm font-semibold">
          {t.modules.area}
          <select className="field max-w-[18rem] font-normal" value={area} onChange={(e) => setArea(e.target.value)}>
            <option value="">{t.modules.all}</option>
            {pack.areas.map((a) => (
              <option key={a.id} value={a.id}>
                {text(a.name)}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          {t.modules.offered}
          <select className="field font-normal" value={term} onChange={(e) => setTerm(e.target.value as Term | "")}>
            <option value="">{t.modules.all}</option>
            <option value="winter">{t.modules.winter}</option>
            <option value="summer">{t.modules.summer}</option>
          </select>
        </label>
        {exams.length > 0 && (
          <label className="grid gap-1 text-sm font-semibold">
            {t.modules.sort}
            <select className="field font-normal" name="sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="handbook">{t.modules.byHandbook}</option>
              <option value="fail">{t.modules.byFail}</option>
              <option value="grade">{t.modules.byGrade}</option>
            </select>
          </label>
        )}
      </div>
      <p className="mb-2 text-sm text-muted" aria-live="polite">
        {t.modules.count(rows.length)}
      </p>
      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[36rem] text-[0.9375rem]">
          <thead className="text-left text-sm text-muted">
            <tr className="border-b border-line">
              <th className="px-4 py-2.5 font-semibold">{t.modules.module}</th>
              <th className="px-3 py-2.5 font-semibold">{t.modules.offered}</th>
              <th className="px-3 py-2.5 text-right font-semibold">{t.modules.credits}</th>
              {exams.length > 0 && (
                <>
                  <th className="px-3 py-2.5 text-right font-semibold">{t.modules.failed}</th>
                  <th className="px-4 py-2.5 text-right font-semibold">{t.modules.average}</th>
                </>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map(({ module: m, stats }) => (
              <tr key={m.id} data-tone={pack.tone(m.area)} className="hover:bg-shade">
                <td className="px-4 py-2.5">
                  <span className="flex items-center gap-2.5">
                    <span aria-hidden className="swatch" />
                    <Link href={`/module?id=${encodeURIComponent(m.id)}`} className="font-semibold hover:underline">
                      {title(m)}
                    </Link>
                    <span className="sr-only">{text(pack.area(m.area).name)}</span>
                    {m.code && <span className="text-sm whitespace-nowrap text-muted">{m.code}</span>}
                  </span>
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap text-muted">{t.term(m.term)}</td>
                <td className="px-3 py-2.5 text-right">{number(m.credits)}</td>
                {exams.length > 0 && (
                  <>
                    <td className="px-3 py-2.5 text-right">{stats ? percent(stats.failRate) : "–"}</td>
                    <td className="px-4 py-2.5 text-right">{stats?.passedAverage ? grade(stats.passedAverage, 2) : "–"}</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-5 text-muted">{t.modules.noMatch}</p>}
      </div>
    </>
  );
}
