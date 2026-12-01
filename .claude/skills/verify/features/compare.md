# Compare

Two scenarios on the same clock: their fields, a stratum-by-stratum table and one chart.

<!-- covers: page:/compare -->

## Sub-features

- sides: scenario, scope and path per side; `?a=<scenario>&b=<scenario>`.
- clock: one month slider for both (sticky at the bottom).
- ring table and strata chart (two series, hover readout, one stratum at a time).

## How to reach it

- `/compare`, `/compare?a=crqc&b=pqc-break`, the Compare header link.

## How to check it

Static: `pnpm test`.

Runtime:

```sh
~/.claude/claude-core/bin/heavy node tools/shot.ts "http://localhost:4731/compare?a=crqc&b=pqc-break" /tmp/compare.png --full
```

Proves it when: both 2D fields render with their titles in the selects, the table lists six strata
for each side, the chart draws two lines, and `"errors":[]`.

## Gotchas

- The URL is rewritten with `history.replaceState` as sides change; reload keeps the pair.
