# HALFLINGS (Warhammer Armies Project 9th edition) as TOKENS. The shared human figure (tow_humans.Human + tow_redraw_emp.figure)
# drawn on its frame and SHRUNK (tow_token_lib.grow) to two-thirds a man: ruddy skin, curly hair, caps, hoods and aprons in farm colours,
# on 20 mm bases. Ponies ("Farm Animals"), a Giant Swan, and the farm chariots / carts are drawn here.
#
#   python3 tools/art/tow_redraw_hal.py svg ; tools/art/token-svg/shot.sh tools/art/token-hal <h> ; python3 tools/art/tow_redraw.py write hal
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, limb, fist, haft, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, BONE, IRON)
from tow_token_lib import Sheet, grow
from tow_humans import Human, WHITE, BLACKC, BLUE, YELLOW, GREENC, PURPLE, STEEL, limb3, left_free, right_sword
import tow_machines as M
import tow_redraw_emp as EMP
from tow_redraw_emp import figure
from tow_woc_big import Big, embed, horse, fresh, MANE, BAY


def canvas(base, ov):   # the Big sheets draw 10 px per mm
    return round(base[0] * ov * 10), round(base[1] * ov * 10)


def x12(fn):   # drawn on a 8.33 px/mm canvas, scaled to 10
    def draw():
        a = fn()
        grow(a, 1.2, 0, 0); a.w, a.h = round(a.w * 1.2), round(a.h * 1.2)
        return a
    return draw


# ---------------------------------------------------------------- palette: rustic farm colours
HSKIN = pal('#e8b48c', '#a8765a', '#fcd8b8')        # ruddier than the human
CREAM = pal('#e6dcc0', '#a89c7c', '#fbf4de')
BROWN = pal('#8a6238', '#4e3418', '#b88a58')
MOSS = pal('#5e7a3c', '#33481c', '#90ac64')
MUSTARD = pal('#c8a030', '#80600e', '#f0d068')
RUST = pal('#a8522c', '#622410', '#d88458')
SLATE = pal('#5a6e82', '#2e3c4c', '#8aa0b6')
OAT = pal('#c8b080', '#806a3c', '#eadab0')
LOOKS = [(BROWN, CREAM), (MOSS, MUSTARD), (RUST, CREAM), (MUSTARD, BROWN), (SLATE, CREAM), (MOSS, CREAM)]
HAIRS = ['brown', 'blond', 'red', 'black', 'brown', 'blond']
K = 0.86       # a halfling next to a man


def hf(i=0, hat='cap', plate=None, look=None, hair=None, robe=False, cloak=None, beard=False):
    m, s = look or LOOKS[i % len(LOOKS)]
    B = Human(m, s, plate=plate, hat=hat, hair=hair or HAIRS[i % len(HAIRS)], skin=HSKIN, robe=robe, cloak=cloak, beard=beard, slim=1.08)
    B.shield_face, B.shield_rim = [BROWN, MUSTARD, MOSS][i % 3], WOOD
    B.flag = (m, s)
    return B


def small(fn, k=K):
    def draw():
        a = fn()
        grow(a, k, 200, 236)
        return a
    return draw


SHEET = Sheet(os.path.join(HERE, 'token-hal'))
BIGS = Sheet(os.path.join(HERE, 'token-hal-big'))
B20 = (20, 20)
HATS = ['cap', 'none', 'hood', 'cap', 'none', 'hood']


def folk(n=4, hats=HATS, plate=None, offset=0, **kw):
    return [hf(i + offset, hats[(i + offset) % len(hats)], plate, **kw) for i in range(n)]


# ---- special weapons
def sling(B):
    def draw():
        a = Art(); a.shadow()
        B.back(a); B.body(a)
        limb3(a, B, (266, 194), (300, 160), (282, 112))
        fist(a, (282, 112), B.fr, B.hand, (0, 1))
        a.line([(282, 112), (330, 80), (356, 118), (322, 150), (282, 112)], 4, '#5a4a30', smoothc=True)
        a.blob(ell(356, 118, 12, 12), IRON['b'], IRON['d'], IRON['l'], ink=3)
        left_free(a, B); B.top(a)
        return a
    return draw


def hive(B, role=None):
    """A beekeeper: veiled hat, a straw skep held up to throw, bees about it."""
    def draw():
        a = Art(); a.shadow()
        B.back(a); B.body(a)
        limb3(a, B, (266, 194), (296, 160), (280, 116))
        a.blob(ell(280, 96, 38, 34), MUSTARD['b'], MUSTARD['d'], MUSTARD['l'])
        for r in (14, 26):
            a.line([(280 - r * 1.2, 96 - r * 0.2), (280 + r * 1.2, 96 - r * 0.2)], 4, BROWN['d'])
        a.dot(280, 108, 7, INK)
        for x, y in ((330, 70), (246, 62), (318, 120), (240, 110)):
            a.dot(x, y, 5, YELLOW['b'], ink=2)
        fist(a, (280, 116), B.fr, B.hand, (0, 1))
        left_free(a, B); B.top(a)
        return a
    return draw


def figs(weapon, shield=False, role=None):
    return lambda B: figure(B, weapon, shield, role)


def add_unit(base, looks, kits, size=(400, 400), commands=None, b=B20, flat=False):
    """kits: (suffix, maker(B) -> design fn). The first look is the main picture; the rest are the mix."""
    for suf, mk in kits:
        k = base + suf
        SHEET.add(k, small(mk(looks[0])), b)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', small(mk(L)), b)
    for role, (look, mk) in (commands or {}).items():
        SHEET.add(f'{base}-{role}', small(mk(look, role)), b)


def cmd(look_i, weapon, shield, **kw):
    """command pictures: leader with a sword, standard and musician"""
    return {
        'champion': (hf(look_i, 'cap', STEEL if kw.get('armour') else None), lambda B, r: figure(B, 'sword', shield, 'champion')),
        'standard': (hf(look_i + 1, 'hood'), lambda B, r: figure(B, weapon, False, 'standard')),
        'musician': (hf(look_i + 2, 'none'), lambda B, r: figure(B, weapon, False, 'musician'))}


# ---------------------------------------------------------------- Core: Militia, Archers, Fieldwardens
MIL = folk(4)
add_unit('tow-hal-militia', MIL, [('', figs('sword')), ('-shield', figs('sword', True)), ('-spear', figs('spear')),
                                  ('-spear-shield', figs('spear', True)), ('-flail', figs('flail'))],
         commands=cmd(0, 'sword', True))
ARC = [hf(i, ['hood', 'cap'][i % 2], look=(MOSS, OAT) if i % 2 == 0 else (BROWN, MOSS)) for i in range(4)]
add_unit('tow-hal-archer', ARC, [('', figs('longbow'))], commands=cmd(1, 'longbow', False))
FW = [hf(i, 'cap', look=[(OAT, BROWN), (SLATE, OAT), (BROWN, OAT), (MOSS, OAT)][i % 4]) for i in range(4)]
add_unit('tow-hal-fieldwarden', FW, [('', lambda B: sling(B))], commands=cmd(3, 'sword', False))

# ---------------------------------------------------------------- Special foot
DEP = [hf(i, 'kettle', look=[(SLATE, MUSTARD), (BLUE, CREAM), (SLATE, CREAM), (BLUE, MUSTARD)][i % 4]) for i in range(4)]
add_unit('tow-hal-deputy', DEP, [('', figs('sword')), ('-shield', figs('sword', True)), ('-spear', figs('spear')),
                                 ('-spear-shield', figs('spear', True)), ('-halberd', figs('halberd'))], commands=cmd(0, 'sword', True))
HOUSE = [hf(i, 'hood', robe=True, look=[(RUST, CREAM), (MOSS, CREAM), (MUSTARD, CREAM), (SLATE, CREAM)][i % 4], hair=HAIRS[i]) for i in range(4)]
add_unit('tow-hal-housewife', HOUSE, [('', figs('hammer'))], commands=cmd(2, 'hammer', False))
GK = [hf(i, ['cap', 'hood'][i % 2], look=[(MOSS, BROWN), (BROWN, MOSS), (OAT, MOSS), (MOSS, OAT)][i % 4]) for i in range(4)]
add_unit('tow-hal-gamekeeper', GK, [('', figs('longbow'))], commands={k: v for k, v in cmd(1, 'longbow', False).items() if k != 'standard'})
THIEF = [hf(i, 'hood', look=[(BLACKC, SLATE), (SLATE, BLACKC), (BLACKC, BROWN), (BROWN, BLACKC)][i % 4]) for i in range(4)]
add_unit('tow-hal-thief', THIEF, [('', figs('sword')), ('-paired', figs('knives')), ('-ranged', figs('longbow'))],
         commands={'champion': (hf(5, 'hood', look=(BLACKC, MUSTARD)), lambda B, r: figure(B, 'knives', False, None))})
BEE = [hf(i, 'witch', look=[(CREAM, OAT), (OAT, CREAM), (CREAM, MUSTARD), (OAT, MUSTARD)][i % 4]) for i in range(4)]
add_unit('tow-hal-beekeeper', BEE, [('', lambda B: hive(B))])
CREW = [hf(i, 'cap', look=[(OAT, BROWN), (MOSS, CREAM), (BROWN, OAT)][i % 3]) for i in range(3)]
add_unit('tow-hal-crew', CREW, [('', figs('sword'))])

# ---------------------------------------------------------------- Characters (one picture each; hobilar/swan leaders below)
ELDER = hf(0, 'none', look=(BROWN, OAT), hair='grey', robe=True, beard=True, cloak=MOSS)
SHERIFF = hf(1, 'kettle', plate=STEEL, look=(SLATE, MUSTARD), cloak=BROWN)
SHERIFF_BSB = hf(1, 'kettle', plate=STEEL, look=(SLATE, MUSTARD))
CHEF = hf(2, 'hood', look=(CREAM, RUST), robe=True, hair='red', beard=True)
HERB = hf(3, 'hood', look=(MOSS, CREAM), robe=True, hair='grey', cloak=OAT)
MTHIEF = hf(4, 'hood', look=(BLACKC, PURPLE), plate=None, cloak=BLACKC)
SHEET.add('tow-hal-moot-elder', small(figure(ELDER, 'staff')), B20)
SHEET.add('tow-hal-sheriff', small(figure(SHERIFF, 'sword', True)), B20)
SHEET.add('tow-hal-sheriff-spear', small(figure(SHERIFF, 'spear', True)), B20)
SHEET.add('tow-hal-sheriff-great', small(figure(SHERIFF, 'great')), B20)
SHEET.add('tow-hal-sheriff-bsb', small(figure(SHERIFF_BSB, 'sword', False, 'standard')), B20)
SHEET.add('tow-hal-master-chef', small(figure(CHEF, 'hammer', True)), B20)
SHEET.add('tow-hal-herbalist', small(figure(HERB, 'staff')), B20)
SHEET.add('tow-hal-master-thief', small(figure(MTHIEF, 'knives')), B20)
SPECIAL = {'hisme': hf(1, 'cap', look=(MOSS, MUSTARD), plate=None, cloak=OAT),
           'nicholas': hf(2, 'kettle', plate=STEEL, look=(RUST, CREAM), cloak=RUST),
           'clegg': hf(3, 'none', look=(BROWN, MUSTARD), hair='black', beard=True),
           'ogglethorpe': hf(4, 'kettle', plate=STEEL, look=(BLUE, YELLOW), cloak=BLUE, beard=True),
           'jolly': hf(5, 'cap', look=(MUSTARD, RUST), hair='red', beard=True)}
SHEET.add('tow-hal-hisme', small(figure(SPECIAL['hisme'], 'sword')), B20)
SHEET.add('tow-hal-nicholas', small(figure(SPECIAL['nicholas'], 'sword', True)), B20)
SHEET.add('tow-hal-clegg', small(figure(SPECIAL['clegg'], 'great')), B20)
SHEET.add('tow-hal-ogglethorpe', small(figure(SPECIAL['ogglethorpe'], 'sword', True)), B20)
SHEET.add('tow-hal-jolly', small(figure(SPECIAL['jolly'], 'hammer')), B20)


# ---------------------------------------------------------------- mounted: Farm Animals (ponies), Giant Swans
PONY = [BAY, pal('#a8a49c', '#68645c', '#d8d4cc'), pal('#c8a070', '#7a5a34', '#ecc898'), pal('#5a4030', '#2a1a10', '#7a5a46')]
PONYMANE = [MANE, pal('#d8d4cc', '#908c84', '#ffffff'), pal('#f0e2c0', '#a8946a', '#fffaea'), MANE]
HC = (333, 667)    # 25 x 50 mm x 1.6


def rider_on(a, B, weapon, shield, role, cx, cy, k):
    B.nolegs = True
    f = figure(B, weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


def pony(a, cx, top, k, coat, mane):
    h = fresh(400, 800, a)
    horse(h, coat, mane)
    embed(a, h, cx, top, 200, 60, k)


def hobilar(weapon='sword', shield=True, role=None, i=0, look=None):
    def draw():
        a = Big(333, 667)
        a.shadow(167, 340, 66, 200)
        pony(a, 167, 60, 0.8, PONY[i % 4], PONYMANE[i % 4])
        B = look or hf(i, ['cap', 'none', 'hood'][i % 3])
        rider_on(a, B, weapon, shield, role, 167, 300, 0.62)
        if weapon == 'spear':   # a light lance, couched
            a.tube([(100, 230), (84, 560)], 9, WOOD['b'], WOOD['d'], WOOD['l'])
            a.blob([(78, 548), (84, 580, 1), (90, 548)], STEEL['b'], STEEL['d'], STEEL['l'], sharp=True, ink=3)
        return a
    return draw


def add_big(key, fn, base, ov, vs=()):
    BIGS.add(key, fn, base, ov, canvas(base, ov))
    for j, v in enumerate(vs, 1):
        BIGS.add(f'{key}#v{j}', v, base, ov, canvas(base, ov))


HB = (25, 50)
for suf, w, sh in (('', 'sword', True), ('-spear', 'spear', True), ('-ranged', 'longbow', False)):
    add_big('tow-hal-hobilar' + suf, x12(hobilar(w, sh, None, 0)), HB, 1.6, [x12(hobilar(w, sh, None, i)) for i in (1, 2, 3)])
add_big('tow-hal-hobilar-champion', x12(hobilar('sword', True, 'champion', 2, hf(5, 'kettle', STEEL))), HB, 1.6)
add_big('tow-hal-hobilar-standard', x12(hobilar('sword', False, 'standard', 1)), HB, 1.6)
add_big('tow-hal-hobilar-musician', x12(hobilar('sword', False, 'musician', 3)), HB, 1.6)
add_big('tow-hal-gabbo', x12(hobilar('longbow', False, None, 1, hf(1, 'hood', look=(MOSS, MUSTARD), cloak=OAT))), HB, 1.6)

SW = (40, 40)
SWAN = pal('#f2f0ea', '#a8a49c', '#ffffff')


def swan(a, cx=266, cy=250):
    for s in (-1, 1):    # the wings, spread back and out
        a.blob([(cx + s * 50, cy - 40), (cx + s * 150, cy - 60), (cx + s * 236, cy - 100, 1), (cx + s * 220, cy - 20), (cx + s * 190, cy + 30),
                (cx + s * 110, cy + 60), (cx + s * 50, cy + 40)], SWAN['b'], SWAN['d'], SWAN['l'])
        for t in range(4):
            a.line([(cx + s * (80 + t * 36), cy - 20 - t * 8), (cx + s * (110 + t * 34), cy + 16 - t * 8)], 4, SWAN['d'])
    a.blob([(cx - 24, cy - 170), (cx, cy - 120), (cx + 24, cy - 170, 1), (cx + 34, cy - 100), (cx - 34, cy - 100)], SWAN['b'], SWAN['d'], SWAN['l'])   # tail
    a.blob(ell(cx, cy, 68, 112, 16), SWAN['b'], SWAN['d'], SWAN['l'])
    a.tube([(cx, cy + 90), (cx + 24, cy + 160), (cx - 6, cy + 210), (cx, cy + 236)], 30, SWAN['b'], SWAN['d'], SWAN['l'], smoothc=True)
    a.blob(ell(cx, cy + 244, 20, 24, 10), SWAN['b'], SWAN['d'], SWAN['l'])
    a.blob([(cx - 12, cy + 254), (cx, cy + 290, 1), (cx + 12, cy + 254)], pal('#e88a2a', '#a04a0a', '#ffc070')['b'], '#a04a0a', None, sharp=True, ink=3)
    a.dot(cx - 9, cy + 244, 3.5, INK); a.dot(cx + 9, cy + 244, 3.5, INK)


def swan_rider(weapon='sword', shield=False, role=None, i=0, look=None, bow=False):
    def draw():
        a = Big(533, 533)
        a.shadow(266, 280, 160, 190)
        swan(a)
        B = look or hf(i, ['cap', 'hood', 'none'][i % 3], plate=STEEL if i == 4 else None)
        rider_on(a, B, weapon, shield, role, 266, 270, 0.68)
        if weapon == 'spear':
            a.tube([(206, 230), (190, 470)], 8, WOOD['b'], WOOD['d'], WOOD['l'])
            a.blob([(184, 462), (190, 490, 1), (196, 462)], STEEL['b'], STEEL['d'], STEEL['l'], sharp=True, ink=3)
        return a
    return draw


for suf, w, sh in (('', 'sword', False), ('-spear', 'spear', False), ('-ranged', 'longbow', False)):
    add_big('tow-hal-swan-rider' + suf, x12(swan_rider(w, sh, None, 0)), SW, 1.6, [x12(swan_rider(w, sh, None, i)) for i in (1, 2, 3)])
add_big('tow-hal-swan-rider-champion', x12(swan_rider('sword', False, 'champion', 4)), SW, 1.6)
add_big('tow-hal-swan-rider-standard', x12(swan_rider('sword', False, 'standard', 1)), SW, 1.6)
add_big('tow-hal-swan-rider-musician', x12(swan_rider('sword', False, 'musician', 2)), SW, 1.6)


# ---------------------------------------------------------------- farm machines (650 px = 50 mm x 1.3)
def farmer(a, i, x, y, k=0.62, weapon='sword', role=None):
    rider_on(a, hf(i, 'cap', look=[(OAT, BROWN), (MOSS, CREAM), (BROWN, OAT)][i % 3]), weapon, False, role, x, y, k)


def blade_bar(a, cx, y, half, p=STEEL):
    a.tube([(cx - half, y), (cx + half, y)], 14, p['b'], p['d'], p['l'])
    for x in range(-half + 10, half, 36):
        a.blob([(cx + x, y), (cx + x + 14, y + 40, 1), (cx + x + 28, y)], p['b'], p['d'], p['l'], sharp=True, ink=3)


def reaper(flail=False):
    def draw():
        a = Big(650, 975)
        cx = 325
        a.shadow(cx, 500, 250, 410)
        a.tube([(cx, 560), (cx, 720)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
        for dx in (-70, 70):
            pony(a, cx + dx, 640, 0.5, PONY[1 if dx < 0 else 0], PONYMANE[1 if dx < 0 else 0])
        for s in (-1, 1):
            M.spoked_wheel(a, cx + s * 205, 330, 96, 36, WOOD, IRON)
        a.tube([(cx - 205, 330), (cx + 205, 330)], 18, IRON['b'], IRON['d'], IRON['l'])
        a.blob([(cx - 170, 180), (cx + 170, 180), (cx + 150, 560), (cx - 150, 560)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)   # the frame
        a.blob([(cx - 140, 200), (cx + 140, 200), (cx + 124, 540), (cx - 124, 540)], OAT['b'], OAT['d'], OAT['l'], sharp=True)       # the cut sheaves
        for y in range(230, 530, 34):
            a.line([(cx - 130, y), (cx + 130, y + 6)], 5, OAT['d'])
        a.tube([(cx - 180, 600), (cx + 180, 600)], 28, WOOD['b'], WOOD['d'], WOOD['l'])   # the reel across the front
        for x in range(-170, 180, 34):
            a.line([(cx + x, 586), (cx + x + 8, 640)], 8, BROWN['b'])
        blade_bar(a, cx, 660, 230)
        farmer(a, 0, cx - 60, 330); farmer(a, 1, cx + 60, 440)
        if flail:   # flails across the frame
            for s in (-1, 1):
                a.tube([(cx + s * 120, 250), (cx + s * 40, 150)], 8, WOOD['b'], WOOD['d'], WOOD['l'])
                a.blob(ell(cx + s * 34, 142, 14, 14), IRON['b'], IRON['d'], IRON['l'], ink=3)
        return a
    return draw


def shearer(flail=False):
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 260, 520)
        a.tube([(cx, 800), (cx, 1020)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
        for dx, j in ((-90, 1), (90, 0)):
            pony(a, cx + dx, 840, 0.55, PONY[j], PONYMANE[j])
        for y in (300, 620):
            for s in (-1, 1):
                M.spoked_wheel(a, cx + s * 205, y, 90, 36, WOOD, IRON)
            a.tube([(cx - 205, y), (cx + 205, y)], 18, IRON['b'], IRON['d'], IRON['l'])
        for s in (-1, 1):   # scythes standing out from the wheels
            for y in (300, 620):
                a.blob([(cx + s * 250, y - 8), (cx + s * 330, y - 70), (cx + s * 380, y - 20, 1), (cx + s * 330, y - 30), (cx + s * 250, y + 8)],
                       STEEL['b'], STEEL['d'], STEEL['l'], sharp=True, ink=3)
        a.blob([(cx - 170, 160), (cx + 170, 160), (cx + 150, 780), (cx - 150, 780)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
        a.blob([(cx - 140, 190), (cx + 140, 190), (cx + 124, 750), (cx - 124, 750)], OAT['b'], OAT['d'], OAT['l'], sharp=True)
        for y in range(220, 740, 36):
            a.line([(cx - 130, y), (cx + 130, y + 6)], 5, OAT['d'])
        a.tube([(cx - 180, 830), (cx + 180, 830)], 28, WOOD['b'], WOOD['d'], WOOD['l'])
        blade_bar(a, cx, 870, 240)
        for i, (x, y) in enumerate(((cx - 70, 300), (cx + 70, 470), (cx - 60, 640))):
            farmer(a, i, x, y)
        return a
    return draw


def chuck_wagon():
    a = Big(650, 975)
    cx = 325
    a.shadow(cx, 500, 250, 410)
    a.tube([(cx, 600), (cx, 780)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
    pony(a, cx, 640, 0.6, PONY[2], PONYMANE[2])
    for y in (260, 460):
        for s in (-1, 1):
            M.spoked_wheel(a, cx + s * 200, y, 84, 34, WOOD, IRON)
    a.blob([(cx - 165, 150), (cx + 165, 150), (cx + 165, 590), (cx - 165, 590)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
    a.blob([(cx - 140, 180), (cx + 140, 180), (cx + 140, 440), (cx - 140, 440)], CREAM['b'], CREAM['d'], CREAM['l'], sharp=True)   # the canvas tilt
    for y in range(200, 440, 40):
        a.line([(cx - 140, y), (cx + 140, y)], 5, CREAM['d'])
    a.line([(cx, 180), (cx, 440)], 6, CREAM['d'])
    a.blob(ell(cx + 70, 270, 52, 52), IRON['b'], IRON['d'], IRON['l'])      # the great pot on the back
    a.blob(ell(cx + 70, 270, 40, 40), RUST['b'], RUST['d'], RUST['l'], ink=2)
    a.tube([(cx + 70, 270), (cx + 110, 210)], 10, WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob([(cx - 150, 460), (cx + 150, 460), (cx + 150, 580), (cx - 150, 580)], BROWN['b'], BROWN['d'], BROWN['l'], sharp=True)   # the bench
    for i, x in enumerate((cx - 90, cx, cx + 90)):
        farmer(a, i, x, 500, 0.6)
    for x in (cx - 80, cx - 30):
        M.keg(a, x, 330, 30, WOOD, IRON)
    return a


def hot_pot():
    a = Big(650, 650)
    cx = 325
    a.shadow(cx, 340, 230, 250)
    for s in (-1, 1):
        M.spoked_wheel(a, cx + s * 200, 330, 100, 36, WOOD, IRON)
    a.tube([(cx - 200, 330), (cx + 200, 330)], 18, IRON['b'], IRON['d'], IRON['l'])
    a.blob([(cx - 160, 150), (cx + 160, 150), (cx + 160, 520), (cx - 160, 520)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
    a.tube([(cx, 470), (cx, 190)], 30, WOOD['b'], WOOD['d'], WOOD['l'])   # the throwing arm, laid back
    a.blob(ell(cx, 200, 100, 96, 16), IRON['b'], IRON['d'], IRON['l'])    # the great pot in its cradle
    a.blob(ell(cx, 200, 80, 76, 16), BLACKC['d'], '#000', None, ink=3)
    a.blob(ell(cx, 196, 66, 62, 16), MUSTARD['b'], RUST['d'], MUSTARD['l'], ink=2)   # the stew
    for x, y in ((-20, -10), (24, 10), (0, 30), (-30, 24)):
        a.dot(cx + x, 196 + y, 7, MOSS['b'], ink=2)
    for s in (-1, 1):
        a.tube([(cx + s * 100, 200), (cx + s * 130, 240)], 14, IRON['b'], IRON['d'], IRON['l'])
    a.tube([(cx - 150, 470), (cx + 150, 470)], 24, WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob([(cx - 20, 500), (cx + 20, 500), (cx + 40, 600), (cx - 40, 600)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)   # trail
    return a


def fireworks_cart():
    a = Big(650, 650)
    cx = 325
    a.shadow(cx, 340, 230, 250)
    for s in (-1, 1):
        M.spoked_wheel(a, cx + s * 200, 340, 96, 36, WOOD, IRON)
    a.tube([(cx - 200, 340), (cx + 200, 340)], 18, IRON['b'], IRON['d'], IRON['l'])
    a.blob([(cx - 160, 160), (cx + 160, 160), (cx + 160, 500), (cx - 160, 500)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
    a.blob([(cx - 138, 184), (cx + 138, 184), (cx + 138, 476), (cx - 138, 476)], BROWN['d'], '#2a1a0a', BROWN['b'], sharp=True)
    cols = [RED, YELLOW, BLUE, GREENC, PURPLE, RED]
    for i in range(6):
        x = cx - 110 + i * 44
        c = cols[i]
        a.tube([(x, 220), (x, 440)], 30, c['b'], c['d'], c['l'])
        a.blob([(x - 15, 440), (x, 478, 1), (x + 15, 440)], c['d'], '#2a1a0a', None, sharp=True, ink=3)
        a.line([(x, 220), (x + 8, 190), (x - 4, 168)], 4, '#3a2a1a', smoothc=True)
    a.tube([(cx - 150, 500), (cx, 600), (cx + 150, 500)], 20, WOOD['b'], WOOD['d'], WOOD['l'])
    return a


add_big('tow-hal-reaper', reaper(), (50, 75), 1.3)
add_big('tow-hal-reaper-flail', reaper(True), (50, 75), 1.3)
add_big('tow-hal-shearer', shearer(), (50, 100), 1.3)
add_big('tow-hal-shearer-flail', shearer(True), (50, 100), 1.3)
add_big('tow-hal-chuck-wagon', lambda: chuck_wagon(), (50, 75), 1.3)
add_big('tow-hal-hot-pot', lambda: hot_pot(), (50, 50), 1.3)
add_big('tow-hal-fireworks-cart', lambda: fireworks_cart(), (50, 50), 1.3)

import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('hal', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
