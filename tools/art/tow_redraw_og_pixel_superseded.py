# THE EARLIER EDITION, ORC & GOBLIN TRIBES, REDRAWN (2026-10-13) on the figure chosen from the design sheets (previews/tow-orc-designs.png,
# design 4 = the Orc Boy base, design 1 = the Savage Orc): a hunched, very wide green orc seen from above,
# a small head pushed forward and low with pointed ears and tusks, fur-edged shoulders, a small hide vest so the
# green shows, a choppa (a broad cleaver slab, not an axe) held upright at the right, a round plank shield
# on the left arm. Kits as the Dwarfs: hand (the main picture) / shield / great / paired, via EXTRA; a look mix via
# VARIANTS. The Goblins, mounts, monsters and machines keep the previous redraw's drawings
# (tow_redraw_og_detailed_superseded.py), which were fine as they were.
# Preview only: python3 tools/art/tow_redraw.py sheet og
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_sprites as T
import tow_redraw_og_detailed_superseded as OLD
from tow_sprites import (R, O, L, P, PX, U, C, M, FLAT, draw, on_base, hand, mirrored_x, moved,
                         ORC, BOSS_ORC, RAG, YELLOW, IRON, BLACK_IRON, CHOPPA, IVORY, LEATHER, WOOD, DARK_WOOD,
                         GOLD, BRASS, CLOTH_BLACK, CLOTH_WHITE, OUTLINE, HAIR, STEEL, ROBE, TUNIC, SKIN, EYE)
from PIL import Image

BLACK_SKIN = [(0x72, 0x92, 0x48), (0x4c, 0x68, 0x2a), (0x2e, 0x44, 0x18)]
FUR = [(0xa8, 0x94, 0x78), (0x7a, 0x68, 0x50), (0x4e, 0x42, 0x32)]
GREY_FUR = [(0x9c, 0x9c, 0x98), (0x70, 0x70, 0x6c), (0x48, 0x48, 0x46)]
HAIR_BLACK = [(0x3a, 0x30, 0x2c), (0x24, 0x1c, 0x18), (0x14, 0x10, 0x0e)]
HAIR_RED = [(0xd0, 0x4a, 0x3a), (0xa0, 0x2c, 0x22), (0x64, 0x16, 0x12)]
HAIR_WHITE = [(0xe8, 0xe8, 0xe0), (0xb8, 0xb8, 0xb0), (0x80, 0x80, 0x78)]
PLATE = [(0x6c, 0x70, 0x7c), (0x44, 0x46, 0x50), (0x26, 0x28, 0x30)]
GLOW_GREEN = T.GLOW_GREEN
PAINT_WHITE = FLAT((0xf0, 0xf0, 0xe0))
PAINT_RED = FLAT(RAG[0])


def rr(x0, y0, x1, y1, c):
    return P((x0 + c, y0), (x1 - c + 1, y0), (x1 + 1, y0 + c), (x1 + 1, y1 - c + 1), (x1 - c + 1, y1 + 1),
             (x0 + c, y1 + 1), (x0, y1 - c + 1), (x0, y0 + c))


def both(name, mat, shape):
    return [(name + 'R', mat, shape), (name + 'L', mat, mirrored_x(shape, 50))]


def mirror_parts(parts, tag='M'):
    return [(n + tag, m, mirrored_x(s, 50)) for n, m, s in parts]


# ---- scaling (the Black Orcs stand on 30 mm bases) ----
def sc(shape, f):
    k = shape[0]
    r = lambda v: int(round(v * f))
    if k in ('r', 'o'):
        x0, y0, x1, y1 = shape[1]
        return (k, (r(x0), r(y0), r((x1 + 1)) - 1, r((y1 + 1)) - 1))
    if k == 'l':
        return ('l', r(shape[1]), r(shape[2]), r(shape[3]), r(shape[4]), max(1, r(shape[5])))
    if k == 'p':
        return ('p', [(r(x), r(y)) for x, y in shape[1]])
    if k == 'px':
        return ('px', [(r(x), r(y)) for x, y in shape[1]])
    if k == 'u':
        return ('u', [sc(s, f) for s in shape[1]])
    if k == 'c':
        x0, y0, x1, y1 = shape[2]
        return ('c', sc(shape[1], f), (r(x0), r(y0), r(x1 + 1) - 1, r(y1 + 1) - 1))
    if k == 'm':
        return ('m', sc(shape[1], f), sc(shape[2], f))
    raise ValueError(k)


def scaled(parts, f):
    return [(n, m, sc(s, f)) for n, m, s in parts]


# ---- the orc ----
def shoulders(style, sk=ORC):
    if style == 'bare':
        return both('sh', sk, O(33, 22, 47, 38)) + both('sh.mark', FLAT(sk[2]), U(R(38, 27, 43, 27), R(40, 26, 40, 31)))
    if style == 'fur':
        return both('sh', FUR, P((33, 26), (37, 22), (40, 25), (43, 22), (46, 26), (49, 29), (46, 32), (48, 36), (44, 38), (40, 36), (36, 38), (33, 34))) + \
            both('sh.mark', FLAT(FUR[2]), U(R(38, 28, 40, 28), R(43, 31, 45, 31), R(39, 34, 41, 34)))
    if style == 'grey':
        return both('sh', GREY_FUR, P((33, 26), (37, 22), (40, 25), (43, 22), (46, 26), (49, 29), (46, 32), (48, 36), (44, 38), (40, 36), (36, 38), (33, 34))) + \
            both('sh.mark', FLAT(GREY_FUR[2]), U(R(38, 28, 40, 28), R(43, 31, 45, 31), R(39, 34, 41, 34)))
    if style == 'plate':
        return both('sh', IRON, P((33, 23), (47, 24), (49, 32), (45, 38), (34, 37))) + \
            both('sh2', BLACK_IRON, P((36, 27), (46, 27), (47, 33), (38, 35))) + \
            both('sh.riv', FLAT(IRON[0]), U(R(38, 29, 38, 29), R(43, 30, 43, 30), R(40, 34, 40, 34)))
    if style == 'spike':
        return both('sh', IRON, P((33, 24), (44, 23), (48, 28), (47, 37), (36, 38), (33, 33))) + \
            both('sh.spk', STEEL, U(P((38, 23), (40, 18), (43, 23)), P((44, 25), (48, 22), (47, 29)))) + \
            both('sh.riv', FLAT(IRON[2]), U(R(38, 30, 38, 30), R(43, 33, 43, 33)))
    if style == 'black':   # Black Orc plate: heavy black iron pauldrons, a spike, gold-free
        return both('sh', PLATE, P((33, 23), (46, 23), (49, 30), (47, 38), (34, 38))) + \
            both('sh2', BLACK_IRON, P((35, 26), (46, 26), (47, 32), (38, 35))) + \
            both('sh.spk', STEEL, U(P((39, 22), (41, 17), (44, 23)))) + \
            both('sh.riv', FLAT(PLATE[0]), U(R(38, 29, 38, 29), R(43, 31, 43, 31)))
    raise ValueError(style)


def head(style, sk=ORC, hair=HAIR_BLACK, cap_trim=None):
    ears = both('ear', sk, P((31, 16), (38, 12), (36, 19), (31, 21)))
    tusks = both('tusk', IVORY, P((29, 13), (31, 8), (27, 12)))
    base = [('skull', sk, O(19, 12, 31, 26)), ('snout', sk, O(21, 9, 29, 17)),
            ('snout.mark', FLAT(sk[2]), U(R(23, 11, 23, 12), R(26, 11, 26, 12))), ('brow', FLAT(sk[2]), R(21, 15, 29, 15))]
    cap = [('cap', IRON, O(19, 14, 31, 26)), ('cap.rim', FLAT(IRON[2]), R(20, 18, 30, 18)),
           ('cap.riv', FLAT(IRON[0]), U(R(21, 21, 21, 21), R(29, 21, 29, 21), R(25, 16, 25, 16)))]
    if cap_trim:
        cap += [('cap.trim', cap_trim, R(20, 17, 30, 17))]
    if style == 'bare':
        return ears + tusks + base
    if style == 'mohawk':
        return ears + tusks + base + [('hair', hair, P((24, 22), (24, 16), (25, 14), (26, 17), (27, 14), (27, 22)))]
    if style == 'topknot':
        return ears + tusks + base + [('hair', hair, O(22, 18, 28, 24)), ('hair.mark', FLAT(hair[2]), R(25, 19, 25, 23))]
    if style == 'bone':     # a savage's bone-spiked head
        return ears + tusks + base + [('bone', IVORY, U(P((22, 18), (21, 14), (24, 18)), P((27, 18), (28, 14), (30, 18))))]
    if style == 'cap':
        return ears + tusks + base + cap + [('nose', IRON, R(24, 10, 25, 16))]
    if style == 'horned':
        horns = both('horn', IVORY, P((31, 18), (36, 18), (41, 12), (38, 9), (39, 14), (31, 14)))
        return horns + ears + tusks + base + cap
    if style == 'bucket':
        return tusks + [('bucket', BLACK_IRON, rr(17, 11, 32, 27, 3)), ('bucket.slit', FLAT(T.OUTLINE), R(19, 14, 30, 15)),
                        ('bucket.band', IRON, R(17, 21, 32, 22)), ('bucket.riv', FLAT(IRON[0]), U(R(19, 24, 19, 24), R(30, 24, 30, 24)))]
    if style == 'plate':    # a Black Orc's visored helm
        return tusks + [('bucket', PLATE, rr(17, 11, 32, 27, 3)), ('bucket.slit', FLAT(T.OUTLINE), R(19, 14, 30, 15)),
                        ('bucket.brow', BLACK_IRON, R(17, 17, 32, 18)), ('bucket.riv', FLAT(PLATE[0]), U(R(19, 22, 19, 22), R(30, 22, 30, 22), R(24, 20, 25, 20)))]
    raise ValueError(style)


def choppa(x=40, big=False):
    """A cleaver: a haft and a broad heavy slab blade, square-backed with a chopped notch."""
    b = 2 if big else 0
    return [('chop.haft', LEATHER, R(x, 14, x + 1, 32)), ('chop.pom', IRON, R(x - 1, 31, x + 2, 33)),
            ('chop', CHOPPA, P((x - 3, 4 - b), (x + 2, 0), (x + 9, 1), (x + 9, 14), (x + 5, 18 + b), (x - 3, 17 + b), (x - 1, 11))),
            ('chop.mark', FLAT(CHOPPA[2]), U(R(x + 1, 3, x + 1, 14), R(x + 5, 6, x + 5, 12))),
            ('chop.notch', FLAT(T.OUTLINE), R(x + 9, 6, x + 9, 7))]


def club(x=40):
    return [('club.haft', WOOD, R(x, 12, x + 1, 33)), ('club', DARK_WOOD, P((x - 3, 3), (x + 1, 0), (x + 6, 3), (x + 6, 13), (x + 2, 15), (x - 3, 12))),
            ('club.spk', STEEL, U(P((x + 6, 5), (x + 9, 7), (x + 6, 8)), P((x - 3, 5), (x - 6, 7), (x - 3, 8)), P((x, 0), (x + 1, -2), (x + 2, 0)))),
            ('club.band', IRON, R(x - 3, 8, x + 6, 9))]


def shield():
    return [('shield', WOOD, O(0, 8, 16, 27)), ('shield.band', IRON, O(2, 10, 14, 25)),
            ('shield.pl', DARK_WOOD, O(3, 11, 13, 24)),
            ('shield.mark', FLAT(WOOD[2]), U(R(8, 11, 8, 24), R(4, 17, 12, 17))),
            ('shield.boss', IRON, O(6, 15, 10, 20))]


def drum():
    return [('drum', LEATHER, O(0, 6, 17, 26)), ('drum.top', T.HIDE, O(2, 8, 15, 22)),
            ('drum.mark', FLAT(RAG[1]), U(L(4, 12, 13, 18, 2))), ('drum.rim', FLAT(IVORY[0]), PX((1, 15), (16, 15), (8, 7), (8, 25)))]


def banner(big=False):
    w0 = 33 if big else 42
    rag = P((w0, 1), (49, 1), (49, 30), (46, 27), (44, 32), (42, 28) if not big else (40, 29), (w0, 31))
    if big:
        rag = P((w0, 1), (49, 1), (49, 30), (47, 27), (44, 33), (41, 28), (38, 32), (35, 28), (w0, 31))
    return [('pole', WOOD, R(40, 0, 41, 42)), ('pole.top', IRON, R(39, 0, 42, 2)),
            ('flag', CLOTH_BLACK, rag), ('flag.rim', FLAT(RAG[0]), R(w0 + 1, 2, 48, 2)),
            ('flag.mark', CLOTH_WHITE, O(w0 + 3 if not big else 40, 6, w0 + 7 if not big else 46, 11)),
            ('flag.eyes', FLAT(OUTLINE), U(R((w0 + 4) if not big else 41, 8, (w0 + 4) if not big else 41, 8), R((w0 + 6) if not big else 44, 8, (w0 + 6) if not big else 44, 8))),
            ('flag.jaw', FLAT(CLOTH_WHITE[1]), R((w0 + 4) if not big else 41, 12, (w0 + 6) if not big else 45, 13))]


def vest(style, sk=ORC):
    if style == 'hide':
        return [('vest', FUR, P((20, 36), (30, 36), (33, 46), (17, 46))), ('vest.mark', FLAT(FUR[2]), U(R(22, 39, 24, 39), R(26, 42, 28, 42)))]
    if style == 'rag':
        return [('vest', RAG, P((20, 36), (30, 36), (33, 46), (29, 43), (25, 47), (21, 43), (17, 46))), ('vest.mark', FLAT(RAG[2]), R(25, 37, 25, 44))]
    if style == 'plate':
        return [('vest', IRON, P((19, 35), (31, 35), (34, 46), (16, 46))), ('vest.riv', FLAT(IRON[0]), U(R(21, 38, 21, 38), R(29, 38, 29, 38), R(23, 43, 23, 43), R(27, 43, 27, 43)))]
    if style == 'black':
        return [('vest', PLATE, P((18, 34), (32, 34), (35, 46), (15, 46))), ('vest.plate', BLACK_IRON, P((21, 37), (29, 37), (31, 44), (19, 44))),
                ('vest.riv', FLAT(PLATE[0]), U(R(21, 36, 21, 36), R(29, 36, 29, 36), R(24, 44, 24, 44), R(26, 44, 26, 44)))]
    return []


def paint(sk):
    """A savage's warpaint: white stripes on the chest and the shoulders, red on the face."""
    return [('torso.mark', PAINT_WHITE, U(R(13, 30, 19, 30), R(31, 30, 37, 30), R(14, 34, 18, 34), R(32, 34, 36, 34), R(24, 29, 25, 35))),
            ('shpaint.mark', PAINT_WHITE, U(R(36, 27, 44, 27), R(36, 31, 44, 31), R(5, 27, 13, 27), R(5, 31, 13, 31))),
            ('facepaint.mark', PAINT_RED, U(R(20, 13, 22, 13), R(28, 13, 30, 13), R(22, 22, 28, 22)))]


def orc_parts(look, kit='hand', role='', skin=ORC, savage=False, black=False, dy=0):
    """look: dict(hd, sh, vest, hair). kit: hand / shield / great / paired. role: '', champion, standard, musician."""
    hd, shs, vs = look['hd'], look['sh'], look['vest']
    great = kit == 'great' and role == ''
    if great:
        dy = 7
    body = [('torso', skin, O(7, 22, 43, 47))] + vest(vs, skin)
    sholds = shoulders(shs, skin)
    hair = look.get('hair', HAIR_BLACK)
    hd_parts = head(hd, skin, hair, look.get('cap_trim'))
    if savage:
        hd_parts = hd_parts + [paint(skin)[2]]
    parts = moved(body, 0, dy)
    if savage:
        parts += moved([paint(skin)[0]], 0, dy)
    if great:
        arms = [('armL', skin, L(12, 35, 13, 15, 7)), ('armR', skin, L(38, 35, 34, 17, 7))]
    elif kit == 'paired':
        arms = [('armL', skin, L(11, 32, 9, 22, 7)), ('armR', skin, L(40, 31, 41, 21, 7))]
    else:
        arms = [('armL', skin, L(11, 32, 8, 25, 7)), ('armR', skin, L(40, 31, 41, 21, 7))]
    parts += arms + moved(sholds, 0, dy)
    if savage:
        parts += moved([paint(skin)[1]], 0, dy)
    parts += moved(hd_parts, 0, dy)
    big = role == 'champion'
    if great:
        parts += [hand('handR', 34, 17, skin, 3), ('haft', LEATHER, R(3, 12, 41, 13)), ('pom', IRON, R(1, 11, 3, 14)),
                  ('chop', CHOPPA, P((36, 7), (42, 1), (49, 3), (49, 20), (44, 23), (36, 18))),
                  ('chop.mark', FLAT(CHOPPA[2]), U(R(41, 5, 41, 18), R(46, 9, 46, 16))),
                  hand('handL', 13, 14, skin, 3)]
        return parts
    if role == 'standard':
        parts += shield() + [hand('fistL', 8, 28, skin, 3)] + banner() + [hand('fistR', 41, 22, skin, 3)]
    elif role == 'musician':
        parts += drum() + [hand('fistL', 8, 27, skin, 3),
                           ('stick', IVORY, L(41, 12, 36, 17, 2)), hand('fistR', 41, 22, skin, 3)]
    else:
        if kit == 'shield' or role == 'champion':
            parts += shield() + [hand('fistL', 8, 28, skin, 3)]
        elif kit == 'paired':
            parts += mirror_parts(choppa(40, big), 'M') + [hand('fistL', 8, 22, skin, 3)]
        else:
            parts += [hand('fistL', 8, 28, skin, 3)]
        parts += (club(40) if look.get('club') else choppa(40, big)) + [hand('fistR', 41, 22, skin, 3)]
    return parts


def orc_pic(look, kit='hand', role='', skin=ORC, savage=False, seed=7):
    return on_base((25, 25), orc_parts(look, kit, role, skin, savage), seed)


def black_pic(look, kit='hand', role='', seed=9):
    parts = orc_parts(look, kit, role, BLACK_SKIN, False)
    return on_base((30, 30), scaled(parts, 1.2), seed)


# ---- looks (the mix): head, shoulders, vest, hair ----
LOOKS = [dict(hd='mohawk', sh='fur', vest='hide'),
         dict(hd='cap', sh='fur', vest='rag'),
         dict(hd='bare', sh='plate', vest='hide'),
         dict(hd='horned', sh='fur', vest='hide'),
         dict(hd='mohawk', sh='spike', vest='rag', hair=HAIR_RED),
         dict(hd='topknot', sh='grey', vest='hide', hair=HAIR_WHITE)]
SAVAGE = [dict(hd='bare', sh='bare', vest='rag'),
          dict(hd='mohawk', sh='bare', vest='rag', hair=HAIR_RED),
          dict(hd='bone', sh='bare', vest='rag'),
          dict(hd='topknot', sh='bare', vest='rag', hair=HAIR_BLACK),
          dict(hd='bare', sh='bare', vest='hide'),
          dict(hd='mohawk', sh='bare', vest='rag', hair=HAIR_WHITE)]
BLACKS = [dict(hd='plate', sh='black', vest='black'),
          dict(hd='bucket', sh='black', vest='black'),
          dict(hd='cap', sh='black', vest='black'),
          dict(hd='plate', sh='spike', vest='black'),
          dict(hd='bucket', sh='spike', vest='black'),
          dict(hd='horned', sh='black', vest='black')]


def rank(fn, looks):
    return (lambda: fn(looks[0])), [(lambda l=l: fn(l)) for l in looks[1:]]


S, V, EXTRA = {}, {}, {}


def orc_set():
    # the Orc Boy and his kits
    S['tow-og-orc-boy'], V['tow-og-orc-boy'] = rank(lambda l: orc_pic(l, 'hand'), LOOKS)
    for kit in ('shield', 'paired'):
        k = f'tow-og-orc-boy-{kit}'
        main, vs = rank(lambda l, kit=kit: orc_pic(l, kit), LOOKS)
        EXTRA[k] = ('tow-og-orc-boy', main)
        V[k] = vs
    main, vs = rank(lambda l: orc_pic(l, 'hand', savage=True), SAVAGE)
    EXTRA['tow-og-orc-boy-savage'] = ('tow-og-orc-boy', main)
    V['tow-og-orc-boy-savage'] = vs
    for kit in ('shield', 'paired'):
        k = f'tow-og-orc-boy-savage-{kit}'
        main, vs = rank(lambda l, kit=kit: orc_pic(l, kit, savage=True), SAVAGE)
        EXTRA[k] = ('tow-og-orc-boy', main)
        V[k] = vs
    champ = dict(hd='horned', sh='plate', vest='hide', cap_trim=GOLD)
    S['tow-og-orc-boy-champion'] = lambda: orc_pic(champ, 'shield', 'champion', BOSS_ORC)
    S['tow-og-orc-boy-standard'] = lambda: orc_pic(LOOKS[1], 'shield', 'standard')
    S['tow-og-orc-boy-musician'] = lambda: orc_pic(LOOKS[3], 'hand', 'musician')
    # the Black Orc and his kits
    S['tow-og-black-orc'], V['tow-og-black-orc'] = rank(lambda l: black_pic(l, 'hand'), BLACKS)
    for kit in ('shield', 'great', 'paired'):
        k = f'tow-og-black-orc-{kit}'
        main, vs = rank(lambda l, kit=kit: black_pic(l, kit), BLACKS)
        EXTRA[k] = ('tow-og-black-orc', main)
        V[k] = vs
    bchamp = dict(hd='plate', sh='black', vest='black', cap_trim=GOLD)
    S['tow-og-black-orc-champion'] = lambda: black_pic(bchamp, 'shield', 'champion')
    S['tow-og-black-orc-standard'] = lambda: black_pic(BLACKS[1], 'shield', 'standard')
    S['tow-og-black-orc-musician'] = lambda: black_pic(BLACKS[2], 'hand', 'musician')


# ---- archer: a warbow pointing forward at the right of the head, a quiver on the back ----
def archer_parts(look):
    parts = [('torso', ORC, O(7, 22, 43, 47))] + vest(look['vest'])
    parts += [('quiver', LEATHER, P((4, 30), (11, 28), (15, 46), (8, 48))), ('quiver.fl', FLAT(RAG[0]), U(R(8, 28, 9, 30), R(11, 29, 12, 31))),
              ('quiver.mark', FLAT(LEATHER[2]), L(7, 33, 11, 44, 1))]
    parts += [('armL', ORC, L(12, 32, 38, 19, 6)), ('armR', ORC, L(40, 32, 38, 27, 6))]
    parts += shoulders(look['sh']) + head(look['hd'], ORC, look.get('hair', HAIR_BLACK))
    parts += [('bow', DARK_WOOD, M(O(36, 0, 53, 36), O(41, -2, 56, 38))),
              ('bow.grip', LEATHER, R(43, 15, 46, 21)),
              ('bowstring.string', FLAT(CLOTH_WHITE[1]), R(39, 3, 39, 32)),
              ('arrow', WOOD, R(38, 3, 38, 27)), ('arrow.tip', STEEL, P((37, 3), (39, 3), (38, -1))),
              hand('handR', 38, 28, ORC, 3), hand('handL', 40, 17, ORC, 3)]
    return parts


ARCH_LOOKS = [dict(hd='mohawk', sh='fur', vest='rag'), dict(hd='bare', sh='bare', vest='hide'), dict(hd='cap', sh='fur', vest='rag'),
              dict(hd='topknot', sh='grey', vest='hide', hair=HAIR_WHITE), dict(hd='mohawk', sh='plate', vest='hide', hair=HAIR_RED),
              dict(hd='bone', sh='fur', vest='rag')]


def archer_pic(look):
    return on_base((25, 25), archer_parts(look), 12)


def club_look():
    return dict(hd='cap', sh='plate', vest='plate', club=True)


# ---- characters ----
def cape_parts():
    return [('cape', RAG, P((6, 30), (44, 30), (49, 49), (25, 47), (1, 49))), ('cape.mark', FLAT(RAG[2]), U(L(15, 36, 12, 47, 1), L(35, 36, 38, 47, 1)))]


def warboss():
    look = dict(hd='horned', sh='plate', vest='plate', cap_trim=GOLD)
    parts = cape_parts() + orc_parts(look, 'great', '', BOSS_ORC)
    parts += [('gold.L', GOLD, R(6, 36, 14, 37)), ('gold.R', GOLD, R(36, 36, 44, 37))]
    return on_base((25, 25), parts, 21)


def bigboss_bsb():
    look = dict(hd='horned', sh='plate', vest='plate', cap_trim=GOLD)
    parts = cape_parts() + orc_parts(look, 'shield', '', BOSS_ORC)
    # swap the choppa for the big banner
    parts = [p for p in parts if not p[0].startswith('chop') and p[0] != 'fistR']
    parts += banner(big=True) + [hand('fistR', 41, 22, BOSS_ORC, 3)]
    return on_base((25, 25), parts, 22)


def weirdboy():
    parts = [('robe', TUNIC, P((7, 28), (43, 28), (47, 48), (25, 49), (3, 48))), ('robe.mark', FLAT(TUNIC[2]), U(L(14, 34, 11, 47, 1), L(36, 34, 39, 47, 1))),
             ('torso', ORC, O(10, 26, 40, 40)), ('shawl', RAG, P((17, 30), (33, 30), (35, 38), (15, 38))),
             ('shawl.mark', FLAT(YELLOW[0]), U(R(21, 33, 21, 33), R(25, 35, 25, 35), R(29, 33, 29, 33)))]
    parts += [('armL', ORC, L(12, 33, 12, 14, 6)), ('armR', ORC, L(38, 33, 37, 17, 6))]
    parts += shoulders('bare')
    parts += head('topknot', ORC, HAIR_WHITE) + [('hair2', HAIR_WHITE, U(P((19, 22), (14, 24), (17, 29)), P((31, 22), (36, 24), (33, 29))))]
    parts += [('glowL', GLOW_GREEN, O(8, 6, 17, 15)), ('glowL.mark', FLAT(T.GLOW_GREEN[0]), U(R(10, 4, 10, 6), R(15, 4, 15, 6), R(6, 10, 7, 10))),
              hand('handL', 12, 15, ORC, 3), hand('handR', 37, 18, ORC, 3),
              ('staff', WOOD, R(37, 8, 38, 42)), ('skull', IVORY, O(33, 1, 42, 9)),
              ('skull.eyes', FLAT(T.GLOW_GREEN[2]), U(R(35, 4, 36, 5), R(39, 4, 40, 5)))]
    return on_base((25, 25), parts, 23)


def orc_bully():
    look = dict(hd='cap', sh='plate', vest='plate', club=True)
    return on_base((25, 25), orc_parts(look, 'shield', '', BOSS_ORC), 24)


# ---- boar riders: the design-4 orc on the old boar ----
def boar_boy(role='', look=None):
    cx = 30
    p = OLD.boar(cx, 0)
    p += [('saddle', LEATHER, O(cx - 14, 52, cx + 14, 84)), ('saddle.mark', FLAT(RAG[1]), R(cx - 13, 80, cx + 13, 81))]
    boss = role == 'champion'
    look = look or (dict(hd='horned', sh='plate', vest='hide', cap_trim=GOLD) if boss else LOOKS[3])
    rider = orc_parts(look, 'shield', role if role in ('standard', 'musician', 'champion') else '', BOSS_ORC if boss else ORC)
    p += moved(rider, 5, 40)
    return on_base((30, 60), p, 41)


def boar_set():
    for role in ('', 'champion', 'standard', 'musician'):
        key = 'tow-og-boar-boy' + ('-' + role if role else '')
        S[key] = (lambda role=role: boar_boy(role))
    V['tow-og-boar-boy'] = [(lambda l=l: boar_boy('', l)) for l in LOOKS[1:]]


# ---- the goblins: the previous drawings, hoods recoloured for the mix ----
ROBE_TONES = list(ROBE)
ROBE_ALT = [[(0x5a, 0x4a, 0x3c), (0x38, 0x2c, 0x22), (0x22, 0x1a, 0x14)], [(0x3e, 0x54, 0x46), (0x26, 0x36, 0x2c), (0x16, 0x22, 0x1a)],
            [(0x44, 0x52, 0x70), (0x2a, 0x32, 0x4a), (0x18, 0x1e, 0x30)], [(0x5a, 0x48, 0x6e), (0x3a, 0x2c, 0x4a), (0x20, 0x18, 0x2e)],
            [(0x64, 0x64, 0x68), (0x40, 0x40, 0x44), (0x26, 0x26, 0x28)]]


def recolour(im, alt):
    out = im.copy()
    px = out.load()
    table = {tuple(a): tuple(b) for a, b in zip(ROBE_TONES, alt)}
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if (r, g, b) in table:
                px[x, y] = table[(r, g, b)] + (a,)
    return out


def goblin_set():
    S['tow-og-night-goblin'] = lambda: OLD.night_goblin('')
    for role in ('champion', 'standard', 'musician'):
        S['tow-og-night-goblin-' + role] = (lambda role=role: OLD.night_goblin(role))
    V['tow-og-night-goblin'] = [(lambda a=a: recolour(OLD.night_goblin(''), a)) for a in ROBE_ALT]
    for k in ('fanatic', 'goblin-crew', 'cave-beast-hopper', 'cave-beast-hopper-champion', 'cave-cave-beast-rider', 'mangler-cave-beasts',
              'wolf-rider', 'wolf-rider-champion', 'wolf-rider-standard', 'wolf-rider-musician', 'wolf-chariot', 'boar-chariot',
              'troll', 'giant', 'wyvern-rider', 'rock-lobber', 'bolt-throwa'):
        S['tow-og-' + k] = OLD.SPRITES['tow-og-' + k]


def build():
    orc_set()
    S['tow-og-orc-archer'], V['tow-og-orc-archer'] = rank(archer_pic, ARCH_LOOKS)
    S['tow-og-warboss'] = warboss
    S['tow-og-bigboss-bsb'] = bigboss_bsb
    S['tow-og-weirdboy'] = weirdboy
    S['tow-og-orc-bully'] = orc_bully
    boar_set()
    goblin_set()


build()
SPRITES, VARIANTS = S, V
REGIMENTS = [(['tow-og-orc-boy-standard', 'tow-og-orc-boy-champion', 'tow-og-orc-boy-musician'], 'tow-og-orc-boy', 6, 3),
             ([], 'tow-og-orc-boy-shield', 6, 2), ([], 'tow-og-orc-boy-paired', 6, 2),
             ([], 'tow-og-orc-boy-savage', 6, 3), ([], 'tow-og-orc-boy-savage-shield', 6, 2),
             (['tow-og-black-orc-standard', 'tow-og-black-orc-champion', 'tow-og-black-orc-musician'], 'tow-og-black-orc', 5, 3),
             ([], 'tow-og-black-orc-shield', 5, 2), ([], 'tow-og-black-orc-great', 5, 2), ([], 'tow-og-black-orc-paired', 5, 2),
             (['tow-og-night-goblin-standard', 'tow-og-night-goblin-champion', 'tow-og-night-goblin-musician'], 'tow-og-night-goblin', 6, 3),
             ([], 'tow-og-orc-archer', 6, 2),
             (['tow-og-boar-boy-standard', 'tow-og-boar-boy-champion', 'tow-og-boar-boy-musician'], 'tow-og-boar-boy', 5, 2),
             (['tow-og-wolf-rider-standard', 'tow-og-wolf-rider-champion', 'tow-og-wolf-rider-musician'], 'tow-og-wolf-rider', 5, 2)]
