# CHAOS DAEMONS as TOKENS — PREVIEW ONLY (every race previewed, not in
# the game). One body per god: Wrath Daemons (Wrath), Plague Daemons (Plague), Excess Daemons (Excess), Change Daemons (Change),
# their heralds and princes, Blue Horrors, Plague Imps, Daemon Hounds, Furies; big: Bloodcrushers, Seekers, Plague Drones,
# Beasts of Plague, Fire Daemons, the four Greater Daemons, the Daemon Engine, the Skull Cannon, the chariots.
#
#   python3 tools/art/tow_redraw_dc.py svg | svgbig ; tools/art/token-svg/shot.sh <dir> <h> ; preview | preview2
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, legs, torso, haft, sword, spear, round_shield, chain, cleaver,
                           INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_svg4 import RH, LH, skull
from tow_token_lib import Sheet, grow
from tow_humans import Human, BLACKC, STEEL, limb3, flag
import tow_redraw_emp as EMP
from tow_redraw_emp import big_preview
from tow_woc_big import Big, embed, fresh, wings, four_legs
import tow_woc_big as WB

PX = 10
KH = pal('#b0262a', '#5e1014', '#e85a52')
NU = pal('#8a9a52', '#4a5428', '#bccc84')
SL = pal('#d68ac0', '#8a4a7a', '#f6c4e6')
TZ = pal('#e070b0', '#8a2a6a', '#ffb0de')
BLU = pal('#3a6ac8', '#1a3474', '#82aaf0')
BRIM = pal('#f0a020', '#a05a0a', '#ffe080')
HORNK = pal('#2a2422', '#100c0a', '#5a4e48')
FIRE = pal('#3ad0ff', '#1a7ab0', '#c8f4ff')


# ---------------------------------------------------------------- the lesser daemons on foot (400 frame, facing down)
def wrath daemon(look=0, role=None, blade=True):
    def draw():
        a = Art(); a.shadow()
        legs(a, (178, 268), (222, 268), KH, KH, hipL=(184, 236), hipR=(216, 236), w=26)
        if role == 'standard':
            flag(a, KH, None, (224, 176), (256, 40))
        torso(a, 200, 210, 62, 52, KH)
        for y in (200, 220, 240):
            a.line([(176, y), (224, y)], 3, KH['d'])
        # the hellblade, two hands, low across the front
        front = dict(w=(30, 24, 20))
        arm(a, (146, 196), (118, 246), RH, KH, KH, KH, **front)
        arm(a, (254, 196), (284, 244), LH, KH, KH, KH, **front)
        fist(a, RH, 15, KH, (0, 1))
        if blade:   # the point lands at x = 386, inside the canvas (it ran to 426 and was cut off, 2026-10-14)
            u = unit(V(RH, LH))
            sword(a, LH, u, (386 - LH[0]) / u[0], pal('#3a3436', '#18141a', '#8a2a2a'), guard=BRASS, w=12)
        fist(a, LH, 15, KH, (0, 1))
        # the head: long horns swept back, a fanged snout forward
        x, y = 200, 184
        L = [1.0, 1.25, 0.85][look % 3]
        for s in (-1, 1):
            a.blob([(x + s * 14, y - 6), (x + s * 40 * L, y - 50 * L), (x + s * 30 * L, y - 96 * L, 1), (x + s * 22, y - 40), (x + s * 6, y - 10)], HORNK['b'], HORNK['d'], HORNK['l'])
        a.blob([(x - 22, y), (x + 22, y), (x + 16, y + 42), (x, y + 54, 1), (x - 16, y + 42)], KH['b'], KH['d'], KH['l'])
        a.blob(ell(x, y - 6, 26, 24), KH['b'], KH['d'], KH['l'])
        for s in (-1, 1):
            a.dot(x + s * 10, y + 12, 4, '#ffd23a')
        return a
    return draw


def plague daemon(look=0, role=None):
    def draw():
        a = Art(); a.shadow()
        legs(a, (178, 268), (222, 268), NU, NU, hipL=(184, 236), hipR=(216, 236), w=28)
        if role == 'standard':
            flag(a, NU, None, (224, 176), (256, 40))
        torso(a, 200, 214, 70, 62, NU)
        a.blob(ell(200, 240, 40, 26), pal('#c8a050', '#806020', '#f0d090')['b'], '#806020', None, ink=4)   # the split belly
        for x, y in ((166, 200), (232, 212), (190, 250)):
            a.blob(ell(x, y, 8, 6), '#d8d06a', '#888020', None, ink=3)
        limb3(a, Human(NU, NU, skin=NU), (138, 198), (100, 240), (104, 286))
        cleaver(a, (104, 286), unit((-0.2, 1)), 1, 90, pal('#7a6a3a', '#3a3218', '#a89a62'), rivets=False)
        fist(a, (104, 286), 16, NU, (0, 1))
        limb3(a, Human(NU, NU, skin=NU), (262, 198), (300, 240), (284, 284))
        fist(a, (284, 284), 16, NU, (0, 1))
        x, y = 200, 186
        a.blob([(x - 6, y - 10), (x + [0, 10, -8][look % 3], y - 64, 1), (x + 6, y - 10)], HORNK['b'], HORNK['d'], HORNK['l'])   # the single horn
        a.blob(ell(x, y, 30, 28), NU['b'], NU['d'], NU['l'])
        a.dot(x, y + 12, 9, '#fff2b0', ink=3); a.dot(x, y + 12, 4, INK)   # the one eye
        for i in range(5):   # flies
            t = math.radians(i * 72 + look * 20)
            a.dot(200 + math.cos(t) * 120, 200 + math.sin(t) * 110, 3, INK)
        return a
    return draw


def excess daemon(look=0, role=None):
    def draw():
        a = Art(); a.shadow()
        legs(a, (182, 268), (218, 268), SL, SL, hipL=(186, 236), hipR=(214, 236), w=22)
        if role == 'standard':
            flag(a, SL, None, (224, 176), (256, 40))
        torso(a, 200, 212, 50, 48, SL)
        H = Human(SL, SL, skin=SL, slim=0.8)
        for S_, E, Hh, d in (((160, 196), (118, 228), (100, 276), (-0.2, 1)), ((240, 196), (282, 228), (300, 276), (0.2, 1))):
            limb3(H, H, S_, E, Hh) if False else arm(a, S_, E, Hh, SL, SL, SL, w=(26, 20, 18))
            u = unit(d)
            for k in (-1, 1):   # the crab claw
                a.blob([add(Hh, perp(u), k * 6), (*add(add(Hh, u, 40), perp(u), k * 14), 1), add(add(Hh, u, 26), perp(u), k * 2)], pal('#8a3a7a', '#4a1a42', '#c06aae')['b'], '#4a1a42', None, ink=3)
            a.blob(ell(*Hh, 14, 12), SL['b'], SL['d'], None, ink=4)
        x, y = 200, 186
        HAIR = [pal('#6a2a8a', '#36104a', '#9a5aba'), pal('#2a2a6a', '#10103a', '#5a5aa0'), pal('#e8e0f0', '#a8a0b0', '#ffffff')][look % 3]
        a.tube([(x, y - 10), (x + 10, y - 60), (x - 6, y - 100)], 22, HAIR['b'], HAIR['d'], HAIR['l'], smoothc=True)
        for s in (-1, 1):
            a.blob([(x + s * 12, y - 10), (x + s * 34, y - 40, 1), (x + s * 18, y)], HORNK['b'], HORNK['d'], None, ink=3)
        a.blob(ell(x, y + 10, 22, 24), SL['b'], SL['d'], SL['l'])
        a.blob(ell(x, y - 4, 24, 20), HAIR['b'], HAIR['d'], HAIR['l'])
        for s in (-1, 1):
            a.dot(x + s * 8, y + 16, 3.5, '#2a0a2a')
        return a
    return draw


def horror(kind='pink', look=0, role=None):
    """A Pink Horror: a gangling body with its face in the chest, long arms, flame in the hands. Blue: small and sulky."""
    def draw():
        a = Art(); a.shadow()
        P = {'pink': TZ, 'blue': BLU, 'brimstone': BRIM}[kind]
        k = {'pink': 1.0, 'blue': 0.8, 'brimstone': 0.6}[kind]
        if role == 'standard':
            flag(a, TZ, None, (224, 176), (256, 40))
        legs(a, (184, 270), (216, 270), P, P, hipL=(188, 240), hipR=(212, 240), w=20 * k)
        a.blob(ell(200, 210, 64 * k, 60 * k, 14), P['b'], P['d'], P['l'])
        for s in (-1, 1):   # long rubbery arms waving, flame in the hands
            H = (200 + s * 110 * k, 260 + [0, -40, 20][look % 3] * s)
            a.tube([(200 + s * 50 * k, 200), (200 + s * 100 * k, 190), H], 18 * k, P['b'], P['d'], P['l'], smoothc=True)
            a.blob(ell(*H, 18 * k, 18 * k), FIRE['b'], FIRE['d'], FIRE['l'])
        a.blob([(200 - 22 * k, 230), (200 + 22 * k, 230), (200, 254, 1)], '#2a0a20', '#100008', None, ink=3)   # the mouth in the chest
        for s in (-1, 1):
            a.dot(200 + s * 18 * k, 208, 6 * k, '#fff2b0', ink=2); a.dot(200 + s * 18 * k, 208, 2.5 * k, INK)
        a.blob(ell(200, 160 - 10 * k, 24 * k, 20 * k), P['l'], P['b'], None, ink=4)
        return a
    return draw


def plague imps():
    a = Art(); a.shadow(200, 220, 150, 130)
    from tow_og_big import tiny goblin
    import tow_og_big as G
    old = G.SNOT
    G.SNOT = pal('#9aaa5a', '#5a6a2a', '#cad88a')
    for x0, y0 in ((140, 150), (220, 130), (290, 170), (120, 250), (200, 230), (280, 260), (160, 320), (250, 320)):
        tiny goblin(a, x0, y0, 1.6)
    G.SNOT = old
    return a


def fury():
    import tow_redraw_bm as BM
    a = BM.harpy()()
    return a


def herald(god):
    return {'wrath': wrath daemon(1, 'champion'), 'plague': plague daemon(2, 'champion'), 'excess': excess daemon(2, 'champion'), 'change': horror('pink', 2, 'champion')}[god]


SHEET = Sheet(os.path.join(HERE, 'token-dc'))
SHEET2 = Sheet(os.path.join(HERE, 'token-dc-big'))
for god, fn in (('wrath', wrath daemon), ('plague', plague daemon), ('excess', excess daemon), ('change', lambda l=0, r=None: horror('pink', l, r))):
    SHEET.add(f'tow-dc-{god}', fn(0), (25, 25))
    for i in (1, 2):
        SHEET.add(f'tow-dc-{god}#v{i}', fn(i), (25, 25))
    for role in ('champion', 'standard', 'musician'):
        SHEET.add(f'tow-dc-{god}-{role}', fn(1, role), (25, 25))
    SHEET.add(f'tow-dc-{god}-herald', herald(god), (25, 25))
SHEET.add('tow-dc-change-blue', horror('blue'), (25, 25))
SHEET.add('tow-dc-change-brimstone', horror('brimstone'), (25, 25))
SHEET.add('tow-dc-plague-plague-imps', lambda: plague imps(), (40, 40))
SHEET.add('tow-dc-fury', lambda: fury(), (25, 25))


# ---------------------------------------------------------------- big (10 px per mm)
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def flesh_hound():
    a = WB.hound(KH)()
    # a brass collar of Wrath
    a.raw('<ellipse cx="166" cy="486" rx="44" ry="18" fill="none" stroke="#b57d2c" stroke-width="12"/>')
    big = Big(400, 800)
    embed(big, a, 200, 400, 166, 333, 1.0)
    return big


def ride(a, rider_fn, cx, cy, k):
    f = rider_fn()
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


def bloodcrusher():
    a = Big(640, 960)
    a.shadow(320, 480, 150, 360)
    j = WB.lord_steed(True)()
    # the juggernaut without its lord: re-draw from scratch at this size
    b = Big(400, 800)
    b.n = 300000
    for hip, hoof in (((160, 290), (136, 236)), ((240, 290), (264, 236)), ((160, 520), (140, 586)), ((240, 520), (260, 586))):
        limb(b, hip, hoof, 46, 34, WB.JUGG)
        b.blob(ell(hoof[0], hoof[1], 18, 14, 10), BRASS['b'], BRASS['d'], None, ink=4)
    b.blob(ell(200, 290, 86, 76, 14), WB.JUGG['b'], WB.JUGG['d'], WB.JUGG['l'])
    b.blob(ell(200, 410, 84, 150, 16), WB.JUGG['b'], WB.JUGG['d'], WB.JUGG['l'])
    b.blob(ell(200, 400, 66, 120, 16), BRASS['b'], BRASS['d'], BRASS['l'])
    b.blob(ell(200, 610, 66, 62, 12), WB.JUGG['b'], WB.JUGG['d'], WB.JUGG['l'])
    for s in (-1, 1):
        b.blob([(200 + s * 40, 590), (200 + s * 110, 560), (200 + s * 130, 500, 1), (200 + s * 90, 570), (200 + s * 50, 620)], BONE['b'], BONE['d'], BONE['l'])
    embed(a, b, 320, 480, 200, 400, 1.2)
    ride(a, wrath daemon(0), 320, 470, 1.0)
    return a


def seeker():
    a = Big(480, 960)
    a.shadow(240, 480, 100, 330)
    STEED = pal('#c8a0d8', '#7a5a8a', '#f0d8f8')
    b = fresh(400, 800, a)
    WB.horse(b, STEED, pal('#6a2a8a', '#36104a', '#9a5aba'))
    b.tube([(200, 720), (210, 790)], 10, pal('#e04a8a', '#8a1a4a', '#ff8ac0')['b'], '#8a1a4a', None)   # the long tongue
    embed(a, b, 240, 90, 200, 60, 1.2)
    ride(a, excess daemon(1), 240, 470, 1.0)
    return a


def plague_drone():
    a = Big(640, 960)
    a.shadow(320, 480, 220, 300)
    FLY = pal('#5a6a3a', '#2a321a', '#8a9a62')
    for s in (-1, 1):   # four translucent wings
        for dy in (0, 120):
            a.blob(ell(320 + s * 170, 340 + dy, 150, 60, 14, s * (20 if dy == 0 else -15)), '#d8e0c8', '#98a088', '#ffffff')
    a.blob(ell(320, 330, 90, 130, 14), FLY['b'], FLY['d'], FLY['l'])   # abdomen behind
    for y in (280, 330, 380):
        a.line([(250, y), (390, y)], 8, '#c8b040')
    a.blob(ell(320, 520, 80, 90, 14), FLY['b'], FLY['d'], FLY['l'])
    a.blob(ell(320, 640, 70, 56, 12), FLY['b'], FLY['d'], FLY['l'])
    for s in (-1, 1):
        a.blob(ell(320 + s * 40, 650, 30, 28), '#a02a1a', '#5a0a04', '#e06a50', ink=4)   # compound eyes
    ride(a, plague daemon(0), 320, 470, 1.0)
    return a


def beast_of_plague():
    a = Big(640, 640)
    a.shadow(320, 330, 230, 210)
    a.blob([(320, 90), (420, 160), (430, 300), (400, 470), (320, 540), (240, 470), (210, 300), (220, 160)], NU['b'], NU['d'], NU['l'])
    for x, y in ((280, 200), (360, 260), (300, 360), (370, 400)):
        a.blob(ell(x, y, 22, 18), '#d8d06a', '#888020', None, ink=3)
    for i in range(6):   # tentacles round the head
        t = math.radians(30 + i * 24)
        a.tube([(320 + math.cos(t) * 60, 480 + math.sin(t) * 30), (320 + math.cos(t) * 160, 470 + math.sin(t) * 120)], 16, NU['b'], NU['d'], NU['l'])
    a.blob(ell(320, 500, 80, 60), NU['b'], NU['d'], NU['l'])
    a.blob(ell(320, 540, 46, 24), '#4a0e18', '#20050a', None)
    for s in (-1, 1):
        a.dot(320 + s * 34, 486, 12, '#fff2b0', ink=3); a.dot(320 + s * 34, 486, 5, INK)
    return a


def flamer():
    a = Big(640, 640)
    a.shadow(320, 330, 200, 180)
    a.blob([(220, 240), (420, 240), (440, 400), (320, 460), (200, 400)], TZ['b'], TZ['d'], TZ['l'])   # the mushroom body
    a.blob(ell(320, 230, 150, 110, 16), BLU['b'], BLU['d'], BLU['l'])
    for s in (-1, 1):
        a.tube([(320 + s * 90, 330), (320 + s * 170, 420), (320 + s * 150, 500)], 40, TZ['b'], TZ['d'], TZ['l'], smoothc=True)
        a.blob([(320 + s * 120, 500), (320 + s * 150, 560), (320 + s * 170, 620, 1), (320 + s * 190, 540), (320 + s * 180, 490)], FIRE['b'], FIRE['d'], FIRE['l'])
    for s in (-1, 1):
        a.dot(320 + s * 30, 380, 9, '#fff2b0', ink=3)
    return a


def greater(god, weapon='axe'):
    """The four Greater Daemons, 60 x 100 mm x 1.3 = 780 x 1300."""
    def draw():
        a = Big(780, 1300)
        cx = 390
        a.shadow(cx, 680, 300, 500)
        if god == 'wrath':   # the Greater Wrath Daemon: great wings, an axe, a whip
            wings(a, cx, 620, p=pal('#4a1a1a', '#200808', '#7a3a3a'))
            # Chaos Daemons p.3: it must take a Bloodflail or a Great axe — no hellblade. The body is the
            # Wrath Daemon's at 2.6x without its blade; the weapon is drawn here at this size so it stays on the canvas.
            sub = wrath daemon(1, blade=False)()
            embed(a, sub, cx, 660, 200, 220, 2.6, drop_shadow=True)
            rh, lh = (cx + (RH[0] - 200) * 2.6, 660 + (RH[1] - 220) * 2.6), (cx + (LH[0] - 200) * 2.6, 660 + (LH[1] - 220) * 2.6)
            DK = pal('#3a3436', '#18141a', '#8a2a2a')
            if weapon == 'axe':   # the great axe, low across the front, a double bit at the right end
                haft(a, (rh[0] - 90, rh[1] + 8), (cx + 330, lh[1] - 14), 26, pal('#4a2a1a', '#22120a', '#7a4a32'))
                hx, hy = cx + 300, lh[1] - 12
                for sg in (-1, 1):
                    a.blob([(hx - 40, hy + sg * 14), (hx - 60, hy + sg * 110), (hx, hy + sg * 140, 1), (hx + 60, hy + sg * 110), (hx + 40, hy + sg * 14)],
                           DK['b'], DK['d'], DK['l'])
                    a.line([(hx - 54, hy + sg * 112), (hx, hy + sg * 136), (hx + 54, hy + sg * 112)], 8, '#c83a2a')   # the blood-red edge
                a.blob(ell(hx, hy, 30, 30, 12), BRASS['b'], BRASS['d'], BRASS['l'], ink=4)
                skull(a, hx, hy, 18)
            else:   # the Bloodflail: a short haft, a heavy chain, a spiked brass ball off to the right
                haft(a, (rh[0] - 40, rh[1] + 6), (lh[0] + 60, lh[1] - 4), 24, pal('#4a2a1a', '#22120a', '#7a4a32'))
                chain(a, [(lh[0] + 60, lh[1] - 4), (lh[0] + 110, lh[1] + 50), (lh[0] + 150, lh[1] + 110)], BRASS, 12)
                bx, by = lh[0] + 160, lh[1] + 150
                for i in range(10):
                    th = 2 * math.pi * i / 10
                    a.blob([(bx + math.cos(th - 0.2) * 50, by + math.sin(th - 0.2) * 50), (bx + math.cos(th) * 84, by + math.sin(th) * 84, 1),
                            (bx + math.cos(th + 0.2) * 50, by + math.sin(th + 0.2) * 50)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
                a.blob(ell(bx, by, 56, 56, 16), BRASS['b'], BRASS['d'], BRASS['l'])
            for p_, d_ in ((rh, (0, 1)), (lh, (0, 1))):
                fist(a, p_, 15 * 2.6, KH, d_)
        elif god == 'plague':   # the Greater Plague Daemon: vast and rotting
            a.blob(ell(cx, 680, 320, 360, 20), NU['b'], NU['d'], NU['l'])
            a.blob(ell(cx, 780, 200, 160, 18), pal('#c8a050', '#806020', '#f0d090')['b'], '#806020', None)
            for x, y, r in ((cx - 180, 560, 40), (cx + 160, 600, 34), (cx - 60, 480, 26), (cx + 100, 860, 30)):
                a.blob(ell(x, y, r, r * 0.8), '#d8d06a', '#888020', None, ink=4)
            for s in (-1, 1):
                arm(a, (cx + s * 260, 560), (cx + s * 340, 760), (cx + s * 260, 920), NU, NU, NU, w=(120, 100, 80))
                fist(a, (cx + s * 260, 920), 56, NU, (0, 1))
            a.blob(ell(cx, 520, 120, 100, 16), NU['b'], NU['d'], NU['l'])
            for s in (-1, 1):
                a.blob([(cx + s * 60, 460), (cx + s * 120, 340, 1), (cx + s * 90, 470)], HORNK['b'], HORNK['d'], None)
            a.blob(ell(cx, 590, 70, 30), '#4a0e18', '#20050a', None)
        elif god == 'excess':   # the Greater Excess Daemon: four arms, claws, long horns
            sub = excess daemon(0)()
            embed(a, sub, cx, 680, 200, 220, 2.6, drop_shadow=True)
            for s in (-1, 1):
                arm(a, (cx + s * 100, 640), (cx + s * 220, 760), (cx + s * 250, 900), SL, SL, SL, w=(50, 40, 32))
                a.blob(ell(cx + s * 250, 910, 30, 26), SL['b'], SL['d'], None, ink=4)
        else:   # the Greater Change Daemon: a great bird-headed daemon, blue wings, a staff
            wings(a, cx, 620, p=BLU)
            a.blob(ell(cx, 700, 170, 230, 16), BLU['b'], BLU['d'], BLU['l'])
            for s in (-1, 1):
                arm(a, (cx + s * 140, 600), (cx + s * 220, 740), (cx + s * 180, 860), BLU, BLU, BLU, w=(60, 50, 40))
            haft(a, (cx - 180, 700), (cx - 190, 1180), 16, GOLD)
            a.blob(ell(cx - 190, 1190, 40, 40), TZ['b'], TZ['d'], TZ['l'])
            from tow_emp_big import eagle_head
            eagle_head(a, (cx, 940), 1.7, BLU)
            for s in (-1, 1):
                a.blob([(cx + s * 60, 860), (cx + s * 160, 780, 1), (cx + s * 100, 880)], GOLD['b'], GOLD['d'], None)
        return a
    return draw


def daemon_engine():
    """60 x 100 mm x 1.3 = 780 x 1300. Chaos Daemons: hand weapon, iron claw, harvester cannon. A daemon torso
    fused to a brass-and-iron engine on four mechanical legs, the cannon in its left arm and the sword in
    its right. Facing front (down here), its LEFT is +x — after the token turns 180° it is on screen left."""
    a = Big(780, 1300)
    cx = 390
    a.shadow(cx, 680, 320, 520)
    # four segmented mechanical legs with clawed iron feet
    for s_ in (-1, 1):
        for hip, knee, foot in (((cx + s_ * 120, 560), (cx + s_ * 280, 460), (cx + s_ * 330, 600)), ((cx + s_ * 120, 820), (cx + s_ * 290, 760), (cx + s_ * 340, 920))):
            a.tube([hip, knee], 54, BRASS['b'], BRASS['d'], BRASS['l'])
            a.tube([knee, foot], 40, IRON['b'], IRON['d'], IRON['l'])
            a.blob(ell(*knee, 30, 30, 12), BRASS['b'], BRASS['d'], BRASS['l'], ink=4)
            for t in (-1, 0, 1):
                a.blob([(foot[0] + t * 18 - 7, foot[1]), (foot[0] + t * 24, foot[1] + 44, 1), (foot[0] + t * 18 + 7, foot[1])], METAL['b'], METAL['d'], None, sharp=True, ink=3)
    # the engine: an iron abdomen ringed with brass, pistons and a glowing furnace grille at the back
    a.blob(ell(cx, 640, 190, 300, 18), IRON['b'], IRON['d'], IRON['l'])
    for y in (440, 560, 680, 800):
        a.line([(cx - 160, y), (cx + 160, y)], 14, BRASS['b'])
    for s_ in (-1, 1):
        a.tube([(cx + s_ * 80, 480), (cx + s_ * 110, 760)], 22, METAL['b'], METAL['d'], METAL['l'])
    a.blob(ell(cx, 400, 70, 50, 12), '#ff7a1a', '#c0300a', '#ffe08a')
    for x in (-40, -14, 14, 40):
        a.line([(cx + x, 360), (cx + x, 440)], 6, IRON['d'])
    # the daemon torso rising at the front
    a.blob(ell(cx, 900, 150, 110, 16), KH['b'], KH['d'], KH['l'])
    for y in (870, 910, 950):
        a.line([(cx - 90, y), (cx + 90, y)], 5, KH['d'])
    # RIGHT arm (-x): a great hellblade held forward
    arm(a, (cx - 130, 880), (cx - 230, 980), (cx - 210, 1060), KH, KH, KH, w=(56, 46, 38))
    u = (0.08, 1.0)
    sword(a, (cx - 210, 1060), unit(u), 200, pal('#3a3436', '#18141a', '#8a2a2a'), guard=BRASS, w=22)
    fist(a, (cx - 210, 1060), 30, KH, (0, 1))
    # LEFT arm (+x): grafted into the harvester cannon, a multi-ringed barrel pointing forward
    arm(a, (cx + 130, 880), (cx + 220, 960), (cx + 220, 1000), KH, KH, KH, w=(56, 46, 40))
    a.blob([(cx + 170, 960), (cx + 270, 960), (cx + 262, 1220), (cx + 178, 1220)], IRON['b'], IRON['d'], IRON['l'])
    for y in (1000, 1080, 1160, 1214):
        a.line([(cx + 166, y), (cx + 274, y)], 14, BRASS['b'])
    a.blob(ell(cx + 220, 1236, 46, 22, 12), IRON['b'], IRON['d'], IRON['l'])
    a.blob(ell(cx + 220, 1240, 30, 13, 12), '#ff7a1a', '#c0300a', '#ffe08a', ink=3)
    # the head: long horns swept back, a fanged snout forward (as the Wrath Daemons)
    x, y, k = cx, 930, 1.6
    for s_ in (-1, 1):
        a.blob([(x + s_ * 14 * k, y - 6 * k), (x + s_ * 40 * k, y - 50 * k), (x + s_ * 30 * k, y - 96 * k, 1), (x + s_ * 22 * k, y - 40 * k), (x + s_ * 6 * k, y - 10 * k)],
               HORNK['b'], HORNK['d'], HORNK['l'])
    a.blob([(x - 22 * k, y), (x + 22 * k, y), (x + 16 * k, y + 42 * k), (x, y + 54 * k, 1), (x - 16 * k, y + 42 * k)], KH['b'], KH['d'], KH['l'])
    a.blob(ell(x, y - 6 * k, 26 * k, 24 * k), KH['b'], KH['d'], KH['l'])
    for s_ in (-1, 1):
        a.dot(x + s_ * 10 * k, y + 12 * k, 4 * k, '#ffd23a')
    return a


# ---------------------------------------------------------------- chariot steeds, redrawn for the
# daemon chariots (they were a red egg, a recoloured horse and two blue kites). All head DOWN (front).
STEEDP = pal('#d8b0e0', '#8a6094', '#f6e0fa')
STEEDC = pal('#7a2a9a', '#3e104e', '#b066d0')


def juggernaut(a, x, y, k=1.0):
    """A Juggernaut of Wrath: a daemon-bull of brass and red flesh. Thick stumpy legs with brass hooves, a heavy
    barrel body under riveted brass plates, a brass skull-mask with horns sweeping forward."""
    J = WB.JUGG
    X = lambda v: x + v * k
    Y = lambda v: y + v * k
    a.tube([(X(0), Y(-150)), (X(16), Y(-200))], 18 * k, J['b'], J['d'], J['l'])   # the tail
    for hip, hoof in (((-50, -100), (-86, -150)), ((50, -100), (86, -60)), ((-52, 90), (-88, 160)), ((52, 90), (88, 70))):
        limb(a, (X(hip[0]), Y(hip[1])), (X(hoof[0]), Y(hoof[1])), 44 * k, 36 * k, J)
        a.blob(ell(X(hoof[0]), Y(hoof[1]), 22 * k, 18 * k, 10), BRASS['b'], BRASS['d'], BRASS['l'], ink=4)
    a.blob([(X(-70), Y(-140)), (X(70), Y(-140)), (X(82), Y(40)), (X(76), Y(130)), (X(0), Y(150)), (X(-76), Y(130)), (X(-82), Y(40))], J['b'], J['d'], J['l'])
    for y0, y1, w in ((-110, -60, 34), (-30, 30, 44), (60, 120, 54)):   # brass plates down the spine, red flesh between
        a.blob([(X(-w), Y(y0)), (X(w), Y(y0)), (X(w + 6), Y(y1)), (X(0), Y(y1 + 10), 1), (X(-w - 6), Y(y1))], BRASS['b'], BRASS['d'], BRASS['l'], ink=4)
        a.dot(X(0), Y((y0 + y1) / 2), 5 * k, BRASS['l'], ink=2)
    a.blob([(X(-8), Y(-110)), (X(0), Y(-150), 1), (X(8), Y(-110))], METAL['b'], METAL['d'], None, sharp=True, ink=3)
    # the head: a brass skull-mask, glowing eyes, horns curving forward and out
    for s_ in (-1, 1):
        a.tube([(X(s_ * 40), Y(170)), (X(s_ * 80), Y(176)), (X(s_ * 84), Y(230))], 18 * k, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
    a.blob([(X(-50), Y(140)), (X(50), Y(140)), (X(44), Y(210)), (X(0), Y(236), 1), (X(-44), Y(210))], BRASS['b'], BRASS['d'], BRASS['l'])
    for s_ in (-1, 1):
        a.blob(ell(X(s_ * 20), Y(186), 9 * k, 7 * k, 10), '#ff3a1a', '#8a0a00', '#ffc080', ink=3)
    a.dot(X(0), Y(216), 6 * k, J['d'], ink=2)


def steed_of_excess(a, x, y, k=1.0):
    """A Steed of Excess: a lithe two-legged daemon. Slender pale body, two long striding legs, a long whip tail
    behind, a long neck, a narrow head with a purple crest, and its long tongue lolling forward."""
    X = lambda v: x + v * k
    Y = lambda v: y + v * k
    a.tube([(X(0), Y(-90)), (X(30), Y(-170)), (X(-10), Y(-240)), (X(20), Y(-300))], 18 * k, STEEDP['b'], STEEDP['d'], STEEDP['l'], smoothc=True)
    a.blob([(X(14), Y(-290)), (X(28), Y(-330), 1), (X(34), Y(-292))], STEEDC['b'], STEEDC['d'], None, sharp=True, ink=3)
    # two legs, one striding forward, one back; long clawed feet
    for (hip, knee, foot) in (((-40, -30), (-76, 30), (-60, 110)), ((40, -30), (80, -90), (64, -150))):
        limb(a, (X(hip[0]), Y(hip[1])), (X(knee[0]), Y(knee[1])), 40 * k, 28 * k, STEEDP)
        limb(a, (X(knee[0]), Y(knee[1])), (X(foot[0]), Y(foot[1])), 26 * k, 18 * k, STEEDP)
        for t in (-10, 0, 10):
            a.blob([(X(foot[0] + t - 4), Y(foot[1])), (X(foot[0] + t), Y(foot[1] + (24 if foot[1] > 0 else -24)), 1), (X(foot[0] + t + 4), Y(foot[1]))],
                   BONE['l'], BONE['d'], None, sharp=True, ink=2)
    a.blob(ell(X(0), Y(-10), 52 * k, 96 * k, 14), STEEDP['b'], STEEDP['d'], STEEDP['l'])   # the slim body
    a.tube([(X(0), Y(70)), (X(-10), Y(130)), (X(0), Y(190))], 30 * k, STEEDP['b'], STEEDP['d'], STEEDP['l'], smoothc=True)   # the neck
    for i in range(6):   # the crest of purple spines down the neck and back
        yy = -60 + i * 40
        a.blob([(X(-7), Y(yy)), (X(0), Y(yy - 30), 1), (X(7), Y(yy))], STEEDC['b'], STEEDC['d'], None, sharp=True, ink=3)
    a.blob([(X(-26), Y(190)), (X(26), Y(190)), (X(16), Y(250)), (X(0), Y(266), 1), (X(-16), Y(250))], STEEDP['b'], STEEDP['d'], STEEDP['l'])
    for s_ in (-1, 1):
        a.blob([(X(s_ * 14), Y(196)), (X(s_ * 44), Y(170), 1), (X(s_ * 20), Y(214))], STEEDC['b'], STEEDC['d'], None, sharp=True, ink=3)
        a.dot(X(s_ * 11), Y(226), 5 * k, '#1a0a20')
    a.tube([(X(0), Y(262)), (X(-14), Y(300)), (X(10), Y(330))], 8 * k, '#e04a8a', '#8a1a4a', '#ff8ac0', smoothc=True)   # the tongue


def screamer(a, x, y, k=1.0):
    """A Screamer of Change: a flying daemon like a manta ray. Broad flat wings with dark tips and pale markings,
    a long barbed tail behind, a head with a hooked jaw, horns and tusks."""
    X = lambda v: x + v * k
    Y = lambda v: y + v * k
    a.tube([(X(0), Y(-60)), (X(20), Y(-140)), (X(-10), Y(-220)), (X(10), Y(-280))], 16 * k, BLU['b'], BLU['d'], BLU['l'], smoothc=True)
    for yy in (-150, -230):   # barbs on the tail
        for s_ in (-1, 1):
            a.blob([(X(0), Y(yy - 8)), (X(s_ * 30), Y(yy - 24), 1), (X(0), Y(yy + 8))], TZ['b'], TZ['d'], None, sharp=True, ink=2)
    wing = [(X(-30), Y(-70)), (X(-150), Y(-20)), (X(-200), Y(40), 1), (X(-150), Y(50)), (X(-110), Y(90)), (X(-60), Y(80)), (X(-30), Y(120)),
            (X(30), Y(120)), (X(60), Y(80)), (X(110), Y(90)), (X(150), Y(50)), (X(200), Y(40), 1), (X(150), Y(-20)), (X(30), Y(-70))]
    a.blob(wing, BLU['b'], BLU['d'], BLU['l'])
    for s_ in (-1, 1):   # dark wing tips and a row of pale eye-spots
        a.blob([(X(s_ * 150), Y(-10)), (X(s_ * 200), Y(40), 1), (X(s_ * 150), Y(46))], BLU['d'], '#10204a', None, sharp=True, ink=0)
        for t in (60, 100, 136):
            a.dot(X(s_ * t), Y(20 + (t - 60) * 0.1), 7 * k, TZ['l'], ink=2)
    a.blob(ell(X(0), Y(20), 40 * k, 90 * k, 14), BLU['l'], BLU['b'], None, ink=3)   # the raised spine
    for yy in (-30, 10, 50):
        a.blob([(X(-6), Y(yy)), (X(0), Y(yy - 22), 1), (X(6), Y(yy))], TZ['b'], TZ['d'], None, sharp=True, ink=2)
    # the head: broad and flat, horns back, a hooked jaw with tusks
    a.blob([(X(-48), Y(110)), (X(48), Y(110)), (X(40), Y(170)), (X(0), Y(196), 1), (X(-40), Y(170))], BLU['b'], BLU['d'], BLU['l'])
    for s_ in (-1, 1):
        a.blob([(X(s_ * 36), Y(118)), (X(s_ * 76), Y(86), 1), (X(s_ * 44), Y(136))], TZ['b'], TZ['d'], None, sharp=True, ink=3)
        a.blob([(X(s_ * 22), Y(176)), (X(s_ * 30), Y(214), 1), (X(s_ * 12), Y(184))], BONE['l'], BONE['d'], None, sharp=True, ink=2)
        a.dot(X(s_ * 20), Y(140), 7 * k, '#fff2b0', ink=3)


def chariot(kind='skull'):
    def draw():
        import tow_og_big as G
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 220, 520)
        if kind == 'skull':
            a.tube([(cx, 470), (cx, 1000)], 20, BRASS['b'], BRASS['d'], BRASS['l'])
            for x in (cx - 95, cx + 95):
                juggernaut(a, x, 700, 0.95)
            chain(a, [(cx - 95, 820), (cx, 860), (cx + 95, 820)], BRASS, 8)   # the yoke chain across the brass masks
            def crew():
                ride(a, wrath daemon(0), cx - 70, 330, 0.95)
                a.tube([(cx + 60, 200), (cx + 60, 470)], 60, BRASS['b'], BRASS['d'], BRASS['l'])
                skull(a, cx + 60, 480, 34)
            G.car(a, cx, 170, 480, crew)
        elif kind == 'seeker':
            a.tube([(cx, 470), (cx, 900)], 16, STEEDC['b'], STEEDC['d'], STEEDC['l'])
            for x in (cx - 100, cx + 100):
                a.line([(cx, 520), (x, 640)], 6, STEEDC['d'])   # traces to each steed
                steed_of_excess(a, x, 700, 0.95)
            def crew():
                ride(a, excess daemon(0), cx - 60, 320, 0.95)
                ride(a, excess daemon(2), cx + 64, 320, 0.95)
            G.car(a, cx, 170, 480, crew)
        else:   # the Burning Chariot: a flamer riding a disc pulled by screamers
            for x in (cx - 120, cx + 120):
                a.line([(cx, 470), (x, 660)], 6, TZ['d'])   # glowing tethers
                screamer(a, x, 760, 0.85)
            a.blob(ell(cx, 360, 220, 190, 18), BLU['b'], BLU['d'], BLU['l'])
            for i in range(12):   # the disc's rim of eyes and runes
                th = 2 * math.pi * i / 12
                a.dot(cx + math.cos(th) * 196, 360 + math.sin(th) * 168, 9, TZ['l'], ink=3)
            ride(a, horror('blue', 1), cx, 330, 1.2)
        return a
    return draw


def prince(god):
    import tow_woc_big as W
    colours = {'wrath': KH, 'plague': NU, 'excess': SL, 'change': BLU, None: W.DAEMON}
    def draw():
        old = W.DAEMON
        W.DAEMON = colours[god]
        a = W.daemon_prince()
        W.DAEMON = old
        return a
    return draw


BIG = {
    'tow-dc-wrath-hound': (lambda: flesh_hound(), (25, 50), 1.6),
    'tow-dc-wrath-cavalry': (lambda: bloodcrusher(), (40, 60), 1.6),
    'tow-dc-excess-cavalry': (lambda: seeker(), (30, 60), 1.6),
    'tow-dc-plague-cavalry': (lambda: plague_drone(), (40, 60), 1.6),
    'tow-dc-plague-beast': (lambda: beast_of_plague(), (40, 40), 1.6),
    'tow-dc-change-flamer': (lambda: flamer(), (40, 40), 1.6),
    'tow-dc-excess-fiend': (lambda: seeker(), (30, 60), 1.6),
    'tow-dc-wrath-greater': (greater('wrath'), (60, 100), 1.3), 'tow-dc-wrath-greater-flail': (greater('wrath', 'flail'), (60, 100), 1.3),
    'tow-dc-plague-greater': (greater('plague'), (60, 100), 1.3),
    'tow-dc-excess-greater': (greater('excess'), (60, 100), 1.3), 'tow-dc-change-greater': (greater('change'), (60, 100), 1.3),
    'tow-dc-prince': (prince(None), (50, 50), 1.3), 'tow-dc-wrath-prince': (prince('wrath'), (50, 50), 1.3), 'tow-dc-plague-prince': (prince('plague'), (50, 50), 1.3),
    'tow-dc-excess-prince': (prince('excess'), (50, 50), 1.3), 'tow-dc-change-prince': (prince('change'), (50, 50), 1.3),
    'tow-dc-daemon-engine': (lambda: daemon_engine(), (60, 100), 1.3),
    'tow-dc-skull-cannon': (chariot('skull'), (50, 100), 1.3), 'tow-dc-seeker-chariot': (chariot('seeker'), (50, 100), 1.3),
    'tow-dc-burning-chariot': (chariot('burning'), (50, 100), 1.3),
}
for k, (fn, base, ov) in BIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))


# ---------------------------------------------------------------- added 2026-11: units that had no picture
def imps():
    """Imp Swarm, 40 x 40: a scatter of tiny horned, winged imps (the tiny goblin swarm shapes in daemon red)."""
    a = Art(); a.shadow(200, 220, 150, 130)
    from tow_og_big import tiny goblin
    import tow_og_big as G
    old = G.SNOT
    G.SNOT = pal('#d85a3a', '#8a2a14', '#f89a7a')
    for x0, y0 in ((140, 150), (220, 130), (290, 170), (120, 250), (200, 230), (280, 260), (160, 320), (250, 320)):
        tiny goblin(a, x0, y0, 1.6)
        a.blob([(x0 - 22, y0 - 26), (x0 - 14, y0 - 46, 1), (x0 - 6, y0 - 26)], HORNK['b'], HORNK['d'], None, sharp=True, ink=2)
        a.blob([(x0 + 6, y0 - 26), (x0 + 14, y0 - 46, 1), (x0 + 22, y0 - 26)], HORNK['b'], HORNK['d'], None, sharp=True, ink=2)
    G.SNOT = old
    return a


SHEET.add('tow-dc-imp-swarm', lambda: imps(), (40, 40))


def brute():
    """Brute, 40 x 40 x 1.6 = 640: a hulking horned daemon, the Wrath Daemon's shape grown half again, hide dark and scarred."""
    a = Big(640, 640)
    a.shadow(320, 330, 230, 210)
    embed(a, wrath daemon(1, None, True)(), 320, 340, 200, 220, 1.5, drop_shadow=True)
    for s_ in (-1, 1):
        a.blob([(320 + s_ * 70, 200), (320 + s_ * 150, 140), (320 + s_ * 190, 80, 1), (320 + s_ * 120, 170), (320 + s_ * 70, 250)], HORNK['b'], HORNK['d'], HORNK['l'])
    return a


def blood_chariot():
    """Blood Chariot 50 x 100: wrath daemon crew, a skull-banner pole, two Juggernauts in the traces."""
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 220, 520)
    a.tube([(cx, 470), (cx, 1000)], 20, BRASS['b'], BRASS['d'], BRASS['l'])
    for x in (cx - 95, cx + 95):
        juggernaut(a, x, 700, 0.95)
    chain(a, [(cx - 95, 820), (cx, 860), (cx + 95, 820)], BRASS, 8)
    import tow_og_big as G

    def crew():
        ride(a, wrath daemon(0), cx - 70, 330, 0.95)
        ride(a, wrath daemon(2), cx + 70, 310, 0.95)
        a.line([(cx, 190), (cx, 270)], 8, BRASS['b'])
        skull(a, cx, 280, 26)
    G.car(a, cx, 170, 480, crew)
    return a


def plague_chariot():
    """Plague Chariot 50 x 100: plague daemon crew, a tolling bell, a Beast of Plague dragging it."""
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 220, 520)
    a.tube([(cx, 470), (cx, 960)], 20, NU['d'], '#2a321a', NU['b'])
    b = beast_of_plague()
    embed(a, b, cx, 820, 320, 320, 1.0, drop_shadow=True)
    import tow_og_big as G

    def crew():
        ride(a, plague daemon(0), cx - 70, 330, 0.95)
        ride(a, plague daemon(1), cx + 70, 310, 0.95)
        a.blob(ell(cx, 250, 34, 34, 12), BRASS['b'], BRASS['d'], BRASS['l'])   # the bell
        a.dot(cx, 250, 8, BRASS['d'], ink=2)
    G.car(a, cx, 170, 480, crew)
    return a


def bloodbeast():
    """Bloodbeast 50 x 50 x 1.6 = 800: a Wrath beast, the Flesh Hound grown huge, bristling with brass spikes."""
    a = Big(800, 800)
    a.shadow(400, 400, 300, 330)
    embed(a, flesh_hound(), 400, 400, 200, 400, 0.95, drop_shadow=True)
    for x, y in ((330, 330), (470, 360), (360, 470), (450, 500)):
        a.blob([(x - 14, y), (x, y - 40, 1), (x + 14, y)], BRASS['b'], BRASS['d'], BRASS['l'], sharp=True, ink=3)
    return a


def epitome():
    """Contorted Epitome, 75 x 50 x 1.3 = 975 x 650: a vast contorted Excess daemon, many limbs bent over its back, a rider-alluress on top."""
    a = Big(975, 650)
    cx = 487
    a.shadow(cx, 330, 400, 240)
    P = SL
    for s_ in (-1, 1):   # four long limbs bent into arches around the body
        a.tube([(cx + s_ * 120, 260), (cx + s_ * 300, 140), (cx + s_ * 400, 300), (cx + s_ * 330, 500)], 50, P['b'], P['d'], P['l'], smoothc=True)
        a.tube([(cx + s_ * 100, 340), (cx + s_ * 250, 300), (cx + s_ * 280, 440)], 40, P['b'], P['d'], P['l'], smoothc=True)
        for k in (-1, 0, 1):
            a.blob([(cx + s_ * 330 + k * 14, 500), (cx + s_ * 330 + k * 20, 570, 1), (cx + s_ * 330 + k * 14 + 10, 500)], STEEDC['b'], STEEDC['d'], None, sharp=True, ink=3)
    a.blob(ell(cx, 300, 150, 190, 16), P['b'], P['d'], P['l'])
    a.tube([(cx, 400), (cx - 20, 480), (cx + 20, 540)], 60, P['b'], P['d'], P['l'], smoothc=True)
    a.blob(ell(cx + 20, 560, 56, 46, 12), P['b'], P['d'], P['l'])   # the head, turned back to front
    for s_ in (-1, 1):
        a.dot(cx + 20 + s_ * 20, 556, 8, '#fff2b0', ink=2)
        a.blob([(cx + 20 + s_ * 40, 540), (cx + 20 + s_ * 80, 500, 1), (cx + 20 + s_ * 50, 560)], STEEDC['b'], STEEDC['d'], None, sharp=True, ink=3)
    a.tube([(cx + 20, 590), (cx + 10, 626)], 8, '#e04a8a', '#8a1a4a', '#ff8ac0', smoothc=True)
    ride(a, excess daemon(1), cx, 250, 1.0)
    return a


def changebringer():
    """Changebringers, 40 x 40 x 1.6 = 640: a Flamer of Change riding a Disc."""
    a = Big(640, 640)
    a.shadow(320, 330, 230, 210)
    a.blob(ell(320, 330, 210, 190, 18), BLU['b'], BLU['d'], BLU['l'])
    for i in range(12):
        th = 2 * math.pi * i / 12
        a.dot(320 + math.cos(th) * 184, 330 + math.sin(th) * 164, 9, TZ['l'], ink=3)
    embed(a, flamer(), 320, 330, 320, 330, 0.8, drop_shadow=True)
    return a


NEWBIG = {
    'tow-dc-brute': (lambda: brute(), (40, 40), 1.6),
    'tow-dc-blood-chariot': (lambda: blood_chariot(), (50, 100), 1.3),
    'tow-dc-plague-chariot': (lambda: plague_chariot(), (50, 100), 1.3),
    'tow-dc-bloodbeast': (lambda: bloodbeast(), (50, 50), 1.6),
    'tow-dc-epitome': (lambda: epitome(), (75, 50), 1.3),
    'tow-dc-changebringer': (lambda: changebringer(), (40, 40), 1.6),
}
for k, (fn, base, ov) in NEWBIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))


def preview():
    EMP.SHEET, keep = SHEET, EMP.SHEET
    EMP.REGIMENTS, keep_r = [([f'tow-dc-{g}-champion', f'tow-dc-{g}-standard', f'tow-dc-{g}-musician'], f'tow-dc-{g}') for g in ('wrath', 'plague', 'excess', 'change')], EMP.REGIMENTS
    EMP.preview('Chaos Daemons tokens, round 1 (on foot) — PREVIEW, not in the game', 'tow-redraw-dc-kits.png',
                [('WRATH DAEMONS OF WRATH', lambda k: 'wrath' in k), ('PLAGUE DAEMONS AND PLAGUE IMPS', lambda k: 'plague' in k),
                 ('EXCESS DAEMONS OF EXCESS', lambda k: 'excess' in k), ('HORRORS OF CHANGE (pink, blue, brimstone)', lambda k: 'change' in k), ('FURIES', lambda k: True)])
    EMP.SHEET, EMP.REGIMENTS = keep, keep_r


# ---------------------------------------------------------------- into the game:
# python3 tools/art/tow_redraw.py write dc
import tow_token_lib as _TL  # noqa: E402
ALIAS = {}   # drawn key -> the manifest picture it replaces, where the names differ
globals().update(_TL.wire_army('dc', [S_ for S_ in (globals().get('SHEET'), globals().get('SHEET2')) if S_], ALIAS))



if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'svg':
        SHEET.write_svg()
    elif cmd == 'svgbig':
        SHEET2.write_svg()
    elif cmd == 'preview':
        preview()
    elif cmd == 'preview2':
        big_preview(SHEET2, 'Chaos Daemons round 2 — Daemon Hounds, Bloodcrushers, Seekers, Plague Drones, Beasts of Plague, Fire Daemons, Greater Daemons, Princes, Daemon Engine, chariots (PREVIEW)', 'tow-redraw-dc-big.png')
