# KINGDOM OF KNIGHTLAND as TOKENS — PREVIEW ONLY (every race previewed, alphabetically; not in the game).
# Knights in plate with heraldic colours (each knight his own pair, mixed through a unit), peasants in drab cloth; the shared
# human figure (tow_humans.py) and the Empire figure's weapons (tow_redraw_emp.figure). Two sheets.
#
#   python3 tools/art/tow_redraw_brt.py svg | svgbig ; tools/art/token-svg/shot.sh <dir> <h> ; preview | preview2
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, legs, torso, haft, sword, spear, round_shield, shape_shield,
                           banner_pole, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_lib import Sheet
from tow_humans import Human, WHITE, BLACKC, BLUE, YELLOW, GREENC, PURPLE, STEEL, limb3, left_free
import tow_redraw_emp as EMP
from tow_redraw_emp import figure, big_preview
from tow_woc_big import Big, embed, horse, fresh, MANE, BAY

PX = 10
TAN = pal('#b89a6a', '#7a603a', '#dcc49a')
DRAB = pal('#7a6a4e', '#463a28', '#a8987a')
GRAIL = pal('#d8b040', '#8a6a14', '#fff0a0')
GHOST = pal('#5aa86a', '#2a6a3a', '#a8e8b4')
HERALDRY = [(BLUE, YELLOW), (RED, WHITE), (GREENC, YELLOW), (PURPLE, WHITE), (YELLOW, RED), (WHITE, BLUE)]


class Knight(Human):
    def __init__(self, i=0, plate=STEEL, plume=None, cloak=None, grail=False):
        m, s = HERALDRY[i % len(HERALDRY)]
        super().__init__(m, s, plate=plate, hat='sallet', plume=plume or s, cloak=cloak)
        self.shield_face = m           # a plain shield in his colour (no heraldry on shields)
        self.shield_rim = GOLD if grail else STEEL
        self.flag = (m, s)
        self.heraldry = (m, s)


def peasant(hat='hood', i=0, plate=None):
    B = Human([TAN, DRAB, TAN][i % 3], [DRAB, TAN, BLUE][i % 3], plate=plate, hat=hat, hair=['brown', 'blond', 'black'][i % 3], beard=i % 2 == 1)
    B.shield_face, B.shield_rim = BLUE, WOOD
    B.flag = (BLUE, YELLOW)
    return B


SHEET = Sheet(os.path.join(HERE, 'token-brt'))
SHEET2 = Sheet(os.path.join(HERE, 'token-brt-big'))
MAA = [peasant('kettle', 0, IRON), peasant('hood', 1, IRON), peasant('kettle', 2, IRON)]
BOW = [peasant('hood', 0), peasant('cap', 1), peasant('hood', 2)]
FOOTKN = [Knight(i) for i in range(4)]


def fam(base, looks, kits, size=(25, 25)):
    for weapon, sh, suf in kits:
        k = base + suf
        SHEET.add(k, figure(looks[0], weapon, sh), size)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', figure(L, weapon, sh), size)


fam('tow-brt-man-at-arms', MAA, [('halberd', 1, ''), ('spear', 1, '-spear-shield'), ('sword', 1, '-shield')])
fam('tow-brt-bowman', BOW, [('longbow', 0, '')])
fam('tow-brt-yeoman-guard', MAA, [('halberd', 1, ''), ('spear', 1, '-spear-shield')])
fam('tow-brt-foot-knight', FOOTKN, [('sword', 1, ''), ('great', 0, '-great')])
fam('tow-brt-squire', [peasant('cap', 1, None), peasant('hood', 0, None)], [('longbow', 0, '')])
for base, looks, w in (('tow-brt-man-at-arms', MAA, 'halberd'), ('tow-brt-bowman', BOW, 'longbow'), ('tow-brt-foot-knight', FOOTKN, 'sword')):
    for role in ('champion', 'standard', 'musician'):
        L = looks[0] if role != 'champion' else Knight(5)
        SHEET.add(f'{base}-{role}', figure(L, 'sword' if role == 'champion' else w, role == 'champion', role), (25, 25))
LORD = Knight(0, cloak=BLUE, plume=WHITE)
for weapon, sh, suf in (('sword', 1, ''), ('great', 0, '-great'), ('spear', 1, '-spear-shield')):
    SHEET.add('tow-brt-lord' + suf, figure(LORD, weapon, sh), (25, 25))
BSB = Knight(1)


def lord_bsb():
    a = Art(); a.shadow()
    from tow_humans import flag, right_sword
    flag(a, BLUE, YELLOW, (220, 176), (262, 20))
    BSB.body(a); right_sword(a, BSB); left_free(a, BSB); BSB.top(a)
    return a


SHEET.add('tow-brt-lord-bsb', lambda: lord_bsb(), (25, 25))
SHEET.add('tow-brt-sergeant', figure(peasant('kettle', 1, STEEL), 'halberd', False), (25, 25))
SHEET.add('tow-brt-pilgrim', figure(Human(DRAB, WHITE, hat='none', hair='grey', robe=True), 'flail'), (25, 25))
SHEET.add('tow-brt-grail-monk', figure(Human(WHITE, GRAIL, hat='hood', robe=True), 'staff'), (25, 25))
SHEET.add('tow-brt-damsel', figure(Human(GREENC, WHITE, hat='diadem', hair='blond', robe=True, cloak=GREENC), 'staff'), (25, 25))
SHEET.add('tow-brt-prophetess', figure(Human(WHITE, GRAIL, hat='diadem', hair='red', robe=True, cloak=BLUE), 'staff'), (25, 25))
SHEET.add('tow-brt-peasant-crew', figure(peasant('hood', 2), 'sword', False), (25, 25))


def reliquae():
    """The Grail Reliquae: a holy relic on a litter borne by pilgrims."""
    a = Art(); a.shadow(200, 220, 150, 130)
    for x, y in ((130, 140), (270, 140), (130, 300), (270, 300)):
        a.blob(ell(x, y, 30, 30), DRAB['b'], DRAB['d'], DRAB['l'])
        a.blob(ell(x, y + 6, 18, 16), pal('#e0ae88', '#a0704e', '#f8d4b4')['b'], '#a0704e', None, ink=3)
    for x in (130, 270):
        a.tube([(x, 110), (x, 330)], 12, WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob([(150, 160), (250, 160), (250, 280), (150, 280)], GRAIL['b'], GRAIL['d'], GRAIL['l'], sharp=True)
    a.blob(ell(200, 220, 30, 30), WHITE['b'], WHITE['d'], WHITE['l'])
    a.blob([(194, 170), (206, 170), (206, 270), (194, 270)], GOLD['d'], '#5a4010', None, sharp=True, ink=0)
    return a


SHEET.add('tow-brt-reliquae', lambda: reliquae(), (25, 25))


# ---------------------------------------------------------------- mounted and big (10 px per mm)
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def on_horse(a, B, weapon, shield, role, cx, cy, k=1.0, lance=False):
    B.nolegs = True
    f = figure(B, 'sword' if lance else weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)
    if lance:
        m, s = getattr(B, 'heraldry', (BLUE, YELLOW))
        a.tube([(cx - 90, cy - 110), (cx - 112, cy + 470)], 15, m['b'], m['d'], m['l'])
        for t in range(0, 560, 70):   # the lance painted in bands
            a.line([(cx - 90 - 22 * t / 580, cy - 100 + t), (cx - 92 - 22 * (t + 30) / 580, cy - 70 + t)], 15, s['b'])
        a.blob([(cx - 119, cy + 448), (cx - 112, cy + 482, 1), (cx - 105, cy + 448)], STEEL['b'], STEEL['d'], STEEL['l'])


def brt_horse(a, cx, top, k, coat=WHITE, cloth=None, barding=STEEL, winged=False):
    h = fresh(400, 800, a)
    horse(h, coat, pal('#e8e4da', '#a8a29a', '#ffffff') if coat is WHITE else MANE, cloth=cloth, barding=barding, chanfron=barding)
    if winged:   # pegasus wings, swept back between the legs, over the body
        for s in (-1, 1):
            h.blob([(200 + s * 50, 420), (200 + s * 150, 320), (200 + s * 196, 220, 1), (200 + s * 170, 330), (200 + s * 196, 380, 1), (200 + s * 150, 440), (200 + s * 60, 470)],
                   WHITE['b'], WHITE['d'], WHITE['l'])
            for i in range(3):
                h.line([(200 + s * (80 + i * 30), 430), (200 + s * (120 + i * 26), 300 + i * 40)], 4, WHITE['d'])
    embed(a, h, cx, top, 200, 60, k)


def knight(kind='realm', role=None, i=0):
    def draw():
        a = Big(480, 960)
        a.shadow(240, 500, 108, 300)
        if kind == 'green':
            brt_horse(a, 240, 90, 1.2, GHOST, cloth=GHOST, barding=GHOST)
            B = Human(GHOST, GHOST, plate=GHOST, hat='sallet', plume=GHOST)
            on_horse(a, B, 'great', False, None, 240, 470, 1.0)
            return a
        K = Knight(i, plate=GRAIL if kind == 'grail' else STEEL, grail=kind == 'grail', plume=WHITE if kind == 'grail' else None)
        if kind == 'errant':
            K.plate = STEEL
        m, s = K.heraldry
        brt_horse(a, 240, 90, 1.2, WHITE if i % 2 == 0 else BAY, cloth=m, barding=GRAIL if kind == 'grail' else STEEL, winged=kind == 'pegasus')
        if kind == 'questing':
            on_horse(a, K, 'great', False, role, 240, 470, 1.0)
        else:
            on_horse(a, K, 'spear', True, role, 240, 470, 1.0, lance=role != 'musician')
        return a
    return draw


def mounted_yeoman(i=0):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 420, 92, 250)
        h = fresh(400, 800, a)
        horse(h, BAY, MANE)
        embed(a, h, 200, 70, 200, 60, 1.0)
        B = peasant('kettle', i, IRON)
        B.nolegs = True
        f = figure(B, 'spear', True)()
        B.nolegs = False
        embed(a, f, 200, 390, 200, 220, 0.9, drop_shadow=True)
        return a
    return draw


def trebuchet():
    """60 x 100 mm x 1.3 = 780 x 1300: a tall frame, the long throwing arm swung back, the counterweight box forward."""
    a = Big(780, 1300)
    cx = 390
    a.shadow(cx, 650, 300, 520)
    a.blob([(cx - 210, 280), (cx + 210, 280), (cx + 210, 1040), (cx - 210, 1040)], LEATH['b'], LEATH['d'], None, sharp=True)
    for yy in range(320, 1040, 60):
        a.line([(cx - 200, yy), (cx + 200, yy)], 4, LEATH['d'])
    for s in (-1, 1):
        a.tube([(cx + s * 230, 240), (cx + s * 230, 1080)], 44, WOOD['b'], WOOD['d'], WOOD['l'])
        a.tube([(cx + s * 230, 640), (cx + s * 120, 560)], 30, WOOD['b'], WOOD['d'], WOOD['l'])
    a.tube([(cx - 250, 640), (cx + 250, 640)], 36, WOOD['b'], WOOD['d'], WOOD['l'])
    a.tube([(cx, 120), (cx, 900)], 34, WOOD['b'], WOOD['d'], WOOD['l'])   # the throwing arm, back
    a.blob([(cx - 120, 840), (cx + 120, 840), (cx + 120, 1000), (cx - 120, 1000)], WOOD['d'], '#2a1a0a', WOOD['b'], sharp=True)   # counterweight
    a.line([(cx, 120), (cx - 60, 200), (cx + 60, 200), (cx, 120)], 4, '#e8e2d0')
    a.blob(ell(cx, 200, 40, 36), pal('#8a8a86', '#4e4e4a', '#c0c0b8')['b'], '#4e4e4a', '#c0c0b8')
    return a


BIG = {}
for role in (None, 'champion', 'standard', 'musician'):
    suf = f'-{role}' if role else ''
    for kind, key in (('realm', 'knight'), ('errant', 'knight-errant'), ('questing', 'questing-knight'), ('grail', 'grail-knight'), ('pegasus', 'pegasus-knight')):
        BIG[f'tow-brt-{key}{suf}'] = (knight(kind, role, {'realm': 0, 'errant': 1, 'questing': 3, 'grail': 0, 'pegasus': 5}[kind] if role is None else 4), (30, 60), 1.6)
BIG['tow-brt-lord-mounted'] = (knight('realm', 'champion', 0), (30, 60), 1.6)
BIG['tow-brt-spirit-knight'] = (knight('green'), (30, 60), 1.6)
BIG['tow-brt-mounted-yeoman'] = (mounted_yeoman(0), (25, 50), 1.6)
BIG['tow-brt-trebuchet'] = (lambda: trebuchet(), (60, 100), 1.3)
BIGV = {'tow-brt-knight': [knight('realm', None, i) for i in (1, 2, 3, 4, 5)], 'tow-brt-knight-errant': [knight('errant', None, i) for i in (2, 4, 5)],
        'tow-brt-grail-knight': [knight('grail', None, i) for i in (1, 3)], 'tow-brt-mounted-yeoman': [mounted_yeoman(i) for i in (1, 2)]}
for k, (fn, base, ov) in BIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))
    for j, vf in enumerate(BIGV.get(k, []), 1):
        SHEET2.add(f'{k}#v{j}', vf, base, ov, canvas(base, ov))


# ---------------------------------------------------------------- added 2026-11: units that had no picture
import tow_machines as M  # noqa: E402


def ballista():
    """Ballista 50 x 50 x 1.3 = 650: the bolt thrower's frame on a small base, peasant crew beside it."""
    a = Big(650, 650)
    a.shadow(325, 330, 250, 260)
    embed(a, M.bolt_thrower()(), 325, 325, 325, 487, 0.66, drop_shadow=True)
    return a


SHEET2.add('tow-brt-ballista', lambda: ballista(), (50, 50), 1.3, canvas((50, 50), 1.3))


def preview():
    EMP.SHEET, keep = SHEET, EMP.SHEET
    EMP.REGIMENTS, keep_r = [(['tow-brt-man-at-arms-champion', 'tow-brt-man-at-arms-standard', 'tow-brt-man-at-arms-musician'], 'tow-brt-man-at-arms'),
                             (['tow-brt-bowman-champion', 'tow-brt-bowman-standard', 'tow-brt-bowman-musician'], 'tow-brt-bowman'),
                             (['tow-brt-foot-knight-champion', 'tow-brt-foot-knight-standard', 'tow-brt-foot-knight-musician'], 'tow-brt-foot-knight')], EMP.REGIMENTS
    EMP.preview('Kingdom of Knightland tokens, round 1 (on foot) — PREVIEW, not in the game', 'tow-redraw-brt-kits.png',
                [('MEN-AT-ARMS, YEOMEN GUARD', lambda k: 'man-at-arms' in k or 'yeoman' in k), ('PEASANT BOWMEN, SQUIRES', lambda k: 'bowman' in k or 'squire' in k),
                 ('KNIGHTS OF THE REALM ON FOOT (each his own colours)', lambda k: 'foot-knight' in k),
                 ('LORD (3 kits), BSB, SERGEANT, PILGRIMS, RELIQUAE, GRAIL MONK, DAMSEL, PROPHETESS, CREW', lambda k: True)])
    EMP.SHEET, EMP.REGIMENTS = keep, keep_r


# ---------------------------------------------------------------- into the game:
# python3 tools/art/tow_redraw.py write brt
import tow_token_lib as _TL  # noqa: E402
ALIAS = {}   # drawn key -> the manifest picture it replaces, where the names differ
globals().update(_TL.wire_army('brt', [S_ for S_ in (globals().get('SHEET'), globals().get('SHEET2')) if S_], ALIAS))



if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'svg':
        SHEET.write_svg()
    elif cmd == 'svgbig':
        SHEET2.write_svg()
    elif cmd == 'preview':
        preview()
    elif cmd == 'preview2':
        big_preview(SHEET2, 'Kingdom of Knightland round 2 — Knights of the Realm, Errant, Questing, Grail, Pegasus; lord, Spirit Knight, Mounted Yeomen, Trebuchet (PREVIEW)', 'tow-redraw-brt-big.png')
