# OGRE CLANS as TOKENS — PREVIEW ONLY (not in the game).
# Ogres on the shared human figure made huge (drawn on the 400 frame, set 1.5x on a 40 mm base's 640 canvas): a vast belly under a
# bronze gut-plate, a bald head with a topknot, an iron jaw. Lesser Goblins are the Orc module's goblins.
#
#   python3 tools/art/tow_redraw_ok.py svg | svgbig ; tools/art/token-svg/shot.sh <dir> <h> ; preview | preview2
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, legs, torso, haft, sword, spear, chain, INK, GOLD, BRASS, RED,
                           METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_svg4 import belt, skull
from tow_token_lib import Sheet
from tow_humans import Human, BLACKC, STEEL, limb3
import tow_redraw_emp as EMP
from tow_redraw_emp import figure, big_preview
from tow_woc_big import Big, embed, fresh, four_legs
import tow_og_big as OGB

PX = 10
OGSK = [pal('#c8a088', '#86604a', '#ecc8b0'), pal('#a88a72', '#6a5040', '#d0b49c'), pal('#d0aa90', '#8e6a52', '#f0d2bc')]
GUT = pal('#b88a3a', '#6e4e14', '#e8bc6a')


class Ogre(Human):
    def __init__(self, i=0, plate=None, cloth=RED, hat='topknot', fire=False):
        sk = OGSK[i % 3]
        super().__init__(cloth, LEATH, plate=plate, hat='none', skin=sk, slim=1.0)
        self.sk, self.oghat, self.fire = sk, hat, fire
        self.up = self.fore = self.hand = sk
        self.gaunt = plate or LEATH
        self.aw, self.fr = (44, 36, 30), 20
        self.shield_face, self.shield_rim = IRON, BRASS
        self.flag = (cloth, None)

    def body(self, a):
        if not self.nolegs:
            legs(a, (172, 272), (228, 272), LEATH, FUR, hipL=(180, 238), hipR=(220, 238), w=38)
        torso(a, 200, 214, 92, 74, self.sk)
        a.blob(ell(200, 238, 64, 48, 14), GUT['b'], GUT['d'], GUT['l'])   # the gut-plate
        a.blob(ell(200, 238, 22, 18, 10), self.plate['b'] if self.plate else GUT['d'], '#3a2a10', None, ink=3)
        belt(a, 278, 80, LEATH, BRASS)

    def top(self, a):
        for s in (-1, 1):
            a.blob(ell(200 + s * 80, 194, 34, 28), (self.plate or self.sk)['b'], (self.plate or self.sk)['d'], (self.plate or self.sk)['l'])
        x, y, r = 200, 186, 36
        a.blob(ell(x, y + r * 0.55, r * 0.85, r * 0.55, 12), IRON['b'] if self.oghat != 'bare' else self.sk['b'], IRON['d'] if self.oghat != 'bare' else self.sk['d'],
               IRON['l'] if self.oghat != 'bare' else self.sk['l'])   # the iron jaw
        a.blob(ell(x, y, r * 0.85, r * 0.8, 14), self.sk['b'], self.sk['d'], self.sk['l'])
        for s in (-1, 1):
            a.dot(x + s * r * 0.32, y + r * 0.35, 4, '#1c1410')
        if self.oghat == 'topknot':
            a.tube([(x, y - r * 0.3), (x + 10, y - r * 1.2), (x - 6, y - r * 1.7)], 16, BLACKC['b'], BLACKC['d'], BLACKC['l'], smoothc=True)
        elif self.oghat == 'helm':
            a.blob(ell(x, y - r * 0.2, r * 0.82, r * 0.62, 12), IRON['b'], IRON['d'], IRON['l'], ink=4)
            for s in (-1, 1):
                a.blob([(x + s * r * 0.6, y - r * 0.3), (x + s * r * 1.3, y - r * 0.9, 1), (x + s * r * 0.8, y)], BONE['b'], BONE['d'], None, ink=4)
        elif self.oghat == 'fur':
            a.blob(ell(x, y - r * 0.15, r * 0.95, r * 0.75, 12), FUR['b'], FUR['d'], FUR['l'])
        if self.fire:
            for i in range(5):
                t = math.radians(200 + i * 35)
                a.blob([(x + math.cos(t) * 20, y + math.sin(t) * 20), (x + math.cos(t) * 70, y + math.sin(t) * 70, 1), (x + math.cos(t + 0.3) * 24, y + math.sin(t + 0.3) * 24)],
                       '#ff7a1a', '#c0300a', '#ffe08a', ink=3)


def big_ogre(B, weapon, shield=False, role=None, k=1.5):
    def draw():
        a = Big(640, 640)
        a.shadow(320, 340, 230, 210)
        f = figure(B, weapon, shield, role)()
        embed(a, f, 320, 330, 200, 220, k, drop_shadow=True)
        return a
    return draw


def ogre gunner(i=0):
    def draw():
        a = Big(640, 640)
        a.shadow(320, 340, 230, 210)
        B = Ogre(i, cloth=BLACKC)
        f = Art()
        f.shadow()
        B.body(f)
        H = (210, 330)
        arm(f, (120, 200), (110, 270), H, B.sk, B.sk, B.sk, w=(44, 36, 30))
        arm(f, (280, 200), (300, 260), (226, 300), B.sk, B.sk, B.sk, w=(44, 36, 30))
        f.tube([(200, 250), (180, 400)], 34, IRON['b'], IRON['d'], IRON['l'])   # the cannon, carried at the hip
        f.blob(ell(180, 404, 20, 12), '#0b0b0b', '#000', None, ink=3)
        fist(f, H, 20, B.sk, (0, 1))
        B.top(f)
        embed(a, f, 320, 330, 200, 220, 1.5, drop_shadow=True)
        return a
    return draw


SHEET = Sheet(os.path.join(HERE, 'token-ok'))
SHEET2 = Sheet(os.path.join(HERE, 'token-ok-big'))
BULLS = [Ogre(0), Ogre(1, hat='fur'), Ogre(2, hat='bare')]
IRONG = [Ogre(0, plate=IRON, hat='helm', cloth=BLACKC), Ogre(1, plate=IRON, hat='helm', cloth=BLACKC)]
MANE = [Ogre(2, plate=STEEL, hat='helm', cloth=pal('#3a5a9a', '#1c2e5a', '#7a9ad4')), Ogre(1, plate=BRASS, hat='topknot', cloth=pal('#3a7a3a', '#1a4a1a', '#72b272'))]


def fam(base, looks, kits):
    for weapon, sh, suf in kits:
        k = base + suf
        SHEET.add(k, big_ogre(looks[0], weapon, sh), (40, 40), 1.6, (640, 640))
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', big_ogre(L, weapon, sh), (40, 40), 1.6, (640, 640))


fam('tow-ok-bull', BULLS, [('hammer', 0, ''), ('paired', 0, '-paired'), ('hammer', 1, '-shield')])
fam('tow-ok-irongut', IRONG, [('greataxe', 0, '')])
fam('tow-ok-ogre-veteran', MANE, [('sword', 0, ''), ('great', 0, '-great'), ('pistols', 0, '-ranged')])
for i in range(2):
    SHEET.add('tow-ok-ogre-gunner' + (f'#v{i}' if i else ''), ogre gunner(i), (40, 40), 1.6, (640, 640))
for base, looks, w in (('tow-ok-bull', BULLS, 'hammer'), ('tow-ok-irongut', IRONG, 'greataxe')):
    for role in ('champion', 'standard', 'musician'):
        SHEET.add(f'{base}-{role}', big_ogre(looks[0], w, False, role), (40, 40), 1.6, (640, 640))
TYR = Ogre(0, plate=BRASS, hat='helm', cloth=RED)
for weapon, sh, suf in (('hammer', 0, ''), ('greataxe', 0, '-great'), ('paired', 0, '-paired'), ('pistols', 0, '-ranged')):
    SHEET.add('tow-ok-tyrant' + suf, big_ogre(TYR, weapon, sh, k=1.6), (40, 40), 1.6, (640, 640))
SHEET.add('tow-ok-slaughtermaster', big_ogre(Ogre(1, cloth=pal('#d8d0b8', '#988e74', '#f4eedc'), hat='bare'), 'staff'), (40, 40), 1.6, (640, 640))
SHEET.add('tow-ok-butcher', big_ogre(Ogre(2, cloth=pal('#d8d0b8', '#988e74', '#f4eedc'), hat='bare'), 'paired'), (40, 40), 1.6, (640, 640))
SHEET.add('tow-ok-firebelly', big_ogre(Ogre(0, cloth=pal('#5a2a1a', '#2a100a', '#8a5a4a'), hat='bare', fire=True), 'greataxe'), (40, 40), 1.6, (640, 640))
SHEET.add('tow-ok-hunter', big_ogre(Ogre(1, cloth=FUR, hat='fur'), 'spear'), (40, 40), 1.6, (640, 640))
import tow_redraw_og as OG  # noqa: E402
GNOB = [OG.Gob(False, 0, 1.4), OG.Gob(False, 0, 0.9)]
for i, L in enumerate(GNOB):
    SHEET.add('tow-ok-lesser-goblin' + (f'#v{i}' if i else ''), OG.figure(L, 'hand', False), (25, 25))


# ---------------------------------------------------------------- big (10 px per mm)
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def sabre cat():
    a = Big(640, 640)
    import tow_redraw_he as HE
    a.shadow(320, 330, 200, 240)
    HE.lion(a, 320, 300, 0.95, pal('#a88a5a', '#5e4a2a', '#d8be8a'), pal('#8a6e44', '#4a361a', '#b89a6a'))
    for s in (-1, 1):   # the sabre teeth
        a.blob([(320 + s * 14, 516), (320 + s * 18, 580, 1), (320 + s * 26, 514)], BONE['l'], BONE['d'], None, ink=3)
    return a


def mount_rider(kind='great-tusker', look=0):
    """Great Tusker (50 x 75), Rock Horn and Frost Tusker (60 x 100, 1.3): a great beast, an ogre riding."""
    def draw():
        if kind == 'great-tusker':
            a = Big(800, 1200)
            cx, top, k = 400, 140, 1.4
            OGB.boar(a, cx, top, k, pal('#5a4a3a', '#2e241a', '#8a7a68'))
            for s in (-1, 1):   # long fur and tusks
                a.blob([(cx + s * 60, 900), (cx + s * 120, 940), (cx + s * 160, 880, 1), (cx + s * 110, 920)], BONE['b'], BONE['d'], BONE['l'])
            on = (cx, 560, 1.4)
        else:
            a = Big(780, 1300)
            cx = 390
            a.shadow(cx, 680, 300, 520)
            S = pal('#7a6a5a', '#3e342a', '#aa9a88') if kind == 'rock-horn' else pal('#a8b0b8', '#5e666e', '#dce4ea')
            four_legs(a, cx, S, BONE, front=520, back=880)
            a.blob(ell(cx, 700, 230, 300, 18), S['b'], S['d'], S['l'])
            if kind == 'frost-tusker':
                for y in range(480, 940, 70):   # shaggy fur, an ice-rimed back
                    a.line([(cx - 180, y), (cx - 140, y + 30)], 8, S['d']); a.line([(cx + 180, y), (cx + 140, y + 30)], 8, S['d'])
                a.blob(ell(cx, 640, 90, 70), pal('#c8f0ff', '#6ab0d0', '#ffffff')['b'], '#6ab0d0', '#ffffff')
                for s in (-1, 1):
                    a.tube([(cx + s * 60, 1060), (cx + s * 180, 1180), (cx + s * 120, 1260)], 30, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
            else:
                for y in range(480, 940, 70):
                    a.blob(ell(cx, y, 120, 26), S['l'], S['b'], None, ink=3)   # stony plates
                for s in (-1, 1):
                    a.blob([(cx + s * 50, 1080), (cx + s * 150, 1180), (cx + s * 120, 1250, 1), (cx + s * 90, 1150)], BONE['b'], BONE['d'], BONE['l'])
            a.blob(ell(cx, 1060, 140, 110, 16), S['b'], S['d'], S['l'])
            for s in (-1, 1):
                a.dot(cx + s * 60, 1060, 10, '#ffd23a', ink=2)
            on = (cx, 640, 1.4)
        f = figure(Ogre(look, plate=IRON, hat='helm', cloth=FUR), 'hammer' if kind != 'great-tusker' else 'greataxe', False)()
        embed(a, f, on[0], on[1], 200, 220, on[2], drop_shadow=True)
        return a
    return draw


def great ogre cannon(scrap=False):
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 230, 520)
        import tow_og_big as G

        def crew():
            if scrap:
                for x0, y0 in ((cx - 70, 300), (cx + 70, 300)):
                    f = OG.figure(GNOB[0], 'hand', False)()
                    embed(a, f, x0, y0, 200, 220, 0.9, drop_shadow=True)
                a.blob(ell(cx, 380, 90, 60), WOOD['l'], WOOD['d'], WOOD['b'])
            else:
                a.tube([(cx, 200), (cx, 480)], 80, IRON['b'], IRON['d'], IRON['l'])
                a.blob(ell(cx, 486, 44, 24), '#0b0b0b', '#000', None, ink=5)
        G.car(a, cx, 170, 480, crew)
        R = pal('#7a6a5a', '#3e342a', '#aa9a88')
        a.tube([(cx, 480), (cx, 600)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
        G.boar(a, cx, 520, 1.25, R)   # a rhino ox pulling
        a.blob([(cx - 14, 1210), (cx, 1270, 1), (cx + 14, 1210)], BONE['b'], BONE['d'], None)
        return a
    return draw


BIG = {'tow-ok-sabre-cat': (lambda: sabre cat(), (40, 40), 1.6), 'tow-ok-great-tusker': (mount_rider('great-tusker'), (50, 75), 1.6),
       'tow-ok-rock-horn': (mount_rider('rock-horn'), (60, 100), 1.3), 'tow-ok-frost-tusker': (mount_rider('frost-tusker'), (60, 100), 1.3),
       'tow-ok-great-ogre-cannon': (great ogre cannon(False), (50, 100), 1.3), 'tow-ok-scraplauncher': (great ogre cannon(True), (50, 100), 1.3)}
BIGV = {'tow-ok-great-tusker': [mount_rider('great-tusker', 1)]}
for k, (fn, base, ov) in BIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))
    for j, vf in enumerate(BIGV.get(k, []), 1):
        SHEET2.add(f'{k}#v{j}', vf, base, ov, canvas(base, ov))


def preview():
    EMP.SHEET, keep = SHEET, EMP.SHEET
    CMD = lambda p: [f'tow-ok-{p}-champion', f'tow-ok-{p}-standard', f'tow-ok-{p}-musician']
    EMP.REGIMENTS, keep_r = [(CMD('bull'), 'tow-ok-bull'), (CMD('irongut'), 'tow-ok-irongut')], EMP.REGIMENTS
    EMP.preview('Ogre Clans tokens, round 1 (on foot) — PREVIEW, not in the game', 'tow-redraw-ok-kits.png',
                [('OGRE BULLS, IRONGUTS', lambda k: 'bull' in k or 'irongut' in k), ('OGRE VETERANS, OGRE GUNNERS', lambda k: 'ogre-veteran' in k or 'ogre-gunner' in k),
                 ('TYRANT (4 kits), SLAUGHTERMASTER, BUTCHER, FIREBELLY, HUNTER, LESSER GOBLINS', lambda k: True)])
    EMP.SHEET, EMP.REGIMENTS = keep, keep_r


# --- NEW ART (no-picture units): Pigback Riders, Flingers, Yetis, Devourers, Cragbeasts, Rhino Ox Chariot, Skewerslinger, Grimhorn Rhino Ox Riders ---
YETI = pal('#eef2f4', '#9aa6ac', '#ffffff')
GORG = pal('#8a7aa8', '#463a60', '#b8a8d4')
CRAG = pal('#8a8478', '#4a463e', '#bcb6a8')
PIG = pal('#e0a898', '#9a6458', '#f8d0c4')
RHINO = pal('#7a6a5a', '#3e342a', '#aa9a88')


def pigback(look=0):
    def draw():
        a = Big(400, 400)
        a.shadow(200, 210, 110, 170)
        OGB.boar(a, 200, 24, 0.5, PIG)
        G = OG.Gob(False, look, 1.2)
        G.nolegs = True
        f = OG.figure(G, 'spear', False)()
        G.nolegs = False
        embed(a, f, 200, 170, 200, 220, 0.85, drop_shadow=True)
        return a
    return draw


def flinger(look=0):
    def draw():
        f = OG.figure(OG.Gob(False, look, 1.4), 'hand', False)()
        # the sling: a loop of cord swinging a stone from the raised hand
        f.line([(248, 262), (290, 200), (318, 232)], 5, LEATH['d'])
        f.blob(ell(318, 238, 14, 12), IRON['b'], IRON['d'], IRON['l'], ink=3)
        return f
    return draw


def furry(pal_, plate=None, weapon='paired', look=0, k=1.5, hat='bare'):
    B = Ogre(look, plate=plate, cloth=pal_, hat=hat)
    B.sk = B.up = B.fore = B.hand = pal_
    return big_ogre(B, weapon, False, None, k)


def yeti():
    inner = furry(YETI, None, 'paired', 0, 1.5)

    def draw():
        a = inner()
        for i in range(12):   # shaggy fur tufts on the shoulders and back
            x0, y0 = 220 + (i * 47) % 200, 220 + (i * 31) % 90
            a.line([(x0, y0), (x0 - 10, y0 + 24)], 5, YETI['d'])
        return a
    return draw


def devourer():
    inner = furry(GORG, None, 'axe', 1, 1.55)

    def draw():
        a = inner()
        for s in (-1, 1):   # a great gaping maw with fangs down the front
            a.blob([(320 + s * 50, 360), (320 + s * 60, 410, 1), (320 + s * 32, 382)], BONE['l'], BONE['d'], None, sharp=True, ink=3)
        return a
    return draw


def cragbeast():
    """50 x 50 mm x 1.6 = 800: a rock-hided, horned beast: a boar-shaped mass of boulders, long curved horns."""
    a = Big(800, 800)
    a.shadow(400, 410, 280, 300)
    OGB.boar(a, 400, 80, 1.1, CRAG)
    for i in range(14):   # boulders and cracks over the back
        x0, y0 = 400 + ((i * 83) % 260) - 130, 220 + (i * 61) % 360
        a.blob(ell(x0, y0, 34, 26, 10, i * 20), CRAG['l'], CRAG['d'], None, ink=3)
    for s in (-1, 1):
        a.tube([(400 + s * 70, 610), (400 + s * 150, 640), (400 + s * 170, 560)], 26, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
    return a


def rhino-ox_car(kind='chariot'):
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 230, 520)

        def crew():
            if kind == 'chariot':
                B = Ogre(1, plate=IRON, hat='helm', cloth=FUR)
                B.nolegs = True
                f = figure(B, 'spear', False)()
                embed(a, f, cx, 330, 200, 220, 1.1, drop_shadow=True)
            else:   # the Skewerslinger: a giant bolt thrower, two scrappers loading it
                a.tube([(cx, 190), (cx, 520)], 36, WOOD['b'], WOOD['d'], WOOD['l'])
                a.tube([(cx - 130, 300), (cx, 270), (cx + 130, 300)], 16, WOOD['l'], WOOD['d'])
                for dx in (-14, 0, 14):
                    a.tube([(cx + dx, 260), (cx + dx, 540)], 7, IRON['b'], IRON['d'], IRON['l'])
                a.blob([(cx - 22, 520), (cx, 570, 1), (cx + 22, 520)], METAL['b'], METAL['d'], METAL['l'], sharp=True)
                for x0, y0 in ((cx - 90, 330), (cx + 90, 330)):
                    G = OG.Gob(False, 0, 1.2); G.nolegs = True
                    embed(a, OG.figure(G, 'hand', False)(), x0, y0, 200, 220, 0.9, drop_shadow=True)
        OGB.car(a, cx, 170, 480, crew)
        a.tube([(cx, 480), (cx, 600)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
        OGB.boar(a, cx, 520, 1.25, RHINO)
        for dx in (-50, 50):   # the second, young rhino ox beside the first (Skewerslinger) or the horn (Chariot)
            pass
        a.blob([(cx - 22, 1180), (cx, 1296, 1), (cx + 22, 1180)], BONE['b'], BONE['d'], BONE['l'])
        return a
    return draw


def grimhorn():
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 250, 540)
    OGB.boar(a, cx, 180, 1.75, pal('#6a5a4a', '#32281e', '#9a8a78'), armour=IRON)
    a.blob([(cx - 34, 1110), (cx, 1296, 1), (cx + 34, 1110)], BONE['b'], BONE['d'], BONE['l'])   # the grimhorn
    f = figure(Ogre(2, plate=IRON, hat='helm', cloth=FUR), 'greataxe', False)()
    embed(a, f, cx, 620, 200, 220, 1.5, drop_shadow=True)
    return a


SHEET.add('tow-ok-flinger', flinger(0), (25, 25))
SHEET.add('tow-ok-flinger#v1', flinger(1), (25, 25))
BIG_NEW = {'tow-ok-pigback': (pigback(0), (25, 25), 1.6), 'tow-ok-yeti': (yeti(), (40, 40), 1.6), 'tow-ok-devourer': (devourer(), (40, 40), 1.6),
           'tow-ok-cragbeast': (lambda: cragbeast(), (50, 50), 1.6), 'tow-ok-rhino-ox-chariot': (rhino-ox_car('chariot'), (50, 100), 1.3),
           'tow-ok-skewerslinger': (rhino-ox_car('skewer'), (50, 100), 1.3), 'tow-ok-grimhorn': (lambda: grimhorn(), (50, 100), 1.3)}
BIGV_NEW = {'tow-ok-pigback': [pigback(1)]}
for k, (fn, base, ov) in BIG_NEW.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))
    for j, vf in enumerate(BIGV_NEW.get(k, []), 1):
        SHEET2.add(f'{k}#v{j}', vf, base, ov, canvas(base, ov))


# ---------------------------------------------------------------- into the game:
# python3 tools/art/tow_redraw.py write ok
import tow_token_lib as _TL  # noqa: E402
ALIAS = {}   # drawn key -> the manifest picture it replaces, where the names differ
globals().update(_TL.wire_army('ok', [S_ for S_ in (globals().get('SHEET'), globals().get('SHEET2')) if S_], ALIAS))



if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'svg':
        SHEET.write_svg()
    elif cmd == 'svgbig':
        SHEET2.write_svg()
    elif cmd == 'preview':
        preview()
    elif cmd == 'preview2':
        big_preview(SHEET2, 'Ogre Clans round 2 — Sabre Cat, Great Tusker Cavalry, Rock Horn, Frost Tusker, Great Ogre Cannon, Scraplauncher (PREVIEW)', 'tow-redraw-ok-big.png')
