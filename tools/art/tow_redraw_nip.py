# NIPPON (Warhammer Armies Project 9th edition) as TOKENS. The shared human figure (tow_humans.Human + tow_redraw_emp.figure) with a
# Japanese suit: lamellar do-maru body, square sode shoulders, kabuto helmets (crests), conical jingasa hats, monk hoods, ninja hoods,
# sashimono back-banners. Horses from tow_woc_big.horse; komainu, kirin, kitsune, mizuchi and the machines are drawn here.
#
#   python3 tools/art/tow_redraw_nip.py svg ; tools/art/token-svg/shot.sh tools/art/token-nip <h> ; python3 tools/art/tow_redraw.py write nip
#   python3 tools/art/tow_redraw_nip.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-nip-big <h>
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, limb, fist, haft, sword, unit, add, V, perp, torso, legs, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, BONE, IRON)
from tow_token_lib import Sheet, grow
from tow_humans import Human, WHITE, BLACKC, BLUE, YELLOW, GREENC, PURPLE, STEEL, limb3, left_free, left_shield, head, flag
from tow_token_svg4 import belt
import tow_machines as M
from tow_redraw_emp import figure
from tow_woc_big import Big, embed, horse, fresh, MANE, BAY, four_legs, lion_body, dragon_head, wings


def canvas(base, ov):   # the Big sheets draw 10 px per mm
    return round(base[0] * ov * 10), round(base[1] * ov * 10)


def x12(fn):   # drawn on a 8.33 px/mm canvas, scaled to 10
    def draw():
        a = fn()
        grow(a, 1.2, 0, 0); a.w, a.h = round(a.w * 1.2), round(a.h * 1.2)
        return a
    return draw


# ---------------------------------------------------------------- palette
NSKIN = pal('#e6b88c', '#a87a56', '#fcdcb8')
PALE = pal('#f4e6d8', '#b8a090', '#ffffff')           # kabuki white face
REDSK = pal('#c8402e', '#7c1a12', '#ee7a60')           # tengu, oni
BLUESK = pal('#4a66a8', '#243468', '#86a2dc')
CRIMSON = pal('#b02a24', '#5e1210', '#e06a5a')
NAVY = pal('#2e4a86', '#14244c', '#6e8ac4')
FOREST = pal('#3c6e44', '#1c3c24', '#78aa80')
OCHRE = pal('#c8982e', '#7c5a12', '#f0cc68')
INDIGO = pal('#3a3a6e', '#1a1a3a', '#7474b0')
ORANGE = pal('#d4702a', '#7e3410', '#f4a868')
PINK = pal('#d880a0', '#8e3a5a', '#fcc0d4')
TEAL = pal('#2e8a8a', '#124c4c', '#6ac0c0')
UMBER = pal('#7a5a3a', '#3e2a14', '#aa8a62')
CREAM = pal('#e8dcc0', '#a89c7c', '#fbf4de')
WHT = pal('#f0ece4', '#aaa49a', '#ffffff')
LAC = pal('#46362e', '#1c1410', '#7a6458')             # black-brown lacquer plates
LACR = pal('#8a2a22', '#3e100c', '#c8584a')            # red lacquer
IRONH = pal('#4c525c', '#22262c', '#8a909c')           # kabuto bowl
STRAW = pal('#d8c080', '#8a7240', '#f4e4a8')
HAKAMA = pal('#38384e', '#16161e', '#62627e')
GOLDC = GOLD

LOOKS = [(CRIMSON, CREAM), (NAVY, OCHRE), (FOREST, CREAM), (INDIGO, OCHRE), (ORANGE, BLACKC), (OCHRE, NAVY)]   # (lacing / sleeves, trim)
HAIRS = ['black', 'black', 'black', 'brown', 'black', 'grey']


class Nip(Human):
    """A Nippon figure. armour: None | 'light' (hara-ate) | 'medium' (do) | 'heavy' (do, sode, kusazuri).
    nhat: kabuto | jingasa | amigasa | tokin | zukin | ninja | eboshi | topknot | band | none | kabuki | tengu | oni | hime
    crest: horns | moon | antlers | mane | none (kabuto only)."""

    def __init__(self, main=CRIMSON, second=CREAM, armour='medium', nhat='kabuto', hair='black', crest='none', skin=NSKIN, slim=1.0,
                 robe=False, cloak=None, sash=None, hakama=None, beard=False, hatc=None, plate=None):
        super().__init__(main, second, plate=None, hat='none', hair=hair, skin=skin, slim=slim, cloak=cloak, robe=robe, beard=beard)
        self.armour, self.nhat, self.crest, self.sash, self.hakama, self.hatc = armour, nhat, crest, sash, hakama or HAKAMA, hatc
        self.lac = plate or LAC
        self.fore = self.lac if armour else second       # kote (armoured sleeves) on the forearm
        self.gaunt = self.lac if armour in ('medium', 'heavy') else None
        self.shield_face, self.shield_rim = main, self.lac
        self.flag = (main, second)

    def back(self, a):
        super().back(a)
        if self.sash:   # sashimono: a tall banner on a pole rising from the back, drawn behind
            a.line([(176, 196), (176, 28)], 6, WOOD['d'])
            a.blob([(176, 40), (222, 40), (222, 150), (176, 150)], self.sash['b'], self.sash['d'], self.sash['l'], sharp=True, ink=4)
            a.line([(199, 54), (199, 136)], 8, WHT['b'])
            a.dot(199, 95, 9, WHT['b'])

    def body(self, a):
        w = 70 * self.slim
        if not self.nolegs and not self.robe:   # hakama: wide trousers, tabi feet
            legs(a, (176, 272), (224, 272), self.hakama, STRAW, hipL=(184, 236), hipR=(216, 236), w=28 * self.slim)
        if self.robe:
            a.blob([(200 - w, 200), (200 + w, 200), (200 + w * 1.2, 284), (200, 304), (200 - w * 1.2, 284)], self.main['b'], self.main['d'], self.main['l'])
            a.line([(200 - w * 0.5, 262), (200 - w * 0.5, 292)], 5, self.second['d']); a.line([(200 + w * 0.5, 262), (200 + w * 0.5, 292)], 5, self.second['d'])
        torso(a, 200, 208, w, 54, self.main)
        ar = self.armour
        if ar:
            lc = self.lac
            hh = 46 if ar == 'light' else 58
            a.blob([(200 - w * 0.66, 190), (200 + w * 0.66, 190), (200 + w * 0.58, 190 + hh), (200, 190 + hh + 8, 1), (200 - w * 0.58, 190 + hh)], lc['b'], lc['d'], lc['l'])
            if ar != 'light':   # lamellar rows laced in the second colour, and the lacing down the front
                for y in range(200, 190 + hh, 9):
                    a.line([(200 - w * 0.55, y), (200 + w * 0.55, y)], 3, self.second['b'])
                a.line([(200, 192), (200, 190 + hh)], 4, self.main['b'])
            else:
                a.line([(200 - w * 0.3, 196), (200 + w * 0.3, 196 + hh - 10)], 3, self.second['b'])
                a.line([(200 + w * 0.3, 196), (200 - w * 0.3, 196 + hh - 10)], 3, self.second['b'])
            if ar == 'heavy':   # kusazuri: the hanging skirt plates
                for x in (-0.7, -0.35, 0, 0.35, 0.7):
                    a.blob([(200 + w * x - 14, 258), (200 + w * x + 14, 258), (200 + w * x + 13, 292), (200 + w * x - 13, 292)], lc['b'], lc['d'], lc['l'], sharp=True, ink=3)
                    a.line([(200 + w * x - 12, 270), (200 + w * x + 12, 270)], 3, self.second['b'])
        belt(a, 252, w * 0.9, self.main if ar else LEATH, self.second if ar else BRASS)

    def shoulders(self, a):
        for s in (-1, 1):
            x = 200 + s * 66 * self.slim
            if self.armour in ('medium', 'heavy'):   # sode: square laced shoulder plates, stacked
                lc = self.lac
                a.blob([(x - 30, 160), (x + 30, 160), (x + 32, 212), (x - 32, 212)], lc['b'], lc['d'], lc['l'], sharp=True, ink=4)
                for y in (174, 188, 202):
                    a.line([(x - 28, y), (x + 28, y)], 3, self.second['b'])
                a.line([(x, 162), (x, 210)], 3, self.main['b'])
            else:
                a.blob(ell(x, 188, 28 * self.slim, 24, 12), self.main['b'], self.main['d'], self.main['l'])
                if self.armour == 'light':
                    a.line([(x - 18, 188), (x + 18, 188)], 4, self.second['b'])

    def top(self, a):
        self.shoulders(a)
        r = 34 * min(1.0, self.slim + 0.1)
        head(a, (200, 186), r, self)
        jhat(a, (200, 186), r, self)


def jhat(a, C, r, B):
    x, y = C
    h = B.nhat
    hc = B.hatc or LAC
    if h == 'kabuto':
        lc, hm = B.lac, IRONH
        for i, k in enumerate((1.5, 1.28, 1.08)):   # shikoro: the neck guard in lamellar layers, behind (up the picture)
            a.blob([(x - r * (1.15 - i * 0.12), y - r * 0.2), (x + r * (1.15 - i * 0.12), y - r * 0.2), (x + r * (1.25 - i * 0.1), y - r * k), (x - r * (1.25 - i * 0.1), y - r * k)],
                   lc['b'], lc['d'], lc['l'], sharp=True, ink=3)
            a.line([(x - r * 1.1, y - r * (k - 0.1)), (x + r * 1.1, y - r * (k - 0.1))], 3, B.second['b'])
        for s in (-1, 1):   # fukigaeshi, the turned-back wings
            a.blob([(x + s * r * 0.8, y - r * 0.2), (x + s * r * 1.35, y + r * 0.15), (x + s * r * 1.2, y + r * 0.7), (x + s * r * 0.75, y + r * 0.45)], lc['b'], lc['d'], lc['l'], sharp=True, ink=3)
        cr = B.crest
        if cr == 'mane':   # long white horsehair streaming back
            for dx in (-0.5, -0.2, 0.2, 0.5):
                a.tube([(x + r * dx, y - r * 0.2), (x + r * dx * 1.6, y - r * 1.2), (x + r * dx * 2.2, y - r * 1.9)], 12, WHT['b'], WHT['d'], WHT['l'], smoothc=True)
        a.blob(ell(x, y - r * 0.1, r * 0.92, r * 0.88, 14), hm['b'], hm['d'], hm['l'])
        for k in range(8):   # the ridged bowl
            t = math.pi * 2 * k / 8
            a.line([(x + math.cos(t) * r * 0.2, y - r * 0.1 + math.sin(t) * r * 0.2), (x + math.cos(t) * r * 0.86, y - r * 0.1 + math.sin(t) * r * 0.82)], 3, hm['d'])
        a.dot(x, y - r * 0.1, r * 0.17, GOLD['b'], ink=2)
        a.blob([(x - r * 0.8, y + r * 0.45), (x, y + r * 0.78, 1), (x + r * 0.8, y + r * 0.45), (x + r * 0.6, y + r * 0.3), (x - r * 0.6, y + r * 0.3)], lc['b'], lc['d'], lc['l'], ink=3)  # mabizashi, the peak
        if cr in ('horns', 'moon', 'antlers'):   # maedate: the crest on the brow, at the front
            n = {'horns': 1, 'moon': 0, 'antlers': 2}[cr]
            if cr == 'moon':
                a.blob([(x - r * 0.95, y + r * 0.6), (x - r * 0.5, y + r * 1.25), (x, y + r * 1.4, 1), (x + r * 0.5, y + r * 1.25), (x + r * 0.95, y + r * 0.6), (x + r * 0.5, y + r * 0.95), (x, y + r * 1.0), (x - r * 0.5, y + r * 0.95)], GOLD['b'], GOLD['d'], GOLD['l'])
            else:
                for s in (-1, 1):
                    pts = [(x + s * r * 0.12, y + r * 0.62), (x + s * r * 0.55, y + r * 0.8), (x + s * r * (1.15 if n == 1 else 0.9), y + r * (1.0 if n == 1 else 1.55), 1), (x + s * r * 0.5, y + r * 1.0)]
                    a.blob(pts, GOLD['b'], GOLD['d'], GOLD['l'], ink=3)
                    if n == 2:
                        a.blob([(x + s * r * 0.5, y + r * 0.95), (x + s * r * 1.3, y + r * 1.2), (x + s * r * 1.4, y + r * 0.85, 1), (x + s * r * 0.8, y + r * 0.8)], GOLD['b'], GOLD['d'], GOLD['l'], ink=3)
    elif h == 'jingasa':   # the ashigaru's conical lacquered hat, seen from above: a wide cone
        a.blob(ell(x, y - r * 0.05, r * 1.3, r * 1.25, 18), hc['b'], hc['d'], hc['l'])
        for k in range(8):
            t = math.pi * 2 * k / 8 + 0.2
            a.line([(x, y - r * 0.1), (x + math.cos(t) * r * 1.25, y - r * 0.05 + math.sin(t) * r * 1.2)], 2.5, hc['d'])
        a.blob(ell(x, y - r * 0.1, r * 0.55, r * 0.52, 12), hc['b'], hc['d'], hc['l'], ink=3)
        a.dot(x, y - r * 0.1, r * 0.13, B.second['b'], ink=2)
        a.line([(x - r * 0.72, y + r * 0.5), (x - r * 0.4, y + r * 1.15)], 3, B.second['b'])   # the chin cords
        a.line([(x + r * 0.72, y + r * 0.5), (x + r * 0.4, y + r * 1.15)], 3, B.second['b'])
    elif h == 'amigasa':   # a wide woven sedge hat (ronin, peasants)
        a.blob(ell(x, y, r * 1.5, r * 1.4, 18), STRAW['b'], STRAW['d'], STRAW['l'])
        for k in range(10):
            t = math.pi * 2 * k / 10
            a.line([(x, y), (x + math.cos(t) * r * 1.42, y + math.sin(t) * r * 1.32)], 2, STRAW['d'])
        a.blob(ell(x, y, r * 0.6, r * 0.55, 12), STRAW['b'], STRAW['d'], STRAW['l'], ink=3)
    elif h == 'tokin':   # the yamabushi's little black box cap on the brow
        a.blob([(x - r * 0.35, y + r * 0.1), (x + r * 0.35, y + r * 0.1), (x + r * 0.3, y + r * 0.7), (x - r * 0.3, y + r * 0.7)], BLACKC['b'], BLACKC['d'], BLACKC['l'], sharp=True, ink=3)
        a.line([(x - r * 0.9, y - r * 0.2), (x + r * 0.9, y - r * 0.2)], 6, WHT['b'])
    elif h == 'zukin':   # a monk's wrapped white hood, the tails hanging behind
        a.blob([(x - r * 1.1, y + r * 0.35), (x - r * 1.15, y - r * 0.5), (x, y - r * 1.3), (x + r * 1.15, y - r * 0.5), (x + r * 1.1, y + r * 0.35), (x + r * 0.7, y + r * 0.1), (x, y - r * 0.12), (x - r * 0.7, y + r * 0.1)],
               B.main['b'], B.main['d'], B.main['l'])
        a.line([(x - r * 0.85, y - r * 0.05), (x + r * 0.85, y - r * 0.05)], 5, B.main['d'])
        a.blob([(x - r * 0.2, y - r * 1.0), (x, y - r * 1.8, 1), (x + r * 0.2, y - r * 1.0)], B.main['b'], B.main['d'], B.main['l'], ink=3)
    elif h == 'ninja':   # shozoku: black hood, a band of skin for the eyes
        a.blob(ell(x, y, r * 1.0, r * 1.0, 16), BLACKC['b'], BLACKC['d'], BLACKC['l'])
        a.blob([(x - r * 0.6, y + r * 0.2), (x + r * 0.6, y + r * 0.2), (x + r * 0.5, y + r * 0.5), (x - r * 0.5, y + r * 0.5)], B.skin['b'], B.skin['d'], None, sharp=True, ink=3)
        for s in (-1, 1):
            a.dot(x + s * r * 0.28, y + r * 0.36, 3, '#1c1410')
        a.tube([(x + r * 0.2, y - r * 0.8), (x + r * 0.6, y - r * 1.4), (x + r * 0.4, y - r * 2.0)], 12, BLACKC['b'], BLACKC['d'], BLACKC['l'], smoothc=True)   # the tail of the hood
    elif h == 'eboshi':   # a tall black court hat, tilted back
        a.blob([(x - r * 0.55, y + r * 0.0), (x - r * 0.45, y - r * 0.9), (x - r * 0.1, y - r * 1.9, 1), (x + r * 0.45, y - r * 0.9), (x + r * 0.55, y + r * 0.0)], BLACKC['b'], BLACKC['d'], BLACKC['l'])
        a.line([(x - r * 0.6, y - r * 0.05), (x + r * 0.6, y - r * 0.05)], 4, B.second['b'])
    elif h == 'topknot':   # bare head, a tied topknot (chonmage) and a white headband
        a.blob(ell(x, y - r * 0.85, r * 0.28, r * 0.5, 10), B.hairp['b'], B.hairp['d'], B.hairp['l'])
        a.line([(x - r * 0.72, y + r * 0.1), (x, y + r * 0.3), (x + r * 0.72, y + r * 0.1)], 6, WHT['b'])
    elif h == 'band':   # hachimaki headband, long hair tied back (onna bushi, ronin)
        a.tube([(x, y - r * 0.6), (x + r * 0.15, y - r * 1.4), (x - r * 0.05, y - r * 2.1)], 20, B.hairp['b'], B.hairp['d'], B.hairp['l'], smoothc=True)
        a.line([(x - r * 0.75, y + r * 0.05), (x, y + r * 0.3), (x + r * 0.75, y + r * 0.05)], 7, B.second['b'])
    elif h == 'hime':   # a court lady: long black hair down the back, gold hairpins, a headband of flowers
        a.blob([(x - r * 0.9, y), (x - r * 1.1, y - r * 1.2), (x, y - r * 2.3, 1), (x + r * 1.1, y - r * 1.2), (x + r * 0.9, y)], B.hairp['b'], B.hairp['d'], B.hairp['l'])
        a.blob(ell(x, y - r * 0.1, r * 0.8, r * 0.76, 14), B.hairp['b'], B.hairp['d'], B.hairp['l'])
        for dx in (-0.6, -0.2, 0.2, 0.6):
            a.line([(x + r * dx, y - r * 0.4), (x + r * dx * 1.5, y - r * 1.1)], 3, GOLD['b'])
        a.dot(x - r * 0.5, y - r * 0.3, 6, B.second['b'], ink=2); a.dot(x + r * 0.5, y - r * 0.3, 6, B.second['b'], ink=2)
    elif h == 'kabuki':   # the great lion's-mane wig, red and white
        for k in range(14):
            t = math.pi * 2 * k / 14
            c = CRIMSON if k % 2 else WHT
            a.blob([(x + math.cos(t - 0.2) * r * 0.6, y + math.sin(t - 0.2) * r * 0.6), (x + math.cos(t) * r * 1.7, y + math.sin(t) * r * 1.7, 1), (x + math.cos(t + 0.2) * r * 0.6, y + math.sin(t + 0.2) * r * 0.6)],
                   c['b'], c['d'], c['l'], sharp=True, ink=3)
        head(a, C, r, B)
        a.line([(x - r * 0.6, y + r * 0.2), (x + r * 0.6, y + r * 0.2)], 5, CRIMSON['b'])   # painted brows
    elif h == 'tengu':   # a crow-goblin: red face with a long nose, the black tokin
        a.blob([(x - r * 0.28, y + r * 0.45), (x, y + r * 1.9, 1), (x + r * 0.28, y + r * 0.45)], REDSK['b'], REDSK['d'], REDSK['l'])
        a.blob([(x - r * 0.35, y + r * 0.1), (x + r * 0.35, y + r * 0.1), (x + r * 0.3, y + r * 0.6), (x - r * 0.3, y + r * 0.6)], BLACKC['b'], BLACKC['d'], BLACKC['l'], sharp=True, ink=3)
        a.tube([(x - r * 0.7, y - r * 0.4), (x - r * 0.9, y - r * 1.4), (x - r * 0.5, y - r * 1.9)], 14, BLACKC['b'], BLACKC['d'], BLACKC['l'], smoothc=True)
        a.tube([(x + r * 0.7, y - r * 0.4), (x + r * 0.9, y - r * 1.4), (x + r * 0.5, y - r * 1.9)], 14, BLACKC['b'], BLACKC['d'], BLACKC['l'], smoothc=True)
    elif h == 'oni':   # two ivory horns, fangs, a wild mane
        a.tube([(x - r * 0.5, y - r * 0.3), (x - r * 0.9, y - r * 1.0), (x - r * 0.7, y - r * 1.6)], 16, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
        a.tube([(x + r * 0.5, y - r * 0.3), (x + r * 0.9, y - r * 1.0), (x + r * 0.7, y - r * 1.6)], 16, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
        for s in (-1, 1):
            a.blob([(x + s * r * 0.2, y + r * 0.6), (x + s * r * 0.3, y + r * 0.95, 1), (x + s * r * 0.4, y + r * 0.6)], BONE['b'], BONE['d'], None, sharp=True, ink=2)
    if getattr(B, 'mask', False):
        pass


def ninja_figure(B, weapon='knives', role=None):
    return figure(B, weapon, False, role)


# ---------------------------------------------------------------- weapons: the katana is curved
def katana_right(a, B, L=112):
    H = (100, 284)
    limb3(a, B, (134, 194), (94, 238), H)
    sword(a, H, unit((-0.2, 1)), L, METAL, curved=0.22, guard=BRASS, w=7)
    fist(a, H, B.fr, B.hand, (0, 1))


def twin_katana(a, B):
    for S_, E, H, d in (((134, 194), (94, 238), (104, 284), (-0.2, 1)), ((266, 194), (306, 238), (296, 284), (0.2, 1))):
        limb3(a, B, S_, E, H)
        sword(a, H, unit(d), 88, METAL, curved=0.22 * (1 if d[0] < 0 else -1), guard=BRASS, w=7)
        fist(a, H, B.fr, B.hand, (0, 1))


def kfigure(B, weapon='sword', shield=False, role=None):
    """figure() with a curved katana. weapons: sword | paired | spear | halberd | great | longbow | handgun | staff | hammer | knives | sling | rocket | ozutsu | fan"""
    if weapon in ('sword', 'paired') and role is None:
        def draw():
            a = Art(); a.shadow()
            B.back(a); B.body(a)
            if weapon == 'sword':
                katana_right(a, B)
                (left_shield if shield else left_free)(a, B)
            else:
                twin_katana(a, B)
            B.top(a)
            return a
        return draw
    if weapon == 'sling':
        return sling(B)
    if weapon == 'rocket':
        return rocket(B)
    if weapon == 'ozutsu':
        return ozutsu(B)
    if weapon == 'fan':
        return fan(B)
    return figure(B, weapon, shield, role)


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


def rocket(B):
    """a fire-rocket launcher: a bamboo-and-iron tube on the shoulder, aimed forward, a rocket in it"""
    def draw():
        a = Art(); a.shadow()
        B.back(a); B.body(a)
        limb3(a, B, (134, 194), (96, 250), (150, 300))
        limb3(a, B, (266, 194), (260, 262), (206, 318))
        a.tube([(180, 150), (160, 400)], 34, WOOD['b'], WOOD['d'], WOOD['l'])
        for y in (200, 270, 340):
            a.line([(182 - (y - 150) * 0.08, y - 12), (160 - (y - 150) * 0.08 + 22, y - 12)], 6, IRON['b'])
        a.blob([(146, 394), (188, 394), (194, 420), (140, 420)], IRON['b'], IRON['d'], IRON['l'], sharp=True)
        a.blob([(150, 408), (172, 408), (172, 440, 1)], '#ff7a1a', '#c0300a', '#ffe08a', sharp=True, ink=3)
        fist(a, (150, 300), B.fr, B.hand, (0, 1)); fist(a, (206, 318), B.fr, B.hand, (0, 1))
        B.top(a)
        return a
    return draw


def ozutsu(B):
    """a hand cannon: a short fat bronze barrel with a flared muzzle, held on the shoulder-front"""
    def draw():
        a = Art(); a.shadow()
        B.back(a); B.body(a)
        limb3(a, B, (134, 194), (130, 250), (174, 276))
        limb3(a, B, (266, 194), (236, 262), (168, 326))
        a.tube([(184, 220), (166, 352)], 40, BRASS['b'], BRASS['d'], BRASS['l'])
        a.blob([(136, 350), (198, 350), (206, 392), (128, 392)], BRASS['b'], BRASS['d'], BRASS['l'], sharp=True)
        a.blob(ell(167, 392, 34, 9, 10), '#0b0b0b', '#000', None, ink=3)
        for y in (250, 300):
            a.line([(181 - (y - 220) * 0.1, y), (185 - (y - 220) * 0.1 - 38, y + 2)], 5, IRON['d'])
        a.tube([(188, 200), (196, 160)], 16, WOOD['b'], WOOD['d'], WOOD['l'])
        fist(a, (174, 276), B.fr, B.hand, (0, 1)); fist(a, (168, 326), B.fr, B.hand, (0, 1))
        B.top(a)
        return a
    return draw


def fan(B):
    """a war fan (tessen) held out in one hand, a short sword at the hip in the other"""
    def draw():
        a = Art(); a.shadow()
        B.back(a); B.body(a)
        limb3(a, B, (134, 194), (92, 232), (96, 280))
        for k in range(-3, 4):   # the folded ribs of the fan
            t = math.radians(90 + k * 16)
            a.line([(96, 288), (96 + math.cos(t) * 70, 288 + math.sin(t) * 70)], 5, '#7a1a1a')
        a.blob([(96, 288), (96 + math.cos(math.radians(138)) * 74, 288 + math.sin(math.radians(138)) * 74), (96, 366, 1), (96 + math.cos(math.radians(42)) * 74, 288 + math.sin(math.radians(42)) * 74)],
               WHT['b'], WHT['d'], WHT['l'], ink=3)
        a.dot(96, 322, 9, CRIMSON['b'], ink=2)
        fist(a, (96, 284), B.fr, B.hand, (0, 1))
        limb3(a, B, (266, 194), (300, 240), (282, 282))
        fist(a, (282, 282), B.fr, B.hand, (0, 1))
        B.top(a)
        return a
    return draw


# ---------------------------------------------------------------- sheets
SHEET = Sheet(os.path.join(HERE, 'token-nip'))
BIGS = Sheet(os.path.join(HERE, 'token-nip-big'))
B20 = (20, 20)
B25 = (25, 25)


def N(i=0, **kw):
    m, s = kw.pop('look', None) or LOOKS[i % len(LOOKS)]
    kw.setdefault('hair', HAIRS[i % len(HAIRS)])
    return Nip(m, s, **kw)


def add_unit(base, looks, kits, b=B20, commands=None):
    """kits: (suffix, weapon, shield). The first look is the main picture; the rest are the mix."""
    for suf, w, sh in kits:
        k = base + suf
        SHEET.add(k, kfigure(looks[0], w, sh), b)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', kfigure(L, w, sh), b)
    for role, (look, w) in (commands or {}).items():
        SHEET.add(f'{base}-{role}', kfigure(look, w, False, role if role != 'champion' else 'champion'), b)


def cmd(look_i, weapon='sword', std=True, mus=True, armour='heavy', nhat='kabuto', **kw):
    out = {'champion': (N(look_i, armour=armour, nhat=nhat, crest='horns', **kw), weapon)}
    if std:
        out['standard'] = (N(look_i + 1, armour=armour, nhat=nhat, **kw), weapon)
    if mus:
        out['musician'] = (N(look_i + 2, armour=armour, nhat=nhat, **kw), weapon)
    return out


# ---------------------------------------------------------------- CORE
SAM = [N(i, armour='medium', nhat='kabuto', crest=['none', 'horns', 'none', 'moon'][i % 4], sash=[None, CRIMSON, None, NAVY][i % 4]) for i in range(4)]
add_unit('tow-nip-samurai', SAM, [('', 'sword', False), ('-spear', 'spear', False), ('-great', 'great', False), ('-halberd', 'halberd', False)], commands=cmd(0, 'sword'))
SARC = [N(i + 1, armour='medium', nhat='kabuto', crest=['none', 'moon'][i % 2]) for i in range(4)]
add_unit('tow-nip-samurai-archer', SARC, [('', 'longbow', False), ('-ranged', 'longbow', False), ('-handgun', 'handgun', False)], commands=cmd(1, 'longbow'))
ASP = [N(i, armour='light', nhat='jingasa', hatc=[LAC, STRAW, LAC, IRONH][i % 4]) for i in range(4)]
add_unit('tow-nip-ashigaru-spearman', ASP, [('', 'spear', False), ('-spear', 'spear', False), ('-halberd', 'halberd', False)],
         commands=cmd(0, 'spear', armour='light', nhat='jingasa'))
AAR = [N(i + 2, armour='light', nhat='jingasa', hatc=[LAC, IRONH, STRAW, LAC][i % 4]) for i in range(4)]
add_unit('tow-nip-ashigaru-archer', AAR, [('', 'longbow', False), ('-ranged', 'longbow', False), ('-handgun', 'handgun', False)],
         commands=cmd(2, 'longbow', armour='light', nhat='jingasa'))
ASL = [N(i + 4, armour='light', nhat='jingasa', hatc=[STRAW, LAC, STRAW, IRONH][i % 4]) for i in range(4)]
add_unit('tow-nip-ashigaru-slinger', ASL, [('', 'sling', False), ('-ranged', 'sling', False)], commands=cmd(4, 'sling', std=False, armour='light', nhat='jingasa'))
PEAS = [N(i, armour=None, nhat=['amigasa', 'band', 'topknot', 'amigasa'][i % 4], hair='black', look=[(UMBER, STRAW), (CREAM, UMBER), (INDIGO, STRAW), (UMBER, CREAM)][i % 4],
          hakama=[UMBER, HAKAMA, UMBER, INDIGO][i % 4]) for i in range(4)]
add_unit('tow-nip-peasant', PEAS, [('', 'hammer', False), ('-hand', 'hammer', False), ('-spear', 'spear', False)],
         commands={'champion': (N(3, armour='light', nhat='band', look=(UMBER, CREAM)), 'sword')})

# ---------------------------------------------------------------- SPECIAL foot
MON = [N(i, armour='light', nhat='zukin', look=[(WHT, CRIMSON), (OCHRE, WHT), (WHT, INDIGO), (CREAM, FOREST)][i % 4], plate=LAC, hakama=[OCHRE, HAKAMA, UMBER, FOREST][i % 4]) for i in range(4)]
add_unit('tow-nip-warrior-monk', MON, [('', 'halberd', False), ('-halberd', 'halberd', False), ('-hand', 'sword', False), ('-ranged', 'longbow', False), ('-handgun', 'handgun', False)],
         commands=cmd(0, 'halberd', armour='light', nhat='zukin', plate=LAC))
SUMO = [N(i, armour=None, nhat='topknot', slim=1.28, look=[(CRIMSON, WHT), (NAVY, WHT), (FOREST, WHT), (INDIGO, WHT)][i % 4], hakama=[CRIMSON, NAVY, FOREST, INDIGO][i % 4]) for i in range(4)]
for s in SUMO:   # bare-chested: the skin is the torso, a heavy mawashi (belt) in the colour
    s.main, s.up = pal(NSKIN['b'], NSKIN['d'], NSKIN['l']), NSKIN
    s.fore = NSKIN
add_unit('tow-nip-sumo', SUMO, [('', 'great', False), ('-great', 'great', False)], b=B25,
         commands={'champion': (N(0, armour='light', nhat='topknot', slim=1.3, look=(CRIMSON, OCHRE)), 'great'),
                   'standard': (N(1, armour='light', nhat='topknot', slim=1.3, look=(NAVY, OCHRE)), 'great'),
                   'musician': (N(2, armour='light', nhat='topknot', slim=1.3, look=(FOREST, OCHRE)), 'great')})
ONNA = [N(i + 1, armour='medium', nhat='band', hair='black', slim=0.94, look=[(PINK, WHT), (CRIMSON, WHT), (INDIGO, WHT), (PINK, CRIMSON)][i % 4], crest='none') for i in range(4)]
add_unit('tow-nip-onna-bushi', ONNA, [('', 'halberd', False), ('-halberd', 'halberd', False), ('-hand', 'sword', False), ('-ranged', 'longbow', False)],
         commands=cmd(1, 'halberd', armour='medium', nhat='band', slim=0.94))
RONIN = [N(i, armour=['light', None, 'medium', None][i % 4], nhat=['amigasa', 'band', 'topknot', 'amigasa'][i % 4], look=[(UMBER, STRAW), (INDIGO, CREAM), (BLACKC, STRAW), (FOREST, UMBER)][i % 4],
           hakama=[HAKAMA, UMBER, HAKAMA, UMBER][i % 4], beard=(i % 3 == 1)) for i in range(4)]
add_unit('tow-nip-ronin', RONIN, [('', 'sword', False), ('-hand', 'sword', False), ('-paired', 'paired', False), ('-ranged', 'longbow', False)],
         commands={'champion': (N(4, armour='medium', nhat='amigasa', look=(BLACKC, CRIMSON)), 'paired')})
ROCK = [N(i + 3, armour='medium', nhat='kabuto', crest='none', look=[(ORANGE, BLACKC), (CRIMSON, BLACKC), (ORANGE, CREAM), (CRIMSON, CREAM)][i % 4]) for i in range(4)]
add_unit('tow-nip-fire-rocket', ROCK, [('', 'rocket', False), ('-ranged', 'rocket', False)])
OZ = [N(i, armour='light', nhat='jingasa', hatc=[LAC, IRONH, LAC, STRAW][i % 4]) for i in range(4)]
add_unit('tow-nip-ozutsu-ashigaru', OZ, [('', 'ozutsu', False), ('-ranged', 'ozutsu', False)])
WAKO = [N(i, armour=['light', None, None, 'light'][i % 4], nhat=['band', 'band', 'topknot', 'band'][i % 4], look=[(NAVY, WHT), (TEAL, CREAM), (CRIMSON, CREAM), (INDIGO, WHT)][i % 4],
          hakama=[HAKAMA, UMBER, TEAL, HAKAMA][i % 4], beard=(i % 2 == 1)) for i in range(4)]
add_unit('tow-nip-wako-pirate', WAKO, [('', 'sword', False), ('-hand', 'sword', False), ('-spear', 'spear', False)],
         commands=cmd(0, 'sword', armour='light', nhat='band'))
KAB = [N(i, armour=None, nhat='kabuki', skin=PALE, slim=0.94, look=[(CRIMSON, WHT), (PURPLE, OCHRE), (TEAL, WHT), (PINK, CRIMSON)][i % 4], robe=True) for i in range(4)]
add_unit('tow-nip-kabuki-doll', KAB, [('', 'fan', False), ('-hand', 'fan', False)], commands={'champion': (N(1, armour=None, nhat='kabuki', skin=PALE, robe=True, look=(PURPLE, OCHRE)), 'fan')})
NIN = [N(i, armour=None, nhat='ninja', slim=0.94, look=[(BLACKC, BLACKC), (INDIGO, BLACKC), (BLACKC, CRIMSON), (HAKAMA, BLACKC)][i % 4], hakama=BLACKC) for i in range(4)]
add_unit('tow-nip-ninja', NIN, [('', 'paired', False), ('-paired', 'paired', False), ('-hand', 'sword', False), ('-ranged', 'longbow', False)],
         commands={'champion': (N(2, armour=None, nhat='ninja', slim=0.94, look=(BLACKC, CRIMSON), hakama=BLACKC), 'paired')})
TENGU = [N(i, armour=['light', None][i % 2], nhat='tengu', skin=REDSK, hair='black', look=[(BLACKC, CRIMSON), (UMBER, WHT), (BLACKC, OCHRE), (INDIGO, WHT)][i % 4], cloak=[BLACKC, UMBER, BLACKC, INDIGO][i % 4]) for i in range(4)]
add_unit('tow-nip-tengu', TENGU, [('', 'sword', False), ('-hand', 'sword', False), ('-halberd', 'halberd', False)], b=B25)
TIGER = pal('#d89a2a', '#7a4a0a', '#f6cc6a')
ONI = [N(i, armour=None, nhat='oni', skin=[REDSK, BLUESK, REDSK, BLUESK][i % 4], slim=1.3, look=(TIGER, BLACKC), hakama=TIGER, hair='black') for i in range(4)]
for o in ONI:   # bare-skinned: arms and chest in the skin colour, a tiger-skin loincloth
    o.main, o.up, o.fore = o.skin, o.skin, o.skin
add_unit('tow-nip-oni', ONI, [('', 'hammer', False), ('-hand', 'hammer', False), ('-paired', 'paired', False), ('-great', 'great', False)], b=(40, 40),
         commands={'champion': (ONI[1], 'great')})

# ---------------------------------------------------------------- CHARACTERS (on foot; mounted ones are below)
KITS5 = [('', 'sword'), ('-paired', 'paired'), ('-spear', 'spear'), ('-great', 'great'), ('-halberd', 'halberd'), ('-ranged', 'longbow')]
DAI = N(0, armour='heavy', nhat='kabuto', crest='moon', cloak=CRIMSON, look=(CRIMSON, OCHRE), plate=LACR)
TAI = N(1, armour='heavy', nhat='kabuto', crest='horns', look=(NAVY, OCHRE))
for suf, w in KITS5:
    SHEET.add('tow-nip-daimyo' + suf, kfigure(DAI, w), B20)
    SHEET.add('tow-nip-taisho' + suf, kfigure(TAI, w), B20)
MONY = N(2, armour=None, nhat='eboshi', robe=True, look=(WHT, CRIMSON), hair='black', cloak=INDIGO)
ONMY = N(3, armour=None, nhat='eboshi', robe=True, look=(INDIGO, WHT), hair='black')
SHEET.add('tow-nip-master-onmyoji', kfigure(MONY, 'staff'), B20)
SHEET.add('tow-nip-onmyoji', kfigure(ONMY, 'staff'), B20)
HAT = N(0, armour='heavy', nhat='kabuto', crest='horns', look=(NAVY, OCHRE), plate=LACR)
HATW = N(0, armour='heavy', nhat='kabuto', crest='horns', look=(NAVY, OCHRE), plate=LACR, sash=NAVY)
SHEET.add('tow-nip-hatamoto', kfigure(HAT, 'sword', False, 'standard'), B20)
for suf, w in KITS5[1:]:
    SHEET.add('tow-nip-hatamoto' + suf, kfigure(HATW, w), B20)
KEN = N(4, armour='medium', nhat='band', look=(INDIGO, WHT), hair='black', beard=True)
SHEET.add('tow-nip-kensai', kfigure(KEN, 'sword'), B20)
SHEET.add('tow-nip-kensai-paired', kfigure(KEN, 'paired'), B20)
YAM = N(1, armour='light', nhat='tokin', look=(OCHRE, WHT), plate=LAC, hakama=OCHRE, cloak=FOREST)
for suf, w in (('', 'sword'), ('-halberd', 'halberd'), ('-great', 'great'), ('-ranged', 'longbow'), ('-handgun', 'handgun')):
    SHEET.add('tow-nip-yamabushi' + suf, kfigure(YAM, w), B20)
SHIN = N(5, armour=None, nhat='ninja', slim=0.94, look=(BLACKC, CRIMSON), hakama=BLACKC)
SHEET.add('tow-nip-shinobi', kfigure(SHIN, 'paired'), B20)
# named characters
SPEC = {
    'ieyasu': (N(0, armour='heavy', nhat='kabuto', crest='moon', look=(FOREST, OCHRE), plate=LAC, cloak=OCHRE), 'sword'),
    'nobuhide': (N(1, armour='heavy', nhat='kabuto', crest='horns', look=(BLACKC, CRIMSON), plate=LAC, cloak=CRIMSON), 'handgun'),
    'katsuyori': (N(2, armour='heavy', nhat='kabuto', crest='mane', look=(CRIMSON, WHT), plate=LACR), 'halberd'),
    'tadamune': (N(3, armour='heavy', nhat='kabuto', crest='moon', look=(BLACKC, OCHRE), plate=LAC, cloak=BLACKC), 'paired'),
    'norimasa': (N(4, armour='medium', nhat='zukin', look=(WHT, NAVY), plate=LAC, cloak=NAVY), 'sword'),
    'sanada': (N(5, armour='heavy', nhat='kabuto', crest='antlers', look=(CRIMSON, BLACKC), plate=LACR, cloak=CRIMSON), 'spear'),
    'akashi': (N(0, armour='heavy', nhat='kabuto', crest='horns', look=(NAVY, OCHRE), plate=LAC, slim=1.12), 'great'),
    'kenshin': (N(1, armour='medium', nhat='band', look=(WHT, INDIGO), hair='black', cloak=WHT), 'sword'),
    'hanzo': (N(2, armour=None, nhat='ninja', slim=0.94, look=(FOREST, BLACKC), hakama=BLACKC, cloak=BLACKC), 'paired'),
    'hitomi': (N(3, armour='medium', nhat='band', slim=0.94, look=(PINK, WHT), plate=LAC), 'longbow'),
    'himiko': (N(4, armour=None, nhat='hime', robe=True, slim=0.96, look=(WHT, CRIMSON), cloak=CRIMSON, skin=PALE), 'staff'),
    'sayumi': (N(5, armour=None, nhat='hime', robe=True, slim=0.94, look=(PURPLE, PINK), skin=PALE), 'fan'),
}
for k, (B_, w) in SPEC.items():
    SHEET.add('tow-nip-' + k, kfigure(B_, w), B20)
SHEET.add('tow-nip-crew', kfigure(N(0, armour='light', nhat='jingasa', hatc=LAC), 'sword'), B20)
SHEET.add('tow-nip-drummer', kfigure(N(1, armour='light', nhat='band', look=(CRIMSON, WHT)), 'sword', False, 'musician'), B20)

# ---------------------------------------------------------------- MOUNTED: warhorses, komainu, kirin (Big sheet, 25 x 50 mm bases, 400 x 800 px)
HB = (25, 50)
COATS = [BAY, pal('#2e2a2a', '#100c0c', '#58504e'), pal('#c8c4bc', '#8a867e', '#f2eee6'), pal('#b0763c', '#6a4018', '#dca06a'), pal('#e8e4da', '#a8a29a', '#ffffff')]
JADE = pal('#4a9a8a', '#1e5248', '#8ad0c0')
KIRINC = pal('#c8a850', '#7a5e1c', '#f2dc90')
FLAME = pal('#e8602a', '#9a2a0a', '#ffd060')


def rider_on(a, B, weapon, role, cx=200, cy=350, k=0.74):
    B.nolegs = True
    f = kfigure(B, weapon, False, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


def lance(a):
    a.tube([(118, 270), (96, 690)], 10, WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob([(88, 678), (96, 722, 1), (104, 678)], STEEL['b'], STEEL['d'], STEEL['l'], sharp=True, ink=3)


def jade_head(a, x, y, k=1.0):
    pts = []
    for i in range(16):
        t = 2 * math.pi * i / 16
        r = (82 if i % 2 else 64) * k
        pts.append((x + math.cos(t) * r, y + math.sin(t) * r * 0.9, i % 2))
    a.blob(pts, OCHRE['b'], OCHRE['d'], OCHRE['l'])
    a.blob(ell(x, y + 16 * k, 46 * k, 50 * k, 12), JADE['b'], JADE['d'], JADE['l'])
    for s in (-1, 1):
        a.dot(x + s * 18 * k, y + 18 * k, 6 * k, '#ffe040', ink=2); a.dot(x + s * 18 * k, y + 18 * k, 2.5 * k, INK)
        a.blob([(x + s * 10 * k, y + 52 * k), (x + s * 12 * k, y + 74 * k, 1), (x + s * 18 * k, y + 52 * k)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
    a.blob(ell(x, y + 46 * k, 15 * k, 10 * k), '#3a1a10', '#1a0a04', None, ink=3)


def komainu_art(a, cx=200, cy=400, k=0.66):
    o = fresh(650, 1083, a)
    four_legs(o, 325, JADE, BONE)
    o.tube([(325, 440), (360, 330), (300, 240), (340, 170)], 34, OCHRE['b'], OCHRE['d'], OCHRE['l'], smoothc=True)   # the curled brush tail
    o.blob(ell(340, 160, 44, 52, 12), OCHRE['b'], OCHRE['d'], OCHRE['l'])
    o.blob(ell(325, 580, 112, 190, 16), JADE['b'], JADE['d'], JADE['l'])
    for y in range(470, 700, 46):   # the curled mane running down the back
        o.blob(ell(325, y, 40, 22, 10), OCHRE['b'], OCHRE['d'], OCHRE['l'], ink=3)
    o.tube([(325, 740), (325, 820)], 100, JADE['b'], JADE['d'], JADE['l'])
    jade_head(o, 325, 880)
    embed(a, o, cx, cy, 325, 560, k)


def kirin_art(a, cx=200, top=60):
    h = fresh(400, 800, a)
    horse(h, KIRINC, FLAME, cloth=None)
    for y in range(260, 560, 36):   # scales down the flanks
        for x in (-30, 0, 30):
            h.line([(200 + x - 12, y + 6), (200 + x, y - 6), (200 + x + 12, y + 6)], 3, KIRINC['d'])
    for hip in ((160, 290), (240, 290), (162, 520), (238, 520)):   # flames at the knees
        h.blob([(hip[0] - 12, hip[1]), (hip[0], hip[1] - 40, 1), (hip[0] + 12, hip[1])], FLAME['b'], FLAME['d'], FLAME['l'], sharp=True, ink=3)
    h.blob([(190, 640), (200, 790, 1), (210, 640)], GOLD['b'], GOLD['d'], GOLD['l'], sharp=True, ink=3)   # the single horn
    embed(a, h, cx, top, 200, 60, 1.0)


def mounted(weapon='sword', role=None, i=0, kind='warhorse', look=None, lance_=False):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 92, 330)
        B = look or N(i, armour='heavy', nhat='kabuto', crest=['none', 'horns', 'moon', 'none'][i % 4], sash=None)
        if kind == 'warhorse':
            h = fresh(400, 800, a)
            horse(h, COATS[i % 5], MANE, cloth=None, chanfron=None)
            embed(a, h, 200, 60, 200, 60, 1.0)
            a.blob([(138, 290), (262, 290), (266, 440), (134, 440)], B.main['b'], B.main['d'], B.main['l'], sharp=True, ink=4)   # the saddle cloth
            a.line([(138, 420), (262, 420)], 6, B.second['b'])
        elif kind == 'komainu':
            komainu_art(a)
        else:
            kirin_art(a)
        rider_on(a, B, weapon, role)
        if weapon == 'spear':
            lance(a)
        return a
    return draw


def add_big(key, fn, base, ov, vs=()):
    BIGS.add(key, fn, base, ov, canvas(base, ov))
    for j, v in enumerate(vs, 1):
        BIGS.add(f'{key}#v{j}', v, base, ov, canvas(base, ov))


def cav(base_key, kind, kits, mk_look, n=4, cmd_hat=True):
    """kits: (suffix, weapon). mk_look(i) -> Nip. Each kit has its mix looks, and the command trio."""
    for suf, w in kits:
        add_big(base_key + suf, mounted(w, None, 0, kind, mk_look(0)), HB, 1.6, [mounted(w, None, i, kind, mk_look(i)) for i in range(1, n)])
    w0 = kits[0][1]
    add_big(base_key + '-champion', mounted('sword', 'champion', 1, kind, mk_look(5, 'horns')), HB, 1.6)
    add_big(base_key + '-standard', mounted('sword', 'standard', 2, kind, mk_look(6)), HB, 1.6)
    add_big(base_key + '-musician', mounted('sword', 'musician', 3, kind, mk_look(7)), HB, 1.6)


def sc(i, crest=None):
    return N(i, armour='medium', nhat='kabuto', crest=crest or ['none', 'horns', 'none', 'moon'][i % 4], sash=[None, CRIMSON, None, NAVY][i % 4])


def mc(i, crest=None):
    return N(i, armour='light', nhat='zukin', look=[(WHT, CRIMSON), (OCHRE, WHT), (WHT, INDIGO), (CREAM, FOREST)][i % 4], plate=LAC, hakama=[OCHRE, HAKAMA, UMBER, FOREST][i % 4])


def yb(i, crest=None):
    return N(i, armour='medium', nhat='kabuto', crest=crest or 'none', look=[(INDIGO, WHT), (CRIMSON, WHT), (FOREST, WHT), (INDIGO, OCHRE)][i % 4])


def kr(i, crest=None):
    return N(i + 1, armour='heavy', nhat='kabuto', crest=crest or ['horns', 'moon', 'antlers', 'horns'][i % 4], plate=LACR, look=[(CRIMSON, OCHRE), (NAVY, OCHRE), (FOREST, OCHRE), (INDIGO, OCHRE)][i % 4])


def gg(i, crest=None):
    return N(i + 2, armour='heavy', nhat='kabuto', crest=crest or ['moon', 'horns', 'moon', 'antlers'][i % 4], plate=LAC, look=[(BLACKC, OCHRE), (CRIMSON, OCHRE), (NAVY, OCHRE), (BLACKC, CRIMSON)][i % 4])


cav('tow-nip-samurai-cavalry', 'warhorse', [('', 'sword'), ('-spear', 'spear'), ('-halberd', 'halberd'), ('-ranged', 'longbow')], sc)
cav('tow-nip-warrior-monk-cavalry', 'warhorse', [('', 'halberd'), ('-halberd', 'halberd'), ('-hand', 'sword'), ('-ranged', 'longbow')], mc)
cav('tow-nip-yabusame', 'warhorse', [('', 'longbow'), ('-ranged', 'longbow')], yb)
cav('tow-nip-komainu-rider', 'komainu', [('', 'sword'), ('-spear', 'spear'), ('-halberd', 'halberd')], kr)
cav('tow-nip-great-guard', 'kirin', [('', 'sword'), ('-spear', 'spear'), ('-halberd', 'halberd')], gg)
# character mounts: the lord on the beast
LORD = N(0, armour='heavy', nhat='kabuto', crest='moon', look=(CRIMSON, OCHRE), plate=LACR, cloak=CRIMSON)
add_big('tow-nip-warhorse-champion', mounted('sword', 'champion', 1, 'warhorse', LORD), HB, 1.6)
add_big('tow-nip-komainu-champion', mounted('sword', 'champion', 0, 'komainu', LORD), HB, 1.6)
add_big('tow-nip-kirin-champion', mounted('sword', 'champion', 0, 'kirin', LORD), HB, 1.6)
add_big('tow-nip-sanada-mounted', mounted('spear', None, 3, 'warhorse', SPEC['sanada'][0]), HB, 1.6)


# ---------------------------------------------------------------- KITSUNE: the nine-tailed fox (25 x 25 mm base)
def kitsune():
    a = Big(400, 400)
    a.shadow(200, 210, 120, 130)
    for k in range(9):   # nine tails fanned out behind (up the picture)
        t = math.radians(-90 + (k - 4) * 17)
        tip = (200 + math.cos(t) * 160, 160 + math.sin(t) * 160)
        mid = (200 + math.cos(t) * 90, 175 + math.sin(t) * 90)
        a.tube([(200, 200), mid, tip], 30, WHT['b'], WHT['d'], WHT['l'], smoothc=True)
        a.blob(ell(tip[0], tip[1], 14, 18, 10, math.degrees(t) + 90), OCHRE['b'], OCHRE['d'], OCHRE['l'], ink=3)
    for hip, paw in (((160, 190), (140, 250)), ((240, 190), (260, 250)), ((168, 250), (150, 300)), ((232, 250), (250, 300))):
        limb(a, hip, paw, 26, 18, WHT)
        a.dot(paw[0], paw[1] + 4, 9, BLACKC['b'], ink=3)
    a.blob(ell(200, 240, 52, 78, 14), WHT['b'], WHT['d'], WHT['l'])
    a.blob([(172, 200), (200, 190), (228, 200), (222, 230), (200, 240), (178, 230)], CRIMSON['b'], CRIMSON['d'], CRIMSON['l'], ink=3)
    for s in (-1, 1):   # a ruff and the two pointed ears
        a.blob([(200 + s * 22, 290), (200 + s * 52, 276), (200 + s * 40, 322, 1)], OCHRE['b'], OCHRE['d'], OCHRE['l'], sharp=True, ink=3)
    a.blob([(172, 296), (228, 296), (222, 330), (200, 372, 1), (178, 330)], WHT['b'], WHT['d'], WHT['l'])
    for s in (-1, 1):
        a.blob([(200 + s * 28, 300), (200 + s * 40, 268, 1), (200 + s * 14, 300)], WHT['b'], WHT['d'], WHT['l'], sharp=True, ink=3)
        a.line([(200 + s * 14, 330), (200 + s * 30, 322)], 5, CRIMSON['b'])
        a.dot(200 + s * 12, 336, 3.2, INK)
    a.dot(200, 372, 6, INK)
    a.dot(200, 316, 9, CRIMSON['b'], ink=2)
    return a


add_big('tow-nip-kitsune', kitsune, (25, 25), 1.6)


# ---------------------------------------------------------------- MIZUCHI: the water dragon (50 x 75 mm, 650 x 975)
WSC = pal('#2e7a8e', '#12404e', '#6ac0d0')
WBELLY = pal('#d8e8d0', '#98a890', '#f8fff0')


def mizuchi():
    a = Big(650, 975)
    a.shadow(325, 480, 260, 420)
    path = [(470, 100), (240, 220), (420, 360), (230, 500), (410, 640), (260, 720), (325, 770)]
    a.tube(path, 108, WSC['b'], WSC['d'], WSC['l'], smoothc=True)
    a.line(path, 40, WBELLY['b'], smoothc=True)
    for (x, y) in ((250, 230), (410, 360), (240, 500), (400, 640)):   # four clawed legs
        for s in (-1, 1):
            tip = (x + s * 120, y + 30)
            limb(a, (x + s * 30, y), tip, 40, 26, WSC)
            for d in (-1, 0, 1):
                a.blob([(tip[0] + s * 8, tip[1] + d * 12 - 5), (tip[0] + s * 34, tip[1] + d * 18, 1), (tip[0] + s * 8, tip[1] + d * 12 + 5)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    for i, (x, y) in enumerate(((440, 130), (260, 200), (330, 300), (410, 380), (330, 470), (260, 520), (380, 590), (400, 660), (290, 740))):   # the dorsal fin
        a.blob([(x - 10, y), (x, y - 40, 1), (x + 10, y)], OCHRE['b'], OCHRE['d'], OCHRE['l'], sharp=True, ink=3)
    for s in (-1, 1):   # whiskers
        a.tube([(325 + s * 40, 850), (325 + s * 110, 890), (325 + s * 190, 870), (325 + s * 250, 905)], 8, OCHRE['b'], OCHRE['d'], smoothc=True)
    a.tube([(325, 730), (325, 800)], 90, WSC['b'], WSC['d'], WSC['l'])
    dragon_head(a, (325, 810), (0, 1), WSC, horns=OCHRE, eye='#ffe040', size=0.9)
    a.dot(325, 930, 14, WHT['b'], ink=3)   # the pearl
    return a


add_big('tow-nip-mizuchi', mizuchi, (50, 75), 1.3)

# ---------------------------------------------------------------- the machines (650 x 975 for a 50 x 75 base)
LAQ = pal('#9a3a2a', '#4e1810', '#d0705a')       # red lacquered wood
BRONZE = pal('#b88a3a', '#6a4a14', '#ecc878')
add_big('tow-nip-cannon', M.cannon(metal=BRONZE, wood=LAQ, tyre=IRON, band=GOLD), (50, 75), 1.3)
add_big('tow-nip-mangonel', M.stone_thrower(wood=LAQ, metal=IRON, runes=False), (50, 75), 1.3)
add_big('tow-nip-flaming-arrow', M.bolt_thrower(wood=LAQ, metal=STEEL, string='#e8e2d0'), (50, 75), 1.3)


def taiko():
    a = Big(520, 520)
    cx = 260
    a.shadow(cx, 270, 220, 220)
    for s in (-1, 1):
        M.spoked_wheel(a, cx + s * 200, 330, 80, 30, WOOD, IRON)
    a.tube([(cx - 200, 330), (cx + 200, 330)], 16, IRON['b'], IRON['d'], IRON['l'])
    a.blob([(cx - 170, 130), (cx + 170, 130), (cx + 170, 450), (cx - 170, 450)], LAQ['b'], LAQ['d'], LAQ['l'], sharp=True)
    a.blob(ell(cx, 290, 140, 140, 20), CRIMSON['b'], CRIMSON['d'], CRIMSON['l'])
    a.blob(ell(cx, 290, 112, 112, 20), CREAM['b'], CREAM['d'], CREAM['l'], ink=4)
    for k in range(3):   # the tomoe: three comma swirls
        t = math.radians(k * 120 - 90)
        a.blob(ell(cx + math.cos(t) * 48, 290 + math.sin(t) * 48, 26, 26, 12), BLACKC['b'], BLACKC['d'], None, ink=3)
    for k in range(16):
        t = math.radians(k * 22.5)
        a.dot(cx + math.cos(t) * 128, 290 + math.sin(t) * 128, 6, BRASS['b'], ink=2)
    for s in (-1, 1):
        a.tube([(cx + s * 120, 150), (cx + s * 60, 210)], 14, WOOD['b'], WOOD['d'], WOOD['l'])
    a.tube([(cx - 40, 450), (cx - 40, 510)], 16, WOOD['b'], WOOD['d'], WOOD['l'])
    a.tube([(cx + 40, 450), (cx + 40, 510)], 16, WOOD['b'], WOOD['d'], WOOD['l'])
    return a


add_big('tow-nip-taiko-drum', taiko, (40, 40), 1.3)


def mikoshi():
    a = Big(650, 975)
    cx = 325
    a.shadow(cx, 490, 260, 420)
    for s in (-1, 1):   # the carrying poles and the bearers
        a.tube([(cx + s * 120, 100), (cx + s * 120, 880)], 22, WOOD['b'], WOOD['d'], WOOD['l'])
        for y in (130, 330, 560, 850):
            a.blob(ell(cx + s * 120 + s * 34, y, 30, 26, 12), WHT['b'], WHT['d'], WHT['l'])
            a.blob(ell(cx + s * 120 + s * 34, y, 14, 14, 10), NSKIN['b'], NSKIN['d'], NSKIN['l'], ink=3)
            a.tube([(cx + s * 120 + s * 14, y), (cx + s * 120, y)], 14, WHT['b'], WHT['d'])
    a.blob([(cx - 140, 250), (cx + 140, 250), (cx + 140, 740), (cx - 140, 740)], LACR['b'], LACR['d'], LACR['l'], sharp=True)     # the red lacquered body
    a.blob([(cx - 190, 200), (cx + 190, 200), (cx + 190, 790), (cx - 190, 790)], BLACKC['b'], BLACKC['d'], BLACKC['l'], sharp=True, ink=4)   # roof eaves
    a.blob([(cx - 170, 220), (cx + 170, 220), (cx + 170, 770), (cx - 170, 770)], GOLD['b'], GOLD['d'], GOLD['l'], sharp=True, ink=3)
    for (x0, y0, x1, y1) in ((cx - 170, 220, cx, 495), (cx + 170, 220, cx, 495), (cx - 170, 770, cx, 495), (cx + 170, 770, cx, 495)):   # the four roof hips
        a.line([(x0, y0), (x1, y1)], 8, BRONZE['d'])
    a.blob([(cx - 90, 400), (cx + 90, 400), (cx + 90, 590), (cx - 90, 590)], LACR['b'], LACR['d'], LACR['l'], sharp=True)
    a.blob(ell(cx, 495, 44, 44, 14), GOLD['b'], GOLD['d'], GOLD['l'], ink=4)
    a.blob([(cx - 14, 495), (cx, 440, 1), (cx + 14, 495)], WHT['b'], WHT['d'], WHT['l'], sharp=True, ink=3)   # the phoenix finial
    for s in (-1, 1):
        a.dot(cx + s * 170, 220, 10, BRASS['b'], ink=3); a.dot(cx + s * 170, 770, 10, BRASS['b'], ink=3)
    return a


add_big('tow-nip-mikoshi-shrine', mikoshi, (50, 75), 1.3)

import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('nip', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
