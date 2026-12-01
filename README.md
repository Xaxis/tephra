# Tephra

**What happens to the world when cryptography fails, and how knowledge of the break travels.**

Tephra is an open research repository and the website at [tephra.space](https://tephra.space). It
maps two things:

- **The Field (fallout).** How a broken primitive propagates outward: from the primitive, through
  the libraries, trust anchors and hardware that implement it, the protocols built on it, the
  systems people run, whole sectors, and finally society. For each scenario it shows how far the
  break reaches, how fast, how severe it is, how recoverable, and who is exposed first.
- **The Channels (dissemination).** How knowledge of a break moves after someone finds it: through
  signals-intelligence agencies, academic and industry labs, vendors, standards bodies,
  coordinators, the public and adversaries. In what order, how fast, and where it is held, leaked,
  rediscovered or coordinated.

The repository is the source of truth. The site is a rendering of it: every number on every page
comes from `data/`, and every claim cites a source that was opened and read, with its words quoted.

## What this is not

Tephra models **impact and response**, from public sources only. It contains no exploit code, no
attack procedures and no parameters that would help anyone break anything. Every scenario is stated
as an assumption: *assume X is broken, with capability Y*. The question is what follows, not how.

## The scenarios

| Scenario | The assumption |
| --- | --- |
| Quantum computer | A cryptographically relevant quantum computer exists. Includes harvest-now-decrypt-later: traffic recorded before the break is exposed after it. |
| Classical curve break | ECDSA, secp256k1 and Ed25519 fall to a classical advance. |
| SHA-256 collision | Practical collisions, but no preimages. |
| SHA-256 preimage | Practical preimages: commitments and proof-of-work fail too. |
| AES break | A practical key-recovery attack on AES. |
| Post-quantum break | A NIST post-quantum scheme fails after the migration to it. |
| Backdoored randomness | A widely deployed random number generator is weak or backdoored. |
| Library failure | A dominant cryptographic library fails. |
| Trust anchor compromise | A root CA, PKI or HSM line is compromised. |

Each runs with a choice of scope (which variants of the break), discovery path (who finds it
first), and break year (the post-quantum migration is under way, so 2030 and 2040 differ).

## Record, assumption, model

Every number belongs to exactly one of three kinds, and the site marks which with a chip:

- **Record**: a documented fact, in `data/facts.json`, with its source and a verbatim quote. A
  record used as a model input must equal its fact's value; `pnpm check` proves it.
- **Assumption**: a chosen value, with a low, base and high, a confidence, and the basis for the
  choice in cited prose. These are where judgment enters, and the site lets you move them.
- **Model**: an output of one of the two models, run on records and assumptions.

The historical record (`/record` on the site) holds only records: 27 documented cases, from Crypto
AG and Dual_EC_DRBG to Heartbleed, ROCA, SHAttered, SIKE and Rainbow, with dated events.

## Method

Both models are in `core/src` and are pure TypeScript that runs in Node and in the browser. The
site's `/method` page explains them with every constant and every shared assumption; the design
document (`docs/DESIGN.md`) holds the full taxonomy, the data model and the decisions log.

**Fallout** (`core/src/fallout.ts`). The dependency graph has six rings (primitives, foundations,
protocols, systems, sectors, society) and five domains. A protocol facet is a mix of
configurations, each with a deployment share (measured where possible, projected forward in time)
and the primitives it needs broken to fail, so hybrid deployments are modeled honestly: a hybrid
key exchange fails only if both halves fail. Confidentiality and authenticity are tracked
separately, because only confidentiality has an unrecoverable past (traffic recorded before the
break). Exposure propagates outward monthly for ten years through a noisy-OR over weighted, lagged
dependencies; each node remediates along a log-logistic curve whose median is its replacement time;
exploitation depends on who holds the break and how much capacity they have. Monte Carlo over every
assumption gives P10, P50 and P90 bands.

**Dissemination** (`core/src/dissemination.ts`). A network of actors and channels. Each channel has
a probability and a delay distribution, some apply only before publication or while a break is
held, and the delays are calibrated against the documented cases. One run starts with the
discoverer knowing at day zero and ends after ten years; thousands of runs give the distribution of
endings (coordinated, open, held then released, leaked, detected in the wild, still secret), how
often an adversary knows before the public, and how long the exposure window lasts.

**Coupling.** The fallout model takes its secrecy period, the day a fix can start and the day an
adversary learns from the dissemination model's runs for the chosen discovery path.

**Limits.** The graph is a simplification; shares are measured for some systems and projected for
most; delays are calibrated on a few dozen cases, which are the cases that became public. The
models say what follows from the assumptions, not what will happen. Read the bands, not the line.

## Repository

```
research/   the cited corpus: one markdown file per topic, its sources (with quotes) and facts
data/       the versioned JSON the site and the models read; the source of truth
schema/     JSON Schemas for every data file, generated from core/src/schema.ts
core/       schemas, the checker, both models and the command line (browser-safe except load.ts)
web/        the Next.js site and the three.js field
tools/      corpus merge, style check, screenshots, deploy
docs/       the design document and decisions log
```

## Using it

Requires Node 24 and pnpm.

```sh
pnpm install
pnpm check                                  # validate data/ and cross-check every reference
pnpm model crqc --year 2032                 # run the fallout model for one scenario
node core/cli.ts channels allied-held --runs 2000   # the dissemination model for one path
pnpm lint                                   # formatting, types, data check, style
pnpm test
pnpm dev                                    # the site at http://localhost:4731
```

Every data file is also served by the site with open CORS, at `https://tephra.space/data/<file>.json`
(`dataset.json` holds everything), with its schema at `https://tephra.space/schema/<name>.schema.json`.

## Contributing

Corrections are the most valuable contribution. If a record is wrong, a source misquoted, an
assumption badly based, or a dependency missing, open an issue or a pull request.

- **Facts and sources** live in `research/` per topic and are folded into `data/sources.json` and
  `data/facts.json` by `node tools/corpus.ts`. A source needs its URL, the date you read it, and
  the verbatim quote that supports each fact. Cite only what you opened.
- **Graph, scenarios, channels, assumptions** are edited directly in `data/`. Prose cites sources as
  `[@source-id]`; a fact fills in its value as `{fact-id}`, or, after a number the sentence already
  states, is marked as `[#fact-id]`. The checker resolves every key.
- **Run `pnpm check` and `pnpm lint`** before opening a pull request. A schema change needs
  `pnpm schema` and a major data version in `data/manifest.json`; a changed published number is a
  minor version.
- **House style**: no em dashes in anything we write (verbatim quotes keep their own), short
  sentences, and no exploit detail of any kind. Pull requests that add attack procedures are closed.

## License

Code is MIT (`LICENSE`). Research and data (`research/`, `data/`, `schema/`) are CC BY 4.0
(`LICENSE-CC-BY-4.0`): reuse them freely with attribution to Tephra.
