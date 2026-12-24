# WOOD ELF REALMS as TOKENS — PREVIEW ONLY (not in the game).
# The High Elves' elf in forest greens and autumn browns, hooded cloaks; spirits of the wood (dryads, tree kin, treemen).
#
#   python3 tools/art/tow_redraw_we.py svg | svgbig ; tools/art/token-svg/shot.sh <dir> <h> ; preview | preview2
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, legs, torso, haft, sword, spear, INK, GOLD, BRASS, RED, METAL,
                           WOOD, LEATH, FUR, BONE, IRON)
from tow_token_lib import Sheet
from tow_humans import BLACKC, STEEL, limb3
import tow_redraw_emp as EMP
from tow_redraw_emp import figure, big_preview
from tow_redraw_he import Elf, ELFSKIN
from tow_woc_big import Big, embed, fresh, horse, MANE, wings, dragon as woc_dragon

PX = 10
FOREST = pal('#3a6a3a', '#1a3a1a', '#72a872')
AUTUMN = pal('#a85a2a', '#5a2a0a', '#d88a5a')
MOSS = pal('#6a7a3a', '#363e1a', '#9aaa6a')
BARK = pal('#6a4e36', '#36261a', '#9a7e62')
LEAF = pal('#5a9a3a', '#2a5a1a', '#9ad06a')
TAN = pal('#c8a878', '#86683e', '#ecd2a8')


def we(main=FOREST, second=AUTUMN, plate=None, hat='hood', hair='blond', cloak=FOREST, plume=None):
    B = Elf(main, second, plate=plate, hat=hat, hair=hair, plume=plume or AUTUMN, cloak=cloak)
    B.shield_face, B.shield_rim = second, BARK
    B.flag = (second, None)
    return B


SHEET = Sheet(os.path.join(HERE, 'token-we'))
SHEET2 = Sheet(os.path.join(HERE, 'token-we-big'))
GG = [we(), we(hat='diadem', hair='red'), we(MOSS, AUTUMN, hair='black'), we(hat='diadem', hair='brown')]
ETER = [we(FOREST, GOLD, plate=STEEL, hat='tall', cloak=None, plume=AUTUMN), we(FOREST, GOLD, plate=STEEL, hat='tall', hair='red', cloak=None)]
SCOUT = [we(MOSS, BARK, cloak=MOSS), we(MOSS, BARK, cloak=MOSS, hair='black')]
WARD = [we(AUTUMN, GOLD, hat='diadem', hair='red', cloak=None), we(pal('#3a6aa8', '#1a3462', '#7aa2de'), GOLD, hat='diadem', hair='blond', cloak=None),
        we(FOREST, GOLD, hat='diadem', hair='black', cloak=None)]
RANG = [we(BARK, MOSS, plate=STEEL, hat='tall', cloak=None), we(BARK, MOSS, plate=STEEL, hat='tall', hair='red', cloak=None)]


def fam(base, looks, kits):
    for weapon, sh, suf in kits:
        k = base + suf
        SHEET.add(k, figure(looks[0], weapon, sh), (25, 25))
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', figure(L, weapon, sh), (25, 25))


fam('tow-we-glade-guard', GG, [('longbow', 0, '')])
fam('tow-we-eternal-guard', ETER, [('spear', 1, ''), ('spear', 0, '-spear')])
fam('tow-we-scout', SCOUT, [('longbow', 0, '')])
fam('tow-we-waywatcher', SCOUT, [('longbow', 0, '')])
fam('tow-we-wardancer', WARD, [('knives', 0, ''), ('spear', 0, '-spear')])
fam('tow-we-wildwood-ranger', RANG, [('great', 0, '')])
for base, looks, w in (('tow-we-glade-guard', GG, 'longbow'), ('tow-we-eternal-guard', ETER, 'spear'), ('tow-we-wildwood-ranger', RANG, 'great')):
    for role in ('champion', 'standard', 'musician'):
        SHEET.add(f'{base}-{role}', figure(looks[0], 'sword' if role == 'champion' else w, False, role), (25, 25))
LORD = we(FOREST, GOLD, plate=STEEL, hat='tall', cloak=AUTUMN, plume=AUTUMN)
for weapon, sh, suf in (('sword', 0, ''), ('longbow', 0, '-ranged'), ('spear', 1, '-spear-shield'), ('great', 0, '-great'), ('paired', 0, '-paired')):
    SHEET.add('tow-we-lord' + suf, figure(LORD, weapon, sh), (25, 25))
SHEET.add('tow-we-spellsinger', figure(we(FOREST, GOLD, hat='diadem', hair='red', cloak=AUTUMN), 'staff'), (25, 25))


def dryad(i=0):
    """A dryad: a lithe tree spirit, bark limbs ending in branching claws, a leafy crown."""
    def draw():
        a = Art(); a.shadow()
        P = [pal('#8a7a5a', '#4a3e2a', '#bcac8a'), pal('#6a7a5a', '#36402a', '#9aaa8a'), pal('#9a6a4a', '#52341e', '#c89a78')][i % 3]
        legs(a, (182, 270), (218, 270), P, P, hipL=(188, 236), hipR=(212, 236), w=20)
        torso(a, 200, 212, 44, 50, P)
        for S_, E, H, d in (((160, 196), (110, 230), (96, 284), (-0.2, 1)), ((240, 196), (290, 230), (304, 284), (0.2, 1))):
            a.tube([S_, E, H], 16, P['b'], P['d'], P['l'], smoothc=True)
            u = unit(d)
            for kk in (-1, 0, 1):
                a.tube([H, add(add(H, u, 34), perp(u), kk * 18)], 7, P['b'], P['d'])
        a.blob(ell(200, 186, 26, 28), P['b'], P['d'], P['l'])
        for t in range(7):   # the leafy crown, back
            ang = math.radians(190 + t * 26)
            a.blob(ell(200 + math.cos(ang) * 36, 180 + math.sin(ang) * 40, 16, 10, 8, math.degrees(ang)), [LEAF, AUTUMN][(t + i) % 2]['b'], [LEAF, AUTUMN][(t + i) % 2]['d'], None, ink=3)
        for s in (-1, 1):
            a.dot(200 + s * 9, 196, 4, '#a8ff6a')
        return a
    return draw


def sister():
    B = we(pal('#5a3a6a', '#2a1a34', '#8a6a9a'), LEAF, hat='diadem', hair='black', cloak=None)
    return figure(B, 'pistols', False)


for i in range(3):
    SHEET.add('tow-we-dryad' + (f'#v{i}' if i else ''), dryad(i), (25, 25))


# ---------------------------------------------------------------- big (10 px per mm)
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def on_it(a, B, weapon, shield, role, cx, cy, k=1.0):
    B.nolegs = True
    f = figure(B, weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


def rider(kind='glade', role=None, look=0):
    def draw():
        a = Big(480, 960)
        a.shadow(240, 500, 108, 300)
        h = fresh(400, 800, a)
        if kind == 'wild':
            horse(h, pal('#6a5a4a', '#36281c', '#9a8a78'), MANE, eye='#a8ff6a')
            for s in (-1, 1):   # antlers on the steed
                h.tube([(200 + s * 14, 600), (200 + s * 50, 560), (200 + s * 70, 500)], 7, BARK['b'], BARK['d'])
        elif kind == 'thorn':   # an elk-like steed
            horse(h, TAN, MANE)
            for s in (-1, 1):
                h.tube([(200 + s * 14, 600), (200 + s * 60, 570), (200 + s * 90, 520), (200 + s * 70, 480)], 8, BARK['b'], BARK['d'], smoothc=True)
        else:
            horse(h, [pal('#e8e4da', '#a8a29a', '#ffffff'), pal('#8a6a4a', '#4a3420', '#b8986e')][look % 2], MANE)
        embed(a, h, 240, 90, 200, 60, 1.2)
        if kind == 'wild':
            B = we(AUTUMN, LEAF, hat='diadem', hair='red', cloak=None)
            on_it(a, B, 'spear', True, role, 240, 470, 1.0)
        elif kind == 'thorn':
            on_it(a, we(pal('#5a3a6a', '#2a1a34', '#8a6a9a'), LEAF, hat='diadem', hair='black', cloak=None), 'pistols', False, role, 240, 470, 1.0)
        else:
            on_it(a, GG[look % 3], 'longbow' if role is None else 'spear', False, role, 240, 470, 1.0)
        return a
    return draw


def warhawk():
    a = Big(800, 800)
    cx = 400
    a.shadow(cx, 420, 300, 200)
    H = pal('#8a6a42', '#4a3420', '#c09a6a')
    for s in (-1, 1):
        a.blob([(cx + s * 40, 360), (cx + s * 200, 250), (cx + s * 380, 300, 1), (cx + s * 300, 380), (cx + s * 340, 460, 1), (cx + s * 160, 460), (cx + s * 50, 470)], H['b'], H['d'], H['l'])
        for i in range(5):
            a.line([(cx + s * (90 + i * 50), 300 + i * 8), (cx + s * (110 + i * 50), 440)], 4, H['d'])
    a.blob(ell(cx, 420, 60, 120, 14), H['b'], H['d'], H['l'])
    from tow_emp_big import eagle_head
    eagle_head(a, (cx, 560), 0.8, pal('#e8e2d0', '#a8a08a', '#ffffff'))
    on_it(a, GG[1], 'spear', False, None, cx, 400, 0.9)
    return a


def tree(kind='kin'):
    """Tree Kin (50 x 50) / the Treeman (60 x 100): a walking tree, root-feet, branch arms, a canopy behind."""
    def draw():
        if kind == 'kin':
            a = Big(800, 800); cx, cy, k = 400, 420, 1.0
        else:
            a = Big(780, 1300); cx, cy, k = 390, 680, 1.6
        a.shadow(cx, cy, 260 * k, 220 * k)
        for t in range(9):   # the canopy, behind (up)
            ang = math.radians(190 + t * 20)
            a.blob(ell(cx + math.cos(ang) * 170 * k, cy - 40 * k + math.sin(ang) * 170 * k, 70 * k, 60 * k), [LEAF, AUTUMN, MOSS][t % 3]['b'], [LEAF, AUTUMN, MOSS][t % 3]['d'], [LEAF, AUTUMN, MOSS][t % 3]['l'])
        for s in (-1, 1):   # root feet
            a.tube([(cx + s * 40 * k, cy + 60 * k), (cx + s * 90 * k, cy + 140 * k), (cx + s * 70 * k, cy + 200 * k)], 34 * k, BARK['b'], BARK['d'], BARK['l'], smoothc=True)
        a.blob(ell(cx, cy, 130 * k, 120 * k, 16), BARK['b'], BARK['d'], BARK['l'])
        for t in range(-2, 3):
            a.line([(cx + t * 30 * k, cy - 100 * k), (cx + t * 34 * k, cy + 100 * k)], 6 * k, BARK['d'])
        for s in (-1, 1):   # branch arms forward, twig claws
            a.tube([(cx + s * 110 * k, cy - 20 * k), (cx + s * 200 * k, cy + 80 * k), (cx + s * 170 * k, cy + 190 * k)], 40 * k, BARK['b'], BARK['d'], BARK['l'], smoothc=True)
            for kk in (-1, 0, 1):
                a.tube([(cx + s * 170 * k, cy + 190 * k), (cx + s * (170 + kk * 30) * k, cy + 250 * k)], 12 * k, BARK['b'], BARK['d'])
        a.blob(ell(cx, cy + 80 * k, 60 * k, 50 * k), BARK['l'], BARK['b'], None, ink=4)   # the face in the bark
        for s in (-1, 1):
            a.dot(cx + s * 22 * k, cy + 70 * k, 8 * k, '#a8ff6a', ink=2)
        return a
    return draw


BEAR = pal('#6a4a32', '#34221a', '#9a7656')


def bear(a, cx, cy, k=1.0, coat=BEAR):
    """A great bear from above, head DOWN (the old one looked like a lion — it was the lion drawing
    recoloured). A bear: one heavy rounded mass, a hump over the shoulders, no waist, no mane, short thick legs with
    broad paws and pale claws, a stub of a tail, small round ears, a short muzzle with a dark nose."""
    x = lambda v: cx + v * k
    y = lambda v: cy + v * k
    a.blob(ell(x(0), y(-176), 14 * k, 12 * k, 10), coat['d'], '#1a120c', None, ink=3)   # the stub tail
    for hip, paw in (((-70, -110), (-118, -150)), ((70, -110), (118, -70)), ((-74, 70), (-120, 140)), ((74, 70), (120, 60))):
        limb(a, (x(hip[0]), y(hip[1])), (x(paw[0]), y(paw[1])), 66 * k, 52 * k, coat)
        px, py = x(paw[0]), y(paw[1])
        a.blob(ell(px, py, 30 * k, 26 * k, 12), coat['b'], coat['d'], coat['l'], ink=4)
        for t in (-14, -5, 5, 14):   # long pale claws
            a.blob([(px + (t - 3) * k, py + 18 * k), (px + t * k, py + 36 * k, 1), (px + (t + 3) * k, py + 18 * k)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
    # the body: one barrel from rump to shoulders, broadest at the shoulder hump
    a.blob([(x(-80), y(-150)), (x(0), y(-178)), (x(80), y(-150)), (x(96), y(-40)), (x(104), y(70)), (x(70), y(130)), (x(0), y(146)), (x(-70), y(130)),
            (x(-104), y(70)), (x(-96), y(-40))], coat['b'], coat['d'], coat['l'])
    a.blob(ell(x(0), y(50), 70 * k, 60 * k, 14), coat['l'], coat['b'], None, ink=0)   # the shoulder hump catching the light
    for i in range(9):   # shaggy fur tufts along the back
        yy = -140 + i * 30
        a.line([(x(-8), y(yy)), (x(0), y(yy + 14)), (x(8), y(yy))], 3 * k, coat['d'])
    # the head: broad skull, small round ears, a short pale muzzle, dark nose
    a.blob(ell(x(0), y(170), 62 * k, 58 * k, 14), coat['b'], coat['d'], coat['l'])
    for s in (-1, 1):
        a.blob(ell(x(s * 50), y(134), 20 * k, 18 * k, 10), coat['b'], coat['d'], None, ink=4)
        a.dot(x(s * 50), y(134), 8 * k, coat['d'])
        a.dot(x(s * 24), y(186), 6 * k, '#120a06')
    a.blob(ell(x(0), y(218), 30 * k, 28 * k, 12), pal('#a88a6a', '#6a5038', '#c8ae8e')['b'], '#6a5038', '#c8ae8e', ink=4)
    a.blob(ell(x(0), y(236), 15 * k, 11 * k, 10), '#1a120c', '#000', None, ink=3)


def beast(kind='cat'):
    def draw():
        a = Big(640, 640)
        import tow_redraw_he as HE
        a.shadow(320, 330, 200, 240)
        if kind == 'cat':
            HE.lion(a, 320, 330, 0.8, pal('#c8a060', '#866030', '#ecca90'), pal('#c8a060', '#866030', '#ecca90'))
        elif kind == 'bear':
            bear(a, 320, 330, 0.95)
        elif kind == 'boar':
            import tow_og_big as G
            G.boar(a, 320, 30, 1.0, pal('#5a4a30', '#2e2416', '#8a7a5a'))
        else:
            import tow_og_big as G
            G.wolf(a, 320, 30, 1.0, pal('#4a4a50', '#22222a', '#7a7a84'))
        return a
    return draw


def forest_dragon(rider=True):
    def draw():
        a = woc_dragon(1, pal('#3a6a3a', '#1a3a1a', '#72a872'), AUTUMN, wingp=pal('#5a8a3a', '#2a4a1a', '#8aba6a'))()
        if rider:
            on_it(a, LORD, 'spear', True, 'champion', 325, 520, 1.05)
        return a
    return draw


BIG = {}
for role in (None, 'champion', 'standard', 'musician'):
    sfx = f'-{role}' if role else ''
    BIG['tow-we-gladerider' + sfx] = (rider('glade', role), (30, 60), 1.6)
    BIG['tow-we-wildrider' + sfx] = (rider('wild', role), (30, 60), 1.6)
BIG.update({'tow-we-sister-of-the-thorn': (rider('thorn'), (30, 60), 1.6), 'tow-we-warhawk': (lambda: warhawk(), (50, 50), 1.6),
            'tow-we-treekin': (tree('kin'), (50, 50), 1.6), 'tow-we-treeman': (tree('man'), (60, 100), 1.3),
            'tow-we-forest-cat': (beast('cat'), (40, 40), 1.6), 'tow-we-bear': (beast('bear'), (40, 40), 1.6),
            'tow-we-hound': (beast('hound'), (40, 40), 1.6), 'tow-we-sylvan-boar': (beast('boar'), (40, 40), 1.6),
            'tow-we-forest-dragon': (forest_dragon(), (60, 100), 1.3)})
BIGV = {'tow-we-gladerider': [rider('glade', None, 1)]}
for k, (fn, base, ov) in BIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))
    for j, vf in enumerate(BIGV.get(k, []), 1):
        SHEET2.add(f'{k}#v{j}', vf, base, ov, canvas(base, ov))


def preview():
    EMP.SHEET, keep = SHEET, EMP.SHEET
    CMD = lambda p: [f'tow-we-{p}-champion', f'tow-we-{p}-standard', f'tow-we-{p}-musician']
    EMP.REGIMENTS, keep_r = [(CMD('glade-guard'), 'tow-we-glade-guard'), (CMD('eternal-guard'), 'tow-we-eternal-guard'), (CMD('wildwood-ranger'), 'tow-we-wildwood-ranger'),
                             ([], 'tow-we-dryad')], EMP.REGIMENTS
    EMP.preview('Wood Elf Realms tokens, round 1 (on foot) — PREVIEW, not in the game', 'tow-redraw-we-kits.png',
                [('GLADE GUARD, SCOUTS, WAYWATCHERS', lambda k: any(x in k for x in ('glade-guard', 'scout', 'waywatcher'))),
                 ('ETERNAL GUARD, WILDWOOD RANGERS, WARDANCERS', lambda k: any(x in k for x in ('eternal', 'wildwood', 'wardancer'))), ('DRYADS', lambda k: 'dryad' in k),
                 ('GLADE LORD (5 kits), SPELLSINGER', lambda k: True)])
    EMP.SHEET, EMP.REGIMENTS = keep, keep_r


# --- NEW ART (no-picture units): Spite Swarms, Alters, Meadow Chariot, Tree/Spite Revenants, Great Stag Knights, Gossamid Archers, Spiterider Revenants, Zoat ---
GHOST = pal('#a8d0e0', '#4e7a8e', '#e4f8ff')
GHOST2 = pal('#c8b8e8', '#6a5a92', '#f0e8ff')
WING = pal('#d8f0e8', '#7aa89a', '#ffffff')


def spite_swarm():
    a = Big(640, 640)
    a.shadow(320, 330, 230, 210)
    for i in range(13):
        ang = math.radians(i * 28)
        cx, cy = 320 + math.cos(ang) * (60 + (i % 3) * 50), 330 + math.sin(ang) * (55 + (i % 3) * 42)
        for s in (-1, 1):
            a.blob(ell(cx + s * 22, cy - 6, 24, 12, 10, s * 25), WING['b'], WING['d'], WING['l'], ink=3)
        a.blob(ell(cx, cy, 9, 22, 10), [GHOST, GHOST2, LEAF][i % 3]['b'], [GHOST, GHOST2, LEAF][i % 3]['d'], None, ink=3)
        a.dot(cx, cy + 14, 3, '#ffe066')
    return a


def ghostly(i=0, weapon='sword', hat='tall', winged=False, role=None):
    P = [GHOST, GHOST2][i % 2]
    B = we(P, LEAF, plate=None, hat=hat, hair='grey', cloak=P)
    base = figure(B, weapon, False, role)

    def draw():
        a = Art()
        if winged:
            for s in (-1, 1):
                a.blob(ell(200 + s * 70, 200, 56, 26, 12, s * 30), WING['b'], WING['d'], WING['l'], ink=3)
        f = base()
        a.el.extend(f.el)
        return a
    return draw


def alter():
    return figure(we(pal('#c0d890', '#6a8a3a', '#e8f4c0'), AUTUMN, hat='none', hair='red', cloak=None), 'knives', False)


def meadow():
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 220, 520)
    a.tube([(cx, 470), (cx, 1000)], 18, WOOD['b'], WOOD['d'], WOOD['l'])

    def crew():
        on_it(a, GG[0], 'longbow', False, None, cx - 64, 320, 0.95)
        on_it(a, GG[1], 'spear', False, None, cx + 68, 300, 0.95)
    OGB.car(a, cx, 170, 480, crew)
    for x in (cx - 90, cx + 90):
        h = fresh(400, 800, a)
        horse(h, TAN, MANE)
        for s in (-1, 1):
            h.tube([(200 + s * 14, 600), (200 + s * 60, 570), (200 + s * 90, 520)], 8, BARK['b'], BARK['d'], smoothc=True)
        embed(a, h, x, 560, 200, 60, 0.82)
    return a


def stag_knights():
    a = Big(800, 800)
    a.shadow(400, 410, 260, 340)
    h = fresh(400, 800, a)
    horse(h, pal('#8a5a3a', '#4a2a16', '#bc8a62'), MANE, eye='#a8ff6a')
    for s in (-1, 1):   # great branching antlers
        h.tube([(200 + s * 14, 600), (200 + s * 70, 570), (200 + s * 110, 500), (200 + s * 100, 440)], 10, BARK['b'], BARK['d'], smoothc=True)
        for t in (0.3, 0.6):
            h.tube([(200 + s * (14 + 96 * t), 590 - 90 * t), (200 + s * (60 + 96 * t), 560 - 100 * t)], 6, BARK['b'], BARK['d'])
    embed(a, h, 400, 70, 200, 60, 1.0)
    on_it(a, we(AUTUMN, LEAF, hat='diadem', hair='red', cloak=None), 'spear', True, None, 400, 360, 1.0)
    return a


def spiterider():
    a = Big(800, 800)
    cx = 400
    a.shadow(cx, 410, 300, 260)
    for s in (-1, 1):   # four gauzy wings
        a.blob(ell(cx + s * 170, 300, 180, 60, 14, s * 15), WING['b'], WING['d'], WING['l'])
        a.blob(ell(cx + s * 150, 440, 150, 50, 14, -s * 12), WING['b'], WING['d'], WING['l'])
    a.blob(ell(cx, 400, 60, 190, 14), pal('#3a8a6a', '#1a4a38', '#7ac4a4')['b'], '#1a4a38', '#7ac4a4')
    a.blob(ell(cx, 610, 56, 50, 12), pal('#3a8a6a', '#1a4a38', '#7ac4a4')['b'], '#1a4a38', '#7ac4a4')
    for s in (-1, 1):
        a.dot(cx + s * 34, 616, 16, '#ff8a2a', ink=3)
    on_it(a, we(GHOST, LEAF, plate=None, hat='diadem', hair='grey', cloak=GHOST), 'spear', False, None, cx, 400, 1.0)
    return a


def zoat():
    a = Big(650, 975)
    cx = 325
    a.shadow(cx, 490, 240, 400)
    import tow_redraw_he as HE
    HE.lion(a, cx, 560, 1.15, pal('#b8844a', '#6a4a22', '#e0b27a'), pal('#7a5a32', '#3a2a14', '#a88456'))
    on_it(a, we(BARK, MOSS, plate=None, hat='none', hair='black', cloak=None), 'greataxe', False, None, cx, 440, 1.25)
    return a


for i_ in range(2):
    SHEET.add('tow-we-tree-revenant' + (f'#v{i_}' if i_ else ''), ghostly(i_, 'sword', 'tall'), (25, 25))
    SHEET.add('tow-we-spite-revenant' + (f'#v{i_}' if i_ else ''), ghostly(i_ + 1, 'spear', 'diadem', True), (25, 25))
    SHEET.add('tow-we-gossamid' + (f'#v{i_}' if i_ else ''), ghostly(i_, 'longbow', 'hood', True), (25, 25))
SHEET.add('tow-we-alter', alter(), (25, 25))
SHEET.add('tow-we-alter#v1', figure(we(pal('#d8a870', '#8a5a2a', '#f4d4a8'), AUTUMN, hat='none', hair='black', cloak=None), 'knives', False), (25, 25))
import tow_og_big as OGB  # noqa: E402
for k_, fn_, base_, ov_ in (('tow-we-spite-swarm', lambda: spite_swarm(), (40, 40), 1.6), ('tow-we-meadow-chariot', lambda: meadow(), (50, 100), 1.3),
                            ('tow-we-great-stag-knight', lambda: stag_knights(), (50, 50), 1.6), ('tow-we-spiterider', lambda: spiterider(), (50, 50), 1.6),
                            ('tow-we-zoat', lambda: zoat(), (50, 75), 1.3)):
    SHEET2.add(k_, fn_, base_, ov_, canvas(base_, ov_))


# ---------------------------------------------------------------- into the game:
# python3 tools/art/tow_redraw.py write we
import tow_token_lib as _TL  # noqa: E402
ALIAS = {'tow-we-lord': 'tow-we-gladelord', 'tow-we-spellsinger': 'tow-we-mage', 'tow-we-wildwood-ranger': 'tow-we-ranger', 'tow-we-wildwood-ranger-champion': 'tow-we-ranger-champion',
         'tow-we-wildwood-ranger-standard': 'tow-we-ranger-standard', 'tow-we-wildwood-ranger-musician': 'tow-we-ranger-musician', 'tow-we-sister-of-the-thorn': 'tow-we-sister'}   # drawn key -> the manifest picture it replaces, where the names differ
globals().update(_TL.wire_army('we', [S_ for S_ in (globals().get('SHEET'), globals().get('SHEET2')) if S_], ALIAS))



if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'svg':
        SHEET.write_svg()
    elif cmd == 'svgbig':
        SHEET2.write_svg()
    elif cmd == 'preview':
        preview()
    elif cmd == 'preview2':
        big_preview(SHEET2, 'Wood Elf Realms round 2 — Glade Riders, Wild Riders, Sisters of the Thorn, Warhawk, Tree Kin, Treeman, beasts, Forest Dragon (PREVIEW)', 'tow-redraw-we-big.png')
