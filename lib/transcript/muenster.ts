/**
 * Reads a "Datenblatt" of the School of Business and Economics in Münster. Packs opt in with
 * `"transcript": "muenster"`. Works on the text layer, so it can be tested without a PDF:
 *
 *   Betriebswirtschaftslehre                      a group, which tells the area
 *   BWL 02 - Grundlagen des Rechnungswesens       a module
 *   6,0 2,3                                       its credits and grade, printed once it is finished
 *   SoSe24 Rechnungswesen 6,0 2,3 B               its exams
 */
import { OWN, type Module, type Pack } from "../domain/pack";
import { compareSemesters, parseSemesterLabel } from "../domain/semester";
import type { Part, SemesterId } from "../domain/types";
import { freeId, ownModule, totalsOf, type Row, type Transcript } from "./transcript";

type Result = { grade?: number; passed: boolean };
type Exam = Part;
type Block = { title: string; group: string; summary?: Result & { credits: number }; exams: Exam[] };

/** Groups on the transcript, and the area of the handbook they belong to. */
const GROUPS: [pattern: RegExp, area: string][] = [
  [/^Betriebswirtschaftslehre$/, "BWL"],
  [/^Volkswirtschaftslehre/, "VWL_RECHT"],
  [/^Quantitative Methoden|^Methoden/, "METHODEN"],
  [/^Schlüsselqualifikation/, "SKILLS"],
  [/^Spezialisierung|^Allgemeine Studien|^Freie Wahl|^Wahlpflicht/, "SPEZ"],
  [/^Bachelorarbeit/, "THESIS"],
];
const EXAM = /^((?:WiSe|SoSe) ?\d{2}(?:\/\d{2})?) ?(.+)$/;
const RESULT = String.raw`(\d,\d|nicht bestanden|bestanden|anerkannt)`;
const VALUES = new RegExp(String.raw`^(.*?)\s*(\d{1,3},\d)\s*${RESULT}?\s*[A-F]?$`, "i");
const SUMMARY = new RegExp(String.raw`^(\d{1,2},\d)\s*${RESULT}$`, "i");
const NOISE = /^(Modul|Prüfungsbezeichnung|LP Note ECTS-|Grade|LP|Note)$|^Matrikelnummer|^Note:|^\*|^Seite|^Das Dokument|Prüfungsamt|Prüfungsanspruch|^Erbrachte Leistungspunkte|^Vorläufige|^Bisher|: (nicht )?zugelassen$/i;
const RECOGNISED = /\s*\(Anerkannte Leistung[^)]*\)/i;

const toNumber = (s: string) => Number(s.replace(",", "."));
const plain = (s: string) => s.toLowerCase().replace(/[^a-zäöüß0-9]/g, "");
const codeOf = (title: string) => /^([A-ZÄÖÜ]{1,3}) ?0*(\d{1,2}) ?-/.exec(title)?.slice(1).join("");
const nameOf = (title: string) => title.replace(/^[A-ZÄÖÜ]{1,3} ?\d{0,2} ?- ?/, "").trim();

function resultOf(text: string): Result {
  if (/\d/.test(text)) return { grade: toNumber(text), passed: toNumber(text) <= 4 };
  return { passed: !/^nicht/i.test(text) };
}

function readExam(line: string): Exam | null {
  const [, label, rest] = EXAM.exec(line) ?? [];
  const semester = label && parseSemesterLabel(label);
  const values = rest && VALUES.exec(rest);
  // Without a result the line proves nothing: the exam may be registered only.
  if (!semester || !values?.[3]) return null;
  let [, name, credits] = values;
  // Without a space the PDF glues them together: "Data Science 16,0" is module 1 with 6,0.
  if (toNumber(credits) > 15) {
    name += credits[0];
    credits = credits.slice(1);
  }
  return { name: name.replace(RECOGNISED, "").trim(), semester, credits: toNumber(credits), ...resultOf(values[3]) };
}

function readBlocks(lines: string[]): { blocks: Block[]; unread: string[] } {
  const blocks: Block[] = [];
  const unread: string[] = [];
  let group = "";
  lines.forEach((line, i) => {
    const area = GROUPS.find(([pattern]) => pattern.test(line))?.[1];
    if (EXAM.test(line)) {
      const exam = readExam(line);
      if (exam && blocks.length) blocks.at(-1)!.exams.push(exam);
      else unread.push(line);
      return;
    }
    const summary = SUMMARY.exec(line);
    if (summary) {
      const block = blocks.at(-1);
      if (block && block.exams.length === 0) block.summary = { credits: toNumber(summary[1]), ...resultOf(summary[2]) };
      return;
    }
    const next = lines[i + 1] ?? "";
    if (EXAM.test(next) || SUMMARY.test(next)) blocks.push({ title: line, group, exams: [] });
    else if (area) group = area;
  });
  return { blocks, unread };
}

/** Some handbook entries name two options: "Schlüsselqualifikation II oder Praktikum". */
const optionsOf = (name: string) => [name, ...name.split(" oder ")].map(plain);

/** Module numbers stay the same between handbooks, names change. Electives have no number, so they need the exact name. */
function fromHandbook({ modules }: Pack, title: string): Module | undefined {
  const wanted = plain(nameOf(title));
  return modules.find((m) => plain(m.name) === wanted) ?? modules.find((m) => optionsOf(m.name).includes(wanted)) ?? modules.find((m) => /^(BWL|VWL|R|QM1)\d*$/.test(m.id) && m.id === codeOf(title));
}

const latest = (exams: Exam[]): SemesterId => exams.map((e) => e.semester).sort(compareSemesters).at(-1)!;

/** One exam can appear several times. A pass replaces the failed attempts before it. */
function attempts(exams: Exam[]): Exam[] {
  const best = new Map<string, Exam>();
  for (const exam of exams) if (!best.get(exam.name)?.passed) best.set(exam.name, exam);
  return [...best.values()];
}

function rowsOf(pack: Pack, block: Block): Row[] {
  const { summary, title } = block;
  const exams = attempts(block.exams);
  if (exams.length === 0) return [];
  const counted = summary?.passed ?? false;
  const known = fromHandbook(pack, title);
  if (known) {
    const done = exams.filter((e) => e.passed);
    // Without a summary the module is only finished if its exams already add up to all its credits.
    const complete = summary ? summary.passed : done.reduce((n, e) => n + e.credits, 0) >= known.credits;
    const status = complete ? "passed" : done.length ? "started" : "failed";
    const grade = summary?.grade ?? (exams.length === 1 ? exams[0].grade : undefined);
    return [
      {
        module: known,
        name: nameOf(title),
        status,
        // The passed exam may be the one line that could not be read. Then the failed attempts are all there is.
        semester: latest(done.length ? done : exams),
        ...(complete && grade !== undefined ? { grade } : {}),
        counted: complete,
        parts: exams,
      },
    ];
  }
  // A frame for free choices, such as key skills or a semester abroad. Its exams are the achievements.
  const moduleFor = (exam: Exam) => {
    const found = fromHandbook(pack, exam.name);
    return found?.credits === exam.credits ? found : undefined;
  };
  return exams.map((exam) => ({
    module: moduleFor(exam) ?? ownModule(exam.name, block.group || pack.areas.at(-2)!.id, exam.credits, exam.grade !== undefined),
    name: exam.name,
    status: exam.passed ? "passed" : "failed",
    semester: exam.semester,
    ...(exam.passed && exam.grade !== undefined ? { grade: exam.grade } : {}),
    counted: counted && exam.passed,
    parts: [exam],
  }));
}

/** Two courses can share a name. The second becomes an own entry, numbered the same way every time, so a newer transcript meets it again. */
function distinct(rows: Row[]): Row[] {
  const seen = new Set<string>();
  return rows.map((row) => {
    const { id } = row.module;
    const own = id.startsWith(OWN) ? id : `${OWN}${id}`;
    const free = seen.has(id) ? freeId(own, seen.add(own)) : id;
    seen.add(free);
    return free === id ? row : { ...row, module: { ...row.module, id: free } };
  });
}

export function parseTranscript(pack: Pack, text: string): Transcript {
  const all = text.split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const number = (pattern: RegExp) => {
    const found = pattern.exec(all.join("\n"))?.[1];
    return found ? toNumber(found) : null;
  };
  const { blocks, unread } = readBlocks(all.filter((l) => !NOISE.test(l)));
  const rows = distinct(blocks.flatMap((b) => rowsOf(pack, b)));
  // A finished module without a single exam cannot become an entry, so it must not disappear silently.
  const lost = blocks.filter((b) => b.summary?.passed && b.exams.length === 0).map((b) => `${b.title} (${b.summary!.credits} LP)`);
  const { credits, average } = totalsOf(rows);
  return {
    rows,
    credits: { printed: number(/Bisher erreichte Leistungspunkte\*? ?(\d+(?:,\d)?)/), read: credits },
    average: { printed: number(/Vorläufige Durchschnittsnote\*{0,2} ?(\d,\d)/), read: average },
    unread: [...unread, ...lost],
  };
}
