"use client";

/** Browser-only state. Nothing a student enters leaves the device. */
import { useSyncExternalStore } from "react";
import { demoPlan } from "./demo";
import { hasModule } from "./domain/catalog";
import type { Plan } from "./domain/types";

export type AppState = {
  plan: Plan;
  /** Grades assumed in the simulation, by module id. */
  assumptions: Record<string, number>;
  /** Finished steps of the first-semester guide. */
  checklist: string[];
};

const KEY = "studyplanner:v2";
const UNDO_LIMIT = 30;

const initial = (): AppState => ({ plan: demoPlan(), assumptions: {}, checklist: [] });
const serverState = initial();

let state: AppState = serverState;
let loaded = false;
let undoStack: Plan[] = [];
const listeners = new Set<() => void>();

/** Rejects anything that would crash the app later, e.g. data from an older version. */
export function parseState(raw: string | null): AppState | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as AppState;
    const semesters = value?.plan?.semesters;
    if (typeof value.plan.current !== "string" || !Array.isArray(semesters) || semesters.length === 0) return null;
    const valid = semesters.every(
      (s) => /^\d{4}-[12]$/.test(s.id) && Array.isArray(s.entries) && s.entries.every((e) => hasModule(e.moduleId)),
    );
    if (!valid) return null;
    return {
      plan: value.plan,
      assumptions: value.assumptions && typeof value.assumptions === "object" ? value.assumptions : {},
      checklist: Array.isArray(value.checklist) ? value.checklist : [],
    };
  } catch {
    return null;
  }
}

function commit(next: AppState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode or full storage: the app keeps working for this visit.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  if (!loaded) {
    loaded = true;
    const saved = parseState(localStorage.getItem(KEY));
    if (saved) {
      state = saved;
      queueMicrotask(() => listeners.forEach((l) => l()));
    }
  }
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useApp(): AppState {
  return useSyncExternalStore(subscribe, () => state, () => serverState);
}

export function useCanUndo(): boolean {
  return useSyncExternalStore(subscribe, () => undoStack.length > 0, () => false);
}

export function updatePlan(change: (plan: Plan) => Plan) {
  const plan = change(state.plan);
  if (plan === state.plan) return;
  undoStack = [...undoStack, state.plan].slice(-UNDO_LIMIT);
  commit({ ...state, plan });
}

export function undo() {
  const plan = undoStack.at(-1);
  if (!plan) return;
  undoStack = undoStack.slice(0, -1);
  commit({ ...state, plan });
}

export function assumeGrade(moduleId: string, grade: number) {
  commit({ ...state, assumptions: { ...state.assumptions, [moduleId]: grade } });
}

export function clearAssumptions() {
  commit({ ...state, assumptions: {} });
}

export function toggleStep(id: string) {
  const done = state.checklist.includes(id);
  commit({ ...state, checklist: done ? state.checklist.filter((s) => s !== id) : [...state.checklist, id] });
}

export function resetDemo() {
  undoStack = [];
  commit(initial());
}
