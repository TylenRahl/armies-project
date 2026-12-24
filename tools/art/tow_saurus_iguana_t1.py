"""Iguana design 6 (as drawn) and T1 (same shapes, recoloured in the iguana's lime green and orange), separate, plus a
mixed regiment. Writes previews/tow-saurus-iguana-t1.png and a copy beside this file."""
import os, shutil
from PIL import Image, ImageDraw
import tow_saurus_13 as S13
import tow_saurus_dino as DN
from tow_saurus_13 import on_base, PUB, HERE, FONT
from tow_saurus_mix import IG, IGO, JADE

A = lambda: on_base((25, 25), S13.d6(), 13)
B = lambda: on_base((25, 25), DN.trike(IG, IGO, 'club', 'round', JADE), 7)


def regiment(imgs):
    r = Image.new('RGBA', (250, 150))
    for j in range(3):
        for i in range(5):
            r.paste(imgs[(j * 5 + i) % len(imgs)], (i * 50, j * 50))
    return r.resize((500, 300), Image.NEAREST)


def main():
    a, b = A(), B()
    sheet = Image.new('RGB', (1700, 1000), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((10, 10), 'Iguana (design 6) and T1 in iguana colours: separate designs, and mixed', font=FONT, fill=(255, 255, 255))
    for k, (label, im) in enumerate((('A. Iguana, design 6 as drawn', a), ('B. T1 triceratops warrior in iguana colours', b))):
        x, y = 10 + k * 840, 40
        d.text((x, y), label, font=FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((300, 300), Image.NEAREST).convert('RGB'), (x, y + 22))
        sheet.paste(regiment([im]).convert('RGB'), (x + 315, y + 22))
    d.text((10, 400), 'A and B mixed model by model (as the board would mix them)', font=FONT, fill=(255, 230, 120))
    sheet.paste(regiment([a, b]).convert('RGB'), (10, 424))
    sheet = sheet.crop((0, 0, 1700, 740))
    out = os.path.join(PUB, 'tow-saurus-iguana-t1.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-saurus-iguana-t1.png'))


if __name__ == '__main__':
    main()
