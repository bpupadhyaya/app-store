#!/usr/bin/env python3
"""Compose a 16:9 hero (1600x900) from an app's OWN existing phone screenshots (honest: no new claims, no new text).
Blurred, darkened enlargement of the first shot as the ground, then up to three of the app's shots side by side with soft shadows.
usage: compose-hero.py out.webp shot1 [shot2 [shot3]]"""
import sys
from PIL import Image, ImageFilter, ImageDraw
out, *shots = sys.argv[1:]
W, H = 1600, 900
ims = [Image.open(s).convert('RGB') for s in shots[:3]]
bg = ims[0].resize((W, int(W * ims[0].height / ims[0].width))).crop((0, 0, W, H)) if ims[0].height * W / ims[0].width >= H else ims[0].resize((W, H))
bg = bg.filter(ImageFilter.GaussianBlur(40)).point(lambda v: int(v * 0.55))
canvas = bg.convert('RGBA')
ph = int(H * 0.84)
tiles = []
for im in ims:
    w = int(ph * im.width / im.height); t = im.resize((w, ph), Image.LANCZOS)
    m = Image.new('L', t.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, ph - 1), radius=int(w * .09), fill=255)
    tiles.append((t, m))
gap = 40; total = sum(t.width for t, _ in tiles) + gap * (len(tiles) - 1); x = (W - total) // 2; y = (H - ph) // 2
for t, m in tiles:
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sm = Image.new('L', (W, H), 0); sm.paste(m.point(lambda v: int(v * .6)), (x + 6, y + 14)); sm = sm.filter(ImageFilter.GaussianBlur(18))
    sh.putalpha(sm); canvas = Image.alpha_composite(canvas, Image.merge('RGBA', (Image.new('L', (W, H), 0),) * 3 + (sm,)))
    canvas.paste(t, (x, y), m); x += t.width + gap
canvas.convert('RGB').save(out, 'WEBP', quality=76)
