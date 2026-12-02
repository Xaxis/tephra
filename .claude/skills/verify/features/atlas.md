# Atlas

Every node of the dependency graph, static, with what it depends on, what depends on it, its
configuration mix, its numbers and its sources.

<!-- covers: page:/atlas, page:/atlas/[node] -->

## Sub-features

- index: the graph from above (2D), nodes grouped by ring with in/out counts.
- node: hero with the node selected on the map, a per-scenario table (peak, when, recoverability), facets and configurations as Quantities (Record / Assumption chips), facts, dependency lists (a badge per edge: `C`, `A`, or `A→C` when a forgery upstream exposes secrets downstream, `web/components/FacetBadge.tsx`), sources (one citation group that wraps between chips).

## How to reach it

- `/atlas`, `/atlas/<node-id>` for each node in `data/nodes/*.json` (e.g. `/atlas/tls`), "Open in the atlas" in the field's node panel.

## How to check it

Static: `pnpm check`.

Runtime:

```sh
curl -s localhost:4731/sitemap.xml | grep -o '/atlas/[a-z0-9-]*' | while read p; do curl -s -o /dev/null -w "$p %{http_code}\n" localhost:4731$p; done | grep -v ' 200$'
curl -s localhost:4731/atlas/tls | grep -c 'chip-record'
```

Proves it when: the loop prints nothing (every node 200) and the TLS page shows at least one Record chip.

## Gotchas

- The per-scenario table runs every scenario at build time (`allScenarioStats`); the first dev
  request to an atlas page is slow.
