# DESERT DEAD OF SAND CITY as TOKENS — PREVIEW ONLY (not in the game).
# Skeletons on the shared figure: a ribcage, bone limbs, a skull with the striped royal headdress, bronze and gold.
#
#   python3 tools/art/tow_redraw_tk.py svg | svgbig ; tools/art/token-svg/shot.sh <dir> <h> ; preview | preview2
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
from tow_woc_big import Big, embed, fresh, horse, four_legs, wings

PX = 10
BONEP = pal('#e0d4b0', '#9a8e66', '#fff6dc')
BRONZE = pal('#b08a3a', '#6a4e14', '#e0bc6a')
LAPIS = pal('#2a4a9a', '#12245a', '#6a8ad8')
LINEN = pal('#d8ccb0', '#988c70', '#f4ecd4')
STONE = pal('#c8b890', '#887850', '#f0e2bc')


class Skel(Human):
    """head: nemes (striped royal headdress) | helm (a bronze crested helm) | bare | jackal."""
    def __init__(self, head='bare', plate=None, cloth=LINEN, i=0):
        super().__init__(cloth, LAPIS, plate=plate, hat='none', skin=BONEP, slim=0.9)
        self.headk, self.i = head, i
        self.up = self.fore = self.hand = BONEP
        self.gaunt = plate
        self.aw, self.fr = (22, 18, 16), 13
        self.shield_face, self.shield_rim = [LAPIS, BRONZE, RED][i % 3], BRONZE
        self.flag = (LAPIS, None)

    def body(self, a):
        if not self.nolegs:
            for hip, ft in (((186, 236), (180, 272)), ((214, 236), (220, 272))):
                a.tube([hip, ft], 14, BONEP['b'], BONEP['d'], BONEP['l'])
        a.blob([(170, 236), (230, 236), (226, 262), (200, 270, 1), (174, 262)], self.main['b'], self.main['d'], self.main['l'])   # the kilt
        a.blob(ell(200, 210, 44, 40, 12), BONEP['d'], '#5a4e32', None)   # the ribcage
        for y in (196, 208, 220):
            a.line([(170, y), (230, y)], 6, BONEP['b'])
        a.line([(200, 186), (200, 236)], 7, BONEP['b'])
        if self.plate:
            a.blob([(166, 190), (234, 190), (228, 232), (172, 232)], self.plate['b'], self.plate['d'], self.plate['l'])

    def top(self, a):
        for s in (-1, 1):
            a.blob(ell(200 + s * 40, 190, 14, 12), BONEP['b'], BONEP['d'], None, ink=4)
            if self.plate:
                a.blob(ell(200 + s * 42, 188, 18, 14), self.plate['b'], self.plate['d'], self.plate['l'])
        x, y, r = 200, 186, 28
        if self.headk == 'nemes':   # the striped headdress falling to the shoulders behind
            a.blob([(x - r * 1.1, y + r * 0.3), (x - r * 1.0, y - r * 0.6), (x, y - r * 1.0), (x + r * 1.0, y - r * 0.6), (x + r * 1.1, y + r * 0.3), (x, y + r * 0.1)],
                   GOLD['b'], GOLD['d'], GOLD['l'])
            for t in (-0.6, -0.2, 0.2, 0.6):
                a.line([(x + r * t, y - r * 0.9), (x + r * t * 1.4, y + r * 0.2)], 6, LAPIS['b'])
        a.blob(ell(x, y + r * 0.3, r * 0.62, r * 0.6, 12), BONEP['b'], BONEP['d'], BONEP['l'])   # the skull
        for s in (-1, 1):
            a.blob(ell(x + s * r * 0.26, y + r * 0.42, r * 0.17, r * 0.15), '#1a1410', '#000', None, ink=0)
            a.dot(x + s * r * 0.26, y + r * 0.42, 3, '#7ae0ff')
        a.blob([(x - 5, y + r * 0.6), (x + 5, y + r * 0.6), (x, y + r * 0.75, 1)], '#1a1410', '#000', None, ink=0)
        if self.headk == 'helm':
            a.blob(ell(x, y + r * 0.05, r * 0.66, r * 0.5, 12), BRONZE['b'], BRONZE['d'], BRONZE['l'], ink=4)
            a.blob([(x - 6, y + r * 0.2), (x, y - r * 0.9, 1), (x + 6, y + r * 0.2)], RED['b'], RED['d'], None, ink=3)
        elif self.headk == 'jackal':
            a.blob([(x - r * 0.5, y), (x + r * 0.5, y), (x + r * 0.3, y + r * 1.3), (x, y + r * 1.5, 1), (x - r * 0.3, y + r * 1.3)], BLACKC['b'], BLACKC['d'], BLACKC['l'])
            for s in (-1, 1):
                a.blob([(x + s * r * 0.3, y - r * 0.1), (x + s * r * 0.6, y - r * 0.9, 1), (x + s * r * 0.6, y)], BLACKC['b'], BLACKC['d'], None, ink=3)


SHEET = Sheet(os.path.join(HERE, 'token-tk'))
SHEET2 = Sheet(os.path.join(HERE, 'token-tk-big'))
SKW = [Skel('helm', i=0), Skel('bare', i=1), Skel('helm', i=2), Skel('bare', cloth=LAPIS, i=0)]
GUARD = [Skel('nemes', BRONZE, LAPIS, 0), Skel('helm', BRONZE, LAPIS, 1)]


def fam(base, looks, kits):
    for weapon, sh, suf in kits:
        k = base + suf
        SHEET.add(k, figure(looks[0], weapon, sh), (25, 25))
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', figure(L, weapon, sh), (25, 25))


fam('tow-tk-skeleton', SKW, [('spear', 1, '-spear-shield'), ('sword', 1, '-shield'), ('spear', 0, '-spear'), ('sword', 0, '')])
fam('tow-tk-archer', SKW[:3], [('longbow', 0, '')])
fam('tow-tk-guard', GUARD, [('halberd', 0, ''), ('halberd', 1, '-halberd-shield'), ('sword', 1, '-shield')])
for base, looks, w in (('tow-tk-skeleton', SKW, 'spear'), ('tow-tk-guard', GUARD, 'halberd')):
    for role in ('champion', 'standard', 'musician'):
        SHEET.add(f'{base}-{role}', figure(looks[0] if role != 'champion' else Skel('nemes', BRONZE, LAPIS), 'sword' if role == 'champion' else w, role == 'champion', role), (25, 25))
KING = Skel('nemes', GOLD, LAPIS, 0)
KING.cloak = LAPIS
for weapon, sh, suf in (('sword', 1, ''), ('great', 0, '-great'), ('halberd', 0, '-halberd'), ('spear', 1, '-spear-shield'), ('paired', 0, '-paired')):
    SHEET.add('tow-tk-king' + suf, figure(KING, weapon, sh), (25, 25))
SHEET.add('tow-tk-priest', figure(Skel('nemes', None, LINEN), 'staff'), (25, 25))
SHEET.add('tow-tk-necrotect', figure(Skel('bare', None, LINEN), 'paired'), (25, 25))


def animated statues(bow=False):
    def draw():
        a = Big(640, 640)
        a.shadow(320, 340, 230, 210)
        U = Skel('jackal', GOLD, LAPIS)
        U.up = U.fore = U.hand = STONE
        U.aw = (44, 36, 28)
        f = figure(U, 'longbow' if bow else 'great', False)()
        embed(a, f, 320, 330, 200, 220, 1.6, drop_shadow=True)
        return a
    return draw


def swarm():
    a = Big(640, 640)
    a.shadow(320, 330, 230, 210)
    for i in range(14):   # scarabs and scorpions
        ang = math.radians(i * 26)
        cx, cy = 320 + math.cos(ang) * (50 + (i % 3) * 55), 330 + math.sin(ang) * (40 + (i % 3) * 50)
        a.blob(ell(cx, cy, 22, 28, 10), pal('#2a4a3a', '#10221a', '#4a8a6a')['b'], '#10221a', '#4a8a6a')
        a.line([(cx, cy - 26), (cx, cy + 26)], 3, '#10221a')
    return a


SHEET.add('tow-tk-animated-statues', animated statues(False), (40, 40), 1.6, (640, 640))
SHEET.add('tow-tk-animated-statues-ranged', animated statues(True), (40, 40), 1.6, (640, 640))
SHEET.add('tow-tk-swarm', lambda: swarm(), (40, 40), 1.6, (640, 640))


# ---------------------------------------------------------------- big (10 px per mm)
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def on_it(a, B, weapon, shield, role, cx, cy, k=1.0):
    B.nolegs = True
    f = figure(B, weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


def skel_horse(a, cx, top, k, cloth=LAPIS):
    h = fresh(400, 800, a)
    horse(h, BONEP, pal('#4a4a4a', '#222', '#7a7a7a'), cloth=cloth, barding=None)
    for y in range(300, 520, 30):   # the ribs showing
        h.line([(150, y), (250, y)], 5, BONEP['d'])
    embed(a, h, cx, top, 200, 60, k)


def horseman(kind='spear', role=None):
    def draw():
        a = Big(480, 960)
        a.shadow(240, 500, 108, 300)
        skel_horse(a, 240, 90, 1.2)
        on_it(a, Skel('helm', None, LAPIS), {'spear': 'spear', 'bow': 'longbow'}[kind], kind == 'spear', role, 240, 470, 1.1)
        return a
    return draw


def serpent_knight(stalker=False):
    """Necropolis Knights / Sepulchral Stalkers: a great stone serpent's body, a rider or a snake-torso warrior."""
    def draw():
        a = Big(800, 1200)
        cx = 400
        a.shadow(cx, 600, 220, 460)
        a.tube([(cx + 60, 140), (cx - 120, 300), (cx + 120, 520), (cx - 40, 760), (cx, 900)], 130, STONE['b'], STONE['d'], STONE['l'], smoothc=True)
        for y in range(240, 860, 80):
            a.line([(cx - 50, y), (cx + 50, y)], 8, LAPIS['b'])
        if stalker:
            a.blob(ell(cx, 940, 100, 90, 14), STONE['b'], STONE['d'], STONE['l'])
            a.blob([(cx - 50, 960), (cx + 50, 960), (cx + 30, 1060), (cx, 1090, 1), (cx - 30, 1060)], STONE['b'], STONE['d'], STONE['l'])
            for s in (-1, 1):
                a.dot(cx + s * 30, 960, 12, '#7ae0ff', ink=3)
        else:
            on_it(a, Skel('nemes', BRONZE, LAPIS), 'spear', True, None, cx, 640, 1.5)
            a.blob(ell(cx, 960, 90, 80, 14), STONE['b'], STONE['d'], STONE['l'])
        return a
    return draw


def carrion():
    a = Big(640, 640)
    a.shadow(320, 330, 260, 160)
    V_ = pal('#4a3a3a', '#221a1a', '#7a6a6a')
    for s in (-1, 1):
        a.blob([(320 + s * 30, 300), (320 + s * 140, 220), (320 + s * 300, 240, 1), (320 + s * 260, 320), (320 + s * 300, 380, 1), (320 + s * 160, 380), (320 + s * 40, 380)],
               V_['b'], V_['d'], V_['l'])
    a.blob(ell(320, 330, 50, 90, 12), V_['b'], V_['d'], V_['l'])
    a.blob(ell(320, 440, 30, 34), pal('#c88a7a', '#7a4a3a', '#f0b0a0')['b'], '#7a4a3a', None, ink=4)
    a.blob([(312, 466), (320, 500, 1), (328, 466)], BONEP['b'], BONEP['d'], None, ink=3)
    return a


def sphinx(kind='war'):
    def draw():
        a = Big(780, 1300)
        cx = 390
        a.shadow(cx, 680, 300, 520)
        four_legs(a, cx, STONE, GOLD, front=540, back=880)
        a.blob(ell(cx, 700, 220, 300, 18), STONE['b'], STONE['d'], STONE['l'])
        for y in range(460, 960, 70):
            a.line([(cx - 180, y), (cx + 180, y)], 5, STONE['d'])
        a.blob(ell(cx, 1040, 140, 120, 16), GOLD['b'], GOLD['d'], GOLD['l'])   # the nemes
        for t in (-0.6, -0.2, 0.2, 0.6):
            a.line([(cx + 140 * t, 940), (cx + 180 * t, 1110)], 12, LAPIS['b'])
        a.blob(ell(cx, 1080, 80, 70, 14), STONE['b'], STONE['d'], STONE['l'])
        for s in (-1, 1):
            a.dot(cx + s * 30, 1070, 10, '#7ae0ff', ink=3)
        if kind == 'war':   # a howdah of skeleton archers
            a.blob([(cx - 150, 560), (cx + 150, 560), (cx + 150, 840), (cx - 150, 840)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
            for x0, y0 in ((cx - 70, 640), (cx + 70, 640), (cx, 780)):
                on_it(a, Skel('helm'), 'longbow', False, None, x0, y0, 1.0)
        return a
    return draw


def colossus():
    a = Big(780, 1300)
    cx = 390
    a.shadow(cx, 680, 300, 520)
    U = Skel('nemes', GOLD, LAPIS)
    U.up = U.fore = U.hand = STONE
    U.aw = (44, 36, 28)
    f = figure(U, 'paired', False)()
    embed(a, f, cx, 660, 200, 220, 2.6, drop_shadow=True)
    return a


def chariot(kind='skeleton'):
    def draw():
        import tow_og_big as G
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 220, 520)
        a.tube([(cx, 470), (cx, 1000)], 18, BRONZE['b'], BRONZE['d'], BRONZE['l'])

        def crew():
            on_it(a, Skel('helm'), 'spear' if kind == 'skeleton' else 'halberd', False, None, cx - 64, 320, 1.0)
            on_it(a, Skel('helm' if kind == 'skeleton' else 'nemes', BRONZE if kind != 'skeleton' else None), 'longbow' if kind == 'skeleton' else 'halberd', False, None, cx + 68, 300, 1.0)
        G.car(a, cx, 170, 480, crew)
        for x in (cx - 90, cx + 90):
            skel_horse(a, x, 560, 0.82)
        return a
    return draw


def catapult():
    import tow_og_big as G
    a = G.rock_lobber()
    skull(a, 390, 246, 60)
    return a


def casket():
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 220, 520)
    import tow_og_big as G
    def crew():
        a.blob([(cx - 100, 220), (cx + 100, 220), (cx + 100, 440), (cx - 100, 440)], GOLD['b'], GOLD['d'], GOLD['l'], sharp=True)
        a.blob(ell(cx, 330, 50, 50), '#7ae0ff', '#2a7ab0', '#e0f6ff')
    G.car(a, cx, 170, 480, crew)
    for x in (cx - 100, cx + 100):
        on_it(a, Skel('nemes', BRONZE, LAPIS), 'halberd', False, None, x, 640, 1.0)
    return a


BIG = {}
for role in (None, 'champion', 'standard', 'musician'):
    BIG['tow-tk-horseman' + (f'-{role}' if role else '')] = (horseman('spear', role), (30, 60), 1.6)
BIG.update({'tow-tk-horse-archer': (horseman('bow'), (30, 60), 1.6), 'tow-tk-necropolis-knight': (serpent_knight(False), (50, 75), 1.6), 'tow-tk-stalker': (serpent_knight(True), (50, 75), 1.6),
            'tow-tk-carrion': (lambda: carrion(), (40, 40), 1.6), 'tow-tk-chariot': (chariot('skeleton'), (50, 100), 1.3),
            'tow-tk-guard-chariot': (chariot('guard'), (50, 100), 1.3), 'tow-tk-war-sphinx': (sphinx('war'), (60, 100), 1.3),
            'tow-tk-necrosphinx': (sphinx('necro'), (60, 100), 1.3), 'tow-tk-colossus': (lambda: colossus(), (60, 100), 1.3),
            'tow-tk-catapult': (lambda: catapult(), (60, 100), 1.3), 'tow-tk-casket': (lambda: casket(), (50, 100), 1.3)})
for k, (fn, base, ov) in BIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))


def preview():
    EMP.SHEET, keep = SHEET, EMP.SHEET
    CMD = lambda p: [f'tow-tk-{p}-champion', f'tow-tk-{p}-standard', f'tow-tk-{p}-musician']
    EMP.REGIMENTS, keep_r = [(CMD('skeleton'), 'tow-tk-skeleton-spear-shield'), (CMD('guard'), 'tow-tk-guard'), ([], 'tow-tk-archer')], EMP.REGIMENTS
    EMP.preview('Desert Dead of Sand City tokens, round 1 (on foot) — PREVIEW, not in the game', 'tow-redraw-tk-kits.png',
                [('SKELETON WARRIORS, ARCHERS', lambda k: 'skeleton' in k or 'archer' in k), ('TOMB GUARD', lambda k: 'guard' in k),
                 ('TOMB KING (5 kits), PRIEST, NECROTECT, ANIMATED STATUES, TOMB SWARM', lambda k: True)])
    EMP.SHEET, EMP.REGIMENTS = keep, keep_r


# --- NEW ART (no-picture units): Tomb Scorpion, Bastethi, Ammut, Tomb Barque, Hierotitan, Great Titan ---
def scorpion():
    a = Big(800, 800)
    cx = 400
    a.shadow(cx, 410, 290, 300)
    S = pal('#c8a850', '#7a5e1c', '#f0dc90')
    a.tube([(cx, 360), (cx + 60, 200), (cx - 30, 100), (cx - 40, 150)], 46, S['b'], S['d'], S['l'], smoothc=True)
    a.blob([(cx - 64, 120), (cx - 36, 60, 1), (cx - 20, 130)], BONE['b'], BONE['d'], None, sharp=True, ink=3)   # the sting
    for s in (-1, 1):
        for i in range(4):
            a.tube([(cx + s * 70, 360 + i * 46), (cx + s * 180, 340 + i * 60), (cx + s * 250, 410 + i * 56)], 20, S['b'], S['d'], S['l'])
        a.tube([(cx + s * 70, 480), (cx + s * 150, 560), (cx + s * 110, 660)], 34, S['b'], S['d'], S['l'], smoothc=True)
        a.blob([(cx + s * 120, 650), (cx + s * 190, 700, 1), (cx + s * 150, 620), (cx + s * 100, 670)], BONE['b'], BONE['d'], BONE['l'])
    a.blob(ell(cx, 440, 100, 150, 16), S['b'], S['d'], S['l'])
    for y in range(360, 540, 40):
        a.line([(cx - 80, y), (cx + 80, y)], 6, LAPIS['b'])
    a.blob(ell(cx, 560, 70, 56, 12), S['b'], S['d'], S['l'])
    for s in (-1, 1):
        a.dot(cx + s * 26, 580, 8, '#7ae0ff', ink=2)
    return a


def bastet():
    a = Big(480, 960)
    a.shadow(240, 500, 108, 300)
    import tow_redraw_he as HE
    HE.lion(a, 240, 520, 1.0, BONEP, pal('#c8b890', '#887850', '#f0e2bc'))
    on_it(a, Skel('nemes', BRONZE, LAPIS), 'spear', True, None, 240, 440, 1.0)
    return a


def ammut():
    a = Big(800, 800)
    cx = 400
    a.shadow(cx, 410, 280, 320)
    P = pal('#a88a5a', '#5e4a2a', '#d8be8a')
    a.tube([(cx, 300), (cx + 40, 160), (cx - 20, 80)], 40, P['b'], P['d'], P['l'], smoothc=True)
    for hip, paw in (((cx - 90, 300), (cx - 160, 250)), ((cx + 90, 300), (cx + 160, 250)), ((cx - 90, 480), (cx - 160, 540)), ((cx + 90, 480), (cx + 160, 540))):
        limb(a, hip, paw, 60, 40, P)
        for t in (-1, 0, 1):
            a.blob([(paw[0] + t * 14 - 5, paw[1] + 10), (paw[0] + t * 16, paw[1] + 40, 1), (paw[0] + t * 14 + 5, paw[1] + 10)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    a.blob(ell(cx, 400, 120, 180, 16), P['b'], P['d'], P['l'])
    a.blob([(cx - 60, 540), (cx + 60, 540), (cx + 50, 640), (cx + 26, 720), (cx - 26, 720), (cx - 50, 640)], pal('#5a8a5a', '#2a4e2a', '#8aba8a')['b'], '#2a4e2a', '#8aba8a')   # the crocodile head
    for s in (-1, 1):
        a.blob([(cx + s * 30, 700), (cx + s * 34, 730, 1), (cx + s * 40, 690)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
        a.dot(cx + s * 38, 566, 8, '#ffd23a', ink=2)
    a.blob(ell(cx, 480, 56, 40, 12), GOLD['b'], GOLD['d'], GOLD['l'], ink=3)
    return a


def barque():
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 250, 540)
    a.blob([(cx - 150, 220), (cx + 150, 220), (cx + 190, 600), (cx + 150, 1000), (cx, 1230, 1), (cx - 150, 1000), (cx - 190, 600)], BRONZE['b'], BRONZE['d'], BRONZE['l'])
    a.blob([(cx - 110, 280), (cx + 110, 280), (cx + 140, 600), (cx + 110, 960), (cx, 1130), (cx - 110, 960), (cx - 140, 600)], LAPIS['b'], LAPIS['d'], LAPIS['l'], ink=3)
    a.blob(ell(cx, 220, 110, 60, 12), GOLD['b'], GOLD['d'], GOLD['l'])
    a.blob([(cx - 50, 520), (cx + 50, 520), (cx + 50, 760), (cx - 50, 760)], STONE['b'], STONE['d'], STONE['l'], sharp=True)   # the sarcophagus
    on_it(a, Skel('nemes', GOLD, LINEN), 'staff', False, None, cx, 440, 1.0)
    for x0, y0 in ((cx - 80, 640), (cx + 80, 640), (cx - 80, 860), (cx + 80, 860)):
        on_it(a, Skel('helm'), 'spear', False, None, x0, y0, 0.85)
    return a


def hierotitan():
    a = Big(800, 800)
    cx = 400
    a.shadow(cx, 410, 290, 300)
    U = Skel('nemes', GOLD, LAPIS)
    U.up = U.fore = U.hand = STONE
    U.aw = (44, 36, 28)
    embed(a, figure(U, 'staff', False)(), cx, 420, 200, 220, 2.0, drop_shadow=True)
    a.blob(ell(cx, 250, 60, 60), '#7ae0ff', '#2a7ab0', '#e0f6ff')
    return a


def great():
    a = Big(1300, 1950)
    cx = 650
    a.shadow(cx, 980, 560, 820)
    c = colossus()
    embed(a, c, cx, 1000, 390, 680, 1.7)
    return a


for k_, fn_, base_, ov_ in (('tow-tk-tomb-scorpion', lambda: scorpion(), (50, 50), 1.6), ('tow-tk-bastethi', lambda: bastet(), (30, 60), 1.6),
                            ('tow-tk-ammut', lambda: ammut(), (50, 50), 1.6), ('tow-tk-tomb-barque', lambda: barque(), (50, 100), 1.3),
                            ('tow-tk-hierotitan', lambda: hierotitan(), (50, 50), 1.6), ('tow-tk-great-titan', lambda: great(), (100, 150), 1.3)):
    SHEET2.add(k_, fn_, base_, ov_, canvas(base_, ov_))


# ---------------------------------------------------------------- into the game:
# python3 tools/art/tow_redraw.py write tk
import tow_token_lib as _TL  # noqa: E402
ALIAS = {'tow-tk-guard': 'tow-tk-tombguard', 'tow-tk-guard-champion': 'tow-tk-tombguard-champion', 'tow-tk-guard-standard': 'tow-tk-tombguard-standard',
         'tow-tk-guard-musician': 'tow-tk-tombguard-musician', 'tow-tk-animated-statues': 'tow-tk-construct', 'tow-tk-war-sphinx': 'tow-tk-sphinx'}   # drawn key -> the manifest picture it replaces, where the names differ
globals().update(_TL.wire_army('tk', [S_ for S_ in (globals().get('SHEET'), globals().get('SHEET2')) if S_], ALIAS))



if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'svg':
        SHEET.write_svg()
    elif cmd == 'svgbig':
        SHEET2.write_svg()
    elif cmd == 'preview':
        preview()
    elif cmd == 'preview2':
        big_preview(SHEET2, 'Desert Dead round 2 — Skeleton Horsemen and Horse Archers, Necropolis Knights, Carrion, chariots, War Sphinx, Necrosphinx, Colossus, Catapult, Casket of Souls (PREVIEW)', 'tow-redraw-tk-big.png')
