// Challenges, General and Battle Standard Bearer, command groups. WAP Rulebook p.60 and p.64-66.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './defaultLists.js'
import { createGame } from './game.js'
import { join } from './joining.js'
import { breakVerdict, challengeAnswerers, canRetire, combatResultScores, combatsToFight, fightCombat } from './combat.js'
import { engage } from './charge.js'
import { leadershipFor, leadershipTest, bsbNear, presenceRange, losValue } from './leadership.js'
import { onwardsToVictory } from './musicians.js'
import { distanceBetween } from './units.js'
import { hostOf } from './joining.js'

const fresh = () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 3, terrain: false })
  g.round = 1; g.active = 0
  const by = (n, side = 0) => g.units.find(u => u.name === n && u.side === side)
  for (const u of g.units) { u.placed = false; u.pos = { x: 20, y: 20 }; u.facing = 0 }
  return { g, by }
}

test('p.66: Inspiring Presence 12", 18" at Line of Sight value 5+', () => {
  assert.equal(presenceRange({ troopType: ['Infantry', 'Character'] }), 12)
  assert.equal(losValue({ troopType: ['Monster'] }), 5)
  assert.equal(presenceRange({ troopType: ['Monster', 'Character'] }), 18)
})

test('p.66: a unit within 12" of a non-fleeing General uses his Leadership; out of range or fleeing General: its own', () => {
  const { g, by } = fresh()
  const gen = by('General'); const h = by('Halberdiers')
  for (const m of gen.models) m.profile.Ld = 9
  for (const m of h.models) m.profile.Ld = 7
  gen.placed = true; h.placed = true
  gen.pos = { x: 20, y: 20 }; h.pos = { x: 20, y: 24 }
  assert.equal(leadershipFor(g, h).value, 9)
  gen.pos = { x: 20, y: 60 }
  assert.equal(leadershipFor(g, h).value, 7)
  gen.pos = { x: 20, y: 20 }; gen.status.fleeing = true
  assert.equal(leadershipFor(g, h).value, 7)
})

test('p.66: Steadfast with the General (own 7, General 9): lost by 1 tests on 8, lost by 3 tests on 7', () => {
  const { g, by } = fresh()
  const h = by('Halberdiers'); h.special.add('Stubborn') // always Steadfast (p.45)
  assert.equal(breakVerdict(g, h, { ld: 9, ownLd: 7, diff: 1, enemyUS: 0 }).modLd, 8)
  assert.equal(breakVerdict(g, h, { ld: 9, ownLd: 7, diff: 3, enemyUS: 0 }).modLd, 7)
})

test('p.66: Hold Your Ground: Battle Standard Bearer within 12" re-rolls Panic; not when fleeing, nor after refusing a challenge', () => {
  const { g, by } = fresh()
  const bsb = by('Captain'); const h = by('Halberdiers')
  bsb.placed = true; h.placed = true
  bsb.pos = { x: 20, y: 20 }; h.pos = { x: 20, y: 25 }
  assert.equal(bsbNear(g, h), true)
  bsb.pos = { x: 20, y: 60 }
  assert.equal(bsbNear(g, h), false)
  bsb.pos = { x: 20, y: 20 }; bsb.status.refusedChallenge = '1:0'
  assert.equal(bsbNear(g, h), false)
  bsb.status.refusedChallenge = '0:3'
  assert.equal(bsbNear(g, h), true)
  bsb.status.fleeing = true
  assert.equal(bsbNear(g, h), false)
})

test('p.65: a character that refused a challenge: his Leadership cannot be used that turn', () => {
  const { g, by } = fresh()
  const cap = by('Captain'); const h = by('Halberdiers')
  for (const m of cap.models) m.profile.Ld = 9
  for (const m of h.models) m.profile.Ld = 6
  join(g, cap, h, { deploying: true })
  assert.equal(leadershipFor(g, h).value, 9)
  cap.status.refusedChallenge = '1:0'
  assert.equal(leadershipFor(g, h).value, 6)
})

test('p.65: only a character whose unit touches the issuer\'s unit can accept; lone characters cannot retire', () => {
  const { g, by } = fresh()
  const a = by('Captain'); const b = by('Warrior Priest')
  const ha = by('Halberdiers'); const hb = by('Spearmen')
  ha.engagedWith = { [hb.id]: 'front' }
  const issuer = { unit: a, host: ha, name: 'a' }
  const near = { unit: b, host: hb, name: 'b' }
  const far = { unit: b, host: by('Knights'), name: 'c' }
  assert.deepEqual(challengeAnswerers([near, far], issuer), [near])
  assert.equal(canRetire({ unit: a, host: a }), false) // a lone character
  assert.equal(canRetire({ unit: a, host: ha }), true) // joined to a unit with a second rank
  const cannon = by('Great Cannon')
  assert.equal(canRetire({ unit: cannon, host: ha }), true)
})

test('p.65: overkill counts at most +3 in the combat result', () => {
  const { g, by } = fresh()
  const r = combatResultScores(g, [[by('Halberdiers')], [by('Spearmen')]], [0, 0], [9, 0])
  assert.ok(r.parts[0].includes('overkill +3'))
})

test('p.66: the Battle Standard adds +1 combat resolution while its bearer lives', () => {
  const { g, by } = fresh()
  const h = by('Halberdiers'); const cap = by('Captain'); const o = by('Spearmen')
  join(g, cap, h, { deploying: true })
  assert.ok(combatResultScores(g, [[h], [o]], [0, 0]).parts[0].includes('Battle Standard +1'))
  cap.models[0].wounds = 0 // the bearer is slain: the banner is lost, no one else carries it
  assert.ok(!combatResultScores(g, [[h], [o]], [0, 0]).parts[0].includes('Battle Standard +1'))
})

test('p.60 Form On Me!: a fleeing unit with a musician re-rolls a failed Rally test; without one it does not', () => {
  const { g, by } = fresh()
  const h = by('Halberdiers'); h.placed = true
  for (const m of h.models) m.profile.Ld = 0 // cannot pass: the re-roll is visible in the text
  const t = leadershipTest(g, h, { kind: 'rally', label: 'rally' })
  assert.match(t.text, /re-rolled \(Form On Me!/)
  const m = h.models.find(x => x.role === 'musician'); m.wounds = 0
  assert.doesNotMatch(leadershipTest(g, h, { kind: 'rally', label: 'rally' }).text, /Form On Me!/)
})

test('p.60 Follow Me!: a unit with a champion re-rolls failed march, redirect and restraint tests', () => {
  const { g, by } = fresh()
  const h = by('Halberdiers'); h.placed = true
  for (const m of h.models) m.profile.Ld = 0
  for (const kind of ['march', 'redirect', 'restrain']) assert.match(leadershipTest(g, h, { kind, label: kind }).text, /Follow Me!/)
  assert.doesNotMatch(leadershipTest(g, h, { kind: 'panic', label: 'panic' }).text, /Follow Me!/)
  h.models.find(x => x.role === 'champion').wounds = 0
  assert.doesNotMatch(leadershipTest(g, h, { kind: 'march', label: 'march' }).text, /Follow Me!/)
})

test('p.60 Stand Fast!: the side with a musician wins a drawn combat; both sides having one cancel out', () => {
  const { g, by } = fresh()
  const h = by('Halberdiers'); const c = by('Crossbowmen') // Crossbowmen have no musician in the default list
  h.placed = true; c.placed = true
  assert.equal(onwardsToVictory(g, [[h], [c]], distanceBetween, hostOf), 0)
  const o = by('Spearmen'); o.placed = true
  assert.equal(onwardsToVictory(g, [[h], [o]], distanceBetween, hostOf), null)
})

test('p.65: an accepted challenge tells the table once, before any dice (game.onChallenge); a refused one does not; no hook changes nothing', async () => {
  const run = async (accept, hook) => {
    const { g, by } = fresh()
    const ha = by('Halberdiers'); const hb = by('Orc Warriors', 1)
    const cap = by('Captain'); const prie = by('Orc Big Boss', 1)
    join(g, cap, ha); join(g, prie, hb)
    for (const u of [ha, hb]) { u.placed = true }
    ha.pos = { x: 20, y: 20 }; hb.pos = { x: 20, y: 17 }; hb.facing = Math.PI / 2; ha.facing = -Math.PI / 2
    engage(g, ha, hb, 'front')
    const seen = []
    if (hook) g.onChallenge = e => { seen.push([e.a.name, e.b.name, g.log.length]) }
    const c = combatsToFight(g)[0]
    const asked = []
    await fightCombat(g, c, async (q, choices) => {
      asked.push(q)
      if (/issue a challenge/.test(q)) return choices[1][1]
      if (/Accept it/.test(q)) return accept ? choices[0][1] : choices.find(x => x[1] === null)?.[1] ?? null
      return choices[0][1]
    })
    return { seen, asked }
  }
  const yes = await run(true, true)
  assert.equal(yes.seen.length, 1, yes.asked.join(' | '))
  const no = await run(false, true)
  assert.equal(no.seen.length, 0)
  const plain = await run(true, false) // (no hook: the fight still goes ahead)
  assert.ok(plain.asked.some(q => /Accept it/.test(q)))
})

test('a challenge both survive goes on: the next round tells the table "resume", and every fight ends with onChallengeEnd', async () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 3, terrain: false })
  g.round = 1; g.active = 0
  const by = (n, side = 0) => g.units.find(u => u.name === n && u.side === side)
  for (const u of g.units) { u.placed = false; u.pos = { x: 20, y: 20 }; u.facing = 0 }
  const ha = by('Halberdiers'); const hb = by('Orc Warriors', 1)
  join(g, by('Captain'), ha); join(g, by('Orc Big Boss', 1), hb)
  ha.placed = true; hb.placed = true
  ha.pos = { x: 20, y: 20 }; hb.pos = { x: 20, y: 17 }; hb.facing = Math.PI / 2; ha.facing = -Math.PI / 2
  engage(g, ha, hb, 'front')
  for (const h of [by('Captain'), by('Orc Big Boss', 1)]) for (const m of h.models) { m.profile.W = 60; m.wounds = 60; m.startW = 60 } // (both duellists live through the round)
  for (const u of [ha, hb]) for (const m of u.models) { m.profile.Ld = 10; m.profile.T = 10 } // (no one is hurt: both units stay in the fight)
  const seen = []; let ended = 0
  g.onChallenge = e => { seen.push(e.resume ? 'resume' : 'new') }
  g.onChallengeEnd = () => { ended++ }
  const ask = async (q, choices) => /issue a challenge/.test(q) ? choices[1][1] : choices[0][1]
  await fightCombat(g, combatsToFight(g)[0], ask)
  assert.deepEqual(seen, ['new'])
  assert.equal(ended, 1)
  // (the next round: a fresh phase; the duel is still on if both duellists live)
  const live = Object.values(g.challenges || {}).find(c => !c.refused)
  assert.ok(live, 'the challenge was kept')
  for (const u of g.units) delete u.status.foughtThisPhase
  const c2 = combatsToFight(g)[0]
  assert.ok(c2, 'the combat goes on')
  {
    g.round = 2
    await fightCombat(g, c2, ask)
    assert.deepEqual(seen, ['new', 'resume'])
    assert.equal(ended, 2)
  }
})
