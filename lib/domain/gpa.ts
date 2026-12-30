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

function split(pack: Pack, plan: Plan) {
  const passed: Weighted[] = [];
  const open: { moduleId: string; weight: number }[] = [];
  for (const { moduleId, status, grade, pending } of plan.semesters.flatMap((s) => s.entries)) {
    const weight = pack.weight(moduleId);
    if (weight === 0) continue;
    if (status === "passed" && grade !== undefined && !pending) passed.push({ grade, weight });
    if (status === "planned") open.push({ moduleId, weight });
  }
  return { passed, open };
}

export function currentGrade(pack: Pack, plan: Plan): number | null {
  return weightedMean(split(pack, plan).passed);
}

export type Projection = { expected: number | null; best: number | null; worst: number | null };

export function project(pack: Pack, plan: Plan, assume: (moduleId: string) => number): Projection {
  const { passed, open } = split(pack, plan);
  const withGrade = (grade: (id: string) => number) =>
    weightedMean([...passed, ...open.map((o) => ({ grade: grade(o.moduleId), weight: o.weight }))]);
  return { expected: withGrade(assume), best: withGrade(() => pack.grades[0]), worst: withGrade(() => pack.grades.at(-1)!) };
}

/** Average needed across everything still open to land on `target`. May be out of reach. */
export function neededAverage(pack: Pack, plan: Plan, target: number): number | null {
  const { passed, open } = split(pack, plan);
  const done = passed.reduce((n, p) => n + p.weight, 0);
  const left = open.reduce((n, o) => n + o.weight, 0);
  if (left === 0) return null;
  return (target * (done + left) - passed.reduce((n, p) => n + p.grade * p.weight, 0)) / left;
}
