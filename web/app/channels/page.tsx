import type { Metadata } from "next";
import { Channels, type ChannelsData } from "../../components/channels/Channels";
import { data } from "../../lib/data";
import { texts } from "../../lib/text";

export const metadata: Metadata = {
  title: "Channels",
  description:
    "How knowledge of a cryptographic break travels after someone finds it: who learns, in what order, how fast, and whether it leaks, is held, or is rediscovered.",
};

function channelsData(): ChannelsData {
  const d = data();
  const cited = new Set(d.channels.flatMap((c) => c.calibration.map((k) => k.case)));
  return {
    actors: d.actors.map(({ detail, facts, sources, ...a }) => ({ ...a, facts: [], sources: [] })),
    channels: d.channels.map(({ sources, ...c }) => ({ ...c, sources: [] })),
    paths: d.paths,
    assumptions: d.assumptions.filter((a) => a.group === "dissemination"),
    cases: d.cases
      .filter((c) => cited.has(c.id))
      .map((c) => ({ id: c.id, title: c.title, year: c.year })),
    texts: texts([
      ...d.paths.flatMap((p) => [p.description, p.short]),
      ...d.assumptions.flatMap((a) => [a.basis, a.description]),
      ...d.channels.flatMap((c) => [c.note, ...c.calibration.map((k) => k.note)]),
      ...d.actors.map((a) => a.summary),
    ]),
  };
}

export default function ChannelsPage() {
  const d = data();
  const initial = d.scenarios[0]?.defaultPath ?? d.paths[0]?.id ?? "open";
  return (
    <div className="page page-wide">
      <header className="page-head">
        <span className="eyebrow">Channels</span>
        <h1>Who learns, and when</h1>
        <p className="lede">
          A break is not one event. Someone finds it first, and what they do next decides who else
          learns, in what order, and whether a fix arrives before an adversary does. Pick who finds
          it and watch one possible history play out.
        </p>
      </header>
      <Channels data={channelsData()} initialPath={initial} />
    </div>
  );
}
