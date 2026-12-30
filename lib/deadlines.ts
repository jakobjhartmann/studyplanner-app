import raw from "@/data/deadlines.json";

export type Deadline = { id: string; group: string; title: string; from: string; to: string };
export const DEADLINES = raw.events as Deadline[];
export const DEADLINE_SOURCES = { exams: raw.source, terms: raw.termSource, retrieved: raw.retrieved };

const DAY = 86_400_000;
const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

export function daysBetween(from: string, to: string): number {
  return Math.round((utc(to) - utc(from)) / DAY);
}

export type Phase = { state: "vorbei" | "laeuft" | "kommt"; days: number };

/** `days` counts to the end of a running period, or to the start of an upcoming one. */
export function phaseOf(d: Deadline, today: string): Phase {
  if (today > d.to) return { state: "vorbei", days: 0 };
  if (today >= d.from) return { state: "laeuft", days: daysBetween(today, d.to) };
  return { state: "kommt", days: daysBetween(today, d.from) };
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    utc(iso),
  ).replaceAll(" ", "\u00a0");
}

export function icsFor(events: Deadline[]): string {
  const compact = (iso: string) => iso.replaceAll("-", "");
  const dayAfter = (iso: string) => compact(new Date(utc(iso) + DAY).toISOString().slice(0, 10));
  const lines = events.flatMap((e) => [
    "BEGIN:VEVENT",
    `UID:${e.id}-${compact(e.from)}@studyplanner`,
    `DTSTAMP:${compact(DEADLINE_SOURCES.retrieved)}T000000Z`,
    `DTSTART;VALUE=DATE:${compact(e.from)}`,
    `DTEND;VALUE=DATE:${dayAfter(e.to)}`,
    `SUMMARY:${e.title}`,
    "END:VEVENT",
  ]);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//StudyPlanner//DE", ...lines, "END:VCALENDAR", ""].join("\r\n");
}
