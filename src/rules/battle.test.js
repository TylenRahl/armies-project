// Whole battles played by a simple automatic player on several seeds with the default lists (The Empire vs Orcs &
// Goblins): no exception, the battle reaches the end of the last round, every roll in the log states what was rolled,
// and the same seed replays identically. Turn order is WAP Rulebook p.7 / p.9 (Movement: start, charges, charge moves,
// compulsory (rally, flee), remaining; then Magic, Shooting, Close Combat).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './defaultLists.js'
import { createGame, deployUnit, startBattle, onTable, unitsOf, whoDeploys, deployable, holdInReserve } from './game.js'
import { beginTurn, nextStep } from './turn.js'
import { declareCharge, resolveCharge, canDeclareCharge, reactionsFor, fleeFrom, fleeMove, counterCharge } from './charge.js'
import { shoot, canShoot, shootingTargets, standAndShoot } from './shooting.js'
import { combatsToFight, fightCombat } from './combat.js'
import { makeMove, returnFromPursuit } from './movement.js'
import { rallyPhase, startOfTurn, commandPhase } from './strategy.js'
import { checkVictory } from './victory.js'
import { formationsOf, width, depth, centre as unitCentre } from './units.js'
import { canReserve, ambushRolls, decideArrival, arrivals, placeReinforcement } from './ambush.js'
import { castable, castSpell, spellTargets } from './magic.js'
import { effects as spellEffects, moveVortices } from './spells.js'
import { supporters, supportOptions, supportingAction, supportChargeTargets, supportingCharge } from './regiments.js'
import { randomMovers, rollRandomMove, randomContactTargets, randomMoveIntoContact, randomMoveStay } from './randomMovement.js'
import { canRelease, releaseFanatic, fanaticsToMove, choosesDirection, moveFanatic, randomAngle } from './fanatics.js'

function deployBoth (g) {
  const next = { 0: 4, 1: 4 }
  for (let i = 0; i < 120; i++) {
    const side = whoDeploys(g)
    if (side == null) break
    const u = deployable(g, side)[0]
    // Ambushers are held in reserve (rules/ambush.js)
    if (canReserve(u) && holdInReserve(g, u).ok) continue
    // characters go with the first big infantry unit of their side (exercises joining.js)
    if ((u.troopType || []).includes('Character')) {
      const fam = x => /Cavalry/.test(x.troopType.join(' ')) ? 'Cavalry' : 'Infantry'
      const host = g.units.find(h => h.side === side && h.placed && fam(h) === fam(u) && h.troopType.join(' ').includes(fam(u)) && !h.troopType.includes('Character') && !/Chariot/.test(h.troopType.join(' ')) && h.models.length >= (fam(u) === 'Cavalry' ? 4 : 10))
      if (host && deployUnit(g, u, { joinHost: host }).ok) continue
    }
    // a random formation where the unit may choose (Skirmish, Open Order...)
    const fs = formationsOf(u)
    u.formation = fs[Math.floor(g.rng() * fs.length)]
    const w = Math.min(u.files, u.models.length) * u.base.w + 1
    // step along (and back) until there is room: terrain may be in the way
    let r = null
    // a detachment goes beside its regiment, within 3" (warhammer-armies__regimental-deployment.md)
    if (u.regiment?.placed) {
      const reg = u.regiment
      const rw = width(reg)
      const face = side === 0 ? -Math.PI / 2 : Math.PI / 2
      const back = side === 0 ? 1 : -1 // towards the deploying side's own table edge
      const spots = []
      for (const gap of [0.6, 1.2, 2, 2.8]) {
        for (const sgn of [1, -1]) spots.push({ x: reg.pos.x + sgn * (rw / 2 + gap + width(u) / 2), y: reg.pos.y })
        for (const dx of [0, -2, 2]) spots.push({ x: reg.pos.x + dx, y: reg.pos.y + back * (depth(reg) + gap) })
      }
      for (const p of spots) { if (r?.ok) break; r = deployUnit(g, u, { pos: p, facing: face }) }
      if (r?.ok) next[side] = Math.max(next[side], u.pos.x + w / 2 + 1)
    }
    for (let k = 0; k < 400 && !r?.ok; k++) {
      const x = next[side] + w / 2 + (k % 100) * 0.5
      const y = (side === 0 ? 37 : 11) + (side === 0 ? 1 : -1) * Math.floor(k / 100) * 2.5
      if (x + w / 2 > 71) { next[side] = 2; continue } // (the row is full: start again from the left)
      r = deployUnit(g, u, { pos: { x, y }, facing: side === 0 ? -Math.PI / 2 : Math.PI / 2 })
      if (r.ok) next[side] = x + w / 2 + 1
    }
    assert.ok(r?.ok, `${u.name}: ${r?.reason}`)
    if (next[side] > 66) next[side] = 2
  }
}

async function castAll (g) {
  const ask = async (q, a) => a[Math.floor(g.rng() * a.length)][1]
  for (const w of g.units.filter(u => u.wizard && !u.status.removed && u.placed)) {
    for (const s of castable(g, w)) {
      if (!castable(g, w).includes(s)) continue
      let target = null
      if (s.category === 'Magical Vortex') {
        const e = onTable(g).find(o => o.side !== w.side)
        if (!e) continue
        target = { x: Math.max(1, Math.min(71, unitCentre(e).x)), y: (unitCentre(e).y + unitCentre(w).y) / 2 }
      } else if (!/self/i.test(s.range)) {
        const ts = spellTargets(g, w, s)
        if (!ts.length) continue
        target = ts[Math.floor(g.rng() * ts.length)]
      }
      await castSpell(g, w, s.slug, target, ask, spellEffects)
    }
  }
}

async function playTurn (g) {
  const ask = async (q, a) => a[0][1]
  // Start of Turn (WAP p.9): arrivals, start rules, command abilities
  for (const r of ambushRolls(g, g.active)) decideArrival(g, r)
  moveVortices(g)
  startOfTurn(g)
  for (const m of unitsOf(g, g.active).filter(m => canRelease(g, m).ok)) releaseFanatic(g, m, { x: m.pos.x + Math.cos(m.facing) * 1.5, y: m.pos.y + Math.sin(m.facing) * 1.5 })
  commandPhase(g)
  nextStep(g) // -> declare charges
  for (const u of unitsOf(g, g.active).filter(u => u.placed)) {
    const t = onTable(g).filter(o => o.side !== u.side && canDeclareCharge(g, u, o).ok)[0]
    if (t) declareCharge(g, u, t)
  }
  for (const u of unitsOf(g, g.active).filter(u => u.status.declaredCharge)) {
    const t = g.units.find(x => x.id === u.status.declaredCharge.target)
    if (t && !t.status.removed && !t.status.reaction) {
      const opts = reactionsFor(g, t, u)
      const pick = opts[Math.floor(g.rng() * opts.length)]
      t.status.reaction = pick
      if (pick === 'stand' || pick === 'fireflee') { t.status.stoodAndShot = true; await standAndShoot(g, t, u) }
      if (pick === 'flee' || (pick === 'fireflee' && !t.status.removed)) fleeFrom(g, t, u, { keepHighest: pick === 'fireflee' })
      if (pick === 'counter') counterCharge(g, t, u)
      if (pick !== 'flee' && pick !== 'fireflee') for (const d of supporters(g, t)) { const o = supportOptions(g, d, u); await supportingAction(g, d, t, u, o[Math.floor(g.rng() * o.length)]) }
    }
  }
  for (const u of unitsOf(g, g.active).filter(u => u.status.declaredCharge)) if (!u.status.removed) resolveCharge(g, u)
  for (const d of g.units.filter(x => x.side !== g.active && x.status.supportCharge)) { const ts = supportChargeTargets(g, d); if (ts.length) supportingCharge(g, d, ts[0]); else d.status.supportCharge = null }
  nextStep(g) // -> charge moves
  nextStep(g) // -> compulsory moves
  for (const u of g.units.filter(u => u.side === g.active && u.status.offTable && !u.status.removed)) returnFromPursuit(g, u)
  rallyPhase(g) // WAP p.16: fleeing units rally first
  for (const u of unitsOf(g, g.active).filter(u => u.placed && u.status.fleeing && !u.status.rallied && !u.status.fledThisPhase)) fleeMove(g, u)
  for (const f of fanaticsToMove(g)) if (!f.status.removed) moveFanatic(g, f, choosesDirection(g, f) ? f.facing : randomAngle(g))
  for (const u of randomMovers(g)) {
    const r = rollRandomMove(g, u)
    const t = randomContactTargets(g, u)[0]
    if (!(t && randomMoveIntoContact(g, u, t.t).ok)) { const m = makeMove(g, u, [{ type: 'forward', d: Math.min(4, r) }], { random: true }); if (!m.ok) randomMoveStay(g, u) }
  }
  nextStep(g) // -> remaining moves
  // WAP Rulebook p.42: Ambushers arrive in the Remaining Moves sub-phase
  for (const u of arrivals(g, g.active)) for (const p of [{ x: 0.5, y: 24 }, { x: 71.5, y: 24 }, { x: 10, y: 0.5 }, { x: 60, y: 47.5 }, { x: 36, y: 0.5 }, { x: 36, y: 47.5 }]) if (placeReinforcement(g, u, p).ok) break
  for (const u of unitsOf(g, g.active).filter(u => u.placed && !u.status.moved && !u.status.engaged)) makeMove(g, u, [{ type: 'forward', d: 2 }])
  nextStep(g) // -> Magic phase
  await castAll(g)
  nextStep(g) // -> Shooting
  for (const u of unitsOf(g, g.active).filter(u => u.placed)) {
    if (!canShoot(g, u).ok) continue
    const t = shootingTargets(g, u)[0]
    if (t) await shoot(g, u, t.unit, ask)
  }
  nextStep(g) // -> Close Combat
  for (let i = 0; i < 20; i++) {
    const c = combatsToFight(g)[0]
    if (!c) break
    await fightCombat(g, c, async (q, a) => a[Math.floor(g.rng() * a.length)][1])
  }
  if (checkVictory(g)) return
  nextStep(g) // next turn
}

async function battle (seed) {
  const g = createGame({ lists: DEFAULT_LISTS, seed })
  deployBoth(g)
  startBattle(g, seed % 2)
  beginTurn(g)
  for (let turn = 0; turn < 12 && g.phase !== 'over'; turn++) await playTurn(g)
  return g
}

const SEEDS = [1, 2, 3, 4, 5, 6]

test('the turn order is Movement, Magic, Shooting, Close Combat (WAP Rulebook p.7, p.9)', async () => {
  const { SUBPHASES } = await import('./turn.js')
  assert.deepEqual(Object.keys(SUBPHASES), ['movement', 'magic', 'shooting', 'combat'])
  assert.deepEqual(SUBPHASES.movement, ['start', 'charges', 'chargeMoves', 'compulsory', 'remaining'])
})

test('six automatic battles run to the end of the last round, every roll shows its dice', async () => {
  for (const seed of SEEDS) {
    const g = await battle(seed)
    assert.ok(g.round >= 2, `seed ${seed}: stuck in round ${g.round}`)
    // WAP has no Falling Back in Good Order or Giving Ground (Rulebook p.34, p.40)
    for (const l of g.log) assert.ok(!/Good Order|Give Ground|gives ground/i.test(l.text), `seed ${seed}: Old World outcome in log: ${l.text}`)
    assert.ok(g.phase === 'over' || checkVictory(g), `seed ${seed}: battle did not finish (round ${g.round}, ${g.phase})`)
    const rolls = g.log.filter(l => l.kind === 'roll')
    assert.ok(rolls.length > 20, `seed ${seed}: hardly any rolls logged`)
    // a roll line shows what was rolled and needed; the artillery dice faces (MISFIRE) are the only digit-free outcomes
    for (const l of rolls) assert.ok(/\d|MISFIRE|hits nothing|no effect/i.test(l.text), `seed ${seed}: a roll line shows no dice or target: ${l.text}`)
    for (const u of onTable(g)) assert.ok(Number.isFinite(u.pos.x) && Number.isFinite(u.pos.y), `seed ${seed}: ${u.name} position`)
  }
})

test('the same seed replays identically', async () => {
  const a = await battle(3)
  const b = await battle(3)
  assert.deepEqual(a.log.map(l => l.text), b.log.map(l => l.text))
})
