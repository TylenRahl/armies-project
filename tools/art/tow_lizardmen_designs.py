"""5 top-down LIZARD WARRIOR designs: a big reptile from above, facing up -- broad scaly body, a long blunt
snout forward, a crest and spines along the head and spine, a THICK tail trailing behind, clawed hands, an
obsidian-edged club or spear at the right, a round or other shield with a gold sun on the left.
Writes previews/tow-lizardmen-designs.png and a copy beside this file."""
import os, shutil
from PIL import Image, ImageDraw, ImageFont
import tow_sprites as T
from tow_sprites import (R, O, L, P, U, M, C, FLAT, IVORY, GOLD, WOOD, DARK_WOOD, LEATHER, STEEL, YELLOW, GUNMETAL,
                         on_base, hand)

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, '..', 'public')
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
BLUE = [(0x4c, 0x8c, 0xb4), (0x2e, 0x64, 0x8a), (0x1a, 0x3e, 0x58)]
GREEN = [(0x5a, 0xa0, 0x4c), (0x3a, 0x74, 0x30), (0x20, 0x4a, 0x1c)]
TEAL = [(0x3c, 0xa0, 0x94), (0x24, 0x74, 0x6c), (0x14, 0x48, 0x42)]
OCHRE = [(0xd0, 0xa8, 0x50), (0xa4, 0x7c, 0x32), (0x6c, 0x50, 0x1c)]
DARKJ = [(0x2e, 0x7c, 0x74), (0x1c, 0x54, 0x4e), (0x0e, 0x30, 0x2c)]
BELLY = {id(BLUE): (0xc0, 0xd8, 0xa0)}
CREST_RED = [(0xe0, 0x58, 0x38), (0xb0, 0x34, 0x20), (0x70, 0x1c, 0x12)]
CREST_GOLD = GOLD
OBS = [(0x4a, 0x4a, 0x58), (0x2a, 0x2a, 0x36), (0x14, 0x14, 0x1c)]
JADE = [(0x70, 0xe0, 0xa8), (0x38, 0xb0, 0x7c), (0x1c, 0x70, 0x4c)]


def rr(x0, y0, x1, y1, c):
    return P((x0 + c, y0), (x1 - c + 1, y0), (x1 + 1, y0 + c), (x1 + 1, y1 - c + 1), (x1 - c + 1, y1 + 1),
             (x0 + c, y1 + 1), (x0, y1 - c + 1), (x0, y0 + c))


def tail(sc, bend):
    """A thick tapering tail down the back of the picture; bend shifts the tip left (-) or right (+)."""
    b = bend
    return [('tail', sc, P((18, 34), (32, 34), (31 + b // 2, 41), (28 + b, 49), (23 + b, 49), (19 + b // 2, 41))),
            ('tail.mark', FLAT(sc[2]), U(L(22 + b // 3, 42, 28 + b // 3, 42, 1), L(23 + b // 2, 46, 27 + b // 2, 46, 1)))]


def body(sc, trim=None, gold=False):
    p = [('body', sc, O(8, 20, 42, 39)), ('body.mark', FLAT(sc[2]), U(R(14, 30, 16, 30), R(34, 33, 36, 33), R(20, 36, 22, 36), R(28, 26, 30, 26))),
         ('belly', FLAT(sc[0]), R(23, 33, 26, 38)),
         ('shL', sc, O(4, 22, 17, 37)), ('shR', sc, O(33, 22, 46, 37)),
         ('shL.mark', FLAT(sc[2]), U(R(8, 27, 10, 27), R(11, 31, 13, 31))), ('shR.mark', FLAT(sc[2]), U(R(38, 27, 40, 27), R(36, 31, 38, 31)))]
    if gold:
        p += [('padL', GOLD, rr(3, 22, 15, 33, 3)), ('padR', GOLD, rr(35, 22, 47, 33, 3)),
              ('collar', GOLD, rr(17, 24, 33, 28, 1)), ('padL.mark', FLAT(GOLD[2]), R(7, 26, 11, 26)), ('padR.mark', FLAT(GOLD[2]), R(39, 26, 43, 26))]
    elif trim:
        p += [('armband', trim, U(R(6, 31, 14, 32), R(36, 31, 44, 32)))]
    return p


def spine(kind, sc):
    if kind == 'fin':
        return [('fin', CREST_RED, P((24, 27), (26, 27), (27, 36), (23, 36))), ('fin.mark', FLAT(CREST_RED[2]), R(25, 28, 25, 35))]
    if kind == 'spikes':
        return [('spk', CREST_GOLD, U(*[P((22, y), (28, y), (25, y - 4)) for y in (28, 33, 38)]))]
    return []


def head(sc, crest='fin', jade=False):
    p = []
    if crest == 'frill':
        p += [('frill', CREST_RED, P((19, 18), (12, 14), (10, 9), (16, 10), (20, 6), (25, 8), (30, 6), (34, 10), (40, 9), (38, 14), (31, 18))),
              ('frill.mark', FLAT(CREST_RED[2]), U(L(14, 12, 20, 16, 1), L(36, 12, 30, 16, 1), L(25, 10, 25, 14, 1)))]
    p += [('eyeL', sc, O(16, 13, 21, 19)), ('eyeR', sc, O(29, 13, 34, 19)),
          ('skull', sc, P((20, 25), (18, 19), (20, 13), (22, 8), (21, 4), (23, 1), (27, 1), (29, 4), (28, 8), (30, 13), (32, 19), (30, 25))),
          ('snout.mark', FLAT(sc[2]), U(R(23, 3, 23, 4), R(26, 3, 26, 4), R(22, 9, 28, 9), R(21, 15, 29, 15))),
          ('teeth.mark', FLAT(IVORY[0]), U(R(22, 2, 22, 2), R(24, 1, 24, 1), R(26, 1, 26, 1), R(28, 2, 28, 2))),
          ('eyes.mark', FLAT(YELLOW[0]), U(R(18, 15, 19, 16), R(31, 15, 32, 16)))]
    if crest == 'fin':
        p += [('hfin', CREST_RED, P((24, 14), (26, 14), (26, 24), (24, 24)))]
    elif crest == 'spikes':
        p += [('hspk', CREST_GOLD, U(P((21, 17), (18, 14), (21, 14)), P((29, 17), (32, 14), (29, 14)), P((20, 21), (16, 19), (20, 18)), P((30, 21), (34, 19), (30, 18))))]
    if jade:
        p += [('gem', JADE, R(24, 8, 25, 9))]
    return p


def claw(x, y, flip=False):
    return [('fist', None, None)]  # placeholder (never used)


def fist(x, y, sc):
    return [hand('fist' + str(x), x, y, sc, 3), (f'claw{x}.mark', FLAT(IVORY[0]), U(R(x - 2, y - 4, x - 2, y - 4), R(x, y - 4, x, y - 4), R(x + 2, y - 4, x + 2, y - 4)))]


def club(x=40):
    return [('club.haft', LEATHER, R(x, 16, x + 1, 34)), ('club.pom', GOLD, R(x - 1, 33, x + 2, 35)),
            ('club', WOOD, P((x - 3, 2), (x + 4, 0), (x + 5, 16), (x - 2, 17))),
            ('club.obs', OBS, U(*[P((x + 5, yy), (x + 8, yy + 2), (x + 5, yy + 4)) for yy in (2, 7, 12)] + [P((x - 3, yy), (x - 6, yy + 2), (x - 3, yy + 4)) for yy in (4, 9, 14)])),
            ('club.mark', FLAT(WOOD[2]), R(x + 1, 3, x + 1, 15))]


def spear(x=40):
    return [('shaft', WOOD, R(x, 8, x, 48)), ('point', OBS, P((x - 3, 9), (x, 0), (x + 3, 9))),
            ('point.mark', FLAT(OBS[0]), R(x, 3, x, 8)), ('tassel', JADE, R(x - 1, 10, x + 1, 12)), ('bind', GOLD, R(x - 1, 9, x + 1, 9))]


def sun(cx, cy, r=3):
    rays = U(*[L(cx, cy, int(cx + r * 1.7 * dx), int(cy + r * 1.7 * dy), 1) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (.7, .7), (-.7, .7), (.7, -.7), (-.7, -.7))])
    return [('sun', GOLD, O(cx - 2, cy - 2, cx + 2, cy + 2)), ('sun.mark', FLAT(GOLD[0]), rays)]


def sh_round(f=JADE):
    return [('shield', GOLD, O(0, 12, 15, 30)), ('shield.in', f, O(2, 14, 13, 28))] + sun(7, 21)


def sh_oval():
    return [('shield', GOLD, rr(0, 8, 14, 34, 5)), ('shield.in', BLUE, rr(2, 10, 12, 32, 4))] + sun(7, 21)


def sh_hex():
    return [('shield', GOLD, P((7, 9), (14, 15), (14, 27), (7, 33), (0, 27), (0, 15))), ('shield.in', JADE, P((7, 11), (12, 16), (12, 26), (7, 31), (2, 26), (2, 16)))] + sun(7, 21)


def sh_square():
    return [('shield', GOLD, rr(0, 11, 14, 31, 3)), ('shield.in', OCHRE, rr(2, 13, 12, 29, 2))] + sun(7, 21)


def lizard(sc, crest, weapon, shield=None, bend=0, gold=False, trim=None, jade=False):
    parts = tail(sc, bend) + body(sc, trim, gold) + spine(crest if crest != 'frill' else 'none', sc)
    parts += [('armL', sc, L(11, 33, 8, 25, 7)), ('armR', sc, L(40, 32, 41, 22, 7))]
    parts += head(sc, crest, jade)
    parts += shield() if shield else []
    parts += fist(8, 29 if shield else 27, sc)
    parts += weapon() + fist(41, 22, sc)
    return parts


DESIGNS = [('1', 'Blue, red fin, club, round sun shield', lambda: lizard(BLUE, 'fin', club, sh_round, 0, trim=GOLD)),
           ('2', 'Green, gold spikes, spear, oval shield', lambda: lizard(GREEN, 'spikes', spear, sh_oval, 6, trim=GOLD)),
           ('3', 'Teal, red frill, club, hex shield', lambda: lizard(TEAL, 'frill', club, sh_hex, -6, trim=GOLD, jade=True)),
           ('4', 'Ochre, spear, square sun shield', lambda: lizard(OCHRE, 'fin', spear, sh_square, 4, trim=JADE)),
           ('5', 'Gold armour, jade, club, oval shield', lambda: lizard(DARKJ, 'spikes', club, sh_oval, -4, gold=True, jade=True))]


def regiment(im):
    r = Image.new('RGBA', (250, 150))
    for i in range(5):
        for j in range(3):
            r.paste(im, (i * 50, j * 50))
    return r.resize((500, 300), Image.NEAREST)


def main():
    img = os.path.join(PUB, 'tow', 'images')
    ld = lambda n: Image.open(os.path.join(img, n + '.png')).convert('RGBA')
    top = [('Empire halberdier', ld('tow-emp-halberdier')), ('Dwarf warrior', ld('tow-dw-warrior')), ('Orc boy', ld('tow-og-orc-boy')), ('Rat Warrior', ld('tow-sk-rat-warrior'))]
    items = [(f'{n}. {c}', on_base((25, 25), f(), 7)) for n, c, f in DESIGNS] + [('NOW: current lizard warrior', ld('tow-lz-lizard'))]
    cw, ch = 840, 345
    sheet = Image.new('RGB', (cw * 2 + 20, 36 + 300 + 3 * ch), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((10, 10), 'LIZARD WARRIOR, top-down, facing up (compared with the human, dwarf, orc and rat warrior)', font=FONT, fill=(255, 255, 255))
    for i, (label, im) in enumerate(top):
        x, y = 10 + i * 270, 36
        d.text((x, y), label, font=FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((250, 250), Image.NEAREST).convert('RGB'), (x, y + 24))
    for i, (label, im) in enumerate(items):
        x, y = 10 + (i % 2) * cw, 36 + 300 + (i // 2) * ch
        d.text((x, y), label, font=FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((300, 300), Image.NEAREST).convert('RGB'), (x, y + 24))
        sheet.paste(regiment(im).convert('RGB'), (x + 315, y + 24))
    out = os.path.join(PUB, 'lab', 'previews', 'tow-lizardmen-designs.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-lizardmen-designs.png'))


if __name__ == '__main__':
    main()
