"use client";

import { useDraggable, useDroppable } from "@dnd-kit/core";
import { Hourglass, Plus, X } from "lucide-react";
import type { Audit } from "@/lib/domain/audit";
import { compareSemesters } from "@/lib/domain/semester";
import type { Entry, Plan, Semester } from "@/lib/domain/types";
import { addSemester, removeEmptySemester } from "@/lib/domain/plan";
import { useI18n } from "@/lib/i18n";
import { updatePlan, useApp } from "@/lib/store";
import { BlockContent, blockProps } from "./ModuleBlock";

/** Distance between two marks on the scale, chosen so that the recommended load is one of them. */
const stepFor = (norm: number) => [6, 5, 4].find((s) => norm % s === 0) ?? norm / 5;

type BoardProps = { plan: Plan; audit: Audit; selected: string | null; onSelect: (entryId: string) => void };

export function Board({ plan, audit, selected, onSelect }: BoardProps) {
  const { pack } = useApp();
  const { t, number } = useI18n();
  const norm = pack.perSemester;
  const semesters = [...plan.semesters].sort((a, b) => compareSemesters(a.id, b.id));
  const flagged = new Set(audit.findings.filter((f) => f.severity === "problem").flatMap((f) => f.entryIds));
  // Leave headroom above the line, so an overfull semester has somewhere to stick out.
  const tallest = Math.max(norm + 8, ...Object.values(audit.loads).map((n) => n + 2));

  const step = stepFor(norm);
  const marks = Array.from({ length: Math.floor(tallest / step) + 1 }, (_, i) => i * step);
  const heightOf = (credits: number) => ({ top: `calc((var(--tallest) - ${credits}) * var(--u))` });

  return (
    <section aria-label={t.plan.title} className="min-w-0">
      <div className="board overflow-x-auto pb-1">
        <div
          className="relative isolate grid gap-x-2 gap-y-6 md:pl-7 md:grid-cols-[repeat(var(--n),minmax(7.75rem,1fr))]"
          style={{ "--n": semesters.length, "--tallest": tallest } as React.CSSProperties}
        >
          {marks.map((n) => (
            <div key={n} aria-hidden className="pointer-events-none absolute inset-x-0 -z-10 hidden md:block" style={heightOf(n)}>
              <span className={`absolute left-0 -translate-y-1/2 text-xs ${n === norm ? "font-bold" : "font-medium text-muted"}`}>
                {number(n)}
              </span>
              {n > 0 && n !== norm && <span className="absolute right-0 left-5 border-t border-ink/12" />}
            </div>
          ))}
          {/* Behind the modules, so it never strikes through a name. */}
          <div
            aria-hidden
            className="pointer-events-none absolute right-0 left-7 hidden border-t-2 border-dashed border-ink md:block"
            style={heightOf(norm)}
          >
            <span className="absolute -top-6 left-0 text-[0.8125rem] font-semibold">{t.plan.line(norm)}</span>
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
        <Legend pending={audit.pending > 0} />
        <button type="button" className="btn" onClick={() => updatePlan(addSemester)}>
          <Plus size={16} aria-hidden /> {t.plan.addSemester}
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
  const { pack } = useApp();
  const { t } = useI18n();
  const norm = pack.perSemester;
  const { setNodeRef, isOver } = useDroppable({ id: semester.id, disabled: phase < 0 });
  const over = load > pack.heaviest && phase >= 0;
  const label = t.semester(semester.id);
  const failed = semester.entries.filter((e) => e.status === "failed");
  const counting = semester.entries.filter((e) => e.status !== "failed");
  const entryProps = (entry: Entry) => ({ entry, flagged: flagged.has(entry.id), selected: selected === entry.id, onSelect });
  return (
    <div className="flex min-w-0 flex-col-reverse md:flex-col" role="group" aria-label={`${label}, ${t.credits(load)}`}>
      <div
        ref={setNodeRef}
        data-semester={semester.id}
        data-load={load}
        className={`relative isolate flex flex-col justify-end gap-[3px] md:h-[calc(var(--tallest)*var(--u))] ${isOver ? "bg-ink/8" : ""} transition-colors`}
      >
        <div
          aria-hidden
          className={`absolute inset-x-0 bottom-0 -z-10 hidden md:block ${phase === 0 ? "bg-shade" : ""}`}
          style={{ height: `calc(${norm} * var(--u) - 2px)` }}
        />
        {semester.entries.length === 0 && (
          <p className="px-2 py-4 text-center text-sm text-muted">{phase < 0 ? t.plan.emptyPast : t.plan.empty}</p>
        )}
        {/* Stacked from the ground up: the first module of a semester sits at the bottom. */}
        {[...counting].reverse().map((entry) => (
          <BoardEntry key={entry.id} {...entryProps(entry)} />
        ))}
        {over && (
          <div
            aria-hidden
            className="overload pointer-events-none absolute inset-x-0 hidden md:block"
            style={{ bottom: `calc(${norm} * var(--u))`, height: `calc(${load - norm} * var(--u) - 3px)` }}
          />
        )}
      </div>
      <div className="mb-2 border-t-2 border-ink pt-2 md:mb-0">
        <p className="flex items-center justify-between gap-1 text-[0.9375rem] font-bold">
          {label}
          {removable && (
            <button
              type="button"
              className="rounded-[2px] p-1 text-muted hover:text-ink"
              aria-label={t.plan.removeSemester(label)}
              onClick={() => updatePlan((p) => removeEmptySemester(p, semester.id))}
            >
              <X size={15} aria-hidden />
            </button>
          )}
        </p>
        <p className={`text-sm ${over ? "font-bold" : "text-muted"}`}>
          {t.plan.load(load, norm)}
          {phase === 0 && <span className="ml-1.5 rounded-[2px] bg-ink px-1.5 py-0.5 text-xs font-semibold text-white">{t.plan.now}</span>}
        </p>
        {/* A failed attempt earns nothing, so it has no place on the scale. */}
        {failed.map((entry) => (
          <BoardEntry key={entry.id} {...entryProps(entry)} />
        ))}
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
  const { pack } = useApp();
  const fixed = entry.status !== "planned";
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `entry:${entry.id}`,
    data: { entryId: entry.id, moduleId: entry.moduleId },
    disabled: fixed,
  });
  const { lang } = useI18n();
  const look = blockProps(pack, lang, { ...entry, flagged, selected });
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

function Legend({ pending }: { pending: boolean }) {
  const { pack } = useApp();
  const { t, text } = useI18n();
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted">
      {pack.areas.map((a) => (
        <li key={a.id} data-tone={pack.tone(a.id)} className="flex items-center gap-1.5">
          <span aria-hidden className="swatch" />
          {text(a.short)}
        </li>
      ))}
      <li>{t.plan.shades}</li>
      {pending && (
        <li className="flex items-center gap-1.5">
          <Hourglass size={13} strokeWidth={2.5} aria-hidden />
          {t.plan.pendingLegend}
        </li>
      )}
    </ul>
  );
}
