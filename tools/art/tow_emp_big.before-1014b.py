# EMPIRE OF MAN TOKENS — round 2, PREVIEW ONLY: the knights of each order, Pistoliers, Outriders,
# Road Wardens, Great Gryphon Knights, the Imperial Griffon (ridden), the Steam Tank, the War Wagon and the guns.
# Scale as the infantry (25 mm x 1.6 = 400 px): 10 canvas px per mm. Riders are the round-1 figures with no legs.
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, haft, sword, spear, round_shield, chain, INK,
                           GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_svg4 import skull
from tow_woc_big import Big, embed, horse, wings, dragon_head, fresh, BAY, MANE
from tow_humans import Human, WHITE, BLACKC, BLUE, YELLOW, GREENC, PURPLE, STEEL, SKIN

PX = 10
GREY = pal('#a8a49c', '#68645c', '#d8d4cc')
DGRY = pal('#d8c49a', '#96804e', '#f4e6c4')   # the great gryphon's tawny hide
FEATH = pal('#e8e2d0', '#a8a08a', '#ffffff')


def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def rider(a, B, weapon, shield, role, cx, cy, k=1.0):
    from tow_redraw_emp import figure
    B.nolegs = True
    f = figure(B, weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


def mounted_horse(a, cx, top, k, coat=BAY, cloth=None, barding=None):
    h = fresh(400, 800, a)
    horse(h, coat, MANE, cloth=cloth, barding=barding, chanfron=barding)
    embed(a, h, cx, top, 200, 60, k)


# ---------------------------------------------------------------- knights (30 x 60 mm x 1.6 = 480 x 960)
ORDERS = {   # order: (cloth, second, plume, pelt)
    'empire': (RED, WHITE, WHITE, None), 'panther': (PURPLE, GOLD, PURPLE, 'panther'), 'white-wolf': (WHITE, RED, RED, 'wolf'),
    'blazing-sun': (YELLOW, BLACKC, YELLOW, None), 'gravefather': (BLACKC, PURPLE, BLACKC, None), 'fiery-heart': (RED, YELLOW, RED, None)}


def knight(order='empire', weapon='spear', role=None, plume_alt=False):
    def draw():
        cloth, second, plume, pelt = ORDERS[order]
        a = Big(480, 960)
        a.shadow(240, 500, 110, 300)
        mounted_horse(a, 240, 90, 1.2, BLACKC if order == 'gravefather' else GREY, cloth=cloth, barding=STEEL)
        B = Human(STEEL, second, plate=STEEL, hat='sallet', plume=second if plume_alt else plume, slim=1.05)
        B.shield_face = cloth
        if weapon == 'spear':     # a lance: long, couched, forward
            from tow_humans import limb3, left_shield
            B.nolegs = True
            from tow_redraw_emp import figure
            f = figure(B, 'sword', True, role)()
            B.nolegs = False
            embed(a, f, 240, 470, 200, 220, 1.0, drop_shadow=True)
            a.tube([(150, 360), (128, 940)], 15, WOOD['b'], WOOD['d'], WOOD['l'])
            a.blob([(120, 520), (146, 486), (152, 520)], STEEL['b'], STEEL['d'], STEEL['l'])
            a.blob([(121, 918), (128, 952, 1), (135, 918)], STEEL['b'], STEEL['d'], STEEL['l'])
        else:
            rider(a, B, 'hammer' if order == 'white-wolf' else 'great', weapon == 'great-shield', role, 240, 470, 1.0)
        if pelt:   # a panther or wolf pelt over the shoulders
            a.blob([(196, 410), (240, 396), (284, 410), (292, 450), (240, 440), (188, 450)], (pal('#d8a040', '#8a6018', '#f4d080') if pelt == 'panther' else GREY)['b'],
                   '#5a4018', None, ink=4)
        return a
    return draw


def light_rider(weapon='pistols', look=0):
    """Pistoliers / Outriders / Road Wardens on unbarded horses."""
    def draw():
        a = Big(480, 960)
        a.shadow(240, 500, 110, 300)
        mounted_horse(a, 240, 90, 1.2, BAY)
        hats = ['cap', 'kettle', 'morion']
        B = Human(RED, WHITE, plate=STEEL if weapon != 'crossbow' else None, hat=hats[look % 3], plume=WHITE, hair=['brown', 'blond', 'black'][look % 3])
        rider(a, B, weapon, False, None, 240, 470, 1.0)
        return a
    return draw


# ---------------------------------------------------------------- great gryphon (50 x 75 mm x 1.6 = 800 x 1200)
def eagle_head(a, at, k=1.0, feath=FEATH):
    x, y = at
    a.blob(ell(x, y, 60 * k, 70 * k, 14), feath['b'], feath['d'], feath['l'])
    a.blob([(x - 30 * k, y + 40 * k), (x + 30 * k, y + 40 * k), (x + 16 * k, y + 100 * k), (x, y + 124 * k, 1), (x - 16 * k, y + 100 * k)], GOLD['b'], GOLD['d'], GOLD['l'])
    for s in (-1, 1):
        a.dot(x + s * 30 * k, y + 20 * k, 7 * k, '#1a1208', ink=2)


def great gryphon(weapon='spear'):
    def draw():
        a = Big(800, 1200)
        cx = 400
        a.shadow(cx, 620, 220, 460)
        for hip, paw in (((cx - 90, 380), (cx - 150, 320)), ((cx + 90, 380), (cx + 150, 320)), ((cx - 90, 780), (cx - 156, 860)), ((cx + 90, 780), (cx + 156, 860))):
            limb(a, hip, paw, 70, 50, DGRY)
            d = unit(V(hip, paw)); n = perp(d)
            for kk in (-1, 0, 1):
                base = add(add(paw, d, 20), n, kk * 16)
                a.blob([add(base, n, -7), (*add(add(base, d, 30), n, kk * 7), 1), add(base, n, 7)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
        a.tube([(cx, 320), (cx + 30, 220), (cx - 10, 140)], 26, DGRY['b'], DGRY['d'], DGRY['l'], smoothc=True)
        a.blob(ell(cx - 10, 130, 26, 34), DGRY['d'], '#5a4020', None)
        a.blob(ell(cx, 580, 150, 260, 16), DGRY['b'], DGRY['d'], DGRY['l'])
        a.blob(ell(cx, 860, 110, 90, 14), FEATH['b'], FEATH['d'], FEATH['l'])   # the feathered neck ruff
        eagle_head(a, (cx, 920), 1.1)
        B = Human(STEEL, RED, plate=STEEL, hat='sallet', plume=RED, slim=1.05)
        B.shield_face = RED
        if weapon == 'halberd':
            rider(a, B, 'halberd', False, None, cx, 560, 1.15)
        else:
            from tow_redraw_emp import figure
            B.nolegs = True
            f = figure(B, 'sword', True, None)()
            B.nolegs = False
            embed(a, f, cx, 560, 200, 220, 1.15, drop_shadow=True)
            a.tube([(cx - 100, 420), (cx - 124, 1180)], 16, WOOD['b'], WOOD['d'], WOOD['l'])
            a.blob([(cx - 131, 1150), (cx - 124, 1192, 1), (cx - 117, 1150)], STEEL['b'], STEEL['d'], STEEL['l'])
        return a
    return draw


# ---------------------------------------------------------------- the Imperial Griffon (60 x 100 mm x 1.3 = 780 x 1300), ridden
def griffon():
    a = Big(780, 1300)
    cx = 390
    a.shadow(cx, 680, 280, 500)
    a.tube([(cx, 520), (cx + 40, 380), (cx - 20, 260), (cx + 20, 160)], 30, DGRY['b'], DGRY['d'], DGRY['l'], smoothc=True)
    a.blob(ell(cx + 20, 150, 30, 40), DGRY['d'], '#5a4020', None)
    for hip, paw in (((cx - 90, 560), (cx - 160, 500)), ((cx + 90, 560), (cx + 160, 500)), ((cx - 90, 860), (cx - 160, 950)), ((cx + 90, 860), (cx + 160, 950))):
        limb(a, hip, paw, 74, 52, DGRY if paw[1] < 700 else FEATH)
        d = unit(V(hip, paw)); n = perp(d)
        for kk in (-1, 0, 1):
            base = add(add(paw, d, 20), n, kk * 16)
            a.blob([add(base, n, -7), (*add(add(base, d, 32), n, kk * 7), 1), add(base, n, 7)], GOLD['b'], GOLD['d'], None, sharp=True, ink=3)
    a.blob(ell(cx, 720, 150, 250, 16), DGRY['b'], DGRY['d'], DGRY['l'])
    wings(a, cx, 680, p=FEATH)
    a.blob(ell(cx, 960, 110, 90, 14), FEATH['b'], FEATH['d'], FEATH['l'])
    eagle_head(a, (cx, 1020), 1.25)
    rider(a, Human(RED, WHITE, plate=STEEL, hat='sallet', plume=WHITE, beard=True, cloak=RED, slim=1.1), 'sword', True, 'champion', cx, 660, 1.1)
    return a


# ---------------------------------------------------------------- machines and vehicles (overhang 1.3)
def wheel_pair(a, cx, y, half, r=56):
    for s in (-1, 1):
        a.blob([(cx + s * half, y - r), (cx + s * (half + 26), y - r), (cx + s * (half + 28), y), (cx + s * (half + 26), y + r), (cx + s * half, y + r)],
               WOOD['b'], WOOD['d'], WOOD['l'])
        a.blob(ell(cx + s * (half + 13), y, 12, 12), IRON['b'], IRON['d'], None, ink=3)


def great_cannon():
    a = Big(650, 975)
    cx = 325
    a.shadow(cx, 500, 220, 380)
    a.tube([(cx, 200), (cx, 560)], 60, WOOD['b'], WOOD['d'], WOOD['l'])   # the trail behind
    wheel_pair(a, cx, 560, 120, 80)
    a.blob([(cx - 60, 380), (cx + 60, 380), (cx + 46, 880), (cx - 46, 880)], BRASS['b'], BRASS['d'], BRASS['l'])
    for y in (420, 560, 720, 860):
        a.line([(cx - 52, y), (cx + 52, y)], 10, BRASS['d'])
    a.blob(ell(cx, 890, 50, 24), '#0b0b0b', '#000', None, ink=5)
    return a


def mortar():
    a = Big(650, 975)
    cx = 325
    a.shadow(cx, 500, 220, 380)
    a.blob([(cx - 170, 300), (cx + 170, 300), (cx + 170, 720), (cx - 170, 720)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
    wheel_pair(a, cx, 510, 170, 90)
    a.blob(ell(cx, 520, 120, 130), BRASS['b'], BRASS['d'], BRASS['l'])
    a.blob(ell(cx, 540, 82, 90), '#1a1612', '#000', None, ink=5)
    return a


def volley():
    a = Big(650, 975)
    cx = 325
    a.shadow(cx, 500, 220, 380)
    a.tube([(cx, 200), (cx, 520)], 50, WOOD['b'], WOOD['d'], WOOD['l'])
    wheel_pair(a, cx, 540, 150, 80)
    a.blob([(cx - 140, 420), (cx + 140, 420), (cx + 140, 520), (cx - 140, 520)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
    for i in range(9):   # nine barrels, forward
        x = cx - 120 + i * 30
        a.tube([(x, 470), (x, 860)], 20, IRON['b'], IRON['d'], IRON['l'])
        a.blob(ell(x, 862, 9, 6), '#0b0b0b', '#000', None, ink=3)
    a.line([(cx - 140, 700), (cx + 140, 700)], 12, BRASS['b'])
    return a


def rocket_battery():
    a = Big(650, 975)
    cx = 325
    a.shadow(cx, 500, 220, 380)
    a.tube([(cx, 200), (cx, 520)], 50, WOOD['b'], WOOD['d'], WOOD['l'])
    wheel_pair(a, cx, 540, 170, 80)
    a.blob([(cx - 160, 420), (cx + 160, 420), (cx + 160, 820), (cx - 160, 820)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
    for i in range(3):
        for j in range(3):
            x, y = cx - 100 + i * 100, 500 + j * 110
            a.tube([(x, y), (x, y + 90)], 34, IRON['b'], IRON['d'], IRON['l'])
            a.blob([(x - 17, y + 90), (x, y + 130, 1), (x + 17, y + 90)], RED['b'], RED['d'], None, sharp=True, ink=3)
    return a


def steam_tank():
    """100 x 150 mm x 1.3 = 1300 x 1950: a riveted brass-and-steel dome, a funnel, the steam cannon forward."""
    a = Big(1300, 1950)
    cx = 650
    a.shadow(cx, 980, 520, 820)
    a.blob(ell(cx, 960, 500, 780, 24), STEEL['b'], STEEL['d'], STEEL['l'])
    a.blob(ell(cx, 960, 430, 690, 24), BRASS['b'], BRASS['d'], BRASS['l'])
    for i in range(8):   # riveted plate seams
        t = math.radians(i * 45)
        a.line([(cx + math.cos(t) * 120, 960 + math.sin(t) * 190), (cx + math.cos(t) * 420, 960 + math.sin(t) * 670)], 10, BRASS['d'])
    a.blob(ell(cx, 960, 240, 340, 20), STEEL['b'], STEEL['d'], STEEL['l'])
    a.blob(ell(cx, 760, 110, 110, 16), IRON['b'], IRON['d'], IRON['l'])   # the funnel
    a.blob(ell(cx, 760, 70, 70, 16), '#1a1612', '#000', None, ink=6)
    a.blob(ell(cx, 1020, 80, 80, 16), STEEL['b'], STEEL['d'], STEEL['l'])   # the commander's hatch
    a.tube([(cx, 1500), (cx, 1880)], 120, IRON['b'], IRON['d'], IRON['l'])   # the steam cannon
    a.blob(ell(cx, 1890, 66, 30), '#0b0b0b', '#000', None, ink=6)
    for s in (-1, 1):
        a.blob(ell(cx + s * 300, 1500, 60, 60), RED['b'], RED['d'], RED['l'])   # the eagle's eyes painted on
    return a


def war_wagon():
    """50 x 100 mm x 1.3 = 650 x 1300: an armoured wagon with gunners, two horses in front."""
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 230, 520)
    a.tube([(cx, 560), (cx, 1000)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
    for x in (cx - 90, cx + 90):
        mounted_horse(a, x, 560, 0.82, BAY)
    wheel_pair(a, cx, 260, 180, 90)
    wheel_pair(a, cx, 470, 180, 90)
    a.blob([(cx - 180, 140), (cx + 180, 140), (cx + 180, 580), (cx - 180, 580)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
    a.blob([(cx - 150, 170), (cx + 150, 170), (cx + 150, 550), (cx - 150, 550)], RED['b'], RED['d'], RED['l'], sharp=True)
    for y in range(200, 560, 60):
        a.line([(cx - 150, y), (cx + 150, y)], 6, RED['d'])
    for x0, y0 in ((cx - 70, 300), (cx + 70, 420)):
        rider(a, Human(BLUE, WHITE, hat='kettle', plate=STEEL), 'handgun', False, None, x0, y0, 0.9)
    return a


# ---------------------------------------------------------------- the list: key -> (fn, base, overhang)
BIG = {}
for role in (None, 'champion', 'standard', 'musician'):
    BIG['tow-emp-knight' + (f'-{role}' if role else '')] = (knight('empire', 'spear', role), (30, 60), 1.6)
BIG['tow-emp-knight-great'] = (knight('empire', 'great'), (30, 60), 1.6)
BIG['tow-emp-knight-great-shield'] = (knight('empire', 'great-shield'), (30, 60), 1.6)
for order in ('panther', 'white-wolf', 'blazing-sun', 'gravefather', 'fiery-heart'):
    BIG[f'tow-emp-knight-{order}'] = (knight(order, 'great' if order == 'white-wolf' else 'spear'), (30, 60), 1.6)
BIG['tow-emp-pistolier'] = (light_rider('pistols', 0), (30, 60), 1.6)
BIG['tow-emp-pistolier-champion'] = (light_rider('pistols', 2), (30, 60), 1.6)
BIG['tow-emp-outrider'] = (light_rider('handgun', 1), (30, 60), 1.6)
BIG['tow-emp-road-warden'] = (light_rider('crossbow', 2), (30, 60), 1.6)
BIG['tow-emp-great-gryphon'] = (great gryphon('spear'), (50, 75), 1.6)
BIG['tow-emp-great-gryphon-halberd'] = (great gryphon('halberd'), (50, 75), 1.6)
BIG['tow-emp-griffon-rider'] = (lambda: griffon(), (60, 100), 1.3)
BIG['tow-emp-great-cannon'] = (lambda: great_cannon(), (50, 75), 1.3)
BIG['tow-emp-mortar'] = (lambda: mortar(), (50, 75), 1.3)
BIG['tow-emp-volley'] = (lambda: volley(), (50, 75), 1.3)
BIG['tow-emp-rocket-battery'] = (lambda: rocket_battery(), (50, 75), 1.3)
BIG['tow-emp-steam-tank'] = (lambda: steam_tank(), (100, 150), 1.3)
BIG['tow-emp-war-wagon'] = (lambda: war_wagon(), (50, 100), 1.3)
BIGV = {'tow-emp-knight': [knight('empire', 'spear', None, True)], 'tow-emp-pistolier': [light_rider('pistols', i) for i in (1, 2)]}
