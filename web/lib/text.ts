import "server-only";
import type { Fact, Source } from "@tephra/core/schema";
import { byId, data } from "./data";
import { type CiteRef, type Paragraph, parse, sourceLabel } from "./prose";

let maps: { sources: Map<string, Source>; facts: Map<string, Fact> } | undefined;

function m() {
  if (!maps) {
    const d = data();
    maps = { sources: byId(d.sources), facts: byId(d.facts) };
  }
  return maps;
}

/** One paragraph of data prose, resolved for rendering. */
export function para(text: string): Paragraph {
  return parse(text, m().sources, m().facts);
}

export function paras(texts: string[]): Paragraph[] {
  return texts.map(para);
}

const TOKEN = /\[[@#]|\{[a-z0-9]/;

/** Every string in the list that needs resolving (it cites or names a fact), resolved, by its text. */
export function texts(strings: (string | undefined | null)[]): Record<string, Paragraph> {
  const out: Record<string, Paragraph> = {};
  for (const s of strings) if (s && TOKEN.test(s) && !out[s]) out[s] = para(s);
  return out;
}

/** Citation chips for a list of source ids. */
export function refs(ids: string[]): CiteRef[] {
  return ids.flatMap((id) => {
    const s = m().sources.get(id);
    return s ? [{ id, label: sourceLabel(s), title: s.title }] : [];
  });
}

export function source(id: string) {
  return m().sources.get(id);
}

export function fact(id: string) {
  return m().facts.get(id);
}
