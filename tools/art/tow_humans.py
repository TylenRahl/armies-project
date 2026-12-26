# THE HUMAN (and elf) TOKEN FIGURE, shared by the Empire, Knightland, the Renegade Crowns and — slimmer, with tall
# helms — the elves (previews only).
# Same frame as the Chaos and Orc figures: 400 x 400, the figure FACES DOWN, image-left is its right hand.
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, local, limb, fist, arm, legs, torso, haft, axe_head, cleaver, sword,
                           spear, club, round_shield, shape_shield, banner_pole, chain, INK, IW,
                           GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_svg4 import RH, LH, front_arms, halberd_front, bow_front, skull, belt, great_axe_front

SKIN = pal('#e0ae88', '#a0704e', '#f8d4b4')
WHITE = pal('#e8e4da', '#a8a29a', '#ffffff')
BLACKC = pal('#34343a', '#16161a', '#626270')
BLUE = pal('#3a5ea8', '#1c3264', '#7a9ee0')
YELLOW = pal('#e0b232', '#987214', '#ffe080')
GREENC = pal('#3e7a3e', '#1e4a1e', '#76b276')
PURPLE = pal('#6a3a8a', '#3a1a52', '#a274c4')
STEEL = pal('#b4bcc4', '#6a727a', '#eef2f6')
HAIR = {'brown': pal('#6a4a2a', '#3a2412', '#9a7452'), 'blond': pal('#d8b25a', '#8e6d26', '#f4dc94'),
        'black': pal('#2a2622', '#100e0c', '#4a4440'), 'grey': pal('#a8a49c', '#68645c', '#d8d4cc'),
        'red': pal('#b0532c', '#6a2a12', '#e08a5a')}


class Human:
    """main/second: the doublet's two colours (slashed sleeves, quartered hose); plate: a breastplate or None;
    hat: morion | kettle | cap | sallet | none | hood | mitre | wizard; hair, beard."""
    nolegs = False

    def __init__(self, main=RED, second=WHITE, plate=None, hat='morion', hair='brown', beard=False, plume=None, skin=SKIN,
                 slim=1.0, cloak=None, robe=False):
        self.main, self.second, self.plate, self.hat, self.hairp, self.beard = main, second, plate, hat, HAIR[hair], beard
        self.plume, self.skin, self.slim, self.cloak, self.robe = plume, skin, slim, cloak, robe
        self.up, self.fore, self.hand = main, second, skin
        self.gaunt = plate if plate else None
        self.aw, self.fr = (36 * slim, 28 * slim, 22 * slim), 16
        self.shield_face, self.shield_rim = main, (STEEL if plate else WOOD)

    def back(self, a):
        if self.cloak:
            T.cloak(a, [(130, 178), (200, 150), (270, 178), (284, 262, 1), (240, 244), (200, 272, 1), (160, 244), (116, 262, 1)], self.cloak)

    def body(self, a):
        w = 70 * self.slim
        if not self.nolegs and not self.robe:
            # quartered hose: one leg each colour
            legs(a, (178, 270), (222, 270), self.main, BLACKC, hipL=(184, 236), hipR=(216, 236), w=24 * self.slim)
            limb(a, (216, 236), (222, 270), 24 * self.slim, 22 * self.slim, self.second)
        if self.robe:
            a.blob([(200 - w, 200), (200 + w, 200), (200 + w * 1.15, 280), (200, 300), (200 - w * 1.15, 280)], self.main['b'], self.main['d'], self.main['l'])
        torso(a, 200, 208, w, 54, self.main)
        # slashes on the doublet in the second colour
        for x in (200 - w * 0.55, 200 - w * 0.2, 200 + w * 0.2, 200 + w * 0.55):
            a.line([(x, 214), (x, 246)], 7 * self.slim, self.second['b'])
        if self.plate:
            a.blob([(200 - w * 0.62, 196), (200 + w * 0.62, 196), (200 + w * 0.54, 252), (200, 262, 1), (200 - w * 0.54, 252)], self.plate['b'], self.plate['d'], self.plate['l'])
        belt(a, 252, w * 0.9, LEATH, BRASS)

    def shoulders(self, a):
        for s in (-1, 1):   # puffed, slashed shoulders
            x = 200 + s * 66 * self.slim
            a.blob(ell(x, 188, 28 * self.slim, 24, 12), self.main['b'], self.main['d'], self.main['l'])
            for dx in (-8, 0, 8):
                a.line([(x + dx * self.slim, 174), (x + dx * self.slim, 202)], 5, self.second['b'])
            if self.plate:
                a.blob(ell(x + s * 4, 184, 26 * self.slim, 20, 12, s * 15), self.plate['b'], self.plate['d'], self.plate['l'])

    def top(self, a):
        self.shoulders(a)
        head(a, (200, 186), 34 * min(1.0, self.slim + 0.1), self)


def head(a, C, r, B):
    """A human head seen from above, face forward, under its hat."""
    x, y = C
    hp, sk = B.hairp, B.skin
    a.blob(ell(x, y + r * 0.42, r * 0.68, r * 0.5, 12), sk['b'], sk['d'], sk['l'])
    if B.beard:
        a.blob([(x - r * 0.55, y + r * 0.55), (x - r * 0.32, y + r * 1.1), (x, y + r * 1.3, 1), (x + r * 0.32, y + r * 1.1), (x + r * 0.55, y + r * 0.55)],
               hp['b'], hp['d'], hp['l'])
    a.blob(ell(x, y - r * 0.1, r * 0.8, r * 0.76, 14), hp['b'], hp['d'], hp['l'])
    for s in (-1, 1):
        a.dot(x + s * r * 0.28, y + r * 0.48, 3, '#1c1410')
    h = B.hat
    if h == 'morion':   # a crested helmet with a brim swept up front and back
        a.blob([(x, y - r * 1.25, 1), (x + r * 0.95, y - r * 0.2), (x + r * 0.7, y + r * 0.35), (x, y + r * 0.62, 1), (x - r * 0.7, y + r * 0.35), (x - r * 0.95, y - r * 0.2)],
               STEEL['b'], STEEL['d'], STEEL['l'])
        a.blob(ell(x, y - r * 0.2, r * 0.62, r * 0.6, 12), STEEL['b'], STEEL['d'], STEEL['l'], ink=4)
        a.line([(x, y - r * 1.05), (x, y + r * 0.45)], 8, STEEL['d'])
        a.line([(x - 2, y - r * 0.95), (x - 2, y + r * 0.3)], 3, STEEL['l'])
    elif h == 'kettle':   # a round helmet with a wide brim
        a.blob(ell(x, y - r * 0.05, r * 1.15, r * 1.05, 16), STEEL['b'], STEEL['d'], STEEL['l'])
        a.blob(ell(x, y - r * 0.15, r * 0.66, r * 0.62, 14), STEEL['b'], STEEL['d'], STEEL['l'], ink=4)
    elif h == 'cap':      # a slashed floppy cap in the colours, a feather trailing back
        a.blob(ell(x, y - r * 0.15, r * 1.05, r * 0.9, 14, sq=0.1), B.main['b'], B.main['d'], B.main['l'])
        for dx in (-0.4, 0, 0.4):
            a.line([(x + r * dx, y - r * 0.8), (x + r * dx, y + r * 0.4)], 5, B.second['b'])
        pl = B.plume or WHITE
        a.blob([(x + r * 0.3, y - r * 0.4), (x + r * 0.9, y - r * 1.2), (x + r * 0.6, y - r * 1.9, 1), (x + r * 0.2, y - r * 1.1)], pl['b'], pl['d'], pl['l'])
    elif h == 'sallet':   # a knight's closed helm, a plume behind
        a.blob(ell(x, y, r * 0.95, r * 0.95, 16), STEEL['b'], STEEL['d'], STEEL['l'])
        a.blob([(x - r * 0.6, y + r * 0.35), (x, y + r * 0.95, 1), (x + r * 0.6, y + r * 0.35)], STEEL['d'], '#30343a', None, ink=4)
        a.line([(x - r * 0.4, y + r * 0.55), (x + r * 0.4, y + r * 0.55)], 4, '#16161a')
        if B.plume:
            a.blob([(x - 10, y - r * 0.3), (x - r * 0.5, y - r * 1.2), (x, y - r * 2.0, 1), (x + r * 0.5, y - r * 1.2), (x + 10, y - r * 0.3)], B.plume['b'], B.plume['d'], B.plume['l'])
    elif h == 'hood':
        a.blob([(x - r, y + r * 0.3), (x - r * 1.0, y - r * 0.4), (x, y - r * 1.2), (x + r * 1.0, y - r * 0.4), (x + r, y + r * 0.3), (x, y + r * 0.05)], B.main['b'], B.main['d'], B.main['l'])
    elif h == 'wizard':   # a wide-brimmed pointed hat, the point flopping back
        a.blob(ell(x, y - r * 0.05, r * 1.35, r * 1.2, 16), B.main['b'], B.main['d'], B.main['l'])
        a.blob([(x - r * 0.6, y - r * 0.1), (x - r * 0.3, y - r * 1.4), (x + r * 0.3, y - r * 2.1, 1), (x + r * 0.4, y - r * 1.0), (x + r * 0.6, y - r * 0.1)],
               B.main['b'], B.main['d'], B.main['l'])
        a.line([(x - r * 0.62, y + r * 0.0), (x + r * 0.62, y + r * 0.0)], 6, B.second['b'])
    elif h == 'witch':    # the witch hunter's wide flat hat with a buckle
        a.blob(ell(x, y - r * 0.05, r * 1.45, r * 1.3, 18), BLACKC['b'], BLACKC['d'], BLACKC['l'])
        a.blob(ell(x, y - r * 0.1, r * 0.66, r * 0.6, 14), BLACKC['b'], BLACKC['d'], BLACKC['l'], ink=4)
        a.blob([(x - 9, y + r * 0.42), (x + 9, y + r * 0.42), (x + 9, y + r * 0.6), (x - 9, y + r * 0.6)], GOLD['b'], GOLD['d'], None, sharp=True, ink=3)
    elif h == 'tall':     # an elf's tall crested helm, the crest running back, a plume or horsehair
        a.blob([(x - r * 0.7, y + r * 0.45), (x - r * 0.85, y - r * 0.4), (x, y - r * 1.05), (x + r * 0.85, y - r * 0.4), (x + r * 0.7, y + r * 0.45), (x, y + r * 0.7, 1)],
               STEEL['b'], STEEL['d'], STEEL['l'])
        a.blob([(x - r * 0.18, y - r * 0.1), (x, y - r * 1.9, 1), (x + r * 0.18, y - r * 0.1)], GOLD['b'], GOLD['d'], GOLD['l'])
        if B.plume:
            a.tube([(x, y - r * 0.9), (x + r * 0.2, y - r * 1.6), (x - r * 0.1, y - r * 2.3)], 12, B.plume['b'], B.plume['d'], B.plume['l'], smoothc=True)
        for s in (-1, 1):
            a.blob([(x + s * r * 0.6, y + r * 0.1), (x + s * r * 1.15, y - r * 0.45, 1), (x + s * r * 0.75, y - r * 0.2)], STEEL['b'], STEEL['d'], None, ink=4)
    elif h == 'diadem':   # bare elven head, long hair back, a gold circlet
        a.tube([(x, y - r * 0.6), (x + r * 0.1, y - r * 1.3), (x - r * 0.1, y - r * 1.9)], 22, B.hairp['b'], B.hairp['d'], B.hairp['l'], smoothc=True)
        a.line([(x - r * 0.7, y + r * 0.1), (x, y - r * 0.15), (x + r * 0.7, y + r * 0.1)], 5, GOLD['b'])
    elif h == 'mitre':
        a.blob([(x - r * 0.7, y + r * 0.2), (x - r * 0.5, y - r * 0.9), (x, y - r * 1.35, 1), (x + r * 0.5, y - r * 0.9), (x + r * 0.7, y + r * 0.2)], WHITE['b'], WHITE['d'], WHITE['l'])
        a.line([(x, y - r * 1.2), (x, y + r * 0.1)], 6, GOLD['b'])
        a.line([(x - r * 0.4, y - r * 0.5), (x + r * 0.4, y - r * 0.5)], 6, GOLD['b'])
    if getattr(B, 'ears', False):   # pointed elf ears out to the sides
        for s in (-1, 1):
            a.blob([(x + s * r * 0.6, y + r * 0.15), (x + s * r * 1.2, y - r * 0.25, 1), (x + s * r * 0.7, y + r * 0.4)], B.skin['b'], B.skin['d'], None, ink=4)


# ---------------------------------------------------------------- arms and weapons
def limb3(a, B, S_, E, H, gaunt=True):
    arm(a, S_, E, H, B.up, B.fore, B.hand, w=B.aw, gaunt=B.gaunt if gaunt else None)


def right_sword(a, B, L=104):
    H = (100, 284)
    limb3(a, B, (134, 194), (94, 238), H)
    sword(a, H, unit((-0.2, 1)), L, METAL, guard=BRASS)
    fist(a, H, B.fr, B.hand, (0, 1))


def left_free(a, B):
    limb3(a, B, (266, 194), (302, 240), (282, 282))
    fist(a, (282, 282), B.fr, B.hand, (0, 1))


def left_shield(a, B, r=50, heater=False):
    limb3(a, B, (266, 194), (300, 238), (268, 270), gaunt=False)
    if heater:
        shape_shield(a, [(236, 236), (280, 228), (322, 240), (318, 290), (282, 344, 1), (246, 292)], B.shield_face, B.shield_rim)
    else:
        round_shield(a, (280, 276), r, -20, B.shield_face, B.shield_rim, B.shield_rim, squash=0.62)


def back_shield(a, B, r=54):
    round_shield(a, (206, 118), r, 8, B.shield_face, B.shield_rim, B.shield_rim, squash=0.58, thick=7)


def right_spear(a, B):
    limb3(a, B, (134, 194), (96, 214), (86, 172))
    spear(a, (92, 96), (76, 372), 10, METAL, WOOD, 42)
    fist(a, (86, 172), B.fr, B.hand, (0, -1))


def both_front(a, B, w):
    front_arms(a, B.up, fore=B.fore, gaunt=B.gaunt, hand=B.hand, w=B.aw, sh=((134, 194), (266, 194)))
    fist(a, RH, B.fr, B.hand, (0, 1)); w(); fist(a, LH, B.fr, B.hand, (0, 1))


def greatsword_front(a):
    """Held low across the front. The whole sword stays inside the 400 px canvas: the old 190 px blade ran off
    the right edge and lost its point, so the swords looked half finished."""
    u = unit(V(RH, LH))
    A = add(RH, u, -26); B = add(LH, u, 10)
    a.tube([A, B], 13, LEATH['b'], LEATH['d'])
    a.blob(ell(*add(A, u, -4), 10, 10), BRASS['b'], BRASS['d'], BRASS['l'], ink=4)   # the pommel
    H = add(LH, u, 6)
    L = (386 - H[0]) / u[0]   # the point lands at x = 386
    sword(a, H, u, L, METAL, guard=BRASS, w=14)


def gun(a, B, kind='handgun'):
    """A long gun (handgun, long rifle) or crossbow held at the ready, pointing FORWARD."""
    stock, muzzle = (176, 236), (160, 392)
    limb3(a, B, (134, 194), (130, 246), (174, 262))
    limb3(a, B, (266, 194), (246, 262), (166, 322))
    if kind == 'crossbow':
        a.tube([stock, (162, 360)], 16, WOOD['b'], WOOD['d'], WOOD['l'])
        a.tube([(98, 338), (162, 362), (226, 338)], 9, WOOD['d'], '#2a1a0a', WOOD['b'], smoothc=True)
        a.line([(98, 338), (170, 300), (226, 338)], 2.5, '#e8e2d0')
        a.tube([(166, 300), (160, 384)], 5, WOOD['l'], WOOD['d'])
        a.blob([(156, 380), (160, 398, 1), (164, 380)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
    else:
        a.tube([stock, (168, 300)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
        a.tube([(168, 296), muzzle], 9, IRON['b'], IRON['d'], IRON['l'])
        a.blob(ell(*muzzle, 7, 5), '#0b0b0b', '#000', None, ink=3)
    fist(a, (174, 262), B.fr, B.hand, (0, 1)); fist(a, (166, 322), B.fr, B.hand, (0, 1))


def pistols(a, B, both=True):
    for S_, E, H, d in (((134, 194), (100, 232), (110, 280), (-0.15, 1)), ((266, 194), (300, 232), (290, 280), (0.15, 1))):
        limb3(a, B, S_, E, H)
        u = unit(d)
        a.tube([add(H, u, -6), add(H, u, 44)], 8, IRON['b'], IRON['d'], IRON['l'])
        a.blob(ell(*add(H, u, -10), 9, 7), WOOD['b'], WOOD['d'], None, ink=3)
        fist(a, H, B.fr, B.hand, (0, 1))
        if not both:
            break


def warhammer(a, B, H=(98, 286), size=1.0, u=(-0.15, 1)):
    limb3(a, B, (134, 194), (92, 238), H)
    uu = unit(u)
    haft(a, add(H, uu, -24), add(H, uu, 80 * size), 11, WOOD)
    f = local(add(H, uu, 80 * size), uu, 1)
    a.blob([(*f(-16, -30 * size), 1), (*f(16, -30 * size), 1), (*f(16, 30 * size), 1), (*f(-16, 30 * size), 1)], GOLD['b'], GOLD['d'], GOLD['l'], sharp=True)
    fist(a, H, B.fr, B.hand, (0, 1))


def horn(a, B):
    limb3(a, B, (266, 194), (304, 236), (296, 276))
    a.tube([(290, 262), (306, 290), (318, 322), (320, 346)], 12, BRASS['b'], BRASS['d'], BRASS['l'], smoothc=True)
    a.blob(ell(320, 354, 16, 11, 12), BRASS['b'], BRASS['d'], BRASS['l'])
    a.blob(ell(320, 356, 9, 5, 10), '#1a1208', '#000', None, ink=3)
    fist(a, (296, 276), B.fr, B.hand, (0, 1))


def drum(a, B):
    limb3(a, B, (134, 194), (114, 246), (154, 284))
    limb3(a, B, (266, 194), (286, 246), (246, 284))
    a.blob(ell(200, 300, 56, 36, 16), B.main['b'], B.main['d'], B.main['l'])
    a.blob(ell(198, 294, 44, 26, 16), WHITE['b'], WHITE['d'], WHITE['l'], ink=4)
    for H, d in (((154, 284), (0.5, 0.4)), ((246, 284), (-0.5, 0.4))):
        a.tube([H, add(H, unit(d), 36)], 6, WOOD['b'], WOOD['d'])
        fist(a, H, B.fr, B.hand, (0, 1))


def flag(a, cloth, second=None, pole_from=(224, 176), pole_to=(256, 40)):
    pts = banner_pole(a, pole_from, pole_to, cloth)
    if second:   # a plain cross in the second colour (a banner, not a shield: the no-heraldry rule is for shields only)
        xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        a.line([(cx, min(ys) + 6), (cx, max(ys) - 6)], 9, second['b'])
        a.line([(min(xs) + 6, cy), (max(xs) - 6, cy)], 9, second['b'])
