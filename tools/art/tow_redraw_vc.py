# VAMPIRE COUNTS as TOKENS — PREVIEW ONLY (not in the game).
# Skeletons (the Desert Dead' Skel in rusted iron and black-red), zombies, ghouls, vampires in black and crimson, ghosts.
#
#   python3 tools/art/tow_redraw_vc.py svg | svgbig ; tools/art/token-svg/shot.sh <dir> <h> ; preview | preview2
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, legs, torso, haft, sword, spear, chain, INK, GOLD, BRASS, RED,
                           METAL, WOOD, LEATH, FUR, BONE, IRON, RUST)
from tow_token_svg4 import belt, skull
from tow_token_lib import Sheet
from tow_humans import Human, BLACKC, STEEL, limb3
import tow_redraw_emp as EMP
from tow_redraw_emp import figure, big_preview
from tow_redraw_tk import Skel, BONEP, skel_horse
from tow_woc_big import Big, embed, fresh, horse, MANE, wings, dragon as woc_dragon

PX = 10
CRIM = pal('#8a1a2a', '#4a0a12', '#c04a5a')
PALE = pal('#e0dcd8', '#a09a96', '#ffffff')
ZOMB = [pal('#8a9a7a', '#4a5a3e', '#bccaa8'), pal('#9a8a7a', '#5a4a3e', '#c8b8a8'), pal('#7a8a8a', '#3e4e4e', '#aabcbc')]
GHOUL = pal('#9aa098', '#5a605a', '#ccd2ca')
GHOST = pal('#8adcc8', '#3a8a7a', '#d8fff4')


def vskel(head='helm', plate=None, i=0):
    B = Skel(head, plate, pal('#3a3436', '#18141a', '#6a6066'), i)
    B.shield_face, B.shield_rim = [CRIM, BLACKC, pal('#5a5a5a', '#2a2a2a', '#8a8a8a')][i % 3], RUST
    B.flag = (CRIM, None)
    return B


def zombie(i=0):
    B = Human(pal('#6a5a4a', '#3a2e22', '#9a8a78'), pal('#5a5a4a', '#2a2a22', '#8a8a78'), hat=['none', 'hood', 'none'][i % 3], hair=['brown', 'grey', 'black'][i % 3],
              skin=ZOMB[i % 3])
    B.up = B.fore = B.hand = ZOMB[i % 3]
    B.flag = (CRIM, None)
    return B


def ghoul(i=0):
    B = Human(pal('#5a4a3a', '#2a2018', '#8a7a68'), GHOUL, hat='none', hair='black' if i % 2 else 'grey', skin=GHOUL, slim=0.85)
    B.up = B.fore = B.hand = GHOUL
    return B


def vampire(cloak=CRIM, weapon_plate=STEEL):
    B = Human(BLACKC, CRIM, plate=weapon_plate, hat='none', hair='black', skin=PALE, cloak=cloak)
    B.flag = (CRIM, None)
    B.shield_face, B.shield_rim = BLACKC, CRIM
    return B


SHEET = Sheet(os.path.join(HERE, 'token-vc'))
SHEET2 = Sheet(os.path.join(HERE, 'token-vc-big'))
SKW = [vskel('helm', None, 0), vskel('bare', None, 1), vskel('helm', None, 2)]
GG = [vskel('helm', IRON, 0), vskel('helm', IRON, 1)]
ZB = [zombie(i) for i in range(3)]
GH = [ghoul(i) for i in range(2)]


def fam(base, looks, kits):
    for weapon, sh, suf in kits:
        k = base + suf
        SHEET.add(k, figure(looks[0], weapon, sh), (25, 25))
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', figure(L, weapon, sh), (25, 25))


def claws(B):
    def draw():
        a = Art(); a.shadow()
        B.body(a)
        for S_, E, H, d in (((140, 196), (100, 236), (110, 282), (-0.25, 1)), ((260, 196), (300, 236), (290, 282), (0.25, 1))):
            limb3(a, B, S_, E, H)
            u = unit(d)
            for kk in (-1, 0, 1):
                a.blob([add(H, perp(u), kk * 7 - 3), (*add(add(H, u, 30), perp(u), kk * 10), 1), add(H, perp(u), kk * 7 + 3)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
            fist(a, H, B.fr, B.hand, (0, 1))
        B.top(a)
        return a
    return draw


fam('tow-vc-skeleton', SKW, [('spear', 1, '-spear-shield'), ('sword', 1, '-shield'), ('spear', 0, '-spear'), ('sword', 0, '')])
fam('tow-vc-grave-guard', GG, [('sword', 1, ''), ('great', 0, '-great'), ('great', 1, '-great-shield')])
for i, Z in enumerate(ZB):
    SHEET.add('tow-vc-zombie' + (f'#v{i}' if i else ''), claws(Z), (25, 25))
for i, G in enumerate(GH):
    SHEET.add('tow-vc-ghoul' + (f'#v{i}' if i else ''), claws(G), (25, 25))
for base, looks, w in (('tow-vc-skeleton', SKW, 'spear'), ('tow-vc-grave-guard', GG, 'sword')):
    for role in ('champion', 'standard', 'musician'):
        SHEET.add(f'{base}-{role}', figure(looks[0], 'sword' if role == 'champion' else w, role != 'standard', role), (25, 25))
VAMP = vampire()
for weapon, sh, suf in (('sword', 0, ''), ('sword', 1, '-shield'), ('great', 0, '-great'), ('paired', 0, '-paired'), ('spear', 1, '-spear-shield')):
    SHEET.add('tow-vc-vampire' + suf, figure(VAMP, weapon, sh), (25, 25))
SHEET.add('tow-vc-necromancer', figure(Human(BLACKC, CRIM, hat='hood', robe=True, skin=PALE, cloak=BLACKC), 'staff'), (25, 25))
SHEET.add('tow-vc-wight-king', figure(vskel('nemes', IRON), 'great', False), (25, 25))
SHEET.add('tow-vc-ghoul-king', claws(ghoul(0)), (25, 25))


def banshee():
    a = Art(); a.shadow(200, 220, 130, 120)
    a.blob([(130, 200), (200, 170), (270, 200), (290, 320, 1), (250, 280), (230, 340, 1), (200, 290), (170, 340, 1), (150, 280), (110, 320, 1)], GHOST['b'], GHOST['d'], GHOST['l'])
    a.tube([(200, 180), (220, 110), (190, 50)], 30, GHOST['l'], GHOST['b'], None, smoothc=True)   # hair streaming back
    a.blob(ell(200, 200, 30, 32), GHOST['l'], GHOST['b'], None, ink=4)
    a.blob(ell(200, 220, 12, 18), '#1a2a2a', '#000', None, ink=2)   # the wailing mouth
    for s in (-1, 1):
        a.dot(200 + s * 12, 196, 5, INK)
    return a


SHEET.add('tow-vc-banshee', lambda: banshee(), (25, 25))


# ---------------------------------------------------------------- big (10 px per mm)
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def on_it(a, B, weapon, shield, role, cx, cy, k=1.0):
    B.nolegs = True
    f = figure(B, weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


def knight(kind='black', role=None, look=0):
    def draw():
        a = Big(480, 960)
        a.shadow(240, 500, 108, 300)
        if kind == 'black':
            skel_horse(a, 240, 90, 1.2, pal('#3a3436', '#18141a', '#6a6066'))
            B = vskel('helm', IRON, look)
            B.hat = 'sallet'
            on_it(a, B, 'sword', True, role, 240, 470, 1.15)
            if role is None:
                a.tube([(150, 360), (128, 940)], 13, BLACKC['b'], BLACKC['d'], BLACKC['l'])
        elif kind == 'hex':   # ghostly riders on ghostly horses, scythes
            h = fresh(400, 800, a)
            horse(h, GHOST, GHOST)
            embed(a, h, 240, 90, 200, 60, 1.2)
            B = vskel('bare', None, 0)
            B.up = B.fore = B.hand = GHOST
            on_it(a, B, 'greataxe', False, role, 240, 470, 1.15)
        else:   # blood knights: barded black-red nightmares, crimson knights
            h = fresh(400, 800, a)
            horse(h, BLACKC, CRIM, cloth=CRIM, barding=pal('#5a1018', '#2a060a', '#8a3a42'), chanfron=pal('#5a1018', '#2a060a', '#8a3a42'), eye='#ff2a12')
            embed(a, h, 240, 90, 200, 60, 1.2)
            B = Human(pal('#5a1018', '#2a060a', '#8a3a42'), CRIM, plate=pal('#5a1018', '#2a060a', '#8a3a42'), hat='sallet', plume=CRIM, skin=PALE)
            B.shield_face, B.shield_rim = CRIM, BLACKC
            on_it(a, B, 'sword', True, role, 240, 470, 1.0)
            if role is None:
                a.tube([(150, 360), (128, 940)], 14, CRIM['b'], CRIM['d'], CRIM['l'])
        return a
    return draw


def wolf():
    import tow_og_big as G
    a = Big(400, 800)
    a.shadow(200, 400, 92, 250)
    G.wolf(a, 200, 110, 1.0, pal('#5a5450', '#2a2624', '#8a8480'))
    for y in range(240, 520, 40):   # bare ribs
        a.line([(170, y), (230, y)], 5, BONEP['b'])
    return a


def bats(fell=True):
    def draw():
        a = Big(640, 640)
        a.shadow(320, 330, 240, 160)
        Bt = pal('#3a2e34', '#1a1216', '#6a5a62')
        n = [(320, 330, 1.0)] if fell else [(240, 260, 0.5), (400, 270, 0.5), (320, 400, 0.5), (220, 420, 0.4), (430, 420, 0.4)]
        for cx, cy, k in n:
            for s in (-1, 1):
                a.blob([(cx + s * 20 * k, cy), (cx + s * 120 * k, cy - 70 * k), (cx + s * 260 * k, cy - 40 * k, 1), (cx + s * 210 * k, cy + 10 * k), (cx + s * 250 * k, cy + 60 * k, 1),
                        (cx + s * 140 * k, cy + 40 * k), (cx + s * 30 * k, cy + 60 * k)], Bt['b'], Bt['d'], Bt['l'])
            a.blob(ell(cx, cy, 40 * k, 70 * k, 12), Bt['b'], Bt['d'], Bt['l'])
            for s in (-1, 1):
                a.blob([(cx + s * 10 * k, cy + 50 * k), (cx + s * 30 * k, cy + 20 * k, 1), (cx + s * 24 * k, cy + 60 * k)], Bt['b'], Bt['d'], None, ink=3)
                a.dot(cx + s * 12 * k, cy + 64 * k, 4 * k + 2, '#ff2a12')
        return a
    return draw


def spirit_host():
    a = Big(640, 640)
    a.shadow(320, 330, 230, 210)
    for i in range(5):
        ang = math.radians(i * 72)
        f = banshee()
        embed(a, f, 320 + math.cos(ang) * 120, 330 + math.sin(ang) * 110, 200, 220, 0.75, drop_shadow=True)
    return a


def cart(coach=False):
    def draw():
        import tow_og_big as G
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 220, 520)
        a.tube([(cx, 470), (cx, 1000)], 18, BLACKC['b'], BLACKC['d'], BLACKC['l'])

        def crew():
            if coach:
                a.blob([(cx - 140, 190), (cx + 140, 190), (cx + 140, 460), (cx - 140, 460)], BLACKC['b'], BLACKC['d'], BLACKC['l'], sharp=True)
                a.blob(ell(cx, 300, 60, 60), GHOST['b'], GHOST['d'], GHOST['l'])
                on_it(a, vskel('bare'), 'great', False, None, cx, 480, 0.9)
            else:
                for x, y in ((cx - 70, 300), (cx + 60, 360), (cx, 260)):
                    a.blob(ell(x, y, 50, 40), ZOMB[0]['b'], ZOMB[0]['d'], ZOMB[0]['l'])
                haft(a, (cx + 100, 200), (cx + 100, 460), 10, IRON)
                a.blob(ell(cx + 100, 200, 30, 30), '#7ae03a', '#3a8a10', '#d0ff9a')   # the balefire lantern
        G.car(a, cx, 170, 480, crew)
        if coach:
            for x in (cx - 90, cx + 90):
                h = fresh(400, 800, a)
                horse(h, BLACKC, pal('#2a2622', '#100e0c', '#4a4440'), eye='#ff2a12')
                embed(a, h, x, 560, 200, 240, 0.82)
        else:
            for x in (cx - 80, cx + 80):
                f = claws(zombie(1))()
                embed(a, f, x, 640, 200, 220, 1.0, drop_shadow=True)
        return a
    return draw


def vampire_dragon():
    a = woc_dragon(1, pal('#5a4a4a', '#2a2020', '#8a7878'), BONEP, wingp=pal('#3a2e34', '#1a1216', '#6a5a62'))()
    for y in range(420, 780, 60):   # the bones showing through
        a.line([(260, y), (390, y)], 6, BONEP['b'])
    on_it(a, VAMP, 'sword', True, 'champion', 325, 520, 1.05)
    return a


def terrorgheist():
    a = Big(780, 1300)
    cx = 390
    a.shadow(cx, 680, 300, 500)
    Bt = pal('#6a5e5a', '#36302c', '#9a8e88')
    wings(a, cx, 640, p=pal('#3a2e34', '#1a1216', '#6a5a62'))
    a.blob(ell(cx, 700, 130, 250, 16), Bt['b'], Bt['d'], Bt['l'])
    for y in range(500, 900, 50):
        a.line([(cx - 90, y), (cx + 90, y)], 8, BONEP['b'])
    a.blob(ell(cx, 1000, 120, 110, 14), Bt['b'], Bt['d'], Bt['l'])
    for s in (-1, 1):
        a.blob([(cx + s * 50, 950), (cx + s * 150, 860, 1), (cx + s * 110, 980)], Bt['b'], Bt['d'], None, ink=4)
    a.blob(ell(cx, 1060, 60, 40), '#1a0a0a', '#000', None)
    for i in range(7):
        x = cx - 48 + i * 16
        a.blob([(x - 5, 1036), (x, 1066, 1), (x + 5, 1036)], BONEP['l'], BONEP['d'], None, sharp=True, ink=2)
    return a


BIG = {}
for role in (None, 'champion', 'standard', 'musician'):
    sfx = f'-{role}' if role else ''
    BIG['tow-vc-black-knight' + sfx] = (knight('black', role), (30, 60), 1.6)
    BIG['tow-vc-blood-knight' + sfx] = (knight('blood', role), (30, 60), 1.6)
BIG.update({'tow-vc-hexwraith': (knight('hex'), (30, 60), 1.6), 'tow-vc-dire-wolf': (lambda: wolf(), (25, 50), 1.6),
            'tow-vc-fell-bat': (bats(True), (40, 40), 1.6), 'tow-vc-bat-swarm': (bats(False), (40, 40), 1.6), 'tow-vc-spirit-host': (lambda: spirit_host(), (40, 40), 1.6),
            'tow-vc-corpse-cart': (cart(False), (50, 100), 1.3), 'tow-vc-black-coach': (cart(True), (50, 100), 1.3),
            'tow-vc-zombie-dragon': (lambda: vampire_dragon(), (60, 100), 1.3), 'tow-vc-terrorgheist': (lambda: terrorgheist(), (60, 100), 1.3)})
BIGV = {'tow-vc-black-knight': [knight('black', None, i) for i in (1, 2)]}
for k, (fn, base, ov) in BIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))
    for j, vf in enumerate(BIGV.get(k, []), 1):
        SHEET2.add(f'{k}#v{j}', vf, base, ov, canvas(base, ov))


def preview():
    EMP.SHEET, keep = SHEET, EMP.SHEET
    CMD = lambda p: [f'tow-vc-{p}-champion', f'tow-vc-{p}-standard', f'tow-vc-{p}-musician']
    EMP.REGIMENTS, keep_r = [(CMD('skeleton'), 'tow-vc-skeleton-spear-shield'), (CMD('grave-guard'), 'tow-vc-grave-guard'), ([], 'tow-vc-zombie'), ([], 'tow-vc-ghoul')], EMP.REGIMENTS
    EMP.preview('Vampire Counts tokens, round 1 (on foot) — PREVIEW, not in the game', 'tow-redraw-vc-kits.png',
                [('SKELETONS, GRAVE GUARD', lambda k: 'skeleton' in k or 'grave' in k), ('ZOMBIES, CRYPT GHOULS', lambda k: 'zombie' in k or ('ghoul' in k and 'king' not in k)),
                 ('VAMPIRE (5 kits), NECROMANCER, WIGHT KING, GHOUL KING, BANSHEE', lambda k: True)])
    EMP.SHEET, EMP.REGIMENTS = keep, keep_r


# ---------------------------------------------------------------- into the game:
# python3 tools/art/tow_redraw.py write vc
import tow_token_lib as _TL  # noqa: E402
ALIAS = {'tow-vc-fell-bat': 'tow-vc-bat', 'tow-vc-terrorgheist': 'tow-vc-monster', 'tow-vc-spirit-host': 'tow-vc-spirit', 'tow-vc-wight-king': 'tow-vc-wight', 'tow-vc-banshee': 'tow-vc-wraith'}   # drawn key -> the manifest picture it replaces, where the names differ
globals().update(_TL.wire_army('vc', [S_ for S_ in (globals().get('SHEET'), globals().get('SHEET2')) if S_], ALIAS))



if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'svg':
        SHEET.write_svg()
    elif cmd == 'svgbig':
        SHEET2.write_svg()
    elif cmd == 'preview':
        preview()
    elif cmd == 'preview2':
        big_preview(SHEET2, 'Vampire Counts round 2 — Black Knights, Blood Knights, Hexwraiths, Dire Wolves, Fell Bats, Bat Swarm, Spirit Host, Corpse Cart, Black Coach, Zombie Dragon, Terrorgheist (PREVIEW)', 'tow-redraw-vc-big.png')
