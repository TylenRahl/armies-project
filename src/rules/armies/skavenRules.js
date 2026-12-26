// Ratmen rules that ride the registry's combat hooks (WAP Ratmen, sources/text/ratmen.txt): Plague Censer (p.3), Foul Ichor (Brood Horror),
// Hell Pit Abomination Special Close Combat Attacks (p.41), Smoke Bombs (p.3). Dice through game.rng, every roll said. Registered here.
import { registerArmy } from './index.js'
import { say } from '../game.js'
import { d6, rollDice } from '../dice.js'
import { applyWounds, disengageAll, saveFor } from '../damage.js'
import { spellHits } from '../spells.js'
import { fleeFrom } from '../charge.js'
import { targetToughness } from '../shooting.js'

const liveModels = u => (u?.models || []).filter(m => m.wounds > 0).length
const entry = u => u?.entryId || ''
const contacts = (game, u) => (game.units || []).filter(o => o !== u && !o.status?.removed && (u.engagedWith?.[o.id] || o.engagedWith?.[u.id]))
const isPestilens = u => /plague|pestilens|plague[ -]lord|plague[ -]prophet|blood[ -]plague/.test(entry(u)) || [...(u?.special || [])].includes('Clan Pestilens') || (u?.troopType || []).join(' ').includes('Clan Pestilens')
const hasCenser = u => /plague censer/i.test(u.equipmentText || '') || (u.items || []).includes('the-fumigatous')

// WAP Ratmen p.3 (Plague Censer): at the start of each round of close combat, enemy models in base contact with a censer bearer, and the
// bearers themselves, pass a Toughness test (D6 over T fails; Clan Pestilens +1 T) or take a Wound ignoring armour. The Fumigatous (p.? magic
// items) adds +1 to the roll. Models in contact are estimated as two per bearer (the engine has no per-model contact list).
export function censerTests (game, u, foe, { bearers, fumigatous, models = null, label = 'Plague Censer', page = 'WAP Ratmen p.3' }) {
  // (models: how many enemy models take the test — the Censer Mace's "all enemy models in base contact", combat.js)
  const n = foe === u ? bearers : models != null ? Math.min(liveModels(foe), models) : Math.min(liveModels(foe), bearers * 2)
  if (!n) return 0
  // (WAP Ratmen p.3, Gas Mask: +2 for a Toughness test forced by a weapon or Magic Item of this army book)
  const mask = /gas mask/i.test(`${foe.equipmentText || ''} ${foe.equipment || ''} ${(foe.options || []).join(' ')}`) ? 2 : 0
  const T = targetToughness(foe) + (isPestilens(foe) ? 1 : 0) + mask
  const dice = rollDice(game.rng, n)
  const fails = dice.filter(r => r !== 1 && (r === 6 || r + (fumigatous ? 1 : 0) > T)).length
  say(game, 'roll', `${u.name} ${label} vs ${foe.name}: ${n} Toughness test${n === 1 ? '' : 's'} (T${T}${mask ? ', gas mask +2' : ''}) D6 [${dice.join(' ')}] - ${fails} failed, each a Wound ignoring armour (${page}).`)
  if (!fails) return 0
  // Ignores Armour Saves and Magical Attacks: a Ward save is still taken (WAP Rulebook p.46)
  const sv = saveFor(foe, { magical: true, autoHit: true })
  let wounds = fails
  if (sv.ward && !sv.noWards) {
    const ws = rollDice(game.rng, fails)
    const saved = ws.filter(d => d >= sv.ward).length
    say(game, 'roll', `${foe.name}: Ward save ${sv.ward}+ (${sv.wardText}) against ${fails} ${label} wound${fails === 1 ? '' : 's'}: [${ws.join(' ')}] - ${saved} saved.`)
    wounds -= saved
  }
  if (wounds) applyWounds(game, foe, wounds, label)
  return wounds
}

// WAP Ratmen p.41 Hell Pit Abomination, Close Combat Attacks chart: 1-2 Feed, 3-4 Flailing Fists (A = 2D6), 5-6 Avalanche of Flesh (A = D6).
export function hellPitChart (game, u) {
  const roll = d6(game.rng)
  const name = roll <= 2 ? 'Feed' : roll <= 4 ? 'Flailing Fists' : 'Avalanche of Flesh'
  u.status.hpChart = { roll, name, tested: {} }
  for (const m of u.models) m.profile = { ...m.profile, A: roll <= 2 ? 0 : roll <= 4 ? '2D6' : 'D6' }
  say(game, 'roll', `${u.name} Close Combat Attacks chart: D6 = ${roll} - ${name} (WAP Ratmen p.41).`)
  return name
}
const footprint = (u, foe) => Math.min(liveModels(foe), Math.max(1, Math.ceil((u.base?.w || 4) / (foe.base?.w || 1))))

// WAP Ratmen p.3 (Smoke Bombs): a unit where all models have them may, at the end of a Close Combat phase it fought in, disengage by a
// flee move; the enemy cannot pursue and it rallies automatically in its next turn. The player declares it by calling useSmokeBombs
// (no UI button yet): it is resolved by phaseEnd.
export const hasSmoke = u => (u.options || []).some(o => /smoke bombs/i.test(o))
export function useSmokeBombs (game, u) {
  if (!hasSmoke(u) || !u.status.engaged) return false
  u.status.smokeDeclared = true; return true
}

registerArmy('ratmen', {
  combatStart: (game, u, ctx) => {
    if (hasCenser(u)) {
      const bearers = entry(u) === 'plague-censer-bearers' ? liveModels(u) : 1
      const fumigatous = (u.items || []).includes('the-fumigatous')
      for (const foe of (ctx.units || []).filter(o => o.side !== u.side && contacts(game, u).includes(o))) censerTests(game, u, foe, { bearers, fumigatous })
      censerTests(game, u, u, { bearers, fumigatous })
    }
    if (entry(u) === 'brood-horror') u.status.skContact = contacts(game, u).map(o => o.id)
    if ([...(u.special || [])].includes('Special Close Combat Attacks')) hellPitChart(game, u)
  },
  autoHits: (game, u, ctx) => {
    const c = u.status.hpChart
    if (!c || !ctx.foe) return []
    if (c.roll <= 2) return [{ label: 'Feed', weapon: 'Feed', models: footprint(u, ctx.foe), s: 6, ap: 0, rules: ['Multiple Wounds (D3)'] }]
    if (c.roll >= 5) {
      if (c.tested[ctx.foe.id] == null) {
        const I = ctx.foe.models[0]?.profile?.I ?? 3; const n = footprint(u, ctx.foe)
        const dice = rollDice(game.rng, n); const fails = dice.filter(r => r === 6 || (r !== 1 && r > I)).length
        c.tested[ctx.foe.id] = fails
        say(game, 'roll', `${u.name} Avalanche of Flesh: ${n} Initiative test${n === 1 ? '' : 's'} (I${I}) [${dice.join(' ')}] - ${fails} failed.`)
      }
      return c.tested[ctx.foe.id] ? [{ label: 'Avalanche of Flesh', weapon: 'Avalanche of Flesh', models: c.tested[ctx.foe.id], s: 6, ap: 0, rules: [] }] : []
    }
    return []
  },
  // WAP Ratmen Brood Horror (Foul Ichor): slain, every unit in base contact takes 2D6 Strength 2 hits as from shooting.
  unitDestroyed: (game, u) => {
    if (entry(u) !== 'brood-horror') return
    const ids = new Set([...contacts(game, u).map(o => o.id), ...(u.status.skContact || [])])
    const dice = rollDice(game.rng, 2); const n = dice[0] + dice[1]
    for (const o of game.units) if (ids.has(o.id) && o !== u && !o.status.removed) { say(game, 'roll', `${u.name} Foul Ichor: 2D6 = ${n} Strength 2 hits on ${o.name}.`); spellHits(game, o, n, 2, 0, { label: 'Foul Ichor: ' }) }
  },
  phaseEnd: (game, _u, ctx) => {
    if (ctx.phase !== 'combat') return
    for (const u of game.units) {
      if (!u.status.smokeDeclared) continue
      u.status.smokeDeclared = false
      const foe = contacts(game, u)[0]
      if (!foe || u.status.removed) continue
      say(game, 'h', `${u.name} throws smoke bombs and disengages (WAP Ratmen p.3): no pursuit, automatic rally next turn.`)
      disengageAll(game, u); fleeFrom(game, u, foe, { label: 'slips away in the smoke' })
      u.status.smokeRally = true
    }
  },
  subPhaseStart: (game, _u, ctx) => {
    if (ctx.phase !== 'movement' || ctx.sub !== 'compulsory') return
    for (const u of game.units) if (u.army === 'ratmen' && u.side === game.active && u.status.smokeRally && u.status.fleeing) {
      u.status.smokeRally = false; u.status.fleeing = false; u.status.rallied = true; u.status.countsAsMoved = true; u.status.rallyTurn = `${game.round}:${game.active}`
      say(game, 'good', `${u.name} rallies automatically (smoke bombs, WAP Ratmen p.3).`)
    }
  }
})
