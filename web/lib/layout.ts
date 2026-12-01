/**
 * Where every node sits on the field: a disc seen from above. Rings are the six strata, from the
 * primitives at the vent outward to society; wedges are the five domains. Pure and deterministic,
 * shared by the SVG field, the 3D engine and the server render.
 *
 * Wedges are sized by how many nodes each domain holds in its busiest ring, so crowded domains get
 * room. Within a wedge and ring, nodes are ordered by the mean angle of what they depend on
 * (barycentric ordering), which keeps dependency lines short and uncrossed. Primitives sit on the
 * innermost ring, each placed near the domains it feeds most.
 */
import { DOMAINS as ALL, type Domain, RING_NAMES } from "@tephra/core/names";

const round = (v: number) => Math.round(v * 1e4) / 1e4;

export const DOMAINS: Domain[] = [...ALL];
export const RADII = [1.15, 2.35, 3.6, 4.85, 6.0, 7.0] as const;
export const RING_LABELS = RING_NAMES;

export interface LayoutNode {
  id: string;
  ring: number;
  domain: Domain | null;
}
export interface LayoutEdge {
  from: string;
  to: string;
}

export interface Placed {
  id: string;
  ring: number;
  angle: number;
  x: number;
  /** Ground-plane depth (z in 3D, y in SVG). */
  z: number;
}

export interface Wedge {
  domain: Domain;
  start: number;
  end: number;
  mid: number;
}

export interface Layout {
  nodes: Placed[];
  index: Map<string, number>;
  wedges: Wedge[];
}

const TAU = Math.PI * 2;
/** The first wedge starts here (radians, measured from +x toward +z), so "internet" sits at the top. */
const START = -Math.PI / 2 - 0.62;

function circMean(angles: number[]): number | null {
  if (!angles.length) return null;
  let sx = 0;
  let sy = 0;
  for (const a of angles) {
    sx += Math.cos(a);
    sy += Math.sin(a);
  }
  if (Math.abs(sx) < 1e-9 && Math.abs(sy) < 1e-9) return null;
  return Math.atan2(sy, sx);
}

/** a relative to `from`, in [0, 2pi). */
function rel(a: number, from: number): number {
  return (((a - from) % TAU) + TAU) % TAU;
}

export function layout(nodes: LayoutNode[], edges: LayoutEdge[]): Layout {
  // Wedge sizes: the busiest ring of each domain, plus a floor so no wedge is a sliver.
  const counts = new Map<Domain, number>();
  for (const d of DOMAINS) {
    let most = 0;
    for (let r = 1; r <= 5; r++) {
      const c = nodes.filter((n) => n.domain === d && n.ring === r).length;
      // Outer rings have more room per node, so weight inner rings' crowding more.
      most = Math.max(most, c * (RADII[5] / RADII[r as 1]));
    }
    counts.set(d, most + 2.5);
  }
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  const wedges: Wedge[] = [];
  let at = START;
  for (const d of DOMAINS) {
    const span = (TAU * (counts.get(d) as number)) / total;
    wedges.push({ domain: d, start: at, end: at + span, mid: at + span / 2 });
    at += span;
  }
  const wedgeOf = new Map(wedges.map((w) => [w.domain, w]));

  const deps = new Map<string, string[]>();
  const dependents = new Map<string, string[]>();
  for (const e of edges) {
    deps.set(e.to, [...(deps.get(e.to) ?? []), e.from]);
    dependents.set(e.from, [...(dependents.get(e.from) ?? []), e.to]);
  }

  const angle = new Map<string, number>();
  // First pass: a provisional angle for every domain node (its wedge's middle).
  for (const n of nodes) if (n.domain) angle.set(n.id, (wedgeOf.get(n.domain) as Wedge).mid);

  const placeRing = (r: number, by: "deps" | "dependents") => {
    for (const w of wedges) {
      const group = nodes.filter((n) => n.ring === r && n.domain === w.domain);
      const keyed = group.map((n, i) => {
        const links = (by === "deps" ? deps.get(n.id) : dependents.get(n.id)) ?? [];
        const m = circMean(
          links.map((id) => angle.get(id)).filter((a): a is number => a !== undefined),
        );
        return { n, key: m === null ? rel(w.mid, w.start) : rel(m, w.start), i };
      });
      keyed.sort((a, b) => a.key - b.key || a.i - b.i);
      const span = w.end - w.start;
      const pad = Math.min(0.12, span * 0.08);
      keyed.forEach((k, i) => {
        angle.set(k.n.id, w.start + pad + ((i + 0.5) * (span - 2 * pad)) / keyed.length);
      });
    }
  };

  // Outer rings first by dependents (pulls sectors toward society, systems toward sectors), then
  // inward-to-outward by dependencies, twice, to settle.
  for (const r of [5, 4]) placeRing(r, "deps");
  for (let pass = 0; pass < 2; pass++) {
    for (const r of [1, 2, 3, 4, 5]) placeRing(r, "deps");
    for (const r of [4, 3, 2, 1]) placeRing(r, "dependents");
  }

  // Primitives: evenly around the vent, in the order of the mean angle of what they feed.
  const prims = nodes.filter((n) => n.ring === 0);
  const pk = prims.map((n, i) => {
    // Primitives feed protocols through configurations, not edges; use the caller's edges, which
    // include those links (see field data), falling back to index order.
    const m = circMean(
      (dependents.get(n.id) ?? [])
        .map((id) => angle.get(id))
        .filter((a): a is number => a !== undefined),
    );
    return { n, key: m === null ? i / prims.length : rel(m, START) / TAU, i };
  });
  pk.sort((a, b) => a.key - b.key || a.i - b.i);
  pk.forEach((k, i) => {
    angle.set(k.n.id, START + ((i + 0.5) * TAU) / pk.length);
  });

  const placed: Placed[] = nodes.map((n) => {
    const a = angle.get(n.id) ?? 0;
    const r = RADII[n.ring as 0] ?? 7;
    // Rounded so the server and the browser, whose trig can differ in the last digit, agree.
    return {
      id: n.id,
      ring: n.ring,
      angle: a,
      x: round(r * Math.cos(a)),
      z: round(r * Math.sin(a)),
    };
  });
  return { nodes: placed, index: new Map(placed.map((p, i) => [p.id, i])), wedges };
}
