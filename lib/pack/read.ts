/** Turns untrusted text into a pack, or into messages a person (or an AI) can act on. */
import { packSchema, type PackData } from "./schema.ts";

export const MAX_BYTES = 3_000_000;
const MAX_MESSAGES = 40;

export type ReadResult = { ok: true; data: PackData } | { ok: false; errors: string[]; problem?: "nothing" | "cut" };

export function readPack(raw: string): ReadResult {
  if (raw.length > MAX_BYTES) return { ok: false, errors: ["The file is larger than 3 MB. A study pack is usually below 200 kB."] };
  // Chat assistants like to put a sentence and a code block around the JSON.
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1) return { ok: false, problem: "nothing", errors: ["There is no JSON object in this text."] };
  const body = raw.slice(start, end > start ? end + 1 : undefined);
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch (e) {
    const errors = [`This is not valid JSON: ${(e as Error).message}`];
    return isCutOff(body) ? { ok: false, problem: "cut", errors } : { ok: false, errors };
  }
  const result = packSchema.safeParse(json);
  if (result.success) return { ok: true, data: result.data };
  const errors = result.error.issues.map((i) => `${where(i.path, json)}: ${i.message}`);
  const more = errors.length - MAX_MESSAGES;
  return { ok: false, errors: more > 0 ? [...errors.slice(0, MAX_MESSAGES), `… and ${more} more`] : errors };
}

/** Long answers of a chat sometimes stop in the middle: more brackets are opened than closed. */
function isCutOff(text: string): boolean {
  const plain = text.replace(/"(?:[^"\\]|\\.)*"?/g, "");
  const count = (pattern: RegExp) => plain.match(pattern)?.length ?? 0;
  return count(/[{[]/g) > count(/[}\]]/g);
}

/** `modules[8].area` alone is hard to find, so the module's id is added. */
function where(path: PropertyKey[], json: unknown): string {
  let label = "";
  let node = json as Record<PropertyKey, unknown> | undefined;
  for (const key of path) {
    label += typeof key === "number" ? `[${key}]` : `${label ? "." : ""}${String(key)}`;
    node = node && typeof node === "object" ? (node[key] as typeof node) : undefined;
    if (typeof key === "number" && node && typeof node === "object" && typeof node.id === "string") label += ` (${node.id})`;
  }
  return label || "file";
}
