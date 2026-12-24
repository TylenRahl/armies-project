# GRAND CATHAY as TOKENS — PREVIEW ONLY (not in the game).
# Lacquered lamellar in jade and red, flared helmets with red tassels, peasants in conical straw hats; the shared human figure.
#
#   python3 tools/art/tow_redraw_gc.py svg | svgbig ; tools/art/token-svg/shot.sh <dir> <h> ; preview | preview2
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, legs, torso, haft, sword, spear, INK, GOLD, BRASS, RED, METAL,
                           WOOD, LEATH, FUR, BONE, IRON)
from tow_token_lib import Sheet
from tow_humans import Human, WHITE, BLACKC, STEEL, head, limb3
import tow_redraw_emp as EMP
from tow_redraw_emp import figure, big_preview
from tow_woc_big import Big, embed, fresh, horse, MANE, dragon_head

PX = 10
JADE = pal('#3a8a6a', '#1a4a38', '#7ac4a4')
LACQ = pal('#a8282a', '#5a0e10', '#e0605a')
STRAW = pal('#d8c080', '#988040', '#f4e4b0')
SILK = pal('#e0c050', '#9a7a14', '#fff0a0')
SKINC = pal('#e8c09a', '#a88060', '#fae0c4')


class Cathayan(Human):
    """helm: jade (flared helm, red tassel) | straw (a peasant's conical hat) | gold (an officer's winged helm) | scholar."""
    def __init__(self, main=JADE, second=LACQ, plate=None, helm='jade', hair='black', cloak=None, robe=False):
        super().__init__(main, second, plate=plate, hat='none', hair=hair, skin=SKINC, cloak=cloak, robe=robe)
        self.helm = helm
        self.shield_face, self.shield_rim = LACQ, GOLD
        self.flag = (LACQ, None)

    def body(self, a):
        super().body(a)
        if self.helm in ('jade', 'gold'):   # lamellar rows over the chest
            for y in (206, 222, 238):
                a.line([(150, y), (250, y)], 3, self.main['d'])

    def top(self, a):
        self.shoulders(a)
        x, y, r = 200, 186, 34
        if self.helm == 'straw':
            head(a, (x, y), r, self)
            a.blob(ell(x, y - r * 0.05, r * 1.55, r * 1.4, 18), STRAW['b'], STRAW['d'], STRAW['l'])
            for t in range(8):
                ang = math.radians(t * 45)
                a.line([(x, y - r * 0.05), (x + math.cos(ang) * r * 1.4, y - r * 0.05 + math.sin(ang) * r * 1.25)], 2.5, STRAW['d'])
            a.dot(x, y - r * 0.05, 5, STRAW['d'])
            return
        head(a, (x, y), r, self)
        if self.helm == 'scholar':
            a.blob([(x - r * 0.5, y - r * 0.1), (x - r * 0.4, y - r * 0.8), (x + r * 0.4, y - r * 0.8), (x + r * 0.5, y - r * 0.1)], BLACKC['b'], BLACKC['d'], BLACKC['l'], sharp=True)
            for s in (-1, 1):
                a.tube([(x + s * r * 0.5, y - r * 0.5), (x + s * r * 1.4, y - r * 0.6)], 8, BLACKC['b'], BLACKC['d'])
            return
        metal = GOLD if self.helm == 'gold' else self.main
        a.blob(ell(x, y - r * 0.02, r * 1.2, r * 1.05, 16), metal['b'], metal['d'], metal['l'])   # the flared brim
        a.blob(ell(x, y - r * 0.12, r * 0.7, r * 0.64, 14), metal['b'], metal['d'], metal['l'], ink=4)
        a.dot(x, y - r * 0.12, 7, GOLD['b'], ink=3)
        for i in range(7):   # the red tassel spilling back
            ang = math.radians(220 + i * 15)
            a.line([(x, y - r * 0.12), (x + math.cos(ang) * r * 1.1, y - r * 0.12 + math.sin(ang) * r * 1.1)], 5, LACQ['b'])
        if self.helm == 'gold':
            for s in (-1, 1):
                a.blob([(x + s * r * 0.8, y), (x + s * r * 1.6, y - r * 0.5, 1), (x + s * r * 1.2, y + r * 0.2)], GOLD['b'], GOLD['d'], None, ink=4)


SHEET = Sheet(os.path.join(HERE, 'token-gc'))
SHEET2 = Sheet(os.path.join(HERE, 'token-gc-big'))
JW = [Cathayan(JADE, LACQ, plate=JADE), Cathayan(JADE, LACQ, plate=JADE, hair='brown'), Cathayan(JADE, SILK, plate=JADE)]
LEVY = [Cathayan(pal('#8a7a5a', '#4a3e2a', '#b8a888'), STRAW, helm='straw'), Cathayan(pal('#5a6a8a', '#2a3448', '#8a9ab8'), STRAW, helm='straw', hair='brown'),
        Cathayan(pal('#8a5a3a', '#4a2a14', '#b88a6a'), STRAW, helm='straw')]
GUN = [Cathayan(LACQ, JADE, helm='jade'), Cathayan(LACQ, JADE, helm='jade', hair='brown')]


def fam(base, looks, kits):
    for weapon, sh, suf in kits:
        k = base + suf
        SHEET.add(k, figure(looks[0], weapon, sh), (25, 25))
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', figure(L, weapon, sh), (25, 25))


fam('tow-gc-jade', JW, [('halberd', 0, ''), ('halberd', 1, '-halberd-shield'), ('sword', 1, '-shield')])
fam('tow-gc-levy', LEVY, [('spear', 0, ''), ('longbow', 0, '-ranged')])
fam('tow-gc-iron-hail', GUN, [('handgun', 0, '')])
for base, looks, w in (('tow-gc-jade', JW, 'halberd'), ('tow-gc-levy', LEVY, 'spear')):
    for role in ('champion', 'standard', 'musician'):
        L = looks[0] if role != 'champion' else Cathayan(JADE, LACQ, plate=JADE, helm='gold')
        SHEET.add(f'{base}-{role}', figure(L, 'sword' if role == 'champion' else w, role == 'champion', role), (25, 25))
LORD = Cathayan(LACQ, SILK, plate=GOLD, helm='gold', cloak=LACQ)
for weapon, sh, suf in (('sword', 0, ''), ('spear', 0, '-spear'), ('pistols', 0, '-ranged')):
    SHEET.add('tow-gc-shugengan' + suf, figure(LORD, weapon, sh), (25, 25))
SHEET.add('tow-gc-astromancer', figure(Cathayan(pal('#2a3a7a', '#121a42', '#6a7ac0'), SILK, helm='scholar', robe=True, cloak=pal('#2a3a7a', '#121a42', '#6a7ac0')), 'staff'), (25, 25))
SHEET.add('tow-gc-magistrate', figure(Cathayan(SILK, LACQ, helm='scholar', robe=True), 'staff'), (25, 25))
SHEET.add('tow-gc-strategist', figure(Cathayan(JADE, SILK, plate=JADE, helm='gold'), 'sword', False), (25, 25))
SHEET.add('tow-gc-gate-keeper', figure(Cathayan(JADE, LACQ, plate=GOLD, helm='gold'), 'spear', True), (25, 25))


def crane_gun():
    """A Crane Gunner team: two crew and a long gun on a stand (25 x 50 mm)."""
    a = Big(400, 800)
    a.shadow(200, 400, 120, 300)
    for x0, y0 in ((130, 300), (270, 300)):
        f = figure(GUN[0], 'sword', False)()
        embed(a, f, x0, y0, 200, 220, 0.9, drop_shadow=True)
    a.tube([(200, 260), (200, 700)], 26, BRASS['b'], BRASS['d'], BRASS['l'])
    a.blob(ell(200, 704, 16, 10), '#0b0b0b', '#000', None, ink=3)
    for s in (-1, 1):
        a.tube([(200, 460), (200 + s * 90, 520)], 12, WOOD['b'], WOOD['d'])
    return a


# ---------------------------------------------------------------- big (10 px per mm)
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def lancer(role=None, look=0):
    def draw():
        a = Big(480, 960)
        a.shadow(240, 500, 108, 300)
        h = fresh(400, 800, a)
        horse(h, [pal('#8a6a4a', '#4a3420', '#b8986e'), pal('#e8e4da', '#a8a29a', '#ffffff')][look % 2], MANE, cloth=LACQ, barding=JADE, chanfron=JADE)
        embed(a, h, 240, 90, 200, 60, 1.2)
        B = JW[look % 3]
        B.nolegs = True
        f = figure(B, 'sword', True, role)()
        B.nolegs = False
        embed(a, f, 240, 470, 200, 220, 1.0, drop_shadow=True)
        if role is None:
            a.tube([(150, 360), (128, 940)], 14, LACQ['b'], LACQ['d'], LACQ['l'])
            a.blob([(121, 910), (128, 950, 1), (135, 910)], STEEL['b'], STEEL['d'], STEEL['l'])
        return a
    return draw


import tow_machines as M  # noqa: E402  (the shared, improved war machines, the grand cannon among them)
BRONZEGC = pal('#b8843a', '#6a4214', '#e8b870')


def dragon_muzzle(a, cx, y):
    """The grand cannon's mouth cast as a dragon's head: a jade-and-gold face, whiskers trailing back, the bore its jaws."""
    for s in (-1, 1):
        a.tube([(cx + s * 40, y + 10), (cx + s * 110, y - 40), (cx + s * 130, y - 120)], 8, GOLD['b'], GOLD['d'], GOLD['l'], smoothc=True)   # whiskers
        a.blob([(cx + s * 30, y - 40), (cx + s * 80, y - 70, 1), (cx + s * 60, y - 20)], LACQ['b'], LACQ['d'], None, sharp=True, ink=3)   # horns
    a.blob([(cx - 66, y - 40), (cx + 66, y - 40), (cx + 74, y + 30), (cx + 40, y + 70), (cx - 40, y + 70), (cx - 74, y + 30)], GOLD['b'], GOLD['d'], GOLD['l'])
    for s in (-1, 1):
        a.blob(ell(cx + s * 34, y - 14, 12, 9, 10), JADE['l'], JADE['d'], None, ink=3)
    a.blob(ell(cx, y + 40, 36, 22, 12), BORE, '#000', None, ink=5)
    for s in (-1, 1):
        a.blob([(cx + s * 30, y + 26), (cx + s * 22, y + 50, 1), (cx + s * 14, y + 26)], BONE['l'], BONE['d'], None, sharp=True, ink=2)


BORE = '#0b0b0b'


def cannon(rockets=False):
    if not rockets:
        return M.cannon(BRONZEGC, LACQ, IRON, band=GOLD, muzzle=dragon_muzzle)
    def draw():
        a = Big(650, 975)
        cx = 325
        a.shadow(cx, 500, 220, 380)
        from tow_emp_big import wheel_pair
        a.tube([(cx, 200), (cx, 540)], 50, WOOD['b'], WOOD['d'], WOOD['l'])
        wheel_pair(a, cx, 560, 150, 84)
        if rockets:
            a.blob([(cx - 160, 400), (cx + 160, 400), (cx + 160, 820), (cx - 160, 820)], LACQ['b'], LACQ['d'], LACQ['l'], sharp=True)
            for i in range(5):
                for j in range(4):
                    x, y = cx - 120 + i * 60, 440 + j * 90
                    a.tube([(x, y), (x, y + 60)], 24, BRASS['b'], BRASS['d'], BRASS['l'])
                    a.blob([(x - 12, y + 60), (x, y + 84, 1), (x + 12, y + 60)], LACQ['l'], LACQ['d'], None, sharp=True, ink=3)
        else:
            a.blob([(cx - 64, 380), (cx + 64, 380), (cx + 52, 860), (cx - 52, 860)], BRASS['b'], BRASS['d'], BRASS['l'])
            a.blob(ell(cx, 880, 80, 60), BRASS['b'], BRASS['d'], BRASS['l'])   # a lion's-head muzzle
            a.blob(ell(cx, 890, 40, 26), '#0b0b0b', '#000', None, ink=5)
            for s in (-1, 1):
                a.dot(cx + s * 40, 850, 8, LACQ['b'], ink=2)
        return a
    return draw


def sentinel():
    """The Cathayan Sentinel: a great jade-and-stone guardian, lion-faced, a glaive across the front."""
    a = Big(780, 1300)
    cx = 390
    a.shadow(cx, 660, 300, 500)
    STONE = pal('#9aa89a', '#5a685a', '#cad8ca')
    B = Cathayan(STONE, JADE, plate=JADE, helm='gold')
    f = figure(B, 'halberd', False)()
    embed(a, f, cx, 640, 200, 220, 2.1, drop_shadow=True)
    return a


def celestial_dragon(colour='moon'):
    def draw():
        P = pal('#e8e4e0', '#a8a4a0', '#ffffff') if colour == 'moon' else pal('#e0a030', '#9a6010', '#ffe080')
        a = Big(780, 1300)
        cx = 390
        a.shadow(cx, 660, 300, 520)
        # a long serpentine body in S-curves, no wings, short clawed legs, a whiskered head forward
        pts = [(cx + 60, 80), (cx - 120, 220), (cx + 140, 400), (cx - 140, 600), (cx + 100, 800), (cx, 980)]
        a.tube(pts, 110, P['b'], P['d'], P['l'], smoothc=True)
        for (x0, y0) in ((cx - 140, 600), (cx + 140, 400), (cx + 100, 800)):
            for s in (-1, 1):
                a.blob([(x0 + s * 40, y0), (x0 + s * 120, y0 + 40), (x0 + s * 130, y0 + 80, 1), (x0 + s * 60, y0 + 40)], P['b'], P['d'], None, ink=4)
        for t in range(10):   # the mane along the spine
            p = pts[1 + t // 2]
            a.blob([(p[0] - 10, p[1] + (t % 2) * 40), (p[0], p[1] - 40 + (t % 2) * 40, 1), (p[0] + 10, p[1] + (t % 2) * 40)], LACQ['b'], LACQ['d'], None, sharp=True, ink=3)
        dragon_head(a, (cx, 1060), (0, 1), P, size=1.0)
        for s in (-1, 1):
            a.tube([(cx + s * 30, 1150), (cx + s * 120, 1220), (cx + s * 160, 1180)], 6, GOLD['b'], GOLD['d'], smoothc=True)   # whiskers
        return a
    return draw


BIG = {}
for role in (None, 'champion', 'standard', 'musician'):
    BIG['tow-gc-lancer' + (f'-{role}' if role else '')] = (lancer(role), (30, 60), 1.6)
BIG['tow-gc-crane-gun'] = (lambda: crane_gun(), (25, 50), 1.6)
BIG['tow-gc-grand-cannon'] = (cannon(False), (50, 75), 1.3)
BIG['tow-gc-fire-rain'] = (cannon(True), (50, 75), 1.3)
BIG['tow-gc-sentinel'] = (lambda: sentinel(), (60, 100), 1.3)
BIG['tow-gc-moon-dragon'] = (celestial_dragon('moon'), (60, 100), 1.3)
BIG['tow-gc-sun-dragon'] = (celestial_dragon('sun'), (60, 100), 1.3)
BIGV = {'tow-gc-lancer': [lancer(None, 1)]}
for k, (fn, base, ov) in BIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))
    for j, vf in enumerate(BIGV.get(k, []), 1):
        SHEET2.add(f'{k}#v{j}', vf, base, ov, canvas(base, ov))


def preview():
    EMP.SHEET, keep = SHEET, EMP.SHEET
    CMD = lambda p: [f'tow-gc-{p}-champion', f'tow-gc-{p}-standard', f'tow-gc-{p}-musician']
    EMP.REGIMENTS, keep_r = [(CMD('jade'), 'tow-gc-jade'), (CMD('jade'), 'tow-gc-jade-shield'), (CMD('levy'), 'tow-gc-levy')], EMP.REGIMENTS
    EMP.preview('Grand Cathay tokens, round 1 (on foot) — PREVIEW, not in the game', 'tow-redraw-gc-kits.png',
                [('JADE WARRIORS', lambda k: 'jade' in k), ('PEASANT LEVY, IRON HAIL GUNNERS', lambda k: 'levy' in k or 'iron-hail' in k),
                 ('SHUGENGAN (3 kits), ASTROMANCER, MAGISTRATE, STRATEGIST, GATE KEEPER', lambda k: True)])
    EMP.SHEET, EMP.REGIMENTS = keep, keep_r


# ---------------------------------------------------------------- into the game:
# python3 tools/art/tow_redraw.py write gc
import tow_token_lib as _TL  # noqa: E402
ALIAS = {'tow-gc-iron-hail': 'tow-gc-gunner', 'tow-gc-magistrate': 'tow-gc-lord', 'tow-gc-astromancer': 'tow-gc-mage', 'tow-gc-shugengan': 'tow-gc-dragon'}   # drawn key -> the manifest picture it replaces, where the names differ
globals().update(_TL.wire_army('gc', [S_ for S_ in (globals().get('SHEET'), globals().get('SHEET2')) if S_], ALIAS))



if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'svg':
        SHEET.write_svg()
    elif cmd == 'svgbig':
        SHEET2.write_svg()
    elif cmd == 'preview':
        preview()
    elif cmd == 'preview2':
        big_preview(SHEET2, 'Grand Cathay round 2 — Jade Lancers, Crane Gunners, Grand Cannon, Fire Rain Rockets, Sentinel, celestial dragons (PREVIEW)', 'tow-redraw-gc-big.png')
