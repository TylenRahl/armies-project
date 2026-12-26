# THE EARLIER EDITION, LIZARDMEN, REDRAWN (2026-10-13) on the figures chosen from the design sheets: LIZARD = iguana design 6 (A) and the
# T1 triceratops warrior in iguana colours (B), mixed model by model; GECKO = gecko design 1 (lime, orange fin,
# javelin, buckler); CROCODILIAN = the five crocodile designs. Preview only: python3 tools/art/tow_redraw.py sheet lz
# (The earlier, detailed attempt is tow_redraw_lz_detailed_superseded.py.)
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_sprites as T
import tow_lizard_13 as S13
import tow_lizard_dino as DN
import tow_lizard_dino2 as D2
import tow_lizardmen_designs as D1
import tow_redraw_og as OG
from tow_sprites import (R, O, L, P, PX, U, C, M, FLAT, draw, on_base, hand, moved, mirrored_x, base_image,
                         IVORY, GOLD, WOOD, DARK_WOOD, LEATHER, STEEL, YELLOW, OUTLINE, GUNMETAL, STONE)
from tow_lizard_13 import ptail, fist, eye, spear, axe, shield, rr, macuahuitl
from tow_lizard_dino import paddle
from tow_lizard_13 import JADE, OBS, RED, BLUEFEA, DARKJ, OCHRE, TEAL, BLUE, GREEN
from tow_lizard_mix import IG, IGO
from PIL import Image

LIME = [(0xb8, 0xf0, 0x50), (0x80, 0xc0, 0x30), (0x4e, 0x82, 0x1c)]
TURQ = [(0x50, 0xe0, 0xd0), (0x28, 0xa8, 0xa0), (0x14, 0x68, 0x66)]
ORG = [(0xff, 0xb0, 0x48), (0xe0, 0x78, 0x20), (0x98, 0x48, 0x10)]
YEL = [(0xf8, 0xe8, 0x58), (0xd8, 0xb8, 0x28), (0x98, 0x80, 0x14)]
BLUEG = [(0x48, 0xb8, 0xe0), (0x28, 0x80, 0xb0), (0x14, 0x50, 0x78)]
PINKC = [(0xf8, 0x70, 0xa0), (0xc8, 0x40, 0x78), (0x84, 0x20, 0x4c)]
GOLDARM = [(0xf6, 0xd2, 0x5a), (0xc9, 0x98, 0x2a), (0x86, 0x60, 0x14)]
SHINE = FLAT((0x8a, 0x8a, 0xa0))
CROC_FLAT = None


def sunrays(cx, cy):
    return S13.shield  # (unused)


# =========================== banners, drums ===========================
def sbanner(x=44, cloth=RED, glyph=GOLD, feathers=True):
    p = [('pole', WOOD, R(x - 1, 2, x, 46)), ('pole.top', GOLD, R(x - 2, 1, x + 1, 3)),
         ('flag', cloth, P((33, 11), (x - 2, 11), (x - 2, 30), (41, 27), (38, 32), (35, 28), (33, 31))),
         ('flag.rim', FLAT(cloth[2]), R(34, 12, x - 3, 12)),
         ('flag.sun', glyph, O(37, 15, 42, 20)), ('flag.rays', FLAT(glyph[0]), U(R(39, 13, 39, 14), R(39, 21, 39, 22), R(35, 17, 36, 17), R(43, 17, 44, 17)))]
    if feathers:
        cols = (JADE, RED, BLUEFEA, GOLD, BLUEFEA)
        for i, ex in enumerate((x - 8, x - 4, x, x + 3, x + 6)):
            p.append((f'plume{i}', cols[i % len(cols)], L(x, 4, ex, -3 if i != 2 else -4, 2)))
    return p


def sdrum(sc):
    return [('drum', DARK_WOOD, O(0, 22, 17, 42)), ('drum.top', T.HIDE, O(2, 24, 15, 40)), ('drum.sun', GOLD, O(6, 29, 11, 35)),
            ('drum.band', RED, R(0, 31, 17, 33)), ('drum.fea', JADE, L(8, 22, 8, 17, 2))]


# =========================== A: the iguana ===========================
def afig(sc=IG, sp=IGO, weapon='club', shield_on=True, role='', trim=False, shield_face=JADE):
    p = ptail([(25, 40, 5), (24, 44, 3), (27, 47, 2), (25, 49, 1)], sc)
    p += [('body', sc, O(17, 18, 33, 44)), ('legs', sc, U(O(11, 26, 19, 34), O(31, 26, 39, 34), O(12, 36, 20, 44), O(30, 36, 38, 44))),
          ('neck', sc, R(22, 10, 28, 20)), ('head', sc, O(20, 4, 30, 14)), ('snout', sc, rr(22, 0, 28, 7, 2)),
          ('dewlap', sp, P((22, 14), (28, 14), (26, 22), (24, 22))),
          ('spines', sp, U(*[P((25, y), (25 + (7 if i % 2 else -7), y + 1), (25, y + 4)) for i, y in enumerate(range(18, 44, 4))])),
          ('spines.mark', FLAT(sp[2]), R(25, 18, 25, 44))] + eye(20, 8) + eye(29, 8)
    if trim:
        p += [('gold.L', GOLD, R(11, 29, 18, 30)), ('gold.R', GOLD, R(32, 29, 39, 30)), ('band', GOLD, R(21, 9, 29, 9))]
    if role == 'musician':
        p += sdrum(sc) + fist(8, 40, sc, 2) + [('stick', WOOD, L(43, 34, 40, 27, 1))] + fist(43, 34, sc, 2)
        return p
    if shield_on:
        p += shield('oval', 6, 30, shield_face, 11, 18) + fist(8, 32, sc, 2)
    else:
        p += fist(8, 32, sc, 2)
    if role == 'standard':
        p += sbanner(44) + fist(44, 32, sc, 2)
    elif weapon == 'club':
        p += macuahuitl(44, 10) + fist(43, 34, sc, 2)
    elif weapon == 'spear':
        p += spear(44, 2) + fist(44, 30, sc, 2)
    elif weapon == 'paired':
        p += macuahuitl(44, 10) + fist(43, 34, sc, 2) + [(n + 'M', m, mirrored_x(s, 50)) for n, m, s in macuahuitl(44, 10)]
    return p


# =========================== B: the triceratops warrior ===========================
def bfig(sc=IG, fcol=IGO, kind='club', shield_on=True, role='', gold=False, cloak=None, feathers=False, hornk='stub', frill_edge=None):
    sc3 = sc
    tail = ptail([(25, 40, 6), (25 + 3, 45, 4), (28, 49, 2)], sc3)
    studs = U(*[P((int(25 + 18 * dx), int(22 + 15 * dy)), (int(25 + 21 * dx), int(22 + 18 * dy)), (int(25 + 16 * dx + 3 * dy), int(22 + 13 * dy - 3 * dx))) for dx, dy in
                ((1, .3), (.9, -.2), (.7, -.6), (.3, -.9), (-.3, -.9), (-.7, -.6), (-.9, -.2), (-1, .3))])
    p = []
    if cloak:
        p += [('cloak', cloak, P((6, 28), (44, 28), (49, 49), (25, 47), (1, 49)))]
    if feathers:
        cols = [JADE, RED, BLUEFEA, GOLD, BLUEFEA, RED, JADE]
        for i, (ex, ey) in enumerate(((3, 28), (3, 19), (7, 10), (25, 3), (43, 10), (47, 19), (47, 28))):
            p += [(f'quill{i}', cols[i], L(25, 22, ex, ey, 3)), (f'quill{i}.mark', FLAT(cols[i][2]), L(25, 22, ex, ey, 1))]
    frill = [('frill', fcol, O(8, 6, 42, 30)), ('frill.studs', frill_edge or T.IVORY, studs),
             ('frill.mark', FLAT(fcol[2]), U(L(25, 20, 12, 12, 1), L(25, 20, 38, 12, 1), L(25, 20, 25, 9, 1)))]
    body = [('body', sc3, O(8, 28, 42, 48)), ('padL', sc3, O(3, 30, 17, 44)), ('padR', sc3, O(33, 30, 47, 44)),
            ('padL.mark', FLAT(sc3[2]), U(R(7, 36, 9, 36), R(10, 40, 12, 40))), ('padR.mark', FLAT(sc3[2]), U(R(38, 36, 40, 36), R(35, 40, 37, 40))),
            ('belly', FLAT(sc3[0]), R(23, 38, 26, 45))]
    if gold:
        body += [('breast', GOLD, rr(17, 33, 33, 44, 3)), ('breast.mark', FLAT(GOLD[2]), U(R(25, 35, 25, 42), R(20, 39, 30, 39))),
                 ('padL.g', GOLD, rr(2, 30, 15, 38, 3)), ('padR.g', GOLD, rr(35, 30, 48, 38, 3))]
    head = [('head', sc3, O(19, 5, 31, 22)), ('snout', sc3, rr(21, 2, 29, 10, 2))] + D2.horns(hornk) + eye(19, 12) + eye(30, 12)
    if gold:
        head += [('band', GOLD, R(19, 14, 31, 15)), ('band.gem', JADE, R(24, 14, 26, 15))]
    parts = p + tail + frill + body + [('armL', sc3, L(11, 40, 8, 34, 7)), ('armR', sc3, L(40, 40, 42, 33, 7))] + head
    if role == 'musician':
        parts += sdrum(sc) + fist(8, 40, sc3) + [('stick', WOOD, L(43, 38, 40, 31, 1))] + fist(43, 38, sc3)
        return parts
    if shield_on:
        parts += shield('round', 7, 36, JADE, 12, 14) + fist(8, 40, sc3)
    else:
        parts += fist(8, 40, sc3)
    if role == 'standard':
        parts += sbanner(44) + fist(44, 36, sc3)
    elif kind == 'club':
        parts += paddle(43, 10) + fist(43, 38, sc3)
    elif kind == 'spear':
        parts += spear(43, 6) + fist(43, 34, sc3)
    elif kind == 'halberd':
        parts += halberd(44) + fist(44, 36, sc3)
    elif kind == 'paired':
        parts += paddle(43, 10) + fist(43, 38, sc3) + [(n + 'M', m, mirrored_x(s, 50)) for n, m, s in paddle(43, 10)]
    return parts


def halberd(x=44):
    return [('hshaft', WOOD, R(x, 8, x, 48)), ('hblade', OBS, P((x + 1, 6), (x + 2, 3), (x + 5, 4), (x + 5, 11), (x + 1, 13))),
            ('hblade.shine', SHINE, R(x + 4, 5, x + 4, 9)), ('hspk', OBS, P((x - 1, 8), (x, 0), (x + 1, 8))),
            ('hhook', OBS, P((x - 1, 9), (x - 5, 12), (x - 1, 13))), ('hgold', GOLD, R(x - 1, 8, x + 1, 9))]


def pic(parts, seed=7, mm=(25, 25)):
    return on_base(mm, parts, seed)


# ---- recolours of a finished picture (for the mix) ----
def recol(im, table):
    out = im.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if (r, g, b) in table:
                px[x, y] = table[(r, g, b)] + (a,)
    return out


def swap(old, new):
    return {tuple(o): tuple(n) for o, n in zip(old, new)}


PAL = {'teal': TURQ, 'blue': BLUEG, 'ochre': OCHRE, 'jade': DARKJ}


def lizard_set(role='', kind='club', trim=False):
    def a(sc=IG, sp=IGO):
        return lambda: pic(afig(sc, sp, kind, True, role, trim), 13)

    def b(sc=IG, fc=IGO):
        return lambda: pic(bfig(sc, fc, kind, True, role, gold=trim), 7)
    return a, b


# =========================== geckos ===========================
def gecko_base(sc, tailpts):
    p = ptail(tailpts, sc)
    p += [('legs', sc, U(O(16, 36, 23, 44), O(27, 36, 34, 44))), ('body', sc, O(18, 22, 32, 40)), ('belly', FLAT(sc[0]), R(23, 28, 26, 38)),
          ('shL', sc, O(14, 23, 21, 31)), ('shR', sc, O(29, 23, 36, 31))]
    return p


def gecko_head(sc):
    return [('neck', sc, R(23, 16, 27, 24)), ('head', sc, O(19, 8, 31, 21)), ('snout2', sc, rr(22, 3, 28, 11, 2)),
            ('teeth.mark', FLAT(IVORY[0]), U(R(23, 3, 23, 3), R(27, 3, 27, 3)))] + eye(20, 13) + eye(29, 13)


def javelin(x=37, y0=0):
    return [('jshaft', WOOD, R(x, y0 + 5, x, y0 + 34)), ('jhead', OBS, P((x - 2, y0 + 6), (x, y0), (x + 2, y0 + 6))),
            ('jshine', SHINE, R(x, y0 + 2, x, y0 + 4)), ('jtassel', RED, R(x - 1, y0 + 7, x + 1, y0 + 9))]


def pawset(sc, pts):
    out = []
    for i, (x, y) in enumerate(pts):
        out += [hand(f'paw{i}', x, y, sc, 2), (f'claw{i}.mark', FLAT(IVORY[0]), U(R(x - 1, y - 3, x - 1, y - 3), R(x + 1, y - 3, x + 1, y - 3)))]
    return out


def gecko(sc=LIME, fin=ORG, face=JADE, weapon='javelin', role='', gold=False, feathers=False, tailv=0):
    tp = [[(25, 38, 3), (23, 43, 2), (27, 47, 1), (24, 49, 1)], [(25, 38, 3), (28, 43, 2), (23, 47, 1), (27, 49, 1)], [(25, 38, 3), (22, 43, 2), (26, 47, 1), (23, 49, 1)]][tailv % 3]
    p = []
    if feathers:
        cols = [JADE, RED, BLUEFEA, GOLD, BLUEFEA, RED, JADE]
        for i, (ex, ey) in enumerate(((8, 22), (6, 14), (12, 6), (25, 3), (38, 6), (44, 14), (42, 22))):
            p += [(f'fea{i}', cols[i], L(25, 20, ex, ey, 3)), (f'fea{i}.mark', FLAT(cols[i][2]), L(25, 20, ex, ey, 1))]
    p += gecko_base(sc, tp)
    p += [('fin', fin, P((24, 12), (26, 12), (26, 28), (24, 28))), ('fin.mark', FLAT(fin[2]), R(25, 14, 25, 27))]
    if gold:
        p += [('gold.L', GOLD, R(14, 28, 20, 29)), ('gold.R', GOLD, R(30, 28, 36, 29))]
    if weapon == 'blowpipe':
        p += [('armL', sc, L(16, 29, 32, 19, 4)), ('armR', sc, L(34, 29, 36, 27, 4))] + gecko_head(sc)
        p += [('pipe', WOOD, R(35, 1, 36, 30)), ('pipe.band', GOLD, U(R(35, 8, 36, 9), R(35, 20, 36, 21))), ('pipe.tip', STEEL, R(34, 0, 37, 1))]
        p += pawset(sc, [(35, 28), (34, 18)])
        return p
    p += [('armL', sc, L(16, 29, 12, 26, 4)), ('armR', sc, L(34, 29, 37, 24, 4))] + gecko_head(sc)
    if role == 'musician':
        p += [('drum', DARK_WOOD, O(2, 27, 15, 40)), ('drum.top', T.HIDE, O(4, 29, 13, 38)), ('drum.sun', GOLD, O(7, 32, 10, 35))] + pawset(sc, [(9, 40)])
        p += [('stick', WOOD, L(38, 28, 36, 22, 1))] + pawset(sc, [(38, 28)])
        return p
    if role == 'standard':
        p += shield('round', 9, 30, face, 10, 12) + pawset(sc, [(11, 34)])
        p += [('pole', WOOD, R(38, 2, 38, 40)), ('flag', RED, P((39, 4), (49, 4), (49, 16), (46, 14), (44, 17), (41, 14), (39, 16))), ('flag.sun', GOLD, O(42, 7, 46, 11)),
              ('plume', JADE, L(38, 3, 36, -1, 2))] + pawset(sc, [(38, 28)])
        return p
    if weapon == 'paired':
        p += pawset(sc, [(11, 34)]) + javelin(38, 4) + [(n + 'M', m, mirrored_x(s, 50)) for n, m, s in javelin(38, 4)] + pawset(sc, [(38, 28)])
        return p
    p += shield('round', 9, 30, face, 10, 12) + pawset(sc, [(11, 34)]) + javelin(38, 4) + pawset(sc, [(38, 28)])
    return p


GECKOS = [(LIME, ORG, JADE), (TURQ, YEL, JADE), (ORG, LIME, YEL), (YEL, PINKC, JADE), (BLUEG, GOLD, JADE)]


# =========================== heroes ===========================
def saurushero(kit='hand'):
    shield_on = kit in ('shield',)
    kind = 'paired' if kit == 'paired' else 'club'
    return pic(bfig(DARKJ, GOLD, kind, shield_on, '', gold=True, cloak=RED, feathers=True, hornk='long', frill_edge=OBS if False else T.IVORY), 31)


def saurushero_great():
    # the Lizard Oldblood's great weapon: held across the front in both hands, the figure stepped down
    parts = bfig(DARKJ, GOLD, 'none', False, '', gold=True, cloak=RED, feathers=True, hornk='long')
    # drop the arms/fists/weapon parts of the standing pose and rebuild: simple version, same body shifted down
    keep = [x for x in parts if not (x[0].startswith('fist') or x[0] in ('armL', 'armR'))]
    keep = moved(keep, 0, 10)
    sc = DARKJ
    keep += [('armL', sc, L(11, 42, 14, 8, 7)), ('armR', sc, L(40, 42, 35, 9, 7))]
    keep += [hand('pawR', 35, 9, sc, 3), ('gmac', WOOD, R(3, 2, 44, 6)), ('gmac.mark', FLAT(WOOD[2]), R(4, 4, 43, 4)), ('gmac.grip', GOLD, R(24, 1, 25, 7))]
    teeth = U(*([P((xx, 2), (xx + 2, -1), (xx + 4, 2)) for xx in range(6, 43, 5)] + [P((xx, 6), (xx + 2, 9), (xx + 4, 6)) for xx in range(6, 43, 5)]))
    keep += [('gmac.obs', OBS, teeth), ('gmac.tip', OBS, P((44, 2), (49, 4), (44, 6)))] + fist(14, 4, sc, 3)
    return pic(keep, 32)


def skinkhero(kit='hand'):
    w = {'blowpipe': 'blowpipe', 'javelin': 'javelin', 'paired': 'paired'}.get(kit, 'javelin')
    sc, fin = LIME, GOLD
    parts = gecko(sc, fin, YEL, w, '', True, True)
    return pic(parts, 41)


# =========================== monsters ===========================
def coldone_mount(sc=GREEN, belly=None):
    """A Cold One from above, head up: a long narrow body, a raptor head, long legs, a thick tail."""
    c = 30
    p = ptail([(c, 90, 6), (c, 100, 5), (c + 3, 112, 3), (c, 119, 1)], sc, 'ctail')
    p += [('legBL', sc, O(c - 15, 82, c - 6, 100)), ('legBR', sc, O(c + 6, 82, c + 15, 100)), ('legFL', sc, O(c - 14, 38, c - 6, 54)), ('legFR', sc, O(c + 6, 38, c + 14, 54)),
          ('clawsBL', IVORY, U(P((c - 15, 99), (c - 13, 104), (c - 10, 99)), P((c - 11, 100), (c - 8, 104), (c - 6, 99)))),
          ('clawsBR', IVORY, U(P((c + 6, 99), (c + 8, 104), (c + 11, 99)), P((c + 10, 100), (c + 13, 104), (c + 15, 99)))),
          ('cbody', sc, O(c - 11, 38, c + 11, 100)), ('cbody.mark', FLAT(sc[2]), U(*[R(c - 8, y, c - 5, y) for y in range(46, 94, 8)] + [R(c + 5, y + 4, c + 8, y + 4) for y in range(46, 94, 8)])),
          ('cridge', RED, U(*[P((c, y), (c + (4 if i % 2 else -4), y + 1), (c, y + 4)) for i, y in enumerate(range(44, 96, 5))])),
          ('cneck', sc, rr(c - 5, 18, c + 5, 44, 3)),
          ('chead', sc, P((c - 8, 26), (c - 9, 14), (c - 5, 6), (c - 3, 0), (c + 3, 0), (c + 5, 6), (c + 9, 14), (c + 8, 26))),
          ('chead.mark', FLAT(sc[2]), U(R(c - 3, 4, c - 3, 5), R(c + 3, 4, c + 3, 5), R(c - 6, 22, c + 6, 22))),
          ('cteeth', FLAT(IVORY[0]), U(R(c - 2, 1, c - 2, 1), R(c, 1, c, 1), R(c + 2, 1, c + 2, 1), R(c - 5, 8, c - 5, 8), R(c + 5, 8, c + 5, 8))),
          ('ceyeL', FLAT(YELLOW[0]), R(c - 7, 13, c - 6, 14)), ('ceyeR', FLAT(YELLOW[0]), R(c + 6, 13, c + 7, 14))]
    return p


def coldone(role='', i=0, champion=False):
    sc = [GREEN, TEAL, OCHRE, BLUE][i % 4]
    p = coldone_mount(sc)
    p += [('saddle', LEATHER, O(30 - 12, 52, 30 + 12, 82)), ('saddle.band', RED, R(18, 66, 42, 68))]
    a_or_b = i % 2
    kind = 'spear' if i % 3 == 1 else 'club'
    if a_or_b == 0:
        rider = afig(IG, IGO, kind, True, role, champion)
    else:
        rider = bfig(IG, IGO, kind, True, role, gold=champion)
    rider = [x for x in rider if not x[0].startswith('tail')]
    p += moved(rider, 5, 42)
    return pic(p, 51 + i, (30, 60))


def toad():
    p = [('platform', STONE, rr(4, 6, 95, 93, 8)), ('platform.rim', GOLD, T.M(rr(4, 6, 95, 93, 8), rr(7, 9, 92, 90, 6))), ('platform.in', FLAT(STONE[2]), rr(10, 12, 89, 87, 5)),
         ('plat.mark', FLAT(STONE[1]), U(R(50, 12, 50, 87), R(10, 50, 89, 50)))]
    for (cx, cy) in ((10, 12), (89, 12), (10, 87), (89, 87)):
        p += [(f'gem{cx}{cy}', JADE, O(cx - 4, cy - 4, cx + 4, cy + 4))]
    # feathers fanned behind (above) the mage, a fat frog body, arms resting, a bulging-eyed head
    cols = [JADE, RED, BLUEFEA, GOLD, BLUEFEA, RED, JADE]
    for i, (ex, ey) in enumerate(((16, 36), (14, 24), (22, 14), (50, 8), (78, 14), (86, 24), (84, 36))):
        p += [(f'fe{i}', cols[i], L(50, 48, ex, ey, 6)), (f'fe{i}.mark', FLAT(cols[i][2]), L(50, 48, ex, ey, 1))]
    sc = [(0x58, 0xa8, 0xb8), (0x36, 0x78, 0x8c), (0x1e, 0x48, 0x58)]
    p += [('toad', sc, O(22, 40, 78, 86)), ('toad.mark', FLAT(sc[2]), U(*[R(x, y, x + 2, y) for x, y in ((30, 56), (66, 60), (38, 74), (60, 76), (48, 66))])),
          ('belly', FLAT((0xc8, 0xe0, 0xa8)), O(36, 64, 64, 84)),
          ('handL', sc, O(14, 52, 34, 68)), ('handR', sc, O(66, 52, 86, 68)),
          ('fing.L', IVORY, U(*[R(16 + 4 * k, 66, 17 + 4 * k, 69) for k in range(4)])), ('fing.R', IVORY, U(*[R(68 + 4 * k, 66, 69 + 4 * k, 69) for k in range(4)])),
          ('collar', GOLD, rr(32, 46, 68, 54, 3)), ('collar.gem', JADE, O(46, 46, 54, 54)),
          ('head', sc, O(28, 22, 72, 50)), ('mouth', FLAT(sc[2]), R(32, 44, 68, 44)),
          ('eyeL', sc, O(26, 16, 40, 30)), ('eyeR', sc, O(60, 16, 74, 30)),
          ('eyeL.in', FLAT(YELLOW[0]), O(29, 19, 37, 27)), ('eyeR.in', FLAT(YELLOW[0]), O(63, 19, 71, 27)),
          ('pupil', FLAT(OUTLINE), U(R(32, 21, 34, 25), R(66, 21, 68, 25))),
          ('nostril', FLAT(OUTLINE), U(R(44, 26, 45, 27), R(55, 26, 56, 27))),
          ('crown', GOLD, rr(40, 34, 60, 40, 2)), ('crown.gem', JADE, R(48, 35, 52, 39))]
    return pic(p, 61, (50, 50))


def krox(i=0):
    n, c, fn = D1.DESIGNS[i]
    return pic(OG.scaled(fn(), 1.6), 71 + i, (40, 40))


def pterosaur(i=0):
    """A gecko riding a pterosaur from above: wings spread, a long crested head, a thin tail."""
    sc = [(0x98, 0x70, 0x58), (0x70, 0x4c, 0x38), (0x48, 0x2c, 0x20)] if i == 0 else [(0xb0, 0x58, 0x58), (0x84, 0x34, 0x38), (0x54, 0x1c, 0x20)]
    wing = [(0xd8, 0xa8, 0x70), (0xb0, 0x7c, 0x48), (0x78, 0x50, 0x2c)] if i == 0 else [(0xe8, 0x98, 0x70), (0xc0, 0x68, 0x48), (0x84, 0x3c, 0x28)]
    p = [('tail', sc, P((48, 70), (52, 70), (51, 98), (49, 98))), ('tailtip', RED, P((46, 96), (54, 96), (50, 100))),
         ('wingL', wing, P((42, 38), (30, 30), (10, 20), (2, 28), (8, 36), (3, 44), (14, 46), (12, 56), (26, 56), (34, 66), (44, 64))),
         ('wingR', wing, P((58, 38), (70, 30), (90, 20), (98, 28), (92, 36), (97, 44), (86, 46), (88, 56), (74, 56), (66, 66), (56, 64))),
         ('wingL.mark', FLAT(wing[2]), U(L(42, 40, 8, 24, 1), L(42, 44, 6, 40, 1), L(42, 48, 14, 54, 1))),
         ('wingR.mark', FLAT(wing[2]), U(L(58, 40, 92, 24, 1), L(58, 44, 94, 40, 1), L(58, 48, 86, 54, 1))),
         ('legs', sc, U(O(40, 62, 46, 72), O(54, 62, 60, 72))),
         ('pbody', sc, O(40, 34, 60, 72)), ('pbody.mark', FLAT(sc[2]), U(R(46, 40, 54, 40), R(46, 46, 54, 46))),
         ('pneck', sc, R(45, 16, 55, 36)),
         ('pcrest', RED, P((44, 12), (56, 12), (50, 0))),
         ('phead', sc, O(42, 4, 58, 24)), ('pbeak', sc, P((46, 8), (54, 8), (51, -1), (49, -1))),
         ('peyes', FLAT(YELLOW[0]), U(R(44, 12, 45, 13), R(55, 12, 56, 13)))]
    rider = gecko(LIME, ORG, JADE, 'javelin', '', False, False, i)
    rider = [x for x in rider if not x[0].startswith(('tail',))]
    p += moved(rider, 25, 28)
    return pic(p, 81 + i, (50, 50))


def hornback():
    c = 50
    sc = [(0x8c, 0x98, 0x70), (0x62, 0x70, 0x4c), (0x3c, 0x48, 0x2c)]
    plate = [(0xe8, 0xb0, 0x58), (0xc0, 0x80, 0x30), (0x84, 0x50, 0x18)]
    p = ptail([(c, 150, 14), (c, 168, 11), (c + 3, 184, 7), (c, 198, 3)], sc, 'tail')
    p += [('tailspk', STEEL, U(P((c - 8, 186), (c - 16, 184), (c - 8, 192)), P((c + 11, 186), (c + 19, 184), (c + 11, 192)), P((c - 6, 176), (c - 14, 174), (c - 6, 182)), P((c + 9, 176), (c + 17, 174), (c + 9, 182))))]
    for (lx, ly) in ((14, 56), (78, 56), (12, 124), (80, 124)):
        p += [(f'leg{lx}{ly}', sc, rr(lx, ly, lx + 14, ly + 28, 5)), (f'foot{lx}{ly}', IVORY, U(R(lx + 1, ly + 25, lx + 3, ly + 28), R(lx + 6, ly + 25, lx + 8, ly + 28), R(lx + 11, ly + 25, lx + 13, ly + 28)))]
    p += [('body', sc, O(18, 44, 82, 160)), ('body.mark', FLAT(sc[2]), U(*[L(22, y, 30, y + 3, 1) for y in range(60, 150, 14)] + [L(78, y, 70, y + 3, 1) for y in range(66, 150, 14)]))]
    plates = []
    for i, y in enumerate(range(52, 150, 12)):
        cx = c + (6 if i % 2 else -6)
        plates.append((f'plate{i}', plate, P((cx, y - 8), (cx + 8, y), (cx, y + 8), (cx - 8, y))))
    p += plates
    # howdah: a wooden platform with a rail, gecko crew
    p += [('howdah', WOOD, rr(26, 78, 74, 130, 4)), ('howdah.in', DARK_WOOD, rr(30, 82, 70, 126, 3)), ('howdah.rail', GOLD, T.M(rr(26, 78, 74, 130, 4), rr(29, 81, 71, 127, 3)))]
    for k, (hx, hy, col) in enumerate(((40, 92, LIME), (60, 92, TURQ), (40, 112, ORG), (60, 112, YEL))):
        p += [(f'cr{k}b', col, O(hx - 8, hy, hx + 8, hy + 10)), (f'cr{k}h', col, O(hx - 4, hy - 8, hx + 4, hy + 2)), (f'cr{k}s', col, rr(hx - 2, hy - 13, hx + 2, hy - 6, 1)),
              (f'cr{k}e.mark', FLAT(YELLOW[0]), U(R(hx - 3, hy - 4, hx - 3, hy - 4), R(hx + 3, hy - 4, hx + 3, hy - 4))),
              (f'cr{k}j', WOOD, R(hx + 9, hy - 12, hx + 9, hy + 8)), (f'cr{k}jh', OBS, P((hx + 8, hy - 11), (hx + 9, hy - 16), (hx + 10, hy - 11)))]
    p += [('bow', DARK_WOOD, T.M(O(34, 66, 66, 100), O(37, 70, 63, 104))), ('bowstring', FLAT(IVORY[1]), R(38, 83, 62, 83))] if False else []
    # horned head with a big frill, a nose horn and brow horns
    p += [('frill', plate, O(22, 18, 78, 54)), ('frill.rim', GOLD, T.M(O(22, 18, 78, 54), O(25, 21, 75, 51))),
          ('frill.studs', IVORY, U(*[O(int(50 + 25 * dx) - 1, int(36 + 16 * dy) - 1, int(50 + 25 * dx) + 1, int(36 + 16 * dy) + 1) for dx, dy in ((1, .2), (.7, -.7), (0, -1), (-.7, -.7), (-1, .2))])),
          ('neck', sc, O(30, 32, 70, 62)),
          ('head', sc, O(34, 16, 66, 50)), ('snout', sc, rr(40, 6, 60, 26, 4)),
          ('beak', IVORY, rr(42, 4, 58, 11, 2)),
          ('hornL', IVORY, P((36, 24), (22, 2), (30, 4), (42, 20))), ('hornR', IVORY, P((64, 24), (78, 2), (70, 4), (58, 20))),
          ('hornN', IVORY, P((46, 12), (50, -2), (54, 12))),
          ('eyes', FLAT(YELLOW[0]), U(R(38, 28, 40, 30), R(60, 28, 62, 30)))]
    return pic(p, 91, (50, 100))


def salamander():
    sc = [(0xd8, 0x70, 0x38), (0xa8, 0x44, 0x20), (0x70, 0x28, 0x10)]
    c = 22
    p = ptail([(c, 66, 6), (c + 2, 78, 5), (c - 1, 90, 3), (c + 2, 99, 1)], sc, 'tail')
    p += [('legFL', sc, O(c - 16, 24, c - 6, 40)), ('legFR', sc, O(c + 6, 24, c + 16, 40)), ('legBL', sc, O(c - 16, 56, c - 6, 72)), ('legBR', sc, O(c + 6, 56, c + 16, 72)),
          ('body', sc, O(c - 11, 20, c + 11, 78)), ('belly', FLAT(sc[0]), R(c - 2, 30, c + 1, 72)),
          ('spines', IVORY, U(*[P((c, y), (c + (4 if i % 2 else -4), y + 1), (c, y + 4)) for i, y in enumerate(range(24, 70, 5))])),
          ('neck', sc, rr(c - 6, 10, c + 6, 26, 3)), ('head', sc, P((c - 9, 18), (c - 8, 8), (c - 4, 2), (c + 4, 2), (c + 8, 8), (c + 9, 18))),
          ('eyes', FLAT(YELLOW[0]), U(R(c - 6, 8, c - 5, 9), R(c + 5, 8, c + 6, 9))),
          ('mouth', FLAT((0x3a, 0x10, 0x08)), R(c - 4, 3, c + 4, 4)),
          ('fire', IGO if False else [(0xff, 0xf0, 0x90), (0xff, 0xa0, 0x30), (0xe0, 0x50, 0x10)], P((c - 5, 3), (c - 8, -1), (c, 0), (c + 8, -1), (c + 5, 3)))]
    # the gecko handler beside it
    hx = 42
    sk = gecko(LIME, ORG, JADE, 'javelin', '', False, False, 1)
    sk = [x for x in sk if not x[0].startswith(('tail', 'fin'))]
    sk = [x for x in sk if not (x[0].startswith(('jshaft', 'jhead', 'jshine', 'jtassel', 'shield', 'sun')))]
    p += moved(sk, 15, 52)[:0]
    p += [('hbody', LIME, O(hx - 5, 54, hx + 5, 72)), ('hhead', LIME, O(hx - 4, 44, hx + 4, 56)), ('hsnout', LIME, rr(hx - 2, 40, hx + 2, 48, 1)),
          ('htail', PINKC, L(hx, 72, hx - 3, 82, 2)), ('hfin', ORG, R(hx, 48, hx, 62)),
          ('goad', WOOD, R(hx - 8, 38, hx - 8, 76)), ('goadtip', STEEL, P((hx - 10, 40), (hx - 8, 34), (hx - 6, 40))),
          hand('hpaw', hx - 6, 62, LIME, 2)]
    return pic(p, 92, (25, 50))


# =========================== the table ===========================
def pair(items):
    return items


def mix_ab(role='', kind='club', trim=False):
    a, b = lizard_set(role, kind, trim)
    return a, b


S, V, EXTRA = {}, {}, {}


def build():
    # ---- Lizard Warriors: A and B mixed; the spear kit via EXTRA ----
    a, b = lizard_set('', 'club')
    S['tow-lz-lizard'] = a()
    V['tow-lz-lizard'] = [b(), a(*[PAL['teal'], IGO]) if False else (lambda: pic(afig(TURQ, ORG, 'club'), 14)),
                          (lambda: pic(bfig(BLUEG, ORG, 'club'), 8)), (lambda: pic(afig(OCHRE, ORG, 'club'), 15)), (lambda: pic(bfig(OCHRE, RED, 'club'), 9))]
    EXTRA['tow-lz-lizard-thrusting-spears'] = ('tow-lz-lizard', lambda: pic(afig(IG, IGO, 'spear'), 13))
    V['tow-lz-lizard-thrusting-spears'] = [(lambda: pic(bfig(IG, IGO, 'spear'), 7)), (lambda: pic(afig(TURQ, ORG, 'spear'), 14)),
                                           (lambda: pic(bfig(BLUEG, ORG, 'spear'), 8)), (lambda: pic(afig(OCHRE, ORG, 'spear'), 15)), (lambda: pic(bfig(OCHRE, RED, 'spear'), 9))]
    S['tow-lz-lizard-champion'] = lambda: pic(bfig(IG, GOLD, 'club', True, '', gold=True, hornk='long'), 17)
    S['tow-lz-lizard-standard'] = lambda: pic(afig(IG, IGO, 'club', True, 'standard'), 18)
    S['tow-lz-lizard-musician'] = lambda: pic(bfig(IG, IGO, 'club', True, 'musician'), 19)
    # ---- Temple Guard: gold armour and jade, a halberd upright at the right, a shield at the left ----
    tg = lambda sc=DARKJ, fc=GOLD, hk='long': (lambda: pic(bfig(sc, fc, 'halberd', True, '', gold=True, hornk=hk), 21))
    S['tow-lz-templeguard'] = tg()
    V['tow-lz-templeguard'] = [tg(BLUEG, GOLD, 'stub'), tg(DARKJ, RED, 'long'), tg(TEAL, GOLD, 'stub'), tg(GREEN, YEL, 'long'), tg(BLUE, GOLD, 'long')]
    S['tow-lz-templeguard-champion'] = lambda: pic(bfig(DARKJ, GOLD, 'halberd', True, '', gold=True, cloak=RED, feathers=True, hornk='long'), 22)
    S['tow-lz-templeguard-standard'] = lambda: pic(bfig(DARKJ, GOLD, 'club', True, 'standard', gold=True, hornk='long'), 23)
    S['tow-lz-templeguard-musician'] = lambda: pic(bfig(DARKJ, GOLD, 'club', True, 'musician', gold=True, hornk='long'), 24)
    # ---- Geckos: design 1, the javelin-and-buckler picture; blowpipes via EXTRA; variations of colour and crest ----
    S['tow-lz-gecko'] = lambda: pic(gecko(*GECKOS[0]), 41)
    V['tow-lz-gecko'] = [(lambda i=i: pic(gecko(GECKOS[i][0], GECKOS[i][1], GECKOS[i][2], 'javelin', '', False, False, i), 41 + i)) for i in range(1, 5)]
    EXTRA['tow-lz-gecko-blowpipes'] = ('tow-lz-gecko', lambda: pic(gecko(*GECKOS[0], 'blowpipe'), 42))
    V['tow-lz-gecko-blowpipes'] = [(lambda i=i: pic(gecko(GECKOS[i][0], GECKOS[i][1], GECKOS[i][2], 'blowpipe', '', False, False, i), 42 + i)) for i in range(1, 5)]
    S['tow-lz-gecko-champion'] = lambda: pic(gecko(LIME, GOLD, JADE, 'javelin', '', True, True), 43)
    S['tow-lz-gecko-standard'] = lambda: pic(gecko(TURQ, YEL, JADE, 'javelin', 'standard'), 44)
    S['tow-lz-gecko-musician'] = lambda: pic(gecko(ORG, LIME, YEL, 'javelin', 'musician'), 45)
    # ---- Cold One riders ----
    S['tow-lz-coldone'] = lambda: coldone('', 0)
    V['tow-lz-coldone'] = [(lambda i=i: coldone('', i)) for i in range(1, 5)]
    S['tow-lz-coldone-champion'] = lambda: coldone('', 2, True)
    S['tow-lz-coldone-standard'] = lambda: coldone('standard', 1)
    S['tow-lz-coldone-musician'] = lambda: coldone('musician', 3)
    # ---- heroes ----
    S['tow-lz-saurushero'] = lambda: saurushero('hand')
    EXTRA['tow-lz-saurushero-shield'] = ('tow-lz-saurushero', lambda: saurushero('shield'))
    EXTRA['tow-lz-saurushero-paired'] = ('tow-lz-saurushero', lambda: saurushero('paired'))
    EXTRA['tow-lz-saurushero-great'] = ('tow-lz-saurushero', saurushero_great)
    S['tow-lz-skinkhero'] = lambda: skinkhero('hand')
    EXTRA['tow-lz-skinkhero-blowpipe'] = ('tow-lz-skinkhero', lambda: skinkhero('blowpipe'))
    EXTRA['tow-lz-skinkhero-paired'] = ('tow-lz-skinkhero', lambda: skinkhero('paired'))
    S['tow-lz-toad'] = toad
    S['tow-lz-krox'] = lambda: krox(0)
    V['tow-lz-krox'] = [(lambda i=i: krox(i)) for i in range(1, 5)]
    S['tow-lz-flyer'] = lambda: pterosaur(0)
    V['tow-lz-flyer'] = [lambda: pterosaur(1)]
    S['tow-lz-beast'] = hornback
    S['tow-lz-salamander'] = salamander


build()
SPRITES, VARIANTS = S, V
REGIMENTS = [(['tow-lz-lizard-standard', 'tow-lz-lizard-champion', 'tow-lz-lizard-musician'], 'tow-lz-lizard', 5, 3),
             ([], 'tow-lz-lizard-thrusting-spears', 5, 2),
             (['tow-lz-templeguard-standard', 'tow-lz-templeguard-champion', 'tow-lz-templeguard-musician'], 'tow-lz-templeguard', 5, 3),
             (['tow-lz-gecko-standard', 'tow-lz-gecko-champion', 'tow-lz-gecko-musician'], 'tow-lz-gecko', 6, 3),
             ([], 'tow-lz-gecko-blowpipes', 6, 2),
             (['tow-lz-coldone-standard', 'tow-lz-coldone-champion', 'tow-lz-coldone-musician'], 'tow-lz-coldone', 5, 2),
             ([], 'tow-lz-krox', 3, 2)]
