import type { Pack } from "./pack";
import { compareSemesters, termOf } from "./semester";
import type { Entry, Plan, SemesterId, Term } from "./types";

/**
 * What stands out in a plan, as data. The words come from lib/i18n.
 *
 * A problem keeps the student from the degree. A note is worth knowing and nothing more. Handbooks
 * recommend a lot, but only the regulations can refuse something, so a recommendation is neither.
 */
export type Finding = {
  severity: "problem" | "note";
  /** Entries to highlight on the board. */
  entryIds: string[];
} & (
  | { kind: "retake"; moduleId: string }
  | { kind: "admission"; moduleId: string; missing: string[]; semesterId: SemesterId }
  /** Too few credits before a module that asks for them. A note if exams of the same semester or modules still to be planned can close the gap. */
  | { kind: "credits"; moduleId: string; needed: number; reached: number; semesterId: SemesterId }
  /** Planned in a semester that is over. */
  | { kind: "result"; count: number }
  /** More planned in an area than it needs, and at least one module could go. */
  | { kind: "surplus"; areaId: string; credits: number }
  | { kind: "load"; semesterId: SemesterId; load: number }
  | { kind: "term"; moduleId: string; term: Term; semesterId: SemesterId }
);

export type AreaProgress = {
  id: string;
  required: number;
  earned: number;
  /** Still planned, on top of `earned`. */
  planned: number;
  missing: number;
};

export type Audit = {
  earned: number;
  /** The part of `earned` the exam office counts later, once the module around it is finished. */
  pending: number;
  /** Earned plus planned, each area counted up to what it requires. */
  covered: number;
  areas: AreaProgress[];
  /** Credits per semester. Failed attempts count zero. */
  loads: Record<SemesterId, number>;
  findings: Finding[];
  /** Failed modules without a retake in the plan. */
  openRetakes: string[];
  graduation: SemesterId | null;
  /** Everything required is planned and no problem is left. */
  complete: boolean;
};

export function audit(pack: Pack, plan: Plan): Audit {
  const creditsOf = (e: Entry) => (e.status === "failed" ? 0 : pack.module(e.moduleId).credits);
  const semesters = [...plan.semesters].sort((a, b) => compareSemesters(a.id, b.id));
  const placed = semesters.flatMap((s) => s.entries.map((entry) => ({ entry, semester: s.id })));
  const counting = placed.filter(({ entry }) => entry.status !== "failed");
  const open = counting.filter(({ entry }) => entry.status === "planned");
  const semesterOf = new Map(counting.map(({ entry, semester }) => [entry.moduleId, semester]));

  const loads = Object.fromEntries(
    semesters.map((s) => [s.id, s.entries.reduce((sum, e) => sum + creditsOf(e), 0)]),
  ) as Audit["loads"];

  const areas = pack.areas.map(({ id, credits: required }): AreaProgress => {
    const inArea = counting.filter(({ entry }) => pack.module(entry.moduleId).area === id);
    const sum = (status: Entry["status"]) =>
      inArea.filter(({ entry }) => entry.status === status).reduce((n, { entry }) => n + creditsOf(entry), 0);
    const earned = sum("passed");
    const planned = sum("planned");
    return { id, required, earned, planned, missing: Math.max(0, required - earned - planned) };
  });

  const failed = placed.filter(({ entry }) => entry.status === "failed");
  const failedIds = new Set(failed.map(({ entry }) => entry.moduleId));
  const openRetakes = [...failedIds].filter((id) => !semesterOf.has(id));

  const findings: Finding[] = openRetakes.map((moduleId) => ({
    kind: "retake",
    severity: "problem",
    moduleId,
    entryIds: failed.filter((f) => f.entry.moduleId === moduleId).map((f) => f.entry.id),
  }));

  // Only what is still planned. What somebody has passed was allowed.
  for (const { entry, semester } of open) {
    const { requires } = pack.module(entry.moduleId);
    if (requires?.type !== "required") continue;
    const missing = (requires.modules ?? []).filter((id) => {
      if (!requires.attendance) return !(semesterOf.has(id) && compareSemesters(semesterOf.get(id)!, semester) < 0);
      // Whoever only has to attend may have failed, and nothing says that it cannot be in the same semester.
      return !placed.some((p) => p.entry.moduleId === id && compareSemesters(p.semester, semester) <= 0);
    });
    if (missing.length === 0) continue;
    findings.push({ kind: "admission", severity: "problem", moduleId: entry.moduleId, missing, semesterId: semester, entryIds: [entry.id] });
  }

  const unplanned = areas.reduce((n, a) => n + a.missing, 0);
  for (const { entry, semester } of open) {
    const { minCredits } = pack.module(entry.moduleId);
    if (!minCredits) continue;
    const until = (inclusive: boolean) =>
      counting
        .filter((p) => p.entry !== entry && compareSemesters(p.semester, semester) < (inclusive ? 1 : 0))
        .reduce((n, p) => n + creditsOf(p.entry), 0);
    const reached = until(false);
    if (reached >= minCredits.credits) continue;
    findings.push({
      kind: "credits",
      severity: Math.max(until(true), reached + unplanned) >= minCredits.credits ? "note" : "problem",
      moduleId: entry.moduleId,
      needed: minCredits.credits,
      reached,
      semesterId: semester,
      entryIds: [entry.id],
    });
  }

  const isPast = (id: SemesterId) => compareSemesters(id, plan.current) < 0;
  const unresolved = open.filter(({ semester }) => isPast(semester));
  if (unresolved.length > 0) {
    findings.push({ kind: "result", severity: "note", count: unresolved.length, entryIds: unresolved.map(({ entry }) => entry.id) });
  }

  for (const { id } of semesters) {
    if (compareSemesters(id, plan.current) >= 0 && loads[id] > pack.heaviest) {
      findings.push({ kind: "load", severity: "note", semesterId: id, load: loads[id], entryIds: [] });
    }
  }

  for (const { entry, semester } of open) {
    const { id: moduleId, term } = pack.module(entry.moduleId);
    // A retake only needs the exam. Only first attempts need the lecture.
    if (isPast(semester) || failedIds.has(moduleId) || entry.parts || !term || term === "both" || term === termOf(semester)) continue;
    findings.push({ kind: "term", severity: "note", moduleId, term, semesterId: semester, entryIds: [entry.id] });
  }

  for (const a of areas) {
    const surplus = a.earned + a.planned - a.required;
    const removable = open.filter(({ entry }) => pack.module(entry.moduleId).area === a.id && creditsOf(entry) <= surplus + 0.01 && creditsOf(entry) > 0);
    if (removable.length > 0) findings.push({ kind: "surplus", severity: "note", areaId: a.id, credits: surplus, entryIds: [] });
  }

  const covered = areas.reduce((n, a) => n + Math.min(a.required, a.earned + a.planned), 0);
  const reached = covered >= pack.total - 0.01;

  return {
    earned: areas.reduce((n, a) => n + a.earned, 0),
    pending: counting.filter(({ entry }) => entry.pending).reduce((n, { entry }) => n + creditsOf(entry), 0),
    covered,
    areas,
    loads,
    findings,
    openRetakes,
    graduation: reached ? (semesters.filter((s) => loads[s.id] > 0).at(-1)?.id ?? null) : null,
    complete: reached && findings.every((f) => f.severity !== "problem"),
  };
}
