"""6 FRONT-ON Chaos Warrior sprites (an RPG character seen from the front, standing), drawn on a 50 canvas and
scaled 1.2 to the 60x60 picture; one regiment rotated as the board turns it; and for comparison the top-down design 2
of tow-chaos-designs-3 and the front-on dwarf design 5. Writes previews/tow-chaos-front-designs.png + a copy here."""
import os, shutil
from PIL import Image, ImageDraw, ImageFont
import tow_sprites as T
from tow_sprites import R, O, L, P, U, M, FLAT, IVORY, DARK_WOOD, LEATHER, STEEL, YELLOW, OUTLINE, on_base, hand, mirrored_x
import tow_redraw_og as OG
import tow_chaos_designs as C1
import tow_chaos_designs3 as C3
import tow_dwarf_front_designs as DF
from tow_chaos_designs import BLACK, BLUEBLK, REDBLK, BRONZE, BRASS, CRIM, FURC, BONEH, rr
from tow_chaos_designs2 import IRONB

HERE, PUB = C1.HERE, C1.PUB
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
BIG = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
SKINK = [(0x30, 0x2c, 0x34), (0x1c, 0x1a, 0x20), (0x0c, 0x0a, 0x10)]
EYEC = FLAT((0xff, 0x40, 0x30))


def cloak(kind, trim):
    if kind == 'red':   # hangs behind the arms, down to the knees
        return [('cloakL', CRIM, P((5, 22), (14, 22), (14, 42), (9, 44), (4, 40))), ('cloakR', CRIM, P((45, 22), (36, 22), (36, 42), (41, 44), (46, 40)))]
    if kind == 'fur':   # a fur mantle over the shoulders and a trailing pelt
        return [('pelt', FURC, P((8, 20), (42, 20), (45, 30), (42, 38), (40, 44), (35, 40), (30, 44), (25, 39), (20, 44), (15, 40), (10, 44), (8, 38), (5, 30)))]
    return []


def horns(kind):
    if kind == 'ram':
        return [('hornL', BONEH, M(O(6, 4, 18, 16), O(9, 7, 15, 13))), ('hornR', BONEH, M(O(32, 4, 44, 16), O(35, 7, 41, 13)))]
    if kind == 'bull':
        return [('hornL', BONEH, P((18, 13), (11, 13), (7, 9), (6, 1), (10, 5), (16, 9), (18, 9))), ('hornR', BONEH, P((32, 13), (39, 13), (43, 9), (44, 1), (40, 5), (34, 9), (32, 9)))]
    if kind == 'back':
        return [('hornL', BONEH, P((18, 11), (10, 9), (3, 13), (1, 20), (6, 16), (12, 14), (18, 15))), ('hornR', BONEH, P((32, 11), (40, 9), (47, 13), (49, 20), (44, 16), (38, 14), (32, 15)))]
    if kind == 'straight':
        return [('hornL', BONEH, P((18, 12), (13, 3), (12, -1), (19, 7), (20, 10))), ('hornR', BONEH, P((32, 12), (37, 3), (38, -1), (31, 7), (30, 10)))]
    if kind == 'crest':
        return [('hornC', BONEH, P((23, 6), (25, -3), (27, 6)))]
    if kind == 'crown':
        return [('crown', BRASS, U(*[P((cx - 2, cy), (cx, cy - 6), (cx + 2, cy)) for cx, cy in ((15, 8), (20, 5), (25, 4), (30, 5), (35, 8))]))]


def axe(x=46, y0=14):
    return [('shaft', DARK_WOOD, R(x - 1, y0 + 3, x, 46)), ('head', IRONB, M(O(x - 10, y0, x + 3, y0 + 15), O(x - 13, y0 + 3, x - 3, y0 + 12))),
            ('head.star', FLAT(OUTLINE), R(x - 6, y0 + 6, x - 6, y0 + 8)), ('spike', IRONB, P((x - 1, y0 + 2), (x, y0 - 5), (x + 2, y0 + 2)))]


def sword(x=46, y0=12):
    return [('blade', STEEL, P((x - 2, y0 + 5), (x, y0), (x + 2, y0 + 5), (x + 2, y0 + 24), (x - 2, y0 + 24))), ('blade.mark', FLAT(STEEL[2]), R(x, y0 + 4, x, y0 + 23)),
            ('guard', BRONZE, R(x - 4, y0 + 24, x + 4, y0 + 26)), ('grip', LEATHER, R(x - 1, y0 + 26, x + 1, y0 + 34))]


def shield(kind, plate, trim):
    if kind == 'round':
        return [('shield', plate, O(0, 22, 14, 42)), ('shield.rim', trim, M(O(0, 22, 14, 42), O(2, 24, 12, 40))), ('shield.boss', trim, O(5, 29, 9, 35))]
    k = P((0, 22), (14, 22), (14, 34), (7, 45), (0, 34))
    return [('shield', plate, k), ('shield.rim', trim, M(k, P((2, 24), (12, 24), (12, 33), (7, 41), (2, 33)))), ('shield.eye', CRIM, O(4, 28, 10, 34))]


def chaos(plate, trim, horn, cl, shield_kind, weapon, star=False, plume=False):
    p = cloak(cl, trim)
    p += horns(horn) if horn != 'crown' else []
    p += [('legL', plate, R(17, 36, 23, 44)), ('legR', plate, R(27, 36, 33, 44)), ('bootL', SKINK, R(15, 43, 23, 49)), ('bootR', SKINK, R(27, 43, 35, 49)),
          ('knee', trim, U(R(17, 38, 22, 39), R(28, 38, 33, 39)))]
    p += [('body', plate, O(10, 18, 40, 41)), ('belt', trim, R(14, 34, 36, 35)), ('buckle', trim, R(23, 33, 27, 36)),
          ('plate', FLAT(plate[0]), R(19, 22, 31, 30))]
    if star:
        p += [('star', trim, U(R(24, 22, 26, 31), R(20, 26, 30, 27), L(21, 23, 29, 30, 1), L(29, 23, 21, 30, 1)))]
    p += [('armL', plate, R(6, 26, 11, 36)), ('armR', plate, R(39, 26, 44, 36)), ('gauntL', SKINK, O(5, 35, 12, 41)), ('gauntR', SKINK, O(38, 35, 45, 41))]
    p += [('padL', plate, O(2, 16, 17, 30)), ('padR', plate, O(33, 16, 48, 30)),
          ('padL.band', trim, R(4, 22, 15, 23)), ('padR.band', trim, R(35, 22, 46, 23)),
          ('spkL', trim, P((5, 18), (8, 10), (12, 17))), ('spkR', trim, P((38, 17), (42, 10), (45, 18)))]
    p += shield(shield_kind, plate, trim) if shield_kind else []
    p += (axe() if weapon == 'axe' else sword())
    # the helm: a dome with a dark visor slit and glowing eyes, a comb along the top
    hl = [tuple(min(255, int(c * 1.35)) for c in t) for t in plate]
    p += [('neck', plate, R(21, 17, 29, 21)), ('helm', hl, O(16, 3, 34, 21)), ('helm.comb', trim, R(24, 1, 25, 8)),
          ('visor', SKINK, R(19, 11, 31, 16)), ('visor.eyes', EYEC, U(R(21, 13, 22, 13), R(28, 13, 29, 13))), ('visor.grille', FLAT(hl[0]), U(R(19, 17, 31, 17), R(22, 18, 22, 20), R(25, 18, 25, 20), R(28, 18, 28, 20)))]
    if horn == 'crown':
        p += horns('crown')
    if plume:
        p += [('plume', CRIM, P((22, 2), (28, 2), (30, -2), (20, -2)))]
    return p


DESIGNS = [('1', 'Ram horns, bronze, fur mantle, axe', lambda: chaos(BLACK, BRONZE, 'ram', 'fur', 'round', 'axe')),
           ('2', 'Bull horns, red cape, sword, eye shield', lambda: chaos(BLUEBLK, BRASS, 'bull', 'red', 'kite', 'sword')),
           ('3', 'Back-swept horns, red plate, axe', lambda: chaos(REDBLK, BRASS, 'back', 'none', 'kite', 'axe')),
           ('4', 'Straight horns, fur mantle, sword, round shield', lambda: chaos(BLACK, BRONZE, 'straight', 'fur', 'round', 'sword')),
           ('5', 'Single crest horn, red cape, axe', lambda: chaos(BLUEBLK, BRASS, 'crest', 'red', 'kite', 'axe')),
           ('6', 'Spiked crown, chaos star on the chest, sword', lambda: chaos(BLACK, BRASS, 'crown', 'none', 'round', 'sword', star=True))]


def pic(parts, seed):
    return on_base((30, 30), OG.scaled(parts, 1.2), seed)


def regiment(im, scale=2):
    w, h = im.size
    s = im.resize((w * scale, h * scale), Image.NEAREST)
    out = Image.new('RGBA', (w * 5 * scale, h * 3 * scale), (0x3b, 0x4a, 0x35, 255))
    for r in range(3):
        for c in range(5):
            out.alpha_composite(s, (c * w * scale, r * h * scale))
    return out


def main():
    ims = [pic(f(), 200 + i) for i, (n, c, f) in enumerate(DESIGNS)]
    cw, ch = 360 + 20 + 600 + 40, 360 + 50
    W = 2140
    H = 70 + 3 * ch + 40 + 24 + 600 + 40 + 24 + 380
    sheet = Image.new('RGB', (W, H), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((20, 18), 'Chaos Warrior - FRONT-ON, 6 designs (nothing over the face)', font=BIG, fill=(255, 255, 255))
    for i, ((n, c, _), im) in enumerate(zip(DESIGNS, ims)):
        x, y = 20 + (i % 2) * cw, 70 + (i // 2) * ch
        d.text((x, y), f'{n}. {c}', font=FONT, fill=(235, 235, 235))
        sheet.paste(im.resize((360, 360), Image.NEAREST).convert('RGB'), (x, y + 24))
        sheet.paste(regiment(im).convert('RGB'), (x + 380, y + 24))
    y0 = 70 + 3 * ch + 20
    d.text((20, y0), 'Design 2 as the board turns it (sprite.rotation = facing + PI/2): facing up / right / down / left', font=BIG, fill=(255, 220, 120))
    y0 += 40
    blk = regiment(ims[1])
    x = 20
    for lab, ang in (('facing UP', 0), ('facing RIGHT', -90), ('facing DOWN', 180), ('facing LEFT', 90)):
        r = blk.rotate(ang, expand=True)
        d.text((x, y0), lab, font=FONT, fill=(235, 235, 235))
        sheet.paste(r.convert('RGB'), (x, y0 + 24))
        x += r.width + 30
    y1 = y0 + 24 + 600 + 20
    d.text((20, y1), 'For comparison: top-down Chaos design 2 (tow-chaos-designs-3), and front-on Dwarf design 5', font=BIG, fill=(255, 220, 120))
    td = pic(C3.DESIGNS[1][2](), 9)
    sheet.paste(regiment(td).convert('RGB'), (20, y1 + 34))
    dw = DF.designs()
    dim = on_base((25, 25), dw[4][1], 205)
    sheet.paste(DF.regiment(dim).convert('RGB'), (20 + 600 + 40, y1 + 34))
    out = os.path.join(PUB, 'tow-chaos-front-designs.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-chaos-front-designs.png'))
    print(sheet.size)


if __name__ == '__main__':
    main()
