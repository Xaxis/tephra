# Tools

The repo's maintenance scripts: fold the research corpus into data, enforce house style, take
screenshots, render icons, and deploy.

<!-- covers: command:corpus*, command:style*, command:screenshot, command:overflow, command:icons, command:deploy -->

## Sub-features

- corpus: `tools/corpus.ts` folds `research/sources/*.json` and `research/facts/*.json` into `data/sources.json` and `data/facts.json`, merging duplicates by normalized URL (and moved hosts), recording folds in `research/aliases.json`.
- style: `tools/style.ts` fails on em dashes (verbatim quotes exempt) and on TODO in `data/`.
- screenshot: `tools/shot.ts` on SwiftShader with reduced motion, waiting for the field to settle.
- overflow: `tools/overflow.ts` loads every sitemap page and the field's panel for every node (or the paths given) at 1440 and 390 wide and fails on anything past the page edge or cut off inside a card or sidebar, naming the element. Formulas (`white-space: pre`), `.table-wrap` and the field's layers may scroll or clip sideways.
- icons: `tools/icons.ts` renders favicon.ico and apple-icon.png from icon.svg with sharp.
- deploy: `tools/deploy.sh` uploads a git archive of HEAD to Vercel project `tephra`, proves the live site serves it (headers, assets, every sitemap page, no raw templates), and prints the DNS records tephra.space still needs.

## How to reach it

- `node tools/corpus.ts [--check]`, `node tools/style.ts`, `heavy node tools/shot.ts URL OUT.png [...]`, `heavy node tools/overflow.ts [BASE] [PATH ...]`, `node tools/icons.ts`, `tools/deploy.sh [--check [SHA]]`.

## How to check it

Runtime:

```sh
node tools/corpus.ts --check; echo exit $?        # data/ matches research/
node tools/style.ts; echo exit $?
node tools/icons.ts && git status --short web/app/favicon.ico web/app/apple-icon.png
tools/deploy.sh --check                          # read-only: is HEAD live?
~/.claude/claude-core/bin/heavy node tools/overflow.ts /atlas/tls /method   # dev server up
```

Proves it when: corpus --check and style exit 0; icons rewrites both files without a diff when the
SVG is unchanged; deploy --check prints `site ok: <sha> is live` once a deploy of HEAD exists.

## Gotchas

- `tools/deploy.sh` without `--check` deploys to production. Run it only to ship.
- shot.ts and overflow.ts are CPU-heavy under SwiftShader: always through `~/.claude/claude-core/bin/heavy`.
  A full overflow run (131 pages and 85 panels, two sizes) takes about fifteen minutes.
- deploy.sh reads VERCEL_TOKEN from `.env`; it never prints it.
