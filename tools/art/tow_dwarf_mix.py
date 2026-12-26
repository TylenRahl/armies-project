"""Curved dwarf axe heads (A/B/C) and a mixed regiment of helmets 2,3,5,6,10,11.
Writes previews/tow-dwarf-mix.png and a copy beside this file."""
import os, random, shutil
from PIL import Image, ImageDraw
import tow_dwarf_square_designs as S
import tow_dwarf_square_designs3 as S3
import tow_dwarf_helmets as HM
from tow_dwarf_helmets import *

BLADE_DROP = ('knob', 'blade', 'blade.mark', 'handL', 'handR', 'haft')


def axe_head(v):
    sock = [('sock', STEEL, R(38, 10, 41, 15))]
    if v == 'A':   # bearded crescent, edge convex to the right, horns swept back toward the haft
        return sock + [('blade', STEEL, T.M(O(34, 1, 48, 24), O(27, 4, 40, 21))),
                       ('blade.mark', FLAT(STEEL[2]), R(46, 8, 46, 17))]
    if v == 'B':   # broad bearded blade hanging forward-and-back, long beard at the back
        return sock + [('blade', STEEL, P((40, 9), (41, 4), (44, 1), (47, 3), (48, 8), (48, 14), (46, 20), (43, 24), (39, 24), (42, 19), (41, 15))),
                       ('blade.mark', FLAT(STEEL[2]), R(45, 5, 45, 17)),
                       ('spike', STEEL, P((38, 10), (34, 7), (35, 13)))]
    # C: forward-facing crescent with a back spike along the haft line
    return sock + [('blade', STEEL, T.M(O(33, 1, 48, 22), O(31, 8, 50, 28))),
                   ('spike', STEEL, P((41, 10), (46, 11), (48, 12), (46, 13), (41, 14))),
                   ('blade.mark', FLAT(STEEL[2]), R(41, 3, 41, 6))]


def figure(kind, helm, v):
    parts = S3.horiz(kind, 3 if kind == 4 else 1, 3 if kind == 4 else 2)
    parts = [('armR', MAIL, L(38, 30, 34, 16, 6)) if p[0] == 'armR' else p for p in parts]
    keep = [p for p in parts if not p[0].startswith('helm') and p[0] not in BLADE_DROP]
    haft = [('haft', WOOD, R(4, 12, 40, 13)), ('knob', WOOD, R(2, 11, 4, 14)), hand('handL', 15, 13)]
    return keep + T.moved(helm, 0, DY) + [hand('handR', 33, 16)] + haft + axe_head(v)


SIX = [('2', h_ridge), ('3', h_brow), ('5', h_nose), ('6', h_crest), ('10', h_cheek), ('11', h_spike)]


def mixed(seed, v):
    rnd = random.Random(seed)
    cache = {}
    def sprite(h, k):
        if (h, k) not in cache:
            cache[(h, k)] = on_base((25, 25), figure(k, SIX[h][1](), v), 7)
        return cache[(h, k)]
    grid = {}
    r = Image.new('RGBA', (250, 150))
    for j in range(3):
        for i in range(5):
            bad = {grid.get((i - 1, j)), grid.get((i, j - 1)), grid.get((i - 1, j - 1)), grid.get((i + 1, j - 1))}
            h = rnd.choice([x for x in range(6) if x not in bad])
            grid[(i, j)] = h
            r.paste(sprite(h, rnd.choice((1, 4))), (i * 50, j * 50))
    return r.resize((500, 300), Image.NEAREST)


def main(pick='A'):
    W = 1560
    sheet = Image.new('RGB', (W, 1090), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((10, 10), 'Curved dwarf axe, and the mixed regiment (helmets 2, 3, 5, 6, 10, 11)', font=BIG, fill=(255, 255, 255))
    caps = {'A': 'A: bearded crescent', 'B': 'B: broad blade, long beard, back spike', 'C': 'C: forward crescent, back spike'}
    for i, v in enumerate('ABC'):
        x = 10 + i * 310
        d.text((x, 50), caps[v], font=FONT, fill=(255, 230, 120))
        im = on_base((25, 25), figure(1, h_crest(), v), 7)
        sheet.paste(im.resize((300, 300), Image.NEAREST).convert('RGB'), (x, 74))
    d.text((10, 390), f'The six helmets, axe {pick}', font=FONT, fill=(255, 230, 120))
    for i, (n, f) in enumerate(SIX):
        x = 10 + i * 255
        d.text((x, 414), 'helmet ' + n, font=FONT, fill=(255, 230, 120))
        sheet.paste(on_base((25, 25), figure(1 if i % 2 == 0 else 4, f(), pick), 7).resize((250, 250), Image.NEAREST).convert('RGB'), (x, 436))
    for k, seed in enumerate((11, 29)):
        x = 10 + k * 520
        d.text((x, 700), f'Mixed regiment {k + 1} (axe {pick})', font=FONT, fill=(255, 230, 120))
        sheet.paste(mixed(seed, pick).convert('RGB'), (x, 724))
    out = os.path.join(PUB, 'tow-dwarf-mix.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-dwarf-mix.png'))


if __name__ == '__main__':
    import sys
    main(sys.argv[1] if len(sys.argv) > 1 else 'A')
