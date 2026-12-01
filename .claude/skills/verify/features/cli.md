# Command line and core package

`core/cli.ts`: validate the data, write the schemas, run either model from a terminal. The
`@tephra/core` package exports the same schemas, checks and models to the site.

<!-- covers: command:cli*, export:* -->

## Sub-features

- check: parse every data file, cross-check references, records against facts, citations, acyclicity; notes uncited sources.
- schema: write `schema/*.schema.json` from `core/src/schema.ts`; `--check` fails if they differ.
- model: the fallout model for one scenario, printing ring peaks, timing and the most exposed nodes.
- channels: the dissemination model for one path, printing branch shares and timing.
- exports: `@tephra/core` (index), `@tephra/core/load` (Node only), `@tephra/core/<module>`.

## How to reach it

- `pnpm check`, `pnpm schema`, `pnpm model <scenario> [--scope S] [--path P] [--year Y] [--set id=value]`, `node core/cli.ts channels <path> [--runs N] [--set id=value]`.

## How to check it

Static: `pnpm test` (core/test/*.test.ts), `pnpm lint`.

Runtime:

```sh
node core/cli.ts check; echo exit $?
node core/cli.ts schema --check; echo exit $?
node core/cli.ts model crqc --year 2030 | head -20
node core/cli.ts model crqc --set migration-delay-years=5 | head -20
node core/cli.ts channels open --runs 500
node core/cli.ts model no-such; echo exit $?
```

Proves it when: check prints `data ok: ...` and exits 0; schema --check exits 0; the model prints
ring rows and moving `migration-delay-years` changes them; channels prints branch shares summing to
100%; an unknown scenario exits non-zero with a message.

## Gotchas

- `load.ts` finds the workspace by walking up to `pnpm-workspace.yaml`; run from anywhere inside the repo.
