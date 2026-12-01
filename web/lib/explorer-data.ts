import "server-only";
import type { FieldGraph } from "../components/field/types";
import type { TextMap } from "../components/Text";
import { byId, data } from "./data";
import { fieldGraph, modelData } from "./field-data";
import type { ModelData } from "./model-data";
import { type CiteRef, factText, type Paragraph, paragraphs, sourceLabel } from "./prose";
import { texts } from "./text";

export interface ScenarioNotes {
  id: string;
  narrative: Paragraph[];
  precedents: Paragraph[];
  cases: { id: string; title: string; year: number }[];
}

export interface NodeNotes {
  detail: Paragraph[];
  facts: {
    id: string;
    text: string;
    claim: string;
    kind: string;
    asOf?: string;
    sources: CiteRef[];
  }[];
}

export interface PathNotes {
  id: string;
  cases: { id: string; title: string; year: number }[];
}

/** Everything the explorer needs, assembled once at build time. */
export interface ExplorerData {
  model: ModelData;
  graph: FieldGraph;
  scenarios: ScenarioNotes[];
  nodes: NodeNotes[];
  paths: PathNotes[];
  /** Short strings the client renders (premises, summaries, bases) that cite or name facts. */
  texts: TextMap;
}

const MAX_FACTS = 4;

let cached: ExplorerData | undefined;

export function explorerData(): ExplorerData {
  if (cached) return cached;
  const d = data();
  const sources = byId(d.sources);
  const facts = byId(d.facts);
  const cases = byId(d.cases);
  // A case names its scenarios and path; a scenario or path may also name cases. Either links them.
  const linked = (named: string[], test: (c: (typeof d.cases)[number]) => boolean) => [
    ...new Set([
      ...named,
      ...[...d.cases]
        .sort((a, b) => a.year - b.year)
        .filter(test)
        .map((c) => c.id),
    ]),
  ];
  const caseRef = (id: string) => {
    const c = cases.get(id);
    return c ? [{ id, title: c.title, year: c.year }] : [];
  };
  cached = {
    model: modelData(),
    graph: fieldGraph(d),
    scenarios: d.scenarios.map((s) => ({
      id: s.id,
      narrative: paragraphs(s.narrative, sources, facts),
      precedents: paragraphs(s.precedents, sources, facts),
      cases: linked(s.cases, (c) => c.scenarios.includes(s.id)).flatMap(caseRef),
    })),
    nodes: d.nodes.map((n) => ({
      detail: n.detail ? paragraphs([n.detail], sources, facts) : [],
      facts: n.facts.slice(0, MAX_FACTS).flatMap((id) => {
        const f = facts.get(id);
        if (!f) return [];
        return [
          {
            id,
            text: factText(f),
            claim: f.claim,
            kind: f.kind,
            asOf: f.asOf,
            sources: f.sources.flatMap((sid) => {
              const s = sources.get(sid);
              return s ? [{ id: sid, label: sourceLabel(s), title: s.title }] : [];
            }),
          },
        ];
      }),
    })),
    paths: d.paths.map((p) => ({
      id: p.id,
      cases: linked(p.cases, (c) => c.path === p.id).flatMap(caseRef),
    })),
    texts: texts([
      ...d.scenarios.flatMap((s) => [s.premise, s.short, ...s.scopes.map((x) => x.description)]),
      ...d.paths.flatMap((p) => [p.description, p.short]),
      ...d.nodes.map((n) => n.summary),
      ...d.assumptions.flatMap((a) => [a.basis, a.description]),
    ]),
  };
  return cached;
}
