/**
 * The field's colors. Exposure runs along the heat ramp (basalt, ember, white heat); the mix of
 * failure modes tints it toward ember (confidentiality) or lightning violet (authenticity); the
 * remediated share cools it toward pumice. The ramp is read from the theme's CSS tokens so the
 * field follows light and dark.
 */

export type RGB = [number, number, number];

export interface Palette {
  heat: RGB[];
  ember: RGB;
  lightning: RGB;
  pumice: RGB;
  lichen: RGB;
  magma: RGB;
  bone: RGB;
  bg: RGB;
  ground: RGB;
  ink: RGB;
  ink3: RGB;
  line: RGB;
  dark: boolean;
}

export function parseColor(s: string): RGB {
  const t = s.trim();
  if (t.startsWith("#")) {
    const h = t.length === 4 ? t.replace(/#(.)(.)(.)/, "#$1$1$2$2$3$3") : t;
    return [
      Number.parseInt(h.slice(1, 3), 16) / 255,
      Number.parseInt(h.slice(3, 5), 16) / 255,
      Number.parseInt(h.slice(5, 7), 16) / 255,
    ];
  }
  const m = t.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/);
  if (m) return [Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255];
  return [0.5, 0.5, 0.5];
}

const mixRGB = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** Reads the palette from the document's current theme. */
export function readPalette(el: Element = document.documentElement): Palette {
  const cs = getComputedStyle(el);
  const v = (name: string) => parseColor(cs.getPropertyValue(name));
  const bg = v("--bg");
  const dark = bg[0] + bg[1] + bg[2] < 1.2;
  return {
    heat: [0, 1, 2, 3, 4, 5].map((i) => v(`--heat-${i}`)),
    ember: v("--ember"),
    lightning: v("--lightning"),
    pumice: v("--pumice"),
    lichen: v("--lichen"),
    magma: v("--magma"),
    bone: v("--bone"),
    bg,
    ground: v("--bg-2"),
    ink: v("--ink"),
    ink3: v("--ink-3"),
    line: mixRGB(bg, v("--ink"), dark ? 0.14 : 0.18),
    dark,
  };
}

/** The heat ramp at 0..1. */
export function heatAt(p: Palette, x: number): RGB {
  const t = Math.max(0, Math.min(1, x)) * (p.heat.length - 1);
  const i = Math.min(p.heat.length - 2, Math.floor(t));
  return mixRGB(p.heat[i] as RGB, p.heat[i + 1] as RGB, t - i);
}

/**
 * How hot a node burns: its exposure times how widely the break is being used that month (0..1).
 * A break held in secret leaves exposed columns dark; publication and capacity ignite them.
 */
export function burnOf(exposure: number, exploitation: number): number {
  return Math.max(0, Math.min(1, exposure * (0.18 + 0.82 * exploitation)));
}

/** Where the heat ramp ends: bright ember, never white, so color keeps its hue at the top. */
export const HEAT_TOP = 0.78;

/**
 * A node's color: heat from how hard it burns (`burnOf`), on the ember ramp for secrets and a
 * violet ramp for forgeries (by the share of authenticity in its exposure), cooled toward pumice by
 * the share remediated.
 */
export function nodeColor(p: Palette, burn: number, authShare: number, remediated: number): RGB {
  const k = Math.max(0, Math.min(1, burn));
  const ember = heatAt(p, 0.1 + k * (HEAT_TOP - 0.1));
  const violet = mixRGB(p.heat[1] as RGB, p.lightning, 0.25 + 0.75 * k);
  let c = mixRGB(ember, violet, k > 0.01 ? Math.max(0, Math.min(1, authShare)) : 0);
  if (remediated > 0.01) c = mixRGB(c, p.pumice, Math.min(0.85, remediated * 0.9));
  return c;
}

export const css = (c: RGB) =>
  `rgb(${Math.round(c[0] * 255)} ${Math.round(c[1] * 255)} ${Math.round(c[2] * 255)})`;

/** A fixed palette for server rendering, matching the dark theme's tokens. */
export const DARK: Palette = {
  heat: ["#23272d", "#5a3a2c", "#a8431c", "#f2642a", "#ffb07a", "#fff1de"].map(parseColor),
  ember: parseColor("#f2642a"),
  lightning: parseColor("#9a86f4"),
  pumice: parseColor("#33a8c6"),
  lichen: parseColor("#8cc47e"),
  magma: parseColor("#f0524a"),
  bone: parseColor("#e8e0cc"),
  bg: parseColor("#0a0b0d"),
  ground: parseColor("#0f1114"),
  ink: parseColor("#ece6dc"),
  ink3: parseColor("#847d72"),
  line: parseColor("#2a2c2f"),
  dark: true,
};
