# LIZARDMEN, the gaps (Armies Project 9th edition) as TOKENS, prefix liz. Draws what the lz token
# module (tow_redraw_lz_token.py, prefix lz, MODULE['lz']) left as borrowed stand-ins: the Chameleon Stalker,
# Terrawings, the Ancient Salamander, the Dread Lizard and the named characters (Eternity Warden, Albino Champion, Serpent Prophet,
# Star Seer, Lone Stalker, Great Wanderer), the mounted named characters the mount table answered with a generic
# picture (a Toad on its palanquin, Ancient Mage-Lord, Sun Mage-Lord on Great Mount, Carnivore Rider on Old Carnivore, Sky Chief on Swift Glider),
# and every character on what it rides (Cold One, Horned One, Thunder Raptor, Raptor, Glider, Hornback, Feathered Serpent,
# Cave Drake, Hornback with an Engine of the Gods). Same lizard figure and palettes as lz (imported).
# Every key is tow-liz-<entry id>[-<mount>].
#
#   python3 tools/art/tow_redraw_liz.py svg ; tools/art/token-svg/shot.sh tools/art/token-liz <h>
#   python3 tools/art/tow_redraw_liz.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-liz-big <h>
#   python3 tools/art/tow_redraw.py write liz
import math
import os
import sys
from contextlib import contextmanager

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, local, limb, fist, haft, sword, spear, round_shield,
                           INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, BONE, IRON)
from tow_token_svg4 import RH, LH
from tow_token_lib import Sheet
from tow_humans import BLACKC, STEEL, limb3, left_free, left_shield, both_front, right_spear
from tow_woc_big import Big, embed, fresh, four_legs, dragon_head
import tow_redraw_lz_token as LZ
from tow_redraw_lz_token import Lizard, IGUANA, IGB, GECKO, FIN, KROX, JADEG, TPL, BELLY, SAUR, GECKOS, OLD
from tow_redraw_emp import figure

SHEET = Sheet(os.path.join(HERE, 'token-liz'))
BIGS = Sheet(os.path.join(HERE, 'token-liz-big'))
PX = 10
S25 = (25, 25)

# ---------------------------------------------------------------- colours
REDC = pal('#c8302a', '#7a1010', '#f07060')       # a red crest (Serpent Prophet's Red Crested Geckos)
BLUEC = pal('#3a6ac8', '#1a3474', '#82aaf0')      # a priest's blue crest
GLOW = pal('#7ad0ff', '#2a7ab0', '#e0f6ff')
STAR = pal('#f4e27a', '#a88a1a', '#fffbe0')
NIGHT = pal('#22305a', '#0e1630', '#4a5c94')       # the Palanquin of Constellations
STONE = pal('#8a8e86', '#464a44', '#bcc0b6')
TOAD = pal('#6aa8b4', '#326670', '#a8dce4')
TOAD2 = pal('#5a9a8a', '#2a5a4e', '#96d0c0')      # Sun Mage-Lord
DRIED = pal('#8a7e66', '#4a4232', '#b4aa90')      # Ancient Mage-Lord, dead for millennia
WRAP = pal('#c8bc98', '#8a7e5a', '#e8dcb8')
CAMO = pal('#7a6a9a', '#3e3058', '#aea0cc')        # a chameleon's shifting skin
CAMO2 = pal('#4a6a3a', '#22361a', '#7a9a66')       # Lone Stalker's jungle hide
OCHRE = pal('#b08a3a', '#5e4614', '#dcb870')
MOSS = pal('#4e7040', '#26381e', '#80a26c')        # Great Wanderer, the jungle spirit
VINE = pal('#3a8a3a', '#1a4a1a', '#7ac46a')
GREY = pal('#6a7a86', '#323c44', '#9aaab6')        # Albino Champion's old scarred hide
SAUR3 = pal('#7a6a52', '#3e3426', '#ae9c80')       # the Dread Lizard
CARNO = pal('#8a3a2a', '#4a1a10', '#c06a5a')
GRYM = pal('#6a3a5a', '#34182c', '#a06a8e')        # Old Carnivore
SALA = pal('#b03a1a', '#5e1606', '#e07a4a')        # the Ancient Salamander
FLAME = pal('#ff7a1a', '#c0300a', '#ffe08a')
SWIFT GLIDER = pal('#3a6aa8', '#1a3462', '#7aa2de')
TERRW = pal('#b88a3a', '#5e4416', '#e4bc70')       # Terrawings
STEG = pal('#7a8a5a', '#3e4a2a', '#aabc88')
STEG_OLD = pal('#8a7a6a', '#4a3e34', '#bcaa98')
GREAT MOUNT = pal('#5a7aa0', '#2a3a58', '#8eaed0')


# ---------------------------------------------------------------- the figure: lz's lizard with headdresses
def feather_fan(a, x, y, r, cols, n=7, spread=70, w=0.26):
    """a fan of feathers spread BEHIND (above) a head at (x, y)"""
    for i in range(n):
        t = math.radians(-spread + 2 * spread * i / max(1, n - 1))
        c = cols[i % len(cols)]
        mx, my = x + math.sin(t) * r * 0.62, y - math.cos(t) * r * 0.62
        a.blob(ell(mx, my, r * w, r * 0.5, 10, math.degrees(t)), c['b'], c['d'], c['l'], ink=3)
        a.line([(x + math.sin(t) * r * 0.2, y - math.cos(t) * r * 0.2), (x + math.sin(t) * r * 1.0, y - math.cos(t) * r * 1.0)], 3, c['d'])


class LZ2(Lizard):
    """lz's Lizard plus: fan (feather colours behind the head), hat (prime | band | stars | birdmask | scars | hood),
    mottle (spots over the tail and body), tail2 (a curl at the tail tip)."""
    def __init__(self, kind='lizard', scale=IGUANA, crest=FIN, plate=None, big=1.0, fan=None, hat=None, mottle=None, fanr=None):
        super().__init__(kind, scale, crest, plate, big)
        self.fan, self.hat, self.mottle, self.fanr = fan, hat, mottle, fanr

    def body(self, a):
        super().body(a)
        if self.mottle:
            for i, (x, y) in enumerate(((210, 150), (200, 112), (214, 182), (190, 84), (186, 204), (222, 214), (200, 240), (176, 226))):
                a.dot(x, y, 7 * self.big, self.mottle['b'] if i % 2 else self.mottle['d'])

    def top(self, a):
        k = self.big
        x, y, r = 200, 184, 32 * k
        if self.fan:
            feather_fan(a, x, y - r * 0.3, self.fanr or r * 2.3, self.fan)
        if self.hat == 'hood':   # a cowl of leaves over the shoulders
            for i in range(9):
                t = math.radians(-80 + i * 20)
                a.blob(ell(x + math.sin(t) * r * 1.5, y - math.cos(t) * r * 1.2 + 8, r * 0.42, r * 0.26, 8, math.degrees(t) + 90),
                       VINE['b'] if i % 2 else MOSS['b'], VINE['d'], VINE['l'], ink=3)
        super().top(a)
        if self.hat == 'prime':   # the Helm of the Prime Guardian: a tall gold helm, jade crest and cheek flanges
            for s in (-1, 1):
                a.blob([(x + s * r * 0.55, y - r * 0.2), (x + s * r * 1.1, y + r * 0.3, 1), (x + s * r * 0.6, y + r * 0.6)], TPL['b'], TPL['d'], TPL['l'], ink=3)
            a.blob(ell(x, y - r * 0.05, r * 0.86, r * 0.7, 14), TPL['b'], TPL['d'], TPL['l'], ink=4)
            a.blob([(x - r * 0.18, y + r * 0.4), (x - r * 0.22, y - r * 0.9), (x, y - r * 1.6, 1), (x + r * 0.22, y - r * 0.9), (x + r * 0.18, y + r * 0.4)],
                   JADEG['b'], JADEG['d'], JADEG['l'], ink=3)
            a.dot(x, y + r * 0.42, r * 0.14, '#3ab0ff', ink=2)
        elif self.hat == 'band':   # a gold brow band with a jade stone
            a.line([(x - r * 0.72, y + r * 0.05), (x, y - r * 0.2), (x + r * 0.72, y + r * 0.05)], 6 * k, TPL['b'], smoothc=True)
            a.dot(x, y - r * 0.18, r * 0.16, JADEG['b'], ink=2)
        elif self.hat == 'stars':   # a night-blue circlet set with gold stars
            a.line([(x - r * 0.74, y + r * 0.08), (x, y - r * 0.24), (x + r * 0.74, y + r * 0.08)], 8 * k, NIGHT['b'], smoothc=True)
            for t in (-0.55, -0.2, 0.2, 0.55):
                star(a, x + r * t, y - r * 0.12 + abs(t) * r * 0.3, r * 0.14, STAR)
        elif self.hat == 'birdmask':   # the Mask of Heavens: a gold bird face with a hooked beak over the snout
            a.blob([(x - r * 0.62, y + r * 0.1), (x + r * 0.62, y + r * 0.1), (x + r * 0.4, y + r * 1.1), (x, y + r * 1.75, 1), (x - r * 0.4, y + r * 1.1)],
                   TPL['b'], TPL['d'], TPL['l'], ink=4)
            for s in (-1, 1):
                a.blob(ell(x + s * r * 0.36, y + r * 0.5, r * 0.18, r * 0.12), '#1a1a10', '#000', None, ink=2)
                a.dot(x + s * r * 0.36, y + r * 0.5, r * 0.07, '#ffd23a')
            feather_fan(a, x, y - r * 0.1, r * 1.3, [BLUEC, GLOW, BLUEC], n=5, spread=50)
        elif self.hat == 'scars':   # old pale scars across head and shoulders
            for (p, q) in (((x - r * 0.6, y - r * 0.3), (x + r * 0.2, y + r * 0.5)), ((x + r * 0.2, y - r * 0.6), (x + r * 0.7, y)),
                           ((140, 180), (160, 204)), ((246, 176), (262, 198))):
                a.line([p, q], 4, '#d8d0b8')


def star(a, x, y, r, p):
    pts = []
    for i in range(10):
        t = math.radians(-90 + i * 36)
        rr = r if i % 2 == 0 else r * 0.45
        pts.append((x + math.cos(t) * rr, y + math.sin(t) * rr, 1))
    a.blob(pts, p['b'], p['d'], p['l'], sharp=True, ink=2)


def snake(a, pts, col, w=14):
    a.tube(pts, w, col['b'], col['d'], col['l'], smoothc=True)
    hx, hy = pts[-1]
    a.blob(ell(hx, hy, w * 0.8, w * 0.65), col['b'], col['d'], col['l'], ink=3)
    a.dot(hx - w * 0.3, hy, 2.2, '#ffd23a'); a.dot(hx + w * 0.3, hy, 2.2, '#ffd23a')


def pic(B, act, back=None, after=None, pre=None):
    """-> draw(): shadow, back, B.back, body, pre, act (arms and weapons), B.top (shoulders, head), after."""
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


CH = {}   # entry id -> (B, draw): every character's drawing, re-used for its mounted pictures


def char(eid, B, draw, size=None):
    CH[eid] = (B, draw)
    if size is None:
        SHEET.add(f'tow-liz-{eid}', draw, S25)
    elif size:
        SHEET.add(f'tow-liz-{eid}', draw, *size)


def ride(a, eid, cx, cy, k=1.0):
    """embed character eid's foot drawing, legs off, as a rider"""
    B, f = CH[eid]
    B.nolegs = True
    try:
        art = f()
    finally:
        B.nolegs = False
    embed(a, art, cx, cy, 200, 220, k, drop_shadow=True)


@contextmanager
def riders(*fns):
    """inside: each call of the lz module's on_it (in drawing order) is replaced by the next fn (a, cx, cy, k); None keeps lz's crewman"""
    orig = LZ.on_it
    q = list(fns)

    def fake(a, B, weapon, shield, role, cx, cy, k=1.0):
        f = q.pop(0) if q else None
        if f is None:
            orig(a, B, weapon, shield, role, cx, cy, k)
        else:
            f(a, cx, cy, k)
    LZ.on_it = fake
    try:
        yield
    finally:
        LZ.on_it = orig


def rider(eid, dk=1.0, dy=0):
    return lambda a, cx, cy, k: ride(a, eid, cx, cy + dy, k * dk)


# ---------------------------------------------------------------- weapons and hands
def staff_r(a, B, head=None, haftp=WOOD, foot=(78, 356), top=(88, 150)):
    limb3(a, B, (134, 194), (96, 226), (84, 270))
    haft(a, top, foot, 10, haftp)
    if head:
        head(a, *foot)
    fist(a, (84, 270), B.fr, B.hand, (0, 1))


def orb_head(p):
    return lambda a, x, y: a.blob(ell(x, y + 8, 16, 16), p['b'], p['d'], p['l'])


def star_head(a, x, y):
    a.blob(ell(x, y + 6, 22, 22), NIGHT['b'], NIGHT['d'], NIGHT['l'], ink=3)
    star(a, x, y + 6, 20, STAR)


def mace_r(a, B, H=(98, 286), u=(-0.15, 1), head=STONE, gem=None, L=78):
    """a short mace in the right hand, a round spiked head"""
    limb3(a, B, (134, 194), (92, 238), H)
    uu = unit(u)
    E = add(H, uu, L)
    haft(a, add(H, uu, -22), E, 11, WOOD)
    for i in range(8):
        t = 2 * math.pi * i / 8
        a.blob([(E[0] + math.cos(t - 0.3) * 18, E[1] + math.sin(t - 0.3) * 18), (E[0] + math.cos(t) * 32, E[1] + math.sin(t) * 32, 1),
                (E[0] + math.cos(t + 0.3) * 18, E[1] + math.sin(t + 0.3) * 18)], head['l'], head['d'], None, sharp=True, ink=2)
    a.blob(ell(E[0], E[1], 22, 22), head['b'], head['d'], head['l'])
    if gem:
        a.dot(E[0], E[1], 9, gem['b'], ink=2)
    fist(a, H, B.fr, B.hand, (0, 1))


def star_mace(a, B):
    """the Star-stone Mace, a great weapon held across the front, a blue star-stone in its gold head"""
    def w():
        u = unit(V(RH, LH))
        A = add(RH, u, -40); E = add(LH, u, 52)
        haft(a, A, E, 12, WOOD)
        for i in range(6):
            t = 2 * math.pi * i / 6
            a.blob([(E[0] + math.cos(t - 0.35) * 18, E[1] + math.sin(t - 0.35) * 18), (E[0] + math.cos(t) * 34, E[1] + math.sin(t) * 34, 1),
                    (E[0] + math.cos(t + 0.35) * 18, E[1] + math.sin(t + 0.35) * 18)], TPL['b'], TPL['d'], TPL['l'], sharp=True, ink=3)
        a.blob(ell(E[0], E[1], 24, 24), TPL['b'], TPL['d'], TPL['l'])
        a.blob(ell(E[0], E[1], 13, 13), GLOW['b'], GLOW['d'], GLOW['l'], ink=2)
    both_front(a, B, w)


def great_blade(a, B, p=JADEG, edge=TPL):
    """the Sacred Blade of Featherlord: a broad blade held low across the front, an obsidian-dark core and a gold edge"""
    def w():
        u = unit(V(RH, LH)); f = local(LH, u, 1)
        haft(a, add(RH, u, -30), add(LH, u, 14), 12, LEATH)
        a.blob(ell(*f(18, 0), 10, 22, 10), edge['b'], edge['d'], edge['l'], ink=3)
        a.blob([f(26, -16), f(110, -20), (*f(150, 0), 1), f(110, 20), f(26, 16)], edge['b'], edge['d'], edge['l'], sharp=True)
        a.blob([f(32, -9), f(104, -11), (*f(132, 0), 1), f(104, 11), f(32, 9)], p['b'], p['d'], p['l'], sharp=True, ink=2)
    both_front(a, B, w)


def wavy_blade(a, B, H=(100, 284), u=(-0.2, 1), p=pal('#4a9a5a', '#1e4a28', '#8ad89a')):
    """the Blade of the Serpent's Tongue: a wavy, venom-green blade"""
    limb3(a, B, (134, 194), (94, 238), H)
    uu = unit(u); f = local(H, uu, 1)
    a.blob(ell(*f(-4, 0), 9, 18, 10, math.degrees(math.atan2(uu[1], uu[0]))), TPL['b'], TPL['d'], TPL['l'], ink=3)
    pts = [f(6, -8)]
    for i in range(1, 6):
        pts.append(f(6 + i * 18, (-12 if i % 2 else -4)))
    pts.append((*f(112, 0), 1))
    for i in range(5, 0, -1):
        pts.append(f(6 + i * 18, (4 if i % 2 else 12)))
    pts.append(f(6, 8))
    a.blob(pts, p['b'], p['d'], p['l'])
    fist(a, H, B.fr, B.hand, (0, 1))


def blowpipe(a, B, p=WOOD, L=196, bands=None):
    """a long blowpipe held in both hands, its mouth end under the snout"""
    limb3(a, B, (134, 194), (150, 252), (190, 280))
    limb3(a, B, (266, 194), (252, 262), (210, 324))
    a.tube([(200, 210), (200, 210 + L)], 11, p['b'], p['d'], p['l'])
    for t in (bands or ()):
        a.line([(194, 210 + L * t), (206, 210 + L * t)], 5, bands_col(p))
    fist(a, (190, 280), B.fr, B.hand, (0, 1))
    fist(a, (210, 324), B.fr, B.hand, (0, 1))


def bands_col(p):
    return p['d']


def glow_hand(a, B):
    """the Hand of the Gods: a gold gauntlet blazing with light"""
    limb3(a, B, (266, 194), (302, 240), (282, 282))
    a.blob(ell(282, 286, 30, 30), GLOW['l'], GLOW['b'], None, ink=0)
    fist(a, (282, 282), B.fr, TPL, (0, 1))
    for i in range(8):
        t = 2 * math.pi * i / 8
        a.line([(282 + math.cos(t) * 24, 284 + math.sin(t) * 24), (282 + math.cos(t) * 40, 284 + math.sin(t) * 40)], 4, GLOW['b'])


def sky_blade(a, B):
    """the Blade of Ancient Skies: a pale blue star-metal sword"""
    H = (100, 284)
    limb3(a, B, (134, 194), (94, 238), H)
    sword(a, H, unit((-0.2, 1)), 104, pal('#8ac8f0', '#3a78a8', '#e0f4ff'), guard=TPL)
    fist(a, H, B.fr, B.hand, (0, 1))


def lance_r(a, B):
    """the Revered Spear of Sky City, a light lance held forward"""
    limb3(a, B, (134, 194), (96, 214), (86, 172))
    spear(a, (92, 90), (70, 392), 11, TPL, WOOD, 52)
    a.blob([(66, 300), (52, 336), (78, 322)], REDC['b'], REDC['d'], None, sharp=True, ink=2)
    fist(a, (86, 172), B.fr, B.hand, (0, -1))


def plaque(a, B):   # the Plaque of Snakelord on the chest
    a.blob(ell(200, 238, 24, 20), TPL['b'], TPL['d'], TPL['l'], ink=3)
    a.line([(186, 234), (194, 244), (202, 232), (210, 244), (216, 236)], 4, JADEG['d'])


def key_belt(a, B):   # the Key to the Eternity Chamber
    a.line([(222, 250), (236, 262)], 5, TPL['d'])
    a.blob(ell(240, 266, 8, 8), TPL['b'], TPL['d'], None, ink=2)


def leaf_cape(a, B):
    for i in range(7):
        x = 140 + i * 20
        a.blob(ell(x, 200 - abs(i - 3) * 6, 18, 34, 8, (i - 3) * 12), VINE['b'] if i % 2 else MOSS['b'], VINE['d'], VINE['l'], ink=3)


def vines(a, B):   # vines and moss draped over a jungle spirit's shoulders
    for s in (-1, 1):
        a.tube([(200 + s * 40, 168), (200 + s * 70, 186), (200 + s * 84, 214), (200 + s * 74, 240)], 9, VINE['b'], VINE['d'], VINE['l'], smoothc=True)
        for t in ((200 + s * 70, 186), (200 + s * 82, 222)):
            a.blob(ell(t[0], t[1], 10, 6, 8, 30 * s), VINE['l'], VINE['d'], None, ink=2)
    for i, y in enumerate((120, 96, 150, 72)):   # the Blessed Mark: pale glyph dots down the tail
        a.dot(200 + (6 if i % 2 else -6), y, 6, '#e8f4ff', ink=2)


# ---------------------------------------------------------------- the characters on foot
# the generic characters as their riders: the Lizard leader is lz's Oldblood; a Gecko Chief and a Gecko Priest
LEADER = OLD
CH['lizard-leaders'] = (LEADER, figure(LEADER, 'spear', True))
CHIEF = LZ2('gecko', GECKO, FIN, plate=None, big=0.88, fan=[FIN, REDC, TPL], hat='band')
CHIEF.gaunt = TPL
CH['gecko-chiefs'] = (CHIEF, figure(CHIEF, 'spear', True))
PRIEST = LZ2('gecko', pal('#5ab0c8', '#2a6a7a', '#9ae0f0'), BLUEC, big=0.88, fan=[BLUEC, TPL, JADEG], hat='band')
CH['gecko-priests'] = (PRIEST, pic(PRIEST, lambda a, B: (staff_r(a, B, orb_head(GLOW)), left_free(a, B))))

# Eternity Warden, the Eternity Warden: a temple guard in the Helm of the Prime Guardian, the Star-stone Mace
ETERNITY WARDEN = LZ2('lizard', JADEG, TPL, plate=TPL, big=1.1, hat='prime')
char('eternity-warden', ETERNITY WARDEN, pic(ETERNITY WARDEN, star_mace, pre=key_belt))

# Albino Champion, the Great White Lizard: an old scarred lizard, the Mace of Ulumak, the stone Shield of Aeons
GORROK = LZ2('lizard', pal('#c8c8b8', '#7a7a6a', '#f0f0e4'), REDC, big=1.12, hat='scars')
GORROK.shield_face, GORROK.shield_rim = STONE, TPL


def gorrok_act(a, B):
    mace_r(a, B, head=TPL, gem=JADEG)
    left_shield(a, B, r=58)
    for t in range(8):   # the sun glyph carved into the shield
        ang = 2 * math.pi * t / 8
        a.line([(280 + math.cos(ang) * 14, 276 + math.sin(ang) * 9), (280 + math.cos(ang) * 34, 276 + math.sin(ang) * 21)], 4, TPL['d'])
    a.blob(ell(280, 276, 12, 8), TPL['b'], TPL['d'], None, ink=2)


char('albino-champion', GORROK, pic(GORROK, gorrok_act))

# the Chameleon Stalker: a chameleon gecko in shifting violet, spots, a long wooden blowpipe, a cowl of leaves
STALK = LZ2('gecko', CAMO, pal('#5a9a5a', '#2a4e2a', '#8ac88a'), big=0.9, mottle=pal('#c890d8', '#4a6a3a', '#e0c0ea'), hat='hood')
char('chameleon-stalker', STALK, pic(STALK, lambda a, B: blowpipe(a, B, WOOD, 150, (0.3, 0.6))), size=((20, 20), 1.6, (400, 400)))

# Lone Stalker: a jungle-green chameleon with ochre spots, a leaf cape, the Golden Blowpipe of P'Toohee
OXY = LZ2('gecko', CAMO2, OCHRE, big=0.92, mottle=OCHRE, fan=[OCHRE, REDC, OCHRE], fanr=50)
char('lone-stalker', OXY, pic(OXY, lambda a, B: blowpipe(a, B, TPL, 156, (0.15, 0.5, 0.85)), back=leaf_cape), size=((20, 20), 1.6, (400, 400)))


# Serpent Prophet, Prophet of Snakelord (40 x 40): a red-crested gecko in a red and gold headdress, the Blade of the
# Serpent's Tongue, the Plaque of Snakelord on his chest, sacred serpents coiling round him
TEHEN = LZ2('gecko', GECKO, REDC, big=0.95, fan=[REDC, TPL, REDC, JADEG], hat='band')
CH['serpent-prophet'] = (TEHEN, pic(TEHEN, lambda a, B: (wavy_blade(a, B), left_free(a, B)), pre=plaque))
SN = [REDC, pal('#e8c02a', '#8a6a0a', '#fff08a'), pal('#3a8ac8', '#1a4474', '#7ac0f0'), pal('#3aa04a', '#1a5022', '#7ad48a')]


def serpent prophet():
    a = Big(640, 640)
    a.shadow(320, 340, 230, 210)
    for i, (pts) in enumerate((((150, 470), (110, 420), (140, 370), (100, 330)), ((490, 470), (540, 420), (500, 360), (540, 310)),
                              ((200, 540), (260, 560), (320, 530), (370, 560)), ((420, 160), (480, 190), (500, 240), (540, 260)))):
        snake(a, list(pts), SN[i % 4], 18)
    embed(a, CH['serpent-prophet'][1](), 320, 330, 200, 220, 1.3, drop_shadow=True)
    snake(a, [(250, 470), (220, 500), (180, 520), (150, 560)], SN[2], 14)
    return a


SHEET.add('tow-liz-serpent-prophet', lambda: serpent prophet(), (40, 40), 1.6, (640, 640))


# Star Seer (40 x 40): a gecko priest on the Palanquin of Constellations, a night-blue disc of gold stars and the
# rings of an orrery, the Stellar Staff
TETTO = LZ2('gecko', pal('#5ab0c8', '#2a6a7a', '#9ae0f0'), pal('#e8c02a', '#8a6a0a', '#fff08a'), big=0.9, fan=[NIGHT, STAR, NIGHT], hat='stars')
CH['star-seer'] = (TETTO, pic(TETTO, lambda a, B: (staff_r(a, B, star_head, haftp=TPL), left_free(a, B))))


def star seer():
    a = Big(640, 640)
    cx, cy = 320, 330
    a.shadow(cx, cy + 30, 240, 210)
    a.blob([(cx - 210, cy - 190), (cx + 210, cy - 190), (cx + 220, cy + 200), (cx - 220, cy + 200)], TPL['b'], TPL['d'], TPL['l'], sharp=True)
    a.blob(ell(cx, cy, 190, 175, 24), NIGHT['b'], NIGHT['d'], NIGHT['l'])
    pts = [(cx - 130, cy - 60), (cx - 70, cy - 120), (cx + 20, cy - 140), (cx + 110, cy - 90), (cx + 150, cy + 10), (cx + 90, cy + 120), (cx - 40, cy + 140), (cx - 140, cy + 70)]
    a.line(pts[:4], 3, STAR['d']); a.line(pts[4:], 3, STAR['d'])
    for i, (x, y) in enumerate(pts):
        star(a, x, y, 14 if i % 3 == 0 else 9, STAR)
    for rx, ry, rot in ((160, 60, 20), (150, 70, -35)):   # the orrery rings
        a.raw('<ellipse cx="%d" cy="%d" rx="%d" ry="%d" transform="rotate(%d %d %d)" fill="none" stroke="%s" stroke-width="7"/>' % (cx, cy, rx, ry, rot, cx, cy, TPL['b']))
    for x, y in ((cx - 150, cy - 50), (cx + 140, cy + 60), (cx + 110, cy - 90)):
        a.blob(ell(x, y, 14, 14), TPL['l'], TPL['d'], None, ink=2)
    for s in (-1, 1):
        for t in (-1, 1):
            a.blob(ell(cx + s * 205, cy + t * 190, 20, 20), JADEG['b'], JADEG['d'], JADEG['l'], ink=3)
    ride(a, 'star-seer', cx, cy + 10, 1.25)
    return a


SHEET.add('tow-liz-star-seer', lambda: star seer(), (40, 40), 1.6, (640, 640))


# Great Wanderer (40 x 40): a crocodilian jungle spirit, mossy and vine-hung, the glyphs of the Blessed Mark down
# his back, the Sacred Blade of Featherlord
GREAT WANDERER = LZ2('krox', MOSS, pal('#3aa0b0', '#1a5058', '#7ad8e4'), big=1.0)
CH['great-wanderer'] = (GREAT WANDERER, pic(GREAT WANDERER, great_blade, after=vines))


def great wanderer():
    a = Big(640, 640)
    a.shadow(320, 340, 230, 200)
    embed(a, CH['great-wanderer'][1](), 320, 330, 200, 220, 1.45, drop_shadow=True)
    return a


SHEET.add('tow-liz-great-wanderer', lambda: great wanderer(), (40, 40), 1.6, (640, 640))


# Terrawings (25 x 25): a small pterosaur, wings spread, a long beak
def terrawing():
    a = Art(); a.shadow(200, 222, 150, 70)
    P = TERRW
    cx, y = 200, 200
    for s in (-1, 1):
        a.blob([(cx + s * 20, y - 20), (cx + s * 90, y - 50), (cx + s * 166, y - 20, 1), (cx + s * 136, y + 10), (cx + s * 154, y + 40, 1), (cx + s * 90, y + 30), (cx + s * 24, y + 40)],
               P['b'], P['d'], P['l'])
        a.line([(cx + s * 24, y - 16), (cx + s * 92, y - 46), (cx + s * 160, y - 20)], 5, P['d'])
        for t in (0.45, 0.75):
            a.line([(cx + s * 92, y - 44), (cx + s * (60 + 120 * t), y + 32)], 3, P['d'])
    a.blob(ell(cx, y, 24, 56, 12), P['b'], P['d'], P['l'])
    a.blob([(cx - 10, y - 50), (cx, y - 100, 1), (cx + 10, y - 50)], P['d'], '#2a1a08', None, sharp=True, ink=3)   # the short tail
    a.blob(ell(cx, y + 64, 20, 18), P['b'], P['d'], P['l'])
    a.blob([(cx - 12, y + 74), (cx + 12, y + 74), (cx + 4, y + 150), (cx, y + 160, 1), (cx - 4, y + 150)], BONE['b'], BONE['d'], BONE['l'], ink=3)   # the beak
    a.blob([(cx - 8, y + 56), (cx, y + 12, 1), (cx + 8, y + 56)], REDC['b'], REDC['d'], None, sharp=True, ink=2)   # a red head crest
    for s in (-1, 1):
        a.dot(cx + s * 12, y + 70, 4, '#ffd23a', ink=1)
    return a


SHEET.add('tow-liz-terrawings', lambda: terrawing(), S25)


# ---------------------------------------------------------------- big (10 px per mm)
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def add_big(key, fn, base, ov=1.3, size=None):
    BIGS.add(key, fn, base, ov, size or canvas(base, ov))


def into(frame, w, h, k, cx=None, cy=None, ocx=None, ocy=None, shadow=None):
    """embed a sub-frame into a new Big(w, h) at scale k, centred unless told"""
    a = Big(w, h)
    if shadow:
        a.shadow(*shadow)
    embed(a, frame, w / 2 if cx is None else cx, h / 2 if cy is None else cy, frame.w / 2 if ocx is None else ocx, frame.h / 2 if ocy is None else ocy, k, drop_shadow=True)
    return a


# ---- the Toad: a great frog seated cross-legged, a gold headdress, on a floating palanquin of gold and jade
def palanquin(a, cx, cy, w, h, rim=TPL, inner=JADEG):
    a.blob([(cx - w, cy - h), (cx + w, cy - h), (cx + w + 10, cy + h), (cx - w - 10, cy + h)], rim['b'], rim['d'], rim['l'], sharp=True)
    a.blob([(cx - w + 30, cy - h + 30), (cx + w - 30, cy - h + 30), (cx + w - 24, cy + h - 30), (cx - w + 24, cy + h - 30)], inner['b'], inner['d'], inner['l'], sharp=True, ink=3)
    n = 5
    for i in range(n):   # glyph tiles round the rim
        t = (i + 0.5) / n
        for (x, y) in ((cx - w + 2 * w * t, cy - h + 15), (cx - w - 4 + (2 * w + 8) * t, cy + h - 15)):
            a.blob([(x - 10, y - 8), (x + 10, y - 8), (x + 10, y + 8), (x - 10, y + 8)], rim['d'], '#3a2a08', None, sharp=True, ink=0)
            a.dot(x, y, 4, rim['l'])
    for s in (-1, 1):
        for t in (-1, 1):
            a.blob(ell(cx + s * w, cy + t * h, 22, 22), inner['b'], inner['d'], inner['l'], ink=3)


def toad_art(a, cx, cy, k, skin=TOAD, ancient mage-lord=False, gold=TPL):
    X = lambda v: cx + v * k
    Y = lambda v: cy + v * k
    R = lambda v: v * k
    belly = WRAP if ancient mage-lord else BELLY
    for s in (-1, 1):   # folded legs and webbed feet at the sides
        a.blob(ell(X(s * 130), Y(40), R(70), R(48), 14, s * 25), skin['b'], skin['d'], skin['l'])
        a.blob(ell(X(s * 92), Y(128), R(42), R(24), 12), skin['b'], skin['d'], skin['l'], ink=3)
        for t in (-1, 0, 1):
            a.dot(X(s * 92 + t * 22), Y(146), R(7), skin['l'], ink=2)
    a.blob(ell(X(0), Y(-30), R(150), R(128), 18), skin['b'], skin['d'], skin['l'])
    if ancient-mage-lord:   # the old bandages, the dried hide
        for y in (-110, -70, -30, 10):
            a.line([(X(-120), Y(y + 10)), (X(120), Y(y - 10))], R(10), WRAP['b'])
            a.line([(X(-120), Y(y + 16)), (X(120), Y(y - 4))], R(2), WRAP['d'])
    else:
        for (x, y) in ((-60, -100), (40, -120), (90, -60), (-100, -40), (0, -70), (70, 0)):
            a.dot(X(x), Y(y), R(9), skin['d'])
    a.blob(ell(X(0), Y(20), R(96), R(70), 14), belly['b'], belly['d'], belly['l'], ink=3)
    for s in (-1, 1):   # arms resting forward, three long fingers
        a.tube([(X(s * 120), Y(-30)), (X(s * 138), Y(50)), (X(s * 84), Y(108))], R(40), skin['b'], skin['d'], skin['l'], smoothc=True)
        a.blob(ell(X(s * 80), Y(116), R(26), R(20)), skin['b'], skin['d'], skin['l'], ink=3)
        for t in (-1, 0, 1):
            a.tube([(X(s * 80 + t * 14), Y(124)), (X(s * 80 + t * 18), Y(146))], R(9), skin['l'], skin['d'])
    # the headdress behind the head: a fan of gold plates and jade stones
    for i in range(7):
        t = math.radians(-66 + i * 22)
        mx, my = X(math.sin(t) * 110), Y(10 - math.cos(t) * 110)
        a.blob(ell(mx, my, R(26), R(50), 10, math.degrees(t)), gold['b'], gold['d'], gold['l'], ink=3)
        a.dot(X(math.sin(t) * 140), Y(10 - math.cos(t) * 140), R(11), JADEG['b'], ink=2)
    a.blob(ell(X(0), Y(70), R(118), R(80), 18), skin['b'], skin['d'], skin['l'])   # the broad head
    if ancient-mage-lord:   # the Golden Death Mask over his face
        a.blob(ell(X(0), Y(84), R(100), R(64), 16), gold['b'], gold['d'], gold['l'], ink=4)
        for s in (-1, 1):
            a.blob(ell(X(s * 46), Y(70), R(22), R(10), 10, -12 * s), '#1a1408', '#000', None, ink=2)
        a.line([(X(-50), Y(112)), (X(0), Y(122)), (X(50), Y(112))], R(6), gold['d'], smoothc=True)
        a.dot(X(0), Y(40), R(12), REDC['b'], ink=2)
    else:
        a.line([(X(-88), Y(100)), (X(0), Y(128)), (X(88), Y(100))], R(6), skin['d'], smoothc=True)   # the wide mouth
        for s in (-1, 1):
            a.blob(ell(X(s * 62), Y(52), R(28), R(26)), skin['b'], skin['d'], skin['l'], ink=3)
            a.dot(X(s * 62), Y(56), R(17), '#ffd23a', ink=2)
            a.blob(ell(X(s * 62), Y(56), R(4), R(12)), INK, INK, None, ink=0)
    a.line([(X(-96), Y(30)), (X(0), Y(8)), (X(96), Y(30))], R(12), gold['b'], smoothc=True)   # the gold band over the brow
    a.dot(X(0), Y(10), R(12), JADEG['b'], ink=2)


def banner(a, x0, y0, x1, y1, p, emblem=None):
    """a banner on a pole from (x0, y0) (in the hands / on the back) to (x1, y1) (its top, up)"""
    a.tube([(x0, y0), (x1, y1)], 12, WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob([(x1, y1 + 10), (x1 + 120, y1 + 20), (x1 + 110, y1 + 70, 1), (x1 + 130, y1 + 120), (x1, y1 + 110)], p['b'], p['d'], p['l'])
    if emblem:
        emblem(a, x1 + 60, y1 + 64)
    a.blob(ell(x1, y1, 12, 12), TPL['b'], TPL['d'], TPL['l'], ink=3)


def sun(a, x, y, r=26):
    for i in range(12):
        t = 2 * math.pi * i / 12
        a.blob([(x + math.cos(t - 0.15) * r, y + math.sin(t - 0.15) * r), (x + math.cos(t) * r * 1.6, y + math.sin(t) * r * 1.6, 1),
                (x + math.cos(t + 0.15) * r, y + math.sin(t + 0.15) * r)], TPL['l'], TPL['d'], None, sharp=True, ink=2)
    a.blob(ell(x, y, r, r), TPL['b'], TPL['d'], TPL['l'], ink=3)
    a.dot(x, y, r * 0.45, '#ff9a2a', ink=2)


def serpent_glyph(a, x, y):
    a.tube([(x - 30, y + 30), (x - 10, y + 6), (x + 14, y + 20), (x + 26, y - 10), (x + 6, y - 30)], 12, JADEG['b'], JADEG['d'], JADEG['l'], smoothc=True)
    a.blob(ell(x + 6, y - 32, 10, 8), JADEG['b'], JADEG['d'], None, ink=2)


SKINKA = LZ2('gecko', GECKO, FIN, big=0.85)


def toad(ancient mage-lord=False):
    """50 x 50 at 1.6 = 800 x 800"""
    def draw():
        a = Big(800, 800)
        cx, cy = 400, 410
        a.shadow(cx + 20, cy + 40, 300, 280)
        if ancient-mage-lord:   # the Standard of the Sacred Serpent behind him
            banner(a, cx + 110, cy - 40, cx + 110, cy - 300, pal('#2a8a5a', '#104a2a', '#6ac89a'), serpent_glyph)
        palanquin(a, cx, cy, 230, 220, TPL, DRIED if ancient mage-lord else JADEG)
        toad_art(a, cx, cy - 10, 1.18, DRIED if ancient mage-lord else TOAD, ancient mage-lord)
        # the Gecko Attendant at the front corner
        embed(a, figure(SKINKA, 'spear', False)(), cx - 205, cy + 170, 200, 220, 0.62, drop_shadow=True)
        return a
    return draw


add_big('tow-liz-toad-mage-priest', toad(False), (50, 50), 1.6)
add_big('tow-liz-ancient-mage-lord', toad(True), (50, 50), 1.6)


# ---- hornbacks: lz's hornback with the howdah or engine of each rider; drawn 780 x 1300 and set at 0.833 into 650 x 1300 (50 x 100)
def steg_frame(S=STEG, frill=FIN, top='blowpipe', crew=(), toad=None):
    o = Big(780, 1300)
    cx = 390
    o.tube([(cx, 500), (cx + 50, 340), (cx - 30, 220), (cx + 20, 120)], 70, S['b'], S['d'], S['l'], smoothc=True)
    four_legs(o, cx, S, BONE, front=520, back=880)
    o.blob(ell(cx, 700, 230, 290, 18), S['b'], S['d'], S['l'])
    for y in range(450, 960, 60):
        o.blob([(cx - 14, y), (cx, y - 44, 1), (cx + 14, y)], frill['b'], frill['d'], None, sharp=True, ink=3)
    o.blob(ell(cx, 1010, 230, 120, 18), frill['b'], frill['d'], frill['l'])   # the great frill
    for i in range(9):
        t = math.radians(200 + i * 17.5)
        o.dot(cx + math.cos(t) * 196, 1010 + math.sin(t) * 98 + 30, 9, frill['d'])
    o.blob(ell(cx, 1060, 130, 110, 16), S['b'], S['d'], S['l'])
    for s in (-1, 1):
        o.blob([(cx + s * 50, 1100), (cx + s * 70, 1240, 1), (cx + s * 90, 1100)], BONE['b'], BONE['d'], BONE['l'])
        o.dot(cx + s * 70, 1060, 11, '#ffd23a', ink=2)
    o.blob([(cx - 20, 1140), (cx, 1220, 1), (cx + 20, 1140)], BONE['b'], BONE['d'], BONE['l'])
    if top == 'palanquin':
        palanquin(o, cx, 700, 170, 160, TPL, JADEG)
    else:
        o.blob([(cx - 170, 560), (cx + 170, 560), (cx + 170, 840), (cx - 170, 840)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)   # the howdah
        for x in (cx - 170, cx + 170):
            for y in (560, 840):
                o.blob(ell(x, y, 18, 18), TPL['b'], TPL['d'], TPL['l'], ink=3)
    if top == 'engine':   # the Engine of the Gods: a gold sun-disc engine, crackling with light
        o.blob(ell(cx, 680, 116, 116, 16), TPL['b'], TPL['d'], TPL['l'])
        for i in range(12):
            t = 2 * math.pi * i / 12
            o.blob([(cx + math.cos(t - 0.1) * 108, 680 + math.sin(t - 0.1) * 108), (cx + math.cos(t) * 146, 680 + math.sin(t) * 146, 1),
                    (cx + math.cos(t + 0.1) * 108, 680 + math.sin(t + 0.1) * 108)], TPL['l'], TPL['d'], None, sharp=True, ink=3)
        o.blob(ell(cx, 680, 66, 66), GLOW['b'], GLOW['d'], GLOW['l'])
        o.blob(ell(cx, 680, 30, 30), '#ffffff', GLOW['b'], None, ink=0)
    elif top == 'blowpipe':
        o.tube([(cx, 600), (cx, 900)], 38, WOOD['l'], WOOD['d'], WOOD['b'])   # the giant blowpipe
        o.blob(ell(cx, 904, 22, 12), '#1a1208', '#000', None, ink=3)
    if toad:
        toad(o, cx)
    for f, (x, y, k) in crew:
        f(o, x, y, k)
    return o


def crewman(i, w='spear', red=False):
    def f(o, x, y, k):
        B = GECKOS[2] if red else GECKOS[i % 3]
        B.nolegs = True
        try:
            art = figure(B, w, False)()
        finally:
            B.nolegs = False
        embed(o, art, x, y, 200, 220, k, drop_shadow=True)
    return f


def charf(eid):
    return lambda o, x, y, k: ride(o, eid, x, y, k)


def steg_pic(**kw):
    def draw():
        return into(steg_frame(**kw), 650, 1300, 0.833, shadow=(325, 660, 250, 470))
    return draw


cx_ = 390
add_big('tow-liz-gecko-chiefs-hornback',
        steg_pic(crew=[(crewman(0), (cx_ - 100, 640, 0.85)), (crewman(1), (cx_ + 100, 640, 0.85)), (crewman(2), (cx_ + 100, 790, 0.85)),
                       (charf('gecko-chiefs'), (cx_ - 100, 790, 1.05))]), (50, 100), 1.3)
add_big('tow-liz-gecko-priests-engine-of-the-gods',
        steg_pic(S=STEG_OLD, top='engine', crew=[(crewman(0), (cx_ - 120, 600, 0.82)), (crewman(1), (cx_ + 120, 600, 0.82)),
                                                (charf('gecko-priests'), (cx_, 850, 1.1))]), (50, 100), 1.3)
add_big('tow-liz-serpent-prophet-engine-of-the-gods',
        steg_pic(S=STEG_OLD, frill=REDC, top='engine', crew=[(crewman(0, red=True), (cx_ - 120, 600, 0.82)), (crewman(1, red=True), (cx_ + 120, 600, 0.82)),
                                                            (charf('serpent-prophet'), (cx_, 850, 1.15))]), (50, 100), 1.3)


def mazda_toad(o, cx):
    banner(o, cx + 120, 640, cx + 150, 330, pal('#e8a02a', '#8a5a0a', '#ffd88a'), lambda a, x, y: sun(a, x, y, 22))
    toad_art(o, cx, 680, 0.82, TOAD2)
    # the Cobra Mace across his lap
    o.tube([(cx - 120, 790), (cx + 40, 760)], 12, TPL['b'], TPL['d'], TPL['l'])
    o.blob(ell(cx - 130, 792, 22, 16, 10, -10), JADEG['b'], JADEG['d'], JADEG['l'], ink=3)
    o.dot(cx - 138, 796, 4, '#ffd23a'); o.dot(cx - 122, 796, 4, '#ffd23a')


add_big('tow-liz-sun-mage-lord', steg_pic(S=GREAT MOUNT, frill=pal('#e8b030', '#8a6410', '#fce480'), top='palanquin', toad=mazda_toad), (50, 100), 1.3)


# ---- theropods: the great carnivore (Old Carnivore) and the Dread Lizard, drawn on 780 x 1300, head DOWN
def theropod(o, C, tail=None, horns=False, plates=None, stripes=None, scars=False, head=1.0):
    cx = 390
    o.tube(tail or [(cx, 520), (cx + 60, 360), (cx - 30, 220), (cx + 30, 100)], 76, C['b'], C['d'], C['l'], smoothc=True)
    for hip, paw in (((cx - 110, 700), (cx - 190, 800)), ((cx + 110, 700), (cx + 190, 800))):
        limb(o, hip, paw, 110, 76, C)
        d = unit(V(hip, paw)); n = perp(d)
        for kk in (-1, 0, 1):
            b = add(add(paw, d, 32), n, kk * 24)
            o.blob([add(b, n, -10), (*add(add(b, d, 44), n, kk * 8), 1), add(b, n, 10)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    o.blob(ell(cx, 700, 186, 262, 16), C['b'], C['d'], C['l'])
    if stripes:
        for y in range(500, 900, 56):
            o.blob([(cx - 170, y), (cx - 60, y + 14), (cx - 150, y + 30)], stripes['b'], stripes['d'], None, ink=0)
            o.blob([(cx + 170, y), (cx + 60, y + 14), (cx + 150, y + 30)], stripes['b'], stripes['d'], None, ink=0)
    if plates:
        for y in range(470, 940, 52):
            o.blob([(cx - 22, y + 10), (cx, y - 44, 1), (cx + 22, y + 10)], plates['b'], plates['d'], plates['l'], sharp=True, ink=3)
    if scars:
        for (p, q) in (((cx - 120, 600), (cx - 40, 680)), ((cx + 60, 760), (cx + 140, 700)), ((cx - 90, 820), (cx - 20, 860))):
            o.line([p, q], 7, '#d8c0a0')
    for s in (-1, 1):   # tiny forearms
        limb(o, (cx + s * 80, 880), (cx + s * 112, 944), 36, 26, C)
    h = head
    o.blob([(cx - 112 * h, 950), (cx + 112 * h, 950), (cx + 104 * h, 950 + 180 * h), (cx, 950 + 270 * h, 1), (cx - 104 * h, 950 + 180 * h)], C['b'], C['d'], C['l'])
    for s in (-1, 1):
        for t in range(6):
            yy = 1020 * 1 + t * 30 * h
            o.blob([(cx + s * 98 * h, yy), (cx + s * 120 * h, yy + 12, 1), (cx + s * 98 * h, yy + 24)], BONE['l'], BONE['d'], None, sharp=True, ink=3)
        o.dot(cx + s * 62 * h, 1000, 13, '#ffd23a', ink=3)
        o.dot(cx + s * 62 * h, 1000, 5, INK)
        if horns:
            o.blob([(cx + s * 50 * h, 980), (cx + s * 120 * h, 930, 1), (cx + s * 80 * h, 1010)], BONE['b'], BONE['d'], BONE['l'], sharp=True, ink=3)
    if horns:
        o.blob([(cx - 16, 1080), (cx, 1030, 1), (cx + 16, 1080)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    return o


KROQ = LZ2('lizard', IGB, REDC, plate=TPL, big=1.14, fan=[REDC, TPL, REDC], fanr=70)
KROQ.gaunt = TPL
CH['carnivore-rider'] = (KROQ, pic(KROQ, lambda a, B: (lance_r(a, B), glow_hand(a, B))))


def carnivore_rider():
    """Carnivore Rider on Old Carnivore, fielded 50 x 50 at 1.6 = 800 x 800: the tail swept round to the side"""
    o = Big(780, 1300)
    cx = 390
    theropod(o, GRYM, tail=[(cx, 520), (cx + 120, 420), (cx + 240, 440), (cx + 320, 560)], stripes=pal('#4a1a3a', '#2a0a20', '#000'), plates=REDC)
    o.blob([(cx - 90, 600), (cx + 90, 600), (cx + 90, 760), (cx - 90, 760)], TPL['b'], TPL['d'], TPL['l'], sharp=True)   # a gold saddle plate
    ride(o, 'carnivore-rider', cx, 660, 1.3)
    a = Big(800, 800)
    a.shadow(400, 420, 280, 340)
    embed(a, o, 380, 330, 390, 640, 0.66, drop_shadow=True)
    return a


add_big('tow-liz-carnivore-rider', lambda: carnivore_rider(), (50, 50), 1.6)


def dread_lizard():
    """100 x 150 at 1.3 = 1300 x 1950: a vast grey-brown lizard, horned and plated, scarred"""
    o = Big(780, 1300)
    theropod(o, SAUR3, horns=True, plates=BONE, scars=True, head=1.12, stripes=pal('#5a4c3a', '#3a3024', '#000'))
    return into(o, 1300, 1950, 1.45, cy=960, shadow=(650, 990, 520, 820))


add_big('tow-liz-dread-lizard', lambda: dread_lizard(), (100, 150), 1.3)


# ---- the Ancient Salamander, 50 x 75 at 1.3 = 650 x 975: a great old salamander spewing fire, two gecko handlers with goads
def ancient_salamander():
    a = Big(650, 975)
    cx = 325
    P = SALA
    a.shadow(cx, 490, 240, 400)
    a.tube([(cx, 380), (cx + 70, 270), (cx - 20, 180), (cx + 40, 110)], 58, P['b'], P['d'], P['l'], smoothc=True)
    for hip, paw in (((cx - 80, 400), (cx - 180, 330)), ((cx + 80, 400), (cx + 180, 330)), ((cx - 80, 600), (cx - 180, 680)), ((cx + 80, 600), (cx + 180, 680))):
        limb(a, hip, paw, 64, 44, P)
        d = unit(V(hip, paw)); n = perp(d)
        for kk in (-1, 0, 1):
            b = add(add(paw, d, 20), n, kk * 14)
            a.blob([add(b, n, -6), (*add(add(b, d, 22), n, kk * 6), 1), add(b, n, 6)], BONE['b'], BONE['d'], None, sharp=True, ink=2)
    a.blob(ell(cx, 500, 128, 200, 16), P['b'], P['d'], P['l'])
    for y in range(340, 680, 38):   # a ragged dorsal frill
        a.blob([(cx - 16, y + 8), (cx, y - 30, 1), (cx + 16, y + 8)], pal('#e8c02a', '#8a6a0a', '#fff08a')['b'], '#8a6a0a', None, sharp=True, ink=3)
    for i, (x, y) in enumerate(((-70, 420), (60, 460), (-50, 560), (80, 580), (-90, 500), (40, 380), (0, 640))):   # old warts
        a.dot(cx + x, y, 11 if i % 2 else 8, '#e8c02a', ink=2)
    dragon_head(a, (cx, 720), (0, 1), P, horns=BONE, size=0.75, flame=FLAME)
    for s, i in ((-1, 0), (1, 1)):   # the handlers, goads raised
        embed(a, figure(GECKOS[i], 'spear', False)(), cx + s * 195, 250 if s < 0 else 300, 200, 220, 0.66, drop_shadow=True)
    return a


add_big('tow-liz-ancient-salamander', lambda: ancient_salamander(), (50, 75), 1.3)


# ---- characters on lz's own beasts (lz's functions, their crewman swapped for the character)
def steed_pic(lzfn, eid, dk=1.0):
    """a 30 x 60 lz beast (480 x 960) set at 0.833 into the fielded 25 x 50 (400 x 800)"""
    def draw():
        with riders(rider(eid, dk)):
            f = lzfn()
        return into(f, 400, 800, 0.833, shadow=(200, 400, 110, 300))
    return draw


add_big('tow-liz-lizard-leaders-cold-one', steed_pic(LZ.cold_one_rider(None), 'lizard-leaders', 1.05), (25, 50), 1.6)
add_big('tow-liz-lizard-leaders-horned-one', steed_pic(LZ.raptor(True, 1), 'lizard-leaders', 1.1), (25, 50), 1.6)
add_big('tow-liz-gecko-chiefs-raptor', steed_pic(LZ.raptor(False, 1), 'gecko-chiefs', 1.1), (25, 50), 1.6)
add_big('tow-liz-gecko-chiefs-horned-one', steed_pic(LZ.raptor(True, 2), 'gecko-chiefs', 1.1), (25, 50), 1.6)


def thunder-raptor_pic(eid):
    def draw():
        with riders(rider(eid, 1.05)):
            return LZ.thunder raptor()
    return draw


add_big('tow-liz-lizard-leaders-thunder-raptor', thunder-raptor_pic('lizard-leaders'), (50, 75), 1.3)


def flyer_frame(P, rider_fn, crest=FIN):
    """lz's glider on 800 x 800, in colours of its own"""
    a = Big(800, 800)
    cx = 400
    for s in (-1, 1):
        a.blob([(cx + s * 40, 360), (cx + s * 200, 250), (cx + s * 380, 300, 1), (cx + s * 300, 380), (cx + s * 340, 460, 1), (cx + s * 160, 460), (cx + s * 50, 470)],
               P['b'], P['d'], P['l'])
        a.line([(cx + s * 44, 362), (cx + s * 200, 254), (cx + s * 372, 302)], 7, P['d'])
        for t in (0.4, 0.7):
            a.line([(cx + s * 200, 256), (cx + s * (120 + 220 * t), 456)], 4, P['d'])
    a.blob(ell(cx, 420, 60, 120, 14), P['b'], P['d'], P['l'])
    a.blob([(cx - 30, 520), (cx + 30, 520), (cx + 14, 640), (cx, 700, 1), (cx - 14, 640)], P['b'], P['d'], P['l'])
    a.blob([(cx - 14, 520), (cx, 420, 1), (cx + 14, 520)], crest['b'], crest['d'], None)
    rider_fn(a, cx, 420, 0.9)
    return a


def glider_pic(eid, P=pal('#a85a3a', '#5a2a14', '#d88a6a'), crest=FIN, k=1.25):
    """fielded 40 x 40 at 1.8 = 720 x 720"""
    def draw():
        return into(flyer_frame(P, rider(eid, k), crest), 720, 720, 0.84, shadow=(360, 380, 260, 170))
    return draw


add_big('tow-liz-gecko-chiefs-glider', glider_pic('gecko-chiefs'), (40, 40), 1.8)
add_big('tow-liz-gecko-priests-glider', glider_pic('gecko-priests', pal('#6a8a5a', '#344a2a', '#9abc8a'), BLUEC), (40, 40), 1.8)

# Sky Chief, Master of Skies: the gold Mask of Heavens, the Blade of Ancient Skies, on Swift Glider (a blue glider)
TIK = LZ2('gecko', GECKO, BLUEC, big=0.9, hat='birdmask')
TIK.gaunt = TPL
CH['sky-chief'] = (TIK, pic(TIK, lambda a, B: (sky_blade(a, B), left_free(a, B))))
add_big('tow-liz-sky-chief', glider_pic('sky-chief', SWIFT GLIDER, TPL, 1.3), (40, 40), 1.8)


def feathered-serpent_pic(eid):
    def draw():
        a = LZ.feathered serpent()
        ride(a, eid, 325, 690, 1.15)
        return a
    return draw


add_big('tow-liz-gecko-priests-feathered-serpent', feathered-serpent_pic('gecko-priests'), (50, 100), 1.3)


def cave-drake_pic(eid):
    def draw():
        with riders(rider(eid, 1.0)):
            return LZ.cave drake()
    return draw


add_big('tow-liz-gecko-priests-cave-drake', cave-drake_pic('gecko-priests'), (50, 100), 1.3)


# ---------------------------------------------------------------- into the game:
# python3 tools/art/tow_redraw.py write liz
import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('liz', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
