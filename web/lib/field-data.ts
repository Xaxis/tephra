import "server-only";
import { central } from "@tephra/core/sample";
import type { Dataset } from "@tephra/core/schema";
import type { FieldEdge, FieldGraph } from "../components/field/types";
import { data } from "./data";
import { layout } from "./layout";
import type { ModelData } from "./model-data";

/** Prose and references the browser never shows from model data; the atlas renders them on the server. */
const DROP = new Set([
  "detail",
  "facts",
  "sources",
  "narrative",
  "precedents",
  "note",
  "calibration",
]);

/** Deep copy without prose: drops DROP keys, and the basis of a quantity (not of a shared assumption). */
function lean(v: unknown): unknown {
  if (Array.isArray(v)) return v.map((x) => lean(x));
  if (!v || typeof v !== "object") return v;
  const o = v as Record<string, unknown>;
  const quantity = o.kind === "assumption" || o.kind === "record" || o.kind === "ref";
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(o)) {
    if (DROP.has(k)) continue;
    if (quantity && k === "basis") continue;
    out[k] = lean(x);
  }
  return out;
}

let cachedModel: ModelData | undefined;

/** What the browser needs to run both models: the dataset without long prose and quotes. */
export function modelData(): ModelData {
  if (cachedModel) return cachedModel;
  const d = data();
  cachedModel = {
    nodes: lean(d.nodes),
    edges: lean(d.edges),
    scenarios: lean(d.scenarios),
    paths: lean(d.paths),
    actors: lean(d.actors),
    channels: lean(d.channels),
    assumptions: d.assumptions,
  } as unknown as ModelData;
  return cachedModel;
}

/** The field's layout: explicit edges plus the implicit links from primitives to the protocols
 * whose configurations use them. */
export function fieldGraph(d: Dataset = data()): FieldGraph {
  const assumptions = new Map(d.assumptions.map((a) => [a.id, a]));
  const index = new Map(d.nodes.map((n, i) => [n.id, i]));
  const edges: FieldEdge[] = d.edges.map((e) => ({
    from: index.get(e.from) as number,
    to: index.get(e.to) as number,
    facet: e.facet,
    ...(e.as && e.as !== e.facet ? { as: e.as } : {}),
    w: central(e.weight, assumptions),
  }));
  for (const n of d.nodes) {
    for (const f of ["C", "A"] as const) {
      const share = new Map<string, number>();
      for (const part of n.facets[f] ?? []) {
        const total = part.configs.reduce((s, c) => s + central(c.share, assumptions), 0) || 1;
        for (const c of part.configs) {
          for (const p of c.needs)
            share.set(p, Math.max(share.get(p) ?? 0, central(c.share, assumptions) / total));
        }
      }
      for (const [p, w] of share) {
        edges.push({
          from: index.get(p) as number,
          to: index.get(n.id) as number,
          facet: f,
          w,
          implicit: true,
        });
      }
    }
  }
  const lay = layout(
    d.nodes,
    edges.map((e) => ({ from: d.nodes[e.from]?.id as string, to: d.nodes[e.to]?.id as string })),
  );
  return {
    nodes: d.nodes.map((n, i) => {
      const p = lay.nodes[i] as { x: number; z: number; angle: number };
      return {
        id: n.id,
        label: n.label,
        name: n.name,
        ring: n.ring,
        domain: n.domain,
        kind: n.kind,
        crit: central(n.criticality, assumptions),
        x: round(p.x),
        z: round(p.z),
        angle: round(p.angle),
      };
    }),
    edges: edges.map((e) => ({ ...e, w: round(e.w) })),
    wedges: lay.wedges,
  };
}

const round = (x: number) => Math.round(x * 1000) / 1000;
