/**
 * Renders the raster icons from web/app/icon.svg: favicon.ico (16, 32 and 48 px frames) for
 * browsers that ask for it, and apple-icon.png (180 px, full bleed: iOS rounds its own corners).
 * Run after changing the icon:
 *
 *   node tools/icons.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const app = join(import.meta.dirname, "..", "web", "app");
// sharp comes with Next; resolve it from the site's dependencies.
const require = createRequire(join(app, "..", "package.json"));
const sharp = require(require.resolve("sharp", { paths: [require.resolve("next")] })) as (
  input: Buffer,
  opts?: { density?: number },
) => { resize(w: number, h: number): { png(): { toBuffer(): Promise<Buffer> } } };

const svg = readFileSync(join(app, "icon.svg"), "utf8");
const png = (source: string, size: number) =>
  sharp(Buffer.from(source), { density: 72 * (size / 32) * 2 })
    .resize(size, size)
    .png()
    .toBuffer();

// An ICO is a directory of images; modern ones hold PNGs as they are.
const sizes = [16, 32, 48];
const frames = await Promise.all(sizes.map((s) => png(svg, s)));
const head = Buffer.alloc(6 + 16 * frames.length);
head.writeUInt16LE(0, 0);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(frames.length, 4);
let offset = head.length;
frames.forEach((f, i) => {
  const at = 6 + 16 * i;
  const s = sizes[i] as number;
  head.writeUInt8(s % 256, at);
  head.writeUInt8(s % 256, at + 1);
  head.writeUInt8(0, at + 2);
  head.writeUInt8(0, at + 3);
  head.writeUInt16LE(1, at + 4);
  head.writeUInt16LE(32, at + 6);
  head.writeUInt32LE(f.length, at + 8);
  head.writeUInt32LE(offset, at + 12);
  offset += f.length;
});
writeFileSync(join(app, "favicon.ico"), Buffer.concat([head, ...frames]));

// Full bleed, with the mark scaled into the middle so the rounded mask does not clip it.
const bleed = svg
  .replace(
    '<rect width="32" height="32" rx="7" fill="#0a0b0d"/>',
    '<rect width="32" height="32" fill="#0a0b0d"/>',
  )
  .replace(
    /<g fill="none"/,
    '<g transform="translate(16 16) scale(0.78) translate(-16 -16)" fill="none"',
  )
  .replace(/<circle cx="16" cy="16" r="2.6"/, '<circle cx="16" cy="16" r="2.03"');
if (bleed === svg) throw new Error("icon.svg changed shape; update tools/icons.ts");
writeFileSync(join(app, "apple-icon.png"), await png(bleed, 180));
console.log(`wrote favicon.ico (${sizes.join(", ")} px) and apple-icon.png (180 px)`);
