import { refuse } from "@/lib/server/guard";
import { isBusy, startPackJob, startTranscriptJob } from "@/lib/server/jobs";

const MAX_FILES = 8;
const MAX_BYTES = 60_000_000;
const MAX_TEXT = 200_000;
const PDF = [0x25, 0x50, 0x44, 0x46];

const problem = (error: string, status = 400) => Response.json({ error }, { status });
const field = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

/** Starts a job from documents (`files`) or from the text of a transcript (`transcript`). */
export async function POST(request: Request) {
  const refused = refuse(request);
  if (refused) return refused;
  if (isBusy()) return problem("busy", 409);
  const form = await request.formData();

  const text = field(form, "transcript");
  if (text) {
    if (text.length > MAX_TEXT) return problem("files");
    return Response.json({ id: startTranscriptJob({ text, modules: JSON.parse(field(form, "modules")) }) });
  }

  const uploads = form.getAll("files").filter((f): f is File => f instanceof File);
  const texts = form.getAll("texts").map((t): string[] => JSON.parse(String(t)));
  if (uploads.length === 0 || texts.length !== uploads.length || uploads.length > MAX_FILES || uploads.reduce((n, f) => n + f.size, 0) > MAX_BYTES) return problem("files");
  const files = await Promise.all(uploads.map(async (f, i) => ({ name: f.name, pages: texts[i], bytes: new Uint8Array(await f.arrayBuffer()) })));
  if (files.some(({ bytes }) => PDF.some((b, i) => bytes[i] !== b))) return problem("pdf");
  const language = field(form, "language") === "de" ? "German" : "English";
  return Response.json({ id: startPackJob({ university: field(form, "university").slice(0, 160), degree: field(form, "degree").slice(0, 160), language, files }) });
}
