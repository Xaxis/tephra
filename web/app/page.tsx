import Link from "next/link";
import { FieldSVG } from "../components/field/FieldSVG";
import { HeroField } from "../components/HeroField";
import { T } from "../components/T";
import { data } from "../lib/data";
import { explorerData } from "../lib/explorer-data";
import { duration, pct } from "../lib/format";
import { RING_LABELS } from "../lib/layout";
import { allScenarioStats } from "../lib/scenario-stats";
import { HERO_END_MONTH } from "../lib/site";

/** Counts every quantity in the dataset by kind, for the honesty ledger. */
function ledger(x: unknown, out = { record: 0, assumption: 0 }) {
  if (Array.isArray(x)) for (const v of x) ledger(v, out);
  else if (x && typeof x === "object") {
    const o = x as Record<string, unknown>;
    if (o.kind === "record" && "fact" in o) out.record++;
    else if (o.kind === "assumption" && "basis" in o) out.assumption++;
    for (const v of Object.values(o)) ledger(v, out);
  }
  return out;
}

const THUMB_MONTH = 36;

export default function Home() {
  const d = data();
  const ex = explorerData();
  const stats = allScenarioStats();
  const first = stats[0];
  const counts = ledger([
    d.nodes,
    d.edges,
    d.scenarios,
    d.channels,
    d.paths,
    d.assumptions,
    d.assets,
  ]);
  const years = d.cases.map((c) => c.year);
  return (
    <>
      <section className="hero">
        <div className="hero-field" aria-hidden="true">
          {first && <HeroField model={ex.model} graph={ex.graph} scenario={first.scenario.id} />}
        </div>
        <div className="hero-copy">
          <span className="eyebrow">An open map of cryptographic failure</span>
          <h1 className="display">What falls when cryptography fails</h1>
          <p className="lede">
            Tephra is everything a volcano throws into the sky and lays down for miles around. This
            is a map of the same thing for cryptography: when one primitive breaks, how the failure
            falls through protocols, systems, sectors and society, and how knowledge of the break
            travels from whoever finds it to everyone else.
          </p>
          <div className="hero-actions">
            {first && (
              <Link className="button button-primary" href={`/field/${first.scenario.id}`}>
                Watch a break spread
              </Link>
            )}
            <Link className="button" href="/channels">
              Follow a discovery
            </Link>
          </div>
          {first && (
            <p className="hero-caption">
              <span className="chip chip-model">Model</span> {first.scenario.title}, from the break
              to {duration(HERO_END_MONTH)} after it.
            </p>
          )}
        </div>
      </section>

      <section className="home-band">
        <div className="home-read">
          <div>
            <svg viewBox="0 0 64 64" aria-hidden="true">
              {[10, 18, 26].map((r) => (
                <circle
                  key={r}
                  cx={32}
                  cy={32}
                  r={r}
                  fill="none"
                  stroke="var(--line-3)"
                  strokeWidth={1}
                />
              ))}
              <circle cx={32} cy={32} r={4} fill="var(--ember)" />
            </svg>
            <h2>Strata</h2>
            <p>
              The vent holds the primitives. Each ring outward depends on the one inside it:{" "}
              {RING_LABELS.map((r) => r.toLowerCase()).join(", ")}.
            </p>
          </div>
          <div>
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <rect x={12} y={34} width={8} height={18} rx={1.5} fill="var(--heat-2)" />
              <rect x={28} y={16} width={8} height={36} rx={1.5} fill="var(--heat-4)" />
              <rect x={44} y={42} width={8} height={10} rx={1.5} fill="var(--heat-1)" />
            </svg>
            <h2>Columns</h2>
            <p>
              Every system is a column. Its height is the share of it the break exposes right now,
              after the fixes so far.
            </p>
          </div>
          <div>
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <circle cx={20} cy={26} r={9} fill="var(--ember)" />
              <circle cx={44} cy={26} r={9} fill="var(--lightning)" />
              <circle cx={32} cy={46} r={9} fill="var(--pumice)" />
            </svg>
            <h2>Color</h2>
            <p>
              Ember: secrets become readable. Violet: forgeries are accepted. A column glows as the
              break is used more widely: dim while it is secret, bright once it is public. Cooling
              blue: fixed.
            </p>
          </div>
        </div>
      </section>

      <section className="home-section">
        <header className="section-head">
          <span className="eyebrow">Scenarios</span>
          <h2 className="display">Assume this breaks</h2>
          <p className="lede">
            Each scenario states a break as an assumption, never as a method, and follows it to its
            consequences. Open one to change who finds it, when, and every assumption behind it.
          </p>
        </header>
        <div className="scenario-grid">
          {stats.map((s) => (
            <Link key={s.scenario.id} href={`/field/${s.scenario.id}`} className="scenario-card">
              <FieldSVG
                graph={ex.graph}
                run={s.run}
                month={THUMB_MONTH}
                labels={false}
                edges={false}
                className="scenario-thumb"
                title={`${s.scenario.title}: the field ${duration(THUMB_MONTH)} after the break`}
              />
              <div className="scenario-body">
                <h3>{s.scenario.title}</h3>
                <p>
                  <T s={s.scenario.short} plain />
                </p>
                <dl>
                  <div>
                    <dt>Society, at worst</dt>
                    <dd className="num">{pct(s.societyPeak)}</dd>
                  </div>
                  <div>
                    <dt>Public after</dt>
                    <dd className="num">
                      {Number.isFinite(s.publicMonth) ? duration(s.publicMonth) : "years"}
                    </dd>
                  </div>
                  <div>
                    <dt>Hostile first</dt>
                    <dd className="num">{pct(s.adversaryFirst)}</dd>
                  </div>
                </dl>
              </div>
            </Link>
          ))}
        </div>
        <p className="ex-note center">
          <span className="chip chip-model">Model</span> Central runs at each scenario's defaults.
          Thumbnails show {duration(THUMB_MONTH)} after the break.
        </p>
      </section>

      <section className="home-section home-ledger">
        <header className="section-head">
          <span className="eyebrow">Method</span>
          <h2 className="display">History and projection never mix</h2>
          <p className="lede">
            Every number on this site is one of three things, and says which. Nothing is typed into
            a page: it all comes from versioned data you can download, check and correct.
          </p>
        </header>
        <div className="ledger">
          <div>
            <span className="chip chip-record">Record</span>
            <b className="num">{d.facts.length.toLocaleString("en-US")}</b>
            <p>
              documented facts, each with a verbatim quote from one of{" "}
              {d.sources.length.toLocaleString("en-US")} sources. {counts.record} model inputs are
              records.
            </p>
          </div>
          <div>
            <span className="chip chip-assumption">Assumption</span>
            <b className="num">{counts.assumption.toLocaleString("en-US")}</b>
            <p>
              model inputs chosen by judgment, each with a range, a confidence and a stated basis.
              Most are sliders.
            </p>
          </div>
          <div>
            <span className="chip chip-model">Model</span>
            <b className="num">2</b>
            <p>
              models: fallout through the dependency graph, and the spread of knowledge through the
              channels. Both run in your browser.
            </p>
          </div>
        </div>
        <p className="center">
          <Link className="more" href="/method">
            How the models work
          </Link>
        </p>
      </section>

      {d.cases.length > 0 && (
        <section className="home-section">
          <header className="section-head">
            <span className="eyebrow">Record</span>
            <h2 className="display">It has happened before</h2>
            <p className="lede">
              {d.cases.length} real breaks and compromises from {Math.min(...years)} to{" "}
              {Math.max(...years)}, with the days between finding, telling and fixing.
            </p>
          </header>
          <div className="case-strip">
            {[...d.cases]
              .sort((a, b) => a.year - b.year)
              .map((c) => (
                <Link key={c.id} href={`/record/${c.id}`} className="case-chip">
                  <span className="mono">{c.year}</span>
                  {c.title}
                </Link>
              ))}
          </div>
        </section>
      )}

      <section className="home-section home-guard" id="guardrails">
        <div>
          <span className="eyebrow">Guardrails</span>
          <h2 className="display">Impact and response, nothing else</h2>
        </div>
        <div className="prose">
          <p>
            Tephra contains no exploit code, attack procedures or parameters that help anyone break
            anything. Every break is stated as an assumption: assume this primitive is broken, with
            this capability, discovered by this kind of actor. What follows is a model of
            consequences and of response, built from public sources.
          </p>
          <p>
            <Link className="more" href="/method#guardrails">
              Read the guardrails
            </Link>
          </p>
        </div>
      </section>
    </>
  );
}
