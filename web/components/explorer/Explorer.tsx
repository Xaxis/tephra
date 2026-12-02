"use client";
/**
 * The Field: pick a scenario, who finds the break and when, then watch it spread. The fallout model
 * runs in the browser on every change; the central run drives the field at once and the Monte Carlo
 * range follows. Every number shown is a model output and says so; inputs are labeled assumptions.
 */
import { baseRings, MONTHS } from "@tephra/core/fallout";
import { DOMAIN_NAMES } from "@tephra/core/names";
import type { Assumption } from "@tephra/core/schema";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ExplorerData } from "../../lib/explorer-data";
import {
  cssPct,
  duration,
  PERMANENT_LABEL,
  pct,
  RECOVERABILITY_LABEL,
  within,
} from "../../lib/format";
import { RING_LABELS } from "../../lib/layout";
import { toFieldRun } from "../../lib/run";
import { useFallout } from "../../lib/use-fallout";
import { Cites } from "../Cites";
import { FacetBadge } from "../FacetBadge";
import { Field } from "../field/Field";
import { at, type FieldEdge } from "../field/types";
import { Inline, Prose } from "../Prose";
import { Text, TextProvider, usePlain } from "../Text";
import { ExposureChart, SplitBar } from "./ExposureChart";
import { type Marker, Timeline } from "./Timeline";

const GROUPS: { id: Assumption["group"]; label: string }[] = [
  { id: "exploitation", label: "Exploitation" },
  { id: "dissemination", label: "Who learns, and when" },
  { id: "remediation", label: "Remediation" },
  { id: "migration", label: "Migration" },
  { id: "model", label: "Propagation" },
  { id: "capacity", label: "Capacity" },
];

const strength = (w: number) =>
  w >= 0.75 ? "core" : w >= 0.45 ? "major" : w >= 0.2 ? "partial" : "minor";

/** Playback speed in months per second: slow through the first two years, when most happens. */
const rate = (m: number) => (m < 3 ? 2 : m < 24 ? 4 : 12);

interface State {
  scenario: string;
  scope: string;
  path: string;
  year: number;
  overrides: Record<string, number>;
}

export function Explorer({
  data,
  initialScenario,
}: {
  data: ExplorerData;
  initialScenario: string;
}) {
  return (
    <TextProvider value={data.texts}>
      <ExplorerView data={data} initialScenario={initialScenario} />
    </TextProvider>
  );
}

function ExplorerView({ data, initialScenario }: { data: ExplorerData; initialScenario: string }) {
  const { model, graph } = data;
  const scenarioOf = useCallback(
    (id: string) => model.scenarios.find((s) => s.id === id) ?? model.scenarios[0],
    [model],
  );
  const defaults = useCallback(
    (id: string): State => {
      const s = scenarioOf(id);
      return {
        scenario: s?.id ?? "",
        scope: s?.defaultScope ?? "",
        path: s?.defaultPath ?? "open",
        year: s?.defaultYear ?? 2030,
        overrides: {},
      };
    },
    [scenarioOf],
  );
  const [state, setState] = useState<State>(() => defaults(initialScenario));
  const [month, setMonth] = useState(30);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [mode, setMode] = useState<"auto" | "2d">("auto");
  const [live, setLive] = useState<"3d" | "2d" | null>(null);
  // Set once the state read from the URL has rendered; the URL is written only after that.
  const [restored, setRestored] = useState(false);

  // Restore from the URL once, then keep the URL in step so any view can be shared.
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const s = defaults(initialScenario);
    const scenario = scenarioOf(initialScenario);
    const scope = q.get("scope");
    const path = q.get("path");
    const year = Number(q.get("year"));
    const overrides: Record<string, number> = {};
    for (const [k, v] of q) {
      if (
        k.startsWith("a.") &&
        model.assumptions.some((a) => a.id === k.slice(2)) &&
        Number.isFinite(Number(v))
      )
        overrides[k.slice(2)] = Number(v);
    }
    setState({
      ...s,
      scope: scenario?.scopes.some((x) => x.id === scope) ? (scope as string) : s.scope,
      path: model.paths.some((p) => p.id === path) ? (path as string) : s.path,
      year:
        year && scenario && year >= scenario.years[0] && year <= scenario.years[1] ? year : s.year,
      overrides,
    });
    const node = graph.nodes.findIndex((n) => n.id === q.get("node"));
    if (node >= 0) setSelected(node);
    if (q.get("view") === "2d") setMode("2d");
    const m = q.get("m");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (m !== null && Number.isFinite(Number(m))) setMonth(Math.min(120, Math.max(0, Number(m))));
    else if (!reduced) {
      setMonth(0);
      setPlaying(true);
    } else setMonth(36);
    setRestored(true);
  }, [defaults, graph, initialScenario, model, scenarioOf]);

  useEffect(() => {
    if (!restored) return;
    const d = defaults(state.scenario);
    const q = new URLSearchParams();
    if (state.scope !== d.scope) q.set("scope", state.scope);
    if (state.path !== d.path) q.set("path", state.path);
    if (state.year !== d.year) q.set("year", String(state.year));
    for (const [k, v] of Object.entries(state.overrides)) q.set(`a.${k}`, String(v));
    if (selected !== null && graph.nodes[selected]) q.set("node", graph.nodes[selected].id);
    if (!playing) q.set("m", String(Math.round(month)));
    if (mode === "2d") q.set("view", "2d");
    const url = `/field/${state.scenario}${q.size ? `?${q}` : ""}`;
    if (url !== location.pathname + location.search) history.replaceState(history.state, "", url);
  }, [restored, state, selected, month, playing, mode, defaults, graph]);

  const scenario = scenarioOf(state.scenario);
  const notes = data.scenarios.find((s) => s.id === state.scenario);
  const params = useMemo(
    () => ({
      scenario: state.scenario,
      scope: state.scope,
      path: state.path,
      year: state.year,
      overrides: state.overrides,
    }),
    [state],
  );
  const { graph: g, base, adversaryFirst, banded } = useFallout(model, params);
  const run = useMemo(() => toFieldRun(g, base), [g, base]);
  const rings = useMemo(() => baseRings(g, base), [g, base]);

  // Playback.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      let done = false;
      setMonth((m) => {
        const next = m + dt * rate(m);
        if (next >= 120) {
          done = true;
          return 120;
        }
        return next;
      });
      if (done) setPlaying(false);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const markers: Marker[] = [
    { month: 0, label: "Break", tone: "break" },
    { month: base.base.adversaryMonth, label: "An adversary has it", tone: "adversary" },
    { month: base.base.publicMonth, label: "Public", tone: "public" },
    { month: base.base.fixMonth, label: "Fixes start", tone: "fix" },
  ];

  const set = (patch: Partial<State>) => setState((s) => ({ ...s, ...patch }));
  const pickScenario = (id: string) => {
    setState(defaults(id));
    setSelected(null);
    setMonth(0);
    setPlaying(!matchMedia("(prefers-reduced-motion: reduce)").matches);
  };
  const changed = Object.keys(state.overrides).length;
  const sliders = model.assumptions.filter((a) => a.slider);
  const scope = scenario?.scopes.find((s) => s.id === state.scope);
  const path = model.paths.find((p) => p.id === state.path);

  if (!scenario) return null;
  return (
    <div className="explorer" data-selected={selected !== null}>
      <header className="ex-head">
        <h1 className="sr-only">{scenario.title}</h1>
        <label className="ex-scenario">
          <span className="eyebrow">Scenario</span>
          <select
            value={state.scenario}
            onChange={(e) => pickScenario(e.target.value)}
            aria-label="Scenario"
          >
            {model.scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </label>
        <p className="ex-premise">
          <Text s={scenario.premise} />
        </p>
        {scenario.scopes.length > 1 && (
          <div className="ex-scope">
            <fieldset className="segmented" aria-label="Scope of the break">
              {scenario.scopes.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={s.id === state.scope}
                  onClick={() => set({ scope: s.id })}
                >
                  {s.label}
                </button>
              ))}
            </fieldset>
            {scope?.description && (
              <p className="ex-note">
                <Text s={scope.description} />
              </p>
            )}
          </div>
        )}
      </header>

      <section className="ex-stage" aria-label="The field">
        <Field
          graph={graph}
          run={run}
          month={month}
          selected={selected}
          onSelect={setSelected}
          mode={mode}
          onMode={setLive}
        />
        <fieldset className="ex-view segmented" aria-label="View" data-label-avoid>
          <button
            type="button"
            aria-pressed={mode === "auto" && live !== "2d"}
            onClick={() => setMode("auto")}
            disabled={live === "2d" && mode === "auto"}
          >
            3D
          </button>
          <button
            type="button"
            aria-pressed={mode === "2d" || live === "2d"}
            onClick={() => setMode("2d")}
          >
            Map
          </button>
        </fieldset>
        <FieldLegend recordedPast={scenario.recordedPast} />
      </section>

      <div className="ex-timeline">
        <Timeline
          months={121}
          month={month}
          year={state.year}
          rings={rings}
          markers={markers}
          playing={playing}
          onMonth={(m) => {
            setPlaying(false);
            setMonth(m);
          }}
          onPlay={(p) => {
            if (p && month >= 119.5) setMonth(0);
            setPlaying(p);
          }}
        />
      </div>

      <aside className="ex-detail" aria-label={selected !== null ? "Selected node" : "Overview"}>
        {selected !== null && graph.nodes[selected] ? (
          <NodePanel
            data={data}
            i={selected}
            run={run}
            summary={base.summaries[selected]}
            band={banded?.bands?.[selected] ?? null}
            month={month}
            year={state.year}
            onSelect={setSelected}
            onMonth={(m) => {
              setPlaying(false);
              setMonth(m);
            }}
          />
        ) : (
          <Overview
            data={data}
            run={run}
            rings={rings}
            month={month}
            timing={banded?.timing ?? base.timing}
            adversaryFirst={adversaryFirst}
            onSelect={setSelected}
            notes={notes}
          />
        )}
      </aside>

      <aside className="ex-settings" aria-label="Assumptions">
        <section>
          <h2 className="ex-h">Who finds it first</h2>
          <div className="paths" role="radiogroup" aria-label="Who finds the break">
            {model.paths.map((p) => (
              // biome-ignore lint/a11y/useSemanticElements: a card-style radio
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={p.id === state.path}
                className="path"
                onClick={() => set({ path: p.id })}
              >
                <b>{p.label}</b>
                <span>
                  <Text s={p.short} />
                </span>
              </button>
            ))}
          </div>
          {path && (
            <p className="ex-note">
              <Text s={path.description} />{" "}
              <Link href={`/channels?path=${path.id}`} className="more">
                Follow it through the channels
              </Link>
            </p>
          )}
        </section>
        {scenario.years[0] < scenario.years[1] && (
          <section>
            <div className="field-label">
              <span>Year of the break</span>
              <b className="mono">{state.year}</b>
            </div>
            <input
              type="range"
              min={scenario.years[0]}
              max={scenario.years[1]}
              step={1}
              value={state.year}
              style={
                {
                  "--fill": cssPct(
                    (state.year - scenario.years[0]) / (scenario.years[1] - scenario.years[0]),
                  ),
                } as React.CSSProperties
              }
              onChange={(e) => set({ year: Number(e.target.value) })}
              aria-label="Year of the break"
            />
            <p className="ex-note">
              <span className="chip chip-assumption">Assumption</span> The later the break, the
              further migration has gone. Migration follows each system's projected share of new
              cryptography.
            </p>
          </section>
        )}
        <section>
          <div className="ex-h-row">
            <h2 className="ex-h">Assumptions</h2>
            {changed > 0 && (
              <button type="button" className="link-button" onClick={() => set({ overrides: {} })}>
                Reset {changed}
              </button>
            )}
          </div>
          <p className="ex-note">
            Every slider is an assumption with a stated range and basis. Move one to see how much
            the outcome depends on it.
          </p>
          {GROUPS.map((grp) => {
            const items = sliders.filter((a) => a.group === grp.id);
            if (!items.length) return null;
            return (
              <div key={grp.id} className="sliders">
                <h3 className="eyebrow">{grp.label}</h3>
                {items.map((a) => (
                  <Slider
                    key={a.id}
                    a={a}
                    value={state.overrides[a.id] ?? a.value}
                    onChange={(v) =>
                      setState((s) => {
                        const o = { ...s.overrides };
                        if (Math.abs(v - a.value) < 1e-9) delete o[a.id];
                        else o[a.id] = v;
                        return { ...s, overrides: o };
                      })
                    }
                  />
                ))}
              </div>
            );
          })}
        </section>
      </aside>
    </div>
  );
}

// -----------------------------------------------------------------------------------------------

export function Slider({
  a,
  value,
  onChange,
}: {
  a: Assumption;
  value: number;
  onChange: (v: number) => void;
}) {
  const lo = a.low;
  const hi = a.high;
  const span = hi - lo || 1;
  const step = span / 100 >= 1 ? 1 : Number((span / 100).toPrecision(1));
  const fmt = (v: number) => {
    if (a.unit === "share") return pct(v);
    if (a.unit === "per year") return `${v.toFixed(2)}/yr`;
    if (a.unit === "x") return `${v.toFixed(2)}×`;
    const n = Math.abs(v) >= 10 ? Math.round(v) : Number(v.toFixed(1));
    return `${n} ${a.unit}`.trim();
  };
  const moved = Math.abs(value - a.value) > 1e-9;
  const plain = usePlain();
  return (
    <div className="slider" data-moved={moved}>
      <div className="field-label">
        <span title={plain(a.description)}>{a.label}</span>
        <b className="mono">{fmt(value)}</b>
      </div>
      <input
        type="range"
        min={lo}
        max={hi}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ "--fill": cssPct((value - lo) / span) } as React.CSSProperties}
        aria-label={a.label}
        aria-valuetext={fmt(value)}
      />
      <div className="slider-range mono">
        <span>{fmt(lo)}</span>
        <span className="conf" title={`Confidence: ${a.confidence}`}>
          <i data-on="true" />
          <i data-on={a.confidence !== "low"} />
          <i data-on={a.confidence === "high"} />
        </span>
        <span>{fmt(hi)}</span>
      </div>
      <details className="basis">
        <summary>Basis</summary>
        <p>
          <Text s={a.basis} />
        </p>
      </details>
    </div>
  );
}

function FieldLegend({ recordedPast }: { recordedPast: boolean }) {
  return (
    <div className="ex-legend" data-label-avoid>
      <span>
        <i className="lg-col" /> Height: share exposed
      </span>
      <span title="Dim while the break is held in secret, bright once it is public and in wide use">
        <i className="lg-glow" /> Glow: how widely it is used
      </span>
      <span>
        <i className="sw sw-c" /> Secrets readable
      </span>
      <span>
        <i className="sw sw-a" /> Forgeries accepted
      </span>
      <span>
        <i className="sw sw-fix" /> Fixed
      </span>
      {recordedPast && (
        <span className="muted" title="Traffic recorded before the break can be read later">
          Includes recorded past
        </span>
      )}
      <span className="chip chip-model">Model</span>
    </div>
  );
}

// -----------------------------------------------------------------------------------------------

interface OverviewProps {
  data: ExplorerData;
  run: ReturnType<typeof toFieldRun>;
  rings: Float32Array[];
  month: number;
  timing: { publicMonth: Band1; fixMonth: Band1; adversaryMonth: Band1 };
  /** Share of simulated discoveries in which an adversary learned before the public. */
  adversaryFirst: number;
  onSelect: (i: number) => void;
  notes: ExplorerData["scenarios"][number] | undefined;
}
interface Band1 {
  share: number;
  p10: number;
  p50: number;
  p90: number;
}

function when(b: Band1): { main: string; range: string } {
  if (b.share < 0.5) return { main: "Not within 10 yr", range: `in ${pct(b.share)} of runs it is` };
  return {
    main: duration(b.p50),
    range: `P10 ${duration(b.p10)}, P90 ${Number.isFinite(b.p90) ? duration(b.p90) : "never"}`,
  };
}

function Overview({
  data,
  run,
  rings,
  month,
  timing,
  adversaryFirst,
  onSelect,
  notes,
}: OverviewProps) {
  const { graph } = data;
  const exp = (i: number) =>
    1 - (1 - at(run.EC[i] as Float32Array, month)) * (1 - at(run.EA[i] as Float32Array, month));
  const reached = graph.nodes.filter((_, i) => (run.arrival[i] as number) <= month).length;
  const top = graph.nodes
    .map((n, i) => ({ n, i, e: exp(i) }))
    .filter((x) => x.n.ring >= 2 && x.e > 0.01)
    .sort((a, b) => b.e * (0.6 + b.n.crit / 5) - a.e * (0.6 + a.n.crit / 5))
    .slice(0, 8);
  const pub = when(timing.publicMonth);
  const fix = when(timing.fixMonth);
  return (
    <div className="panel">
      <div className="panel-head">
        <span className="eyebrow">{duration(month)} after the break</span>
        <span className="chip chip-model">Model</span>
      </div>
      <dl className="stats">
        <div>
          <dt>Reached</dt>
          <dd className="num">
            {reached}
            <span className="muted"> of {graph.nodes.length}</span>
          </dd>
          <small>nodes past 20% exposure</small>
        </div>
        <div>
          <dt>Society</dt>
          <dd className="num">{pct(at(rings[5] as Float32Array, month))}</dd>
          <small>weighted exposure, outer ring</small>
        </div>
        <div>
          <dt>Public</dt>
          <dd className="num">{pub.main}</dd>
          <small>{pub.range}</small>
        </div>
        <div>
          <dt>Fixes start</dt>
          <dd className="num">{fix.main}</dd>
          <small>{fix.range}</small>
        </div>
        <div className="wide">
          <dt>An adversary has it before the public</dt>
          <dd className="num">{pct(adversaryFirst)}</dd>
          <small>share of simulated discoveries</small>
        </div>
      </dl>
      <h2 className="ex-h">Most exposed now</h2>
      {top.length ? (
        <ul className="toplist">
          {top.map(({ n, i }) => (
            <li key={n.id}>
              <button type="button" onClick={() => onSelect(i)}>
                <span className="tl-name">{n.name}</span>
                <span className="tl-ring">{RING_LABELS[n.ring]}</span>
                <SplitBar
                  c={at(run.EC[i] as Float32Array, month)}
                  a={at(run.EA[i] as Float32Array, month)}
                />
                <span className="num">{pct(exp(i))}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="ex-note">
          Nothing beyond the primitives is exposed yet. Press play or drag the timeline.
        </p>
      )}
      <p className="ex-note">
        Select any column on the field for its detail, sources and dependencies.
      </p>
      {notes && notes.narrative.length > 0 && (
        <>
          <h2 className="ex-h">The scenario</h2>
          <Prose paragraphs={notes.narrative} className="prose prose-sm" />
        </>
      )}
      {notes && notes.precedents.length > 0 && (
        <>
          <h2 className="ex-h">What history says</h2>
          <ul className="precedents">
            {notes.precedents.map((p, k) => (
              <li key={k}>
                <Inline p={p} />
              </li>
            ))}
          </ul>
        </>
      )}
      {notes && notes.cases.length > 0 && (
        <p className="ex-note">
          Cases:{" "}
          {notes.cases.map((c, k) => (
            <span key={c.id}>
              {k > 0 && ", "}
              <Link href={`/record/${c.id}`}>
                {c.title} ({c.year})
              </Link>
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

// -----------------------------------------------------------------------------------------------

interface NodePanelProps {
  data: ExplorerData;
  i: number;
  run: ReturnType<typeof toFieldRun>;
  summary: import("@tephra/core/fallout").NodeSummary | undefined;
  band: { p10: Float32Array; p90: Float32Array } | null;
  month: number;
  year: number;
  onSelect: (i: number | null) => void;
  onMonth: (m: number) => void;
}

function NodePanel({
  data,
  i,
  run,
  summary,
  band,
  month,
  year,
  onSelect,
  onMonth,
}: NodePanelProps) {
  const { graph } = data;
  const n = graph.nodes[i];
  const model = data.model.nodes[i];
  const notes = data.nodes[i];
  if (!n || !model) return null;
  const C = run.EC[i] as Float32Array;
  const A = run.EA[i] as Float32Array;
  const e = 1 - (1 - at(C, month)) * (1 - at(A, month));
  const deps = graph.edges
    .filter((x) => x.to === i)
    .sort((a, b) => b.w - a.w)
    .slice(0, 12);
  const feeds = graph.edges
    .filter((x) => x.from === i)
    .sort((a, b) => b.w - a.w)
    .slice(0, 12);
  // The exposure shown is the other node's, on the facet the edge touches there: what fails
  // upstream for a dependency, what it causes downstream for a dependent.
  const edgeRow = (x: FieldEdge, side: "from" | "to") => {
    const other = x[side];
    const o = graph.nodes[other];
    if (!o) return null;
    const facet = side === "from" ? x.facet : (x.as ?? x.facet);
    const oe = at((facet === "C" ? run.EC : run.EA)[other] as Float32Array, month);
    return (
      <li key={`${o.id}-${x.facet}-${x.as ?? x.facet}-${x.implicit ? "i" : "e"}`}>
        <button type="button" onClick={() => onSelect(other)}>
          <FacetBadge facet={x.facet} as={x.as} />
          <span className="tl-name">{o.name}</span>
          <span className="tl-ring">{strength(x.w)}</span>
          <span className="num">{pct(oe)}</span>
        </button>
      </li>
    );
  };
  return (
    <div className="panel">
      <button type="button" className="back" onClick={() => onSelect(null)}>
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <path
            d="M10 3 5 8l5 5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
        Overview
      </button>
      <span className="eyebrow">
        {RING_LABELS[n.ring]}
        {n.domain ? ` · ${DOMAIN_NAMES[n.domain]}` : ""}
      </span>
      <h2 className="panel-title">{n.name}</h2>
      <p className="panel-summary">
        <Text s={model.summary} />
      </p>
      <dl className="stats">
        <div>
          <dt>Exposed now</dt>
          <dd className="num">{pct(e)}</dd>
        </div>
        <div>
          <dt>Peak</dt>
          <dd className="num">{summary ? pct(summary.peak) : "n/a"}</dd>
          {summary && summary.peak > 0.01 && <small>at {duration(summary.peakMonth)}</small>}
        </div>
        <div>
          <dt>Reached</dt>
          <dd className="num">{summary ? within(summary.arrival, MONTHS) : ""}</dd>
          <small>first past 20%</small>
        </div>
        <div>
          <dt>Recovers in</dt>
          <dd className="num">{summary ? RECOVERABILITY_LABEL[summary.recoverability] : "n/a"}</dd>
        </div>
      </dl>
      {summary && summary.permanent.length > 0 && (
        <p className="permanent">
          {summary.permanent.map((p) => (
            <span key={p} className="chip chip-permanent">
              {PERMANENT_LABEL[p]}
            </span>
          ))}
          {summary.permanent.includes("recorded-past") && summary.past > 0 && (
            <span className="muted">
              {" "}
              {pct(summary.past)} of the recorded past becomes readable.
            </span>
          )}
        </p>
      )}
      <ExposureChart C={C} A={A} band={band} month={month} year={year} onMonth={onMonth} />
      <p className="ex-note">
        <span className="chip chip-model">Model</span> Exposure is the share of this system whose
        protection the break defeats, after the fixes deployed so far.
      </p>
      {notes && notes.detail.length > 0 && (
        <Prose paragraphs={notes.detail} className="prose prose-sm" />
      )}
      {deps.length > 0 && (
        <>
          <h3 className="ex-h">Depends on</h3>
          <ul className="toplist edges">{deps.map((x) => edgeRow(x, "from"))}</ul>
        </>
      )}
      {feeds.length > 0 && (
        <>
          <h3 className="ex-h">Carries the failure to</h3>
          <ul className="toplist edges">{feeds.map((x) => edgeRow(x, "to"))}</ul>
        </>
      )}
      {notes && notes.facts.length > 0 && (
        <>
          <h3 className="ex-h">On the record</h3>
          <ul className="facts">
            {notes.facts.map((f) => (
              <li key={f.id}>
                <span className="chip chip-record">Record</span> {f.claim}
                <Cites refs={f.sources} />
              </li>
            ))}
          </ul>
        </>
      )}
      <p>
        <Link className="more" href={`/atlas/${n.id}`}>
          Everything on {n.name} in the Atlas
        </Link>
      </p>
    </div>
  );
}
