import type { Facet } from "@tephra/core/schema";

const NAME = { C: "Confidentiality", A: "Authenticity" } as const;

/**
 * Which failure an edge carries: "C" or "A", or "A→C" when a failure of one kind upstream causes
 * the other downstream (a forged certificate lets an interceptor read the session).
 */
export function FacetBadge({ facet, as }: { facet: Facet; as?: Facet }) {
  const to = as ?? facet;
  const title =
    to === facet ? NAME[facet] : `${NAME[facet]} lost here, ${NAME[to].toLowerCase()} lost there`;
  return (
    <span className={`facet facet-${to.toLowerCase()}`} title={title}>
      {to === facet ? facet : `${facet}→${to}`}
    </span>
  );
}
