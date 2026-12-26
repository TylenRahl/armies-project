# EMPIRE OF MAN as TOKENS — PREVIEW ONLY (previews for
# all the races, not included in the game). The Empire was 'kept' before; it now gets the token style.
# Round 1: everyone on foot, every weapon kit from the army list (the kit survey, old-data-builders/tow_kit_survey.py), the mix of helmets and hats.
# Main look red and white (as the kept pictures); a strip of other provinces' colours on the sheet.
#
#   python3 tools/art/tow_redraw_emp.py svg           -> tools/art/token-emp/all.html (page height printed)
#   tools/art/token-svg/shot.sh tools/art/token-emp <h>   -> all.png
#   python3 tools/art/tow_redraw_emp.py preview       -> previews/tow-redraw-emp-kits.png
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from PIL import Image
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, legs, torso, haft, sword, spear, round_shield,
                           shape_shield, banner_pole, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_svg4 import RH, LH, halberd_front, bow_front, skull, great_axe_front
from tow_token_lib import Sheet, main
from tow_humans import (Human, SKIN, WHITE, BLACKC, BLUE, YELLOW, GREENC, PURPLE, STEEL, limb3, right_sword, left_free, left_shield,
                        back_shield, right_spear, both_front, greatsword_front, gun, pistols, warhammer, horn, drum, flag)

OVERHANG = 1.6
OUT = os.path.join(HERE, 'token-emp')
SHEET = Sheet(OUT)
FLAG = (RED, WHITE)


def figure(B, weapon='sword', shield=False, role=None):
    """weapon: sword | spear | halberd | great | handgun | crossbow | longbow | pistols | flail | hammer."""
    def draw():
        a = Art(); a.shadow()
        B.back(a)
        if role == 'standard':
            flag(a, *(getattr(B, 'flag', None) or FLAG))
        if shield and weapon in ('halberd', 'great', 'greataxe', 'handgun', 'crossbow', 'longbow', 'flail', 'paired'):
            back_shield(a, B)
        B.body(a)
        if role == 'champion':
            right_sword(a, B, 112)
            (left_shield if shield else left_free)(a, B)
        elif role == 'musician':
            right_sword(a, B, 90); drum(a, B) if False else horn(a, B)
        elif weapon == 'sword':
            right_sword(a, B); (left_shield if shield else left_free)(a, B)
        elif weapon == 'spear':
            right_spear(a, B); (left_shield if shield else left_free)(a, B)
        elif weapon == 'halberd':
            both_front(a, B, lambda: halberd_front(a))
        elif weapon == 'great':
            both_front(a, B, lambda: greatsword_front(a))
        elif weapon in ('handgun', 'crossbow'):
            gun(a, B, weapon)
        elif weapon == 'longbow':
            limb3(a, B, (266, 194), (272, 262), (210, 322))
            limb3(a, B, (134, 194), (130, 250), (184, 262), gaunt=False)
            bow_front(a)
            fist(a, (210, 322), B.fr, B.hand, (0, 1)); fist(a, (184, 262), B.fr, B.hand, (1, 0))
        elif weapon == 'pistols':
            pistols(a, B)
        elif weapon == 'flail':
            from tow_redraw_woc import flail_front
            both_front(a, B, lambda: flail_front(a))
        elif weapon == 'axe':   # a hand axe held low and forward (beastmen, dwarfs...)
            import tow_redraw_woc as W
            W.right_axe(a, B, 0.85); (left_shield if shield else left_free)(a, B)
        elif weapon == 'paired':
            import tow_redraw_woc as W
            W.paired(a, B)
        elif weapon == 'knives':   # two long knives held low (witch elves, assassins)
            for S_, E, H, d in (((134, 194), (100, 236), (110, 282), (-0.25, 1)), ((266, 194), (300, 236), (290, 282), (0.25, 1))):
                limb3(a, B, S_, E, H)
                sword(a, H, unit(d), 64, METAL, guard=BRASS, w=7)
                fist(a, H, B.fr, B.hand, (0, 1))
        elif weapon == 'greataxe':
            both_front(a, B, lambda: great_axe_front(a, METAL, WOOD, 1.1))
        elif weapon == 'staff':
            limb3(a, B, (134, 194), (96, 226), (84, 270))
            haft(a, (88, 150), (78, 356), 10, WOOD)
            a.blob(ell(78, 364, 16, 16), pal('#7ad0ff', '#2a7ab0', '#e0f6ff')['b'], '#2a7ab0', '#e0f6ff')
            fist(a, (84, 270), B.fr, B.hand, (0, 1))
            left_free(a, B)
        elif weapon == 'hammer':
            warhammer(a, B); (left_shield if shield else left_free)(a, B)
        B.top(a)
        return a
    return draw


# ---------------------------------------------------------------- characters with their own drawing
def general(weapon='sword', shield=True):
    B = Human(RED, WHITE, plate=STEEL, hat='sallet', plume=WHITE, beard=True, cloak=RED, slim=1.1)
    return figure(B, weapon, shield)


def captain_bsb():
    def draw():
        a = Art(); a.shadow()
        B = Human(RED, WHITE, plate=STEEL, hat='sallet', plume=RED, cloak=None)
        flag(a, RED, WHITE, (220, 176), (262, 20))
        B.body(a)
        right_sword(a, B); left_free(a, B)
        B.top(a)
        return a
    return draw


def mage():
    a = Art(); a.shadow()
    B = Human(BLUE, YELLOW, hat='wizard', beard=True, hair='grey', robe=True, cloak=BLUE)
    B.back(a); B.body(a)
    limb3(a, B, (134, 194), (96, 226), (84, 270))
    haft(a, (88, 150), (78, 356), 10, WOOD)
    a.blob(ell(78, 364, 18, 18), pal('#7ad0ff', '#2a7ab0', '#e0f6ff')['b'], '#2a7ab0', '#e0f6ff')
    fist(a, (84, 270), 16, SKIN, (0, 1))
    limb3(a, B, (266, 194), (302, 236), (290, 280))
    a.blob([(272, 300), (282, 272), (292, 288), (298, 254, 1), (306, 286), (316, 268, 1), (318, 304), (296, 320)], '#7ad0ff', '#2a7ab0', '#e0f6ff')
    fist(a, (290, 280), 16, SKIN, (0, 1))
    B.top(a)
    return a


def priest_founder(weapon='hammer'):
    def draw():
        a = Art(); a.shadow()
        B = Human(WHITE, GOLD, plate=STEEL, hat='none', hair='black', beard=True, robe=True)
        B.hairp = pal('#e0ae88', '#a0704e', '#f8d4b4')   # tonsured: the scalp shows
        B.body(a)
        if weapon == 'great':
            both_front(a, B, lambda: great_axe_front(a, METAL, WOOD, 0.01) or greathammer(a))
        else:
            warhammer(a, B, size=1.1)
            limb3(a, B, (266, 194), (300, 236), (282, 278))
            a.blob([(262, 280), (300, 270), (306, 304), (268, 314)], pal('#7a3a2a', '#3a1a10', '#a85a44')['b'], '#3a1a10', None, ink=4)   # the book
            fist(a, (282, 278), 16, SKIN, (0, 1))
        B.top(a)
        return a
    return draw


def greathammer(a):
    u = unit(V(RH, LH))
    haft(a, T.add(RH, u, -50), T.add(LH, u, 70), 14, WOOD, wraps=(0.15,))
    f = T.local(T.add(LH, u, 70), u, 1)
    a.blob([(*f(-30, -36), 1), (*f(14, -36), 1), (*f(14, 36), 1), (*f(-30, 36), 1)], GOLD['b'], GOLD['d'], GOLD['l'], sharp=True)


def priest_wolffather():
    def draw():
        a = Art(); a.shadow()
        B = Human(BLACKC, WHITE, plate=STEEL, hat='none', hair='black', beard=True, cloak=FUR)
        B.back(a); B.body(a)
        both_front(a, B, lambda: great_axe_front(a, METAL, WOOD, 1.1))
        B.top(a)
        # the wolf pelt over head and shoulders
        a.blob([(150, 170), (200, 150), (250, 170), (246, 200), (200, 186), (154, 200)], FUR['b'], FUR['d'], FUR['l'])
        for s in (-1, 1):
            a.blob([(200 + s * 14, 150), (200 + s * 26, 128, 1), (200 + s * 32, 156)], FUR['b'], FUR['d'], None, ink=4)
        return a
    return draw


def witch_hunter():
    def draw():
        a = Art(); a.shadow()
        B = Human(BLACKC, RED, hat='witch', hair='black', cloak=BLACKC)
        B.back(a); B.body(a)
        right_sword(a, B, 96)
        limb3(a, B, (266, 194), (300, 232), (290, 280))
        a.tube([(290, 274), (296, 326)], 8, IRON['b'], IRON['d'], IRON['l'])
        fist(a, (290, 280), 16, SKIN, (0, 1))
        B.top(a)
        return a
    return draw


def engineer():
    def draw():
        a = Art(); a.shadow()
        B = Human(BLUE, YELLOW, hat='cap', hair='brown', beard=True, plume=YELLOW)
        B.body(a)
        gun(a, B, 'handgun')
        B.top(a)
        a.blob(ell(150, 250, 14, 10), BRASS['b'], BRASS['d'], BRASS['l'], ink=3)   # goggles and tools at the belt
        return a
    return draw


def flagellant(look=0):
    def draw():
        a = Art(); a.shadow()
        B = Human(pal('#8a7a62', '#4a3e2e', '#b8a88e'), pal('#6a5a44', '#3a2e20', '#9a8a70'), hat='none', hair=['brown', 'grey', 'black'][look % 3], beard=look % 2 == 0, robe=True)
        B.body(a)
        from tow_redraw_woc import flail_front
        both_front(a, B, lambda: flail_front(a))
        B.top(a)
        for x, y in ((170, 236), (234, 228)):   # the lash marks
            a.line([(x - 10, y - 8), (x + 10, y + 8)], 3, RED['d'])
        return a
    return draw


# ---------------------------------------------------------------- what the army gets
STATE = lambda hat, hair='brown', beard=False, plate=None: Human(RED, WHITE, plate=plate, hat=hat, hair=hair, beard=beard, plume=WHITE)
STATE_LOOKS = [STATE('morion'), STATE('kettle', 'blond'), STATE('cap', 'black', True), STATE('morion', 'red', True)]
GS_LOOKS = [Human(RED, WHITE, plate=STEEL, hat='sallet', plume=WHITE, beard=True), Human(RED, WHITE, plate=STEEL, hat='sallet', plume=RED),
            Human(RED, WHITE, plate=STEEL, hat='morion', beard=True)]
MISSILE_LOOKS = [STATE('cap'), STATE('kettle', 'blond'), STATE('cap', 'black', True)]


def fam(base, looks, kits):
    for weapon, sh, suffix in kits:
        k = base + suffix
        SHEET.add(k, figure(looks[0], weapon, sh), (25, 25))
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', figure(L, weapon, sh), (25, 25))


# State Troops: halberd / spear / sword, each with or without a shield
fam('tow-emp-halberdier', STATE_LOOKS, [('halberd', 0, ''), ('halberd', 1, '-halberd-shield')])
fam('tow-emp-spearman', STATE_LOOKS, [('spear', 0, ''), ('spear', 1, '-spear-shield')])
fam('tow-emp-swordsman', STATE_LOOKS, [('sword', 0, ''), ('sword', 1, '-shield')])
fam('tow-emp-handgunner', MISSILE_LOOKS, [('handgun', 0, '')])
fam('tow-emp-crossbowman', MISSILE_LOOKS, [('crossbow', 0, '')])
fam('tow-emp-archer', MISSILE_LOOKS, [('longbow', 0, '')])
fam('tow-emp-greatsword', GS_LOOKS, [('great', 0, '')])
for i in range(3):
    SHEET.add('tow-emp-flagellant' + (f'#v{i}' if i else ''), flagellant(i), (25, 25))
for base, looks in (('tow-emp-halberdier', STATE_LOOKS), ('tow-emp-spearman', STATE_LOOKS), ('tow-emp-swordsman', STATE_LOOKS), ('tow-emp-greatsword', GS_LOOKS),
                    ('tow-emp-handgunner', MISSILE_LOOKS), ('tow-emp-crossbowman', MISSILE_LOOKS)):
    for role in ('champion', 'standard', 'musician'):
        if role != 'champion' and base in ('tow-emp-handgunner', 'tow-emp-crossbowman'):
            continue
        w = {'tow-emp-halberdier': 'halberd', 'tow-emp-spearman': 'spear', 'tow-emp-greatsword': 'great'}.get(base, 'sword')
        L = looks[0] if role != 'champion' else Human(RED, WHITE, plate=STEEL, hat='cap', plume=WHITE, beard=True)
        SHEET.add(f'{base}-{role}', figure(L, w, False, role), (25, 25))
# General / Captain on foot: sword, sword + shield, great weapon, halberd, paired, pistol
for weapon, sh, suf in (('sword', 1, ''), ('sword', 0, '-hand'), ('great', 0, '-great'), ('great', 1, '-great-shield'), ('halberd', 0, '-halberd'), ('pistols', 0, '-ranged')):
    SHEET.add('tow-emp-general' + suf, general(weapon, sh), (25, 25))
SHEET.add('tow-emp-captain-bsb', captain_bsb(), (25, 25))
SHEET.add('tow-emp-master-mage', lambda: mage(), (25, 25))
SHEET.add('tow-emp-priest-of-founder', priest_founder(), (25, 25))
SHEET.add('tow-emp-priest-of-wolffather', priest_wolffather(), (25, 25))
SHEET.add('tow-emp-witch-hunter', witch_hunter(), (25, 25))
SHEET.add('tow-emp-engineer', engineer(), (25, 25))
SHEET.add('tow-emp-artillery-crew', figure(Human(BLUE, WHITE, hat='cap', plume=WHITE), 'sword', False), (25, 25))
# the provinces: the same halberdier in other state colours
PROVINCES = [('Riverland', WHITE, BLUE), ('Wolfland', BLUE, WHITE), ('Foundry City', BLACKC, WHITE), ('Capital', RED, BLUE), ('Talabheim', GREENC, RED),
             ('Southland', YELLOW, BLACKC), ('Highland', GREENC, YELLOW), ('Stirland', YELLOW, GREENC)]
for name, m, s in PROVINCES:
    SHEET.add(f'province-{name}', figure(Human(m, s, hat='morion'), 'halberd'), (25, 25))

SPRITES, EXTRA, VARIANTS, OVERHANG_FOR = SHEET.wire(('tow-emp-halberdier', 'tow-emp-spearman', 'tow-emp-swordsman', 'tow-emp-general'))
CMD = lambda p: [f'tow-emp-{p}-champion', f'tow-emp-{p}-standard', f'tow-emp-{p}-musician']
REGIMENTS = [(CMD('halberdier'), 'tow-emp-halberdier'), (CMD('spearman'), 'tow-emp-spearman-spear-shield'), (CMD('greatsword'), 'tow-emp-greatsword'),
             (['tow-emp-handgunner-champion'], 'tow-emp-handgunner'), ([], 'tow-emp-flagellant')]


def preview(title='Empire of Man tokens, round 1 (on foot) — PREVIEW, not in the game', out='tow-redraw-emp-kits.png', groups=None):
    """Every picture with its mix at 2x, then units at game size."""
    from PIL import ImageDraw
    from tow_redraw import regiment, FONT, BIG, FELT
    mains = [k for k, *_ in SHEET.items if '#v' not in k]
    imgs = {k: SHEET.token(k) for k, *_ in SHEET.items}
    variants = {}
    for k, *_ in SHEET.items:
        if '#v' in k:
            variants.setdefault(k.split('#')[0], []).append(imgs[k])
    groups = groups or [('STATE TROOPS', lambda k: any(x in k for x in ('halberdier', 'spearman', 'swordsman'))),
                        ('GREATSWORDS, FLAGELLANTS', lambda k: 'greatsword' in k or 'flagellant' in k),
                        ('MISSILE TROOPS', lambda k: any(x in k for x in ('handgunner', 'crossbowman', 'archer'))),
                        ('GENERAL (6 kits), CHARACTERS, CREW', lambda k: k.startswith('tow-emp-')),
                        ('THE PROVINCES (other state colours, same halberdier)', lambda k: k.startswith('province-'))]
    done, blocks = set(), []
    for title_, f in groups:
        ks = [k for k in mains if k not in done and f(k)]
        done.update(ks)
        blocks.append(('title', title_))
        for i in range(0, len(ks), 8):
            blocks.append(('row', ks[i:i + 8]))
    fz = 2
    cell = max(im.width for k, im in imgs.items() if '#v' not in k) * fz + 12
    W = 16 + 8 * cell
    regs = [regiment(imgs, *r, variants=variants, overhang=OVERHANG) for r in REGIMENTS]
    rowh = lambda ks: max(imgs[k].height for k in ks) * fz + 26 + (max(imgs[k].height for k in ks) + 8 if any(variants.get(k) for k in ks) else 0)
    H = 60 + sum(40 if b[0] == 'title' else rowh(b[1]) for b in blocks) + 50 + sum(r.height + 20 for r in regs)
    sheet = Image.new('RGB', (max(W, max([r.width for r in regs], default=0) + 32), H), FELT)
    d = ImageDraw.Draw(sheet)
    d.text((16, 14), title, font=BIG, fill=(0xf2, 0xe6, 0xc8))
    y = 60
    for b in blocks:
        if b[0] == 'title':
            d.text((16, y + 8), b[1], font=BIG, fill=(0xf6, 0xd2, 0x5a)); y += 40
            continue
        x = 16
        for k in b[1]:
            d.text((x, y), k.replace('tow-emp-', '').replace('province-', ''), font=FONT, fill=(0xf2, 0xe6, 0xc8))
            im = imgs[k].resize((imgs[k].width * fz, imgs[k].height * fz), Image.NEAREST)
            sheet.paste(im, (x, y + 20), im)
            vx = x
            for v in variants.get(k, []):
                sheet.paste(v, (vx, y + 24 + im.height), v); vx += v.width + 4
            x += cell
        y += rowh(b[1])
    d.text((16, y + 10), 'Units at game size (2x): bases a base apart, tokens overhang', font=BIG, fill=(0xf2, 0xe6, 0xc8))
    y += 50
    for r in regs:
        sheet.paste(r, (16, y), r); y += r.height + 20
    path = os.path.join(HERE, 'previews', out)
    sheet.save(path)
    print('preview', os.path.normpath(path), sheet.size)


# ---------------------------------------------------------------- round 2 (tow_emp_big.py), its own render page
import tow_emp_big as EB  # noqa: E402
SHEET2 = Sheet(os.path.join(HERE, 'token-emp-big'))
for k, (fn, base, ov) in EB.BIG.items():
    SHEET2.add(k, fn, base, ov, EB.canvas(base, ov))
    for i, vf in enumerate(EB.BIGV.get(k, []), 1):
        SHEET2.add(f'{k}#v{i}', vf, base, ov, EB.canvas(base, ov))


def big_preview(sheet, title, out, W=2600):
    """Every picture of a round-2 sheet: cavalry-sized at 2x, the big ones at 1x; small = the mix."""
    from PIL import ImageDraw
    from tow_redraw import FONT, BIG, FELT, big
    keys = [k for k, *_ in sheet.items if '#v' not in k]
    imgs = {k: sheet.token(k) for k, *_ in sheet.items}
    x, y, rowh, place = 16, 60, 0, []
    for k in keys:
        f = 2 if imgs[k].width <= 160 else 1
        im = big(imgs[k], f)
        vs = [imgs[kk] for kk in imgs if kk.startswith(k + '#v')]
        w = max(im.width, sum(v.width + 4 for v in vs)) + 24
        h = im.height + 26 + (max((v.height for v in vs), default=0) + 6)
        if x + w > W:
            x, y, rowh = 16, y + rowh, 0
        place.append((k, im, vs, x, y)); x += w; rowh = max(rowh, h)
    sheet_img = Image.new('RGB', (W, y + rowh + 20), FELT)
    d = ImageDraw.Draw(sheet_img)
    d.text((16, 14), title, font=BIG, fill=(0xf2, 0xe6, 0xc8))
    for k, im, vs, x0, y0 in place:
        d.text((x0, y0), k.split('-', 2)[2], font=FONT, fill=(0xf2, 0xe6, 0xc8))
        sheet_img.paste(im, (x0, y0 + 20), im)
        vx = x0
        for v in vs:
            sheet_img.paste(v, (vx, y0 + 24 + im.height), v); vx += v.width + 4
    path = os.path.join(HERE, 'previews', out)
    sheet_img.save(path)
    print('preview', os.path.normpath(path), sheet_img.size)


# ---------------------------------------------------------------- added 2026-11: units that had no picture
SISTERS = [Human(WHITE, BLUE, plate=STEEL, hat='hood', hair='blond'), Human(WHITE, BLUE, plate=STEEL, hat='diadem', hair='brown'), Human(WHITE, BLUE, plate=STEEL, hat='hood', hair='red')]
for _i, _L in enumerate(SISTERS):
    SHEET.add('tow-emp-sisters' + (f'#v{_i}' if _i else ''), figure(_L, 'hammer'), (25, 25))
import tow_woc_big as _WB  # noqa: E402
_HOUNDS = [_WB.pal('#8a6a4a', '#4a3620', '#b8946a'), _WB.pal('#6a5a4a', '#342a20', '#9a8a78')]
SHEET2.add('tow-emp-hunting-hound', _WB.hound(_HOUNDS[0]), (25, 50), 1.6, (333, 667))
SHEET2.add('tow-emp-hunting-hound#v1', _WB.hound(_HOUNDS[1]), (25, 50), 1.6, (333, 667))


# ---------------------------------------------------------------- into the game:
# python3 tools/art/tow_redraw.py write emp
import tow_token_lib as _TL  # noqa: E402
ALIAS = {}   # drawn key -> the manifest picture it replaces, where the names differ
globals().update(_TL.wire_army('emp', [S_ for S_ in (globals().get('SHEET'), globals().get('SHEET2')) if S_], ALIAS))



if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'svgbig':
        SHEET2.write_svg()
    elif len(sys.argv) > 1 and sys.argv[1] == 'preview2':
        big_preview(SHEET2, 'Empire of Man round 2 — knights of the orders, light horse, Great Gryphons, Griffon, guns, Steam Tank, War Wagon (PREVIEW, not in the game)', 'tow-redraw-emp-big.png')
    elif len(sys.argv) > 1 and sys.argv[1] == 'preview':
        preview()
    else:
        main(SHEET, sys.argv)
