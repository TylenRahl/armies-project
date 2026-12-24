# THE TOKEN PIPELINE, shared by every army redrawn in the token style (2026-10-14, after the Warriors of
# Chaos: tow_redraw_woc.py + tow_woc_big.py hold the first copy of this, left as they are).
#
#   a design  = a function returning a tow_token_svg.Art (or a Big) drawn FACING DOWN
#   Sheet.add(key, fn, base_mm, overhang)   ('<key>#vN' = the Nth mix look of <key>)
#   Sheet.write_svg()  -> <out>/all.html + pos.json (every picture at its own size, absolutely placed)
#   tools/art/token-svg/shot.sh <out> <height>  -> <out>/all.png (one headless chromium)
#   Sheet.token(key)   -> the pixel token (token_convert.py), turned to face UP, on the house base square
#   Sheet.wire(mains, beside) -> SPRITES, EXTRA, VARIANTS, OVERHANG_FOR for tow_redraw.py
# Infantry draw on a 400 x 400 canvas whatever the base (the figure scales with its base); anything bigger
# uses canvas = base mm x overhang x 400/48 so one canvas pixel is the same size (tow_woc_big.canvas).
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from PIL import Image


KIT = re.compile(r'^(savage(-|$))?((hand|shield|great|paired|halberd|spear|flail|ranged|shortbows)(-shield)?)?$')


class Sheet:
    def __init__(self, out):
        self.out = out
        self.items = []          # (key, fn, base_mm, overhang, (w, h))
        self._img = None
        self._pos = None
        self._tok = {}

    def add(self, key, fn, base_mm, ov=1.6, size=(400, 400)):
        self.items.append((key, fn, tuple(base_mm), ov, size))

    def layout(self):
        pos, x, y, rowh = {}, 0, 0, 0
        for k, fn, b, ov, (w, h) in self.items:
            if x + w > 5200:
                x, y, rowh = 0, y + rowh, 0
            pos[k] = (x, y, w, h)
            x += w; rowh = max(rowh, h)
        return pos, y + rowh

    def write_svg(self):
        os.makedirs(self.out, exist_ok=True)
        pos, H = self.layout()
        cells = ''.join(f'<div style="position:absolute;left:{pos[k][0]}px;top:{pos[k][1]}px">{fn().svg()}</div>' for k, fn, *_ in self.items)
        open(os.path.join(self.out, 'all.html'), 'w').write(
            '<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#fff}</style></head>'
            f'<body><div style="position:relative;width:5200px;height:{H}px">{cells}</div></body></html>')
        json.dump(pos, open(os.path.join(self.out, 'pos.json'), 'w'))
        print(len(self.items), 'drawings; page height', H)

    def token(self, key):
        if key in self._tok:
            return self._tok[key]
        from token_convert import cut_out, tokenise
        from tow_sprites import base_image, PX_PER_MM
        if self._img is None:
            self._img = Image.open(os.path.join(self.out, 'all.png')).convert('RGB')
            self._pos = json.load(open(os.path.join(self.out, 'pos.json')))
        x, y, w, h = self._pos[key]
        art = self._img.crop((x, y, x + w, y + h))
        side = max(w, h)
        sq = Image.new('RGB', (side, side), (255, 255, 255))
        sq.paste(art, ((side - w) // 2, (side - h) // 2))
        _, _, b, ov, _ = next(i for i in self.items if i[0] == key)
        bw, bh = b[0] * PX_PER_MM, b[1] * PX_PER_MM
        tw, th = round(bw * ov), round(bh * ov)
        fig, sh = cut_out(sq)
        t = tokenise(fig, sh, max(tw, th)).rotate(180)   # the figure faces UP, the unit's front
        t = t.crop(((t.width - tw) // 2, (t.height - th) // 2, (t.width - tw) // 2 + tw, (t.height - th) // 2 + th))
        out = Image.new('RGBA', (tw, th), (0, 0, 0, 0))
        out.alpha_composite(base_image(bw, bh, sum(map(ord, key))), ((tw - bw) // 2, (th - bh) // 2))
        out.alpha_composite(t)
        self._tok[key] = out
        return out

    def wire(self, mains=(), beside=None, new=None):
        """-> SPRITES (pictures the army already has), EXTRA (kit pictures beside a main one, and NEW pictures
        beside one of the same base), VARIANTS (the mix), OVERHANG_FOR."""
        beside, new = beside or {}, new or {}
        S, E, V, O = {}, {}, {}, {}
        self.NEW = {}
        fn = lambda k: (lambda: self.token(k))
        for k, _, b, ov, _ in self.items:
            base = k.split('#')[0]
            O[base] = ov
            if '#v' in k:
                V.setdefault(base, []).append(fn(k))
                continue
            if k in new:   # a brand-new picture with its own base: tow_redraw.py NEW
                self.NEW[k] = (fn(k), b, new[k])
                continue
            # a KIT picture: '<main>-<kit>' where the rest names a weapon kit (not 'tow-og-goblin-crew' after 'tow-og-goblin')
            parent = beside.get(k) or next((p for p in sorted(mains, key=len, reverse=True)
                                            if k.startswith(p + '-') and KIT.match(k[len(p) + 1:])), None)
            if parent:
                E[k] = (parent, fn(k))
            else:
                S[k] = fn(k)
        return S, E, V, O


def grow(a, k, cx, cy):
    """Scale everything drawn so far about (cx, cy) (a goblin drawn on the orc's frame, made small)."""
    a.el = [f'<g transform="translate({cx},{cy}) scale({k}) translate({-cx},{-cy})">' + ''.join(a.el) + '</g>']


def main(sheet, argv):
    """python3 tools/art/tow_redraw_<army>.py svg  -> the render page; then shot.sh; the rest is tow_redraw.py."""
    if len(argv) > 1 and argv[1] == 'svg':
        sheet.write_svg()


# ---------------------------------------------------------------- write ALL the preview armies into
# the game. One generic wiring for a module with one or more Sheets.
MACHINE = re.compile(r'cannon|mortar|thrower|organ-gun|helblaster|battery|catapult|bombard|hewer|lobber|deathshrieker|plagueclaw|fire-rain|crane-gun|ironblaster|scraplauncher|reaper|lightning')
ROLES = ('-champion', '-standard', '-musician')


def wire_army(prefix, sheets, alias=None, role_fallback=True):
    """-> dict of SPRITES, EXTRA, VARIANTS, OVERHANG_FOR, NEW, BASES, PARTIAL for tow_redraw.py write.
    A drawn key replaces the manifest picture of the same name (or of the same name without hyphens:
    'black-knight' is the old 'blackknight'; or alias[drawn] = manifest key). A drawn '<main>-<kit>' whose main
    is in the manifest goes beside it (EXTRA). Anything else is a NEW picture. A manifest command picture
    with no drawing ('-champion' of a unit drawn without its command) wears the unit's new rank picture."""
    import json as _j
    m = _j.load(open(os.path.join(HERE, '..', '..', 'public', 'images', 'manifest.json')))
    from tow_redraw import keys_of
    alias = alias or {}
    flat = lambda k: k.replace('-', '')
    mains = set(keys_of(prefix, m))   # the army's own pictures (not kits or mix looks a write added)
    byflat = {}
    for k in sorted(mains, key=len):
        byflat.setdefault(flat(k), k)
    items, var = {}, {}   # drawn base key -> (sheet, base_mm, ov); its mix looks
    for sh in sheets:
        for k, fn, b, ov, size in sh.items:
            base = k.split('#')[0]
            if not base.startswith(f'tow-{prefix}-'):
                continue   # sheet-only extras (the Empire's strip of province colours)
            if '#v' in k:
                var.setdefault(base, []).append((sh, k))
            else:
                items[base] = (sh, b, ov)
    tok = lambda sh, k: (lambda: sh.token(k))
    S, E, V, O, N, B = {}, {}, {}, {}, {}, {}
    # alias[drawn] may name several manifest pictures (a Skink Priest is both 'skinkhero' and 'skinkhero-blowpipe')
    al = {k: ([v] if isinstance(v, str) else list(v)) for k, v in alias.items()}
    target = {k: (al[k][0] if k in al else (k if k in mains else byflat.get(flat(k)))) for k in items}
    for k, (sh, b, ov) in items.items():
        for t in (al.get(k) or [target[k]] if target[k] else []):
            S[t] = tok(sh, k); O[t] = ov
            if list(m[t]['baseMm']) != list(b):
                B[t] = tuple(b)
            if k in var:
                V[t] = [tok(s2, kk) for s2, kk in var[k]]
    for k, (sh, b, ov) in items.items():
        if target[k]:
            continue
        # a kit beside a drawn main picture of the same base: '<main>-<kit>' (the main's manifest name)
        p = next((p for p in sorted(items, key=len, reverse=True) if k.startswith(p + '-') and KIT.match(k[len(p) + 1:])
                  and target.get(p) and items[p][1] == b), None)
        name = (target[p] + k[len(p):]) if p else k
        if p:
            E[name] = (target[p], tok(sh, k)); O[name] = ov
        else:
            N[name] = (tok(sh, k), b, 'machine' if MACHINE.search(k) else 'model'); O[name] = ov
        if k in var:
            V[name] = [tok(s2, kk) for s2, kk in var[k]]
    if role_fallback:
        for t in sorted(mains - set(S)):
            for r in ROLES:
                if t.endswith(r):
                    src = next((k for k, tt in target.items() if tt == t[:-len(r)]), None)
                    if src:
                        S[t] = tok(items[src][0], src); O[t] = items[src][2]
                        if list(m[t]['baseMm']) != list(items[src][1]):
                            B[t] = tuple(items[src][1])
    wire_army.target = target
    return dict(SPRITES=S, EXTRA=E, VARIANTS=V, OVERHANG_FOR=O, NEW=N, BASES=B, PARTIAL=True, OVERHANG=1.6)
