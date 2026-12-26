# BEASTMEN, the gaps (Armies Project 9th edition) as TOKENS, prefix bst. Draws what tow_redraw_bm.py
# (prefix bm) left as borrowed stand-ins: Mutants, Warhounds, Balewolves, Trolls, Spawn of Chaos, Dragon Ogres, the
# Dragon Ogre Elder, the Giant Spawn of Chaos, the Chimera, the Giant and the named characters (Cruel Beastlord,
# One-Eyed Chieftain, Chaos Shaper, Dark Omen Shaman, Ruin Prophet, Slime Shaman, Brass Bull,
# Four-Horned Raider, Moon Child on Umbralok). Also the characters on the mounts they buy: Beastlords / Wargors and
# Herd Shamans on a Tusked Chariot and a Ramhorn, Cruel Beastlord (with Bagrar the Tamer) on his Tusked Chariot, and the
# centaur beast chiefs Centaur Lord and the Warhoof (they wore a rank-and-file Centaur Beast).
# Same goat-headed figure and palettes as bm (imported). Every key is tow-bst-<entry id>[-<mount>].
#
#   python3 tools/art/tow_redraw_bst.py svg ; tools/art/token-svg/shot.sh tools/art/token-bst <h>
#   python3 tools/art/tow_redraw_bst.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-bst-big <h>
#   python3 tools/art/tow_redraw.py write bst
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, legs, torso, haft, axe_head, spear, chain, INK,
                           GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_lib import Sheet
from tow_humans import BLACKC, STEEL, limb3, left_free, both_front
from tow_woc_big import Big, embed, fresh, horse, four_legs, dragon_head, lion_head, wings
import tow_woc_big as WB
import tow_og_big as OGB
import tow_redraw_woc as W
import tow_redraw_bm as BM
from tow_redraw_bm import Beast, beast_head, BROWN, DARK, GREYF, BULL, MUZ, HORN, BLOOD, GOR, LESSER BEAST, BEST, LORD
from tow_redraw_emp import figure
import tow_redraw_nor as NOR

SHEET = Sheet(os.path.join(HERE, 'token-bst'))
BIGS = Sheet(os.path.join(HERE, 'token-bst-big'))
PX = 10
S25 = (25, 25)

# ---------------------------------------------------------------- colours
CROW = pal('#2a2a36', '#101016', '#565a6e')        # Dark Omen Shaman's black feathers
MOSS = pal('#5a6a3a', '#2c3a1a', '#8a9a62')
NURG = pal('#8a8e4a', '#4e5220', '#bcc07a')        # Slugtongue's sickly hide
PUS = pal('#c8c45a', '#7e7a1e', '#f0ec9a')
TONGUE = pal('#b85a6a', '#6a2232', '#e8909c')
BRASSF = pal('#b8862a', '#6a4610', '#eec46a')       # Brass Bull's brass body
FIRE = pal('#ff7a1a', '#c0300a', '#ffe08a')
SHADOW = pal('#4e4258', '#201a28', '#7e7090')       # Chaos Shaper's shadow-touched coat
GHOST = pal('#9ad0a8', '#4a8a5e', '#dcf6e2')        # spirit glow
MOON = pal('#9ae05a', '#4a8a1a', '#e2ffb8')         # Darkmoon's green light
PALEF = pal('#b8b4a2', '#76705e', '#e6e2d2')        # pale grey fur
REDR = pal('#7a2a22', '#3e0e0a', '#ae5a4e')         # dark red robe
OCHRE = pal('#8a6a2a', '#4a3410', '#b8984e')
STORM = pal('#4e6a86', '#22344a', '#86a2bc')        # dragon ogre storm scales
STORMB = pal('#6a8aa0', '#344c60', '#a2bed0')
LIGHT = '#dff4ff'
RAWF = pal('#a85a4a', '#5e2218', '#d88a78')
MUTS = [pal('#8a5a6a', '#4a2232', '#ba8a9a'), pal('#6a7a4a', '#36421e', '#9aaa78'), pal('#7a6a58', '#3e3226', '#aa9a86')]


# ---------------------------------------------------------------- the figure: bm's beastman with more heads and extras
class BX(Beast):
    """horns2: a second pair of horns behind the first; deco: oneeye | thirdeye | tongue | crowns | skull | antlers |
    hood | flies | brass; wingp: feathered wings on the back; belly: a bloated paunch in that palette"""
    def __init__(self, kind='gor', fur=BROWN, plate=None, horns='ram', big=1.0, cloth=None, horns2=None, deco=(), wingp=None, belly=None, hoodp=None):
        super().__init__(kind, fur, plate, horns, big, cloth)
        self.horns2, self.deco, self.wingp, self.belly, self.hoodp = horns2, set(deco), wingp, belly, hoodp

    def back(self, a):
        if self.wingp:
            feather_wings(a, self.wingp)
        super().back(a)

    def body(self, a):
        super().body(a)
        if self.belly:   # a swollen, pustulent gut over the belt
            p = self.belly
            a.blob(ell(200, 236, 52 * self.big, 40 * self.big, 14), p['b'], p['d'], p['l'])
            for x, y in ((180, 228), (214, 244), (204, 222)):
                a.dot(x, y, 6, PUS['b'], ink=2)

    def top(self, a):
        k = self.big
        for s in (-1, 1):   # shaggy shoulders (as bm)
            a.blob(ell(200 + s * 64 * k, 190, 30 * k, 24 * k, 12), self.fur['b'], self.fur['d'], self.fur['l'])
            if self.plate:
                a.blob(ell(200 + s * 66 * k, 186, 26 * k, 20 * k, 12, s * 15), self.plate['b'], self.plate['d'], self.plate['l'])
        x, y, r = 200, 184, 36 * k
        d = self.deco
        if 'antlers' in d:   # great branching antlers back and out
            for s in (-1, 1):
                a.tube([(x + s * r * 0.4, y - r * 0.4), (x + s * r * 1.3, y - r * 1.2), (x + s * r * 2.3, y - r * 1.5)], 13, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
                a.tube([(x + s * r * 1.1, y - r * 1.05), (x + s * r * 1.2, y - r * 2.1)], 10, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
                a.tube([(x + s * r * 1.8, y - r * 1.4), (x + s * r * 2.4, y - r * 0.7)], 10, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
                a.tube([(x + s * r * 1.7, y - r * 1.35), (x + s * r * 1.9, y - r * 2.2)], 9, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
        if self.hoodp:   # a ragged hood over the back of the head
            p = self.hoodp
            a.blob([(x - r * 1.05, y + r * 0.2), (x - r * 1.0, y - r * 0.6), (x, y - r * 1.25, 1), (x + r * 1.0, y - r * 0.6), (x + r * 1.05, y + r * 0.2), (x, y - r * 0.1)],
                   p['b'], p['d'], p['l'])
        if self.horns2:
            beast_head(a, (x, y), r, self.fur, self.horns2, bull=self.kind == 'minotaur')
        beast_head(a, (x, y), r, self.fur, self.horns, bull=self.kind == 'minotaur')
        if 'skull' in d:   # a beast's skull worn over the face, its eyes burning green
            a.blob([(x - r * 0.55, y - r * 0.3), (x + r * 0.55, y - r * 0.3), (x + r * 0.62, y + r * 0.4), (x + r * 0.3, y + r * 1.25), (x, y + r * 1.4, 1), (x - r * 0.3, y + r * 1.25), (x - r * 0.62, y + r * 0.4)],
                   BONE['b'], BONE['d'], BONE['l'])
            for s in (-1, 1):
                a.blob(ell(x + s * r * 0.28, y + r * 0.3, r * 0.2, r * 0.16, 10), '#14100c', '#000', None, ink=2)
                a.dot(x + s * r * 0.28, y + r * 0.3, r * 0.09, GHOST['l'])
            a.line([(x - r * 0.2, y + r * 0.95), (x + r * 0.2, y + r * 0.95)], 4, '#3a2a1a')
        if 'oneeye' in d:   # One-Eyed Chieftain: one eye put out, a scar across it
            a.blob(ell(x - r * 0.4, y + r * 0.35, r * 0.16, r * 0.12, 10), '#2a1010', '#000', None, ink=2)
            a.line([(x - r * 0.68, y - r * 0.05), (x - r * 0.12, y + r * 0.72)], 5, '#8a2a22')
        if 'thirdeye' in d:   # a third eye, open in the brow
            a.blob(ell(x, y - r * 0.05, r * 0.2, r * 0.13, 10), '#fff2b0', '#8a7a2a', None, ink=3)
            a.dot(x, y - r * 0.05, r * 0.09, GHOST['d'])
        if 'tongue' in d:   # Slugtongue: a long slimy tongue lolling out over the beard
            a.tube([(x, y + r * 1.1), (x + r * 0.25, y + r * 1.6), (x - r * 0.15, y + r * 2.0), (x + r * 0.1, y + r * 2.4)], r * 0.32,
                   TONGUE['b'], TONGUE['d'], TONGUE['l'], smoothc=True)
            a.dot(x + r * 0.1, y + r * 2.45, r * 0.12, PUS['b'], ink=2)
        if 'crowns' in d:   # Four-Horned Raider: stolen crowns jammed on his horns, one on his head
            crown(a, x, y - r * 0.45, r * 0.62)
            for s in (-1, 1):
                crown(a, x + s * r * 1.05, y - r * 1.8, r * 0.36)
        if 'flies' in d:
            for fx, fy in ((-70, -40), (60, -60), (90, 20), (-96, 30), (30, -90), (-40, 110), (110, -10)):
                a.dot(x + fx, y + fy, 4, '#1a1a10')


def crown(a, x, y, w):
    pts = [(x - w, y + w * 0.35), (x - w, y - w * 0.15), (x - w * 0.6, y + w * 0.05), (x - w * 0.3, y - w * 0.55, 1), (x, y + w * 0.0),
           (x + w * 0.3, y - w * 0.55, 1), (x + w * 0.6, y + w * 0.05), (x + w, y - w * 0.15), (x + w, y + w * 0.35)]
    a.blob(pts, GOLD['b'], GOLD['d'], GOLD['l'], sharp=True, ink=3)
    a.dot(x, y + w * 0.18, w * 0.14, '#c01a2a', ink=2)


def feather_wings(a, p, k=1.0):
    """big crow wings on the back: one scalloped blob each, feather lines over it (single thin feathers read as sticks)"""
    for s in (-1, 1):
        X = lambda v: 200 + s * v * k
        pts = [(X(40), 196), (X(90), 126), (X(150), 86), (X(184), 92, 1), (X(178), 140), (X(186), 170, 1), (X(170), 200), (X(180), 228, 1),
               (X(156), 250), (X(160), 280, 1), (X(130), 284), (X(120), 310, 1), (X(90), 290), (X(50), 250)]
        a.blob(pts, p['b'], p['d'], p['l'])
        for tip in ((184, 92), (186, 170), (180, 228), (160, 280), (120, 310)):
            a.line([(X(70), 200), (X(tip[0] - 14), tip[1] + (8 if tip[1] < 200 else -8))], 4, p['d'])


def star8(a, x, y, r, p=GOLD):
    """the eight-pointed star of Chaos on a pole top"""
    for i in range(8):
        t = math.radians(i * 45)
        d = (math.cos(t), math.sin(t))
        tip = (x + d[0] * r, y + d[1] * r)
        a.blob([(x + perp(d)[0] * r * 0.16, y + perp(d)[1] * r * 0.16), (*tip, 1), (x - perp(d)[0] * r * 0.16, y - perp(d)[1] * r * 0.16)], p['b'], p['d'], None, sharp=True, ink=3)
    a.dot(x, y, r * 0.3, p['b'], ink=3)


def skull_at(a, x, y, r):
    a.blob(ell(x, y, r, r * 0.92, 10), BONE['b'], BONE['d'], BONE['l'], ink=3)
    for s in (-1, 1):
        a.dot(x + s * r * 0.36, y + r * 0.1, r * 0.24, '#1a120c')


def flame(a, x, y, s=1.0):
    a.blob([(x - 20 * s, y + 10 * s), (x - 16 * s, y - 20 * s), (x - 4 * s, y - 4 * s), (x + 2 * s, y - 40 * s, 1), (x + 12 * s, y - 6 * s), (x + 22 * s, y - 24 * s, 1),
            (x + 24 * s, y + 12 * s), (x, y + 22 * s)], FIRE['b'], FIRE['d'], FIRE['l'], ink=3)


# ---------------------------------------------------------------- the picture of one character, and the drawings kept to ride
def pic(B, act, back=None, after=None, pre=None):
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


CH = {}   # entry id -> (B, draw): the drawing a mounted or big picture embeds again


def char(eid, B, act, back=None, after=None, pre=None, sheet=True):
    f = pic(B, act, back, after, pre)
    CH[eid] = (B, f)
    if sheet:
        SHEET.add(f'tow-bst-{eid}', f, S25)


# ---- acts: arms and weapons
def staff_act(head=None, haftp=WOOD, top_y=120, left=None):
    def act(a, B):
        limb3(a, B, (134, 194), (96, 226), (84, 270))
        haft(a, (90, top_y), (78, 360), 11, haftp)
        if head:
            head(a, 89, top_y)
        fist(a, (84, 270), B.fr, B.hand, (0, 1))
        (left or left_free)(a, B)
    return act


def bray_staff_head(a, x, y):   # a skull-topped staff, feathers and bones hanging
    a.tube([(x - 30, y + 10), (x, y - 6), (x + 30, y + 10)], 8, WOOD['b'], WOOD['d'], WOOD['l'], smoothc=True)
    skull_at(a, x, y, 20)
    for dx in (-26, 26):
        a.line([(x + dx, y + 12), (x + dx, y + 46)], 3, LEATH['d'])
        a.dot(x + dx, y + 48, 6, BONE['b'], ink=2)


def totem_head(a, x, y):   # Ruin Prophet's Grisly Totem: a crossbar hung with skulls, antlers above
    for s in (-1, 1):
        a.tube([(x, y), (x + s * 26, y - 30), (x + s * 50, y - 36)], 8, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
    a.tube([(x - 44, y + 18), (x + 44, y + 18)], 9, WOOD['b'], WOOD['d'], WOOD['l'])
    for dx in (-36, 0, 36):
        a.line([(x + dx, y + 18), (x + dx, y + 40)], 3, LEATH['d'])
        skull_at(a, x + dx, y + 48, 12)
    skull_at(a, x, y + 2, 17)
    a.dot(x, y + 4, 4, GHOST['l'])


def bell_head(a, x, y):   # Slugtongue's rusted plague bell and a hook
    a.tube([(x, y), (x + 30, y - 16), (x + 46, y + 6)], 7, IRON['b'], IRON['d'], None, smoothc=True)
    a.blob([(x - 18, y + 10), (x + 18, y + 10), (x + 22, y + 44), (x, y + 50, 1), (x - 22, y + 44)], pal('#8a6a3a', '#4a3416', '#b8985e')['b'], '#4a3416', '#b8985e')
    a.dot(x, y + 50, 6, IRON['d'], ink=2)


def moon_head(a, x, y):   # Moon Child's staff: a green crescent moon
    a.blob([(x - 30, y - 10), (x - 18, y - 34), (x + 4, y - 40, 1), (x - 6, y - 24), (x - 8, y - 4), (x + 4, y + 16), (x + 22, y + 22, 1), (x - 2, y + 22), (x - 24, y + 10)],
           MOON['b'], MOON['d'], MOON['l'])
    a.dot(x + 6, y - 8, 7, MOON['l'], ink=2)


def lance_act(a, B):   # Cruel Beastlord: The Impaler, a long barbed light lance with a skull spitted on it
    limb3(a, B, (132, 194), (90, 214), (80, 172))
    spear(a, (86, 70), (66, 382), 12, METAL, pal('#3a2a1a', '#1a100a', '#6a523a'), 54)
    for t in (0.72, 0.8):
        p = (86 + (66 - 86) * t, 70 + (382 - 70) * t)
        for s in (-1, 1):
            a.blob([(p[0], p[1] - 4), (p[0] + s * 16, p[1] - 14, 1), (p[0], p[1] + 6)], METAL['b'], METAL['d'], None, sharp=True, ink=2)
    skull_at(a, 74, 300, 16)
    fist(a, (80, 172), B.fr, B.hand, (0, -1))
    left_free(a, B)


def scourge_act(a, B):   # One-Eyed Chieftain: Scourge, an axe and a many-tailed barbed whip
    W.right_axe(a, B, 0.95)
    H = (288, 286)
    limb3(a, B, (268, 194), (308, 240), H)
    haft(a, (H[0] - 4, H[1] - 20), (H[0] + 8, H[1] + 30), 10, LEATH)
    for dx, bend in ((-26, -1), (0, 1), (26, 1)):
        tail = [(H[0] + 8, H[1] + 30), (H[0] + 8 + dx * 0.5 + bend * 10, H[1] + 64), (H[0] + 8 + dx, H[1] + 96)]
        a.line(tail, 5, LEATH['d'], smoothc=True)
        a.blob([(tail[2][0] - 6, tail[2][1]), (tail[2][0], tail[2][1] + 14, 1), (tail[2][0] + 6, tail[2][1])], METAL['b'], METAL['d'], None, sharp=True, ink=2)
    fist(a, H, B.fr, B.hand, (0, 1))


def fire_axes_act(a, B):   # Brass Bull: the Rune-tortured Axes, burning
    W.paired(a, B)
    for x, y in ((98, 344), (302, 344)):
        flame(a, x, y, 0.9)


def icons_act(a, B):   # Dark Omen Shaman: the Icons of Vilification, two staffs topped with Chaos stars
    limb3(a, B, (134, 194), (96, 220), (88, 180))
    haft(a, (92, 70), (82, 330), 9, pal('#2a2224', '#100c0e', '#544a4e'))
    star8(a, 92, 70, 30, GOLD)
    fist(a, (88, 180), B.fr, B.hand, (0, -1))
    limb3(a, B, (266, 194), (304, 220), (312, 180))
    haft(a, (308, 80), (318, 330), 9, pal('#2a2224', '#100c0e', '#544a4e'))
    a.blob(ell(308, 80, 22, 22, 12), BRASS['b'], BRASS['d'], BRASS['l'], ink=3)
    skull_at(a, 308, 80, 14)
    for s in (-1, 1):
        a.tube([(308 + s * 14, 70), (308 + s * 34, 50), (308 + s * 40, 30)], 7, BONE['b'], BONE['d'], None, smoothc=True)
    fist(a, (312, 180), B.fr, B.hand, (0, -1))


def whip_act(a, B):   # Bagrar the Tamer: a long goad-whip over the tuskeds
    limb3(a, B, (132, 194), (96, 210), (90, 168))
    haft(a, (92, 190), (86, 130), 9, LEATH)
    a.line([(86, 130), (60, 200), (70, 300), (40, 370)], 5, LEATH['d'], smoothc=True)
    fist(a, (90, 168), B.fr, B.hand, (0, -1))
    left_free(a, B)


def claw_hand(a, x, y, p, k=1.0):   # a crab's pincer for a hand
    a.blob([(x - 22 * k, y - 10 * k), (x - 34 * k, y + 30 * k), (x - 24 * k, y + 66 * k, 1), (x - 8 * k, y + 34 * k), (x - 2 * k, y)], p['b'], p['d'], p['l'])
    a.blob([(x + 2 * k, y), (x + 14 * k, y + 30 * k), (x + 8 * k, y + 58 * k, 1), (x + 24 * k, y + 28 * k), (x + 20 * k, y - 10 * k)], p['b'], p['d'], p['l'])
    a.blob(ell(x, y - 8 * k, 26 * k, 20 * k, 12), p['b'], p['d'], p['l'])


def mut_act(kind):
    def act(a, B):
        W.right_axe(a, B, 0.8)
        if kind == 'claw':
            limb3(a, B, (268, 194), (306, 236), (290, 270))
            claw_hand(a, 290, 282, pal('#b86a4a', '#6a2a1a', '#e09a7a'))
        elif kind == 'tentacle':
            for pts, w in (([(266, 194), (316, 230), (300, 290), (330, 340)], 22), ([(250, 210), (290, 260), (262, 316)], 16)):
                a.tube(pts, w, B.fur['l'], B.fur['d'], None, smoothc=True)
                for t in pts[1:]:
                    a.dot(t[0] - 6, t[1], 4, '#f0d0d8', ink=1)
        else:   # scales and a second, smaller arm
            limb3(a, B, (268, 194), (306, 240), (284, 284))
            fist(a, (284, 284), B.fr, B.hand, (0, 1))
            for x, y in ((170, 212), (186, 228), (214, 220), (230, 236), (200, 244)):
                a.blob(ell(x, y, 8, 6, 8), pal('#4a6a5a', '#1e3a2a', '#7a9a8a')['b'], '#1e3a2a', None, ink=2)
            arm(a, (240, 222), (270, 250), (250, 282), B.fur, B.fur, B.fur, w=(18, 15, 12))
            fist(a, (250, 282), 11, B.fur, (0, 1))
    return act


def mut_after(kind):
    def after(a, B):
        if kind == 'tentacle':   # extra eyes
            for x, y in ((178, 152), (222, 150), (200, 140)):
                a.dot(x, y, 6, '#fff2b0', ink=2); a.dot(x, y, 2.5, INK)
        elif kind == 'claw':   # a horn grown through the cheek
            a.tube([(176, 200), (150, 222), (140, 250)], 9, HORN['b'], HORN['d'], None, smoothc=True)
        else:
            a.tube([(200, 150), (200, 110), (214, 84)], 10, HORN['b'], HORN['d'], None, smoothc=True)   # a single horn
    return after


# ================================================================ on the infantry sheet
# ---- Mutants: Gors twisted by Chaos (a pincer, tentacles, scales), three looks
MUT = [(BX('gor', MUTS[0], horns='long', big=0.92), 'claw'), (BX('gor', MUTS[1], horns='ram', big=0.92), 'tentacle'),
       (BX('gor', MUTS[2], horns='short', big=0.92), 'scales')]
for i, (B_, kind_) in enumerate(MUT):
    SHEET.add('tow-bst-mutants' + (f'#v{i}' if i else ''), pic(B_, mut_act(kind_), after=mut_after(kind_)), S25)

# ---- Cruel Beastlord: a towering Beastlord in a cloak of flayed hide, The Impaler, a crown of horns and skulls
CRUEL BEASTLORD = BX('lord', pal('#3a2a22', '#1a100c', '#6a5446'), plate=IRON, horns='long', horns2='bull', big=1.15, cloth=pal('#b8a088', '#76604a', '#e2cab0'))
char('cruel-beastlord', CRUEL BEASTLORD, lance_act, after=lambda a, B: [skull_at(a, 200 + s * 52, 128, 11) for s in (-1, 1)])
# ---- Bagrar the Tamer (with Cruel Beastlord on the chariot): an lesser beast beast-tamer with a whip
BAGRAR = BX('lesser-beast', BROWN, horns='short', big=0.9)
char('bagrar', BAGRAR, whip_act, sheet=False)

# ---- One-Eyed Chieftain: the Dark Mail (black plate), Scourge (axe and barbed whip), one eye put out
ONE-EYED CHIEFTAIN = BX('lord', GREYF, plate=pal('#2e2c34', '#121116', '#5a5866'), horns='ram', big=1.12, cloth=pal('#5a1a14', '#2a0806', '#8a4a3e'), deco=('oneeye',))
char('one-eyed-chieftain', ONE-EYED CHIEFTAIN, scourge_act)

# ---- Dark Omen Shaman: a winged Herd Shaman, black crow wings, the Icons of Vilification
DARK OMEN SHAMAN = BX('shaman', CROW, horns='long', big=1.0, wingp=CROW, deco=('thirdeye',))
char('dark-omen-shaman', DARK OMEN SHAMAN, icons_act)

# ---- Ruin Prophet, the Prophet of Ruin: pale fur, a blood-red hooded robe, a third eye, the Grisly Totem
RUIN PROPHET = BX('shaman', PALEF, horns='ram', big=1.02, cloth=REDR, hoodp=REDR, deco=('thirdeye',))
char('ruin-prophet', RUIN PROPHET, staff_act(totem_head, top_y=110))

# ---- Slime Shaman: a bloated Plague shaman, a lolling slimy tongue, flies, a rusted plague bell
MOLOKH = BX('shaman', NURG, horns='short', horns2='long', big=1.05, cloth=pal('#5a5a2a', '#2a2a10', '#8a8a5a'), belly=pal('#a0a466', '#5e6230', '#cace96'), deco=('tongue', 'flies'))
char('slime-shaman', MOLOKH, staff_act(bell_head, IRON, top_y=118))

# ---- Four-Horned Raider: an lesser beast with four horns, stolen crowns on them, two hand weapons
FOUR-HORNED RAIDER = BX('lesser-beast', DARK, horns='bull', horns2='long', big=0.92, deco=('crowns',))
char('four-horned-raider', FOUR-HORNED RAIDER, lambda a, B: W.paired(a, B))

# riders kept for the mounted pictures: the chieftains (bm's Beastlord, an axe) and the Herd Shamans (bm's shaman, a staff)
CH['chieftains'] = (LORD, figure(LORD, 'axe', False))
SHAMAN = BX('shaman', GREYF, horns='long', cloth=pal('#5a6a3a', '#2a3a1a', '#8a9a6a'))
char('herd-shamans', SHAMAN, staff_act(bray_staff_head), sheet=False)


# ================================================================ BIG sheet
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def add_big(key, fn, base, ov=1.6, vs=()):
    BIGS.add(key, fn, base, ov, canvas(base, ov))
    for j, v in enumerate(vs, 1):
        BIGS.add(f'{key}#v{j}', v, base, ov, canvas(base, ov))


def ride(a, eid, cx, cy, k=1.0):
    """embed character eid's drawing, legs off, as a rider"""
    B, f = CH[eid]
    B.nolegs = True
    try:
        art = f()
    finally:
        B.nolegs = False
    embed(a, art, cx, cy, 200, 220, k, drop_shadow=True)


def big_char(eid, base, ov, k, after=None, before=None):
    """a big character on foot: its drawing embedded at k on the real canvas"""
    w, h = canvas(base, ov)

    def draw():
        a = Big(w, h)
        a.shadow(w / 2, h / 2 + 10, w * 0.36, h * 0.34)
        if before:
            before(a, w / 2, h / 2, k)
        embed(a, CH[eid][1](), w / 2, h / 2, 200, 220, k, drop_shadow=True)
        if after:
            after(a, w / 2, h / 2, k)
        return a
    return draw


# ---- Chaos Shaper (40 x 40): the spirit-beast, shadow-coated, a beast skull for a face, vast antlers,
#      the Bray-Staff of Chaos Shaper; wisps of shadow about him
CHAOS SHAPER = BX('shaman', SHADOW, horns='short', big=1.08, cloth=pal('#2a2232', '#100c16', '#544a60'), deco=('skull', 'antlers'))
char('chaos-shaper', CHAOS SHAPER, staff_act(bray_staff_head, pal('#3a3040', '#16101a', '#6a5e72')), sheet=False)


def wisps(a, cx, cy, k):
    for i in range(7):
        t = math.radians(i * 51 + 20)
        x0, y0 = cx + math.cos(t) * 150 * k / 1.4, cy + math.sin(t) * 140 * k / 1.4
        a.line([(x0, y0), (x0 + math.cos(t + 1.2) * 40, y0 + math.sin(t + 1.2) * 40), (x0 + math.cos(t + 0.4) * 70, y0 + math.sin(t + 0.4) * 70)], 9,
               '#6a5a80', smoothc=True, opacity=0.6)


add_big('tow-bst-chaos-shaper', big_char('chaos-shaper', (40, 40), 1.6, 1.42, before=wisps), (40, 40))

# ---- Brass Bull (40 x 40): a minotaur whose body has turned to brass, the two Rune-tortured Axes aflame
BRASS BULL = BX('minotaur', BRASSF, horns='bull', big=1.0)
BRASS BULL.plate = None


def brass_seams(a, B):   # rivets and plate seams over the brass torso
    for x in (168, 200, 232):
        a.line([(x, 196), (x, 246)], 3, BRASSF['d'])
    for x, y in ((156, 206), (244, 206), (176, 236), (224, 236)):
        a.dot(x, y, 4, BRASSF['l'], ink=1)


char('brass-bull', BRASS BULL, fire_axes_act, pre=brass_seams, sheet=False)
add_big('tow-bst-brass-bull', big_char('brass-bull', (40, 40), 1.6, 1.46), (40, 40))


# ---- the centaur beast chiefs (bm's centaur beast frame): Centaur Lord with Mansmasher and the Skull of the Unicorn Lord,
#      the Warhoof with a great axe and a wine-skin
def unicorn_skull(a, B):
    x, y = 236, 214
    a.blob([(x - 18, y - 16), (x + 18, y - 16), (x + 14, y + 20), (x, y + 30, 1), (x - 14, y + 20)], BONE['l'], BONE['d'], BONE['l'], ink=3)
    a.tube([(x, y - 14), (x + 4, y - 50)], 8, pal('#f0e6c8', '#a89a72', '#ffffff')['b'], '#a89a72', '#ffffff')
    for s in (-1, 1):
        a.dot(x + s * 7, y, 4, '#1a120c')


def mansmasher(a, B):   # a huge spiked two-handed maul
    from tow_token_svg4 import RH, LH

    def w():
        u = unit(V(RH, LH))
        haft(a, add(RH, u, -50), add(LH, u, 60), 14, WOOD)
        hd = add(LH, u, 80)
        for i in range(8):
            t = math.radians(i * 45 + 20)
            d = (math.cos(t), math.sin(t))
            a.blob([add(hd, perp(d), 7), (*add(hd, d, 40), 1), add(hd, perp(d), -7)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
        a.blob(ell(hd[0], hd[1], 28, 28, 12), IRON['b'], IRON['d'], IRON['l'])
    both_front(a, B, w)


CENTAUR LORD = BX('lord', pal('#6a6058', '#36302a', '#9a9088'), plate=IRON, horns='long', big=1.1, cloth=BLOOD)
char('centaur-lord', CENTAUR LORD, mansmasher, pre=unicorn_skull, sheet=False)
WARHOOF = BX('lord', BROWN, plate=IRON, horns='ram', horns2='long', big=1.06, cloth=pal('#4a3a20', '#22180a', '#7a6a48'))


def wineskin(a, B):
    a.blob(ell(150, 236, 20, 26, 10, 20), LEATH['b'], LEATH['d'], LEATH['l'], ink=3)


char('warhoof', WARHOOF, lambda a, B: both_front(a, B, lambda: __import__('tow_token_svg4').great_axe_front(a, METAL, WOOD, 1.1)), pre=wineskin, sheet=False)


def centaur-beast_ch(eid, coat, mane=pal('#2a1a10', '#100804', '#4a3420')):
    def draw():
        a = Big(480, 960)
        a.shadow(240, 500, 108, 300)
        h = fresh(400, 800, a)
        horse(h, coat, mane)
        embed(a, h, 240, 90, 200, 60, 1.2)
        ride(a, eid, 240, 520, 1.04)
        return a
    return draw


add_big('tow-bst-centaur-lord', centaur-beast_ch('centaur-lord', pal('#5a5048', '#2a241e', '#8a8076')), (30, 60))
add_big('tow-bst-warhoof', centaur-beast_ch('warhoof', BROWN), (30, 60))


# ---- Moon Child, on Umbralok (25 x 50): a pale lesser-beast-shaman lit green by the Chaos moon, a crescent
#      staff, riding a hulking horned Chaos beast with too many eyes
MOON CHILD = BX('shaman', pal('#a8b498', '#62705a', '#d6e2c6'), horns='short', horns2='ram', big=0.95, cloth=pal('#3a5a2a', '#1a2e10', '#6a8a52'), deco=('thirdeye',))
char('moon-child-son-of-darkmoon', MOON CHILD, staff_act(moon_head, pal('#3a3a2a', '#16160e', '#6a6a52'), top_y=110), sheet=False)
UMBRA = pal('#4a4652', '#1e1a24', '#7a7484')


def umbralok_art(o, coat=UMBRA):
    NOR.wolf_art(o, coat, eye=MOON['l'])
    cx = 325
    for y in range(470, 740, 54):   # bony spines down its back
        o.blob([(cx - 18, y), (cx, y - 58, 1), (cx + 18, y)], BONE['b'], BONE['d'], BONE['l'], sharp=True, ink=3)
    for s in (-1, 1):   # great horns
        o.tube([(cx + s * 40, 850), (cx + s * 110, 810), (cx + s * 150, 870), (cx + s * 128, 930)], 26, HORN['b'], HORN['d'], HORN['l'], smoothc=True)
    for x, y in ((cx - 18, 850), (cx + 18, 850), (cx - 50, 900), (cx + 50, 900)):   # extra eyes
        o.dot(x, y, 8, MOON['l'], ink=2); o.dot(x, y, 3, INK)
    return o


def moon child():
    a = Big(400, 800)
    a.shadow(200, 400, 92, 320)
    o = fresh(a.w, a.h, a)
    o.w, o.h = 650, 1083
    umbralok_art(o)
    embed(a, o, 200, 420, 325, 541, 0.68)
    ride(a, 'moon-child-son-of-darkmoon', 200, 370, 0.9)
    return a


add_big('tow-bst-moon-child-son-of-darkmoon', moon child, (25, 50))


# ---- Warhounds (25 x 50): mangy Chaos hounds, raw hide, bone spurs, spiked collars, three looks
HOUNDS = [pal('#6a4a3a', '#34201a', '#9a7a66'), pal('#4a443e', '#201c18', '#7a726a'), pal('#8a6a4a', '#4a3420', '#b89a76')]


def hound_art(o, coat, spurs=True, raw=True):
    NOR.wolf_art(o, coat, eye='#ff3b1f')
    cx = 325
    if raw:   # patches of raw, hairless hide
        for x, y, r in ((cx - 50, 560, 34), (cx + 46, 640, 28), (cx + 20, 500, 22)):
            o.blob(ell(x, y, r, r * 0.8, 10), RAWF['b'], RAWF['d'], RAWF['l'], ink=3)
    if spurs:
        for y in range(480, 720, 60):
            o.blob([(cx - 14, y), (cx, y - 46, 1), (cx + 14, y)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    o.line([(cx - 60, 800), (cx + 60, 800)], 18, IRON['b'])   # a spiked collar
    for x in range(int(cx - 50), int(cx + 60), 25):
        o.blob([(x - 6, 806), (x, 830, 1), (x + 6, 806)], METAL['b'], METAL['d'], None, sharp=True, ink=2)
    return o


def warhound(coat, **kw):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 80, 320)
        o = fresh(a.w, a.h, a)
        o.w, o.h = 650, 1083
        hound_art(o, coat, **kw)
        embed(a, o, 200, 400, 325, 541, 0.7)
        return a
    return draw


add_big('tow-bst-warhounds', warhound(HOUNDS[0]), (25, 50), vs=[warhound(HOUNDS[1], raw=False), warhound(HOUNDS[2], spurs=False)])


# ---- Balewolves (50 x 50): huge black wolves armoured in bone, red-eyed, trailing shadow
def balewolf(coat=pal('#2e2a2e', '#100e10', '#5a545a')):
    def draw():
        a = Big(800, 800)
        a.shadow(400, 410, 220, 330)
        o = fresh(a.w, a.h, a)
        o.w, o.h = 650, 1083
        NOR.wolf_art(o, coat, eye='#ff2a10', scars=True)
        cx = 325
        for y in range(450, 740, 48):   # overlapping bone plates down the back
            o.blob(ell(cx, y, 46, 26, 12), BONE['b'], BONE['d'], BONE['l'], ink=3)
        for s in (-1, 1):
            o.blob(ell(cx + s * 82, 520, 34, 46, 10, s * 20), BONE['b'], BONE['d'], BONE['l'], ink=3)
        o.blob([(cx - 40, 840), (cx + 40, 840), (cx + 30, 880), (cx - 30, 880)], BONE['b'], BONE['d'], None, ink=3)   # a bone brow
        embed(a, o, 400, 400, 325, 630, 0.92)
        return a
    return draw


add_big('tow-bst-balewolves', balewolf(), (50, 50))


# ---- Trolls (40 x 40): Chaos-warped forest trolls, mossy grey-green, warts and a pair of crooked horns
TSK = [pal('#7a8a62', '#3e4a2e', '#a8b892'), pal('#6a7a6a', '#36423a', '#9aaa9a'), pal('#8a8a6a', '#4a4a32', '#b8b898')]


def btroll(i):
    t = NOR.N(i, kind='bare', nhat='none', skin=TSK[i % 3], hair='grey', beard=False, slim=1.34, look=(NOR.NBRN, NOR.NGRN), furc=NOR.FURD, paint=MOSS, fur=(i % 2 == 1))
    t.pants = pal('#5a5040', '#2a2418', '#8a8068')
    t.hairp = TSK[i % 3]   # bald: the scalp in the skin colour, not a grey dome
    return t


def troll_extra(a, cx, cy, k):
    x, y = cx, cy + (184 - 245) * k
    for s in (-1, 1):   # crooked horns
        a.tube([(x + s * 18 * k, y - 22 * k), (x + s * 40 * k, y - 44 * k), (x + s * 34 * k, y - 66 * k)], 9 * k, HORN['b'], HORN['d'], None, smoothc=True)
    for dx, dy in ((-44, 20), (40, 30), (-10, 60), (60, -10)):   # warts on the shoulders and back
        a.dot(x + dx * k, y + dy * k, 5 * k, TSK[0]['d'], ink=2)


KT = [('', 'sword'), ('-paired', 'paired'), ('-great', 'club')]
for suf, w_ in KT:
    add_big('tow-bst-trolls' + suf, NOR.big_of(btroll(0), w_, (40, 40), 1.3, ov=1.3, extra=troll_extra), (40, 40), 1.3,
            vs=[NOR.big_of(btroll(j), w_, (40, 40), 1.3, ov=1.3, extra=troll_extra) for j in (1, 2)])


# ---- Spawn of Chaos (40 x 40): a heap of beast-flesh, a goat skull for a head, tentacles, a pincer, hooves, eyes
SPAWNF = pal('#9a6a6a', '#5a2e32', '#c89a9a')


def spawn_art(a, cx, cy, k, fur=SPAWNF):
    for ang_, L, w in ((200, 180, 30), (240, 160, 26), (300, 190, 28), (340, 150, 24), (30, 170, 30), (150, 160, 26)):
        t = math.radians(ang_)
        d = (math.cos(t), math.sin(t)); n = perp(d)
        pts = [(cx + d[0] * 60 * k, cy + d[1] * 60 * k), (cx + (d[0] * L * 0.55 + n[0] * 26) * k, cy + (d[1] * L * 0.55 + n[1] * 26) * k),
               (cx + (d[0] * L * 0.85 - n[0] * 20) * k, cy + (d[1] * L * 0.85 - n[1] * 20) * k), (cx + (d[0] * L + n[0] * 12) * k, cy + (d[1] * L + n[1] * 12) * k)]
        a.tube(pts, w * k, fur['l'], fur['d'], None, smoothc=True)
    for hip, hoof in (((cx - 70 * k, cy + 70 * k), (cx - 120 * k, cy + 130 * k)), ((cx + 80 * k, cy + 50 * k), (cx + 140 * k, cy + 90 * k))):   # goat legs
        limb(a, hip, hoof, 40 * k, 28 * k, BROWN)
        a.blob(ell(hoof[0], hoof[1], 16 * k, 13 * k, 10), BLACKC['b'], BLACKC['d'], None, ink=3)
    a.blob([(cx - 120 * k, cy - 20 * k), (cx - 96 * k, cy - 100 * k), (cx - 10 * k, cy - 128 * k), (cx + 84 * k, cy - 104 * k), (cx + 126 * k, cy - 20 * k),
            (cx + 110 * k, cy + 70 * k), (cx + 30 * k, cy + 116 * k), (cx - 60 * k, cy + 110 * k), (cx - 116 * k, cy + 56 * k)], fur['b'], fur['d'], fur['l'])
    for x, y, r in ((-70, -40, 34), (50, -60, 30), (70, 40, 28)):   # tufts of goat hair over the flesh
        a.blob([(cx + (x - r) * k, cy + y * k), (cx + x * k, cy + (y - r) * k, 1), (cx + (x + r) * k, cy + y * k), (cx + x * k, cy + (y + r * 0.6) * k)], BROWN['b'], BROWN['d'], BROWN['l'], ink=3)
    for x, y in ((-20, -30), (30, -10), (-50, 20), (80, -70), (0, 40)):
        a.dot(cx + x * k, cy + y * k, 10 * k, '#fff3b0', ink=3); a.dot(cx + x * k, cy + y * k, 4 * k, INK)
    claw_hand(a, cx - 128 * k, cy + 40 * k, pal('#b86a4a', '#6a2a1a', '#e09a7a'), 1.4 * k)
    beast_head(a, (cx + 10 * k, cy + 90 * k), 44 * k, BONE, 'ram')   # a goat skull of a head
    a.blob(ell(cx + 10 * k, cy + 150 * k, 34 * k, 16 * k, 10), '#4a0e18', '#20050a', None, ink=3)


def spawn_bm(mark=None):
    def draw():
        a = Big(640, 640)
        a.shadow(320, 330, 230, 220)
        spawn_art(a, 320, 300, 1.25)
        return a
    return draw


add_big('tow-bst-spawn-of-chaos', spawn_bm(), (40, 40))


# ---- Giant Spawn of Chaos (50 x 100): a mountain of mutated beast, many horns, a ram skull and a gaping maw
def giant_spawn():
    a = Big(650, 1300)
    cx, cy = 325, 640
    a.shadow(cx, cy, 270, 520)
    F = pal('#8a6a5a', '#4a3226', '#b89a88')
    for ang_, L, w in ((200, 280, 46), (230, 330, 44), (260, 360, 48), (290, 360, 48), (320, 330, 44), (345, 290, 44),
                       (160, 270, 44), (20, 280, 46)):
        t = math.radians(ang_)
        d = (math.cos(t), math.sin(t)); n = perp(d)
        pts = [(cx + d[0] * 100, cy + d[1] * 100), (cx + d[0] * L * 0.55 + n[0] * 34, cy + d[1] * L * 0.55 + n[1] * 34),
               (cx + d[0] * L * 0.85 - n[0] * 26, cy + d[1] * L * 0.85 - n[1] * 26), (cx + d[0] * L + n[0] * 18, cy + d[1] * L + n[1] * 18)]
        a.tube(pts, w, SPAWNF['b'], SPAWNF['d'], SPAWNF['l'], smoothc=True)
    for hip, hoof in (((cx - 150, 520), (cx - 240, 420)), ((cx + 150, 520), (cx + 240, 430)), ((cx - 150, 820), (cx - 230, 930)), ((cx + 160, 800), (cx + 250, 900))):
        limb(a, hip, hoof, 74, 52, BROWN)
        a.blob(ell(hoof[0], hoof[1], 30, 24, 10), BLACKC['b'], BLACKC['d'], None, ink=4)
    a.blob([(cx - 190, cy - 160), (cx - 120, cy - 300), (cx, cy - 330), (cx + 130, cy - 290), (cx + 200, cy - 120), (cx + 200, cy + 120),
            (cx + 110, cy + 260), (cx - 90, cy + 270), (cx - 200, cy + 130)], F['b'], F['d'], F['l'])
    for x, y, r in ((cx - 80, cy - 160, 50), (cx + 80, cy - 120, 44), (cx - 100, cy + 60, 40), (cx + 90, cy + 90, 42)):   # shaggy fur
        a.blob([(x - r, y), (x, y - r, 1), (x + r, y), (x, y + r * 0.6)], BROWN['b'], BROWN['d'], BROWN['l'], ink=4)
    for x, y, s in ((cx - 140, cy - 220, -1), (cx + 140, cy - 200, 1), (cx - 60, cy - 280, -1), (cx + 50, cy - 300, 1), (cx + 170, cy, 1), (cx - 170, cy + 20, -1)):
        a.tube([(x, y), (x + s * 50, y - 40), (x + s * 50, y - 90)], 22, HORN['b'], HORN['d'], HORN['l'], smoothc=True)
    for x, y in ((cx - 40, cy - 80), (cx + 50, cy - 50), (cx - 110, cy - 20), (cx + 120, cy - 150), (cx, cy - 200), (cx + 20, cy + 40)):
        a.dot(x, y, 15, '#fff3b0', ink=4); a.dot(x, y, 7, INK)
    claw_hand(a, cx - 210, cy + 200, pal('#b86a4a', '#6a2a1a', '#e09a7a'), 2.2)
    beast_head(a, (cx + 10, cy + 260), 96, BONE, 'ram')
    a.blob(ell(cx + 10, cy + 390, 90, 40, 12), '#4a0e18', '#20050a', None)
    for i in range(8):
        x = cx - 60 + i * 20
        a.blob([(x - 8, cy + 366), (x, cy + 400, 1), (x + 8, cy + 366)], BONE['l'], BONE['d'], None, sharp=True, ink=3)
    return a


add_big('tow-bst-giant-spawn-of-chaos', giant_spawn, (50, 100), 1.3)


# ---- Dragon Ogres (40 x 40) and the Elder (50 x 50): storm-blue scales, a bronze-plated ogre torso, ram horns,
#      a shaggy mane, lightning crackling over them. Drawn on woc's 542 x 812 dragon ogre frame, embedded to fit.
def lightning(a, pts, w=5):
    a.line(pts, w + 4, '#2a4a7a')
    a.line(pts, w, LIGHT)


def dragon_ogre_art(kit='hand', role=None, coat=STORM, mane=pal('#5a4a3a', '#2a2018', '#8a7a68'), elder=False, horns='ram', armour='bronze'):
    """(2026-11-27, rdb run: the three looks differed only slightly) horns: ram | swept (long, straight back) | bull (out and
    forward); armour: bronze (breastplate, shoulder plates) | iron (black iron, spiked pauldrons, a chain) | none (bare scales,
    pale war paint)"""
    a = Big(542, 812)
    MET = {'bronze': BRASS, 'iron': IRON, 'none': None}[armour]
    cx = 271
    tw = 44 if elder else 36
    a.tube([(cx, 300), (cx + 34, 200), (cx - 24, 110), (cx + 20, 60)], tw, coat['b'], coat['d'], coat['l'], smoothc=True)
    for hip, paw in (((cx - 70, 300), (cx - 124, 236)), ((cx + 70, 300), (cx + 124, 236)), ((cx - 74, 470), (cx - 130, 520)), ((cx + 74, 470), (cx + 130, 520))):
        limb(a, hip, paw, 58, 40, coat)
        for kk in (-1, 0, 1):
            a.blob([(paw[0] + kk * 12 - 5, paw[1]), (paw[0] + kk * 14, paw[1] + (24 if paw[1] > 400 else -24), 1), (paw[0] + kk * 12 + 5, paw[1])], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    a.blob(ell(cx, 340, 104, 150, 16), coat['b'], coat['d'], coat['l'])
    a.blob(ell(cx, 360, 60, 110, 14), STORMB['b'], STORMB['d'], STORMB['l'], ink=3)   # the paler belly-scales along the back
    for y in range(220, 460, 40):   # a ridge of shaggy hair down the spine
        a.blob([(cx - 14, y), (cx, y - 34, 1), (cx + 14, y)], mane['b'], mane['d'], None, ink=3)
    lightning(a, [(cx - 80, 260), (cx - 50, 300), (cx - 70, 330), (cx - 36, 380)])
    lightning(a, [(cx + 76, 300), (cx + 50, 340), (cx + 70, 370), (cx + 40, 420)])
    torso(a, cx, 520, 108 if elder else 100, 72, coat)
    if MET:   # the breastplate
        a.blob([(cx - 66, 500), (cx + 66, 500), (cx + 56, 560), (cx, 576, 1), (cx - 56, 560)], MET['b'], MET['d'], MET['l'], ink=4)
        if armour == 'iron':   # a heavy chain across it
            a.line([(cx - 90, 488), (cx, 540), (cx + 90, 488)], 8, METAL['d'])
            for t in range(7):
                a.dot(cx - 72 + t * 24, 500 + 36 - abs(t - 3) * 12, 5, METAL['l'], ink=2)
    else:   # bare scales: pale war paint across the chest
        for s_ in (-1, 1):
            a.line([(cx + s_ * 20, 500), (cx + s_ * 60, 552)], 7, '#f0ece0')
            a.line([(cx + s_ * 46, 496), (cx + s_ * 84, 536)], 5, '#f0ece0')
    aw = (58, 48, 38) if elder else (56, 46, 36)
    if kit in ('great', 'halberd'):
        for S_, E, H in (((cx - 82, 510), (cx - 116, 590), (cx - 60, 626)), ((cx + 82, 510), (cx + 120, 584), (cx + 70, 614))):
            arm(a, S_, E, H, coat, coat, coat, w=aw, gaunt=MET)
        fist(a, (cx - 60, 626), 25, coat, (0, 1))
        u = unit(V((cx - 60, 626), (cx + 70, 614)))
        if kit == 'great':
            haft(a, add((cx - 60, 626), u, -60), add((cx + 70, 614), u, 90), 17)
            axe_head(a, add((cx + 70, 614), u, 70), u, 1, 1.45)
            axe_head(a, add((cx + 70, 614), u, 70), u, -1, 1.1)
        else:
            haft(a, add((cx - 60, 626), u, -80), add((cx + 70, 614), u, 130), 16)
            axe_head(a, add((cx + 70, 614), u, 108), u, 1, 1.25, beard=1)
            f = T.local(add((cx + 70, 614), u, 130), u, 1)
            a.blob([f(-4, -9), (*f(50, 0), 1), f(-4, 9)], METAL['b'], METAL['d'], METAL['l'])
        fist(a, (cx + 70, 614), 25, coat, (0, 1))
    else:
        n = 2 if kit == 'paired' else 1
        for i, (S_, E, H, side) in enumerate((((cx - 82, 510), (cx - 126, 570), (cx - 112, 630), 1), ((cx + 82, 510), (cx + 126, 570), (cx + 112, 630), -1))):
            arm(a, S_, E, H, coat, coat, coat, w=aw, gaunt=MET)
            if i < n:
                u = unit((-0.12 * side, 1))
                haft(a, add(H, u, -30), add(H, u, 90), 14)
                axe_head(a, add(H, u, 76), u, side, 1.05)
            fist(a, H, 25, coat, (0, 1))
    for s in (-1, 1):   # shoulder plates
        if armour == 'bronze':
            a.blob(ell(cx + s * 84, 500, 34, 26, 12, s * 15), BRASS['b'], BRASS['d'], BRASS['l'], ink=4)
        elif armour == 'iron':   # black iron pauldrons, three spikes each
            a.blob(ell(cx + s * 86, 500, 40, 30, 12, s * 15), IRON['b'], IRON['d'], IRON['l'], ink=4)
            for t in (-1, 0, 1):
                bx, by = cx + s * (86 + t * 6), 494 + t * 16
                a.blob([(bx - s * 4, by - 7), (bx + s * 40, by + t * 6, 1), (bx - s * 4, by + 7)], METAL['l'], METAL['d'], None, sharp=True, ink=3)
    x, y, r = cx, 500, 50
    hair = pal('#e2ded2', '#9a968a', '#ffffff') if elder else mane
    a.blob([(x - r * 1.3, y - r * 0.2), (x - r * 0.9, y - r * 1.3), (x, y - r * 1.6, 1), (x + r * 0.9, y - r * 1.3), (x + r * 1.3, y - r * 0.2), (x, y + r * 0.3)],
           hair['b'], hair['d'], hair['l'])   # the mane back over the shoulders
    for s in (-1, 1):
        if horns == 'ram':   # ram horns curling forward
            a.tube([(x + s * r * 0.5, y - r * 0.3), (x + s * r * 1.25, y - r * 0.6), (x + s * r * 1.55, y + r * 0.1), (x + s * r * 1.2, y + r * 0.6)], r * 0.34,
                   BONE['b'], BONE['d'], BONE['l'], smoothc=True)
        elif horns == 'swept':   # long straight horns swept back over the shoulders, dark-tipped
            a.blob([(x + s * r * 0.3, y - r * 0.2), (x + s * r * 0.9, y - r * 1.6), (x + s * r * 1.05, y - r * 2.5, 1), (x + s * r * 0.62, y - r * 1.5), (x + s * r * 0.05, y - r * 0.5)],
                   '#3a3430', '#141210', '#6a625a')
        else:   # bull horns: straight out to the sides, then hooked forward
            a.tube([(x + s * r * 0.5, y - r * 0.2), (x + s * r * 1.5, y - r * 0.35), (x + s * r * 2.0, y + r * 0.2), (x + s * r * 1.95, y + r * 0.85)], r * 0.3,
                   BONE['l'], BONE['d'], BONE['b'], smoothc=True)
    a.blob(ell(x, y + r * 0.5, r * 0.72, r * 0.55, 12), STORMB['b'], STORMB['d'], STORMB['l'])
    a.blob(ell(x, y, r * 0.88, r * 0.82, 14), STORMB['b'], STORMB['d'], STORMB['l'])
    if not elder:   # a short dark beard
        a.blob([(x - r * 0.4, y + r * 0.75), (x, y + r * 1.35, 1), (x + r * 0.4, y + r * 0.75)], mane['b'], mane['d'], mane['l'], ink=4)
    if elder:   # a long white beard
        a.blob([(x - r * 0.5, y + r * 0.6), (x, y + r * 1.8, 1), (x + r * 0.5, y + r * 0.6)], hair['b'], hair['d'], hair['l'])
    for s in (-1, 1):
        a.dot(x + s * r * 0.33, y + r * 0.45, 5, LIGHT, ink=2)
    if role == 'champion':   # the Leader: a bronze crest
        a.blob([(x - 8, y - r * 0.7), (x, y - r * 1.5, 1), (x + 8, y - r * 0.7)], BRASS['b'], BRASS['d'], None, ink=3)
    if elder:   # Storm Call: lightning about the elder's head
        lightning(a, [(x - 120, y - 60), (x - 90, y - 20), (x - 110, y + 10), (x - 80, y + 50)], 6)
        lightning(a, [(x + 120, y - 70), (x + 96, y - 30), (x + 118, y), (x + 86, y + 44)], 6)
    return a


LOOK3 = [('ram', 'bronze'), ('swept', 'iron'), ('bull', 'none')]


def dragon_ogre(kit='hand', role=None, coat=STORM, mane=pal('#5a4a3a', '#2a2018', '#8a7a68'), look=0):
    def draw():
        a = Big(640, 640)
        a.shadow(320, 330, 230, 270)
        h, ar = LOOK3[look]
        embed(a, dragon_ogre_art(kit, role, coat, mane, horns=h, armour=ar), 320, 316, 271, 400, 0.8, drop_shadow=True)
        return a
    return draw


DOC = [STORM, pal('#5a7a4a', '#2a3e22', '#8aaa76'), pal('#8a4a3a', '#44201a', '#ba7a66')]   # storm blue, bronze-green, dusky red
DOM = [pal('#5a4a3a', '#2a2018', '#8a7a68'), pal('#3a3230', '#16120e', '#6a5e58'), pal('#7a5a3a', '#3e2a16', '#a88a62')]
for suf, kit_ in (('', 'hand'), ('-paired', 'paired'), ('-halberd', 'halberd'), ('-great', 'great')):
    add_big('tow-bst-dragon-ogres' + suf, dragon_ogre(kit_), (40, 40), vs=[dragon_ogre(kit_, None, DOC[j], DOM[j], j) for j in (1, 2)])
add_big('tow-bst-dragon-ogres-champion', dragon_ogre('hand', 'champion'), (40, 40))


def elder(kit='great'):
    def draw():
        a = Big(800, 800)
        a.shadow(400, 410, 290, 330)
        embed(a, dragon_ogre_art(kit, None, pal('#3e5470', '#1a2638', '#7090ae'), elder=True), 400, 392, 271, 400, 0.98, drop_shadow=True)
        return a
    return draw


for suf, kit_ in (('', 'hand'), ('-paired', 'paired'), ('-great', 'great')):
    add_big('tow-bst-dragon-ogre-elder' + suf, elder(kit_), (50, 50))


# ---- the Chimera (50 x 50): a dark-maned beast with three heads (a black goat in the middle, a lion, a fire-breathing
#      dragon), leathery wings and a serpent for a tail; drawn on woc's 650 x 1083 frame, embedded at 0.72
def chimera_bm():
    t = Big(650, 1083)
    cx = 325
    t.shadow(cx, 560, 230, 400)
    COAT = pal('#6a3a2a', '#341a10', '#9a6a52')
    SNAKE = pal('#5a7a3a', '#2e4a1a', '#8aaa6a')
    t.tube([(cx, 440), (cx + 50, 330), (cx - 30, 240), (cx + 20, 150)], 30, SNAKE['b'], SNAKE['d'], SNAKE['l'], smoothc=True)   # the serpent tail
    t.blob(ell(cx + 20, 128, 30, 36, 12), SNAKE['b'], SNAKE['d'], SNAKE['l'])
    for s in (-1, 1):
        t.dot(cx + 20 + s * 12, 118, 5, '#ffd23a', ink=2)
    four_legs(t, cx, COAT, BONE)
    t.blob(ell(cx, 580, 110, 190, 16), COAT['b'], COAT['d'], COAT['l'])
    wings(t, cx, p=pal('#4a3a2a', '#221a10', '#7a6a52'), small=True)
    for sgn in (-1, 1):
        t.tube([(cx + sgn * 30, 740), (cx + sgn * 84, 810), (cx + sgn * 126, 860)], 70, COAT['b'], COAT['d'], COAT['l'], smoothc=True)
    t.tube([(cx, 740), (cx, 830)], 96, COAT['b'], COAT['d'], COAT['l'])
    dragon_head(t, (cx - 126, 870), (-0.35, 1), pal('#4a6a3a', '#22381a', '#7a9a62'), size=0.72, flame=FIRE)
    keep = WB.TAWNY, WB.MANE2
    WB.TAWNY, WB.MANE2 = pal('#a07a44', '#5e4420', '#d0aa70'), pal('#2a1a12', '#100806', '#544034')
    try:
        lion_head(t, (cx + 130, 880), 0.82)
    finally:
        WB.TAWNY, WB.MANE2 = keep
    beast_head(t, (cx, 890), 80, pal('#4e484c', '#1e1a1c', '#7e767a'), 'long')   # the black goat's head, long horns back
    a = Big(800, 800)
    a.shadow(400, 410, 300, 300)
    embed(a, t, 400, 400, 325, 590, 0.8, drop_shadow=True)
    return a


add_big('tow-bst-chimera', chimera_bm, (50, 50))


# ---- the Giant (50 x 50): a Chaos-touched giant, ram horns grown from his brow, a goat-hide kilt, a tree-trunk club
GIANT = NOR.N(1, kind='bare', nhat='none', skin=pal('#c09a7a', '#7e5a40', '#e8c4a4'), hair='brown', beard=True, slim=1.3, look=(NOR.NBRN, NOR.NRED), furc=NOR.FURB, fur=True, paint=pal('#6a2a22', '#3a100a', '#9a5a4a'))
GIANT.pants = pal('#6a5a40', '#32281a', '#9a8a68')


def giant_extra(a, cx, cy, k):
    x, y = cx, cy + (186 - 245) * k
    for s in (-1, 1):   # ram horns grown from the brow
        a.tube([(x + s * 16 * k, y - 18 * k), (x + s * 44 * k, y - 34 * k), (x + s * 56 * k, y - 6 * k), (x + s * 42 * k, y + 14 * k)], 11 * k,
               HORN['b'], HORN['d'], HORN['l'], smoothc=True)
    for dx, dy in ((-40, 50), (36, 60)):   # a mutated eye, a fanged boil
        a.dot(x + dx * k, y + dy * k, 6 * k, '#fff2b0', ink=2); a.dot(x + dx * k, y + dy * k, 2.5 * k, INK)


add_big('tow-bst-giant', NOR.big_of(GIANT, 'club', (50, 50), 2.0, ov=1.3, extra=giant_extra), (50, 50), 1.3)


# ================================================================ characters on the mounts they buy
def tusk_chariot(crew):
    """bm's Tusked Chariot, its crew drawn by crew(a, cx)"""
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 220, 520)
        a.tube([(cx, 470), (cx, 1000)], 20, WOOD['b'], WOOD['d'], WOOD['l'])
        OGB.car(a, cx, 170, 480, lambda: crew(a, cx))
        for x in (cx - 92, cx + 92):
            OGB.boar(a, x, 520, 0.82, BROWN)
        return a
    return draw


def crew_char(eid, k=1.1, mate=None):
    def crew(a, cx):
        if mate:
            mate(a, cx)
        else:
            BM.beast_on(a, GOR[0], 'spear', False, cx - 80, 340, 0.88)
        ride(a, eid, cx + 46, 300, k)
    return crew


add_big('tow-bst-chieftains-tusked-chariot', tusk_chariot(crew_char('chieftains')), (50, 100), 1.3)
add_big('tow-bst-herd-shamans-tusked-chariot', tusk_chariot(crew_char('herd-shamans')), (50, 100), 1.3)
add_big('tow-bst-cruel-beastlord-tusked-chariot', tusk_chariot(crew_char('cruel-beastlord', 1.12, lambda a, cx: ride(a, 'bagrar', cx - 86, 360, 0.92))), (50, 100), 1.3)


def ramhorn_ridden(eid, k=1.2):
    """bm's Ramhorn, its howdah carrying the character instead of two great beasts"""
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 240, 520)
        R = pal('#6a5a48', '#322818', '#a08c70')
        a.tube([(cx, 800), (cx + 20, 880)], 40, R['b'], R['d'], R['l'])
        four_legs(a, cx, R, BONE, front=480, back=860)
        a.blob(ell(cx, 680, 170, 300, 16), R['b'], R['d'], R['l'])
        for x, y in ((cx - 70, 520), (cx + 80, 620), (cx - 60, 760), (cx + 70, 850)):
            a.blob([(x - 30, y), (x, y - 40, 1), (x + 30, y), (x, y + 24)], R['l'], R['d'], None, ink=2)
        a.tube([(cx, 900), (cx, 980)], 120, R['b'], R['d'], R['l'])
        beast_head(a, (cx, 1090), 110, R, 'long', bull=False)
        for s_ in (-1, 1):
            a.tube([(cx + s_ * 90, 1040), (cx + s_ * 250, 1000), (cx + s_ * 300, 1120), (cx + s_ * 230, 1190), (cx + s_ * 170, 1130)], 46, HORN['b'], HORN['d'], HORN['l'], smoothc=True)
        a.blob([(cx - 130, 560), (cx + 130, 560), (cx + 140, 840), (cx - 140, 840)], WOOD['b'], WOOD['d'], WOOD['l'])
        for y in (610, 700, 790):
            a.line([(cx - 130, y), (cx + 130, y)], 5, WOOD['d'])
        for s_ in (-1, 1):   # a skull trophy on each howdah corner
            skull_at(a, cx + s_ * 130, 566, 18)
        ride(a, eid, cx, 700, k)
        return a
    return draw


add_big('tow-bst-chieftains-ramhorn', ramhorn_ridden('chieftains'), (50, 100), 1.3)
add_big('tow-bst-herd-shamans-ramhorn', ramhorn_ridden('herd-shamans'), (50, 100), 1.3)


# ---------------------------------------------------------------- into the game:
import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('bst', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
