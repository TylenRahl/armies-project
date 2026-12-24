# KINGDOMS OF IND (Warhammer Armies Project 9th edition) as TOKENS. The shared human figure (tow_humans.Human + tow_redraw_emp.figure)
# in an Indian suit: turbans with jewels and plumes, khula khud spiked helms with mail aventails, quilted jamas, char-aina mirror
# plate, tulwars, round dhal shields, urumi whip-swords, jingals. Horses, camels, tigers, elephants and the rest of the beasts,
# the chariots and machines are drawn here.
#
#   python3 tools/art/tow_redraw_ind.py svg ; tools/art/token-svg/shot.sh tools/art/token-ind <h> ; python3 tools/art/tow_redraw.py write ind
#   python3 tools/art/tow_redraw_ind.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-ind-big <h>
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, limb, fist, haft, sword, unit, add, V, perp, torso, legs, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, BONE, IRON, FUR)
from tow_token_lib import Sheet, grow
from tow_humans import Human, WHITE, BLACKC, BLUE, YELLOW, GREENC, PURPLE, STEEL, limb3, left_free, left_shield, head, flag
from tow_token_svg4 import belt
import tow_machines as M
from tow_redraw_emp import figure
from tow_woc_big import Big, embed, horse, fresh, MANE, BAY, four_legs, dragon_head, wings


def canvas(base, ov):   # the Big sheets draw 10 px per mm
    return round(base[0] * ov * 10), round(base[1] * ov * 10)


# ---------------------------------------------------------------- palette
SK1 = pal('#c08a5c', '#7e5232', '#e6b88a')   # warm brown
SK2 = pal('#a87048', '#68402a', '#d09a70')   # deeper brown
SK3 = pal('#d8a878', '#98683e', '#f4d0a4')   # fair
SK4 = pal('#7a4e34', '#432818', '#a87a58')   # dark
ASH = pal('#cfc8bc', '#8e887c', '#f0ece4')   # sadhu ash
BLUESK = pal('#3e5ea4', '#1c2e64', '#7e9ee0')   # a god's blue skin
SAFF = pal('#e08a24', '#8a4a0c', '#f8c068')
CRIM = pal('#b02a2c', '#5e1214', '#e0625e')
MAROON = pal('#7a2438', '#3e0e1c', '#b45a70')
EMER = pal('#2e8a58', '#124c2c', '#6cc096')
INDI = pal('#34408a', '#161e50', '#7480c8')
TURQ = pal('#2e8a98', '#124c58', '#6ac0cc')
CREAM = pal('#eee2c4', '#a89c7c', '#fffaea')
WHT = pal('#f4efe6', '#aaa498', '#ffffff')
SAND = pal('#c8a868', '#7e6430', '#ecd498')
PINKI = pal('#d8508a', '#8a1e4a', '#f294bc')
MAIL = pal('#8a929c', '#464c56', '#c4ccd6')
BRONZ = pal('#b88a3a', '#6a4a14', '#ecc878')
UMBER = pal('#7a5a3a', '#3e2a14', '#aa8a62')
NIGHT = pal('#2a2a48', '#10101e', '#5a5a8c')
TIGER = pal('#d89a2a', '#7a4a0a', '#f6cc6a')
LAQ = pal('#9a3a2a', '#4e1810', '#d0705a')
PURP = PURPLE

LOOKS = [(SAFF, CREAM), (CRIM, GOLD), (INDI, CREAM), (EMER, GOLD), (MAROON, CREAM), (TURQ, SAFF)]   # (jama, sash and trim)
SKINS = [SK1, SK2, SK3, SK4, SK1, SK2]
HAIRS = ['black', 'black', 'black', 'brown', 'black', 'grey']
TURB = [WHT, SAFF, CRIM, INDI, EMER, CREAM]


class Ind(Human):
    """An Indian figure. armour: None | 'light' (quilted jama) | 'medium' (char-aina mirror plate and mail).
    ihat: turban | helm | cap | jata | crown | veil | none | mask. hatc: the turban's cloth."""

    def __init__(self, main=SAFF, second=CREAM, armour=None, ihat='turban', hair='black', skin=SK1, slim=1.0, hatc=None, robe=False, cloak=None,
                 sash=None, pants=None, beard=False, plate=None, plume=True):
        super().__init__(main, second, plate=None, hat='none', hair=hair, skin=skin, slim=slim, cloak=cloak, robe=robe, beard=beard)
        self.armour, self.ihat, self.hatc, self.sash, self.pants, self.iplume = armour, ihat, hatc or WHT, sash, pants or WHT, plume
        self.mail = plate or MAIL
        self.fore = self.mail if armour == 'medium' else second
        self.gaunt = self.mail if armour == 'medium' else None
        self.shield_face, self.shield_rim = main, BRONZ
        self.flag = (main, second)

    def back(self, a):
        super().back(a)
        if self.sash:   # a tall standard pole on the back
            a.line([(176, 196), (176, 34)], 6, WOOD['d'])
            a.blob([(176, 44), (224, 44), (224, 140), (200, 124), (176, 140)], self.sash['b'], self.sash['d'], self.sash['l'], sharp=True, ink=4)
            a.dot(200, 82, 10, GOLD['b'], ink=2)

    def body(self, a):
        w = 70 * self.slim
        if not self.nolegs and not self.robe:   # churidar trousers, curled slippers
            legs(a, (178, 272), (222, 272), self.pants, SAND, hipL=(184, 236), hipR=(216, 236), w=26 * self.slim)
        if self.robe:   # a long jama skirt
            a.blob([(200 - w, 200), (200 + w, 200), (200 + w * 1.2, 286), (200, 306), (200 - w * 1.2, 286)], self.main['b'], self.main['d'], self.main['l'])
            a.line([(200, 250), (200, 300)], 5, self.second['d'])
        torso(a, 200, 208, w, 54, self.main)
        ar = self.armour
        if ar == 'light':   # quilted: padded rows
            for y in (204, 218, 232, 246):
                a.line([(200 - w * 0.62, y), (200 + w * 0.62, y)], 3, self.main['d'])
            a.line([(200, 190), (200, 256)], 4, self.second['b'])
        elif ar == 'medium':   # char-aina: four steel plates (mirrors) on the chest, a mail skirt below
            lc = self.mail
            a.blob([(200 - w * 0.6, 190), (200 + w * 0.6, 190), (200 + w * 0.54, 256), (200, 266, 1), (200 - w * 0.54, 256)], lc['b'], lc['d'], lc['l'])
            for (x, y) in ((-0.3, 206), (0.3, 206), (-0.3, 238), (0.3, 238)):
                a.blob(ell(200 + w * x, y, 17, 14, 10), BRONZ['b'], BRONZ['d'], BRONZ['l'], ink=3)
            for x in (-0.55, -0.28, 0, 0.28, 0.55):
                a.blob([(200 + w * x - 14, 262), (200 + w * x + 14, 262), (200 + w * x + 11, 290), (200 + w * x - 11, 290)], lc['b'], lc['d'], lc['l'], sharp=True, ink=3)
        belt(a, 252, w * 0.9, self.second if self.second else LEATH, GOLD)

    def shoulders(self, a):
        for s in (-1, 1):
            x = 200 + s * 66 * self.slim
            if self.armour == 'medium':   # round steel pauldron discs, gold rimmed
                a.blob(ell(x, 186, 30 * self.slim, 26, 12), BRONZ['b'], BRONZ['d'], BRONZ['l'])
                a.blob(ell(x, 186, 22 * self.slim, 18, 12), self.mail['b'], self.mail['d'], self.mail['l'], ink=3)
            else:
                a.blob(ell(x, 188, 28 * self.slim, 24, 12), self.main['b'], self.main['d'], self.main['l'])

    def top(self, a):
        self.shoulders(a)
        r = 34 * min(1.0, self.slim + 0.1)
        if self.ihat == 'veil':
            ihat(a, (200, 186), r, self, behind=True)
        head(a, (200, 186), r, self)
        ihat(a, (200, 186), r, self)


def ihat(a, C, r, B, behind=False):
    x, y = C
    h = B.ihat
    hc = B.hatc
    if h == 'turban':
        y -= r * 0.28   # sits back on the head so the brow and face show below it
        a.tube([(x + r * 0.5, y - r * 0.2), (x + r * 1.1, y - r * 0.9), (x + r * 0.9, y - r * 1.5)], 14, hc['b'], hc['d'], hc['l'], smoothc=True)   # the loose tail of the cloth
        a.blob(ell(x, y, r * 1.12, r * 0.92, 16), hc['b'], hc['d'], hc['l'])
        for k in (0.9, 0.62, 0.34):   # the wrapped layers, slanting
            a.line([(x - r * k, y + r * 0.1), (x - r * k * 0.3, y - r * 0.5 * k), (x + r * k, y - r * 0.1)], 3, hc['d'], smoothc=True)
        a.line([(x - r * 0.95, y + r * 0.42), (x, y + r * 0.62), (x + r * 0.95, y + r * 0.42)], 6, B.second['b'])   # the jewelled band
        a.dot(x, y + r * 0.56, 7, GOLD['b'], ink=2)
        if B.iplume:
            a.tube([(x - r * 0.05, y + r * 0.3), (x - r * 0.3, y - r * 0.4), (x - r * 0.5, y - r * 1.0)], 8, WHT['b'], WHT['d'], WHT['l'], smoothc=True)   # the aigrette feather
    elif h == 'helm':   # khula khud: a steel dome with a spike, mail aventail behind, a nasal bar
        lc = B.mail
        a.blob([(x - r * 1.15, y - r * 0.1), (x + r * 1.15, y - r * 0.1), (x + r * 1.25, y - r * 1.4), (x, y - r * 1.65, 1), (x - r * 1.25, y - r * 1.4)], lc['d'], '#2a2e36', lc['b'], sharp=False, ink=3)
        for i in range(-3, 4):
            a.line([(x + i * r * 0.32, y - r * 0.2), (x + i * r * 0.36, y - r * 1.45)], 2, '#3a4048')
        a.blob(ell(x, y - r * 0.1, r * 0.92, r * 0.88, 14), lc['b'], lc['d'], lc['l'])
        a.blob(ell(x, y - r * 0.1, r * 0.55, r * 0.5, 12), BRONZ['b'], BRONZ['d'], BRONZ['l'], ink=2)
        a.blob([(x - r * 0.05, y - r * 0.1), (x, y - r * 0.9, 1), (x + r * 0.05, y - r * 0.1)], lc['l'], lc['d'], None, sharp=True, ink=2)   # the spike
        a.line([(x, y + r * 0.2), (x, y + r * 0.62)], 5, lc['d'])   # the nasal
        a.line([(x - r * 0.8, y + r * 0.2), (x, y + r * 0.34), (x + r * 0.8, y + r * 0.2)], 5, GOLD['b'])
        if B.iplume:
            a.tube([(x, y - r * 0.4), (x + r * 0.2, y - r * 1.2), (x + r * 0.5, y - r * 1.7)], 12, CRIM['b'], CRIM['d'], CRIM['l'], smoothc=True)
    elif h == 'cap':   # a small embroidered skullcap
        a.blob(ell(x, y - r * 0.28, r * 0.9, r * 0.7, 14), hc['b'], hc['d'], hc['l'])
        a.line([(x - r * 0.8, y + r * 0.1), (x, y + r * 0.3), (x + r * 0.8, y + r * 0.1)], 5, B.second['b'])
    elif h == 'jata':   # a holy man's matted hair coiled in a great bun, with a crescent moon
        a.blob(ell(x, y - r * 0.15, r * 0.95, r * 0.85, 14), B.hairp['b'], B.hairp['d'], B.hairp['l'])
        a.blob(ell(x, y - r * 0.95, r * 0.62, r * 0.7, 12), B.hairp['b'], B.hairp['d'], B.hairp['l'])
        for k in (-1, 0, 1):
            a.line([(x + k * r * 0.3, y - r * 0.3), (x + k * r * 0.2, y - r * 1.3)], 3, B.hairp['d'])
        a.line([(x - r * 0.7, y + r * 0.05), (x, y + r * 0.25), (x + r * 0.7, y + r * 0.05)], 5, SAFF['b'])
    elif h == 'crown':   # a rajah's jewelled turban crown: gold cone with a great jewel
        a.tube([(x + r * 0.2, y - r * 0.6), (x + r * 0.5, y - r * 1.4)], 14, hc['b'], hc['d'], hc['l'], smoothc=True)
        a.blob(ell(x, y - r * 0.12, r * 1.14, r * 1.02, 16), hc['b'], hc['d'], hc['l'])
        a.blob([(x - r * 0.8, y - r * 0.4), (x - r * 0.45, y - r * 1.3), (x - r * 0.15, y - r * 0.8, 1), (x, y - r * 1.55, 1), (x + r * 0.15, y - r * 0.8, 1), (x + r * 0.45, y - r * 1.3), (x + r * 0.8, y - r * 0.4)], GOLD['b'], GOLD['d'], GOLD['l'], ink=3)
        a.dot(x, y + r * 0.12, 9, CRIM['b'], ink=3)
        a.line([(x - r * 0.9, y + r * 0.02), (x, y + r * 0.3), (x + r * 0.9, y + r * 0.02)], 6, GOLD['b'])
    elif h == 'veil':   # a veil drawn over the hair, gold circlet
        a.blob(ell(x, y - r * 0.12, r * 1.0, r * 0.95, 14), hc['b'], hc['d'], hc['l'])
        a.line([(x - r * 0.8, y + r * 0.02), (x, y + r * 0.26), (x + r * 0.8, y + r * 0.02)], 5, GOLD['b'])
        a.dot(x, y + r * 0.2, 6, CRIM['b'], ink=2)
    elif h == 'mask':   # an eternal's gilded face mask and plumed helm
        a.blob(ell(x, y - r * 0.1, r * 1.0, r * 0.95, 14), GOLD['b'], GOLD['d'], GOLD['l'])
        a.blob(ell(x, y + r * 0.38, r * 0.62, r * 0.55, 12), GOLD['l'], GOLD['d'], None, ink=3)
        for s in (-1, 1):
            a.line([(x + s * r * 0.16, y + r * 0.42), (x + s * r * 0.4, y + r * 0.38)], 4, '#1a1208')
        a.tube([(x, y - r * 0.5), (x - r * 0.2, y - r * 1.3), (x, y - r * 1.9)], 16, CRIM['b'], CRIM['d'], CRIM['l'], smoothc=True)
    elif h == 'horns':   # a rakshasa's ram-curled horns, a wild mane
        for s in (-1, 1):
            a.tube([(x + s * r * 0.5, y - r * 0.3), (x + s * r * 1.1, y - r * 1.0), (x + s * r * 0.8, y - r * 1.7)], 16, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
        for s in (-1, 1):
            a.blob([(x + s * r * 0.2, y + r * 0.6), (x + s * r * 0.3, y + r * 0.98, 1), (x + s * r * 0.42, y + r * 0.6)], BONE['b'], BONE['d'], None, sharp=True, ink=2)


# ---------------------------------------------------------------- weapons
def tulwar_right(a, B, L=112, shield=False):
    H = (100, 284)
    limb3(a, B, (134, 194), (94, 238), H)
    sword(a, H, unit((-0.2, 1)), L, METAL, curved=0.28, guard=GOLD, w=8)
    a.blob(ell(100, 280, 10, 10), GOLD['b'], GOLD['d'], GOLD['l'], ink=3)   # the disc pommel
    fist(a, H, B.fr, B.hand, (0, 1))


def twin_tulwar(a, B):
    for S_, E, H, d in (((134, 194), (94, 238), (104, 284), (-0.2, 1)), ((266, 194), (306, 238), (296, 284), (0.2, 1))):
        limb3(a, B, S_, E, H)
        sword(a, H, unit(d), 88, METAL, curved=0.28 * (1 if d[0] < 0 else -1), guard=GOLD, w=8)
        fist(a, H, B.fr, B.hand, (0, 1))


def urumi(B):
    """the urumi: a belt of long, flexible steel blades, whipped in loops"""
    def draw():
        a = Art(); a.shadow()
        B.back(a); B.body(a)
        limb3(a, B, (134, 194), (92, 236), (100, 284))
        limb3(a, B, (266, 194), (296, 232), (268, 262), gaunt=False)
        for k, col in enumerate((METAL, METAL, METAL)):   # three whipping blades in loops
            o = (k - 1) * 20
            a.line([(100, 284), (60 + o, 330), (110 + o, 372), (170 + o, 340), (150 + o, 296), (206 + o, 270)], 6, METAL['b'], smoothc=True)
        a.dot(100, 284, 9, GOLD['b'], ink=3)
        fist(a, (100, 284), B.fr, B.hand, (0, 1))
        B.top(a)
        return a
    return draw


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


def javelins(B, shield=False):
    def draw():
        a = Art(); a.shadow()
        B.back(a)
        if shield:
            pass
        B.body(a)
        limb3(a, B, (134, 194), (96, 214), (86, 172))
        T.spear(a, (92, 126), (80, 350), 8, METAL, WOOD, 30)   # a light throwing spear held back
        fist(a, (86, 172), B.fr, B.hand, (0, -1))
        (left_shield if shield else left_free)(a, B)
        a.tube([(300, 150), (310, 280)], 6, WOOD['b'], WOOD['d'])   # a quiver of more, at the back
        B.top(a)
        return a
    return draw


def blowpipe(B):
    def draw():
        a = Art(); a.shadow()
        B.back(a); B.body(a)
        limb3(a, B, (134, 194), (150, 250), (186, 290))
        limb3(a, B, (266, 194), (236, 240), (196, 290))
        a.tube([(196, 296), (190, 396)], 11, WOOD['b'], WOOD['d'], WOOD['l'])
        a.dot(196, 296, 8, WOOD['l'], ink=2)
        fist(a, (186, 290), B.fr, B.hand, (0, 1)); fist(a, (196, 290), B.fr, B.hand, (0, 1))
        B.top(a)
        return a
    return draw


def jingal(B):
    """a jingal: a long wall-gun on a forked rest, aimed forward"""
    def draw():
        a = Art(); a.shadow()
        B.back(a); B.body(a)
        limb3(a, B, (134, 194), (130, 250), (178, 280))
        limb3(a, B, (266, 194), (246, 262), (176, 330))
        a.tube([(178, 230), (172, 400)], 20, IRON['b'], IRON['d'], IRON['l'])
        a.tube([(176, 230), (176, 270)], 24, WOOD['b'], WOOD['d'], WOOD['l'])
        a.line([(140, 340), (172, 360), (204, 340)], 6, WOOD['d'])   # the forked rest
        a.blob(ell(172, 400, 12, 7), '#0b0b0b', '#000', None, ink=2)
        fist(a, (178, 280), B.fr, B.hand, (0, 1)); fist(a, (176, 330), B.fr, B.hand, (0, 1))
        B.top(a)
        return a
    return draw


def trident(B):
    def draw():
        a = Art(); a.shadow()
        B.back(a); B.body(a)
        limb3(a, B, (134, 194), (96, 226), (84, 270))
        haft(a, (88, 130), (78, 380), 10, WOOD)
        a.blob([(60, 140), (64, 100), (88, 114), (112, 100), (116, 140), (88, 160)], GOLD['b'], GOLD['d'], GOLD['l'], sharp=True, ink=3)
        a.blob([(80, 130), (88, 66, 1), (96, 130)], GOLD['b'], GOLD['d'], GOLD['l'], sharp=True, ink=3)
        fist(a, (84, 270), B.fr, B.hand, (0, 1))
        left_free(a, B)
        B.top(a)
        return a
    return draw


def staff_lotus(B):
    def draw():
        a = Art(); a.shadow()
        B.back(a); B.body(a)
        limb3(a, B, (134, 194), (96, 226), (84, 270))
        haft(a, (88, 150), (78, 372), 10, WOOD)
        a.blob(ell(78, 380, 18, 18), pal('#e8508a', '#8a1e4a', '#ffc0d8')['b'], '#8a1e4a', '#ffc0d8')
        a.dot(78, 380, 7, GOLD['b'], ink=2)
        fist(a, (84, 270), B.fr, B.hand, (0, 1))
        limb3(a, B, (266, 194), (290, 236), (270, 270))
        a.blob(ell(270, 276, 12, 12), GOLD['b'], GOLD['d'], GOLD['l'], ink=3)   # a ritual bowl
        fist(a, (270, 270), B.fr, B.hand, (0, 1))
        B.top(a)
        return a
    return draw


def paired_throw(B):
    """a vishkanya: a thrown dagger raised in one hand, a second at the hip"""
    def draw():
        a = Art(); a.shadow()
        B.back(a); B.body(a)
        limb3(a, B, (134, 194), (92, 236), (104, 282))
        sword(a, (104, 282), unit((-0.15, 1)), 64, METAL, curved=0.15, guard=GOLD, w=7)
        fist(a, (104, 282), B.fr, B.hand, (0, 1))
        limb3(a, B, (266, 194), (292, 150), (272, 108))
        sword(a, (272, 108), unit((0.1, -1)), 60, METAL, curved=-0.1, guard=GOLD, w=7)
        fist(a, (272, 108), B.fr, B.hand, (0, -1))
        B.top(a)
        return a
    return draw


def kfigure(B, weapon='sword', shield=False, role=None):
    """figure() with a curved tulwar. weapons: sword | paired | spear | halberd | great | longbow | handgun | urumi | sling | javelins | blowpipe | jingal | trident | staff | throw | flail | hammer"""
    if weapon in ('sword', 'paired') and role is None:
        def draw():
            a = Art(); a.shadow()
            if shield and weapon == 'sword':
                pass
            B.back(a); B.body(a)
            if weapon == 'sword':
                tulwar_right(a, B)
                (left_shield if shield else left_free)(a, B)
            else:
                twin_tulwar(a, B)
            B.top(a)
            return a
        return draw
    if weapon == 'sword' and role == 'champion':
        def draw():
            a = Art(); a.shadow()
            B.back(a); B.body(a)
            tulwar_right(a, B, 124)
            (left_shield if shield else left_free)(a, B)
            B.top(a)
            return a
        return draw
    return {'urumi': urumi, 'sling': sling, 'blowpipe': blowpipe, 'jingal': jingal, 'trident': trident, 'staff': staff_lotus, 'throw': paired_throw}.get(weapon, lambda B_: None)(B) \
        if weapon in ('urumi', 'sling', 'blowpipe', 'jingal', 'trident', 'staff', 'throw') else \
        (javelins(B, shield) if weapon == 'javelins' else figure(B, weapon, shield, role))


# ---------------------------------------------------------------- sheets
SHEET = Sheet(os.path.join(HERE, 'token-ind'))
BIGS = Sheet(os.path.join(HERE, 'token-ind-big'))
B20 = (20, 20)
B25 = (25, 25)


def N(i=0, **kw):
    m, s = kw.pop('look', None) or LOOKS[i % len(LOOKS)]
    kw.setdefault('hair', HAIRS[i % len(HAIRS)])
    kw.setdefault('skin', SKINS[i % len(SKINS)])
    kw.setdefault('hatc', TURB[i % len(TURB)])
    return Ind(m, s, **kw)


def add_unit(base, looks, kits, b=B20, commands=None):
    """kits: (suffix, weapon, shield). The first look is the main picture; the rest are the mix."""
    for suf, w, sh in kits:
        k = base + suf
        SHEET.add(k, kfigure(looks[0], w, sh), b)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', kfigure(L, w, sh), b)
    for role, (look, w) in (commands or {}).items():
        SHEET.add(f'{base}-{role}', kfigure(look, w, False, role), b)


def cmd(look_i, weapon='sword', std=True, mus=True, armour=None, **kw):
    out = {'champion': (N(look_i, armour=armour, hatc=CRIM, **kw), weapon)}
    if std:
        out['standard'] = (N(look_i + 1, armour=armour, **kw), weapon)
    if mus:
        out['musician'] = (N(look_i + 2, armour=armour, **kw), weapon)
    return out


KITS_W = [('', 'sword', False), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-great', 'great', False),
          ('-paired', 'paired', False), ('-halberd', 'halberd', False)]

# ---------------------------------------------------------------- CORE foot
WAR = [N(i, armour=[None, 'light', None, 'light'][i % 4], ihat=['turban', 'turban', 'cap', 'turban'][i % 4], pants=[WHT, CREAM, WHT, SAND][i % 4]) for i in range(5)]
add_unit('tow-ind-warriors', WAR, KITS_W, commands=cmd(0, 'sword'))
ARC = [N(i + 1, armour=[None, 'light'][i % 2], ihat=['turban', 'cap', 'turban', 'turban'][i % 4]) for i in range(5)]
add_unit('tow-ind-archers', ARC, [('', 'longbow', False), ('-ranged', 'longbow', False), ('-shield', 'longbow', True)], commands=cmd(1, 'longbow'))
SEP = [N(i + 2, armour='light', ihat=['turban', 'helm', 'turban', 'cap'][i % 4], look=[(CRIM, CREAM), (CRIM, GOLD), (CRIM, CREAM), (MAROON, GOLD)][i % 4]) for i in range(5)]
add_unit('tow-ind-sepoys', SEP, [('', 'handgun', False), ('-ranged', 'handgun', False)], commands=cmd(0, 'handgun', armour='light', look=(CRIM, GOLD)))
URU = [N(i, armour=None, ihat=['turban', 'turban', 'cap', 'turban'][i % 4], pants=[WHT, SAND, WHT, CREAM][i % 4], slim=0.96, beard=(i % 2 == 0)) for i in range(5)]
add_unit('tow-ind-urumi-swordsmen', URU, [('', 'urumi', False), ('-hand', 'urumi', False), ('-shield', 'urumi', True)],
         commands={'champion': (N(3, armour='light', hatc=CRIM, slim=0.96), 'urumi')})
SKI = [N(i + 3, armour=None, ihat=['cap', 'turban', 'cap', 'turban'][i % 4], slim=0.92, look=[(UMBER, SAND), (EMER, SAND), (SAND, UMBER), (TURQ, SAND)][i % 4], pants=[SAND, UMBER, SAND, WHT][i % 4]) for i in range(5)]
add_unit('tow-ind-skirmishers', SKI, [('', 'javelins', False), ('-ranged', 'javelins', False), ('-shield', 'javelins', True), ('-spear', 'javelins', False)],
         commands={'champion': (N(4, armour='light', ihat='turban', slim=0.92, hatc=SAFF), 'javelins'), 'musician': (N(5, ihat='cap', slim=0.92), 'javelins')})

# ---------------------------------------------------------------- SPECIAL foot
MAI = [N(i + 1, armour=['light', None][i % 2], ihat='veil', slim=0.92, hair='black', skin=[SK3, SK1, SK3, SK2][i % 4], hatc=[CRIM, PINKI, SAFF, MAROON][i % 4],
         look=[(CRIM, GOLD), (PINKI, GOLD), (SAFF, GOLD), (MAROON, GOLD)][i % 4], pants=[SAFF, CRIM, WHT, CREAM][i % 4]) for i in range(5)]
add_unit('tow-ind-maiden-guard', MAI, [('', 'sword', False), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-halberd', 'halberd', False)],
         commands={'champion': (N(2, armour='light', ihat='veil', slim=0.92, hatc=GOLD, skin=SK3), 'sword'), 'standard': (N(3, armour='light', ihat='veil', slim=0.92, hatc=PINKI), 'sword'),
                   'musician': (N(4, ihat='veil', slim=0.92, hatc=SAFF), 'sword')})
ETE = [N(i, armour='medium', ihat='mask', slim=1.06, look=[(CRIM, GOLD), (MAROON, GOLD), (CRIM, GOLD), (INDI, GOLD)][i % 4], skin=SK1) for i in range(4)]
add_unit('tow-ind-eternals', ETE, [('', 'great', False), ('-great', 'great', False)],
         commands=cmd(0, 'great', armour='medium', ihat='mask', slim=1.06))
RAK = [N(i, armour=None, ihat='horns', slim=1.3, skin=[pal('#7a4a3a', '#42241a', '#a87868'), BLUESK, pal('#5a7a4a', '#2c4220', '#88aa78'), pal('#7a4a3a', '#42241a', '#a87868')][i % 4],
         look=(TIGER, BLACKC), pants=TIGER, hair='black', beard=(i % 2 == 1)) for i in range(4)]
for o in RAK:   # bare-skinned: arms and chest in the skin colour
    o.main, o.up, o.fore = o.skin, o.skin, o.skin
add_unit('tow-ind-rakshashas', RAK, [('', 'paired', False), ('-paired', 'paired', False), ('-great', 'great', False)], b=B25,
         commands={'champion': (RAK[1], 'great'), 'musician': (RAK[2], 'paired')})
VAN = [N(i, armour=None, ihat='cap', slim=0.9, skin=[pal('#a8845a', '#6a4a28', '#d4b284'), pal('#8a6a42', '#4e3418', '#b8946a'), pal('#b89460', '#7a5a2e', '#e0c08a'), pal('#9a7448', '#5e4020', '#c8a074')][i % 4],
         hatc=[SAFF, CRIM, EMER, INDI][i % 4], look=[(UMBER, SAFF), (SAND, CRIM), (UMBER, EMER), (SAND, INDI)][i % 4], pants=[SAFF, CRIM, EMER, INDI][i % 4]) for i in range(5)]
add_unit('tow-ind-vanaras', VAN, [('', 'sword', False), ('-paired', 'paired', False), ('-ranged', 'blowpipe', False)],
         commands={'champion': (N(1, ihat='cap', slim=0.9, hatc=GOLD, skin=VAN[0].skin), 'paired'), 'musician': (N(2, ihat='cap', slim=0.9, skin=VAN[1].skin), 'sword')})
KAL = [N(i, armour=None, ihat='none', slim=0.96, skin=[pal('#3a4a78', '#1a2444', '#6a7ab0'), pal('#2a2a3a', '#0e0e18', '#585870'), pal('#3a4a78', '#1a2444', '#6a7ab0'), pal('#4a3a68', '#221a3c', '#7a6aa0')][i % 4],
         look=[(NIGHT, CRIM), (CRIM, BLACKC), (NIGHT, CRIM), (MAROON, BLACKC)][i % 4], pants=NIGHT, hair='black') for i in range(4)]
add_unit('tow-ind-kalaratris', KAL, [('', 'paired', False), ('-paired', 'paired', False), ('-hand', 'sword', False)], b=B25,
         commands=cmd(0, 'paired', ihat='none', skin=KAL[0].skin, look=(NIGHT, CRIM), pants=NIGHT, slim=0.96))
MAR = [N(i + 2, armour='medium', ihat='helm', slim=1.1, look=[(INDI, GOLD), (TURQ, GOLD), (INDI, GOLD), (EMER, GOLD)][i % 4], plate=pal('#8aa8c8', '#465e7a', '#c4dcf0')) for i in range(4)]
for m in MAR:
    m.shield_face = pal('#8aa8c8', '#465e7a', '#c4dcf0')
add_unit('tow-ind-maruts', MAR, [('', 'sword', True), ('-shield', 'sword', True)], b=B25,
         commands=cmd(2, 'sword', armour='medium', ihat='helm', slim=1.1, plate=pal('#8aa8c8', '#465e7a', '#c4dcf0')))

# ---------------------------------------------------------------- CHARACTERS (on foot; mounted ones are on the Big sheet)
KITS5 = [('', 'sword'), ('-shield', 'sword'), ('-paired', 'paired'), ('-spear', 'spear'), ('-great', 'great'), ('-halberd', 'halberd'), ('-ranged', 'longbow')]
MAHA = N(1, armour='medium', ihat='crown', look=(CRIM, GOLD), hatc=MAROON, cloak=MAROON, beard=True, slim=1.06, plate=MAIL)
RAJ = N(0, armour='medium', ihat='helm', look=(SAFF, GOLD), cloak=SAFF, beard=True)
for suf, w in KITS5:
    SHEET.add('tow-ind-maharajah' + suf, kfigure(MAHA, w, suf.endswith('shield')), B20)
    SHEET.add('tow-ind-rajah' + suf, kfigure(RAJ, w, suf.endswith('shield')), B20)
SHEET.add('tow-ind-rajah-standard', kfigure(N(2, armour='medium', ihat='helm', look=(INDI, GOLD), sash=INDI, beard=True), 'sword', False, 'standard'), B20)
MANL = N(2, armour=None, ihat='turban', robe=True, look=(INDI, GOLD), hatc=SAFF, cloak=INDI, beard=True, hair='grey')
MANT = N(4, armour=None, ihat='turban', robe=True, look=(MAROON, GOLD), hatc=CREAM, beard=False)
SHEET.add('tow-ind-mantrik-lord', kfigure(MANL, 'staff'), B20)
SHEET.add('tow-ind-mantrik', kfigure(MANT, 'staff'), B20)
SADH = N(0, armour=None, ihat='jata', skin=ASH, look=(SAFF, SAFF), hair='grey', beard=True, pants=SAFF, slim=0.92)
SADH.main, SADH.up, SADH.fore = ASH, ASH, ASH   # bare, ash-smeared
SHEET.add('tow-ind-sadhu', kfigure(SADH, 'trident'), B20)
SHEET.add('tow-ind-sadhu-staff', kfigure(SADH, 'staff'), B20)
VISH = N(3, armour=None, ihat='veil', slim=0.9, hatc=PURP, look=(PURP, GOLD), skin=SK3, pants=PURP)
SHEET.add('tow-ind-vishkanya', kfigure(VISH, 'throw'), B20)
SHEET.add('tow-ind-vishkanya-paired', kfigure(VISH, 'paired'), B20)
BM = N(3, armour='light', ihat='cap', look=(UMBER, SAFF), hatc=SAFF, pants=SAND, skin=SK2, beard=True)
for suf, w in (('', 'sword'), ('-paired', 'paired'), ('-ranged', 'longbow'), ('-javelins', 'javelins')):
    SHEET.add('tow-ind-beastmaster' + suf, kfigure(BM, w), B20)
DAR = N(1, armour='medium', ihat='crown', look=(EMER, GOLD), hatc=EMER, cloak=EMER, plate=MAIL)
KAR = N(3, armour='light', ihat='helm', look=(CRIM, GOLD), cloak=CRIM, skin=SK2, beard=True)
URJ = N(5, armour=None, ihat='turban', robe=True, look=(NIGHT, CRIM), hatc=NIGHT, cloak=BLACKC, skin=SK4, beard=True, hair='grey')
PAR = N(0, armour='light', ihat='jata', look=(SAFF, SAND), skin=SK2, hair='black', beard=True, pants=SAFF)
for k, B_, w in (('darahma', DAR, 'sword'), ('karishna', KAR, 'longbow'), ('urjana', URJ, 'staff'), ('parashuruma', PAR, 'axe')):
    SHEET.add('tow-ind-' + k, kfigure(B_, w), B20)
SHEET.add('tow-ind-darahma-paired', kfigure(DAR, 'paired'), B20)
SHEET.add('tow-ind-crew', kfigure(N(2, armour=None, ihat='turban', look=(UMBER, SAND), hatc=SAND), 'sword'), B20)
SHEET.add('tow-ind-drummer', kfigure(N(1, armour='light', ihat='turban'), 'sword', False, 'musician'), B20)


# ---------------------------------------------------------------- big folk on foot: Ganesha, Yaksha, Garuda (extra hats, wings)
GREY = pal('#9a9aa4', '#5a5a66', '#cacad6')
ELEPH = pal('#8e8e9a', '#4e4e5c', '#c0c0cc')
YAKS = pal('#6a8a5a', '#34502c', '#9cc08c')
FEATH = pal('#d89a2a', '#8a4a0a', '#f8d070')
REDF = pal('#b82a24', '#661210', '#e86a58')
_ihat = ihat


def ihat2(a, C, r, B, behind=False):
    x, y = C
    h = B.ihat
    if h == 'elephant':   # ears, a gold-capped brow, tusks and a trunk curling down
        for s in (-1, 1):
            a.blob(ell(x + s * r * 1.05, y - r * 0.05, r * 0.62, r * 0.95, 12, s * 12), ELEPH['b'], ELEPH['d'], ELEPH['l'])
            a.blob(ell(x + s * r * 1.05, y - r * 0.05, r * 0.38, r * 0.7, 12, s * 12), pal('#c89aa4', '#8a5a64', '#ecc4cc')['b'], '#8a5a64', None, ink=2)
        a.blob(ell(x, y - r * 0.05, r * 0.95, r * 0.95, 14), ELEPH['b'], ELEPH['d'], ELEPH['l'])
        a.blob([(x - r * 0.7, y - r * 0.5), (x, y - r * 1.0), (x + r * 0.7, y - r * 0.5), (x + r * 0.5, y - r * 0.1), (x - r * 0.5, y - r * 0.1)], GOLD['b'], GOLD['d'], GOLD['l'], ink=3)
        a.dot(x, y - r * 0.42, 6, CRIM['b'], ink=2)
        for s in (-1, 1):
            a.blob([(x + s * r * 0.3, y + r * 0.3), (x + s * r * 0.9, y + r * 0.7), (x + s * r * 0.8, y + r * 1.25, 1), (x + s * r * 0.55, y + r * 0.8)], BONE['b'], BONE['d'], BONE['l'], ink=3)
            a.dot(x + s * r * 0.38, y + r * 0.0, 3.5, '#1c1410')
        a.tube([(x, y + r * 0.1), (x, y + r * 0.8), (x + r * 0.3, y + r * 1.4)], r * 0.55, ELEPH['b'], ELEPH['d'], ELEPH['l'], smoothc=True)
    elif h == 'beak':   # a garuda's feathered head and hooked beak
        a.blob(ell(x, y - r * 0.05, r * 0.95, r * 0.9, 14), FEATH['b'], FEATH['d'], FEATH['l'])
        for k in range(-3, 4):
            a.blob([(x + k * r * 0.3 - 8, y - r * 0.7), (x + k * r * 0.4, y - r * 1.5, 1), (x + k * r * 0.3 + 8, y - r * 0.7)], REDF['b'], REDF['d'], REDF['l'], sharp=True, ink=2)
        a.blob([(x - r * 0.35, y + r * 0.2), (x + r * 0.35, y + r * 0.2), (x + r * 0.18, y + r * 0.95), (x, y + r * 1.25, 1), (x - r * 0.18, y + r * 0.95)], YELLOW['b'], YELLOW['d'], YELLOW['l'], ink=3)
        for s in (-1, 1):
            a.dot(x + s * r * 0.42, y + r * 0.05, 4.5, '#ffffff', ink=2); a.dot(x + s * r * 0.42, y + r * 0.07, 2, INK)
    elif h == 'yaksha':   # a heavy brow, two upturned tusks, a gold diadem
        for s in (-1, 1):
            a.blob([(x + s * r * 0.28, y + r * 0.62), (x + s * r * 0.5, y + r * 0.95), (x + s * r * 0.4, y + r * 1.05, 1), (x + s * r * 0.15, y + r * 0.62)], BONE['b'], BONE['d'], None, sharp=True, ink=2)
        a.blob([(x - r * 0.8, y - r * 0.15), (x + r * 0.8, y - r * 0.15), (x + r * 0.7, y - r * 0.55), (x - r * 0.7, y - r * 0.55)], BLACKC['b'], BLACKC['d'], BLACKC['l'], sharp=True, ink=3)
        a.line([(x - r * 0.85, y - r * 0.1), (x, y + r * 0.1), (x + r * 0.85, y - r * 0.1)], 6, GOLD['b'])
        a.dot(x, y + r * 0.02, 6, CRIM['b'], ink=2)
    else:
        _ihat(a, C, r, B, behind)


ihat = ihat2   # Ind.top finds `ihat` by name at call time


class Garu(Ind):
    def back(self, a):
        for s in (-1, 1):   # great feathered wings spread from the shoulders
            for k in range(7):
                t = math.radians(-30 + k * 16)
                tip = (200 + s * (150 + 110 * math.cos(t)), 180 + 190 * math.sin(t) - 60)
                a.tube([(200 + s * 80, 200), (200 + s * 130, 190 + k * 3), (tip[0], tip[1])], 34 - k * 2, [REDF, FEATH][k % 2]['b'], [REDF, FEATH][k % 2]['d'], [REDF, FEATH][k % 2]['l'], smoothc=True)
        super().back(a)


class IndBare(Ind):
    pass


def bare(B, skin):
    B.main = B.up = B.fore = skin
    return B


GAN = [bare(N(i, armour=None, ihat='elephant', slim=1.3, skin=ELEPH, look=(GREY, GOLD), pants=[SAFF, CRIM, INDI, EMER][i % 4]), ELEPH) for i in range(4)]
for g in GAN:
    g.shield_face = SAFF
add_unit('tow-ind-ganeshas', GAN, [('', 'sword', False), ('-paired', 'paired', False), ('-shield', 'sword', True), ('-great', 'great', False)], b=(40, 40),
         commands={'champion': (bare(N(1, ihat='elephant', slim=1.34, skin=ELEPH, look=(GREY, GOLD), pants=CRIM), ELEPH), 'great'),
                   'standard': (bare(N(2, ihat='elephant', slim=1.3, skin=ELEPH, look=(GREY, GOLD), pants=INDI, sash=None), ELEPH), 'sword'),
                   'musician': (bare(N(3, ihat='elephant', slim=1.3, skin=ELEPH, look=(GREY, GOLD), pants=EMER), ELEPH), 'sword')})
YAK = [bare(N(i, armour='light', ihat='yaksha', slim=1.3, skin=YAKS, look=[(UMBER, GOLD), (MAROON, GOLD), (UMBER, GOLD), (INDI, GOLD)][i % 4], pants=[SAND, CRIM, SAND, WHT][i % 4], beard=True), YAKS) for i in range(4)]
for y_ in YAK:
    y_.main, y_.up = [UMBER, MAROON, UMBER, INDI][YAK.index(y_) % 4], YAKS
add_unit('tow-ind-yakshas', YAK, [('', 'great', False), ('-great', 'great', False)], b=(40, 40),
         commands={'champion': (N(1, armour='light', ihat='yaksha', slim=1.34, skin=YAKS, look=(MAROON, GOLD), beard=True), 'great'),
                   'standard': (N(2, armour='light', ihat='yaksha', slim=1.3, skin=YAKS, look=(UMBER, GOLD), beard=True), 'great'),
                   'musician': (N(3, armour='light', ihat='yaksha', slim=1.3, skin=YAKS, look=(INDI, GOLD), beard=True), 'great')})
GAR = [Garu(*[(CRIM, GOLD), (MAROON, GOLD), (SAFF, GOLD), (CRIM, GOLD)][i % 4], armour='light', ihat='beak', slim=1.0, skin=FEATH, hair='black', pants=SAFF) for i in range(4)]
add_unit('tow-ind-garudas', GAR, [('', 'paired', False), ('-paired', 'paired', False), ('-ranged', 'longbow', False)], b=B25,
         commands={'champion': (Garu(REDF, GOLD, armour='medium', ihat='beak', skin=FEATH, hair='black', pants=CRIM), 'paired')})


# ---------------------------------------------------------------- snake swarm
SNAKES = [pal('#4e8a3a', '#264a18', '#88c46a'), pal('#b8862a', '#6a4a0a', '#e8c060'), pal('#7a2a2a', '#3e1010', '#b45a5a'), pal('#2a5a6a', '#102a34', '#5a9aaa')]


def swarm(seed=0):
    def draw():
        a = Art()
        a.shadow(200, 210, 150, 150)
        n = 9
        for k in range(n):
            ph = seed * 1.7 + k * 0.9
            cx, cy = 200 + 90 * math.cos(ph * 2.1), 205 + 80 * math.sin(ph * 1.3)
            ang = ph * 2.7
            pts = []
            for j in range(7):
                t = j / 6
                da = ang + math.sin(t * 7 + ph) * 0.8
                pts.append((cx + math.cos(da) * (t - 0.5) * 190 + math.sin(t * 6 + ph) * 22, cy + math.sin(da) * (t - 0.5) * 190 + math.cos(t * 6 + ph) * 22))
            c = SNAKES[(k + seed) % 4]
            a.tube(pts, 20, c['b'], c['d'], c['l'], smoothc=True)
            hx, hy = pts[-1]
            a.blob(ell(hx, hy, 15, 12, 10, math.degrees(ang)), c['b'], c['d'], c['l'], ink=3)
            a.dot(hx + 4, hy - 4, 2.5, '#ffe040'); a.dot(hx - 4, hy + 4, 2.5, '#ffe040')
        return a
    return draw


SHEET.add('tow-ind-snake-swarm', swarm(0), (40, 40))
for i in (1, 2, 3):
    SHEET.add(f'tow-ind-snake-swarm#v{i}', swarm(i), (40, 40))


# ---------------------------------------------------------------- MOUNTED: warhorses and camels (25 x 50 mm bases, 400 x 800 px)
HB = (25, 50)
COATS = [BAY, pal('#2e2a2a', '#100c0c', '#58504e'), pal('#c8c4bc', '#8a867e', '#f2eee6'), pal('#b0763c', '#6a4018', '#dca06a'), pal('#e8e4da', '#a8a29a', '#ffffff')]
CAMEL = [pal('#c8a068', '#7e5e30', '#ecd09a'), pal('#b88a52', '#6e4a22', '#dcb27c'), pal('#d8b880', '#8e7040', '#f4dcac')]
JEWEL = [CRIM, INDI, EMER, MAROON, TURQ, SAFF]


def rider_on(a, B, weapon, role, cx=200, cy=350, k=0.74, shield=False):
    B.nolegs = True
    f = kfigure(B, weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


def lance(a):
    a.tube([(118, 270), (96, 690)], 9, WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob([(88, 678), (96, 722, 1), (104, 678)], STEEL['b'], STEEL['d'], STEEL['l'], sharp=True, ink=3)
    a.blob([(94, 640), (96, 680), (110, 660)], CRIM['b'], CRIM['d'], None, sharp=True, ink=2)   # a pennon


def camel_art(a, coat):
    for hip, hoof in (((162, 300), (146, 230)), ((238, 300), (254, 230)), ((164, 500), (150, 590)), ((236, 500), (250, 590))):
        limb(a, hip, hoof, 30, 22, coat)
        a.blob(ell(hoof[0], hoof[1] + 4, 16, 14, 10), BLACKC['b'], BLACKC['d'], None, ink=4)
    a.tube([(200, 250), (204, 210)], 14, coat['d'], coat['d'])
    a.blob(ell(200, 400, 64, 150, 16), coat['b'], coat['d'], coat['l'])
    a.tube([(200, 500), (200, 590), (204, 650)], 54, coat['b'], coat['d'], coat['l'], smoothc=True)    # the long neck
    a.blob(ell(204, 700, 30, 44, 12), coat['b'], coat['d'], coat['l'])
    for s in (-1, 1):
        a.blob(ell(204 + s * 24, 668, 9, 14, 8), coat['d'], coat['d'], None, ink=3)
        a.dot(204 + s * 11, 718, 3.5, INK)
    a.blob(ell(204, 736, 20, 14, 10), coat['l'], coat['d'], None, ink=3)
    a.blob(ell(200, 410, 46, 54, 14), coat['l'], coat['d'], coat['l'])   # the hump


def mounted(weapon='sword', role=None, i=0, kind='horse', look=None, shield=False):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 92, 330)
        B = look or N(i)
        if kind == 'horse':
            h = fresh(400, 800, a)
            horse(h, COATS[i % 5], MANE, cloth=None, chanfron=None)
            embed(a, h, 200, 60, 200, 60, 1.0)
            c = JEWEL[i % 6]
            a.blob([(138, 290), (262, 290), (266, 440), (134, 440)], c['b'], c['d'], c['l'], sharp=True, ink=4)   # the saddle cloth
            a.line([(138, 420), (262, 420)], 6, GOLD['b'])
        elif kind == 'camel':
            camel_art(a, CAMEL[i % 3])
            c = JEWEL[i % 6]
            a.blob([(150, 360), (250, 360), (258, 480), (142, 480)], c['b'], c['d'], c['l'], sharp=True, ink=4)
            a.line([(144, 468), (256, 468)], 6, GOLD['b'])
        elif kind == 'zamburak':
            camel_art(a, CAMEL[i % 3])
            a.blob([(150, 360), (250, 360), (258, 480), (142, 480)], CRIM['b'], CRIM['d'], CRIM['l'], sharp=True, ink=4)
            a.line([(144, 468), (256, 468)], 6, GOLD['b'])
        rider_on(a, B, weapon, role, cy=(300 if kind != 'horse' else 350), shield=shield)
        if kind == 'zamburak':   # the swivel gun on the camel's front, over the neck
            a.tube([(200, 440), (200, 660)], 16, BRONZ['b'], BRONZ['d'], BRONZ['l'])
            a.blob(ell(200, 664, 11, 7), '#0b0b0b', '#000', None, ink=2)
            a.line([(170, 470), (200, 450), (230, 470)], 6, WOOD['d'])
        if weapon == 'spear':
            lance(a)
        return a
    return draw


def add_big(key, fn, base, ov, vs=()):
    BIGS.add(key, fn, base, ov, canvas(base, ov))
    for j, v in enumerate(vs, 1):
        BIGS.add(f'{key}#v{j}', v, base, ov, canvas(base, ov))


def cav(base_key, kind, kits, mk_look, n=4, cmdkit='sword'):
    """kits: (suffix, weapon, shield). mk_look(i) -> Ind. Each kit has its mix looks, and the command trio."""
    for suf, w, sh in kits:
        add_big(base_key + suf, mounted(w, None, 0, kind, mk_look(0), sh), HB, 1.6, [mounted(w, None, i, kind, mk_look(i), sh) for i in range(1, n)])
    add_big(base_key + '-champion', mounted(cmdkit, 'champion', 1, kind, mk_look(5)), HB, 1.6)
    add_big(base_key + '-standard', mounted(cmdkit, 'standard', 2, kind, mk_look(6)), HB, 1.6)
    add_big(base_key + '-musician', mounted(cmdkit, 'musician', 3, kind, mk_look(7)), HB, 1.6)


def pl(i):
    return N(i, armour=None, ihat=['turban', 'cap', 'turban', 'turban'][i % 4], slim=0.94)


def sw(i):
    return N(i + 1, armour='light', ihat='turban', hatc=[SAFF, WHT, CRIM, INDI][i % 4])


def rp(i):
    return N(i + 2, armour='medium', ihat='helm', look=[(CRIM, GOLD), (INDI, GOLD), (EMER, GOLD), (MAROON, GOLD)][i % 4], beard=(i % 2 == 0))


def zb(i):
    return N(i + 3, armour='light', ihat='turban', hatc=[CRIM, SAFF, INDI, WHT][i % 4], look=[(CRIM, GOLD), (MAROON, GOLD), (CRIM, GOLD), (SAFF, GOLD)][i % 4])


cav('tow-ind-pindaris', 'horse', [('', 'sword', False), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-ranged', 'longbow', False)], pl)
cav('tow-ind-sowars', 'camel', [('', 'sword', False), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-ranged', 'longbow', False)], sw)
cav('tow-ind-rajputs', 'horse', [('', 'sword', False), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-flail', 'flail', False)], rp)
cav('tow-ind-zamburaks', 'zamburak', [('', 'sword', False)], zb)
# character mounts: the lord on a warhorse
add_big('tow-ind-warhorse-champion', mounted('sword', 'champion', 1, 'horse', RAJ), HB, 1.6)
add_big('tow-ind-warhorse-mantrik', mounted('staff', None, 3, 'horse', MANL), HB, 1.6)

# ---------------------------------------------------------------- BEASTS drawn on the 650 x 1083 lion canvas, embedded where wanted
STRIPE = '#2a1a0a'
WTIGER = pal('#ece8e0', '#a8a49c', '#ffffff')
ELE = pal('#8a8a96', '#4a4a58', '#bcbcc8')
SCALEM = pal('#2e7a6a', '#12403a', '#6cc0a8')


def tiger_art(o, coat=TIGER, stripe=STRIPE):
    four_legs(o, 325, coat, BONE)
    o.tube([(325, 440), (385, 340), (330, 250), (360, 170)], 30, coat['b'], coat['d'], coat['l'], smoothc=True)   # the tail, ringed
    for (x, y) in ((384, 342), (338, 262), (356, 196)):
        o.line([(x - 22, y - 4), (x + 22, y + 4)], 8, stripe)
    o.blob(ell(325, 580, 112, 190, 16), coat['b'], coat['d'], coat['l'])
    for y in range(440, 720, 38):   # the stripes, left and right, curving in
        for s in (-1, 1):
            o.line([(325 + s * 108, y), (325 + s * 70, y + 12), (325 + s * 46, y + 6)], 9, stripe, smoothc=True)
    o.line([(325, 450), (325, 700)], 12, stripe)
    o.tube([(325, 740), (325, 830)], 100, coat['b'], coat['d'], coat['l'])
    o.blob(ell(325, 880, 72, 66, 14), coat['b'], coat['d'], coat['l'])
    for s in (-1, 1):
        o.blob(ell(325 + s * 56, 826, 20, 20, 10), coat['b'], coat['d'], coat['l'], ink=4)
        o.dot(325 + s * 56, 828, 8, '#2a1a0a')
        o.line([(325 + s * 20, 836), (325 + s * 44, 858)], 7, stripe)
        o.dot(325 + s * 26, 880, 6, '#ffd23a', ink=2); o.dot(325 + s * 26, 880, 2.5, INK)
        o.blob([(325 + s * 12, 930), (325 + s * 16, 962, 1), (325 + s * 22, 930)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
        o.line([(325 + s * 60, 872), (325 + s * 44, 884)], 6, stripe)
    o.blob(ell(325, 930, 36, 28, 12), WTIGER['b'] if coat is not WTIGER else '#e8c8c0', WTIGER['d'], WTIGER['l'], ink=3)
    o.blob(ell(325, 920, 12, 8), '#c06070', '#702030', None, ink=2)
    o.line([(325, 836), (325, 856)], 8, stripe)


def put(a, o, cx, cy, ocx, ocy, k):
    embed(a, o, cx, cy, ocx, ocy, k)


def rider_big(a, B, weapon, cx, cy, k, role=None, shield=False):
    B.nolegs = True
    f = kfigure(B, weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


def bengal(weapon, role, i, look, coat=TIGER, stripe=STRIPE, rider=True, kit=None):
    def draw():
        a = Big(650, 975)
        a.shadow(325, 490, 230, 420)
        o = fresh(650, 1083, a)
        tiger_art(o, coat, stripe)
        put(a, o, 325, 487, 325, 541, 0.9)
        if rider:
            c = JEWEL[i % 6]
            a.blob([(250, 330), (400, 330), (410, 520), (240, 520)], c['b'], c['d'], c['l'], sharp=True, ink=4)   # a saddle blanket
            a.line([(240, 504), (410, 504)], 7, GOLD['b'])
            rider_big(a, look, weapon, 325, 440, 0.95, role, kit == 'shield')
            if weapon == 'spear':
                a.tube([(240, 380), (222, 900)], 11, WOOD['b'], WOOD['d'], WOOD['l'])
                a.blob([(212, 890), (222, 940, 1), (232, 890)], STEEL['b'], STEEL['d'], STEEL['l'], sharp=True, ink=3)
        return a
    return draw


def br(i, role=None):
    return N(i + 2, armour='light', ihat='turban', hatc=[SAFF, CRIM, WHT, EMER][i % 4], look=[(EMER, GOLD), (CRIM, GOLD), (INDI, GOLD), (SAFF, GOLD)][i % 4], beard=(i % 2 == 0))


def cavb(base_key, kits, mk_look, n=4):
    for suf, w in kits:
        add_big(base_key + suf, bengal(w, None, 0, mk_look(0)), (50, 75), 1.3, [bengal(w, None, i, mk_look(i)) for i in range(1, n)])
    add_big(base_key + '-champion', bengal('sword', 'champion', 1, mk_look(5)), (50, 75), 1.3)
    add_big(base_key + '-standard', bengal('sword', 'standard', 2, mk_look(6)), (50, 75), 1.3)
    add_big(base_key + '-musician', bengal('sword', 'musician', 3, mk_look(7)), (50, 75), 1.3)


cavb('tow-ind-bengal-riders', [('', 'sword'), ('-paired', 'paired'), ('-spear', 'spear'), ('-great', 'great')], br)
add_big('tow-ind-bengal-tiger-champion', bengal('sword', 'champion', 0, RAJ), (50, 75), 1.3)
add_big('tow-ind-bengal-tiger', bengal(None, None, 0, RAJ, rider=False), (50, 75), 1.3)
MHO = N(0, armour=None, ihat='none', slim=0.7, skin=SK2, look=(UMBER, SAND), pants=SAND, hair='black')
MHO.main = MHO.up = MHO.fore = SK2
add_big('tow-ind-mhogli', bengal('sword', None, 0, MHO, coat=WTIGER, stripe='#5a5a6a'), (50, 75), 1.3)


def beastmaster_tiger():   # a smaller tiger on a 25 x 50 base
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 92, 330)
        o = fresh(650, 1083, a)
        tiger_art(o)
        put(a, o, 200, 400, 325, 541, 0.74)
        return a
    return draw


add_big('tow-ind-beastmaster-tiger', beastmaster_tiger(), HB, 1.6)


# ---------------------------------------------------------------- ELEPHANTS (50 x 75 mm, 650 x 975)
def elephant_body(a, cloth, trim, ivory=True, jewel=CRIM):
    for (x, y) in ((205, 310), (445, 310), (210, 640), (440, 640)):   # four round feet
        a.blob(ell(x, y, 62, 52, 12), ELE['b'], ELE['d'], ELE['l'])
        for dx in (-30, -10, 10, 30):
            a.blob(ell(x + dx, y + 40, 8, 10, 8), BONE['b'], BONE['d'], None, ink=2)
    a.tube([(325, 250), (330, 170), (318, 110)], 18, ELE['b'], ELE['d'], ELE['l'], smoothc=True)   # the tail
    a.blob(ell(325, 470, 190, 300, 18), ELE['b'], ELE['d'], ELE['l'])
    for s in (-1, 1):   # great ears
        a.blob(ell(325 + s * 175, 690, 70, 110, 14, s * 10), ELE['b'], ELE['d'], ELE['l'])
        a.blob(ell(325 + s * 172, 694, 44, 80, 12, s * 10), pal('#c89aa4', '#8a5a64', '#ecc4cc')['b'], '#8a5a64', None, ink=2)
    a.tube([(325, 640), (325, 730)], 130, ELE['b'], ELE['d'], ELE['l'])
    a.blob(ell(325, 780, 92, 100, 14), ELE['b'], ELE['d'], ELE['l'])
    # painted face and gold headcloth
    a.blob([(255, 730), (395, 730), (380, 800), (325, 830, 1), (270, 800)], cloth['b'], cloth['d'], cloth['l'], ink=3)
    a.line([(262, 748), (388, 748)], 6, trim['b'])
    a.dot(325, 778, 11, jewel['b'], ink=3)
    for s in (-1, 1):
        a.dot(325 + s * 68, 790, 6, INK)
        if ivory:
            a.blob([(325 + s * 44, 850), (325 + s * 106, 880), (325 + s * 112, 940, 1), (325 + s * 82, 904), (325 + s * 36, 880)], BONE['b'], BONE['d'], BONE['l'], ink=3)
    a.tube([(325, 840), (325, 900), (344, 950), (310, 960)], 52, ELE['b'], ELE['d'], ELE['l'], smoothc=True)   # the trunk
    a.line([(305, 872), (345, 872)], 4, ELE['d']); a.line([(308, 892), (342, 892)], 4, ELE['d'])
    # the caparison across the back
    pts = []
    for i in range(9):
        pts.append((165 - (10 if i % 2 else 0), 250 + i * 44, 1))
    right = [(650 - p[0], p[1], 1) for p in reversed(pts)]
    a.blob(pts + right, cloth['b'], cloth['d'], cloth['l'], sharp=True)
    for (x0, x1) in ((176, 474),):
        a.line([(x0, 262), (x1, 262)], 8, trim['b']); a.line([(x0, 580), (x1, 580)], 8, trim['b'])


def howdah(a, cloth, trim, long=False):
    a.blob([(228, 340), (422, 340), (432, 560), (218, 560)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=4)
    a.blob([(246, 358), (404, 358), (410, 544), (240, 544)], cloth['l'], cloth['d'], cloth['b'], sharp=True, ink=3)
    for (x, y) in ((228, 340), (422, 340), (432, 560), (218, 560)):
        a.dot(x, y, 12, trim['b'], ink=3)
    a.line([(228, 340), (422, 340), (432, 560), (218, 560), (228, 340)], 6, trim['b'])


def crew_man(i, weapon):
    return N(i + 1, armour='light', ihat='turban', hatc=[WHT, SAFF, CRIM, INDI][i % 4], look=[(EMER, GOLD), (CRIM, GOLD), (INDI, GOLD), (SAFF, GOLD)][i % 4])


def elephant(kind='war', cloth=CRIM, trim=GOLD, i=0, lord=None):
    def draw():
        a = Big(650, 975)
        a.shadow(325, 490, 250, 420)
        elephant_body(a, cloth, trim, jewel=JEWEL[(i + 1) % 6])
        howdah(a, cloth, trim)
        if lord is not None:   # the character on the great cushion, a fan-bearer behind
            rider_big(a, lord, 'sword', 325, 470, 0.72, 'champion')
            rider_big(a, crew_man(i + 2, 'sword'), 'sword', 325, 385, 0.46)
        else:
            rider_big(a, crew_man(i, 'longbow'), 'longbow', 286, 410, 0.5)
            rider_big(a, crew_man(i + 1, 'longbow'), 'longbow', 366, 410, 0.5)
            rider_big(a, crew_man(i + 2, 'spear'), 'spear', 325, 500, 0.5)
        rider_big(a, N(i + 3, armour=None, ihat='turban', hatc=CRIM, look=(UMBER, SAND)), 'sword', 325, 690, 0.44)   # the mahout astride the neck
        a.tube([(352, 670), (366, 722)], 6, BRONZ['b'], BRONZ['d'], BRONZ['l'])   # the ankus
        return a
    return draw


add_big('tow-ind-war-elephant', elephant('war', CRIM, GOLD, 0), (50, 75), 1.3, [elephant('war', c, GOLD, i) for i, c in ((1, INDI), (2, EMER), (3, MAROON))])
add_big('tow-ind-royal-elephant', elephant('royal', MAROON, GOLD, 1, lord=RAJ), (50, 75), 1.3)
add_big('tow-ind-royal-elephant-maharajah', elephant('royal', CRIM, GOLD, 2, lord=MAHA), (50, 75), 1.3)


def thronebearers():
    a = Big(520, 520)
    cx = 260
    a.shadow(cx, 265, 220, 220)
    for s in (-1, 1):
        a.tube([(cx + s * 120, 40), (cx + s * 120, 480)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
    for i, (x, y) in enumerate(((cx - 120, 90), (cx + 120, 90), (cx - 120, 220), (cx + 120, 220), (cx - 120, 350), (cx + 120, 350), (cx - 120, 450), (cx + 120, 450))):
        b = N(i + 1, armour=None, ihat='turban', hatc=[WHT, SAFF][i % 2], look=[(SAND, CRIM), (UMBER, SAFF)][i % 2], slim=0.9)
        rider_big(a, b, 'sword', x, y, 0.42)
    a.blob([(cx - 100, 90), (cx + 100, 90), (cx + 100, 440), (cx - 100, 440)], GOLD['b'], GOLD['d'], GOLD['l'], sharp=True, ink=4)
    a.blob([(cx - 84, 108), (cx + 84, 108), (cx + 84, 422), (cx - 84, 422)], CRIM['b'], CRIM['d'], CRIM['l'], sharp=True, ink=3)
    a.blob([(cx - 56, 300), (cx + 56, 300), (cx + 56, 410), (cx - 56, 410)], GOLD['l'], GOLD['d'], GOLD['b'], sharp=True, ink=3)   # the throne
    rider_big(a, RAJ, 'sword', cx, 320, 0.72, 'champion')
    return a


add_big('tow-ind-thronebearers', thronebearers, (40, 40), 1.3)


# ---------------------------------------------------------------- MONSTERS
def yali():
    a = Big(650, 1300)
    a.shadow(325, 650, 270, 560)
    o = fresh(650, 1083, a)
    four_legs(o, 325, TIGER, BONE)
    o.tube([(325, 440), (380, 330), (330, 240), (340, 160)], 28, TIGER['b'], TIGER['d'], TIGER['l'], smoothc=True)
    o.blob(ell(340, 150, 40, 52, 12), BLACKC['b'], BLACKC['d'], BLACKC['l'])
    o.blob(ell(325, 580, 112, 190, 16), TIGER['b'], TIGER['d'], TIGER['l'])
    for (x, y) in ((300, 480), (360, 520), (310, 580), (350, 640), (300, 690), (345, 440)):   # the leopard spots
        o.blob(ell(x, y, 14, 11, 8), STRIPE, '#000', None, ink=0)
    for y in range(440, 720, 40):
        o.blob(ell(325 + (-1) ** (y // 40) * 30, y, 56, 30, 10), BRONZ['b'], BRONZ['d'], BRONZ['l'], ink=3)   # a gilt mane down the back
    o.tube([(325, 740), (325, 830)], 110, TIGER['b'], TIGER['d'], TIGER['l'])
    for s in (-1, 1):   # elephant ears and curved tusks
        o.blob(ell(325 + s * 96, 856, 36, 56, 12, s * 8), TIGER['d'], TIGER['d'], None, ink=3)
    o.blob(ell(325, 880, 74, 70, 14), TIGER['b'], TIGER['d'], TIGER['l'])
    for s in (-1, 1):
        o.blob([(325 + s * 44, 920), (325 + s * 100, 940), (325 + s * 106, 990, 1), (325 + s * 76, 960), (325 + s * 34, 944)], BONE['b'], BONE['d'], BONE['l'], ink=3)
        o.dot(325 + s * 30, 870, 6, '#ffd23a', ink=2); o.dot(325 + s * 30, 870, 2.5, INK)
    o.tube([(325, 930), (325, 990), (345, 1030), (318, 1042)], 46, TIGER['b'], TIGER['d'], TIGER['l'], smoothc=True)
    embed(a, o, 325, 650, 325, 541, 1.2)
    return a


add_big('tow-ind-yali', yali, (50, 100), 1.3)


def makara():
    a = Big(650, 1300)
    a.shadow(325, 650, 240, 560)
    path = [(325, 190), (280, 330), (370, 520), (290, 720), (350, 880)]
    for (x, y, d) in ((290, 360, -1), (360, 360, 1), (310, 760, -1), (350, 770, 1)):   # webbed legs
        a.blob([(x, y - 20), (x + d * 120, y - 40), (x + d * 150, y + 30, 1), (x + d * 110, y + 60), (x, y + 30)], SCALEM['b'], SCALEM['d'], SCALEM['l'])
        for k in (-1, 0, 1):
            a.blob([(x + d * 130, y + k * 20), (x + d * 164, y + k * 28 + 8, 1), (x + d * 130, y + k * 20 + 10)], BONE['b'], BONE['d'], None, sharp=True, ink=2)
    # fish tail
    a.blob([(325, 190), (190, 60), (240, 150), (325, 110, 1), (410, 150), (460, 60)], REDF['b'], REDF['d'], REDF['l'])
    a.tube(path, 150, SCALEM['b'], SCALEM['d'], SCALEM['l'], smoothc=True)
    a.line(path, 56, pal('#d8e8c0', '#98a880', '#f8ffe8')['b'], smoothc=True)
    for (x, y) in ((282, 310), (372, 470), (292, 600), (358, 780), (330, 860)):   # the dorsal fin
        a.blob([(x - 14, y), (x, y - 56, 1), (x + 14, y)], GOLD['b'], GOLD['d'], GOLD['l'], sharp=True, ink=3)
    # the head: crocodile jaws and an elephant's trunk and tusks
    a.blob([(270, 900), (380, 900), (400, 1040), (325, 1160, 1), (250, 1040)], SCALEM['b'], SCALEM['d'], SCALEM['l'])
    a.blob([(290, 1040), (360, 1040), (352, 1130), (325, 1170, 1), (298, 1130)], '#6a1a2a', '#2a0810', None, ink=3)
    for k in range(5):
        a.blob([(296 + k * 15, 1044), (300 + k * 15, 1066, 1), (304 + k * 15, 1044)], WHT['b'], WHT['d'], None, sharp=True, ink=2)
    a.tube([(325, 1000), (325, 1070), (345, 1130)], 34, SCALEM['d'], '#12403a', SCALEM['b'], smoothc=True)
    for s in (-1, 1):
        a.blob([(325 + s * 50, 980), (325 + s * 112, 1040), (325 + s * 100, 1100, 1), (325 + s * 70, 1030)], BONE['b'], BONE['d'], BONE['l'], ink=3)
        a.dot(325 + s * 62, 930, 8, '#ffd23a', ink=3); a.dot(325 + s * 62, 930, 3, INK)
    return a


add_big('tow-ind-makara', makara, (50, 100), 1.3)


def shesha():
    a = Big(650, 1300)
    a.shadow(325, 650, 270, 560)
    D = pal('#2a3a5a', '#101a30', '#5a70a0')
    path = [(500, 140), (160, 230), (500, 360), (150, 500), (490, 640), (190, 760), (400, 880), (325, 980)]
    a.tube(path, 124, D['b'], D['d'], D['l'], smoothc=True)
    a.line(path, 40, pal('#d8c890', '#98885a', '#f8f0c8')['b'], smoothc=True)
    for (x, y) in ((330, 190), (330, 300), (320, 430), (320, 580), (330, 700), (300, 820)):
        a.line([(x - 70, y), (x + 70, y + 14)], 8, GOLD['b'])
    # seven great hoods fanned at the front, the middle one largest
    for k, dx in enumerate((-250, -170, -90, 0, 90, 170, 250)):
        sc = 1.0 - abs(dx) / 700
        hx, hy = 325 + dx * 0.9, 1010 + abs(dx) * 0.28
        a.blob(ell(hx, hy, 74 * sc * 1.1, 92 * sc * 1.1, 14), D['b'], D['d'], D['l'])
        a.blob(ell(hx, hy + 6 * sc, 46 * sc, 64 * sc, 12), pal('#c8b078', '#84703c', '#ecdca8')['b'], '#84703c', None, ink=2)
        a.dot(hx - 14 * sc, hy - 20 * sc, 9 * sc, GOLD['b'], ink=2); a.dot(hx + 14 * sc, hy - 20 * sc, 9 * sc, GOLD['b'], ink=2)   # the spectacle marks
        a.blob(ell(hx, hy + 96 * sc, 26 * sc, 30 * sc, 10), D['b'], D['d'], D['l'])
        a.dot(hx - 8 * sc, hy + 98 * sc, 4, '#ff4020'); a.dot(hx + 8 * sc, hy + 98 * sc, 4, '#ff4020')
        a.line([(hx, hy + 124 * sc), (hx - 5, hy + 150 * sc)], 3, REDF['b'])
    a.dot(325, 1000, 18, CRIM['b'], ink=3)
    return a


add_big('tow-ind-shesha', shesha, (50, 100), 1.3)


def naga(weapon):
    def draw():
        a = Big(650, 650)
        a.shadow(325, 340, 260, 280)
        path = [(520, 100), (170, 150), (500, 260), (200, 380), (400, 440)]
        D = pal('#3e8a4a', '#1a4a24', '#7cc088')
        a.tube(path, 90, D['b'], D['d'], D['l'], smoothc=True)
        a.line(path, 30, pal('#e0d8a0', '#a09860', '#f8f0c8')['b'], smoothc=True)
        for (x, y) in ((340, 150), (350, 250), (280, 330)):
            a.line([(x - 40, y), (x + 40, y + 8)], 6, GOLD['b'])
        a.blob(ell(325, 400, 170, 130, 16), D['b'], D['d'], D['l'])   # the cobra hood behind the head
        a.blob(ell(325, 400, 110, 90, 14), pal('#c8d890', '#889850', '#ecf4c0')['b'], '#889850', None, ink=2)
        for s in (-1, 1):
            a.dot(325 + s * 60, 450, 8, GOLD['b'], ink=2)
        B = N(1, armour='light', ihat='crown', look=(EMER, GOLD), hatc=EMER, skin=pal('#b89a5a', '#6a5028', '#e0c088'), beard=False)
        rider_big(a, B, weapon, 325, 380, 1.0)
        return a
    return draw


add_big('tow-ind-nagas', naga('paired'), (50, 50), 1.3, [naga('paired'), naga('paired')])
add_big('tow-ind-nagas-ranged', naga('longbow'), (50, 50), 1.3)
add_big('tow-ind-nagas-champion', naga('paired'), (50, 50), 1.3)


# ---------------------------------------------------------------- AVATARS: the three gods (50 x 50 mm, 650 x 650)
def disc(a, x, y, r):
    pts = []
    for i in range(16):
        t = 2 * math.pi * i / 16
        pts.append((x + math.cos(t) * r * (1.0 if i % 2 else 0.8), y + math.sin(t) * r * (1.0 if i % 2 else 0.8), i % 2))
    a.blob(pts, GOLD['b'], GOLD['d'], GOLD['l'], sharp=True, ink=3)
    a.dot(x, y, r * 0.3, SAFF['b'], ink=2)


def lotus(a, x, y, r):
    for k in range(8):
        t = math.radians(k * 45)
        a.blob(ell(x + math.cos(t) * r * 0.5, y + math.sin(t) * r * 0.5, r * 0.4, r * 0.22, 8, math.degrees(t)), PINKI['b'], PINKI['d'], PINKI['l'], ink=2)
    a.dot(x, y, r * 0.25, YELLOW['b'], ink=2)


def conch(a, x, y, r):
    a.blob(ell(x, y, r, r * 0.7, 12, 30), CREAM['b'], CREAM['d'], CREAM['l'])
    a.line([(x - r * 0.6, y), (x + r * 0.3, y - r * 0.2)], 4, CREAM['d'], smoothc=True)


def mace(a, x, y, r):
    a.tube([(x, y - r), (x, y + r)], 14, WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob(ell(x, y + r, r * 0.55, r * 0.6, 10), GOLD['b'], GOLD['d'], GOLD['l'])


def tridentit(a, x, y, r):
    a.tube([(x, y - r * 1.2), (x, y + r * 1.2)], 12, WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob([(x - r * 0.6, y + r * 1.3), (x - r * 0.6, y + r * 0.8), (x, y + r * 1.0), (x + r * 0.6, y + r * 0.8), (x + r * 0.6, y + r * 1.3), (x, y + r * 1.7, 1)], GOLD['b'], GOLD['d'], GOLD['l'], sharp=True, ink=3)


def drum(a, x, y, r):
    a.blob(ell(x, y, r * 0.8, r * 0.5, 12), WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob(ell(x, y, r * 0.6, r * 0.32, 12), CREAM['b'], CREAM['d'], CREAM['l'], ink=2)


def serpent(a, x, y, r):
    a.tube([(x - r, y), (x - r * 0.3, y - r * 0.5), (x + r * 0.3, y + r * 0.5), (x + r, y)], 16, EMER['b'], EMER['d'], EMER['l'], smoothc=True)
    a.blob(ell(x + r, y, 15, 12, 8), EMER['b'], EMER['d'], EMER['l'], ink=3)


def avatar(skin, cloth, items, headstyle):
    def draw():
        a = Big(650, 650)
        cx = 325
        a.shadow(cx, 330, 280, 280)
        # the halo: a ring of fire / gold petals
        pts = []
        for i in range(32):
            t = 2 * math.pi * i / 32
            r = 296 if i % 2 else 252
            pts.append((cx + math.cos(t) * r, 325 + math.sin(t) * r, i % 2))
        a.blob(pts, SAFF['b'], SAFF['d'], SAFF['l'], sharp=True, ink=3)
        a.blob(ell(cx, 325, 236, 236, 24), cloth['d'], '#0a0a0a', cloth['b'], ink=3)
        # four arms
        for s in (-1, 1):
            a.tube([(cx + s * 90, 300), (cx + s * 190, 210), (cx + s * 230, 130)], 46, skin['b'], skin['d'], skin['l'], smoothc=True)
            a.tube([(cx + s * 90, 340), (cx + s * 180, 410), (cx + s * 190, 480)], 46, skin['b'], skin['d'], skin['l'], smoothc=True)
        a.blob(ell(cx, 340, 150, 96, 16), skin['b'], skin['d'], skin['l'])           # chest
        a.blob([(cx - 140, 380), (cx + 140, 380), (cx + 120, 440), (cx, 460), (cx - 120, 440)], cloth['b'], cloth['d'], cloth['l'])   # the dhoti
        a.line([(cx - 130, 380), (cx + 130, 380)], 10, GOLD['b'])
        for s in (-1, 1):
            a.blob(ell(cx + s * 130, 300, 40, 36, 12), GOLD['b'], GOLD['d'], GOLD['l'])
        for (it, (x, y)) in zip(items, ((cx - 232, 120), (cx + 232, 120), (cx - 192, 490), (cx + 192, 490))):
            it(a, x, y, 38)
        # head
        if headstyle == 'four':   # four faces, one to each side of a gold crown
            for (dx, dy) in ((0, 70), (0, -70), (-70, 0), (70, 0)):
                a.blob(ell(cx + dx, 250 + dy, 50, 50, 12), skin['b'], skin['d'], skin['l'])
                a.blob([(cx + dx - 30, 250 + dy + 24), (cx + dx, 250 + dy + 70, 1), (cx + dx + 30, 250 + dy + 24)], WHT['b'], WHT['d'], WHT['l'], ink=3) if dy >= 0 else None
            a.blob(ell(cx, 250, 44, 44, 12), GOLD['b'], GOLD['d'], GOLD['l'])
        else:
            a.blob(ell(cx, 260, 70, 66, 14), skin['b'], skin['d'], skin['l'])
            for s in (-1, 1):
                a.dot(cx + s * 24, 280, 6, '#ffffff', ink=2); a.dot(cx + s * 24, 282, 3, INK)
            if headstyle == 'crown':   # Vishyana: a tall gold crown
                a.blob([(cx - 60, 250), (cx - 50, 140), (cx - 20, 200), (cx, 100, 1), (cx + 20, 200), (cx + 50, 140), (cx + 60, 250)], GOLD['b'], GOLD['d'], GOLD['l'], ink=3)
                a.dot(cx, 220, 11, CRIM['b'], ink=3)
            else:   # Shidra: matted bun, crescent moon, a third eye
                a.blob(ell(cx, 200, 56, 62, 12), BLACKC['b'], BLACKC['d'], BLACKC['l'])
                a.blob([(cx - 30, 170), (cx - 10, 140), (cx + 20, 150), (cx + 6, 156), (cx - 12, 160)], WHT['b'], WHT['d'], None, ink=2)
                a.dot(cx, 240, 9, '#ff4020', ink=2)
                a.tube([(cx - 100, 340), (cx, 372), (cx + 100, 340)], 18, EMER['b'], EMER['d'], EMER['l'], smoothc=True)   # the cobra garland
        return a
    return draw


BRAH = pal('#d8a050', '#8a5a1a', '#f6d08a')
VISH_ = pal('#4a76c0', '#223e7a', '#8aaee8')
SHID = pal('#8a98b8', '#4a5678', '#c0cce8')
add_big('tow-ind-avatar-of-brahambhu', avatar(BRAH, SAFF, [lotus, drum, conch, mace], 'four'), (50, 50), 1.3)
add_big('tow-ind-avatar-of-vishyana', avatar(VISH_, pal('#e8c040', '#8a6a10', '#fff0a0'), [disc, conch, mace, lotus], 'crown'), (50, 50), 1.3)
add_big('tow-ind-avatar-of-shidra', avatar(SHID, pal('#a84a2a', '#5a2010', '#d8845a'), [tridentit, drum, serpent, lotus], 'shiva'), (50, 50), 1.3)

# ---------------------------------------------------------------- CHARIOTS and MACHINES (50 x 100 mm = 650 x 1300; 50 x 75 = 650 x 975)
def royal_chariot(i=0, vimana=False, chars=None):
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 250, 560)
        if vimana:
            for s in (-1, 1):   # peacock-feather wings
                for k in range(9):
                    t = math.radians(-60 + k * 15)
                    tip = (cx + s * (170 + 170 * math.cos(t)), 330 + 330 * math.sin(t))
                    c = [TURQ, EMER, INDI][k % 3]
                    a.tube([(cx + s * 90, 420), (cx + s * 180, 400), tip], 44, c['b'], c['d'], c['l'], smoothc=True)
                    a.dot(tip[0], tip[1], 14, GOLD['b'], ink=3)
            a.blob([(cx - 120, 170), (cx + 120, 170), (cx + 140, 600), (cx + 60, 900), (cx, 1000, 1), (cx - 60, 900), (cx - 140, 600)], GOLD['b'], GOLD['d'], GOLD['l'])
            a.blob([(cx - 96, 200), (cx + 96, 200), (cx + 110, 590), (cx + 44, 860), (cx, 930, 1), (cx - 44, 860), (cx - 110, 590)], TURQ['b'], TURQ['d'], TURQ['l'], ink=3)
            for y in range(240, 800, 60):
                a.line([(cx - 80, y), (cx + 80, y)], 4, GOLD['b'])
            lotus(a, cx, 1000, 70)
            a.tube([(cx - 150, 760), (cx + 150, 760)], 16, WOOD['b'], WOOD['d'], WOOD['l'])   # the giant bow
            a.line([(cx - 150, 760), (cx, 880), (cx + 150, 760)], 4, '#e8e2d0')
            for j, (x, y) in enumerate(((cx - 40, 330), (cx + 40, 330), (cx, 560))):
                rider_big(a, crew_man(i + j, 'longbow'), 'longbow' if j < 2 else 'spear', x, y, 0.62)
        else:
            for s in (-1, 1):   # wheels at each side with scythe-less hubs
                a.blob([(cx + s * 170, 200), (cx + s * 220, 200), (cx + s * 224, 560), (cx + s * 170, 560)], IRON['b'], IRON['d'], IRON['l'])
                a.blob(ell(cx + s * 196, 380, 30, 30), GOLD['b'], GOLD['d'], GOLD['l'])
            a.tube([(cx, 520), (cx, 1000)], 20, WOOD['b'], WOOD['d'], WOOD['l'])
            a.blob([(cx - 170, 150), (cx + 170, 150), (cx + 176, 560), (cx + 90, 620), (cx - 90, 620), (cx - 176, 560)], GOLD['b'], GOLD['d'], GOLD['l'])
            c = JEWEL[i % 6]
            a.blob([(cx - 148, 176), (cx + 148, 176), (cx + 152, 540), (cx + 76, 590), (cx - 76, 590), (cx - 152, 540)], c['b'], c['d'], c['l'], ink=3)
            for j, (x, y) in enumerate(((cx - 70, 320), (cx + 70, 300))):
                rider_big(a, crew_man(i + j, 'sword'), ('spear', 'longbow')[j], x, y, 0.62)
            for x in (cx - 82, cx + 82):
                h = fresh(400, 800, a)
                horse(h, COATS[(i + (x > cx)) % 5], MANE, cloth=JEWEL[(i + 2) % 6], barding=None, chanfron=GOLD, tail=False)
                embed(a, h, x, 690, 200, 240, 0.8)
        return a
    return draw


add_big('tow-ind-royal-chariot', royal_chariot(0), (50, 100), 1.3, [royal_chariot(i) for i in (1, 2, 3)])
add_big('tow-ind-vimana-chariot', royal_chariot(1, True), (50, 100), 1.3)


def temple():
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 250, 560)
    for y in (330, 720):
        for s in (-1, 1):
            M.spoked_wheel(a, cx + s * 250, y, 96, 34, WOOD, IRON)
    a.tube([(cx - 250, 330), (cx + 250, 330)], 16, IRON['b'], IRON['d'], IRON['l'])
    a.tube([(cx - 250, 720), (cx + 250, 720)], 16, IRON['b'], IRON['d'], IRON['l'])
    for s in (-1, 1):   # the hauling ropes
        a.line([(cx + s * 60, 900), (cx + s * 120, 1100), (cx + s * 200, 1240)], 12, '#c8b080', smoothc=True)
    a.blob([(cx - 200, 140), (cx + 200, 140), (cx + 200, 900), (cx - 200, 900)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=4)
    for k, (hw, hh, c) in enumerate(((190, 380, CRIM), (150, 310, GOLD), (110, 230, CRIM), (70, 150, GOLD))):
        a.blob([(cx - hw, 520 - hh), (cx + hw, 520 - hh), (cx + hw, 520 + hh), (cx - hw, 520 + hh)], c['b'], c['d'], c['l'], sharp=True, ink=4)
        for (x0, y0) in ((cx - hw, 520 - hh), (cx + hw, 520 - hh), (cx + hw, 520 + hh), (cx - hw, 520 + hh)):
            a.line([(x0, y0), (cx, 520)], 6, c['d'])
    a.blob(ell(cx, 520, 34, 34, 14), GOLD['b'], GOLD['d'], GOLD['l'], ink=4)
    a.blob([(cx - 12, 520), (cx, 470, 1), (cx + 12, 520)], WHT['b'], WHT['d'], None, sharp=True, ink=3)
    for (x, y) in ((cx - 200, 140), (cx + 200, 140), (cx + 200, 900), (cx - 200, 900)):
        a.dot(x, y, 16, BRASS['b'], ink=3)
        a.blob([(x - 8, y), (x, y - 56, 1), (x + 8, y)], SAFF['b'], SAFF['d'], None, sharp=True, ink=3)
    return a


add_big('tow-ind-temple-chariot', temple, (50, 100), 1.3)
add_big('tow-ind-great-cannon', M.cannon(metal=BRONZ, wood=LAQ, tyre=IRON, band=GOLD), (50, 75), 1.3)
add_big('tow-ind-war-rocket', M.rocket(metal=IRON, body=SAFF, fin=CRIM, wood=LAQ), (50, 75), 1.3)

import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('ind', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
