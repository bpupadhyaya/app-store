# Catalog schema (the contract)

Catalog agent writes: `catalog/apps/<slug>.json` and images in `assets/apps/<slug>/`. Then run `node tools/validate-catalog.mjs`, commit, push. The site rebuilds automatically.

## catalog/apps/<slug>.json
```json
{
  "slug": "pebble-shift",
  "name": "Pebble Shift",
  "subtitle": "Slide stones, calm your mind",
  "categories": ["puzzle", "casual"],
  "tags": ["relaxing", "offline", "brain-training"],
  "developer": "EqualInformation",
  "shortDescription": "<= 160 chars, plain text",
  "longDescription": "Markdown. Paragraphs, **bold**, lists, links.",
  "whatsNew": "Plain text / markdown",
  "price": "Free",
  "monetization": "Free with ads, optional monthly ad-free",
  "ageRating": "4+",
  "privacyUrl": "https://equalinformation.com/privacy-pebbleshift.html",
  "supportUrl": "https://equalinformation.com/app-support-pebbleshift.html",
  "releasedAt": "2026-11-06",
  "updatedAt": "2026-11-06",
  "version": "1.0.0",
  "icon": "assets/apps/pebble-shift/icon-512.png",
  "hero": "assets/apps/pebble-shift/hero.jpg",
  "accent": "#6a45f2",
  "screenshots": [{"src": "assets/apps/pebble-shift/shot-1.jpg", "device": "phone", "caption": "Slide to match"}],
  "ios":     {"status": "live", "url": "https://apps.apple.com/app/id123", "appleId": "123", "bundleId": "com.equalinformation.pebbleshift"},
  "android": {"status": "soon", "url": "", "package": "com.equalinformation.pebbleshift"},
  "related": ["other-slug"],
  "editorial": {"headline": "A pebble garden in your pocket", "story": "Markdown, 1-3 paragraphs."}
}
```
Rules:
- Required: slug (= file name, `[a-z0-9-]+`), name, subtitle, categories (>=1, ids from `catalog/categories.json`, primary first), shortDescription, longDescription, price, monetization, ageRating, releasedAt, updatedAt, icon, ios.status, android.status.
- Optional: knownAs, aliases, level, placeholder, tags, whatsNew, version, hero, accent (#rrggbb), screenshots, related, editorial, privacyUrl, supportUrl.
- `developer` is always `EqualInformation`; `price` always `Free`; `monetization` must state how that app earns, as its store listing does (ads, Plus or subscription); never assume ads (`tools/lib/monetization.mjs`).
- status is `live` | `review` | `soon`. `live` REQUIRES an https url on apps.apple.com (iOS) / play.google.com (Android). Never link another publisher's listing. `review` and `soon` show "Coming soon" without a link.
- Images: icon 512x512 PNG; hero 1600x900 (jpg/webp); screenshots 1170x2532 phone / 2048x2732 tablet jpg or webp, each <= ~250 KB (optimise before commit). Missing files fail validation; the sample catalog is exempt. A gradient placeholder is used when `hero` is omitted.
- No secrets, internal repo links or private org names anywhere in the JSON.

## catalog/categories.json
`[{"id":"puzzle","name":"Puzzle","kind":"game","blurb":"...","icon":"puzzle","hue":262}]` kind is `game` or `app`. An app is a Game when its primary category kind is `game`.

## catalog/collections.json
`[{"id":"new-this-week","title":"New this week","subtitle":"...","appSlugs":["a","b"]}]`

## catalog/today.json
`{"featured":"slug-of-featured-app","stories":[{"id":"2026-11-06-pebbles","date":"2026-11-06","kicker":"Now playing","title":"...","subtitle":"...","body":"markdown","appSlugs":["pebble-shift"],"accent":"#6a45f2","image":"assets/..optional.jpg"}]}`

## catalog/synonyms.json (optional, search)
`{"relax":["calm","chill","zen","soothing"], ...}` groups of words treated as equal by search and the Ask box.

## Search, well-known names and ordering (added 2026-12-26)
- `knownAs` (array of short strings): the standard or classic name(s) people know the game or subject by when our store name differs (for example a Deluxe name). Shown on the detail page ("Classic game: Chess") and on tiles when the name is not already in our title; ranked high in search. Standard names only, our own apps only, no trademark claims, never a link to another publisher.
- `aliases` (array of short strings): extra search-only keywords (alternate spellings, field vocabulary). Never displayed.
- `level` (optional): `undergraduate` | `graduate` | `exam` | `k12`. When omitted the build infers it from the name, subtitle and tags. Drives the "Any level" filter.
- Ordering everywhere: live first, then in review, then coming soon, then placeholder cards; newest first inside a rank (placeholders by name). Today, "New and updated", collections and the featured rotation list only live and in-review apps.
- Lists (Games, Apps, every category, collection, developer, New, Coming soon) are paginated at 60 per page with real URLs (`.../page/N/`) and a windowed pager; every list has a search box that searches the whole list across all pages (status and level filters; the search page also filters by kind and subject).

## Placeholder cards (`"placeholder": true`)
A card for an app that exists but is not yet on a store. Same fields as a normal card with these differences, enforced by the validator:
- `icon`, `hero` and `screenshots` are omitted (no per-app image assets). The build draws a monogram tile from the name and `accent`; the detail page shows no screenshot strip.
- `ios.status` and `android.status` are `soon`, no store url; `ios.bundleId` is required; `accent` is required.
- Needs a subject category (a category with `"group": "subject"` in `catalog/categories.json`), at least 8 tags (standard field keywords), a subtitle of at most 40 characters (30 preferred), original copy per app (no two identical long descriptions), and no internal or third-party institutional wording.
- Placeholders never appear on Today, in "New and updated", in collections or in "More from EqualInformation"; they rank after every live, in-review and ordinary coming-soon card, and appear in category lists, search and the Coming soon section.
