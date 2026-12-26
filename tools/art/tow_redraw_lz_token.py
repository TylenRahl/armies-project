# LIZARDMEN as TOKENS — PREVIEW ONLY (not in the game; the approved pixel
# Lizardmen in the game, tow_redraw_lz.py, are untouched). The looks chosen before carry over: iguana Lizard,
# lime Geckos with an orange fin, crocodile Crocodilians. Shared weapons (tow_redraw_emp.figure).
#
#   python3 tools/art/tow_redraw_lz_token.py svg | svgbig ; tools/art/token-svg/shot.sh <dir> <h> ; preview | preview2
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, legs, torso, haft, sword, spear, chain, INK, GOLD, BRASS, RED,
                           METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_svg4 import belt
from tow_token_lib import Sheet
from tow_humans import Human, BLACKC, STEEL, limb3
import tow_redraw_emp as EMP
from tow_redraw_emp import figure, big_preview
from tow_woc_big import Big, embed, fresh, four_legs, dragon_head
from tow_redraw_de import cold_one

PX = 10
IGUANA = pal('#4a8a6a', '#22483a', '#86c4a4')
IGB = pal('#3a6aa8', '#1a3462', '#7aa2de')
GECKO = pal('#9ccc3e', '#5a8a1a', '#d4f07a')
FIN = pal('#e8782a', '#9a3a0a', '#ffb070')
KROX = pal('#5a7a4a', '#2e4426', '#8aaa78')
JADEG = pal('#3a9a8a', '#1a4e46', '#7ad0c2')
TPL = pal('#d8b040', '#8a6a14', '#fff0a0')
BELLY = pal('#d8d0a0', '#988e60', '#f4eccc')


class Lizard(Human):
    """kind: lizard | gecko | krox | guard."""
    def __init__(self, kind='lizard', scale=IGUANA, crest=FIN, plate=None, big=1.0):
        super().__init__(scale, BELLY, plate=plate, hat='none', skin=scale, slim=big)
        self.kind, self.scale, self.crest, self.big = kind, scale, crest, big
        self.up = self.fore = self.hand = scale
        self.gaunt = plate
        self.aw = (40 * big, 32 * big, 26 * big)
        self.fr = 17 * big
        self.shield_face, self.shield_rim = (pal('#c8a050', '#806020', '#f0d090'), GOLD) if kind != 'gecko' else (pal('#a8783a', '#5a3a14', '#d8a868'), WOOD)
        self.flag = (JADEG, None)

    def body(self, a):
        k = self.big
        a.tube([(200, 214), (216, 136), (196, 64)], 30 * k, self.scale['b'], self.scale['d'], self.scale['l'], smoothc=True)   # the tail, behind (up here; the head covers its root)
        if not self.nolegs:
            legs(a, (176, 268), (224, 268), self.scale, self.scale, hipL=(182, 236), hipR=(218, 236), w=30 * k)
        torso(a, 200, 210, 70 * k, 56 * k, self.scale)
        a.blob(ell(200, 224, 40 * k, 30 * k, 12), BELLY['b'], BELLY['d'], BELLY['l'], ink=3)
        if self.plate:
            a.blob([(200 - 54 * k, 196), (200 + 54 * k, 196), (200 + 46 * k, 248), (200, 258, 1), (200 - 46 * k, 248)], self.plate['b'], self.plate['d'], self.plate['l'])
        for x in (176, 200, 224):   # a row of dorsal scutes
            a.dot(x, 196, 4 * k, self.scale['d'])

    def top(self, a):
        k = self.big
        for s in (-1, 1):
            a.blob(ell(200 + s * 60 * k, 190, 26 * k, 22 * k, 12), self.scale['b'], self.scale['d'], self.scale['l'])
            if self.plate:
                a.blob(ell(200 + s * 62 * k, 188, 22 * k, 18 * k, 12), self.plate['b'], self.plate['d'], self.plate['l'])
        x, y, r = 200, 184, 32 * k
        # the crest fin running back over the head
        a.blob([(x - 8, y + r * 0.2), (x - r * 0.4, y - r * 0.6), (x, y - r * 1.5, 1), (x + r * 0.4, y - r * 0.6), (x + 8, y + r * 0.2)], self.crest['b'], self.crest['d'], self.crest['l'])
        if self.kind == 'krox':   # a long crocodile snout
            a.blob([(x - r * 0.6, y + r * 0.1), (x + r * 0.6, y + r * 0.1), (x + r * 0.42, y + r * 1.9), (x, y + r * 2.1, 1), (x - r * 0.42, y + r * 1.9)], self.scale['b'], self.scale['d'], self.scale['l'])
            for s in (-1, 1):
                for t in range(5):
                    a.blob([(x + s * r * 0.42, y + r * (0.6 + t * 0.28)), (x + s * r * 0.58, y + r * (0.7 + t * 0.28), 1), (x + s * r * 0.42, y + r * (0.8 + t * 0.28))], BONE['l'], BONE['d'], None, sharp=True, ink=2)
        else:
            snout = 1.25 if self.kind != 'gecko' else 1.0
            a.blob([(x - r * 0.6, y + r * 0.1), (x + r * 0.6, y + r * 0.1), (x + r * 0.45, y + r * snout), (x, y + r * (snout + 0.2), 1), (x - r * 0.45, y + r * snout)],
                   self.scale['b'], self.scale['d'], self.scale['l'])
        a.blob(ell(x, y, r * 0.78, r * 0.7, 14), self.scale['b'], self.scale['d'], self.scale['l'])
        for s in (-1, 1):
            a.dot(x + s * r * 0.52, y + r * 0.25, r * 0.13, '#ffd23a', ink=2)
            a.dot(x + s * r * 0.52, y + r * 0.25, r * 0.05, INK)
        if self.kind == 'guard':
            a.blob(ell(x, y - r * 0.1, r * 0.8, r * 0.6, 12), TPL['b'], TPL['d'], TPL['l'], ink=4)


SHEET = Sheet(os.path.join(HERE, 'token-lz'))
SHEET2 = Sheet(os.path.join(HERE, 'token-lz-big'))
SAUR = [Lizard('lizard', IGUANA, FIN), Lizard('lizard', IGB, FIN), Lizard('lizard', IGUANA, pal('#c8302a', '#7a1010', '#f07060'))]
GUARD = [Lizard('guard', JADEG, TPL, plate=TPL, big=1.05), Lizard('guard', IGB, TPL, plate=TPL, big=1.05)]
GECKOS = [Lizard('gecko', GECKO, FIN, big=0.82), Lizard('gecko', pal('#5ab0c8', '#2a6a7a', '#9ae0f0'), FIN, big=0.82), Lizard('gecko', GECKO, pal('#c8302a', '#7a1010', '#f07060'), big=0.82)]
CHAM = [Lizard('gecko', pal('#6a8a5a', '#3a4e30', '#9aba88'), pal('#8a6a9a', '#4a3a5a', '#baa0ca'), big=0.82)]
KROXL = [Lizard('krox', KROX, FIN, big=1.0)]


def fam(base, looks, kits, size=(25, 25)):
    for weapon, sh, suf in kits:
        k = base + suf
        SHEET.add(k, figure(looks[0], weapon, sh), size)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', figure(L, weapon, sh), size)


fam('tow-lz-lizard', SAUR, [('spear', 1, '-spear-shield'), ('hammer', 1, ''), ('spear', 0, '-spear'), ('hammer', 0, '-hand')])
fam('tow-lz-guard', GUARD, [('halberd', 0, ''), ('halberd', 1, '-halberd-shield')])
fam('tow-lz-gecko', GECKOS, [('spear', 1, ''), ('pistols', 0, '-ranged')])
fam('tow-lz-chameleon', CHAM, [('pistols', 0, '')])
for base, looks, w in (('tow-lz-lizard', SAUR, 'spear'), ('tow-lz-guard', GUARD, 'halberd'), ('tow-lz-gecko', GECKOS, 'spear')):
    for role in ('champion', 'standard', 'musician'):
        SHEET.add(f'{base}-{role}', figure(looks[0], 'hammer' if role == 'champion' else w, role == 'champion', role), (25, 25))
OLD = Lizard('lizard', IGB, pal('#c8302a', '#7a1010', '#f07060'), plate=GOLD, big=1.12)
for weapon, sh, suf in (('hammer', 1, ''), ('great', 0, '-great'), ('halberd', 0, '-halberd'), ('spear', 1, '-spear-shield'), ('paired', 0, '-paired')):
    SHEET.add('tow-lz-oldblood' + suf, figure(OLD, weapon, sh), (25, 25))
SHEET.add('tow-lz-gecko-priest', figure(Lizard('gecko', GECKO, pal('#3a6ac8', '#1a3474', '#82aaf0'), big=0.85), 'staff'), (25, 25))


def crocodilian():
    a = Big(640, 640)
    a.shadow(320, 340, 230, 200)
    f = figure(KROXL[0], 'greataxe', False)()
    embed(a, f, 320, 330, 200, 220, 1.5, drop_shadow=True)
    return a


def toad():
    """The Toad on its palanquin: a great frog-like mage on a floating stone throne."""
    a = Big(640, 640)
    cx = 320
    a.shadow(cx, 340, 240, 220)
    a.blob([(cx - 200, 180), (cx + 200, 180), (cx + 220, 460), (cx - 220, 460)], TPL['b'], TPL['d'], TPL['l'], sharp=True)
    a.blob([(cx - 170, 210), (cx + 170, 210), (cx + 186, 430), (cx - 186, 430)], JADEG['b'], JADEG['d'], JADEG['l'], sharp=True, ink=3)
    SL = pal('#7ab0b8', '#3a6a72', '#b4e0e6')
    a.blob(ell(cx, 330, 130, 110, 16), SL['b'], SL['d'], SL['l'])
    for s in (-1, 1):
        a.blob(ell(cx + s * 130, 380, 40, 30), SL['b'], SL['d'], None, ink=4)
    a.blob(ell(cx, 400, 90, 60, 14), SL['b'], SL['d'], SL['l'])
    for s in (-1, 1):
        a.dot(cx + s * 50, 380, 14, '#ffd23a', ink=3); a.dot(cx + s * 50, 380, 6, INK)
    a.blob([(cx - 60, 270), (cx, 220, 1), (cx + 60, 270)], TPL['b'], TPL['d'], None, ink=4)   # a gold headdress
    return a


def swarm():
    a = Big(640, 640)
    a.shadow(320, 330, 230, 210)
    SN = pal('#c8302a', '#7a1010', '#f07060')
    for i in range(7):   # snakes and lizards in a heap
        ang = math.radians(i * 52)
        cx, cy = 320 + math.cos(ang) * 120, 330 + math.sin(ang) * 110
        a.tube([(cx - 60, cy), (cx - 20, cy - 30), (cx + 20, cy + 20), (cx + 60, cy - 10)], 18, [SN, GECKO, IGB][i % 3]['b'], [SN, GECKO, IGB][i % 3]['d'], [SN, GECKO, IGB][i % 3]['l'], smoothc=True)
    for x, y in ((280, 300), (360, 360), (320, 260)):
        a.blob(ell(x, y, 20, 12), BLACKC['b'], BLACKC['d'], None, ink=3)   # big beetles
    return a


SHEET.add('tow-lz-krox', lambda: crocodilian(), (40, 40), 1.6, (640, 640))
SHEET.add('tow-lz-toad', lambda: toad(), (40, 40), 1.6, (640, 640))
SHEET.add('tow-lz-jungle-swarm', lambda: swarm(), (40, 40), 1.6, (640, 640))


# ---------------------------------------------------------------- big (10 px per mm)
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def on_it(a, B, weapon, shield, role, cx, cy, k=1.0):
    B.nolegs = True
    f = figure(B, weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


def cold_one_rider(role=None, look=0):
    def draw():
        a = Big(480, 960)
        a.shadow(240, 500, 108, 300)
        cold_one(a, 240, 60, 1.15)
        on_it(a, SAUR[look % 3], 'spear', True, role, 240, 500, 1.0)
        return a
    return draw


def flyer(kind='glider'):
    def draw():
        a = Big(800, 800)
        cx = 400
        a.shadow(cx, 420, 300, 200)
        P = pal('#a85a3a', '#5a2a14', '#d88a6a') if kind == 'glider' else pal('#6a8a3a', '#344a1a', '#9aba6a')
        for s in (-1, 1):   # broad leathery wings
            a.blob([(cx + s * 40, 360), (cx + s * 200, 250), (cx + s * 380, 300, 1), (cx + s * 300, 380), (cx + s * 340, 460, 1), (cx + s * 160, 460), (cx + s * 50, 470)],
                   P['b'], P['d'], P['l'])
        a.blob(ell(cx, 420, 60, 120, 14), P['b'], P['d'], P['l'])
        a.blob([(cx - 30, 520), (cx + 30, 520), (cx + 14, 640), (cx, 700, 1), (cx - 14, 640)], P['b'], P['d'], P['l'])   # the long beak
        a.blob([(cx - 14, 520), (cx, 420, 1), (cx + 14, 520)], FIN['b'], FIN['d'], None)   # the head crest, back
        on_it(a, GECKOS[0], 'spear' if kind == 'ripper' else 'pistols', False, None, cx, 420, 0.9)
        return a
    return draw


def hornback(ancient=False):
    """60 x 100 mm x 1.3 = 780 x 1300: a huge horned, frilled beast, a howdah of geckos on its back."""
    def draw():
        a = Big(780, 1300)
        cx = 390
        a.shadow(cx, 680, 300, 520)
        S = pal('#7a8a5a', '#3e4a2a', '#aabc88') if not ancient else pal('#8a7a6a', '#4a3e34', '#bcaa98')
        a.tube([(cx, 500), (cx + 50, 340), (cx - 30, 220), (cx + 20, 120)], 70, S['b'], S['d'], S['l'], smoothc=True)
        four_legs(a, cx, S, BONE, front=520, back=880)
        a.blob(ell(cx, 700, 230, 290, 18), S['b'], S['d'], S['l'])
        for y in range(450, 960, 60):
            a.blob([(cx - 14, y), (cx, y - 44, 1), (cx + 14, y)], FIN['b'], FIN['d'], None, sharp=True, ink=3)
        a.blob(ell(cx, 1010, 230, 120, 18), FIN['b'], FIN['d'], FIN['l'])   # the great frill
        a.blob(ell(cx, 1060, 130, 110, 16), S['b'], S['d'], S['l'])
        for s in (-1, 1):   # the great horns forward
            a.blob([(cx + s * 50, 1100), (cx + s * 70, 1240, 1), (cx + s * 90, 1100)], BONE['b'], BONE['d'], BONE['l'])
        a.blob([(cx - 20, 1140), (cx, 1220, 1), (cx + 20, 1140)], BONE['b'], BONE['d'], BONE['l'])
        a.blob([(cx - 170, 560), (cx + 170, 560), (cx + 170, 840), (cx - 170, 840)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)   # the howdah
        if ancient:   # the Engine of the Gods: a gold sun-disc engine
            a.blob(ell(cx, 700, 110, 110), TPL['b'], TPL['d'], TPL['l'])
            a.blob(ell(cx, 700, 60, 60), '#7ad0ff', '#2a7ab0', '#e0f6ff')
        else:
            a.tube([(cx, 620), (cx, 880)], 36, WOOD['l'], WOOD['d'], WOOD['b'])   # the giant blowpipe
        for x0, y0 in ((cx - 100, 620), (cx + 100, 620), (cx - 100, 790), (cx + 100, 790)):
            on_it(a, GECKOS[(x0 + y0) % 3], 'spear', False, None, x0, y0, 0.85)
        return a
    return draw


def shellback(engine='ark'):
    """60 x 100 mm x 1.3 = 780 x 1300 (a redraw of the Shellback). A squat armoured
    beast: a domed shell of bony scutes ringed with spikes, a heavy tail ending in a spiked club, short splayed legs,
    a broad low beaked head; on its back the Ark of Snakelord (a gold chest with serpents) or the Solar Engine (Lizardmen p.14: Ark of
    Snakelord as standard, may replace it with a Solar Engine, +15 points), two geckos."""
    def draw():
        a = Big(780, 1300)
        cx = 390
        a.shadow(cx, 680, 320, 540)
        S = pal('#7a7a5e', '#3e3e2c', '#a8a88c')
        SC = pal('#a89a6e', '#5e5434', '#d4c8a0')   # the scutes, bone-pale
        # the tail and its spiked club
        a.tube([(cx, 480), (cx + 30, 360), (cx - 10, 240), (cx + 10, 170)], 80, S['b'], S['d'], S['l'], smoothc=True)
        for t, (x0, y0) in enumerate(((cx + 24, 380), (cx - 2, 290))):
            for sg in (-1, 1):
                a.blob([(x0 + sg * 30, y0 - 12), (x0 + sg * 70, y0, 1), (x0 + sg * 30, y0 + 12)], SC['b'], SC['d'], None, sharp=True, ink=3)
        a.blob(ell(cx + 10, 150, 80, 64, 14), SC['b'], SC['d'], SC['l'])
        for i in range(6):
            th = math.radians(180 + i * 36)
            a.blob([(cx + 10 + math.cos(th - 0.2) * 70, 150 + math.sin(th - 0.2) * 56), (cx + 10 + math.cos(th) * 118, 150 + math.sin(th) * 92, 1),
                    (cx + 10 + math.cos(th + 0.2) * 70, 150 + math.sin(th + 0.2) * 56)], SC['l'], SC['d'], None, sharp=True, ink=3)
        # short thick splayed legs with blunt claws
        for hip, paw in (((cx - 200, 520), (cx - 290, 470)), ((cx + 200, 520), (cx + 290, 470)), ((cx - 200, 880), (cx - 300, 950)), ((cx + 200, 880), (cx + 300, 950))):
            limb(a, hip, paw, 96, 74, S)
            d = unit(V(hip, paw)); n = perp(d)
            for kk in (-1, 0, 1):
                b = add(add(paw, d, 30), n, kk * 22)
                a.blob([add(b, n, -9), (*add(add(b, d, 26), n, kk * 6), 1), add(b, n, 9)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
        # the shell: a spiked rim, then rows of scutes
        rim = []
        for i in range(28):
            th = 2 * math.pi * i / 28
            r = 1.0 if i % 2 else 1.1
            rim.append((cx + math.cos(th) * 270 * r, 700 + math.sin(th) * 360 * r, 0 if i % 2 else 1))
        a.blob(rim, SC['d'], '#2e2818', None, sharp=True)
        a.blob(ell(cx, 700, 262, 350, 24), S['b'], S['d'], S['l'])
        for row, (ry, n_, w) in enumerate(((420, 3, 70), (540, 5, 80), (680, 5, 86), (820, 5, 80), (950, 3, 70))):
            for i in range(n_):
                x0 = cx + (i - (n_ - 1) / 2) * w * 1.18
                hexp = [(x0 + math.cos(math.radians(30 + 60 * j)) * w * 0.55, ry + math.sin(math.radians(30 + 60 * j)) * w * 0.5) for j in range(6)]
                a.blob(hexp, SC['b'], SC['d'], SC['l'], sharp=True, ink=4)
                a.dot(x0, ry, 8, SC['l'], ink=2)
        # the head: broad, low, a horny beak and small eyes
        a.blob(ell(cx, 1060, 140, 70, 14), S['b'], S['d'], S['l'])   # the neck under the shell's lip
        a.blob(ell(cx, 1120, 120, 96, 16), S['b'], S['d'], S['l'])
        for sg in (-1, 1):
            a.blob([(cx + sg * 90, 1080), (cx + sg * 150, 1060, 1), (cx + sg * 110, 1120)], SC['b'], SC['d'], None, sharp=True, ink=3)   # cheek spikes
            a.dot(cx + sg * 56, 1110, 10, '#ffb02a', ink=3)
        a.blob([(cx - 70, 1170), (cx + 70, 1170), (cx + 40, 1220), (cx, 1236, 1), (cx - 40, 1220)], BONE['b'], BONE['d'], BONE['l'])   # the beak
        # the howdah and what it carries
        a.blob([(cx - 150, 560), (cx + 150, 560), (cx + 150, 840), (cx - 150, 840)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
        for sg in (-1, 1):
            chain(a, [(cx + sg * 150, 600), (cx + sg * 250, 560)], METAL, 6)
            chain(a, [(cx + sg * 150, 800), (cx + sg * 250, 840)], METAL, 6)
        if engine == 'ark':   # the Ark of Snakelord: a gold chest, serpents writhing out of its open lid
            a.blob([(cx - 100, 600), (cx + 100, 600), (cx + 100, 760), (cx - 100, 760)], TPL['b'], TPL['d'], TPL['l'], sharp=True)
            a.blob([(cx - 80, 620), (cx + 80, 620), (cx + 80, 740), (cx - 80, 740)], '#1a2a10', '#000', None, sharp=True, ink=4)
            for i, (x0, y0, col) in enumerate(((cx - 40, 650, '#4ab04a'), (cx + 30, 700, '#c8302a'), (cx - 10, 720, '#3a8ac8'), (cx + 50, 640, '#e8c02a'))):
                a.tube([(x0, y0), (x0 + 30, y0 - 20), (x0 + 10, y0 - 50), (x0 + 40, y0 - 70)], 14, col, '#1a1a10', None, smoothc=True)
            for sg in (-1, 1):
                a.blob(ell(cx + sg * 100, 600, 18, 18), TPL['b'], TPL['d'], TPL['l'], ink=3)
                a.blob(ell(cx + sg * 100, 760, 18, 18), TPL['b'], TPL['d'], TPL['l'], ink=3)
        else:   # the Solar Engine: a gold frame holding a blazing sunstone
            a.blob(ell(cx, 680, 110, 110, 16), TPL['b'], TPL['d'], TPL['l'])
            for i in range(12):
                th = 2 * math.pi * i / 12
                a.blob([(cx + math.cos(th - 0.12) * 100, 680 + math.sin(th - 0.12) * 100), (cx + math.cos(th) * 140, 680 + math.sin(th) * 140, 1),
                        (cx + math.cos(th + 0.12) * 100, 680 + math.sin(th + 0.12) * 100)], TPL['l'], TPL['d'], None, sharp=True, ink=3)
            a.blob(ell(cx, 680, 60, 60, 14), '#7ad0ff', '#2a7ab0', '#e0f6ff')
        for x0, y0 in ((cx - 100, 820), (cx + 100, 820)):
            on_it(a, GECKOS[(x0 // 100) % 3], 'spear', False, None, x0, y0, 0.8)
        return a
    return draw


def pack(kind='salamander'):
    def draw():
        a = Big(640, 640)
        cx = 320
        a.shadow(cx, 340, 240, 200)
        P = pal('#c84a2a', '#7a1a0a', '#f08a5a') if kind == 'salamander' else pal('#5a7aa8', '#2a3a62', '#8aaad8')
        a.tube([(cx, 300), (cx + 40, 200), (cx - 10, 110)], 34, P['b'], P['d'], P['l'], smoothc=True)
        four_legs(a, cx, P, BONE, front=280, back=420) if False else None
        for hip, paw in (((cx - 50, 300), (cx - 110, 250)), ((cx + 50, 300), (cx + 110, 250)), ((cx - 50, 440), (cx - 110, 500)), ((cx + 50, 440), (cx + 110, 500))):
            limb(a, hip, paw, 40, 28, P)
        a.blob(ell(cx, 370, 80, 130, 14), P['b'], P['d'], P['l'])
        if kind == 'spineback':
            for y in range(270, 470, 30):
                for s in (-1, 1):
                    a.blob([(cx + s * 50, y), (cx + s * 96, y - 20, 1), (cx + s * 56, y + 14)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
        dragon_head(a, (cx, 520), (0, 1), P, size=0.55, flame=pal('#ff7a1a', '#c0300a', '#ffe08a') if kind == 'salamander' else None)
        on_it(a, GECKOS[0], 'spear', False, None, cx - 170, 230, 0.75)
        return a
    return draw


def great carnivore():
    a = Big(780, 1300)
    cx = 390
    a.shadow(cx, 680, 300, 520)
    C = pal('#8a3a2a', '#4a1a10', '#c06a5a')
    a.tube([(cx, 520), (cx + 60, 360), (cx - 30, 220), (cx + 30, 100)], 70, C['b'], C['d'], C['l'], smoothc=True)
    for hip, paw in (((cx - 110, 700), (cx - 180, 800)), ((cx + 110, 700), (cx + 180, 800))):
        limb(a, hip, paw, 100, 70, C)
        d = unit(V(hip, paw)); n = perp(d)
        for kk in (-1, 0, 1):
            base = add(add(paw, d, 30), n, kk * 22)
            a.blob([add(base, n, -9), (*add(add(base, d, 40), n, kk * 8), 1), add(base, n, 9)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    a.blob(ell(cx, 700, 180, 260, 16), C['b'], C['d'], C['l'])
    for s in (-1, 1):   # tiny forearms
        limb(a, (cx + s * 80, 880), (cx + s * 110, 940), 34, 24, C)
    a.blob([(cx - 110, 950), (cx + 110, 950), (cx + 100, 1130), (cx, 1220, 1), (cx - 100, 1130)], C['b'], C['d'], C['l'])
    for s in (-1, 1):
        for t in range(6):
            a.blob([(cx + s * 96, 1020 + t * 30), (cx + s * 116, 1032 + t * 30, 1), (cx + s * 96, 1044 + t * 30)], BONE['l'], BONE['d'], None, sharp=True, ink=3)
        a.dot(cx + s * 60, 1000, 12, '#ffd23a', ink=3)
    on_it(a, OLD, 'hammer', True, 'champion', cx, 640, 1.1)
    return a


BIG = {}
for role in (None, 'champion', 'standard', 'musician'):
    BIG['tow-lz-coldone' + (f'-{role}' if role else '')] = (cold_one_rider(role), (30, 60), 1.6)
BIG.update({'tow-lz-glider': (flyer('glider'), (50, 50), 1.6), 'tow-lz-ripper-flyer': (flyer('ripper'), (50, 50), 1.6),
            'tow-lz-hornback': (hornback(False), (60, 100), 1.3), 'tow-lz-ancient-hornback': (hornback(True), (60, 100), 1.3),
            'tow-lz-shellback': (shellback('ark'), (60, 100), 1.3), 'tow-lz-shellback-solar': (shellback('solar'), (60, 100), 1.3), 'tow-lz-salamander': (pack('salamander'), (40, 40), 1.6),
            'tow-lz-spineback': (pack('spineback'), (40, 40), 1.6), 'tow-lz-great-carnivore': (lambda: great carnivore(), (60, 100), 1.3)})
BIGV = {'tow-lz-coldone': [cold_one_rider(None, i) for i in (1, 2)]}
for k, (fn, base, ov) in BIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))
    for j, vf in enumerate(BIGV.get(k, []), 1):
        SHEET2.add(f'{k}#v{j}', vf, base, ov, canvas(base, ov))


def preview():
    EMP.SHEET, keep = SHEET, EMP.SHEET
    CMD = lambda p: [f'tow-lz-{p}-champion', f'tow-lz-{p}-standard', f'tow-lz-{p}-musician']
    EMP.REGIMENTS, keep_r = [(CMD('lizard'), 'tow-lz-lizard-spear-shield'), (CMD('guard'), 'tow-lz-guard'), (CMD('gecko'), 'tow-lz-gecko')], EMP.REGIMENTS
    EMP.preview('Lizardmen tokens, round 1 (on foot) — PREVIEW (the pixel Lizardmen stay in the game)', 'tow-redraw-lz-kits.png',
                [('LIZARD WARRIORS (iguana looks)', lambda k: 'lizard' in k), ('TEMPLE GUARD', lambda k: 'guard' in k),
                 ('GECKOS, CHAMELEONS', lambda k: 'gecko' in k and 'priest' not in k or 'chameleon' in k),
                 ('OLDBLOOD (5 kits), GECKO PRIEST, CROCODILIAN, TOAD, JUNGLE SWARM', lambda k: True)])
    EMP.SHEET, EMP.REGIMENTS = keep, keep_r


# --- NEW ART (no-picture units): Raptor / Horned One / Thunder Raptor riders, Runeback, Cave Drake, Feathered Serpent ---
def biped(a, cx, cy, k, P, crest=FIN, horn=False, spikes=False, belly=BELLY):
    """A running two-legged lizard from above, head DOWN: tail behind (up), two clawed legs, a barrel body, a neck and a beaked head."""
    x = lambda v: cx + v * k
    y = lambda v: cy + v * k
    a.tube([(x(0), y(-40)), (x(34), y(-170)), (x(-22), y(-280)), (x(10), y(-350))], 54 * k, P['b'], P['d'], P['l'], smoothc=True)
    for s in (-1, 1):
        limb(a, (x(s * 60), y(10)), (x(s * 96), y(150)), 64 * k, 44 * k, P)
        px, py = x(s * 96), y(150)
        for t in (-1, 0, 1):
            a.blob([(px + (t * 14 - 6) * k, py + 14 * k), (px + t * 18 * k, py + 54 * k, 1), (px + (t * 14 + 6) * k, py + 14 * k)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    a.blob(ell(x(0), y(0), 96 * k, 140 * k, 16), P['b'], P['d'], P['l'])
    a.blob(ell(x(0), y(20), 50 * k, 100 * k, 14), belly['b'], belly['d'], belly['l'], ink=3)
    for yy in range(-110, 120, 44):   # a ridge of crest feathers / scutes down the back
        a.blob([(x(-8), y(yy)), (x(0), y(yy - 30), 1), (x(8), y(yy))], crest['b'], crest['d'], None, sharp=True, ink=3)
    if spikes:
        for s in (-1, 1):
            for yy in (-90, -30, 30):
                a.blob([(x(s * 86), y(yy)), (x(s * 128), y(yy - 14), 1), (x(s * 90), y(yy + 20))], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    a.tube([(x(0), y(100)), (x(0), y(210))], 56 * k, P['b'], P['d'], P['l'], smoothc=True)   # the neck
    a.blob(ell(x(0), y(246), 52 * k, 46 * k, 14), P['b'], P['d'], P['l'])
    a.blob([(x(-32), y(262)), (x(32), y(262)), (x(24), y(322)), (x(0), y(346), 1), (x(-24), y(322))], P['b'], P['d'], P['l'])   # the snout
    a.blob([(x(-14), y(332)), (x(0), y(362), 1), (x(14), y(332))], BONE['b'], BONE['d'], None, sharp=True, ink=3)   # the beak tip
    a.blob([(x(-12), y(206)), (x(0), y(150), 1), (x(12), y(206))], crest['b'], crest['d'], crest['l'])   # the head fin
    if horn:
        for s in (-1, 1):
            a.blob([(x(s * 26), y(250)), (x(s * 44), y(190), 1), (x(s * 12), y(236))], BONE['b'], BONE['d'], BONE['l'], sharp=True, ink=3)
        a.blob([(x(-8), y(300)), (x(0), y(270), 1), (x(8), y(300))], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    for s in (-1, 1):
        a.dot(x(s * 34), y(250), 7 * k, '#ffd23a', ink=2)
        a.dot(x(s * 34), y(250), 3 * k, INK)


RAPTOR = pal('#8a5aa8', '#442a58', '#bc8ad8')
HORNP = pal('#3a8aa8', '#1a4a62', '#7ac0dc')
AGGP = pal('#a8523a', '#582414', '#d8866a')


def raptor(horned=False, look=0):
    def draw():
        a = Big(480, 960)
        a.shadow(240, 470, 140, 330)
        P = (HORNP if horned else [RAPTOR, pal('#c8742a', '#6a3a10', '#f0a860')][look % 2])
        biped(a, 240, 440, 0.95, P, crest=GECKOS[look % 3].crest, horn=horned)
        on_it(a, GECKOS[(look + (1 if horned else 0)) % 3], 'spear', False, None, 240, 410, 1.0)
        return a
    return draw


def thunder raptor():
    a = Big(650, 975)
    a.shadow(325, 490, 220, 400)
    biped(a, 325, 500, 1.2, AGGP, crest=FIN, spikes=True)
    on_it(a, SAUR[0], 'spear', True, None, 325, 470, 1.15)
    return a


def runeback():
    """50 x 100 mm x 1.3: a vast four-legged lizard, armour plates down its back, a gecko crew on a platform."""
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 240, 520)
    S = pal('#5a8a7a', '#2a4e44', '#8ac0ae')
    a.tube([(cx, 520), (cx + 60, 360), (cx - 40, 230), (cx + 20, 120)], 80, S['b'], S['d'], S['l'], smoothc=True)
    four_legs(a, cx, S, BONE, front=520, back=900)
    a.blob(ell(cx, 710, 200, 310, 18), S['b'], S['d'], S['l'])
    for y in range(470, 960, 56):   # bony armour plates
        a.blob(ell(cx, y, 150, 22, 12), BONE['b'], BONE['d'], BONE['l'], ink=3)
    a.tube([(cx, 960), (cx - 16, 1040), (cx, 1100)], 90, S['b'], S['d'], S['l'], smoothc=True)
    a.blob(ell(cx, 1130, 70, 60, 14), S['b'], S['d'], S['l'])
    a.blob([(cx - 34, 1160), (cx + 34, 1160), (cx + 22, 1230), (cx, 1256, 1), (cx - 22, 1230)], S['b'], S['d'], S['l'])
    for s in (-1, 1):
        a.dot(cx + s * 40, 1126, 9, '#ffd23a', ink=2)
        a.blob([(cx + s * 50, 1090), (cx + s * 90, 1040, 1), (cx + s * 40, 1110)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    a.blob([(cx - 130, 600), (cx + 130, 600), (cx + 130, 820), (cx - 130, 820)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
    a.blob(ell(cx, 710, 60, 60), TPL['b'], TPL['d'], TPL['l'])
    for x0, y0 in ((cx - 70, 650), (cx + 70, 650), (cx, 780)):
        on_it(a, GECKOS[(x0 + y0) % 3], 'spear', False, None, x0, y0, 0.8)
    return a


def cave drake():
    """50 x 100 mm x 1.3: a squat swamp predator: splayed legs, a huge flat head with a wide mouth and a frill, an oracle gecko on its back."""
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 250, 500)
    S = pal('#4a7a3a', '#243e1a', '#7aae66')
    a.tube([(cx, 560), (cx - 40, 400), (cx + 30, 260), (cx - 10, 130)], 90, S['b'], S['d'], S['l'], smoothc=True)
    for hip, paw in (((cx - 110, 620), (cx - 230, 560)), ((cx + 110, 620), (cx + 230, 560)), ((cx - 110, 900), (cx - 230, 980)), ((cx + 110, 900), (cx + 230, 980))):
        limb(a, hip, paw, 80, 56, S)
        a.blob(ell(paw[0], paw[1], 46, 30, 10), S['b'], S['d'], S['l'], ink=4)
    a.blob(ell(cx, 760, 170, 280, 18), S['b'], S['d'], S['l'])
    for i in range(14):   # warty spots
        a.dot(cx - 100 + (i * 53) % 200, 520 + (i * 37) % 480, 9, S['d'])
    a.blob(ell(cx, 1010, 230, 150, 18), FIN['b'], FIN['d'], FIN['l'])   # the frill
    a.blob(ell(cx, 1080, 150, 130, 16), S['b'], S['d'], S['l'])
    a.blob([(cx - 140, 1110), (cx + 140, 1110), (cx + 110, 1250), (cx, 1280, 1), (cx - 110, 1250)], '#3a0a0e', '#1a0406', None)   # the wide mouth
    for i in range(9):
        xx = cx - 100 + i * 25
        a.blob([(xx - 6, 1116), (xx, 1150, 1), (xx + 6, 1116)], BONE['l'], BONE['d'], None, sharp=True, ink=3)
    for s in (-1, 1):
        a.dot(cx + s * 80, 1040, 16, '#ffd23a', ink=3)
        a.dot(cx + s * 80, 1040, 6, INK)
    on_it(a, Lizard('gecko', pal('#5ab0c8', '#2a6a7a', '#9ae0f0'), FIN, big=0.85), 'staff', False, None, cx, 700, 1.1)
    return a


def feathered serpent():
    """50 x 100 mm x 1.3: a feathered serpent in flight: a coiling body, broad feathered wings, a crested head."""
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 280, 480)
    C = pal('#2a9a8a', '#124e46', '#6ad0c2')
    FE = pal('#e8782a', '#9a3a0a', '#ffb070')
    a.tube([(cx + 20, 120), (cx - 90, 260), (cx + 90, 420), (cx - 70, 600), (cx + 50, 760), (cx, 900)], 70, C['b'], C['d'], C['l'], smoothc=True)
    for s in (-1, 1):
        pts = [(cx + s * 40, 640), (cx + s * 150, 560), (cx + s * 270, 500, 1), (cx + s * 250, 590), (cx + s * 310, 640, 1), (cx + s * 240, 690),
               (cx + s * 290, 770, 1), (cx + s * 170, 760), (cx + s * 50, 780)]
        a.blob(pts, FE['b'], FE['d'], FE['l'])
        for i in range(6):
            a.line([(cx + s * (70 + i * 38), 620 + i * 10), (cx + s * (90 + i * 36), 750)], 5, FE['d'])
        for i in range(4):
            a.blob(ell(cx + s * (110 + i * 50), 580 + i * 8, 20, 36, 8, 12 * s), TPL['b'], TPL['d'], TPL['l'], ink=3)
    a.tube([(cx, 900), (cx, 990)], 78, C['b'], C['d'], C['l'], smoothc=True)
    a.blob(ell(cx, 1030, 66, 60, 14), C['b'], C['d'], C['l'])
    a.blob([(cx - 30, 1060), (cx + 30, 1060), (cx + 20, 1130), (cx, 1160, 1), (cx - 20, 1130)], C['b'], C['d'], C['l'])
    for s in (-1, 1):
        a.blob([(cx + s * 40, 1010), (cx + s * 100, 940, 1), (cx + s * 50, 980)], FE['b'], FE['d'], FE['l'], sharp=True, ink=3)
        a.dot(cx + s * 34, 1050, 9, '#ffd23a', ink=2)
    a.blob([(cx - 14, 1010), (cx, 930, 1), (cx + 14, 1010)], TPL['b'], TPL['d'], TPL['l'])
    return a


BIG_NEW = {'tow-lz-raptor': (raptor(False, 0), (30, 60), 1.6), 'tow-lz-horned-one': (raptor(True, 1), (30, 60), 1.6),
           'tow-lz-thunder-raptor': (lambda: thunder raptor(), (50, 75), 1.3), 'tow-lz-runeback': (lambda: runeback(), (50, 100), 1.3),
           'tow-lz-cave-drake': (lambda: cave drake(), (50, 100), 1.3), 'tow-lz-feathered-serpent': (lambda: feathered serpent(), (50, 100), 1.3)}
BIGV_NEW = {'tow-lz-raptor': [raptor(False, 1)], 'tow-lz-horned-one': [raptor(True, 2)]}
for k, (fn, base, ov) in BIG_NEW.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))
    for j, vf in enumerate(BIGV_NEW.get(k, []), 1):
        SHEET2.add(f'{k}#v{j}', vf, base, ov, canvas(base, ov))


# ---------------------------------------------------------------- into the game:
# python3 tools/art/tow_redraw.py write lz
import tow_token_lib as _TL  # noqa: E402
ALIAS = {'tow-lz-guard': 'tow-lz-templeguard', 'tow-lz-guard-champion': 'tow-lz-templeguard-champion', 'tow-lz-guard-standard': 'tow-lz-templeguard-standard',
         'tow-lz-guard-musician': 'tow-lz-templeguard-musician', 'tow-lz-oldblood': 'tow-lz-saurushero', 'tow-lz-gecko-priest': ['tow-lz-skinkhero', 'tow-lz-skinkhero-blowpipe'],
         'tow-lz-hornback': 'tow-lz-beast', 'tow-lz-glider': 'tow-lz-flyer', 'tow-lz-lizard-spear': 'tow-lz-lizard-thrusting-spears', 'tow-lz-gecko-ranged': 'tow-lz-gecko-blowpipes'}   # drawn key -> the manifest picture it replaces, where the names differ
globals().update(_TL.wire_army('lz', [S_ for S_ in (globals().get('SHEET'), globals().get('SHEET2')) if S_], ALIAS))



if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'svg':
        SHEET.write_svg()
    elif cmd == 'svgbig':
        SHEET2.write_svg()
    elif cmd == 'preview':
        preview()
    elif cmd == 'preview2':
        big_preview(SHEET2, 'Lizardmen round 2 — Cold One Riders, Gliders, Ripper Flyers, Hornbacks, Shellback, Salamander and Spineback packs, Great Carnivore (PREVIEW)', 'tow-redraw-lz-big.png')
