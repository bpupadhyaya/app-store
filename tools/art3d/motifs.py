# Original 3D motif library for the app store (Blender Cycles, run headless):
#   nice -n 19 blender -b -P tools/art3d/motifs.py -- OUT_DIR [family ...]
# Glossy glass/ceramic "toy" objects on transparent background with soft studio light. One object per subject family,
# rendered twice: <fam>-icon.png (square close-up) and <fam>-hero.png (wide composition with floating satellites).
import bpy, sys, math, os, random
from mathutils import Vector
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else '/tmp/motifs'
ONLY = argv[1:]
os.makedirs(OUT, exist_ok=True)
PI = math.pi
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
COL = dict(blue=(0.10, 0.36, 0.95), violet=(0.46, 0.25, 0.95), teal=(0.04, 0.78, 0.74), coral=(1.0, 0.33, 0.30), green=(0.18, 0.80, 0.38), pink=(1.0, 0.36, 0.66), white=(0.96, 0.97, 1.0), sky=(0.35, 0.72, 1.0), navy=(0.08, 0.14, 0.50), silver=(0.82, 0.86, 0.94))
_m = {}
def mat(name, kind='gloss', col=None):
    key = (name, kind)
    if key in _m: return _m[key]
    m = bpy.data.materials.new(name + kind); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; c = COL.get(name, name if isinstance(name, tuple) else COL['blue'])
    b.inputs['Base Color'].default_value = (*c, 1)
    def S(k, v):
        if k in b.inputs: b.inputs[k].default_value = v
    if kind == 'gloss': S('Roughness', .12); S('Coat Weight', 1.0); S('Coat Roughness', .03); S('Specular IOR Level', .6)
    elif kind == 'ceramic': S('Roughness', .22); S('Coat Weight', .8); S('Coat Roughness', .05)
    elif kind == 'glass': S('Roughness', .02); S('Transmission Weight', 1.0); S('IOR', 1.45); b.inputs['Base Color'].default_value = (*[min(1, x * .35 + .65) for x in c], 1)
    elif kind == 'tint': S('Roughness', .05); S('Transmission Weight', .85); S('IOR', 1.4); S('Coat Weight', 1.0)
    elif kind == 'metal': S('Metallic', 1.0); S('Roughness', .16); S('Coat Weight', .5)
    elif kind == 'glow': S('Emission Color', (*c, 1)); S('Emission Strength', 2.2); S('Roughness', .3)
    _m[key] = m; return m
def fin(o, m, smooth=True, bevel=0):
    o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    if bevel:
        bm = o.modifiers.new('b', 'BEVEL'); bm.width = bevel; bm.segments = 5; bm.limit_method = 'ANGLE'
    return o
def sph(loc, r, m, sc=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=64, ring_count=32); o = bpy.context.object; o.scale = sc; return fin(o, m)
def cube(loc, size, m, rot=(0, 0, 0), bevel=.06):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = size; return fin(o, m, False, bevel)
def cyl(loc, r, h, m, rot=(0, 0, 0), verts=64, bevel=.03):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, rotation=rot, vertices=verts); o = bpy.context.object; return fin(o, m, True, bevel)
def cone(loc, r1, r2, h, m, rot=(0, 0, 0), verts=64):
    bpy.ops.mesh.primitive_cone_add(radius1=r1, radius2=r2, depth=h, location=loc, rotation=rot, vertices=verts); return fin(bpy.context.object, m)
def tor(loc, R, r, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot, major_segments=96, minor_segments=32); return fin(bpy.context.object, m)
def tube(pts, r, m, closed=False, smooth=True):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 6; cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER' if smooth else 'POLY'); n = len(pts)
    if smooth:
        sp.bezier_points.add(n - 1)
        for i, p in enumerate(pts):
            bp = sp.bezier_points[i]; bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    else:
        sp.points.add(n - 1)
        for i, p in enumerate(pts): sp.points[i].co = (*p, 1)
    sp.use_cyclic_u = closed
    o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); o.data.materials.append(m); return o
def txt(s, loc, size, m, rot=(PI / 2, 0, 0), depth=.12):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = size; cu.extrude = depth; cu.bevel_depth = .015; cu.bevel_resolution = 4; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    o = bpy.data.objects.new('tx', cu); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; o.data.materials.append(m); return o
def ring_pts(R, n=24, z=0, a0=0, a1=2 * PI): return [(R * math.cos(a0 + (a1 - a0) * i / n), R * math.sin(a0 + (a1 - a0) * i / n), z) for i in range(n + 1)]
def M(n, k='gloss'): return mat(n, k)
# ---- families ----
def f_atom():
    sph((0, 0, 0), .34, M('coral'))
    for i, c in enumerate(['blue', 'violet', 'teal']):
        tor((0, 0, 0), 1.0, .04, M(c, 'gloss'), (PI / 2.6, 0, i * PI / 3 * 1.0)); a = i * 2.1 + .6
        x, y = math.cos(a), math.sin(a) * math.cos(PI / 2.6); z = math.sin(a) * math.sin(PI / 2.6)
        rz = i * PI / 3; sph((x * math.cos(rz) - y * math.sin(rz), x * math.sin(rz) + y * math.cos(rz), z), .13, M('white', 'ceramic'))
def f_gear():
    def g(cx, cy, R, n, c, h=.28):
        cyl((cx, cy, 0), R, h, M(c), bevel=.05)
        for i in range(n):
            a = 2 * PI * i / n; cube((cx + (R + .06) * math.cos(a), cy + (R + .06) * math.sin(a), 0), (.26, .2, h), M(c), (0, 0, a), .03)
        cyl((cx, cy, h / 2 + .01), R * .38, .06, M('white', 'ceramic')); cyl((cx, cy, h / 2 + .05), R * .16, .1, M('silver', 'metal'))
    g(-.45, -.1, .8, 12, 'blue'); g(.95, .62, .48, 8, 'coral', .26); g(.9, -.85, .3, 6, 'teal', .22)
def f_circuit():
    cube((0, 0, 0), (1.5, 1.5, .28), M('blue'), bevel=.1); cube((0, 0, .17), (.9, .9, .1), M('white', 'ceramic'), bevel=.05)
    sph((0, 0, .3), .2, M('coral'), (1, 1, .5))
    for i in range(6):
        t = -.55 + i * .22
        for s in (-1, 1): cube((s * .9, t, 0), (.3, .1, .06), M('silver', 'metal'), bevel=.02); cube((t, s * .9, 0), (.1, .3, .06), M('silver', 'metal'), bevel=.02)
    tube([(-1.1, .2, .25), (-1.6, .2, .25), (-1.6, -.5, .25)], .035, M('teal')); sph((-1.6, -.5, .25), .09, M('teal'))
def f_wave():
    for k, (c, a, ph) in enumerate([('blue', .5, 0), ('violet', .35, 1.2), ('teal', .22, 2.4)]):
        pts = [(-1.5 + 3 * i / 40, 0, math.sin(i / 40 * 6.6 + ph) * a + .0) for i in range(41)]
        tube([(x, k * .0 - .0 + (k - 1) * .42, z) for x, _, z in pts], .09 - k * .015, M(c))
    sph((-1.5, -.42, .0), .13, M('coral')); sph((1.5, .42, .0), .13, M('coral'))
def f_chart():
    for i, (h, c) in enumerate([(.5, 'sky'), (.9, 'teal'), (.7, 'violet'), (1.3, 'blue'), (1.8, 'coral')]): cube((-1.1 + i * .55, 0, h / 2), (.42, .42, h), M(c), bevel=.07)
    tube([(-1.1, -.4, 1.0), (-.55, -.4, 1.5), (0, -.4, 1.25), (.55, -.4, 1.9), (1.1, -.4, 2.4)], .045, M('white', 'ceramic')); sph((1.1, -.4, 2.4), .12, M('coral'))
    cube((0, .1, -.04), (3.2, 1.0, .08), M('white', 'ceramic'), bevel=.03)
def f_dna():
    a = [(.6 * math.cos(i * .5), .6 * math.sin(i * .5), -1.5 + i * .13) for i in range(0, 46)]
    b = [(-x, -y, z) for x, y, z in a]
    tube(a, .09, M('blue')); tube(b, .09, M('coral'))
    for i in range(0, 46, 3): tube([a[i], b[i]], .035, M('white', 'ceramic')); sph(a[i], .11, M('teal')); sph(b[i], .11, M('violet'))
def f_molecule():
    nodes = [((0, 0, 0), .5, 'blue'), ((1.1, .3, .5), .32, 'coral'), ((-.9, .7, .45), .32, 'teal'), ((-.5, -1, .0), .34, 'violet'), ((.8, -.9, -.2), .26, 'white')]
    for p, r, c in nodes[1:]: tube([nodes[0][0], p], .07, M('silver', 'metal'))
    for p, r, c in nodes: sph(p, r, M(c, 'ceramic' if c == 'white' else 'gloss'))
def f_globe():
    sph((0, 0, 0), 1.0, M('blue')); sph((0, 0, 0), 1.03, M('sky', 'glass'))
    for i in range(3): tor((0, 0, 0), 1.04, .018, M('white', 'ceramic'), (PI / 2, 0, i * PI / 3))
    tor((0, 0, 0), 1.04, .018, M('white', 'ceramic')); tor((0, 0, 0), 1.45, .035, M('coral'), (PI / 2.4, 0, .4)); sph((1.3, .5, .55), .12, M('white', 'ceramic'))
    for p, r in [((.2, -.9, .45), .32), ((-.5, -.7, -.5), .24), ((.6, -.6, -.55), .2)]: sph(p, r, M('green'), (1, .4, 1))
def f_math():
    for i, (c, ch, p) in enumerate([('blue', 'x', (-1.0, 0, 0)), ('violet', '=', (0, 0, .2)), ('coral', '2', (1.0, 0, 0)), ('teal', '+', (.0, -.2, 1.1))]):
        cube(p, (.9, .9, .9), M(c), (0, 0, .15 * (i - 1.5)), .12)
        txt(ch, (p[0], p[1] - .46, p[2]), .75, M('white', 'ceramic'), (PI / 2, 0, .15 * (i - 1.5)))
def f_book():
    cube((0, 0, -.05), (1.7, 1.3, .12), M('blue'), bevel=.05)
    for i in range(5): cube((0, 0, .1 + i * .07), (1.6 - i * .02, 1.2, .06), M('white', 'ceramic'), bevel=.015)
    cube((0, 0, .62), (1.7, 1.3, .12), M('violet'), (0, 0, .0), .05); cube((-.72, 0, .3), (.14, 1.3, .8), M('violet'), bevel=.04)
    cube((.3, .5, .72), (.1, .08, .5), M('coral'), bevel=.02); sph((.9, -.4, 1.1), .22, M('teal'))
def f_brain():
    for s in (-1, 1):
        for p, r in [((s * .45, 0, 0), .62), ((s * .4, .4, .15), .45), ((s * .42, -.45, .1), .45), ((s * .35, 0, .5), .46), ((s * .5, .1, -.35), .4)]: sph(p, r, M('pink' if s < 0 else 'coral', 'ceramic'))
    for i in range(10): a = i * .8; tube([(.0 + .5 * math.cos(a), -.6 + i * .12, .9), (.4 * math.cos(a + 1), -.3 + i * .08, 1.1)], .025, M('white', 'ceramic'))
    sph((0, 0, 1.3), .14, M('teal', 'glow'))
def f_building():
    cube((0, 0, -.1), (2.2, 1.4, .2), M('white', 'ceramic'), bevel=.05); cube((0, 0, -.28), (2.4, 1.6, .16), M('silver', 'ceramic'), bevel=.04)
    for i in range(5): cyl((-.9 + i * .45, 0, .75), .15, 1.5, M('white', 'ceramic'), verts=48)
    cube((0, 0, 1.65), (2.3, 1.4, .18), M('blue'), bevel=.05); cone((0, 0, 2.05), 1.45, .0, .7, M('blue'), (0, 0, PI / 4), 4); sph((0, 0, 2.5), .13, M('coral'))
def f_planet():
    sph((0, 0, 0), .85, M('violet')); sph((.3, -.3, .0), .86, M('teal', 'tint'), (1, 1, 1))
    tor((0, 0, 0), 1.5, .13, M('sky', 'tint'), (.35, .0, 0)); tor((0, 0, 0), 1.2, .05, M('white', 'ceramic'), (.35, 0, 0)); sph((1.3, -.6, .9), .22, M('coral')); sph((-1.2, .5, .7), .1, M('white', 'ceramic'))
def f_leaf():
    def lf(loc, rot, sc, c):
        a = cone((0, 0, 0), .5, .0, .8, M(c)); b = cone((0, 0, 0), .5, .0, .8, M(c), (PI, 0, 0))
        a.location = (0, 0, .4); b.location = (0, 0, -.4)
        for o in (a, b): o.scale = (1, .22, 1)
        em = bpy.data.objects.new('lf', None); bpy.context.collection.objects.link(em); em.location = loc; em.rotation_euler = rot; em.scale = (sc, sc, sc)
        for o in (a, b): o.parent = em
    lf((0, 0, .9), (0, 0, 0), 1.5, 'green'); lf((-.5, 0, .35), (0, -.9, 0), 1.0, 'teal'); lf((.5, 0, .45), (0, .9, 0), 1.15, 'green')
    tube([(0, 0, -.6), (0, 0, .2)], .06, M('white', 'ceramic')); sph((.75, -.4, -.2), .16, M('sky', 'glass'), (.7, .7, 1.2)); sph((0, 0, -.7), .5, M('coral', 'ceramic'), (1.2, 1.2, .5))
def f_music():
    for x, z in [(-.6, -.5), (.6, -.8)]: sph((x, 0, z), .34, M('blue'), (1.2, .8, .8)); cyl((x + .36, 0, z + .95), .06, 1.8, M('white', 'ceramic'))
    cube((.0, 0, .75), (1.5, .14, .26), M('coral'), (0, -.2, 0), .05); sph((.3, -.5, .9), .15, M('teal'))
def f_code():
    cube((0, 0, 0), (2.4, .5, 1.7), M('white', 'ceramic'), bevel=.1); cube((0, -.27, 0), (2.2, .06, 1.5), M('navy'), bevel=.04)
    for i, c in enumerate(['coral', 'teal', 'sky']): sph((-.9 + i * .22, -.31, .62), .07, M(c, 'glow'))
    txt('</>', (0, -.33, -.05), .8, M('teal', 'glow'), (PI / 2, 0, 0), .04)
def f_scales():
    cyl((0, 0, -.3), .15, 2.0, M('silver', 'metal')); cyl((0, 0, -1.3), .7, .15, M('blue')); cube((0, 0, .75), (2.4, .12, .1), M('silver', 'metal'), (0, .08, 0), .02)
    for x in (-1.1, 1.1):
        cyl((x, 0, .1 if x < 0 else .0), .5, .08, M('coral' if x < 0 else 'teal')); tube([(x, 0, .75 + (.08 * x if x else 0)), (x - .4, 0, .1), (x, 0, .1)], .02, M('silver', 'metal'), smooth=False); tube([(x, 0, .75), (x + .4, 0, .1)], .02, M('silver', 'metal'), smooth=False)
    sph((0, 0, .95), .16, M('coral'))
def f_flask():
    cone((0, 0, -.1), 1.05, .32, 1.6, M('sky', 'glass')); cyl((0, 0, .95), .32, .6, M('sky', 'glass')); cone((0, 0, -.45), .95, .6, .7, M('teal', 'tint')); cyl((0, 0, 1.3), .36, .1, M('white', 'ceramic'))
    for p, r in [((.2, -.1, .1), .1), ((-.25, 0, -.2), .14), ((.05, .15, .3), .07)]: sph(p, r, M('white', 'glass'))
    sph((1.2, 0, .9), .2, M('coral'))
def f_cell():
    sph((0, 0, 0), 1.1, M('green', 'tint'), (1.2, 1, .8)); sph((.1, 0, 0), .45, M('violet')); sph((.2, -.2, .15), .18, M('coral'))
    for p in [(-.7, -.2, .2), (.8, .3, -.1), (.5, -.4, .4), (-.4, .5, .2)]: sph(p, .13, M('white', 'ceramic'), (1.5, 1, 1))
def f_bridge():
    cube((0, 0, -.1), (3.2, .5, .12), M('white', 'ceramic'), bevel=.03)
    for x in (-1.2, 1.2): cube((x, 0, .7), (.16, .2, 1.7), M('blue'), bevel=.04)
    tube([(-1.2, 0, 1.5), (-.6, 0, .5), (0, 0, .35), (.6, 0, .5), (1.2, 0, 1.5)], .04, M('coral'))
    for i in range(-5, 6): x = i * .21; tube([(x, 0, -.1), (x, 0, .35 + .6 * abs(x) ** 1.8 / 1.2)], .015, M('silver', 'metal'))
def f_pendulum():
    cube((0, 0, 1.7), (3.0, .2, .14), M('silver', 'metal'), bevel=.03)
    for i, x in enumerate((-.8, -.4, 0, .4)): tube([(x, 0, 1.7), (x, 0, .2)], .012, M('white', 'ceramic')); sph((x, 0, .1), .2, M('silver', 'metal'))
    tube([(.8, 0, 1.7), (1.55, 0, .75)], .012, M('white', 'ceramic')); sph((1.62, 0, .68), .2, M('coral'))
def f_heart():
    cube((0, 0, 0), (1.05, .9, 1.05), M('coral'), (0, PI / 4, 0), .12)
    for sx in (-1, 1): sph((sx * .37, 0, .37), .52, M('coral'), (1, .87, 1))
    tube([(-1.5, -.7, -.1), (-.8, -.7, -.1), (-.5, -.7, .55), (-.1, -.7, -.5), (.25, -.7, .35), (.5, -.7, -.1), (1.5, -.7, -.1)], .05, M('white', 'ceramic')); sph((1.45, -.7, -.1), .11, M('teal'))
def f_coins():
    for i in range(4): cyl((0, 0, i * .2), .85, .16, M('blue'), bevel=.04); tor((0, 0, i * .2 + .09), .6, .015, M('white', 'ceramic'))
    cyl((1.1, .2, .1), .6, .13, M('teal'), (0, .5, 0)); cyl((-1.1, .3, .12), .5, .12, M('coral'), (0, -.4, 0)); sph((0, 0, 1.2), .2, M('white', 'ceramic'))
def f_pie():
    for a0, a1, c in [(0, 2.2, 'blue'), (2.36, 3.9, 'coral'), (4.06, 5.5, 'teal'), (5.66, 6.12, 'violet')]: tube(ring_pts(.9, 26, 0, a0, a1), .3, M(c))
    cyl((0, 0, -.05), .55, .18, M('white', 'ceramic')); sph((1.5, -.3, .4), .2, M('sky', 'glass'))
def f_matrix():
    for i in range(3):
        for j in range(3): cube((-.75 + j * .75, 0, .75 - i * .75), (.58, .58, .58), M(['blue', 'violet', 'teal', 'coral', 'sky'][(i * 3 + j) % 5]), bevel=.1)
    tube([(-1.45, 0, 1.4), (-1.65, 0, 1.4), (-1.65, 0, -1.4), (-1.45, 0, -1.4)], .06, M('silver', 'metal'), smooth=False); tube([(1.45, 0, 1.4), (1.65, 0, 1.4), (1.65, 0, -1.4), (1.45, 0, -1.4)], .06, M('silver', 'metal'), smooth=False)
def f_geometry():
    cone((-.7, 0, 0), .8, .0, 1.6, M('blue')); cube((.85, -.1, -.35), (.95, .95, .95), M('coral'), (0, 0, .5), .1); sph((.0, -.9, -.45), .5, M('teal')); tor((.8, -.1, .3), .45, .05, M('white', 'ceramic'), (PI / 2.5, 0, 0))
def f_bulb():
    sph((0, 0, .5), .85, M('white', 'glass')); sph((0, 0, .5), .4, M('coral', 'glow'), (.7, .7, 1.2)); cyl((0, 0, -.5), .38, .3, M('silver', 'metal')); cyl((0, 0, -.8), .3, .22, M('blue')); sph((0, 0, -.98), .15, M('silver', 'metal'))
    for a in range(6): t = a * PI / 3 + .5; tube([(1.1 * math.cos(t), 0, .5 + 1.1 * math.sin(t)), (1.4 * math.cos(t), 0, .5 + 1.4 * math.sin(t))], .045, M('teal'))
def f_speech():
    cube((-.35, 0, .35), (2.0, .55, 1.25), M('blue'), (0, 0, 0), .32); cone((-.95, 0, -.45), .35, .0, .6, M('blue'), (PI, 0, 0))
    cube((.85, -.2, -.5), (1.3, .45, .85), M('coral'), (0, 0, 0), .25); cone((1.3, -.2, -1.05), .25, .0, .45, M('coral'), (PI, 0, 0))
    for x in (-.9, -.35, .2): sph((x, -.34, .35), .14, M('white', 'ceramic'))
def f_palette():
    cyl((0, 0, 0), 1.2, .22, M('white', 'ceramic'), verts=96, bevel=.05)
    for p, c in [((-.6, -.4, .2), 'coral'), ((.0, -.7, .2), 'blue'), ((.65, -.4, .2), 'green'), ((.7, .35, .2), 'violet')]: sph(p, .24, M(c), (1, 1, .8))
    cyl((-.1, .5, .12), .22, .3, M('navy'), (0, 0, 0)); tube([(.9, .6, .3), (1.6, 1.2, 1.1)], .06, M('silver', 'metal')); sph((1.7, 1.3, 1.2), .12, M('coral'))
def f_rocket():
    sph((0, 0, .5), .5, M('white', 'ceramic'), (1, 1, 2.0)); cone((0, 0, 1.6), .5, .0, .9, M('coral')); sph((0, -.42, .7), .22, M('sky', 'glass'))
    for a in range(3): t = a * 2 * PI / 3 + PI / 2; cube((.5 * math.cos(t), .5 * math.sin(t), -.3), (.1, .5, .6), M('blue'), (0, 0, t), .03)
    cone((0, 0, -.75), .28, .02, .8, M('teal', 'glow'), (PI, 0, 0)); sph((1.2, .5, 1.1), .1, M('white', 'ceramic'))
def f_mountain():
    cone((-.5, 0, 0), 1.2, .0, 1.7, M('blue'), verts=7); cone((.8, .2, -.2), .9, .0, 1.2, M('teal'), verts=6); cone((-.5, 0, .55), .45, .0, .6, M('white', 'ceramic'), verts=7); sph((1.5, -.2, 1.4), .3, M('coral', 'glow'))
def f_chip():
    cube((0, 0, 0), (1.6, 1.6, .35), M('violet'), bevel=.12); cube((0, 0, .22), (1.0, 1.0, .1), M('silver', 'metal'), bevel=.05); sph((0, 0, .3), .22, M('coral'), (1, 1, .5))
    for i in range(5):
        t = -.6 + i * .3
        for s in (-1, 1): cube((s * 1.0, t, 0), (.4, .12, .08), M('silver', 'metal'), bevel=.02); cube((t, s * 1.0, 0), (.12, .4, .08), M('silver', 'metal'), bevel=.02)
def f_network():
    nodes = [(0, 0, 0, .4, 'blue'), (1.2, .3, .6, .26, 'coral'), (-1.1, .5, .5, .28, 'teal'), (.2, -1.0, .4, .3, 'violet'), (-.9, -.7, -.5, .22, 'sky'), (1.0, -.5, -.6, .24, 'green')]
    for i, n in enumerate(nodes):
        for j in (0, (i + 1) % 6):
            if i != j: tube([nodes[i][:3], nodes[j][:3]], .035, M('white', 'ceramic'))
    for n in nodes: sph(n[:3], n[3], M(n[4]))
def f_drops():
    sph((0, 0, 0), .8, M('sky', 'tint')); cone((0, 0, 1.0), .72, .0, 1.2, M('sky', 'tint')); sph((1.2, 0, -.4), .38, M('blue')); cone((1.2, 0, .1), .33, 0, .6, M('blue')); sph((-1.1, .3, -.5), .26, M('teal')); cone((-1.1, .3, -.15), .22, 0, .45, M('teal'))
def f_thermo():
    sph((0, 0, -.9), .55, M('coral')); cyl((0, 0, .2), .2, 2.2, M('white', 'glass')); cyl((0, 0, -.2), .1, 1.5, M('coral')); 
    for i in range(5): cube((.35, 0, -.2 + i * .35), (.25, .05, .05), M('navy'), bevel=.01)
    sph((1.0, .3, .5), .3, M('sky', 'tint'))
def f_magnet():
    tube([(-.8, 0, 1.2), (-.8, 0, -.1), (-.4, 0, -.8), (.4, 0, -.8), (.8, 0, -.1), (.8, 0, 1.2)], .3, M('coral'))
    for x in (-.8, .8): cyl((x, 0, 1.15), .33, .45, M('silver', 'metal'))
    for k in (-1, 1): tube([(-.8, 0, 1.5), (-.4, 0, 1.9 + .0), (.4, 0, 1.9), (.8, 0, 1.5)], .02, M('teal'))
def f_clock():
    cyl((0, 0, 0), 1.1, .3, M('white', 'ceramic'), (PI / 2, 0, 0), bevel=.06); tor((0, 0, 0), 1.1, .1, M('blue'), (PI / 2, 0, 0))
    for i in range(12): t = i * PI / 6; cube((.88 * math.sin(t), -.16, .88 * math.cos(t)), (.07, .04, .16), M('navy'), (0, -t, 0), .01)
    cube((0, -.18, .25), (.08, .05, .5), M('coral'), bevel=.01); cube((.22, -.18, -.05), (.4, .05, .08), M('blue'), (0, -.4, 0), .01); sph((0, -.2, 0), .08, M('silver', 'metal'))
def f_shield():
    sph((0, 0, 0), 1.0, M('blue'), (1.0, .26, 1.18)); tor((0, -.05, 0), .8, .06, M('white', 'ceramic'), (PI / 2, 0, 0), ) if False else None
    sph((0, -.04, 0), .86, M('sky', 'tint'), (1.0, .2, 1.05)); tube([(-.38, -.3, .0), (-.1, -.3, -.3), (.42, -.3, .38)], .12, M('white', 'ceramic'), smooth=False); sph((.9, -.2, .8), .13, M('coral'))
def f_tree():
    cyl((0, 0, -.5), .16, 1.2, M('coral', 'ceramic'))
    for p, r, c in [((0, 0, .6), .75, 'green'), ((.5, 0, .3), .5, 'teal'), ((-.55, 0, .3), .5, 'green'), ((0, .2, 1.1), .45, 'teal')]: sph(p, r, M(c))
    sph((.2, -.5, .7), .11, M('coral')); sph((-.4, -.45, .5), .1, M('pink'))
def f_control():
    cube((-1.2, 0, 0), (.8, .5, .6), M('blue'), bevel=.08); cube((.5, 0, 0), (.8, .5, .6), M('violet'), bevel=.08)
    tube([(-.8, 0, 0), (.1, 0, 0)], .05, M('coral')); cone((.05, 0, 0), .15, 0, .3, M('coral'), (0, PI / 2, 0)); tube([(.9, 0, 0), (1.5, 0, 0), (1.5, 0, -.9), (-1.6, 0, -.9), (-1.6, 0, -.3)], .045, M('teal'), smooth=False); sph((-1.6, 0, .7), .3, M('white', 'ceramic'))
def f_calc():
    cube((0, 0, 0), (1.5, .3, 2.1), M('blue'), bevel=.12); cube((0, -.17, .65), (1.2, .06, .5), M('white', 'glass'), bevel=.03)
    for i in range(3):
        for j in range(3): cube((-.4 + j * .4, -.17, .0 - i * .4), (.28, .08, .28), M(['coral', 'white', 'teal'][(i + j) % 3], 'ceramic'), bevel=.04)
def f_people():
    for x, c, sc in [(-1.1, 'blue', .75), (0, 'coral', 1.0), (1.1, 'teal', .75)]:
        cone((x, 0, -.35 * sc + .35), .6 * sc, .32 * sc, 1.1 * sc, M(c)); sph((x, 0, .75 * sc + .45), .38 * sc, M('white', 'ceramic'))
def f_map():
    for i, c in enumerate(['sky', 'teal', 'sky']): cube((-1.0 + i * 1.0, 0, 0), (.98, 1.9, .1), M(c, 'ceramic'), (0, 0, 0), .02)
    tube([(-1.2, -.6, .1), (-.4, .2, .1), (.4, -.4, .1), (1.1, .5, .1)], .04, M('coral'))
    sph((1.1, .5, .9), .3, M('coral')); cone((1.1, .5, .35), .22, 0, .6, M('coral'), (PI, 0, 0)); sph((1.1, .5, .95), .1, M('white', 'ceramic'))
def f_dice():
    cube((-.3, 0, .1), (1.4, 1.4, 1.4), M('white', 'ceramic'), (0, 0, 0), .16)
    for x, z in [(-.3, .1), (-.75, -.35), (.15, .55), (-.75, .55), (.15, -.35)]: sph((x, -.71, z), .12, M('coral'), (1, .4, 1))
    for x, y in [(-.6, -.35), (-.3, 0), (0, .35)]: sph((x, y, .81), .12, M('blue'), (1, 1, .4))
    for y, z in [(-.3, -.3), (.3, .5)]: sph((.41, y, z), .12, M('teal'), (.4, 1, 1))
    cube((1.3, -.2, -.35), (.8, .8, .8), M('blue'), (0, 0, .4), .12); sph((1.38, -.58, -.35), .1, M('white', 'ceramic'), (1, .5, 1))
def f_chess():
    cyl((0, 0, -.9), .8, .2, M('blue'), bevel=.04); cone((0, 0, -.2), .6, .22, 1.2, M('blue')); cyl((0, 0, .45), .4, .1, M('blue'), bevel=.03); sph((0, 0, .9), .42, M('blue')); sph((.8, .5, .5), .25, M('coral'))
def f_puzzle():
    cube((-.75, 0, 0), (1.3, .4, 1.3), M('blue'), (0, 0, 0), .08); cyl((-.0, 0, 0), .24, .4, M('blue'), (PI / 2, 0, 0)); cyl((-.75, 0, .72), .24, .4, M('blue'), (PI / 2, 0, 0))
    cube((.62, 0, -.2), (1.3, .4, 1.3), M('coral'), (0, 0, 0), .08); cyl((.62, 0, .52), .24, .4, M('coral'), (PI / 2, 0, 0)); cyl((1.27, 0, -.2), .24, .4, M('coral'), (PI / 2, 0, 0)); sph((1.5, -.6, 1.0), .2, M('teal'))
def f_cards():
    for rz, c, x in [(.55, 'coral', .45), (0, 'blue', 0), (-.55, 'violet', -.45)]:
        cube((x, 0, .2), (1.0, .07, 1.45), M('white', 'ceramic'), (-.25, 0, rz), .06)
        cube((x + .05 * rz, -.06, .2), (.36, .03, .36), M(c), (-.25, 0, rz + .785), .03)
def f_pad():
    cube((0, 0, 0), (2.4, 1.3, .55), M('blue'), bevel=.25); sph((-.95, 0, -.1), .6, M('violet'), (1, 1.1, .7)); sph((.95, 0, -.1), .6, M('violet'), (1, 1.1, .7))
    cube((-.8, -.2, .3), (.5, .15, .14), M('white', 'ceramic'), bevel=.03); cube((-.8, -.2, .3), (.15, .5, .14), M('white', 'ceramic'), bevel=.03)
    for p, c in [((.7, -.2, .3), 'coral'), ((1.0, -.2, .25), 'teal'), ((.85, -.4, .3), 'green')]: cyl(p, .1, .1, M(c))
def f_tiles():
    for i, (c, ch) in enumerate([('blue', 'A'), ('coral', 'B'), ('teal', 'C'), ('violet', 'D')]):
        x, y = (i % 2) * 1.05 - .55, (i // 2) * 1.05 - .5; cube((x, 0, -y), (.95, .3, .95), M(c), bevel=.1); txt(ch, (x, -.2, -y), .8, M('white', 'ceramic'), (PI / 2, 0, 0), .05)
def f_ball():
    sph((0, 0, 0), 1.0, M('white', 'ceramic'))
    for i in range(3): tor((0, 0, 0), 1.0, .03, M('blue'), (PI / 2, 0, i * PI / 3))
    sph((1.3, 0, 1.0), .18, M('coral'))
FAMS = {k[2:]: v for k, v in list(globals().items()) if k.startswith('f_')}
# ---- scene ----
def setup(wide):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = 36 if wide else 48; c.use_denoising = True; c.max_bounces = 8; c.transmission_bounces = 6; c.glossy_bounces = 6; c.sample_clamp_indirect = 8
    s.render.threads_mode = 'FIXED'; s.render.threads = 2; s.render.film_transparent = True; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    s.render.resolution_x, s.render.resolution_y = (1100, 688) if wide else (448, 448); s.render.resolution_percentage = 100
    s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.82, .88, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .22; s.world = w
    def area(loc, size, e, col, tgt=(0, 0, .3)):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = loc
        d = Vector(tgt) - Vector(loc); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    area((-4, -5, 6), 5, 520, (1, .98, .95)); area((5, 3, 3), 4, 320, (.5, .85, 1)); area((-5, 3, 1), 4, 200, (1, .55, .85)); area((0, -6, 1.5), 6, 160, (1, 1, 1)); area((0, 0, 7), 6, 220, (.9, .95, 1))
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, -1.25)); g = bpy.context.object
    try: g.is_shadow_catcher = True
    except Exception: pass
    return g
def bbox_all(skip):
    pts = []
    for o in bpy.context.scene.objects:
        if o in skip or o.type not in ('MESH', 'CURVE', 'FONT'): continue
        for c in o.bound_box: pts.append(o.matrix_world @ Vector(c))
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))); mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return (mn + mx) / 2, (mx - mn).length / 2
def render(fam, wide):
    clear(); _m.clear(); ground = setup(wide)
    FAMS[fam]()
    ctr, rad = bbox_all({ground})
    ground.location.z = ctr.z - rad * .62 if False else ground.location.z
    if wide:
        rnd = random.Random(sum(map(ord, fam)))
        for i, (c, k) in enumerate([('coral', 'gloss'), ('sky', 'glass'), ('violet', 'gloss'), ('teal', 'ceramic')]):
            a = rnd.random() * 6.28; d = rad * (1.3 + rnd.random() * .5)
            p = (ctr.x + d * math.cos(a) * 1.5, ctr.y + d * math.sin(a) * .4 + .2, ctr.z + (rnd.random() - .3) * rad * 1.1)
            if i % 2: sph(p, rad * .13, mat(c, k))
            else: cube(p, (rad * .2,) * 3, mat(c, k), (rnd.random(), rnd.random(), rnd.random()), .1)
    TILT = {'dna': .55, 'wave': -.3, 'rocket': -.5, 'bridge': .0, 'pendulum': .0, 'thermo': .5, 'music': .0, 'tree': .0, 'matrix': .0}
    objs = [o for o in bpy.context.scene.objects if o.type in ('MESH', 'CURVE', 'FONT') and o != ground]
    if fam in TILT and TILT[fam]:
        em = bpy.data.objects.new('pv', None); bpy.context.collection.objects.link(em); em.location = ctr
        for o in objs: o.parent = em; o.matrix_parent_inverse = em.matrix_world.inverted()
        em.rotation_euler = (0, TILT[fam], 0); bpy.context.view_layer.update()
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); bpy.context.scene.camera = co
    d = Vector((.55, -1.0, .62)).normalized(); co.location = ctr + d * 20; co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); bpy.context.view_layer.update()
    inv = co.matrix_world.inverted(); xs = []; ys = []
    for o in objs:
        for c in o.bound_box:
            q = inv @ (o.matrix_world @ Vector(c)); xs.append(q.x); ys.append(q.y)
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2; w, h = max(xs) - min(xs), max(ys) - min(ys)
    asp = 1100 / 688 if wide else 1.0
    cam.ortho_scale = max(w, h * asp) * (1.14 if not wide else 1.10); cam.shift_x = cx / cam.ortho_scale; cam.shift_y = cy / cam.ortho_scale
    lo = min((o.matrix_world @ Vector(c)).z for o in objs for c in o.bound_box)
    ground.location.z = lo - .02
    p = os.path.join(OUT, f'{fam}-{"hero" if wide else "icon"}.png'); bpy.context.scene.render.filepath = p; bpy.ops.render.render(write_still=True); print('RENDERED', p, flush=True)
for fam in (ONLY or sorted(FAMS)):
    for wide in (False, True):
        p = os.path.join(OUT, f'{fam}-{"hero" if wide else "icon"}.png')
        if os.path.exists(p): continue
        try: render(fam, wide)
        except Exception as e: print('FAIL', fam, wide, repr(e), flush=True)
