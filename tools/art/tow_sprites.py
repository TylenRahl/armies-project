# THE EARLIER EDITION SPRITE SET, 2026-10-05. an earlier edition, the hotseat game in
# this repository. No animations, only sprites: still pictures
# only, one PNG per model, for the Empire (Riverland state troops, knights, guns) and the Orcs
# & Goblins.
#
# House style, the same as the earlier Space Marine and Ork sprite sets:
# top-down, the figure FACING UP (its front is the top of the picture), a 1px dark outline,
# three tones per material (light up-left, mid, dark down-right), every sprite a list of
# parts laid down back to front, then shaded and outlined by draw().
#
# What is new for the known world: models stand on SQUARE (or rectangular) bases packed edge to
# edge in ranks, so each sprite IS its base — a grass-green square with a darker 1px edge and
# the figure on top. Exactly 2 pixels per millimetre: a 25x25 mm base is 50x50 px, a cavalry
# 30x60 mm base is 60x120 px (the horse's head at the top). War machines are the exception:
# the machine is drawn on a transparent background with no base, and its crew stand on
# their own 25 mm bases.
#
#   python3 tools/art/tow_sprites.py --write     writes every PNG + manifest.json to
#                                             public/tow/images/, and the preview sheet
#   python3 tools/art/tow_sprites.py --preview   writes only the preview sheet
from PIL import Image, ImageDraw, ImageFont
import json
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'public', 'images')
PREVIEW = os.path.join(HERE, 'tow-sprites-preview.png')
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
BIG = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 17)
FELT = (0x3b, 0x4a, 0x35)
PX_PER_MM = 2

OUTLINE = (0x10, 0x12, 0x18)
FLAT = lambda colour: [colour] * 3

# ---- palette ------------------------------------------------------------------------------
# The base: a muted grass green, lighter than the felt so a regiment's block reads on the table.
BASE = (0x5e, 0x70, 0x3e)
BASE_EDGE = (0x34, 0x40, 0x24)
BASE_TUFT = [(0x72, 0x86, 0x4a), (0x4e, 0x5e, 0x32)]

# Riverland state troops: white/off-white and grey, slashed.
CLOTH_WHITE = [(0xfa, 0xf8, 0xf0), (0xd8, 0xd6, 0xcc), (0xa4, 0xa2, 0x98)]
CLOTH_GREY = [(0x84, 0x84, 0x8c), (0x5c, 0x5c, 0x64), (0x3a, 0x3a, 0x42)]
CLOTH_BLACK = [(0x50, 0x50, 0x58), (0x30, 0x30, 0x36), (0x1c, 0x1c, 0x22)]
CLOTH_RED = [(0xe0, 0x40, 0x34), (0xae, 0x24, 0x1e), (0x6e, 0x14, 0x10)]
CLOTH_BLUE = [(0x50, 0x78, 0xc8), (0x30, 0x52, 0x9c), (0x1c, 0x32, 0x66)]
STEEL = [(0xee, 0xf2, 0xf6), (0xb0, 0xb6, 0xc0), (0x6e, 0x74, 0x80)]
GUNMETAL = [(0x70, 0x72, 0x7a), (0x46, 0x48, 0x50), (0x2a, 0x2a, 0x30)]
BRONZE = [(0xe8, 0xb4, 0x60), (0xb8, 0x80, 0x38), (0x7a, 0x50, 0x20)]
GOLD = [(0xf6, 0xd2, 0x5a), (0xc9, 0x98, 0x2a), (0x86, 0x60, 0x14)]
BRASS = [(0xf0, 0xc8, 0x50), (0xc0, 0x96, 0x30), (0x80, 0x60, 0x1c)]
WOOD = [(0xb8, 0x8a, 0x52), (0x8a, 0x62, 0x38), (0x5a, 0x3e, 0x22)]
DARK_WOOD = [(0x86, 0x60, 0x3a), (0x62, 0x44, 0x28), (0x40, 0x2c, 0x18)]
LEATHER = [(0x9a, 0x6e, 0x40), (0x74, 0x50, 0x2c), (0x4c, 0x32, 0x1a)]
SKIN = [(0xf0, 0xc4, 0x9c), (0xd0, 0x9c, 0x74), (0x9a, 0x6c, 0x4c)]
HAIR = [(0x5a, 0x40, 0x28), (0x44, 0x30, 0x1c), (0x2c, 0x1e, 0x12)]
HIDE = [(0xf4, 0xe6, 0xc6), (0xdc, 0xc8, 0xa0), (0xae, 0x98, 0x72)]  # a drum's skin
IVORY = [(0xf6, 0xf0, 0xd8), (0xe0, 0xd4, 0xb0), (0xb0, 0xa2, 0x80)]
FEATHER_WHITE = [(0xff, 0xff, 0xff), (0xe8, 0xe8, 0xe8), (0xb8, 0xb8, 0xc0)]
HORSE_GREY = [(0xd8, 0xd8, 0xd4), (0xb0, 0xb0, 0xac), (0x80, 0x80, 0x7c)]
HORSE_BAY = [(0xb0, 0x70, 0x40), (0x8a, 0x52, 0x2c), (0x5a, 0x34, 0x1a)]
MANE = [(0x40, 0x2c, 0x1c), (0x2c, 0x1e, 0x12), (0x1c, 0x12, 0x0a)]
POWDER = [(0x30, 0x30, 0x34)] * 3   # a cannon's bore
SMOKE = [(0x20, 0x20, 0x22)] * 3

# Orcs & Goblins, the ork set's greens and rags.
ORC = [(0x9c, 0xc4, 0x4a), (0x6e, 0x9a, 0x2c), (0x46, 0x68, 0x1c)]
BOSS_ORC = [(0x86, 0xb0, 0x3e), (0x58, 0x80, 0x24), (0x36, 0x52, 0x16)]
GOBBO = [(0xb4, 0xcc, 0x58), (0x84, 0xa2, 0x34), (0x56, 0x70, 0x1e)]
RAG = [(0xc0, 0x4a, 0x30), (0x92, 0x30, 0x20), (0x5e, 0x1e, 0x14)]
YELLOW = [(0xf8, 0xd8, 0x40), (0xd8, 0xae, 0x20), (0x98, 0x76, 0x10)]
IRON = [(0x9a, 0x88, 0x70), (0x6e, 0x5e, 0x4a), (0x44, 0x3a, 0x2e)]            # rusty scrap
BLACK_IRON = [(0x5c, 0x5e, 0x66), (0x38, 0x3a, 0x42), (0x22, 0x22, 0x28)]       # Black Orc plate
CHOPPA = [(0xd0, 0xd0, 0xc8), (0x92, 0x92, 0x8c), (0x55, 0x55, 0x52)]
ROBE = [(0x4c, 0x4a, 0x56), (0x2e, 0x2c, 0x36), (0x1c, 0x1a, 0x22)]              # Night Goblin black
TUNIC = [(0x9a, 0x78, 0x48), (0x72, 0x56, 0x30), (0x4a, 0x36, 0x1c)]
WOLF = [(0xb4, 0xb4, 0xb0), (0x86, 0x86, 0x84), (0x56, 0x56, 0x56)]
WOLF_DARK = [(0x70, 0x70, 0x70), (0x50, 0x50, 0x52), (0x34, 0x34, 0x36)]
BOAR = [(0x9a, 0x62, 0x3c), (0x72, 0x46, 0x28), (0x4a, 0x2c, 0x18)]
BRISTLE = [(0x4a, 0x30, 0x1e), (0x34, 0x22, 0x14), (0x22, 0x16, 0x0c)]
SNOUT = [(0xd8, 0x9a, 0x8a), (0xb0, 0x74, 0x66), (0x7a, 0x4c, 0x42)]
TROLL = [(0x9e, 0xae, 0x90), (0x74, 0x86, 0x6a), (0x4c, 0x5a, 0x44)]
STONE = [(0xa8, 0xa4, 0x98), (0x7e, 0x7a, 0x70), (0x52, 0x50, 0x48)]
EYE = FLAT((0xff, 0x30, 0x20))
FEATHER_GRIFFON = [(0xf4, 0xee, 0xe0), (0xcc, 0xc2, 0xaa), (0x8e, 0x84, 0x6e)]   # griffon's eagle half
LION = [(0xd8, 0xa8, 0x5c), (0xb0, 0x80, 0x3c), (0x76, 0x52, 0x22)]              # griffon's lion half
WING_BROWN = [(0xa8, 0x7e, 0x50), (0x7c, 0x58, 0x34), (0x50, 0x36, 0x1e)]
WYVERN = [(0x5e, 0x7a, 0x4a), (0x40, 0x58, 0x30), (0x26, 0x36, 0x1c)]
WYVERN_WING = [(0x7a, 0x6a, 0x5a), (0x56, 0x48, 0x3c), (0x36, 0x2c, 0x24)]
CAVE BEAST = [(0xf0, 0x6a, 0x3a), (0xc8, 0x40, 0x22), (0x86, 0x22, 0x14)]         # cave cave beast red
GUM = [(0x6a, 0x1a, 0x22), (0x4a, 0x10, 0x18), (0x2c, 0x08, 0x0e)]          # inside the gob
MOON = [(0xfc, 0xe8, 0x70), (0xe8, 0xc8, 0x40), (0xb0, 0x90, 0x20)]

# Paint, not parts: no dark line where they lie on something.
PAINT = ('mark', 'eye', 'eyes', 'string', 'slash', 'muzzle', 'rivet', 'wart', 'check', 'tooth')


# ---- shapes -------------------------------------------------------------------------------
# A shape is a small tuple, so a whole figure can be moved by (dx, dy) to sit on a horse or a
# bigger base: ('r', box) rect, ('o', box) ellipse, ('l', x0, y0, x1, y1, width) line,
# ('p', points) polygon, ('px', points) single pixels, ('u', shapes) union,
# ('c', shape, box) shape inside a box, ('m', a, b) a minus b.
def R(x0, y0, x1, y1): return ('r', (x0, y0, x1, y1))
def O(x0, y0, x1, y1): return ('o', (x0, y0, x1, y1))
def L(x0, y0, x1, y1, w=1): return ('l', x0, y0, x1, y1, w)
def P(*pts): return ('p', list(pts))
def PX(*pts): return ('px', list(pts))
def U(*shapes): return ('u', list(shapes))
def C(shape, x0, y0, x1, y1): return ('c', shape, (x0, y0, x1, y1))
def M(a, b): return ('m', a, b)


def shifted(shape, dx, dy):
    k = shape[0]
    if k in ('r', 'o'):
        x0, y0, x1, y1 = shape[1]
        return (k, (x0 + dx, y0 + dy, x1 + dx, y1 + dy))
    if k == 'l':
        return ('l', shape[1] + dx, shape[2] + dy, shape[3] + dx, shape[4] + dy, shape[5])
    if k in ('p', 'px'):
        return (k, [(x + dx, y + dy) for x, y in shape[1]])
    if k == 'u':
        return ('u', [shifted(s, dx, dy) for s in shape[1]])
    if k == 'c':
        x0, y0, x1, y1 = shape[2]
        return ('c', shifted(shape[1], dx, dy), (x0 + dx, y0 + dy, x1 + dx, y1 + dy))
    if k == 'm':
        return ('m', shifted(shape[1], dx, dy), shifted(shape[2], dx, dy))
    raise ValueError(k)


def moved(parts, dx, dy):
    return [(n, m, shifted(s, dx, dy)) for n, m, s in parts]


def mirrored_x(shape, w):
    """The shape flipped left to right on a canvas w wide."""
    k = shape[0]
    f = lambda x: w - 1 - x
    if k in ('r', 'o'):
        x0, y0, x1, y1 = shape[1]
        return (k, (f(x1), y0, f(x0), y1))
    if k == 'l':
        return ('l', f(shape[1]), shape[2], f(shape[3]), shape[4], shape[5])
    if k in ('p', 'px'):
        return (k, [(f(x), y) for x, y in shape[1]])
    if k == 'u':
        return ('u', [mirrored_x(s, w) for s in shape[1]])
    if k == 'c':
        x0, y0, x1, y1 = shape[2]
        return ('c', mirrored_x(shape[1], w), (f(x1), y0, f(x0), y1))
    if k == 'm':
        return ('m', mirrored_x(shape[1], w), mirrored_x(shape[2], w))
    raise ValueError(k)


def cells(shape, w, h):
    k = shape[0]
    if k == 'px':
        return {(x, y) for x, y in shape[1] if 0 <= x < w and 0 <= y < h}
    if k == 'u':
        out = set()
        for s in shape[1]:
            out |= cells(s, w, h)
        return out
    if k == 'c':
        x0, y0, x1, y1 = shape[2]
        return {(x, y) for x, y in cells(shape[1], w, h) if x0 <= x <= x1 and y0 <= y <= y1}
    if k == 'm':
        return cells(shape[1], w, h) - cells(shape[2], w, h)
    mask = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(mask)
    if k == 'r':
        d.rectangle(shape[1], fill=1)
    elif k == 'o':
        d.ellipse(shape[1], fill=1)
    elif k == 'l':
        d.line(shape[1:5], fill=1, width=shape[5])
    elif k == 'p':
        d.polygon(shape[1], fill=1)
    data = mask.load()
    return {(x, y) for y in range(h) for x in range(w) if data[x, y]}


def draw(size, parts):
    """parts: list of (name, material, shape) back to front. As the 40k sets: each pixel is
    shaded light up-left / dark down-right by its own part's edges; a part sitting on a lower
    part gets a dark line round it on that lower part; a 1px outline round the lot."""
    w, h = size
    grid = [[None] * w for _ in range(h)]
    part = [[None] * w for _ in range(h)]
    depth = [[-1] * w for _ in range(h)]
    for z, (name, material, shape) in enumerate(parts):
        for x, y in cells(shape, w, h):
            grid[y][x] = material
            part[y][x] = name
            depth[y][x] = z
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    inside = lambda x, y: 0 <= x < w and 0 <= y < h
    paint = lambda n: n.split('.')[-1] in PAINT or n in PAINT
    for y in range(h):
        for x in range(w):
            m = grid[y][x]
            if m is None:
                continue
            me = part[y][x]
            edge = lambda dx, dy: not inside(x + dx, y + dy) or part[y + dy][x + dx] != me
            ul = edge(0, -1) or edge(-1, 0)
            dr = edge(0, 1) or edge(1, 0)
            tone = m[0] if ul and not dr else m[2] if dr and not ul else m[1]
            if not paint(me):
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    if not inside(x + dx, y + dy):
                        continue
                    other = part[y + dy][x + dx]
                    if other in (None, me) or paint(other) or depth[y + dy][x + dx] < depth[y][x]:
                        continue
                    if other.startswith(me.split('.')[0] + '.'):
                        continue
                    tone = OUTLINE
                    break
            out.putpixel((x, y), tone + (255,))
    for y in range(h):
        for x in range(w):
            if grid[y][x] is None and any(inside(x + dx, y + dy) and grid[y + dy][x + dx] is not None
                                          for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                out.putpixel((x, y), OUTLINE + (255,))
    return out


def base_image(w, h, seed):
    """The square base: grass green, a darker 1px edge, a few tufts so it is not a flat card."""
    im = Image.new('RGBA', (w, h), BASE + (255,))
    rnd = random.Random(seed)
    for _ in range(w * h // 60):
        x, y = rnd.randrange(2, w - 2), rnd.randrange(2, h - 2)
        im.putpixel((x, y), rnd.choice(BASE_TUFT) + (255,))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w - 1, h - 1), outline=BASE_EDGE + (255,))
    return im


def on_base(mm, parts, seed):
    w, h = mm[0] * PX_PER_MM, mm[1] * PX_PER_MM
    im = base_image(w, h, seed)
    im.alpha_composite(draw((w, h), parts))
    # The base's own edge stays visible under anything but a weapon poking over it, so the
    # ranks read as a grid: redraw it where the figure's outline (not a part) landed.
    return im


# ---- shared bits --------------------------------------------------------------------------
def hand(name, x, y, skin=SKIN, r=2):
    return (name, skin, O(x - r, y - r, x + r - 1, y + r - 1))


def flag(x0, y0, x1, y1, field, stripe=None, emblem=None, ragged=False, pole=WOOD, name='flag'):
    """A banner seen from above: a coloured rectangle on a pole. The pole is at
    the flag's left edge (x0), its gilt top knob at the front."""
    body = R(x0 + 2, y0, x1, y1)
    if ragged:
        bites = [R(x1 - 2, y, x1, y + 1) for y in range(y0 + 2, y1, 5)] + \
                [R(x, y1 - 1, x + 1, y1) for x in range(x0 + 5, x1, 5)]
        body = M(body, U(*bites))
    parts = [(name, field, body)]
    if stripe:
        parts.append((name + '.mark', stripe[0], stripe[1]))
    if emblem:
        parts.append((name + '.emblem', emblem[0], emblem[1]))
    parts += [(name + 'pole', pole, R(x0, y0 - 1, x0 + 1, y1 + 2)),
              (name + 'knob', GOLD, O(x0 - 1, y0 - 3, x0 + 2, y0))]
    return parts


# ==== THE EMPIRE ===========================================================================
# A state trooper on a 50x50 canvas (25 mm base), head at x 25. Halved doublet: white on his
# left, grey on his right; puffed slashed sleeves the other way round.
def doublet(left=CLOTH_WHITE, right=CLOTH_GREY, plate=False):
    body = O(12, 18, 38, 35)
    parts = [('body', left, body),
             ('body.half', right, C(body, 25, 0, 49, 49)),
             ('sleeveL', right, O(8, 19, 19, 31)),
             ('sleeveL.slash', FLAT(left[1]), PX((11, 22), (12, 23), (11, 26), (12, 27), (14, 21), (15, 22), (14, 25), (15, 26))),
             ('sleeveR', left, O(31, 19, 42, 31)),
             ('sleeveR.slash', FLAT(right[1]), PX((35, 21), (36, 22), (35, 25), (36, 26), (38, 22), (39, 23), (38, 26), (39, 27)))]
    if plate:
        # Greatswords: a steel breastplate's shoulders, pauldrons over the sleeves.
        parts += [('padL', STEEL, O(8, 18, 20, 29)), ('padR', STEEL, O(30, 18, 42, 29)),
                  ('padL.rivet', FLAT(STEEL[2]), PX((11, 21), (14, 20), (17, 21))),
                  ('padR.rivet', FLAT(STEEL[2]), PX((33, 21), (36, 20), (39, 21)))]
    return parts


def arm(name, x0, y0, x1, y1, cloth):
    return (name, cloth, L(x0, y0, x1, y1, 4))


def morion(cx=25, cy=25):
    """The state trooper's helmet from above: a pointed brim fore and aft, a round dome,
    a crest along the middle."""
    return [('brim', STEEL, P((cx, cy - 12), (cx + 5, cy - 7), (cx + 6, cy), (cx + 5, cy + 6), (cx, cy + 10),
                             (cx - 5, cy + 6), (cx - 6, cy), (cx - 5, cy - 7))),
            ('dome', STEEL, O(cx - 5, cy - 5, cx + 4, cy + 4)),
            ('dome.comb', FLAT(STEEL[2]), R(cx - 1, cy - 10, cx, cy + 8))]


def feathered_hat(cx=25, cy=25, hat=CLOTH_RED, feather=FEATHER_WHITE, feather2=GOLD):
    """A champion's: a wide floppy hat and a big plume curling back over his right shoulder."""
    return [('hat', hat, O(cx - 9, cy - 8, cx + 8, cy + 8)),
            ('crown', hat, O(cx - 5, cy - 5, cx + 4, cy + 4)),
            ('crown.band', FLAT(GOLD[1]), PX(*[(cx - 5 + i, cy - 1) for i in (0, 9)])),
            ('plume', feather, P((cx + 1, cy - 3), (cx + 6, cy), (cx + 12, cy + 9), (cx + 10, cy + 12), (cx + 3, cy + 4))),
            ('plume2', feather2, P((cx + 2, cy + 1), (cx + 5, cy + 3), (cx + 8, cy + 11), (cx + 6, cy + 12), (cx + 1, cy + 5)))]


def great_helm(cx=25, cy=25, plume=CLOTH_RED):
    """A Greatsword's closed helm: steel, a visor slit across the front, a plume behind."""
    return [('plume', plume, P((cx - 2, cy), (cx + 2, cy), (cx + 2, cy + 9), (cx, cy + 10), (cx - 2, cy + 9))),
            ('helm', STEEL, O(cx - 6, cy - 6, cx + 5, cy + 5)),
            ('helm.slash', FLAT(OUTLINE), R(cx - 3, cy - 4, cx + 2, cy - 4)),
            ('helm.mark', FLAT(STEEL[2]), R(cx - 1, cy - 2, cx, cy + 3))]


def cap(cx=25, cy=25, colour=CLOTH_RED):
    """A gunner's soft cap over a crop of hair."""
    return [('head', HAIR, O(cx - 5, cy - 5, cx + 4, cy + 4)),
            ('capo', colour, O(cx - 5, cy - 3, cx + 4, cy + 5)),
            ('capo.mark', FLAT(colour[2]), R(cx - 5, cy, cx + 4, cy))]


# -- weapons. Each returns the arms, the weapon and the hands, drawn over the body. --
def w_halberd():
    return [arm('armL', 13, 24, 31, 15, CLOTH_GREY), arm('armR', 37, 25, 35, 31, CLOTH_WHITE),
            ('shaft', WOOD, R(32, 5, 33, 44)),
            ('blade', STEEL, P((34, 3), (40, 0), (42, 7), (40, 13), (34, 10))),
            ('blade.mark', FLAT(STEEL[2]), R(34, 4, 34, 9)),
            ('spike', STEEL, P((32, 0), (33, 0), (34, 5), (31, 5))),
            ('hook', STEEL, P((31, 6), (27, 4), (28, 8), (31, 9))),
            hand('handL', 33, 15), hand('handR', 33, 31)]


def w_spear():
    return [('shield', CLOTH_WHITE, O(5, 10, 23, 19)),
            ('shield.half', CLOTH_GREY, C(O(5, 10, 23, 19), 14, 0, 49, 49)),
            ('shield.boss', STEEL, O(12, 13, 15, 16)),
            arm('armR', 37, 25, 34, 30, CLOTH_WHITE),
            ('shaft', WOOD, R(33, 6, 34, 47)),
            ('point', STEEL, P((33, 0), (34, 0), (36, 4), (34, 9), (33, 9), (31, 4))),
            hand('handL', 15, 20), hand('handR', 34, 29)]


def w_handgun():
    return [arm('armL', 13, 24, 28, 12, CLOTH_GREY), arm('armR', 37, 25, 33, 28, CLOTH_WHITE),
            ('horn', IVORY, P((5, 30), (8, 28), (11, 35), (9, 40), (7, 39), (8, 35))),
            ('horn.mark', FLAT(BRASS[1]), PX((5, 30), (6, 29))),
            ('stock', WOOD, P((28, 14), (31, 14), (32, 30), (33, 34), (28, 34))),
            ('barrel', GUNMETAL, R(29, 0, 30, 22)),
            ('barrel.muzzle', FLAT(OUTLINE), PX((29, 0), (30, 0))),
            ('match', FLAT(RAG[0]), PX((32, 20), (33, 19))),
            hand('handL', 29, 12), hand('handR', 32, 28)]


def w_crossbow():
    return [arm('armL', 13, 24, 26, 13, CLOTH_GREY), arm('armR', 37, 25, 31, 27, CLOTH_WHITE),
            ('stock', WOOD, R(28, 5, 30, 30)),
            ('prod', WOOD, P((16, 9), (28, 4), (31, 4), (43, 9), (43, 11), (30, 7), (29, 7), (16, 11))),
            ('prod.string', FLAT(OUTLINE), L(17, 12, 28, 15) ),
            ('prod2.string', FLAT(OUTLINE), L(31, 15, 42, 12)),
            ('bolt', STEEL, R(29, 0, 29, 6)),
            ('stirrup', STEEL, R(27, 1, 31, 2)),
            hand('handL', 28, 14), hand('handR', 30, 27)]


def w_greatsword():
    return [arm('armL', 13, 24, 23, 25, CLOTH_GREY), arm('armR', 37, 25, 28, 22, CLOTH_WHITE),
            ('grip', LEATHER, L(21, 28, 27, 22, 2)),
            ('pommel', GOLD, O(19, 28, 22, 31)),
            ('guard', GOLD, L(25, 17, 33, 25, 2)),
            ('blade', STEEL, P((29, 19), (44, 2), (46, 1), (45, 4), (31, 21))),
            ('blade.mark', FLAT(STEEL[0]), L(30, 19, 44, 3)),
            hand('handL', 23, 26), hand('handR', 27, 23)]


def w_rammer():
    return [arm('armL', 13, 24, 30, 14, CLOTH_GREY), arm('armR', 37, 25, 34, 30, CLOTH_WHITE),
            ('shaft', WOOD, R(32, 7, 33, 46)),
            ('sponge', HIDE, R(30, 0, 35, 7)),
            ('sponge.mark', FLAT(SMOKE[0]), R(30, 0, 35, 1)),
            hand('handL', 32, 15), hand('handR', 33, 30)]


def w_sword(right=True):
    """A one-handed sword, point forward from the right hand."""
    return [arm('armR', 37, 25, 36, 16, CLOTH_WHITE),
            ('guard', GOLD, R(32, 14, 40, 15)),
            ('blade', STEEL, P((35, 13), (37, 13), (37, 3), (36, 0), (35, 3))),
            ('blade.mark', FLAT(STEEL[0]), R(36, 2, 36, 12)),
            hand('handR', 36, 17)]


def standard(field=CLOTH_WHITE, mark=CLOTH_RED, big=False):
    """The pole in his right hand, the flag streaming off to the right."""
    if big:
        x0, y0, x1, y1 = 32, 3, 49, 27
        mk = U(R(x0 + 2, y0 + 9, x1, y0 + 13), R(x0 + 10, y0, x0 + 13, y1))
        emb = (GOLD, O(x0 + 8, y0 + 7, x0 + 15, y0 + 15))
    else:
        x0, y0, x1, y1 = 35, 4, 49, 20
        mk = U(R(x0 + 2, y0 + 6, x1, y0 + 9), R(x0 + 7, y0, x0 + 10, y1))
        emb = None
    return [arm('armL', 13, 24, x0 - 1, 18, CLOTH_GREY), arm('armR', 37, 25, x0 + 1, 24, CLOTH_WHITE)] + \
        flag(x0, y0, x1, y1, field, (mark, mk), emb) + \
        [hand('handL', x0, 18), hand('handR', x0 + 1, 25)]


def drum(left_hand=True):
    return [('drum', CLOTH_RED, O(3, 14, 19, 28)),
            ('drum.skin', HIDE, O(5, 16, 17, 26)),
            ('drum.mark', FLAT(GOLD[1]), PX((4, 19), (4, 23), (18, 19), (18, 23), (8, 15), (14, 15), (8, 27), (14, 27))),
            arm('armL', 13, 24, 13, 19, CLOTH_GREY), arm('armR', 37, 25, 22, 19, CLOTH_WHITE),
            ('stickL', WOOD, L(12, 18, 9, 22, 1)), ('stickR', WOOD, L(21, 18, 13, 21, 1)),
            hand('handL', 13, 18), hand('handR', 22, 18)]


def horn(cx=25, metal=BRASS):
    """A long straight trumpet from his mouth forward, its bell at the front."""
    return [arm('armL', 13, 24, cx - 2, 12, CLOTH_GREY), arm('armR', 37, 25, cx + 2, 16, CLOTH_WHITE),
            ('tube', metal, R(cx - 1, 3, cx, 15)),
            ('bell', metal, O(cx - 4, 0, cx + 3, 5)),
            ('bell.muzzle', FLAT(metal[2]), O(cx - 2, 1, cx + 1, 3)),
            hand('handL', cx - 1, 11), hand('handR', cx + 1, 16)]


def trooper(weapon, head='morion', plate=False, cloak=None, extra=()):
    parts = []
    if cloak:
        parts.append(('cloak', cloak, P((11, 22), (39, 22), (44, 47), (25, 49), (6, 47))))
    parts += doublet(plate=plate)
    parts += [p for p in weapon if p[0].startswith('arm')]
    heads = {'morion': morion, 'hat': feathered_hat, 'greathelm': great_helm, 'cap': cap}
    parts += heads[head]() if isinstance(head, str) else head
    parts += [p for p in weapon if not p[0].startswith('arm')]
    return parts + list(extra)


def general():
    # Fancy armour: full steel over the doublet, gold edges, a red cloak, a plumed hat, sword.
    body = O(12, 18, 38, 35)
    parts = [('cloak', CLOTH_RED, P((10, 21), (40, 21), (46, 48), (25, 49), (4, 48))),
             ('cloak.mark', FLAT(GOLD[1]), U(L(10, 22, 4, 48), L(40, 22, 46, 48))),
             ('body', STEEL, body),
             ('padL', STEEL, O(7, 17, 20, 30)), ('padR', STEEL, O(30, 17, 43, 30)),
             ('padL.mark', FLAT(GOLD[0]), U(L(8, 22, 12, 18), L(9, 26, 15, 19))),
             ('padR.mark', FLAT(GOLD[0]), U(L(42, 22, 38, 18), L(41, 26, 35, 19))),
             arm('armR', 38, 24, 36, 16, STEEL)]
    parts += feathered_hat(hat=CLOTH_BLACK, feather=FEATHER_WHITE, feather2=CLOTH_BLUE)
    parts += [('plume3', GOLD, P((25, 20), (19, 26), (13, 32), (15, 34), (24, 25)))]
    parts += [p for p in w_sword() if not p[0].startswith('arm')]
    parts += [hand('handL', 12, 22, STEEL)]
    return parts


def captain_bsb():
    parts = [('body', STEEL, O(12, 18, 38, 35)),
             ('padL', STEEL, O(8, 18, 20, 29)), ('padR', STEEL, O(30, 18, 42, 29)),
             ('padL.mark', FLAT(GOLD[1]), L(9, 23, 13, 19)), ('padR.mark', FLAT(GOLD[1]), L(41, 23, 37, 19))]
    std = standard(field=CLOTH_RED, mark=CLOTH_WHITE, big=True)
    parts += [p for p in std if p[0].startswith('arm')]
    parts += feathered_hat(hat=CLOTH_BLACK, feather=CLOTH_WHITE, feather2=CLOTH_RED)
    parts += [p for p in std if not p[0].startswith('arm')]
    return parts


# -- cavalry: 60x120, horse's head at the top --
def horse(coat, barded=False, caparison=None, trim=None):
    parts = [('tail', MANE if not barded else MANE, P((27, 100), (33, 100), (35, 112), (30, 119), (25, 112))),
             ('legs', coat, U(O(11, 40, 19, 52), O(41, 40, 49, 52), O(12, 86, 20, 98), O(40, 86, 48, 98))),
             ('hooves', MANE, U(O(10, 38, 15, 42), O(45, 38, 50, 42), O(11, 96, 16, 100), O(44, 96, 49, 100))),
             ('horse', coat, O(13, 34, 47, 106)),
             ('neck', coat, P((21, 22), (39, 22), (42, 44), (18, 44))),
             ('head', coat, P((25, 2), (35, 2), (37, 10), (38, 26), (22, 26), (23, 10))),
             ('head.muzzle', FLAT(coat[2]), PX((27, 3), (32, 3))),
             ('ears', coat, U(P((22, 21), (24, 15), (26, 21)), P((34, 21), (36, 15), (38, 21))))]
    if not barded:
        parts += [('mane', MANE, R(29, 18, 30, 40))]
    if caparison:
        parts += [('trapper', caparison, P((10, 40), (50, 40), (52, 94), (47, 108), (13, 108), (8, 94)))]
        if trim:
            parts += [('trapper.mark', trim[0], trim[1])]
        parts += [('crinet', STEEL, P((22, 22), (38, 22), (40, 42), (20, 42))),
                  ('crinet.mark', FLAT(STEEL[2]), U(*[R(22, y, 38, y) for y in (27, 32, 37)])),
                  ('chanfron', STEEL, P((26, 3), (34, 3), (36, 12), (36, 24), (24, 24), (24, 12))),
                  ('chanfron.mark', FLAT(STEEL[2]), R(29, 5, 30, 22)),
                  ('chanfron.spike', FLAT(STEEL[0]), PX((29, 8), (30, 8)))]
    else:
        parts += [('saddle', LEATHER, O(17, 48, 43, 76)),
                  ('saddle.mark', FLAT(CLOTH_RED[1]), U(R(17, 61, 18, 63), R(42, 61, 43, 63)))]
    return parts


def knight(role=''):
    plume = {'champion': CLOTH_BLUE, '': CLOTH_RED}.get(role, CLOTH_RED)
    trim = (FLAT(CLOTH_WHITE[1]), U(L(10, 41, 8, 94), L(50, 41, 52, 94), R(13, 106, 47, 107), R(28, 46, 31, 106)))
    parts = horse(HORSE_GREY, barded=True, caparison=CLOTH_RED, trim=trim)
    oy = 38
    rider = [('body', STEEL, O(16, 16, 44, 35)),
             ('padL', STEEL, O(11, 15, 26, 29)), ('padR', STEEL, O(34, 15, 49, 29)),
             ('padL.rivet', FLAT(STEEL[2]), PX((17, 20), (20, 19), (23, 20))),
             ('padR.rivet', FLAT(STEEL[2]), PX((37, 20), (40, 19), (43, 20)))]
    big = role == 'champion'
    rider += [('plume', plume, P((28, 22), (32, 22), (34 + big, 36 + 2 * big), (30, 39 + 2 * big), (26 - big, 36 + 2 * big))),
              ('helm', STEEL, O(23, 15, 37, 29)),
              ('helm.slash', FLAT(OUTLINE), R(26, 18, 34, 18)),
              ('helm.mark', FLAT(STEEL[2]), R(29, 20, 30, 27))]
    if role == 'champion':
        rider += [('helm.crown', FLAT(GOLD[0]), PX((25, 21), (35, 21), (24, 23), (36, 23)))]
    # The shield on his left, face-on enough to read: red with a white bend.
    rider += [('armL', STEEL, L(15, 22, 12, 28, 5)),
              ('shield', CLOTH_WHITE, P((2, 14), (16, 14), (16, 26), (9, 34), (2, 26))),
              ('shield.mark', FLAT(CLOTH_RED[1]), U(R(8, 14, 10, 32), R(2, 20, 16, 22))),
              ('shield.rim', FLAT(STEEL[1]), U(R(5, 16, 17, 16)))]
    if role == 'standard':
        rider += [('armR', STEEL, L(42, 24, 44, 14, 4))] + \
            flag(44, 2, 59, 22, CLOTH_RED, (CLOTH_WHITE, U(R(46, 10, 59, 13), R(52, 2, 55, 22))), None) + \
            [hand('handR', 45, 13, STEEL)]
    elif role == 'musician':
        rider += [('armR', STEEL, L(42, 24, 33, 10, 4)),
                  ('tube', BRASS, R(29, -12, 30, 8)),
                  ('bell', BRASS, O(26, -16, 33, -10)),
                  ('bell.muzzle', FLAT(BRASS[2]), O(28, -15, 31, -12)),
                  ('banneret', CLOTH_RED, R(31, -6, 36, 0)),
                  hand('handR', 31, 9, STEEL)]
    else:
        rider += [('armR', STEEL, L(42, 24, 42, 18, 4)),
                  ('lance', WOOD, R(41, -36, 43, 40)),
                  ('lance.mark', FLAT(CLOTH_WHITE[0]), U(*[R(41, y, 43, y + 2) for y in range(-30, 10, 8)])),
                  ('tip', STEEL, P((41, -38), (43, -38), (44, -33), (40, -33))),
                  ('vamplate', STEEL, P((42, 10), (47, 18), (37, 18))),
                  hand('handR', 42, 19, STEEL)]
    return parts + moved(rider, 0, oy)


def pistolier(role=''):
    parts = horse(HORSE_BAY)
    oy = 40
    rider = [('body', CLOTH_WHITE, O(18, 18, 42, 35)),
             ('body.half', CLOTH_GREY, C(O(18, 18, 42, 35), 30, 0, 99, 999)),
             ('breast', STEEL, O(22, 18, 38, 30)),
             ('sleeveL', CLOTH_GREY, O(13, 19, 25, 31)), ('sleeveR', CLOTH_WHITE, O(35, 19, 47, 31)),
             ('armL', CLOTH_GREY, L(18, 24, 14, 10, 4)), ('armR', CLOTH_WHITE, L(42, 24, 46, 10, 4))]
    if role == 'champion':
        rider += feathered_hat(cx=30, cy=25)
    else:
        rider += [('helm', STEEL, O(25, 19, 35, 29)),
                  ('helm.brim', FLAT(STEEL[2]), R(25, 23, 35, 23)),
                  ('helm.mark', FLAT(STEEL[0]), R(29, 20, 30, 22)),
                  ('helm.mark2', FLAT(CLOTH_WHITE[0]), PX((26, 26), (27, 27), (33, 27), (34, 26)))]
    for x in (14, 46):
        rider += [('pistol' + str(x), GUNMETAL, R(x - 1, -2, x, 10)),
                  ('pistol' + str(x) + '.muzzle', FLAT(OUTLINE), PX((x - 1, -2), (x, -2))),
                  ('butt' + str(x), WOOD, O(x - 2, 9, x + 2, 14)),
                  hand('hand' + str(x), x, 10)]
    return parts + moved(rider, 0, oy)


# -- war machines, on transparent backgrounds, the business end up --
def great_cannon():
    w, h = 60, 100
    parts = [('trail', WOOD, P((24, 60), (36, 60), (34, 96), (26, 96))),
             ('trail.mark', FLAT(GUNMETAL[1]), U(R(26, 94, 34, 95), R(24, 70, 36, 70))),
             ('handspike', DARK_WOOD, R(29, 88, 31, 99)),
             ('carriage', WOOD, R(16, 48, 44, 72)),
             ('axle', GUNMETAL, R(6, 62, 54, 65)),
             ('wheelL', WOOD, R(1, 46, 8, 82)), ('wheelR', WOOD, R(51, 46, 58, 82)),
             ('wheelL.mark', FLAT(GUNMETAL[1]), U(R(1, 46, 1, 82), R(3, 50, 6, 50), R(3, 57, 6, 57), R(3, 70, 6, 70), R(3, 77, 6, 77))),
             ('wheelR.mark', FLAT(GUNMETAL[1]), U(R(58, 46, 58, 82), R(53, 50, 56, 50), R(53, 57, 56, 57), R(53, 70, 56, 70), R(53, 77, 56, 77))),
             ('hubL', GUNMETAL, R(3, 61, 7, 66)), ('hubR', GUNMETAL, R(52, 61, 56, 66)),
             ('barrel', BRONZE, P((25, 2), (35, 2), (37, 30), (39, 62), (36, 72), (24, 72), (21, 62), (23, 30))),
             ('barrel.mark', FLAT(BRONZE[0]), U(R(24, 12, 36, 13), R(23, 34, 37, 35), R(22, 54, 38, 55))),
             ('cascabel', BRONZE, O(27, 71, 33, 77)),
             ('muzzle', BRONZE, R(23, 0, 37, 5)),
             ('bore', POWDER, O(27, 0, 33, 4)),
             ('trunnion', GUNMETAL, R(19, 56, 41, 59)),
             ('wedge', DARK_WOOD, R(26, 78, 34, 82)),
             ('crest', GOLD, O(27, 42, 33, 48))]
    return (w, h), parts


def volley():
    """The Volley Volley Gun: a two-wheeled carriage carrying three banks of three barrels,
    fanned slightly, muzzles forward (up); the crank that turns the banks at the back."""
    w, h = 60, 100
    parts = [('trail', WOOD, P((24, 62), (36, 62), (34, 94), (26, 94))),
             ('trail.mark', FLAT(GUNMETAL[1]), U(R(26, 92, 34, 93), R(24, 74, 36, 74))),
             ('carriage', WOOD, R(12, 50, 48, 70)),
             ('axle', GUNMETAL, R(5, 62, 55, 65)),
             ('wheelL', WOOD, R(1, 48, 8, 82)), ('wheelR', WOOD, R(52, 48, 59, 82)),
             ('wheelL.mark', FLAT(GUNMETAL[1]), U(R(1, 48, 1, 82), R(3, 52, 6, 52), R(3, 59, 6, 59), R(3, 71, 6, 71), R(3, 78, 6, 78))),
             ('wheelR.mark', FLAT(GUNMETAL[1]), U(R(59, 48, 59, 82), R(54, 52, 57, 52), R(54, 59, 57, 59), R(54, 71, 57, 71), R(54, 78, 57, 78))),
             ('hubL', GUNMETAL, R(3, 61, 7, 66)), ('hubR', GUNMETAL, R(53, 61, 57, 66))]
    # three banks of three barrels, fanned: each bank a block of three tubes with dark seams
    # between them, a reinforcing band, and three muzzle holes across its front
    for k, (bx, fx, top, metal) in enumerate(((14, 10, 10, BRONZE), (24, 24, 4, GUNMETAL), (34, 38, 10, BRONZE))):
        def at(t, j):   # x of seam j (0..3) at fraction t from breech (0) to muzzle (1)
            return round(bx + (fx - bx) * t + j * 4)
        y = lambda t: round(56 + (top - 56) * t)
        parts += [('bank%d' % k, metal, P((at(0, 0), 56), (at(0, 3) - 1, 56), (at(1, 3) - 1, top), (at(1, 0), top))),
                  ('bank%d.mark' % k, FLAT(metal[2]), U(L(at(0, 1), 56, at(1, 1), top), L(at(0, 2), 56, at(1, 2), top))),
                  ('bank%d.band' % k, FLAT(GUNMETAL[1] if metal is BRONZE else BRONZE[1]),
                   U(L(at(0.75, 0), y(0.75), at(0.75, 3) - 1, y(0.75), 2), L(at(0.3, 0), y(0.3), at(0.3, 3) - 1, y(0.3), 2))),
                  ('bank%d.muzzle' % k, FLAT(OUTLINE), PX(*[(at(1, j) + 1, top + 1) for j in range(3)] + [(at(1, j) + 2, top + 1) for j in range(3)]))]
    parts += [              ('breech', BRONZE, R(15, 52, 45, 60)),
              ('breech.mark', FLAT(BRONZE[2]), U(R(25, 52, 25, 60), R(35, 52, 35, 60))),
              ('hub', GUNMETAL, O(26, 58, 34, 66)),
              ('crankshaft', GUNMETAL, R(29, 66, 30, 80)),
              ('crank', GUNMETAL, R(29, 78, 38, 80)),
              ('handle', DARK_WOOD, R(36, 76, 39, 85)),
              ('crest', GOLD, O(27, 44, 33, 50))]
    return (w, h), parts


def mortar():
    w, h = 50, 70
    parts = [('bed', WOOD, R(8, 24, 41, 66)),
             ('bed.mark', FLAT(WOOD[2]), U(R(8, 34, 41, 34), R(8, 46, 41, 46), R(8, 58, 41, 58))),
             ('cheekL', DARK_WOOD, R(6, 20, 13, 64)), ('cheekR', DARK_WOOD, R(36, 20, 43, 64)),
             ('cheekL.rivet', FLAT(GUNMETAL[0]), PX((9, 24), (9, 40), (9, 58))),
             ('cheekR.rivet', FLAT(GUNMETAL[0]), PX((40, 24), (40, 40), (40, 58))),
             ('wheelL', WOOD, R(1, 50, 6, 68)), ('wheelR', WOOD, R(43, 50, 48, 68)),
             ('barrel', BRONZE, P((14, 30), (36, 30), (38, 8), (12, 8))),
             ('barrel.mark', FLAT(BRONZE[0]), R(13, 20, 37, 21)),
             ('trunnion', GUNMETAL, R(9, 30, 40, 34)),
             ('mouth', BRONZE, O(9, 1, 41, 22)),
             ('bore', POWDER, O(14, 5, 36, 18)),
             ('shell', GUNMETAL, O(18, 50, 26, 58)), ('shell2', GUNMETAL, O(26, 54, 33, 61)),
             ('shell.muzzle', FLAT(BRASS[0]), PX((22, 50), (29, 54)))]
    return (w, h), parts


# ==== ORCS & GOBLINS =======================================================================
def orc_body(skin=ORC, vest=BLACK_IRON, s=0, cx=25):
    """An Orc, hunched: huge shoulders, the head pushed forward, low. s widens him."""
    torso = O(cx - 18 - s, 15 - s // 2, cx + 18 + s, 38 + s)
    parts = [('body', skin, torso),
             ('vest', vest, M(P((cx - 9 - s // 2, 20), (cx + 9 + s // 2, 20), (cx + 11 + s // 2, 37 + s), (cx - 11 - s // 2, 37 + s)),
                              M(R(0, 0, 99, 99), torso))),
             ('vest.rivet', FLAT(vest[0]), PX((cx - 6, 25), (cx + 6, 25), (cx - 7, 32), (cx + 7, 32))),
             ('strap', LEATHER, L(cx - 14 - s, 19, cx + 12 + s, 34 + s, 3))]
    return parts


def orc_head(skin=ORC, cx=25, cy=15, s=0, helm=None, horns=False):
    parts = [('head', skin, O(cx - 7 - s, cy - 7 - s, cx + 6 + s, cy + 6 + s)),
             ('jaw', skin, O(cx - 6 - s, cy - 10 - s, cx + 5 + s, cy - 2)),
             ('tooth', FLAT(IVORY[0]), PX((cx - 5 - s, cy - 9 - s), (cx - 5 - s, cy - 10 - s), (cx + 4 + s, cy - 9 - s), (cx + 4 + s, cy - 10 - s))),
             ('eye', EYE, PX((cx - 3, cy - 5 - s), (cx + 2, cy - 5 - s))),
             ('brow', FLAT(skin[2]), R(cx - 4, cy - 6 - s, cx + 3, cy - 6 - s))]
    if helm:
        parts += [('helm', helm, O(cx - 6 - s, cy - 3, cx + 5 + s, cy + 6 + s)),
                  ('helm.rivet', FLAT(helm[0]), PX((cx - 1, cy - 1), (cx - 1, cy + 3), (cx - 4, cy + 1), (cx + 3, cy + 1)))]
    if horns:
        parts += [('horns', IVORY, U(P((cx - 6 - s, cy), (cx - 13 - s, cy - 6), (cx - 11 - s, cy - 8), (cx - 5 - s, cy - 3)),
                                     P((cx + 5 + s, cy), (cx + 12 + s, cy - 6), (cx + 10 + s, cy - 8), (cx + 4 + s, cy - 3))))]
    return parts


def choppa(x, y, skin=ORC, big=False, name='choppa'):
    """A cleaver held point-forward in a fist at (x, y)."""
    b = 2 if big else 0
    return [(name + 'haft', LEATHER, R(x - 1, y - 6, x, y + 3)),
            (name, CHOPPA, P((x - 2, y - 6), (x - 2, y - 17 - b * 2), (x + 3 + b, y - 20 - b * 2), (x + 6 + b, y - 15 - b), (x + 2, y - 6))),
            (name + '.mark', FLAT(CHOPPA[2]), U(L(x - 1, y - 7, x - 1, y - 16 - b * 2), PX((x + 4 + b, y - 15), (x + 1, y - 12)))),
            hand(name + 'fist', x, y + 1, skin, 3)]


def orc_shield(x0=2, y0=8, colour=RAG):
    return [('shield', colour, O(x0, y0, x0 + 17, y0 + 9)),
            ('shield.check', FLAT(YELLOW[1]), U(R(x0 + 3, y0 + 2, x0 + 5, y0 + 4), R(x0 + 9, y0 + 2, x0 + 11, y0 + 4),
                                                 R(x0 + 6, y0 + 5, x0 + 8, y0 + 7), R(x0 + 12, y0 + 5, x0 + 14, y0 + 7))),
            ('shield.boss', IRON, O(x0 + 7, y0 + 3, x0 + 10, y0 + 6))]


def orc(role='', s=0, skin=ORC, vest=IRON, cx=25):
    parts = orc_body(skin=skin, vest=vest, s=s, cx=cx)
    boss = role == 'champion'
    parts += [('armL', skin, L(cx - 15 - s, 22, cx - 15 - s, 15, 6)),
              ('armR', skin, L(cx + 15 + s, 24, cx + 14 + s, 19, 6))]
    if role == 'standard':
        parts += orc_head(skin, cx=cx, s=s)
        parts += [('armR', skin, L(cx + 15 + s, 24, cx + 13 + s, 12, 6))] + \
            flag(cx + 13 + s, 2, 49, 30, CLOTH_BLACK, None, (RAG, O(cx + 18, 8, cx + 23 + (49 - cx - 25 - s) // 2, 20)), ragged=True) + \
            [hand('fistR', cx + 14 + s, 12, skin, 3)] + orc_shield(cx - 23 - s, 6)
        parts += [('banner.check', FLAT(YELLOW[1]), U(*[R(x, y, x + 2, y + 2) for x, y in ((cx + 23, 10), (cx + 20, 13), (cx + 23, 16))]))]
        return parts
    if role == 'musician':
        parts += [('drum', LEATHER, O(cx - 23 - s, 4, cx - 5, 20)),
                  ('drum.skin', HIDE, O(cx - 21 - s, 6, cx - 7, 18)),
                  ('drum.mark', FLAT(RAG[1]), U(L(cx - 20, 8, cx - 8, 16, 2))),
                  ('drum.check', FLAT(IVORY[0]), PX((cx - 22 - s, 12), (cx - 6, 12), (cx - 14, 5), (cx - 14, 19)))]
        parts += orc_head(skin, cx=cx, s=s)
        parts += [('stickL', IVORY, L(cx - 15 - s, 14, cx - 15, 8, 2)), hand('fistL', cx - 15 - s, 15, skin, 3),
                  ('armR2', skin, L(cx + 15 + s, 24, cx + 4, 14, 6)),
                  ('stickR', IVORY, L(cx + 3, 12, cx - 7, 9, 2)), hand('fistR', cx + 3, 13, skin, 3)]
        return parts
    parts += orc_head(skin, cx=cx, s=s, helm=BLACK_IRON if boss else None, horns=boss)
    parts += orc_shield(cx - 23 - s, 6)
    parts += choppa(cx + 14 + s, 21, skin, big=boss)
    return parts


def orc_archer():
    cx = 25
    parts = orc_body(vest=LEATHER)
    parts += [('quiver', LEATHER, R(30, 30, 37, 44)),
              ('quiver.mark', FLAT(RAG[0]), PX((31, 30), (33, 30), (35, 30), (32, 29), (34, 29))),
              ('armL', ORC, L(10, 22, 18, 9, 6)), ('armR', ORC, L(40, 24, 29, 15, 6))]
    parts += orc_head()
    parts += [('bow', WOOD, U(L(3, 13, 10, 7, 3), L(10, 7, 18, 4, 3), L(18, 4, 26, 7, 3), L(26, 7, 33, 13, 3))),
              ('bow.string', FLAT(HIDE[2]), U(L(5, 13, 18, 15), L(18, 15, 31, 13))),
              ('arrow', WOOD, R(18, 1, 18, 15)),
              ('arrowhead', CHOPPA, P((17, 0), (19, 0), (18, -2))),
              ('fletch', FLAT(RAG[0]), PX((17, 14), (19, 14), (17, 15), (19, 15))),
              hand('fistL', 18, 7, ORC, 3), hand('fistR', 21, 15, ORC, 3)]
    # The arrow tip on the canvas: move the bow forward 1px is enough.
    return parts


def warboss():
    parts = orc_body(skin=BOSS_ORC, vest=BLACK_IRON, s=5)
    parts += [('padL', BLACK_IRON, O(1, 13, 17, 29)), ('padR', BLACK_IRON, O(33, 13, 49, 29)),
              ('padL.rivet', FLAT(BLACK_IRON[0]), PX((5, 17), (9, 15), (13, 17), (4, 22))),
              ('padR.rivet', FLAT(BLACK_IRON[0]), PX((37, 17), (41, 15), (45, 17), (46, 22))),
              ('padL.check', FLAT(RAG[0]), U(R(6, 20, 8, 22), R(10, 23, 12, 25))),
              ('armL', BOSS_ORC, L(8, 18, 6, 10, 7))]
    parts += orc_head(BOSS_ORC, s=2, cy=14, helm=BLACK_IRON, horns=True)
    parts += [hand('fistL', 6, 9, BOSS_ORC, 4),
              ('armR', BOSS_ORC, L(42, 22, 41, 18, 7))]
    # The big choppa: a slab of iron as long as he is wide, point forward.
    parts += [('haft', LEATHER, R(40, 14, 42, 26)),
              ('choppa', CHOPPA, P((37, 15), (37, 3), (42, 0), (48, 1), (48, 9), (44, 15))),
              ('choppa.mark', FLAT(CHOPPA[2]), U(L(38, 14, 38, 4), PX((45, 4), (43, 8), (46, 10)))),
              ('choppa.tooth', FLAT(OUTLINE), PX((48, 4), (48, 7), (47, 5))),
              hand('fistR', 41, 19, BOSS_ORC, 4)]
    return parts


def bigboss_bsb():
    parts = orc_body(skin=BOSS_ORC, vest=BLACK_IRON, s=3)
    parts += [('padL', BLACK_IRON, O(3, 14, 17, 28)),
              ('padL.rivet', FLAT(BLACK_IRON[0]), PX((7, 17), (11, 16), (14, 18)))]
    parts += [('armL', BOSS_ORC, L(9, 20, 9, 13, 6)), ('armR', BOSS_ORC, L(41, 24, 32, 10, 6))]
    parts += orc_head(BOSS_ORC, s=1, cy=15, helm=IRON)
    parts += choppa(9, 18, BOSS_ORC, name='choppaL')
    # The big ragged banner: black, red and yellow checks, a skull-ish moon of bone.
    parts += flag(31, 1, 49, 40, CLOTH_BLACK, None, None, ragged=True)
    parts += [('flag.check', FLAT(YELLOW[1]), U(*[R(x, y, x + 2, y + 2) for y in range(4, 37, 6) for x in ((36, 42) if (y // 6) % 2 else (39, 45))])),
              ('flag.mark', FLAT(RAG[0]), U(*[R(x, y, x + 2, y + 2) for y in range(7, 37, 6) for x in ((36, 42) if (y // 6) % 2 else (39, 45))])),
              ('trophy', IVORY, O(29, 6, 34, 11)), ('trophy.eye', FLAT(OUTLINE), PX((30, 8), (32, 8))),
              hand('fistR', 32, 10, BOSS_ORC, 3)]
    return parts


def black_orc(role=''):
    # 60x60 base. Bigger, all dark iron: plates on both shoulders, a helm, two choppas.
    cx = 30
    sk = BOSS_ORC
    parts = orc_body(skin=sk, vest=BLACK_IRON, s=4, cx=cx)
    parts = [(n, m, shifted(s, 0, 5)) for n, m, s in parts]
    parts += [('padL', BLACK_IRON, O(5, 18, 23, 35)), ('padR', BLACK_IRON, O(37, 18, 55, 35)),
              ('padL.rivet', FLAT(BLACK_IRON[0]), PX((9, 22), (13, 20), (18, 22), (8, 27))),
              ('padR.rivet', FLAT(BLACK_IRON[0]), PX((41, 22), (46, 20), (51, 22), (52, 27))),
              ('padL.mark', FLAT(BLACK_IRON[2]), L(7, 30, 21, 24)), ('padR.mark', FLAT(BLACK_IRON[2]), L(53, 30, 39, 24))]
    boss = role == 'champion'
    if role == 'standard':
        parts += [('armL', sk, L(12, 26, 12, 18, 7))]
        parts += orc_head(sk, cx=cx, cy=20, s=2, helm=BLACK_IRON)
        parts += choppa(12, 22, sk, name='choppaL')
        parts += [('armR', sk, L(48, 28, 42, 14, 7))] + \
            flag(42, 2, 59, 34, CLOTH_BLACK, (RAG, U(*[R(x, y, x + 3, y + 3) for x, y in ((46, 6), (52, 12), (46, 18), (52, 24))])),
                 None, ragged=True) + [hand('fistR', 43, 14, sk, 3)]
        return parts
    if role == 'musician':
        parts += [('drum', BLACK_IRON, O(2, 4, 24, 24)), ('drum.skin', HIDE, O(5, 7, 21, 21)),
                  ('drum.mark', FLAT(RAG[1]), U(L(7, 9, 19, 19, 2), L(19, 9, 7, 19, 2))),
                  ('drum.rivet', FLAT(BLACK_IRON[0]), PX((3, 14), (23, 14), (13, 5), (13, 23)))]
        parts += [('armL', sk, L(12, 26, 10, 18, 7))]
        parts += orc_head(sk, cx=cx, cy=20, s=2, helm=BLACK_IRON)
        parts += [('stickL', IVORY, L(10, 18, 14, 10, 2)), hand('fistL', 10, 19, sk, 3),
                  ('armR', sk, L(48, 28, 30, 12, 7)),
                  ('stickR', IVORY, L(29, 11, 18, 14, 2)), hand('fistR', 29, 11, sk, 3)]
        return parts
    parts += [('armL', sk, L(12, 26, 12, 20, 7)), ('armR', sk, L(48, 26, 48, 20, 7))]
    parts += orc_head(sk, cx=cx, cy=20, s=2, helm=BLACK_IRON, horns=boss)
    if boss:
        parts += [('helm.check', FLAT(RAG[0]), PX((cx - 1, 13), (cx, 13), (cx - 1, 14), (cx, 14)))]
    parts += choppa(12, 24, sk, big=boss, name='choppaL') + choppa(48, 24, sk, big=boss, name='choppaR')
    return parts


# -- goblins --
def night_goblin(role=''):
    cx = 25
    boss = role == 'champion'
    b = 1 if boss else 0
    parts = [('robe', ROBE, O(14 - b, 22, 36 + b, 40 + b)),
             ('armL', ROBE, L(17, 27, 13, 21, 4)), ('armR', ROBE, L(33, 27, 34, 22, 4))]
    if role == 'standard':
        parts = parts[:2] + [('armR', ROBE, L(33, 27, 33, 16, 4))]
    hood = U(O(17 - b, 18, 33 + b, 34 + b), P((19, 23), (cx, 8 - 3 * b), (31, 23)))
    trim = CLOTH_RED if boss else ROBE
    parts += [('hood', ROBE, hood),
              ('hood.mark', FLAT(ROBE[0]), L(cx, 10 - 3 * b, cx, 24)),
              ('hood.slash', FLAT(trim[1] if boss else ROBE[2]), U(L(19, 31, 31, 31), L(18, 29, 19, 31), L(32, 29, 31, 31)) if boss
               else PX((22, 30), (28, 30)))]
    # The nose just pokes out at the front of the hood, under the tip.
    shield = [('shield', WOOD, O(5, 15, 19, 25)),
              ('shield.mark', MOON, O(9, 17, 15, 23)),
              ('shield.eye', FLAT(OUTLINE), PX((11, 19), (13, 19))),
              hand('handL', 14, 21, GOBBO)]
    if role == 'standard':
        parts += shield + flag(34, 2, 49, 26, ROBE, None, (MOON, O(39, 7, 47, 15)), ragged=True) + \
            [('flag.eye', FLAT(EYE[0]), PX((41, 10), (44, 10))), hand('handR', 34, 16, GOBBO)]
    elif role == 'musician':
        parts += [('armL', ROBE, L(17, 27, 21, 19, 4)), ('armR', ROBE, L(33, 27, 29, 19, 4)),
                  ('horn', IVORY, P((22, 18), (28, 18), (31, 10), (34, 4), (38, 3), (37, 7), (33, 12), (29, 19))),
                  ('horn.mark', FLAT(IVORY[2]), U(L(29, 14, 32, 15), L(32, 9, 35, 10))),
                  ('horn.muzzle', FLAT(OUTLINE), PX((36, 4), (37, 5))),
                  hand('handL', 22, 18, GOBBO), hand('handR', 29, 19, GOBBO)]
    else:
        parts += shield
        tip = 2 if boss else 0
        if boss:
            # The boss swaps the spear for a long curved blade.
            parts += [('blade', CHOPPA, P((33, 20), (33, 8), (35, 2), (37, 3), (36, 9), (35, 20))),
                      ('guard', BRASS, R(31, 20, 37, 21)),
                      hand('handR', 34, 22, GOBBO)]
        else:
            parts += [('shaft', WOOD, R(34, 5, 34, 44)),
                      ('point', CHOPPA, P((34, 0), (36, 4), (34, 8), (32, 4))),
                      hand('handR', 34, 22, GOBBO)]
    return parts


def fanatic():
    """A Night Goblin Fanatic, seen from above mid-spin: hood and robe in the middle, both hands
    gripping a chain that swings out to a huge spiked iron ball near the edge of the base."""
    cx = 25
    bx, by = 39, 10
    spikes = U(*[P((bx + dx * 5, by + dy * 5), (bx + dx * 9, by + dy * 9), (bx + dx * 5 + dy * 2, by + dy * 5 - dx * 2))
                 for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0))],
               *[P((bx + dx * 4, by + dy * 4), (bx + dx * 7, by + dy * 7), (bx + dx * 4, by + dy * 6)) for dx, dy in ((1, 1), (1, -1), (-1, 1), (-1, -1))])
    parts = [('robe', ROBE, O(15, 21, 35, 39)),
             ('armL', ROBE, L(18, 26, 22, 18, 4)), ('armR', ROBE, L(32, 26, 28, 18, 4)),
             ('hood', ROBE, U(O(17, 18, 33, 34), P((19, 23), (cx, 9), (31, 23)))),
             ('hood.mark', FLAT(ROBE[0]), L(cx, 11, cx, 24)),
             ('hood.eyes', FLAT(EYE[0]), PX((22, 30), (28, 30))),
             ('spikes', IRON, spikes),
             ('chain', IRON, U(L(25, 16, 30, 14, 2), L(30, 14, bx - 4, by + 3, 2))),
             ('chain.links', FLAT(IRON[2]), PX((27, 15), (30, 14), (33, 13))),
             ('ball', BLACK_IRON, O(bx - 6, by - 6, bx + 6, by + 6)),
             ('ball.shine', FLAT(BLACK_IRON[0]), PX((bx - 2, by - 3), (bx - 3, by - 2), (bx - 3, by - 3))),
             hand('handL', 23, 17, GOBBO), hand('handR', 27, 17, GOBBO)]
    return parts


def cave beast(cx, cy, r, teeth=7):
    """A cave cave beast from above: a round red ball that is mostly mouth — the gaping gob at the
    front (top), a row of teeth, two beady eyes behind it, stubby feet at the back."""
    mouth = O(cx - r + 3, cy - r + 1, cx + r - 3, cy - r // 3)
    my0, my1 = cy - r + 2, cy - r // 3 - 1
    t = max(1, r // 12)           # fang half-width
    e = max(1, r // 10)           # eye size
    xs = [cx - r + 7 + i * (2 * r - 14) // max(1, teeth - 1) for i in range(teeth)]
    return [('feet', CAVE BEAST, U(O(cx - r + 1, cy + r - 6, cx - r // 3, cy + r + 1), O(cx + r // 3, cy + r - 6, cx + r - 1, cy + r + 1))),
            ('cave-beast', CAVE BEAST, O(cx - r, cy - r, cx + r, cy + r)),
            ('cave beast.wart', FLAT(CAVE BEAST[0]), PX((cx - r // 2, cy + r // 3), (cx + r // 2, cy + r // 4), (cx, cy + r // 2), (cx - r // 4, cy))),
            ('cave beast.mark', FLAT(CAVE BEAST[2]), PX((cx - r // 2 + 1, cy + r // 3 + 1), (cx + r // 2 + 1, cy + r // 4 + 1))),
            ('gob', GUM, mouth),
            ('fang', IVORY, U(*[P((x - t, my0 + 1), (x + t, my0 + 1), (x, my0 + 1 + 2 * t)) for x in xs] +
                                [P((x - t, my1 - 1), (x + t, my1 - 1), (x, my1 - 1 - 2 * t)) for x in xs[1:-1]])),
            ('eyes', FLAT((0xf8, 0xe0, 0x40)), U(O(cx - r // 2 - e, cy - r // 3 + 2, cx - r // 2 + e, cy - r // 3 + 2 + e), O(cx + r // 2 - e, cy - r // 3 + 2, cx + r // 2 + e, cy - r // 3 + 2 + e))),
            ('eyes.mark', FLAT(OUTLINE), PX((cx - r // 2, cy - r // 3 + 2 + e // 2), (cx + r // 2, cy - r // 3 + 2 + e // 2)))]


def cave-beast_hopper(role=''):
    """A Night Goblin bouncing on a cave-beast: the cave beast fills the base, the hooded rider sits on its
    back clutching its horns; the boss has the red-trimmed hood and a horned helm point."""
    boss = role == 'champion'
    parts = cave beast(25, 26, 18)
    parts += [('horns', IVORY, U(P((15, 18), (9, 9), (13, 17)), P((35, 18), (41, 9), (37, 17))))]
    parts += [('robe', ROBE, O(17, 24, 33, 40)),
              ('hood', ROBE, U(O(18, 22, 32, 36), P((20, 27), (25, 14 - 3 * boss), (30, 27)))),
              ('hood.mark', FLAT(ROBE[0]), L(25, 16 - 3 * boss, 25, 27)),
              ('hood.slash', FLAT(CLOTH_RED[1] if boss else ROBE[2]), U(L(20, 33, 30, 33)) if boss else PX((22, 32), (28, 32))),
              hand('handL', 15, 19, GOBBO), hand('handR', 35, 19, GOBBO)]
    return parts


def mangler_cave-beasts():
    """Two great cave beasts chained together on a 50x75 base (100x150 px): the front one biting
    forward, the rear one tumbling behind, spiked iron balls swinging on the chain between."""
    front = cave beast(50, 44, 40, teeth=11)
    rear = [(n.replace('cave-beast', 'squigB', 1) if n.startswith('cave-beast') else n + 'B', m, sh) for n, m, sh in cave beast(46, 112, 33, teeth=9)]
    parts = rear + front
    parts += [('chain', IRON, U(L(18, 70, 14, 96, 3), L(14, 96, 30, 116, 3), L(82, 76, 90, 100, 3), L(90, 100, 76, 120, 3))),
              ('chain.links', FLAT(IRON[2]), PX((17, 78), (15, 88), (20, 104), (26, 112), (85, 84), (88, 94), (84, 108), (79, 116))),
              ('ballA', BLACK_IRON, O(2, 92, 22, 112)), ('ballA.mark', FLAT(BLACK_IRON[0]), PX((7, 96), (8, 97), (7, 98))),
              ('spikeA', IRON, U(P((12, 86), (15, 93), (9, 93)), P((-1, 102), (4, 99), (4, 105)), P((12, 118), (9, 111), (15, 111)))),
              ('ballB', BLACK_IRON, O(80, 96, 100, 116)), ('ballB.mark', FLAT(BLACK_IRON[0]), PX((85, 100), (86, 101), (85, 102))),
              ('spikeB', IRON, U(P((90, 90), (93, 97), (87, 97)), P((90, 122), (87, 115), (93, 115))))]
    return parts


def warrior_priest(god='founder'):
    """A Warrior Priest from above: bald head, heavy robes over armour (white and gold for Founder, a
    wolf pelt over grey for Wolffather), a big two-handed warhammer held forward."""
    cx = 25
    robe = CLOTH_WHITE if god == 'founder' else CLOTH_GREY
    parts = [('robe', robe, P((12, 22), (38, 22), (42, 46), (25, 48), (8, 46))),
             ('robe.mark', FLAT(GOLD[1] if god == 'founder' else CLOTH_BLACK[0]), U(L(25, 24, 25, 47), L(12, 30, 38, 30))),
             ('body', STEEL, O(13, 17, 37, 34))]
    if god == 'wolffather':
        parts += [('pelt', WOLF, P((9, 18), (41, 18), (44, 30), (36, 36), (25, 32), (14, 36), (6, 30))),
                  ('pelt.mark', FLAT(WOLF[2]), PX((14, 22), (20, 25), (30, 25), (36, 22), (25, 28))),
                  ('wolfhead', WOLF, P((18, 12), (22, 4), (25, 8), (28, 4), (32, 12), (30, 20), (20, 20))),
                  ('wolfhead.eye', FLAT((0xf8, 0xe0, 0x40)), PX((22, 13), (28, 13)))]
    else:
        parts += [('head', SKIN, O(19, 11, 31, 23)), ('head.mark', FLAT(SKIN[0]), PX((23, 14), (24, 14))),
                  ('comet', GOLD, P((22, 26), (25, 21), (28, 26), (25, 31)))]
    parts += [('haft', DARK_WOOD, R(24, 2, 26, 24)),
              ('hammer', STEEL if god == 'founder' else BLACK_IRON, R(17, 0, 33, 7)),
              ('hammer.mark', FLAT(GOLD[0] if god == 'founder' else STEEL[0]), U(R(19, 2, 21, 4), R(29, 2, 31, 4))),
              hand('handL', 22, 20, SKIN), hand('handR', 28, 20, SKIN)]
    return parts


def griffon_rider():
    """A General of the Empire on an Imperial Griffon, 60x100 base (120x200 px), from above: the
    eagle head and beak at the front, great feathered wings spread to either side, the lion's body,
    paws and tail behind, the General in the saddle between the wings."""
    cx = 60
    feathers = U(*[L(cx + sgn * (18 + i * 9), 78 + i * 3, cx + sgn * (26 + i * 9), 118 + i * 2, 2) for sgn in (-1, 1) for i in range(5)])
    parts = [('tail', LION, U(L(cx, 160, cx + 10, 190, 6))), ('tail.tuft', WING_BROWN, O(cx + 4, 184, cx + 18, 198)),
             ('pawRB', LION, O(cx + 14, 150, cx + 32, 168)), ('pawLB', LION, O(cx - 32, 150, cx - 14, 168)),
             ('wingL', WING_BROWN, P((cx - 12, 64), (cx - 58, 70), (cx - 60, 96), (cx - 54, 124), (cx - 20, 116))),
             ('wingR', WING_BROWN, P((cx + 12, 64), (cx + 58, 70), (cx + 60, 96), (cx + 54, 124), (cx + 20, 116))),
             ('wing.mark', FLAT(WING_BROWN[2]), feathers),
             ('body', LION, O(cx - 24, 56, cx + 24, 166)),
             ('body.mark', FLAT(LION[0]), PX((cx - 10, 130), (cx + 8, 140), (cx - 4, 150), (cx + 12, 120))),
             ('clawL', FEATHER_GRIFFON, O(cx - 30, 40, cx - 14, 58)), ('clawR', FEATHER_GRIFFON, O(cx + 14, 40, cx + 30, 58)),
             ('clawL.mark', FLAT(OUTLINE), PX((cx - 28, 41), (cx - 23, 40), (cx - 18, 41))), ('clawR.mark', FLAT(OUTLINE), PX((cx + 18, 41), (cx + 23, 40), (cx + 28, 41))),
             ('neck', FEATHER_GRIFFON, O(cx - 18, 30, cx + 18, 70)),
             ('head', FEATHER_GRIFFON, O(cx - 13, 10, cx + 13, 38)),
             ('beak', YELLOW, P((cx - 6, 14), (cx, 0), (cx + 6, 14))),
             ('eyes', FLAT(OUTLINE), PX((cx - 7, 18), (cx + 6, 18))),
             ('saddle', CLOTH_RED, O(cx - 16, 70, cx + 16, 108)), ('saddle.mark', FLAT(GOLD[0]), U(L(cx - 15, 89, cx + 15, 89)))]
    return parts + moved(general(), cx - 25, 64)


def wyvern_rider():
    """An Orc Warboss on a Wyvern, 50x100 base (100x200 px): the long neck and fanged head
    reaching forward, leathery wings spread wide, the scaly body, the barbed tail behind."""
    cx = 50
    parts = [('tail', WYVERN, U(L(cx, 150, cx - 8, 182, 7), L(cx - 8, 182, cx + 4, 196, 4))), ('tail.barb', BONE if 'BONE' in globals() else IVORY, P((cx + 2, 190), (cx + 12, 199), (cx - 2, 198))),
             ('wingL', WYVERN_WING, P((cx - 10, 70), (cx - 50, 56), (cx - 48, 90), (cx - 40, 118), (cx - 14, 120))),
             ('wingR', WYVERN_WING, P((cx + 10, 70), (cx + 50, 56), (cx + 48, 90), (cx + 40, 118), (cx + 14, 120))),
             ('wing.mark', FLAT(WYVERN_WING[2]), U(L(cx - 12, 72, cx - 46, 92, 1), L(cx - 12, 74, cx - 42, 114, 1), L(cx + 12, 72, cx + 46, 92, 1), L(cx + 12, 74, cx + 42, 114, 1))),
             ('legL', WYVERN, O(cx - 24, 130, cx - 8, 152)), ('legR', WYVERN, O(cx + 8, 130, cx + 24, 152)),
             ('body', WYVERN, O(cx - 18, 62, cx + 18, 156)),
             ('body.mark', FLAT(WYVERN[0]), U(*[R(cx - 2, y, cx + 1, y + 1) for y in range(100, 150, 8)])),
             ('neck', WYVERN, U(L(cx, 70, cx, 26, 12))),
             ('head', WYVERN, P((cx - 10, 30), (cx - 8, 10), (cx, 2), (cx + 8, 10), (cx + 10, 30))),
             ('horns', IVORY, U(P((cx - 9, 22), (cx - 16, 14), (cx - 8, 18)), P((cx + 9, 22), (cx + 16, 14), (cx + 8, 18)))),
             ('eyes', FLAT((0xf8, 0xe0, 0x40)), PX((cx - 5, 14), (cx + 4, 14))),
             ('tooth', FLAT(IVORY[0]), PX((cx - 3, 5), (cx + 2, 5))),
             ('saddle', RAG, O(cx - 16, 78, cx + 16, 116))]
    return parts + moved(warboss(), cx - 25, 72)


def cave_cave-beast_rider():
    """A Night Goblin boss bouncing on a Giant Cave Cave Beast, 50x50 base (100x100 px)."""
    parts = cave beast(50, 52, 44, teeth=11)
    parts += [('horns', IVORY, U(P((28, 34), (14, 14), (24, 32)), P((72, 34), (86, 14), (76, 32))))]
    rider = [(n, m, shifted(sh, 0, 0)) for n, m, sh in cave-beast_hopper('champion') if n in ('robe', 'hood', 'hood.mark', 'hood.slash', 'handL', 'handR')]
    return parts + moved(rider, 25, 22)


def goblin_figure(cx, cy, role='', skin=GOBBO, weapon='spear'):
    """A common goblin (no hood): small, brown tunic, a pointy leather cap; on a 50 base or a
    wolf. cx, cy is his head."""
    parts = [('body', TUNIC, O(cx - 10, cy - 3, cx + 10, cy + 11)),
             ('armL', skin, L(cx - 8, cy + 2, cx - 10, cy - 3, 4)), ('armR', skin, L(cx + 8, cy + 2, cx + 8, cy - 3, 4))]
    boss = role == 'champion'
    parts += [('head', skin, O(cx - 5, cy - 6, cx + 4, cy + 4)),
              ('ear', skin, U(P((cx - 5, cy - 1), (cx - 11, cy + 2), (cx - 5, cy + 2)), P((cx + 4, cy - 1), (cx + 10, cy + 2), (cx + 4, cy + 2)))),
              ('capo', IRON if boss else LEATHER, P((cx - 4, cy - 2), (cx, cy - 8 - 2 * boss), (cx + 3, cy - 2), (cx + 3, cy + 3), (cx - 4, cy + 3))),
              ('capo.mark', FLAT(RAG[0] if boss else LEATHER[2]), R(cx - 4, cy + 1, cx + 3, cy + 1)),
              ('nose', skin, P((cx - 1, cy - 6), (cx, cy - 10), (cx + 1, cy - 6)))]
    if boss:
        parts += [('horns', IVORY, U(P((cx - 4, cy - 1), (cx - 9, cy - 7), (cx - 4, cy - 3)), P((cx + 3, cy - 1), (cx + 8, cy - 7), (cx + 3, cy - 3))))]
    sh = [('shield', RAG, O(cx - 17, cy - 8, cx - 5, cy)), ('shield.boss', IRON, O(cx - 12, cy - 6, cx - 10, cy - 3)),
          hand('handL', cx - 10, cy - 3, skin)]
    if role == 'standard':
        parts += sh + flag(cx + 9, cy - 22, cx + 24, cy, RAG, (YELLOW, U(R(cx + 12, cy - 19, cx + 15, cy - 16), R(cx + 18, cy - 13, cx + 21, cy - 10),
                                                                         R(cx + 12, cy - 7, cx + 15, cy - 4))), None, ragged=True) + \
            [hand('handR', cx + 9, cy - 3, skin)]
    elif role == 'musician':
        parts += sh + [('horn', IVORY, P((cx + 2, cy - 6), (cx + 6, cy - 6), (cx + 10, cy - 14), (cx + 14, cy - 18), (cx + 15, cy - 15), (cx + 9, cy - 5))),
                       ('horn.muzzle', FLAT(OUTLINE), PX((cx + 14, cy - 17))), hand('handR', cx + 7, cy - 4, skin)]
    elif weapon == 'spear':
        parts += sh + [('shaft', WOOD, R(cx + 8, cy - 40, cx + 8, cy + 20)),
                       ('point', CHOPPA, P((cx + 8, cy - 46), (cx + 10, cy - 41), (cx + 8, cy - 37), (cx + 6, cy - 41))),
                       hand('handR', cx + 8, cy - 2, skin)]
    elif weapon == 'hammer':
        parts += [('shaft', WOOD, R(cx + 8, cy - 14, cx + 9, cy + 6)),
                  ('mallet', DARK_WOOD, R(cx + 4, cy - 19, cx + 13, cy - 13)),
                  hand('handR', cx + 8, cy - 2, skin), hand('handL', cx - 10, cy - 3, skin)]
    return parts


def wolf_body():
    """A giant grey wolf on a 50x100 frame, snout at the top."""
    return [('tail', WOLF, P((22, 78), (28, 78), (30, 92), (25, 99), (20, 92))),
             ('tail.mark', FLAT(WOLF[0]), PX((25, 96), (24, 97), (25, 97))),
             ('paws', WOLF_DARK, U(O(9, 30, 17, 40), O(33, 30, 41, 40), O(10, 66, 18, 76), O(32, 66, 40, 76))),
             ('wolf', WOLF, O(13, 26, 37, 84)),
             ('wolf.mark', FLAT(WOLF_DARK[1]), U(L(25, 30, 25, 80, 3))),
             ('head', WOLF, O(15, 12, 35, 32)),
             ('snout', WOLF, P((20, 16), (22, 2), (28, 2), (30, 16))),
             ('snout.mark', FLAT(OUTLINE), PX((24, 2), (25, 2), (26, 2))),
             ('snout.tooth', FLAT(IVORY[0]), PX((21, 6), (29, 6))),
             ('ears', WOLF_DARK, U(P((15, 22), (14, 12), (20, 18)), P((35, 22), (36, 12), (30, 18)))),
             ('eye', FLAT((0xf8, 0xd0, 0x30)), PX((19, 16), (31, 16)))]


def wolf_rider(role=''):
    # 50x100, the wolf's snout at the top.
    parts = wolf_body() + [('saddle', LEATHER, O(16, 40, 34, 64))]
    return parts + goblin_figure(25, 48, role)


def wolf_chariot():
    # 100x200 (50x100 mm base): two wolves side by side in front, harnessed to a pole, pulling
    # a rickety plank cart with spiked wheels; three goblins in the cart, one with a spear.
    parts = []
    for dx, tag in ((2, 'L'), (48, 'R')):
        parts += [(n + tag, m, sh) for n, m, sh in moved(wolf_body(), dx, 2)]
        parts += [('harness' + tag, LEATHER, U(R(dx + 14, 46, dx + 36, 49), R(dx + 14, 60, dx + 36, 62))),
                  ('harness' + tag + '.rivet', FLAT(IRON[0]), PX((dx + 25, 47), (dx + 25, 61)))]
    parts += [('pole', DARK_WOOD, R(48, 30, 51, 118)),
              ('yoke', DARK_WOOD, R(24, 52, 75, 55)),
              ('traceL', FLAT(LEATHER[2]), L(27, 62, 30, 112)), ('traceR', FLAT(LEATHER[2]), L(72, 62, 69, 112)),
              # the cart: a box of ill-fitting planks, the axle under its back half
              ('axle', IRON, R(8, 162, 91, 166)),
              ('wheelL', DARK_WOOD, R(5, 140, 14, 188)), ('wheelR', DARK_WOOD, R(85, 140, 94, 188)),
              ('wheelL.mark', FLAT(IRON[2]), U(R(5, 140, 5, 188), R(7, 150, 12, 150), R(7, 164, 12, 164), R(7, 178, 12, 178))),
              ('wheelR.mark', FLAT(IRON[2]), U(R(94, 140, 94, 188), R(87, 150, 92, 150), R(87, 164, 92, 164), R(87, 178, 92, 178))),
              ('spikes', CHOPPA, U(P((5, 162), (0, 164), (5, 166)), P((94, 162), (99, 164), (94, 166)),
                                   P((7, 140), (9, 134), (11, 140)), P((88, 140), (90, 134), (92, 140)),
                                   P((7, 188), (9, 194), (11, 188)), P((88, 188), (90, 194), (92, 188)))),
              ('cart', WOOD, P((18, 112), (82, 114), (84, 190), (16, 188))),
              ('cart.mark', FLAT(WOOD[2]), U(L(18, 128, 83, 129), L(17, 150, 83, 152), L(17, 172, 84, 171), L(40, 113, 39, 189), L(61, 114, 62, 189))),
              ('floor', DARK_WOOD, P((23, 118), (77, 120), (78, 184), (22, 183))),
              ('floor.mark', FLAT(DARK_WOOD[2]), U(L(23, 135, 77, 136), L(22, 158, 78, 157))),
              ('cart.rivet', FLAT(IRON[0]), PX((20, 115), (80, 117), (19, 186), (81, 187))),
              ('rag', RAG, P((16, 120), (12, 122), (13, 134), (16, 130))),
              ('rag.check', FLAT(YELLOW[1]), PX((14, 125), (14, 129)))]
    parts += goblin_figure(36, 140, weapon='spear')
    parts += goblin_figure(64, 138, weapon='hammer')
    parts += [(n + '3', m, sh) for n, m, sh in goblin_figure(50, 168, weapon='none')]
    # the driver at the back flicks a whip over the wolves
    parts += [('whip', LEATHER, U(L(58, 166, 62, 150, 1), L(62, 150, 70, 140, 1))), hand('handW', 58, 166, GOBBO)]
    return parts


def boar_body():
    """A war boar on a 60x120 frame, snout at the top: tusks, a bristly black ridge."""
    return [('tail', BRISTLE, L(30, 104, 31, 116, 2)),
             ('legs', BRISTLE, U(O(9, 38, 18, 50), O(42, 38, 51, 50), O(10, 90, 19, 102), O(41, 90, 50, 102))),
             ('boar', BOAR, O(9, 30, 51, 108)),
             ('boar.ridge', BRISTLE, P((28, 40), (32, 40), (33, 70), (31, 100), (29, 100), (27, 70))),
             ('boar.mark', FLAT(BRISTLE[0]), U(*[PX((27 + (i % 3) * 2, y)) for i, y in enumerate(range(32, 98, 4))])),
             ('head', BOAR, O(14, 8, 46, 42)),
             ('ears', BOAR, U(P((14, 30), (8, 18), (20, 24)), P((46, 30), (52, 18), (40, 24)))),
             ('ears.mark', FLAT(SNOUT[2]), PX((12, 22), (48, 22))),
             ('head.mark', FLAT(BRISTLE[1]), U(L(30, 14, 30, 34, 2), PX((28, 18), (32, 22), (28, 26), (32, 30)))),
             ('snout', SNOUT, O(21, 0, 39, 12)),
             ('snout.mark', FLAT(OUTLINE), PX((26, 4), (27, 5), (33, 4), (32, 5))),
             ('tusks', IVORY, U(P((20, 12), (14, 2), (13, 6), (18, 14)), P((40, 12), (46, 2), (47, 6), (42, 14)))),
             ('eye', EYE, PX((19, 18), (40, 18)))]


def boar_boy(role=''):
    # 60x120, the boar's snout at the top.
    parts = boar_body() + [
             ('saddle', LEATHER, O(16, 46, 44, 82)),
             ('saddle.check', FLAT(YELLOW[1]), U(R(16, 62, 18, 64), R(42, 62, 44, 64)))]
    oy = 38
    rider = orc(role if role in ('standard', 'musician') else '', skin=ORC, vest=IRON)
    if role == 'champion':
        rider = orc('champion')
    if role not in ('standard', 'musician'):
        # Boar Riders carry spears: swap the choppa for a long boar spear past the snout.
        rider = [p for p in rider if not p[0].startswith('choppa')]
        rider += [('shaft', WOOD, R(39, -32, 40, 30)),
                  ('point', CHOPPA, P((39, -38), (40, -38), (42, -33), (40, -28), (39, -28), (37, -33))),
                  ('pennant', RAG, P((41, -30), (47, -27), (41, -24))) if role == 'champion' else ('mark', FLAT(WOOD[1]), PX()),
                  hand('fistR', 40, 20, ORC, 3)]
    rider = moved(rider, 5, 0)
    return parts + moved(rider, 0, oy)


def boar_chariot():
    # 100x200 (50x100 mm base): two war boars side by side in front, harnessed to a heavy
    # dark-wood chariot with big scythed wheels; two Orcs in the cab (a big choppa, a spear)
    # and a ragged red-and-black banner.
    parts = []
    for dx, tag in ((-7, 'L'), (47, 'R')):
        parts += [(n + tag, m, sh) for n, m, sh in moved(boar_body(), dx, 0)]
        parts += [('harness' + tag, LEATHER, U(R(dx + 12, 52, dx + 48, 55), R(dx + 12, 72, dx + 48, 75))),
                  ('harness' + tag + '.rivet', FLAT(IRON[0]), PX((dx + 30, 53), (dx + 30, 73)))]
    parts += [('pole', DARK_WOOD, R(47, 40, 52, 122)),
              ('yoke', BLACK_IRON, R(18, 60, 81, 64)),
              ('yoke.rivet', FLAT(BLACK_IRON[0]), PX((22, 62), (34, 62), (65, 62), (77, 62))),
              ('ram', CHOPPA, P((47, 40), (52, 40), (50, 33), (49, 33))),
              # big wheels with scythe blades sticking out of the hubs
              ('axle', BLACK_IRON, R(4, 168, 95, 173)),
              ('wheelL', DARK_WOOD, R(3, 140, 15, 196)), ('wheelR', DARK_WOOD, R(84, 140, 96, 196)),
              ('wheelL.mark', FLAT(BLACK_IRON[1]), U(R(3, 140, 3, 196), R(5, 150, 13, 150), R(5, 160, 13, 160), R(5, 180, 13, 180), R(5, 190, 13, 190))),
              ('wheelR.mark', FLAT(BLACK_IRON[1]), U(R(96, 140, 96, 196), R(86, 150, 94, 150), R(86, 160, 94, 160), R(86, 180, 94, 180), R(86, 190, 94, 190))),
              ('spikes', CHOPPA, U(P((7, 140), (9, 133), (11, 140)), P((88, 140), (90, 133), (92, 140)),
                                   P((7, 196), (9, 199), (11, 196)), P((88, 196), (90, 199), (92, 196)))),
              ('scytheL', CHOPPA, P((3, 167), (0, 160), (0, 176), (3, 174))),
              ('scytheR', CHOPPA, P((96, 167), (99, 160), (99, 176), (96, 174))),
              # the cab: heavy dark planks, iron-bound, a spiked prow
              ('cab', DARK_WOOD, P((20, 120), (50, 112), (80, 120), (84, 192), (16, 192))),
              ('cab.mark', FLAT(DARK_WOOD[2]), U(L(19, 140, 81, 140), L(17, 165, 83, 165), L(36, 117, 34, 191), L(64, 117, 66, 191))),
              ('cab.rim', BLACK_IRON, U(L(20, 120, 50, 112, 3), L(50, 112, 80, 120, 3), R(16, 189, 84, 192))),
              ('cab.rivet', FLAT(BLACK_IRON[0]), PX((30, 117), (50, 113), (70, 117), (18, 150), (82, 150), (18, 178), (82, 178))),
              ('prowspike', CHOPPA, U(P((26, 118), (22, 110), (30, 116)), P((74, 118), (78, 110), (70, 116)))),
              ('floor', LEATHER, P((25, 126), (75, 126), (78, 186), (22, 186)))]
    # The banner on a pole at the back right corner, streaming back over the wheel.
    parts += flag(80, 172, 95, 198, CLOTH_BLACK, (RAG, U(*[R(x, y, x + 3, y + 3) for x, y in ((84, 174), (90, 180), (84, 186), (90, 192))])),
                  None, ragged=True)
    left = [p for p in orc() if not p[0].startswith('choppa')] + choppa(39, 21, ORC, big=True)
    # The spear Orc holds his spear two-handed, no shield, so his mate's choppa shows.
    right = [p for p in orc(vest=BLACK_IRON) if not p[0].startswith('choppa') and not p[0].startswith('shield')] + [
        ('shaft', WOOD, R(39, -26, 40, 34)),
        ('point', CHOPPA, P((39, -32), (40, -32), (42, -27), (40, -22), (39, -22), (37, -27))),
        hand('fistR', 40, 20, ORC, 3)]
    parts += [(n + 'a', m, sh) for n, m, sh in moved(left, 1, 128)]
    parts += [(n + 'b', m, sh) for n, m, sh in moved(right, 40, 132)]
    return parts


def giant():
    # 100x150 (50x75 mm base): a hulking Giant, front up. A shaggy-haired head with a bald pate
    # pushed forward between massive shoulders, ragged grey-brown clothes patched with leather,
    # a tree-trunk club raised over his right shoulder pointing forward, a sack at his belt.
    flesh = [(0xe6, 0xb8, 0x98), (0xc4, 0x90, 0x70), (0x8a, 0x5e, 0x44)]
    rags = [(0x9a, 0x8c, 0x78), (0x70, 0x64, 0x52), (0x4a, 0x40, 0x34)]
    shag = [(0x7a, 0x66, 0x4a), (0x56, 0x46, 0x30), (0x36, 0x2a, 0x1c)]
    parts = [('sack', HIDE, O(6, 104, 30, 132)),
             ('sack.mark', FLAT(HIDE[2]), U(L(10, 108, 26, 108), PX((18, 104), (18, 103)))),
             ('sack.tie', LEATHER, R(16, 102, 20, 106)),
             ('body', rags, O(14, 46, 86, 136)),
             ('body.mark', FLAT(rags[2]), U(L(30, 120, 34, 134), L(50, 124, 50, 135), L(66, 120, 62, 134), L(22, 90, 28, 96))),
             ('patch', LEATHER, R(56, 96, 70, 110)),
             ('patch.mark', FLAT(LEATHER[2]), PX(*[(x, 96) for x in range(57, 70, 3)] + [(x, 110) for x in range(57, 70, 3)])),
             ('patch2', LEATHER, R(28, 70, 38, 80)),
             ('belt', LEATHER, L(16, 104, 84, 112, 4)),
             ('belt.buckle', FLAT(IRON[0]), R(48, 106, 52, 110)),
             ('shoulderL', rags, O(4, 40, 40, 78)), ('shoulderR', rags, O(60, 40, 96, 78)),
             ('shoulderL.patch', LEATHER, O(8, 46, 26, 62)),
             ('shoulderL.mark', FLAT(rags[2]), PX((30, 70), (34, 64), (70, 70), (88, 66), (66, 64))),
             ('shoulderR.patch', FLAT(rags[0]), PX((76, 62), (78, 64), (80, 62), (82, 64))),
             ('strapL', LEATHER, P((10, 52), (16, 46), (42, 84), (36, 88))),
             ('armL', flesh, L(14, 60, 12, 26, 13)),
             ('fistL', flesh, O(3, 14, 22, 32)),
             ('fistL.mark', FLAT(flesh[2]), PX((7, 18), (11, 16), (15, 16), (19, 18))),
             ('armR', flesh, L(84, 60, 80, 40, 13)),
             # the head: shaggy hair at the back and sides, a bald weathered pate in front
             ('hair', shag, O(30, 34, 70, 76)),
             ('hair.mark', FLAT(shag[2]), PX((34, 60), (38, 68), (46, 72), (54, 72), (62, 68), (66, 60), (40, 64), (60, 64))),
             ('head', flesh, O(34, 30, 66, 64)),
             ('head.mark', FLAT(flesh[0]), U(O(42, 38, 52, 46))),
             ('brow', FLAT(flesh[2]), R(40, 34, 60, 35)),
             ('ear', flesh, U(O(28, 44, 36, 54), O(64, 44, 72, 54))),
             ('nose', flesh, O(47, 27, 53, 33)),
             ('eye', FLAT((0x20, 0x18, 0x10)), PX((42, 32), (43, 32), (57, 32), (58, 32))),
             # the club: a whole tree trunk, roots and knots at the business end
             ('club', DARK_WOOD, P((74, 46), (82, 44), (90, 12), (98, 2), (99, 10), (96, 18), (86, 48))),
             ('club.mark', FLAT(DARK_WOOD[0]), U(L(80, 40, 90, 12), PX((93, 8), (96, 6), (90, 18)))),
             ('club.rivet', FLAT(STONE[1]), PX((95, 4), (97, 9), (92, 12))),
             ('fistR', flesh, O(72, 32, 90, 50)),
             ('fistR.mark', FLAT(flesh[2]), PX((75, 36), (79, 34), (83, 34), (87, 36)))]
    return parts


def troll():
    # 80x80, a hunched grey-green lump: two great rounded shoulders, a knobbly back, the small
    # head pushed forward and low between them, long arms, a tree-trunk club.
    parts = [('body', TROLL, O(14, 24, 66, 74)),
             ('body.shL', TROLL, O(8, 18, 38, 46)), ('body.shR', TROLL, O(42, 18, 72, 46)),
             ('body.wart', FLAT(TROLL[0]), PX((20, 30), (26, 50), (33, 58), (48, 60), (56, 44), (62, 36), (40, 66),
                                              (18, 48), (29, 40), (50, 40), (14, 26), (66, 28), (24, 64), (56, 64))),
             ('body.mark', FLAT(TROLL[2]), PX((21, 31), (27, 51), (49, 61), (57, 45), (41, 67), (51, 41), (34, 46), (46, 52),
                                              (40, 44), (40, 52), (40, 60), (39, 48), (41, 56))),
             ('body.moss', FLAT((0x6a, 0x80, 0x48)), U(O(28, 54, 34, 59), O(50, 30, 55, 34))),
             ('armL', TROLL, L(16, 30, 11, 10, 9)),
             ('fistL', TROLL, O(4, 1, 17, 12)),
             ('fistL.mark', FLAT(TROLL[2]), PX((7, 4), (10, 3), (13, 4))),
             ('armR', TROLL, L(64, 30, 64, 22, 9)),
             ('head', TROLL, O(31, 9, 49, 27)),
             ('brow', FLAT(TROLL[2]), R(35, 13, 45, 14)),
             ('eye', FLAT((0xf8, 0xe0, 0x40)), PX((36, 12), (37, 12), (43, 12), (44, 12))),
             ('mouth', FLAT(OUTLINE), R(36, 9, 44, 9)),
             ('tooth', FLAT(IVORY[0]), PX((37, 9), (43, 9))),
             ('ears', TROLL, U(P((31, 19), (25, 15), (31, 15)), P((49, 19), (55, 15), (49, 15)))),
             ('club', DARK_WOOD, P((61, 28), (66, 28), (72, 4), (78, 0), (79, 6), (74, 12), (66, 30))),
             ('club.mark', FLAT(DARK_WOOD[0]), PX((72, 5), (75, 3), (73, 9), (68, 18))),
             ('club.rivet', FLAT(STONE[1]), PX((76, 2), (77, 5))),
             ('fistR', TROLL, O(58, 18, 70, 30)),
             ('fistR.mark', FLAT(TROLL[2]), PX((61, 21), (64, 20), (67, 21)))]
    return parts


def rock_lobber():
    w, h = 60, 80
    parts = [('beamL', WOOD, R(4, 10, 11, 76)), ('beamR', WOOD, R(48, 10, 55, 76)),
             ('crossF', WOOD, R(4, 10, 55, 16)), ('crossB', WOOD, R(4, 68, 55, 75)),
             ('beam.mark', FLAT(WOOD[2]), U(R(4, 30, 11, 30), R(48, 30, 55, 30), R(4, 50, 11, 50), R(48, 50, 55, 50))),
             ('rivet', FLAT(IRON[0]), PX((7, 13), (52, 13), (7, 71), (52, 71), (20, 13), (39, 13))),
             ('rope', HIDE, R(12, 52, 47, 60)),
             ('rope.mark', FLAT(HIDE[2]), U(*[R(x, 52, x, 60) for x in range(14, 47, 3)])),
             ('arm', DARK_WOOD, R(26, 6, 33, 58)),
             ('arm.mark', FLAT(DARK_WOOD[0]), R(27, 7, 27, 56)),
             ('cup', LEATHER, O(20, 0, 39, 14)),
             ('rock', STONE, O(23, 1, 36, 12)),
             ('rock.wart', FLAT(STONE[2]), PX((27, 5), (31, 8), (33, 4))),
             ('lash', IRON, R(24, 24, 35, 27)),
             ('winch', IRON, O(22, 63, 37, 72)),
             ('winch.mark', FLAT(IRON[2]), L(29, 63, 29, 72, 2)),
             ('banner', RAG, P((5, 20), (2, 34), (6, 32), (8, 38), (10, 20))),
             ('banner.check', FLAT(YELLOW[1]), PX((6, 24), (7, 28)))]
    return (w, h), parts


def bolt_throwa():
    w, h = 50, 70
    parts = [('wheelL', DARK_WOOD, R(1, 40, 8, 64)), ('wheelR', DARK_WOOD, R(41, 40, 48, 64)),
             ('wheelL.mark', FLAT(IRON[2]), U(R(1, 40, 1, 64), R(3, 46, 6, 46), R(3, 58, 6, 58))),
             ('wheelR.mark', FLAT(IRON[2]), U(R(48, 40, 48, 64), R(43, 46, 46, 46), R(43, 58, 46, 58))),
             ('axle', IRON, R(6, 50, 43, 53)),
             ('stock', WOOD, R(20, 8, 29, 68)),
             ('stock.mark', FLAT(WOOD[2]), U(R(20, 30, 29, 30), R(20, 60, 29, 60))),
             ('prod', DARK_WOOD, P((2, 18), (8, 12), (22, 8), (27, 8), (41, 12), (47, 18), (47, 21), (40, 15), (27, 12), (22, 12), (9, 15), (2, 21))),
             ('prod.string', FLAT(OUTLINE), U(L(3, 22, 24, 36), L(46, 22, 25, 36))),
             ('bolt', WOOD, R(24, 2, 25, 36)),
             ('bolthead', CHOPPA, P((22, 6), (24, -1), (25, -1), (27, 6))),
             ('fletch', RAG, U(P((22, 34), (24, 30), (24, 37)), P((27, 34), (25, 30), (25, 37)))),
             ('winch', IRON, R(16, 62, 33, 66)),
             ('rivet', FLAT(IRON[0]), PX((24, 44), (24, 56)))]
    return (w, h), parts


def orc_bully():
    parts = orc(skin=ORC, vest=LEATHER)
    parts = [p for p in parts if not p[0].startswith('choppa') and not p[0].startswith('shield')]
    # A whip in his right fist, the lash curling forward, and a big stick in the left.
    parts += [('stick', DARK_WOOD, L(10, 18, 8, 0, 3)), hand('fistL', 10, 18, ORC, 3),
              ('lash', LEATHER, U(L(39, 18, 40, 10, 2), L(40, 10, 44, 4, 2), L(44, 4, 41, 1, 1), L(41, 1, 36, 3, 1))),
              hand('fistR', 39, 20, ORC, 3)]
    return parts


# -- wizards (added 2026-10-05 on the coordinator's ask) --
ROBE_FIRE = [(0xf4, 0x84, 0x3a), (0xd0, 0x52, 0x1e), (0x8a, 0x2c, 0x10)]   # Battle Magic red-orange
GLOW_FIRE = [(0xff, 0xf6, 0xb0), (0xff, 0xd0, 0x50), (0xf0, 0x90, 0x20)]
HAT_CRIMSON = [(0xa8, 0x30, 0x26), (0x7a, 0x1a, 0x16), (0x48, 0x0c, 0x0a)]
GLOW_GREEN = [(0xd8, 0xff, 0x90), (0x90, 0xf0, 0x48), (0x48, 0xb4, 0x24)]


def master_mage():
    """An Empire battle wizard: no armour, long red-orange robes trailing behind, a wide hat
    with a pointed crown, a staff in his right hand with a glowing top."""
    robe = P((10, 22), (40, 22), (44, 46), (25, 49), (6, 46))
    parts = [('robe', ROBE_FIRE, robe),
             ('robe.mark', FLAT(GOLD[1]), U(L(10, 23, 6, 46), L(40, 23, 44, 46))),
             ('body', ROBE_FIRE, O(13, 18, 37, 34)),
             ('sleeveL', ROBE_FIRE, O(7, 19, 19, 31)), ('sleeveR', ROBE_FIRE, O(31, 19, 43, 31)),
             ('sleeveL.mark', FLAT(GOLD[1]), L(8, 29, 14, 21)), ('sleeveR.mark', FLAT(GOLD[1]), L(42, 29, 36, 21)),
             ('armL', ROBE_FIRE, L(12, 24, 12, 14, 4)), ('armR', ROBE_FIRE, L(38, 24, 36, 18, 4)),
             # the hat: a wide round brim, a crown narrowing to a point that flops back
             ('hat', HAT_CRIMSON, O(14, 13, 36, 35)),
             ('crown', HAT_CRIMSON, O(19, 18, 31, 30)),
             ('crown.mark', FLAT(GOLD[0]), U(R(19, 24, 19, 25), R(31, 24, 31, 25), R(24, 18, 25, 18))),
             ('crown.tip', GOLD, O(23, 22, 27, 26)),
             # a little flame dancing in his left palm
             ('flame', GLOW_FIRE, P((12, 7), (15, 11), (14, 14), (10, 14), (9, 11))),
             hand('handL', 12, 14),
             ('staff', WOOD, R(36, 6, 37, 46)),
             ('glow', FLAT(GLOW_FIRE[2]), O(31, 0, 42, 11)),
             ('orb', GLOW_FIRE, O(33, 2, 40, 9)),
             ('orb.mark', FLAT((0xff, 0xff, 0xff)), PX((35, 4), (36, 4), (35, 5))),
             hand('handR', 37, 18)]
    return parts


def weirdboy():
    """An Orc shaman: bare green skin, no armour, a bone necklace and feathers, a staff topped
    with a skull in a green glow."""
    parts = orc_body(skin=ORC, vest=TUNIC)
    parts = [p for p in parts if p[0] != 'strap']
    parts += [('bones', IVORY, U(*[O(x - 1, y - 1, x + 1, y + 1) for x, y in ((14, 20), (18, 23), (22, 25), (28, 25), (32, 23), (36, 20))])),
              ('bones.mark', FLAT(OUTLINE), PX((18, 23), (32, 23))),
              ('armL', ORC, L(10, 22, 9, 12, 6)), ('armR', ORC, L(40, 24, 37, 16, 6))]
    parts += orc_head(ORC)
    parts += [('feathers', RAG, U(P((19, 13), (12, 20), (13, 22), (20, 16)), P((31, 13), (38, 20), (37, 22), (30, 16)))),
              ('feathers2', YELLOW, U(P((21, 16), (17, 26), (19, 26), (22, 18)), P((29, 16), (33, 26), (31, 26), (28, 18)))),
              ('glowL', GLOW_GREEN, O(4, 4, 14, 14)), hand('fistL', 9, 11, ORC, 3),
              ('staff', DARK_WOOD, R(37, 8, 38, 46)),
              ('glow', FLAT(GLOW_GREEN[2]), O(31, 0, 44, 13)),
              ('skull', IVORY, O(34, 1, 41, 9)),
              ('skull.eye', FLAT(GLOW_GREEN[0]), PX((36, 4), (39, 4))),
              ('skull.tooth', FLAT(OUTLINE), PX((37, 7), (38, 7))),
              hand('fistR', 37, 17, ORC, 3)]
    return parts



# ==== THE KINGDOM OF KNIGHTLAND (2026-10-06) ===============================================
# Heraldry in the Knightly way: quartered blue and red caparisons, yellow fleur-de-lys marks,
# knights of the realm in blue/red, Knights Errant in yellow/red, Questing Knights in green/white
# with great weapons instead of lances, Grail Knights with gold and a grail crest. Peasants in
# drab browns with a blue or red tabard. Spirit Knight is all moss green and pale.
BRT_BROWN = [(0x9a, 0x7a, 0x52), (0x74, 0x58, 0x36), (0x4c, 0x38, 0x22)]
BRT_GREEN = [(0x6a, 0xa0, 0x58), (0x46, 0x78, 0x3a), (0x2a, 0x4e, 0x24)]
GHOST_GREEN = [(0xc8, 0xe8, 0xb0), (0x98, 0xc4, 0x84), (0x64, 0x8c, 0x58)]
PEGASUS = [(0xf8, 0xf8, 0xfc), (0xd8, 0xd8, 0xe4), (0xa4, 0xa4, 0xb4)]


def quartered(box, a, b):
    x0, y0, x1, y1 = box
    mx, my = (x0 + x1) // 2, (y0 + y1) // 2
    return U(R(x0, y0, mx, my), R(mx, my, x1, y1)), U(R(mx, y0, x1, my), R(x0, my, mx, y1))


def fleur(cx, cy, colour=YELLOW):
    return ('mark.fleur', FLAT(colour[0]), U(R(cx, cy - 2, cx, cy + 2), R(cx - 2, cy, cx + 2, cy), PX((cx - 1, cy - 1), (cx + 1, cy - 1))))


def brt_knight(role='', field=CLOTH_BLUE, second=CLOTH_RED, weapon='lance', grail=False, coat=HORSE_GREY, plume=None):
    trim_a, trim_b = quartered((9, 40, 51, 108), 0, 0)
    parts = horse(coat, barded=True, caparison=field)
    parts.insert(len(parts) - 5, ('trapper.half', second, P((30, 40), (50, 40), (52, 94), (47, 108), (30, 108))))
    parts += [('trapper.mark', FLAT((GOLD if grail else YELLOW)[0]), U(R(9, 66, 51, 67), R(29, 40, 30, 108))), fleur(19, 54), fleur(41, 82)]
    rider = [('body', STEEL, O(16, 16, 44, 35)),
             ('tabard', field, O(19, 18, 41, 34)), ('tabard.half', second, C(O(19, 18, 41, 34), 30, 0, 60, 60)),
             ('padL', STEEL, O(11, 15, 26, 29)), ('padR', STEEL, O(34, 15, 49, 29))]
    pl = plume or (GOLD if grail else second)
    rider += [('plume', pl, P((28, 22), (32, 22), (35, 36), (30, 40), (25, 36))),
              ('helm', GOLD if grail else STEEL, O(23, 15, 37, 29)),
              ('helm.slash', FLAT(OUTLINE), R(26, 18, 34, 18))]
    if grail:
        rider += [('crest', GOLD, U(O(27, 9, 33, 15), R(29, 15, 30, 18))), ('crest.mark', FLAT(GOLD[2]), R(28, 11, 32, 11))]
    if role == 'champion':
        rider += [('helm.crown', FLAT(GOLD[0]), PX((25, 21), (35, 21), (24, 23), (36, 23)))]
    rider += [('armL', STEEL, L(15, 22, 12, 28, 5)),
              ('shield', field, P((2, 14), (16, 14), (16, 26), (9, 34), (2, 26))),
              ('shield.half', second, P((9, 14), (16, 14), (16, 26), (9, 34))),
              fleur(9, 22, GOLD if grail else YELLOW)]
    if role == 'standard':
        rider += [('armR', STEEL, L(42, 24, 44, 14, 4))] + \
            flag(44, 2, 59, 22, field, (second, U(R(52, 2, 59, 12), R(46, 12, 52, 22))), (YELLOW, U(R(51, 7, 52, 15), R(48, 11, 55, 11)))) + \
            [hand('handR', 45, 13, STEEL)]
    elif role == 'musician':
        rider += [('armR', STEEL, L(42, 24, 33, 10, 4)), ('tube', BRASS, R(29, -12, 30, 8)), ('bell', BRASS, O(26, -16, 33, -10)),
                  ('banneret', field, R(31, -6, 36, 0)), hand('handR', 31, 9, STEEL)]
    elif weapon == 'great':
        rider += [('armR', STEEL, L(42, 24, 38, 14, 4)), ('haft', DARK_WOOD, L(37, 18, 44, -8, 2)),
                  ('blade', STEEL, P((42, -6), (50, -14), (52, -6), (46, -2))), hand('handR', 39, 15, STEEL)]
    else:
        rider += [('armR', STEEL, L(42, 24, 42, 18, 4)), ('lance', WOOD, R(41, -36, 43, 40)),
                  ('lance.mark', FLAT(field[0]), U(*[R(41, y, 43, y + 2) for y in range(-30, 10, 8)])),
                  ('tip', STEEL, P((41, -38), (43, -38), (44, -33), (40, -33))),
                  ('vamplate', STEEL, P((42, 10), (47, 18), (37, 18))), hand('handR', 42, 19, STEEL)]
    return parts + moved(rider, 0, 38)


def pegasus_knight(role=''):
    parts = [('wingL', PEGASUS, P((14, 50), (0, 34), (2, 60), (6, 80), (14, 74))),
             ('wingR', PEGASUS, P((46, 50), (60, 34), (58, 60), (54, 80), (46, 74))),
             ('wingL.mark', FLAT(PEGASUS[2]), U(L(3, 42, 12, 56), L(3, 56, 12, 66))),
             ('wingR.mark', FLAT(PEGASUS[2]), U(L(57, 42, 48, 56), L(57, 56, 48, 66)))]
    return parts + brt_knight(role, coat=PEGASUS)


def peasant(weapon, tabard=CLOTH_BLUE, head='kettle', role=''):
    parts = [('body', BRT_BROWN, O(12, 18, 38, 35)),
             ('tabard', tabard, R(18, 19, 32, 35)),
             ('tabard.mark', FLAT(YELLOW[0]), R(24, 22, 25, 32)),
             ('sleeveL', BRT_BROWN, O(8, 19, 19, 31)), ('sleeveR', BRT_BROWN, O(31, 19, 42, 31))]
    parts += [p for p in weapon if p[0].startswith('arm')]
    if role == 'champion':
        parts += feathered_hat(hat=tabard, feather=FEATHER_WHITE, feather2=YELLOW)
    elif head == 'hood':
        parts += [('hood', BRT_BROWN, O(19, 18, 31, 31)), ('face', SKIN, O(22, 17, 28, 23))]
    else:
        parts += [('kettle', STEEL, O(17, 17, 33, 33)), ('kettle.dome', STEEL, O(20, 20, 30, 30)), ('kettle.mark', FLAT(STEEL[2]), R(24, 21, 25, 29))]
    parts += [p for p in weapon if not p[0].startswith('arm')]
    return parts


def w_polearm():
    return [arm('armL', 13, 24, 31, 15, BRT_BROWN), arm('armR', 37, 25, 35, 31, BRT_BROWN),
            ('shaft', WOOD, R(32, 4, 33, 44)),
            ('bill', STEEL, P((33, 0), (39, 2), (40, 9), (35, 12), (33, 8))),
            ('bill.hook', STEEL, P((32, 6), (27, 2), (28, 8))),
            hand('handL', 33, 15), hand('handR', 33, 31)]


def w_longbow(cloth=BRT_BROWN):
    return [arm('armL', 13, 24, 24, 11, cloth), arm('armR', 37, 25, 30, 22, cloth),
            ('bow', WOOD, P((8, 12), (25, 6), (42, 12), (42, 14), (25, 8), (8, 14))),
            ('bow.string', FLAT(OUTLINE), L(9, 14, 41, 14)),
            ('arrow', WOOD, R(29, 9, 29, 22)), ('arrow.tip', STEEL, PX((29, 8),)),
            ('quiver', LEATHER, R(36, 32, 41, 46)), ('quiver.mark', FLAT(FEATHER_WHITE[0]), R(37, 31, 40, 32)),
            hand('handL', 25, 10), hand('handR', 30, 22)]


def w_flail():
    return [arm('armL', 13, 24, 18, 15, BRT_BROWN), arm('armR', 37, 25, 34, 15, BRT_BROWN),
            ('handle', WOOD, R(33, 6, 34, 16)), ('chain', IRON, L(34, 6, 38, 1, 1)), ('ball', IRON, O(36, -2, 42, 4)),
            ('tome', LEATHER, R(12, 9, 20, 16)), hand('handL', 18, 16), hand('handR', 34, 16)]


def reliquae():
    return [('litter', DARK_WOOD, R(6, 6, 44, 44)), ('poles', WOOD, U(R(2, 10, 48, 12), R(2, 38, 48, 40))),
            ('cloth', CLOTH_BLUE, R(10, 10, 40, 40)), ('cloth.half', CLOTH_RED, R(25, 10, 40, 40)),
            ('shrine', GOLD, O(17, 15, 33, 33)), ('grail', GOLD, U(O(20, 18, 30, 26), R(24, 26, 26, 31), R(21, 31, 29, 33))),
            ('grail.mark', FLAT(GOLD[2]), R(21, 21, 29, 21))]


def damsel(gold=False):
    robe = [(0xa0, 0xc4, 0xec), (0x6c, 0x98, 0xd0), (0x3e, 0x62, 0x9c)]
    parts = [('robe', robe, P((12, 18), (38, 18), (44, 48), (25, 49), (6, 48))),
             ('robe.mark', FLAT((GOLD if gold else FEATHER_WHITE)[0]), U(L(12, 19, 6, 48), L(38, 19, 44, 48))),
             ('hair', [(0xf0, 0xd8, 0x90), (0xd0, 0xb0, 0x60), (0x9a, 0x7e, 0x3c)], O(17, 14, 33, 34)),
             ('circlet', GOLD, O(19, 16, 31, 28)), ('face', SKIN, O(21, 17, 29, 25)),
             arm('armR', 37, 25, 36, 14, robe), ('staff', WOOD, R(35, 0, 36, 44)),
             ('orb', [(0xf4, 0xfc, 0xff), (0xb0, 0xe0, 0xf8), (0x70, 0xa8, 0xd0)], O(32, -2, 39, 5)), hand('handR', 36, 15)]
    return parts


def yeoman():
    horse25 = [('legs', HORSE_BAY, U(O(5, 20, 10, 27), O(40, 20, 45, 27), O(6, 72, 11, 79), O(39, 72, 44, 79))),
               ('horse', HORSE_BAY, O(8, 18, 42, 92)), ('neck', HORSE_BAY, P((19, 8), (31, 8), (33, 28), (17, 28))),
               ('head', HORSE_BAY, P((22, 0), (28, 0), (30, 12), (20, 12))), ('mane', MANE, R(24, 8, 25, 30)),
               ('tail', MANE, P((22, 88), (28, 88), (27, 99), (23, 99))), ('saddle', LEATHER, O(13, 38, 37, 62))]
    return horse25 + moved(peasant(w_spear(), tabard=CLOTH_RED), 0, 26)


def trebuchet():
    size = (120, 200)
    parts = [('frame', DARK_WOOD, U(R(20, 40, 100, 52), R(20, 150, 100, 162), R(24, 40, 34, 162), R(86, 40, 96, 162))),
             ('frame.mark', FLAT(WOOD[2]), U(R(26, 60, 32, 60), R(88, 60, 94, 60))),
             ('arm', WOOD, R(56, 6, 64, 150)),
             ('counterweight', IRON, R(44, 120, 76, 160)), ('counterweight.rivet', FLAT(IRON[2]), PX((48, 124), (72, 124), (48, 156), (72, 156))),
             ('sling', LEATHER, O(52, 0, 68, 14)), ('stone', STONE, O(55, 2, 65, 12)),
             ('axle', IRON, R(18, 96, 102, 102)),
             ('banner', CLOTH_BLUE, R(98, 30, 112, 44)), ('banner.half', CLOTH_RED, R(105, 30, 112, 44))]
    return size, parts


# ==== RENEGADE CROWNS (2026-10-06) ==========================================================
# Border Princes sellswords and freeblades: purple and orange, the colours of no one realm.
REN_PURPLE = [(0x9a, 0x5c, 0xb8), (0x6e, 0x3a, 0x8c), (0x44, 0x22, 0x58)]
REN_ORANGE = [(0xf0, 0x9a, 0x40), (0xc8, 0x70, 0x22), (0x84, 0x46, 0x12)]


def sellsword(weapon, role=''):
    head = feathered_hat(hat=REN_PURPLE, feather=FEATHER_WHITE, feather2=REN_ORANGE) if role == 'champion' else morion()
    parts = doublet(left=REN_PURPLE, right=REN_ORANGE)
    parts += [p for p in weapon if p[0].startswith('arm')]
    parts += head
    parts += [p for p in weapon if not p[0].startswith('arm')]
    return parts


def ren_weapon(kind, role):
    if role == 'standard':
        return standard(field=REN_PURPLE, mark=REN_ORANGE)
    if role == 'musician':
        return drum()
    return {'halberd': w_halberd, 'spear': w_spear, 'great': w_greatsword, 'crossbow': w_crossbow, 'handgun': w_handgun, 'sword': w_sword}[kind]()


def organ_gun():
    w, h = 50, 50
    parts = [('trail', WOOD, P((20, 34), (30, 34), (29, 49), (21, 49))),
             ('carriage', WOOD, R(8, 18, 42, 38)),
             ('axle', GUNMETAL, R(2, 30, 48, 33)),
             ('wheelL', WOOD, R(0, 20, 5, 44)), ('wheelR', WOOD, R(45, 20, 50, 44))]
    for i, x in enumerate(range(10, 41, 5)):
        parts += [('barrel' + str(i), GUNMETAL, R(x, 2, x + 4, 30)), ('bore' + str(i), POWDER, R(x + 1, 2, x + 3, 4))]
    parts += [('band', FLAT(BRASS[0]), U(R(9, 12, 41, 13), R(9, 24, 41, 25)))]
    return (w, h), parts


# ==== DWARFEN MOUNTAIN HOLDS (2026-10-06) ===================================================
# Stocky figures, the head and great beard at the front, starmetal steel, clan blue and gold.
DW_BLUE = [(0x5a, 0x7e, 0xb8), (0x38, 0x56, 0x8a), (0x22, 0x36, 0x5a)]
BEARD_RED = [(0xd8, 0x80, 0x40), (0xa8, 0x58, 0x24), (0x6e, 0x38, 0x14)]
BEARD_WHITE = [(0xf6, 0xf6, 0xf0), (0xd0, 0xd0, 0xc8), (0x98, 0x98, 0x90)]
SLAYER_HAIR = [(0xff, 0x8a, 0x20), (0xe0, 0x60, 0x10), (0x9a, 0x3a, 0x08)]


def dwarf(weapon, cloth=DW_BLUE, armour=STEEL, beard=BEARD_RED, helm=True, role='', shield=None, crest=None):
    parts = [('body', armour, O(9, 19, 41, 40)),
             ('tabard', cloth, R(19, 21, 31, 40)),
             ('tabard.mark', FLAT(GOLD[0]), R(24, 23, 25, 38)),
             ('shoulderL', armour, O(6, 19, 18, 31)), ('shoulderR', armour, O(32, 19, 44, 31))]
    if shield:
        parts.append(('shield', shield, O(2, 14, 18, 32)))
        parts.append(('shield.boss', GOLD, O(8, 21, 12, 25)))
    parts += [p for p in weapon if p[0].startswith('arm')]
    if helm:
        parts += [('helm', armour, O(16, 14, 34, 32)), ('helm.mark', FLAT(armour[2]), R(24, 15, 25, 30))]
    else:
        parts += [('head', SKIN, O(17, 15, 33, 31)), ('crest', crest or SLAYER_HAIR, P((23, 12), (27, 12), (28, 32), (22, 32)))]
    if helm and crest:
        parts.append(('crest', crest, R(23, 16, 26, 31)))
    if role == 'champion':
        parts.append(('helm.gold', GOLD, O(19, 16, 31, 22)))
    parts += [('beard', beard, P((17, 14), (33, 14), (31, 4), (25, 0), (19, 4))), ('beard.mark', FLAT(beard[2]), U(R(22, 4, 22, 12), R(28, 4, 28, 12)))]
    parts += [p for p in weapon if not p[0].startswith('arm')]
    return parts


def w_axe(cloth=DW_BLUE):
    return [arm('armR', 37, 25, 37, 14, cloth),
            ('haft', WOOD, R(36, 2, 38, 20)),
            ('axe', STEEL, P((38, 3), (45, 0), (46, 9), (38, 9))),
            ('axe.mark', FLAT(STEEL[0]), R(44, 1, 44, 8)),
            hand('handR', 37, 16)]


def w_hammer(cloth=DW_BLUE, metal=STEEL):
    return [arm('armL', 13, 24, 25, 16, cloth), arm('armR', 37, 25, 27, 18, cloth),
            ('haft', WOOD, R(25, 2, 27, 22)),
            ('head', metal, R(19, 0, 33, 7)),
            ('head.mark', FLAT(metal[0]), R(20, 1, 32, 1)),
            hand('handL', 25, 17), hand('handR', 27, 20)]


def w_pick():
    return [arm('armR', 37, 25, 36, 14, DW_BLUE), ('haft', WOOD, R(35, 3, 37, 20)), ('pick', IRON, P((28, 4), (44, 2), (44, 5), (30, 7))), hand('handR', 36, 16)]


def rotor craft(bomber=False):
    parts = [('rotor', FLAT(GUNMETAL[0]), U(L(10, 10, 90, 90, 3), L(90, 10, 10, 90, 3))),
             ('fuselage', BRONZE, O(30, 22, 70, 86)),
             ('fuselage.mark', FLAT(BRONZE[2]), U(R(30, 54, 70, 54), R(49, 22, 50, 86))),
             ('boiler', GUNMETAL, O(38, 52, 62, 76)),
             ('pilot', DW_BLUE, O(40, 30, 60, 50)),
             ('pilot.beard', BEARD_RED, P((44, 30), (56, 30), (50, 22))),
             ('hub', GOLD, O(45, 45, 55, 55)),
             ('gun', GUNMETAL, R(46, 4, 54, 24)),
             ('tail', BRONZE, R(46, 84, 54, 98))]
    if bomber:
        parts += [('rack', IRON, R(18, 50, 30, 70)), ('rack2', IRON, R(70, 50, 82, 70)),
                  ('bombs', FLAT(OUTLINE), PX((22, 54), (26, 60), (22, 66), (74, 54), (78, 60), (74, 66)))]
    return parts


def anvil():
    w, h = 100, 100
    parts = [('dais', STONE, R(4, 30, 96, 96)), ('dais.mark', FLAT(STONE[2]), U(R(4, 62, 96, 62), R(50, 30, 50, 96))),
             ('anvil', GUNMETAL, P((26, 40), (74, 40), (66, 56), (70, 74), (30, 74), (34, 56))),
             ('anvil.rune', FLAT(GOLD[0]), U(R(44, 48, 56, 49), R(49, 44, 50, 70))),
             ('glow', FLAT((0x90, 0xd8, 0xff)), PX((40, 46), (60, 46), (50, 60), (44, 66), (56, 66)))]
    return (w, h), parts


def flame_cannon():
    w, h = 50, 75
    parts = [('wheelL', DARK_WOOD, R(1, 40, 8, 70)), ('wheelR', DARK_WOOD, R(41, 40, 48, 70)),
             ('carriage', WOOD, R(12, 34, 38, 72)),
             ('tank', BRONZE, O(12, 30, 38, 58)), ('tank.mark', FLAT(BRONZE[0]), R(14, 42, 36, 43)),
             ('barrel', GUNMETAL, P((20, 2), (30, 2), (32, 32), (18, 32))),
             ('flame', FLAT((0xff, 0x9a, 0x20)), U(O(19, 0, 31, 6)))]
    return (w, h), parts


def hewer():
    w, h = 50, 75
    parts = [('wheelL', DARK_WOOD, R(1, 40, 8, 70)), ('wheelR', DARK_WOOD, R(41, 40, 48, 70)),
             ('frame', WOOD, R(10, 20, 40, 72)),
             ('drum', GUNMETAL, O(12, 6, 38, 34)),
             ('axes', STEEL, U(P((25, 0), (30, 6), (25, 12), (20, 6)), P((10, 18), (16, 14), (16, 24)), P((40, 18), (34, 14), (34, 24)))),
             ('crank', IRON, R(22, 56, 28, 74))]
    return (w, h), parts


# ==== WARRIORS OF CHAOS (2026-10-06) =======================================================
# Black and bronze plate, horned helms; Marauders in fur and bare skin. Infantry on 30 mm bases (60 px):
# the 50 px figures are drawn 5 px in from the corner.
CHAOS_PLATE = [(0x5a, 0x58, 0x62), (0x34, 0x32, 0x3a), (0x1a, 0x18, 0x1e)]
CHAOS_BRONZE = [(0xd0, 0x98, 0x48), (0x9a, 0x68, 0x28), (0x5e, 0x3c, 0x14)]
FUR = [(0xb0, 0x90, 0x6a), (0x84, 0x66, 0x44), (0x54, 0x40, 0x28)]
CHAOS_RED = [(0xb8, 0x2a, 0x2a), (0x82, 0x16, 0x16), (0x4c, 0x0a, 0x0a)]


def horned(cx=25, cy=24, metal=CHAOS_PLATE, horn=IVORY):
    return [('hornL', horn, P((cx - 8, cy - 2), (cx - 14, cy - 12), (cx - 6, cy - 6))),
            ('hornR', horn, P((cx + 8, cy - 2), (cx + 14, cy - 12), (cx + 6, cy - 6))),
            ('helm', metal, O(cx - 8, cy - 8, cx + 8, cy + 8)),
            ('helm.slit', FLAT(OUTLINE), R(cx - 4, cy - 5, cx + 4, cy - 4))]


def chaos_warrior(weapon, role='', trim=CHAOS_BRONZE, cloak=None, marauder=False):
    body = FUR if marauder else CHAOS_PLATE
    parts = []
    if cloak:
        parts.append(('cloak', cloak, P((10, 22), (40, 22), (44, 47), (25, 49), (6, 47))))
    parts += [('body', body, O(9, 18, 41, 38)),
              ('trim', trim, R(23, 18, 27, 38)),
              ('padL', body if marauder else CHAOS_PLATE, O(5, 16, 19, 30)), ('padR', body if marauder else CHAOS_PLATE, O(31, 16, 45, 30)),
              ('padL.spike', FLAT(trim[0]), PX((8, 18), (12, 16))), ('padR.spike', FLAT(trim[0]), PX((42, 18), (38, 16)))]
    parts += [p for p in weapon if p[0].startswith('arm')]
    if marauder:
        parts += [('head', SKIN, O(18, 16, 32, 30)), ('hair', FUR, P((18, 20), (25, 12), (32, 20), (30, 26), (20, 26)))]
        if role == 'champion':
            parts += horned(metal=IRON)
    else:
        parts += horned(metal=trim if role == 'champion' else CHAOS_PLATE)
    parts += [p for p in weapon if not p[0].startswith('arm')]
    return moved(parts, 5, 5)


def w_chaos_axe(cloth=CHAOS_PLATE):
    return [arm('armR', 37, 25, 37, 12, cloth), ('haft', DARK_WOOD, R(36, 0, 38, 20)),
            ('axe', CHAOS_PLATE, P((38, 1), (47, -2), (47, 10), (38, 8))), ('axe.edge', FLAT(STEEL[0]), R(46, -1, 46, 9)), hand('handR', 37, 15)]


def woc_role_weapon(role, base, field=CHAOS_RED):
    if role == 'standard':
        return standard(field=field, mark=CHAOS_BRONZE)
    if role == 'musician':
        return horn(metal=CHAOS_BRONZE)
    return base()


def chaos_monster(colour, w=100, h=100, horns=True, wings=False):
    parts = []
    if wings:
        parts += [('wingL', colour, P((w * .45, h * .35), (w * .02, h * .15), (w * .1, h * .6))), ('wingR', colour, P((w * .55, h * .35), (w * .98, h * .15), (w * .9, h * .6)))]
    parts += [('body', colour, O(w * .2, h * .25, w * .8, h * .9)),
              ('belly', FLAT(colour[0]), O(w * .35, h * .4, w * .65, h * .8)),
              ('head', colour, O(w * .32, h * .05, w * .68, h * .35)),
              ('eyes', FLAT((0xf0, 0xe0, 0x40)), PX((int(w * .42), int(h * .15)), (int(w * .58), int(h * .15))))]
    if horns:
        parts += [('horns', IVORY, U(P((w * .35, h * .12), (w * .2, h * .0), (w * .4, h * .08)), P((w * .65, h * .12), (w * .8, h * .0), (w * .6, h * .08))))]
    return [(n, c, tuple(int(v) for v in sh) if isinstance(sh, tuple) and all(isinstance(v, (int, float)) for v in sh) else sh) for n, c, sh in parts] if False else parts


def hellcannon():
    w, h = 200, 300
    parts = [('carriage', CHAOS_PLATE, R(30, 120, 170, 290)), ('carriage.mark', FLAT(CHAOS_BRONZE[1]), U(R(30, 160, 170, 162), R(30, 230, 170, 232))),
             ('wheelL', CHAOS_BRONZE, R(5, 150, 30, 270)), ('wheelR', CHAOS_BRONZE, R(170, 150, 195, 270)),
             ('maw', CHAOS_RED, O(50, 20, 150, 140)), ('maw.inner', FLAT((0xff, 0x8a, 0x10)), O(75, 40, 125, 100)),
             ('teeth', IVORY, U(P((60, 40), (70, 60), (80, 40)), P((120, 40), (130, 60), (140, 40)))),
             ('horns', IVORY, U(P((60, 30), (30, 0), (70, 20)), P((140, 30), (170, 0), (130, 20))))]
    return (w, h), parts


# ==== BEASTMEN BRAYHERDS (2026-10-06) ======================================================
BEAST_FUR = [(0x9a, 0x6a, 0x40), (0x70, 0x48, 0x28), (0x48, 0x2c, 0x16)]
LESSER_BEAST_FUR = [(0xa8, 0x8a, 0x5a), (0x7e, 0x64, 0x3c), (0x52, 0x3e, 0x22)]
BULL_HIDE = [(0x7a, 0x40, 0x30), (0x56, 0x28, 0x1c), (0x34, 0x14, 0x0c)]


def beastman(weapon, fur=BEAST_FUR, horns=IVORY, role='', size=50, big=False):
    parts = [('body', fur, O(10, 18, 40, 38)),
             ('shoulderL', fur, O(6, 18, 18, 30)), ('shoulderR', fur, O(32, 18, 44, 30))]
    parts += [p for p in weapon if p[0].startswith('arm')]
    parts += [('head', fur, O(17, 12, 33, 30)), ('snout', FLAT(fur[2]), O(21, 8, 29, 16)),
              ('hornL', horns, P((18, 16), (8, 4) if big else (12, 8), (20, 12))), ('hornR', horns, P((32, 16), (42, 4) if big else (38, 8), (30, 12)))]
    if role == 'champion':
        parts.append(('crown', GOLD, R(20, 18, 30, 20)))
    parts += [p for p in weapon if not p[0].startswith('arm')]
    return parts


def bm_weapon(role, base, field=CLOTH_RED):
    if role == 'standard':
        return standard(field=field, mark=BEAST_FUR)
    if role == 'musician':
        return horn(metal=IVORY)
    return base()


# ==== OGRE CLANS (2026-10-06) ===========================================================
OGRE_SKIN = [(0xd8, 0xb8, 0x98), (0xb0, 0x90, 0x70), (0x7a, 0x60, 0x48)]
GUTPLATE = [(0xe0, 0xc0, 0x60), (0xb0, 0x8a, 0x30), (0x70, 0x56, 0x18)]


def ogre(role='', weapon='fist', gun=False, skin=OGRE_SKIN, plate=GUTPLATE):
    # an 80 px (40 mm) figure: a huge gut with its gutplate, shoulders, a small head, two fists
    parts = [('gut', skin, O(14, 30, 66, 74)), ('gutplate', plate, O(28, 40, 52, 64)), ('gutplate.mark', FLAT(plate[2]), R(39, 42, 41, 62)),
             ('shoulderL', skin, O(6, 26, 30, 48)), ('shoulderR', skin, O(50, 26, 74, 48)),
             ('head', skin, O(30, 14, 50, 36)), ('topknot', CLOTH_BLACK, O(36, 8, 44, 18))]
    if role == 'champion':
        parts.append(('helm', IRON, O(30, 14, 50, 26)))
    if role == 'standard':
        parts += [('pole', WOOD, R(62, 0, 65, 60)), ('flag', CLOTH_RED, R(65, 2, 79, 20)), ('flag.mark', FLAT(GUTPLATE[0]), O(68, 6, 76, 16))]
    elif gun:
        parts += [('gun', GUNMETAL, R(58, 0, 70, 40)), ('gun.muzzle', FLAT(OUTLINE), R(60, 0, 68, 3))]
    elif weapon == 'great':
        parts += [('haft', WOOD, R(60, 4, 64, 46)), ('blade', STEEL, P((56, 0), (72, 2), (72, 16), (56, 14)))]
    else:
        parts += [('fistL', IRON, O(2, 40, 16, 54)), ('fistR', IRON, O(64, 40, 78, 54))]
    return parts


# ==== HIGH ELF REALMS (2026-10-07) ==========================================================
ELF_WHITE = [(0xf8, 0xf8, 0xfc), (0xd6, 0xda, 0xe4), (0xa0, 0xa6, 0xb4)]
ELF_BLUE = [(0x6a, 0x9a, 0xd8), (0x40, 0x6e, 0xae), (0x24, 0x44, 0x78)]
ELF_HAIR = [(0xf6, 0xe8, 0xa8), (0xd8, 0xc4, 0x7a), (0xa0, 0x8a, 0x48)]


def elf(weapon, cloth=ELF_BLUE, role='', helm=True, plume=ELF_WHITE):
    parts = [('cloak', cloth, P((12, 22), (38, 22), (40, 46), (25, 48), (10, 46))),
             ('body', ELF_WHITE, O(13, 18, 37, 34)),
             ('trim', FLAT(GOLD[0]), R(24, 19, 25, 33))]
    parts += [p for p in weapon if p[0].startswith('arm')]
    if helm:
        parts += [('helm', STEEL, P((19, 14), (31, 14), (33, 26), (25, 30), (17, 26))), ('plume', plume, R(24, 10, 26, 22))]
    else:
        parts += [('hair', ELF_HAIR, O(18, 14, 32, 30)), ('face', SKIN, O(21, 13, 29, 21))]
    if role == 'champion':
        parts.append(('crest', GOLD, R(20, 14, 30, 16)))
    parts += [p for p in weapon if not p[0].startswith('arm')]
    return parts


# ---- the Wood Elf Realms ------------------------------------------------------------------
ELF_GREEN = [(0x7a, 0xb0, 0x5a), (0x4e, 0x82, 0x36), (0x2a, 0x52, 0x1c)]
ELF_AUTUMN = [(0xd8, 0x8a, 0x3a), (0xa8, 0x5e, 0x20), (0x6a, 0x36, 0x10)]
BARK = [(0x8a, 0x6a, 0x48), (0x62, 0x48, 0x2e), (0x3a, 0x2a, 0x1a)]
LEAF = [(0x8e, 0xc0, 0x4a), (0x5c, 0x90, 0x2c), (0x32, 0x5c, 0x16)]


def tree_spirit(w=50, h=50, canopy=LEAF, role=''):
    # a tree seen from above: a ring of foliage round a knotted trunk and two branching arms
    cx, cy = w // 2, h // 2
    parts = [('canopy', canopy, O(cx - w * 0.44, cy - h * 0.44, cx + w * 0.44, cy + h * 0.44)),
             ('arm1', BARK, P((cx - w * 0.42, cy - 2), (cx - 3, cy - 4), (cx - 3, cy + 2), (cx - w * 0.40, cy + 4))),
             ('arm2', BARK, P((cx + w * 0.42, cy - 2), (cx + 3, cy - 4), (cx + 3, cy + 2), (cx + w * 0.40, cy + 4))),
             ('trunk', BARK, O(cx - w * 0.16, cy - h * 0.16, cx + w * 0.16, cy + h * 0.16)),
             ('eyes', FLAT((0xf0, 0xe0, 0x60)), R(cx - 3, cy - h * 0.10, cx + 3, cy - h * 0.10 + 1))]
    if role == 'champion':
        parts.append(('crest', ELF_AUTUMN, O(cx - 4, cy - 4, cx + 4, cy + 4)))
    return parts


DE_PURPLE = [(0x8a, 0x4a, 0xa8), (0x5e, 0x2c, 0x7a), (0x36, 0x16, 0x4a)]
DE_BLACK = [(0x4a, 0x48, 0x56), (0x2c, 0x2a, 0x36), (0x18, 0x16, 0x1e)]
COLD_ONE = [(0x7a, 0x9a, 0x6a), (0x52, 0x70, 0x48), (0x30, 0x48, 0x2a)]


BONE = [(0xe8, 0xe2, 0xcc), (0xc4, 0xbc, 0xa0), (0x8a, 0x82, 0x6a)]
ZOMBIE = [(0x9a, 0xa8, 0x82), (0x72, 0x80, 0x5c), (0x4a, 0x54, 0x3a)]
VC_RED = [(0xa8, 0x2a, 0x3a), (0x7a, 0x18, 0x26), (0x4a, 0x0c, 0x16)]
GHOST = [(0xb8, 0xe8, 0xd8), (0x82, 0xc4, 0xb0), (0x4e, 0x8a, 0x78)]


def vc_weapon(role, base, field=VC_RED):
    if role == 'standard':
        return standard(field=field, mark=BONE)
    if role == 'musician':
        return drum()
    return base()


def de_weapon(role, base, field=DE_PURPLE):
    if role == 'standard':
        return standard(field=field, mark=CLOTH_RED)
    if role == 'musician':
        return horn(metal=STEEL)
    return base()


def we_weapon(role, base, field=ELF_GREEN):
    if role == 'standard':
        return standard(field=field, mark=ELF_AUTUMN)
    if role == 'musician':
        return horn(metal=WOOD)
    return base()


def he_weapon(role, base, field=ELF_BLUE):
    if role == 'standard':
        return standard(field=field, mark=ELF_WHITE)
    if role == 'musician':
        return horn(metal=GOLD)
    return base()


# ==== THE CATALOGUE ========================================================================
# name (no .png) -> (base mm or machine canvas px, kind, parts builder)
def catalogue():
    E, G = 'tow-emp-', 'tow-og-'
    inf = (25, 25)
    cat = {}

    def model(name, mm, fn):
        cat[name] = ('model', mm, fn)

    def machine(name, fn):
        cat[name] = ('machine', None, fn)

    model(E + 'general', inf, general)
    model(E + 'captain-bsb', inf, captain_bsb)
    model(E + 'master-mage', inf, master_mage)
    model(E + 'halberdier', inf, lambda: trooper(w_halberd()))
    model(E + 'halberdier-champion', inf, lambda: trooper(w_halberd(), head='hat'))
    model(E + 'halberdier-standard', inf, lambda: trooper(standard()))
    model(E + 'halberdier-musician', inf, lambda: trooper(drum()))
    model(E + 'spearman', inf, lambda: trooper(w_spear()))
    model(E + 'spearman-champion', inf, lambda: trooper(w_spear(), head='hat'))
    model(E + 'spearman-standard', inf, lambda: trooper(standard() + w_spear()[:3] + [hand('handL', 15, 20)]))
    model(E + 'spearman-musician', inf, lambda: trooper(drum()))
    model(E + 'handgunner', inf, lambda: trooper(w_handgun()))
    model(E + 'handgunner-champion', inf, lambda: trooper(w_handgun(), head='hat'))
    model(E + 'crossbowman', inf, lambda: trooper(w_crossbow()))
    model(E + 'crossbowman-champion', inf, lambda: trooper(w_crossbow(), head='hat'))
    model(E + 'greatsword', inf, lambda: trooper(w_greatsword(), head='greathelm', plate=True))
    model(E + 'greatsword-champion', inf, lambda: trooper(w_greatsword(), head='hat', plate=True))
    model(E + 'greatsword-standard', inf, lambda: trooper(standard(field=CLOTH_RED, mark=CLOTH_WHITE), head='greathelm', plate=True))
    model(E + 'greatsword-musician', inf, lambda: trooper(horn(), head=great_helm(cy=27), plate=True))
    for role in ('', 'champion', 'standard', 'musician'):
        model(E + 'knight' + ('-' + role if role else ''), (30, 60), lambda role=role: knight(role))
    model(E + 'pistolier', (30, 60), pistolier)
    model(E + 'pistolier-champion', (30, 60), lambda: pistolier('champion'))
    machine(E + 'great-cannon', great_cannon)
    machine(E + 'mortar', mortar)
    machine(E + 'volley', volley)
    model(E + 'artillery-crew', inf, lambda: trooper(w_rammer(), head='cap'))

    model(G + 'warboss', inf, warboss)
    model(G + 'bigboss-bsb', inf, bigboss_bsb)
    model(G + 'weirdboy', inf, weirdboy)
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        model(G + 'orc-boy' + sfx, inf, lambda role=role: orc(role))
    model(G + 'orc-archer', inf, orc_archer)
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        model(G + 'night-goblin' + sfx, inf, lambda role=role: night_goblin(role))
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        model(G + 'black-orc' + sfx, (30, 30), lambda role=role: black_orc(role))
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        model(G + 'wolf-rider' + sfx, (25, 50), lambda role=role: wolf_rider(role))
    model(G + 'wolf-chariot', (50, 100), wolf_chariot)
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        model(G + 'boar-boy' + sfx, (30, 60), lambda role=role: boar_boy(role))
    model(G + 'boar-chariot', (50, 100), boar_chariot)
    model(G + 'troll', (40, 40), troll)
    model(G + 'giant', (50, 75), giant)
    machine(G + 'rock-lobber', rock_lobber)
    machine(G + 'bolt-throwa', bolt_throwa)
    model(G + 'goblin-crew', inf, lambda: goblin_figure(25, 26, weapon='hammer'))
    model(G + 'fanatic', inf, fanatic)
    model(G + 'cave-beast-hopper', inf, cave-beast_hopper)
    model(G + 'cave-beast-hopper-champion', inf, lambda: cave-beast_hopper('champion'))
    model(G + 'mangler-cave-beasts', (50, 75), mangler_cave-beasts)
    model(E + 'griffon-rider', (60, 100), griffon_rider)
    model(E + 'priest-of-founder', inf, lambda: warrior_priest('founder'))
    model(E + 'priest-of-wolffather', inf, lambda: warrior_priest('wolffather'))
    model(G + 'wyvern-rider', (50, 100), wyvern_rider)
    model(G + 'cave-cave-beast-rider', (50, 50), cave_cave-beast_rider)
    model(G + 'orc-bully', inf, orc_bully)

    B = 'tow-brt-'
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        model(B + 'knight' + sfx, (30, 60), lambda role=role: brt_knight(role))
        model(B + 'knight-errant' + sfx, (30, 60), lambda role=role: brt_knight(role, field=YELLOW, second=CLOTH_RED))
        model(B + 'questing-knight' + sfx, (30, 60), lambda role=role: brt_knight(role, field=BRT_GREEN, second=CLOTH_WHITE, weapon='great'))
        model(B + 'grail-knight' + sfx, (30, 60), lambda role=role: brt_knight(role, field=CLOTH_WHITE, second=CLOTH_BLUE, grail=True))
        model(B + 'pegasus-knight' + sfx, (30, 60), lambda role=role: pegasus_knight(role))
        model(B + 'man-at-arms' + sfx, inf, lambda role=role: peasant(standard(field=CLOTH_BLUE, mark=CLOTH_RED) if role == 'standard' else horn() if role == 'musician' else w_polearm(), role=role))
    model(B + 'bowman', inf, lambda: peasant(w_longbow(), tabard=CLOTH_RED, head='hood'))
    model(B + 'bowman-champion', inf, lambda: peasant(w_longbow(), tabard=CLOTH_RED, role='champion'))
    model(B + 'squire', inf, lambda: peasant(w_longbow(), tabard=CLOTH_BLUE, head='hood'))
    model(B + 'pilgrim', inf, lambda: peasant(w_flail(), tabard=CLOTH_WHITE, head='hood'))
    model(B + 'reliquae', inf, reliquae)
    model(B + 'grail-monk', inf, lambda: peasant(w_flail(), tabard=CLOTH_WHITE, head='hood'))
    model(B + 'damsel', inf, damsel)
    model(B + 'prophetess', inf, lambda: damsel(gold=True))
    model(B + 'sergeant', inf, lambda: peasant(w_sword(), role='champion'))
    model(B + 'lord', inf, lambda: trooper(w_sword(), head=great_helm(plume=CLOTH_BLUE), plate=True))
    model(B + 'lord-bsb', inf, lambda: trooper(standard(field=CLOTH_BLUE, mark=CLOTH_RED, big=True), head=great_helm(plume=CLOTH_RED), plate=True))
    model(B + 'lord-mounted', (30, 60), lambda: brt_knight('champion', field=CLOTH_BLUE, second=YELLOW))
    model(B + 'spirit-knight', (30, 60), lambda: brt_knight('champion', field=BRT_GREEN, second=GHOST_GREEN, weapon='great', coat=GHOST_GREEN, plume=GHOST_GREEN))
    model(B + 'mounted-yeoman', (25, 50), yeoman)
    machine(B + 'trebuchet', trebuchet)
    model(B + 'peasant-crew', inf, lambda: peasant(w_rammer(), tabard=CLOTH_BLUE, head='hood'))

    N = 'tow-ren-'
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        for kind in ('halberd', 'spear', 'great', 'crossbow', 'handgun'):
            model(N + 'sellsword-' + kind + sfx, inf, lambda kind=kind, role=role: sellsword(ren_weapon(kind, role), role))
        model(N + 'freeblade' + sfx, (30, 60), lambda role=role: brt_knight(role, field=REN_PURPLE, second=CLOTH_BLACK, coat=HORSE_BAY, plume=REN_ORANGE))
        model(N + 'brigand' + sfx, inf, lambda role=role: peasant(standard(field=CLOTH_BLACK, mark=REN_ORANGE) if role == 'standard' else horn() if role == 'musician' else w_sword(), tabard=CLOTH_BLACK, head='hood', role=role))
        model(N + 'militia' + sfx, inf, lambda role=role: peasant(w_sword(), tabard=REN_ORANGE, head='kettle', role=role))
    model(N + 'prince', inf, lambda: trooper(w_sword(), head=great_helm(plume=REN_PURPLE), plate=True))
    model(N + 'captain-bsb', inf, lambda: trooper(standard(field=REN_PURPLE, mark=REN_ORANGE, big=True), head=great_helm(plume=REN_ORANGE), plate=True))
    model(N + 'lord-mounted', (30, 60), lambda: brt_knight('champion', field=REN_PURPLE, second=REN_ORANGE, coat=HORSE_BAY, plume=REN_ORANGE))
    machine(N + 'organ-gun', organ_gun)

    W = 'tow-dw-'
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        rw = (lambda base: (lambda: standard(field=DW_BLUE, mark=GOLD) if role == 'standard' else horn(metal=BRASS) if role == 'musician' else base()))
        model(W + 'warrior' + sfx, inf, lambda role=role: dwarf(standard(field=DW_BLUE, mark=GOLD) if role == 'standard' else horn() if role == 'musician' else w_axe(), role=role, shield=WOOD))
        model(W + 'longbeard' + sfx, inf, lambda role=role: dwarf(standard(field=DW_BLUE, mark=GOLD) if role == 'standard' else horn() if role == 'musician' else w_axe(), beard=BEARD_WHITE, role=role, shield=WOOD))
        model(W + 'hammerer' + sfx, inf, lambda role=role: dwarf(standard(field=GOLD, mark=DW_BLUE) if role == 'standard' else horn() if role == 'musician' else w_hammer(), cloth=GOLD, role=role, crest=GOLD))
        model(W + 'iron-guard' + sfx, inf, lambda role=role: dwarf(standard(field=GUNMETAL, mark=GOLD) if role == 'standard' else horn() if role == 'musician' else w_axe(), armour=GUNMETAL, cloth=GUNMETAL, role=role, shield=GUNMETAL))
        model(W + 'fire-guard' + sfx, inf, lambda role=role: dwarf(standard(field=GUNMETAL, mark=CLOTH_RED) if role == 'standard' else horn() if role == 'musician' else w_handgun(), armour=GUNMETAL, cloth=CLOTH_RED, role=role))
        model(W + 'miner' + sfx, inf, lambda role=role: dwarf(standard(field=LEATHER, mark=GOLD) if role == 'standard' else horn() if role == 'musician' else w_pick(), cloth=LEATHER, role=role))
        model(W + 'slayer' + sfx, inf, lambda role=role: dwarf(standard(field=SLAYER_HAIR, mark=CLOTH_BLACK) if role == 'standard' else horn() if role == 'musician' else w_axe(cloth=SKIN), armour=SKIN, cloth=SLAYER_HAIR, helm=False, role=role))
    for role in ('', 'champion'):
        sfx = '-' + role if role else ''
        model(W + 'quarreller' + sfx, inf, lambda role=role: dwarf(w_crossbow(), role=role))
        model(W + 'thunderer' + sfx, inf, lambda role=role: dwarf(w_handgun(), role=role, cloth=CLOTH_RED))
        model(W + 'ranger' + sfx, inf, lambda role=role: dwarf(w_crossbow(), cloth=BRT_GREEN, armour=LEATHER, role=role))
    model(W + 'king', inf, lambda: dwarf(w_axe(), cloth=GOLD, role='champion', shield=GOLD, crest=CLOTH_RED))
    model(W + 'thane', inf, lambda: dwarf(w_axe(), role='champion', shield=WOOD, crest=CLOTH_RED))
    model(W + 'thane-bsb', inf, lambda: dwarf(standard(field=DW_BLUE, mark=GOLD, big=True), role='champion', crest=GOLD))
    model(W + 'runesmith', inf, lambda: dwarf(w_hammer(metal=GOLD), cloth=CLOTH_RED, role='champion', beard=BEARD_WHITE))
    model(W + 'engineer', inf, lambda: dwarf(w_handgun(), cloth=LEATHER, role='champion'))
    model(W + 'slayer-hero', inf, lambda: dwarf(w_axe(cloth=SKIN), armour=SKIN, cloth=SLAYER_HAIR, helm=False, role='champion'))
    model(W + 'crew', inf, lambda: dwarf(w_rammer(), cloth=LEATHER))
    model(W + 'rotor-craft', (50, 50), lambda: rotor craft())
    model(W + 'rotor-bomber', (50, 50), lambda: rotor craft(True))
    model(W + 'shieldbearers', (50, 50), lambda: moved(dwarf(w_axe(), cloth=GOLD, role='champion', crest=CLOTH_RED), 25, 25))
    machine(W + 'anvil', anvil)
    machine(W + 'flame-cannon', flame_cannon)
    machine(W + 'goblin-hewer', hewer)

    X = 'tow-woc-'
    i30 = (30, 30)
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        model(X + 'warrior' + sfx, i30, lambda role=role: chaos_warrior(woc_role_weapon(role, w_chaos_axe), role=role))
        model(X + 'chosen' + sfx, i30, lambda role=role: chaos_warrior(woc_role_weapon(role, w_greatsword, field=GOLD), role=role, trim=GOLD, cloak=CHAOS_RED))
        model(X + 'marauder' + sfx, i30, lambda role=role: chaos_warrior(woc_role_weapon(role, lambda: w_chaos_axe(cloth=SKIN), field=FUR), role=role, trim=IRON, marauder=True))
        model(X + 'knight' + sfx, (30, 60), lambda role=role: brt_knight(role, field=CHAOS_PLATE, second=CHAOS_RED, coat=CLOTH_BLACK, plume=CHAOS_RED))
        model(X + 'horseman' + sfx, (30, 60), lambda role=role: brt_knight(role, field=FUR, second=FUR, coat=HORSE_BAY, weapon='great'))
    model(X + 'hound', (25, 50), lambda: moved(wolf_body(), 0, 0))
    model(X + 'lord', i30, lambda: chaos_warrior(w_chaos_axe(), role='champion', cloak=CHAOS_RED))
    model(X + 'sorcerer', i30, lambda: chaos_warrior(w_sword(), role='champion', trim=CLOTH_BLUE, cloak=CLOTH_BLUE))
    model(X + 'forsaken', i30, lambda: chaos_warrior(w_chaos_axe(cloth=SKIN), trim=SKIN, cloak=None))
    model(X + 'ogre', (40, 40), lambda: moved(chaos_warrior(w_chaos_axe()), 5, 5))
    model(X + 'daemon-prince', (50, 50), lambda: chaos_monster(CHAOS_RED, 100, 100, wings=True))
    model(X + 'spawn', (50, 50), lambda: chaos_monster(FLESH if 'FLESH' in globals() else SKIN, 100, 100, horns=False))
    model(X + 'monster', (60, 100), lambda: chaos_monster(CHAOS_PLATE, 120, 200, wings=True))
    model(X + 'dragon-ogre', (50, 75), lambda: chaos_monster(CHAOS_PLATE, 100, 150, horns=True))
    machine(X + 'hellcannon', hellcannon)

    Y = 'tow-bm-'
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        model(Y + 'gor' + sfx, inf, lambda role=role: beastman(bm_weapon(role, lambda: w_chaos_axe(cloth=BEAST_FUR)), role=role))
        model(Y + 'lesser-beast' + sfx, inf, lambda role=role: beastman(bm_weapon(role, w_spear, field=LESSER_BEAST_FUR), fur=LESSER_BEAST_FUR, role=role))
        model(Y + 'great-beast' + sfx, (30, 30), lambda role=role: moved(beastman(bm_weapon(role, w_greatsword, field=CHAOS_PLATE), fur=BEAST_FUR, role=role, big=True), 5, 5))
        model(Y + 'minotaur' + sfx, (50, 50), lambda role=role: moved(beastman(bm_weapon(role, w_greatsword), fur=BULL_HIDE, role=role, big=True), 25, 25))
        model(Y + 'centaur-beast' + sfx, (30, 60), lambda role=role: brt_knight(role, field=BEAST_FUR, second=BEAST_FUR, coat=HORSE_BAY, weapon='great'))
    model(Y + 'beastlord', (30, 30), lambda: moved(beastman(w_greatsword(), role='champion', big=True), 5, 5))
    model(Y + 'shaman', (30, 30), lambda: moved(beastman(w_sword(), fur=LESSER_BEAST_FUR, role='champion'), 5, 5))
    model(Y + 'harpy', inf, lambda: beastman(w_sword(), fur=SKIN, horns=CLOTH_BLACK))
    model(Y + 'boar', (50, 75), lambda: chaos_monster(BEAST_FUR, 100, 150))
    model(Y + 'doombull', (50, 50), lambda: moved(beastman(w_chaos_axe(cloth=BULL_HIDE), fur=BULL_HIDE, role='champion', big=True), 25, 25))

    Z = 'tow-ok-'
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        model(Z + 'bull' + sfx, (40, 40), lambda role=role: ogre(role))
        model(Z + 'irongut' + sfx, (40, 40), lambda role=role: ogre(role, weapon='great', plate=IRON))
        model(Z + 'ogre-gunner' + sfx, (40, 40), lambda role=role: ogre(role, gun=True))
        model(Z + 'lesser-goblin' + sfx, inf, lambda role=role: goblin_figure(25, 26, role=role if role in ('', 'champion') else '', weapon='spear'))
    model(Z + 'tyrant', (40, 40), lambda: ogre('champion', weapon='great', plate=GOLD))
    model(Z + 'butcher', (40, 40), lambda: ogre('', weapon='fist', plate=CLOTH_RED))
    model(Z + 'great-tusker', (50, 100), lambda: chaos_monster(FUR, 100, 200, horns=True))
    model(Z + 'sabre-cat', (25, 50), lambda: wolf_body())

    V = 'tow-he-'
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        model(V + 'spearman' + sfx, inf, lambda role=role: elf(he_weapon(role, w_spear), role=role))
        model(V + 'archer' + sfx, inf, lambda role=role: elf(he_weapon(role, lambda: w_longbow(cloth=ELF_WHITE)), role=role, helm=False))
        model(V + 'seaguard' + sfx, inf, lambda role=role: elf(he_weapon(role, w_spear, field=CLOTH_WHITE), cloth=CLOTH_GREY, role=role))
        model(V + 'swordmaster' + sfx, inf, lambda role=role: elf(he_weapon(role, w_greatsword), cloth=CLOTH_WHITE, role=role))
        model(V + 'whitelion' + sfx, inf, lambda role=role: elf(he_weapon(role, w_chaos_axe), cloth=IVORY, role=role, helm=False))
        model(V + 'phoenixguard' + sfx, inf, lambda role=role: elf(he_weapon(role, w_halberd, field=CLOTH_RED), cloth=CLOTH_RED, role=role, plume=CLOTH_RED))
        model(V + 'silverhelm' + sfx, (30, 60), lambda role=role: brt_knight(role, field=ELF_WHITE, second=ELF_BLUE, coat=HORSE_GREY, plume=ELF_WHITE))
        model(V + 'reaver' + sfx, (30, 60), lambda role=role: brt_knight(role, field=ELF_BLUE, second=ELF_WHITE, coat=HORSE_GREY, weapon='great'))
        model(V + 'dragonprince' + sfx, (30, 60), lambda role=role: brt_knight(role, field=CLOTH_RED, second=GOLD, coat=HORSE_GREY, plume=CLOTH_RED))
    model(V + 'prince', inf, lambda: elf(w_sword(), role='champion', cloth=GOLD))
    model(V + 'mage', inf, lambda: elf(w_sword(), cloth=CLOTH_WHITE, helm=False, role='champion'))
    model(V + 'sister', inf, lambda: elf(w_longbow(cloth=ELF_WHITE), cloth=CLOTH_WHITE, helm=False))
    model(V + 'eagle', (50, 50), lambda: chaos_monster(BEAST_FUR, 100, 100, horns=False, wings=True))

    X = 'tow-we-'
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        model(X + 'gladeguard' + sfx, inf, lambda role=role: elf(we_weapon(role, lambda: w_longbow(cloth=ELF_GREEN)), cloth=ELF_GREEN, role=role, helm=False))
        model(X + 'scout' + sfx, inf, lambda role=role: elf(we_weapon(role, lambda: w_longbow(cloth=BRT_BROWN)), cloth=BRT_BROWN, role=role, helm=False))
        model(X + 'eternalguard' + sfx, inf, lambda role=role: elf(we_weapon(role, w_spear, field=ELF_AUTUMN), cloth=ELF_AUTUMN, role=role, plume=ELF_GREEN))
        model(X + 'wardancer' + sfx, inf, lambda role=role: elf(we_weapon(role, lambda: w_sword()), cloth=CLOTH_RED, role=role, helm=False))
        model(X + 'ranger' + sfx, inf, lambda role=role: elf(we_weapon(role, w_halberd, field=BRT_BROWN), cloth=CLOTH_GREY, role=role, plume=BRT_BROWN))
        model(X + 'gladerider' + sfx, (30, 60), lambda role=role: brt_knight(role, field=ELF_GREEN, second=ELF_AUTUMN, coat=HORSE_BAY, plume=ELF_GREEN))
        model(X + 'wildrider' + sfx, (30, 60), lambda role=role: brt_knight(role, field=BRT_BROWN, second=ELF_GREEN, coat=HORSE_BAY, weapon='great'))
        model(X + 'sister' + sfx, (30, 60), lambda role=role: brt_knight(role, field=CLOTH_WHITE, second=ELF_GREEN, coat=HORSE_GREY, weapon='great'))
        model(X + 'dryad' + sfx, inf, lambda role=role: tree_spirit(50, 50, canopy=ELF_AUTUMN, role=role))
        model(X + 'treekin' + sfx, (40, 40), lambda role=role: tree_spirit(80, 80, role=role))
    model(X + 'gladelord', inf, lambda: elf(w_sword(), role='champion', cloth=ELF_GREEN))
    model(X + 'mage', inf, lambda: elf(w_sword(), cloth=CLOTH_WHITE, helm=False, role='champion'))
    model(X + 'waystalker', inf, lambda: elf(w_longbow(cloth=CLOTH_GREY), cloth=CLOTH_GREY, helm=False, role='champion'))
    model(X + 'shadowdancer', inf, lambda: elf(w_spear(), cloth=CLOTH_BLACK, helm=False, role='champion'))
    model(X + 'waywatcher', inf, lambda: elf(w_longbow(cloth=CLOTH_GREY), cloth=CLOTH_GREY, helm=False))
    model(X + 'treeman', (60, 100), lambda: tree_spirit(120, 200, role='champion'))
    model(X + 'branchwraith', inf, lambda: tree_spirit(50, 50, canopy=ELF_AUTUMN, role='champion'))
    model(X + 'warhawk', (50, 50), lambda: chaos_monster(CLOTH_GREY, 100, 100, horns=False, wings=True))
    model(X + 'hunt-king', (50, 50), lambda: moved(elf(w_spear(), cloth=ELF_GREEN, helm=False, role='champion'), 25, 25))

    D = 'tow-de-'
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        model(D + 'warrior' + sfx, inf, lambda role=role: elf(de_weapon(role, w_spear), cloth=DE_PURPLE, role=role, plume=DE_BLACK))
        model(D + 'crossbow' + sfx, inf, lambda role=role: elf(de_weapon(role, w_crossbow), cloth=DE_PURPLE, role=role, plume=DE_BLACK))
        model(D + 'corsair' + sfx, inf, lambda role=role: elf(de_weapon(role, lambda: w_sword()), cloth=DE_BLACK, role=role, helm=False))
        model(D + 'witchelf' + sfx, inf, lambda role=role: elf(de_weapon(role, lambda: w_sword(), field=CLOTH_RED), cloth=CLOTH_RED, role=role, helm=False))
        model(D + 'executioner' + sfx, inf, lambda role=role: elf(de_weapon(role, w_greatsword, field=DE_BLACK), cloth=DE_BLACK, role=role, plume=CLOTH_RED))
        model(D + 'blackguard' + sfx, inf, lambda role=role: elf(de_weapon(role, w_halberd, field=DE_BLACK), cloth=DE_BLACK, role=role, plume=DE_PURPLE))
        model(D + 'darkrider' + sfx, (30, 60), lambda role=role: brt_knight(role, field=DE_PURPLE, second=DE_BLACK, coat=CLOTH_BLACK, weapon='great'))
        model(D + 'coldone' + sfx, (30, 60), lambda role=role: brt_knight(role, field=DE_BLACK, second=DE_PURPLE, coat=COLD_ONE, plume=DE_PURPLE))
    model(D + 'dreadlord', inf, lambda: elf(w_sword(), role='champion', cloth=DE_BLACK, plume=DE_PURPLE))
    model(D + 'sorceress', inf, lambda: elf(w_sword(), cloth=DE_PURPLE, helm=False, role='champion'))
    model(D + 'hag', inf, lambda: elf(w_sword(), cloth=CLOTH_RED, helm=False, role='champion'))
    model(D + 'shade', inf, lambda: elf(w_crossbow(), cloth=CLOTH_GREY, helm=False))
    model(D + 'harpy', inf, lambda: beastman(w_sword(), fur=DE_PURPLE, horns=CLOTH_BLACK))
    model(D + 'monster', (50, 100), lambda: chaos_monster(COLD_ONE, 100, 200, horns=True))
    model(D + 'medusa', (50, 50), lambda: chaos_monster(DE_PURPLE, 100, 100, horns=False))

    Q = 'tow-vc-'
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        model(Q + 'skeleton' + sfx, inf, lambda role=role: elf(vc_weapon(role, w_spear), cloth=BONE, role=role, plume=VC_RED))
        model(Q + 'zombie' + sfx, inf, lambda role=role: elf(vc_weapon(role, lambda: w_sword()), cloth=ZOMBIE, role=role, helm=False))
        model(Q + 'ghoul' + sfx, inf, lambda role=role: beastman(w_sword(), fur=ZOMBIE, horns=BONE, role=role))
        model(Q + 'graveguard' + sfx, inf, lambda role=role: elf(vc_weapon(role, w_greatsword), cloth=CLOTH_BLACK, role=role, plume=VC_RED))
        model(Q + 'blackknight' + sfx, (30, 60), lambda role=role: brt_knight(role, field=CLOTH_BLACK, second=VC_RED, coat=BONE, plume=VC_RED))
        model(Q + 'bloodknight' + sfx, (30, 60), lambda role=role: brt_knight(role, field=VC_RED, second=CLOTH_BLACK, coat=CLOTH_BLACK, plume=VC_RED))
        model(Q + 'hexwraith' + sfx, (30, 60), lambda role=role: brt_knight(role, field=GHOST, second=CLOTH_BLACK, coat=GHOST, weapon='great'))
        model(Q + 'direwolf' + sfx, (25, 50), lambda role=role: wolf_body())
    model(Q + 'vampire', inf, lambda: elf(w_sword(), role='champion', cloth=VC_RED, helm=False))
    model(Q + 'necromancer', inf, lambda: elf(w_sword(), cloth=CLOTH_BLACK, helm=False, role='champion'))
    model(Q + 'wight', inf, lambda: elf(w_sword(), cloth=BONE, role='champion', plume=VC_RED))
    model(Q + 'wraith', inf, lambda: elf(w_greatsword(), cloth=GHOST, helm=False, role='champion'))
    model(Q + 'horror', (40, 40), lambda: beastman(w_sword(), fur=ZOMBIE, horns=BONE, role='champion', big=True))
    model(Q + 'bat', (40, 40), lambda: chaos_monster(CLOTH_BLACK, 80, 80, horns=False, wings=True))
    model(Q + 'spirit', (40, 40), lambda: chaos_monster(GHOST, 80, 80, horns=False))
    model(Q + 'monster', (50, 100), lambda: chaos_monster(BONE, 100, 200, horns=False, wings=True))

    K = 'tow-tk-'
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        model(K + 'skeleton' + sfx, inf, lambda role=role: elf(vc_weapon(role, w_spear, field=GOLD), cloth=BONE, role=role, plume=GOLD))
        model(K + 'archer' + sfx, inf, lambda role=role: elf(vc_weapon(role, lambda: w_longbow(cloth=GOLD), field=GOLD), cloth=BONE, role=role, helm=False))
        model(K + 'tombguard' + sfx, inf, lambda role=role: elf(vc_weapon(role, w_halberd, field=GOLD), cloth=GOLD, role=role, plume=CLOTH_BLUE))
        model(K + 'horseman' + sfx, (30, 60), lambda role=role: brt_knight(role, field=BONE, second=GOLD, coat=BONE, plume=GOLD))
    model(K + 'king', inf, lambda: elf(w_sword(), role='champion', cloth=GOLD, plume=CLOTH_BLUE))
    model(K + 'priest', inf, lambda: elf(w_sword(), cloth=CLOTH_WHITE, helm=False, role='champion'))
    model(K + 'construct', (50, 50), lambda: chaos_monster(GOLD, 100, 100, horns=False))
    model(K + 'sphinx', (50, 100), lambda: chaos_monster(GOLD, 100, 200, horns=True))
    model(K + 'swarm', (40, 40), lambda: chaos_monster(BEAST_FUR, 80, 80, horns=False))

    R = 'tow-sk-'
    RAT = [(0x9a, 0x82, 0x6a), (0x72, 0x5c, 0x48), (0x4a, 0x3a, 0x2c)]
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        model(R + 'rat-warrior' + sfx, inf, lambda role=role: beastman(vc_weapon(role, w_spear, field=CLOTH_RED) if role in ('standard', 'musician') else w_spear(), fur=RAT, horns=RAT, role=role))
        model(R + 'elite-ratmen' + sfx, inf, lambda role=role: beastman(vc_weapon(role, w_halberd, field=CLOTH_RED) if role in ('standard', 'musician') else w_halberd(), fur=CLOTH_BLACK, horns=RAT, role=role))
        model(R + 'monk' + sfx, inf, lambda role=role: beastman(w_sword(), fur=ZOMBIE, horns=RAT, role=role))
        model(R + 'runner' + sfx, inf, lambda role=role: beastman(w_sword(), fur=CLOTH_GREY, horns=RAT, role=role))
    model(R + 'warlord', inf, lambda: beastman(w_halberd(), fur=CLOTH_RED, horns=RAT, role='champion'))
    model(R + 'seer', inf, lambda: beastman(w_sword(), fur=CLOTH_WHITE, horns=IVORY, role='champion'))
    model(R + 'team', (40, 20), lambda: beastman(w_crossbow(), fur=RAT, horns=STEEL, role='champion'))
    model(R + 'rat', (25, 50), lambda: wolf_body())
    model(R + 'ogre', (40, 40), lambda: beastman(w_sword(), fur=RAT, horns=IVORY, role='champion', big=True))
    model(R + 'abomination', (50, 100), lambda: chaos_monster(RAT, 100, 200, horns=False))

    Z = 'tow-lz-'
    LIZARD = [(0x5a, 0x9a, 0x8a), (0x3a, 0x70, 0x62), (0x22, 0x48, 0x3e)]
    GECKO = [(0x6a, 0xb8, 0xd8), (0x44, 0x8a, 0xae), (0x24, 0x58, 0x78)]
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        model(Z + 'lizard' + sfx, inf, lambda role=role: beastman(vc_weapon(role, w_spear, field=GOLD) if role in ('standard', 'musician') else w_spear(), fur=LIZARD, horns=GOLD, role=role))
        model(Z + 'templeguard' + sfx, inf, lambda role=role: beastman(vc_weapon(role, w_halberd, field=GOLD) if role in ('standard', 'musician') else w_halberd(), fur=LIZARD, horns=CLOTH_RED, role=role))
        model(Z + 'gecko' + sfx, inf, lambda role=role: beastman(w_spear(), fur=GECKO, horns=GECKO, role=role))
        model(Z + 'coldone' + sfx, (30, 60), lambda role=role: brt_knight(role, field=LIZARD, second=GOLD, coat=COLD_ONE, plume=GOLD))
    model(Z + 'saurushero', inf, lambda: beastman(w_sword(), fur=LIZARD, horns=GOLD, role='champion'))
    model(Z + 'skinkhero', inf, lambda: beastman(w_sword(), fur=GECKO, horns=GOLD, role='champion'))
    model(Z + 'toad', (50, 50), lambda: chaos_monster(GOLD, 100, 100, horns=False))
    model(Z + 'krox', (40, 40), lambda: beastman(w_greatsword(), fur=LIZARD, horns=IVORY, role='champion', big=True))
    model(Z + 'flyer', (50, 50), lambda: chaos_monster(CLOTH_RED, 100, 100, horns=False, wings=True))
    model(Z + 'beast', (50, 100), lambda: chaos_monster(LIZARD, 100, 200, horns=True))
    model(Z + 'salamander', (25, 50), lambda: wolf_body())

    C = 'tow-cd-'
    BRONZE = [(0xc8, 0x8a, 0x48), (0x9a, 0x62, 0x2c), (0x62, 0x3a, 0x16)]
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        model(C + 'guard' + sfx, inf, lambda role=role: dwarf(w_axe(cloth=CLOTH_BLACK), cloth=CLOTH_BLACK, armour=BRONZE, beard=CLOTH_BLACK, role=role))
        model(C + 'ironsworn' + sfx, inf, lambda role=role: dwarf(w_hammer(cloth=CLOTH_RED, metal=BRONZE), cloth=CLOTH_RED, armour=CHAOS_PLATE, beard=CLOTH_BLACK, role=role))
        model(C + 'hobgoblin' + sfx, inf, lambda role=role: goblin_figure(25, 26, role=role if role in ('', 'champion') else '', weapon='spear'))
        model(C + 'centaur' + sfx, (50, 50), lambda role=role: chaos_monster(BRONZE, 100, 100, horns=True))
    model(C + 'sorcerer', inf, lambda: dwarf(w_sword(), cloth=CLOTH_RED, armour=BRONZE, beard=CLOTH_BLACK, role='champion'))
    model(C + 'castellan', inf, lambda: dwarf(w_axe(cloth=CLOTH_BLACK), cloth=CLOTH_BLACK, armour=GOLD, beard=CLOTH_BLACK, role='champion'))
    model(C + 'fire-construct', (40, 40), lambda: chaos_monster(CLOTH_RED, 80, 80, horns=True))

    J = 'tow-gc-'
    JADE = [(0x6a, 0xc8, 0x9a), (0x3e, 0x9a, 0x70), (0x1e, 0x62, 0x44)]
    for role in ('', 'champion', 'standard', 'musician'):
        sfx = '-' + role if role else ''
        model(J + 'jade' + sfx, inf, lambda role=role: elf(vc_weapon(role, w_halberd, field=CLOTH_RED), cloth=JADE, role=role, plume=CLOTH_RED))
        model(J + 'levy' + sfx, inf, lambda role=role: elf(vc_weapon(role, w_spear, field=CLOTH_RED), cloth=BRT_BROWN, role=role, helm=False))
        model(J + 'gunner' + sfx, inf, lambda role=role: elf(w_handgun(), cloth=CLOTH_RED, role=role, plume=JADE))
        model(J + 'lancer' + sfx, (30, 60), lambda role=role: brt_knight(role, field=JADE, second=CLOTH_RED, coat=HORSE_BAY, plume=CLOTH_RED))
    model(J + 'lord', inf, lambda: elf(w_sword(), role='champion', cloth=CLOTH_RED, plume=GOLD))
    model(J + 'mage', inf, lambda: elf(w_sword(), cloth=JADE, helm=False, role='champion'))
    model(J + 'dragon', (50, 100), lambda: chaos_monster(JADE, 100, 200, horns=True, wings=True))
    model(J + 'sentinel', (50, 50), lambda: chaos_monster(BRT_BROWN, 100, 100, horns=False))

    Q2 = 'tow-dc-'
    GOD = {'wrath': CLOTH_RED, 'plague': ZOMBIE, 'excess': DE_PURPLE, 'change': CLOTH_BLUE}
    for god, col in GOD.items():
        for role in ('', 'champion', 'standard', 'musician'):
            sfx = '-' + role if role else ''
            model(Q2 + god + sfx, inf, lambda role=role, col=col: beastman(w_sword(), fur=col, horns=IVORY, role=role))
        model(Q2 + god + '-herald', inf, lambda col=col: beastman(w_sword(), fur=col, horns=GOLD, role='champion'))
        model(Q2 + god + '-cavalry', (30, 60), lambda col=col: brt_knight('', field=col, second=CLOTH_BLACK, coat=col, weapon='great'))
        model(Q2 + god + '-greater', (50, 100), lambda col=col: chaos_monster(col, 100, 200, horns=True, wings=True))
    model(Q2 + 'fury', inf, lambda: chaos_monster(CLOTH_BLACK, 50, 50, horns=True, wings=True))
    return cat


def render_all():
    out = {}
    for name, (kind, mm, fn) in catalogue().items():
        if kind == 'model':
            out[name] = (kind, mm, on_base(mm, fn(), name))
        else:
            size, parts = fn()
            out[name] = (kind, (size[0] // PX_PER_MM, size[1] // PX_PER_MM), draw(size, parts))
    return out


def enlarged(im, f):
    return im.resize((im.width * f, im.height * f), Image.NEAREST)


def regiment(images, front, rank, wide=5, deep=3):
    """A block of bases edge to edge: the front rank's command in the middle."""
    w, h = images[rank].size
    im = Image.new('RGBA', (w * wide, h * deep), (0, 0, 0, 0))
    first = [rank] * wide
    for i, n in enumerate(front):
        first[1 + i] = n
    for r in range(deep):
        for c in range(wide):
            im.alpha_composite(images[first[c] if r == 0 else rank], (c * w, r * h))
    return im


def preview(rendered):
    zoom = 2
    imgs = {n: im for n, (k, mm, im) in rendered.items()}
    sheet_w = 1600
    pad, label_h = 14, 18
    rows, x, y, row_h = [], pad, pad + 26, 0
    placed = []
    for name, im in imgs.items():
        big = enlarged(im, zoom)
        if x + max(big.width, 168) > sheet_w:
            x, y = pad, y + row_h + label_h + pad
            row_h = 0
        placed.append((name, big, x, y))
        x += max(big.width, 168) + pad
        row_h = max(row_h, big.height)
    y += row_h + label_h + pad + 30
    halb = regiment(imgs, ['tow-emp-halberdier-champion', 'tow-emp-halberdier-standard', 'tow-emp-halberdier-musician'], 'tow-emp-halberdier')
    gobs = regiment(imgs, ['tow-og-night-goblin-champion', 'tow-og-night-goblin-standard', 'tow-og-night-goblin-musician'], 'tow-og-night-goblin')
    orcs = regiment(imgs, ['tow-og-black-orc-champion', 'tow-og-black-orc-standard', 'tow-og-black-orc-musician'], 'tow-og-black-orc')
    knights = regiment(imgs, ['tow-emp-knight-champion', 'tow-emp-knight-standard', 'tow-emp-knight-musician'], 'tow-emp-knight', 5, 1)
    blocks = [('Halberdiers 5x3, 1x', halb, 1), ('Night Goblins 5x3, 1x', gobs, 1), ('Halberdiers, 2x', halb, 2),
              ('Night Goblins, 2x', gobs, 2), ('Black Orcs, 1x', orcs, 1), ('Knights, 1x', knights, 1)]
    bx, by, bh = pad, y, 0
    bplaced = []
    for label, im, f in blocks:
        big = enlarged(im, f)
        if bx + big.width + pad > sheet_w:
            bx, by, bh = pad, by + bh + label_h + pad + 10, 0
        bplaced.append((label, big, bx, by))
        bx += big.width + pad * 3
        bh = max(bh, big.height)
    total_h = by + bh + label_h + pad * 2
    sheet = Image.new('RGBA', (sheet_w, total_h), FELT + (255,))
    d = ImageDraw.Draw(sheet)
    d.text((pad, 6), 'earlier-edition sprites — every model at 2x, then regiment blocks (2 px per mm)', fill=(240, 240, 230), font=BIG)
    for name, big, x, y in placed:
        sheet.alpha_composite(big, (x, y))
        d.text((x, y + big.height + 2), name.replace('tow-', ''), fill=(235, 235, 220), font=FONT)
    for label, big, x, y in bplaced:
        sheet.alpha_composite(big, (x, y + label_h))
        d.text((x, y), label, fill=(235, 235, 220), font=FONT)
    sheet.convert('RGB').save(PREVIEW)
    return PREVIEW


def write(rendered):
    os.makedirs(OUT, exist_ok=True)
    manifest = {}
    for name, (kind, mm, im) in rendered.items():
        im.save(os.path.join(OUT, name + '.png'))
        manifest[name] = {'file': name + '.png', 'baseMm': list(mm), 'kind': kind}
    with open(os.path.join(OUT, 'manifest.json'), 'w') as f:
        json.dump(manifest, f, indent=2)
        f.write('\n')
    return manifest


if __name__ == '__main__':
    rendered = render_all()
    if '--write' in sys.argv:
        m = write(rendered)
        print('wrote', len(m), 'sprites + manifest.json to', os.path.normpath(OUT))
        # the Chaos Daemons wear the approved daemon pictures, not the first ones drawn above
        import daemon_tow
        print('daemons:', daemon_tow.write_all(), 'approved daemon pictures')
    if '--write' in sys.argv or '--preview' in sys.argv:
        print('preview', preview(rendered))
    else:
        print(__doc__ or 'usage: --write | --preview')
