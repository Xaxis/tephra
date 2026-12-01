import type { Metadata } from "next";
import Link from "next/link";
import { T } from "../../components/T";
import { data } from "../../lib/data";

export const metadata: Metadata = {
  title: "Record",
  description:
    "Real cryptographic breaks, backdoors and compromises, with dated timelines from discovery to disclosure, fix and exploitation. Documented history only.",
};

const CLASS_LABEL: Record<string, string> = {
  "design-backdoor": "Backdoored designs",
  "primitive-break": "Primitives broken",
  implementation: "Implementation failures",
  randomness: "Bad randomness",
  "pki-compromise": "Trust anchors compromised",
  leak: "Held, then leaked",
  protocol: "Protocol flaws",
  "supply-chain": "Supply chain",
  pqc: "Post-quantum candidates broken",
};

export default function RecordPage() {
  const d = data();
  const cases = [...d.cases].sort((a, b) => a.year - b.year);
  const lo = Math.min(...cases.map((c) => c.year), 2000);
  const hi = Math.max(...cases.map((c) => c.year), 2026);
  const x = (y: number) => ((y - lo) / Math.max(1, hi - lo)) * 100;
  const decades = Array.from(
    { length: Math.floor(hi / 10) - Math.ceil(lo / 10) + 1 },
    (_, k) => (Math.ceil(lo / 10) + k) * 10,
  );
  const classes = [...new Set(cases.map((c) => c.class))];
  return (
    <div className="page">
      <header className="page-head">
        <span className="eyebrow">
          <span className="chip chip-record">Record</span>
        </span>
        <h1>It has happened before</h1>
        <p className="lede">
          Documented cases only: what broke, who found it, who knew and for how long, and how it was
          fixed. These intervals are what the Channels model is calibrated against.
        </p>
      </header>
      {cases.length === 0 ? (
        <p className="muted">The case record is being compiled.</p>
      ) : (
        <>
          <nav className="history" aria-label="Cases by year">
            {cases.map((c) => (
              <Link
                key={c.id}
                href={`/record/${c.id}`}
                style={{ left: `${x(c.year)}%` }}
                title={`${c.title} (${c.year})`}
              />
            ))}
            {decades.map((y) => (
              <span key={y} style={{ left: `${x(y)}%` }}>
                {y}
              </span>
            ))}
          </nav>
          {classes.map((k) => (
            <section key={k}>
              <div className="group-head">
                <h2>{CLASS_LABEL[k] ?? k}</h2>
              </div>
              <div className="list-grid">
                {cases
                  .filter((c) => c.class === k)
                  .map((c) => (
                    <Link key={c.id} href={`/record/${c.id}`} className="list-card">
                      <span className="meta">
                        {c.year} · {c.events.length} events
                      </span>
                      <h3>{c.title}</h3>
                      <p>
                        <T s={c.summary} plain />
                      </p>
                    </Link>
                  ))}
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
