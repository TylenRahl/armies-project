"""Lizard warrior, second try: a LIZARD/DINOSAUR head (short deep blunt skull, heavy brow ridges, a rounded
snout, a short thick neck, a crest or frill behind the head, a thick tail). The first sheet's five
crocodile-like designs are kept as the CROCODILIAN, drawn at the Crocodilian's size. Writes
previews/tow-lizardmen-designs-2.png and a copy beside this file."""
import os, shutil
from PIL import Image, ImageDraw
import tow_lizardmen_designs as D1
import tow_redraw_og as OG
from tow_lizardmen_designs import *

KROX = 'tow-lz-krox'


def rexhead(sc, brow=True, horns=False, frill=None, spikes=None):
    p = []
    if frill:
        p += [('frill', frill, P((18, 24), (11, 22), (8, 15), (12, 12), (12, 7), (17, 9), (21, 6), (25, 8), (29, 6), (33, 9), (38, 7), (38, 12), (42, 15), (39, 22), (32, 24))),
              ('frill.mark', FLAT(frill[2]), U(L(14, 20, 20, 14, 1), L(36, 20, 30, 14, 1), L(25, 10, 25, 18, 1)))]
    if spikes:
        p += [('crestsp', spikes, U(*[P((22, y), (28, y), (25, y - 4)) for y in (20, 24, 28)]))]
    if horns:
        p += [('hornL', IVORY, P((20, 12), (16, 5), (22, 11))), ('hornR', IVORY, P((30, 12), (34, 5), (28, 11)))]
    p += [('neck', sc, rr(20, 22, 30, 32, 2)),
          ('skull', sc, P((17, 24), (15, 19), (17, 14), (20, 11), (22, 8), (22, 3), (24, 1), (26, 1), (28, 3), (28, 8), (30, 11), (33, 14), (35, 19), (33, 24))),
          ('snout.lt', FLAT(sc[0]), R(23, 5, 26, 8)),
          ('snout.mark', FLAT(sc[2]), U(R(23, 3, 23, 3), R(26, 3, 26, 3), R(24, 12, 25, 20))),
          ('teeth.mark', FLAT(IVORY[0]), U(R(22, 4, 22, 4), R(22, 6, 22, 6), R(22, 8, 22, 8), R(28, 4, 28, 4), R(28, 6, 28, 6), R(28, 8, 28, 8)))]
    if brow:
        p += [('browL', sc, P((15, 16), (18, 12), (22, 12), (21, 15), (17, 17))), ('browR', sc, P((35, 16), (32, 12), (28, 12), (29, 15), (33, 17))),
              ('eyes.mark', FLAT(YELLOW[0]), U(R(18, 16, 19, 16), R(31, 16, 32, 16)))]
    return p


def dino_body(sc, gold=False):
    p = [('body', sc, O(9, 24, 41, 44)), ('body.mark', FLAT(sc[2]), U(R(14, 32, 16, 32), R(34, 35, 36, 35), R(22, 40, 24, 40), R(28, 30, 30, 30))),
         ('belly', FLAT(sc[0]), R(23, 36, 26, 41)),
         ('shL', sc, O(5, 26, 17, 40)), ('shR', sc, O(33, 26, 45, 40)),
         ('shL.mark', FLAT(sc[2]), U(R(8, 30, 10, 30), R(11, 34, 13, 34))), ('shR.mark', FLAT(sc[2]), U(R(38, 30, 40, 30), R(36, 34, 38, 34)))]
    if gold:
        p += [('padL', GOLD, rr(3, 26, 15, 36, 3)), ('padR', GOLD, rr(35, 26, 47, 36, 3)),
              ('collar', GOLD, rr(17, 29, 33, 32, 1)), ('padL.mark', FLAT(GOLD[2]), R(7, 30, 11, 30)), ('padR.mark', FLAT(GOLD[2]), R(39, 30, 43, 30))]
    return p


def dtail(sc, b):
    return [('tail', sc, P((17, 38), (33, 38), (31 + b // 2, 44), (28 + b, 49), (22 + b, 49), (19 + b // 2, 44))),
            ('tail.mark', FLAT(sc[2]), U(L(22 + b // 3, 44, 28 + b // 3, 44, 1), L(23 + b // 2, 47, 27 + b // 2, 47, 1)))]


def dino(sc, weapon, shield, b=0, gold=False, **hd):
    parts = dtail(sc, b) + dino_body(sc, gold) + rexhead(sc, **hd)
    parts += [('armL', sc, L(11, 36, 8, 28, 7)), ('armR', sc, L(40, 35, 41, 26, 7))]
    parts += [p for p in rexhead(sc, **hd) if p[0].startswith(('neck', 'skull', 'brow', 'eyes', 'teeth', 'snout'))]
    parts += shield() + fist(8, 31, sc) + weapon() + fist(41, 26, sc)
    return parts


NEW = [('1', 'Blue, gold crest spikes, club', lambda: dino(BLUE, club, sh_round, 0, spikes=GOLD)),
       ('2', 'Green, red frill, spear, oval shield', lambda: dino(GREEN, spear, sh_oval, 5, frill=CREST_RED)),
       ('3', 'Teal, brow horns, club, hex shield', lambda: dino(TEAL, club, sh_hex, -5, horns=True, spikes=CREST_RED)),
       ('4', 'Ochre, jade frill, spear, square shield', lambda: dino(OCHRE, spear, sh_square, 4, frill=JADE)),
       ('5', 'Gold armour, dark jade, club', lambda: dino(DARKJ, club, sh_oval, -4, gold=True, spikes=GOLD))]


def main():
    img = os.path.join(PUB, 'tow', 'images')
    ld = lambda n: Image.open(os.path.join(img, n + '.png')).convert('RGBA')
    ksize = ld(KROX).size
    f = ksize[0] / 50
    top = [('Empire halberdier', ld('tow-emp-halberdier')), ('Dwarf warrior', ld('tow-dw-warrior')), ('Orc boy', ld('tow-og-orc-boy')),
           ('Rat Warrior', ld('tow-sk-rat-warrior')), ('crocodile (now Crocodilian)', on_base((25, 25), DESIGNS[0][2](), 7))]
    krox = [(f'K{n}. ' + c, on_base((ksize[0] // 2, ksize[1] // 2), OG.scaled(fn(), f), 7)) for n, c, fn in DESIGNS]
    items = [(f'{n}. {c}', on_base((25, 25), fn(), 7)) for n, c, fn in NEW]
    cw, ch = 840, 345
    H = 36 + 240 + 3 * ch + 24 + ksize[1] * 4 + 30
    sheet = Image.new('RGB', (1700, H), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((10, 10), 'LIZARD WARRIOR as a lizard / dinosaur; the crocodile designs become the CROCODILIAN', font=FONT, fill=(255, 255, 255))
    for i, (label, im) in enumerate(top):
        x, y = 10 + i * 335, 36
        d.text((x, y), label, font=FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((200, 200), Image.NEAREST).convert('RGB'), (x, y + 22))
    y0 = 36 + 240
    for i, (label, im) in enumerate(items):
        x, y = 10 + (i % 2) * cw, y0 + (i // 2) * ch
        d.text((x, y), label, font=FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((300, 300), Image.NEAREST).convert('RGB'), (x, y + 24))
        sheet.paste(D1.regiment(im).convert('RGB'), (x + 315, y + 24))
    y = y0 + 3 * ch
    d.text((10, y), 'The Crocodilian (the crocodile designs, at the Crocodilian picture size, 4x each)', font=FONT, fill=(255, 230, 120))
    for i, (label, im) in enumerate(krox):
        sheet.paste(im.resize((ksize[0] * 4, ksize[1] * 4), Image.NEAREST).convert('RGB'), (10 + i * 335, y + 22))
        d.text((10 + i * 335, y + 26 + ksize[1] * 4), label[:30], font=FONT, fill=(255, 230, 120))
    out = os.path.join(PUB, 'tow-lizardmen-designs-2.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-lizardmen-designs-2.png'))
    print(ksize, sheet.size)


if __name__ == '__main__':
    main()
