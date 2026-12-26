"""4b and 1c fixed: pads on top of the arms, chunky arms, wider beard tip on 1c.
Writes previews/tow-dwarf-square-designs-2.png and a copy beside this file."""
import os, shutil
from PIL import Image, ImageDraw
import tow_dwarf_square_designs as S
from tow_dwarf_square_designs import *


def arms():
    return [('armL', MAIL, L(12, 33, 36, 26, 7)),
            ('armR', MAIL, L(41, 35, 37, 32, 7))]


def fixed(kind, hc, pc):
    w = axe()
    body = [('body', DW_BLUE, O(9, 14, 41, 38)), ('body.stripe', CLOTH_GREY, R(23, 14, 26, 38))]
    pads = [('padL', PAD, S.rr(5, 16, 17, 28, pc)), ('padR', PAD, S.rr(33, 16, 45, 28, pc)),
            ('padL.rivet', FLAT(PAD[2]), U(R(9, 20, 9, 20), R(12, 19, 12, 19))),
            ('padR.rivet', FLAT(PAD[2]), U(R(40, 20, 40, 20), R(37, 19, 37, 19)))]
    if kind == 1:
        before = [('tip', BEARD, P((HX - 5, HY - 6), (HX + 4, HY - 6), (HX + 4, HY - 8), (HX + 2, HY - 11), (HX - 3, HY - 11), (HX - 5, HY - 8))),
                  ('tip.mark', FLAT(BEARD[2]), R(HX - 1, HY - 10, HX - 1, HY - 7))]
    else:
        before = S.build(4, hc, pc)  # reuse braids
        before = [p for p in before if p[0].startswith('br')]
    return (body + arms() + pads + before + S.shelm(hc) + [p for p in w if not p[0].startswith('arm')])


def main():
    items = [('4b NOW', on_base((25, 25), S.build(4, 3, 3), 7), None),
             ('4b FIXED: pads over arms, chunky arms', on_base((25, 25), fixed(4, 3, 3), 7), 1),
             ('1c NOW', on_base((25, 25), S.build(1, 1, 2), 7), None),
             ('1c FIXED: also wider beard tip', on_base((25, 25), fixed(1, 1, 2), 7), 1)]
    sheet = Image.new('RGB', (10 + 2 * 320 + 520 + 10, 60 + 2 * 345), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((10, 10), 'Squared dwarf 4b and 1c: pads over arms, thicker arms, wider beard (1c)', font=BIG, fill=(255, 255, 255))
    for i in range(0, 4, 2):
        y = 50 + (i // 2) * 345
        b, a = items[i], items[i + 1]
        d.text((10, y), b[0], font=FONT, fill=(255, 230, 120))
        d.text((330, y), a[0], font=FONT, fill=(255, 230, 120))
        sheet.paste(b[1].resize((300, 300), Image.NEAREST).convert('RGB'), (10, y + 24))
        sheet.paste(a[1].resize((300, 300), Image.NEAREST).convert('RGB'), (330, y + 24))
        sheet.paste(regiment(a[1]).convert('RGB'), (650, y + 24))
    out = os.path.join(PUB, 'tow-dwarf-square-designs-2.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-dwarf-square-designs-2.png'))


if __name__ == '__main__':
    main()
