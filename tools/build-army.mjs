// build-army.mjs -- turns the 26 Warhammer Armies Project army-book text dumps
// (sources/text/<army>.txt, made by tools/extract-text.mjs) into one JSON file per
// army in src/data/wap/, plus src/data/wap/index.js exporting WAP_ARMIES by slug.
// Used by the game's data layer (via index.js) and by tools/build-army.test.js.
// Run: node tools/build-army.mjs   (add an army slug to build just that one)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyCorrections } from '../src/data/wap/corrections.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEXT_DIR = path.join(ROOT, 'sources', 'text');
const OUT_DIR = path.join(ROOT, 'src', 'data', 'wap');

export const ARMY_SLUGS = [
  'albion', 'amazons', 'araby', 'beastmen', 'bretonnia', 'chaos-dwarfs',
  'daemons-of-chaos', 'dark-elves', 'dogs-of-war', 'dwarfs', 'empire', 'estalia',
  'grand-cathay', 'halflings', 'high-elves', 'hobgoblins', 'kingdoms-of-ind',
  'kislev', 'lizardmen', 'nippon', 'norsca', 'ogre-kingdoms', 'orcs-goblins',
  'skaven', 'tomb-kings', 'wood-elves',
];

// Every unit page starts with one of these banners (the books have no LORDS/HEROES
// split; "CHARACTERS" covers both). We keep the banner words as the category.
const UNIT_BANNERS = new Set([
  'CHARACTERS', 'CHARACTER MOUNTS', 'CORE UNITS', 'SPECIAL UNITS', 'RARE UNITS', 'SPECIAL CHARACTERS',
]);

const STAT_KEYS = ['M', 'WS', 'BS', 'S', 'T', 'W', 'I', 'A', 'Ld', 'points'];

// ---------------------------------------------------------------- small helpers

const kebab = (s) => s.toLowerCase().replace(/[’'`]/g, '').replace(/&/g, 'and')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// "MOOT OGRES" -> "Moot Ogres"; headings that already have lower-case letters are left alone.
const SMALL_WORDS = new Set(['of', 'the', 'and', 'in', 'on', 'a', 'to', 'for', 'with', 'at']);
function titleCase(s) {
  if (/[a-z]/.test(s)) return s;
  return s.toLowerCase().replace(/(^|[\s(\-/])([a-z])([a-z'’]*)/g, (m, pre, c, rest, off) => {
    const word = c + rest;
    return pre + (off > 0 && SMALL_WORDS.has(word) ? word : c.toUpperCase() + rest);
  });
}

// Joins wrapped lines: a trailing hyphen glues to the next word ("non-" + "fleeing").
function joinLines(parts) {
  let out = '';
  for (const p of parts) {
    const t = p.trim();
    if (!t) { if (out && !out.endsWith('\n')) out += '\n'; continue; }
    if (!out || out.endsWith('\n')) out += t;
    else if (/[a-z]-$/.test(out) && /^[a-z]/.test(t)) out += t;
    else out += ' ' + t;
  }
  return out.trim();
}

// "12" -> 12, "-" -> null, "D6" / "2+" stay strings.
function statValue(tok) {
  if (tok === undefined || tok === '-' || tok === '–' || tok === '') return null;
  return /^\d+(\.\d+)?$/.test(tok) ? Number(tok) : tok;
}

// Splits "a, b (c, d), e" on commas outside brackets.
function splitTopLevel(s) {
  const out = []; let depth = 0; let cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.filter(Boolean);
}

const isBanner = (line) => UNIT_BANNERS.has(line.trim());
const BULLET1 = /^\s*[•●◦▪·]\s*/;
const BULLET2 = /^\s*[-–—]\s+/;

// Reads a page-marked text file into [{n, lines[]}].
function readPages(slug) {
  const text = fs.readFileSync(path.join(TEXT_DIR, `${slug}.txt`), 'utf8');
  const pages = [];
  let cur = null;
  for (const line of text.split('\n')) {
    const m = line.match(/^=== PAGE (\d+) ===/);
    if (m) { cur = { n: Number(m[1]), lines: [] }; pages.push(cur); } else if (cur) cur.lines.push(line.replace(/\s+$/, ''));
  }
  return pages;
}

// ---------------------------------------------------------------- unit entries

const LABELS = ['TROOP TYPE', 'UNIT SIZE', 'CREW', 'DRAWN BY', 'MOUNT', 'HANDLERS', 'HANDLER', 'BASE SIZE',
  'EQUIPMENT', 'EQIPMENT', 'SPECIAL RULES', 'OPTIONS', 'UPGRADES', 'UPGRADE', 'MAGIC ITEMS', 'MAGIC',
  'DAEMONIC GIFTS', 'GIFTS OF KHAINE', 'NOTES', 'NOTE'];
const LABEL_RE = new RegExp(`^\\s{0,2}(${LABELS.join('|')}):\\s*(.*)$`);

// Splits a block of lines into {inline, bullets:[{level,text}]}. Wrapped lines are
// folded into the bullet (or inline text) they belong to.
function readBullets(lines) {
  const inline = []; const bullets = [];
  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '');
    let m;
    if ((m = line.match(BULLET1))) bullets.push({ level: 1, parts: [line.slice(m[0].length)] });
    else if ((m = line.match(BULLET2)) && bullets.length) bullets.push({ level: 2, parts: [line.slice(m[0].length)] });
    else if (bullets.length) bullets[bullets.length - 1].parts.push(line);
    else inline.push(line);
  }
  return { inline: joinLines(inline), bullets: bullets.map((b) => ({ level: b.level, text: joinLines(b.parts) })) };
}

// Named bullets "Name: text" (army-specific rules, upgrades, magic items).
function namedBullets(bullets) {
  const out = [];
  for (const b of bullets) {
    if (b.level === 2 && out.length) { out[out.length - 1].text = `${out[out.length - 1].text || ''}\n- ${b.text}`.trim(); continue; }
    const m = b.text.match(/^([^:]{1,60}?):\s*([\s\S]*)$/);
    out.push(m ? { name: m[1].trim(), text: m[2].trim() } : { name: b.text.trim() });
  }
  return out;
}

function parseProfile(headerLine, rowLines, unparsed) {
  // Column positions come from the header, so blank cells (e.g. crew with no points) stay blank.
  const cols = [];
  for (const m of headerLine.matchAll(/\S+/g)) {
    if (m[0] === 'Profile') continue;
    cols.push({ start: m.index, center: m.index + m[0].length / 2 });
  }
  if (cols.length !== 10) { unparsed.push(`PROFILE HEADER: ${headerLine.trim()}`); return []; }
  const profiles = [];
  for (const row of rowLines) {
    const toks = [...row.matchAll(/\S+/g)];
    const nameToks = toks.filter((t) => t.index < cols[0].start - 3);
    const valToks = toks.filter((t) => t.index >= cols[0].start - 3);
    if (!nameToks.length || !valToks.length) { unparsed.push(`PROFILE ROW: ${row.trim()}`); continue; }
    const p = { name: nameToks.map((t) => t[0]).join(' ') };
    const cells = {}; let clash = false;
    for (const t of valToks) {
      const c = t.index + t[0].length / 2;
      let best = 0;
      cols.forEach((col, i) => { if (Math.abs(col.center - c) < Math.abs(cols[best].center - c)) best = i; });
      if (cells[best] !== undefined) clash = true;
      cells[best] = t[0];
    }
    if (clash) { unparsed.push(`PROFILE ROW (ambiguous columns): ${row.trim()}`); continue; }
    STAT_KEYS.forEach((k, i) => { p[k] = statValue(cells[i]); });
    profiles.push(p);
  }
  return profiles;
}

function parseTroopType(text) {
  const out = { troopType: null, armourSave: null, troopTags: [] };
  const first = text.indexOf('(');
  out.troopType = (first === -1 ? text : text.slice(0, first)).trim() || null;
  for (const m of text.matchAll(/\(([^)]*)\)/g)) {
    for (const part of m[1].split(',').map((s) => s.trim()).filter(Boolean)) {
      const sv = part.match(/^Armour save:?\s*(\d\+|-)/i);
      if (sv) out.armourSave = sv[1]; else out.troopTags.push(part);
    }
  }
  return out;
}

function parseUnitSize(text) {
  let m;
  if ((m = text.match(/^(\d+)\s*[-–]\s*(\d+)$/))) return { min: +m[1], max: +m[2] };
  if ((m = text.match(/^(\d+)\+$/))) return { min: +m[1], max: null };
  if ((m = text.match(/^(\d+)$/))) return { min: +m[1], max: +m[1] };
  return undefined;
}

function parsePoints(text) {
  const m = text.match(/^([\s\S]*?)\s*([+-]?\d+(?:\.\d+)?)\s+points?(\/model)?\s*$/i);
  if (!m) return { text, points: null, perModel: false };
  return { text: m[1].trim(), points: Number(m[2]), perModel: Boolean(m[3]) };
}

const ALLOWANCE_RE = /magic (items?|standards?|banners?|weapons?|armour)/i;

function parseOptions(bullets, magicItems) {
  const options = [];
  let parent = null; // the level-1 option that sub-choices attach to
  for (const b of bullets) {
    const p = parsePoints(b.text);
    if (ALLOWANCE_RE.test(p.text) && /up to|worth/i.test(p.text) && p.points !== null) {
      magicItems.allowances.push({ text: p.text, points: p.points, nested: b.level === 2, parentText: b.level === 2 && parent ? parent.text : null });
      continue;
    }
    if (b.level === 2 && parent) { (parent.choices ||= []).push(p); continue; }
    const opt = { text: p.text, points: p.points, perModel: p.perModel };
    if (/one of the following|up to (one|two|three|\w+) of the following|following:?$/i.test(p.text)) {
      const must = /^must/i.test(p.text);
      const up = p.text.match(/up to (\w+)/i);
      opt.group = must ? 'must-choose-one' : up ? `choose-up-to-${up[1].toLowerCase()}` : 'choose-one';
    }
    options.push(opt); parent = opt;
  }
  return options;
}

function parseUnit(heading, subtitle, category, page, lines) {
  const unparsed = [];
  const unit = {
    id: '', name: titleCase(heading), category, page, profiles: [], unitSize: null, troopType: null, troopTags: [],
    armourSave: null, crew: null, drawnBy: null, mount: null, handler: null, baseSize: null, equipment: [],
    specialRules: [], options: [], magicItems: { allowances: [], fixed: [] }, upgrades: [], gifts: [],
    magic: null, notes: [], unparsed,
  };
  if (subtitle) unit.title = subtitle;

  // 1. profile table: header line, then rows until the first blank line.
  const hi = lines.findIndex((l) => /^\s*Profile\s+M\s+WS/.test(l));
  let i = hi + 1;
  const rows = [];
  while (i < lines.length && lines[i].trim()) rows.push(lines[i++]);
  unit.profiles = parseProfile(lines[hi], rows, unparsed);

  // 2. labelled blocks.
  const blocks = []; let cur = null;
  for (; i < lines.length; i++) {
    const m = lines[i].match(LABEL_RE);
    if (m) { cur = { label: m[1] === 'EQIPMENT' ? 'EQUIPMENT' : m[1], lines: [m[2]] }; blocks.push(cur); } else if (cur) cur.lines.push(lines[i]);
    else if (lines[i].trim()) unparsed.push(lines[i].trim());
  }
  for (const b of blocks) {
    while (b.lines.length && !b.lines[b.lines.length - 1].trim()) b.lines.pop();
    const { inline, bullets } = readBullets(b.lines);
    switch (b.label) {
      case 'TROOP TYPE': Object.assign(unit, parseTroopType(joinLines(b.lines))); break;
      case 'UNIT SIZE': {
        const text = joinLines(b.lines); const us = parseUnitSize(text);
        if (us) unit.unitSize = us; else unparsed.push(`UNIT SIZE: ${text}`);
        break;
      }
      case 'CREW': unit.crew = joinLines(b.lines); break;
      case 'DRAWN BY': unit.drawnBy = joinLines(b.lines); break;
      case 'MOUNT': unit.mount = joinLines(b.lines); break;
      case 'HANDLER': case 'HANDLERS': unit.handler = joinLines(b.lines); break;
      case 'BASE SIZE': unit.baseSize = joinLines(b.lines); break;
      case 'EQUIPMENT': unit.equipment = splitTopLevel(joinLines(b.lines).replace(/\.$/, '')); break;
      case 'SPECIAL RULES':
        unit.specialRules.push(...splitTopLevel(inline).map((name) => ({ name })), ...namedBullets(bullets));
        break;
      case 'OPTIONS': case 'UPGRADES': case 'UPGRADE':
        if (b.label === 'OPTIONS') unit.options.push(...parseOptions(bullets, unit.magicItems));
        else { unit.upgrades.push(...namedBullets(bullets)); if (inline) unit.upgrades.push(...namedBullets([{ level: 1, text: inline }])); }
        break;
      case 'MAGIC ITEMS': unit.magicItems.fixed.push(...namedBullets(bullets)); if (inline) unit.magicItems.fixed.push({ name: inline }); break;
      case 'MAGIC': unit.magic = joinLines(b.lines.filter((l) => !BULLET1.test(l))) + (bullets.length ? ' ' + bullets.map((x) => x.text).join(', ') : ''); break;
      case 'DAEMONIC GIFTS': case 'GIFTS OF KHAINE': unit.gifts.push(...splitTopLevel(inline)); break;
      case 'NOTES': case 'NOTE':
        if (inline) unit.notes.push(inline);
        unit.notes.push(...bullets.map((x) => x.text));
        break;
      default: unparsed.push(`${b.label}: ${joinLines(b.lines)}`);
    }
  }
  unit.raw = lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return unit;
}

export function parseUnits(pages) {
  // Flatten unit pages, dropping markers, banners and page numbers, remembering each line's page/category.
  const flat = [];
  let category = null; let started = false;
  for (const pg of pages) {
    const nonBlank = pg.lines.filter((l) => l.trim() && !/^\s*\d{1,3}\s*$/.test(l));
    const top = nonBlank[0] ? nonBlank[0].trim() : '';
    if (!started && !UNIT_BANNERS.has(top)) continue;
    if (/^CREDITS$/.test(top)) break;
    started = true;
    let bannerDropped = false;
    for (const l of pg.lines) {
      if (/^\s*\d{1,3}\s*$/.test(l)) continue;
      if (!bannerDropped && l.trim()) {
        bannerDropped = true;
        if (UNIT_BANNERS.has(l.trim())) { category = l.trim(); continue; }
      }
      flat.push({ text: l, page: pg.n, category });
    }
  }
  // Each Profile header marks a unit; its heading is the line (or two) above.
  const starts = [];
  flat.forEach((f, idx) => {
    if (!/^\s*Profile\s+M\s+WS/.test(f.text)) return;
    let j = idx - 1;
    while (j >= 0 && !flat[j].text.trim()) j--;
    let heading = flat[j].text.trim(); let subtitle = null; let startIdx = j;
    if (/[a-z]/.test(heading) && j > 0) {
      let k = j - 1;
      while (k >= 0 && !flat[k].text.trim()) k--;
      const above = flat[k] && flat[k].text.trim();
      if (above && !/[a-z]/.test(above) && !flat[k].text.match(LABEL_RE) && !isBanner(above) && j - k <= 2) { subtitle = heading; heading = above; startIdx = k; }
    }
    starts.push({ idx, startIdx, heading, subtitle });
  });
  const units = []; const seen = new Map();
  starts.forEach((s, n) => {
    const end = n + 1 < starts.length ? starts[n + 1].startIdx : flat.length;
    const slice = flat.slice(s.startIdx, end);
    // Lines between the heading and the Profile header (the subtitle) are not part of the table.
    const lines = flat.slice(s.idx, end).map((f) => f.text);
    const unit = parseUnit(s.heading, s.subtitle, flat[s.idx].category, flat[s.startIdx].page, lines);
    unit.raw = slice.map((f) => f.text).join('\n').replace(/\n{3,}/g, '\n\n').trim();
    let id = kebab(s.heading); const count = seen.get(id) || 0;
    seen.set(id, count + 1);
    if (count) id = `${id}-${count + 1}`;
    unit.id = id;
    units.push(unit);
  });
  return units;
}

// ---------------------------------------------------------------- front matter (two-column pages)

// Finds the blank vertical gutter of a two-column page and returns [left[], right[]].
// The gutter is the column of characters crossed by the fewest lines. A line that still
// crosses it is split at the nearest run of 2+ spaces instead, so words are not cut in half.
function splitColumns(lines) {
  const body = lines.filter((l) => l.trim());
  const width = Math.max(0, ...body.map((l) => l.length));
  if (body.length < 6 || width < 80) return [lines, []];
  const scores = [];
  for (let x = 30; x < width - 20; x++) {
    const bad = body.filter((l) => l[x] && l[x] !== ' ').length;
    const both = body.filter((l) => l.slice(0, x).trim() && l.slice(x).trim()).length;
    if (both >= Math.max(3, body.length * 0.1)) scores.push({ x, bad });
  }
  if (!scores.length) return [lines, []];
  const min = Math.min(...scores.map((s) => s.bad));
  if (min > body.length * 0.2) return [lines, []]; // no real gutter: single column
  const xs = scores.filter((s) => s.bad === min).map((s) => s.x);
  // Start in the emptiest spot, then slide right to the first character of the right column:
  // the few lines of left-column text that overhang the gutter then stay with the left side.
  let cut = xs[Math.floor(xs.length / 2)];
  const sparse = Math.max(min, Math.floor(body.length * 0.1));
  while (cut < width - 21 && body.filter((l) => l[cut] && l[cut] !== ' ').length <= sparse) cut++;
  const left = []; const right = [];
  for (const l of lines) {
    let at = cut;
    if (l[cut] && l[cut] !== ' ' || (l[cut - 1] && l[cut - 1] !== ' ')) {
      for (let d = 1; d <= 8; d++) {
        const ok = (p) => p > 0 && l[p] === ' ' && l[p - 1] === ' ';
        if (ok(cut + d)) { at = cut + d; break; }
        if (ok(cut - d)) { at = cut - d; break; }
      }
    }
    left.push(l.slice(0, at).replace(/\s+$/, '')); right.push(l.slice(at).replace(/^\s+/, ''));
  }
  return [left, right];
}

const SPELL_META = /^(Lore Attribute|Signature Spell|Level\s*\d+|Level\s*[IVX]+)\b\s*(.*)$/i;
const ITEM_HEAD = /^([A-Z0-9][A-Z0-9'’`\-!&,.:*?() ]*?[A-Z0-9)*!'’.?])\s+(\d+(?:\/\d+)*)\s+points?\*?\s*$/;
const isCaps = (s) => /[A-Z]/.test(s) && !/[a-z]/.test(s);
const ITEM_CATEGORY = /\b(WEAPONS?|ARMOUR|TALISMANS?|ARCANE ITEMS|ENCHANTED ITEMS|MAGIC STANDARDS|BANNERS|RUNES?|RUNIC|TATTOOS|ITEMS|GIFTS|MUTATIONS|TRAITS)\b/;

export function parseFront(pages, stopBeforePage) {
  const out = { rules: [], spells: [], items: [], unparsed: [], preamble: [] };
  let kindPrev = 'rules'; let section = 'ARMY SPECIAL RULES'; let lore = null; let category = null;
  const streams = []; // one entry per page: {page, kind, lines}
  for (const pg of pages) {
    if (pg.n <= 2 || pg.n >= stopBeforePage) continue;
    let lines = pg.lines.filter((l) => !/^\s*\d{1,3}\s*$/.test(l));
    const firstIdx = lines.findIndex((l) => l.trim());
    if (firstIdx === -1) continue;
    let banner = null;
    // A centred, single-phrase first line is a page banner (column headings start at the margin).
    if (/^\s{8,}\S/.test(lines[firstIdx]) && !/\S\s{3,}\S/.test(lines[firstIdx].trim())) {
      banner = lines[firstIdx].trim(); lines = lines.slice(firstIdx + 1);
    }
    const [left, right] = splitColumns(lines);
    const all = [...left, ...right];
    const castCount = all.filter((l) => SPELL_META.test(l.trim()) && /Cast on|Lore Attribute/i.test(l)).length;
    const itemCount = all.filter((l) => ITEM_HEAD.test(l.trim())).length;
    let kind = kindPrev;
    if (castCount >= 2 && castCount >= itemCount) kind = 'spells';
    else if (itemCount >= 2) kind = 'items';
    else if (banner && /LORE/i.test(banner)) kind = 'spells';
    else if (banner && /ARMY SPECIAL RULES/.test(banner)) kind = 'rules';
    else if (kindPrev !== 'rules' && !banner) kind = kindPrev;
    else if (!castCount && !itemCount) kind = 'rules';
    if (banner) { section = banner; if (/LORE/i.test(banner)) lore = banner; }
    if (kind === 'spells' && !lore) lore = section;
    streams.push({ page: pg.n, kind, section, lore, banner, lines: all });
    kindPrev = kind;
  }
  for (const st of streams) {
    if (st.kind === 'spells') parseSpellPage(st, out);
    else if (st.kind === 'items') category = parseItemPage(st, out, category);
    else parseRulePage(st, out);
  }
  return out;
}

function parseRulePage(st, out) {
  let cur = null;
  const lines = st.lines;
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    const prevBlank = i === 0 || !lines[i - 1].trim();
    if (t && isCaps(t) && prevBlank && t.length >= 3 && t.split(/\s+/).length <= 7 && !/[.]$/.test(t) && !/^[A-Z]$/.test(t)) {
      cur = { name: t, section: st.section, page: st.page, parts: [] };
      out.rules.push(cur);
    } else if (cur) cur.parts.push(lines[i]);
    else if (t) out.preamble.push(`p${st.page}: ${t}`);
  }
  for (const r of out.rules) if (r.parts) { r.text = joinLines(r.parts); delete r.parts; }
}

function parseSpellPage(st, out) {
  const lines = st.lines; let cur = null;
  const flush = () => { if (cur) { cur.text = joinLines(cur.parts); delete cur.parts; } cur = null; };
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    let j = i + 1;
    while (j < lines.length && !lines[j].trim()) j++;
    const nextMeta = j < lines.length ? lines[j].trim().match(SPELL_META) : null;
    if (t && isCaps(t) && nextMeta && !SPELL_META.test(t)) {
      flush();
      const cast = nextMeta[2].match(/Cast on\s*(\S+(?:\s*\/\s*\S+)*)/i);
      cur = {
        name: t, lore: st.lore, page: st.page,
        kind: /^Lore Attribute/i.test(nextMeta[1]) ? 'attribute' : /^Signature/i.test(nextMeta[1]) ? 'signature' : 'spell',
        level: (nextMeta[1].match(/(\d+)/) || [])[1] ? Number(nextMeta[1].match(/(\d+)/)[1]) : null,
        castingValue: cast ? cast[1] : null, parts: [],
      };
      out.spells.push(cur); i = j; continue;
    }
    if (cur) cur.parts.push(lines[i]); else if (t) out.preamble.push(`p${st.page}: ${t}`);
  }
  flush();
  for (const s of out.spells) {
    if (s.text === undefined) continue;
    const range = s.text.match(/range of (\d+)"/i); s.range = range ? `${range[1]}"` : null;
    const ty = s.text.match(/\b(?:is|are) an? ((?:[a-z]+ ){0,3}?(?:spell|missile|hex|vortex|augment|aura|conveyance|summoning|incantation|prayer))/i);
    s.spellType = ty ? ty[1].toLowerCase() : null;
    s.remainsInPlay = /remains in play/i.test(s.text);
  }
}

function parseItemPage(st, out, category) {
  const lines = st.lines; let cur = null; let pendingName = null;
  const flush = () => { if (cur) { cur.text = joinLines(cur.parts); delete cur.parts; } cur = null; };
  // A caps line with no price that is followed by body text is an entry with no points (e.g. a Mon, a Rune of ...).
  const startUnpriced = (name) => { cur = { name, points: null, type: category, page: st.page, parts: [] }; out.items.push(cur); };
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    const m = t.match(ITEM_HEAD);
    if (m) {
      flush();
      const tiers = m[2].split('/').map(Number);
      cur = { name: (pendingName ? pendingName + ' ' : '') + m[1].trim(), points: tiers[0], type: category, page: st.page, parts: [] };
      if (tiers.length > 1) cur.pointsTiers = tiers; // e.g. Dwarf runes: 10/30/40 for one/two/three
      pendingName = null; out.items.push(cur); continue;
    }
    const prevBlank = i === 0 || !lines[i - 1].trim();
    if (t && isCaps(t) && prevBlank && !/\d/.test(t)) {
      if (ITEM_CATEGORY.test(t) && t.split(/\s+/).length <= 4) { flush(); category = t; pendingName = null; continue; }
      if (t.split(/\s+/).length <= 7 && /[A-Z]{2}/.test(t) && !/[.]$/.test(t)) {
        if (pendingName) startUnpriced(pendingName);
        flush(); pendingName = t; continue;
      }
    }
    if (pendingName && t) { flush(); startUnpriced(pendingName); pendingName = null; }
    if (cur) cur.parts.push(lines[i]); else if (t) out.preamble.push(`p${st.page}: ${t}`);
  }
  flush();
  return category;
}

// ---------------------------------------------------------------- one army

export function parseArmy(slug) {
  const pages = readPages(slug);
  const firstUnitPage = pages.find((pg) => {
    const top = pg.lines.find((l) => l.trim() && !/^\s*\d{1,3}\s*$/.test(l));
    return top && UNIT_BANNERS.has(top.trim());
  });
  const units = parseUnits(pages);
  const front = parseFront(pages, firstUnitPage ? firstUnitPage.n : Infinity);
  const title = (pages[0].lines.join(' ').match(/HALFLINGS|[A-Z][A-Z' -]{3,}$/m) || [slug])[0];
  return applyCorrections({
    army: slug, title: title.trim(), source: `sources/text/${slug}.txt`,
    armyRules: front.rules, spells: front.spells, magicItems: front.items,
    frontPreamble: front.preamble, frontUnparsed: front.unparsed, units,
  });
}

function summary(a) {
  return {
    army: a.army, units: a.units.length,
    unitsWithUnparsed: a.units.filter((u) => u.unparsed.length).length,
    rules: a.armyRules.length, items: a.magicItems.length, spells: a.spells.length,
    frontUnparsed: a.frontUnparsed.length,
  };
}

function main() {
  const wanted = process.argv.slice(2);
  const slugs = wanted.length ? wanted : ARMY_SLUGS;
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const rows = [];
  for (const slug of slugs) {
    const army = parseArmy(slug);
    fs.writeFileSync(path.join(OUT_DIR, `${slug}.json`), JSON.stringify(army, null, 2) + '\n');
    rows.push(summary(army));
  }
  const ident = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  const index = [
    '// index.js -- generated by tools/build-army.mjs; do not edit by hand.',
    '// Imports the parsed Warhammer Armies Project army books and exports them keyed by slug.',
    '// Used by the game data layer to look up units, army rules, magic items and spells.',
    '',
    ...ARMY_SLUGS.map((s) => `import ${ident(s)} from './${s}.json' with { type: 'json' };`),
    '',
    'export const WAP_ARMIES = {',
    ...ARMY_SLUGS.map((s) => `  '${s}': ${ident(s)},`),
    '};',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(OUT_DIR, 'index.js'), index);
  console.log('army'.padEnd(18) + 'units  withUnparsed  rules  items  spells  frontUnparsed');
  for (const r of rows) {
    console.log(`${r.army.padEnd(18)}${String(r.units).padEnd(7)}${String(r.unitsWithUnparsed).padEnd(14)}${String(r.rules).padEnd(7)}${String(r.items).padEnd(7)}${String(r.spells).padEnd(8)}${r.frontUnparsed}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
