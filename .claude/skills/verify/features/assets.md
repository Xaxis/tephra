# Assets

The digital-asset layer: which coins, keys and chains each scenario exposes, by how much, and the
responses on the table.

<!-- covers: page:/assets -->

## Sub-features

- summary prose, exposures grouped by unit as bars (each a record with its source), responses with their status, precedents, and an aside of model peaks for the asset nodes named in `assets.nodes`.

## How to reach it

- `/assets`, the Assets header link.

## How to check it

Static: `pnpm check` (assets exposures are records).

Runtime:

```sh
curl -s localhost:4731/assets | grep -o '<h1[^>]*>[^<]*'
curl -s localhost:4731/assets | grep -c 'chip-record'
```

Proves it when: the H1 reads "Coins, keys and chains" and record chips are present.

## Gotchas

- Exposures mix totals and subsets in one unit; compare bars only within a group.
