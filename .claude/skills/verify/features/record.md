# Record

The documented history: 27 cases with dated events, who knew and when, and how each was fixed.
Records only, no model output.

<!-- covers: page:/record, page:/record/[case] -->

## Sub-features

- index: a year strip of every case, then cases grouped by class.
- case: summary, dated events by kind, impact, lessons, the discovery path it exemplifies, the scenarios it informs, and the channels it calibrates.

## How to reach it

- `/record`, `/record/<case-id>` for each file in `data/cases/` (e.g. `/record/heartbleed`), the Record header link, case links in the field panel and the channels table.

## How to check it

Static: `pnpm check` (every case event's source and quote), core/test/check.test.ts.

Runtime:

```sh
for f in data/cases/*.json; do id=$(basename $f .json); curl -s -o /dev/null -w "$id %{http_code}\n" localhost:4731/record/$id; done
curl -s localhost:4731/record/heartbleed | grep -o '<h1[^>]*>[^<]*'
```

Proves it when: every case answers 200 and `/record/heartbleed` has the H1 "Heartbleed (CVE-2014-0160)".

## Gotchas

- Event dates with only a year or month render as such; that is the source's precision, not a bug.
