"use client";

/** Browser-only state. Nothing a student enters leaves the device. */
import { useSyncExternalStore } from "react";
import muenster from "@/packs/muenster-bwl-2022.json";
import { PACKS } from "@/packs/registry";
import { createPack, OWN, type Module, type Pack } from "./domain/pack";
import { addModule, advance, demoPlan, newPlan, setResult } from "./domain/plan";
import { semesterAt } from "./domain/semester";
import type { Lang, Plan, SemesterId } from "./domain/types";
import type { PackData, PackFile } from "./pack/schema";

/** What a student has entered for one pack. */
export type Profile = {
  plan: Plan;
  /** True for the pack's fictional student. The example is stored apart from the student's own plan. */
  demo: boolean;
  /** Grades assumed in the simulation, by module id. */
  assumptions: Record<string, number>;
  /** Finished steps of the first-semester guide. */
  checklist: string[];
  /** Achievements that are in no handbook: courses from abroad, language courses, internships. */
  own: Module[];
};

export type AppState = Profile & {
  pack: Pack;
  /** Bundled packs use their id, imported ones `own/<id>`. */
  packKey: string;
  /** The day everything is measured against. Frozen in the demo, so its story stays the same. */
  today: string;
  lang: Lang;
  ready: boolean;
  /** The student has a plan of their own for this pack, even if the example is open right now. */
  hasPlan: boolean;
};

export type OwnPack = Pick<PackData, "short" | "university" | "degree"> & Partial<Pick<PackData, "regulation" | "validFor">> & { key: string };

const PREFIX = "studyplanner:v3:";
const UNDO_LIMIT = 30;
const localDay = () => new Date().toLocaleDateString("sv-SE");

const DEFAULT_KEY = PACKS[0].id;
export const defaultPack = createPack(muenster as PackFile);

function freshProfile(pack: Pack): Profile {
  const demo = demoPlan(pack);
  const now = semesterAt(localDay());
  return { plan: demo ?? newPlan(pack, { start: now, current: now, prefill: false }), demo: demo !== null, assumptions: {}, checklist: [], own: [] };
}

const todayFor = (pack: Pack, profile: Profile) => (profile.demo && pack.data.demo?.today) || localDay();

const serverState: AppState = {
  ...freshProfile(defaultPack),
  pack: defaultPack,
  packKey: DEFAULT_KEY,
  today: defaultPack.data.demo!.today,
  lang: "en",
  ready: false,
  hasPlan: false,
};

let state = serverState;
let loaded = false;
let undoStack: Plan[] = [];
let ownPacks: OwnPack[] = [];
const NONE: OwnPack[] = [];
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function save(key: string, value: string): boolean {
  try {
    localStorage.setItem(PREFIX + key, value);
    return true;
  } catch {
    // Private mode or full storage: the app keeps working for this visit.
    return false;
  }
}

function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key) ?? "null") as T | null;
  } catch {
    return null;
  }
}

/** Rejects damaged data. Modules that a corrected pack no longer has are dropped, the rest of the plan stays. */
export function parseProfile(pack: Pack, value: unknown): Profile | null {
  const v = value as Profile | null;
  const semesters = v?.plan?.semesters;
  if (!v || typeof v.plan?.current !== "string" || !Array.isArray(semesters) || semesters.length === 0) return null;
  if (!semesters.every((s) => /^\d{4}-[12]$/.test(s?.id) && Array.isArray(s.entries))) return null;
  const areas = new Set(pack.areas.map((a) => a.id));
  const own = (Array.isArray(v.own) ? v.own : []).filter(
    (m) => typeof m?.id === "string" && m.id.startsWith(OWN) && typeof m.name === "string" && Number.isFinite(m.credits) && areas.has(m.area),
  );
  const known = new Set(own.map((m) => m.id));
  return {
    own,
    plan: { ...v.plan, semesters: semesters.map((s) => ({ ...s, entries: s.entries.filter((e) => pack.has(e?.moduleId) || known.has(e?.moduleId)) })) },
    demo: v.demo === true,
    assumptions: v.assumptions && typeof v.assumptions === "object" ? v.assumptions : {},
    checklist: Array.isArray(v.checklist) ? v.checklist : [],
  };
}

const storageKey = (key: string, demo: boolean) => `${demo ? "example" : "plan"}:${key}`;

function commit(change: Partial<Profile>) {
  state = { ...state, ...change };
  const { plan, demo, assumptions, checklist, own } = state;
  if (!demo) state.hasPlan = true;
  save(storageKey(state.packKey, demo), JSON.stringify({ plan, demo, assumptions, checklist, own }));
  notify();
}

/** The student's own plan. Earlier versions kept the example in the same place. */
function savedPlan(pack: Pack, key: string): Profile | null {
  const profile = parseProfile(pack, read(storageKey(key, false)));
  return profile && !profile.demo ? profile : null;
}

function savedExample(pack: Pack, key: string): Profile | null {
  const profile = demoPlan(pack) && parseProfile(pack, read(storageKey(key, true)));
  return profile ? { ...profile, demo: true } : null;
}

function open(pack: Pack, packKey: string, example: boolean) {
  const mine = savedPlan(pack, packKey);
  const profile = (!example && mine) || savedExample(pack, packKey) || freshProfile(pack);
  if (!profile.demo) profile.plan = advance(profile.plan, semesterAt(localDay()));
  undoStack = [];
  state = { ...state, ...profile, pack: withOwn(pack, profile.own), packKey, today: todayFor(pack, profile), ready: true, hasPlan: mine !== null };
  notify();
}

async function loadPack(key: string): Promise<Pack | null> {
  if (key === DEFAULT_KEY) return defaultPack;
  const bundled = PACKS.find((p) => p.id === key);
  if (bundled) return createPack(await bundled.load());
  // Validated before it was stored.
  const data = read<PackData>(`pack:${key}`);
  return data ? createPack(data) : null;
}

/** The handbook plus the student's own entries, so the rest of the app needs no special case. */
const withOwn = (pack: Pack, own: Module[]): Pack =>
  createPack({ ...pack.data, modules: pack.modules.filter((m) => !pack.isOwn(m.id)) }, own);

async function activate(key: string, example = false) {
  let pack: Pack | null = null;
  try {
    pack = await loadPack(key);
  } catch (error) {
    // Offline or a damaged pack. Stay where we are, or start with the default below.
    console.error(`Could not open the study pack "${key}"`, error);
    if (state.ready) return;
  }
  open(pack ?? defaultPack, pack ? key : DEFAULT_KEY, example);
}

/** Another tab has changed something. Without this, the older tab would overwrite it with its next change. */
function onStorage({ key }: StorageEvent) {
  if (key === `${PREFIX}packs`) {
    ownPacks = read<OwnPack[]>("packs") ?? [];
    notify();
  }
  if (state.ready && key === PREFIX + storageKey(state.packKey, state.demo)) void activate(state.packKey, state.demo);
}

function subscribe(listener: () => void) {
  if (!loaded) {
    loaded = true;
    const lang = read<Lang>("lang") ?? (navigator.language.startsWith("de") ? "de" : "en");
    state = { ...state, lang: lang === "de" ? "de" : "en" };
    ownPacks = read<OwnPack[]>("packs") ?? [];
    window.addEventListener("storage", onStorage);
    void activate(read<string>("active") ?? DEFAULT_KEY, read<boolean>("example") === true);
  }
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useApp = (): AppState => useSyncExternalStore(subscribe, () => state, () => serverState);
export const useCanUndo = (): boolean => useSyncExternalStore(subscribe, () => undoStack.length > 0, () => false);
export const useOwnPacks = (): OwnPack[] => useSyncExternalStore(subscribe, () => ownPacks, () => NONE);

export function setLang(lang: Lang) {
  state = { ...state, lang };
  save("lang", JSON.stringify(lang));
  notify();
}

/** With `example`, the pack's fictional student is shown even if there is a plan of one's own. */
export async function switchPack(key: string, example = false) {
  await activate(key, example);
  save("active", JSON.stringify(state.packKey));
  save("example", JSON.stringify(example));
}

export const openExample = () => switchPack(DEFAULT_KEY, true);
export const openOwnPlan = () => switchPack(state.packKey);

/** Expects a validated pack. Returns false if the browser had no room for it. */
export async function addOwnPack(data: PackData): Promise<boolean> {
  const key = `own/${data.id}`;
  if (!save(`pack:${key}`, JSON.stringify(data))) return false;
  ownPacks = [...ownPacks.filter((p) => p.key !== key), { key, short: data.short, university: data.university, degree: data.degree, regulation: data.regulation, validFor: data.validFor }];
  save("packs", JSON.stringify(ownPacks));
  await switchPack(key);
  return true;
}

export async function removeOwnPack(key: string) {
  ownPacks = ownPacks.filter((p) => p.key !== key);
  save("packs", JSON.stringify(ownPacks));
  localStorage.removeItem(`${PREFIX}pack:${key}`);
  for (const demo of [false, true]) localStorage.removeItem(PREFIX + storageKey(key, demo));
  if (state.packKey === key) await switchPack(DEFAULT_KEY);
  else notify();
}

export function updatePlan(change: (plan: Plan) => Plan) {
  const plan = change(state.plan);
  if (plan === state.plan) return;
  undoStack = [...undoStack, state.plan].slice(-UNDO_LIMIT);
  commit({ plan });
}

export function undo() {
  const plan = undoStack.at(-1);
  if (!plan) return;
  undoStack = undoStack.slice(0, -1);
  commit({ plan });
}

/** Leaves the demo, or replaces the student's own plan. Only the second can be undone. */
export function startOwnPlan(plan: Plan, own: Module[] = []) {
  const { demo, assumptions, checklist } = state;
  save("example", "false");
  undoStack = demo ? [] : [...undoStack, state.plan].slice(-UNDO_LIMIT);
  // Undo brings back plans, not entries, so the earlier ones stay known.
  const ids = new Set(own.map((m) => m.id));
  const all = demo ? own : [...state.own.filter((m) => !ids.has(m.id)), ...own];
  state = { ...state, today: localDay(), pack: withOwn(state.pack, all) };
  commit({ plan, own: all, demo: false, assumptions: demo ? {} : assumptions, checklist: demo ? [] : checklist });
}

/** The example with another plan, for example from the sample transcript. The student's own plan is not touched. */
export function startExample(plan: Plan, own: Module[]) {
  const profile = { ...freshProfile(state.pack), plan, own };
  save("example", "true");
  undoStack = [];
  state = { ...state, today: todayFor(state.pack, profile), pack: withOwn(state.pack, own) };
  commit(profile);
}

/** Deletes the student's own plan for this degree. */
export function deletePlan() {
  localStorage.removeItem(PREFIX + storageKey(state.packKey, false));
  open(withOwn(state.pack, []), state.packKey, false);
}

/** Adds an achievement the handbook does not list. */
export function addOwn(module: Module, to: SemesterId, grade?: number) {
  const id = state.pack.has(module.id) ? `${module.id}-${state.own.length + 1}` : module.id;
  const own = [...state.own, { ...module, id }];
  state = { ...state, own, pack: withOwn(state.pack, own) };
  updatePlan((plan) => {
    const next = addModule(plan, id, to);
    return grade === undefined ? next : setResult(next, id, "passed", grade);
  });
}

export function resetDemo() {
  undoStack = [];
  const profile = freshProfile(state.pack);
  state = { ...state, today: todayFor(state.pack, profile), pack: withOwn(state.pack, []) };
  commit(profile);
}

export function assumeGrade(moduleId: string, grade: number) {
  commit({ assumptions: { ...state.assumptions, [moduleId]: grade } });
}

export const clearAssumptions = () => commit({ assumptions: {} });

export function toggleStep(id: string) {
  const done = state.checklist.includes(id);
  commit({ checklist: done ? state.checklist.filter((s) => s !== id) : [...state.checklist, id] });
}
