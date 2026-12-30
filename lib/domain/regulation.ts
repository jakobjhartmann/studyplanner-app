/**
 * The exam regulations (PO 2022, B.Sc. Betriebswirtschaftslehre, Universität Münster) as data.
 *
 * Source: "Modulbeschreibungen", 8 December 2022. Areas and the model curriculum come from the
 * two Studienverlauf tables (p. 5 and 6), grade weights from field 12 of each module entry.
 */
import type { AreaId, Module, Term } from "./types";

export const TOTAL_ECTS = 180;
/** Every semester in both official curricula adds up to exactly this. */
export const SEMESTER_ECTS = 30;

export type Area = { id: AreaId; name: string; short: string; required: number };

export const AREAS: Area[] = [
  { id: "BWL", name: "Betriebswirtschaftslehre", short: "BWL", required: 66 },
  { id: "VWL_RECHT", name: "Volkswirtschaftslehre & Recht", short: "VWL & Recht", required: 21 },
  { id: "METHODEN", name: "Methoden", short: "Methoden", required: 18 },
  { id: "SKILLS", name: "Schlüsselqualifikationen", short: "Skills", required: 15 },
  { id: "SPEZ", name: "Spezialisierung & freie Wahl", short: "Spezialisierung", required: 48 },
  { id: "THESIS", name: "Bachelorarbeit", short: "Bachelorarbeit", required: 12 },
];

export function getArea(id: AreaId): Area {
  return AREAS.find((a) => a.id === id)!;
}

/**
 * Share of the final grade, in units of 1/180.
 *
 * Usually that equals the ECTS (6 ECTS = 3.33 %). Two exceptions: the thesis counts 11.7 %, almost
 * double its credits, and of the 15 skills credits only the ethics exam is graded (3.33 %).
 */
export function gradeWeight(module: Module): number {
  if (module.id === "BA") return 21;
  if (module.id === "SK-ETHIK") return 6;
  if (module.area === "SKILLS") return 0;
  return module.ects;
}

/** Official curriculum per start term. Electives are left out, students choose those themselves. */
export const CURRICULUM: Record<Term, string[][]> = {
  WiSe: [
    ["BWL1", "VWL1", "QM1", "SK-ETHIK"],
    ["BWL2", "BWL3", "R1", "QM2-1", "SK-1"],
    ["BWL4", "BWL5", "BWL6", "VWL2", "QM2-2"],
    ["BWL7", "BWL8", "BWL9", "BWL10", "SK-2"],
    [],
    ["BA"],
  ],
  SoSe: [
    ["BWL2", "BWL3", "R1", "QM1", "QM2-1"],
    ["BWL1", "VWL1", "QM2-2", "SK-ETHIK"],
    ["BWL7", "BWL8", "BWL9", "BWL10", "SK-1"],
    ["BWL4", "BWL5", "BWL6", "VWL2", "SK-2"],
    [],
    ["BA"],
  ],
};

/**
 * The handbook recommends some modules "before" others that its own curriculum places in the same
 * or a later semester. Where the official plan breaks the recommendation, so may the student.
 */
export function curriculumAllows(start: Term, prerequisite: string, module: string): boolean {
  const plan = CURRICULUM[start];
  const at = (id: string) => plan.findIndex((semester) => semester.includes(id));
  const [before, after] = [at(prerequisite), at(module)];
  return before !== -1 && after !== -1 && before >= after;
}
