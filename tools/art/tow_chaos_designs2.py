"""Chaos Warrior, second try, TRUE top-down: the helm is a ridged dome with a crest along the top and horns grown out
of its sides (no visor, cheeks or eyes), a back plate with a spine ridge and a cloak trailing behind, big spiked
pauldrons ON TOP of the arms, a curved bearded one-handed axe or a sword held low at the right, below the horns.
Drawn at 50x50, scaled 1.2 to the 60x60 picture. Writes previews/tow-chaos-designs-2.png and a copy beside this file."""
import os, shutil
from PIL import Image, ImageDraw
import tow_sprites as T
from tow_sprites import (R, O, L, P, U, M, FLAT, IVORY, WOOD, DARK_WOOD, LEATHER, STEEL, YELLOW, OUTLINE, on_base, hand, mirrored_x)
import tow_redraw_og as OG
import tow_chaos_designs as C1
from tow_chaos_designs import BLACK, BLUEBLK, REDBLK, BRONZE, BRASS, CRIM, FURC, BONEH, rr, chaos_star, cloak

HERE = C1.HERE
PUB = C1.PUB
FONT = C1.FONT
IRONB = [(0xb4, 0xb4, 0xc8), (0x80, 0x80, 0x98), (0x4c, 0x4c, 0x60)]


def torso(plate, trim):
    return [('torso', plate, O(11, 22, 39, 47)), ('back', plate, rr(16, 26, 34, 44, 4)),
            ('back.spine', trim, R(24, 27, 25, 44)), ('back.ribs', FLAT(plate[2]), U(R(18, 32, 31, 32), R(18, 37, 31, 37))),
            ('belt', trim, R(15, 41, 35, 42))]


def pauldrons(plate, trim):
    return [('paR', plate, O(31, 18, 49, 38)), ('paL', plate, O(1, 18, 19, 38)),
            ('paR.rim', trim, M(O(31, 18, 49, 38), O(33, 20, 47, 36))), ('paL.rim', trim, M(O(1, 18, 19, 38), O(3, 20, 17, 36))),
            ('paR.band', trim, R(35, 27, 45, 28)), ('paL.band', trim, R(5, 27, 15, 28)),
            ('spkR', trim, U(P((36, 20), (39, 13), (43, 20)), P((46, 23), (50, 20), (49, 29)))),
            ('spkL', trim, U(P((7, 20), (11, 13), (14, 20)), P((4, 23), (0, 20), (1, 29))))]


def helm(horn, plate, trim):
    base = [('helm', plate, O(18, 9, 32, 27)), ('helm.rim', trim, M(O(18, 9, 32, 27), O(20, 11, 30, 25))),
            ('helm.crest', trim, R(24, 8, 25, 27)), ('helm.lt', FLAT(plate[0]), U(R(21, 12, 22, 18), R(28, 12, 29, 18))),
            ('helm.neck', plate, rr(20, 25, 30, 30, 2)), ('helm.neck.mark', FLAT(plate[2]), R(21, 28, 29, 28))]
    if horn == 'ram':
        h = [('hornL', BONEH, U(M(O(5, 10, 18, 22), O(8, 13, 15, 19)), P((18, 16), (12, 14), (12, 18)))),
             ('hornR', BONEH, U(M(O(32, 10, 45, 22), O(35, 13, 42, 19)), P((32, 16), (38, 14), (38, 18))))]
        return h + base
    if horn == 'bull':
        return [('hornL', BONEH, P((19, 17), (11, 18), (6, 13), (6, 3), (10, 8), (16, 12), (19, 12))),
                ('hornR', BONEH, P((31, 17), (39, 18), (44, 13), (44, 3), (40, 8), (34, 12), (31, 12)))] + base
    if horn == 'back':
        return [('hornL', BONEH, P((19, 16), (9, 17), (5, 24), (8, 28), (12, 22), (19, 21))),
                ('hornR', BONEH, P((31, 16), (41, 17), (45, 24), (42, 28), (38, 22), (31, 21)))] + base
    if horn == 'crest':
        return base + [('horn', BONEH, P((23, 10), (25, -1), (27, 10))), ('plume', CRIM, P((23, 27), (27, 27), (29, 36), (21, 36)))]
    if horn == 'spikes':
        sp = U(*[P((cx - 2, cy), (cx, cy - 5), (cx + 2, cy)) for cx, cy in ((15, 14), (13, 19), (14, 24), (35, 14), (37, 19), (36, 24), (20, 8), (30, 8))])
        return [('spk', trim, sp)] + base


def shield(kind, plate, trim, y0=22):
    if kind == 'round':
        return [('shield', plate, O(0, y0, 15, y0 + 19)), ('shield.rim', trim, M(O(0, y0, 15, y0 + 19), O(2, y0 + 2, 13, y0 + 17)))] + chaos_star(7, y0 + 9, trim, 4)
    if kind == 'kite':
        k = P((1, y0), (14, y0), (14, y0 + 12), (7, y0 + 23), (1, y0 + 12))
        return [('shield', plate, k), ('shield.rim', trim, M(k, P((3, y0 + 2), (12, y0 + 2), (12, y0 + 11), (7, y0 + 19), (3, y0 + 11)))),
                ('eye', CRIM, O(4, y0 + 5, 11, y0 + 12)), ('eye.in', FLAT(YELLOW[0]), O(6, y0 + 7, 9, y0 + 10)), ('eye.p', FLAT(OUTLINE), R(7, y0 + 8, 8, y0 + 9))]
    s = rr(0, y0, 14, y0 + 21, 3)
    return [('shield', plate, s), ('shield.rim', trim, M(s, rr(2, y0 + 2, 12, y0 + 19, 2)))] + chaos_star(7, y0 + 10, CRIM, 4)


def axe(plate, trim, x=46, y0=25):
    """A curved bearded Chaos axe: a crescent of blackened iron with a spike and a star cut-out, held low at the right, below the horns."""
    return [('shaft', DARK_WOOD, R(x - 1, y0 + 3, x, 49)),
            ('head', IRONB, M(O(x - 10, y0, x + 3, y0 + 15), O(x - 13, y0 + 3, x - 3, y0 + 12))),
            ('head.edge', FLAT(STEEL[0]), U(R(x - 9, y0 + 4, x - 9, y0 + 11), R(x - 7, y0 + 1, x - 5, y0 + 1))),
            ('head.star', FLAT(trim[0]), U(R(x - 6, y0 + 6, x - 6, y0 + 9), R(x - 7, y0 + 7, x - 5, y0 + 7))),
            ('head.band', trim, R(x - 2, y0 + 4, x + 1, y0 + 6)),
            ('spike', IRONB, P((x - 1, y0 + 2), (x, y0 - 6), (x + 2, y0 + 2)))]


def sword(x=48, y0=14):
    return [('blade', STEEL, P((x - 2, y0 + 6), (x, y0), (x + 2, y0 + 6), (x + 2, y0 + 28), (x - 2, y0 + 28))), ('blade.mark', FLAT(STEEL[2]), R(x, y0 + 4, x, y0 + 27)),
            ('guard', BRONZE, R(x - 5, y0 + 28, x + 5, y0 + 30)), ('grip', LEATHER, R(x - 1, y0 + 30, x + 1, y0 + 36)), ('pom', BRONZE, R(x - 2, y0 + 36, x + 2, y0 + 38))]


def warrior(plate, trim, horn, cl, shield_kind, weapon):
    p = cloak(cl)
    p += torso(plate, trim)
    p += [('armL', plate, L(14, 34, 8, 36, 6)), ('armR', plate, L(36, 32, 45, 40, 6))]
    p += pauldrons(plate, trim)
    p += helm(horn, plate, trim)
    p += shield(shield_kind, plate, trim) + [hand('fistL', 7, 40, plate, 3)]
    p += (axe(plate, trim) if weapon == 'axe' else sword()) + [hand('fistR', 45 if weapon == 'axe' else 48, 44 if weapon == 'axe' else 42, plate, 3)]
    return p


DESIGNS = [('1', 'Ram horns, bronze, curved axe, star shield', lambda: warrior(BLACK, BRONZE, 'ram', 'fur', 'round', 'axe')),
           ('2', 'Bull horns, red cloak, sword, eye shield', lambda: warrior(BLUEBLK, BRASS, 'bull', 'red', 'kite', 'sword')),
           ('3', 'Single crest horn, red plume, curved axe', lambda: warrior(REDBLK, BRASS, 'crest', 'none', 'square', 'axe')),
           ('4', 'Back-swept horns, fur cloak, sword', lambda: warrior(BLACK, BRASS, 'back', 'fur', 'square', 'sword')),
           ('5', 'Spiked crown, red cloak, curved axe', lambda: warrior(BLUEBLK, BRONZE, 'spikes', 'red', 'round', 'axe'))]


def pic(parts, seed):
    return on_base((30, 30), OG.scaled(parts, 1.2), seed)


def main():
    img = os.path.join(PUB, 'tow', 'images')
    ld = lambda n: Image.open(os.path.join(img, n + '.png')).convert('RGBA')
    top = [('Empire halberdier', ld('tow-emp-halberdier')), ('Dwarf warrior', ld('tow-dw-warrior')), ('Orc boy', ld('tow-og-orc-boy')),
           ('Rat Warrior', ld('tow-sk-rat-warrior')), ('Lizard', ld('tow-lz-lizard')), ('previous: design 2', pic(C1.DESIGNS[1][2](), 8))]
    items = [(f'{n}. {c}', pic(f(), 7 + int(n))) for n, c, f in DESIGNS]
    cw, ch = 940, 390
    sheet = Image.new('RGB', (1900, 270 + 3 * ch), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((10, 10), 'CHAOS WARRIOR, true top-down: dome helm with crest, horns from the sides, arms under the pads, curved axe', font=FONT, fill=(255, 255, 255))
    for i, (label, im) in enumerate(top):
        x, y = 10 + i * 270, 36
        d.text((x, y), label, font=FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((200, 200), Image.NEAREST).convert('RGB'), (x, y + 22))
    for i, (label, im) in enumerate(items):
        x, y = 10 + (i % 2) * cw, 270 + (i // 2) * ch
        d.text((x, y), label, font=FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((300, 300), Image.NEAREST).convert('RGB'), (x, y + 22))
        r = Image.new('RGBA', (im.width * 5, im.height * 3))
        for a in range(5):
            for b in range(3):
                r.paste(im, (a * im.width, b * im.height))
        sheet.paste(r.resize((r.width * 2, r.height * 2), Image.NEAREST).convert('RGB'), (x + 315, y + 22))
    out = os.path.join(PUB, 'tow-chaos-designs-2.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-chaos-designs-2.png'))


if __name__ == '__main__':
    main()
