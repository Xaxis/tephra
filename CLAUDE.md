# Tephra

An open research repo and website, published at tephra.space, mapping what happens when
cryptography fails: how a break propagates from a primitive through protocols, systems, sectors and
society (the Field), and how knowledge of a break travels after someone finds it (the Channels).
The repository is the source of truth; the site renders it. `docs/DESIGN.md` holds the taxonomy,
data model, both models, the site architecture and the decisions log.

## Rules that are easy to break

- **Impact and response only.** No exploit code, attack procedures or parameters that help anyone
  break anything. Breaks are stated as "assume X is broken with capability Y".
- **Record and model never mix.** Every number is a record (a fact in `data/facts.json` with its
  source and verbatim quote), an assumption (low/base/high, confidence, basis) or a model output.
  The UI marks which with the Record / Model / Assumption chips. A record quantity must equal its
  fact's value; `pnpm check` proves it.
- **Every claim is cited.** Prose cites sources as `[@source-id]`; the checker resolves every key.
  Never cite a source nobody opened, and keep its verbatim quote in `data/sources.json`.
- **No em dashes**, anywhere: data, docs, code, comments, commit messages.
- **Data drives the site.** No number or name is typed into page code. Change `data/`, then run
  `pnpm check`. A schema change means `pnpm schema` and a major data version.

## Commands

```sh
pnpm check                                  # validate data/ and cross-check every reference
pnpm schema                                 # write schema/*.schema.json from core/src/schema.ts
pnpm model SCENARIO [--scope S] [--path P] [--year Y] [--set id=value]   # the fallout model
node core/cli.ts channels PATH [--runs N] [--set id=value]               # the dissemination model
pnpm lint                                   # biome, types, data check, style
pnpm test
pnpm build                                  # the site
tools/deploy.sh                             # production deploy of HEAD, then proves it live
heavy node tools/shot.ts URL OUT.png        # screenshot (SwiftShader, reduced motion)
heavy node tools/overflow.ts [PATH ...]     # fail on anything cut off sideways (every page by default)
```

Port 4731 for this project's dev server. Heavy work (builds, browser runs) goes through
`~/.claude/claude-core/bin/heavy`; Chromium stays on SwiftShader (`tools/lib/chromium.ts`).

## Layout

`research/` the cited corpus (markdown, sources, facts per topic; `research/FORMAT.md`), `data/` the
versioned JSON the site and models read, `schema/` its JSON Schemas (generated), `core/` schemas,
checks and the two models (browser-safe; `core/src/load.ts` is Node only), `web/` the Next.js site
and the field engine, `tools/` style checks, screenshots and deploy, `docs/` the design doc.

`.claude/skills/verify/` says how to launch, drive and prove each feature.

## Deploy

Vercel project `tephra` in the `xaxis-projects` team. `tools/deploy.sh` uploads a git archive of
HEAD (uncommitted work is not deployed), waits for it, proves the live site serves that commit, and
prints the DNS records tephra.space still needs. `VERCEL_TOKEN` is in `.env`, never on a command
line. Commits are authored `Xaxis <william.neeley@gmail.com>`, with no assistant attribution.
