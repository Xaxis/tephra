/** Names shared by the schema and the site. No dependencies, so the browser can import it cheaply. */

export const RING_NAMES = [
  "Primitives",
  "Foundations",
  "Protocols",
  "Systems",
  "Sectors",
  "Society",
] as const;

export const DOMAINS = ["internet", "finance", "government", "industry", "people"] as const;
export type Domain = (typeof DOMAINS)[number];

export const DOMAIN_NAMES: Record<Domain, string> = {
  internet: "Internet and software",
  finance: "Finance and assets",
  government: "Government and identity",
  industry: "Industry and the physical world",
  people: "People",
};
