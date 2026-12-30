/**
 * Writes the images of both READMEs from the running app, so they never show an old version.
 * Needs Chrome and ffmpeg: PORT=4310 NO_OPEN=1 npm start, then node scripts/readme-images.mjs
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4310";
const FPS = 15;
const browser = await chromium.launch({ channel: "chrome" });

async function open(lang, path, { width, height, css = "", scale = 2, ready = "[data-semester]" }) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, locale: lang });
  const page = await context.newPage();
  await page.goto(BASE + path);
  await page.locator(ready).first().waitFor();
  if (css) await page.addStyleTag({ content: css });
  await page.waitForTimeout(300);
  return page;
}

/* The story of the app in one loop: the failed exam finds a semester, and the plan adds up. */
async function story(lang) {
  const page = await open(lang, "/plan", {
    width: 1400,
    height: 640,
    scale: 1.15,
    css: `:root{--u:15px} html{font-size:18px} body>header,main>div:first-child,.no-print,[data-testid=picker]{display:none!important} main{padding-top:14px!important}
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
  await drag('[data-testid=retakes] [data-module="QM2-1"]', "2027-1");
  await move([at[0] + 70, at[1] + 60], 0.4);
  await hold(2.8);
  const filter = "split[a][b];[a]palettegen=max_colors=96:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle";
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-framerate", String(FPS), "-i", join(dir, "%04d.png"), "-filter_complex", filter, `docs/${lang}/retake.gif`]);
  rmSync(dir, { recursive: true });
  await page.context().close();
}

/* A page of the app, cut right below the element that ends the picture. */
async function shot(lang, name, route, { last, height = 1400, width = 1280, before, crop, scale = 2 }) {
  const page = await open(lang, route, { width, height, ready: "h1", scale });
  await before?.(page);
  await page.waitForTimeout(300);
  const box = crop && (await page.locator(crop).boundingBox());
  const end = last && (await page.locator(last).boundingBox());
  const clip = box
    ? { x: box.x - 24, y: box.y - 24, width: box.width + 48, height: box.height + 48 }
    : { x: 0, y: 0, width, height: end ? Math.ceil(end.y + end.height + 28) : height };
  await page.screenshot({ path: `docs/${lang}/${name}.png`, clip });
  await page.context().close();
}

const readSample = async (page) => {
  await page.locator('[data-pack="muenster-bwl-2022"] button').click();
  await page.locator("[data-testid=sample]").click();
  await page.locator("[data-testid=review]").waitFor();
};

const UPLOAD = {
  en: { fields: ["Leipzig University", "B.Sc. Psychology"], handbook: "module-handbook.pdf" },
  de: { fields: ["Universität Leipzig", "B.Sc. Psychologie"], handbook: "Modulhandbuch.pdf" },
};
const fillUpload = (lang) => async (page) => {
  await page.locator("[data-testid=add]").click();
  const fields = page.locator("[data-testid=add-degree] input[type=text], [data-testid=add-degree] input:not([type])");
  for (const [i, value] of UPLOAD[lang].fields.entries()) await fields.nth(i).fill(value);
  // Only chosen, never sent.
  await page.locator("[data-kind=handbook] input").setInputFiles({ name: UPLOAD[lang].handbook, mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });
  await page.evaluate(() => document.activeElement?.blur());
};

for (const lang of ["en", "de"]) {
  mkdirSync(`docs/${lang}`, { recursive: true });
  await Promise.all([
    shot(lang, "plan", "/plan", { width: 1440, height: 900 }),
    shot(lang, "upload", "/", { before: fillUpload(lang), crop: "#degree", scale: 1.6 }),
    shot(lang, "transcript", "/", { before: readSample, crop: "#progress", height: 1900, scale: 1.6 }),
    shot(lang, "degree-check", "/check", { last: "section[aria-labelledby=area-METHODEN]", scale: 1.6 }),
    shot(lang, "module", "/module?id=BWL5", { last: "main .panel >> nth=0", scale: 1.6 }),
    shot(lang, "simulation", "/simulation", { height: 720, scale: 1.6 }),
    story(lang),
  ]);
}
await shot("en", "social-preview", "/plan", { width: 1280, height: 640, scale: 1 });
await browser.close();
