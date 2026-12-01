/**
 * The fallout model on small graphs built here, so each test isolates one rule of the model:
 * hybrids, propagation with lag, remediation, the recorded past and exploitation. Global
 * assumptions (remediation shape, weaponization time, ...) come from the real data.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { prepare, resolve, runOnce } from "../src/fallout.ts";
import { load } from "../src/load.ts";
import { Values } from "../src/sample.ts";
import { type Dataset, Edge, Node, Scenario } from "../src/schema.ts";

const real = load();
const central = new Values(new Map(real.assumptions.map((a) => [a.id, a])), null, {});
/** The path whose holder uses a secret break most narrowly, so publication visibly widens it. */
const PATH = [...real.paths].sort(
  (a, b) => central.q(a.secretBreadth) - central.q(b.secretBreadth),
)[0]?.id as string;

const q = (value: number) => ({
  kind: "assumption" as const,
  value,
  low: value,
  high: value,
  confidence: "high" as const,
  basis: "test",
});

const prim = (id: string) =>
  Node.parse({
    id,
    name: id,
    label: id,
    ring: 0,
    domain: null,
    kind: "primitive",
    summary: id,
    criticality: q(3),
  });

/** A protocol whose confidentiality is one configuration that needs `needs` broken under `rule`. */
const proto = (
  id: string,
  needs: string[],
  rule: "all" | "any",
  extra: Record<string, unknown> = {},
) =>
  Node.parse({
    id,
    name: id,
    label: id,
    ring: 2,
    domain: "internet",
    kind: "protocol",
    summary: id,
    criticality: q(3),
    facets: {
      C: [
        {
          part: "kx",
          configs: [{ id: `${id}-c`, label: "c", share: q(1), asOf: 2026, needs, rule }],
        },
      ],
    },
    ...extra,
  });

const system = (id: string) =>
  Node.parse({
    id,
    name: id,
    label: id,
    ring: 3,
    domain: "internet",
    kind: "system",
    summary: id,
    criticality: q(3),
  });

const scenario = (breaks: string[], recordedPast = false) =>
  Scenario.parse({
    id: "s",
    title: "s",
    short: "s",
    premise: "s",
    class: "quantum",
    recordedPast,
    scopes: [
      {
        id: "only",
        label: "only",
        description: "only",
        breaks: breaks.map((node) => ({ node, modes: ["C"], severity: q(1) })),
        capacity: { start: q(1), rampMonths: q(0), describe: "full" },
      },
    ],
    defaultScope: "only",
    defaultPath: PATH,
    defaultYear: 2030,
    years: [2026, 2040],
    narrative: ["s"],
  });

function run(
  nodes: Node[],
  edges: Edge[],
  s: Scenario,
  timing = { publicMonth: 0, fixMonth: 0, adversaryMonth: 0 },
) {
  const data: Dataset = { ...real, nodes, edges, scenarios: [s] };
  const g = prepare(data);
  const v = new Values(new Map(real.assumptions.map((a) => [a.id, a])), null, {});
  const out = runOnce(g, resolve(g, { scenario: "s" }), v, timing);
  const at = (id: string) => out.nodes[g.index.get(id) as number];
  return { out, at };
}

describe("hybrid configurations", () => {
  const nodes = [
    prim("x"),
    prim("y"),
    proto("hybrid", ["x", "y"], "all"),
    proto("chain", ["x", "y"], "any"),
  ];

  it("a hybrid (all) survives when only one of its parts is broken", () => {
    const { at } = run(nodes, [], scenario(["x"]));
    assert.equal(at("hybrid")?.V.C[60], 0);
  });

  it("a hybrid fails when every part is broken", () => {
    const { at } = run(nodes, [], scenario(["x", "y"]));
    assert.ok((at("hybrid")?.V.C[60] as number) > 0.99);
  });

  it("a chain (any) fails when any one part is broken", () => {
    const { at } = run(nodes, [], scenario(["x"]));
    assert.ok((at("chain")?.V.C[60] as number) > 0.99);
  });

  it("a break of authenticity alone leaves confidentiality untouched", () => {
    const s = scenario(["x"]);
    for (const b of (s.scopes[0] as Scenario["scopes"][number]).breaks) b.modes = ["A"];
    const { at } = run(nodes, [], s);
    assert.equal(at("chain")?.V.C[60], 0);
  });
});

describe("propagation", () => {
  const nodes = [prim("x"), proto("p", ["x"], "any"), system("sys")];
  const edge = Edge.parse({ from: "p", to: "sys", facet: "C", weight: q(0.5), lagMonths: q(6) });

  it("a dependent is untouched until its lag has passed", () => {
    const { at } = run(nodes, [edge], scenario(["x"]));
    const V = at("sys")?.V.C as Float32Array;
    for (let t = 0; t < 6; t++) assert.equal(V[t], 0, `month ${t}`);
    assert.ok((V[6] as number) > 0);
  });

  it("a dependent's vulnerability is the edge weight times its source's exposure, lagged", () => {
    const { at } = run(nodes, [edge], scenario(["x"]));
    const src = at("p")?.E.C as Float32Array;
    const dst = at("sys")?.V.C as Float32Array;
    for (const t of [6, 12, 40, 120]) {
      assert.ok(Math.abs((dst[t] as number) - 0.5 * (src[t - 6] as number)) < 1e-6, `month ${t}`);
    }
  });

  it("nothing reaches a node with no path from the break", () => {
    const { at } = run([...nodes, system("island")], [edge], scenario(["x"]));
    const island = at("island");
    assert.ok(island);
    assert.ok(island.any.every((v) => v === 0));
  });
});

describe("remediation", () => {
  it("lowers exposure over time, and never below zero", () => {
    const nodes = [prim("x"), proto("p", ["x"], "any", { replacementMonths: q(12) })];
    const { at } = run(nodes, [], scenario(["x"]));
    const tr = at("p");
    const E = tr?.E.C as Float32Array;
    const V = tr?.V.C as Float32Array;
    assert.ok((E[0] as number) > 0.99, "fully exposed when the fix starts");
    assert.ok((E[24] as number) < (V[24] as number), "remediation has begun to bite");
    assert.ok((E[120] as number) < (E[24] as number), "and keeps biting");
    assert.ok(E.every((v) => v >= 0));
  });

  it("does not start before the fix", () => {
    const nodes = [prim("x"), proto("p", ["x"], "any", { replacementMonths: q(12) })];
    const { at } = run(nodes, [], scenario(["x"]), {
      publicMonth: 30,
      fixMonth: 30,
      adversaryMonth: 0,
    });
    const R = at("p")?.R as Float32Array;
    for (let t = 0; t <= 30; t++) assert.equal(R[t], 0, `month ${t}`);
    assert.ok((R[42] as number) > 0);
  });

  it("a node with no replacement time never recovers", () => {
    const nodes = [prim("x"), proto("p", ["x"], "any")];
    const { at } = run(nodes, [], scenario(["x"]));
    const tr = at("p");
    assert.deepEqual(tr?.E.C, tr?.V.C);
  });
});

describe("remediation through dependencies", () => {
  const sys = (id: string, months?: number) =>
    Node.parse({
      ...system(id),
      ...(months ? { replacementMonths: q(months) } : {}),
    });
  const graph = (protoMonths: number, sysMonths?: number) => ({
    nodes: [
      prim("x"),
      proto("p", ["x"], "any", { replacementMonths: q(protoMonths) }),
      sys("s", sysMonths),
    ],
    edges: [Edge.parse({ from: "p", to: "s", facet: "C", weight: q(1), lagMonths: q(0) })],
  });

  it("a dependent never recovers before what it depends on", () => {
    const { nodes, edges } = graph(24, 3);
    const { at } = run(nodes, edges, scenario(["x"]));
    const p = at("p")?.E.C as Float32Array;
    const s = at("s")?.E.C as Float32Array;
    for (let t = 0; t <= 120; t++)
      assert.ok((s[t] as number) >= (p[t] as number) - 1e-6, `month ${t}`);
  });

  it("a dependent whose own migration is slow stays exposed after its dependency is fixed", () => {
    const { nodes, edges } = graph(3, 48);
    const { at } = run(nodes, edges, scenario(["x"]));
    const p = at("p")?.E.C as Float32Array;
    const s = at("s")?.E.C as Float32Array;
    assert.ok((s[24] as number) > (p[24] as number) + 0.1);
  });

  it("a dependent with no replacement time of its own recovers as its dependency does", () => {
    const { nodes, edges } = graph(12);
    const { at } = run(nodes, edges, scenario(["x"]));
    const p = at("p")?.E.C as Float32Array;
    const s = at("s")?.E.C as Float32Array;
    for (const t of [0, 12, 60, 120])
      assert.ok(Math.abs((s[t] as number) - (p[t] as number)) < 1e-6);
  });

  it("reports remediation as the share of vulnerability removed", () => {
    const { nodes, edges } = graph(12, 24);
    const { at } = run(nodes, edges, scenario(["x"]));
    const tr = at("s");
    assert.ok(tr);
    for (const t of [24, 60]) {
      const v = tr.V.C[t] as number;
      assert.ok(Math.abs((tr.R[t] as number) - (1 - (tr.E.C[t] as number) / v)) < 1e-5);
    }
  });
});

describe("sectors", () => {
  const sector = (id: string) =>
    Node.parse({ ...system(id), ring: 4, kind: "sector", domain: "finance" });
  const nodes = [prim("x"), proto("p", ["x"], "any"), system("hit"), system("spared"), sector("f")];
  const edges = [
    Edge.parse({ from: "p", to: "hit", facet: "C", weight: q(1), lagMonths: q(0) }),
    Edge.parse({ from: "hit", to: "f", facet: "C", weight: q(1), lagMonths: q(0) }),
    Edge.parse({ from: "spared", to: "f", facet: "C", weight: q(1), lagMonths: q(0) }),
  ];

  it("is exposed in the share of its systems that are, not whenever any one is", () => {
    const { at } = run(nodes, edges, scenario(["x"]));
    const hit = at("hit")?.V.C[60] as number;
    assert.ok(hit > 0.99);
    assert.ok(Math.abs((at("f")?.V.C[60] as number) - hit / 2) < 1e-6);
  });

  it("never sits above the most exposed system it is made of", () => {
    const { at } = run(nodes, edges, scenario(["x"]));
    for (const t of [0, 12, 60, 120])
      assert.ok((at("f")?.any[t] as number) <= (at("hit")?.any[t] as number) + 1e-6);
  });

  it("takes a lone minor dependency at its weight, not as the whole sector", () => {
    const minor = [edges[0], { ...edges[1], weight: q(0.2) }] as Edge[];
    const { at } = run(nodes, minor, scenario(["x"]));
    const hit = at("hit")?.V.C[60] as number;
    assert.ok(Math.abs((at("f")?.V.C[60] as number) - 0.2 * hit) < 1e-6);
  });
});

describe("remediation speed per scope", () => {
  const nodes = [prim("x"), proto("p", ["x"], "any", { replacementMonths: q(24) })];

  it("a patch-speed scope recovers faster than the same break as a migration", () => {
    const fast = scenario(["x"]);
    (fast.scopes[0] as Scenario["scopes"][number]).remediation = q(0.1);
    const slow = run(nodes, [], scenario(["x"])).at("p")?.E.C as Float32Array;
    const quick = run(nodes, [], fast).at("p")?.E.C as Float32Array;
    assert.ok((quick[12] as number) < (slow[12] as number) - 0.2);
    assert.equal(quick[0], slow[0], "and is no less exposed when the fix starts");
  });
});

describe("the recorded past", () => {
  const nodes = (repl?: number) => [
    prim("x"),
    proto("p", ["x"], "any", repl ? { replacementMonths: q(repl) } : {}),
  ];

  it("exposes traffic recorded before a confidentiality break", () => {
    const { at } = run(nodes(), [], scenario(["x"], true));
    assert.ok((at("p")?.past as number) > 0.99);
  });

  it("is zero for a scenario without one", () => {
    const { at } = run(nodes(), [], scenario(["x"], false));
    assert.equal(at("p")?.past, 0);
  });

  it("is beyond remediation", () => {
    const slow = run(nodes(), [], scenario(["x"], true)).at("p")?.past;
    const fast = run(nodes(1), [], scenario(["x"], true)).at("p")?.past;
    assert.equal(fast, slow);
  });
});

describe("exploitation", () => {
  it("is limited to the holder's breadth while the break is secret, and widens once it is public", () => {
    const { out } = run([prim("x"), proto("p", ["x"], "any")], [], scenario(["x"]), {
      publicMonth: 24,
      fixMonth: 24,
      adversaryMonth: 0,
    });
    const path = real.paths.find((p) => p.id === PATH);
    assert.ok(path);
    const breadth = central.q(path.secretBreadth);
    assert.ok(Math.abs((out.X[12] as number) - breadth) < 1e-6);
    assert.ok((out.X[60] as number) > (out.X[12] as number));
    assert.ok(out.X.every((x) => x >= 0 && x <= 1));
  });
});
