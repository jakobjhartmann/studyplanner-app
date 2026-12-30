import { describe, expect, it } from "vitest";
import { audit as auditPlan } from "@/lib/domain/audit";
import { createPack, type Pack } from "@/lib/domain/pack";
import { addModule, advance, moveEntry, newPlan, pastModules, removeEntry, setResult } from "@/lib/domain/plan";
import { nextSemester, semesterId } from "@/lib/domain/semester";
import type { Plan, SemesterId, Term } from "@/lib/domain/types";
import { lena, muenster, tiny } from "./packs";

const audit = (plan: Plan) => auditPlan(muenster, plan);
const CURRICULUM = muenster.data.curriculum as Record<Term, string[][]>;

/** Electives that fit the official curriculum of each start term. */
const ELECTIVES: Record<Term, Record<number, string[]>> = {
  winter: { 4: ["TRB1", "TRB4", "TRB8", "TRB14", "TRB15"], 5: ["TRB3", "TRB36", "TRB37"] },
  summer: { 4: ["TRB3", "TRB7", "TRB8", "TRB36", "TRB37"], 5: ["TRB1", "TRB14", "TRB15"] },
};

function officialPlan(start: Term): Plan {
  let id: SemesterId = semesterId(start, 2025);
  const first = id;
  const semesters = CURRICULUM[start].map((modules, i) => {
    const entries = [...modules, ...(ELECTIVES[start][i] ?? [])].map((m) => ({
      id: m,
      moduleId: m,
      status: "planned" as const,
    }));
    const semester = { id, entries };
    id = nextSemester(id);
    return semester;
  });
  return { current: first, semesters };
}

describe("Münster pack", () => {
  it("covers every compulsory area in both curricula", () => {
    for (const start of ["winter", "summer"] as const) {
      for (const area of muenster.areas.filter((a) => a.id !== "SPEZ")) {
        const modules = CURRICULUM[start].flat().map(muenster.module).filter((m) => m.area === area.id);
        expect(modules.reduce((n, m) => n + m.credits, 0), `${start} ${area.id}`).toBe(area.credits);
      }
    }
  });
});

describe("audit of the official curriculum", () => {
  it.each(["winter", "summer"] as const)("finds nothing to complain about when starting in the %s", (start) => {
    const result = audit(officialPlan(start));
    expect(result.findings).toEqual([]);
    expect(Object.values(result.loads)).toEqual(Array(6).fill(muenster.perSemester));
    expect(result.covered).toBe(muenster.total);
    expect(result.complete).toBe(true);
  });
});

describe("Lena's failed exam", () => {
  it("starts as an open retake and claims nothing about other modules", () => {
    const result = audit(lena());
    expect(result.earned).toBe(60);
    expect(result.covered).toBe(174);
    expect(result.openRetakes).toEqual(["QM2-1"]);
    expect(result.findings).toEqual([
      { kind: "retake", severity: "problem", moduleId: "QM2-1", entryIds: [expect.stringContaining("QM2-1#")] },
    ]);
    expect(result.graduation).toBeNull();
  });

  it("fits into the summer, although modules that recommend it run in the same semester", () => {
    const result = audit(addModule(lena(), "QM2-1", "2027-1"));
    expect(result.loads["2027-1"]).toBe(30);
    expect(result.findings).toEqual([]);
    expect(result.complete).toBe(true);
    expect(result.graduation).toBe("2028-1");
  });

  it("makes this winter full, which is worth a note and not a problem", () => {
    const plan = addModule(lena(), "QM2-1", "2026-2");
    expect(audit(plan).findings).toMatchObject([{ kind: "load", severity: "note", load: 36 }]);
    expect(audit(plan).complete).toBe(true);
  });
});

describe("what the handbook says about earlier modules", () => {
  const first = (plan: Plan, kind: string) => audit(plan).findings.find((f) => f.kind === kind);

  it("never turns a recommendation into a finding", () => {
    // Every module at once, in the first semester. Only terms, load, surplus and the thesis may be mentioned.
    let plan = newPlan(muenster, { start: "2026-2", current: "2026-2", prefill: false });
    for (const m of muenster.modules.filter((m) => m.requires?.type !== "required")) plan = addModule(plan, m.id, "2026-2");
    expect(new Set(audit(plan).findings.map((f) => f.kind))).toEqual(new Set(["credits", "load", "term", "surplus"]));
  });

  it("follows the regulations in Münster: no module demands another", () => {
    expect(muenster.modules.filter((m) => m.requires?.type === "required")).toEqual([]);
    // The handbook calls it a requirement, § 9 (4) says otherwise. Students read both.
    expect(muenster.module("TRV12").requires).toMatchObject({ type: "recommended", quote: expect.stringContaining("Voraussetzung"), note: { de: expect.stringContaining("§ 9") } });
    expect(first(addModule(lena(), "TRV12", "2026-2"), "admission")).toBeUndefined();
  });

  it("lets the thesis begin after 90 credits", () => {
    // 60 passed, 30 planned this winter.
    const early = moveEntry(lena(), "BA", "2027-1");
    expect(audit(early).findings.filter((f) => f.kind === "credits")).toEqual([]);
    const tooEarly = moveEntry(lena(), "BA", "2026-2");
    expect(first(tooEarly, "credits")).toMatchObject({ severity: "note", needed: 90, reached: 60 });
    const farTooEarly = removeEntry(tooEarly, "BWL4");
    expect(first(farTooEarly, "credits")).toMatchObject({ severity: "problem", needed: 90, reached: 60, moduleId: "BA" });
    expect(audit(farTooEarly).complete).toBe(false);
    expect(first(setResult(farTooEarly, "BA", "passed", 2), "credits")).toBeUndefined();
  });

  it("quotes the handbook with its page", () => {
    for (const { requires } of muenster.modules) if (requires) expect([requires.quote, requires.page]).toEqual([expect.any(String), expect.any(Number)]);
  });
});

describe("single rules", () => {
  it("asks for the result of what was planned and is over", () => {
    const later = advance(lena(), "2027-1");
    const result = audit(later).findings.filter((f) => f.kind === "result");
    expect(result).toEqual([{ kind: "result", severity: "note", count: 5, entryIds: ["BWL4", "BWL5", "VWL2", "QM2-2", "TRB8"] }]);
  });

  it("mentions credits that lead nowhere, but only if a module could go", () => {
    const plan = addModule(lena(), "TRB7", "2027-1");
    expect(audit(plan).findings).toContainEqual({ kind: "surplus", severity: "note", areaId: "SPEZ", credits: 6, entryIds: [] });
    expect(audit(lena()).findings.some((f) => f.kind === "surplus")).toBe(false);
    // One module of 20 credits for 15 required ones: nothing can be left out.
    const data = tiny();
    data.areas[1].credits = 15;
    data.credits.total = 55;
    const pack = createPack(data);
    const only = addModule(newPlan(pack, { start: "2030-2", current: "2030-2", prefill: false }), "c", "2030-2");
    expect(auditPlan(pack, only).findings).toEqual([]);
  });

  it("asks for a pass or only for attendance, as the regulations do", () => {
    const degree = (attendance?: boolean) => {
      const data = tiny();
      data.modules[1].requires = { type: "required", modules: ["a"], quote: "Teilnahme am Modul a", attendance };
      return createPack(data);
    };
    const kinds = (pack: Pack, plan: Plan) => auditPlan(pack, plan).findings.filter((f) => f.kind === "admission").length;
    const empty = (pack: Pack) => newPlan(pack, { start: "2030-2", current: "2030-2", prefill: false });
    for (const attendance of [undefined, true]) {
      const pack = degree(attendance);
      expect(kinds(pack, addModule(empty(pack), "b", "2031-1"))).toBe(1);
      expect(kinds(pack, addModule(addModule(empty(pack), "a", "2030-2"), "b", "2031-1"))).toBe(0);
      const together = addModule(addModule(empty(pack), "a", "2030-2"), "b", "2030-2");
      expect(kinds(pack, together)).toBe(attendance ? 0 : 1);
      const failed = addModule(setResult(addModule(empty(pack), "a", "2030-2"), "a", "failed"), "b", "2031-1");
      expect(kinds(pack, failed)).toBe(attendance ? 0 : 1);
    }
  });

  it("flags a first attempt outside the lecture term, but not a retake", () => {
    const first = moveEntry(lena(), "BWL5", "2027-1");
    expect(audit(first).findings).toContainEqual({
      kind: "term",
      severity: "note",
      moduleId: "BWL5",
      term: "winter",
      semesterId: "2027-1",
      entryIds: ["BWL5"],
    });
    // Data Science 1 is a summer lecture; the retake in winter is fine.
    const retake = addModule(lena(), "QM2-1", "2026-2");
    expect(audit(retake).findings.some((f) => f.kind === "term")).toBe(false);
  });

  it("does not count failed attempts", () => {
    const failedAgain = setResult(addModule(lena(), "QM2-1", "2026-2"), "QM2-1", "failed");
    expect(audit(failedAgain).loads["2026-2"]).toBe(30);
    expect(audit(failedAgain).openRetakes).toEqual(["QM2-1"]);
    const ids = failedAgain.semesters.flatMap((s) => s.entries.map((e) => e.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("accepts a semester above the norm if the official curriculum has one as full", () => {
    const data = tiny();
    data.modules[1].requires = undefined;
    data.curriculum = { winter: [["a", "b"], ["t"], []] };
    const pack = createPack(data);
    const plan = newPlan(pack, { start: "2030-2", current: "2030-2", prefill: true });
    expect(auditPlan(pack, plan)).toMatchObject({ loads: { "2030-2": 30 }, findings: [] });
    const fuller = addModule(plan, "c", "2030-2");
    expect(auditPlan(pack, fuller).findings).toMatchObject([{ kind: "load", load: 50 }]);
  });

  it("ignores overload in past semesters", () => {
    const plan = moveEntry(lena(), "BWL1", "2026-1");
    expect(audit(plan).findings.some((f) => f.kind === "load")).toBe(false);
  });

  it("caps an overfull area instead of letting it hide a gap elsewhere", () => {
    const plan = addModule(removeEntry(lena(), "BWL6"), "TRB7", "2027-1");
    const result = audit(plan);
    expect(result.areas.find((a) => a.id === "BWL")!.missing).toBe(6);
    expect(result.covered).toBe(168);
  });
});

describe("time goes on", () => {
  it("moves an own plan to today's semester and adds missing columns", () => {
    const plan = newPlan(muenster, { start: "2025-2", current: "2026-2", prefill: true });
    expect(advance(plan, "2027-1").current).toBe("2027-1");
    expect(advance(plan, "2027-1").semesters).toEqual(plan.semesters);
    expect(advance(plan, "2029-1").semesters.at(-1)!.id).toBe("2029-1");
    expect(advance(plan, "2026-1")).toBe(plan);
  });
});

describe("new plan", () => {
  it("fills in the official curriculum from today on and leaves the past to the student", () => {
    const plan = newPlan(muenster, { start: "2025-2", current: "2026-2", prefill: true });
    expect(plan.semesters.map((s) => s.entries.length)).toEqual([0, 0, 5, 5, 0, 1]);
    expect(audit(plan).earned).toBe(0);
  });

  it("counts past semesters as passed if the student says so", () => {
    const plan = newPlan(muenster, { start: "2025-2", current: "2026-2", prefill: true, passed: muenster.modules.map((m) => m.id) });
    expect(plan.semesters.map((s) => s.id)).toEqual(["2025-2", "2026-1", "2026-2", "2027-1", "2027-2", "2028-1"]);
    expect(plan.semesters[0].entries.every((e) => e.status === "passed")).toBe(true);
    expect(plan.semesters[2].entries.every((e) => e.status === "planned")).toBe(true);
    expect(audit(plan).findings).toEqual([]);
  });

  it("takes over only the past modules that were confirmed", () => {
    const past = pastModules(muenster, "2025-2", "2026-2");
    expect(past.map((p) => p.semester)).toEqual(["2025-2", "2026-1"]);
    const passed = past.flatMap((p) => p.modules).filter((id) => id !== "QM1");
    const plan = newPlan(muenster, { start: "2025-2", current: "2026-2", prefill: true, passed });
    const result = audit(plan);
    expect(result.areas.find((a) => a.id === "METHODEN")!.missing).toBe(6);
    expect(result.earned).toBe(passed.reduce((n, id) => n + muenster.module(id).credits, 0));
    expect(pastModules(muenster, "2026-2", "2026-2")).toEqual([]);
  });

  it("stays empty without prefill, and reaches the current semester of a long degree", () => {
    const plan = newPlan(muenster, { start: "2021-2", current: "2026-2", prefill: false });
    expect(plan.semesters).toHaveLength(11);
    expect(plan.semesters.at(-1)!.id).toBe("2026-2");
    expect(plan.semesters.flatMap((s) => s.entries)).toEqual([]);
  });
});
