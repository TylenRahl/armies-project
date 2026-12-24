// Grand Cathay army rules (WAP Grand Cathay v3.1, sources/text/grand-cathay.txt). Reaches the engine only through the registry (index.js).
// Mechanical now (registered hooks):
//   fieldUnit   -> the engine's Old World Cathay rules (src/rules/cathay.js) are renamed out of the way ('Cathay Old <name>') for
//                  Celestial Forged Armour, Will of the Dragons, Mastery of the Elemental Winds, Heavenly Beacon, Grand Strategist,
//                  so only the WAP versions below fire.
//   wards       -> Celestial Forged Armour p.3 (Magical Ward 6+); Warding Iron p.43 (Zhao Ming and his unit)
//   rerollWound -> Harmony p.3 (Yang in Harmony: natural 1s To Wound in close combat)
//   rerollPanic -> Will of the Dragons p.3; Beloved General p.45 (Panic half)
//   castModifier-> Mastery of the Elemental Winds p.3
//   leadership  -> Heavenly Beacon p.30 (+1 on Rally tests within 12"); Icon of the Great Cities p.37 (+1 within 12" of a War Drum)
//   rulesOf     -> Grand General p.45 and Harmony of Stone & Steel p.14 (Disciplined); Impale p.17 and Ogre Charge p.31 (Mighty Blow (1) /
//                  Impact Hits (1) on the charge); War Drum p.37 Disdain (Immunity (Psychology), Fight in Extra Ranks (1));
//                  Tactician p.15 Inspired Assault (Devastating Charge); Martial Arts p.27 / p.49 styles' rules; Grandmaster p.49 (Stubborn);
//                  Guan Fei p.46 (Cold-blooded); Jade/Jet/Granite/Obsidian/Warpstone p.41 rules; Disdain of the Dragons
//   phaseStart/phaseEnd -> Martial Arts Fighting Styles p.27 / p.49 (a style is picked each round of combat, never the same twice running)
// Pure functions written and tested but NOT wired (no hook point exists): see 'NEEDS HOOK' at the end of the file.
import { registerArmy } from './index.js'
import { d3, d6 } from '../dice.js'
import { say } from '../game.js'
import { distanceBetween } from '../units.js'
import { unitStrength } from '../troops.js'
import { leadershipTest } from '../leadership.js'

const SLUG = 'grand-cathay'
const OLD = n => `Cathay Old ${n}`
const RENAMED = ['Celestial Forged Armour', 'Will of the Dragons', 'Mastery of the Elemental Winds', 'Heavenly Beacon', 'Grand Strategist']
const norm = s => String(s).replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
const names = u => [...(u?.special || [])].map(norm)
const has = (u, n) => { const l = n.toLowerCase(); return names(u).some(r => { r = r.toLowerCase(); return r === l || r === OLD(n).toLowerCase() || r.startsWith(l + ' (') }) }
const live = c => !!c && !c.status?.removed && !c.status?.fleeing && (c.models || []).some(m => m.wounds > 0)
const withJoined = u => [u, ...(u?.joined || []).filter(live)]
const mineIn = (g, u) => (g?.units || []).filter(c => c !== u && c.side === u.side && c.placed !== false && live(c))
const near = (a, b, r) => distanceBetween(a, b) <= r
const turnKey = g => `${g?.round}:${g?.active}`
const isYin = u => has(u, 'Yin') || has(u, 'Yin/Yang') || has(u, 'Yin/ Yang')
const isYang = u => has(u, 'Yang') || has(u, 'Yin/Yang') || has(u, 'Yin/ Yang')
const either = u => isYin(u) || isYang(u)
const ldOf = u => Math.max(0, ...(u.models || []).filter(m => m.wounds > 0).map(m => m.profile.Ld ?? 0))

// p.3 (Celestial Forged Armour): a Magical Ward (6+). p.43 Warding Iron: Zhao Ming and any unit joined by him gain a Magical Ward (6+).
export const forgedWard = u => (has(u, 'Celestial Forged Armour') ? [{ value: 6, source: 'Celestial Forged Armour, Magical Ward (6+) (WAP Grand Cathay p.3)' }] : [])
export const wardingIron = u => (withJoined(u).some(c => has(c, 'Warding Iron')) ? [{ value: 6, source: 'Warding Iron, Magical Ward (6+) (WAP Grand Cathay p.43)' }] : [])

// p.3 (Harmony): Yin unit within 3" of non-fleeing Yang units with combined Unit Strength 5+ is in Harmony; Yang likewise by Yin.
// A Yin/Yang unit counts as either. Yang in Harmony: re-roll 1s To Wound in close combat; Yin in Harmony: re-roll 1s To Hit with missiles.
export function inHarmony (game, u, kind) { // kind 'yin' | 'yang': which category of u is being checked
  if (kind === 'yin' ? !isYin(u) : !isYang(u)) return false
  const partner = kind === 'yin' ? isYang : isYin
  const us = mineIn(game, u).filter(c => partner(c) && near(u, c, 3)).reduce((a, c) => a + unitStrength(c), 0)
  return us >= 5
}
export const yangReroll = (game, u) => inHarmony(game, u, 'yang')
export const yinMissileReroll = (game, u) => inHarmony(game, u, 'yin') // wired: shooting.js asks rerollHit1 with shooting:true (see the end of this file)

// p.3 (Mastery of the Elemental Winds): +1 casting bonus if another friendly non-fleeing model with it is within 12".
export const masteryBonus = (game, u) => (has(u, 'Mastery of the Elemental Winds') && mineIn(game, u).some(c => has(c, 'Mastery of the Elemental Winds') && near(u, c, 12)) ? 1 : 0)

// p.3 (Will of the Dragons): re-roll a failed Panic test caused by friends breaking/destroyed within 6" or fleeing through. why = the engine's text.
export const willText = why => /destroyed|wiped|fled|flee|broke|break|falls? back|fell back/i.test(why || '')
export const willReroll = (u, why) => has(u, 'Will of the Dragons') && willText(why)
// p.45 (Beloved General): friendly Yin/Yang units within 12" of Hua Gongzhu may re-roll failed Panic and Rally tests.
export const belovedGeneral = (game, u) => either(u) && mineIn(game, u).concat(withJoined(u)).some(c => has(c, 'Beloved General') && (c === u || near(u, c, 12)))

// p.30 (Heavenly Beacon): +1 Leadership on Rally tests for friendly units within 12" of the model (not itself fleeing).
export const beaconBonus = (game, u, kind) => (kind === 'rally' && mineIn(game, u).some(c => has(c, 'Heavenly Beacon') && near(u, c, 12)) ? 1 : 0)
// p.37 (Icon of the Great Cities): +1 Leadership to all friendly units within 12" of one or more Zhangu War Drums.
export const iconBonus = (game, u) => (mineIn(game, u).concat(withJoined(u)).some(c => has(c, 'Icon of the Great Cities') && (c === u || near(u, c, 12))) ? 1 : 0)

// p.37 (War Drum): at the start of your Shooting phase pick one for all units within 12": 'disdain' (Fight in Extra Ranks (1) and
// Immunity (Psychology)) or 'bastion' (+1 armour save: NEEDS HOOK, 'save' is not called). Lasts until your next Shooting phase.
export function setWarDrum (game, drum, choice) {
  if (!has(drum, 'War Drum')) return false
  for (const u of [drum, ...mineIn(game, drum)]) if (u === drum || near(u, drum, 12)) u.status.warDrum = choice === 'bastion' ? 'bastion' : 'disdain'
  say(game, 'good', `${drum.name}: War Drum - ${choice === 'bastion' ? 'Bastion of the Great Cities (+1 armour saves)' : 'Disdain of the Dragon Emperor (Fight in Extra Ranks (1), Immunity (Psychology))'} for friends within 12" (WAP Grand Cathay p.37).`)
  return true
}

// p.14 (Harmony of Stone & Steel / Bastion's Defenders) and p.45 (Grand General): Disciplined.
const disciplined = (game, u) => withJoined(u).some(c => has(c, 'Harmony of Stone & Steel')) ||
  (either(u) && mineIn(game, u).concat(withJoined(u)).some(c => has(c, 'Grand General') && (c === u || near(u, c, 12))))
// p.14 (Bastion's Defenders): a unit joined by a Gate Master cannot be Disrupted, gives no flank/rear bonus, keeps Parry (pure query).
export const bastionDefenders = u => withJoined(u).some(c => has(c, "Bastion's Defenders"))

// p.15 (Tactician): at the start of your turn, a friendly Human Yin/Yang unit within 12" (18" for Zhuge Yi, who may use all three) may get one
// bonus by passing a Leadership test, until your next turn. The book does not say whose Leadership: the target unit's is used.
export const TACTICIAN_BONUSES = { assault: 'Inspired Assault (Devastating Charge)', defence: 'Inspired Defence (frontal chargers are disordered)', marksmanship: 'Inspired Marksmanship (ignore negative shooting modifiers)' }
export function tactician (game, mag, target, bonus) {
  if (!(has(mag, 'Tactician') || has(mag, 'Grand Strategist')) || !live(mag) || !TACTICIAN_BONUSES[bonus]) return null
  const range = has(mag, 'Grand Strategist') ? 18 : 12
  if (!either(target)) return null
  if (distanceBetween(mag, target) > range) return null
  const t = leadershipTest(game, target, { label: `${target.name} - Tactician (${bonus})`, kind: 'leadership' })
  say(game, 'roll', t.text)
  if (!t.passed) return { passed: false }
  const list = target.status.tactician?.key === turnKey(game) ? target.status.tactician : { bonuses: [] }
  target.status.tactician = list
  if (!has(mag, 'Grand Strategist')) list.bonuses = [] // a unit benefits from only one bonus at a time (Zhuge Yi's lifts that for the army, p.48)
  if (!list.bonuses.includes(bonus)) list.bonuses.push(bonus)
  list.key = turnKey(game)
  say(game, 'good', `${target.name}: ${TACTICIAN_BONUSES[bonus]} (WAP Grand Cathay p.15).`)
  return { passed: true, bonuses: list.bonuses }
}
// lasts until the start of your next turn: the turnStart hook below clears it
const tacticianActive = (g, u) => u.status?.tactician?.bonuses || []

// p.17 (Impale) Mighty Blow (1) on the charge; p.31 (Ogre Charge) Impact Hits (1) on the charge (+ rank bonus to S and Steadfast rank: NEEDS HOOK).
export const impaleRules = u => (has(u, 'Impale') && u.status?.charged ? ['Mighty Blow (1)'] : [])
export const ogreChargeRules = u => (has(u, 'Ogre Charge') && u.status?.charged ? ['Impact Hits (1)'] : [])

// p.27 / p.49 (Martial Arts Fighting Styles): each round of combat one style, never the same in two consecutive turns of the engagement.
export const STYLES = {
  'Black Tiger': { monk: { attacks: 1 }, hero: { attacks: 'D3' } },
  'White Crane': { monk: { rules: ['Always Strikes First'] }, hero: { rules: ['Always Strikes First'], hit: 1 } },
  'Fanged Snake': { monk: { rules: ['Killing Blow'] }, hero: { rules: ['Heroic Killing Blow'] } },
  'Great Dragon': { monk: { strength: 1 }, hero: { strength: 2 } },
  'Praying Mantis': { monk: { rules: ['Dodge (5+)'] }, hero: { rules: ['Dodge (3+)'] } }
}
const styleUser = u => (has(u, 'Supreme Martial Arts Fighting Styles') ? 'hero' : has(u, 'Martial Arts Fighting Styles') ? 'monk' : null)
export function chooseStyle (game, u, style) {
  const kind = styleUser(u); if (!kind) return null
  const all = Object.keys(STYLES)
  if (!style) { const open = all.filter(s => s !== u.status.lastStyle); style = open[Math.floor((game.rng ? game.rng() : 0.5) * open.length)] }
  if (style === u.status.lastStyle || !STYLES[style]) return null
  clearStyle(u)
  const eff = STYLES[style][kind]
  u.status.style = style; u.status.lastStyle = style
  const mod = { A: 0, S: 0 }
  if (eff.attacks === 1) mod.A = 1
  if (eff.attacks === 'D3') mod.A = d3(game.rng)
  if (eff.strength) mod.S = eff.strength
  if (mod.A || mod.S) { u.status.styleMod = mod; for (const m of u.models) m.profile = { ...m.profile, A: (m.profile.A ?? 1) + mod.A, S: (m.profile.S ?? 3) + mod.S } }
  say(game, 'good', `${u.name}: Fighting Style ${style} (WAP Grand Cathay p.${kind === 'hero' ? 49 : 27}).`)
  return style
}
function clearStyle (u) {
  const mod = u.status?.styleMod
  if (mod) for (const m of u.models) m.profile = { ...m.profile, A: m.profile.A - mod.A, S: m.profile.S - mod.S }
  if (u.status) { u.status.styleMod = null; u.status.style = null }
}
// p.49 Cheng Long's White Crane +1 To Hit in close combat: NEEDS HOOK? toHit is called for combat, so it is wired below.

// p.46 (Guan Fei) and p.41 (Sentinels), p.40-41 and the like: rule grants.
export function grants (game, u) {
  const out = []
  const joined = withJoined(u)
  if (disciplined(game, u)) out.push('Disciplined') // p.14, p.45
  out.push(...impaleRules(u), ...ogreChargeRules(u))
  if (u.status?.warDrum === 'disdain') out.push('Fight in Extra Ranks (1)', 'Immunity (Psychology)') // p.37
  if (tacticianActive(game, u).includes('assault')) out.push('Devastating Charge') // p.15
  const st = u.status?.style && STYLES[u.status.style]?.[styleUser(u)]
  if (st?.rules) out.push(...st.rules) // p.27, p.49
  if (joined.some(c => has(c, 'Grandmaster')) && has(u, 'Martial Arts Fighting Styles')) out.push('Stubborn') // p.49
  if (u !== joined[0]) return out
  if (joined.some(c => has(c, 'Captain of the Celestial Dragon Guard'))) out.push('Cold-blooded') // p.46 (Guan Fei and his unit)
  if (has(u, 'Granite Sentinel')) out.push('Immunity (Multiple Wounds)', 'Natural Armour (6+)') // p.41
  if (has(u, 'Obsidian Sentinel')) out.push('Magic Resistance (2)') // p.41
  if (has(u, 'Warpstone Sentinel')) out.push('Magical Attacks') // p.41
  if (has(u, 'Eye of the Storm') && u.status?.dragonForm) out.push('Lightning Attacks') // p.42 (Miao Ying in Dragon Form)
  return out
}

// p.41 (Warpstone Sentinel): models in base contact with it suffer -1 Toughness (pure query; no stat hook is called yet).
export const warpstoneToughness = (game, u) => ((game?.units || []).some(c => c.side !== u.side && has(c, 'Warpstone Sentinel') && live(c) && distanceBetween(c, u) <= 0.1) ? -1 : 0)
// p.41 (Obsidian Sentinel): enemy Wizards within 12" suffer -1 to cast.
export const obsidianCastPenalty = (game, u) => ((game?.units || []).some(c => c.side !== u.side && has(c, 'Obsidian Sentinel') && live(c) && near(c, u, 12)) ? -1 : 0)
// p.42 (Disdain of the Dragons): enemies in base contact with Miao Ying suffer -1 To Hit? No: -1 Weapon Skill (pure query; no stat hook).
export const disdainWS = (game, u) => ((game?.units || []).some(c => c.side !== u.side && has(c, 'Disdain of the Dragons') && live(c) && distanceBetween(c, u) <= 0.1) ? -1 : 0)
// p.45 (Fuelled by Vengeance): each unsaved Wound gives Taoyan Hatred for the rest of the game (called by hand by whoever applies wounds).
export function fuelledByVengeance (game, u) {
  if (!has(u, 'Fuelled by Vengeance') || u.status.vengeance) return false
  u.status.vengeance = true; u.special.add('Hatred')
  say(game, 'bad', `${u.name}: Fuelled by Vengeance - Hatred for the rest of the game (WAP Grand Cathay p.46).`)
  return true
}
// p.45 (Amulet of the Emperor's Favour): the bearer and any unit they join count Unit Strength as double.
export const amuletStrength = (u, us) => (withJoined(u).some(c => (c.items || c.magicItems || []).some?.(i => /Emperor.s Favour/i.test(i?.name || i?.id || i))) ? us * 2 : us)
// p.40 (Moon Flare): D6 Strength 3 hits on an enemy overflown, as attacks against the rear, and -2 Movement until the next turn.
export const moonFlareHits = game => d6(game.rng)
// p.43 Burning Vambraces +1 Toughness / p.42 Vambraces of Yin -1 to enemy Strength: item effects, see needs hook.

registerArmy(SLUG, {
  // The Old World Cathay rules in cathay.js key on these names: rename them so only the WAP versions fire.
  fieldUnit: (g, u) => {
    for (const r of [...(u.special || [])]) {
      const n = norm(r)
      const m = RENAMED.find(x => n === x || n.startsWith(x + ' ('))
      if (m) { u.special.delete(r); u.special.add(OLD(n)) }
    }
  },
  wards: (g, u) => [...forgedWard(u), ...wardingIron(u)],
  rerollWound: (g, u) => yangReroll(g, u),
  rerollPanic: (g, u, ctx) => willReroll(u, ctx?.why) || (willText(ctx?.why) && belovedGeneral(g, u)),
  castModifier: (g, u) => masteryBonus(g, u),
  // p.41 Jade Lion: one Power Dice each Magic Phase; Jet Lion: one Dispel Dice
  magicPool: (g, u, ctx) => (g?.units || []).filter(c => c.army === SLUG && c.side === ctx?.side && live(c) && has(c, ctx?.kind === 'power' ? 'Jade Lion' : 'Jet Lion')).length,
  leadership: (g, u, ctx) => beaconBonus(g, u, ctx?.kind) + iconBonus(g, u),
  toHit: (g, u, ctx) => (!ctx?.shooting && u.status?.style === 'White Crane' && styleUser(u) === 'hero' ? 1 : 0), // p.49
  rulesOf: (g, u) => grants(g, u),
  turnStart: g => { for (const c of g.units || []) if (c.army === SLUG && c.side === g.active && c.status) c.status.tactician = null }, // p.15 lasts until the start of your next turn
  phaseStart: (g, u, ctx) => {
    if (ctx?.phase === 'shooting') for (const c of g.units || []) if (c.army === SLUG && c.side === g.active && c.status) c.status.warDrum = null // p.37 until your next Shooting phase
    if (ctx?.phase !== 'combat') return
    for (const c of g.units || []) if (c.army === SLUG && styleUser(c) && live(c) && c.status?.engaged) chooseStyle(g, c)
  },
  // p.45 Beloved General: Yin/Yang units within 12" of Hua Gongzhu re-roll failed Rally tests (Panic half is in rerollPanic)
  rallyReroll: (g, u) => belovedGeneral(g, u),
  // p.37 War Drum, Bastion of the Great Cities: +1 to armour saves for the units it was picked for
  save: (g, u, ctx) => (ctx?.kind === 'armour' && u.status?.warDrum === 'bastion' ? 1 : 0),
  // p.41 Warpstone Sentinel: models in base contact with one suffer -1 Toughness; p.42 Disdain of the Dragons: enemies in contact with Miao Ying -1 WS
  enemyAura: (g, u) => {
    const out = []
    const t = warpstoneToughness(g, u); if (t) out.push({ what: 'T', mod: t, source: 'Warpstone Sentinel (WAP Grand Cathay p.41)' })
    const w = disdainWS(g, u); if (w) out.push({ what: 'WS', mod: w, source: 'Disdain of the Dragons (WAP Grand Cathay p.42)' })
    return out
  },
  // p.41 Obsidian Sentinel: enemy Wizards within 12" suffer -1 casting
  castPenalty: (g, u, ctx) => obsidianCastPenalty(g, ctx?.caster || u),
  // p.31 Ogre Charge: Rank Bonus added to the Strength of the Impact Hits, and one more rank for Steadfast, on a charge turn
  impactStrength: (g, u, ctx) => (has(u, 'Ogre Charge') && u.status?.charged ? ctx?.rankBonus || 0 : 0),
  steadfastRank: (g, u) => has(u, 'Ogre Charge') && !!u.status?.charged,
  // p.43 The Burning Vambraces (Zhao Ming): +1 Toughness
  stat: (g, u, ctx) => (ctx?.stat === 'T' && u.entryId === 'zhao-ming' ? 1 : 0),
  phaseEnd: (g, u, ctx) => {
    if (ctx?.phase !== 'combat') return
    for (const c of g.units || []) if (c.army === SLUG && c.status?.style) { clearStyle(c); if (!c.status.engaged) c.status.lastStyle = null }
  }
})

// WIRED in the sweep: Beloved General Rally re-roll (rallyReroll), War Drum Bastion +1 armour (save), Warpstone Sentinel -1 T and Disdain of the Dragons -1 WS
// (enemyAura), Obsidian Sentinel (castPenalty), Ogre Charge Strength + Steadfast (impactStrength, steadfastRank), Burning Vambraces +1 T (stat, keyed on Zhao Ming's entry).
// NEEDS HOOK (pure functions above, no engine call point yet):
//  - Harmony (Yin): re-roll natural 1s To Hit with missile weapons (yinMissileReroll): rerollHit1 is called by combat.js only, not shooting.js.
//  - Tower Shield +3 vs missiles to the front: 'save' has no missile / arc in its ctx and adds only to an existing save.
//  - Vambraces of Yin -1 to enemy Strength against the bearer (enemyAura hits every attack of the enemy unit, not only those at the bearer).
//  - Tactician Inspired Defence / Marksmanship (tactician): no hook on charge disorder or shooting modifiers (Assault is wired through rulesOf).
//  - Bastion's Defenders (bastionDefenders): no hook on flank/rear charges, Disrupted or supporting attacks.
//  - Celestial Blade (+1 To Wound, Parry 6+), Duellist/Ultimate Verdict/Emperor's Executioner (challenge-only re-rolls and Killing Blow): toWound has no weapon or challenge.
//  - Fuelled by Vengeance (fuelledByVengeance): no hook after an unsaved Wound (modelsSlain only reports removed models).
//  - Moon Flare, Sky Bombs, Fire Lance, Bastion Rocket, Grand Cannon, Sky-junk rocket salvo, Eyes of the Empress, Guqin, Phoenix Feather Fan, Trickster,
//    Transformation of the Dragon, Wu Xing compass bound spells: unit-specific actions, still logged text for the players.
//  - Amulet of the Emperor's Favour (amuletStrength): no Unit Strength hook.

// WAP Grand Cathay p.3 (Harmony): Yin in Harmony re-roll natural 1s To Hit with missiles: shooting.js now asks rerollHit1 with shooting:true.
registerArmy(SLUG, {
  rerollHit1: (g, u, ctx) => !!ctx?.shooting && yinMissileReroll(g, u)
})
