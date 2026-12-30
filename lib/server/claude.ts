/** Starts the Claude Code that is installed on this computer, with as few rights as the task needs. */
import { spawn, type ChildProcess } from "node:child_process";

const COMMAND = process.env.CLAUDE_PATH ?? "claude";
// On Windows npm installs a .cmd file, which only a shell can start. All arguments are constants.
const shell = process.platform === "win32";

/** "old": installed, but without the restrictions that ARGS asks for. */
export type Claude = "ready" | "old" | "missing";
/** The first version with --restricted. */
const NEEDED = [2, 1, 248];

export function isRecent(version: string): boolean {
  const parts = /(\d+)\.(\d+)\.(\d+)/.exec(version)?.slice(1).map(Number) ?? [0, 0, 0];
  const at = parts.findIndex((n, i) => n !== NEEDED[i]);
  return at === -1 || parts[at] > NEEDED[at];
}

let found: Promise<Claude> | undefined;

export function findClaude(): Promise<Claude> {
  found ??= new Promise<Claude>((resolve) => {
    let version = "";
    const child = spawn(/* turbopackIgnore: true */ COMMAND, ["--version"], { stdio: ["ignore", "pipe", "ignore"], shell });
    child.stdout.on("data", (chunk: Buffer) => (version += chunk.toString("utf8")));
    child.on("error", () => resolve("missing"));
    child.on("close", (code) => resolve(code !== 0 ? "missing" : isRecent(version) ? "ready" : "old"));
  }).then((claude) => {
    // It may be installed or updated while the app is running.
    if (claude !== "ready") found = undefined;
    return claude;
  });
  return found;
}

/** Drops what an outer Claude Code session leaves behind, and keeps how the student signs in. */
export const environment = (env: Record<string, string | undefined>) =>
  Object.fromEntries(
    Object.entries(env).filter(([key]) => !/^CLAUDE_?CODE/.test(key) || /_(OAUTH_TOKEN|USE_BEDROCK|USE_VERTEX|USE_FOUNDRY|SKIP_\w+_AUTH|GIT_BASH_PATH)$/.test(key)),
  );

/** On Windows the shell in between would die alone and leave Claude Code running. */
function stop(child: ChildProcess) {
  if (shell && child.pid) spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  else child.kill();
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
    if (signal.aborted) return reject(new Error("cancelled"));
    const child = spawn(/* turbopackIgnore: true */ COMMAND, ARGS, { cwd, env: environment(process.env) as NodeJS.ProcessEnv, shell, stdio: ["pipe", "pipe", "pipe"] });
    const cancel = () => stop(child);
    signal.addEventListener("abort", cancel, { once: true });
    // Writing to a process that has just ended must not take the server down.
    child.stdin.on("error", () => {});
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
    // Only now is it safe to delete the folder it worked in.
    child.on("close", () => signal.removeEventListener("abort", cancel));
    child.on("close", () => (answer && !answer.failed ? resolve(answer.text) : reject(new Error(answer?.text || complaint || "Claude Code stopped without an answer"))));
    child.stdin.end(prompt);
  });
}
