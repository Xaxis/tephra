/**
 * The prose resolver and number formats every page uses: citations become chips, facts are filled
 * in with their recorded value, and nothing unresolved reaches a reader as raw syntax.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Fact, Source } from "@tephra/core/schema";
import { duration, pct } from "../lib/format.ts";
import { factText, parse, plainText, sourceLabel } from "../lib/prose.ts";

const source = {
  id: "nist-2024",
  title: "A standard",
  publisher: "NIST",
  date: "2024-08-13",
  url: "https://example.org/fips",
  kind: "standard",
  accessed: "2026-12-01",
  quotes: [],
} as unknown as Source;
const fact = {
  id: "share-x",
  claim: "Share of X",
  value: 45.2,
  unit: "%",
  kind: "documented",
  sources: ["nist-2024"],
  quote: "45.2%",
} as unknown as Fact;
const sources = new Map([[source.id, source]]);
const facts = new Map([[fact.id, fact]]);

describe("parse", () => {
  it("turns a citation into a chip with the source's short label", () => {
    const p = parse("Broken [@nist-2024].", sources, facts);
    const cite = p.find((s) => s.t === "cite");
    assert.ok(cite && cite.t === "cite");
    assert.deepEqual(cite.refs, [{ id: "nist-2024", label: "NIST 2024", title: "A standard" }]);
  });

  it("fills a fact template with the recorded value and unit", () => {
    const p = parse("Reached {share-x} of hosts.", sources, facts);
    const f = p.find((s) => s.t === "fact");
    assert.ok(f && f.t === "fact");
    assert.equal(f.s, "45.2%");
  });

  it("keeps the text around tokens in order", () => {
    const p = parse("a *b* c", sources, facts);
    assert.deepEqual(
      p.map((s) => ("s" in s ? s.s : "")),
      ["a ", "b", " c"],
    );
  });

  it("leaves no raw syntax in the text it returns", () => {
    const p = parse("x [@nist-2024; @nist-2024] y {share-x} z [#share-x]", sources, facts);
    const text = p.map((s) => ("s" in s ? s.s : "")).join("");
    assert.doesNotMatch(text, /\[@|\[#|\{share/);
  });

  it("joins citations with only space between them into one group, held against the word", () => {
    const p = parse("Broken [@nist-2024] [@nist-2024]; then fixed.", sources, facts);
    assert.deepEqual(
      p.map((s) => s.t),
      ["text", "cite", "text"],
    );
    assert.equal(p[0]?.t === "text" && p[0].s, "Broken");
    assert.equal(p[1]?.t === "cite" && p[1].refs.length, 2);
  });

  it("marks a fact behind a stated number without printing its value again", () => {
    const p = parse("About 45% of hosts [#share-x] were exposed.", sources, facts);
    const mark = p.find((s) => s.t === "mark");
    assert.ok(mark && mark.t === "mark");
    assert.equal(mark.id, "share-x");
    assert.equal(plainText(p), "About 45% of hosts were exposed.");
  });
});

describe("factText", () => {
  const f = (value: number | null, unit: string) =>
    ({ ...fact, value, unit, claim: "The claim." }) as unknown as Fact;

  it("writes a share as a percentage, keeping the rest of its unit", () => {
    assert.equal(factText(f(0.73, "share patched in 1 month")), "73% patched in 1 month");
    assert.equal(factText(f(0.452, "fraction")), "45.2%");
  });

  it("prints a year bare and money with its sign", () => {
    assert.equal(factText(f(2035, "year")), "2035");
    assert.equal(factText(f(75600, "USD")), "$75,600");
  });

  it("reads a long span of days in years too", () => {
    assert.equal(factText(f(2232, "days")), "2,232 days (6.1 years)");
    assert.equal(factText(f(59, "days")), "59 days");
  });

  it("falls back to the claim when there is no number", () => {
    assert.equal(factText(f(null, "")), "The claim.");
  });
});

describe("formats", () => {
  it("names durations the way a reader would say them", () => {
    assert.equal(duration(0.25), "1 wk");
    assert.equal(duration(5), "5 mo");
    assert.equal(duration(30), "2.5 yr");
    assert.equal(duration(Number.POSITIVE_INFINITY), "never");
  });

  it("writes shares as percentages and refuses non-numbers", () => {
    assert.equal(pct(0.452), "45%");
    assert.equal(pct(Number.NaN), "n/a");
  });

  it("labels a source by publisher and year", () => {
    assert.equal(sourceLabel(source), "NIST 2024");
  });
});
