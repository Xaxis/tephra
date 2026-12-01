import type { CiteRef } from "../lib/prose";

export function Cites({ refs }: { refs: CiteRef[] }) {
  if (!refs.length) return null;
  return (
    <span className="cites">
      {refs.map((r) => (
        <a key={r.id} className="cite" href={`/sources#${r.id}`} title={r.title}>
          {r.label}
        </a>
      ))}
    </span>
  );
}
