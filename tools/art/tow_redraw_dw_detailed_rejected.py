# THE EARLIER EDITION, DWARFEN MOUNTAIN HOLDS, REDRAWN (2026-10-13). Preview only: python3 tools/art/tow_redraw.py sheet dw
# Squat broad dwarfs seen from above, facing up: the great braided beard spills forward over the top of the
# picture, heavy starmetal pauldrons and a rune-marked round shield to the left, the weapon to the right.
# House style of tow_sprites.py (whose draw() / on_base() / palette / shapes are reused).
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from PIL import Image
import tow_sprites as T
from tow_sprites import (R, O, L, P, PX, U, C, M, FLAT, OUTLINE, draw, base_image, moved, hand, flag,
                         STEEL, GUNMETAL, BRONZE, GOLD, BRASS, WOOD, DARK_WOOD, LEATHER, SKIN, IVORY, HIDE,
                         CLOTH_RED, CLOTH_BLACK, CLOTH_WHITE, CLOTH_GREY, IRON, STONE, POWDER, SMOKE, DW_BLUE,
                         BEARD_RED, BEARD_WHITE, SLAYER_HAIR, BRT_GREEN)

# ---- colours: light / mid / dark ---------------------------------------------------------------
STARMETAL = [(0xd6, 0xe2, 0xee), (0x96, 0xa8, 0xbe), (0x58, 0x68, 0x80)]       # bright, blue-tinged dwarf steel
STARMETAL_DK = [(0x8a, 0x98, 0xac), (0x56, 0x62, 0x78), (0x30, 0x38, 0x4a)]     # blackened iron guard plate
RUNE_GOLD = GOLD
BEARD_BROWN = [(0xb0, 0x76, 0x3c), (0x84, 0x52, 0x24), (0x52, 0x30, 0x14)]
BEARD_BLACK = [(0x6a, 0x66, 0x72), (0x40, 0x3e, 0x4a), (0x24, 0x22, 0x2c)]
BEARD_GREY = [(0xd0, 0xd0, 0xd4), (0x9c, 0x9c, 0xa6), (0x66, 0x66, 0x72)]
BEARD_ORANGE = [(0xff, 0xa2, 0x30), (0xe2, 0x70, 0x14), (0x9a, 0x42, 0x0a)]
BEARD_GOLDEN = [(0xf0, 0xc0, 0x60), (0xc4, 0x90, 0x34), (0x84, 0x5c, 0x1a)]
DW_RED = [(0xd8, 0x4a, 0x38), (0xa0, 0x28, 0x22), (0x62, 0x14, 0x14)]
DW_GREEN = [(0x6a, 0x96, 0x58), (0x46, 0x6e, 0x3c), (0x2a, 0x48, 0x26)]
HOOD = [(0x78, 0x8c, 0x58), (0x54, 0x68, 0x3c), (0x34, 0x44, 0x24)]
LEATHER_DK = [(0x7c, 0x54, 0x30), (0x56, 0x38, 0x1e), (0x34, 0x20, 0x10)]
RUNE_BLUE = FLAT((0x8c, 0xe0, 0xff))
FIRE = [(0xff, 0xe0, 0x70), (0xff, 0x9a, 0x20), (0xd0, 0x4a, 0x10)]
INK = FLAT((0x28, 0x3c, 0x78))   # a slayer's tattoos
BRASS_B = BRASS

CX = 25   # the head's centre column on a 25 mm base
HY = 27   # and its row


# ---- the pieces -----------------------------------------------------------------------------------
def arm(name, x0, y0, x1, y1, cloth, w=5):
    return (name, cloth, L(x0, y0, x1, y1, w))


def fist(name, x, y, glove=LEATHER_DK, r=3):
    return (name, glove, O(x - r, y - r, x + r - 1, y + r - 1))


def plait(x, y0, y1, colour, ring=GOLD):
    """One braid: a chain of beads down from y0 to y1 with a gold ring at the tip."""
    beads = [O(x - 2, y, x + 1, y + 3) for y in range(y0, y1 - 2, 3)]
    return [('plait' + str(x), colour, U(*beads)),
            ('plait' + str(x) + '.mark', FLAT(colour[2]), PX(*[(x + (1 if i % 2 else -2), y0 + 2 + 3 * i) for i in range(len(beads) - 1)])),
            ('plait' + str(x) + 'ring', ring, R(x - 2, y1, x + 1, y1 + 1))]


def beard(colour, style='plait', top=3, ring=GOLD, wide=0):
    """The great beard, from under the helm (y~26) forward to y=top: a broad fan with a forked, braided tip.
    Drawn BEFORE the helm so only the part in front of the helm shows."""
    hw = 7 + wide
    mid = top + 10
    body = P((CX - hw + 2, 28), (CX + hw - 2, 28), (CX + hw + 2, 17), (CX + hw + 3, mid), (CX + hw, top + 5), (CX + 5, top + 1), (CX + 2, top + 2),
             (CX, top + 1), (CX - 2, top + 2), (CX - 5, top + 1), (CX - hw, top + 5), (CX - hw - 3, mid), (CX - hw - 2, 17))
    parts = [('beard', colour, body)]
    strands = []
    for dx in range(-hw, hw + 1, 4):
        strands.append((CX + dx, 21, top + 7 + (abs(dx) % 4) // 2 + (2 if abs(dx) < 3 else 0)))
    parts.append(('beard.mark', FLAT(colour[2]), U(*[L(x, y0, x, y1) for x, y0, y1 in strands])))
    parts.append(('beard.shine', FLAT(colour[0]), PX(*[(x + 1, y1 + 2 + (i % 2) * 3) for i, (x, y0, y1) in enumerate(strands)])))
    if style == 'plait':
        parts += plait(CX - hw - 1, mid - 2, mid + 6, colour, ring) + plait(CX + hw, mid - 2, mid + 6, colour, ring)
        parts.append(('band', ring, R(CX - 4, top + 8, CX + 4, top + 9)))
    elif style == 'long':
        parts.append(('band', ring, R(CX - hw - 1, 15, CX + hw, 16)))
        parts.append(('band2', ring, R(CX - hw + 1, top + 6, CX + hw - 2, top + 7)))
        parts += plait(CX - hw - 1, mid - 2, mid + 6, colour, ring) + plait(CX + hw, mid - 2, mid + 6, colour, ring)
    elif style == 'wild':
        parts.append(('knot', ring, O(CX - 3, 12, CX + 2, 16)))
    return parts


def body(mail, cloth, plate=None, trim=GOLD, bare=False, champion=False, cloak_mark=True, hammer=True):
    plate = plate or mail
    if bare:
        # a slayer: bare skin and tattoos, a ragged orange kilt, no cloak
        return [('kilt', cloth, P((13, 38), (37, 38), (40, 47), (33, 49), (28, 46), (25, 49), (22, 46), (17, 49), (10, 47))),
                ('kilt.mark', FLAT(cloth[2]), U(L(20, 40, 19, 47), L(30, 40, 31, 47), L(25, 40, 25, 46))),
                ('mail', mail, O(8, 24, 42, 44)),
                ('mail.ink', INK, U(L(14, 32, 20, 36), L(36, 32, 30, 36), R(24, 28, 25, 40), L(15, 29, 19, 29), L(35, 29, 31, 29), R(21, 31, 29, 31), R(22, 35, 28, 35))),
                ('belt', LEATHER_DK, R(13, 40, 37, 42)), ('buckle', GOLD, R(23, 39, 27, 43))]
    parts = [('cloak', cloth, P((11, 30), (39, 30), (42, 46), (25, 49), (8, 46))),
             ('cloak.mark', FLAT(cloth[2]), U(L(25, 33, 25, 48), L(15, 32, 12, 46), L(35, 32, 38, 46)))]
    if cloak_mark:
        parts.append(('cloak.rune', FLAT(trim[0]), U(R(21, 39, 29, 40), R(24, 36, 25, 43))))
    parts += [('mail', mail, O(8, 26, 42, 42)),
              ('mail.mark', FLAT(mail[2]), U(*[R(14 + i * 4, 39, 15 + i * 4, 40) for i in range(6)])),
              ('belt', LEATHER_DK, R(12, 36, 38, 37)), ('buckle', trim, R(23, 35, 27, 38))]
    return parts


def pauldrons(plate, trim=GOLD, studs=True, champion=False, bare=False):
    out = [('padL', plate, O(2, 28, 17, 43)), ('padR', plate, O(33, 28, 48, 43))]
    if bare:
        out += [('padL.ink', INK, U(L(5, 32, 13, 36), L(5, 36, 12, 40), R(8, 30, 9, 31))),
                ('padR.ink', INK, U(L(44, 32, 36, 36), L(44, 36, 37, 40), R(41, 30, 42, 31))),
                ('padL.ring', GOLD, R(3, 38, 15, 39)), ('padR.ring', GOLD, R(35, 38, 47, 39))]
    if not bare:
        out += [('padL.band', FLAT(plate[2]), U(L(5, 33, 14, 31), L(5, 37, 14, 35))),
                ('padR.band', FLAT(plate[2]), U(L(36, 31, 45, 33), L(36, 35, 45, 37))),
                ('padL.rivet', FLAT(trim[0]), PX((4, 36), (7, 30), (13, 38))),
                ('padR.rivet', FLAT(trim[0]), PX((45, 36), (42, 30), (36, 38)))]
    if champion:
        out += [('padL.trim', trim, R(3, 41, 15, 42)), ('padR.trim', trim, R(35, 41, 47, 42)),
                ('padL.mark', FLAT(trim[0]), R(4, 31, 6, 32)), ('padR.mark', FLAT(trim[0]), R(43, 31, 45, 32))]
    return out


def shield_round(rim=STARMETAL, face=DW_BLUE, boss=GOLD, rune=GOLD, cx=12, cy=20, r=10, kind='quarters'):
    box = (cx - r, cy - r, cx + r, cy + r)
    sh = O(*box)
    parts = [('shield', rim, sh), ('face', face, O(cx - r + 2, cy - r + 2, cx + r - 2, cy + r - 2))]
    if kind == 'quarters':
        parts.append(('face.half', FLAT(face[2]), C(O(cx - r + 2, cy - r + 2, cx + r - 2, cy + r - 2), cx, cy, cx + r, cy + r)))
        parts.append(('face.half2', FLAT(face[2]), C(O(cx - r + 2, cy - r + 2, cx + r - 2, cy + r - 2), cx - r, cy - r, cx - 1, cy - 1)))
    elif kind == 'rune':
        parts.append(('face.rune', rune, U(R(cx - 1, cy - r + 3, cx, cy + r - 3), R(cx - 5, cy - 3, cx + 4, cy - 2), R(cx - 4, cy + 2, cx + 3, cy + 3))))
    elif kind == 'cross':
        parts.append(('face.rune', rune, U(L(cx - 5, cy - 5, cx + 4, cy + 4, 1), L(cx + 4, cy - 5, cx - 5, cy + 4, 1))))
    parts.append(('boss', boss, O(cx - 3, cy - 3, cx + 2, cy + 2)))
    parts.append(('boss.mark', FLAT(boss[0]), PX((cx - 1, cy - 2))))
    parts.append(('shield.rivet', FLAT(rim[2]), PX(*[(cx + round(0.86 * r * dx), cy + round(0.86 * r * dy)) for dx, dy in
                                                    ((0, -1), (0, 1), (-1, 0), (1, 0))])))
    return parts


# ---- helmets. Each returns the parts drawn over the body, under the beard ------------------------------
def helm_open(metal=STARMETAL, trim=GOLD, plume=None):
    """The open-faced starmetal helm: a round dome with a comb along it, a nasal bar, a mail neck-guard behind."""
    return [('guard', STARMETAL_DK, P((17, 32), (33, 32), (35, 38), (25, 41), (15, 38))),
            ('guard.mark', FLAT(STARMETAL_DK[2]), U(*[R(17 + i * 3, 35 + (i % 2), 18 + i * 3, 35 + (i % 2)) for i in range(6)])),
            ('helm', metal, O(16, 18, 34, 36)),
            ('helm.rim', FLAT(metal[2]), U(R(19, 31, 31, 31), R(17, 27, 17, 29), R(33, 27, 33, 29))),
            ('comb', trim, R(24, 18, 25, 35)),
            ('comb.mark', FLAT(trim[2]), PX((24, 23), (24, 29), (25, 26))),
            ('helm.shine', FLAT(metal[0]), U(R(19, 23, 21, 23), R(20, 21, 22, 22), R(18, 25, 18, 27))),
            ('nasal', metal, R(24, 14, 25, 19)),
            ('nasal.cap', FLAT(trim[1]), R(24, 14, 25, 14))]


def helm_full(metal=STARMETAL, trim=GOLD):
    """Iron Guard: the full starmetal face helm, a hooded dome with the faceplate and eye slits forward."""
    return [('guard', STARMETAL_DK, P((17, 32), (33, 32), (35, 38), (25, 41), (15, 38))),
            ('guard.mark', FLAT(STARMETAL_DK[2]), U(*[R(17 + i * 3, 35 + (i % 2), 18 + i * 3, 35 + (i % 2)) for i in range(6)])),
            ('helm', metal, O(16, 19, 34, 36)),
            ('helm.rim', FLAT(metal[2]), U(R(19, 32, 31, 32), R(16, 28, 17, 30), R(33, 28, 34, 30))),
            ('face', metal, P((17, 24), (33, 24), (31, 11), (19, 11))),
            ('face.mark', FLAT(metal[2]), U(R(19, 22, 31, 22), L(19, 11, 17, 24), L(31, 11, 33, 24))),
            ('face.slit', FLAT(OUTLINE), U(R(20, 14, 23, 15), R(27, 14, 30, 15))),
            ('face.shine', FLAT(metal[0]), U(R(20, 12, 24, 12), R(19, 17, 20, 20))),
            ('crest', trim, R(24, 16, 25, 35)),
            ('crest.mark', FLAT(trim[2]), PX((24, 24), (24, 28), (25, 32)))]


def helm_crest(metal=STARMETAL, trim=GOLD, crest=GOLD):
    """Hammerers: a gold-studded helm with a high brush crest from brow to nape and long side wings."""
    return [('cheek', metal, U(R(15, 24, 18, 34), R(32, 24, 35, 34))),
            ('helm', metal, O(17, 19, 33, 35)),
            ('helm.mark', FLAT(metal[2]), U(R(17, 27, 21, 27), R(29, 27, 33, 27))),
            ('crest', crest, P((23, 21), (27, 21), (29, 30), (27, 40), (23, 40), (21, 30))),
            ('crest.mark', FLAT(GOLD[1]), U(L(25, 21, 25, 39))),
            ('crest.shine', FLAT(crest[0]), PX((23, 22), (22, 25), (22, 29))),
            ('brow', trim, R(21, 19, 29, 20)),
            ('nasal', metal, R(24, 14, 26, 20))]


def helm_hood(hood=HOOD, metal=LEATHER):
    """Rangers: a pointed leather hood pulled forward over a cap of iron, hanging on the shoulders."""
    return [('cowl', hood, P((12, 31), (38, 31), (34, 40), (25, 42), (16, 40))),
            ('cowl.mark', FLAT(hood[2]), U(L(25, 30, 25, 40), L(17, 33, 20, 38), L(33, 33, 30, 38))),
            ('hood', hood, O(16, 17, 34, 35)),
            ('hood.mark', FLAT(hood[2]), U(L(25, 17, 25, 33), R(17, 27, 20, 27), R(30, 27, 33, 27))),
            ('hood.shine', FLAT(hood[0]), PX((20, 22), (21, 21), (22, 20))),
            ('peak', hood, P((20, 22), (30, 22), (27, 14), (23, 14))),
            ('peak.mark', FLAT(hood[2]), R(25, 15, 25, 21)),
            ('fix', IRON, R(21, 21, 29, 22))]


def helm_miner(metal=LEATHER, lamp=True):
    """Miners: a stout leather-and-iron hat with a lamp; goggles pushed up."""
    p = [('helm', metal, O(17, 19, 33, 35)),
         ('helm.mark', FLAT(metal[2]), U(R(25, 20, 25, 34), R(17, 27, 21, 27), R(29, 27, 33, 27))),
         ('helm.shine', FLAT(metal[0]), PX((20, 24), (21, 23), (22, 22))),
         ('brim', IRON, P((18, 22), (32, 22), (30, 17), (20, 17))),
         ('brim.mark', FLAT(IRON[2]), R(21, 21, 29, 21)),
         ('goggle', FLAT(GUNMETAL[2]), U(O(19, 24, 23, 28), O(27, 24, 31, 28))),
         ('goggle.glass', FLAT((0x90, 0xd8, 0xff)), PX((20, 25), (28, 25)))]
    if lamp:
        p += [('lamp', BRASS, R(23, 14, 27, 20)), ('lamp.glow', FLAT(FIRE[0]), R(24, 12, 26, 14))]
    return p


def head_slayer(mohawk=SLAYER_HAIR, skin=SKIN):
    """No helm: a bare scarred head with a gold nose-chain, the great orange mohawk fanned back in spikes."""
    crest = P((23, 22), (27, 22), (28, 26), (32, 28), (28, 30), (31, 34), (27, 35), (29, 40), (26, 39), (25, 46), (24, 39), (21, 40), (23, 35), (19, 34), (22, 30), (18, 28), (22, 26))
    return [('head', skin, O(17, 19, 33, 35)),
            ('head.mark', FLAT(skin[2]), U(L(19, 23, 22, 25), L(31, 22, 28, 24), L(18, 30, 20, 32), L(32, 30, 30, 32))),
            ('brow', INK, U(R(19, 22, 23, 22), R(27, 22, 31, 22))),
            ('crest', mohawk, crest),
            ('crest.mark', FLAT(mohawk[2]), U(L(25, 24, 25, 44), L(22, 28, 23, 33), L(28, 28, 27, 33))),
            ('crest.shine', FLAT(mohawk[0]), PX((24, 24), (24, 29), (26, 27), (23, 37)))]


# ---- weapons: arms first (drawn under the head), then the haft and hands ----------------------------
def wp_axe(arm_c, metal=STARMETAL, haft=WOOD, big=False, glove=LEATHER_DK):
    sx = 37
    ax = P((sx + 1, 3), (sx + 8, 0), (sx + 10, 6), (sx + 8, 13), (sx + 1, 10)) if not big else \
        P((sx + 1, 2), (sx + 9, -2), (sx + 11, 6), (sx + 9, 14), (sx + 1, 12))
    return [arm('armR', 40, 36, sx + 0, 22, arm_c),
            ('haft', haft, R(sx - 1, 2, sx, 26)),
            ('axe', metal, ax),
            ('axe.mark', FLAT(metal[0]), L(sx + 8, 2, sx + 9, 11)),
            ('axe.mark2', FLAT(metal[2]), L(sx + 1, 6, sx + 6, 6)),
            ('axe.rune', FLAT(GOLD[0]), PX((sx + 4, 4), (sx + 4, 9))),
            ('pommel', metal, R(sx - 2, 26, sx + 1, 28)),
            fist('handR', sx, 23, glove)]


def wp_greataxe(arm_c, metal=STARMETAL):
    hx = 31
    return [arm('armL', 10, 36, hx - 1, 25, arm_c), arm('armR', 40, 36, hx + 1, 29, arm_c),
            ('haft', WOOD, R(hx - 1, 3, hx, 36)),
            ('axe', metal, P((hx + 1, 4), (hx + 8, -1), (hx + 16, 2), (hx + 18, 10), (hx + 15, 16), (hx + 8, 18), (hx + 1, 14))),
            ('axe.mark', FLAT(metal[0]), L(hx + 16, 3, hx + 17, 12)),
            ('axe.mark2', FLAT(metal[2]), U(L(hx + 1, 9, hx + 10, 9), L(hx + 4, 6, hx + 4, 12))),
            ('axe.rune', FLAT(GOLD[0]), PX((hx + 8, 6), (hx + 9, 7), (hx + 8, 8), (hx + 9, 11))),
            ('spike', metal, P((hx - 1, 3), (hx, 3), (hx, -1))),
            ('pommel', GOLD, R(hx - 2, 36, hx + 1, 38)),
            fist('handL', hx - 1, 24), fist('handR', hx, 28)]


def wp_axe_left(arm_c, metal=STARMETAL, glove=LEATHER_DK):
    """The slayer's second axe, held out front-left, head mirrored."""
    sx = 11
    return [arm('armL', 10, 36, sx, 22, arm_c),
            ('haftL', WOOD, R(sx, 2, sx + 1, 26)),
            ('axeL', metal, P((sx - 0, 3), (sx - 8, 0), (sx - 10, 6), (sx - 8, 13), (sx, 10))),
            ('axeL.mark', FLAT(metal[0]), L(sx - 8, 2, sx - 9, 11)),
            ('axeL.mark2', FLAT(metal[2]), L(sx - 1, 6, sx - 6, 6)),
            fist('handL', sx, 23, glove)]


def wp_hammer(arm_c, metal=STARMETAL, glove=LEATHER_DK, runes=False, big=True):
    hx = 36
    parts = [arm('armL', 10, 36, hx - 1, 25, arm_c), arm('armR', 40, 36, hx + 1, 29, arm_c),
             ('haft', WOOD, R(hx - 1, 3, hx, 34)),
             ('head', metal, R(hx - 10, 0, hx + 9, 10)),
             ('head.mark', FLAT(metal[2]), U(R(hx - 10, 5, hx + 9, 5), R(hx - 6, 1, hx - 6, 9), R(hx + 5, 1, hx + 5, 9))),
             ('head.shine', FLAT(metal[0]), R(hx - 9, 1, hx + 7, 1)),
             ('spike', metal, P((hx - 12, 3), (hx - 9, 3), (hx - 9, 8), (hx - 12, 5))),
             ('spike2', metal, P((hx + 11, 3), (hx + 8, 3), (hx + 8, 8), (hx + 11, 5))),
             ('head.rune', FLAT(GOLD[0] if not runes else RUNE_BLUE[0]), PX((hx - 3, 3), (hx - 2, 3), (hx + 1, 7), (hx + 2, 7), (hx - 3, 8), (hx + 3, 2))),
             ('pommel', GOLD, R(hx - 2, 34, hx + 1, 36)),
             fist('handL', hx - 1, 24, glove), fist('handR', hx, 28, glove)]
    return parts


def wp_pick(arm_c):
    sx = 39
    return [arm('armR', 40, 36, sx, 22, arm_c),
            ('haft', WOOD, R(sx - 1, 4, sx, 28)),
            ('pick', IRON, P((sx - 10, 7), (sx - 4, 2), (sx + 4, 1), (sx + 11, 5), (sx + 11, 8), (sx + 4, 6), (sx - 4, 7), (sx - 9, 11))),
            ('pick.mark', FLAT(IRON[0]), L(sx - 8, 8, sx - 3, 4)),
            ('pick.mark2', FLAT(IRON[2]), R(sx - 3, 6, sx + 4, 6)),
            ('pick.shine', FLAT(IRON[0]), PX((sx + 9, 6))),
            fist('handR', sx, 23)]


def wp_handgun(arm_c, brass=BRASS):
    """A dwarf handgun: a long barrel with brass bands, a heavy stock, the match lit. Two hands on it."""
    gx = 35
    return [arm('armL', 10, 36, gx, 24, arm_c), arm('armR', 40, 36, gx + 2, 31, arm_c),
            ('stock', DARK_WOOD, P((gx - 2, 20), (gx + 3, 20), (gx + 4, 37), (gx + 1, 40), (gx - 3, 38))),
            ('stock.mark', FLAT(DARK_WOOD[2]), U(R(gx, 24, gx, 38), R(gx - 2, 30, gx + 2, 30))),
            ('barrel', GUNMETAL, R(gx - 1, 0, gx + 1, 24)),
            ('barrel.band', brass, U(R(gx - 2, 5, gx + 2, 6), R(gx - 2, 11, gx + 2, 12), R(gx - 2, 17, gx + 2, 18))),
            ('barrel.muzzle', FLAT(OUTLINE), R(gx - 1, 0, gx + 1, 1)),
            ('match', FLAT(FIRE[1]), PX((gx + 3, 22), (gx + 4, 21))),
            ('pan', brass, R(gx + 2, 22, gx + 4, 24)),
            fist('handL', gx, 22), fist('handR', gx + 1, 30)]


def wp_crossbow(arm_c, brass=BRASS):
    gx = 33
    return [arm('armL', 10, 36, gx - 1, 22, arm_c), arm('armR', 40, 36, gx, 30, arm_c),
            ('stock', DARK_WOOD, R(gx - 1, 6, gx + 1, 38)),
            ('prod', WOOD, P((gx - 13, 11), (gx - 1, 5), (gx + 2, 5), (gx + 14, 11), (gx + 14, 14), (gx + 2, 9), (gx - 1, 9), (gx - 13, 14))),
            ('prod.mark', FLAT(WOOD[2]), U(R(gx - 9, 11, gx - 9, 13), R(gx + 9, 11, gx + 9, 13))),
            ('prod.tip', GUNMETAL, U(R(gx - 14, 11, gx - 12, 14), R(gx + 13, 11, gx + 15, 14))),
            ('string', FLAT(CLOTH_WHITE[1]), U(L(gx - 13, 14, gx, 20), L(gx + 1, 20, gx + 14, 14))),
            ('bolt', STEEL, R(gx, 0, gx, 14)),
            ('bolt.head', STEEL, P((gx - 2, 4), (gx + 1, 0), (gx + 3, 4))),
            ('stirrup', GUNMETAL, R(gx - 3, 3, gx + 3, 4)),
            fist('handL', gx, 21), fist('handR', gx, 30)]


def wp_flame(arm_c):
    """Fire Guard drakegun: a fat brass-and-iron barrel with a flared muzzle; a fuel tank on the back."""
    gx = 35
    return [arm('armL', 10, 36, gx, 25, arm_c), arm('armR', 40, 36, gx + 1, 30, arm_c),
            ('tank', GUNMETAL, O(15, 38, 35, 50)),
            ('tank.mark', FLAT(GUNMETAL[2]), U(R(16, 44, 34, 44), R(25, 38, 25, 49))),
            ('tank.band', BRASS, R(18, 40, 32, 41)),
            ('hose', LEATHER_DK, L(26, 40, gx - 2, 30, 2)),
            ('gun', GUNMETAL, R(gx - 3, 6, gx + 3, 32)),
            ('gun.mark', FLAT(GUNMETAL[2]), U(R(gx, 8, gx, 31))),
            ('gun.band', BRASS, U(R(gx - 4, 12, gx + 4, 14), R(gx - 4, 20, gx + 4, 21))),
            ('muzzle', BRASS, P((gx - 5, 0), (gx + 5, 0), (gx + 3, 7), (gx - 3, 7))),
            ('muzzle.bore', FLAT(FIRE[2]), R(gx - 2, 0, gx + 2, 2)),
            ('glow', FLAT(FIRE[0]), PX((gx - 1, 0), (gx, 0), (gx + 1, 0))),
            fist('handL', gx, 24), fist('handR', gx + 1, 29)]


def wp_rammer(arm_c):
    sx = 36
    return [arm('armR', 40, 36, sx, 26, arm_c), arm('armL', 10, 36, sx - 1, 18, arm_c),
            ('shaft', WOOD, R(sx - 1, 6, sx, 46)),
            ('sponge', HIDE, R(sx - 4, 0, sx + 3, 8)),
            ('sponge.mark', FLAT(HIDE[2]), U(R(sx - 4, 3, sx + 3, 3), R(sx - 4, 0, sx + 3, 0))),
            fist('handL', sx - 1, 18), fist('handR', sx, 27)]


def wp_spanner(arm_c):
    sx = 38
    return [arm('armR', 40, 36, sx, 24, arm_c),
            ('haft', IRON, R(sx - 1, 6, sx, 28)),
            ('jaw', IRON, P((sx - 5, 0), (sx + 4, 0), (sx + 4, 4), (sx + 1, 4), (sx + 1, 8), (sx - 2, 8), (sx - 2, 4), (sx - 5, 4))),
            ('jaw.shine', FLAT(IRON[0]), R(sx - 5, 0, sx + 3, 0)),
            fist('handR', sx, 24)]


def wp_horn(arm_c, metal=IVORY):
    """A dwarf war-horn: a long curved horn held to the mouth, its bell forward and a little to the right."""
    return [arm('armL', 10, 36, 20, 20, arm_c), arm('armR', 40, 36, 30, 20, arm_c),
            ('horn', metal, P((20, 20), (26, 20), (29, 14), (33, 7), (36, 2), (38, 5), (36, 10), (31, 17), (27, 24))),
            ('horn.mark', FLAT(metal[2]), U(L(29, 15, 33, 8), L(24, 22, 28, 17))),
            ('bell', BRASS, P((33, 6), (36, 0), (44, 1), (46, 8), (39, 10))),
            ('bell.mark', FLAT(BRASS[2]), U(L(37, 3, 42, 6), PX((38, 4)))),
            ('band', GOLD, L(27, 18, 31, 13, 1)),
            fist('handL', 22, 22), fist('handR', 29, 22)]


def wp_standard(arm_c, field=DW_BLUE, mark=GOLD, big=False, emblem=True):
    if big:
        x0, y0, x1, y1 = 33, 3, 49, 27
    else:
        x0, y0, x1, y1 = 36, 4, 49, 22
    mk = U(R(x0 + 2, y0 + 3, x1, y0 + 4), R(x0 + 2, y1 - 4, x1, y1 - 3))
    emb = (mark, U(R((x0 + x1) // 2 + 1, y0 + 6, (x0 + x1) // 2 + 3, y1 - 6), R((x0 + x1) // 2 - 1, y0 + 6, (x0 + x1) // 2 + 5, y0 + 8)))
    fl = flag(x0, y0, x1, y1, field, (mark, mk), emb, ragged=False, name='flag')
    tassel = [('tassel', GOLD, R(x0 + 2, y1 + 1, x0 + 3, y1 + 4)), ('tassel2', GOLD, R(x1 - 1, y1 + 1, x1, y1 + 3))]
    return [arm('armR', 40, 36, x0 + 1, 24, arm_c), arm('armL', 10, 36, x0, 20, arm_c)] + fl + tassel + \
        [fist('handL', x0 + 1, 19), fist('handR', x0 + 1, 25)]


def dwarf(weapon, mail=STARMETAL, plate=None, cloth=DW_BLUE, trim=GOLD, beard_c=BEARD_RED, bstyle='plait',
          helm=None, shield=None, role='', bare=False, extra_back=(), extra_mid=(), plume=None, btop=3, bwide=0, cloak_mark=True, ring=None):
    champion = role == 'champion'
    parts = list(extra_back) + body(mail, cloth, plate, trim, bare, champion, cloak_mark)
    parts += list(extra_mid)
    parts += pauldrons(plate or mail, trim, champion=champion, bare=bare)
    if shield:
        parts += shield
    parts += [p for p in weapon if p[0].startswith('arm')]
    if champion:
        parts += [('plume', plume or CLOTH_RED, P((22, 30), (28, 30), (30, 40), (27, 47), (23, 47), (20, 40))),
                  ('plume.mark', FLAT((plume or CLOTH_RED)[2]), U(L(25, 33, 25, 46), L(22, 35, 23, 42), L(28, 35, 27, 42)))]
    parts += beard(beard_c, bstyle, btop, ring or trim, bwide)
    parts += helm if helm is not None else helm_open(plate or mail, trim)
    parts += [p for p in weapon if not p[0].startswith('arm')]
    return parts


def arm_of(mail):
    return mail   # vambrace the same metal as the mail


def role_weapon(role, arm_c, base, field, mark=GOLD, big=False):
    if role == 'standard':
        return wp_standard(arm_c, field, mark, big)
    if role == 'musician':
        return wp_horn(arm_c)
    return base


# ---- the units ------------------------------------------------------------------------------------
def warrior(role=''):
    return dwarf(role_weapon(role, STARMETAL_DK, wp_axe(STARMETAL_DK), DW_BLUE),
                 cloth=DW_BLUE, beard_c=BEARD_RED, role=role, helm=helm_open(STARMETAL),
                 shield=shield_round(STARMETAL, DW_BLUE, GOLD, kind='quarters'))


def longbeard(role=''):
    return dwarf(role_weapon(role, STARMETAL_DK, wp_axe(STARMETAL_DK, metal=STARMETAL, big=True), BEARD_WHITE and DW_BLUE),
                 mail=STARMETAL, plate=STARMETAL, cloth=DW_BLUE, beard_c=BEARD_WHITE, bstyle='long', btop=0, bwide=2,
                 helm=helm_open(STARMETAL_DK), role=role, ring=GOLD,
                 shield=shield_round(STARMETAL_DK, DW_BLUE, GOLD, kind='rune'))


def hammerer(role=''):
    return dwarf(role_weapon(role, STARMETAL, wp_hammer(STARMETAL, STARMETAL), GOLD, DW_BLUE),
                 mail=STARMETAL, plate=STARMETAL, cloth=DW_RED, beard_c=BEARD_BROWN, bstyle='long', btop=1, bwide=1,
                 helm=helm_crest(STARMETAL, GOLD, DW_RED), role=role)


def iron guard(role=''):
    return dwarf(role_weapon(role, STARMETAL_DK, wp_axe(STARMETAL_DK, metal=STARMETAL), STARMETAL_DK, GOLD),
                 mail=STARMETAL_DK, plate=STARMETAL_DK, cloth=STARMETAL_DK, beard_c=BEARD_BLACK, bstyle='plait',
                 helm=helm_full(STARMETAL, GOLD), role=role, cloak_mark=True,
                 shield=shield_round(STARMETAL_DK, STARMETAL_DK, GOLD, kind='rune'))


def fire guard(role=''):
    return dwarf(role_weapon(role, STARMETAL_DK, wp_flame(STARMETAL_DK), STARMETAL_DK, DW_RED),
                 mail=STARMETAL_DK, plate=STARMETAL_DK, cloth=DW_RED, beard_c=BEARD_BROWN,
                 helm=helm_full(STARMETAL, BRASS), role=role,
                 extra_back=[])


def miner(role=''):
    return dwarf(role_weapon(role, LEATHER, wp_pick(LEATHER), LEATHER, GOLD),
                 mail=STARMETAL_DK, plate=LEATHER, cloth=LEATHER, beard_c=BEARD_BROWN, role=role,
                 helm=helm_miner(LEATHER_DK), trim=BRASS)


def slayer(role='', hero=False):
    if role == 'standard':
        wp = wp_standard(SKIN, SLAYER_HAIR, CLOTH_BLACK)
    elif role == 'musician':
        wp = wp_horn(SKIN)
    else:
        wp = wp_axe(SKIN, STARMETAL, big=True) + wp_axe_left(SKIN, STARMETAL)
        if hero:
            wp = wp_greataxe(SKIN)
    return dwarf(wp, mail=SKIN, plate=SKIN, cloth=SLAYER_HAIR, beard_c=BEARD_ORANGE, bstyle='wild', btop=3, bwide=1,
                 helm=head_slayer(), role=role, bare=True, trim=GOLD, cloak_mark=False)


def helm_king(metal=STARMETAL, trim=GOLD):
    """The King's: a gold-rimmed dome with a crown of points across the brow and a long red plume back."""
    pts = [P((x - 2, 21), (x + 2, 21), (x, 15)) for x in (19, 22, 25, 28, 31)]
    return [('guard', STARMETAL_DK, P((17, 32), (33, 32), (35, 38), (25, 41), (15, 38))),
            ('guard.mark', FLAT(STARMETAL_DK[2]), U(*[R(17 + i * 3, 35 + (i % 2), 18 + i * 3, 35 + (i % 2)) for i in range(6)])),
            ('helm', metal, O(16, 18, 34, 36)),
            ('helm.rim', FLAT(metal[2]), U(R(19, 31, 31, 31), R(17, 27, 17, 29), R(33, 27, 33, 29))),
            ('helm.shine', FLAT(metal[0]), U(R(19, 25, 20, 27), R(21, 23, 23, 24))),
            ('crown', trim, U(*pts)),
            ('crown.band', trim, R(17, 20, 33, 23)),
            ('crown.mark', FLAT(trim[2]), U(R(18, 22, 32, 22))),
            ('crown.gem', FLAT(CLOTH_RED[0]), PX((25, 21), (24, 21), (26, 21)))]


def rune_cloak_mark(c):
    return c


QUIVER = [('quiver', LEATHER, R(33, 41, 39, 49)), ('quiver.mark', FLAT(LEATHER[2]), R(33, 44, 39, 44)),
          ('quiver.fl', FLAT(CLOTH_WHITE[0]), PX((34, 40), (36, 40), (38, 40)))]
POWDER_HORN = [('phorn', IVORY, P((33, 38), (38, 38), (41, 44), (38, 49), (36, 46))), ('phorn.mark', FLAT(IVORY[2]), PX((36, 41), (37, 43))),
               ('phorn.cap', BRASS, R(33, 38, 37, 39))]


def quarreller(role=''):
    return dwarf(wp_crossbow(STARMETAL_DK), mail=STARMETAL_DK, plate=LEATHER, cloth=DW_GREEN, beard_c=BEARD_BROWN, role=role,
                 helm=helm_open(STARMETAL), extra_mid=QUIVER,
                 shield=None)


def thunderer(role=''):
    return dwarf(wp_handgun(LEATHER), mail=STARMETAL_DK, plate=LEATHER, cloth=DW_RED, beard_c=BEARD_BLACK, role=role,
                 helm=helm_open(STARMETAL_DK, BRASS), extra_mid=POWDER_HORN)


def ranger(role=''):
    return dwarf(wp_crossbow(HOOD), mail=HOOD, plate=LEATHER_DK, cloth=HOOD, beard_c=BEARD_BROWN, role=role,
                 helm=helm_hood(HOOD), extra_mid=QUIVER, cloak_mark=False, trim=BRASS)


def king():
    return dwarf(wp_axe(STARMETAL, GOLD, big=True), mail=GOLD, plate=GOLD, cloth=DW_RED, beard_c=BEARD_GREY, bstyle='long', btop=0, bwide=2,
                 helm=helm_king(STARMETAL, GOLD), role='champion', plume=DW_RED, ring=GOLD,
                 shield=shield_round(GOLD, DW_RED, GOLD, GOLD, kind='rune'))


def thane():
    return dwarf(wp_axe(STARMETAL_DK, STARMETAL), mail=STARMETAL, plate=STARMETAL_DK, cloth=DW_BLUE, beard_c=BEARD_RED, role='champion',
                 helm=helm_open(STARMETAL, GOLD), plume=DW_BLUE,
                 shield=shield_round(STARMETAL, WOOD, GOLD, GOLD, kind='cross'), trim=GOLD)


def thane_bsb():
    return dwarf(wp_standard(STARMETAL_DK, DW_BLUE, GOLD, big=True), mail=STARMETAL, plate=STARMETAL, cloth=DW_BLUE, beard_c=BEARD_GREY, role='champion',
                 helm=helm_open(STARMETAL, GOLD), plume=GOLD, bstyle='long', btop=2, bwide=1)


def runesmith():
    return dwarf(wp_hammer(DW_RED, STARMETAL, runes=True), mail=STARMETAL, plate=STARMETAL, cloth=DW_RED, beard_c=BEARD_WHITE, bstyle='long', btop=1, bwide=1,
                 helm=helm_open(STARMETAL, RUNE_BLUE), role='', trim=GOLD,
                 extra_mid=[('rune.cloak', FLAT(RUNE_BLUE[0]), U(R(22, 44, 28, 44), R(24, 42, 25, 47)))],
                 ring=RUNE_GOLD)


GEAR = [('gear', BRASS, O(30, 39, 44, 49)), ('gear.mark', FLAT(BRASS[2]), U(O(34, 42, 40, 47), R(30, 44, 44, 44))),
        ('pipe', GUNMETAL, R(32, 36, 34, 41)),
        ('gear.teeth', FLAT(BRASS[0]), PX((29, 43), (45, 43), (36, 38), (38, 49), (31, 40), (43, 40)))]


def engineer():
    return dwarf(wp_handgun(LEATHER, BRASS), mail=STARMETAL_DK, plate=LEATHER, cloth=LEATHER, beard_c=BEARD_BROWN, role='champion',
                 helm=helm_miner(BRASS_B, lamp=False), plume=BRASS, extra_mid=GEAR + [('tank', BRASS, O(8, 40, 24, 49)),
                                                                                       ('tank.mark', FLAT(BRASS[2]), R(8, 44, 24, 44))],
                 trim=BRASS)


def slayer_hero():
    return dwarf(wp_greataxe(SKIN, STARMETAL), mail=SKIN, plate=SKIN, cloth=SLAYER_HAIR, beard_c=BEARD_ORANGE, bstyle='wild', btop=0, bwide=2,
                 helm=head_slayer(), role='champion', bare=True, plume=CLOTH_BLACK, cloak_mark=False)


def crew():
    return dwarf(wp_rammer(LEATHER), mail=LEATHER, plate=LEATHER_DK, cloth=LEATHER, beard_c=BEARD_RED, role='',
                 helm=helm_open(IRON, BRASS), cloak_mark=False, trim=BRASS)


# ---- the 50 mm bases: shieldbearers (four dwarfs) and the rotor craft ------------------------------
def renamed(parts, i):
    out = []
    for n, m, sh in parts:
        h, dot, t = n.partition('.')
        out.append((f'{h}_{i}{dot}{t}', m, sh))
    return out


def shieldbearers():
    """Four of the Runesmith's guard in a block, shields up, each beard its own colour."""
    spec = [(0, 0, BEARD_RED, STARMETAL), (50, 0, BEARD_BROWN, STARMETAL_DK), (0, 50, BEARD_GREY, STARMETAL_DK), (50, 50, BEARD_RED, STARMETAL)]
    parts = []
    for i, (dx, dy, bc, mail) in enumerate(spec):
        d = dwarf(wp_axe(mail, STARMETAL), mail=mail, plate=mail, cloth=DW_BLUE, beard_c=bc, helm=helm_open(mail),
                  shield=shield_round(STARMETAL, DW_BLUE, GOLD, GOLD, kind='rune', r=11, cx=12, cy=22))
        parts += renamed(moved(d, dx, dy), i)
    return parts


def gyro_parts(bomber=False):
    parts = []
    if bomber:
        for i, (bx, by) in enumerate(((18, 52), (18, 66), (18, 80), (76, 52), (76, 66), (76, 80))):
            parts += [(f'rackbar{i}', IRON, R(bx - 2, by - 1, bx + 8, by)),
                      (f'bomb{i}', GUNMETAL, O(bx - 1, by, bx + 7, by + 9)),
                      (f'bomb{i}.shine', FLAT(GUNMETAL[0]), PX((bx + 1, by + 2), (bx + 2, by + 1))),
                      (f'bomb{i}.fuse', FLAT(FIRE[1]), PX((bx + 3, by - 2), (bx + 4, by - 3)))]
        parts += [('strutL', IRON, L(33, 58, 24, 60, 2)), ('strutR', IRON, L(67, 58, 76, 60, 2))]
    parts += [('tailplane', BRONZE, P((34, 88), (66, 88), (70, 94), (30, 94))),
              ('tailplane.mark', FLAT(BRONZE[2]), R(30, 91, 70, 91)),
              ('fin', BRONZE, R(47, 80, 53, 99)),
              ('fin.mark', FLAT(BRONZE[2]), R(50, 82, 50, 98)),
              ('skidL', GUNMETAL, R(33, 40, 35, 80)), ('skidR', GUNMETAL, R(65, 40, 67, 80)),
              ('fuselage', BRONZE, O(35, 24, 65, 94)),
              ('fuselage.mark', FLAT(BRONZE[2]), U(R(36, 58, 64, 58), R(37, 72, 63, 72), R(50, 70, 50, 92))),
              ('fuselage.shine', FLAT(BRONZE[0]), U(R(39, 40, 40, 54), R(40, 30, 43, 31))),
              ('rivets', FLAT(GUNMETAL[1]), PX(*[(x, y) for x in (38, 61) for y in (62, 66, 76, 80)])),
              ('nose', STARMETAL_DK, O(39, 6, 61, 34)),
              ('nose.mark', FLAT(STARMETAL_DK[2]), U(R(40, 20, 60, 20), R(50, 8, 50, 32))),
              ('nose.shine', FLAT(STARMETAL_DK[0]), R(43, 11, 46, 12)),
              ('gunL', GUNMETAL, R(41, 0, 45, 22)), ('gunR', GUNMETAL, R(55, 0, 59, 22)),
              ('gun.band', BRASS, U(R(40, 8, 46, 9), R(54, 8, 60, 9), R(40, 15, 46, 16), R(54, 15, 60, 16))),
              ('gun.bore', FLAT(FIRE[2]), U(R(42, 0, 44, 1), R(56, 0, 58, 1))),
              ('gun.glow', FLAT(FIRE[0]), PX((43, 0), (57, 0))),
              ('boiler', GUNMETAL, O(38, 60, 62, 84)),
              ('boiler.mark', FLAT(GUNMETAL[2]), U(R(38, 72, 62, 72), R(50, 60, 50, 84))),
              ('boiler.band', BRASS, U(R(40, 66, 60, 67), R(40, 78, 60, 79))),
              ('stackL', GUNMETAL, O(40, 82, 47, 92)), ('stackR', GUNMETAL, O(53, 82, 60, 92)),
              ('stack.mark', FLAT(OUTLINE), U(O(42, 85, 45, 90), O(55, 85, 58, 90))),
              ('cockpit', STARMETAL_DK, O(37, 26, 63, 56)),
              ('cockpit.rim', FLAT(GOLD[1]), U(R(38, 40, 39, 44), R(61, 40, 62, 44))),
              ('pilotpad', STARMETAL, O(40, 34, 60, 50)), ('pilotpad.mark', FLAT(STARMETAL[2]), R(41, 42, 59, 42)),
              ('armL', STARMETAL, L(42, 44, 46, 34, 4)), ('armR', STARMETAL, L(58, 44, 54, 34, 4)),
              ('beardp', BEARD_RED, P((43, 36), (57, 36), (58, 28), (54, 23), (50, 22), (46, 23), (42, 28))),
              ('beardp.mark', FLAT(BEARD_RED[2]), U(L(46, 27, 46, 34), L(50, 25, 50, 34), L(54, 27, 54, 34))),
              ('helmp', STARMETAL, O(43, 33, 57, 47)),
              ('helmp.comb', FLAT(GOLD[0]), R(50, 33, 50, 46)),
              ('helmp.shine', FLAT(STARMETAL[0]), PX((46, 37), (47, 36))),
              ('goggles', FLAT(OUTLINE), R(44, 33, 56, 34)),
              ('lever', GOLD, U(R(46, 29, 47, 31), R(53, 29, 54, 31)))]
    return parts


def rotor(parts_img, bomber=False):
    """The spinning rotor: a pale translucent disc, four blades over it, a gold hub."""
    from PIL import ImageDraw
    disc = Image.new('RGBA', parts_img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(disc)
    d.ellipse((12, 22, 88, 98), fill=(220, 226, 236, 46), outline=(210, 216, 228, 92))
    parts_img.alpha_composite(disc)
    blades = []
    import math
    for k, a in enumerate((35, 125, 215, 305)):
        r = math.radians(a)
        dx, dy = math.cos(r), math.sin(r)
        px, py = -dy, dx
        pts = [(50 + px * 2, 60 + py * 2), (50 + dx * 40 + px * 3, 60 + dy * 38 + py * 3),
               (50 + dx * 41 - px * 1, 60 + dy * 39 - py * 1), (50 - px * 2, 60 - py * 2)]
        blades.append((f'blade{k}', GUNMETAL, P(*[(round(x), round(y)) for x, y in pts])))
        blades.append((f'blade{k}.mark', FLAT(GUNMETAL[0]), L(round(50 + dx * 8), round(60 + dy * 8), round(50 + dx * 36), round(60 + dy * 35))))
    blades += [('hub', GOLD, O(44, 54, 55, 65)), ('hub.mark', FLAT(GOLD[0]), PX((47, 57), (48, 57))), ('hub.cap', GUNMETAL, O(48, 58, 51, 61))]
    parts_img.alpha_composite(draw((100, 100), blades))


def gyro(bomber=False):
    im = base_image(100, 100, 'gyro' + str(bomber))
    im.alpha_composite(draw((100, 100), gyro_parts(bomber)))
    rotor(im, bomber)
    return im


# ---- war machines (transparent, no base) --------------------------------------------------------------
def wheel(name, x0, y0, x1, y1):
    mid = (y0 + y1) // 2
    return [(name, DARK_WOOD, R(x0, y0, x1, y1)),
            (name + '.tyre', GUNMETAL, U(R(x0, y0, x0, y1), R(x1, y0, x1, y1))),
            (name + '.mark', FLAT(GUNMETAL[1]), U(*[R(x0 + 1, y, x1 - 1, y) for y in range(y0 + 3, y1 - 1, 5)])),
            (name + '.hub', BRASS, R(x0 + 1, mid - 2, x1 - 1, mid + 2))]


def anvil():
    w, h = 100, 100
    parts = [('dais', STONE, R(2, 4, 97, 97)),
             ('dais.mark', FLAT(STONE[2]), U(R(2, 36, 97, 36), R(2, 66, 97, 66), R(34, 4, 34, 97), R(66, 4, 66, 97))),
             ('dais.shine', FLAT(STONE[0]), U(R(3, 5, 96, 5), R(3, 5, 3, 96))),
             ('ring', FLAT(GUNMETAL[1]), O(14, 16, 85, 85)),
             ('ring.fill', STONE, O(17, 19, 82, 82)),
             ('ring.rune', RUNE_BLUE, U(*[R(x, y, x + 1, y + 2) for x, y in ((49, 20), (49, 78), (19, 49), (79, 49), (27, 27), (71, 27), (27, 71), (71, 71))]))]
    # four braziers at the corners
    for i, (bx, by) in enumerate(((6, 8), (84, 8), (6, 84), (84, 84))):
        parts += [(f'brazier{i}', GUNMETAL, O(bx, by, bx + 9, by + 9)), (f'brazier{i}.fire', FIRE, O(bx + 2, by + 2, bx + 7, by + 7)),
                  (f'brazier{i}.glow', FLAT(FIRE[0]), PX((bx + 4, by + 4), (bx + 5, by + 3)))]
    parts += [('shadow', FLAT(STONE[2]), R(26, 40, 78, 70)),
              ('horn', GUNMETAL, P((8, 48), (28, 40), (28, 58), (14, 58))),
              ('horn.shine', FLAT(GUNMETAL[0]), L(12, 49, 27, 42)),
              ('foot', GUNMETAL, R(34, 58, 70, 72)),
              ('waist', GUNMETAL, R(38, 52, 66, 60)),
              ('anvil', GUNMETAL, R(26, 36, 80, 56)),
              ('anvil.shine', FLAT(GUNMETAL[0]), U(R(28, 37, 78, 38), R(27, 37, 27, 54))),
              ('anvil.mark', FLAT(GUNMETAL[2]), U(R(27, 55, 79, 55), R(79, 38, 79, 54))),
              ('face', FLAT((0xa0, 0xa6, 0xb4)), R(32, 40, 74, 50)),
              ('hardy', FLAT(OUTLINE), R(68, 42, 71, 45)),
              ('rune', GOLD, U(R(43, 43, 45, 47), R(47, 43, 49, 47), R(43, 45, 49, 45), R(52, 42, 58, 43), R(55, 42, 56, 49))),
              ('glow', RUNE_BLUE, PX((34, 45), (36, 47), (62, 47), (64, 45), (40, 66), (50, 66), (60, 66))),
              ('hammer', STARMETAL, R(36, 76, 52, 84)), ('hammer.mark', FLAT(STARMETAL[2]), R(36, 80, 52, 80)),
              ('hammer.haft', WOOD, R(52, 79, 64, 81))]
    return (w, h), parts


def flame_cannon():
    w, h = 50, 75
    parts = wheel('wheelL', 0, 36, 8, 66) + wheel('wheelR', 42, 36, 50, 66)
    parts += [('trail', WOOD, P((20, 56), (30, 56), (29, 72), (21, 72))),
              ('trail.mark', FLAT(WOOD[2]), U(R(21, 70, 29, 70), R(25, 58, 25, 70))),
              ('spade', GUNMETAL, R(18, 71, 32, 74)),
              ('carriage', WOOD, R(9, 32, 41, 58)),
              ('carriage.mark', FLAT(WOOD[2]), R(9, 45, 41, 45)),
              ('axle', GUNMETAL, R(7, 48, 43, 51)),
              ('barrel', BRASS, P((19, 8), (31, 8), (33, 14), (31, 40), (19, 40), (17, 14))),
              ('barrel.mark', FLAT(BRASS[2]), U(R(18, 18, 32, 18), R(18, 28, 32, 28), R(25, 14, 25, 38))),
              ('barrel.shine', FLAT(BRASS[0]), U(R(20, 10, 22, 10), R(19, 14, 19, 36))),
              ('muzzle', GUNMETAL, P((17, 6), (33, 6), (31, 14), (19, 14))),
              ('muzzle.bore', FLAT(FIRE[2]), R(20, 6, 30, 8)),
              ('boiler', BRONZE, O(11, 34, 39, 62)),
              ('boiler.mark', FLAT(BRONZE[2]), U(R(11, 48, 38, 48), R(25, 36, 25, 61), R(17, 40, 17, 56), R(33, 40, 33, 56))),
              ('boiler.shine', FLAT(BRONZE[0]), U(R(16, 38, 24, 38), R(13, 42, 13, 50))),
              ('rivets', FLAT(GUNMETAL[1]), PX(*[(x, y) for x in (15, 35) for y in (42, 54)])),
              ('gauge', GOLD, O(22, 40, 28, 46)), ('gauge.mark', FLAT(OUTLINE), PX((25, 43), (24, 42), (26, 44))),
              ('valve', CLOTH_RED, R(29, 52, 35, 54)),
              ('pipe', GUNMETAL, R(24, 32, 26, 40)),
              ('flame', FIRE, P((14, 6), (18, 2), (20, 4), (22, -1), (25, 3), (28, -1), (30, 4), (33, 2), (36, 6))),
              ('flame.core', FLAT(FIRE[0]), P((21, 5), (25, 1), (29, 5))),
              ('flame.mark', FLAT(FIRE[2]), PX((16, 5), (34, 5), (23, 3), (27, 3)))]
    return (w, h), parts


def hewer():
    w, h = 50, 75
    parts = wheel('wheelL', 0, 40, 8, 68) + wheel('wheelR', 42, 40, 50, 68)
    parts += [('frame', WOOD, R(9, 30, 41, 70)), ('frame.mark', FLAT(WOOD[2]), U(R(9, 50, 41, 50), R(25, 30, 25, 70))),
              ('boiler', GUNMETAL, O(12, 44, 38, 66)), ('boiler.mark', FLAT(GUNMETAL[2]), U(R(12, 55, 37, 55), R(25, 45, 25, 65))),
              ('stack', GUNMETAL, O(21, 50, 29, 58)), ('stack.mark', FLAT(OUTLINE), O(23, 52, 27, 56)),
              ('crank', IRON, R(24, 66, 26, 74)), ('crank.handle', DARK_WOOD, R(20, 72, 30, 74)),
              ('arm', GUNMETAL, R(20, 24, 30, 42)),
              ('drum', GUNMETAL, O(8, 2, 42, 34)),
              ('drum.mark', FLAT(GUNMETAL[2]), U(L(10, 18, 40, 18), L(25, 4, 25, 32), L(14, 8, 36, 28), L(36, 8, 14, 28))),
              ('hub', BRASS, O(20, 13, 30, 23))]
    for i, (px, py, qx, qy, rx, ry) in enumerate(((25, -1, 30, 7, 20, 7), (47, 18, 38, 22, 38, 14), (3, 18, 12, 22, 12, 14), (25, 37, 30, 29, 20, 29),
                                                  (41, 3, 38, 11, 33, 6), (9, 3, 12, 11, 17, 6), (41, 33, 33, 28, 38, 24), (9, 33, 17, 28, 12, 24))):
        parts += [(f'blade{i}', STEEL, P((px, py), (qx, qy), (rx, ry))), (f'blade{i}.mark', FLAT(STEEL[2]), L(qx, qy, rx, ry))]
    return (w, h), parts


def machine_image(fn):
    size, parts = fn()
    return draw(size, parts)


# ---- the catalogue -------------------------------------------------------------------------------
def model(parts, seed):
    return T.on_base((25, 25), parts, seed)


def _roles(name, fn):
    out = {}
    for role in ('', 'champion', 'standard', 'musician'):
        k = 'tow-dw-' + name + ('-' + role if role else '')
        out[k] = (lambda role=role, k=k: model(fn(role), k))
    return out


SPRITES = {}
for _n, _f in (('warrior', warrior), ('longbeard', longbeard), ('hammerer', hammerer), ('iron-guard', iron guard),
               ('fire-guard', fire guard), ('miner', miner), ('slayer', slayer)):
    SPRITES.update(_roles(_n, _f))
for _n, _f in (('quarreller', quarreller), ('thunderer', thunderer), ('ranger', ranger)):
    for _r in ('', 'champion'):
        _k = 'tow-dw-' + _n + ('-' + _r if _r else '')
        SPRITES[_k] = (lambda f=_f, r=_r, k=_k: model(f(r), k))
SPRITES.update({
    'tow-dw-king': lambda: model(king(), 'k'),
    'tow-dw-thane': lambda: model(thane(), 't'),
    'tow-dw-thane-bsb': lambda: model(thane_bsb(), 'tb'),
    'tow-dw-runesmith': lambda: model(runesmith(), 'r'),
    'tow-dw-engineer': lambda: model(engineer(), 'e'),
    'tow-dw-slayer-hero': lambda: model(slayer('champion', hero=True), 'sh'),
    'tow-dw-crew': lambda: model(crew(), 'c'),
    'tow-dw-rotor-craft': lambda: gyro(False),
    'tow-dw-rotor-bomber': lambda: gyro(True),
    'tow-dw-shieldbearers': lambda: _shield_img(),
    'tow-dw-anvil': lambda: machine_image(anvil),
    'tow-dw-flame-cannon': lambda: machine_image(flame_cannon),
    'tow-dw-goblin-hewer': lambda: machine_image(hewer),
})


def _shield_img():
    im = base_image(100, 100, 'sb')
    im.alpha_composite(draw((100, 100), shieldbearers()))
    return im


REGIMENTS = [(['tow-dw-warrior-standard', 'tow-dw-warrior-champion', 'tow-dw-warrior-musician'], 'tow-dw-warrior', 5, 3),
             (['tow-dw-longbeard-standard', 'tow-dw-longbeard-champion', 'tow-dw-longbeard-musician'], 'tow-dw-longbeard', 5, 3),
             (['tow-dw-iron-guard-standard', 'tow-dw-iron-guard-champion', 'tow-dw-iron-guard-musician'], 'tow-dw-iron-guard', 5, 3),
             (['tow-dw-hammerer-standard', 'tow-dw-hammerer-champion', 'tow-dw-hammerer-musician'], 'tow-dw-hammerer', 5, 2),
             (['tow-dw-thunderer-champion'], 'tow-dw-thunderer', 5, 2),
             (['tow-dw-quarreller-champion'], 'tow-dw-quarreller', 5, 2),
             (['tow-dw-slayer-standard', 'tow-dw-slayer-champion', 'tow-dw-slayer-musician'], 'tow-dw-slayer', 5, 2)]
