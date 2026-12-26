"""Lizard Warriors as ANTHROPOMORPHIC dinosaur-people (stood up like the human / dwarf figure): 3 Ankylosaurus,
3 Stegosaurus, 3 armadillo girdled lizard, 3 Triceratops. Writes previews/tow-lizard-dino.png and a copy beside this file."""
import os, shutil
from PIL import Image, ImageDraw
import tow_lizard_13 as S13
from tow_lizard_13 import *
from tow_lizard_13 import ptail, fist, eye, spear, axe, shield

OBS_SHINE = FLAT((0x8a, 0x8a, 0xa0))
GREYB = [(0x9c, 0xac, 0xb8), (0x6c, 0x7c, 0x8c), (0x40, 0x4c, 0x5a)]
RUSTB = [(0xc0, 0x7c, 0x50), (0x90, 0x52, 0x32), (0x5c, 0x2e, 0x1c)]
SANDB = [(0xd8, 0xb8, 0x78), (0xa8, 0x88, 0x50), (0x70, 0x58, 0x30)]
GREENB = [(0x6c, 0xa8, 0x58), (0x44, 0x78, 0x38), (0x26, 0x4c, 0x20)]


def paddle(x=43, y0=6):
    """An obsidian club: a flat wooden paddle with dark obsidian teeth down both edges, a grip and a pommel."""
    p = [('pad.haft', LEATHER, R(x - 1, y0 + 24, x, y0 + 32)), ('pad.grip', GOLD, R(x - 2, y0 + 26, x + 1, y0 + 27)),
         ('pad.pom', GOLD, R(x - 2, y0 + 31, x + 1, y0 + 33)),
         ('paddle', WOOD, P((x - 4, y0 + 5), (x - 2, y0 + 1), (x + 2, y0 + 1), (x + 4, y0 + 5), (x + 4, y0 + 24), (x - 4, y0 + 24))),
         ('paddle.mark', FLAT(WOOD[2]), U(R(x, y0 + 3, x, y0 + 22), R(x - 2, y0 + 8, x - 2, y0 + 8), R(x + 2, y0 + 14, x + 2, y0 + 14)))]
    teeth = []
    for yy in range(y0 + 3, y0 + 23, 4):
        teeth.append(P((x + 4, yy), (x + 7, yy + 2), (x + 4, yy + 4)))
        teeth.append(P((x - 4, yy), (x - 7, yy + 2), (x - 4, yy + 4)))
    p += [('pad.obs', OBS, U(*teeth)), ('pad.tip', OBS, P((x - 2, y0 + 1), (x, y0 - 3), (x + 2, y0 + 1))),
          ('pad.shine', OBS_SHINE, U(*[R(x + 5, yy + 2, x + 5, yy + 2) for yy in range(y0 + 3, y0 + 23, 4)]))]
    return p


def tailclub(sc, bone=BONE):
    return [('tailclub', bone, O(18, 43, 32, 51)), ('tailclub.spk', STEEL, U(P((18, 47), (13, 47), (18, 44)), P((32, 47), (37, 47), (32, 44))))]


def man(sc, tail, back, head, weapon, shield_fn, pads=None, extra_front=()):
    """The man-shaped lizard: tail, back plates, torso, shoulder pads, arms, head, shield, weapon, fists."""
    p = list(tail) + list(back)
    p += [('body', sc, O(10, 20, 40, 42)), ('belly', FLAT(sc[0]), R(23, 34, 26, 40))]
    p += pads if pads is not None else [('padL', sc, O(4, 22, 17, 36)), ('padR', sc, O(33, 22, 46, 36))]
    p += [('armL', sc, L(11, 33, 8, 27, 7)), ('armR', sc, L(40, 32, 42, 25, 7))]
    p += head + list(extra_front)
    sh, shfist = shield_fn
    p += sh + fist(8, 33, sc, 3)
    wp, wfist = weapon
    p += wp + fist(wfist[0], wfist[1], sc, 3)
    return p


# ---- ankylosaurus: an armoured shell behind the shoulders, a wide low armoured head, a club tail ----
def ankylo(sc, plate, kind, shield_kind, face, dark=None, tailbend=0, gold=False):
    tail = ptail([(25, 38, 6), (25 + tailbend, 43, 4)], sc) + tailclub(sc, plate)
    back = [('shell', sc, rr(5, 14, 45, 44, 9))]
    for r in range(3):
        for c in range(5):
            x0, y0 = 8 + c * 7 + (r % 2) * 3, 17 + r * 9
            back.append((f'plate{r}{c}', plate, rr(x0, y0, x0 + 5, y0 + 6, 2)))
    back += [('spikes', STEEL, U(*[P((4, y), (0, y + 2), (5, y + 4)) for y in (18, 28, 38)] + [P((46, y), (50, y + 2), (45, y + 4)) for y in (18, 28, 38)]))]
    pads = [('padL', plate, rr(2, 22, 15, 35, 4)), ('padR', plate, rr(35, 22, 48, 35, 4)),
            ('padL.spk', STEEL, U(P((4, 22), (2, 17), (8, 22)), P((10, 22), (10, 17), (14, 22)))),
            ('padR.spk', STEEL, U(P((36, 22), (40, 17), (40, 22)), P((43, 22), (48, 17), (47, 23))))]
    head = [('head', sc, rr(14, 3, 36, 19, 5)), ('beak', plate, rr(19, 1, 31, 7, 2)),
            ('knobs', plate, U(O(17, 6, 20, 9), O(30, 6, 33, 9), O(20, 11, 23, 14), O(27, 11, 30, 14), O(24, 8, 26, 10))),
            ('head.mark', FLAT(sc[2]), U(R(17, 17, 33, 17), R(24, 3, 25, 3)))] + eye(16, 11) + eye(32, 11)
    wp = {'club': (paddle(43, 6), (43, 34)), 'spear': (spear(43, 2), (43, 30)), 'axe': (axe(43), (43, 30))}[kind]
    sh = (shield(shield_kind, 7, 26, face, 13, 17), None)
    if gold:
        pads += [('gold.L', GOLD, R(3, 33, 14, 34)), ('gold.R', GOLD, R(36, 33, 47, 34))]
    p = man(sc, tail, [], head, wp, sh, pads)
    i = [n for n, _, _ in p].index('padL')
    return p[:i] + back + p[i:]


# ---- stegosaurus: tall staggered plates down the spine, a small head, a spiked tail ----
def stego(sc, plate_col, plate_kind, kind, shield_kind, face, tailbend=0):
    tail = ptail([(25, 38, 6), (25 + tailbend, 43, 4), (25 + tailbend, 47, 3)], sc)
    thag = [('thag', STEEL, U(P((22 + tailbend, 46), (15 + tailbend, 44), (21 + tailbend, 49)), P((28 + tailbend, 46), (35 + tailbend, 44), (29 + tailbend, 49)),
                              P((23 + tailbend, 49), (22 + tailbend, 51), (25 + tailbend, 50)), P((27 + tailbend, 49), (28 + tailbend, 51), (25 + tailbend, 50))))]
    back = []
    plates = []
    for i, y in enumerate(range(16, 46, 8)):
        cx = 25 + (4 if i % 2 else -4)
        if plate_kind == 'diamond':
            plates.append((f'plate{i}', plate_col, P((cx, y - 6), (cx + 6, y), (cx, y + 6), (cx - 6, y))))
        elif plate_kind == 'kite':
            plates.append((f'plate{i}', plate_col, P((cx, y - 7), (cx + 5, y - 1), (cx, y + 6), (cx - 5, y - 1))))
        else:
            plates.append((f'plate{i}', plate_col, O(cx - 5, y - 6, cx + 5, y + 6)))
        plates.append((f'plate{i}.mark', FLAT(plate_col[2]), R(cx, y - 3, cx, y + 3)))
    head = [('neck', sc, R(22, 12, 28, 22)), ('head', sc, O(20, 4, 30, 17)), ('snout', sc, rr(22, 0, 28, 8, 2)),
            ('teeth.mark', FLAT(IVORY[0]), U(R(23, 1, 23, 1), R(27, 1, 27, 1)))] + eye(20, 9) + eye(29, 9)
    wp = {'club': (paddle(43, 6), (43, 34)), 'spear': (spear(43, 2), (43, 30)), 'axe': (axe(43), (43, 30))}[kind]
    sh = (shield(shield_kind, 7, 26, face, 13, 17), None)
    # plates over the back, after the body but before the head
    p = man(sc, tail + thag, back, head, wp, sh)
    i = [n for n, _, _ in p].index('neck')
    return p[:i] + plates + p[i:]


# ---- armadillo girdled lizard: banded spiny armour rings, a spiked crown round the head, a spiny ringed tail ----
def girdled(sc, band, kind, shield_kind, face, tailbend=0):
    tail = ptail([(25, 38, 6), (25 + tailbend, 43, 4), (25 + tailbend, 48, 3)], sc)
    ringspk = []
    for k, y in enumerate((41, 45)):
        w = 5 - k
        ringspk += [P((25 - w + tailbend, y), (25 - w - 3 + tailbend, y + 1), (25 - w + tailbend, y + 3)), P((25 + w + tailbend, y), (25 + w + 3 + tailbend, y + 1), (25 + w + tailbend, y + 3))]
    tail += [('tailbands', FLAT(sc[2]), U(R(21 + tailbend, 41, 29 + tailbend, 41), R(22 + tailbend, 45, 28 + tailbend, 45))),
             ('tailspk', band, U(*ringspk))]
    back = []
    bands = []
    for i, y in enumerate((22, 27, 32, 37)):
        bands.append((f'band{i}', band if i % 2 == 0 else sc, rr(10, y, 40, y + 4, 2)))
        bands.append((f'bspk{i}', STEEL, U(P((10, y), (5, y + 2), (10, y + 4)), P((40, y), (45, y + 2), (40, y + 4)))))
    head = [('crown', STEEL, U(*[P((cx - 2, cy), (cx, cy - 4), (cx + 2, cy)) for cx, cy in ((16, 6), (14, 11), (15, 16), (35, 6), (37, 11), (36, 16), (21, 3), (29, 3))])),
            ('head', sc, O(17, 3, 33, 20)), ('snout', sc, rr(21, 0, 29, 8, 3)),
            ('head.mark', FLAT(sc[2]), U(R(20, 15, 30, 15), R(24, 10, 25, 12))),
            ('teeth.mark', FLAT(IVORY[0]), U(R(22, 1, 22, 1), R(28, 1, 28, 1)))] + eye(19, 9) + eye(30, 9)
    wp = {'club': (paddle(43, 6), (43, 34)), 'spear': (spear(43, 2), (43, 30)), 'axe': (axe(43), (43, 30))}[kind]
    sh = (shield(shield_kind, 7, 26, face, 13, 17), None)
    p = man(sc, tail, back, head, wp, sh)
    i = [n for n, _, _ in p].index('padL')
    return p[:i] + bands + p[i:]


# ---- triceratops: a bony frill behind the head, two brow horns and a nose horn, heavy body ----
def trike(sc, frill_col, kind, shield_kind, face, tailbend=0):
    tail = ptail([(25, 38, 7), (25 + tailbend, 43, 5), (25 + tailbend, 48, 3)], sc)
    studs = U(*[P((int(25 + 18 * dx), int(22 + 15 * dy)), (int(25 + 21 * dx), int(22 + 18 * dy)), (int(25 + 16 * dx + 3 * dy), int(22 + 13 * dy - 3 * dx))) for dx, dy in
                ((1, .3), (.9, -.2), (.7, -.6), (.3, -.9), (-.3, -.9), (-.7, -.6), (-.9, -.2), (-1, .3))])
    back = [('frill', frill_col, O(8, 6, 42, 30)), ('frill.studs', BONE, studs),
            ('frill.mark', FLAT(frill_col[2]), U(L(25, 20, 12, 12, 1), L(25, 20, 38, 12, 1), L(25, 20, 25, 9, 1), L(25, 20, 11, 24, 1), L(25, 20, 39, 24, 1)))]
    head = [('head', sc, O(19, 5, 31, 22)), ('snout', sc, rr(21, 2, 29, 10, 2)),
            ('hornL', IVORY, P((19, 9), (14, 0), (21, 7))), ('hornR', IVORY, P((31, 9), (36, 0), (29, 7))),
            ('hornN', IVORY, P((23, 4), (25, 0), (27, 4))), ('beak', BONE, R(22, 3, 28, 4)),
            ('head.mark', FLAT(sc[2]), R(21, 18, 29, 18))] + eye(19, 12) + eye(30, 12)
    pads = [('padL', sc, O(3, 24, 17, 40)), ('padR', sc, O(33, 24, 47, 40)),
            ('padL.mark', FLAT(sc[2]), U(R(7, 30, 9, 30), R(10, 34, 12, 34))), ('padR.mark', FLAT(sc[2]), U(R(38, 30, 40, 30), R(35, 34, 37, 34)))]
    wp = {'club': (paddle(43, 6), (43, 34)), 'spear': (spear(43, 2), (43, 30)), 'axe': (axe(43), (43, 30))}[kind]
    sh = (shield(shield_kind, 7, 28, face, 13, 17), None)
    p = man(sc, tail, [], head, wp, sh, pads)
    i = [n for n, _, _ in p].index('armL')
    return p[:i] + back + p[i:]


DESIGNS = [
    ('A1', 'Ankylosaur: olive, bone plates, club', lambda: ankylo(OLIVE, BONE, 'club', 'round', JADE)),
    ('A2', 'Ankylosaur: dark jade, gold trim, spear', lambda: ankylo(DARKJ, [(0xd8, 0xc8, 0x78), (0xa8, 0x94, 0x44), (0x6c, 0x5c, 0x24)], 'spear', 'oval', BLUE, tailbend=3, gold=True)),
    ('A3', 'Ankylosaur: ochre, grey plates, axe', lambda: ankylo(OCHRE, GREYB, 'axe', 'square', JADE, tailbend=-3)),
    ('S1', 'Stegosaur: green, red diamond plates, club', lambda: stego(GREEN, RED, 'diamond', 'club', 'round', JADE)),
    ('S2', 'Stegosaur: blue, gold kite plates, spear', lambda: stego(BLUE, GOLD, 'kite', 'spear', 'oval', JADE, tailbend=3)),
    ('S3', 'Stegosaur: ochre, jade round plates, axe', lambda: stego(OCHRE, JADE, 'round', 'axe', 'square', BLUE, tailbend=-3)),
    ('G1', 'Girdled lizard: sand bands, spiked crown, club', lambda: girdled(SAND, BONE, 'club', 'round', JADE)),
    ('G2', 'Girdled lizard: grey-green, spear', lambda: girdled(GREENB, BONE, 'spear', 'oval', BLUE, tailbend=3)),
    ('G3', 'Girdled lizard: rust-red, axe, square shield', lambda: girdled(RUSTB, SANDB, 'axe', 'square', JADE, tailbend=-3)),
    ('T1', 'Triceratops: blue-grey, red frill, club', lambda: trike(GREYB, RED, 'club', 'round', JADE)),
    ('T2', 'Triceratops: olive, gold frill, spear', lambda: trike(OLIVE, GOLD, 'spear', 'oval', BLUE, tailbend=3)),
    ('T3', 'Triceratops: ochre, jade frill, axe', lambda: trike(OCHRE, JADE, 'axe', 'square', BLUE, tailbend=-3))]


def main():
    img = os.path.join(PUB, 'tow', 'images')
    ld = lambda n: Image.open(os.path.join(img, n + '.png')).convert('RGBA')
    top = [('Iguana (design 6, last sheet)', on_base((25, 25), S13.d6(), 13)), ('Rat Warrior (approved)', ld('tow-sk-rat-warrior')), ('Dwarf warrior (approved)', ld('tow-dw-warrior'))]
    items = [(f'{n}. {c}', on_base((25, 25), f(), 7 + i)) for i, (n, c, f) in enumerate(DESIGNS)]
    cw, ch = 840, 345
    rows = (len(items) + 1) // 2
    sheet = Image.new('RGB', (1700, 270 + rows * ch), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((10, 10), 'Lizard Warriors as upright dinosaur-people: Ankylosaur, Stegosaur, girdled lizard, Triceratops', font=S13.FONT, fill=(255, 255, 255))
    for i, (label, im) in enumerate(top):
        x, y = 10 + i * 270, 36
        d.text((x, y), label, font=S13.FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((200, 200), Image.NEAREST).convert('RGB'), (x, y + 22))
    for i, (label, im) in enumerate(items):
        x, y = 10 + (i % 2) * cw, 270 + (i // 2) * ch
        d.text((x, y), label, font=S13.FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((300, 300), Image.NEAREST).convert('RGB'), (x, y + 22))
        sheet.paste(S13.regiment(im).convert('RGB'), (x + 315, y + 22))
    out = os.path.join(PUB, 'tow-lizard-dino.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-lizard-dino.png'))
    print(sheet.size)


if __name__ == '__main__':
    main()
