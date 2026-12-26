# Which weapons and shields each earlier-edition unit can field, from the army data, so every faction's list can be
# checked for a hand weapon, spear, halberd, two-handed weapon and ranged weapon, each with and without a shield
# (a two-handed weapon carries its shield on the back). Writes a Markdown survey, tow-kit-survey.md.
import json, os, re, glob
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
CATS = [('paired', r'additional hand weapon|paired'), ('halberd', r'halberd'), ('spear', r'spear|lance'),
        ('great', r'great weapon|great axe|two-handed|flail|great hammer|zweih|glaive|morning star'),
        ('ranged', r'bow|crossbow|handgun|pistol|javelin|throwing|sling|blunderbuss|repeater|gun\b|rifle|musket|darts|blowpipe|axes? of'),
        ('hand', r'hand weapon')]
def cat(n):
    n = n.lower()
    for c, rx in CATS:
        if re.search(rx, n):
            return c
    return None
def walk(items):
    for it in items or []:
        yield it
        yield from walk(it.get('options'))
out = ['# Weapon kits per unit (from army-data/*.json)', '',
       'Kit names: hand, paired, spear, halberd, great, ranged; +S = can take a shield (held with hand/spear, on the back otherwise).', '']
for f in sorted(glob.glob(os.path.join(ROOT, 'earlier-edition/army-data/*.json'))):
    name = os.path.basename(f)[:-5]
    if name in ('magic-items',):
        continue
    d = json.load(open(f))
    if not isinstance(d, dict):
        continue
    out.append(f'## {name}')
    for sec in ('characters', 'core', 'special', 'rare'):
        for u in d.get(sec, []):
            kits, ranged, shield = set(), set(), False
            for grp in ('equipment', 'armor', 'options'):
                for it in walk(u.get(grp)):
                    n = it.get('name_en', '')
                    if re.search(r'shield', n, re.I):
                        shield = True
                    c = cat(n)
                    if c and grp != 'armor':
                        kits.add(c)
                        if c == 'ranged':
                            ranged.add(n)
            if not kits and not shield:
                continue
            mounted = bool(u.get('mounts')) or re.search(r'knight|rider|horsem|cavalry|chariot', u.get('name_en', ''), re.I)
            out.append(f"- {u['name_en']} ({u['id']}, {sec}{', mounted' if mounted else ''}): {', '.join(sorted(kits)) or '-'}"
                       f"{' +S' if shield else ''}{'  [ranged: ' + '; '.join(sorted(ranged)) + ']' if ranged else ''}")
    out.append('')
open(os.path.join(ROOT, '.work/tow-kit-survey.md'), 'w').write('\n'.join(out))
print(len(out), 'lines')
