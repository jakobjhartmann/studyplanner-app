/** Pure operations on a plan. Every function returns a new plan. */
import { getModule } from "./catalog";
import { compareSemesters, nextSemester } from "./semester";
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
  return new Set(
    plan.semesters.flatMap((s) => s.entries.filter((e) => e.status !== "nicht_bestanden").map((e) => e.moduleId)),
  );
}

export function addModule(plan: Plan, moduleId: string, to: SemesterId): Plan {
  if (placedModuleIds(plan).has(moduleId)) return plan;
  const entry: Entry = { id: moduleId, moduleId: getModule(moduleId).id, status: "geplant" };
  return mapEntries(plan, (entries, id) => (id === to ? [...entries, entry] : entries));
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
    id: status === "nicht_bestanden" ? `${found.entry.moduleId}#${attempts}` : found.entry.moduleId,
    moduleId: found.entry.moduleId,
    status,
    ...(status === "bestanden" && grade !== undefined ? { grade } : {}),
  };
  return mapEntries(plan, (entries) => entries.map((e) => (e.id === entryId ? next : e)));
}

export function addSemester(plan: Plan): Plan {
  const last = [...plan.semesters].sort((a, b) => compareSemesters(a.id, b.id)).at(-1);
  if (!last) return plan;
  return { ...plan, semesters: [...plan.semesters, { id: nextSemester(last.id), entries: [] }] };
}

export function removeEmptySemester(plan: Plan, id: SemesterId): Plan {
  return { ...plan, semesters: plan.semesters.filter((s) => s.id !== id || s.entries.length > 0) };
}
