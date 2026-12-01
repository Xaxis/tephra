import type { Metadata } from "next";
import Link from "next/link";
import { Cites } from "../../components/Cites";
import { Inline, Prose } from "../../components/Prose";
import { Quantity } from "../../components/Quantity";
import { T } from "../../components/T";
import { data } from "../../lib/data";
import { compact, cssPct, PERMANENT_LABEL, pct, RECOVERABILITY_LABEL } from "../../lib/format";
import { allScenarioStats } from "../../lib/scenario-stats";
import { para, paras, refs } from "../../lib/text";

export const metadata: Metadata = {
  title: "Assets",
  description:
    "What a broken curve or hash would expose in Bitcoin, Ethereum and custody: which coins and accounts, by whose count, and the responses on the table.",
};

export default function AssetsPage() {
  const d = data();
  const a = d.assets;
  const stats = allScenarioStats();
  const nodes = a.nodes
    .map((id) => ({ id, i: d.nodes.findIndex((n) => n.id === id) }))
    .filter((x) => x.i >= 0);
  // Group exposures by unit so bars only ever share a scale with like quantities.
  const byUnit = new Map<string, typeof a.exposures>();
  for (const e of a.exposures) byUnit.set(e.unit, [...(byUnit.get(e.unit) ?? []), e]);
  const scenarioTitle = (id: string) => d.scenarios.find((s) => s.id === id)?.title ?? id;
  return (
    <div className="page">
      <header className="page-head">
        <span className="eyebrow">Assets</span>
        <h1>Coins, keys and chains</h1>
        <p className="lede">
          A blockchain publishes its public keys and keeps every transaction forever. That makes
          digital assets the one place where the exposure to a broken curve can be counted coin by
          coin, and where a forged signature cannot be reversed.
        </p>
      </header>
      <div className="split">
        <div>
          {a.summary.length > 0 && <Prose paragraphs={paras(a.summary)} />}

          {[...byUnit].map(([unit, list]) => {
            const max = Math.max(
              ...list.map((e) => (e.amount.kind === "ref" ? 0 : e.amount.value)),
            );
            return (
              <section key={unit}>
                <h2 className="ex-h">Exposed, in {unit}</h2>
                <ul className="barlist">
                  {[...list]
                    .sort(
                      (x, y) =>
                        (y.amount.kind === "ref" ? 0 : y.amount.value) -
                        (x.amount.kind === "ref" ? 0 : x.amount.value),
                    )
                    .map((e) => {
                      const v = e.amount.kind === "ref" ? 0 : e.amount.value;
                      return (
                        <li key={e.id}>
                          <div className="barlist-label">
                            <b>{e.label}</b>
                            <span className="muted">
                              {e.chain} · {e.what}
                            </span>
                          </div>
                          <div className="barlist-bar">
                            <i style={{ width: cssPct(v / (max || 1)) }} />
                            <span className="num">{compact(v)}</span>
                          </div>
                          <details className="basis">
                            <summary>
                              {e.amount.kind === "record" ? "Record" : "Assumption"}, and where it
                              is exposed
                            </summary>
                            <Quantity q={e.amount} label="Amount" fmt={compact} />
                            <ul className="plain">
                              {e.under.map((u) => (
                                <li key={u.scenario}>
                                  <Link href={`/field/${u.scenario}?node=${a.nodes[0] ?? ""}`}>
                                    {scenarioTitle(u.scenario)}
                                  </Link>
                                  : {u.how}
                                </li>
                              ))}
                            </ul>
                            {e.note && (
                              <p>
                                <T s={e.note} />
                              </p>
                            )}
                          </details>
                        </li>
                      );
                    })}
                </ul>
              </section>
            );
          })}

          {a.responses.length > 0 && (
            <>
              <h2 className="ex-h">Responses on the table</h2>
              <div className="list-grid">
                {a.responses.map((r) => (
                  <div key={r.id} className="list-card">
                    <span className="meta">
                      {r.chain} · {r.status} · as of {r.asOf}
                    </span>
                    <h3>{r.name}</h3>
                    <p>
                      <Inline p={para(r.summary)} />
                    </p>
                    <p className="muted">
                      <Inline p={para(r.tradeoff)} /> <Cites refs={refs(r.sources)} />
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}

          {a.precedents.length > 0 && (
            <>
              <h2 className="ex-h">What history says</h2>
              <ul className="precedents">
                {a.precedents.map((p, k) => (
                  <li key={k}>
                    <Inline p={para(p)} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <aside className="aside-card">
          <h2>On the field</h2>
          <p className="ex-note">
            <span className="chip chip-model">Model</span> Peak exposure under each scenario,
            central run.
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Scenario</th>
                  {nodes.slice(0, 3).map((n) => (
                    <th key={n.id} scope="col">
                      {d.nodes[n.i]?.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {stats.map((s) => (
                  <tr key={s.scenario.id}>
                    <td>
                      <Link href={`/field/${s.scenario.id}?node=${a.nodes[0] ?? ""}`}>
                        {s.scenario.title}
                      </Link>
                    </td>
                    {nodes.slice(0, 3).map((n) => {
                      const x = s.result.summaries[n.i];
                      return (
                        <td
                          key={n.id}
                          className="num"
                          title={
                            x
                              ? `${RECOVERABILITY_LABEL[x.recoverability]}${x.permanent.length ? `; ${x.permanent.map((p) => PERMANENT_LABEL[p]).join("; ")}` : ""}`
                              : ""
                          }
                        >
                          {x ? pct(x.peak) : "n/a"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="plain">
            {nodes.map((n) => (
              <li key={n.id}>
                <Link href={`/atlas/${n.id}`}>{d.nodes[n.i]?.name}</Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
