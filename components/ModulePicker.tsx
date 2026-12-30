"use client";

import { useDraggable } from "@dnd-kit/core";
import { Plus, Search } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import type { Module } from "@/lib/domain/pack";
import type { Audit } from "@/lib/domain/audit";
import { addModule, placedModuleIds } from "@/lib/domain/plan";
import { compareSemesters } from "@/lib/domain/semester";
import { summaryOf } from "@/lib/domain/statistics";
import type { SemesterId } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n";
import { addOwn, updatePlan, useApp } from "@/lib/store";
import { ownModule } from "@/lib/transcript/transcript";
import { BlockContent, blockProps } from "./ModuleBlock";

const VISIBLE = 12;

export function matches(m: Module, query: string): boolean {
  const code = m.code ?? m.id;
  const text = `${m.name} ${m.nameEn ?? ""} ${code} ${code.replaceAll(" ", "")}`.toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => text.includes(word));
}

/** The way in without dragging: works on phones, with a keyboard and with a screen reader. */
export function AddTo({ moduleId, compact = false }: { moduleId: string; compact?: boolean }) {
  const { pack, plan } = useApp();
  const { t, title } = useI18n();
  const option = (id: SemesterId) => (
    <option key={id} value={id}>
      {t.semester(id)}
    </option>
  );
  const ids = plan.semesters.map((s) => s.id).sort(compareSemesters);
  // A retake may already have happened, but only after the exam that was failed.
  const failedIn = plan.semesters.filter((s) => s.entries.some((e) => e.moduleId === moduleId && e.status === "failed")).map((s) => s.id);
  const past = ids.filter((id) => compareSemesters(id, plan.current) < 0 && failedIn.every((f) => compareSemesters(id, f) > 0));
  const select = (
    <select
      className={compact ? "absolute inset-0 w-full cursor-pointer opacity-0" : "field w-full"}
      value=""
      aria-label={t.plan.addToLabel(title(pack.module(moduleId)))}
      onChange={(e) => updatePlan((p) => addModule(p, moduleId, e.target.value as SemesterId))}
    >
      <option value="" disabled>
        {t.plan.addTo}
      </option>
      {ids.filter((id) => compareSemesters(id, plan.current) >= 0).map(option)}
      {past.length > 0 && <optgroup label={t.plan.past}>{past.map(option)}</optgroup>}
    </select>
  );
  if (!compact) return select;
  // The menu of the browser behind a button, because a list of select boxes is hard to read.
  return (
    <span className="relative grid w-10 place-items-center rounded-[2px] border border-edge hover:bg-shade has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-action">
      <Plus size={17} aria-hidden />
      {select}
    </span>
  );
}

function DraggableModule({ moduleId, note }: { moduleId: string; note?: string }) {
  const { pack } = useApp();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `new:${moduleId}`, data: { moduleId } });
  const { lang, title, titleLang } = useI18n();
  const look = blockProps(pack, lang, { moduleId, status: "planned" });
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
      {note === undefined ? (
        <BlockContent moduleId={moduleId} status="planned" />
      ) : (
        <span className="min-w-0">
          <span className="block font-semibold" lang={titleLang(pack.module(moduleId))}>
            {title(pack.module(moduleId))}
          </span>
          <span className="text-muted">{note}</span>
        </span>
      )}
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

export function ModulePicker({ audit }: { audit: Audit }) {
  const { pack, plan } = useApp();
  const { t, text, percent } = useI18n();
  const [query, setQuery] = useState("");
  const [area, setArea] = useState("");
  const { openRetakes } = audit;
  const deferred = useDeferredValue(query);
  const free = useMemo(() => {
    const placed = placedModuleIds(plan);
    return pack.modules.filter((m) => !placed.has(m.id) && !openRetakes.includes(m.id) && (!area || m.area === area) && matches(m, deferred));
  }, [pack, plan, openRetakes, area, deferred]);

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
      <select className="field mt-2 w-full" name="area" aria-label={t.modules.area} value={area} onChange={(e) => setArea(e.target.value)}>
        <option value="">{t.plan.allAreas}</option>
        {audit.areas.map((a) => (
          <option key={a.id} value={a.id}>
            {t.plan.areaMissing(text(pack.area(a.id).name), a.missing)}
          </option>
        ))}
      </select>
      <ul className="mt-3 grid max-h-[26rem] gap-1.5 overflow-y-auto pr-1">
        {free.slice(0, VISIBLE).map((m) => {
          const stats = summaryOf(pack, m.id);
          return (
            <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-stretch gap-1.5">
              <DraggableModule moduleId={m.id} note={[t.credits(m.credits), m.term && t.term(m.term), stats && t.overview.failShare(percent(stats.failRate))].filter(Boolean).join(", ")} />
              <AddTo moduleId={m.id} compact />
            </li>
          );
        })}
      </ul>
      {free.length === 0 && <p className="text-[0.9375rem] text-muted">{t.plan.noMatch}</p>}
      {free.length > VISIBLE && <p className="mt-3 text-[0.8125rem] text-muted">{t.plan.more(free.length - VISIBLE)}</p>}
      <OwnEntry />
    </section>
  );
}

/** For what no handbook lists: courses from abroad, language courses, internships. */
function OwnEntry() {
  const { pack, plan } = useApp();
  const { t, text, grade } = useI18n();
  return (
    <details className="mt-4 border-t border-line pt-3">
      <summary className="text-[0.9375rem] font-semibold text-action">{t.plan.own}</summary>
      <p className="mt-1 text-sm text-muted">{t.plan.ownHint}</p>
      <form
        className="mt-3 grid grid-cols-2 gap-3 text-sm font-semibold"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const value = (name: string) => String(form.get(name)).trim();
          const result = value("grade");
          addOwn(ownModule(value("name"), value("area"), Number(value("credits")), result !== "ungraded"), value("semester") as SemesterId, Number(result) || undefined);
          e.currentTarget.reset();
        }}
      >
        <label className="col-span-2 grid gap-1">
          {t.plan.ownName}
          <input name="name" required maxLength={120} className="field w-full font-normal" />
        </label>
        <label className="grid gap-1">
          {t.plan.ownCredits}
          <input name="credits" type="number" required min={0.5} max={60} step={0.5} className="field w-full font-normal" />
        </label>
        <label className="grid gap-1">
          {t.plan.ownGrade}
          <select name="grade" className="field w-full font-normal">
            <option value="">{t.plan.ownNoResult}</option>
            <option value="ungraded">{t.plan.ownUngraded}</option>
            {pack.grades.map((g) => (
              <option key={g} value={g}>
                {grade(g)}
              </option>
            ))}
          </select>
        </label>
        <label className="col-span-2 grid gap-1">
          {t.modules.area}
          <select name="area" className="field w-full font-normal">
            {pack.areas.map((a) => (
              <option key={a.id} value={a.id}>
                {text(a.name)}
              </option>
            ))}
          </select>
        </label>
        <label className="col-span-2 grid gap-1">
          {t.plan.semester}
          <select name="semester" className="field w-full font-normal" defaultValue={plan.current}>
            {plan.semesters.map((s) => (
              <option key={s.id} value={s.id}>
                {t.semester(s.id)}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn col-span-2">
          {t.plan.ownAction}
        </button>
      </form>
    </details>
  );
}
