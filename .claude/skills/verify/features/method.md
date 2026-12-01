# Method and sources

How both models work, with every constant and shared assumption; and every source with the verbatim
quotes behind each fact.

<!-- covers: page:/method, page:/sources -->

## Sub-features

- method: both models explained, constants (ARRIVAL, RECOVERY, MONTHS, HORIZON_DAYS, BAND_SAMPLES) read from code, limits, guardrails (`#guardrails`), every shared assumption with range, confidence and basis.
- sources: all sources sorted by label, a client filter, facts under each source with `id="fact-<id>"` and its quote; `#<source-id>` and `#fact-<id>` open the right entry.

## How to reach it

- `/method`, `/sources`, `/sources#<source-id>`, `/sources#fact-<fact-id>`; every citation chip and filled-in fact on the site links here.

## How to check it

Static: `pnpm check`.

Runtime:

```sh
curl -s localhost:4731/sources | grep -c '<li id="fact-'
node -e 'console.log(require("./data/facts.json").length)'
curl -s localhost:4731/method | grep -o 'id="guardrails"'
```

Proves it when: the count of fact entries on /sources is at least the number of facts with a source
(each fact appears under each source it cites), and the method page has its guardrails anchor.

## Gotchas

- /sources is large (about a thousand sources); the filter is client-side.
