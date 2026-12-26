# WOOD ELF REALMS, the gaps (Armies Project 9th edition) as TOKENS, prefix wel. Draws what tow_redraw_we.py
# (prefix we) left as borrowed stand-ins: the Arch-Revenant, the Warsong Revenant, the Grove Guardian, the Great Eagle and
# the named characters (Forest Enchantress, Elder Twin and Younger Twin, Bold Lord, Chief Archer, Forest Prophetess, Wild Sorceress, Wild Hunter Champion, Beast Keeper, Ancient Treelord, the Lady
# of Vines, Branch Queen). Also the characters on the mounts they buy: Glade Lords / Captains on an Elven Steed, Warhawk,
# Great Eagle, Great Stag, Forest Dragon and in a Meadow Chariot; Spellsingers on an Elven Steed, Warhawk, Unicorn and
# Great Eagle; Elder Twin and Younger Twin on Twin Eagle and Twin Dragon; the Wild Hunter on his steed of Huntsfather and Forest Champion on
# his Carnelian Greatspite (they showed a plain Glade Rider champion as the rider).
# Same elf figure, palettes, steeds, stag, warhawk and dragon as we (imported). Every key is tow-wel-<entry id>[-<mount>].
#
#   python3 tools/art/tow_redraw_wel.py svg ; tools/art/token-svg/shot.sh tools/art/token-wel <h>
#   python3 tools/art/tow_redraw_wel.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-wel-big <h>
#   python3 tools/art/tow_redraw.py write wel
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, haft, sword, spear, legs, torso, INK, GOLD, BRASS, METAL,
                           WOOD, LEATH, BONE, IRON)
from tow_token_svg4 import RH, LH
from tow_token_lib import Sheet
from tow_humans import STEEL, limb3, right_spear, left_shield, left_free, both_front
from tow_woc_big import Big, embed, fresh, horse, MANE, dragon as woc_dragon
import tow_emp_big as EB
import tow_og_big as OGB
import tow_redraw_we as WE
from tow_redraw_we import we, figure, FOREST, AUTUMN, MOSS, BARK, LEAF, TAN, GHOST, GHOST2, WING
import tow_redraw_hel as HL
from tow_redraw_hel import pic, right_blade, paired_swords, staff_r, left_cast, longbow, flame, star, crescent, circlet, feathers, ehelm, head_r

SHEET = Sheet(os.path.join(HERE, 'token-wel'))
BIGS = Sheet(os.path.join(HERE, 'token-wel-big'))
PX = 10
S25 = (25, 25)

# ---------------------------------------------------------------- colours
GILT = pal('#e2b440', '#97701a', '#fff0a0')
DAWN = pal('#f0d890', '#a8883a', '#fff6d0')      # Elder Twin: dawn gold
DUSK = pal('#5a3a7a', '#2a1a40', '#8a6ab0')      # Younger Twin: dusk violet
ROSE = pal('#d87a5a', '#8a3a22', '#f8b09a')
OWL = pal('#d8d0c0', '#8a8272', '#f8f4ea')
FALC = pal('#8a6a4a', '#4a3420', '#b89a76')
SKINP = pal('#d8b48e', '#946e4c', '#f4d8b8')
REDB = pal('#8a3a22', '#4a1a0e', '#c06a4a')      # Branch Queen's autumn-red bark
DKBARK = pal('#4e3a2a', '#261a10', '#7a624c')    # Ancient Treelord: ancient dark oak
VINE = pal('#4a8a3a', '#204a18', '#86c070')
CARN = pal('#b83a2a', '#601a10', '#f07a5a')      # the Carnelian Greatspite
CARN2 = pal('#e8904a', '#984a1a', '#ffc890')
FEYW = pal('#c8b088', '#7a6444', '#f0dcb8')      # Forest Enchantress's owl wings
SPIRIT = '#a8ff6a'
EGOLD = pal('#a8763a', '#5a3a16', '#d8a668')     # a golden eagle
EHEAD = pal('#e0b870', '#946a2a', '#f8deaa')


class Rider:
    """a bare stand-in for a figure object: ride() only needs .nolegs"""
    nolegs = False


CH = {}   # entry id -> (B, draw): every character's own drawing, worn again by its mounted pictures


def char(eid, B, act, back=None, after=None, pre=None, sheet=True):
    f = pic(B, act, back, after, pre)
    CH[eid] = (B, f)
    if sheet:
        SHEET.add(f'tow-wel-{eid}', f, S25)


def kit(B, weapon, shield=False, after=None, back=None):
    base = figure(B, weapon, shield)

    def draw():
        a = base()
        if back:
            b = Art(); back(b, B)
            a.el = b.el + a.el
        if after:
            after(a, B)
        return a
    return draw


def ride(a, eid, cx, cy, k=1.0):
    """embed character eid's drawing, legs off, as a rider"""
    B, f = CH[eid]
    B.nolegs = True
    try:
        art = f()
    finally:
        B.nolegs = False
    embed(a, art, cx, cy, 200, 220, k, drop_shadow=True)


# ---------------------------------------------------------------- small pieces
def leaf_crown(a, B, p=LEAF, q=AUTUMN, n=10):
    x, y, r = 200, 186, head_r(B)
    for i in range(n):
        t = math.radians(180 + i * 180 / (n - 1))
        lx, ly = x + math.cos(t) * r * 0.9, y - r * 0.05 + math.sin(t) * r * 0.85
        P = [p, q][i % 2]
        a.blob(ell(lx, ly, 10, 6, 8, math.degrees(t)), P['b'], P['d'], None, ink=2)


def antlers(a, x, y, k=1.0, p=BARK, spread=1.0):
    for s in (-1, 1):
        a.tube([(x + s * 14 * k, y), (x + s * 40 * k * spread, y - 30 * k), (x + s * 54 * k * spread, y - 70 * k)], 7 * k, p['b'], p['d'], smoothc=True)
        for t, l in ((0.35, 26), (0.7, 22)):
            bx, by = x + s * (14 + 34 * t) * k * spread, y - 60 * t * k
            a.tube([(bx, by), (bx + s * l * k, by - 14 * k)], 5 * k, p['b'], p['d'])


def bird(a, x, y, k=1.0, p=FALC, head=None, ang=0):
    """a small bird from above, wings spread, head DOWN (rotated ang degrees)"""
    head = head or p
    c, s_ = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    R = lambda u, v: (x + (u * c - v * s_) * k, y + (u * s_ + v * c) * k)
    for s in (-1, 1):
        a.blob([R(s * 6, -4), R(s * 30, -14), R(s * 46, -6, ), R(s * 34, 6), R(s * 8, 8)], p['b'], p['d'], p['l'], ink=2)
    a.blob([R(-6, -10), R(0, -24), R(6, -10)], p['d'], '#2a1a0a', None, ink=2)
    a.blob(ell(*R(0, 0), 8 * k, 13 * k, 10, ang), p['b'], p['d'], p['l'], ink=2)
    a.blob(ell(*R(0, 13), 6.5 * k, 6.5 * k), head['b'], head['d'], head['l'], ink=2)
    a.blob([R(-2.5, 17), R(0, 23), R(2.5, 17)], GOLD['b'], GOLD['d'], None, sharp=True, ink=1)


def owl(a, x, y, k=1.0):
    """Othu the Owl, perched: round body, wings folded, a broad face disc with two big eyes (facing down)"""
    a.blob(ell(x, y, 20 * k, 24 * k), OWL['b'], OWL['d'], OWL['l'], ink=3)
    for s in (-1, 1):
        a.blob(ell(x + s * 13 * k, y - 4 * k, 9 * k, 18 * k, 10, s * 10), FALC['b'], FALC['d'], None, ink=2)
    a.blob(ell(x, y + 14 * k, 16 * k, 13 * k), '#f8f4ea', OWL['d'], None, ink=2)
    for s in (-1, 1):
        a.dot(x + s * 7 * k, y + 13 * k, 5 * k, '#f0b020', ink=2)
        a.dot(x + s * 7 * k, y + 13 * k, 2.2 * k, '#120a06')
    a.blob([(x - 2.5 * k, y + 19 * k), (x, y + 25 * k), (x + 2.5 * k, y + 19 * k)], '#6a5a3a', '#2a1a0a', None, sharp=True, ink=1)


def spite(a, x, y, k=1.0, p=GHOST, ang=0):
    for s in (-1, 1):
        a.blob(ell(x + s * 14 * k, y - 4 * k, 15 * k, 7 * k, 10, s * 25 + ang), WING['b'], WING['d'], WING['l'], ink=2)
    a.blob(ell(x, y, 6 * k, 13 * k, 10, ang), p['b'], p['d'], None, ink=2)
    a.dot(x, y + 8 * k, 2.4 * k, '#ffe066')


def glaive(a, B, blade=GHOST2, wood=pal('#c8e0d0', '#6a8a7a', '#f0fff8')):
    """a long polearm held in the right hand, a broad curved leaf blade forward"""
    limb3(a, B, (134, 194), (96, 214), (86, 172))
    haft(a, (94, 92), (80, 330), 9, wood)
    a.blob([(74, 320), (66, 356), (78, 396, 1), (92, 360), (88, 322)], blade['b'], blade['d'], blade['l'], ink=3)
    a.line([(80, 330), (80, 380)], 2, blade['d'])
    fist(a, (86, 172), B.fr, B.hand, (0, -1))


def ghost_wings(a, B, p=WING, n=2):
    for s in (-1, 1):
        a.blob(ell(200 + s * 84, 168, 74, 26, 12, -s * 28), p['b'], p['d'], p['l'], ink=3)
        if n > 1:
            a.blob(ell(200 + s * 70, 232, 60, 20, 12, s * 22), p['b'], p['d'], p['l'], ink=3)


# ================================================================ the forest spirits (a dryad's body, as tow_redraw_we.dryad)
def spirit(P, leaves=(LEAF, AUTUMN), eyes=SPIRIT, crown='leaves', arms='claws', weapon=None, nolegs=False, claw=34, extra=None):
    """a tree spirit on the 400 frame: bark legs and torso, long bark arms, a crown (leaves | thorns | antlers | vines);
    arms: claws | spear (right arm holds weapon down) | great (both hands, a scythe-blade forward)"""
    def draw(B=None):
        a = Art(); a.shadow()
        nl = nolegs or (B is not None and B.nolegs)
        if crown == 'thorns':   # long thorny branch-hair streaming back
            for t in range(9):
                ang = math.radians(196 + t * 18.5)
                ex, ey = 200 + math.cos(ang) * 96, 178 + math.sin(ang) * 96
                a.tube([(200 + math.cos(ang) * 20, 180 + math.sin(ang) * 20), ((200 + ex) / 2 + 6 * (t % 2), (180 + ey) / 2), (ex, ey)], 7, P['b'], P['d'], smoothc=True)
                a.blob([(ex - 4, ey), (ex + math.cos(ang) * 18, ey + math.sin(ang) * 18, 1), (ex + 4, ey)], P['l'], P['d'], None, sharp=True, ink=2)
        if not nl:
            legs(a, (182, 270), (218, 270), P, P, hipL=(188, 236), hipR=(212, 236), w=20)
        torso(a, 200, 212, 44, 50, P)
        for xx in (186, 200, 214):
            a.line([(xx, 186), (xx + 3, 252)], 3, P['d'])
        if arms in ('claws', 'spear'):
            sides = (((160, 196), (110, 230), (96, 284), (-0.2, 1)), ((240, 196), (290, 230), (304, 284), (0.2, 1)))
            for i, (S_, E, H, d) in enumerate(sides):
                if arms == 'spear' and i == 0:
                    a.tube([S_, (112, 214), (96, 176)], 16, P['b'], P['d'], P['l'], smoothc=True)
                    weapon(a, (96, 176))
                    a.blob(ell(96, 176, 14, 14), P['b'], P['d'], P['l'], ink=3)
                    continue
                a.tube([S_, E, H], 16, P['b'], P['d'], P['l'], smoothc=True)
                u = unit(d)
                for kk in (-1, 0, 1):
                    a.tube([H, add(add(H, u, claw), perp(u), kk * 18)], 7, P['b'], P['d'])
        else:   # both hands forward on a great weapon
            for S_, E, H in (((160, 196), (128, 250), RH), ((240, 196), (270, 250), LH)):
                a.tube([S_, E, H], 16, P['b'], P['d'], P['l'], smoothc=True)
            weapon(a)
            for H in (RH, LH):
                a.blob(ell(*H, 14, 14), P['b'], P['d'], P['l'], ink=3)
        a.blob(ell(200, 186, 26, 28), P['b'], P['d'], P['l'])
        if crown == 'leaves':
            for t in range(7):
                ang = math.radians(190 + t * 26)
                L = leaves[t % 2]
                a.blob(ell(200 + math.cos(ang) * 36, 180 + math.sin(ang) * 40, 16, 10, 8, math.degrees(ang)), L['b'], L['d'], None, ink=3)
        elif crown == 'antlers':
            antlers(a, 200, 170, 1.2, P, 1.1)
            for t in range(5):
                ang = math.radians(200 + t * 35)
                L = leaves[t % 2]
                a.blob(ell(200 + math.cos(ang) * 30, 180 + math.sin(ang) * 30, 12, 8, 8, math.degrees(ang)), L['b'], L['d'], None, ink=2)
        elif crown == 'vines':
            for t in range(8):
                ang = math.radians(186 + t * 24)
                a.tube([(200 + math.cos(ang) * 22, 182 + math.sin(ang) * 24), (200 + math.cos(ang + 0.3) * 40, 182 + math.sin(ang + 0.3) * 44),
                        (200 + math.cos(ang) * 56, 182 + math.sin(ang) * 58)], 6, VINE['b'], VINE['d'], smoothc=True)
                a.blob(ell(200 + math.cos(ang) * 56, 182 + math.sin(ang) * 58, 9, 6, 8, math.degrees(ang)), leaves[t % 2]['b'], leaves[t % 2]['d'], None, ink=2)
        for s in (-1, 1):
            a.dot(200 + s * 9, 196, 4, eyes)
        if extra:
            extra(a)
        return a
    return draw


def spirit_char(eid, B, f, sheet=True, size=S25):
    """a spirit figure as a character drawing: f(B) honours B.nolegs"""
    d = lambda: f(B)
    CH[eid] = (B, d)
    if sheet:
        SHEET.add(f'tow-wel-{eid}', d, size)


# ---- Branch Queen: an embittered branchwraith, autumn-red bark, long thorny branch-hair, long claws, spites swarming round her
def branch-queen_extra(a):
    for x, y, ang in ((84, 120, -30), (322, 110, 30), (60, 330, -10), (346, 320, 15)):
        spite(a, x, y, 1.1, [GHOST, GHOST2][x % 2], ang)


spirit_char('branch-queen', Rider(), spirit(REDB, crown='thorns', eyes='#ffcc2a', claw=46, extra=branch-queen_extra))


# ---- Vine Lady (50 x 50): a great dryad crowned with the Verdian Crown, Kurnotheal's Wrath (a leaf-bladed spear),
#      writhing vines all round her
def lov_spear(a, H):
    haft(a, (H[0] + 4, H[1] - 80), (H[0] - 10, H[1] + 190), 9, pal('#b8a060', '#6a5a2a', '#e0cc90'))
    x, y = H[0] - 11, H[1] + 196
    a.blob([(x - 12, y - 8), (x, y + 44, 1), (x + 12, y - 8), (x, y - 16)], VINE['b'], VINE['d'], VINE['l'], ink=3)
    a.line([(x, y - 10), (x, y + 34)], 2, VINE['d'])


def lov_extra(a):
    x, y = 200, 186
    for dx, h in ((-16, 22), (0, 34), (16, 22)):   # the Verdian Crown: green-gold points
        a.blob([(x + dx - 7, y - 16), (x + dx, y - 16 - h, 1), (x + dx + 7, y - 16)], GILT['b'], GILT['d'], GILT['l'], ink=2)
    a.line([(x - 22, y - 12), (x + 22, y - 12)], 6, GILT['d'])
    a.dot(x, y - 14, 4, '#5ae05a', ink=2)


LADY = spirit(pal('#7a8a4a', '#3e4a22', '#a8b878'), leaves=(LEAF, pal('#e86a9a', '#8a2a4a', '#ffb0d0')), eyes='#ffe066',
              crown='vines', arms='spear', weapon=lov_spear, extra=lov_extra)


def lady_of_vines():
    a = Big(800, 800)
    a.shadow(400, 420, 260, 240)
    for i in range(9):   # the writhing vines, out across the ground
        t = math.radians(i * 40 + 10)
        p0 = (400 + math.cos(t) * 90, 420 + math.sin(t) * 80)
        p1 = (400 + math.cos(t + 0.35) * 200, 420 + math.sin(t + 0.35) * 180)
        p2 = (400 + math.cos(t - 0.1) * 330, 420 + math.sin(t - 0.1) * 320)
        a.tube([p0, p1, p2], 16, VINE['b'], VINE['d'], VINE['l'], smoothc=True)
        for f in (0.4, 0.75):
            q = (p1[0] + (p2[0] - p1[0]) * f, p1[1] + (p2[1] - p1[1]) * f)
            a.blob([(q[0] - 5, q[1]), (q[0] + 14 * math.cos(t + 1.6), q[1] + 14 * math.sin(t + 1.6), 1), (q[0] + 5, q[1])], BONE['l'], BONE['d'], None, sharp=True, ink=2)
        a.blob(ell(*p2, 16, 10, 8, math.degrees(t)), LEAF['b'], LEAF['d'], LEAF['l'], ink=2)
    embed(a, LADY(), 400, 400, 200, 220, 1.55, drop_shadow=True)
    return a


# ---- the Grove Guardian (50 x 100): a tall antlered wood spirit with a great scythe-blade
def gg_blade(a):
    u = unit(V(RH, LH))
    A = add(RH, u, -40); Bp = add(LH, u, 30)
    a.tube([A, Bp], 11, BARK['b'], BARK['d'], BARK['l'])
    x, y = Bp
    a.blob([(x - 6, y - 10), (x + 34, y + 10), (x + 40, y + 70, 1), (x + 8, y + 110, 1), (x + 18, y + 50), (x - 8, y + 12)],
           pal('#c8e8a8', '#5a8a3a', '#f4fff0')['b'], '#5a8a3a', '#f4fff0', ink=3)


GROVE = spirit(pal('#6a5236', '#34261a', '#9a7e5e'), leaves=(MOSS, LEAF), eyes=SPIRIT, crown='antlers', arms='great', weapon=gg_blade)


def grove_guardian():
    a = Big(650, 1300)
    a.shadow(325, 680, 200, 420)
    for t in range(14):   # a trailing mantle of moss and leaves behind (up)
        x, y = 325 + math.sin(t * 2.3) * 120, 560 - t * 26
        L = [MOSS, LEAF, AUTUMN][t % 3]
        a.blob(ell(x, y, 26, 16, 8, t * 40), L['b'], L['d'], None, ink=3)
    embed(a, GROVE(), 310, 700, 200, 220, 2.5, drop_shadow=True)
    return a


# ---- Ancient Treelord (75 x 50): the eldest Treeman, dark ancient oak, a red-gold canopy, the Sword of Daith in his right bough
def treeman(a, cx, cy, k, bark, canopy, eyes):
    for t in range(9):   # the canopy, behind (up)
        ang = math.radians(190 + t * 20)
        P = canopy[t % len(canopy)]
        a.blob(ell(cx + math.cos(ang) * 170 * k, cy - 40 * k + math.sin(ang) * 170 * k, 70 * k, 60 * k), P['b'], P['d'], P['l'])
    for s in (-1, 1):
        a.tube([(cx + s * 40 * k, cy + 60 * k), (cx + s * 90 * k, cy + 140 * k), (cx + s * 70 * k, cy + 200 * k)], 34 * k, bark['b'], bark['d'], bark['l'], smoothc=True)
    a.blob(ell(cx, cy, 130 * k, 120 * k, 16), bark['b'], bark['d'], bark['l'])
    for t in range(-2, 3):
        a.line([(cx + t * 30 * k, cy - 100 * k), (cx + t * 34 * k, cy + 100 * k)], 6 * k, bark['d'])
    a.blob(ell(cx, cy + 80 * k, 60 * k, 50 * k), bark['l'], bark['b'], None, ink=4)
    for s in (-1, 1):
        a.dot(cx + s * 22 * k, cy + 70 * k, 8 * k, eyes, ink=2)


def ancient treelord():
    a = Big(975, 650)
    cx, cy, k = 487, 300, 1.0
    a.shadow(cx, cy + 20, 300, 250)
    treeman(a, cx, cy, k, DKBARK, [pal('#a83a1a', '#5a1a08', '#e07a4a'), pal('#c8902a', '#7a5210', '#f0c060'), MOSS], '#ffb02a')
    a.line([(cx - 40, cy + 64), (cx - 10, cy + 74)], 6, '#1a0e06'); a.line([(cx + 40, cy + 64), (cx + 10, cy + 74)], 6, '#1a0e06')   # a scowl
    # left bough: twig claws forward
    a.tube([(cx - 110, cy - 20), (cx - 200, cy + 80), (cx - 170, cy + 190)], 40, DKBARK['b'], DKBARK['d'], DKBARK['l'], smoothc=True)
    for kk in (-1, 0, 1):
        a.tube([(cx - 170, cy + 190), (cx - 170 + kk * 30, cy + 250)], 12, DKBARK['b'], DKBARK['d'])
    # right bough out to the side, gripping the Sword of Daith: a long pale-gold blade glowing green, pointed forward-right
    a.tube([(cx + 110, cy - 20), (cx + 220, cy + 40), (cx + 270, cy + 120)], 40, DKBARK['b'], DKBARK['d'], DKBARK['l'], smoothc=True)
    H = (cx + 276, cy + 132)
    u = unit((1, 0.75))
    a.flat([add(add(H, u, 20), perp(u), -26), add(add(H, u, 190), perp(u), -20), add(H, u, 226), add(add(H, u, 190), perp(u), 20), add(add(H, u, 20), perp(u), 26)],
           '#c8ff9a', ink=0, opacity=0.5)
    sword(a, H, u, 200, pal('#f0e8b0', '#9a8a4a', '#ffffff'), guard=GILT, w=18)
    a.blob(ell(*H, 30, 28), DKBARK['b'], DKBARK['d'], DKBARK['l'], ink=4)
    for x, y in ((cx - 160, cy - 140), (cx + 150, cy - 160), (cx - 60, cy - 210)):   # Thieflings in the canopy
        spite(a, x, y, 1.3, GHOST2)
    return a


# ================================================================ the elf characters (25 x 25)
def E(main, second, slim=None, **kw):
    kw.setdefault('hat', 'none')
    robe = kw.pop('robe', False)
    B = we(main, second, **kw)
    B.robe = robe
    if slim:
        B.slim = slim
        B.aw = (36 * slim, 28 * slim, 22 * slim)
    return B


# ---- Bold Lord, Lord of Oakvale: the Spear of Oakvale and a shield, light armour, Skaryn the Eye-Thief (his hawk) on his shoulder
AR = E(FOREST, AUTUMN, plate=STEEL, hair='blond', cloak=AUTUMN, plume=AUTUMN, hat='tall')
AR.shield_face, AR.shield_rim = AUTUMN, GILT


def ar_act(a, B):
    right_spear(a, B)
    left_shield(a, B, heater=True)
    a.blob([(270, 262), (282, 246), (294, 262), (282, 300, 1)], LEAF['b'], LEAF['d'], LEAF['l'], ink=2)   # a leaf on the shield


char('bold-lord', AR, ar_act, after=lambda a, B: bird(a, 262, 166, 1.0, FALC, pal('#e8dcc0', '#9a8a6a', '#ffffff')))

# ---- Chief Archer, the greatest archer of Elder Forest: hooded in moss and bark, his longbow drawn, the Runesword of Darkwood at his hip
SC = E(MOSS, BARK, plate=None, hair='black', hat='hood', cloak=pal('#4a5a2a', '#24301a', '#7a8a5a'))


def sc_back(a, B):
    for dx in (-10, 0, 10):   # a full quiver over the shoulder
        a.line([(236 + dx, 150), (226 + dx, 110)], 3, WOOD['d'])
        a.blob(ell(226 + dx, 106, 4, 7), AUTUMN['l'], AUTUMN['d'], None, ink=1)
    a.tube([(230, 150), (246, 214)], 14, LEATH['b'], LEATH['d'])


def sc_act(a, B):
    a.tube([(138, 246), (118, 330)], 9, pal('#2a2a34', '#0e0e12', '#5a5a6a')['b'], '#0e0e12', '#5a5a6a')   # the Runesword, sheathed
    a.dot(140, 240, 7, '#5ac8ff', ink=2)
    longbow(a, B, pal('#5a3a22', '#2a1a0a', '#8a6a4a'))


char('chief-archer', SC, sc_act, back=sc_back)

# ---- Forest Prophetess: white and green robes, the Rod of Divination, Othu the Owl on her shoulder
NA = E(pal('#e8ecd8', '#a0a690', '#ffffff'), LEAF, plate=None, hair='blond', robe=True, cloak=pal('#4a7a3a', '#22401a', '#7aaa6a'), hat='diadem', slim=0.84)


def na_act(a, B):
    staff_r(a, B, lambda a, x, y: (a.flat(ell(x, y + 6, 18, 18), '#d8f4ff', ink=0, opacity=0.7),
                                   a.blob(ell(x, y + 6, 10, 12), '#9ae0ff', '#2a7ab0', '#ffffff', ink=2)), p=pal('#e8dcc0', '#9a8a6a', '#ffffff'))
    left_cast(a, B)
    a.flat(ell(292, 296, 22, 22, 14), '#eaffd8', ink=0, opacity=0.6)


char('forest-prophetess', NA, na_act, after=lambda a, B: (leaf_crown(a, B, LEAF, pal('#f4f0ff', '#aaa0c0', '#ffffff')), owl(a, 268, 168, 1.0)))

# ---- Wild Sorceress the Wild, a Wardancer lord: bare and tattooed, a tall red hair crest, two blades, the Drum of Orcskin at his hip
WY = E(AUTUMN, GILT, plate=None, hair='red', hat='diadem', slim=0.88)
WY.up = WY.fore = SKINP


def wy_act(a, B):
    a.blob(ell(272, 252, 24, 18), pal('#6a8a3a', '#34481a', '#98b86a')['b'], '#34481a', '#98b86a', ink=3)   # the orcskin drum
    a.blob(ell(272, 250, 16, 11), pal('#8aa85a', '#4a6a2a', '#c0d890')['b'], '#4a6a2a', None, ink=2)
    paired_swords(a, B, 84, pal('#e8f0e0', '#6a8a5a', '#ffffff'))
    for x in (176, 200, 224):   # spiral tattoos
        a.line([(x - 6, 212), (x + 6, 222), (x - 6, 232)], 3, '#2a6aa8')


def wy_after(a, B):
    x, y = 200, 170
    for i, dx in enumerate((-16, -8, 0, 8, 16)):   # the tall spiked hair crest
        a.blob([(x + dx - 6, y + 10), (x + dx * 1.4, y - 30 - (12 if dx == 0 else 0), 1), (x + dx + 6, y + 10)], ROSE['b'] if i % 2 else AUTUMN['b'], AUTUMN['d'], None, ink=2)


char('wild-sorceress', WY, wy_act, after=wy_after)

# ---- Wild Hunter Champion the Falconer: the Cape of Feathers, the Lash of Claws (a whip), falcons about him and on his fist
SK = E(BARK, MOSS, plate=None, hair='black', hat='none')


def sk_back(a, B):
    for i in range(9):   # a cape of long brown feathers
        t = (i - 4) / 4
        x0, y0 = 200 + t * 80, 160
        a.blob([(x0 - 14, y0), (x0 + t * 30 - 12, y0 + 120 - abs(t) * 30, 1), (x0 + t * 30 + 12, y0 + 120 - abs(t) * 30, 1), (x0 + 14, y0)], FALC['b'], FALC['d'], FALC['l'], ink=3)
        a.line([(x0, y0 + 6), (x0 + t * 30, y0 + 110 - abs(t) * 30)], 2, FALC['d'])


def sk_act(a, B):
    Hh = (100, 284)
    limb3(a, B, (134, 194), (94, 238), Hh)
    a.tube([Hh, (86, 320), (108, 352), (84, 380), (60, 372)], 5, LEATH['b'], LEATH['d'], smoothc=True)   # the lash
    for d in ((-12, 6), (0, 12), (10, 6)):
        a.blob([(60, 370), (60 + d[0], 372 + d[1], 1), (64, 366)], BONE['l'], BONE['d'], None, sharp=True, ink=1)
    fist(a, Hh, B.fr, B.hand, (0, 1))
    left_free(a, B)


char('wild-hunter-champion', SK, sk_act, back=sk_back, after=lambda a, B: (bird(a, 286, 300, 0.9), bird(a, 80, 110, 0.9, ang=30), bird(a, 330, 96, 0.8, ang=-40),
                                                           feathers(a, 200, 160, FALC, 3)))

# ---- Beast Keeper, an Alter beastmaster: green-tinged wild skin, a wolf pelt over head and shoulders, the Binding Bolas whirling
GR = E(pal('#8a9a5a', '#46522a', '#bac88a'), BARK, plate=None, hair='brown', hat='none')
GR.up = GR.fore = pal('#c0d890', '#6a8a3a', '#e8f4c0')
WOLF = pal('#6a6a70', '#34343a', '#9a9aa4')


def gr_act(a, B):
    Hh = (100, 284)
    limb3(a, B, (134, 194), (94, 238), Hh)
    fist(a, Hh, B.fr, B.hand, (0, 1))
    for (x, y) in ((62, 340), (128, 360), (96, 380)):   # the bolas: three stones on cords
        a.line([Hh, (x, y)], 2.5, LEATH['d'])
        a.blob(ell(x, y, 9, 9), IRON['b'], IRON['d'], IRON['l'], ink=2)
    a.flat(ell(96, 356, 50, 34, 14), '#ffffff', ink=0, opacity=0.25)
    limb3(a, B, (266, 194), (302, 238), (294, 284))
    a.blob([(288, 280), (300, 326, 1), (306, 282)], METAL['b'], METAL['d'], METAL['l'], sharp=True, ink=2)
    fist(a, (294, 284), B.fr, B.hand, (0, 1))


def gr_after(a, B):
    a.blob([(150, 200), (148, 160), (200, 132), (252, 160), (250, 200), (200, 176)], WOLF['b'], WOLF['d'], WOLF['l'])   # wolf head over his
    for s in (-1, 1):
        a.blob([(200 + s * 22, 142), (200 + s * 36, 116, 1), (200 + s * 42, 146)], WOLF['b'], WOLF['d'], None, ink=3)
        a.blob(ell(200 + s * 68, 200, 18, 12), WOLF['b'], WOLF['d'], None, ink=3)
        a.dot(200 + s * 14, 150, 3, '#ffd23a', ink=1)


char('beast-keeper', GR, gr_act, after=gr_after)

# ---- the Arch-Revenant: a winged spirit-champion of Kurnoth, pale and ghostly, a leaf-bladed polearm and a shield
AV = E(GHOST, LEAF, plate=None, hair='grey', cloak=GHOST)
AV.shield_face, AV.shield_rim = GHOST2, LEAF


def av_act(a, B):
    glaive(a, B, LEAF)
    left_shield(a, B, heater=True)
    a.blob([(270, 258), (282, 240), (294, 258), (282, 296, 1)], LEAF['b'], LEAF['d'], LEAF['l'], ink=2)


def av_after(a, B):
    ehelm(a, B, pal('#d8f0e8', '#7aa89a', '#ffffff'), LEAF, None)
    antlers(a, 200, 160, 0.8, pal('#c8e0d0', '#6a8a7a', '#f0fff8'))


char('arch-revenant', AV, av_act, back=lambda a, B: ghost_wings(a, B), after=av_after)

# ---- Elder Twin and Younger Twin, the Sisters of Twilight: Elder Twin in dawn gold, fair-haired; Younger Twin in dusk violet, dark-haired;
#      each with her Talon (a long spear) and a shield
TW = {}
for eid_, main_, sec_, hair_ in (('elder-twin-and-younger-twin-elder-twin', DAWN, AUTUMN, 'blond'), ('elder-twin-and-younger-twin-younger-twin', DUSK, pal('#2a3a6a', '#121a36', '#5a6aa0'), 'black')):
    B_ = E(main_, sec_, plate=None, hair=hair_, cloak=sec_, hat='diadem', slim=0.84)
    B_.shield_face, B_.shield_rim = sec_, main_
    TW[eid_] = B_

    def tw_act(a, B, main=main_):
        right_spear(a, B)
        a.flat(ell(80, 360, 14, 24, 12), main['l'], ink=0, opacity=0.7)
        left_shield(a, B)
        (star(a, 280, 276, 16, GILT, 2) if main is DAWN else crescent(a, 280, 270, 16, pal('#dce4f4', '#8a96b4', '#ffffff'), 2))
    char(eid_, B_, tw_act, after=lambda a, B: circlet(a, B, GILT, '#ff8a3a' if B.main is DAWN else '#9a6aff'), sheet=False)


def twin_foot(eid):
    """on foot (40 x 40): the sister standing, her Talon held ready"""
    def draw():
        a = Big(640, 640)
        a.shadow(320, 330, 160, 140)
        B, f = CH[eid]
        embed(a, f(), 320, 330, 200, 220, 1.3, drop_shadow=True)
        return a
    return draw


# ---- Forest Enchantress, Queen of the Wood (40 x 40): tall and fey, great owl wings, the Heartstone at her breast, a crown of leaves, the Dart of Doom
AL = E(pal('#d8ecc8', '#8aa078', '#f8fff0'), pal('#e8c8f0', '#9a7aa8', '#ffffff'), plate=None, hair='grey', robe=True, cloak=None, slim=0.84)


def al_act(a, B):
    staff_r(a, B, lambda a, x, y: (a.flat(ell(x, y + 8, 22, 22), '#f0ffe0', ink=0, opacity=0.7), star(a, x, y + 8, 13, pal('#f4fff0', '#8ac08a', '#ffffff'), 2)),
            p=pal('#a8c890', '#5a7a4a', '#d8f0c0'))
    Hh = (296, 280)
    limb3(a, B, (266, 194), (304, 236), Hh)
    a.line([(296, 284), (310, 330)], 4, '#3a2a1a')   # the Dart of Doom
    a.blob([(304, 326), (312, 346, 1), (318, 326)], '#3a1a4a', '#1a0a22', None, sharp=True, ink=2)
    fist(a, Hh, B.fr, B.hand, (0, 1))


def al_after(a, B):
    leaf_crown(a, B, LEAF, pal('#f4e8ff', '#a890c0', '#ffffff'))
    a.blob(ell(200, 232, 10, 10), '#5ae05a', '#1a6a1a', '#c0ffc0', ink=2)   # the Heartstone of Elder Forest


char('forest-enchantress', AL, al_act, after=al_after, sheet=False)


def owl_wings(a, cx, cy, span=290):
    for s in (-1, 1):
        pts = [(cx + s * 30, cy - 40), (cx + s * 120, cy - 150), (cx + s * span * 0.8, cy - 190, 1), (cx + s * span, cy - 120, 1), (cx + s * span * 0.95, cy - 20, 1),
               (cx + s * span * 0.75, cy + 60, 1), (cx + s * span * 0.45, cy + 110, 1), (cx + s * 50, cy + 60)]
        a.blob(pts, FEYW['b'], FEYW['d'], FEYW['l'])
        for i in range(6):   # feather lines and pale bars
            t = (i + 1) / 7
            x0, y0 = cx + s * (60 + t * (span - 90)), cy - 120 + t * 20
            a.line([(x0, y0), (x0 + s * 10, y0 + 150 - t * 60)], 3, FEYW['d'])
            a.blob(ell(x0 + s * 8, y0 + 40, 9, 5, 8), '#f8f0e0', FEYW['d'], None, ink=1)
        a.blob(ell(cx + s * span * 0.6, cy - 80, 22, 22), '#2a1a0a', '#120a06', None, ink=2)   # an owl-eye spot
        a.blob(ell(cx + s * span * 0.6, cy - 80, 11, 11), '#f0b020', '#8a5a10', None, ink=1)


def forest enchantress():
    a = Big(640, 640)
    a.shadow(320, 340, 260, 200)
    owl_wings(a, 320, 330, 290)
    B, f = CH['forest-enchantress']
    embed(a, f(), 320, 340, 200, 220, 1.3, drop_shadow=True)
    for x, y in ((120, 520), (520, 500), (320, 600)):
        spite(a, x, y, 1.6, GHOST2)
    return a


# ---- the Warsong Revenant (50 x 75): a floating singer-spirit with a harp, its ghostly train trailing back, leaves whirling
WS = E(GHOST2, LEAF, plate=None, hair='grey', robe=True, cloak=None, slim=0.86)


def harp(a, B):
    for S_, E_, H in (((134, 194), (126, 250), (160, 296)), ((266, 194), (274, 250), (240, 296))):
        limb3(a, B, S_, E_, H)
    P = pal('#e8e0b0', '#9a905a', '#ffffff')
    a.tube([(156, 312), (150, 350), (176, 384), (224, 384), (250, 350), (244, 312)], 9, P['b'], P['d'], P['l'], smoothc=True)
    for x in (172, 188, 200, 212, 228):
        a.line([(x, 320), (x, 376 - abs(x - 200) * 0.3)], 1.6, '#f8fff0')
    for H in ((160, 296), (240, 296)):
        fist(a, H, B.fr, B.hand, (0, 1))


def ws_after(a, B):
    leaf_crown(a, B, pal('#c8b8e8', '#6a5a92', '#f0e8ff'), LEAF, 9)


char('warsong-revenant', WS, harp, after=ws_after, sheet=False)


def warsong():
    a = Big(650, 975)
    cx = 325
    a.shadow(cx, 560, 200, 300)
    for i, (w, y) in enumerate(((150, 470), (120, 360), (90, 250), (60, 150))):   # the ghostly train, back (up)
        a.flat(ell(cx + (i % 2) * 20 - 10, y, w, 80, 14), ['#c8b8e8', '#d8ccf0', '#e4dcf8', '#f0ecff'][i], ink=0, opacity=0.8)
    B, f = CH['warsong-revenant']
    B.nolegs = True
    art = f()
    B.nolegs = False
    embed(a, art, cx, 560, 200, 220, 1.7, drop_shadow=True)
    for i in range(10):   # the song: leaves whirling round
        t = math.radians(i * 36 + 15)
        x, y = cx + math.cos(t) * 260, 560 + math.sin(t) * 330
        L = [LEAF, AUTUMN, pal('#c8b8e8', '#6a5a92', '#f0e8ff')][i % 3]
        a.blob(ell(x, y, 18, 10, 8, math.degrees(t) + 60), L['b'], L['d'], L['l'], ink=2)
    return a


# ================================================================ generic characters (riders only: their foot pictures are we's)
LORD_R = WE.LORD
CH['highborns'] = (LORD_R, figure(LORD_R, 'spear', True))
SING = we(FOREST, GOLD, hat='diadem', hair='red', cloak=AUTUMN)
CH['spellsingers'] = (SING, figure(SING, 'staff'))
WH = we(AUTUMN, LEAF, hat='diadem', hair='red', cloak=None)   # the Wild Hunter: antlered, a light lance and shield
WH.shield_face, WH.shield_rim = LEAF, BARK
WH_base = figure(WH, 'spear', True)


def wh_draw():
    a = WH_base()
    antlers(a, 200, 168, 1.0, BARK)
    leaf_crown(a, WH, AUTUMN, LEAF)
    return a


CH['wild-hunter'] = (WH, wh_draw)


# ---- Forest Champion, First Thorn of Kurnoth: a tall antlered wood spirit in a mantle of leaves, a polearm, the War-horn of Huntsfather
def bt_weapon(a, H):
    haft(a, (H[0] + 6, H[1] - 100), (H[0] - 14, H[1] + 200), 10, pal('#6a5236', '#34261a', '#9a7e5e'))
    x, y = H[0] - 16, H[1] + 204
    a.blob([(x - 14, y - 10), (x - 24, y + 30), (x, y + 70, 1), (x + 16, y + 26), (x + 12, y - 10)], pal('#e0f0c0', '#6a8a3a', '#ffffff')['b'], '#6a8a3a', '#ffffff', ink=3)


def bt_extra(a):
    for t in range(9):   # the Mantle of Leaves over the shoulders
        x = 140 + t * 15
        a.blob(ell(x, 200 + abs(t - 4) * 3, 12, 8, 8, 90), [LEAF, AUTUMN, MOSS][t % 3]['b'], [LEAF, AUTUMN, MOSS][t % 3]['d'], None, ink=2)
    a.tube([(272, 230), (300, 252), (318, 280)], 12, BONE['b'], BONE['d'], BONE['l'], smoothc=True)   # the War-horn of Huntsfather
    a.blob(ell(320, 286, 11, 8), BONE['l'], BONE['d'], None, ink=2)


BT = Rider()
spirit_char('forest-champion', BT, spirit(pal('#7a5a3a', '#3a2a1a', '#a88a62'), leaves=(AUTUMN, LEAF), eyes='#ffd23a', crown='antlers', arms='spear',
                                    weapon=bt_weapon, extra=bt_extra), sheet=False)


# ================================================================ BIG sheet
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def add_big(key, fn, base, ov=1.6, size=None):
    BIGS.add(key, fn, base, ov, size or canvas(base, ov))


PEARL = pal('#f4f0ff', '#b0a8c8', '#ffffff')


def steed(eid, kind='glade', cloth=(FOREST, GILT), k=1.0):
    """30 x 60 mm (as we's Glade Riders): an elven steed (glade), a steed of Huntsfather (wild: antlers, green eye) or a unicorn"""
    def draw():
        a = Big(480, 960)
        a.shadow(240, 500, 108, 300)
        h = fresh(400, 800, a)
        if kind == 'wild':
            horse(h, pal('#6a5a4a', '#36281c', '#9a8a78'), MANE, eye=SPIRIT)
            for s in (-1, 1):
                h.tube([(200 + s * 14, 600), (200 + s * 50, 560), (200 + s * 70, 500)], 7, BARK['b'], BARK['d'])
        elif kind == 'unicorn':
            horse(h, PEARL, pal('#e8e4f4', '#a8a2b8', '#ffffff'))
            h.tube([(200, 650), (200, 742)], 12, GILT['b'], GILT['d'], GILT['l'])
            h.blob([(194, 736), (200, 770, 1), (206, 736)], GILT['b'], GILT['d'], GILT['l'], sharp=True, ink=3)
            for y in (668, 690, 712):
                h.line([(194, y), (206, y + 8)], 2.5, GILT['d'])
        else:
            horse(h, pal('#8a6a4a', '#4a3420', '#b8986e'), MANE)
        embed(a, h, 240, 90, 200, 60, 1.2)
        if cloth:
            HL.saddle(a, *cloth)
        ride(a, eid, 240, 470, k)
        return a
    return draw


def eagle_art(a, cx, cy, kx=1.0, ky=1.0, coat=EGOLD, head=EHEAD, cloth=None, sweep=0.0):
    """a great eagle from above, wings spread, head DOWN, drawn with separate x and y scales (the head stays round)"""
    X = lambda v: cx + v * kx
    Y = lambda v: cy + v * ky
    a.shadow(cx, cy + 10 * ky, 260 * kx, 200 * ky)
    for s in (-1, 1):
        sw = lambda v, y: Y(y - sweep * abs(v))   # swept-back wings: the tips pulled up (back)
        pts = [(X(s * 40), sw(40, -80)), (X(s * 160), sw(160, -160)), (X(s * 300), sw(300, -180), 1), (X(s * 260), sw(260, -100)), (X(s * 310), sw(310, -60), 1),
               (X(s * 250), sw(250, -30)), (X(s * 290), sw(290, 20), 1), (X(s * 200), sw(200, 30)), (X(s * 60), sw(60, 50))]
        a.blob(pts, coat['b'], coat['d'], coat['l'])
        for i in range(5):
            v = 80 + i * 40
            a.line([(X(s * v), sw(v, -120 + i * 8)), (X(s * (v + 20)), sw(v + 20, 0 + i * 4))], 4, coat['d'])
    a.blob([(X(-26), Y(-60)), (X(-70), Y(-190), 1), (X(-24), Y(-215), 1), (X(24), Y(-215), 1), (X(70), Y(-190), 1), (X(26), Y(-60))], coat['d'], '#2a1a0a', coat['b'])   # the fanned tail
    for v in (-36, -12, 12, 36):
        a.line([(X(v * 0.4), Y(-80)), (X(v), Y(-200))], 3, '#2a1a0a')
    a.blob(ell(X(0), Y(-30), 70 * kx, 110 * ky, 14), coat['b'], coat['d'], coat['l'])
    if cloth:
        a.blob(ell(X(0), Y(-40), 52 * kx, 60 * ky, 12), cloth['b'], cloth['d'], cloth['l'], ink=4)
    EB.eagle_head(a, (X(0), Y(80)), 0.9 * min(kx, ky) ** 0.5, head)


def great_eagle_unit():
    a = Big(720, 720)
    eagle_art(a, 360, 360, 1.0, 1.0)
    return a


def eagle_rider(eid, coat=EGOLD, head=EHEAD, cloth=FOREST):
    """40 x 40 mm x 1.8: a great eagle, the character on its back"""
    def draw():
        a = Big(720, 720)
        eagle_art(a, 360, 360, 1.0, 1.0, coat, head, cloth)
        ride(a, eid, 360, 318, 0.8)
        return a
    return draw


GWIN = pal('#6a4a2e', '#34220f', '#9a7a56')     # Twin Eagle: a dark old eagle with a white-gold head
GWINH = pal('#f4e8c8', '#b0a07a', '#ffffff')


def twin eagle(eid):
    """50 x 100 mm (the game fields the twins on Twin Eagle on 50 x 100): the eagle drawn long, wings swept back"""
    def draw():
        a = Big(650, 1300)
        eagle_art(a, 325, 700, 1.0, 1.55, GWIN, GWINH, TW[eid].second, sweep=0.3)
        ride(a, eid, 325, 620, 1.25)
        return a
    return draw


def warhawk_rider(eid):
    """40 x 40 (as we's Warhawk Riders): the character on the warhawk's back"""
    def draw():
        a = Big(800, 800)
        cx = 400
        a.shadow(cx, 420, 300, 200)
        H = pal('#8a6a42', '#4a3420', '#c09a6a')
        for s in (-1, 1):
            a.blob([(cx + s * 40, 360), (cx + s * 200, 250), (cx + s * 380, 300, 1), (cx + s * 300, 380), (cx + s * 340, 460, 1), (cx + s * 160, 460), (cx + s * 50, 470)], H['b'], H['d'], H['l'])
            for i in range(5):
                a.line([(cx + s * (90 + i * 50), 300 + i * 8), (cx + s * (110 + i * 50), 440)], 4, H['d'])
        a.blob(ell(cx, 420, 60, 120, 14), H['b'], H['d'], H['l'])
        EB.eagle_head(a, (cx, 560), 0.8, pal('#e8e2d0', '#a8a08a', '#ffffff'))
        ride(a, eid, cx, 400, 0.95)
        return a
    return draw


def great_stag(eid):
    """50 x 50 (as we's Great Stag Knights): the character astride a great stag"""
    def draw():
        a = Big(800, 800)
        a.shadow(400, 410, 260, 340)
        h = fresh(400, 800, a)
        horse(h, pal('#8a5a3a', '#4a2a16', '#bc8a62'), MANE, eye=SPIRIT)
        for s in (-1, 1):
            h.tube([(200 + s * 14, 600), (200 + s * 70, 570), (200 + s * 110, 500), (200 + s * 100, 440)], 10, BARK['b'], BARK['d'], smoothc=True)
            for t in (0.3, 0.6):
                h.tube([(200 + s * (14 + 96 * t), 590 - 90 * t), (200 + s * (60 + 96 * t), 560 - 100 * t)], 6, BARK['b'], BARK['d'])
        embed(a, h, 400, 70, 200, 60, 1.0)
        a.blob([(340, 300), (460, 300), (464, 420), (336, 420)], FOREST['b'], FOREST['d'], FOREST['l'], sharp=True, ink=4)
        ride(a, eid, 400, 360, 1.05)
        return a
    return draw


def meadow(eid):
    """50 x 100 (as we's Meadow Chariot): the character takes one crewman's place beside a Glade Guard archer"""
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 220, 520)
        a.tube([(cx, 470), (cx, 1000)], 18, WOOD['b'], WOOD['d'], WOOD['l'])

        def crew():
            WE.on_it(a, WE.GG[0], 'longbow', False, None, cx + 70, 300, 0.95)
            ride(a, eid, cx - 62, 330, 1.0)
        OGB.car(a, cx, 170, 480, crew)
        for x in (cx - 90, cx + 90):
            h = fresh(400, 800, a)
            horse(h, TAN, MANE)
            for s in (-1, 1):
                h.tube([(200 + s * 14, 600), (200 + s * 60, 570), (200 + s * 90, 520)], 8, BARK['b'], BARK['d'], smoothc=True)
            embed(a, h, x, 560, 200, 60, 0.82)
        return a
    return draw


DRAG = {'lord': (FOREST, AUTUMN, pal('#5a8a3a', '#2a4a1a', '#8aba6a')),
        'ceithin': (pal('#2e5a4a', '#122a20', '#5e9a82'), pal('#d8a840', '#8a6410', '#f8d880'), pal('#b8602a', '#5a2a0a', '#e8985a'))}


def forest_dragon(eid, colour='lord', k=1.05):
    """50 x 50 x 1.8 (the game fields a character's dragon on 50 x 50): we's forest dragon, the character on its back"""
    def draw():
        P = DRAG[colour]
        d = woc_dragon(1, P[0], P[1], wingp=P[2])()
        ride(d, eid, 325, 520, k)
        a = Big(900, 900)
        a.shadow(450, 460, 280, 320)
        embed(a, d, 450, 450, 325, 560, 0.8, drop_shadow=True)
        return a
    return draw


def greatspite():
    """100 x 150 x 1.3: Forest Champion on the Carnelian Greatspite, a great red winged spirit-beast, four gauzy wings, a long
    segmented tail behind; drawn on an 800 x 1200 frame and set at 1.6"""
    g = Big(800, 1200)
    cx = 400
    for i in range(7):   # the tail, back (up)
        y = 420 - i * 52
        g.blob(ell(cx + math.sin(i * 0.7) * 20, y, 44 - i * 4, 34, 12), CARN['b'] if i % 2 else CARN['d'], CARN['d'], CARN['l'], ink=4)
    g.blob([(cx - 14, 70), (cx + math.sin(4.9) * 20, 20, 1), (cx + 14, 70)], BONE['l'], BONE['d'], None, sharp=True, ink=3)
    for s in (-1, 1):   # six thorny legs
        for j, y in enumerate((540, 640, 740)):
            g.tube([(cx + s * 70, y), (cx + s * 160, y + 30 * (j - 1)), (cx + s * 190, y + 60 * (j - 1) + 40)], 14, CARN['d'], '#3a0a06', CARN['b'], smoothc=True)
    for s in (-1, 1):   # four gauzy wings
        g.blob(ell(cx + s * 220, 470, 210, 74, 14, s * 18), WING['b'], WING['d'], WING['l'])
        g.blob(ell(cx + s * 190, 640, 180, 62, 14, -s * 14), WING['b'], WING['d'], WING['l'])
        for t in (0.3, 0.6):
            g.line([(cx + s * 40, 470), (cx + s * (40 + 380 * t), 470 + s * 18 * t * 4)], 2.5, WING['d'])
    g.blob(ell(cx, 620, 96, 250, 14), CARN['b'], CARN['d'], CARN['l'])
    for y in range(440, 820, 54):   # carnelian plates and thorns down the back
        g.blob([(cx - 12, y), (cx, y - 40, 1), (cx + 12, y)], CARN2['b'], CARN2['d'], None, sharp=True, ink=3)
    g.blob(ell(cx, 920, 90, 80, 12), CARN['b'], CARN['d'], CARN['l'])   # the head
    for s in (-1, 1):
        g.tube([(cx + s * 50, 880), (cx + s * 110, 840), (cx + s * 130, 770)], 12, BONE['b'], BONE['d'], smoothc=True)   # swept horns
        g.blob([(cx + s * 30, 980), (cx + s * 60, 1040, 1), (cx + s * 14, 1000)], BONE['l'], BONE['d'], None, sharp=True, ink=3)   # mandibles
        g.dot(cx + s * 40, 940, 18, '#ff8a2a', ink=3)
        g.dot(cx + s * 40, 940, 7, '#fff0a0')
    ride(g, 'forest-champion', cx, 600, 1.9)
    a = Big(1300, 1950)
    a.shadow(650, 1000, 560, 760)
    embed(a, g, 650, 975, 400, 600, 1.6)
    return a


S30 = (30, 60)
SHEET.add('tow-wel-elder-twin-and-younger-twin-elder-twin', twin_foot('elder-twin-and-younger-twin-elder-twin'), (40, 40), 1.6, (640, 640))
SHEET.add('tow-wel-elder-twin-and-younger-twin-younger-twin', twin_foot('elder-twin-and-younger-twin-younger-twin'), (40, 40), 1.6, (640, 640))
add_big('tow-wel-great-eagle', great_eagle_unit, (40, 40), 1.8)
add_big('tow-wel-forest-enchantress', forest enchantress, (40, 40))
add_big('tow-wel-vine-lady', lady_of_vines, (50, 50))
add_big('tow-wel-warsong-revenant', warsong, (50, 75), 1.3)
add_big('tow-wel-grove-guardian', grove_guardian, (50, 100), 1.3)
add_big('tow-wel-ancient-treelord', ancient treelord, (75, 50), 1.3)
add_big('tow-wel-forest-champion', greatspite, (100, 150), 1.3)
add_big('tow-wel-wild-hunter', steed('wild-hunter', 'wild', (LEAF, BARK)), S30)
for eid_ in ('highborns', 'spellsingers'):
    add_big(f'tow-wel-{eid_}-elven-steed', steed(eid_, 'glade', (FOREST, GILT) if eid_ == 'highborns' else (AUTUMN, GILT)), S30)
    add_big(f'tow-wel-{eid_}-warhawk', warhawk_rider(eid_), (50, 50))
    add_big(f'tow-wel-{eid_}-great-eagle', eagle_rider(eid_), (40, 40), 1.8)
add_big('tow-wel-spellsingers-unicorn', steed('spellsingers', 'unicorn', (pal('#f4f0ff', '#b0a8c8', '#ffffff'), LEAF)), S30)
add_big('tow-wel-highborns-great-stag', great_stag('highborns'), (50, 50))
add_big('tow-wel-highborns-meadow-chariot', meadow('highborns'), (50, 100), 1.3)
add_big('tow-wel-highborns-forest-dragon', forest_dragon('highborns'), (50, 50), 1.8)
for eid_ in ('elder-twin-and-younger-twin-elder-twin', 'elder-twin-and-younger-twin-younger-twin'):
    add_big(f'tow-wel-{eid_}-twin-eagle', twin eagle(eid_), (50, 100), 1.3)
    add_big(f'tow-wel-{eid_}-twin-dragon', forest_dragon(eid_, 'ceithin'), (50, 50), 1.8)


import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('wel', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
