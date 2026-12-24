"""5 top-down ORC BOY designs: hunched, very wide shoulders, the head pushed forward and low,
green skin, crude armour, a choppa (broad cleaver) held one-handed at the right, a crude round shield
on the left in some. Writes previews/tow-orc-designs.png and a copy beside this file."""
import os, shutil
from PIL import Image, ImageDraw, ImageFont
import tow_sprites as T
from tow_sprites import (R, O, L, P, U, M, C, FLAT, ORC, BOSS_ORC, IRON, BLACK_IRON, CHOPPA, STEEL, LEATHER, IVORY, WOOD,
                         DARK_WOOD, RAG, YELLOW, HAIR, EYE, on_base, hand, mirrored_x)

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, '..', 'public')
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
FUR = [(0xa8, 0x94, 0x78), (0x7a, 0x68, 0x50), (0x4e, 0x42, 0x32)]
GREY_FUR = [(0x9c, 0x9c, 0x98), (0x70, 0x70, 0x6c), (0x48, 0x48, 0x46)]


def rr(x0, y0, x1, y1, c):
    return P((x0 + c, y0), (x1 - c + 1, y0), (x1 + 1, y0 + c), (x1 + 1, y1 - c + 1), (x1 - c + 1, y1 + 1),
             (x0 + c, y1 + 1), (x0, y1 - c + 1), (x0, y0 + c))


def both(name, mat, shape):
    """The same part on the right and (mirrored) on the left."""
    return [(name + 'R', mat, shape), (name + 'L', mat, mirrored_x(shape, 50))]


def shoulders(style):
    if style == 'bare':
        p = both('sh', ORC, O(33, 22, 47, 38)) + both('sh.mark', FLAT(ORC[2]), U(R(38, 27, 43, 27), R(40, 26, 40, 31)))
    elif style == 'spike':
        p = both('sh', IRON, P((33, 24), (44, 22), (49, 28), (48, 37), (36, 39), (33, 33))) + \
            both('sh.spk', STEEL, U(P((38, 23), (40, 18), (43, 23)), P((44, 25), (48, 22), (47, 29)))) + \
            both('sh.riv', FLAT(IRON[2]), U(R(38, 30, 38, 30), R(43, 33, 43, 33)))
    elif style == 'fur':
        p = both('sh', FUR, P((33, 26), (37, 21), (40, 24), (43, 21), (46, 25), (49, 28), (46, 31), (49, 35), (44, 39), (40, 37), (36, 39), (33, 34))) + \
            both('sh.mark', FLAT(FUR[2]), U(R(38, 28, 40, 28), R(43, 31, 45, 31), R(39, 34, 41, 34)))
    elif style == 'plate':
        p = both('sh', IRON, P((33, 23), (47, 24), (49, 32), (45, 39), (34, 38))) + \
            both('sh2', BLACK_IRON, P((36, 27), (46, 27), (47, 33), (38, 35))) + \
            both('sh.riv', FLAT(IRON[0]), U(R(38, 29, 38, 29), R(43, 30, 43, 30), R(40, 34, 40, 34)))
    return p


def head(style):
    ears = both('ear', ORC, P((31, 16), (38, 12), (36, 19), (31, 21)))
    tusks = both('tusk', IVORY, P((29, 13), (31, 8), (27, 12)))
    base = [('skull', ORC, O(19, 12, 31, 26)), ('snout', ORC, O(21, 9, 29, 17)),
            ('snout.mark', FLAT(ORC[2]), U(R(23, 11, 23, 12), R(26, 11, 26, 12))), ('brow', FLAT(ORC[2]), R(21, 15, 29, 15))]
    if style == 'bare':
        return ears + tusks + base
    if style == 'mohawk':
        return ears + tusks + base + [('hair', HAIR, P((23, 25), (23, 17), (24, 14), (25, 17), (26, 14), (26, 25)))]
    cap = [('cap', IRON, O(19, 14, 31, 26)), ('cap.rim', FLAT(IRON[2]), R(20, 18, 30, 18)),
           ('cap.riv', FLAT(IRON[0]), U(R(21, 21, 21, 21), R(29, 21, 29, 21), R(25, 16, 25, 16)))]
    if style == 'cap':
        return ears + tusks + base + cap + [('nose', IRON, R(24, 10, 25, 16))]
    if style == 'horned':
        horns = both('horn', IVORY, P((31, 18), (36, 18), (41, 12), (38, 9), (39, 14), (31, 14)))
        return horns + ears + tusks + base + cap
    if style == 'bucket':
        return tusks + [('bucket', BLACK_IRON, rr(17, 11, 32, 27, 3)), ('bucket.slit', FLAT(T.OUTLINE), R(19, 14, 30, 15)),
                        ('bucket.band', IRON, R(17, 21, 32, 22)), ('bucket.riv', FLAT(IRON[0]), U(R(19, 24, 19, 24), R(30, 24, 30, 24)))]


def choppa(x=40, big=False):
    """A cleaver: a haft and a broad heavy slab blade, square-backed with a chopped notch -- not an axe."""
    return [('chop.haft', LEATHER, R(x, 14, x + 1, 32)), ('chop.pom', IRON, R(x - 1, 31, x + 2, 33)),
            ('chop', CHOPPA, P((x - 3, 4), (x + 2, 0), (x + 9, 1), (x + 9, 14), (x + 5, 18), (x - 3, 17), (x - 1, 11))),
            ('chop.mark', FLAT(CHOPPA[2]), U(R(x + 1, 3, x + 1, 14), R(x + 5, 6, x + 5, 12))),
            ('chop.notch', FLAT(T.OUTLINE), U(R(x + 9, 6, x + 9, 7)))]


def shield():
    return [('shield', WOOD, O(0, 8, 16, 27)), ('shield.band', IRON, O(2, 10, 14, 25)),
            ('shield.pl', DARK_WOOD, O(3, 11, 13, 24)),
            ('shield.mark', FLAT(WOOD[2]), U(R(8, 11, 8, 24), R(4, 17, 12, 17))),
            ('shield.boss', IRON, O(6, 15, 10, 20))]


def orc(sh='bare', hd='bare', vest='plate', weapon='hand', with_shield=False, skin_mark=None):
    dy = 7 if weapon == 'great' else 0
    body = [('torso', ORC, O(7, 22, 43, 47))]
    if vest == 'plate':
        body += [('vest', IRON, P((18, 33), (32, 33), (36, 45), (14, 45))), ('vest.riv', FLAT(IRON[0]), U(R(20, 36, 20, 36), R(30, 36, 30, 36), R(22, 41, 22, 41), R(28, 41, 28, 41)))]
    elif vest == 'rag':
        body += [('vest', RAG, P((18, 33), (32, 33), (36, 45), (31, 42), (25, 46), (19, 42), (14, 45))), ('vest.mark', FLAT(RAG[2]), R(25, 34, 25, 42))]
    elif vest == 'hide':
        body += [('vest', FUR, P((18, 33), (32, 33), (36, 45), (14, 45))), ('vest.mark', FLAT(FUR[2]), U(R(21, 36, 23, 36), R(27, 40, 29, 40)))]
    parts = T.moved(body, 0, dy)
    if weapon == 'great':
        arms = [('armL', ORC, L(12, 35, 13, 15, 7)), ('armR', ORC, L(38, 35, 34, 17, 7))]
    else:
        arms = [('armL', ORC, L(11, 32, 8, 25, 7)), ('armR', ORC, L(40, 31, 41, 21, 7))]
    parts += arms + T.moved(shoulders(sh), 0, dy) + T.moved(head(hd), 0, dy)
    if weapon == 'great':
        parts += [hand('handR', 34, 17, ORC, 3), ('haft', LEATHER, R(3, 12, 41, 13)), ('pom', IRON, R(1, 11, 3, 14)),
                  ('chop', CHOPPA, P((36, 7), (42, 1), (49, 3), (49, 20), (44, 23), (36, 18))),
                  ('chop.mark', FLAT(CHOPPA[2]), U(R(41, 5, 41, 18), R(46, 9, 46, 16))),
                  hand('handL', 13, 14, ORC, 3)]
    else:
        if with_shield:
            parts += shield() + [hand('fistL', 8, 28, ORC, 3)]
        else:
            parts += [hand('fistL', 8, 28, ORC, 3)]
        parts += choppa() + [hand('fistR', 41, 22, ORC, 3)]
    return parts


DESIGNS = [('1', 'Bare tusker, bare shoulders, shield', lambda: orc('bare', 'bare', 'rag', 'hand', True)),
           ('2', 'Iron cap, spiked right pauldron', lambda: orc('spike', 'cap', 'plate', 'hand', False)),
           ('3', 'Horned helm, scrap plate shoulders', lambda: orc('plate', 'horned', 'plate', 'hand', True)),
           ('4', 'Fur shoulders, mohawk, hide vest', lambda: orc('fur', 'mohawk', 'hide', 'hand', True)),
           ('5', 'Bucket helm, great choppa across', lambda: orc('spike', 'bucket', 'plate', 'great'))]


def regiment(im):
    r = Image.new('RGBA', (250, 150))
    for i in range(5):
        for j in range(3):
            r.paste(im, (i * 50, j * 50))
    return r.resize((500, 300), Image.NEAREST)


def main():
    img = os.path.join(PUB, 'tow', 'images')
    ld = lambda n: Image.open(os.path.join(img, n + '.png')).convert('RGBA')
    items = [('Empire halberdier', ld('tow-emp-halberdier')), ('Dwarf warrior (approved)', ld('tow-dw-warrior'))]
    items += [(f'{n}. {c}', on_base((25, 25), f(), 7)) for n, c, f in DESIGNS]
    items += [('NOW: current orc boy', ld('tow-og-orc-boy'))]
    cw, ch = 840, 345
    sheet = Image.new('RGB', (cw * 2 + 20, 50 + 4 * ch), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((10, 10), 'ORC BOY, top-down, facing up (compare the human and the dwarf)', font=FONT, fill=(255, 255, 255))
    for i, (label, im) in enumerate(items):
        x, y = 10 + (i % 2) * cw, 36 + (i // 2) * ch
        d.text((x, y), label, font=FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((300, 300), Image.NEAREST).convert('RGB'), (x, y + 24))
        sheet.paste(regiment(im).convert('RGB'), (x + 315, y + 24))
    out = os.path.join(PUB, 'lab', 'previews', 'tow-orc-designs.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-orc-designs.png'))


if __name__ == '__main__':
    main()
