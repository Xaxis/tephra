import { DOMAIN_NAMES } from "@tephra/core/names";
import type { Metadata } from "next";
import Link from "next/link";
import { FieldSVG } from "../../components/field/FieldSVG";
import { T } from "../../components/T";
import { data } from "../../lib/data";
import { explorerData } from "../../lib/explorer-data";
import { RING_LABELS } from "../../lib/layout";

export const metadata: Metadata = {
  title: "Atlas",
  description:
    "Every primitive, foundation, protocol, system, sector and part of society in Tephra's dependency graph, with what it depends on, what depends on it, and its sources.",
};

const RING_NOTE = [
  "The mathematical building blocks. Scenarios break these.",
  "Libraries, trust anchors and hardware that hold keys and implement the primitives.",
  "How the building blocks are combined to protect a channel, a signature or a store.",
  "What people and organizations actually run.",
  "Whole sectors, exposed through the systems they depend on.",
  "What a society loses: privacy, money, trust in software, identity, safety, the past.",
];

export default function AtlasPage() {
  const d = data();
  const ex = explorerData();
  const dependents = new Map<string, number>();
  const deps = new Map<string, number>();
  for (const e of ex.graph.edges) {
    const from = ex.graph.nodes[e.from]?.id as string;
    const to = ex.graph.nodes[e.to]?.id as string;
    dependents.set(from, (dependents.get(from) ?? 0) + 1);
    deps.set(to, (deps.get(to) ?? 0) + 1);
  }
  return (
    <div className="page">
      <header className="node-hero">
        <div className="page-head" style={{ marginBottom: 0 }}>
          <span className="eyebrow">Atlas</span>
          <h1>Everything that can fall</h1>
          <p className="lede">
            {d.nodes.length} nodes in six strata and {d.edges.length} explicit dependencies between
            them, each with its sources. Primitives sit at the vent; society is the outer ring.
          </p>
        </div>
        <FieldSVG
          graph={ex.graph}
          run={null}
          month={0}
          labels
          title="The dependency graph seen from above"
        />
      </header>
      {RING_LABELS.map((ring, r) => (
        <section key={ring} className="atlas-ring" id={ring.toLowerCase()}>
          <div className="group-head">
            <h2>{ring}</h2>
            <span className="muted">{RING_NOTE[r]}</span>
          </div>
          <div className="list-grid">
            {d.nodes
              .filter((n) => n.ring === r)
              .map((n) => (
                <Link key={n.id} href={`/atlas/${n.id}`} className="list-card">
                  <span className="meta">
                    {n.domain ? DOMAIN_NAMES[n.domain] : "Primitive"} · {deps.get(n.id) ?? 0} in,{" "}
                    {dependents.get(n.id) ?? 0} out
                    {n.facts.length ? ` · ${n.facts.length} facts` : ""}
                  </span>
                  <h3>{n.name}</h3>
                  <p>
                    <T s={n.summary} plain />
                  </p>
                </Link>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
