/** Turns untrusted text into a pack, or into messages a person (or an AI) can act on. */
import { packSchema, type PackData } from "./schema.ts";

export const MAX_BYTES = 3_000_000;
const MAX_MESSAGES = 40;

export type ReadResult = { ok: true; data: PackData } | { ok: false; errors: string[] };

export function readPack(raw: string): ReadResult {
  if (raw.length > MAX_BYTES) return { ok: false, errors: ["The file is larger than 3 MB. A study pack is usually below 200 kB."] };
  // Chat assistants like to wrap JSON in a code block.
  const body = raw.replace(/^\uFEFF/, "").trim().replace(/^```(?:json)?\s*\n/i, "").replace(/\n```$/, "");
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch (e) {
    return { ok: false, errors: [`This is not valid JSON: ${(e as Error).message}`] };
  }
  const result = packSchema.safeParse(json);
  if (result.success) return { ok: true, data: result.data };
  const errors = result.error.issues.map((i) => `${where(i.path, json)}: ${i.message}`);
  const more = errors.length - MAX_MESSAGES;
  return { ok: false, errors: more > 0 ? [...errors.slice(0, MAX_MESSAGES), `… and ${more} more`] : errors };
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
