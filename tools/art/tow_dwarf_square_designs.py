"""Designs 1 and 4 of tow_dwarf_human_designs, squared: helmet and pauldrons as rounded-corner
blocks in three steps. Writes previews/tow-dwarf-square-designs.png and a copy beside this file."""
import os, shutil
from PIL import Image, ImageDraw
import tow_dwarf_human_designs as H
from tow_dwarf_human_designs import *


def rr(x0, y0, x1, y1, c):
    """Rectangle with each corner cut by c pixels (c=0 plain)."""
    if c <= 0:
        return R(x0, y0, x1, y1)
    return P((x0 + c, y0), (x1 - c + 1, y0), (x1 + 1, y0 + c), (x1 + 1, y1 - c + 1), (x1 - c + 1, y1 + 1),
             (x0 + c, y1 + 1), (x0, y1 - c + 1), (x0, y0 + c))


def sbody(pc):
    return [('body', DW_BLUE, O(9, 14, 41, 38)),
            ('body.stripe', CLOTH_GREY, R(23, 14, 26, 38)),
            ('padL', PAD, rr(5, 16, 17, 32, pc)), ('padR', PAD, rr(33, 16, 45, 32, pc)),
            ('padL.rivet', FLAT(PAD[2]), U(R(9, 20, 9, 20), R(12, 19, 12, 19))),
            ('padR.rivet', FLAT(PAD[2]), U(R(40, 20, 40, 20), R(37, 19, 37, 19)))]


def shelm(hc):
    return [('helm', STEEL, rr(HX - 7, HY - 7, HX + 6, HY + 6, hc)),
            ('helm.band', GOLD, R(HX - 5, HY - 6, HX + 4, HY - 5)),
            ('helm.comb', FLAT(STEEL[2]), R(HX - 1, HY - 4, HX, HY + 7))]


def build(kind, hc, pc):
    w = axe()
    if kind == 1:
        before = [('tip', BEARD, P((HX - 3, HY - 6), (HX + 2, HY - 6), (HX + 1, HY - 11), (HX - 2, HY - 11)))]
    else:
        def braid(name, x):
            return [(name + '.a', BEARD, O(x - 2, HY - 9, x + 1, HY - 6)), (name + '.b', BEARD, O(x - 2, HY - 5, x + 1, HY - 1)),
                    (name + '.c', BEARD, O(x - 2, HY, x + 1, HY + 3)), (name + '.ring', GOLD, R(x - 2, HY - 10, x + 1, HY - 9))]
        before = braid('brL', HX - 6) + braid('brR', HX + 5)
    parts = sbody(pc) + [p for p in w if p[0].startswith('arm')] + before + shelm(hc)
    return parts + [p for p in w if not p[0].startswith('arm')]


STEPS = [('a', 'slightly squared', 4, 5), ('b', 'square, soft corners', 3, 3), ('c', 'blocky, 1-2px corners', 1, 2)]


def main():
    img = os.path.join(PUB, 'tow', 'images')
    human = Image.open(os.path.join(img, 'tow-emp-halberdier.png')).convert('RGBA')
    items = [('Empire halberdier (for comparison)', human),
             ('1 as now: beard tip, round', on_base((25, 25), d1(), 7)),
             ('4 as now: braids, round', on_base((25, 25), d4(), 7))]
    for k, name in ((1, 'beard tip'), (4, 'braids')):
        for s, cap, hc, pc in STEPS:
            items.append((f'{k}{s}. {name}, {cap}', on_base((25, 25), build(k, hc, pc), 7)))
    cw, ch = 840, 345
    rows = 5
    sheet = Image.new('RGB', (cw * 2 + 20, 60 + rows * ch), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((10, 10), 'DWARF WARRIOR 1 and 4, squared: helmet and pauldrons as rounded blocks', font=BIG, fill=(255, 255, 255))
    pos = [(0, 0), (1, 0), (0, 1)]
    pos = [(0, 0), (1, 0)]
    # row 0: halberdier + design 1; row 1: design 4 + 1a; then 1b/1c, 4a/4b, 4c
    pos = [(0, 0), (1, 0), (0, 1), (1, 1), (0, 2), (1, 2), (0, 3), (1, 3), (0, 4)]
    for (label, im), (c, r) in zip(items, pos):
        x, y = 10 + c * cw, 50 + r * ch
        d.text((x, y), label, font=FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((300, 300), Image.NEAREST).convert('RGB'), (x, y + 24))
        sheet.paste(regiment(im).convert('RGB'), (x + 315, y + 24))
    out = os.path.join(PUB, 'tow-dwarf-square-designs.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-dwarf-square-designs.png'))


if __name__ == '__main__':
    main()
