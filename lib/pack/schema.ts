/**
 * The study pack: one degree programme as data. This file is the only definition of the format.
 * The JSON schema and all TypeScript types are derived from it.
 *
 * It pulls in zod, so the app loads it only when somebody imports a pack.
 */
import { z } from "zod";
import { GERMAN_GRADES } from "./defaults.ts";

export const FORMAT = "studypack/1";
export const MAX_AREAS = 12;

const TERMS = ["winter", "summer", "both"] as const;
const line = (max: number) => z.string().trim().min(1).max(max);
/** Plain text, or one version per language. */
const text = (max: number) => z.union([line(max), z.object({ de: line(max), en: line(max) }).strict()]);
const id = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$/, "use letters, digits, dots and hyphens, at most 40 characters")
  .refine((v) => !(v in {}), "this id is reserved");
const link = z.string().max(500).regex(/^https?:\/\/\S+$/, "must start with https:// or http://");
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "use YYYY-MM-DD").refine((v) => !Number.isNaN(Date.parse(v)), "not a real date");
const semester = z.string().regex(/^\d{4}-[12]$/, 'use "2025-1" for summer 2025 and "2025-2" for winter 2025/26');
const credits = z.number().min(0).max(60).multipleOf(0.5);

const entry = z
  .object({
    module: id,
    status: z.enum(["planned", "passed", "failed"]),
    grade: z.number().optional(),
  })
  .strict();

const shape = z
  .object({
    $schema: z.string().optional(),
    format: z.literal(FORMAT),
    id: z.string().regex(/^[a-z0-9][a-z0-9-]{2,59}$/, "use lower-case letters, digits and hyphens").describe("e.g. muenster-bwl-2022"),
    university: line(80),
    degree: line(120).describe("Official name, e.g. B.Sc. Informatik"),
    short: line(40).describe("What the header shows, e.g. BWL, Uni Münster"),
    regulation: line(80).describe("Version of the exam regulations, e.g. PO 2022"),
    english: z
      .object({ university: line(80), degree: line(120), short: line(40), regulation: line(80) })
      .partial()
      .strict()
      .optional()
      .describe("The same four in English, for the English app. Leave out if they are English already"),
    validFor: z
      .object({ from: semester.optional(), until: semester.optional() })
      .strict()
      .optional()
      .describe("First and last semester in which students started under these regulations. Leave out what the documents do not say"),
    credits: z
      .object({
        total: z.number().min(30).max(420),
        perSemester: z.number().min(5).max(60).describe("Recommended load of one semester"),
        gradeWeightTotal: z.number().positive().optional().describe("Sum of all grade weights in a complete degree. Default: total"),
      })
      .strict(),
    grades: z
      .object({
        passing: z.array(z.number()).min(2).max(30).describe("All passing grades, best first, lower is better"),
        fail: z.number(),
        cut: z.boolean().optional().describe("true if the final grade keeps one decimal and the rest is cut off instead of rounded (2.59 becomes 2.5)"),
      })
      .strict()
      .default(GERMAN_GRADES),
    areas: z
      .array(z.object({ id, name: text(80), short: text(24), credits: z.number().positive() }).strict())
      .min(1)
      .max(MAX_AREAS)
      .describe("Groups of modules with their required credits. They add up to credits.total"),
    modules: z
      .array(
        z
          .object({
            id,
            code: line(30).optional().describe("Number as printed in the handbook"),
            name: line(160).describe("As printed in the handbook and on transcripts"),
            nameEn: line(160).optional().describe("The English title, if the handbook prints one next to the name"),
            credits,
            area: id,
            term: z.enum(TERMS).optional().describe("When the lecture runs. Leave out if the handbook does not say"),
            gradeWeight: z.number().min(0).max(120).optional().describe("Default: credits. 0 for ungraded modules"),
            requires: z
              .object({
                type: z
                  .enum(["recommended", "required"])
                  .describe('"required" if it is a condition for taking the module. "recommended" if the handbook only recommends it or asks for knowledge'),
                attendance: z.boolean().optional().describe("true if having attended the modules is enough and nobody has to pass them first"),
                modules: z.array(id).min(1).max(40).optional().describe("All of these, in an earlier semester. Leave out what cannot be said that way, the quote is enough then"),
                quote: line(400).optional().describe("The handbook's own words"),
                quoteEn: line(400).optional().describe("English translation of the quote, if it is in another language"),
                page: z.number().int().positive().optional().describe("Page of the PDF the quote is on"),
                note: text(300).optional().describe("Only if the quote alone would mislead, e.g. because the regulations overrule the handbook"),
              })
              .strict()
              .optional()
              .describe("What the handbook says about earlier modules. The order of the chapters or of the model plan says nothing"),
            minCredits: z
              .object({
                credits: z.number().positive().max(420),
                quote: line(400).optional().describe("The document's own words"),
                quoteEn: line(400).optional().describe("English translation of the quote, if it is in another language"),
                page: z.number().int().positive().optional().describe("Page of the PDF the quote is on"),
              })
              .strict()
              .optional()
              .describe("Credits a student must have passed before this module, e.g. 120 before the thesis"),
          })
          .strict(),
      )
      .min(1)
      .max(800),
    curriculum: z
      .object({ winter: z.array(z.array(id)).min(1).max(14), summer: z.array(z.array(id)).min(1).max(14) })
      .partial()
      .strict()
      .optional()
      .describe("Official model curriculum, one list of module ids per semester, by start term"),
    statistics: z
      .record(id, z.array(z.object({ semester, counts: z.array(z.number().int().min(0)) }).strict()).min(1).max(40))
      .optional()
      .describe("Grade distributions by module id. One count per passing grade, then the number of failed attempts"),
    deadlines: z
      .array(z.object({ id, kind: z.enum(["lectures", "registration", "exams"]), title: text(120), from: day, to: day }).strict())
      .max(60)
      .optional(),
    checklist: z
      .array(
        z
          .object({
            id,
            title: text(120),
            text: text(500),
            link: z.object({ label: text(80), url: link.optional(), module: id.optional() }).strict().optional(),
          })
          .strict(),
      )
      .max(30)
      .optional()
      .describe("What first-semester students have to do"),
    transcript: z.enum(["muenster"]).optional().describe("Built-in reader for this university's transcript PDF. Leave out if there is none"),
    demo: z
      .object({
        name: line(40),
        today: day,
        current: semester,
        semesters: z.array(z.object({ id: semester, entries: z.array(entry) }).strict()).min(1),
      })
      .strict()
      .optional()
      .describe("A fictional student for a guided first look"),
    sources: z.array(z.object({ title: text(200), url: link.optional() }).strict()).min(1).max(30),
    retrieved: day.describe("Day the sources were read"),
    limits: z.array(text(300)).max(20).optional().describe("Rules of the programme that this pack does not cover"),
  })
  .strict();

/** A pack as it is written in a file. */
export type PackFile = z.input<typeof shape>;
/** A pack with all defaults filled in. */
export type PackData = z.output<typeof shape>;

const repeated = (ids: string[]) => [...new Set(ids.filter((v, i) => ids.indexOf(v) !== i))];
const near = (a: number, b: number) => Math.abs(a - b) < 0.01;

/** What a JSON schema cannot express: sums, references, order. */
export const packSchema = shape.superRefine((p, ctx) => {
  const fail = (path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message });
  const areas = new Set(p.areas.map((a) => a.id));
  const modules = new Set(p.modules.map((m) => m.id));

  for (const v of repeated(p.areas.map((a) => a.id))) fail(["areas"], `area id "${v}" is used twice`);
  for (const v of repeated(p.modules.map((m) => m.id))) fail(["modules"], `module id "${v}" is used twice`);

  const sum = p.areas.reduce((n, a) => n + a.credits, 0);
  if (!near(sum, p.credits.total)) fail(["areas"], `the areas add up to ${sum} credits, credits.total says ${p.credits.total}`);
  for (const a of p.areas) {
    const available = p.modules.filter((m) => m.area === a.id).reduce((n, m) => n + m.credits, 0);
    if (available < a.credits - 0.01) {
      fail(["areas"], `area "${a.id}" needs ${a.credits} credits, but its modules offer only ${available}`);
    }
  }

  const { passing, fail: failing } = p.grades;
  if (passing.some((g, i) => i > 0 && g <= passing[i - 1])) fail(["grades", "passing"], "list the grades from best to worst, lower is better");
  if (failing <= passing.at(-1)!) fail(["grades", "fail"], "must be worse than every passing grade");

  p.modules.forEach((m, i) => {
    if (!areas.has(m.area)) fail(["modules", i, "area"], `area "${m.area}" does not exist`);
    if (m.requires && !m.requires.modules && !m.requires.quote) fail(["modules", i, "requires"], "needs modules or a quote");
    if (m.minCredits && m.minCredits.credits > p.credits.total - m.credits) fail(["modules", i, "minCredits"], "asks for more credits than the rest of the degree has");
    m.requires?.modules?.forEach((r) => {
      if (r === m.id) fail(["modules", i, "requires"], "a module cannot require itself");
      else if (!modules.has(r)) fail(["modules", i, "requires"], `module "${r}" does not exist`);
    });
  });

  for (const start of ["winter", "summer"] as const) {
    const ids = p.curriculum?.[start]?.flat() ?? [];
    const position = new Map(p.curriculum?.[start]?.flatMap((list, i) => list.map((v) => [v, i] as const)));
    p.modules.forEach((m, i) => {
      if (m.requires?.type !== "required" || !position.has(m.id)) return;
      const latest = position.get(m.id)! - (m.requires.attendance ? 0 : 1);
      for (const r of m.requires.modules ?? [])
        if (position.has(r) && position.get(r)! > latest)
          fail(["modules", i, "requires"], `the ${start} curriculum does not take "${r}" before "${m.id}". Read both again. If both are right, leave out "modules" and keep the quote`);
    });
    for (const v of ids) if (!modules.has(v)) fail(["curriculum", start], `module "${v}" does not exist`);
    for (const v of repeated(ids)) fail(["curriculum", start], `module "${v}" appears twice`);
  }

  for (const [key, exams] of Object.entries(p.statistics ?? {})) {
    if (!modules.has(key)) fail(["statistics", key], "this module does not exist");
    exams.forEach((e, i) => {
      if (e.counts.length !== passing.length + 1) {
        fail(["statistics", key, i, "counts"], `expected ${passing.length + 1} counts (${passing.length} passing grades, then failed), got ${e.counts.length}`);
      }
    });
  }

  if (p.validFor?.from && p.validFor.until && p.validFor.until < p.validFor.from) fail(["validFor"], "ends before it starts");
  p.deadlines?.forEach((d, i) => d.to < d.from && fail(["deadlines", i], "ends before it starts"));
  for (const v of repeated((p.deadlines ?? []).map((d) => d.id))) fail(["deadlines"], `id "${v}" is used twice`);
  for (const v of repeated((p.checklist ?? []).map((c) => c.id))) fail(["checklist"], `id "${v}" is used twice`);
  p.checklist?.forEach((c, i) => {
    if (c.link?.module && !modules.has(c.link.module)) fail(["checklist", i, "link"], `module "${c.link.module}" does not exist`);
    if (c.link && !c.link.url && !c.link.module) fail(["checklist", i, "link"], "needs a url or a module");
  });
  p.demo?.semesters.forEach((s, i) =>
    s.entries.forEach((e) => {
      if (!modules.has(e.module)) fail(["demo", "semesters", i], `module "${e.module}" does not exist`);
      if (e.grade !== undefined && !passing.includes(e.grade)) fail(["demo", "semesters", i], `grade ${e.grade} is not a passing grade`);
    }),
  );
});

export const jsonSchema = () => z.toJSONSchema(shape, { io: "input", target: "draft-2020-12" });
