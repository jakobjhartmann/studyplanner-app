/** Starts the Claude Code that is installed on this computer, with as few rights as the task needs. */
import { spawn } from "node:child_process";

const COMMAND = process.env.CLAUDE_PATH ?? "claude";
// On Windows npm installs a .cmd file, which only a shell can start. All arguments are constants.
const shell = process.platform === "win32";

let installed: Promise<boolean> | undefined;

export function hasClaude(): Promise<boolean> {
  installed ??= new Promise<boolean>((resolve) => {
    const child = spawn(/* turbopackIgnore: true */ COMMAND, ["--version"], { stdio: "ignore", shell });
    child.on("error", () => resolve(false));
    child.on("close", (code) => resolve(code === 0));
  }).then((found) => {
    if (!found) installed = undefined;
    return found;
  });
  return installed;
}

export type Step = { tool: string; file?: string; pages?: string };

/**
 * The documents come from outside, so whatever is written in them must not be able to do anything: no
 * commands, no internet, no other folder, none of the student's settings or connected services.
 */
const ARGS = [
  "--print",
  "--restricted",
  "--strict-mcp-config",
  "--no-session-persistence",
  "--tools",
  "Read,Write,Edit",
  "--permission-mode",
  "acceptEdits",
  "--output-format",
  "stream-json",
  "--verbose",
];

export function runClaude({ cwd, prompt, signal, onStep }: { cwd: string; prompt: string; signal: AbortSignal; onStep: (step: Step) => void }): Promise<string> {
  return new Promise((resolve, reject) => {
    // Without the variables of an outer Claude Code session, in case the app was started from one.
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^CLAUDE_?CODE|^CLAUDECODE$/.test(key)));
    const child = spawn(/* turbopackIgnore: true */ COMMAND, ARGS, { cwd, env: env as NodeJS.ProcessEnv, shell, signal, stdio: ["pipe", "pipe", "pipe"] });
    let rest = "";
    let complaint = "";
    let answer: { text: string; failed: boolean } | undefined;
    child.stdout.on("data", (chunk: Buffer) => {
      const lines = (rest + chunk.toString("utf8")).split("\n");
      rest = lines.pop()!;
      for (const line of lines) {
        try {
          const event = JSON.parse(line);
          if (event.type === "result") answer = { text: String(event.result ?? ""), failed: event.is_error === true };
          for (const block of event.type === "assistant" ? event.message.content : []) {
            if (block.type === "tool_use") onStep({ tool: block.name, file: block.input?.file_path?.split(/[\\/]/).at(-1), pages: block.input?.pages });
          }
        } catch {
          // Not every line is an event.
        }
      }
    });
    child.stderr.on("data", (chunk: Buffer) => (complaint = (complaint + chunk.toString("utf8")).slice(-2000)));
    child.on("error", reject);
    child.on("close", () => (answer && !answer.failed ? resolve(answer.text) : reject(new Error(answer?.text || complaint || "Claude Code stopped without an answer"))));
    child.stdin.end(prompt);
  });
}
