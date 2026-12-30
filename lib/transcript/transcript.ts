/**
 * What a transcript of records says, and how it becomes a plan. The readers next to this file turn a
 * document into rows. Nothing here guesses: a line that fits no module stays an entry of its own,
 * and the totals are compared with the ones the exam office printed.
 */
import { OWN, type Module, type Pack } from "../domain/pack";
import { addSemester } from "../domain/plan";
import { compareSemesters } from "../domain/semester";
import type { Entry, Part, Plan, SemesterId } from "../domain/types";
import { cut, weightedMean } from "../domain/gpa";

export type Row = {
  /** From the handbook, or made from the transcript's own line. */
  module: Module;
  /** The name printed on the transcript. */
  name: string;
  /** "started": some of its exams are passed, others still open. */
  status: "passed" | "failed" | "started";
  semester: SemesterId;
  grade?: number;
  /** False as long as the exam office waits for the rest of the module. */
  counted: boolean;
  parts: Part[];
};

export type Check = { printed: number | null; read: number | null };

export type Transcript = {
  rows: Row[];
  /** Credits the exam office counts. */
  credits: Check;
  average: Check;
  /** Lines that look like a result but could not be read. */
  unread: string[];
};

const near = (a: number, b: number) => Math.abs(a - b) < 0.01;

/** True, false, or null if the document prints nothing to compare with. */
export function agrees({ printed, read }: Check): boolean | null {
  return printed === null ? null : read !== null && near(printed, read);
}

/** What these rows add up to once they are in the plan. Compared with the printed totals, so nothing gets lost on the way. */
export function totalsOf(rows: Row[]): { credits: number; average: number | null } {
  const counted = rows.filter((r) => r.status === "passed" && r.counted);
  const mean = weightedMean(counted.flatMap((r) => (r.grade === undefined ? [] : [{ grade: r.grade, weight: r.module.gradeWeight ?? r.module.credits }])));
  return { credits: counted.reduce((n, r) => n + r.module.credits, 0), average: mean === null ? null : cut(mean) };
}

/** An achievement the handbook does not know. The id only depends on the name, so a newer transcript meets it again. */
export function ownModule(name: string, area: string, credits: number, graded: boolean): Module {
  const slug = name.toLowerCase().replace(/[^a-z0-9äöüß]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  return { id: `${OWN}${slug}`, name, credits, area, ...(graded ? {} : { gradeWeight: 0 }) };
}

/** The id itself, or with the first number that is still free. "x-2" can be taken by a course of that name. */
export function freeId(id: string, taken: Set<string>): string {
  let free = id;
  for (let n = 2; taken.has(free); n += 1) free = `${id}-${n}`;
  return free;
}

/** The student's own entries this transcript brings along. */
export const ownModules = (rows: Row[]): Module[] => rows.map((r) => r.module).filter((m) => m.id.startsWith(OWN));

function toEntry({ module, status, grade, counted, parts }: Row): Entry {
  return {
    id: status === "failed" ? `${module.id}#1` : module.id,
    moduleId: module.id,
    status: status === "started" ? "planned" : status,
    ...(status === "passed" && grade !== undefined ? { grade } : {}),
    ...(status === "passed" && !counted ? { pending: true as const } : {}),
    ...(parts.length > 1 || status === "started" ? { parts } : {}),
  };
}

/**
 * The transcript decides about every module it names. Everything else in the previous plan stays where it is:
 * what is planned, and what the student has entered by hand because the exam office does not list it yet.
 */
export function planFromTranscript(pack: Pack, rows: Row[], current: SemesterId, previous?: Plan): Plan {
  const known = new Set(rows.map((r) => r.module.id));
  const failed = new Set(rows.filter((r) => r.status === "failed").map((r) => r.module.id));
  const isRetake = (e: Entry, id: SemesterId) => e.status === "planned" && failed.has(e.moduleId) && compareSemesters(id, current) >= 0;
  const kept = (previous?.semesters ?? [])
    .map((s) => ({ id: s.id, entries: s.entries.filter((e) => !known.has(e.moduleId) || isRetake(e, s.id)) }))
    .filter((s) => s.entries.length > 0);

  const used = [...rows.map((r) => r.semester), ...kept.map((s) => s.id)].sort(compareSemesters);
  const length = Math.ceil(pack.total / pack.perSemester);
  let plan: Plan = { current, semesters: [{ id: used[0] ?? current, entries: [] }] };
  const last = () => plan.semesters.at(-1)!.id;
  while (plan.semesters.length < length || compareSemesters(last(), current) < 0 || compareSemesters(last(), used.at(-1) ?? current) < 0) plan = addSemester(plan);

  return {
    current,
    semesters: plan.semesters.map(({ id }) => ({
      id,
      entries: [
        // What is only started has its open exams ahead of it.
        ...rows.filter((r) => (r.status === "started" ? current : r.semester) === id).map(toEntry),
        ...kept.filter((s) => s.id === id).flatMap((s) => s.entries),
      ],
    })),
  };
}
