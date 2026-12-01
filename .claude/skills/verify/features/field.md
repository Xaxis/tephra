# Field

The fallout explorer: pick a break, who finds it, when, and every assumption; watch it spread
ring by ring over ten years, and open any node.

<!-- covers: page:/field, page:/field/[scenario], scene:field* -->

## Sub-features

- scenario, scope, path, year: controls in the header and settings column; each sets the URL.
- timeline: strata core, markers (adversary, public, fixes start), play, keyboard scrubbing (arrows, shift for a year, Home/End, space).
- 3d: `web/components/field/engine.ts`, three.js columns on a caldera, orbit, labels; reduced motion renders on demand and marks `canvas.field-canvas[data-idle="1"]`. Height is exposure; color and glow are `burnOf` (`web/lib/color.ts`: exposure times exploitation), so the same month reads dark while the break is secret and bright once it is public. The 2D map's `heatFill` uses the same rule.
- 2d: `web/components/field/FieldSVG.tsx`, the server-rendered first paint, the no-WebGL fallback and the "Map" view.
- overview panel: reached count, society exposure, public/fix timing, adversary-first share, most exposed list, narrative, precedents, cases.
- node panel: exposure now, chart with P10 to P90 band, depends on / carries to, facts, link to the atlas.
- sliders: every assumption with `slider: true`, with range, confidence and cited basis.

## How to reach it

- `/field` (first scenario) and `/field/<scenario>` for each of the nine ids in `data/scenarios/`.
- URL state: `?scope=&path=&year=&m=<month>&node=<node-id>&view=2d&a.<assumption-id>=<value>`.
- From the home CTA and cards, and the Field link in the header.

## How to check it

Static: `pnpm test` (core/test/fallout.test.ts covers the model the page runs), `pnpm check`.

Runtime:

```sh
for s in crqc ecc-classical sha256-collision sha256-preimage aes pqc-break rng library pki; do
  curl -s -o /dev/null -w "$s %{http_code}\n" localhost:4731/field/$s; done
node core/cli.ts model crqc --year 2030      # the numbers the page should show at the defaults
H=~/.claude/claude-core/bin/heavy
$H node tools/shot.ts "http://localhost:4731/field/crqc?m=30" /tmp/field.png
$H node tools/shot.ts "http://localhost:4731/field/crqc?m=30&node=tls" /tmp/field-node.png
$H node tools/shot.ts "http://localhost:4731/field/crqc?m=30&view=2d" /tmp/field-2d.png
$H node tools/shot.ts "http://localhost:4731/field/crqc?m=30" /tmp/field-phone.png --size 390x844
```

Proves it when: all nine answer 200; the shots show the field with columns raised, the overview
panel (or the TLS panel for `node=tls`) and the timeline cursor at 2.5 years; the JSON line has
`"errors":[]`; the 3D shot reports `"live":"3d","idle":"1"`; the 2D shot has no canvas showing.

## Gotchas

- Bands appear 220 ms after the last change (`web/lib/use-fallout.ts`); a shot taken too soon shows
  the central line only.
- Without `m` and without reduced motion the timeline autoplays from month 0.
- SwiftShader is slow: a 3D shot takes 20 to 60 s to settle on a loaded box.
