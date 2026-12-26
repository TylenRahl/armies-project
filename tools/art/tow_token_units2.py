"""Chaos Warrior, Dwarf Warrior and Orc Boy as top-down RPG tokens, round 2: the orc's camera for everyone (a high overhead
view: the back and shoulders are the biggest shape, the head sits forward and low), readable anatomy (two arms each with an
upper arm, a BENT ELBOW, a forearm and a hand; legs and feet below), tilted shields with a visible rim band (the shield arm's
hand is hidden behind the shield), four kits (hand / shield / great / paired). Writes previews/tow-token-units-2.png."""
import math, os, shutil, sys
from PIL import Image, ImageDraw, ImageFont
import tow_sprites as T
from tow_sprites import R, O, L, P, U, M, C
from chaos_paint import part, render
import tow_chaos_13 as K
import tow_token_units as V1

V1.WS = 0.9
HERE = V1.HERE
PUB = V1.PUB
FONT, BIG, FELT = V1.FONT, V1.BIG, V1.FELT
p, ell, xf, renamed, token, lo_tok, regiment = V1.p, V1.ell, V1.xf, V1.renamed, V1.token, V1.lo_tok, V1.regiment
rr_ = V1.rr_

DWBLUE, GINGER, SKINR, GREENSK, IRONR = V1.DWBLUE, V1.GINGER, V1.SKINR, V1.GREENSK, V1.IRONR
REDC = [(0x24, 0x04, 0x0c), (0x5c, 0x0c, 0x18), (0x90, 0x1a, 0x24), (0xc4, 0x34, 0x34), (0xe8, 0x70, 0x60)]


def rot(pts, c, ang, sx=1.0, sy=1.0):
    a = math.radians(ang)
    out = []
    for x, y in pts:
        x, y = x * sx, y * sy
        out.append((round(c[0] + x * math.cos(a) - y * math.sin(a)), round(c[1] + x * math.sin(a) + y * math.cos(a))))
    return P(*out)


def limb(ramp, cuff, S, E, H, w_up=8, w_fore=7, hand=None, show_hand=True, cuff_on=True, tag=''):
    """An arm: upper arm S->E, an elbow joint disc, forearm E->H, a cuff at the wrist, a hand at H."""
    out = [p('upper' + tag, ramp, L(S[0], S[1], E[0], E[1], w_up), mode='dome'),
           p('elbow' + tag, ramp, ell(E[0], E[1], w_up // 2 + 1, w_up // 2 + 1), mode='dome', rim=True),
           p('fore' + tag, ramp, L(E[0], E[1], H[0], H[1], w_fore), mode='dome')]
    if cuff_on and cuff is not None:
        t = 0.72
        cx, cy = E[0] + (H[0] - E[0]) * t, E[1] + (H[1] - E[1]) * t
        out.append(p('cuff' + tag, cuff, ell(cx, cy, w_fore // 2 + 1, w_fore // 2), mode='bevel', W=1, rim=True))
    if show_hand:
        out.append(p('hand' + tag, hand or ramp, ell(H[0], H[1], 5, 5), mode='dome', rim=True))
        out.append(p('thumb' + tag, hand or ramp, ell(H[0] + 3, H[1] - 3, 2, 2), mode='dome'))
    return out


def tilted_shield(kind, c, ang, face, rim, edge, emblem=None, size=1.0, sy=0.86):
    """A shield seen from above and tilted: a thick rim band (the shield's width), a foreshortened face, an edge slab."""
    if kind == 'kite':
        base = [(-11, -15), (11, -15), (12, 2), (0, 19), (-12, 2)]
    elif kind == 'round':
        base = [(round(14 * math.cos(math.radians(t))), round(14 * math.sin(math.radians(t)))) for t in range(0, 360, 20)]
    else:
        base = [(-12, -15), (12, -15), (13, -11), (13, 15), (-13, 15), (-13, -11)]
    base = [(x * size, y * size) for x, y in base]
    inner = [(x * 0.68, y * 0.68) for x, y in base]
    out = [p('shield.edge', edge, rot([(x + 2.5, y + 3.5) for x, y in base], c, ang, 1.0, sy), mode='bevel', W=1, contact=False),
           p('shield.rim', rim, rot(base, c, ang, 1.0, sy), mode='bevel', W=2, rim=True),
           p('shield.face', face, rot(inner, c, ang, 1.0, sy), mode='bevel', W=2, contact=False)]
    if emblem == 'star':
        cx, cy = c
        out += K.star8(cx, cy + 1, 7, K.BRASS)
    elif emblem == 'rune':
        out += [p('rune.mark', GINGER[2:3] * 5, U(R(c[0] - 1, c[1] - 9, c[0], c[1] + 9), R(c[0] - 8, c[1] - 1, c[0] + 7, c[1])), mode='paint')]
        out += [p('boss', K.BRASS, ell(c[0], c[1], 4, 3), mode='dome', rim=True)]
    elif emblem == 'glyph':
        out += [p('glyph.mark', REDC[3:4] * 5, U(R(c[0] - 5, c[1] - 6, c[0] + 4, c[1] - 5), R(c[0] - 1, c[1] - 5, c[0], c[1] + 7), R(c[0] - 5, c[1] + 6, c[0] + 4, c[1] + 7)), mode='paint')]
    return out


# joint tables per kit: (shoulderA, elbowA, handA), (shoulderB, elbowB, handB)
SA, SB = (28, 47), (68, 47)
KIT = {
    'hand':   dict(A=((28, 47), (11, 57), (20, 62)), B=((68, 47), (85, 57), (70, 68)), wA=((20, 62), (11, 94))),
    'shield': dict(A=((28, 47), (9, 60), (11, 46)), B=((68, 47), (85, 57), (74, 66)), wA=((11, 46), (5, 8))),
    'paired': dict(A=((28, 47), (10, 56), (17, 63)), B=((68, 47), (86, 56), (79, 63)), wA=((17, 63), (8, 94)), wB=((79, 63), (88, 94))),
    'great':  dict(A=((28, 47), (14, 62), (30, 72)), B=((68, 47), (85, 68), (64, 82)), haft=((90, 90), (10, 66))),
}
ARMS = [(0x10, 0x12, 0x24), (0x30, 0x38, 0x58), (0x5c, 0x6a, 0x90), (0x90, 0xa0, 0xc4), (0xd0, 0xdc, 0xf0)]


def shadow_tok(parts, box=(48, 72, 25, 11), canvas=96):
    return token(parts, canvas=canvas, shadow_box=box)


# ============================ CHAOS ============================
def chaos(kit, head='bull'):
    pl, trim = K.BLACK, K.BRASS
    J = KIT[kit]
    P_ = []
    # a red cloak over the back
    P_.append(p('cloak', K.CLOTH, P((20, 36), (32, 24), (64, 24), (76, 36), (82, 58), (72, 74), (24, 74), (14, 58)), mode='dome'))
    # legs and boots, foreshortened, showing below the tassets
    P_ += [p('legL', pl, R(37, 66, 45, 80), mode='bevel', W=1), p('legR', pl, R(51, 66, 59, 80), mode='bevel', W=1),
           p('kneeL', trim, ell(41, 73, 4, 3), mode='bevel', W=1, rim=True), p('kneeR', trim, ell(55, 73, 4, 3), mode='bevel', W=1, rim=True),
           p('bootL', K.BOOT, ell(40, 82, 7, 5), mode='dome', rim=True), p('bootR', K.BOOT, ell(56, 82, 7, 5), mode='dome', rim=True)]
    P_ += [p('tasset', pl, P((34, 62), (62, 62), (66, 73), (30, 73)), mode='bevel', W=2),
           p('tasset.band', trim, R(31, 68, 65, 69), mode='bevel', W=1, rim=True)]
    # the hunched back plate and the chest
    P_ += [p('back', pl, O(24, 24, 72, 56), mode='dome', rim=True, bias=-0.1),
           p('chest', pl, P((31, 44), (65, 44), (62, 64), (34, 64)), mode='dome', rim=True, bias=0.1),
           p('belt', trim, R(34, 61, 62, 63), mode='bevel', W=1, rim=True), p('buckle', trim, R(44, 59, 52, 65), mode='bevel', W=1, rim=True)]
    P_ += K.star8(48, 53, 6, trim)
    # arms: upper arms first (the pads sit on top), forearms after
    A, B = J['A'], J['B']
    ua = limb(ARMS, trim, *A, w_up=10, w_fore=9, hand=ARMS, tag='A')
    ub = limb(ARMS, trim, *B, w_up=10, w_fore=9, hand=ARMS, tag='B', show_hand=(kit != 'shield'))
    P_ += [ua[0], ub[0]]
    for side, cx in (('L', 26), ('R', 70)):
        P_ += [p(f'pad{side}.low', pl, ell(cx, 55, 11, 8), mode='dome', bias=-0.1),
               p(f'pad{side}', pl, ell(cx, 44, 14, 11), mode='dome', rim=True),
               p(f'pad{side}.rim', trim, C(M(ell(cx, 44, 14, 11), ell(cx, 44, 11, 8)), cx - 15, 44, cx + 15, 58), mode='bevel', W=1, rim=True, contact=False),
               p(f'pad{side}.spk', trim, P((cx - 3, 35), (cx, 25), (cx + 3, 35)), mode='bevel', W=1, rim=True)]
    P_ += ua[1:] + ub[1:]
    # weapons
    if kit in ('hand', 'shield'):
        P_ += V1.axe_parts(*J['wA'], ramp=K.STEEL, trim=trim, big=1.45)
    elif kit == 'paired':
        P_ += V1.axe_parts(*J['wA'], ramp=K.STEEL, trim=trim, big=1.45) + renamed(V1.axe_parts(*J['wB'], flip=True, ramp=K.STEEL, trim=trim, big=1.45), 'M')
    else:
        P_ += V1.great_axe(*J['haft'], ramp=K.STEEL, trim=trim, flip=True)
    # re-draw the hands on top of the weapon so they grip it
    if kit != 'shield':
        P_ += [q for q in ua if q['name'].startswith(('hand', 'thumb'))]
        if kit in ('paired', 'great'):
            P_ += [q for q in ub if q['name'].startswith(('hand', 'thumb'))]
    # the head from above and in front: horns, a helm dome, a visor on the front, a gorget
    if head == 'bull':
        horn = P((38, 39), (31, 35), (25, 36), (20, 41), (18, 50), (24, 45), (31, 43), (38, 46))
        crest = [p('comb', trim, R(47, 28, 49, 48), mode='bevel', W=1, rim=True)]
    elif head == 'ram':
        horn = V1.M(V1.ell(25, 44, 9, 9), V1.ell(27, 44, 4, 4)) if False else M(ell(26, 44, 10, 10), ell(28, 44, 5, 5))
        crest = [p('comb', trim, R(47, 28, 49, 48), mode='bevel', W=1, rim=True)]
    else:  # crest: swept-back spikes and a tall plume ridge
        horn = P((38, 41), (30, 38), (22, 41), (17, 33), (24, 36), (31, 34), (38, 37))
        crest = [p('plume', K.CLOTH, P((45, 26), (51, 26), (53, 40), (43, 40)), mode='bevel', W=1), p('comb', trim, R(47, 26, 49, 48), mode='bevel', W=1, rim=True)]
    P_ += [p('hornL', K.BONE, horn, mode='bevel', W=1, rim=True), p('hornR', K.BONE, K.mir(horn, 96), mode='bevel', W=1, rim=True),
           p('gorget', K.DARKV, R(42, 52, 54, 58), mode='bevel', W=1),
           p('helm', pl, O(36, 32, 60, 56), mode='dome', rim=True, bias=0.1)] + crest + [
           p('visor', pl, P((38, 46), (58, 46), (56, 57), (40, 57)), mode='bevel', W=1, contact=False),
           p('brow', trim, R(38, 45, 58, 47), mode='bevel', W=1, rim=True, contact=False),
           p('slit.mark', K.DARKV, U(R(40, 50, 56, 51), R(46, 51, 50, 56)), mode='paint'),
           p('eyes.mark', K.EYE, U(R(42, 50, 43, 51), R(53, 50, 54, 51)), mode='paint')]
    if kit == 'shield':
        P_ += tilted_shield('kite', (74, 66), 14, K.BLACK, K.BRASS, K.BLACK[:1] * 5 if False else [(0x04, 0x03, 0x0c)] * 5, 'star')
    return P_


def chaos_tok(kit, head='bull'):
    return token(chaos(kit, head), shadow_box=(48, 74, 25, 11))


# ============================ DWARF ============================
def dwarf(kit, head='round'):
    steel = K.STEEL
    J = KIT[kit]
    P_ = [p('bootL', K.LEATHER, ell(41, 83, 7, 5), mode='dome', rim=True), p('bootR', K.LEATHER, ell(55, 83, 7, 5), mode='dome', rim=True),
          p('legL', DWBLUE, R(38, 70, 46, 82), mode='bevel', W=1), p('legR', DWBLUE, R(50, 70, 58, 82), mode='bevel', W=1)]
    P_ += [p('skirt', DWBLUE, P((31, 66), (65, 66), (69, 78), (27, 78)), mode='bevel', W=2),
           p('skirt.trim', K.BRASS, R(28, 74, 68, 75), mode='bevel', W=1, rim=True)]
    P_ += [p('back', DWBLUE, O(24, 28, 72, 62), mode='dome', rim=True, bias=-0.15),
           p('tunic', DWBLUE, P((30, 48), (66, 48), (64, 70), (32, 70)), mode='dome', rim=True, bias=0.1),
           p('belt', K.LEATHER, R(32, 64, 64, 67), mode='bevel', W=1), p('buckle', K.BRASS, R(44, 62, 52, 69), mode='bevel', W=1, rim=True)]
    A, B = J['A'], J['B']
    A = ((30, 49), A[1], A[2]) if True else A
    B = ((66, 49), B[1], B[2])
    ua = limb(SKINR, K.BRASS, *A, w_up=9, w_fore=8, hand=SKINR, tag='A', cuff_on=True)
    ub = limb(SKINR, K.BRASS, *B, w_up=9, w_fore=8, hand=SKINR, tag='B', show_hand=(kit != 'shield'))
    P_ += [ua[0], ub[0]]
    for side, cx in (('L', 29), ('R', 67)):
        P_ += [p(f'pad{side}', steel, ell(cx, 48, 12, 10), mode='dome', rim=True),
               p(f'pad{side}.rim', K.BRASS, C(M(ell(cx, 48, 12, 10), ell(cx, 48, 9, 7)), cx - 13, 48, cx + 13, 60), mode='bevel', W=1, rim=True, contact=False),
               p(f'pad{side}.stud', K.BRASS, ell(cx, 44, 1, 1), mode='bevel', W=1, rim=True)]
    P_ += ua[1:] + ub[1:]
    if kit in ('hand', 'shield'):
        P_ += V1.axe_parts(*J['wA'], ramp=steel, trim=K.BRASS, big=1.5)
    elif kit == 'paired':
        P_ += V1.axe_parts(*J['wA'], ramp=steel, trim=K.BRASS, big=1.5) + renamed(V1.axe_parts(*J['wB'], flip=True, ramp=steel, trim=K.BRASS, big=1.5), 'M')
    else:
        P_ += V1.great_axe(*J['haft'], ramp=steel, big=1.3, flip=True)
    if kit != 'shield':
        P_ += [q for q in ua if q['name'].startswith(('hand', 'thumb'))]
        if kit in ('paired', 'great'):
            P_ += [q for q in ub if q['name'].startswith(('hand', 'thumb'))]
    # the beard bursts from under the helm and spills over the chest; the broad helm is seen from above, low and forward
    P_ += [p('beard', GINGER, P((29, 52), (67, 52), (70, 62), (63, 73), (56, 70), (48, 75), (40, 70), (33, 73), (26, 62)), mode='dome', rim=True, contact=False),
           p('beard.lines.mark', GINGER[1:2] * 5, U(L(37, 62, 38, 72, 1), L(44, 60, 45, 73, 1), L(52, 60, 51, 73, 1), L(59, 62, 58, 72, 1)), mode='paint'),
           p('braidL', GINGER, ell(34, 70, 4, 6), mode='dome', rim=True), p('braidR', GINGER, ell(62, 70, 4, 6), mode='dome', rim=True),
           p('braid.tie', K.BRASS, U(R(32, 75, 36, 76), R(60, 75, 64, 76)), mode='paint')]
    if head == 'round':
        helm_ramp, trimh = steel, K.BRASS
    elif head == 'cone':
        helm_ramp, trimh = K.BRONZE if hasattr(K, 'BRONZE') else K.BRASS, K.BRASS
    else:
        helm_ramp, trimh = [(0x1c, 0x1c, 0x2c), (0x3c, 0x40, 0x58), (0x68, 0x70, 0x90), (0x98, 0xa4, 0xc4), (0xd0, 0xdc, 0xf0)], K.BRASS
    P_ += [p('helm', helm_ramp, O(33, 34, 63, 60), mode='dome', rim=True, bias=0.1),
           p('helm.band', trimh, C(M(O(33, 34, 63, 60), O(35, 36, 61, 58)), 33, 46, 63, 56), mode='bevel', W=1, rim=True, contact=False),
           p('face', SKINR, P((38, 53), (58, 53), (56, 58), (40, 58)), mode='bevel', W=1, contact=False),
           p('eyes.mark', K.DARKV, U(R(41, 54, 43, 55), R(53, 54, 55, 55)), mode='paint'),
           p('nasal', helm_ramp, R(47, 44, 49, 57), mode='bevel', W=1, rim=True)]
    if head == 'round':
        P_.append(p('crest', K.BRASS, R(47, 33, 49, 46), mode='bevel', W=1, rim=True))
    elif head == 'cone':
        P_.append(p('spike', K.BRASS, P((45, 40), (48, 28), (51, 40)), mode='bevel', W=1, rim=True))
    else:
        P_.append(p('mohawk', K.CLOTH, P((45, 30), (51, 30), (53, 46), (43, 46)), mode='bevel', W=1))
    if kit == 'shield':
        P_ += tilted_shield('round', (74, 66), 12, K.WOOD, steel, [(0x0c, 0x08, 0x08)] * 5, 'rune', size=1.0)
    return P_


def dwarf_tok(kit, head='round'):
    return token(dwarf(kit, head), shadow_box=(48, 76, 24, 10))


# ============================ ORC ============================
def orc(kit, head='mohawk'):
    pl = GREENSK
    J = KIT[kit]
    P_ = [p('bootL', K.LEATHER, ell(37, 81, 8, 5), mode='dome', rim=True), p('bootR', K.LEATHER, ell(59, 81, 8, 5), mode='dome', rim=True),
          p('legL', pl, R(33, 66, 43, 78), mode='bevel', W=1), p('legR', pl, R(53, 66, 63, 78), mode='bevel', W=1)]
    P_ += [p('hump', pl, O(21, 24, 75, 58), mode='dome', rim=True, bias=-0.25),
           p('vest', K.LEATHER, P((32, 52), (64, 52), (62, 72), (34, 72)), mode='dome', rim=True),
           p('vest.rivets.mark', IRONR[3:4] * 5, U(R(38, 56, 39, 57), R(57, 56, 58, 57), R(42, 66, 43, 67), R(53, 66, 54, 67)), mode='paint'),
           p('loin', REDC, P((38, 70), (58, 70), (56, 82), (48, 78), (40, 82)), mode='bevel', W=1)]
    A = ((27, 48), (12, 55), (19, 64))
    B = J['B']
    if kit == 'hand':
        B = ((69, 48), (84, 58), (72, 70))
    elif kit == 'shield':
        A = ((27, 48), (9, 60), (11, 46)); B = ((69, 48), (84, 58), (74, 66))
    elif kit == 'paired':
        A = ((27, 48), (11, 55), (16, 66)); B = ((69, 48), (85, 55), (80, 66))
    else:
        A = ((27, 48), (14, 62), (30, 72)); B = ((69, 48), (85, 68), (64, 82))
    ua = limb(pl, None, *A, w_up=10, w_fore=9, hand=pl, tag='A', cuff_on=False)
    ub = limb(pl, None, *B, w_up=10, w_fore=9, hand=pl, tag='B', cuff_on=False, show_hand=(kit != 'shield'))
    P_ += [ua[0], ub[0]]
    for side, cx in (('L', 27), ('R', 69)):
        P_ += [p(f'pad{side}', IRONR, ell(cx, 46, 13, 10), mode='dome', rim=True),
               p(f'pad{side}.spk', IRONR, U(P((cx - 7, 38), (cx - 5, 28), (cx - 2, 38)), P((cx + 1, 38), (cx + 4, 28), (cx + 7, 38))), mode='bevel', W=1, rim=True)]
    P_ += ua[1:] + ub[1:]
    wA = (A[2], (5, 8)) if kit == 'shield' else (A[2], (A[2][0] - 9, A[2][1] + 30))
    if kit in ('hand', 'shield'):
        P_ += V1.choppa_parts(*wA, False)
    elif kit == 'paired':
        P_ += V1.choppa_parts(*wA, False) + renamed(V1.choppa_parts(B[2], (B[2][0] + 9, B[2][1] + 30), True), 'M')
    else:
        P_ += V1.great_axe((90, 90), (10, 66), ramp=IRONR, trim=K.BRASS, shaft=K.LEATHER, big=1.4, flip=True)
    P_ += [q for q in ua if q['name'].startswith(('hand', 'thumb'))]
    if kit in ('paired', 'great'):
        P_ += [q for q in ub if q['name'].startswith(('hand', 'thumb'))]
    elif kit == 'hand':
        P_ += [q for q in ub if q['name'].startswith(('hand', 'thumb'))]
    P_ += [p('earL', pl, P((40, 47), (30, 42), (37, 54)), mode='bevel', W=1, rim=True), p('earR', pl, P((56, 47), (66, 42), (59, 54)), mode='bevel', W=1, rim=True),
           p('head', pl, O(39, 39, 57, 58), mode='dome', rim=True, bias=0.1),
           p('jaw', pl, O(41, 52, 55, 64), mode='dome', rim=True),
           p('brow', K.DARKV, R(41, 47, 55, 48), mode='bevel', W=1),
           p('eyes.mark', K.EYE, U(R(43, 49, 44, 50), R(52, 49, 53, 50)), mode='paint'),
           p('tuskL', K.BONE, P((43, 58), (41, 52), (45, 54)), mode='bevel', W=1, rim=True), p('tuskR', K.BONE, P((53, 58), (55, 52), (51, 54)), mode='bevel', W=1, rim=True)]
    if head == 'mohawk':
        P_.append(p('mohawk', K.BLACK, P((47, 36), (49, 36), (50, 44), (46, 44)), mode='bevel', W=1))
    P_ += []
    if kit == 'shield':
        P_ += tilted_shield('plank', (76, 66), 12, K.WOOD, IRONR, [(0x0c, 0x08, 0x08)] * 5, 'glyph', size=0.95)
    return P_


def orc_tok(kit, head='mohawk'):
    return token(orc(kit, head), shadow_box=(48, 74, 26, 11))


if __name__ == '__main__' and len(sys.argv) > 1 and sys.argv[1] != 'sheet':
    names = sys.argv[1:]
    sh = Image.new('RGB', (4 * 300, 300 * len(names)), FELT)
    for r, n in enumerate(names):
        for i, k in enumerate(('hand', 'shield', 'great', 'paired')):
            im = globals()[n + '_tok'](k).resize((288, 288), Image.NEAREST)
            sh.paste(im, (i * 300 + 6, r * 300 + 6), im)
    sh.save(os.path.join(HERE, 'previews', 'o.png'))


def paste_tok(sheet, tok, xy, size=288):
    bg = Image.new('RGBA', (size, size), FELT + (255,))
    bg.alpha_composite(tok.resize((size, size), Image.NEAREST))
    sheet.paste(bg.convert('RGB'), xy)


def main():
    units = [
        ('CHAOS WARRIOR', chaos_tok, ['bull', 'ram', 'crest'], V1.chaos_tok, ['fullplatehumanswordandsheild', 'halfdragonhalfhumanwith2handedhammer']),
        ('DWARF WARRIOR', dwarf_tok, ['round', 'cone', 'mohawk'], V1.dwarf_tok, ['dwarf 2 axes', 'humanfightersword and sheild']),
        ('ORC BOY', orc_tok, ['mohawk', 'bare'], V1.orc_tok, ['orcswordandsheild', 'orcwarrioraxe'])]
    W = 1700
    sheet = Image.new('RGB', (W, 4600), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((20, 12), 'TOKENS round 2: the orc camera for everyone, readable anatomy (bent elbows, hands), tilted rim-banded shields, hands never through shields', font=BIG, fill=(255, 255, 255))
    y = 50
    for name, fn, heads, old, refs in units:
        d.text((20, y), name, font=BIG, fill=(255, 220, 120))
        y += 30
        for i, k in enumerate(('hand', 'shield', 'great', 'paired')):
            d.text((20 + i * 300, y), k.upper(), font=FONT, fill=(235, 235, 235))
            paste_tok(sheet, fn(k), (20 + i * 300, y + 20))
        d.text((1240, y), 'previous round (shield kit)', font=FONT, fill=(200, 200, 200))
        paste_tok(sheet, old('shield'), (1240, y + 20))
        y += 320
        x = 20
        for r in refs:
            im = Image.open(os.path.join(HERE, 'token-ideas', r + '-96.png')).convert('RGBA')
            d.text((x, y), 'ref: ' + r[:26], font=FONT, fill=(255, 230, 120))
            paste_tok(sheet, im, (x, y + 20))
            x += 300
        for h in heads:
            d.text((x, y), 'head: ' + h + ' (shield kit)', font=FONT, fill=(235, 235, 235))
            paste_tok(sheet, fn('shield', h), (x, y + 20), 288 if x + 288 <= W else 240)
            x += 300
            if x + 288 > W:
                break
        y += 320
        t = fn('shield')
        reg1 = regiment(t)
        reg2 = regiment(t, scale=2)
        d.text((20, y), f'{name}: 5x3 shield kit, bases 64 px apart (1x, 2x); table size (a base = 13 px) and 6x', font=FONT, fill=(235, 235, 235))
        sheet.paste(reg1.convert('RGB'), (20, y + 20))
        sheet.paste(reg2.convert('RGB'), (20 + reg1.width + 20, y + 20))
        sm = regiment(t)
        sm = sm.resize((int(sm.width * 13 / 64), int(sm.height * 13 / 64)), Image.BOX)
        xx = 20 + reg1.width + 20 + reg2.width + 20
        if xx + sm.width * 6 > W:
            xx = 20
            y += reg2.height + 40
            sheet.paste(sm.convert('RGB'), (xx, y + 20))
            sheet.paste(sm.resize((sm.width * 6, sm.height * 6), Image.NEAREST).convert('RGB'), (xx + 100, y + 20))
            y += sm.height * 6 + 50
        else:
            sheet.paste(sm.convert('RGB'), (xx, y + 20))
            sheet.paste(sm.resize((sm.width * 6, sm.height * 6), Image.NEAREST).convert('RGB'), (xx, y + 60))
            y += reg2.height + 50
    sheet = sheet.crop((0, 0, W, y + 20))
    out = os.path.join(PUB, 'tow-token-units-2.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-token-units-2.png'))
    print(sheet.size)


if __name__ == '__main__' and len(sys.argv) == 1:
    main()
