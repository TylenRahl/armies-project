# THE OLD WORLD SPRITES, REDRAWN ARMY BY ARMY, each army previewed on a sheet and approved before
# its new pictures are written. KEPT AS THEY ARE: the Empire, Bretonnia, the Renegade Crowns and the
# Daemons of Chaos. Fourteen armies are redrawn.
#
# Each army's drawings live in tow_redraw_<prefix>.py, which defines
#     SPRITES = { 'tow-<prefix>-<name>': function returning a PIL RGBA image, ... }
# and optionally
#     VARIANTS = { 'tow-<prefix>-<name>': [fn, fn, ...] }
# extra looks for a rank-and-file picture (e.g. the dwarfs' six helmets, mixed
# together): the table mixes them through a unit, model by model. They are written as
# <file>-v1.png, -v2.png ... with manifest keys '<key>-v1', '<key>-v2' ... beside the main picture,
# which stays the first look.
# and optionally
#     EXTRA = { 'tow-<prefix>-<name>-<kit>': ('tow-<prefix>-<name>', fn) }
# ('-savage': an Orc Mob with Warpaint, the Savage Orcs; its kits go after it, '-savage-shield'.)
# NEW pictures for a unit's kit (single-handed, single-handed with shield,
# great weapon): kit is hand / shield / great / paired; the board picks the one matching the unit's
# equipment and options (src/view/spriteMap.js kitOf). Same size, base and kind as the
# picture named beside it; written as new files with new manifest keys. VARIANTS may name them too.
# and optionally
#     BASES = { 'tow-<prefix>-<name>': (w_mm, h_mm) }
# a picture whose base in the manifest is wrong (the Skaven weapon team was 40x20; the army list says
# 25x50): it is drawn at the right size and the manifest's baseMm corrected when written.
# EXTRA keys may also be named after the unit's own WEAPON ('tow-sk-team-ratling-gun'): the board
# uses '<key>-<weapon slug>' when the unit's equipment names that weapon (spriteMap.js mixed()).
# and optionally (the TOKEN style from tow_token_svg4.py):
#     OVERHANG = 1.6   the pictures are tokens bigger than their base, drawn round(base px * OVERHANG)
#                      square and centred on it; written with manifest 'overhang' so the board draws
#                      them that much bigger (src/view/board.js modelSprite)
#     OVERHANG_FOR = {key: 1.3}  a different overhang for one picture (the big monsters and machines)
#     PARTIAL = True   an army redrawn in rounds: pictures without a drawing yet keep their old one
# One SPRITES entry for every picture that army has in public/tow/images/manifest.json, each EXACTLY the
# size of the picture it replaces (the board stretches a picture over its model's base, so the shape
# must stay the base's shape). The house style is tow_sprites.py's — the one used on the
# humans — and its kit (draw, on_base, the palette, the shared helpers) is imported from there.
#
#   python3 tools/art/tow_redraw.py sheet <prefix>   the preview: public/tow-redraw-<prefix>.png
#                                                (old | new at 4x for every picture, then a regiment
#                                                block of the new ones at table size). Writes NOTHING
#                                                the game reads.
#   python3 tools/art/tow_redraw.py write <prefix>   ONLY once that army's sheet is approved: the
#                                                old pictures are moved to public/tow/images/
#                                                superseded-<prefix>/ and the new ones written in
#                                                their place, same file names, manifest unchanged.
import importlib
import json
import os
import re
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(HERE, '..', '..')
IMAGES = os.path.join(ROOT, 'public', 'images')
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
BIG = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20)
FELT = (0x3b, 0x4a, 0x35)
ARMIES = {'og': 'Orc & Goblin Tribes', 'dw': 'Dwarfen Mountain Holds', 'woc': 'Warriors of Chaos',
          'bm': 'Beastmen Brayherds', 'ok': 'Ogre Kingdoms', 'he': 'High Elf Realms', 'we': 'Wood Elf Realms',
          'de': 'Dark Elves', 'vc': 'Vampire Counts', 'tk': 'Tomb Kings of Khemri', 'sk': 'Skaven',
          'lz': 'Lizardmen', 'cd': 'Chaos Dwarfs', 'gc': 'Grand Cathay'}
ARMIES.update({'emp': 'Empire of Man', 'brt': 'Kingdom of Bretonnia', 'ren': 'Renegade Crowns', 'dc': 'Daemons of Chaos', 'hal': 'Halflings', 'nip': 'Nippon', 'ind': 'Kingdoms of Ind', 'ara': 'Araby', 'alb': 'Albion', 'ama': 'Amazons', 'ksl': 'Kislev', 'est': 'Estalia', 'dow': 'Dogs of War', 'nor': 'Norsca', 'hob': 'Hobgoblins', 'cat': 'Grand Cathay (new)'})
ARMIES['dae'] = 'Daemons of Chaos (new)'   # the dc gaps: tow_redraw_dae.py
ARMIES['skv'] = 'Skaven (new)'   # the sk gaps: tow_redraw_skv.py
ARMIES['imp'] = 'The Empire (new)'   # the emp gaps: tow_redraw_imp.py
ARMIES['grn'] = 'Orc & Goblin Tribes (new)'   # the og gaps: tow_redraw_grn.py
ARMIES['hel'] = 'High Elf Realms (new)'   # the he gaps: tow_redraw_hel.py
ARMIES['drk'] = 'Dark Elves (new)'   # the de gaps: tow_redraw_drk.py
ARMIES['chd'] = 'Chaos Dwarfs (new)'   # the cd gaps: tow_redraw_chd.py
ARMIES['bst'] = 'Beastmen (new)'   # the bm gaps: tow_redraw_bst.py
ARMIES['ogr'] = 'Ogre Kingdoms (new)'   # the ok gaps: tow_redraw_ogr.py
ARMIES['wel'] = 'Wood Elf Realms (new)'   # the we gaps: tow_redraw_wel.py
ARMIES['bre'] = 'Kingdom of Bretonnia (new)'   # the brt gaps: tow_redraw_bre.py
ARMIES['dwf'] = 'Dwarfen Mountain Holds (new)'   # the dw gaps: tow_redraw_dwf.py
ARMIES['tmb'] = 'Tomb Kings of Khemri (new)'   # the tk gaps: tow_redraw_tmb.py
ARMIES['liz'] = 'Lizardmen (new)'   # the lz gaps: tow_redraw_liz.py
ARMIES['mnt'] = 'Characters on their mounts (several armies)'   # the last mounts run: tow_redraw_mnt.py
ARMIES['rda'] = 'Pictures redrawn on their fielded base (Albion to Estalia)'   # tow_redraw_rda.py
ARMIES['rdb'] = 'Pictures redrawn on their fielded base (Grand Cathay to Wood Elves, and the milder ones)'   # tow_redraw_rdb.py
ARMIES['dwx'] = 'Pictures for the public copy of the game, on the bases it fields them on'   # tow_redraw_dwx.py
KEPT = set()   # every army gets the new sprites, the four formerly kept armies too
# the token-style modules of armies whose older pixel module keeps the plain name
MODULE = {'dw': 'tow_redraw_dw_token', 'lz': 'tow_redraw_lz_token', 'sk': 'tow_redraw_sk_token'}


def manifest():
    with open(os.path.join(IMAGES, 'manifest.json')) as f:
        return json.load(f)


def keys_of(prefix, m):
    # (not the mix variants '<key>-vN' a write added: they belong to their main picture)
    # (nor the kit pictures '<key>-hand|shield|great|paired' a write added: the module's EXTRA makes them)
    # (and the weapon kits '<key>-<weapon>[-shield]' and a unit's own weapon '<key>-shortbows', 2026-10-14)
    kit = lambda k: (lambda x: x and x.group(1) in m)(re.match(r'(.+?)-(?:savage|hand|shield|great|paired|halberd|spear|flail|ranged|shortbows)(?:-shield)?$', k))
    return [k for k in m if k.startswith(f'tow-{prefix}-') and not re.search(r'-v\d+$', k) and not kit(k)]


def load(prefix):
    if prefix in KEPT:
        sys.exit(f'{prefix}: these pictures are final and are not redrawn.')
    if prefix not in ARMIES:
        sys.exit(f'unknown army {prefix}; one of {", ".join(ARMIES)}')
    mod = importlib.import_module(MODULE.get(prefix, f'tow_redraw_{prefix}'))
    m = manifest()
    # (the module's own EXTRA pictures, once written, are in the manifest too: they are its, not the army's)
    keys = [k for k in keys_of(prefix, m) if k not in getattr(mod, 'EXTRA', {}) and k not in getattr(mod, 'NEW', {})]
    out = {}
    problems = []
    for k in keys:
        old = Image.open(os.path.join(IMAGES, m[k]['file'])).convert('RGBA')
        fn = mod.SPRITES.get(k)
        if fn is None:
            if not getattr(mod, 'PARTIAL', False):
                problems.append(f'no drawing for {k}')
            continue
        new = fn().convert('RGBA')
        want = getattr(mod, 'BASES', {}).get(k)
        ov = getattr(mod, 'OVERHANG_FOR', {}).get(k, getattr(mod, 'OVERHANG', None))
        if ov:
            # from the BASE (the manifest), not the old picture: once written, the old picture is itself a token
            bm = getattr(mod, 'BASES', {}).get(k) or m[k]['baseMm']
            exp = (round(bm[0] * 2 * ov), round(bm[1] * 2 * ov))
            if new.size != exp:
                problems.append(f'{k}: drawn {new.size}, a token over its {old.size} base wants {exp}')
        elif want:
            if new.size != (want[0] * 2, want[1] * 2):
                problems.append(f'{k}: drawn {new.size}, its corrected base {want} mm wants {(want[0] * 2, want[1] * 2)}')
        elif new.size != old.size:
            problems.append(f'{k}: drawn {new.size}, the picture it replaces is {old.size}')
        out[k] = (old, new)
    # NEW = {key: (fn, base_mm, kind)}: a picture the army never had, with its own base (the Arachnarok, a
    # Doom Diver...): written with a new manifest entry (2026-10-14)
    for k, (fn, base, kind) in getattr(mod, 'NEW', {}).items():
        im = fn().convert('RGBA')
        ov = getattr(mod, 'OVERHANG_FOR', {}).get(k, getattr(mod, 'OVERHANG', 1))
        exp = (round(base[0] * 2 * ov), round(base[1] * 2 * ov))
        if im.size != exp:
            problems.append(f'new {k}: drawn {im.size}, its {base} mm base wants {exp}')
        out[k] = (None, im)
        keys.append(k)
    for k, (parent, fn) in getattr(mod, 'EXTRA', {}).items():
        if parent not in out:
            problems.append(f'extra {k}: its picture {parent} is not drawn')
            continue
        im = fn().convert('RGBA')
        if im.size != out[parent][1].size:
            problems.append(f'{k}: drawn {im.size}, {parent} is {out[parent][1].size}')
        out[k] = (None, im)
        keys.insert(keys.index(parent) + 1 + sum(1 for x in keys if x.startswith(parent + '-') and x in out and out[x][0] is None and x != k), k)
    variants = {}
    for k, fns in getattr(mod, 'VARIANTS', {}).items():
        if k not in out:
            problems.append(f'variants for {k}, which has no main picture')
            continue
        variants[k] = [fn().convert('RGBA') for fn in fns]
        for i, v in enumerate(variants[k]):
            if v.size != out[k][1].size:
                problems.append(f'{k} variant {i + 1}: drawn {v.size}, the picture is {out[k][1].size}')
    mod._variants = variants
    extra = [k for k in mod.SPRITES if k not in keys and k not in getattr(mod, 'EXTRA', {})]
    if extra:
        problems.append('drawings for pictures the army does not have: ' + ', '.join(extra))
    return keys, out, problems, mod


def big(im, f):
    return im.resize((im.width * f, im.height * f), Image.NEAREST)


def sheet(prefix):
    keys, pics, problems, mod = load(prefix)
    for p in problems:
        print('PROBLEM:', p)
    F = 4
    pad = 14
    label_w = 300
    rows = []
    for k in keys:
        if k not in pics:
            continue
        old, new = pics[k]
        rows.append((k, big(old, F) if old is not None else Image.new('RGBA', (8, 8), (0, 0, 0, 0)), big(new, F)))
    col = max(max(max(o.width, n.width) for _, o, n in rows), 200)
    width = label_w + col * 2 + pad * 4
    blocks = getattr(mod, 'REGIMENTS', [])
    reg_imgs = [regiment({k: n for k, (o, n) in pics.items()}, *b, variants=mod._variants, overhang=getattr(mod, 'OVERHANG', 1)) for b in blocks]
    height = 70 + sum(max(o.height, n.height) + pad + ((big(mod._variants[k][0], 2).height + pad) if mod._variants.get(k) else 0) for k, o, n in rows) + 40 + sum(r.height + 40 for r in reg_imgs) + pad
    out = Image.new('RGB', (max(width, max([r.width + 2 * pad for r in reg_imgs], default=0)), height), FELT)
    d = ImageDraw.Draw(out)
    d.text((pad, 14), f'{ARMIES[prefix]} — redrawn. Left: now in the game. Right: the new picture. Shown 4x.', font=BIG, fill=(0xf2, 0xe6, 0xc8))
    d.text((label_w + pad, 46), 'NOW', font=FONT, fill=(0xc8, 0xb8, 0x98))
    d.text((label_w + col + pad * 2, 46), 'NEW', font=FONT, fill=(0xf6, 0xd2, 0x5a))
    y = 70
    for k, o, n in rows:
        d.text((pad, y + 4), k.replace(f'tow-{prefix}-', '') + ('  (NEW kit picture)' if pics[k][0] is None else ''), font=FONT, fill=(0xf2, 0xe6, 0xc8))
        out.paste(o, (label_w + pad, y), o)
        out.paste(n, (label_w + col + pad * 2, y), n)
        y += max(o.height, n.height) + pad
        vs = mod._variants.get(k, [])
        if vs:
            d.text((pad, y + 4), '  the mix (one per model)', font=FONT, fill=(0xf6, 0xd2, 0x5a))
            x = label_w + pad
            for v in vs:
                v2 = big(v, 2)
                out.paste(v2, (x, y), v2)
                x += v2.width + 8
            y += big(vs[0], 2).height + pad
    if reg_imgs:
        d.text((pad, y + 6), 'On the table at game size (2x), the new pictures:', font=BIG, fill=(0xf2, 0xe6, 0xc8))
        y += 40
        for r in reg_imgs:
            out.paste(r, (pad, y), r)
            y += r.height + 40
    path = os.path.join(ROOT, 'tools', 'art', 'previews', f'tow-redraw-{prefix}.png')
    out.save(path)
    print(f'{len(rows)} of {len(keys)} pictures drawn; sheet {os.path.relpath(path, ROOT)} {out.size}')
    return problems


def regiment(images, front, rank, wide=5, deep=3, variants=None, overhang=1):
    """A unit as it stands on the table: the command in the middle of the front rank, ranks behind, at 2x.
    A rank picture with VARIANTS is mixed model by model, as the board does (model i takes look i mod n)."""
    looks = [images[rank]] + list((variants or {}).get(rank, []))
    tile = images[rank]
    w, h = tile.size
    # tokens overhang their base: models stand a BASE apart, the picture spills onto the neighbours
    pw, ph = round(w / overhang), round(h / overhang)
    ox, oy = (w - pw) // 2, (h - ph) // 2
    im = Image.new('RGBA', (pw * wide + 2 * ox, ph * deep + 2 * oy), (0, 0, 0, 0))
    row0 = [rank] * wide
    mid = wide // 2 - len(front) // 2
    for i, k in enumerate(front):
        if k in images:
            row0[mid + i] = k
    for r in range(deep):
        for c in range(wide):
            k = row0[c] if r == 0 else rank
            pic = looks[(r * wide + c) % len(looks)] if k == rank else images[k]
            im.alpha_composite(pic, (c * pw, r * ph))
    return big(im, 2)


def pics_parent(mod, k):
    return getattr(mod, 'EXTRA', {}).get(k, (None,))[0]


def write(prefix):
    keys, pics, problems, _ = load(prefix)
    if problems:
        sys.exit('not written — fix first:\n  ' + '\n  '.join(problems))
    m = manifest()
    kept = os.path.join(IMAGES, f'superseded-{prefix}')
    os.makedirs(kept, exist_ok=True)
    extras = getattr(_, 'EXTRA', {})
    for k, mm in getattr(_, 'BASES', {}).items():
        m[k] = {**m[k], 'baseMm': list(mm)}
    for k, (fn, base, kind) in getattr(_, 'NEW', {}).items():
        m[k] = {'file': k + '.png', 'baseMm': list(base), 'kind': kind}
    for k, (parent, fn) in extras.items():
        stem, ext = os.path.splitext(m[parent]['file'])
        m[k] = {**m[parent], 'file': k + ext}
    ov = getattr(_, 'OVERHANG', None)
    if ov:
        for k in pics:
            # (an EXTRA kit takes its parent picture's overhang)
            m[k] = {**m[k], 'overhang': getattr(_, 'OVERHANG_FOR', {}).get(k, getattr(_, 'OVERHANG_FOR', {}).get(pics_parent(_, k), ov))}
    for k, (old, new) in pics.items():
        f = m[k]['file']
        if old is None:
            new.save(os.path.join(IMAGES, f))
            continue
        src = os.path.join(IMAGES, f)
        if not os.path.exists(os.path.join(kept, f)):
            shutil.copy2(src, os.path.join(kept, f))
        new.save(src)
    # the mix: <file>-vN.png and manifest '<key>-vN', the main picture's base and kind
    added = 0
    # a picture written now drops the mix looks an earlier write gave it (an old -v3 would put the old style
    # back into the unit); its new looks, if any, are written below
    for k in pics:
        for vk in [x for x in m if re.fullmatch(re.escape(k) + r'-v\d+', x)]:
            del m[vk]
            added += 0
    for k, vs in getattr(_, '_variants', {}).items():
        stem, ext = os.path.splitext(m[k]['file'])
        for i, v in enumerate(vs, 1):
            f = f'{stem}-v{i}{ext}'
            v.save(os.path.join(IMAGES, f))
            m[f'{k}-v{i}'] = {**m[k], 'file': f}
            added += 1
    if True:
        with open(os.path.join(IMAGES, 'manifest.json'), 'w') as fh:
            json.dump(m, fh, indent=1)
    print(f'{len(pics)} pictures written, {added} mix variants; the old ones are in {os.path.relpath(kept, ROOT)}')


if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[1] not in ('sheet', 'write'):
        sys.exit(__doc__ or 'usage: tow_redraw.py sheet|write <prefix>')
    (sheet if sys.argv[1] == 'sheet' else write)(sys.argv[2])
