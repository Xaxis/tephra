"use client";
/**
 * The field on a page: the SVG version first, upgraded to the 3D engine when WebGL is available and
 * the reader has not chosen 2D. Labels for the 3D view are DOM elements positioned each frame, with
 * a greedy pass so they never overlap: the selected node first, then the broken primitives, then the
 * most exposed and most critical.
 */
import { useEffect, useRef, useState } from "react";
import { RADII, RING_LABELS } from "../../lib/layout";
import type { FieldEngine } from "./engine";
import { FieldSVG } from "./FieldSVG";
import { at, type FieldGraph, type FieldRun } from "./types";

export interface FieldProps {
  graph: FieldGraph;
  run: FieldRun | null;
  month: number;
  selected: number | null;
  onSelect?: (i: number | null) => void;
  /** "auto": 3D when possible. */
  mode?: "auto" | "2d";
  /** Fewer labels and no ring names (the home page hero). */
  quiet?: boolean;
  /** No node labels left of this share of the width when the page is wide (copy overlaps it). */
  labelInset?: number;
  /** For the 2D map: label size as a multiple of the default, and at most this many labels. */
  labelScale?: number;
  labelLimit?: number;
  onMode?: (m: "3d" | "2d") => void;
  autoRotate?: boolean;
}

export function Field({
  graph,
  run,
  month,
  selected,
  onSelect,
  mode = "auto",
  quiet,
  labelInset = 0,
  labelScale,
  labelLimit,
  onMode,
  autoRotate = true,
}: FieldProps) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<FieldEngine | null>(null);
  const [live, setLive] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const state = useRef({
    run,
    month,
    selected,
    hover: null as number | null,
    quiet,
    graph,
    labelInset,
  });
  state.current = { run, month, selected, hover, quiet, graph, labelInset };
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  // Start or stop the engine.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the engine lives for the mode
  useEffect(() => {
    if (mode === "2d") {
      onMode?.("2d");
      return;
    }
    let cancelled = false;
    let engine: FieldEngine | null = null;
    let ro: ResizeObserver | null = null;
    let io: IntersectionObserver | null = null;
    const onTheme = () => engine?.setTheme();
    (async () => {
      const mod = await import("./engine");
      if (cancelled || !canvas.current) return;
      if (!mod.webglAvailable()) {
        onMode?.("2d");
        return;
      }
      const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
      try {
        engine = new mod.FieldEngine(canvas.current, {
          reducedMotion,
          onPick: (i) => onSelectRef.current?.(i),
          onHover: (i) => setHover(i),
          onFrame: () => placeLabels(),
        });
      } catch {
        onMode?.("2d");
        return;
      }
      engineRef.current = engine;
      engine.setGraph(state.current.graph);
      if (state.current.run) engine.setRun(state.current.run);
      engine.setMonth(state.current.month);
      engine.setSelected(state.current.selected);
      ro = new ResizeObserver(() => engine?.resize());
      if (host.current) ro.observe(host.current);
      io = new IntersectionObserver(([e]) => engine?.setVisible(!!e?.isIntersecting));
      if (host.current) io.observe(host.current);
      window.addEventListener("tephra-theme", onTheme);
      setLive(true);
      onMode?.("3d");
    })();
    return () => {
      cancelled = true;
      ro?.disconnect();
      io?.disconnect();
      window.removeEventListener("tephra-theme", onTheme);
      engine?.dispose();
      engineRef.current = null;
      setLive(false);
    };
  }, [mode]);

  useEffect(() => {
    engineRef.current?.setGraph(graph);
  }, [graph]);
  useEffect(() => {
    if (run) engineRef.current?.setRun(run);
  }, [run]);
  useEffect(() => {
    engineRef.current?.setMonth(month);
  }, [month]);
  useEffect(() => {
    engineRef.current?.setSelected(selected);
  }, [selected]);
  useEffect(() => {
    engineRef.current?.setAutoRotate(autoRotate && selected === null);
  }, [autoRotate, selected]);

  // Labels: positioned in place, without React renders, on every drawn frame.
  const placeLabels = () => {
    const e = engineRef.current;
    const box = labelsRef.current;
    if (!e || !box) return;
    const { run: r, month: m, selected: sel, hover: hv, quiet: q, graph: g } = state.current;
    const els = box.querySelectorAll<HTMLElement>("[data-node]");
    const rect = box.getBoundingClientRect();
    const clear = window.innerWidth > 900 ? rect.width * state.current.labelInset : 0;
    const pt = { x: 0, y: 0, depth: 0 };
    const origins = new Set(r?.origins ?? []);
    const cands: { i: number; pri: number; x: number; y: number }[] = [];
    g.nodes.forEach((n, i) => {
      const ex = r
        ? 1 - (1 - at(r.EC[i] as Float32Array, m)) * (1 - at(r.EA[i] as Float32Array, m))
        : 0;
      let pri = ex * n.crit;
      if (n.ring === 5) pri += 2;
      if (origins.has(i)) pri += 30;
      if (i === hv) pri += 80;
      if (i === sel) pri += 100;
      if (q && pri < 4) return;
      if (!e.project(i, pt)) return;
      cands.push({ i, pri, x: pt.x, y: pt.y });
    });
    cands.sort((a, b) => b.pri - a.pri);
    // Overlays on the stage (the legend, the view switch) mark themselves data-label-avoid.
    const taken: { x0: number; y0: number; x1: number; y1: number }[] = [];
    const stage = box.closest("section") ?? box.parentElement;
    for (const el of stage?.querySelectorAll<HTMLElement>("[data-label-avoid]") ?? []) {
      const r2 = el.getBoundingClientRect();
      if (!r2.width) continue;
      taken.push({
        x0: r2.left - rect.left - 4,
        y0: r2.top - rect.top - 4,
        x1: r2.right - rect.left + 4,
        y1: r2.bottom - rect.top + 4,
      });
    }
    const show = new Map<number, { x: number; y: number }>();
    const max = q ? 10 : rect.width < 640 ? 14 : 30;
    for (const c of cands) {
      if (show.size >= max) break;
      const w = (g.nodes[c.i]?.label.length ?? 8) * 6.4 + 14;
      const box2 = { x0: c.x - w / 2, y0: c.y - 24, x1: c.x + w / 2, y1: c.y - 4 };
      if (box2.x0 < 4 + clear || box2.x1 > rect.width - 4 || box2.y0 < 4) continue;
      if (taken.some((t) => t.x0 < box2.x1 && t.x1 > box2.x0 && t.y0 < box2.y1 && t.y1 > box2.y0))
        continue;
      taken.push(box2);
      show.set(c.i, { x: c.x, y: c.y });
    }
    for (const el of els) {
      const i = Number(el.dataset.node);
      const p = show.get(i);
      if (p) {
        el.style.transform = `translate(${p.x.toFixed(1)}px, ${(p.y - 14).toFixed(1)}px) translate(-50%, -50%)`;
        el.style.opacity = "1";
        el.dataset.sel = String(i === sel);
      } else el.style.opacity = "0";
    }
    // Ring names along the near side of each ring.
    const rings = box.querySelectorAll<HTMLElement>("[data-ring]");
    const gp = { x: 0, y: 0 };
    for (const el of rings) {
      const k = Number(el.dataset.ring);
      const r0 = RADII[k as 0] ?? 1;
      if (q || !e.projectGround(0, r0, gp)) {
        el.style.opacity = "0";
        continue;
      }
      el.style.transform = `translate(${gp.x.toFixed(1)}px, ${(gp.y + 2).toFixed(1)}px) translate(-50%, 0)`;
      el.style.opacity = "1";
    }
  };

  return (
    <div className="field" ref={host} data-live={live}>
      {!live && (
        <FieldSVG
          graph={graph}
          run={run}
          month={month}
          selected={selected}
          onSelect={onSelect}
          labels={!quiet}
          labelScale={labelScale}
          labelLimit={labelLimit}
        />
      )}
      <canvas
        ref={canvas}
        className="scene-canvas field-canvas"
        hidden={mode === "2d"}
        aria-label="The field in 3D: drag to turn it, scroll to zoom, select a column for its detail"
      />
      {live && (
        <div className="field-labels" ref={labelsRef} aria-hidden="true">
          {graph.nodes.map((n, i) => (
            <span key={n.id} data-node={i} className={`node-tag ring-${n.ring}`}>
              {n.label}
            </span>
          ))}
          {RING_LABELS.map((name, k) => (
            <span key={name} data-ring={k} className="field-ring-label">
              {name}
            </span>
          ))}
        </div>
      )}
      {live && hover !== null && graph.nodes[hover] && (
        <div className="field-hover" role="status">
          {graph.nodes[hover]?.name}
        </div>
      )}
    </div>
  );
}
