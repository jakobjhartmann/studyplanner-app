import type { SemesterId, Term } from "./types";

export function semesterId(term: Term, year: number): SemesterId {
  return `${year}-${term === "SoSe" ? 1 : 2}`;
}

function parts(id: SemesterId): { year: number; half: 1 | 2 } {
  const [year, half] = id.split("-").map(Number);
  return { year, half: half === 1 ? 1 : 2 };
}

export function termOf(id: SemesterId): Term {
  return parts(id).half === 1 ? "SoSe" : "WiSe";
}

/** "SoSe 27" or "WiSe 26/27". */
export function semesterLabel(id: SemesterId): string {
  const { year, half } = parts(id);
  const short = (y: number) => String(y % 100).padStart(2, "0");
  return half === 1 ? `SoSe ${short(year)}` : `WiSe ${short(year)}/${short(year + 1)}`;
}

export function nextSemester(id: SemesterId): SemesterId {
  const { year, half } = parts(id);
  return half === 1 ? `${year}-2` : `${year + 1}-1`;
}

export function compareSemesters(a: SemesterId, b: SemesterId): number {
  return a.localeCompare(b);
}

/** Reads "WiSe23/24", "WS 23/24", "SoSe 24" and similar spellings. */
export function parseSemesterLabel(label: string): SemesterId | null {
  const match = /^(WiSe|WS|SoSe|SS)\s*(?:20)?(\d{2})/i.exec(label.trim());
  if (!match) return null;
  const term: Term = /^w/i.test(match[1]) ? "WiSe" : "SoSe";
  return semesterId(term, 2000 + Number(match[2]));
}
