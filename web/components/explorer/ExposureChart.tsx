"use client";
/**
 * One node's exposure over ten years: confidentiality (ember) and authenticity (violet) from the
 * central run, the P10 to P90 range of either failure across the Monte Carlo samples as a wash, and
 * the current month as a cursor. Hover reads the values; a click moves the timeline there.
 */
import { useRef, useState } from "react";
import { calendar, cssPct, duration, pct } from "../../lib/format";
import { at } from "../field/types";

export interface ExposureChartProps {
  C: Float32Array;
  A: Float32Array;
  band: { p10: Float32Array; p90: Float32Array } | null;
  month: number;
  year: number;
  onMonth?: (m: number) => void;
  height?: number;
}

function line(s: Float32Array): string {
  let d = "";
  for (let t = 0; t < s.length; t++)
    d += `${t ? "L" : "M"}${t} ${(100 - (s[t] as number) * 100).toFixed(2)}`;
  return d;
}

function area(lo: Float32Array, hi: Float32Array): string {
  let d = "";
  for (let t = 0; t < hi.length; t++)
    d += `${t ? "L" : "M"}${t} ${(100 - (hi[t] as number) * 100).toFixed(2)}`;
  for (let t = lo.length - 1; t >= 0; t--)
    d += `L${t} ${(100 - (lo[t] as number) * 100).toFixed(2)}`;
  return `${d}Z`;
}

export function ExposureChart({
  C,
  A,
  band,
  month,
  year,
  onMonth,
  height = 132,
}: ExposureChartProps) {
  const box = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const last = C.length - 1;
  const hasC = C.some((v) => v > 0.005);
  const hasA = A.some((v) => v > 0.005);
  const monthAt = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return 0;
    return Math.round(Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * last);
  };
  const h = hover ?? null;
  return (
    <figure className="xchart">
      {/* biome-ignore lint/a11y/noStaticElementInteractions: pointer reading; the timeline carries the same control for keyboards */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: pointer reading; the timeline carries the same control for keyboards */}
      <div
        className="xchart-plot"
        ref={box}
        style={{ height }}
        onPointerMove={(e) => setHover(monthAt(e.clientX))}
        onPointerLeave={() => setHover(null)}
        onClick={(e) => onMonth?.(monthAt(e.clientX))}
      >
        <svg viewBox={`0 0 ${last} 100`} preserveAspectRatio="none" aria-hidden="true">
          {[0, 50, 100].map((y) => (
            <line
              key={y}
              x1={0}
              x2={last}
              y1={y}
              y2={y}
              className="xchart-grid"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {band && <path d={area(band.p10, band.p90)} className="xchart-band" />}
          {hasA && <path d={line(A)} className="xchart-a" vectorEffect="non-scaling-stroke" />}
          {hasC && <path d={line(C)} className="xchart-c" vectorEffect="non-scaling-stroke" />}
        </svg>
        <span className="xchart-y" style={{ top: 0 }}>
          100%
        </span>
        <span className="xchart-y" style={{ top: "50%" }}>
          50%
        </span>
        <span className="xchart-cursor" style={{ left: cssPct(month / last) }} />
        {h !== null && (
          <>
            <span className="xchart-cross" style={{ left: cssPct(h / last) }} />
            <div
              className={`xchart-tip ${h > last * 0.6 ? "left" : ""}`}
              style={{ left: cssPct(h / last) }}
            >
              <b>
                {duration(h)} <span className="muted">· {calendar(year, h)}</span>
              </b>
              {hasC && (
                <span>
                  <i className="sw sw-c" /> Secrets readable <em>{pct(at(C, h))}</em>
                </span>
              )}
              {hasA && (
                <span>
                  <i className="sw sw-a" /> Forgeries accepted <em>{pct(at(A, h))}</em>
                </span>
              )}
              {band && (
                <span>
                  <i className="sw sw-band" /> P10 to P90{" "}
                  <em>{`${pct(at(band.p10, h))} to ${pct(at(band.p90, h))}`}</em>
                </span>
              )}
            </div>
          </>
        )}
      </div>
      <div className="xchart-x mono" aria-hidden="true">
        <span>Break</span>
        <span>5 yr</span>
        <span>10 yr</span>
      </div>
      <figcaption className="legend">
        {hasC && (
          <span>
            <i className="sw sw-c" />
            Secrets readable
          </span>
        )}
        {hasA && (
          <span>
            <i className="sw sw-a" />
            Forgeries accepted
          </span>
        )}
        {band ? (
          <span>
            <i className="sw sw-band" />
            P10 to P90 of either
          </span>
        ) : (
          <span className="muted">Range loading…</span>
        )}
        {!hasC && !hasA && <span className="muted">Not exposed in this scenario</span>}
      </figcaption>
    </figure>
  );
}

/** Exposure split into its two failures, as a small stacked bar. */
export function SplitBar({ c, a }: { c: number; a: number }) {
  const any = 1 - (1 - c) * (1 - a);
  const sum = c + a || 1;
  const wc = (any * c) / sum;
  const wa = (any * a) / sum;
  return (
    <span className="splitbar" aria-hidden="true">
      {wc > 0.004 && <i className="sb-c" style={{ width: cssPct(wc) }} />}
      {wa > 0.004 && <i className="sb-a" style={{ width: cssPct(wa) }} />}
    </span>
  );
}
