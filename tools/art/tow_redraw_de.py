# DARK ELVES as TOKENS — PREVIEW ONLY (not in the game).
# The High Elves' elf (tow_redraw_he.Elf) in black, purple and dark steel; the shared weapons (tow_redraw_emp.figure).
#
#   python3 tools/art/tow_redraw_de.py svg | svgbig ; tools/art/token-svg/shot.sh <dir> <h> ; preview | preview2
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, legs, torso, haft, sword, spear, chain, INK, GOLD, BRASS, RED,
                           METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_svg4 import skull
from tow_token_lib import Sheet
from tow_humans import BLACKC, PURPLE, STEEL, flag
import tow_redraw_emp as EMP
from tow_redraw_emp import figure, big_preview
from tow_redraw_he import Elf
from tow_woc_big import Big, embed, fresh, horse, wings, four_legs, dragon_head, dragon as woc_dragon, MANE

PX = 10
DPUR = pal('#4a2a5e', '#22122e', '#7a5a92')
DARKS = pal('#5a5e6a', '#2a2c34', '#8e94a2')
SEAG = pal('#2a4a4a', '#122424', '#5a8080')
SKINW = pal('#f0d4c4', '#b09080', '#fff0e8')
WHAIR = pal('#c8303a', '#7a101a', '#f0707a')
COLD = pal('#4a6a4a', '#22382a', '#7a9a78')


def de(main=BLACKC, second=DPUR, plate=DARKS, hat='tall', hair='black', plume=None, cloak=None, robe=False):
    B = Elf(main, second, plate=plate, hat=hat, hair=hair, plume=plume or DPUR, cloak=cloak, robe=robe)
    B.shield_face, B.shield_rim = BLACKC, DARKS
    B.flag = (DPUR, None)
    return B


def witch(i=0):
    B = de(pal('#6a1a2a', '#360a14', '#9a4a5a'), BLACKC, plate=None, hat='diadem', hair='red')
    B.hairp = [WHAIR, pal('#2a2622', '#100e0c', '#4a4440'), pal('#e8e0d0', '#a8a090', '#ffffff')][i % 3]
    B.up = B.fore = SKINW
    return B


SHEET = Sheet(os.path.join(HERE, 'token-de'))
SHEET2 = Sheet(os.path.join(HERE, 'token-de-big'))
WARR = [de(), de(hair='grey'), de(plume=BLACKC)]
XBOW = [de(), de(hair='grey'), de(hat='hood')]
CORS = [de(SEAG, BLACKC, plate=None, hat='hood', cloak=SEAG), de(SEAG, BLACKC, plate=None, hat='diadem', cloak=SEAG), de(SEAG, BLACKC, plate=None, hat='hood', hair='grey', cloak=SEAG)]
BG = [de(BLACKC, DPUR, plume=DPUR), de(BLACKC, DPUR, plume=BLACKC)]
EXE = [de(BLACKC, RED, plume=RED), de(BLACKC, RED, hair='grey', plume=RED)]
SHADE = [de(DARKS, BLACKC, plate=None, hat='hood'), de(DARKS, BLACKC, plate=None, hat='hood', hair='grey')]
WITCH = [witch(0), witch(1), witch(2)]


def fam(base, looks, kits):
    for weapon, sh, suf in kits:
        k = base + suf
        SHEET.add(k, figure(looks[0], weapon, sh), (25, 25))
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', figure(L, weapon, sh), (25, 25))


fam('tow-de-warrior', WARR, [('spear', 1, ''), ('sword', 1, '-shield'), ('spear', 0, '-spear')])
fam('tow-de-crossbow', XBOW, [('crossbow', 0, ''), ('crossbow', 1, '-ranged-shield')])
fam('tow-de-corsair', CORS, [('paired', 0, ''), ('pistols', 0, '-ranged')])
fam('tow-de-witchelf', WITCH, [('knives', 0, '')])
fam('tow-de-executioner', EXE, [('great', 0, '')])
fam('tow-de-blackguard', BG, [('halberd', 0, '')])
fam('tow-de-shade', SHADE, [('crossbow', 0, ''), ('great', 0, '-great')])
fam('tow-de-sister-of-slaughter', [witch(2), witch(0)], [('knives', 0, '')])
for base, looks, w in (('tow-de-warrior', WARR, 'spear'), ('tow-de-crossbow', XBOW, 'crossbow'), ('tow-de-corsair', CORS, 'paired'),
                       ('tow-de-witchelf', WITCH, 'knives'), ('tow-de-executioner', EXE, 'great'), ('tow-de-blackguard', BG, 'halberd')):
    for role in ('champion', 'standard', 'musician'):
        SHEET.add(f'{base}-{role}', figure(looks[0], 'sword' if role == 'champion' else w, role == 'champion' and w == 'spear', role), (25, 25))
LORD = de(BLACKC, DPUR, plume=DPUR, cloak=DPUR)
for weapon, sh, suf in (('sword', 1, ''), ('sword', 0, '-hand'), ('great', 0, '-great'), ('halberd', 0, '-halberd'), ('spear', 1, '-spear-shield'), ('pistols', 0, '-ranged')):
    SHEET.add('tow-de-dreadlord' + suf, figure(LORD, weapon, sh), (25, 25))
SHEET.add('tow-de-sorceress', figure(de(BLACKC, DPUR, plate=None, hat='diadem', hair='black', robe=True, cloak=DPUR), 'staff'), (25, 25))
SHEET.add('tow-de-hag', figure(witch(0), 'knives'), (25, 25))


# ---------------------------------------------------------------- big (10 px per mm)
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def on_it(a, B, weapon, shield, role, cx, cy, k=1.0):
    B.nolegs = True
    f = figure(B, weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


def cold_one(a, cx, top, k=1.0):
    """A cold one: a great running reptile, tail behind, clawed legs, a toothed snout forward."""
    x = lambda v: cx + v * k
    y = lambda v: top + v * k
    a.tube([(x(0), y(300)), (x(30), y(200)), (x(-10), y(110)), (x(20), y(30))], 46 * k, COLD['b'], COLD['d'], COLD['l'], smoothc=True)
    for hip, paw in (((-60, 330), (-110, 270)), ((60, 330), (110, 270)), ((-56, 520), (-104, 590)), ((56, 520), (104, 590))):
        limb(a, (x(hip[0]), y(hip[1])), (x(paw[0]), y(paw[1])), 50 * k, 34 * k, COLD)
        for t in (-1, 0, 1):
            d = unit(V((hip[0], hip[1]), (paw[0], paw[1]))); n = perp(d)
            b = (x(paw[0] + d[0] * 16 + n[0] * t * 12), y(paw[1] + d[1] * 16 + n[1] * t * 12))
            a.blob([(b[0] - 5, b[1]), (b[0] + d[0] * 22 * k, b[1] + d[1] * 22 * k, 1), (b[0] + 5, b[1])], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    a.blob(ell(x(0), y(430), 78 * k, 150 * k, 16), COLD['b'], COLD['d'], COLD['l'])
    for v in range(320, 560, 34):
        a.blob([(x(-8), y(v)), (x(0), y(v - 24), 1), (x(8), y(v))], COLD['d'], '#0e1a0e', None, sharp=True, ink=3)
    head = [(x(-40), y(580)), (x(40), y(580)), (x(44), y(640)), (x(26), y(720)), (x(0), y(740), 1), (x(-26), y(720)), (x(-44), y(640))]
    a.blob(head, COLD['b'], COLD['d'], COLD['l'])
    for s in (-1, 1):
        a.dot(x(s * 26), y(620), 6 * k, '#ffd23a', ink=2)
        for t in range(4):
            a.blob([(x(s * 34 - s * t * 6), y(650 + t * 18)), (x(s * 44 - s * t * 6), y(660 + t * 18), 1), (x(s * 34 - s * t * 6), y(668 + t * 18))], BONE['l'], BONE['d'], None, sharp=True, ink=2)


def rider_unit(kind='darkrider', role=None, look=0):
    def draw():
        a = Big(480, 960)
        a.shadow(240, 500, 108, 300)
        if kind == 'coldone':
            cold_one(a, 240, 60, 1.15)
            B = de(BLACKC, DPUR, plume=DPUR, hair=['black', 'grey'][look % 2])
            on_it(a, B, 'spear', True, role, 240, 500, 1.0)
            if role is None:
                a.tube([(150, 390), (128, 950)], 14, BLACKC['b'], BLACKC['d'], BLACKC['l'])
                a.blob([(121, 920), (128, 955, 1), (135, 920)], DARKS['b'], DARKS['d'], DARKS['l'])
        else:
            h = fresh(400, 800, a)
            horse(h, pal('#2a2622', '#100e0c', '#4a4440'), MANE)
            embed(a, h, 240, 90, 200, 60, 1.2)
            B = de(BLACKC, DPUR, plate=DARKS, hat='hood' if kind == 'warlock' else 'tall', hair=['black', 'grey'][look % 2])
            on_it(a, B, {'darkrider': 'spear', 'darkrider-bow': 'crossbow', 'warlock': 'staff'}[kind], False, role, 240, 470, 1.0)
        return a
    return draw


def hydra():
    a = Big(780, 1300)
    cx = 390
    a.shadow(cx, 680, 300, 500)
    H = pal('#3a5a4a', '#1a2e24', '#6a8c78')
    a.tube([(cx, 520), (cx + 60, 380), (cx - 30, 260), (cx + 30, 150)], 60, H['b'], H['d'], H['l'], smoothc=True)
    four_legs(a, cx, H, BONE, front=560, back=800)
    a.blob(ell(cx, 700, 190, 240, 16), H['b'], H['d'], H['l'])
    a.blob(ell(cx, 720, 110, 170, 14), pal('#a8a070', '#6a6040', '#d8d0a0')['b'], '#6a6040', '#d8d0a0', ink=4)
    tips = []
    for i in range(5):   # five necks fanning out forward, each curving, a head on each
        ang = math.radians(25 + i * 32.5)
        L = 300 if i in (0, 4) else 330
        tip = (cx + math.cos(ang) * L, 840 + math.sin(ang) * L * 0.95)
        mid = (cx + math.cos(ang) * L * 0.5 - math.sin(ang) * 30, 840 + math.sin(ang) * L * 0.5)
        a.tube([(cx, 820), mid, tip], 50, H['b'], H['d'], H['l'], smoothc=True)
        tips.append((tip, ang))
    for tip, ang in tips:
        dragon_head(a, tip, (math.cos(ang), math.sin(ang)), H, size=0.72)
    return a


def kharibdyss():
    a = Big(780, 1300)
    cx = 390
    a.shadow(cx, 680, 300, 500)
    K = pal('#5a4a6a', '#2a2234', '#8a7a9a')
    four_legs(a, cx, K, BONE, front=560, back=800)
    a.blob(ell(cx, 680, 200, 260, 16), K['b'], K['d'], K['l'])
    for x, y in ((cx - 90, 600), (cx + 70, 680), (cx - 20, 780)):
        a.blob(ell(x, y, 30, 24), pal('#c8a040', '#806010', '#f0d080')['b'], '#806010', None, ink=4)
    for i in range(6):   # the tentacled maw-heads fanning forward
        ang = math.radians(25 + i * 26)
        tip = (cx + math.cos(ang) * 330, 900 + math.sin(ang) * 290)
        a.tube([(cx, 880), tip], 40, K['b'], K['d'], K['l'])
        a.blob(ell(*tip, 34, 30), K['b'], K['d'], K['l'])
        a.blob(ell(tip[0], tip[1] + 8, 18, 12), '#4a0e18', '#20050a', None, ink=3)
    return a


def medusa():
    a = Big(650, 975)
    cx = 325
    a.shadow(cx, 500, 220, 380)
    SN = pal('#4a6a3a', '#22361a', '#7a9a62')
    a.tube([(cx, 520), (cx + 100, 400), (cx - 60, 280), (cx + 80, 160), (cx, 80)], 70, SN['b'], SN['d'], SN['l'], smoothc=True)   # the serpent body coiled behind
    B = witch(0)
    B.hairp = SN
    on_it(a, B, 'spear', False, None, cx, 600, 1.35)
    for i in range(6):   # snake hair
        t = math.radians(200 + i * 25)
        a.tube([(cx, 560), (cx + math.cos(t) * 70, 560 + math.sin(t) * 70)], 10, SN['b'], SN['d'], SN['l'])
    return a


def chariot(kind='coldone'):
    def draw():
        import tow_og_big as G
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 220, 520)
        a.tube([(cx, 470), (cx, 1000)], 18, BLACKC['b'], BLACKC['d'], BLACKC['l'])

        def crew():
            if kind == 'shrine':
                a.blob([(cx - 100, 200), (cx + 100, 200), (cx + 100, 440), (cx - 100, 440)], DPUR['b'], DPUR['d'], DPUR['l'], sharp=True)
                on_it(a, witch(1), 'staff', False, None, cx, 330, 1.0)
            else:
                on_it(a, WARR[0], 'spear', False, None, cx - 64, 320, 0.95)
                on_it(a, XBOW[1], 'crossbow', False, None, cx + 68, 300, 0.95)
        G.car(a, cx, 170, 480, crew)
        for x in (cx - 90, cx + 90):
            if kind in ('coldone', 'shrine'):
                cold_one(a, x, 500, 0.68)
            else:
                h = fresh(400, 800, a)
                horse(h, pal('#2a2622', '#100e0c', '#4a4440'), MANE)
                embed(a, h, x, 560, 200, 240, 0.82)
        return a
    return draw


def bolt():
    import tow_redraw_he as HE
    a = HE.bolt_thrower()
    return a


def black_dragon(rider=True):
    def draw():
        a = woc_dragon(1, pal('#2a2832', '#121016', '#5a5868'), pal('#5a3a6a', '#2a1a34', '#8a6a9a'), wingp=pal('#2a2832', '#121016', '#5a5868'))()
        if rider:
            on_it(a, LORD, 'spear', True, 'champion', 325, 520, 1.05)
        return a
    return draw


BIG = {}
for role in (None, 'champion', 'standard', 'musician'):
    suf = f'-{role}' if role else ''
    BIG['tow-de-darkrider' + suf] = (rider_unit('darkrider', role), (30, 60), 1.6)
    BIG['tow-de-coldone' + suf] = (rider_unit('coldone', role), (30, 60), 1.6)
BIG['tow-de-darkrider-ranged'] = (rider_unit('darkrider-bow'), (30, 60), 1.6)
BIG['tow-de-doomfire-warlock'] = (rider_unit('warlock'), (30, 60), 1.6)
BIG['tow-de-coldone-chariot'] = (chariot('coldone'), (50, 100), 1.3)
BIG['tow-de-scourgerunner'] = (chariot('scourge'), (50, 100), 1.3)
BIG['tow-de-bloodwrack-shrine'] = (chariot('shrine'), (50, 100), 1.3)
BIG['tow-de-hydra'] = (lambda: hydra(), (60, 100), 1.3)
BIG['tow-de-kharibdyss'] = (lambda: kharibdyss(), (60, 100), 1.3)
BIG['tow-de-medusa'] = (lambda: medusa(), (50, 75), 1.3)
BIG['tow-de-reaper'] = (lambda: bolt(), (50, 50), 1.3)
BIG['tow-de-black-dragon'] = (black_dragon(), (60, 100), 1.3)
BIGV = {'tow-de-darkrider': [rider_unit('darkrider', None, 1)], 'tow-de-coldone': [rider_unit('coldone', None, 1)]}
for k, (fn, base, ov) in BIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))
    for j, vf in enumerate(BIGV.get(k, []), 1):
        SHEET2.add(f'{k}#v{j}', vf, base, ov, canvas(base, ov))


# ---------------------------------------------------------------- added 2026-11: units that had no picture
from tow_humans import Human as _H, LEATH as _LE
from tow_token_svg import LEATH, WOOD, IRON, BONE, METAL, RED, GOLD, BRASS
RAG = [pal('#7a6a54', '#3e3226', '#a8967c'), pal('#6a5a4a', '#342a20', '#968470'), pal('#5a6a5a', '#2a362a', '#8a9a8a')]
SLAVES = [_H(RAG[i], LEATH, hat=h, hair=hr, robe=False) for i, (h, hr) in enumerate((('none', 'brown'), ('hood', 'black'), ('none', 'grey')))]
for i, L in enumerate(SLAVES):
    SHEET.add('tow-de-slaves' + (f'#v{i}' if i else ''), figure(L, 'sword'), (25, 25))
SHEET.add('tow-de-slavemaster', figure(de(BLACKC, DPUR, plate=DARKS, hat='tall'), 'flail'), (25, 25))


def cauldron():
    """Cauldron of Blood 60 x 100 x 1.3 = 780 x 1300: a vast iron cauldron of boiling blood on a wheeled platform, a hag at each side."""
    a = Big(780, 1300)
    cx = 390
    a.shadow(cx, 650, 300, 520)
    a.blob([(cx - 260, 180), (cx + 260, 180), (cx + 270, 1000), (cx, 1100, 1), (cx - 270, 1000)], DARKS['b'], DARKS['d'], DARKS['l'])
    for s in (-1, 1):
        for y in (320, 640, 920):
            a.blob(ell(cx + s * 290, y, 40, 90), IRON['b'], IRON['d'], IRON['l'])
    for y in (260, 940):
        a.line([(cx - 250, y), (cx + 250, y)], 14, DPUR['b'])
    a.blob(ell(cx, 580, 220, 240, 18), IRON['b'], IRON['d'], IRON['l'])
    a.blob(ell(cx, 580, 184, 204, 18), '#8a0a14', '#4a0408', '#d8404a')
    for x, y in ((cx - 60, 520), (cx + 70, 600), (cx - 20, 680)):
        a.blob(ell(x, y, 34, 28, 10), '#c01a24', '#6a0810', '#f07a80', ink=2)
    for i in range(10):
        t = math.radians(i * 36)
        a.blob([(cx + math.cos(t) * 214, 580 + math.sin(t) * 234), (cx + math.cos(t) * 252, 580 + math.sin(t) * 272, 1), (cx + math.cos(t + 0.2) * 214, 580 + math.sin(t + 0.2) * 234)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    for x, y in ((cx - 170, 330), (cx + 170, 330)):
        on_it(a, witch(0), 'knives', False, None, x, y, 1.0)
    a.tube([(cx, 1090), (cx, 1260)], 20, WOOD['b'], WOOD['d'], WOOD['l'])
    return a


def avatar():
    """Avatar of Khaine 50 x 50 x 1.6 = 800: a towering armoured god of murder wreathed in flame, a blade in each fist."""
    a = Big(800, 800)
    a.shadow(400, 400, 300, 320)
    FL = pal('#ff7a1a', '#c0300a', '#ffe08a')
    for i in range(14):
        t = math.radians(i * 25.7)
        a.blob([(400 + math.cos(t) * 190, 400 + math.sin(t) * 190), (400 + math.cos(t) * 350, 400 + math.sin(t) * 340, 1), (400 + math.cos(t + 0.2) * 190, 400 + math.sin(t + 0.2) * 190)], FL['b'], FL['d'], FL['l'], ink=3)
    B = de(DARKS, RED, plate=DARKS, hat='tall')
    on_it(a, B, 'sword', False, None, 400, 410, 1.9)
    for s in (-1, 1):
        a.blob([(400 + s * 190, 520), (400 + s * 240, 700, 1), (400 + s * 210, 520)], METAL['b'], METAL['d'], METAL['l'], sharp=True, ink=3)
    return a


NEWBIG = {
    'tow-de-cauldron': (lambda: cauldron(), (60, 100), 1.3),
    'tow-de-avatar': (lambda: avatar(), (50, 50), 1.6),
}
for k, (fn, base, ov) in NEWBIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))


def preview():
    EMP.SHEET, keep = SHEET, EMP.SHEET
    CMD = lambda p: [f'tow-de-{p}-champion', f'tow-de-{p}-standard', f'tow-de-{p}-musician']
    EMP.REGIMENTS, keep_r = [(CMD('warrior'), 'tow-de-warrior'), (CMD('crossbow'), 'tow-de-crossbow'), (CMD('witchelf'), 'tow-de-witchelf'),
                             (CMD('blackguard'), 'tow-de-blackguard')], EMP.REGIMENTS
    EMP.preview('Dark Elves tokens, round 1 (on foot) — PREVIEW, not in the game', 'tow-redraw-de-kits.png',
                [('WARRIORS, REPEATER CROSSBOWMEN', lambda k: 'warrior' in k or 'crossbow' in k), ('CORSAIRS, WITCH ELVES, SISTERS OF SLAUGHTER', lambda k: any(x in k for x in ('corsair', 'witchelf', 'sister'))),
                 ('EXECUTIONERS, BLACK GUARD, SHADES', lambda k: any(x in k for x in ('executioner', 'blackguard', 'shade'))), ('DREADLORD (6 kits), SORCERESS, DEATH HAG', lambda k: True)])
    EMP.SHEET, EMP.REGIMENTS = keep, keep_r


# ---------------------------------------------------------------- into the game:
# python3 tools/art/tow_redraw.py write de
import tow_token_lib as _TL  # noqa: E402
ALIAS = {'tow-de-hydra': 'tow-de-monster'}   # drawn key -> the manifest picture it replaces, where the names differ
globals().update(_TL.wire_army('de', [S_ for S_ in (globals().get('SHEET'), globals().get('SHEET2')) if S_], ALIAS))



if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'svg':
        SHEET.write_svg()
    elif cmd == 'svgbig':
        SHEET2.write_svg()
    elif cmd == 'preview':
        preview()
    elif cmd == 'preview2':
        big_preview(SHEET2, 'Dark Elves round 2 — Dark Riders, Cold One Knights, Doomfire Warlocks, chariots, Bloodwrack Shrine, War Hydra, Kharibdyss, Medusa, Reaper, Black Dragon (PREVIEW)', 'tow-redraw-de-big.png')
