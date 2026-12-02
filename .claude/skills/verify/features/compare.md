# Compare

Two scenarios on the same clock: their fields, a stratum-by-stratum table and one chart.

<!-- covers: page:/compare -->

## Sub-features

- sides: scenario, scope and path per side; `?a=<scenario>&b=<scenario>`. The scenario title is
  text in the display face with a transparent native select over it (`.compare-title`), so it wraps
  on a phone and the control stays native and keyboard-reachable.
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

Proves it when: both 2D fields render with their titles above them (no gap after each "a"), the table lists six strata
for each side, the chart draws two lines, and `"errors":[]`.

## Gotchas

- The URL is rewritten with `history.replaceState` as sides change, and only after the restored
  state has rendered; reload keeps the pair.
- Instrument Serif at small sizes needs `text-rendering: geometricPrecision` (every display-face
  rule sets it): hinting otherwise opens a gap after each "a" in Chromium on Linux.
