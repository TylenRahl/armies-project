// The WAP Strategy phase (Rulebook p.16): Start of Turn effects and Rally Fleeing Units. (WAP has no Command or
// Conjuration sub-phases.)
//
// WAP Rulebook p.16 (Rally Fleeing Units): a Leadership test for every fleeing unit; failed, it keeps fleeing;
//   passed, it stops fleeing. At a quarter or fewer of its starting models, Leadership is halved (rounded up).
// tow: the-strategy-phase__rallied-units.md: a rallied unit may make a free reform, cannot charge
//   this turn and counts as having moved for shooting.

import { crumble } from './vampires.js'
import { applyWounds } from './damage.js'
import { cloakOfIsha } from './woodelves.js'
import { spellHits } from './spells.js'
import { drunken, maddeningAura } from './beastmen.js'
import { spiritOfGalrauch, wilfulBeasts } from './chaos.js'
import { frogsRecover } from './arcane.js'
import { say, unitsOf } from './game.js'
import { modelCount, hasRule, distanceBetween, itemAuras } from './units.js'
import { leadershipTest, leadershipFor, commandRange } from './leadership.js'
import { inAura, addEffect } from './spells.js'
import { testLeadership as testLeadershipRaw } from './dice.js'
const testLeadershipOwn = (game, ld) => testLeadershipRaw(game.rng, ld)

export function rallyPhase (game) {
  const fleeing = unitsOf(game, game.active).filter(u => u.placed && u.status.fleeing)
  if (!fleeing.length) { say(game, '', 'Rally fleeing troops: no unit is fleeing.'); return }
  for (const u of fleeing) rallyOne(game, u)
}

export function rallyOne (game, u, why = '') {
  const now = modelCount(u); const start = u.startCount || u.models.length
  // WAP Rulebook p.16 (Rally Fleeing Units): a unit reduced to a quarter (25%) or fewer of the models it began the game
  // with has its Leadership halved, rounded up; a unit that started to flee this turn cannot rally (the caller's job)
  const quarter = now <= start / 4
  // WAP Rulebook p.16: a unit that started to flee this turn cannot rally
  if (u.status.fledTurn === `${game.round}:${game.active}`) { say(game, '', `${u.name} started to flee this turn and cannot rally.`); return }
  // an item aura making friendly fleeing units within range rally automatically (aura autoRally: the Rune Helm of Water Hold,
  // WAP Dwarfs, Dwarf units within 12"; the Sceptre of the Titans, WAP Ogre Clans, Ogre units within 12")
  const autoR = itemAuras(game, u).find(a => a.autoRally)
  if (autoR) {
    say(game, 'good', `${u.name} rallies automatically (${autoR.bearer.name}'s aura, within ${autoR.radius}").`)
    Object.assign(u.status, { fleeing: false, rallied: true, countsAsMoved: true, fledFrom: null, feigned: false, rallyTurn: `${game.round}:${game.active}` })
    return
  }
  const t = leadershipTest(game, u, {
    label: `${u.name} — Rally test${why} (${now} of ${start} models left${quarter ? ', a quarter or fewer: Leadership halved, rounded up' : ''})`,
    halve: quarter,
    kind: 'rally'
  })
  say(game, 'roll', t.text)
  // WAP Rulebook p.44 (Feigned Flight): Fast Cavalry and Skirmishers that fled as a charge reaction may re-roll a failed rally test
  let passed = t.passed
  if (!passed && u.status.feigned) {
    const again = leadershipTest(game, u, { label: `${u.name} — Rally test re-rolled (Feigned Flight)`, halve: quarter, kind: 'rally' })
    say(game, 'roll', again.text)
    passed = again.passed
  }
  u.status.feigned = false
  if (passed) {
    u.status.fleeing = false
    u.status.rallied = true
    u.status.countsAsMoved = true
    u.status.fledFrom = null
    u.status.rallyTurn = `${game.round}:${game.active}`
    say(game, 'good', `${u.name} rallies. It may make a free reform now; it cannot charge this turn and counts as having moved for shooting.`)
  } else {
    say(game, 'bad', `${u.name} fails to rally${why ? ' (' + why.trim() + ')' : ''} and will flee again in the Compulsory Moves sub-phase.`)
  }
}

// tow: special-rules__stupidity.md: unless fleeing or engaged, test Leadership at the Start of
// Turn; failed, it is Stupid until its next Start of Turn: no moving (except to flee), no
// shooting, and it must Hold if charged.
export function startOfTurn (game) {
  // WAP Rulebook p.76 (Ice Attacks): the chill from this side's ice ends as its turn begins
  for (const u of game.units) if (u.status.iced?.by === game.active) u.status.iced = null
  // (magic-item__scroll-of-transmogrification.md: each frog rolls to change back — arcane.js)
  frogsRecover(game, game.active)
  // tow: special-rules__spirit-of-galrauch.md (chaos.js)
  spiritOfGalrauch(game, game.active)
  wilfulBeasts(game, game.active) // special-rules__wilful-beast.md (chaos.js)
  drunken(game, game.active) // special-rules__drunken.md (beastmen.js)
  // special-rules__the-death-of-a-general.md: each Start of Turn after the General fell (vampires.js)
  if (game.vcFallen?.[game.active]) crumble(game, game.active, leadershipTest, applyWounds)
  // magic-item__cloak-of-earthmother.md: Hunt King, a D6 each Start of Turn, 5+ a Wound back (woodelves.js)
  for (const u of game.units.filter(u => u.side === game.active && u.placed)) cloakOfIsha(game, u)
  for (const u of unitsOf(game, game.active).filter(u => u.placed)) {
    u.status.stupid = false
    if (!hasRule(u, 'Stupidity') || u.status.fleeing || u.status.engaged) continue
    const t = leadershipTest(game, u, { label: `${u.name} — Stupidity test`, reroll: inAura(game, 'bigSmartz', u) ? 'Big Smartz' : null })
    say(game, 'roll', t.text)
    if (!t.passed) { u.status.stupid = true; say(game, 'bad', `${u.name} is STUPID: in Compulsory Moves it moves straight ahead by Random Movement (D6); it cannot charge, shoot or cast and can only Hold (WAP Rulebook p.42-43).`) }
  }
}

// tow: special-rules__rallying-cry.md: in the Command sub-phase, a character with Rallying Cry
// that is not engaged may make one fleeing friendly unit within its Command range test to rally.
// Its Command range: characters__command-range.md / general-and-battle-standard.md (leadership.js).
export function commandPhase (game) {
  // tow: special-rules__maddening-aura.md (beastmen.js)
  maddeningAura(game, game.active, spellHits)
  const callers = unitsOf(game, game.active).filter(u => u.placed && hasRule(u, 'Rallying Cry') && !u.status.engaged && !u.status.fleeing)
  let any = false
  for (const c of callers) {
    const f = unitsOf(game, game.active).filter(u => u.placed && u.status.fleeing && !u.status.rallyCried && distanceBetween(c, u) <= commandRange(c))[0]
    if (!f) continue
    any = true
    f.status.rallyCried = true
    say(game, '', `${c.name} gives a Rallying Cry to ${f.name}.`)
    rallyOne(game, f, ' (Rallying Cry)')
  }
  if (!any) say(game, '', 'Command: no Rallying Cry to give (no fleeing unit within range of a character who can).')
}

// tow: special-rules__war-cry.md: once a game, in the Command sub-phase, the character tests its own
// Leadership; passed, until your next Start of Turn it, its mount and any Orc unit it has joined
// re-roll natural 1s To Hit and claim +1 combat result.
export const canCallWaaagh = (game, u) => hasRule(u, 'War Cry!') && !u.status.waaaghUsed && u.placed && !u.status.removed && !u.status.fleeing && u.side === game.active
export function callWaaagh (game, u) {
  u.status.waaaghUsed = true
  const ld = Math.max(...u.models.filter(m => m.wounds > 0).map(m => m.profile.Ld ?? 0))
  const t = testLeadershipOwn(game, ld)
  say(game, 'roll', `${u.name} calls the WAR CRY!: Leadership test on its own Leadership ${ld}: rolled ${t.dice.join('+')}=${t.total} — ${t.passed ? 'PASSED' : 'FAILED'}.`)
  if (!t.passed) return false
  const host = u.status.joinedTo ? game.units.find(x => x.id === u.status.joinedTo) : null
  const orcUnit = host && /orc/i.test(host.name) && !/goblin/i.test(host.name) ? host : null
  for (const x of [u, orcUnit].filter(Boolean)) x.status.warCry = true
  addEffect(game, { kind: 'war-cry', side: u.side, casterId: u.id, until: 'nextStartOfTurn', revert: () => { for (const x of [u, orcUnit].filter(Boolean)) x.status.warCry = false } })
  say(game, 'good', `WAR CRY! ${[u, orcUnit].filter(Boolean).map(x => x.name).join(' and ')} re-roll natural 1s To Hit and add +1 to their combat result until the next turn.`)
  return true
}
