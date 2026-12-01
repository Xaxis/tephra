import "server-only";
import { simulate } from "@tephra/core/dissemination";
import { baseRings, type FalloutResult, fallout, type Graph, prepare } from "@tephra/core/fallout";
import type { Scenario } from "@tephra/core/schema";
import type { FieldRun } from "../components/field/types";
import { data } from "./data";
import { toFieldRun } from "./run";

export interface ScenarioStats {
  scenario: Scenario;
  run: FieldRun;
  result: FalloutResult;
  /** Criticality-weighted exposure of the outer ring: its peak and when. */
  societyPeak: number;
  societyPeakMonth: number;
  /** Nodes past the arrival threshold within ten years. */
  reached: number;
  /** Share of simulated discoveries in which a hostile actor knew before the public. */
  adversaryFirst: number;
  /** Median months to public, Infinity if under half the runs go public. */
  publicMonth: number;
}

let graph: Graph | undefined;
export function modelGraph(): Graph {
  graph ??= prepare(data());
  return graph;
}

const cache = new Map<string, ScenarioStats>();

/** The central run of a scenario at its defaults, computed at build time. */
export function scenarioStats(s: Scenario): ScenarioStats {
  const hit = cache.get(s.id);
  if (hit) return hit;
  const g = modelGraph();
  const path = g.data.paths.find((p) => p.id === s.defaultPath);
  if (!path) throw new Error(`scenario ${s.id}: unknown path ${s.defaultPath}`);
  const sim = simulate(
    { actors: g.data.actors, channels: g.data.channels, assumptions: g.data.assumptions, path },
    1000,
    1,
  );
  const result = fallout(g, { scenario: s.id }, { samples: 0, runs: sim.runs });
  const society = baseRings(g, result)[5] as Float32Array;
  let peak = 0;
  let at = 0;
  society.forEach((v, t) => {
    if (v > peak) {
      peak = v;
      at = t;
    }
  });
  const stats: ScenarioStats = {
    scenario: s,
    run: toFieldRun(g, result),
    result,
    societyPeak: peak,
    societyPeakMonth: at,
    reached: result.summaries.filter((x) => Number.isFinite(x.arrival)).length,
    adversaryFirst: sim.summary.adversaryFirst,
    publicMonth:
      sim.summary.publicDays.share >= 0.5
        ? sim.summary.publicDays.p50 / 30.436875
        : Number.POSITIVE_INFINITY,
  };
  cache.set(s.id, stats);
  return stats;
}

export function allScenarioStats(): ScenarioStats[] {
  return data().scenarios.map(scenarioStats);
}
