/**
 * The field in two dimensions, seen straight down. It is the first paint (rendered on the server),
 * the whole field when WebGL is missing, and the view a reader can choose. Colors come from CSS
 * tokens, so it follows the theme without script.
 */
import { DOMAIN_NAMES } from "@tephra/core/names";
import { burnOf, HEAT_TOP } from "../../lib/color";
import { RADII, RING_LABELS } from "../../lib/layout";
import { at, type FieldGraph, type FieldRun } from "./types";

const HEX = Array.from({ length: 6 }, (_, k) => {
  const a = (Math.PI / 3) * k + Math.PI / 6;
  return [Math.cos(a), Math.sin(a)] as const;
});
const SIZE = [0.19, 0.21, 0.22, 0.24, 0.28, 0.32];
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/**
 * A theme-aware fill, the SVG twin of `nodeColor` (lib/color.ts): heat from how hard a node burns
 * (`burnOf`: exposure times exploitation), one of 21 steps up to bright ember (--h2 to --h16 in
 * globals.css), toward violet for forgeries, cooled toward pumice by remediation. Quantized so a
 * page of fields repeats a few short values instead of a long mix per cell.
 */
export function heatFill(burn: number, auth: number, remediated: number): string {
  const k = Math.max(0, Math.min(1, burn));
  const step = Math.round((0.1 + k * (HEAT_TOP - 0.1)) * 20);
  let c = `var(--h${step})`;
  if (k > 0.01 && auth > 0.05) {
    const a = Math.round(Math.min(1, auth) * (0.25 + 0.75 * k) * 5) * 20;
    if (a > 0) c = `color-mix(in oklab,var(--lightning) ${a}%,${c})`;
  }
  if (remediated > 0.01) {
    const r = Math.round(Math.min(0.85, remediated * 0.9) * 5) * 17;
    if (r > 0) c = `color-mix(in oklab,var(--pumice) ${r}%,${c})`;
  }
  return c;
}

/** Width of one label character in field units, at the label's 0.21 font size. */
const CHAR_W = 0.115;
const LABEL_H = 0.26;

/**
 * Which nodes get a label, and where: the selected node and the break's origins first, then the
 * most exposed protocols, systems and society nodes, each placed just outside its node and dropped
 * when it would overlap one already placed. Small maps stay legible instead of stacking names.
 */
function placeLabels(
  graph: FieldGraph,
  exp: (i: number) => number,
  selected: number | null | undefined,
  origins: Set<number>,
  scale: number,
  limit: number,
): { i: number; x: number; y: number }[] {
  const cands = graph.nodes
    .map((nd, i) => {
      const e = exp(i);
      const pri =
        (i === selected ? 100 : 0) + (origins.has(i) ? 50 : 0) + e * 10 + (nd.ring === 5 ? 3 : 0);
      const show = i === selected || origins.has(i) || (nd.ring >= 2 && e >= 0.35) || nd.ring === 5;
      return { i, pri, show };
    })
    .filter((c) => c.show)
    .sort((a, b) => b.pri - a.pri);
  // The domain and ring names are drawn too, so node labels are kept off them.
  const taken: [number, number, number, number][] = [
    ...graph.wedges.map((w): [number, number, number, number] => {
      const x = 7.55 * Math.cos(w.mid);
      const y = 7.55 * Math.sin(w.mid) + 0.1;
      const half = ((DOMAIN_NAMES[w.domain].split(" ")[0]?.length ?? 0) * 0.19) / 2;
      return [x - half, y - 0.22, x + half, y + 0.05];
    }),
    ...RADII.map((r, k): [number, number, number, number] => {
      const half = ((RING_LABELS[k]?.length ?? 0) * 0.13) / 2;
      return [-half, r - 0.24, half, r - 0.03];
    }),
  ];
  const out: { i: number; x: number; y: number }[] = [];
  for (const { i } of cands) {
    if (out.length >= limit) break;
    const nd = graph.nodes[i] as FieldGraph["nodes"][number];
    const r = Math.hypot(nd.x, nd.z) || 1;
    const off = 0.42 * (nd.ring >= 3 ? 1 : -1);
    const x = r3(nd.x + (nd.x / r) * off);
    const y = r3(nd.z + (nd.z / r) * off + 0.08);
    const w = nd.label.length * CHAR_W * scale;
    const box: [number, number, number, number] = [
      x - w / 2,
      y - LABEL_H * scale,
      x + w / 2,
      y + 0.04 * scale,
    ];
    if (taken.some((t) => t[0] < box[2] && t[2] > box[0] && t[1] < box[3] && t[3] > box[1]))
      continue;
    taken.push(box);
    out.push({ i, x, y });
  }
  return out;
}

export interface FieldSVGProps {
  graph: FieldGraph;
  run: FieldRun | null;
  month: number;
  selected?: number | null;
  onSelect?: (i: number | null) => void;
  /** Show node labels (off for thumbnails). */
  labels?: boolean;
  /** Label size as a multiple of the default, for small maps. */
  labelScale?: number;
  /** At most this many labels, the most important first. */
  labelLimit?: number;
  /** Draw dependency lines (off for thumbnails). */
  edges?: boolean;
  className?: string;
  title?: string;
}

export function FieldSVG({
  graph,
  run,
  month,
  selected = null,
  onSelect,
  labels = true,
  labelScale = 1,
  labelLimit = Number.POSITIVE_INFINITY,
  edges = true,
  className,
  title,
}: FieldSVGProps) {
  const n = graph.nodes.length;
  const ec = new Float32Array(n);
  const ea = new Float32Array(n);
  const rem = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    ec[i] = run ? at(run.EC[i] as Float32Array, month) : 0;
    ea[i] = run ? at(run.EA[i] as Float32Array, month) : 0;
    rem[i] = run ? at(run.R[i] as Float32Array, month) : 0;
  }
  const exp = (i: number) => 1 - (1 - (ec[i] as number)) * (1 - (ea[i] as number));
  const X = run ? at(run.X, month) : 0;
  const origins = new Set(run?.origins ?? []);

  return (
    <svg
      className={className ?? "field-svg"}
      viewBox="-8.2 -8.2 16.4 16.4"
      role="img"
      aria-label={
        title ??
        "The field: rings of dependencies from primitives at the center to society at the rim"
      }
    >
      <defs>
        <radialGradient id="ground-fade">
          <stop offset="0.8" stopColor="var(--bg-2)" stopOpacity="1" />
          <stop offset="1" stopColor="var(--bg)" stopOpacity="1" />
        </radialGradient>
      </defs>
      <circle r={7.9} fill="url(#ground-fade)" />
      {/* Ash: where the fallout has landed by now, spreading from each node it reached. */}
      {run &&
        graph.nodes.map((nd, i) => {
          const a = run.arrival[i] as number;
          if (!Number.isFinite(a) || a > month) return null;
          const r = Math.min(1.05, 0.28 + (month - a) / 16);
          const auth = (ea[i] as number) / Math.max(1e-6, (ec[i] as number) + (ea[i] as number));
          return (
            <circle
              key={`ash-${nd.id}`}
              cx={nd.x}
              cy={nd.z}
              r={r3(r)}
              fill={auth > 0.5 ? "var(--lightning)" : "var(--ember)"}
              opacity={r3(0.05 + 0.08 * (run.peak[i] as number))}
            />
          );
        })}
      {RADII.map((r, k) => (
        <circle key={`ring-${k}`} r={r} fill="none" stroke="var(--line-2)" strokeWidth={0.012} />
      ))}
      {graph.wedges.map((w) => (
        <line
          key={`wedge-${w.domain}`}
          x1={r3(1.7 * Math.cos(w.start))}
          y1={r3(1.7 * Math.sin(w.start))}
          x2={r3(7.9 * Math.cos(w.start))}
          y2={r3(7.9 * Math.sin(w.start))}
          stroke="var(--line-2)"
          strokeWidth={0.012}
        />
      ))}
      {edges &&
        graph.edges.map((e, k) => {
          const a = graph.nodes[e.from];
          const b = graph.nodes[e.to];
          if (!a || !b) return null;
          const src = e.facet === "C" ? (ec[e.from] as number) : (ea[e.from] as number);
          const live = Math.min(1, src * e.w);
          const sel = selected !== null && (e.from === selected || e.to === selected);
          const mx = (a.x + b.x) / 2;
          const mz = (a.z + b.z) / 2;
          return (
            <path
              key={`e-${k}`}
              d={`M${a.x} ${a.z}Q${r3(mx * 1.04)} ${r3(mz * 1.04)} ${b.x} ${b.z}`}
              fill="none"
              stroke={
                live > 0.05 || sel
                  ? e.facet === "C"
                    ? "var(--ember)"
                    : "var(--lightning)"
                  : "var(--ink-4)"
              }
              strokeOpacity={r3(
                (e.implicit ? 0.12 : 0.18) + 0.6 * live * (0.4 + 0.6 * X) + (sel ? 0.4 : 0),
              )}
              strokeWidth={r3(0.014 + 0.03 * live + (sel ? 0.012 : 0))}
            />
          );
        })}
      {graph.nodes.map((nd, i) => {
        const e = exp(i);
        const s = (SIZE[nd.ring] ?? 0.22) * (0.82 + 0.18 * (nd.crit / 5)) * (1 + e * 0.35);
        const pts = HEX.map(([cx, cy]) => `${r3(nd.x + cx * s)},${r3(nd.z + cy * s)}`).join(" ");
        const auth = (ea[i] as number) / Math.max(1e-6, (ec[i] as number) + (ea[i] as number));
        const isSel = i === selected;
        return (
          // biome-ignore lint/a11y/noStaticElementInteractions: an SVG shape cannot be a <button>; it takes a role and key handling when selectable
          <polygon
            key={nd.id}
            points={pts}
            fill={heatFill(burnOf(e, X), auth, (rem[i] as number) * (e > 0.01 || run ? 1 : 0))}
            stroke={isSel ? "var(--ink)" : origins.has(i) ? "var(--ember)" : "var(--bg)"}
            strokeWidth={isSel ? 0.06 : 0.025}
            role={onSelect ? "button" : undefined}
            tabIndex={onSelect ? 0 : undefined}
            aria-label={onSelect ? `${nd.name}: ${Math.round(e * 100)}% exposed` : undefined}
            style={onSelect ? { cursor: "pointer" } : undefined}
            onClick={onSelect ? () => onSelect(isSel ? null : i) : undefined}
            onKeyDown={
              onSelect
                ? (ev) => {
                    if (ev.key === "Enter" || ev.key === " ") {
                      ev.preventDefault();
                      onSelect(isSel ? null : i);
                    }
                  }
                : undefined
            }
          >
            {(labels || onSelect) && <title>{`${nd.name}: ${Math.round(e * 100)}% exposed`}</title>}
          </polygon>
        );
      })}
      {labels &&
        placeLabels(graph, exp, selected, origins, labelScale, labelLimit).map(({ i, x, y }) => {
          const nd = graph.nodes[i] as FieldGraph["nodes"][number];
          return (
            <text
              key={`l-${nd.id}`}
              x={x}
              y={y}
              textAnchor="middle"
              className="field-svg-label"
              style={
                labelScale === 1
                  ? undefined
                  : { fontSize: `${0.21 * labelScale}px`, strokeWidth: `${0.06 * labelScale}px` }
              }
              fill={i === selected ? "var(--ink)" : "var(--ink-2)"}
            >
              {nd.label}
            </text>
          );
        })}
      {labels &&
        graph.wedges.map((w) => (
          <text
            key={`d-${w.domain}`}
            x={r3(7.55 * Math.cos(w.mid))}
            y={r3(7.55 * Math.sin(w.mid) + 0.1)}
            textAnchor="middle"
            className="field-svg-domain"
          >
            {DOMAIN_NAMES[w.domain].split(" ")[0]?.toUpperCase()}
          </text>
        ))}
      {labels &&
        RADII.map((r, k) => (
          <text key={`rl-${k}`} x={0} y={r - 0.08} textAnchor="middle" className="field-svg-ring">
            {RING_LABELS[k]}
          </text>
        ))}
    </svg>
  );
}
