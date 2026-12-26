# THE EARLIER EDITION, LIZARDMEN REDRAWN. Same house style as tow_sprites.py (top-down,
# facing UP, 1px dark outline, three tones per material), but true reptiles: a long snout pointing to the
# top of the picture with teeth and nostrils, bulging eyes at the sides of the skull, a crest of spines
# down the back, clawed feet and a thick tail trailing off the bottom. Gold, jade and turquoise Jungland
# trim, obsidian blades, sun glyphs on the shields.
# Preview: python3 tools/art/tow_redraw.py sheet lz
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_sprites as T
from tow_sprites import (R, O, L, P, PX, U, C, M, FLAT, draw, on_base, hand, shifted, moved,
                         GOLD, BRASS, WOOD, DARK_WOOD, LEATHER, IVORY, HIDE, OUTLINE, CLOTH_RED, STEEL,
                         GUNMETAL, FEATHER_WHITE, CLOTH_BLUE)
from PIL import Image

# ---- palette ---------------------------------------------------------------------------------------
SAUR = [(0x5c, 0xc4, 0xa8), (0x2e, 0x8c, 0x82), (0x16, 0x56, 0x5c)]          # Lizard scales, blue-green
SAUR_B = [(0x40, 0x84, 0xc0), (0x26, 0x56, 0x90), (0x14, 0x34, 0x5e)]        # dark blue back stripes
GECKO = [(0x6c, 0xe4, 0xf0), (0x2c, 0xa8, 0xd0), (0x16, 0x6a, 0x98)]         # Gecko bright cyan-blue
GECKO_B = [(0xff, 0xb4, 0x38), (0xe8, 0x74, 0x1c), (0x9c, 0x40, 0x0c)]       # orange crest and stripes
GECKO_Y = [(0xff, 0xf0, 0x6c), (0xf0, 0xc8, 0x28), (0xa8, 0x82, 0x10)]       # yellow
OBS = [(0x6a, 0x6e, 0x8c), (0x2c, 0x2c, 0x3e), (0x12, 0x12, 0x1c)]           # obsidian
JADE = [(0x7a, 0xec, 0xa6), (0x2e, 0xb0, 0x70), (0x14, 0x6c, 0x44)]
TURQ = [(0x6c, 0xf0, 0xe4), (0x24, 0xb4, 0xc0), (0x12, 0x74, 0x88)]
RED_F = [(0xff, 0x6a, 0x4c), (0xd0, 0x30, 0x2a), (0x84, 0x14, 0x18)]         # red feathers
BLUE_F = [(0x62, 0xa8, 0xff), (0x30, 0x5e, 0xd0), (0x1a, 0x2c, 0x84)]        # blue feathers
BELLY = [(0xf2, 0xe8, 0xa8), (0xcc, 0xbc, 0x78), (0x8c, 0x7e, 0x4c)]
COLD = [(0xc0, 0xb4, 0x7c), (0x8e, 0x84, 0x52), (0x58, 0x52, 0x30)]          # cold one hide, sickly olive
COLD_B = [(0x84, 0x5c, 0x88), (0x5c, 0x3c, 0x66), (0x38, 0x22, 0x44)]        # purple back stripes
KROX = [(0x9c, 0xb0, 0xcc), (0x66, 0x7e, 0xa4), (0x3e, 0x50, 0x74)]
TOAD = [(0x78, 0xd8, 0x8c), (0x3e, 0xa4, 0x5c), (0x1e, 0x66, 0x38)]
STEG = [(0x8a, 0xb4, 0x7c), (0x58, 0x84, 0x58), (0x34, 0x54, 0x38)]
STEG_B = [(0xc8, 0x8c, 0x4c), (0x96, 0x5c, 0x2e), (0x5e, 0x36, 0x1a)]
TERA = [(0xf0, 0x8c, 0x4c), (0xc4, 0x56, 0x26), (0x7e, 0x2e, 0x14)]
TERA_W = [(0xe8, 0xb8, 0x64), (0xb8, 0x80, 0x3c), (0x7a, 0x52, 0x24)]
SALA = [(0xe8, 0x84, 0x40), (0xb4, 0x4e, 0x22), (0x70, 0x2a, 0x12)]
FIRE = [(0xff, 0xf0, 0x78), (0xff, 0xa0, 0x28), (0xd0, 0x48, 0x14)]
EYE_Y = FLAT((0xff, 0xe8, 0x30))
TOOTH = FLAT((0xff, 0xff, 0xe8))
SUN = FLAT(GOLD[0])


def sfx(parts, s):
    return [(n + s if '.' not in n else n.split('.')[0] + s + '.' + n.split('.', 1)[1], m, sh) for n, m, sh in parts]


def mir(parts, w, s='M'):
    """The same parts flipped left to right on a canvas w wide, names tagged so both copies coexist."""
    return [(n + s if '.' not in n else n.split('.')[0] + s + '.' + n.split('.', 1)[1], m, T.mirrored_x(sh, w))
            for n, m, sh in parts]


# ---- the reptile head, from above ------------------------------------------------------------------------
def head(cx=25, top=2, skin=SAUR, n=14, long=1.0, stripe=GECKO_B, eyes=True, warts=True, name='hd'):
    """A reptile's head seen from above: nostrils and teeth at the tip, a long snout widening to a
    broad skull, bulging eyes on the sides, a ridge down the middle. n = snout length."""
    a, b = top, top + n               # a: tip, b: end of the skull
    tip = 2
    p = [(name + 'skull', skin, O(cx - 6, b - 8, cx + 6, b + 3)),
         (name, skin, P((cx - tip, a + 1), (cx - tip + 1, a), (cx + tip - 1, a), (cx + tip, a + 1),
                        (cx + 3, a + n * 0.45), (cx + 5, a + n * 0.8), (cx + 6, b), (cx - 6, b),
                        (cx - 5, a + n * 0.8), (cx - 3, a + n * 0.45))),
         (name + '.nose', FLAT(skin[2]), PX((cx - 1, a + 1), (cx, a + 1))),
         (name + '.ridge', FLAT(skin[2]), L(cx, a + 4, cx, b - 2)),
         (name + '.lt', FLAT(skin[0]), U(L(cx - 2, a + 4, cx - 3, a + n * 0.5), L(cx - 3, b - 5, cx - 4, b - 2)))]
    # teeth along the edges of the snout
    t = []
    for k in range(3):
        yy = int(a + 3 + k * n * 0.22)
        w = 3 + int(k * 1.0)
        t += [(cx - w + (1 if k == 0 else 0), yy), (cx + w - (1 if k == 0 else 0), yy)]
    p.append((name + '.tooth', TOOTH, PX(*t)))
    if eyes:
        ey = b - 5
        p += [(name + 'eyeL', skin, O(cx - 9, ey - 2, cx - 4, ey + 3)), (name + 'eyeR', skin, O(cx + 4, ey - 2, cx + 9, ey + 3)),
              (name + 'eyeL.eye', EYE_Y, PX((cx - 8, ey), (cx - 7, ey))),
              (name + 'eyeR.eye', EYE_Y, PX((cx + 8, ey), (cx + 7, ey))),
              (name + 'brow', FLAT(skin[2]), U(L(cx - 9, ey - 2, cx - 5, ey - 2), L(cx + 9, ey - 2, cx + 5, ey - 2)))]
    if stripe is not None:
        p.append((name + '.paint', FLAT(stripe[1]), U(L(cx - 5, b - 2, cx - 2, b - 4), L(cx + 5, b - 2, cx + 2, b - 4))))
    return p


def spines(cx, y0, y1, step=3, colour=GECKO_B, half=1):
    return [('spines', colour, U(*[P((cx - half, y), (cx + half, y), (cx, y + 3)) for y in range(y0, y1, step)]))]


def sun_glyph(cx, cy, r=3, colour=SUN):
    """A little sun: a ring and four rays, painted."""
    return [('sun.mark', colour, U(O(cx - r + 1, cy - r + 1, cx + r - 1, cy + r - 1), PX((cx, cy - r - 1), (cx, cy + r + 1), (cx - r - 1, cy), (cx + r + 1, cy)))),
            ('sun.core', FLAT(OUTLINE), PX((cx, cy)))]


def round_shield(cx, cy, r=8, face=TURQ, rim=GOLD, name='shield'):
    e = O(cx - r + 2, cy - r + 2, cx + r - 2, cy + r - 2)
    return [(name, rim, O(cx - r, cy - r, cx + r, cy + r)),
            (name + 'face', face, e)] + \
        [(n.replace('sun', name + 'sun'), m, s) for n, m, s in sun_glyph(cx, cy, max(2, r // 3))] + \
        [(name + 'rim.rivet', FLAT(rim[2]), PX((cx, cy - r + 1), (cx, cy + r - 1), (cx - r + 1, cy), (cx + r - 1, cy)))]


# ---- a Lizard / Temple Guard body, 50x50, head at top --------------------------------------------------
def lizard_body(skin=SAUR, back=SAUR_B, tail=True, feet=True, armour=None):
    p = []
    if tail:
        p += [('tail', skin, P((18, 33), (32, 33), (31, 40), (28, 46), (25, 49), (22, 46), (19, 40))),
              ('tail.mark', FLAT(back[1]), U(L(21, 38, 29, 38), L(22, 42, 28, 42), L(23, 46, 27, 46))),
              ('tail.lt', FLAT(skin[0]), PX((21, 36), (22, 40), (23, 44)))]
    if feet:
        p += [('footL', skin, P((10, 37), (17, 35), (18, 42), (14, 46), (9, 44))),
              ('footR', skin, P((40, 37), (33, 35), (32, 42), (36, 46), (41, 44))),
              ('claws', IVORY, PX(*[(x, y) for x, y in ((9, 45), (12, 47), (15, 47), (41, 45), (38, 47), (35, 47))]))]
    p += [('torso', skin, P((19, 18), (31, 18), (36, 24), (36, 33), (32, 41), (18, 41), (14, 33), (14, 24))),
          ('flank.mark', FLAT(skin[2]), U(L(15, 28, 18, 29), L(35, 28, 32, 29), L(16, 34, 19, 35), L(34, 34, 31, 35))),
          ('back', back, P((21, 21), (29, 21), (31, 31), (28, 39), (22, 39), (19, 31))),
          ('back.mark', FLAT(back[2]), U(L(21, 29, 23, 30), L(27, 29, 29, 30), L(22, 34, 24, 35), L(26, 34, 28, 35))),
          ('back.lt', FLAT(back[0]), PX((22, 23), (23, 24), (27, 24), (21, 28)))]
    p += spines(25, 25, 40, 3, GECKO_B)
    return p


def lizard_arms(skin=SAUR):
    return [('padL', GOLD, O(10, 20, 19, 28)), ('padR', GOLD, O(31, 20, 40, 28)),
            ('pad.jade', FLAT(JADE[1]), PX((14, 24), (15, 24), (35, 24), (36, 24)))]


def gecko_ish():
    pass


def lizard_head(skin=SAUR, gear=None, top=1):
    p = head(25, top, skin, n=17, stripe=GECKO_B)
    p += [('neckfrill', GECKO_B, P((19, top + 18), (31, top + 18), (33, top + 26), (25, top + 28), (17, top + 26)))] if False else []
    return p


def tg_helm(plume=RED_F, long=False):
    """A Temple Guard's gold mask-helm from above: gold cap over the skull with a jade stone, a gold
    nose-guard along the snout, a crest of feathers running back over the shoulders."""
    p = [('plume', plume, P((22, 14), (28, 14), (31, 24), (29, 36 if long else 30), (25, 40 if long else 32), (21, 36 if long else 30), (19, 24))),
         ('plume.mark', FLAT(plume[2]), U(L(25, 16, 25, 36 if long else 29), L(22, 20, 21, 28), L(28, 20, 29, 28))),
         ('plume.lt', FLAT(plume[0]), U(L(23, 18, 22, 24), L(27, 18, 28, 24))),
         ('plume2', BLUE_F, P((23, 22), (27, 22), (28, 28), (25, 33 if long else 29), (22, 28))),
         ('plume2.mark', FLAT(BLUE_F[2]), L(25, 23, 25, 31 if long else 28)),
         ]
    return p


def tg_cap():
    return [('guard', GOLD, P((23, 3), (27, 3), (28, 12), (22, 12))),
            ('guard.mark', FLAT(GOLD[2]), L(25, 5, 25, 11)),
            ('cap', GOLD, O(18, 9, 32, 21)),
            ('cap.mark', FLAT(GOLD[2]), U(L(25, 10, 25, 20), L(20, 15, 30, 15))),
            ('cap.jade', JADE, O(23, 13, 27, 17)),
            ('cap.lt', FLAT(GOLD[0]), PX((21, 12), (22, 11)))]


# ---- weapons ---------------------------------------------------------------------------------------------
def w_spear(x=39, top=0, y_hand=26):
    return [('armR', SAUR, L(37, 24, x, y_hand, 4)),
            ('shaft', WOOD, R(x - 1, top + 5, x, 48)),
            ('wraps', FLAT(RED_F[1]), PX((x - 1, top + 22), (x, top + 23), (x - 1, top + 24))) if False else ('tassel', RED_F, P((x - 3, top + 16), (x + 2, top + 16), (x + 2, top + 21), (x - 1, top + 23), (x - 3, top + 21))),
            ('tip', OBS, P((x - 3, top + 12), (x - 1, top + 3), (x - 1, top), (x, top), (x, top + 3), (x + 2, top + 12), (x, top + 10), (x - 1, top + 10))),
            ('tip.lt', FLAT(OBS[0]), L(x - 1, top + 3, x - 2, top + 10)),
            ('socket', GOLD, R(x - 2, top + 11, x + 1, top + 14)),
            hand('handR', x - 1, y_hand, SAUR, 2)]


def w_club(x=39, y=22, big=False):
    s = 1 if big else 0
    return [('armR', SAUR, L(37, 24, x, y + 6, 4)),
            ('haft', WOOD, L(x, y + 14, x, y - 4, 2)),
            ('head', WOOD, P((x - 4 - s, y - 2), (x - 3 - s, y - 15 - 2 * s), (x, y - 17 - 2 * s), (x + 3 + s, y - 15 - 2 * s), (x + 4 + s, y - 2))),
            ('head.blades', OBS, U(P((x - 5 - s, y - 4), (x - 8 - s, y - 8), (x - 5 - s, y - 11)),
                                   P((x + 5 + s, y - 4), (x + 8 + s, y - 8), (x + 5 + s, y - 11)),
                                   P((x - 5 - s, y - 12), (x - 8 - s, y - 16), (x - 4 - s, y - 15)),
                                   P((x + 5 + s, y - 12), (x + 8 + s, y - 16), (x + 4 + s, y - 15)),
                                   P((x - 2, y - 17 - 2 * s), (x, y - 21 - 2 * s), (x + 2, y - 17 - 2 * s)))),
            ('head.mark', FLAT(WOOD[2]), L(x, y - 14 - s, x, y - 4)),
            ('pommel', GOLD, O(x - 2, y + 12, x + 1, y + 15)),
            hand('handR', x, y + 6, SAUR, 2)]


def w_halberd(x=38):
    return [('armL', SAUR, L(13, 24, x, 20, 4)), ('armR', SAUR, L(37, 26, x, 32, 4)),
            ('shaft', DARK_WOOD, R(x - 1, 8, x, 48)),
            ('spike', GOLD, P((x - 2, 9), (x - 1, 0), (x, 0), (x + 1, 9))),
            ('blade', GOLD, P((x + 1, 9), (x + 8, 6), (x + 10, 12), (x + 8, 20), (x + 1, 20))),
            ('blade.edge', OBS, P((x + 8, 6), (x + 10, 12), (x + 8, 20), (x + 9, 12))),
            ('blade.jade', JADE, O(x + 2, 11, x + 5, 15)),
            ('hook', GOLD, P((x - 2, 12), (x - 7, 10), (x - 5, 16), (x - 2, 16))),
            ('tassel', RED_F, P((x - 3, 21), (x + 2, 21), (x + 1, 28), (x - 1, 30), (x - 3, 27))),
            hand('handL', x, 20, SAUR, 2), hand('handR', x, 32, SAUR, 2)]


def w_banner(x=36, gold=True, field=TURQ):
    """A feathered glyph standard: the pole in the right hand, a coloured cloth with a gold sun, a
    red and blue plume at the top and a fringe of tassels."""
    x1 = 49
    return [('armR', SAUR, L(37, 25, x, 26, 4)),
            ('flag', field, R(x + 2, 6, x1, 34)),
            ('flag.mark', FLAT(field[2]), U(R(x + 2, 6, x + 2, 34), R(x + 2, 33, x1, 34))),
            ('flag.border', GOLD, U(R(x + 2, 6, x1, 7), R(x1 - 1, 6, x1, 34))),
            ('flagsun', GOLD, O(x + 5, 14, x + 12, 22)),
            ('flagsun.mark', FLAT(GOLD[2]), PX((x + 8, 18), (x + 9, 18))),
            ('flagrays', GOLD, U(PX((x + 8, 12), (x + 9, 12), (x + 8, 24), (x + 9, 24), (x + 3, 18), (x + 14, 18), (x + 13, 14), (x + 4, 14), (x + 13, 23), (x + 4, 23)))),
            ('fringe', RED_F, U(*[P((xx, 34), (xx + 2, 34), (xx + 1, 39)) for xx in range(x + 3, x1 - 1, 4)])),
            ('pole', DARK_WOOD, R(x, 3, x + 1, 47)),
            ('plume1', RED_F, P((x - 3, 6), (x, -1), (x + 2, 6))),
            ('plume2', BLUE_F, P((x + 1, 6), (x + 3, 0), (x + 5, 7))),
            ('knob', GOLD, O(x - 1, 2, x + 2, 5)),
            hand('handR', x, 26, SAUR, 2)]


def w_drum():
    return [('armL', SAUR, L(12, 25, 10, 22, 4)), ('armR', SAUR, L(38, 26, 29, 14, 4)),
            ('drum', STEEL, O(0, 8, 17, 30)) if False else ('drum', JADE, O(0, 8, 18, 30)),
            ('drum.skin', HIDE, O(3, 11, 15, 27)),
            ('drum.mark', FLAT(RED_F[1]), U(L(9, 12, 9, 26), L(4, 19, 14, 19))),
            ('drum.sun', FLAT(GOLD[1]), PX((6, 14), (12, 14), (6, 24), (12, 24))),
            ('stickL', IVORY, L(10, 22, 7, 10, 2)), ('stickR', IVORY, L(29, 14, 20, 12, 2)),
            hand('handL', 10, 22, SAUR, 2), hand('handR', 29, 14, SAUR, 2)]


def w_horn(skin=SAUR, x=25):
    return [('armR', skin, L(37, 25, 31, 18, 4)),
            ('horn', IVORY, P((26, 21), (31, 21), (36, 13), (41, 6), (47, 4), (48, 10), (42, 12), (38, 18), (32, 26))),
            ('horn.bell', GOLD, P((41, 5), (47, 2), (49, 9), (43, 12))),
            ('horn.mouth', FLAT(OUTLINE), O(45, 3, 48, 7)),
            ('horn.ring', GOLD, L(31, 20, 35, 16, 2)),
            hand('handR', 32, 20, skin, 2)]


def w_shield_arm(skin=SAUR, r=8):
    return [('armL', skin, L(14, 25, 11, 22, 4))] + round_shield(10, 20, r) + [hand('handL', 10, 28, skin, 2)]


def lizard(role='', tg=False, hero=False):
    skin, back = SAUR, SAUR_B
    p = lizard_body(skin, back)
    p += lizard_arms()
    if tg:
        p += tg_helm(long=role == 'champion')
    p += head(25, 0, skin, n=20, stripe=GECKO_B)
    if tg:
        p += tg_cap()
    if role == 'standard':
        p += w_banner() + [('armL', skin, L(13, 25, 17, 30, 4))] + round_shield(11, 36, 6) if False else \
            [('armL', skin, L(13, 25, 9, 22, 4))] + round_shield(9, 19, 7) + [hand('handL', 9, 26, skin, 2)] + w_banner()
    elif role == 'musician':
        p += (w_horn(skin) if tg else w_drum())
    elif tg:
        p += w_halberd()
    elif role == 'champion':
        p += w_shield_arm(skin, 8) + w_club(big=True)
    else:
        p += w_shield_arm(skin, 8) + w_spear()
    if role == 'champion':
        p += [('crown', RED_F, U(P((17, 14), (13, 7), (18, 11)), P((33, 14), (37, 7), (32, 11)), P((20, 10), (19, 3), (23, 8)), P((30, 10), (31, 3), (27, 8)))),
              ('crown2', BLUE_F, U(P((16, 17), (11, 12), (17, 15)), P((34, 17), (39, 12), (33, 15))))] if not tg else []
        p.insert(next(i for i, q in enumerate(p) if q[0].startswith('hd')) , ('bone', IVORY, PX()))
    return p


def sprite_lizard(role='', tg=False, seed=1):
    return lambda: on_base((25, 25), lizard(role, tg), seed)


SPRITES = {}
SPRITES['tow-lz-lizard'] = sprite_lizard('', False, 1)
SPRITES['tow-lz-lizard-champion'] = sprite_lizard('champion', False, 2)
SPRITES['tow-lz-lizard-standard'] = sprite_lizard('standard', False, 3)
SPRITES['tow-lz-lizard-musician'] = sprite_lizard('musician', False, 4)
SPRITES['tow-lz-templeguard'] = sprite_lizard('', True, 5)
SPRITES['tow-lz-templeguard-champion'] = sprite_lizard('champion', True, 6)
SPRITES['tow-lz-templeguard-standard'] = sprite_lizard('standard', True, 7)
SPRITES['tow-lz-templeguard-musician'] = sprite_lizard('musician', True, 8)
