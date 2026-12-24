import { modelsNear } from './gearMore.js'
import { scryOrb } from './gearUpgrades.js'
// SPECIAL CHARACTERS' AND UPGRADES' OWN MISSILE ATTACKS that are not an ordinary volley (their army books; each entry in
// the data cites its page). A missile weapon carries flags.shot = { kind, ... } and rules/shooting.js shoot() hands it here:
//   bolt    shot as a bolt thrower (WAP Rulebook p.68-69), with the wielder's Ballistic Skill
//   stone   shot as a stone thrower (p.71-72); min = shortest range, holeS = the centre hole's Strength, template = inches,
//           misfire 'nothing' (no effect) or 'wound' (the shooter loses a Wound); weaken = what is hit loses 1 from M WS BS S I
//   blast   hits automatically: the template centred on the target model, every model under it
//   wound   one shot; a hit is one automatic Wound with no armour save; only = pattern of targets it harms; drain 'D3' = the
//           wounded lose that much Strength
//   wsTest  no roll To Hit: the target tests Weapon Skill to avoid being hit
import { say, onTable } from './game.js'
import { d3, d6, rollDice } from './dice.js'
import { alive, centre, isDead, modelCount, rulesOf, distanceBetween } from './units.js'
import { toHit, boltThrower, stoneThrower, blast, autoHits } from './warMachines.js'
import { saveFor, applyWounds } from './damage.js'
import { panicTest, afterShooting } from './shooting.js'
import { addEffect, statModFor } from './spells.js'

const s = n => (n === 1 ? '' : 's')
const ruleNumber = (rules, name) => (rules.find(r => r.startsWith(name + ' (')) || '').match(/\(([^)]+)\)/)?.[1] || null

// the weapon as the war machine rules read it
export function machineForm (u, w) {
  const sh = w.flags.shot
  const rules = w.rules || []
  const ap = Number(ruleNumber(rules, 'Armour Piercing') || 0)
  return {
    name: w.name, key: w.key, S: w.S, holeS: sh.holeS ?? w.S, mw: ruleNumber(rules, 'Multiple Wounds'), ap, AP: ap,
    ignoresArmour: rules.includes('Ignores Armour Saves'), flaming: rules.includes('Flaming Attacks'), magic: !!w.magic,
    template: sh.template || 3, bs: alive(u)[0]?.profile?.BS ?? u.crew?.[0]?.profile?.BS ?? 3,
    misfireNothing: sh.misfire === 'nothing', misfireWound: sh.misfire === 'wound', page: w.page
  }
}

export async function gearShot (game, u, t, w, sight) {
  const sh = w.flags.shot
  const m = machineForm(u, w)
  const d = distanceBetween(u, t)
  if (d > w.range || (sh.min && d < sh.min)) { say(game, 'bad', `${w.name} cannot reach ${t.name}: ${d.toFixed(1)}" away, range ${sh.min ? `${sh.min}-` : ''}${w.range}".`); return false }
  u.status.shot = true
  say(game, 'h', `${u.name} shoots ${w.name} at ${t.name} (${d.toFixed(1)}" away).`)
  const before = modelCount(t)
  if (sh.kind === 'orb') scryOrb(game, u, t)
  else if (sh.kind === 'arcing') {
    // WAP Skaven (the Doomstar, Arcing Death): as many shots as there are models in the target's front rank
    const shots = Math.max(1, Math.min(modelCount(t), t.files || 1))
    const r = toHit(game, u, t, shots, sight, m.bs)
    if (r.hits) { autoHits(game, u, t, r.hits, alive(u)[0]?.profile?.S ?? w.S, m, null, `${w.name}: `); afterShooting(game, t, u) }
  } else if (sh.kind === 'bolt') boltThrower(game, u, t, m, sight)
  else if (sh.kind === 'stone') {
    game.lastBlast = [] // (a misfire hits nothing)
    await stoneThrower(game, u, t, m, false)
    if (sh.weaken) for (const o of game.lastBlast || []) {
      if (o.status.removed || isDead(o)) continue
      addEffect(game, { kind: 'gearWeaken', side: u.side, unitId: o.id, until: 'nextStartOfTurn', revert: statModFor(game, o, ['M', 'WS', 'BS', 'S', 'I'], -1, 1) })
      say(game, 'roll', `${w.name}: ${o.name} suffers -1 Movement, Weapon Skill, Ballistic Skill, Strength and Initiative until the end of its next turn.`)
    }
  } else if (sh.kind === 'blast') {
    say(game, 'roll', `${w.name} hits automatically: the ${m.template}" template is centred on ${t.name}.`)
    blast(game, u, centre(t), m)
    afterShooting(game, t, u)
  } else if (sh.kind === 'wound') {
    const r = toHit(game, u, t, 1, sight, m.bs)
    if (!r.hits) return
    if (sh.only && !new RegExp(sh.only, 'i').test(`${rulesOf(t).join(' ')} ${(t.troopType || []).join(' ')} ${t.army}`)) { say(game, 'roll', `${w.name} has no effect on ${t.name}.`); return }
    const ward = saveFor(t, { missile: true, magical: true }).ward
    const die = ward ? rollDice(game.rng, 1)[0] : 0
    if (ward) say(game, 'roll', `${t.name} Ward save ${ward}+: ${die}${die >= ward ? ' — saved' : ''}.`)
    if (!ward || die < ward) {
      applyWounds(game, t, 1, `${w.name}, no armour save`)
      if (sh.drain && !isDead(t) && !t.status.removed) { const k = d3(game.rng); statModFor(game, t, ['S'], -k, 1); say(game, 'roll', `${w.name} drains ${t.name}'s Strength by D3 = ${k}.`) }
    }
    afterShooting(game, t, u)
  } else if (sh.kind === 'wsTest') {
    const shooters = Math.max(1, modelCount(u))
    const WS = alive(t)[0]?.profile?.WS ?? 3
    const dice = rollDice(game.rng, shooters)
    const hits = dice.filter(x => x !== 1 && (x === 6 || x > WS)).length
    say(game, 'roll', `${w.name}: ${shooters} Weapon Skill test${s(shooters)} for ${t.name} (WS ${WS}) [${dice.join(' ')}] — ${hits} hit${s(hits)}.`)
    if (hits) { autoHits(game, u, t, hits, w.S, m, null, `${w.name}: `); afterShooting(game, t, u) }
  }
  if (sh.panicArmy === t.army && modelCount(t) < before && !t.status.removed && !isDead(t) && !t.status.panicTested) { t.status.panicTested = true; panicTest(game, t, u, `casualties from ${w.name}`) }
}

// A hit with a weapon that does something more after an ordinary volley (shooting.js shootWeapon, once the Wounds are known).
//   extraHitsOnWound { need, count 'D6', S }  Kodandam, WAP Kingdoms of Ind p.34
//   wanderingTemplate                         the Sudarshana Chakram, p.35: the 3" template slides D6" from the target, hitting
//                                             every unit it passes over
//   entangles                                 the Binding Bolas, WAP Wood Elves: a target of Unit Strength 3 or less, hit and
//                                             not slain, cannot move in its next Movement phase
export function afterGearVolley (game, u, t, w, hits, lost, unitStrengthOf) {
  const f = w.flags || {}
  if (f.extraHitsOnWound && lost && !t.status.removed && !isDead(t)) {
    const x = f.extraHitsOnWound
    const dice = rollDice(game.rng, lost)
    const times = dice.filter(d => d >= x.need).length
    say(game, 'roll', `${w.name}: a D6 for each of ${lost} unsaved Wound${s(lost)} [${dice.join(' ')}], ${x.need}+ — ${times} more burst${s(times)}.`)
    for (let k = 0; k < times && !t.status.removed && !isDead(t); k++) autoHits(game, u, t, d6(game.rng), x.S, { name: w.name, ap: 0, AP: 0, magic: true }, null, `${w.name}: `)
  }
  if (f.wanderingTemplate && hits) {
    const from = centre(t)
    const roll = d6(game.rng); const angle = Math.floor(game.rng() * 360) * Math.PI / 180
    say(game, 'roll', `${w.name}: the template slides D6 = ${roll}" from ${t.name}.`)
    const m = { name: w.name, key: w.key, template: 3, S: w.S, holeS: w.S, mw: null, ap: 1, AP: 1, magic: true }
    const seen = new Set([t.id])
    for (let step = 1; step <= roll; step++) {
      const at = { x: from.x + Math.cos(angle) * step, y: from.y + Math.sin(angle) * step }
      for (const o of onTable(game)) {
        if (seen.has(o.id) || o === u) continue
        const n = modelsNear(o, at, 1.5)
        if (!n) continue
        seen.add(o.id)
        autoHits(game, u, o, n, w.S, m, null, `${w.name} passes over ${o.name}: `)
      }
    }
  }
  if (f.entangles && hits && !t.status.removed && !isDead(t) && unitStrengthOf(t) <= 3) {
    t.status.entangled = { side: t.side }
    say(game, 'bad', `${t.name} is entangled by ${w.name}: it cannot move in its next Movement phase.`)
  }
}
