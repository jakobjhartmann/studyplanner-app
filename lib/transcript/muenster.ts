/**
 * Reads a "Datenblatt" (transcript of records) from the University of Münster. Packs opt in with
 * `"transcript": "muenster"`. Another university needs its own reader next to this one.
 *
 * Works on plain text, so it can be tested without a PDF. A module header is followed by its
 * credits and grade, then by one line per exam:
 *
 *   BWL 02 - Grundlagen des Rechnungswesens
 *   6,0 2,3
 *   SoSe24 Rechnungswesen 6,0 2,3 B
 */
import type { Module, Pack } from "../domain/pack";
import { compareSemesters, nextSemester, parseSemesterLabel } from "../domain/semester";
import type { Entry, Plan, SemesterId } from "../domain/types";

export type RecognizedModule = { module: Module; semester: SemesterId; grade?: number; failed?: boolean };
export type Transcript = { recognized: RecognizedModule[]; unknown: string[] };

type Exam = { semester: SemesterId; name: string; ects: number; grade?: number; failed: boolean };
type Block = { code: string; name: string; grade?: number; exams: Exam[] };

const HEADER = /^([A-ZÄÖÜ]{1,3} ?\d{1,2}|SK) ?- ?(.+)$/;
const EXAM = /^((?:WiSe|SoSe) ?\d{2}(?:\/\d{2})?) ?(.+)$/;
const DECIMAL = /\d{1,2},\d/g;

const toNumber = (s: string) => Number(s.replace(",", "."));
const normalize = (s: string) => s.toLowerCase().replace(/[^a-zäöüß0-9]/g, "");
const normalizeCode = (s: string) => s.replace(/\s+/g, "").replace(/([A-Z])0+(\d)/, "$1$2").toUpperCase();

const isFail = (grade?: number) => grade !== undefined && grade > 4;

/** Credits and grade from "6,0 2,3 B". Names may end in a digit ("Data Science 1 6,0 1,7"). */
function numbers(text: string): Omit<Exam, "semester"> | null {
  const match = /^(.*?)\s*(\d{1,2},\d)\s*(?:(\d,\d)|(nicht bestanden)|bestanden|anerkannt)?\s*[A-E]?$/i.exec(text);
  if (!match) return null;
  let [, name, ects] = match;
  // Without a space the extractor glues them together: "Data Science 16,0" is module 1 with 6,0.
  if (toNumber(ects) > 15) {
    name += ects[0];
    ects = ects.slice(1);
  }
  const grade = match[3] ? toNumber(match[3]) : undefined;
  return { name: name.trim(), ects: toNumber(ects), grade, failed: isFail(grade) || Boolean(match[4]) };
}

function readBlocks(text: string): Block[] {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const blocks: Block[] = [];
  lines.forEach((line, i) => {
    const header = HEADER.exec(line);
    if (header) {
      const block: Block = { code: normalizeCode(header[1]), name: header[2].trim(), exams: [] };
      const summary = lines[i + 1];
      if (summary && !EXAM.test(summary)) {
        const found = summary.match(DECIMAL);
        if (found && found.length >= 2) block.grade = toNumber(found[1]);
      }
      blocks.push(block);
      return;
    }
    const exam = EXAM.exec(line);
    const semester = exam && parseSemesterLabel(exam[1]);
    const values = exam && numbers(exam[2]);
    if (semester && values) blocks.at(-1)?.exams.push({ semester, ...values });
  });
  return blocks;
}

function matchModule({ modules }: Pack, code: string, name: string): Module | undefined {
  const wanted = normalize(name);
  return (
    modules.find((m) => normalize(m.name) === wanted) ??
    // Only core modules have codes that stay stable between handbook versions.
    modules.find((m) => /^(BWL|VWL|R|QM1)\d*$/.test(m.id) && m.id === code)
  );
}

export function parseTranscript(pack: Pack, text: string): Transcript {
  const recognized = new Map<string, RecognizedModule>();
  const unknown: string[] = [];

  const add = (module: Module, semester: SemesterId, failed: boolean, grade?: number) => {
    const known = recognized.get(module.id);
    // A passed attempt replaces a failed one, never the other way round.
    if (known && (!known.failed || failed)) return;
    if (failed) recognized.set(module.id, { module, semester, failed });
    else recognized.set(module.id, { module, semester, ...(grade !== undefined ? { grade } : {}) });
  };

  for (const block of readBlocks(text)) {
    const last = block.exams.map((e) => e.semester).sort(compareSemesters).at(-1);
    if (!last) continue;
    const whole = block.code === "SK" ? undefined : matchModule(pack, block.code, block.name);
    if (whole) {
      const failed = block.grade !== undefined ? isFail(block.grade) : block.exams.some((e) => e.failed && e.semester === last);
      add(whole, last, failed, block.grade);
      continue;
    }
    for (const exam of block.exams) {
      const single = matchModule(pack, "", exam.name);
      const freeSkill = ["SK-1", "SK-2"].find((id) => !recognized.has(id));
      if (single) add(single, exam.semester, exam.failed, exam.grade);
      else if (block.code === "SK" && exam.ects === 6 && freeSkill && !exam.failed) {
        add(pack.module(freeSkill), exam.semester, false);
      } else unknown.push(exam.name);
    }
  }
  return { recognized: [...recognized.values()], unknown };
}

/** Turns a transcript into a plan: history filled in, the rest of six semesters left open. */
export function planFromTranscript({ recognized }: Transcript, current: SemesterId): Plan {
  const first = recognized.map((r) => r.semester).sort(compareSemesters)[0] ?? current;
  const ids: SemesterId[] = [first];
  while (ids.length < 6 || compareSemesters(ids.at(-1)!, current) < 0) ids.push(nextSemester(ids.at(-1)!));
  const entriesOf = (id: SemesterId): Entry[] =>
    recognized
      .filter((r) => r.semester === id)
      .map((r) => ({
        id: r.failed ? `${r.module.id}#1` : r.module.id,
        moduleId: r.module.id,
        status: r.failed ? "failed" : "passed",
        ...(r.grade !== undefined ? { grade: r.grade } : {}),
      }));
  return { current, semesters: ids.map((id) => ({ id, entries: entriesOf(id) })) };
}
