# PICTURES REDRAWN ON THE BASE THE GAME FIELDS THEM ON, prefix rdb (part 2: Cathay to Wood Elves, and the milder
# x0.83 - x1.25 lines left in the earlier armies). Each picture here was drawn for one base shape and fielded on another
# (scratch list stretch-now.txt, from stretch-wap.mjs): the board keeps a picture's proportions, so the painted base and the
# figure did not match the footprint. Every one is the SAME art re-laid on the fielded canvas, imported from the module that
# drew it (tow_redraw_bm, brt, de, emp_big, imp, hal, cat, he, hel, hob, ksl, lz_token, ok, ogr, og_big, og, grn, sk_token,
# skv, tk, we):
#   - 60 x 100 -> 50 x 100 (x1.20): the same drawing set a little smaller into the narrower canvas (relay()).
#   - long beasts on a square base: the dragons' and the wyvern's tails CURLED beside the body (curled(): the module's own
#     drawing, its first tail tube and tip swapped for a curl), the foo-dog lion drawn short, the scorpion's tail arched
#     over its back, the treeman kept at its own scale on a bigger overhang (1.8).
#   - machines on a longer base drawn out (the death wheel's band, the cannon's barrel and trail), on a shorter one shortened.
#   - the serpents of the Necropolis Knights and Stalkers drawn longer for 50 x 100.
# Wrong pictures fixed on the way: the Great Moon Bird and the Giant Scorpions faced backwards (head to the rear); Twin Warboss &
# Banner Goblin showed a Boar Boy champion and Cave King a cave cave beast rider (now their own pictures); the Hell Pit Abomination was
# still the old pixel picture (now a token drawing); the Halfling captain was the old pixel sheriff.
#
#   python3 tools/art/tow_redraw_rdb.py svg ; tools/art/token-svg/shot.sh tools/art/token-rdb <h>
#   python3 tools/art/tow_redraw.py write rdb
import math
import os
import sys
from contextlib import contextmanager

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import Art, pal, ell, limb, fist, haft, unit, add, V, perp, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, BONE, IRON
from tow_token_lib import Sheet
from tow_woc_big import Big, embed, fresh
import tow_woc_big as WB
import tow_og_big as OGB
import tow_emp_big as EB
import tow_redraw_bm as BM
import tow_redraw_brt as BRT
import tow_redraw_de as DE
import tow_redraw_imp as IMP
import tow_redraw_mnt as MNT
import tow_redraw_hal as HAL
import tow_redraw_cat as CAT
import tow_redraw_he as HE
import tow_redraw_hel as HEL
import tow_redraw_hob as HOB
import tow_redraw_nor as NOR
import tow_redraw_ksl as KSL
import tow_redraw_lz_token as LZ
import tow_redraw_ok as OK
import tow_redraw_og as OG
import tow_redraw_grn as GRN
import tow_redraw_sk_token as SK
import tow_redraw_skv as SKV
import tow_redraw_tk as TK
import tow_redraw_we as WE

SHEET = Sheet(os.path.join(HERE, 'token-rdb'))


def canvas(base, ov):
    return round(base[0] * ov * 10), round(base[1] * ov * 10)


def add_big(key, fn, base, ov, size=None, vs=()):
    SHEET.add(key, fn, base, ov, size or canvas(base, ov))
    for j, v in enumerate(vs, 1):
        SHEET.add(f'{key}#v{j}', v, base, ov, size or canvas(base, ov))


@contextmanager
def swap(mod, **kw):
    old = {k: getattr(mod, k) for k in kw}
    for k, v in kw.items():
        setattr(mod, k, v)
    try:
        yield
    finally:
        for k, v in old.items():
            setattr(mod, k, v)


def relay(fn, W, H, k, cy=None, ocy=None, kx=None):
    """the module's own drawing (fn() -> Big) set into a W x H canvas at scale k about its middle (kx: a different x scale,
    for a machine narrowed a little)"""
    def draw():
        o = fn()
        a = Big(W, H)
        ox, oy = o.w / 2, (ocy if ocy is not None else o.h / 2)
        if kx is None:
            embed(a, o, W / 2, cy or H / 2, ox, oy, k)
        else:
            a.raw(f'<g transform="translate({W / 2},{cy or H / 2}) scale({kx},{k}) translate({-ox},{-oy})">' + ''.join(o.el) + '</g>')
        return a
    return draw


# ================================================================ curling a tail: the module's drawing, its tail swapped
class TailBig(Big):
    """a Big that swaps the FIRST tube of width w (the tail) for `path`, and the blob after it (the tail tip) for `tip`"""
    def __init__(self, W, H, w, path, tip):
        super().__init__(W, H)
        self._w, self._path, self._tip, self._st = w, path, tip, 0

    def tube(self, pts, w, *a, **k):
        if self._st == 0 and abs(w - self._w) < 0.01:
            self._st = 1
            pts = self._path
        super().tube(pts, w, *a, **k)

    def blob(self, pts, *a, **k):
        if self._st == 1:
            self._st = 2
            if self._tip is None:
                return
            pts = self._tip
        super().blob(pts, *a, **k)


@contextmanager
def curled(mod, w, path, tip):
    """while inside, mod's Big(...) is a TailBig (the module's beast drawn with its tail curled)"""
    old = mod.Big
    mod.Big = lambda W, H: TailBig(W, H, w, path, tip)
    try:
        yield
    finally:
        mod.Big = old


# woc's dragon (650 x 1083 frame): the tail rises from the rump at (325, 430) to the top of the frame; curled tight beside
# the rump instead, inside the wings' reach
DRAGON_CURL = [(325, 430), (352, 362), (330, 300), (268, 286), (230, 326), (250, 372)]
DRAGON_TIP = [(240, 366), (262, 408, 1), (260, 360)]


def square_dragon(fn, k=0.98, size=800, pivot=(325, 655)):
    """a woc-dragon picture (fn draws into woc's 650 x 1083 frame, a rider on it) with the tail curled, set into a square"""
    def draw():
        with curled(WB, 46, DRAGON_CURL, DRAGON_TIP):
            o = fn()
        a = Big(size, size)
        c = size / 2
        a.shadow(c, c + 10, 250 * k * size / 800, 300 * k * size / 800)
        embed(a, o, c, c, pivot[0], pivot[1], k * size / 800, drop_shadow=True)
        return a
    return draw


B50, B100, S50 = (50, 50), (50, 100), (650, 1300)

# ================================================================ 60 x 100 -> 50 x 100: the same drawing, a little smaller
add_big('tow-rdb-bm-cyclops', relay(BM.cyclops, 650, 1300, 0.84), B100, 1.3)
add_big('tow-rdb-bm-devourer', relay(BM.devourer, 650, 1300, 0.84), B100, 1.3)
add_big('tow-rdb-bm-bog-horror', relay(BM.bog horror, 650, 1300, 0.86), B100, 1.3)
add_big('tow-rdb-brt-trebuchet', relay(BRT.trebuchet, 650, 1300, 1.0, kx=0.82), B100, 1.3)
add_big('tow-rdb-de-sea-beast', relay(DE.sea beast, 650, 1300, 0.86), B100, 1.3)
add_big('tow-rdb-de-war-hydra', relay(DE.hydra, 650, 1300, 0.86), B100, 1.3)
add_big('tow-rdb-emp-steam-tank', relay(EB.steam_tank, 650, 1300, 0.97, kx=0.83), B100, 1.3)
add_big('tow-rdb-lz-shellback', relay(LZ.shellback('ark'), 650, 1300, 0.86), B100, 1.3)
add_big('tow-rdb-lz-shellback-solar', relay(LZ.shellback('solar'), 650, 1300, 0.86), B100, 1.3)
add_big('tow-rdb-lz-hornback', relay(LZ.hornback(False), 650, 1300, 0.86), B100, 1.3)
add_big('tow-rdb-og-troll-hag', relay(OGB.troll_hag, 650, 1300, 0.86), B100, 1.3)
add_big('tow-rdb-tk-necrosphinx', relay(TK.sphinx('necro'), 650, 1300, 0.86), B100, 1.3)
add_big('tow-rdb-hel-dragon-mages', relay(HEL.he_dragon('sun', 'dragon-mages'), 650, 1300, 0.98, cy=640), B100, 1.3)


def kf_emperor-griffon():
    """50 x 100: imp's Emperor Griffon (emp's griffon frame in darker gold, the crimson and ermine caparison) at 0.86, the Emperor
    riding"""
    a = Big(650, 1300)
    a.shadow(325, 660, 250, 480)
    o = MNT.griffon_frame(a, IMP.DCLAW, IMP.DFEATH, (IMP.CRIM, IMP.ERMINE), IMP.GILT)
    P = MNT.framed(a, o, 325, 640, 390, 680, 0.86)
    IMP.ride(a, 'emperor', *P(390, 660), 1.0)
    return a


add_big('tow-rdb-imp-emperor-emperor-griffon', kf_emperor-griffon, B100, 1.3)


# ================================================================ DRAGONS AND THE WYVERN on 50 x 50: the tail curled
add_big('tow-rdb-he-moon-dragon', square_dragon(HE.he_dragon('moon')), B50, 1.6)
add_big('tow-rdb-hel-mages-moon-dragon', square_dragon(HEL.he_dragon('moon', 'mages')), B50, 1.6)
add_big('tow-rdb-hel-dragon-lord', square_dragon(HEL.he_dragon('star', 'dragon-lord')), B50, 1.6)
add_big('tow-rdb-we-forest-dragon', square_dragon(WE.forest_dragon()), B50, 1.6)


def drakemaster():
    """he's drakemaster (woc's dragon at 0.84, an elf handler astride) on 50 x 50, the tail curled"""
    a = Big(800, 800)
    a.shadow(400, 410, 220, 270)
    P = pal('#b8402a', '#5e1a10', '#e8785a')
    with curled(WB, 46, DRAGON_CURL, DRAGON_TIP):
        d = WB.dragon(1, P, pal('#e0c070', '#8a6a20', '#fff0b0'), wingp=pal('#d86a3a', '#7a2a10', '#f8a070'))()
    k = 0.84
    embed(a, d, 400, 400, 325, 655, k, drop_shadow=True)
    HE.elf_on(a, HE.Elf(HE.WHITE, HE.PHX, plume=HE.PHX, plate=HE.SILVER), 'spear', True, 'champion', 400, 400 + (505 - 655) * k, 0.9)
    return a


add_big('tow-rdb-he-drakemaster', drakemaster, B50, 1.6)

WYV_CURL = [(325, 520), (352, 446), (322, 386), (258, 378), (226, 420), (246, 466)]
WYV_TIP = [(236, 460), (258, 500, 1), (256, 454)]


def square_wyvern(fn):
    def draw():
        with curled(OGB, 50, WYV_CURL, WYV_TIP):
            o = fn()
        a = Big(800, 800)
        a.shadow(400, 410, 240, 290)
        embed(a, o, 400, 400, 325, 770, 0.92, drop_shadow=True)
        return a
    return draw


add_big('tow-rdb-og-crowned-warboss-wyvern', square_wyvern(OGB.wyvern_rider), B50, 1.6)
add_big('tow-rdb-grn-orc-shamans-wyvern', square_wyvern(GRN.shaman_wyvern), B50, 1.6)


# ================================================================ CATHAY
def lion_short(o, coat, mane, armour=None, eye='#ffd23a'):
    """cat's foo-dog lion (foo_art) drawn short for a square base: haunches closer to the shoulders, the plumed tail curled
    to one side over the rump"""
    cx = 325
    WB.four_legs(o, cx, coat, GOLD, front=500, back=690)
    o.tube([(cx, 500), (cx + 70, 456), (cx + 84, 392), (cx + 30, 372)], 40, mane['b'], mane['d'], mane['l'], smoothc=True)
    o.blob(ell(cx, 610, 100, 150, 16), coat['b'], coat['d'], coat['l'])
    o.blob(ell(cx, 560, 110, 84, 14), coat['b'], coat['d'], coat['l'])
    if armour:
        o.blob([(cx - 80, 520), (cx + 80, 520), (cx + 90, 676), (cx - 90, 676)], armour['b'], armour['d'], armour['l'], sharp=True, ink=4)
        for y in range(538, 676, 22):
            o.line([(cx - 84, y), (cx + 84, y)], 3, armour['d'])
    hy = 830
    for r_ in range(3):   # the curled mane around the head
        for j in range(12):
            t = j * math.pi * 2 / 12
            o.dot(cx + math.cos(t) * (110 + r_ * 12), hy + math.sin(t) * (100 + r_ * 12), 24 - r_ * 4, mane['b'] if r_ % 2 == 0 else mane['d'], ink=2)
    o.blob(ell(cx, hy, 100, 92, 16), coat['b'], coat['d'], coat['l'])
    o.blob(ell(cx, hy + 50, 56, 42, 12), coat['l'], coat['d'], None, ink=3)
    for s in (-1, 1):
        o.dot(cx + s * 38, hy - 20, 12, '#ffffff', ink=3); o.dot(cx + s * 38, hy - 16, 6, eye)
        o.blob([(cx + s * 14, hy + 88), (cx + s * 20, hy + 120, 1), (cx + s * 28, hy + 88)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
    o.blob(ell(cx, hy + 60, 20, 12, 10), '#14100c', '#000', None, ink=2)


def celestial_lion(coat, mane, armour):
    def draw():
        a = Big(650, 650)
        a.shadow(325, 335, 230, 260)
        o = fresh(650, 1083, a)
        lion_short(o, coat, mane, armour)
        embed(a, o, 325, 325, 325, 640, 0.92)
        return a
    return draw


add_big('tow-rdb-cat-celestial-lion', celestial_lion(CAT.GOLDL, CAT.LACQ, CAT.JADE), B50, 1.3,
        vs=[celestial_lion(pal('#f0f0f4', '#a0a4b4', '#ffffff'), CAT.JADEL, GOLD)])


def moon_bird(i=0):
    """the Great Moon Bird on 50 x 50: cat's white crane, wings spread across the square, the neck folded in an S and the
    head FORWARD (cat's crane flew head to the rear), the long legs trailing behind"""
    W_ = [pal('#f4f4f8', '#a8acc0', '#ffffff'), pal('#d8e4f8', '#7890c0', '#ffffff')][i % 2]

    def draw():
        a = Big(650, 650)
        cx = 325
        a.shadow(cx, 330, 280, 250)
        for s in (-1, 1):   # the legs trailing behind, the tail
            a.tube([(cx + s * 18, 230), (cx + s * 24, 96)], 14, GOLD['b'], GOLD['d'], GOLD['l'])
        a.blob([(cx - 40, 250), (cx, 70, 1), (cx + 40, 250)], W_['b'], W_['d'], W_['l'], sharp=True)
        for s in (-1, 1):   # each wing: eight feathers fanning out, the tips swept back
            for j in range(8):
                y0 = 330 - j * 22
                a.blob([(cx + s * 40, y0 + 40), (cx + s * (300 - j * 6), 400 - j * 36, 1), (cx + s * (230 - j * 8), 320 - j * 36), (cx + s * 40, y0 - 10)],
                       W_['b'] if j % 2 else W_['l'], W_['d'], W_['l'], sharp=True, ink=3)
            a.blob([(cx + s * 200, 420), (cx + s * 292, 404, 1), (cx + s * 246, 360)], CAT.BLUE['b'], CAT.BLUE['d'], None, sharp=True, ink=2)   # blue-black tips
        a.blob(ell(cx, 300, 78, 150, 16), W_['b'], W_['d'], W_['l'])
        a.tube([(cx, 420), (cx + 34, 470), (cx - 10, 520), (cx, 560)], 34, W_['b'], W_['d'], W_['l'], smoothc=True)
        a.blob(ell(cx, 572, 32, 36, 12), W_['b'], W_['d'], W_['l'])
        a.blob([(cx - 10, 590), (cx, 632, 1), (cx + 10, 590)], GOLD['b'], GOLD['d'], None, sharp=True, ink=2)   # the beak, forward
        a.dot(cx, 560, 7, CAT.LACQ['b'], ink=2)   # the red crown
        for s in (-1, 1):
            a.dot(cx + s * 15, 578, 5, '#14100c')
        return a
    return draw


add_big('tow-rdb-cat-great-moon-bird', moon_bird(0), B50, 1.3, vs=[moon_bird(1)])

GENERAL = CAT.C(CAT.LACQ, GOLD, 'gold', plate=GOLD, cloak=CAT.LACQ)


def great_spirit_longma():
    """the Celestial General on a Great Spirit Longma, 50 x 75: cat's longma bigger and pale gold-white, the general riding"""
    a = Big(650, 975)
    a.shadow(325, 500, 200, 400)
    CAT.put_longma(a, 325, 470, 0.98, coat=pal('#f0ead8', '#b0a688', '#ffffff'), mane=GOLD)
    CAT.rider_on(a, GENERAL, 'sword', 'champion', cx=325, cy=470, k=0.95, shield=True)
    return a


add_big('tow-rdb-cat-great-spirit-longma', great_spirit_longma, (50, 75), 1.3)


# ================================================================ TREEMEN: a square (halflings) and a wide (Treelord Ancient) base
def tree(a, cx, cy, k, kx=1.0, ancient=False):
    """we's walking tree (tree('man')) with the canopy and arms spread kx wide; the Ancient older: a second ring of canopy,
    a mossy beard, more roots"""
    BARK, LEAF, AUTUMN, MOSS = WE.BARK, WE.LEAF, WE.AUTUMN, WE.MOSS
    cols = [LEAF, AUTUMN, MOSS]
    n = 13 if kx > 1.2 else 9
    rings = ((1.0, 0),) if not ancient else ((1.18, 10), (1.0, 0))
    for rr, off in rings:
        for t in range(n):   # the canopy, behind (up)
            ang = math.radians(190 + t * 160 / (n - 1) + off)
            c = cols[(t + off // 10) % 3]
            a.blob(ell(cx + math.cos(ang) * 170 * k * kx * rr, cy - 40 * k + math.sin(ang) * 170 * k * rr, 70 * k, 60 * k), c['b'], c['d'], c['l'])
    roots = (-1, 1) if not ancient else (-1, 1, -0.4, 0.4)
    for s in roots:   # root feet
        a.tube([(cx + s * 40 * k, cy + 60 * k), (cx + s * 90 * k * kx, cy + 140 * k), (cx + s * 70 * k * kx, cy + 200 * k)], 34 * k, BARK['b'], BARK['d'], BARK['l'], smoothc=True)
    a.blob(ell(cx, cy, 130 * k * (1.1 if ancient else 1), 120 * k, 16), BARK['b'], BARK['d'], BARK['l'])
    for t in range(-2, 3):
        a.line([(cx + t * 30 * k, cy - 100 * k), (cx + t * 34 * k, cy + 100 * k)], 6 * k, BARK['d'])
    for s in (-1, 1):   # branch arms forward, twig claws
        a.tube([(cx + s * 110 * k, cy - 20 * k), (cx + s * 200 * k * kx, cy + 80 * k), (cx + s * 170 * k * kx, cy + 190 * k)], 40 * k, BARK['b'], BARK['d'], BARK['l'], smoothc=True)
        for kk in (-1, 0, 1):
            a.tube([(cx + s * 170 * k * kx, cy + 190 * k), (cx + s * (170 * kx + kk * 30) * k, cy + 250 * k)], 12 * k, BARK['b'], BARK['d'])
    if ancient:   # moss and a hanging beard of moss under the face
        for x, y in ((-70, -40), (60, -70), (-20, 30), (80, 20)):
            a.blob(ell(cx + x * k, cy + y * k, 26 * k, 18 * k), MOSS['b'], MOSS['d'], MOSS['l'], ink=3)
        a.blob([(cx - 50 * k, cy + 110 * k), (cx - 30 * k, cy + 190 * k), (cx, cy + 220 * k, 1), (cx + 30 * k, cy + 190 * k), (cx + 50 * k, cy + 110 * k)], MOSS['b'], MOSS['d'], MOSS['l'])
    a.blob(ell(cx, cy + 80 * k, 60 * k, 50 * k), BARK['l'], BARK['b'], None, ink=4)   # the face in the bark
    for s in (-1, 1):
        a.dot(cx + s * 22 * k, cy + 70 * k, 8 * k, '#a8ff6a', ink=2)


def treeman_square():
    """50 x 50 at overhang 1.8 (900): we's Treeman at its own scale (1.6), only its base square"""
    a = Big(900, 900)
    a.shadow(450, 460, 330, 300)
    tree(a, 450, 470, 1.55)
    return a


def treelord_ancient():
    """75 x 50 at overhang 1.8 (1350 x 900): the Treelord Ancient, the canopy and arms spread wide across the long base"""
    a = Big(1350, 900)
    a.shadow(675, 470, 560, 320)
    tree(a, 675, 450, 1.5, kx=1.65, ancient=True)
    return a


add_big('tow-rdb-we-treeman-square', treeman_square, B50, 1.8)
add_big('tow-rdb-we-treelord-ancient', treelord_ancient, (75, 50), 1.8)


# ================================================================ HOBGOBLINS
def scorpion(i=0):
    """a Giant Scorpion on 50 x 50, FACING FORWARD (hob's walked tail-first): claws forward, eight legs, the segmented tail
    arched up over its back, the sting poised over the carapace"""
    P = [pal('#7a3a24', '#3a1608', '#b87050'), pal('#5a4a2a', '#26200e', '#8a7a52')][i % 2]

    def draw():
        a = Big(650, 650)
        cx = 325
        a.shadow(cx, 330, 260, 250)
        for s in (-1, 1):   # eight jointed legs, splayed out round the body
            for j in range(4):
                y = 250 + j * 56
                a.tube([(cx + s * 60, y), (cx + s * 180, y - 40 + j * 16), (cx + s * 250, y + 30 + j * 10)], 15, P['b'], P['d'], P['l'], smoothc=True)
        for j in range(5):   # the body segments (the abdomen behind)
            a.blob(ell(cx, 200 + j * 50, 70 + j * 8, 40, 14), P['b'], P['d'], P['l'])
        a.blob(ell(cx, 450, 96, 76, 14), P['b'], P['d'], P['l'])   # the head-carapace, forward
        for s in (-1, 1):   # the claws, forward
            a.tube([(cx + s * 60, 480), (cx + s * 150, 540), (cx + s * 130, 590)], 26, P['b'], P['d'], P['l'], smoothc=True)
            a.blob([(cx + s * 100, 566), (cx + s * 190, 600, 1), (cx + s * 120, 632), (cx + s * 60, 606)], P['b'], P['d'], P['l'], sharp=True)
        for s in (-1, 1):
            a.dot(cx + s * 30, 470, 8, '#ffcc30', ink=2)
        # the tail: up from the rump, arching back over the body, the sting held over the carapace
        seg = [(cx, 190), (cx + 24, 110), (cx + 70, 70), (cx + 116, 110), (cx + 120, 200), (cx + 90, 280)]
        for j in range(len(seg) - 1):
            a.tube([seg[j], seg[j + 1]], 40 - j * 3, P['b'], P['d'], P['l'])
        for p in seg[1:-1]:
            a.dot(*p, 14, P['d'], ink=3)
        a.blob([(cx + 76, 276), (cx + 70, 330, 1), (cx + 104, 288)], BONE['l'], BONE['d'], None, sharp=True, ink=3)
        return a
    return draw


add_big('tow-rdb-hob-giant-scorpions', scorpion(0), B50, 1.3, vs=[scorpion(1)])


def khan_great-wolf():
    """the Khan on a Great Wolf, 50 x 75: hob's own great wolf (wolf at 0.98, spiked collar, lamellar pad), the Khan riding"""
    a = Big(650, 975)
    a.shadow(325, 490, 150, 460)
    NOR.put_wolf(a, 325, 490, 0.98, NOR.WOLFG, scars=True)
    for s in (-1, 1):
        for j in range(3):
            a.blob([(325 + s * (40 + j * 14) - 6, 760 + j * 8), (325 + s * (50 + j * 14), 736 + j * 8, 1), (325 + s * (40 + j * 14) + 6, 760 + j * 8)], METAL['l'], METAL['d'], None, sharp=True, ink=2)
    HOB.hpad(a, 1, 245, 405, 470, 640, lam=True)
    HOB.rider_on(a, HOB.KHAN, 'sword', 'champion', cx=325, cy=560, k=1.05, shield=True)
    return a


add_big('tow-rdb-hob-khan-great-wolf', khan_great-wolf, (50, 75), 1.3)


# ================================================================ FROSTLAND: the Boyar on a Great Bear (50 x 50)
def boyar_bear():
    a = Big(800, 800)
    a.shadow(400, 410, 250, 300)
    KSL.put_bear(a, 400, 400, 0.78, KSL.BEAR, pal('#7a1a1e', '#3a080a', '#b04a4e'))
    a.blob([(338, 300), (462, 300), (468, 460), (332, 460)], KSL.KRED['b'], KSL.KRED['d'], KSL.KRED['l'], sharp=True, ink=4)
    a.line([(334, 450), (466, 450)], 11, KSL.FURW['b'])
    KSL.rider_on(a, KSL.BOY, 'sword', 'champion', cx=400, cy=380, k=0.72, shield=True)
    return a


add_big('tow-rdb-ksl-boyar-great-bear', boyar_bear, B50, 1.6)


# ================================================================ OGRE CLANS
def great-tusker_cav(look=0):
    """Great Tusker Cavalry on 50 x 100: ogr's long Great Tusker (og's boar at 1.72, shaggy flanks, long tusks), an ok ogre riding"""
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 250, 540)
        OGB.boar(a, cx, 170, 1.72, pal('#5a4a3a', '#2e241a', '#8a7a68') if look == 0 else pal('#4a3a2e', '#221a12', '#7a6a5a'), armour=IRON)
        for y in range(420, 980, 60):
            for s in (-1, 1):
                a.line([(cx + s * 120, y), (cx + s * 150, y + 34)], 9, '#2e241a')
        for s in (-1, 1):
            a.tube([(cx + s * 40, 1100), (cx + s * 120, 1170), (cx + s * 150, 1110)], 22, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
        f = OK.figure(OK.Ogre(look, plate=IRON, hat='helm', cloth=OK.FUR), 'greataxe', False)()
        embed(a, f, cx, 610, 200, 220, 1.4, drop_shadow=True)
        return a
    return draw


add_big('tow-rdb-ok-great-tusker', great-tusker_cav(0), B100, 1.3, vs=[great-tusker_cav(1)])


def sabre cat():
    """a Sabre Cat on 25 x 50: ok's sabre-toothed lion (he's lion) walking, long as the base"""
    a = Big(400, 800)
    a.shadow(200, 410, 120, 330)
    HE.lion(a, 200, 400, 1.0, pal('#a88a5a', '#5e4a2a', '#d8be8a'), pal('#8a6e44', '#4a361a', '#b89a6a'))
    for s in (-1, 1):
        a.blob([(200 + s * 14, 628), (200 + s * 18, 694, 1), (200 + s * 26, 626)], BONE['l'], BONE['d'], None, ink=3)
    return a


add_big('tow-rdb-ok-sabre-cat', sabre cat, (25, 50), 1.6)


# ================================================================ ORCS & GOBLINS
def giant_square():
    a = Big(650, 650)
    a.shadow(325, 335, 250, 250)
    embed(a, OGB.giant(), 325, 330, 325, 560, 0.85, drop_shadow=True)
    return a


add_big('tow-rdb-og-giant', giant_square, B50, 1.3)


def bonegrinder():
    """the Bonegrinder Giant on 50 x 100: og's giant much bigger, striding (one leg back), both arms forward round a
    tree-trunk club, a belt of skulls and a necklace of bones"""
    a = Big(650, 1300)
    cx = 325
    G, L, F = OGB.GIANT, LEATH, OG.FUR if hasattr(OG, 'FUR') else T.FUR
    a.shadow(cx, 660, 260, 560)
    T.legs(a, (cx - 100, 260), (cx + 96, 700), G, L, hipL=(cx - 76, 560), hipR=(cx + 76, 560), w=110)   # striding: one leg back
    T.torso(a, cx, 640, 230, 180, G)
    a.blob(ell(cx, 730, 160, 110, 14), G['b'], G['d'], G['l'])   # the belly
    a.blob([(cx - 190, 770), (cx + 190, 770), (cx + 166, 860), (cx, 884, 1), (cx - 166, 860)], L['b'], L['d'], L['l'])
    for x in range(-150, 170, 60):   # a belt of skulls
        OG.skull(a, cx + x, 790, 18, BONE) if hasattr(OG, 'skull') else a.blob(ell(cx + x, 790, 18, 16), BONE['b'], BONE['d'], BONE['l'], ink=3)
    for x0, y0 in ((cx - 110, 560), (cx + 70, 520)):
        a.blob([(x0, y0), (x0 + 50, y0), (x0 + 50, y0 + 42), (x0, y0 + 42)], F['b'], F['d'], None, sharp=True, ink=4)
    aw = (130, 106, 84)
    for S_, E, H in (((cx - 200, 600), (cx - 250, 820), (cx - 110, 960)), ((cx + 200, 600), (cx + 250, 800), (cx + 120, 950))):
        T.arm(a, S_, E, H, G, G, G, w=aw)
    fist(a, (cx - 110, 960), 62, G, (0, 1))
    T.club(a, (cx - 110, 960), unit(V((cx - 110, 960), (cx + 160, 1150))), 330, WOOD, nails=True)
    fist(a, (cx + 120, 950), 62, G, (0, 1))
    x, y, r = cx, 620, 112   # the head: bald, a big nose, a necklace of bones under it
    for t in range(9):
        ang = math.radians(20 + t * 17.5)
        a.blob(ell(x + math.cos(ang) * 150, y + 30 + math.sin(ang) * 120, 14, 22, 10, math.degrees(ang)), BONE['b'], BONE['d'], BONE['l'], ink=3)
    a.blob(ell(x, y + r * 0.45, r * 0.78, r * 0.55, 12), G['b'], G['d'], G['l'])
    a.blob(ell(x, y, r * 0.9, r * 0.85, 16), G['b'], G['d'], G['l'])
    a.blob(ell(x, y + r * 0.62, r * 0.18, r * 0.24), G['d'], '#5a3a22', None, ink=4)
    for s in (-1, 1):
        a.dot(x + s * r * 0.32, y + r * 0.4, 9, INK)
        a.blob([(x + s * r * 0.8, y), (x + s * r * 1.05, y - r * 0.1, 1), (x + s * r * 0.85, y + r * 0.3)], G['b'], G['d'], None, ink=4)
    return a


add_big('tow-rdb-og-bonegrinder-giant', bonegrinder, B100, 1.3)


def pump_wagon():
    """og's pump wagon on 50 x 50: the drawing is already as long as a 50 mm base, only re-centred on the square"""
    a = Big(650, 650)
    embed(a, OGB.pump_wagon(), 325, 325, 325, 470, 1.0)
    return a


add_big('tow-rdb-og-pump-wagon', pump_wagon, B50, 1.3)


def idol_wide():
    """the Rogue Idol on 100 x 50: og's stone idol of Brawn seen from above, its arms out to the sides over the long base,
    the jutting jaw forward"""
    a = Big(1300, 650)
    cx, cy = 650, 300
    ST = pal('#9a9a92', '#52524c', '#cccac0')
    a.shadow(cx, cy + 20, 590, 280)
    for s in (-1, 1):
        a.tube([(cx + s * 230, cy - 60), (cx + s * 420, cy - 10), (cx + s * 520, cy + 130)], 140, ST['b'], ST['d'], ST['l'], smoothc=True)
        a.blob(ell(cx + s * 520, cy + 170, 100, 76, 12), ST['l'], ST['b'], None, ink=5)
        for d in (-50, 0, 50):   # stone knuckles
            a.dot(cx + s * 520 + d, cy + 220, 18, ST['d'], ink=3)
    a.blob(ell(cx, cy, 330, 230, 18), ST['b'], ST['d'], ST['l'])
    for i in range(10):
        a.line([(cx - 270 + i * 60, cy - 130), (cx - 250 + i * 60, cy + 90)], 6, ST['d'])
    a.blob([(cx - 250, cy + 90), (cx + 250, cy + 90), (cx + 214, cy + 250), (cx - 214, cy + 250)], ST['b'], ST['d'], ST['l'])
    a.blob(ell(cx, cy + 160, 180, 110, 14), ST['l'], ST['b'], None, ink=5)   # the great jaw
    for s in (-1, 1):
        a.blob([(cx + s * 70, cy + 210), (cx + s * 90, cy + 300, 1), (cx + s * 40, cy + 226)], BONE['b'], BONE['d'], BONE['l'], sharp=True, ink=4)
        a.dot(cx + s * 90, cy + 80, 30, '#ff3b1f', ink=5)
    a.blob([(cx - 160, cy - 170), (cx, cy - 260, 1), (cx + 160, cy - 170), (cx, cy - 120)], ST['b'], ST['d'], ST['l'])   # the crude crown
    return a


add_big('tow-rdb-og-rogue-idol', idol_wide, (100, 50), 1.3)


def mangler():
    """Mangler Cave Beasts on 25 x 25 (400): two great cave beasts chained together bounding side by side, a goblin clinging to each"""
    a = Big(400, 400)
    a.shadow(200, 214, 160, 150)
    OGB.chain(a, [(140, 190), (200, 200), (262, 176)], METAL, 8)
    for (x0, y0), r in (((132, 238), 92), ((272, 168), 88)):
        OGB.cave beast(a, x0, y0, r)
    for (x0, y0), lk in (((132, 186), 0), ((272, 118), 1)):
        OGB.rider(a, OG.Gob(True, lk), 'hand', False, None, x0, y0, 0.5)
    return a


add_big('tow-rdb-og-mangler-cave-beasts', mangler, (25, 25), 1.6, (400, 400))


def cave king():
    """Cave King on 60 x 40 (780 x 520): the Warlord of the Eight Peaks, hooded night goblin with the Prodder (a forked
    staff crackling green), and Hungry Beast, his monstrous cave cave beast, on a chain beside him"""
    a = Big(780, 520)
    a.shadow(390, 270, 340, 210)
    gx, gy, gr = 520, 236, 150
    OGB.cave beast(a, gx, gy, gr)
    OGB.chain(a, [(300, 300), (390, 330), (gx - 70, gy + 80)], METAL, 9)
    B = GRN.G2('hood', hoodp=pal('#2a2a34', '#121218', '#56566a'), robe=pal('#3a2a4a', '#1a1022', '#6a5a7a'), armour=True, nose=1.25)

    def act(a2, B):
        GRN.staff(a2, B, lambda a3, x, y: (a3.tube([(x - 18, y), (x - 22, y + 40)], 8, IRON['b'], IRON['d']), a3.tube([(x + 18, y), (x + 22, y + 40)], 8, IRON['b'], IRON['d']),
                                          a3.tube([(x - 18, y), (x + 18, y)], 8, IRON['b'], IRON['d']), a3.line([(x - 22, y + 44), (x, y + 60), (x + 22, y + 44)], 4, '#7aff3a')))
        GRN.magic_hand(a2, B)
    embed(a, GRN.pic(B, act)(), 250, 250, 200, 220, 1.15, drop_shadow=True)
    return a


add_big('tow-rdb-og-cave-king', cave king, (60, 40), 1.3)


def twin warboss():
    """Warboss and Banner Goblin on 25 x 25: the Warboss of the Bloody Sun Lads (big choppa, medium armour, horned helm) with the night
    goblin shaman Banner Goblin riding on his back, staff raised"""
    def draw():
        a = OG.figure(OG.Orc('scar', 'check', 'horned', skin=OG.OGREEN if hasattr(OG, 'OGREEN') else OGB.OGREEN, plate=IRON, jaw=True), 'great', False, 'champion')()
        G = GRN.G2('shaman', robe=pal('#6a5a3a', '#34281a', '#9a8a64'), hoodp=GRN.PURP, nose=1.1)
        G.nolegs = True

        def act(a2, B):
            GRN.staff(a2, B, GRN.moon_head)
            GRN.magic_hand(a2, B)
        try:
            g = GRN.pic(G, act)()
        finally:
            G.nolegs = False
        embed(a, g, 246, 128, 200, 220, 0.62, drop_shadow=True)
        return a
    return draw


add_big('tow-rdb-og-twin-warboss-and-banner-goblin', twin warboss(), (25, 25), 1.6, (400, 400))


# ================================================================ RATMEN
def death wheel():
    """the Death Wheel on 50 x 100: sk's great wheel seen from above as a long band, drawn out to the base's length"""
    a = Big(650, 1300)
    cx, cy = 325, 650
    WOOD_, IRON_, BRASS_, WARP = SK.WOOD, SK.IRON, SK.BRASS, SK.WARP
    a.shadow(cx, cy, 260, 520)
    a.blob(ell(cx, cy, 250, 540, 18), WOOD_['d'], '#2a1a0a', WOOD_['b'])
    a.blob(ell(cx, cy, 200, 500, 18), IRON_['b'], IRON_['d'], IRON_['l'])
    for y in range(180, 1140, 60):
        a.line([(cx - 190, y), (cx + 190, y)], 8, WOOD_['b'])
    for dy in (-260, 260):   # two rats running inside the wheel
        embed(a, SK.figure(SK.Rat(1 if dy < 0 else 2), 'hand', False)(), cx, cy + dy, 200, 220, 0.8, drop_shadow=True)
    a.blob(ell(cx, cy, 90, 90), BRASS_['b'], BRASS_['d'], BRASS_['l'])
    a.blob(ell(cx, cy, 50, 50), WARP['b'], WARP['d'], WARP['l'])
    for i in range(4):
        t = math.radians(i * 90 + 30)
        a.line([(cx + math.cos(t) * 60, cy + math.sin(t) * 60), (cx + math.cos(t) * 140, cy + math.sin(t) * 130), (cx + math.cos(t + 0.3) * 200, cy + math.sin(t + 0.3) * 200)], 6, WARP['l'])
    return a


add_big('tow-rdb-sk-death-wheel', death wheel, B100, 1.3)


def wl_cannon(kind='warp'):
    """sk's warp-lightning cannon / plague catapult on 50 x 100: the trail, barrel and throwing arm drawn out"""
    def draw():
        a = Big(650, 1300)
        cx = 325
        WOOD_, BRASS_, WARP = SK.WOOD, SK.BRASS, SK.WARP
        a.shadow(cx, 660, 220, 520)
        a.tube([(cx, 170), (cx, 700)], 50, WOOD_['b'], WOOD_['d'], WOOD_['l'])
        EB.wheel_pair(a, cx, 720, 150, 84)
        if kind == 'warp':
            a.blob([(cx - 72, 480), (cx + 72, 480), (cx + 52, 1150), (cx - 52, 1150)], BRASS_['b'], BRASS_['d'], BRASS_['l'])
            for y in (560, 700, 840, 980, 1100):
                a.raw(f'<ellipse cx="{cx}" cy="{y}" rx="80" ry="22" fill="none" stroke="#3a8a10" stroke-width="10"/>')
            a.blob(ell(cx, 1160, 46, 26), WARP['b'], WARP['d'], WARP['l'])
            a.blob(ell(cx, 300, 60, 50), WARP['b'], WARP['d'], WARP['l'])   # the hexstone charge at the breech
        else:
            a.tube([(cx, 340), (cx, 1130)], 34, WOOD_['b'], WOOD_['d'], WOOD_['l'])
            a.blob(ell(cx, 340, 84, 74), WOOD_['d'], '#2a1a0a', WOOD_['b'])
            a.blob(ell(cx, 336, 60, 52), WARP['b'], WARP['d'], WARP['l'])
            for s in (-1, 1):
                a.tube([(cx + s * 200, 520), (cx + s * 200, 1180)], 30, WOOD_['b'], WOOD_['d'], WOOD_['l'])
            a.tube([(cx - 200, 1060), (cx + 200, 1060)], 26, WOOD_['b'], WOOD_['d'], WOOD_['l'])
        return a
    return draw


add_big('tow-rdb-sk-warp-lightning-cannon', wl_cannon('warp'), B100, 1.3)
add_big('tow-rdb-sk-plague', wl_cannon('plague'), B100, 1.3)


def abomination():
    """the Hell Pit Abomination on 60 x 100 (780 x 1300; it was still the old pixel picture): a vast heaving mound of
    pink-grey rat flesh, hexstone-studded iron plates bolted on, a dozen grasping clawed arms round its flanks, three
    rat heads forward and a long naked tail dragging behind"""
    a = Big(780, 1300)
    cx = 390
    FL = pal('#a88a8a', '#5e4646', '#d8bcb8')
    SK_ = SKV.PINK if hasattr(SKV, 'PINK') else SK.PINK
    D = pal('#6a5656', '#342626', '#9a8484')
    a.shadow(cx, 660, 320, 540)
    a.tube([(cx, 300), (cx + 60, 200), (cx - 40, 120), (cx + 30, 50)], 40, SK_['b'], SK_['d'], SK_['l'], smoothc=True)   # the tail
    for s in (-1, 1):   # clawed arms all round the flanks
        for j in range(5):
            y = 420 + j * 120
            sh = (cx + s * 200, y)
            el = (cx + s * 300, y + 30 - j * 4)
            h = (cx + s * 330, y + 110)
            limb(a, sh, el, 50, 40, D)
            limb(a, el, h, 40, 30, D)
            for t in (-1, 0, 1):
                a.blob([(h[0] + t * 12 - 5, h[1]), (h[0] + t * 16, h[1] + 34, 1), (h[0] + t * 12 + 5, h[1])], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    a.blob(ell(cx, 660, 250, 390, 18), FL['b'], FL['d'], FL['l'])   # the mound of flesh
    for x, y, r in ((-120, 460, 50), (110, 560, 60), (-80, 760, 44), (130, 820, 40), (0, 640, 36)):   # sores and bulges
        a.blob(ell(cx + x, y, r, r * 0.8), '#d88a8a', '#8a3a3a', '#f8c0b8', ink=3)
        a.dot(cx + x, y, r * 0.35, '#e8d850', ink=2)
    for x0, y0, w, h in ((-170, 380, 120, 90), (60, 400, 130, 80), (-60, 900, 140, 90)):   # bolted iron plates, hexstone in them
        a.blob([(cx + x0, y0), (cx + x0 + w, y0), (cx + x0 + w, y0 + h), (cx + x0, y0 + h)], IRON['b'], IRON['d'], IRON['l'], sharp=True, ink=4)
        for p in ((x0 + 12, y0 + 12), (x0 + w - 12, y0 + 12), (x0 + 12, y0 + h - 12), (x0 + w - 12, y0 + h - 12)):
            a.dot(cx + p[0], p[1], 5, METAL['l'], ink=2)
        a.blob(ell(cx + x0 + w / 2, y0 + h / 2, 18, 16), SK.WARP['b'], SK.WARP['d'], SK.WARP['l'], ink=3)
    for dx, y, k in ((-120, 1030, 0.8), (120, 1030, 0.8), (0, 1080, 1.0)):   # three rat heads, forward
        hx = cx + dx
        a.blob(ell(hx, y, 62 * k, 56 * k), D['b'], D['d'], D['l'])
        a.blob([(hx - 34 * k, y + 20 * k), (hx + 34 * k, y + 20 * k), (hx + 14 * k, y + 110 * k), (hx, y + 122 * k, 1), (hx - 14 * k, y + 110 * k)], D['b'], D['d'], D['l'])
        for s in (-1, 1):
            a.blob(ell(hx + s * 44 * k, y - 26 * k, 18 * k, 22 * k), SK_['b'], SK_['d'], None, ink=3)
            a.dot(hx + s * 20 * k, y + 30 * k, 6 * k, '#ff3b1f', ink=2)
            a.blob([(hx + s * 6 * k, y + 112 * k), (hx + s * 10 * k, y + 136 * k, 1), (hx + s * 14 * k, y + 110 * k)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
        a.dot(hx, y + 118 * k, 7 * k, SK_['d'], ink=2)
    return a


add_big('tow-rdb-sk-abomination', abomination, (60, 100), 1.3)


# ================================================================ DESERT DEAD
def casket():
    """the Casket of Souls on 50 x 50: tk's gold casket on its car, the two Keepers of the Casket before it, drawn short"""
    a = Big(650, 650)
    cx = 325
    a.shadow(cx, 335, 230, 260)

    def crew():
        a.blob([(cx - 100, 90), (cx + 100, 90), (cx + 100, 290), (cx - 100, 290)], GOLD['b'], GOLD['d'], GOLD['l'], sharp=True)
        a.blob(ell(cx, 190, 50, 50), '#7ae0ff', '#2a7ab0', '#e0f6ff')
    OGB.car(a, cx, 50, 330, crew)
    for x in (cx - 100, cx + 100):
        TK.on_it(a, TK.Skel('nemes', TK.BRONZE, TK.LAPIS), 'halberd', False, None, x, 450, 1.0)
    return a


add_big('tow-rdb-tk-casket', casket, B50, 1.3)


def colossus():
    """the Necrolith Colossus on 50 x 50 at overhang 1.6: tk's stone giant at its own scale (2.6)"""
    a = Big(800, 800)
    a.shadow(400, 420, 300, 300)
    U = TK.Skel('nemes', GOLD, TK.LAPIS)
    U.up = U.fore = U.hand = TK.STONE
    U.aw = (44, 36, 28)
    f = TK.figure(U, 'paired', False)()
    embed(a, f, 400, 380, 200, 220, 2.5, drop_shadow=True)
    return a


add_big('tow-rdb-tk-colossus', colossus, B50, 1.6)


def serpent_knight(stalker=False):
    """Necropolis Knights / Sepulchral Stalkers on 50 x 100 (800 x 1600): tk's great stone serpent, its body drawn out in
    one more bend, the rider (or the snake-torso warrior's head) forward"""
    def draw():
        a = Big(800, 1600)
        cx = 400
        ST, LAP = TK.STONE, TK.LAPIS
        a.shadow(cx, 800, 220, 640)
        a.tube([(cx + 60, 150), (cx - 120, 330), (cx + 120, 580), (cx - 120, 850), (cx + 100, 1080), (cx - 30, 1260), (cx, 1310)], 130, ST['b'], ST['d'], ST['l'], smoothc=True)
        for y in range(250, 1240, 80):
            a.line([(cx - 50, y), (cx + 50, y)], 8, LAP['b'])
        if stalker:
            a.blob(ell(cx, 1340, 100, 90, 14), ST['b'], ST['d'], ST['l'])
            a.blob([(cx - 50, 1360), (cx + 50, 1360), (cx + 30, 1460), (cx, 1490, 1), (cx - 30, 1460)], ST['b'], ST['d'], ST['l'])
            for s in (-1, 1):
                a.dot(cx + s * 30, 1360, 12, '#7ae0ff', ink=3)
        else:
            TK.on_it(a, TK.Skel('nemes', TK.BRONZE, LAP), 'spear', True, None, cx, 1010, 1.5)
            a.blob(ell(cx, 1340, 90, 80, 14), ST['b'], ST['d'], ST['l'])
        return a
    return draw


add_big('tow-rdb-tk-necropolis-knight', serpent_knight(False), B100, 1.6)
add_big('tow-rdb-tk-stalker', serpent_knight(True), B100, 1.6)


# ================================================================ DARK ELVES: the Blood Shrine on 60 x 100
def blood_shrine():
    """de's shrine (the car, the Medusa on it, two cold ones pulling) on the wider 60 x 100 base: the team spread apart and
    a little bigger"""
    a = Big(780, 1300)
    cx = 390
    a.shadow(cx, 650, 280, 520)
    a.tube([(cx, 470), (cx, 1000)], 18, DE.BLACKC['b'], DE.BLACKC['d'], DE.BLACKC['l'])
    a.tube([(cx - 130, 640), (cx + 130, 640)], 14, DE.BLACKC['b'], DE.BLACKC['d'], DE.BLACKC['l'])

    def crew():
        a.blob([(cx - 100, 200), (cx + 100, 200), (cx + 100, 440), (cx - 100, 440)], DE.DPUR['b'], DE.DPUR['d'], DE.DPUR['l'], sharp=True)
        DE.on_it(a, DE.witch(1), 'staff', False, None, cx, 330, 1.05)
    OGB.car(a, cx, 170, 480, crew)
    for x in (cx - 130, cx + 130):
        DE.cold_one(a, x, 500, 0.76)
    return a


add_big('tow-rdb-de-blood-shrine', blood_shrine, (60, 100), 1.3)


# ================================================================ DOGS OF WAR: a Halfling captain on 20 x 25
def hal_captain(weapon, shield):
    def draw():
        a = Big(400, 500)
        embed(a, HAL.small(HAL.figure(HAL.SHERIFF, weapon, shield))(), 200, 262, 200, 236, 1.0)
        return a
    return draw


add_big('tow-rdb-hal-sheriff', hal_captain('sword', True), (20, 25), 1.6, (400, 500))
add_big('tow-rdb-hal-sheriff-spear', hal_captain('spear', True), (20, 25), 1.6, (400, 500))
add_big('tow-rdb-hal-sheriff-great', hal_captain('great', False), (20, 25), 1.6, (400, 500))


import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('rdb', [SHEET], ALIAS))

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'svg':
        SHEET.write_svg()
