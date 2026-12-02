/**
 * The checker against the real dataset: it passes as committed, and it catches the mistakes it
 * exists to catch when one is planted in a copy.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { check, citations } from "../src/check.ts";
import { load } from "../src/load.ts";
import type { Dataset, Quantity } from "../src/schema.ts";

const real = load();
const copy = (): Dataset => structuredClone(real);

/** Every quantity object anywhere in a value, with a way to reach it. */
function quantities(v: unknown, out: Quantity[] = []): Quantity[] {
  if (Array.isArray(v)) for (const x of v) quantities(x, out);
  else if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    if (o.kind === "record" || o.kind === "assumption" || o.kind === "ref") out.push(o as Quantity);
    for (const x of Object.values(o)) quantities(x, out);
  }
  return out;
}

describe("check", () => {
  it("passes the committed dataset", () => {
    assert.deepEqual(check(real), []);
  });

  it("catches a record whose value drifted from its fact", () => {
    const d = copy();
    const rec = quantities([d.nodes, d.edges, d.scenarios, d.channels]).find(
      (q) => q.kind === "record",
    );
    assert.ok(rec && rec.kind === "record", "the dataset has at least one record quantity");
    rec.value += 1;
    const problems = check(d);
    assert.ok(
      problems.some((p) => p.message.includes(rec.fact)),
      JSON.stringify(problems),
    );
  });

  it("catches a citation of a source that does not exist", () => {
    const d = copy();
    const s = d.scenarios[0];
    assert.ok(s);
    s.narrative[0] = `${s.narrative[0]} [@no-such-source-anywhere]`;
    assert.ok(check(d).some((p) => p.message.includes("no-such-source-anywhere")));
  });

  it("catches an edge to a node that does not exist", () => {
    const d = copy();
    const e = d.edges[0];
    assert.ok(e);
    e.to = "no-such-node";
    assert.ok(check(d).some((p) => p.message.includes("no-such-node")));
  });

  it("catches a second edge carrying the same failure between the same pair", () => {
    const d = copy();
    const e = d.edges.find((x) => !x.as);
    assert.ok(e);
    d.edges.push(structuredClone(e));
    assert.ok(check(d).some((p) => p.message.includes("duplicates another")));
  });

  it("allows a forgery edge beside a secrecy edge between the same pair", () => {
    const d = copy();
    const e = d.edges.find(
      (x) =>
        x.facet === "A" &&
        !x.as &&
        !d.edges.some((y) => y.from === x.from && y.to === x.to && y.as === "C"),
    );
    assert.ok(e);
    d.edges.push({ ...structuredClone(e), as: "C" });
    const before = new Set(check(copy()).map((p) => p.message));
    assert.deepEqual(
      check(d).filter((p) => !before.has(p.message)),
      [],
    );
  });

  it("catches a dependency cycle", () => {
    const d = copy();
    const e = d.edges[0];
    assert.ok(e);
    d.edges.push({ ...structuredClone(e), from: e.to, to: e.from });
    assert.ok(check(d).length > 0);
  });

  it("reads every key out of a multi-source citation", () => {
    assert.deepEqual(citations("a [@one; @two] b [@three]"), ["one", "two", "three"]);
  });
});
