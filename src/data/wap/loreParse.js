// Turns the army books' spell text (src/data/wap/<army>.json `spells`, which were read with regex guesses and
// have gaps) into the engine's spell shape, with a structured `effect` the interpreter in
// src/rules/spellEffects.js can run. Anything that is not plainly one of the patterns below becomes
// {kind:'manual', text} (the interpreter then prints the whole spell text for the players to apply),
// and a spell whose main effect was read but which carries further sentences is marked `partial: true`.
//
// The spell-type words and the rules for hits, augments and hexes are WAP Rulebook p.21-22; the wording
// "until the start of the caster's next Magic phase" is the rulebook's (p.90-94 lores). Each parsed spell
// keeps its source as `source: 'WAP <Army> p.N'`.

const STATS = { strength: 'S', toughness: 'T', 'weapon skill': 'WS', 'ballistic skill': 'BS', initiative: 'I', attacks: 'A', movement: 'M', leadership: 'Ld', wounds: 'W' }

export const slugify = s => String(s || '').toLowerCase().replace(/[’']/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const titleCase = s => String(s || '').toLowerCase().replace(/(^|[\s(-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Of|The|Da|And|To)\b/g, w => w.toLowerCase()).replace(/^./, c => c.toUpperCase())

const num = s => { const m = String(s ?? '').match(/(\d+)\s*\+/); return m ? Number(m[1]) : null }

// the spell type named in the text ("... is a magic missile / direct damage spell / augment / hex / magical vortex ...")
export function typeOf (text, given) {
  const t = String(text)
  const m = t.match(/\bis (?:an?\s+)?((?:[a-z]+\s+){0,2}?)(magic missile|direct damage|augment|hex|magical vortex|vortex|summoning|conveyance|aura)/i)
  const w = (m ? m[2] : given || '').toLowerCase()
  if (!w && /direct damage/i.test(given || '')) return 'direct damage'
  if (/vortex/.test(w)) return 'magical vortex'
  // (one army book prints "magical missile": the same type, WAP Rulebook p.21 "magic missile")
  if (/magic(?:al)? missile/.test(w)) return 'magic missile'
  if (/direct damage|aura/.test(w) || /direct damage/i.test(given || '')) return 'direct damage'
  if (/augment/.test(w)) return 'augment'
  if (/hex/.test(w)) return 'hex'
  return w || null
}

// "range of 24"" / "within 18"" / "cast on the Wizard itself"
export function rangeOf (text, given) {
  if (given) return given
  const t = String(text)
  let m = t.match(/range of (\d+)"/i) || t.match(/(?:within|from the caster['’]?s? base[^.]*?)\s*(\d+)"/i) || t.match(/(\d+)" in length/i)
  if (m) return `${m[1]}"`
  if (/base contact with the (?:caster|Wizard)/i.test(t)) return 'Base contact'
  if (/summon[^.]*table edge/i.test(t)) return 'Table edge'
  if (/cast on the Wizard itself|affects the Wizard|may be cast on the wizard/i.test(t)) return 'Self'
  if (/cast on the Wizard itself|cast upon the Wizard|cast on itself|only be cast on the Wizard/i.test(t)) return 'Self'
  m = t.match(/range of (\d*D6)"/i)
  return m ? `${m[1]}"` : null
}

const durationOf = (text, remains) => {
  if (remains || /^\s*Remains in play/i.test(text)) return 'remains-in-play'
  if (/until the start of the caster['’]?s next Magic phase/i.test(text)) return 'next-magic-phase'
  if (/rest of the game|remainder of the game|for the game/i.test(text)) return 'game'
  if (/until the end of (?:the|your|this) (?:turn|phase|Magic phase|Movement phase)|this turn/i.test(text)) return 'end-of-turn'
  return null
}

const COMPLEX = /vortex|summon|scatter|teardrop|artillery dice|power dice|dispel dice|Wizard level|\bknow\b|forget|transform|template.*\bmoves?\b|\bsteal|swap/i

// the boosted versions: sentences that raise the casting value ("... the casting value is increased to 13+")
export function variantsOf (text) {
  const sentences = String(text).replace(/\s+/g, ' ').split(/(?<=[.!])\s+/)
  const out = []
  sentences.forEach((s, i) => {
    const m = s.match(/casting value[^.]*?(?:increased to|is) (\d+)\+/i)
    if (!m || /^\S.*is a(?:n)? .*spell with a range/i.test(s) && !/increased/i.test(s)) return
    const prev = /choose|attempt|extend|can instead|instead|if they|alternatively/i.test(s) ? '' : sentences[i - 1] || ''
    const label = `${prev} ${s}`.trim()
    const range = (label.match(/range of this spell to (\d+)"/i) || label.match(/to (\d+)"/i) || [])[1]
    const v = { castingValue: Number(m[1]), label }
    if (range) v.range = `${range}"`
    const count = label.match(/(?:number of hits to|inflict|causes?|suffers?|instead)\s+(\d*D[36](?:\+\d)?)\s+(?:hits|Strength)/i)
    if (count) v.patch = { count: count[1] }
    const S = label.match(/Strength from \d+ to (\d+)/i) || label.match(/Strength (\d+) hit/i)
    if (S && /increase|instead|larger|deadlier/i.test(label)) v.patch = { ...(v.patch || {}), S: Number(S[1]) }
    if (/large(?:r)? (?:round )?template|larger conflagration/i.test(label)) v.patch = { ...(v.patch || {}), target: 'template-large' }
    out.push(v)
  })
  return out
}

const HIT = /(?:causes?|suffers?|inflicts?|takes?)\s+(?:a number of\s+)?(?:(a single|an additional|an?|one)|(\d*D[36](?:\+\d)?|\d+))\s+(?:Strength|S)\s*(D6(?:\+\d)?|\d+)\s+hits?/i

// the structured effect of a spell (or {kind:'manual'}); `partial` when more than the main clause is left over
export function parseEffect (name, text, spellType, remains) {
  const t = String(text).replace(/\s+/g, ' ').trim()
  const parts = []
  const dur = durationOf(t, remains)
  const hit = t.match(HIT)
  if (hit && /magic missile|direct damage|hex|augment/.test(spellType || 'direct damage')) {
    const e = { kind: 'hits', count: hit[1] ? 1 : hit[2], S: /^\d+$/.test(hit[3]) ? Number(hit[3]) : hit[3], target: 'unit' }
    if (/Flaming Attacks/i.test(t)) e.flaming = true
    if (/Ignores? Armour/i.test(t)) e.ignoresArmour = true
    if (/Lightning Attacks/i.test(t)) e.lightning = true
    const mw = t.match(/Multiple Wounds \((D3|D6)\)/i); if (mw) e.multipleWounds = mw[1].toUpperCase()
    if (/small round template/i.test(t)) e.target = 'template-small'
    else if (/large round template/i.test(t)) e.target = 'template-large'
    else if (/line template|straight line/i.test(t)) e.target = 'line'
    else if (/all (?:enemy )?units within|every unit within|all units in base contact/i.test(t)) e.target = /base contact/.test(t) ? 'all-in-contact' : 'every-unit-in-range'
    if (/for each rank/i.test(t)) e.perRank = true
    if (/Breath Weapon Attack/i.test(t)) e.target = 'breath-weapon'
    const att = [...t.matchAll(/\b(Ice|Poisoned|Magical) Attacks?\b|Armour Piercing \(\d\)/g)].map(m => m[0])
    if (att.length) e.rules = att
    parts.push(e)
  } else if (!/vortex|summon/.test(spellType || '')) {
    // "must pass a Toughness test or suffer a Wound (which Ignores Armour saves)": a test for each model, then a wound
    const tm = t.match(/must pass an? (Strength|Toughness|Initiative) test or suffer (?:a single|a|one) Wounds?(?: which Ignores Armour saves)?(?: (?:with|using) the Multiple Wounds \((D3|D6)\))?/i)
    if (tm) parts.push({ kind: 'test', stat: STATS[tm[1].toLowerCase()], perModel: true, target: /small round template/i.test(t) ? 'template-small' : /large round template/i.test(t) ? 'template-large' : 'unit', onFail: { kind: 'wound', ignoresArmour: /Ignores Armour/i.test(t), ...(tm[2] ? { multipleWounds: tm[2].toUpperCase() } : {}) } })
  }
  if (!parts.length || /augment|hex/.test(spellType || '')) {
    const kind = /hex/.test(spellType || '') ? 'hex' : 'augment'
    // "+1 Strength", "-1 Toughness", "-3 penalty to its Leadership" -> a stat change
    const stats = {}
    for (const m of t.matchAll(/([+-]\s?\d)\s+(?:penalty\s+)?(?:bonus\s+)?(?:to\s+)?(?:their |its |the target['’]s )?(Strength|Toughness|Weapon Skill|Ballistic Skill|Initiative|Attacks|Movement|Leadership)\b/gi)) stats[STATS[m[2].toLowerCase()]] = Number(m[1].replace(/\s/g, ''))
    const mods = {}
    for (const m of t.matchAll(/([+-]\s?\d)\s+(?:penalty |bonus )?(?:when rolling )?(?:to |To )(Hit|Wound)\b/g)) mods['to' + m[2]] = Number(m[1].replace(/\s/g, ''))
    for (const [k, v] of Object.entries(stats)) parts.push({ kind, stat: k, delta: v, duration: dur || 'unspecified' })
    for (const [k, v] of Object.entries(mods)) parts.push({ kind, stat: k, delta: v, duration: dur || 'unspecified' })
    for (const m of t.matchAll(/(?:gains?|have|has) (?:the )?([A-Z][^.]*?) special rules?/g)) for (const r of m[1].split(/,\s*(?:and\s+)?|\s+and\s+(?=[A-Z])/).map(x => x.trim()).filter(x => /^[A-Z]/.test(x))) parts.push({ kind: 'grant-rule', rule: r, duration: dur || 'unspecified' })
    const rr = t.match(/re-?roll[^.]*?(To Hit|To Wound|armour saves?)/i) || t.match(/(?:To Hit|To Wound|armour saves?)[^.]*?(?:must be |can be )?re-?rolled/i)
    if (rr) parts.push({ kind, stat: 'reroll', what: /hit/i.test(rr[1]) ? 'toHit' : /wound/i.test(rr[1]) ? 'toWound' : 'armourSave', which: /successful/i.test(t) ? 'successful' : /failed/i.test(t) ? 'failed' : 'any', duration: dur || 'unspecified' })
    const heal = t.match(/(?:recovers?|regains?)\s+(D3\+1|D3|D6|a single|\d+)\s+Wounds?/i)
    if (heal) parts.push({ kind: 'heal', wounds: /single/.test(heal[1]) ? 1 : heal[1] })
  }
  if (!parts.length || COMPLEX.test(t.replace(/Remains in play\.?/i, ''))) return { kind: 'manual', text: t }
  // sentences that none of the patterns explain make the effect partial
  const covered = s => /^(?:Remains in play\.?\s*)?.*? is an? .*?(?:spell|aura|area|missile|hex|augment)\b/i.test(s) || /casting value/i.test(s) || /range of this spell/i.test(s) || HIT.test(s) || /[+-]\s?\d\s/.test(s) || /special rule/i.test(s) || /recovers?|regains?/i.test(s)
  const left = t.split(/(?<=[.!])\s+/).filter(s => !covered(s))
  const effect = parts.length === 1 ? parts[0] : { kind: 'multi', effects: parts }
  if (left.length) { effect.partial = true; effect.unparsed = left.join(' ') }
  return effect
}

// one army-book spell row -> the engine's spell
export function normaliseSpell (raw, { id, loreId, loreName, armyName, signature, number }) {
  const text = String(raw.text || '').replace(/\s+/g, ' ').trim()
  const type = typeOf(text, raw.spellType)
  const remains = !!raw.remainsInPlay || /^\s*Remains in play/i.test(text)
  const cv = num(raw.castingValue) ?? (() => { const m = text.match(/(?:casting value|cast on)[^.\d]*?(\d+)\+/i); return m ? Number(m[1]) : null })()
  const variants = variantsOf(text)
  const effect = parseEffect(raw.name, text, type, remains)
  return {
    id, slug: id, name: titleCase(raw.name), lore: loreId, loreName, signature: !!signature, number: signature ? null : number,
    level: signature ? null : number, castingValue: cv, range: rangeOf(text, raw.range) || (type === 'magical vortex' ? 'Front arc' : /template|Breath Weapon|straight line/i.test(text) ? 'Template' : null), spellType: type, remainsInPlay: remains,
    variants, effect, text, source: `WAP ${armyName} p.${raw.page}`
  }
}
