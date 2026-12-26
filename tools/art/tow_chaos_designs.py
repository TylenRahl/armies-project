"""5 top-down CHAOS WARRIOR designs (tow-woc-warrior is 60x60, a 30 mm base): a huge armoured man in baroque dark
plate -- very big spiked pauldrons, a horned helm that reads as a helm (a crest ridge, a visor slit, horns), a fur or
tattered cloak behind, brass/bronze trim, a heavy axe or sword, a shield with a chaos star or eye. Drawn at 50x50 and
scaled 1.2 to the 60x60 picture. Writes previews/tow-chaos-designs.png and a copy beside this file."""
import os, shutil
from PIL import Image, ImageDraw, ImageFont
import tow_sprites as T
from tow_sprites import (R, O, L, P, U, M, C, FLAT, IVORY, GOLD, WOOD, DARK_WOOD, LEATHER, STEEL, YELLOW, OUTLINE, GUNMETAL, CLOTH_RED,
                         on_base, hand, mirrored_x)
import tow_redraw_og as OG

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, '..', 'public')
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
BLACK = [(0x5c, 0x5a, 0x68), (0x34, 0x32, 0x3e), (0x1a, 0x18, 0x22)]
BLUEBLK = [(0x4c, 0x58, 0x7c), (0x2c, 0x34, 0x54), (0x16, 0x1a, 0x30)]
REDBLK = [(0x78, 0x40, 0x48), (0x4c, 0x22, 0x2a), (0x2a, 0x10, 0x16)]
BRONZE = [(0xe0, 0xa8, 0x58), (0xb0, 0x78, 0x30), (0x70, 0x48, 0x18)]
BRASS = [(0xf0, 0xc8, 0x50), (0xc0, 0x96, 0x30), (0x80, 0x60, 0x1c)]
CRIM = [(0xc8, 0x30, 0x30), (0x90, 0x1c, 0x1c), (0x58, 0x0e, 0x0e)]
FURC = [(0xa8, 0x98, 0x88), (0x78, 0x68, 0x5a), (0x4a, 0x40, 0x36)]
BONEH = [(0xf0, 0xe8, 0xd0), (0xcc, 0xc0, 0xa0), (0x90, 0x84, 0x68)]


def rr(x0, y0, x1, y1, c):
    return P((x0 + c, y0), (x1 - c + 1, y0), (x1 + 1, y0 + c), (x1 + 1, y1 - c + 1), (x1 - c + 1, y1 + 1),
             (x0 + c, y1 + 1), (x0, y1 - c + 1), (x0, y0 + c))


def both(name, mat, shape):
    return [(name + 'R', mat, shape), (name + 'L', mat, mirrored_x(shape, 50))]


def cloak(kind):
    if kind == 'fur':
        return [('cloak', FURC, P((8, 24), (42, 24), (47, 34), (44, 40), (47, 47), (40, 49), (35, 46), (30, 49), (25, 46), (20, 49), (15, 46), (10, 49), (3, 47), (6, 40), (3, 34))),
                ('cloak.mark', FLAT(FURC[2]), U(R(10, 33, 12, 33), R(38, 36, 40, 36), R(20, 43, 22, 43), R(29, 44, 31, 44), R(14, 40, 16, 40)))]
    if kind == 'red':
        return [('cloak', CRIM, P((9, 26), (41, 26), (47, 48), (40, 44), (34, 49), (28, 44), (22, 49), (16, 44), (10, 49), (3, 48))),
                ('cloak.mark', FLAT(CRIM[2]), U(L(16, 32, 12, 44, 1), L(34, 32, 38, 44, 1), L(25, 34, 25, 44, 1)))]
    return []


def pauldrons(plate, trim, big=True):
    p = both('pa', plate, O(1, 18, 19, 38)) + both('pa.rim', trim, T.M(O(1, 18, 19, 38), O(3, 20, 17, 36)))[:0]
    p = [('paR', plate, O(31, 18, 49, 38)), ('paL', plate, O(1, 18, 19, 38)),
         ('paR.rim', trim, T.M(O(31, 18, 49, 38), O(33, 20, 47, 36))), ('paL.rim', trim, T.M(O(1, 18, 19, 38), O(3, 20, 17, 36))),
         ('paR.band', trim, R(35, 27, 45, 28)), ('paL.band', trim, R(5, 27, 15, 28)),
         ('spkR', trim, U(P((36, 19), (40, 11), (43, 19)), P((44, 22), (50, 20), (46, 28)))),
         ('spkL', trim, U(P((7, 19), (10, 11), (14, 19)), P((6, 22), (0, 20), (4, 28))))]
    return p


def helm(horn, plate, trim):
    base = [('helm', plate, O(18, 11, 32, 27)), ('helm.crest', trim, R(24, 10, 25, 26)), ('helm.brow', trim, R(19, 13, 31, 14)),
            ('helm.slit', FLAT(OUTLINE), R(21, 16, 29, 17)), ('helm.cheek', FLAT(plate[2]), U(R(19, 22, 21, 22), R(29, 22, 31, 22)))]
    if horn == 'ram':
        h = [('hornL', BONEH, U(T.M(O(7, 10, 19, 22), O(10, 13, 16, 19)), P((18, 18), (13, 20), (13, 23), (19, 22)))),
             ('hornR', BONEH, U(T.M(O(31, 10, 43, 22), O(34, 13, 40, 19)), P((32, 18), (37, 20), (37, 23), (31, 22))))]
        return h + base
    if horn == 'bull':
        h = [('hornL', BONEH, P((19, 17), (11, 18), (7, 12), (7, 2), (11, 9), (17, 12), (19, 13))),
             ('hornR', BONEH, P((31, 17), (39, 18), (43, 12), (43, 2), (39, 9), (33, 12), (31, 13)))]
        return h + base
    if horn == 'crest':
        return base + [('horn', BONEH, P((23, 12), (25, 2), (27, 12))), ('plume', CRIM, P((23, 24), (27, 24), (28, 32), (22, 32)))]
    if horn == 'back':
        h = [('hornL', BONEH, P((19, 17), (9, 19), (3, 28), (7, 30), (11, 24), (19, 22))), ('hornR', BONEH, P((31, 17), (41, 19), (47, 28), (43, 30), (39, 24), (31, 22)))]
        return h + base
    if horn == 'spikes':
        sp = U(*[P((cx - 2, cy), (cx, cy - 5), (cx + 2, cy)) for cx, cy in ((16, 14), (13, 19), (14, 24), (34, 14), (37, 19), (36, 24), (20, 9), (30, 9))])
        return [('spk', trim, sp)] + base


def chaos_star(cx, cy, col, r=5):
    rays = U(*[L(cx, cy, int(round(cx + r * dx)), int(round(cy + r * dy)), 1) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (.7, .7), (-.7, .7), (.7, -.7), (-.7, -.7))])
    dots = U(*[O(int(round(cx + r * dx)) - 1, int(round(cy + r * dy)) - 1, int(round(cx + r * dx)), int(round(cy + r * dy))) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (.7, .7), (-.7, .7), (.7, -.7), (-.7, -.7))])
    return [('star.mark', FLAT(col[0]), rays), ('star.dots', col, dots)]


def shield(kind, plate, trim):
    if kind == 'round':
        return [('shield', plate, O(0, 13, 15, 32)), ('shield.rim', trim, T.M(O(0, 13, 15, 32), O(2, 15, 13, 30)))] + chaos_star(7, 22, trim, 4)
    if kind == 'kite':
        return [('shield', plate, P((1, 10), (14, 10), (14, 24), (7, 36), (1, 24))), ('shield.rim', trim, T.M(P((1, 10), (14, 10), (14, 24), (7, 36), (1, 24)), P((3, 12), (12, 12), (12, 23), (7, 32), (3, 23)))),
                ('eye', CRIM, O(4, 17, 11, 24)), ('eye.in', FLAT(YELLOW[0]), O(6, 19, 9, 22)), ('eye.p', FLAT(OUTLINE), R(7, 20, 8, 21))]
    return [('shield', plate, rr(0, 11, 14, 33, 3)), ('shield.rim', trim, T.M(rr(0, 11, 14, 33, 3), rr(2, 13, 12, 31, 2)))] + chaos_star(7, 22, CRIM, 4)


def axe(x=44, trim=BRONZE):
    return [('shaft', DARK_WOOD, R(x, 8, x + 1, 44)), ('head', BLACK, T.M(O(x - 9, 0, x + 5, 18), O(x - 13, 3, x - 1, 15))),
            ('head.edge', FLAT(STEEL[0]), U(R(x - 8, 4, x - 8, 14), R(x - 6, 2, x - 4, 2))),
            ('head.gold', trim, R(x - 1, 8, x + 2, 10)), ('spike', BLACK, P((x + 1, 6), (x + 7, 7), (x + 1, 11)))]


def sword(x=44):
    return [('blade', STEEL, P((x - 2, 8), (x, 0), (x + 2, 8), (x + 2, 28), (x - 2, 28))), ('blade.mark', FLAT(STEEL[2]), R(x, 4, x, 27)),
            ('guard', BRONZE, R(x - 6, 28, x + 6, 30)), ('grip', LEATHER, R(x - 1, 30, x + 1, 38)), ('pom', BRONZE, R(x - 2, 38, x + 2, 40))]


def halberd(x=44):
    return [('shaft', DARK_WOOD, R(x, 6, x, 46)), ('blade', BLACK, P((x + 1, 8), (x + 3, 2), (x + 6, 4), (x + 6, 12), (x + 1, 14))),
            ('blade.edge', FLAT(STEEL[0]), R(x + 5, 5, x + 5, 11)), ('spk', BLACK, P((x - 1, 8), (x, -1), (x + 1, 8))), ('hook', BLACK, P((x - 1, 9), (x - 6, 12), (x - 1, 13)))]


def warrior(plate, trim, horn, cl, shield_kind, weapon, across=False):
    p = cloak(cl)
    dy = 8 if across else 0
    body = [('torso', plate, O(12, 22, 38, 46)), ('torso.trim', trim, U(R(23, 30, 26, 44), R(14, 36, 36, 37))), ('belt', trim, R(15, 41, 35, 42))] + pauldrons(plate, trim) + helm(horn, plate, trim)
    arms = [('armL', plate, L(10, 30, 8, 26, 6)), ('armR', plate, L(40, 30, 42, 24, 6))]
    if across:
        low = T.moved(body, 0, dy)
        p += low + [('armL', plate, L(10, 38, 14, 8, 7)), ('armR', plate, L(40, 38, 35, 9, 7))]
        p += [hand('pawR', 35, 9, plate, 3), ('haft', DARK_WOOD, R(3, 3, 41, 4)), ('knob', trim, R(1, 2, 3, 5)),
              ('gaxe', BLACK, P((38, 4), (41, 0), (49, 1), (49, 12), (44, 14), (38, 8))), ('gaxe.edge', FLAT(STEEL[0]), R(47, 3, 47, 10)),
              ('gaxe.spk', BLACK, P((38, 0), (36, -3), (40, 2))),
              hand('pawL', 14, 4, plate, 3)]
        return p
    p += body + arms
    if shield_kind:
        p += shield(shield_kind, plate, trim) + [hand('fistL', 8, 34, plate, 3)]
    else:
        p += [hand('fistL', 8, 28, plate, 3)]
    p += {'axe': axe, 'sword': sword, 'halberd': halberd}[weapon]() + [hand('fistR', 43, 32, plate, 3)]
    return p


DESIGNS = [('1', 'Ram horns, bronze trim, axe, star shield', lambda: warrior(BLACK, BRONZE, 'ram', 'fur', 'round', 'axe')),
           ('2', 'Bull horns, red cloak, sword, eye shield', lambda: warrior(BLUEBLK, BRASS, 'bull', 'red', 'kite', 'sword')),
           ('3', 'Crest horn and plume, great axe across', lambda: warrior(REDBLK, BRASS, 'crest', 'none', None, None, across=True)),
           ('4', 'Back-swept horns, fur cloak, sword, star shield', lambda: warrior(BLACK, BRASS, 'back', 'fur', 'square', 'sword')),
           ('5', 'Spiked crown helm, tattered red, halberd', lambda: warrior(BLUEBLK, BRONZE, 'spikes', 'red', 'round', 'halberd'))]


def regiment(im):
    w, h = im.size
    r = Image.new('RGBA', (w * 5, h * 3))
    for i in range(5):
        for j in range(3):
            r.paste(im, (i * w, j * h))
    return r.resize((r.width * 2 * 50 // w // 2 * 1, r.height * 2 * 50 // h // 2 * 1), Image.NEAREST) if False else r.resize((500, 300), Image.NEAREST)


def pic(parts, seed):
    return on_base((30, 30), OG.scaled(parts, 1.2), seed)


def main():
    img = os.path.join(PUB, 'tow', 'images')
    ld = lambda n: Image.open(os.path.join(img, n + '.png')).convert('RGBA')
    top = [('Empire halberdier', ld('tow-emp-halberdier')), ('Dwarf warrior', ld('tow-dw-warrior')), ('Orc boy', ld('tow-og-orc-boy')),
           ('Rat Warrior', ld('tow-sk-rat-warrior')), ('Lizard', ld('tow-lz-lizard'))]
    items = [(f'{n}. {c}', pic(f(), 7 + int(n))) for n, c, f in DESIGNS] + [('NOW: current Chaos Warrior (60x60)', ld('tow-woc-warrior'))]
    cw, ch = 940, 390
    sheet = Image.new('RGB', (1900, 270 + 3 * ch), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((10, 10), 'CHAOS WARRIOR, top-down, facing up (compared with the human, dwarf, orc, rat warrior and lizard)', font=FONT, fill=(255, 255, 255))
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
        sheet.paste(r.resize((r.width * 2 // 1, r.height * 2 // 1), Image.NEAREST).convert('RGB') if False else r.resize((r.width * 2, r.height * 2), Image.NEAREST).convert('RGB'), (x + 315, y + 22))
    out = os.path.join(PUB, 'lab', 'previews', 'tow-chaos-designs.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-chaos-designs.png'))


if __name__ == '__main__':
    main()
