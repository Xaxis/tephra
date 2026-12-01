/**
 * Randomness and quantities for the models. Everything is seeded, so a page shows the same bands
 * every time it is built and a reader can reproduce any number from the data and the seed.
 */
import type { Assumption, Quantity } from "./schema.ts";

/** mulberry32: small, fast, good enough for Monte Carlo over a few thousand draws. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A draw from the triangular distribution on [low, high] with the given mode. */
export function triangular(u: number, low: number, mode: number, high: number): number {
  if (!(high > low)) return mode;
  const m = Math.min(Math.max(mode, low), high);
  const c = (m - low) / (high - low);
  return u < c
    ? low + Math.sqrt(u * (high - low) * (m - low))
    : high - Math.sqrt((1 - u) * (high - low) * (high - m));
}

/** Standard normal from two uniforms (Box-Muller). */
export function normal(u1: number, u2: number): number {
  return Math.sqrt(-2 * Math.log(Math.max(u1, 1e-12))) * Math.cos(2 * Math.PI * u2);
}

/**
 * Resolves quantities to numbers. In the base run every quantity is its central value; in a Monte
 * Carlo sample each distinct quantity (and each global assumption) is drawn once from its
 * triangular range, so every use of one assumption in a sample agrees.
 */
export class Values {
  private readonly cache = new WeakMap<object, number>();
  private readonly global = new Map<string, number>();
  private readonly assumptions: Map<string, Assumption>;
  private readonly random: (() => number) | null;
  private readonly overrides: Readonly<Record<string, number>>;
  constructor(
    assumptions: Map<string, Assumption>,
    random: (() => number) | null,
    overrides: Readonly<Record<string, number>> = {},
  ) {
    this.assumptions = assumptions;
    this.random = random;
    this.overrides = overrides;
  }

  /** The value of a named global assumption. */
  a(id: string): number {
    const hit = this.global.get(id);
    if (hit !== undefined) return hit;
    const a = this.assumptions.get(id);
    if (!a) throw new Error(`unknown assumption ${id}`);
    let v: number;
    const o = this.overrides[id];
    if (o !== undefined) {
      // A reader's slider moves the central value; the spread keeps its shape around it.
      if (this.random) {
        const span = a.high - a.low;
        const below = span > 0 ? (a.value - a.low) / span : 0.5;
        v = triangular(this.random(), o - below * span, o, o + (1 - below) * span);
      } else v = o;
    } else v = this.random ? triangular(this.random(), a.low, a.value, a.high) : a.value;
    this.global.set(id, v);
    return v;
  }

  /** The value of an inline or referenced quantity. */
  q(x: Quantity): number {
    if (x.kind === "ref") {
      const v = this.a(x.ref) * x.scale;
      return x.complement ? 1 - v : v;
    }
    const hit = this.cache.get(x);
    if (hit !== undefined) return hit;
    let v = x.value;
    if (this.random && x.low !== undefined && x.high !== undefined) {
      v = triangular(this.random(), x.low, x.value, x.high);
    }
    this.cache.set(x, v);
    return v;
  }
}

/** The central value of a quantity, for display. */
export function central(x: Quantity, assumptions: Map<string, Assumption>): number {
  if (x.kind === "ref") {
    const a = assumptions.get(x.ref);
    if (!a) throw new Error(`unknown assumption ${x.ref}`);
    const v = a.value * x.scale;
    return x.complement ? 1 - v : v;
  }
  return x.value;
}

/** Percentile of a sorted array (linear interpolation). */
export function percentile(sorted: ArrayLike<number>, p: number): number {
  const n = sorted.length;
  if (n === 0) return Number.NaN;
  const i = (n - 1) * p;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  const a = sorted[lo] as number;
  const b = sorted[hi] as number;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return lo === hi ? a : i - lo < 0.5 ? a : b;
  return a + (b - a) * (i - lo);
}
