import { describe, expect, it } from "vitest";
import { audit } from "@/lib/domain/audit";
import { currentGrade, cut } from "@/lib/domain/gpa";
import { createPack } from "@/lib/domain/pack";
import { addModule, setResult } from "@/lib/domain/plan";
import { joinLines } from "@/lib/transcript/extract";
import { parseTranscript as parse } from "@/lib/transcript/muenster";
import { agrees, ownModules, planFromTranscript } from "@/lib/transcript/transcript";
import { muenster } from "./packs";

const parseTranscript = (text: string) => parse(muenster, text);

/** Invented, in the layout of a real transcript. Page break, semester abroad and unfinished modules included. */
const SAMPLE = `
Leistungsübersicht
Pflichtbereich: Zugelassen
Erbrachte Leistungspunkte: 36,0 / mind. 105,0
Modul
Prüfungsbezeichnung
LP Note ECTS-
Grade
Betriebswirtschaftslehre
BWL 01 - Willkommen zur Betriebswirtschaftslehre! Grundlegende Theorien & ihre praktische Anwendung
12,0 2,1
WiSe25/26 Grundlegende Theorien der Betriebswirtschaftslehre 9,0 2,3 B
WiSe25/26 You're the CEO NOW: Zum ersten Mal ein Unternehmen führen 3,0 1,7 A
BWL 07 - Corporate Strategy and Sustainability
6,0 2,3
SoSe26 Corporate Strategy and Sustainability 6,0 2,3 B
BWL 10 - Marketing Analytics
SoSe26 Marketing Analytics II 3,0 1,7 A
Quantitative Methoden
QM 02 - Data Science 1
6,0 3,0
SoSe26 Data Science 1 6,0 3,0 C
Matrikelnummer: 000000, Name: Lena Beispiel Seite: 1 von 2
Note: sehr gut (1,0-1,5), gut (1,6-2,5), befriedigend (2,6-3,5), ausreichend (3,6-4,0), nicht ausreichend (5,0)
QM 03 - Data Science 2
6,0 2,7
WiSe25/26 Data Science 2 6,0 2,7 B
Wahlpflichtbereich: Zugelassen
Erbrachte Leistungspunkte: 12,0 / mind. 63,0
Schlüsselqualifikationen
SK - Schlüsselqualifikation
WiSe25/26 Wirtschafts- und Unternehmensethik 3,0 1,7 A
SoSe26 Origami für Fortgeschrittene 3,0 Bestanden
Spezialisierung Betriebswirtschaftslehre
International Studies in Business Administration I
6,0 Bestanden
SoSe26 Arctic Logistics (Anerkannte Leistung andere Hochschule) 6,0 Anerkannt
Allgemeine Studien
FWM - Allgemeine Studien 6 LP
6,0 1,0
SoSe26 Icelandic, Level A1 (Anerkannte Leistung andere Hochschule) 6,0 1,0
Bachelorarbeit: Zugelassen
Erbrachte Leistungspunkte: 0,0 / mind. 12,0
Bisher erreichte Leistungspunkte* 42 / 180
Vorläufige Durchschnittsnote** 2,2
`;

describe("a transcript", () => {
  const result = parseTranscript(SAMPLE);
  const pack = createPack(muenster.data, ownModules(result.rows));
  const plan = planFromTranscript(pack, result.rows, "2026-2");
  const find = (name: string) => result.rows.find((r) => r.name === name);

  it("adds up to the exam office's own numbers", () => {
    expect(result.credits).toEqual({ printed: 42, read: 42 });
    expect(result.average).toEqual({ printed: 2.2, read: 2.2 });
    expect(result.unread).toEqual([]);
    const { earned, pending } = audit(pack, plan);
    expect(earned - pending).toBe(42);
    expect(cut(currentGrade(pack, plan)!)).toBe(2.2);
  });

  it("finds no fault with what somebody has already done, in whatever order", () => {
    expect(find("Data Science 2")!.semester < find("Data Science 1")!.semester).toBe(true);
    expect(audit(pack, plan).findings).toEqual([]);
  });

  it("keeps courses from abroad under their own name", () => {
    expect(find("Arctic Logistics")).toMatchObject({ module: { area: "SPEZ", credits: 6, gradeWeight: 0 }, counted: true });
    expect(find("Icelandic, Level A1")).toMatchObject({ module: { area: "SPEZ" }, grade: 1 });
  });

  it("never fills a placeholder of the handbook by guessing", () => {
    expect(find("Origami für Fortgeschrittene")).toMatchObject({ module: { area: "SKILLS", credits: 3 }, counted: false });
    expect(result.rows.map((r) => r.module.id)).not.toContain("SK-1");
  });

  it("does not count a module whose second exam is still open", () => {
    expect(find("Marketing Analytics")).toMatchObject({ status: "started", counted: false });
    const entry = plan.semesters.find((s) => s.id === "2026-2")!.entries.find((e) => e.moduleId === "BWL10");
    expect(entry).toMatchObject({ status: "planned", parts: [{ name: "Marketing Analytics II", passed: true }] });
  });

  it("recognises a renamed module by its number", () => {
    expect(find("Corporate Strategy and Sustainability")!.module.id).toBe("BWL7");
  });

  it("says so when the totals differ", () => {
    const wrong = parseTranscript(SAMPLE.replace("42 / 180", "48 / 180"));
    expect(agrees(wrong.credits)).toBe(false);
    expect(agrees(wrong.average)).toBe(true);
    expect(agrees(parseTranscript("").credits)).toBeNull();
  });

  it("keeps the plans for later semesters when a newer transcript arrives", () => {
    const planned = addModule(addModule(plan, "BWL4", "2026-2"), "BA", "2028-1");
    const newer = parseTranscript(`${SAMPLE}\nBWL 04 - Investition und Finanzierung\n6,0 1,3\nWiSe26/27 Investition und Finanzierung 6,0 1,3 A`);
    const next = planFromTranscript(pack, newer.rows, "2027-1", planned);
    const all = next.semesters.flatMap((s) => s.entries.map((e) => [s.id, e.moduleId, e.status]));
    expect(all).toContainEqual(["2026-2", "BWL4", "passed"]);
    expect(all).toContainEqual(["2028-1", "BA", "planned"]);
    expect(all.filter(([, id]) => id === "BWL4")).toHaveLength(1);
  });

  it("keeps what was entered by hand and is not on the transcript yet", () => {
    const byHand = setResult(addModule(plan, "BWL4", "2026-2"), "BWL4", "passed", 1.7);
    const next = planFromTranscript(pack, result.rows, "2026-2", addModule(byHand, "BWL2", "2026-1"));
    const all = next.semesters.flatMap((s) => s.entries.map((e) => [s.id, e.moduleId, e.status, e.grade]));
    expect(all).toContainEqual(["2026-2", "BWL4", "passed", 1.7]);
    expect(all).toContainEqual(["2026-1", "BWL2", "passed", undefined]);
    expect(new Set(next.semesters.flatMap((s) => s.entries.map((e) => e.id))).size).toBe(all.length);
  });

  it("notices when something on the transcript does not make it into the plan", () => {
    // The exam of a finished module cannot be read.
    const lost = parseTranscript(SAMPLE.replace("SoSe26 Data Science 1 6,0 3,0 C", "SoSe26 Data Science 1 ???"));
    expect(agrees(lost.credits)).toBe(false);
    expect(lost.unread).toEqual(["SoSe26 Data Science 1 ???", "QM 02 - Data Science 1 (6 LP)"]);
    // Other credits than in the handbook.
    expect(agrees(parseTranscript(SAMPLE.replace("6,0 2,3\nSoSe26 Corp", "9,0 2,3\nSoSe26 Corp").replace("42 / 180", "45 / 180")).credits)).toBe(false);
  });

  it("places a passed module even if only its failed attempt can be read", () => {
    const text = (retake: string) => `QM 02 - Data Science 1\n6,0 2,3\nSoSe26 Data Science 1 6,0 5,0${retake}`;
    const { rows } = parseTranscript(text(""));
    expect(rows).toMatchObject([{ status: "passed", semester: "2026-1", grade: 2.3 }]);
    const plan = planFromTranscript(muenster, rows, "2026-2");
    expect(plan.semesters.find((s) => s.id === "2026-1")!.entries).toMatchObject([{ moduleId: "QM2-1", status: "passed", grade: 2.3 }]);
    // The line of the passed attempt is there, but garbled. The student gets to see it.
    const garbled = parseTranscript(text("\nWiSe26/27 Data Science 1 ???"));
    expect(garbled.rows[0].semester).toBe("2026-1");
    expect(garbled.unread).toEqual(["WiSe26/27 Data Science 1 ???"]);
  });

  it("gives every row its own id, even if a name looks like a numbered one", () => {
    const { rows } = parseTranscript(`Schlüsselqualifikationen\nSK - Schlüsselqualifikation\n${["Kurs 2", "Kurs", "Kurs"].map((n) => `SoSe26 ${n} 3,0 Bestanden`).join("\nSK - Schlüsselqualifikation\n")}`);
    const ids = rows.map((r) => r.module.id);
    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
    // A handbook module that is listed twice.
    const twice = parseTranscript("QM 02 - Data Science 1\nSoSe26 Data Science 1 6,0 2,0\nQM 02 - Data Science 1\nSoSe26 Data Science 1 6,0 2,0");
    expect(twice.rows.map((r) => r.module.id)).toEqual(["QM2-1", "own:QM2-1-2"]);
  });

  it("does not take a registered exam for a passed one", () => {
    const { rows, unread } = parseTranscript("QM 02 - Data Science 1\nSoSe26 Data Science 1 6,0");
    expect(rows).toEqual([]);
    expect(unread).toEqual(["SoSe26 Data Science 1 6,0"]);
  });

  it("knows a module that the handbook lists as one of two options", () => {
    const text = (credits: string) => `Schlüsselqualifikationen\nSK - Schlüsselqualifikation\nSoSe26 Praktikum ${credits} Bestanden`;
    expect(parseTranscript(text("6,0")).rows[0].module.id).toBe("SK-2");
    expect(parseTranscript(text("3,0")).rows[0].module.id).toBe("own:praktikum");
  });
});

describe("single lines", () => {
  it("reads lines without spaces", () => {
    const glued = parseTranscript("QM 02 - Data Science 1\n6,01,7\nSoSe24Data Science 16,01,7A");
    expect(glued.rows[0]).toMatchObject({ semester: "2024-1", grade: 1.7, module: { id: "QM2-1" } });
  });

  it("returns nothing for unrelated text", () => {
    expect(parseTranscript("Rechnung Nr. 12\nSumme 19,99").rows).toEqual([]);
  });

  it("never counts a failed exam as passed", () => {
    for (const row of ["SoSe26 Data Science 1 6,0 5,0", "SoSe26 Data Science 1 6,0 nicht bestanden"]) {
      const failed = parseTranscript(`QM 02 - Data Science 1\n${row}`);
      expect(failed.rows).toMatchObject([{ status: "failed", semester: "2026-1" }]);
      const entries = planFromTranscript(muenster, failed.rows, "2026-2").semesters.flatMap((s) => s.entries);
      expect(entries).toEqual([{ id: "QM2-1#1", moduleId: "QM2-1", status: "failed" }]);
    }
  });

  it("lets a later pass replace a failed attempt", () => {
    const attempts = ["SoSe26 Data Science 1 6,0 5,0", "WiSe26/27 Data Science 1 6,0 2,3 B"];
    for (const rows of [attempts, [...attempts].reverse()]) {
      const result = parseTranscript(`QM 02 - Data Science 1\n6,0 2,3\n${rows.join("\n")}`);
      expect(result.rows).toMatchObject([{ status: "passed", grade: 2.3, semester: "2026-2" }]);
    }
  });

  it("joins PDF items by baseline", () => {
    const at = (str: string, y: number) => ({ str, transform: [1, 0, 0, 1, 0, y] });
    expect(joinLines([at("BWL 02", 9), at(" - Test", 9), at("6,0", 5)])).toBe("BWL 02 - Test\n6,0");
  });
});
