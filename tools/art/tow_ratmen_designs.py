"""5 top-down RAT WARRIOR designs: a rat-man seen from above, facing up -- narrow hunched body, pointed snout
with whiskers, big round ears, a long pink tail trailing behind, mangy fur, rags and rusty scrap, a rusty
blade or spear at the right, a ragged shield on the left in some. Writes previews/tow-ratmen-designs.png."""
import os, shutil
from PIL import Image, ImageDraw, ImageFont
import tow_sprites as T
from tow_sprites import (R, O, L, P, U, M, C, FLAT, IRON, BLACK_IRON, CHOPPA, STEEL, LEATHER, WOOD, DARK_WOOD, TUNIC,
                         CLOTH_GREY, SNOUT, RAG, YELLOW, on_base, hand, mirrored_x)

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, '..', 'public')
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
FUR_BROWN = [(0x9a, 0x78, 0x56), (0x72, 0x54, 0x3a), (0x4a, 0x36, 0x26)]
FUR_GREY = [(0xa4, 0xa2, 0x9c), (0x7a, 0x78, 0x74), (0x4e, 0x4c, 0x4a)]
FUR_BLACK = [(0x6a, 0x58, 0x4e), (0x46, 0x3a, 0x34), (0x2a, 0x22, 0x1e)]
FUR_TAN = [(0xc0, 0xa0, 0x70), (0x96, 0x78, 0x50), (0x60, 0x4a, 0x30)]
PINK = SNOUT
WHISK = FLAT((0xe8, 0xe0, 0xd0))
STEELRUST = [(0xa8, 0xa8, 0xa0), (0x78, 0x72, 0x68), (0x4a, 0x42, 0x38)]
RUST = [(0xb4, 0x74, 0x44), (0x84, 0x4c, 0x2c), (0x54, 0x2c, 0x18)]
RAGS = [(0x8a, 0x82, 0x6a), (0x62, 0x5c, 0x48), (0x3e, 0x3a, 0x2c)]
RAGS_RED = [(0x9a, 0x44, 0x34), (0x70, 0x2c, 0x22), (0x44, 0x18, 0x14)]


def rr(x0, y0, x1, y1, c):
    return P((x0 + c, y0), (x1 - c + 1, y0), (x1 + 1, y0 + c), (x1 + 1, y1 - c + 1), (x1 - c + 1, y1 + 1),
             (x0 + c, y1 + 1), (x0, y1 - c + 1), (x0, y0 + c))


def tail(path, w=2):
    """A long pink tail: a chain of short thick lines along path, trailing behind (down the picture)."""
    parts = []
    for i in range(len(path) - 1):
        parts.append((f'tail{i}', PINK, L(path[i][0], path[i][1], path[i + 1][0], path[i + 1][1], w)))
    return [(n if i else 'tail', m, s) for i, (n, m, s) in enumerate(parts)] and \
        [('tail', PINK, U(*[L(path[i][0], path[i][1], path[i + 1][0], path[i + 1][1], w) for i in range(len(path) - 1)]))]


def head(fur, helm=None, hood=None, ear_in=PINK):
    p = [('earL', fur, O(13, 12, 21, 20)), ('earR', fur, O(29, 12, 37, 20)),
         ('earL.in', ear_in, O(15, 14, 19, 18)), ('earR.in', ear_in, O(31, 14, 35, 18)),
         ('skull', fur, O(19, 11, 31, 23)), ('snout', fur, P((22, 14), (28, 14), (26, 3), (24, 3))),
         ('nose', PINK, R(24, 1, 25, 3)),
         ('eyes.mark', FLAT((0xd8, 0x30, 0x28)), U(R(21, 13, 21, 14), R(28, 13, 28, 14))),
         ('whisk.mark', WHISK, U(L(22, 7, 18, 6, 1), L(22, 9, 18, 10, 1), L(27, 7, 31, 6, 1), L(27, 9, 31, 10, 1)))]
    if helm:
        p += [('helm', helm, O(19, 13, 31, 24)), ('helm.rim', FLAT(helm[2]), R(20, 18, 30, 18)),
              ('helm.riv', FLAT(helm[0]), U(R(21, 21, 21, 21), R(29, 21, 29, 21))), ('helm.nose', helm, R(24, 10, 25, 15))]
    if hood:
        p += [('hood', hood, O(18, 12, 32, 25)), ('hood.fold', FLAT(hood[2]), U(R(21, 20, 29, 20), R(25, 14, 25, 19)))]
    return p


def body(fur, rags=None, plate=None, pauld=None):
    p = [('body', fur, O(13, 20, 37, 38)), ('body.mark', FLAT(fur[2]), U(R(20, 31, 22, 31), R(28, 34, 30, 34), R(24, 27, 25, 27)))]
    if rags:
        p += [('rags', rags, P((15, 26), (35, 26), (37, 38), (33, 36), (29, 39), (25, 36), (21, 39), (17, 36), (13, 38))),
              ('rags.mark', FLAT(rags[2]), U(R(22, 29, 22, 34), R(28, 29, 28, 34)))]
    if plate:
        p += [('plate', plate, rr(18, 26, 32, 36, 2)), ('plate.riv', FLAT(plate[0]), U(R(20, 28, 20, 28), R(30, 28, 30, 28), R(25, 34, 25, 34)))]
    p += [('shL', fur, O(8, 22, 19, 33)), ('shR', fur, O(31, 22, 42, 33))]
    if pauld:
        p += [('pauldR', pauld, P((31, 22), (40, 20), (43, 27), (40, 33), (32, 32))),
              ('pauldR.spk', STEEL, U(P((35, 21), (37, 16), (39, 21)), P((41, 24), (45, 22), (42, 28)))),
              ('pauldR.riv', FLAT(pauld[2]), R(36, 28, 36, 28))]
    return p


def arms(fur):
    return [('armL', fur, L(11, 29, 10, 24, 4)), ('armR', fur, L(39, 29, 40, 24, 4))]


def paw(x, y):
    return hand('paw', x, y, PINK, 2)


def sword(x=40, big=False):
    return [('blade', STEELRUST, P((x - 1, 3), (x + 1, 1), (x + 2, 3), (x + 2, 21), (x - 1, 21))),
            ('blade.mark', FLAT(RUST[0]), U(R(x, 6, x, 9), R(x, 14, x, 17), R(x + 2, 11, x + 2, 12))),
            ('guard', IRON, R(x - 3, 21, x + 5, 22)), ('grip', LEATHER, R(x, 22, x + 1, 28)), ('pom', IRON, R(x - 1, 28, x + 2, 29))]


def cleaver(x=40):
    return [('blade', STEELRUST, P((x - 2, 8), (x + 1, 4), (x + 8, 6), (x + 8, 20), (x - 2, 21))),
            ('blade.mark', FLAT(RUST[2]), U(R(x + 5, 8, x + 5, 18), R(x + 8, 11, x + 8, 12))),
            ('grip', LEATHER, R(x, 21, x + 1, 30)), ('pom', IRON, R(x - 1, 29, x + 2, 31))]


def spear(x=40):
    return [('shaft', WOOD, R(x, 7, x, 49)), ('point', RUST, P((x - 2, 8), (x, 0), (x + 2, 8))),
            ('point.mark', FLAT(RUST[2]), R(x, 3, x, 7)), ('bind', RAGS_RED, R(x - 1, 8, x + 1, 9))]


def s_round():
    return [('shield', WOOD, O(1, 13, 14, 29)), ('shield.band', IRON, O(2, 14, 13, 28)), ('shield.pl', DARK_WOOD, O(3, 15, 12, 27)),
            ('shield.mark', FLAT(WOOD[2]), U(R(7, 15, 7, 27), R(3, 21, 12, 21))), ('shield.boss', IRON, O(5, 19, 9, 23))]


def s_kite():
    return [('shield', IRON, P((1, 12), (14, 12), (14, 24), (8, 35), (1, 24))), ('shield.in', RUST, P((3, 14), (12, 14), (12, 23), (8, 31), (3, 23))),
            ('shield.mark', FLAT(RUST[2]), U(R(7, 14, 7, 30), R(3, 20, 12, 20)))]


def s_sheet():
    return [('shield', IRON, rr(0, 11, 13, 34, 1)), ('shield.in', RUST, rr(2, 13, 11, 32, 1)),
            ('shield.riv', FLAT(IRON[0]), U(R(3, 14, 3, 14), R(10, 14, 10, 14), R(3, 30, 3, 30), R(10, 30, 10, 30))),
            ('shield.mark', FLAT(RUST[2]), U(L(3, 18, 10, 26, 1), L(10, 18, 3, 26, 1)))]


def s_buckler():
    return [('shield', IRON, O(2, 17, 13, 28)), ('shield.in', RUST, O(4, 19, 11, 26)), ('shield.boss', IRON, O(6, 21, 9, 24))]


def rat(fur, tailpath, hd, bd, weapon, shield=None, extra_back=()):
    parts = list(extra_back) + tail(tailpath) + body(fur, **bd) + arms(fur) + head(fur, **hd)
    if shield:
        parts += shield() + [paw(8, 28)]
    else:
        parts += [paw(10, 26)]
    parts += weapon() + [paw(40, 26)]
    return parts


DESIGNS = [('1', 'Brown, iron cap, round shield',
            lambda: rat(FUR_BROWN, [(25, 36), (30, 39), (22, 42), (29, 46), (24, 49)], dict(helm=IRON), dict(rags=RAGS), sword, s_round)),
           ('2', 'Grey, bare ears, rag cloak, spear',
            lambda: rat(FUR_GREY, [(25, 36), (20, 39), (28, 42), (21, 46), (26, 49)], {}, dict(rags=RAGS_RED), spear)),
           ('3', 'Black fur, spiked pauldron, kite',
            lambda: rat(FUR_BLACK, [(25, 36), (31, 40), (25, 43), (32, 47)], dict(helm=BLACK_IRON), dict(pauld=IRON, rags=RAGS), cleaver, s_kite)),
           ('4', 'Mangy tan, sack hood, buckler',
            lambda: rat(FUR_TAN, [(25, 36), (19, 39), (27, 43), (18, 47)], dict(hood=RAGS), dict(rags=RAGS_RED), sword, s_buckler)),
           ('5', 'Scrap plate, visor helm, sheet shield',
            lambda: rat(FUR_BROWN, [(25, 36), (29, 40), (21, 43), (26, 46), (22, 49)], dict(helm=BLACK_IRON), dict(plate=IRON), cleaver, s_sheet))]


def regiment(im):
    r = Image.new('RGBA', (250, 150))
    for i in range(5):
        for j in range(3):
            r.paste(im, (i * 50, j * 50))
    return r.resize((500, 300), Image.NEAREST)


def main():
    img = os.path.join(PUB, 'tow', 'images')
    ld = lambda n: Image.open(os.path.join(img, n + '.png')).convert('RGBA')
    top = [('Empire halberdier', ld('tow-emp-halberdier')), ('Dwarf warrior (approved)', ld('tow-dw-warrior')), ('Orc boy (approved)', ld('tow-og-orc-boy'))]
    items = [(f'{n}. {c}', on_base((25, 25), f(), 7)) for n, c, f in DESIGNS] + [('NOW: current rat warrior', ld('tow-sk-rat-warrior'))]
    cw, ch = 840, 345
    sheet = Image.new('RGB', (cw * 2 + 20, 50 + 5 * ch), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((10, 10), 'RAT WARRIOR, top-down, facing up (compared with the human, dwarf and orc)', font=FONT, fill=(255, 255, 255))
    for i, (label, im) in enumerate(top):
        x, y = 10 + i * 280, 36
        d.text((x, y), label, font=FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((250, 250), Image.NEAREST).convert('RGB'), (x, y + 24))
    for i, (label, im) in enumerate(items):
        x, y = 10 + (i % 2) * cw, 36 + 300 + (i // 2) * ch
        d.text((x, y), label, font=FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((300, 300), Image.NEAREST).convert('RGB'), (x, y + 24))
        sheet.paste(regiment(im).convert('RGB'), (x + 315, y + 24))
    sheet = sheet.crop((0, 0, sheet.width, 36 + 300 + 3 * ch))
    out = os.path.join(PUB, 'lab', 'previews', 'tow-ratmen-designs.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-ratmen-designs.png'))


if __name__ == '__main__':
    main()
