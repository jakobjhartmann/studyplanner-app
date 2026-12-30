/** Pure operations on a plan. Every function returns a new plan. */
import type { Pack } from "./pack";
import { compareSemesters, nextSemester, termOf } from "./semester";
import type { Entry, EntryStatus, Plan, SemesterId } from "./types";

const mapEntries = (plan: Plan, change: (entries: Entry[], id: SemesterId) => Entry[]): Plan => ({
  ...plan,
  semesters: plan.semesters.map((s) => ({ ...s, entries: change(s.entries, s.id) })),
});

export function findEntry(plan: Plan, entryId: string): { entry: Entry; semester: SemesterId } | null {
  for (const s of plan.semesters) {
    const entry = s.entries.find((e) => e.id === entryId);
    if (entry) return { entry, semester: s.id };
  }
  return null;
}

/** Modules that are passed or planned. A failed attempt alone does not count. */
export function placedModuleIds(plan: Plan): Set<string> {
  return new Set(plan.semesters.flatMap((s) => s.entries.filter((e) => e.status !== "failed").map((e) => e.moduleId)));
}

/** In a past semester the module counts as passed, everywhere else as planned. */
export function addModule(plan: Plan, moduleId: string, to: SemesterId): Plan {
  if (placedModuleIds(plan).has(moduleId)) return plan;
  const status = compareSemesters(to, plan.current) < 0 ? "passed" : "planned";
  return mapEntries(plan, (entries, id) => (id === to ? [...entries, { id: moduleId, moduleId, status }] : entries));
}

export function moveEntry(plan: Plan, entryId: string, to: SemesterId): Plan {
  const found = findEntry(plan, entryId);
  if (!found || found.semester === to) return plan;
  return mapEntries(plan, (entries, id) => {
    if (id === found.semester) return entries.filter((e) => e.id !== entryId);
    return id === to ? [...entries, found.entry] : entries;
  });
}

export function removeEntry(plan: Plan, entryId: string): Plan {
  return mapEntries(plan, (entries) => entries.filter((e) => e.id !== entryId));
}

export function setResult(plan: Plan, entryId: string, status: EntryStatus, grade?: number): Plan {
  const found = findEntry(plan, entryId);
  if (!found) return plan;
  const attempts = plan.semesters.flatMap((s) => s.entries).filter((e) => e.moduleId === found.entry.moduleId).length;
  const next: Entry = {
    // A failed attempt gives its id away, so the retake can take the module's own id.
    id: status === "failed" ? `${found.entry.moduleId}#${attempts}` : found.entry.moduleId,
    moduleId: found.entry.moduleId,
    status,
    ...(status === "passed" && grade !== undefined ? { grade } : {}),
  };
  return mapEntries(plan, (entries) => entries.map((e) => (e.id === entryId ? next : e)));
}

/** The exam office has started to count it. */
export function settle(plan: Plan, entryId: string): Plan {
  return mapEntries(plan, (entries) => entries.map((e) => (e.id === entryId ? { ...e, pending: undefined } : e)));
}

export function addSemester(plan: Plan): Plan {
  const last = [...plan.semesters].sort((a, b) => compareSemesters(a.id, b.id)).at(-1);
  if (!last) return plan;
  return { ...plan, semesters: [...plan.semesters, { id: nextSemester(last.id), entries: [] }] };
}

export function removeEmptySemester(plan: Plan, id: SemesterId): Plan {
  return { ...plan, semesters: plan.semesters.filter((s) => s.id !== id || s.entries.length > 0) };
}

/** The pack's fictional student. */
export function demoPlan(pack: Pack): Plan | null {
  const demo = pack.data.demo;
  if (!demo) return null;
  return {
    current: demo.current as SemesterId,
    semesters: demo.semesters.map((s) => ({
      id: s.id as SemesterId,
      entries: s.entries.map(({ module: moduleId, status, grade }, i) => ({
        id: status === "failed" ? `${moduleId}#${i + 1}` : moduleId,
        moduleId,
        status,
        ...(grade !== undefined ? { grade } : {}),
      })),
    })),
  };
}

/** Moves a student's plan on to today's semester, and makes sure that it has a column. */
export function advance(plan: Plan, now: SemesterId): Plan {
  if (compareSemesters(now, plan.current) <= 0) return plan;
  let next: Plan = { ...plan, current: now };
  while (next.semesters.length > 0 && next.semesters.every((s) => compareSemesters(s.id, now) < 0)) next = addSemester(next);
  return next;
}

type Start = {
  start: SemesterId;
  current: SemesterId;
  /** Fill in the official curriculum from the current semester on. */
  prefill: boolean;
  /** Modules of the curriculum's past semesters that the student has confirmed as passed. */
  passed?: string[];
};

/** What the official curriculum had planned before the current semester. */
export function pastModules(pack: Pack, start: SemesterId, current: SemesterId): { semester: SemesterId; modules: string[] }[] {
  const past: { semester: SemesterId; modules: string[] }[] = [];
  let id = start;
  for (const modules of pack.data.curriculum?.[termOf(start)] ?? []) {
    if (compareSemesters(id, current) >= 0) break;
    if (modules.length) past.push({ semester: id, modules });
    id = nextSemester(id);
  }
  return past;
}

/** A new student's plan: empty, or filled in from the official curriculum. */
export function newPlan(pack: Pack, { start, current, prefill, passed = [] }: Start): Plan {
  const official = (prefill && pack.data.curriculum?.[termOf(start)]) || [];
  const length = Math.max(official.length, Math.ceil(pack.total / pack.perSemester));
  let plan: Plan = { current, semesters: [] };
  for (let id = start, i = 0; i < length || compareSemesters(id, current) <= 0; id = nextSemester(id), i += 1) {
    plan.semesters.push({ id, entries: [] });
    const isPast = compareSemesters(id, current) < 0;
    for (const moduleId of official[i] ?? []) if (!isPast || passed.includes(moduleId)) plan = addModule(plan, moduleId, id);
  }
  return plan;
}
