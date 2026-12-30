import type { Deadline } from "./domain/pack";

const DAY = 86_400_000;
const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

export function daysBetween(from: string, to: string): number {
  return Math.round((utc(to) - utc(from)) / DAY);
}

export type Phase = { state: "over" | "running" | "ahead"; days: number };

/** `days` counts to the end of a running period, or to the start of an upcoming one. */
export function phaseOf(d: Deadline, today: string): Phase {
  if (today > d.to) return { state: "over", days: 0 };
  if (today >= d.from) return { state: "running", days: daysBetween(today, d.to) };
  return { state: "ahead", days: daysBetween(today, d.from) };
}

const escape = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

export function icsFor(events: { id: string; title: string; from: string; to: string }[], stamp: string): string {
  const compact = (iso: string) => iso.replaceAll("-", "");
  const dayAfter = (iso: string) => compact(new Date(utc(iso) + DAY).toISOString().slice(0, 10));
  const lines = events.flatMap((e) => [
    "BEGIN:VEVENT",
    `UID:${e.id}-${compact(e.from)}@studyplanner`,
    `DTSTAMP:${compact(stamp)}T000000Z`,
    `DTSTART;VALUE=DATE:${compact(e.from)}`,
    `DTEND;VALUE=DATE:${dayAfter(e.to)}`,
    `SUMMARY:${escape(e.title)}`,
    "END:VEVENT",
  ]);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//StudyPlanner//EN", ...lines, "END:VCALENDAR", ""].join("\r\n");
}
