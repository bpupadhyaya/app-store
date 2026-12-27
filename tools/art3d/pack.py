#!/usr/bin/env python3
"""Pack rendered motif PNGs (from motifs.py) into site/m/<fam>-s (160px), -icon (320px), -hero (1100px) webp.
Cleans the faint shadow-catcher haze: low-alpha pixels are thresholded and faded toward the frame edges so no box shows on any background.
Usage: python3 tools/art3d/pack.py PNG_DIR"""
import sys, os, subprocess, tempfile
from PIL import Image, ImageChops
src = sys.argv[1]; dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'site', 'm'); os.makedirs(dst, exist_ok=True)
def clean(im):
    im = im.convert('RGBA'); r, g, b, a = im.split(); w, h = im.size
    px = a.load(); out = Image.new('L', (w, h)); po = out.load(); fx, fy = max(8, int(w * .10)), max(8, int(h * .10))
    for y in range(h):
        ey = min(1, min(y, h - 1 - y) / fy)
        for x in range(w):
            v = px[x, y]
            if v < 235:  # soft shadow / haze region
                e = min(1, min(x, w - 1 - x) / fx) * ey
                v = int(max(0, v - 14) * 1.06 * e * e)
            po[x, y] = min(255, v)
    return Image.merge('RGBA', (r, g, b, out))
def enc(im, width, q, aq, out):
    t = tempfile.mktemp(suffix='.png'); im.save(t)
    subprocess.run(['cwebp', '-quiet', '-q', str(q), '-alpha_q', str(aq), '-m', '5', '-resize', str(width), '0', t, '-o', out], check=True); os.remove(t)
n = 0
for f in sorted(os.listdir(src)):
    if not f.endswith('-icon.png'): continue
    b = f[:-9]; hero = os.path.join(src, b + '-hero.png')
    if not os.path.exists(hero): continue
    ic = clean(Image.open(os.path.join(src, f))); he = clean(Image.open(hero))
    enc(ic, 160, 88, 92, os.path.join(dst, b + '-s.webp')); enc(ic, 320, 88, 92, os.path.join(dst, b + '-icon.webp')); enc(he, 1100, 84, 90, os.path.join(dst, b + '-hero.webp')); n += 1
print('packed', n, 'families;', sum(os.path.getsize(os.path.join(dst, x)) for x in os.listdir(dst)) // 1024, 'KB')
