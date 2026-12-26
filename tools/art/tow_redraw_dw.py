# THE EARLIER EDITION, DWARFEN MOUNTAIN HOLDS, REDRAWN (2026-10-13) on the figure chosen from the design
# sheets (previews/tow-dwarf-mix.png): a broad square dwarf seen from above, facing up -- soft-cornered
# square shoulder pads on top, thick grey arms from under the pads, a blue tabard, a square helmet, a
# beard tip or two short braids ahead of the helmet, a two-handed weapon held HORIZONTALLY across the front
# (the right hand UNDER the haft) with axe C (forward crescent + back spike).
# Preview only: python3 tools/art/tow_redraw.py sheet dw
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from PIL import Image
import tow_sprites as T
from tow_sprites import (R, O, L, P, PX, U, M, C, FLAT, OUTLINE, draw, base_image, hand, mirrored_x,
                         STEEL, GOLD, BRASS, WOOD, DARK_WOOD, GUNMETAL, SKIN, LEATHER, IVORY, YELLOW,
                         CLOTH_RED, CLOTH_GREY, CLOTH_WHITE, CLOTH_BLACK, DW_BLUE, BEARD_WHITE, BRONZE)

DY = 6
RED = [(0xd0, 0x4a, 0x3a), (0xa0, 0x2c, 0x22), (0x64, 0x16, 0x12)]
ORANGE = [(0xff, 0xa0, 0x30), (0xe0, 0x6a, 0x14), (0xa0, 0x40, 0x0c)]
BEARD = [(0xd8, 0x84, 0x3c), (0xb0, 0x5c, 0x24), (0x72, 0x38, 0x14)]
BEARD_BROWN = [(0x8a, 0x5a, 0x34), (0x62, 0x3e, 0x22), (0x3e, 0x26, 0x14)]
BEARD_BLACK = [(0x5a, 0x4a, 0x42), (0x3a, 0x2e, 0x28), (0x22, 0x1a, 0x16)]
MAIL = [(0xb4, 0xb8, 0xc0), (0x80, 0x86, 0x92), (0x50, 0x56, 0x62)]
PAD = [(0x9a, 0x88, 0x70), (0x6e, 0x5e, 0x4a), (0x44, 0x3a, 0x2e)]
FAT GOBLIN KING = [(0x7c, 0x86, 0x98), (0x4c, 0x54, 0x64), (0x2a, 0x30, 0x3c)]
FAT_GOBLIN_KING_PAD = [(0x5a, 0x62, 0x72), (0x3a, 0x40, 0x4e), (0x22, 0x26, 0x30)]
FAT_GOBLIN_KING_TAB = [(0x34, 0x42, 0x70), (0x22, 0x2c, 0x4c), (0x14, 0x1a, 0x30)]
LEATHER_TAB = [(0xa4, 0x76, 0x46), (0x7c, 0x54, 0x2c), (0x52, 0x36, 0x1a)]
GREEN = [(0x6a, 0x8e, 0x4e), (0x46, 0x66, 0x34), (0x2a, 0x40, 0x20)]
PURPLE = [(0x8a, 0x5a, 0xb0), (0x60, 0x3a, 0x84), (0x3a, 0x20, 0x56)]
GREY_TAB = [(0x8c, 0x90, 0x9a), (0x62, 0x66, 0x72), (0x40, 0x44, 0x4e)]
TAN = [(0xd8, 0x9c, 0x74), (0xb4, 0x78, 0x54), (0x7c, 0x4c, 0x34)]
TATTOO = FLAT((0x3c, 0x5c, 0xa8))


def rr(x0, y0, x1, y1, c):
    """A rectangle with each corner cut by c pixels."""
    if c <= 0:
        return R(x0, y0, x1, y1)
    return P((x0 + c, y0), (x1 - c + 1, y0), (x1 + 1, y0 + c), (x1 + 1, y1 - c + 1), (x1 - c + 1, y1 + 1),
             (x0 + c, y1 + 1), (x0, y1 - c + 1), (x0, y0 + c))


def moved(parts, dx, dy):
    return T.moved(parts, dx, dy)


# ---- helmets, seen from above (unshifted, x 18..31, y 17..30; moved down DY by the figure) ----
def helm(n, m=STEEL, trim=GOLD, crest=RED, lamp=False):
    box = ('helm', m, rr(18, 17, 31, 30, 3))
    if n == 2:
        p = [box, ('helm.ridge', m, R(24, 17, 25, 30)), ('helm.rl', FLAT(m[2]), R(23, 19, 23, 28)), ('helm.rr', FLAT(m[2]), R(26, 19, 26, 28))]
    elif n == 3:
        p = [box, ('helm.brow', trim, R(18, 18, 31, 19)),
             ('helm.riv', FLAT(m[2]), U(R(20, 23, 20, 23), R(29, 23, 29, 23), R(20, 27, 20, 27), R(29, 27, 29, 27)))]
    elif n == 5:
        p = [box, ('helm.rim', FLAT(m[2]), R(19, 17, 30, 19)), ('helm.nose', GUNMETAL, R(24, 17, 25, 22)),
             ('helm.eye', FLAT(OUTLINE), U(R(21, 20, 22, 20), R(27, 20, 28, 20)))]
    elif n == 6:
        p = [box, ('crest', crest, R(23, 16, 26, 31)), ('crest.mark', FLAT(crest[2]), R(25, 17, 25, 30))]
    elif n == 10:
        p = [('cheekL', m, P((19, 23), (19, 31), (17, 33), (17, 27))), ('cheekR', m, P((30, 23), (30, 31), (32, 33), (32, 27))),
             ('helm', m, rr(19, 17, 30, 30, 2))]
    elif n == 11:
        p = [box, ('helm.spike', GUNMETAL, rr(22, 21, 27, 26, 1)), ('helm.tip', m, R(24, 23, 25, 24))]
    elif n == 'champ':   # a gold-crested, gold-browed helm
        p = [box, ('helm.brow', trim, R(18, 18, 31, 19)), ('crest', GOLD, R(23, 16, 26, 31)), ('crest.mark', FLAT(GOLD[2]), R(25, 17, 25, 30))]
    elif n == 'crown':   # the king's: a gold ring round a steel top, a red gem
        p = [('helm', GOLD, rr(18, 17, 31, 30, 3)), ('helm.top', m, rr(20, 19, 29, 28, 2)),
             ('helm.gem', FLAT(RED[0]), R(24, 21, 25, 22)), ('helm.gem2', FLAT(RED[0]), R(24, 25, 25, 26))]
    elif n == 'rune':    # the runesmith's: a rune plate on the top
        p = [box, ('plate', GOLD, rr(21, 20, 28, 27, 1)), ('plate.rune', FLAT(GOLD[2]), U(R(24, 21, 25, 26), R(22, 23, 27, 23)))]
    elif n == 'hood':    # a ranger's hood
        p = [('helm', m, rr(18, 17, 31, 30, 4)), ('helm.seam', FLAT(m[2]), R(24, 19, 25, 30)), ('helm.fold', FLAT(m[2]), R(20, 21, 22, 21)),
             ('helm.fold2', FLAT(m[2]), R(27, 21, 29, 21))]
    else:
        raise ValueError(n)
    if lamp:
        p += [('lamp', BRASS, R(23, 18, 26, 20)), ('lamp.mark', FLAT(YELLOW[0]), R(24, 19, 25, 19))]
    return p


def tip(col, long=False):
    top = 11 if long else 13
    return [('tip', col, P((20, 18), (29, 18), (29, 16), (27, top), (22, top), (20, 16))),
            ('tip.mark', FLAT(col[2]), R(24, top + 1, 24, 17))]


def braids(col):
    def b(name, x):
        return [(name + '.a', col, O(x - 2, 15, x + 1, 18)), (name + '.b', col, O(x - 2, 19, x + 1, 23)),
                (name + '.c', col, O(x - 2, 24, x + 1, 27)), (name + '.ring', GOLD, R(x - 2, 14, x + 1, 15))]
    return b('brL', 19) + b('brR', 30)


# ---- the body ----
def body(cfg):
    p = []
    if cfg.get('cloak'):
        p.append(('cloak', cfg['cloak'], P((8, 30), (42, 30), (47, 48), (25, 49), (3, 48))))
    p += [('body', cfg['tab'], O(9, 20, 41, 44)), ('body.stripe', cfg['stripe'], R(23, 20, 26, 44))]
    if cfg.get('belt'):
        p.append(('belt', cfg['belt'], C(O(9, 20, 41, 44), 9, 38, 41, 41)))
    return p


def pads(cfg):
    m = cfg['pad']
    p = [('padL', m, rr(5, 22, 17, 34, 2)), ('padR', m, rr(33, 22, 45, 34, 2)),
         ('padL.rivet', FLAT(m[2]), U(R(9, 26, 9, 26), R(12, 25, 12, 25))),
         ('padR.rivet', FLAT(m[2]), U(R(40, 26, 40, 26), R(37, 25, 37, 25)))]
    if cfg.get('padtrim'):
        t = cfg['padtrim']
        p += [('padL.trim', t, R(6, 33, 16, 33)), ('padR.trim', t, R(34, 33, 44, 33))]
    return p


# ---- weapons held across the front: (arms, front parts, drawn after the helmet) ----
def across(head, haft=WOOD, haft_end=None):
    arms = [('armL', MAIL, L(13, 30, 15, 14, 6)), ('armR', MAIL, L(38, 30, 34, 16, 6))]
    front = [hand('handR', 33, 16), ('haft', haft, R(4, 12, 40, 13)), ('knob', haft, R(2, 11, 4, 14)), hand('handL', 15, 13)]
    return arms, front + head


def axe_c(m=STEEL, spike=None):
    return [('sock', m, R(38, 10, 41, 15)), ('blade', m, M(O(33, 1, 48, 22), O(31, 8, 50, 28))),
            ('spike', spike or m, P((41, 10), (47, 11), (48, 12), (47, 13), (41, 14))),
            ('blade.mark', FLAT(m[2]), R(41, 3, 41, 6))]


def w_axe(m=STEEL):
    return across(axe_c(m))


def w_hammer(m=GUNMETAL, trim=GOLD, haft=WOOD):
    head = [('hm', m, rr(38, 3, 48, 21, 2)), ('hm.band', trim, R(38, 10, 48, 13)), ('hm.face', FLAT(m[0]), R(46, 5, 46, 19))]
    return across(head, haft)


def w_rune_hammer():
    head = [('hm', GUNMETAL, rr(37, 2, 48, 22, 2)), ('hm.plate', GOLD, rr(39, 6, 46, 18, 1)),
            ('hm.rune', FLAT(GOLD[2]), U(R(42, 7, 43, 17), R(40, 10, 45, 10), R(40, 14, 45, 14)))]
    return across(head)


def w_pick():
    head = [('sock', STEEL, R(38, 10, 41, 15)), ('pick', GUNMETAL, M(O(35, 1, 49, 24), O(33, 3, 45, 22))),
            ('pick.tipU', GUNMETAL, P((36, 4), (38, 1), (38, 6))), ('pick.tipD', GUNMETAL, P((36, 21), (38, 24), (38, 19)))]
    return across(head, haft=DARK_WOOD)


def w_crossbow():
    head = [('bow', DARK_WOOD, M(O(30, 0, 46, 25), O(33, 0, 50, 25))), ('bow.tipU', STEEL, R(40, 0, 45, 1)), ('bow.tipD', STEEL, R(40, 24, 45, 25)),
            ('bowstring.string', FLAT(CLOTH_WHITE[1]), R(45, 3, 45, 22)),
            ('bolt', STEEL, R(30, 11, 40, 12)), ('lock', STEEL, R(24, 10, 30, 14))]
    return across(head, haft=WOOD)


def w_handgun():
    head = [('barrel', GUNMETAL, R(16, 11, 44, 14)), ('barrel.band', BRASS, U(R(26, 11, 27, 14), R(36, 11, 37, 14))),
            ('muzzle', STEEL, R(44, 10, 46, 15)), ('stock', WOOD, P((3, 10), (16, 11), (16, 14), (3, 16)))]
    return across(head)


def w_drakegun():
    head = [('barrel', FAT GOBLIN KING, R(10, 10, 44, 15)), ('barrel.band', BRASS, U(R(18, 10, 20, 15), R(30, 10, 32, 15))),
            ('muzzle', GUNMETAL, R(44, 8, 47, 17)), ('flare', FLAT(ORANGE[0]), U(R(47, 11, 48, 13))),
            ('tank', BRASS, O(1, 8, 12, 19)), ('tank.mark', FLAT(BRASS[2]), R(5, 10, 6, 17))]
    return across(head, haft=FAT GOBLIN KING)


# ---- the figure ----
def figure(cfg, helm_n=2, beard='tip', weapon=None):
    arms, front = (weapon or w_axe)() if cfg.get('weapon') is None else cfg['weapon']()
    if cfg.get('pose'):
        arms, front, behind = cfg['pose'](cfg)
    else:
        behind = []
    head = helm(cfg.get('helm', helm_n), cfg['mat'], cfg.get('trim', GOLD), cfg.get('crest', RED), cfg.get('lamp', False))
    hair = (tip(cfg['beard'], cfg.get('long', False)) if beard == 'tip' else braids(cfg['beard'])) if cfg.get('beard') else []
    extra = cfg.get('headgear') or []
    parts = body(cfg) + behind + arms + pads(cfg) + moved(hair + head + extra, 0, DY) + front
    return parts


def pic(parts, seed=7):
    return T_on_base(parts, seed)


def T_on_base(parts, seed=7):
    return T.on_base((25, 25), parts, seed)


LOOKS = [(2, 'tip'), (3, 'braid'), (5, 'braid'), (6, 'tip'), (10, 'braid'), (11, 'tip')]


def make(cfg, weapon=None):
    def one(look):
        n, b = LOOKS[look]
        return lambda: pic(figure(cfg, n, b, weapon))
    return one


def rank(cfg, weapon=None):
    one = make(cfg, weapon)
    return one(0), [one(i) for i in range(1, 6)]


# ---- unit definitions ----
WARRIOR = dict(tab=DW_BLUE, stripe=CLOTH_GREY, pad=PAD, mat=STEEL, beard=BEARD)
LONGBEARD = dict(tab=DW_BLUE, stripe=CLOTH_WHITE, pad=MAIL, padtrim=GOLD, mat=STEEL, beard=BEARD_WHITE, long=True)
HAMMERER = dict(tab=CLOTH_RED, stripe=GOLD, pad=MAIL, padtrim=GOLD, mat=STEEL, beard=BEARD_BROWN, weapon=w_hammer)
MINER = dict(tab=LEATHER_TAB, stripe=DARK_WOOD, pad=LEATHER, mat=T.IRON, beard=BEARD_BLACK, lamp=True, weapon=w_pick)
QUARRELLER = dict(tab=GREEN, stripe=CLOTH_GREY, pad=PAD, mat=STEEL, beard=BEARD_BROWN, weapon=w_crossbow)
THUNDERER = dict(tab=GREY_TAB, stripe=LEATHER, pad=PAD, mat=STEEL, beard=BEARD, weapon=w_handgun)
RANGER = dict(tab=GREEN, stripe=DARK_WOOD, pad=LEATHER, mat=GREEN, beard=BEARD_BROWN, weapon=w_crossbow, helm='hood')
FIRE GUARD = dict(tab=FAT_GOBLIN_KING_TAB, stripe=CLOTH_GREY, pad=FAT_GOBLIN_KING_PAD, mat=FAT GOBLIN KING, beard=BEARD_BLACK, weapon=w_drakegun)


# Iron Guard: a one-handed axe held upright at the right side, a shield on the left, dark starmetal.
def axe_upright(x=40, m=STEEL, flip=False, tag=''):
    """A one-handed dwarf axe held upright: a haft and a bearded crescent head with a back spike (axe C's family)."""
    parts = [('shaft' + tag, WOOD, R(x, 6, x + 1, 40)),
             ('sock' + tag, m, R(x - 1, 5, x + 2, 9)),
             ('blade' + tag, m, M(O(x - 2, 1, x + 8, 15), O(x - 5, 3, x + 2, 13))),
             ('spike' + tag, m, P((x - 1, 6), (x - 4, 7), (x - 4, 8), (x - 1, 9))),
             ('blade' + tag + '.mark', FLAT(m[2]), R(x + 5, 5, x + 5, 11))]
    if flip:
        parts = [(n + 'M', mat, mirrored_x(sh, 50)) for n, mat, sh in parts]
    return parts


def pose_hand(cfg):
    """One single-handed axe in the right hand, held upright at the side; the left fist at the left side."""
    arms = [('armL', MAIL, L(11, 31, 9, 21, 6)), ('armR', MAIL, L(38, 30, 40, 19, 6))]
    front = axe_upright(40, cfg.get('axe_m', STEEL)) + [hand('handR', 40, 20), hand('handL', 9, 23)]
    return arms, front, []


def pose_breaker(cfg):
    """Single-handed axe right, a shield on the left arm."""
    sm = cfg.get('shield_m', FAT GOBLIN KING)
    arms = [('armL', MAIL, L(11, 31, 9, 20, 6)), ('armR', MAIL, L(38, 30, 40, 19, 6))]
    shield = [('shield', sm, rr(1, 8, 14, 31, 3)), ('shield.rim', FLAT(GOLD[1]), U(R(2, 9, 13, 9), R(2, 30, 13, 30))),
              ('shield.boss', GOLD, O(5, 16, 10, 22)), ('shield.mark', FLAT(sm[2]), R(7, 11, 7, 14)),
              hand('handL', 8, 28)]
    axe = axe_upright(40, cfg.get('axe_m', cfg['mat'])) + [hand('handR', 40, 20)]
    return arms, shield + axe, []


def forward(gun):
    """A gun or crossbow pointing straight forward (up the picture), beside the head on its right, both hands on it."""
    def pose(cfg):
        arms = [('armR', MAIL, L(38, 31, 38, 27, 6)), ('armL', MAIL, L(14, 29, 36, 18, 5))]
        return arms, gun() + [hand('handR', 38, 27), hand('handL', 37, 17)], []
    return pose


def g_crossbow():
    return [('stock', WOOD, R(36, 6, 38, 32)), ('lock', STEEL, R(35, 14, 39, 17)),
            ('bow', DARK_WOOD, C(M(O(25, -8, 49, 13), O(27, -10, 47, 10)), 24, 1, 50, 13)),
            ('bow.tipL', STEEL, R(25, 1, 28, 2)), ('bow.tipR', STEEL, R(46, 1, 49, 2)),
            ('bowstring.string', FLAT(CLOTH_WHITE[1]), R(28, 3, 46, 3)), ('bolt', STEEL, R(36, 1, 37, 8))]


def g_handgun():
    return [('stock', WOOD, P((35, 22), (39, 22), (41, 33), (34, 33))), ('barrel', GUNMETAL, R(36, 3, 38, 24)),
            ('barrel.band', BRASS, U(R(36, 9, 38, 10), R(36, 16, 38, 17))), ('muzzle', STEEL, R(35, 1, 39, 3)),
            ('lock', STEEL, R(35, 21, 39, 23))]


def g_drakegun():
    return [('tank', BRASS, O(34, 24, 43, 36)), ('tank.mark', FLAT(BRASS[2]), R(37, 26, 38, 34)),
            ('barrel', FAT GOBLIN KING, R(35, 4, 39, 26)), ('barrel.band', BRASS, U(R(35, 10, 39, 11), R(35, 18, 39, 19))),
            ('muzzle', GUNMETAL, R(34, 2, 40, 4)), ('flare', FLAT(ORANGE[0]), R(36, 1, 38, 1))]


IRON GUARD = dict(tab=FAT_GOBLIN_KING_TAB, stripe=CLOTH_GREY, pad=FAT_GOBLIN_KING_PAD, padtrim=GOLD, mat=FAT GOBLIN KING, beard=BEARD_BLACK, pose=pose_breaker)
for _c, _g in ((RANGER, g_crossbow), (THUNDERER, g_handgun), (FIRE GUARD, g_drakegun)):
    _c['pose'] = forward(_g)
WARRIOR['pose'] = pose_hand
LONGBEARD['pose'] = pose_hand
WARRIOR_SHIELD = dict(WARRIOR, pose=pose_breaker, shield_m=WOOD)
LONGBEARD_SHIELD = dict(LONGBEARD, pose=pose_breaker, shield_m=MAIL)
WARRIOR_GREAT = dict(WARRIOR, pose=None)
LONGBEARD_GREAT = dict(LONGBEARD, pose=None)

# a banner or a horn, carried upright at the right side
def banner_pose(cloth, rune_col, big=False):
    def pose(cfg):
        arms = [('armR', MAIL, L(38, 30, 40, 19, 6)), ('armL', MAIL, L(14, 30, 37, 24, 5))]
        x0 = 8 if big else 24
        flag = [('pole', WOOD, R(40, 2, 41, 42)), ('pole.top', GOLD, R(39, 0, 42, 2)),
                ('flag', cloth, rr(x0, 3, 39, 18, 1)), ('flag.rim', FLAT(GOLD[1]), U(R(x0 + 1, 4, 38, 4), R(x0 + 1, 17, 38, 17))),
                ('flag.mark', FLAT(rune_col), U(R((x0 + 39) // 2, 6, (x0 + 39) // 2, 15), R((x0 + 39) // 2 - 3, 8, (x0 + 39) // 2 + 3, 8),
                                                R((x0 + 39) // 2 - 2, 12, (x0 + 39) // 2 + 2, 12))),
                hand('handR', 40, 20), hand('handL', 40, 28)]
        return arms, flag, []
    return pose


def horn_pose(cfg):
    arms = [('armR', MAIL, L(40, 30, 44, 17, 6)), ('armL', MAIL, L(11, 31, 9, 24, 5))]
    horn = [('horn', BRASS, C(M(O(26, 1, 48, 27), O(30, 5, 44, 23)), 34, 0, 49, 28)),
            ('horn.bell', BRASS, P((31, 0), (38, 0), (38, 8), (35, 5), (31, 4))),
            ('horn.band', GOLD, R(46, 12, 48, 14)), hand('handR', 45, 14)]
    return arms, horn, []


def champion(cfg):
    c = dict(cfg)
    c.update(helm='champ', padtrim=GOLD, stripe=GOLD)
    return c


def standard(cfg, cloth=RED, rune=GOLD[0]):
    c = dict(cfg)
    c['pose'] = banner_pose(cloth, rune)
    return c


def musician(cfg):
    c = dict(cfg)
    c['pose'] = horn_pose
    return c


def single(cfg, weapon=None):
    return lambda: pic(figure(cfg, 2, 'tip', weapon))


# ---- slayers: bare head, orange crest, bare tattooed arms, two axes held out at the sides ----
def slayer_figure(cfg, look=0, mode='hand'):
    """mode: hand (one axe, right), paired (an axe each side), great (axe C across the front), standard, musician."""
    cols = [ORANGE, RED, YELLOW, ORANGE, RED, YELLOW]
    crest = cols[look]
    beard = 'tip' if look % 2 == 0 else 'braid'
    bcol = cfg.get('beard', ORANGE)
    p = [('body', SKIN, O(9, 20, 41, 44)), ('trous', cfg.get('trous', ORANGE), C(O(9, 20, 41, 44), 9, 38, 41, 44)),
         ('belt', LEATHER, C(O(9, 20, 41, 44), 9, 36, 41, 37))]
    p += [('body.tat', TATTOO, U(R(20, 26, 20, 32), R(29, 26, 29, 32), R(22, 30, 27, 30), R(24, 24, 25, 28)))]
    if mode == 'great':
        p += [('armL', TAN, L(13, 30, 15, 14, 6)), ('armR', TAN, L(38, 30, 34, 16, 6))]
    elif mode == 'hand':
        p += [('armL', TAN, L(10, 28, 9, 21, 6)), ('armR', TAN, L(40, 28, 40, 19, 6))]
    else:
        p += [('armL', TAN, L(10, 28, 7, 19, 6)), ('armR', TAN, L(40, 28, 43, 19, 6))]
    p += [('padL', TAN, rr(5, 22, 17, 34, 3)), ('padR', TAN, rr(33, 22, 45, 34, 3)),
          ('padL.mark', TATTOO, U(R(8, 26, 14, 26), R(10, 25, 10, 30), R(13, 28, 13, 31))),
          ('padR.mark', TATTOO, U(R(36, 26, 42, 26), R(39, 25, 39, 30), R(36, 28, 36, 31)))]
    hair = tip(bcol) if beard == 'tip' else braids(bcol)
    head = [('head', SKIN, rr(18, 17, 31, 30, 5)),
            ('crest', crest, P((22, 30), (22, 24), (23, 21), (24, 19), (25, 21), (26, 19), (27, 21), (27, 24), (27, 30))),
            ('crest.mark', FLAT(crest[2]), R(24, 24, 25, 30)),
            ('head.eye', FLAT(OUTLINE), U(R(20, 20, 21, 20), R(28, 20, 29, 20))), ('head.tat', TATTOO, U(R(19, 22, 21, 22), R(28, 22, 30, 22)))]
    front = []
    if mode == 'hand':
        front = axe_upright(40, STEEL) + [hand('handR', 40, 20), hand('handL', 9, 23)]
    elif mode == 'paired':
                front = axe_upright(43, STEEL, tag='a') + [hand('handR', 43, 20)] + axe_upright(43, STEEL, flip=True, tag='b') + [hand('handL', 6, 20)]
    elif mode == 'great':
        a, f = across(axe_c(STEEL))
        front = f
    elif mode == 'standard':
        rag = P((14, 3), (43, 3), (43, 12), (40, 17), (37, 13), (34, 19), (31, 14), (28, 18), (25, 13), (22, 17), (19, 12), (16, 15), (14, 11))
        front = [('pole', WOOD, R(43, 2, 44, 44)), ('pole.top', GOLD, R(42, 0, 45, 2)),
                 ('flag', ORANGE, rag), ('flag.rim', FLAT(RED[1]), R(15, 4, 42, 4)),
                 ('skull', CLOTH_WHITE, O(26, 5, 33, 11)), ('skull.jaw', CLOTH_WHITE, R(28, 11, 31, 13)),
                 ('skull.mark', FLAT(OUTLINE), U(R(27, 7, 28, 8), R(31, 7, 32, 8), R(29, 10, 30, 10))),
                 hand('handR', 43, 22), hand('handL', 8, 21, TAN)]
    elif mode == 'musician':
        front = [('horn', BRASS, C(M(O(28, 1, 49, 27), O(32, 5, 45, 23)), 36, 0, 49, 28)),
                 ('horn.bell', BRASS, P((33, 0), (40, 0), (40, 8), (37, 5), (33, 4))), hand('handR', 46, 14)]
    return p + moved(hair + head, 0, DY) + front


def slayer_rank(cfg=None, mode='hand'):
    cfg = cfg or {}
    one = lambda i: (lambda: pic(slayer_figure(cfg, i, mode)))
    return one(0), [one(i) for i in range(1, 6)]


# ---- characters ----
KING = dict(tab=RED, stripe=GOLD, pad=GOLD, padtrim=GOLD[2:] and BRASS, mat=STEEL, beard=BEARD_WHITE, long=True, helm='crown', cloak=CLOTH_RED,
            weapon=lambda: across(axe_c(GOLD, GOLD)))
THANE = dict(tab=DW_BLUE, stripe=GOLD, pad=MAIL, padtrim=GOLD, mat=STEEL, beard=BEARD, helm='champ', cloak=DW_BLUE,
             weapon=lambda: across(axe_c(STEEL, GOLD)))
RUNESMITH = dict(tab=PURPLE, stripe=GOLD, pad=MAIL, padtrim=GOLD, mat=STEEL, beard=BEARD_WHITE, helm='rune', weapon=w_rune_hammer)
ENGINEER = dict(tab=LEATHER_TAB, stripe=BRASS, pad=LEATHER, padtrim=BRASS, mat=LEATHER, beard=BEARD, weapon=w_handgun,
                headgear=[('strap', LEATHER, R(18, 22, 31, 23)), ('gogL', BRASS, O(20, 20, 23, 23)), ('gogR', BRASS, O(26, 20, 29, 23)),
                          ('gogL.mark', FLAT(DW_BLUE[0]), R(21, 21, 22, 21)), ('gogR.mark', FLAT(DW_BLUE[0]), R(27, 21, 28, 21))])


def crew_pose(cfg):
    arms = [('armR', MAIL, L(38, 30, 40, 19, 6)), ('armL', MAIL, L(11, 31, 9, 20, 6))]
    rammer = [('pole', WOOD, R(40, 6, 41, 42)), ('brush', LEATHER, rr(37, 1, 44, 8, 2)), ('brush.mark', FLAT(LEATHER[2]), U(R(39, 3, 39, 6), R(42, 3, 42, 6))),
              hand('handR', 40, 22), hand('handL', 9, 24)]
    return arms, rammer, []


CREW = dict(tab=GREY_TAB, stripe=LEATHER, pad=LEATHER, mat=STEEL, beard=BEARD_BROWN, helm=3, pose=crew_pose)
CREW_CFG = CREW


# ---- machines and the king's shield ----
def machine_flame_cannon():
    p = [('wheelL', DARK_WOOD, rr(1, 28, 8, 56, 2)), ('wheelR', DARK_WOOD, rr(41, 28, 48, 56, 2)),
         ('axle', WOOD, R(8, 40, 41, 45)),
         ('carriage', WOOD, rr(13, 30, 36, 66, 3)), ('trail', DARK_WOOD, R(22, 64, 27, 74)),
         ('barrel', GUNMETAL, rr(17, 6, 32, 50, 3)), ('barrel.band', BRASS, U(R(17, 20, 32, 22), R(17, 36, 32, 38))),
         ('bore', FLAT((0x20, 0x20, 0x24)), O(21, 6, 28, 12)),
         ('tank', BRASS, O(15, 46, 34, 64)), ('tank.band', BRASS, R(15, 54, 34, 55)),
         ('flame', ORANGE, P((25, 0), (28, 4), (26, 8), (24, 8), (22, 4))), ('flame.core', YELLOW, R(24, 3, 26, 7))]
    return draw((50, 75), p)


def machine_hewer():
    p = [('wheelL', DARK_WOOD, rr(1, 34, 9, 62, 2)), ('wheelR', DARK_WOOD, rr(40, 34, 48, 62, 2)),
         ('axle', WOOD, R(9, 46, 40, 50)),
         ('body', WOOD, rr(11, 26, 38, 68, 3)), ('plate', GUNMETAL, rr(14, 28, 35, 44, 2)),
         ('plate.rivet', FLAT(GUNMETAL[0]), U(R(17, 31, 17, 31), R(32, 31, 32, 31), R(24, 38, 25, 38))),
         ('blade', GUNMETAL, P((11, 28), (14, 20), (20, 16), (25, 6), (30, 16), (35, 20), (38, 28), (25, 24))),
         ('blade.edge', STEEL, P((14, 23), (20, 18), (25, 9), (30, 18), (35, 23), (25, 21))),
         ('tail', DARK_WOOD, R(22, 66, 27, 74)), ('seat', LEATHER, rr(18, 52, 31, 62, 2))]
    return draw((50, 75), p)


def machine_anvil():
    p = [('slab', GREY_STONE, rr(1, 1, 98, 98, 3)), ('slab.line', FLAT(GREY_STONE[2]), U(R(50, 2, 50, 97), R(2, 50, 97, 50))),
         ('foot', GUNMETAL, rr(34, 30, 65, 72, 3)),
         ('anvil', GUNMETAL, P((24, 22), (76, 22), (76, 34), (62, 40), (62, 54), (72, 66), (28, 66), (38, 54), (38, 40), (24, 34))),
         ('anvil.face', STEEL, R(26, 24, 74, 28)), ('horn', GUNMETAL, P((24, 24), (12, 30), (24, 33))),
         ('rune', GOLD, U(R(48, 30, 52, 62), R(40, 38, 60, 41), R(42, 48, 58, 51)))]
    return draw((100, 100), p)


GREY_STONE = [(0xa8, 0xa4, 0x98), (0x7e, 0x7a, 0x70), (0x52, 0x50, 0x48)]


def machine_gyro(bomber=False):
    p = []
    for sx in (0, 1):    # rotor blades, an X
        pass
    blade = lambda x0, y0, x1, y1: ('rotor.' + str(x0) + str(y0), GUNMETAL, L(x0, y0, x1, y1, 3))
    p += [blade(12, 12, 88, 66), blade(88, 12, 12, 66)]
    p += [('tail', BRASS, rr(44, 66, 55, 94, 2)), ('fin', GUNMETAL, rr(36, 88, 63, 94, 1)),
          ('hull', BRASS, O(30, 22, 69, 80)), ('hull.stripe', FLAT(BRASS[2]), R(49, 22, 50, 80)),
          ('gun', GUNMETAL, rr(45, 2, 54, 30, 1)), ('gun.muzzle', STEEL, R(44, 2, 55, 5)),
          ('cockpit', DW_BLUE, O(37, 30, 62, 54)),
          ('pilot', STEEL, rr(43, 36, 56, 49, 3)), ('pilot.brow', GOLD, R(43, 37, 56, 38)),
          ('engine', GUNMETAL, O(38, 56, 61, 76)), ('engine.hub', GOLD, O(46, 62, 53, 70))]
    if bomber:
        p += [('rackL', GUNMETAL, rr(10, 30, 28, 58, 2)), ('rackR', GUNMETAL, rr(71, 30, 89, 58, 2)),
              ('bombL', CLOTH_BLACK, O(13, 33, 25, 55)), ('bombR', CLOTH_BLACK, O(74, 33, 86, 55)),
              ('bombL.fuse', FLAT(ORANGE[0]), R(18, 34, 19, 36)), ('bombR.fuse', FLAT(ORANGE[0]), R(80, 34, 81, 36))]
    parts = p
    im = base_image(100, 100, 11)
    im.alpha_composite(draw((100, 100), parts))
    return im


def shieldbearers():
    im = base_image(100, 100, 13)
    p = [('shield', GOLD, rr(17, 17, 82, 82, 5)), ('shield.rim', BRASS, rr(21, 21, 78, 78, 3)),
         ('shield.in', GOLD, rr(24, 24, 75, 75, 3)), ('shield.mark', FLAT(GOLD[2]), U(R(49, 28, 50, 71), R(30, 49, 69, 50)))]
    # four bearers at the corners: pads, a helm, hands on the shield rim
    for (cx, cy) in ((16, 16), (84, 16), (16, 84), (84, 84)):
        p += [(f'pd{cx}{cy}', PAD, rr(cx - 12, cy - 8, cx + 12, cy + 8, 3)), (f'hm{cx}{cy}', STEEL, rr(cx - 6, cy - 6, cx + 6, cy + 6, 2)),
              (f'hm{cx}{cy}.band', GOLD, R(cx - 6, cy - 5, cx + 6, cy - 4))]
    im.alpha_composite(draw((100, 100), p))
    im.alpha_composite(draw((50, 50), figure(KING, 'crown', 'tip')), (25, 25))
    return im


def king_pic():
    return pic(figure(KING, 'crown', 'tip'))


# ---- all the keys ----
def build():
    S, V = {}, {}
    units = [('warrior', WARRIOR), ('longbeard', LONGBEARD), ('hammerer', HAMMERER), ('iron-guard', IRON GUARD),
             ('fire-guard', FIRE GUARD), ('miner', MINER), ('quarreller', QUARRELLER), ('thunderer', THUNDERER), ('ranger', RANGER)]
    for name, cfg in units:
        k = 'tow-dw-' + name
        S[k], V[k] = rank(cfg)
        S[k + '-champion'] = single(champion(cfg))
        if name in ('quarreller', 'thunderer', 'ranger'):
            continue
        S[k + '-standard'] = single(standard(cfg, RED if name not in ('iron-guard', 'fire-guard') else FAT_GOBLIN_KING_TAB))
        S[k + '-musician'] = single(musician(cfg))
    k = 'tow-dw-slayer'
    S[k], V[k] = slayer_rank()
    S[k + '-champion'] = slayer_champion
    S[k + '-standard'] = lambda: pic(slayer_figure({}, 0, 'standard'))
    S[k + '-musician'] = lambda: pic(slayer_figure({}, 0, 'musician'))
    S['tow-dw-king'] = king_pic
    for name, cfgs in (('warrior', (WARRIOR_SHIELD, WARRIOR_GREAT)), ('longbeard', (LONGBEARD_SHIELD, LONGBEARD_GREAT))):
        for kit, c in zip(('shield', 'great'), cfgs):
            main, vs = rank(c)
            EXTRA[f'tow-dw-{name}-{kit}'] = ('tow-dw-' + name, main)
            V[f'tow-dw-{name}-{kit}'] = vs
    for kit in ('paired', 'great'):
        main, vs = slayer_rank(None, kit)
        EXTRA[f'tow-dw-slayer-{kit}'] = ('tow-dw-slayer', main)
        V[f'tow-dw-slayer-{kit}'] = vs
    S['tow-dw-thane'] = single(THANE)
    c = dict(THANE)
    c['pose'] = banner_pose(RED, GOLD[0], big=True)
    S['tow-dw-thane-bsb'] = single(c)
    S['tow-dw-runesmith'] = single(RUNESMITH)
    ENGINEER['pose'] = forward(g_handgun)
    S['tow-dw-engineer'] = single(ENGINEER)
    S['tow-dw-slayer-hero'] = lambda: slayer_hero()
    S['tow-dw-crew'] = single(CREW)
    S['tow-dw-rotor-craft'] = lambda: machine_gyro(False)
    S['tow-dw-rotor-bomber'] = lambda: machine_gyro(True)
    S['tow-dw-shieldbearers'] = shieldbearers
    S['tow-dw-anvil'] = machine_anvil
    S['tow-dw-flame-cannon'] = machine_flame_cannon
    S['tow-dw-goblin-hewer'] = machine_hewer
    return S, V


def slayer_champion():
    return pic(slayer_figure(dict(beard=ORANGE, trous=RED), 1, 'hand') + [('gold.L', GOLD, R(7, 28, 15, 29)), ('gold.R', GOLD, R(35, 28, 43, 29))])


def slayer_hero():
    return pic(slayer_figure(dict(beard=ORANGE, trous=RED), 0, 'paired') + [('gold.L', GOLD, R(7, 28, 15, 29)), ('gold.R', GOLD, R(35, 28, 43, 29)),
                                                                              ('gold.neck', GOLD, R(20, 26, 29, 26))])


EXTRA = {}
SPRITES, VARIANTS = build()
REGIMENTS = [([], 'tow-dw-warrior', 5, 2), ([], 'tow-dw-warrior-shield', 5, 2), ([], 'tow-dw-warrior-great', 5, 2),
             ([], 'tow-dw-slayer-paired', 5, 2), ([], 'tow-dw-slayer-great', 5, 2),
             (['tow-dw-warrior-standard', 'tow-dw-warrior-champion', 'tow-dw-warrior-musician'], 'tow-dw-warrior', 5, 3),
             (['tow-dw-longbeard-standard', 'tow-dw-longbeard-champion', 'tow-dw-longbeard-musician'], 'tow-dw-longbeard', 5, 3),
             (['tow-dw-hammerer-standard', 'tow-dw-hammerer-champion', 'tow-dw-hammerer-musician'], 'tow-dw-hammerer', 5, 2),
             (['tow-dw-iron-guard-standard', 'tow-dw-iron-guard-champion', 'tow-dw-iron-guard-musician'], 'tow-dw-iron-guard', 5, 2),
             (['tow-dw-fire-guard-champion'], 'tow-dw-fire-guard', 5, 2),
             (['tow-dw-miner-champion'], 'tow-dw-miner', 5, 2),
             (['tow-dw-slayer-standard', 'tow-dw-slayer-champion', 'tow-dw-slayer-musician'], 'tow-dw-slayer', 5, 2),
             (['tow-dw-thunderer-champion'], 'tow-dw-thunderer', 5, 2),
             (['tow-dw-quarreller-champion'], 'tow-dw-quarreller', 5, 2),
             (['tow-dw-ranger-champion'], 'tow-dw-ranger', 5, 2)]
