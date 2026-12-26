#!/usr/bin/env python3
"""Turn the saved rules pages (rules-json/*.json, fetched by tow_rules_fetch.mjs from
https://tow.whfb.app/) into readable Markdown in rules-text/, one file per page, each
headed with its name, its rulebook page and the address it came from. These .md files are what
the engine's comments cite: `// tow: <file>.md — "<heading>" (Rulebook p.N)`.

    python3 tow_rules_text.py              converts every page; safe to re-run as more arrive
"""
import json, os, glob, re

OW = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'earlier-edition')
SRC = os.path.join(OW, 'rules-json')
OUT = os.path.join(OW, 'rules-text')
os.makedirs(OUT, exist_ok=True)


def rich(n, depth=0):
    """Contentful rich text to Markdown."""
    if n is None:
        return ''
    if isinstance(n, list):
        return ''.join(rich(c, depth) for c in n)
    if not isinstance(n, dict):
        return str(n)
    t = n.get('nodeType')
    kids = n.get('content', [])
    if t == 'text':
        v = n.get('value', '')
        marks = [m.get('type') for m in n.get('marks', [])]
        if v.strip() and 'bold' in marks:
            v = f'**{v}**'
        elif v.strip() and 'italic' in marks:
            v = f'*{v}*'
        return v
    if t in ('entry-hyperlink', 'asset-hyperlink'):
        return rich(kids, depth)
    if t == 'hyperlink':
        return rich(kids, depth)
    if t == 'paragraph':
        return rich(kids, depth).strip() + '\n\n'
    if t and t.startswith('heading-'):
        lvl = int(t.split('-')[1])
        return '#' * min(lvl + 1, 6) + ' ' + rich(kids, depth).strip() + '\n\n'
    if t == 'unordered-list':
        return ''.join('- ' + rich(li, depth + 1).strip().replace('\n\n', '\n  ') + '\n' for li in kids) + '\n'
    if t == 'ordered-list':
        return ''.join(f'{i+1}. ' + rich(li, depth + 1).strip().replace('\n\n', '\n   ') + '\n' for i, li in enumerate(kids)) + '\n'
    if t == 'list-item':
        return rich(kids, depth)
    if t == 'table':
        rows = []
        for r in kids:
            rows.append([rich(c, depth).strip().replace('\n\n', ' ').replace('\n', ' ').replace('|', '/') for c in r.get('content', [])])
        if not rows:
            return ''
        w = max(len(r) for r in rows)
        rows = [r + [''] * (w - len(r)) for r in rows]
        md = '| ' + ' | '.join(rows[0]) + ' |\n|' + '---|' * w + '\n'
        for r in rows[1:]:
            md += '| ' + ' | '.join(r) + ' |\n'
        return md + '\n'
    if t in ('embedded-entry-block', 'embedded-entry-inline'):
        target = n.get('data', {}).get('target', {})
        return entry_md(target, depth + 1, inline=(t == 'embedded-entry-inline'))
    if t == 'hr':
        return '\n---\n\n'
    if t == 'blockquote':
        return '> ' + rich(kids, depth).strip().replace('\n', '\n> ') + '\n\n'
    return rich(kids, depth)


def entry_md(e, depth=0, inline=False):
    """An embedded entry: a weapon profile, a table, a rule box..."""
    f = e.get('fields', {}) if isinstance(e, dict) else {}
    if not f or depth > 4:
        return ''
    ctype = e.get('sys', {}).get('contentType', {}).get('sys', {}).get('id', '')
    name = f.get('name', '')
    if inline:
        return name
    out = ''
    if isinstance(f.get('chart'), dict) and f['chart'].get('rows'):
        rows = [[str(c).replace('|', '/') for c in r] for r in f['chart']['rows']]
        w = max(len(r) for r in rows)
        md = f"#### {name}\n\n| " + ' | '.join(rows[0]) + ' |\n|' + '---|' * w + '\n'
        for r in rows[1:]:
            md += '| ' + ' | '.join(r) + ' |\n'
        return md + '\n'
    if ctype == 'weapon' or 'range' in f or 'strength' in f:
        out += f"**{name}** — Range {f.get('range','-')}, S {f.get('strength','-')}, AP {f.get('armourPiercing', f.get('ap','-'))}"
        sr = f.get('specialRules')
        if sr:
            out += ', ' + (rich(sr).strip().replace('\n', ' ') if isinstance(sr, dict) else str(sr))
        out += '\n\n'
        for k in ('notes', 'body', 'description'):
            if isinstance(f.get(k), dict):
                out += rich(f[k], depth)
        return out
    if name:
        out += f"{'#' * min(depth + 3, 6)} {name}\n\n"
    for k, v in f.items():
        if k in ('name', 'slug', 'order', 'pageReference', 'association', 'ruleType', 'bodyIndex', 'relatedLinks'):
            continue
        if isinstance(v, dict) and v.get('nodeType') == 'document':
            out += rich(v, depth)
        elif isinstance(v, list) and v and isinstance(v[0], dict) and set(v[0].keys()) >= {'Name'}:
            out += profile_md(v)
        elif isinstance(v, (str, int)) and k not in ('id',):
            out += f'*{k}:* {v}\n\n'
    return out


PROFILE_COLS = ['Name', 'M', 'WS', 'BS', 'S', 'T', 'W', 'I', 'A', 'Ld']


def profile_md(rows):
    cols = [c for c in PROFILE_COLS if any(c in r for r in rows)]
    extra = [k for r in rows for k in r if k not in cols]
    cols += list(dict.fromkeys(extra))
    md = '| ' + ' | '.join(cols) + ' |\n|' + '---|' * len(cols) + '\n'
    for r in rows:
        md += '| ' + ' | '.join(str(r.get(c, '')) for c in cols) + ' |\n'
    return md + '\n'


def names(v):
    if isinstance(v, list):
        return ', '.join(x.get('fields', {}).get('name', '') for x in v if isinstance(x, dict))
    return str(v)


def page_md(path, d):
    e = d['pageProps'].get('entry') or {}
    f = e.get('fields', {})
    url = 'https://tow.whfb.app/' + os.path.basename(path)[:-5].replace('__', '/')
    md = f"# {f.get('name', os.path.basename(path))}\n\n"
    src = names(f.get('association', []))
    md += f"Source: {url}" + (f" · {src}" if src else '') + (f" · p.{f['pageReference']}" if f.get('pageReference') else '') + '\n\n'
    if f.get('ruleType'):
        md += f"Section: {names(f['ruleType'])}\n\n"
    # unit pages
    if 'unitProfile' in f:
        md += profile_md(f['unitProfile'])
        for k, label in (('troopType', 'Troop type'), ('unitCategory', 'Unit category')):
            if f.get(k):
                md += f'**{label}:** {names(f[k])}\n\n'
        for k, label in (('cost', 'Points'), ('unitSize', 'Unit size'), ('baseSize', 'Base size'), ('armourValue', 'Armour value')):
            if f.get(k) not in (None, ''):
                md += f'**{label}:** {f[k]}\n\n'
        for k, label in (('equipment', 'Equipment'), ('specialRules', 'Special rules'), ('options', 'Options'), ('optionalRules', 'Rules for the options')):
            if isinstance(f.get(k), dict):
                body = rich(f[k]).strip()
                if k == 'specialRules':
                    # the special rules field embeds every rule's full text as hyperlinks; list the names
                    body = rule_names(f[k]) or body
                md += f'## {label}\n\n{body}\n\n'
        if isinstance(f.get('bodyAfter'), dict):
            md += rich(f['bodyAfter'])
        return md
    for k in ('body', 'description', 'effect', 'text'):
        if isinstance(f.get(k), dict):
            md += rich(f[k])
    # the site's pop-up definitions: terms linked from the body whose own text is saved with this page
    # (e.g. 'blunted' on the Lance pages) — appended so that a rule read here is read whole
    linked = linked_defs(f.get('body'), f.get('name'))
    if linked:
        md += '## Linked definitions\n\n' + linked
    for k, v in f.items():
        if k in ('name', 'slug', 'order', 'pageReference', 'association', 'ruleType', 'bodyIndex', 'relatedLinks', 'body', 'description', 'effect', 'text'):
            continue
        if isinstance(v, dict) and v.get('nodeType') == 'document':
            md += f'## {k}\n\n' + rich(v)
        elif isinstance(v, (str, int, float)) and str(v).strip():
            md += f'**{k}:** {v}\n\n'
        elif isinstance(v, list) and v and isinstance(v[0], str):
            md += f'**{k}:** {", ".join(v)}\n\n'
        elif isinstance(v, list) and v and isinstance(v[0], dict) and 'fields' in v[0]:
            md += f'**{k}:** {names(v)}\n\n'
    return md


def linked_defs(doc, own):
    seen = {}

    def walk(n):
        if isinstance(n, dict):
            if n.get('nodeType') == 'entry-hyperlink':
                t = n.get('data', {}).get('target', {})
                tf = t.get('fields', {}) if isinstance(t, dict) else {}
                name = tf.get('name')
                if name and name != own and name not in seen and isinstance(tf.get('body'), dict):
                    seen[name] = rich(tf['body']).strip()
            # (the body's own text only: not into the linked entries themselves)
            walk(n.get('content'))
        elif isinstance(n, list):
            for v in n:
                walk(v)
    if isinstance(doc, dict):
        walk(doc)
    return ''.join(f'### {k}\n\n{v}\n\n' for k, v in seen.items() if v)


def rule_names(doc):
    found = []

    def walk(n):
        if isinstance(n, dict):
            if n.get('nodeType') == 'entry-hyperlink':
                found.append(rich(n.get('content', [])).strip())
                return
            if n.get('nodeType') == 'text' and n.get('value', '').strip(' ,'):
                found.append(n['value'].strip(' ,'))
            for c in n.get('content', []):
                walk(c)
    walk(doc)
    return ', '.join(x for x in found if x)


count = 0
for path in sorted(glob.glob(os.path.join(SRC, '*.json'))):
    out = os.path.join(OUT, os.path.basename(path)[:-5] + '.md')
    if os.path.exists(out) and os.path.getmtime(out) > os.path.getmtime(path) and os.path.getmtime(out) > os.path.getmtime(__file__):
        continue
    with open(path) as fh:
        d = json.load(fh)
    with open(out, 'w') as fh:
        fh.write(page_md(path, d))
    count += 1
print(f'{count} pages written to {OUT}')
