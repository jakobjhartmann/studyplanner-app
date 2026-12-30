import raw from "@/data/exam-statistics.json";
import { nearestGrade } from "./gpa";

/** One count per grade step, the last one being 5.0 (failed). */
export const GRADE_STEPS = [1, 1.3, 1.7, 2, 2.3, 2.7, 3, 3.3, 3.7, 4, 5] as const;

export type ExamStatistic = { semester: string; grades: number[] };

const data = raw as Record<string, ExamStatistic[]>;

export type Summary = { participants: number; failed: number; failRate: number; passedAverage: number | null };

export function statisticsFor(moduleId: string): ExamStatistic[] {
  return data[moduleId] ?? [];
}

export function summarize(exams: ExamStatistic[]): Summary | null {
  if (exams.length === 0) return null;
  const totals = GRADE_STEPS.map((_, i) => exams.reduce((n, e) => n + e.grades[i], 0));
  const participants = totals.reduce((a, b) => a + b, 0);
  if (participants === 0) return null;
  const failed = totals.at(-1)!;
  const passed = participants - failed;
  const sum = GRADE_STEPS.slice(0, -1).reduce((n, g, i) => n + g * totals[i], 0);
  return { participants, failed, failRate: failed / participants, passedAverage: passed ? sum / passed : null };
}

/** What a passing student typically gets. The simulation starts from here. */
export function typicalGrade(moduleId: string): number {
  return nearestGrade(summarize(statisticsFor(moduleId))?.passedAverage ?? 2.3);
}
