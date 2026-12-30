import { describe, expect, it } from "vitest";
import { audit } from "@/lib/domain/audit";
import { createPack } from "@/lib/domain/pack";
import { answerSchema, fromAnswer, withoutPersonalLines } from "@/lib/transcript/ai";
import { agrees, ownModules, planFromTranscript } from "@/lib/transcript/transcript";
import { refuse } from "@/lib/server/guard";
import { tiny } from "./packs";

describe("a transcript that Claude Code reads", () => {
  it("is sent without personal lines", () => {
    const text = `Universität Beispielstadt
Name: Lena Beispiel
Matrikelnummer: 000000
Geboren am 01.01.2000 in Beispielstadt
Musterweg 1, 12345 Beispielstadt
lena@example.org
10-PSY-01 Einführung 10 LP 1,3 bestanden`;
    expect(withoutPersonalLines(text)).toBe("Universität Beispielstadt\n10-PSY-01 Einführung 10 LP 1,3 bestanden");
  });

  it("becomes a plan, with own entries for what the handbook does not know", () => {
    const base = createPack(tiny());
    const answer = answerSchema.parse({
      credits: 25,
      average: null,
      unread: ["???"],
      rows: [
        { module: "a", name: "A", semester: "2030-1", credits: base.module("a").credits, grade: 1, status: "passed" },
        { module: "a", name: "A again", semester: "2030-1", credits: 5, grade: 2, status: "passed" },
        { module: "nope", name: "Swedish", semester: "2030-1", credits: 5, grade: null, status: "passed" },
      ],
    });
    const transcript = fromAnswer(base, answer);
    expect(transcript.rows.map((r) => r.module.id)).toEqual(["a", "own:a-again", "own:swedish"]);
    expect(agrees(transcript.credits)).toBe(base.module("a").credits + 10 === 25);
    expect(agrees(transcript.average)).toBeNull();
    const pack = createPack(tiny(), ownModules(transcript.rows));
    expect(audit(pack, planFromTranscript(pack, transcript.rows, "2030-2")).earned).toBe(base.module("a").credits + 10);
  });
});

describe("the local server", () => {
  const ask = (headers: Record<string, string>) => refuse(new Request("http://localhost:3000/api/jobs", { headers }))?.status ?? 200;

  it("only answers the app itself", () => {
    expect(ask({ host: "localhost:3000", "x-studyplanner": "1" })).toBe(200);
    expect(ask({ host: "localhost:3000", "x-studyplanner": "1", origin: "http://localhost:3000" })).toBe(200);
    expect(ask({ host: "localhost:3000" })).toBe(403);
    expect(ask({ host: "localhost:3000", "x-studyplanner": "1", origin: "https://evil.example" })).toBe(403);
    expect(ask({ host: "evil.example", "x-studyplanner": "1" })).toBe(403);
    expect(ask({ host: "localhost.evil.example", "x-studyplanner": "1" })).toBe(403);
  });
});
