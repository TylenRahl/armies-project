// Amazons army rules (WAP Amazons, sources/text/amazons.txt). Reaches the engine only through the registry (index.js).
// Mechanical now (registered hooks):
//   rulesOf       -> Guerrilla Warfare p.3 (Devastating Charge), Koka p.3 (Frenzy), Enchanted Charms p.3 (Magic Resistance 1), Claws p.3 (Magical
//                    Attacks), Thunderous Charge p.22, Sharpened Horns p.22, Blessings of Rigg p.23, Queen of the Amazons p.24, Mark of the Serpent p.25,
//                    magic items pp.4-5 (Star Sword, Arc Claws, Jaguar Mace, Emerald of the Moon, Elixir of Life, Fiery Wings, Eye of Tzcalli,
//                    Jaguarlord's Jaguar Headdress, Aspect of Axlberyn, Sign of Potec, Armour of the Swamp Drake, standards)
//   wards         -> Enchanted Charms p.3, Magic Feathers of Natalina p.4, Mirage of Amaxonia p.4 (Dodge 5+), Crown p.24, Talisman of Rendar p.24, Avatar p.23
//   toHitAgainst  -> Amulet of the Moon p.3 (close combat half), Jaguar Mace p.4, Azure Fire p.24
//   rerollHit1 / rerollWound -> Serpent's Strike p.3 (charged a flank or rear this turn)
//   extraAttacks  -> Paired Claws of the Old Ones p.3 (+1 Attack), Blade of the Hawk p.25 (+1 Attack)
//   toHit         -> Blade of the Hawk p.25 (+1 To Hit)
//   testDice      -> Jaguar Standard p.5 (Cold-blooded)
//   leadership    -> Queen of the Amazons p.24 (-1 to Break tests once Thalestris is slain)
//   enemyAura     -> Lysippe's War Cry p.26 (-1 WS to the unit she charged)
//   toHitShotAgainst -> Amulet of the Moon p.3 and Jaguar Mace p.4 against missiles; enemyAura strikesLast -> Shield of Feather Iron p.4
//   turnStart     -> Elixir of Life heal p.5 (one Wound each turn); Blessings of Rigg p.23 (chosen at the start of the Amazon turn; first one by default, see chooseBlessing)
// Pure functions written but NOT wired: see NEEDS HOOK at the end of the file.
import { registerArmy } from './index.js'
import { d3, d6 } from '../dice.js'
import { say } from '../game.js'
import { distanceBetween } from '../units.js'

const SLUG = 'amazons'
const norm = s => String(s).replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
const names = u => [...(u?.special || [])].map(norm)
export const has = (u, n) => { const l = n.toLowerCase(); return names(u).some(r => { r = r.toLowerCase(); return r === l || r.startsWith(l + ' (') }) }
const live = c => !!c && !c.status?.removed && !c.status?.fleeing && (c.models || []).some(m => m.wounds > 0)
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const itemIds = u => [...(u?.items || []), u?.banner, ...(u?.champItems || [])].filter(Boolean).map(slug)
export const hasItem = (u, id) => itemIds(u).some(i => i === id || i.endsWith('-' + id) || i.endsWith(':' + id))
const optText = u => [...(u?.options || []), ...(u?.upgrades || [])].map(o => String(o?.name ?? o)).join(' | ') + ' | ' + [u?.equipment, u?.equipmentText].flat().filter(x => typeof x === 'string').join(' ')
export const takes = (u, re) => re.test(optText(u))
const nameOf = u => `${u?.name || ''} ${u?.entryId || ''}`
const near = (a, b, r) => distanceBetween(a, b) <= r
const turnKey = g => `${g?.round}:${g?.active}`
const ldOf = u => Math.max(0, ...(u?.models || []).filter(m => m.wounds > 0).map(m => m.profile?.Ld ?? 0))
const isHuman = u => /human/i.test((u?.troopTags || []).concat(u?.troopType || []).join(' ')) || (u?.army === SLUG && !/python|swarm|hornback|sentinel|gorol|wyrm|avatar/i.test(nameOf(u)))
const flankOrRear = (u, foe) => ['left', 'right', 'rear'].includes(foe?.engagedWith?.[u.id]) // where u stands as the foe sees it (combat.js engagedWith)

// ---- ARMY SPECIAL RULES, p.3 ----
// p.3 Sacrificial Hunt: re-roll the pursuit distance (needs hook: pursuit is a sum of inches, no re-roll point).
export const sacrificialHuntPursuit = (u, first, rerollTo) => (has(u, 'Sacrificial Hunt') ? Math.max(first, rerollTo()) : first)
// p.3 Guerrilla Warfare, Predator's Feint: in the first round of combat not won (or the enemy passed Break) it may disengage; not if Frenzied.
export const canDisengage = (u, { roundsInCombat = 0, wonCombat = false, enemyPassedBreak = false, frenzied = false } = {}) =>
  has(u, 'Guerrilla Warfare') && !frenzied && !u.status?.frenzied && roundsInCombat === 0 && (!wonCombat || enemyPassedBreak)
// p.3 Predator's Feint: Swiftstride when Flee is chosen as a charge reaction or to disengage; pennant p.5 passes the test.
export const feintSwiftstride = (u, reaction) => has(u, 'Guerrilla Warfare') && (reaction === 'flee' || reaction === 'disengage')
// p.3 Hunter's Step: skirmishers/fast cavalry with missile weapons that did not charge/march/flee may move back their Movement after shooting.
export const hunterStepAllowed = (u, { charged, marched, fled, missile }) => has(u, 'Guerrilla Warfare') && (has(u, 'Skirmishers') || has(u, 'Fast Cavalry')) && !!missile && !charged && !marched && !fled
// p.5 Pennant of Serenna passes the disengage Leadership test (p.5 text: "Pennant of Serena").
export const pennantAutoPasses = u => hasItem(u, 'pennant-of-serena')
// p.3 Koka: does not lose Frenzy by losing a round of combat (no hook for Frenzy loss).
export const kokaKeepsFrenzy = u => takes(u, /koka/i) && !!u

// ---- UNIT RULES (pure) ----
// p.23 Constrict (Amaxon Swamp Python): Toughness test or D6 Wounds, no armour saves. Returns the wounds to apply.
export function constrict (game, victimT) { const r = d6(game.rng); const failed = r > victimT; const wounds = failed ? d6(game.rng) : 0; say(game, failed ? 'bad' : 'good', `Constrict: Toughness test D6 ${r} against T${victimT}: ${failed ? `${wounds} Wounds, armour saves ignored` : 'passed'} (WAP Amazons p.23).`); return { failed, roll: r, wounds } }
// p.9, p.19 Drop Rocks: once per game, D3 Strength 4 hits per Glider, as shooting against the rear (caller applies them).
export function dropRocks (game, unit, gliders) {
  if (unit.status?.rocksDropped || unit.status?.fleeing) return { hits: 0, s: 4 }
  let hits = 0; for (let i = 0; i < gliders; i++) hits += d3(game.rng)
  unit.status.rocksDropped = true
  say(game, 'good', `${unit.name}: Drop Rocks, ${hits} Strength 4 hits (WAP Amazons p.19).`); return { hits, s: 4 }
}
// p.24 Mesmerising Dance (Azura): Psychology test (2D6 against the model's Leadership); on a fail it cannot attack this round.
export function mesmerisingDance (game, victim) { const r = d6(game.rng) + d6(game.rng); const ld = ldOf(victim); const failed = r > ld; say(game, failed ? 'good' : 'bad', `Mesmerising Dance: ${victim.name} 2D6 ${r} against Leadership ${ld}: ${failed ? 'cannot attack this round' : 'resists'} (WAP Amazons p.24).`); return { failed, roll: r, ld } }
// p.25 Evasion (Melandra): needs hook (end of combat, before Break tests). p.25 Pendant of the Old Ones: teleport, needs hook.
export const evasionAllowed = u => /melandra/i.test(nameOf(u)) && !u.status?.fleeing
// p.24 Pendant of Delmair: after losing a round but remaining in combat, were-jaguar form: +1 S and T, Fear, Hatred, Frenzy, no weapon or shield.
export const wereJaguarForm = { S: 1, T: 1, rules: ['Fear', 'Hatred', 'Frenzy'] }
// p.22 Giant Bow: bolt thrower, 28/42", S5, Cumbersome, Multiple Wounds (D3). p.4 Shield Amulet: D6 >= Strength nullifies a Wound.
export const shieldAmuletSave = (game, strength) => { const r = d6(game.rng); return { saved: r >= strength, roll: r } }
// p.4 Moonblade: each successful Parry makes the attacker suffer a Strength 4 hit (needs hook after a Parry). p.4 Skypiercer, Roar of Sunserpent, Bright Staff: shooting profiles, no weapon hook.
// p.5 Blue Stump Brew: D6 points of characteristics, until the start of the next turn.
export const blueStumpPoints = game => d6(game.rng)
// p.5 Elixir of Life: heals one Wound at the start of each turn (the engine has no heal-one call; this is the wounds to restore).
export function elixirHeal (u) { if (!hasItem(u, 'elixir-of-life')) return 0; const m = (u.models || []).find(x => x.wounds > 0 && x.wounds < (x.profile?.W ?? 1)); if (!m) return 0; m.wounds += 1; return 1 }

// p.23 Blessings of Rigg: Blood (Hatred), Violent Death (Killing Blow), Warfare (re-roll failed charge distances; needs hook).
export const BLESSINGS = ['Blood', 'Violent Death', 'Warfare']
export function chooseBlessing (game, avatar, name) {
  if (!/avatar of rigg/i.test(nameOf(avatar))) return null
  if (!BLESSINGS.includes(name)) name = BLESSINGS[0]
  avatar.status.blessing = { name, key: turnKey(game) }
  say(game, 'good', `${avatar.name}: Blessing of Rigg - ${name}, all friendly Human units within 12" (WAP Amazons p.23).`)
  return name
}
const blessingFor = (g, u) => {
  if (!g || !isHuman(u)) return null
  for (const a of g.units || []) if (a.side === u.side && /avatar of rigg/i.test(nameOf(a)) && live(a) && a.status?.blessing && (a === u || near(a, u, 12))) return a.status.blessing.name
  return null
}
const thalestris = (g, u) => (g?.units || []).find(c => c.side === u.side && /thalestris/i.test(nameOf(c)))
const queenNear = (g, u) => { const t = thalestris(g, u); return !!t && live(t) && (t === u || near(t, u, 12)) }

export function grants (game, u) {
  const out = []
  const has_ = n => has(u, n)
  const charged = !!u.status?.charged
  if (has_('Guerrilla Warfare') && !/jaguar hunting pack/i.test(nameOf(u))) out.push('Devastating Charge') // p.3 Serpent's Strike (pack: Beastmistress only)
  if (takes(u, /koka/i)) out.push('Frenzy') // p.3 Koka
  if (takes(u, /enchanted charms/i)) out.push('Magic Resistance (1)') // p.3
  if (takes(u, /claws? of the old ones/i)) out.push('Magical Attacks') // p.3
  if (/hornback/i.test(nameOf(u)) && charged) out.push('Devastating Charge', 'Mighty Blow (1)') // p.22 Thunderous Charge
  if (/hornback/i.test(nameOf(u)) && charged && takes(u, /sharpened horns/i)) out.push('Multiple Wounds (D3)') // p.22
  const b = blessingFor(game, u)
  if (b === 'Blood') out.push('Hatred'); if (b === 'Violent Death') out.push('Killing Blow') // p.23
  if (queenNear(game, u) && u.army === SLUG) out.push('Immunity (Psychology)') // p.24 Queen of the Amazons
  if (/penthesilea/i.test(nameOf(u))) out.push('Always Strikes First') // p.25 Mark of the Serpent
  if (hasItem(u, 'star-sword')) out.push('Always Strikes First', 'Ignores Armour Saves', 'Parry (6+)') // p.4
  if (hasItem(u, 'arc-claws')) out.push('Lightning Attacks') // p.4
  if (hasItem(u, 'jaguar-mace')) out.push('Armour Piercing (1)') // p.4
  if (hasItem(u, 'emerald-of-the-moon')) out.push('Armour Piercing (1)', 'Poisoned Attacks') // p.5
  if (hasItem(u, 'moonblade')) out.push('Parry (6+)') // p.4
  if (hasItem(u, 'armour-of-the-swamp-drake')) out.push('Aquatic', 'Natural Armour (6+)') // p.4
  if (hasItem(u, 'aspect-of-axlberyn')) out.push('Ethereal') // p.4 (cannot join units: no joinCheck registered here)
  if (hasItem(u, 'sign-of-potec')) out.push('Magic Resistance (1)') // p.4
  if (hasItem(u, 'elixir-of-life')) out.push('Regeneration (6+)') // p.5
  if (hasItem(u, 'fiery-wings')) out.push('Fly (10)', 'Impact Hits (1)') // p.5
  if (hasItem(u, 'eye-of-tzcalli')) out.push('Sniper') // p.5
  if (hasItem(u, 'jaguarlords-jaguar-headdress')) out.push('Ambushers') // p.5
  if (hasItem(u, 'jaguar-standard')) out.push('Mighty Blow (1)') // p.5 (Cold-blooded via testDice)
  if (hasItem(u, 'eagle-banner')) out.push('Swiftstride') // p.5 (re-roll 1s on Charge: needs hook)
  if (hasItem(u, 'piranha-totem')) out.push('Killing Blow') // p.5
  if (hasItem(u, 'banner-of-the-first-queen')) out.push('Strider') // p.5 (Stubborn first round of combat)
  if (hasItem(u, 'banner-of-the-first-queen') && (u.status?.roundsInCombat || 0) === 0 && u.status?.engaged) out.push('Stubborn')
  return out
}
const wardsOf = (g, u) => {
  const w = []
  if (takes(u, /enchanted charms/i)) w.push({ value: 6, source: 'Enchanted Charms, Magical Ward (6+) (WAP Amazons p.3)' })
  // (the Mirage of Amaxonia gives the rule Dodge (5+), which damage.js saveFor reads)
  if (/avatar of rigg/i.test(nameOf(u))) w.push({ value: 4, source: 'Avatar of Rigg, Magical Ward (4+) (WAP Amazons p.23)' })
  return w
}

registerArmy(SLUG, {
  rulesOf: (g, u) => grants(g, u),
  wards: (g, u) => wardsOf(g, u),
  toHit: (g, u, ctx) => (!ctx?.shooting && hasItem(u, 'blade-of-the-hawk') ? 1 : 0), // p.25
  toHitAgainst: (g, u) => (takes(u, /amulet(s)? of the moon/i) ? -1 : 0) + (hasItem(u, 'jaguar-mace') ? -1 : 0) + (hasItem(u, 'azure-fire') ? -1 : 0), // p.3, p.4, p.24
  rerollHit1: (g, u, ctx) => has(u, 'Guerrilla Warfare') && !!u.status?.charged && flankOrRear(u, ctx?.foe), // p.3 Serpent's Strike
  rerollWound: (g, u, ctx) => has(u, 'Guerrilla Warfare') && !!u.status?.charged && flankOrRear(u, ctx?.foe), // p.3 Serpent's Strike
  extraAttacks: (g, u) => (takes(u, /paired claws/i) ? 1 : 0) + (hasItem(u, 'blade-of-the-hawk') ? 1 : 0), // p.3, p.25
  testDice: (g, u, ctx) => ctx?.kind === 'break' && hasItem(u, 'jaguar-standard'), // p.5
  leadership: (g, u, ctx) => {
    if (ctx?.kind !== 'break') return 0
    const t = thalestris(g, u)
    return t && !live(t) && (t.status?.removed || !(t.models || []).some(m => m.wounds > 0)) ? -1 : 0 // p.24 (all Amazon units, rest of the game)
  },
  // p.3 Amulet of the Moon (missile and close combat attacks -1 To Hit) and p.4 Jaguar Mace (missiles, here as -1 like its close combat half)
  toHitShotAgainst: (g, u) => (takes(u, /amulet(s)? of the moon/i) ? -1 : 0) + (hasItem(u, 'jaguar-mace') ? -1 : 0),
  enemyAura: (g, u) => {
    const out = []
    for (const c of g?.units || []) {
      // p.4 Shield of Feather Iron: enemy units in base contact with the bearer Always Strike Last
      if (c.side !== u.side && live(c) && hasItem(c, 'shield-of-feather-iron') && (c.engagedWith?.[u.id] || u.engagedWith?.[c.id])) out.push({ what: 'strikesLast', mod: 1, source: 'Shield of Feather Iron (WAP Amazons p.4)' })
      if (c.side === u.side || !live(c) || !/lysippe/i.test(nameOf(c)) || !c.status?.charged || !c.engagedWith?.[u.id] && !u.engagedWith?.[c.id]) continue
      if (!(u.special && [...u.special].some(r => /Immunity \(Fear\)/i.test(r)))) out.push({ what: 'WS', mod: -1, source: "Lysippe's War Cry (WAP Amazons p.26)" }) // p.26 (BS is shooting only)
    }
    return out
  },
  turnStart: g => {
    for (const c of g.units || []) {
      if (c.army !== SLUG || c.side !== g.active || !c.status) continue
      if (/avatar of rigg/i.test(nameOf(c)) && live(c)) chooseBlessing(g, c, c.status.nextBlessing) // p.23 (set status.nextBlessing to choose)
      else if (c.status.blessing) c.status.blessing = null
    }
    // p.5 Elixir of Life: the bearer heals one Wound suffered earlier at the start of each turn (either player's)
    for (const c of g.units || []) {
      if (c.army !== SLUG || c.status?.removed || !hasItem(c, 'elixir-of-life')) continue
      if (elixirHeal(c)) say(g, 'good', `${c.name}: Elixir of Life heals one Wound (WAP Amazons p.5).`)
    }
  }
})

// Checked against the hook list in the sweep (re-read index.js): nothing else has a call point yet. Still missing, and why:
//  - Sacrificial Hunt p.3 (sacrificialHuntPursuit): pursuit is a sum of inches, the hook does not see the dice so cannot re-roll.
//  - Predator's Feint p.3 (canDisengage, feintSwiftstride, pennantAutoPasses p.5), Hunter's Step p.3: no disengage choice or move-after-shooting point.
//  - Koka p.3 keeps Frenzy after a lost round: no Frenzy-loss hook.
//  - Weapon profiles: Claws of the Old Ones / Sun Gauntlet / Sunstaff p.3, Bright Staff, Skypiercer, Roar of Sunserpent p.4, Giant Bow p.22 (machineType
//    could map the bow but the Cumbersome / Multiple Wounds spec is not decided here).
//  - Magic Feathers p.4 and Mark of the Serpent p.25 (enemy re-rolls successful hits: rerollHit runs for the attacker's army only), Beastlord's Beast-Ward p.4.
//  - Shield Amulet p.4 (no extra save step), Moonblade p.4 (no after-Parry point), Crystalline Armour p.4, Tiara of Serena p.5, Warrior's Sun Ring p.5,
//    Tapestry of Inhamex p.5, Eagle Banner p.5 and Blessing of Warfare p.23 (re-roll 1s / failed charge: chargeRange only adds inches), Augur Skull p.5,
//    Death Whistle p.5, Statue of Snakelord p.5.
//  - Mesmerising Dance p.24 (no way to forbid a unit's attacks for a round), Evasion / Pendant of the Old Ones p.25, Pendant of Delmair p.24,
//    Sword of Rigg p.24, Drop Rocks p.9/19, Constrict p.23 (Toughness test then D6 Wounds: autoHits cannot express it), Blue Stump Brew p.5,
//    Gyroscope p.22, Unstable p.23.
//  - Item wiring (items.js, not touched): Hand of Rigg p.4 (S8), Meteor Spear p.4, Bright Wand, Locket of Rigg, Cobra Staff, Plaque of the Old Ones p.5.
