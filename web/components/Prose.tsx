import type { Paragraph } from "../lib/prose";
import { Cites } from "./Cites";

/** Renders resolved prose. Citations link to the source list; filled-in facts link to their record. */
export function Inline({ p }: { p: Paragraph }) {
  return (
    <>
      {p.map((s, i) => {
        const k = `${s.t}-${i}`;
        if (s.t === "text") return <span key={k}>{s.s}</span>;
        if (s.t === "em") return <em key={k}>{s.s}</em>;
        if (s.t === "mark")
          return (
            <a key={k} className="cite fact-mark" href={`/sources#fact-${s.id}`} title={s.claim}>
              <span className="sr-only">record: {s.claim}</span>
            </a>
          );
        if (s.t === "fact")
          return (
            <a key={k} className="fact-ref" href={`/sources#fact-${s.id}`} title={s.claim}>
              {s.s}
            </a>
          );
        return <Cites key={k} refs={s.refs} />;
      })}
    </>
  );
}

export function Prose({ paragraphs, className }: { paragraphs: Paragraph[]; className?: string }) {
  return (
    <div className={className ?? "prose"}>
      {paragraphs.map((p, i) => (
        <p key={i}>
          <Inline p={p} />
        </p>
      ))}
    </div>
  );
}
