# Channels

The dissemination explorer: pick who finds the break and watch one history play out across agencies,
labs, vendors, coordinators, the public and adversaries; then two thousand histories at once.

<!-- covers: page:/channels -->

## Sub-features

- paths: five discovery paths from `data/paths.json`, as radio cards; `?path=` selects one.
- network: actors in four columns, channels as curves, a log clock playing one run; Replay and Another history.
- many: `HISTORIES` runs (web/components/channels/Channels.tsx): branch bar and legend, adversary-first, rediscovered, public and window stats, rain plot (click a row to replay that run).
- sliders: dissemination assumptions with bases.
- table: every channel with chance, delay, why, and the historical interval it is calibrated against (links to `/record/<case>`).

## How to reach it

- `/channels`, `/channels?path=<path-id>` (open, coordinated, allied-held, adversary-held, criminal), the Channels header link, "Follow it through the channels" in the field explorer.

## How to check it

Static: `pnpm test` (core/test/dissemination.test.ts).

Runtime:

```sh
node core/cli.ts channels allied-held --runs 2000     # the branch shares the page should show
curl -s localhost:4731/channels | grep -o 'possible histories'
~/.claude/claude-core/bin/heavy node tools/shot.ts "http://localhost:4731/channels?path=allied-held" /tmp/channels.png --full
```

Proves it when: the CLI's branch shares match the page's legend within rounding (both use seed 1),
the shot shows the network with known actors lit and the rain plot, and `"errors":[]`.

## Gotchas

- Under reduced motion the clock jumps to the end of the run instead of playing.
- The table's calibration chips are records; a missing case id renders the bare id.
