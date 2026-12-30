/**
 * npm run packs              validates packs/*.json, then writes the registry and the JSON schema
 * npm run packs -- file.json validates one file and writes nothing
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { readPack } from "../lib/pack/read.ts";
import { jsonSchema } from "../lib/pack/schema.ts";

const FIRST = "muenster-bwl-2022";
const dir = new URL("../packs/", import.meta.url);
const [single] = process.argv.slice(2);

const files = single ? [single] : readdirSync(dir).filter((f) => f.endsWith(".json") && !f.endsWith(".schema.json")).sort();
let failed = false;
const packs = files.flatMap((file) => {
  const result = readPack(readFileSync(single ? file : new URL(file, dir), "utf8"));
  const errors = result.ok ? [] : result.errors;
  if (result.ok && !single && file !== `${result.data.id}.json`) errors.push(`the file must be named ${result.data.id}.json`);
  if (errors.length || !result.ok) {
    failed = true;
    console.error(`✗ ${file}\n${errors.map((e) => `  ${e}`).join("\n")}`);
    return [];
  }
  const { data } = result;
  const extras = [data.curriculum && "curriculum", data.statistics && "statistics", data.deadlines && "dates"].filter(Boolean);
  console.log(`✓ ${file}: ${data.modules.length} modules, ${data.credits.total} credits${extras.length ? `, ${extras.join(", ")}` : ""}`);
  return [data];
});
if (failed) process.exit(1);

if (!single) {
  packs.sort((a, b) => Number(b.id === FIRST) - Number(a.id === FIRST) || a.id.localeCompare(b.id));
  const rows = packs.map((p) => {
    const meta = { id: p.id, university: p.university, degree: p.degree, short: p.short, regulation: p.regulation, english: p.english, validFor: p.validFor, modules: p.modules.length };
    return `  { ...${JSON.stringify(meta)}, load: () => import("./${p.id}.json").then((m) => m.default as PackFile) },`;
  });
  writeFileSync(
    new URL("registry.ts", dir),
    `/** Written by \`npm run packs\`. Do not edit. */\nimport type { PackData, PackFile } from "@/lib/pack/schema";\n\nexport type PackMeta = Pick<PackData, "id" | "university" | "degree" | "short" | "regulation" | "english" | "validFor"> & { modules: number };\n\nexport const PACKS: (PackMeta & { load: () => Promise<PackFile> })[] = [\n${rows.join("\n")}\n];\n`,
  );
  writeFileSync(new URL("studypack.schema.json", dir), `${JSON.stringify(jsonSchema(), null, 2)}\n`);
  writeFileSync(new URL("../public/studypack.schema.json", import.meta.url), `${JSON.stringify(jsonSchema())}\n`);
}
