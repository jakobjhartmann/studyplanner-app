"use client";

/** Browser-only state. Nothing a student enters leaves the device. */
import { useSyncExternalStore } from "react";
import muenster from "@/packs/muenster-bwl-2022.json";
import { PACKS } from "@/packs/registry";
import { createPack, type Pack } from "./domain/pack";
import { advance, demoPlan, newPlan } from "./domain/plan";
import { semesterAt } from "./domain/semester";
import type { Lang, Plan } from "./domain/types";
import type { PackData, PackFile } from "./pack/schema";

/** What a student has entered for one pack. */
export type Profile = {
  plan: Plan;
  /** True as long as this is the pack's fictional student. */
  demo: boolean;
  /** Grades assumed in the simulation, by module id. */
  assumptions: Record<string, number>;
  /** Finished steps of the first-semester guide. */
  checklist: string[];
};

export type AppState = Profile & {
  pack: Pack;
  /** Bundled packs use their id, imported ones `own/<id>`. */
  packKey: string;
  /** The day everything is measured against. Frozen in the demo, so its story stays the same. */
  today: string;
  lang: Lang;
  ready: boolean;
};

export type OwnPack = { key: string; short: string; university: string; degree: string };

const PREFIX = "studyplanner:v3:";
const UNDO_LIMIT = 30;
const localDay = () => new Date().toLocaleDateString("sv-SE");

const DEFAULT_KEY = PACKS[0].id;
const defaultPack = createPack(muenster as PackFile);

function freshProfile(pack: Pack): Profile {
  const demo = demoPlan(pack);
  const now = semesterAt(localDay());
  return { plan: demo ?? newPlan(pack, { start: now, current: now, prefill: false }), demo: demo !== null, assumptions: {}, checklist: [] };
}

const todayFor = (pack: Pack, profile: Profile) => (profile.demo && pack.data.demo?.today) || localDay();

const serverState: AppState = {
  ...freshProfile(defaultPack),
  pack: defaultPack,
  packKey: DEFAULT_KEY,
  today: defaultPack.data.demo!.today,
  lang: "en",
  ready: false,
};

let state = serverState;
let loaded = false;
let undoStack: Plan[] = [];
let own: OwnPack[] = [];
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
  return {
    plan: { ...v.plan, semesters: semesters.map((s) => ({ ...s, entries: s.entries.filter((e) => pack.has(e?.moduleId)) })) },
    demo: v.demo === true,
    assumptions: v.assumptions && typeof v.assumptions === "object" ? v.assumptions : {},
    checklist: Array.isArray(v.checklist) ? v.checklist : [],
  };
}

function commit(change: Partial<Profile>) {
  state = { ...state, ...change };
  const { plan, demo, assumptions, checklist } = state;
  save(`plan:${state.packKey}`, JSON.stringify({ plan, demo, assumptions, checklist }));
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

async function activate(key: string) {
  let pack: Pack | null = null;
  try {
    pack = await loadPack(key);
  } catch (error) {
    // Offline or a damaged pack. Stay where we are, or start with the default below.
    console.error(`Could not open the study pack "${key}"`, error);
    if (state.ready) return;
  }
  const packKey = pack ? key : DEFAULT_KEY;
  pack ??= defaultPack;
  const profile = parseProfile(pack, read(`plan:${packKey}`)) ?? freshProfile(pack);
  if (!profile.demo) profile.plan = advance(profile.plan, semesterAt(localDay()));
  undoStack = [];
  state = { ...state, ...profile, pack, packKey, today: todayFor(pack, profile), ready: true };
  notify();
}

function subscribe(listener: () => void) {
  if (!loaded) {
    loaded = true;
    const lang = read<Lang>("lang") ?? (navigator.language.startsWith("de") ? "de" : "en");
    state = { ...state, lang: lang === "de" ? "de" : "en" };
    own = read<OwnPack[]>("packs") ?? [];
    void activate(read<string>("active") ?? DEFAULT_KEY);
  }
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useApp = (): AppState => useSyncExternalStore(subscribe, () => state, () => serverState);
export const useCanUndo = (): boolean => useSyncExternalStore(subscribe, () => undoStack.length > 0, () => false);
export const useOwnPacks = (): OwnPack[] => useSyncExternalStore(subscribe, () => own, () => NONE);

export function setLang(lang: Lang) {
  state = { ...state, lang };
  save("lang", JSON.stringify(lang));
  notify();
}

export async function switchPack(key: string) {
  await activate(key);
  save("active", JSON.stringify(state.packKey));
}

/** Expects a validated pack. Returns false if the browser had no room for it. */
export async function addOwnPack(data: PackData): Promise<boolean> {
  const key = `own/${data.id}`;
  if (!save(`pack:${key}`, JSON.stringify(data))) return false;
  own = [...own.filter((p) => p.key !== key), { key, short: data.short, university: data.university, degree: data.degree }];
  save("packs", JSON.stringify(own));
  await switchPack(key);
  return true;
}

export async function removeOwnPack(key: string) {
  own = own.filter((p) => p.key !== key);
  save("packs", JSON.stringify(own));
  localStorage.removeItem(`${PREFIX}pack:${key}`);
  localStorage.removeItem(`${PREFIX}plan:${key}`);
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
export function startOwnPlan(plan: Plan) {
  undoStack = state.demo ? [] : [...undoStack, state.plan].slice(-UNDO_LIMIT);
  state = { ...state, today: localDay() };
  commit({ plan, demo: false, assumptions: {}, checklist: [] });
}

export function resetDemo() {
  undoStack = [];
  const profile = freshProfile(state.pack);
  state = { ...state, today: todayFor(state.pack, profile) };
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
