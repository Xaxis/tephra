"use client";
/**
 * Two scenarios side by side on the same clock: two fields, the exposure of every stratum over ten
 * years on one chart, and the difference ring by ring. Each side keeps its own scenario, scope,
 * discovery path and year; the month is shared.
 */
import { baseRings } from "@tephra/core/fallout";
import { useEffect, useMemo, useState } from "react";
import type { ExplorerData } from "../../lib/explorer-data";
import { calendar, duration, pct } from "../../lib/format";
import { RING_LABELS } from "../../lib/layout";
import { toFieldRun } from "../../lib/run";
import { useFallout } from "../../lib/use-fallout";
import { Field } from "../field/Field";
import { at } from "../field/types";

interface Side {
  scenario: string;
  scope: string;
  path: string;
  year: number;
}

function useSide(data: ExplorerData, side: Side) {
  const params = useMemo(() => ({ ...side }), [side]);
  const { graph: g, base } = useFallout(data.model, params, false);
  const run = useMemo(() => toFieldRun(g, base), [g, base]);
  const rings = useMemo(() => baseRings(g, base), [g, base]);
  return { run, rings, base };
}

const defaults = (data: ExplorerData, id: string): Side => {
  const s = data.model.scenarios.find((x) => x.id === id) ?? data.model.scenarios[0];
  return {
    scenario: s?.id ?? "",
    scope: s?.defaultScope ?? "",
    path: s?.defaultPath ?? "",
    year: s?.defaultYear ?? 2030,
  };
};

export function Compare({ data }: { data: ExplorerData }) {
  const ids = data.model.scenarios.map((s) => s.id);
  const [a, setA] = useState<Side>(() => defaults(data, ids[0] ?? ""));
  const [b, setB] = useState<Side>(() => defaults(data, ids[1] ?? ids[0] ?? ""));
  const [month, setMonth] = useState(36);
  const [ring, setRing] = useState(5);
  // Set once the scenarios read from the URL have rendered; the URL is written only after that.
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    const known = data.model.scenarios.map((s) => s.id);
    const q = new URLSearchParams(location.search);
    const qa = q.get("a");
    const qb = q.get("b");
    if (qa && known.includes(qa)) setA(defaults(data, qa));
    if (qb && known.includes(qb)) setB(defaults(data, qb));
    setRestored(true);
  }, [data]);
  useEffect(() => {
    if (!restored) return;
    history.replaceState(history.state, "", `/compare?a=${a.scenario}&b=${b.scenario}`);
  }, [restored, a.scenario, b.scenario]);

  const A = useSide(data, a);
  const B = useSide(data, b);
  return (
    <div className="compare">
      <div className="compare-grid">
        {[
          { side: a, set: setA, r: A, key: "a" as const },
          { side: b, set: setB, r: B, key: "b" as const },
        ].map(({ side, set, r, key }) => {
          const s = data.model.scenarios.find((x) => x.id === side.scenario);
          return (
            <div key={key} className="compare-col">
              <header>
                <span className="eyebrow">
                  <i
                    className="sw"
                    style={{ background: `var(--series-${key === "a" ? 1 : 2})` }}
                  />{" "}
                  Scenario {key.toUpperCase()}
                </span>
                {/* The title is text; the native select sits invisibly over it, so the display
                    face renders as it does in every heading and the control stays native. */}
                <div className="compare-title">
                  <span aria-hidden="true">
                    {data.model.scenarios.find((x) => x.id === side.scenario)?.title}
                  </span>
                  <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                    <path
                      d="M2.5 4.5 6 8l3.5-3.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                  </svg>
                  <select
                    value={side.scenario}
                    onChange={(e) => set(defaults(data, e.target.value))}
                    aria-label={`Scenario ${key.toUpperCase()}`}
                  >
                    {data.model.scenarios.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="compare-opts">
                  {s && s.scopes.length > 1 && (
                    <select
                      value={side.scope}
                      onChange={(e) => set({ ...side, scope: e.target.value })}
                      aria-label="Scope"
                    >
                      {s.scopes.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.label}
                        </option>
                      ))}
                    </select>
                  )}
                  <select
                    value={side.path}
                    onChange={(e) => set({ ...side, path: e.target.value })}
                    aria-label="Who finds it"
                  >
                    {data.model.paths.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </header>
              <Field
                graph={data.graph}
                run={r.run}
                month={month}
                selected={null}
                mode="2d"
                labelScale={1.7}
                labelLimit={9}
              />
              <table className="ring-table">
                <thead>
                  <tr>
                    <th scope="col">Stratum</th>
                    <th scope="col">Now</th>
                    <th scope="col">Peak</th>
                  </tr>
                </thead>
                <tbody>
                  {RING_LABELS.map((name, k) => {
                    const series = r.rings[k] as Float32Array;
                    let peak = 0;
                    for (const v of series) peak = Math.max(peak, v);
                    return (
                      <tr key={name}>
                        <td>{name}</td>
                        <td className="num">{pct(at(series, month))}</td>
                        <td className="num">{pct(peak)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        })}
      </div>
      <div className="compare-clock">
        <div className="field-label">
          <span>Months since each break</span>
          <b className="mono">
            {duration(month)}{" "}
            <span className="muted">
              · A {calendar(a.year, month)} · B {calendar(b.year, month)}
            </span>
          </b>
        </div>
        <input
          type="range"
          min={0}
          max={120}
          step={1}
          value={month}
          onChange={(e) => setMonth(Number(e.target.value))}
          style={{ "--fill": `${(month / 120) * 100}%` } as React.CSSProperties}
          aria-label="Months since the break"
        />
      </div>
      <section className="compare-strata">
        <div className="ex-h-row">
          <h2 className="ex-h">Exposure of one stratum over ten years</h2>
          <fieldset className="segmented" aria-label="Stratum">
            {RING_LABELS.map((name, k) => (
              <button key={name} type="button" aria-pressed={k === ring} onClick={() => setRing(k)}>
                {name}
              </button>
            ))}
          </fieldset>
        </div>
        <StrataChart
          a={A.rings[ring] as Float32Array}
          b={B.rings[ring] as Float32Array}
          month={month}
        />
        <div className="legend">
          <span>
            <i className="sw" style={{ background: "var(--series-1)" }} /> A:{" "}
            {data.model.scenarios.find((x) => x.id === a.scenario)?.title}
          </span>
          <span>
            <i className="sw" style={{ background: "var(--series-2)" }} /> B:{" "}
            {data.model.scenarios.find((x) => x.id === b.scenario)?.title}
          </span>
          <span className="chip chip-model">Model</span>
        </div>
        <p className="ex-note">
          Criticality-weighted mean exposure of the stratum's nodes, central run.
        </p>
      </section>
    </div>
  );
}

function StrataChart({ a, b, month }: { a: Float32Array; b: Float32Array; month: number }) {
  const W = 1000;
  const H = 220;
  const pad = { l: 40, r: 12, t: 10, b: 24 };
  const x = (t: number) => pad.l + (t / 120) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - v) * (H - pad.t - pad.b);
  const line = (s: Float32Array) =>
    Array.from(s, (v, t) => `${t ? "L" : "M"}${x(t).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const [hover, setHover] = useState<number | null>(null);
  return (
    <svg
      className="strata-chart"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Exposure over time for both scenarios"
      onMouseMove={(e) => {
        const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
        const px = ((e.clientX - r.left) / r.width) * W;
        setHover(
          Math.round(Math.max(0, Math.min(120, ((px - pad.l) / (W - pad.l - pad.r)) * 120))),
        );
      }}
      onMouseLeave={() => setHover(null)}
    >
      {[0, 0.25, 0.5, 0.75, 1].map((v) => (
        <g key={v}>
          <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} className="grid" />
          <text x={pad.l - 6} y={y(v) + 3} textAnchor="end">
            {pct(v)}
          </text>
        </g>
      ))}
      {[0, 24, 48, 72, 96, 120].map((t) => (
        <text key={t} x={x(t)} y={H - 6} textAnchor="middle">
          {t === 0 ? "Break" : `${t / 12} yr`}
        </text>
      ))}
      <line x1={x(month)} x2={x(month)} y1={pad.t} y2={H - pad.b} stroke="var(--ink-3)" />
      <path d={line(a)} className="a" />
      <path d={line(b)} className="b" />
      {hover !== null && (
        <g>
          <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke="var(--line-3)" />
          <circle
            cx={x(hover)}
            cy={y(at(a, hover))}
            r={4}
            fill="var(--series-1)"
            stroke="var(--bg)"
            strokeWidth={2}
          />
          <circle
            cx={x(hover)}
            cy={y(at(b, hover))}
            r={4}
            fill="var(--series-2)"
            stroke="var(--bg)"
            strokeWidth={2}
          />
          <text x={Math.min(x(hover) + 8, W - 150)} y={pad.t + 12} style={{ fill: "var(--ink)" }}>
            {duration(hover)}: A {pct(at(a, hover))}, B {pct(at(b, hover))}
          </text>
        </g>
      )}
    </svg>
  );
}
