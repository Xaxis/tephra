/**
 * Tephra's command line.
 *
 *   node core/cli.ts check                      validate data/ and cross-check it
 *   node core/cli.ts schema [--check]           write (or check) schema/*.schema.json
 *   node core/cli.ts model SCENARIO [--scope S] [--path P] [--year Y] [--set id=value ...]
 *   node core/cli.ts channels PATH [--runs N] [--set id=value ...]
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { check, uncited } from "./src/check.ts";
import { BRANCH_LABELS, simulate } from "./src/dissemination.ts";
import { fallout, MONTHS, prepare } from "./src/fallout.ts";
import { DataError, load, root } from "./src/load.ts";
import { SCHEMA_VERSION, SCHEMAS } from "./src/schema.ts";

const [cmd, ...rest] = process.argv.slice(2);
const opt = (name: string) => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 ? rest[i + 1] : undefined;
};
const overrides: Record<string, number> = {};
rest.forEach((a, i) => {
  if (a === "--set") {
    const [k, v] = (rest[i + 1] ?? "").split("=");
    if (k && v !== undefined) overrides[k] = Number(v);
  }
});

function data() {
  try {
    return load();
  } catch (e) {
    if (e instanceof DataError) {
      console.error(`data invalid: ${e.message}`);
      process.exit(1);
    }
    throw e;
  }
}

const pct = (x: number) => `${(x * 100).toFixed(0)}%`;
const mo = (x: number) => (Number.isFinite(x) ? `${x.toFixed(1)} mo` : "never");

switch (cmd) {
  case "check": {
    const d = data();
    const problems = check(d);
    for (const p of problems) console.error(`${p.where}: ${p.message}`);
    const free = uncited(d);
    if (free.length)
      console.warn(
        `note: ${free.length} sources are not cited by any data: ${free.slice(0, 12).join(", ")}${free.length > 12 ? " ..." : ""}`,
      );
    // Schemas on disk must match the code.
    const stale = schemaFiles().filter(([file, text]) => {
      try {
        return readFileSync(file, "utf8") !== text;
      } catch {
        return true;
      }
    });
    for (const [file] of stale)
      console.error(`${path.relative(root(), file)} is stale: run pnpm schema`);
    if (problems.length || stale.length) process.exit(1);
    console.log(
      `data ok: ${d.sources.length} sources, ${d.facts.length} facts, ${d.assumptions.length} assumptions, ${d.nodes.length} nodes, ${d.edges.length} edges, ${d.scenarios.length} scenarios, ${d.actors.length} actors, ${d.channels.length} channels, ${d.paths.length} paths, ${d.cases.length} cases`,
    );
    break;
  }
  case "schema": {
    for (const [file, text] of schemaFiles()) {
      writeFileSync(file, text);
      console.log(`wrote ${path.relative(root(), file)}`);
    }
    break;
  }
  case "model": {
    const d = data();
    const g = prepare(d);
    const scenario =
      rest.find((a) => !a.startsWith("--") && !rest[rest.indexOf(a) - 1]?.startsWith("--")) ??
      d.scenarios[0]?.id;
    if (!scenario) throw new Error("no scenarios");
    const t0 = performance.now();
    const r = fallout(
      g,
      {
        scenario,
        scope: opt("scope"),
        path: opt("path"),
        year: opt("year") ? Number(opt("year")) : undefined,
        overrides,
      },
      { samples: Number(opt("samples") ?? 200) },
    );
    const ms = performance.now() - t0;
    console.log(
      `${r.params.scenario}/${r.params.scope} via ${r.params.path}, break in ${r.params.year} (${r.samples} samples, ${ms.toFixed(0)} ms)`,
    );
    const t = r.timing;
    console.log(
      `public: P50 ${mo(t.publicMonth.p50)} (${pct(t.publicMonth.share)} of runs within 10 years); fix: P50 ${mo(t.fixMonth.p50)}; adversary: P50 ${mo(t.adversaryMonth.p50)}`,
    );
    const rows = r.summaries
      .map((s, i) => ({ s, n: g.nodes[i] }))
      .filter((x) => x.s.peak > 0.001)
      .sort((a, b) => a.s.arrival - b.s.arrival || b.s.peak - a.s.peak);
    for (const { s, n } of rows) {
      console.log(
        `${String(n?.ring)} ${(n?.id ?? "").padEnd(28)} arrive ${mo(s.arrival).padStart(9)}  peak ${pct(s.peak).padStart(4)} @ ${String(s.peakMonth).padStart(3)}  recovered ${mo(s.recovered).padStart(9)}  past ${pct(s.past).padStart(4)}  ${s.recoverability}${s.permanent.length ? ` (permanent: ${s.permanent.join(", ")})` : ""}`,
      );
    }
    if (r.rings) {
      console.log("ring exposure P50 at months 0, 12, 36, 60, 120:");
      r.rings.forEach((b, ring) => {
        console.log(
          `  ring ${ring}: ${[0, 12, 36, 60, MONTHS].map((m) => pct(b.p50[m] ?? 0)).join("  ")}`,
        );
      });
    }
    break;
  }
  case "channels": {
    const d = data();
    const id = rest.find((a) => !a.startsWith("--")) ?? d.paths[0]?.id;
    const p = d.paths.find((x) => x.id === id);
    if (!p) throw new Error(`unknown path ${id}`);
    const { summary: s } = simulate(
      { actors: d.actors, channels: d.channels, assumptions: d.assumptions, path: p, overrides },
      Number(opt("runs") ?? 2000),
    );
    console.log(`${p.id}: ${s.runs} runs`);
    for (const [k, v] of Object.entries(s.branches))
      console.log(`  ${BRANCH_LABELS[k as keyof typeof BRANCH_LABELS].padEnd(30)} ${pct(v)}`);
    const days = (x: number) => (Number.isFinite(x) ? `${x.toFixed(0)} d` : "n/a");
    console.log(
      `  public within 10y ${pct(s.publicDays.share)}: P10 ${days(s.publicDays.p10)}, P50 ${days(s.publicDays.p50)}, P90 ${days(s.publicDays.p90)}`,
    );
    console.log(`  fix within 10y ${pct(s.fixDays.share)}: P50 ${days(s.fixDays.p50)}`);
    console.log(
      `  adversary knows ${pct(s.adversaryDays.share)}: P50 ${days(s.adversaryDays.p50)}; before public ${pct(s.adversaryFirst)}; rediscovered ${pct(s.rediscovered)}`,
    );
    console.log(
      `  window (adversary knows, no fix): P50 ${days(s.windowDays.p50)}, P90 ${days(s.windowDays.p90)}`,
    );
    break;
  }
  default:
    console.error(
      "usage: node core/cli.ts check | schema | model SCENARIO [...] | channels PATH [...]",
    );
    process.exit(2);
}

function schemaFiles(): [string, string][] {
  const dir = path.join(root(), "schema");
  return Object.entries(SCHEMAS).map(([name, s]) => {
    const json = z.toJSONSchema(s as z.ZodType, { io: "input", unrepresentable: "any" }) as Record<
      string,
      unknown
    >;
    const doc = {
      $id: `https://tephra.space/schema/${name}.schema.json`,
      title: `Tephra ${name}`,
      "x-tephra-schema-version": SCHEMA_VERSION,
      ...json,
    };
    return [path.join(dir, `${name}.schema.json`), `${JSON.stringify(doc, null, 2)}\n`];
  });
}
