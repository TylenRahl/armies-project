# TOKENS ROUND 4: more experimental designs.
# Same pipeline as tow_token_svg.py (vector illustration -> token_convert.py), new designs.
# His notes on round 3: the two-handed club held LOW ACROSS THE FRONT (orc 13) is the right place
# for every two-handed weapon; the halberd held diagonally through the body is wrong.
# My notes on round 3, fixed here:
#   - Chaos helm + two dome pads read as three balls -> pads are now stacked plates (lames) fanning
#     down the arm, and the helm is a contrasting metal, bigger, set forward
#   - black plate too dark to read -> lifted black
#   - helmets hiding the orc face -> helms now cap only the top of the skull
#
#   python3 tools/art/tow_token_svg4.py svg   ; tools/art/token-svg/shot.sh tools/art/token-svg-4
#   python3 tools/art/tow_token_svg4.py sheet -> previews/tow-token-radical-4.png
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, local, ang, limb, fist, arm, legs, torso,
                           haft, axe_head, cleaver, sword, flail, spear, club, claw, round_shield, shape_shield,
                           banner_pole, chain, star8, orc_head, INK, IW,
                           STEEL, GOLD, BRASS, RED, METAL, RUST, WOOD, LEATH, FUR, BONE, GREEN, DGREEN,
                           SKINP, NURG, TZE, SLA, KHO, CHECK, IRON, YEL, BLUEC, PAINT)

BLACK2 = pal('#4a4d5c', '#22242c', '#8d93a8')
SILVER = pal('#b8c0c8', '#6a737c', '#f2f6f8')
DSTEEL = pal('#56627a', '#2c3342', '#93a3c0')
PINK = pal('#d65bb0', '#7d2766', '#f6a2dc')
FLAME = pal('#3c8de0', '#1b4b8c', '#9fe0ff')
BONE2 = pal('#e6dcb8', '#a39466', '#fffbe8')
OGREEN = pal('#5f8f35', '#37571b', '#94c257')

# the two-handed grip chosen from round 3 (orc 13): both hands low in front of the belly
RH, LH = (146, 282), (256, 272)


def front_arms(a, skin, fore=None, gaunt=None, hand=None, w=(46, 36, 30), sh=((128, 194), (272, 194))):
    hand = hand or skin
    arm(a, sh[0], (102, 250), RH, skin, fore or skin, hand, w=w, gaunt=gaunt)
    arm(a, sh[1], (300, 246), LH, skin, fore or skin, hand, w=w, gaunt=gaunt)


def lames(a, S_, side, p, trim, n=3, big=1.0):
    """Shoulder armour as stacked plates fanning out and down the arm, the top plate drawn last."""
    for i in reversed(range(n)):
        cx = S_[0] + side * (6 + i * 13) * big
        cy = S_[1] + (i * 15 - 6) * big
        rx = (44 - i * 7) * big
        ry = (30 - i * 3) * big
        rot = side * (18 + i * 6)
        if trim:
            a.blob(ell(cx, cy, rx, ry, 14, rot, sq=0.15), trim['b'], trim['d'], trim['l'])
            a.blob(ell(cx - 1, cy - 3, rx - 6, ry - 6, 14, rot, sq=0.15), p['b'], p['d'], p['l'], ink=3)
        else:
            a.blob(ell(cx, cy, rx, ry, 14, rot, sq=0.15), p['b'], p['d'], p['l'])


def helm(a, C, r, p, style='horns', trim=GOLD, horn=BONE, eye='#ff3b1f'):
    """Chaos helm in a CONTRASTING metal, set forward of the shoulders. Top-down: dome + visor lip at the front."""
    x, y = C
    if style in ('horns', 'bighorns'):
        k = 1.25 if style == 'bighorns' else 1.0
        for s in (-1, 1):
            a.blob([(x + s * r * 0.6, y - r * 0.2), (x + s * r * 1.35 * k, y - r * 0.5), (x + s * r * 1.75 * k, y - r * 1.2 * k, 1),
                    (x + s * r * 1.3 * k, y - r * 0.8), (x + s * r * 0.8, y + r * 0.25)], horn['b'], horn['d'], horn['l'])
    if style == 'onehorn':
        a.blob([(x - r * 0.15, y - r * 0.3), (x - r * 0.25, y - r * 1.2), (x + r * 0.1, y - r * 1.9, 1), (x + r * 0.25, y - r * 1.0),
                (x + r * 0.2, y - r * 0.2)], horn['b'], horn['d'], horn['l'])
    if style == 'wings':
        for s in (-1, 1):
            a.blob([(x + s * r * 0.7, y), (x + s * r * 1.5, y - r * 0.4, 1), (x + s * r * 1.3, y - r * 0.1), (x + s * r * 1.7, y + r * 0.1, 1),
                    (x + s * r * 0.9, y + r * 0.35)], trim['b'], trim['d'], trim['l'])
    # visor lip jutting forward, dark slit
    a.blob([(x - r * 0.8, y + r * 0.2), (x, y + r * 1.15, 1), (x + r * 0.8, y + r * 0.2)], p['d'], '#0d0e12', None)
    a.blob(ell(x, y, r, r * 0.92, 16), p['b'], p['d'], p['l'])
    a.line([(x - r * 0.45, y + r * 0.62), (x - r * 0.08, y + r * 0.72)], 4, eye)
    a.line([(x + r * 0.08, y + r * 0.72), (x + r * 0.45, y + r * 0.62)], 4, eye)
    a.line([(x, y - r * 0.9), (x, y + r * 0.5)], 7, trim['b'])
    a.line([(x - 2, y - r * 0.82), (x - 2, y + r * 0.3)], 2.5, trim['l'])
    if style == 'crest':
        a.blob([(x - 9, y + r * 0.2), (x - r * 0.9, y - r * 1.45, 1), (x - r * 0.3, y - r * 1.15), (x, y - r * 1.75, 1),
                (x + r * 0.3, y - r * 1.15), (x + r * 0.9, y - r * 1.45, 1), (x + 9, y + r * 0.2)], trim['b'], trim['d'], trim['l'])
    if style == 'plume':
        a.blob([(x - 10, y - r * 0.4), (x - r * 0.55, y - r * 1.4), (x - r * 0.1, y - r * 2.3), (x + r * 0.55, y - r * 2.6, 1),
                (x + r * 0.45, y - r * 1.6), (x + 12, y - r * 0.4)], PINK['b'], PINK['d'], PINK['l'])


def fur_collar(a, C, rx, ry, p=FUR):
    pts = []
    for i in range(22):
        t = 2 * math.pi * i / 22
        k = 1.0 if i % 2 else 0.8
        pts.append((C[0] + math.cos(t) * rx * k, C[1] + math.sin(t) * ry * k, i % 2))
    a.blob(pts, p['b'], p['d'], p['l'])


def tabard(a, cloth, top=246, x0=176, x1=224, low=314, trim=None):
    a.blob([(x0, top), (x1, top), (x1 + 4, low - 16), (200, low, 1), (x0 - 4, low - 16)], cloth['b'], cloth['d'], cloth['l'])
    if trim:
        a.line([(x0 + 4, low - 22), (200, low - 8), (x1 - 4, low - 22)], 5, trim['b'])


def belt(a, y=246, w=80, p=LEATH, buckle=GOLD):
    a.tube([(200 - w, y - 4), (200, y + 6), (200 + w, y - 4)], 12, p['b'], p['d'], smoothc=True)
    a.blob(ell(200, y + 6, 11, 9, 10, sq=0.4), buckle['b'], buckle['d'], buckle['l'], ink=4)


def skull(a, x, y, r=10, p=BONE2):
    a.blob(ell(x, y, r, r * 0.95, 10), p['b'], p['d'], p['l'], ink=3)
    a.dot(x - r * 0.38, y + r * 0.15, r * 0.24, INK); a.dot(x + r * 0.38, y + r * 0.15, r * 0.24, INK)


def cape(a, pts, p, ink=IW):
    a.blob(pts, p['b'], p['d'], p['l'], hl=0.3, ink=ink)


def great_axe_front(a, p=METAL, wood=WOOD, size=1.2, double=True):
    """Two-handed axe low across the front, head out past the left hand (image-right)."""
    u = unit(V(RH, LH))
    A = add(RH, u, -58); B = add(LH, u, 82)
    haft(a, A, B, 14, wood, wraps=(0.12,))
    # blade faces forward (down the picture), back spike up
    axe_head(a, add(B, u, -16), u, 1, size, p)
    if double:
        axe_head(a, add(B, u, -16), u, -1, size * 0.7, p)
    a.blob([add(add(B, u, 6), perp(u), 7), (*add(B, u, 32), 1), add(add(B, u, 6), perp(u), -7)], p['b'], p['d'], p['l'], shade=0.5)


def halberd_front(a, p=METAL):
    """Halberd low across the front: long haft, axe blade forward, spike out to the side."""
    u = unit(V(RH, LH))
    A = add(RH, u, -78); B = add(LH, u, 110)
    haft(a, A, B, 12, WOOD, wraps=(0.4, 0.62))
    axe_head(a, add(B, u, -22), u, 1, 0.95, p, beard=1)
    f = local(B, u, 1)
    a.blob([f(-30, -6), (*f(-26, -32), 1), f(-14, -6)], p['b'], p['d'], None, shade=0.5)
    a.blob([f(-4, -7), (*f(44, 0), 1), f(-4, 7)], p['b'], p['d'], p['l'])


def hammer_front(a, p=IRON, head=GOLD):
    u = unit(V(RH, LH))
    A = add(RH, u, -50); B = add(LH, u, 70)
    haft(a, A, B, 14, WOOD, wraps=(0.15, 0.7))
    f = local(B, u, 1)
    a.blob([(*f(-30, -34), 1), (*f(14, -34), 1), (*f(14, 34), 1), (*f(-30, 34), 1)], p['b'], p['d'], p['l'], sharp=True)
    a.blob([(*f(-34, -38), 1), (*f(18, -38), 1), (*f(18, -26), 1), (*f(-34, -26), 1)], head['b'], head['d'], head['l'], sharp=True, ink=4)
    a.blob([(*f(-34, 26), 1), (*f(18, 26), 1), (*f(18, 38), 1), (*f(-34, 38), 1)], head['b'], head['d'], head['l'], sharp=True, ink=4)


def great_choppa_front(a, p=METAL):
    u = unit(V(RH, LH))
    A = add(RH, u, -50); B = add(LH, u, 20)
    haft(a, A, B, 14, WOOD, wraps=(0.2,))
    f = local(B, u, 1)
    pts = [(*f(-6, -14), 1), (*f(96, -26), 1), (*f(116, 4), 1), (*f(104, 42), 1), f(76, 46), (*f(66, 36), 1), f(56, 48), f(20, 38), (*f(-6, 22), 1)]
    a.blob(pts, p['b'], p['d'], p['l'])
    a.line([f(6, -10), f(92, -22)], 3.5, p['l'])
    for t in (24, 52):
        a.dot(*f(t, 6), 4, p['d'], ink=2)


def orc_cap(a, C, r, p, style='horned', horn=BONE):
    """An orc helmet that caps ONLY the top/back of the skull: brow, eyes, jaw and tusks stay visible."""
    x, y = C
    if style == 'horned':
        for s in (-1, 1):
            a.blob([(x + s * r * 0.55, y - r * 0.35), (x + s * r * 1.3, y - r * 0.85), (x + s * r * 1.45, y - r * 1.55, 1),
                    (x + s * r * 1.05, y - r * 0.95), (x + s * r * 0.6, y - r * 0.05)], horn['b'], horn['d'], horn['l'])
    if style == 'boar':
        for s in (-1, 1):
            a.blob([(x + s * r * 0.5, y - r * 0.1), (x + s * r * 1.05, y - r * 0.45), (x + s * r * 1.2, y - r * 1.05, 1),
                    (x + s * r * 0.8, y - r * 0.55), (x + s * r * 0.35, y + r * 0.05)], BONE['b'], BONE['d'], BONE['l'])
    a.blob([(x - r * 0.88, y - r * 0.05), (x - r * 0.75, y - r * 0.6), (x, y - r * 0.92), (x + r * 0.75, y - r * 0.6),
            (x + r * 0.88, y - r * 0.05), (x + r * 0.4, y + r * 0.12), (x, y + r * 0.08), (x - r * 0.4, y + r * 0.12)], p['b'], p['d'], p['l'])
    for s in (-1, 0, 1):
        a.dot(x + s * r * 0.42, y - r * 0.3 - (0 if s else r * 0.12), 3.5, p['l'], ink=2)


def bow_front(a, wood=WOOD):
    # the bow held out in front (down the picture) seen from above: a curved stave across the front
    ends = [(132, 300), (268, 300)]
    a.tube([ends[0], (200, 330), ends[1]], 11, wood['b'], wood['d'], wood['l'], smoothc=True)
    a.line([ends[0], (190, 262), ends[1]], 2.5, '#e8e2d0')
    a.tube([(192, 262), (200, 352)], 5, WOOD['l'], WOOD['d'])
    a.blob([(194, 350), (200, 372, 1), (206, 350)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
    for dx in (-6, 6):
        a.line([(194, 266), (194 + dx, 254)], 4, '#d23a2a')


# ================================================================ CHAOS WARRIORS
def chaos_body(a, plate, legs_p=None, belly=None, w=78):
    legs(a, (168, 298), (234, 298), legs_p or plate, BLACK2)
    torso(a, 200, 205, w, 60, plate, belly=belly)


def k1():
    """Great axe low across the front, stacked shoulder plates, silver horned helm."""
    a = Art(); a.shadow()
    chaos_body(a, BLACK2)
    front_arms(a, BLACK2, gaunt=GOLD, hand=BLACK2, w=(40, 32, 26), sh=((132, 194), (268, 194)))
    fist(a, RH, 18, BLACK2, (0, 1)); great_axe_front(a); fist(a, LH, 18, BLACK2, (0, 1))
    lames(a, (134, 186), -1, BLACK2, GOLD); lames(a, (266, 186), 1, BLACK2, GOLD)
    helm(a, (200, 182), 44, SILVER, 'horns')
    return a


def k2():
    """Halberd low across the front, blade forward, spike out to the side."""
    a = Art(); a.shadow(205, 225, 140, 104)
    chaos_body(a, DSTEEL, belly=RED)
    front_arms(a, DSTEEL, gaunt=BLACK2, hand=BLACK2, w=(40, 32, 26), sh=((132, 194), (268, 194)))
    fist(a, RH, 18, BLACK2, (0, 1)); halberd_front(a); fist(a, LH, 18, BLACK2, (0, 1))
    lames(a, (134, 186), -1, DSTEEL, BLACK2); lames(a, (266, 186), 1, DSTEEL, BLACK2)
    helm(a, (200, 182), 42, BLACK2, 'wings', SILVER)
    return a


def k3():
    """Fur collar, red tabard, skull trophies on the belt, sword and round shield."""
    a = Art(); a.shadow()
    chaos_body(a, BLACK2)
    tabard(a, RED, trim=GOLD)
    belt(a)
    for x in (160, 236):
        skull(a, x, 254)
    arm(a, (132, 194), (90, 226), (84, 272), BLACK2, BLACK2, BLACK2, w=(40, 32, 26), gaunt=GOLD)
    sword(a, (84, 272), unit((-0.3, 1)), 112)
    fist(a, (84, 272), 18, BLACK2, (0, 1))
    arm(a, (268, 194), (304, 238), (270, 270), BLACK2, BLACK2, BLACK2, w=(40, 32, 26))
    round_shield(a, (284, 274), 56, -20, RED, GOLD, GOLD, squash=0.6, emblem=lambda C, r, rot, sq: star8(a, C, r * 0.6, sq, rot))
    fur_collar(a, (200, 176), 84, 50)
    lames(a, (134, 186), -1, BLACK2, GOLD, n=2); lames(a, (266, 186), 1, BLACK2, GOLD, n=2)
    helm(a, (200, 184), 42, SILVER, 'bighorns')
    return a


def k4():
    """Flail and kite shield, chain wrapped round the body, gold helm."""
    a = Art(); a.shadow(200, 225, 140, 110)
    chaos_body(a, DSTEEL)
    chain(a, [(140, 160), (200, 226), (262, 262)], METAL, 6)
    arm(a, (132, 194), (90, 220), (72, 180), DSTEEL, DSTEEL, BLACK2, w=(40, 32, 26), gaunt=BLACK2)
    flail(a, (72, 180), unit((-0.2, -1)), [(64, 104), (40, 80)], (40, 52))
    fist(a, (72, 180), 18, BLACK2, (0, -1))
    arm(a, (268, 194), (304, 240), (268, 270), DSTEEL, DSTEEL, BLACK2, w=(40, 32, 26))
    shape_shield(a, [(236, 226), (282, 216), (326, 230), (322, 280), (284, 340, 1), (248, 284)], BLACK2, GOLD)
    a.line([(282, 236), (284, 318)], 5, RED['l']); a.line([(258, 258), (308, 258)], 5, RED['l'])
    lames(a, (134, 186), -1, DSTEEL, GOLD); lames(a, (266, 186), 1, DSTEEL, GOLD)
    helm(a, (200, 182), 42, GOLD, 'horns', BLACK2, BLACK2)
    return a


def k5():
    """Paired axes held low and forward, both blades out to the sides."""
    a = Art(); a.shadow()
    chaos_body(a, BLACK2, belly=GOLD)
    arm(a, (132, 194), (92, 240), (112, 286), BLACK2, BLACK2, BLACK2, w=(40, 32, 26), gaunt=GOLD)
    arm(a, (268, 194), (308, 240), (288, 286), BLACK2, BLACK2, BLACK2, w=(40, 32, 26), gaunt=GOLD)
    for H, side, d in (((112, 286), 1, (-0.25, 1)), ((288, 286), -1, (0.25, 1))):
        u = unit(d)
        haft(a, add(H, u, -24), add(H, u, 66), 11)
        axe_head(a, add(H, u, 52), u, side, 0.8)
        fist(a, H, 18, BLACK2, (0, 1))
    lames(a, (134, 186), -1, BLACK2, GOLD); lames(a, (266, 186), 1, BLACK2, GOLD)
    helm(a, (200, 182), 42, BRASS, 'bighorns', BLACK2)
    return a


def k6():
    """Khorne berserker: axe raised high to the side (clear of the head), brass skull helm."""
    a = Art(); a.shadow(205, 228, 135, 108)
    legs(a, (160, 302), (244, 256), KHO, BRASS, hipL=(176, 236), hipR=(226, 226), w=36)
    torso(a, 200, 205, 78, 60, KHO, belly=BRASS)
    arm(a, (130, 190), (82, 152), (64, 100), KHO, KHO, BRASS, w=(40, 32, 26), gaunt=BRASS)
    haft(a, (64, 128), (64, 34), 11, IRON)
    axe_head(a, (64, 48), (0, -1), -1, 1.0, METAL, chain=True)
    fist(a, (64, 100), 18, BRASS, (0, -1))
    arm(a, (270, 194), (316, 240), (290, 286), KHO, KHO, BRASS, w=(40, 32, 26), gaunt=BRASS)
    for x, y in ((242, 262), (262, 248)):
        skull(a, x, y, 9)
    lames(a, (134, 186), -1, KHO, BRASS); lames(a, (266, 186), 1, KHO, BRASS)
    helm(a, (200, 182), 42, BRASS, 'horns', KHO, BRASS)
    return a


def k7():
    """Nurgle: one great horn, bloated belly under a rotten tabard, rusty great axe across the front."""
    a = Art(); a.shadow(200, 228, 140, 112)
    legs(a, (164, 300), (236, 300), NURG, RUST, w=38)
    torso(a, 200, 212, 92, 70, RUST, belly=NURG, sq=0.05)
    tabard(a, pal('#8e8a52', '#4f4c22', '#c5c088'), top=262, low=322)
    for x, y in ((160, 236), (240, 240)):
        a.blob(ell(x, y, 9, 7), '#c9c55a', '#7f7b2a', '#f1ee9c', ink=3)
    front_arms(a, NURG, gaunt=RUST, hand=RUST, w=(44, 34, 28), sh=((122, 198), (278, 198)))
    fist(a, RH, 19, RUST, (0, 1)); great_axe_front(a, RUST, WOOD, 1.15, double=False); fist(a, LH, 19, RUST, (0, 1))
    lames(a, (128, 190), -1, RUST, None, n=2, big=1.1); lames(a, (272, 190), 1, RUST, None, n=2, big=1.1)
    helm(a, (200, 186), 42, NURG, 'onehorn', RUST, BONE, '#c6ff3a')
    for x, y in ((60, 80), (78, 66), (330, 90), (318, 72), (345, 110), (90, 340), (70, 352)):
        a.dot(x, y, 4, INK); a.line([(x - 5, y - 4), (x + 5, y - 4)], 2, '#888')
    return a


def k8():
    """Tzeentch: flame cape, glaive low across the front, crested gold helm."""
    a = Art(); a.shadow(200, 225, 140, 110)
    cape(a, [(128, 176), (200, 140), (272, 176), (310, 120, 1), (282, 110), (300, 54, 1), (256, 86), (238, 30, 1), (212, 76),
             (190, 24, 1), (170, 80), (140, 40, 1), (138, 98), (96, 80, 1), (112, 132)], FLAME)
    chaos_body(a, TZE)
    front_arms(a, TZE, gaunt=GOLD, hand=GOLD, w=(40, 32, 26), sh=((132, 194), (268, 194)))
    fist(a, RH, 18, GOLD, (0, 1))
    u = unit(V(RH, LH))
    haft(a, add(RH, u, -50), add(LH, u, 50), 11, pal('#2a2a40', '#121220', '#55557a'))
    sword(a, add(LH, u, 44), u, 92, METAL, curved=0.8, guard=GOLD, w=10)
    fist(a, LH, 18, GOLD, (0, 1))
    lames(a, (134, 186), -1, TZE, GOLD); lames(a, (266, 186), 1, TZE, GOLD)
    helm(a, (200, 182), 40, GOLD, 'crest', TZE, eye='#3dfcff')
    return a


def k9():
    """Slaanesh: long plume, whip-blade out to the side, buckler, silver and pink."""
    a = Art(); a.shadow(200, 225, 140, 100)
    legs(a, (180, 302), (222, 276), SLA, BLACK2, w=28)
    torso(a, 200, 205, 62, 54, SLA)
    arm(a, (146, 192), (98, 214), (66, 252), SLA, SLA, SILVER, w=(30, 24, 20), gaunt=SILVER)
    sword(a, (66, 252), unit((-0.55, 0.85)), 120, METAL, curved=0.5, guard=PINK)
    fist(a, (66, 252), 14, SILVER, (0, 1))
    arm(a, (254, 192), (292, 230), (266, 262), SLA, SLA, SILVER, w=(30, 24, 20))
    round_shield(a, (274, 262), 34, 10, PINK, SILVER, SILVER, squash=0.7)
    lames(a, (150, 184), -1, SLA, SILVER, n=2, big=0.8); lames(a, (250, 184), 1, SLA, SILVER, n=2, big=0.8)
    helm(a, (200, 180), 36, SILVER, 'plume', SLA, eye='#ff6ad5')
    return a


def k10():
    """Two-handed hammer low across the front, heavy pauldrons, bright silver plate."""
    a = Art(); a.shadow()
    chaos_body(a, SILVER, legs_p=BLACK2, belly=BLACK2)
    front_arms(a, SILVER, gaunt=BLACK2, hand=BLACK2, w=(40, 32, 26), sh=((132, 194), (268, 194)))
    fist(a, RH, 18, BLACK2, (0, 1)); hammer_front(a); fist(a, LH, 18, BLACK2, (0, 1))
    lames(a, (134, 186), -1, SILVER, BLACK2, big=1.1); lames(a, (266, 186), 1, SILVER, BLACK2, big=1.1)
    helm(a, (200, 182), 42, BLACK2, 'bighorns', GOLD, BLACK2)
    return a


def k11():
    """Champion: sword raised to the side, spiked cape, skull trophy rack on the back."""
    a = Art(); a.shadow(205, 225, 140, 110)
    haft(a, (214, 176), (230, 40), 9, WOOD)
    haft(a, (186, 70), (270, 58), 8, WOOD)
    for x, y in ((196, 80), (226, 76), (258, 72)):
        skull(a, x, y + 10, 12)
    cape(a, [(126, 178), (200, 150), (274, 178), (296, 250, 1), (264, 230), (250, 270, 1), (226, 240), (200, 280, 1), (174, 240),
             (150, 270, 1), (136, 230), (104, 250, 1)], RED)
    chaos_body(a, BLACK2)
    arm(a, (132, 194), (82, 168), (60, 116), BLACK2, BLACK2, BLACK2, w=(40, 32, 26), gaunt=GOLD)
    sword(a, (60, 116), unit((0.15, -1)), 108)
    fist(a, (60, 116), 18, BLACK2, (0, -1))
    arm(a, (268, 194), (310, 238), (290, 282), BLACK2, BLACK2, BLACK2, w=(40, 32, 26), gaunt=GOLD)
    lames(a, (134, 186), -1, BLACK2, GOLD); lames(a, (266, 186), 1, BLACK2, GOLD)
    helm(a, (200, 184), 42, GOLD, 'horns', BLACK2)
    return a


def k12():
    """Shield forward, hand axe held low and back, horned black helm on steel plate."""
    a = Art(); a.shadow()
    chaos_body(a, DSTEEL)
    arm(a, (132, 194), (90, 238), (96, 286), DSTEEL, DSTEEL, BLACK2, w=(40, 32, 26), gaunt=BLACK2)
    haft(a, (102, 262), (84, 352), 11)
    axe_head(a, (88, 338), unit((-0.2, 1)), 1, 0.95)
    fist(a, (96, 286), 18, BLACK2, (0, 1))
    arm(a, (268, 194), (290, 252), (236, 290), DSTEEL, DSTEEL, BLACK2, w=(40, 32, 26))
    round_shield(a, (236, 302), 64, 0, BLACK2, SILVER, SILVER, squash=0.5,
                 emblem=lambda C, r, rot, sq: star8(a, C, r * 0.62, sq, rot))
    lames(a, (134, 186), -1, DSTEEL, BLACK2); lames(a, (266, 186), 1, DSTEEL, BLACK2)
    helm(a, (200, 180), 42, BLACK2, 'bighorns', SILVER)
    return a


def k13():
    """Mutant: tentacle arm and a great axe in the other, fur collar, one horn."""
    a = Art(); a.shadow()
    MUT = pal('#8b4a6e', '#4b1f3a', '#c27fa4')
    chaos_body(a, BLACK2)
    a.tube([(272, 200), (330, 228), (346, 280), (320, 318), (290, 320)], 30, MUT['b'], MUT['d'], MUT['l'], smoothc=True)
    a.tube([(320, 318), (290, 320), (276, 304)], 18, MUT['b'], MUT['d'], MUT['l'], smoothc=True)
    for x, y in ((334, 240), (344, 268), (330, 300)):
        a.blob(ell(x, y, 6, 5), '#e3a0c6', MUT['d'], None, ink=2)
    arm(a, (132, 194), (90, 226), (70, 180), BLACK2, BLACK2, BLACK2, w=(40, 32, 26), gaunt=GOLD)
    haft(a, (76, 206), (60, 90), 12)
    axe_head(a, (62, 104), unit((-0.13, -1)), -1, 1.15)
    fist(a, (70, 180), 18, BLACK2, (0, -1))
    fur_collar(a, (200, 176), 80, 46)
    lames(a, (134, 186), -1, BLACK2, GOLD); lames(a, (266, 186), 1, MUT, None, n=2)
    helm(a, (200, 184), 42, SILVER, 'onehorn', GOLD, MUT)
    return a


# ================================================================ ORC BOYZ
def orc_body(a, skin, belly=LEATH, legs_p=LEATH, w=80):
    legs(a, (168, 298), (234, 298), legs_p, legs_p, w=38)
    torso(a, 200, 208, w, 62, skin, belly=belly)


def p1():
    """Great choppa low across the front, mohawk, fur shoulders."""
    a = Art(); a.shadow()
    orc_body(a, GREEN)
    front_arms(a, GREEN, gaunt=LEATH)
    fist(a, RH, 21, GREEN, (0, 1)); great_choppa_front(a); fist(a, LH, 21, GREEN, (0, 1))
    a.blob(ell(130, 184, 34, 28), FUR['b'], FUR['d'], FUR['l']); a.blob(ell(270, 184, 34, 28), FUR['b'], FUR['d'], FUR['l'])
    orc_head(a, (200, 180), 46, GREEN, 'mohawk', jaw_open=True)
    return a


def p2():
    """Spiked club across the front (the chosen one), horned cap, face showing."""
    a = Art(); a.shadow()
    orc_body(a, GREEN, belly=RED)
    front_arms(a, GREEN, gaunt=IRON)
    fist(a, RH, 21, GREEN, (0, 1)); club(a, RH, unit(V(RH, LH)), 196); fist(a, LH, 21, GREEN, (0, 1))
    a.blob(ell(130, 184, 34, 28), IRON['b'], IRON['d'], IRON['l']); a.blob(ell(270, 184, 34, 28), IRON['b'], IRON['d'], IRON['l'])
    orc_head(a, (200, 182), 46, GREEN)
    orc_cap(a, (200, 182), 46, IRON, 'horned')
    return a


def p3():
    """Choppa and a red-and-black checked shield."""
    a = Art(); a.shadow()
    orc_body(a, GREEN)
    arm(a, (128, 194), (82, 226), (80, 272), GREEN, GREEN, GREEN, w=(46, 36, 30), gaunt=LEATH)
    cleaver(a, (80, 272), unit((-0.3, 0.95)), 1, 96)
    fist(a, (80, 272), 21, GREEN, (0, 1))
    arm(a, (272, 194), (306, 240), (268, 278), GREEN, GREEN, GREEN, w=(46, 36, 30))

    def checks(C, r, rot, sq):
        for i in range(-2, 3):
            for j in range(-2, 3):
                if (i + j) % 2 == 0 and i * i + j * j <= 5:
                    x = C[0] + i * r * 0.26; y = C[1] + j * r * 0.26 * sq
                    a.raw(f'<rect x="{x - r * 0.13:.1f}" y="{y - r * 0.13 * sq:.1f}" width="{r * 0.26:.1f}" height="{r * 0.26 * sq:.1f}" fill="#141414"/>')
    round_shield(a, (280, 284), 56, 15, RED, IRON, METAL, squash=0.62, emblem=checks)
    a.blob(ell(130, 184, 34, 28), FUR['b'], FUR['d'], FUR['l'])
    orc_head(a, (200, 180), 46, GREEN, 'scar')
    return a


def p4():
    """Boss pole of trophies on the back, choppa raised to the side, roaring."""
    a = Art(); a.shadow(205, 225, 135, 110)
    haft(a, (226, 176), (262, 36), 9, WOOD)
    for x, y in ((240, 110), (250, 78), (258, 48)):
        skull(a, x + 4, y, 11, BONE2)
    a.tube([(262, 36), (290, 30)], 7, RED['b'], RED['d'])
    orc_body(a, DGREEN)
    arm(a, (128, 190), (78, 152), (60, 100), DGREEN, DGREEN, DGREEN, w=(46, 36, 30), gaunt=LEATH)
    cleaver(a, (60, 100), unit((0.3, -1)), -1, 92)
    fist(a, (60, 100), 21, DGREEN, (0, -1))
    arm(a, (272, 194), (316, 240), (290, 286), DGREEN, DGREEN, DGREEN, w=(46, 36, 30))
    a.blob(ell(130, 180, 34, 28), IRON['b'], IRON['d'], IRON['l'])
    orc_head(a, (200, 180), 46, DGREEN, 'bald', jaw_open=True)
    return a


def p5():
    """Arrer boy: bow drawn, held out in front."""
    a = Art(); a.shadow(200, 230, 130, 115)
    orc_body(a, GREEN)
    # quiver on the back
    a.blob(ell(250, 140, 16, 30, 10, 30), LEATH['b'], LEATH['d'], LEATH['l'])
    for dx in (-6, 2, 10):
        a.line([(244 + dx, 116), (256 + dx, 100)], 4, '#d23a2a')
    arm(a, (272, 194), (276, 262), (210, 322), GREEN, GREEN, GREEN, w=(46, 36, 30), gaunt=LEATH)
    arm(a, (128, 194), (128, 250), (184, 262), GREEN, GREEN, GREEN, w=(46, 36, 30))
    bow_front(a)
    fist(a, (210, 322), 20, GREEN, (0, 1)); fist(a, (184, 262), 20, GREEN, (1, 0))
    orc_head(a, (200, 182), 44, GREEN, 'topknot')
    return a


def p6():
    """Spear held overhand out to the side, pointing forward; hide cape."""
    a = Art(); a.shadow()
    cape(a, [(132, 176), (200, 150), (268, 176), (284, 110), (240, 70, 1), (200, 96), (160, 70, 1), (116, 110)], FUR)
    orc_body(a, DGREEN, belly=FUR)
    arm(a, (128, 194), (88, 210), (76, 170), DGREEN, DGREEN, DGREEN, w=(46, 36, 30), gaunt=LEATH)
    spear(a, (82, 110), (68, 378), 11, METAL, WOOD, 46)
    fist(a, (76, 170), 21, DGREEN, (0, -1))
    arm(a, (272, 194), (310, 244), (282, 286), DGREEN, DGREEN, DGREEN, w=(46, 36, 30))
    orc_head(a, (200, 180), 46, DGREEN, 'mohawk')
    return a


def p7():
    """Black Orc with two choppas held low, checked pauldrons."""
    a = Art(); a.shadow()
    orc_body(a, IRON, belly=None, legs_p=IRON, w=86)
    arm(a, (124, 196), (88, 244), (104, 290), DGREEN, DGREEN, DGREEN, w=(48, 38, 30), gaunt=IRON)
    arm(a, (276, 196), (312, 244), (296, 290), DGREEN, DGREEN, DGREEN, w=(48, 38, 30), gaunt=IRON)
    cleaver(a, (104, 290), unit((-0.35, 0.94)), 1, 86)
    cleaver(a, (296, 290), unit((0.35, 0.94)), -1, 86)
    fist(a, (104, 290), 21, DGREEN, (0, 1)); fist(a, (296, 290), 21, DGREEN, (0, 1))
    for C, s in (((128, 182), -1), ((272, 182), 1)):
        a.blob(ell(C[0], C[1], 48, 40), CHECK['b'], CHECK['d'], CHECK['l'])
        for i in range(-2, 3):
            for j in range(-2, 2):
                if (i + j) % 2 == 0 and ((i * 15) / 36) ** 2 + ((j * 15 + 7) / 28) ** 2 < 1:
                    a.raw(f'<rect x="{C[0] + i * 15 - 7}" y="{C[1] + j * 15}" width="15" height="15" fill="#151515" opacity="0.9"/>')
        a.blob(ell(C[0], C[1], 48, 40), 'none', 'none', None)
    orc_head(a, (200, 180), 46, DGREEN)
    orc_cap(a, (200, 180), 46, IRON, 'plain')
    return a


def p8():
    """Savage Orc: two bone clubs, bone necklace, warpaint, feather crest."""
    a = Art(); a.shadow()
    orc_body(a, SKINP, belly=FUR, legs_p=SKINP)
    arm(a, (128, 192), (80, 224), (66, 180), SKINP, SKINP, SKINP, w=(44, 34, 28))
    arm(a, (272, 192), (318, 226), (332, 272), SKINP, SKINP, SKINP, w=(44, 34, 28))
    club(a, (66, 180), unit((-0.25, -1)), 92, bone=True)
    club(a, (332, 272), unit((0.2, 1)), 92, bone=True)
    fist(a, (66, 180), 20, SKINP, (0, -1)); fist(a, (332, 272), 20, SKINP, (0, 1))
    for x, y in ((150, 230), (170, 244), (200, 250), (230, 244), (250, 230)):
        a.blob([(x - 5, y - 6), (x, y + 10, 1), (x + 5, y - 6)], BONE['b'], BONE['d'], None, ink=3)
    a.line([(110, 210), (124, 196)], 5, PAINT); a.line([(286, 210), (300, 224)], 5, PAINT)
    for i, c in enumerate(('#d9442f', '#f2d24b', '#2f6fd0', '#f2d24b', '#d9442f')):
        t = math.radians(-150 + i * 30)
        a.blob([(194, 150), (200 + math.cos(t) * 70 - 8, 150 + math.sin(t) * 70), (200 + math.cos(t) * 92, 150 + math.sin(t) * 92, 1),
                (200 + math.cos(t) * 70 + 8, 150 + math.sin(t) * 70), (206, 150)], c, '#4a2a10', None, ink=4)
    orc_head(a, (200, 178), 46, SKINP, 'bald', jaw_open=True)
    a.line([(172, 194), (228, 194)], 6, PAINT)
    return a


def p9():
    """Big 'Un with a plank shield bound in iron and a heavy choppa."""
    a = Art(); a.shadow()
    orc_body(a, OGREEN, belly=RUST, legs_p=IRON, w=88)
    arm(a, (122, 196), (78, 238), (86, 284), OGREEN, OGREEN, OGREEN, w=(50, 40, 32), gaunt=RUST)
    cleaver(a, (86, 284), unit((-0.4, 0.92)), 1, 106)
    fist(a, (86, 284), 22, OGREEN, (0, 1))
    arm(a, (278, 196), (312, 246), (270, 282), OGREEN, OGREEN, OGREEN, w=(50, 40, 32))
    cx, cy = shape_shield(a, [(226, 244, 1), (334, 236, 1), (340, 330, 1), (232, 340, 1)], WOOD, IRON)
    for x in (258, 286, 312):
        a.line([(x, 248), (x + 2, 330)], 3, WOOD['d'])
    a.line([(232, 300), (336, 292)], 9, IRON['b'])
    pad_ = lambda C: a.blob(ell(C[0], C[1], 44, 36, 14, sq=0.3), RUST['b'], RUST['d'], RUST['l'])
    pad_((124, 184)); pad_((276, 184))
    orc_head(a, (200, 180), 48, OGREEN, 'scar')
    orc_cap(a, (200, 180), 48, RUST, 'boar')
    return a


def p10():
    """Huge spiked pauldron and a chain, great axe low across the front."""
    a = Art(); a.shadow(205, 228, 140, 108)
    orc_body(a, GREEN, belly=YEL, legs_p=BLUEC)
    chain(a, [(126, 168), (196, 214), (262, 252)], METAL, 6)
    front_arms(a, GREEN, gaunt=LEATH)
    fist(a, RH, 21, GREEN, (0, 1)); great_axe_front(a, METAL, WOOD, 1.25); fist(a, LH, 21, GREEN, (0, 1))
    T.pad(a, (286, 190), 58, 48, IRON, RED, -10, spikes=3, spike_col=IRON, trimw=9)
    a.blob(ell(130, 184, 32, 26), LEATH['b'], LEATH['d'], LEATH['l'])
    orc_head(a, (200, 186), 46, GREEN)
    return a


def p11():
    """Fat orc with a back banner of red checks, cleaver and buckler."""
    a = Art(); a.shadow(205, 225, 135, 110)
    haft(a, (230, 170), (246, 30), 9, WOOD)
    pts = [(246, 34), (300, 46), (296, 120), (250, 112)]
    a.blob([(*p, 1) for p in pts], RED['b'], RED['d'], RED['l'], sharp=True)
    for i in range(3):
        for j in range(4):
            if (i + j) % 2 == 0:
                x = 252 + i * 15; y = 42 + j * 18 + i * 3
                a.raw(f'<rect x="{x}" y="{y}" width="14" height="16" fill="#141414" transform="rotate(8 {x} {y})"/>')
    orc_body(a, GREEN, belly=GREEN, w=92)
    arm(a, (120, 196), (80, 236), (90, 282), GREEN, GREEN, GREEN, w=(48, 38, 30), gaunt=LEATH)
    cleaver(a, (90, 282), unit((-0.4, 0.92)), 1, 92)
    fist(a, (90, 282), 21, GREEN, (0, 1))
    arm(a, (280, 196), (314, 244), (282, 282), GREEN, GREEN, GREEN, w=(48, 38, 30))
    round_shield(a, (288, 288), 36, 0, IRON, METAL, METAL, squash=0.7)
    orc_head(a, (200, 184), 46, GREEN, 'topknot', jaw_open=True)
    return a


def p12():
    """Shield-wall orc: big round shield forward, short choppa ready beside it."""
    a = Art(); a.shadow()
    orc_body(a, DGREEN)
    arm(a, (128, 194), (88, 240), (106, 286), DGREEN, DGREEN, DGREEN, w=(46, 36, 30), gaunt=LEATH)
    cleaver(a, (106, 286), unit((-0.15, 1)), 1, 74)
    fist(a, (106, 286), 21, DGREEN, (0, 1))
    arm(a, (272, 194), (292, 252), (232, 292), DGREEN, DGREEN, DGREEN, w=(46, 36, 30))
    round_shield(a, (232, 306), 66, 0, YEL, IRON, METAL, squash=0.5,
                 emblem=lambda C, r, rot, sq: [a.blob([(C[0] - 30, C[1] - 8), (C[0] - 10, C[1] - 18, 1), (C[0] + 10, C[1] - 18, 1), (C[0] + 30, C[1] - 8), (C[0], C[1] + 22, 1)], '#1e1e1e', '#000', None, ink=0)])
    a.blob(ell(130, 184, 34, 28), FUR['b'], FUR['d'], FUR['l'])
    orc_head(a, (200, 180), 46, DGREEN, 'mohawk')
    return a


def p13():
    """Warboss look: horned cap, bosspole skull, two-handed great choppa across the front."""
    a = Art(); a.shadow(205, 225, 140, 110)
    haft(a, (234, 172), (270, 46), 9, WOOD)
    skull(a, 272, 50, 14, BONE2)
    a.line([(262, 64), (282, 100)], 5, RED['b'])
    orc_body(a, OGREEN, belly=IRON, legs_p=IRON, w=88)
    front_arms(a, OGREEN, gaunt=IRON, w=(50, 40, 32), sh=((122, 196), (278, 196)))
    fist(a, RH, 22, OGREEN, (0, 1)); great_choppa_front(a); fist(a, LH, 22, OGREEN, (0, 1))
    T.pad(a, (124, 184), 50, 42, IRON, CHECK, 0, spikes=3, out=-1, spike_col=IRON)
    T.pad(a, (276, 184), 50, 42, IRON, CHECK, 0, spikes=3, spike_col=IRON)
    orc_head(a, (200, 184), 50, OGREEN, 'scar', jaw_open=True)
    orc_cap(a, (200, 184), 50, IRON, 'horned')
    return a


T.CHAOS = [k1, k2, k3, k4, k5, k6, k7, k8, k9, k10, k11, k12, k13]
T.ORCS = [p1, p2, p3, p4, p5, p6, p7, p8, p9, p10, p11, p12, p13]
T.OUT = os.path.join(T.HERE, 'token-svg-4')
T.SHEET = os.path.join(T.ROOT, 'public', 'lab', 'previews', 'tow-token-radical-4.png')
T.TITLE = ('TOKENS round 4 — two-handed weapons low across the front; Chaos shoulders as stacked plates + contrasting helm; '
           'orc helmets cap the skull only')

if __name__ == '__main__':
    {'svg': T.write_svg, 'sheet': T.make_sheet}[sys.argv[1]]()
