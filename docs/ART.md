# Art and design layer

Every card gets premium visuals without per-app image files.

- **Shared 3D motif library**: `site/m/<family>-s|icon|hero.webp` (about 50 subject families: atom, gear, chip, globe, book, chart, ...). Rendered with Blender Cycles by `tools/art3d/motifs.py` (glassy and ceramic objects, soft studio light, transparent background) and packed by `python3 tools/art3d/pack.py <png dir>`. Run niced and one at a time; the files are committed, the build never needs Blender.
- **Family choice**: `tools/lib/art.mjs` (`familyOf`) maps a card's name, subtitle, tags and category names to a family by keyword. Same code runs in the build and, for search results, in the index (`f` field).
- **Per-app uniqueness**: the accent colour drives a CSS gradient-mesh backdrop, a seeded hue shift is applied to the 3D object, and floating shapes are laid out from a hash of the slug. Colours avoid gold and murky darks; text backgrounds use a contrast-checked deep tone.
- **Cards and pages**: `tools/lib/design.mjs` (tiles, detail pages, banners), `site/design.css`, `site/design.js` (tilt, parallax, lightbox, sticky call to action). Live apps keep their real icon, hero and screenshots; placeholders show the 3D icon, an honest "Illustration" device scene and no screenshots.
