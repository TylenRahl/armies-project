"""Chaos Warrior, third try: the Empire trooper's few big shapes (broad doublet body, round sleeves, a morion-like
helm with a comb seen from above) bulked up and turned into dark plate, plus two horns. Drawn at 50x50, scaled 1.2
to the 60x60 picture. Writes previews/tow-chaos-designs-3.png and a copy beside this file."""
import os, shutil
from PIL import Image, ImageDraw
import tow_sprites as T
from tow_sprites import R, O, L, P, U, M, FLAT, IVORY, DARK_WOOD, LEATHER, STEEL, YELLOW, OUTLINE, on_base, hand, mirrored_x
import tow_redraw_og as OG
import tow_chaos_designs as C1
from tow_chaos_designs import BLACK, BLUEBLK, REDBLK, BRONZE, BRASS, CRIM, FURC, BONEH, rr
from tow_chaos_designs2 import IRONB

HERE, PUB, FONT = C1.HERE, C1.PUB, C1.FONT


def cloak(kind):
    if kind == 'fur':
        return [('cloak', FURC, P((8, 28), (42, 28), (47, 38), (44, 44), (46, 49), (38, 47), (32, 49), (25, 46), (18, 49), (12, 47), (4, 49), (6, 44), (3, 38)))]
    if kind == 'red':
        return [('cloak', CRIM, P((8, 28), (42, 28), (47, 49), (36, 45), (30, 49), (22, 45), (16, 49), (3, 49)))]
    return []


def horns(kind):
    if kind == 'ram':
        return [('hornL', BONEH, M(O(5, 9, 19, 23), O(9, 13, 15, 19))), ('hornR', BONEH, M(O(31, 9, 45, 23), O(35, 13, 41, 19)))]
    if kind == 'bull':
        return [('hornL', BONEH, P((18, 24), (11, 24), (6, 17), (6, 5), (10, 12), (15, 18), (18, 19))), ('hornR', BONEH, P((32, 24), (39, 24), (44, 17), (44, 5), (40, 12), (35, 18), (32, 19)))]
    if kind == 'back':
        return [('hornL', BONEH, P((18, 22), (8, 22), (3, 30), (7, 33), (11, 28), (18, 27))), ('hornR', BONEH, P((32, 22), (42, 22), (47, 30), (43, 33), (39, 28), (32, 27)))]
    if kind == 'straight':
        return [('hornL', BONEH, P((18, 20), (10, 8), (8, 2), (15, 14), (20, 17))), ('hornR', BONEH, P((32, 20), (40, 8), (42, 2), (35, 14), (30, 17)))]
    if kind == 'crest':
        return [('hornC', BONEH, P((23, 17), (25, 3), (27, 17)))]


def axe(x=46, y0=26):
    return [('shaft', DARK_WOOD, R(x - 1, y0 + 3, x, 49)), ('head', IRONB, T.M(O(x - 10, y0, x + 3, y0 + 14), O(x - 13, y0 + 3, x - 3, y0 + 11))),
            ('head.star', FLAT(OUTLINE), R(x - 6, y0 + 6, x - 6, y0 + 7)), ('spike', IRONB, P((x - 1, y0 + 2), (x, y0 - 5), (x + 2, y0 + 2)))]


def sword(x=47, y0=14):
    return [('blade', STEEL, P((x - 2, y0 + 5), (x, y0), (x + 2, y0 + 5), (x + 2, y0 + 26), (x - 2, y0 + 26))),
            ('guard', BRONZE, R(x - 4, y0 + 26, x + 4, y0 + 28)), ('grip', LEATHER, R(x - 1, y0 + 28, x + 1, y0 + 36))]


def shield(kind, plate, trim):
    if kind == 'round':
        return [('shield', plate, O(0, 20, 15, 40)), ('shield.rim', trim, T.M(O(0, 20, 15, 40), O(2, 22, 13, 38))), ('shield.boss', trim, O(5, 27, 9, 33))]
    return [('shield', plate, rr(0, 19, 14, 41, 3)), ('shield.rim', trim, T.M(rr(0, 19, 14, 41, 3), rr(2, 21, 12, 39, 2))), ('shield.eye', CRIM, O(4, 26, 10, 34))]


def chaos(plate, trim, horn, cl, shield_kind, weapon):
    p = cloak(cl)
    p += [('body', plate, O(7, 16, 43, 42))]
    p += [('armL', plate, L(12, 30, 8, 38, 7)), ('armR', plate, L(38, 30, 45, 40, 7))]
    p += [('padL', plate, O(1, 16, 18, 35)), ('padR', plate, O(32, 16, 49, 35)),
          ('padL.band', trim, R(4, 26, 15, 27)), ('padR.band', trim, R(35, 26, 46, 27)),
          ('spkL', trim, P((6, 17), (9, 11), (12, 17))), ('spkR', trim, P((38, 17), (41, 11), (44, 17)))]
    p += horns(horn)
    hl = [tuple(min(255, int(c * 1.4)) for c in t) for t in plate]
    p += [('helm', hl, O(18, 16, 32, 32)), ('comb', trim, R(24, 14, 25, 33))]
    p += shield(shield_kind, plate, trim) + [hand('fistL', 7, 42, plate, 3)]
    p += (axe() if weapon == 'axe' else sword()) + [hand('fistR', 45 if weapon == 'axe' else 47, 43, plate, 3)]
    return p


DESIGNS = [('1', 'Ram horns, bronze, axe, round shield', lambda: chaos(BLACK, BRONZE, 'ram', 'fur', 'round', 'axe')),
           ('2', 'Bull horns, brass, red cloak, sword', lambda: chaos(BLUEBLK, BRASS, 'bull', 'red', 'kite', 'sword')),
           ('3', 'Back-swept horns, red trim, axe, no cloak', lambda: chaos(REDBLK, BRASS, 'back', 'none', 'kite', 'axe')),
           ('4', 'Straight forward horns, bronze, fur cloak, sword', lambda: chaos(BLACK, BRONZE, 'straight', 'fur', 'round', 'sword')),
           ('5', 'One crest horn, brass, red cloak, axe', lambda: chaos(BLUEBLK, BRASS, 'crest', 'red', 'kite', 'axe'))]


def pic(parts, seed):
    return on_base((30, 30), OG.scaled(parts, 1.2), seed)


def main():
    img = os.path.join(PUB, 'tow', 'images')
    ld = lambda n: Image.open(os.path.join(img, n + '.png')).convert('RGBA')
    top = [('Empire halberdier', ld('tow-emp-halberdier')), ('Dwarf warrior (approved)', ld('tow-dw-warrior'))]
    items = [(f'{n}. {c}', pic(f(), 7 + int(n))) for n, c, f in DESIGNS]
    cw, ch = 940, 390
    sheet = Image.new('RGB', (1900, 270 + 3 * ch), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((10, 10), 'CHAOS WARRIOR from the Empire trooper: bulked up, in plate, with horns', font=FONT, fill=(255, 255, 255))
    for i, (label, im) in enumerate(top):
        x, y = 10 + i * 270, 36
        d.text((x, y), label, font=FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((200, 200), Image.NEAREST).convert('RGB'), (x, y + 22))
    for i, (label, im) in enumerate(items):
        x, y = 10 + (i % 2) * cw, 270 + (i // 2) * ch
        d.text((x, y), label, font=FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((300, 300), Image.NEAREST).convert('RGB'), (x, y + 22))
        r = Image.new('RGBA', (im.width * 5, im.height * 3))
        for a in range(5):
            for b in range(3):
                r.paste(im, (a * im.width, b * im.height))
        sheet.paste(r.resize((r.width * 2, r.height * 2), Image.NEAREST).convert('RGB'), (x + 315, y + 22))
    out = os.path.join(PUB, 'tow-chaos-designs-3.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-chaos-designs-3.png'))


if __name__ == '__main__':
    main()
