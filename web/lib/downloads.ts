import "server-only";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { root } from "@tephra/core/load";
import { data } from "./data";

/** The downloadable files: every collection as JSON, and the whole dataset in one file. */
export const COLLECTIONS = {
  "dataset.json": { label: "Everything", note: "Every collection below in one file." },
  "manifest.json": { label: "Manifest", note: "Version, schema version, license and change log." },
  "sources.json": { label: "Sources", note: "Every source with its verbatim quotes." },
  "facts.json": {
    label: "Facts",
    note: "Every documented fact and estimate, with source and quote.",
  },
  "nodes.json": {
    label: "Nodes",
    note: "The dependency graph's nodes, with their configuration mixes.",
  },
  "edges.json": { label: "Edges", note: "Dependencies between nodes, with strength and lag." },
  "scenarios.json": { label: "Scenarios", note: "The breaks, their scopes and capacities." },
  "assumptions.json": {
    label: "Assumptions",
    note: "The shared assumptions, with ranges and bases.",
  },
  "actors.json": { label: "Actors", note: "Who can learn of a break." },
  "channels.json": { label: "Channels", note: "How knowledge moves between actors." },
  "paths.json": { label: "Paths", note: "Who finds the break first." },
  "cases.json": { label: "Cases", note: "The historical record, with dated events." },
  "assets.json": { label: "Assets", note: "Digital-asset exposures and responses." },
} as const;

export type Collection = keyof typeof COLLECTIONS;

export function collection(name: Collection): unknown {
  const d = data();
  switch (name) {
    case "dataset.json":
      return d;
    case "manifest.json":
      return d.manifest;
    case "sources.json":
      return d.sources;
    case "facts.json":
      return d.facts;
    case "nodes.json":
      return d.nodes;
    case "edges.json":
      return d.edges;
    case "scenarios.json":
      return d.scenarios;
    case "assumptions.json":
      return d.assumptions;
    case "actors.json":
      return d.actors;
    case "channels.json":
      return d.channels;
    case "paths.json":
      return d.paths;
    case "cases.json":
      return d.cases;
    case "assets.json":
      return d.assets;
  }
}

export function schemas(): string[] {
  return readdirSync(join(root(), "schema"))
    .filter((f) => f.endsWith(".schema.json"))
    .sort();
}

export function schemaText(file: string): string {
  return readFileSync(join(root(), "schema", file), "utf8");
}
