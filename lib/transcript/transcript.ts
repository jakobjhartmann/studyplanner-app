/**
 * What a transcript of records says, and how it becomes a plan. The readers next to this file turn a
 * document into rows. Nothing here guesses: a line that fits no module stays an entry of its own,
 * and the totals are compared with the ones the exam office printed.
 */
import { OWN, type Module, type Pack } from "../domain/pack";
import { addSemester } from "../domain/plan";
import { compareSemesters } from "../domain/semester";
import type { Entry, Part, Plan, SemesterId } from "../domain/types";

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

/** Exam offices cut the average after the first decimal, they do not round it. */
export const cut = (value: number) => Math.floor(value * 10 + 1e-6) / 10;

/** True, false, or null if the document prints nothing to compare with. */
export function agrees({ printed, read }: Check): boolean | null {
  return printed === null ? null : read !== null && near(printed, read);
}

/** An achievement the handbook does not know. The id only depends on the name, so a newer transcript meets it again. */
export function ownModule(name: string, area: string, credits: number, graded: boolean): Module {
  const slug = name.toLowerCase().replace(/[^a-z0-9äöüß]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  return { id: `${OWN}${slug}`, name, credits, area, ...(graded ? {} : { gradeWeight: 0 }) };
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
 * The history comes from the transcript, the future stays the student's. What was planned in the previous
 * plan and is not on the transcript yet keeps its place.
 */
export function planFromTranscript(pack: Pack, rows: Row[], current: SemesterId, previous?: Plan): Plan {
  const first = rows.map((r) => r.semester).sort(compareSemesters)[0] ?? current;
  const length = Math.ceil(pack.total / pack.perSemester);
  let plan: Plan = { current, semesters: [{ id: first, entries: [] }] };
  const last = () => plan.semesters.at(-1)!.id;
  while (plan.semesters.length < length || compareSemesters(last(), current) < 0) plan = addSemester(plan);

  const known = new Set(rows.map((r) => r.module.id));
  const kept = (previous?.semesters ?? [])
    .filter((s) => compareSemesters(s.id, current) >= 0)
    .map((s) => ({ id: s.id, entries: s.entries.filter((e) => e.status === "planned" && !e.parts && !known.has(e.moduleId)) }))
    .filter((s) => s.entries.length > 0);
  while (kept.some((s) => compareSemesters(s.id, last()) > 0)) plan = addSemester(plan);

  const failed = new Set(rows.filter((r) => r.status === "failed").map((r) => r.module.id));
  const retakes = (previous?.semesters ?? [])
    .filter((s) => compareSemesters(s.id, current) >= 0)
    .flatMap((s) => s.entries.filter((e) => e.status === "planned" && failed.has(e.moduleId)).map((entry) => ({ id: s.id, entry })));

  return {
    current,
    semesters: plan.semesters.map(({ id }) => ({
      id,
      entries: [
        // What is only started has its open exams ahead of it.
        ...rows.filter((r) => (r.status === "started" ? current : r.semester) === id).map(toEntry),
        ...kept.filter((s) => s.id === id).flatMap((s) => s.entries),
        ...retakes.filter((r) => r.id === id).map((r) => r.entry),
      ],
    })),
  };
}

