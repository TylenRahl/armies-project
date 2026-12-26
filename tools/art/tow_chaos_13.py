"""13 Chaos Warrior concepts (4 top-down, 5 high 3/4, 4 front-on) painted per pixel with chaos_paint, at 60x60 on the
60x60 base, plus a resolution test (60 vs 120). Writes
previews/tow-chaos-13.png and a copy beside this file."""
import os, shutil
from PIL import Image, ImageDraw, ImageFont
import tow_sprites as T
from tow_sprites import R, O, L, P, U, M, C, PX
from chaos_paint import part, render, mirror, scale_shape

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, '..', 'public')
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
BIG = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20)

# ---- 5-tone ramps: outline-dark, shadow, base, light, rim ----
BLACK = [(0x0c, 0x0a, 0x1a), (0x1c, 0x1c, 0x34), (0x34, 0x38, 0x58), (0x58, 0x66, 0x8c), (0x9a, 0xb0, 0xd0)]
BRASS = [(0x3a, 0x1c, 0x0c), (0x84, 0x4c, 0x14), (0xcc, 0x90, 0x2c), (0xf4, 0xcc, 0x58), (0xff, 0xf0, 0xa0)]
BONE = [(0x3a, 0x2a, 0x1e), (0x84, 0x70, 0x56), (0xc8, 0xb8, 0x92), (0xee, 0xe2, 0xc0), (0xff, 0xfa, 0xe0)]
STEEL = [(0x14, 0x14, 0x28), (0x4a, 0x52, 0x70), (0x94, 0xa0, 0xbc), (0xd0, 0xdc, 0xee), (0xff, 0xff, 0xff)]
RED = [(0x1c, 0x04, 0x0c), (0x58, 0x0a, 0x1c), (0xa0, 0x1c, 0x26), (0xd8, 0x48, 0x3c), (0xff, 0x90, 0x70)]
CLOTH = [(0x20, 0x04, 0x0c), (0x58, 0x0c, 0x18), (0x8c, 0x18, 0x22), (0xb8, 0x30, 0x34), (0xe0, 0x64, 0x58)]
FUR = [(0x1c, 0x16, 0x18), (0x3a, 0x30, 0x34), (0x62, 0x54, 0x58), (0x8c, 0x7c, 0x78), (0xb8, 0xa8, 0xa0)]
WOOD = [(0x20, 0x10, 0x10), (0x4a, 0x2a, 0x20), (0x7a, 0x4a, 0x2c), (0xa8, 0x72, 0x40), (0xd0, 0x9c, 0x60)]
LEATHER = [(0x16, 0x0c, 0x10), (0x34, 0x22, 0x28), (0x54, 0x3a, 0x38), (0x7a, 0x5a, 0x4c), (0xa0, 0x80, 0x68)]
OLIVE = [(0x10, 0x16, 0x0c), (0x28, 0x34, 0x18), (0x4a, 0x5c, 0x28), (0x7c, 0x8c, 0x44), (0xb8, 0xc0, 0x74)]
RUST = [(0x24, 0x0c, 0x0c), (0x5c, 0x28, 0x14), (0x98, 0x4c, 0x20), (0xc8, 0x7c, 0x38), (0xf0, 0xb0, 0x68)]
VERD = [(0x0c, 0x24, 0x20), (0x1c, 0x5c, 0x4c), (0x3c, 0x9c, 0x7c), (0x78, 0xd0, 0xa8), (0xc0, 0xff, 0xe0)]
BLUE = [(0x06, 0x0c, 0x30), (0x12, 0x24, 0x6c), (0x24, 0x4a, 0xb4), (0x52, 0x88, 0xe8), (0xa8, 0xd0, 0xff)]
PINK = [(0x30, 0x08, 0x2c), (0x80, 0x1c, 0x74), (0xd0, 0x40, 0xb0), (0xf8, 0x84, 0xd4), (0xff, 0xc8, 0xee)]
PURPLE = [(0x14, 0x06, 0x2c), (0x36, 0x14, 0x6a), (0x66, 0x2c, 0xa0), (0x9c, 0x5c, 0xd4), (0xd4, 0xa4, 0xf4)]
HAIR = [(0x4a, 0x40, 0x5a), (0x9c, 0x94, 0xb4), (0xdc, 0xd8, 0xee), (0xf6, 0xf2, 0xff), (0xff, 0xff, 0xff)]
EYE = [(0x60, 0x08, 0x08), (0xd0, 0x20, 0x18), (0xff, 0x48, 0x30), (0xff, 0x90, 0x60), (0xff, 0xd0, 0x90)]
SKULL = BONE
FLY = [(0x08, 0x08, 0x0c), (0x18, 0x18, 0x22), (0x2c, 0x2c, 0x3c), (0x58, 0x58, 0x6c), (0x90, 0x90, 0xa8)]
GOLDG = BRASS


def p(name, ramp, shape, **kw):
    return part(name, ramp, shape, **kw)


def mir(shape, w=60):
    return mirror(shape, w)


def both(name, ramp, shape, **kw):
    return [p(name + 'L', ramp, shape, **kw), p(name + 'R', ramp, mir(shape), **kw)]


def star8(cx, cy, r, ramp):
    rays = U(*[L(cx, cy, int(round(cx + r * dx)), int(round(cy + r * dy)), 1) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (.72, .72), (-.72, .72), (.72, -.72), (-.72, -.72))])
    tips = U(*[PX((int(round(cx + r * dx)), int(round(cy + r * dy))) ) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (.72, .72), (-.72, .72), (.72, -.72), (-.72, -.72))])
    return [p('star.mark', ramp, rays, mode='paint'), p('star.tips.mark', ramp, O(cx - 1, cy - 1, cx + 1, cy + 1), mode='paint')]


def finish(parts, seed, size=60, scale=1.0):
    bg = T.base_image(size, size, seed)
    return render(parts, (size, size), scale, bg)


DARKV = [(0x02, 0x02, 0x08), (0x06, 0x04, 0x10), (0x0a, 0x08, 0x18), (0x14, 0x12, 0x28), (0x24, 0x22, 0x40)]
BOOT = [(0x06, 0x04, 0x0c), (0x12, 0x10, 0x20), (0x22, 0x20, 0x38), (0x3a, 0x3a, 0x58), (0x68, 0x70, 0x94)]


def horns(kind, ramp, y=12, x0=22):
    """Horn pairs for a head whose temples are at (x0, y) and (60-x0, y)."""
    if kind == 'bull':
        s = P((x0, y), (x0 - 6, y + 1), (x0 - 11, y - 3), (x0 - 13, y - 9), (x0 - 9, y - 6), (x0 - 4, y - 4), (x0, y - 4))
    elif kind == 'ram':
        s = U(M(O(x0 - 15, y - 8, x0 - 1, y + 6), O(x0 - 12, y - 5, x0 - 4, y + 3)), P((x0, y - 1), (x0 - 4, y - 2), (x0 - 4, y + 3), (x0, y + 4)))
    elif kind == 'forward':
        s = P((x0, y), (x0 - 5, y - 4), (x0 - 7, y - 11), (x0 - 8, y - 13), (x0 - 3, y - 9), (x0 + 1, y - 6))
    elif kind == 'back':
        s = P((x0, y), (x0 - 7, y), (x0 - 13, y + 5), (x0 - 12, y + 10), (x0 - 8, y + 6), (x0 - 2, y + 4))
    elif kind == 'curl':
        s = U(P((x0, y), (x0 - 6, y + 2), (x0 - 11, y - 1), (x0 - 12, y - 8), (x0 - 8, y - 12), (x0 - 5, y - 10), (x0 - 8, y - 7), (x0 - 7, y - 3), (x0 - 3, y - 3), (x0, y - 3))
              )
    else:
        return []
    return [p('hornL', ramp, s, mode='bevel', W=1, rim=True), p('hornR', ramp, mir(s), mode='bevel', W=1, rim=True)]


def pauldron(side, ramp, trim, cx, cy, rx, ry, spike=True, spikes=1):
    x0, y0, x1, y1 = cx - rx, cy - ry, cx + rx, cy + ry
    sh = O(x0, y0, x1, y1)
    out = [p(f'pad{side}.low', ramp, O(x0 + 1, y0 + ry // 2 + 3, x1 - 1, y1 + 3), mode='dome', bias=-0.1),
           p(f'pad{side}', ramp, sh, mode='dome', rim=True),
           p(f'pad{side}.rim', trim, C(M(sh, O(x0 + 2, y0 + 2, x1 - 2, y1 - 2)), x0 - 1, cy - 1, x1 + 1, y1 + 1), mode='bevel', W=1, rim=True, contact=False)]
    if spike:
        out.append(p(f'pad{side}.spk', trim, P((cx - 3, y0 + 1), (cx, y0 - 8), (cx + 3, y0 + 1)), mode='bevel', W=1, rim=True))
    return out


def threeq(plate, trim, horn, hornc, weapon, shield, cloak=None, visor='T', crest='comb', chest=None, fur=False):
    P_ = []
    if cloak:
        P_.append(p('cloak', cloak, P((14, 26), (46, 26), (52, 56), (40, 52), (36, 58), (30, 53), (24, 58), (20, 52), (8, 56)), mode='dome', bias=0.0))
    # legs, boots
    P_ += [p('legL', plate, R(21, 40, 28, 53), mode='bevel', W=2), p('legR', plate, R(32, 40, 39, 53), mode='bevel', W=2),
           p('kneeL', trim, R(21, 46, 28, 48), mode='bevel', W=1, rim=True), p('kneeR', trim, R(32, 46, 39, 48), mode='bevel', W=1, rim=True),
           p('bootL', BOOT, rr(19, 51, 29, 58, 2), mode='dome'), p('bootR', BOOT, rr(31, 51, 41, 58, 2), mode='dome')]
    # fauld, torso
    P_ += [p('fauld', plate, P((17, 37), (43, 37), (46, 47), (14, 47)), mode='bevel', W=2),
           p('fauld.band', trim, R(17, 42, 43, 43), mode='bevel', W=1, rim=True),
           p('torso', plate, P((13, 21), (47, 21), (42, 40), (18, 40)), mode='dome', rim=True, bias=0.1),
           p('belt', trim, R(18, 38, 42, 40), mode='bevel', W=1, rim=True),
           p('buckle', trim, R(27, 36, 33, 41), mode='bevel', W=1, rim=True)]
    if chest == 'star':
        P_ += star8(30, 29, 6, trim)
    elif chest == 'skull':
        P_ += [p('skull', SKULL, O(25, 24, 35, 33), mode='dome', rim=True), p('skull.eyes.mark', DARKV, U(R(27, 27, 28, 29), R(32, 27, 33, 29)), mode='paint'),
               p('skull.jaw', SKULL, R(27, 33, 33, 35), mode='bevel', W=1)]
    if fur:
        P_.append(p('mantle', FUR, P((10, 20), (50, 20), (54, 30), (47, 27), (44, 34), (38, 28), (30, 32), (22, 28), (16, 34), (13, 27), (6, 30)), mode='dome', rim=True))
    # arms under the pads
    P_ += [p('armL', plate, L(14, 27, 9, 40, 7), mode='dome'), p('armR', plate, L(46, 27, 51, 39, 7), mode='dome')]
    # shield (left), weapon (right)
    P_ += shield
    P_ += pauldron('L', plate, trim, 11, 24, 10, 9) + pauldron('R', plate, trim, 49, 24, 10, 9)
    P_ += weapon
    # the head: neck, helm dome, horns behind, visor, brow band, crest
    P_ += [p('neck', DARKV, R(25, 19, 35, 25), mode='bevel')]
    P_ += horns(horn, hornc, 12, 22)
    P_ += [p('helm', plate, O(21, 3, 39, 24), mode='dome', rim=True, bias=0.1),
           p('visor', plate, P((22, 13), (38, 13), (37, 24), (23, 24)), mode='bevel', W=1, contact=False),
           p('brow', trim, R(22, 11, 38, 13), mode='bevel', W=1, rim=True, contact=False)]
    if visor == 'T':
        P_ += [p('slit.mark', DARKV, U(R(24, 16, 36, 17), R(29, 17, 31, 23)), mode='paint'), p('eyes.mark', EYE, U(R(26, 16, 27, 17), R(33, 16, 34, 17)), mode='paint')]
    else:
        P_ += [p('slit.mark', DARKV, U(R(25, 16, 35, 17), R(26, 19, 26, 23), R(28, 19, 28, 23), R(30, 19, 30, 23), R(32, 19, 32, 23), R(34, 19, 34, 23)), mode='paint'),
               p('eyes.mark', EYE, U(R(27, 16, 28, 17), R(32, 16, 33, 17)), mode='paint')]
    if crest == 'comb':
        P_.append(p('comb', trim, R(29, 0, 31, 12), mode='bevel', W=1, rim=True))
    return P_


def rr(x0, y0, x1, y1, c):
    return P((x0 + c, y0), (x1 - c + 1, y0), (x1 + 1, y0 + c), (x1 + 1, y1 - c + 1), (x1 - c + 1, y1 + 1),
             (x0 + c, y1 + 1), (x0, y1 - c + 1), (x0, y0 + c))


def kite_shield(plate, trim, emblem='star', face=None, dy=0):
    k = P((2, 25 + dy), (22, 25 + dy), (22, 40 + dy), (12, 55), (2, 40 + dy))
    inner = P((4, 27 + dy), (20, 27 + dy), (20, 39 + dy), (12, 51), (4, 39 + dy))
    out = [p('shield', face or plate, k, mode='bevel', W=2, rim=True), p('shield.rim', trim, M(k, inner), mode='bevel', W=1, rim=True, contact=False)]
    if emblem == 'star':
        out += star8(12, 38 + dy, 6, trim)
    return out


def sword(steel=STEEL, trim=BRASS):
    teeth = U(*[P((53, y), (50, y + 2), (53, y + 4)) for y in (8, 14, 20, 26)])
    return [p('blade', steel, P((53, 6), (55, 0), (57, 6), (57, 34), (53, 34)), mode='bevel', W=1, rim=True),
            p('blade.teeth', steel, teeth, mode='bevel', W=1, rim=True),
            p('guard', trim, R(49, 34, 59, 36), mode='bevel', W=1, rim=True),
            p('grip', LEATHER, R(54, 36, 56, 43), mode='bevel', W=1),
            p('fist', BLACK, O(50, 37, 59, 46), mode='dome', rim=True)]



def axe_crescent(x, y0, steel=STEEL, trim=BRASS, flip=False, w=14, h=18, haft_to=58, jag=True, star=False):
    """A curved bearded axe: a haft and a crescent blade with a jagged outer edge and a spike."""
    x0 = x - w + 3
    head = M(O(x0, y0, x + 3, y0 + h), O(x0 - 4, y0 + 3, x - 3, y0 + h - 3))
    teeth = U(*[P((x0 + 2 + k * 0, y0 + 3 + k * 4), (x0 - 2, y0 + 5 + k * 4), (x0 + 2, y0 + 7 + k * 4)) for k in range(3)]) if jag else U(R(0, 0, 0, 0))
    out = [p('haft', WOOD, R(x - 1, y0 + 3, x + 1, haft_to), mode='bevel', W=1),
           p('axe', steel, head, mode='bevel', W=1, rim=True),
           p('axe.teeth', steel, teeth, mode='bevel', W=1),
           p('axe.spike', steel, P((x - 1, y0 + 4), (x, y0 - 6), (x + 2, y0 + 4)), mode='bevel', W=1, rim=True),
           p('axe.band', trim, R(x - 2, y0 + 5, x + 2, y0 + 7), mode='bevel', W=1, rim=True)]
    if star:
        out += [p('axe.star.mark', trim, U(R(x0 + 4, y0 + 8, x0 + 4, y0 + 11), R(x0 + 3, y0 + 9, x0 + 6, y0 + 9)), mode='paint')]
    return out


def gauntlet(x, y, plate, r=4):
    return [p(f'fist{x}', plate, O(x - r, y - r, x + r, y + r), mode='dome', rim=True)]


def halberd_diag(steel=STEEL, trim=BRASS):
    return [p('haft', WOOD, L(47, 52, 55, 8, 2), mode='bevel', W=1),
            p('blade', steel, P((50, 8), (55, 1), (59, 3), (59, 14), (54, 17), (50, 12)), mode='bevel', W=1, rim=True),
            p('blade.teeth', steel, U(P((59, 5), (57, 8), (59, 10)), P((59, 11), (57, 14), (59, 16))), mode='bevel', W=1, rim=True),
            p('spike', steel, P((52, 5), (53, -1), (55, 4)), mode='bevel', W=1, rim=True),
            p('hook', steel, P((50, 9), (45, 12), (50, 14)), mode='bevel', W=1, rim=True),
            p('hband', trim, R(51, 17, 54, 19), mode='bevel', W=1, rim=True)]


def vaxe(x=51, steel=STEEL, trim=BRASS):
    """A great double-bit axe held upright at the right: two curved bits and a hub."""
    bitR = P((x + 1, 4), (x + 8, 1), (x + 12, 8), (x + 12, 11), (x + 8, 17), (x + 1, 15))
    bitL = mir(bitR, 2 * x + 2)
    return [p('haft', WOOD, R(x - 1, 8, x + 1, 56), mode='bevel', W=1),
            p('bitL', steel, bitL, mode='bevel', W=1, rim=True), p('bitR', steel, bitR, mode='bevel', W=1, rim=True),
            p('bit.teeth', steel, U(P((x + 12, 5), (x + 15, 7), (x + 12, 9)), P((x + 12, 11), (x + 15, 13), (x + 12, 15)), P((x - 10, 5), (x - 13, 7), (x - 10, 9)), P((x - 10, 11), (x - 13, 13), (x - 10, 15))), mode='bevel', W=1, rim=True),
            p('hub', trim, O(x - 3, 7, x + 3, 12), mode='dome', rim=True)]


def cloth_tabard(ramp):
    return [p('tabard', ramp, P((24, 38), (36, 38), (38, 54), (30, 51), (22, 54)), mode='bevel', W=1)]


def concept5():
    return threeq(BLACK, BRASS, "bull", BONE, sword(), kite_shield(BLACK, BRASS), cloak=CLOTH, chest="star")


def concept6():
    pl = BLACK
    P_ = threeq(pl, BRASS, 'forward', BRASS, [], [], cloak=CLOTH, chest='star')
    # replace the right arm with one reaching the haft and add the halberd + a tabard
    P_ = [x for x in P_ if x['name'] not in ('armR',)]
    i = [x['name'] for x in P_].index('padL.low')
    P_.insert(i, p('armR', pl, L(46, 27, 50, 42, 7), mode='dome'))
    P_.insert(i, p('armL2', pl, L(14, 27, 40, 38, 6), mode='dome'))
    P_ += halberd_diag() + gauntlet(49, 43, pl) + gauntlet(41, 37, pl)
    return P_


def concept7():
    pl = RED
    P_ = threeq(pl, BRASS, 'forward', BRASS, [], [], cloak=None, chest='skull', fur=True)
    P_ = [x for x in P_ if x['name'] != 'armR']
    i = [x['name'] for x in P_].index('padL.low')
    P_.insert(i, p('armR', pl, L(46, 27, 51, 40, 7), mode='dome'))
    P_.insert(i, p('armL2', pl, L(14, 27, 42, 40, 6), mode='dome'))
    P_ += vaxe() + gauntlet(51, 42, pl) + gauntlet(46, 34, pl)
    return P_


def flame_crest(plate_pink=PINK, base=BLUE, gold=BRASS):
    tongue = lambda x0: P((x0 - 3, 14), (x0 - 4, 8), (x0 - 1, 3), (x0 - 2, -2), (x0 + 2, 5), (x0 + 3, 12), (x0 + 3, 14))
    return [p('flameL', gold, tongue(24), mode='bevel', W=1, rim=True), p('flameR', gold, mir(tongue(24)), mode='bevel', W=1, rim=True),
            p('flameC', base, P((27, 12), (26, 4), (29, -1), (30, 3), (31, -1), (34, 4), (33, 12)), mode='bevel', W=1, rim=True),
            p('flame.tip', plate_pink, P((29, 0), (30, 3), (31, 0), (30, -2)), mode='bevel', W=1, rim=True)]


def eye_shield(plate, trim):
    out = kite_shield(plate, trim, emblem=None, dy=6)
    out += [p('eye', PINK, O(4, 38, 20, 50), mode='dome', rim=True), p('eye.in', BLUE, O(8, 40, 16, 48), mode='dome'),
            p('eye.pupil.mark', DARKV, R(11, 42, 13, 46), mode='paint'), p('eye.glint.mark', EYE, R(10, 41, 10, 42), mode='paint')]
    return out


def concept8():
    pl = BLUE
    P_ = threeq(pl, BRASS, 'none', BONE, sword(steel=[(0x08, 0x10, 0x3c), (0x2c, 0x48, 0x98), (0x6c, 0x9c, 0xe0), (0xb4, 0xdc, 0xff), (0xff, 0xff, 0xff)], trim=BRASS), eye_shield(pl, BRASS), cloak=None, chest=None, crest=None)
    j = [x['name'] for x in P_].index('helm')
    for k, x in enumerate(flame_crest()):
        P_.insert(j + k, x)
    return P_


def scimitar():
    steel = [(0x1c, 0x0c, 0x30), (0x66, 0x4c, 0x88), (0xb4, 0xa0, 0xd0), (0xe8, 0xdc, 0xff), (0xff, 0xff, 0xff)]
    return [p('blade', steel, P((52, 36), (50, 20), (52, 8), (58, 1), (59, 8), (56, 18), (56, 36)), mode='bevel', W=1, rim=True),
            p('guard', BRASS, R(49, 36, 59, 38), mode='bevel', W=1, rim=True), p('grip', LEATHER, R(53, 38, 55, 44), mode='bevel', W=1),
            p('fist', PURPLE, O(49, 39, 58, 47), mode='dome', rim=True)]


def concept9():
    pl = PURPLE
    P_ = threeq(pl, [(0x40, 0x40, 0x58), (0x80, 0x80, 0xa0), (0xcc, 0xcc, 0xe4), (0xf0, 0xf0, 0xff), (0xff, 0xff, 0xff)], 'none', BONE, scimitar(), [], cloak=None, chest=None, crest=None)
    # a tall plume of long pale hair streaming down behind the head and shoulders
    hair = p('hair', HAIR, P((27, 1), (33, 1), (39, 10), (47, 24), (50, 40), (44, 34), (42, 44), (38, 32), (34, 40), (33, 20), (28, 18), (24, 8)), mode='dome')
    hair2 = p('hair2.lt', HAIR, P((28, 2), (31, 2), (33, 12), (31, 22), (29, 12)), mode='bevel', W=1, rim=True)
    j = [x['name'] for x in P_].index('neck')
    P_.insert(j, hair)
    # make the right pauldron slender and the left huge (asymmetry): shrink R by repainting
    P_ = [x for x in P_ if not x['name'].startswith('padR')]
    k = [x['name'] for x in P_].index('neck')
    P_[k:k] = pauldron('R', pl, [(0x40, 0x40, 0x58), (0x80, 0x80, 0xa0), (0xcc, 0xcc, 0xe4), (0xf0, 0xf0, 0xff), (0xff, 0xff, 0xff)], 51, 26, 6, 8, spike=False)
    P_.insert(k + 5, hair2)
    P_ += [p('sym.mark', PINK, U(O(8, 18, 14, 24), R(10, 25, 12, 30), R(8, 27, 14, 28)), mode='paint')]
    return P_



# =========================== TOP-DOWN ===========================
def td_pauldron(side, plate, trim, cx, cy, r=10, spike=True, hi=False):
    out = [p(f'pad{side}', plate, O(cx - r, cy - r - 1, cx + r, cy + r + 1), mode='dome', rim=True, bias=0.05),
           p(f'pad{side}.in', plate, O(cx - r + 3, cy - r + 2, cx + r - 3, cy + r - 2), mode='dome', rim=True, contact=False, bias=0.1),
           p(f'pad{side}.rim', trim, C(M(O(cx - r, cy - r - 1, cx + r, cy + r + 1), O(cx - r + 2, cy - r + 1, cx + r - 2, cy + r - 1)), cx - r - 1, cy - 2, cx + r + 1, cy + r + 2), mode='bevel', W=1, rim=True, contact=False)]
    if spike:
        out.append(p(f'pad{side}.spk', trim, P((cx - 3, cy - r + 1), (cx, cy - r - 8), (cx + 3, cy - r + 1)), mode='bevel', W=1, rim=True))
    if hi:
        for k in range(6):
            import math
            a = math.pi * (0.1 + 0.16 * k)
            x = cx + (r - 1.5) * math.cos(a)
            y = cy + (r - 0.5) * math.sin(a)
            out.append(p(f'pad{side}.riv{k}.mark', trim, O(x - 0.5, y - 0.5, x + 0.5, y + 0.5), mode='paint'))
    return out


def td_helm(plate, trim, hi=False, rune=None):
    out = [p('helmneck', plate, rr(24, 29, 36, 37, 2), mode='bevel', W=1),
           p('helmneck.mark', trim, R(25, 33, 35, 33), mode='paint'),
           p('helm', plate, O(21, 9, 39, 33), mode='dome', rim=True, bias=0.1),
           p('comb', trim, R(29, 7, 30, 31), mode='bevel', W=1, rim=True),
           p('helmband', trim, C(M(O(21, 9, 39, 33), O(23, 11, 37, 31)), 20, 17, 40, 28), mode='bevel', W=1, rim=True, contact=False)]
    if rune == 'wrath':
        out += [p('rune.mark', BRASS, U(R(25, 13, 26, 21), R(34, 13, 35, 21), L(26, 21, 34, 21, 1), R(27, 23, 33, 24), L(26, 13, 29, 17, 1), L(34, 13, 31, 17, 1)), mode='paint')]
    if hi:
        out += [p('helmriv.mark', trim, U(R(24, 14, 24, 14), R(35, 14, 35, 14), R(24, 26, 24, 26), R(35, 26, 35, 26)), mode='paint')]
    return out


def td_horns(kind, ramp, trim_tip=None):
    if kind == 'cyclops':
        return [p('horn', ramp, P((26, 14), (28, 5), (29, -1), (31, 5), (33, 14)), mode='bevel', W=1, rim=True)]
    if kind == 'bull':
        sh = P((22, 19), (15, 20), (9, 17), (6, 10), (5, 3), (9, 8), (15, 13), (22, 14))
    elif kind == 'forward':
        sh = P((22, 18), (17, 15), (15, 8), (15, 1), (19, 7), (22, 12))
    elif kind == 'ram':
        sh = U(M(O(4, 9, 20, 27), O(8, 13, 16, 23)), P((20, 17), (16, 15), (16, 21), (20, 22)))
    else:
        return []
    return [p('hornL', ramp, sh, mode='bevel', W=1, rim=True), p('hornR', ramp, mir(sh), mode='bevel', W=1, rim=True)]


def td_shield(plate, trim, face=None, icon='star'):
    k = P((0, 30), (17, 28), (18, 44), (9, 57), (0, 44))
    inner = P((2, 32), (15, 30), (16, 43), (9, 53), (2, 43))
    out = [p('shield', face or plate, k, mode='bevel', W=2, rim=True), p('shield.rim', trim, M(k, inner), mode='bevel', W=1, rim=True, contact=False)]
    if icon == 'star':
        out += star8(9, 41, 6, trim)
    elif icon == 'fly':
        out += [p('ic.mark', trim, U(O(5, 35, 10, 40), O(9, 35, 14, 40), O(7, 40, 12, 45)), mode='paint')]
        out += [p('ic.in.mark', flat(plate[1]), U(O(6, 36, 9, 39), O(10, 36, 13, 39), O(8, 41, 11, 44)), mode='paint')]
    return out


def topdown(plate, trim, horn, hornc, weapon, shield, cloak=None, rune=None, hi=False, flies=False):
    P_ = []
    if cloak:
        P_.append(p('cloak', cloak, P((14, 44), (46, 44), (52, 60), (42, 55), (36, 60), (30, 55), (24, 60), (18, 55), (8, 60)), mode='dome', bias=0.0))
    P_ += [p('back', plate, O(14, 27, 46, 58), mode='dome', rim=True, bias=0.05),
           p('spine', trim, R(29, 34, 30, 56), mode='bevel', W=1, rim=True),
           p('lames', trim, U(R(18, 40, 41, 40), R(19, 46, 40, 46), R(21, 52, 38, 52)), mode='paint')]
    P_ += [p('armL', plate, L(18, 36, 9, 44, 7), mode='dome'), p('armR', plate, L(42, 36, 51, 44, 7), mode='dome')]
    P_ += shield
    P_ += td_pauldron('L', plate, trim, 13, 28, hi=hi) + td_pauldron('R', plate, trim, 47, 28, hi=hi)
    P_ += weapon
    P_ += td_horns(horn, hornc) + td_helm(plate, trim, hi, rune)
    if flies:
        P_ += [p('fly1.mark', FLY, R(20, 4, 21, 5), mode='paint'), p('fly2.mark', FLY, R(42, 8, 43, 9), mode='paint'), p('fly3.mark', FLY, R(12, 52, 13, 53), mode='paint'),
               p('flyw1.mark', STEEL, R(19, 3, 19, 3), mode='paint'), p('flyw2.mark', STEEL, R(41, 7, 41, 7), mode='paint'), p('flyw3.mark', STEEL, R(11, 51, 11, 51), mode='paint')]
    return P_


def concept1(hi=False):
    wp = axe_crescent(53, 32, STEEL, BRASS, star=True) + gauntlet(52, 49, BLACK, 4)
    return topdown(BLACK, BRASS, 'bull', BRASS, wp, td_shield(BLACK, BRASS), cloak=CLOTH, hi=hi)


def concept2(hi=False):
    pl = RED
    haft = [p('haft', WOOD, L(7, 57, 49, 27, 2), mode='bevel', W=1)]
    head = [p('axe', STEEL, M(O(40, 14, 58, 36), O(36, 18, 52, 33)), mode='bevel', W=1, rim=True),
            p('axe.teeth', STEEL, U(P((52, 16), (55, 14), (56, 18)), P((56, 20), (59, 20), (57, 24)), P((57, 27), (59, 29), (56, 31))), mode='bevel', W=1, rim=True),
            p('axe.spk', STEEL, P((45, 28), (50, 36), (53, 40)), mode='bevel', W=1, rim=True),
            p('axe.band', BRASS, L(47, 29, 49, 31, 2), mode='bevel', W=1, rim=True)]
    wp = haft + head + gauntlet(46, 31, pl, 4) + gauntlet(20, 48, pl, 4)
    return topdown(pl, BRASS, 'forward', BONE, wp, [], cloak=BLACK, rune='wrath', hi=hi)


def concept3(hi=False):
    pl = OLIVE
    wp = axe_crescent(53, 32, RUST, VERD, star=False) + gauntlet(52, 49, pl, 4)
    sh = td_shield(OLIVE, VERD, face=RUST, icon='fly')
    return topdown(pl, VERD, 'cyclops', BONE, wp, sh, cloak=RUST, flies=True, hi=hi)


def concept4(hi=False):
    pl = BLACK
    P_ = [p('tail', [(0x08, 0x06, 0x10), (0x16, 0x14, 0x26), (0x26, 0x24, 0x40), (0x3c, 0x3a, 0x5c), (0x60, 0x66, 0x90)], P((26, 52), (34, 52), (38, 59), (30, 59), (22, 59)), mode='dome')]
    P_ += [p('legBL', pl, O(9, 38, 22, 54), mode='dome', rim=True), p('legBR', pl, O(38, 38, 51, 54), mode='dome', rim=True),
           p('legFL', pl, O(10, 14, 22, 30), mode='dome', rim=True), p('legFR', pl, O(38, 14, 50, 30), mode='dome', rim=True),
           p('barding', pl, O(13, 18, 47, 56), mode='dome', rim=True),
           p('cloth', CLOTH, P((14, 30), (24, 28), (24, 52), (18, 50), (13, 52)), mode='bevel', W=1), p('clothR', CLOTH, mir(P((14, 30), (24, 28), (24, 52), (18, 50), (13, 52))), mode='bevel', W=1),
           p('bands', BRASS, U(R(15, 22, 45, 22), R(14, 33, 46, 33), R(14, 44, 46, 44), R(16, 52, 44, 52)), mode='paint'),
           p('neck', pl, P((24, 22), (36, 22), (35, 10), (33, 6), (27, 6), (25, 10)), mode='dome', rim=True),
           p('crinet', BRASS, U(R(26, 14, 34, 14), R(26, 18, 34, 18)), mode='paint'),
           p('chamfron', pl, P((25, 10), (35, 10), (34, 3), (30, 0), (26, 3)), mode='dome', rim=True),
           p('chamf.spk', BRASS, P((28, 5), (30, -3), (32, 5)), mode='bevel', W=1, rim=True),
           ]
    P_ += [p('lance', WOOD, L(54, 59, 49, 5, 2), mode='bevel', W=1), p('lance.tip', STEEL, P((46, 7), (49, -2), (53, 7)), mode='bevel', W=1, rim=True),
           p('pennant', CLOTH, P((50, 9), (58, 11), (50, 16)), mode='bevel', W=1)]
    P_ += [p('rbody', pl, O(21, 25, 39, 46), mode='dome', rim=True), p('rspine', BRASS, R(29, 29, 30, 45), mode='bevel', W=1, rim=True)]
    P_ += [p('rarmL', pl, L(23, 32, 14, 38, 6), mode='dome'), p('rarmR', pl, L(37, 32, 45, 36, 6), mode='dome')]
    P_ += td_pauldron('L', pl, BRASS, 18, 32, r=8, spike=True, hi=hi) + td_pauldron('R', pl, BRASS, 42, 32, r=8, spike=True, hi=hi)
    P_ += gauntlet(49, 38, pl, 3)
    sh = P((19, 20), (14, 21), (9, 18), (6, 12), (6, 6), (10, 10), (15, 14), (19, 15))
    P_ += [p('hornL', BONE, sh, mode='bevel', W=1, rim=True), p('hornR', BONE, mir(sh), mode='bevel', W=1, rim=True),
           p('helm', pl, O(23, 17, 37, 35), mode='dome', rim=True, bias=0.1), p('comb', BRASS, R(29, 15, 30, 33), mode='bevel', W=1, rim=True)]
    return P_



# =========================== FRONT-ON ===========================
def f_legs(plate, trim, wide=7):
    return [p('legL', plate, R(20, 40, 20 + wide, 54), mode='bevel', W=2), p('legR', plate, R(40 - wide, 40, 40, 54), mode='bevel', W=2),
            p('kneeL', trim, rr(20, 45, 20 + wide, 49, 1), mode='bevel', W=1, rim=True), p('kneeR', trim, rr(40 - wide, 45, 40, 49, 1), mode='bevel', W=1, rim=True),
            p('bootL', BOOT, rr(18, 52, 30, 59, 2), mode='dome', rim=True), p('bootR', BOOT, rr(30, 52, 42, 59, 2), mode='dome', rim=True)]


def f_torso(plate, trim, w=15, belly=None):
    out = [p('fauld', plate, P((16, 36), (44, 36), (47, 48), (13, 48)), mode='bevel', W=2),
           p('fauld.band', trim, R(16, 42, 44, 43), mode='bevel', W=1, rim=True),
           p('torso', plate, P((14, 20), (46, 20), (42, 38), (18, 38)), mode='dome', rim=True, bias=0.1),
           p('belt', trim, R(17, 36, 43, 38), mode='bevel', W=1, rim=True), p('buckle', trim, R(27, 34, 33, 39), mode='bevel', W=1, rim=True)]
    return out


def f_helm(plate, trim, kind='great', eyes=EYE, hornless=False):
    """A closed helm seen from the front: a tall rounded block with a visor slit and a brass brow band."""
    out = [p('neck', DARKV, R(25, 20, 35, 26), mode='bevel'),
           p('helm', plate, P((20, 23), (19, 12), (22, 4), (30, 2), (38, 4), (41, 12), (40, 23), (34, 26), (26, 26)), mode='dome', rim=True, bias=0.1)]
    if kind == 'bucket':
        out = [p('neck', DARKV, R(25, 20, 35, 26), mode='bevel'),
               p('helm', plate, rr(19, 3, 41, 25, 4), mode='dome', rim=True, bias=0.05),
               p('hband1', trim, R(19, 7, 41, 8), mode='bevel', W=1, rim=True), p('hband2', trim, R(19, 19, 41, 20), mode='bevel', W=1, rim=True),
               p('hband3', trim, R(19, 13, 41, 14), mode='bevel', W=1, rim=True)]
    else:
        out += [p('brow', trim, R(20, 11, 40, 13), mode='bevel', W=1, rim=True, contact=False)]
    out += [p('slit.mark', DARKV, U(R(22, 15, 38, 17), R(29, 17, 31, 24)), mode='paint'), p('eyes.mark', eyes, U(R(24, 15, 26, 16), R(34, 15, 36, 16)), mode='paint')]
    return out


def concept10(hi=False):
    pl = BLACK
    P_ = [p('cloak', CLOTH, P((10, 22), (50, 22), (57, 58), (44, 52), (36, 59), (30, 53), (24, 59), (16, 52), (3, 58)), mode='dome')]
    P_ += f_legs(pl, BRASS) + f_torso(pl, BRASS)
    P_ += star8(30, 29, 6, BRASS)
    P_ += [p('armL', pl, L(12, 26, 7, 42, 7), mode='dome'), p('armR', pl, L(47, 26, 52, 40, 7), mode='dome')]
    # daemon blade on the right
    P_ += [p('blade', STEEL, P((53, 38), (50, 22), (53, 10), (56, 1), (59, 10), (58, 24), (57, 38)), mode='bevel', W=1, rim=True),
           p('blade.teeth', STEEL, U(*[P((50 + 0, y), (47, y + 2), (51, y + 4)) for y in (14, 21, 28)]), mode='bevel', W=1, rim=True), p('blade.glow.mark', EYE, U(R(55, 6, 55, 34)), mode='paint'),
           p('guard', BRASS, R(48, 38, 60, 40), mode='bevel', W=1, rim=True), p('grip', LEATHER, R(53, 40, 56, 47), mode='bevel', W=1)]
    # a huge asymmetric left pauldron with a row of spikes, a small right one
    P_ += [p('padL.low', pl, O(0, 22, 20, 44), mode='dome', bias=-0.1), p('padL', pl, O(0, 12, 21, 36), mode='dome', rim=True),
           p('padL.rim', BRASS, C(M(O(0, 12, 21, 36), O(2, 14, 19, 34)), -1, 22, 22, 37), mode='bevel', W=1, rim=True, contact=False),
           p('spikes', BRASS, U(*[P((x - 2, 15 + (x - 2) // 3), (x, 5 + abs(x - 10) // 2), (x + 2, 15 + (x - 2) // 3)) for x in (3, 8, 13, 18)]), mode='bevel', W=1, rim=True)]
    P_ += [p('padR', pl, O(42, 18, 56, 34), mode='dome', rim=True), p('padR.rim', BRASS, C(M(O(42, 18, 56, 34), O(44, 20, 54, 32)), 41, 25, 57, 35), mode='bevel', W=1, rim=True, contact=False),
           p('padR.spk', BRASS, P((46, 19), (49, 10), (52, 19)), mode='bevel', W=1, rim=True)]
    P_ += gauntlet(54, 46, pl, 4) + gauntlet(7, 43, pl, 4)
    # the tallest helm and big curling horns
    ram = M(U(M(O(0, 1, 18, 19), O(4, 5, 14, 15)), P((17, 9), (12, 8), (12, 14), (17, 16))), P((9, 0), (14, 3), (14, 10), (9, 8)))
    P_ += [p('hornL', BONE, ram, mode='bevel', W=1, rim=True), p('hornR', BONE, mir(ram), mode='bevel', W=1, rim=True)]
    P_ += f_helm(pl, BRASS)
    P_ += [p('crest', BRASS, P((28, 3), (28, -2), (32, -2), (32, 3)), mode='bevel', W=1, rim=True)]
    return P_


def concept11(hi=False):
    pl = RED
    P_ = f_legs(pl, BRASS) + f_torso(pl, BRASS)
    P_ += [p('collar', BRASS, rr(22, 21, 38, 26, 2), mode='bevel', W=1, rim=True)]
    P_ += [p('armL', pl, L(13, 26, 8, 42, 7), mode='dome'), p('armR', pl, L(47, 26, 52, 40, 7), mode='dome')]
    P_ += [p('shield', pl, O(0, 30, 17, 52), mode='dome', rim=True), p('shield.rim', BRASS, M(O(0, 30, 17, 52), O(2, 32, 15, 50)), mode='bevel', W=1, rim=True, contact=False),
           p('rune.mark', BRASS, U(R(5, 36, 6, 44), R(11, 36, 12, 44), R(6, 44, 11, 44), R(7, 46, 10, 47), L(6, 36, 8, 40, 1), L(11, 36, 9, 40, 1)), mode='paint')]
    P_ += pauldron('L', pl, BRASS, 10, 26, 9, 8) + pauldron('R', pl, BRASS, 50, 26, 9, 8)
    P_ += axe_crescent(53, 14, STEEL, BRASS, star=False, h=20, haft_to=58) + gauntlet(52, 44, pl, 4)
    ho = P((22, 8), (17, 9), (14, 6), (14, 1), (18, 4), (22, 5))
    P_ += [p('hornL', BONE, ho, mode='bevel', W=1, rim=True), p('hornR', BONE, mir(ho), mode='bevel', W=1, rim=True)]
    P_ += f_helm(pl, BRASS, 'bucket', EYE)
    return P_


def concept12(hi=False):
    pl = OLIVE
    P_ = f_legs(pl, VERD, 8) + [p('belly', [(0x38, 0x3c, 0x1c), (0x78, 0x80, 0x38), (0xb0, 0xb0, 0x58), (0xd8, 0xd4, 0x88), (0xf4, 0xf0, 0xb0)], O(12, 26, 48, 54), mode='dome', rim=True),
                                p('belly.sores', RUST, U(O(24, 38, 27, 41), O(33, 44, 36, 47), O(20, 46, 22, 48)), mode='paint')]
    P_ += [p('plateL', pl, P((14, 20), (28, 22), (26, 38), (16, 36)), mode='bevel', W=2), p('plateR', pl, P((46, 20), (32, 22), (34, 38), (44, 36)), mode='bevel', W=2),
           p('strap', RUST, U(R(14, 33, 46, 35)), mode='bevel', W=1), p('rust.mark', RUST, U(R(18, 25, 21, 26), R(38, 29, 41, 30), R(22, 31, 23, 32)), mode='paint')]
    P_ += [p('armL', pl, L(12, 26, 7, 42, 7), mode='dome'), p('armR', pl, L(48, 26, 53, 40, 7), mode='dome')]
    # a flail: haft, chain, spiked ball
    P_ += [p('flhaft', WOOD, R(52, 28, 54, 50), mode='bevel', W=1), p('chain', STEEL, U(*[O(48 - k * 0 + (k % 2), 22 - k * 2, 50 + (k % 2), 24 - k * 2) for k in range(4)]), mode='dome'),
           p('ball', RUST, O(44, 2, 56, 14), mode='dome', rim=True), p('ball.spk', STEEL, U(P((50, 2), (50, -2), (52, 2)), P((56, 8), (59, 8), (56, 10)), P((44, 8), (41, 8), (44, 10)), P((50, 14), (50, 17), (52, 14))), mode='bevel', W=1, rim=True)]
    P_ += pauldron('L', pl, VERD, 11, 25, 9, 8) + pauldron('R', pl, VERD, 49, 25, 9, 8)
    P_ += gauntlet(53, 46, pl, 4) + gauntlet(7, 43, pl, 4)
    P_ += [p('horn', BONE, P((27, 6), (29, -3), (31, 6)), mode='bevel', W=1, rim=True)]
    P_ += f_helm(pl, VERD, 'great', [(0x20, 0x40, 0x08), (0x60, 0xb0, 0x20), (0xb0, 0xf0, 0x40), (0xe0, 0xff, 0x90), (0xff, 0xff, 0xd0)])
    P_ += [p('rust2.mark', RUST, U(R(23, 6, 25, 8), R(35, 18, 37, 20)), mode='paint')]
    P_ += [p('fly1.mark', FLY, R(14, 12, 15, 13), mode='paint'), p('fly2.mark', FLY, R(46, 16, 47, 17), mode='paint'), p('fly3.mark', FLY, R(5, 28, 6, 29), mode='paint')]
    return P_


def concept13(hi=False):
    pl = BLUE
    P_ = [p('body', pl, P((10, 24), (50, 24), (46, 58), (14, 58)), mode='dome', bias=0.1)]
    P_ += [p('torso', pl, P((12, 22), (48, 22), (44, 48), (16, 48)), mode='dome', rim=True, bias=0.1),
           p('belt', BRASS, R(16, 46, 44, 49), mode='bevel', W=1, rim=True), p('buckle', PINK, O(26, 45, 34, 51), mode='dome', rim=True),
           p('chest', BRASS, P((30, 24), (36, 32), (30, 42), (24, 32)), mode='bevel', W=1, rim=True)]
    P_ += [p('lance', WOOD, R(51, 6, 53, 58), mode='bevel', W=1), p('lance.tip', STEEL, P((49, 10), (52, -2), (55, 10)), mode='bevel', W=1, rim=True),
           p('lance.fl', PINK, P((53, 8), (59, 11), (53, 15)), mode='bevel', W=1, rim=True), p('lance.band', BRASS, R(50, 10, 54, 12), mode='bevel', W=1, rim=True)]
    P_ += [p('armR', pl, L(46, 28, 52, 46, 7), mode='dome')]
    P_ += [p('shield', pl, P((0, 28), (20, 28), (20, 44), (10, 59), (0, 44)), mode='bevel', W=2, rim=True),
           p('shield.rim', BRASS, M(P((0, 28), (20, 28), (20, 44), (10, 59), (0, 44)), P((2, 30), (18, 30), (18, 43), (10, 55), (2, 43))), mode='bevel', W=1, rim=True, contact=False),
           p('eye', PINK, O(3, 38, 17, 50), mode='dome', rim=True), p('eye.in', BLUE, O(6, 40, 14, 48), mode='dome'), p('pupil.mark', DARKV, R(9, 42, 11, 46), mode='paint'), p('glint.mark', EYE, R(8, 41, 8, 42), mode='paint')]
    # a big asymmetric blue-and-gold pauldron on the left
    P_ += [p('padL.low', pl, O(0, 22, 22, 42), mode='dome', bias=-0.1), p('padL', pl, O(0, 12, 23, 34), mode='dome', rim=True),
           p('padL.rim', BRASS, C(M(O(0, 12, 23, 34), O(2, 14, 21, 32)), -1, 22, 24, 35), mode='bevel', W=1, rim=True, contact=False),
           p('padL.spk', BRASS, P((9, 14), (12, 3), (15, 14)), mode='bevel', W=1, rim=True),
           p('padL.gem', PINK, O(8, 20, 14, 26), mode='dome', rim=True)]
    P_ += [p('padR', pl, O(42, 18, 56, 34), mode='dome', rim=True), p('padR.rim', BRASS, C(M(O(42, 18, 56, 34), O(44, 20, 54, 32)), 41, 25, 57, 35), mode='bevel', W=1, rim=True, contact=False)]
    P_ += gauntlet(52, 47, pl, 4)
    # a tall blade-crested helm
    P_ += [p('crest', BRASS, P((28, 22), (24, 8), (28, -2), (32, 8), (32, 22)), mode='bevel', W=1, rim=True),
           p('crest.pink', PINK, P((28, 2), (30, -2), (31, 4)), mode='bevel', W=1, rim=True)]
    P_ += f_helm(pl, BRASS, 'great', [(0x70, 0x10, 0x60), (0xd0, 0x30, 0xa8), (0xff, 0x70, 0xd0), (0xff, 0xb0, 0xea), (0xff, 0xff, 0xff)])
    return P_



# =========================== the high-resolution extras (native 120 coordinates) ===========================
import math


def flat(c):
    return [c] * 5


def dots(ramp, pts, r=1.0, name='dots'):
    return p(name + '.mark', ramp, U(*[O(x - r + 0.5, y - r + 0.5, x + r - 0.5, y + r - 0.5) for x, y in pts]), mode='paint', native=True)


def ring_pts(cx, cy, rx, ry, a0, a1, n):
    return [(int(round(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * k / max(1, n - 1))))), int(round(cy + ry * math.sin(math.radians(a0 + (a1 - a0) * k / max(1, n - 1)))))) for k in range(n)]


def lines(ramp, segs, name='lines'):
    if segs and len(segs[0]) == 2:
        segs = [(segs[i][0], segs[i][1], segs[i + 1][0], segs[i + 1][1]) for i in range(0, len(segs) - 1, 2)]
    return p(name + '.mark', ramp, U(*[L(a, b, c, d, 1) for a, b, c, d in segs]), mode='paint', native=True)


def hi5():
    """Extra detail for the 3/4 Undivided warrior at 120x120."""
    out = []
    for cx in (22, 98):
        out.append(dots(flat(BRASS[3]), ring_pts(cx, 48, 17, 15, 15, 165, 9), 1.5, f'padriv{cx}'))
    out.append(dots(flat(BRASS[3]), [(48, 28), (72, 28), (44, 24), (76, 24)], 1.5, 'helmriv'))
    out.append(lines(DARKV, [(54, 38), (54, 46), (60, 38), (60, 46), (66, 38), (66, 46)], 'grille'))
    out.append(lines(flat(BLACK[0]), [(36, 76), (84, 76), (34, 86), (86, 86), (30, 96), (90, 96)], 'lames'))
    out.append(lines(flat(BLACK[3]), [(37, 77), (83, 77), (35, 87), (85, 87)], 'lameslt'))
    out.append(lines(flat(BLACK[0]), [(30, 46), (40, 78), (90, 46), (80, 78)], 'chestseam'))
    out.append(dots(flat(BRASS[3]), ring_pts(24, 80, 17, 20, 95, 265, 11) if False else [(6 + k * 4, 54 + abs(k - 3) * 3) for k in range(0, 8)], 1.0, 'shieldstud'))
    out.append(lines(flat(BRASS[1]), [(10, 70), (22, 80), (34, 70)], 'shieldfil'))
    out.append(lines(flat(STEEL[1]), [(106, 12), (106, 66)], 'fuller'))
    out.append(lines(flat(BONE[1]), [(36, 14), (34, 18), (30, 12), (28, 16), (84, 14), (86, 18), (90, 12), (92, 16)], 'hornridge'))
    out.append(dots(flat(BRASS[3]), [(30, 100), (90, 100), (38, 102), (82, 102)], 1.5, 'bootstud'))
    return out


def hi1():
    out = []
    for cx in (26, 94):
        out.append(dots(flat(BRASS[3]), ring_pts(cx, 56, 18, 18, 10, 170, 9), 1.5, f'tdriv{cx}'))
    out.append(dots(flat(BRASS[3]), [(48, 28), (72, 28), (46, 52), (74, 52)], 1.5, 'helmriv'))
    out.append(lines(flat(BLACK[0]), [(40, 84), (80, 84), (42, 96), (78, 96), (46, 106), (74, 106), (36, 70), (84, 70)], 'backlames'))
    out.append(lines(flat(BLACK[3]), [(41, 85), (79, 85), (43, 97), (77, 97)], 'backlt'))
    out.append(dots(flat(BRASS[3]), [(60, 74), (60, 86), (60, 98), (60, 108)], 1.5, 'spinestud'))
    out.append(lines(flat(BRASS[1]), [(8, 70), (18, 82), (14, 96), (24, 100)], 'shieldfil'))
    out.append(lines(flat(BONE[1]), [(20, 22), (16, 28), (14, 14), (10, 20), (100, 22), (104, 28), (106, 14), (110, 20)], 'hornridge'))
    out.append(dots(flat(BRASS[3]), ring_pts(18, 100, 12, 14, 200, 340, 6), 1.2, 'shieldstud'))
    return out


def hi11():
    out = []
    for cx in (20, 100):
        out.append(dots(flat(BRASS[3]), ring_pts(cx, 52, 16, 14, 15, 165, 8), 1.5, f'padriv{cx}'))
    out.append(dots(flat(BRASS[3]), [(42, 12), (78, 12), (42, 28), (78, 28), (42, 42), (78, 42)], 1.2, 'bandriv'))
    out.append(lines(DARKV, [(52, 36), (52, 46), (58, 36), (58, 46), (64, 36), (64, 46), (68, 36), (68, 46)], 'grille'))
    out.append(lines(flat(RED[0]), [(34, 84), (86, 84), (30, 96), (90, 96)], 'faulds'))
    out.append(dots(flat(BRASS[3]), [(6 + k * 4, 70 + abs(k - 3) * 3) for k in range(0, 8)], 1.0, 'shieldstud'))
    out.append(lines(flat(BRASS[2]), [(12, 76), (12, 96), (8, 96), (16, 96)], 'runedeep'))
    out.append(lines(flat(STEEL[1]), [(99, 56), (111, 56), (112, 72)], 'axegroove'))
    out.append(lines(flat(BONE[1]), [(28, 14), (28, 8), (92, 14), (92, 8)], 'hornridge'))
    out.append(dots(flat(BRASS[3]), [(56, 96), (64, 96)], 1.5, 'buckleriv'))
    return out


def concept5_hi():
    return concept5() + hi5()


def concept1_hi():
    return concept1(hi=True) + hi1()


def concept11_hi():
    return concept11() + hi11()


CONCEPTS = [
    ('TOP-DOWN', 'Undivided Warrior, brass horns, star shield', 'earlier-edition Chaos Warriors 2024 re-release', concept1),
    ('TOP-DOWN', 'Wrath Chosen, rune helm, diagonal great axe', '7th-ed Chosen; 4th-ed "black, red or brass"', concept2),
    ('TOP-DOWN', 'Plague Warrior, cyclops horn, fly shield', 'Mark of Plague: tripartite fly, flies', concept3),
    ('TOP-DOWN', 'Undivided Chaos Knight, barded horse, lance', 'earlier-edition Chaos Knights 2026', concept4),
    ('HIGH 3/4', 'Undivided, sword and board', '32-model kit, eight-pointed-star shields', concept5),
    ('HIGH 3/4', 'Undivided, halberd', 'earlier-edition halberd upgrade set', concept6),
    ('HIGH 3/4', 'Wrath Chosen, skull, double axe, fur mantle', 'AoS Chosen soul-splitter weapons', concept7),
    ('HIGH 3/4', 'Change Warrior, flame crest, eye shield', 'AoS runeshield + Mark of Change', concept8),
    ('HIGH 3/4', 'Excess Champion, hair plume, scimitar', 'AoS Lord asymmetry + Mark of Excess', concept9),
    ('FRONT', 'Chaos Lord, curling horns, huge left pauldron', 'AoS Chaos Lord / earlier-edition Champion', concept10),
    ('FRONT', 'Wrath Warrior, bucket helm, rune shield', '6th-7th ed plastic Warrior', concept11),
    ('FRONT', 'Plague Chosen, pot belly, flail, flies', 'Mark of Plague + 7th-ed Chosen', concept12),
    ('FRONT', 'Change Varanguard bust, blade crest, eye shield', 'AoS Varanguard warpsteel shields', concept13)]


def regiment(im, scale=2):
    w, h = im.size
    s = im.resize((w * scale, h * scale), Image.NEAREST)
    out = Image.new('RGBA', (w * 5 * scale, h * 3 * scale), (0x3b, 0x4a, 0x35, 255))
    for r in range(3):
        for c in range(5):
            out.alpha_composite(s, (c * w * scale, r * h * scale))
    return out


def main():
    img = os.path.join(PUB, 'tow', 'images')
    ld = lambda n: Image.open(os.path.join(img, n + '.png')).convert('RGBA')
    ims = [finish(f(), 100 + i) for i, (v, c, r, f) in enumerate(CONCEPTS)]
    cw, ch = 360 + 20 + 600 + 40, 360 + 50
    W = 2060
    rows = (len(ims) + 1) // 2
    H = 60 + 400 + rows * ch + 60 + 3 * 560
    sheet = Image.new('RGB', (W, H), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((20, 14), 'CHAOS WARRIOR - 13 concepts, painted per pixel (60x60), from chaos-warrior-research.md', font=BIG, fill=(255, 255, 255))
    d.text((20, 44), 'For scale: the approved dwarf warrior (50x50) and lizard (50x50) at 6x', font=FONT, fill=(255, 230, 120))
    for k, n in enumerate(('tow-dw-warrior', 'tow-lz-lizard')):
        sheet.paste(ld(n).resize((300, 300), Image.NEAREST).convert('RGB'), (20 + k * 330, 70))
    y0 = 400
    for i, ((v, c, r, f), im) in enumerate(zip(CONCEPTS, ims)):
        x, y = 20 + (i % 2) * cw, y0 + (i // 2) * ch
        d.text((x, y), f'{i + 1}. {v} - {c}', font=FONT, fill=(235, 235, 235))
        d.text((x, y + 16), f'({r})', font=FONT, fill=(170, 170, 190))
        sheet.paste(im.resize((360, 360), Image.NEAREST).convert('RGB'), (x, y + 36))
        sheet.paste(regiment(im).convert('RGB'), (x + 380, y + 36))
    y1 = y0 + rows * ch + 20
    d.text((20, y1), 'RESOLUTION TEST: 60x60 (6x) vs 120x120 (3x, extra detail drawn, not upscaled), then at table size', font=BIG, fill=(255, 220, 120))
    y1 += 40
    pairs = [(0, concept1, concept1_hi), (4, concept5, concept5_hi), (10, concept11, concept11_hi)]
    for k, (idx, f60, f120) in enumerate(pairs):
        a = ims[idx]
        b = finish(f120(), 100 + idx, 120, 2.0)
        yy = y1 + k * 560
        d.text((20, yy), f'{idx + 1}. {CONCEPTS[idx][1]}', font=FONT, fill=(235, 235, 235))
        sheet.paste(a.resize((360, 360), Image.NEAREST).convert('RGB'), (20, yy + 20))
        d.text((20, yy + 384), '60x60 at 6x', font=FONT, fill=(200, 200, 200))
        sheet.paste(b.resize((360, 360), Image.NEAREST).convert('RGB'), (400, yy + 20))
        d.text((400, yy + 384), '120x120 at 3x (same on-screen size)', font=FONT, fill=(200, 200, 200))
        # true table size: ~13 px across, area resampling, as the board does when zoomed out
        sa = a.convert('RGB').resize((13, 13), Image.BOX)
        sb = b.convert('RGB').resize((13, 13), Image.BOX)
        d.text((800, yy), 'table size (13 px, area-resampled): 60 / 120', font=FONT, fill=(200, 200, 200))
        felt = Image.new('RGB', (13 * 5 + 6, 13 * 3 + 4), (0x3b, 0x4a, 0x35))
        for rr_ in range(3):
            for cc in range(5):
                felt.paste(sa, (cc * 13, rr_ * 13))
        sheet.paste(felt, (800, yy + 24))
        felt2 = Image.new('RGB', (13 * 5 + 6, 13 * 3 + 4), (0x3b, 0x4a, 0x35))
        for rr_ in range(3):
            for cc in range(5):
                felt2.paste(sb, (cc * 13, rr_ * 13))
        sheet.paste(felt2, (800 + 90, yy + 24))
        d.text((800, yy + 80), 'same two, enlarged 6x for viewing', font=FONT, fill=(200, 200, 200))
        sheet.paste(felt.resize((felt.width * 6, felt.height * 6), Image.NEAREST), (800, yy + 104))
        sheet.paste(felt2.resize((felt2.width * 6, felt2.height * 6), Image.NEAREST), (800 + 520, yy + 104))
    out = os.path.join(PUB, 'lab', 'previews', 'tow-chaos-13.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-chaos-13.png'))
    print(sheet.size)


if __name__ == '__main__' and len(__import__('sys').argv) == 1:
    main()
elif __name__ == '__main__':
    import sys
    names = sys.argv[1:]
    ims = [finish(globals()[n](), 5 + i) for i, n in enumerate(names)]
    sh = Image.new('RGB', (len(ims) * 370, 370), (30, 30, 30))
    for i, im in enumerate(ims):
        sh.paste(im.resize((360, 360), Image.NEAREST).convert('RGB'), (i * 370, 5))
    sh.save(os.path.join(HERE, 'previews', 'o.png'))
