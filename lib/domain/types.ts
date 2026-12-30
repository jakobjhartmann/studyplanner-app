export type Term = "WiSe" | "SoSe";

export type AreaId = "BWL" | "VWL_RECHT" | "METHODEN" | "SKILLS" | "SPEZ" | "THESIS";

export type Module = {
  id: string;
  /** Module number as printed in the handbook, e.g. "BWL 10". */
  code: string;
  name: string;
  ects: number;
  area: AreaId;
  /** When the lectures run. `null`: the handbook leaves it open. */
  term: Term | "beide" | null;
  track?: "BWL" | "VWL" | "WI" | "FREI";
  requires?: {
    /** The handbook almost always recommends; only a few modules presuppose. */
    strength: "empfohlen" | "vorausgesetzt";
    modules: string[];
  };
};

export type EntryStatus = "bestanden" | "geplant" | "nicht_bestanden";

export type Entry = {
  /** Unique within a plan: a failed attempt and its retake are two entries. */
  id: string;
  moduleId: string;
  status: EntryStatus;
  /** 1.0 to 4.0. Missing for ungraded modules and everything still planned. */
  grade?: number;
};

/** Sortable semester key: "2026-1" is SoSe 26, "2026-2" is WiSe 26/27. */
export type SemesterId = `${number}-${1 | 2}`;

export type Semester = { id: SemesterId; entries: Entry[] };

export type Plan = {
  /** The semester the student is in right now. Earlier ones are history. */
  current: SemesterId;
  semesters: Semester[];
};
