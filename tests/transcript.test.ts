import { describe, expect, it } from "vitest";
import { joinLines } from "@/lib/transcript/extract";
import { parseTranscript as parse, planFromTranscript } from "@/lib/transcript/muenster";
import { muenster } from "./packs";

const parseTranscript = (text: string) => parse(muenster, text);

/** Invented, in the layout of a real transcript. */
const SAMPLE = `
Pflichtbereich: Zugelassen
Erbrachte Leistungspunkte: 45,0 / mind. 105,0
Betriebswirtschaftslehre
BWL 01 - Willkommen zur Betriebswirtschaftslehre! Grundlegende Theorien & ihre praktische Anwendung
12,0 2,1
WiSe25/26 Grundlegende Theorien der Betriebswirtschaftslehre 9,0 2,3 B
WiSe25/26 You're the CEO NOW: Zum ersten Mal ein Unternehmen führen 3,0 1,7 A
BWL 02 - Grundlagen des Rechnungswesens
6,0 2,3
SoSe26 Rechnungswesen 6,0 2,3 B
Quantitative Methoden
QM 02 - Data Science 1
6,0 3,0
SoSe26 Data Science 1 6,0 3,0 C
Note: sehr gut (1,0-1,5), gut (1,6-2,5), befriedigend (2,6-3,5), ausreichend (3,6-4,0), nicht ausreichend (5,0)
QM 03 - Data Science 2
6,0 2,7
WiSe26/27 Data Science 2 6,0 2,7 B
Schlüsselqualifikationen
SK - Schlüsselqualifikation
WiSe25/26 Wirtschafts- und Unternehmensethik 3,0 1,7 A
SoSe26 Praktikum 6,0 Bestanden
SoSe26 Origami für Fortgeschrittene 2,0 Bestanden
`;

describe("transcript", () => {
  const result = parseTranscript(SAMPLE);
  const find = (id: string) => result.recognized.find((r) => r.module.id === id);

  it("takes the module grade, not a partial exam", () => {
    expect(find("BWL1")).toMatchObject({ semester: "2025-2", grade: 2.1 });
  });

  it("tells Data Science 1 and 2 apart although the handbook gives both the code QM 2", () => {
    expect(find("QM2-1")).toMatchObject({ semester: "2026-1", grade: 3 });
    expect(find("QM2-2")).toMatchObject({ semester: "2026-2", grade: 2.7 });
  });

  it("maps skills and lists what it could not place", () => {
    expect(find("SK-ETHIK")?.grade).toBe(1.7);
    expect(find("SK-1")).toMatchObject({ semester: "2026-1" });
    expect(find("SK-1")?.grade).toBeUndefined();
    expect(result.unknown).toEqual(["Origami für Fortgeschrittene"]);
  });

  it("reads lines without spaces", () => {
    const glued = parseTranscript("QM 02 - Data Science 1\n6,01,7\nSoSe24Data Science 16,01,7A");
    expect(glued.recognized[0]).toMatchObject({ semester: "2024-1", grade: 1.7 });
    expect(glued.recognized[0].module.id).toBe("QM2-1");
  });

  it("returns nothing for unrelated text", () => {
    expect(parseTranscript("Rechnung Nr. 12\nSumme 19,99")).toEqual({ recognized: [], unknown: [] });
  });

  it("builds a six-semester plan", () => {
    const plan = planFromTranscript(result, "2026-2");
    expect(plan.semesters.map((s) => s.id)).toEqual(["2025-2", "2026-1", "2026-2", "2027-1", "2027-2", "2028-1"]);
    expect(plan.semesters[1].entries).toHaveLength(3);
  });

  it("never counts a failed exam as passed", () => {
    for (const row of ["SoSe26 Data Science 1 6,0 5,0", "SoSe26 Data Science 1 6,0 nicht bestanden"]) {
      const failed = parseTranscript(`QM 02 - Data Science 1\n${row}`);
      expect(failed.recognized).toMatchObject([{ failed: true, semester: "2026-1" }]);
      const entries = planFromTranscript(failed, "2026-2").semesters.flatMap((s) => s.entries);
      expect(entries).toEqual([{ id: "QM2-1#1", moduleId: "QM2-1", status: "failed" }]);
    }
  });

  it("lets a later pass replace a failed attempt", () => {
    const attempts = ["SoSe26 Data Science 1 6,0 5,0", "WiSe26/27 Data Science 1 6,0 2,3 B"];
    for (const rows of [attempts, [...attempts].reverse()]) {
      const { recognized } = parseTranscript(`QM 02 - Data Science 1\n6,0 2,3\n${rows.join("\n")}`);
      expect(recognized).toEqual([expect.objectContaining({ grade: 2.3, semester: "2026-2" })]);
    }
  });

  it("joins PDF items by baseline", () => {
    const at = (str: string, y: number) => ({ str, transform: [1, 0, 0, 1, 0, y] });
    expect(joinLines([at("BWL 02", 9), at(" - Test", 9), at("6,0", 5)])).toBe("BWL 02 - Test\n6,0");
  });
});
