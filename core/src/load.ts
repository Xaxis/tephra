/**
 * Reads data/ from disk and validates it. Node only; the rest of core is browser-safe.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  Actor,
  Assets,
  Assumption,
  Case,
  Channel,
  type Dataset,
  Edge,
  Fact,
  Manifest,
  Node,
  Path,
  Scenario,
  Source,
} from "./schema.ts";

/**
 * The workspace root: the nearest folder with pnpm-workspace.yaml above this file, or above the
 * working directory when a bundler has moved this file (Next's server build does).
 */
export function root(): string {
  let dir = import.meta.dirname ?? process.cwd();
  for (;;) {
    if (existsSync(path.join(dir, "pnpm-workspace.yaml"))) return dir;
    const up = path.dirname(dir);
    if (up === dir) throw new Error("no pnpm-workspace.yaml above core/");
    dir = up;
  }
}

export class DataError extends Error {}

function readJson(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    throw new DataError(`${file}: ${(e as Error).message}`);
  }
}

function parse<T>(schema: z.ZodType<T>, value: unknown, where: string): T {
  const r = schema.safeParse(value);
  if (!r.success) {
    const issues = r.error.issues
      .slice(0, 8)
      .map((i) => `  ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new DataError(`${where}\n${issues}`);
  }
  return r.data;
}

function list<T>(schema: z.ZodType<T>, file: string): T[] {
  return parse(z.array(schema), readJson(file), path.relative(root(), file));
}

function dir<T>(schema: z.ZodType<T>, folder: string): T[] {
  if (!existsSync(folder)) return [];
  const out: T[] = [];
  for (const f of readdirSync(folder).sort()) {
    if (!f.endsWith(".json")) continue;
    const file = path.join(folder, f);
    const v = readJson(file);
    if (Array.isArray(v)) out.push(...parse(z.array(schema), v, path.relative(root(), file)));
    else out.push(parse(schema, v, path.relative(root(), file)));
  }
  return out;
}

/** Loads and validates every file in data/. Cross-references are checked in check.ts. */
export function load(dataDir = path.join(root(), "data")): Dataset {
  const d = (f: string) => path.join(dataDir, f);
  const facts = parse(
    z.object({ facts: z.array(Fact) }),
    readJson(d("facts.json")),
    "data/facts.json",
  ).facts;
  return {
    manifest: parse(Manifest, readJson(d("manifest.json")), "data/manifest.json"),
    sources: list(Source, d("sources.json")),
    facts,
    assumptions: list(Assumption, d("assumptions.json")),
    nodes: dir(Node, d("nodes")),
    edges: list(Edge, d("edges.json")),
    scenarios: dir(Scenario, d("scenarios")),
    actors: list(Actor, d("actors.json")),
    channels: list(Channel, d("channels.json")),
    paths: list(Path, d("paths.json")),
    cases: dir(Case, d("cases")),
    assets: parse(Assets, readJson(d("assets.json")), "data/assets.json"),
  };
}
