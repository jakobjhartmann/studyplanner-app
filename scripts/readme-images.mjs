/**
 * Writes the images of the README from the running app, so they never show an old version.
 * Needs Chrome and ffmpeg: npm run build && npm start -- -l 4310, then node scripts/readme-images.mjs
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4310";
const FPS = 15;
const browser = await chromium.launch({ channel: "chrome" });

async function open(path, { width, height, css = "", scale = 2, ready = "[data-semester]" }) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, locale: "en" });
  const page = await context.newPage();
  await page.goto(BASE + path);
  await page.locator(ready).first().waitFor();
  if (css) await page.addStyleTag({ content: css });
  await page.waitForTimeout(300);
  return page;
}

/* Banner and social preview: the board of the app without words. [credits, tone, status] */
const P = "passed";
const COLUMNS = [
  [[12, 0, P], [9, 1, P], [6, 2, P], [3, 3, P]],
  [[6, 0, P], [6, 0, P], [6, 1, P], [6, 3, P], [6, 3, P]],
  [[6, 0], [6, 0], [6, 1], [6, 2], [6, 4], [6, 2]],
  [[6, 0], [6, 0], [6, 0], [6, 0]],
  [[6, 0], [6, 4], [6, 4], [6, 4], [6, 4]],
  [[12, 5], [6, 4], [6, 4], [6, 4]],
];
const column = (blocks) => {
  const load = blocks.reduce((n, [credits]) => n + credits, 0);
  const over = load > 30 ? `<i class="overload" style="position:absolute;inset-inline:0;bottom:calc(30*var(--u));height:calc(${load - 30}*var(--u) - 3px)"></i>` : "";
  return `<div class="col">${blocks.map(([h, tone, status]) => `<i class="module" data-tone="${tone}" data-status="${status ?? "planned"}" style="--credits:${h}"></i>`).join("")}${over}</div>`;
};
const mark = (n) => `<span class="mark ${n === 30 ? "norm" : ""}" style="bottom:calc(${n}*var(--u))"><b>${n}</b></span>`;

async function banner(path, width, height, unit, size) {
  const page = await open("/", { width, height });
  await page.evaluate(
    ([html, css]) => {
      document.body.innerHTML = html;
      const style = document.createElement("style");
      style.textContent = css;
      document.head.append(style);
    },
    [
      `<main class="b"><div><h1>StudyPlanner</h1><p>Does your degree still add up?</p></div><div class="g">${[0, 6, 12, 18, 24, 30].map(mark).join("")}${COLUMNS.map(column).join("")}</div></main>`,
      `.b{--u:${unit}px;display:grid;grid-template-columns:auto 1fr;gap:${size * 0.95}px;align-items:end;width:${width}px;height:${height}px;padding:0 ${size * 0.7}px ${size * 0.55}px;box-sizing:border-box}
       .b h1{font-size:${size}px;line-height:1;font-weight:700;letter-spacing:-.035em;margin:0}
       .b p{font-size:${size * 0.36}px;line-height:1;margin:${size * 0.24}px 0 0;color:var(--color-muted)}
       .g{position:relative;isolation:isolate;display:flex;gap:8px;align-items:end}
       .col{position:relative;flex:1;display:flex;flex-direction:column-reverse;gap:3px;border-bottom:2px solid var(--color-ink)}
       .col .module{padding:0;min-height:0}
       .mark{position:absolute;left:-10px;right:0;border-top:1px solid rgb(20 33 61 / .14);z-index:-1}
       .mark.norm{border-top:3px dashed var(--color-ink);z-index:1}
       .mark b{position:absolute;right:100%;margin-right:8px;transform:translateY(-50%);font-size:${size * 0.19}px;font-weight:500;color:var(--color-muted)}
       .mark.norm b{font-weight:700;color:var(--color-ink)}`,
    ],
  );
  await page.waitForTimeout(100);
  await page.screenshot({ path });
  await page.context().close();
}

/* The story of the app in one loop: a retake makes the winter too full, one move fixes it. */
async function story(path) {
  const page = await open("/", {
    width: 1400,
    height: 690,
    scale: 1.15,
    css: `:root{--u:15px} html{font-size:18px} body>header,main>div:first-child,main>section,footer,.no-print{display:none!important} main{padding-top:14px!important}
      #cursor{position:fixed;left:0;top:0;z-index:99;pointer-events:none;filter:drop-shadow(0 2px 3px #0006)}`,
  });
  await page.evaluate(() => {
    document.body.insertAdjacentHTML("beforeend", '<svg id="cursor" width="28" height="35" viewBox="0 0 16 20"><path d="M1 1v15l4-3.6 2.6 6.1 2.700-1.200-2.500-5.800h5.700z" fill="#14213d" stroke="#fff" stroke-width="1.300" stroke-linejoin="round"/></svg>');
  });
  const dir = mkdtempSync(join(tmpdir(), "readme-"));
  let frame = 0;
  let at = [1000, 600];
  const shoot = async (repeat = 1) => {
    const image = await page.screenshot();
    for (let i = 0; i < repeat; i += 1) writeFileSync(join(dir, `${String(frame++).padStart(4, "0")}.png`), image);
  };
  const move = async (to, seconds) => {
    const from = at;
    const steps = Math.round(seconds * FPS);
    for (let i = 1; i <= steps; i += 1) {
      const p = i / steps;
      const e = p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2;
      at = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e];
      await page.mouse.move(...at);
      await page.evaluate(([x, y]) => (document.getElementById("cursor").style.transform = `translate(${x}px,${y}px)`), at);
      await shoot();
    }
  };
  const hold = (seconds) => shoot(Math.round(seconds * FPS));
  const spot = async (selector, x = 0.5, y = 0.5) => {
    const box = await page.locator(selector).first().boundingBox();
    return [box.x + box.width * x, box.y + box.height * y];
  };
  const drag = async (from, semester) => {
    await move(await spot(from, 0.45, 0.6), 0.7);
    await page.mouse.down();
    await move(await spot(`[data-semester="${semester}"]`), 1.1);
    await page.mouse.up();
    await page.waitForTimeout(350);
  };
  await move(at, 1 / FPS);
  await hold(1.4);
  await drag('[data-testid=retakes] [data-module="QM2-1"]', "2026-2");
  await hold(2.2);
  await drag('[data-entry="TRB8"]', "2027-1");
  await move([at[0] + 60, at[1] + 90], 0.4);
  await hold(2.6);
  const filter = "split[a][b];[a]palettegen=max_colors=96:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle";
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-framerate", String(FPS), "-i", join(dir, "%04d.png"), "-filter_complex", filter, path]);
  rmSync(dir, { recursive: true });
  await page.context().close();
}

/* A page of the app without its header, cut right below a finished section. */
async function shot(path, route, last) {
  const page = await open(route, { width: 1280, height: 1400, ready: "h1", scale: 1.6, css: "html{font-size:18px} header{display:none!important}" });
  const box = await page.locator(last).boundingBox();
  await page.screenshot({ path, clip: { x: 0, y: 0, width: 1280, height: Math.ceil(box.y + box.height + 28) } });
  await page.context().close();
}

await Promise.all([
  shot("docs/degree-check.png", "/check", "section[aria-labelledby=area-METHODEN]"),
  shot("docs/exam-statistics.png", "/module?id=QM2-1", "main .panel >> nth=0"),
  banner("docs/banner.png", 1280, 440, 10.4, 88),
  banner("docs/social-preview.png", 1280, 640, 15, 88),
  story("docs/story.gif"),
]);
await browser.close();
