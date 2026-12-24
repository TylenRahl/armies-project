# HIGH ELF REALMS as TOKENS — PREVIEW ONLY (previews for all races, not in
# the game). The human figure (tow_humans.py) made elven: slimmer, pointed ears, tall crested helms, long hair, white,
# blue and silver; the Empire figure's weapons (tow_redraw_emp.figure). Two sheets: on foot, and mounted / big.
#
#   python3 tools/art/tow_redraw_he.py svg | svgbig   -> tools/art/token-he/, tools/art/token-he-big/ (page height printed)
#   tools/art/token-svg/shot.sh <dir> <h>
#   python3 tools/art/tow_redraw_he.py preview | preview2   -> previews/tow-redraw-he-kits.png, tow-redraw-he-big.png
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from PIL import Image
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, haft, sword, spear, round_shield, INK, GOLD, BRASS,
                           RED, METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_svg4 import RH, LH, skull
from tow_token_lib import Sheet, main
from tow_humans import Human, WHITE, BLACKC, BLUE, STEEL, limb3, flag
import tow_redraw_emp as EMP
from tow_redraw_emp import figure, big_preview
from tow_woc_big import Big, embed, horse, wings, dragon_head, fresh, MANE, four_legs, lion_head, dragon as woc_dragon

OVERHANG = 1.6
PX = 10
ELFSKIN = pal('#f2d8c2', '#b4947e', '#fff2e6')
HEBLUE = pal('#3a6ab8', '#1c386e', '#86aef0')
SEA = pal('#2e7a8a', '#14424a', '#6ab4c4')
PHX = pal('#b02a20', '#661210', '#e86a50')
SHADOW = pal('#3e4450', '#1c2028', '#6e7686')
WLION = pal('#ece6d8', '#aca490', '#ffffff')
SILVER = STEEL


class Elf(Human):
    def __init__(self, main=WHITE, second=HEBLUE, plate=SILVER, hat='tall', hair='blond', plume=None, cloak=None, robe=False, pelt=False):
        super().__init__(main, second, plate=plate, hat=hat, hair=hair, plume=plume, skin=ELFSKIN, slim=0.86, cloak=cloak, robe=robe)
        self.ears = True
        self.pelt = pelt
        self.flag = (second, main)
        self.shield_face, self.shield_rim = second, SILVER

    def top(self, a):
        if self.hat in ('tall', 'diadem', 'none'):   # long hair falling back
            a.tube([(200, 170), (206, 130), (198, 96)], 26, self.hairp['b'], self.hairp['d'], self.hairp['l'], smoothc=True)
        super().top(a)
        if self.pelt:   # a white lion's pelt over the helm, the lion's head on top, its paws on the shoulders
            a.blob([(162, 196), (158, 160), (200, 132), (242, 160), (238, 196), (200, 178)], WLION['b'], WLION['d'], WLION['l'])
            for s in (-1, 1):
                a.blob([(200 + s * 18, 140), (200 + s * 34, 120, 1), (200 + s * 38, 146)], WLION['b'], WLION['d'], None, ink=4)
                a.blob(ell(200 + s * 66, 196, 16, 12), WLION['b'], WLION['d'], None, ink=4)


SHEET = Sheet(os.path.join(HERE, 'token-he'))
SHEET2 = Sheet(os.path.join(HERE, 'token-he-big'))

LOOKS = {
    'spearman': [Elf(WHITE, HEBLUE, plume=HEBLUE), Elf(WHITE, HEBLUE, hair='black', plume=WHITE), Elf(WHITE, HEBLUE, hair='grey', plume=HEBLUE)],
    'archer': [Elf(WHITE, HEBLUE, plate=None, hat='diadem'), Elf(WHITE, HEBLUE, plate=None, hat='diadem', hair='black'), Elf(WHITE, HEBLUE, plate=None, hat='hood')],
    'seaguard': [Elf(SEA, WHITE, plume=SEA), Elf(SEA, WHITE, hair='black', plume=WHITE), Elf(SEA, WHITE, hair='grey', plume=SEA)],
    'swordmaster': [Elf(WHITE, HEBLUE, plume=WHITE), Elf(WHITE, HEBLUE, hair='black', plume=WHITE), Elf(WHITE, HEBLUE, hair='grey', plume=HEBLUE)],
    'whitelion': [Elf(WHITE, GREEN_ := pal('#3e7a3e', '#1e4a1e', '#76b276'), hat='none', pelt=True), Elf(WHITE, GREEN_, hat='none', hair='black', pelt=True)],
    'phoenixguard': [Elf(PHX, GOLD, plume=PHX), Elf(PHX, GOLD, hair='black', plume=GOLD)],
    'shadow': [Elf(SHADOW, BLACKC, plate=None, hat='hood', hair='black'), Elf(SHADOW, BLACKC, plate=None, hat='hood')],
    'sister': [Elf(WHITE, GOLD, plate=None, hat='diadem'), Elf(WHITE, GOLD, plate=None, hat='diadem', hair='red')],
    'woodsman': [Elf(FUR, GREEN_, plate=None, hat='none', hair='brown', pelt=True), Elf(FUR, GREEN_, plate=None, hat='none', hair='black', pelt=True)],
}


def fam(base, looks, kits, base_mm=(25, 25)):
    for weapon, sh, suf in kits:
        k = base + suf
        SHEET.add(k, figure(looks[0], weapon, sh), base_mm)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', figure(L, weapon, sh), base_mm)


def command(base, looks, weapon):
    for role in ('champion', 'standard', 'musician'):
        L = looks[0]
        if role == 'champion':
            L = Elf(L.main, L.second, plate=SILVER, hat='tall', hair='grey', plume=GOLD, cloak=L.second)
        SHEET.add(f'{base}-{role}', figure(L, weapon, False, role), (25, 25))


fam('tow-he-spearman', LOOKS['spearman'], [('spear', 1, ''), ('spear', 0, '-spear'), ('sword', 1, '-shield')])
fam('tow-he-archer', LOOKS['archer'], [('longbow', 0, '')])
fam('tow-he-seaguard', LOOKS['seaguard'], [('spear', 1, ''), ('longbow', 1, '-ranged-shield')])
fam('tow-he-swordmaster', LOOKS['swordmaster'], [('great', 0, '')])
fam('tow-he-whitelion', LOOKS['whitelion'], [('greataxe', 0, '')])
fam('tow-he-phoenixguard', LOOKS['phoenixguard'], [('halberd', 0, '')])
fam('tow-he-shadow-warrior', LOOKS['shadow'], [('longbow', 0, '')])
fam('tow-he-sister', LOOKS['sister'], [('longbow', 0, '')])
fam('tow-he-chracian', LOOKS['woodsman'], [('greataxe', 0, ''), ('longbow', 0, '-ranged')])
for base, k in (('tow-he-spearman', 'spearman'), ('tow-he-archer', 'archer'), ('tow-he-seaguard', 'seaguard'), ('tow-he-swordmaster', 'swordmaster'),
                ('tow-he-whitelion', 'whitelion'), ('tow-he-phoenixguard', 'phoenixguard')):
    w = {'spearman': 'spear', 'seaguard': 'spear', 'swordmaster': 'great', 'whitelion': 'greataxe', 'phoenixguard': 'halberd'}.get(k, 'sword')
    command(base, LOOKS[k], w)
PRINCE = Elf(WHITE, HEBLUE, plume=WHITE, cloak=HEBLUE, hair='blond')
for weapon, sh, suf in (('sword', 1, ''), ('sword', 0, '-hand'), ('spear', 1, '-spear-shield'), ('great', 0, '-great'), ('halberd', 0, '-halberd'), ('longbow', 0, '-ranged')):
    SHEET.add('tow-he-prince' + suf, figure(PRINCE, weapon, sh, 'champion' if suf == '' else None), (25, 25))
SHEET.add('tow-he-mage', figure(Elf(WHITE, HEBLUE, plate=None, hat='diadem', hair='grey', robe=True, cloak=HEBLUE), 'staff'), (25, 25))
SHEET.add('tow-he-handmaiden', figure(Elf(WHITE, GOLD, plate=None, hat='diadem', hair='blond'), 'spear', False), (25, 25))
SHEET.add('tow-he-crew', figure(Elf(WHITE, HEBLUE, plate=None, hat='diadem'), 'sword', False), (25, 25))


# ---------------------------------------------------------------- round 2: mounted and big (10 px per mm)
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def elf_on(a, B, weapon, shield, role, cx, cy, k=1.0, lance=False):
    B.nolegs = True
    f = figure(B, 'sword' if lance else weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)
    if lance:
        a.tube([(cx - 90, cy - 110), (cx - 112, cy + 470)], 14, WHITE['b'], WHITE['d'], WHITE['l'])
        a.blob([(cx - 119, cy + 448), (cx - 112, cy + 482, 1), (cx - 105, cy + 448)], SILVER['b'], SILVER['d'], SILVER['l'])


def elf_horse(a, cx, top, k, coat=WHITE, cloth=None, barding=None):
    h = fresh(400, 800, a)
    horse(h, coat, pal('#e8e4da', '#a8a29a', '#ffffff'), cloth=cloth, barding=barding, chanfron=barding)
    embed(a, h, cx, top, 200, 60, k)


def cavalry(kind='silverhelm', role=None, look=0):
    def draw():
        a = Big(480, 960)
        a.shadow(240, 500, 108, 300)
        if kind == 'silverhelm':
            elf_horse(a, 240, 90, 1.2, WHITE, cloth=HEBLUE, barding=SILVER)
            B = Elf(SILVER, HEBLUE, plume=[WHITE, HEBLUE][look % 2], hair=['blond', 'black'][look % 2])
            elf_on(a, B, 'spear', True, role, 240, 470, 1.0, lance=role is None or role != 'musician')
        elif kind == 'dragonprince':
            elf_horse(a, 240, 90, 1.2, WHITE, cloth=PHX, barding=GOLD)
            B = Elf(GOLD, PHX, plate=GOLD, plume=PHX)
            elf_on(a, B, 'spear', True, role, 240, 470, 1.0, lance=role != 'musician')
        else:   # reaver: an unbarded horse, a light rider with a spear or a bow
            elf_horse(a, 240, 90, 1.2, pal('#c8b89a', '#887858', '#eee2c8'))
            B = Elf(WHITE, HEBLUE, plate=None, hat='diadem', hair=['blond', 'black'][look % 2])
            elf_on(a, B, 'longbow' if kind == 'reaver-bow' else 'spear', False, role, 240, 470, 1.0)
        return a
    return draw


def lion(a, cx, cy, k=1.0, coat=WLION, mane=None):
    """A great lion from above, walking, head DOWN: haunches and shoulders, four legs with paws, a shaggy mane over the neck
    and shoulders, a broad face. (The first lions looked wrong: an egg body, a tube neck, frog legs.)"""
    mane = mane or pal('#f4eee0', '#b8ae96', '#ffffff')
    x = lambda v: cx + v * k
    y = lambda v: cy + v * k
    # the tail, curling back, a dark tuft
    a.tube([(x(0), y(-170)), (x(30), y(-240)), (x(10), y(-300)), (x(40), y(-340))], 16 * k, coat['b'], coat['d'], coat['l'], smoothc=True)
    a.blob(ell(x(44), y(-352), 18 * k, 22 * k, 10), mane['d'], '#6a6050', None, ink=4)
    # legs walking: left fore and right hind forward, the others back; paws with toes
    for hip, paw in (((-56, -120), (-100, -40)), ((56, -120), (100, -196)), ((-54, 90), (-100, 30)), ((54, 90), (100, 176))):
        limb(a, (x(hip[0]), y(hip[1])), (x(paw[0]), y(paw[1])), 52 * k, 36 * k, coat)
        px, py = x(paw[0]), y(paw[1])
        a.blob(ell(px, py, 22 * k, 18 * k, 10), coat['b'], coat['d'], coat['l'], ink=4)
        for t in (-8, 0, 8):
            a.line([(px + t * k, py + 6 * k), (px + t * k, py + 16 * k)], 2.5, coat['d'])
    # haunches, the waist, the deep chest
    a.blob([(x(-70), y(-150)), (x(0), y(-185)), (x(70), y(-150)), (x(64), y(-40)), (x(52), y(20)), (x(74), y(110)), (x(0), y(150)), (x(-74), y(110)),
            (x(-52), y(20)), (x(-64), y(-40))], coat['b'], coat['d'], coat['l'])
    a.line([(x(0), y(-170)), (x(0), y(60))], 5 * k, coat['d'])
    # the mane: a big shaggy ruff over neck and shoulders
    pts = []
    for i in range(26):
        t = 2 * math.pi * i / 26
        r = (112 if i % 2 else 88) * k
        pts.append((x(0) + math.cos(t) * r, y(150) + math.sin(t) * r * 0.92, i % 2))
    a.blob(pts, mane['b'], mane['d'], mane['l'])
    # the face, forward: broad brow, muzzle, dark nose, amber eyes, small ears in the mane
    for s in (-1, 1):
        a.blob(ell(x(s * 44), y(124), 16 * k, 14 * k), coat['d'], '#6a6050', None, ink=4)
    a.blob([(x(-56), y(150)), (x(-48), y(122)), (x(0), y(110)), (x(48), y(122)), (x(56), y(150)), (x(40), y(210)), (x(0), y(236)), (x(-40), y(210))],
           coat['b'], coat['d'], coat['l'])
    a.blob(ell(x(0), y(214), 30 * k, 22 * k, 12), coat['l'], coat['b'], None, ink=3)
    a.blob([(x(-13), y(204)), (x(13), y(204)), (x(0), y(222), 1)], '#4a3a30', '#2a1a14', None, ink=3)
    for s in (-1, 1):
        a.blob(ell(x(s * 22), y(170), 8 * k, 6 * k), '#e0a020', '#8a5a08', None, ink=3)
        a.dot(x(s * 22), y(171), 3 * k, INK)


def war_lion():
    a = Big(480, 960)
    a.shadow(240, 480, 120, 300)
    lion(a, 240, 520, 1.12)
    return a


def eagle():
    a = Big(650, 650)
    cx = 325
    a.shadow(cx, 330, 260, 200)
    BRN = pal('#8a6a42', '#4a3420', '#c09a6a')
    for s in (-1, 1):   # wings spread wide
        pts = [(cx + s * 40, 250), (cx + s * 160, 170), (cx + s * 300, 150, 1), (cx + s * 260, 230), (cx + s * 310, 270, 1), (cx + s * 250, 300),
               (cx + s * 290, 350, 1), (cx + s * 200, 360), (cx + s * 60, 380)]
        a.blob(pts, BRN['b'], BRN['d'], BRN['l'])
        for i in range(5):
            a.line([(cx + s * (80 + i * 40), 210 + i * 8), (cx + s * (100 + i * 40), 330 + i * 4)], 4, BRN['d'])
    a.blob([(cx - 40, 160), (cx, 120), (cx + 40, 160), (cx + 30, 300), (cx - 30, 300)], BRN['d'], '#2a1a0a', None)   # the tail, back
    a.blob(ell(cx, 300, 70, 110, 14), BRN['b'], BRN['d'], BRN['l'])
    from tow_emp_big import eagle_head
    eagle_head(a, (cx, 410), 0.9, pal('#f0ece0', '#b0a890', '#ffffff'))
    return a


def chariot(kind='tiranoc'):
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 220, 520)
        a.tube([(cx, 470), (cx, 1000)], 18, WHITE['b'], WHITE['d'], WHITE['l'])
        # an elegant car: curved white-and-blue body, gilded rails, slim wheels with blades
        for s in (-1, 1):
            a.blob([(cx + s * 150, 200), (cx + s * 178, 200), (cx + s * 180, 340), (cx + s * 178, 480), (cx + s * 150, 480)], SILVER['b'], SILVER['d'], SILVER['l'])
            a.blob([(cx + s * 178, 330), (cx + s * 260, 344, 1), (cx + s * 178, 356)], SILVER['b'], SILVER['d'], None, sharp=True, ink=3)
        a.blob([(cx - 150, 190), (cx + 150, 190), (cx + 156, 420), (cx, 500, 1), (cx - 156, 420)], HEBLUE['b'], HEBLUE['d'], HEBLUE['l'])
        a.blob([(cx - 126, 214), (cx + 126, 214), (cx + 130, 404), (cx, 470), (cx - 130, 404)], WHITE['b'], WHITE['d'], WHITE['l'], ink=3)
        crew = LOOKS['whitelion'] if kind == 'lion' else LOOKS['spearman']
        elf_on(a, crew[0], 'greataxe' if kind == 'lion' else 'spear', False, None, cx - 64, 320, 0.95)
        elf_on(a, crew[1], 'greataxe' if kind == 'lion' else 'longbow', False, None, cx + 68, 300, 0.95)
        for x in (cx - 90, cx + 90):
            if kind == 'lion':
                lion(a, x, 760, 0.82)
            else:
                elf_horse(a, x, 560, 0.82, WHITE, barding=None)
        return a
    return draw


def skycutter():
    """A Lothern Skycutter: a light skiff pulled by a great swiftfeather roc, crew aboard."""
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 260, 520)
    a.blob([(cx - 140, 180), (cx + 140, 180), (cx + 150, 420), (cx, 560, 1), (cx - 150, 420)], WHITE['b'], WHITE['d'], WHITE['l'])
    a.blob([(cx - 112, 210), (cx + 112, 210), (cx + 118, 400), (cx, 510), (cx - 118, 400)], SEA['b'], SEA['d'], SEA['l'], ink=3)
    elf_on(a, LOOKS['seaguard'][0], 'spear', False, None, cx - 50, 300, 0.95)
    elf_on(a, LOOKS['seaguard'][1], 'longbow', False, None, cx + 54, 340, 0.95)
    a.line([(cx - 40, 540), (cx - 30, 720)], 4, '#e8e2d0'); a.line([(cx + 40, 540), (cx + 30, 720)], 4, '#e8e2d0')
    ROC = pal('#e8e2d0', '#a8a08a', '#ffffff')
    for s in (-1, 1):
        a.blob([(cx + s * 30, 760), (cx + s * 170, 660), (cx + s * 310, 620, 1), (cx + s * 260, 740), (cx + s * 300, 800, 1), (cx + s * 200, 820), (cx + s * 50, 860)],
               ROC['b'], ROC['d'], ROC['l'])
    a.blob(ell(cx, 830, 70, 120, 14), ROC['b'], ROC['d'], ROC['l'])
    from tow_emp_big import eagle_head
    eagle_head(a, (cx, 960), 0.9, pal('#3a6ab8', '#1c386e', '#86aef0'))
    return a


def bolt_thrower():
    a = Big(650, 650)
    cx = 325
    a.shadow(cx, 330, 250, 240)
    a.tube([(cx, 140), (cx, 560)], 44, WHITE['b'], WHITE['d'], WHITE['l'])
    a.tube([(cx - 220, 280), (cx - 150, 400), (cx, 430), (cx + 150, 400), (cx + 220, 280)], 22, HEBLUE['b'], HEBLUE['d'], HEBLUE['l'], smoothc=True)
    for s in (-1, 1):
        a.blob(ell(cx + s * 220, 274, 22, 18), GOLD['b'], GOLD['d'], GOLD['l'], ink=4)
    a.line([(cx - 220, 280), (cx, 220), (cx + 220, 280)], 4, '#e8e2d0')
    for dx in (-12, 0, 12):
        a.tube([(cx + dx, 230), (cx + dx, 600)], 6, WOOD['l'], WOOD['d'])
    from tow_emp_big import eagle_head
    eagle_head(a, (cx, 530), 0.55, pal('#e0c060', '#a08020', '#fff0a0'))
    return a


def he_dragon(colour='sun', rider=True):
    def draw():
        P = {'sun': (pal('#c03a22', '#6a1a0e', '#f0784e'), pal('#f0c040', '#a07a10', '#fff0a0')),
             'moon': (pal('#c8ccd6', '#7a808e', '#f4f6fa'), pal('#8aa0c8', '#4a5a7a', '#c4d4f0')),
             'star': (pal('#2a3a7a', '#121a42', '#6a7ac0'), pal('#c8c0e8', '#8a80aa', '#f0ecff'))}[colour]
        a = woc_dragon(1, P[0], P[1], wingp=P[0])()
        if rider:
            elf_on(a, PRINCE, 'spear', True, 'champion', 325, 520, 1.05)
        return a
    return draw


def phoenix(kind='flame'):
    def draw():
        a = Big(650, 1300)
        cx = 325
        FL = pal('#ff7a1a', '#c0300a', '#ffe08a') if kind == 'flame' else pal('#8ad8ff', '#2a7ab0', '#e8faff')
        BODY = pal('#e04a1a', '#8a1a08', '#ffa060') if kind == 'flame' else pal('#c8e8f8', '#6a9ab8', '#ffffff')
        a.shadow(cx, 650, 260, 480)
        a.blob([(cx - 60, 500), (cx - 90, 260), (cx - 30, 120, 1), (cx, 220), (cx + 30, 120, 1), (cx + 90, 260), (cx + 60, 500)], FL['b'], FL['d'], FL['l'])   # tail
        for s in (-1, 1):
            pts = [(cx + s * 40, 620), (cx + s * 180, 470), (cx + s * 320, 420, 1), (cx + s * 270, 540), (cx + s * 320, 600, 1), (cx + s * 250, 660),
                   (cx + s * 300, 740, 1), (cx + s * 180, 740), (cx + s * 60, 760)]
            a.blob(pts, FL['b'], FL['d'], FL['l'])
            for i in range(4):
                a.line([(cx + s * (70 + i * 50), 600 + i * 6), (cx + s * (110 + i * 50), 720)], 5, FL['d'])
        a.blob(ell(cx, 680, 90, 180, 14), BODY['b'], BODY['d'], BODY['l'])
        from tow_emp_big import eagle_head
        eagle_head(a, (cx, 880), 1.0, BODY)
        a.blob([(cx - 20, 800), (cx, 740, 1), (cx + 20, 800)], FL['b'], FL['d'], None)
        return a
    return draw


BIG = {}
for role in (None, 'champion', 'standard', 'musician'):
    suf = f'-{role}' if role else ''
    BIG['tow-he-silverhelm' + suf] = (cavalry('silverhelm', role), (30, 60), 1.6)
    BIG['tow-he-dragonprince' + suf] = (cavalry('dragonprince', role), (30, 60), 1.6)
    BIG['tow-he-reaver' + suf] = (cavalry('reaver', role), (30, 60), 1.6)
BIG['tow-he-reaver-ranged'] = (cavalry('reaver-bow'), (30, 60), 1.6)
BIG['tow-he-war-lion'] = (lambda: war_lion(), (30, 60), 1.6)
BIG['tow-he-eagle'] = (lambda: eagle(), (50, 50), 1.3)
BIG['tow-he-tiranoc-chariot'] = (chariot('tiranoc'), (50, 100), 1.3)
BIG['tow-he-lion-chariot'] = (chariot('lion'), (50, 100), 1.3)
BIG['tow-he-skycutter'] = (lambda: skycutter(), (50, 100), 1.3)
BIG['tow-he-bolt-thrower'] = (lambda: bolt_thrower(), (50, 50), 1.3)
BIG['tow-he-sun-dragon'] = (he_dragon('sun'), (60, 100), 1.3)
BIG['tow-he-moon-dragon'] = (he_dragon('moon'), (60, 100), 1.3)
BIG['tow-he-star-dragon'] = (he_dragon('star'), (60, 100), 1.3)
BIG['tow-he-flamespyre-phoenix'] = (phoenix('flame'), (50, 100), 1.3)
BIG['tow-he-frostheart-phoenix'] = (phoenix('frost'), (50, 100), 1.3)
BIGV = {'tow-he-silverhelm': [cavalry('silverhelm', None, 1)], 'tow-he-reaver': [cavalry('reaver', None, 1)]}
for k, (fn, base, ov) in BIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))
    for i, vf in enumerate(BIGV.get(k, []), 1):
        SHEET2.add(f'{k}#v{i}', vf, base, ov, canvas(base, ov))


def preview():
    EMP.SHEET, keep = SHEET, EMP.SHEET
    EMP.REGIMENTS, keep_r = [(['tow-he-spearman-champion', 'tow-he-spearman-standard', 'tow-he-spearman-musician'], 'tow-he-spearman'),
                             (['tow-he-swordmaster-champion', 'tow-he-swordmaster-standard', 'tow-he-swordmaster-musician'], 'tow-he-swordmaster'),
                             (['tow-he-phoenixguard-champion', 'tow-he-phoenixguard-standard', 'tow-he-phoenixguard-musician'], 'tow-he-phoenixguard'),
                             (['tow-he-whitelion-champion', 'tow-he-whitelion-standard', 'tow-he-whitelion-musician'], 'tow-he-whitelion')], EMP.REGIMENTS
    EMP.preview('High Elf Realms tokens, round 1 (on foot) — PREVIEW, not in the game', 'tow-redraw-he-kits.png',
                [('SPEARMEN, SEA GUARD, ARCHERS', lambda k: any(x in k for x in ('spearman', 'seaguard', 'archer'))),
                 ('SWORDMASTERS, WHITE LIONS, PHOENIX GUARD', lambda k: any(x in k for x in ('swordmaster', 'whitelion', 'phoenixguard'))),
                 ('SHADOW WARRIORS, SISTERS OF AVELORN, CHRACIAN WOODSMEN', lambda k: any(x in k for x in ('shadow', 'sister', 'chracian'))),
                 ('PRINCE (6 kits), MAGE, HANDMAIDEN, CREW', lambda k: True)])
    EMP.SHEET, EMP.REGIMENTS = keep, keep_r


# --- NEW ART (no-picture units): Drakemaster (a drake and its elf), Merwyrm (a sea serpent) ---
def drakemaster():
    """50 x 75 mm x 1.3: a small wingless-looking drake (a Dragon drawing at 0.82) with an elf handler astride."""
    a = Big(650, 975)
    a.shadow(325, 490, 240, 420)
    P = pal('#b8402a', '#5e1a10', '#e8785a')
    d = woc_dragon(1, P, pal('#e0c070', '#8a6a20', '#fff0b0'), wingp=pal('#d86a3a', '#7a2a10', '#f8a070'))()
    embed(a, d, 325, 500, 325, 540, 0.84)
    elf_on(a, Elf(WHITE, PHX, plume=PHX, plate=SILVER), 'spear', True, 'champion', 325, 470, 0.9)
    return a


def merwyrm():
    """50 x 100 mm x 1.3: a sea serpent: a long coiling sea-green body, a fin ridge, a spiny dragon head, splayed fins."""
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 250, 540)
    S = pal('#2e8a8a', '#134a4e', '#6acaca')
    FINP = pal('#3a6ab8', '#1c386e', '#86aef0')
    path = [(cx + 40, 120), (cx - 130, 300), (cx + 130, 480), (cx - 120, 660), (cx + 100, 840), (cx, 980)]
    a.tube(path, 110, S['b'], S['d'], S['l'], smoothc=True)
    a.tube(path, 50, pal('#d8e8c0', '#98a888', '#f4ffe0')['b'], '#98a888', '#f4ffe0', smoothc=True)
    for (x0, y0) in path[1:5]:   # fins out of each coil
        for s in (-1, 1):
            a.blob([(x0 + s * 50, y0 - 30), (x0 + s * 150, y0 - 10, 1), (x0 + s * 130, y0 + 40, 1), (x0 + s * 50, y0 + 40)], FINP['b'], FINP['d'], FINP['l'])
    for (x0, y0) in path[:5]:
        a.blob([(x0 - 14, y0 - 40), (x0, y0 - 100, 1), (x0 + 14, y0 - 40)], FINP['b'], FINP['d'], None, sharp=True, ink=3)
    a.tube([(cx, 980), (cx, 1060)], 120, S['b'], S['d'], S['l'], smoothc=True)
    dragon_head(a, (cx, 1090), (0, 1), S, horns=FINP, eye='#ffe066', size=1.0)
    a.blob([(cx - 60, 1000), (cx, 940, 1), (cx + 60, 1000)], FINP['b'], FINP['d'], FINP['l'])
    return a


BIG_NEW = {'tow-he-drakemaster': (lambda: drakemaster(), (50, 75), 1.3), 'tow-he-merwyrm': (lambda: merwyrm(), (50, 100), 1.3)}
for k, (fn, base, ov) in BIG_NEW.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))


# ---------------------------------------------------------------- into the game:
# python3 tools/art/tow_redraw.py write he
import tow_token_lib as _TL  # noqa: E402
ALIAS = {}   # drawn key -> the manifest picture it replaces, where the names differ
globals().update(_TL.wire_army('he', [S_ for S_ in (globals().get('SHEET'), globals().get('SHEET2')) if S_], ALIAS))



if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'svg':
        SHEET.write_svg()
    elif cmd == 'svgbig':
        SHEET2.write_svg()
    elif cmd == 'preview':
        preview()
    elif cmd == 'preview2':
        big_preview(SHEET2, 'High Elf Realms round 2 — Silver Helms, Dragon Princes, Reavers, War Lions, Eagle, chariots, Skycutter, Bolt Thrower, dragons, phoenixes (PREVIEW)', 'tow-redraw-he-big.png')
