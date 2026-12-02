# Tephra design

Tephra is named for the fragments a volcanic eruption throws into the air and lays down as ash
layers. Geologists date distant rocks by matching those layers (tephrochronology) and draw
*isochrons*, lines joining places the same fall reached at the same moment. That is the picture
this project draws for cryptography: a break erupts at one primitive, and its fallout settles layer
by layer through protocols, systems, sectors and society, reaching each at a different time.

This document proposes the taxonomy, the data model, the two models and the site architecture, and
logs every decision taken without the owner (section 7). It is a living document: when a decision
changes, the log says so.

## 1. Principles

1. **Impact and response, never attack.** Every break is stated as "assume X is broken with
   capability Y". No exploit code, procedures or parameters that would help anyone break anything.
2. **Record and model never mix.** Every number on the site is one of three things, and the
   interface marks which:
   - **Record**: a documented fact, with its source and the verbatim quote that supports it.
   - **Assumption**: a value Tephra chose, with its basis, a low/base/high range and a confidence.
   - **Model**: an output computed from records and assumptions, shown with its uncertainty band
     and the inputs it came from.
3. **The data drives everything.** The site renders `data/`; no number or name is typed into page
   code. Others contribute by editing JSON that a schema validates.
4. **Simple enough to explain.** Both models fit on one page of the Method section. Where a
   simpler model is less precise, the uncertainty band says so rather than more machinery.

## 2. Taxonomy

### 2.1 The six strata (rings of the field)

Dependencies run outward: each thing depends on things in inner rings.

| Ring | Name | What lives there | Examples |
| --- | --- | --- | --- |
| 0 | Primitives | The mathematics and randomness everything rests on | RSA, finite-field DH, P-256/P-384, secp256k1, Curve25519, AES, SHA-256, ML-KEM, ML-DSA, SLH-DSA, randomness |
| 1 | Foundations | Shared implementations and roots of trust | dominant crypto libraries, the Web PKI roots, code-signing PKI, HSMs and cloud KMS, secure elements and TPMs |
| 2 | Protocols | How the primitives are used on the wire and on disk | TLS, SSH, IPsec, WireGuard, DNSSEC, OpenPGP, Signal protocol, EMV, FIDO2, eMRTD, Bitcoin and Ethereum signatures, Secure Boot, V2X |
| 3 | Systems | Products and infrastructures people run | the web, VPNs, software updates, messaging, card payments, interbank messaging, identity documents, blockchains, IoT fleets, satellites, industrial control |
| 4 | Sectors | Who operates and depends on those systems | finance, government and defense, health, energy, telecom, technology and cloud, transport, industry, digital assets, households |
| 5 | Society | What people lose when the sectors fail | private communication, money and settlement, trust in software, identity and borders, physical safety, the secrecy of the past |

### 2.2 Domains (wedges of the field)

Around the circle, nodes are grouped into five domains so a reader can see *where* fallout goes,
not only *how far*: **Internet and software**, **Finance and assets**, **Government and
identity**, **Industry and the physical world**, **People**. Primitives (ring 0) sit at the
center without a domain.

### 2.3 Two ways to fail

Every node can fail in two distinct ways, and the model tracks both separately:

- **Confidentiality (C)**: secrets become readable. Includes the *recorded past*: traffic captured
  before the break becomes readable after it (harvest now, decrypt later). This loss cannot be
  remediated.
- **Authenticity (A)**: forgeries are accepted. Signatures, certificates, software updates,
  transactions and identities can be faked. Remediation can restore it going forward, but
  anything already accepted on the strength of a forgery (a settled transaction, a signed update)
  may be irreversible.

### 2.4 Scenarios

Each scenario states its premise as "assume X is broken with capability Y", names the primitives
it breaks and in which mode, and has **scopes** (which variant of X) where the fallout differs
materially.

| Id | Premise | Scopes |
| --- | --- | --- |
| `crqc` | A cryptographically relevant quantum computer recovers private keys from public keys for RSA, finite-field DH and elliptic curves | early machine (slow, few keys per day) / mature machine (bulk) |
| `ecc-classical` | A classical algorithm solves the elliptic-curve discrete log on one curve family | secp256k1 / Curve25519 (Ed25519, X25519) / NIST P-curves |
| `sha256-collision` | Practical SHA-256 collisions (chosen-prefix) | none |
| `sha256-preimage` | Practical SHA-256 (second) preimages | none |
| `aes` | Practical key recovery against AES | AES-128 only / all key sizes |
| `pqc-break` | A NIST post-quantum standard falls after migration is underway | ML-KEM / ML-DSA / both (shared module-lattice assumption) / SLH-DSA |
| `rng` | Backdoored or weak randomness at scale | backdoored DRBG standard / entropy failure in a dominant OS or library / weak hardware RNG in a common chip |
| `library` | Implementation-class failure in a dominant library | key-leaking memory disclosure / signature-verification bypass in a platform verifier / supply-chain backdoor |
| `pki` | PKI, root CA or HSM vendor compromise | major root CA key / HSM vendor fleet / platform code-signing key |

### 2.5 Discovery variants

Every scenario combines with a **discovery path**, drawn from the dissemination model, which
decides who knows first, how long the break stays secret, and when remediation can start:

| Path | Who finds it | What happens |
| --- | --- | --- |
| `open` | academic or open researchers | published openly (ePrint, conference); public at once |
| `coordinated` | researchers or a vendor | private report, embargo, coordinated disclosure with fixes ready |
| `allied-held` | an allied intelligence agency | equities review; may be retained for operations, disclosed later, or leak |
| `adversary-held` | an adversary state | used quietly against targets until detected or rediscovered |
| `criminal` | a criminal group | monetized quickly, so detected through its effects |

The year of the break is also a variant: post-quantum migration is under way, so a break in 2030
lands on a different world than one in 2040.

## 3. Data model

All data is JSON under `data/`, validated by schemas generated from `core/src/schema.ts` (zod) into
`schema/*.schema.json`. `data/manifest.json` carries a semantic version: a changed published
number is a minor version, a schema change a major one.

| File | Holds |
| --- | --- |
| `data/manifest.json` | version, schema version, build date, counts |
| `data/sources.json` | every source: id, title, authors, publisher, date, url, kind, and verbatim quotes |
| `data/facts.json` | documented and published-estimate numbers: value, unit, as-of date, source, quote, confidence |
| `data/assumptions.json` | every chosen value: low/base/high, unit, confidence, basis, the facts it rests on |
| `data/nodes/*.json` | one file per ring: id, name, ring, domain, summary, criticality, recoverability flags, replacement time (assumption id), facets and configurations, sources |
| `data/edges.json` | dependencies: from, to, facet (C/A), weight (fact or assumption), lag, note, sources |
| `data/scenarios/*.json` | one file per scenario: premise, capability, scopes, breaks (primitive, modes), narrative, sources |
| `data/actors.json` | who can learn of a break: agencies, labs, academia, vendors, standards bodies, coordinators, public, adversaries |
| `data/channels.json` | how knowledge moves between actors: probability, delay distribution, kind, conditions, calibration cases |
| `data/paths.json` | the discovery paths (section 2.5) as dissemination presets |
| `data/cases/*.json` | historical cases: dated events with actors, sources and quotes, derived intervals |
| `data/assets.json` | the digital-asset layer: coin and output-type exposure by scenario, response options and their status |

### 3.1 Configurations: how hybrids and alternatives are modeled

A protocol facet is a *mix of configurations*, each with a deployment share and the primitives it
needs broken to fail. TLS confidentiality, for instance, is a mix of `X25519MLKEM768` (fails only
if **both** X25519 **and** ML-KEM fail), plain `X25519`, `P-256`, and so on. Shares are records
where measured and projections (assumptions) forward in time. This one idea explains why hybrid
deployment matters: a break of ML-KEM alone, or of X25519 alone, leaves hybrid traffic standing.

## 4. The fallout model

For a scenario, a scope, a discovery path and a break year, the model computes monthly values for
120 months after the break.

1. **Breakage of primitives** `b_p(t)`: 1 for each broken primitive in each mode the scenario
   names, scaled by the attacker's **capacity** `κ(t)` (an early quantum computer breaks a few keys
   a day; a cheap classical algorithm breaks any key at once).
2. **Protocol facets**: vulnerability is the share-weighted breakage of its configurations:
   `V = Σ share_c · broken_c`, where `broken_c` is the product of its required primitives
   (`all`) or their union (`any`).
3. **Downstream nodes** combine their dependencies, each delayed by its lag. A system fails if any
   protocol it runs on does, a noisy-OR: `V_n(t) = 1 − Π_e (1 − w_e · E_dep(t − lag_e))`. A sector
   or a part of society is *made of* its systems, so it takes their weighted share instead:
   `V_n(t) = Σ_e w_e · E_dep(t − lag_e) / max(1, Σ_e w_e)`. A node's `combine` field overrides the
   default for its stratum.
4. **Remediation** `R_n(t)`: once a fix is possible (public disclosure, or earlier for coordinated
   paths), each node replaces the broken dependency along a log-logistic curve whose median is the
   node's replacement time. Exposure is what is left. A node's own replacement applies to what it
   runs itself (its configurations, or the break at its origin). Through a dependency, the slower
   of two clocks governs: the fix spreading upstream and the node taking it, so
   `E_through = w · V_dep · (1 − min(R_dep, R_own))`. A broken primitive has no upstream fix; the
   node replaces it on its own clock. No node recovers before what it depends on. Replacement times
   are calibrated to algorithm migrations; a scope whose fix is a patch or a distrust scales them by
   its `remediation` quantity (`patch-speed`, `distrust-speed`).
5. **Exploitation** `X(t)`: who can actually use the break. While secret, only the holder, against
   chosen targets (a small breadth); once public, anyone with the capacity. The *pressure* on a
   node is `E_n · X`; the field draws exposure as a column's height and pressure as its glow, so a
   break held in secret stands tall but dark and ignites when it goes public.
6. **Recorded past**: for confidentiality, the share of traffic recorded before the break that used
   vulnerable configurations is exposed permanently. It never remediates.
7. **Recoverability** per node: weeks, months, years, decades or never, from its replacement time
   and its flags (hardware-bound keys, irreversible actions, retroactive exposure).

**Uncertainty.** Every assumption has a low, base and high value. The model runs seeded Monte
Carlo samples (triangular distributions; 200 from the command line, 120 in the browser so a slider
answers within a second) and reports the 10th, 50th and 90th percentiles. The base run drives the
animation; the bands drive the charts.

**Reading the outputs.** A node has *arrived* when its exposure first passes 20% (`ARRIVAL`) and
has *recovered* when it falls back under 5% (`RECOVERY`). Both thresholds are presentation choices,
stated on the method page, not findings.

## 5. The dissemination model

A flow network of **actors** and **channels**. Each channel says: if the source knows, then with
probability `p` the target learns after a delay drawn from a log-normal (median, 90th percentile)
or an exponential (a hazard per year, for leaks and rediscovery). Some channels apply only under a
condition (before public, while retained). A run starts with the discoverer knowing at day 0 and
ends at a 10-year horizon.

Outcomes per run: day the vendor or standards body learns, day a fix exists, day it is public, day
an adversary first knows, and which branch made it public: **coordinated disclosure**, **open
publication**, **held for equities then released**, **leaked**, **independently rediscovered**,
**detected in the wild**, or **still secret**. Over 2,000 runs the model gives the distribution of
each, the probability an adversary knows before a fix exists, and the exposure window.

The channels' delays are calibrated against documented case timelines (section 3, `cases/`); the
site plots each case's real intervals as points over the model's distributions so the reader can
see where the model sits relative to history.

**Coupling.** The fallout model takes its secrecy period and remediation start from the
dissemination model's distribution for the chosen discovery path.

## 6. Site architecture

- **Stack**: Next.js (App Router, static generation) and React; three.js for the field; SVG for
  every chart and for the 2D field; a pnpm workspace with `core/` (schemas, models, checks; pure and
  browser-safe), `data/`, `web/`, `tools/`. Deployed on Vercel as project `tephra`.
- **Pages**:
  - `/`: the entry for non-experts. A field playing one break over seven years, how to read it in
    three lines, every scenario as a card with its headline numbers, and the ledger of records and
    assumptions behind them.
  - `/field` and `/field/[scenario]`: the fallout explorer, one static page per scenario. Scenario,
    scope, discovery path, break year, assumption sliders, a scrubbable timeline, the 3D field (2D
    map fallback), the scenario's narrative and precedents, and a detail panel for every node. All
    state is in the URL, so any view can be shared.
  - `/channels`: the dissemination explorer. Animated flows of one sampled run, outcome
    distributions over many runs, adjustable parameters, history plotted against the model.
  - `/compare`: scenarios side by side.
  - `/record` and `/record/[case]`: the documented history, as timelines. Only records here.
  - `/assets`: the digital-asset layer.
  - `/atlas` and `/atlas/[node]`: every node, static, with its dependencies, facts and sources.
  - `/method`: how both models work, every assumption with its confidence, the guardrails.
  - `/sources`: the bibliography. `/data`: downloads, schemas, how to contribute.
- **Visual language**: the field is a caldera seen from above at an angle. Rings are strata; wedges
  are domains. Each node is a basalt column whose height is its exposure and whose color runs from
  cool basalt through ember to white heat; remediated exposure cools to pumice gray. Dependencies are
  channels on the ground that carry embers outward. Isochrons, contour lines of equal arrival time,
  spread across the ground as the break propagates. Record is drawn solid; model is drawn hatched or
  dashed and carries its confidence.
- **Degradation**: every page is server-rendered HTML. The field renders an SVG version first and
  upgrades to WebGL when available; without WebGL, or with reduced motion, the SVG field stays and
  works fully. The engine loads only on pages that use it.

## 7. Decisions log

| Date | Decision | Why |
| --- | --- | --- |
| 2026-12-01 | Six rings, splitting "foundations" (libraries, PKI, HSMs) from primitives | Three of the required scenarios (library, PKI, HSM) originate in shared implementations, not mathematics; giving them their own ring keeps every scenario's origin on an inner ring and every edge pointing outward. |
| 2026-12-01 | Track confidentiality and authenticity as separate channels | Quantum and curve breaks hit both; hash collisions and signature bypasses hit only authenticity; only confidentiality has an unrecoverable recorded past. One blended score would hide the most important difference between scenarios. |
| 2026-12-01 | Configurations with `all`/`any` breakage rules | It is the simplest structure that represents hybrid key exchange honestly, which decides the outcome of the PQC-break and curve-break scenarios. |
| 2026-12-01 | SHA-256 collision and preimage as separate scenarios | Their fallout differs in kind (forged signed documents vs broken commitments and proof-of-work), which the brief calls out. |
| 2026-12-01 | Discovery paths shared by all scenarios, drawn from the dissemination model | Couples the two halves: who finds a break decides how long it is secret and when remediation can begin. |
| 2026-12-01 | Break year as a variant | Post-quantum migration is under way; the same break lands differently in 2030 and 2040. |
| 2026-12-01 | Monte Carlo with triangular assumptions, P10/P50/P90 | Honest about uncertainty without a heavier statistical apparatus; seeded so pages are reproducible. |
| 2026-12-01 | Next.js static, raw three.js, SVG charts | Matches the owner's other research sites (shared deploy and verification tooling), keeps the 3D bundle small and controllable, and makes every page work without WebGL. |
| 2026-12-01 | JSON data, zod schemas exported to JSON Schema | The brief asks for versioned JSON with schemas; one source of truth for types, validation and the published schemas. |
| 2026-12-01 | No em dashes in content | House style across the owner's projects. |
| 2026-12-01 | Code MIT, research and data CC BY 4.0 | Open source for code, attribution-required reuse for the corpus. |
| 2026-12-01 | `data/` is the source of truth; `research/` is folded into `data/sources.json` and `data/facts.json` by `tools/corpus.ts` | Nine topics were researched in parallel and cite the same documents under different ids. One merge step folds duplicates by normalized URL (and known host moves), keeps every quote, and records each folded id in `research/aliases.json`, so the corpus stays readable per topic while the site cites one id per document. |
| 2026-12-01 | Ring and domain names live in `core/src/names.ts` | The schema, the checker and the site all name strata and domains; one module keeps the field, the atlas and the downloads in step. |
| 2026-12-01 | The asset layer names its nodes (`assets.nodes`) | The assets page reads which graph nodes are digital assets from data, instead of a list typed into page code. |
| 2026-12-01 | A scenario page is the explorer itself, preset | A separate narrative page duplicated the explorer's panel; one page with the narrative in its panel keeps a reader on the field. |
| 2026-12-01 | The 3D field renders on demand under reduced motion | Reduced motion means no autoplay, no rotation and no continuous frames; the scene draws one frame per change, which also lets screenshots wait for a settled frame. |
| 2026-12-01 | Through a dependency, the slower of the upstream fix and the node's own replacement governs | Multiplying the two counted one upgrade twice (a web server upgrading TLS is TLS being upgraded) and let systems recover before the protocols they run on. The slower clock is the conservative reading of "both must happen", and keeps a node with a slow migration of its own exposed after its protocol is fixed. |
| 2026-12-01 | Sectors and society take the weighted share of their systems, not a noisy-OR | Treating a sector's systems as independent ways for it to fail put every sector above all of its inputs (safety at 67% with energy at 52%). A sector is the sum of its parts; the weights cap at their total so a lone minor dependency counts at its weight. |
| 2026-12-01 | A scope's fix speed scales replacement times | Replacement times are fitted to algorithm migrations; under the slower-of-two rule they also governed patches and distrusts, so a Heartbleed-class bug took years. Patch and distrust speeds are cited assumptions applied per scope. |
| 2026-12-01 | Prose cites a fact with `[#fact-id]` when it states the number itself | `{fact-id}` fills in the value; used after a number the sentence already gave, it printed the value twice. The record mark links to the fact without repeating it. |
| 2026-12-01 | Times past the ten-year window read "not within 10 yr", never "never" | With remediation fitted to measured deprecation tails, most nodes stay above the 5% recovery line at the horizon. The model cannot see past its window, so the site says so. |
| 2026-12-01 | An edge may carry one failure as another (`as`), and the UI says so | A forged certificate lets an interceptor read the session it relays: the edge is A upstream, C downstream. Lists badge it `A→C` and show the dependent's secrecy, and the checker refuses two edges carrying the same failure between one pair. |
| 2026-12-01 | Layout never relies on content fitting | The body clips sideways overflow, so one unbreakable run (a group of citations, a cipher-suite name in a quote) cut a whole column off. Citation groups wrap between chips, every grid `fr` track has a zero minimum, and `tools/overflow.ts` fails on anything past the edge. |
| 2026-12-01 | Verbatim quotes are exempt from the em dash rule | A source's words are kept as written; everything Tephra writes follows the rule, which `tools/style.ts` enforces. |
