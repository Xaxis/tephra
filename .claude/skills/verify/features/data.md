# Data and schemas

The dataset as downloads with open CORS, and the JSON Schemas that describe each file.

<!-- covers: page:/data, api:GET /data/[file], api:GET /schema/[file] -->

## Sub-features

- page: version, schema version, counts per collection, downloads, change log, how to use and correct it.
- downloads: `/data/<collection>.json` for every key in `COLLECTIONS` (web/lib/downloads.ts), plus `dataset.json`.
- schemas: `/schema/<name>.schema.json` for every file in `schema/`.

## How to reach it

- `/data`, `/data/nodes.json`, `/data/dataset.json`, `/schema/node.schema.json`; the Data link in the footer.

## How to check it

Static: `node core/cli.ts schema --check` (schemas match the zod source).

Runtime:

```sh
curl -si localhost:4731/data/nodes.json | grep -iE '^(HTTP|content-type|access-control)'
curl -s localhost:4731/data/nodes.json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).length))'
curl -si localhost:4731/schema/node.schema.json | grep -iE '^(HTTP|content-type|access-control)'
curl -s -o /dev/null -w '%{http_code}\n' localhost:4731/data/nope.json
```

Proves it when: nodes.json is 200, `application/json`, `Access-Control-Allow-Origin: *`, and its
length equals the node count `pnpm check` prints; the schema is `application/schema+json`; an
unknown file is 404.

## Gotchas

- Routes are `force-static` with `dynamicParams = false`; a new collection needs adding to `COLLECTIONS`.
