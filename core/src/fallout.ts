/**
 * The fallout model: how a break propagates through the dependency graph over time.
 *
 * For each node and each failure mode (C: confidentiality, A: authenticity) and each month after
 * the break, the model computes:
 *
 *   V  vulnerability: the share of the node that would fail if attacked, from its configurations
 *      (which primitives it uses, in what mix, with hybrids needing all their parts broken) and its
 *      dependencies (noisy-OR over incoming edges, each delayed by its lag);
 *   R  remediation: each node replaces what it runs along a log-logistic curve with its replacement
 *      time as median, starting when a fix or mitigation is released. Through a dependency, the
 *      slower of the upstream fix and the node's own replacement governs;
 *   E  exposure, V times (1 - R), which is what flows downstream.
 *
 * Exploitation X(t) is separate: while the break is secret only its holder uses it, against a few
 * targets; once public, anyone with the capacity can. Pressure on a node is E times X.
 *
 * For confidentiality the model also reports the recorded past: the share of traffic captured
 * before the break that used configurations the break opens. Remediation cannot reach it.
 */

import type { DisseminationRun } from "./dissemination.ts";
import { HORIZON_DAYS, simulate } from "./dissemination.ts";
import { percentile, rng, Values } from "./sample.ts";
import type { Config, Dataset, Edge, Facet, FacetPart, Node, Scenario } from "./schema.ts";

type Scope = Scenario["scopes"][number];

export const MONTHS = 120;
const T = MONTHS + 1;
const DAYS_PER_MONTH = 30.436875;
export const FACETS: Facet[] = ["C", "A"];

export interface FalloutParams {
  scenario: string;
  scope?: string;
  path?: string;
  /** Calendar year of the break. */
  year?: number;
  /** Slider values for global assumptions, by id. */
  overrides?: Record<string, number>;
}

/** The model's graph, prepared once per dataset. */
export interface Graph {
  data: Dataset;
  nodes: Node[];
  index: Map<string, number>;
  /** Incoming edges per node index. */
  incoming: Edge[][];
  /** Node indices in dependency order. */
  order: number[];
}

export function prepare(data: Dataset): Graph {
  const nodes = data.nodes;
  const index = new Map(nodes.map((n, i) => [n.id, i]));
  const incoming: Edge[][] = nodes.map(() => []);
  for (const e of data.edges) {
    const to = index.get(e.to);
    if (to === undefined || !index.has(e.from)) throw new Error(`edge ${e.from} -> ${e.to}`);
    (incoming[to] as Edge[]).push(e);
  }
  // Kahn's algorithm; the checker proves the graph is acyclic.
  const indeg = nodes.map((_, i) => (incoming[i] as Edge[]).length);
  const outgoing: number[][] = nodes.map(() => []);
  for (const e of data.edges)
    (outgoing[index.get(e.from) as number] as number[]).push(index.get(e.to) as number);
  const order: number[] = [];
  const ready = nodes
    .map((_, i) => i)
    .filter((i) => indeg[i] === 0)
    .sort((a, b) => (nodes[a] as Node).ring - (nodes[b] as Node).ring);
  while (ready.length) {
    const i = ready.shift() as number;
    order.push(i);
    for (const j of outgoing[i] as number[]) {
      indeg[j] = (indeg[j] as number) - 1;
      if (indeg[j] === 0) ready.push(j);
    }
  }
  if (order.length !== nodes.length) throw new Error("the dependency graph has a cycle");
  return { data, nodes, index, incoming, order };
}

export interface Resolved {
  scenario: Scenario;
  scope: Scope;
  pathId: string;
  year: number;
}

export function resolve(g: Graph, p: FalloutParams): Resolved {
  const scenario = g.data.scenarios.find((s) => s.id === p.scenario);
  if (!scenario) throw new Error(`unknown scenario ${p.scenario}`);
  const scope =
    scenario.scopes.find((s) => s.id === (p.scope ?? scenario.defaultScope)) ??
    (scenario.scopes[0] as Scope);
  const pathId = p.path ?? scenario.defaultPath;
  if (!g.data.paths.some((x) => x.id === pathId)) throw new Error(`unknown path ${pathId}`);
  const year = p.year ?? scenario.defaultYear;
  return { scenario, scope, pathId, year };
}

/** A configuration's share anchors, resolved: records stay put, projections move with the slider. */
function anchors(c: Config, v: Values, shiftYears: number): { year: number; share: number }[] {
  const pts = [{ year: c.asOf, share: v.q(c.share) }];
  for (const a of c.projection) {
    pts.push({ year: a.year > c.asOf ? a.year + shiftYears : a.year, share: v.q(a.share) });
  }
  return pts.sort((a, b) => a.year - b.year);
}

/** Linear interpolation through anchors, flat beyond the ends, never negative. */
function interp(pts: { year: number; share: number }[], year: number): number {
  const first = pts[0] as { year: number; share: number };
  if (year <= first.year) return Math.max(0, first.share);
  for (let i = 1; i < pts.length; i++) {
    const b = pts[i] as { year: number; share: number };
    if (year <= b.year) {
      const a = pts[i - 1] as { year: number; share: number };
      return Math.max(0, a.share + ((b.share - a.share) * (year - a.year)) / (b.year - a.year));
    }
  }
  return Math.max(0, (pts[pts.length - 1] as { share: number }).share);
}

/** Breakage of one configuration: hybrids (all) need every part broken; chains (any) one. */
function configBreak(c: Config, broken: (primitive: string) => number): number {
  if (c.rule === "all") {
    let b = 1;
    for (const p of c.needs) b *= broken(p);
    return b;
  }
  let ok = 1;
  for (const p of c.needs) ok *= 1 - broken(p);
  return 1 - ok;
}

/**
 * Breakage of a facet at each of the given (fractional) calendar years. Within a part, configs are
 * share-weighted; parts combine by noisy-OR.
 */
function facetSeries(
  parts: FacetPart[],
  years: ArrayLike<number>,
  broken: (primitive: string) => number,
  v: Values,
  shiftYears: number,
): Float32Array {
  const n = years.length;
  const ok = new Float32Array(n).fill(1);
  for (const part of parts) {
    const resolved = part.configs.map((c) => ({
      pts: anchors(c, v, shiftYears),
      b: configBreak(c, broken),
    }));
    if (resolved.every((r) => r.b === 0)) continue;
    for (let t = 0; t < n; t++) {
      let total = 0;
      let hit = 0;
      for (const r of resolved) {
        const sh = interp(r.pts, years[t] as number);
        total += sh;
        hit += sh * r.b;
      }
      if (total > 0) ok[t] = (ok[t] as number) * (1 - hit / total);
    }
  }
  for (let t = 0; t < n; t++) ok[t] = 1 - (ok[t] as number);
  return ok;
}

/** Log-logistic CDF with the given median: the share remediated `m` months after it can start. */
function remediated(m: number, median: number, shape: number): number {
  if (m <= 0) return 0;
  if (median <= 0) return 1;
  return 1 / (1 + (median / m) ** shape);
}

export interface Trajectory {
  /** Exposure per facet per month, index [facet][month]. */
  E: Record<Facet, Float32Array>;
  /** Vulnerability before remediation. */
  V: Record<Facet, Float32Array>;
  /** Share of the vulnerability that fixes have removed, per month: 1 - exposure / vulnerability. */
  R: Float32Array;
  /** Either failure: 1 - (1 - E_C)(1 - E_A). */
  any: Float32Array;
  /** Recorded-past share for confidentiality (constant in time). */
  past: number;
}

export interface Run {
  nodes: Trajectory[];
  /** Exploitation breadth per month. */
  X: Float32Array;
  /** Attacker capacity per month. */
  capacity: Float32Array;
  publicMonth: number;
  fixMonth: number;
  adversaryMonth: number;
}

/** One deterministic pass of the model with resolved values. */
export function runOnce(
  g: Graph,
  r: Resolved,
  v: Values,
  timing: { publicMonth: number; fixMonth: number; adversaryMonth: number },
): Run {
  const { scope, scenario, year } = r;
  const path = g.data.paths.find((p) => p.id === r.pathId);
  if (!path) throw new Error(`unknown path ${r.pathId}`);
  const shift = v.a("migration-delay-years");
  const shape = v.a("remediation-shape");
  // Replacement times are calibrated to algorithm migrations; a patch or a distrust spreads faster.
  const replaceScale =
    v.a("replacement-multiplier") * (scope.remediation ? v.q(scope.remediation) : 1);
  const weaponize = v.a("public-weaponization-months");
  const window = v.a("recording-window-years");
  const perRing = v.a("lag-per-ring-months");

  // Capacity and exploitation.
  const cap0 = v.q(scope.capacity.start);
  const ramp = v.q(scope.capacity.rampMonths);
  const capacity = new Float32Array(T);
  const X = new Float32Array(T);
  const breadth = v.q(path.secretBreadth);
  for (let t = 0; t < T; t++) {
    const x = ramp > 0 ? Math.min(1, t / ramp) : 1;
    const k = cap0 + (1 - cap0) * x * x * (3 - 2 * x);
    capacity[t] = k;
    if (t < timing.publicMonth) X[t] = breadth * k;
    else {
      const since = t - timing.publicMonth;
      const w = weaponize > 0 ? Math.min(1, (since + 1) / weaponize) : 1;
      X[t] = k * Math.max(breadth, w);
    }
  }

  // Which primitives (and origin nodes) break, and how badly.
  const origin = new Map<string, Record<Facet, number>>();
  for (const b of scope.breaks) {
    const s = Math.min(1, Math.max(0, v.q(b.severity)));
    const cur = origin.get(b.node) ?? { C: 0, A: 0 };
    for (const m of b.modes) cur[m] = Math.max(cur[m], s);
    origin.set(b.node, cur);
  }
  const brokenIn = (f: Facet) => (p: string) => origin.get(p)?.[f] ?? 0;
  const calendar = new Float32Array(T);
  for (let t = 0; t < T; t++) calendar[t] = year + t / 12;

  const out: Trajectory[] = g.nodes.map(() => ({
    E: { C: new Float32Array(T), A: new Float32Array(T) },
    V: { C: new Float32Array(T), A: new Float32Array(T) },
    R: new Float32Array(T),
    any: new Float32Array(T),
    past: 0,
  }));

  for (const i of g.order) {
    const n = g.nodes[i] as Node;
    const tr = out[i] as Trajectory;
    const o = origin.get(n.id);
    const median = n.replacementMonths
      ? v.q(n.replacementMonths) * replaceScale
      : Number.POSITIVE_INFINITY;
    // The node's own replacement curve, when it has one. Its effective remediation (tr.R) is set
    // below, from what its exposure actually is.
    const ownR = Number.isFinite(median) ? new Float32Array(T) : null;
    // A sector is made of its systems: its exposure is their weighted share, not "any of them".
    const mix =
      (n.combine ?? (n.kind === "sector" || n.kind === "society" ? "mix" : "any")) === "mix";
    if (ownR) for (let t = 0; t < T; t++) ownR[t] = remediated(t - timing.fixMonth, median, shape);
    // Recorded past: configurations over the recording window, then dependencies.
    if (scenario.recordedPast) {
      const facet = n.facets.C;
      let ok = 1;
      if (o) ok *= 1 - o.C;
      if (facet) {
        const steps = Math.max(1, Math.round(window));
        const past = new Float32Array(steps);
        for (let k = 0; k < steps; k++) past[k] = year - k - 0.5;
        const series = facetSeries(facet, past, brokenIn("C"), v, 0);
        let sum = 0;
        for (let k = 0; k < steps; k++) sum += series[k] as number;
        ok *= 1 - sum / steps;
      }
      let mixSum = 0;
      let mixW = 0;
      for (const e of g.incoming[i] as Edge[]) {
        if ((e.as ?? e.facet) !== "C" || e.facet !== "C") continue;
        const from = out[g.index.get(e.from) as number] as Trajectory;
        const w = Math.min(1, Math.max(0, v.q(e.weight)));
        if (mix) {
          mixSum += w * from.past;
          mixW += w;
        } else ok *= 1 - w * from.past;
      }
      if (mix && mixW > 0) ok *= 1 - mixSum / Math.max(1, mixW);
      tr.past = 1 - ok;
    }
    for (const f of FACETS) {
      const facet = n.facets[f];
      const deps = (g.incoming[i] as Edge[]).filter((e) => (e.as ?? e.facet) === f);
      const k = deps.length;
      const weights = new Float64Array(k);
      const lags = new Float64Array(k);
      const srcV: Float32Array[] = [];
      const srcE: Float32Array[] = [];
      // A broken primitive has no fix upstream: the dependent replaces it, on its own clock.
      const upstreamFix: boolean[] = [];
      for (let j = 0; j < k; j++) {
        const e = deps[j] as Edge;
        const fromIndex = g.index.get(e.from) as number;
        weights[j] = Math.min(1, Math.max(0, v.q(e.weight)));
        // Without its own lag, an edge into the systems ring or beyond takes the global per-ring
        // lag for each ring it crosses: harm reaches systems, then the institutions that run them,
        // then society, some months apart. Breaks reach protocols directly.
        const fromRing = (g.nodes[fromIndex] as Node).ring;
        lags[j] = e.lagMonths
          ? v.q(e.lagMonths)
          : n.ring >= 3
            ? perRing * (n.ring - Math.max(fromRing, 2))
            : 0;
        srcV.push((out[fromIndex] as Trajectory).V[e.facet]);
        srcE.push((out[fromIndex] as Trajectory).E[e.facet]);
        upstreamFix.push(fromRing > 0);
      }
      const own = facet ? facetSeries(facet, calendar, brokenIn(f), v, shift) : null;
      const self = o ? o[f] : 0;
      const V = tr.V[f];
      const Ef = tr.E[f];
      let wSum = 0;
      for (let j = 0; j < k; j++) wSum += weights[j] as number;
      for (let t = 0; t < T; t++) {
        const mine = ownR ? (ownR[t] as number) : 0;
        // What the node itself runs: the break at its origin and its own configurations.
        let vOk = 1 - self;
        if (own) vOk *= 1 - (own[t] as number);
        let eOk = 1 - (1 - vOk) * (1 - mine);
        let vMix = 0;
        let eMix = 0;
        for (let j = 0; j < k; j++) {
          const at = t - (lags[j] as number);
          if (at < 0) continue;
          const lo = Math.floor(at);
          const hi = lo + 1 < T ? lo + 1 : T - 1;
          const fr = at - lo;
          const sv = srcV[j] as Float32Array;
          const se = srcE[j] as Float32Array;
          const vs = (sv[lo] as number) + ((sv[hi] as number) - (sv[lo] as number)) * fr;
          const es = (se[lo] as number) + ((se[hi] as number) - (se[lo] as number)) * fr;
          // A dependency is fixed for this node once the fix exists upstream and the node has
          // taken it: the slower of the two governs. (Their product would count one upgrade
          // twice, and let a system recover before the protocol it runs on.)
          const up = upstreamFix[j] ? (vs > 0 ? 1 - es / vs : 0) : null;
          const fix = up === null ? (ownR ? mine : 0) : ownR ? Math.min(up, mine) : up;
          const w = weights[j] as number;
          if (mix) {
            vMix += w * vs;
            eMix += w * vs * (1 - fix);
          } else {
            vOk *= 1 - w * vs;
            eOk *= 1 - w * vs * (1 - fix);
          }
        }
        // Weights that add past 1 overlap: the share is their weighted mean. Below 1, their sum.
        if (mix && wSum > 0) {
          vOk *= 1 - vMix / Math.max(1, wSum);
          eOk *= 1 - eMix / Math.max(1, wSum);
        }
        V[t] = 1 - vOk;
        Ef[t] = 1 - eOk;
      }
    }
    // Effective remediation: the share of the node's vulnerability that fixes have removed.
    for (let t = 0; t < T; t++) {
      const v0 = 1 - (1 - (tr.V.C[t] as number)) * (1 - (tr.V.A[t] as number));
      const e0 = 1 - (1 - (tr.E.C[t] as number)) * (1 - (tr.E.A[t] as number));
      tr.R[t] = v0 > 1e-9 ? Math.max(0, Math.min(1, 1 - e0 / v0)) : ownR ? (ownR[t] as number) : 0;
    }
    for (let t = 0; t < T; t++) {
      tr.any[t] = 1 - (1 - (tr.E.C[t] as number)) * (1 - (tr.E.A[t] as number));
    }
  }
  return { nodes: out, X, capacity, ...timing };
}

function months(days: number): number {
  return Number.isFinite(days) && days <= HORIZON_DAYS
    ? days / DAYS_PER_MONTH
    : Number.POSITIVE_INFINITY;
}

export interface NodeSummary {
  id: string;
  /** First month exposure reached the arrival threshold (Infinity if never). */
  arrival: number;
  peak: number;
  peakMonth: number;
  /** First month after the peak with exposure under the recovery threshold. */
  recovered: number;
  /** Recorded-past share readable after the break (confidentiality only). */
  past: number;
  /** How long until the node works safely again, going forward. */
  recoverability: "unaffected" | "weeks" | "months" | "years" | "decades";
  /** Losses no remediation reverses: recorded secrets read, or irreversible forged actions. */
  permanent: ("recorded-past" | "irreversible")[];
}

export interface Band {
  p10: Float32Array;
  p50: Float32Array;
  p90: Float32Array;
}

export interface FalloutResult {
  params: Required<Omit<FalloutParams, "overrides">> & { overrides: Record<string, number> };
  /** The central run: parameters at their central values, timing at the median of the paths. */
  base: Run;
  summaries: NodeSummary[];
  /** Per node: P10/P50/P90 of exposure (either failure) per month, over the samples. */
  bands: Band[] | null;
  /** Per ring: criticality-weighted mean exposure, banded. */
  rings: Band[] | null;
  /** The dissemination runs the samples used. */
  timing: { publicMonth: Band1; fixMonth: Band1; adversaryMonth: Band1 };
  samples: number;
}

interface Band1 {
  share: number;
  p10: number;
  p50: number;
  p90: number;
}

export const ARRIVAL = 0.2;
export const RECOVERY = 0.05;

function summarizeNode(g: Graph, i: number, tr: Trajectory, v: Values): NodeSummary {
  const n = g.nodes[i] as Node;
  let arrival = Number.POSITIVE_INFINITY;
  let peak = 0;
  let peakMonth = 0;
  for (let t = 0; t < T; t++) {
    const x = tr.any[t] as number;
    if (x >= ARRIVAL && !Number.isFinite(arrival)) arrival = t;
    if (x > peak + 1e-6) {
      peak = x;
      peakMonth = t;
    }
  }
  let recovered = Number.POSITIVE_INFINITY;
  if (peak >= ARRIVAL) {
    for (let t = peakMonth; t < T; t++) {
      if ((tr.any[t] as number) < RECOVERY) {
        recovered = t;
        break;
      }
    }
  }
  const permanent: NodeSummary["permanent"] = [];
  if (n.ring > 0 && tr.past >= ARRIVAL) permanent.push("recorded-past");
  if (n.flags.irreversible && peak >= ARRIVAL) permanent.push("irreversible");
  let recoverability: NodeSummary["recoverability"];
  if (peak < ARRIVAL) recoverability = "unaffected";
  else if (n.ring === 0) recoverability = "decades";
  else {
    // How long recovery takes in the run, from the peak to exposure under RECOVERY. A node still
    // exposed at the horizon takes at least the rest of it, and at least its own replacement time
    // (half again for keys bound into hardware).
    const own = n.replacementMonths
      ? v.q(n.replacementMonths) * v.a("replacement-multiplier") * (n.flags.hardwareBound ? 1.5 : 1)
      : 0;
    const months = Number.isFinite(recovered)
      ? recovered - peakMonth
      : Math.max(MONTHS - peakMonth, own);
    recoverability =
      months < 2 ? "weeks" : months < 12 ? "months" : months < 96 ? "years" : "decades";
  }
  return {
    id: n.id,
    arrival,
    peak,
    peakMonth,
    recovered,
    past: tr.past,
    recoverability,
    permanent,
  };
}

/** Criticality-weighted mean exposure per ring for one run. */
function ringMeans(g: Graph, run: Run, v: Values): Float32Array[] {
  const sums = [0, 1, 2, 3, 4, 5].map(() => new Float32Array(T));
  const weights = [0, 0, 0, 0, 0, 0];
  g.nodes.forEach((n, i) => {
    const w = v.q(n.criticality);
    weights[n.ring] = (weights[n.ring] as number) + w;
    const any = (run.nodes[i] as Trajectory).any;
    const s = sums[n.ring] as Float32Array;
    for (let t = 0; t < T; t++) s[t] = (s[t] as number) + w * (any[t] as number);
  });
  return sums.map((s, r) => {
    const w = weights[r] as number;
    if (w > 0) for (let t = 0; t < T; t++) s[t] = (s[t] as number) / w;
    return s;
  });
}

function band(columns: Float32Array[]): Band {
  const n = columns.length;
  const p10 = new Float32Array(T);
  const p50 = new Float32Array(T);
  const p90 = new Float32Array(T);
  const col = new Float64Array(n);
  for (let t = 0; t < T; t++) {
    for (let s = 0; s < n; s++) col[s] = (columns[s] as Float32Array)[t] as number;
    col.sort();
    p10[t] = percentile(col, 0.1);
    p50[t] = percentile(col, 0.5);
    p90[t] = percentile(col, 0.9);
  }
  return { p10, p50, p90 };
}

function band1(values: number[]): Band1 {
  const f = values.filter(Number.isFinite).sort((a, b) => a - b);
  return {
    share: values.length ? f.length / values.length : 0,
    p10: percentile(f, 0.1),
    p50: percentile(f, 0.5),
    p90: percentile(f, 0.9),
  };
}

/** The median of a timing over runs, treating "never" as infinite. */
function medianMonth(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const m = s[Math.floor((s.length - 1) / 2)] as number;
  return m;
}

/**
 * The full model: dissemination runs for the path, a central run, and (if samples > 0) Monte Carlo
 * bands. Seeded and deterministic.
 */
export function fallout(
  g: Graph,
  params: FalloutParams,
  opts: { samples?: number; seed?: number; runs?: DisseminationRun[] } = {},
): FalloutResult {
  const r = resolve(g, params);
  const samples = opts.samples ?? 200;
  const seed = opts.seed ?? 1;
  const overrides = params.overrides ?? {};
  const assumptions = new Map(g.data.assumptions.map((a) => [a.id, a]));
  const path = g.data.paths.find((p) => p.id === r.pathId);
  if (!path) throw new Error(`unknown path ${r.pathId}`);

  const runs =
    opts.runs ??
    simulate(
      {
        actors: g.data.actors,
        channels: g.data.channels,
        assumptions: g.data.assumptions,
        path,
        overrides,
      },
      Math.max(samples, 400),
      seed,
    ).runs;
  const pub = runs.map((x) => months(x.publicDay));
  const fix = runs.map((x) => months(x.fixDay));
  const adv = runs.map((x) => months(x.adversaryDay));
  // Remediation can start once a fix is out or the break is public, whichever is first.
  const start = runs.map((x) => months(Math.min(x.fixDay, x.publicDay)));

  const central = new Values(assumptions, null, overrides);
  const base = runOnce(g, r, central, {
    publicMonth: medianMonth(pub),
    fixMonth: medianMonth(start),
    adversaryMonth: medianMonth(adv),
  });
  const summaries = g.nodes.map((_, i) =>
    summarizeNode(g, i, base.nodes[i] as Trajectory, central),
  );

  let bands: Band[] | null = null;
  let rings: Band[] | null = null;
  if (samples > 0) {
    const perNode: Float32Array[][] = g.nodes.map(() => []);
    const perRing: Float32Array[][] = [0, 1, 2, 3, 4, 5].map(() => []);
    for (let s = 0; s < samples; s++) {
      const random = rng(seed * 104729 + s);
      const v = new Values(assumptions, random, overrides);
      const k = s % runs.length;
      const run = runOnce(g, r, v, {
        publicMonth: pub[k] as number,
        fixMonth: start[k] as number,
        adversaryMonth: adv[k] as number,
      });
      run.nodes.forEach((tr, i) => {
        (perNode[i] as Float32Array[]).push(tr.any);
      });
      ringMeans(g, run, v).forEach((m, ring) => {
        (perRing[ring] as Float32Array[]).push(m);
      });
    }
    bands = perNode.map(band);
    rings = perRing.map(band);
  }

  return {
    params: { scenario: r.scenario.id, scope: r.scope.id, path: r.pathId, year: r.year, overrides },
    base,
    summaries,
    bands,
    rings,
    timing: { publicMonth: band1(pub), fixMonth: band1(fix), adversaryMonth: band1(adv) },
    samples,
  };
}

/** Criticality-weighted mean exposure per ring for the central run (for the field and charts). */
export function baseRings(g: Graph, result: FalloutResult): Float32Array[] {
  const assumptions = new Map(g.data.assumptions.map((a) => [a.id, a]));
  return ringMeans(g, result.base, new Values(assumptions, null, result.params.overrides));
}
