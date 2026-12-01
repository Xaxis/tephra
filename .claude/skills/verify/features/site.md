# Site files

What crawlers and browsers ask for: robots, sitemap, web manifest, icons.

<!-- covers: api:GET /robots.txt, api:GET /sitemap.xml, api:GET /manifest.webmanifest, asset:icons -->

The share card, `web/app/opengraph-image.png` (1200 x 630) with its alt text beside it, is a
screenshot of the home hero made by `~/.claude/claude-core/bin/heavy node tools/og.ts` against a
running dev server; rerun it after changing the hero.

## Sub-features

- robots: allows everything, names the sitemap.
- sitemap: every page, every scenario, case and node page, on `TEPHRA_SITE` (default https://tephra.space).
- manifest: name, colors, icons.
- icons: `web/app/icon.svg` (source), `favicon.ico` and `apple-icon.png` rendered from it by `node tools/icons.ts`.
- Visit counts: every page loads overlook.technology's `s.js` with the site's public key
  (`ANALYTICS`, `web/lib/site.ts`, loaded in `web/app/layout.tsx`), and the policy allows that origin
  in `script-src` and `connect-src` (`web/next.config.ts`); the footer says what is counted and how to
  opt out (`?ov_ignore=1`). Overlook (its slug `tephra`) probes the home page for the h2 "Assume this
  breaks": renaming that heading breaks its uptime check. Check: the live home page has
  `data-site="ws_` and a visit reads back in Overlook (its `.claude/skills/verify/scripts/site-check.mjs
  tephra`, run from that repo).

## How to reach it

- `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, `/icon.svg`, `/favicon.ico`, `/apple-icon.png`.

## How to check it

Runtime:

```sh
for p in robots.txt sitemap.xml manifest.webmanifest icon.svg favicon.ico apple-icon.png opengraph-image.png; do
  curl -s -o /dev/null -w "$p %{http_code} %{content_type}\n" localhost:4731/$p; done
curl -s localhost:4731/sitemap.xml | grep -c '<loc>'
```

Proves it when: each answers 200 with its type (text/plain, application/xml, application/manifest+json,
image/svg+xml, image/x-icon, image/png, image/png), the home page carries
`<meta property="og:image"`, and the sitemap lists over a hundred pages.

## Gotchas

- Sitemap URLs use the production origin even locally; strip it before fetching.
