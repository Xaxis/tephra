import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cites } from "../../../components/Cites";
import { Inline } from "../../../components/Prose";
import { data } from "../../../lib/data";
import { days } from "../../../lib/format";
import { para, refs } from "../../../lib/text";

export const dynamicParams = false;

export function generateStaticParams() {
  return data().cases.map((c) => ({ case: c.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ case: string }>;
}): Promise<Metadata> {
  const { case: id } = await params;
  const c = data().cases.find((x) => x.id === id);
  return c
    ? { title: `${c.title} (${c.year})`, description: c.summary.replace(/\s*\[@[^\]]+\]/g, "") }
    : {};
}

const KIND_LABEL: Record<string, string> = {
  introduced: "Introduced",
  discovered: "Discovered",
  reported: "Reported",
  embargo: "Embargo",
  patched: "Patched",
  disclosed: "Disclosed",
  exploited: "Exploited",
  leaked: "Leaked",
  rediscovered: "Rediscovered",
  mitigated: "Mitigated",
  deprecated: "Deprecated",
  retired: "Retired",
  acknowledged: "Acknowledged",
  standardized: "Standardized",
  announced: "Announced",
  other: "Event",
};

function shown(date: string, precision: string): string {
  if (precision === "year") return date.slice(0, 4);
  if (precision === "month") return date.slice(0, 7);
  if (precision === "approx") return `c. ${date.slice(0, 4)}`;
  return date;
}

export default async function CasePage({ params }: { params: Promise<{ case: string }> }) {
  const { case: id } = await params;
  const d = data();
  const c = d.cases.find((x) => x.id === id);
  if (!c) notFound();
  const path = d.paths.find((p) => p.id === c.path);
  const scenarios = d.scenarios.filter((s) => c.scenarios.includes(s.id));
  const calibrates = d.channels.filter((ch) => ch.calibration.some((k) => k.case === c.id));
  const events = [...c.events].sort((a, b) => a.date.localeCompare(b.date));
  const first = events[0];
  const last = events[events.length - 1];
  const span = first && last ? (Date.parse(last.date) - Date.parse(first.date)) / 86_400_000 : 0;
  return (
    <div className="page">
      <header className="page-head">
        <span className="eyebrow">
          <Link href="/record">Record</Link> · {c.year}
        </span>
        <h1>{c.title}</h1>
        <p className="lede">
          <Inline p={para(c.summary)} />
        </p>
      </header>
      <div className="split">
        <div>
          <ol className="events">
            {events.map((e, k) => (
              <li key={k} className={`k-${e.kind}`}>
                <time dateTime={e.date}>{shown(e.date, e.precision)}</time>
                <span className="dot" />
                <div className="body">
                  <span className="kind">{KIND_LABEL[e.kind] ?? e.kind}</span>
                  {e.text} <Cites refs={refs(e.sources)} />
                  {e.disputed && <span className="disputed"> Disputed or alleged.</span>}
                </div>
              </li>
            ))}
          </ol>
          <h2 className="ex-h">What it did</h2>
          <p className="prose prose-sm">
            <Inline p={para(c.impact)} />
          </p>
          {c.lessons && (
            <>
              <h2 className="ex-h">What it teaches</h2>
              <p className="prose prose-sm">
                <Inline p={para(c.lessons)} />
              </p>
            </>
          )}
        </div>
        <aside className="aside-card">
          <span className="chip chip-record">Record</span>
          <dl className="kv">
            <dt>Year</dt>
            <dd>{c.year}</dd>
            <dt>Events</dt>
            <dd>{events.length}</dd>
            {span > 0 && (
              <>
                <dt>Span</dt>
                <dd>{days(span)}</dd>
              </>
            )}
            {path && (
              <>
                <dt>Path</dt>
                <dd>
                  <Link href={`/channels?path=${path.id}`}>{path.label}</Link>
                </dd>
              </>
            )}
          </dl>
          {scenarios.length > 0 && (
            <>
              <h2>A precedent for</h2>
              <ul className="plain">
                {scenarios.map((s) => (
                  <li key={s.id}>
                    <Link href={`/field/${s.id}`}>{s.title}</Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          {calibrates.length > 0 && (
            <>
              <h2>Calibrates</h2>
              <ul className="plain">
                {calibrates.map((ch) => (
                  <li key={ch.id}>
                    {ch.label}:{" "}
                    {ch.calibration
                      .filter((k) => k.case === c.id)
                      .map((k) => days(k.days))
                      .join(", ")}
                  </li>
                ))}
              </ul>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
