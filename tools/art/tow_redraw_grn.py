# ORC & GOBLIN TRIBES, the gaps (Armies Project 9th edition) as TOKENS, prefix grn. Draws what
# tow_redraw_og.py / tow_og_big.py (prefix og) left as borrowed stand-ins: the Goblin Shamans (Oddnob, Oddgit), the
# Warchanter, the Beast Boss and his Gnasha-Cave Beast, the Cave Trollboss and Cave Troll, Brutes, Brute Ragerz,
# Boar Brutes, Nasty Skulkers, Cave Beast Hunters, Sneaky Snufflers, Great Wolf Riders, Gigantic Spider Riders, the army's
# Ogres, and the named characters (Black Orc Warlord, Black Orc Champion, Axe Boss, Orc Smith and
# Iron Cave Beast, Swamp Shaman, Great Shaman, Fat Goblin King, Goblin Lackey, Night Prophet on his litter, Troll King).
# Also the characters on the mounts they buy: Great Shaman on Savage Boar, the Beast Boss on a Great Cave Cave Beast, Fat Goblin King in his
# Wolf Chariot, an Orc Shaman on a War Boar and on a Wyvern.
# Same orc and goblin figures, palettes and beasts as og (imported). Every key is tow-grn-<entry id>[-<mount>].
#
#   python3 tools/art/tow_redraw_grn.py svg ; tools/art/token-svg/shot.sh tools/art/token-grn <h>
#   python3 tools/art/tow_redraw_grn.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-grn-big <h>
#   python3 tools/art/tow_redraw.py write grn
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, local, limb, fist, arm, legs, torso, haft, axe_head, cleaver,
                           sword, spear, club, round_shield, banner_pole, chain, orc_head, INK, GOLD, BRASS, RED, METAL, WOOD,
                           LEATH, FUR, BONE, IRON, GREEN, DGREEN, SKINP, CHECK, PAINT)
from tow_token_svg4 import RH, LH, front_arms, orc_cap, great_choppa_front, great_axe_front, halberd_front, skull, belt, BONE2, OGREEN
from tow_token_lib import Sheet, grow
from tow_woc_big import Big, embed, fresh, wings, dragon_head
import tow_redraw_og as OG
from tow_redraw_og import Orc, Gob, GOB, NOSE, TUNIC, HOODS, ROBE, limb3, left_free, left_shield
import tow_og_big as OGB

SHEET = Sheet(os.path.join(HERE, 'token-grn'))
BIGS = Sheet(os.path.join(HERE, 'token-grn-big'))
PX = 10
S25 = (25, 25)

# ---------------------------------------------------------------- colours
PURP = pal('#5a3a7a', '#2a163e', '#9070b4')
MIDN = pal('#2a3a6a', '#121a36', '#5a6aa8')
MOON = pal('#f2e8b0', '#b0a060', '#fffbe0')
MOSS = pal('#5a6a2e', '#2e3814', '#8a9a56')
SWAMP = pal('#6f8a46', '#3e5224', '#a0b878')   # Swamp Shaman: a mud-dulled green
BLOODR = pal('#8a1a1a', '#460808', '#c84a40')
BLK = pal('#262426', '#0e0c0e', '#4e4a4e')
SQ = OGB.SQ
SQP = pal('#8a4a9a', '#4a1a5a', '#c08ad0')   # the Squiggly Beast
MUSH = OGB.MUSH
DANK = pal('#8a8676', '#4a473c', '#bcb8a6')
STONE = OGB.STONE
TROLL KING = pal('#6a8a6a', '#344a36', '#9cbc9a')
SNARL = pal('#8a6a4a', '#4a3420', '#b8946a')
SNARL2 = pal('#6a5a4a', '#362a20', '#9a8a76')
GRUNT = pal('#5a4a4a', '#2e2222', '#8a7676')
GRUNT2 = pal('#7a5a3a', '#3e2a14', '#a8845a')
SPLEEN = pal('#4a3426', '#22160c', '#7a5a46')
GSPID = pal('#5a4630', '#2a1e10', '#8a7458')
GSPID2 = pal('#3a3040', '#18121c', '#6a5a72')
FEATH = ('#d9442f', '#f2d24b', '#2f6fd0', '#3aa83a')
GLOW = pal('#8cff4a', '#3aa818', '#e6ffcc')


# ---------------------------------------------------------------- a goblin with more looks
class G2(Gob):
    """hat: hood | mask | cap | helm | tall | shaman | crown | forest | none. robe: torso colour. fat: Fat Goblin King's paunch."""
    def __init__(self, hat='hood', hood=0, nose=1.0, robe=None, armour=False, fat=False, hoodp=None, feathers=0):
        super().__init__(night=hat in ('hood', 'mask', 'crown'), hood=hood, nose=nose)
        self.hat, self.robe, self.armour, self.fat, self.feathers = hat, robe, armour, fat, feathers
        if hoodp:
            self.hoodp = hoodp
        self.hatp = hoodp or (PURP if hat == 'tall' else LEATH)
        self.shield_face = self.hoodp if self.night else TUNIC

    def body(self, a):
        if not self.nolegs:
            legs(a, (178, 270), (222, 270), GOB, LEATH, hipL=(184, 236), hipR=(216, 236), w=26)
        col = self.robe or (self.hoodp if self.night else TUNIC)
        if self.fat:
            torso(a, 200, 216, 80, 64, col)
            a.blob(ell(200, 244, 58, 44, 14), GOB['b'], GOB['d'], GOB['l'])   # the paunch
            a.line([(176, 246), (200, 252), (224, 246)], 3, GOB['d'])
            belt(a, 274, 66, LEATH, BRASS)
        else:
            torso(a, 200, 210, 64, 52, col)
            belt(a, 244, 60, LEATH, BRASS)
        if self.hat == 'forest':   # warpaint stripes on the bare chest
            for s in (-1, 1):
                a.line([(200 + s * 20, 196), (200 + s * 34, 228)], 5, '#d9442f')

    def top(self, a):
        x, y = 200, 186
        if self.armour:   # light armour: iron shoulder plates and a collar
            for s in (-1, 1):
                a.blob(ell(x + s * 52, 196, 26, 20, 12), IRON['b'], IRON['d'], IRON['l'])
                a.dot(x + s * 52, 194, 3.5, METAL['l'], ink=2)
        if self.hat == 'forest' or self.feathers:   # feathers fanned up behind the head
            n = 5
            for i in range(n):
                t = math.radians(-150 + i * 30)
                c = FEATH[i % len(FEATH)]
                a.blob([(x - 6, y - 10), (x + math.cos(t) * 50 - 6, y - 10 + math.sin(t) * 50), (x + math.cos(t) * 70, y - 10 + math.sin(t) * 70, 1),
                        (x + math.cos(t) * 50 + 6, y - 10 + math.sin(t) * 50), (x + 6, y - 10)], c, '#3a2010', None, ink=3)
        for s in (-1, 1):   # long ears out to the sides
            a.blob([(x + s * 26, y), (x + s * 74, y - 22, 1), (x + s * 30, y + 16)], GOB['b'], GOB['d'], GOB['l'])
        a.blob(ell(x, y + 22, 30, 24, 12), GOB['b'], GOB['d'], GOB['l'])
        a.blob([(x - 9, y + 26), (x, y + 26 + 34 * self.nose, 1), (x + 9, y + 26)], NOSE['b'], NOSE['d'], NOSE['l'], ink=4)
        for s in (-1, 1):
            a.dot(x + s * 13, y + 24, 4.2, '#ff2a12')
        h = self.hat
        if h == 'forest':
            for s in (-1, 1):
                a.line([(x + s * 8, y + 12), (x + s * 24, y + 30)], 4, '#2f6fd0')
        if h in ('hood', 'mask', 'crown'):
            p = self.hoodp
            a.blob([(x - 38, y + 14), (x - 40, y - 20), (x - 14, y - 52), (x + 4, y - 96, 1), (x + 18, y - 50), (x + 40, y - 18), (x + 38, y + 14), (x, y + 2)],
                   p['b'], p['d'], p['l'])
            if h == 'mask':   # a cloth pulled over the nose: only the red eyes show
                a.blob([(x - 30, y + 30), (x + 30, y + 30), (x + 24, y + 52), (x, y + 60, 1), (x - 24, y + 52)], p['d'], '#000', p['b'], ink=4)
                for s in (-1, 1):
                    a.dot(x + s * 13, y + 24, 4.6, '#ff2a12')
            if h == 'crown':
                a.blob(ell(x, y - 8, 36, 22, 12), GOLD['b'], GOLD['d'], GOLD['l'], ink=4)
                for i in range(5):
                    dx = -28 + i * 14
                    a.blob([(x + dx - 6, y - 16), (x + dx, y - 44, 1), (x + dx + 6, y - 16)], GOLD['b'], GOLD['d'], None, sharp=True, ink=3)
                a.dot(x, y - 4, 5, '#ff2a12', ink=2)
        elif h == 'cap':
            a.blob([(x - 34, y + 10), (x - 32, y - 22), (x, y - 36), (x + 32, y - 22), (x + 34, y + 10), (x, y)], LEATH['b'], LEATH['d'], LEATH['l'])
        elif h == 'helm':   # a crude iron pot helm with a spike on top
            a.blob([(x - 36, y + 10), (x - 34, y - 24), (x, y - 40), (x + 34, y - 24), (x + 36, y + 10), (x, y + 2)], IRON['b'], IRON['d'], IRON['l'])
            a.blob([(x - 7, y - 26), (x, y - 62, 1), (x + 7, y - 26)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
            for s in (-1, 1):
                a.dot(x + s * 18, y - 12, 3.5, METAL['l'], ink=2)
        elif h in ('tall', 'shaman'):   # a wide-brimmed pointed shaman's hat, its point bent back
            p = self.hatp
            big = 1.0 if h == 'tall' else 0.72
            a.blob(ell(x, y - 10, 50, 28, 14), p['b'], p['d'], p['l'])
            a.blob([(x - 28, y - 14), (x - 18, y - 60 * big), (x - 4, y - 104 * big), (x + 24, y - 128 * big, 1), (x + 20, y - 98 * big), (x + 22, y - 58 * big), (x + 28, y - 14)],
                   p['b'], p['d'], p['l'])
            a.blob([(x + 6, y - 66 * big), (x + 16, y - 74 * big), (x + 12, y - 56 * big, 1)], MOON['b'], MOON['d'], None, ink=3) if big > 0.9 else None
            # a crescent moon on the brim, two stars
            a.blob([(x - 40, y - 6), (x - 30, y - 22, 1), (x - 20, y - 8), (x - 30, y - 14)], MOON['b'], MOON['d'], None, ink=3)
            for sx, sy in ((x + 30, y - 12), (x + 4, y - 30)):
                a.dot(sx, sy, 3.5, MOON['l'], ink=2)


def is_gob(B):
    return isinstance(B, Gob)


# ---------------------------------------------------------------- the picture builder
def pic(B, act, back=None, after=None, pre=None, post=None):
    """-> draw(): shadow, back, body, pre, act(a, B) (arms and weapons), B.top, after; a goblin is then made small
    (0.82) and post(a) draws in canvas coordinates (a cave beast at its feet)."""
    def draw():
        a = Art(); a.shadow()
        if back:
            back(a, B)
        B.body(a)
        if pre:
            pre(a, B)
        act(a, B)
        B.top(a)
        if after:
            after(a, B)
        if is_gob(B):
            grow(a, 0.82, 200, 236)
        if post and not B.nolegs:
            post(a)
        return a
    return draw


CH = {}   # entry id -> (B, draw): every character drawn on foot (riders reuse them)


def char(eid, B, act, back=None, after=None, pre=None, post=None, size=S25, sheet=True):
    f = pic(B, act, back, after, pre, post)
    CH[eid] = (B, f)
    if sheet:
        SHEET.add(f'tow-grn-{eid}', f, size)
    return f


def ride(a, eid, cx, cy, k=1.0):
    B, f = CH[eid]
    B.nolegs = True
    try:
        art = f()
    finally:
        B.nolegs = False
    embed(a, art, cx, cy, 200, 220, k, drop_shadow=True)


def ride_fn(a, fn, B, cx, cy, k=1.0):
    B.nolegs = True
    try:
        art = fn()
    finally:
        B.nolegs = False
    embed(a, art, cx, cy, 200, 220, k, drop_shadow=True)


# ---------------------------------------------------------------- weapons and bits
def right_hand(a, B, H=(96, 286), E=(88, 238)):
    limb3(a, B, (130, 194), E, H)


def staff(a, B, head):
    """a staff in the right hand, its head forward (down the picture)"""
    limb3(a, B, (130, 194), (92, 226), (80, 270))
    haft(a, (84, 150), (72, 350), 11, pal('#5a4a2a', '#2a2010', '#8a7a52'))
    head(a, 72, 356)
    fist(a, (80, 270), B.fr, B.hand, (0, 1))


def magic_hand(a, B, p=GLOW):
    limb3(a, B, (270, 194), (312, 234), (304, 280))
    a.blob([(282, 300), (290, 270), (300, 286), (306, 250, 1), (314, 282), (326, 264, 1), (328, 302), (306, 320)], p['b'], p['d'], p['l'])
    fist(a, (304, 280), B.fr, B.hand, (0, 1))


def mushroom(a, x, y, r=14, p=MUSH):
    a.blob(ell(x, y, r, r * 0.8), p['b'], p['d'], p['l'], ink=3)
    a.dot(x - r * 0.35, y - r * 0.2, r * 0.22, '#ffffff'); a.dot(x + r * 0.35, y + r * 0.1, r * 0.18, '#ffffff')


def skull_head(a, x, y):
    skull(a, x, y, 15)
    for s in (-1, 1):
        a.tube([(x, y - 18), (x + s * 26, y - 26)], 6, BONE['b'], BONE['d'])


def moon_head(a, x, y):
    a.blob(ell(x, y + 6, 20, 20), MOON['b'], MOON['d'], MOON['l'])
    a.blob(ell(x + 8, y + 2, 14, 16), '#2a2a30', '#101014', None, ink=0)   # the crescent: a shadow bite
    mushroom(a, x - 18, y - 16, 10)


def squiglet(a, x, y, r=40, p=SQ):
    """a small cave beast at a figure's feet (Gnasha-Cave Beast, Iron Cave Beast, a snufflesquig)"""
    old = dict(OGB.SQ)
    OGB.SQ.update(p)
    try:
        OGB.cave beast(a, x, y, r)
    finally:
        OGB.SQ.update(old)


def prodder(a, A, B_, w=10):
    """a cave beast prodder: a long pole ending in a two-pronged iron fork"""
    haft(a, A, B_, w, WOOD, wraps=(0.5,))
    u = unit(V(A, B_)); n = perp(u)
    for s in (-1, 1):
        a.tube([add(B_, u, -6), add(add(B_, u, 30), n, s * 14)], 6, METAL['b'], METAL['d'], METAL['l'])


def net(a, cx, cy, r=46):
    a.raw(f'<ellipse cx="{cx}" cy="{cy}" rx="{r}" ry="{r * 0.8}" fill="#c8b890" opacity="0.35" stroke="#2a2010" stroke-width="5"/>')
    for i in range(-3, 4):
        d = i * r / 3.6
        a.line([(cx + d - r * 0.5, cy - r * 0.6), (cx + d + r * 0.5, cy + r * 0.6)], 2.5, '#6a5a3a')
        a.line([(cx + d + r * 0.5, cy - r * 0.6), (cx + d - r * 0.5, cy + r * 0.6)], 2.5, '#6a5a3a')
    a.raw(f'<ellipse cx="{cx}" cy="{cy}" rx="{r}" ry="{r * 0.8}" fill="none" stroke="#c8b890" stroke-width="3"/>')


def big_choppa_r(a, B, L=104):
    H = (96, 286)
    right_hand(a, B, H)
    cleaver(a, H, unit((-0.2, 1)), 1, L)
    fist(a, H, B.fr, B.hand, (0, 1))


def gob_stabba(a, B, L=70):
    H = (96, 286)
    right_hand(a, B, H)
    sword(a, H, unit((-0.2, 1)), L, METAL, guard=IRON, w=8)
    fist(a, H, B.fr, B.hand, (0, 1))


# ================================================================ GOBLIN SHAMANS
ODDNOB = G2('tall', robe=PURP, hoodp=MIDN, nose=1.2)
ODDGIT = G2('shaman', robe=pal('#6a5a3a', '#34281a', '#9a8a64'), hoodp=PURP, nose=1.0)
char('goblin-shamans-oddnob', ODDNOB, lambda a, B: (staff(a, B, skull_head), magic_hand(a, B)),
     after=lambda a, B: [a.line([(200 + math.cos(math.radians(i * 72)) * 70, 186 + math.sin(math.radians(i * 72)) * 62),
                                 (200 + math.cos(math.radians(i * 72)) * 84, 186 + math.sin(math.radians(i * 72)) * 74)], 5, GLOW['b']) for i in range(5)])
char('goblin-shamans-oddgit', ODDGIT, lambda a, B: (staff(a, B, moon_head), magic_hand(a, B)),
     pre=lambda a, B: [mushroom(a, x, 252, 9) for x in (172, 228)])


# ================================================================ WARCHANTER: two gorkstikks beaten high, a skull gong on his back
def wc_back(a, B):
    a.tube([(110, 150), (290, 150)], 10, WOOD['b'], WOOD['d'])   # a rack of skulls across his back
    for x in (130, 170, 230, 270):
        a.line([(x, 150), (x, 132)], 4, LEATH['d'])
        skull(a, x, 128, 13, BONE2)


def wc_act(a, B):
    for S_, E, H, d in (((130, 194), (70, 190), (66, 120), (0.25, -1)), ((270, 194), (330, 190), (334, 120), (-0.25, -1))):
        limb3(a, B, S_, E, H)
        a.tube([add(H, unit(d), -14), add(H, unit(d), 74)], 13, BONE['b'], BONE['d'], BONE['l'])   # a gorkstikk
        a.blob(ell(*add(H, unit(d), 80), 15, 13), BONE['b'], BONE['d'], BONE['l'], ink=4)
        fist(a, H, B.fr, B.hand, (0, -1))


def wc_after(a, B):
    for s in (-1, 1):   # warpaint stripes and spit-flecked shouting
        a.line([(200 + s * 40, 168), (200 + s * 20, 196)], 6, PAINT)


WCH = Orc('mohawk', 'fur', None, skin=GREEN, jaw=True)
WCH.plate = None
char('warchanter', WCH, wc_act, back=wc_back, after=wc_after)


# ================================================================ BEAST BOSS: a big cave-beast-catching prodder, the Gnasha-Cave Beast at his feet
SQB = G2('hood', hood=1, nose=1.3, armour=True)


def sqb_act(a, B):
    front_arms(a, B.up, fore=B.fore, gaunt=B.gaunt, hand=B.hand, w=B.aw, sh=((130, 194), (270, 194)))
    fist(a, RH, B.fr, B.hand, (0, 1))
    u = unit(V(RH, LH))
    prodder(a, add(RH, u, -60), add(LH, u, 110), 12)
    a.blob([add(LH, perp(u), -4), (*add(add(LH, u, 70), perp(u), 26), 1), add(add(LH, u, 50), perp(u), 4)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
    fist(a, LH, B.fr, B.hand, (0, 1))


char('beast-boss', SQB, sqb_act, pre=lambda a, B: mushroom(a, 232, 254, 9), post=lambda a: squiglet(a, 316, 324, 44))


# ================================================================ NAMED BLACK ORCS
# Black Orc Warlord: black plate trimmed blood red, no helm, a topknot and scars, Gitsnik the great axe, skull trophies
GRIM = Orc('topknot', 'check', None, skin=DGREEN, plate=IRON, big=1.15, jaw=True)
GRIM.aw, GRIM.fr = (52, 42, 34), 23


def grim_after(a, B):
    for s in (-1, 1):
        skull(a, 200 + s * 72, 168, 12, BONE2)
        a.line([(200 + s * 36, 150), (200 + s * 14, 196)], 4, '#2a4a14')   # scars
    a.line([(150, 222), (250, 222)], 7, BLOODR['b'])


def grim_act(a, B):
    OG.both_front(a, B, lambda: great_axe_front(a, METAL, BLK, 1.55))


char('black-orc-warlord', GRIM, grim_act, pre=lambda a, B: [a.line([(156, y), (244, y)], 6, BLOODR['b']) for y in (236, 256)], after=grim_after)

# Black Orc Champion: a boar-tusk helm, a choppa and the Facebeater, a huge spiked brass knuckleduster
BORG = Orc('scar', 'check', 'boar', skin=DGREEN, plate=IRON, big=1.08, jaw=True)
BORG.aw, BORG.fr = (50, 40, 32), 22


def borg_act(a, B):
    big_choppa_r(a, B, 96)
    H = (292, 284)
    limb3(a, B, (270, 194), (312, 238), H)
    a.blob(ell(H[0], H[1] + 6, 36, 32, 12), IRON['b'], IRON['d'], IRON['l'])   # the Facebeater
    a.blob(ell(H[0], H[1] + 26, 36, 14, 10), BRASS['b'], BRASS['d'], BRASS['l'], ink=4)
    for i in range(4):
        x = H[0] - 27 + i * 18
        a.blob([(x - 6, H[1] + 32), (x, H[1] + 60, 1), (x + 6, H[1] + 32)], METAL['b'], METAL['d'], None, sharp=True, ink=3)


char('black-orc-champion', BORG, borg_act)

# Axe Boss: the executioner: a black hood over his head, a huge headsman's axe, heads tied at his belt
BAD = Orc('bald', 'check', None, skin=DGREEN, plate=IRON, big=1.05, jaw=False)


def bad_pre(a, B):
    for x, y, c in ((140, 262, GREEN), (262, 290, pal('#d6a07a', '#93603f', '#f2c9a4'))):   # trophy heads
        a.line([(x, y - 30), (x, y - 12)], 4, LEATH['d'])
        a.blob(ell(x, y, 17, 15), c['b'], c['d'], c['l'], ink=3)
        a.dot(x - 5, y + 3, 2.5, INK); a.dot(x + 5, y + 3, 2.5, INK)


def bad_after(a, B):
    x, y = 200, 182
    a.blob([(x - 44, y + 18), (x - 46, y - 20), (x - 20, y - 46), (x + 6, y - 74, 1), (x + 22, y - 44), (x + 46, y - 20), (x + 44, y + 18), (x, y + 12)],
           BLK['b'], BLK['d'], BLK['l'])
    for s in (-1, 1):
        a.blob(ell(x + s * 16, y + 12, 10, 6), '#000', '#000', None, ink=0)
        a.dot(x + s * 16, y + 12, 3.5, '#ff2a12')


char('axe-boss', BAD, lambda a, B: OG.both_front(a, B, lambda: great_axe_front(a, METAL, WOOD, 1.6, double=False)), pre=bad_pre, after=bad_after)


# ================================================================ ORC SMITH and Iron Cave Beast: a smith's apron, a great hammer, the anvil on his back
ZOG = Orc('bald', 'fur', None, skin=GREEN, belly=LEATH, big=1.12, jaw=True)
ZOG.aw, ZOG.fr = (52, 42, 34), 23


def zog_back(a, B):
    a.blob([(118, 92), (282, 92), (282, 120), (250, 128), (262, 150), (138, 150), (150, 128), (118, 120)], IRON['b'], IRON['d'], IRON['l'], sharp=True)
    a.blob([(282, 96), (338, 108, 1), (282, 118)], IRON['b'], IRON['d'], None, ink=4)   # the anvil's horn
    a.tube([(140, 150), (130, 190)], 8, LEATH['b'], LEATH['d']); a.tube([(260, 150), (270, 190)], 8, LEATH['b'], LEATH['d'])


def zog_pre(a, B):
    a.blob([(160, 220), (240, 220), (246, 300), (200, 312), (154, 300)], LEATH['b'], LEATH['d'], LEATH['l'])   # the apron
    for x, y in ((180, 262), (222, 284)):
        a.dot(x, y, 4, '#2a1808')   # scorch marks


def zog_act(a, B):
    H = (96, 270)
    right_hand(a, B, H, (82, 230))
    u = unit((-0.15, 1))
    haft(a, add(H, u, -28), add(H, u, 76), 14, WOOD, wraps=(0.2,))
    f = local(add(H, u, 86), u, 1)
    a.blob([(*f(-22, -40), 1), (*f(22, -40), 1), (*f(22, 40), 1), (*f(-22, 40), 1)], IRON['b'], IRON['d'], IRON['l'], sharp=True)
    a.blob([(*f(-24, -44), 1), (*f(-8, -44), 1), (*f(-8, 44), 1), (*f(-24, 44), 1)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
    fist(a, H, B.fr, B.hand, (0, 1))
    # the tongs in the other hand
    H2 = (290, 284)
    limb3(a, B, (270, 194), (310, 238), H2)
    for s in (-1, 1):
        a.tube([H2, (H2[0] + 10 + s * 10, H2[1] + 64)], 6, IRON['b'], IRON['d'], IRON['l'])
    fist(a, H2, B.fr, B.hand, (0, 1))


char('orc-smith', ZOG, zog_act, back=zog_back, pre=zog_pre, post=lambda a: squiglet(a, 330, 350, 38), size=(30, 30))

# ================================================================ SWAMP SHAMAN: muddy green, a cloak of reeds, a choppa and the great troll-calling horn
OGD = Orc('topknot', None, None, skin=SWAMP, belly=MOSS, jaw=True)


def ogd_back(a, B):
    a.blob([(126, 172), (200, 150), (274, 172), (298, 270, 1), (260, 250), (236, 290, 1), (200, 262), (164, 290, 1), (140, 250), (102, 270, 1)], MOSS['b'], MOSS['d'], MOSS['l'])
    for x in (130, 166, 234, 270):   # reeds
        a.line([(x, 190), (x - 6, 280)], 4, '#8a9a46')


def ogd_act(a, B):
    OG.right_weapon(a, B, 'choppa')
    H = (296, 272)
    limb3(a, B, (270, 194), (316, 232), H)
    a.tube([(276, 244), (300, 280), (326, 302), (346, 312)], 20, BONE['b'], BONE['d'], BONE['l'], smoothc=True)   # the horn
    a.tube([(342, 312), (358, 308)], 38, BONE['b'], BONE['d'], BONE['l'])
    a.blob(ell(364, 308, 13, 20), '#1a1208', '#000', None, ink=3)
    for t in (0.3, 0.6):
        a.line([(286 + t * 60, 262 + t * 46), (292 + t * 60, 254 + t * 46)], 5, BRASS['b'])
    fist(a, H, B.fr, B.hand, (0, 1))


def ogd_after(a, B):
    for x, y in ((150, 176), (252, 168)):
        a.line([(x, y), (x + 8, y + 30), (x - 4, y + 52)], 6, '#3a6a2a', smoothc=True)   # weed


char('swamp-shaman', OGD, ogd_act, back=ogd_back, after=ogd_after)


# ================================================================ GREAT SHAMAN: savage orc, the Baleful Mask, the Bonewood Staff, the Squiggly Beast on his shoulder
WUR = Orc('bald', None, None, skin=SKINP, belly=FUR, war=True)


def wur_back(a, B):
    a.blob([(130, 176), (200, 150), (270, 176), (290, 262, 1), (250, 240), (226, 276, 1), (200, 246), (174, 276, 1), (150, 240), (110, 262, 1)], FUR['b'], FUR['d'], FUR['l'])


def wur_head(a, x, y):
    skull(a, x, y, 20, BONE2)
    for s in (-1, 1):
        a.tube([(x, y - 24), (x + s * 32, y - 36)], 7, BONE['b'], BONE['d'])
        a.blob([(x + s * 18, y + 6), (x + s * 46, y + 22, 1), (x + s * 22, y + 20)], FEATH[1 if s > 0 else 0], '#3a2010', None, ink=3)


def wur_act(a, B):
    staff(a, B, wur_head)
    magic_hand(a, B)


def wur_after(a, B):
    x, y = 200, 196
    # the Baleful Mask: a great painted wooden face over his own
    a.blob(ell(x, y + 6, 50, 52, 14), pal('#d8b048', '#8a6a14', '#f6dc88')['b'], '#8a6a14', '#f6dc88')
    for s in (-1, 1):
        a.line([(x + s * 40, y - 30), (x + s * 14, y - 4)], 7, '#d9442f')
        a.blob(ell(x + s * 18, y + 8, 12, 10), '#101010', '#000', None, ink=3)
        a.dot(x + s * 18, y + 8, 4.5, '#8cff4a')
        a.blob([(x + s * 24, y + 40), (x + s * 30, y + 66, 1), (x + s * 14, y + 42)], BONE['b'], BONE['d'], None, ink=3)
    a.blob(ell(x, y + 40, 24, 10), '#5a1418', '#2c070a', None, ink=3)
    a.line([(x, y - 44), (x, y - 10)], 6, PAINT)
    # the Squiggly Beast on his shoulder
    sx, sy = 278, 150
    a.blob(ell(sx, sy, 26, 22, 12), SQP['b'], SQP['d'], SQP['l'])
    a.blob(ell(sx, sy + 14, 16, 8), '#3a0a0e', '#1a0406', None, ink=3)
    for s in (-1, 1):
        a.dot(sx + s * 9, sy - 2, 4, '#ffe066', ink=2)


char('great-shaman', WUR, wur_act, back=wur_back, after=wur_after)


# ================================================================ FAT GOBLIN KING: a huge belly, the Axe of Fat Goblin King, Niblit with the Lucky Banner behind
FAT GOBLIN KING = G2('helm', nose=1.3, robe=TUNIC, armour=True, fat=True)


def fat-goblin-king_back(a, B):
    banner_pole(a, (250, 160), (276, 30), pal('#d8c04a', '#8a7214', '#f6e48a'))
    a.blob(ell(250, 74, 14, 14), '#d9442f', '#6a1a10', None, ink=3)   # the eye on the Lucky Banner
    a.dot(250, 74, 5, INK)
    nib = OG.figure(Gob(False, 0, 1.0), 'hand', False)()
    embed(a, nib, 250, 140, 200, 220, 0.5, drop_shadow=True)   # Niblit


def fat-goblin-king_act(a, B):
    H = (96, 286)
    right_hand(a, B, H)
    u = unit((-0.1, 1))
    haft(a, add(H, u, -20), add(H, u, 80), 11, WOOD)
    axe_head(a, add(H, u, 70), u, 1, 1.25, METAL)
    axe_head(a, add(H, u, 70), u, -1, 0.8, METAL)
    fist(a, H, B.fr, B.hand, (0, 1))
    left_free(a, B)


char('fat-goblin-king', FAT GOBLIN KING, fat-goblin-king_act, back=fat-goblin-king_back)

# ================================================================ GOBLIN LACKEY: a black-masked night goblin assassin, light armour, dwarf beards tied at his belt
SKIT = G2('mask', hood=2, nose=1.4, armour=True, hoodp=pal('#5a1a20', '#2a080c', '#8a3a40'))


def skit_pre(a, B):
    for x, c in ((160, '#d8742a'), (240, '#e8e2d0')):   # trophy beards
        a.blob([(x - 12, 246), (x + 12, 246), (x + 6, 290), (x, 300, 1), (x - 6, 290)], c, '#6a3a10', None, ink=3)


def skit_act(kit):
    def act(a, B):
        if kit == 'paired':
            for S_, E, H, d in (((130, 194), (90, 240), (110, 286), (-0.25, 1)), ((270, 194), (310, 240), (290, 286), (0.25, 1))):
                limb3(a, B, S_, E, H)
                sword(a, H, unit(d), 60, pal('#6a8a4a', '#2a4a14', '#a8d080'), guard=IRON, w=7)   # poisoned blades
                fist(a, H, B.fr, B.hand, (0, 1))
            return
        H = (96, 286)
        right_hand(a, B, H)
        sword(a, H, unit((-0.2, 1)), 66, pal('#6a8a4a', '#2a4a14', '#a8d080'), guard=IRON, w=8)
        fist(a, H, B.fr, B.hand, (0, 1))
        (left_shield if kit == 'shield' else left_free)(a, B, *([44] if kit == 'shield' else []))
    return act


char('goblin-lackey', SKIT, skit_act('hand'), pre=skit_pre)
SHEET.add('tow-grn-goblin-lackey-paired', pic(SKIT, skit_act('paired'), pre=skit_pre), S25)
SHEET.add('tow-grn-goblin-lackey-shield', pic(SKIT, skit_act('shield'), pre=skit_pre), S25)


# ================================================================ NIGHT PROPHET the Loonking: crowned, Da Moon Onna Stikk; on his litter (40 x 60 mm)
SKR = G2('crown', hood=0, nose=1.5, robe=MIDN, hoodp=pal('#1e1e2a', '#0a0a10', '#4a4a5e'))


def skr_act(a, B):
    # Da Moon Onna Stikk: a tall pole with a grinning moon, held up in the left hand
    H = (290, 270)
    limb3(a, B, (270, 194), (312, 230), H)
    haft(a, (300, 140), (282, 380), 10, WOOD)
    a.blob(ell(300, 124, 36, 36), MOON['b'], MOON['d'], MOON['l'])
    a.blob([(282, 128), (318, 128), (300, 146, 1)], '#3a2a10', '#1a1008', None, ink=3)
    for s in (-1, 1):
        a.dot(300 + s * 12, 112, 4, INK)
    fist(a, H, B.fr, B.hand, (0, 1))
    # the Babbling Wand in the right
    H2 = (100, 284)
    right_hand(a, B, H2)
    a.tube([H2, (84, 352)], 8, BONE['b'], BONE['d'])
    mushroom(a, 82, 358, 14, pal('#7a4a9a', '#3a1a5a', '#b08ad0'))
    fist(a, H2, B.fr, B.hand, (0, 1))


char('night-prophet', SKR, skr_act, sheet=False)


def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def add_big(key, fn, base, ov=1.3, vs=()):
    BIGS.add(key, fn, base, ov, canvas(base, ov))
    for j, v in enumerate(vs, 1):
        BIGS.add(f'{key}#v{j}', v, base, ov, canvas(base, ov))


def skr_litter():
    a = Big(520, 780)
    cx = 260
    a.shadow(cx, 400, 220, 340)
    for x in (120, 400):   # the carrying poles, front to back
        a.tube([(x, 70), (x, 720)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob([(150, 250), (370, 250), (380, 560), (140, 560)], WOOD['b'], WOOD['d'], WOOD['l'])
    for yy in range(270, 560, 40):
        a.line([(150, yy), (370, yy)], 4, WOOD['d'])
    for y in (270, 540):
        a.tube([(120, y), (400, y)], 14, WOOD['b'], WOOD['d'])
    # a giant mushroom cap as the throne's back
    a.blob(ell(cx, 240, 150, 86, 16), MUSH['b'], MUSH['d'], MUSH['l'])
    for x, y, r in ((200, 220, 16), (270, 200, 12), (330, 236, 14), (240, 262, 10), (300, 270, 9)):
        a.dot(x, y, r, '#f6f0e0', ink=3)
    for (x, y), g in (((120, 140), 0), ((400, 140), 1), ((120, 650), 2), ((400, 650), 1)):   # the bearers
        OGB.rider(a, Gob(True, g, 1.0), 'hand', False, None, x, y, 0.85)
    ride(a, 'night-prophet', cx, 420, 1.2)
    return a


add_big('tow-grn-night-prophet', skr_litter, (40, 60), 1.3)


# ================================================================ NIGHT GOBLIN UNITS
# Nasty Skulkers: masked, hooded low, two daggers (and throwing knives); a puffball smoke bomb at the belt
SKULK = [G2('mask', hood=h, nose=n) for h, n in ((0, 1.1), (1, 1.3), (2, 0.9))]


def skulk_pre(a, B):
    a.blob(ell(236, 252, 14, 13), pal('#e8e0c8', '#a09878', '#ffffff')['b'], '#a09878', '#ffffff', ink=3)   # the puffball


def skulk_act(kit):
    def act(a, B):
        if kit == 'ranged':
            limb3(a, B, (130, 194), (88, 200), (92, 150))   # a knife raised to throw
            sword(a, (92, 150), unit((0.1, -1)), 46, METAL, guard=IRON, w=6)
            fist(a, (92, 150), B.fr, B.hand, (0, -1))
            limb3(a, B, (270, 194), (306, 238), (290, 282))
            for dx in (-12, 0, 12):
                a.tube([(290 + dx, 286), (296 + dx * 1.4, 330)], 5, METAL['b'], METAL['d'], METAL['l'])
            fist(a, (290, 282), B.fr, B.hand, (0, 1))
            return
        for S_, E, H, d in (((130, 194), (92, 236), (116, 284), (-0.1, 1)), ((270, 194), (308, 236), (284, 284), (0.1, 1))):
            limb3(a, B, S_, E, H)
            sword(a, H, unit(d), 54, METAL, guard=IRON, w=7, curved=0.4)
            fist(a, H, B.fr, B.hand, (0, 1))
    return act


for suf, kit in (('', 'paired'), ('-ranged', 'ranged')):
    SHEET.add(f'tow-grn-nasty-skulkers{suf}', pic(SKULK[0], skulk_act(kit), pre=skulk_pre), S25)
    for i, L in enumerate(SKULK[1:], 1):
        SHEET.add(f'tow-grn-nasty-skulkers{suf}#v{i}', pic(L, skulk_act(kit), pre=skulk_pre), S25)

# Cave Beast Hunters: prodders, nets and clubs
HUNT = [G2('hood', hood=h, nose=n) for h, n in ((0, 1.0), (1, 1.2), (2, 0.9))]


def hunt_act(kind):
    def act(a, B):
        if kind == 'prodder':
            limb3(a, B, (130, 194), (90, 214), (80, 172))
            prodder(a, (88, 90), (70, 360))
            fist(a, (80, 172), B.fr, B.hand, (0, -1))
            left_free(a, B)
        elif kind == 'net':
            H = (96, 286)
            right_hand(a, B, H)
            club(a, H, unit((-0.2, 1)), 80, WOOD)
            fist(a, H, B.fr, B.hand, (0, 1))
            limb3(a, B, (270, 194), (306, 236), (292, 278))
            net(a, 312, 322, 48)
            fist(a, (292, 278), B.fr, B.hand, (0, 1))
        else:   # club
            H = (96, 286)
            right_hand(a, B, H)
            club(a, H, unit((-0.2, 1)), 96, WOOD)
            fist(a, H, B.fr, B.hand, (0, 1))
            limb3(a, B, (270, 194), (306, 236), (292, 278))
            a.tube([(292, 282), (320, 330), (300, 360)], 4, '#c8b890', '#6a5a3a', smoothc=True)   # a rope noose
            fist(a, (292, 278), B.fr, B.hand, (0, 1))
    return act


SHEET.add('tow-grn-cave-beast-hunters', pic(HUNT[0], hunt_act('prodder')), S25)
SHEET.add('tow-grn-cave-beast-hunters#v1', pic(HUNT[1], hunt_act('net')), S25)
SHEET.add('tow-grn-cave-beast-hunters#v2', pic(HUNT[2], hunt_act('club')), S25)
SHEET.add('tow-grn-cave-beast-hunters-champion', pic(G2('hood', hood=1, nose=1.4, armour=True), hunt_act('prodder')), S25)

# Sneaky Snufflers: a mushroom basket on the back, a snufflesquig on a leash sniffing ahead
SNUF = [G2('hood', hood=h, nose=n) for h, n in ((2, 1.2), (0, 1.0), (1, 1.4))]


def snuf_back(a, B):
    a.blob(ell(200, 120, 54, 36, 14), WOOD['b'], WOOD['d'], WOOD['l'])
    for i in range(-2, 3):
        a.line([(200 + i * 20, 92), (200 + i * 20, 150)], 3, WOOD['d'])
    for x, y in ((180, 110), (214, 104), (200, 128), (226, 126)):
        mushroom(a, x, y, 12)


def snuf_act(a, B):
    OG.right_weapon(a, B, 'stabba')
    limb3(a, B, (270, 194), (306, 236), (290, 278))
    fist(a, (290, 278), B.fr, B.hand, (0, 1))


def snuf_post(dx):
    def post(a):
        a.line([(268, 274), (262 + dx * 0.4, 300), (250 + dx, 318)], 4, LEATH['d'], smoothc=True)
        squiglet(a, 250 + dx, 344, 34, pal('#c87a2a', '#6a3a10', '#f0b06a'))
        a.blob([(242 + dx, 360), (250 + dx, 392, 1), (258 + dx, 360)], pal('#c87a2a', '#6a3a10', '#f0b06a')['b'], '#6a3a10', None, ink=3)   # the snout
    return post


SHEET.add('tow-grn-sneaky-snufflers', pic(SNUF[0], snuf_act, back=snuf_back, post=snuf_post(0)), S25)
for i, L in enumerate(SNUF[1:], 1):
    SHEET.add(f'tow-grn-sneaky-snufflers#v{i}', pic(L, snuf_act, back=snuf_back, post=snuf_post(-40 * i + 20)), S25)


# ================================================================ BRUTES and BRUTE RAGERZ (30 x 30): big orcs in crude slabs of iron
RUSTI = pal('#7a6a58', '#3a3026', '#b0a090')   # brutes' crude armour: rust-brown iron, daubed yellow
YELW = pal('#e3a52b', '#9c6614', '#ffd56a')


class Brute(Orc):
    def __init__(self, cap='horned', skin=GREEN, head='scar', jaw=True, bare=False, paint=None):
        super().__init__(head, 'iron', None, skin=skin, plate=None if bare else RUSTI, big=1.14, jaw=jaw)
        self.bcap, self.bare, self.paint = cap, bare, paint
        self.aw, self.fr = (54, 44, 34), 24
        self.gaunt = RUSTI if not bare else LEATH

    def body(self, a):
        if not self.nolegs:
            legs(a, (170, 276), (230, 276), RUSTI if not self.bare else LEATH, IRON, hipL=(178, 238), hipR=(222, 238), w=38)
        if self.bare:
            torso(a, 200, 210, 90, 68, self.skin)
            a.tube([(136, 186), (264, 262)], 12, LEATH['b'], LEATH['d'])
            a.tube([(264, 186), (136, 262)], 12, LEATH['b'], LEATH['d'])
            a.blob(ell(200, 224, 14, 12), IRON['b'], IRON['d'], IRON['l'], ink=3)
            if self.paint:
                for s in (-1, 1):
                    a.line([(200 + s * 60, 196), (200 + s * 44, 240)], 7, self.paint)
        else:
            torso(a, 200, 210, 98, 70, RUSTI, sq=0.3)
            for pts in (((140, 196), (196, 186), (192, 244), (146, 250)), ((204, 186), (260, 196), (254, 250), (208, 244))):   # riveted slabs
                a.blob([(*p, 1) for p in pts], RUSTI['b'], RUSTI['d'], RUSTI['l'], sharp=True, ink=4)
                for p in pts:
                    a.dot(p[0] + (8 if p[0] < 200 else -8), p[1] + (8 if p[1] < 220 else -8), 3.2, METAL['l'], ink=2)
            a.blob([(184, 258), (216, 258), (200, 276, 1)], pal('#e3a52b', '#9c6614', '#ffd56a')['b'], '#9c6614', None, ink=3)   # a yellow glyph

    def top(self, a):
        for s in (-1, 1):
            if self.bare:
                T.pad(a, (200 + s * 80, 188), 32, 26, LEATH, None, 0, spikes=2, out=s, spike_col=METAL)
            else:
                T.pad(a, (200 + s * 80, 186), 42, 34, RUSTI, YELW, 0, spikes=3, out=s, spike_col=METAL)
        r = 46 * self.big
        orc_head(a, (200, 182), r, self.skin, self.head, jaw_open=self.jaw)
        if self.bcap == 'visor':   # a crude iron mask-helm, only the eyes and tusks showing
            x, y = 200, 182
            a.blob([(x - r * 0.95, y + r * 0.5), (x - r * 0.9, y - r * 0.5), (x, y - r * 0.95), (x + r * 0.9, y - r * 0.5), (x + r * 0.95, y + r * 0.5),
                    (x + r * 0.5, y + r * 0.7), (x, y + r * 0.6), (x - r * 0.5, y + r * 0.7)], RUSTI['b'], RUSTI['d'], RUSTI['l'])
            a.line([(x - r * 0.7, y + r * 0.1), (x + r * 0.7, y + r * 0.1)], 6, YELW['b'])
            for s in (-1, 1):
                a.blob(ell(x + s * r * 0.34, y + r * 0.38, 8, 5), '#000', '#000', None, ink=0)
                a.dot(x + s * r * 0.34, y + r * 0.38, 3.5, '#ff2a12')
                a.blob([(x + s * r * 0.6, y - r * 0.3), (x + s * r * 1.3, y - r * 0.9, 1), (x + s * r * 0.8, y)], BONE['b'], BONE['d'], None, ink=4)
        elif self.bcap:
            orc_cap(a, (200, 182), r, RUSTI, self.bcap)


def b_paired(a, B):
    for S_, E, H, side, d in (((126, 194), (84, 240), (104, 288), 1, (-0.25, 1)), ((274, 194), (316, 240), (296, 288), -1, (0.25, 1))):
        limb3(a, B, S_, E, H)
        cleaver(a, H, unit(d), side, 92)
        fist(a, H, B.fr, B.hand, (0, 1))


def b_front(a, B, w):
    front_arms(a, B.up, fore=B.fore, gaunt=B.gaunt, hand=B.hand, w=B.aw, sh=((126, 194), (274, 194)))
    fist(a, RH, B.fr, B.hand, (0, 1)); w(); fist(a, LH, B.fr, B.hand, (0, 1))


def gore_hacka(a):
    """a brute's polearm: a long haft, a huge jagged cleaver blade"""
    u = unit(V(RH, LH))
    A = add(RH, u, -70); B_ = add(LH, u, 60)
    haft(a, A, B_, 13, WOOD, wraps=(0.4, 0.62))
    f = local(B_, u, 1)
    a.blob([(*f(-10, -10), 1), (*f(60, -16), 1), f(74, 10), f(62, 30), (*f(70, 52), 1), f(30, 56), (*f(-10, 30), 1)], METAL['b'], METAL['d'], METAL['l'])
    a.blob([f(56, -14), (*f(78, -24), 1), f(62, -6)], METAL['b'], METAL['d'], None, sharp=True, ink=3)


def b_flail(a, B):
    H = (96, 286)
    limb3(a, B, (126, 194), (86, 238), H)
    T.flail(a, H, unit((-0.2, 1)), [(70, 330), (58, 346)], (64, 352))
    fist(a, H, B.fr, B.hand, (0, 1))
    limb3(a, B, (274, 194), (316, 240), (296, 286))
    fist(a, (296, 286), B.fr, B.hand, (0, 1))


def boss_klaw(a, B):
    big_choppa_r(a, B, 104)
    H = (296, 288)
    limb3(a, B, (274, 194), (318, 240), H)
    T.claw(a, H, unit((0.1, 1)), IRON, METAL)


def b_standard(a, B):
    haft(a, (230, 176), (262, 26), 10, WOOD)
    a.blob([(258, 30, 1), (320, 40, 1), (312, 116, 1), (262, 108, 1)], pal('#e3a52b', '#9c6614', '#ffd56a')['b'], '#9c6614', '#ffd56a', sharp=True)
    a.blob([(276, 56), (300, 60), (288, 90, 1)], BLK['b'], BLK['d'], None, ink=3)   # a crude Brawn glyph
    skull(a, 262, 22, 13, BONE2)


def b_horn(a, B):
    big_choppa_r(a, B, 90)
    limb3(a, B, (274, 194), (310, 236), (298, 278))
    a.tube([(292, 262), (310, 292), (326, 324), (330, 348)], 16, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
    a.blob(ell(330, 356, 20, 13, 12), BONE['b'], BONE['d'], BONE['l'])
    a.blob(ell(330, 358, 11, 6, 10), '#1a1208', '#000', None, ink=3)
    fist(a, (298, 278), B.fr, B.hand, (0, 1))


def bfig(B, weapon='paired', role=None):
    def act(a, B):
        if role == 'champion':
            boss_klaw(a, B)
        elif role == 'musician':
            b_horn(a, B)
        elif weapon == 'paired':
            b_paired(a, B)
        elif weapon == 'hand':
            big_choppa_r(a, B, 98)
            limb3(a, B, (274, 194), (316, 240), (296, 286))
            fist(a, (296, 286), B.fr, B.hand, (0, 1))
        elif weapon == 'spear':   # a light lance couched forward
            limb3(a, B, (126, 194), (90, 214), (84, 176))
            spear(a, (90, 80), (70, 380), 13, METAL, WOOD, 50)
            fist(a, (84, 176), B.fr, B.hand, (0, -1))
            limb3(a, B, (274, 194), (316, 240), (296, 286))
            fist(a, (296, 286), B.fr, B.hand, (0, 1))
        elif weapon == 'halberd':
            b_front(a, B, lambda: gore_hacka(a))
        elif weapon == 'great':
            b_front(a, B, lambda: great_axe_front(a, METAL, WOOD, 1.3))
        elif weapon == 'flail':
            b_flail(a, B)
    return pic(B, act, back=b_standard if role == 'standard' else None)


BRUTES = [Brute('visor'), Brute('horned', head='mohawk'), Brute('boar', skin=OGREEN)]
for suf, w in (('', 'paired'), ('-halberd', 'halberd'), ('-great', 'great')):
    SHEET.add(f'tow-grn-brutes{suf}', bfig(BRUTES[0], w), (30, 30))
    for i, L in enumerate(BRUTES[1:], 1):
        SHEET.add(f'tow-grn-brutes{suf}#v{i}', bfig(L, w), (30, 30))
SHEET.add('tow-grn-brutes-champion', bfig(Brute('visor', skin=OGREEN), role='champion'), (30, 30))

RAGERZ = [Brute(None, head='mohawk', bare=True, paint='#d9442f'), Brute(None, head='scar', bare=True, paint=PAINT), Brute('plain', head='topknot', bare=True, paint='#d9442f')]
for suf, w in (('', 'flail'), ('-great', 'great')):
    SHEET.add(f'tow-grn-brute-ragerz{suf}', bfig(RAGERZ[0], w), (30, 30))
    for i, L in enumerate(RAGERZ[1:], 1):
        SHEET.add(f'tow-grn-brute-ragerz{suf}#v{i}', bfig(L, w), (30, 30))
SHEET.add('tow-grn-brute-ragerz-champion', bfig(Brute('horned', head='scar', bare=True, paint='#d9442f', skin=OGREEN), role='champion'), (30, 30))


# ================================================================ OGRES in a greenskin warband: iron plates daubed with Brawn's glyph, orc-tooth necklaces
import tow_redraw_ok as OK  # noqa: E402


class GrnOgre(OK.Ogre):
    def __init__(self, i=0, hat='helm', plate=None):
        super().__init__(i, plate=plate, cloth=pal('#4a5a2a', '#24300e', '#7a8a54'), hat=hat)

    def body(self, a):
        super().body(a)
        a.blob([(178, 228), (222, 228), (200, 254, 1)], '#d9442f', '#6a1a10', None, ink=3)   # Brawn's red jaw on the gut-plate
        for i in range(7):   # an orc-tooth necklace
            t = math.radians(30 + i * 20)
            a.blob([(200 + math.cos(t) * 54 - 4, 196 + math.sin(t) * 20), (200 + math.cos(t) * 54, 210 + math.sin(t) * 20, 1), (200 + math.cos(t) * 54 + 4, 196 + math.sin(t) * 20)],
                   BONE['b'], BONE['d'], None, sharp=True, ink=2)


GOG = [GrnOgre(0), GrnOgre(1, hat='topknot'), GrnOgre(2, hat='fur')]


def og_maker(L, w, sh, role=None):
    return OK.big_ogre(L, w, sh, role)


for suf, w, sh in (('', 'axe', False), ('-shield', 'axe', True), ('-paired', 'paired', False), ('-great', 'greataxe', False)):
    SHEET.add(f'tow-grn-ogres{suf}', og_maker(GOG[0], w, sh), (40, 40), 1.6, (640, 640))
    for i, L in enumerate(GOG[1:], 1):
        SHEET.add(f'tow-grn-ogres{suf}#v{i}', og_maker(L, w, sh), (40, 40), 1.6, (640, 640))
for role, (L, w, sh) in {'champion': (GrnOgre(0, plate=IRON), 'greataxe', False), 'standard': (GOG[1], 'axe', False), 'musician': (GOG[2], 'axe', False)}.items():
    SHEET.add(f'tow-grn-ogres-{role}', og_maker(L, w, sh, role), (40, 40), 1.6, (640, 640))


# ================================================================ BIG sheet
# ---- Cave Trolls and Troll King: great cave trolls crusted with rock, drawn on the 533 troll frame
def troll_art(p, kit='hand', rock=True, crown=False, wide=False, chains=False):
    a = Big(533, 533)
    cx = 266
    legs(a, (cx - 50, 362), (cx + 50, 362), p, p, hipL=(cx - 36, 316), hipR=(cx + 36, 316), w=50)
    torso(a, cx, 262, 120, 92, p)
    for x, y, r in ((cx - 50, 230, 12), (cx + 40, 214, 10), (cx + 12, 300, 9), (cx - 70, 290, 8), (cx + 74, 270, 9)):
        a.blob(ell(x, y, r, r * 0.8), p['l'], p['b'], None, ink=3)
    if rock:   # slabs of stone grown into the back and shoulders
        for x0, y0, w0, h0 in ((cx - 70, 200, 40, 30), (cx + 10, 180, 50, 34), (cx + 80, 214, 34, 26), (cx - 20, 236, 36, 24)):
            a.blob([(x0 - w0, y0), (x0 - w0 * 0.4, y0 - h0, 1), (x0 + w0 * 0.6, y0 - h0 * 0.8, 1), (x0 + w0, y0 + h0 * 0.2, 1), (x0, y0 + h0 * 0.7, 1)],
                   STONE['b'], STONE['d'], STONE['l'], sharp=True, ink=4)
    if chains:
        chain(a, [(cx - 110, 230), (cx, 290), (cx + 110, 230)], IRON, 7)
    aw = (64, 50, 40)
    if wide:   # arms flung out to the sides: a great stone club, a grasping claw
        S1, S2 = (cx - 100, 250), (cx + 100, 250)
        arm(a, S1, (cx - 180, 300), (cx - 236, 330), p, p, p, w=aw)
        T.club(a, (cx - 236, 330), unit((-0.15, 1)), 118, STONE, nails=False)
        fist(a, (cx - 236, 330), 30, p, (0, 1))
        arm(a, S2, (cx + 180, 300), (cx + 236, 330), p, p, p, w=aw)
        for b in (-1, 0, 1):
            a.blob([(cx + 236 + b * 16 - 6, 344), (cx + 236 + b * 22, 384, 1), (cx + 236 + b * 16 + 6, 344)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
        a.blob(ell(cx + 236, 336, 32, 28), p['b'], p['d'], p['l'])
    elif kit == 'great':
        for S_, E, H in (((cx - 98, 250), (cx - 136, 340), (cx - 72, 392)), ((cx + 98, 250), (cx + 138, 330), (cx + 82, 376))):
            arm(a, S_, E, H, p, p, p, w=aw)
        fist(a, (cx - 72, 392), 30, p, (0, 1))
        T.club(a, (cx - 72, 392), unit(V((cx - 72, 392), (cx + 82, 376))), 230, STONE, nails=False)
        fist(a, (cx + 82, 376), 30, p, (0, 1))
    else:
        n = 2 if kit == 'paired' else 1
        for i, (S_, E, H, sd) in enumerate((((cx - 98, 250), (cx - 146, 318), (cx - 136, 396), 1), ((cx + 98, 250), (cx + 146, 318), (cx + 136, 396), -1))):
            arm(a, S_, E, H, p, p, p, w=aw)
            if i < n:
                T.club(a, H, unit((-0.12 * sd, 1)), 110, WOOD if not crown else STONE, nails=True)
            fist(a, H, 30, p, (0, 1))
    x, y, r = cx, 300, 48
    for sd in (-1, 1):
        a.blob([(x + sd * r * 0.7, y), (x + sd * r * 1.5, y - r * 0.3, 1), (x + sd * r * 0.8, y + r * 0.4)], p['b'], p['d'], None, ink=4)
    a.blob(ell(x, y + r * 0.55, r * 0.85, r * 0.58, 12), p['b'], p['d'], p['l'])
    a.blob(ell(x, y, r * 0.85, r * 0.75, 12), p['b'], p['d'], p['l'])
    for sd in (-1, 1):
        a.dot(x + sd * r * 0.3, y + r * 0.45, 6, '#ffd23a', ink=2)
        a.blob([(x + sd * r * 0.3, y + r * 0.98), (x + sd * r * 0.25, y + r * 0.62, 1), (x + sd * r * 0.12, y + r * 0.98)], BONE['b'], BONE['d'], None, ink=3)
    if crown:   # a crude iron crown
        a.blob(ell(x, y - r * 0.25, r * 0.7, r * 0.42, 12), IRON['b'], IRON['d'], IRON['l'], ink=4)
        for i in range(5):
            dx = (i - 2) * r * 0.3
            a.blob([(x + dx - 7, y - r * 0.4), (x + dx, y - r * 1.0, 1), (x + dx + 7, y - r * 0.4)], GOLD['b'], GOLD['d'], None, sharp=True, ink=3)
    return a


def cave(kit='hand', boss=False):
    def draw():
        a = Big(650, 650)
        a.shadow(325, 350, 270, 240)
        t = troll_art(DANK, kit, rock=True, crown=boss, chains=boss)
        embed(a, t, 325, 300, 266, 290, 1.42)
        return a
    return draw


add_big('tow-grn-cave-troll', cave('hand'), (50, 50))
add_big('tow-grn-cave-troll-paired', cave('paired'), (50, 50))
add_big('tow-grn-cave-troll-great', cave('great'), (50, 50))
add_big('tow-grn-cave-trollboss', cave('hand', True), (50, 50))
add_big('tow-grn-cave-trollboss-paired', cave('paired', True), (50, 50))
add_big('tow-grn-cave-trollboss-great', cave('great', True), (50, 50))


def troll king():
    a = Big(1300, 650)
    a.shadow(650, 330, 560, 260)
    t = troll_art(TROLL KING, rock=True, crown=True, wide=True)
    for x, y in ((206, 226), (330, 214)):   # river weed
        t.line([(x, y), (x + 10, y + 36), (x - 6, y + 64)], 8, '#3a6a2a', smoothc=True)
    embed(a, t, 650, 300, 266, 290, 1.85)
    return a


add_big('tow-grn-troll-king', troll king, (100, 50))


# ---- Great Wolf Riders (50 x 75): goblins in iron helms on great snarling armoured hounds
def great wolf(a, cx, top, kx=2.0, ky=1.4, coat=SNARL, bard=BLOODR):
    y = lambda v: top + v * ky
    x = lambda v: cx + v * kx
    k = (kx + ky) / 2
    for hip, paw in (((-40, 190), (-74, 140)), ((40, 190), (74, 140)), ((-38, 400), (-70, 470)), ((38, 400), (70, 470))):
        limb(a, (x(hip[0]), y(hip[1])), (x(paw[0]), y(paw[1])), 36 * k, 24 * k, coat)
        a.blob(ell(x(paw[0]), y(paw[1]), 14 * k, 11 * k, 8), coat['d'], '#1a1410', None, ink=4)
    a.tube([(x(0), y(170)), (x(10), y(120)), (x(4), y(90))], 22 * k, coat['b'], coat['d'], coat['l'], smoothc=True)   # a stubby tail
    a.blob(ell(x(0), y(200), 62 * kx, 56 * ky, 12), coat['b'], coat['d'], coat['l'])
    a.blob(ell(x(0), y(310), 60 * kx, 130 * ky, 14), coat['b'], coat['d'], coat['l'])
    for v in (230, 330):   # stripes
        a.line([(x(-50), y(v)), (x(0), y(v + 16)), (x(50), y(v))], 9, coat['d'], smoothc=True)
    # barding: a leather and iron coat over the back
    a.blob(ell(x(0), y(300), 46 * kx, 110 * ky, 14), bard['b'], bard['d'], bard['l'])
    for v in (230, 300, 370):
        a.line([(x(-40), y(v)), (x(40), y(v))], 6, IRON['b'])
        for s in (-30, 0, 30):
            a.dot(x(s), y(v), 4, METAL['l'], ink=2)
    a.blob(ell(x(0), y(420), 70 * kx, 50 * ky, 14), coat['l'], coat['b'], None)   # the ruff
    # a broad head, jaws open, slavering
    head = [(x(-40), y(430)), (x(40), y(430)), (x(38), y(490)), (x(24), y(552)), (x(0), y(566)), (x(-24), y(552)), (x(-38), y(490))]
    a.blob(head, coat['b'], coat['d'], coat['l'])
    a.blob([(x(-22), y(512)), (x(22), y(512)), (x(16), y(560)), (x(0), y(574), 1), (x(-16), y(560))], '#3a0a0e', '#1a0406', None, ink=4)
    for i in range(5):
        xx = -16 + i * 8
        a.blob([(x(xx) - 4, y(514)), (x(xx), y(530), 1), (x(xx) + 4, y(514))], BONE['l'], BONE['d'], None, sharp=True, ink=2)
    for s in (-1, 1):
        a.blob([(x(s * 22), y(436)), (x(s * 44), y(404), 1), (x(s * 42), y(450))], coat['b'], coat['d'], None, ink=4)
        a.dot(x(s * 17), y(478), 5 * k, '#ffcc33', ink=2)
        a.blob([(x(s * 14), y(550)), (x(s * 16), y(580), 1), (x(s * 20), y(548))], BONE['l'], BONE['d'], None, sharp=True, ink=2)


SNG = [G2('helm', armour=True, nose=n) for n in (1.1, 1.3, 0.9)]


def snarl_rider(kit='spear', shield=True, role=None, look=0, coat=SNARL):
    def draw():
        a = Big(650, 975)
        a.shadow(325, 480, 200, 400)
        great wolf(a, 325, 70, 2.0, 1.48, coat)
        OGB.rider(a, SNG[look] if role != 'champion' else G2('helm', armour=True, nose=1.5, feathers=1), kit, shield, role, 325, 520, 1.35)
        return a
    return draw


add_big('tow-grn-great-wolf-riders', snarl_rider(), (50, 75), vs=[snarl_rider(look=1, coat=SNARL2), snarl_rider(look=2)])
for r in ('champion', 'standard', 'musician'):
    add_big(f'tow-grn-great-wolf-riders-{r}', snarl_rider(role=r, coat=SNARL2 if r == 'standard' else SNARL), (50, 75))


# ---- Gigantic Spider Riders (50 x 50): a feathered forest goblin on a great hairy spider
FOREST = [G2('forest', nose=n) for n in (1.1, 1.3, 0.9)]


def gspider_rider(kit='spear', shield=True, role=None, look=0, coat=GSPID):
    def draw():
        a = Big(650, 650)
        a.shadow(325, 340, 270, 250)
        OGB.spider(a, 325, 400, 1.28, coat)
        for v in (-200, -150, -100):   # red hourglass bands on the abdomen
            a.line([(325 - 40, 400 + v * 1.28), (325 + 40, 400 + v * 1.28)], 7, '#c83a2a')
        OGB.rider(a, FOREST[look] if role != 'champion' else G2('forest', nose=1.5, armour=True), kit, shield, role, 325, 300, 1.3)
        return a
    return draw


add_big('tow-grn-gigantic-spider-riders', gspider_rider(), (50, 50), vs=[gspider_rider(look=1, coat=GSPID2), gspider_rider(look=2)])
for suf, kit, sh in (('-spear-shield', 'spear', True), ('-spear', 'spear', False), ('-shield', 'hand', True), ('-ranged', 'bow', False), ('-ranged-shield', 'bow', True)):
    add_big(f'tow-grn-gigantic-spider-riders{suf}', gspider_rider(kit, sh), (50, 50))
for r in ('champion', 'standard', 'musician'):
    add_big(f'tow-grn-gigantic-spider-riders-{r}', gspider_rider('spear', True, r, coat=GSPID2 if r == 'musician' else GSPID), (50, 50))


# ---- Boar Brutes (50 x 75): Brutes on huge armoured war pigs
def boar(a, cx, top, kx=1.9, ky=1.55, coat=GRUNT, armour=IRON):
    y = lambda v: top + v * ky
    x = lambda v: cx + v * kx
    k = (kx + ky) / 2
    for hip, paw in (((-56, 170), (-84, 130)), ((56, 170), (84, 130)), ((-56, 420), (-84, 470)), ((56, 420), (84, 470))):
        limb(a, (x(hip[0]), y(hip[1])), (x(paw[0]), y(paw[1])), 44 * k, 32 * k, coat)
        a.blob(ell(x(paw[0]), y(paw[1]), 15 * k, 12 * k, 8), OGB.BLACKISH['b'], OGB.BLACKISH['d'], None, ink=4)
    a.tube([(x(0), y(120)), (x(10), y(80)), (x(0), y(56))], 10 * k, coat['d'], '#1a0e04', coat['b'], smoothc=True)
    a.blob(ell(x(0), y(300), 92 * kx, 190 * ky, 16), coat['b'], coat['d'], coat['l'])
    a.blob(ell(x(0), y(300), 74 * kx, 156 * ky, 16), armour['b'], armour['d'], armour['l'])
    for v in range(180, 430, 50):   # riveted iron bands
        a.line([(x(-70), y(v)), (x(70), y(v))], 6, armour['d'])
        for s in (-50, 0, 50):
            a.dot(x(s), y(v), 4, METAL['l'], ink=2)
    head = [(x(-56), y(450)), (x(56), y(450)), (x(50), y(520)), (x(32), y(572)), (x(-32), y(572)), (x(-50), y(520))]
    a.blob(head, coat['b'], coat['d'], coat['l'])
    a.blob([(x(-44), y(452)), (x(44), y(452)), (x(36), y(510)), (x(-36), y(510))], armour['b'], armour['d'], armour['l'])   # the iron face plate
    a.blob(ell(x(0), y(566), 30 * kx, 18 * ky, 10), '#c08a7a', '#7a4a3a', None, ink=4)
    for s in (-1, 1):
        a.blob([(x(s * 24), y(548)), (x(s * 64), y(530)), (x(s * 84), y(478), 1), (x(s * 56), y(524)), (x(s * 20), y(560))], BONE['b'], BONE['d'], BONE['l'])
        a.blob([(x(s * 26), y(470)), (x(s * 40), y(420), 1), (x(s * 44), y(474))], METAL['b'], METAL['d'], None, sharp=True, ink=3)   # a horn on the plate
        a.dot(x(s * 22), y(500), 5 * k, '#ff3b1f', ink=2)


GG = [Brute('visor'), Brute('horned', head='mohawk'), Brute('boar', skin=OGREEN)]


def gore_rider(kit='hand', role=None, look=0, coat=GRUNT):
    def draw():
        a = Big(650, 975)
        a.shadow(325, 480, 230, 420)
        boar(a, 325, -20, 1.9, 1.55, coat)
        B = GG[look] if role != 'champion' else Brute('visor', skin=OGREEN)
        ride_fn(a, bfig(B, kit, role), B, 325, 450, 1.15)
        return a
    return draw


add_big('tow-grn-boar-brutes', gore_rider(), (50, 75), vs=[gore_rider(look=1, coat=GRUNT2), gore_rider(look=2)])
add_big('tow-grn-boar-brutes-spear', gore_rider('spear'), (50, 75), vs=[gore_rider('spear', look=1, coat=GRUNT2), gore_rider('spear', look=2)])
for r in ('champion', 'standard', 'musician'):
    add_big(f'tow-grn-boar-brutes-{r}', gore_rider(role=r, coat=GRUNT2 if r == 'standard' else GRUNT), (50, 75))


# ---- characters on the mounts they buy
def great-shaman_boar():
    a = Big(480, 960)
    a.shadow(240, 480, 120, 300)
    OGB.boar(a, 240, 160, 1.08, coat=SPLEEN)
    for y0 in (300, 380):   # bone fetishes hung on Savage Boar's flanks
        for s in (-1, 1):
            a.tube([(240 + s * 86, y0), (240 + s * 104, y0 + 30)], 8, BONE['b'], BONE['d'])
            skull(a, 240 + s * 108, y0 + 40, 11, BONE2)
    ride(a, 'great-shaman', 240, 420, 1.0)
    return a


add_big('tow-grn-great-shaman-savage-boar', great-shaman_boar, (30, 60), 1.6)


def beast-boss_cave-beast():
    a = Big(650, 650)
    a.shadow(325, 340, 250, 230)
    OGB.cave beast(a, 325, 310, 220)
    ride(a, 'beast-boss', 325, 228, 1.1)
    return a


add_big('tow-grn-beast-boss-great-cave-cave-beast', beast-boss_cave-beast, (50, 50))


def fat-goblin-king_chariot():
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 220, 520)
    a.tube([(cx, 470), (cx, 1000)], 20, WOOD['b'], WOOD['d'], WOOD['l'])

    def crew_draw():
        ride(a, 'fat-goblin-king', cx - 50, 330, 1.15)
        OGB.rider(a, Gob(False, 0), 'spear', False, None, cx + 96, 300, 0.95)
    OGB.car(a, cx, 170, 480, crew_draw)
    for xx in (cx - 92, cx + 92):
        OGB.wolf(a, xx, 560, 0.95)
    return a


add_big('tow-grn-fat-goblin-king-wolf-chariot', fat-goblin-king_chariot, (50, 100))


def shaman_rider_art():
    Orc.nolegs = True
    try:
        return OG.weirdboy()
    finally:
        Orc.nolegs = False


def shaman_boar():
    a = Big(480, 960)
    a.shadow(240, 480, 120, 300)
    OGB.boar(a, 240, 160, 1.08, armour=IRON)
    embed(a, shaman_rider_art(), 240, 420, 200, 220, 1.0, drop_shadow=True)
    return a


def shaman_wyvern():
    old = OGB.rider
    OGB.rider = lambda a, B, kit, shield, role, cx, cy, k=1.0: embed(a, shaman_rider_art(), cx, cy, 200, 220, k, drop_shadow=True)
    try:
        return OGB.wyvern_rider()
    finally:
        OGB.rider = old


add_big('tow-grn-orc-shamans-war-boar', shaman_boar, (30, 60), 1.6)
add_big('tow-grn-orc-shamans-wyvern', shaman_wyvern, (50, 100))


import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('grn', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
