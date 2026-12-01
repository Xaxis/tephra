/**
 * Folds the research corpus into data/: every source once, every fact with its topic.
 *
 *   node tools/corpus.ts            write data/sources.json, data/facts.json, research/aliases.json
 *   node tools/corpus.ts --check    exit 1 if data/ is out of date with research/
 *
 * Topics were researched in parallel, so the same document can appear under two ids: it is folded
 * into the first, its quotes merged. Two documents under one id is an error to fix in research/. Mirrors
 * of one document at different URLs (http and https, an archive copy, .txt and HTML) count as one.
 * research/aliases.json records every folded id so prose written against the research files can
 * be moved to the canonical id.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

interface Quote {
  text: string;
  supports?: string;
}
interface Source {
  id: string;
  url: string;
  quotes?: Quote[];
  [k: string]: unknown;
}
interface Fact {
  id: string;
  sources: string[];
  topic?: string;
  [k: string]: unknown;
}

/** Topics in the order their ids win when the same document appears twice. */
const ORDER = [
  "quantum",
  "primitives",
  "cases",
  "disclosure",
  "systemic",
  "deps-internet",
  "deps-critical",
  "assets",
  "society",
];

const root = new URL("..", import.meta.url).pathname;
const read = (p: string) => JSON.parse(readFileSync(join(root, p), "utf8"));

/** Hosts that moved, old to new: the same post under either is one source. */
const HOST_MOVES: [string, string][] = [
  ["googleonlinesecurity.blogspot.com", "security.googleblog.com"],
];

function norm(url: string): string {
  let u = url.trim().replace(/^https?:\/\/web\.archive\.org\/web\/[^/]+\//, "");
  u = u.replace(/^http:\/\//, "https://").replace(/^https:\/\/www\./, "https://");
  // A publisher that moved its blog to a new host is still one document.
  for (const [from, to] of HOST_MOVES) u = u.replace(`https://${from}/`, `https://${to}/`);
  // defense.gov serves one file under /-1/-1/0/ and /-1/-1/1/ (its CDN's variant flag).
  u = u.replace(/^(https:\/\/media\.defense\.gov\/.+\/-1\/-1\/)[01]\//, (_, head) => `${head}0/`);
  u = u
    .replace(/\.txt$/, "")
    .replace(/\/+$/, "")
    .replace(/#.*$/, "");
  return u.toLowerCase();
}

const topics = readdirSync(join(root, "research/sources"))
  .filter((f) => f.endsWith(".json"))
  .map((f) => f.slice(0, -5))
  .sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99));

const sources = new Map<string, Source>();
const byUrl = new Map<string, string>();
const alias = new Map<string, string>();
const facts: Fact[] = [];

for (const topic of topics) {
  const raw = read(`research/sources/${topic}.json`);
  const list: Source[] = Array.isArray(raw) ? raw : raw.sources;
  const local = new Map<string, string>();
  for (const s0 of list) {
    const s = s0;
    const key = norm(s.url);
    const same = sources.get(s.id);
    const twin = byUrl.get(key);
    const target = same ? s.id : twin;
    if (same && twin && twin !== s.id) {
      console.error(`${s.id} in ${topic}: shares its URL with ${twin}; kept as two sources`);
    }
    if (target) {
      const t = sources.get(target) as Source;
      const seen = new Set((t.quotes ?? []).map((q) => q.text));
      for (const q of s.quotes ?? []) {
        if (seen.has(q.text)) continue;
        t.quotes ??= [];
        t.quotes.push(q);
      }
      if (target !== s.id) alias.set(s.id, target);
      local.set(s0.id, target);
      continue;
    }
    sources.set(s.id, s);
    byUrl.set(key, s.id);
    local.set(s0.id, s.id);
  }
  const fraw = read(`research/facts/${topic}.json`);
  for (const f of fraw.facts as Fact[]) {
    // Optional text fields come as null from some topics; the schema wants them absent.
    const clean = Object.fromEntries(
      Object.entries(f).filter(
        ([k, v]) => v !== null || k === "value" || k === "low" || k === "high",
      ),
    ) as Fact;
    facts.push({
      ...clean,
      topic,
      sources: [...new Set(f.sources.map((id) => local.get(id) ?? alias.get(id) ?? id))],
    });
  }
}

// An id folded in one topic may be cited by a fact of an earlier topic under its alias.
for (const f of facts) f.sources = [...new Set(f.sources.map((id) => alias.get(id) ?? id))];

const missing = facts.flatMap((f) =>
  f.sources.filter((id) => !sources.has(id)).map((id) => `${f.id} -> ${id}`),
);
if (missing.length) {
  console.error(
    `facts cite ${missing.length} unknown sources:\n  ${missing.slice(0, 20).join("\n  ")}`,
  );
  process.exit(1);
}

const sorted = [...sources.values()].sort((a, b) => a.id.localeCompare(b.id));
const out = {
  "data/sources.json": `${JSON.stringify(sorted, null, 2)}\n`,
  "data/facts.json": `${JSON.stringify({ facts }, null, 2)}\n`,
  "research/aliases.json": `${JSON.stringify(Object.fromEntries([...alias].sort()), null, 2)}\n`,
};

if (process.argv.includes("--check")) {
  const stale = Object.entries(out).filter(([p, text]) => {
    try {
      return readFileSync(join(root, p), "utf8") !== text;
    } catch {
      return true;
    }
  });
  if (stale.length) {
    console.error(
      `out of date with research/: ${stale.map(([p]) => p).join(", ")}. Run node tools/corpus.ts`,
    );
    process.exit(1);
  }
  console.log("data/ matches research/");
} else {
  for (const [p, text] of Object.entries(out)) writeFileSync(join(root, p), text);
  console.log(
    `${sorted.length} sources (${alias.size} folded), ${facts.length} facts from ${topics.length} topics`,
  );
}
