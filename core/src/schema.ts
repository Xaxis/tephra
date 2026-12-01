/**
 * The shape of everything in data/. One source of truth: the loader validates with these, the site
 * types come from them, and `pnpm schema` writes them to schema/*.schema.json for contributors.
 *
 * Every number a model uses is a Quantity: either a record (a documented fact, by id, whose value it
 * must equal) or an assumption (a chosen value with a low/high range, a confidence and a basis).
 */
import { z } from "zod";
import { DOMAINS } from "./names.ts";

export const SCHEMA_VERSION = "1.0.0";

export const Id = z
  .string()
  .regex(/^[a-z0-9][a-z0-9.-]*$/, "kebab-case id: lowercase letters, digits, dots and hyphens");
export const DateStr = z
  .string()
  .regex(/^\d{4}(-\d{2}(-\d{2})?)?$/, "date as YYYY, YYYY-MM or YYYY-MM-DD");
export const Confidence = z.enum(["high", "medium", "low"]);
export type Confidence = z.infer<typeof Confidence>;

/** Text that may cite sources inline as [@id] or [@a; @b]. */
const Prose = z.string().min(1);

// ---------------------------------------------------------------------------------------------
// Sources and facts: the record.

export const Quote = z.object({
  text: z.string().min(1),
  supports: z.string().optional(),
});

export const Source = z.object({
  id: Id,
  title: z.string().min(1),
  authors: z.string().optional(),
  publisher: z.string().optional(),
  date: DateStr.optional(),
  url: z.url(),
  kind: z.enum([
    "standard",
    "paper",
    "government",
    "vendor",
    "dataset",
    "press",
    "blog",
    "book",
    "legal",
    "talk",
  ]),
  accessed: DateStr,
  quotes: z.array(Quote).default([]),
});
export type Source = z.infer<typeof Source>;

export const Fact = z.object({
  id: Id,
  subject: z.string().min(1),
  claim: z.string().min(1),
  value: z.number().nullable(),
  unit: z.string().optional(),
  low: z.number().nullable().optional(),
  high: z.number().nullable().optional(),
  asOf: DateStr.optional(),
  /** documented: the source reports it happened or measured it. estimate: the source projects it. */
  kind: z.enum(["documented", "estimate"]),
  confidence: Confidence,
  sources: z.array(Id).min(1),
  quote: z.string().min(1),
  notes: z.string().optional(),
  topic: z.string().optional(),
});
export type Fact = z.infer<typeof Fact>;

// ---------------------------------------------------------------------------------------------
// Quantities: every number a model uses.

export const RecordQuantity = z.object({
  kind: z.literal("record"),
  value: z.number(),
  /** The fact whose value this is. The checker proves they match. */
  fact: Id,
  /** Optional spread for the Monte Carlo, when the record itself is uncertain. */
  low: z.number().optional(),
  high: z.number().optional(),
  note: z.string().optional(),
});

export const AssumedQuantity = z.object({
  kind: z.literal("assumption"),
  value: z.number(),
  low: z.number(),
  high: z.number(),
  confidence: Confidence,
  /** Why this value: the reasoning, in a sentence or two, citing [@sources] or {fact-id} records. */
  basis: z.string().min(1),
  /** Records the assumption leans on. */
  facts: z.array(Id).optional(),
});

/** A reference to a named global assumption (data/assumptions.json), optionally scaled. */
export const RefQuantity = z.object({
  kind: z.literal("ref"),
  ref: Id,
  scale: z.number().default(1),
  /** Use one minus the scaled value (the other branch of a choice). */
  complement: z.boolean().default(false),
});

export const Quantity = z.discriminatedUnion("kind", [
  RecordQuantity,
  AssumedQuantity,
  RefQuantity,
]);
export type Quantity = z.infer<typeof Quantity>;

/** A named, global assumption (data/assumptions.json): model parameters shared across nodes. */
export const Assumption = AssumedQuantity.extend({
  id: Id,
  label: z.string().min(1),
  unit: z.string(),
  group: z.enum(["capacity", "exploitation", "remediation", "dissemination", "migration", "model"]),
  /** Shown as a slider in the explorers. */
  slider: z.boolean().default(false),
  description: z.string().optional(),
});
export type Assumption = z.infer<typeof Assumption>;

// ---------------------------------------------------------------------------------------------
// The dependency graph.

export { DOMAIN_NAMES, RING_NAMES } from "./names.ts";
export const Ring = z.number().int().min(0).max(5);

export const Domain = z.enum(DOMAINS);
export type Domain = z.infer<typeof Domain>;

export const Facet = z.enum(["C", "A"]);
export type Facet = z.infer<typeof Facet>;

/** A share anchor for a configuration in a given year (a projection unless it is a record). */
export const ShareAnchor = z.object({ year: z.number().int(), share: Quantity });

export const Config = z.object({
  id: Id,
  label: z.string().min(1),
  /** Deployment share at `asOf`. Shares in a facet are normalized per year. */
  share: Quantity,
  asOf: z.number().int(),
  /** Projected shares in later years; linear between anchors, flat after the last. */
  projection: z.array(ShareAnchor).default([]),
  /** The primitives that must be broken for this configuration to fail. */
  needs: z.array(Id).min(1),
  /** all: fails only if every primitive in `needs` is broken (hybrids). any: fails if one is. */
  rule: z.enum(["all", "any"]).default("any"),
  note: z.string().optional(),
});
export type Config = z.infer<typeof Config>;

/**
 * One part of a facet: a mix of configurations for one job ("key exchange", "bulk cipher"). A facet
 * fails where any of its parts fails (noisy-OR over parts).
 */
export const FacetPart = z.object({
  /** What this part does, in plain words ("key exchange", "server certificates"). */
  part: z.string().min(1),
  configs: z.array(Config).min(1),
});
export type FacetPart = z.infer<typeof FacetPart>;

export const NodeKind = z.enum([
  "primitive",
  "randomness",
  "library",
  "trust",
  "hardware",
  "protocol",
  "system",
  "sector",
  "society",
]);

export const Node = z.object({
  id: Id,
  name: z.string().min(1),
  /** A short label for the field, at most about 16 characters. */
  label: z.string().min(1).max(22),
  ring: Ring,
  domain: Domain.nullable(),
  kind: NodeKind,
  summary: z.string().min(1),
  /** Longer explanation for the node page, citing [@sources]. */
  detail: Prose.optional(),
  /** How much harm its failure does, 1 (minor) to 5 (catastrophic). */
  criticality: Quantity,
  /** Months for half the node's exposure to be remediated once a fix can start. */
  replacementMonths: Quantity.optional(),
  /** Years its confidential data stays sensitive (drives the recorded-past exposure). */
  secrecyYears: Quantity.optional(),
  flags: z
    .object({
      /** Keys or algorithms live in hardware that must be physically replaced. */
      hardwareBound: z.boolean().default(false),
      /** Actions accepted on a forgery cannot be undone (settled payments, chain transactions). */
      irreversible: z.boolean().default(false),
    })
    .default({ hardwareBound: false, irreversible: false }),
  /** For protocols and foundations: the primitive mix per failure mode, in parts. */
  facets: z
    .object({ C: z.array(FacetPart).optional(), A: z.array(FacetPart).optional() })
    .default({}),
  /**
   * How dependencies combine. "any": the node fails if any dependency does (a system needs every
   * protocol it runs on). "mix": the node is made of its dependencies, and its exposure is their
   * weighted share (a sector is its systems). Absent: "mix" for sectors and society, else "any".
   */
  combine: z.enum(["any", "mix"]).optional(),
  facts: z.array(Id).default([]),
  sources: z.array(Id).default([]),
});
export type Node = z.infer<typeof Node>;

export const Edge = z.object({
  /** The dependency. */
  from: Id,
  /** The dependent. */
  to: Id,
  /** Which failure of `from` reaches `to`, and as which failure of `to`. */
  facet: Facet,
  as: Facet.optional(),
  /** Share of `to`'s function that relies on `from` for this facet. */
  weight: Quantity,
  /** Months before a failure of `from` is usable against `to`. */
  lagMonths: Quantity.optional(),
  note: z.string().optional(),
  sources: z.array(Id).default([]),
});
export type Edge = z.infer<typeof Edge>;

// ---------------------------------------------------------------------------------------------
// Scenarios.

export const Break = z.object({
  node: Id,
  modes: z.array(Facet).min(1),
  /** Fraction of the node that is broken (1 for a full break). */
  severity: Quantity,
});

export const Capacity = z.object({
  /** Fraction of the eventual attack capacity available at the moment of the break. */
  start: Quantity,
  /** Months until capacity is complete. */
  rampMonths: Quantity,
  /** In words: what the capacity means ("a few keys per day"). */
  describe: z.string().min(1),
});

export const Scope = z.object({
  id: Id,
  label: z.string().min(1),
  description: z.string().min(1),
  breaks: z.array(Break).min(1),
  capacity: Capacity,
  /**
   * How fast fixes spread for this kind of break, as a multiple of each node's replacement time
   * (which is calibrated to an algorithm migration): a patch or a distrust spreads in weeks, a new
   * algorithm in years. Absent means 1.
   */
  remediation: Quantity.optional(),
});

export const Scenario = z.object({
  id: Id,
  title: z.string().min(1),
  /** One line for cards. */
  short: z.string().min(1),
  /** "Assume X is broken with capability Y." */
  premise: z.string().min(1),
  class: z.enum([
    "quantum",
    "classical-math",
    "hash",
    "symmetric",
    "pqc",
    "randomness",
    "implementation",
    "trust",
  ]),
  /** Whether confidentiality breaks reach traffic recorded before the break. */
  recordedPast: z.boolean(),
  scopes: z.array(Scope).min(1),
  defaultScope: Id,
  defaultPath: Id,
  defaultYear: z.number().int(),
  years: z.tuple([z.number().int(), z.number().int()]),
  /** Short orienting paragraphs for the scenario page, citing [@sources]. */
  narrative: z.array(Prose).min(1),
  /** What history says, as bullet points with citations. */
  precedents: z.array(Prose).default([]),
  cases: z.array(Id).default([]),
  facts: z.array(Id).default([]),
  sources: z.array(Id).default([]),
});
export type Scenario = z.infer<typeof Scenario>;

// ---------------------------------------------------------------------------------------------
// Dissemination: actors, channels and discovery paths.

export const ActorGroup = z.enum(["discoverers", "gatekeepers", "builders", "world"]);

export const Actor = z.object({
  id: Id,
  name: z.string().min(1),
  label: z.string().min(1).max(22),
  group: ActorGroup,
  kind: z.enum([
    "agency",
    "lab",
    "academia",
    "researcher",
    "vendor",
    "standards",
    "coordinator",
    "government",
    "adversary",
    "criminal",
    "public",
    "operator",
    "state",
  ]),
  summary: z.string().min(1),
  detail: Prose.optional(),
  /** Whether this actor is the public record (reaching it makes the break public). */
  isPublic: z.boolean().default(false),
  /** Whether this actor is hostile (reaching it means an adversary knows). */
  hostile: z.boolean().default(false),
  /** Whether reaching this actor means a fix or mitigation is released. */
  isFix: z.boolean().default(false),
  /** Knows from day 0 in every run: the world at large, source of independent rediscovery. */
  seed: z.boolean().default(false),
  facts: z.array(Id).default([]),
  sources: z.array(Id).default([]),
});
export type Actor = z.infer<typeof Actor>;

export const Delay = z.discriminatedUnion("dist", [
  z.object({ dist: z.literal("lognormal"), medianDays: Quantity, p90Days: Quantity }),
  z.object({ dist: z.literal("exponential"), perYear: Quantity }),
  z.object({ dist: z.literal("fixed"), days: Quantity }),
]);
export type Delay = z.infer<typeof Delay>;

export const ChannelKind = z.enum([
  "report",
  "review",
  "retain",
  "notify",
  "coordinate",
  "fix",
  "advisory",
  "publish",
  "leak",
  "rediscover",
  "detect",
  "exploit",
  "share",
]);

export const Channel = z.object({
  id: Id,
  from: Id,
  to: Id,
  kind: ChannelKind,
  label: z.string().min(1),
  /** Probability the channel fires once `from` knows (within its choice group, the weight). */
  p: Quantity,
  delay: Delay,
  /** Channels from one actor sharing a group are mutually exclusive: one is chosen by `p`. */
  group: z.string().optional(),
  /** Fires only if the break is still secret when the delay elapses. */
  onlyIfSecret: z.boolean().default(false),
  note: z.string().optional(),
  /** Documented intervals from history that this channel's delay is calibrated against. */
  calibration: z
    .array(z.object({ case: Id, days: z.number(), note: z.string().min(1), fact: Id.optional() }))
    .default([]),
  sources: z.array(Id).default([]),
});
export type Channel = z.infer<typeof Channel>;

export const Path = z.object({
  id: Id,
  label: z.string().min(1),
  short: z.string().min(1),
  description: z.string().min(1),
  /** The actor who finds the break. */
  start: Id,
  /** Breadth of exploitation while the break is secret (0 to 1): who uses it, against how many. */
  secretBreadth: Quantity,
  cases: z.array(Id).default([]),
});
export type Path = z.infer<typeof Path>;

// ---------------------------------------------------------------------------------------------
// The record of history: cases.

export const EventKind = z.enum([
  "introduced",
  "discovered",
  "reported",
  "embargo",
  "patched",
  "disclosed",
  "exploited",
  "leaked",
  "rediscovered",
  "mitigated",
  "deprecated",
  "retired",
  "acknowledged",
  "standardized",
  "announced",
  "other",
]);

export const CaseEvent = z.object({
  date: DateStr,
  precision: z.enum(["day", "month", "year", "approx"]),
  kind: EventKind,
  actors: z.array(z.string()).default([]),
  text: z.string().min(1),
  sources: z.array(Id).min(1),
  quote: z.string().min(1),
  /** Disputed or alleged events are shown as such. */
  disputed: z.boolean().default(false),
});
export type CaseEvent = z.infer<typeof CaseEvent>;

export const Case = z.object({
  id: Id,
  title: z.string().min(1),
  year: z.number().int(),
  class: z.enum([
    "design-backdoor",
    "primitive-break",
    "implementation",
    "randomness",
    "pki-compromise",
    "leak",
    "protocol",
    "supply-chain",
    "pqc",
  ]),
  /** Which discovery path it exemplifies. */
  path: Id.optional(),
  summary: z.string().min(1),
  impact: z.string().min(1),
  lessons: z.string().optional(),
  events: z.array(CaseEvent).min(1),
  scenarios: z.array(Id).default([]),
  facts: z.array(Id).default([]),
  sources: z.array(Id).default([]),
});
export type Case = z.infer<typeof Case>;

// ---------------------------------------------------------------------------------------------
// The digital-asset layer.

export const Exposure = z.object({
  id: Id,
  chain: z.string().min(1),
  label: z.string().min(1),
  /** What is exposed, in plain words. */
  what: z.string().min(1),
  amount: Quantity,
  unit: z.string().min(1),
  /** Scenario ids under which this holding is exposed, and how. */
  under: z.array(z.object({ scenario: Id, how: z.string().min(1) })).min(1),
  note: z.string().optional(),
});

export const ResponseOption = z.object({
  id: Id,
  chain: z.string().min(1),
  name: z.string().min(1),
  status: z.string().min(1),
  asOf: DateStr,
  summary: z.string().min(1),
  tradeoff: z.string().min(1),
  sources: z.array(Id).min(1),
});

export const Assets = z.object({
  /** The graph nodes this layer is about, in the order the page lists them. */
  nodes: z.array(Id).default([]),
  summary: z.array(Prose).default([]),
  exposures: z.array(Exposure).default([]),
  responses: z.array(ResponseOption).default([]),
  precedents: z.array(Prose).default([]),
  facts: z.array(Id).default([]),
});
export type Assets = z.infer<typeof Assets>;

// ---------------------------------------------------------------------------------------------
// The whole dataset.

export const Manifest = z.object({
  name: z.literal("tephra"),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  schemaVersion: z.string(),
  updated: DateStr,
  license: z.string(),
  changes: z
    .array(z.object({ version: z.string(), date: DateStr, summary: z.string() }))
    .default([]),
});

export const SCHEMAS = {
  manifest: Manifest,
  source: Source,
  fact: Fact,
  assumption: Assumption,
  node: Node,
  edge: Edge,
  scenario: Scenario,
  actor: Actor,
  channel: Channel,
  path: Path,
  case: Case,
  assets: Assets,
} as const;

export interface Dataset {
  manifest: z.infer<typeof Manifest>;
  sources: Source[];
  facts: Fact[];
  assumptions: Assumption[];
  nodes: Node[];
  edges: Edge[];
  scenarios: Scenario[];
  actors: Actor[];
  channels: Channel[];
  paths: Path[];
  cases: Case[];
  assets: Assets;
}
