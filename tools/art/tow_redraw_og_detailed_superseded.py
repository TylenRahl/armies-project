# THE EARLIER EDITION, ORC & GOBLIN TRIBES REDRAWN. Same house style as tow_sprites.py
# (top-down, facing up, 1px dark outline, three tones per material), with more character: jutting
# jaws and tusks, heavy spiked pauldrons, scrap-iron plates, notched choppas, pointed Night Goblin
# hoods with glowing eyes, cave beasts that are mostly mouth, animals that read as animals.
# Preview: python3 tools/art/tow_redraw.py sheet og
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_sprites as T
from tow_sprites import (R, O, L, P, PX, U, C, M, FLAT, draw, on_base, hand, flag, shifted, moved,
                         ORC, BOSS_ORC, GOBBO, RAG, YELLOW, IRON, BLACK_IRON, CHOPPA, ROBE, TUNIC, WOLF,
                         WOLF_DARK, BOAR, BRISTLE, SNOUT, TROLL, STONE, EYE, CAVE BEAST, GUM, MOON, IVORY, LEATHER,
                         WOOD, DARK_WOOD, HIDE, GOLD, BRASS, CLOTH_BLACK, CLOTH_RED, OUTLINE, HAIR, SKIN,
                         WYVERN, WYVERN_WING, GUNMETAL, BRONZE, POWDER, STEEL, MANE, CLOTH_WHITE)
from PIL import Image

BLACK_SKIN = [(0x7c, 0x9c, 0x4c), (0x54, 0x74, 0x2e), (0x34, 0x4c, 0x1c)]      # Black Orcs: darker, greyer green
IRON_L = [(0xc4, 0xb4, 0x98), (0x8e, 0x7e, 0x66), (0x52, 0x46, 0x36)]          # brighter scrap iron
DARKWAR = [(0x6c, 0x70, 0x7c), (0x44, 0x46, 0x50), (0x26, 0x28, 0x30)]         # Black Orc plate, lighter lit
BONE = IVORY
YEL = FLAT(YELLOW[0])
GLOW = FLAT((0xff, 0xe0, 0x30))
PAINT_RED = FLAT(RAG[0])


def sh(parts, dx, dy):
    return moved(parts, dx, dy)


def sfx(parts, suffix):
    """Rename every part so two copies of a kit can share a canvas."""
    return [(n + suffix if '.' not in n else n.split('.')[0] + suffix + '.' + n.split('.', 1)[1], m, s) for n, m, s in parts]


# ================= ORCS =================
def orc_head(cx=25, cy=19, skin=ORC, gear=None, wide=0, name='h'):
    """From above, facing up: pointed ears, a skull under its headgear, a heavy jutting jaw at the
    front with two curved tusks, a scowling brow over little red eyes. gear: None, 'cap', 'helm',
    'horned', 'rag', 'crest'."""
    w = wide
    p = [(name + 'earL', skin, P((cx - 6 - w, cy), (cx - 14 - w, cy - 6), (cx - 11 - w, cy + 2), (cx - 6 - w, cy + 4))),
         (name + 'earR', skin, P((cx + 6 + w, cy), (cx + 14 + w, cy - 6), (cx + 11 + w, cy + 2), (cx + 6 + w, cy + 4))),
         (name + 'ear.mark', FLAT(skin[2]), PX((cx - 10 - w, cy - 2), (cx + 10 + w, cy - 2))),
         (name, skin, O(cx - 9 - w, cy - 7, cx + 9 + w, cy + 10)),
         (name + '.jaw', skin, O(cx - 8 - w, cy - 13, cx + 8 + w, cy - 3)),
         (name + '.mouth', FLAT(skin[2]), R(cx - 5 - w, cy - 8, cx + 5 + w, cy - 8)),
         (name + '.tooth', FLAT(IVORY[0]), PX((cx - 3, cy - 9), (cx - 1, cy - 9), (cx + 1, cy - 9), (cx + 3, cy - 9))),
         (name + 'tusks', IVORY, U(P((cx - 7 - w, cy - 7), (cx - 9 - w, cy - 14), (cx - 5 - w, cy - 11), (cx - 4 - w, cy - 7)),
                                    P((cx + 7 + w, cy - 7), (cx + 9 + w, cy - 14), (cx + 5 + w, cy - 11), (cx + 4 + w, cy - 7)))),
         (name + '.nose', FLAT(skin[2]), PX((cx - 1, cy - 11), (cx, cy - 11))),
         (name + '.brow', FLAT(skin[2]), R(cx - 6 - w, cy - 6, cx + 5 + w, cy - 6)),
         (name + '.eye', EYE, R(cx - 4 - w // 2, cy - 5, cx - 3 - w // 2, cy - 5)),
         (name + '.eye2', EYE, R(cx + 3 + w // 2, cy - 5, cx + 4 + w // 2, cy - 5))]
    if gear == 'cap':
        p += [(name + 'cap', IRON_L, P((cx - 8 - w, cy - 1), (cx - 4, cy - 3), (cx + 4, cy - 3), (cx + 8 + w, cy - 1), (cx + 8 + w, cy + 5), (cx + 5, cy + 8), (cx - 5, cy + 8), (cx - 8 - w, cy + 5))),
              (name + 'cap.mark', FLAT(IRON[2]), U(R(cx - 1, cy - 2, cx, cy + 7), R(cx - 7 - w, cy + 2, cx - 2, cy + 2), R(cx + 1, cy + 2, cx + 6 + w, cy + 2))),
              (name + 'cap.rivet', FLAT((0xff, 0xf4, 0xd8)), PX((cx - 5, cy - 1), (cx + 4, cy - 1), (cx - 4, cy + 5), (cx + 3, cy + 5)))]
    elif gear == 'helm':
        p += [(name + 'cap', DARKWAR, O(cx - 8 - w, cy - 3, cx + 8 + w, cy + 8)),
              (name + 'cap.mark', FLAT(DARKWAR[2]), R(cx - 1, cy - 3, cx, cy + 8)),
              (name + 'cap.rivet', FLAT(DARKWAR[0]), PX((cx - 5, cy + 1), (cx + 4, cy + 1), (cx - 4, cy + 5), (cx + 3, cy + 5))),
              (name + 'brow', DARKWAR, R(cx - 7 - w, cy - 4, cx + 6 + w, cy - 3))]
    elif gear == 'horned':
        p += [(name + 'horns', BONE, U(P((cx - 7 - w, cy + 1), (cx - 17 - w, cy - 3), (cx - 17 - w, cy - 9), (cx - 13 - w, cy - 5), (cx - 6 - w, cy - 3)),
                                        P((cx + 7 + w, cy + 1), (cx + 17 + w, cy - 3), (cx + 17 + w, cy - 9), (cx + 13 + w, cy - 5), (cx + 6 + w, cy - 3)))),
              (name + 'cap', DARKWAR, O(cx - 8 - w, cy - 3, cx + 8 + w, cy + 8)),
              (name + 'cap.mark', FLAT(DARKWAR[2]), R(cx - 1, cy - 3, cx, cy + 8)),
              (name + 'cap.rivet', FLAT(DARKWAR[0]), PX((cx - 5, cy + 1), (cx + 4, cy + 1), (cx - 4, cy + 5), (cx + 3, cy + 5))),
              (name + 'brow', DARKWAR, R(cx - 7 - w, cy - 4, cx + 6 + w, cy - 3))]
    elif gear == 'rag':
        p += [(name + 'rag', RAG, O(cx - 8 - w, cy - 2, cx + 8 + w, cy + 7)),
              (name + 'rag.check', FLAT(YELLOW[1]), PX((cx - 5, cy + 1), (cx - 2, cy + 1), (cx + 1, cy + 1), (cx + 4, cy + 1), (cx - 3, cy + 4), (cx, cy + 4), (cx + 3, cy + 4))),
              (name + 'knot', RAG, P((cx + 5 + w, cy + 5), (cx + 11 + w, cy + 10), (cx + 8 + w, cy + 12), (cx + 3 + w, cy + 7)))]
    elif gear == 'crest':
        p += [(name + 'cap', IRON, O(cx - 8 - w, cy - 2, cx + 8 + w, cy + 9)),
              (name + 'crest', RAG, P((cx - 2, cy - 2), (cx + 1, cy - 2), (cx + 2, cy + 6), (cx + 1, cy + 12), (cx - 2, cy + 12), (cx - 3, cy + 6)))]
    return p


def orc_arm(x0, y0, x1, y1, skin=ORC, name='arm', w=7):
    return [(name, skin, L(x0, y0, x1, y1, w)),
            (name + 'br', LEATHER, L(x0 + (x1 - x0) * 2 // 3, y0 + (y1 - y0) * 2 // 3, x1, y1, w - 1))]


def orc_fist(x, y, skin=ORC, name='fist', r=3):
    return (name, skin, O(x - r, y - r, x + r - 1, y + r - 1))


def pauldron(side, cx=25, plate=BLACK_IRON, spikes=True, wide=0, top=24, name='pauld'):
    """A crude shoulder plate with rivets and a spike out of it."""
    n = name + ('L' if side < 0 else 'R')
    x0, x1 = (cx - 21 - wide, cx - 10) if side < 0 else (cx + 10, cx + 21 + wide)
    ox = x0 if side < 0 else x1
    mid = (x0 + x1) // 2
    p = []
    if spikes:
        p.append((n + 'spike', IRON_L, P((ox, top + 1), (ox + side * 5, top - 5), (ox + side * 1, top + 6))))
    p += [(n, plate, O(x0, top, x1, top + 12)),
          (n + '.mark', FLAT(plate[2]), L(x0 + 2, top + 10, x1 - 2, top + 10)),
          (n + '.rivet', FLAT(plate[0]), PX((mid - 2, top + 3), (mid + 2, top + 3), (mid, top + 7)))]
    return p


def orc_torso(skin=ORC, cx=25, armour=IRON, wide=0, loin=True):
    p = []
    if loin:
        p += [('boots', LEATHER, U(O(cx - 11, 41, cx - 3, 49), O(cx + 2, 41, cx + 10, 49))),
              ('loin', RAG, P((cx - 9, 38), (cx + 9, 38), (cx + 10, 47), (cx + 4, 45), (cx, 49), (cx - 4, 45), (cx - 10, 47))),
              ('loin.check', FLAT(YELLOW[1]), PX((cx - 6, 42), (cx - 3, 44), (cx + 2, 42), (cx + 5, 44)))]
    p += [('torso', skin, O(cx - 14 - wide, 26, cx + 14 + wide, 44)),
          ('vest', armour, P((cx - 9, 31), (cx + 9, 31), (cx + 11, 38), (cx + 8, 42), (cx - 8, 42), (cx - 11, 38))),
          ('vest.mark', FLAT(armour[2]), U(L(cx - 10, 35, cx + 10, 35), R(cx, 32, cx, 41))),
          ('vest.rivet', FLAT(armour[0]), PX((cx - 7, 33), (cx + 6, 33), (cx - 8, 37), (cx + 7, 37), (cx - 4, 40), (cx + 3, 40))),
          ('belt', LEATHER, R(cx - 13 - wide, 39, cx + 13 + wide, 41)),
          ('belt.buckle', FLAT(YELLOW[0]), R(cx - 2, 39, cx + 1, 41))]
    return p


def round_shield(cx, cy, rx=6, ry=10, colour=RAG):
    e = O(cx - rx + 1, cy - ry + 1, cx + rx - 1, cy + ry - 1)
    return [('shield', WOOD, O(cx - rx, cy - ry, cx + rx, cy + ry)),
            ('shield.paint', FLAT(colour[1]), C(e, cx - rx, cy - ry, cx, cy)),
            ('shield.paint2', FLAT(colour[1]), C(e, cx, cy, cx + rx, cy + ry)),
            ('shield.check', FLAT(YELLOW[1]), C(e, cx, cy - ry, cx + rx, cy)),
            ('shield.check2', FLAT(YELLOW[1]), C(e, cx - rx, cy, cx, cy + ry)),
            ('shield.rim', FLAT(IRON[2]), M(O(cx - rx, cy - ry, cx + rx, cy + ry), e)),
            ('shield.boss', IRON_L, O(cx - 2, cy - 2, cx + 1, cy + 2))]


def choppa(x, y, big=0, name='chop'):
    """A notched cleaver, point-up in the fist at (x, y), leaning out: wide, thick, toothed."""
    b = big
    t = y - 20 - b * 3
    return [(name + 'haft', LEATHER, R(x - 1, y - 7, x, y + 5)),
            (name + 'pommel', IRON_L, O(x - 2, y + 4, x + 1, y + 7)),
            (name, CHOPPA, P((x - 2, y - 7), (x - 2, t + 7), (x + 1, t + 2), (x + 5 + b, t), (x + 8 + b, t + 4), (x + 7 + b, y - 10), (x + 2, y - 7))),
            (name + '.mark', FLAT(CHOPPA[2]), U(L(x - 1, y - 9, x - 1, t + 8), L(x + 6 + b, y - 11, x + 7 + b, t + 6))),
            (name + '.edge', FLAT((0xff, 0xff, 0xf4)), L(x + 5 + b, t + 1, x + 8 + b, t + 4)),
            (name + '.gash', FLAT(OUTLINE), PX((x + 8 + b, t + 8), (x + 7 + b, t + 9), (x + 8 + b, t + 12), (x + 7 + b, t + 13), (x + 3, t + 9), (x + 4, t + 12)))]


def orc(role='', skin=ORC, armour=IRON, gear=None, wide=0, boss=False, loin=True):
    cx = 25
    p = orc_torso(skin, cx, armour, wide, loin)
    p += pauldron(-1, cx, wide=wide) + pauldron(1, cx, wide=wide)
    if role == 'standard':
        p += orc_arm(7, 28, 8, 20, skin, 'armL') + round_shield(6, 12, 5, 9) + [orc_fist(8, 20, skin, 'fistL')]
        p += orc_arm(42, 28, 39, 16, skin, 'armR')
        p += orc_head(cx, 19, skin, gear, wide)
        p += flag(38, 2, 49, 36, CLOTH_BLACK, None, None, ragged=True)
        p += [('flag.eye', FLAT(YELLOW[0]), PX((43, 11), (46, 11))), ('flag.skull', BONE, R(43, 14, 46, 17)),
              ('flag.t', FLAT(RAG[0]), PX((41, 6), (44, 7), (47, 6), (42, 24), (45, 26), (48, 24), (43, 30))),
              orc_fist(39, 16, skin, 'fistR'), ('banspike', BONE, P((37, 0), (39, 0), (38, -3)))]
        return p
    if role == 'musician':
        p += [('drum', LEATHER, O(2, 4, 25, 26)), ('drum.skin', HIDE, O(5, 7, 22, 23)),
              ('drum.mark', FLAT(RAG[1]), U(L(6, 15, 21, 15, 2), L(13, 8, 13, 22, 2))),
              ('drum.rim', FLAT(IRON[2]), PX((3, 15), (24, 15), (13, 5), (13, 25), (6, 8), (21, 8), (6, 22), (21, 22))),
              ('drum.rivet', FLAT(IRON_L[0]), PX((4, 15), (23, 15), (13, 6), (13, 24)))]
        p += orc_arm(9, 28, 11, 17, skin, 'armL') + orc_arm(41, 28, 28, 17, skin, 'armR')
        p += orc_head(cx, 19, skin, gear, wide)
        p += [('stickL', BONE, L(11, 17, 12, 8, 2)), orc_fist(11, 17, skin, 'fistL'),
              ('stickR', BONE, L(28, 17, 19, 10, 2)), orc_fist(28, 17, skin, 'fistR')]
        return p
    p += orc_arm(7, 28, 8, 22, skin, 'armL') + round_shield(7, 14, 6, 11) + [orc_fist(8, 22, skin, 'fistL')]
    p += orc_arm(40, 29, 39, 24, skin, 'armR')
    p += orc_head(cx, 19, skin, gear, wide)
    p += choppa(39, 24, 1 if boss else 0) + [orc_fist(39, 24, skin, 'fistR')]
    return p


def sprite_orc(role='', **kw):
    return lambda: on_base((25, 25), orc(role, **kw), 11)


def orc_archer():
    cx = 25
    p = orc_torso(ORC, cx, LEATHER)
    p += [('quiver', LEATHER, P((30, 33), (37, 33), (39, 48), (33, 49))), ('quiver.rim', FLAT(IRON[2]), R(30, 33, 37, 34)),
          ('quiver.fl', FLAT(RAG[0]), PX((32, 31), (34, 30), (36, 31), (33, 32), (35, 32)))]
    p += pauldron(-1, cx, LEATHER, False) + pauldron(1, cx, LEATHER, False)
    p += orc_arm(9, 28, 12, 14, ORC, 'armL') + orc_arm(40, 29, 27, 21, ORC, 'armR')
    p += orc_head(cx, 19, ORC, 'rag')
    p += [('bow', WOOD, U(L(2, 22, 3, 12, 3), L(3, 12, 8, 5, 3), L(8, 5, 15, 2, 3), L(15, 2, 21, 4, 3))),
          ('bowstring', FLAT(HIDE[2]), L(2, 22, 19, 24)),
          ('arrow', WOOD, R(19, 4, 19, 24)), ('arrow.tip', CHOPPA, P((18, 4), (20, 4), (19, 0))),
          ('arrow.fl', FLAT(RAG[0]), PX((18, 23), (20, 23), (18, 24), (20, 24))),
          orc_fist(12, 12, ORC, 'fistL'), orc_fist(19, 24, ORC, 'fistR')]
    return on_base((25, 25), p, 12)



def cape(cx=25, wide=0, colour=RAG, trim=True):
    return [('cape', colour, P((cx - 15 - wide, 28), (cx + 15 + wide, 28), (cx + 19 + wide, 49), (cx + 6, 49), (cx, 46), (cx - 6, 49), (cx - 19 - wide, 49))),
            ('cape.mark', FLAT(colour[2]), U(L(cx - 8, 34, cx - 11, 47), L(cx + 8, 34, cx + 11, 47), L(cx, 36, cx, 45))),
            ('cape.check', FLAT(YELLOW[1]), PX((cx - 14 - wide, 46), (cx - 12 - wide, 48), (cx + 13 + wide, 46), (cx + 11 + wide, 48)))]


def warboss_parts(cape_on=True):
    cx = 25
    sk = BOSS_ORC
    p = (cape(cx, 3) if cape_on else []) + orc_torso(sk, cx, BLACK_IRON, 3, loin=False)
    p += pauldron(-1, cx, DARKWAR, True, 3) + pauldron(1, cx, DARKWAR, True, 3)
    p += [('gold', GOLD, U(L(cx - 12, 36, cx + 12, 36)))]
    p += orc_arm(5, 28, 7, 21, sk, 'armL') + [('fistL', sk, O(4, 18, 10, 24))]
    p += [('bash', IRON_L, U(P((2, 20), (-1, 14), (3, 15)), P((8, 17), (10, 10), (11, 16))))]
    p += orc_arm(41, 28, 40, 23, sk, 'armR', 8)
    p += orc_head(cx, 19, sk, 'horned', 3)
    p += choppa(40, 25, 3) + [orc_fist(40, 25, sk, 'fistR', 4)]
    return p


def warboss():
    return on_base((25, 25), warboss_parts(), 21)


def bigboss_bsb():
    cx = 25
    sk = BOSS_ORC
    p = cape(cx, 2, CLOTH_BLACK) + orc_torso(sk, cx, BLACK_IRON, 2, loin=False)
    p += pauldron(-1, cx, DARKWAR, True, 2) + pauldron(1, cx, DARKWAR, True, 2)
    p += orc_arm(7, 28, 8, 21, sk, 'armL') + choppa(8, 22, 0, 'chopL') + [orc_fist(8, 22, sk, 'fistL')]
    p += orc_arm(42, 28, 35, 15, sk, 'armR')
    p += orc_head(cx, 19, sk, 'helm', 2)
    p += flag(33, 1, 49, 44, CLOTH_BLACK, None, None, ragged=True)
    p += [('flag.fill', FLAT(RAG[0]), U(*[R(x, y, x + 2, y + 2) for y in range(4, 41, 6) for x in ((38, 44) if (y // 6) % 2 else (41, 47))])),
          ('flag.fill2', FLAT(YELLOW[1]), U(*[R(x, y, x + 1, y + 1) for y in range(7, 41, 6) for x in ((39, 45) if (y // 6) % 2 else (42, 48))])),
          ('trophy', BONE, O(34, 20, 40, 26)), ('trophy.eye', FLAT(OUTLINE), PX((35, 22), (38, 22))),
          orc_fist(35, 15, sk, 'fistR')]
    p += [('skullpole', BONE, P((32, 0), (34, 0), (33, -3)))]
    return on_base((25, 25), p, 22)


def weirdboy():
    cx = 25
    p = [('robe', TUNIC, P((cx - 14, 28), (cx + 14, 28), (cx + 17, 48), (cx - 17, 48))),
         ('robe.mark', FLAT(TUNIC[2]), U(L(cx - 8, 32, cx - 10, 47), L(cx + 8, 32, cx + 10, 47))),
         ('robe.check', FLAT(YELLOW[1]), PX((cx - 14, 45), (cx - 11, 47), (cx + 13, 45), (cx + 10, 47))),
         ('torso', ORC, O(cx - 13, 24, cx + 13, 42)),
         ('sash', RAG, P((cx - 13, 30), (cx - 8, 28), (cx + 13, 40), (cx + 8, 42))),
         ('sash.check', FLAT(YELLOW[1]), PX((cx - 4, 33), (cx, 35), (cx + 4, 37))),
         ('bones', BONE, U(O(cx - 18, 25, cx - 10, 31), O(cx + 10, 25, cx + 18, 31)))]
    p += orc_arm(9, 28, 9, 17, ORC, 'armL') + orc_arm(41, 28, 38, 14, ORC, 'armR')
    p += [('spark', FLAT((0x80, 0xff, 0x50)), U(L(2, 14, 7, 9), L(7, 9, 4, 6), L(14, 12, 10, 7), L(2, 8, 5, 4)))]
    p += [('glow', GLOW, O(4, 11, 13, 20)), ('glow2', FLAT((0xa0, 0xff, 0x60)), O(6, 13, 11, 18)),
          ('glow.core', FLAT((0xf8, 0xff, 0xd8)), PX((8, 15), (9, 15), (8, 16)))]
    p += orc_head(cx, 19, ORC, None, 0)
    p += [('hornsL', BONE, P((cx - 8, 15), (cx - 18, 9), (cx - 13, 6), (cx - 8, 10))),
          ('hornsR', BONE, P((cx + 8, 15), (cx + 18, 9), (cx + 13, 6), (cx + 8, 10))),
          ('headdress', RAG, O(cx - 8, 17, cx + 8, 26)),
          ('headdress.check', FLAT(YELLOW[1]), PX((cx - 5, 19), (cx - 1, 19), (cx + 3, 19), (cx - 3, 22), (cx + 1, 22))),
          ('staff', WOOD, R(38, 5, 39, 46)),
          ('skull', BONE, O(34, 0, 43, 8)), ('skull.eye', FLAT((0x60, 0xff, 0x40)), PX((36, 3), (36, 4), (40, 3), (40, 4))),
          ('skull.tooth', FLAT(OUTLINE), PX((37, 7), (39, 7))),
          orc_fist(38, 15, ORC, 'fistR'), orc_fist(8, 17, ORC, 'fistL')]
    p += [('eyeglow', FLAT((0x80, 0xff, 0x50)), PX((cx - 3, 15), (cx + 2, 15), (cx - 4, 14), (cx + 3, 14)))]
    return on_base((25, 25), p, 23)


def orc_bully():
    cx = 25
    p = cape(cx, 0, CLOTH_BLACK) + orc_torso(ORC, cx, LEATHER, 1)
    p += pauldron(-1, cx, BLACK_IRON, True, 1) + pauldron(1, cx, BLACK_IRON, True, 1)
    p += orc_arm(7, 28, 12, 20, ORC, 'armL') + orc_arm(42, 28, 37, 21, ORC, 'armR')
    p += orc_head(cx, 19, ORC, 'crest', 1)
    # a two-handed spiked club slanting across the front
    p += [('club', DARK_WOOD, L(14, 24, 34, 4, 4)), ('club.head', DARK_WOOD, O(32, 0, 40, 8)),
          ('club.spk', IRON_L, PX((30, 3), (33, -1), (38, -1), (41, 3), (41, 6), (33, 9), (38, 9), (30, 6))),
          ('club.spk2', IRON_L, U(P((29, 2), (32, 3), (31, 6)), P((40, 0), (42, 4), (38, 5)))),
          orc_fist(13, 23, ORC, 'fistL'), orc_fist(26, 12, ORC, 'fistR')]
    return on_base((25, 25), p, 24)


# ---- Black Orcs: 60x60, heavier, dark plate, two choppas
def black_orc(role=''):
    cx = 30
    sk = BLACK_SKIN
    q = []
    boss = role == 'champion'
    if boss:
        q += cape(cx, 4, RAG)
    q += orc_torso(sk, cx, DARKWAR, 4, loin=not boss)
    q += pauldron(-1, cx, DARKWAR, True, 5) + pauldron(1, cx, DARKWAR, True, 5)
    q += [('gorget', DARKWAR, R(cx - 8, 28, cx + 8, 31))]
    gear = 'horned' if boss else 'helm'
    if role == 'standard':
        q += orc_arm(8, 28, 9, 22, sk, 'armL') + choppa(9, 24, 0, 'chopL') + [orc_fist(9, 24, sk, 'fistL')]
        q += orc_arm(52, 28, 43, 15, sk, 'armR')
        q += orc_head(cx, 19, sk, gear, 3)
        q += flag(41, 1, 59, 44, CLOTH_BLACK, None, None, ragged=True)
        q += [('flag.fill', FLAT(RAG[0]), U(R(46, 10, 50, 14), R(53, 20, 57, 24), R(46, 30, 50, 34))),
              ('flag.skull', BONE, O(45, 18, 53, 26)), ('flag.eye', FLAT(OUTLINE), PX((47, 21), (51, 21))),
              orc_fist(43, 15, sk, 'fistR'), ('spike', BONE, P((40, 0), (42, 0), (41, -3)))]
    elif role == 'musician':
        q += [('drum', DARKWAR, O(2, 4, 28, 30)), ('drum.skin', HIDE, O(5, 7, 25, 27)),
              ('drum.mark', FLAT(RAG[1]), U(L(8, 17, 23, 17, 2), L(15, 10, 15, 25, 2))),
              ('drum.rivet', FLAT(DARKWAR[0]), PX((3, 17), (27, 17), (15, 5), (15, 29), (7, 9), (23, 9), (7, 25), (23, 25)))]
        q += orc_arm(12, 28, 13, 19, sk, 'armL') + orc_arm(50, 28, 34, 19, sk, 'armR')
        q += orc_head(cx, 19, sk, gear, 3)
        q += [('stickL', BONE, L(13, 19, 14, 9, 2)), orc_fist(13, 19, sk, 'fistL'),
              ('stickR', BONE, L(34, 19, 22, 11, 2)), orc_fist(34, 19, sk, 'fistR')]
    else:
        q += orc_arm(9, 28, 9, 22, sk, 'armL') + choppa(9, 24, 1 if boss else 0, 'chopL') + [orc_fist(9, 24, sk, 'fistL')]
        q += orc_arm(51, 28, 50, 22, sk, 'armR') + choppa(48, 24, 1 if boss else 0, 'chopR') + [orc_fist(48, 24, sk, 'fistR')]
        q += orc_head(cx, 19, sk, gear, 3)
    return on_base((30, 30), moved(q, 0, 7), 25)



# ================= GOBLINS =================
VOID = FLAT((0x0c, 0x0c, 0x12))
GEYE = FLAT((0xff, 0xe8, 0x30))


def hood(cx=25, cy=22, big=0, trim=None, name='hood'):
    """A Night Goblin's hood from above: a dome with the dark face-hole at the front (two glowing
    eyes, a long nose, jagged teeth), the point flopped back over one shoulder."""
    b = big
    p = [(name + 'tip', ROBE, P((cx + 3, cy + 4), (cx + 12 + b, cy + 15), (cx + 17 + b, cy + 14), (cx + 12 + b, cy + 10), (cx + 8, cy + 2))),
         (name + 'tip.mark', FLAT(ROBE[0]), L(cx + 8, cy + 8, cx + 15 + b, cy + 13)),
         (name + 'tip.tuft', FLAT(YELLOW[1]) if trim else FLAT(ROBE[0]), PX((cx + 17 + b, cy + 14), (cx + 16 + b, cy + 15))),
         (name, ROBE, O(cx - 10 - b, cy - 9, cx + 10 + b, cy + 10)),
         (name + '.ridge', FLAT(ROBE[0]), L(cx, cy - 1, cx + 8, cy + 8)),
         (name + '.fold', FLAT(ROBE[2]), L(cx - 7, cy + 4, cx - 2, cy + 9)),
         (name + 'face', VOID, O(cx - 7, cy - 10, cx + 7, cy)),
         (name + 'face.eyes', GEYE, U(R(cx - 5, cy - 6, cx - 3, cy - 5), R(cx + 3, cy - 6, cx + 5, cy - 5))),
         (name + 'face.eye', FLAT((0xff, 0xff, 0xc0)), PX((cx - 4, cy - 6), (cx + 4, cy - 6))),
         (name + 'nose', GOBBO, P((cx - 1, cy - 9), (cx + 1, cy - 9), (cx + 1, cy - 12), (cx, cy - 13))),
         (name + 'face.tooth', FLAT(IVORY[0]), PX((cx - 3, cy - 2), (cx - 1, cy - 2), (cx + 1, cy - 2), (cx + 3, cy - 2)))]
    if trim:
        p += [(name + 'trim', trim, M(O(cx - 11 - b, cy - 10, cx + 11 + b, cy + 4), O(cx - 8, cy - 11, cx + 8, cy + 2))),
              (name + 'trim.check', FLAT(YELLOW[0]), PX((cx - 9, cy - 4), (cx + 9, cy - 4), (cx - 10, cy - 1), (cx + 10, cy - 1)))]
    return p


def moon_shield(cx, cy, r=7):
    return [('shield', WOOD, O(cx - r, cy - r - 2, cx + r, cy + r + 2)),
            ('shield.rim', FLAT(WOOD[2]), M(O(cx - r, cy - r - 2, cx + r, cy + r + 2), O(cx - r + 1, cy - r - 1, cx + r - 1, cy + r + 1))),
            ('shield.moon', FLAT(MOON[0]), O(cx - r + 2, cy - r, cx + r - 2, cy + r)),
            ('shield.eyes', FLAT(OUTLINE), U(R(cx - 3, cy - 4, cx - 2, cy - 3), R(cx + 1, cy - 4, cx + 2, cy - 3))),
            ('shield.mouth', FLAT(OUTLINE), U(R(cx - 3, cy + 1, cx + 2, cy + 1), PX((cx - 3, cy), (cx + 2, cy)))),
            ('shield.tooth', FLAT(MOON[0]), PX((cx - 1, cy + 1), (cx + 1, cy + 1)))]


def night_goblin(role=''):
    cx = 25
    boss = role == 'champion'
    b = 1 if boss else 0
    trim = RAG if boss else None
    p = [('robe', ROBE, P((cx - 12 - b, 26), (cx + 12 + b, 26), (cx + 15 + b, 47), (cx + 5, 49), (cx - 5, 49), (cx - 15 - b, 47))),
         ('robe.mark', FLAT(ROBE[0]), U(L(cx - 8, 33, cx - 10, 46), L(cx + 7, 33, cx + 9, 46))),
         ('feet', GOBBO, U(O(cx - 9, 45, cx - 3, 50), O(cx + 3, 45, cx + 9, 50)))]
    if role == 'standard':
        p += [('armL', ROBE, L(cx - 12, 30, 10, 24, 5)), ('armR', ROBE, L(cx + 11, 30, 37, 20, 5))]
        p += moon_shield(8, 22, 5)
        p += hood(cx, 23)
        p += flag(36, 1, 49, 30, ROBE, None, (MOON, O(40, 7, 47, 15)), ragged=True)
        p += [('flag.eyes', FLAT(OUTLINE), PX((42, 10), (45, 10))), ('flag.mouth', FLAT(OUTLINE), R(42, 13, 45, 13)),
              hand('handR', 37, 21, GOBBO, 2), hand('handL', 10, 24, GOBBO, 2)]
        return on_base((25, 25), p, 31)
    if role == 'musician':
        p += [('armL', ROBE, L(cx - 12, 30, cx - 5, 20, 5)), ('armR', ROBE, L(cx + 11, 30, cx + 4, 20, 5))]
        p += hood(cx, 25)
        p += [('horn', IVORY, P((cx - 3, 15), (cx + 3, 15), (cx + 6, 8), (cx + 13, 3), (cx + 18, 4), (cx + 17, 8), (cx + 11, 10), (cx + 6, 16), (cx, 18))),
              ('horn.mark', FLAT(IVORY[2]), U(L(cx + 4, 12, cx + 8, 11), L(cx + 10, 6, cx + 14, 5))),
              ('horn.bell', FLAT(OUTLINE), O(cx + 14, 2, cx + 18, 6)),
              hand('handL', cx - 5, 20, GOBBO, 2), hand('handR', cx + 4, 20, GOBBO, 2)]
        return on_base((25, 25), p, 32)
    p += [('armL', ROBE, L(cx - 12, 30, 10, 25, 5)), ('armR', ROBE, L(cx + 11, 30, 39, 26, 5))]
    p += moon_shield(8, 22, 5)
    p += hood(cx, 24, b, trim)
    if boss:
        p += [('blade', CHOPPA, P((38, 24), (37, 8), (39, 2), (42, 4), (41, 10), (41, 24))), ('blade.mark', FLAT(CHOPPA[2]), L(39, 22, 39, 6)),
              ('guard', BRASS, R(36, 24, 43, 25)), hand('handR', 39, 27, GOBBO, 2)]
    else:
        p += [('shaft', WOOD, R(39, 3, 39, 46)), ('point', CHOPPA, P((38, 3), (40, 3), (39, -1))),
              ('point.mark', FLAT(CHOPPA[2]), PX((39, 1))), hand('handR', 39, 27, GOBBO, 2)]
    p += [hand('handL', 10, 26, GOBBO, 2)]
    return on_base((25, 25), p, 30)


def fanatic():
    cx = 25
    bx, by = 38, 12
    spk = [P((bx + dx * 6, by + dy * 6), (bx + dx * 11 + dy * 2, by + dy * 11 - dx * 2), (bx + dx * 11 - dy * 2, by + dy * 11 + dx * 2)) for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0))]
    spk += [P((bx + dx * 5, by + dy * 5), (bx + dx * 9, by + dy * 8), (bx + dx * 8, by + dy * 9)) for dx, dy in ((1, 1), (1, -1), (-1, 1), (-1, -1))]
    p = [('robe', ROBE, P((cx - 11, 26), (cx + 11, 26), (cx + 14, 46), (cx, 49), (cx - 14, 46))),
         ('robe.mark', FLAT(ROBE[0]), U(L(cx - 6, 32, cx - 9, 45), L(cx + 6, 32, cx + 9, 45))),
         ('armL', ROBE, L(cx - 10, 29, cx - 2, 20, 5)), ('armR', ROBE, L(cx + 10, 29, cx + 3, 20, 5))]
    p += hood(cx, 24)
    p += [('chain', IRON, U(L(cx + 2, 21, 30, 19, 2), L(30, 19, bx - 4, by + 5, 2))),
          ('chain.links', FLAT(IRON[2]), PX((28, 20), (32, 17), (35, 15))),
          ('spikes', IRON_L, U(*spk)), ('ball', BLACK_IRON, O(bx - 7, by - 7, bx + 7, by + 7)),
          ('ball.band', FLAT(BLACK_IRON[2]), L(bx - 6, by + 2, bx + 6, by + 2)),
          ('ball.shine', FLAT(BLACK_IRON[0]), PX((bx - 3, by - 4), (bx - 4, by - 3), (bx - 3, by - 3), (bx - 2, by - 4))),
          hand('handL', cx - 2, 20, GOBBO, 2), hand('handR', cx + 3, 20, GOBBO, 2)]
    # motion marks
    p += [('swish', FLAT(IRON[0]), PX((26, 6), (30, 4), (34, 3), (12, 12), (9, 18), (8, 24)))]
    return on_base((25, 25), p, 33)


def goblin_crew():
    """A common goblin (no hood): big ears, a pointed leather cap, a handspike over the shoulder."""
    cx = 25
    p = [('boots', LEATHER, U(O(cx - 8, 40, cx - 2, 47), O(cx + 2, 40, cx + 8, 47))),
         ('body', TUNIC, O(cx - 11, 25, cx + 11, 43)),
         ('body.mark', FLAT(TUNIC[2]), U(L(cx - 8, 30, cx + 8, 38), R(cx - 10, 37, cx + 10, 37))),
         ('belt', LEATHER, R(cx - 10, 36, cx + 10, 37)),
         ('armL', GOBBO, L(cx - 10, 28, cx - 7, 19, 5)), ('armR', GOBBO, L(cx + 10, 28, cx + 8, 19, 5)),
         ('earL', GOBBO, P((cx - 6, 20), (cx - 17, 17), (cx - 13, 24), (cx - 6, 25))),
         ('earR', GOBBO, P((cx + 6, 20), (cx + 17, 17), (cx + 13, 24), (cx + 6, 25))),
         ('ear.mark', FLAT(GOBBO[2]), PX((cx - 12, 20), (cx + 12, 20))),
         ('head', GOBBO, O(cx - 7, cy := 14, cx + 7, 28)),
         ('jaw', GOBBO, O(cx - 6, 9, cx + 6, 19)),
         ('tooth', FLAT(IVORY[0]), PX((cx - 4, 12), (cx - 3, 11), (cx + 3, 11), (cx + 4, 12))),
         ('nose', GOBBO, P((cx - 2, 13), (cx + 2, 13), (cx + 1, 7), (cx - 1, 7))),
         ('brow', FLAT(GOBBO[2]), R(cx - 5, 16, cx + 5, 16)),
         ('eye', EYE, PX((cx - 3, 17), (cx + 3, 17))),
         ('cap', LEATHER, P((cx - 7, 20), (cx - 5, 18), (cx + 5, 18), (cx + 7, 20), (cx + 6, 27), (cx - 6, 27))),
         ('cap.tip', LEATHER, P((cx - 2, 26), (cx + 2, 26), (cx + 8, 34), (cx + 4, 33))),
         ('cap.mark', FLAT(LEATHER[2]), R(cx - 6, 21, cx + 6, 21)),
         ('spike', IRON, R(cx + 9, 0, cx + 10, 22)), ('spike.hd', IRON_L, P((cx + 8, 0), (cx + 11, 0), (cx + 10, -2), (cx + 9, -2))),
         ('mallet', DARK_WOOD, R(cx - 17, 10, cx - 11, 14)), ('mallet.h', DARK_WOOD, R(cx - 14, 12, cx - 13, 24)),
         hand('fistL', cx - 7, 19, GOBBO, 2), hand('fistR', cx + 9, 19, GOBBO, 2)]
    return on_base((25, 25), p, 34)


def cave beast(cx, cy, r, teeth=7, body=CAVE BEAST, name='sq'):
    """A cave cave beast from above: a lumpy red ball, the whole front a gaping gob (tongue, upper and
    lower fangs), two yellow slit eyes, spots, stubby feet."""
    n = name
    my0 = cy - r + 1
    my1 = cy - r // 4
    mx0, mx1 = cx - r + 3, cx + r - 3
    e = max(1, r // 9)
    t = max(1, r // 11)
    xs = [mx0 + 2 + i * (mx1 - mx0 - 4) // max(1, teeth - 1) for i in range(teeth)]
    return [(n + 'feet', body, U(O(cx - r + 1, cy + r - 7, cx - r // 3, cy + r + 1), O(cx + r // 3, cy + r - 7, cx + r - 1, cy + r + 1))),
            (n + 'foot.toe', FLAT(body[2]), PX((cx - r // 2, cy + r), (cx + r // 2, cy + r))),
            (n, body, O(cx - r, cy - r, cx + r, cy + r)),
            (n + '.spot', FLAT(body[0]), PX(*[(cx + dx * r // 8, cy + dy * r // 8) for dx, dy in ((-4, 3), (3, 4), (0, 6), (-2, 1), (5, 2), (-5, 5), (2, 2))])),
            (n + '.spot2', FLAT(body[2]), PX(*[(cx + dx * r // 8 + 1, cy + dy * r // 8 + 1) for dx, dy in ((-4, 3), (3, 4), (-5, 5))])),
            (n + 'gob', GUM, O(mx0, my0, mx1, my1)),
            (n + 'gob.tongue', FLAT((0xe8, 0x70, 0x80)), O(cx - r // 3, my1 - r // 3, cx + r // 3, my1 - 1)),
            (n + 'fang', IVORY, U(*[P((x - t, my0 + 1), (x + t, my0 + 1), (x, my0 + 2 + 2 * t)) for x in xs] +
                                  [P((x - t, my1), (x + t, my1), (x, my1 - 1 - 2 * t)) for x in xs[1:-1]])),
            (n + 'eyes', FLAT((0xf8, 0xe0, 0x40)), U(O(cx - r // 2 - e, cy - r // 6, cx - r // 2 + e, cy - r // 6 + 2 * e), O(cx + r // 2 - e, cy - r // 6, cx + r // 2 + e, cy - r // 6 + 2 * e))),
            (n + 'eyes.slit', FLAT(OUTLINE), U(R(cx - r // 2, cy - r // 6, cx - r // 2, cy - r // 6 + 2 * e), R(cx + r // 2, cy - r // 6, cx + r // 2, cy - r // 6 + 2 * e)))]


def cave-beast_hopper(role=''):
    boss = role == 'champion'
    p = cave beast(25, 28, 19, 7)
    p += [('horns', IVORY, U(P((8, 22), (4, 12), (11, 20)), P((42, 22), (46, 12), (39, 20))))]
    p += [('robe', ROBE, O(18, 28, 32, 44)),
          ('armL', ROBE, L(19, 31, 13, 24, 4)), ('armR', ROBE, L(31, 31, 37, 24, 4))]
    p += hood(25, 30, 0, RAG if boss else None)
    p += [hand('handL', 12, 23, GOBBO, 2), hand('handR', 38, 23, GOBBO, 2)]
    if boss:
        p += [('prod', WOOD, R(38, 8, 38, 30)), ('prod.tip', CHOPPA, P((37, 8), (39, 8), (38, 4)))]
    return on_base((25, 25), p, 35)


def cave_cave-beast_rider():
    p = cave beast(50, 54, 44, 11)
    p += [('horns', IVORY, U(P((16, 44), (6, 26), (24, 38)), P((84, 44), (94, 26), (76, 38))))]
    p += [('robe', ROBE, O(36, 56, 64, 90)),
          ('armL', ROBE, L(38, 62, 24, 46, 6)), ('armR', ROBE, L(62, 62, 76, 46, 6))]
    p += moved(hood(25, 30, 1, RAG), 25, 28)
    p += [hand('handL', 23, 45, GOBBO, 3), hand('handR', 77, 45, GOBBO, 3),
          ('reins', FLAT(LEATHER[1]), U(L(24, 46, 38, 40), L(76, 46, 62, 40)))]
    return on_base((50, 50), p, 36)



# ================= BEASTS =================
FUR = WOLF
PALE = [(0xf0, 0xec, 0xe0), (0xd0, 0xca, 0xba), (0x9a, 0x94, 0x86)]
FANG = FLAT((0xff, 0xff, 0xf0))
YEYE = FLAT((0xff, 0xd8, 0x20))


def wolf(cx=25, y0=0, name='w', coat=WOLF, dark=WOLF_DARK, length=100):
    """A great wolf from above, head up: big pointed ears, a long pale muzzle with a black nose, open
    mouth and fangs, a spiky ruff, a furred back with a dark stripe, four splayed legs with claws and
    a bushy tail down the back."""
    n = name
    zig = []
    for k, yy in enumerate(range(24, 46, 3)):
        zig.append((cx - (15 if k % 2 else 11), y0 + yy))
    zig2 = [(cx + (cx - x), y) for x, y in reversed(zig)]
    p = [(n + 'tail', dark, P((cx - 3, y0 + 80), (cx + 3, y0 + 80), (cx + 8, y0 + 90), (cx + 4, y0 + length - 1), (cx - 4, y0 + length - 4), (cx - 7, y0 + 90))),
         (n + 'tail.mark', FLAT(dark[2]), L(cx - 1, y0 + 84, cx + 1, y0 + length - 6)),
         (n + 'tail.tip', FLAT(coat[0]), PX((cx + 1, y0 + length - 4), (cx, y0 + length - 3), (cx - 1, y0 + length - 4))),
         (n + 'legBL', dark, L(cx - 8, y0 + 72, cx - 16, y0 + 80, 6)), (n + 'legBR', dark, L(cx + 8, y0 + 72, cx + 16, y0 + 80, 6)),
         (n + 'legFL', dark, L(cx - 8, y0 + 42, cx - 15, y0 + 52, 5)), (n + 'legFR', dark, L(cx + 8, y0 + 42, cx + 15, y0 + 52, 5)),
         (n + 'pawBL', dark, O(cx - 21, y0 + 77, cx - 13, y0 + 86)), (n + 'pawBR', dark, O(cx + 13, y0 + 77, cx + 21, y0 + 86)),
         (n + 'pawFL', dark, O(cx - 20, y0 + 49, cx - 12, y0 + 58)), (n + 'pawFR', dark, O(cx + 12, y0 + 49, cx + 20, y0 + 58)),
         (n + 'claws', FANG, PX((cx - 20, y0 + 85), (cx - 17, y0 + 86), (cx - 14, y0 + 85), (cx + 20, y0 + 85), (cx + 17, y0 + 86), (cx + 14, y0 + 85),
                                 (cx - 19, y0 + 57), (cx - 16, y0 + 58), (cx - 13, y0 + 57), (cx + 19, y0 + 57), (cx + 16, y0 + 58), (cx + 13, y0 + 57))),
         (n + 'body', coat, O(cx - 9, y0 + 38, cx + 9, y0 + 82)),
         (n + 'haunch', coat, O(cx - 12, y0 + 64, cx + 12, y0 + 84)),
         (n + 'back', dark, P((cx - 2, y0 + 38), (cx + 2, y0 + 38), (cx + 4, y0 + 76), (cx, y0 + 82), (cx - 4, y0 + 76))),
         (n + 'back.mark', FLAT(dark[2]), U(L(cx - 7, y0 + 48, cx - 3, y0 + 52), L(cx + 7, y0 + 48, cx + 3, y0 + 52), L(cx - 8, y0 + 60, cx - 3, y0 + 64), L(cx + 8, y0 + 60, cx + 3, y0 + 64),
                                             L(cx - 10, y0 + 72, cx - 4, y0 + 75), L(cx + 10, y0 + 72, cx + 4, y0 + 75))),
         (n + 'ruff', coat, P(*(zig + [(cx - 8, y0 + 46)] + [(cx + 8, y0 + 46)] + zig2))),
         (n + 'ruff.mark', FLAT(coat[0]), U(L(cx - 9, y0 + 30, cx - 6, y0 + 40), L(cx + 9, y0 + 30, cx + 6, y0 + 40), L(cx - 4, y0 + 28, cx - 3, y0 + 36), L(cx + 4, y0 + 28, cx + 3, y0 + 36))),
         (n + 'earL', dark, P((cx - 7, y0 + 17), (cx - 15, y0 + 3), (cx - 3, y0 + 11))),
         (n + 'earR', dark, P((cx + 7, y0 + 17), (cx + 15, y0 + 3), (cx + 3, y0 + 11))),
         (n + 'ear.in', FLAT(SNOUT[0]), PX((cx - 11, y0 + 8), (cx - 10, y0 + 10), (cx - 8, y0 + 12), (cx + 11, y0 + 8), (cx + 10, y0 + 10), (cx + 8, y0 + 12))),
         (n + 'head', coat, O(cx - 9, y0 + 11, cx + 9, y0 + 29)),
         (n + 'muzzle', PALE, P((cx - 7, y0 + 17), (cx - 5, y0 + 8), (cx - 3, y0 + 0), (cx + 3, y0 + 0), (cx + 5, y0 + 8), (cx + 7, y0 + 17))),
         (n + 'muzzle.mark', FLAT(PALE[2]), U(L(cx - 6, y0 + 12, cx - 4, y0 + 13), L(cx + 6, y0 + 12, cx + 4, y0 + 13))),
         (n + 'mouth', FLAT((0x50, 0x14, 0x1c)), R(cx - 3, y0 + 1, cx + 2, y0 + 4)),
         (n + 'tongue', FLAT(SNOUT[0]), R(cx - 1, y0 + 2, cx, y0 + 4)),
         (n + 'nose.fang', FANG, PX((cx - 4, y0 + 2), (cx - 4, y0 + 3), (cx + 3, y0 + 2), (cx + 3, y0 + 3), (cx - 2, y0 + 1), (cx + 1, y0 + 1))),
         (n + 'nose', FLAT((0x18, 0x18, 0x1c)), R(cx - 2, y0 + 5, cx + 1, y0 + 6)),
         (n + 'brow', FLAT(dark[2]), U(L(cx - 8, y0 + 17, cx - 4, y0 + 19), L(cx + 8, y0 + 17, cx + 4, y0 + 19))),
         (n + 'eyes', YEYE, PX((cx - 6, y0 + 20), (cx - 5, y0 + 20), (cx + 5, y0 + 20), (cx + 4, y0 + 20)))]
    return p


def goblin_rider(cx, cy, role='', cape=None, face=True):
    """A Goblin (green, big ears, pointed cap) seen from above, head at (cx, cy)."""
    boss = role == 'champion'
    p = [('gbody', TUNIC, O(cx - 11, cy + 4, cx + 11, cy + 24)),
         ('gbody.mark', FLAT(TUNIC[2]), L(cx - 8, cy + 10, cx + 8, cy + 20)),
         ('gbelt', LEATHER, R(cx - 10, cy + 18, cx + 10, cy + 19)),
         ('gearL', GOBBO, P((cx - 6, cy - 1), (cx - 16, cy - 4), (cx - 12, cy + 3), (cx - 6, cy + 4))),
         ('gearR', GOBBO, P((cx + 6, cy - 1), (cx + 16, cy - 4), (cx + 12, cy + 3), (cx + 6, cy + 4))),
         ('ghead', GOBBO, O(cx - 7, cy - 8, cx + 7, cy + 8)),
         ('gjaw', GOBBO, O(cx - 5, cy - 11, cx + 5, cy - 3)),
         ('gtooth', FLAT(IVORY[0]), PX((cx - 3, cy - 7), (cx + 3, cy - 7))),
         ('geye', EYE, PX((cx - 3, cy - 3), (cx + 3, cy - 3))),
         ('gcap', IRON if boss else LEATHER, P((cx - 7, cy), (cx - 5, cy - 2), (cx + 5, cy - 2), (cx + 7, cy), (cx + 6, cy + 7), (cx - 6, cy + 7))),
         ('gcap.tip', IRON if boss else LEATHER, P((cx - 2, cy + 6), (cx + 2, cy + 6), (cx + 7, cy + 14), (cx + 3, cy + 13))),
         ('gcap.mark', FLAT(RAG[0] if boss else LEATHER[2]), R(cx - 6, cy + 1, cx + 6, cy + 1))]
    return p


def wolf_rider(role=''):
    p = wolf(25, 0)
    cx = 25
    rp = goblin_rider(cx, 50, role)
    arms = [('garmL', GOBBO, L(cx - 10, 60, 12, 50, 4)), ('garmR', GOBBO, L(cx + 10, 60, 38, 52, 4))]
    p += [('saddle', LEATHER, O(cx - 11, 54, cx + 11, 74)), ('saddle.mark', FLAT(RAG[1]), R(cx - 10, 58, cx + 10, 59))]
    p += arms + rp
    p += [('shield', WOOD, O(5, 44, 15, 60)), ('shield.paint', FLAT(RAG[1]), C(O(6, 45, 14, 59), 5, 44, 10, 52)),
          ('shield.paint2', FLAT(RAG[1]), C(O(6, 45, 14, 59), 10, 52, 15, 60)),
          ('shield.check', FLAT(YELLOW[1]), C(O(6, 45, 14, 59), 10, 44, 15, 52)),
          ('shield.boss', IRON_L, O(9, 50, 11, 53))]
    if role == 'standard':
        p += flag(36, 0, 49, 32, CLOTH_BLACK, None, (RAG, O(39, 6, 46, 16)), ragged=True)
        p += [('flag.eye', FLAT(YELLOW[0]), PX((41, 10), (44, 10))), hand('ghandR', 37, 52, GOBBO, 2)]
        p += [('pole2', WOOD, R(36, 32, 37, 56))]
    elif role == 'musician':
        p += [('horn', IVORY, P((cx - 3, 40), (cx + 3, 40), (cx + 6, 30), (cx + 12, 22), (cx + 18, 20), (cx + 18, 25), (cx + 12, 28), (cx + 7, 40))),
              ('horn.bell', FLAT(OUTLINE), O(cx + 15, 18, cx + 20, 24)), hand('ghandR', cx + 4, 42, GOBBO, 2)]
    else:
        p += [('shaft', WOOD, R(38, 0, 38, 78)), ('point', CHOPPA, P((37, 0), (39, 0), (38, -3))),
              ('point.mark', FLAT(CHOPPA[2]), PX((38, 4))), hand('ghandR', 38, 54, GOBBO, 2)]
        if role == 'champion':
            p += [('blade2', CHOPPA, P((41, 34), (45, 22), (47, 24), (44, 38))), hand('ghandR2', 42, 40, GOBBO, 2)]
    return on_base((25, 50), p, 40)


def boar(cx=30, y0=0, name='b', hw=11):
    """A war boar from above, head up: flat pink snout with big tusks and nostrils, small cruel eyes,
    a ridge of black bristles down the spine, a heavy hump, stubby hooves, a curly tail."""
    n = name
    h = hw
    ridge = []
    for k, yy in enumerate(range(24, 106, 4)):
        ridge.append((cx - (6 if k % 2 else 3), y0 + yy))
    ridge2 = [(cx + (cx - x), y) for x, y in reversed(ridge)]
    p = [(n + 'tail', BOAR, U(L(cx, y0 + 108, cx + 4, y0 + 113, 2), L(cx + 4, y0 + 113, cx + 1, y0 + 117, 2))),
         (n + 'legBL', BRISTLE, O(cx - h - 4, y0 + 84, cx - h + 5, y0 + 100)), (n + 'legBR', BRISTLE, O(cx + h - 5, y0 + 84, cx + h + 4, y0 + 100)),
         (n + 'legFL', BRISTLE, O(cx - h - 4, y0 + 38, cx - h + 5, y0 + 54)), (n + 'legFR', BRISTLE, O(cx + h - 5, y0 + 38, cx + h + 4, y0 + 54)),
         (n + 'body', BOAR, O(cx - h - 1, y0 + 40, cx + h + 1, y0 + 108)),
         (n + 'hump', BOAR, O(cx - h - 3, y0 + 30, cx + h + 3, y0 + 64)),
         (n + 'hide.mark', FLAT(BOAR[2]), U(L(cx - h, y0 + 70, cx - 5, y0 + 74), L(cx + h, y0 + 70, cx + 5, y0 + 74), L(cx - h, y0 + 86, cx - 5, y0 + 90), L(cx + h, y0 + 86, cx + 5, y0 + 90),
                                           L(cx - h - 2, y0 + 44, cx - 6, y0 + 46), L(cx + h + 2, y0 + 44, cx + 6, y0 + 46))),
         (n + 'hide.lt', FLAT(BOAR[0]), PX((cx - h + 1, y0 + 56), (cx - h + 2, y0 + 57), (cx + h - 1, y0 + 78), (cx - h + 2, y0 + 96))),
         (n + 'ridge', BRISTLE, P(*(ridge + [(cx, y0 + 110)] + ridge2))),
         (n + 'ridge.mark', FLAT(BRISTLE[0]), L(cx, y0 + 28, cx, y0 + 104)),
         (n + 'earL', BOAR, P((cx - h + 2, y0 + 26), (cx - h - 7, y0 + 14), (cx - 3, y0 + 21))),
         (n + 'earR', BOAR, P((cx + h - 2, y0 + 26), (cx + h + 7, y0 + 14), (cx + 3, y0 + 21))),
         (n + 'head', BOAR, O(cx - h, y0 + 10, cx + h, y0 + 38)),
         (n + 'snout', SNOUT, O(cx - 8, y0 + 0, cx + 8, y0 + 17)),
         (n + 'snout.mark', FLAT(SNOUT[2]), U(R(cx - 4, y0 + 4, cx - 3, y0 + 8), R(cx + 3, y0 + 4, cx + 4, y0 + 8))),
         (n + 'snout.lt', FLAT(SNOUT[0]), R(cx - 5, y0 + 2, cx + 4, y0 + 2)),
         (n + 'tuskL', IVORY, P((cx - 9, y0 + 18), (cx - 15, y0 + 5), (cx - 12, y0 + 3), (cx - 6, y0 + 14))),
         (n + 'tuskR', IVORY, P((cx + 9, y0 + 18), (cx + 15, y0 + 5), (cx + 12, y0 + 3), (cx + 6, y0 + 14))),
         (n + 'eyes', EYE, PX((cx - 8, y0 + 22), (cx + 7, y0 + 22))),
         (n + 'brow', FLAT(BRISTLE[1]), U(L(cx - 10, y0 + 20, cx - 5, y0 + 23), L(cx + 10, y0 + 20, cx + 5, y0 + 23)))]
    return p


def boar_boy(role=''):
    cx = 30
    boss = role == 'champion'
    p = boar(cx, 0)
    p += [('saddle', LEATHER, O(cx - 14, 52, cx + 14, 84)), ('saddle.mark', FLAT(RAG[1]), R(cx - 13, 80, cx + 13, 81))]
    rider = orc(role if role in ('standard', 'musician') else '', gear='horned' if boss else 'cap', boss=boss, loin=False)
    rider = [x for x in rider if x[0] not in ('boots', 'loin', 'loin.check')]
    p += moved(rider, 5, 40)
    return on_base((30, 60), p, 41)


def wolf_chariot():
    p = []
    for k, x in enumerate((0, 50)):
        p += wolf(25 + x, 0, 'wc%d' % k, length=84)
    p += [('yoke', DARK_WOOD, R(8, 52, 92, 56)), ('yoke.mark', FLAT(DARK_WOOD[2]), R(8, 55, 92, 55)),
          ('pole', WOOD, R(48, 56, 52, 120)), ('pole.mark', FLAT(WOOD[2]), R(51, 56, 51, 120)),
          ('harness', LEATHER, U(R(15, 44, 35, 45), R(65, 44, 85, 45)))]
    p += [('wheelL', DARK_WOOD, R(0, 118, 10, 178)), ('wheelR', DARK_WOOD, R(90, 118, 100, 178)),
          ('wheel.tireL', IRON, R(0, 118, 2, 178)), ('wheel.tireR', IRON, R(98, 118, 100, 178)),
          ('wheel.spkL', FLAT(IRON_L[0]), PX(*[(1, y) for y in range(121, 178, 6)])), ('wheel.spkR', FLAT(IRON_L[0]), PX(*[(98, y) for y in range(121, 178, 6)])),
          ('scytheL', IRON_L, P((0, 140), (-3, 148), (-1, 156), (3, 148))) if False else ('wspkL', IRON_L, U(*[P((0, y), (-0, y + 3), (-3, y + 1)) for y in range(124, 176, 12)])),
          ('wspkR', IRON_L, U(*[P((100, y), (100, y + 3), (103, y + 1)) for y in range(124, 176, 12)]))]
    p += [('box', WOOD, P((10, 112), (90, 112), (94, 190), (50, 198), (6, 190))),
          ('box.mark', FLAT(WOOD[2]), U(*[L(14, y, 86, y) for y in (126, 140, 154, 168, 182)])),
          ('box.rim', DARK_WOOD, M(P((10, 112), (90, 112), (94, 190), (50, 198), (6, 190)), P((16, 120), (84, 120), (87, 184), (50, 191), (13, 184)))),
          ('box.bone', BONE, PX(*[(x, 113) for x in range(14, 90, 8)]))]
    p += moved(goblin_rider(0, 0)[:0], 0, 0)
    # crew: two goblins forward, one driver behind
    for nm, x, y in (('c1', 30, 134), ('c2', 70, 134), ('c3', 50, 168)):
        g = goblin_rider(x, y)
        p += [(nm + a, m, sh_) for a, m, sh_ in g]
    p += [('spear', WOOD, R(46, 20, 47, 150)), ('spear.pt', CHOPPA, P((45, 20), (48, 20), (46, 14))),
          ('spearA', WOOD, L(14, 150, 22, 124, 2)), ('spearB', WOOD, L(86, 150, 78, 124, 2)),
          ('stand', RAG, P((46, 190), (54, 190), (56, 199), (44, 199))), ('stand.check', FLAT(YELLOW[1]), PX((48, 193), (51, 193), (49, 196)))]
    return on_base((50, 100), p, 42)


def boar_chariot():
    p = []
    for k, x in enumerate((0, 50)):
        p += boar(25 + x, 0, 'bc%d' % k, hw=9)
    p += [('yoke', DARK_WOOD, R(8, 56, 92, 60)), ('pole', WOOD, R(48, 60, 52, 124)),
          ('harness', LEATHER, U(R(12, 52, 38, 53), R(62, 52, 88, 53)))]
    p += [('wheelL', DARK_WOOD, R(0, 120, 10, 180)), ('wheelR', DARK_WOOD, R(90, 120, 100, 180)),
          ('wheel.tireL', IRON, R(0, 120, 2, 180)), ('wheel.tireR', IRON, R(98, 120, 100, 180)),
          ('wspkL', IRON_L, U(*[P((0, y), (0, y + 3), (-3, y + 1)) for y in range(126, 178, 12)])),
          ('wspkR', IRON_L, U(*[P((100, y), (100, y + 3), (103, y + 1)) for y in range(126, 178, 12)]))]
    box = P((10, 114), (90, 114), (94, 190), (50, 198), (6, 190))
    p += [('box', IRON, box), ('box.mark', FLAT(IRON[2]), U(*[L(14, y, 86, y) for y in (128, 142, 156, 170, 184)])),
          ('box.rim', BLACK_IRON, M(box, P((16, 122), (84, 122), (87, 184), (50, 191), (13, 184)))),
          ('box.rivet', FLAT(IRON_L[0]), PX(*[(x, 115) for x in range(14, 90, 6)]))]
    for nm, x, yy, role in (('o1', 30, 126, ''), ('o2', 70, 126, '')):
        o = orc(role, gear='cap', loin=False)
        o = [(n_, m_, s_) for n_, m_, s_ in o if n_ not in ('boots', 'loin', 'loin.check')]
        p += [(nm + n_, m_, s_) for n_, m_, s_ in moved(o, x - 25, yy - 10)][:0]
    # two orcs: head+shoulders only (each shifted into the box)
    for nm, x in (('o1', 0), ('o2', 50)):
        o = [q for q in orc('', gear='cap', loin=False) if q[0] not in ('boots', 'loin', 'loin.check')]
        p += [(nm + a, m, sh_) for a, m, sh_ in moved(o, x, 134)]
    p += [('spike', IRON_L, U(P((46, 114), (54, 114), (50, 100))))]
    return on_base((50, 100), p, 43)



# ================= BIG THINGS =================
def troll():
    cx = 40
    T_ = TROLL
    p = [('feet', TROLL, U(O(18, 66, 34, 80), O(46, 66, 62, 80))),
         ('toes', FLAT(IVORY[1]), PX(*[(x, 79) for x in (20, 24, 28, 32, 48, 52, 56, 60)])),
         ('loin', LEATHER, P((24, 54), (56, 54), (60, 72), (40, 74), (20, 72))),
         ('loin.mark', FLAT(LEATHER[2]), U(L(30, 58, 28, 72), L(50, 58, 52, 72), L(40, 60, 40, 73))),
         ('back', TROLL, O(8, 22, 72, 70)),
         ('spine', TROLL, U(*[O(cx - 3, y, cx + 3, y + 5) for y in range(30, 66, 7)])),
         ('spine.mark', FLAT(TROLL[2]), U(*[R(cx - 1, y + 2, cx, y + 3) for y in range(30, 66, 7)])),
         ('wart', FLAT(TROLL[0]), PX((20, 40), (22, 52), (58, 44), (60, 56), (30, 62), (50, 64), (14, 34), (66, 34))),
         ('wart2', FLAT(TROLL[2]), PX((21, 41), (23, 53), (59, 45), (61, 57), (31, 63), (51, 65))),
         ('shoulderL', TROLL, O(3, 14, 29, 44)), ('shoulderR', TROLL, O(51, 14, 77, 44)),
         ('shoulder.mark', FLAT(TROLL[2]), U(L(8, 40, 22, 38), L(58, 38, 72, 40))),
         ('hide', LEATHER, U(O(6, 20, 22, 30), O(58, 20, 74, 30))),
         ('hide.mark', FLAT(LEATHER[2]), PX((10, 24), (14, 22), (62, 22), (68, 24))),
         ('armL', TROLL, L(14, 34, 11, 14, 12)), ('armR', TROLL, L(66, 34, 66, 22, 12))]
    # a club the length of a tree
    p += [('club', DARK_WOOD, P((60, 60), (70, 60), (72, 18), (68, 2), (60, 2), (58, 18))),
          ('club.mark', FLAT(DARK_WOOD[2]), U(L(63, 56, 64, 8), L(68, 56, 69, 14))),
          ('club.knot', FLAT(DARK_WOOD[0]), PX((62, 30), (63, 31), (67, 44), (66, 45), (64, 12), (65, 13))),
          ('club.spikes', IRON_L, PX((59, 8), (58, 14), (72, 10), (73, 16), (59, 22), (72, 24))),
          ('fistR', TROLL, O(58, 20, 74, 36)), ('fistR.mark', FLAT(TROLL[2]), U(L(60, 27, 72, 27), L(62, 33, 70, 33)))]
    p += [('fistL', TROLL, O(2, 4, 20, 22)), ('fistL.mark', FLAT(TROLL[2]), U(L(4, 12, 18, 12), L(6, 18, 16, 18))),
          ('headbump', TROLL, O(cx - 14, 14, cx + 14, 38)),
          ('ear', TROLL, U(P((cx - 12, 22), (cx - 19, 18), (cx - 12, 28)), P((cx + 12, 22), (cx + 19, 18), (cx + 12, 28)))),
          ('head', TROLL, O(cx - 11, 8, cx + 11, 32)),
          ('jaw', TROLL, O(cx - 11, 0, cx + 11, 18)),
          ('gum', GUM, R(cx - 8, 9, cx + 8, 12)),
          ('tusks', IVORY, U(P((cx - 10, 11), (cx - 12, 2), (cx - 6, 9)), P((cx + 10, 11), (cx + 12, 2), (cx + 6, 9)))),
          ('tooth', FLAT(IVORY[0]), PX((cx - 5, 10), (cx - 2, 10), (cx + 2, 10), (cx + 5, 10))),
          ('nose', FLAT(TROLL[2]), PX((cx - 2, 7), (cx + 1, 7))),
          ('brow', FLAT(TROLL[2]), R(cx - 8, 15, cx + 7, 16)),
          ('eye', FLAT((0xff, 0xd0, 0x30)), PX((cx - 5, 17), (cx - 4, 17), (cx + 4, 17), (cx + 3, 17))),
          ('hairtuft', FLAT((0x46, 0x50, 0x3a)), U(L(cx - 4, 24, cx - 6, 30), L(cx, 24, cx, 31), L(cx + 4, 24, cx + 6, 30)))]
    return on_base((40, 40), p, 50)


GSKIN = [(0xe4, 0xb0, 0x84), (0xbc, 0x84, 0x5c), (0x86, 0x5a, 0x3e)]
BEARD = [(0x9a, 0x60, 0x30), (0x74, 0x44, 0x20), (0x4c, 0x2c, 0x14)]


def giant():
    cx = 50
    p = [('bootL', LEATHER, O(20, 116, 46, 148)), ('bootR', LEATHER, O(54, 116, 80, 148)),
         ('boot.mark', FLAT(LEATHER[2]), U(L(24, 132, 42, 132), L(58, 132, 76, 132))),
         ('boot.toe', IVORY, PX(*[(x, 146) for x in (24, 30, 36, 42, 58, 64, 70, 76)])),
         ('legs', GSKIN, U(R(28, 100, 46, 124), R(54, 100, 72, 124))),
         ('body', LEATHER, O(10, 40, 90, 118)),
         ('body.mark', FLAT(LEATHER[2]), U(L(20, 100, 36, 114), L(80, 100, 64, 114), L(50, 60, 50, 110))),
         ('fur', HIDE, P((10, 56), (24, 44), (50, 48), (76, 44), (90, 56), (86, 66), (74, 58), (50, 62), (26, 58), (14, 66))),
         ('fur.mark', FLAT(HIDE[2]), PX(*[(x, 52 + (x // 6) % 3) for x in range(16, 86, 6)])),
         ('belt', DARK_WOOD, R(14, 96, 86, 102)), ('belt.skull', BONE, O(44, 94, 56, 106)),
         ('belt.eye', FLAT(OUTLINE), PX((47, 99), (52, 99))), ('belt.rivet', FLAT(IRON_L[0]), PX(*[(x, 99) for x in (20, 28, 72, 80)])),
         ('armL', GSKIN, L(18, 64, 14, 36, 18)), ('armR', GSKIN, L(82, 64, 84, 40, 18)),
         ('cuffL', IRON, R(7, 48, 22, 54)), ('cuffR', IRON, R(77, 52, 92, 58))]
    # an uprooted tree for a club
    p += [('club', DARK_WOOD, P((74, 66), (96, 66), (98, 20), (90, 0), (78, 0), (72, 20))),
          ('club.mark', FLAT(DARK_WOOD[2]), U(L(80, 62, 82, 6), L(92, 62, 93, 12))),
          ('club.knot', FLAT(DARK_WOOD[0]), PX((78, 30), (79, 31), (90, 46), (89, 47), (82, 14), (83, 15))),
          ('club.spike', IRON_L, PX((72, 12), (71, 24), (98, 14), (99, 28), (73, 40), (97, 42))),
          ('fistR', GSKIN, O(72, 28, 98, 52)), ('fistR.mark', FLAT(GSKIN[2]), U(L(76, 36, 94, 36), L(78, 44, 92, 44)))]
    p += [('fistL', GSKIN, O(0, 14, 28, 44)), ('fistL.mark', FLAT(GSKIN[2]), U(L(4, 26, 24, 26), L(6, 34, 22, 34))),
          ('shoulderL', GSKIN, O(10, 50, 34, 72)), ('shoulderR', GSKIN, O(66, 50, 90, 72)),
          ('earL', GSKIN, O(cx - 22, 38, cx - 14, 50)), ('earR', GSKIN, O(cx + 14, 38, cx + 22, 50)),
          ('head', GSKIN, O(cx - 19, 26, cx + 19, 64)),
          ('beard', BEARD, P((cx - 19, 38), (cx - 15, 16), (cx - 8, 6), (cx + 8, 6), (cx + 15, 16), (cx + 19, 38), (cx + 12, 40), (cx - 12, 40))),
          ('beard.mark', FLAT(BEARD[2]), U(L(cx - 13, 14, cx - 11, 34), L(cx - 6, 10, cx - 5, 28), L(cx + 6, 10, cx + 5, 28), L(cx + 13, 14, cx + 11, 34))),
          ('beard.lt', FLAT(BEARD[0]), PX((cx - 9, 14), (cx + 3, 10), (cx + 10, 22))),
          ('mouth', FLAT((0x50, 0x14, 0x1c)), O(cx - 8, 16, cx + 8, 26)),
          ('mouth.tooth', FLAT(IVORY[0]), PX((cx - 5, 17), (cx - 2, 17), (cx + 1, 17), (cx + 4, 17), (cx - 4, 25), (cx + 3, 25))),
          ('nose', GSKIN, O(cx - 5, 30, cx + 5, 41)), ('nose.mark', FLAT(GSKIN[2]), PX((cx - 3, 39), (cx + 3, 39))),
          ('brow', BEARD, U(L(cx - 15, 43, cx - 3, 46, 2), L(cx + 15, 43, cx + 3, 46, 2))),
          ('eye', FLAT(OUTLINE), R(cx - 12, 47, cx - 7, 48)), ('eye2', FLAT(OUTLINE), R(cx + 7, 47, cx + 12, 48)),
          ('eye.glint', FLAT((0xff, 0xff, 0xff)), PX((cx - 9, 47), (cx + 9, 47))),
          ('helm', IRON, O(cx - 17, 54, cx + 17, 72)), ('helm.mark', FLAT(IRON[2]), R(cx - 1, 54, cx, 71)),
          ('helm.rivet', FLAT(IRON_L[0]), PX((cx - 12, 59), (cx + 11, 59), (cx - 8, 66), (cx + 7, 66))),
          ('horn', IVORY, U(P((cx - 16, 60), (cx - 30, 56), (cx - 32, 44), (cx - 27, 48), (cx - 18, 54)), P((cx + 16, 60), (cx + 30, 56), (cx + 32, 44), (cx + 27, 48), (cx + 18, 54))))]
    return on_base((50, 75), p, 51)


def mangler_cave-beasts():
    front = cave beast(50, 40, 38, 11, CAVE BEAST, 'sqA')
    rear = cave beast(50, 110, 30, 9, CAVE BEAST, 'sqB')
    p = rear[:]
    p += [('chain', IRON, U(L(24, 62, 12, 94, 3), L(12, 94, 22, 124, 3), L(76, 62, 88, 94, 3), L(88, 94, 78, 124, 3))),
          ('chain.links', FLAT(IRON[2]), PX((20, 70), (16, 82), (14, 104), (18, 116), (80, 70), (84, 82), (86, 104), (82, 116)))]
    p += front
    for nm, bx, by in (('bA', 12, 94), ('bB', 88, 94)):
        sp = U(*[P((bx + dx * 8, by + dy * 8), (bx + dx * 14 + dy * 3, by + dy * 14 - dx * 3), (bx + dx * 14 - dy * 3, by + dy * 14 + dx * 3)) for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0))])
        p += [(nm + 'sp', IRON_L, sp), (nm, BLACK_IRON, O(bx - 10, by - 10, bx + 10, by + 10)),
              (nm + '.shine', FLAT(BLACK_IRON[0]), PX((bx - 5, by - 6), (bx - 6, by - 5), (bx - 5, by - 5), (bx - 4, by - 6))),
              (nm + '.band', FLAT(BLACK_IRON[2]), L(bx - 8, by + 3, bx + 8, by + 3))]
    # goblin handlers clinging to the leashes
    for nm, x, y in (('hL', 33, 70), ('hR', 67, 70)):
        g = night_goblin_small(x, y)
        p += [(nm + a, m, sh_) for a, m, sh_ in g]
    return on_base((50, 75), p, 52)


def night_goblin_small(cx, cy):
    return [('robe', ROBE, O(cx - 8, cy - 2, cx + 8, cy + 14))] + [(('s' + n), m, sh_) for n, m, sh_ in hood(cx, cy + 1)] + [hand('h', cx - 6, cy + 6, GOBBO, 2)]


def wyvern_rider():
    cx = 50
    wing = lambda sgn: P((cx + sgn * 12, 70), (cx + sgn * 30, 54), (cx + sgn * 48, 56), (cx + sgn * 49, 74), (cx + sgn * 44, 88), (cx + sgn * 40, 108), (cx + sgn * 34, 120), (cx + sgn * 26, 114), (cx + sgn * 18, 124), (cx + sgn * 12, 118))
    fingers = U(*[L(cx + sgn * 12, 72, cx + sgn * xe, ye, 1) for sgn in (-1, 1) for xe, ye in ((46, 60), (46, 82), (38, 112), (28, 118))])
    p = [('tail', WYVERN, P((cx - 6, 148), (cx + 6, 148), (cx + 8, 168), (cx + 14, 184), (cx + 8, 196), (cx + 2, 188), (cx - 2, 170))),
         ('tail.mark', FLAT(WYVERN[2]), U(*[R(cx - 1 + (y - 148) // 12, y, cx + 2 + (y - 148) // 12, y) for y in range(152, 190, 6)])),
         ('barb', IVORY, P((cx + 8, 190), (cx + 20, 199), (cx + 4, 196))),
         ('wingL', WYVERN_WING, wing(-1)), ('wingR', WYVERN_WING, wing(1)),
         ('wing.bones', FLAT(WYVERN_WING[2]), fingers),
         ('wing.claw', IVORY, PX((cx - 49, 55), (cx - 48, 54), (cx + 49, 55), (cx + 48, 54))),
         ('legL', WYVERN, P((cx - 14, 120), (cx - 28, 126), (cx - 30, 142), (cx - 20, 144), (cx - 12, 134))), ('legR', WYVERN, P((cx + 14, 120), (cx + 28, 126), (cx + 30, 142), (cx + 20, 144), (cx + 12, 134))),
         ('claws', IVORY, PX(*[(cx + sg * x, 144) for sg in (-1, 1) for x in (20, 24, 28)])),
         ('body', WYVERN, O(cx - 17, 64, cx + 17, 152)),
         ('belly', WYVERN, U(*[R(cx - 12, y, cx + 12, y + 1) for y in ()] or [R(cx - 1, 70, cx, 150)])),
         ('scales', FLAT(WYVERN[0]), PX(*[(cx + dx, y) for y in range(78, 148, 8) for dx in (-9, -4, 4, 9)])),
         ('scales2', FLAT(WYVERN[2]), PX(*[(cx + dx + 1, y + 1) for y in range(78, 148, 8) for dx in (-9, -4, 4, 9)])),
         ('neck', WYVERN, P((cx - 9, 72), (cx - 8, 34), (cx + 8, 34), (cx + 9, 72))),
         ('neck.mark', FLAT(WYVERN[2]), U(*[R(cx - 7, y, cx + 7, y) for y in range(38, 70, 5)])),
         ('crest', WYVERN[1:] and IVORY, U(*[P((cx - 1, y), (cx + 1, y), (cx, y - 5)) for y in range(44, 66, 7)])),
         ('hornL', IVORY, P((cx - 8, 26), (cx - 16, 14), (cx - 11, 14), (cx - 5, 22))), ('hornR', IVORY, P((cx + 8, 26), (cx + 16, 14), (cx + 11, 14), (cx + 5, 22))),
         ('head', WYVERN, P((cx - 10, 36), (cx - 11, 22), (cx - 6, 8), (cx - 3, 0), (cx + 3, 0), (cx + 6, 8), (cx + 11, 22), (cx + 10, 36))),
         ('jaw', FLAT((0x50, 0x14, 0x1c)), R(cx - 4, 2, cx + 3, 8)),
         ('fang', FANG, PX((cx - 5, 3), (cx - 5, 4), (cx - 5, 5), (cx + 4, 3), (cx + 4, 4), (cx + 4, 5), (cx - 2, 3), (cx + 1, 3))),
         ('nostril', FLAT(WYVERN[2]), PX((cx - 2, 10), (cx + 1, 10))),
         ('eyes', FLAT((0xff, 0xd8, 0x20)), PX((cx - 7, 20), (cx - 6, 20), (cx + 6, 20), (cx + 5, 20))),
         ('brow', FLAT(WYVERN[2]), U(L(cx - 9, 17, cx - 5, 19), L(cx + 9, 17, cx + 5, 19))),
         ('harness', RAG, R(cx - 17, 80, cx + 17, 84)), ('harness.check', FLAT(YELLOW[1]), PX(*[(x, 82) for x in range(cx - 14, cx + 15, 6)]))]
    p += moved(warboss_parts(False), 25, 78)
    return on_base((50, 100), p, 53)


# ================= MACHINES (no base) =================
def machine(size, parts):
    return draw(size, parts)


def rock_lobber():
    w, h = 60, 80
    p = [('wheelL', DARK_WOOD, R(0, 44, 7, 72)), ('wheelR', DARK_WOOD, R(53, 44, 60, 72)),
         ('wheel.tire', IRON, U(R(0, 44, 1, 72), R(59, 44, 60, 72))),
         ('wheel.spk', FLAT(IRON_L[0]), PX(*[(3, y) for y in range(47, 72, 6)] + [(56, y) for y in range(47, 72, 6)])),
         ('axle', DARK_WOOD, R(4, 56, 56, 59)),
         ('frame', WOOD, P((6, 30), (54, 30), (54, 76), (6, 76))),
         ('frame.mark', FLAT(WOOD[2]), U(*[R(8, y, 52, y) for y in (40, 52, 64)])),
         ('rail', DARK_WOOD, U(R(6, 30, 11, 76), R(49, 30, 54, 76))),
         ('rail.rivet', FLAT(IRON_L[0]), PX(*[(8, y) for y in (34, 46, 58, 70)] + [(51, y) for y in (34, 46, 58, 70)])),
         ('springL', LEATHER, O(11, 32, 25, 48)), ('springR', LEATHER, O(35, 32, 49, 48)),
         ('spring.mark', FLAT(LEATHER[2]), U(*[L(13, y, 23, y) for y in (36, 40, 44)] + [L(37, y, 47, y) for y in (36, 40, 44)])),
         ('winch', IRON, O(22, 62, 38, 76)), ('winch.mark', FLAT(IRON[2]), U(R(29, 62, 30, 76), R(22, 69, 38, 70))),
         ('rope', FLAT(HIDE[1]), U(L(14, 36, 26, 14, 1), L(46, 36, 34, 14, 1), L(30, 66, 30, 22, 1))),
         ('arm', DARK_WOOD, R(27, 8, 33, 54)), ('arm.mark', FLAT(DARK_WOOD[2]), R(32, 10, 32, 52)),
         ('pivot', IRON_L, O(25, 44, 35, 54)), ('pivot.rivet', FLAT(IRON[2]), PX((29, 48), (30, 49))),
         ('bucket', WOOD, O(18, 2, 42, 20)), ('bucket.rim', FLAT(WOOD[2]), M(O(18, 2, 42, 20), O(20, 4, 40, 18))),
         ('rock', STONE, O(22, 4, 38, 17)), ('rock.mark', FLAT(STONE[2]), U(L(25, 8, 30, 12), L(32, 6, 35, 14), PX((28, 6)))),
         ('rock.lt', FLAT(STONE[0]), PX((25, 6), (26, 6), (24, 8))),
         ('skull', BONE, O(26, 62, 34, 70)), ('skull.eye', FLAT(OUTLINE), PX((28, 65), (31, 65)))]
    p = [q for q in p if q[0] != 'skull' and q[0] != 'skull.eye']
    return machine((w, h), p)


def bolt_throwa():
    w, h = 50, 70
    p = [('wheelL', DARK_WOOD, R(0, 38, 7, 62)), ('wheelR', DARK_WOOD, R(43, 38, 50, 62)),
         ('wheel.tire', IRON, U(R(0, 38, 1, 62), R(49, 38, 50, 62))),
         ('wheel.spk', FLAT(IRON_L[0]), PX(*[(3, y) for y in range(41, 62, 6)] + [(46, y) for y in range(41, 62, 6)])),
         ('axle', DARK_WOOD, R(4, 48, 46, 51)),
         ('trail', DARK_WOOD, P((20, 52), (30, 52), (32, 70), (18, 70))),
         ('stock', WOOD, R(20, 10, 29, 58)), ('stock.mark', FLAT(WOOD[2]), U(R(28, 12, 28, 56), R(21, 22, 28, 22), R(21, 40, 28, 40))),
         ('bowL', DARK_WOOD, P((20, 20), (6, 18), (1, 10), (5, 8), (10, 14), (20, 15))),
         ('bowR', DARK_WOOD, P((29, 20), (43, 18), (48, 10), (44, 8), (39, 14), (29, 15))),
         ('bow.mark', FLAT(DARK_WOOD[2]), U(L(8, 15, 3, 10), L(41, 15, 46, 10))),
         ('string', FLAT(HIDE[1]), U(L(3, 9, 22, 32, 1), L(46, 9, 27, 32, 1))),
         ('bolt', WOOD, R(24, 0, 25, 34)), ('bolt.tip', CHOPPA, P((22, 8), (27, 8), (24, 0), (25, 0))) if False else ('bolt.tip', CHOPPA, P((22, 6), (27, 6), (25, -1), (24, -1))),
         ('bolt.fl', FLAT(RAG[0]), PX((23, 30), (26, 30), (23, 32), (26, 32))),
         ('winch', IRON, O(18, 44, 31, 57)), ('winch.mark', FLAT(IRON[2]), U(R(24, 44, 25, 57), R(18, 50, 31, 51))),
         ('shield', IRON, R(15, 34, 34, 37)), ('shield.rivet', FLAT(IRON_L[0]), PX((17, 35), (24, 35), (31, 35))),
         ('skull', BONE, O(21, 38, 28, 45)), ('skull.eye', FLAT(OUTLINE), PX((23, 41), (26, 41)))]
    return machine((w, h), p)


SPRITES = {}
SPRITES['tow-og-orc-boy'] = sprite_orc('', gear='cap')
SPRITES['tow-og-orc-boy-champion'] = sprite_orc('champion', gear='horned', boss=True)
SPRITES['tow-og-orc-boy-standard'] = sprite_orc('standard', gear='cap')
SPRITES['tow-og-orc-boy-musician'] = sprite_orc('musician', gear='rag')
SPRITES['tow-og-orc-archer'] = orc_archer

REGIMENTS = [(['tow-og-orc-boy-standard', 'tow-og-orc-boy-champion', 'tow-og-orc-boy-musician'], 'tow-og-orc-boy', 6, 3),
             (['tow-og-night-goblin-standard', 'tow-og-night-goblin-champion', 'tow-og-night-goblin-musician'], 'tow-og-night-goblin', 6, 3),
             (['tow-og-black-orc-standard', 'tow-og-black-orc-champion', 'tow-og-black-orc-musician'], 'tow-og-black-orc', 5, 3),
             (['tow-og-boar-boy-standard', 'tow-og-boar-boy-champion', 'tow-og-boar-boy-musician'], 'tow-og-boar-boy', 5, 2),
             (['tow-og-wolf-rider-standard', 'tow-og-wolf-rider-champion', 'tow-og-wolf-rider-musician'], 'tow-og-wolf-rider', 5, 2)]

SPRITES['tow-og-warboss'] = warboss
SPRITES['tow-og-bigboss-bsb'] = bigboss_bsb
SPRITES['tow-og-weirdboy'] = weirdboy
SPRITES['tow-og-orc-bully'] = orc_bully
SPRITES['tow-og-black-orc'] = lambda: black_orc('')
SPRITES['tow-og-black-orc-champion'] = lambda: black_orc('champion')
SPRITES['tow-og-black-orc-standard'] = lambda: black_orc('standard')
SPRITES['tow-og-black-orc-musician'] = lambda: black_orc('musician')

SPRITES['tow-og-night-goblin'] = lambda: night_goblin('')
SPRITES['tow-og-night-goblin-champion'] = lambda: night_goblin('champion')
SPRITES['tow-og-night-goblin-standard'] = lambda: night_goblin('standard')
SPRITES['tow-og-night-goblin-musician'] = lambda: night_goblin('musician')
SPRITES['tow-og-fanatic'] = fanatic
SPRITES['tow-og-goblin-crew'] = goblin_crew
SPRITES['tow-og-cave-beast-hopper'] = lambda: cave-beast_hopper('')
SPRITES['tow-og-cave-beast-hopper-champion'] = lambda: cave-beast_hopper('champion')
SPRITES['tow-og-cave-cave-beast-rider'] = cave_cave-beast_rider

SPRITES['tow-og-wolf-rider'] = lambda: wolf_rider('')
SPRITES['tow-og-wolf-rider-champion'] = lambda: wolf_rider('champion')
SPRITES['tow-og-wolf-rider-standard'] = lambda: wolf_rider('standard')
SPRITES['tow-og-wolf-rider-musician'] = lambda: wolf_rider('musician')
SPRITES['tow-og-boar-boy'] = lambda: boar_boy('')
SPRITES['tow-og-boar-boy-champion'] = lambda: boar_boy('champion')
SPRITES['tow-og-boar-boy-standard'] = lambda: boar_boy('standard')
SPRITES['tow-og-boar-boy-musician'] = lambda: boar_boy('musician')
SPRITES['tow-og-wolf-chariot'] = wolf_chariot
SPRITES['tow-og-boar-chariot'] = boar_chariot

SPRITES['tow-og-troll'] = troll
SPRITES['tow-og-giant'] = giant
SPRITES['tow-og-mangler-cave-beasts'] = mangler_cave-beasts
SPRITES['tow-og-wyvern-rider'] = wyvern_rider
SPRITES['tow-og-rock-lobber'] = rock_lobber
SPRITES['tow-og-bolt-throwa'] = bolt_throwa
