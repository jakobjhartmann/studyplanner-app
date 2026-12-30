import { getModule } from "./catalog";
import { AREAS, curriculumAllows, SEMESTER_ECTS, TOTAL_ECTS } from "./regulation";
import { compareSemesters, semesterLabel, termOf } from "./semester";
import type { AreaId, Entry, Plan, SemesterId } from "./types";

export type FindingKind = "retake" | "overload" | "order" | "term";

export type Finding = {
  kind: FindingKind;
  title: string;
  detail: string;
  semesterId?: SemesterId;
  /** Entries to highlight on the board. */
  entryIds: string[];
};

export type AreaProgress = {
  id: AreaId;
  required: number;
  earned: number;
  /** Still planned, on top of `earned`. */
  planned: number;
  missing: number;
};

export type Audit = {
  earned: number;
  /** Earned plus planned, each area counted up to what it requires. */
  covered: number;
  areas: AreaProgress[];
  /** ECTS per semester. Failed attempts count zero. */
  loads: Record<SemesterId, number>;
  findings: Finding[];
  /** Failed modules without a retake in the plan. */
  openRetakes: string[];
  graduation: SemesterId | null;
  /** Everything required is planned and nothing is in conflict. */
  complete: boolean;
};

const ectsOf = (e: Entry) => (e.status === "nicht_bestanden" ? 0 : getModule(e.moduleId).ects);

function joinNames(ids: string[]): string {
  const names = ids.map((id) => getModule(id).name);
  return names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} und ${names.at(-1)}`;
}

export function audit(plan: Plan): Audit {
  const semesters = [...plan.semesters].sort((a, b) => compareSemesters(a.id, b.id));
  const placed = semesters.flatMap((s) => s.entries.map((entry) => ({ entry, semester: s.id })));
  const counting = placed.filter(({ entry }) => entry.status !== "nicht_bestanden");
  const semesterOf = new Map(counting.map(({ entry, semester }) => [entry.moduleId, semester]));

  const loads = Object.fromEntries(
    semesters.map((s) => [s.id, s.entries.reduce((sum, e) => sum + ectsOf(e), 0)]),
  ) as Audit["loads"];

  const areas = AREAS.map(({ id, required }): AreaProgress => {
    const inArea = counting.filter(({ entry }) => getModule(entry.moduleId).area === id);
    const sum = (status: Entry["status"]) =>
      inArea.filter(({ entry }) => entry.status === status).reduce((n, { entry }) => n + ectsOf(entry), 0);
    const earned = sum("bestanden");
    const planned = sum("geplant");
    return { id, required, earned, planned, missing: Math.max(0, required - earned - planned) };
  });

  const failed = placed.filter(({ entry }) => entry.status === "nicht_bestanden");
  const failedIds = new Set(failed.map(({ entry }) => entry.moduleId));
  const openRetakes = [...failedIds].filter((id) => !semesterOf.has(id));

  const findings: Finding[] = [];
  const start = semesters[0] ? termOf(semesters[0].id) : "WiSe";

  for (const id of openRetakes) {
    const waiting = counting.filter(
      ({ entry }) => entry.status === "geplant" && getModule(entry.moduleId).requires?.modules.includes(id),
    );
    findings.push({
      kind: "retake",
      title: `${getModule(id).name} ist noch offen`,
      detail: waiting.length
        ? `Plane den nächsten Versuch ein. Darauf bauen auf: ${joinNames(waiting.map((w) => w.entry.moduleId))}.`
        : "Plane den nächsten Versuch ein.",
      entryIds: failed.filter((f) => f.entry.moduleId === id).map((f) => f.entry.id),
    });
  }

  for (const s of semesters) {
    if (compareSemesters(s.id, plan.current) < 0) continue;
    if (loads[s.id] > SEMESTER_ECTS) {
      findings.push({
        kind: "overload",
        title: `${semesterLabel(s.id)} liegt ${loads[s.id] - SEMESTER_ECTS} ECTS über dem Regelplan`,
        detail: `Vorgesehen sind ${SEMESTER_ECTS} ECTS, geplant sind ${loads[s.id]}. Verschiebe ein Modul in ein leichteres Semester.`,
        semesterId: s.id,
        entryIds: [],
      });
    }
  }

  // One finding per missing prerequisite, so a single misplaced module reads as a single problem.
  const tooEarly = new Map<string, { entries: Entry[]; semester: SemesterId; hard: boolean }>();
  for (const { entry, semester } of counting) {
    if (entry.status !== "geplant") continue;
    const mod = getModule(entry.moduleId);
    for (const needed of mod.requires?.modules ?? []) {
      const at = semesterOf.get(needed);
      if (!at || compareSemesters(at, semester) < 0) continue;
      if (curriculumAllows(start, needed, mod.id)) continue;
      const known = tooEarly.get(needed) ?? { entries: [], semester: at, hard: false };
      known.entries.push(entry);
      known.hard ||= mod.requires!.strength === "vorausgesetzt";
      tooEarly.set(needed, known);
    }
  }
  for (const [needed, { entries, semester, hard }] of tooEarly) {
    const plural = entries.length > 1;
    findings.push({
      kind: "order",
      title: `${getModule(needed).name} kommt zu spät`,
      detail: `${joinNames(entries.map((e) => e.moduleId))} ${plural ? "bauen" : "baut"} darauf auf. Das Modulhandbuch ${
        hard ? "setzt es voraus" : "empfiehlt, es vorher abzuschließen"
      }.`,
      semesterId: semester,
      entryIds: [...entries.map((e) => e.id), ...counting.filter((c) => c.entry.moduleId === needed).map((c) => c.entry.id)],
    });
  }

  for (const { entry, semester } of counting) {
    const mod = getModule(entry.moduleId);
    // A retake only needs the exam, and exams run every semester. Only first attempts need the lecture.
    if (entry.status !== "geplant" || failedIds.has(mod.id)) continue;
    if (!mod.term || mod.term === "beide" || mod.term === termOf(semester)) continue;
    findings.push({
      kind: "term",
      title: `${mod.name} läuft nur im ${mod.term === "WiSe" ? "Wintersemester" : "Sommersemester"}`,
      detail: `Im ${semesterLabel(semester)} wird das Modul laut Handbuch nicht angeboten.`,
      semesterId: semester,
      entryIds: [entry.id],
    });
  }

  const covered = areas.reduce((n, a) => n + Math.min(a.required, a.earned + a.planned), 0);
  const lastBusy = semesters.filter((s) => loads[s.id] > 0).at(-1)?.id ?? null;
  const complete = covered >= TOTAL_ECTS && findings.length === 0;

  return {
    earned: areas.reduce((n, a) => n + a.earned, 0),
    covered,
    areas,
    loads,
    findings,
    openRetakes,
    graduation: covered >= TOTAL_ECTS ? lastBusy : null,
    complete,
  };
}
