# RENEGADE CROWNS as TOKENS — PREVIEW ONLY (not in the game).
# Mercenaries of the Border Princes: the shared human figure in mismatched, patched colours (each model its own pair).
#
#   python3 tools/art/tow_redraw_ren.py svg | svgbig ; tools/art/token-svg/shot.sh <dir> <h> ; preview | preview2
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import Art, pal, ell, haft, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, IRON
from tow_token_lib import Sheet
from tow_humans import Human, WHITE, BLACKC, BLUE, YELLOW, GREENC, PURPLE, STEEL
import tow_redraw_emp as EMP
from tow_redraw_emp import figure, big_preview
from tow_woc_big import Big, embed, fresh, horse, MANE, BAY

PX = 10
TEAL = pal('#2a7a7a', '#103e3e', '#6ab8b8')
ORANGE = pal('#d8782a', '#8a3a0a', '#f8b070')
MAROON = pal('#7a2a3a', '#3a0e18', '#aa5a6a')
OLIVE = pal('#7a7a3a', '#3e3e18', '#aaaa6a')
DRAB = pal('#7a6a4e', '#463a28', '#a8987a')
PAIRS = [(TEAL, ORANGE), (MAROON, YELLOW), (OLIVE, RED), (BLUE, ORANGE), (DRAB, TEAL), (PURPLE, YELLOW), (GREENC, MAROON), (BLACKC, ORANGE)]
HATS = ['morion', 'kettle', 'cap', 'hood']


def merc(i, plate=None, hat=None):
    m, s = PAIRS[i % len(PAIRS)]
    B = Human(m, s, plate=plate, hat=hat or HATS[i % 4], hair=['brown', 'black', 'red', 'blond', 'grey'][i % 5], beard=i % 2 == 0, plume=s)
    B.shield_face, B.shield_rim = s, WOOD
    B.flag = (m, s)
    return B


SHEET = Sheet(os.path.join(HERE, 'token-ren'))
SHEET2 = Sheet(os.path.join(HERE, 'token-ren-big'))
SELL = [merc(i, IRON) for i in range(4)]
MIL = [merc(i + 4) for i in range(3)]


def fam(base, looks, kits):
    for weapon, sh, suf in kits:
        k = base + suf
        SHEET.add(k, figure(looks[0], weapon, sh), (25, 25))
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', figure(L, weapon, sh), (25, 25))


fam('tow-ren-sellsword', SELL, [('sword', 1, '-shield'), ('spear', 1, '-spear-shield'), ('halberd', 0, '-halberd'), ('great', 0, '-great'),
                                ('crossbow', 0, '-crossbows'), ('handgun', 0, '-handguns')])
fam('tow-ren-militia', MIL, [('paired', 0, '')])
fam('tow-ren-archer', MIL, [('longbow', 0, '')])


def brigand(i):
    from tow_redraw_cd import cd_figure
    return cd_figure(merc(i, None, 'hood'), 'blunderbuss', False)


for i in range(3):
    SHEET.add('tow-ren-brigand' + (f'#v{i}' if i else ''), brigand(i + 1), (25, 25))
for role in ('champion', 'standard', 'musician'):
    SHEET.add(f'tow-ren-sellsword-halberd-{role}', figure(merc(2, STEEL, 'cap'), 'sword' if role == 'champion' else 'halberd', role == 'champion', role), (25, 25))
PRINCE = Human(PURPLE, GOLD, plate=STEEL, hat='cap', plume=GOLD, beard=True, cloak=PURPLE)
PRINCE.flag = (PURPLE, GOLD)
for weapon, sh, suf in (('sword', 1, ''), ('great', 0, '-great'), ('halberd', 0, '-halberd'), ('spear', 1, '-spear-shield'), ('pistols', 0, '-ranged')):
    SHEET.add('tow-ren-prince' + suf, figure(PRINCE, weapon, sh), (25, 25))
SHEET.add('tow-ren-wizard', figure(Human(DRAB, TEAL, hat='wizard', hair='grey', beard=True, robe=True, cloak=TEAL), 'staff'), (25, 25))


# ---------------------------------------------------------------- big (10 px per mm)
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def rider(kind='freeblade', i=0, role=None):
    def draw():
        a = Big(480, 960)
        a.shadow(240, 500, 108, 300)
        m, s = PAIRS[i % len(PAIRS)]
        h = fresh(400, 800, a)
        if kind == 'freeblade':
            horse(h, [BAY, pal('#8a8a86', '#4e4e4a', '#c0c0b8')][i % 2], MANE, cloth=m, barding=STEEL, chanfron=STEEL)
        else:
            horse(h, BAY, MANE)
        embed(a, h, 240, 90, 200, 60, 1.2)
        B = Human(STEEL if kind == 'freeblade' else m, s, plate=STEEL if kind == 'freeblade' else IRON, hat='sallet' if kind == 'freeblade' else HATS[i % 3],
                  plume=s)
        B.shield_face, B.shield_rim = m, STEEL
        B.flag = (m, s)
        B.nolegs = True
        f = figure(B, 'sword' if kind == 'freeblade' else 'pistols', kind == 'freeblade', role)()
        B.nolegs = False
        embed(a, f, 240, 470, 200, 220, 1.0, drop_shadow=True)
        if kind == 'freeblade' and role is None:
            a.tube([(150, 360), (128, 940)], 15, m['b'], m['d'], m['l'])
            a.blob([(121, 910), (128, 952, 1), (135, 910)], STEEL['b'], STEEL['d'], STEEL['l'])
        return a
    return draw


def gun(kind):
    """Renegade guns are hired and battered: an iron mortar and a hooped iron bombard on its sledge (redrawn)."""
    import tow_machines as M
    if kind == 'mortar':
        return M.mortar(IRON, band=BRASS)
    if kind == 'organ':
        return M.organ_gun(7, IRON, band=BRASS)
    return M.bombard(IRON)


BIG = {}
for role in (None, 'champion', 'standard', 'musician'):
    BIG['tow-ren-freeblade' + (f'-{role}' if role else '')] = (rider('freeblade', 0, role), (30, 60), 1.6)
BIG['tow-ren-outrider'] = (rider('outrider', 1), (30, 60), 1.6)
BIG['tow-ren-mortar'] = (gun('mortar'), (50, 75), 1.3)
BIG['tow-ren-organ-gun'] = (gun('organ'), (50, 75), 1.3)
BIG['tow-ren-bombard'] = (gun('bombard'), (50, 75), 1.3)
BIGV = {'tow-ren-freeblade': [rider('freeblade', i) for i in (1, 2, 3, 5)], 'tow-ren-outrider': [rider('outrider', i) for i in (2, 3)]}
for k, (fn, base, ov) in BIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))
    for j, vf in enumerate(BIGV.get(k, []), 1):
        SHEET2.add(f'{k}#v{j}', vf, base, ov, canvas(base, ov))


def preview():
    EMP.SHEET, keep = SHEET, EMP.SHEET
    CMD = ['tow-ren-sellsword-halberd-champion', 'tow-ren-sellsword-halberd-standard', 'tow-ren-sellsword-halberd-musician']
    EMP.REGIMENTS, keep_r = [(CMD, 'tow-ren-sellsword-halberd'), (CMD, 'tow-ren-sellsword-shield'), ([], 'tow-ren-militia'), ([], 'tow-ren-brigand')], EMP.REGIMENTS
    EMP.preview('Renegade Crowns tokens, round 1 (on foot) — PREVIEW, not in the game', 'tow-redraw-ren-kits.png',
                [('SELLSWORDS (6 kits, every model its own colours)', lambda k: 'sellsword' in k), ('MILITIA, ARCHERS, BRIGANDS', lambda k: any(x in k for x in ('militia', 'archer', 'brigand'))),
                 ('RENEGADE PRINCE (5 kits), OUTCAST WIZARD', lambda k: True)])
    EMP.SHEET, EMP.REGIMENTS = keep, keep_r


# ---------------------------------------------------------------- into the game:
# python3 tools/art/tow_redraw.py write ren
import tow_token_lib as _TL  # noqa: E402
ALIAS = {'tow-ren-sellsword-crossbows': 'tow-ren-sellsword-crossbow', 'tow-ren-sellsword-handguns': 'tow-ren-sellsword-handgun',
         'tow-ren-sellsword-spear-shield': 'tow-ren-sellsword-spear'}   # drawn key -> the manifest picture it replaces, where the names differ
globals().update(_TL.wire_army('ren', [S_ for S_ in (globals().get('SHEET'), globals().get('SHEET2')) if S_], ALIAS))



if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'svg':
        SHEET.write_svg()
    elif cmd == 'svgbig':
        SHEET2.write_svg()
    elif cmd == 'preview':
        preview()
    elif cmd == 'preview2':
        big_preview(SHEET2, 'Renegade Crowns round 2 — Freeblade Knights, Hireling Outriders, Mortar, Organ Gun, Bombard (PREVIEW)', 'tow-redraw-ren-big.png')
