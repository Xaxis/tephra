import type { FalloutResult, Graph } from "@tephra/core/fallout";
import type { FieldRun } from "../components/field/types";

/** The fallout model's central run, shaped for drawing. */
export function toFieldRun(g: Graph, r: FalloutResult): FieldRun {
  const origins = new Set<string>();
  const scenario = g.data.scenarios.find((s) => s.id === r.params.scenario);
  const scope = scenario?.scopes.find((s) => s.id === r.params.scope);
  for (const b of scope?.breaks ?? []) origins.add(b.node);
  return {
    key: `${r.params.scenario}/${r.params.scope}/${r.params.path}/${r.params.year}/${JSON.stringify(r.params.overrides)}`,
    months: r.base.X.length,
    EC: r.base.nodes.map((n) => n.E.C),
    EA: r.base.nodes.map((n) => n.E.A),
    V: r.base.nodes.map((n) => {
      const v = new Float32Array(n.V.C.length);
      for (let t = 0; t < v.length; t++)
        v[t] = 1 - (1 - (n.V.C[t] as number)) * (1 - (n.V.A[t] as number));
      return v;
    }),
    R: r.base.nodes.map((n) => n.R),
    X: r.base.X,
    origins: g.nodes.flatMap((n, i) => (origins.has(n.id) ? [i] : [])),
    arrival: r.summaries.map((s) => s.arrival),
    peak: r.summaries.map((s) => s.peak),
    publicMonth: r.base.publicMonth,
    fixMonth: r.base.fixMonth,
  };
}
