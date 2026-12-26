# EARLIER EDITION WAR MACHINES as TOKENS — shared parts: the cannons, mortars, bolt throwers, organ guns,
# flame cannons, stone throwers and rotor craft across the armies (they used to be flat bars on two slivers).
# Every machine here is seen from straight above, FRONT DOWN (high y) like every other drawing; the token is turned 180°
# afterwards so it faces up. Crews stand on their own 25 mm bases, so no crew is drawn on a machine.
# Canvas for a 50 x 75 mm machine at overhang 1.3: 650 x 975, base x 75-575, y 112-862.
# Each army passes its own palettes: metal (barrel), wood (carriage), tyre/fittings, and an optional decoration.
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from tow_token_svg import pal, ell, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, BONE, IRON
from tow_humans import STEEL
from tow_woc_big import Big

BORE = '#0b0b0b'
ROPE = pal('#c8b080', '#7a6440', '#ece0b8')
STONE = pal('#8a8a86', '#4e4e4a', '#c0c0b8')
FIRE = pal('#ff7a1a', '#c0300a', '#ffe08a')


# ---------------------------------------------------------------- parts
def spoked_wheel(a, x, y, r, w=34, wood=WOOD, tyre=IRON, hub=BRASS, spikes=None):
    """A cart wheel from straight above: an iron-shod band of felloes, the hub and its cap standing out.
    spikes: a palette for spikes on the tyre (Chaos Dwarf machines)."""
    a.blob([(x - w / 2, y - r), (x + w / 2, y - r), (x + w / 2 + 4, y), (x + w / 2, y + r), (x - w / 2, y + r), (x - w / 2 - 4, y)],
           wood['b'], wood['d'], wood['l'])
    for yy in (y - r + 8, y + r - 8):
        a.line([(x - w / 2, yy), (x + w / 2, yy)], 8, tyre['b'])
    for k in (-0.5, 0, 0.5):
        a.line([(x - w / 2 + 3, y + k * r), (x + w / 2 - 3, y + k * r)], 4, wood['d'])
    if spikes:
        for k in (-0.8, -0.4, 0.4, 0.8):
            s = 1 if x > 325 else -1
            a.blob([(x + s * w / 2, y + k * r - 9), (x + s * (w / 2 + 26), y + k * r, 1), (x + s * w / 2, y + k * r + 9)],
                   spikes['b'], spikes['d'], None, sharp=True, ink=3)
    a.blob(ell(x, y, w * 0.55, w * 0.55, 12), tyre['b'], tyre['d'], tyre['l'], ink=4)
    a.dot(x, y, w * 0.2, hub['b'], ink=2)


def wheels(a, cx, y, half, r, w=36, wood=WOOD, tyre=IRON, hub=BRASS, spikes=None, axle=IRON):
    a.tube([(cx - half, y), (cx + half, y)], 24, axle['b'], axle['d'], axle['l'])
    for s in (-1, 1):
        spoked_wheel(a, cx + s * half, y, r, w, wood, tyre, hub, spikes)


def trail(a, cx, y_front, y_back, wood=WOOD, metal=IRON, w=46, handspike=True):
    """The trail beam running back from the axle to an iron-shod spade, a handspike through it."""
    a.blob([(cx - w, y_front), (cx + w, y_front), (cx + w * 0.75, y_back), (cx - w * 0.75, y_back)], wood['b'], wood['d'], wood['l'], sharp=True)
    a.blob([(cx - w * 1.1, y_back + 12), (cx + w * 1.1, y_back + 12), (cx + w * 0.9, y_back - 30), (cx - w * 0.9, y_back - 30)],
           metal['b'], metal['d'], metal['l'], sharp=True)
    for t in (0.3, 0.65):
        y = y_back + (y_front - y_back) * t
        a.line([(cx - w * 0.85, y), (cx + w * 0.85, y)], 8, metal['b'])
    if handspike:
        a.tube([(cx - 120, y_back + 70), (cx + 120, y_back + 70)], 14, WOOD['b'], WOOD['d'], WOOD['l'])


def cheeks(a, cx, y0, y1, gap, wood=WOOD, metal=IRON, w=40):
    """The two side cheeks of a gun carriage that hold the trunnions."""
    for s in (-1, 1):
        x0, x1 = cx + s * gap, cx + s * (gap + w)
        a.blob([(x0, y0), (x1, y0), (x1, y1), (x0, y1 + 16)], wood['b'], wood['d'], wood['l'], sharp=True)
        for y in (y0 + 28, y1 - 28):
            a.dot((x0 + x1) / 2, y, 7, metal['d'], ink=2)


def barrel(a, cx, y0, y1, r0, r1, metal, bands=(), band=None, knob=True, swell=1.25, bore=0.62):
    """A tapering gun barrel from the breech (y0, half-width r0) to the muzzle (y1, r1): a cascabel knob, reinforce
    bands at the given fractions, a swelled muzzle with its bore."""
    band = band or metal
    if knob:
        a.blob(ell(cx, y0 - 22, r0 * 0.42, r0 * 0.42, 12), metal['b'], metal['d'], metal['l'], ink=4)
    a.blob([(cx - r0, y0), (cx + r0, y0), (cx + r1, y1), (cx - r1, y1)], metal['b'], metal['d'], metal['l'])
    for t in bands:
        y = y0 + (y1 - y0) * t
        r = r0 + (r1 - r0) * t + 6
        a.line([(cx - r, y), (cx + r, y)], 14, band['d'])
        a.line([(cx - r + 6, y - 6), (cx + r - 6, y - 6)], 4, band['l'])
    a.blob(ell(cx, y1 + 8, r1 * swell, r1 * 0.55, 14), metal['b'], metal['d'], metal['l'])
    a.blob(ell(cx, y1 + 14, r1 * bore, r1 * 0.34, 14), BORE, '#000', None, ink=5)
    a.dot(cx, y0 + 22, 7, INK)   # the touch-hole


def shot_pile(a, x, y, n=(3, 2, 1), r=17, p=IRON):
    for row, cnt in enumerate(n):
        for i in range(cnt):
            a.blob(ell(x + (i - (cnt - 1) / 2) * r * 2.05, y - row * r * 1.5, r, r, 10), p['b'], p['d'], p['l'], ink=3)


def keg(a, x, y, r=40, wood=WOOD, hoop=IRON):
    a.blob(ell(x, y, r, r, 14), wood['b'], wood['d'], wood['l'])
    a.blob(ell(x, y, r * 0.8, r * 0.8, 14), hoop['d'], '#2a2420', None, ink=2)
    a.blob(ell(x, y, r * 0.66, r * 0.66, 14), wood['b'], wood['d'], wood['l'], ink=2)
    a.dot(x + r * 0.2, y - r * 0.15, r * 0.12, INK)


def rammer(a, x0, y0, x1, y1, wood=WOOD):
    a.tube([(x0, y0), (x1, y1)], 12, wood['b'], wood['d'], wood['l'])
    a.blob(ell(x1, y1, 16, 16, 10), LEATH['b'], LEATH['d'], LEATH['l'], ink=3)


def rivets(a, pts, r=6, p=BRASS):
    for x, y in pts:
        a.dot(x, y, r, p['l'], ink=2)


# ---------------------------------------------------------------- machines (50 x 75 mm unless said)
def cannon(metal=BRASS, wood=WOOD, tyre=IRON, band=None, muzzle=None, extras=True, spikes=None, length=1.0):
    """A field gun: trail, axle, big wheels, cheeks, a long tapering barrel. muzzle(a, cx, y) draws a decorated muzzle
    over the plain one (a lion, a daemon, a dwarf face)."""
    def draw():
        a = Big(650, 975)
        cx = 325
        a.shadow(cx, 500, 240, 400)
        trail(a, cx, 520, 140, wood, tyre)
        wheels(a, cx, 560, 200, 150, 40, wood, tyre, BRASS if tyre is IRON else tyre, spikes)
        cheeks(a, cx, 440, 700, 60, wood, tyre)
        y1 = 430 + 430 * length
        barrel(a, cx, 430, y1, 66, 48, metal, (0.05, 0.3, 0.6), band)
        for s in (-1, 1):
            a.blob(ell(cx + s * 76, 560, 18, 22, 10), metal['b'], metal['d'], metal['l'], ink=3)
        if muzzle:
            muzzle(a, cx, y1)
        if extras:
            shot_pile(a, cx + 200, 330)
            keg(a, cx - 170, 290, 44, wood, tyre)
            rammer(a, cx + 120, 420, cx + 120, 170, wood)
        return a
    return draw


def bombard(metal=IRON, wood=WOOD, hoop=None):
    """A great bombard: a fat short barrel built of iron staves bound by hoops, lashed to a timber sledge bed with
    wedges under it; a pile of stone shot. No wheels: it is dragged into place."""
    def draw():
        a = Big(650, 975)
        cx = 325
        hp = hoop or IRON
        a.shadow(cx, 500, 250, 400)
        for s in (-1, 1):   # the sledge runners
            a.blob([(cx + s * 150, 160), (cx + s * 200, 160), (cx + s * 200, 860), (cx + s * 150, 880)], wood['b'], wood['d'], wood['l'], sharp=True)
        for y in (220, 480, 760):
            a.blob([(cx - 200, y - 26), (cx + 200, y - 26), (cx + 200, y + 26), (cx - 200, y + 26)], wood['b'], wood['d'], wood['l'], sharp=True)
            for s in (-1, 1):
                a.dot(cx + s * 175, y, 8, IRON['d'], ink=2)
        for s in (-1, 1):   # wedges under the breech
            a.blob([(cx + s * 60, 300), (cx + s * 140, 300), (cx + s * 140, 360), (cx + s * 60, 340)], WOOD['l'], WOOD['b'], None, sharp=True, ink=4)
        # the barrel: a chamber behind, the long fat bore in front, hooped all along
        a.blob([(cx - 80, 260), (cx + 80, 260), (cx + 86, 400), (cx - 86, 400)], metal['b'], metal['d'], metal['l'])
        a.blob([(cx - 126, 400), (cx + 126, 400), (cx + 132, 830), (cx - 132, 830)], metal['b'], metal['d'], metal['l'])
        for x in range(-100, 101, 40):   # the stave seams
            a.line([(cx + x, 410), (cx + x * 1.04, 820)], 3, metal['d'])
        for y in (280, 380, 430, 520, 610, 700, 790, 830):
            r = 92 if y < 400 else 138
            a.line([(cx - r, y), (cx + r, y)], 16, hp['d'])
            a.line([(cx - r + 6, y - 6), (cx + r - 6, y - 6)], 4, hp['l'])
        for s in (-1, 1):   # rope lashings to the bed
            a.line([(cx + s * 132, 480), (cx + s * 200, 470)], 10, ROPE['d'])
            a.line([(cx + s * 132, 760), (cx + s * 200, 750)], 10, ROPE['d'])
        a.blob(ell(cx, 846, 140, 52, 18), metal['b'], metal['d'], metal['l'])
        a.blob(ell(cx, 852, 104, 36, 18), BORE, '#000', None, ink=6)
        a.blob(ell(cx - 20, 856, 40, 18, 12), STONE['d'], '#222', None, ink=2)   # a stone ball in the mouth
        a.dot(cx, 290, 8, INK)
        shot_pile(a, cx + 250, 220, (2, 1), 26, STONE)
        keg(a, cx - 250, 220, 40)
        return a
    return draw


def mortar(metal=BRASS, wood=WOOD, tyre=IRON, band=None, deco=None, spikes=None, size=1.0):
    """A squat mortar cocked up on a low timber bed with small wheels; from above a short fat cone with its mouth
    open to the sky. deco(a, cx) draws on top (bull heads, skulls)."""
    def draw():
        a = Big(650, 975)
        cx = 325
        k = size
        a.shadow(cx, 520, 240, 380)
        trail(a, cx, 340, 170, wood, tyre, 40, handspike=False)
        for y in (360, 700):
            a.blob([(cx - 170, y - 22), (cx + 170, y - 22), (cx + 170, y + 22), (cx - 170, y + 22)], wood['b'], wood['d'], wood['l'], sharp=True)
        for s in (-1, 1):
            a.blob([(cx + s * 110, 320), (cx + s * 160, 320), (cx + s * 160, 740), (cx + s * 110, 740)], wood['b'], wood['d'], wood['l'], sharp=True)
            for y in (360, 530, 700):
                a.dot(cx + s * 135, y, 8, tyre['d'], ink=2)
            spoked_wheel(a, cx + s * 200, 520, 96, 34, wood, tyre, BRASS, spikes)
        a.blob([(cx - 50, 380), (cx + 50, 380), (cx + 40, 450), (cx - 40, 450)], WOOD['l'], WOOD['b'], None, sharp=True, ink=4)   # the quoin
        b = band or metal
        a.blob(ell(cx, 500, 92 * k, 92 * k, 16), metal['b'], metal['d'], metal['l'])
        for s in (-1, 1):
            a.blob(ell(cx + s * 100 * k, 520, 20, 26, 10), metal['b'], metal['d'], metal['l'], ink=3)
        a.blob([(cx - 92 * k, 500), (cx + 92 * k, 500), (cx + 124 * k, 640), (cx - 124 * k, 640)], metal['b'], metal['d'], metal['l'])
        a.line([(cx - 104 * k, 560), (cx + 104 * k, 560)], 14, b['d'])
        a.line([(cx - 98 * k, 554), (cx + 98 * k, 554)], 4, b['l'])
        a.blob(ell(cx, 650, 136 * k, 88 * k, 18), metal['b'], metal['d'], metal['l'])
        a.blob(ell(cx, 656, 106 * k, 64 * k, 18), '#1a1612', '#000', None, ink=6)
        a.blob(ell(cx - 20, 668, 34 * k, 22 * k, 10), IRON['d'], '#000', None, ink=2)   # a shell in the bore
        a.dot(cx, 430, 8, INK)
        if deco:
            deco(a, cx)
        shot_pile(a, cx + 120, 230, (2, 1), 22)
        keg(a, cx - 120, 230, 40, wood, tyre)
        return a
    return draw


def bolt_thrower(wood=WOOD, metal=STEEL, string='#e8e2d0', deco=None, spikes=False):
    """A great crossbow: the stock running forward on a trail, two bow arms bent back with metal tips, the string
    drawn back to the windlass, a bolt laid in the groove with its fletching, spare bolts in a rack."""
    def draw():
        a = Big(650, 975)
        cx = 325
        a.shadow(cx, 520, 240, 400)
        # the legs: a trail behind and two splayed front feet
        a.tube([(cx, 520), (cx, 150)], 40, wood['b'], wood['d'], wood['l'])
        a.blob([(cx - 50, 160), (cx + 50, 160), (cx + 40, 120), (cx - 40, 120)], metal['b'], metal['d'], metal['l'], sharp=True)
        for s in (-1, 1):
            a.tube([(cx, 560), (cx + s * 190, 700)], 30, wood['b'], wood['d'], wood['l'])
            a.blob(ell(cx + s * 190, 700, 24, 18), metal['b'], metal['d'], metal['l'], ink=3)
        # the stock and its groove
        a.blob([(cx - 34, 330), (cx + 34, 330), (cx + 30, 820), (cx - 30, 820)], wood['b'], wood['d'], wood['l'], sharp=True)
        a.line([(cx, 340), (cx, 810)], 8, wood['d'])
        # the windlass at the back with its handles
        a.tube([(cx - 110, 360), (cx + 110, 360)], 30, wood['b'], wood['d'], wood['l'])
        for s in (-1, 1):
            a.tube([(cx + s * 120, 330), (cx + s * 120, 390)], 12, metal['b'], metal['d'], metal['l'])
            a.dot(cx + s * 120, 360, 10, metal['d'], ink=2)
        # the bow arms: thick at the stock, bent back toward the windlass, metal-capped tips
        for s in (-1, 1):
            pts = [(cx + s * 30, 760), (cx + s * 130, 740), (cx + s * 220, 690), (cx + s * 268, 630)]
            a.tube(pts, 30, wood['b'] if not spikes else metal['b'], wood['d'] if not spikes else metal['d'], wood['l'] if not spikes else metal['l'], smoothc=True)
            a.blob(ell(cx + s * 270, 626, 18, 18, 10), metal['b'], metal['d'], metal['l'], ink=3)
            if spikes:
                for t in ((cx + s * 130, 740), (cx + s * 220, 690)):
                    a.blob([(t[0] - 10, t[1]), (t[0] + s * 4, t[1] + 44, 1), (t[0] + 10, t[1])], metal['l'], metal['d'], None, sharp=True, ink=3)
        a.blob([(cx - 50, 740), (cx + 50, 740), (cx + 50, 790), (cx - 50, 790)], metal['b'], metal['d'], metal['l'], sharp=True)   # the bow's iron housing
        # the string drawn back to the trigger nut
        a.line([(cx - 270, 626), (cx, 420), (cx + 270, 626)], 5, string)
        a.blob(ell(cx, 418, 16, 14, 10), metal['b'], metal['d'], None, ink=3)
        # the bolt: shaft, fletching at the back, a long head out past the front
        a.tube([(cx, 440), (cx, 880)], 14, WOOD['l'], WOOD['d'], WOOD['l'])
        for s in (-1, 1):
            a.blob([(cx, 450), (cx + s * 26, 440, 1), (cx + s * 24, 500), (cx, 510)], RED['b'], RED['d'], None, sharp=True, ink=3)
        a.blob([(cx - 20, 860), (cx, 930, 1), (cx + 20, 860)], metal['b'], metal['d'], metal['l'], sharp=True)
        # spare bolts in a rack on the trail
        for i, s in enumerate((-1, 1)):
            x = cx + s * 120
            a.tube([(x, 180), (x, 300)], 9, WOOD['l'], WOOD['d'])
            a.blob([(x - 9, 300), (x, 330, 1), (x + 9, 300)], metal['b'], metal['d'], None, sharp=True, ink=3)
        if deco:
            deco(a, cx)
        return a
    return draw


def organ_gun(n=9, metal=STEEL, wood=WOOD, band=GOLD, tyre=IRON):
    """Rows of barrels on a frame between two wheels: the barrels forward, a brass band across them, the crank
    that turns the firing drum, an ammunition chest on the trail."""
    def draw():
        a = Big(650, 975)
        cx = 325
        a.shadow(cx, 500, 240, 400)
        trail(a, cx, 480, 150, wood, tyre)
        wheels(a, cx, 560, 210, 140, 38, wood, tyre)
        a.blob([(cx - 170, 430), (cx + 170, 430), (cx + 170, 520), (cx - 170, 520)], wood['b'], wood['d'], wood['l'], sharp=True)
        for s in (-1, 1):
            a.dot(cx + s * 150, 475, 8, tyre['d'], ink=2)
        step = 300 / (n - 1)
        for row, (y0, y1, off) in enumerate(((470, 820, 0), (500, 870, step / 2))):
            cnt = n if row == 0 else n - 1
            for i in range(cnt):
                x = cx - 150 + off + i * step
                a.tube([(x, y0), (x, y1)], step * 0.8, metal['b'], metal['d'], metal['l'])
                a.blob(ell(x, y1 + 2, step * 0.3, step * 0.2, 10), BORE, '#000', None, ink=3)
        for y in (600, 760):
            a.line([(cx - 172, y), (cx + 172, y)], 16, band['d'])
            a.line([(cx - 166, y - 6), (cx + 166, y - 6)], 4, band['l'])
        a.tube([(cx + 172, 470), (cx + 240, 470), (cx + 240, 420)], 12, tyre['b'], tyre['d'], tyre['l'])   # the crank
        a.blob(ell(cx + 240, 414, 12, 12, 10), WOOD['b'], WOOD['d'], None, ink=3)
        a.blob([(cx - 110, 200), (cx - 10, 200), (cx - 10, 290), (cx - 110, 290)], wood['b'], wood['d'], wood['l'], sharp=True)   # ammunition chest
        a.line([(cx - 110, 245), (cx - 10, 245)], 6, tyre['b'])
        return a
    return draw


def flame_cannon(metal=BRASS, wood=WOOD, tyre=IRON, tank=None, nozzle=None):
    """A great riveted boiler at the back feeding a pipe to the nozzle barrel; a firebox glowing under the boiler, a
    pressure gauge, the flame licking from the mouth. nozzle(a, cx, y) decorates the mouth."""
    def draw():
        a = Big(650, 975)
        cx = 325
        t = tank or metal
        a.shadow(cx, 500, 240, 400)
        trail(a, cx, 400, 140, wood, tyre)
        wheels(a, cx, 520, 200, 140, 38, wood, tyre)
        a.blob(ell(cx, 400, 150, 150, 20), t['b'], t['d'], t['l'])   # the boiler
        for i in range(12):
            th = 2 * math.pi * i / 12
            a.dot(cx + math.cos(th) * 128, 400 + math.sin(th) * 128, 6, t['l'], ink=2)
        a.blob(ell(cx, 400, 90, 90, 16), t['d'], '#3a2410', None, ink=3)
        a.blob(ell(cx, 400, 72, 72, 16), t['b'], t['d'], t['l'])
        a.blob(ell(cx - 120, 280, 34, 34, 12), STEEL['l'], STEEL['d'], None, ink=3)   # the gauge
        a.line([(cx - 120, 280), (cx - 100, 262)], 5, RED['d'])
        a.tube([(cx + 100, 300), (cx + 150, 230)], 20, metal['b'], metal['d'], metal['l'])   # the safety valve
        a.blob(ell(cx + 150, 226, 16, 16, 10), metal['l'], metal['d'], None, ink=3)
        barrel(a, cx, 540, 830, 54, 42, metal, (0.15, 0.55), knob=False, bore=0.7)
        a.blob(ell(cx, 852, 34, 20, 12), FIRE['b'], FIRE['d'], FIRE['l'], ink=0)   # the flame in the mouth
        a.blob(ell(cx, 856, 18, 10, 10), FIRE['l'], FIRE['b'], None, ink=0)
        if nozzle:
            nozzle(a, cx, 830)
        return a
    return draw


def stone_thrower(wood=WOOD, metal=IRON, stone=STONE, runes=True):
    """A torsion catapult from above: a rectangular frame on four wheels, the twisted rope skein across the middle,
    the throwing arm laid back along the centre with its cup holding the stone, a winch at the back."""
    def draw():
        a = Big(650, 975)
        cx = 325
        a.shadow(cx, 500, 250, 410)
        for y in (300, 760):
            for s in (-1, 1):
                spoked_wheel(a, cx + s * 210, y, 80, 32, wood, metal)
        for s in (-1, 1):
            a.blob([(cx + s * 150, 180), (cx + s * 190, 180), (cx + s * 190, 880), (cx + s * 150, 880)], wood['b'], wood['d'], wood['l'], sharp=True)
        for y in (200, 860):
            a.blob([(cx - 190, y - 24), (cx + 190, y - 24), (cx + 190, y + 24), (cx - 190, y + 24)], wood['b'], wood['d'], wood['l'], sharp=True)
        # the uprights and the crossbar the arm strikes, near the front
        a.blob([(cx - 190, 650), (cx + 190, 650), (cx + 190, 700), (cx - 190, 700)], wood['b'], wood['d'], wood['l'], sharp=True)
        a.blob([(cx - 150, 640), (cx + 150, 640), (cx + 150, 660), (cx - 150, 660)], LEATH['b'], LEATH['d'], None, sharp=True, ink=3)   # the padded buffer
        # the skein: twisted rope wound round the axle in the middle
        a.blob([(cx - 150, 500), (cx + 150, 500), (cx + 150, 580), (cx - 150, 580)], ROPE['b'], ROPE['d'], ROPE['l'], sharp=True)
        for x in range(-140, 150, 18):
            a.line([(cx + x, 502), (cx + x + 12, 578)], 4, ROPE['d'])
        # the arm laid back, the cup and the stone at its end
        a.tube([(cx, 560), (cx, 280)], 34, wood['b'], wood['d'], wood['l'])
        for y in (380, 460):
            a.line([(cx - 20, y), (cx + 20, y)], 8, metal['b'])
        a.blob(ell(cx, 260, 70, 60, 14), LEATH['b'], LEATH['d'], LEATH['l'])
        a.blob(ell(cx, 260, 56, 48, 14), stone['b'], stone['d'], stone['l'])
        if runes:
            for t in range(-2, 3):
                a.line([(cx + t * 14, 242), (cx + t * 14, 274)], 4, stone['d'])
            a.line([(cx - 30, 258), (cx + 30, 258)], 4, stone['d'])
        # the winch at the back
        a.tube([(cx - 150, 200), (cx + 150, 200)], 24, wood['b'], wood['d'], wood['l'])
        for s in (-1, 1):
            a.tube([(cx + s * 196, 160), (cx + s * 196, 240)], 12, metal['b'], metal['d'], metal['l'])
        a.line([(cx, 200), (cx, 280)], 5, ROPE['d'])
        shot_pile(a, cx, 940, (3, 2), 22, stone)
        return a
    return draw


def hewer(metal=STEEL, wood=WOOD, tyre=IRON, band=GOLD):
    """The Goblin-Hewer: a wheeled frame carrying a hopper full of axes over a spinning drum; the drum lies across
    the front and flings the axes forward, its blades showing; a crank handle at the side."""
    def draw():
        a = Big(650, 975)
        cx = 325
        a.shadow(cx, 520, 240, 400)
        trail(a, cx, 440, 150, wood, tyre)
        wheels(a, cx, 540, 210, 140, 38, wood, tyre)
        a.blob([(cx - 170, 360), (cx + 170, 360), (cx + 170, 720), (cx - 170, 720)], wood['b'], wood['d'], wood['l'], sharp=True)
        # the hopper: a box of stacked axe heads, open at the top
        a.blob([(cx - 140, 380), (cx + 140, 380), (cx + 120, 600), (cx - 120, 600)], wood['d'], '#2a1a0a', None, sharp=True, ink=5)
        for row in range(4):
            for i in range(5):
                x, y = cx - 96 + i * 48 + (row % 2) * 12, 410 + row * 46
                a.blob([(x - 18, y), (x + 18, y), (x + 22, y + 26, 1), (x - 22, y + 26, 1)], metal['b'], metal['d'], metal['l'], ink=3)
                a.line([(x, y), (x, y - 14)], 6, WOOD['b'])
        for y in (380, 600):
            a.line([(cx - 142, y), (cx + 142, y)], 12, band['d'])
        # the drum across the front, its blades fanning out forward
        a.tube([(cx - 170, 720), (cx + 170, 720)], 80, metal['b'], metal['d'], metal['l'])
        for i in range(7):
            x = cx - 150 + i * 50
            a.blob([(x - 14, 750), (x - 22, 820), (x, 842, 1), (x + 22, 820), (x + 14, 750)], metal['l'], metal['d'], None, ink=3)
        for s in (-1, 1):
            a.blob(ell(cx + s * 176, 720, 22, 44, 10), band['b'], band['d'], band['l'], ink=4)
        a.tube([(cx + 190, 720), (cx + 260, 720), (cx + 260, 660)], 12, tyre['b'], tyre['d'], tyre['l'])   # the crank
        a.blob(ell(cx + 260, 654, 12, 12, 10), WOOD['b'], WOOD['d'], None, ink=3)
        return a
    return draw


def rocket(metal=IRON, body=BRASS, fin=RED, wood=WOOD, nose=None):
    """One great rocket on an iron launching rail between wheels, raised on a trestle; fins at the back, a nose cone
    forward; nose(a, cx, y) decorates it (a daemon face)."""
    def draw():
        a = Big(650, 975)
        cx = 325
        a.shadow(cx, 520, 240, 400)
        trail(a, cx, 480, 150, wood, metal)
        wheels(a, cx, 520, 190, 130, 36, wood, metal)
        for s in (-1, 1):   # the twin rails
            a.tube([(cx + s * 48, 280), (cx + s * 48, 820)], 16, metal['b'], metal['d'], metal['l'])
        for y in (320, 560, 790):
            a.line([(cx - 60, y), (cx + 60, y)], 12, metal['d'])
        a.tube([(cx, 300), (cx, 800)], 66, body['b'], body['d'], body['l'])
        for y in (420, 560, 700):
            a.line([(cx - 34, y), (cx + 34, y)], 8, body['d'])
        for s in (-1, 1):
            a.blob([(cx + s * 20, 300), (cx + s * 86, 250, 1), (cx + s * 74, 340), (cx + s * 30, 380)], fin['b'], fin['d'], fin['l'], sharp=True, ink=3)
        a.blob([(cx - 34, 800), (cx + 34, 800), (cx, 900, 1)], fin['b'], fin['d'], fin['l'], sharp=True)
        if nose:
            nose(a, cx, 800)
        a.line([(cx, 290), (cx - 20, 230), (cx + 10, 200)], 4, '#3a2a1a', smoothc=True)   # the fuse
        return a
    return draw


def rotor craft(bomber=False, body=BRASS, metal=IRON, pilot=None):
    """A rotor craft from above: a riveted brass fuselage with its boiler and a funnel, the tail boom with a fin, rotor
    blades blurred into a disc, the pilot's helmet and beard, the steam gun (or bomb racks) forward."""
    def draw():
        a = Big(650, 650)
        cx, cy = 325, 330
        a.shadow(cx, cy, 270, 260)
        a.tube([(cx, cy - 40), (cx, 70)], 26, body['b'], body['d'], body['l'])   # the tail boom
        a.blob([(cx - 60, 80), (cx + 60, 80), (cx + 50, 50), (cx - 50, 50)], body['b'], body['d'], body['l'], sharp=True)
        a.blob([(cx - 8, 110), (cx + 8, 110), (cx + 6, 40), (cx - 6, 40)], RED['b'], RED['d'], None, sharp=True, ink=3)
        if bomber:
            for s in (-1, 1):   # bomb racks either side
                a.tube([(cx + s * 60, cy + 20), (cx + s * 170, cy + 20)], 14, metal['b'], metal['d'], metal['l'])
                for t in (110, 160):
                    a.blob(ell(cx + s * t, cy + 46, 22, 26, 12), IRON['b'], IRON['d'], IRON['l'], ink=3)
                    a.line([(cx + s * t, cy + 22), (cx + s * t, cy + 24)], 4, '#3a2a1a')
        a.blob([(cx - 80, cy - 80), (cx + 80, cy - 80), (cx + 90, cy + 60), (cx + 40, cy + 150), (cx, cy + 170, 1), (cx - 40, cy + 150), (cx - 90, cy + 60)],
               body['b'], body['d'], body['l'])
        rivets(a, [(cx + s * 76, cy - 60 + i * 40) for s in (-1, 1) for i in range(4)], 5)
        for s in (-1, 1):   # skids
            a.tube([(cx + s * 100, cy - 70), (cx + s * 100, cy + 130)], 10, metal['b'], metal['d'], metal['l'])
        # the funnel behind the pilot
        a.blob(ell(cx, cy - 56, 26, 26, 12), IRON['b'], IRON['d'], IRON['l'], ink=4)
        a.dot(cx, cy - 56, 13, '#1a1612')
        # the pilot: helmet, goggles, beard spilling forward
        a.blob(ell(cx, cy + 40, 46, 44, 14), (pilot or LEATH)['b'], (pilot or LEATH)['d'], (pilot or LEATH)['l'])
        a.blob(ell(cx, cy + 20, 38, 34, 12), STEEL['b'], STEEL['d'], STEEL['l'])
        for s in (-1, 1):
            a.blob(ell(cx + s * 16, cy + 46, 12, 10, 10), BRASS['l'], BRASS['d'], None, ink=3)
        a.blob([(cx - 26, cy + 56), (cx + 26, cy + 56), (cx + 16, cy + 96), (cx, cy + 110, 1), (cx - 16, cy + 96)], '#c8783a', '#7a4018', '#e8a868')
        if not bomber:   # the steam gun forward
            a.tube([(cx, cy + 150), (cx, cy + 250)], 22, metal['b'], metal['d'], metal['l'])
            a.blob(ell(cx, cy + 254, 10, 7), BORE, '#000', None, ink=3)
        # the rotor: a pale blurred disc over everything, three blades seen through it
        for i in range(3):   # motion arcs trailing each blade (open strokes, warm-tinted so the cut-out keeps them)
            t0 = math.radians(20 + i * 120 - 70)
            arc = [(cx + math.cos(t0 + j * 0.1) * 290, cy + math.sin(t0 + j * 0.1) * 290) for j in range(8)]
            a.line(arc, 10, '#d8caa0', opacity=0.9)
            arc = [(cx + math.cos(t0 + 0.2 + j * 0.08) * 230, cy + math.sin(t0 + 0.2 + j * 0.08) * 230) for j in range(6)]
            a.line(arc, 6, '#d8caa0', opacity=0.9)
        for i in range(3):
            th = math.radians(20 + i * 120)
            tip = (cx + math.cos(th) * 300, cy + math.sin(th) * 300)
            n = (-math.sin(th) * 34, math.cos(th) * 34)
            a.blob([(cx + n[0] * 0.4, cy + n[1] * 0.4), (tip[0] + n[0], tip[1] + n[1]), (tip[0] - n[0] * 0.3, tip[1] - n[1] * 0.3), (cx - n[0] * 0.4, cy - n[1] * 0.4)],
                   '#d8d4c8', '#8a867a', '#f6f2ea', sharp=True, ink=3)
        a.blob(ell(cx, cy, 24, 24, 12), body['b'], body['d'], body['l'], ink=4)
        return a
    return draw
