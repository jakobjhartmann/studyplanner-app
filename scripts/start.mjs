/** npm start: builds the app if needed, starts it on this computer only and opens the browser. */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
process.chdir(root);
const port = process.env.PORT ?? "3000";
const url = `http://localhost:${port}`;
const next = [`${root}node_modules/next/dist/bin/next`];

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 18)) {
  console.error(`StudyPlanner needs Node.js 22.18 or newer. This is ${process.versions.node}. Get it from https://nodejs.org`);
  process.exit(1);
}
if (!existsSync(next[0])) {
  console.error("Run npm install first.");
  process.exit(1);
}

// A server that was stopped while it read a transcript leaves its folder behind. The name starts with its process id.
const running = (pid) => {
  try {
    return process.kill(pid, 0);
  } catch (error) {
    return error.code === "EPERM";
  }
};
const jobs = `${tmpdir()}/studyplanner`;
for (const name of existsSync(jobs) ? readdirSync(jobs) : []) {
  const pid = /^(\d+)-[0-9a-f]{8}-/.exec(name)?.[1];
  if (pid && !running(Number(pid))) rmSync(`${jobs}/${name}`, { recursive: true, force: true });
}

const newest = (dir) =>
  Math.max(...readdirSync(dir, { withFileTypes: true, recursive: true }).filter((f) => f.isFile()).map((f) => statSync(`${f.parentPath}/${f.name}`).mtimeMs));
const built = existsSync(".next/BUILD_ID") ? statSync(".next/BUILD_ID").mtimeMs : 0;
if (Math.max(...["app", "components", "lib", "packs", "public"].map(newest)) > built) {
  console.log("Preparing StudyPlanner. This happens once and after every update.");
  const { status, stdout, stderr } = spawnSync(process.execPath, [...next, "build"], { encoding: "utf8" });
  if (status !== 0) {
    console.error(`${stdout}\n${stderr}`);
    process.exit(status ?? 1);
  }
}

const server = spawn(process.execPath, [...next, "start", "--hostname", "127.0.0.1", "--port", port], { stdio: ["ignore", "ignore", "inherit"] });
server.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.kill());

for (let i = 0; i < 60; i += 1) {
  if (await fetch(url).then((r) => r.ok, () => false)) break;
  await new Promise((r) => setTimeout(r, 250));
}
console.log(`StudyPlanner is running: ${url}\nLeave this window open. Stop with Ctrl+C.`);
if (!process.env.NO_OPEN) {
  const [command, ...args] = process.platform === "darwin" ? ["open", url] : process.platform === "win32" ? ["cmd", "/c", "start", "", url] : ["xdg-open", url];
  spawn(command, args, { stdio: "ignore", detached: true }).on("error", () => {});
}
