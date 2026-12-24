"""Ten more upright Saurus warriors: S4-S8 stegosaurs and T4-T8 triceratops, each a different silhouette and
construction. Writes previews/tow-saurus-dino2.png... (see main) and a copy beside this file."""
import os, shutil
from PIL import Image, ImageDraw
import tow_saurus_13 as S13
import tow_saurus_dino as DN
from tow_saurus_dino import *
from tow_saurus_13 import ptail, fist, eye, spear, axe, shield, rr
import tow_sprites as T

CAPE = [(0xd0, 0x48, 0x38), (0xa0, 0x2c, 0x22), (0x64, 0x16, 0x12)]


def weapon_of(kind):
    return {'club': (paddle(43, 6), (43, 34)), 'spear': (spear(43, 2), (43, 30)), 'axe': (axe(43), (43, 30))}[kind]


def arms_(sc, slim=False):
    if slim:
        return [('armL', sc, L(14, 32, 10, 27, 5)), ('armR', sc, L(36, 32, 41, 26, 5))]
    return [('armL', sc, L(11, 33, 8, 27, 7)), ('armR', sc, L(40, 32, 42, 25, 7))]


def finish(sc, parts, kind, shield_kind, face, shield_pos=(7, 26, 13, 17), fistR=None, slim=False):
    wp, wf = weapon_of(kind)
    sx, sy, sw, sh = shield_pos
    parts = parts + arms_(sc, slim)
    return parts, wp, wf, shield(shield_kind, sx, sy, face, sw, sh)


def close(sc, before_head, head, kind, shield_kind, face, slim=False, shield_pos=(7, 26, 13, 17)):
    wp, wf = weapon_of(kind)
    sx, sy, sw, sh = shield_pos
    p = before_head + arms_(sc, slim) + head + shield(shield_kind, sx, sy, face, sw, sh) + fist(sx + 1, sy + 7, sc, 3 if not slim else 2) + wp + fist(wf[0], wf[1], sc, 3 if not slim else 2)
    return p


# ======================= stegosaurs =======================
def s4():  # two parallel rows of plates, upright stout figure, spear
    sc = BLUE
    tail = ptail([(25, 38, 6), (25, 43, 4), (25, 48, 3)], sc) + [('tspk', STEEL, U(P((21, 47), (17, 45), (22, 50)), P((29, 47), (33, 45), (28, 50))))]
    body = [('body', sc, O(10, 20, 40, 42)), ('belly', FLAT(sc[0]), R(23, 34, 26, 40)),
            ('padL', sc, O(4, 22, 17, 36)), ('padR', sc, O(33, 22, 46, 36))]
    rows = []
    for i, y in enumerate((18, 25, 32, 39)):
        rows += [(f'pl{i}', GOLD, P((16, y + 6), (16, y), (21, y - 3), (21, y + 5))), (f'pr{i}', GOLD, P((34, y + 6), (34, y), (29, y - 3), (29, y + 5)))]
    head = [('neck', sc, R(22, 12, 28, 22)), ('head', sc, O(19, 4, 31, 17)), ('snout', sc, rr(22, 0, 28, 8, 2))] + eye(20, 9) + eye(29, 9)
    return close(sc, tail + body + rows, head, 'spear', 'round', JADE)


def s5():  # a wide fan of long plates spread like a cape behind a bulky body, axe
    sc = GREEN
    fan = []
    for i, (ex, ey) in enumerate(((2, 34), (2, 22), (6, 10), (15, 3), (25, 1), (35, 3), (44, 10), (48, 22), (48, 34))):
        fan.append((f'f{i}', CAPE if i % 2 == 0 else ORANGE, L(25, 26, ex, ey, 6)))
    tail = ptail([(25, 38, 7), (25, 44, 5), (24, 49, 3)], sc)
    body = [('body', sc, O(8, 22, 42, 46)), ('belly', FLAT(sc[0]), R(23, 36, 26, 43)), ('padL', sc, O(2, 24, 17, 40)), ('padR', sc, O(33, 24, 48, 40)),
            ('neck', sc, R(21, 14, 29, 24))]
    head = [('head', sc, O(19, 6, 31, 20)), ('snout', sc, rr(22, 2, 28, 10, 2))] + eye(20, 11) + eye(29, 11)
    return close(sc, fan[::-1] and [(n, m, s) for n, m, s in fan] + tail + body, head, 'axe', 'oval', BLUE, shield_pos=(7, 30, 13, 19))


def s6():  # lean stalking: tiny plates, a slim body, a huge four-spike tail club
    sc = TEAL
    tail = ptail([(25, 36, 4), (25, 41, 5), (25, 45, 7)], sc)
    thag = [('thag', STEEL, U(P((18, 46), (4, 44), (16, 50)), P((32, 46), (46, 44), (34, 50)), P((22, 42), (14, 39), (22, 46)), P((28, 42), (36, 39), (28, 46))))]
    body = [('body', sc, O(15, 20, 35, 42)), ('padL', sc, O(9, 22, 19, 34)), ('padR', sc, O(31, 22, 41, 34)),
            ('plates', OCHRE, U(*[P((25, y - 3), (28, y), (25, y + 3), (22, y)) for y in range(22, 40, 4)])),
            ('neck', sc, R(22, 10, 28, 22))]
    head = [('head', sc, O(20, 3, 30, 14)), ('snout', sc, rr(21, 0, 29, 8, 2)), ('teeth.mark', FLAT(IVORY[0]), U(R(22, 1, 22, 1), R(28, 1, 28, 1)))] + eye(20, 7) + eye(29, 7)
    return close(sc, tail + thag + body, head, 'club', 'oval', JADE, slim=True, shield_pos=(6, 28, 11, 17))


def s7():  # armoured: plates worn like gold-trimmed pauldrons and a gorget, a square shield
    sc = BLUE
    tail = ptail([(25, 38, 6), (25, 44, 4)], sc) + [('tspk', STEEL, U(P((20, 46), (14, 45), (21, 50)), P((30, 46), (36, 45), (29, 50))))]
    body = [('body', sc, O(10, 20, 40, 42)), ('belly', FLAT(sc[0]), R(23, 34, 26, 40)),
            ('plL', JADE, P((3, 24), (10, 14), (18, 20), (20, 34), (8, 38))), ('plR', JADE, P((47, 24), (40, 14), (32, 20), (30, 34), (42, 38))),
            ('plL.rim', GOLD, L(4, 25, 9, 16, 1)), ('plR.rim', GOLD, L(46, 25, 41, 16, 1)),
            ('plL.mark', FLAT(JADE[2]), R(11, 22, 14, 30)), ('plR.mark', FLAT(JADE[2]), R(36, 22, 39, 30)),
            ('gorget', GOLD, rr(17, 22, 33, 27, 2)), ('gorget.mark', FLAT(GOLD[2]), R(24, 23, 25, 26)),
            ('neck', sc, R(22, 14, 28, 24))]
    head = [('head', sc, O(18, 5, 32, 20)), ('snout', sc, rr(21, 1, 29, 9, 2)), ('brow', GOLD, R(19, 12, 31, 13))] + eye(20, 9) + eye(29, 9)
    return close(sc, tail + body, head, 'axe', 'square', JADE)


def s8():  # hooded head, quill-and-plate row low on the back, two-handed macuahuitl across the front
    sc = OCHRE
    dy = 10
    tail = ptail([(25, 38, 6), (25, 43, 4), (25, 48, 3)], sc)
    quills = []
    for i, y in enumerate(range(26, 48, 7)):
        cx = 25 + (4 if i % 2 else -4)
        quills += [(f'q{i}', GOLD, P((cx, y - 6), (cx + 5, y), (cx, y + 5), (cx - 5, y))), (f'qf{i}.mark', FLAT(RED[0]), U(L(cx, y, cx - 7, y - 4, 1), L(cx, y, cx + 7, y - 4, 1)))]
    body = [('body', sc, O(10, 20, 40, 42)), ('padL', sc, O(4, 22, 17, 36)), ('padR', sc, O(33, 22, 46, 36))]
    head = [('neck', sc, R(22, 12, 28, 22)), ('hood', CAPE, P((17, 22), (17, 12), (21, 5), (29, 5), (33, 12), (33, 22))), ('hood.fold', FLAT(CAPE[2]), U(R(24, 8, 25, 20))),
            ('snout', sc, rr(22, 0, 28, 10, 2)), ('teeth.mark', FLAT(IVORY[0]), U(R(23, 1, 23, 1), R(27, 1, 27, 1)))] + eye(20, 11) + eye(29, 11)
    low = T.moved(tail + body + quills + head, 0, dy)
    arms = [('armL', sc, L(11, 40, 14, 8, 6)), ('armR', sc, L(40, 40, 35, 9, 6))]
    mac = [('mac', WOOD, R(3, 2, 44, 6)), ('mac.mark', FLAT(WOOD[2]), R(4, 4, 43, 4)), ('mac.pom', GOLD, R(1, 1, 3, 7)), ('mac.grip', GOLD, R(24, 1, 25, 7)),
           ('mac.tipR', OBS, P((44, 2), (49, 4), (44, 6)))]
    teeth = U(*([P((xx, 2), (xx + 2, -1), (xx + 4, 2)) for xx in range(6, 43, 5)] + [P((xx, 6), (xx + 2, 9), (xx + 4, 6)) for xx in range(6, 43, 5)]))
    mac += [('mac.obs', OBS, teeth)]
    p = low[:0] + [x for x in low] + arms + shield('round', 7, 36, JADE, 12, 14)
    p += fist(8, 41, sc, 3) + [hand('pawR', 35, 9, sc, 3)] + mac + fist(14, 4, sc, 3)
    return p


# ======================= triceratops =======================
def horns(kind):
    if kind == 'swept':
        return [('hornL', IVORY, P((19, 11), (10, -1), (14, 0), (22, 8))), ('hornR', IVORY, P((31, 11), (40, -1), (36, 0), (28, 8))),
                ('hornN', IVORY, P((24, 6), (25, 0), (26, 6)))]
    if kind == 'stub':
        return [('hornL', IVORY, P((19, 10), (16, 5), (22, 8))), ('hornR', IVORY, P((31, 10), (34, 5), (28, 8))),
                ('hornN', IVORY, P((23, 5), (25, 1), (27, 5)))]
    if kind == 'long':
        return [('hornL', IVORY, P((19, 10), (15, 2), (22, 8))), ('hornR', IVORY, P((31, 10), (35, 2), (28, 8))),
                ('hornN', IVORY, P((23, 7), (25, -1), (27, 7)))]


def t4():  # a huge round frill like a shield with a gold sun, small head low in front, club
    sc = GREYB
    tail = ptail([(25, 40, 6), (25 + 3, 45, 4), (28, 49, 2)], sc)
    frill = [('frill', RUSTB, O(3, 2, 47, 34)), ('frill.rim', GOLD, M(O(3, 2, 47, 34), O(5, 4, 45, 32))),
             ('frill.studs', BONE, U(*[O(int(25 + 20 * dx) - 1, int(18 + 14 * dy) - 1, int(25 + 20 * dx) + 1, int(18 + 14 * dy) + 1) for dx, dy in ((1, 0), (.7, -.7), (0, -1), (-.7, -.7), (-1, 0), (.7, .7), (-.7, .7))]))] + sun(25, 14, 5)
    body = [('body', sc, O(8, 28, 42, 48)), ('padL', sc, O(3, 30, 17, 44)), ('padR', sc, O(33, 30, 47, 44)), ('neck', sc, R(21, 24, 29, 32))]
    head = [('head', sc, O(19, 17, 31, 32)), ('snout', sc, rr(21, 13, 29, 24, 2))] + [(n, m, T.shifted(s, 0, 13)) for n, m, s in horns('stub')] + eye(19, 23) + eye(30, 23)
    wp, wf = paddle(43, 10), (43, 38)
    p = tail + frill + body + [('armL', sc, L(11, 40, 8, 34, 7)), ('armR', sc, L(40, 40, 42, 33, 7))] + head
    p += shield('round', 7, 36, JADE, 12, 14) + fist(8, 40, sc) + wp + fist(43, 38, sc)
    return p


def t5():  # a narrow tall frill with edge spikes behind a long-horned head, slim body, spear
    sc = OLIVE
    tail = ptail([(25, 38, 4), (25, 43, 3), (24, 48, 2)], sc)
    spikes = U(*([P((16 + (0 if y < 24 else 0), y), (11, y + 2), (16, y + 5)) for y in (14, 20, 26)] + [P((34, y), (39, y + 2), (34, y + 5)) for y in (14, 20, 26)] + [P((22, 32), (25, 38), (28, 32))]))
    frill = [('frill', OCHRE, P((18, 11), (32, 11), (35, 22), (31, 33), (25, 37), (19, 33), (15, 22))), ('frill.spk', STEEL, spikes),
             ('frill.mark', FLAT(OCHRE[2]), U(R(25, 14, 25, 33), L(25, 22, 19, 16, 1), L(25, 22, 31, 16, 1)))]
    body = [('body', sc, O(14, 28, 36, 44)), ('padL', sc, O(8, 28, 20, 40)), ('padR', sc, O(30, 28, 42, 40))]
    head = [('head', sc, O(20, 4, 30, 18)), ('snout', sc, rr(22, 1, 28, 10, 2)), ('beak', BONE, R(23, 1, 27, 3))] + horns('long')[:0] + [(n, m, s) for n, m, s in horns('long')] + eye(20, 10) + eye(29, 10)
    p = tail + body + frill + [('armL', sc, L(14, 36, 10, 31, 5)), ('armR', sc, L(36, 36, 41, 30, 5))] + head
    p += shield('oval', 6, 32, JADE, 11, 17) + fist(8, 38, sc, 2) + spear(43, 6) + fist(43, 34, sc, 2)
    return p


def t6():  # prominent bony beak, short stubby horns, a very heavy wide body, axe
    sc = RUSTB
    tail = ptail([(25, 40, 8), (25, 45, 6), (24, 49, 3)], sc)
    body = [('body', sc, rr(4, 20, 46, 46, 8)), ('belly', FLAT(sc[0]), R(23, 36, 26, 43)),
            ('padL', sc, rr(0, 22, 15, 38, 5)), ('padR', sc, rr(35, 22, 50, 38, 5)),
            ('padL.mark', FLAT(sc[2]), U(R(5, 28, 8, 28), R(8, 32, 11, 32))), ('padR.mark', FLAT(sc[2]), U(R(42, 28, 45, 28), R(39, 32, 42, 32)))]
    frill = [('frill', GOLD, rr(15, 12, 35, 26, 3)), ('frill.mark', FLAT(GOLD[2]), U(R(17, 14, 33, 14), R(25, 14, 25, 25))),
             ('frill.studs', BONE, U(O(16, 12, 18, 14), O(32, 12, 34, 14), O(24, 11, 26, 13)))]
    head = [('head', sc, O(17, 6, 33, 22)), ('beak', BONE, P((19, 8), (31, 8), (29, 0), (25, -1), (21, 0))), ('beak.mark', FLAT(BONE[2]), U(R(25, 1, 25, 7), R(21, 6, 29, 6)))] + horns('stub')[:2] + eye(19, 12) + eye(30, 12)
    p = tail + body + frill + [('armL', sc, L(9, 34, 6, 28, 8)), ('armR', sc, L(41, 34, 44, 27, 8))] + head
    p += shield('square', 7, 30, JADE, 12, 15) + fist(7, 36, sc, 3) + axe(44) + fist(44, 30, sc, 3)
    return p


def t7():  # a fan frill with painted eye spots and swept brow horns, slim lean body, spear
    sc = OCHRE
    tail = ptail([(25, 38, 4), (24, 43, 3), (27, 48, 2)], sc)
    frill = [('frill', TEAL, P((25, 36), (6, 30), (2, 20), (9, 9), (25, 12), (41, 9), (48, 20), (44, 30))),
             ('frill.mark', FLAT(TEAL[2]), U(L(25, 30, 8, 16, 1), L(25, 30, 42, 16, 1), L(25, 30, 25, 13, 1))),
             ('eyeL', RED, O(8, 16, 18, 26)), ('eyeL.in', FLAT(YELLOW[0]), O(10, 18, 16, 24)), ('eyeL.p', FLAT(T.OUTLINE), O(12, 20, 14, 22)),
             ('eyeR', RED, O(32, 16, 42, 26)), ('eyeR.in', FLAT(YELLOW[0]), O(34, 18, 40, 24)), ('eyeR.p', FLAT(T.OUTLINE), O(36, 20, 38, 22))]
    body = [('body', sc, O(15, 28, 35, 46)), ('padL', sc, O(9, 29, 20, 41)), ('padR', sc, O(30, 29, 41, 41))]
    head = [('head', sc, O(20, 5, 30, 19)), ('snout', sc, rr(22, 2, 28, 10, 2)), ('beak', BONE, R(23, 2, 27, 3))] + horns('swept') + eye(20, 11) + eye(29, 11)
    p = tail + frill + body + [('armL', sc, L(15, 36, 11, 31, 5)), ('armR', sc, L(35, 36, 41, 30, 5))] + head
    p += shield('round', 7, 36, JADE, 11, 13) + fist(9, 40, sc, 2) + spear(43, 4) + fist(43, 34, sc, 2)
    return p


def t8():  # a gold-trimmed frill with jade studs, one huge nose horn, bulky-slim in between, club
    sc = BLUE
    tail = ptail([(25, 38, 5), (25, 43, 4), (26, 48, 2)], sc)
    studs = U(*[O(int(25 + 17 * dx) - 1, int(22 + 12 * dy) - 1, int(25 + 17 * dx) + 1, int(22 + 12 * dy) + 1) for dx, dy in ((1, .4), (.8, -.4), (.4, -.8), (0, -1), (-.4, -.8), (-.8, -.4), (-1, .4), (.7, .9), (-.7, .9))])
    frill = [('frill', GOLD, P((8, 30), (6, 20), (12, 11), (25, 8), (38, 11), (44, 20), (42, 30), (25, 32))), ('frill.in', JADE, P((12, 27), (11, 20), (15, 14), (25, 12), (35, 14), (39, 20), (38, 27), (25, 29))),
             ('frill.in.mark', FLAT(JADE[2]), U(L(25, 28, 14, 17, 1), L(25, 28, 36, 17, 1), L(25, 28, 25, 14, 1))), ('frill.studs', GOLD, studs)]
    body = [('body', sc, O(11, 26, 39, 46)), ('belly', FLAT(sc[0]), R(23, 36, 26, 43)), ('padL', sc, O(5, 27, 18, 40)), ('padR', sc, O(32, 27, 45, 40))]
    head = [('head', sc, O(19, 6, 31, 21)), ('snout', sc, rr(22, 3, 28, 11, 2)),
            ('hornN', IVORY, P((23, 8), (25, -2), (27, 8))), ('hornL', IVORY, P((19, 11), (15, 7), (21, 9))), ('hornR', IVORY, P((31, 11), (35, 7), (29, 9)))] + eye(19, 13) + eye(30, 13)
    p = tail + frill + body + [('armL', sc, L(11, 36, 8, 31, 6)), ('armR', sc, L(40, 36, 42, 30, 6))] + head
    p += shield('hex', 7, 36, JADE, 12, 15) + fist(8, 40, sc) + paddle(43, 8) + fist(43, 36, sc)
    return p


NEW = [('S4', 'Stegosaur: two plate rows, spear', s4), ('S5', 'Stegosaur: fan of plates like a cape, axe', s5),
       ('S6', 'Stegosaur: lean, tiny plates, huge tail spikes', s6), ('S7', 'Stegosaur: plates as gold pauldrons, axe', s7),
       ('S8', 'Stegosaur: hooded, quills, two-handed macuahuitl', s8),
       ('T4', 'Triceratops: huge round sun frill', t4), ('T5', 'Triceratops: narrow spiked frill, long horns, spear', t5),
       ('T6', 'Triceratops: big beak, stub horns, heavy', t6), ('T7', 'Triceratops: eye-spot fan frill, swept horns', t7),
       ('T8', 'Triceratops: gold-jade frill, nose horn, club', t8)]


def main():
    ref = [('S1 (last sheet)', DN.DESIGNS[3][2]), ('T1 (last sheet)', DN.DESIGNS[9][2])]
    items = [(f'{n}. {c}', on_base((25, 25), f(), 7 + i)) for i, (n, c, f) in enumerate(NEW)]
    cw, ch = 840, 345
    rows = (len(items) + 1) // 2
    sheet = Image.new('RGB', (1700, 270 + rows * ch), (0x22, 0x24, 0x2a))
    d = ImageDraw.Draw(sheet)
    d.text((10, 10), 'Saurus warriors: five new stegosaurs and five new triceratops', font=S13.FONT, fill=(255, 255, 255))
    for i, (label, f) in enumerate(ref):
        x, y = 10 + i * 270, 36
        d.text((x, y), label, font=S13.FONT, fill=(255, 230, 120))
        sheet.paste(on_base((25, 25), f(), 7).resize((200, 200), Image.NEAREST).convert('RGB'), (x, y + 22))
    for i, (label, im) in enumerate(items):
        x, y = 10 + (i % 2) * cw, 270 + (i // 2) * ch
        d.text((x, y), label, font=S13.FONT, fill=(255, 230, 120))
        sheet.paste(im.resize((300, 300), Image.NEAREST).convert('RGB'), (x, y + 22))
        sheet.paste(S13.regiment(im).convert('RGB'), (x + 315, y + 22))
    out = os.path.join(PUB, 'tow-saurus-dino-2.png')
    sheet.save(out)
    shutil.copy(out, os.path.join(HERE, 'tow-saurus-dino-2.png'))
    print(sheet.size)


if __name__ == '__main__':
    main()
