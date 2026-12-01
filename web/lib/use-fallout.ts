"use client";
/**
 * Runs the fallout model in the browser. The central run comes back at once (a few milliseconds)
 * and drives the field; the Monte Carlo bands follow a moment later, computed in small slices so
 * the page never stalls. Dissemination runs are cached per path and parameter set.
 */
import type { DisseminationRun } from "@tephra/core/dissemination";
import { simulate } from "@tephra/core/dissemination";
import {
  type FalloutParams,
  type FalloutResult,
  fallout,
  type Graph,
  prepare,
} from "@tephra/core/fallout";
import { useEffect, useMemo, useRef, useState } from "react";
import { asDataset, type ModelData } from "./model-data";

export const BAND_SAMPLES = 120;

const graphs = new WeakMap<ModelData, Graph>();
export function graphFor(m: ModelData): Graph {
  let g = graphs.get(m);
  if (!g) {
    g = prepare(asDataset(m));
    graphs.set(m, g);
  }
  return g;
}

const runCache = new Map<string, DisseminationRun[]>();
export function runsFor(
  g: Graph,
  pathId: string,
  overrides: Record<string, number>,
  n = 400,
): DisseminationRun[] {
  // Only dissemination assumptions change these runs.
  const relevant = Object.entries(overrides)
    .filter(([k]) => g.data.assumptions.find((a) => a.id === k)?.group === "dissemination")
    .sort();
  const key = `${pathId}|${JSON.stringify(relevant)}|${n}`;
  let runs = runCache.get(key);
  if (!runs) {
    const path = g.data.paths.find((p) => p.id === pathId);
    if (!path) throw new Error(`unknown path ${pathId}`);
    runs = simulate(
      {
        actors: g.data.actors,
        channels: g.data.channels,
        assumptions: g.data.assumptions,
        path,
        overrides,
      },
      n,
      1,
    ).runs;
    if (runCache.size > 40) runCache.clear();
    runCache.set(key, runs);
  }
  return runs;
}

export function useFallout(model: ModelData, params: FalloutParams, withBands = true) {
  const g = useMemo(() => graphFor(model), [model]);
  const key = JSON.stringify(params);
  const { base, adversaryFirst } = useMemo(() => {
    const p = JSON.parse(key) as FalloutParams;
    const scenario = g.data.scenarios.find((s) => s.id === p.scenario);
    const runs = runsFor(g, p.path ?? scenario?.defaultPath ?? "open", p.overrides ?? {});
    return {
      base: fallout(g, p, { samples: 0, runs }),
      adversaryFirst: runs.filter((r) => r.adversaryFirst).length / Math.max(1, runs.length),
    };
  }, [g, key]);
  const [bands, setBands] = useState<{ key: string; result: FalloutResult } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    clearTimeout(timer.current);
    if (!withBands) return;
    timer.current = setTimeout(() => {
      const p = JSON.parse(key) as FalloutParams;
      const scenario = g.data.scenarios.find((s) => s.id === p.scenario);
      const runs = runsFor(g, p.path ?? scenario?.defaultPath ?? "open", p.overrides ?? {});
      const result = fallout(g, p, { samples: BAND_SAMPLES, runs });
      setBands({ key, result });
    }, 220);
    return () => clearTimeout(timer.current);
  }, [g, key, withBands]);
  return { graph: g, base, adversaryFirst, banded: bands?.key === key ? bands.result : null };
}
