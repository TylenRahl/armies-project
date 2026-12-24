# One review sheet per WAP army (army-pictures/<army>.png): every unit's picture and every character on each mount,
# labelled; pictures from the 2026-11 redraw rounds framed gold and marked NEW. Input: the JSON from tools/army-sheets.mjs.
import json, os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
data = json.load(open(sys.argv[1]))
IMG = os.path.join(ROOT, 'public/images/')
OUT = os.path.join(ROOT, 'army-pictures/'); os.makedirs(OUT, exist_ok=True)
NEW = tuple(f'tow-{p}-' for p in 'dae skv imp grn hel drk chd bst ogr wel bre dwf tmb liz mnt rda rdb'.split())
f = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', s)
fb = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', s)
CW, CH, PIC, COLS = 230, 290, 200, 8
BG, CARD, GOLD, TXT, DIM = (20, 18, 15), (42, 38, 32), (216, 184, 106), (236, 226, 200), (150, 140, 120)
for army, v in data.items():
    rows = v['rows']; n = len(rows); r = (n + COLS - 1) // COLS
    im = Image.new('RGB', (COLS * CW + 20, 90 + r * CH + 20), BG); d = ImageDraw.Draw(im)
    nnew = sum(1 for x in rows if (x['key'] or '').startswith(NEW))
    d.text((20, 18), v['name'], font=fb(34), fill=GOLD)
    d.text((20, 60), f'{n} pictures: every unit, and every character on each mount it can buy.  Gold frame + NEW = drawn in the latest rounds ({nnew}).', font=f(17), fill=DIM)
    for i, x in enumerate(rows):
        cx = 10 + (i % COLS) * CW; cy = 90 + (i // COLS) * CH
        new = (x['key'] or '').startswith(NEW)
        d.rounded_rectangle([cx + 5, cy + 5, cx + CW - 5, cy + CH - 5], 8, fill=CARD, outline=GOLD if new else (70, 64, 54), width=4 if new else 1)
        if x.get('file'):
            try:
                p = Image.open(IMG + x['file']).convert('RGBA')
                p = p.crop(p.getbbox() or (0, 0, p.width, p.height))
                k = min(PIC / p.width, PIC / p.height)
                p = p.resize((max(1, round(p.width * k)), max(1, round(p.height * k))), Image.NEAREST if k > 1 else Image.LANCZOS)
                im.paste(p, (cx + (CW - p.width) // 2, cy + 12 + (PIC - p.height) // 2), p)
            except Exception:
                d.text((cx + 20, cy + 90), '(missing file)', font=f(14), fill=(220, 90, 80))
        else:
            d.text((cx + 20, cy + 90), '(no picture)', font=f(14), fill=(220, 90, 80))
        for j, l in enumerate(textwrap.wrap(x['label'], 26)[:3]):
            d.text((cx + 12, cy + PIC + 20 + j * 18), l, font=f(14), fill=TXT)
        if new:
            d.text((cx + CW - 52, cy + 10), 'NEW', font=fb(14), fill=GOLD)
    im.save(OUT + army + '.png', optimize=True)
print('sheets written to', OUT)
