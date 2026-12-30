"use client";

import { useDraggable } from "@dnd-kit/core";
import { Search } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import type { Module } from "@/lib/domain/pack";
import { addModule, placedModuleIds } from "@/lib/domain/plan";
import { compareSemesters } from "@/lib/domain/semester";
import { summaryOf } from "@/lib/domain/statistics";
import type { SemesterId } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n";
import { updatePlan, useApp } from "@/lib/store";
import { BlockContent, blockProps } from "./ModuleBlock";

const VISIBLE = 12;

export function matches(m: Module, query: string): boolean {
  const code = m.code ?? m.id;
  const text = `${m.name} ${code} ${code.replaceAll(" ", "")}`.toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => text.includes(word));
}

/** The way in without dragging: works on phones, with a keyboard and with a screen reader. */
export function AddTo({ moduleId }: { moduleId: string }) {
  const { pack, plan } = useApp();
  const { t } = useI18n();
  const option = (id: SemesterId) => (
    <option key={id} value={id}>
      {t.semester(id)}
    </option>
  );
  const ids = plan.semesters.map((s) => s.id).sort(compareSemesters);
  // A retake may already have happened, but only after the exam that was failed.
  const failedIn = plan.semesters.filter((s) => s.entries.some((e) => e.moduleId === moduleId && e.status === "failed")).map((s) => s.id);
  const past = ids.filter((id) => compareSemesters(id, plan.current) < 0 && failedIn.every((f) => compareSemesters(id, f) > 0));
  return (
    <select
      className="field w-full"
      value=""
      aria-label={t.plan.addToLabel(pack.module(moduleId).name)}
      onChange={(e) => updatePlan((p) => addModule(p, moduleId, e.target.value as SemesterId))}
    >
      <option value="" disabled>
        {t.plan.addTo}
      </option>
      {ids.filter((id) => compareSemesters(id, plan.current) >= 0).map(option)}
      {past.length > 0 && <optgroup label={t.plan.past}>{past.map(option)}</optgroup>}
    </select>
  );
}

function DraggableModule({ moduleId }: { moduleId: string }) {
  const { pack } = useApp();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `new:${moduleId}`, data: { moduleId } });
  const look = blockProps(pack, { moduleId, status: "planned" });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      {...look}
      data-compact={undefined}
      style={{ ...look.style, height: "auto", minHeight: "2.75rem" }}
      className={`${look.className} cursor-grab touch-manipulation ${isDragging ? "opacity-30" : ""}`}
    >
      <BlockContent moduleId={moduleId} status="planned" />
    </div>
  );
}

export function RetakeTray({ moduleIds }: { moduleIds: string[] }) {
  const { t } = useI18n();
  return (
    <section className="panel p-4" aria-label={t.plan.retakes} data-testid="retakes">
      <h2 className="text-lg font-bold">{t.plan.retakes}</h2>
      <p className="mt-0.5 mb-3 text-[0.9375rem] text-muted">{t.plan.retakesHint}</p>
      <div className="grid gap-2">
        {moduleIds.map((id) => (
          <div key={id} className="grid gap-2">
            <DraggableModule moduleId={id} />
            <AddTo moduleId={id} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function ModulePicker({ retakes }: { retakes: string[] }) {
  const { pack, plan } = useApp();
  const { t, percent } = useI18n();
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const free = useMemo(() => {
    const placed = placedModuleIds(plan);
    return pack.modules.filter((m) => !placed.has(m.id) && !retakes.includes(m.id) && matches(m, deferred));
  }, [pack, plan, retakes, deferred]);

  return (
    <section className="panel p-4" aria-label={t.plan.add} data-testid="picker">
      <h2 className="text-lg font-bold">{t.plan.add}</h2>
      <label className="relative mt-3 block">
        <span className="sr-only">{t.plan.search}</span>
        <Search size={17} aria-hidden className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
        <input
          type="search"
          className="field w-full pl-9"
          placeholder={t.plan.searchPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <ul className="mt-3 grid max-h-[26rem] gap-3 overflow-y-auto pr-1">
        {free.slice(0, VISIBLE).map((m) => {
          const stats = summaryOf(pack, m.id);
          return (
            <li key={m.id}>
              <DraggableModule moduleId={m.id} />
              <div className="mt-1 grid grid-cols-[minmax(0,1fr)_8.5rem] items-center gap-2 text-[0.8125rem] text-muted">
                <span>
                  {[m.term && t.term(m.term), stats && t.plan.passRate(percent(1 - stats.failRate))].filter(Boolean).join(", ")}
                </span>
                <AddTo moduleId={m.id} />
              </div>
            </li>
          );
        })}
      </ul>
      {free.length === 0 && <p className="text-[0.9375rem] text-muted">{t.plan.noMatch}</p>}
      {free.length > VISIBLE && <p className="mt-3 text-[0.8125rem] text-muted">{t.plan.more(free.length - VISIBLE)}</p>}
    </section>
  );
}
