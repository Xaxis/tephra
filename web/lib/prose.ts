/**
 * Prose from data/ as segments the page can render: plain text, citations to sources (`[@id]`),
 * fact templates (`{fact-id}`) filled in with the fact's value, and record marks (`[#fact-id]`)
 * that cite the fact behind a number the sentence already states. Resolved on the server, so the
 * browser receives only what it shows.
 */
import type { Fact, Source } from "@tephra/core/schema";

export interface CiteRef {
  id: string;
  label: string;
  title: string;
}

export type Segment =
  | { t: "text"; s: string }
  | { t: "em"; s: string }
  | { t: "cite"; refs: CiteRef[] }
  | { t: "fact"; id: string; s: string; claim: string }
  | { t: "mark"; id: string; s: string; claim: string };

export type Paragraph = Segment[];

/** A short label for a source: publisher or first author, and the year. */
export function sourceLabel(s: Source): string {
  const first = s.authors?.split(/,| and /)[0];
  const host = new URL(s.url).hostname.replace(/^www\./, "");
  const who = (s.publisher || first || host).replace(/^The /, "").trim();
  const short = who.length > 26 ? `${who.slice(0, 24).trim()}…` : who;
  return s.date ? `${short} ${s.date.slice(0, 4)}` : short;
}

/** A fact's value as it reads in a sentence: "73% of hosts", "$75,600", "2035", "55 days". */
export function factText(f: Fact): string {
  if (f.value === null) return f.claim;
  const unit = f.unit ?? "";
  const share = /^(share|fraction)\b\s*/.exec(unit);
  if (share && Math.abs(f.value) <= 1) {
    const pct = `${Number((f.value * 100).toPrecision(3))}%`;
    const rest = unit.slice(share[0].length);
    return rest ? `${pct} ${rest}` : pct;
  }
  const v = Math.abs(f.value) >= 1e4 ? f.value.toLocaleString("en-US") : String(f.value);
  if (!unit || unit === "year") return v;
  // Long spans in days also read in years: "2,232 days (6.1 years)".
  if (unit === "days" && Math.abs(f.value) >= 730)
    return `${f.value.toLocaleString("en-US")} days (${(f.value / 365.25).toFixed(1)} years)`;
  if (unit === "%" || unit === "percent") return `${v}%`;
  if (unit === "USD") return `$${v}`;
  return `${v} ${unit}`;
}

/** Resolved prose as plain text: facts filled in, citations and record marks dropped. */
export function plainText(p: Paragraph): string {
  return p
    .map((x) => (x.t === "cite" || x.t === "mark" ? "" : x.s))
    .join("")
    .replace(/\s+([.,;:)])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

const TOKEN = /\[@([^\]]+)\]|\[#([a-z0-9][a-z0-9.-]*)\]|\{([a-z0-9][a-z0-9.-]*)\}|\*([^*]+)\*/g;

export function parse(
  text: string,
  sources: Map<string, Source>,
  facts: Map<string, Fact>,
): Paragraph {
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    const i = m.index ?? 0;
    if (i > last) out.push({ t: "text", s: text.slice(last, i) });
    if (m[1]) {
      const refs = m[1]
        .split(";")
        .map((p) => p.trim().replace(/^@/, ""))
        .filter(Boolean)
        .map((id) => {
          const s = sources.get(id);
          return { id, label: s ? sourceLabel(s) : id, title: s?.title ?? id };
        });
      // Pull the citation against the word it supports; citations with only space between them
      // join one group, which may wrap between its chips.
      const prev = out[out.length - 1];
      if (prev?.t === "text") {
        prev.s = prev.s.replace(/\s+$/, "");
        if (!prev.s) out.pop();
      }
      const group = out[out.length - 1];
      if (group?.t === "cite") group.refs.push(...refs);
      else out.push({ t: "cite", refs });
    } else if (m[2]) {
      const f = facts.get(m[2]);
      const prev = out[out.length - 1];
      if (prev?.t === "text") {
        prev.s = prev.s.replace(/\s+$/, "");
        if (!prev.s) out.pop();
      }
      out.push({ t: "mark", id: m[2], s: f ? factText(f) : m[2], claim: f?.claim ?? "" });
    } else if (m[3]) {
      const f = facts.get(m[3]);
      out.push({ t: "fact", id: m[3], s: f ? factText(f) : m[3], claim: f?.claim ?? "" });
    } else if (m[4]) out.push({ t: "em", s: m[4] });
    last = i + m[0].length;
  }
  if (last < text.length) out.push({ t: "text", s: text.slice(last) });
  return out;
}

export function paragraphs(
  texts: string[],
  sources: Map<string, Source>,
  facts: Map<string, Fact>,
): Paragraph[] {
  return texts.map((t) => parse(t, sources, facts));
}
