"""12 helmet designs on the horizontal-axe square dwarf (body of tow_dwarf_square_designs3),
on the 1c body (wide beard tip) and the 4b body (braids). Writes previews/tow-dwarf-helmets.png."""
import os, shutil
from PIL import Image, ImageDraw
import tow_dwarf_square_designs as S
import tow_dwarf_square_designs3 as S3
from tow_dwarf_square_designs3 import *

IVORY = T.IVORY
MAILP = [(0x9a, 0xa0, 0xaa), (0x6a, 0x70, 0x7c), (0x42, 0x46, 0x52)]
rr = S.rr


def box(x0=18, x1=31, y0=17, y1=30, c=3, m=STEEL):
    return ('helm', m, rr(x0, y0, x1, y1, c))


def h_plain(): return [box()]
def h_ridge(): return [box(), ('helm.ridge', STEEL, R(24, 17, 25, 30)), ('helm.rl', FLAT(STEEL[2]), R(23, 19, 23, 28)), ('helm.rr', FLAT(STEEL[2]), R(26, 19, 26, 28))]
def h_brow(): return [box(), ('helm.brow', GOLD, R(18, 18, 31, 19)),
                      ('helm.riv', FLAT(STEEL[2]), U(R(20, 23, 20, 23), R(29, 23, 29, 23), R(20, 27, 20, 27), R(29, 27, 29, 27)))]
def h_horn():
    return [('hornL', IVORY, P((20, 20), (18, 19), (18, 14), (20, 16), (21, 18))),
            ('hornR', IVORY, P((29, 20), (31, 19), (31, 14), (29, 16), (28, 18))),
            box(20, 29, 17, 30, 2)]
def h_nose(): return [box(), ('helm.rim', FLAT(STEEL[2]), R(19, 17, 30, 19)), ('helm.nose', GUNMETAL, R(24, 17, 25, 22)),
                      ('helm.eye', FLAT(T.OUTLINE), U(R(21, 20, 22, 20), R(27, 20, 28, 20)))]
def h_crest(): return [box(), ('crest', RED, R(23, 16, 26, 31)), ('crest.mark', FLAT(RED[2]), R(25, 17, 25, 30))]
def h_aventail(): return [('mail', MAILP, rr(18, 23, 31, 32, 2)), ('mail.dots', FLAT(MAILP[2]), U(R(19, 31, 19, 31), R(22, 31, 22, 31), R(27, 31, 27, 31), R(30, 31, 30, 31), R(18, 27, 18, 27), R(31, 27, 31, 27))),
                         box(19, 30, 17, 28, 2)]
def h_tier(): return [box(), ('t2', STEEL, rr(20, 19, 29, 28, 2)), ('t3', STEEL, rr(22, 21, 27, 26, 1))]
def h_rune(): return [box(), ('plate', GOLD, rr(21, 20, 28, 27, 1)),
                      ('plate.rune', FLAT(GOLD[2]), U(R(24, 21, 25, 26), R(22, 23, 27, 23)))]
def h_cheek(): return [('cheekL', STEEL, P((19, 23), (19, 31), (17, 33), (17, 27))), ('cheekR', STEEL, P((30, 23), (30, 31), (32, 33), (32, 27))),
                       box(19, 30, 17, 30, 2)]
def h_spike(): return [box(), ('spike', GUNMETAL, rr(22, 21, 27, 26, 1)), ('spike.tip', STEEL, R(24, 23, 25, 24))]
def h_wing():
    return [('wingL', IVORY, P((20, 23), (17, 22), (17, 15), (20, 18))), ('wingR', IVORY, P((29, 23), (32, 22), (32, 15), (29, 18))),
            ('wingL.m', FLAT(IVORY[2]), R(18, 17, 18, 21)), ('wingR.m', FLAT(IVORY[2]), R(31, 17, 31, 21)),
            box(20, 29, 17, 30, 2), ('helm.gem', GOLD, R(24, 18, 25, 19))]

HELMS = [('1', 'Plain square pot helm', h_plain), ('2', 'Raised centre ridge', h_ridge), ('3', 'Gold brow band, rivets', h_brow),
         ('4', 'Short horns, narrow helm', h_horn), ('5', 'Nose guard, face rim', h_nose), ('6', 'Short red crest', h_crest),
         ('7', 'Flat top, mail aventail', h_aventail), ('8', 'Stepped tiers', h_tier), ('9', 'Gold rune plate', h_rune),
         ('10', 'Cheek plates flare', h_cheek), ('11', 'Spiked top', h_spike), ('12', 'Little wings', h_wing)]


def figure(kind, helm):
    parts = S3.horiz(kind, 3 if kind == 4 else 1, 3 if kind == 4 else 2)
    # swap the helm: drop old helm parts, add new ones moved down
    parts = [('armR', MAIL, L(38, 30, 34, 16, 6)) if p[0] == 'armR' else p for p in parts]
    keep = [p for p in parts if not p[0].startswith('helm') and not p[0].startswith('haft') and p[0] not in
            ('knob', 'blade', 'blade.mark', 'handL', 'handR')]
    weapon = [p for p in parts if p[0] in ('haft', 'knob', 'blade', 'blade.mark', 'handL')]
    # right hand grips from underneath: drawn before the haft so the haft passes over it
    return keep + T.moved(helm, 0, DY) + [hand('handR', 33, 16)] + weapon


def main():
    per, pages = 6, 2
    for pg in range(pages):
        sub = HELMS[pg * per:(pg + 1) * per]
        W, rh = 1180, 345
        sheet = Image.new('RGB', (W, 50 + len(sub) * rh), (0x22, 0x24, 0x2a))
        d = ImageDraw.Draw(sheet)
        d.text((10, 10), f'Dwarf helmets from above, page {pg + 1}', font=BIG, fill=(255, 255, 255))
        for i, (n, cap, f) in enumerate(sub):
            y = 50 + i * rh
            d.text((10, y), f'{n}. {cap}  (left: beard tip, right: braids)', font=FONT, fill=(255, 230, 120))
            a = on_base((25, 25), figure(1, f()), 7)
            b = on_base((25, 25), figure(4, f()), 7)
            sheet.paste(a.resize((300, 300), Image.NEAREST).convert('RGB'), (10, y + 24))
            sheet.paste(b.resize((300, 300), Image.NEAREST).convert('RGB'), (320, y + 24))
            sheet.paste(regiment(a).convert('RGB'), (640, y + 24))
        out = os.path.join(PUB, f'tow-dwarf-helmets-{pg + 1}.png')
        sheet.save(out)
        shutil.copy(out, os.path.join(HERE, f'tow-dwarf-helmets-{pg + 1}.png'))


if __name__ == '__main__':
    main()
