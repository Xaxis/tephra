/**
 * Finds anything that runs past the right edge of the page. The body clips sideways overflow, so a
 * column pushed wider than the screen by an unbreakable run (a citation group, a long token in a
 * quote, a grid track sized to its widest child) cuts content off silently instead of scrolling.
 * Run it under ~/.claude/claude-core/bin/heavy; exits 1 when anything overflows.
 *
 *   node tools/overflow.ts [BASE] [--sizes 1440x900,390x844] [PATH ...]
 *
 * BASE defaults to the dev server (http://localhost:4731). With no paths, every page in BASE's
 * sitemap is checked, and the field's detail panel for every node in it. Two kinds of finding: an element past the page edge (named with its parent),
 * and a box that clips or scrolls (a card, a sidebar) holding content wider than itself. Code and
 * formulas, `.table-wrap` and the field's own layers are meant to scroll or clip sideways and are
 * left out, as is text cut with an ellipsis.
 */
import { chromium } from "playwright-core";
import { CHROMIUM_ARGS } from "./lib/chromium.ts";

const args = process.argv.slice(2);
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args.splice(i, 2)[1] : undefined;
};
const sizes = (opt("sizes") ?? "1440x900,390x844").split(",").map((s) => s.split("x").map(Number));
const base = (args[0]?.startsWith("http") ? args.shift() : undefined) ?? "http://localhost:4731";
let paths = args;
if (!paths.length) {
  const xml = await (await fetch(`${base}/sitemap.xml`)).text();
  paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1] as string).pathname);
  // Node panels are URL state, not pages: open the field's panel for every node in the atlas.
  const nodes = paths.flatMap((p) => p.match(/^\/atlas\/([^/]+)$/)?.[1] ?? []);
  paths.push(...nodes.map((id) => `/field/crqc?node=${id}`));
}

const browser = await chromium.launch({ headless: true, args: CHROMIUM_ARGS });
let found = 0;
for (const [w, h] of sizes) {
  const page = await browser.newPage({
    viewport: { width: w ?? 1440, height: h ?? 900 },
    reducedMotion: "reduce",
  });
  for (const path of paths) {
    const res = await page.goto(`${base}${path}`, { waitUntil: "networkidle" }).catch(() => null);
    if (res?.status() !== 200) {
      console.log(`${w} ${path}: status ${res?.status() ?? "none"}`);
      found++;
      continue;
    }
    await page.waitForTimeout(500);
    const wide = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const past = (el: Element | null) => !!el && el.getBoundingClientRect().right > vw + 1;
      const name = (el: Element | null) =>
        el ? `${el.tagName.toLowerCase()}${[...el.classList].map((c) => `.${c}`).join("")}` : "";
      // Boxes meant to scroll sideways: code and formulas, wide tables.
      const sideways = (el: Element) =>
        getComputedStyle(el).whiteSpace.startsWith("pre") || el.matches(".table-wrap, .field *");
      const out: string[] = [];
      for (const el of document.querySelectorAll<HTMLElement>("body *")) {
        const cs = getComputedStyle(el);
        // Cut off inside a box that clips or scrolls (a card, a sidebar) but is not meant to.
        if (
          cs.overflowX !== "visible" &&
          cs.textOverflow !== "ellipsis" &&
          el.clientWidth > 1 && // .sr-only: clipped to a pixel on purpose
          !sideways(el) &&
          el.scrollWidth > el.clientWidth + 1
        ) {
          out.push(`${name(el)} holds ${el.scrollWidth}px of content in ${el.clientWidth}px`);
          continue;
        }
        // Past the page edge, where no box between it and the body clips it.
        if (!el.getBoundingClientRect().width || !past(el) || past(el.parentElement)) continue;
        let held = false;
        for (let a = el.parentElement; a && a !== document.body; a = a.parentElement)
          if (getComputedStyle(a).overflowX !== "visible") held = true;
        if (held) continue;
        const r = Math.round(el.getBoundingClientRect().right);
        out.push(`${name(el)} in ${name(el.parentElement)} ends at ${r}px of ${vw}`);
      }
      return out;
    });
    for (const line of wide.slice(0, 4)) console.log(`${w} ${path}: ${line}`);
    found += wide.length;
  }
  await page.close();
}
await browser.close();
console.log(
  found
    ? `overflow: ${found} element(s) past the edge`
    : `overflow ok: ${paths.length} pages at ${sizes.length} sizes`,
);
process.exit(found ? 1 : 0);
