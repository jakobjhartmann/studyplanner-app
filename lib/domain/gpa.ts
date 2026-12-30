import { getModule } from "./catalog";
import { gradeWeight } from "./regulation";
import type { Plan } from "./types";

/** Passing grades in the German system, best first. */
export const PASSING_GRADES = [1, 1.3, 1.7, 2, 2.3, 2.7, 3, 3.3, 3.7, 4] as const;

export type Weighted = { grade: number; weight: number };

export function weightedMean(items: Weighted[]): number | null {
  const weight = items.reduce((n, i) => n + i.weight, 0);
  if (weight === 0) return null;
  return items.reduce((n, i) => n + i.grade * i.weight, 0) / weight;
}

export function nearestGrade(value: number): number {
  return PASSING_GRADES.reduce((best, g) => (Math.abs(g - value) < Math.abs(best - value) ? g : best));
}

function split(plan: Plan) {
  const passed: Weighted[] = [];
  const open: { moduleId: string; weight: number }[] = [];
  for (const entry of plan.semesters.flatMap((s) => s.entries)) {
    const weight = gradeWeight(getModule(entry.moduleId));
    if (weight === 0) continue;
    if (entry.status === "bestanden" && entry.grade !== undefined) passed.push({ grade: entry.grade, weight });
    if (entry.status === "geplant") open.push({ moduleId: entry.moduleId, weight });
  }
  return { passed, open };
}

export function currentGrade(plan: Plan): number | null {
  return weightedMean(split(plan).passed);
}

export type Projection = { expected: number | null; best: number | null; worst: number | null };

export function project(plan: Plan, assume: (moduleId: string) => number): Projection {
  const { passed, open } = split(plan);
  const withGrade = (grade: (id: string) => number) =>
    weightedMean([...passed, ...open.map((o) => ({ grade: grade(o.moduleId), weight: o.weight }))]);
  return { expected: withGrade(assume), best: withGrade(() => 1), worst: withGrade(() => 4) };
}

/** Average needed across everything still open to land on `target`. May be out of reach (< 1). */
export function neededAverage(plan: Plan, target: number): number | null {
  const { passed, open } = split(plan);
  const done = passed.reduce((n, p) => n + p.weight, 0);
  const left = open.reduce((n, o) => n + o.weight, 0);
  if (left === 0) return null;
  return (target * (done + left) - passed.reduce((n, p) => n + p.grade * p.weight, 0)) / left;
}
