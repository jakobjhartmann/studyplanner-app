import type { SemesterId, Term } from "./types";

export function semesterId(term: Term, year: number): SemesterId {
  return `${year}-${term === "summer" ? 1 : 2}`;
}

export function partsOf(id: SemesterId): { year: number; term: Term } {
  const [year, half] = id.split("-").map(Number);
  return { year, term: half === 1 ? "summer" : "winter" };
}

export const termOf = (id: SemesterId): Term => partsOf(id).term;

export function nextSemester(id: SemesterId): SemesterId {
  const { year, term } = partsOf(id);
  return term === "summer" ? `${year}-2` : `${year + 1}-1`;
}

export function compareSemesters(a: SemesterId, b: SemesterId): number {
  return a.localeCompare(b);
}

/** German universities: summer is April to September, winter October to March. */
export function semesterAt(day: string): SemesterId {
  const [year, month] = day.split("-").map(Number);
  if (month >= 4 && month <= 9) return `${year}-1`;
  return month >= 10 ? `${year}-2` : `${year - 1}-2`;
}

/** Reads "WiSe23/24", "WS 23/24", "SoSe 24" and similar spellings. */
export function parseSemesterLabel(label: string): SemesterId | null {
  const match = /^(WiSe|WS|SoSe|SS)\s*(?:20)?(\d{2})/i.exec(label.trim());
  if (!match) return null;
  return semesterId(/^w/i.test(match[1]) ? "winter" : "summer", 2000 + Number(match[2]));
}
