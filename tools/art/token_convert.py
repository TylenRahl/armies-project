# TYLENRAHL'S IDEAS PICTURES AS PIXEL TOKENS (2026-10-14). He put eight top-down RPG / VTT token
# pictures in ideas/ ("these are considered tokens — RPG tokens, war-game tokens") and asked for
# them turned into our pixel style, to see what the token style looks like at our sizes before
# any earlier-edition unit is redrawn in it. This only converts HIS pictures; it writes nothing the game
# reads.
#
#   1. the white background and the grid are cut away (flood fill from the border through light,
#      colourless pixels — the figure's own black outline stops it); the grey drop shadow is kept
#      as a soft dark shadow
#   2. shrunk with area resampling to 96 and 64 px (the picture is ~1.6 grid squares across, so a
#      64 px token is ~40 px per base square)
#   3. the figure's colours limited to a small palette (median cut), alpha made hard (pixel art)
#   4. a clean 1 px dark outline round the figure
#   5. lone stray pixels removed (majority of the neighbours)
#
#   python3 tools/art/token_convert.py      -> previews/tow-token-ideas.png (+ tools/art/token-ideas/*.png)
import glob
import os
from collections import Counter, deque
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
IDEAS = os.path.join(ROOT, 'learning', 'ideas')
OUT_DIR = os.path.join(HERE, 'token-ideas')
SHEET = os.path.join(ROOT, 'tools', 'art', 'previews', 'tow-token-ideas.png')
FELT = (0x3b, 0x4a, 0x35)
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
BIG = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20)
COLOURS = 20


def neutral(p, spread=26):
    r, g, b = p[:3]
    return max(r, g, b) - min(r, g, b) <= spread


def lum(p):
    r, g, b = p[:3]
    return (r * 299 + g * 587 + b * 114) // 1000


def cut_out(im):
    """-> (figure RGBA, shadow alpha L). Background = light colourless pixels reachable from the
    border; within it, near-white is empty and mid grey is shadow."""
    w, h = im.size
    px = im.load()
    bg = [[False] * w for _ in range(h)]
    q = deque()
    for x in range(w):
        q.append((x, 0)); q.append((x, h - 1))
    for y in range(h):
        q.append((0, y)); q.append((w - 1, y))
    # light colourless, OR a thin dark grid line (dark grey with light grey on both sides of it)
    def passable(x, y):
        p = px[x, y]
        if neutral(p) and lum(p) > 105:
            return True
        if neutral(p, 18) and lum(p) > 40:
            # a grid line: light neutral pixels 3 px away on both sides along x or along y
            for dx, dy in ((3, 0), (0, 3)):
                a = (x - dx, y - dy); b = (x + dx, y + dy)
                if 0 <= a[0] < w and 0 <= b[0] < w and 0 <= a[1] < h and 0 <= b[1] < h:
                    pa = px[a]; pb = px[b]
                    if neutral(pa) and neutral(pb) and lum(pa) > 105 and lum(pb) > 105:
                        return True
        return False
    while q:
        x, y = q.popleft()
        if bg[y][x] or not passable(x, y):
            continue
        bg[y][x] = True
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not bg[ny][nx]:
                q.append((nx, ny))
    # A highlight inside the figure (an axe blade, an eye) is light and colourless too, and the flood
    # leaks into it through any gap in the ink line. Re-flood through the background shrunk by 2 px,
    # so gaps under ~5 px are closed, then let it grow back 2 px inside the first flood.
    m = Image.new('L', (w, h), 0); mp = m.load()
    for y in range(h):
        for x in range(w):
            if bg[y][x]:
                mp[x, y] = 255
    er = m.filter(ImageFilter.MinFilter(5)).load()
    bg2 = [[False] * w for _ in range(h)]
    q = deque((x, y) for x in range(w) for y in (0, h - 1))
    q.extend((x, y) for y in range(h) for x in (0, w - 1))
    while q:
        x, y = q.popleft()
        if bg2[y][x] or not er[x, y]:
            continue
        bg2[y][x] = True
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not bg2[ny][nx]:
                q.append((nx, ny))
    m2 = Image.new('L', (w, h), 0); m2p = m2.load()
    for y in range(h):
        for x in range(w):
            if bg2[y][x]:
                m2p[x, y] = 255
    grown = m2.filter(ImageFilter.MaxFilter(5)).load()
    bg = [[bg[y][x] and grown[x, y] > 0 for x in range(w)] for y in range(h)]
    fig = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    sh = Image.new('L', (w, h), 0)
    fp = fig.load(); sp = sh.load()
    for y in range(h):
        for x in range(w):
            p = px[x, y]
            # the drop shadow's own fill (#9a9a9a) is shadow even where the figure encloses it — inside a bow
            # string, between chariot traces, inside a catapult frame — which the border flood cannot reach
            # (otherwise they show as grey pockets on the sheets). Nothing else is painted that exact grey.
            pocket = not bg[y][x] and all(abs(c - 154) <= 3 for c in p[:3])
            if not bg[y][x] and not pocket:
                fp[x, y] = p[:3] + (255,)
            elif pocket:
                sp[x, y] = int(min(150, (235 - 154) * 1.6))
            else:
                L = lum(p)
                # mid greys are the drop shadow; white and the grid lines are nothing
                if 110 < L < 225:
                    sp[x, y] = int(min(150, (235 - L) * 1.6))
    return fig, sh


def tokenise(fig, sh, size):
    # the ink lines are ~3 px at 400; shrunk 4-6x they vanish. Thicken them first (a min filter on
    # the colour, kept inside the figure), and lift the colour a little as pixel art palettes are.
    k = 3 if size >= 96 else 5
    a = fig.getchannel('A')
    rgb0 = ImageEnhance.Color(fig.convert('RGB')).enhance(1.2).filter(ImageFilter.MinFilter(k))
    fig = Image.merge('RGBA', (*rgb0.split(), a))
    f = fig.resize((size, size), Image.BOX)
    s = sh.resize((size, size), Image.BOX)
    fp = f.load()
    # hard alpha
    mask = [[fp[x, y][3] >= 110 for x in range(size)] for y in range(size)]
    rgb = Image.new('RGB', (size, size))
    rp = rgb.load()
    for y in range(size):
        for x in range(size):
            if mask[y][x]:
                r, g, b, a = fp[x, y]
                # un-premultiply against the transparent edge
                k = 255 / max(a, 1)
                rp[x, y] = (min(255, int(r * k)) if a < 255 else r, min(255, int(g * k)) if a < 255 else g, min(255, int(b * k)) if a < 255 else b)
    # limited palette from the figure's own pixels
    sample = Image.new('RGB', (sum(sum(r) for r in mask) or 1, 1))
    sp = sample.load(); i = 0
    for y in range(size):
        for x in range(size):
            if mask[y][x]:
                sp[i, 0] = rp[x, y]; i += 1
    pal = sample.quantize(COLOURS, method=Image.Quantize.MEDIANCUT, kmeans=4)
    q = rgb.quantize(palette=pal, dither=Image.Dither.NONE)
    qi = q.load()
    colours = pal.getpalette()[:COLOURS * 3]
    cols = [tuple(colours[i * 3:i * 3 + 3]) for i in range(COLOURS)]
    darkest = min(range(COLOURS), key=lambda i: lum(cols[i]))
    # majority clean-up of lone pixels inside the figure
    idx = [[qi[x, y] if mask[y][x] else None for x in range(size)] for y in range(size)]
    out = [row[:] for row in idx]
    for y in range(1, size - 1):
        for x in range(1, size - 1):
            if idx[y][x] is None:
                continue
            n = [idx[y + dy][x + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1) if (dx or dy) and idx[y + dy][x + dx] is not None]
            c = Counter(n).most_common(1)
            if c and c[0][1] >= 6 and idx[y][x] not in n:
                out[y][x] = c[0][0]
    # 1 px dark outline: figure pixels touching the outside
    for y in range(size):
        for x in range(size):
            if out[y][x] is None:
                continue
            edge = any(not (0 <= x + dx < size and 0 <= y + dy < size) or out[y + dy][x + dx] is None
                       for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if edge:
                out[y][x] = darkest
    tok = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    tp = tok.load(); spx = s.load()
    for y in range(size):
        for x in range(size):
            if out[y][x] is not None:
                tp[x, y] = cols[out[y][x]] + (255,)
            elif spx[x, y] > 12:
                tp[x, y] = (10, 12, 8, min(120, spx[x, y]))
    return tok


def on_felt(im, f):
    big = im.resize((im.width * f, im.height * f), Image.NEAREST)
    bg = Image.new('RGBA', big.size, FELT + (255,))
    bg.alpha_composite(big)
    return bg


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    files = sorted(glob.glob(os.path.join(IDEAS, '*')))
    rows = []
    for path in files:
        name = os.path.splitext(os.path.basename(path))[0]
        im = Image.open(path).convert('RGB')
        if im.width != 400:
            im = im.resize((400, 400), Image.LANCZOS)
        fig, sh = cut_out(im)
        t96 = tokenise(fig, sh, 96)
        t64 = tokenise(fig, sh, 64)
        t96.save(os.path.join(OUT_DIR, f'{name}-96.png'))
        t64.save(os.path.join(OUT_DIR, f'{name}-64.png'))
        # whole-table view: a base is ~13 px, the token ~1.6 bases -> ~21 px, blended as the board does
        table = t64.resize((21, 21), Image.BOX)
        rows.append((name, im.resize((288, 288), Image.LANCZOS), on_felt(t96, 3), on_felt(t64, 4), on_felt(table, 1), on_felt(table, 6)))
    pad = 16
    widths = [288, 288, 256, 21, 126]
    W = pad + sum(widths) + pad * len(widths) + pad
    H = 70 + len(rows) * (288 + 40) + pad
    sheet = Image.new('RGB', (W, H), (0x22, 0x22, 0x26))
    d = ImageDraw.Draw(sheet)
    d.text((pad, 14), 'Your ideas pictures as pixel tokens: original | 96 px at 3x | 64 px at 4x | whole-table size (21 px) | that, 6x',
           font=BIG, fill=(0xf2, 0xe6, 0xc8))
    y = 70
    for name, orig, a, b, c, c6 in rows:
        d.text((pad, y - 22), name, font=FONT, fill=(0xf6, 0xd2, 0x5a))
        x = pad
        for im in (orig, a, b, c, c6):
            sheet.paste(im.convert('RGB'), (x, y))
            x += im.width + pad
        y += 288 + 40
    sheet.save(SHEET)
    print('sheet', os.path.relpath(SHEET, ROOT), sheet.size, '| tokens in', os.path.relpath(OUT_DIR, ROOT))


if __name__ == '__main__':
    main()
