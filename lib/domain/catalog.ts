import modules from "@/data/modules.json";
import type { Module } from "./types";

export const MODULES = modules as Module[];

const byId = new Map(MODULES.map((m) => [m.id, m]));

export function getModule(id: string): Module {
  const found = byId.get(id);
  if (!found) throw new Error(`Unknown module: ${id}`);
  return found;
}

export function hasModule(id: string): boolean {
  return byId.has(id);
}

/** Modules whose handbook entry builds on the given one. */
export function dependentsOf(id: string): Module[] {
  return MODULES.filter((m) => m.requires?.modules.includes(id));
}
