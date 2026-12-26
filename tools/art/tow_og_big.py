# ORC & GOBLIN TRIBES TOKENS — round 2: everything bigger than a greenskin on foot. Wolf Riders, Spider Riders, Boar Riders (+ Savage), the chariots, Trolls (common, stone, river),
# the Troll Hag, the Giant, the Wyvern, the Cave Cave Beast rider, Mangler Cave Beasts, a cave beast herd, the Titan,
# Tiny Goblins and the Pump Wagon, the Rock Lobber, Bolt Throwa and Doom Diver. Imported by tow_redraw_og.py.
#
# SCALE: the orcs on foot are drawn on a 400 px canvas for a 25 mm base x 1.6 = 10 canvas px per mm; every
# picture here uses the same (canvas = base mm x overhang x 10), so a rider is the size of a Boy on foot.
# Riders are the round-1 figures (tow_redraw_og.figure) with their legs left off, set on the mount.
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, legs, torso, haft, axe_head, cleaver, sword,
                           spear, club, round_shield, chain, orc_head, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, BONE,
                           IRON, GREEN, DGREEN, SKINP, CHECK)
from tow_token_svg4 import skull, BONE2, OGREEN, great_choppa_front
from tow_woc_big import Big, embed, wings, dragon_head
from tow_token_lib import grow

PX = 10
WOLF = pal('#6e6a66', '#3a3634', '#a4a09a')
BOAR = pal('#6a4a32', '#3a2414', '#9a7652')
SPID = pal('#3a3040', '#18121c', '#6a5a72')
SQ = pal('#d0402a', '#7a1a10', '#f2826a')
STONE = pal('#8a8a86', '#4e4e4a', '#c0c0b8')
RIVER = pal('#5a8a7a', '#2e4e42', '#8ec2ae')
TROLLC = pal('#9aaa7c', '#5a6640', '#cad6aa')
GIANT = pal('#d0a07a', '#8a5e3e', '#f2caa8')
WYV = pal('#4a6a3a', '#24361a', '#7ca064')
SNOT = pal('#9ccc4e', '#5a8a22', '#cff08a')
MUSH = pal('#c43a2a', '#721a10', '#f07a62')


def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def rider(a, B, kit, shield, role, cx, cy, k=1.0):
    """A round-1 figure, legs off, seated with its middle at (cx, cy)."""
    from tow_redraw_og import figure
    B.nolegs = True
    f = figure(B, kit, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


# ---------------------------------------------------------------- mounts (head DOWN)
def wolf(a, cx, top, k=1.0, coat=WOLF):
    """A giant wolf, ~top..top+620*k long: tail at the top, head at the bottom."""
    y = lambda v: top + v * k
    x = lambda v: cx + v * k
    for hip, paw in (((-40, 190), (-74, 140)), ((40, 190), (74, 140)), ((-38, 400), (-70, 470)), ((38, 400), (70, 470))):
        limb(a, (x(hip[0]), y(hip[1])), (x(paw[0]), y(paw[1])), 34 * k, 22 * k, coat)
        a.blob(ell(x(paw[0]), y(paw[1]), 13 * k, 11 * k, 8), coat['d'], '#1a1410', None, ink=4)
    a.tube([(x(0), y(170)), (x(14), y(100)), (x(-6), y(40)), (x(8), y(0))], 26 * k, coat['b'], coat['d'], coat['l'], smoothc=True)
    a.blob(ell(x(0), y(200), 62 * k, 56 * k, 12), coat['b'], coat['d'], coat['l'])
    a.blob(ell(x(0), y(310), 58 * k, 130 * k, 14), coat['b'], coat['d'], coat['l'])
    # the ruff and head forward
    a.blob(ell(x(0), y(420), 66 * k, 46 * k, 14), coat['l'], coat['b'], None)
    head = [(x(-36), y(430)), (x(36), y(430)), (x(32), y(486)), (x(16), y(550)), (x(0), y(566)), (x(-16), y(550)), (x(-32), y(486))]
    a.blob(head, coat['b'], coat['d'], coat['l'])
    for s in (-1, 1):
        a.blob([(x(s * 20), y(436)), (x(s * 40), y(400), 1), (x(s * 40), y(446))], coat['b'], coat['d'], None, ink=4)
        a.dot(x(s * 15), y(480), 5 * k, '#ffcc33', ink=2)
        a.blob([(x(s * 10), y(552)), (x(s * 12), y(574), 1), (x(s * 15), y(550))], BONE['l'], BONE['d'], None, sharp=True, ink=2)


def boar(a, cx, top, k=1.0, coat=BOAR, armour=None):
    y = lambda v: top + v * k
    x = lambda v: cx + v * k
    for hip, paw in (((-56, 170), (-84, 130)), ((56, 170), (84, 130)), ((-56, 420), (-84, 470)), ((56, 420), (84, 470))):
        limb(a, (x(hip[0]), y(hip[1])), (x(paw[0]), y(paw[1])), 44 * k, 32 * k, coat)
        a.blob(ell(x(paw[0]), y(paw[1]), 15 * k, 12 * k, 8), BLACKISH['b'], BLACKISH['d'], None, ink=4)
    a.tube([(x(0), y(120)), (x(10), y(80)), (x(0), y(56))], 10 * k, coat['d'], '#1a0e04', coat['b'], smoothc=True)
    a.blob(ell(x(0), y(300), 92 * k, 190 * k, 16), coat['b'], coat['d'], coat['l'])
    if armour:
        a.blob(ell(x(0), y(300), 70 * k, 150 * k, 16), armour['b'], armour['d'], armour['l'])
    for v in range(150, 430, 30):  # the bristle ridge
        a.blob([(x(-8), y(v)), (x(0), y(v - 26), 1), (x(8), y(v))], coat['d'], '#140a02', None, sharp=True, ink=3)
    head = [(x(-54), y(450)), (x(54), y(450)), (x(48), y(520)), (x(30), y(570)), (x(-30), y(570)), (x(-48), y(520))]
    a.blob(head, coat['b'], coat['d'], coat['l'])
    a.blob(ell(x(0), y(566), 30 * k, 18 * k, 10), '#c08a7a', '#7a4a3a', None, ink=4)
    for s in (-1, 1):
        a.blob([(x(s * 24), y(548)), (x(s * 62), y(530)), (x(s * 78), y(486), 1), (x(s * 54), y(526)), (x(s * 20), y(560))], BONE['b'], BONE['d'], BONE['l'])
        a.blob([(x(s * 34), y(458)), (x(s * 58), y(426), 1), (x(s * 56), y(470))], coat['b'], coat['d'], None, ink=4)
        a.dot(x(s * 22), y(494), 5 * k, '#ff3b1f', ink=2)


BLACKISH = pal('#2a2622', '#121010', '#4a4440')


def spider(a, cx, cy, k=1.0, coat=SPID, legs_n=8):
    """A spider from above: abdomen behind (up), thorax, eight jointed legs splayed, fangs forward (down)."""
    x = lambda v: cx + v * k
    y = lambda v: cy + v * k
    for i in range(4):
        for s in (-1, 1):
            ang = math.radians(-60 + i * 40)
            hip = (x(s * 34), y(10 + i * 18 - 30))
            knee = (x(s * (34 + math.cos(ang) * 120)), y(-30 + i * 18 + math.sin(ang) * 120 - 40))
            foot = (x(s * (34 + math.cos(ang) * 190)), y(-30 + i * 18 + math.sin(ang) * 190 + 20))
            a.tube([hip, knee], 16 * k, coat['b'], coat['d'], coat['l'])
            a.tube([knee, foot], 11 * k, coat['b'], coat['d'], coat['l'])
    a.blob(ell(x(0), y(-130), 96 * k, 116 * k, 16), coat['b'], coat['d'], coat['l'])
    for v in (-180, -130, -80):
        a.line([(x(-50), y(v)), (x(50), y(v))], 6 * k, '#c0a020')
    a.blob(ell(x(0), y(10), 60 * k, 66 * k, 14), coat['b'], coat['d'], coat['l'])
    for s in (-1, 1):
        a.blob([(x(s * 10), y(66)), (x(s * 22), y(110), 1), (x(s * 26), y(64))], BONE['b'], BONE['d'], None, ink=3)
    for i in range(6):
        a.dot(x(-25 + i * 10), y(48 - (i % 2) * 6), 4.5 * k, '#ff3b1f')


def cave beast(a, cx, cy, r, mouth=True, horns=True):
    for s in (-1, 1):
        a.blob(ell(cx + s * r * 0.45, cy + r * 0.82, r * 0.26, r * 0.2), SQ['d'], '#3a0a04', None)
    a.blob(ell(cx, cy, r, r * 0.94, 18), SQ['b'], SQ['d'], SQ['l'])
    if mouth:
        a.blob([(cx - r * 0.8, cy + r * 0.26), (cx + r * 0.8, cy + r * 0.26), (cx + r * 0.56, cy + r * 0.88), (cx, cy + r * 1.06), (cx - r * 0.56, cy + r * 0.88)],
               '#3a0a0e', '#1a0406', None)
        n = 9
        for i in range(n):
            xx = cx - r * 0.66 + i * r * 1.32 / (n - 1)
            a.blob([(xx - r * 0.06, cy + r * 0.3), (xx, cy + r * 0.56, 1), (xx + r * 0.06, cy + r * 0.3)], BONE['l'], BONE['d'], None, sharp=True, ink=3)
    for s in (-1, 1):
        a.dot(cx + s * r * 0.5, cy - r * 0.04, r * 0.1, '#ffe066', ink=3); a.dot(cx + s * r * 0.5, cy - r * 0.04, r * 0.04, INK)
        if horns:
            a.blob([(cx + s * r * 0.3, cy - r * 0.6), (cx + s * r * 0.6, cy - r * 1.0, 1), (cx + s * r * 0.5, cy - r * 0.5)], BONE['b'], BONE['d'], None)


# ---------------------------------------------------------------- cavalry
def wolf_rider(kit='hand', shield=True, role=None, look=0):
    def draw():
        from tow_redraw_og import Gob
        a = Big(400, 800)
        a.shadow(200, 400, 92, 250)
        wolf(a, 200, 110, 1.0)
        rider(a, Gob(True, look, 1.0), kit, shield, role, 200, 360, 1.0)
        return a
    return draw


def spider_rider(kit='hand', shield=True, look=0):
    def draw():
        from tow_redraw_og import Gob
        a = Big(400, 800)
        a.shadow(200, 420, 150, 260)
        spider(a, 200, 470, 0.95)
        rider(a, Gob(True, look, 1.0), kit, shield, None, 200, 380, 1.0)
        return a
    return draw


def boar_boy(kit='hand', shield=False, role=None, savage=False, look=0):
    def draw():
        from tow_redraw_og import Orc, ORC_LOOKS, SAV_LOOKS
        a = Big(480, 960)
        a.shadow(240, 480, 120, 300)
        boar(a, 240, 160, 1.08, armour=None if savage else IRON)
        L = (SAV_LOOKS if savage else ORC_LOOKS)[look]
        rider(a, Orc(L.head, L.pads, L.cap, skin=L.skin, belly=L.belly, war=L.war, jaw=L.jaw), kit, shield, role, 240, 420, 1.0)
        return a
    return draw


# ---------------------------------------------------------------- chariots (50 x 100 mm x 1.3 = 650 x 1300)
def car(a, cx, top, bot, crew_draw):
    for s in (-1, 1):
        x0 = cx + s * 150
        a.blob([(x0, top + 20), (x0 + s * 44, top + 20), (x0 + s * 46, (top + bot) / 2), (x0 + s * 44, bot - 20), (x0, bot - 20)], WOOD['d'], '#2a1a0a', WOOD['b'])
        hub = (x0 + s * 22, (top + bot) / 2)
        for kk in range(-2, 3):
            a.blob([(x0 + s * 44, hub[1] + kk * 34 - 7), (x0 + s * 70, hub[1] + kk * 34, 1), (x0 + s * 44, hub[1] + kk * 34 + 7)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
        a.blob(ell(hub[0], hub[1], 18, 18), IRON['b'], IRON['d'], IRON['l'])
    a.blob([(cx - 146, top), (cx + 146, top), (cx + 150, bot - 30), (cx + 80, bot), (cx - 80, bot), (cx - 150, bot - 30)], WOOD['b'], WOOD['d'], WOOD['l'])
    for xx in range(cx - 110, cx + 120, 40):
        a.line([(xx, top + 14), (xx, bot - 20)], 3, WOOD['d'])
    for xx in (cx - 100, cx, cx + 100):
        a.blob([(xx - 10, bot - 20), (xx, bot + 30, 1), (xx + 10, bot - 20)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
    crew_draw()


def chariot(beast='boar', crew='orc'):
    def draw():
        from tow_redraw_og import Orc, Gob, ORC_LOOKS, BLK_LOOKS
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 220, 520)
        a.tube([(cx, 470), (cx, 1000)], 20, WOOD['b'], WOOD['d'], WOOD['l'])

        def crew_draw():
            if crew == 'black':
                rider(a, BLK_LOOKS[0], 'great', False, None, cx - 70, 320, 0.95)
                rider(a, BLK_LOOKS[1], 'paired', False, None, cx + 74, 300, 0.95)
            elif crew == 'orc':
                rider(a, ORC_LOOKS[0], 'spear', False, None, cx - 70, 320, 0.95)
                rider(a, ORC_LOOKS[1], 'hand', False, None, cx + 74, 300, 0.95)
            else:
                rider(a, Gob(True, 0), 'spear', False, None, cx - 70, 320, 1.0)
                rider(a, Gob(True, 1), 'bow', False, None, cx + 74, 300, 1.0)
        car(a, cx, 170, 480, crew_draw)
        for xx in (cx - 92, cx + 92):
            if beast == 'boar':
                boar(a, xx, 520, 0.82, armour=IRON if crew == 'black' else None)
            else:
                wolf(a, xx, 560, 0.95)
        return a
    return draw


# ---------------------------------------------------------------- trolls (40 mm x 1.6 -> 640)
def troll(kind='common', kit='hand'):
    def draw():
        import tow_woc_big as W
        old = W.TROLL
        W.TROLL = {'common': TROLLC, 'stone': STONE, 'river': RIVER}[kind]
        t = W.troll(kit)()
        W.TROLL = old
        a = Big(640, 640)
        a.shadow(320, 350, 200, 170)
        embed(a, t, 320, 320, 266, 266, 1.2, drop_shadow=True)
        if kind == 'stone':   # crystals growing from the back and shoulders
            for x0, y0, h in ((250, 200, 40), (330, 180, 52), (400, 214, 36), (210, 260, 30)):
                a.blob([(x0 - 12, y0 + 10), (x0, y0 - h, 1), (x0 + 12, y0 + 10)], pal('#9ad0ff', '#4a7ab0', '#e0f4ff')['b'], '#4a7ab0', '#e0f4ff', sharp=True, ink=4)
        if kind == 'river':   # weed and a fish hanging off it
            a.line([(220, 220), (240, 260), (226, 300)], 7, '#3a6a2a', smoothc=True)
            a.line([(400, 210), (390, 250), (410, 290)], 7, '#3a6a2a', smoothc=True)
            a.blob([(300, 200), (340, 190), (360, 206, 1), (340, 220)], pal('#b0c0c8', '#607078', '#e0eef4')['b'], '#607078', None, ink=4)
        return a
    return draw


def troll_hag():
    a = Big(780, 1300)
    cx = 390
    a.shadow(cx, 640, 300, 500)
    import tow_woc_big as W
    old = W.TROLL
    W.TROLL = pal('#8a9a7a', '#4a5a3a', '#bccaa8')
    t = W.troll('great')()
    W.TROLL = old
    # a shawl of rags behind, long stringy hair, a cauldron on her back
    a.blob([(cx - 260, 560), (cx - 120, 360), (cx + 120, 360), (cx + 260, 560), (cx + 200, 720), (cx - 200, 720)], FUR['b'], FUR['d'], FUR['l'])
    a.blob(ell(cx, 380, 120, 90, 14), IRON['b'], IRON['d'], IRON['l'])
    a.blob(ell(cx, 372, 92, 62, 14), '#5aa83a', '#2a6a1a', '#a8e080')
    embed(a, t, cx, 680, 266, 266, 2.3, drop_shadow=True)
    for s in (-1, 1):
        a.line([(cx + s * 20, 640), (cx + s * 60, 520), (cx + s * 50, 420)], 10, '#c8c8b0', smoothc=True)
    return a


# ---------------------------------------------------------------- the Giant (50 x 75 mm x 1.3 = 650 x 975)
def giant():
    a = Big(650, 975)
    cx = 325
    a.shadow(cx, 500, 250, 380)
    legs(a, (cx - 80, 690), (cx + 80, 690), GIANT, LEATH, hipL=(cx - 60, 600), hipR=(cx + 60, 600), w=84)
    torso(a, cx, 480, 190, 150, GIANT)
    a.blob(ell(cx, 560, 130, 90, 14), GIANT['b'], GIANT['d'], GIANT['l'])   # the belly
    a.blob([(cx - 150, 600), (cx + 150, 600), (cx + 130, 680), (cx, 700, 1), (cx - 130, 680)], LEATH['b'], LEATH['d'], LEATH['l'])
    for x0, y0 in ((cx - 90, 420), (cx + 60, 380)):   # patches and rope
        a.blob([(x0, y0), (x0 + 40, y0), (x0 + 40, y0 + 34), (x0, y0 + 34)], FUR['b'], FUR['d'], None, sharp=True, ink=4)
    aw = (110, 90, 70)
    for S_, E, H in (((cx - 170, 450), (cx - 230, 620), (cx - 130, 700)), ((cx + 170, 450), (cx + 236, 600), (cx + 150, 690))):
        arm(a, S_, E, H, GIANT, GIANT, GIANT, w=aw)
    fist(a, (cx - 130, 700), 52, GIANT, (0, 1))
    T.club(a, (cx - 130, 700), unit(V((cx - 130, 700), (cx + 150, 690))), 470, WOOD, nails=False)
    fist(a, (cx + 150, 690), 52, GIANT, (0, 1))
    # the head: bald, a big nose, a tuft of hair, forward of the shoulders
    x, y, r = cx, 470, 92
    a.blob(ell(x, y + r * 0.45, r * 0.78, r * 0.55, 12), GIANT['b'], GIANT['d'], GIANT['l'])
    a.blob(ell(x, y, r * 0.9, r * 0.85, 16), GIANT['b'], GIANT['d'], GIANT['l'])
    a.blob(ell(x, y + r * 0.62, r * 0.18, r * 0.24), GIANT['d'], '#5a3a22', None, ink=4)
    a.tube([(x - 20, y - r * 0.6), (x, y - r * 0.9), (x + 24, y - r * 0.7)], 16, LEATH['b'], LEATH['d'], smoothc=True)
    for s in (-1, 1):
        a.dot(x + s * r * 0.32, y + r * 0.4, 8, INK)
        a.blob([(x + s * r * 0.8, y), (x + s * r * 1.05, y - r * 0.1, 1), (x + s * r * 0.85, y + r * 0.3)], GIANT['b'], GIANT['d'], None, ink=4)
    return a


# ---------------------------------------------------------------- Wyvern (50 x 100 mm x 1.3 = 650 x 1300), ridden
def wyvern_rider():
    from tow_redraw_og import Orc
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 680, 230, 480)
    a.tube([(cx, 520), (cx + 50, 380), (cx - 30, 250), (cx + 30, 140), (cx + 80, 100)], 50, WYV['b'], WYV['d'], WYV['l'], smoothc=True)
    a.blob([(cx + 70, 80), (cx + 140, 70, 1), (cx + 104, 120)], BONE['b'], BONE['d'], BONE['l'])
    for hip, paw in (((cx - 70, 760), (cx - 130, 840)), ((cx + 70, 760), (cx + 130, 840))):   # its two legs, clawed, forward
        limb(a, hip, paw, 70, 48, WYV)
        d = unit(V(hip, paw)); n = perp(d)
        for kk in (-1, 0, 1):
            base = add(add(paw, d, 20), n, kk * 16)
            a.blob([add(base, n, -7), (*add(add(base, d, 30), n, kk * 7), 1), add(base, n, 7)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    a.blob(ell(cx, 680, 120, 210, 16), WYV['b'], WYV['d'], WYV['l'])
    a.blob(ell(cx, 700, 64, 150, 14), pal('#b0a060', '#6a5a20', '#e0d090')['b'], '#6a5a20', '#e0d090', ink=4)
    wings(a, cx, 640, p=pal('#3a5a2a', '#1a2a12', '#6a8a52'))
    a.tube([(cx, 860), (cx - 20, 960), (cx, 1040)], 80, WYV['b'], WYV['d'], WYV['l'], smoothc=True)
    dragon_head(a, (cx, 1060), (0, 1), WYV, size=0.9)
    rider(a, Orc('scar', 'check', 'horned', skin=OGREEN, plate=IRON, jaw=True), 'hand', True, 'champion', cx, 640, 1.0)
    return a


# ---------------------------------------------------------------- cave beasts
def cave_cave-beast_rider():
    from tow_redraw_og import Gob
    a = Big(650, 650)
    a.shadow(325, 340, 250, 230)
    cave beast(a, 325, 310, 210)
    rider(a, Gob(True, 1), 'spear', False, None, 325, 230, 1.1)
    return a


def mangler():
    from tow_redraw_og import Gob
    a = Big(650, 975)
    a.shadow(325, 490, 260, 400)
    a.raw('<ellipse cx="325" cy="490" rx="270" ry="410" fill="none" stroke="#c8c8c8" stroke-width="12" stroke-dasharray="30 22"/>')
    chain(a, [(220, 330), (325, 490), (430, 650)], METAL, 12)
    for (x0, y0), r in (((200, 300), 150), ((450, 680), 150)):
        cave beast(a, x0, y0, r)
    for (x0, y0) in ((200, 230), (450, 610)):
        rider(a, Gob(True, 0), 'hand', False, None, x0, y0, 0.8)
    return a


def cave_cave-beast():
    a = Art(); a.shadow(200, 220, 130, 120)
    cave beast(a, 200, 200, 120)
    return a


def cave-beast_herder():
    from tow_redraw_og import figure, Gob
    return figure(Gob(True, 2, 1.1), 'spear', False)()


# ---------------------------------------------------------------- the Titan (100 x 150 mm x 1.3 = 1300 x 1950)
def titan():
    from tow_redraw_og import Gob
    a = Big(1300, 1950)
    cx = 650
    a.shadow(cx, 980, 560, 820)
    spider(a, cx, 1080, 2.9, pal('#4a3a2a', '#20160c', '#7a6650'))
    # the howdah: a lashed wooden platform on its back with a goblin crew
    a.blob([(cx - 230, 520), (cx + 230, 520), (cx + 250, 900), (cx - 250, 900)], WOOD['b'], WOOD['d'], WOOD['l'])
    for xx in range(cx - 200, cx + 220, 60):
        a.line([(xx, 530), (xx, 890)], 5, WOOD['d'])
    for (x0, y0), kit, lk in (((cx - 120, 650), 'bow', 0), ((cx + 120, 650), 'spear', 1), ((cx - 120, 820), 'spear', 2), ((cx + 120, 820), 'bow', 0)):
        rider(a, Gob(True, lk), kit, False, None, x0, y0, 1.15)
    skull(a, cx, 560, 30, BONE2)
    return a


# ---------------------------------------------------------------- tiny goblins and the pump wagon
def tiny goblin(a, x0, y0, s=1.0):
    a.blob(ell(x0, y0 + 10 * s, 22 * s, 18 * s), SNOT['b'], SNOT['d'], SNOT['l'], ink=4)
    a.blob(ell(x0, y0 - 8 * s, 18 * s, 16 * s), SNOT['b'], SNOT['d'], SNOT['l'], ink=4)
    for k in (-1, 1):
        a.blob([(x0 + k * 12 * s, y0 - 10 * s), (x0 + k * 30 * s, y0 - 22 * s, 1), (x0 + k * 16 * s, y0 - 2 * s)], SNOT['b'], SNOT['d'], None, ink=3)
        a.dot(x0 + k * 6 * s, y0 - 4 * s, 3 * s, '#ff2a12')


def tiny goblins():
    a = Big(640, 640)
    a.shadow(320, 330, 230, 210)
    for x0, y0 in ((200, 200), (320, 170), (440, 210), (160, 330), (290, 300), (420, 330), (230, 450), (360, 440), (480, 450)):
        tiny goblin(a, x0, y0, 2.0)
    for x0, y0 in ((260, 250), (400, 380)):   # mushrooms and sticks
        a.blob(ell(x0, y0, 30, 24), MUSH['b'], MUSH['d'], MUSH['l'], ink=4)
        a.dot(x0 - 8, y0 - 6, 5, '#ffffff'); a.dot(x0 + 10, y0 + 4, 4, '#ffffff')
    a.tube([(150, 420), (120, 520)], 8, WOOD['b'], WOOD['d'])
    return a


def pump_wagon():
    a = Big(650, 975)
    cx = 325
    a.shadow(cx, 490, 230, 380)
    # a spiked roller at the front, a crude cart, the pump in the middle with tiny goblins on the handle
    a.blob([(cx - 180, 600), (cx + 180, 600), (cx + 180, 720), (cx - 180, 720)], IRON['b'], IRON['d'], IRON['l'])
    for xx in range(cx - 160, cx + 180, 40):
        for yy in (630, 690):
            a.blob([(xx - 8, yy), (xx, yy + 30, 1), (xx + 8, yy)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
    a.blob([(cx - 160, 220), (cx + 160, 220), (cx + 170, 600), (cx - 170, 600)], WOOD['b'], WOOD['d'], WOOD['l'])
    for xx in range(cx - 130, cx + 150, 46):
        a.line([(xx, 230), (xx, 590)], 4, WOOD['d'])
    a.tube([(cx - 120, 400), (cx + 120, 400)], 16, IRON['b'], IRON['d'], IRON['l'])
    a.blob(ell(cx, 400, 40, 40), BRASS['b'], BRASS['d'], BRASS['l'])
    for x0, y0 in ((cx - 100, 350), (cx - 40, 460), (cx + 60, 340), (cx + 110, 470), (cx, 290)):
        tiny goblin(a, x0, y0, 1.8)
    for s in (-1, 1):   # wheels
        a.blob([(cx + s * 170, 260), (cx + s * 200, 260), (cx + s * 200, 560), (cx + s * 170, 560)], WOOD['d'], '#2a1a0a', WOOD['b'])
    return a


# ---------------------------------------------------------------- war machines
def rock_lobber():
    """60 x 100 mm x 1.3 = 780 x 1300: a big crude catapult, the arm drawn back, a rock in the cup at the back."""
    a = Big(780, 1300)
    cx = 390
    a.shadow(cx, 650, 300, 520)
    # a plank bed inside the frame (an enclosed bare canvas would stay as a grey slab after the cut-out)
    a.blob([(cx - 210, 280), (cx + 210, 280), (cx + 210, 1040), (cx - 210, 1040)], LEATH['b'], LEATH['d'], None, sharp=True)
    for yy in range(320, 1040, 60):
        a.line([(cx - 200, yy), (cx + 200, yy)], 4, LEATH['d'])
    for s in (-1, 1):
        a.blob([(cx + s * 200, 260), (cx + s * 250, 260), (cx + s * 250, 1060), (cx + s * 200, 1060)], WOOD['b'], WOOD['d'], WOOD['l'])
        for yy in (330, 980):
            a.blob(ell(cx + s * 270, yy, 30, 70), WOOD['d'], '#2a1a0a', WOOD['b'])
    for yy in (300, 680, 1020):
        a.tube([(cx - 220, yy), (cx + 220, yy)], 30, WOOD['b'], WOOD['d'], WOOD['l'])
    a.tube([(cx - 200, 680), (cx, 560), (cx + 200, 680)], 18, LEATH['d'], '#2a1a0a', smoothc=True)
    # the arm runs back (up) to the cup
    a.tube([(cx, 900), (cx, 300)], 46, WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob(ell(cx, 250, 90, 80), WOOD['d'], '#2a1a0a', WOOD['b'])
    a.blob(ell(cx, 246, 66, 60), STONE['b'], STONE['d'], STONE['l'])
    chain(a, [(cx - 60, 900), (cx, 860), (cx + 60, 900)], METAL, 8)
    skull(a, cx, 1000, 34, BONE2)
    return a


def bolt_throwa():
    """50 x 50 mm x 1.3 = 650 x 650: a giant crossbow on a log frame, a big bolt loaded, pointing forward."""
    a = Big(650, 650)
    cx = 325
    a.shadow(cx, 330, 250, 240)
    a.tube([(cx, 120), (cx, 560)], 50, WOOD['b'], WOOD['d'], WOOD['l'])
    a.tube([(cx - 200, 260), (cx - 150, 410), (cx, 450), (cx + 150, 410), (cx + 200, 260)], 26, WOOD['b'], WOOD['d'], WOOD['l'], smoothc=True)
    a.line([(cx - 200, 260), (cx, 200), (cx + 200, 260)], 4, '#e8e2d0')
    a.tube([(cx, 200), (cx, 600)], 14, WOOD['l'], WOOD['d'])
    a.blob([(cx - 20, 590), (cx, 640, 1), (cx + 20, 590)], METAL['b'], METAL['d'], METAL['l'], sharp=True)
    for s in (-1, 1):
        a.blob([(cx + s * 4, 210), (cx + s * 30, 180, 1), (cx + s * 8, 236)], RED['b'], RED['d'], None, ink=3)
        a.tube([(cx + s * 60, 140), (cx + s * 120, 100)], 24, WOOD['b'], WOOD['d'])
    return a


def doom_diver():
    """50 x 75 mm x 1.3 = 650 x 975: a great elastic catapult, a winged goblin strapped in to be flung forward."""
    from tow_redraw_og import Gob, figure
    a = Big(650, 975)
    cx = 325
    a.shadow(cx, 500, 250, 380)
    a.blob([(cx - 205, 230), (cx + 205, 230), (cx + 215, 770), (cx - 215, 770)], LEATH['b'], LEATH['d'], None, sharp=True)
    for yy in range(270, 770, 60):
        a.line([(cx - 200, yy), (cx + 200, yy)], 4, LEATH['d'])
    for s in (-1, 1):
        a.tube([(cx + s * 200, 200), (cx + s * 220, 780)], 40, WOOD['b'], WOOD['d'], WOOD['l'])
    for yy in (240, 760):
        a.tube([(cx - 220, yy), (cx + 220, yy)], 30, WOOD['b'], WOOD['d'], WOOD['l'])
    a.line([(cx - 210, 740), (cx, 420), (cx + 210, 740)], 10, LEATH['d'])
    # the diver, wings spread, pulled back on the sling, head forward
    for s in (-1, 1):
        a.blob([(cx + s * 20, 380), (cx + s * 150, 300), (cx + s * 190, 360, 1), (cx + s * 130, 380), (cx + s * 150, 430, 1), (cx + s * 30, 430)],
               pal('#c8b080', '#7a6440', '#f0e0b8')['b'], '#7a6440', '#f0e0b8')
    g = figure(Gob(True, 0, 1.2), 'hand', False, None)()
    embed(a, g, cx, 410, 200, 220, 0.9, drop_shadow=True)
    return a


# ---------------------------------------------------------------- the list: key -> (fn, base_mm, overhang, kind or None)
BIG = {}
for role in (None, 'champion', 'standard', 'musician'):
    suf = f'-{role}' if role else ''
    BIG['tow-og-wolf-rider' + suf] = (wolf_rider('hand', True, role), (25, 50), 1.6, None)
    BIG['tow-og-boar-boy' + suf] = (boar_boy('hand', role == 'champion', role), (30, 60), 1.6, None)
BIG['tow-og-wolf-rider-spear-shield'] = (wolf_rider('spear', True), (25, 50), 1.6, None)
BIG['tow-og-wolf-rider-shortbows'] = (wolf_rider('bow', False), (25, 50), 1.6, None)
for kit, sh in (('hand', 1), ('spear', 0), ('spear', 1)):
    k = 'tow-og-boar-boy' + ('-shield' if kit == 'hand' else '-spear' + ('-shield' if sh else ''))
    BIG[k] = (boar_boy(kit, bool(sh)), (30, 60), 1.6, None)
for kit, sh in (('hand', 0), ('hand', 1), ('spear', 0), ('spear', 1)):
    k = 'tow-og-boar-boy-savage' + ('' if (kit, sh) == ('hand', 0) else '-shield' if kit == 'hand' else '-spear' + ('-shield' if sh else ''))
    BIG[k] = (boar_boy(kit, bool(sh), savage=True), (30, 60), 1.6, None)
BIG['tow-og-spider-rider'] = (spider_rider('hand', True), (25, 50), 1.6, 'model')
BIG['tow-og-spider-rider-spear-shield'] = (spider_rider('spear', True), (25, 50), 1.6, None)
BIG['tow-og-spider-rider-ranged-shield'] = (spider_rider('bow', True), (25, 50), 1.6, None)
BIG['tow-og-wolf-chariot'] = (chariot('wolf', 'gob'), (50, 100), 1.3, None)
BIG['tow-og-boar-chariot'] = (chariot('boar', 'orc'), (50, 100), 1.3, None)
BIG['tow-og-black-orc-chariot'] = (chariot('boar', 'black'), (50, 100), 1.3, 'model')
for kind in ('common', 'stone', 'river'):
    base = 'tow-og-troll' + ('' if kind == 'common' else f'-{kind}')
    for kit in ('hand', 'paired', 'great'):
        BIG[base + ('' if kit == 'hand' else f'-{kit}')] = (troll(kind, kit), (40, 40), 1.6, 'model' if kind != 'common' and kit == 'hand' else None)
BIG['tow-og-troll-hag'] = (lambda: troll_hag(), (60, 100), 1.3, 'model')
BIG['tow-og-giant'] = (lambda: giant(), (50, 75), 1.3, None)
BIG['tow-og-wyvern-rider'] = (lambda: wyvern_rider(), (50, 100), 1.3, None)
BIG['tow-og-cave-cave-beast-rider'] = (lambda: cave_cave-beast_rider(), (50, 50), 1.3, None)
BIG['tow-og-mangler-cave-beasts'] = (lambda: mangler(), (50, 75), 1.3, None)
BIG['tow-og-cave-cave-beast'] = (lambda: cave_cave-beast(), (25, 25), 1.6, 'model')
BIG['tow-og-cave-beast-herder'] = (lambda: cave-beast_herder(), (25, 25), 1.6, 'model')
BIG['tow-og-titan'] = (lambda: titan(), (100, 150), 1.3, 'model')
BIG['tow-og-tiny-goblins'] = (lambda: tiny goblins(), (40, 40), 1.6, 'model')
BIG['tow-og-pump-wagon'] = (lambda: pump_wagon(), (50, 75), 1.3, 'model')
BIG['tow-og-rock-lobber'] = (lambda: rock_lobber(), (60, 100), 1.3, None)
BIG['tow-og-bolt-throwa'] = (lambda: bolt_throwa(), (50, 50), 1.3, None)
BIG['tow-og-doom-diver'] = (lambda: doom_diver(), (50, 75), 1.3, 'machine')
# the army list's bases where the old pictures had other ones (tow_redraw.py BASES)
BASES = {'tow-og-rock-lobber': (60, 100), 'tow-og-bolt-throwa': (50, 50)}
# the mix: wolf riders' hoods, boar riders' heads
BIGV = {k: [wolf_rider(*a_, look=i) for i in (1, 2)] for k, a_ in (('tow-og-wolf-rider', ('hand', True, None)), ('tow-og-wolf-rider-spear-shield', ('spear', True, None)))}
BIGV.update({k: [boar_boy(*a_, look=i) for i in (1, 2, 3)] for k, a_ in (('tow-og-boar-boy', ('hand', False, None)), ('tow-og-boar-boy-shield', ('hand', True, None)),
                                                                        ('tow-og-boar-boy-spear', ('spear', False, None)), ('tow-og-boar-boy-spear-shield', ('spear', True, None)))})
