import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { audit } from "@/lib/domain/audit";
import { neededAverage, project } from "@/lib/domain/gpa";
import { createPack } from "@/lib/domain/pack";
import { addModule, newPlan } from "@/lib/domain/plan";
import { typicalGrade } from "@/lib/domain/statistics";
import { i18n } from "@/lib/i18n";
import { readPack } from "@/lib/pack/read";
import { jsonSchema, type PackData } from "@/lib/pack/schema";
import { PACKS } from "@/packs/registry";
import { lena, muenster, tiny } from "./packs";

const file = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const bundled = readdirSync(new URL("../packs", import.meta.url)).filter((f) => f.endsWith(".json") && !f.endsWith(".schema.json"));

describe("bundled packs", () => {
  it.each(bundled)("%s is valid", (name) => {
    const result = readPack(file(`packs/${name}`));
    expect(result.ok ? [] : result.errors).toEqual([]);
  });

  it("are all registered, and the schema files are up to date (npm run packs)", () => {
    expect(PACKS.map((p) => `${p.id}.json`).sort()).toEqual([...bundled].sort());
    const schema = JSON.parse(JSON.stringify(jsonSchema()));
    expect(JSON.parse(file("packs/studypack.schema.json"))).toEqual(schema);
    expect(JSON.parse(file("public/studypack.schema.json"))).toEqual(schema);
  });

  // Loaded the way the app does it: without the validator, so without its defaults.
  it.each(PACKS.map((p) => [p.id, p] as const))("%s opens, and its official curriculum has no conflicts", async (_, meta) => {
    const pack = createPack(await meta.load());
    for (const start of ["2025-2", "2026-1"] as const) {
      const plan = newPlan(pack, { start, current: start, prefill: true });
      // Electives are not part of a model plan, so credits before the thesis may still be missing.
      expect(audit(pack, plan).findings.filter((f) => f.severity === "problem" || f.kind !== "credits")).toEqual([]);
    }
    expect(typicalGrade(pack, pack.modules[0].id)).toBeGreaterThan(0);
  });

  it("Heidelberg counts the thesis 30 % and ungraded key skills not at all", async () => {
    const pack = createPack(await PACKS.find((p) => p.id.startsWith("heidelberg"))!.load());
    const graded = pack.areas.filter((a) => !["UEK", "UEKANW", "THESIS"].includes(a.id)).reduce((n, a) => n + a.credits, 0);
    const thesis = pack.weight("IBa_100") + pack.weight("IBK");
    expect(graded + thesis).toBeCloseTo(pack.data.credits.gradeWeightTotal!, 2);
    expect(pack.share("IBa_100") + pack.share("IBK")).toBeCloseTo(0.3, 4);
    expect(pack.modules.filter((m) => m.area.startsWith("UEK")).every((m) => pack.weight(m.id) === 0)).toBe(true);
  });

  it("the example in the instructions is valid", () => {
    const example = /```json\n([\s\S]*?)```/.exec(file("public/studypack-prompt.md"))![1];
    expect(readPack(example)).toMatchObject({ ok: true });
  });
});

describe("reading a pack", () => {
  it("accepts the smallest pack, also inside a code fence", () => {
    const json = JSON.stringify(tiny());
    expect(readPack(json).ok).toBe(true);
    expect(readPack(`\`\`\`json\n${json}\n\`\`\``).ok).toBe(true);
    expect(readPack(`Hier ist dein Paket:\n\n\`\`\`json\n${json}\n\`\`\`\n\nViel Erfolg!`).ok).toBe(true);
  });

  it("fills in the German grades when a pack has none", () => {
    const result = readPack(JSON.stringify({ ...tiny(), grades: undefined }));
    expect(result.ok && result.data.grades).toEqual({ passing: [1, 1.3, 1.7, 2, 2.3, 2.7, 3, 3.3, 3.7, 4], fail: 5 });
  });

  it.each(["required", "recommended"] as const)("wants modules or the handbook's words for something %s", (type) => {
    const pack = tiny();
    pack.modules[1].requires = { type };
    expect(readPack(JSON.stringify(pack))).toMatchObject({ ok: false });
    pack.modules[1].requires = { type, quote: "One of the two basic modules", page: 4 };
    expect(readPack(JSON.stringify(pack))).toMatchObject({ ok: true });
    // Without a list there is nothing to check, so the plan stays quiet.
    expect(audit(createPack(pack), newPlan(createPack(pack), { start: "2030-2", current: "2030-2", prefill: true })).findings).toEqual([]);
  });

  const broken: [string, (p: PackData) => void, RegExp][] = [
    ["wrong format", (p) => void (p.format = "studypack/9" as never), /format/],
    ["areas that do not add up", (p) => void (p.areas[0].credits = 25), /add up to 55 credits, credits.total says 60/],
    ["an area without enough modules", (p) => void p.modules.pop(), /"thesis" needs 10 credits, but its modules offer only 0/],
    ["an unknown area", (p) => void (p.modules[0].area = "nope"), /area "nope" does not exist/],
    ["an unknown prerequisite", (p) => void (p.modules[1].requires!.modules = ["zzz"]), /module "zzz" does not exist/],
    ["a condition the official curriculum breaks", (p) => void (p.curriculum = { winter: [["a", "b"], ["t"]] }), /does not take "a" before "b"/],
    ["a module that requires itself", (p) => void (p.modules[1].requires!.modules = ["b"]), /cannot require itself/],
    ["a duplicate module", (p) => void (p.modules[1].id = "a"), /"a" is used twice/],
    ["negative credits", (p) => void (p.modules[0].credits = -5), /credits/],
    ["credits as text", (p) => void (p.modules[0].credits = "15" as never), /credits/],
    ["a typo in a field name", (p) => void Object.assign(p.modules[0], { ects: 5 }), /ects/],
    ["grades in the wrong order", (p) => void p.grades.passing.reverse(), /best to worst/],
    ["statistics of the wrong length", (p) => void (p.statistics = { a: [{ semester: "2029-1", counts: [1, 2] }] }), /expected 4 counts/],
    ["statistics for an unknown module", (p) => void (p.statistics = { q: [{ semester: "2029-1", counts: [1, 2, 3, 4] }] }), /does not exist/],
    ["a curriculum with an unknown module", (p) => void (p.curriculum = { winter: [["a", "x"]] }), /module "x" does not exist/],
    ["more credits before a module than the degree has", (p) => void (p.modules[3].minCredits = { credits: 55 }), /more credits than the rest of the degree/],
    ["regulations that end before they start", (p) => void (p.validFor = { from: "2030-1", until: "2029-2" }), /validFor.*ends before it starts/],
    ["a script link", (p) => void (p.sources[0].url = "javascript:alert(1)"), /https/],
    ["a reserved id", (p) => void (p.modules[0].id = "constructor"), /reserved/],
    ["a date range that ends early", (p) => void (p.deadlines = [{ id: "x", kind: "exams", title: "X", from: "2030-02-02", to: "2030-02-01" }]), /ends before it starts/],
  ];
  it.each(broken)("explains %s", (_, damage, message) => {
    const pack = tiny();
    damage(pack);
    const result = readPack(JSON.stringify(pack));
    expect(result.ok).toBe(false);
    expect(result.ok ? "" : result.errors.join("\n")).toMatch(message);
  });

  it("tells a cut-off answer from a wrong one", () => {
    const json = JSON.stringify(tiny());
    expect(readPack(json.slice(0, -200))).toMatchObject({ ok: false, problem: "cut" });
    expect(readPack("Sorry, I cannot do that.")).toMatchObject({ ok: false, problem: "nothing" });
    expect(readPack(json.replace(":", ";"))).not.toHaveProperty("problem");
  });

  it.each(["", "{", "[]", "null", "42", "Here is your pack:"])("does not choke on %j", (raw) => {
    const result = readPack(raw);
    expect(result.ok).toBe(false);
    expect(result.ok ? [] : result.errors).not.toHaveLength(0);
  });
});

describe("a degree of another shape", () => {
  const pack = createPack(tiny());

  it("is planned with its own credits, areas and grades", () => {
    let plan = newPlan(pack, { start: "2030-2", current: "2030-2", prefill: true });
    expect(plan.semesters).toHaveLength(3);
    plan = addModule(plan, "b", "2030-2");
    plan = addModule(plan, "a", "2031-1");
    plan = addModule(plan, "c", "2030-2");
    const result = audit(pack, plan);
    expect(result.findings.map((f) => f.kind)).toEqual(["admission", "load", "term"]);
    expect(result.areas.map((a) => a.missing)).toEqual([0, 0, 10]);
    expect(typicalGrade(pack, "a")).toBe(2);
    expect(project(pack, plan, () => 2)).toEqual({ expected: 2, best: 1, worst: 3 });
    expect(neededAverage(pack, plan, 2)).toBe(2);
  });
});

describe("texts", () => {
  it("say the same in both languages", () => {
    const [finding] = audit(muenster, lena()).findings;
    expect(i18n("de").t.finding(muenster, finding)[0]).toBe("Data Science 1 ist noch offen");
    expect(i18n("en").t.finding(muenster, finding)[0]).toBe("Data Science 1 is still open");
    expect(i18n("en").t.semester("2026-2")).not.toBe(i18n("de").t.semester("2026-2"));
    expect(i18n("de").grade(2.3)).toBe("2,3");
    expect(i18n("en").grade(2.3)).toBe("2.3");
  });

  it("exist in both languages wherever the Münster pack is translated", () => {
    const { deadlines, checklist, areas } = muenster.data;
    const texts = [...areas.map((a) => a.name), ...deadlines!.map((d) => d.title), ...checklist!.flatMap((c) => [c.title, c.text])];
    expect(texts.filter((t) => typeof t === "string")).toEqual([]);
  });

  it("name the Münster modules in English, and still find them under their German name", () => {
    const { title, about, quote } = i18n("en");
    expect(muenster.modules.map(title).filter((name) => /[äöüß]|\b(und|der|die|zur|oder)\b/i.test(name))).toEqual([]);
    expect(title(muenster.module("BWL5"))).toBe("Management Accounting and Control");
    expect(i18n("de").title(muenster.module("BWL5"))).toBe("Controlling");
    expect(about(muenster.data).degree).toBe("B.Sc. Business Administration");
    expect(quote(muenster.module("BWL5").requires!)).toEqual({ text: "Recommended: knowledge from the module Foundations of Accounting.", translated: true });
    expect(quote({ quote: "Empfohlen: Statistik" })).toEqual({ text: "Empfohlen: Statistik", translated: false });
  });
});
