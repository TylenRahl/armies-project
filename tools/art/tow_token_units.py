"""Chaos Warrior, Dwarf Warrior and Orc Boy as top-down RPG TOKENS (the style of /ideas), in pixel art: the figure
faces the bottom of the picture, the head/helm seen from above and in front, big shoulders, weapon on a diagonal in the
right hand (image left), shield face-on on the image right, a flat 40% shadow ellipse. Kits: hand / shield / great /
paired. 96 px canvas = 1.5 x the 64 px base square; a 64 px redraw per unit. Writes previews/tow-token-units.png."""
import math, os, shutil, sys
from PIL import Image, ImageDraw, ImageFont
import tow_sprites as T
from tow_sprites import R, O, L, P, U, M, C
from chaos_paint import part, render
import tow_chaos_13 as K

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, 'previews')
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
BIG = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20)
FELT = (0x3b, 0x4a, 0x35)


def p(name, ramp, shape, **kw):
    return part(name, ramp, shape, **kw)


def ell(cx, cy, rx, ry, ang=0.0, n=20):
    a = math.radians(ang)
    pts = []
    for k in range(n):
        t = 2 * math.pi * k / n
        x, y = rx * math.cos(t), ry * math.sin(t)
        pts.append((cx + x * math.cos(a) - y * math.sin(a), cy + x * math.sin(a) + y * math.cos(a)))
    return P(*[(round(x), round(y)) for x, y in pts])


WS = 1.18


def xf(pts, o, tip, length_units=None):
    """Local pixel points (x across, y along the weapon) placed at o, pointing towards tip (only the direction is used)."""
    dx, dy = tip[0] - o[0], tip[1] - o[1]
    ln = math.hypot(dx, dy)
    ux, uy = dx / ln, dy / ln
    vx, vy = -uy, ux
    k = WS
    return P(*[(round(o[0] + k * (x * vx + y * ux)), round(o[1] + k * (x * vy + y * uy))) for x, y in pts])


STEELR = K.STEEL
WOODR = K.WOOD
LEATH = K.LEATHER
BRASS = K.BRASS
BLACK = K.BLACK
SHADOW_A = 102


def sword_parts(o, tip, flip=False, trim=BRASS):
    blade = [(-2.2, 6), (2.2, 6), (1.6, 34), (0, 40), (-1.6, 34)]
    return [p('grip', LEATH, xf([(-1.3, -8), (1.3, -8), (1.3, 6), (-1.3, 6)], o, tip), mode='bevel', W=1),
            p('blade', STEELR, xf(blade, o, tip), mode='bevel', W=1, rim=True),
            p('guard', trim, xf([(-6, 4), (6, 4), (6, 7), (-6, 7)], o, tip), mode='bevel', W=1, rim=True),
            p('pom', trim, xf([(-2.2, -11), (2.2, -11), (2.2, -7), (-2.2, -7)], o, tip), mode='bevel', W=1, rim=True)]


def axe_parts(o, tip, flip=False, ramp=STEELR, trim=BRASS, big=1.0, shaft=WOODR):
    f = -1 if flip else 1
    head = [(0, 20), (7 * f * big, 16), (14 * f * big, 24), (14 * f * big, 33), (8 * f * big, 40), (0, 38), (5 * f * big, 33), (6 * f * big, 27)]
    return [p('shaft', shaft, xf([(-1.5, -8), (1.5, -8), (1.5, 40), (-1.5, 40)], o, tip), mode='bevel', W=1),
            p('axehead', ramp, xf(head, o, tip), mode='bevel', W=1, rim=True),
            p('axeband', trim, xf([(-2.6, 19), (2.6, 19), (2.6, 23), (-2.6, 23)], o, tip), mode='bevel', W=1, rim=True),
            p('axespike', ramp, xf([(0, 18), (-3 * f, 11), (0, 8), (2 * f, 18)], o, tip), mode='bevel', W=1, rim=True)]


def choppa_parts(o, tip, flip=False, ramp=K.STEEL):
    f = -1 if flip else 1
    blade = [(-1.8 * f, 8), (2 * f, 8), (2 * f, 13), (10 * f, 13), (13 * f, 21), (12 * f, 34), (2 * f, 42), (-1.8 * f, 36)]
    return [p('grip', K.LEATHER, xf([(-1.5, -9), (1.5, -9), (1.5, 10), (-1.5, 10)], o, tip), mode='bevel', W=1),
            p('choppa', ramp, xf(blade, o, tip), mode='bevel', W=1, rim=True),
            p('pom', K.BRASS, xf([(-2.4, -12), (2.4, -12), (2.4, -8), (-2.4, -8)], o, tip), mode='bevel', W=1)]


def great_axe(a, b, ramp=STEELR, trim=BRASS, shaft=WOODR, big=1.4, flip=False):
    """A two-handed axe: a long shaft from a to b with the head at b."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    ln = math.hypot(dx, dy)
    ux, uy = dx / ln, dy / ln
    o = (b[0] - ux * 34, b[1] - uy * 34)
    f = -1 if flip else 1
    head = [(0, 18), (8 * f * big, 14), (15 * f * big, 24), (15 * f * big, 34), (9 * f * big, 42), (0, 40), (5 * f * big, 34), (6 * f * big, 27)]
    return [p('shaft', shaft, L(a[0], a[1], round(b[0] - ux * 4), round(b[1] - uy * 4), 3), mode='bevel', W=1),
            p('axehead', ramp, xf(head, o, b), mode='bevel', W=1, rim=True),
            p('axespike', ramp, xf([(0, 16), (-3 * f, 9), (0, 6), (2 * f, 16)], o, b), mode='bevel', W=1, rim=True),
            p('axeband', trim, xf([(-2.8, 17), (2.8, 17), (2.8, 21), (-2.8, 21)], o, b), mode='bevel', W=1, rim=True)]


def shadow(size, cell_cx, cell_cy, rx, ry):
    im = Image.new('RGBA', size, (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse((cell_cx - rx, cell_cy - ry, cell_cx + rx, cell_cy + ry), fill=(0, 0, 0, SHADOW_A))
    return im


def token(parts, canvas=96, shadow_box=(48, 66, 24, 11), scale=1.0):
    sh = shadow((canvas, canvas), *[int(v * scale) for v in shadow_box])
    fig = render(parts, (canvas, canvas), scale)
    out = sh.copy()
    out.alpha_composite(fig)
    return out


# ---------------- poses (96 canvas; the base square is x 16..80, y 16..80) ----------------
HR = (22, 48)       # the figure's right hand = the image's left
HL = (74, 48)       # the left hand (shield side)
TIP_R = (14, 84)     # a one-hand weapon sweeps down-left and out past the square
TIP_L = (82, 84)


def arm_to(ramp, a, b, w=7):
    return p('arm', ramp, L(a[0], a[1], b[0], b[1], w), mode='dome')


def fist(ramp, c, r=5):
    return p('fist', ramp, O(c[0] - r, c[1] - r, c[0] + r, c[1] + r), mode='dome', rim=True)


def renamed(parts, suffix):
    return [dict(q, name=q['name'] + suffix) for q in parts]


# ---------------- the Chaos Warrior ----------------
def chaos(kit, lo=False):
    pl, trim = K.BLACK, K.BRASS
    P_ = []
    P_.append(p('cloak', K.CLOTH, P((18, 38), (30, 26), (66, 26), (78, 38), (84, 62), (74, 78), (22, 78), (12, 62)), mode='dome'))
    P_ += [p('legL', pl, R(38, 62, 46, 74), mode='bevel', W=1), p('legR', pl, R(50, 62, 58, 74), mode='bevel', W=1),
           p('bootL', K.BOOT, ell(41, 76, 7, 5), mode='dome', rim=True), p('bootR', K.BOOT, ell(55, 76, 7, 5), mode='dome', rim=True)]
    P_ += [p('tasset', pl, P((33, 60), (63, 60), (67, 72), (29, 72)), mode='bevel', W=2),
           p('tasset.band', trim, R(31, 66, 65, 67), mode='bevel', W=1, rim=True),
           p('torso', pl, P((30, 42), (66, 42), (62, 64), (34, 64)), mode='dome', rim=True, bias=0.1),
           p('belt', trim, R(34, 60, 62, 62), mode='bevel', W=1, rim=True), p('buckle', trim, R(44, 58, 52, 64), mode='bevel', W=1, rim=True)]
    P_ += K.star8(48, 51, 7, trim)
    hand_R = (30, 62) if kit == 'great' else HR
    P_.append(arm_to(pl, (24, 48), hand_R))
    if kit == 'paired':
        P_.append(arm_to(pl, (72, 48), HL))
    elif kit == 'great':
        P_.append(arm_to(pl, (72, 50), (60, 68)))
    else:
        P_.append(arm_to(pl, (72, 50), (74, 62)))
    if kit in ('hand', 'shield'):
        P_ += axe_parts(HR, TIP_R, ramp=K.STEEL, trim=trim, big=1.1)
    elif kit == 'paired':
        P_ += axe_parts(HR, TIP_R, ramp=K.STEEL, trim=trim, big=1.1) + renamed(axe_parts(HL, TIP_L, flip=True, ramp=K.STEEL, trim=trim, big=1.1), 'M')
    elif kit == 'great':
        P_ += great_axe((84, 88), (10, 28), ramp=K.STEEL, trim=trim)
    for side, cx in (('L', 26), ('R', 70)):
        P_ += [p(f'pad{side}.low', pl, ell(cx, 55, 11, 8), mode='dome', bias=-0.1),
               p(f'pad{side}', pl, ell(cx, 46, 13, 11), mode='dome', rim=True),
               p(f'pad{side}.rim', trim, C(M(ell(cx, 46, 13, 11), ell(cx, 46, 10, 8)), cx - 14, 46, cx + 14, 60), mode='bevel', W=1, rim=True, contact=False),
               p(f'pad{side}.spk', trim, P((cx - 3, 37), (cx, 28), (cx + 3, 37)), mode='bevel', W=1, rim=True)]
    P_.append(fist(pl, hand_R))
    if kit == 'paired':
        P_.append(fist(pl, HL))
    elif kit == 'great':
        P_.append(fist(pl, (60, 68)))
    horn = P((38, 33), (31, 29), (25, 29), (20, 34), (18, 43), (24, 37), (31, 35), (38, 38))
    P_ += [p('hornL', K.BONE, horn, mode='bevel', W=1, rim=True), p('hornR', K.BONE, K.mir(horn, 96), mode='bevel', W=1, rim=True),
           p('gorget', K.DARKV, R(42, 44, 54, 49), mode='bevel', W=1),
           p('helm', pl, O(36, 22, 60, 46), mode='dome', rim=True, bias=0.1),
           p('comb', trim, R(47, 20, 49, 36), mode='bevel', W=1, rim=True),
           p('visor', pl, P((38, 36), (58, 36), (56, 47), (40, 47)), mode='bevel', W=1, contact=False),
           p('brow', trim, R(38, 35, 58, 37), mode='bevel', W=1, rim=True, contact=False),
           p('slit.mark', K.DARKV, U(R(40, 40, 56, 41), R(46, 41, 50, 46)), mode='paint'),
           p('eyes.mark', K.EYE, U(R(42, 40, 43, 41), R(53, 40, 54, 41)), mode='paint')]
    if kit == 'shield':
        k = P((62, 44), (86, 44), (86, 62), (74, 80), (62, 62))
        P_ += [p('shield', pl, k, mode='bevel', W=2, rim=True),
               p('shield.rim', trim, M(k, P((64, 46), (84, 46), (84, 61), (74, 76), (64, 61))), mode='bevel', W=1, rim=True, contact=False)]
        P_ += K.star8(74, 58, 8, trim)
        P_.append(fist(pl, (66, 62), 4))
    return P_


def chaos_tok(kit):
    return token(chaos(kit))



DWBLUE = [(0x0a, 0x14, 0x30), (0x1c, 0x32, 0x66), (0x34, 0x58, 0x9c), (0x58, 0x84, 0xcc), (0x9c, 0xc4, 0xf0)]
GINGER = [(0x3a, 0x14, 0x08), (0x84, 0x38, 0x14), (0xc4, 0x62, 0x24), (0xe8, 0x92, 0x44), (0xff, 0xc8, 0x80)]
SKINR = [(0x4a, 0x24, 0x20), (0x9c, 0x5c, 0x44), (0xd8, 0x98, 0x70), (0xf4, 0xc0, 0x98), (0xff, 0xe0, 0xc0)]
GREENSK = [(0x0c, 0x24, 0x10), (0x24, 0x5a, 0x24), (0x48, 0x9c, 0x38), (0x7c, 0xcc, 0x54), (0xb8, 0xf0, 0x88)]
IRONR = [(0x1c, 0x14, 0x18), (0x44, 0x34, 0x38), (0x78, 0x5c, 0x54), (0xa8, 0x88, 0x74), (0xd8, 0xbc, 0x98)]
REDFLAT = K.CLOTH


def weapon_set(kit, hand_R, make, make_great, trim_l=None):
    """The weapon parts for a kit: the one-hand sweep, a pair, or the two-hander."""
    if kit in ('hand', 'shield'):
        return make(HR, TIP_R, False)
    if kit == 'paired':
        return make(HR, TIP_R, False) + renamed(make(HL, TIP_L, True), 'M')
    return make_great()


# ---------------- the Dwarf Warrior ----------------
def dwarf(kit):
    steel = K.STEEL
    P_ = [p('bootL', K.LEATHER, ell(41, 79, 7, 5), mode='dome', rim=True), p('bootR', K.LEATHER, ell(55, 79, 7, 5), mode='dome', rim=True)]
    P_ += [p('skirt', DWBLUE, P((30, 68), (66, 68), (71, 80), (25, 80)), mode='bevel', W=2),
           p('skirt.trim', K.BRASS, R(26, 76, 70, 77), mode='bevel', W=1, rim=True),
           p('tunic', DWBLUE, P((28, 50), (68, 50), (66, 72), (30, 72)), mode='dome', rim=True, bias=0.1),
           p('belt', K.LEATHER, R(30, 66, 66, 69), mode='bevel', W=1), p('buckle', K.BRASS, R(44, 64, 52, 71), mode='bevel', W=1, rim=True)]
    hand_R = (28, 66) if kit == 'great' else HR
    P_.append(arm_to(SKINR, (26, 56), hand_R, 8))
    if kit == 'paired':
        P_.append(arm_to(SKINR, (70, 56), HL, 8))
    elif kit == 'great':
        P_.append(arm_to(SKINR, (70, 58), (62, 72), 8))
    else:
        P_.append(arm_to(SKINR, (70, 58), (74, 66), 8))
    P_ += weapon_set(kit, hand_R, lambda o, t, fl: axe_parts(o, t, fl, ramp=steel, trim=K.BRASS, big=1.2), lambda: great_axe((84, 90), (12, 40), ramp=steel, big=1.3))
    for side, cx in (('L', 29), ('R', 67)):
        P_ += [p(f'pad{side}', steel, ell(cx, 55, 11, 9), mode='dome', rim=True),
               p(f'pad{side}.rim', K.BRASS, C(M(ell(cx, 55, 11, 9), ell(cx, 55, 8, 6)), cx - 12, 55, cx + 12, 66), mode='bevel', W=1, rim=True, contact=False)]
    P_.append(p('fistR', SKINR, ell(hand_R[0], hand_R[1], 5, 5), mode='dome', rim=True))
    if kit == 'paired':
        P_.append(p('fistL', SKINR, ell(HL[0], HL[1], 5, 5), mode='dome', rim=True))
    elif kit == 'great':
        P_.append(p('fistL', SKINR, ell(62, 72, 5, 5), mode='dome', rim=True))
    # a big round helm, the face, and the beard wedge spilling over the chest
    P_ += [p('helm', steel, O(34, 26, 62, 52), mode='dome', rim=True, bias=0.1),
           p('helm.band', K.BRASS, C(M(O(34, 26, 62, 52), O(36, 28, 60, 50)), 34, 36, 62, 44), mode='bevel', W=1, rim=True, contact=False),
           p('helm.crest', K.BRASS, R(47, 25, 49, 38), mode='bevel', W=1, rim=True),
           p('face', SKINR, P((38, 42), (58, 42), (57, 51), (39, 51)), mode='bevel', W=1, contact=False),
           p('eyes.mark', K.DARKV, U(R(41, 44, 43, 45), R(53, 44, 55, 45)), mode='paint'),
           p('nasal', steel, R(47, 36, 49, 48), mode='bevel', W=1, rim=True),
           p('beard', GINGER, P((33, 48), (63, 48), (62, 62), (55, 72), (48, 80), (41, 72), (34, 62)), mode='dome', rim=True, contact=False),
           p('beard.lines.mark', GINGER[1:2] * 5, U(L(42, 56, 43, 72, 1), L(48, 54, 48, 76, 1), L(54, 56, 53, 72, 1)), mode='paint'),
           p('braidL', GINGER, O(35, 62, 40, 72), mode='dome', rim=True), p('braidR', GINGER, O(56, 62, 61, 72), mode='dome', rim=True),
           p('braid.tie', K.BRASS, U(R(36, 71, 39, 72), R(57, 71, 60, 72)), mode='paint')]
    if kit == 'shield':
        P_ += [p('shield', K.WOOD, O(60, 46, 88, 78), mode='dome', rim=True),
               p('shield.rim', steel, M(O(60, 46, 88, 78), O(62, 48, 86, 76)), mode='bevel', W=1, rim=True, contact=False),
               p('shield.boss', K.BRASS, O(69, 57, 79, 67), mode='dome', rim=True),
               p('rune.mark', GINGER[2:3] * 5, U(R(73, 50, 74, 74), R(65, 61, 83, 62)), mode='paint')]
        P_.append(p('fistS', SKINR, ell(64, 66, 4, 4), mode='dome', rim=True))
    return P_


def dwarf_tok(kit):
    return token(dwarf(kit), shadow_box=(48, 72, 24, 10))


# ---------------- the Orc Boy ----------------
def orc(kit):
    pl = GREENSK
    P_ = [p('bootL', K.LEATHER, ell(37, 77, 7, 5), mode='dome', rim=True), p('bootR', K.LEATHER, ell(59, 77, 7, 5), mode='dome', rim=True)]
    P_ += [p('legL', pl, R(34, 62, 44, 74), mode='bevel', W=1), p('legR', pl, R(52, 62, 62, 74), mode='bevel', W=1)]
    # the hunched back and shoulders fill the top of the square (the camera sees back, not chest)
    P_ += [p('hump', pl, O(22, 26, 74, 58), mode='dome', rim=True, bias=-0.25),
           p('vest', K.LEATHER, P((32, 52), (64, 52), (62, 72), (34, 72)), mode='dome', rim=True),
           p('vest.rivets.mark', IRONR[3:4] * 5, U(R(38, 56, 39, 57), R(57, 56, 58, 57), R(42, 66, 43, 67), R(53, 66, 54, 67)), mode='paint'),
           p('loin', REDFLAT, P((38, 70), (58, 70), (56, 82), (48, 78), (40, 82)), mode='bevel', W=1)]
    hand_R = (30, 68) if kit == 'great' else (19, 60)
    P_.append(arm_to(pl, (24, 48), hand_R, 9))
    if kit == 'paired':
        P_.append(arm_to(pl, (72, 48), (77, 60), 9))
    elif kit == 'great':
        P_.append(arm_to(pl, (72, 50), (62, 74), 9))
    else:
        P_.append(arm_to(pl, (72, 50), (74, 66), 9))
    ho = (hand_R[0] + 2, hand_R[1] - 4)
    if kit in ('hand', 'shield'):
        P_ += choppa_parts((21, 52), (13, 86), False)
    elif kit == 'paired':
        P_ += choppa_parts((21, 52), (13, 86), False) + renamed(choppa_parts((75, 52), (83, 86), True), 'M')
    else:
        P_ += great_axe((84, 90), (12, 34), ramp=IRONR, trim=K.BRASS, shaft=K.LEATHER, big=1.4)
    for side, cx in (('L', 27), ('R', 69)):
        P_ += [p(f'pad{side}', IRONR, ell(cx, 46, 12, 10), mode='dome', rim=True),
               p(f'pad{side}.spk', IRONR, U(P((cx - 6, 38), (cx - 4, 29), (cx - 1, 38)), P((cx + 1, 38), (cx + 4, 29), (cx + 6, 38))), mode='bevel', W=1, rim=True)]
    P_.append(p('fistR', pl, ell(hand_R[0], hand_R[1], 6, 6), mode='dome', rim=True))
    if kit == 'paired':
        P_.append(p('fistL', pl, ell(77, 60, 6, 6), mode='dome', rim=True))
    elif kit == 'great':
        P_.append(p('fistL', pl, ell(62, 74, 6, 6), mode='dome', rim=True))
    # a small low head between the shoulders: pointed ears, a heavy brow, a jutting jaw with two tusks
    P_ += [p('earL', pl, P((40, 45), (30, 40), (37, 52)), mode='bevel', W=1, rim=True), p('earR', pl, P((56, 45), (66, 40), (59, 52)), mode='bevel', W=1, rim=True),
           p('head', pl, O(39, 37, 57, 56), mode='dome', rim=True, bias=0.1),
           p('jaw', pl, O(41, 50, 55, 62), mode='dome', rim=True),
           p('brow', K.DARKV, R(41, 45, 55, 46), mode='bevel', W=1),
           p('eyes.mark', K.EYE, U(R(43, 47, 44, 48), R(52, 47, 53, 48)), mode='paint'),
           p('tuskL', K.BONE, P((43, 56), (41, 50), (45, 52)), mode='bevel', W=1, rim=True), p('tuskR', K.BONE, P((53, 56), (55, 50), (51, 52)), mode='bevel', W=1, rim=True),
           p('mohawk', K.BLACK, P((47, 34), (49, 34), (50, 42), (46, 42)), mode='bevel', W=1)]
    if kit == 'shield':
        P_ += [p('shield', K.WOOD, rr_(62, 48, 86, 78, 3), mode='bevel', W=2, rim=True),
               p('shield.plank.mark', K.WOOD[1:2] * 5, U(R(70, 49, 70, 77), R(78, 49, 78, 77)), mode='paint'),
               p('shield.band', IRONR, R(62, 60, 86, 64), mode='bevel', W=1, rim=True),
               p('shield.nails.mark', IRONR[4:5] * 5, U(R(64, 52, 64, 52), R(84, 52, 84, 52), R(64, 74, 64, 74), R(84, 74, 84, 74)), mode='paint'),
               p('shield.glyph.mark', K.CLOTH[3:4] * 5, U(R(72, 66, 76, 67), R(74, 66, 74, 74)), mode='paint')]
        P_.append(p('fistS', pl, ell(66, 68, 5, 5), mode='dome', rim=True))
    return P_


def rr_(x0, y0, x1, y1, c):
    return P((x0 + c, y0), (x1 - c + 1, y0), (x1 + 1, y0 + c), (x1 + 1, y1 - c + 1), (x1 - c + 1, y1 + 1), (x0 + c, y1 + 1), (x0, y1 - c + 1), (x0, y0 + c))


def orc_tok(kit):
    return token(orc(kit), shadow_box=(48, 70, 25, 11))



def lo_tok(parts, shadow_box):
    """The 64 px version: simplified (the small marks dropped, thin parts kept at least 2 px), geometry at 2/3."""
    keep = [q for q in parts if not (q['mode'] == 'paint' and not q['name'].startswith(('eyes', 'slit')))]
    f = 64 / 96
    sh = shadow((64, 64), *[int(v * f) for v in shadow_box])
    fig = render(keep, (64, 64), f)
    out = sh.copy()
    out.alpha_composite(fig)
    return out


def regiment(tok, cols=5, rows=3, base=64, pad=16, scale=1):
    """A unit as on the table: bases 64 px apart, the overhang overlapping the neighbours; ranks drawn back to front."""
    W = cols * base + 2 * pad + (tok.width - base - pad)
    H = rows * base + 2 * pad + (tok.height - base - pad)
    im = Image.new('RGBA', (cols * base + 32, rows * base + 32), FELT + (255,))
    for r in range(rows):
        for c in range(cols):
            im.alpha_composite(tok, (c * base, r * base))
    if scale != 1:
        im = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
    return im


def main():
    ref = [('dwarf 2 axes', 'dwarf 2 axes-96.png'), ('full plate sword and shield', 'fullplatehumanswordandsheild-96.png'), ('half-dragon, 2-handed hammer', 'halfdragonhalfhumanwith2handedhammer-96.png')]
    units = [('CHAOS WARRIOR', chaos, 'shield', None, (48, 66, 24, 11)), ('DWARF WARRIOR', dwarf, 'shield', None, (48, 72, 24, 10)), ('ORC BOY', orc, 'shield', None, (48, 70, 25, 11))]
    W = 1700
    sheet = Image.new('RGB', (W, 120 + 3 * 1500), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((20, 12), 'TOKEN-STYLE UNITS (top-down RPG tokens as pixel art): reference tokens, then Chaos / Dwarf / Orc in 4 kits', font=BIG, fill=(255, 255, 255))
    x = 20
    for lab, fn in ref:
        im = Image.open(os.path.join(HERE, 'token-ideas', fn)).convert('RGBA').resize((288, 288), Image.NEAREST)
        bg = Image.new('RGBA', (288, 288), FELT + (255,))
        bg.alpha_composite(im)
        sheet.paste(bg.convert('RGB'), (x, 50))
        d.text((x, 340), 'reference: ' + lab, font=FONT, fill=(255, 230, 120))
        x += 308
    y = 380
    for name, fn, lokit, _, sbox in units:
        d.text((20, y), name, font=BIG, fill=(255, 220, 120))
        y += 32
        toks = {}
        for i, k in enumerate(('hand', 'shield', 'great', 'paired')):
            parts = fn(k)
            t = token(parts, shadow_box=sbox)
            toks[k] = t
            bg = Image.new('RGBA', (288, 288), FELT + (255,))
            bg.alpha_composite(t.resize((288, 288), Image.NEAREST))
            sheet.paste(bg.convert('RGB'), (20 + i * 300, y + 20))
            d.text((20 + i * 300, y), k.upper(), font=FONT, fill=(235, 235, 235))
        lo = lo_tok(fn(lokit), sbox)
        bg = Image.new('RGBA', (256, 256), FELT + (255,))
        bg.alpha_composite(lo.resize((256, 256), Image.NEAREST))
        sheet.paste(bg.convert('RGB'), (1240, y + 20))
        d.text((1240, y), '64 px version (4x)', font=FONT, fill=(235, 235, 235))
        y += 330
        reg1 = regiment(toks['shield'])
        d.text((20, y), f'{name}: 5x3 SHIELD kit, bases 64 px apart (1x and 2x)', font=FONT, fill=(235, 235, 235))
        sheet.paste(reg1.convert('RGB'), (20, y + 20))
        reg2 = regiment(toks['shield'], scale=2)
        sheet.paste(reg2.convert('RGB'), (20 + reg1.width + 20, y + 20))
        y += reg2.height + 40
        # table size: the base ~13 px
        k13 = 13 / 64
        small = regiment(toks['shield'])
        small = small.resize((int(small.width * k13), int(small.height * k13)), Image.BOX)
        d.text((20, y), 'table size (a base = 13 px, area-blended) and enlarged 6x for viewing', font=FONT, fill=(235, 235, 235))
        sheet.paste(small.convert('RGB'), (20, y + 20))
        sheet.paste(small.resize((small.width * 6, small.height * 6), Image.NEAREST).convert('RGB'), (140, y + 20))
        y += 340
    sheet = sheet.crop((0, 0, W, y + 20))
    out = os.path.join(PUB, 'tow-token-units.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-token-units.png'))
    print(sheet.size)


if __name__ == '__main__' and len(sys.argv) == 1:
    main()
if __name__ == '__main__' and len(sys.argv) > 1:
    names = sys.argv[1:]
    sh = Image.new('RGB', (4 * 300, 300 * len(names)), FELT)
    for r, n in enumerate(names):
        for i, k in enumerate(('hand', 'shield', 'great', 'paired')):
            im = globals()[n + '_tok'](k).resize((288, 288), Image.NEAREST)
            sh.paste(im, (i * 300 + 6, r * 300 + 6), im)
    sh.save(os.path.join(HERE, 'previews', 'o.png'))
