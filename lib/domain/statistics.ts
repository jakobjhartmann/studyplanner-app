import { nearestGrade } from "./gpa";
import type { ExamStatistic, Pack } from "./pack";

export type Summary = { participants: number; failed: number; failRate: number; passedAverage: number | null };

export function summarize(pack: Pack, exams: ExamStatistic[]): Summary | null {
  const totals = pack.gradeSteps.map((_, i) => exams.reduce((n, e) => n + e.counts[i], 0));
  const participants = totals.reduce((a, b) => a + b, 0);
  if (participants === 0) return null;
  const failed = totals.at(-1)!;
  const passed = participants - failed;
  const sum = pack.grades.reduce((n, g, i) => n + g * totals[i], 0);
  return { participants, failed, failRate: failed / participants, passedAverage: passed ? sum / passed : null };
}

export const summaryOf = (pack: Pack, moduleId: string) => summarize(pack, pack.statistics(moduleId));

/** What a passing student typically gets. Without data: a bit better than the middle of the scale. */
export function typicalGrade(pack: Pack, moduleId: string): number {
  const average = summaryOf(pack, moduleId)?.passedAverage;
  return average ? nearestGrade(pack, average) : pack.grades[Math.floor(pack.grades.length * 0.4)];
}
