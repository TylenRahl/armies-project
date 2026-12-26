# THE EARLIER EDITION, RATMEN, REDRAWN (2026-10-13) on the approved rat warrior figure (previews/tow-ratmen-designs.png):
# a rat-man from above, facing up -- narrow hunched body, a pointed snout with whiskers and a pink nose, big round
# ears, a long pink tail trailing behind (the bottom of the picture), mangy fur, ragged cloth and rusty scrap, a
# rusty blade at the right, a ragged shield on the left arm in some. Kits (EXTRA) and the five-look mix (VARIANTS)
# as the Dwarfs and Orcs. Preview only: python3 tools/art/tow_redraw.py sheet sk
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_sprites as T
import tow_ratmen_designs as D
from tow_sprites import (R, O, L, P, PX, U, C, M, FLAT, draw, on_base, hand, moved, mirrored_x, base_image,
                         IRON, BLACK_IRON, STEEL, LEATHER, WOOD, DARK_WOOD, GOLD, BRASS, IVORY, CLOTH_BLACK, CLOTH_GREY,
                         CLOTH_RED, RAG, YELLOW, SNOUT, GLOW_GREEN, OUTLINE, GUNMETAL, TUNIC, ROBE)
from tow_ratmen_designs import (FUR_BROWN, FUR_GREY, FUR_BLACK, FUR_TAN, PINK, WHISK, RUST, STEELRUST, RAGS, RAGS_RED, rr,
                                s_round, s_kite, s_sheet, s_buckler)
from PIL import Image

RAGS_GREEN = [(0x6e, 0x86, 0x4a), (0x4a, 0x5e, 0x30), (0x2c, 0x3c, 0x1c)]
RAGS_YELLOW = [(0xa8, 0xa0, 0x4a), (0x7c, 0x74, 0x30), (0x4c, 0x46, 0x1c)]
RAGS_BLACK = [(0x4a, 0x48, 0x4e), (0x2c, 0x2a, 0x32), (0x18, 0x16, 0x1c)]
WARP = [(0xd8, 0xff, 0x90), (0x90, 0xf0, 0x48), (0x48, 0xb4, 0x24)]
FUR_DARK = [(0x58, 0x4c, 0x46), (0x38, 0x30, 0x2c), (0x22, 0x1c, 0x1a)]
FUR_WHITE = [(0xd8, 0xd4, 0xc8), (0xaa, 0xa6, 0x9a), (0x78, 0x74, 0x6a)]
GUTTER = [(0x4e, 0x4e, 0x56), (0x32, 0x32, 0x3a), (0x1e, 0x1e, 0x24)]
BANNER_RED = [(0x9a, 0x30, 0x28), (0x6e, 0x1c, 0x18), (0x44, 0x0e, 0x0c)]


def moved_parts(parts, dy):
    return moved(parts, 0, dy) if dy else list(parts)


# ---- head: a wider snout that stays visible in front of any helm ----
def head(fur, helm=None, hood=None, horns=None, foam=False, hat=None):
    p = [('earL', fur, O(13, 12, 21, 20)), ('earR', fur, O(29, 12, 37, 20)),
         ('earL.in', PINK, O(15, 14, 19, 18)), ('earR.in', PINK, O(31, 14, 35, 18)),
         ('skull', fur, O(19, 11, 31, 23)), ('snout', fur, P((21, 14), (29, 14), (27, 4), (23, 4))),
         ('snout.lt', FLAT(fur[0]), R(25, 6, 25, 13)),
         ('nose', PINK, R(24, 2, 26, 4)),
         ('eyes.mark', FLAT((0xd8, 0x30, 0x28)), U(R(21, 13, 21, 14), R(28, 13, 28, 14))),
         ('whisk.mark', WHISK, U(L(22, 7, 18, 6, 1), L(22, 9, 18, 10, 1), L(27, 7, 31, 6, 1), L(27, 9, 31, 10, 1)))]
    if foam:
        p += [('foam.mark', FLAT((0xf4, 0xf4, 0xe8)), U(R(22, 5, 23, 6), R(27, 5, 28, 6), R(24, 7, 26, 7), R(23, 9, 24, 9), R(27, 9, 28, 9)))]
    if horns:
        p += [('hornL', IVORY, P((19, 16), (13, 17), (8, 12), (9, 7), (11, 12), (19, 13))),
              ('hornR', IVORY, P((31, 16), (37, 17), (42, 12), (41, 7), (39, 12), (31, 13)))]
    if helm:
        p += [('helm', helm, O(19, 15, 31, 24)), ('helm.rim', FLAT(helm[2]), R(20, 19, 30, 19)),
              ('helm.riv', FLAT(helm[0]), U(R(21, 22, 21, 22), R(29, 22, 29, 22)))]
    if hood:
        p += [('hood', hood, O(18, 14, 32, 26)), ('hood.fold', FLAT(hood[2]), U(R(21, 21, 29, 21), R(25, 16, 25, 20)))]
    if hat:
        p += hat
    return p


def body(fur, rags=None, plate=None, pauld=None, cloak=None, thin=False, gold=False):
    x0, x1 = (15, 35) if thin else (13, 37)
    p = []
    if cloak:
        p += [('cloak', cloak, P((11, 27), (39, 27), (42, 45), (34, 42), (29, 47), (25, 43), (20, 47), (16, 42), (8, 45)))]
    p += [('body', fur, O(x0, 20, x1, 38)), ('body.mark', FLAT(fur[2]), U(R(20, 31, 22, 31), R(28, 34, 30, 34), R(24, 27, 25, 27)))]
    if rags:
        p += [('rags', rags, P((15, 26), (35, 26), (37, 38), (33, 36), (29, 39), (25, 36), (21, 39), (17, 36), (13, 38))),
              ('rags.mark', FLAT(rags[2]), U(R(22, 29, 22, 34), R(28, 29, 28, 34)))]
    if plate:
        p += [('plate', plate, rr(18, 26, 32, 36, 2)), ('plate.riv', FLAT(plate[0]), U(R(20, 28, 20, 28), R(30, 28, 30, 28), R(25, 34, 25, 34)))]
    sx = (10, 20, 30, 40) if thin else (8, 19, 31, 42)
    p += [('shL', fur, O(sx[0], 22, sx[1], 33)), ('shR', fur, O(sx[2], 22, sx[3], 33))]
    if pauld:
        c = GOLD if gold else pauld
        p += [('pauldR', c, P((31, 22), (40, 20), (43, 27), (40, 33), (32, 32))),
              ('pauldR.spk', STEEL, U(P((35, 21), (37, 16), (39, 21)), P((41, 24), (45, 22), (42, 28)))),
              ('pauldR.riv', FLAT(c[2]), R(36, 28, 36, 28)),
              ('pauldL', c, P((19, 22), (10, 20), (7, 27), (10, 33), (18, 32))),
              ('pauldL.spk', STEEL, U(P((15, 21), (13, 16), (11, 21)), P((9, 24), (5, 22), (8, 28)))),
              ('pauldL.riv', FLAT(c[2]), R(14, 28, 14, 28))]
    return p


def tail(path, w=2):
    return [('tail', PINK, U(*[L(path[i][0], path[i][1], path[i + 1][0], path[i + 1][1], w) for i in range(len(path) - 1)]))]


def paw(x, y, name='paw'):
    return hand(name, x, y, PINK, 2)


# ---- weapons held at the side ----
def sword(x=40):
    return D.sword(x)


def spear(x=40):
    return D.spear(x)


def cleaver(x=40):
    return D.cleaver(x)


def banner(x=41):
    return [('pole', WOOD, R(x - 1, 0, x, 44)), ('pole.top', IRON, R(x - 2, 0, x + 1, 2)),
            ('flag', BANNER_RED, P((x + 1, 1), (49, 1), (49, 31), (46, 28), (44, 33), (x + 1, 29))),
            ('flag.rim', FLAT((0x40, 0x0c, 0x0c)), R(x + 2, 2, 48, 2)),
            ('flag.mark', FLAT(YELLOW[0]), U(PX((44, 7), (46, 7), (44, 8), (46, 8), (45, 9), (45, 10), (44, 11), (46, 11)), R(43, 14, 47, 14), R(45, 14, 45, 20)))]


def gong():
    return [('gong', BRASS, O(0, 9, 16, 31)), ('gong.in', FLAT(BRASS[2]), O(3, 12, 13, 28)), ('gong.boss', GOLD, O(6, 17, 10, 23)),
            ('gong.frame', DARK_WOOD, R(0, 8, 16, 9))]


def sk_stick():
    return [('stick', WOOD, R(40, 11, 41, 26)), ('mallet', LEATHER, O(38, 6, 43, 11))]


# ---- the standing rat ----
def rat(fur, tailpath, hd=None, bd=None, weapon=None, shield=None, role='', dy=0, thin=False):
    hd, bd = hd or {}, bd or {}
    parts = tail(tailpath)
    parts += body(fur, thin=thin, **bd)
    arms_ = [('armL', fur, L(11, 29, 10, 24, 4)), ('armR', fur, L(39, 29, 40, 24, 4))]
    parts += arms_ + head(fur, **hd)
    if role == 'standard':
        parts += (shield or s_round)() + [paw(8, 28, 'pawL')] + banner() + [paw(40, 26)]
    elif role == 'musician':
        parts += gong() + [paw(8, 28, 'pawL')] + sk_stick() + [paw(40, 26)]
    else:
        parts += (shield() + [paw(8, 28, 'pawL')]) if shield else [paw(10, 26, 'pawL')]
        parts += (weapon or sword)() + [paw(40, 26)]
    return parts


def across(fur, tailpath, hd, bd, headpiece, role='', shield=None, thin=False):
    """A two-handed weapon across the front: the whole rat steps down 8 so the haft clears the snout."""
    dy = 8
    parts = moved(tail(tailpath) + body(fur, thin=thin, **bd), 0, dy)
    parts += [('armL', fur, L(11, 38, 14, 8, 4)), ('armR', fur, L(39, 38, 35, 9, 4))]
    parts += moved(head(fur, **hd), 0, dy)
    if shield:
        parts += moved(shield() + [paw(8, 28, 'pawL')], 0, dy - 4)
    parts += [paw(35, 9), ('haft', WOOD, R(3, 4, 41, 5)), ('knob', IRON, R(1, 3, 3, 6))] + headpiece + [paw(14, 5, 'pawL2')]
    return parts


def halberd_head():
    return [('hb', STEELRUST, P((38, 6), (40, 0), (47, 1), (49, 6), (46, 12), (39, 11))),
            ('hb.mark', FLAT(RUST[0]), U(R(42, 3, 42, 8), R(45, 5, 45, 6))),
            ('hb.spk', STEELRUST, P((38, 2), (38, 6), (34, 4)))]


def great_head():
    return [('gr', STEELRUST, P((36, 8), (41, 0), (49, 2), (49, 14), (44, 17), (37, 12))),
            ('gr.mark', FLAT(RUST[0]), U(R(42, 4, 42, 12), R(46, 7, 46, 10)))]


def pic(parts, seed=7, size=(25, 25)):
    return on_base(size, parts, seed)


# ---- looks ----
def tp(i):
    return [[(25, 36), (30, 39), (22, 42), (29, 46), (24, 49)], [(25, 36), (20, 39), (28, 42), (21, 46), (26, 49)],
            [(25, 36), (31, 40), (25, 43), (32, 47)], [(25, 36), (19, 39), (27, 43), (18, 47)], [(25, 36), (29, 40), (21, 43), (26, 46), (22, 49)]][i % 5]


CLAN = [(FUR_BROWN, dict(helm=IRON), dict(rags=RAGS), sword, s_round),
        (FUR_GREY, {}, dict(rags=RAGS_RED), spear, s_buckler),
        (FUR_BLACK, dict(helm=BLACK_IRON), dict(pauld=IRON, rags=RAGS), cleaver, s_kite),
        (FUR_TAN, dict(hood=RAGS), dict(rags=RAGS_RED), sword, s_buckler),
        (FUR_BROWN, dict(helm=BLACK_IRON), dict(plate=IRON), cleaver, s_sheet)]


def clan_pic(i, shield=False, role='', champion=False):
    fur, hd, bd, wp, sh = CLAN[i]
    if champion:
        hd = dict(helm=IRON, hat=[('helm.trim', GOLD, R(20, 17, 30, 17))])
        bd = dict(pauld=IRON, gold=True, rags=RAGS_RED)
        wp = sword
    return pic(rat(fur, tp(i), hd, bd, wp, sh if (shield or role in ('standard',)) else None, role), 7 + i)


# elite-ratmen: bigger, black armour, a halberd across the front
STORM = [(FUR_DARK, dict(helm=BLACK_IRON), dict(plate=BLACK_IRON, pauld=BLACK_IRON)),
         (FUR_BLACK, dict(helm=IRON, horns=False), dict(plate=BLACK_IRON, pauld=BLACK_IRON)),
         (FUR_BROWN, dict(helm=BLACK_IRON), dict(plate=IRON, pauld=BLACK_IRON)),
         (FUR_GREY, dict(helm=BLACK_IRON, hat=[('helm.crest', RAG, R(24, 15, 26, 24))]), dict(plate=BLACK_IRON, pauld=BLACK_IRON)),
         (FUR_DARK, dict(helm=IRON), dict(plate=BLACK_IRON, pauld=BLACK_IRON))]


def halberd_up(x=40):
    return [('shaft', WOOD, R(x, 8, x, 46)),
            ('hb', STEELRUST, P((x + 1, 6), (x + 3, 3), (x + 9, 4), (x + 10, 9), (x + 8, 14), (x + 1, 13))),
            ('hb.mark', FLAT(RUST[0]), U(R(x + 4, 6, x + 4, 11), R(x + 7, 7, x + 7, 9))),
            ('hb.spk', STEELRUST, P((x - 1, 8), (x, 0), (x + 1, 8))),
            ('hb.hook', STEELRUST, P((x - 1, 8), (x - 5, 11), (x - 1, 12)))]


def storm_pic(i, role='', champion=False):
    fur, hd, bd = STORM[i]
    bd = dict(bd, rags=RAGS_BLACK)
    if champion:
        hd = dict(hd, hat=[('helm.trim', GOLD, R(20, 17, 30, 17))])
        bd = dict(bd, gold=True)
    if role in ('standard', 'musician'):
        return pic(rat(fur, tp(i), hd, bd, None, s_kite if role == 'standard' else None, role), 20 + i)
    return pic(rat(fur, tp(i), hd, bd, halberd_up, s_kite), 20 + i)


MONK = [(FUR_BROWN, dict(hood=RAGS_GREEN, foam=True), dict(rags=RAGS_GREEN, cloak=RAGS_GREEN)),
        (FUR_TAN, dict(hood=RAGS_YELLOW, foam=True), dict(rags=RAGS_YELLOW, cloak=RAGS_YELLOW)),
        (FUR_GREY, dict(foam=True), dict(rags=RAGS_GREEN, cloak=RAGS_GREEN)),
        (FUR_BLACK, dict(hood=RAGS_GREEN, foam=True), dict(rags=RAGS_BLACK, cloak=RAGS_GREEN)),
        (FUR_BROWN, dict(foam=True, helm=IRON), dict(rags=RAGS_YELLOW, cloak=RAGS_GREEN))]


def mace():
    return [('mace', RUST, rr(37, 4, 44, 13, 2)), ('mace.spk', STEEL, U(P((44, 6), (47, 8), (44, 10)), P((40, 4), (41, 1), (42, 4)), P((37, 8), (34, 9), (37, 11)))),
            ('mace.haft', LEATHER, R(40, 13, 41, 30)), ('mace.pom', IRON, R(39, 29, 42, 31))]


def monk_pic(i, paired=False, role='', champion=False):
    fur, hd, bd = MONK[i]
    if champion:
        hd = dict(hd, hat=[('hood.trim', GOLD, R(21, 18, 29, 18))])
    parts_args = (fur, tp(i), hd, bd)
    if role == 'standard':
        return pic(rat(fur, tp(i), hd, bd, None, None, 'standard'), 30 + i)
    if role == 'musician':
        return pic(rat(fur, tp(i), hd, bd, None, None, 'musician'), 30 + i)
    if paired:
        def two():
            return mace() + [('mace2', RUST, rr(6, 4, 13, 13, 2)), ('mace2.haft', LEATHER, R(9, 13, 10, 30)), ('mace2.pom', IRON, R(8, 29, 11, 31)),
                             hand('pawL2', 9, 28, PINK, 2)]
        return pic(rat(fur, tp(i), hd, bd, two), 30 + i)
    return pic(rat(fur, tp(i), hd, bd, mace), 30 + i)


RUNNER = [(GUTTER, dict(hood=RAGS_BLACK), dict(rags=RAGS_BLACK, cloak=RAGS_BLACK)),
          (FUR_DARK, dict(hood=GUTTER), dict(rags=GUTTER, cloak=GUTTER)),
          (FUR_BLACK, {}, dict(rags=RAGS_BLACK, cloak=RAGS_BLACK)),
          (GUTTER, dict(hood=RAGS_GREEN), dict(rags=RAGS_GREEN, cloak=RAGS_BLACK)),
          (FUR_GREY, dict(hood=RAGS_BLACK), dict(rags=RAGS_BLACK, cloak=GUTTER))]


def knife(x):
    return [('knife', STEELRUST, P((x - 1, 8), (x + 1, 4), (x + 2, 8), (x + 2, 18), (x - 1, 18))), ('knife.grip', LEATHER, R(x, 18, x + 1, 25))]


def runner_pic(i, role='', champion=False):
    fur, hd, bd = RUNNER[i]
    if champion:
        hd = dict(hd, hat=[('hood.trim', GOLD, R(21, 18, 29, 18))])
    if role in ('standard', 'musician'):
        return pic(rat(fur, tp(i), hd, bd, None, None, role, thin=True), 40 + i)

    def two():
        return sword(40) + mirror_knife()
    return pic(rat(fur, tp(i), hd, bd, two, thin=True), 40 + i)


def mirror_knife():
    k = knife(9)
    return k + [hand('pawL2', 9, 26, PINK, 2)]


# ---- characters ----
def warlord_look(kit):
    fur, hd, bd = FUR_DARK, dict(helm=BLACK_IRON, horns=True), dict(plate=BLACK_IRON, pauld=BLACK_IRON, rags=RAGS_BLACK, gold=True, cloak=BANNER_RED)
    if kit == 'great':
        return pic(across(fur, tp(0), hd, bd, great_head()), 50)
    if kit == 'paired':
        def two():
            return sword(40) + sword(9) + [hand('pawL2', 9, 26, PINK, 2)]
        return pic(rat(fur, tp(0), hd, bd, two), 51)
    return pic(rat(fur, tp(0), hd, bd, lambda: sword(40), s_kite if kit == 'shield' else None), 52)


def seer():
    fur = FUR_WHITE
    hd = dict(horns=True)
    bd = dict(cloak=RAGS_GREEN, rags=RAGS_GREEN)

    def staff():
        return [('staff', WOOD, R(40, 6, 41, 46)), ('orb', WARP, O(36, 0, 45, 8)), ('orb.mark', FLAT(WARP[0]), R(39, 2, 40, 3)),
                ('orb.claw', IRON, U(P((36, 6), (38, 9), (40, 7)), P((45, 6), (43, 9), (41, 7))))]
    return pic(rat(fur, tp(1), hd, bd, staff), 53)


# ---- beasts and teams ----
def giant_rat_parts(cx, y0, fur, s=1.0, name='r'):
    """A rat from above, head up: a long body, a pointed snout, round ears, a pink tail."""
    n = name
    p = [(n + 'tail', PINK, U(L(cx, y0 + 40, cx + 4, y0 + 46, 2), L(cx + 4, y0 + 46, cx - 2, y0 + 52, 2), L(cx - 2, y0 + 52, cx + 3, y0 + 58, 2))),
         (n + 'legL', fur, O(cx - 10, y0 + 22, cx - 4, y0 + 30)), (n + 'legR', fur, O(cx + 4, y0 + 22, cx + 10, y0 + 30)),
         (n + 'legBL', fur, O(cx - 10, y0 + 34, cx - 4, y0 + 42)), (n + 'legBR', fur, O(cx + 4, y0 + 34, cx + 10, y0 + 42)),
         (n + 'body', fur, O(cx - 9, y0 + 18, cx + 9, y0 + 46)),
         (n + 'body.mark', FLAT(fur[2]), U(R(cx - 4, y0 + 28, cx - 2, y0 + 28), R(cx + 2, y0 + 34, cx + 4, y0 + 34))),
         (n + 'earL', fur, O(cx - 10, y0 + 9, cx - 3, y0 + 16)), (n + 'earR', fur, O(cx + 3, y0 + 9, cx + 10, y0 + 16)),
         (n + 'earL.in', PINK, O(cx - 8, y0 + 11, cx - 5, y0 + 14)), (n + 'earR.in', PINK, O(cx + 5, y0 + 11, cx + 8, y0 + 14)),
         (n + 'head', fur, O(cx - 6, y0 + 8, cx + 6, y0 + 22)), (n + 'snout', fur, P((cx - 4, y0 + 12), (cx + 4, y0 + 12), (cx + 1, y0 + 1), (cx - 1, y0 + 1))),
         (n + 'nose', PINK, R(cx - 1, y0, cx + 1, y0 + 2)),
         (n + 'eyes.mark', FLAT((0xd8, 0x30, 0x28)), U(R(cx - 4, y0 + 12, cx - 4, y0 + 13), R(cx + 4, y0 + 12, cx + 4, y0 + 13))),
         (n + 'whisk.mark', WHISK, U(L(cx - 2, y0 + 5, cx - 6, y0 + 4, 1), L(cx + 2, y0 + 5, cx + 6, y0 + 4, 1)))]
    return p


def rat_swarm():
    p = []
    for k, (cx, y0, fur) in enumerate(((14, 4, FUR_BROWN), (35, 10, FUR_GREY), (19, 42, FUR_DARK), (34, 52, FUR_BROWN), (14, 72, FUR_GREY), (33, 78, FUR_DARK))):
        p += giant_rat_parts(cx, y0, fur, name=f'r{k}')
    return on_base((25, 50), p, 60)


def rat_ogre():
    fur = FUR_BROWN
    p = [('tail', PINK, U(L(40, 62, 46, 68, 3), L(46, 68, 36, 74, 3), L(36, 74, 44, 79, 3))),
         ('body', fur, O(10, 28, 70, 70)), ('body.mark', FLAT(fur[2]), U(L(24, 40, 30, 52, 1), L(52, 42, 58, 56, 1), L(36, 56, 44, 62, 1))),
         ('back', fur, O(26, 44, 54, 72)),
         ('shL', fur, O(2, 22, 24, 48)), ('shR', fur, O(56, 22, 78, 48)),
         ('armL', fur, L(10, 34, 8, 12, 12)), ('armR', fur, L(70, 34, 72, 12, 12)),
         ('clawL', IVORY, U(P((3, 12), (4, 3), (7, 11)), P((8, 11), (9, 2), (12, 11)), P((13, 11), (14, 4), (16, 12)))),
         ('clawR', IVORY, U(P((64, 12), (66, 4), (68, 11)), P((69, 11), (70, 2), (73, 11)), P((74, 12), (75, 3), (77, 11)))),
         ('gem', WARP, P((46, 40), (50, 36), (54, 42), (50, 50))), ('gem.mark', FLAT(WARP[0]), R(49, 39, 50, 41)),
         ('earL', fur, O(22, 14, 32, 24)), ('earR', fur, O(48, 14, 58, 24)),
         ('earL.in', PINK, O(25, 17, 29, 21)), ('earR.in', PINK, O(51, 17, 55, 21)),
         ('head', fur, O(28, 12, 52, 36)), ('snout', fur, P((33, 20), (47, 20), (43, 4), (37, 4))),
         ('nose', PINK, R(38, 1, 42, 5)),
         ('eyes.mark', FLAT((0xd8, 0x30, 0x28)), U(R(33, 20, 34, 21), R(46, 20, 47, 21))),
         ('fangs.mark', FLAT(IVORY[0]), U(R(38, 8, 39, 10), R(41, 8, 42, 10))),
         ('whisk.mark', WHISK, U(L(36, 8, 28, 6, 1), L(36, 11, 28, 13, 1), L(44, 8, 52, 6, 1), L(44, 11, 52, 13, 1)))]
    return on_base((40, 40), p, 61)


def abomination():
    fur = FUR_GREY
    p = [('tail', PINK, U(L(50, 150, 62, 164, 5), L(62, 164, 40, 178, 5), L(40, 178, 56, 194, 5))),
         ('legL', fur, O(14, 120, 44, 164)), ('legR', fur, O(56, 120, 86, 164)),
         ('body', fur, O(10, 60, 90, 150)), ('body.mark', FLAT(fur[2]), U(L(24, 84, 36, 110, 2), L(64, 90, 78, 118, 2), L(40, 120, 60, 130, 2))),
         ('plate', IRON, rr(28, 80, 72, 130, 4)), ('plate.riv', FLAT(IRON[0]), U(R(34, 86, 34, 86), R(66, 86, 66, 86), R(34, 124, 34, 124), R(66, 124, 66, 124))),
         ('armL', fur, L(14, 70, 10, 30, 18)), ('armR', fur, L(86, 70, 90, 30, 18)),
         ('arm2L', fur, L(30, 62, 26, 22, 12)), ('arm2R', fur, L(70, 62, 74, 22, 12)),
         ('clawL', IVORY, U(P((2, 28), (4, 8), (10, 26)), P((10, 26), (13, 4), (19, 26)), P((19, 26), (22, 10), (26, 28)))),
         ('clawR', IVORY, U(P((74, 28), (78, 10), (81, 26)), P((81, 26), (87, 4), (90, 26)), P((90, 26), (96, 8), (98, 28)))),
         ('gem1', WARP, P((44, 92), (50, 86), (56, 94), (50, 108))), ('gem1.mark', FLAT(WARP[0]), R(49, 90, 50, 93)),
         ('gem2', WARP, P((18, 96), (22, 90), (26, 98), (22, 106))), ('gem3', WARP, P((74, 96), (78, 90), (82, 98), (78, 106))),
         ('earL', fur, O(24, 36, 40, 52)), ('earR', fur, O(60, 36, 76, 52)),
         ('earL.in', PINK, O(29, 40, 35, 48)), ('earR.in', PINK, O(65, 40, 71, 48)),
         ('head', fur, O(34, 28, 66, 70)), ('snout', fur, P((40, 44), (60, 44), (55, 8), (45, 8))),
         ('nose', PINK, R(46, 4, 54, 10)),
         ('eyes.mark', FLAT((0xd8, 0x30, 0x28)), U(R(40, 48, 42, 50), R(58, 48, 60, 50))),
         ('fangs.mark', FLAT(IVORY[0]), U(R(46, 14, 47, 20), R(53, 14, 54, 20))),
         ('whisk.mark', WHISK, U(L(44, 16, 30, 12, 1), L(44, 22, 30, 26, 1), L(56, 16, 70, 12, 1), L(56, 22, 70, 26, 1)))]
    return on_base((50, 100), p, 62)


HOSE = [(0x3c, 0x3c, 0x44), (0x28, 0x28, 0x30), (0x16, 0x16, 0x1c)]


def gunner(gun, fur=FUR_BROWN, dy=0):
    tpath = [(25, 36), (29, 40)]
    parts = tail(tpath) + body(fur, rags=RAGS)
    parts += [('armL', fur, L(14, 29, 36, 18, 4)), ('armR', fur, L(38, 31, 38, 27, 4))]
    return parts, head(fur, helm=IRON), gun() + [paw(38, 27), paw(37, 17, 'pawL')]


def loader(pack, fur=FUR_GREY):
    parts = tail([(25, 36), (21, 40), (28, 44), (22, 48)]) + body(fur, rags=RAGS_RED)
    parts += [('armL', fur, L(11, 29, 13, 25, 4)), ('armR', fur, L(39, 29, 37, 25, 4))]
    return parts, pack() + head(fur, hood=RAGS) + [paw(12, 26, 'pawL'), paw(37, 25)]


def team_pic(gun, pack, dy_g=0, dy_l=50, extra=None, seed=63):
    gb, gh, gw = gunner(gun, dy=dy_g)
    lb, lw = loader(pack)
    parts = moved(lb, 0, dy_l) + moved(gb, 0, dy_g)
    hose = [('hose', HOSE, U(L(38, 32 + dy_g, 36, 50 + dy_g // 2, 2), L(36, 50 + dy_g // 2, 28, dy_l + 20, 2)))]
    parts += hose + moved(gh + gw, 0, dy_g) + moved(lw, 0, dy_l)
    parts += (extra or [])
    return on_base((25, 50), parts, seed)


# the weapons (drawn for the gunner at dy 0: pointing up the picture at the right of his head)
def g_ratling():
    return [('barrels', GUNMETAL, R(34, 4, 40, 26)), ('barrels.line', FLAT(GUNMETAL[2]), U(R(36, 4, 36, 26), R(38, 4, 38, 26))),
            ('barrels.jacket', BRASS, R(34, 14, 40, 16)), ('muzzle', STEEL, R(34, 2, 40, 4)),
            ('breech', BRASS, rr(34, 26, 40, 32, 1))]


def p_drum():
    return [('drum', BRASS, O(14, 22, 36, 44)), ('drum.in', FLAT(BRASS[2]), O(18, 26, 32, 40)), ('drum.boss', GOLD, O(22, 30, 28, 36)),
            ('drum.belt', IRON, R(34, 30, 40, 31))]


def g_hexfire():
    return [('nozzle', GUNMETAL, R(35, 8, 39, 28)), ('nozzle.band', BRASS, U(R(35, 14, 39, 15), R(35, 22, 39, 23))),
            ('nozzle.tip', STEEL, R(34, 6, 40, 8)),
            ('flame', WARP, P((34, 6), (36, 1), (37, 3), (38, 0), (40, 6))), ('flame.mark', FLAT(WARP[0]), R(37, 3, 37, 5))]


def p_tank():
    return [('tank', BRASS, O(13, 20, 37, 46)), ('tank.glass', WARP, O(17, 24, 33, 42)), ('tank.mark', FLAT(WARP[0]), R(20, 27, 22, 29)),
            ('tank.band', IRON, R(13, 32, 37, 33))]


def g_mortar():
    return [('tube', GUNMETAL, rr(33, 8, 41, 28, 2)), ('tube.band', BRASS, R(33, 14, 41, 15)), ('tube.mouth', FLAT(WARP[1]), R(35, 8, 39, 9)),
            ('plate', IRON, rr(31, 26, 43, 33, 1))]


def p_globes():
    parts = []
    for k, (cx, cy) in enumerate(((19, 28), (30, 28), (24, 38))):
        parts += [(f'globe{k}', WARP, O(cx - 5, cy - 5, cx + 5, cy + 5)), (f'globe{k}.mark', FLAT(WARP[0]), R(cx - 3, cy - 3, cx - 2, cy - 2))]
    return [('rack', DARK_WOOD, rr(13, 20, 37, 46, 2))] + parts


def g_grinder():
    return [('motor', BRASS, rr(34, 14, 42, 30, 1)), ('motor.mark', FLAT(BRASS[2]), R(36, 18, 40, 18)),
            ('bit', STEEL, P((34, 14), (42, 14), (38, 0))), ('bit.mark', FLAT(STEEL[2]), U(L(35, 11, 41, 9, 1), L(36, 7, 40, 5, 1), L(35, 13, 41, 12, 1)))]


def p_power():
    return [('pack', GUNMETAL, rr(14, 22, 36, 44, 2)), ('pack.glow', WARP, O(20, 28, 30, 38)), ('pack.mark', FLAT(WARP[0]), R(23, 30, 24, 31)),
            ('pack.band', BRASS, R(14, 32, 36, 33))]


def team_flayer():
    """The doom-flayer: a spiked ball on a frame pushed ahead, the crew behind it."""
    ball = [('frame', WOOD, U(L(14, 8, 12, 44, 2), L(36, 8, 38, 44, 2), R(14, 6, 36, 8))),
            ('ball', GUNMETAL, O(15, 0, 35, 18)), ('ball.mark', FLAT(GUNMETAL[0]), U(R(21, 4, 22, 6), R(27, 9, 28, 11))),
            ('ball.spk', STEEL, U(P((25, -1), (23, 3), (27, 3)), P((12, 8), (16, 6), (16, 11)), P((38, 8), (34, 6), (34, 11)),
                               P((18, 15), (21, 12), (22, 17)), P((32, 15), (29, 12), (28, 17))))]
    gb, gh, _ = gunner(lambda: [])
    lb, lw = loader(lambda: [('crank', IRON, R(16, 22, 34, 24)), ('crank.h', WOOD, R(16, 22, 18, 30))])
    parts = moved(lb, 0, 60) + moved(gb, 0, 20) + ball + moved(gh, 0, 20)
    parts += [paw(12, 46, 'pawG1'), paw(38, 46, 'pawG2')] + moved(lw, 0, 60)
    return on_base((25, 50), parts, 64)


# ---- the table ----
S, V, EXTRA = {}, {}, {}


def fill(key, main, variants):
    S[key] = main
    V[key] = variants


def build():
    # rat-warriors: hand kit is the main picture, the shield kit via EXTRA; five looks each
    S['tow-sk-rat-warrior'] = lambda: clan_pic(0)
    V['tow-sk-rat-warrior'] = [(lambda i=i: clan_pic(i)) for i in range(1, 5)]
    EXTRA['tow-sk-rat-warrior-shield'] = ('tow-sk-rat-warrior', lambda: clan_pic(0, shield=True))
    V['tow-sk-rat-warrior-shield'] = [(lambda i=i: clan_pic(i, shield=True)) for i in range(1, 5)]
    S['tow-sk-rat-warrior-champion'] = lambda: clan_pic(0, shield=True, champion=True)
    S['tow-sk-rat-warrior-standard'] = lambda: clan_pic(2, role='standard')
    S['tow-sk-rat-warrior-musician'] = lambda: clan_pic(3, role='musician')
    # elite ratmen
    S['tow-sk-elite-ratmen'] = lambda: storm_pic(0)
    V['tow-sk-elite-ratmen'] = [(lambda i=i: storm_pic(i)) for i in range(1, 5)]
    S['tow-sk-elite-ratmen-champion'] = lambda: storm_pic(1, champion=True)
    S['tow-sk-elite-ratmen-standard'] = lambda: storm_pic(2, role='standard')
    S['tow-sk-elite-ratmen-musician'] = lambda: storm_pic(3, role='musician')
    # plague monks
    S['tow-sk-monk'] = lambda: monk_pic(0)
    V['tow-sk-monk'] = [(lambda i=i: monk_pic(i)) for i in range(1, 5)]
    EXTRA['tow-sk-monk-paired'] = ('tow-sk-monk', lambda: monk_pic(0, paired=True))
    V['tow-sk-monk-paired'] = [(lambda i=i: monk_pic(i, paired=True)) for i in range(1, 5)]
    S['tow-sk-monk-champion'] = lambda: monk_pic(1, champion=True)
    S['tow-sk-monk-standard'] = lambda: monk_pic(2, role='standard')
    S['tow-sk-monk-musician'] = lambda: monk_pic(3, role='musician')
    # gutter runners
    S['tow-sk-runner'] = lambda: runner_pic(0)
    V['tow-sk-runner'] = [(lambda i=i: runner_pic(i)) for i in range(1, 5)]
    S['tow-sk-runner-champion'] = lambda: runner_pic(1, champion=True)
    S['tow-sk-runner-standard'] = lambda: runner_pic(2, role='standard')
    S['tow-sk-runner-musician'] = lambda: runner_pic(3, role='musician')
    # characters
    S['tow-sk-warlord'] = lambda: warlord_look('hand')
    for kit in ('shield', 'great', 'paired'):
        EXTRA[f'tow-sk-warlord-{kit}'] = ('tow-sk-warlord', (lambda kit=kit: warlord_look(kit)))
    S['tow-sk-seer'] = seer
    S['tow-sk-team'] = lambda: team_pic(g_ratling, p_drum, seed=63)
    for slug, fn in (('ratling-gun', lambda: team_pic(g_ratling, p_drum, seed=63)),
                     ('hexfire-thrower', lambda: team_pic(g_hexfire, p_tank, seed=64)),
                     ('poisoned-wind-mortar', lambda: team_pic(g_mortar, p_globes, seed=65)),
                     ('doom-flayer', team_flayer),
                     ('warp-grinder', lambda: team_pic(g_grinder, p_power, seed=66))):
        EXTRA['tow-sk-team-' + slug] = ('tow-sk-team', fn)
    S['tow-sk-rat'] = rat_swarm
    S['tow-sk-ogre'] = rat_ogre
    S['tow-sk-abomination'] = abomination


build()
SPRITES, VARIANTS = S, V
BASES = {'tow-sk-team': (25, 50)}
REGIMENTS = [(['tow-sk-rat-warrior-standard', 'tow-sk-rat-warrior-champion', 'tow-sk-rat-warrior-musician'], 'tow-sk-rat-warrior', 6, 3),
             ([], 'tow-sk-rat-warrior-shield', 6, 2),
             (['tow-sk-elite-ratmen-standard', 'tow-sk-elite-ratmen-champion', 'tow-sk-elite-ratmen-musician'], 'tow-sk-elite-ratmen', 5, 3),
             (['tow-sk-monk-standard', 'tow-sk-monk-champion', 'tow-sk-monk-musician'], 'tow-sk-monk', 5, 3),
             ([], 'tow-sk-monk-paired', 5, 2),
             (['tow-sk-runner-standard', 'tow-sk-runner-champion', 'tow-sk-runner-musician'], 'tow-sk-runner', 5, 2)]
