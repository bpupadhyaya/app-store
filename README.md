# EqualInformation App Store

A static, data-driven app store for the apps made by EqualInformation. Live at
https://equalinformation.com/app-store/ (also https://bpupadhyaya.github.io/app-store/).

Own apps only. Store buttons ("App Store", "Google Play") appear only when that listing is verified live; everything else shows "Coming soon".

## How it works
- `catalog/` is the single source of truth (one JSON file per app, plus categories, collections, Today stories).
- `node tools/validate-catalog.mjs` enforces the schema (see `docs/CATALOG-SCHEMA.md`).
- `node tools/build.mjs` is a zero-dependency static generator: writes `dist/` (Today, Games, Apps, categories, collections, app pages, search, developer, about, 404, sitemap, robots, JSON-LD, PWA manifest + service worker, search index).
- GitHub Actions (`.github/workflows/pages.yml`) validates, builds and deploys `dist/` to GitHub Pages on every push.
- `node tools/refresh-store-status.mjs` checks the real stores and updates `ios.status` / `android.status` (`--write` to save).

## Commands
```
node tools/validate-catalog.mjs          # exit 1 on schema errors
node tools/build.mjs                     # build to dist/ (uses catalog/apps, or catalog/_sample if empty)
node tools/build.mjs --sample            # force the sample catalog
node tools/serve.mjs [port]              # serve dist/ at http://localhost:PORT/app-store/
node tools/refresh-store-status.mjs --write
```
Requires Node 20+. No npm install.

## Publishing hook (EVERY agent: last step of publishing ANY app)
```
cd ~/coding_common/os/app-store && git pull --rebase
node tools/ingest-app.mjs <slug> [--name "App Name"] [--apple-id N] [--package com.x.y] [--category puzzle,casual]
git add catalog assets && git commit -m "catalog: <slug>" && git push     # CI validates, builds and deploys
```
`ingest-app.mjs` reads command-center `docs/tasks/publish-program/STATUS.md`, `play-packets/<slug>.md`, `docs/tasks/<SLUG>-STORE-TEXT.md`, the app's `publish-program/assets/<slug>/store*/` art (icon, feature graphic, iphone/ipad shots), probes the App Store lookup and the Play URL, optimises images (webp, resized) and writes `catalog/apps/<slug>.json` after schema validation. Hand-edited fields (editorial, related, tags, accent, categories) survive re-runs. Use `--dry` to preview, `--no-probe` offline. Review the printed summary; fix gaps by editing the JSON. A nightly Action runs `refresh-store-status.mjs --write` so live/soon flips automatically.

## Filling missing media (`tools/ingest-from-asc.mjs`)
`--only <text>` limits EVERY mode (add, `--fill-media`, `--fill-tablet`, cached runs) to apps whose name, slug or bundle id contains `<text>`; use the full bundle id to be exact. Nothing else is read, fetched or rewritten.
- `--fill-media` fills EMPTY screenshots and a missing hero on existing entries (ASC art first, else the app repo's store art); a missing hero with no iPad/feature art is composed by `tools/compose-hero.py` from the app's own phone shots (no new text or claims).
- `--fill-tablet` (with `--fill-media`) also adds up to 4 tablet shots to LIVE apps that have none (ASC iPad set, else repo iPad art).
- Fill modes also touch non-live entries that lack media; always commit only the live apps you intend, or run per app with `--only`.

## Images, OG, i18n
- `tools/lib/images.mjs`: webp width variants (320/640/960/1440; icons 96/192/384) with `srcset`/`sizes`, lazy loading, blur-up placeholders; per-app Open Graph JPEG (1200x630, hero + icon + name) rendered with headless Chrome + ffmpeg. Needs `cwebp`; without it originals are served and the default OG image is used. Generated files are cached in `.cache/` (gitignored; cached in CI).
- Sources in `assets/` stay small; variants exist only in `dist/`.
- i18n scaffold: `node tools/build.mjs --locale xx` merges `site/strings/xx.json` over English and overlays `catalog/i18n/xx/<slug>.json` (subtitle, shortDescription, longDescription, whatsNew, captions[]). Only English content exists today.
- Ingest keeps curated web copy, screenshot list and captions on re-runs; use `--refresh-text`, `--refresh-shots`, `--refresh-images` to take new store text/art.
- Today featured app rotates daily (`today.json` `rotation` slugs, else every app with a hero); stories dated in the future stay hidden until their date.

## Scale
Incremental output (unchanged files are not rewritten), sharded search index (500 apps per shard), category/collection pages paginated (120 per page), no per-app hand-written HTML.

## Docs
- `docs/ARCHITECTURE.md` build, URLs, PWA, search, AI hook, CI
- `docs/CATALOG-SCHEMA.md` the contract for the catalog agent (read first)
- `docs/OPERATIONS.md` resume notes, status refresh, polishing checklist
