/**
 * Renders the site's share card, web/app/opengraph-image.png (1200 x 630), from the home page's
 * hero: the headline over the field as the hero holds it with reduced motion. Run against a running
 * site after changing the hero:
 *
 *   ~/.claude/claude-core/bin/heavy node tools/og.ts [http://localhost:4731]
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { CHROMIUM_ARGS } from "./lib/chromium.ts";

const url = process.argv[2] ?? "http://localhost:4731";
const app = join(import.meta.dirname, "..", "web", "app");
const HEADER = 56;

const browser = await chromium.launch({ headless: true, args: CHROMIUM_ARGS });
const page = await browser.newPage({
  // The hero fills the viewport under the header, so this makes it exactly the card's 630.
  viewport: { width: 1200, height: 630 + HEADER },
  reducedMotion: "reduce",
  colorScheme: "dark",
});
await page.goto(`${url}/`, { waitUntil: "load", timeout: 240_000 });
// The card shows the field, the eyebrow and the headline alone.
await page.addStyleTag({
  content: `.site-header, .hero .lede, .hero-actions, .hero-caption, nextjs-portal,
    .field-labels { display: none !important; }
    .hero { min-height: 630px !important; height: 630px; }`,
});
await page.waitForFunction(
  () => document.querySelector("canvas.field-canvas")?.getAttribute("data-idle") === "1",
  null,
  { timeout: 180_000 },
);
await page.waitForTimeout(800);
const box = await page.locator(".hero").boundingBox();
if (!box) throw new Error("no hero on the page");
const shot = await page.screenshot({
  clip: { x: 0, y: box.y, width: 1200, height: 630 },
  timeout: 120_000,
});
writeFileSync(join(app, "opengraph-image.png"), shot);
const title = (await page.locator(".hero h1").textContent())?.trim() ?? "Tephra";
writeFileSync(
  join(app, "opengraph-image.alt.txt"),
  `${title}: a field of columns, one per system, rising as a broken primitive's failure spreads.\n`,
);
await browser.close();
console.log("og ok: web/app/opengraph-image.png");
