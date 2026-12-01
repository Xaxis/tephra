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
