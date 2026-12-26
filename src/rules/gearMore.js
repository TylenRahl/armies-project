import { membersRoundStart } from './gearUnits.js'
import { chargedUpgrades, upgradeRoundStart } from './gearUpgrades.js'
// MORE OF THE SPECIAL CHARACTERS' OWN GEAR (their army books; each entry in the data cites its page): lasting curses,
// items used at the start of a turn or a round of combat, and rules about being targeted or dying. Every roll goes to the log.
import { say, onTable } from './game.js'
import { d3, d6, rollDice } from './dice.js'
import { alive, isDead, distanceBetween, centre, modelSlots } from './units.js'
import { hostOf, joinedOf } from './joining.js'
import { itemFlag, itemName, itemWith, spendItem } from './items.js'
import { applyWounds } from './damage.js'
import { spellHits, addEffect, statModFor, flagFor } from './spells.js'
import { LORES } from '../data/wap/lores.js'

const flagOf = (u, f) => u && itemFlag(u, f, { personal: true })
const nameOf = (u, f) => itemName(itemWith(u, f))
const s2 = n => (n === 1 ? '' : 's')
const turn = game => `${game.round}:${game.active}`
const live = u => u && !u.status.removed && !isDead(u)
const val = (u, k) => alive(u)[0]?.profile?.[k] ?? 3
const failsTest = (game, v) => { const d = d6(game.rng); return { d, failed: d !== 1 && (d === 6 || d > v) } }
const ldTest = (game, u, why) => { const d = rollDice(game.rng, 2); const ld = Math.max(0, ...alive(u).map(m => m.profile?.Ld ?? 0)); const ok = d[0] + d[1] <= ld; say(game, 'roll', `${why}: ${u.name} tests Leadership: ${d.join('+')} against ${ld} — ${ok ? 'passed' : 'failed'}.`); return ok }

// ---- lasting curses ----
// u.status.curses = [{ test: 'T' | 'S', wounds: 1 | 'D3', when: 'movement' | 'magic' | 'own-turn', side, from }]
export function curse (game, u, c) {
  const list = u.status.curses || []
  if (list.some(x => x.from === c.from)) return
  u.status.curses = [...list, c]
  say(game, 'bad', `${u.name} is cursed by ${c.from}.`)
}
// At the start of a turn (turn.js): every Movement phase, the curser's own Magic phase, or the victim's own turn.
export function curseTick (game) {
  for (const u of game.units.filter(x => live(x) && x.status.curses)) {
    for (const c of u.status.curses) {
      if (!live(u)) break
      if (c.when === 'magic' && c.side !== game.active) continue
      if (c.when === 'own-turn' && u.side !== game.active) continue
      const t = failsTest(game, val(u, c.test))
      const n = t.failed ? (c.wounds === 'D3' ? d3(game.rng) : c.wounds) : 0
      say(game, 'roll', `${c.from}: ${u.name} tests ${c.test === 'S' ? 'Strength' : 'Toughness'} ${val(u, c.test)}: ${t.d} — ${t.failed ? `failed, ${n} Wound${s2(n)} with no saves` : 'passed'}.`)
      if (n) applyWounds(game, u, n, `${c.from}, no saves`)
    }
  }
}
// After an unsaved Wound in close combat (combat.js): Da Moon Onna Stikk (WAP O&G p.76) and the Shinobi's poisons (WAP
// Nippon). `v` is the one model wounded (a character or a lone model).
export function onPoisonWound (game, a, v, wf) {
  if (!v || !live(v)) return
  if (wf.festers || flagOf(a, 'festers')) curse(game, v, { test: 'T', wounds: 1, when: 'movement', side: a.side, from: 'Da Moon Onna Stikk' })
  if (wf.spiderVenom) curse(game, v, { test: 'T', wounds: 1, when: 'own-turn', side: a.side, from: 'Spider Venom' })
  if (wf.snakeVenom && !v.status.snake) {
    v.status.snake = true
    statModFor(game, v, ['A'], -1, 0)
    v.special.add('Always Strikes Last')
    say(game, 'bad', `Snake Venom: ${v.name} loses an Attack and Always Strikes Last for the rest of the game.`)
  }
  if (wf.deathTouch) {
    const t = failsTest(game, val(v, 'T'))
    say(game, 'roll', `Fauntei Shi: ${v.name} tests Toughness ${val(v, 'T')}: ${t.d} — ${t.failed ? 'failed, every remaining Wound is lost' : 'passed'}.`)
    if (t.failed) applyWounds(game, v, alive(v).reduce((n, m) => n + m.wounds, 0), 'Fauntei Shi')
  }
}

// ---- at the start of a round of close combat (combat.js itemsAtRoundStart). Returns the Wounds caused. ----
export async function gearRoundStart (game, x, foes, ask, impact, contact) {
  let wounds = 0
  wounds += await upgradeRoundStart(game, x, foes, ask)
  membersRoundStart(game, x, foes)
  // WAP Dwarfs (the Axes of Slayer Hold, flag chargeContactHits): when he charges, an automatic hit on every model touching him
  if (flagOf(x, 'chargeContactHits') && x.status.charged && x.status.kadrinDone !== turn(game)) {
    x.status.kadrinDone = turn(game)
    for (const o of foes) { const n = contact(x, o); say(game, 'roll', `${x.name}'s ${nameOf(x, 'chargeContactHits')}: ${n} Impact Hit${s2(n)} on ${o.name}.`); wounds += impact(game, x, o, n, val(x, 'S'), 0, { label: nameOf(x, 'chargeContactHits') }) }
  }
  // WAP Amazons (Voodoo Dolls, flag voodoo): instead of attacking, mark a model touching her; each of her Magic phases it
  // tests Strength or loses D3 Wounds
  if (flagOf(x, 'voodoo') && ask) {
    const open = foes.filter(o => !(o.status.curses || []).some(c => c.from === 'the Voodoo Dolls'))
    const pick = open.length ? await ask(`${x.name}: use the Voodoo Dolls instead of attacking?`, [['Attack normally', null], ...open.map(o => [`Mark a model of ${o.name}`, o])], { side: x.side }) : null
    if (pick) {
      x.status.noAttacksTurn = turn(game)
      const d = d6(game.rng); const need = val(x, 'WS') > val(pick, 'WS') ? 3 : val(pick, 'WS') > 2 * val(x, 'WS') ? 5 : 4
      say(game, 'roll', `${x.name} reaches with the Voodoo Dolls: ${d}, needs ${need}+ — ${d >= need ? 'marked' : 'missed'}.`)
      if (d >= need) curse(game, pick, { test: 'S', wounds: 'D3', when: 'magic', side: x.side, from: 'the Voodoo Dolls' })
    }
  }
  // WAP Araby (the Serpent Staff, flag serpent): an enemy model touching him tests Leadership or fights its own side
  if (flagOf(x, 'serpent') && foes.length) {
    const o = foes[0]
    if (!ldTest(game, o, `${x.name}'s ${nameOf(x, 'serpent')}`)) {
      const k = val(o, 'A')
      o.status.serpentLost = { key: turn(game), n: k }
      say(game, 'bad', `A model of ${o.name} turns on its own side with ${k} Attack${s2(k)}.`)
      impact(game, x, o, k, val(o, 'S'), 0, { label: nameOf(x, 'serpent') })
    }
  }
  // WAP Orcs & Goblins (the Dwarf Trinket, flag trinket), once a battle: one enemy model fighting him misses with everything
  if (flagOf(x, 'trinket') && foes.length && ask && await ask(`${x.name}: use the Dwarf Trinket now, so one enemy model misses him?`, [['Use it', true], ['Keep it', false]], { side: x.side })) {
    const o = foes[0]
    spendItem(x, itemWith(x, 'trinket'))
    o.status.serpentLost = { key: turn(game), n: val(o, 'A') }
    say(game, 'good', `The Dwarf Trinket: a model of ${o.name} misses with all its attacks.`)
  }
  // WAP Cathay (Fierce Dragon, flag dragonStrike): instead of attacking, one blow that goes through the ranks as a bolt
  if (flagOf(x, 'dragonStrike') && foes.length && ask && await ask(`${x.name}: make the Fierce Dragon's special attack instead of attacking normally?`, [['Attack normally', false], ['Special attack', true]], { side: x.side })) {
    x.status.noAttacksTurn = turn(game)
    const o = foes[0]
    const need = val(x, 'WS') > val(o, 'WS') ? 3 : val(o, 'WS') > 2 * val(x, 'WS') ? 5 : 4
    const d = d6(game.rng)
    say(game, 'roll', `Fierce Dragon: ${d}, needs ${need}+ — ${d >= need ? 'it strikes like a bolt' : 'it misses'}.`)
    // (rank by rank, Strength 6 falling by one, as long as each model hit is slain: WAP Rulebook p.68-69)
    if (d >= need) for (let S = 6; S > 0 && live(o); S--) { const before = alive(o).length; const had = alive(o).reduce((n, m) => n + m.wounds, 0); spellHits(game, o, 1, S, -1, { multipleWounds: 'D3', label: 'Fierce Dragon: ' }); wounds += had - alive(o).reduce((n, m) => n + m.wounds, 0); if (alive(o).length === before) break }
  }
  return wounds
}
// attacks a model loses this turn to the Serpent Staff or the Dwarf Trinket
export function takeSerpent (game, a, n) {
  const d = a.status.serpentLost
  if (!d || d.key !== turn(game) || !d.n) return 0
  const k = Math.min(d.n, n); d.n -= k
  return k
}

// ---- at the start of a turn (turn.js) ----
export function gearTurnStart (game) {
  curseTick(game)
  for (const u of game.units.filter(x => x.side === game.active && live(x))) {
    // WAP Beastmen (the Stolen Crowns): a Leadership test; passed, +2 Weapon Skill and +1 Strength until his next turn;
    // failed, he is a Level 1 Wizard with a spell of the Wild picked by a D3
    if (flagOf(u, 'stolenCrowns')) {
      if (ldTest(game, u, nameOf(u, 'stolenCrowns'))) {
        const r1 = statModFor(game, u, ['WS'], 2); const r2 = statModFor(game, u, ['S'], 1)
        addEffect(game, { kind: 'itemStat', side: u.side, unitId: u.id, until: 'nextStartOfTurn', revert: () => { r1(); r2() } })
        if (u.status.crownWizard) { u.wizard = null; u.special.delete('Level 1 Wizard'); delete u.status.crownWizard }
      } else {
        const list = Object.values(LORES).find(l => /wild/i.test(l.name))?.spells.filter(s => !s.signature) || []
        const d = d3(game.rng)
        const sp = list[(d - 1) % Math.max(1, list.length)]
        if (sp) {
          u.status.crownWizard = true
          u.special.add('Level 1 Wizard')
          u.wizard = { level: 1, lore: sp.lore, spells: [sp.id], castThisTurn: [], attempts: 0, channel: 0, rangeBonus: 0 }
          say(game, '', `${u.name} is a Level 1 Wizard this turn: D3 = ${d}, ${sp.name}.`)
        }
      }
    }
  }
}
// WAP Empire (Death's Timekeeper), at the end of her player's turn (turn.js): the re-roll unused this turn heals a Wound
export function gearTurnEnd (game) {
  for (const u of game.units.filter(x => x.side === game.active && live(x) && flagOf(x, 'healIfUnused') && x.status.rerollUsedTurn !== turn(game))) {
    const m = u.models.find(q => q.wounds > 0 && q.wounds < (q.startW || q.profile.W))
    if (m) { m.wounds += 1; say(game, 'good', `${u.name}'s ${nameOf(u, 'healIfUnused')}: the re-roll went unused, a Wound is regained.`) }
  }
}

// ---- one die of the bearer's re-rolled (flag rerollOne 'turn' | 'game') ----
// The Staff of Tomorrow, Death's Timekeeper, the Belt Buckle of Smithy, the Lucky Skullhelm: "re-roll a single dice of your
// choice". Used on the first failed save or failed casting dice it could help (the choice of die is made for the player).
export function useOneReroll (game, u, dice, ok) {
  const per = flagOf(u, 'rerollOne')
  if (!per) return null
  if (per === 'turn' ? u.status.rerollUsedTurn === turn(game) : u.status.rerollUsedGame) return null
  const i = dice.findIndex((d, k) => !ok(d, k))
  if (i < 0) return null
  if (per === 'turn') u.status.rerollUsedTurn = turn(game); else u.status.rerollUsedGame = true
  const was = dice[i]; dice[i] = d6(game.rng)
  return `${nameOf(u, 'rerollOne')}: a ${was} re-rolled to ${dice[i]}`
}

// ---- being targeted: the Cloak of Shadows ----
// WAP Ratmen p.52 (flag shadowCloak): enemies further than 12" cannot charge, shoot or cast at him; closer, a 4+ first.
export const cloakedFrom = (u, t) => !!flagOf(t, 'shadowCloak') && !t.status.joinedTo && distanceBetween(u, t) > 12
export function cloakRoll (game, u, t, what) {
  if (!flagOf(t, 'shadowCloak') || t.status.joinedTo) return true
  // (one roll a turn at him: a failed unit chooses another target, it does not try again)
  if (u.status.cloakFailed?.[t.id] === turn(game)) { say(game, 'bad', `${u.name} has already failed to find ${t.name} this turn.`); return false }
  if (distanceBetween(u, t) > 12) { say(game, 'bad', `${u.name} cannot ${what} ${t.name}: more than 12" from the ${nameOf(t, 'shadowCloak')}.`); return false }
  const d = d6(game.rng)
  say(game, 'roll', `${nameOf(t, 'shadowCloak')}: ${u.name} rolls ${d} to ${what} ${t.name}, needs 4+ — ${d >= 4 ? 'found' : 'it cannot'}.`)
  if (d < 4) u.status.cloakFailed = { ...(u.status.cloakFailed || {}), [t.id]: turn(game) }
  return d >= 4
}

// how many of a unit's models a round template of radius `r` at point `c` touches
export const modelsNear = (o, c, r) => modelSlots(o).filter(sl => Math.hypot(sl.at.x - c.x, sl.at.y - c.y) <= r + (o.base?.w || 1) / 2).length

// ---- dying ----
// WAP Dark Elves (the Heart of Woe, flag deathBlast S): slain, every model under the small template suffers a hit.
export function gearDeath (game, u) {
  const S = Number(flagOf(u, 'deathBlast'))
  if (!S || u.status.blasted) return
  u.status.blasted = true
  const c = centre(u)
  say(game, 'bad', `${u.name}'s ${nameOf(u, 'deathBlast')} bursts.`)
  for (const o of onTable(game)) {
    if (o === u) continue
    const n = modelsNear(o, c, 1.5)
    if (n) spellHits(game, o, n, S, 0, { label: 'Heart of Woe: ' })
  }
}
// WAP Beastmen (the Bray-Staff of Chaos Shaper, flag braySpawn): any Wizard within 12" who rolls a 6 on the Miscast table
// becomes Chaos Spawn; with no Spawn model to put down the Wizard counts as slain, which is what happens here.
export function brayStaff (game, u, die) {
  if (die !== 6) return false
  const bearer = game.units.find(c => c !== u && live(c) && flagOf(c, 'braySpawn') && distanceBetween(hostOf(game, c) || c, hostOf(game, u) || u) <= 12)
  if (!bearer) return false
  say(game, 'bad', `${nameOf(bearer, 'braySpawn')}: ${u.name} is turned into a Spawn of Chaos (counted as slain).`)
  applyWounds(game, u, alive(u).reduce((n, m) => n + m.wounds, 0), 'the Bray-Staff of Chaos Shaper')
  return true
}

// WAP Ogre Clans p.43 (the Cauldron of the Great Maw, flag greatMaw): models Butcher Prophet kills in close combat bless him and
// every Devourer of his army, more at 1, 5, 10 and 15.
export function mawKills (game, a, killed) {
  if (!killed || !flagOf(a, 'greatMaw')) return
  const was = a.status.mawCount || 0
  const now = a.status.mawCount = was + killed
  const devourers = game.units.filter(o => o.side === a.side && live(o) && /devourer/i.test(o.name))
  const give = (list, rule) => { for (const x of list) x.special.add(rule) }
  const reached = k => was < k && now >= k
  if (reached(1)) { give([a], 'Regeneration (4+)'); say(game, 'good', `The Great Maw: ${a.name} gains Regeneration (4+).`) }
  if (reached(5)) { for (const x of [a, ...devourers]) statModFor(game, x, ['A'], 1); say(game, 'good', `The Great Maw: ${a.name} and the Devourers gain +1 Attack.`) }
  if (reached(10)) { give([a, ...devourers], 'Hatred'); say(game, 'good', `The Great Maw: ${a.name} and the Devourers gain Hatred.`) }
  if (reached(15)) { give([a], 'Unbreakable'); give(devourers, 'Regeneration (4+)'); say(game, 'good', `The Great Maw: ${a.name} is Unbreakable; the Devourers regenerate.`) }
}

// WAP Northland (Torgrim's Circlet, flag reflectFlame): each Flaming hit on its wearer or his unit, on a 4+, goes back to the
// attacker. Returns the hits that still land.
export function reflectFlames (game, attacker, target, hits, S) {
  const w = [target, ...joinedOf(target), hostOf(game, target)].filter(Boolean).find(c => flagOf(c, 'reflectFlame'))
  if (!w || !hits) return hits
  const dice = rollDice(game.rng, hits)
  const back = dice.filter(d => d >= 4).length
  say(game, 'roll', `${nameOf(w, 'reflectFlame')}: [${dice.join(' ')}] — ${back} Flaming hit${s2(back)} reflected.`)
  if (back && live(attacker)) spellHits(game, attacker, back, S, 0, { flaming: true, label: 'Reflected: ' })
  return hits - back
}

// WAP Lizardmen (the Shield of Aeons, flag chargerDanger): a model that charges him and ends touching him takes a
// Dangerous Terrain test at -1 (it fails on a 1 or 2).
export function chargedInto (game, charger, target, arc = 'front') {
  chargedUpgrades(game, charger, target, arc)
  const w = [target, ...joinedOf(target)].find(c => flagOf(c, 'chargerDanger'))
  if (!w) return
  const d = d6(game.rng)
  say(game, 'roll', `${nameOf(w, 'chargerDanger')}: ${charger.name} takes a Dangerous Terrain test at -1: ${d}${d <= 2 ? ' — failed, a Wound' : ' — passed'}.`)
  if (d <= 2) applyWounds(game, charger, 1, 'dangerous terrain (the Shield of Aeons)')
}

// ---- "Use ..." buttons (data use({ do }), called by gearMagic.js runGearUse) ----
export function runMoreUse (game, u, id, what) {
  const label = itemName(id)
  const at = hostOf(game, u) || u
  const foes = onTable(game).filter(o => o.side !== u.side)
  // WAP Amazons (the Pendant of Delmair): a were-jaguar until the end of its next turn
  if (what === 'jaguar' && !u.status.beastForm) {
    const r1 = statModFor(game, u, ['S'], 1); const r2 = statModFor(game, u, ['T'], 1)
    const had = new Set(u.special)
    for (const r of ['Fear', 'Hatred', 'Frenzy']) u.special.add(r)
    u.status.beastForm = true
    addEffect(game, { kind: 'itemStat', side: u.side, unitId: u.id, until: 'nextStartOfTurn', revert: () => { r1(); r2(); u.status.beastForm = false; u.kit = null; for (const r of ['Fear', 'Hatred', 'Frenzy']) if (!had.has(r)) u.special.delete(r) } })
    u.kit = null
    say(game, 'good', `${u.name} takes were-jaguar form (${label}): +1 Strength and Toughness, Fear, Hatred, Frenzy; no weapon or shield.`)
  }
  // WAP Amazons (the Pendant of the Old Ones): instead of moving, anywhere on the table
  if (what === 'teleport') {
    const revert = flagFor(u, 'fly', 200)
    addEffect(game, { kind: 'itemStat', side: u.side, unitId: u.id, until: 'endOfTurn', revert })
    say(game, 'good', `${u.name} uses ${label}: she may move to anywhere on the table.`)
  }
  // WAP Dwarfs (the Helm of Eagles): the nearest enemy unit shows what it hides and what magic it carries
  if (what === 'reveal') {
    const o = [...foes].sort((a, b) => distanceBetween(at, a) - distanceBetween(at, b))[0]
    if (!o) return
    const items = [o, ...joinedOf(o)].flatMap(c => (c.items || []).map(i => `${c.name}: ${itemName(i)}`))
    say(game, 'good', `${label}: ${o.name} carries ${items.join('; ') || 'no magic items'}.`)
  }
  // WAP Halflings (the Magic 'Swag' Bag): a random magic item of an enemy character is his until his next turn
  if (what === 'swag') {
    u.status.swagTaken = u.status.swagTaken || []
    const pool = foes.flatMap(o => [o, ...joinedOf(o)]).filter(c => (c.troopType || []).includes('Character'))
      .flatMap(c => (c.items || []).filter(i => !u.status.swagTaken.includes(`${c.id}:${i}`) && !/mount/i.test(i)).map(i => [c, i]))
    if (!pool.length) { say(game, '', `${label}: no enemy character has an item left to take.`); return }
    const [c, i] = pool[Math.floor(game.rng() * pool.length)]
    u.status.swagTaken.push(`${c.id}:${i}`)
    c.items = c.items.filter(x => x !== i); u.items = [...u.items, i]; c.kit = null; u.kit = null
    addEffect(game, { kind: 'itemStat', side: u.side, unitId: u.id, until: 'nextStartOfTurn', revert: () => { u.items = u.items.filter(x => x !== i); c.items = [...c.items, i]; c.kit = null; u.kit = null } })
    say(game, 'good', `${label}: ${u.name} takes ${itemName(i)} from ${c.name} until his next turn.`)
  }
}

// WAP Wood Elves (the Acorn of Ages): a wood grown before deployment, then scattering 2D6". It is put in the middle of
// its owner's half and scattered from there.
export function growAcorn (game, table) {
  for (const u of game.units.filter(x => flagOf(x, 'acorn'))) {
    const mid = { x: table.w / 2, y: u.side === 0 ? table.h * 0.7 : table.h * 0.3 }
    const roll = d6(game.rng) + d6(game.rng); const a = game.rng() * Math.PI * 2
    const at = { x: Math.max(7, Math.min(table.w - 7, mid.x + Math.cos(a) * roll)), y: Math.max(7, Math.min(table.h - 7, mid.y + Math.sin(a) * roll)) }
    const poly = Array.from({ length: 8 }, (_, i) => ({ x: at.x + Math.cos(i * Math.PI / 4) * 5, y: at.y + Math.sin(i * Math.PI / 4) * 5 }))
    game.terrain.push({ id: `acorn-${u.id}`, kind: 'wood', at, size: 10, poly })
    say(game, 'roll', `The Acorn of Ages: a wood grows, scattered 2D6 = ${roll}".`)
  }
}
