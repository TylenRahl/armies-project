# TOMB KINGS, the gaps (Warhammer Armies Project 9th edition) as TOKENS, prefix tmb. Draws what tow_redraw_tk.py
# (prefix tk) left as borrowed stand-ins: Tomb Heralds, Skeleton Skirmishers, Mummies, the Bone Thrower, the
# Khemrian Warsphinx and the named characters (Settra on the Chariot of the Gods, High Queen Khalida, Prince
# Tutankhanut, Prince Apophas, Grand Hierophant Khatep, Arkhan the Black, the Herald Nekaph, Sehenesmet, Ramhotep).
# Also every character on what it rides: Skeletal Steed, Necroserpent, Skeleton Chariot, Khemrian Warsphinx,
# Necrolith Bone Dragon, Tomb Barque, Casket of Souls, Arkhan's Chariot of the Liche King.
# Same skeleton figure and palettes as tk (imported). Every key is tow-tmb-<entry id>[-<mount>].
#
#   python3 tools/art/tow_redraw_tmb.py svg ; tools/art/token-svg/shot.sh tools/art/token-tmb <h>
#   python3 tools/art/tow_redraw_tmb.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-tmb-big <h>
#   python3 tools/art/tow_redraw.py write tmb
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, local, limb, fist, haft, sword, spear, round_shield,
                           INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, BONE, IRON)
from tow_token_svg4 import RH, LH, skull
from tow_token_lib import Sheet
from tow_humans import BLACKC, STEEL, limb3, left_free, left_shield, both_front, horn, flag
from tow_woc_big import Big, embed, fresh, horse, four_legs, dragon_head
import tow_redraw_tk as TK
from tow_redraw_tk import Skel, BONEP, BRONZE, LAPIS, LINEN, STONE
from tow_redraw_emp import figure
import tow_redraw_ind as I
import tow_machines as M

SHEET = Sheet(os.path.join(HERE, 'token-tmb'))
BIGS = Sheet(os.path.join(HERE, 'token-tmb-big'))
PX = 10
S25 = (25, 25)

# ---------------------------------------------------------------- colours
EYE = '#7ae0ff'
GREENEYE = '#7aff8a'
TEAL = pal('#2a8a86', '#10484a', '#6ac8c0')        # Lybaras, Khalida's cobra
CRIMSON = pal('#9a2a22', '#4e0e0a', '#d06050')
BLACKR = pal('#2a2a30', '#101014', '#56565e')      # Arkhan's robes, Nekaph's armour
SCARAB = pal('#2a5a4a', '#0e2a22', '#5aa088')
DUST = pal('#8a7a5a', '#4e4430', '#b4a684')        # a bone dragon's torn wing skin
GLOW = pal('#7ae0ff', '#2a7ab0', '#e0f6ff')
GGLOW = pal('#8aff9a', '#2a9a3a', '#e0ffe4')
FLAME = pal('#ff9a2a', '#c04a0a', '#ffe08a')
WHITEC = pal('#ece6d4', '#aaa38e', '#ffffff')
LINEN2 = pal('#c8bc98', '#8a7e5a', '#e8dcb8')     # old grave wrappings
REDS = pal('#b03a2a', '#5a1810', '#e07060')


# ---------------------------------------------------------------- the figure: tk's skeleton with more heads and robes
class SK2(Skel):
    """head: nemes | helm | bare | crown | hierophant | cobra | hood | herald | vulture | scarab | wrap | khat | khatb;
    robe: a long robe instead of legs and kilt; wrap: a mummy in grave wrappings; collar: a broad gold collar."""
    def __init__(self, head='bare', plate=None, cloth=LINEN, i=0, robe=None, eyes=EYE, nemes=(GOLD, LAPIS),
                 cloak=None, collar=False, wrap=False, crest=RED):
        super().__init__('bare', plate, cloth, i)
        self.h2, self.robe, self.eyes, self.nemes, self.cloak, self.collar, self.wrap, self.crest = head, robe, eyes, nemes, cloak, collar, wrap, crest
        self.bonep = LINEN2 if wrap else BONEP
        if wrap:
            self.up = self.fore = self.hand = LINEN2
            self.aw, self.fr = (30, 26, 22), 16

    def body(self, a):
        bp = self.bonep
        if self.robe:
            r = self.robe
            a.blob([(162, 214), (238, 214), (262, 290), (200, 304, 1), (138, 290)], r['b'], r['d'], r['l'])
            a.line([(200, 236), (200, 300)], 6, r['d'])
        elif self.wrap:
            if not self.nolegs:
                for hip, ft in (((184, 236), (178, 274)), ((216, 236), (222, 274))):
                    a.tube([hip, ft], 22, bp['b'], bp['d'], bp['l'])
            a.blob([(170, 236), (230, 236), (226, 262), (200, 270, 1), (174, 262)], bp['d'], '#5a4e32', None)
        elif not self.nolegs:
            for hip, ft in (((186, 236), (180, 272)), ((214, 236), (220, 272))):
                a.tube([hip, ft], 14, BONEP['b'], BONEP['d'], BONEP['l'])
        if not self.robe and not self.wrap:
            a.blob([(170, 236), (230, 236), (226, 262), (200, 270, 1), (174, 262)], self.main['b'], self.main['d'], self.main['l'])   # the kilt
        if self.wrap:   # a wrapped body, bands of linen across it, a loose end hanging
            a.blob(ell(200, 212, 50, 44, 12), bp['b'], bp['d'], bp['l'])
            for y, t in ((194, -6), (208, 6), (222, -5), (236, 4)):
                a.line([(156, y + t), (244, y - t)], 4, bp['d'])
            a.tube([(226, 240), (236, 270), (230, 296)], 8, bp['b'], bp['d'], bp['l'], smoothc=True)
        else:
            a.blob(ell(200, 210, 44, 40, 12), BONEP['d'], '#5a4e32', None)   # the ribcage
            for y in (196, 208, 220):
                a.line([(170, y), (230, y)], 6, BONEP['b'])
            a.line([(200, 186), (200, 236)], 7, BONEP['b'])
        if self.plate:
            a.blob([(166, 190), (234, 190), (228, 232), (172, 232)], self.plate['b'], self.plate['d'], self.plate['l'])

    def top(self, a):
        bp = self.bonep
        for s in (-1, 1):
            a.blob(ell(200 + s * 40, 190, 16 if self.wrap else 14, 12), bp['b'], bp['d'], None, ink=4)
            if self.plate:
                a.blob(ell(200 + s * 42, 188, 18, 14), self.plate['b'], self.plate['d'], self.plate['l'])
        if self.collar:   # the broad collar of gold and lapis
            a.blob(ell(200, 200, 50, 26, 14), GOLD['b'], GOLD['d'], GOLD['l'])
            a.raw('<ellipse cx="200" cy="202" rx="38" ry="18" fill="none" stroke="%s" stroke-width="6"/>' % LAPIS['b'])
        x, y, r = 200, 186, 28
        h = self.h2
        # ---- what lies behind the skull
        if h in ('nemes', 'crown', 'hierophant'):
            c, st = self.nemes
            a.blob([(x - r * 1.1, y + r * 0.3), (x - r * 1.0, y - r * 0.6), (x, y - r * 1.0), (x + r * 1.0, y - r * 0.6), (x + r * 1.1, y + r * 0.3), (x, y + r * 0.1)],
                   c['b'], c['d'], c['l'])
            for t in (-0.6, -0.2, 0.2, 0.6):
                a.line([(x + r * t, y - r * 0.9), (x + r * t * 1.4, y + r * 0.2)], 6, st['b'])
        elif h == 'cobra':   # a cobra's spread hood behind the head, scaled turquoise with a gold rim
            a.blob([(x - r * 1.5, y + r * 0.7), (x - r * 1.6, y - r * 0.3), (x - r * 0.9, y - r * 1.3), (x, y - r * 1.5, 1), (x + r * 0.9, y - r * 1.3),
                    (x + r * 1.6, y - r * 0.3), (x + r * 1.5, y + r * 0.7), (x, y)], TEAL['b'], TEAL['d'], TEAL['l'])
            for s in (-1, 1):
                a.blob(ell(x + s * r * 0.8, y - r * 0.6, r * 0.28, r * 0.2), GOLD['b'], GOLD['d'], None, ink=3)
                a.dot(x + s * r * 0.8, y - r * 0.6, 4, INK)
            a.line([(x - r * 1.45, y + r * 0.6), (x - r * 1.5, y - r * 0.3), (x - r * 0.85, y - r * 1.25), (x, y - r * 1.42), (x + r * 0.85, y - r * 1.25),
                    (x + r * 1.5, y - r * 0.3), (x + r * 1.45, y + r * 0.6)], 5, GOLD['b'], smoothc=True)
        elif h == 'hood':   # a deep black cowl
            a.blob(ell(x, y + r * 0.1, r * 0.95, r * 1.0, 14), BLACKR['b'], BLACKR['d'], BLACKR['l'])
        elif h == 'herald':   # the long horsehair crest streaming back
            a.tube([(x, y - r * 0.2), (x + 4, y - r * 1.2), (x - 6, y - r * 2.0)], 20, self.crest['b'], self.crest['d'], self.crest['l'], smoothc=True)
        elif h == 'vulture':   # gold vulture wings sweeping down from the helm to the shoulders
            for s in (-1, 1):
                a.blob([(x + s * r * 0.4, y - r * 0.4), (x + s * r * 1.5, y - r * 0.2), (x + s * r * 1.9, y + r * 0.6, 1), (x + s * r * 1.3, y + r * 0.4),
                        (x + s * r * 1.5, y + r * 0.9, 1), (x + s * r * 0.9, y + r * 0.6), (x + s * r * 0.4, y + r * 0.5)], GOLD['b'], GOLD['d'], GOLD['l'])
                for t in (0.9, 1.3):
                    a.line([(x + s * r * 0.6, y), (x + s * r * t * 1.3, y + r * 0.4)], 3, GOLD['d'])
        elif h in ('khat', 'khatb'):   # a headcloth gathered into a bag at the back
            c = LINEN if h == 'khat' else LAPIS
            a.blob([(x - r * 0.85, y + r * 0.5), (x - r * 0.9, y - r * 0.4), (x - r * 0.4, y - r * 1.25), (x + r * 0.4, y - r * 1.25), (x + r * 0.9, y - r * 0.4), (x + r * 0.85, y + r * 0.5)],
                   c['b'], c['d'], c['l'])
        # ---- the skull
        a.blob(ell(x, y + r * 0.3, r * 0.62, r * 0.6, 12), bp['b'], bp['d'], bp['l'])
        if self.wrap:
            for t in (0.0, 0.25, 0.62):
                a.line([(x - r * 0.58, y + r * (t + 0.05)), (x + r * 0.58, y + r * (t - 0.05))], 3.5, bp['d'])
        for s in (-1, 1):
            if self.wrap and s == 1:
                continue   # one eye hidden under the wrappings
            a.blob(ell(x + s * r * 0.26, y + r * 0.42, r * 0.17, r * 0.15), '#1a1410', '#000', None, ink=0)
            a.dot(x + s * r * 0.26, y + r * 0.42, 3.4, self.eyes)
        if not self.wrap:
            a.blob([(x - 5, y + r * 0.6), (x + 5, y + r * 0.6), (x, y + r * 0.75, 1)], '#1a1410', '#000', None, ink=0)
        # ---- what lies on top of the skull
        if h == 'helm':
            a.blob(ell(x, y + r * 0.05, r * 0.66, r * 0.5, 12), BRONZE['b'], BRONZE['d'], BRONZE['l'], ink=4)
            a.blob([(x - 6, y + r * 0.2), (x, y - r * 0.9, 1), (x + 6, y + r * 0.2)], RED['b'], RED['d'], None, ink=3)
        elif h == 'herald':
            a.blob(ell(x, y + r * 0.02, r * 0.7, r * 0.52, 12), BRONZE['b'], BRONZE['d'], BRONZE['l'], ink=4)
            a.blob([(x - 7, y + r * 0.3), (x, y - r * 0.55, 1), (x + 7, y + r * 0.3)], GOLD['b'], GOLD['d'], None, ink=3)
            for s in (-1, 1):   # cheek guards
                a.blob([(x + s * r * 0.5, y + r * 0.0), (x + s * r * 0.72, y + r * 0.2), (x + s * r * 0.6, y + r * 0.62), (x + s * r * 0.45, y + r * 0.4)], BRONZE['b'], BRONZE['d'], None, ink=3)
        elif h == 'vulture':
            a.blob(ell(x, y + r * 0.02, r * 0.66, r * 0.5, 12), BLACKR['b'], BLACKR['d'], BLACKR['l'], ink=4)
            a.blob([(x - 8, y + r * 0.3), (x, y - r * 0.2), (x + 8, y + r * 0.3), (x, y + r * 0.5, 1)], GOLD['b'], GOLD['d'], None, ink=3)   # the vulture's head on the brow
        elif h == 'crown':   # the tall Crown of Nehekhara, gold banded with lapis, a cobra on its brow
            a.blob(ell(x, y - r * 0.35, r * 0.5, r * 0.72, 12), GOLD['b'], GOLD['d'], GOLD['l'])
            for t in (-0.7, -0.15):
                a.line([(x - r * 0.46, y + r * t), (x + r * 0.46, y + r * t)], 5, LAPIS['b'])
            a.blob(ell(x, y - r * 1.0, r * 0.18, r * 0.16), REDS['b'], REDS['d'], None, ink=3)
            a.blob([(x - 6, y + r * 0.2), (x, y - r * 0.15, 1), (x + 6, y + r * 0.2)], TEAL['b'], TEAL['d'], None, ink=3)
        elif h == 'hierophant':   # the tall white crown of the high priest, a gold cobra at its brow
            a.blob(ell(x, y - r * 0.45, r * 0.42, r * 0.8, 12), WHITEC['b'], WHITEC['d'], WHITEC['l'])
            a.line([(x - r * 0.4, y + r * 0.0), (x + r * 0.4, y + r * 0.0)], 6, GOLD['b'])
            a.blob(ell(x, y - r * 1.18, r * 0.16, r * 0.16), WHITEC['l'], WHITEC['d'], None, ink=3)
            a.blob([(x - 6, y + r * 0.22), (x, y - r * 0.12, 1), (x + 6, y + r * 0.22)], GOLD['b'], GOLD['d'], None, ink=3)
        elif h == 'cobra':
            a.line([(x - r * 0.6, y + r * 0.05), (x, y - r * 0.12), (x + r * 0.6, y + r * 0.05)], 6, GOLD['b'], smoothc=True)   # a gold diadem
            a.blob([(x - 6, y + r * 0.14), (x, y - r * 0.3, 1), (x + 6, y + r * 0.14)], GOLD['b'], GOLD['d'], None, ink=3)
        elif h == 'hood':   # the cowl's rim over the brow, the face deep in shadow
            a.blob([(x - r * 0.9, y + r * 0.5), (x - r * 0.8, y - r * 0.4), (x, y - r * 0.85, 1), (x + r * 0.8, y - r * 0.4), (x + r * 0.9, y + r * 0.5), (x + r * 0.6, y + r * 0.1), (x, y - r * 0.1), (x - r * 0.6, y + r * 0.1)],
                   BLACKR['b'], BLACKR['d'], BLACKR['l'])
        elif h == 'scarab':   # a scarab-shell helm, iridescent green-black, a horn at its brow
            a.blob(ell(x, y + r * 0.0, r * 0.7, r * 0.56, 12), SCARAB['b'], SCARAB['d'], SCARAB['l'], ink=4)
            a.line([(x, y - r * 0.55), (x, y + r * 0.2)], 3, SCARAB['d'])
            a.blob([(x - 6, y + r * 0.3), (x, y - r * 0.05), (x + 6, y + r * 0.3), (x, y + r * 0.5, 1)], GOLD['b'], GOLD['d'], None, ink=3)
        elif h in ('khat', 'khatb'):
            a.line([(x - r * 0.6, y + r * 0.08), (x, y - r * 0.08), (x + r * 0.6, y + r * 0.08)], 6, GOLD['b'] if h == 'khatb' else LAPIS['b'], smoothc=True)


# ---------------------------------------------------------------- weapons and things held
def pic(B, act, back=None, after=None, flagp=None):
    def draw():
        a = Art(); a.shadow()
        B.back(a)
        if flagp:
            flag(a, *flagp)
        if back:
            back(a, B)
        B.body(a)
        act(a, B)
        B.top(a)
        if after:
            after(a, B)
        return a
    return draw


def staff_r(a, B, haftp=WOOD, foot=(78, 356), top=(88, 150), head=None):
    limb3(a, B, (134, 194), (96, 226), (84, 270))
    haft(a, top, foot, 10, haftp)
    if head:
        head(a, *foot)
    fist(a, (84, 270), B.fr, B.hand, (0, 1))


def staff_l(a, B, haftp=WOOD, foot=(330, 360), top=(316, 120), head=None):
    limb3(a, B, (266, 194), (306, 226), (318, 262))
    haft(a, top, foot, 10, haftp)
    if head:
        head(a, *foot)
    fist(a, (318, 262), B.fr, B.hand, (0, 1))


def khopesh(a, B, H=(100, 284), u=(-0.2, 1), p=BRONZE, L=96):
    limb3(a, B, (134, 194), (94, 238), H)
    sword(a, H, unit(u), L, p, curved=0.9, guard=GOLD, w=9)
    fist(a, H, B.fr, B.hand, (0, 1))


def khopesh_l(a, B, p=BRONZE, L=90):
    H = (290, 282)
    limb3(a, B, (266, 194), (304, 238), H)
    sword(a, H, unit((0.2, 1)), L, p, curved=-0.9, guard=GOLD, w=9)
    fist(a, H, B.fr, B.hand, (0, 1))


def cobra_head(a, x, y, k=1.0):
    a.blob([(x - 18 * k, y - 6 * k), (x + 18 * k, y - 6 * k), (x + 12 * k, y + 18 * k), (x, y + 26 * k, 1), (x - 12 * k, y + 18 * k)], TEAL['b'], TEAL['d'], TEAL['l'], ink=3)
    for s in (-1, 1):
        a.dot(x + s * 6 * k, y + 10 * k, 2.6 * k, '#ffd23a')
    a.line([(x, y + 24 * k), (x, y + 34 * k)], 2.5, '#c02a2a')


def venom_staff(a, B):
    """Khalida's Venom Staff: a gold staff with a cobra coiled up it, its hooded head striking at the foot."""
    staff_r(a, B, GOLD, foot=(76, 340))
    pts = [(87, 160), (96, 190), (80, 220), (94, 252), (78, 290), (88, 318)]
    a.tube(pts, 9, TEAL['b'], TEAL['d'], TEAL['l'], smoothc=True)
    a.blob(ell(76, 350, 20, 14), TEAL['b'], TEAL['d'], TEAL['l'], ink=3)   # its hood
    cobra_head(a, 76, 346, 0.9)


def ankh(a, x, y, p=GOLD, k=1.0):
    a.raw(f'<ellipse cx="{x}" cy="{y + 6 * k}" rx="{12 * k}" ry="{14 * k}" fill="none" stroke="{INK}" stroke-width="{10 * k}"/>'
          f'<ellipse cx="{x}" cy="{y + 6 * k}" rx="{12 * k}" ry="{14 * k}" fill="none" stroke="{p["b"]}" stroke-width="{6 * k}"/>')
    a.tube([(x - 18 * k, y - 10 * k), (x + 18 * k, y - 10 * k)], 7 * k, p['b'], p['d'], p['l'])


def liche_staff(a, B):
    """Khatep's Liche Staff: gold, an ankh at its head with a green soul-gem."""
    staff_r(a, B, GOLD, foot=(78, 340))
    ankh(a, 78, 354, GOLD, 1.1)
    a.dot(78, 344, 6, GGLOW['b'], ink=2)


def scroll_l(a, B):
    """the Scroll of the Cursing Word, held out in the left hand"""
    H = (288, 280)
    limb3(a, B, (266, 194), (304, 236), H)
    a.blob([(270, 290), (312, 284), (316, 320), (274, 326)], '#efe2bc', '#a8956a', '#fff8e0', ink=3)
    for yy in (298, 308, 316):
        a.line([(280, yy), (306, yy - 3)], 2, '#7a2a1a')
    for x0, y0 in ((272, 290), (276, 326)):
        a.tube([(x0 - 6, y0 - 2), (x0 + 44, y0 - 8)], 7, WOOD['b'], WOOD['d'])
    fist(a, H, B.fr, B.hand, (0, 1))


def nagash_staff(a, B):
    """the Staff of Nagash in the left hand: black, a horned skull at its head wreathed in green fire"""
    staff_l(a, B, BLACKR, foot=(330, 350), top=(318, 120))
    a.blob(ell(330, 372, 26, 22), GGLOW['b'], GGLOW['d'], None, ink=0)
    for s in (-1, 1):
        a.tube([(330 + s * 10, 352), (330 + s * 26, 340), (330 + s * 30, 322)], 6, BONE['b'], BONE['d'])
    skull(a, 330, 364, 14, BONE)
    for s in (-1, 1):
        a.dot(330 + s * 5, 366, 2.6, GREENEYE)


def tomb_blade(a, B):
    """the Tomb Blade of Arkhan: a long curved black blade, green-edged"""
    H = (100, 284)
    limb3(a, B, (134, 194), (94, 238), H)
    sword(a, H, unit((-0.22, 1)), 104, BLACKR, curved=0.5, guard=BRONZE, w=9)
    fist(a, H, B.fr, B.hand, (0, 1))
    a.line([(86, 310), (66, 376)], 2.5, GGLOW['b'])


def flail_of_skulls(a, B):
    """Nekaph's Flail of Skulls: a short gold haft, three chains, a skull at each end"""
    H = (100, 284)
    limb3(a, B, (134, 194), (94, 238), H)
    u = unit((-0.2, 1))
    haft(a, add(H, u, -20), add(H, u, 40), 12, GOLD)
    end = add(H, u, 42)
    for d, L in (((-0.7, 1), 46), ((-0.1, 1), 50), ((0.5, 1), 44)):
        sk = add(end, unit(d), L)
        for t in (0.25, 0.5, 0.75):
            q = add(end, V(end, sk), t)
            a.blob(ell(q[0], q[1], 4.5, 4.5, 8), METAL['b'], METAL['d'], None, ink=2)
        skull(a, sk[0], sk[1], 14, BONE)
    fist(a, H, B.fr, B.hand, (0, 1))


def quiver_back(a, B):
    a.tube([(250, 150), (262, 240)], 18, LEATH['b'], LEATH['d'], LEATH['l'])
    for dx in (-6, 0, 6):
        a.line([(250 + dx, 150), (248 + dx, 128)], 3, WOOD['l'])
        a.blob([(244 + dx, 128), (248 + dx, 116, 1), (252 + dx, 128)], RED['b'], RED['d'], None, ink=2)


def bow_act(a, B):
    limb3(a, B, (266, 194), (272, 262), (210, 322))
    limb3(a, B, (134, 194), (130, 250), (184, 262), gaunt=False)
    a.tube([(110, 320), (210, 336), (300, 316)], 9, WOOD['d'], '#2a1a0a', WOOD['b'], smoothc=True)   # a short recurved bow
    for x0 in (110, 300):
        a.dot(x0, 320 if x0 == 110 else 316, 6, GOLD['b'], ink=2)
    a.line([(110, 320), (186, 262), (300, 316)], 2.5, '#e8e2d0')
    a.tube([(186, 262), (206, 372)], 4, WOOD['l'], WOOD['d'])
    a.blob([(202, 368), (207, 384, 1), (212, 368)], BRONZE['b'], BRONZE['d'], None, sharp=True, ink=2)
    fist(a, (210, 322), B.fr, B.hand, (0, 1)); fist(a, (184, 262), B.fr, B.hand, (1, 0))


def scarab_wings(a, B):
    """Apophas: scarab wing-cases half open on his back, the thin wings fanned out under them"""
    for s in (-1, 1):
        a.blob([(200 + s * 20, 170), (200 + s * 120, 118), (200 + s * 136, 156, 1), (200 + s * 60, 196)], '#c8d8c8', '#7a8a7a', '#f0fff0', ink=3)
        a.blob([(200 + s * 10, 156), (200 + s * 56, 108), (200 + s * 96, 128, 1), (200 + s * 74, 196), (200 + s * 26, 200)], SCARAB['b'], SCARAB['d'], SCARAB['l'])


def scarab(a, x, y, ang, k=1.0):
    d = (math.cos(ang), math.sin(ang)); n = perp(d)
    f = lambda u_, v_: (x + d[0] * u_ * k + n[0] * v_ * k, y + d[1] * u_ * k + n[1] * v_ * k)
    for s in (-1, 1):
        for t in (-6, 2, 9):
            a.line([f(t, 0), f(t + 3, s * 13)], 2.5, INK)
    a.blob(ell(x, y, 9 * k, 9 * k, 8), SCARAB['b'], '#0a1a14', SCARAB['l'], ink=2)
    a.dot(*f(10, 0), 4 * k, '#0a1a14')


def swarm_ring(a, B):
    for i, (rr, n0) in enumerate(((140, 0.0), (128, 0.4), (150, 0.8))):
        for j in range(5):
            t = n0 + j * 1.256 + i * 0.2
            scarab(a, 200 + math.cos(t) * rr * 1.05, 222 + math.sin(t) * rr * 0.9, t + 1.6, 1.0)


def mallet_whip(a, B):
    """Ramhotep: a bronze mason's mallet and a necrotect's lash"""
    H = (100, 284)
    limb3(a, B, (134, 194), (94, 238), H)
    u = unit((-0.15, 1))
    haft(a, add(H, u, -22), add(H, u, 70), 11, WOOD)
    f = local(add(H, u, 74), u, 1)
    a.blob([(*f(-18, -34), 1), (*f(18, -34), 1), (*f(18, 34), 1), (*f(-18, 34), 1)], BRONZE['b'], BRONZE['d'], BRONZE['l'], sharp=True)
    fist(a, H, B.fr, B.hand, (0, 1))
    H2 = (290, 282)
    limb3(a, B, (266, 194), (304, 238), H2)
    a.tube([H2, (296, 312)], 9, LEATH['b'], LEATH['d'])
    a.line([(296, 312), (330, 340), (310, 372), (340, 392)], 4, LEATH['d'], smoothc=True)
    fist(a, H2, B.fr, B.hand, (0, 1))


def square_l(a, B):   # a master builder's set-square hangs at his belt
    a.line([(150, 248), (150, 290), (182, 290)], 6, GOLD['d'])


def glaive_front(a, B, k=1.0):
    """Settra's Blessed Blade of Ptra: a gold-bladed polearm across the front, flames licking its blade"""
    def w():
        u = unit(V(RH, LH))
        A = add(RH, u, -30); Bp = add(LH, u, 28)
        haft(a, A, Bp, 12, GOLD)
        f = local(Bp, u, 1)
        a.blob([(*f(-4, -12), 1), f(30, -26), (*f(86, -10), 1), (*f(100, 6), 1), f(40, 18), (*f(-4, 12), 1)], FLAME['b'], FLAME['d'], None, ink=0)
        a.blob([(*f(0, -10), 1), f(30, -20), (*f(76, -6), 1), f(36, 12), (*f(0, 10), 1)], GOLD['l'], GOLD['d'], GOLD['b'])
    both_front(a, B, w)


def scarab_brooch(a, B):
    a.blob(ell(200, 226, 12, 10), SCARAB['b'], SCARAB['d'], SCARAB['l'], ink=3)
    a.line([(200, 218), (200, 234)], 2, GOLD['b'])


def book_belt(a, B):   # the Liber Mortis at his belt
    a.blob([(150, 238), (182, 232), (186, 262), (154, 268)], '#3a1a2a', '#14060e', '#6a3a4a', ink=3)
    skull(a, 168, 250, 7, BONE)


def lance_r(a, B):   # a light lance held upright-forward
    limb3(a, B, (134, 194), (96, 214), (86, 172))
    spear(a, (92, 96), (76, 372), 9, BRONZE, WOOD, 36)
    a.blob([(86, 120), (100, 116), (98, 150)], LAPIS['b'], LAPIS['d'], None, ink=2)   # a pennant
    fist(a, (86, 172), B.fr, B.hand, (0, -1))


# ---------------------------------------------------------------- the characters (drawn once, ridden everywhere)
CH = {}   # entry id -> (B, draw): the drawing a mounted picture embeds again


def char(eid, B, act, back=None, after=None, sheet=True, flagp=None):
    f = pic(B, act, back, after, flagp)
    CH[eid] = (B, f)
    if sheet:
        SHEET.add(f'tow-tmb-{eid}', f, S25)
    return f


def ride(a, eid, cx, cy, k=1.0):
    """embed character eid's drawing, legs off, as a rider"""
    B, f = CH[eid]
    B.nolegs = True
    try:
        art = f()
    finally:
        B.nolegs = False
    embed(a, art, cx, cy, 200, 220, k, drop_shadow=True)


# the generic characters, as tk drew them, for their mounted pictures
KING = SK2('nemes', GOLD, LAPIS, cloak=LAPIS, collar=True)
CH['tomb-monarchs'] = (KING, figure(KING, 'sword', True))
PRIEST = SK2('nemes', None, LINEN, robe=LINEN, nemes=(LINEN, GOLD), collar=True)
CH['liche-priests'] = (PRIEST, pic(PRIEST, lambda a, B: (staff_r(a, B, GOLD, head=lambda a_, x, y: a_.blob(ell(x, y + 8, 16, 16), GLOW['b'], GLOW['d'], GLOW['l'])), left_free(a, B))))

# ---- Tomb Heralds: Settra's sworn bodyguards, a bronze helm with a long red crest, red kilt and cloak, bronze armour
HERALD = SK2('herald', BRONZE, CRIMSON, cloak=CRIMSON, collar=False)
HERALD.shield_face, HERALD.flag = CRIMSON, (CRIMSON, None)
CH['tomb-heralds'] = (HERALD, figure(HERALD, 'halberd', False))
for weapon, sh, suf in (('sword', 0, ''), ('sword', 1, '-shield'), ('great', 0, '-great'), ('halberd', 0, '-halberd'), ('halberd', 1, '-halberd-shield'),
                        ('spear', 0, '-spear'), ('spear', 1, '-spear-shield'), ('flail', 0, '-flail'), ('paired', 0, '-paired')):
    SHEET.add('tow-tmb-tomb-heralds' + suf, figure(HERALD, weapon, sh), S25)
SHEET.add('tow-tmb-tomb-heralds-standard', figure(HERALD, 'halberd', False, 'standard'), S25)

# ---- Skeleton Skirmishers: unarmoured skeletons with javelins and linen headcloths, light and quick
SKIRM = [SK2('khat', None, LINEN, 0), SK2('bare', None, LINEN2, 1), SK2('khatb', None, LINEN, 2)]
for i, B_ in enumerate(SKIRM):
    SHEET.add('tow-tmb-skeleton-skirmishers' + (f'#v{i}' if i else ''), I.javelins(B_), S25)
for i, B_ in enumerate(SKIRM):
    SHEET.add('tow-tmb-skeleton-skirmishers-ranged-shield' + (f'#v{i}' if i else ''), I.javelins(B_, True), S25)
SKL = SK2('khatb', BRONZE, LINEN)
SHEET.add('tow-tmb-skeleton-skirmishers-champion', I.javelins(SKL, True), S25)
SHEET.add('tow-tmb-skeleton-skirmishers-musician', pic(SKIRM[0], lambda a, B: (khopesh(a, B, L=70), horn(a, B))), S25)


# ---- Mummies: big, hunched corpses in grave wrappings, one glowing eye, reaching out with a bronze khopesh
def mummy_act(a, B):
    khopesh(a, B, H=(104, 290), L=92)
    limb3(a, B, (266, 194), (300, 250), (276, 300))   # the other hand clawing forward
    for t in (-10, 0, 10):
        a.line([(276 + t, 306), (276 + t * 1.3, 322)], 4, BONEP['d'])
    fist(a, (276, 300), B.fr, B.hand, (0, 1))


MUMS = [SK2('wrap', None, LINEN2, 0, wrap=True, eyes='#ffd23a'), SK2('wrap', BRONZE, LINEN2, 1, wrap=True, eyes='#ffd23a'),
        SK2('khat', None, LINEN2, 2, wrap=True, eyes='#ffd23a')]
for i, B_ in enumerate(MUMS):
    SHEET.add('tow-tmb-mummies' + (f'#v{i}' if i else ''), pic(B_, mummy_act), S25)

# ---- High Queen Khalida: slim, the cobra hood of Asaph behind her head, turquoise and gold, the Venom Staff
KHAL = SK2('cobra', GOLD, TEAL, robe=TEAL, collar=True, eyes='#ffd23a')
KHAL.aw = (19, 16, 14)
char('high-queen-khalida-neferher', KHAL, lambda a, B: (venom_staff(a, B), left_free(a, B)))

# ---- Prince Tutankhanut: a red-striped headdress, heavy bronze scale, a short recurved bow, a quiver on his back
TUT = SK2('nemes', BRONZE, CRIMSON, nemes=(WHITEC, REDS), cloak=CRIMSON, collar=True)
char('prince-tutankhanut', TUT, bow_act, back=quiver_back)

# ---- Prince Apophas, the Cursed Scarab Lord: a scarab helm, wing-cases on his back, a khopesh, scarabs swarming round him
APO = SK2('scarab', SCARAB, BLACKR, eyes=GGLOW['b'])
char('prince-apophas', APO, lambda a, B: (khopesh(a, B), khopesh_l(a, B)), back=scarab_wings, after=swarm_ring)

# ---- Grand Hierophant Khatep: the tall white crown, white robes, the gold Liche Staff, the Scroll of the Cursing Word
KHAT = SK2('hierophant', None, WHITEC, robe=WHITEC, nemes=(WHITEC, LAPIS), collar=True)
char('grand-hierophant-khatep', KHAT, lambda a, B: (liche_staff(a, B), scroll_l(a, B)))

# ---- Arkhan the Black: black hooded robes, green eyes, the Tomb Blade, the Staff of Nagash, the Liber Mortis
ARK = SK2('hood', BRONZE, BLACKR, robe=BLACKR, eyes=GREENEYE, cloak=BLACKR)
char('arkhan-the-black', ARK, lambda a, B: (tomb_blade(a, B), nagash_staff(a, B), book_belt(a, B)))

# ---- the Herald Nekaph: black armour trimmed gold, a gold vulture-winged helm, the Flail of Skulls
NEK = SK2('vulture', BLACKR, BLACKR, cloak=pal('#4a3a1a', '#22180a', '#7a6a3a'), collar=True)
char('the-herald-nekaph', NEK, lambda a, B: (flail_of_skulls(a, B), left_free(a, B)))

# ---- Ramhotep the Visionary: a necrotect in a blue headcloth, bronze light armour, mallet and lash, frenzied
RAM = SK2('khatb', BRONZE, LAPIS, collar=True, eyes='#ffb02a')
char('ramhotep-the-visionary', RAM, mallet_whip)

# ---- Settra himself (ridden only): gold armour, the Crown of Nehekhara, a crimson cloak, the Blessed Blade of Ptra
SETTRA = SK2('crown', GOLD, LAPIS, cloak=CRIMSON, collar=True)
CH['settra-the-imperishable'] = (SETTRA, pic(SETTRA, glaive_front, after=scarab_brooch))


# ================================================================ BIG sheet (10 px per mm)
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def add_big(key, fn, base, ov=1.3, size=None):
    BIGS.add(key, fn, base, ov, size or canvas(base, ov))


def skel_steed(a, cx, top, k, chanfron=None, eye=EYE):
    """a skeletal horse, head down, the frame's (200, 60) at (cx, top)"""
    h = fresh(400, 800, a)
    horse(h, BONEP, pal('#4a4a4a', '#222', '#7a7a7a'), cloth=None, chanfron=chanfron, eye=eye, tail=False)
    h.blob(ell(200, 410, 46, 116, 14), '#3a3020', '#1a140a', None, ink=0)   # the dark between the ribs
    for y in range(316, 516, 28):
        h.tube([(156, y + 8), (200, y - 4), (244, y + 8)], 9, BONEP['b'], BONEP['d'], BONEP['l'], smoothc=True)
    h.tube([(200, 270), (200, 600)], 12, BONEP['b'], BONEP['d'], BONEP['l'])   # the spine
    for s in (-1, 1):
        h.blob(ell(200 + s * 12, 650, 9, 12), '#1a1410', '#000', None, ink=0)
        h.dot(200 + s * 12, 650, 3.5, eye)
    embed(a, h, cx, top, 200, 60, k)


# ---- a character on a Skeletal Steed, 25 x 50 at 1.6 = 400 x 800
def steed(eid, k=1.0, cy=380):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 420, 120, 330)
        skel_steed(a, 200, 50, 1.0, chanfron=GOLD if eid in ('tomb-monarchs', 'grand-hierophant-khatep', 'the-herald-nekaph') else None)
        a.blob([(150, 330), (250, 330), (244, 440), (156, 440)], LAPIS['b'], LAPIS['d'], LAPIS['l'])   # a small saddle cloth
        a.line([(150, 340), (250, 340)], 6, GOLD['b'])
        ride(a, eid, 200, cy, k)
        return a
    return draw


for eid in ('tomb-monarchs', 'liche-priests', 'tomb-heralds', 'grand-hierophant-khatep', 'the-herald-nekaph'):
    add_big(f'tow-tmb-{eid}-skeletal-steed', steed(eid), (25, 50), 1.6)


# ---- a character on a Necroserpent, 50 x 100 at 1.3 = 650 x 1300: a great stone serpent banded with lapis and gold,
#      its hooded head striking forward, the rider on its coils
def serpent_head(a, cx, cy, k=1.0):
    a.blob([(cx - 110 * k, cy - 40 * k), (cx - 130 * k, cy + 30 * k), (cx - 60 * k, cy + 90 * k), (cx, cy + 70 * k), (cx + 60 * k, cy + 90 * k), (cx + 130 * k, cy + 30 * k), (cx + 110 * k, cy - 40 * k), (cx, cy - 20 * k)],
           STONE['b'], STONE['d'], STONE['l'])   # the hood
    for s in (-1, 1):
        a.line([(cx + s * 30 * k, cy - 10 * k), (cx + s * 110 * k, cy + 30 * k)], 8 * k, LAPIS['b'])
    a.blob([(cx - 50 * k, cy + 10 * k), (cx + 50 * k, cy + 10 * k), (cx + 44 * k, cy + 110 * k), (cx, cy + 150 * k, 1), (cx - 44 * k, cy + 110 * k)], STONE['b'], STONE['d'], STONE['l'])
    a.blob(ell(cx, cy + 50 * k, 30 * k, 22 * k), GOLD['b'], GOLD['d'], GOLD['l'], ink=3)
    for s in (-1, 1):
        a.blob(ell(cx + s * 24 * k, cy + 96 * k, 9 * k, 7 * k), '#1a1410', '#000', None, ink=0)
        a.dot(cx + s * 24 * k, cy + 96 * k, 5 * k, EYE)
        a.blob([(cx + s * 14 * k, cy + 140 * k), (cx + s * 12 * k, cy + 172 * k, 1), (cx + s * 6 * k, cy + 140 * k)], BONE['l'], BONE['d'], None, sharp=True, ink=2)


def necroserpent(eid, k=1.45):
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 660, 230, 560)
        pts = [(cx + 90, 90), (cx - 150, 280), (cx + 140, 560), (cx - 40, 830), (cx, 1000)]
        a.tube(pts, 136, STONE['b'], STONE['d'], STONE['l'], smoothc=True)
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):   # bands of lapis and gold along the body
            for t in (0.3, 0.7):
                x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
                d = unit((x1 - x0, y1 - y0)); n = perp(d)
                a.line([(x - n[0] * 58, y - n[1] * 58), (x + n[0] * 58, y + n[1] * 58)], 12, LAPIS['b'] if t < 0.5 else GOLD['b'])
        a.blob([(cx + 70, 100), (cx + 130, 40, 1), (cx + 110, 120)], STONE['b'], STONE['d'], None)   # the tail tip
        ride(a, eid, cx, 640, k)
        serpent_head(a, cx, 990, 1.0)
        return a
    return draw


for eid in ('tomb-monarchs', 'tomb-heralds', 'high-queen-khalida-neferher', 'the-herald-nekaph'):
    add_big(f'tow-tmb-{eid}-necroserpent', necroserpent(eid), (50, 100), 1.3)


# ---- a character in a Skeleton Chariot, 50 x 100 at 1.3 = 650 x 1300: a bronze car with lapis panels and scythed wheels,
#      two skeletal steeds; Arkhan's Chariot of the Liche King is black, four steeds, green ghost-fire trailing
def khem_car(a, cx, top, bot, body=BRONZE, panel=LAPIS, wheel=WOOD, half=150):
    for s in (-1, 1):
        x0 = cx + s * half
        hub = (x0 + s * 22, (top + bot) / 2)
        a.blob([(x0, top + 20), (x0 + s * 44, top + 20), (x0 + s * 46, hub[1]), (x0 + s * 44, bot - 20), (x0, bot - 20)], wheel['d'], '#2a1a0a', wheel['b'])
        for kk in (-1, 1):   # the scythes
            a.blob([(x0 + s * 40, hub[1] + kk * 20), (x0 + s * 110, hub[1] + kk * 70, 1), (x0 + s * 56, hub[1] + kk * 10)], BRONZE['l'], BRONZE['d'], None, sharp=True, ink=3)
        a.blob(ell(hub[0], hub[1], 20, 20), GOLD['b'], GOLD['d'], GOLD['l'])
    a.blob([(cx - half + 4, top), (cx + half - 4, top), (cx + half, bot - 30), (cx + 80, bot), (cx - 80, bot), (cx - half, bot - 30)], body['b'], body['d'], body['l'])
    a.blob([(cx - half + 26, top + 22), (cx + half - 26, top + 22), (cx + half - 24, bot - 44), (cx + 70, bot - 22), (cx - 70, bot - 22), (cx - half + 24, bot - 44)], panel['b'], panel['d'], panel['l'], ink=3)
    a.blob([(cx - 60, bot - 30), (cx + 60, bot - 30), (cx, bot + 30, 1)], body['b'], body['d'], body['l'], ink=4)   # the prow


def chariot(eid, k=1.2, liche=False):
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 660, 230, 560)
        a.tube([(cx, 470), (cx, 1000 if not liche else 1060)], 16, BRONZE['b'], BRONZE['d'], BRONZE['l'])   # the pole
        if liche:
            for x in (cx - 150, cx + 150):   # ghost-fire streaming back from the flying steeds
                for dx, w_ in ((-20, 30), (10, 22), (34, 14)):
                    a.line([(x + dx, 560), (x + dx + 24, 760), (x + dx - 20, 960), (x + dx + 16, 1180)], w_, GGLOW['b'], smoothc=True, opacity=0.45)
            for top in (500, 860):
                for x in (cx - 84, cx + 84):
                    skel_steed(a, x, top, 0.54, eye=GREENEYE)
            a.line([(cx - 150, 540), (cx + 150, 540)], 10, BRONZE['b'])
            a.line([(cx - 150, 900), (cx + 150, 900)], 10, BRONZE['b'])
            khem_car(a, cx, 170, 480, BLACKR, pal('#3a4a3a', '#1a241a', '#6a8a6a'), BLACKR)
        else:
            for x in (cx - 90, cx + 90):
                skel_steed(a, x, 540, 0.82)
            a.line([(cx - 160, 586), (cx + 160, 586)], 12, BRONZE['b'])   # the yoke
            khem_car(a, cx, 170, 480)
        ride(a, eid, cx, 320, k)
        return a
    return draw


for eid in ('tomb-monarchs', 'tomb-heralds', 'prince-tutankhanut', 'the-herald-nekaph'):
    add_big(f'tow-tmb-{eid}-skeleton-chariot', chariot(eid), (50, 100), 1.3)
add_big('tow-tmb-arkhan-the-black-chariot-of-the-liche-king', chariot('arkhan-the-black', liche=True), (50, 100), 1.3)


# ---- Khemrian Warsphinx, 50 x 100 at 1.3 = 650 x 1300: a lion-bodied stone sphinx with a royal headdress, a howdah of
#      four Tomb Guard with light lances; the Tomb King's version carries the king alone on a gold platform
def sphinx_frame(crew):
    """drawn on tk's 780 x 1300 sphinx frame, then embedded"""
    a = Big(780, 1300)
    cx = 390
    a.tube([(cx, 440), (cx + 60, 320), (cx - 20, 220), (cx + 30, 150)], 26, STONE['b'], STONE['d'], STONE['l'], smoothc=True)   # the tail
    a.blob(ell(cx + 30, 140, 22, 30), GOLD['b'], GOLD['d'], GOLD['l'])
    four_legs(a, cx, STONE, GOLD, front=540, back=880)
    a.blob(ell(cx, 700, 210, 300, 18), STONE['b'], STONE['d'], STONE['l'])
    for y in range(460, 960, 70):
        a.line([(cx - 170, y), (cx + 170, y)], 5, STONE['d'])
    a.blob(ell(cx, 1040, 140, 120, 16), GOLD['b'], GOLD['d'], GOLD['l'])   # the nemes
    for t in (-0.6, -0.2, 0.2, 0.6):
        a.line([(cx + 140 * t, 940), (cx + 180 * t, 1110)], 12, LAPIS['b'])
    a.blob(ell(cx, 1084, 82, 72, 14), STONE['b'], STONE['d'], STONE['l'])
    a.blob([(cx - 14, 1030), (cx, 1000, 1), (cx + 14, 1030), (cx, 1050)], TEAL['b'], TEAL['d'], None, ink=3)   # the uraeus
    for s in (-1, 1):
        a.blob(ell(cx + s * 30, 1084, 14, 10), '#1a1410', '#000', None, ink=0)
        a.dot(cx + s * 30, 1084, 7, EYE)
    a.blob([(cx - 18, 1140), (cx + 18, 1140), (cx + 10, 1200), (cx - 10, 1200)], LAPIS['b'], LAPIS['d'], None, ink=3)   # the plaited beard
    crew(a, cx)
    return a


def guard_crew(a, cx):
    a.blob([(cx - 150, 540), (cx + 150, 540), (cx + 150, 860), (cx - 150, 860)], BRONZE['b'], BRONZE['d'], BRONZE['l'], sharp=True)   # the howdah
    a.blob([(cx - 128, 562), (cx + 128, 562), (cx + 128, 838), (cx - 128, 838)], LAPIS['b'], LAPIS['d'], LAPIS['l'], sharp=True, ink=3)
    for i, (x0, y0) in enumerate(((cx - 66, 620), (cx + 66, 620), (cx - 66, 780), (cx + 66, 780))):
        G = SK2('nemes' if i % 2 == 0 else 'helm', BRONZE, LAPIS, i)
        G.nolegs = True
        embed(a, pic(G, lambda a_, B_: (lance_r(a_, B_), left_free(a_, B_)))(), x0, y0, 200, 220, 0.95, drop_shadow=True)


def king_crew(a, cx):
    a.blob(ell(cx, 700, 140, 170, 14), GOLD['b'], GOLD['d'], GOLD['l'])   # a gold platform on its back
    a.blob(ell(cx, 700, 112, 140, 14), LAPIS['b'], LAPIS['d'], LAPIS['l'], ink=3)
    ride(a, 'tomb-monarchs', cx, 690, 1.55)


def warsphinx(crew):
    def draw():
        a = Big(650, 1300)
        a.shadow(325, 680, 250, 520)
        embed(a, sphinx_frame(crew), 325, 650, 390, 650, 0.86)
        return a
    return draw


add_big('tow-tmb-khemrian-warsphinx', warsphinx(guard_crew), (50, 100), 1.3)
add_big('tow-tmb-tomb-monarchs-tomb-king-warsphinx', warsphinx(king_crew), (50, 100), 1.3)


# ---- a character on a Necrolith Bone Dragon, 100 x 150 at 1.3 = 1300 x 1950: a dragon's skeleton bound with gold, blue
#      soul-light in its ribcage, torn wing-skin between bone struts
def bone_dragon_frame():
    a = Big(650, 1083)
    cx = 325
    pts = [(cx, 420), (cx + 40, 300), (cx - 30, 180), (cx + 20, 80), (cx + 70, 50)]
    a.tube(pts, 26, BONEP['b'], BONEP['d'], BONEP['l'], smoothc=True)   # the tail, vertebra by vertebra
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        for t in (0.0, 0.5):
            a.dot(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 13, BONEP['l'], ink=3)
    for s in (-1, 1):   # the wings: torn skin first, then the bones
        sh, el, wr = (cx + s * 60, 520), (cx + s * 190, 410), (cx + s * 286, 360)
        tips = [(cx + s * 296, 560), (cx + s * 262, 700), (cx + s * 190, 760), (cx + s * 110, 700)]
        skin = [sh, el, wr, tips[0], (cx + s * 250, 600), tips[1], (cx + s * 210, 690), tips[2], (cx + s * 150, 690), tips[3], (cx + s * 70, 640)]
        a.blob(skin, DUST['b'], DUST['d'], DUST['l'], sharp=True)
        for hole in ((cx + s * 220, 520, 22, 30), (cx + s * 160, 620, 16, 22)):
            a.blob(ell(*hole, 10), '#ffffff', '#ffffff', None, ink=3)
        a.tube([sh, el, wr], 18, BONEP['b'], BONEP['d'], BONEP['l'])
        for tp in tips:
            a.tube([wr, tp], 9, BONEP['b'], BONEP['d'], BONEP['l'])
        a.dot(*wr, 12, BONEP['l'], ink=3); a.dot(*el, 12, BONEP['l'], ink=3)
    four_legs(a, cx, BONEP, BONE)
    a.blob(ell(cx, 600, 104, 190, 16), '#2a2418', '#0e0a04', None)   # the hollow of the ribcage
    a.blob(ell(cx, 610, 56, 110, 14), GLOW['b'], GLOW['d'], GLOW['l'], ink=0)   # soul-light inside
    a.tube([(cx, 420), (cx, 790)], 22, BONEP['b'], BONEP['d'], BONEP['l'])
    for y in range(450, 780, 40):   # the ribs
        for s in (-1, 1):
            a.tube([(cx, y), (cx + s * 100, y + 14), (cx + s * 96, y + 52)], 12, BONEP['b'], BONEP['d'], BONEP['l'], smoothc=True)
    for y in (470, 730):   # gold bands binding it
        a.line([(cx - 90, y + 10), (cx + 90, y + 10)], 12, GOLD['b'])
    a.tube([(cx, 790), (cx - 20, 840), (cx, 890)], 40, BONEP['b'], BONEP['d'], BONEP['l'], smoothc=True)   # the neck
    for y in (800, 840, 875):
        a.dot(cx - (8 if y == 840 else 0), y, 22, BONEP['l'], ink=3)
    dragon_head(a, (cx, 900), (0, 1), BONEP, horns=GOLD, eye=EYE)
    for s in (-1, 1):
        a.blob(ell(cx + s * 26, 940, 13, 10), '#1a1410', '#000', None, ink=0)
        a.dot(cx + s * 26, 940, 6, EYE)
    return a


def bone_dragon(eid, k=2.1):
    def draw():
        a = Big(1300, 1950)
        a.shadow(650, 1000, 500, 800)
        embed(a, bone_dragon_frame(), 650, 975, 325, 541, 1.75)
        ride(a, eid, 650, 900, k)
        return a
    return draw


add_big('tow-tmb-tomb-monarchs-tomb-king-bone-dragon', bone_dragon('tomb-monarchs'), (100, 150), 1.3)
add_big('tow-tmb-liche-priests-liche-high-priest-bone-dragon', bone_dragon('liche-priests'), (100, 150), 1.3)
add_big('tow-tmb-grand-hierophant-khatep-bone-dragon', bone_dragon('grand-hierophant-khatep'), (100, 150), 1.3)


# ---- a priest on the Tomb Barque, 50 x 100 at 1.3 = 650 x 1300: tk's barque with the priest at its prow
def barque(eid):
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 250, 540)
        a.blob([(cx - 150, 220), (cx + 150, 220), (cx + 190, 600), (cx + 150, 1000), (cx, 1230, 1), (cx - 150, 1000), (cx - 190, 600)], BRONZE['b'], BRONZE['d'], BRONZE['l'])
        a.blob([(cx - 110, 280), (cx + 110, 280), (cx + 140, 600), (cx + 110, 960), (cx, 1130), (cx - 110, 960), (cx - 140, 600)], LAPIS['b'], LAPIS['d'], LAPIS['l'], ink=3)
        a.blob(ell(cx, 220, 110, 60, 12), GOLD['b'], GOLD['d'], GOLD['l'])
        a.blob([(cx - 50, 360), (cx + 50, 360), (cx + 50, 600), (cx - 50, 600)], STONE['b'], STONE['d'], STONE['l'], sharp=True)   # the sarcophagus
        a.blob(ell(cx, 410, 30, 26), GOLD['b'], GOLD['d'], None, ink=3)
        for x0, y0 in ((cx - 90, 420), (cx + 90, 420), (cx - 90, 600), (cx + 90, 600)):
            G = SK2('helm', None, LINEN)
            G.nolegs = True
            embed(a, figure(G, 'spear', False)(), x0, y0, 200, 220, 0.8, drop_shadow=True)
        ride(a, eid, cx, 820, 1.3)
        return a
    return draw


add_big('tow-tmb-liche-priests-liche-high-priest-tomb-barque', barque('liche-priests'), (50, 100), 1.3)
add_big('tow-tmb-grand-hierophant-khatep-tomb-barque', barque('grand-hierophant-khatep'), (50, 100), 1.3)


# ---- a priest as Keeper of the Casket of Souls, 50 x 50 at 1.6 = 800 x 800: the gold casket on its bier, souls glowing
#      out of its open lid, two Casket Guard at the front corners, the keeper behind it
def casket(eid):
    def draw():
        a = Big(800, 800)
        cx = 400
        a.shadow(cx, 410, 330, 320)
        for x in (cx - 240, cx + 240):   # the bier's carrying poles
            a.tube([(x, 110), (x, 700)], 20, WOOD['b'], WOOD['d'], WOOD['l'])
        a.blob([(cx - 250, 300), (cx + 250, 300), (cx + 250, 620), (cx - 250, 620)], BRONZE['b'], BRONZE['d'], BRONZE['l'], sharp=True)
        ride(a, eid, cx, 250, 1.25)
        a.blob(ell(cx, 470, 170, 120, 14), GLOW['l'], GLOW['b'], None, ink=0)   # the light of the souls
        a.blob([(cx - 120, 390), (cx + 120, 390), (cx + 120, 560), (cx - 120, 560)], GOLD['b'], GOLD['d'], GOLD['l'], sharp=True)
        a.blob([(cx - 96, 410), (cx + 96, 410), (cx + 96, 540), (cx - 96, 540)], LAPIS['b'], LAPIS['d'], LAPIS['l'], sharp=True, ink=3)
        a.blob(ell(cx, 475, 40, 40), GLOW['b'], GLOW['d'], GLOW['l'])
        for t in range(6):   # wisps of souls rising
            ang = t * 1.05
            a.blob(ell(cx + math.cos(ang) * 150, 475 + math.sin(ang) * 110, 18, 12, 10, math.degrees(ang)), GLOW['l'], GLOW['b'], None, ink=0)
        for x0 in (cx - 190, cx + 190):
            G = SK2('nemes', BRONZE, LAPIS)
            G.nolegs = True
            embed(a, figure(G, 'spear', True)(), x0, 590, 200, 220, 0.85, drop_shadow=True)
        return a
    return draw


add_big('tow-tmb-liche-priests-liche-high-priest-casket-of-souls', casket('liche-priests'), (50, 50), 1.6)
add_big('tow-tmb-grand-hierophant-khatep-casket-of-souls', casket('grand-hierophant-khatep'), (50, 50), 1.6)


# ---- Settra on the Chariot of the Gods, 100 x 100 at 1.3 = 1300 x 1300: a great gold chariot drawn by four skeletal
#      steeds in gold chanfrons, Settra standing tall in it
def settra():
    a = Big(1300, 1300)
    cx = 650
    a.shadow(cx, 660, 560, 560)
    a.tube([(cx, 520), (cx, 1100)], 20, GOLD['b'], GOLD['d'], GOLD['l'])
    for x in (cx - 270, cx - 90, cx + 90, cx + 270):
        skel_steed(a, x, 590, 0.86, chanfron=GOLD)
    a.line([(cx - 330, 640), (cx + 330, 640)], 16, GOLD['b'])   # the yoke
    for x in (cx - 270, cx - 90, cx + 90, cx + 270):   # lapis plumes on their heads
        a.blob(ell(x, 1110, 16, 22), LAPIS['b'], LAPIS['d'], LAPIS['l'], ink=3)
    khem_car(a, cx, 110, 560, GOLD, LAPIS, GOLD, half=270)
    a.blob(ell(cx, 520, 70, 40), GOLD['l'], GOLD['d'], GOLD['b'])
    ride(a, 'settra-the-imperishable', cx, 320, 2.4)
    return a


add_big('tow-tmb-settra-the-imperishable', lambda: settra(), (100, 100), 1.3)


# ---- Sehenesmet, Vizier of Quatar, 50 x 50 at 1.6 = 800 x 800: the vizier's spirit in a great stone body, a lapis
#      and gold headdress, the Sacred Crook of Shapesh held in both hands
def crook_act(a, B):
    def w():
        u = unit(V(RH, LH))
        A = add(RH, u, -44); Bp = add(LH, u, 50)
        haft(a, A, Bp, 12, GOLD)
        for t in (0.25, 0.5, 0.75):
            q = add(A, V(A, Bp), t)
            a.dot(q[0], q[1], 7, LAPIS['b'])
        f = local(Bp, u, 1)
        a.tube([Bp, f(26, 0), f(40, 20), f(30, 40), f(12, 36)], 12, GOLD['b'], GOLD['d'], GOLD['l'], smoothc=True)   # the crook
    both_front(a, B, w)


def sehenesmet():
    a = Big(800, 800)
    a.shadow(400, 420, 300, 290)
    U = SK2('nemes', GOLD, LAPIS, collar=True, eyes=EYE)
    U.up = U.fore = U.hand = U.bonep = STONE
    U.aw = (40, 34, 26)
    U.robe = STONE
    embed(a, pic(U, crook_act)(), 400, 420, 200, 220, 1.95, drop_shadow=True)
    return a


add_big('tow-tmb-sehenesmet', lambda: sehenesmet(), (50, 50), 1.6)


# ---- the Bone Thrower, 50 x 50 at 1.6 = 800 x 800: a bolt thrower of bone and bronze, skulls on its frame
def bone_thrower():
    a = Big(800, 800)
    a.shadow(400, 420, 300, 300)
    m = M.bolt_thrower(wood=pal('#d0c4a0', '#8a7e58', '#f4ead0'), metal=BRONZE)()
    embed(a, m, 400, 400, 325, 487, 0.78, drop_shadow=True)
    for x, y in ((290, 330), (510, 330), (400, 610)):
        skull(a, x, y, 22, BONE)
        a.dot(x - 8, y + 3, 3, EYE); a.dot(x + 8, y + 3, 3, EYE)
    return a


add_big('tow-tmb-bone-thrower', lambda: bone_thrower(), (50, 50), 1.6)


# ---------------------------------------------------------------- into the game:
# python3 tools/art/tow_redraw.py write tmb
import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('tmb', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
