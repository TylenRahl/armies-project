"""13 genuinely different Lizard Warrior designs, each its own silhouette (head shape, body, crest, tail, pose).
Writes previews/tow-lizard-13.png and a copy beside this file."""
import os, shutil
from PIL import Image, ImageDraw, ImageFont
import tow_sprites as T
from tow_sprites import (R, O, L, P, PX, U, M, C, FLAT, IVORY, GOLD, WOOD, DARK_WOOD, LEATHER, STEEL, YELLOW, GUNMETAL, RAG,
                         on_base, hand)
import tow_lizardmen_designs as D1
from tow_lizardmen_designs import BLUE, GREEN, TEAL, OCHRE, DARKJ, CREST_RED, OBS, JADE, rr, sun

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, '..', 'public')
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
LIME = [(0xb0, 0xd8, 0x58), (0x7c, 0xa8, 0x34), (0x4a, 0x6c, 0x1c)]
SAND = [(0xe4, 0xcc, 0x94), (0xbc, 0x9c, 0x62), (0x84, 0x68, 0x3e)]
BROWNG = [(0x9c, 0x8c, 0x68), (0x6a, 0x5c, 0x3e), (0x3e, 0x36, 0x26)]
LAV = [(0xa8, 0x9c, 0xd8), (0x78, 0x6c, 0xb0), (0x4c, 0x42, 0x7c)]
OLIVE = [(0x7c, 0x88, 0x4c), (0x52, 0x5e, 0x30), (0x30, 0x3a, 0x1c)]
BONE = [(0xe8, 0xe0, 0xc8), (0xb8, 0xae, 0x90), (0x82, 0x78, 0x5c)]
ORANGE = [(0xf0, 0xa0, 0x38), (0xc8, 0x70, 0x1c), (0x84, 0x44, 0x0c)]
RED = CREST_RED
BLUEFEA = [(0x58, 0x9c, 0xe0), (0x34, 0x6c, 0xb0), (0x1c, 0x40, 0x78)]
NOSE = FLAT((0x20, 0x20, 0x1c))


def ptail(pts, sc, name='tail'):
    """A thick tail along pts [(x, y, half_width)] -- the picture's back."""
    left = [(x - w, y) for x, y, w in pts]
    right = [(x + w, y) for x, y, w in pts]
    return [(name, sc, P(*(left + right[::-1])))]


def fist(x, y, sc, r=3):
    return [hand(f'fist{x}_{y}', x, y, sc, r), (f'claw{x}_{y}.mark', FLAT(IVORY[0]), U(R(x - 2, y - r - 1, x - 2, y - r - 1), R(x, y - r - 1, x, y - r - 1), R(x + 2, y - r - 1, x + 2, y - r - 1)))]


def eye(x, y, big=False):
    return [(f'eye{x}.mark', FLAT(YELLOW[0]), R(x, y, x + (1 if not big else 2), y + 1)), (f'pupil{x}.mark', FLAT(T.OUTLINE), R(x + (1 if big else 0), y, x + (1 if big else 0), y))]


# ---- weapons ----
def macuahuitl(x=40, y0=0):
    """A flat wooden sword-club, a jagged edge of obsidian blades down both sides, a pointed tip."""
    p = [('mac.haft', LEATHER, R(x - 1, y0 + 25, x, y0 + 33)), ('mac.grip', GOLD, R(x - 2, y0 + 30, x + 1, y0 + 31)),
         ('mac', WOOD, P((x - 3, y0 + 6), (x, y0), (x + 3, y0 + 6), (x + 3, y0 + 25), (x - 3, y0 + 25))),
         ('mac.mark', FLAT(WOOD[2]), R(x, y0 + 4, x, y0 + 23))]
    teeth = []
    for yy in range(y0 + 5, y0 + 24, 4):
        teeth.append(P((x + 3, yy), (x + 7, yy + 2), (x + 3, yy + 4)))
        teeth.append(P((x - 3, yy), (x - 7, yy + 2), (x - 3, yy + 4)))
    p += [('mac.obs', OBS, U(*teeth)), ('mac.shine', FLAT((0x8a, 0x8a, 0xa0)), U(*[R(x + 4, yy + 2, x + 4, yy + 2) for yy in range(y0 + 5, y0 + 24, 4)]))]
    return p


def spear(x=40, top=0):
    return [('shaft', WOOD, R(x, top + 8, x, top + 48)), ('point', OBS, P((x - 3, top + 9), (x, top), (x + 3, top + 9))),
            ('point.mark', FLAT((0x8a, 0x8a, 0xa0)), R(x, top + 3, x, top + 7)), ('tassel', JADE, R(x - 1, top + 10, x + 1, top + 12)),
            ('bind', GOLD, R(x - 1, top + 9, x + 1, top + 9))]


def axe(x=40, flip=False):
    p = [('shaft', WOOD, R(x, 8, x + 1, 44)),
         ('head', OBS, T.M(O(x - 8, 1, x + 5, 18), O(x - 12, 3, x - 1, 16))),
         ('head.gold', GOLD, R(x - 1, 8, x + 2, 10)), ('head.shine', FLAT((0x8a, 0x8a, 0xa0)), R(x - 6, 4, x - 4, 4)),
         ('spike', OBS, P((x + 1, 7), (x + 7, 8), (x + 1, 11)))]
    return p


# ---- shields ----
def shield(kind, cx, cy, face=JADE, w=14, h=18):
    x0, y0 = cx - w // 2, cy - h // 2
    if kind == 'round':
        base = [('shield', GOLD, O(x0, y0, x0 + w, y0 + h)), ('shield.in', face, O(x0 + 2, y0 + 2, x0 + w - 2, y0 + h - 2))]
    elif kind == 'oval':
        base = [('shield', GOLD, rr(x0, y0, x0 + w, y0 + h, 5)), ('shield.in', face, rr(x0 + 2, y0 + 2, x0 + w - 2, y0 + h - 2, 4))]
    elif kind == 'square':
        base = [('shield', GOLD, rr(x0, y0, x0 + w, y0 + h, 2)), ('shield.in', face, rr(x0 + 2, y0 + 2, x0 + w - 2, y0 + h - 2, 1))]
    else:
        base = [('shield', GOLD, P((cx, y0), (x0 + w, y0 + h // 3), (x0 + w, y0 + 2 * h // 3), (cx, y0 + h), (x0, y0 + 2 * h // 3), (x0, y0 + h // 3))),
                ('shield.in', face, P((cx, y0 + 2), (x0 + w - 2, y0 + h // 3 + 1), (x0 + w - 2, y0 + 2 * h // 3 - 1), (cx, y0 + h - 2), (x0 + 2, y0 + 2 * h // 3 - 1), (x0 + 2, y0 + h // 3 + 1)))]
    return base + sun(cx, cy, 2 if w < 12 else 3)


# ======================= the 13 =======================
def d1():   # wide rounded wedge head, jaw line, narrow neck, small body
    sc = BLUE
    p = ptail([(25, 40, 7), (25, 45, 5), (27, 49, 2)], sc)
    p += [('body', sc, O(13, 30, 37, 46)), ('shL', sc, O(7, 32, 17, 43)), ('shR', sc, O(33, 32, 43, 43)),
          ('neck', sc, R(21, 24, 29, 32)),
          ('head', sc, P((11, 24), (14, 13), (20, 6), (25, 1), (30, 6), (36, 13), (39, 24), (32, 28), (18, 28))),
          ('head.lt', FLAT(sc[0]), U(R(19, 9, 22, 9), R(28, 9, 31, 9))),
          ('jaw.mark', FLAT(sc[2]), U(L(13, 25, 19, 27, 1), L(37, 25, 31, 27, 1), R(18, 27, 32, 27))),
          ('teeth.mark', FLAT(IVORY[0]), U(R(24, 2, 24, 2), R(26, 2, 26, 2), R(22, 4, 22, 4), R(28, 4, 28, 4))),
          ('nostril.mark', NOSE, U(R(24, 4, 24, 4), R(26, 4, 26, 4)))] + eye(17, 14) + eye(31, 14)
    p += shield('round', 7, 30) + fist(8, 33, sc) + macuahuitl(44, 8) + fist(43, 40, sc)
    return p


def d2():   # leaning forward, arms thrown wide, small head, axe far right, shield far left
    sc = GREEN
    p = ptail([(24, 42, 6), (21, 46, 4), (18, 49, 2)], sc)
    p += [('body', sc, P((17, 22), (33, 22), (36, 36), (30, 45), (20, 45), (14, 36))),
          ('arm', sc, L(18, 27, 5, 29, 6)), ('arm2', sc, L(32, 27, 46, 28, 6)),
          ('shL', sc, O(12, 21, 21, 31)), ('shR', sc, O(29, 21, 38, 31)),
          ('neck', sc, R(22, 16, 28, 24)), ('head', sc, O(19, 8, 31, 22)), ('snout', sc, rr(22, 1, 28, 12, 2)),
          ('crest', RED, P((25, 22), (22, 28), (25, 34), (28, 28))),
          ('teeth.mark', FLAT(IVORY[0]), U(R(23, 1, 23, 1), R(25, 1, 25, 1), R(27, 1, 27, 1)))] + eye(20, 13) + eye(29, 13)
    p += shield('oval', 6, 28, BLUE, 12, 24) + fist(5, 30, sc) + axe(45) + fist(46, 28, sc)
    return p


def d3():   # T-rex: huge head, tiny body and arms, a club held out sideways
    sc = OCHRE
    p = ptail([(25, 40, 8), (25, 45, 6), (24, 49, 3)], sc)
    p += [('body', sc, O(16, 28, 34, 46)),
          ('head', sc, P((8, 28), (6, 17), (12, 8), (19, 2), (31, 2), (38, 8), (44, 17), (42, 28), (33, 30), (17, 30))),
          ('head.lt', FLAT(sc[0]), R(20, 3, 30, 4)),
          ('brow', sc, U(P((8, 17), (14, 11), (21, 13), (18, 18)), P((44, 17), (36, 11), (29, 13), (32, 18)))),
          ('head.mark', FLAT(sc[2]), U(R(20, 22, 30, 22), R(24, 6, 24, 18))),
          ('teeth.mark', FLAT(IVORY[0]), U(*[R(x, 3, x, 3) for x in (21, 23, 25, 27, 29)] + [R(9, y, 9, y) for y in (19, 22, 25)] + [R(41, y, 41, y) for y in (19, 22, 25)])),
          ('nostril.mark', NOSE, U(R(22, 5, 22, 6), R(28, 5, 28, 6)))] + eye(13, 15) + eye(36, 15)
    p += [('armL', sc, L(18, 38, 13, 38, 3)), ('armR', sc, L(32, 38, 36, 38, 3))]
    p += shield('round', 6, 40, JADE, 10, 12) + fist(12, 38, sc, 2)
    p += [('club', WOOD, R(36, 37, 49, 40)), ('club.t', OBS, U(*[P((xx, 37), (xx + 2, 34), (xx + 3, 37)) for xx in (38, 42, 46)] + [P((xx, 40), (xx + 2, 43), (xx + 3, 40)) for xx in (38, 42, 46)]))]
    p += fist(36, 38, sc, 2)
    return p


def d4():   # raptor: slim, long thin snout, sickle claws, stiff straight tail
    sc = TEAL
    p = ptail([(25, 42, 3), (25, 46, 2), (25, 49, 1)], sc)
    p += [('legL', sc, O(14, 34, 22, 45)), ('legR', sc, O(28, 34, 36, 45)),
          ('claw', IVORY, U(P((15, 36), (7, 32), (9, 40)), P((35, 36), (43, 32), (41, 40)))),
          ('claw2', FLAT(BONE[2]), U(R(10, 35, 11, 36), R(39, 35, 40, 36))),
          ('body', sc, O(18, 22, 32, 44)), ('stripe', FLAT(sc[2]), U(R(19, 28, 31, 28), R(19, 33, 31, 33), R(20, 38, 30, 38))),
          ('neck', sc, R(22, 14, 28, 24)), ('head', sc, P((21, 18), (20, 10), (23, 2), (27, 2), (30, 10), (29, 18))),
          ('feather', RED, U(P((25, 22), (20, 26), (24, 28)), P((25, 22), (30, 26), (26, 28)))),
          ('teeth.mark', FLAT(IVORY[0]), U(R(22, 4, 22, 4), R(22, 6, 22, 6), R(28, 4, 28, 4), R(28, 6, 28, 6)))] + eye(21, 11) + eye(28, 11)
    p += shield('round', 6, 24, JADE, 10, 12) + fist(8, 28, sc, 2) + spear(40, 2) + fist(40, 28, sc, 2)
    return p


def d5():   # chameleon: turret eyes, coiled ring tail, curled casque
    sc = LIME
    p = [('tail', sc, M(O(12, 34, 38, 50), O(19, 39, 31, 46))), ('tail.mark', FLAT(sc[2]), U(R(14, 40, 15, 41), R(35, 40, 36, 41), R(24, 34, 26, 34)))]
    p += [('body', sc, O(14, 22, 36, 38)), ('shL', sc, O(9, 24, 19, 34)), ('shR', sc, O(31, 24, 41, 34)),
          ('casque', RED, M(O(18, 14, 32, 30), O(22, 19, 28, 25))), ('casque.mark', FLAT(RED[2]), R(25, 15, 25, 17)),
          ('head', sc, O(18, 6, 32, 22)), ('snout', sc, rr(21, 1, 29, 10, 2)),
          ('eyeL', sc, O(11, 8, 19, 17)), ('eyeR', sc, O(31, 8, 39, 17)),
          ('eyeL.in', FLAT(YELLOW[0]), O(13, 10, 17, 15)), ('eyeR.in', FLAT(YELLOW[0]), O(33, 10, 37, 15)),
          ('pupil.mark', FLAT(T.OUTLINE), U(R(14, 12, 15, 13), R(35, 12, 36, 13)))]
    p += shield('round', 8, 34, JADE, 12, 14) + fist(10, 30, sc) + spear(43, 6) + fist(42, 30, sc)
    return p


def d6():   # iguana: long slim body, a ridge of tall spines down the centre, dewlap, whip tail
    sc = ORANGE
    sc2 = [(0xa4, 0xc8, 0x48), (0x72, 0x98, 0x2c), (0x44, 0x60, 0x18)]
    sc = sc2
    p = ptail([(25, 40, 5), (24, 44, 3), (27, 47, 2), (25, 49, 1)], sc)
    p += [('body', sc, O(17, 18, 33, 44)), ('legs', sc, U(O(11, 26, 19, 34), O(31, 26, 39, 34), O(12, 36, 20, 44), O(30, 36, 38, 44))),
          ('neck', sc, R(22, 10, 28, 20)), ('head', sc, O(20, 4, 30, 14)), ('snout', sc, rr(22, 0, 28, 7, 2)),
          ('dewlap', ORANGE, P((22, 14), (28, 14), (26, 22), (24, 22))),
          ('spines', ORANGE, U(*[P((25, y), (25 + (7 if i % 2 else -7), y + 1), (25, y + 4)) for i, y in enumerate(range(18, 44, 4))])),
          ('spines.mark', FLAT(ORANGE[2]), R(25, 18, 25, 44))] + eye(20, 8) + eye(29, 8)
    p += shield('oval', 6, 30, JADE, 11, 18) + fist(8, 32, sc, 2) + macuahuitl(44, 10) + fist(43, 34, sc, 2)
    return p


def d7():   # horned lizard: flat round disc, crown of horns round the head, spiky rim, stub tail
    sc = SAND
    p = [('tail', sc, P((21, 44), (29, 44), (27, 49), (23, 49))),
         ('rim', BONE, U(*[P((int(25 + 21 * dx), int(30 + 15 * dy)), (int(25 + 25 * dx), int(30 + 19 * dy)), (int(25 + 20 * dx + 3 * dy), int(30 + 14 * dy - 3 * dx))) for dx, dy in
                           ((1, 0), (-1, 0), (0, 1), (.7, .7), (-.7, .7), (.8, -.4), (-.8, -.4))])),
         ('body', sc, O(6, 16, 44, 46)), ('body.mark', FLAT(sc[2]), U(*[R(x, y, x + 1, y) for x, y in ((12, 24), (36, 28), (18, 38), (32, 40), (24, 32), (10, 34), (40, 36))])),
         ('hornsB', BONE, U(P((17, 20), (10, 15), (16, 14)), P((33, 20), (40, 15), (34, 14)), P((15, 14), (9, 9), (17, 11)), P((35, 14), (41, 9), (33, 11)),
                           P((19, 10), (15, 4), (22, 8)), P((31, 10), (35, 4), (28, 8)))),
         ('head', sc, O(18, 6, 32, 22)), ('snout', sc, rr(22, 1, 28, 9, 2)),
         ('hornC', BONE, U(P((22, 8), (21, 2), (24, 8)), P((28, 8), (29, 2), (26, 8))))] + eye(20, 13) + eye(29, 13)
    p += shield('round', 7, 30, JADE, 12, 14) + fist(9, 32, sc, 2) + spear(44, 4) + fist(42, 30, sc, 2)
    return p


def d8():   # frilled lizard: a huge frill fanned behind and around the head, small body
    sc = BROWNG
    p = ptail([(25, 42, 5), (27, 46, 4), (24, 49, 2)], sc)
    p += [('body', sc, O(17, 26, 33, 44)), ('shL', sc, O(11, 27, 21, 37)), ('shR', sc, O(29, 27, 39, 37)),
          ('frill', ORANGE, P((25, 28), (8, 26), (3, 17), (9, 9), (17, 14), (25, 11), (33, 14), (41, 9), (47, 17), (42, 26))),
          ('frill.mark', FLAT(ORANGE[2]), U(L(25, 26, 8, 14, 1), L(25, 26, 14, 24, 1), L(25, 26, 42, 24, 1), L(25, 26, 42, 14, 1), L(25, 26, 25, 13, 1))),
          ('frill.dot', RED, U(O(6, 15, 10, 19), O(40, 15, 44, 19))),
          ('neck', sc, R(22, 14, 28, 26)), ('head', sc, O(20, 6, 30, 20)), ('snout', sc, rr(22, 0, 28, 9, 2)),
          ('teeth.mark', FLAT(IVORY[0]), U(R(23, 1, 23, 1), R(27, 1, 27, 1)))] + eye(20, 12) + eye(29, 12)
    p += shield('round', 8, 38, JADE, 12, 14) + fist(10, 32, sc, 2) + spear(46, 6) + fist(45, 32, sc, 2)
    return p


def d9():   # ankylosaur-ish: wide low armoured shell of bony plates, tiny head, spiked club tail
    sc = OLIVE
    p = ptail([(25, 40, 6), (25, 45, 4)], sc)
    p += [('tailclub', BONE, O(17, 42, 33, 50)), ('tailclub.spk', STEEL, U(P((17, 46), (12, 46), (17, 43)), P((33, 46), (38, 46), (33, 43)), P((25, 50), (25, 52), (27, 50))))]
    p += [('shell', sc, rr(5, 14, 45, 44, 8))]
    for r in range(3):
        for c in range(5):
            x0, y0 = 8 + c * 7 + (r % 2) * 3, 17 + r * 9
            p.append((f'plate{r}{c}', BONE, rr(x0, y0, x0 + 5, y0 + 6, 2)))
    p += [('spikes', STEEL, U(*[P((4, y), (0, y + 2), (5, y + 4)) for y in (18, 28, 38)] + [P((46, y), (50, y + 2), (45, y + 4)) for y in (18, 28, 38)])),
          ('neck', sc, R(21, 10, 29, 16)), ('head', sc, rr(18, 3, 32, 14, 4)),
          ('beak', BONE, rr(21, 1, 29, 6, 1))] + eye(19, 8) + eye(30, 8)
    p += shield('square', 6, 30, JADE, 9, 12) + fist(8, 28, sc, 2) + axe(43) + fist(44, 28, sc, 2)
    return p


def d10():  # gecko: wide flat head with huge side eyes, toe-pad hands, slim body, wavy tail
    sc = LAV
    p = ptail([(25, 36, 4), (22, 41, 3), (28, 45, 2), (24, 49, 1)], sc)
    p += [('body', sc, O(18, 22, 32, 40)), ('legs', sc, U(O(11, 28, 19, 36), O(31, 28, 39, 36), O(13, 36, 21, 44), O(29, 36, 37, 44))),
          ('head', sc, O(10, 4, 40, 24)), ('snout', sc, rr(20, 0, 30, 8, 3)),
          ('eyeL', sc, O(4, 8, 14, 18)), ('eyeR', sc, O(36, 8, 46, 18)),
          ('eyeL.in', FLAT(YELLOW[0]), O(6, 10, 12, 16)), ('eyeR.in', FLAT(YELLOW[0]), O(38, 10, 44, 16)),
          ('slit.mark', FLAT(T.OUTLINE), U(R(9, 11, 9, 15), R(41, 11, 41, 15))),
          ('spots.mark', FLAT(sc[2]), U(R(20, 12, 22, 12), R(28, 14, 30, 14), R(24, 8, 25, 8)))]
    p += shield('round', 6, 36, JADE, 10, 12)
    for (x, y) in ((8, 32), (42, 28)):
        p += [('pad%d' % x, sc, O(x - 4, y - 4, x + 4, y + 4)), ('pad%d.mark' % x, FLAT(sc[2]), U(R(x - 3, y - 4, x - 3, y - 4), R(x, y - 5, x, y - 5), R(x + 3, y - 4, x + 3, y - 4)))]
    p += macuahuitl(44, 14)
    return p


def d11():  # monitor lizard: long neck, small head, forked tongue, banded long body
    sc = BROWNG
    p = ptail([(25, 42, 5), (25, 46, 3), (27, 49, 1)], sc)
    p += [('body', sc, O(15, 28, 35, 47)), ('bands', FLAT(sc[2]), U(R(16, 33, 34, 33), R(15, 37, 35, 37), R(16, 41, 34, 41), R(18, 45, 32, 45))),
          ('legs', sc, U(O(8, 30, 17, 38), O(33, 30, 42, 38))),
          ('neck', sc, R(21, 8, 29, 30)), ('neck.mark', FLAT(sc[2]), U(R(21, 14, 29, 14), R(21, 20, 29, 20), R(21, 26, 29, 26))),
          ('head', sc, O(20, 3, 30, 12)), ('tongue.mark', FLAT(RED[0]), U(R(25, 0, 25, 2), R(24, 0, 24, 0), R(26, 0, 26, 0)))] + eye(20, 6) + eye(29, 6)
    p += shield('oval', 6, 30, JADE, 10, 16) + fist(8, 32, sc, 2) + spear(40, 6) + fist(40, 32, sc, 2)
    return p


def d12():  # feathered: a fan of long quills behind and around the head
    sc = TEAL
    p = ptail([(25, 40, 6), (25, 45, 4), (25, 49, 2)], sc)
    qs = []
    cols = [JADE, RED, BLUEFEA, GOLD, BLUEFEA, RED, JADE]
    for i, (ex, ey) in enumerate(((3, 28), (3, 19), (7, 10), (25, 7), (43, 10), (47, 19), (47, 28))):
        qs.append((f'quill{i}', cols[i], L(25, 24, ex, ey, 4)))
        qs.append((f'quill{i}.mark', FLAT(cols[i][2]), L(25, 24, ex, ey, 1)))
    p += qs
    p += [('body', sc, O(13, 26, 37, 44)), ('shL', sc, O(8, 28, 18, 38)), ('shR', sc, O(32, 28, 42, 38)),
          ('neck', sc, R(22, 14, 28, 28)), ('head', sc, O(19, 6, 31, 20)), ('snout', sc, rr(21, 1, 29, 10, 2)),
          ('teeth.mark', FLAT(IVORY[0]), U(R(23, 2, 23, 2), R(27, 2, 27, 2)))] + eye(20, 11) + eye(29, 11)
    p += shield('hex', 7, 38, JADE, 12, 14) + fist(9, 33, sc, 2) + macuahuitl(45, 10) + fist(44, 36, sc, 2)
    return p


def d13():  # Aztec-styled: gold head-dress band with horns of gold, big jade shoulder plates, gold breastplate
    sc = DARKJ
    p = ptail([(25, 40, 7), (25, 45, 5), (26, 49, 2)], sc)
    p += [('body', sc, O(11, 24, 39, 44)),
          ('breast', GOLD, rr(17, 30, 33, 42, 3)), ('breast.mark', FLAT(GOLD[2]), U(R(25, 32, 25, 40), R(20, 36, 30, 36))),
          ('padL', JADE, rr(2, 24, 15, 38, 4)), ('padR', JADE, rr(35, 24, 48, 38, 4)),
          ('padL.rim', GOLD, R(3, 36, 14, 37)), ('padR.rim', GOLD, R(36, 36, 47, 37)),
          ('padL.mark', FLAT(JADE[2]), R(7, 28, 10, 28)), ('padR.mark', FLAT(JADE[2]), R(40, 28, 43, 28)),
          ('wingL', GOLD, P((18, 17), (6, 13), (3, 5), (10, 8), (18, 11))), ('wingR', GOLD, P((32, 17), (44, 13), (47, 5), (40, 8), (32, 11))),
          ('wingL.mark', FLAT(GOLD[2]), L(8, 9, 16, 14, 1)), ('wingR.mark', FLAT(GOLD[2]), L(42, 9, 34, 14, 1)),
          ('neck', sc, R(21, 20, 29, 26)),
          ('head', sc, P((18, 22), (17, 12), (21, 6), (22, 2), (28, 2), (29, 6), (33, 12), (32, 22))),
          ('band', GOLD, R(17, 12, 33, 15)), ('band.gem', JADE, R(24, 12, 26, 15)),
          ('teeth.mark', FLAT(IVORY[0]), U(R(23, 3, 23, 3), R(27, 3, 27, 3)))] + eye(19, 18) + eye(30, 18)
    p += shield('square', 8, 36, JADE, 11, 14)
    p += axe(46) + fist(45, 30, sc) + fist(8, 30, sc)
    return p


DESIGNS = [('1', 'Wide wedge head, jaw line', d1), ('2', 'Arms thrown wide, leaning, axe', d2), ('3', 'T-rex head, tiny body', d3),
           ('4', 'Raptor, sickle claws, slim', d4), ('5', 'Chameleon: coiled tail, turret eyes', d5), ('6', 'Iguana, tall spine ridge', d6),
           ('7', 'Horned lizard, flat disc, crown', d7), ('8', 'Frilled lizard, huge frill', d8), ('9', 'Armoured plates, club tail', d9),
           ('10', 'Gecko, huge eyes, toe pads', d10), ('11', 'Monitor, long neck, tongue', d11), ('12', 'Feather quills fan, hex shield', d12),
           ('13', 'Aztec gold headband, jade plates', d13)]


def regiment(im):
    r = Image.new('RGBA', (250, 150))
    for i in range(5):
        for j in range(3):
            r.paste(im, (i * 50, j * 50))
    return r.resize((500, 300), Image.NEAREST)


def main():
    img = os.path.join(PUB, 'tow', 'images')
    ld = lambda n: Image.open(os.path.join(img, n + '.png')).convert('RGBA')
    top = [('crocodile design 1 (now Crocodilian)', on_base((25, 25), D1.DESIGNS[0][2](), 7)), ('Rat Warrior', ld('tow-sk-rat-warrior'))]
    items = [(f'{n}. {c}', on_base((25, 25), f(), 7 + int(n))) for n, c, f in DESIGNS]
    cw, ch = 840, 345
    rows = (len(items) + 1) // 2
    sheet = Image.new('RGB', (1700, 36 + 230 + rows * ch), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((10, 10), '13 Lizard Warriors, each a different silhouette (top-down, facing up)', font=FONT, fill=(255, 255, 255))
    for i, (label, im) in enumerate(top):
        x, y = 10 + i * 270, 36
        d.text((x, y), label, font=FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((200, 200), Image.NEAREST).convert('RGB'), (x, y + 22))
    for i, (label, im) in enumerate(items):
        x, y = 10 + (i % 2) * cw, 270 + (i // 2) * ch
        d.text((x, y), label, font=FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((300, 300), Image.NEAREST).convert('RGB'), (x, y + 22))
        sheet.paste(regiment(im).convert('RGB'), (x + 315, y + 22))
    out = os.path.join(PUB, 'lab', 'previews', 'tow-lizard-13.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-lizard-13.png'))
    print(sheet.size)


if __name__ == '__main__':
    main()
