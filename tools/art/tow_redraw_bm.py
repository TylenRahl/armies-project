# BEASTMEN BRAYHERDS as TOKENS — PREVIEW ONLY (one of the previews
# for every race, alphabetically after the High Elves). Goat-headed beastmen on the shared figure (tow_humans.Human, weapons tow_redraw_emp.figure): a furred
# body, ram horns out to the sides, a goat muzzle forward. Two sheets: on foot, and big.
#
#   python3 tools/art/tow_redraw_bm.py svg | svgbig ; tools/art/token-svg/shot.sh <dir> <h> ; preview | preview2
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, legs, torso, haft, axe_head, spear, round_shield, chain, INK,
                           GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_svg4 import RH, LH, skull, belt, great_axe_front
from tow_token_lib import Sheet
from tow_humans import Human, WHITE, BLACKC, STEEL
import tow_redraw_emp as EMP
from tow_redraw_emp import figure, big_preview
from tow_woc_big import Big, embed, horse, wings, dragon_head, fresh, four_legs, lion_head
import tow_og_big as OGB

PX = 10
BROWN = pal('#7a5434', '#43281a', '#a87c58')
DARK = pal('#4a3a30', '#221a14', '#7a6a5a')
GREYF = pal('#8a8076', '#4e463e', '#b8aea2')
BULL = pal('#6a3a26', '#38180e', '#9a6448')
MUZ = pal('#c8a888', '#86684e', '#ecd2b4')
HORN = pal('#d8ccaa', '#8e8260', '#fff6dc')
BLOOD = pal('#8a1a1a', '#4a0808', '#c04a3a')


class Beast(Human):
    """kind: gor | lesser beast | great beast | minotaur | shaman | lord."""
    def __init__(self, kind='gor', fur=BROWN, plate=None, horns='ram', big=1.0, cloth=None):
        super().__init__(fur, LEATH, plate=plate, hat='none', skin=fur, slim=1.0 * big)
        self.kind, self.fur, self.horns, self.big = kind, fur, horns, big
        self.up = self.fore = self.hand = fur
        self.gaunt = plate or LEATH
        self.aw = (42 * big, 34 * big, 26 * big)
        self.fr = 18 * big
        self.shield_face, self.shield_rim = (WOOD, IRON)
        self.cloak = cloth
        self.flag = (BLOOD, None)   # a plain blood-red banner (no cross)

    def body(self, a):
        w = 74 * self.big
        if not self.nolegs:   # goat legs, hooves
            legs(a, (178, 270), (222, 270), self.fur, BLACKC, hipL=(184, 236), hipR=(216, 236), w=28 * self.big)
        torso(a, 200, 210, w, 58 * self.big, self.fur)
        for x, y in ((170, 222), (230, 232), (200, 200)):   # shaggy fur tufts
            a.blob([(x - 10, y), (x, y - 14, 1), (x + 10, y), (x, y + 6)], self.fur['d'], '#1a0e08', None, ink=0)
        if self.plate:
            a.blob([(200 - w * 0.6, 196), (200 + w * 0.6, 196), (200 + w * 0.5, 250), (200, 260, 1), (200 - w * 0.5, 250)], self.plate['b'], self.plate['d'], self.plate['l'])
        a.blob([(200 - w * 0.55, 248), (200 + w * 0.55, 248), (200 + w * 0.4, 288), (200, 298, 1), (200 - w * 0.4, 288)], LEATH['b'], LEATH['d'], LEATH['l'])
        belt(a, 252, w * 0.8, LEATH, BRASS)

    def top(self, a):
        k = self.big
        for s in (-1, 1):   # shaggy shoulders
            a.blob(ell(200 + s * 64 * k, 190, 30 * k, 24 * k, 12), self.fur['b'], self.fur['d'], self.fur['l'])
            if self.plate:
                a.blob(ell(200 + s * 66 * k, 186, 26 * k, 20 * k, 12, s * 15), self.plate['b'], self.plate['d'], self.plate['l'])
        beast_head(a, (200, 184), 36 * k, self.fur, self.horns, bull=self.kind in ('minotaur',))


def beast_head(a, C, r, fur, horns='ram', bull=False):
    """A goat (or bull) head from above, muzzle forward (down), horns out to the sides."""
    x, y = C
    if horns == 'ram':   # thick ram horns curling out and forward
        for s in (-1, 1):
            a.tube([(x + s * r * 0.5, y - r * 0.4), (x + s * r * 1.2, y - r * 0.8), (x + s * r * 1.7, y - r * 0.1), (x + s * r * 1.35, y + r * 0.5), (x + s * r * 0.95, y + r * 0.15)],
                   r * 0.38, HORN['b'], HORN['d'], HORN['l'], smoothc=True)
    elif horns == 'long':   # long horns sweeping back
        for s in (-1, 1):
            a.blob([(x + s * r * 0.3, y - r * 0.2), (x + s * r * 0.9, y - r * 1.2), (x + s * r * 1.2, y - r * 2.2, 1), (x + s * r * 0.6, y - r * 1.1), (x + s * r * 0.1, y - r * 0.4)],
                   HORN['b'], HORN['d'], HORN['l'])
    elif horns == 'short':
        for s in (-1, 1):
            a.blob([(x + s * r * 0.3, y - r * 0.4), (x + s * r * 0.6, y - r * 1.0, 1), (x + s * r * 0.6, y - r * 0.3)], HORN['b'], HORN['d'], None, ink=4)
    elif horns == 'bull':   # wide horns out sideways, tips curving forward
        for s in (-1, 1):
            a.blob([(x + s * r * 0.6, y - r * 0.3), (x + s * r * 1.6, y - r * 0.5), (x + s * r * 2.1, y + r * 0.2, 1), (x + s * r * 1.5, y - r * 0.1), (x + s * r * 0.6, y + r * 0.2)],
                   HORN['b'], HORN['d'], HORN['l'])
    for s in (-1, 1):   # long ears out to the sides
        a.blob([(x + s * r * 0.6, y + r * 0.1), (x + s * r * 1.2, y + r * 0.3, 1), (x + s * r * 0.6, y + r * 0.45)], fur['b'], fur['d'], None, ink=4)
    if bull:
        a.blob(ell(x, y + r * 0.6, r * 0.8, r * 0.6, 12), MUZ['b'], MUZ['d'], MUZ['l'])
        a.blob(ell(x, y, r * 0.95, r * 0.85, 14), fur['b'], fur['d'], fur['l'])
        a.raw(f'<circle cx="{x}" cy="{y + r * 1.1:.1f}" r="{r * 0.25:.1f}" fill="none" stroke="{BRASS["b"]}" stroke-width="6"/>')
        for s in (-1, 1):
            a.dot(x + s * r * 0.25, y + r * 0.95, r * 0.08, '#2a1a10')
            a.dot(x + s * r * 0.45, y + r * 0.3, r * 0.1, '#ff3b1f')
        return
    a.blob([(x - r * 0.5, y + r * 0.2), (x + r * 0.5, y + r * 0.2), (x + r * 0.35, y + r * 1.0), (x, y + r * 1.2, 1), (x - r * 0.35, y + r * 1.0)], MUZ['b'], MUZ['d'], MUZ['l'])
    a.blob(ell(x, y - r * 0.05, r * 0.8, r * 0.75, 14), fur['b'], fur['d'], fur['l'])
    a.blob([(x - r * 0.2, y + r * 1.1), (x, y + r * 1.5, 1), (x + r * 0.2, y + r * 1.1)], fur['d'], '#1a0e08', None, ink=3)   # the beard
    for s in (-1, 1):
        a.dot(x + s * r * 0.15, y + r * 1.05, r * 0.07, '#2a1a10')
        a.dot(x + s * r * 0.4, y + r * 0.35, r * 0.1, '#ffb02a')


SHEET = Sheet(os.path.join(HERE, 'token-bm'))
SHEET2 = Sheet(os.path.join(HERE, 'token-bm-big'))
GOR = [Beast('gor', BROWN, horns='ram'), Beast('gor', DARK, horns='ram'), Beast('gor', GREYF, horns='long')]
LESSER BEAST = [Beast('lesser-beast', DARK, horns='short', big=0.85), Beast('lesser-beast', BROWN, horns='short', big=0.85), Beast('lesser-beast', GREYF, horns='short', big=0.85)]
BEST = [Beast('great-beast', DARK, plate=IRON, horns='long', big=1.08), Beast('great-beast', BROWN, plate=IRON, horns='long', big=1.08), Beast('great-beast', GREYF, plate=IRON, horns='ram', big=1.08)]


def fam(base, looks, kits, size=(25, 25)):
    for weapon, sh, suf in kits:
        k = base + suf
        SHEET.add(k, figure(looks[0], weapon, sh), size)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', figure(L, weapon, sh), size)


fam('tow-bm-gor', GOR, [('axe', 0, ''), ('axe', 1, '-shield'), ('paired', 0, '-paired'), ('paired', 1, '-paired-shield')])
fam('tow-bm-lesser-beast', LESSER BEAST, [('spear', 0, ''), ('spear', 1, '-spear-shield'), ('axe', 1, '-shield'), ('longbow', 0, '-shortbows')])
fam('tow-bm-great-beast', BEST, [('greataxe', 0, '')], (30, 30))
for base, looks, w, size in (('tow-bm-gor', GOR, 'axe', (25, 25)), ('tow-bm-lesser-beast', LESSER BEAST, 'spear', (25, 25)), ('tow-bm-great-beast', BEST, 'greataxe', (30, 30))):
    for role in ('champion', 'standard', 'musician'):
        L = looks[0]
        if role == 'champion':
            L = Beast(L.kind, L.fur, plate=IRON, horns='long', big=L.big * 1.05)
        SHEET.add(f'{base}-{role}', figure(L, w, False, role), size)
LORD = Beast('lord', BROWN, plate=IRON, horns='long', big=1.15, cloth=BLOOD)
for weapon, sh, suf in (('axe', 1, ''), ('axe', 0, '-hand'), ('greataxe', 0, '-great'), ('paired', 0, '-paired')):
    SHEET.add('tow-bm-beastlord' + suf, figure(LORD, weapon, sh), (30, 30))
SHEET.add('tow-bm-shaman', figure(Beast('shaman', GREYF, horns='long', cloth=pal('#5a6a3a', '#2a3a1a', '#8a9a6a')), 'staff'), (30, 30))
for k in ('warped-gor',):
    SHEET.add(f'tow-bm-{k}', figure(Beast('gor', pal('#8a4a5a', '#4a1a2a', '#c07a8a'), horns='long'), 'paired'), (25, 25))


# ---------------------------------------------------------------- big (10 px per mm)
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def beast_on(a, B, weapon, shield, cx, cy, k=1.0, role=None):
    B.nolegs = True
    f = figure(B, weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


def minotaur(weapon='greataxe', shield=False, role=None, big=1.0, fur=BULL):
    """50 x 50 mm x 1.6 = 800: a bull-headed giant on the gor's frame, drawn twice the size."""
    def draw():
        a = Big(800, 800)
        a.shadow(400, 430, 280, 240)
        B = Beast('minotaur', fur, plate=IRON if big > 1 else None, horns='bull', big=1.0)
        B.flag = (BLOOD, None)
        f = figure(B, weapon, shield, role)()
        embed(a, f, 400, 420, 200, 220, 1.85 * big, drop_shadow=True)
        return a
    return draw


def centaur beast(weapon='spear', shield=False, role=None, look=0):
    def draw():
        a = Big(480, 960)
        a.shadow(240, 500, 108, 300)
        h = fresh(400, 800, a)
        horse(h, [BROWN, DARK, GREYF][look % 3], pal('#2a1a10', '#100804', '#4a3420'))
        embed(a, h, 240, 90, 200, 60, 1.2)
        beast_on(a, Beast('gor', [BROWN, DARK, GREYF][look % 3], horns=['ram', 'long', 'ram'][look % 3]), weapon, shield, 240, 520, 1.0, role)
        return a
    return draw


def harpy(look=0):
    def draw():
        a = Art(); a.shadow(200, 220, 150, 110)
        WG = pal('#5a3a4a', '#2a1a22', '#8a6a7a')
        for s in (-1, 1):
            a.blob([(200 + s * 30, 200), (200 + s * 110, 130), (200 + s * 190, 120, 1), (200 + s * 160, 190), (200 + s * 190, 240, 1), (200 + s * 120, 250), (200 + s * 40, 250)],
                   WG['b'], WG['d'], WG['l'])
        torso(a, 200, 220, 46, 50, pal('#c8a08a', '#866250', '#ecc8b4'))
        for s in (-1, 1):   # talons forward
            a.blob([(200 + s * 20, 260), (200 + s * 30, 310, 1), (200 + s * 40, 262)], BONE['b'], BONE['d'], None, ink=3)
        a.tube([(200, 170), (196, 120), (204, 90)], 24, BLACKC['b'], BLACKC['d'], BLACKC['l'], smoothc=True)   # hair streaming back
        a.blob(ell(200, 190, 26, 26), pal('#c8a08a', '#866250', '#ecc8b4')['b'], '#866250', '#ecc8b4')
        for s in (-1, 1):
            a.dot(200 + s * 9, 200, 3.5, '#ff3b1f')
        return a
    return draw


def great boar():
    a = Big(800, 1200)
    a.shadow(400, 600, 260, 460)
    OGB.boar(a, 400, 260, 1.5, pal('#4a3428', '#22160e', '#7a5e4a'))
    for x0, y0 in ((340, 480), (460, 520), (400, 400)):   # bony spurs along the back
        a.blob([(x0 - 14, y0), (x0, y0 - 46, 1), (x0 + 14, y0)], BONE['b'], BONE['d'], None, sharp=True, ink=4)
    return a


def chariot(kind='tusked'):
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 220, 520)
        a.tube([(cx, 470), (cx, 1000)], 20, WOOD['b'], WOOD['d'], WOOD['l'])

        def crew():
            beast_on(a, GOR[0], 'spear', False, cx - 66, 320, 0.95)
            beast_on(a, GOR[1], 'axe', False, cx + 70, 300, 0.95)
        OGB.car(a, cx, 170, 480, crew)
        if kind == 'tusked':
            for x in (cx - 92, cx + 92):
                OGB.boar(a, x, 520, 0.82, BROWN)
        else:
            OGB.boar(a, cx, 520, 1.2, pal('#4a3428', '#22160e', '#7a5e4a'))
        return a
    return draw


def cyclops():
    """60 x 100 mm x 1.3 = 780 x 1300: the one-eyed giant beast, a boulder held up, great horns."""
    import tow_og_big as G
    a = Big(780, 1300)
    cx = 390
    a.shadow(cx, 680, 300, 500)
    g = G.giant()
    embed(a, g, cx, 700, 325, 487, 1.2, drop_shadow=True)
    # horns, one great eye, and a boulder in its hands
    for s in (-1, 1):
        a.tube([(cx + s * 60, 560), (cx + s * 150, 500), (cx + s * 200, 560), (cx + s * 170, 620)], 40, HORN['b'], HORN['d'], HORN['l'], smoothc=True)
    a.blob(ell(cx, 630, 40, 30), '#fff2b0', '#b0a050', None, ink=5)
    a.dot(cx, 632, 14, '#c01a10', ink=3)
    a.blob(ell(cx + 10, 920, 110, 90, 14), pal('#8a8a86', '#4e4e4a', '#c0c0b8')['b'], '#4e4e4a', '#c0c0b8')
    return a


def devourer():
    """The Devourer: a hulking four-armed beast, two arms ending in great blades, a fanged maw forward."""
    a = Big(780, 1300)
    cx = 390
    a.shadow(cx, 680, 300, 500)
    F = pal('#8a6a5a', '#4a3226', '#b89a88')
    legs(a, (cx - 100, 900), (cx + 100, 900), F, BLACKC, hipL=(cx - 70, 780), hipR=(cx + 70, 780), w=90)
    torso(a, cx, 640, 220, 200, F)
    for s in (-1, 1):
        arm(a, (cx + s * 180, 560), (cx + s * 300, 680), (cx + s * 260, 820), F, F, F, w=(90, 74, 60))
        a.blob([(cx + s * 240, 800), (cx + s * 330, 900, 1), (cx + s * 300, 1000), (cx + s * 250, 1080, 1), (cx + s * 230, 900)], BONE['b'], BONE['d'], BONE['l'])
        arm(a, (cx + s * 150, 680), (cx + s * 220, 800), (cx + s * 160, 900), F, F, F, w=(74, 60, 50))
        fist(a, (cx + s * 160, 900), 40, F, (0, 1))
    beast_head(a, (cx, 640), 90, F, 'long', bull=True)
    a.blob(ell(cx, 760, 80, 40, 12), '#4a0e18', '#20050a', None)
    for i in range(7):
        x = cx - 60 + i * 20
        a.blob([(x - 7, 740), (x, 776, 1), (x + 7, 740)], BONE['l'], BONE['d'], None, sharp=True, ink=3)
    return a


def bog horror():
    a = Big(780, 1300)
    cx = 390
    a.shadow(cx, 680, 300, 500)
    J = pal('#6a8a4a', '#36502a', '#9ab874')
    a.tube([(cx, 500), (cx + 60, 360), (cx - 20, 240), (cx + 30, 140)], 50, J['b'], J['d'], J['l'], smoothc=True)
    four_legs(a, cx, J, BONE, front=600, back=860)
    a.blob(ell(cx, 720, 190, 240, 16), J['b'], J['d'], J['l'])
    for x, y in ((cx - 80, 640), (cx + 60, 700), (cx - 20, 800), (cx + 90, 600)):
        a.blob(ell(x, y, 24, 20), pal('#c8a040', '#806010', '#f0d080')['b'], '#806010', None, ink=4)
    for s in (-1, 1):   # small useless wings
        a.blob([(cx + s * 100, 620), (cx + s * 260, 520, 1), (cx + s * 200, 640), (cx + s * 240, 700, 1), (cx + s * 120, 700)], pal('#a0805a', '#5a4020', '#d0b088')['b'], '#5a4020', None)
    a.blob(ell(cx, 980, 150, 110, 14), J['b'], J['d'], J['l'])   # the toad head
    a.tube([(cx, 1060), (cx + 30, 1160), (cx - 10, 1220)], 22, pal('#c84a5a', '#7a1a2a', '#f08a9a')['b'], '#7a1a2a', '#f08a9a', smoothc=True)   # tongue
    for s in (-1, 1):
        a.dot(cx + s * 70, 940, 22, '#fff2b0', ink=4); a.dot(cx + s * 70, 940, 8, INK)
    return a


def cockatrice():
    a = Big(650, 650)
    cx = 325
    a.shadow(cx, 340, 240, 200)
    C = pal('#7a8a3a', '#3e4a1a', '#aabc6a')
    a.tube([(cx, 300), (cx + 40, 200), (cx - 20, 120), (cx + 30, 70)], 26, C['b'], C['d'], C['l'], smoothc=True)
    for s in (-1, 1):
        a.blob([(cx + s * 30, 330), (cx + s * 150, 250), (cx + s * 280, 240, 1), (cx + s * 220, 330), (cx + s * 270, 390, 1), (cx + s * 160, 400), (cx + s * 40, 400)],
               pal('#c84a2a', '#7a1a0a', '#f08a5a')['b'], '#7a1a0a', '#f08a5a')
    a.blob(ell(cx, 360, 90, 110, 14), C['b'], C['d'], C['l'])
    for s in (-1, 1):
        a.blob([(cx + s * 20, 380), (cx + s * 40, 470, 1), (cx + s * 50, 384)], BONE['b'], BONE['d'], None, ink=3)
    from tow_emp_big import eagle_head
    eagle_head(a, (cx, 470), 0.8, C)
    a.blob([(cx - 14, 430), (cx, 380, 1), (cx + 14, 430)], RED['b'], RED['d'], None)   # the comb
    return a


BIG = {
    'tow-bm-minotaur': (minotaur('greataxe'), (50, 50), 1.6), 'tow-bm-minotaur-paired': (minotaur('paired'), (50, 50), 1.6),
    'tow-bm-minotaur-hand': (minotaur('axe', False), (50, 50), 1.6), 'tow-bm-minotaur-shield': (minotaur('axe', True), (50, 50), 1.6),
    'tow-bm-minotaur-champion': (minotaur('axe', True, 'champion'), (50, 50), 1.6), 'tow-bm-minotaur-standard': (minotaur('greataxe', False, 'standard'), (50, 50), 1.6),
    'tow-bm-minotaur-musician': (minotaur('axe', False, 'musician'), (50, 50), 1.6),
    'tow-bm-doombull': (minotaur('greataxe', False, None, 1.1, pal('#4a2416', '#22100a', '#7a4a32')), (50, 50), 1.6),
    'tow-bm-centaur-beast': (centaur beast('spear'), (30, 60), 1.6), 'tow-bm-centaur-beast-spear-shield': (centaur beast('spear', True), (30, 60), 1.6),
    'tow-bm-centaur-beast-great': (centaur beast('greataxe'), (30, 60), 1.6), 'tow-bm-centaur-beast-ranged': (centaur beast('longbow'), (30, 60), 1.6),
    'tow-bm-centaur-beast-champion': (centaur beast('axe', True, 'champion'), (30, 60), 1.6), 'tow-bm-centaur-beast-standard': (centaur beast('spear', False, 'standard'), (30, 60), 1.6),
    'tow-bm-centaur-beast-musician': (centaur beast('spear', False, 'musician'), (30, 60), 1.6),
    'tow-bm-harpy': (harpy(), (25, 25), 1.6), 'tow-bm-boar': (lambda: great boar(), (50, 75), 1.6),
    'tow-bm-tusked-chariot': (chariot('tusked'), (50, 100), 1.3), 'tow-bm-great-boar-chariot': (chariot('great-boar'), (50, 100), 1.3),
    'tow-bm-cyclops': (lambda: cyclops(), (60, 100), 1.3), 'tow-bm-devourer': (lambda: devourer(), (60, 100), 1.3),
    'tow-bm-bog-horror': (lambda: bog horror(), (60, 100), 1.3), 'tow-bm-cockatrice': (lambda: cockatrice(), (50, 50), 1.3),
}
BIGV = {'tow-bm-centaur-beast': [centaur beast('spear', False, None, i) for i in (1, 2)]}
for k, (fn, base, ov) in BIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))
    for i, vf in enumerate(BIGV.get(k, []), 1):
        SHEET2.add(f'{k}#v{i}', vf, base, ov, canvas(base, ov))


# ---------------------------------------------------------------- added 2026-11: units that had no picture
import tow_woc_big as WB  # noqa: E402


def winged stag():
    """50 x 50 mm x 1.6 = 800: a long-limbed horned stalker, a ridge of bone spines down its back, antlers forward."""
    t = Big(650, 1083)
    cx = 325
    t.shadow(cx, 560, 230, 400)
    P = pal('#5a4a38', '#2a2016', '#8a7860')
    t.tube([(cx, 700), (cx + 40, 800), (cx - 30, 880)], 26, P['b'], P['d'], P['l'], smoothc=True)
    four_legs(t, cx, P, BONE, front=420, back=720)
    t.blob(ell(cx, 580, 100, 210, 16), P['b'], P['d'], P['l'])
    for y in range(440, 740, 50):
        t.blob([(cx - 16, y), (cx, y - 50, 1), (cx + 16, y)], BONE['b'], BONE['d'], BONE['l'], sharp=True, ink=3)
    t.tube([(cx, 760), (cx, 840)], 80, P['b'], P['d'], P['l'])
    beast_head(t, (cx, 930), 90, P, 'long', bull=False)
    for s_ in (-1, 1):   # branching antlers
        t.tube([(cx + s_ * 40, 880), (cx + s_ * 130, 800), (cx + s_ * 190, 700)], 14, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
        t.tube([(cx + s_ * 120, 810), (cx + s_ * 190, 830)], 10, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
    a = Big(800, 800)
    a.shadow(400, 400, 290, 330)
    embed(a, t, 400, 400, cx, 600, 0.85, drop_shadow=True)
    return a


def manticore_bm():
    """50 x 50 mm x 1.6 = 800: the winged, scorpion-tailed lion, here in a shaggy dark coat."""
    t = WB.manticore(False)()
    a = Big(800, 800)
    a.shadow(400, 400, 300, 330)
    embed(a, t, 400, 400, 325, 560, 0.78, drop_shadow=True)
    return a


def hag_tree():
    """50 x 50 mm x 1.6 = 800: a gnarled black tree with a hag's face in the trunk, clawed branches, hanging bones."""
    a = Big(800, 800)
    cx, cy = 400, 400
    a.shadow(cx, cy, 300, 300)
    BARK = pal('#4a3a2c', '#1e150e', '#76624c')
    LEAF = pal('#3a4a2a', '#1a2410', '#667a48')
    for i in range(9):   # roots and branches spreading out
        t = math.radians(i * 40 + 10)
        a.tube([(cx, cy), (cx + math.cos(t) * 160, cy + math.sin(t) * 160), (cx + math.cos(t + 0.3) * 290, cy + math.sin(t + 0.3) * 290)], 36,
               BARK['b'], BARK['d'], BARK['l'], smoothc=True)
        a.dot(cx + math.cos(t + 0.3) * 300, cy + math.sin(t + 0.3) * 300, 20, BONE['b'], ink=3)
    for i in range(7):   # sparse sickly leaf clumps
        t = math.radians(i * 51 + 25)
        a.blob(ell(cx + math.cos(t) * 150, cy + math.sin(t) * 150, 50, 40, 12, i * 30), LEAF['b'], LEAF['d'], LEAF['l'])
    a.blob(ell(cx, cy, 130, 120, 16), BARK['b'], BARK['d'], BARK['l'])   # the trunk's crown
    a.blob(ell(cx, cy + 10, 78, 72, 14), pal('#9a8a6a', '#5a4e38', '#c4b494')['b'], '#5a4e38', '#c4b494')   # the hag's face
    for s_ in (-1, 1):
        a.dot(cx + s_ * 28, cy + 4, 11, '#ff3b1f', ink=2)
        a.line([(cx + s_ * 22, cy - 22), (cx + s_ * 52, cy - 36)], 6, '#1e150e')
    a.blob([(cx - 40, cy + 40), (cx, cy + 90, 1), (cx + 40, cy + 40), (cx, cy + 58)], '#2a0e10', '#100404', None, ink=3)   # the gaping mouth
    for x, y in ((cx - 110, cy + 190), (cx + 120, cy - 170), (cx + 170, cy + 150)):   # hanging skulls
        a.blob(ell(x, y, 22, 20), BONE['b'], BONE['d'], BONE['l'], ink=3)
    return a


def ramhorn():
    """50 x 100 mm x 1.3 = 650 x 1300: a giant horned ram, great curled horns, a howdah with two great beast crew."""
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 240, 520)
    R = pal('#6a5a48', '#322818', '#a08c70')
    a.tube([(cx, 800), (cx + 20, 880)], 40, R['b'], R['d'], R['l'])
    four_legs(a, cx, R, BONE, front=480, back=860)
    a.blob(ell(cx, 680, 170, 300, 16), R['b'], R['d'], R['l'])
    for x, y in ((cx - 70, 520), (cx + 80, 620), (cx - 60, 760), (cx + 70, 850)):   # shaggy wool tufts
        a.blob([(x - 30, y), (x, y - 40, 1), (x + 30, y), (x, y + 24)], R['l'], R['d'], None, ink=2)
    a.tube([(cx, 900), (cx, 980)], 120, R['b'], R['d'], R['l'])
    ram_head = beast_head
    ram_head(a, (cx, 1090), 110, R, 'long', bull=False)
    for s_ in (-1, 1):   # the great curled horns
        a.tube([(cx + s_ * 90, 1040), (cx + s_ * 250, 1000), (cx + s_ * 300, 1120), (cx + s_ * 230, 1190), (cx + s_ * 170, 1130)], 46, HORN['b'], HORN['d'], HORN['l'], smoothc=True)
    a.blob([(cx - 130, 560), (cx + 130, 560), (cx + 140, 840), (cx - 140, 840)], WOOD['b'], WOOD['d'], WOOD['l'])   # the howdah
    for y in (610, 700, 790):
        a.line([(cx - 130, y), (cx + 130, y)], 5, WOOD['d'])
    beast_on(a, BEST[0], 'greataxe', False, cx - 54, 690, 0.8)
    beast_on(a, BEST[2], 'greataxe', False, cx + 56, 720, 0.8)
    return a


NEWBIG = {
    'tow-bm-winged-stag': (lambda: winged stag(), (50, 50), 1.6),
    'tow-bm-manticore': (lambda: manticore_bm(), (50, 50), 1.6),
    'tow-bm-hag-tree': (lambda: hag_tree(), (50, 50), 1.6),
    'tow-bm-ramhorn': (lambda: ramhorn(), (50, 100), 1.3),
}
for k, (fn, base, ov) in NEWBIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))


def preview():
    EMP.SHEET, keep = SHEET, EMP.SHEET
    EMP.REGIMENTS, keep_r = [(['tow-bm-gor-champion', 'tow-bm-gor-standard', 'tow-bm-gor-musician'], 'tow-bm-gor-shield'),
                             (['tow-bm-lesser-beast-champion', 'tow-bm-lesser-beast-standard', 'tow-bm-lesser-beast-musician'], 'tow-bm-lesser-beast-spear-shield'),
                             (['tow-bm-great-beast-champion', 'tow-bm-great-beast-standard', 'tow-bm-great-beast-musician'], 'tow-bm-great-beast')], EMP.REGIMENTS
    EMP.preview('Beastmen Brayherds tokens, round 1 (on foot) — PREVIEW, not in the game', 'tow-redraw-bm-kits.png',
                [('GORS', lambda k: '-gor' in k and 'warped' not in k and 'lesser-beast' not in k), ('LESSER BEASTS', lambda k: 'lesser-beast' in k),
                 ('GREAT BEASTS', lambda k: 'great-beast' in k), ('BEASTLORD (4 kits), SHAMAN, WARPED GOR', lambda k: True)])
    EMP.SHEET, EMP.REGIMENTS = keep, keep_r


# ---------------------------------------------------------------- into the game:
# python3 tools/art/tow_redraw.py write bm
import tow_token_lib as _TL  # noqa: E402
ALIAS = {}   # drawn key -> the manifest picture it replaces, where the names differ
globals().update(_TL.wire_army('bm', [S_ for S_ in (globals().get('SHEET'), globals().get('SHEET2')) if S_], ALIAS))



if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'svg':
        SHEET.write_svg()
    elif cmd == 'svgbig':
        SHEET2.write_svg()
    elif cmd == 'preview':
        preview()
    elif cmd == 'preview2':
        big_preview(SHEET2, 'Beastmen Brayherds round 2 — Minotaurs, Doombull, Centaur Beasts, Harpies, Great Boar, chariots, Cyclops, Devourer, Bog Horror, Cockatrice (PREVIEW)', 'tow-redraw-bm-big.png')
