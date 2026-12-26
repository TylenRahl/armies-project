// Every Lore of Magic in the game, in one table: the eight lores of the WAP Rulebook (p.90-94, hand-written in
// rulebookLores.js) and every lore in the army books (read from src/data/wap/<army>.json `spells` and normalised by
// loreParse.js). Lore ids are readable: the rulebook ones are 'fire', 'beasts'...; an army lore is '<army>-<lore>'
// ('ratmen-plague', 'orcs-goblins-savage-war-cry').
//
// A spell here has: id (= slug), name, lore, loreName, signature, number (spell level 1-6, null for a signature
// spell), castingValue, range, spellType, remainsInPlay, variants[{castingValue, range?, patch?, label?}] (the boosted
// versions), effect (see src/rules/spellEffects.js), text and source ('WAP Rulebook p.N' / 'WAP <Army> p.N').
import { ITEM_SPELLS } from './itemSpells.js'
import { WAP_ARMIES } from './index.js'
import { RULEBOOK_LORES } from './rulebookLores.js'
import { normaliseSpell, slugify, titleCase } from './loreParse.js'
import { SPELL_EFFECT_FILES } from './spellEffectsRegistry.js'
import { SPELL_COMPLETE, SPELL_ADDITIONS } from './specialSpells.js'

const ARMY_NAME = {
  albion: 'Albion', amazons: 'Amazons', araby: 'Araby', beastmen: 'Beastmen', knightland: 'Knightland', 'chaos-dwarfs': 'Chaos Dwarfs',
  'chaos-daemons': 'Chaos Daemons', 'dark-elves': 'Dark Elves', 'dogs-of-war': 'Dogs of War', dwarfs: 'Dwarfs', empire: 'The Empire',
  estalia: 'Estalia', 'cathay': 'Cathay', halflings: 'Halflings', 'high-elves': 'High Elves', hobgoblins: 'Hobgoblins',
  'kingdoms-of-ind': 'Kingdoms of Ind', frostland: 'Frostland', lizardmen: 'Lizardmen', nippon: 'Nippon', northland: 'Northland',
  'ogre-clans': 'Ogre Clans', 'orcs-goblins': 'Orcs & Goblins', ratmen: 'Ratmen', 'desert-dead': 'Desert Dead', 'wood-elves': 'Wood Elves'
}

// The books whose lore heading was not read ("ARMY SPECIAL RULES", a cut-off "LORE OF DA") are named from the army's
// own wizard entries, which say which lore they use (e.g. High Elves 'Lore of High Magic', Orcs 'Lore of da Big War Cry!').
const LORE_NAME_FIX = {
  'dark-elves': { 'ARMY SPECIAL RULES': ['dark-magic', 'Lore of Dark Magic', ['Dark']] },
  'high-elves': { 'ARMY SPECIAL RULES': ['high-magic', 'Lore of High Magic', ['High']] },
  lizardmen: { 'ARMY SPECIAL RULES': ['geomancy', 'Lore of Geomancy', ['Geomancy']] },
  'ogre-clans': { 'ARMY SPECIAL RULES': ['great-maw', 'Lore of the Great Maw', ['Great Maw', 'Gut Magic']] },
  'orcs-goblins': { 'ARMY SPECIAL RULES': ['big-war-cry', 'Lore of da Big War Cry!', ['Big']], 'LORE OF DA SAVAGE': ['savage-war-cry', 'Lore of da Savage War Cry!', ['Savage']], 'LORE OF DA LITTLE': ['little-war-cry', 'Lore of da Little War Cry!', ['Little']], 'LORE OF DA BAD MOON': ['bad-moon', 'Lore of da Bad Moon', ['Bad Moon']], 'LORE OF DA SPIDER GOD': ['spider-god', 'Lore of da Spider God', ['Spider God']], 'LORE OF TROLL MAGIC': ['troll-magic', 'Lore of Troll Magic', ['Troll Magic']] },
  'desert-dead': { 'ARMY SPECIAL RULES': ['old-desert', 'Lore of Old Desert', ['Old Desert']] },
  'wood-elves': { 'ARMY SPECIAL RULES': ['elder-forest', 'Lore of Elder Forest', ['Elder Forest']] },
  hobgoblins: { 'LORE OF DA': ['hiiyaaarrghh', 'Lore of da Hiiyaaarrghh!', ['Hiiyaaarrghh']] },
  'dogs-of-war': { 'LORE OF BATTLE MAGIC': ['battle-magic', 'Lore of Battle Magic', ['Battle Magic']] }
}
// A lore the wizard entries name but the book gives no spells for (Ogre Cleavers: "Lore of Gut Magic" is not in the
// extracted Ogre Clans text), kept as an empty lore so the entry still resolves; its spells are a gap to fill.
// (Ogre Clans: the Cleavers' "Lore of Gut Magic" is the Lore of the Great Maw, WAP Ogre Clans p.5 / p.31, so 'Gut Magic' is a keyword of that lore above and no empty lore is needed.)
const EMPTY_LORES = []

export const LORES = {}
export const SPELLS_BY_ID = {}
// (lore id -> {armyId, keywords}) so wizard text can be matched back to the lores it names
const KEYWORDS = {}

function addLore (lore) { LORES[lore.id] = lore; for (const s of lore.spells) SPELLS_BY_ID[s.id] = s }

for (const l of RULEBOOK_LORES) {
  const spells = l.spells.map(x => ({
    id: `${l.id}-${slugify(x.name)}`, slug: `${l.id}-${slugify(x.name)}`, name: x.name, lore: l.id, loreName: l.name,
    signature: x.n === 'sig', number: x.n === 'sig' ? null : x.n, level: x.n === 'sig' ? null : x.n,
    castingValue: x.castingValue, range: x.range, spellType: x.spellType, remainsInPlay: x.remains,
    variants: x.variants, effect: x.effect, text: x.text, source: `WAP Rulebook p.${x.page}`
  }))
  addLore({ id: l.id, name: l.name, army: null, page: l.page, alias: l.alias, source: `WAP Rulebook p.${l.page}`, attribute: { ...l.attribute, source: `WAP Rulebook p.${l.attribute.page}` }, spells })
}

for (const [armyId, book] of Object.entries(WAP_ARMIES)) {
  const army = ARMY_NAME[armyId]
  const byLore = new Map()
  for (const r of book.spells || []) { if (!byLore.has(r.lore)) byLore.set(r.lore, []); byLore.get(r.lore).push(r) }
  for (const [rawName, rows] of byLore) {
    const fix = LORE_NAME_FIX[armyId]?.[rawName]
    const m = rawName.match(/^(?:THE )?LORE OF (?:THE )?(.+)$/)
    const suffix = fix ? fix[0] : slugify(m ? m[1] : rawName)
    const name = fix ? fix[1] : titleCase(rawName).replace(/^The /, '')
    const keywords = fix ? fix[2] : [titleCase(m ? m[1] : rawName)]
    const id = `${armyId}-${suffix}`
    const att = rows.find(r => r.kind === 'attribute')
    const spells = []
    for (const r of rows.filter(x => x.kind !== 'attribute')) {
      const sig = r.kind === 'signature'
      spells.push(normaliseSpell(r, { id: `${id}-${slugify(r.name)}`, loreId: id, loreName: name, armyName: army, signature: sig, number: r.level }))
    }
    addLore({ id, name, army: armyId, page: rows[0].page, source: `WAP ${army} p.${rows[0].page}`, attribute: att ? { name: titleCase(att.name), text: att.text, page: att.page, source: `WAP ${army} p.${att.page}`, effect: { kind: 'manual', text: att.text } } : null, spells })
    KEYWORDS[id] = { armyId, keywords }
  }
}
// Per-army structured effects the parser could not read (spellEffectsRegistry.js lists the files)
for (const f of SPELL_EFFECT_FILES) {
  for (const [id, effect] of Object.entries(f.spells)) { if (SPELLS_BY_ID[id]) SPELLS_BY_ID[id].effect = effect }
  for (const [id, effect] of Object.entries(f.attributes || {})) { if (LORES[id]?.attribute) LORES[id].attribute.effect = effect }
}
// The spells the parser only half read, now whole (data/wap/specialSpells.js): what it read is kept and its "partial" mark
// dropped; SPELL_ADDITIONS get what it missed as one more effect (rules/armySpells.js).
const whole = e => { const { partial, unparsed, ...rest } = e; return rest.effects ? { ...rest, effects: rest.effects.map(whole) } : rest }
for (const id of [...SPELL_COMPLETE, ...SPELL_ADDITIONS]) {
  const sp = SPELLS_BY_ID[id]
  if (!sp?.effect) continue
  const e = whole(sp.effect)
  sp.effect = SPELL_ADDITIONS.includes(id) ? { kind: 'multi', effects: [...(e.kind === 'multi' ? e.effects : [e]), { kind: 'special', id: '+' + id }] } : e
}
for (const e of EMPTY_LORES) { addLore({ id: `${e.army}-${e.id}`, name: e.name, army: e.army, page: null, source: `WAP ${ARMY_NAME[e.army]} (spells not in the extracted book)`, attribute: null, spells: [], missing: true }); KEYWORDS[`${e.army}-${e.id}`] = { armyId: e.army, keywords: e.keywords } }

// Ancient Mage-Lord knows one spell only and no lore (WAP Lizardmen, his MAGIC text): kept as a one-spell lore so the entry resolves.
addLore({ id: 'lizardmen-ancient-mage-lord', name: 'Ancient Mage-Lord (one fixed spell)', army: 'lizardmen', page: null, source: 'WAP Lizardmen (Ancient Mage-Lord entry)', attribute: null, fixed: true, spells: [{
  id: 'lizardmen-ancient-mage-lord-the-deliverance-of-first-city', slug: 'lizardmen-ancient-mage-lord-the-deliverance-of-first-city', name: 'The Deliverance of First City', lore: 'lizardmen-ancient-mage-lord', loreName: 'Ancient Mage-Lord', signature: false, number: 4, level: 4,
  castingValue: 12, range: '12"', spellType: 'direct damage', remainsInPlay: false,
  variants: [{ castingValue: 18, range: '18"' }, { castingValue: 24, range: '24"' }],
  effect: { kind: 'hits', count: '2D6', S: 4, target: 'every-unit-in-range', countVs: { rules: ['Daemonic', 'Undead', 'Vampiric'], count: '3D6' } },
  text: 'Direct damage spell that targets all enemy units within 12" of the caster\'s front arc; each suffers 2D6 Strength 4 hits (3D6 against Daemonic, Undead or Vampiric). 18" at 18+, 24" at 24+.', source: 'WAP Lizardmen (Ancient Mage-Lord entry)' }] })
KEYWORDS['lizardmen-ancient-mage-lord'] = { armyId: 'lizardmen', keywords: ['Deliverance of First City'] }
// The engine's older spell rules (the wards against Magic Missiles, Spellshield, the Amulet of Spell Attraction, a
// spell's drawing, the same Hex or Augment again on a unit...) read a spell's `category`. Each WAP spell gets the
// one its type means (WAP Rulebook p.21-22: augment, direct damage, hex, magic missile, magical vortex); an augment
// is the old Enchantment. A conveyance spell keeps the old Conveyance category (a friendly unit is moved). Direct
// damage, summoning and the untyped spells ("Some unique spells do not have a type", p.21) have no category: their
// own text and the spell-type rules (rules/winds.js typeRules) decide.
const CATEGORY_OF_TYPE = { 'magic missile': 'Magic Missile', hex: 'Hex', augment: 'Enchantment', 'magical vortex': 'Magical Vortex', conveyance: 'Conveyance' }
for (const s of Object.values(SPELLS_BY_ID)) if (!s.category && CATEGORY_OF_TYPE[s.spellType]) s.category = CATEGORY_OF_TYPE[s.spellType]
// the spells only an item casts (data/wap/itemSpells.js): found by spellById, in no lore a Wizard can choose
for (const sp of ITEM_SPELLS) SPELLS_BY_ID[sp.id] = sp
export const RULEBOOK_LORE_IDS = RULEBOOK_LORES.map(l => l.id)
export const loreById = id => LORES[id] || null
// (only the spells' own ids: a name every object has, such as "constructor", is no spell)
export const spellById = id => (typeof id === 'string' && Object.hasOwn(SPELLS_BY_ID, id) && SPELLS_BY_ID[id]) || null
export const loreSpellsOf = id => (LORES[id]?.spells || [])
export const signatureOfLore = id => loreSpellsOf(id).find(s => s.signature) || null

// ---- which lores a Wizard entry may use, read from its MAGIC text ----
// "uses one of the eight Lores of Magic" lists, "uses the Lore of Fire", army lore names. Case-sensitive keywords
// after the words "Lore(s) of Magic" / "Lore of" (the army books print the list of names after the sentence).
const RB_WORDS = { Beasts: 'beasts', Death: 'death', Heavens: 'heavens', Fire: 'fire', Light: 'light', Life: 'life', Metal: 'metal', Shadow: 'shadow', Shadows: 'shadow' }
export function loresFromText (armyId, text) {
  const t = String(text || '').replace(/\s+/g, ' ')
  const out = []
  const add = id => { if (LORES[id] && !out.includes(id)) out.push(id) }
  const at = t.search(/Lores? of Magic/i)
  const scope = at >= 0 ? t.slice(at) : ''
  for (const m of `${t.match(/Lore of (?:the )?[A-Z][A-Za-z]+/g)?.join(' ') || ''} ${scope}`.matchAll(/\b(Beasts|Death|Heavens|Fire|Light|Life|Metal|Shadows?)\b/g)) add(RB_WORDS[m[1]])
  for (const [id, k] of Object.entries(KEYWORDS)) {
    if (k.armyId !== armyId) continue
    if (k.keywords.some(w => new RegExp(`\\b${w.replace(/[!]/g, '')}\\b`).test(t) && (/Lore|Lores|Deliverance/.test(t)))) add(id)
  }
  if (armyId === 'cathay' && /\bYin\b/.test(t)) add('cathay-yin')
  if (armyId === 'cathay' && /\bYang\b/.test(t)) add('cathay-yang')
  // "always know the eight Signature Spells from the Winds of Magic" (Loremasters, Wise Loremaster, Loremage Prince): the eight rulebook lores
  if (/eight Signature Spells|one spell from each of the eight Winds/i.test(t)) RULEBOOK_LORE_IDS.forEach(add)
  return out
}

// ---- how many spells, which ones (WAP Rulebook p.19-20) ----
// p.19: a Wizard knows a number of spells equal to its level, chosen before deployment from the lore's spells of level 1-3
// (Wizard level 1), 1-4 (level 2), 1-5 (level 3) or 1-6 (level 4); each spell may be known only once in the army except
// Signature Spells, fixed spells, army-book exchanges, and when every spell of the lore is already taken (then spread the
// duplicates as evenly as possible). p.20: a Wizard always also knows the Signature spell of its lore (at most two different
// Signature Spells when it uses several lores); a Wizard that does not choose its spells does not get it.
export const maxSpellLevelFor = level => Math.min(6, level + 2)
export function pickSpells ({ level, lores, taken = new Map(), choose = null, rng = null, fixed = false }) {
  const loreIds = lores.filter(id => LORES[id])
  const known = []
  const sigs = []
  if (!fixed) for (const id of loreIds) { const s = signatureOfLore(id); if (s && sigs.length < 2) sigs.push(s) }
  const pool = loreIds.flatMap(id => loreSpellsOf(id).filter(s => !s.signature && s.number <= maxSpellLevelFor(level)))
  const count = fixed ? 0 : Math.min(level, pool.length ? level : 0)
  const used = new Set()
  for (let i = 0; i < count; i++) {
    // p.19: spells already known by another Wizard of the army are out, unless all of them are taken
    let avail = pool.filter(s => !used.has(s.id) && !(taken.get(s.id) > 0))
    if (!avail.length) { const left = pool.filter(s => !used.has(s.id)); const least = Math.min(...left.map(s => taken.get(s.id) || 0)); avail = left.filter(s => (taken.get(s.id) || 0) === least) }
    if (!avail.length) break
    // the player's choice if one is made (a function giving an id), else a seeded pick (the automatic battles)
    const want = choose ? avail.find(s => s.id === choose(avail, i)) : null
    const pick = want || (rng ? avail[Math.floor(rng() * avail.length)] : avail[0])
    used.add(pick.id); known.push(pick)
  }
  for (const s of known) taken.set(s.id, (taken.get(s.id) || 0) + 1)
  return { signatures: sigs, chosen: known, spells: [...sigs, ...known] }
}
