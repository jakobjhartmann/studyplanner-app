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

/* Banner and social preview: semesters as columns, one of them too full. */
const T = ["#1d5fbf", "#8f2a6b", "#e0a526", "#4f9d3c", "#ab8bea", "#ffffff"];
const COLUMNS = [
  [[12, 0], [9, 1], [6, 2], [3, 3]],
  [[6, 0], [6, 0], [6, 1], [6, 3], [6, 3]],
  [[6, 0], [6, 0], [6, 1], [6, 2], [6, 4], [6, 2, "over"]],
  [[6, 0], [6, 0], [6, 0], [6, 0]],
  [[6, 0], [6, 4], [6, 4], [6, 4], [6, 4]],
  [[12, 5], [6, 4], [6, 4], [6, 4]],
];
const column = (blocks, i) =>
  `<div class="col">${blocks.map(([h, tone, over]) => `<i class="${over ? "over" : ""}" style="height:calc(${h} * var(--u) - 5px);--c:${T[tone]};${i > 1 && !over ? "opacity:.45" : ""}"></i>`).join("")}</div>`;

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
      `<main class="b"><div class="t"><h1>StudyPlanner</h1><p>Does your degree still add up?</p></div><div class="g">${COLUMNS.map(column).join("")}<hr></div></main>`,
      `body{margin:0;background:#14213d}
       .b{--u:${unit}px;display:grid;grid-template-columns:1fr 1.06fr;gap:${size * 0.5}px;align-items:end;width:${width}px;height:${height}px;padding:0 ${size * 0.75}px;box-sizing:border-box;color:#fff;overflow:hidden}
       .t{align-self:center}
       h1{font-size:${size}px;line-height:1;font-weight:700;letter-spacing:-.035em;margin:0}
       p{font-size:${size * 0.4}px;line-height:1.3;margin:${size * 0.28}px 0 0;color:#c6d0e0}
       .g{position:relative;display:flex;gap:9px;align-items:end}
       .col{flex:1;display:flex;flex-direction:column-reverse;gap:5px}
       .col i{display:block;border-radius:6px;background:var(--c)}
       .col i.over{background:repeating-linear-gradient(-45deg,#ff6b5b 0 7px,#ff6b5b88 7px 14px)}
       .g hr{position:absolute;left:-14px;right:-14px;bottom:calc(30 * var(--u) + 1px);margin:0;border:0;border-top:3px dashed #fff}`,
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
    height: 650,
    scale: 1.15,
    css: `html{font-size:18.5px} body>header,main>div:first-child,main>section,footer{display:none!important} main{padding-top:14px!important}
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

/* The same app with another degree. */
async function otherDegree(path) {
  const page = await open("/programs", { width: 1400, height: 760, scale: 1.4, ready: "[data-pack]" });
  await page.locator('[data-pack="heidelberg-informatik-2015"]').getByRole("button").click();
  await page.locator('header a[title]', { hasText: "Heidelberg" }).waitFor();
  await page.locator("select[name=start]").selectOption({ index: 3 });
  await page.locator("form button[type=submit]").click();
  await page.waitForURL("**/plan");
  await page.addStyleTag({ content: "html{font-size:18px} header .truncate{max-width:none!important}" });
  await page.waitForTimeout(300);
  await page.screenshot({ path });
  await page.context().close();
}

await Promise.all([otherDegree("docs/heidelberg.png"), banner("docs/banner.png", 1280, 440, 12.2, 92), banner("docs/social-preview.png", 1280, 640, 17, 92), story("docs/story.gif")]);
await browser.close();
