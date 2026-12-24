# DWARFEN MOUNTAIN HOLDS as TOKENS — PREVIEW ONLY (not in the game).
# (The pixel-style dwarfs in the game, tow_redraw_dw.py, stay as they are.) Stout dwarfs on the Chaos Dwarf frame
# (tow_redraw_cd.CDwarf) with long beards in many colours and the helmet mix of the old dwarfs.
#
#   python3 tools/art/tow_redraw_dw_token.py svg | svgbig ; tools/art/token-svg/shot.sh <dir> <h> ; preview | preview2
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, legs, torso, haft, sword, spear, round_shield, chain, INK, GOLD,
                           BRASS, RED, METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_svg4 import belt, skull, great_axe_front
from tow_token_lib import Sheet
from tow_humans import Human, BLUE, BLACKC, STEEL, limb3, gun
import tow_redraw_emp as EMP
from tow_redraw_emp import figure, big_preview
from tow_redraw_cd import CDwarf
from tow_woc_big import Big, embed, fresh

PX = 10
RUDDY = pal('#e0a888', '#a06848', '#f8ccb0')
BEARDS = {'red': pal('#c0582a', '#743010', '#ec9060'), 'brown': pal('#6a4a2a', '#3a2412', '#9a7452'), 'blond': pal('#d8b25a', '#8e6d26', '#f4dc94'),
          'grey': pal('#a8a49c', '#68645c', '#d8d4cc'), 'white': pal('#ece8e0', '#aca8a0', '#ffffff')}
DBLUE = pal('#3a5a9a', '#1c2e5a', '#7a9ad4')


class Dwarf(CDwarf):
    """helm: round | horned | crest | winged | ironbreaker | slayer | hood."""
    def __init__(self, helm='round', beard='brown', main=DBLUE, plate=STEEL, trim=GOLD, cloak=None, robe=False):
        super().__init__('none', plate=plate, trim=trim, beard='black', cloak=cloak, robe=robe)
        self.skin = RUDDY
        self.up = self.fore = main
        self.hand = RUDDY
        self.helm, self.mainc = helm, main
        self.beardp = BEARDS[beard]
        self.shield_face, self.shield_rim = main, trim
        self.flag = (main, None)

    def body(self, a):
        if not self.nolegs and not self.robe:
            legs(a, (176, 262), (224, 262), self.mainc, BLACKC, hipL=(182, 236), hipR=(218, 236), w=34)
        if self.robe:
            a.blob([(110, 200), (290, 200), (300, 286), (200, 304), (100, 286)], self.mainc['b'], self.mainc['d'], self.mainc['l'])
        torso(a, 200, 212, 88, 58, self.mainc if self.helm != 'slayer' else RUDDY)
        if self.plate and self.helm != 'slayer':
            a.blob([(140, 196), (260, 196), (250, 252), (200, 264, 1), (150, 252)], self.plate['b'], self.plate['d'], self.plate['l'])
        if self.helm == 'slayer':   # tattoos
            for y in (206, 230):
                a.line([(160, y), (184, y + 10)], 5, '#3a5aa8'); a.line([(240, y), (216, y + 10)], 5, '#3a5aa8')
        belt(a, 254, 76, LEATH, self.trim)

    def top(self, a):
        for s in (-1, 1):
            if self.helm == 'slayer':
                a.blob(ell(200 + s * 70, 192, 30, 24), RUDDY['b'], RUDDY['d'], RUDDY['l'])
            else:
                a.blob(ell(200 + s * 72, 190, 32, 26), self.trim['b'], self.trim['d'], self.trim['l'])
                a.blob(ell(200 + s * 72, 188, 24, 18), (self.plate or STEEL)['b'], (self.plate or STEEL)['d'], (self.plate or STEEL)['l'], ink=3)
        x, y, r = 200, 184, 34
        bp = self.beardp
        a.blob([(x - r * 0.85, y + r * 0.3), (x - r * 0.95, y + r * 1.3), (x - r * 0.5, y + r * 2.3), (x, y + r * 2.6, 1), (x + r * 0.5, y + r * 2.3),
                (x + r * 0.95, y + r * 1.3), (x + r * 0.85, y + r * 0.3)], bp['b'], bp['d'], bp['l'])
        a.line([(x, y + r * 0.9), (x, y + r * 2.3)], 3, bp['d'])
        a.blob(ell(x, y + r * 0.42, r * 0.7, r * 0.45, 12), RUDDY['b'], RUDDY['d'], RUDDY['l'])
        a.blob(ell(x, y + r * 0.6, r * 0.2, r * 0.16), RUDDY['d'], '#7a4a32', None, ink=3)   # the nose
        for s in (-1, 1):
            a.dot(x + s * r * 0.3, y + r * 0.38, 3.2, '#1c1410')
        h = self.helm
        if h == 'slayer':   # a tall orange crest of hair, the rest shaved
            a.blob(ell(x, y - r * 0.05, r * 0.8, r * 0.76, 14), RUDDY['b'], RUDDY['d'], RUDDY['l'])
            a.blob([(x - 12, y + r * 0.3), (x - 14, y - r * 0.6), (x, y - r * 1.9, 1), (x + 14, y - r * 0.6), (x + 12, y + r * 0.3)], BEARDS['red']['b'], BEARDS['red']['d'], BEARDS['red']['l'])
            return
        if h == 'hood':
            a.blob(ell(x, y - r * 0.05, r * 1.0, r * 0.9, 14), FUR['b'], FUR['d'], FUR['l'])
            return
        if h == 'ironbreaker':   # a full face-plate helm with a gold crest
            a.blob(ell(x, y + r * 0.1, r * 1.05, r * 1.0, 16), STEEL['b'], STEEL['d'], STEEL['l'])
            a.line([(x - r * 0.5, y + r * 0.5), (x + r * 0.5, y + r * 0.5)], 5, '#16161a')
            a.blob([(x - 8, y + r * 0.4), (x, y - r * 1.1, 1), (x + 8, y + r * 0.4)], GOLD['b'], GOLD['d'], GOLD['l'])
            return
        a.blob(ell(x, y - r * 0.08, r * 0.92, r * 0.86, 16), STEEL['b'], STEEL['d'], STEEL['l'])
        a.line([(x, y - r * 0.9), (x, y + r * 0.5)], 7, GOLD['b'])       # the nose guard and ridge
        a.line([(x - r * 0.8, y + r * 0.1), (x + r * 0.8, y + r * 0.1)], 6, GOLD['b'])   # the brow band
        if h == 'horned':
            for s in (-1, 1):
                a.blob([(x + s * r * 0.7, y - r * 0.1), (x + s * r * 1.4, y - r * 0.6), (x + s * r * 1.5, y - r * 1.3, 1), (x + s * r * 1.1, y - r * 0.7), (x + s * r * 0.7, y + r * 0.3)],
                       BONE['b'], BONE['d'], BONE['l'])
        elif h == 'crest':
            a.blob([(x - 9, y + r * 0.2), (x - 12, y - r * 0.9), (x, y - r * 1.5, 1), (x + 12, y - r * 0.9), (x + 9, y + r * 0.2)], RED['b'], RED['d'], RED['l'])
        elif h == 'winged':
            for s in (-1, 1):
                a.blob([(x + s * r * 0.7, y), (x + s * r * 1.5, y - r * 0.5, 1), (x + s * r * 1.3, y - r * 0.1), (x + s * r * 1.6, y + r * 0.1, 1), (x + s * r * 0.9, y + r * 0.35)],
                       GOLD['b'], GOLD['d'], GOLD['l'])


SHEET = Sheet(os.path.join(HERE, 'token-dw'))
SHEET2 = Sheet(os.path.join(HERE, 'token-dw-big'))
WAR = [Dwarf('round', 'brown'), Dwarf('horned', 'red'), Dwarf('crest', 'blond'), Dwarf('winged', 'grey'), Dwarf('round', 'black' if False else 'red')]
LONG = [Dwarf('horned', 'white', trim=GOLD), Dwarf('winged', 'grey'), Dwarf('crest', 'white')]
HAMM = [Dwarf('winged', 'grey', main=pal('#7a2a2a', '#3a1010', '#aa5a5a')), Dwarf('crest', 'brown', main=pal('#7a2a2a', '#3a1010', '#aa5a5a'))]
IRONB = [Dwarf('ironbreaker', 'brown', main=STEEL), Dwarf('ironbreaker', 'red', main=STEEL)]
RANG = [Dwarf('hood', 'brown', main=pal('#4a5a3a', '#22301a', '#7a8a62'), plate=None), Dwarf('hood', 'red', main=pal('#4a5a3a', '#22301a', '#7a8a62'), plate=None)]
SLAY = [Dwarf('slayer', 'red', plate=None), Dwarf('slayer', 'blond', plate=None), Dwarf('slayer', 'brown', plate=None)]
MINE = [Dwarf('round', 'brown', main=LEATH), Dwarf('round', 'grey', main=LEATH)]


def fam(base, looks, kits):
    for weapon, sh, suf in kits:
        k = base + suf
        SHEET.add(k, figure(looks[0], weapon, sh), (25, 25))
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', figure(L, weapon, sh), (25, 25))


fam('tow-dw-warrior', WAR[:4], [('axe', 1, ''), ('axe', 0, '-hand'), ('greataxe', 0, '-great'), ('greataxe', 1, '-great-shield')])
fam('tow-dw-longbeard', LONG, [('axe', 1, ''), ('greataxe', 0, '-great')])
fam('tow-dw-hammerer', HAMM, [('hammer', 0, ''), ('hammer', 1, '-shield')])
fam('tow-dw-ironbreaker', IRONB, [('axe', 1, '')])
fam('tow-dw-thunderer', WAR[:3], [('handgun', 0, ''), ('handgun', 1, '-ranged-shield')])
fam('tow-dw-quarreller', WAR[:3], [('crossbow', 0, ''), ('crossbow', 1, '-ranged-shield')])
fam('tow-dw-ranger', RANG, [('crossbow', 0, ''), ('greataxe', 0, '-great')])
fam('tow-dw-irondrake', IRONB, [('handgun', 0, '')])
fam('tow-dw-miner', MINE, [('greataxe', 0, '')])
fam('tow-dw-slayer', SLAY, [('axe', 0, ''), ('paired', 0, '-paired'), ('greataxe', 0, '-great')])
for base, looks, w in (('tow-dw-warrior', WAR, 'axe'), ('tow-dw-longbeard', LONG, 'axe'), ('tow-dw-hammerer', HAMM, 'hammer'), ('tow-dw-ironbreaker', IRONB, 'axe'),
                       ('tow-dw-slayer', SLAY, 'axe'), ('tow-dw-thunderer', WAR, 'handgun')):
    for role in ('champion', 'standard', 'musician'):
        L = looks[0]
        if role == 'champion':
            L = Dwarf('horned' if base != 'tow-dw-slayer' else 'slayer', 'white', main=L.mainc, plate=L.plate)
        SHEET.add(f'{base}-{role}', figure(L, w, role == 'champion' and base not in ('tow-dw-slayer',), role), (25, 25))
KING = Dwarf('winged', 'white', main=DBLUE, trim=GOLD, cloak=RED)
for weapon, sh, suf in (('axe', 1, ''), ('greataxe', 0, '-great'), ('handgun', 0, '-ranged')):
    SHEET.add('tow-dw-king' + suf, figure(KING, weapon, sh), (25, 25))
SHEET.add('tow-dw-thane', figure(Dwarf('horned', 'red', cloak=DBLUE), 'axe', True), (25, 25))
SHEET.add('tow-dw-runesmith', figure(Dwarf('round', 'grey', main=pal('#7a2a2a', '#3a1010', '#aa5a5a')), 'hammer', True), (25, 25))
SHEET.add('tow-dw-engineer', figure(Dwarf('round', 'brown', main=LEATH), 'handgun', False), (25, 25))
SHEET.add('tow-dw-crew', figure(Dwarf('round', 'blond', main=LEATH, plate=None), 'hammer', False), (25, 25))


# ---------------------------------------------------------------- big (10 px per mm)
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def on_it(a, B, weapon, shield, role, cx, cy, k=1.0):
    B.nolegs = True
    f = figure(B, weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


import tow_machines as M  # noqa: E402  (the shared, improved war machines)


def gyro(bomber=False):
    return M.gyrocopter(bomber, BRASS, IRON)


def machine(kind='cannon'):
    """Steel barrels with gold bands; the grudge thrower's stone carries its runes."""
    def nozzle(a, cx, y):   # a dwarf face cast round the flame cannon's mouth: brows and a beard of brass
        for s_ in (-1, 1):
            a.blob([(cx + s_ * 14, y - 30), (cx + s_ * 60, y - 44), (cx + s_ * 56, y - 20)], GOLD['b'], GOLD['d'], None, sharp=True, ink=3)
        a.blob([(cx - 52, y + 30), (cx + 52, y + 30), (cx + 30, y + 74), (cx, y + 86, 1), (cx - 30, y + 74)], GOLD['b'], GOLD['d'], GOLD['l'])
    return {'cannon': M.cannon(STEEL, band=GOLD), 'organ': M.organ_gun(9, STEEL), 'flame': M.flame_cannon(BRASS, nozzle=nozzle),
            'bolt': M.bolt_thrower(WOOD, STEEL), 'grudge': M.stone_thrower(), 'hewer': M.hewer()}[kind]


def anvil():
    a = Big(800, 800)
    cx = 400
    a.shadow(cx, 420, 300, 280)
    a.blob([(cx - 260, 200), (cx + 260, 200), (cx + 260, 620), (cx - 260, 620)], pal('#8a8a86', '#4e4e4a', '#c0c0b8')['b'], '#4e4e4a', '#c0c0b8', sharp=True)
    a.blob([(cx - 120, 320), (cx + 120, 320), (cx + 90, 480), (cx - 90, 480)], IRON['b'], IRON['d'], IRON['l'], sharp=True)
    a.blob([(cx + 90, 360), (cx + 200, 400, 1), (cx + 90, 440)], IRON['b'], IRON['d'], None, sharp=True)
    a.blob(ell(cx, 400, 40, 40), '#7ad0ff', '#2a7ab0', '#e0f6ff')   # the rune glowing
    on_it(a, Dwarf('winged', 'white', main=pal('#7a2a2a', '#3a1010', '#aa5a5a')), 'hammer', False, None, cx, 640, 1.4)
    for x in (cx - 220, cx + 220):
        on_it(a, Dwarf('crest', 'grey', main=pal('#7a2a2a', '#3a1010', '#aa5a5a')), 'hammer', False, None, x, 260, 1.0)
    return a


def shieldbearers():
    a = Big(650, 650)
    cx = 325
    a.shadow(cx, 340, 240, 220)
    for x, y in ((cx - 120, 220), (cx + 120, 220), (cx - 120, 440), (cx + 120, 440)):
        a.blob(ell(x, y, 50, 46), DBLUE['b'], DBLUE['d'], DBLUE['l'])
        a.blob(ell(x, y + 6, 30, 28), STEEL['b'], STEEL['d'], STEEL['l'], ink=3)
    round_shield(a, (cx, 330), 190, 0, GOLD, STEEL, STEEL, squash=0.9, thick=10)
    on_it(a, KING, 'axe', False, None, cx, 330, 1.2)
    return a


def cart():
    a = Big(650, 975)
    cx = 325
    a.shadow(cx, 500, 220, 380)
    from tow_emp_big import wheel_pair
    wheel_pair(a, cx, 350, 160, 80); wheel_pair(a, cx, 640, 160, 80)
    a.blob([(cx - 160, 220), (cx + 160, 220), (cx + 160, 760), (cx - 160, 760)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
    for x, y in ((cx - 70, 380), (cx + 70, 380), (cx, 560)):   # barrels of ale
        a.blob(ell(x, y, 60, 60), WOOD['l'], WOOD['d'], WOOD['b'])
        a.raw(f'<circle cx="{x}" cy="{y}" r="44" fill="none" stroke="#3a3a3a" stroke-width="6"/>')
    a.tube([(cx, 760), (cx, 940)], 16, WOOD['b'], WOOD['d'], WOOD['l'])
    return a


BIG = {
    'tow-dw-gyrocopter': (gyro(False), (50, 50), 1.3), 'tow-dw-gyrobomber': (gyro(True), (50, 50), 1.3),
    'tow-dw-cannon': (machine('cannon'), (50, 75), 1.3), 'tow-dw-organ-gun': (machine('organ'), (50, 75), 1.3), 'tow-dw-flame-cannon': (machine('flame'), (50, 75), 1.3),
    'tow-dw-bolt-thrower': (machine('bolt'), (50, 75), 1.3), 'tow-dw-grudge-thrower': (machine('grudge'), (50, 75), 1.3), 'tow-dw-goblin-hewer': (machine('hewer'), (50, 75), 1.3),
    'tow-dw-anvil': (lambda: anvil(), (50, 50), 1.6), 'tow-dw-shieldbearers': (lambda: shieldbearers(), (50, 50), 1.3), 'tow-dw-cart': (lambda: cart(), (50, 75), 1.3),
}
for k, (fn, base, ov) in BIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))


# ---------------------------------------------------------------- added 2026-11: units that had no picture
from tow_token_svg import WOOD, IRON, BRASS, METAL, BONE, FUR
IRONP = pal('#6a6e78', '#32343c', '#9a9ea8')


def deathroller():
    """Deathroller 40 x 40 x 1.6 = 640: a great spiked iron roller drum in front of a little steam cab with the driver."""
    a = Big(640, 640)
    cx = 320
    a.shadow(cx, 330, 240, 240)
    a.blob([(cx - 230, 340), (cx + 230, 340), (cx + 230, 580), (cx - 230, 580)], IRONP['b'], IRONP['d'], IRONP['l'])
    for x in range(cx - 200, cx + 230, 50):
        a.blob([(x - 12, 580), (x, 624, 1), (x + 12, 580)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
        a.line([(x, 346), (x, 576)], 4, IRONP['d'])
    a.line([(cx - 230, 460), (cx + 230, 460)], 10, GOLD['b'])
    a.blob([(cx - 130, 80), (cx + 130, 80), (cx + 150, 330), (cx - 150, 330)], BRASS['b'], BRASS['d'], BRASS['l'])
    a.blob(ell(cx + 60, 150, 36, 36), IRONP['b'], IRONP['d'], IRONP['l'])
    on_it(a, Dwarf('round', 'brown', main=LEATH), 'hammer', False, None, cx - 30, 250, 0.9)
    return a


def thunderbarge():
    """Thunderbarge 50 x 100 x 1.3 = 650 x 1300: an armoured steam barge, a great cannon at the bow, handgun crew along the rails."""
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 250, 540)
    a.blob([(cx - 230, 140), (cx + 230, 140), (cx + 250, 800), (cx + 120, 1100), (cx, 1190, 1), (cx - 120, 1100), (cx - 250, 800)], WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob([(cx - 190, 200), (cx + 190, 200), (cx + 200, 780), (cx + 90, 1040), (cx, 1100, 1), (cx - 90, 1040), (cx - 200, 780)], IRONP['d'], '#1a1c22', None)
    for y in (260, 520, 780):
        a.line([(cx - 230, y), (cx + 230, y)], 14, GOLD['b'])
    for x in (cx - 80, cx + 80):
        a.blob(ell(x, 300, 40, 40), BRASS['b'], BRASS['d'], BRASS['l']); a.blob(ell(x, 300, 22, 22), '#1a1612', '#000', None, ink=4)
    a.tube([(cx, 700), (cx, 1020)], 74, IRONP['b'], IRONP['d'], IRONP['l'])
    a.blob(ell(cx, 1024, 44, 20, 10), '#0b0b0b', '#000', None, ink=3)
    for s_ in (-1, 1):
        for y in (420, 600):
            on_it(a, Dwarf('round', 'brown', main=DBLUE), 'handgun', False, None, cx + s_ * 150, y, 0.7)
    on_it(a, KING, 'hammer', False, None, cx, 560, 0.85)
    return a


def grudgebreaker():
    """Grudgebreaker 50 x 50 x 1.6 = 800: a squat armoured iron war-engine, a rune-glowing boiler, a hammer-fisted ram at the front."""
    a = Big(800, 800)
    cx = 400
    a.shadow(cx, 400, 300, 320)
    for s_ in (-1, 1):
        a.blob([(cx + s_ * 210, 160), (cx + s_ * 290, 160), (cx + s_ * 290, 640), (cx + s_ * 210, 640)], IRONP['d'], '#1a1c22', IRONP['b'])
        for y in range(190, 640, 60):
            a.line([(cx + s_ * 214, y), (cx + s_ * 288, y)], 5, '#1a1c22')
    a.blob([(cx - 230, 150), (cx + 230, 150), (cx + 250, 560), (cx, 640, 1), (cx - 250, 560)], IRONP['b'], IRONP['d'], IRONP['l'])
    for y in (260, 400, 540):
        a.line([(cx - 240, y), (cx + 240, y)], 12, GOLD['b'])
    a.blob(ell(cx, 330, 90, 90, 16), pal('#3a7ab0', '#1a3a5a', '#9ad0ff')['b'], '#1a3a5a', '#e0f6ff')
    a.blob(ell(cx, 330, 40, 40, 12), '#e0f6ff', '#7ad0ff', None, ink=0)
    for s_ in (-1, 1):
        a.blob(ell(cx + s_ * 110, 620, 54, 48, 12), GOLD['b'], GOLD['d'], GOLD['l'])
    on_it(a, Dwarf('round', 'brown', main=LEATH), 'hammer', False, None, cx, 200, 0.9)
    return a


NEWBIG = {
    'tow-dw-deathroller': (lambda: deathroller(), (40, 40), 1.6),
    'tow-dw-thunderbarge': (lambda: thunderbarge(), (50, 100), 1.3),
    'tow-dw-grudgebreaker': (lambda: grudgebreaker(), (50, 50), 1.6),
}
for k, (fn, base, ov) in NEWBIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))


def preview():
    EMP.SHEET, keep = SHEET, EMP.SHEET
    CMD = lambda p: [f'tow-dw-{p}-champion', f'tow-dw-{p}-standard', f'tow-dw-{p}-musician']
    EMP.REGIMENTS, keep_r = [(CMD('warrior'), 'tow-dw-warrior'), (CMD('longbeard'), 'tow-dw-longbeard-great'), (CMD('hammerer'), 'tow-dw-hammerer'),
                             (CMD('ironbreaker'), 'tow-dw-ironbreaker'), (CMD('slayer'), 'tow-dw-slayer-paired'), (CMD('thunderer'), 'tow-dw-thunderer')], EMP.REGIMENTS
    EMP.preview('Dwarfen Mountain Holds tokens, round 1 (on foot) — PREVIEW (the pixel dwarfs stay in the game)', 'tow-redraw-dw-kits.png',
                [('WARRIORS, LONGBEARDS', lambda k: 'warrior' in k or 'longbeard' in k), ('HAMMERERS, IRONBREAKERS, IRONDRAKES', lambda k: any(x in k for x in ('hammerer', 'ironbreaker', 'irondrake'))),
                 ('THUNDERERS, QUARRELLERS, RANGERS, MINERS', lambda k: any(x in k for x in ('thunderer', 'quarreller', 'ranger', 'miner'))), ('SLAYERS', lambda k: 'slayer' in k),
                 ('KING (3 kits), THANE, RUNESMITH, ENGINEER, CREW', lambda k: True)])
    EMP.SHEET, EMP.REGIMENTS = keep, keep_r


# ---------------------------------------------------------------- into the game:
# python3 tools/art/tow_redraw.py write dw
import tow_token_lib as _TL  # noqa: E402
ALIAS = {}   # drawn key -> the manifest picture it replaces, where the names differ
globals().update(_TL.wire_army('dw', [S_ for S_ in (globals().get('SHEET'), globals().get('SHEET2')) if S_], ALIAS))



if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'svg':
        SHEET.write_svg()
    elif cmd == 'svgbig':
        SHEET2.write_svg()
    elif cmd == 'preview':
        preview()
    elif cmd == 'preview2':
        big_preview(SHEET2, 'Dwarfen Mountain Holds round 2 — gyrocopters, cannon, organ gun, flame cannon, bolt thrower, grudge thrower, goblin-hewer, Anvil of Doom, Shieldbearers, cart (PREVIEW)', 'tow-redraw-dw-big.png')
