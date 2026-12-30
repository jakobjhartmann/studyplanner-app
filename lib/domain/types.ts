export type Term = "winter" | "summer";
export type Lang = "de" | "en";
/** Text from a pack: plain, or one version per language. */
export type Text = string | { de: string; en: string };

export type EntryStatus = "planned" | "passed" | "failed";

export type Entry = {
  /** Unique within a plan: a failed attempt and its retake are two entries. */
  id: string;
  moduleId: string;
  status: EntryStatus;
  /** Missing for ungraded modules and everything still planned. */
  grade?: number;
  /** Passed, but the exam office only counts it once the module around it is finished. */
  pending?: true;
  /** The exams behind the result, if a transcript listed them. A module can take several. */
  parts?: Part[];
};

export type Part = { name: string; semester: SemesterId; credits: number; grade?: number; passed: boolean };

/** Sortable semester key: "2026-1" is summer 2026, "2026-2" is winter 2026/27. */
export type SemesterId = `${number}-${1 | 2}`;

export type Semester = { id: SemesterId; entries: Entry[] };

export type Plan = {
  /** The semester the student is in right now. Earlier ones are history. */
  current: SemesterId;
  semesters: Semester[];
};
