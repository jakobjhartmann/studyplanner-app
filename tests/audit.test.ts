import { describe, expect, it } from "vitest";
import { audit as auditPlan } from "@/lib/domain/audit";
import { createPack } from "@/lib/domain/pack";
import { addModule, advance, moveEntry, newPlan, removeEntry, setResult } from "@/lib/domain/plan";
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
  const kinds = (plan: Plan) => audit(plan).findings.map((f) => f.kind);

  it("starts as an open retake that three modules wait for", () => {
    const result = audit(lena());
    expect(result.earned).toBe(60);
    expect(result.covered).toBe(174);
    expect(result.openRetakes).toEqual(["QM2-1"]);
    expect(result.findings).toEqual([
      { kind: "retake", moduleId: "QM2-1", waiting: ["BWL9", "BWL10", "TRB14"], entryIds: [expect.stringContaining("QM2-1#")] },
    ]);
    expect(result.graduation).toBeNull();
  });

  it("is too late in summer, although the semester has room", () => {
    const plan = addModule(lena(), "QM2-1", "2027-1");
    const result = audit(plan);
    expect(result.loads["2027-1"]).toBe(30);
    expect(kinds(plan)).toEqual(["order"]);
    expect(result.complete).toBe(false);
  });

  it("overloads this winter", () => {
    const plan = addModule(lena(), "QM2-1", "2026-2");
    expect(audit(plan).loads["2026-2"]).toBe(36);
    expect(kinds(plan)).toEqual(["overload"]);
  });

  it("works out once commercial law moves to summer", () => {
    const plan = moveEntry(addModule(lena(), "QM2-1", "2026-2"), "TRB8", "2027-1");
    const result = audit(plan);
    expect(result.findings).toEqual([]);
    expect(result.complete).toBe(true);
    expect(result.graduation).toBe("2028-1");
  });
});

describe("single rules", () => {
  it("flags a first attempt outside the lecture term, but not a retake", () => {
    const first = moveEntry(lena(), "BWL5", "2027-1");
    expect(audit(first).findings).toContainEqual({
      kind: "term",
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
    expect(auditPlan(pack, fuller).findings).toMatchObject([{ kind: "overload", load: 50 }]);
  });

  it("ignores overload in past semesters", () => {
    const plan = moveEntry(lena(), "BWL1", "2026-1");
    expect(audit(plan).findings.some((f) => f.kind === "overload")).toBe(false);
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
  it("fills in the official curriculum and counts past semesters as passed", () => {
    const plan = newPlan(muenster, { start: "2025-2", current: "2026-2", prefill: true });
    expect(plan.semesters.map((s) => s.id)).toEqual(["2025-2", "2026-1", "2026-2", "2027-1", "2027-2", "2028-1"]);
    expect(plan.semesters[0].entries.every((e) => e.status === "passed")).toBe(true);
    expect(plan.semesters[2].entries.every((e) => e.status === "planned")).toBe(true);
    expect(audit(plan).findings).toEqual([]);
  });

  it("stays empty without prefill, and reaches the current semester of a long degree", () => {
    const plan = newPlan(muenster, { start: "2021-2", current: "2026-2", prefill: false });
    expect(plan.semesters).toHaveLength(11);
    expect(plan.semesters.at(-1)!.id).toBe("2026-2");
    expect(plan.semesters.flatMap((s) => s.entries)).toEqual([]);
  });
});
