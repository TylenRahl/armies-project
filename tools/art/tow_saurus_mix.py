"""A cross of the iguana (design 6 of tow-saurus-13) and the upright triceratops T1 (tow-saurus-dino): lime
body, an orange spine ridge down the back, a frill behind the head and horns forward. Five variants.
Writes previews/tow-saurus-mix.png and a copy beside this file."""
import os, shutil
from PIL import Image, ImageDraw
import tow_saurus_13 as S13
import tow_saurus_dino as DN
import tow_saurus_dino2 as D2
from tow_saurus_dino2 import *
from tow_saurus_13 import ptail, fist, eye, spear, shield, rr
import tow_sprites as T

IG = [(0xa4, 0xc8, 0x48), (0x72, 0x98, 0x2c), (0x44, 0x60, 0x18)]
IGO = [(0xf0, 0xa0, 0x38), (0xc8, 0x70, 0x1c), (0x84, 0x44, 0x0c)]


def spine(prom, y0=22, y1=46):
    if prom:
        return [('spines', IGO, U(*[P((25, y), (25 + (7 if i % 2 else -7), y + 1), (25, y + 4)) for i, y in enumerate(range(y0, y1, 4))])),
                ('spines.mark', FLAT(IGO[2]), R(25, y0, 25, y1))]
    return [('spines', IGO, U(*[P((25, y), (25 + (3 if i % 2 else -3), y + 1), (25, y + 3)) for i, y in enumerate(range(y0, y1, 4))])),
            ('spines.mark', FLAT(IGO[2]), R(25, y0, 25, y1))]


def mix(fr, fcol, edge, hk, prom, kind, dew=False, studs=False, ribs=False):
    sc = IG
    tail = ptail([(25, 38, 7), (25, 43, 5), (25, 48, 3)], sc)
    x0, y0, x1, y1 = fr
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    frill = [('frill', fcol, O(x0, y0, x1, y1)), ('frill.rim', edge, T.M(O(x0, y0, x1, y1), O(x0 + 2, y0 + 2, x1 - 2, y1 - 2)))]
    if ribs:
        frill += [('frill.mark', FLAT(fcol[2]), U(L(cx, cy + 4, x0 + 4, y0 + 3, 1), L(cx, cy + 4, x1 - 4, y0 + 3, 1), L(cx, cy + 4, cx, y0 + 2, 1)))]
    if studs:
        frill += [('frill.studs', edge, U(*[O(int(cx + (x1 - x0) / 2.2 * dx) - 1, int(cy + (y1 - y0) / 2.2 * dy) - 1, int(cx + (x1 - x0) / 2.2 * dx) + 1, int(cy + (y1 - y0) / 2.2 * dy) + 1)
                                            for dx, dy in ((1, .3), (.7, -.7), (0, -1), (-.7, -.7), (-1, .3))]))]
    body = [('body', sc, O(8, 24, 42, 46)), ('belly', FLAT(sc[0]), R(23, 36, 26, 43)),
            ('padL', sc, O(3, 24, 17, 40)), ('padR', sc, O(33, 24, 47, 40)),
            ('padL.mark', FLAT(sc[2]), U(R(7, 30, 9, 30), R(10, 34, 12, 34))), ('padR.mark', FLAT(sc[2]), U(R(38, 30, 40, 30), R(35, 34, 37, 34)))]
    head = [('head', sc, O(19, 5, 31, 22)), ('snout', sc, rr(21, 2, 29, 10, 2)), ('beak', IGO, R(22, 3, 28, 4))] + D2.horns(hk) + eye(19, 12) + eye(30, 12)
    if dew:
        head = [('dew', IGO, P((21, 19), (29, 19), (27, 29), (23, 29)))] + head
    wp, wf = D2.weapon_of(kind)
    p = tail + frill + body + [('armL', sc, L(11, 33, 8, 27, 7)), ('armR', sc, L(40, 32, 42, 25, 7))] + spine(prom, 20) + head
    p += shield('oval', 7, 27, JADE, 13, 17) + fist(8, 34, sc, 3) + wp + fist(wf[0], wf[1], sc, 3)
    return p


OR_G = IGO
VARS = [('M1', 'Medium orange frill, green rim, long horns, club', lambda: mix((8, 6, 42, 30), IGO, IG, 'long', True, 'club', dew=False, ribs=True)),
        ('M2', 'Small green frill, orange rim, short horns, spear', lambda: mix((14, 8, 36, 28), IG, IGO, 'stub', False, 'spear')),
        ('M3', 'Large orange frill, swept horns, club', lambda: mix((3, 3, 47, 32), IGO, IG, 'swept', True, 'club', ribs=True)),
        ('M4', 'Green frill, orange studs, dewlap, spear', lambda: mix((9, 6, 41, 30), IG, IGO, 'stub', True, 'spear', dew=True, studs=True)),
        ('M5', 'Large green frill, orange ribs, long horns, club', lambda: mix((4, 4, 46, 31), IG, IGO, 'long', False, 'club', ribs=True, studs=True))]


def main():
    ref = [('Iguana (design 6)', S13.d6), ('T1 triceratops', DN.DESIGNS[9][2])]
    items = [(f'{n}. {c}', on_base((25, 25), f(), 7 + i)) for i, (n, c, f) in enumerate(VARS)]
    cw, ch = 840, 345
    rows = (len(items) + 1) // 2
    sheet = Image.new('RGB', (1700, 270 + rows * ch), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((10, 10), 'Iguana x Triceratops: five variants', font=S13.FONT, fill=(255, 255, 255))
    for i, (label, f) in enumerate(ref):
        x, y = 10 + i * 270, 36
        d.text((x, y), label, font=S13.FONT, fill=(255, 230, 120))
        sheet.paste(on_base((25, 25), f(), 7).resize((200, 200), Image.NEAREST).convert('RGB'), (x, y + 22))
    for i, (label, im) in enumerate(items):
        x, y = 10 + (i % 2) * cw, 270 + (i // 2) * ch
        d.text((x, y), label, font=S13.FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((300, 300), Image.NEAREST).convert('RGB'), (x, y + 22))
        sheet.paste(S13.regiment(im).convert('RGB'), (x + 315, y + 22))
    out = os.path.join(PUB, 'tow-saurus-mix.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-saurus-mix.png'))
    print(sheet.size)


if __name__ == '__main__':
    main()
