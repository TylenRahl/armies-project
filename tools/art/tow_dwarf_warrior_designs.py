"""13 redesigns of the Dwarf warrior (design 0 = the current one). Rule: nothing but the
torso (body, tabard, shoulders) may overlap the helm, head or beard; check() enforces it.
Writes previews/tow-dwarf-warrior-designs.png and a copy beside this file."""
import os
import shutil
from PIL import Image, ImageDraw, ImageFont
import tow_sprites as T
from tow_sprites import (R, O, L, P, U, M, FLAT, STEEL, GOLD, BRONZE, WOOD, DARK_WOOD, GUNMETAL,
                         SKIN, IVORY, LEATHER, CLOTH_RED, CLOTH_GREY, CLOTH_BLACK, DW_BLUE,
                         BEARD_RED, BEARD_WHITE, IRON, on_base, hand, arm, cells)

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, '..', 'public')
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
BIG = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
GREEN = [(0x6a, 0x9a, 0x58), (0x44, 0x6e, 0x36), (0x26, 0x44, 0x20)]
RED = [(0xd0, 0x4a, 0x3a), (0xa0, 0x2c, 0x22), (0x64, 0x16, 0x12)]
BLACK_BEARD = [(0x5a, 0x4a, 0x42), (0x3a, 0x2e, 0x28), (0x22, 0x1a, 0x16)]
GREY_BEARD = [(0xc8, 0xc8, 0xc4), (0x9a, 0x9a, 0x96), (0x62, 0x62, 0x60)]
BLOND = [(0xf8, 0xd8, 0x78), (0xd0, 0xa8, 0x44), (0x90, 0x70, 0x20)]
BROWN = [(0x9a, 0x62, 0x3c), (0x72, 0x46, 0x28), (0x4a, 0x2c, 0x18)]

# ---- helms (all inside x 16..34, y 14..32; horns reach x 10..40) ----------------------------
def helm_round(m, trim=GOLD):
    return [('helm', m, O(17, 15, 33, 31)), ('helm.band', trim, R(17, 22, 33, 23))]

def helm_cone(m, trim=GOLD):
    return [('helm', m, P((22, 15), (28, 15), (33, 20), (33, 26), (28, 31), (22, 31), (17, 26), (17, 20))),
            ('helm.rib', FLAT(m[2]), U(R(24, 15, 25, 31), R(17, 23, 33, 23))), ('helm.tip', trim, O(23, 21, 27, 25))]

def helm_horned(m, horn=IVORY):
    return [('helm.hornL', horn, P((18, 23), (13, 22), (10, 15), (15, 18), (18, 19))),
            ('helm.hornR', horn, P((32, 23), (37, 22), (40, 15), (35, 18), (32, 19))),
            ('helm', m, O(17, 15, 33, 31)), ('helm.band', GOLD, R(17, 22, 33, 23))]

def helm_crest(m, crest=RED):
    return [('helm', m, O(17, 15, 33, 31)), ('helm.crest', crest, R(23, 12, 27, 32))]

def helm_open(m):
    return [('helm.cheekL', SKIN, R(16, 19, 18, 25)), ('helm.cheekR', SKIN, R(32, 19, 34, 25)),
            ('helm', m, O(17, 18, 33, 32)), ('helm.guard', m, R(23, 12, 27, 22)),
            ('helm.brow', GOLD, R(17, 19, 33, 20))]

def helm_square(m):
    return [('helm', m, R(16, 14, 34, 31)), ('helm.slit', FLAT(m[2]), R(18, 17, 32, 18)),
            ('helm.rib', FLAT(m[2]), R(24, 19, 25, 31))]

def helm_winged(m, wing=CLOTH_GREY[0:3]):
    w = IVORY
    return [('helm.wingL', w, P((18, 22), (9, 24), (6, 16), (11, 17), (18, 18))),
            ('helm.wingR', w, P((32, 22), (41, 24), (44, 16), (39, 17), (32, 18))),
            ('helm', m, O(17, 15, 33, 31)), ('helm.gem', GOLD, O(23, 16, 27, 20))]

def helm_ball(m):
    return [('helm', m, P((20, 16), (30, 16), (33, 22), (33, 28), (28, 31), (22, 31), (17, 28), (17, 22))),
            ('helm.ball', GOLD, O(22, 21, 28, 27))]

def helm_pot(m):
    return [('helm.brim', m, O(15, 13, 35, 33)), ('helm', GOLD, O(19, 17, 31, 29)), ('helm.top', m, O(23, 21, 27, 25))]

def helm_coif(m):  # bare skullcap, hair-coloured bare head
    return [('helm', m, O(18, 16, 32, 30)), ('helm.knot', GOLD, O(23, 20, 27, 24))]

# ---- beards (drawn on top of the helm, spilling forward, x 13..37, y 0..17) ----------------
def beard_forked(m):
    return [('beard', m, P((17, 17), (33, 17), (32, 6), (29, 1), (26, 8), (24, 8), (21, 1), (18, 6))),
            ('beard.mark', FLAT(m[2]), U(R(22, 9, 22, 15), R(28, 9, 28, 15)))]

def beard_fan(m):
    return [('beard', m, P((15, 17), (35, 17), (37, 9), (31, 2), (25, 0), (19, 2), (13, 9))),
            ('beard.mark', FLAT(m[2]), U(R(19, 5, 19, 14), R(25, 3, 25, 14), R(31, 5, 31, 14)))]

def beard_braids(m, tie=GOLD):
    return [('beard', m, P((18, 17), (32, 17), (31, 8), (25, 6), (19, 8))),
            ('beard.braidL', m, R(18, 1, 22, 12)), ('beard.braidR', m, R(28, 1, 32, 12)),
            ('beard.tieL', tie, R(18, 3, 22, 4)), ('beard.tieR', tie, R(28, 3, 32, 4)),
            ('beard.mark', FLAT(m[2]), U(R(20, 6, 20, 11), R(30, 6, 30, 11)))]

def beard_long(m):
    return [('beard', m, P((19, 17), (31, 17), (30, 5), (28, 0), (26, 7), (24, 7), (22, 0), (20, 5))),
            ('beard.mark', FLAT(m[2]), U(R(22, 8, 22, 15), R(28, 8, 28, 15)))]

def beard_blunt(m):
    return [('beard', m, R(17, 3, 33, 17)), ('beard.mark', FLAT(m[2]), U(R(21, 5, 21, 15), R(25, 5, 25, 15), R(29, 5, 29, 15))),
            ('beard.band', GOLD, R(17, 4, 33, 5))]

def beard_single(m):
    return [('beard', m, P((16, 17), (34, 17), (31, 9), (28, 6), (22, 6), (19, 9))),
            ('beard.braid', m, R(23, 0, 27, 8)), ('beard.ring', GOLD, R(23, 2, 27, 3)),
            ('beard.mark', FLAT(m[2]), U(R(24, 3, 24, 7), R(26, 3, 26, 7)))]

def beard_bushy(m):
    return [('beard', m, U(O(14, 8, 26, 19), O(24, 8, 36, 19), O(18, 1, 32, 14))),
            ('beard.mark', FLAT(m[2]), U(R(20, 6, 20, 12), R(25, 4, 25, 11), R(30, 6, 30, 12)))]

# ---- weapons (all right of x 38 or left of x 12 or below the helm) -------------------------
def axe_ahead(cloth, x=40, head=STEEL, haft=WOOD):
    return [arm('armR', 37, 26, x, 24, cloth), ('haft', haft, R(x - 1, 4, x + 1, 27)),
            ('axe', head, P((x + 1, 5), (x + 8, 1), (x + 9, 11), (x + 1, 10))),
            ('axe.mark', FLAT(head[0]), R(x + 7, 2, x + 7, 10)), hand('handR', x, 24)]

def axe_shoulder(cloth, head=STEEL):  # haft up over the right shoulder, head behind it
    return [arm('armR', 37, 26, 41, 30, cloth), ('haft', WOOD, L(40, 22, 45, 45, 3)),
            ('axe', head, P((42, 40), (49, 38), (49, 49), (41, 47))), hand('handR', 41, 29)]

def hammer_side(cloth, head=GUNMETAL):
    return [arm('armR', 37, 26, 42, 25, cloth), ('haft', WOOD, R(41, 8, 43, 30)),
            ('head', head, R(40, 1, 49, 10)), ('head.mark', FLAT(head[0]), R(41, 2, 48, 2)),
            hand('handR', 42, 25)]

def axe_low(cloth, head=STEEL):  # held across the belly, below the helm
    return [arm('armL', 12, 28, 14, 37, cloth), arm('armR', 38, 28, 35, 37, cloth),
            ('haft', WOOD, R(4, 36, 44, 38)),
            ('axe', head, P((40, 31), (47, 33), (47, 43), (40, 42))), hand('handL', 14, 37), hand('handR', 35, 37)]

def pick_down(cloth, head=IRON):
    return [arm('armR', 37, 26, 43, 28, cloth), ('haft', WOOD, R(42, 6, 44, 34)),
            ('pick', head, P((39, 8), (48, 5), (48, 8), (41, 11))), hand('handR', 43, 28)]

def axes_pair(cloth, head=STEEL):
    return [arm('armR', 37, 26, 41, 24, cloth), ('hR', WOOD, R(40, 6, 42, 27)),
            ('axeR', head, P((42, 7), (48, 4), (48, 13), (42, 12))), hand('handR', 41, 24),
            arm('armL', 13, 26, 9, 24, cloth), ('hL', WOOD, R(8, 6, 10, 27)),
            ('axeL', head, P((8, 7), (2, 4), (2, 13), (8, 12))), hand('handL', 9, 24)]

def great_axe(cloth, head=STEEL):  # two hands, haft slanting forward on the right
    return [arm('armR', 37, 26, 42, 26, cloth), arm('armL', 36, 31, 41, 33, cloth),
            ('haft', WOOD, L(41, 40, 43, 6, 3)),
            ('axe', head, P((40, 3), (49, 1), (49, 13), (40, 11))), hand('handR', 42, 26), hand('handL', 41, 33)]

def hammer_shoulder(cloth, head=GUNMETAL):
    return [arm('armR', 37, 26, 41, 29, cloth), ('haft', WOOD, L(41, 26, 43, 40, 3)),
            ('head', head, R(37, 40, 48, 49)), hand('handR', 41, 28)]

def axe_cocked(cloth, head=STEEL, top=18):  # held out right, head pointing back past the hip
    return [arm('armR', 37, 26, 42, 28, cloth), ('haft', WOOD, R(41, top, 43, 46)),
            ('axe', head, P((43, 38), (49, 36), (49, 47), (43, 46))), hand('handR', 42, 28)]

# ---- shields (left, x <= 14) ----------------------------------------------------------------
def shield_round(m, boss=GOLD, y=16):
    return [('shield', m, O(1, y, 14, y + 15)), ('shield.boss', boss, O(5, y + 5, 10, y + 10))]

def shield_square(m, boss=GOLD):
    return [('shield', m, R(0, 15, 12, 33)), ('shield.rim', boss, R(0, 15, 12, 16)), ('shield.boss', boss, R(5, 22, 9, 26))]

def shield_tower(m, boss=GOLD):
    return [('shield', m, P((1, 5), (13, 5), (13, 30), (7, 38), (1, 30))), ('shield.boss', boss, R(5, 16, 9, 20))]

def shield_back(m, boss=GOLD):  # slung on the back: only the lower part shows behind the body
    return [('shield', m, O(10, 36, 40, 50)), ('shield.boss', boss, O(22, 43, 28, 48))]

def shield_forward(m, boss=GOLD):  # held out ahead of the left shoulder
    return [('shield', m, O(0, 3, 12, 18)), ('shield.boss', boss, O(4, 7, 8, 11))]

# ---- the whole dwarf --------------------------------------------------------------------------
def warrior(armour, cloth, helm, beard, weapon, shield=(), pauldron='round', cape=None, tab=GOLD):
    parts = []
    if cape:
        parts.append(('cape', cape, P((14, 34), (36, 34), (40, 49), (10, 49))))
    parts += list(shield) if shield and shield[0][0] == 'shield' and shield[0][2][0] == 'o' and shield[0][2][1][1] == 36 else []
    parts += [('body', armour, O(9, 19, 41, 40)), ('tabard', cloth, R(19, 21, 31, 40)),
              ('tabard.mark', FLAT(tab[0]), R(24, 23, 25, 38))]
    if pauldron == 'round':
        parts += [('shoulderL', armour, O(6, 19, 18, 31)), ('shoulderR', armour, O(32, 19, 44, 31))]
    elif pauldron == 'square':
        parts += [('shoulderL', armour, R(5, 20, 17, 31)), ('shoulderR', armour, R(33, 20, 45, 31)),
                  ('shoulderL.rim', tab, R(5, 20, 17, 21)), ('shoulderR.rim', tab, R(33, 20, 45, 21))]
    elif pauldron == 'big':
        parts += [('shoulderL', armour, O(3, 18, 19, 34)), ('shoulderR', armour, O(31, 18, 47, 34)),
                  ('shoulderL.stud', tab, O(9, 24, 13, 28)), ('shoulderR.stud', tab, O(37, 24, 41, 28))]
    if shield and not (shield[0][0] == 'shield' and shield[0][2][0] == 'o' and shield[0][2][1][1] == 36):
        parts += list(shield)
    parts += list(weapon)
    parts += list(helm) + list(beard)
    return parts

HEAD_GROUP = ('helm', 'beard')
TORSO = ('body', 'tabard', 'shoulder', 'cape')

def check(name, parts):
    head, bad = set(), []
    for n, m, s in parts:
        if n.split('.')[0].startswith(HEAD_GROUP):
            head |= cells(s, 50, 50)
    halo = {(x + dx, y + dy) for x, y in head for dx in (-1, 0, 1) for dy in (-1, 0, 1)}
    for n, m, s in parts:
        base = n.split('.')[0]
        if base.startswith(HEAD_GROUP) or base.startswith(TORSO):
            continue
        hit = cells(s, 50, 50) & halo
        if hit:
            bad.append((n, len(hit)))
    if bad:
        print('TOUCHES HEAD:', name, bad)
    return not bad

def designs():
    S, B, G = STEEL, BRONZE, GREEN
    return [
        ('Round helm, forked beard, axe ahead of shoulder', warrior(S, DW_BLUE, helm_round(S), beard_forked(BEARD_RED), axe_ahead(DW_BLUE), shield_round(WOOD))),
        ('Spiked cone helm, broad fan beard, hammer', warrior(B, RED, helm_cone(B), beard_fan(BEARD_WHITE), hammer_side(RED), shield_square(RED))),
        ('Horned helm, twin braids, axe on shoulder', warrior(IRON, G, helm_horned(IRON), beard_braids(BLOND), axe_shoulder(G), shield_round(G, GOLD, 26))),
        ('Crest ridge, forked long beard, axe low across belly', warrior(S, DW_BLUE, helm_crest(S), beard_long(BEARD_WHITE), axe_low(DW_BLUE), (), tab=GOLD)),
        ('Open face, nose guard, shield on back', warrior(B, CLOTH_BLACK, helm_open(B), beard_fan(GREY_BEARD), pick_down(CLOTH_BLACK), shield_back(WOOD))),
        ('Square helm and pauldrons, blunt beard, tower shield', warrior(GUNMETAL, DW_BLUE, helm_square(GUNMETAL), beard_blunt(GREY_BEARD), axe_ahead(DW_BLUE, 41, STEEL), shield_tower(GUNMETAL), 'square')),
        ('Ball-top helm, single braid, twin hand axes', warrior(S, RED, helm_ball(S), beard_single(BLOND), axes_pair(RED), (), 'round', tab=GOLD)),
        ('Great axe slanting ahead, bushy beard, no shield', warrior(IRON, DW_BLUE, helm_round(IRON), beard_bushy(BROWN), great_axe(DW_BLUE))),
        ('Bare skullcap, white beard, pickaxe, round shield', warrior(S, G, helm_coif(BROWN), beard_bushy(BEARD_WHITE), pick_down(G), shield_round(BROWN, S))),
        ('Pot helm with brim, forked beard, hammer on shoulder', warrior(B, DW_BLUE, helm_pot(B), beard_forked(BLACK_BEARD), hammer_shoulder(DW_BLUE), shield_square(B, GOLD))),
        ('Big spiked pauldrons, crest, axe cocked back', warrior(GUNMETAL, RED, helm_crest(GUNMETAL, GOLD), beard_braids(BEARD_RED, S), axe_cocked(RED), shield_round(RED, GOLD, 17), 'big')),
        ('Shield held forward, cone helm, axe back', warrior(S, DW_BLUE, helm_cone(S), beard_forked(GREY_BEARD), axe_cocked(DW_BLUE), shield_forward(DW_BLUE))),
        ('Gold trim, cloak, winged helm, axe at hip', warrior(GOLD, DW_BLUE, helm_winged(GOLD), beard_long(BEARD_RED), axe_cocked(DW_BLUE, GOLD, 27), shield_round(GOLD, S, 26), 'round', cape=DW_BLUE, tab=S)),
    ]

def picture(parts, seed):
    return on_base((25, 25), parts, seed)

def regiment(im):
    im2 = im.resize((100, 100), Image.NEAREST)
    out = Image.new('RGBA', (500, 300), (0x3b, 0x4a, 0x35, 255))
    for r in range(3):
        for c in range(5):
            out.alpha_composite(im2, (c * 100, r * 100))
    return out

def main():
    items = [('NOW — the current warrior, for comparison',
              Image.open(os.path.join(PUB, 'tow', 'images', 'tow-dw-warrior.png')).convert('RGBA'))]
    for i, (cap, parts) in enumerate(designs(), 1):
        check(cap, parts)
        items.append((cap, picture(parts, 100 + i)))
    cw, ch = 300 + 20 + 500 + 30, 300 + 50
    cols, rows = 2, (len(items) + 1) // 2
    sheet = Image.new('RGB', (cols * cw + 20, 70 + rows * ch), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((20, 18), 'Dwarf warrior — 13 redesigns (nothing over the head, face or beard)', font=BIG, fill=(255, 255, 255))
    for i, (cap, im) in enumerate(items):
        x, y = 20 + (i % cols) * cw, 70 + (i // cols) * ch
        label = cap if i == 0 else '%d. %s' % (i, cap)
        d.text((x, y), label, font=FONT, fill=(255, 220, 120) if i == 0 else (235, 235, 235))
        sheet.paste(im.resize((300, 300), Image.NEAREST).convert('RGB'), (x, y + 24))
        sheet.paste(regiment(im).convert('RGB'), (x + 320, y + 24))
    out = os.path.join(PUB, 'lab', 'previews', 'tow-dwarf-warrior-designs.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-dwarf-warrior-designs.png'))
    print(out, sheet.size)

if __name__ == '__main__':
    main()
