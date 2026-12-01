# Home

The landing page: a field playing one break, how to read it, every scenario as a card, the ledger.

<!-- covers: page:/ -->

## Sub-features

- hero: the first scenario's field loops from the break to `HERO_END_MONTH` (web/lib/site.ts); holds at month 48 under reduced motion.
- read: three lines on strata, columns and color.
- cards: one card per scenario with a 2D thumbnail at `THUMB_MONTH` and three model numbers (society at worst, public after, hostile first), linking to `/field/<id>`.
- ledger: counts of records and assumptions behind the numbers.
- cases strip and guardrails section.

## How to reach it

- `http://localhost:4731/`, or the Tephra wordmark in the header on any page.

## How to check it

Static: `pnpm check` (the cards read data), `pnpm test`.

Runtime:

```sh
curl -s localhost:4731/ | grep -c 'href="/field/'     # one per scenario card, plus the CTA
~/.claude/claude-core/bin/heavy node tools/shot.ts http://localhost:4731/ /tmp/home.png
```

Proves it when: the page shows "What falls when cryptography fails", nine scenario cards, and the
shot's JSON has `"field":{"live":"3d",...}` (or `"2d"` without WebGL) and `"errors":[]`.

## Gotchas

- Card numbers are computed at build time by `web/lib/scenario-stats.ts` (1,000 dissemination
  runs per scenario); a data change moves them, which is expected.
- The hero runs the model in the browser: a client error there shows only in the shot's `errors`.
