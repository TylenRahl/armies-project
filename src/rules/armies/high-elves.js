// High Elf army rules (WAP High Elves, sources/text/high-elves.txt). Reaches the engine only through the registry.
// Mechanical: Martial Prowess (rerollHit1), Elven Grace (Dodge 6+ ward in close combat), Swordmaster (initiative hook, Dodge vs
// weak missiles), Moonmaiden's Blessing (dispelModifier), Dragon Armour (ward + Immunity), Lion Cloak (rulesOf), Elven Honours (rulesOf).
// Valour of Ages (rerollPanic hook, p.3), Fiery Breath (p.3).
// Wired in the leftovers pass (heRules.js): Frost, Prayers of Tidelord (not Mistress of the Deep), Phoenix Reborn, Attuned to Magic table, Omens of Hope and Sacrifice (hatred only).
// Missing hooks: Battle Trance, Powerful Tail (rolled extra attack), Reckless (free power die), Wake of Fire (movement path), Mistress of the Deep (charge), Omen of Sacrifice hits, Cleansing Flames outside Flame Kindled.
import { registerArmy } from './index.js'
import { WEAPONS } from '../../data/weapons.js'
import { makeFrostheart, frostheartAura, attunedStat, attunedWard, mathlannPrayers, prayerOn, phoenixFell, phoenixCounters, omenOfHopeNear, omenOfSacrificeNear } from './heRules.js'

// WAP High Elves p.3 (Fiery Breath): a Strength 4 Breath Weapon with Flaming Attacks. The shared weapon table has the Dark Elf and
// Lizardmen versions only, so the High Elf one is added here; fieldUnit below names it in the unit's equipment so damage.js builds it.
WEAPONS['fiery breath (high elves)'] = { name: 'Fiery Breath (High Elves)', range: 'N/A', S: '4', AP: '-', rules: ['Breath Weapon', 'Flaming Attacks'], notes: '', page: 'WAP High Elves p.3' }

const has = (u, n) => [...(u?.special || [])].some(r => r === n || r.startsWith(n + ' ('))
const gear = u => `${u?.equipmentText || ''} ${u?.equipment || ''} ${u?.armour || ''}`.toLowerCase()
const honour = (u, id) => (u?.items || []).some(i => String(i).replace(/^high-elves:/, '') === id)
const bestI = u => Math.max(1, ...(u.models || []).filter(m => m.wounds > 0).map(m => m.profile?.I ?? 1))

// WAP High Elves p.3 (Elven Grace): Dodge (6+) in close combat, but not against enemies that attack before the model.
// Attack groups carry 100+I for Always Strikes First; otherwise higher Initiative strikes first.
export function elvenGraceWard (u, ctx) {
  if (!has(u, 'Elven Grace') || ctx.phase !== 'combat' || ctx.magical) return null
  const ai = ctx.attackInit
  if (ai != null) {
    const di = (has(u, 'Always Strikes First') ? 100 : 0) + bestI(u)
    if (ai > di) return null
  }
  return { value: 6, source: 'Elven Grace, Dodge (WAP High Elves p.3)' }
}
// WAP High Elves p.3 (Swordmaster): Dodge (6+) against non-magical missile attacks of Strength 3 or below, not templates.
export function swordmasterWard (u, ctx) {
  if (!has(u, 'Swordmaster') && !honour(u, 'bladelord')) return null
  if (ctx.phase !== 'shooting' || ctx.magical || ctx.template || (ctx.strength ?? 9) > 3) return null
  return { value: 6, source: 'Swordmaster, Dodge (WAP High Elves p.3)' }
}

registerArmy('high-elves', {
  // p.3 Valour of Ages: re-roll all failed Panic tests caused by Dark Elves
  rerollPanic: (g, u, ctx) => (has(u, 'Valour of Ages') && ctx.from?.army === 'dark-elves') || omenOfHopeNear(g, u), // p.33 Omen of Hope (Hold Your Ground (12)): Panic re-rolls
  hates: (g, u) => omenOfSacrificeNear(g, u), // p.33 Omen of Sacrifice: Elves within 6" gain Hatred (its D6 S3 hits per round are not wired: no end-of-round hook)
  stat: (g, u, ctx) => attunedStat(g, u, ctx.stat), // p.33 Attuned to Magic table (Ebbing Zephyr, Energising Breeze, Invigorating Winds)
  enemyAura: (g, u) => frostheartAura(g, u), // p.33 Frost Phoenix: enemies in base contact -1 Strength
  turnStart: g => mathlannPrayers(g), // p.16 Prayers of Tidelord
  turnEnd: g => phoenixCounters(g), // p.33 Phoenix Reborn
  unitDestroyed: (g, u) => phoenixFell(g, u), // p.33 Phoenix Reborn
  toHitShotAgainst: (g, u) => (prayerOn(g, u, 'The Writhing Mists') ? -1 : 0), // p.16 The Writhing Mists: missile attacks at the unit -1 To Hit
  fieldUnit: (g, u) => { makeFrostheart(u); if (has(u, 'Fiery Breath') && !/fiery breath/i.test(u.equipmentText || '')) u.equipmentText = [u.equipmentText, 'Fiery Breath (High Elves)'].filter(Boolean).join('\n') },
  rerollHit1: (g, u, ctx) => has(u, 'Martial Prowess') && !ctx.shooting, // p.3 Martial Prowess: close combat 1s to hit
  initiative: (g, u, ctx) => ((has(u, 'Swordmaster') || honour(u, 'bladelord')) && ctx.penalty < 0 ? -ctx.penalty : 0), // p.3 Swordmaster
  dispelModifier: (g, u) => (has(u, "Moonmaiden's Blessing") ? 1 : 0), // p.3 Moonmaiden's Blessing
  wards: (g, u, ctx) => {
    const out = []
    const e = elvenGraceWard(u, ctx); if (e) out.push(e)
    const s = swordmasterWard(u, ctx); if (s) out.push(s)
    if (/dragon armour/.test(gear(u))) out.push({ value: 6, source: 'Dragon Armour, Magical Ward (6+) (WAP High Elves p.3)' })
    // p.30 Witness to Destiny (Phoenix Guard) and p.37 Phoenix King (Seafaring King): a 4+ invulnerable save
    if (has(u, 'Witness to Destiny') || has(u, 'Phoenix King')) out.push({ value: 4, source: 'Invulnerable save 4+ (Witness to Destiny / Phoenix King, WAP High Elves p.30, p.37)' })
    // p.14 Curse of Firstking: from 1 Wound left, a 3+ invulnerable save for the rest of the battle
    if (has(u, 'Curse of Firstking') && (u.models || []).some(m => m.wounds === 1)) out.push({ value: 3, source: 'Curse of Firstking, 3+ invulnerable (WAP High Elves p.14)' })
    // p.33 Attuned to Magic (Fire Phoenix): Magical Ward (5+); the Winds-of-Magic table is not mechanical yet
    if (has(u, 'Attuned to Magic')) { const v = attunedWard(g, u); out.push({ value: v, source: `Attuned to Magic, Magical Ward (${v}+) (WAP High Elves p.33)` }) }
    // p.16 Armour of Tidelord: the Weaver and any unit they are with gain Magical Ward (6+) until the start of your next turn
    if (prayerOn(g, u, 'Armour of Tidelord')) out.push({ value: 6, source: 'Armour of Tidelord, Magical Ward (6+) (WAP High Elves p.16)' })
    // p.4 Shield of Magehold (lore attribute): cumulative Magical Ward (6+), one step better per successful High Magic cast (set in spellEffects.js onCastAttribute)
    const sap = (g?.effects || []).filter(e => e.kind === 'sapheryWard' && (e.unitId === u.id || (u.joined || []).some(j => j.id === e.unitId))).length
    if (sap) out.push({ value: Math.max(2, 7 - sap), source: `Shield of Magehold, Magical Ward (${Math.max(2, 7 - sap)}+) (WAP High Elves p.4)` })
    if (honour(u, 'anointed-of-sunfather')) out.push({ value: 4, source: 'Anointed of Sunfather (WAP High Elves p.5)' })
    return out
  },
  rulesOf: (g, u) => {
    const out = []
    if (/dragon armour/.test(gear(u)) || honour(u, 'blood-of-dragonpeaks')) out.push('Immunity (Flaming Attacks)') // p.3 Dragon Armour
    if (/lion cloak/.test(gear(u))) out.push('Lion Cloak') // p.3: Natural Armour (6+) vs missiles (damage.js lion cloak)
    if (has(u, 'Lion Coat')) out.push('Lion Cloak') // p.29 Lion Coat: Natural Armour (6+) against missiles
    if (has(u, 'Attuned to Magic')) out.push('Magical Attacks') // p.33
    if (has(u, 'Quicksilver Shot') || (u.joined || []).some(j => has(j, 'Quicksilver Shot'))) out.push('Quick Shot') // p.18 (Handmaiden and the Sisters she joins)
    const opts = [...(u.options || []), u.mountChoice || ''].map(o => (typeof o === 'string' ? o : o?.name || '')).join(' | ')
    if (/Shredding Talons/i.test(opts)) out.push('Armour Piercing (1)') // p.20, p.31 Shredding Talons
    if (/Swooping Strike/i.test(opts)) out.push('Devastating Charge') // p.20 Swooping Strike
    const H = { 'anointed-of-sunfather': ['Immunity (Psychology)'], bladelord: ['Killing Blow', 'Swordmaster'], 'blood-of-dragonpeaks': ['Devastating Charge'],
      'highwood-hunter': ['Forest Strider', 'Multiple Wounds (2)', 'Stubborn'], 'pure-of-heart': ['Immunity (Panic)'], 'shadow-stalker': ['Independent', 'Scouts', 'Sniper'] } // p.5
    for (const [k, r] of Object.entries(H)) if (honour(u, k)) out.push(...r)
    return out
  }
})
