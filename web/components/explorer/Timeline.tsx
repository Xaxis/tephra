"use client";
/**
 * The timeline under the field: a strata core (one row per ring, colored by that ring's exposure
 * month by month) with markers for the moments that matter, a scrubber, and play controls. It reads
 * like a drill core: the fallout descends the rows as it spreads outward.
 */
import { useEffect, useRef } from "react";
import { calendar, cssPct, duration } from "../../lib/format";
import { RING_LABELS } from "../../lib/layout";
import { heatFill } from "../field/FieldSVG";

export interface Marker {
  month: number;
  label: string;
  tone: "break" | "adversary" | "public" | "fix";
}

export interface TimelineProps {
  months: number;
  month: number;
  year: number;
  rings: Float32Array[] | null;
  markers: Marker[];
  playing: boolean;
  onMonth: (m: number) => void;
  onPlay: (p: boolean) => void;
}

const COLS = 60;

export function Timeline({
  months,
  month,
  year,
  rings,
  markers,
  playing,
  onMonth,
  onPlay,
}: TimelineProps) {
  const track = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const setFromX = (clientX: number) => {
    const r = track.current?.getBoundingClientRect();
    if (!r) return;
    const x = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    onMonth(Math.round(x * (months - 1) * 4) / 4);
  };
  useEffect(() => {
    const up = () => {
      dragging.current = false;
    };
    window.addEventListener("pointerup", up);
    return () => window.removeEventListener("pointerup", up);
  }, []);
  const frac = month / (months - 1);
  const years = Math.floor((months - 1) / 12);

  return (
    <div className="timeline">
      <div className="timeline-row">
        <button
          type="button"
          className="play"
          onClick={() => onPlay(!playing)}
          aria-label={playing ? "Pause" : "Play the fallout over ten years"}
        >
          {playing ? (
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <rect x="3" y="2.5" width="3.2" height="11" rx="1" fill="currentColor" />
              <rect x="9.8" y="2.5" width="3.2" height="11" rx="1" fill="currentColor" />
            </svg>
          ) : (
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path
                d="M4 2.6v10.8a.8.8 0 0 0 1.2.7l8.6-5.4a.8.8 0 0 0 0-1.4L5.2 1.9A.8.8 0 0 0 4 2.6z"
                fill="currentColor"
              />
            </svg>
          )}
        </button>
        <div className="timeline-now">
          <span className="eyebrow">Time since the break</span>
          <span className="timeline-clock mono">
            {duration(month)} <span className="muted">· {calendar(year, month)}</span>
          </span>
        </div>
        <div className="timeline-legend" aria-hidden="true">
          {markers.map((m) => (
            <span key={m.tone} className={`tl-key tl-${m.tone}`}>
              <i />
              {m.label}
            </span>
          ))}
        </div>
      </div>
      <div
        className="timeline-track"
        ref={track}
        role="slider"
        tabIndex={0}
        aria-label="Months since the break"
        aria-valuemin={0}
        aria-valuemax={months - 1}
        aria-valuenow={Math.round(month)}
        aria-valuetext={`${duration(month)} after the break, ${calendar(year, month)}`}
        onPointerDown={(e) => {
          dragging.current = true;
          onPlay(false);
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          setFromX(e.clientX);
        }}
        onPointerMove={(e) => dragging.current && setFromX(e.clientX)}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 12 : 1;
          if (e.key === "ArrowRight") onMonth(Math.min(months - 1, Math.round(month) + step));
          else if (e.key === "ArrowLeft") onMonth(Math.max(0, Math.round(month) - step));
          else if (e.key === "Home") onMonth(0);
          else if (e.key === "End") onMonth(months - 1);
          else if (e.key === " ") onPlay(!playing);
          else return;
          e.preventDefault();
        }}
      >
        <div className="core" aria-hidden="true">
          {RING_LABELS.map((name, r) => (
            <div key={name} className="core-row" title={name}>
              {Array.from({ length: COLS }, (_, c) => {
                const t = Math.round((c / (COLS - 1)) * (months - 1));
                const v = rings?.[r]?.[t] ?? 0;
                return <span key={c} style={{ background: heatFill(v, 0, 0) }} />;
              })}
            </div>
          ))}
        </div>
        {markers.map((m) =>
          Number.isFinite(m.month) && m.month <= months - 1 ? (
            <span
              key={`${m.tone}-${m.month}`}
              className={`tl-mark tl-${m.tone}`}
              style={{ left: cssPct(m.month / (months - 1)) }}
              title={`${m.label}: ${duration(m.month)}`}
            />
          ) : null,
        )}
        <span className="tl-cursor" style={{ left: cssPct(frac) }} />
      </div>
      <div className="timeline-axis mono" aria-hidden="true">
        {Array.from({ length: years + 1 }, (_, y) => (
          <span key={y} style={{ left: cssPct((y * 12) / (months - 1)) }}>
            {y === 0 ? "Break" : `${y}y`}
          </span>
        ))}
      </div>
      <div className="core-labels" aria-hidden="true">
        {RING_LABELS.map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
    </div>
  );
}
