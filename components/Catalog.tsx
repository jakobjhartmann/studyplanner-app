"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MODULES } from "@/lib/domain/catalog";
import { AREAS, getArea } from "@/lib/domain/regulation";
import { statisticsFor, summarize } from "@/lib/domain/statistics";
import type { AreaId, Term } from "@/lib/domain/types";
import { formatGrade, formatPercent, termLabel } from "@/lib/format";
import { matches } from "./ModulePicker";

const ROWS = MODULES.map((module) => ({ module, stats: summarize(statisticsFor(module.id)) }));
type Sort = "handbook" | "fail" | "grade";

export function Catalog() {
  const [query, setQuery] = useState("");
  const [area, setArea] = useState<AreaId | "">("");
  const [term, setTerm] = useState<Term | "">("");
  const [sort, setSort] = useState<Sort>("handbook");

  const rows = useMemo(() => {
    const found = ROWS.filter(
      ({ module: m }) =>
        matches(m, query) && (!area || m.area === area) && (!term || m.term === term || m.term === "beide"),
    );
    if (sort === "handbook") return found;
    const value = (r: (typeof ROWS)[number]) =>
      (sort === "fail" ? r.stats?.failRate : r.stats?.passedAverage) ?? Number.POSITIVE_INFINITY;
    return [...found].sort((a, b) => value(a) - value(b));
  }, [query, area, term, sort]);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="grid min-w-56 flex-1 gap-1 text-sm font-semibold">
          Suche
          <input type="search" className="field font-normal" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name oder Kürzel" />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Bereich
          <select className="field font-normal" value={area} onChange={(e) => setArea(e.target.value as AreaId | "")}>
            <option value="">Alle</option>
            {AREAS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Angebot
          <select className="field font-normal" value={term} onChange={(e) => setTerm(e.target.value as Term | "")}>
            <option value="">Alle</option>
            <option value="WiSe">im Winter</option>
            <option value="SoSe">im Sommer</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Sortierung
          <select className="field font-normal" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="handbook">wie im Handbuch</option>
            <option value="fail">niedrigste Durchfallquote</option>
            <option value="grade">beste Durchschnittsnote</option>
          </select>
        </label>
      </div>
      <p className="mb-2 text-sm text-muted" aria-live="polite">
        {rows.length} {rows.length === 1 ? "Modul" : "Module"}
      </p>
      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[44rem] text-[0.9375rem]">
          <thead className="text-left text-sm text-muted">
            <tr className="border-b border-line">
              <th className="px-4 py-2.5 font-semibold">Modul</th>
              <th className="px-3 py-2.5 font-semibold">Angebot</th>
              <th className="px-3 py-2.5 text-right font-semibold">ECTS</th>
              <th className="px-3 py-2.5 text-right font-semibold">Durchgefallen</th>
              <th className="px-4 py-2.5 text-right font-semibold">Schnitt (bestanden)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map(({ module: m, stats }) => (
              <tr key={m.id} data-area={m.area} className="hover:bg-ground/70">
                <td className="px-4 py-2.5">
                  <span className="flex items-center gap-2.5">
                    <span aria-hidden className="size-3 shrink-0 rounded-[3px]" style={{ background: "var(--area)" }} />
                    <Link href={`/module/${m.id}`} className="font-semibold hover:underline">
                      {m.name}
                    </Link>
                    <span className="sr-only">{getArea(m.area).name}</span>
                    <span className="text-sm whitespace-nowrap text-muted">{m.code}</span>
                  </span>
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap text-muted">{termLabel(m.term)}</td>
                <td className="px-3 py-2.5 text-right">{m.ects}</td>
                <td className="px-3 py-2.5 text-right">{stats ? formatPercent(stats.failRate) : "–"}</td>
                <td className="px-4 py-2.5 text-right">{stats?.passedAverage ? formatGrade(stats.passedAverage, 2) : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-5 text-muted">Kein Modul passt zu diesen Filtern.</p>}
      </div>
    </>
  );
}
