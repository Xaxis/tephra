import { HORIZON_DAYS } from "@tephra/core/dissemination";
import { ARRIVAL, MONTHS, RECOVERY } from "@tephra/core/fallout";
import type { Metadata } from "next";
import Link from "next/link";
import { Quantity } from "../../components/Quantity";
import { data } from "../../lib/data";
import { duration, pct } from "../../lib/format";
import { RING_LABELS } from "../../lib/layout";
import { REPO } from "../../lib/site";
import { BAND_SAMPLES } from "../../lib/use-fallout";

export const metadata: Metadata = {
  title: "Method",
  description:
    "How Tephra's two models work: fallout propagation through the dependency graph, and the dissemination of knowledge of a break. Every assumption, its range and basis, and the guardrails.",
};

const GROUP_LABEL: Record<string, string> = {
  model: "Propagation",
  exploitation: "Exploitation",
  remediation: "Remediation",
  migration: "Migration",
  dissemination: "Who learns, and when",
  capacity: "Capacity",
};

function fmt(unit: string) {
  return (v: number) => {
    if (unit === "share") return pct(v);
    if (unit === "per year") return `${v.toFixed(2)} a year`;
    if (unit === "x") return `${v.toFixed(2)}×`;
    return `${Number(v.toFixed(2))} ${unit}`.trim();
  };
}

export default function MethodPage() {
  const d = data();
  const groups = [...new Set(d.assumptions.map((a) => a.group))];
  return (
    <div className="page">
      <header className="page-head">
        <span className="eyebrow">Method</span>
        <h1>How the models work</h1>
        <p className="lede">
          Two small models over one dataset. They are meant to be simple enough to read in an
          afternoon and honest about what they do not know. Everything they use is in{" "}
          <Link href="/data">the data</Link>, and every input is marked as a record or an
          assumption.
        </p>
      </header>
      <div className="split">
        <article className="prose">
          <h2 id="fallout">The fallout model</h2>
          <p>
            The world is drawn as a graph of {d.nodes.length} nodes in six strata:{" "}
            {RING_LABELS.map((r) => r.toLowerCase()).join(", ")}. A scenario breaks one or more
            primitives with a stated capability. Failure then flows outward along {d.edges.length}{" "}
            dependencies, month by month, for {duration(MONTHS)}.
          </p>
          <h3>Two kinds of failure</h3>
          <p>
            Every node can fail in two ways, tracked separately: <strong>confidentiality</strong>{" "}
            (secrets become readable) and <strong>authenticity</strong> (forgeries are accepted). A
            broken signature scheme does not expose traffic; a broken key exchange does not let
            anyone forge an update. Keeping them apart is what makes the outer strata make sense.
          </p>
          <h3>What a protocol is made of</h3>
          <p>
            A protocol or foundation lists its parts (key exchange, certificates, bulk encryption)
            and, for each part, the mix of configurations in use with their shares: how much TLS
            uses hybrid post-quantum key exchange, how much still signs with RSA. A configuration
            names the primitives it needs. A hybrid needs all of them to break; a fallback breaks if
            any does. Shares carry projection anchors for future years, so a break in a later year
            meets a more migrated world.
          </p>
          <h3>Propagation</h3>
          <p>
            For each node and failure mode, the share left vulnerable before remediation at month{" "}
            <code>t</code> is
          </p>
          <pre>
            <code>V(t) = 1 - (1 - origin) × (1 - own(t)) × Π (1 - w × E_dep(t - lag))</code>
          </pre>
          <p>
            where <code>origin</code> is the break itself (primitives only), <code>own(t)</code> is
            the broken share of its own configuration mix, and the product runs over its
            dependencies, each with a strength <code>w</code> and a lag. Harm reaches protocols at
            once and each stratum beyond them some months later.
          </p>
          <p>
            That product says a system fails if any protocol it runs on fails. A sector, or a part
            of society, is not run on its systems but made of them, so it takes their weighted share
            instead, and is never more exposed than the most exposed system in it:
          </p>
          <pre>
            <code>V(t) = Σ w × E_sys(t - lag) / max(1, Σ w)</code>
          </pre>
          <p>Exposure is what is left after remediation:</p>
          <pre>
            <code>E(t) = V(t) × (1 - R(t))</code>
          </pre>
          <h3>Remediation</h3>
          <p>
            Remediation <code>R(t)</code> follows a log-logistic curve, the shape measured for past
            cryptographic replacements (fast at first, then a long tail). It starts when a fix
            exists or the break is public, whichever comes first, as simulated by the Channels
            model, and has a median set per node: weeks for a browser, years for payment cards,
            decades for satellites and control systems. Those medians are fitted to replacing an
            algorithm. A break that a patch fixes (a library bug) or a distrust fixes (a compromised
            authority) spreads faster, so those scopes scale every median by a patch or distrust
            speed, listed with the other assumptions below.
          </p>
          <p>
            A node replaces what it runs itself on its own clock. What it inherits from a dependency
            is fixed only once the fix has spread upstream and the node has taken it, so the slower
            of the two governs. No system recovers before the protocol it runs on, and a system that
            migrates slowly stays exposed after its protocol is fixed. When exposure is still above{" "}
            {pct(RECOVERY)} after {duration(MONTHS)}, the Field says the node does not recover
            within the window, not that it never will.
          </p>
          <h3>The recorded past</h3>
          <p>
            Where a scenario reaches traffic recorded before the break (a quantum computer reading
            harvested traffic), the model also estimates the share of each node's past secrets that
            become readable. No remediation reverses that; the Field marks it as permanent, as it
            does forged actions that cannot be undone.
          </p>
          <h3>Exploitation</h3>
          <p>
            Exposure says what <em>could</em> be attacked. How much is attacked depends on capacity
            (a first quantum computer breaks a few keys a day; a classical break may be cheap at
            once) and on who knows: while the break is secret only its holder uses it, narrowly;
            once public, it is weaponized within months. The field draws this pressure as each
            column's glow, the plume and the embers along each dependency: a break held in secret
            stands tall but dark, and ignites when it goes public.
          </p>
          <h3>Reading the outputs</h3>
          <p>
            A node is <em>reached</em> when its exposure first passes {pct(ARRIVAL)}, and counts as
            recovered when it falls back under {pct(RECOVERY)}. Recoverability is how long that
            takes, going forward. The central run uses every assumption at its stated value and the
            median timing of the Channels model; the range shown on each node is the 10th to 90th
            percentile across {BAND_SAMPLES} runs in which every assumption is drawn from a
            triangular distribution over its low, value and high, with timings drawn from the
            Channels model's runs.
          </p>

          <h2 id="channels">The dissemination model</h2>
          <p>
            Knowledge of a break travels through {d.actors.length} kinds of actor and{" "}
            {d.channels.length} channels between them: researchers report to vendors or
            coordinators, an agency submits a break to its equities review, a review board decides
            to disclose or retain, embargo partners are told, fixes ship, advisories go out, and
            things leak. Each channel fires with a probability once its sender knows, after a delay
            drawn from a stated distribution. Channels from one actor can be alternatives (a review
            board discloses <em>or</em> retains), and some fire only while the break is still secret
            (detection of use in the wild).
          </p>
          <p>
            One run is a short discrete-event simulation over {Math.round(HORIZON_DAYS / 365.25)}{" "}
            years. It records when the public learned, when a fix shipped, when a hostile actor
            first knew, and how it ended: coordinated disclosure, open publication, held then
            disclosed, leaked, detected in the wild, or still secret. The Channels page runs
            thousands; the Field takes its timings from them.
          </p>
          <p>
            Its delays are compared against the intervals of real cases on{" "}
            <Link href="/record">the Record</Link>: days from report to disclosure, disclosure to
            patch, disclosure to exploitation, and the years some breaks were held. Nothing has been
            published on rediscovery or leak rates for cryptographic breaks specifically, so those
            rest on software vulnerability studies and carry low confidence.
          </p>

          <h2 id="limits">What the models are not</h2>
          <ul>
            <li>
              Not a forecast. They answer &ldquo;if this broke, what follows?&rdquo;, not
              &ldquo;will it break?&rdquo;.
            </li>
            <li>
              Not a measurement of harm in money or lives. Exposure is the share of a system's
              protection that is defeated, weighted by how critical it is.
            </li>
            <li>
              Not complete. The graph is coarse on purpose; many dependencies are unmeasured, and
              the data says so where they are.
            </li>
            <li>
              Not independent of judgment. Every judgment is an assumption with a range and a basis,
              and every one of the sliders lets you replace it with your own.
            </li>
          </ul>

          <h2 id="guardrails">Guardrails</h2>
          <p>
            Tephra models impact and response from public sources. It contains no exploit code, no
            attack procedures and no parameters that help anyone break anything. A break is always
            stated as an assumption: assume this primitive is broken, with this capability, found by
            this kind of actor. The research corpus records what happened and what is projected, and
            keeps the two apart; on every page, documented history is marked
            <span className="chip chip-record">Record</span> and projection{" "}
            <span className="chip chip-model">Model</span>, and every model input is a record or an{" "}
            <span className="chip chip-assumption">Assumption</span>.
          </p>
          <p>
            Every claim cites a source that was opened and read, with the verbatim quote that
            supports it kept in the data. If you find a claim that its source does not support, or a
            source that has moved, <a href={`${REPO}/issues`}>open an issue</a>.
          </p>

          <h2 id="assumptions">Every shared assumption</h2>
          <p>
            These apply across scenarios. Scenario-specific assumptions (capacity, severity) and
            node-specific ones (shares, replacement times) are on each scenario and in the{" "}
            <Link href="/atlas">Atlas</Link>.
          </p>
          {groups.map((g) => (
            <section key={g}>
              <h3>{GROUP_LABEL[g] ?? g}</h3>
              {d.assumptions
                .filter((a) => a.group === g)
                .map((a) => (
                  <Quantity key={a.id} q={a} label={a.label} fmt={fmt(a.unit)} />
                ))}
            </section>
          ))}
        </article>
        <aside className="aside-card">
          <h2>On this page</h2>
          <ul className="plain">
            <li>
              <a href="#fallout">The fallout model</a>
            </li>
            <li>
              <a href="#channels">The dissemination model</a>
            </li>
            <li>
              <a href="#limits">What the models are not</a>
            </li>
            <li>
              <a href="#guardrails">Guardrails</a>
            </li>
            <li>
              <a href="#assumptions">Every shared assumption</a>
            </li>
          </ul>
          <h2>Run them yourself</h2>
          <p className="ex-note">
            Both models are plain TypeScript in <a href={`${REPO}/tree/main/core`}>core/</a> and run
            from the command line as well as in the browser.
          </p>
        </aside>
      </div>
    </div>
  );
}
