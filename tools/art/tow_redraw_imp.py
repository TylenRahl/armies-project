# THE EMPIRE, the gaps (Armies Project 9th edition) as TOKENS, prefix imp. Draws what tow_redraw_emp.py /
# tow_emp_big.py (prefix emp) left as borrowed stand-ins: the Masters of the Knightly Orders, Free Company Militia,
# Demilancers, Foot Knights, Huntsmen, the Empire's Dwarfs and Ogres, the Light Engine, the Storm Engine and
# the named characters (Emperor, Imperial Champion, Wolf Count, Hunter Count, Eastern Count,
# Mad Count, Master Huntsman, Count Champion, Gold Wizard, Death Sorceress, Grand Theogonist, Pious Emperor
# the Pious, Outlaw Captain, Veteran General, Blacksmith Champion, Grand Matriarch, Ironside Captain). Also the characters on the
# mounts they buy: Pegasus (generals, wizards, Emperor), Emperor Griffon, Quicksilver, the Carmine Dragon, the Luminark
# and Hurricanum with a Wizard Lord, the War Altar (Arch Lector, Grand Theogonist), the War Altar of Wolffather (Emil),
# and the named characters on their warhorses (Daisy, White Steed...).
# Same human figure, palettes and horses as emp (imported). Every key is tow-imp-<entry id>[-<mount>].
#
#   python3 tools/art/tow_redraw_imp.py svg ; tools/art/token-svg/shot.sh tools/art/token-imp <h>
#   python3 tools/art/tow_redraw_imp.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-imp-big <h>
#   python3 tools/art/tow_redraw.py write imp
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, local, limb, fist, haft, sword, spear, round_shield, shape_shield,
                           INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_svg4 import RH, LH, bow_front, great_axe_front, halberd_front
from tow_token_lib import Sheet
from tow_humans import (Human, SKIN, WHITE, BLACKC, BLUE, YELLOW, GREENC, PURPLE, STEEL, HAIR, limb3, right_sword, left_free, left_shield,
                        back_shield, right_spear, both_front, greatsword_front, gun, pistols, warhammer, horn, flag)
from tow_woc_big import Big, embed, fresh, horse, wings, MANE, BAY
import tow_woc_big as WB
import tow_emp_big as EB
import tow_machines as M
from tow_redraw_emp import figure, greathammer

SHEET = Sheet(os.path.join(HERE, 'token-imp'))
BIGS = Sheet(os.path.join(HERE, 'token-imp-big'))
PX = 10
S25 = (25, 25)

# ---------------------------------------------------------------- colours
ERMINE = pal('#f2eee6', '#b0aaa0', '#ffffff')
GILT = pal('#e2b440', '#97701a', '#fff0a0')
PALEG = pal('#f0d878', '#a8902e', '#fff6c8')
CRIM = pal('#a01e24', '#520a0e', '#d8545a')
DCRIM = pal('#6a1218', '#30060a', '#a8404a')
AMETH = pal('#5a3a7a', '#2a163e', '#9070b4')
GREENH = pal('#4a6a2a', '#243a12', '#7e9e58')
BROWNC = pal('#7a5a3a', '#3e2a16', '#a8845e')
TAN = pal('#a8885a', '#62482a', '#d4b484')
DRAB = pal('#7a7a5a', '#40402c', '#a8a884')
WOLF = pal('#d8d8d4', '#8a8a86', '#ffffff')
GREYW = pal('#9a9a96', '#5a5a56', '#c8c8c4')
HAWK = pal('#8a6034', '#46300e', '#c09060')
LIGHT = pal('#fff8d0', '#d8c070', '#ffffff')
SKY = pal('#2a4a9a', '#12224e', '#6a8ad8')
FIREP = pal('#ff9a2a', '#c0420a', '#ffe08a')
FLAME = pal('#e8f4ff', '#8ab0d8', '#ffffff')   # Wolffather's white flame


def recol(B, up=None, fore=None):
    if up:
        B.up = up
    if fore:
        B.fore = fore
    return B


def H(main=RED, second=WHITE, **kw):
    return Human(main, second, **kw)


# ---------------------------------------------------------------- arms and weapons not in tow_humans
def left_sword(a, B, L=100):
    Hh = (300, 284)
    limb3(a, B, (266, 194), (306, 238), Hh)
    sword(a, Hh, unit((0.2, 1)), L, METAL, guard=BRASS)
    fist(a, Hh, B.fr, B.hand, (0, 1))


def left_hammer(a, B, size=1.0):
    Hh = (302, 286)
    limb3(a, B, (266, 194), (308, 238), Hh)
    uu = unit((0.15, 1))
    haft(a, add(Hh, uu, -24), add(Hh, uu, 80 * size), 11, WOOD)
    f = local(add(Hh, uu, 80 * size), uu, 1)
    a.blob([(*f(-16, -30 * size), 1), (*f(16, -30 * size), 1), (*f(16, 30 * size), 1), (*f(-16, 30 * size), 1)], GOLD['b'], GOLD['d'], GOLD['l'], sharp=True)
    fist(a, Hh, B.fr, B.hand, (0, 1))


def left_pistol(a, B):
    Hh = (292, 280)
    limb3(a, B, (266, 194), (302, 232), Hh)
    u = unit((0.15, 1))
    a.tube([add(Hh, u, -6), add(Hh, u, 46)], 8, IRON['b'], IRON['d'], IRON['l'])
    a.blob(ell(*add(Hh, u, -10), 9, 7), WOOD['b'], WOOD['d'], None, ink=3)
    fist(a, Hh, B.fr, B.hand, (0, 1))


def staff_l(a, B, top=(316, 120), foot=(330, 360), head=None):
    """a staff in the LEFT hand, standing upright beside the figure; head(a, x, y) draws its top (forward end)."""
    Hh = (318, 262)
    limb3(a, B, (266, 194), (306, 226), Hh)
    haft(a, top, foot, 10, WOOD)
    if head:
        head(a, *foot)
    fist(a, Hh, B.fr, B.hand, (0, 1))


def staff_r(a, B, head=None, foot=(78, 356)):
    limb3(a, B, (134, 194), (96, 226), (84, 270))
    haft(a, (88, 150), foot, 10, WOOD)
    if head:
        head(a, *foot)
    fist(a, (84, 270), B.fr, B.hand, (0, 1))


def orb(p):
    return lambda a, x, y: a.blob(ell(x, y + 8, 18, 18), p['b'], p['d'], p['l'])


def book(a, x=290, y=300):
    a.blob([(x - 26, y - 18), (x + 18, y - 26), (x + 24, y + 12), (x - 20, y + 20)], pal('#7a3a2a', '#3a1a10', '#a85a44')['b'], '#3a1a10', None, ink=4)
    a.line([(x - 4, y - 22), (x + 2, y + 16)], 3, GOLD['b'])


def longbow(a, B):
    limb3(a, B, (266, 194), (272, 262), (210, 322))
    limb3(a, B, (134, 194), (130, 250), (184, 262), gaunt=False)
    bow_front(a)
    fist(a, (210, 322), B.fr, B.hand, (0, 1)); fist(a, (184, 262), B.fr, B.hand, (1, 0))


def long_rifle(a, B):
    """Ironside Captain's Highland long rifle: a very long barrel and a brass telescope on top."""
    limb3(a, B, (134, 194), (130, 246), (174, 262))
    limb3(a, B, (266, 194), (246, 262), (166, 322))
    a.tube([(176, 236), (168, 300)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
    a.tube([(168, 296), (156, 394)], 9, IRON['b'], IRON['d'], IRON['l'])
    a.tube([(184, 252), (178, 312)], 9, BRASS['b'], BRASS['d'], BRASS['l'])   # the telescope
    a.dot(178, 314, 4.5, '#8ad0ff', ink=2)
    a.blob(ell(156, 394, 7, 5), '#0b0b0b', '#000', None, ink=3)
    fist(a, (174, 262), B.fr, B.hand, (0, 1)); fist(a, (166, 322), B.fr, B.hand, (0, 1))


def runeblade(a, B, L=118):
    """a long sword with a gilt rune-etched blade (the Elector Counts' Runeblades)"""
    Hh = (100, 284)
    limb3(a, B, (134, 194), (94, 238), Hh)
    sword(a, Hh, unit((-0.2, 1)), L, pal('#d8e0ea', '#7a8492', '#ffffff'), guard=GOLD, w=10)
    u = unit((-0.2, 1))
    for f in (0.35, 0.55, 0.75):
        a.line([add(Hh, u, L * f), add(Hh, u, L * f + 8)], 3, GOLD['d'])
    fist(a, Hh, B.fr, B.hand, (0, 1))


def the_founder_hammer(a, B, Hh=(98, 288)):
    """the Founder Hammer, the Skull-splitter: a great dwarf-forged hammer, a big square gold head"""
    limb3(a, B, (134, 194), (92, 238), Hh)
    uu = unit((-0.12, 1))
    haft(a, add(Hh, uu, -30), add(Hh, uu, 92), 13, WOOD, wraps=(0.2,))
    f = local(add(Hh, uu, 92), uu, 1)
    a.blob([(*f(-24, -42), 1), (*f(24, -42), 1), (*f(24, 42), 1), (*f(-24, 42), 1)], GILT['b'], GILT['d'], GILT['l'], sharp=True)
    a.blob([(*f(-10, -18), 1), (*f(10, -18), 1), (*f(10, 18), 1), (*f(-10, 18), 1)], STEEL['b'], STEEL['d'], STEEL['l'], sharp=True, ink=2)
    fist(a, Hh, B.fr, B.hand, (0, 1))


def comet(a, x, y, k=1.0, p=GILT):
    """Founder's twin-tailed comet: a gold star with two tails streaming back"""
    for s in (-1, 1):
        a.blob([(x - 8 * k, y), (x + s * 26 * k, y - 46 * k, 1), (x + s * 8 * k, y - 4 * k), (x + 8 * k, y)], p['b'], p['d'], p['l'])
    a.blob(ell(x, y + 4 * k, 14 * k, 14 * k), p['b'], p['d'], p['l'])


def ermine_cloak(a, B):
    T.cloak(a, [(126, 178), (200, 148), (274, 178), (290, 270, 1), (244, 250), (200, 282, 1), (156, 250), (110, 270, 1)], CRIM)
    a.blob([(130, 176), (200, 152), (270, 176), (262, 200), (200, 186), (138, 200)], ERMINE['b'], ERMINE['d'], ERMINE['l'])
    for x, y in ((150, 184), (176, 174), (224, 174), (250, 184), (200, 168)):
        a.blob([(x - 3, y - 4), (x + 3, y - 4), (x, y + 6, 1)], INK, INK, None, ink=0)


def pelt(a, p=WOLF, head=True):
    """a wolf pelt over head and shoulders, ears up"""
    a.blob([(146, 172), (200, 148), (254, 172), (250, 206), (200, 190), (150, 206)], p['b'], p['d'], p['l'])
    if head:
        for s in (-1, 1):
            a.blob([(200 + s * 12, 150), (200 + s * 26, 124, 1), (200 + s * 32, 154)], p['b'], p['d'], None, ink=4)
        a.blob(ell(200, 160, 26, 20), p['b'], p['d'], p['l'], ink=3)


def crown(a, x=200, y=178, r=30, p=GILT, gems=True):
    pts = []
    for i in range(10):
        t = math.radians(i * 36)
        rr = r if i % 2 == 0 else r * 0.78
        pts.append((x + math.cos(t) * rr, y + math.sin(t) * rr, i % 2 == 0))
    a.blob([(px, py, 1) if s else (px, py) for px, py, s in pts], p['b'], p['d'], p['l'])
    a.blob(ell(x, y, r * 0.62, r * 0.6, 12), CRIM['b'], CRIM['d'], CRIM['l'], ink=3)
    if gems:
        for i in range(5):
            t = math.radians(i * 72)
            a.dot(x + math.cos(t) * r * 0.86, y + math.sin(t) * r * 0.86, 3.5, '#3ab0ff', ink=1)


def laurel(a, x=200, y=182, r=30):
    for s in (-1, 1):
        for i in range(5):
            t = math.radians(110 + i * 26) if s < 0 else math.radians(70 - i * 26)
            px, py = x + math.cos(t) * r, y - math.sin(t) * r * 0.9
            a.blob(ell(px, py, 8, 5, 8, math.degrees(t) + 90), GILT['b'], GILT['d'], None, ink=2)


def wide_hat(a, B, p, plumes, x=200, y=182, r=34):
    a.blob(ell(x, y - r * 0.05, r * 1.4, r * 1.25, 18), p['b'], p['d'], p['l'])
    a.blob(ell(x, y - r * 0.1, r * 0.66, r * 0.6, 14), p['b'], p['d'], p['l'], ink=4)
    for i, pl in enumerate(plumes):
        dx = (i - (len(plumes) - 1) / 2) * 16
        a.blob([(x + dx - 6, y - r * 0.3), (x + dx + 18, y - r * 1.2), (x + dx + 8, y - r * 2.0, 1), (x + dx - 8, y - r * 1.1)], pl['b'], pl['d'], pl['l'])


# ---------------------------------------------------------------- the figure builder: a body, its arms, its extras
def pic(B, act, back=None, after=None, pre=None):
    """-> draw(): shadow, back (cloak), pre, body, act(a, B) (arms and weapons), B.top (shoulders, head), after(a)."""
    def draw():
        a = Art(); a.shadow()
        B.back(a)
        if back:
            back(a, B)
        B.body(a)
        if pre:
            pre(a, B)
        act(a, B)
        B.top(a)
        if after:
            after(a, B)
        return a
    return draw


CH = {}   # entry id -> (B, draw) for every character drawn on foot (the riders reuse them)


def char(eid, B, act, back=None, after=None, pre=None):
    f = pic(B, act, back, after, pre)
    CH[eid] = (B, f)
    SHEET.add(f'tow-imp-{eid}', f, S25)


# ---- Masters of the Knightly Orders
def gm_after(a, B):
    laurel(a, 200, 184, 34)


GM = H(STEEL, RED, plate=STEEL, hat='sallet', plume=RED, cloak=CRIM, slim=1.1, beard=True)
GM.gaunt = GILT
char('masters-of-the-knightly-orders-grand-master', GM, lambda a, B: both_front(a, B, lambda: greatsword_front(a)), after=gm_after)
CMR = H(STEEL, WHITE, plate=STEEL, hat='sallet', plume=WHITE, cloak=BLACKC, slim=1.06)
CMR.shield_face, CMR.shield_rim = RED, GILT


def cm_act(a, B):
    warhammer(a, B, size=1.05)   # a cavalry hammer
    left_shield(a, B, heater=True)
    a.line([(279, 244), (281, 320)], 8, WHITE['b']); a.line([(250, 270), (314, 266)], 8, WHITE['b'])   # the order's cross


char('masters-of-the-knightly-orders-chapter-master', CMR, cm_act)

# ---- named characters
# Emperor: gilded plate, the ermine-trimmed Imperial cloak, the Imperial crown, Dragon Tooth (a runeblade) and the Silver Seal
KF = H(PURPLE, GOLD, plate=GILT, hat='none', hair='brown', beard=False, slim=1.12)
KF.gaunt = GILT
KF.shield_face, KF.shield_rim = CRIM, GILT


def kf_act(a, B):
    runeblade(a, B, 124)
    limb3(a, B, (266, 194), (302, 240), (284, 280))
    a.blob(ell(284, 292, 16, 14), STEEL['b'], STEEL['d'], STEEL['l'])   # the Silver Seal (a silver amulet in hand)
    a.dot(284, 292, 6, GILT['b'], ink=2)
    fist(a, (284, 280), B.fr, B.hand, (0, 1))


char('emperor', KF, kf_act, back=lambda a, B: ermine_cloak(a, B), after=lambda a, B: crown(a, 200, 176, 30))

# Imperial Champion: black plate, the Emperor's Champion: the Sword of Justice and the Emperor's banner
LS = H(BLACKC, RED, plate=BLACKC, hat='sallet', plume=RED, cloak=None, slim=1.12, beard=True)
LS.gaunt = BLACKC


def ls_back(a, B):
    flag(a, CRIM, GILT, (262, 176), (300, 22))


def ls_act(a, B):
    runeblade(a, B, 128)
    left_free(a, B)


def ls_after(a, B):
    a.line([(200 - 30, 160), (200 + 30, 160)], 5, GILT['b'])


char('imperial-champion', LS, ls_act, back=ls_back, after=ls_after)

# Wolf Count: Wolfland blue and white, the Elector of Wolf City under a white wolf pelt, runeblade and shield
BT = H(BLUE, WHITE, plate=STEEL, hat='none', hair='black', beard=True, slim=1.15)
BT.shield_face, BT.shield_rim = BLUE, STEEL


def bt_act(a, B):
    runeblade(a, B)
    left_shield(a, B)
    a.line([(258, 276), (302, 276)], 6, WHITE['b'])


char('wolf-count', BT, bt_act, after=lambda a, B: pelt(a, WOLF))

# Hunter Count: Highland green and red, the hunting elector, his hawk on his left wrist
AL = H(GREENC, RED, plate=STEEL, hat='cap', hair='brown', beard=True, plume=RED, slim=1.08, cloak=GREENH)


def hawk(a, x, y, k=1.0):
    a.tube([(x, y - 30 * k), (x + 2, y + 22 * k)], 14 * k, HAWK['d'], '#2a1808')   # the tail, back along the arm
    for s in (-1, 1):
        a.blob([(x, y), (x + s * 34 * k, y - 18 * k, 1), (x + s * 30 * k, y + 4 * k), (x + s * 8, y + 14 * k)], HAWK['b'], HAWK['d'], HAWK['l'])
    a.blob(ell(x, y, 16 * k, 20 * k), HAWK['b'], HAWK['d'], HAWK['l'])
    a.blob(ell(x, y + 20 * k, 10 * k, 10 * k), HAWK['l'], HAWK['d'], None, ink=3)
    a.blob([(x - 4, y + 28 * k), (x, y + 38 * k, 1), (x + 4, y + 28 * k)], GOLD['b'], GOLD['d'], None, sharp=True, ink=2)


def al_act(a, B):
    runeblade(a, B)
    limb3(a, B, (266, 194), (316, 222), (318, 264))
    fist(a, (318, 264), B.fr, LEATH, (0, 1))
    hawk(a, 320, 272, 1.1)


char('hunter-count', AL, al_act)

# Eastern Count: Eastland black and white checks, the Eastland bull's horns on his helm, runeblade and shield
VR = H(BLACKC, WHITE, plate=STEEL, hat='kettle', hair='blond', beard=True, slim=1.12, cloak=FUR)
VR.shield_face, VR.shield_rim = BLACKC, WHITE


def vr_act(a, B):
    runeblade(a, B)
    left_shield(a, B)
    for x, y in ((264, 262), (296, 290), (264, 300), (296, 252)):
        a.blob([(x - 9, y - 9), (x + 9, y - 9), (x + 9, y + 9), (x - 9, y + 9)], WHITE['b'], WHITE['d'], None, sharp=True, ink=2)


def bull_horns(a, B):
    for s in (-1, 1):
        a.tube([(200 + s * 26, 176), (200 + s * 60, 160), (200 + s * 76, 128)], 13, BONE['b'], BONE['d'], BONE['l'], smoothc=True)


char('eastern-count', VR, vr_act, after=bull_horns)

# Mad Count: Southland yellow and black, the Mad Count: wild hair, a huge feathered hat, runeblade drawn
ML = H(YELLOW, BLACKC, plate=STEEL, hat='none', hair='red', beard=True, slim=1.06, cloak=BLACKC)


def ml_act(a, B):
    runeblade(a, B, 120)
    limb3(a, B, (266, 194), (316, 226), (330, 196))   # the other arm flung out wide
    fist(a, (330, 196), B.fr, B.hand, (1, 0))


char('mad-count', ML, ml_act, after=lambda a, B: wide_hat(a, B, YELLOW, [BLACKC, YELLOW, WHITE]))

# Master Huntsman: the Huntsmarshal, green and brown, a bear-fur cloak, the Amber Bow
MW = H(GREENH, BROWNC, hat='hood', hair='brown', beard=True, slim=1.04, cloak=FUR)
MW.main = GREENH


def mw_act(a, B):
    longbow(a, B)
    a.tube([(240, 150), (276, 236)], 16, LEATH['b'], LEATH['d'])   # the quiver on his back
    for dx in (0, 8, -6):
        a.line([(244 + dx, 146), (238 + dx, 130)], 3, '#e8e2d0')


char('master-huntsman', MW, mw_act)

# Count Champion: the Hand of Judgement: red and black plate, a pistol and his sword
TB = H(CRIM, BLACKC, plate=STEEL, hat='sallet', plume=BLACKC, slim=1.1, beard=True, cloak=DCRIM)


def tb_act(a, B):
    runeblade(a, B, 106)
    left_pistol(a, B)


char('count-champion', TB, tb_act)

# Gold Wizard: the Supreme Patriarch: gold robes, a gold mask, the Staff of Volans; Al-kahest glows in his hand
BG = H(GILT, PALEG, hat='hood', hair='grey', robe=True, cloak=GILT, slim=1.0)
BG.main = GILT


def bg_act(a, B):
    staff_r(a, B, orb(GILT))
    limb3(a, B, (266, 194), (302, 236), (290, 280))
    a.blob(ell(292, 300, 20, 16), pal('#c8d0d8', '#7a828a', '#ffffff')['b'], '#7a828a', '#ffffff')   # quicksilver
    fist(a, (290, 280), 16, SKIN, (0, 1))


def bg_after(a, B):
    a.blob(ell(200, 202, 22, 16, 12), GILT['l'], GILT['d'], None, ink=3)   # the golden mask
    for s in (-1, 1):
        a.dot(200 + s * 8, 204, 3, INK)


char('gold-wizard', BG, bg_act, after=bg_after)

# Death Sorceress: the Amethyst Matriarch: purple and black, long white hair, a scythe-staff with a skull
EV = H(AMETH, BLACKC, hat='diadem', hair='grey', robe=True, cloak=BLACKC, slim=0.92)
EV.hairp = WOLF


def skull_head(a, x, y):
    a.blob(ell(x, y + 10, 16, 18), BONE['b'], BONE['d'], BONE['l'])
    for s in (-1, 1):
        a.dot(x + s * 6, y + 14, 4, INK)
    a.blob([(x + 4, y - 4), (x + 50, y - 10), (x + 70, y + 10, 1), (x + 40, y + 4)], METAL['b'], METAL['d'], METAL['l'])


def ev_act(a, B):
    staff_r(a, B, skull_head)
    limb3(a, B, (266, 194), (302, 236), (290, 280))
    for i in range(3):   # amethyst motes of death magic
        a.dot(300 + i * 10, 300 + i * 12, 6 - i, '#c89aff', ink=2)
    fist(a, (290, 280), 16, SKIN, (0, 1))


char('death-sorceress', EV, ev_act)

# Grand Theogonist: the Grand Theogonist: the mitre, white and gold robes, the Staff of Command (a comet atop)
VG = H(WHITE, GOLD, plate=STEEL, hat='mitre', hair='grey', beard=True, robe=True, cloak=CRIM, slim=1.08)


def vg_act(a, B):
    staff_r(a, B, lambda a2, x, y: comet(a2, x, y + 16, 1.0))
    limb3(a, B, (266, 194), (300, 236), (282, 278))
    book(a, 286, 300)
    fist(a, (282, 278), 16, SKIN, (0, 1))


char('grand-theogonist', VG, vg_act)

# Pious Emperor: gilded armour over white, long blond hair under a laurel, a warhammer, Founder's comet on the breast
MP = H(WHITE, GILT, plate=GILT, hat='none', hair='blond', beard=True, cloak=WHITE, slim=1.1)
MP.gaunt = GILT


def mp_act(a, B):
    warhammer(a, B, size=1.15)
    left_free(a, B)
    comet(a, 200, 236, 0.7, pal('#e8e4da', '#a8a29a', '#ffffff'))


char('pious-emperor', MP, mp_act, after=lambda a, B: laurel(a, 200, 180, 30))

# Outlaw Captain: High Priest of Wolffather: a white wolf's head and pelt, black and white, a great frost axe
EVG = H(BLACKC, WHITE, plate=STEEL, hat='none', hair='black', beard=True, cloak=WOLF, slim=1.16)


def evg_act(a, B):
    both_front(a, B, lambda: great_axe_front(a, pal('#d8eef8', '#7a9aaa', '#ffffff'), WOOD, 1.15))


char('outlaw-captain', EVG, evg_act, after=lambda a, B: pelt(a, WOLF))

# Veteran General: the mercenary general: landsknecht red and yellow, a lion-crested helm, a zweihander
HL = H(CRIM, YELLOW, plate=STEEL, hat='kettle', hair='brown', beard=True, slim=1.12)


def lion_crest(a, B):
    a.blob(ell(200, 170, 22, 26), GILT['b'], GILT['d'], GILT['l'])
    a.blob([(180, 160), (200, 130, 1), (220, 160)], GILT['d'], '#5a3a08', None, ink=3)   # the mane
    for s in (-1, 1):
        a.dot(200 + s * 8, 176, 3, INK)


char('veteran-general', HL, lambda a, B: both_front(a, B, lambda: greatsword_front(a)), after=lion_crest)

# Blacksmith Champion: the Exalted of Founder: bare-headed, long blond hair, a blacksmith's plain shirt, a hammer in each hand
VT = H(WHITE, CRIM, hat='none', hair='blond', beard=False, slim=1.12)
VT.up = SKIN


def vt_act(a, B):
    warhammer(a, B, size=1.0)
    left_hammer(a, B, 1.0)
    comet(a, 200, 226, 0.55, CRIM)   # the twin-tailed comet mark


def long_hair(p):
    return lambda a, B: a.tube([(200, 170), (206, 140), (196, 116)], 30, p['b'], p['d'], p['l'], smoothc=True)


char('blacksmith-champion', VT, vt_act, back=long_hair(HAIR['blond']))

# Grand Matriarch: High Matriarch of the Sisters of Faith: white and blue, armoured, a great hammer, a diadem
BB = H(WHITE, BLUE, plate=STEEL, hat='hood', hair='blond', cloak=BLUE, slim=1.0)


def bb_after(a, B):
    a.line([(176, 196), (200, 186), (224, 196)], 5, GILT['b'])
    comet(a, 200, 166, 0.45)


char('grand-matriarch', BB, lambda a, B: both_front(a, B, lambda: greathammer(a)), after=bb_after)

# Ironside Captain: of the Foundry City Ironsides: Foundry City black and white, a plumed cap, the Highland long rifle with its telescope
JF = H(BLACKC, WHITE, plate=STEEL, hat='cap', hair='brown', beard=True, plume=WHITE, slim=1.04)
char('ironside-captain', JF, lambda a, B: long_rifle(a, B), pre=lambda a, B: a.tube([(150, 236), (250, 196)], 8, LEATH['b'], LEATH['d']))


# ================================================================ the regiments
def kitset(base, looks, kits, size=S25, cmd=None, maker=None, canvas=(400, 400), ov=1.6):
    """kits: [(suffix, weapon, shield)]; looks[0] the main, the rest the mix; cmd: {role: (look, weapon, shield)}."""
    mk = maker or (lambda L, w, sh, role=None: figure(L, w, sh, role))
    for suf, w, sh in kits:
        k = base + suf
        SHEET.add(k, mk(looks[0], w, sh), size, ov, canvas)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', mk(L, w, sh), size, ov, canvas)
    for role, (L, w, sh) in (cmd or {}).items():
        SHEET.add(f'{base}-{role}', mk(L, w, sh, role), size, ov, canvas)


# ---- Free Company Militia: no uniform, odd hats, patched drab clothes, no armour
def mil(main, second, hat, hair, beard):
    B = H(main, second, hat=hat, hair=hair, beard=beard, plume=second)
    return B


MILITIA = [mil(BROWNC, DRAB, 'cap', 'brown', True), mil(DRAB, TAN, 'hood', 'black', False), mil(TAN, GREENH, 'none', 'red', True),
           mil(GREENH, BROWNC, 'cap', 'blond', False)]
kitset('tow-imp-free-company-militia', MILITIA, [('', 'sword', False), ('-hand', 'sword', False), ('-shield', 'sword', True), ('-paired', 'paired', False),
                                                 ('-ranged', 'crossbow', False)],
       cmd={'champion': (mil(CRIM, TAN, 'cap', 'black', True), 'paired', False), 'standard': (mil(BROWNC, CRIM, 'none', 'brown', True), 'sword', False),
            'musician': (mil(DRAB, CRIM, 'hood', 'grey', True), 'sword', False)})
for _L in MILITIA:
    _L.shield_face, _L.shield_rim = WOOD, IRON
    _L.flag = (CRIM, None)

# ---- Foot Knights: knights on foot, full plate, the order's red and white, heater shields
FK = [H(STEEL, RED, plate=STEEL, hat='sallet', plume=RED), H(STEEL, WHITE, plate=STEEL, hat='sallet', plume=WHITE, beard=True),
      H(STEEL, RED, plate=STEEL, hat='sallet', plume=WHITE)]
for _L in FK:
    _L.gaunt = STEEL
    _L.shield_face, _L.shield_rim = RED, STEEL
    _L.flag = (RED, WHITE)
kitset('tow-imp-foot-knights', FK, [('', 'sword', True), ('-shield', 'sword', True), ('-great', 'great', False), ('-halberd', 'halberd', False),
                                    ('-hand', 'hammer', False)],
       cmd={'champion': (H(STEEL, GOLD, plate=STEEL, hat='sallet', plume=GOLD, cloak=RED, beard=True), 'sword', True),
            'standard': (FK[0], 'sword', False), 'musician': (FK[1], 'sword', False)})

# ---- Huntsmen: green and brown hoods and caps, longbows, no armour
HUNT = [H(GREENH, BROWNC, hat='hood', hair='brown', beard=True), H(BROWNC, GREENH, hat='cap', hair='blond', plume=GREENH),
        H(GREENH, TAN, hat='none', hair='black', beard=True)]
for _L in HUNT:
    _L.main = _L.main
kitset('tow-imp-huntsmen', HUNT, [('', 'longbow', False)],
       cmd={'champion': (H(GREENH, BROWNC, hat='cap', hair='red', beard=True, plume=RED, cloak=FUR), 'sword', False),
            'musician': (H(BROWNC, GREENH, hat='hood', hair='grey', beard=True), 'sword', False)})

# ---- Dwarfs of the Empire: dwarf figures in Capital red and white (the dwarf quarters of Foundry City and Capital)
import tow_redraw_dw_token as DW  # noqa: E402
DRED = pal('#a02a2a', '#521010', '#d8605a')


def edw(helm, beard, cloth=DRED):
    B = DW.Dwarf(helm, beard, main=cloth, plate=STEEL, trim=WHITE)
    B.shield_face, B.shield_rim = DRED, WHITE
    B.flag = (DRED, WHITE)
    return B


EDW = [edw('round', 'brown'), edw('crest', 'grey'), edw('horned', 'red'), edw('winged', 'blond')]


def dw_maker(L, w, sh, role=None):
    f = figure(L, w, sh, role)

    def draw():
        a = f()
        a.line([(150, 220), (250, 250)], 9, WHITE['b'])   # a white sash across the chest, the Empire's
        return a
    return draw


kitset('tow-imp-dwarfs', EDW, [('', 'axe', False), ('-hand', 'axe', False), ('-shield', 'axe', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True),
                               ('-halberd', 'halberd', False), ('-great', 'greataxe', False), ('-ranged', 'handgun', False)],
       cmd={'champion': (edw('horned', 'white'), 'axe', True), 'standard': (EDW[0], 'axe', False), 'musician': (EDW[1], 'axe', False)}, maker=dw_maker)

# ---- Ogres in Imperial pay: red and white slashed cloth, a feathered landsknecht cap, ogre pistols
import tow_redraw_ok as OK  # noqa: E402


class ImpOgre(OK.Ogre):
    def __init__(self, i=0, hat='cap', plume=WHITE, plate=None):
        super().__init__(i, plate=plate, cloth=RED, hat='bare' if hat == 'cap' else hat)
        self.caph, self.plumec = hat, plume

    def body(self, a):
        super().body(a)
        for x in (150, 176, 224, 250):   # slashes in the breeches, white under red
            a.line([(x, 266), (x, 296)], 7, WHITE['b'])
        a.line([(124, 186), (276, 280)], 12, WHITE['b'])   # a white sash over the shoulder

    def top(self, a):
        super().top(a)
        if self.caph == 'cap':
            x, y, r = 200, 186, 36
            a.blob(ell(x, y - r * 0.2, r * 1.05, r * 0.85, 14, sq=0.1), RED['b'], RED['d'], RED['l'])
            for dx in (-0.4, 0, 0.4):
                a.line([(x + r * dx, y - r * 0.8), (x + r * dx, y + r * 0.3)], 5, WHITE['b'])
            p = self.plumec
            a.blob([(x + r * 0.3, y - r * 0.4), (x + r * 1.0, y - r * 1.3), (x + r * 0.6, y - r * 2.0, 1), (x + r * 0.2, y - r * 1.1)], p['b'], p['d'], p['l'])


IOG = [ImpOgre(0), ImpOgre(1, plume=RED), ImpOgre(2, hat='helm')]


def og_maker(L, w, sh, role=None):
    return OK.big_ogre(L, w, sh, role)


kitset('tow-imp-ogres', IOG, [('', 'sword', False), ('-hand', 'sword', False), ('-shield', 'sword', True), ('-halberd', 'halberd', False), ('-great', 'great', False),
                              ('-ranged', 'pistols', False)], size=(40, 40), canvas=(640, 640), maker=og_maker,
       cmd={'champion': (ImpOgre(0, plume=YELLOW, plate=STEEL), 'great', False), 'standard': (IOG[1], 'sword', False), 'musician': (IOG[0], 'sword', False)})


# ================================================================ BIG sheet: horses, pegasi, the griffon, the dragon, the wagons
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def add_big(key, fn, base, ov=1.6, vs=()):
    BIGS.add(key, fn, base, ov, canvas(base, ov))
    for j, v in enumerate(vs, 1):
        BIGS.add(f'{key}#v{j}', v, base, ov, canvas(base, ov))


def ride(a, eid, cx, cy, k=1.0):
    """embed character eid's foot drawing, legs off, as a rider"""
    B, f = CH[eid]
    B.nolegs = True
    try:
        art = f()
    finally:
        B.nolegs = False
    embed(a, art, cx, cy, 200, 220, k, drop_shadow=True)


def ride_fig(a, fn, B, cx, cy, k=1.0):
    B.nolegs = True
    try:
        art = fn()
    finally:
        B.nolegs = False
    embed(a, art, cx, cy, 200, 220, k, drop_shadow=True)


def saddle_cloth(a, p, s=WHITE, cx=240, y0=380, y1=560, w=70):
    a.blob([(cx - w, y0), (cx + w, y0), (cx + w + 4, y1), (cx - w - 4, y1)], p['b'], p['d'], p['l'], sharp=True, ink=4)
    a.line([(cx - w, y1 - 10), (cx + w, y1 - 10)], 12, s['b'])


def on_horse(eid, coat=EB.GREY, barding=None, cloth=None, rider_k=1.0, extra=None, chanfron=None):
    """30 x 60 mm, as the Empire's knights: the character's own figure on a warhorse"""
    def draw():
        a = Big(480, 960)
        a.shadow(240, 500, 110, 300)
        h = fresh(400, 800, a)
        horse(h, coat, MANE, cloth=None, barding=barding, chanfron=chanfron or barding)
        embed(a, h, 240, 90, 200, 60, 1.2)
        if cloth:
            saddle_cloth(a, *cloth)
        if extra:
            extra(a)
        ride(a, eid, 240, 470, rider_k)
        return a
    return draw


PEG = pal('#f6f4f8', '#aaa8bc', '#ffffff')
PEGW = pal('#f6f4fa', '#aaa8bc', '#ffffff')
QSILV = pal('#d0d6de', '#7a828e', '#ffffff')   # Quicksilver, a silver-grey pegasus
QWING = pal('#e6eaf0', '#8a929e', '#ffffff')


def pegasus_with(rider, coat=PEG, wing=PEGW, mane=None, cloth=(CRIM, GILT)):
    """30 x 60 mm: rider(a, cx, cy) puts the figure on"""
    def draw():
        a = Big(480, 960)
        a.shadow(240, 400, 170, 300)
        h = fresh(400, 800, a)
        horse(h, coat, mane or pal('#e8d8f4', '#9a88b4', '#ffffff'), cloth=None, chanfron=GILT)
        wings(h, 200, 440, wing, small=True)
        embed(a, h, 240, 60, 200, 0, 0.8)
        if cloth:
            a.blob([(186, 318), (294, 318), (298, 440), (182, 440)], cloth[0]['b'], cloth[0]['d'], cloth[0]['l'], sharp=True, ink=4)
            a.line([(184, 430), (296, 430)], 10, cloth[1]['b'])
        rider(a, 240, 372)
        return a
    return draw


# ---- generic characters on a pegasus
CAPT = H(RED, WHITE, plate=STEEL, hat='sallet', plume=WHITE, beard=True, cloak=RED, slim=1.1)
CAPT.shield_face = RED
WIZ = H(BLUE, YELLOW, hat='wizard', beard=True, hair='grey', robe=True, cloak=BLUE)


def wiz_act(a, B):
    staff_r(a, B, orb(pal('#7ad0ff', '#2a7ab0', '#e0f6ff')))
    limb3(a, B, (266, 194), (302, 236), (290, 280))
    a.blob([(272, 300), (282, 272), (292, 288), (298, 254, 1), (306, 286), (316, 268, 1), (318, 304), (296, 320)], '#7ad0ff', '#2a7ab0', '#e0f6ff')
    fist(a, (290, 280), 16, SKIN, (0, 1))


WIZ_PIC = pic(WIZ, wiz_act)
CAPT_PIC = figure(CAPT, 'sword', True, 'champion')
add_big('tow-imp-pegasus-captain', pegasus_with(lambda a, x, y: ride_fig(a, CAPT_PIC, CAPT, x, y, 0.78)), (30, 60))
add_big('tow-imp-pegasus-wizard', pegasus_with(lambda a, x, y: ride_fig(a, WIZ_PIC, WIZ, x, y, 0.78), cloth=(BLUE, YELLOW)), (30, 60))
add_big('tow-imp-emperor-pegasus', pegasus_with(lambda a, x, y: ride(a, 'emperor', x, y, 0.8), cloth=(CRIM, ERMINE)), (30, 60))
add_big('tow-imp-gold-wizard-quicksilver', pegasus_with(lambda a, x, y: ride(a, 'gold-wizard', x, y, 0.8), QSILV, QWING, pal('#b8c0ca', '#6a727e', '#e8eef4'), (GILT, PALEG)), (30, 60))

# ---- the named characters on their warhorses (barded, in their colours)
add_big('tow-imp-emperor-warhorse', on_horse('emperor', EB.GREY, pal('#c8a040', '#7a5a14', '#f0d070'), (CRIM, ERMINE)), (30, 60))
add_big('tow-imp-imperial-champion-warhorse', on_horse('imperial-champion', BLACKC, BLACKC, (CRIM, GILT)), (30, 60))
add_big('tow-imp-wolf-count-warhorse', on_horse('wolf-count', EB.GREY, STEEL, (BLUE, WHITE)), (30, 60))
add_big('tow-imp-hunter-count-warhorse', on_horse('hunter-count', BAY, STEEL, (GREENC, RED)), (30, 60))
add_big('tow-imp-eastern-count-warhorse', on_horse('eastern-count', BLACKC, STEEL, (BLACKC, WHITE)), (30, 60))
DAISY = pal('#e8dcc8', '#a8987a', '#fff8ea')   # Daisy, the Mad Count's pale mare
add_big('tow-imp-mad-count-daisy', on_horse('mad-count', DAISY, YELLOW, (YELLOW, BLACKC), chanfron=STEEL), (30, 60))
add_big('tow-imp-pious-emperor-warhorse', on_horse('pious-emperor', WOLF, GILT, (WHITE, GILT)), (30, 60))
add_big('tow-imp-death-sorceress-warhorse', on_horse('death-sorceress', BLACKC, None, (AMETH, BLACKC), chanfron=pal('#8a8a96', '#4a4a56', '#c0c0cc')), (30, 60))
add_big('tow-imp-blacksmith-champion-warhorse', on_horse('blacksmith-champion', BAY, STEEL, (WHITE, CRIM)), (30, 60))
ELFST = pal('#f4f2ee', '#b4b0a6', '#ffffff')   # White Steed, the elven steed: white, a silver chanfron with a blue crest
add_big('tow-imp-blacksmith-champion-white-steed', on_horse('blacksmith-champion', ELFST, pal('#c8d8f0', '#6a7a9a', '#f4f8ff'), (BLUE, WHITE), chanfron=pal('#e8eef4', '#8a96a4', '#ffffff')), (30, 60))


# ---- Emperor on Emperor Griffon: the Imperial griffon, its feathers darker gold, the Emperor on its back (60 x 100, as emp's griffon)
DCLAW = pal('#c89a52', '#80581e', '#f0cc88')
DFEATH = pal('#d8c8a0', '#968056', '#f8ecd0')


def emperor griffon():
    a = Big(780, 1300)
    cx = 390
    a.shadow(cx, 680, 280, 500)
    a.tube([(cx, 520), (cx + 40, 380), (cx - 20, 260), (cx + 20, 160)], 30, DCLAW['b'], DCLAW['d'], DCLAW['l'], smoothc=True)
    a.blob(ell(cx + 20, 150, 30, 40), DCLAW['d'], '#5a4020', None)
    for hip, paw in (((cx - 90, 560), (cx - 160, 500)), ((cx + 90, 560), (cx + 160, 500)), ((cx - 90, 860), (cx - 160, 950)), ((cx + 90, 860), (cx + 160, 950))):
        limb(a, hip, paw, 74, 52, DCLAW if paw[1] < 700 else DFEATH)
        d = unit(V(hip, paw)); n = perp(d)
        for kk in (-1, 0, 1):
            base = add(add(paw, d, 20), n, kk * 16)
            a.blob([add(base, n, -7), (*add(add(base, d, 32), n, kk * 7), 1), add(base, n, 7)], GOLD['b'], GOLD['d'], None, sharp=True, ink=3)
    a.blob(ell(cx, 720, 150, 250, 16), DCLAW['b'], DCLAW['d'], DCLAW['l'])
    wings(a, cx, 680, p=DFEATH)
    a.blob(ell(cx, 960, 110, 90, 14), DFEATH['b'], DFEATH['d'], DFEATH['l'])
    EB.eagle_head(a, (cx, 1020), 1.3, DFEATH)
    # the Imperial saddle: a crimson and ermine caparison, a gold eagle crest on the griffon's brow
    a.blob([(cx - 76, 560), (cx + 76, 560), (cx + 84, 790), (cx - 84, 790)], CRIM['b'], CRIM['d'], CRIM['l'], sharp=True, ink=4)
    a.line([(cx - 84, 776), (cx + 84, 776)], 14, ERMINE['b'])
    a.blob([(cx - 14, 990), (cx, 950, 1), (cx + 14, 990)], GILT['b'], GILT['d'], GILT['l'], sharp=True, ink=3)
    ride(a, 'emperor', cx, 660, 1.15)
    return a


add_big('tow-imp-emperor-emperor-griffon', emperor griffon, (60, 100), 1.3)


# ---- Death Sorceress on the Carmine Dragon (50 x 100: the dragon's own base)
CARM = pal('#b01e2a', '#5a0a12', '#e8606a')
CARMW = pal('#7a1220', '#3a060c', '#b84a58')
CBELLY = pal('#d8a060', '#8a5a24', '#f4cc94')


def carmine():
    a = Big(650, 1300)
    d = WB.dragon(1, CARM, CBELLY, wingp=CARMW, flame=pal('#c89aff', '#6a3a9a', '#f0e0ff'))()
    ride(d, 'death-sorceress', 325, 520, 1.1)
    embed(a, d, 325, 640, 325, 541, 1.0)
    return a


add_big('tow-imp-death-sorceress-carmine-dragon', carmine, (50, 100), 1.3)


# ---- the wagons: 50 x 100 mm x 1.3 = 650 x 1300, two barded white horses up front (the war wagon's layout)
WHORSE = pal('#eceae4', '#aaa69c', '#ffffff')


def wagon_base(a, bed, trim, horses_barding=None, coat=WHORSE):
    cx = 325
    a.shadow(cx, 650, 240, 540)
    a.tube([(cx, 560), (cx, 1000)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
    for x in (cx - 90, cx + 90):
        EB.mounted_horse(a, x, 560, 0.82, coat, barding=horses_barding)
    for sg in (-1, 1):
        for y in (240, 500):
            M.spoked_wheel(a, cx + sg * 220, y, 72, 32, WOOD, IRON, BRASS)
    a.blob([(cx - 190, 110), (cx + 190, 110), (cx + 196, 600), (cx - 196, 600)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=5)
    a.blob([(cx - 166, 132), (cx + 166, 132), (cx + 170, 578), (cx - 170, 578)], bed['b'], bed['d'], bed['l'], sharp=True, ink=3)
    for y in (150, 560):
        a.line([(cx - 168, y), (cx + 168, y)], 10, trim['b'])


def acolyte(robe, trim, hood=True):
    B = H(robe, trim, hat='hood' if hood else 'none', hair='brown', robe=True)
    return B


def luminark(wizard=False):
    def draw():
        a = Big(650, 1300)
        cx = 325
        wagon_base(a, WHITE, GILT, pal('#e2d6a8', '#9a8c5e', '#fff6d0'))
        # the great lens array: a gilt frame on a swivel mount, six prisms round a central lens, facing forward
        a.blob(ell(cx, 300, 120, 120, 20), GILT['b'], GILT['d'], GILT['l'])
        a.blob(ell(cx, 300, 92, 92, 18), BRASS['d'], '#3a2a08', None, ink=3)
        for i in range(6):
            t = math.radians(i * 60 + 30)
            x, y = cx + math.cos(t) * 62, 300 + math.sin(t) * 62
            a.blob([(x, y - 20, 1), (x + 18, y + 12, 1), (x - 18, y + 12, 1)], LIGHT['b'], LIGHT['d'], LIGHT['l'], sharp=True, ink=3)
        a.blob(ell(cx, 300, 36, 36, 14), pal('#e8fbff', '#8ac8e8', '#ffffff')['b'], '#8ac8e8', '#ffffff', ink=4)
        # the barrel of light forward, with a gold sun at its mouth
        a.tube([(cx, 360), (cx, 470)], 46, GILT['b'], GILT['d'], GILT['l'])
        a.blob(ell(cx, 480, 40, 22, 14), LIGHT['l'], LIGHT['d'], None, ink=4)
        for k in range(8):
            t = math.radians(k * 45)
            a.line([(cx + math.cos(t) * 46, 480 + math.sin(t) * 26), (cx + math.cos(t) * 64, 480 + math.sin(t) * 36)], 5, GILT['b'])
        for sg in (-1, 1):   # the acolytes at the sides, white and gold
            ride_fig(a, figure(acolyte(WHITE, GILT), 'sword', False), acolyte(WHITE, GILT), cx + sg * 120, 470, 0.62)
        if wizard:   # the Light Wizard Lord at the lens, white robes, a staff with a sun
            Bw = H(WHITE, GILT, hat='wizard', hair='grey', beard=True, robe=True, cloak=GILT)
            ride_fig(a, pic(Bw, lambda a2, B: (staff_r(a2, B, lambda a3, x, y: (a3.blob(ell(x, y + 8, 20, 20), GILT['b'], GILT['d'], GILT['l']), a3.dot(x, y + 8, 9, '#ffffff'))),
                                               left_free(a2, B))), Bw, cx, 170, 0.72)
        return a
    return draw


def hurricanum(wizard=False):
    def draw():
        a = Big(650, 1300)
        cx = 325
        wagon_base(a, SKY, GILT, pal('#3a5ea8', '#1c3264', '#7a9ee0'))
        # the orrery: brass rings and the planets on their arms, a blue crystal sun at the heart, lightning about it
        for r, w in ((150, 10), (110, 8), (72, 7)):
            a.blob(ell(cx, 320, r, r * 0.92, 24), BRASS['b'], BRASS['d'], BRASS['l'], ink=3)
            a.blob(ell(cx, 320, r - w, (r - w) * 0.92, 24), SKY['d'], SKY['d'], None, ink=2)
        for r, t, pc, pr in ((150, 30, '#e0b232', 16), (150, 200, '#c04a2a', 13), (110, 120, '#7ad0ff', 14), (110, 300, '#e8e4da', 11), (72, 70, '#9a5ac4', 10)):
            tt = math.radians(t)
            x, y = cx + math.cos(tt) * r, 320 + math.sin(tt) * r * 0.92
            a.line([(cx, 320), (x, y)], 4, BRASS['d'])
            a.dot(x, y, pr, pc, ink=3)
        a.blob(ell(cx, 320, 32, 32, 14), pal('#9ad8ff', '#2a7ab0', '#ffffff')['b'], '#2a7ab0', '#ffffff', ink=4)
        for x0, y0, x1, y1 in ((cx + 40, 250, cx + 150, 150), (cx - 50, 260, cx - 160, 170)):   # a crackle of lightning
            mx, my = (x0 + x1) / 2 + 20, (y0 + y1) / 2 + 10
            a.line([(x0, y0), (mx, my), (mx - 24, my - 6), (x1, y1)], 6, '#e8f8ff')
            a.line([(x0, y0), (mx, my), (mx - 24, my - 6), (x1, y1)], 2.5, '#5ab0ff')
        for sg in (-1, 1):
            ride_fig(a, figure(acolyte(SKY, GILT), 'sword', False), acolyte(SKY, GILT), cx + sg * 120, 500, 0.62)
        if wizard:   # the Celestial Wizard Lord, deep blue, a star-crowned staff
            Bw = H(SKY, GILT, hat='wizard', hair='grey', beard=True, robe=True, cloak=SKY)
            ride_fig(a, pic(Bw, lambda a2, B: (staff_r(a2, B, lambda a3, x, y: star(a3, x, y + 8, 22)), left_free(a2, B))), Bw, cx, 160, 0.72)
        return a
    return draw


def star(a, x, y, r, p=GILT):
    pts = []
    for i in range(10):
        t = math.radians(i * 36 - 90)
        rr = r if i % 2 == 0 else r * 0.45
        pts.append((x + math.cos(t) * rr, y + math.sin(t) * rr, 1))
    a.blob(pts, p['b'], p['d'], p['l'], sharp=True, ink=3)


add_big('tow-imp-light-engine', luminark(False), (50, 100), 1.3)
add_big('tow-imp-light-engine-wizard', luminark(True), (50, 100), 1.3)
add_big('tow-imp-storm-engine', hurricanum(False), (50, 100), 1.3)
add_big('tow-imp-storm-engine-wizard', hurricanum(True), (50, 100), 1.3)


# ---- the War Altar: a gilded altar under a golden griffon, a pulpit behind; the War Altar of Wolffather: a wolf altar and white flame
ARCH = H(WHITE, GOLD, plate=STEEL, hat='mitre', hair='black', beard=True, robe=True, cloak=CRIM)


def arch_act(a, B):
    warhammer(a, B, size=1.1)
    limb3(a, B, (266, 194), (300, 236), (282, 278))
    book(a, 286, 300)
    fist(a, (282, 278), 16, SKIN, (0, 1))


ARCH_PIC = pic(ARCH, arch_act)


def golden_griffon(a, cx, cy, k=1.0):
    for s in (-1, 1):   # spread wings
        a.blob([(cx + s * 20 * k, cy - 20 * k), (cx + s * 120 * k, cy - 70 * k), (cx + s * 160 * k, cy - 20 * k, 1), (cx + s * 120 * k, cy - 10 * k),
                (cx + s * 140 * k, cy + 20 * k, 1), (cx + s * 80 * k, cy + 20 * k), (cx + s * 30 * k, cy + 30 * k)], GILT['b'], GILT['d'], GILT['l'])
    a.blob(ell(cx, cy, 50 * k, 70 * k, 14), GILT['b'], GILT['d'], GILT['l'])
    EB.eagle_head(a, (cx, cy + 66 * k), 0.8 * k, GILT)


def war_altar(rider='arch', wolffather=False):
    def draw():
        a = Big(650, 1300)
        cx = 325
        if wolffather:
            wagon_base(a, BLACKC, WOLF, STEEL, coat=GREYW)
        else:
            wagon_base(a, CRIM, GILT, GILT)
        # the altar block forward, gilt
        a.blob([(cx - 120, 420), (cx + 120, 420), (cx + 130, 540), (cx - 130, 540)], (STEEL if wolffather else WHITE)['b'], (STEEL if wolffather else WHITE)['d'],
               (STEEL if wolffather else WHITE)['l'], sharp=True, ink=4)
        a.line([(cx - 124, 530), (cx + 124, 530)], 10, (WOLF if wolffather else GILT)['b'])
        if wolffather:
            # the brazier of Wolffather's white flame on the altar, a white wolf statue rearing behind
            a.blob(ell(cx, 470, 54, 40, 14), IRON['b'], IRON['d'], IRON['l'])
            for i in range(7):
                t = math.radians(-90 + (i - 3) * 30)
                a.blob([(cx + math.cos(t - 0.3) * 30, 470 + math.sin(t - 0.3) * 20), (cx + math.cos(t) * 64, 470 + math.sin(t) * 56, 1),
                        (cx + math.cos(t + 0.3) * 30, 470 + math.sin(t + 0.3) * 20)], FLAME['b'], FLAME['d'], FLAME['l'], ink=2)
            a.blob(ell(cx, 466, 26, 18, 12), '#ffffff', FLAME['d'], None, ink=2)
            # the wolf: body, head forward, ears, tail back
            a.tube([(cx, 300), (cx + 10, 220), (cx - 10, 160)], 26, WOLF['b'], WOLF['d'], WOLF['l'], smoothc=True)
            a.blob(ell(cx, 310, 60, 80, 14), WOLF['b'], WOLF['d'], WOLF['l'])
            a.blob(ell(cx, 390, 40, 44, 12), WOLF['b'], WOLF['d'], WOLF['l'])
            a.blob([(cx - 18, 410), (cx + 18, 410), (cx, 456, 1)], WOLF['b'], WOLF['d'], None)
            for s in (-1, 1):
                a.blob([(cx + s * 14, 366), (cx + s * 34, 340, 1), (cx + s * 34, 376)], WOLF['b'], WOLF['d'], None, ink=3)
                a.dot(cx + s * 12, 404, 4, '#5ab0ff')
            ride(a, 'outlaw-captain', cx, 180, 0.8) if rider == 'emil' else None
        else:
            golden_griffon(a, cx, 330, 1.0)
            a.blob(ell(cx, 480, 40, 30, 12), GILT['b'], GILT['d'], GILT['l'], ink=3)   # the reliquary on the altar
            comet(a, cx, 480, 0.7, WHITE)
            for sg in (-1, 1):   # two banners at the back corners
                a.tube([(cx + sg * 150, 140), (cx + sg * 150, 330)], 10, WOOD['b'], WOOD['d'], WOOD['l'])
                a.blob([(cx + sg * 150, 150), (cx + sg * 190, 190), (cx + sg * 150, 240)], WHITE['b'], WHITE['d'], WHITE['l'], sharp=True, ink=3)
            if rider == 'grand-theogonist':
                ride(a, 'grand-theogonist', cx, 180, 0.8)
            else:
                ride_fig(a, ARCH_PIC, ARCH, cx, 180, 0.8)
        return a
    return draw


add_big('tow-imp-war-altar', war_altar('arch'), (50, 100), 1.3)
add_big('tow-imp-war-altar-grand-theogonist', war_altar('grand-theogonist'), (50, 100), 1.3)
add_big('tow-imp-war-altar-of-wolffather', war_altar('emil', wolffather=True), (50, 100), 1.3)


# ---- Demilancers: 25 x 50 mm, light lance and shield, light armour (a breastplate over the colours), an unbarded horse
def demilancer(look, role=None, coat=BAY):
    def draw():
        big = Big(480, 960)
        big.n = 777000
        big.shadow(240, 500, 110, 300)
        h = fresh(400, 800, big)
        horse(h, coat, MANE, cloth=None)
        embed(big, h, 240, 90, 200, 60, 1.2)
        saddle_cloth(big, look.main, look.second, 240, 380, 560, 64)
        look.nolegs = True
        f = figure(look, 'sword', True, role)()
        look.nolegs = False
        embed(big, f, 240, 470, 200, 220, 1.0, drop_shadow=True)
        if role in (None, 'champion'):   # the light lance, couched forward, a pennon in the colours
            big.tube([(150, 380), (132, 930)], 12, WOOD['b'], WOOD['d'], WOOD['l'])
            big.blob([(124, 900), (132, 944, 1), (140, 900)], STEEL['b'], STEEL['d'], STEEL['l'], sharp=True, ink=3)
            big.blob([(134, 820), (132, 880), (100, 850)], look.second['b'], look.second['d'], None, sharp=True, ink=2)
        a = Big(400, 800)
        embed(a, big, 200, 400, 240, 480, 400 / 480)
        return a
    return draw


def dlook(main, second, hat, hair, plume=None, beard=False):
    B = H(main, second, plate=STEEL, hat=hat, hair=hair, beard=beard, plume=plume or second)
    B.shield_face, B.shield_rim = main, STEEL
    B.flag = (main, second)
    return B


DLS = [dlook(RED, WHITE, 'morion', 'brown'), dlook(RED, WHITE, 'kettle', 'blond', beard=True), dlook(WHITE, RED, 'morion', 'black')]
add_big('tow-imp-demilancers', demilancer(DLS[0]), (25, 50), 1.6, [demilancer(DLS[1], coat=EB.GREY), demilancer(DLS[2], coat=pal('#4a3a30', '#221812', '#7a6458'))])
add_big('tow-imp-demilancers-champion', demilancer(dlook(RED, GOLD, 'cap', 'brown', WHITE, True), 'champion', EB.GREY), (25, 50))
add_big('tow-imp-demilancers-standard', demilancer(DLS[0], 'standard'), (25, 50))
add_big('tow-imp-demilancers-musician', demilancer(DLS[1], 'musician', BLACKC), (25, 50))


import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('imp', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
