"use client";

import { useDraggable, useDroppable } from "@dnd-kit/core";
import { Plus, X } from "lucide-react";
import type { Audit } from "@/lib/domain/audit";
import { AREAS, SEMESTER_ECTS } from "@/lib/domain/regulation";
import { compareSemesters, semesterLabel } from "@/lib/domain/semester";
import type { Entry, Plan, Semester } from "@/lib/domain/types";
import { addSemester, removeEmptySemester } from "@/lib/domain/plan";
import { updatePlan } from "@/lib/store";
import { BlockContent, blockProps } from "./ModuleBlock";

type BoardProps = { plan: Plan; audit: Audit; selected: string | null; onSelect: (entryId: string) => void };

export function Board({ plan, audit, selected, onSelect }: BoardProps) {
  const semesters = [...plan.semesters].sort((a, b) => compareSemesters(a.id, b.id));
  const flagged = new Set(audit.findings.flatMap((f) => f.entryIds));
  // Leave headroom above the line, so an overfull semester has somewhere to stick out.
  const tallest = Math.max(SEMESTER_ECTS + 8, ...Object.values(audit.loads).map((n) => n + 2));

  return (
    <section aria-label="Semesterplan" className="min-w-0">
      <div className="overflow-x-auto pb-1">
        <div
          className="relative grid gap-x-2 gap-y-6 md:grid-cols-[repeat(var(--n),minmax(7.75rem,1fr))]"
          style={{ "--n": semesters.length, "--tallest": tallest } as React.CSSProperties}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 z-10 hidden border-t-2 border-dashed border-ink/55 md:block"
            style={{ top: `calc((var(--tallest) - ${SEMESTER_ECTS}) * var(--u))` }}
          >
            <span className="absolute -top-6 left-0 text-[0.8125rem] font-semibold">30 ECTS</span>
          </div>
          {semesters.map((s) => (
            <Column
              key={s.id}
              semester={s}
              load={audit.loads[s.id]}
              phase={Math.sign(compareSemesters(s.id, plan.current))}
              flagged={flagged}
              selected={selected}
              onSelect={onSelect}
              removable={s.entries.length === 0 && s === semesters.at(-1)}
            />
          ))}
        </div>
      </div>
      <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-3">
        <Legend />
        <button type="button" className="btn" onClick={() => updatePlan(addSemester)}>
          <Plus size={16} aria-hidden /> Semester anhängen
        </button>
      </div>
    </section>
  );
}

type ColumnProps = {
  semester: Semester;
  load: number;
  phase: number;
  flagged: Set<string>;
  selected: string | null;
  onSelect: (id: string) => void;
  removable: boolean;
};

function Column({ semester, load, phase, flagged, selected, onSelect, removable }: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: semester.id, disabled: phase < 0 });
  const over = load > SEMESTER_ECTS && phase >= 0;
  const label = semesterLabel(semester.id);
  return (
    <div className="flex min-w-0 flex-col-reverse md:flex-col" role="group" aria-label={`${label}, ${load} ECTS`}>
      <div
        ref={setNodeRef}
        data-semester={semester.id}
        className={`relative isolate flex flex-col justify-end gap-[3px] md:h-[calc(var(--tallest)*var(--u))] ${isOver ? "bg-action/10" : ""} rounded-t-md transition-colors`}
      >
        <div
          aria-hidden
          className={`absolute inset-x-0 bottom-0 -z-10 hidden rounded-t-md md:block ${phase < 0 ? "bg-transparent" : "bg-white/75"}`}
          style={{ height: `calc(${SEMESTER_ECTS} * var(--u))` }}
        />
        {semester.entries.length === 0 && (
          <p className="px-2 py-4 text-center text-sm text-muted">Modul hierher ziehen</p>
        )}
        {/* Stacked from the ground up: the first module of a semester sits at the bottom. */}
        {[...semester.entries].reverse().map((entry) => (
          <BoardEntry
            key={entry.id}
            entry={entry}
            flagged={flagged.has(entry.id)}
            selected={selected === entry.id}
            onSelect={onSelect}
          />
        ))}
      </div>
      <div className="mb-2 border-t-2 border-ink pt-2 md:mb-0">
        <p className="flex items-center justify-between gap-1 text-[0.9375rem] font-bold">
          {label}
          {removable && (
            <button
              type="button"
              className="rounded p-1 text-muted hover:text-ink"
              aria-label={`${label} entfernen`}
              onClick={() => updatePlan((p) => removeEmptySemester(p, semester.id))}
            >
              <X size={15} aria-hidden />
            </button>
          )}
        </p>
        <p className={`text-sm ${over ? "font-bold text-alert" : "text-muted"}`}>
          {load} von {SEMESTER_ECTS}
          {phase === 0 && <span className="ml-1.5 font-semibold text-action">jetzt</span>}
        </p>
      </div>
    </div>
  );
}

function BoardEntry({
  entry,
  flagged,
  selected,
  onSelect,
}: {
  entry: Entry;
  flagged: boolean;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const fixed = entry.status !== "geplant";
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `entry:${entry.id}`,
    data: { entryId: entry.id, moduleId: entry.moduleId },
    disabled: fixed,
  });
  const look = blockProps({ ...entry, flagged, selected });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      {...look}
      aria-disabled={undefined}
      aria-pressed={selected}
      aria-describedby={fixed ? undefined : attributes["aria-describedby"]}
      data-entry={entry.id}
      className={`${look.className} ${fixed ? "cursor-pointer" : "cursor-grab touch-manipulation"} ${isDragging ? "opacity-30" : ""}`}
      onClick={() => onSelect(entry.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !isDragging) {
          e.preventDefault();
          onSelect(entry.id);
          return;
        }
        listeners?.onKeyDown?.(e);
      }}
    >
      <BlockContent {...entry} flagged={flagged} />
    </div>
  );
}

function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted">
      {AREAS.map((a) => (
        <li key={a.id} data-area={a.id} className="flex items-center gap-1.5">
          <span aria-hidden className="size-3 rounded-[3px]" style={{ background: "var(--area)" }} />
          {a.short}
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="size-3 rounded-[3px] bg-ink" /> voll: bestanden
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="size-3 rounded-[3px] bg-ink/10 ring-1 ring-ink/40 ring-inset" /> hell: geplant
      </li>
    </ul>
  );
}
