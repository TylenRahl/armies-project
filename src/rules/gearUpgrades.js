// WHAT SOME ARMY BOOK UPGRADES DO in the battle (data/wap/upgradeEffects.js gives each its flag, with its page). Every
// roll goes to the log.
import { say, onTable } from './game.js'
import { d3, d6, rollDice } from './dice.js'
import { alive, isDead, distanceBetween, centre } from './units.js'
import { itemFlag } from './items.js'
import { applyWounds } from './damage.js'
import { spellHits, addEffect, statModFor } from './spells.js'
import { nearWood } from './woodelves.js'

const has = (u, f) => u && itemFlag(u, f, { personal: true })
const live = u => u && !u.status.removed && !isDead(u)
const turn = game => `${game.round}:${game.active}`
const val = (u, k) => alive(u)[0]?.profile?.[k] ?? 3
const s2 = n => (n === 1 ? '' : 's')

// WAP Albion (Leechloam): +1 Strength for the turn when a spell of the Lore of Life is cast within 12"
export function leechloam (game, caster, spell, success) {
  if (!success || spell.lore !== 'life') return
  for (const o of onTable(game)) {
    if (!has(o, 'leechloam') || o.status.leech === turn(game) || distanceBetween(o, caster) > 12) continue
    o.status.leech = turn(game)
    addEffect(game, { kind: 'itemStat', side: o.side, unitId: o.id, until: 'endOfTurn', revert: statModFor(game, o, ['S'], 1) })
    say(game, 'good', `${o.name}'s Leechloam: +1 Strength this turn.`)
  }
}

// WAP Bretonnia (the Wall Warden): one re-roll a game
export function wardenUse (game, u, flag, what) {
  if (!has(u, flag) || u.status.wardenSpent) return false
  u.status.wardenSpent = true
  say(game, 'roll', `${u.name}'s Wall Warden: ${what} (once a game).`)
  return true
}

// WAP Skaven (the Warpseer's Scry-orb), once a game: the small template scatters D3"; every model touched tests Initiative or
// is destroyed, no saves. The Warpseer's Ward save goes with it.
export function scryOrb (game, u, t) {
  const drift = d3(game.rng); const a = game.rng() * Math.PI * 2
  const c = centre(t); const at = { x: c.x + Math.cos(a) * drift, y: c.y + Math.sin(a) * drift }
  say(game, 'roll', `The Scry-orb is thrown and scatters D3 = ${drift}".`)
  for (const o of onTable(game)) {
    const p = centre(o)
    if (o === u || Math.hypot(p.x - at.x, p.y - at.y) > 1.5 + (o.base?.w || 1) / 2) continue
    const touched = Math.min(alive(o).length, 5)
    const I = val(o, 'I')
    const dice = rollDice(game.rng, touched)
    const failed = dice.filter(d => d !== 1 && (d === 6 || d > I)).length
    say(game, 'roll', `${o.name}: ${touched} model${s2(touched)} test Initiative ${I} [${dice.join(' ')}] — ${failed} destroyed.`)
    if (failed) applyWounds(game, o, alive(o).slice(0, failed).reduce((n, m) => n + m.wounds, 0), 'the Scry-orb, no saves')
  }
  u.upgradeRanged = (u.upgradeRanged || []).filter(w => w.key !== 'upgrade:scry-orb')
  u.special.delete('Magical Ward (6+)')
  u.kit = null
}

// Upgrades used at the start of a round of close combat. Returns the Wounds caused.
export async function upgradeRoundStart (game, x, foes, ask) {
  let wounds = 0
  // WAP Daemons p.45 (Daemonbone Claw): every Attack given up for one at Strength 10, Multiple Wounds (D6)
  if (has(x, 'clawStrike') && foes.length && ask && await ask(`${x.name}: give up its Attacks for one blow of the Daemonbone Claw (Strength 10, D6 Wounds)?`, [['Attack normally', false], ['Daemonbone Claw', true]], { side: x.side })) {
    x.status.noAttacksTurn = turn(game)
    const o = foes[0]
    const need = val(x, 'WS') > val(o, 'WS') ? 3 : val(o, 'WS') > 2 * val(x, 'WS') ? 5 : 4
    const d = d6(game.rng)
    say(game, 'roll', `Daemonbone Claw: ${d}, needs ${need}+.`)
    if (d >= need) wounds += spellHits(game, o, 1, 10, 0, { multipleWounds: 'D6', label: 'Daemonbone Claw: ' }) || 0
  }
  // WAP Chaos Dwarfs p.35 (Overdrive Switch): D3 more Attacks this round, each natural 1 To Hit a Strength 6 hit on itself
  if (has(x, 'overdrive') && ask && await ask(`${x.name}: use the Overdrive Switch (+D3 Attacks, but each 1 To Hit hurts it)?`, [['No', false], ['Overdrive', true]], { side: x.side })) {
    const k = d3(game.rng)
    x.status.overdrive = turn(game)
    addEffect(game, { kind: 'itemStat', side: x.side, unitId: x.id, until: 'endOfTurn', revert: statModFor(game, x, ['A'], k) })
    say(game, 'good', `Overdrive: ${x.name} gains D3 = ${k} Attack${s2(k)}.`)
  }
  // WAP High Elves p.33 (Omen of Sacrifice): Elves within 6" of it (and fighting) take D6 Strength 3 hits each round
  if (has(x, 'omenSacrifice')) {
    for (const o of onTable(game).filter(o => o.side === x.side && o.status.engaged && /elves/.test(o.army) && distanceBetween(o, x) <= 6)) {
      const n = d6(game.rng)
      say(game, 'roll', `Omen of Sacrifice: ${o.name} suffers D6 = ${n} Strength 3 hit${s2(n)}.`)
      spellHits(game, o, n, 3, 0, { label: 'Omen of Sacrifice: ' })
    }
  }
  return wounds
}
export function overdriveBurn (game, a, g, dice) {
  if (g.isMount || a.status.overdrive !== turn(game)) return
  const ones = (dice || []).filter(d => d === 1).length
  if (!ones) return
  say(game, 'bad', `Overdrive: ${ones} natural 1${s2(ones)} — ${a.name} suffers ${ones} Strength 6 hit${s2(ones)}.`)
  spellHits(game, a, ones, 6, 0, { label: 'Overdrive: ' })
}

// A unit that has just been charged: its stakes (WAP Bretonnia p.20) and its traps (WAP Wood Elves).
export function chargedUpgrades (game, charger, target, arc = 'front') {
  const front = arc === 'front'
  if (has(target, 'stakes') && front && !target.status.moved) {
    if (!/^Infantry|Swarm/.test((charger.troopType || []).join(' '))) {
      const n = d6(game.rng)
      say(game, 'roll', `Defensive Stakes: ${charger.name} charges onto them, D6 = ${n} Strength 4 hit${s2(n)}.`)
      spellHits(game, charger, n, 4, 0, { label: 'Defensive Stakes: ' })
    }
  }
  if (has(target, 'traps') && live(charger) && nearWood(game, target, 0.5)) {
    const d = d6(game.rng)
    if (d <= 2) { const n = d6(game.rng); say(game, 'roll', `Traps (D6 = ${d}), spikes: ${charger.name} suffers D6 = ${n} Strength 3 hits.`); spellHits(game, charger, n, 3, 0, { label: 'Spikes: ' }) }
    else if (d === 3) { say(game, 'roll', `Traps (D6 = ${d}), snares: ${charger.name} is slowed (its charge has already landed).`) }
    else if (d === 4) { const k = d3(game.rng); say(game, 'roll', `Traps (D6 = ${d}), nets: D3 = ${k} models of ${charger.name} lose an Attack.`); charger.status.attacksDrained = { key: turn(game), n: k } }
    else if (d === 5) { const n = alive(charger).length; const fails = rollDice(game.rng, n).filter(r => r === 1).length; say(game, 'roll', `Traps (D6 = ${d}), a camouflaged pit: ${fails} of ${n} models fall in.`); if (fails) applyWounds(game, charger, fails, 'a camouflaged pit') }
    else { say(game, 'roll', `Traps (D6 = ${d}), the Impaler: a bolt strikes ${charger.name}.`); spellHits(game, charger, 1, 6, 1, { multipleWounds: 'D3', label: 'Impaler: ' }) }
  }
}
