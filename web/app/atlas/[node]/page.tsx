import { MONTHS } from "@tephra/core/fallout";
import { DOMAIN_NAMES } from "@tephra/core/names";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cites } from "../../../components/Cites";
import { FacetBadge } from "../../../components/FacetBadge";
import { FieldSVG } from "../../../components/field/FieldSVG";
import { Inline, Prose } from "../../../components/Prose";
import { Quantity } from "../../../components/Quantity";
import { T } from "../../../components/T";
import { data } from "../../../lib/data";
import { explorerData } from "../../../lib/explorer-data";
import { duration, PERMANENT_LABEL, pct, RECOVERABILITY_LABEL, within } from "../../../lib/format";
import { RING_LABELS } from "../../../lib/layout";
import { allScenarioStats } from "../../../lib/scenario-stats";
import { para, paras, refs } from "../../../lib/text";

export const dynamicParams = false;

export function generateStaticParams() {
  return data().nodes.map((n) => ({ node: n.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ node: string }>;
}): Promise<Metadata> {
  const { node } = await params;
  const n = data().nodes.find((x) => x.id === node);
  return n ? { title: n.name, description: n.summary } : {};
}

const strength = (w: number) =>
  w >= 0.75 ? "core" : w >= 0.45 ? "major" : w >= 0.2 ? "partial" : "minor";
const share = (v: number) => pct(v);
const months = (v: number) => duration(v);
const years = (v: number) => `${Math.round(v)} yr`;

export default async function NodePage({ params }: { params: Promise<{ node: string }> }) {
  const { node } = await params;
  const d = data();
  const ex = explorerData();
  const i = d.nodes.findIndex((n) => n.id === node);
  const n = d.nodes[i];
  if (!n) notFound();
  const g = ex.graph;
  const incoming = g.edges.filter((e) => e.to === i).sort((a, b) => b.w - a.w);
  const outgoing = g.edges.filter((e) => e.from === i).sort((a, b) => b.w - a.w);
  const stats = allScenarioStats();
  const facts = n.facts.flatMap((id) => d.facts.filter((f) => f.id === id));
  const edgeSources = d.edges
    .filter((e) => e.from === n.id || e.to === n.id)
    .flatMap((e) => e.sources);
  const sources = [...new Set([...n.sources, ...facts.flatMap((f) => f.sources), ...edgeSources])];
  const edgeList = (list: typeof incoming, other: "from" | "to") => (
    <ul className="toplist edges">
      {list.map((e) => {
        const o = g.nodes[e[other]];
        if (!o) return null;
        return (
          <li key={`${o.id}-${e.facet}-${e.as ?? e.facet}-${e.implicit ? "i" : "e"}`}>
            <Link href={`/atlas/${o.id}`} className="row-link">
              <FacetBadge facet={e.facet} as={e.as} />
              <span className="tl-name">{o.name}</span>
              <span className="tl-ring">{e.implicit ? "uses" : strength(e.w)}</span>
              <span className="num">{pct(e.w)}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
  return (
    <div className="page">
      <header className="node-hero">
        <div className="page-head" style={{ marginBottom: 0 }}>
          <span className="eyebrow">
            <Link href="/atlas">Atlas</Link> · {RING_LABELS[n.ring]}
            {n.domain ? ` · ${DOMAIN_NAMES[n.domain]}` : ""}
          </span>
          <h1>{n.name}</h1>
          <p className="lede">
            <T s={n.summary} />
          </p>
          {n.detail && <Prose paragraphs={paras([n.detail])} className="prose" />}
          <p>
            <Link className="more" href={`/field/${stats[0]?.scenario.id ?? "crqc"}?node=${n.id}`}>
              See it on the field
            </Link>
          </p>
        </div>
        <FieldSVG
          graph={g}
          run={null}
          month={0}
          selected={i}
          labels={false}
          title={`${n.name} on the field`}
        />
      </header>

      <div className="split">
        <div>
          <h2 className="ex-h">Under each scenario</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Scenario, at its defaults</th>
                  <th scope="col">Peak</th>
                  <th scope="col">Reached</th>
                  <th scope="col">Recovers</th>
                </tr>
              </thead>
              <tbody>
                {stats.map((s) => {
                  const x = s.result.summaries[i];
                  if (!x) return null;
                  return (
                    <tr key={s.scenario.id}>
                      <td>
                        <Link href={`/field/${s.scenario.id}?node=${n.id}`}>
                          {s.scenario.title}
                        </Link>
                        {x.permanent.length > 0 && (
                          <span className="muted">
                            {" "}
                            {x.permanent.map((p) => PERMANENT_LABEL[p]).join("; ")}
                          </span>
                        )}
                      </td>
                      <td className="num">{pct(x.peak)}</td>
                      <td className="num">{within(x.arrival, MONTHS)}</td>
                      <td>{RECOVERABILITY_LABEL[x.recoverability]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="ex-note">
            <span className="chip chip-model">Model</span> Central runs. Open a scenario to change
            its assumptions.
          </p>

          {(["C", "A"] as const).map((f) =>
            n.facets[f]?.length ? (
              <section key={f}>
                <h2 className="ex-h">
                  {f === "C" ? "What keeps its secrets" : "What keeps it authentic"}{" "}
                  <span className={`facet facet-${f.toLowerCase()}`}>{f}</span>
                </h2>
                {n.facets[f]?.map((part) => (
                  <div key={part.part} className="facet-part">
                    <h3 className="eyebrow">{part.part}</h3>
                    {part.configs.map((c) => (
                      <div key={c.id} className="config">
                        <Quantity q={c.share} label={`${c.label} (${c.asOf})`} fmt={share} />
                        <span className="muted config-needs">
                          Needs{" "}
                          {c.needs.map((p, k) => (
                            <span key={p}>
                              {k > 0 && (c.rule === "all" ? " and " : " or ")}
                              <Link href={`/atlas/${p}`}>
                                {d.nodes.find((x) => x.id === p)?.name ?? p}
                              </Link>
                            </span>
                          ))}
                          {c.rule === "all" && c.needs.length > 1 ? ": broken only if all are" : ""}
                          {c.projection.length > 0 &&
                            `. Projected: ${c.projection.map((a) => `${a.year} ${a.share.kind === "ref" ? "shared" : pct(a.share.value)}`).join(", ")}`}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </section>
            ) : null,
          )}

          <h2 className="ex-h">Its numbers</h2>
          <Quantity q={n.criticality} label="Criticality (1 to 5)" />
          {n.replacementMonths && (
            <Quantity q={n.replacementMonths} label="Half replaced in" fmt={months} />
          )}
          {n.secrecyYears && (
            <Quantity q={n.secrecyYears} label="Secrets stay sensitive for" fmt={years} />
          )}
          {(n.flags.hardwareBound || n.flags.irreversible) && (
            <p className="ex-note">
              {n.flags.hardwareBound &&
                "Keys or algorithms live in hardware that must be physically replaced. "}
              {n.flags.irreversible && "Actions accepted on a forgery cannot be undone."}
            </p>
          )}

          {facts.length > 0 && (
            <>
              <h2 className="ex-h">On the record</h2>
              <ul className="facts">
                {facts.map((f) => (
                  <li key={f.id} id={`fact-${f.id}`}>
                    <span className="chip chip-record">Record</span> {f.claim}{" "}
                    <Cites refs={refs(f.sources)} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <aside className="aside-card">
          {incoming.length > 0 && (
            <>
              <h2>Depends on</h2>
              {edgeList(incoming, "from")}
            </>
          )}
          {outgoing.length > 0 && (
            <>
              <h2>Carries failure to</h2>
              {edgeList(outgoing, "to")}
            </>
          )}
          {sources.length > 0 && (
            <>
              <h2>Sources</h2>
              <p className="ex-note">
                <Inline p={para(sources.map((s) => `[@${s}]`).join(" "))} />
              </p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
