"use client";
/**
 * The home page's field: the first scenario erupting on a slow loop. Runs the fallout model in the
 * browser at the scenario's defaults; with reduced motion it holds one telling moment.
 */
import { useEffect, useMemo, useState } from "react";
import type { ModelData } from "../lib/model-data";
import { toFieldRun } from "../lib/run";
import { HERO_END_MONTH } from "../lib/site";
import { useFallout } from "../lib/use-fallout";
import { Field } from "./field/Field";
import type { FieldGraph } from "./field/types";

const HOLD = 48;
/** Where the hero copy overlaps the field on wide screens: no labels left of this share. */
const CLEAR_LEFT = 0.34;
const LOOP_SECONDS = 22;

export function HeroField({
  model,
  graph,
  scenario,
}: {
  model: ModelData;
  graph: FieldGraph;
  scenario: string;
}) {
  const params = useMemo(() => ({ scenario }), [scenario]);
  const { graph: g, base } = useFallout(model, params, false);
  const run = useMemo(() => toFieldRun(g, base), [g, base]);
  const [month, setMonth] = useState(HOLD);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      // Erupt over the first part of the loop, then rest on the aftermath.
      const k = ((now - t0) / 1000 / LOOP_SECONDS) % 1;
      const m = k < 0.7 ? (k / 0.7) ** 1.6 * HERO_END_MONTH : HERO_END_MONTH;
      setMonth(m);
      raf = requestAnimationFrame(tick);
    };
    setMonth(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <Field
      graph={graph}
      run={run}
      month={month}
      selected={null}
      quiet
      autoRotate
      labelInset={CLEAR_LEFT}
    />
  );
}
