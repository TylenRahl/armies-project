import { vortexTouched } from './armySpells.js'
import { TABLE } from './table.js'
import { itemFlag, itemName, itemWith } from './items.js'
// Spell effects that happen outside the casting itself: at the start and end of phases, or when a unit moves.
// Hooked from magic.js (start of the Magic phase) and turn.js (end of a phase). Everything is read from game.effects,
// the records spellEffects.js leaves. Every die goes through game.rng and is logged with what was needed.
import { pointInPoly, pointSegDist } from './geometry.js'
import { corners } from './units.js'
import { say, onTable } from './game.js'
import { rollDice, d6, artilleryDie, scatterDie } from './dice.js'
import { centre, distanceBetween, isDead, alive } from './units.js'
import { spellHits, templateHits, clearOfModels } from './spells.js'
import { rollExpr, woundN } from './spellEffects.js'
import { panicTest } from './shooting.js'

const remove = (game, rec) => { if (rec.revert) rec.revert(); game.effects = (game.effects || []).filter(e => e !== rec) }
const gone = u => !u || u.status?.removed || isDead(u) || !u.placed
const unitOf = (game, id) => game.units.find(u => u.id === id)

// WAP Rulebook p.24 (Remains In Play Spells): a remains-in-play spell ends when its target or its caster is slain or
// leaves the battlefield. (Choosing to end it, and dispelling it, are in magic.js.)
export function pruneRemains (game) {
  for (const e of [...(game.effects || [])]) {
    if (!e.remains) continue
    const caster = unitOf(game, e.casterId); const target = e.unitId ? unitOf(game, e.unitId) : null
    if (gone(caster) || (e.unitId && gone(target))) { say(game, '', `${e.spellName || e.spellId || e.kind}: it ends, its ${gone(caster) ? 'caster' : 'target'} is gone (WAP Rulebook p.24).`); remove(game, e) }
  }
}

// Called as a Magic phase starts (either player's): the Comet of Casandora counts down. WAP Rulebook p.92: a D6 at the
// start of each player's following Magic phase; 1-3 adds a marker (two for the boosted version), 4-6 it strikes: every
// unit of either side within 2D6" takes 2D6 hits, +1 per marker, at Strength 4 + markers.
export function startOfMagicEffects (game) {
  pruneRemains(game)
  for (const c of (game.effects || []).filter(e => e.kind === 'comet')) {
    let roll = d6(game.rng)
    // (flag rerollComet: the Stellar Staff re-rolls the arrival of its bearer's own Comet, WAP Lizardmen: when it would not land)
    const by = game.units.find(x => x.id === c.casterId)
    if (roll <= 3 && by && itemFlag(by, 'rerollComet', { personal: true })) { const again = d6(game.rng); say(game, 'roll', `${itemName(itemWith(by, 'rerollComet'))}: the ${roll} re-rolled, ${again}.`); roll = again }
    if (roll <= 3) {
      c.counters = (c.counters || 1) + (c.perMiss || 1)
      say(game, 'roll', `Comet of Casandora: D6 = ${roll} (1-3: it has not landed yet), now ${c.counters} marker${c.counters === 1 ? '' : 's'}.`)
      continue
    }
    const r = rollExpr(game.rng, c.radius || '2D6')
    say(game, 'roll', `Comet of Casandora: D6 = ${roll} (4-6): it STRIKES with ${c.counters} marker${c.counters === 1 ? '' : 's'}; blast radius ${r.text} = ${r.total}".`)
    const S = (c.baseS || 4) + c.counters
    for (const u of onTable(game)) {
      // WAP Rulebook p.92 (Comet of Casandora): "within 2D6" of the marker", measured to the nearest model (the unit's footprint, 0 when under it)
      const cs = corners(u); const inside = pointInPoly(c.point, cs)
      const dNear = inside ? 0 : Math.min(...cs.map((q, i) => pointSegDist(c.point, q, cs[(i + 1) % cs.length])))
      if (dNear > r.total) continue
      const h = rollExpr(game.rng, c.hits || '2D6')
      const n = h.total + c.counters
      say(game, 'roll', `Comet of Casandora: ${u.name} struck by ${h.text} + ${c.counters} markers = ${n} hits at Strength ${S}.`)
      spellHits(game, u, n, S, 0, { label: 'Comet of Casandora: ' })
    }
    // (the page does not say whether it lingers after striking; it is treated as spent)
    remove(game, c)
  }
}

// One move of a magical vortex (WAP Rulebook p.21 Magical Vortexes, p.94 Purple Sun of Xereus). First move: the
// direction chosen when cast, 3 x an artillery dice; a misfire centres it on the caster and moves it a D6 in the
// direction of a scatter dice. Later moves: an artillery dice in a random direction; a misfire removes it.
export function moveVortex (game, v, { first = false } = {}) {
  const caster = unitOf(game, v.casterId)
  const art = artilleryDie(game.rng)
  const from = { ...v.at }
  let to
  if (art === 'misfire') {
    if (!first) { say(game, 'roll', `${v.spellName || 'Vortex'}: artillery dice Misfire: the vortex is removed.`); remove(game, v); return null }
    const d = d6(game.rng); const s = scatterDie(game.rng)
    const base = centre(caster)
    const ang = s.hit ? v.dir : (s.angle - 90) * Math.PI / 180
    to = { x: base.x + Math.cos(ang) * d, y: base.y + Math.sin(ang) * d }
    say(game, 'roll', `Vortex: artillery dice Misfire; centred on ${caster.name}, D6 = ${d}", scatter ${s.hit ? 'Hit! (the arrow)' : s.angle + ' degrees'}.`)
    from.x = base.x; from.y = base.y
  } else {
    const dist = art * (first ? (v.firstMove?.artillery || 1) : 1)
    const ang = first ? v.dir : game.rng() * Math.PI * 2
    to = { x: from.x + Math.cos(ang) * dist, y: from.y + Math.sin(ang) * dist }
    say(game, 'roll', `Vortex: artillery dice ${art}${first && v.firstMove?.artillery > 1 ? ` x ${v.firstMove.artillery}` : ''} = ${dist}" ${first ? 'in the chosen direction' : `in a random direction (${Math.round(ang * 180 / Math.PI)} degrees)`}.`)
  }
  v.at = to; v.r = v.template === 'large' ? 2.5 : 1.5 // WAP Rulebook p.8: small round template 3" across, large 5"
  if (to.x < 0 || to.y < 0 || to.x > TABLE.w || to.y > TABLE.h) { say(game, '', 'The vortex leaves the table and the spell ends.'); remove(game, v); return null }
  // every model the template touches on its way (a capsule from start to end) takes the touch effect
  const a = Math.atan2(to.y - from.y, to.x - from.x); const nx = -Math.sin(a) * v.r; const ny = Math.cos(a) * v.r
  const poly = [{ x: from.x + nx, y: from.y + ny }, { x: to.x + nx, y: to.y + ny }, { x: to.x - nx, y: to.y - ny }, { x: from.x - nx, y: from.y - ny }]
  const t = v.onTouch
  // WAP O&G p.8 (Curse of da Bad Moon): roll once each Magic phase, just before moving the template, for the Characteristic every touched model tests
  if (t?.kind === 'random-stat') { const d = d6(game.rng); v.touchStat = t.table.find(r => r[0].includes(d))[1]; say(game, 'roll', `${v.spellName || 'Vortex'}: D6 = ${d}: touched models test ${v.touchStat}.`) }
  // (a vortex's hits are a Magical Vortex's, as it moves later too: the wards against them, spells.js spellHits)
  const was = [game.spellCategory, game.spellCaster]
  game.spellCategory = 'Magical Vortex'; game.spellCaster = caster || null
  try { templateHits(game, to, v.r, 0, 0, { poly, label: 'Vortex: ', onHit: (g, o, n) => { const r = touchTest(g, o, n, t, v); if (n && !gone(o)) vortexTouched(g, o, v); return r } }) } finally { [game.spellCategory, game.spellCaster] = was }
  clearOfModels(game, v) // p.21: ending over a unit it is placed 1" beyond
  return to
}
// each model touched passes an Initiative test (D6 at or under I, a 6 fails: WAP Rulebook p.8) or takes the wound
function touchTest (game, o, n, t, v) {
  if (!t || !n) return 0
  // WAP Beastmen p.5-8 / Daemons p.5-8 (Vortex of Chaos, Daemonfire Vortex): a Strength hit instead of a test; Strength given as a
  // dice expression is rolled once for each unit touched and applied to all its models in that unit.
  if (t.kind === 'hits') {
    const q = typeof t.S === 'string' ? rollExpr(game.rng, t.S) : { total: t.S, text: String(t.S) }
    say(game, 'roll', `Vortex: ${n} model${n === 1 ? '' : 's'} of ${o.name} touched: Strength ${q.text} = ${q.total} hit${n === 1 ? '' : 's'}${t.flaming ? ' (Flaming)' : ''}.`)
    return spellHits(game, o, n, q.total, 0, { flaming: !!t.flaming, label: `${v.spellName || 'Vortex'}: ` })
  }
  const name = v.spellName || 'Vortex'
  // WAP O&G p.8-9 (Evil Sun, Scuttletide), Grand Cathay p.4 (Talons of Night), Wood Elves p.5 (Spiteful Torrent), Tomb Kings p.5 (Skullstorm):
  // a Strength hit; `ap` = Armour Piercing (n), `poisoned` = To Wound 6s always wound, `panic` = a unit losing models takes a Panic test
  if (t.kind === 'hits-extra') {
    const before = alive(o).length
    say(game, 'roll', `${name}: ${n} model${n === 1 ? '' : 's'} of ${o.name} touched: Strength ${t.S} hit${n === 1 ? '' : 's'}${t.ap ? ` with Armour Piercing (${t.ap})` : ''}${t.poisoned ? ' (Poisoned)' : ''}.`)
    const w = spellHits(game, o, n, t.S, -(t.ap || 0), { poisoned: !!t.poisoned, label: `${name}: ` })
    if (t.panic && alive(o).length < before && !gone(o)) { const c = unitOf(game, v.casterId); if (c) panicTest(game, o, c, `${name} killed ${before - alive(o).length} of its models`) }
    return w
  }
  // WAP Dark Elves p.4 (Arnzipal's Black Horror): a Strength test per Wound on the profile; each failure is a Wound with no armour save (the Regeneration clause is not applied)
  if (t.kind === 'test-per-wound') {
    const val = o.models?.[0]?.profile?.[t.stat] ?? 3; const k = n * (o.models?.[0]?.profile?.W ?? 1)
    const dice = rollDice(game.rng, k); const fail = dice.filter(d => d === 6 || d > val).length
    say(game, 'roll', `${name}: ${k} ${t.stat} test${k === 1 ? '' : 's'} for ${o.name} (value ${val}, 6 always fails): [${dice.join(' ')}] — ${fail} fail.`)
    if (fail) woundN(game, o, fail, { ignoresArmour: true }, { name })
    return fail
  }
  // WAP Ogre Kingdoms p.5 (The Great Maw Awakens): an Initiative test per model; passed: a Strength 3 hit, failed: Strength 7 with Multiple Wounds (D6)
  if (t.kind === 'test-split') {
    const val = o.models?.[0]?.profile?.[t.stat] ?? 3; const dice = rollDice(game.rng, n)
    const fail = dice.filter(d => d === 6 || d > val).length; const ok = n - fail
    say(game, 'roll', `${name}: ${n} ${t.stat} tests for ${o.name} (value ${val}, 6 always fails): [${dice.join(' ')}] — ${ok} pass, ${fail} fail.`)
    if (ok) spellHits(game, o, ok, t.pass.S, 0, { label: `${name} (passed): ` })
    if (fail) spellHits(game, o, fail, t.fail.S, 0, { multipleWounds: t.fail.multipleWounds, label: `${name} (failed): ` })
    return fail
  }
  // WAP O&G p.8 (Curse of da Bad Moon): the rolled Characteristic test, a failure is a Wound which ignores armour saves
  if (t.kind === 'random-stat') {
    const stat = v.touchStat || 'I'; const val = o.models?.[0]?.profile?.[stat] ?? 3; const dice = rollDice(game.rng, n)
    const fail = dice.filter(d => d === 6 || d > val).length
    say(game, 'roll', `${name}: ${n} ${stat} tests for ${o.name} (value ${val}): [${dice.join(' ')}] — ${fail} fail.`)
    if (fail) woundN(game, o, fail, { ignoresArmour: true }, { name })
    return fail
  }
  // WAP O&G p.10 (Foetid Whirlpool): a Dangerous Terrain test per model touched (WAP Rulebook p.73-74: a D6, a 1 is a Wound with no armour save)
  if (t.kind === 'dangerous') {
    const dice = rollDice(game.rng, n); const fail = dice.filter(d => d === 1).length
    say(game, 'roll', `${name}: Dangerous Terrain test for ${n} model${n === 1 ? '' : 's'} of ${o.name}: [${dice.join(' ')}] — ${fail} Wound${fail === 1 ? '' : 's'}, no armour save.`)
    if (fail) woundN(game, o, fail, { ignoresArmour: true }, { name })
    return fail
  }
  const stat = t.stat || 'I' // WAP Beastmen p.6 (Plague Wind) tests Toughness; the Purple Sun (WAP Rulebook p.94) Initiative
  const I = o.models?.[0]?.profile?.[stat] ?? 3
  const dice = rollDice(game.rng, n)
  const fail = dice.filter(d => d === 6 || d > I).length
  say(game, 'roll', `Vortex: ${n} models of ${o.name} test ${stat} ${I} (roll it or under, a 6 fails): [${dice.join(' ')}] — ${fail} fail.`)
  if (fail) woundN(game, o, fail, { ...(t.onFail || {}), multipleWounds: t.onFail?.multipleWounds, ignoresArmour: true }, { name: v.spellName || 'Vortex' })
  return fail
}

// Called as a Magic phase ends. WAP Rulebook p.21: at the end of every subsequent Magic phase each vortex moves;
// p.90-91 (Cascading Fire-Cloak, Shield of Thorns): at the end of each Magic phase enemies in base contact with the
// target take hits.
export function endOfMagicEffects (game) {
  pruneRemains(game)
  for (const v of (game.effects || []).filter(e => e.kind === 'vortex' && e.at)) moveVortex(game, v)
  // WAP Beastmen p.7 / Daemons p.7 (Hysterical Frenzy): while in play, the target suffers D6 Strength 3 hits at the end of each of the caster's Magic phases.
  for (const e of (game.effects || []).filter(e => e.kind === 'end-magic-hits' && e.side === game.active)) {
    const host = unitOf(game, e.unitId)
    if (gone(host)) continue
    const r = rollExpr(game.rng, e.count)
    say(game, 'roll', `${e.spellName || e.spellId}: ${host.name} suffers ${r.text} = ${r.total} Strength ${e.S} hit${r.total === 1 ? '' : 's'}.`)
    spellHits(game, host, r.total, e.S, 0, { noArmour: !!e.ignoresArmour, label: `${e.spellName || e.spellId}: ` })
  }
  for (const e of (game.effects || []).filter(e => e.kind === 'retaliate' && e.when === 'end-of-magic-phase')) {
    const host = unitOf(game, e.unitId)
    if (gone(host)) continue
    for (const o of onTable(game).filter(o => o.side !== host.side && distanceBetween(o, host) <= 0.5)) {
      const r = rollExpr(game.rng, e.count)
      say(game, 'roll', `${e.spellName || e.spellId}: ${o.name} is in base contact with ${host.name}: ${r.text} = ${r.total} Strength ${e.S} hit${r.total === 1 ? '' : 's'}.`)
      spellHits(game, o, r.total, e.S, 0, { flaming: !!e.flaming, label: `${e.spellName || e.spellId}: ` })
    }
  }
}

// Called as any phase ends: Fulminating Flame Cage (WAP Rulebook p.90): if the target moved in the Movement phase, fled
// or pursued, every model suffers a Strength 4 hit and the spell ends. (If it stays put, the spell ends at the start of
// the caster's next Magic phase: spellEffects.expireMagicEffects.)
export function endOfPhaseEffects (game, phase) {
  for (const e of (game.effects || []).filter(e => e.kind === 'triggered-hits')) {
    const u = unitOf(game, e.unitId)
    if (gone(u)) continue
    const moved = phase === 'movement' && u.side === game.active && (u.status.moved || u.status.marched)
    const why = moved ? 'moved' : u.status.fled ? 'fled' : u.status.pursuedIn ? 'pursued' : null
    if (!why) continue
    const n = alive(u).length
    say(game, 'roll', `${e.spellName || e.spellId}: ${u.name} ${why}: ${n} models, each suffers a Strength ${e.S} hit; the spell ends.`)
    spellHits(game, u, n, e.S, 0, { flaming: !!e.flaming, label: `${e.spellName || e.spellId}: ` })
    remove(game, e)
  }
}
