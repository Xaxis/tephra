import type { Metadata } from "next";
import { SourceFilter } from "../../components/SourceFilter";
import { data } from "../../lib/data";
import { sourceLabel } from "../../lib/prose";

export const metadata: Metadata = {
  title: "Sources",
  description:
    "Every source Tephra cites, with the verbatim quotes that support its facts. Nothing is cited that was not opened and read.",
};

const KIND_LABEL: Record<string, string> = {
  standard: "Standard",
  paper: "Paper",
  government: "Government",
  vendor: "Vendor",
  dataset: "Dataset",
  press: "Press",
  blog: "Blog",
  book: "Book",
  legal: "Legal",
  talk: "Talk",
};

export default function SourcesPage() {
  const d = data();
  const factsBySource = new Map<string, typeof d.facts>();
  for (const f of d.facts)
    for (const s of f.sources) factsBySource.set(s, [...(factsBySource.get(s) ?? []), f]);
  const sources = [...d.sources].sort((a, b) => sourceLabel(a).localeCompare(sourceLabel(b)));
  const quotes = d.sources.reduce((n, s) => n + s.quotes.length, 0);
  return (
    <div className="page">
      <header className="page-head">
        <span className="eyebrow">Sources</span>
        <h1>Every source, with its words</h1>
        <p className="lede">
          {d.sources.length.toLocaleString("en-US")} sources and {quotes.toLocaleString("en-US")}{" "}
          verbatim quotes behind {d.facts.length.toLocaleString("en-US")} facts. Each fact is listed
          under the source it rests on.
        </p>
      </header>
      <SourceFilter count={sources.length} />
      <ol className="source-list" id="source-list">
        {sources.map((s) => {
          const facts = factsBySource.get(s.id) ?? [];
          return (
            <li
              key={s.id}
              id={s.id}
              data-search={`${s.title} ${s.authors ?? ""} ${s.publisher ?? ""} ${s.id}`.toLowerCase()}
            >
              <span className="meta">
                {KIND_LABEL[s.kind] ?? s.kind} ·{" "}
                {s.publisher ?? s.authors ?? new URL(s.url).hostname}
                {s.date ? ` · ${s.date}` : ""} · accessed {s.accessed}
              </span>
              <h3>
                <a href={s.url} rel="noopener noreferrer">
                  {s.title}
                </a>
              </h3>
              {s.authors && <span className="meta">{s.authors}</span>}
              {facts.length > 0 && (
                <details className="basis">
                  <summary>
                    {facts.length} {facts.length === 1 ? "fact" : "facts"}, {s.quotes.length}{" "}
                    {s.quotes.length === 1 ? "quote" : "quotes"}
                  </summary>
                  <ul className="facts">
                    {facts.map((f) => (
                      <li key={f.id} id={`fact-${f.id}`}>
                        <span
                          className={`chip ${f.kind === "documented" ? "chip-record" : "chip-model"}`}
                        >
                          {f.kind === "documented" ? "Record" : "Estimate"}
                        </span>{" "}
                        {f.claim}
                        <blockquote>{f.quote}</blockquote>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
