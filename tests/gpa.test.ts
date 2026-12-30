import { describe, expect, it } from "vitest";
import { currentGrade, nearestGrade, neededAverage, project, weightedMean } from "@/lib/domain/gpa";
import { addModule } from "@/lib/domain/plan";
import { summarize, summaryOf, typicalGrade } from "@/lib/domain/statistics";
import { lena, muenster } from "./packs";

const complete = addModule(lena(), "QM2-1", "2026-2");

describe("grade weights", () => {
  it("sum to 100 % over a complete degree", () => {
    const active = complete.semesters.flatMap((s) => s.entries).filter((e) => e.status !== "failed");
    expect(active.reduce((n, e) => n + muenster.weight(e.moduleId), 0)).toBe(180);
  });

  it("match the percentages printed in the handbook", () => {
    const percent = (id: string) => muenster.share(id) * 100;
    expect(percent("BA")).toBeCloseTo(11.7, 1);
    expect(percent("BWL1")).toBeCloseTo(6.67, 2);
    expect(percent("VWL1")).toBeCloseTo(5, 2);
    expect(percent("QM2-1")).toBeCloseTo(3.33, 2);
    expect(percent("SK-1")).toBe(0);
  });
});

describe("grades", () => {
  it("weights the current grade by hand-checked numbers", () => {
    // (12*2.0 + 9*2.3 + 6*2.7 + 6*1.7 + 6*2.3 + 6*1.7 + 6*2.0) / 51
    expect(currentGrade(muenster, lena())).toBeCloseTo(107.1 / 51, 6);
  });

  it("has no grade without results", () => {
    expect(weightedMean([])).toBeNull();
    expect(currentGrade(muenster, { current: "2026-2", semesters: [] })).toBeNull();
  });

  it("keeps the projection between best and worst case", () => {
    const { best, expected, worst } = project(muenster, complete, (id) => typicalGrade(muenster, id));
    expect(best!).toBeLessThan(expected!);
    expect(expected!).toBeLessThan(worst!);
  });

  it("finds the average that lands exactly on the target", () => {
    const needed = neededAverage(muenster, complete, 2)!;
    expect(project(muenster, complete, () => needed).expected).toBeCloseTo(2, 6);
  });

  it("snaps to grades that exist", () => {
    expect(nearestGrade(muenster, 2.45)).toBe(2.3);
    expect(nearestGrade(muenster, 5)).toBe(4);
  });
});

describe("exam statistics", () => {
  it("backs the claim that one in five failed Data Science 1", () => {
    const summer = muenster.statistics("QM2-1").filter((e) => e.semester === "2025-1");
    expect(summarize(muenster, summer)).toMatchObject({ participants: 648, failed: 127 });
    expect(summarize(muenster, summer)!.failRate).toBeCloseTo(0.196, 3);
  });

  it("copes with modules without data", () => {
    expect(summaryOf(muenster, "BA")).toBeNull();
    expect(typicalGrade(muenster, "BA")).toBe(2.3);
  });
});
