/**
 * Cross-reference and honesty checks over a loaded dataset. Pure: returns problems, never throws.
 *
 * - every id is unique within its collection;
 * - every reference (sources, facts, nodes, actors, paths, cases, assumptions) resolves;
 * - every [@cite] in prose names a source;
 * - every record quantity equals the value of the fact it names;
 * - every assumption's low <= value <= high;
 * - edges never point inward, the graph is acyclic, and no two edges carry the same failure
 *   (from, to, facet, as) between the same pair;
 * - configuration `needs` name primitives (ring 0);
 * - no em dashes anywhere in the data.
 */
import type { Dataset, Quantity } from "./schema.ts";

const EM_DASH = String.fromCharCode(0x2014);

export interface Problem {
  where: string;
  message: string;
}

const CITE = /\[@([^\]]+)\]/g;

export function citations(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(CITE)) {
    for (const part of (m[1] as string).split(";")) {
      const id = part.trim().replace(/^@/, "");
      if (id) out.push(id);
    }
  }
  return out;
}

export function check(d: Dataset): Problem[] {
  const problems: Problem[] = [];
  const bad = (where: string, message: string) => problems.push({ where, message });

  const ids = <T extends { id: string }>(xs: T[], what: string) => {
    const seen = new Set<string>();
    for (const x of xs) {
      if (seen.has(x.id)) bad(`${what} ${x.id}`, "duplicate id");
      seen.add(x.id);
    }
    return seen;
  };
  const sources = ids(d.sources, "source");
  const facts = ids(d.facts, "fact");
  const assumptions = ids(d.assumptions, "assumption");
  const nodes = ids(d.nodes, "node");
  ids(d.scenarios, "scenario");
  const actors = ids(d.actors, "actor");
  ids(d.channels, "channel");
  const paths = ids(d.paths, "path");
  const cases = ids(d.cases, "case");
  const factById = new Map(d.facts.map((f) => [f.id, f]));
  const nodeById = new Map(d.nodes.map((n) => [n.id, n]));

  const src = (where: string, list: string[]) => {
    for (const s of list) if (!sources.has(s)) bad(where, `unknown source ${s}`);
  };
  const fct = (where: string, list: string[]) => {
    for (const f of list) if (!facts.has(f)) bad(where, `unknown fact ${f}`);
  };
  const prose = (where: string, text: string | undefined) => {
    if (!text) return;
    src(where, citations(text));
    for (const m of text.matchAll(/\{([a-z0-9][a-z0-9.-]*)\}|\[#([a-z0-9][a-z0-9.-]*)\]/g)) {
      const id = (m[1] ?? m[2]) as string;
      if (!facts.has(id)) bad(where, `unknown fact ${id}`);
    }
  };
  const qty = (where: string, q: Quantity | undefined) => {
    if (!q) return;
    if (q.kind === "ref") {
      if (!assumptions.has(q.ref)) bad(where, `unknown assumption ${q.ref}`);
      return;
    }
    if (q.kind === "record") {
      const f = factById.get(q.fact);
      if (!f) bad(where, `unknown fact ${q.fact}`);
      else if (
        f.value === null ||
        Math.abs(f.value - q.value) > 1e-9 * Math.max(1, Math.abs(f.value))
      )
        bad(where, `record value ${q.value} does not equal fact ${q.fact} (${f.value})`);
    } else {
      if (!(q.low <= q.value && q.value <= q.high)) bad(where, `needs low <= value <= high`);
      prose(where, q.basis);
      if (q.facts) fct(where, q.facts);
    }
    if (q.low !== undefined && q.high !== undefined && !(q.low <= q.value && q.value <= q.high))
      bad(where, `needs low <= value <= high`);
  };

  for (const f of d.facts) {
    src(`fact ${f.id}`, f.sources);
    if (f.low != null && f.high != null && f.low > f.high) bad(`fact ${f.id}`, "low > high");
  }
  for (const a of d.assumptions) qty(`assumption ${a.id}`, { ...a, kind: "assumption" });

  for (const n of d.nodes) {
    const w = `node ${n.id}`;
    prose(w, n.detail);
    prose(w, n.summary);
    src(w, n.sources);
    fct(w, n.facts);
    qty(`${w} criticality`, n.criticality);
    qty(`${w} replacementMonths`, n.replacementMonths);
    qty(`${w} secrecyYears`, n.secrecyYears);
    for (const f of ["C", "A"] as const) {
      for (const c of (n.facets[f] ?? []).flatMap((part) => part.configs)) {
        qty(`${w} ${f}.${c.id}`, c.share);
        for (const a of c.projection) qty(`${w} ${f}.${c.id}@${a.year}`, a.share);
        for (const p of c.needs) {
          const pn = nodeById.get(p);
          if (!pn) bad(`${w} ${f}.${c.id}`, `needs unknown node ${p}`);
          else if (pn.ring !== 0) bad(`${w} ${f}.${c.id}`, `needs ${p}, which is not a primitive`);
        }
      }
    }
    if (n.ring === 0 && (n.facets.C || n.facets.A)) bad(w, "primitives have no facets");
  }

  const carried = new Set<string>();
  for (const e of d.edges) {
    const w = `edge ${e.from} -> ${e.to}`;
    const key = `${e.from} ${e.to} ${e.facet} ${e.as ?? e.facet}`;
    if (carried.has(key)) bad(w, `duplicates another ${e.facet}${e.as ? ` as ${e.as}` : ""} edge`);
    carried.add(key);
    const a = nodeById.get(e.from);
    const b = nodeById.get(e.to);
    if (!a) bad(w, `unknown node ${e.from}`);
    if (!b) bad(w, `unknown node ${e.to}`);
    if (a && b && a.ring > b.ring) bad(w, `points inward (ring ${a.ring} to ${b.ring})`);
    qty(`${w} weight`, e.weight);
    qty(`${w} lag`, e.lagMonths);
    src(w, e.sources);
  }
  // Acyclic.
  const adj = new Map<string, string[]>();
  for (const e of d.edges) adj.set(e.from, [...(adj.get(e.from) ?? []), e.to]);
  const state = new Map<string, number>();
  const visit = (id: string, trail: string[]): void => {
    const s = state.get(id);
    if (s === 2) return;
    if (s === 1) {
      bad(`node ${id}`, `cycle: ${[...trail, id].join(" -> ")}`);
      return;
    }
    state.set(id, 1);
    for (const nx of adj.get(id) ?? []) visit(nx, [...trail, id]);
    state.set(id, 2);
  };
  for (const n of d.nodes) visit(n.id, []);

  for (const s of d.scenarios) {
    const w = `scenario ${s.id}`;
    for (const t of s.narrative) prose(w, t);
    for (const t of s.precedents) prose(w, t);
    src(w, s.sources);
    fct(w, s.facts);
    for (const c of s.cases) if (!cases.has(c)) bad(w, `unknown case ${c}`);
    if (!s.scopes.some((x) => x.id === s.defaultScope)) bad(w, `unknown default scope`);
    if (!paths.has(s.defaultPath)) bad(w, `unknown default path ${s.defaultPath}`);
    if (s.defaultYear < s.years[0] || s.defaultYear > s.years[1])
      bad(w, "default year out of range");
    for (const sc of s.scopes) {
      qty(`${w}/${sc.id} capacity.start`, sc.capacity.start);
      qty(`${w}/${sc.id} capacity.rampMonths`, sc.capacity.rampMonths);
      for (const b of sc.breaks) {
        if (!nodes.has(b.node)) bad(`${w}/${sc.id}`, `breaks unknown node ${b.node}`);
        const bn = nodeById.get(b.node);
        if (bn && bn.ring > 1)
          bad(`${w}/${sc.id}`, `breaks ${b.node}, outside the inner two rings`);
        qty(`${w}/${sc.id} ${b.node}.severity`, b.severity);
      }
    }
  }

  for (const a of d.actors) {
    src(`actor ${a.id}`, a.sources);
    fct(`actor ${a.id}`, a.facts);
    prose(`actor ${a.id}`, a.detail);
  }
  for (const c of d.channels) {
    const w = `channel ${c.id}`;
    if (!actors.has(c.from)) bad(w, `unknown actor ${c.from}`);
    if (!actors.has(c.to)) bad(w, `unknown actor ${c.to}`);
    qty(`${w} p`, c.p);
    if (c.delay.dist === "lognormal") {
      qty(`${w} median`, c.delay.medianDays);
      qty(`${w} p90`, c.delay.p90Days);
    } else if (c.delay.dist === "exponential") qty(`${w} perYear`, c.delay.perYear);
    else qty(`${w} days`, c.delay.days);
    src(w, c.sources);
    for (const k of c.calibration) {
      if (!cases.has(k.case)) bad(w, `calibration names unknown case ${k.case}`);
      if (k.fact && !facts.has(k.fact)) bad(w, `calibration names unknown fact ${k.fact}`);
    }
  }
  for (const p of d.paths) {
    if (!actors.has(p.start)) bad(`path ${p.id}`, `unknown actor ${p.start}`);
    qty(`path ${p.id} secretBreadth`, p.secretBreadth);
    for (const c of p.cases) if (!cases.has(c)) bad(`path ${p.id}`, `unknown case ${c}`);
  }
  for (const c of d.cases) {
    const w = `case ${c.id}`;
    src(w, c.sources);
    fct(w, c.facts);
    if (c.path && !paths.has(c.path)) bad(w, `unknown path ${c.path}`);
    for (const e of c.events) src(`${w} ${e.date}`, e.sources);
    prose(w, c.summary);
    prose(w, c.impact);
    prose(w, c.lessons);
  }
  for (const t of d.assets.summary) prose("assets", t);
  for (const t of d.assets.precedents) prose("assets", t);
  fct("assets", d.assets.facts);
  for (const id of d.assets.nodes) if (!nodes.has(id)) bad("assets", `unknown node ${id}`);
  for (const x of d.assets.exposures) {
    qty(`assets ${x.id}`, x.amount);
    for (const u of x.under)
      if (!d.scenarios.some((s) => s.id === u.scenario))
        bad(`assets ${x.id}`, `unknown scenario ${u.scenario}`);
  }
  for (const r of d.assets.responses) src(`assets ${r.id}`, r.sources);

  // House style: no em dashes anywhere in the data.
  const text = JSON.stringify(d);
  if (text.includes(EM_DASH)) {
    const at = text.indexOf(EM_DASH);
    bad("data", `em dash near: ${text.slice(Math.max(0, at - 60), at + 20)}`);
  }
  return problems;
}

/** Sources no fact, node, case or prose cites: candidates for removal or for use. */
export function uncited(d: Dataset): string[] {
  const used = new Set<string>();
  const text = JSON.stringify({ ...d, sources: [] });
  for (const id of citations(text)) used.add(id);
  for (const f of d.facts) for (const s of f.sources) used.add(s);
  for (const x of [...d.nodes, ...d.edges, ...d.scenarios, ...d.actors, ...d.channels, ...d.cases])
    for (const s of x.sources) used.add(s);
  for (const c of d.cases) for (const e of c.events) for (const s of e.sources) used.add(s);
  for (const r of d.assets.responses) for (const s of r.sources) used.add(s);
  return d.sources.filter((s) => !used.has(s.id)).map((s) => s.id);
}
