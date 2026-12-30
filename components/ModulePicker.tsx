"use client";

import { useDraggable } from "@dnd-kit/core";
import { Search } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { getModule, MODULES } from "@/lib/domain/catalog";
import { addModule, placedModuleIds } from "@/lib/domain/plan";
import { compareSemesters, semesterLabel } from "@/lib/domain/semester";
import { statisticsFor, summarize } from "@/lib/domain/statistics";
import type { Module, Plan, SemesterId } from "@/lib/domain/types";
import { formatPercent, termLabel } from "@/lib/format";
import { updatePlan } from "@/lib/store";
import { BlockContent, blockProps } from "./ModuleBlock";

const VISIBLE = 12;

export function matches(m: Module, query: string): boolean {
  const text = `${m.name} ${m.code} ${m.code.replace(" ", "")}`.toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => text.includes(word));
}

/** The way in without dragging: works on phones, with a keyboard and with a screen reader. */
export function AddTo({ moduleId, plan }: { moduleId: string; plan: Plan }) {
  const open = plan.semesters.filter((s) => compareSemesters(s.id, plan.current) >= 0);
  return (
    <select
      className="field w-full"
      value=""
      aria-label={`${getModule(moduleId).name} einplanen`}
      onChange={(e) => updatePlan((p) => addModule(p, moduleId, e.target.value as SemesterId))}
    >
      <option value="" disabled>
        Einplanen im …
      </option>
      {open.map((s) => (
        <option key={s.id} value={s.id}>
          {semesterLabel(s.id)}
        </option>
      ))}
    </select>
  );
}

function DraggableModule({ moduleId }: { moduleId: string }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `new:${moduleId}`,
    data: { moduleId },
  });
  const look = blockProps({ moduleId, status: "geplant" });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      {...look}
      data-module={moduleId}
      style={{ ...look.style, height: "auto", minHeight: "2.75rem" }}
      className={`${look.className} cursor-grab touch-manipulation ${isDragging ? "opacity-30" : ""}`}
    >
      <BlockContent moduleId={moduleId} status="geplant" />
    </div>
  );
}

export function RetakeTray({ moduleIds, plan }: { moduleIds: string[]; plan: Plan }) {
  return (
    <section className="panel p-4" aria-label="Nachzuholen" data-testid="retakes">
      <h2 className="text-lg font-bold">Nachzuholen</h2>
      <p className="mt-0.5 mb-3 text-[0.9375rem] text-muted">Zieh den nächsten Versuch in ein Semester.</p>
      <div className="grid gap-2">
        {moduleIds.map((id) => (
          <div key={id} className="grid gap-2">
            <DraggableModule moduleId={id} />
            <AddTo moduleId={id} plan={plan} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function ModulePicker({ plan, retakes }: { plan: Plan; retakes: string[] }) {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const free = useMemo(() => {
    const placed = placedModuleIds(plan);
    return MODULES.filter((m) => !placed.has(m.id) && !retakes.includes(m.id) && matches(m, deferred));
  }, [plan, retakes, deferred]);

  return (
    <section className="panel p-4" aria-label="Module hinzufügen">
      <h2 className="text-lg font-bold">Module hinzufügen</h2>
      <label className="relative mt-3 block">
        <span className="sr-only">Module durchsuchen</span>
        <Search size={17} aria-hidden className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
        <input
          type="search"
          className="field w-full pl-9"
          placeholder="Name oder Kürzel"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <ul className="mt-3 grid max-h-[26rem] gap-3 overflow-y-auto pr-1">
        {free.slice(0, VISIBLE).map((m) => {
          const stats = summarize(statisticsFor(m.id));
          return (
            <li key={m.id}>
              <DraggableModule moduleId={m.id} />
              <p className="mt-1 text-[0.8125rem] text-muted">
                {termLabel(m.term)}
                {stats && `, ${formatPercent(1 - stats.failRate)} bestehen`}
              </p>
            </li>
          );
        })}
      </ul>
      {free.length === 0 && <p className="text-[0.9375rem] text-muted">Kein freies Modul passt zu dieser Suche.</p>}
      {free.length > VISIBLE && (
        <p className="mt-3 text-[0.8125rem] text-muted">{free.length - VISIBLE} weitere. Grenze die Suche ein.</p>
      )}
    </section>
  );
}
