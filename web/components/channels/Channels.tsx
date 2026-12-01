"use client";
/**
 * The Channels: who learns of a break, in what order, and how it ends. One possible history plays
 * across the network of actors on a logarithmic clock (a day, a week, a month, a year, ten years);
 * below it, HISTORIES simulated histories show how often each ending happens and how long each
 * step takes. Every channel's chance and delay is an assumption, and where history has a
 * comparable interval it is shown beside it as a record.
 */
import {
  BRANCH_LABELS,
  type Branch,
  type DisseminationRun,
  HORIZON_DAYS,
  representative,
  simulate,
} from "@tephra/core/dissemination";
import type { Actor, Assumption, Channel, Path, Quantity } from "@tephra/core/schema";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { cssPct, days, pct } from "../../lib/format";
import { Slider } from "../explorer/Explorer";
import { Text, type TextMap, TextProvider, usePlain } from "../Text";

/** How many histories the many-histories views simulate. */
const HISTORIES = 2000;

export interface ChannelsData {
  actors: Actor[];
  channels: Channel[];
  paths: Path[];
  assumptions: Assumption[];
  cases: { id: string; title: string; year: number }[];
  texts: TextMap;
}

const W = 1000;
const H = 540;
const COLS = [
  { group: "discoverers", x: 110, title: "Who finds it" },
  { group: "gatekeepers", x: 395, title: "Who decides" },
  { group: "builders", x: 655, title: "Who fixes" },
  { group: "world", x: 900, title: "Who knows" },
] as const;
/** Vertical order within each column, to keep the lines from crossing. Unknown ids follow. */
const ROW_ORDER = [
  "coordinators",
  "standards",
  "equities-board",
  "retained",
  "public",
  "adversaries",
];
const BRANCHES: Branch[] = ["coordinated", "open", "held", "leaked", "detected", "secret"];
const TICKS = [
  { d: 1, label: "1 day" },
  { d: 7, label: "1 wk" },
  { d: 30, label: "1 mo" },
  { d: 91, label: "3 mo" },
  { d: 365, label: "1 yr" },
  { d: 1096, label: "3 yr" },
  { d: 3652, label: "10 yr" },
];
const LOG_H = Math.log10(1 + HORIZON_DAYS);
const lx = (d: number) => Math.log10(1 + Math.max(0, Math.min(d, HORIZON_DAYS))) / LOG_H;
const dayAt = (u: number) => 10 ** (u * LOG_H) - 1;
/** A day's x in the many-histories chart, rounded so the server and the browser agree. */
const rainX = (d: number) => Math.round(lx(d) * W * 10) / 10;
const PLAY_SECONDS = 16;
const RAIN = 72;

interface Pt {
  x: number;
  y: number;
}
interface Curve {
  a: Pt;
  c1: Pt;
  c2: Pt;
  b: Pt;
}

function curve(a: Pt, b: Pt): Curve {
  const r = 13;
  if (Math.abs(a.x - b.x) < 1) {
    // Same column: bulge to the left.
    return {
      a: { x: a.x - r, y: a.y },
      c1: { x: a.x - 90, y: a.y },
      c2: { x: b.x - 90, y: b.y },
      b: { x: b.x - r, y: b.y },
    };
  }
  if (b.x > a.x) {
    const dx = (b.x - a.x) * 0.5;
    return {
      a: { x: a.x + r, y: a.y },
      c1: { x: a.x + dx, y: a.y },
      c2: { x: b.x - dx, y: b.y },
      b: { x: b.x - r, y: b.y },
    };
  }
  // Backward: arch over the top.
  const top = Math.max(18, Math.min(a.y, b.y) - 120);
  return {
    a: { x: a.x, y: a.y - r },
    c1: { x: a.x - 30, y: top },
    c2: { x: b.x + 30, y: top },
    b: { x: b.x, y: b.y - r },
  };
}

function point(c: Curve, t: number): Pt {
  const u = 1 - t;
  const k0 = u * u * u;
  const k1 = 3 * u * u * t;
  const k2 = 3 * u * t * t;
  const k3 = t * t * t;
  return {
    x: k0 * c.a.x + k1 * c.c1.x + k2 * c.c2.x + k3 * c.b.x,
    y: k0 * c.a.y + k1 * c.c1.y + k2 * c.c2.y + k3 * c.b.y,
  };
}

const pathD = (c: Curve) =>
  `M${c.a.x} ${c.a.y}C${c.c1.x} ${c.c1.y} ${c.c2.x} ${c.c2.y} ${c.b.x} ${c.b.y}`;

function value(
  q: Quantity,
  assumptions: Map<string, Assumption>,
  overrides: Record<string, number>,
): number {
  if (q.kind === "ref") {
    const a = assumptions.get(q.ref);
    const v = (overrides[q.ref] ?? a?.value ?? 0) * q.scale;
    return q.complement ? 1 - v : v;
  }
  return q.value;
}

function tone(a: Actor | undefined): string {
  if (!a) return "plain";
  if (a.hostile) return "hostile";
  if (a.isPublic) return "public";
  if (a.isFix) return "fix";
  return "plain";
}

export function Channels({ data, initialPath }: { data: ChannelsData; initialPath: string }) {
  return (
    <TextProvider value={data.texts}>
      <ChannelsView data={data} initialPath={initialPath} />
    </TextProvider>
  );
}

function ChannelsView({ data, initialPath }: { data: ChannelsData; initialPath: string }) {
  const [pathId, setPathId] = useState(initialPath);
  const [overrides, setOverrides] = useState<Record<string, number>>({});
  const [seed, setSeed] = useState(1);
  const [picked, setPicked] = useState<DisseminationRun | null>(null);
  const [u, setU] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hoverRun, setHoverRun] = useState<number | null>(null);
  const reduced = useRef(false);
  // Set once the path read from the URL has rendered; the URL is written only after that.
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const p = q.get("path");
    if (p && data.paths.some((x) => x.id === p)) setPathId(p);
    reduced.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced.current) setU(1);
    else setPlaying(true);
    setRestored(true);
  }, [data.paths]);
  useEffect(() => {
    if (!restored) return;
    const q = new URLSearchParams(location.search);
    q.set("path", pathId);
    history.replaceState(history.state, "", `/channels?${q}`);
  }, [restored, pathId]);

  const path = data.paths.find((p) => p.id === pathId) ?? data.paths[0];
  const actors = useMemo(() => new Map(data.actors.map((a) => [a.id, a])), [data.actors]);
  const assumptions = useMemo(
    () => new Map(data.assumptions.map((a) => [a.id, a])),
    [data.assumptions],
  );
  const input = useMemo(
    () =>
      path
        ? {
            actors: data.actors,
            channels: data.channels,
            assumptions: data.assumptions,
            path,
            overrides,
          }
        : null,
    [data, path, overrides],
  );
  const many = useMemo(() => (input ? simulate(input, HISTORIES, 1) : null), [input]);
  const run = useMemo(
    () => picked ?? (input ? representative(input, seed) : null),
    [picked, input, seed],
  );

  // Lay the actors out in their columns.
  const pos = useMemo(() => {
    const out = new Map<string, Pt>();
    for (const col of COLS) {
      const list = data.actors
        .filter((a) => a.group === col.group)
        .sort((a, b) => {
          const ia = ROW_ORDER.indexOf(a.id);
          const ib = ROW_ORDER.indexOf(b.id);
          return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
        });
      const top = col.group === "world" ? 150 : 90;
      const bottom = col.group === "world" ? 400 : 490;
      list.forEach((a, k) => {
        out.set(a.id, {
          x: col.x,
          y:
            list.length === 1 ? (top + bottom) / 2 : top + ((bottom - top) * k) / (list.length - 1),
        });
      });
    }
    return out;
  }, [data.actors]);
  const curves = useMemo(
    () =>
      new Map(
        data.channels.flatMap((c) => {
          const a = pos.get(c.from);
          const b = pos.get(c.to);
          return a && b ? [[c.id, curve(a, b)] as const] : [];
        }),
      ),
    [data.channels, pos],
  );

  // Playback on the log clock.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      let done = false;
      setU((x) => {
        const n = x + dt / PLAY_SECONDS;
        if (n >= 1) {
          done = true;
          return 1;
        }
        return n;
      });
      if (done) setPlaying(false);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const restart = () => {
    setU(0);
    setPlaying(!reduced.current);
    if (reduced.current) setU(1);
  };

  if (!path || !run || !many) return null;
  const day = dayAt(u);
  const known = new Map<string, number>([[path.start, 0]]);
  for (const h of run.hops) if (h.day <= day && !known.has(h.to)) known.set(h.to, h.day);
  const lit = new Set(run.hops.filter((h) => h.day <= day).map((h) => h.channel));
  const s = many.summary;
  const rain = many.runs
    .slice(0, RAIN)
    .map((r, i) => ({ r, i }))
    .sort(
      (a, b) =>
        (Number.isFinite(a.r.publicDay) ? a.r.publicDay : 1e9) -
        (Number.isFinite(b.r.publicDay) ? b.r.publicDay : 1e9),
    );
  const sliders = data.assumptions.filter((a) => a.slider && a.group === "dissemination");
  const changed = Object.keys(overrides).length;

  return (
    <div className="channels">
      <section className="ch-paths" aria-label="Who finds the break">
        <span className="eyebrow">Who finds it first</span>
        <div className="paths paths-row" role="radiogroup">
          {data.paths.map((p) => (
            // biome-ignore lint/a11y/useSemanticElements: a card-style radio
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={p.id === pathId}
              className="path"
              onClick={() => {
                setPathId(p.id);
                setPicked(null);
                setSeed(1);
                restart();
              }}
            >
              <b>{p.label}</b>
              <span>
                <Text s={p.short} />
              </span>
            </button>
          ))}
        </div>
        <p className="ex-note ch-desc">
          <Text s={path.description} />
        </p>
      </section>

      <section className="ch-stage" aria-label="One possible history">
        <div className="ch-stage-head">
          <div>
            <span className="eyebrow">One possible history</span>
            <p className="ch-outcome">
              <b>{BRANCH_LABELS[run.branch]}</b>
              <span className="muted">
                {" "}
                · public{" "}
                {Number.isFinite(run.publicDay)
                  ? `after ${days(run.publicDay)}`
                  : "never, within 10 years"}
                {Number.isFinite(run.adversaryDay)
                  ? ` · a hostile actor knew at ${days(run.adversaryDay)}`
                  : ""}
              </span>
            </p>
          </div>
          <div className="ch-actions">
            <button type="button" className="button" onClick={restart}>
              Replay
            </button>
            <button
              type="button"
              className="button"
              onClick={() => {
                setPicked(null);
                setSeed((x) => x + 1);
                restart();
              }}
            >
              Another history
            </button>
          </div>
        </div>
        <svg
          className="ch-net"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label="Actors and the channels between them"
        >
          {COLS.map((c) => (
            <text key={c.group} x={c.x} y={30} textAnchor="middle" className="ch-col">
              {c.title}
            </text>
          ))}
          {data.channels.map((c) => {
            const cv = curves.get(c.id);
            if (!cv) return null;
            const p = value(c.p, assumptions, overrides);
            const on = lit.has(c.id);
            return (
              <path
                key={c.id}
                d={pathD(cv)}
                className={`ch-link ${on ? `on t-${tone(actors.get(c.to))}` : ""}`}
                strokeWidth={on ? 2.2 : 0.8 + Math.min(1, p) * 1.6}
              >
                <title>{`${c.label}: ${pct(Math.min(1, p))} chance`}</title>
              </path>
            );
          })}
          {!reduced.current &&
            run.hops.map((h, k) => {
              const t = (lx(day) - lx(h.day)) / 0.07;
              const cv = curves.get(h.channel);
              if (!cv || t < 0 || t > 1) return null;
              const pt = point(cv, t);
              return (
                <circle
                  key={k}
                  cx={pt.x}
                  cy={pt.y}
                  r={4.5}
                  className={`ch-pulse t-${tone(actors.get(h.to))}`}
                />
              );
            })}
          {data.actors.map((a) => {
            const p = pos.get(a.id);
            if (!p) return null;
            const k = known.get(a.id);
            const isStart = a.id === path.start;
            return (
              <g
                key={a.id}
                className={`ch-node t-${tone(a)} ${k !== undefined ? "known" : ""} ${isStart ? "start" : ""}`}
              >
                {isStart && <circle cx={p.x} cy={p.y} r={17} className="ch-start" />}
                <circle cx={p.x} cy={p.y} r={10} />
                <text x={p.x} y={p.y - 18} textAnchor="middle">
                  {a.label}
                </text>
                {k !== undefined && k > 0 && (
                  <text x={p.x} y={p.y + 26} textAnchor="middle" className="ch-when">
                    {days(k)}
                  </text>
                )}
                <title>{a.name}</title>
              </g>
            );
          })}
        </svg>
        <div className="ch-clock">
          <button
            type="button"
            className="play"
            onClick={() => {
              if (!playing && u >= 1) setU(0);
              setPlaying(!playing);
            }}
            aria-label={playing ? "Pause" : "Play this history"}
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
          <span className="timeline-clock mono ch-day">
            Day {Math.round(day).toLocaleString("en-US")}
          </span>
          <div className="ch-axis">
            <input
              type="range"
              min={0}
              max={1}
              step={0.001}
              value={u}
              onChange={(e) => {
                setPlaying(false);
                setU(Number(e.target.value));
              }}
              aria-label="Days since discovery, on a logarithmic scale"
              aria-valuetext={`Day ${Math.round(day)}`}
              style={{ "--fill": cssPct(u) } as React.CSSProperties}
            />
            <div className="ch-marks" aria-hidden="true">
              {run.hops.map((h, k) => (
                <i
                  key={k}
                  className={`hop t-${tone(actors.get(h.to))}`}
                  style={{ left: cssPct(lx(h.day)) }}
                />
              ))}
            </div>
            <div className="ch-ticks mono" aria-hidden="true">
              {TICKS.map((t) => (
                <span key={t.d} style={{ left: cssPct(lx(t.d)) }}>
                  {t.label}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="legend ch-legend">
          <span>
            <i className="sw t-plain" /> Knows, keeps it inside
          </span>
          <span>
            <i className="sw t-hostile" /> Hostile actor knows
          </span>
          <span>
            <i className="sw t-public" /> Public
          </span>
          <span>
            <i className="sw t-fix" /> Fix released
          </span>
          <span className="chip chip-model">Model</span>
        </div>
      </section>

      <section className="ch-many">
        <div className="ch-many-head">
          <h2 className="display">{HISTORIES.toLocaleString("en-US")} possible histories</h2>
          <p className="lede">
            Each run draws every chance and delay from its stated range. The same discovery can end
            in a coordinated fix, a leak, or years of silence.
          </p>
        </div>
        <div className="ch-grid">
          <div>
            <h3 className="ex-h">How it becomes public</h3>
            <div className="branchbar" role="img" aria-label="Share of runs by ending">
              {BRANCHES.map((b, k) =>
                s.branches[b] > 0.001 ? (
                  <i
                    key={b}
                    style={{ flexGrow: s.branches[b], background: `var(--series-${k + 1})` }}
                    title={`${BRANCH_LABELS[b]}: ${pct(s.branches[b])}`}
                  />
                ) : null,
              )}
            </div>
            <ul className="branchlegend">
              {BRANCHES.map((b, k) => (
                <li key={b} data-zero={s.branches[b] < 0.001}>
                  <i className="sw" style={{ background: `var(--series-${k + 1})` }} />
                  <span>{BRANCH_LABELS[b]}</span>
                  <b className="num">{pct(s.branches[b])}</b>
                </li>
              ))}
            </ul>
            <dl className="stats ch-stats">
              <div>
                <dt>Hostile actor first</dt>
                <dd className="num">{pct(s.adversaryFirst)}</dd>
                <small>knew before the public</small>
              </div>
              <div>
                <dt>Rediscovered</dt>
                <dd className="num">{pct(s.rediscovered)}</dd>
                <small>by a hostile actor, independently</small>
              </div>
              <div>
                <dt>Public</dt>
                <dd className="num">
                  {s.publicDays.share > 0.5 ? days(s.publicDays.p50) : "Mostly never"}
                </dd>
                <small>
                  P10 {days(s.publicDays.p10)}, P90{" "}
                  {s.publicDays.share > 0.9 ? days(s.publicDays.p90) : "never"}
                </small>
              </div>
              <div>
                <dt>Exposure window</dt>
                <dd className="num">{days(s.windowDays.p50)}</dd>
                <small>hostile knowledge before a fix, P50; P90 {days(s.windowDays.p90)}</small>
              </div>
            </dl>
          </div>
          <div>
            <h3 className="ex-h">{RAIN} of them, by when they became public</h3>
            <svg
              className="rain"
              viewBox={`0 0 ${W} ${RAIN * 7 + 26}`}
              role="img"
              aria-label="Simulated histories"
              onMouseLeave={() => setHoverRun(null)}
            >
              {TICKS.map((t) => (
                <g key={t.d}>
                  <line
                    x1={rainX(t.d)}
                    x2={rainX(t.d)}
                    y1={0}
                    y2={RAIN * 7}
                    className="rain-grid"
                  />
                  <text x={rainX(t.d)} y={RAIN * 7 + 18} textAnchor="middle" className="rain-tick">
                    {t.label}
                  </text>
                </g>
              ))}
              {rain.map(({ r, i }, row) => {
                const y = row * 7 + 3.5;
                const end = Number.isFinite(r.publicDay) ? rainX(r.publicDay) : W;
                return (
                  // biome-ignore lint/a11y/noStaticElementInteractions: rows are a pointer shortcut; Another history covers keyboards
                  <g
                    key={i}
                    className={`rain-row ${hoverRun === i ? "hover" : ""}`}
                    onMouseEnter={() => setHoverRun(i)}
                    onClick={() => {
                      setPicked(r);
                      restart();
                      document
                        .querySelector(".ch-stage")
                        ?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                  >
                    <rect x={0} y={y - 3.5} width={W} height={7} className="rain-hit" />
                    <line
                      x1={0}
                      x2={end}
                      y1={y}
                      y2={y}
                      className={Number.isFinite(r.publicDay) ? "rain-line" : "rain-line secret"}
                    />
                    {Number.isFinite(r.adversaryDay) && (
                      <circle cx={rainX(r.adversaryDay)} cy={y} r={2.6} className="t-hostile" />
                    )}
                    {Number.isFinite(r.fixDay) && (
                      <circle cx={rainX(r.fixDay)} cy={y} r={2.6} className="t-fix" />
                    )}
                    {Number.isFinite(r.publicDay) && (
                      <circle cx={end} cy={y} r={2.6} className="t-public" />
                    )}
                  </g>
                );
              })}
            </svg>
            <p className="ex-note rain-note">
              {hoverRun !== null && many.runs[hoverRun] ? (
                <>
                  <b>{BRANCH_LABELS[(many.runs[hoverRun] as DisseminationRun).branch]}</b>: public{" "}
                  {days((many.runs[hoverRun] as DisseminationRun).publicDay)}, fix{" "}
                  {days((many.runs[hoverRun] as DisseminationRun).fixDay)}, hostile{" "}
                  {days((many.runs[hoverRun] as DisseminationRun).adversaryDay)}. Click to replay it
                  above.
                </>
              ) : (
                <>
                  Each line is one history, ending when the break became public. Dots:{" "}
                  <i className="sw t-hostile" /> a hostile actor knew, <i className="sw t-fix" /> a
                  fix shipped, <i className="sw t-public" /> public. Click a line to replay it.
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      <section className="ch-lower">
        <div className="ch-sliders">
          <div className="ex-h-row">
            <h2 className="ex-h">Assumptions</h2>
            {changed > 0 && (
              <button type="button" className="link-button" onClick={() => setOverrides({})}>
                Reset {changed}
              </button>
            )}
          </div>
          <p className="ex-note">
            Nobody has published rates for cryptographic breaks specifically; these ranges come from
            software vulnerabilities and the cases on the Record. Move them and watch the endings
            shift.
          </p>
          <div className="sliders">
            {sliders.map((a) => (
              <Slider
                key={a.id}
                a={a}
                value={overrides[a.id] ?? a.value}
                onChange={(v) =>
                  setOverrides((o) => {
                    const n = { ...o };
                    if (Math.abs(v - a.value) < 1e-9) delete n[a.id];
                    else n[a.id] = v;
                    return n;
                  })
                }
              />
            ))}
          </div>
        </div>
        <ChannelTable data={data} assumptions={assumptions} overrides={overrides} actors={actors} />
      </section>
    </div>
  );
}

function ChannelTable({
  data,
  assumptions,
  overrides,
  actors,
}: {
  data: ChannelsData;
  assumptions: Map<string, Assumption>;
  overrides: Record<string, number>;
  actors: Map<string, Actor>;
}) {
  const cases = new Map(data.cases.map((c) => [c.id, c]));
  const v = (q: Quantity) => value(q, assumptions, overrides);
  const delay = (c: Channel) => {
    const d = c.delay;
    if (d.dist === "lognormal") return `median ${days(v(d.medianDays))}, P90 ${days(v(d.p90Days))}`;
    if (d.dist === "exponential") return `${pct(Math.min(1, v(d.perYear)), 0)} a year`;
    return days(v(d.days));
  };
  const kind = (q: Quantity) => (q.kind === "record" ? "record" : "assumption");
  const plain = usePlain();
  return (
    <div className="ch-table">
      <h2 className="ex-h">Every channel</h2>
      <p className="ex-note">
        Chance is how likely the step is once the sender knows (within a choice, its weight). Delays
        are drawn from the range shown. History gives the comparable interval from a real case,
        where one exists.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Step</th>
              <th scope="col">Chance</th>
              <th scope="col">Delay</th>
              <th scope="col">History</th>
            </tr>
          </thead>
          <tbody>
            {data.channels.map((c) => (
              <tr key={c.id}>
                <td>
                  <b>{c.label}</b>
                  <span className="muted">
                    {actors.get(c.from)?.label} to {actors.get(c.to)?.label}
                    {c.onlyIfSecret ? ", only while secret" : ""}
                  </span>
                  {c.note && (
                    <details className="basis">
                      <summary>Why</summary>
                      <p>
                        <Text s={c.note} />
                      </p>
                    </details>
                  )}
                </td>
                <td className="num">
                  {pct(Math.min(1, v(c.p)))}{" "}
                  <span className={`dot-${kind(c.p)}`} title={kind(c.p)} />
                </td>
                <td>{delay(c)}</td>
                <td>
                  {c.calibration.length ? (
                    c.calibration.map((k) => (
                      <span key={`${k.case}-${k.days}`} className="calib" title={plain(k.note)}>
                        <span className="chip chip-record">Record</span>{" "}
                        {cases.get(k.case) ? (
                          <Link href={`/record/${k.case}`}>{cases.get(k.case)?.title}</Link>
                        ) : (
                          k.case
                        )}
                        : {days(k.days)}
                      </span>
                    ))
                  ) : (
                    <span className="muted">none comparable</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
