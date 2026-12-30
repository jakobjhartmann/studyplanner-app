import { audit } from "./audit";
import type { Pack } from "./pack";
import type { Plan } from "./types";

export type Weighted = { grade: number; weight: number };

export function weightedMean(items: Weighted[]): number | null {
  const weight = items.reduce((n, i) => n + i.weight, 0);
  if (weight === 0) return null;
  return items.reduce((n, i) => n + i.grade * i.weight, 0) / weight;
}

export function nearestGrade(pack: Pack, value: number): number {
  return pack.grades.reduce((best, g) => (Math.abs(g - value) < Math.abs(best - value) ? g : best));
}

/** Stands for everything the degree still needs and the plan does not have yet. */
export const REST = "rest";

type Graded = {
  /** What the exam office counts today. */
  counted: Weighted[];
  /** Passed with a grade, but only counted later. */
  waiting: Weighted[];
  open: { moduleId: string; weight: number }[];
};

function split(pack: Pack, plan: Plan): Graded {
  const result: Graded = { counted: [], waiting: [], open: [] };
  for (const { moduleId, status, grade, pending } of plan.semesters.flatMap((s) => s.entries)) {
    const weight = pack.weight(moduleId);
    if (weight === 0) continue;
    if (status === "passed" && grade !== undefined) result[pending ? "waiting" : "counted"].push({ grade, weight });
    if (status === "planned") result.open.push({ moduleId, weight });
  }
  const rest = unplannedWeight(pack, plan);
  if (rest > 0) result.open.push({ moduleId: REST, weight: rest });
  return result;
}

/** Weight of what is not planned yet: the credits missing in each area, weighted like the modules left in it. */
export function unplannedWeight(pack: Pack, plan: Plan): number {
  const placed = new Set(plan.semesters.flatMap((s) => s.entries.filter((e) => e.status !== "failed").map((e) => e.moduleId)));
  return audit(pack, plan).areas.reduce((sum, { id, missing }) => {
    if (missing < 0.01) return sum;
    const left = pack.modules.filter((m) => m.area === id && !placed.has(m.id) && !pack.isOwn(m.id));
    const credits = left.reduce((n, m) => n + m.credits, 0);
    return sum + missing * (credits > 0 ? left.reduce((n, m) => n + pack.weight(m.id), 0) / credits : 1);
  }, 0);
}

export function currentGrade(pack: Pack, plan: Plan): number | null {
  return weightedMean(split(pack, plan).counted);
}

export type Projection = { expected: number | null; best: number | null; worst: number | null };

/** The final grade of the whole degree. `assume` is asked for every open module, and for REST. */
export function project(pack: Pack, plan: Plan, assume: (moduleId: string) => number): Projection {
  const { counted, waiting, open } = split(pack, plan);
  const withGrade = (grade: (id: string) => number) =>
    weightedMean([...counted, ...waiting, ...open.map((o) => ({ grade: grade(o.moduleId), weight: o.weight }))]);
  return { expected: withGrade(assume), best: withGrade(() => pack.grades[0]), worst: withGrade(() => pack.grades.at(-1)!) };
}

/** What the certificate says: some universities keep one decimal and cut the rest. */
export const cut = (value: number) => Math.floor(value * 10 + 1e-6) / 10;

/** Average needed across everything still open to land on `target`. May be out of reach. */
export function neededAverage(pack: Pack, plan: Plan, target: number): number | null {
  const { counted, waiting, open } = split(pack, plan);
  const passed = [...counted, ...waiting];
  // If the rest is cut off, 2.09 is still a 2.0.
  const limit = pack.data.grades.cut ? target + 0.0999 : target;
  const done = passed.reduce((n, p) => n + p.weight, 0);
  const left = open.reduce((n, o) => n + o.weight, 0);
  if (left === 0) return null;
  return (limit * (done + left) - passed.reduce((n, p) => n + p.grade * p.weight, 0)) / left;
}
