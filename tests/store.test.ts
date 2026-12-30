import { describe, expect, it } from "vitest";
import { icsFor, phaseOf } from "@/lib/deadlines";
import { nextSemester, parseSemesterLabel } from "@/lib/domain/semester";
import { parseProfile } from "@/lib/store";
import { lena, muenster } from "./packs";

const deadline = (id: string) => muenster.data.deadlines!.find((d) => d.id === id)!;
const today = muenster.data.demo!.today;

describe("saved profile", () => {
  it("survives a round trip", () => {
    const profile = { plan: lena(), demo: true, assumptions: { BA: 1.3 }, checklist: ["o-woche"], own: [] };
    expect(parseProfile(muenster, JSON.parse(JSON.stringify(profile)))).toEqual(profile);
  });

  it("keeps own achievements and drops entries that belong to nothing", () => {
    const own = [{ id: "own:schwedisch", name: "Schwedisch", credits: 6, area: "SPEZ" }, { id: "own:x", name: "X", credits: 6, area: "GONE" }];
    const plan = lena();
    plan.semesters[0].entries.push(...own.map((m) => ({ id: m.id, moduleId: m.id, status: "passed" as const })));
    const profile = parseProfile(muenster, { plan, own })!;
    expect(profile.own).toEqual([own[0]]);
    expect(profile.plan.semesters[0].entries.map((e) => e.id)).toContain("own:schwedisch");
    expect(profile.plan.semesters[0].entries.map((e) => e.id)).not.toContain("own:x");
  });

  it.each([null, "", {}, { plan: null }, { plan: { current: "2026-2", semesters: [] } }, { plan: { current: "2026-2", semesters: [null] } }])(
    "rejects %j",
    (value) => {
      expect(parseProfile(muenster, value)).toBeNull();
    },
  );

  it("keeps the plan when a corrected pack drops a module", () => {
    const plan = lena();
    const before = plan.semesters[0].entries.length;
    plan.semesters[0].entries[0].moduleId = "GONE";
    expect(parseProfile(muenster, { plan })!.plan.semesters[0].entries).toHaveLength(before - 1);
  });
});

describe("semesters", () => {
  it("counts across the year", () => {
    expect(nextSemester("2026-1")).toBe("2026-2");
    expect(nextSemester("2026-2")).toBe("2027-1");
  });

  it.each([["WiSe23/24", "2023-2"], ["SS 2025", "2025-1"], ["WS 24/25", "2024-2"], ["Mai", null]])("reads %s", (label, id) => {
    expect(parseSemesterLabel(label)).toBe(id);
  });
});

describe("deadlines", () => {
  it("knows the open registration on demo day", () => {
    const main = deadline("reg-main");
    expect(phaseOf(main, today)).toEqual({ state: "running", days: 43 });
    expect(phaseOf(main, "2026-12-15").state).toBe("running");
    expect(phaseOf(main, "2026-12-16").state).toBe("over");
  });

  it("exports all-day events with an exclusive end", () => {
    const ics = icsFor([{ ...deadline("exam-early"), title: "Exams, first period" }], "2026-11-01");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261216");
    expect(ics).toContain("DTEND;VALUE=DATE:20261223");
    expect(ics).toContain("SUMMARY:Exams\\, first period");
  });
});
