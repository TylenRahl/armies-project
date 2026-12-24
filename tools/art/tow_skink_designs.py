"""5 SKINK designs (tow-lz-skink, 25 mm, 50x50): small, slim, quick lizard-men of the Saurus family, brighter colours,
a light crest or frill, a thin tail, javelins or a blowpipe pointing forward, a small shield. Writes
previews/tow-skink-designs.png and a copy beside this file."""
import os, shutil
from PIL import Image, ImageDraw
import tow_saurus_13 as S13
import tow_saurus_iguana_t1 as IT
from tow_saurus_13 import on_base, PUB, HERE, FONT, ptail, hand, eye, shield, rr, fist
from tow_sprites import R, O, L, P, U, M, FLAT, GOLD, WOOD, IVORY, LEATHER, STEEL, YELLOW, OUTLINE
from tow_saurus_13 import JADE, OBS, RED

LIMEB = [(0xb8, 0xf0, 0x50), (0x80, 0xc0, 0x30), (0x4e, 0x82, 0x1c)]
TURQ = [(0x50, 0xe0, 0xd0), (0x28, 0xa8, 0xa0), (0x14, 0x68, 0x66)]
ORG = [(0xff, 0xb0, 0x48), (0xe0, 0x78, 0x20), (0x98, 0x48, 0x10)]
YEL = [(0xf8, 0xe8, 0x58), (0xd8, 0xb8, 0x28), (0x98, 0x80, 0x14)]
BLUEG = [(0x48, 0xb8, 0xe0), (0x28, 0x80, 0xb0), (0x14, 0x50, 0x78)]
PINKC = [(0xf8, 0x70, 0xa0), (0xc8, 0x40, 0x78), (0x84, 0x20, 0x4c)]


def base(sc, tailpts, slim=True):
    p = ptail(tailpts, sc)
    p += [('legs', sc, U(O(16, 36, 23, 44), O(27, 36, 34, 44))),
          ('body', sc, O(18, 22, 32, 40)), ('belly', FLAT(sc[0]), R(23, 28, 26, 38)),
          ('shL', sc, O(14, 23, 21, 31)), ('shR', sc, O(29, 23, 36, 31))]
    return p


def head(sc, snout=8):
    return [('neck', sc, R(23, 16, 27, 24)), ('head', sc, O(19, 8, 31, 21)), ('snout2', sc, rr(22, 3, 28, 11, 2)), ('teeth.mark', FLAT(IVORY[0]), U(R(23, 3, 23, 3), R(27, 3, 27, 3)))] + eye(20, 13) + eye(29, 13)


def javelin(x=37, y0=0):
    return [('jshaft', WOOD, R(x, y0 + 5, x, y0 + 34)), ('jhead', OBS, P((x - 2, y0 + 6), (x, y0), (x + 2, y0 + 6))),
            ('jshine', FLAT((0x8a, 0x8a, 0xa0)), R(x, y0 + 2, x, y0 + 4)), ('jtassel', RED, R(x - 1, y0 + 7, x + 1, y0 + 9))]


def blowpipe():
    return [('pipe', WOOD, R(35, 1, 36, 30)), ('pipe.band', GOLD, U(R(35, 8, 36, 9), R(35, 20, 36, 21))), ('pipe.tip', STEEL, R(34, 0, 37, 1))]


def arms(sc, rx=37, ry=24, lx=12, ly=26):
    return [('armL', sc, L(16, 29, lx, ly, 4)), ('armR', sc, L(34, 29, rx, ry, 4))]


def paws(sc, pts):
    out = []
    for i, (x, y) in enumerate(pts):
        out += [hand(f'paw{i}', x, y, sc, 2), (f'claw{i}.mark', FLAT(IVORY[0]), U(R(x - 1, y - 3, x - 1, y - 3), R(x + 1, y - 3, x + 1, y - 3)))]
    return out


def k1():  # lime, orange fin crest, javelin + round buckler
    sc = LIMEB
    p = base(sc, [(25, 38, 3), (23, 43, 2), (27, 47, 1), (24, 49, 1)])
    p += [('fin', ORG, P((24, 12), (26, 12), (26, 28), (24, 28))), ('fin.mark', FLAT(ORG[2]), R(25, 14, 25, 27))]
    p += arms(sc) + head(sc) + shield('round', 9, 30, JADE, 10, 12) + paws(sc, [(11, 34)]) + javelin(38, 4) + paws(sc, [(38, 28)])
    return p


def k2():  # turquoise, small yellow fan frill, blowpipe pointing forward, no shield
    sc = TURQ
    p = base(sc, [(25, 38, 3), (28, 43, 2), (23, 47, 1), (27, 49, 1)])
    p += [('frill', YEL, P((25, 22), (14, 20), (13, 12), (19, 14), (25, 9), (31, 14), (37, 12), (36, 20))),
          ('frill.mark', FLAT(YEL[2]), U(L(25, 21, 17, 14, 1), L(25, 21, 33, 14, 1), L(25, 21, 25, 11, 1)))]
    p += [('armL', sc, L(16, 29, 32, 19, 4)), ('armR', sc, L(34, 29, 36, 27, 4))] + head(sc) + blowpipe() + paws(sc, [(35, 28), (34, 18)])
    return p


def k3():  # orange, a fan of feathers behind the head, javelin + oval shield
    sc = ORG
    p = base(sc, [(25, 38, 3), (22, 43, 2), (26, 47, 1), (23, 49, 1)])
    cols = [JADE, RED, BLUEG, GOLD, BLUEG, RED, JADE]
    for i, (ex, ey) in enumerate(((8, 22), (6, 14), (12, 6), (25, 3), (38, 6), (44, 14), (42, 22))):
        p += [(f'fea{i}', cols[i], L(25, 20, ex, ey, 3)), (f'fea{i}.mark', FLAT(cols[i][2]), L(25, 20, ex, ey, 1))]
    p = p[:2] + p[2:]  # (feathers behind the body)
    p += [('armL', sc, L(16, 29, 12, 26, 4)), ('armR', sc, L(34, 29, 37, 24, 4))] + head(sc) + shield('oval', 8, 31, YEL, 9, 15) + paws(sc, [(10, 36)]) + javelin(38, 4) + paws(sc, [(38, 28)])
    return p


def k4():  # yellow, a tall dorsal sail, a javelin held aloft and spare javelins on the back
    sc = YEL
    p = base(sc, [(25, 38, 3), (27, 43, 2), (24, 48, 1)])
    p += [('sail', PINKC, P((25, 20), (31, 24), (31, 34), (25, 40), (19, 34), (19, 24))), ('sail.mark', FLAT(PINKC[2]), U(L(25, 22, 25, 38, 1), L(25, 28, 20, 25, 1), L(25, 28, 30, 25, 1), L(25, 34, 21, 31, 1), L(25, 34, 29, 31, 1)))]
    p += [('spares', WOOD, U(R(14, 20, 14, 38), R(16, 18, 16, 38), R(12, 22, 12, 38))), ('spares.hd', OBS, U(P((11, 22), (12, 18), (13, 22)), P((13, 20), (14, 16), (15, 20)), P((15, 18), (16, 14), (17, 18))))]
    p += [('armL', sc, L(16, 29, 12, 27, 4)), ('armR', sc, L(34, 29, 38, 22, 4))] + head(sc) + paws(sc, [(11, 30)]) + javelin(39, 0) + paws(sc, [(39, 24)])
    return p


def k5():  # blue-green, gold headband and cheek plates, javelin and a small square shield
    sc = BLUEG
    p = base(sc, [(25, 38, 3), (21, 43, 2), (26, 47, 1), (22, 49, 1)])
    p += [('armL', sc, L(16, 29, 12, 26, 4)), ('armR', sc, L(34, 29, 37, 24, 4))]
    p += head(sc) + [('band', GOLD, R(21, 14, 29, 15)), ('band.gem', JADE, R(24, 14, 26, 15)),
                     ('cheekL', GOLD, R(19, 10, 20, 14)), ('cheekR', GOLD, R(30, 10, 31, 14)),
                     ('crestspk', RED, U(P((24, 16), (25, 11), (26, 16))))]
    p += shield('square', 8, 32, JADE, 9, 12) + paws(sc, [(10, 36)]) + javelin(38, 4) + paws(sc, [(38, 28)])
    return p


DESIGNS = [('1', 'Lime, orange fin, javelin, buckler', k1), ('2', 'Turquoise, yellow frill, blowpipe', k2),
           ('3', 'Orange, feather fan, javelin, oval shield', k3), ('4', 'Yellow, pink sail, spare javelins', k4),
           ('5', 'Blue-green, gold headband, square shield', k5)]


def main():
    img = os.path.join(PUB, 'tow', 'images')
    now = Image.open(os.path.join(img, 'tow-lz-skink.png')).convert('RGBA')
    top = [('Saurus A (iguana)', IT.A()), ('Saurus B (T1, iguana colours)', IT.B())]
    items = [(f'{n}. {c}', on_base((25, 25), f(), 7 + int(n))) for n, c, f in DESIGNS] + [('NOW: current skink (tow-lz-skink, 50x50)', now)]
    cw, ch = 840, 345
    sheet = Image.new('RGB', (1700, 270 + 3 * ch), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((10, 10), 'SKINKS: small, slim, quick (compared with the two Saurus)', font=FONT, fill=(255, 255, 255))
    for i, (label, im) in enumerate(top):
        x, y = 10 + i * 270, 36
        d.text((x, y), label, font=FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((200, 200), Image.NEAREST).convert('RGB'), (x, y + 22))
    for i, (label, im) in enumerate(items):
        x, y = 10 + (i % 2) * cw, 270 + (i // 2) * ch
        d.text((x, y), label, font=FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((300, 300), Image.NEAREST).convert('RGB'), (x, y + 22))
        sheet.paste(S13.regiment(im).convert('RGB'), (x + 315, y + 22))
    out = os.path.join(PUB, 'tow-skink-designs.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-skink-designs.png'))


if __name__ == '__main__':
    main()
