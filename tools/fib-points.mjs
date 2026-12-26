// WHAT EACH UNIT WOULD COST ON THE FIBONACCI SCALE, beside what its army book charges.
// The scale is the one made for the points study behind Void Wars (40k-3rd/learning/points-study/scripts/fib-points.mjs):
// a base fee for a body on the table, then each step of a characteristic above an ordinary human costs the next number
// on the Fibonacci ladder; faster models multiply the whole price. Special rules cannot be worked out this way, so
// they are a separate, clearly marked estimate. Writes JSON for the spreadsheet to stdout.
//   node tools/fib-points.mjs > points.json
import { armyEntries, ARMY_NAMES, PLAYABLE, unitByNames, duplicateLimit } from '../src/rules/roster.js'
import { fieldUnit, rulesOf } from '../src/rules/units.js'
import { equip, saveFor } from '../src/rules/damage.js'
import { combatsToFight, fightCombat } from '../src/rules/combat.js'
import { setCurrentGame } from '../src/rules/knightland.js'
import { FIXED_ITEMS } from '../src/data/wap/items.js'

const LADDER = [1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233]
const ladder = (n, rung) => { if (n <= 0) return n; let t = 0; for (let k = 0; k < n; k++) t += LADDER[Math.min(rung + k, LADDER.length - 1)]; return t }
const BASE_FEE = 4
const HUMAN = { WS: 3, BS: 3, S: 3, T: 3, W: 1, I: 3, A: 1, Ld: 7 }
const RUNG = { WS: 0, BS: 1, S: 1, T: 2, W: 4, I: 0, A: 3, Ld: 0 }

// ---- special rules: THE ESTIMATE ----
// A guess in Fibonacci numbers of what one model gains. First match wins. Negative: a drawback.
const KNOWN = [
  [/^Terror/, 5], [/^Fear/, 2], [/^Unbreakable/, 3], [/^Unstable|^Daemonic Instability/, -1], [/^Stubborn/, 2], [/^Frenzy/, 2],
  [/^Hatred/, 1], [/^Always Strikes First/, 3], [/^Always Strikes Last/, -2], [/^Heroic Killing Blow/, 3], [/^Killing Blow/, 2],
  [/^Poisoned/, 1], [/^Armour Piercing \(2\)/, 2], [/^Armour Piercing \(3\)/, 3], [/^Armour Piercing/, 1],
  [/^Regeneration \(4/, 5], [/^Regeneration/, 3], [/^Magic Resistance \(3\)/, 3], [/^Magic Resistance/, 1],
  [/^Ethereal/, 8], [/^Breath Weapon|Breath$/, 8], [/^Impact Hits \((?:2|3)D6/, 5], [/^Impact Hits/, 2], [/^Stomp/, 2],
  [/^Multiple Wounds/, 3], [/^Fast Cavalry/, 2], [/^Skirmishers|^Scouts|^Vanguard|^Ambushers|Strider$|^Strider|^Aquatic/, 1],
  [/^Swiftstride|^Devastating Charge|^Mighty Blow|^Flaming Attacks|^Magical Attacks|^Ice Attacks|^Lightning Attacks|^Fight in Extra Ranks/, 1],
  [/^Immunity|^Immune/, 1], [/^Parry|^Dodge/, 1], [/^Stupidity/, -2], [/^Random Movement|^Flammable|^Expendable/, -1],
  [/^Natural Armour|^Magical Ward|^Armoured Hide/, 0], [/^Large Target|^Random Attacks|^Mixed Unit|^Animated Construct|^Requires Two Hands|^Move or Fire/, 0]
]
const UNKNOWN = { low: 0, mid: 2, high: 5 } // a rule only its army has: anything from nothing to a lot

function rulesEstimate (printed, wizard) {
  let mid = 0; let low = 0; let high = 0; let unknown = 0; const known = []
  for (const r of printed) {
    if (/^Level \d Wizard/.test(r)) continue
    const k = KNOWN.find(([re]) => re.test(r))
    if (k) { mid += k[1]; low += k[1] > 0 ? Math.floor(k[1] * 0.6) : k[1]; high += k[1] > 0 ? Math.ceil(k[1] * 1.6) : k[1]; known.push(r) } else { mid += UNKNOWN.mid; low += UNKNOWN.low; high += UNKNOWN.high; unknown++ }
  }
  if (wizard) { const w = [0, 21, 34, 55, 89][wizard] || 0; mid += w; low += Math.round(w * 0.7); high += Math.round(w * 1.4) }
  return { mid, low, high, unknown, known }
}

const num = v => (typeof v === 'number' ? v : null)
function corePrice (u) {
  const m = u.models.find(x => x.role === 'rank') || u.models[0]
  const p = { ...m.profile }
  let v = BASE_FEE
  for (const [st, base] of Object.entries(HUMAN)) {
    const x = num(p[st])
    if (x == null || (st === 'BS' && !(u.kit.ranged || []).length)) continue
    v += ladder(x - base, RUNG[st])
  }
  // a mount fights too: what it adds above a man on foot, at half price
  if (u.mount?.profile) v += Math.max(0, ladder((num(u.mount.profile.A) || 1) - 1, 3) + ladder((num(u.mount.profile.S) || 3) - 3, 1)) / 2
  const sv = saveFor(u, { phase: 'combat' })
  if (sv.armour < 7) v += ladder(7 - Math.max(2, sv.armour), 0)
  if (sv.ward) v += ladder(7 - sv.ward, 1)
  const melee = (u.kit.melee || []).map(w => w.name).join(' ').toLowerCase()
  if (/great weapon|lance|flail/.test(melee)) v += 2
  else if (/polearm|spear|halberd|additional|two hand|pike|morning/.test(melee)) v += 1
  const guns = (u.kit.ranged || []).map(w => w.name.toLowerCase()).join(' ')
  if (guns) v += /handgun|crossbow|rifle|blunderbuss|cannon/.test(guns) ? 3 : /longbow|pistol|repeat/.test(guns) ? 2 : 1
  // speed multiplies everything, as bikes and jump packs did on the 40k scale
  const M = Math.max(num(p.M) || 0, num(u.mount?.profile?.M) || 0)
  const flies = rulesOf(u).some(r => /^Fly( \(|$)/.test(r))
  v *= flies ? 1.618 : M >= 7 ? 1.25 : M && M <= 3 ? 0.85 : 1
  return Math.max(BASE_FEE, v)
}

// ---- what a standard bearer and a musician add (WAP Rulebook p.97-98) ----
const rngOf = seed => { let s = seed * 7919 + 13; return () => ((s = (s * 9301 + 49297) % 233280) / 233280) }
async function mirrorMargins (army, entry, size, n = 80) {
  const margins = []
  for (let seed = 1; seed <= n; seed++) {
    const make = side => { const u = fieldUnit(army, unitByNames(army, entry.id, size, {}), side); u.placed = true; u.side = side; equip(u); return u }
    const a = make(0); const b = make(1)
    a.pos = { x: 30, y: 20 }; a.facing = Math.PI / 2
    b.pos = { x: 30, y: 20 + a.base.d / 2 + b.base.d / 2 + (a.models.length > 1 ? 0.2 : 0.2) }; b.facing = -Math.PI / 2
    a.engagedWith = { [b.id]: 'front' }; b.engagedWith = { [a.id]: 'front' }; a.status.engaged = b.status.engaged = true
    const g = { units: [a, b], sides: [{ name: 'A' }, { name: 'B' }], active: seed % 2, first: 0, round: 1, sub: 'fight', phase: 'combat', rng: rngOf(seed), log: [], listeners: new Set(), effects: [], terrain: [] }
    setCurrentGame(g)
    const c = combatsToFight(g)[0]
    if (!c) return null
    await fightCombat(g, c, async (q, ch) => ch[0][1])
    const line = g.log.map(l => l.text).find(t => /^COMBAT RESULT/.test(t || ''))
    const m = line?.match(/A: (-?\d+).*B: (-?\d+)/)
    if (m) margins.push(Number(m[1]) - Number(m[2]))
  }
  return margins.length >= n / 2 ? margins : null
}
const winShare = (margins, banner, musician) => Math.round(100 * margins.reduce((t, m) => {
  const d = m + (banner ? 1 : 0)
  return t + (d > 0 ? 1 : d === 0 ? (musician ? 1 : 0.5) : 0)
}, 0) / margins.length)
// How often the enemy then runs: it tests on 2D6 under its Leadership, less what it lost by (Steadfast left out).
const breakShare = (margins, ld, banner, musician) => Math.round(100 * margins.reduce((t, m) => {
  let d = m + (banner ? 1 : 0)
  if (d === 0 && musician) d = 1
  return t + (d > 0 ? 1 - rallyChance(ld - d) : 0)
}, 0) / margins.length)
const rallyChance = ld => { let k = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b <= ld) k++; return k / 36 }

const SLOT = { lords: 'Lord', heroes: 'Hero', core: 'Core', special: 'Special', rare: 'Rare' }
// a named character is one the army book gives its own magic items
const named = (army, entry) => Object.keys(FIXED_ITEMS[army] || {}).some(n => n.toLowerCase() === entry.name.toLowerCase())
function allowed (army, entry) {
  if (named(army, entry)) return '1 (named character)'
  if (entry.limit != null) return String(entry.limit)
  const n = duplicateLimit(entry.category, 2000)
  if (Number.isFinite(n)) return String(n)
  return ['lords', 'heroes'].includes(entry.category) ? 'No set number (points limit)' : 'As many as you like'
}

const rows = []
for (const a of PLAYABLE) {
  const army = a.id || a
  for (const entry of armyEntries(army)) {
    const book = Number(entry.points)
    const min = entry.minimum || entry.unitSize?.min || Number(String(entry.unitSize || '').split('-')[0]) || 1
    const max = entry.maximum || null
    let u
    try { u = fieldUnit(army, unitByNames(army, entry.id, min || 1, {}), 0); u.placed = true; equip(u) } catch { continue }
    if (!book) continue
    const types = [entry.troopType].flat().join(', ')
    const character = ['lords', 'heroes'].includes(entry.category)
    const machine = /War Machine|Chariot|Shrine/.test(types)
    const printed = (entry.specialRules || []).map(r => r.name || r)
    const wizard = Number(rulesOf(u).map(r => r.match(/^Level (\d) Wizard/)?.[1]).find(Boolean) || 0)
    const est = rulesEstimate(printed, wizard)
    const core = corePrice(u)
    // command group: only a unit that can buy one
    const cmd = Object.fromEntries((entry.command || []).map(c => [/musician/i.test(c.name) ? 'musician' : /standard/i.test(c.name) ? 'banner' : 'champion', c.points]))
    let fight = null
    if (!character && min >= 3 && (cmd.banner != null || cmd.musician != null)) {
      const size = Math.min(max || 99, Math.max(min, /Infantry/.test(types) && !/Monstrous/.test(types) ? 20 : /^Cavalry/.test(types) ? 10 : min))
      try { fight = await mirrorMargins(army, entry, size) } catch { fight = null }
    }
    const ld = num(u.models[0].profile.Ld) || 7
    rows.push({ army: ARMY_NAMES?.[army] || army, name: entry.name, slot: SLOT[entry.category] || entry.category, types, book, core, est, character, machine, wizard, printed, min, max, allowed: allowed(army, entry), cmd, fight, ld })
  }
}

// One scale factor, fitted on the plain units (rank and file with no special rules), so the two price lists speak the
// same size of number.
const plain = rows.filter(r => !r.character && !r.machine && /^(Infantry|Cavalry)$/.test(r.types) && !r.printed.length)
const basis = plain.length >= 8 ? plain : rows.filter(r => !r.character && !r.machine && /^(Infantry|Cavalry)$/.test(r.types) && r.printed.length <= 1)
const ratios = basis.map(r => r.book / (r.core + r.est.mid)).sort((a, b) => a - b)
const SCALE = ratios[Math.floor(ratios.length / 2)] || 1

const round = x => (x < 20 ? Math.round(x * 2) / 2 : Math.round(x))
const out = rows.map(r => {
  const solid = r.core * SCALE
  const extra = r.est.mid * SCALE
  const total = solid + extra
  const low = (r.core + r.est.low) * SCALE
  const high = (r.core + r.est.high) * SCALE
  const sure = r.machine || r.character || /Monster/.test(r.types) || r.est.unknown >= 2 ? 'LOW - rough guess' : r.est.unknown ? 'Medium-low' : r.printed.length ? 'Medium' : 'Good'
  const verdict = r.machine ? 'Cannot judge (war machine or chariot)'
    : r.character ? 'Cannot judge (character: pays for things this cannot see)'
    : r.book < low * 0.85 ? 'UNDER-priced (cheap for what you get)'
      : r.book > high * 1.15 ? 'OVER-priced (dear for what you get)'
        : r.book < total * 0.8 ? 'Maybe under-priced' : r.book > total * 1.2 ? 'Maybe over-priced' : 'About right'
  const p = r.fight
  const rally = Math.round(100 * rallyChance(r.ld)); const rallyM = Math.round(100 * (1 - (1 - rallyChance(r.ld)) ** 2))
  return [r.army, r.name, r.slot, r.types, r.book, round(solid), r.printed.length || r.wizard ? round(extra) : 0, round(total),
    r.est.mid || r.est.high ? `${round(low)} to ${round(high)}` : '', verdict, sure, r.allowed,
    r.max && r.max !== r.min ? `${r.min} to ${r.max}` : r.min > 1 ? `${r.min}+` : '1',
    r.cmd.banner ?? '', r.cmd.musician ?? '',
    p ? winShare(p, false, false) : '', p ? winShare(p, true, true) : '',
    p ? breakShare(p, r.ld, false, false) : '', p ? breakShare(p, r.ld, true, false) : '', p ? breakShare(p, r.ld, false, true) : '', p ? breakShare(p, r.ld, true, true) : '',
    r.cmd.musician != null ? rally : '', r.cmd.musician != null ? rallyM : '',
    r.printed.join(', ')]
}).sort((a, b) => a[0].localeCompare(b[0]) || a[2].localeCompare(b[2]) || a[1].localeCompare(b[1]))

const how = [
  ['What this is', 'A second opinion on every unit\'s price, using the Fibonacci scale from the Void Wars points study.'],
  ['The scale', `A model costs a base fee of ${BASE_FEE}, plus the next Fibonacci number (1, 1, 2, 3, 5, 8, 13, 21...) for each step a characteristic is above an ordinary human. Wounds and Attacks start higher up the ladder, so they cost most. Armour and Ward saves and weapons add to it. Fast models cost x1.25, flying models x1.618.`],
  ['Matching the two price lists', `Every Fibonacci price is multiplied by ${SCALE.toFixed(2)}, chosen so that plain units with no special rules come out in line with their army books.`],
  ['Stats and gear', 'This column is worked out from the profile and equipment. It is the solid part.'],
  ['Special rules (ESTIMATE)', 'This column is a GUESS. Common rules have a set value; a rule only one army has is guessed at anywhere from nothing to 5. Trust the range more than the single number.'],
  ['How sure', 'Good: no special rules. Medium: only common rules. LOW: characters, monsters, war machines, or several rules of their own.'],
  ['Under / over', 'UNDER-priced means the book charges less than the model looks worth. OVER-priced means it charges more.'],
  ['How many allowed', 'In a 2,000 point army: Core any number, Special 3 of the same unit, Rare 1, named characters 1.'],
  ['Banner and musician', 'Each unit fought a copy of itself 80 times (infantry 20 strong, cavalry 10). "Win %" is how often it wins that fight, a draw counting half. "Enemy runs %" is how often the copy then fails its Break test and flees. A banner adds +1 to every combat result. A musician only wins draws, but also lets a fleeing unit re-roll its rally test (the Rally columns).'],
  ['What is not counted', 'Magic items, upgrades, a musician\'s quick reform, and how units work together.']
]
console.log(JSON.stringify([
  { name: 'Unit points', cols: ['Army', 'Unit', 'Slot', 'Troop type', 'Book price per model', 'Fibonacci: stats and gear', 'Special rules (ESTIMATE)', 'Fibonacci total', 'Likely range', 'Under or over?', 'How sure', 'How many you can take', 'Models in the unit', 'Banner price', 'Musician price', 'Win % with no command', 'Win % with banner and musician', 'Enemy runs %: no command', 'Enemy runs %: banner', 'Enemy runs %: musician', 'Enemy runs %: both', 'Rally % no musician', 'Rally % with musician', 'Special rules'], widths: [18, 34, 8, 20, 10, 12, 12, 11, 14, 34, 18, 22, 12, 9, 9, 11, 13, 12, 11, 12, 11, 10, 11, 80], rows: out },
  { name: 'How it was worked out', cols: ['Topic', 'Explanation'], widths: [30, 120], rows: how }
]))
process.stderr.write(`units ${out.length}, scale ${SCALE.toFixed(2)} from ${basis.length} plain units, with fight results ${rows.filter(r => r.fight).length}\n`)
