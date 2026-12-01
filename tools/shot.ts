/**
 * Screenshots of pages, for looking at a change. Chromium runs on SwiftShader (tools/lib/chromium.ts),
 * so run it under ~/.claude/claude-core/bin/heavy.
 *
 *   node tools/shot.ts URL OUT.png [--wait 6] [--size 1440x900] [--full] [--motion] [--theme light|dark]
 *
 * Pages are shot with reduced motion unless --motion is given: the 3D field then draws one frame per
 * change and marks its canvas data-idle="1" when settled, which the shot waits for. Pages without a
 * field are shot after --wait seconds. Prints the canvas state and any console errors.
 */
import { chromium } from "playwright-core";
import { CHROMIUM_ARGS } from "./lib/chromium.ts";

const [url, out] = process.argv.slice(2);
if (!url || !out) {
  console.error(
    "usage: node tools/shot.ts URL OUT.png [--wait S] [--size WxH] [--full] [--motion] [--theme T]",
  );
  process.exit(2);
}
const opt = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const [w, h] = (opt("size") ?? "1440x900").split("x").map(Number);
const wait = Number(opt("wait") ?? 6);
const theme = opt("theme");
const motion = process.argv.includes("--motion");

const browser = await chromium.launch({ headless: true, args: CHROMIUM_ARGS });
const page = await browser.newPage({
  viewport: { width: w ?? 1440, height: h ?? 900 },
  reducedMotion: motion ? "no-preference" : "reduce",
  colorScheme: theme === "light" ? "light" : "dark",
});
const errors: string[] = [];
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(url, { waitUntil: "load", timeout: 240_000 });
await page.waitForTimeout(wait * 1000);
const hasCanvas = await page.evaluate(
  () => !!document.querySelector("canvas.field-canvas:not([hidden])"),
);
if (hasCanvas && !motion) {
  await page
    .waitForFunction(
      () => document.querySelector("canvas.field-canvas")?.getAttribute("data-idle") === "1",
      null,
      {
        timeout: 120_000,
      },
    )
    .catch(() => console.error("the field never settled"));
  await page.waitForTimeout(500);
}
const field = await page.evaluate(() => {
  const host = document.querySelector(".field") as HTMLElement | null;
  const c = document.querySelector("canvas.field-canvas") as HTMLCanvasElement | null;
  return host ? { live: host.dataset.live, idle: c?.dataset.idle } : null;
});
await page.screenshot({ path: out, fullPage: process.argv.includes("--full"), timeout: 120_000 });
console.log(JSON.stringify({ url, out, field, errors }));
await browser.close();
