import { describe, expect, it } from "vitest";
import { DEADLINES, icsFor, phaseOf } from "@/lib/deadlines";
import { DEMO_TODAY, demoPlan } from "@/lib/demo";
import { nextSemester, parseSemesterLabel, semesterLabel } from "@/lib/domain/semester";
import { parseState } from "@/lib/store";

describe("saved state", () => {
  it("survives a round trip", () => {
    const state = { plan: demoPlan(), assumptions: { BA: 1.3 }, checklist: ["o-woche"] };
    expect(parseState(JSON.stringify(state))).toEqual(state);
  });

  it.each([null, "", "{", "null", "{}", '{"plan":{"current":"2026-2","semesters":[]}}'])("rejects %s", (raw) => {
    expect(parseState(raw)).toBeNull();
  });

  it("rejects modules that no longer exist", () => {
    const plan = demoPlan();
    plan.semesters[0].entries[0].moduleId = "GONE";
    expect(parseState(JSON.stringify({ plan }))).toBeNull();
  });
});

describe("semesters", () => {
  it("counts across the year", () => {
    expect(nextSemester("2026-1")).toBe("2026-2");
    expect(nextSemester("2026-2")).toBe("2027-1");
    expect(semesterLabel("2026-2")).toBe("WiSe 26/27");
  });

  it.each([["WiSe23/24", "2023-2"], ["SS 2025", "2025-1"], ["WS 24/25", "2024-2"], ["Mai", null]])("reads %s", (label, id) => {
    expect(parseSemesterLabel(label)).toBe(id);
  });
});

describe("deadlines", () => {
  it("knows the open registration on demo day", () => {
    const main = DEADLINES.find((d) => d.id === "reg-main")!;
    expect(phaseOf(main, DEMO_TODAY)).toEqual({ state: "laeuft", days: 43 });
    expect(phaseOf(main, "2026-12-15").state).toBe("laeuft");
    expect(phaseOf(main, "2026-12-16").state).toBe("vorbei");
  });

  it("exports all-day events with an exclusive end", () => {
    const ics = icsFor([DEADLINES.find((d) => d.id === "exam-early")!]);
    expect(ics).toContain("DTSTART;VALUE=DATE:20261216");
    expect(ics).toContain("DTEND;VALUE=DATE:20261223");
  });
});
