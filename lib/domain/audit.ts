import type { Pack } from "./pack";
import { compareSemesters, termOf } from "./semester";
import type { Entry, Plan, SemesterId, Term } from "./types";

/** What is wrong, as data. The words come from lib/i18n. */
export type Finding = {
  /** Entries to highlight on the board. */
  entryIds: string[];
} & (
  | { kind: "retake"; moduleId: string; waiting: string[] }
  | { kind: "overload"; semesterId: SemesterId; load: number }
  | { kind: "order"; moduleId: string; dependents: string[]; strict: boolean; semesterId: SemesterId }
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
  /** Earned plus planned, each area counted up to what it requires. */
  covered: number;
  areas: AreaProgress[];
  /** Credits per semester. Failed attempts count zero. */
  loads: Record<SemesterId, number>;
  findings: Finding[];
  /** Failed modules without a retake in the plan. */
  openRetakes: string[];
  graduation: SemesterId | null;
  /** Everything required is planned and nothing is in conflict. */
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
    moduleId,
    waiting: open.map((o) => o.entry.moduleId).filter((id) => pack.module(id).requires?.modules.includes(moduleId)),
    entryIds: failed.filter((f) => f.entry.moduleId === moduleId).map((f) => f.entry.id),
  }));

  for (const { id } of semesters) {
    if (compareSemesters(id, plan.current) >= 0 && loads[id] > pack.perSemester) {
      findings.push({ kind: "overload", semesterId: id, load: loads[id], entryIds: [] });
    }
  }

  // One finding per missing prerequisite, so a single misplaced module reads as a single problem.
  const start = semesters[0] ? termOf(semesters[0].id) : "winter";
  const tooLate = new Map<string, { dependents: string[]; semester: SemesterId; strict: boolean }>();
  for (const { entry, semester } of open) {
    const { requires } = pack.module(entry.moduleId);
    for (const needed of requires?.modules ?? []) {
      const at = semesterOf.get(needed);
      if (!at || compareSemesters(at, semester) < 0) continue;
      if (pack.curriculumAllows(start, needed, entry.moduleId)) continue;
      const known = tooLate.get(needed) ?? { dependents: [], semester: at, strict: false };
      known.dependents.push(entry.moduleId);
      known.strict ||= requires!.type === "required";
      tooLate.set(needed, known);
    }
  }
  for (const [moduleId, { dependents, semester, strict }] of tooLate) {
    // Passed and planned entries carry the module's own id.
    findings.push({ kind: "order", moduleId, dependents, strict, semesterId: semester, entryIds: [...dependents, moduleId] });
  }

  for (const { entry, semester } of open) {
    const { id: moduleId, term } = pack.module(entry.moduleId);
    // A retake only needs the exam, and exams usually run every semester. Only first attempts need the lecture.
    if (failedIds.has(moduleId) || !term || term === "both" || term === termOf(semester)) continue;
    findings.push({ kind: "term", moduleId, term, semesterId: semester, entryIds: [entry.id] });
  }

  const covered = areas.reduce((n, a) => n + Math.min(a.required, a.earned + a.planned), 0);
  const reached = covered >= pack.total - 0.01;

  return {
    earned: areas.reduce((n, a) => n + a.earned, 0),
    covered,
    areas,
    loads,
    findings,
    openRetakes,
    graduation: reached ? (semesters.filter((s) => loads[s.id] > 0).at(-1)?.id ?? null) : null,
    complete: reached && findings.length === 0,
  };
}
