# KINGDOM OF BRETONNIA, the gaps (Warhammer Armies Project 9th edition) as TOKENS, prefix bre. Draws what
# tow_redraw_brt.py (prefix brt) left as borrowed stand-ins: the Faceless, Priestesses of Shallya, the Peasant Mob,
# mounted Yeomen, Herrimaults, Brigands, Hippogryph Knights, the Bombard and the named characters (Louen Leoncoeur,
# Alberic of Bordeleaux, Cecil Gastonne, Repanse of Lyonesse, the Hermit Knight of Malmont, Morgiana the Fay,
# Bertrand the Brigand). Also every character on the mount it buys: lords on pegasus, royal pegasus and royal
# hippogryph, the handmaidens and the sergeant on their horses and pegasi, Louen on Beaquis, Alberic on Tempete,
# Morgiana on Silvaron, Elise on Ariandir, and the knights who always ride (Bohemund, Tancred, Tristan and Jules,
# Odo and Suliman), who showed the generic mounted lord.
# Same human figure, heraldry and horses as brt (imported). Every key is tow-bre-<entry id>[-<mount>].
#
#   python3 tools/art/tow_redraw_bre.py svg ; tools/art/token-svg/shot.sh tools/art/token-bre <h>
#   python3 tools/art/tow_redraw_bre.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-bre-big <h>
#   python3 tools/art/tow_redraw.py write bre
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, local, limb, fist, haft, sword, spear, round_shield, shape_shield,
                           INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_svg4 import bow_front
from tow_token_lib import Sheet
from tow_humans import (Human, SKIN, WHITE, BLACKC, BLUE, YELLOW, GREENC, PURPLE, STEEL, HAIR, limb3, right_sword, left_free, left_shield,
                        back_shield, right_spear, both_front, greatsword_front, horn, flag)
from tow_woc_big import Big, embed, fresh, horse, MANE, BAY
import tow_woc_big as WB
import tow_emp_big as EB
import tow_machines as M
from tow_redraw_emp import figure
import tow_redraw_brt as BRT
from tow_redraw_brt import Knight, peasant, TAN, DRAB, GRAIL, HERALDRY
import tow_redraw_imp as IMP
from tow_redraw_imp import staff_r, crown, longbow, runefang, ermine_cloak, pelt, orb, wide_hat

SHEET = Sheet(os.path.join(HERE, 'token-bre'))
BIGS = Sheet(os.path.join(HERE, 'token-bre-big'))
PX = 10
S25 = (25, 25)

# ---------------------------------------------------------------- colours
GILT = pal('#e2b440', '#97701a', '#fff0a0')
CRIM = pal('#a01e24', '#520a0e', '#d8545a')
TAWNY = pal('#c08a40', '#74501a', '#e8bc74')     # Louen's lion pelt
LMANE = pal('#7a4a1e', '#3e220a', '#a87444')
TEAL = pal('#2a7a8a', '#0e3e48', '#62b4c4')       # Alberic: the sea of Bordeleaux
SEAW = pal('#d8ecf0', '#8aa8b0', '#ffffff')
WYRM = pal('#4a7a3a', '#22401a', '#7cae66')       # Cecil's dragon-hide cloak
RUST = pal('#8a5a3a', '#4a2a14', '#b8845e')       # the Hermit's old armour
SACK = pal('#7a6a52', '#40362a', '#a89878')
LILAC = pal('#8a6ab0', '#46306a', '#c0a4e0')      # Morgiana
FAYS = pal('#d8d4ec', '#8a86a8', '#ffffff')
OUTG = pal('#4a6a2e', '#24380e', '#7c9e5a')       # outlaw green
BROWNC = pal('#7a5a3a', '#3e2a16', '#a8845e')
DUN = pal('#9a8462', '#5a4a30', '#c8b48e')
SHALW = pal('#f2f0ea', '#b0aca2', '#ffffff')      # Shallya's white
SHALB = pal('#a8c8e8', '#5a7a9a', '#dceeff')
HEART = pal('#c82a3a', '#701018', '#f07a84')
MASK = pal('#ece6d8', '#a8a090', '#ffffff')
STRAW = pal('#d8c070', '#907a30', '#f4e4a4')
SKY = pal('#2a3a8a', '#10184a', '#6a7ad0')        # Elise: the heavens
PEARL = pal('#f4f0ff', '#b0a8c8', '#ffffff')
SILV = pal('#d8dee6', '#7a828e', '#ffffff')
GREY = pal('#a8a8a4', '#62625e', '#d8d8d4')


def H(main=RED, second=WHITE, **kw):
    return Human(main, second, **kw)


# ---------------------------------------------------------------- the figure builder (as imp): a body, its arms, its extras
def pic(B, act, back=None, after=None, pre=None):
    def draw():
        a = Art(); a.shadow()
        B.back(a)
        if back:
            back(a, B)
        B.body(a)
        if pre:
            pre(a, B)
        act(a, B)
        B.top(a)
        if after:
            after(a, B)
        return a
    return draw


CH = {}   # entry id -> (B, draw); the mounted pictures embed the same drawing, legs off


def char(eid, B, act, back=None, after=None, pre=None, sheet=True):
    f = pic(B, act, back, after, pre)
    CH[eid] = (B, f)
    if sheet:
        SHEET.add(f'tow-bre-{eid}', f, S25)


# ---------------------------------------------------------------- arms, weapons, headgear
def lance_arm(a, B):
    """the right arm forward, the fist closed on a lance drawn later in canvas coordinates (lance())"""
    limb3(a, B, (134, 194), (94, 238), (100, 284))
    fist(a, (100, 284), B.fr, B.hand, (0, 1))


def trident(a, B):
    limb3(a, B, (134, 194), (96, 214), (86, 172))
    haft(a, (92, 96), (78, 330), 10, GILT)
    f = local((78, 330), unit((-0.05, 1)), 1)
    a.tube([f(0, -26), f(0, 26)], 8, GILT['b'], GILT['d'], GILT['l'])
    for d in (-24, 0, 24):
        a.blob([f(-4, d - 4), (*f(40 if d == 0 else 32, d), 1), f(-4, d + 4)], GILT['b'], GILT['d'], GILT['l'], sharp=True, ink=3)
    fist(a, (86, 172), B.fr, B.hand, (0, -1))


def pitchfork(a, B):
    limb3(a, B, (134, 194), (96, 214), (86, 172))
    haft(a, (92, 96), (79, 322), 10, WOOD)
    a.tube([(62, 324), (96, 322)], 7, IRON['b'], IRON['d'], IRON['l'])
    for x in (64, 79, 94):
        a.blob([(x - 3, 322), (x - 1, 370, 1), (x + 3, 322)], IRON['b'], IRON['d'], IRON['l'], sharp=True, ink=3)
    fist(a, (86, 172), B.fr, B.hand, (0, -1))


def cudgel(a, B):
    Hh = (100, 284)
    limb3(a, B, (134, 194), (94, 238), Hh)
    T.club(a, Hh, unit((-0.2, 1)), 92, WOOD, nails=False)
    fist(a, Hh, B.fr, B.hand, (0, 1))


def scythe_front(a):
    """a war scythe (a peasant's polearm) low across the front, the blade forward"""
    from tow_token_svg4 import RH, LH
    u = unit(V(RH, LH))
    A = add(RH, u, -70); Bp = add(LH, u, 104)
    haft(a, A, Bp, 11, WOOD)
    f = local(Bp, u, 1)
    a.blob([f(-4, -6), f(-10, 30), (*f(-40, 70), 1), f(-20, 34), f(6, 6)], METAL['b'], METAL['d'], METAL['l'])


def straw_hat(a, B, x=200, y=182, r=34):
    a.blob(ell(x, y - 4, r * 1.45, r * 1.3, 18), STRAW['b'], STRAW['d'], STRAW['l'])
    a.blob(ell(x, y - 8, r * 0.7, r * 0.64, 14), STRAW['b'], STRAW['d'], STRAW['l'], ink=4)
    a.line([(x - r * 0.68, y), (x + r * 0.68, y)], 5, BROWNC['d'])


def quiver(a, B, x0=240, y0=150):
    a.tube([(x0, y0), (x0 + 36, y0 + 86)], 16, LEATH['b'], LEATH['d'])
    for dx in (0, 8, -6):
        a.line([(x0 + 4 + dx, y0 - 4), (x0 - 2 + dx, y0 - 20)], 3, '#e8e2d0')


def feather_cap(a, B, p, plume, x=200, y=180, r=34):
    a.blob(ell(x, y - 6, r * 1.0, r * 0.86, 14), p['b'], p['d'], p['l'])
    a.blob([(x - r * 0.9, y + r * 0.2), (x, y - r * 0.2), (x + r * 0.9, y + r * 0.2), (x, y + r * 0.42, 1)], p['d'], '#1a1a10', None, ink=3)
    a.blob([(x + r * 0.3, y - r * 0.3), (x + r * 1.0, y - r * 1.0), (x + r * 0.7, y - r * 1.9, 1), (x + r * 0.2, y - r * 1.0)], plume['b'], plume['d'], plume['l'])


def fleur(a, x, y, k=1.0, p=GILT):
    a.blob([(x - 5 * k, y + 8 * k), (x, y - 16 * k, 1), (x + 5 * k, y + 8 * k)], p['b'], p['d'], None, ink=2)
    for s in (-1, 1):
        a.blob([(x, y + 4 * k), (x + s * 14 * k, y - 8 * k, 1), (x + s * 8 * k, y + 8 * k)], p['b'], p['d'], None, ink=2)
    a.line([(x - 9 * k, y + 6 * k), (x + 9 * k, y + 6 * k)], 3.5 * k, p['d'])


def helm_crown(a, B, x=200, y=176, r=26):
    crown(a, x, y, r)


def mask_face(a, B):
    """the Faceless: a blank pale mask with two eye slits under the dark hood, which hangs well forward"""
    a.blob([(166, 196), (200, 150), (234, 196), (200, 186)], B.main['d'], '#101012', None, ink=4)
    a.blob(ell(200, 204, 25, 17, 12), MASK['b'], MASK['d'], MASK['l'], ink=4)
    for s in (-1, 1):
        a.line([(200 + s * 6, 202), (200 + s * 16, 199)], 4, INK)


def heart(a, x, y, k=1.0, p=HEART):
    a.blob([(x, y + 14 * k, 1), (x - 15 * k, y - 2 * k), (x - 12 * k, y - 12 * k, 1), (x, y - 6 * k), (x + 12 * k, y - 12 * k, 1), (x + 15 * k, y - 2 * k)],
           p['b'], p['d'], p['l'], ink=3)


def dove(a, x, y, k=1.0):
    a.tube([(x, y - 22 * k), (x, y + 4 * k)], 10 * k, SHALW['b'], SHALW['d'])
    for s in (-1, 1):
        a.blob([(x, y - 4 * k), (x + s * 30 * k, y - 16 * k, 1), (x + s * 24 * k, y + 2 * k), (x + s * 6, y + 10 * k)], SHALW['b'], SHALW['d'], SHALW['l'])
    a.blob(ell(x, y + 6 * k, 9 * k, 11 * k), SHALW['b'], SHALW['d'], SHALW['l'], ink=3)
    a.blob([(x - 3, y + 15 * k), (x, y + 22 * k, 1), (x + 3, y + 15 * k)], GOLD['b'], GOLD['d'], None, sharp=True, ink=2)


def lute(a, x=238, y=150):
    """Tristan's lute slung on his back, neck up"""
    a.tube([(x + 6, y - 6), (x + 30, y - 66)], 10, WOOD['d'], '#2a1a0a')
    a.blob(ell(x, y + 10, 30, 38, 14, -20), WOOD['l'], WOOD['d'], WOOD['b'])
    a.dot(x + 2, y + 6, 8, '#2a1a0a')


def turban(a, x=200, y=180, r=34, p=WHITE, gem=CRIM):
    a.blob(ell(x, y - 6, r * 1.02, r * 0.96, 16), p['b'], p['d'], p['l'])
    for i in range(3):
        a.line([(x - r * 0.9, y - r * (0.4 - i * 0.35)), (x + r * 0.9, y - r * (0.6 - i * 0.35))], 4, p['d'])
    a.dot(x, y + r * 0.42, 6, gem['b'], ink=2)


def jester_cap(a, B, x=200, y=180, r=34):
    a.blob(ell(x, y - 6, r * 0.95, r * 0.85, 14), RED['b'], RED['d'], RED['l'])
    for ang, p in ((-140, YELLOW), (-90, RED), (-40, YELLOW)):
        t = math.radians(ang)
        tip = (x + math.cos(t) * r * 2.0, y + math.sin(t) * r * 1.9)
        a.tube([(x + math.cos(t) * r * 0.5, y + math.sin(t) * r * 0.5), (x + math.cos(t) * r * 1.3, y + math.sin(t) * r * 1.5), tip], 13, p['b'], p['d'], p['l'], smoothc=True)
        a.dot(*tip, 7, GOLD['b'], ink=2)


def marotte(a, B):
    """Jules' bauble: a stick topped with a little jester's head"""
    Hh = (100, 284)
    limb3(a, B, (134, 194), (94, 238), Hh)
    a.tube([add(Hh, unit((-0.2, 1)), -20), add(Hh, unit((-0.2, 1)), 70)], 8, WOOD['b'], WOOD['d'])
    hx, hy = add(Hh, unit((-0.2, 1)), 84)
    a.blob(ell(hx, hy, 14, 14), SKIN['b'], SKIN['d'], SKIN['l'], ink=3)
    for s in (-1, 1):
        a.tube([(hx, hy - 4), (hx + s * 18, hy + 10)], 7, YELLOW['b'], YELLOW['d'])
    fist(a, Hh, B.fr, B.hand, (0, 1))


def scimitar(a, B, L=104):
    Hh = (100, 284)
    limb3(a, B, (134, 194), (94, 238), Hh)
    sword(a, Hh, unit((-0.2, 1)), L, METAL, curved=0.35, guard=GILT, w=11)
    fist(a, Hh, B.fr, B.hand, (0, 1))


def hide_cloak(a, B, p=WYRM, scales=True):
    T.cloak(a, [(126, 178), (200, 148), (274, 178), (296, 274, 1), (244, 252), (200, 288, 1), (156, 252), (104, 274, 1)], p)
    if scales:
        for row in range(3):
            for i in range(5):
                x = 140 + i * 30 + (row % 2) * 15
                y = 222 + row * 18
                if 120 < x < 280:
                    a.line([(x - 10, y), (x, y + 8), (x + 10, y)], 3, p['d'])


def lion_cloak(a, B):
    """the lion pelt: the hide down the back, the maned head worn over the back of the shoulders (above the helm, from above)"""
    T.cloak(a, [(124, 178), (200, 146), (276, 178), (298, 276, 1), (246, 254), (200, 292, 1), (154, 254), (102, 276, 1)], TAWNY)
    pts = []
    for i in range(18):   # the mane: a ragged dark ring of locks
        t = math.radians(i * 20)
        r = 52 if i % 2 == 0 else 38
        pts.append((200 + math.cos(t) * r * 1.15, 124 + math.sin(t) * r * 0.85))
    a.blob(pts, LMANE['b'], LMANE['d'], LMANE['l'])
    for s in (-1, 1):   # the forelegs over the shoulders
        a.tube([(200 + s * 50, 150), (200 + s * 96, 168), (200 + s * 104, 200)], 20, TAWNY['b'], TAWNY['d'], TAWNY['l'], smoothc=True)
    a.blob([(176, 104), (224, 104), (230, 126), (214, 150), (200, 156, 1), (186, 150), (170, 126)], TAWNY['b'], TAWNY['d'], TAWNY['l'])   # the face
    a.blob(ell(200, 142, 14, 10), TAWNY['l'], TAWNY['d'], None, ink=2)   # the muzzle
    a.blob([(194, 132), (206, 132), (200, 140, 1)], '#2a1a0a', '#2a1a0a', None, ink=0)
    for s in (-1, 1):
        a.line([(200 + s * 8, 118), (200 + s * 18, 116)], 4, INK)


def banner_back(p, s):
    return lambda a, B: flag(a, p, s, (262, 176), (300, 22))


# ================================================================ FOOT SHEET
# ---- the Faceless: an outlaw hero in a dark hood and a blank mask, a longbow; a long knife at the belt
FC = H(pal('#3a3a40', '#18181c', '#66666c'), BLACKC, hat='hood', hair='black', slim=1.0, cloak=pal('#3a3a40', '#1a1a1e', '#66666c'))
FC.plate = LEATH


def fc_act(a, B):
    longbow(a, B)
    a.tube([(250, 248), (268, 300)], 8, IRON['b'], IRON['d'], IRON['l'])   # the knife at the belt


char('faceless', FC, fc_act, back=lambda a, B: quiver(a, B), after=mask_face)

# ---- a Priestess of Shallya: white robes and hood, a red heart, a dove in one hand, a bowl of healing water in the other
PS = H(SHALW, SHALB, hat='hood', hair='brown', robe=True, cloak=SHALB, slim=0.92)


def ps_act(a, B):
    limb3(a, B, (134, 194), (104, 236), (128, 280))
    a.blob(ell(132, 296, 22, 15, 12), BRASS['b'], BRASS['d'], BRASS['l'])
    a.blob(ell(132, 293, 15, 9, 10), SHALB['l'], SHALB['d'], None, ink=2)
    fist(a, (128, 280), 15, SKIN, (0, 1))
    limb3(a, B, (266, 194), (300, 236), (288, 276))
    fist(a, (288, 276), 15, SKIN, (0, 1))
    dove(a, 292, 300, 1.0)


char('priestesses-of-shallya', PS, ps_act, pre=lambda a, B: heart(a, 200, 236, 1.2), after=lambda a, B: heart(a, 200, 166, 0.7))


# ---- the Peasant Mob: no armour, rags and straw hats, cudgels, pitchforks, flails and war scythes
def mob(i):
    B = H([TAN, DRAB, DUN][i % 3], [DRAB, BROWNC, TAN][i % 3], hat=['none', 'hood', 'none'][i % 3], hair=['brown', 'blond', 'black'][i % 3], beard=i != 1, slim=0.94)
    B.shield_face, B.shield_rim = WOOD, WOOD
    B.flag = (BLUE, YELLOW)
    return B


MOB = [mob(0), mob(1), mob(2)]
MOB_HAT = [straw_hat, None, lambda a, B: IMP.wide_hat(a, B, BROWNC, [])]


def mob_kit(weapon, shield=False, role=None):
    def make(i):
        B = MOB[i]

        def act(a, B):
            if role == 'standard':
                cudgel(a, B); left_free(a, B)
            elif role == 'musician':
                cudgel(a, B); horn(a, B)
            elif role == 'champion':
                right_sword(a, B, 96); left_free(a, B)
            elif weapon == 'hand':
                cudgel(a, B); (left_shield if shield else left_free)(a, B)
            elif weapon == 'spear':
                pitchfork(a, B); (left_shield if shield else left_free)(a, B)
            elif weapon == 'flail':
                from tow_redraw_woc import flail_front
                both_front(a, B, lambda: flail_front(a))
            elif weapon == 'halberd':
                both_front(a, B, lambda: scythe_front(a))
        back = (lambda a, B: flag(a, BLUE, YELLOW)) if role == 'standard' else None
        return pic(B, act, back=back, after=MOB_HAT[i])
    return make


for suf, w, sh in (('', 'hand', False), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-flail', 'flail', False), ('-halberd', 'halberd', False)):
    mk = mob_kit(w, sh)
    SHEET.add(f'tow-bre-peasant-mob{suf}', mk(0), S25)
    for j in (1, 2):
        SHEET.add(f'tow-bre-peasant-mob{suf}#v{j}', mk(j), S25)
SHEET.add('tow-bre-peasant-mob-champion', mob_kit('hand', role='champion')(2), S25)
SHEET.add('tow-bre-peasant-mob-standard', mob_kit('hand', role='standard')(0), S25)
SHEET.add('tow-bre-peasant-mob-musician', mob_kit('hand', role='musician')(1), S25)


# ---- Herrimaults: outlaw knights of the greenwood, green hoods and masks, longbows
def herri(i):
    B = H([OUTG, BROWNC, OUTG][i % 3], [BROWNC, OUTG, DUN][i % 3], hat='hood', hair=['brown', 'black', 'red'][i % 3], beard=i == 1, slim=0.98,
          cloak=[OUTG, BROWNC, DUN][i % 3])
    B.plate = LEATH
    return B


def eye_mask(a, B):
    a.line([(176, 196), (224, 196)], 9, BLACKC['b'])


HERRI = [herri(i) for i in range(3)]
for j, B_ in enumerate(HERRI):
    f_ = pic(B_, lambda a, B: longbow(a, B), back=lambda a, B: quiver(a, B), after=eye_mask)
    SHEET.add('tow-bre-herrimaults' + (f'#v{j}' if j else ''), f_, S25)
HLEAD = herri(1)
SHEET.add('tow-bre-herrimaults-champion', pic(HLEAD, lambda a, B: (right_sword(a, B, 104), left_free(a, B)), back=lambda a, B: quiver(a, B),
                                             after=lambda a, B: feather_cap(a, B, OUTG, RED)), S25)
SHEET.add('tow-bre-herrimaults-musician', pic(herri(2), lambda a, B: (right_sword(a, B, 86), horn(a, B)), back=lambda a, B: quiver(a, B), after=eye_mask), S25)


# ---- Brigands: Bretonnian cut-throats in leather jerkins, great axes (crossbows as the other kit)
def brig(i):
    B = H([DRAB, CRIM, BROWNC][i % 3], [BROWNC, DRAB, BLACKC][i % 3], hat=['kettle', 'none', 'hood'][i % 3], hair=['black', 'red', 'brown'][i % 3], beard=True, slim=1.04)
    B.plate = LEATH
    B.gaunt = None
    B.flag = (CRIM, BLACKC)
    return B


def bandana(a, B):
    a.blob(ell(200, 172, 28, 24, 12), CRIM['b'], CRIM['d'], CRIM['l'], ink=3)
    a.tube([(214, 160), (232, 140), (226, 124)], 7, CRIM['b'], CRIM['d'])


BRIG = [brig(i) for i in range(3)]
BRIG_AFTER = [None, bandana, None]
for suf, w in (('', 'greataxe'), ('-ranged', 'crossbow')):
    for j, B_ in enumerate(BRIG):
        def f_(base_=figure(B_, w, False), ex=BRIG_AFTER[j]):
            a = base_()
            if ex:
                ex(a, None)
            return a
        SHEET.add(f'tow-bre-brigands{suf}' + (f'#v{j}' if j else ''), f_, S25)
SHEET.add('tow-bre-brigands-champion', figure(brig(1), 'sword', False, 'champion'), S25)
SHEET.add('tow-bre-brigands-standard', figure(brig(0), 'greataxe', False, 'standard'), S25)
SHEET.add('tow-bre-brigands-musician', figure(brig(2), 'greataxe', False, 'musician'), S25)

# ---- named characters
# Louen Leoncoeur, the Lionheart: the king's quartered blue and red, gilt plate, the crown on his helm, the lion-pelt
# cloak, the Sword of Couronne and a shield with the royal fleur-de-lys
LL = H(BLUE, CRIM, plate=GILT, hat='sallet', plume=None, slim=1.14)
LL.gaunt = GILT
LL.shield_face, LL.shield_rim = BLUE, GILT


def ll_act(a, B):
    runefang(a, B, 126)
    left_shield(a, B, heater=True)
    fleur(a, 280, 276, 1.2)


char('louen-leoncoeur', LL, ll_act, back=lion_cloak, after=lambda a, B: crown(a, 200, 176, 26))

# Alberic of Bordeleaux: sea teal and white, the Trident of Manann, a shield with wave bars, fins on the helm
AB = H(TEAL, SEAW, plate=STEEL, hat='sallet', plume=SEAW, slim=1.1, cloak=TEAL)
AB.shield_face, AB.shield_rim = TEAL, GILT


def ab_act(a, B):
    trident(a, B)
    left_shield(a, B, heater=True)
    for y in (264, 284, 304):
        a.line([(256, y), (270, y - 6), (284, y), (298, y - 6)], 4, SEAW['b'])


def ab_after(a, B):
    for s in (-1, 1):
        a.blob([(200 + s * 22, 172), (200 + s * 52, 150, 1), (200 + s * 40, 184)], SEAW['b'], SEAW['d'], SEAW['l'], ink=3)


char('alberic-of-bordeleaux', AB, ab_act, after=ab_after)

# Cecil Gastonne, the Wyrm Slayer: black and gold, a cloak of green dragon hide, a dragon's horns on his helm, sword and shield
CG = H(BLACKC, YELLOW, plate=STEEL, hat='sallet', plume=None, slim=1.12, beard=False)
CG.shield_face, CG.shield_rim = BLACKC, GILT


def cg_act(a, B):
    right_sword(a, B, 120)
    left_shield(a, B, heater=True)
    a.line([(258, 250), (302, 300)], 7, YELLOW['b']); a.line([(302, 250), (258, 300)], 7, YELLOW['b'])


def cg_after(a, B):
    for s in (-1, 1):
        a.tube([(200 + s * 20, 168), (200 + s * 46, 146), (200 + s * 54, 116)], 11, BONE['b'], BONE['d'], BONE['l'], smoothc=True)


char('cecil-gastonne', CG, cg_act, back=lambda a, B: hide_cloak(a, B, WYRM), after=cg_after)

# Repanse of Lyonesse: the maid of Lyonesse in white and blue, bare-headed, long golden hair, the Sword of Lyonesse
# raised, her banner on her back
RP = H(WHITE, BLUE, plate=STEEL, hat='none', hair='blond', slim=0.94)
RP.gaunt = STEEL


def rp_act(a, B):
    runefang(a, B, 118)
    left_free(a, B)


def rp_hair(a, B):
    h = HAIR['blond']
    a.blob([(170, 170), (200, 150), (230, 170), (238, 236), (220, 226), (200, 246, 1), (180, 226), (162, 236)], h['b'], h['d'], h['l'])


def rp_after(a, B):
    a.line([(176, 182), (200, 172), (224, 182)], 5, GILT['b'])


char('repanse-of-lyonesse', RP, rp_act, back=lambda a, B: (banner_back(BLUE, WHITE)(a, B), rp_hair(a, B)), after=rp_after)

# the Hermit Knight of Malmont: rusted old plate under a sackcloth tabard, a long grey beard, bare-headed, a rope belt,
# the old two-handed sword held before him
HK = H(SACK, BROWNC, plate=RUST, hat='none', hair='grey', beard=True, slim=1.06, cloak=SACK)
HK.gaunt = RUST


def hk_pre(a, B):
    a.line([(150, 252), (250, 252)], 7, STRAW['d'])
    a.blob(ell(200, 228, 10, 12), GILT['b'], GILT['d'], None, ink=2)   # a little grail token


char('the-hermit-knight-of-malmont', HK, lambda a, B: both_front(a, B, lambda: greatsword_front(a)), pre=hk_pre)

# Morgiana the Fay: lilac robes, long black hair, a silver circlet, a staff with a silver crescent, light in her other hand
MG = H(LILAC, FAYS, hat='diadem', hair='black', robe=True, cloak=pal('#4a3a6a', '#22183a', '#7a6aa0'), slim=0.9)


def crescent(a, x, y):
    a.line([(x - 8, y - 6), (x - 12, y + 6), (x - 4, y + 16)], 4, LILAC['d'])


def mg_act(a, B):
    staff_r(a, B, orb(FAYS))
    crescent(a, 78, 362)
    limb3(a, B, (266, 194), (302, 236), (290, 280))
    a.blob([(272, 300), (282, 272), (292, 288), (298, 254, 1), (306, 286), (316, 268, 1), (318, 304), (296, 320)], FAYS['b'], LILAC['d'], '#ffffff')
    fist(a, (290, 280), 15, SKIN, (0, 1))


char('morgiana-the-fay', MG, mg_act)

# Bertrand the Brigand: the outlaw king of Bergerac, green and red, a feathered cap, his longbow
BB = H(OUTG, CRIM, hat='none', hair='brown', beard=True, slim=1.02, cloak=CRIM)
BB.plate = LEATH


char('bertrand-the-brigand', BB, lambda a, B: longbow(a, B), back=lambda a, B: quiver(a, B, 232, 146),
     after=lambda a, B: feather_cap(a, B, OUTG, CRIM))

# ---- the knights who always ride: drawn here only for their mounted pictures (sheet=False)
# Bohemund the Beastslayer: Bastonne red and gold, a beastman's horns on his helm, a bear pelt
BO = Knight(4, plume=None); BO.main, BO.second = RED, YELLOW; BO.up, BO.fore = RED, YELLOW
BO.shield_face = RED
char('bohemund-the-beastslayer', BO, lambda a, B: (lance_arm(a, B), left_shield(a, B, heater=True)),
     back=lambda a, B: T.cloak(a, [(130, 178), (200, 150), (270, 178), (284, 262, 1), (240, 244), (200, 272, 1), (160, 244), (116, 262, 1)], FUR),
     after=lambda a, B: [a.tube([(200 + s * 22, 172), (200 + s * 60, 168), (200 + s * 80, 140), (200 + s * 70, 116)], 12, BONE['b'], BONE['d'], BONE['l'], smoothc=True) for s in (-1, 1)],
     sheet=False)
# Tancred II, Duke of Quenelles: green and white, a ducal coronet on his helm, an ermine-trimmed cloak
TQ = Knight(2, plume=WHITE, cloak=None); TQ.main, TQ.second = GREENC, WHITE; TQ.up, TQ.fore = GREENC, WHITE
TQ.shield_face = GREENC
char('tancred-ii', TQ, lambda a, B: (lance_arm(a, B), left_shield(a, B, heater=True)), back=lambda a, B: ermine_cloak(a, B),
     after=lambda a, B: crown(a, 200, 180, 22), sheet=False)
# Tristan the Trobadour: purple and gold, a questing knight with his lute on his back
TR = Knight(3, plume=YELLOW); TR.main, TR.second = PURPLE, YELLOW; TR.up, TR.fore = PURPLE, YELLOW
TR.shield_face = PURPLE
char('tristan-the-trobadour-tristan-the-trobadour', TR, lambda a, B: (lance_arm(a, B), left_shield(a, B, heater=True)),
     back=lambda a, B: lute(a), sheet=False)
# Jules the Jester: red and yellow motley, a belled cap, his bauble
JJ = H(RED, YELLOW, hat='none', hair='black', slim=0.92)
char('tristan-the-trobadour-jules-the-jester', JJ, lambda a, B: (marotte(a, B), left_free(a, B)), after=jester_cap, sheet=False)
# Odo of Outremer: back from the Araby crusade: gold and red, a white cloth wound round his helm, a curved blade, shield
OD = Knight(4, plume=None); OD.main, OD.second = YELLOW, CRIM; OD.up, OD.fore = YELLOW, CRIM
OD.shield_face, OD.shield_rim = CRIM, GILT


def od_after(a, B):
    a.line([(168, 176), (200, 166), (232, 176)], 9, WHITE['b'])
    a.tube([(226, 172), (246, 150), (240, 130)], 9, WHITE['b'], WHITE['d'])


char('odo-of-outremer-odo-of-outremer', OD, lambda a, B: (scimitar(a, B, 110), left_shield(a, B, heater=True)), back=lambda a, B: T.cloak(
    a, [(130, 178), (200, 150), (270, 178), (284, 262, 1), (240, 244), (200, 272, 1), (160, 244), (116, 262, 1)], WHITE), after=od_after, sheet=False)
# Suliman the Saracen: an Arabyan warrior, white robes, a turban, scimitar and round shield
SU = H(WHITE, CRIM, plate=None, hat='none', hair='black', beard=True, slim=1.04, cloak=CRIM)
SU.shield_face, SU.shield_rim = CRIM, GILT
char('odo-of-outremer-suliman-the-saracen', SU, lambda a, B: (scimitar(a, B, 108), left_shield(a, B)), after=lambda a, B: turban(a), sheet=False)

# ---- the generic riders (their foot pictures are brt's): lord, damsel, prophetess, sergeant
LORD = Knight(0, cloak=BLUE, plume=WHITE)
char('lords', LORD, lambda a, B: (lance_arm(a, B), left_shield(a, B, heater=True)), back=None, sheet=False)
BARON = Knight(0, cloak=BLUE, plume=WHITE)
char('lords-baron', BARON, lambda a, B: (lance_arm(a, B), left_shield(a, B, heater=True)), after=lambda a, B: crown(a, 200, 180, 20, gems=False), sheet=False)
DAM = H(GREENC, WHITE, hat='diadem', hair='blond', robe=True, cloak=GREENC)
PRO = H(WHITE, GRAIL, hat='diadem', hair='red', robe=True, cloak=BLUE)


def wiz_hand(a, B, glow):
    staff_r(a, B, orb(pal('#7ad0ff', '#2a7ab0', '#e0f6ff')))
    limb3(a, B, (266, 194), (302, 236), (290, 280))
    a.blob([(272, 300), (282, 272), (292, 288), (298, 254, 1), (306, 286), (316, 268, 1), (318, 304), (296, 320)], glow['b'], glow['d'], glow['l'])
    fist(a, (290, 280), 15, SKIN, (0, 1))


char('handmaidens-of-the-lady-grail-damsel', DAM, lambda a, B: wiz_hand(a, B, pal('#a8f0b0', '#3a8a4a', '#ffffff')), sheet=False)
char('handmaidens-of-the-lady-prophetess', PRO, lambda a, B: wiz_hand(a, B, pal('#fff0a0', '#c09a2a', '#ffffff')), after=lambda a, B: crown(a, 200, 176, 18, GILT, gems=False), sheet=False)
SGT = peasant('kettle', 1, STEEL)
char('sergeants-at-arms', SGT, lambda a, B: (right_spear(a, B), left_shield(a, B)), sheet=False)
# Lady Elise Duchard: a sorceress of the heavens: deep blue robes with silver stars, auburn hair, a star-topped staff
EL = H(SKY, SILV, hat='diadem', hair='red', robe=True, cloak=SKY, slim=0.9)


def el_pre(a, B):
    for x, y in ((170, 230), (230, 236), (200, 256), (182, 270), (220, 272)):
        a.dot(x, y, 4, SILV['l'], ink=1)


def star_head(a, x, y):
    IMP.star(a, x, y + 8, 20, SILV)


char('lady-elise-duchard', EL, lambda a, B: (staff_r(a, B, star_head), left_free(a, B)), pre=el_pre, sheet=False)


# ================================================================ BIG SHEET
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def add_big(key, fn, base, ov=1.6, vs=(), size=None):
    BIGS.add(key, fn, base, ov, size or canvas(base, ov))
    for j, v in enumerate(vs, 1):
        BIGS.add(f'{key}#v{j}', v, base, ov, size or canvas(base, ov))


def ride(a, eid, cx, cy, k=1.0):
    B, f = CH[eid]
    B.nolegs = True
    try:
        art = f()
    finally:
        B.nolegs = False
    embed(a, art, cx, cy, 200, 220, k, drop_shadow=True)


def ride_fn(a, B, fn, cx, cy, k=1.0):
    B.nolegs = True
    try:
        art = fn()
    finally:
        B.nolegs = False
    embed(a, art, cx, cy, 200, 220, k, drop_shadow=True)


def lance(a, cx, cy, k, m, s, length=380, up=110):
    """a heavy lance couched in the right fist (frame point 100, 284) of a rider embedded at (cx, cy) scale k, painted in bands"""
    hx, hy = cx + (100 - 200) * k, cy + (284 - 220) * k
    u = unit((-0.06, 1))
    A = add((hx, hy), u, -up * k); Bp = add((hx, hy), u, length * k)
    a.tube([A, Bp], 15 * k, m['b'], m['d'], m['l'])
    n = 7
    for i in range(n):
        if i % 2:
            p0 = add(A, u, (i / n) * (length + up) * k); p1 = add(A, u, ((i + 0.6) / n) * (length + up) * k)
            a.line([p0, p1], 15 * k, s['b'])
    tip = add(Bp, u, 30 * k)
    nn = perp(u)
    a.blob([add(Bp, nn, -8 * k), (*tip, 1), add(Bp, nn, 8 * k)], STEEL['b'], STEEL['d'], STEEL['l'])
    a.blob(ell(*add((hx, hy), u, -18 * k), 14 * k, 10 * k), STEEL['b'], STEEL['d'], STEEL['l'], ink=3)   # the vamplate


def saddle_cloth(a, p, s=WHITE, cx=240, y0=380, y1=560, w=70):
    a.blob([(cx - w, y0), (cx + w, y0), (cx + w + 4, y1), (cx - w - 4, y1)], p['b'], p['d'], p['l'], sharp=True, ink=4)
    a.line([(cx - w, y1 - 10), (cx + w, y1 - 10)], 12, s['b'])


def unicorn_horn(h, p=GILT):
    h.tube([(200, 650), (200, 742)], 12, p['b'], p['d'], p['l'])
    h.blob([(194, 736), (200, 770, 1), (206, 736)], p['b'], p['d'], p['l'], sharp=True, ink=3)
    for y in (668, 690, 712):
        h.line([(194, y), (206, y + 8)], 2.5, p['d'])


def steed(rider, coat=WHITE, mane=None, cloth=None, barding=None, chanfron=None, horn=None, w=480, h=960, k=1.2, rider_k=1.0, lance_c=None, extra=None):
    """a horse (or unicorn: horn=palette) from brt's knights: rider(a, cx, cy, k) puts the figure on. 30 x 60 = 480 x 960;
    40 x 60 = 640 x 960."""
    def draw():
        a = Big(w, h)
        cx = w / 2
        a.shadow(cx, h * 0.52, 110 * k / 1.2, 300 * k / 1.2)
        hh = fresh(400, 800, a)
        horse(hh, coat, mane or (pal('#e8e4da', '#a8a29a', '#ffffff') if coat is WHITE else MANE), cloth=None, barding=barding, chanfron=chanfron)
        if horn:
            unicorn_horn(hh, horn)
        top = (h - 800 * k) / 2 + 60 * k
        embed(a, hh, cx, top, 200, 60, k)
        if cloth:
            saddle_cloth(a, cloth[0], cloth[1], cx, top + 290 * k, top + 470 * k, 58 * k)
        if extra:
            extra(a, cx, top, k)
        ry = top + 317 * k
        rider(a, cx, ry, rider_k)
        if lance_c:
            lance(a, cx, ry, rider_k, *lance_c)
        return a
    return draw


def fwing(a, cx, cy, s, span, p, k=1.0):
    """a feathered wing (pegasus, hippogryph) from root (cx, cy) out to side s, span px: a smooth leading edge, a fan of
    rounded flight feathers on the trailing edge, feather lines over it (one blob: thin separate feathers read as sticks)"""
    X = lambda v: cx + s * v * span / 310
    Y = lambda v: cy + v * k
    pts = [(X(10), Y(-30)), (X(110), Y(-100)), (X(220), Y(-138)), (X(310), Y(-150), 1)]
    tips = [(300, -100), (282, -54), (252, -12), (214, 24), (168, 52), (116, 70), (60, 74)]
    prev = (310, -150)
    for tx, ty in tips:
        mx, my = (prev[0] + tx) / 2, (prev[1] + ty) / 2
        pts.append((X(mx - 18), Y(my - 10)))   # the notch between two feathers, pulled in toward the root
        pts.append((X(tx), Y(ty)))
        prev = (tx, ty)
    pts.append((X(10), Y(40)))
    a.blob(pts, p['b'], p['d'], p['l'])
    for tx, ty in tips[:-1]:
        a.line([(X(tx * 0.45), Y(ty * 0.3 - 40)), (X(tx * 0.88), Y(ty * 0.85 - 8))], 3.5, p['d'])
    a.line([(X(14), Y(-34)), (X(110), Y(-98)), (X(220), Y(-134))], 6, p['l'])


PEG = pal('#f6f4f8', '#aaa8bc', '#ffffff')
PEGW = pal('#f4f2fa', '#a8a6be', '#ffffff')


def pegasus(rider, size=640, coat=PEG, wing=PEGW, cloth=(BLUE, YELLOW), chanfron=None, rider_k=0.8, lance_c=None, royal=False):
    """40 x 40 (640) or 50 x 50 (800): a winged horse seen from above, wings spread wide, the rider on its back"""
    def draw():
        a = Big(size, size)
        c = size / 2
        hk = size / 640 * 0.7
        a.shadow(c, c + 10, size * 0.44, size * 0.4)
        hh = fresh(400, 800, a)
        horse(hh, coat, pal('#e8d8f4', '#9a88b4', '#ffffff') if not royal else pal('#f0dc90', '#a8902e', '#fff6c8'), chanfron=chanfron)
        embed(a, hh, c, c, 200, 400, hk)
        for s in (-1, 1):
            fwing(a, c + s * 30 * hk / 0.7, c - 40 * hk / 0.7, s, size * 0.4, wing, hk / 0.7)
            if royal:   # gilded flight feathers
                for i in range(3):
                    a.line([(c + s * size * (0.25 + i * 0.06), c - size * 0.2), (c + s * size * (0.3 + i * 0.06), c - size * 0.12)], 6, GILT['b'])
        if cloth:
            w2 = 56 * hk / 0.7
            y0, y1 = c - 30 * hk / 0.7, c + 60 * hk / 0.7
            a.blob([(c - w2, y0), (c + w2, y0), (c + w2 + 4, y1), (c - w2 - 4, y1)], cloth[0]['b'], cloth[0]['d'], cloth[0]['l'], sharp=True, ink=4)
            a.line([(c - w2, y1 - 8), (c + w2, y1 - 8)], 10, cloth[1]['b'])
        ry = c - 20 * hk / 0.7
        rider(a, c, ry, rider_k * size / 640)
        if lance_c:
            lance(a, c, ry, rider_k * size / 640, *lance_c, length=300, up=90)
        return a
    return draw


HIPF = pal('#b88a52', '#6a4a20', '#e4bc84')    # hippogryph knights' mounts: tawny feathers, a bay horse's rear
HIPH = BAY


def hippogryph(rider, feath=HIPF, hide=HIPH, tail=MANE, cloth=None, rider_k=1.0, lance_c=None, size=800, extra=None):
    """50 x 50 (800): an eagle's head, wings and taloned forelegs, a horse's hindquarters, hooves and tail, from above"""
    def draw():
        a = Big(size, size)
        c = size / 2
        q = size / 800
        X = lambda v: c + v * q
        Y = lambda v: c + v * q
        a.shadow(c, c + 20 * q, 340 * q, 330 * q)
        a.tube([(X(0), Y(-150)), (X(16), Y(-230)), (X(-14), Y(-300)), (X(10), Y(-350))], 30 * q, tail['b'], tail['d'], tail['l'], smoothc=True)
        for s in (-1, 1):   # hind legs, a horse's, hooves back
            limb(a, (X(s * 70), Y(-110)), (X(s * 150), Y(-176)), 58 * q, 42 * q, hide)
            a.blob(ell(X(s * 156), Y(-182), 20 * q, 16 * q, 10), WB.BLACK2['b'], WB.BLACK2['d'], None, ink=4)
        for s in (-1, 1):   # forelegs, an eagle's, talons forward
            hip, paw = (X(s * 74), Y(120)), (X(s * 140), Y(200))
            limb(a, hip, paw, 56 * q, 40 * q, feath)
            d = unit(V(hip, paw)); n = perp(d)
            for kk in (-1, 0, 1):
                bs = add(add(paw, d, 16 * q), n, kk * 13 * q)
                a.blob([add(bs, n, -6 * q), (*add(add(bs, d, 26 * q), n, kk * 6 * q), 1), add(bs, n, 6 * q)], GOLD['b'], GOLD['d'], None, sharp=True, ink=3)
        a.blob(ell(X(0), Y(-96), 112 * q, 108 * q, 16), hide['b'], hide['d'], hide['l'])   # the horse's rump
        a.blob(ell(X(0), Y(40), 98 * q, 150 * q, 16), feath['b'], feath['d'], feath['l'])
        for i in range(4):   # feather scallops where the coat turns to plumage
            a.line([(X(-80 + i * 40), Y(-30)), (X(-60 + i * 40), Y(-10)), (X(-40 + i * 40), Y(-30))], 4, feath['d'])
        for s in (-1, 1):
            fwing(a, X(s * 40), Y(0), s, 330 * q, feath, q * 1.1)
        if cloth:
            a.blob([(X(-70), Y(-70)), (X(70), Y(-70)), (X(76), Y(70)), (X(-76), Y(70))], cloth[0]['b'], cloth[0]['d'], cloth[0]['l'], sharp=True, ink=4)
            a.line([(X(-76), Y(60)), (X(76), Y(60))], 12 * q, cloth[1]['b'])
        a.blob(ell(X(0), Y(170), 66 * q, 60 * q, 14), feath['b'], feath['d'], feath['l'])
        EB.eagle_head(a, (X(0), Y(210)), 0.95 * q, feath)
        if extra:
            extra(a, X, Y, q)
        ry = Y(-20)
        rider(a, c, ry, rider_k * q)
        if lance_c:
            lance(a, c, ry, rider_k * q, *lance_c, length=300, up=100)
        return a
    return draw


R = lambda eid: (lambda a, x, y, k: ride(a, eid, x, y, k))
S30, S40, S50 = (30, 60), (40, 40), (50, 50)

# ---- Yeomen: 25 x 50, mounted peasants in light armour on unbarded horses; kits light lance, shortbow, shield
YLOOK = [peasant('kettle', 0, IRON), peasant('hood', 1, IRON), peasant('cap', 2, IRON)]
YCOAT = [BAY, pal('#8a7a6a', '#4a3e34', '#b8a898'), pal('#5a3a22', '#2a1a0c', '#8a6448')]


def yeoman(i, weapon='sword', shield=False, role=None, light_lance=False):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 420, 92, 250)
        hh = fresh(400, 800, a)
        horse(hh, YCOAT[i % 3], MANE)
        embed(a, hh, 200, 70, 200, 60, 1.0)
        a.blob([(150, 300), (250, 300), (254, 420), (146, 420)], BLUE['b'], BLUE['d'], BLUE['l'], sharp=True, ink=4)   # the saddle blanket
        a.line([(148, 410), (252, 410)], 10, YELLOW['b'])
        B = YLOOK[i % 3]
        B.nolegs = True
        f = figure(B, 'sword' if light_lance else weapon, shield, role)()
        B.nolegs = False
        embed(a, f, 200, 380, 200, 220, 0.9, drop_shadow=True)
        if light_lance:   # a light lance, a pennon in blue and yellow
            hx, hy = 200 - 90, 380 + 58
            a.tube([(hx + 6, hy - 90), (hx - 22, hy + 330)], 10, WOOD['b'], WOOD['d'], WOOD['l'])
            a.blob([(hx - 28, hy + 320), (hx - 22, hy + 356, 1), (hx - 16, hy + 320)], STEEL['b'], STEEL['d'], STEEL['l'], sharp=True, ink=3)
            a.blob([(hx - 18, hy + 250), (hx - 20, hy + 300), (hx - 52, hy + 276)], YELLOW['b'], YELLOW['d'], None, sharp=True, ink=2)
        return a
    return draw


for suf, w, sh, ll in (('', 'sword', False, False), ('-shield', 'sword', True, False), ('-spear', 'sword', False, True), ('-spear-shield', 'sword', True, True), ('-ranged', 'longbow', False, False)):
    add_big(f'tow-bre-yeomen{suf}', yeoman(0, w, sh, None, ll), (25, 50), vs=[yeoman(1, w, sh, None, ll), yeoman(2, w, sh, None, ll)])
add_big('tow-bre-yeomen-champion', yeoman(2, 'sword', True, 'champion'), (25, 50))
add_big('tow-bre-yeomen-standard', yeoman(0, 'sword', False, 'standard'), (25, 50))
add_big('tow-bre-yeomen-musician', yeoman(1, 'sword', False, 'musician'), (25, 50))


# ---- Hippogryph Knights: 50 x 50, knights in their colours on hippogryphs, lance and shield
def hknight(i, role=None):
    K = Knight(i)
    m, s = K.heraldry
    rf = lambda a, x, y, k: ride_fn(a, K, figure(K, 'sword', True, role), x, y, k)
    lc = (m, s) if role != 'musician' else None
    return hippogryph(rf, feath=[HIPF, pal('#8a6a4a', '#4a3420', '#b8986e'), pal('#c8b89a', '#807054', '#f0e4cc')][i % 3],
                      hide=[BAY, pal('#4a3a30', '#221812', '#7a6458'), GREY][i % 3], cloth=(m, s), lance_c=lc)


add_big('tow-bre-hippogryph-knights', hknight(0), S50, vs=[hknight(1), hknight(2)])
add_big('tow-bre-hippogryph-knights-champion', hknight(4, 'champion'), S50)
add_big('tow-bre-hippogryph-knights-standard', hknight(5, 'standard'), S50)
add_big('tow-bre-hippogryph-knights-musician', hknight(3, 'musician'), S50)


# ---- the Bombard: 50 x 75 (650 x 975, M.bombard's own frame), iron hoops painted blue, a fleur-de-lys shield on the sledge
def bombard():
    a = M.bombard(metal=IRON, hoop=pal('#3a5ea8', '#1c3264', '#7a9ee0'))()
    shape_shield(a, [(300, 150), (350, 150), (352, 186), (325, 214, 1), (298, 186)], BLUE, GILT)
    fleur(a, 325, 178, 1.0)
    return a


add_big('tow-bre-bombard', bombard, (50, 75), 1.3)

# ---- characters on the mounts they buy
LC_LORD = (BLUE, YELLOW)
add_big('tow-bre-lords-pegasus', pegasus(R('lords'), 640, lance_c=LC_LORD), S40)
add_big('tow-bre-lords-royal-pegasus', pegasus(R('lords'), 800, cloth=(BLUE, GILT), chanfron=GILT, lance_c=LC_LORD, royal=True), S50)
add_big('tow-bre-lords-baron-royal-hippogryph', hippogryph(R('lords-baron'), feath=pal('#d8c8a0', '#968056', '#f8ecd0'), hide=pal('#9a7a52', '#5a4426', '#c8a87c'),
                                                           cloth=(BLUE, GILT), lance_c=LC_LORD), S50)
add_big('tow-bre-handmaidens-of-the-lady-grail-damsel-warhorse', steed(R('handmaidens-of-the-lady-grail-damsel'), WHITE, cloth=(GREENC, WHITE)), S30)
add_big('tow-bre-handmaidens-of-the-lady-grail-damsel-pegasus', pegasus(R('handmaidens-of-the-lady-grail-damsel'), 640, cloth=(GREENC, WHITE)), S40)
add_big('tow-bre-handmaidens-of-the-lady-prophetess-warhorse', steed(R('handmaidens-of-the-lady-prophetess'), WHITE, cloth=(BLUE, GRAIL), chanfron=GILT), S30)
add_big('tow-bre-handmaidens-of-the-lady-prophetess-pegasus', pegasus(R('handmaidens-of-the-lady-prophetess'), 640, cloth=(BLUE, GRAIL), chanfron=GILT), S40)
add_big('tow-bre-sergeants-at-arms-horse', steed(R('sergeants-at-arms'), BAY, cloth=(BLUE, YELLOW)), S30)
# Louen: his warhorse barded in gilt, a pegasus, a royal pegasus, and Beaquis (white plumage, a palomino rear)
LLC = (CRIM, GILT)
add_big('tow-bre-louen-leoncoeur-warhorse', steed(R('louen-leoncoeur'), WHITE, cloth=(BLUE, GILT), barding=GILT, chanfron=GILT), S30)
add_big('tow-bre-louen-leoncoeur-pegasus', pegasus(R('louen-leoncoeur'), 640, cloth=(BLUE, GILT), chanfron=GILT), S40)
add_big('tow-bre-louen-leoncoeur-royal-pegasus', pegasus(R('louen-leoncoeur'), 800, cloth=(BLUE, GILT), chanfron=GILT, royal=True), S50)
add_big('tow-bre-louen-leoncoeur-beaquis', hippogryph(R('louen-leoncoeur'), feath=pal('#f2f0ea', '#aaa69c', '#ffffff'), hide=pal('#d8b070', '#8a6a30', '#f4d8a0'),
                                                      tail=pal('#f0e8d0', '#a89e84', '#ffffff'), cloth=(BLUE, GILT), rider_k=1.05), S50)
# Alberic: his warhorse in teal and white; Tempete, a storm-grey hippogryph
add_big('tow-bre-alberic-of-bordeleaux-warhorse', steed(R('alberic-of-bordeleaux'), GREY, cloth=(TEAL, SEAW), barding=STEEL, chanfron=STEEL), S30)
add_big('tow-bre-alberic-of-bordeleaux-tempete', hippogryph(R('alberic-of-bordeleaux'), feath=pal('#7a8a9a', '#3a4654', '#b4c4d4'), hide=pal('#4a5260', '#22262e', '#7a8494'),
                                                            tail=pal('#2a3038', '#0e1014', '#56606c'), cloth=(TEAL, SEAW), rider_k=1.05), S50)
add_big('tow-bre-repanse-of-lyonesse-warhorse', steed(R('repanse-of-lyonesse'), WHITE, cloth=(BLUE, WHITE), barding=STEEL, chanfron=STEEL), S30)
# Morgiana on Silvaron (a silver unicorn), Elise on Ariandir (a pearl unicorn, 40 x 60)
add_big('tow-bre-morgiana-the-fay-silvaron', steed(R('morgiana-the-fay'), SILV, mane=pal('#c8b8e8', '#7a6aa0', '#f0e8ff'), cloth=(LILAC, FAYS), horn=SILV), S30)
add_big('tow-bre-lady-elise-duchard', steed(R('lady-elise-duchard'), PEARL, mane=pal('#e8e4f4', '#a8a2b8', '#ffffff'), cloth=(SKY, SILV), horn=GILT, w=640, h=960, k=1.2, rider_k=1.05), (40, 60))
# the knights who always ride
add_big('tow-bre-bohemund-the-beastslayer', steed(R('bohemund-the-beastslayer'), BAY, cloth=(RED, YELLOW), barding=STEEL, chanfron=STEEL, lance_c=(RED, YELLOW)), S30)
add_big('tow-bre-tancred-ii', steed(R('tancred-ii'), WHITE, cloth=(GREENC, WHITE), barding=STEEL, chanfron=STEEL, lance_c=(GREENC, WHITE)), S30)
add_big('tow-bre-tristan-the-trobadour-tristan-the-trobadour', steed(R('tristan-the-trobadour-tristan-the-trobadour'), BAY, cloth=(PURPLE, YELLOW), barding=STEEL,
                                                                     chanfron=STEEL, lance_c=(PURPLE, YELLOW)), S30)
add_big('tow-bre-tristan-the-trobadour-jules-the-jester', steed(R('tristan-the-trobadour-jules-the-jester'), pal('#e8e0d0', '#a89e8a', '#ffffff'), cloth=(RED, YELLOW), rider_k=0.92), S30)
add_big('tow-bre-odo-of-outremer-odo-of-outremer', steed(R('odo-of-outremer-odo-of-outremer'), WHITE, cloth=(YELLOW, CRIM), barding=STEEL, chanfron=STEEL), S30)
add_big('tow-bre-odo-of-outremer-suliman-the-saracen', steed(R('odo-of-outremer-suliman-the-saracen'), GREY, mane=MANE, cloth=(CRIM, GILT)), S30)


import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('bre', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
