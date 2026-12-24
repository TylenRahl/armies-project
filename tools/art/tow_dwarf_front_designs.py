"""6 FRONT-ON Dwarf warrior sprites (RPG-style, standing, seen from the front), plus what a
front-on sprite looks like when the board rotates it to the unit's facing. Rules: simple;
nothing (arm, weapon, shield) crosses the face or beard. Writes previews/tow-dwarf-front-designs.png
and a copy beside this file."""
import os
import shutil
from PIL import Image, ImageDraw, ImageFont
from tow_sprites import (R, O, L, P, U, M, FLAT, STEEL, GOLD, BRONZE, WOOD, DARK_WOOD, GUNMETAL,
                         SKIN, IVORY, LEATHER, CLOTH_RED, CLOTH_BLACK, DW_BLUE, BEARD_RED,
                         BEARD_WHITE, IRON, on_base, hand, cells)

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, '..', 'public')
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
BIG = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
GREEN = [(0x6a, 0x9a, 0x58), (0x44, 0x6e, 0x36), (0x26, 0x44, 0x20)]
BROWN = [(0x9a, 0x62, 0x3c), (0x72, 0x46, 0x28), (0x4a, 0x2c, 0x18)]
DARKBROWN = [(0x6a, 0x48, 0x30), (0x4a, 0x30, 0x1e), (0x2c, 0x1c, 0x10)]
GREY_BEARD = [(0xc8, 0xc8, 0xc4), (0x9a, 0x9a, 0x96), (0x62, 0x62, 0x60)]
CLOTH_RED2 = CLOTH_RED

# ---- body (shared) -----------------------------------------------------------------------
def legs(cloth, boots=LEATHER):
    return [('legL', cloth, R(17, 36, 23, 44)), ('legR', cloth, R(27, 36, 33, 44)),
            ('bootL', boots, R(15, 43, 23, 48)), ('bootR', boots, R(27, 43, 35, 48))]

def torso(armour, cloth, trim=GOLD, shoulder=True):
    p = [('body', armour, O(11, 19, 39, 40)),
         ('tabard', cloth, R(20, 30, 30, 42)),
         ('belt', LEATHER, R(13, 34, 37, 36)), ('belt.buckle', trim, R(23, 34, 27, 36))]
    return p

def shoulders(armour):
    return [('shoulderL', armour, O(6, 18, 16, 28)), ('shoulderR', armour, O(34, 18, 44, 28))]

def hang_arms(armour, cloth, weapon_side=True):
    # arms hang down the sides; the hands end beside the hips
    return [('armL', cloth, R(7, 25, 12, 34)), ('armR', cloth, R(38, 25, 43, 34)),
            ('handL', SKIN, O(6, 33, 12, 39)), ('handR', SKIN, O(38, 33, 44, 39))]

# ---- heads -------------------------------------------------------------------------------
def face():
    return [('face', SKIN, O(18, 7, 32, 23)),
            ('face.eyes', FLAT((0x18, 0x14, 0x14)), R(21, 14, 22, 15)),
            ('face.eyes2', FLAT((0x18, 0x14, 0x14)), R(28, 14, 29, 15)),
            ('face.brow', FLAT(SKIN[2]), U(R(20, 13, 23, 13), R(27, 13, 30, 13))),
            ('face.nose', FLAT(SKIN[2]), R(24, 16, 26, 18)),
            ('face.nose2', FLAT((0xe0, 0x90, 0x78)), R(24, 18, 26, 18))]

def helm_round(m, trim=GOLD):
    return [('helm', m, P((16, 12), (17, 6), (21, 2), (29, 2), (33, 6), (34, 11))),
            ('helm.band', trim, R(16, 9, 34, 11))]

def helm_open(m):  # nose guard + cheek-less open face
    return [('helm', m, P((17, 11), (18, 5), (22, 2), (28, 2), (32, 5), (33, 11))),
            ('helm.band', GOLD, R(17, 8, 33, 10)),
            ('helm.guard', m, R(24, 10, 26, 18))]

def helm_cone(m, trim=GOLD):
    return [('helm', m, P((25, 0), (28, 4), (33, 11), (34, 11), (16, 11), (17, 10), (22, 4))),
            ('helm.rib', FLAT(m[2]), R(25, 2, 25, 10)),
            ('helm.band', trim, R(16, 9, 34, 11)), ('helm.tip', trim, R(24, 0, 26, 2))]

def helm_cap(m):  # bare skullcap, a little leather cap
    return [('helm', m, P((18, 11), (19, 6), (23, 3), (27, 3), (31, 6), (32, 10))),
            ('helm.band', GOLD, R(18, 8, 32, 9))]

def helm_crest(m, crest):
    return [('helm.crest', crest, P((22, 3), (24, 0), (28, 0), (30, 3), (30, 8), (20, 8))),
            ('helm', m, P((16, 12), (17, 6), (21, 3), (29, 3), (33, 6), (34, 11))),
            ('helm.band', GOLD, R(16, 9, 34, 11)),
            ('helm.cheekL', m, R(16, 11, 18, 18)), ('helm.cheekR', m, R(32, 11, 34, 18))]

# ---- beards (over the face's lower half and the chest) -----------------------------------
def beard_big(m):
    return [('beard', m, P((18, 19), (22, 19), (25, 20), (28, 19), (32, 19), (35, 26), (32, 34),
                           (25, 40), (18, 34), (15, 26))),
            ('beard.mark', FLAT(m[2]), U(R(21, 24, 21, 33), R(25, 25, 25, 36), R(29, 24, 29, 33)))]

def beard_bushy(m):
    return [('beard', m, U(P((17, 19), (33, 19), (36, 24), (34, 30), (25, 40), (16, 30), (14, 24)),
                           O(14, 22, 23, 33), O(27, 22, 36, 33))),
            ('beard.mark', FLAT(m[2]), U(R(20, 24, 20, 32), R(25, 26, 25, 37), R(30, 24, 30, 32)))]

def beard_braids(m):
    return [('beard', m, P((18, 19), (32, 19), (34, 25), (30, 31), (25, 34), (20, 31), (16, 24))),
            ('beard.braidL', m, R(17, 30, 21, 40)), ('beard.braidR', m, R(29, 30, 33, 40)),
            ('beard.tieL', GOLD, R(17, 37, 21, 38)), ('beard.tieR', GOLD, R(29, 37, 33, 38)),
            ('beard.mark', FLAT(m[2]), U(R(22, 22, 22, 29), R(28, 22, 28, 29)))]

def mustache(m):
    return []

# ---- weapons: held in the right hand (screen right), haft straight up beside him ---------
def axe(head=STEEL, x=40, top=14):
    return [('haft', WOOD, R(x - 1, top, x + 1, 46)),
            ('axe', head, P((x + 1, top), (x + 7, top - 3), (x + 8, top + 10), (x + 1, top + 8))),
            ('axe.mark', FLAT(head[0]), R(x + 6, top - 1, x + 6, top + 8))]

def great_axe(head=STEEL):
    x = 42
    return [('haft', WOOD, R(x - 1, 2, x + 1, 47)),
            ('axe', head, P((x - 4, 2), (x - 1, 2), (x - 1, 5), (x + 1, 5), (x + 1, 2), (x + 5, 2), (x + 7, 5),
                            (x + 7, 14), (x + 5, 17), (x + 1, 17), (x + 1, 14), (x - 1, 14), (x - 1, 17),
                            (x - 5, 17), (x - 7, 14), (x - 7, 5))),
            ('axe.mark', FLAT(head[0]), U(R(x - 5, 4, x - 5, 15), R(x + 5, 4, x + 5, 15)))]

def pick(head=IRON, x=41):
    return [('haft', WOOD, R(x - 1, 8, x + 1, 46)),
            ('pick', head, P((x - 5, 11), (x - 2, 6), (x + 2, 6), (x + 7, 11), (x + 7, 13), (x + 2, 9),
                             (x - 2, 9), (x - 5, 13)))]

def hammer(head=GUNMETAL, x=41):
    return [('haft', WOOD, R(x - 1, 10, x + 1, 46)),
            ('head', head, R(x - 4, 4, x + 5, 13)), ('head.mark', FLAT(head[0]), R(x - 3, 5, x + 4, 5)),
            ('head.rune', GOLD, R(x, 7, x + 1, 11))]

# ---- shields ------------------------------------------------------------------------------
def shield_round(m, boss=GOLD, cx=7, cy=31, r=7):
    return [('shield', m, O(cx - r, cy - r - 1, cx + r, cy + r + 1)),
            ('shield.boss', boss, O(cx - 2, cy - 2, cx + 2, cy + 2))]

def shield_back(m, boss=GOLD):  # slung on the back: a disc behind the body
    return [('shield', m, O(3, 12, 47, 48)), ('shield.boss', boss, O(21, 40, 29, 47))]

def shield_tall(m, boss=GOLD):
    return [('shield', m, P((0, 22), (13, 22), (13, 36), (7, 46), (0, 36))), ('shield.boss', boss, R(5, 28, 8, 32)),
            ('shield.mark', FLAT(m[2]), R(1, 23, 12, 23))]

def figure(armour, cloth, helm, beard, weapon, shield=(), back=False, trim=GOLD):
    parts = []
    if back:
        parts += list(shield)
    parts += list(weapon[:0])
    parts += legs(cloth if False else armour if False else DARKBROWN) if False else legs(cloth)
    parts += torso(armour, cloth, trim)
    parts += list(weapon)
    parts += hang_arms(armour, cloth)
    parts += shoulders(armour)
    if not back:
        parts += list(shield)
    parts += face() + list(helm) + list(beard)
    return parts

HEAD_GROUP = ('face', 'helm', 'beard')
def check(name, parts):
    head = set()
    for n, m, s in parts:
        if n.split('.')[0].startswith(HEAD_GROUP):
            head |= cells(s, 50, 50)
    halo = {(x + dx, y + dy) for x, y in head for dx in (-1, 0, 1) for dy in (-1, 0, 1)}
    bad = []
    for n, m, s in parts:
        b = n.split('.')[0]
        if b.startswith(HEAD_GROUP) or b in ('body', 'tabard', 'belt', 'legL', 'legR', 'bootL', 'bootR', 'shield') and b != 'shield':
            continue
        hit = cells(s, 50, 50) & halo
        if hit and b not in ('shoulderL', 'shoulderR'):
            bad.append((n, len(hit)))
    if bad:
        print('TOUCHES HEAD/BEARD:', name, bad)

def designs():
    S, B, G = STEEL, BRONZE, GREEN
    return [
        ('Open face, nose guard, shield on back',
         figure(B, CLOTH_BLACK, helm_open(B), beard_big(GREY_BEARD), axe(), shield_back(WOOD), back=True)),
        ('Great axe upright, bushy beard',
         figure(IRON, DW_BLUE, helm_round(IRON), beard_bushy(BROWN), great_axe())),
        ('Bare skullcap, white beard, pickaxe',
         figure(S, G, helm_cap(BROWN), beard_bushy(BEARD_WHITE), pick(), shield_round(BROWN, S))),
        ('Cone helm, side shield, axe',
         figure(S, DW_BLUE, helm_cone(S), beard_big(GREY_BEARD), axe(), shield_round(DW_BLUE, GOLD))),
        ('Classic: red beard, blue tabard',
         figure(S, DW_BLUE, helm_round(S), beard_big(BEARD_RED), axe(), shield_round(WOOD, S))),
        ('Crested ironbreaker, braids, hammer',
         figure(GUNMETAL, CLOTH_RED, helm_crest(GUNMETAL, CLOTH_RED), beard_braids(BEARD_RED), hammer(), shield_tall(GUNMETAL, GOLD))),
    ]

def regiment(im, scale=2):
    s = im.resize((50 * scale, 50 * scale), Image.NEAREST)
    out = Image.new('RGBA', (250 * scale, 150 * scale), (0x3b, 0x4a, 0x35, 255))
    for r in range(3):
        for c in range(5):
            out.alpha_composite(s, (c * 50 * scale, r * 50 * scale))
    return out

def main():
    ds = designs()
    ims = []
    for i, (cap, parts) in enumerate(ds, 1):
        check(cap, parts)
        ims.append(on_base((25, 25), parts, 200 + i))
    now = Image.open(os.path.join(PUB, 'tow', 'images', 'tow-dw-warrior.png')).convert('RGBA')
    cw, ch = 300 + 20 + 500 + 40, 300 + 50
    W = 2300
    sheet = Image.new('RGB', (W, 70 + 3 * ch + 40 + 24 + 500 + 20), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((20, 18), 'Dwarf warrior - FRONT-ON, 6 designs (nothing over the face or beard)', font=BIG, fill=(255, 255, 255))
    for i, ((cap, _), im) in enumerate(zip(ds, ims)):
        x, y = 20 + (i % 2) * cw, 70 + (i // 2) * ch
        d.text((x, y), '%d. %s' % (i + 1, cap), font=FONT, fill=(235, 235, 235))
        sheet.paste(im.resize((300, 300), Image.NEAREST).convert('RGB'), (x, y + 24))
        sheet.paste(regiment(im).convert('RGB'), (x + 320, y + 24))
    y0 = 70 + 3 * ch + 20
    d.text((20, y0), 'Design 5 as the board turns it (sprite.rotation = facing + PI/2): facing up / right / down / left, and NOW (top-down) for comparison',
           font=BIG, fill=(255, 220, 120))
    y0 += 40
    blk = regiment(ims[4])
    x = 20
    for lab, ang in (('facing UP', 0), ('facing RIGHT', -90), ('facing DOWN', 180), ('facing LEFT', 90)):
        r = blk.rotate(ang, expand=True)
        d.text((x, y0), lab, font=FONT, fill=(235, 235, 235))
        sheet.paste(r.convert('RGB'), (x, y0 + 24))
        x += r.width + 30
    d.text((x, y0), 'NOW (top-down)', font=FONT, fill=(255, 220, 120))
    sheet.paste(regiment(now).convert('RGB'), (x, y0 + 24))
    out = os.path.join(PUB, 'lab', 'previews', 'tow-dwarf-front-designs.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-dwarf-front-designs.png'))
    print(out, sheet.size)

if __name__ == '__main__':
    main()
