import { describe, expect, it } from "vitest";
import { audit } from "@/lib/domain/audit";
import { createPack } from "@/lib/domain/pack";
import { answerSchema, fromAnswer, withoutName, withoutPersonalLines } from "@/lib/transcript/ai";
import { agrees, ownModules, planFromTranscript } from "@/lib/transcript/transcript";
import { environment, isRecent } from "@/lib/server/claude";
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

  it("loses a name and a number that stand below their label, but no course", () => {
    const text = "Name\nLena Beispiel\nMatrikelnummer:\n1234567\nName\nStatistik I 6 LP 1,3\nGeburtshilfe 5 LP\nStraßenbau 5 LP\nHauptstraße 7";
    expect(withoutPersonalLines(text)).toBe("Statistik I 6 LP 1,3\nGeburtshilfe 5 LP\nStraßenbau 5 LP");
  });

  it("loses the student's name wherever it stands, but no part of a word", () => {
    expect(withoutName("Leistungen von Lena Beispiel\nBeispielhafte Statistik", "Lena Beispiel")).toBe("Leistungen von … …\nBeispielhafte Statistik");
    expect(withoutName("Öko (I)", "Ö (")).toBe("Öko (I)");
    expect(withoutName("abc", " ")).toBe("abc");
  });

  it("counts a failed exam as failed, whatever the answer calls it", () => {
    const base = createPack(tiny());
    const rows = [
      { module: null, name: "Law", semester: "2030-1", credits: 5, grade: 4, status: "passed" as const },
      { module: null, name: "Logic", semester: "2030-1", credits: 5, grade: null, status: "failed" as const },
    ];
    const transcript = fromAnswer(base, { credits: 0, average: null, unread: [], rows });
    expect(transcript.rows.map((r) => r.status)).toEqual(["failed", "failed"]);
    // The retake will have a grade, so the module counts for the average.
    expect(transcript.rows.map((r) => r.module.gradeWeight)).toEqual([undefined, undefined]);
    expect(agrees(transcript.credits)).toBe(true);
  });

  it("gives every row its own id, even if a name looks like a numbered one", () => {
    const rows = ["x 2", "x", "x", "x"].map((name) => ({ module: null, name, semester: "2030-1", credits: 5, grade: null, status: "passed" as const }));
    const ids = fromAnswer(createPack(tiny()), { credits: null, average: null, unread: [], rows }).rows.map((r) => r.module.id);
    expect(new Set(ids).size).toBe(4);
    expect(ids.slice(0, 2)).toEqual(["own:x-2", "own:x"]);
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

describe("Claude Code on this computer", () => {
  it("has to know the restrictions the app relies on", () => {
    expect(["2.1.248", "2.1.274 (Claude Code)", "2.2.0", "3.0.1"].map(isRecent)).toEqual([true, true, true, true]);
    expect(["2.1.247", "2.0.999", "1.9.300", "", "claude"].map(isRecent)).toEqual([false, false, false, false, false]);
  });

  it("keeps the sign-in, but nothing of an outer session", () => {
    const env = { PATH: "/bin", CLAUDECODE: "1", CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_OAUTH_TOKEN: "x", CLAUDE_CODE_USE_BEDROCK: "1", CLAUDE_CODE_GIT_BASH_PATH: "C:\\bash.exe" };
    expect(Object.keys(environment(env))).toEqual(["PATH", "CLAUDE_CODE_OAUTH_TOKEN", "CLAUDE_CODE_USE_BEDROCK", "CLAUDE_CODE_GIT_BASH_PATH"]);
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
