import type { Dataset } from "@tephra/core/schema";

/** The slice of the dataset the browser runs the models on. */
export type ModelData = Pick<
  Dataset,
  "nodes" | "edges" | "scenarios" | "paths" | "actors" | "channels" | "assumptions"
>;

/** A full Dataset for core's functions, with empty prose collections. */
export function asDataset(m: ModelData): Dataset {
  return {
    manifest: {
      name: "tephra",
      version: "0.0.0",
      schemaVersion: "0",
      updated: "2026",
      license: "",
      changes: [],
    },
    sources: [],
    facts: [],
    cases: [],
    assets: { nodes: [], summary: [], exposures: [], responses: [], precedents: [], facts: [] },
    ...m,
  };
}
