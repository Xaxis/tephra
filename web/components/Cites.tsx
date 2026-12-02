import { Fragment } from "react";
import type { CiteRef } from "../lib/prose";

/**
 * A group of citation chips. Each chip keeps its words together; the group may break between
 * chips (the <wbr>), so a long run of sources wraps instead of pushing its column off the page.
 */
export function Cites({ refs }: { refs: CiteRef[] }) {
  if (!refs.length) return null;
  return (
    <span className="cites">
      {refs.map((r, k) => (
        <Fragment key={r.id}>
          {k > 0 && <wbr />}
          <a className="cite" href={`/sources#${r.id}`} title={r.title}>
            {r.label}
          </a>
        </Fragment>
      ))}
    </span>
  );
}
