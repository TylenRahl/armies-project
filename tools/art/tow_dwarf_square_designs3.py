"""4b and 1c with the two-handed axe held horizontally across the front. Writes
previews/tow-dwarf-square-designs-3.png and a copy beside this file."""
import os, shutil
from PIL import Image, ImageDraw
import tow_dwarf_square_designs as S
import tow_dwarf_square_designs2 as S2
from tow_dwarf_square_designs2 import *

DY = 6


def mv(parts):
    return T.moved(parts, 0, DY)


def horiz(kind, hc, pc):
    body = mv([('body', DW_BLUE, O(9, 14, 41, 38)), ('body.stripe', CLOTH_GREY, R(23, 14, 26, 38))])
    pads = mv([('padL', PAD, S.rr(5, 16, 17, 28, pc)), ('padR', PAD, S.rr(33, 16, 45, 28, pc)),
               ('padL.rivet', FLAT(PAD[2]), U(R(9, 20, 9, 20), R(12, 19, 12, 19))),
               ('padR.rivet', FLAT(PAD[2]), U(R(40, 20, 40, 20), R(37, 19, 37, 19)))])
    if kind == 1:
        before = [('tip', BEARD, P((HX - 5, HY - 6), (HX + 4, HY - 6), (HX + 4, HY - 8), (HX + 2, HY - 11), (HX - 3, HY - 11), (HX - 5, HY - 8))),
                  ('tip.mark', FLAT(BEARD[2]), R(HX - 1, HY - 10, HX - 1, HY - 7))]
    else:
        before = [p for p in S.build(4, hc, pc) if p[0].startswith('br')]
    head = mv(before + S.shelm(hc))
    arms = [('armL', MAIL, L(13, 30, 15, 14, 6)), ('armR', MAIL, L(38, 30, 34, 14, 6))]
    weapon = [('haft', WOOD, R(4, 12, 46, 13)),
              ('knob', WOOD, R(2, 11, 4, 14)),
              ('blade', STEEL, P((37, 12), (39, 3), (46, 2), (48, 8), (46, 12), (47, 18), (44, 22), (38, 14))),
              ('blade.mark', FLAT(STEEL[2]), R(42, 5, 42, 10)),
              hand('handL', 15, 13), hand('handR', 32, 13)]
    return body + arms + pads + head + weapon


def main():
    items = []
    for k, hc, pc, name in ((4, 3, 3, '4b'), (1, 1, 2, '1c')):
        items.append((f'{name} previous', on_base((25, 25), S2.fixed(k, hc, pc), 7)))
        items.append((f'{name} NEW: axe held across the front', on_base((25, 25), horiz(k, hc, pc), 7)))
    sheet = Image.new('RGB', (1180, 60 + 2 * 345), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((10, 10), 'Two-handed axe held horizontally across the front', font=BIG, fill=(255, 255, 255))
    for i in (0, 2):
        y = 50 + (i // 2) * 345
        b, a = items[i], items[i + 1]
        d.text((10, y), b[0], font=FONT, fill=(255, 230, 120))
        d.text((330, y), a[0], font=FONT, fill=(255, 230, 120))
        sheet.paste(b[1].resize((300, 300), Image.NEAREST).convert('RGB'), (10, y + 24))
        sheet.paste(a[1].resize((300, 300), Image.NEAREST).convert('RGB'), (330, y + 24))
        sheet.paste(regiment(a[1]).convert('RGB'), (650, y + 24))
    out = os.path.join(PUB, 'tow-dwarf-square-designs-3.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-dwarf-square-designs-3.png'))


if __name__ == '__main__':
    main()
