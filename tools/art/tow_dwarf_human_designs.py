"""5 top-down Dwarf warriors built on the Empire trooper figure (broad, short, helmet from above,
weapon held the human way). Writes previews/tow-dwarf-human-designs.png and a copy beside this file."""
import os, shutil
from PIL import Image, ImageDraw, ImageFont
import tow_sprites as T
from tow_sprites import (R, O, L, P, U, FLAT, STEEL, GOLD, WOOD, DARK_WOOD, GUNMETAL, SKIN, IRON,
                         CLOTH_GREY, DW_BLUE, on_base, hand, arm, draw)

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, '..', 'public')
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
BIG = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
RED = [(0xd0, 0x4a, 0x3a), (0xa0, 0x2c, 0x22), (0x64, 0x16, 0x12)]
BEARD = [(0xd8, 0x84, 0x3c), (0xb0, 0x5c, 0x24), (0x72, 0x38, 0x14)]
MAIL = [(0xb4, 0xb8, 0xc0), (0x80, 0x86, 0x92), (0x50, 0x56, 0x62)]
PAD = [(0x9a, 0x88, 0x70), (0x6e, 0x5e, 0x4a), (0x44, 0x3a, 0x2e)]
HX, HY = 25, 24   # head centre


def body():
    """Broad, round: a wide torso, big pauldrons, a tabard stripe down the middle."""
    return [('body', DW_BLUE, O(9, 14, 41, 38)),
            ('body.stripe', CLOTH_GREY, R(23, 14, 26, 38)),
            ('padL', PAD, O(6, 16, 17, 32)), ('padR', PAD, O(33, 16, 44, 32)),
            ('padL.rivet', FLAT(MAIL[2]), U(R(10, 20, 10, 20), R(13, 19, 13, 19))),
            ('padR.rivet', FLAT(MAIL[2]), U(R(39, 20, 39, 20), R(36, 19, 36, 19)))]


def axe():
    return [arm('armL', 12, 28, 36, 20, DW_BLUE), arm('armR', 40, 28, 37, 32, DW_BLUE),
            ('shaft', WOOD, R(36, 7, 37, 43)),
            ('blade', STEEL, P((38, 4), (45, 3), (47, 10), (45, 17), (38, 15))),
            ('blade.mark', FLAT(STEEL[2]), R(39, 6, 39, 13)),
            ('cap', STEEL, P((35, 4), (38, 4), (38, 8), (35, 8))),
            hand('handL', 36, 20), hand('handR', 36, 32)]


def hammer():
    return [arm('armL', 12, 28, 36, 20, DW_BLUE), arm('armR', 40, 28, 37, 32, DW_BLUE),
            ('shaft', WOOD, R(36, 8, 37, 43)),
            ('head', STEEL, R(32, 3, 42, 10)),
            ('head.mark', FLAT(STEEL[2]), R(34, 5, 40, 5)),
            hand('handL', 36, 20), hand('handR', 36, 32)]


def helm_round(trim=GOLD, crest=None):
    p = [('helm', STEEL, O(HX - 7, HY - 7, HX + 6, HY + 6)),
         ('helm.band', trim, R(HX - 5, HY - 6, HX + 4, HY - 5)),
         ('helm.comb', FLAT(STEEL[2]), R(HX - 1, HY - 4, HX, HY + 7))]
    if crest:
        p += [('helm.crest', crest, R(HX - 2, HY - 7, HX + 1, HY + 8))]
    return p


def fig(weapon, helm, before=(), after=()):
    parts = body() + [p for p in weapon if p[0].startswith('arm')] + list(before) + helm
    parts += list(after) + [p for p in weapon if not p[0].startswith('arm')]
    return parts


def d1():  # beard tip poking out at the front of the helmet
    tip = [('tip', BEARD, P((HX - 3, HY - 6), (HX + 2, HY - 6), (HX + 1, HY - 11), (HX - 2, HY - 11)))]
    return fig(axe(), helm_round(), before=tip)


def d2():  # beard as a band either side of the head over the shoulders
    band = [('bandL', BEARD, O(HX - 11, HY - 4, HX - 3, HY + 8)), ('bandR', BEARD, O(HX + 2, HY - 4, HX + 10, HY + 8)),
            ('bandL.mark', FLAT(BEARD[2]), R(HX - 8, HY, HX - 8, HY + 5)),
            ('bandR.mark', FLAT(BEARD[2]), R(HX + 7, HY, HX + 7, HY + 5))]
    return fig(axe(), helm_round(), before=band)


def d3():  # no beard visible: deep helm with cheek flaps and a red crest
    flaps = [('flapL', STEEL, R(HX - 9, HY - 2, HX - 5, HY + 5)), ('flapR', STEEL, R(HX + 4, HY - 2, HX + 8, HY + 5))]
    return fig(hammer(), helm_round(crest=RED), before=flaps)


def d4():  # short braids hanging forward from under the helmet
    def braid(name, x):
        segs = [(name + '.a', BEARD, O(x - 2, HY - 9, x + 1, HY - 6)), (name + '.b', BEARD, O(x - 2, HY - 5, x + 1, HY - 1)),
                (name + '.c', BEARD, O(x - 2, HY, x + 1, HY + 3)), (name + '.ring', GOLD, R(x - 2, HY - 10, x + 1, HY - 9))]
        return segs
    return fig(axe(), helm_round(), before=braid('brL', HX - 6) + braid('brR', HX + 5))


def d5():  # horned-less spiked helm, beard forks out under the cheeks at the sides
    fork = [('forkL', BEARD, P((HX - 7, HY), (HX - 11, HY + 3), (HX - 10, HY + 9), (HX - 5, HY + 7))),
            ('forkR', BEARD, P((HX + 6, HY), (HX + 10, HY + 3), (HX + 9, HY + 9), (HX + 4, HY + 7)))]
    helm = [('helm', IRON, O(HX - 7, HY - 7, HX + 6, HY + 6)),
            ('helm.rim', GOLD, O(HX - 5, HY - 5, HX + 4, HY + 4)),
            ('helm.spike', STEEL, P((HX - 2, HY - 2), (HX + 1, HY - 2), (HX + 1, HY + 1), (HX - 2, HY + 1)))]
    return fig(hammer(), helm, before=fork)


DESIGNS = [('1', 'Beard tip peeks out front', d1), ('2', 'Beard flanks the head', d2),
           ('3', 'No beard, cheek flaps, crest', d3), ('4', 'Short braids hang forward', d4),
           ('5', 'Spiked helm, beard forks sideways', d5)]


def regiment(im):
    r = Image.new('RGBA', (250, 150))
    for i in range(5):
        for j in range(3):
            r.paste(im, (i * 50, j * 50))
    return r.resize((500, 300), Image.NEAREST)


def main():
    img = os.path.join(PUB, 'tow', 'images')
    human = Image.open(os.path.join(img, 'tow-emp-halberdier.png')).convert('RGBA')
    now = Image.open(os.path.join(img, 'tow-dw-warrior.png')).convert('RGBA')
    items = [('THE HUMAN THEY ARE BUILT ON: Empire halberdier', human)]
    items += [(f'{n}. {c}', on_base((25, 25), f(), 7)) for n, c, f in DESIGNS]
    items += [('NOW: current dwarf warrior', now)]
    cw, ch = 840, 345
    sheet = Image.new('RGB', (cw * 2 + 20, 60 + 4 * ch + 40), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((10, 10), 'DWARF WARRIOR, built on the Empire trooper (top-down, facing up)', font=BIG, fill=(255, 255, 255))
    slots = [(0, 0), (0, 1), (1, 1), (0, 2), (1, 2), (0, 3), (1, 3)]
    # human row alone, designs 1..5 in pairs, NOW last
    pos = [(0, 0), (0, 1), (1, 1), (0, 2), (1, 2), (0, 3), (1, 3)]
    for (label, im), (c, r) in zip(items, pos):
        x, y = 10 + c * cw, 50 + r * ch
        d.text((x, y), label, font=FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((300, 300), Image.NEAREST).convert('RGB'), (x, y + 24))
        sheet.paste(regiment(im).convert('RGB'), (x + 315, y + 24))
    out = os.path.join(PUB, 'lab', 'previews', 'tow-dwarf-human-designs.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-dwarf-human-designs.png'))
    print(out, sheet.size)


if __name__ == '__main__':
    main()
