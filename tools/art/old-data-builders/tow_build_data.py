#!/usr/bin/env python3
"""Compile the two playable earlier-edition armies into one JS module the known world game imports:
src/data/armies.js.

Two sources, merged per unit:
  - army-data/<army>.json   from https://earlier-edition-builder.com/ (points, options,
    command, equipment choices, mounts, magic allowances) — the builder's own data.
  - rules-json/unit__<id>.json   from https://tow.whfb.app/ (stat lines, troop type,
    base size, armour value, special rules) — the rules index.
The builder's ids are matched to the rules pages with any -core/-special/-rare/-detachment
suffix taken off; a unit with no rules page is kept, flagged `profile: null`, and the game
will not field it.

    python3 tow_build_data.py
"""
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
OW = os.path.join(HERE, '..', 'earlier-edition')
ARMIES = ['empire-of-man', 'orc-and-goblin-tribes', 'kingdom-of-knightland', 'renegade-crowns', 'dwarfen-mountain-holds', 'warriors-of-chaos', 'beastmen-brayherds', 'ogre-clans', 'high-elf-realms', 'wood-elf-realms', 'dark-elves', 'vampire-counts', 'desert-dead-of-sand-city', 'ratmen', 'lizardmen', 'chaos-dwarfs', 'cathay', 'chaos-daemons']


def en(x):
    n = x.get('name_en') if isinstance(x, dict) else x
    # the builder tags some names with the army they belong to: 'Great Cannon {empire}'
    return re.sub(r'\s*\{[^}]*\}', '', n) if isinstance(n, str) else n


def slim_option(o):
    out = {'name': en(o), 'points': o.get('points', 0)}
    for k in ('perModel', 'active', 'alwaysActive', 'minimum', 'maximum', 'exclusive', 'stackable', 'armyComposition', 'requiredMagicItem'):
        if k in o:
            out[k] = o[k]
    if o.get('magic'):
        out['magic'] = o['magic']
    if o.get('options'):
        out['options'] = [slim_option(x) for x in o['options']]
    return out


def rule_names(doc):
    found = []

    def text(n):
        if n.get('nodeType') == 'text':
            return n.get('value', '')
        return ''.join(text(c) for c in n.get('content', []))

    def walk(n):
        if isinstance(n, dict):
            if n.get('nodeType') == 'entry-hyperlink':
                t = n.get('data', {}).get('target', {}).get('fields', {})
                found.append({'name': text(n).strip(), 'slug': t.get('slug')})
                return
            if n.get('nodeType') == 'text':
                for part in n.get('value', '').split(','):
                    p = part.strip()
                    if p:
                        found.append({'name': p, 'slug': None})
            for c in n.get('content', []):
                walk(c)
    walk(doc)
    return [f for f in found if f['name']]


def plain(doc):
    if not isinstance(doc, dict):
        return ''
    out = []

    def walk(n, depth=0):
        t = n.get('nodeType')
        if t == 'text':
            out.append(n.get('value', ''))
        for c in n.get('content', []):
            walk(c, depth + 1)
        if t in ('paragraph', 'list-item'):
            out.append('\n')
    walk(doc)
    return re.sub(r'\n+', '\n', ''.join(out)).strip()


def mm(s):
    """'30 x 60 mm' -> [30, 60]; '60 x 100 mm (war machine), 25 x 25 mm (crew)' -> machine + crew."""
    pairs = re.findall(r'(\d+)\s*x\s*(\d+)\s*mm(?:\s*\(([^)]*)\))?', s or '')
    if not pairs:
        return None
    res = {}
    for w, d, label in pairs:
        res[label or 'model'] = [int(w), int(d)]
    return res


def tow_unit(uid, army=None):
    base = re.sub(r'-(core|special|rare|detachment|merc|renegade)$', '', re.sub(r'-(core|special|rare)-renegade$', '', uid.rstrip('-'))).replace("'", '')
    # the Knightly Orders' versions of a unit share its rules page (empire-knights-panther -> empire-knights)
    base = re.sub(r'-(panther|white-wolf|blazing-sun|gravefather|fiery-heart)$', '', base)
    base = {'fanatics': 'fanatic', 'orc-boar-chariots': 'orc-boar-chariot', 'war-wagon': 'empire-war-wagon', 'steam-tank': 'empire-steam-tank', 'general-veteran-general': 'general-hans-von-loewenhacke', 'helstrom-rocket-battery': 'storm-rocket-battery', 'badland-ogre-bulls': 'badlands-ogre-bulls', 'sir-wyrm-slayer-knight-the-wyrm-slayer': 'sir-wyrm-slayer-knight', 'lady-élisse-duachaard': 'lady-elisse-duchaard', 'knights-of-the-realm': 'mounted-knights-of-the-realm', 'high-king-ullekson': 'high-king-ulleksson', 'long-beards': 'longbeards', 'scout-rotor-craft': 'scout-rotor-craft', 'rotor-craft': 'rotor-craft', 'beast-herds': 'beast-herd', 'great-beast-herds': 'great-beast-herd', 'minotaur-herds': 'minotaur-herd', 'ruin-prophet': 'ruin-prophet-the-prophet-of-ruin', 'centaur-lord': 'centaur-lord', 'gors': 'beast-herd', 'lesser-beasts': 'lesser-beast-herd', 'warhounds': 'chaos-warhounds', 'great-boar-herds': 'great-boar-herd', 'tusked-chariots': 'tusked-chariot', 'centaur-beast-herds': 'centaur-beast-herd', 'razergor-chariot': 'great-boar-chariot', 'sabre-cat-packs': 'sabre-cat-pack', 'devourers': 'devourer', 'sea-guard-garrison.commander': 'sea-guard-garrison-commander', 'sister-of-evergrove': 'sisters-of-evergrove', 'white-lions': 'white-lions', 'swordmasters': 'sword-masters', 'elven-chariots': 'elven-chariot', 'sky-skiffs': 'sky-skiff', 'sea-wyrms': 'sea-wyrm', 'hunt-king': 'hunt-king-the-king-in-the-woods', 'bold-lord': 'bold-lord-lord-of-oakvale', 'treekin': 'tree-kin', 'giant-eagle': 'great-eagle', 'deepwood-hounds': 'deepwood-hound', 'treeman-ancient': 'treemen-ancient', 'scourgerunner-chariots': 'scourgerunner-chariot', 'cold-one-chariots': 'cold-one-chariot', 'blood-shrines': 'blood-shrine', 'blood-medusas': 'blood-medusa', 'reaper-bolt-throwers': 'reaper-bolt-thrower', 'bat-swarm': 'bat-swarms', 'imperishable-king-the-great-king-of-old-desert': 'imperishable-king', 'scarab-prince-the-cursed-scarab-lord': 'scarab-prince', 'royal-herald-emissary-of-imperishable-king': 'royal-herald', 'skeleton-infantry-cohorts': 'skeleton-infantry-cohort', 'lizard-warrior': 'lizard-warriors', 'crocodilians': 'crocodilian', 'salamander-packs': 'salamander-pack', 'spineback-packs': 'spineback-pack', 'shugengan': 'shugengan-general', 'crane-gunner-team': 'crane-gunner-teams'}.get(base, base)
    p = os.path.join(OW, 'rules-json', f'unit__{base}.json')
    # (a name several armies share has the army in its page name: unit__daemon-prince-warriors-of-chaos)
    if army and os.path.exists(os.path.join(OW, 'rules-json', f'unit__{base}-{army}.json')):
        base = f'{base}-{army}'
        p = os.path.join(OW, 'rules-json', f'unit__{base}.json')
    # (or a shorter name for it: unit__skeleton-warriors-desert-dead)
    elif army == 'desert-dead-of-sand-city' and os.path.exists(os.path.join(OW, 'rules-json', f'unit__{base}-desert-dead.json')):
        base = f'{base}-desert-dead'
        p = os.path.join(OW, 'rules-json', f'unit__{base}.json')
    if not os.path.exists(p):
        return None, base
    f = json.load(open(p))['pageProps']['entry']['fields']
    return f, base


# tow: special-rules__the-origins-of-the-infamous.md — a Renegade Crowns character may buy one Infamous Origin. The
# builder files them as command choices with their rules (alwaysActive) and further choices (a Noble Outlaw's
# missile weapon, Ambushers or Scouts; a Diestro's additional hand weapon) nested inside. Here each Origin is an
# option of the 'origin' group (one of them), carrying `grants` (its rules), and its further choices are options
# that `needs` it, in groups of their own ("May take one of the following").
# tow: armies__renegade-crowns.md — Mercenaries: any Dogs of War unit (the builder leaves the section
# empty; the units are copied from the armies that already list them).
DOGS_OF_WAR = {'orc-and-goblin-tribes': ['badland-ogre-bulls', 'bonegrinder-giant'], 'empire-of-man': ['imperial-ogres']}


def renegade_fixups(units):
    for e in units:
        if e['category'] != 'characters':
            continue
        keep, seen = [], set()
        for c in e['command']:
            if c['name'] in seen:
                continue  # (the Battle Standard Bearer is listed three times, with notes on the Origins)
            seen.add(c['name'])
            if c.get('options'):
                grants = [r.strip() for o in c['options'] if o.get('alwaysActive') for r in o['name'].split(',')]
                e['options'].append({'name': c['name'], 'points': c['points'], 'exclusive': True, 'group': 'origin', 'grants': grants})
                for o in c['options']:
                    if o.get('alwaysActive'):
                        continue
                    group = 'origin-rule' if o['name'] in ('Ambushers', 'Scouts') else 'origin-weapon' if o.get('exclusive') else None
                    x = {'name': o['name'], 'points': o['points'], 'needs': c['name']}
                    if group:
                        x.update({'exclusive': True, 'group': group})
                    e['options'].append(x)
            else:
                keep.append(c)
        e['command'] = keep


def wood_elf_fixups(units):
    # unit__glade-lord.md, unit__waystalker.md...: "Hand weapon, Wood Elf longbow..." is their equipment; the builder
    # lists the bow as a 0-point option (Glade Lord, Captain) or not at all (Waystalker)
    for e in units:
        if 'wood elf longbow' not in (e.get('equipmentText') or '').lower():
            continue
        if any('wood elf longbow' in q['name'].lower() for q in e['equipment']):
            continue
        e['options'] = [o for o in e['options'] if o['name'].lower() != 'wood elf longbow']
        e['options'].insert(0, {'name': 'Wood Elf longbow', 'points': 0, 'active': True, 'alwaysActive': True})


def desert_dead_fixups(units):
    # unit__skeleton-archers.md: "Hand weapons and warbows" — the builder offers the bows as a choice instead of the hand
    # weapons; both are carried
    for e in units:
        if e['id'] != 'skeleton-archers':
            continue
        e['equipment'] = [q for q in e['equipment'] if q['name'].lower() != 'warbows']
        e['options'].insert(0, {'name': 'Warbows', 'points': 0, 'active': True, 'alwaysActive': True})


def add_dogs_of_war(d):
    for src, ids in DOGS_OF_WAR.items():
        sd = json.load(open(os.path.join(OW, 'army-data', f'{src}.json')))
        d['mercenaries'] += [u for u in sd['mercenaries'] if u['id'] in ids and not any(x['id'] == u['id'] for x in d['mercenaries'])]


armies = {}
for army in ARMIES:
    d = json.load(open(os.path.join(OW, 'army-data', f'{army}.json')))
    units = []
    if army == 'renegade-crowns':
        add_dogs_of_war(d)
    for cat in ('characters', 'core', 'special', 'rare', 'mercenaries'):
        for u in d[cat]:
            f, page = tow_unit(u['id'], army)
            entry = {
                'id': u['id'],
                'name': en(u),
                'category': cat,
                'points': u.get('points', 0),
                'minimum': u.get('minimum', 0),
                'maximum': u.get('maximum', 0),
                'armyComposition': list(u.get('armyComposition', {}).keys()),
                'command': [slim_option(x) for x in u.get('command', [])],
                'equipment': [slim_option(x) for x in u.get('equipment', [])],
                'armor': [slim_option(x) for x in u.get('armor', [])],
                'options': [slim_option(x) for x in u.get('options', [])],
                'mounts': [slim_option(x) for x in u.get('mounts', [])],
                'magic': u.get('magic'),
                'lores': u.get('lores', []),
                'builderSpecialRules': [s.strip() for s in (en(u.get('specialRules')) or '').split(',') if s.strip()] if u.get('specialRules') else [],
                'rulesPage': f'unit__{page}.md' if f else None,
                'profile': None,
            }
            if f:
                entry.update({
                    'profile': [{k: r.get(k) for k in ('Name', 'M', 'WS', 'BS', 'S', 'T', 'W', 'I', 'A', 'Ld')} for r in f.get('unitProfile', [])],
                    'troopType': [t['fields']['name'] for t in f.get('troopType', []) if 'fields' in t],
                    'unitCategory': [t['fields']['name'] for t in f.get('unitCategory', []) if 'fields' in t],
                    'base': mm(f.get('baseSize')),
                    'baseText': f.get('baseSize'),
                    'unitSize': f.get('unitSize'),
                    'armourValue': f.get('armourValue'),
                    'equipmentText': plain(f.get('equipment')),
                    'specialRules': rule_names(f.get('specialRules')) if isinstance(f.get('specialRules'), dict) else [],
                    'pageReference': f.get('pageReference'),
                })
            units.append(entry)
    # (the builder gives a unit offered in two categories one id — Vampire Counts' Vargheists, Special with a Strigoi
    # General and Rare otherwise: the second gets its category on the end, so each can be chosen)
    seen = {}
    for e in units:
        k = e['id']
        if k in seen and seen[k] != e['category']:
            e['id'] = f"{k}-{e['category']}"
        else:
            seen.setdefault(k, e['category'])
    if army == 'renegade-crowns':
        renegade_fixups(units)
    if army == 'wood-elf-realms':
        wood_elf_fixups(units)
    if army == 'desert-dead-of-sand-city':
        desert_dead_fixups(units)
    armies[army] = {'id': army, 'units': units}

# Mounts a character may ride: their own rules pages (unit__<mount>.json), keyed by the builder's
# mount name lower-cased with any {tag} removed.
mounts = {}
for army in ARMIES:
    d = json.load(open(os.path.join(OW, 'army-data', f'{army}.json')))
    for cat in ('characters',):
        for u in d[cat]:
            for m in u.get('mounts', []):
                name = en(m)
                slug = re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')
                p = os.path.join(OW, 'rules-json', f'unit__{slug}.json')
                # (a mount several armies share has the army in its page name: unit__manticore-warriors-of-chaos)
                if os.path.exists(os.path.join(OW, 'rules-json', f'unit__{slug}-{army}.json')):
                    slug = f'{slug}-{army}'
                    p = os.path.join(OW, 'rules-json', f'unit__{slug}.json')
                if name == 'On foot' or name.lower() in mounts or not os.path.exists(p):
                    continue
                f = json.load(open(p))['pageProps']['entry']['fields']
                mounts[name.lower()] = {
                    'name': name,
                    'page': f'unit__{slug}.md',
                    'profile': [{k: r.get(k) for k in ('Name', 'M', 'WS', 'BS', 'S', 'T', 'W', 'I', 'A', 'Ld')} for r in f.get('unitProfile', [])],
                    'troopType': [t['fields']['name'] for t in f.get('troopType', []) if 'fields' in t],
                    'base': mm(f.get('baseSize')),
                    'equipmentText': plain(f.get('equipment')),
                    'specialRules': rule_names(f.get('specialRules')) if isinstance(f.get('specialRules'), dict) else [],
                    'armourValue': f.get('armourValue'),
                }

out = os.path.join(OW, 'src', 'data', 'armies.js')
with open(out, 'w') as fh:
    fh.write('// GENERATED by tow_build_data.py — do not edit by hand.\n')
    fh.write('// Points and options: https://earlier-edition-builder.com/ (army-data/*.json).\n')
    fh.write('// Stat lines, troop types, bases, special rules: https://tow.whfb.app/ (rules-json/unit__*.json).\n')
    fh.write('export const ARMIES = ')
    json.dump(armies, fh, indent=1, ensure_ascii=False)
    fh.write('\n')
    fh.write('// Mounts for characters, from their own rules pages (unit__<mount>.md).\nexport const MOUNTS = ')
    json.dump(mounts, fh, indent=1, ensure_ascii=False)
    fh.write('\n')
print('mounts:', sorted(mounts))
missing = [u['id'] for a in armies.values() for u in a['units'] if not u['profile']]
print(f'wrote {out}; {sum(len(a["units"]) for a in armies.values())} units, {len(missing)} without a rules page: {missing}')
