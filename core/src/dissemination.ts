/**
 * The dissemination model: how knowledge of a break moves through actors after someone finds it.
 *
 * Actors are nodes; channels are directed edges that say "once `from` knows, with probability p,
 * `to` learns after a random delay". Channels from one actor that share a `group` are a single
 * choice (an agency either discloses or retains). Some actors know from day 0 in every run (the
 * world at large), which is how independent rediscovery enters. A run is a small discrete-event
 * simulation to a ten-year horizon; many runs give the distributions the site shows.
 */
import { normal, percentile, rng, Values } from "./sample.ts";
import type { Actor, Assumption, Channel, Delay, Path } from "./schema.ts";

export const HORIZON_DAYS = 3652;

export type Branch = "coordinated" | "open" | "held" | "leaked" | "detected" | "secret";

export const BRANCH_LABELS: Record<Branch, string> = {
  coordinated: "Coordinated disclosure",
  open: "Open publication",
  held: "Held, then disclosed",
  leaked: "Leaked",
  detected: "Detected in the wild",
  secret: "Still secret after 10 years",
};

export interface Hop {
  day: number;
  channel: string;
  from: string;
  to: string;
}

export interface DisseminationRun {
  /** Day the break became public (Infinity if never within the horizon). */
  publicDay: number;
  /** Day a fix or mitigation was first released. */
  fixDay: number;
  /** Day a hostile actor first knew (the discoverer counts if it is hostile). */
  adversaryDay: number;
  /** How it became public. */
  branch: Branch;
  /** Whether a hostile actor knew before the public did. */
  adversaryFirst: boolean;
  /** Whether a hostile actor rediscovered it independently before it was public. */
  rediscovered: boolean;
  /** Every hop in the order it happened, for the animation. */
  hops: Hop[];
}

export interface DisseminationInput {
  actors: Actor[];
  channels: Channel[];
  assumptions: Assumption[];
  path: Path;
  overrides?: Record<string, number>;
}

interface Event {
  day: number;
  channel: Channel;
}

/** A tiny binary heap keyed on day. */
class Queue {
  private readonly h: Event[] = [];
  get size() {
    return this.h.length;
  }
  push(e: Event) {
    const h = this.h;
    h.push(e);
    let i = h.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if ((h[p] as Event).day <= e.day) break;
      h[i] = h[p] as Event;
      i = p;
    }
    h[i] = e;
  }
  pop(): Event | undefined {
    const h = this.h;
    if (h.length === 0) return undefined;
    const top = h[0];
    const last = h.pop() as Event;
    const n = h.length;
    if (n > 0) {
      // Sift `last` down from the root.
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        let md = last.day;
        if (l < n && (h[l] as Event).day < md) {
          m = l;
          md = (h[l] as Event).day;
        }
        if (r < n && (h[r] as Event).day < md) m = r;
        if (m === i) break;
        h[i] = h[m] as Event;
        i = m;
      }
      h[i] = last;
    }
    return top;
  }
}

function sampleDelay(d: Delay, v: Values, random: () => number): number {
  switch (d.dist) {
    case "fixed":
      return v.q(d.days);
    case "exponential": {
      const perYear = v.q(d.perYear);
      if (perYear <= 0) return Number.POSITIVE_INFINITY;
      return (-Math.log(Math.max(random(), 1e-12)) / perYear) * 365.25;
    }
    case "lognormal": {
      const median = Math.max(v.q(d.medianDays), 0.01);
      const p90 = Math.max(v.q(d.p90Days), median * 1.0001);
      const sigma = Math.log(p90 / median) / 1.2815515655446004;
      return median * Math.exp(sigma * normal(random(), random()));
    }
  }
}

function classify(channel: Channel, retained: boolean): Branch {
  switch (channel.kind) {
    case "leak":
      return "leaked";
    case "detect":
    case "exploit":
      return "detected";
    case "publish":
      return retained ? "held" : "open";
    default:
      return retained ? "held" : "coordinated";
  }
}

/**
 * One run. `random` drives the run's own choices and delays; `v` resolves the parameters (base
 * values, or one Monte Carlo draw of them).
 */
export function simulateOnce(
  input: DisseminationInput,
  v: Values,
  random: () => number,
): DisseminationRun {
  const actors = new Map(input.actors.map((a) => [a.id, a]));
  const out = new Map<string, Channel[]>();
  for (const c of input.channels) {
    const list = out.get(c.from);
    if (list) list.push(c);
    else out.set(c.from, [c]);
  }
  const known = new Map<string, number>();
  const q = new Queue();
  const hops: Hop[] = [];
  let publicDay = Number.POSITIVE_INFINITY;
  let fixDay = Number.POSITIVE_INFINITY;
  let adversaryDay = Number.POSITIVE_INFINITY;
  let branch: Branch = "secret";
  let rediscovered = false;
  let retained = false;

  const learn = (actorId: string, day: number) => {
    known.set(actorId, day);
    const actor = actors.get(actorId);
    if (actor?.hostile && day < adversaryDay) adversaryDay = day;
    if (actor?.isFix && day < fixDay) fixDay = day;
    const channels = out.get(actorId) ?? [];
    const groups = new Map<string, Channel[]>();
    for (const c of channels) {
      if (c.group) {
        const g = groups.get(c.group);
        if (g) g.push(c);
        else groups.set(c.group, [c]);
      } else if (random() < v.q(c.p)) {
        q.push({ day: day + sampleDelay(c.delay, v, random), channel: c });
      }
    }
    for (const g of groups.values()) {
      // A choice: each option's p is its weight; weights below 1 in total leave "none" possible.
      const weights = g.map((c) => Math.max(0, v.q(c.p)));
      const total = weights.reduce((s, w) => s + w, 0);
      let u = random() * Math.max(1, total);
      for (let i = 0; i < g.length; i++) {
        u -= weights[i] as number;
        if (u < 0) {
          const c = g[i] as Channel;
          q.push({ day: day + sampleDelay(c.delay, v, random), channel: c });
          break;
        }
      }
    }
  };

  for (const a of input.actors) if (a.seed) learn(a.id, 0);
  learn(input.path.start, 0);

  while (q.size > 0) {
    const e = q.pop() as Event;
    if (e.day > HORIZON_DAYS) break;
    const c = e.channel;
    if (c.onlyIfSecret && e.day >= publicDay) continue;
    // Seed actors (the world) only matter through what they cause.
    if (known.has(c.to)) continue;
    if (c.kind === "retain") retained = true;
    const target = actors.get(c.to);
    if (target?.hostile && e.day < publicDay && c.kind === "rediscover") rediscovered = true;
    if (target?.isPublic && e.day < publicDay) {
      publicDay = e.day;
      branch = classify(c, retained);
    }
    hops.push({ day: e.day, channel: c.id, from: c.from, to: c.to });
    learn(c.to, e.day);
  }

  return {
    publicDay,
    fixDay,
    adversaryDay,
    branch,
    adversaryFirst: adversaryDay < publicDay,
    rediscovered,
    hops,
  };
}

export interface DisseminationSummary {
  runs: number;
  branches: Record<Branch, number>;
  /** Share of runs in which a hostile actor knew before the public. */
  adversaryFirst: number;
  rediscovered: number;
  /** Percentiles (days) over runs where the event happened; `share` is how often it did. */
  publicDays: Dist;
  fixDays: Dist;
  adversaryDays: Dist;
  /** Days a hostile actor knew before a fix existed (0 if a fix came first). */
  windowDays: Dist;
}

export interface Dist {
  share: number;
  p10: number;
  p50: number;
  p90: number;
  /** Sorted finite samples, for histograms. */
  samples: number[];
}

function dist(values: number[], total: number): Dist {
  const finite = values.filter(Number.isFinite).sort((a, b) => a - b);
  return {
    share: total ? finite.length / total : 0,
    p10: percentile(finite, 0.1),
    p50: percentile(finite, 0.5),
    p90: percentile(finite, 0.9),
    samples: finite,
  };
}

/** Many runs, each with its own parameter draw. Run `i` uses seed `seed + i`. */
export function simulate(
  input: DisseminationInput,
  runs = 2000,
  seed = 1,
): { runs: DisseminationRun[]; summary: DisseminationSummary } {
  const assumptions = new Map(input.assumptions.map((a) => [a.id, a]));
  const all: DisseminationRun[] = [];
  for (let i = 0; i < runs; i++) {
    const random = rng(seed * 7919 + i);
    const v = new Values(assumptions, random, input.overrides);
    all.push(simulateOnce(input, v, random));
  }
  return { runs: all, summary: summarize(all) };
}

/** One run at the parameters' central values: the run the animation plays. */
export function representative(input: DisseminationInput, seed = 1): DisseminationRun {
  const assumptions = new Map(input.assumptions.map((a) => [a.id, a]));
  const v = new Values(assumptions, null, input.overrides);
  return simulateOnce(input, v, rng(seed));
}

export function summarize(all: DisseminationRun[]): DisseminationSummary {
  const n = all.length;
  const branches: Record<Branch, number> = {
    coordinated: 0,
    open: 0,
    held: 0,
    leaked: 0,
    detected: 0,
    secret: 0,
  };
  for (const r of all) branches[r.branch] += 1 / n;
  return {
    runs: n,
    branches,
    adversaryFirst: all.filter((r) => r.adversaryFirst).length / n,
    rediscovered: all.filter((r) => r.rediscovered).length / n,
    publicDays: dist(
      all.map((r) => r.publicDay),
      n,
    ),
    fixDays: dist(
      all.map((r) => r.fixDay),
      n,
    ),
    adversaryDays: dist(
      all.map((r) => r.adversaryDay),
      n,
    ),
    windowDays: dist(
      all.map((r) =>
        Number.isFinite(r.adversaryDay)
          ? Math.max(0, Math.min(r.fixDay, HORIZON_DAYS) - r.adversaryDay)
          : 0,
      ),
      n,
    ),
  };
}
