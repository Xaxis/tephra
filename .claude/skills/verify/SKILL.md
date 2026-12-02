---
name: verify
description: Verify Tephra (Next.js static site with a three.js field, two TypeScript models in core/, a data checker and a CLI). Has the feature map of where every page, download route, command and scene lives, how to launch and health-check the site, and a proven recipe for checking each feature. Use to prove a change in this repo works, to find where a feature lives, or to see what a change could break.
---

# Verify Tephra

`FM=~/.claude/claude-core/bin/featuremap`

- **Where does a feature live?** Look it up in `features.json` (`id`, `entry`, `reach`,
  `tests`), then read `features/<area>.md` for its recipe.
- **What did my change touch?** `$FM affected` (add `--since <base>` on a branch).
  Every feature it lists is in scope.
- **Keeping it current:** when you add, rename, move or remove a feature, run
  `$FM generate --write`, update the matching `features/<area>.md`, and confirm
  `$FM check` exits 0. Commit this with the feature change.

## Static checks

| Check | Command | Proves | Baseline |
|---|---|---|---|
| verify | `pnpm check` | every data file parses, every reference resolves, every record equals its fact | passes, 7s |
| test | `pnpm test` | model rules (hybrids, lag, remediation, recorded past, exploitation), checker catches planted errors, dissemination is seeded and consistent, prose resolver | passes, 14s (58 tests) |
| lint | `pnpm lint` | biome, types in core and web, data check, no em dashes outside verbatim quotes, no TODO in data | passes, 47s |
| build | `heavy pnpm build` | every page and download renders statically | run under `~/.claude/claude-core/bin/heavy`; the box queue can hold it for an hour |

Known pre-existing failures: none. `pnpm check` prints a note listing sources no data cites; it
is a note, not a failure.

## Launch

```sh
cd web && nice -n 10 ./node_modules/.bin/next dev --port 4731 > /tmp/tephra-4731.log 2>&1 & echo $! > /tmp/tephra-4731.pid
```

Ready when: `Ready in` is in the log, then the first request to a page compiles it (5 to 30 s on a
loaded box). Needs: nothing. No env vars, no services; the site reads `data/` from the workspace.
Port 4731 is this project's. Another session may already run it: check the doctor before starting
a second one.

## Doctor

```sh
pid=$(lsof -ti tcp:4731 -sTCP:LISTEN | head -1); readlink /proc/$pid/cwd; \
curl -s --max-time 120 http://localhost:4731/ | grep -o '<meta name="tephra-build" content="[^"]*"'
```

Healthy when the cwd is this checkout's `web/` and the page carries `tephra-build` (`dev` locally,
the short SHA on a deploy).

## Drive

- **Pages**: `curl` the route and read the text with tags stripped. Every page must answer 200 and
  show no raw `{fact-id}`, `[#fact-id]`, `[@source]`, `NaN`, `undefined` or `Infinity`:
  ```sh
  curl -s localhost:4731/field/crqc | perl -0777 -ne 's/<(script|style)\b.*?<\/\1>//gs; s/<[^>]*>/ /g; print "$1\n" while /(\{[a-z][a-z0-9.-]*\}|\[[@#][a-z0-9][^\]]*\]|NaN|undefined|Infinity)/g'
  ```
  prints nothing. The sitemap lists every page: loop over it for a full sweep.
  Record marks (`[#fact-id]` in data) render as `<a class="cite fact-mark">` linking to
  `/sources#fact-<id>`: `curl -s localhost:4731/method | grep -c fact-mark` is above zero.
- **Layout**: after any CSS or markup change, `~/.claude/claude-core/bin/heavy node tools/overflow.ts`
  (every page and every node panel, 1440 and 390 wide) must print `overflow ok`. The body clips sideways overflow, so a
  column pushed wide by an unbreakable run is cut off silently, not scrolled.
- **Interactive state** lives in the URL, so a screenshot of a URL drives it:
  `~/.claude/claude-core/bin/heavy node tools/shot.ts "http://localhost:4731/field/crqc?m=30&node=tls" out.png`.
  Shots run with reduced motion; the 3D canvas marks `data-idle="1"` when its frame is settled and
  the tool waits for it. `--theme light`, `--size 390x844` for phone width, `--full` for the page.
- **CLI**: run it, read stdout and the exit code (features/cli.md).

## Evidence

- Record the command and its decisive output: status plus the text, the exit code, the image.
- Look at every screenshot (Read the PNG). The JSON line `tools/shot.ts` prints carries console
  errors; an empty `errors` list is part of the proof.
- If a path is unreachable, name the missing precondition and prove the nearest real path. Never
  report it as verified.

## Cleanup

`kill $(cat /tmp/tephra-4731.pid)`. Kill only what this run started: other sessions' servers run
on this machine. Screenshots go to the session scratchpad, never into the repo.
