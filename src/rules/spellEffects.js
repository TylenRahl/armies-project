import { runSpecialSpell } from './armySpells.js'
import { loreAttribute } from './loreAttributes.js'
import { findEntry } from './roster.js'
import { hostOf } from './joining.js'
import { rerollSpellCount, runGearSpell } from './gearMagic.js'
// The one interpreter for the data-driven spell effects of src/data/wap/lores.js (rulebook lores WAP Rulebook p.90-94,
// army-book lores WAP <Army> p.N). An effect is plain data; executeSpell runs it and logs every roll and what was
// needed, so the log alone shows the maths. Nothing here rolls except through game.rng.
//
// Effect kinds: hits, augment, hex, grant-rule, heal, test, chain, retaliate, triggered-hits, per-model-roll, contest,
// push, move, flag, transform, rally, comet, vortex, multi, manual.
//   hits   {count:'D6'|'2D6'|n, S, perRank?, flaming?, ignoresArmour?, multipleWounds?, toWound?, target:'unit'|
//           'template-small'|'template-large'|'line'|'single-model'|'every-unit-in-range'|'all-in-contact'|'breath-weapon',
//           countVs?:{rules,count}, countMinus?:'S'|'T'}
//   augment/hex {stat:'S'|'T'|'WS'|'BS'|'I'|'A'|'M'|'Ld'|'toHit'|'toWound'|'armourSave'|..., delta, duration}
//   manual {text}: not expressible; the full spell text is logged for the players to apply.
// Page numbers for the rules each branch follows are given inline.
import { say } from './game.js'
import { rollDice, d3, d6, scatterDie, artilleryDie } from './dice.js'
import { spellHits, templateHits, addEffect, statModFor, grantRulesFor } from './spells.js'
import { applyWounds, applyMultipleWounds, toWoundNeed, saveFor } from './damage.js'
import { polyDist } from './geometry.js'
import { terrainOf } from './terrain.js'
import { testLeadership } from './dice.js'
import { alive, corners, modelSlots, arcOf } from './units.js'
import { targetToughness } from './shooting.js'
import { distanceBetween, centre, isDead, hasRule } from './units.js'
import { onTable } from './game.js'
import { WAP_ARMIES } from '../data/wap/index.js'
import { moveVortex } from './spellPhases.js'
import { unitStrength } from './troops.js'
import { extraEffect, isOrcUnit } from './spellEffectsExtra.js'

// "D6", "2D6", "D3+1", 4 -> {total, dice, text}. (WAP Rulebook p.8 for dice; D3 = D6 halved, rounded up)
export function rollExpr (rng, expr) {
  if (typeof expr === 'number') return { total: expr, dice: [], text: String(expr) }
  const m = String(expr).match(/^(\d*)D([36])(?:([+-])(\d+))?$/i)
  if (!m) return { total: Number(expr) || 0, dice: [], text: String(expr) }
  const n = Number(m[1] || 1)
  const dice = m[2] === '3' ? Array.from({ length: n }, () => d3(rng)) : rollDice(rng, n)
  const adj = m[3] ? (m[3] === '+' ? 1 : -1) * Number(m[4]) : 0
  return { total: dice.reduce((a, b) => a + b, 0) + adj, dice, text: `${expr} [${dice.join('+')}]${adj ? (adj > 0 ? '+' : '') + adj : ''}` }
}

// The units an 'all friendly/enemy units within N"' spell reaches: those within N" of the caster (WAP Rulebook p.92-93), plus the chosen target.
export function unitsWithin (game, caster, who, inches, chosen = null) {
  const host = onTable(game).find(u => u === caster || u.joined?.includes?.(caster)) || caster
  const list = onTable(game).filter(u => (who === 'friendly' ? u.side === caster.side : u.side !== caster.side) && (u === host || distanceBetween(host, u) <= inches))
  if (chosen && !list.includes(chosen)) list.push(chosen)
  return list
}

// The unmodified armour value (4 = 4+) a unit's models save with; 7 when they have none. WAP Rulebook p.90 (Metallic
// Attraction): the unit is judged by the majority of its models. A unit here carries one kit for all its rank and file
// (command models share it), so the majority is that kit's save, via damage.js saveFor.
export function majorityArmourValue (u) {
  const sv = saveFor(u, {})
  return sv && sv.armour >= 1 && sv.armour <= 6 ? sv.armour : 7
}

const STAT_OF = { S: 'S', T: 'T', WS: 'WS', BS: 'BS', I: 'I', A: 'A', M: 'M', Ld: 'Ld', W: 'W' }
const MODS = ['toHit', 'toWound', 'armourSave', 'toHitAgainst', 'reroll']

// the spell data with a chosen boosted version applied (WAP Rulebook p.90-94: "the Wizard can choose to extend ...")
export function withVariant (spell, variantIndex) {
  const v = variantIndex != null ? spell.variants?.[variantIndex] : null
  if (!v) return { castingValue: spell.castingValue, range: spell.range, effect: spell.effect }
  // every effect the boosted version changes is patched (e.g. Pha's Protection: its to-hit mod AND its shooting flag now reach all units)
  const patch = (e) => e.kind === 'multi' ? { ...e, effects: e.effects.map(patch) } : { ...e, ...(v.patch || {}) }
  return { castingValue: v.castingValue, range: v.range || spell.range, effect: v.patch ? patch(spell.effect) : spell.effect, variant: v }
}

function stampEffect (game, caster, spell, ctx, e) {
  return addEffect(game, { ...e, casterId: caster.id, side: caster.side, spellId: spell.id, spellName: spell.name, until: e.duration === 'next-magic-phase' ? 'nextMagicPhase' : e.duration === 'end-of-turn' ? 'endOfTurn' : null, remains: e.duration === 'remains-in-play' || !!spell.remainsInPlay })
}

// Run one effect. `ctx` = { spell, point?, variant?, cast: {total} }. Returns a short result for tests.
export async function runEffect (game, caster, target, e, ctx = {}) {
  const spell = ctx.spell || { id: 'spell', name: 'spell' }
  const rng = game.rng
  // WAP Rulebook p.92-93 (boosted 'all friendly/enemy units within 12"'): run the effect on every eligible unit
  const wide = typeof e.target === 'string' && e.target.match(/^all-(friendly|enemy)-within-(\d+)$/)
  if (wide && e.kind !== 'multi') {
    const out = []
    for (const t of unitsWithin(game, caster, wide[1], Number(wide[2]), target)) out.push(await runEffect(game, caster, t, { ...e, target: 'unit' }, ctx))
    return out
  }
  switch (e.kind) {
    case 'multi': { const out = []; for (const x of e.effects) out.push(await runEffect(game, caster, target, x, ctx)); return out }
    case 'manual':
      say(game, 'bad', `${spell.name}: apply by hand (the engine cannot read this effect). Full text: ${e.text || spell.text}`)
      return { manual: true }
    case 'hits': return hitsEffect(game, caster, target, e, ctx)
    case 'special': return runSpecialSpell(game, caster, target, e.id, ctx.spell, ctx)
    case 'gear': return runGearSpell(game, caster, target, e.gear, ctx.spell) // (a spell only one item casts: gearMagic.js)
    case 'augment': case 'hex': {
      // (e.self: on the caster himself, not the unit he has joined — the Bands of Power, WAP Ratmen: "on Master Night Assassin himself")
      if (e.self) target = caster
      if (!target) return null
      const delta = e.delta
      // WAP Rulebook p.21-22: augments aid friends, hexes hinder enemies; the characteristic bonus/penalty lasts as the spell says
      if (STAT_OF[e.stat]) {
        let d = delta
        if (typeof d === 'string') { const r = rollExpr(rng, d.replace('-', '')); d = -r.total; say(game, 'roll', `${spell.name}: ${r.text} = ${r.total} off ${target.name}'s ${e.stat}.`) }
        let revert = null
        if (e.multiply) { const old = target.models.map(m => m.profile[e.stat]); target.models.forEach(m => { m.profile[e.stat] = Math.min(10, Math.ceil(m.profile[e.stat] * delta)) }); revert = () => target.models.forEach((m, i) => { m.profile[e.stat] = old[i] }) }
        else if (e.set != null) { const old = target.models.map(m => m.profile[e.stat]); target.models.forEach(m => { m.profile[e.stat] = e.set }); revert = () => target.models.forEach((m, i) => { m.profile[e.stat] = old[i] }) }
        else revert = statModFor(game, target, [e.stat], d, e.min ?? 1)
        const rec = stampEffect(game, caster, spell, ctx, { kind: 'stat', unitId: target.id, stat: e.stat, delta: d, duration: e.duration, revert })
        say(game, '', `${spell.name}: ${target.name} ${d >= 0 ? '+' : ''}${d} ${e.stat} (${e.duration}).`)
        return { stat: e.stat, delta: d, effect: rec }
      }
      // to-hit, to-wound, armour save, re-rolls: kept as a record the combat code asks for (modifierFor)
      stampEffect(game, caster, spell, ctx, { kind: 'mod', unitId: target.id, mod: e.stat, delta, what: e.what, rerolls: e.rerolls, which: e.which, set: e.set, duration: e.duration, stacks: e.stacks })
      say(game, '', `${spell.name}: ${target.name} ${e.stat} ${delta >= 0 ? '+' : ''}${delta ?? ''} (${e.duration}).`)
      return { mod: e.stat, delta }
    }
    case 'grant-rule': {
      if (e.self) target = caster // (on the caster himself: the Sunstaff, WAP High Elves p.17)
      if (!target) return null
      const revert = grantRulesFor(target, [e.rule])
      stampEffect(game, caster, spell, ctx, { kind: 'rule', unitId: target.id, rule: e.rule, duration: e.duration, revert })
      say(game, '', `${spell.name}: ${target.name} gains ${e.rule} (${e.duration}).`)
      return { rule: e.rule }
    }
    case 'heal': {
      const r = rollExpr(rng, e.wounds)
      say(game, 'roll', `${spell.name}: ${target?.name || 'the target'} recovers ${r.text} = ${r.total} Wound${r.total === 1 ? '' : 's'}${e.models ? "' worth of slain models" : ''}.`)
      const got = target ? (e.models ? regrow(game, target, r.total) : healWounds(target, r.total)) : 0
      say(game, 'good', `${spell.name}: ${got} Wound${got === 1 ? '' : 's'} restored on ${target?.name || 'nothing'}.`)
      return { healed: got, rolled: r.total }
    }
    case 'retaliate': case 'flag': case 'triggered-hits': case 'transform': case 'comet': case 'rally': case 'move': case 'push': case 'vortex': case 'contest': case 'test-on-action': case 'end-magic-hits':
      return lastingOrSpecial(game, caster, target, e, ctx)
    case 'strip-effects': {
      // WAP High Elves p.4 (Drain Magic): every Remains in Play spell on the unit is dispelled, every spell lasting to the caster's next Magic phase ends.
      if (!target) return null
      const ids = new Set([target.id, ...(target.joined || []).map(c => c.id)])
      const gone = (game.effects || []).filter(x => ids.has(x.unitId) && (x.remains || x.until === 'nextMagicPhase'))
      for (const x of gone) if (x.revert) x.revert()
      game.effects = (game.effects || []).filter(x => !gone.includes(x))
      say(game, 'good', `${spell.name}: ${gone.length} spell effect${gone.length === 1 ? '' : 's'} on ${target.name} ended${gone.length ? ' (' + gone.map(x => x.spellName).join(', ') + ')' : ''}.`)
      return { stripped: gone.length }
    }
    case 'test': return testEffect(game, caster, target, e, ctx)
    // the special characters' item spells (data/wap/itemSpells.js): Wounds with saves as normal; a D6 a model, each 6 a
    // wound with Ignores Armour Saves (Ward saves taken, WAP Rulebook p.46); the Liber Bubonicus's table
    // flags of the caster's own close combat attacks for a while (combat.js weaponFlags reads status.tempAttackFlags): the
    // Sunstaff's "always Hits on the roll of a 2+ in close combat", WAP High Elves p.17
    case 'attack-flags': {
      const t = e.self ? caster : target; if (!t) return null
      const was = { ...(t.status.tempAttackFlags || {}) }
      t.status.tempAttackFlags = { ...was, ...e.flags }
      const revert = () => { const now = { ...(t.status.tempAttackFlags || {}) }; for (const f of Object.keys(e.flags)) { if (was[f] !== undefined) now[f] = was[f]; else delete now[f] } t.status.tempAttackFlags = now }
      stampEffect(game, caster, spell, ctx, { kind: 'attackFlags', unitId: t.id, duration: e.duration, revert })
      say(game, '', `${spell.name}: ${t.name} — ${e.text || Object.keys(e.flags).join(', ')} (${e.duration}).`)
      return { flags: e.flags }
    }
    // WAP Ratmen p.56 (Chief Warlock, the Storm Daemon): an artillery dice of Strength 5 hits with Lightning Attacks; a misfire
    // rolls on the Storm Daemon Misfire Chart: 1-2 a Strength 5 hit on Chief Warlock and on each model in base contact with him (here:
    // one on each enemy unit engaged with his unit), 3-5 no more spells this Magic phase, 6 +D3 power dice
    case 'storm-daemon': {
      const r = artilleryDie(rng)
      if (r !== 'misfire') { say(game, 'roll', `${spell.name}: Artillery dice ${r} — ${r} Strength 5 hits with Lightning Attacks on ${target.name}.`); return { wounds: spellHits(game, target, r, 5, 0, { lightning: true, label: `${spell.name}: ` }) } }
      const m = d6(rng)
      if (m <= 2) { say(game, 'bad', `${spell.name}: MISFIRE — D6 ${m}, ZZZzark: a Strength 5 hit on ${caster.name} and on each model in base contact.`); spellHits(game, caster, 1, 5, 0, { label: 'ZZZzark: ' }); const h = game.units.find(x => x.id === caster.status?.joinedTo) || caster; for (const o of game.units.filter(o => o.side !== caster.side && !o.status.removed && (h.engagedWith?.[o.id] || o.engagedWith?.[h.id]))) spellHits(game, o, 1, 5, 0, { label: 'ZZZzark: ' }) }
      else if (m <= 5) { say(game, 'bad', `${spell.name}: MISFIRE — D6 ${m}, Disruption: ${caster.name} casts no more spells this Magic phase.`); if (caster.wizard) caster.wizard.noMoreThisTurn = true }
      else { const k = d3(rng); if (game.magic) game.magic.power += k; say(game, 'good', `${spell.name}: MISFIRE — D6 ${m}, Full Power: +D3 = ${k} power dice to the pool.`) }
      return { misfire: m }
    }
    // a hit on every enemy model in base contact with the caster (WAP High Elves p.37, the Royal Sceptre of Elvenholm: Strength 5,
    // Flaming Attacks and Multiple Wounds (D3)): the models in contact counted by base width, as combat.js counts them
    case 'contact-hits': {
      const h = game.units.find(x => x.id === caster.status?.joinedTo) || caster
      const foes = game.units.filter(o => o.side !== caster.side && !o.status.removed && !isDead(o) && (h.engagedWith?.[o.id] || o.engagedWith?.[h.id]))
      if (!foes.length) { say(game, '', `${spell.name}: no enemy in base contact.`); return { wounds: 0 } }
      let w = 0
      for (const o of foes) { const n = Math.min(alive(o).length, Math.max(1, Math.ceil((caster.base?.w || 1) / (o.base?.w || 1) - 1e-6))); say(game, 'roll', `${spell.name}: ${n} model${n === 1 ? '' : 's'} of ${o.name} in base contact — Strength ${e.S} hit${n === 1 ? '' : 's'}.`); w += spellHits(game, o, n, e.S, 0, { flaming: !!e.flaming, multipleWounds: e.multipleWounds || null, label: `${spell.name}: ` }) }
      return { wounds: w }
    }
    case 'item-wounds': { const q = rollExpr(rng, e.count); say(game, 'roll', `${spell.name}: ${q.text} = ${q.total} Wounds on ${target.name}, saves as normal.`); return { wounds: spellHits(game, target, q.total, 0, 0, { autoWound: true, label: `${spell.name}: ` }) } }
    case 'per-model-ias': {
      const n = alive(target).length; const dice = rollDice(rng, n); const k = dice.filter(d => d >= e.need).length
      say(game, 'roll', `${spell.name}: a D6 for each of ${n} models in ${target.name}, each ${e.need} a wound: [${dice.join(' ')}] — ${k}.`)
      return { wounds: k ? spellHits(game, target, k, 0, 0, { autoWound: true, noArmour: true, label: `${spell.name}: ` }) : 0 }
    }
    case 'liber-table': {
      const r = d6(rng); const S = r === 1 ? 0 : r <= 4 ? 1 : 2; const n = alive(target).length
      say(game, 'roll', `${spell.name}: D6 = ${r} — ${r === 1 ? 'Squeaking, Squealing Nonsense: no effect' : `${r <= 4 ? 'A Withering Pox' : 'Death Plague'}: each of ${n} models a Strength ${S} hit, Ignores Armour Saves`}.`)
      return { wounds: S ? spellHits(game, target, n, S, 0, { noArmour: true, label: `${spell.name}: ` }) : 0 }
    }
    case 'per-model-roll': {
      const n = target.models?.length || 1
      const dice = rollDice(rng, n); const hit = dice.filter(d => d >= e.need).length
      say(game, 'roll', `${spell.name}: a D6 for each of ${n} models in ${target.name}, need ${e.need}+: [${dice.join(' ')}] — ${hit} suffer a Wound.`)
      if (hit) await woundN(game, target, hit, e.wound, spell)
      return { rolled: dice, wounds: hit }
    }
    case 'chain': {
      const done = new Set(); let cur = target; const out = []
      while (cur && !done.has(cur.id)) {
        done.add(cur.id); out.push(await hitsEffect(game, caster, cur, e.hits, ctx))
        const r = d6(rng); say(game, 'roll', `${spell.name}: leap roll ${r}, need ${e.continueOn}+.`)
        if (r < e.continueOn) break
        cur = onTable(game).filter(u => u.side !== caster.side && !done.has(u.id) && !isDead(u) && distanceBetween(cur, u) <= e.within).sort((a, b) => distanceBetween(cur, a) - distanceBetween(cur, b))[0]
        if (!cur) say(game, '', `${spell.name}: no enemy within ${e.within}" to leap to.`)
      }
      return out
    }
    default:
      return extraEffect(game, caster, target, e, ctx) // O&G and other army-book kinds (spellEffectsExtra.js)
  }
}

function lastingOrSpecial (game, caster, target, e, ctx) {
  const spell = ctx.spell
  // lasting or later-triggered effects are recorded on game.effects; the phase code that triggers them reads them
  const rec = stampEffect(game, caster, spell, ctx, { ...e, unitId: target?.id, point: ctx.point || null, counters: e.startCounters })
  if (e.kind === 'vortex') {
    // WAP Rulebook p.21: placed touching the caster, centre in its front arc; the caster nominates the direction (here: ctx.direction in
    // radians, else straight at the nearest enemy). The first move happens as the spell is cast (p.94, Purple Sun of Xereus).
    const c = centre(caster); const r0 = e.template === 'large' ? 2.5 : 1.5
    const foe = onTable(game).filter(u => u.side !== caster.side).sort((a, b) => distanceBetween(caster, a) - distanceBetween(caster, b))[0]
    // (a template placed where the player clicked goes on the way it was put down: from the caster through that point)
    const away = ctx.point && Math.hypot(ctx.point.x - c.x, ctx.point.y - c.y) > 1e-6 ? Math.atan2(ctx.point.y - c.y, ctx.point.x - c.x) : null
    rec.dir = ctx.direction ?? away ?? (foe ? Math.atan2(centre(foe).y - c.y, centre(foe).x - c.x) : caster.facing)
    rec.at = ctx.point ? { ...ctx.point } : { x: c.x + Math.cos(caster.facing) * (r0 + 1), y: c.y + Math.sin(caster.facing) * (r0 + 1) }
    rec.remains = true; rec.r = r0
    say(game, '', `${spell.name}: the vortex is placed at (${rec.at.x.toFixed(1)}, ${rec.at.y.toFixed(1)}).`)
    moveVortex(game, rec, { first: true })
  } else if (e.kind === 'push' && target) {
    const r = rollExpr(game.rng, e.distance) // WAP Rulebook p.92 (Wind Blast): pushed directly away from the caster
    const a = Math.atan2(target.pos.y - caster.pos.y, target.pos.x - caster.pos.x)
    target.pos = { x: target.pos.x + Math.cos(a) * r.total, y: target.pos.y + Math.sin(a) * r.total }
    say(game, 'roll', `${spell.name}: ${target.name} pushed ${r.text} = ${r.total}" away from ${caster.name} (blocking by terrain or units must be checked by hand).`)
  } else if (e.kind === 'contest' && target) {
    const a = d6(game.rng); const b = d6(game.rng)
    const ct = caster.profile?.Ld ?? caster.models?.[0]?.profile?.Ld ?? 7; const tt = target.models?.[0]?.profile?.Ld ?? 7
    const margin = a + ct - (b + tt)
    say(game, 'roll', `${spell.name}: caster D6 ${a} + Ld ${ct} = ${a + ct} against target D6 ${b} + Ld ${tt} = ${b + tt}: ${margin > 0 ? margin : 0} Wound(s), no armour saves.`)
    if (margin > 0) woundN(game, target, margin, { ignoresArmour: true }, spell)
  } else say(game, '', `${spell.name}: ${e.kind} recorded${target ? ` on ${target.name}` : ''} (${e.duration || 'instant'}).`)
  return { recorded: rec }
}

export async function woundN (game, t, n, w, spell) {
  if (w.multipleWounds) {
    const each = Array.from({ length: n }, () => w.multipleWounds === 'D3' ? d3(game.rng) : d6(game.rng))
    return applyMultipleWounds(game, t, each, `${spell.name} Multiple Wounds (${w.multipleWounds})`) // WAP Rulebook p.91 etc.
  }
  return applyWounds(game, t, n, spell.name)
}

async function testEffect (game, caster, target, e, ctx) {
  const spell = ctx.spell
  if (!target) return null
  if (e.target?.startsWith('template')) return templateEffect(game, caster, e, ctx, (g, u, n) => testModels(g, u, e, spell, n))
  return testModels(game, target, e, spell, target.models?.length || 1)
}
// each model rolls a D6 and must roll the stat or under (WAP Rulebook p.8: characteristic test, a 6 always fails)
function testModels (game, t, e, spell, n) {
  const val = t.models?.[0]?.profile?.[e.stat] ?? 3
  const dice = rollDice(game.rng, n)
  const failed = dice.filter(d => d === 6 || d > val).length
  say(game, 'roll', `${spell.name}: ${e.stat} test for ${n} models of ${t.name} (value ${val}, roll it or under, 6 always fails): [${dice.join(' ')}] — ${failed} fail.`)
  if (failed) woundN(game, t, failed, e.onFail || {}, spell)
  return { dice, failed }
}

// a round template: placed at ctx.point, scattered when the effect says so (scatter dice for direction, WAP Rulebook p.8)
async function templateEffect (game, caster, e, ctx, onHit) {
  const small = e.target === 'template-small'
  const r = small ? 1.5 : 2.5 // WAP Rulebook p.8: small round template 3" across, large 5"
  let at = ctx.point ? { ...ctx.point } : centre(ctx.targetUnit || caster)
  const start = { ...at }
  if (e.scatter) {
    // 'artillery': scatters like a stone thrower (WAP Beastmen p.6 Plague Squall): the artillery dice gives the distance; a Misfire leaves it where it is
    const dist = e.scatter === 'artillery' ? (() => { const a = artilleryDie(game.rng); return { total: a === 'misfire' ? 0 : a, text: `artillery ${a}` } })() : rollExpr(game.rng, e.scatter); const s = scatterDie(game.rng)
    if (!s.hit) { const rad = (s.angle - 90) * Math.PI / 180; at = { x: at.x + Math.cos(rad) * dist.total, y: at.y + Math.sin(rad) * dist.total } }
    say(game, 'roll', `${ctx.spell.name}: ${e.scatter} = ${dist.total}", scatter dice ${s.hit ? 'Hit! (stays)' : s.angle + ' degrees'}; template now at (${at.x.toFixed(1)}, ${at.y.toFixed(1)}).`)
  }
  let poly = null
  if (e.sweep && (start.x !== at.x || start.y !== at.y)) { // models touched from start to end: a capsule around the path
    const a = Math.atan2(at.y - start.y, at.x - start.x); const nx = -Math.sin(a) * r; const ny = Math.cos(a) * r
    poly = [{ x: start.x + nx, y: start.y + ny }, { x: at.x + nx, y: at.y + ny }, { x: at.x - nx, y: at.y - ny }, { x: start.x - nx, y: start.y - ny }]
  }
  return templateHits(game, at, r, e.S ?? 0, 0, { poly, flaming: !!e.flaming, noArmour: !!e.ignoresArmour, label: `${ctx.spell.name}: `, onHit, enemyOf: null })
}

async function hitsEffect (game, caster, target, e, ctx) {
  const spell = ctx.spell; const rng = game.rng
  if (e.target?.startsWith('template')) return templateEffect(game, caster, e, ctx, (g, u, n) => spellHits(g, u, n, e.S, 0, { flaming: e.flaming, noArmour: e.ignoresArmour, label: `${spell.name}: `, template: true }))
  if (!target) return null
  let expr = (e.perUnitNear || e.perUS) ? 0 : e.count // (those two roll their own dice below)
  // (countInHost: more hits while the caster is in a unit of that kind and size — Cave King's Prodder, D6 in a Night Goblin unit of 5+)
  if (e.countInHost) { const h = game.units.find(x => x.id === caster.status?.joinedTo); if (h && new RegExp(e.countInHost.re, 'i').test(`${h.name} ${h.entryId || ''}`) && alive(h).length >= e.countInHost.minModels) expr = e.countInHost.count }
  const vs = e.countVs && [...target.special || []].some(r => e.countVs.rules.some(x => r.startsWith(x)))
  if (vs) expr = e.countVs.count
  // WAP Rulebook p.91 (Awakening of the Wood): within 3" of a forest the hits are 2D6; ctx.nearForest overrides, else read from the terrain
  const forest = ctx.nearForest ?? (e.countIf?.nearTerrain ? nearForest(game, target, e.countIf.within ?? 3) : false)
  if (e.countIf?.nearTerrain && forest) expr = e.countIf.count
  let r = rollExpr(rng, expr)
  r = await rerollSpellCount(game, caster, spell, r, () => rollExpr(rng, expr))
  // WAP Rulebook p.92 (Fate Manipulation): a re-roll token lets the Wizard re-roll one die of the number of hits (here: the lowest, when it is a 1 or 2)
  if (r.dice.length && game.magic?.rerollsBy?.[caster.id] > 0) {
    const lo = Math.min(...r.dice)
    if (lo <= 2) { const i = r.dice.indexOf(lo); const nd = d6(rng); say(game, 'roll', `${spell.name}: Fate Manipulation re-rolls a ${lo} to a ${nd}.`); r.dice[i] = nd; r.total += nd - lo; game.magic.rerollsBy[caster.id]-- }
  }
  let n = r.total
  if (e.perModel) { n = r.total * alive(target).length; say(game, 'roll', `${spell.name}: ${r.text} for each of ${alive(target).length} models = ${n} hits.`) } // WAP High Elves p.4 (Flames of the Phoenix): every model takes a hit
  // WAP O&G p.5 (Wrath of Brawn): the dice are rolled once for every friendly unit of 10+ Orc models within 6" of the caster
  if (e.perUnitNear) {
    const k = unitsWithin(game, caster, 'friendly', e.perUnitNear.within).filter(u => isOrcUnit(u) && alive(u).length >= e.perUnitNear.minModels).length
    let tot = 0; const parts = []
    for (let i = 0; i < k; i++) { const q = rollExpr(rng, e.count); tot += q.total; parts.push(q.text) }
    n = tot; say(game, 'roll', `${spell.name}: ${k} friendly Orc unit${k === 1 ? '' : 's'} of ${e.perUnitNear.minModels}+ models within ${e.perUnitNear.within}": ${parts.join(', ') || 'no dice'} = ${n} hits.`)
  }
  // WAP O&G p.10 (The Great Green Spite): the dice are rolled once per 10 points of the Wizard's (and his unit's) Unit Strength, at most 4
  if (e.perUS) {
    const host = onTable(game).find(u => u === caster || u.joined?.includes?.(caster)) || caster
    const us = unitStrength(host); const k = Math.min(e.perUS.max, Math.floor(us / e.perUS.per))
    let tot = 0; for (let i = 0; i < k; i++) tot += rollExpr(rng, e.count).total
    n = tot; say(game, 'roll', `${spell.name}: Unit Strength ${us} gives ${k} x ${e.count} = ${n} hits.`)
  }
  if (e.perRank) { const ranks = Math.max(1, Math.ceil((target.models?.length || 1) / (target.files || 1))); n = r.total * ranks; say(game, 'roll', `${spell.name}: ${r.text} for each of ${ranks} ranks = ${n} hits.`) }
  if (e.countMinus) { const v = target.models?.[0]?.profile?.[e.countMinus] ?? 3; n = Math.max(0, r.total - v); say(game, 'roll', `${spell.name}: ${r.text} minus ${e.countMinus} ${v} = ${n} hits.`) }
  let S = e.S
  if (typeof S === 'string') { const q = rollExpr(rng, S); S = q.total; say(game, 'roll', `${spell.name}: Strength ${q.text}.`) }
  // WAP Rulebook p.93 (Banishment): 4 + the other Light Wizards within 12" of the caster
  if (e.SPlus === 'light-wizards-within-12') { const k = ctx.lightWizardsNear ?? lightWizardsNear(game, caster); S = 4 + k; say(game, '', `${spell.name}: ${k} other Light Wizard${k === 1 ? '' : 's'} within 12", Strength ${S}.`) }
  if (!e.perRank && !e.countMinus && !e.perUnitNear && !e.perUS && !e.perModel) say(game, 'roll', `${spell.name}: ${r.text} = ${n} Strength ${S} hit${n === 1 ? '' : 's'} on ${target.name}${vs ? ' (Daemonic/Undead/Vampiric: more hits)' : ''}.`)
  if (e.target === 'breath-weapon' || e.target === 'line') say(game, '', `${spell.name}: ${e.target} spell: place the template and resolve its hits on each unit by hand if the engine cannot place it.`)
  if (e.toWound === 'target-armour-save' || typeof e.toWound === 'number') {
    // WAP Rulebook p.90 (Searing Doom) / p.94 (Caress of Laniph): the To Wound score is fixed; no armour save
    const sv = e.toWound === 'target-armour-save' ? (ctx.armourSaveOf ? ctx.armourSaveOf(target) : (majorityArmourValue(target) <= 6 ? majorityArmourValue(target) : null)) : e.toWound
    if (!sv) { say(game, '', `${spell.name}: ${target.name} has no armour save, so it cannot be wounded.`); return { hits: n, wounds: 0 } }
    const dice = rollDice(rng, n); const w = dice.filter(d => d >= sv).length
    say(game, 'roll', `${spell.name}: To Wound need ${sv}+ (fixed): [${dice.join(' ')}] — ${w} wounds, armour saves ignored.`)
    if (w) await woundN(game, target, w, e, spell)
    return { hits: n, wounds: w, need: sv }
  }
  // WAP Rulebook p.90 (Kindleflame): every Lore of Fire spell is a Flaming Attack
  const ap = -Math.max(0, ...(e.rules || []).map(x => Number((String(x).match(/^Armour Piercing \((\d)\)/) || [])[1] || 0))) // AP is the old negative number (WAP Rulebook p.27-28)
  // WAP Rulebook (The Amber Spear): a single hit that goes through the ranks like a bolt thrower's bolt — if the first model is slain,
  // the next rank is struck at Strength -1, and so on until a model survives or the ranks run out. Drawn rank by rank (view/shotFx.js pierce)
  if (e.penetrates && n === 1) {
    const slots = modelSlots(target)
    const flank = ['left', 'right'].includes(arcOf(target, caster.pos))
    const lineOf = q => flank ? q.file : q.rank
    let lines = [...new Set(slots.map(lineOf))].sort((x, y) => x - y)
    if (arcOf(target, caster.pos) === 'rear') lines = lines.reverse()
    const path = []; let stopped = false; let total = 0
    for (let i = 0; i < lines.length; i++) {
      const Si = S - i
      if (Si <= 0) break
      const inLine = slots.filter(q => lineOf(q) === lines[i]).sort((x, y) => flank ? x.rank - y.rank : x.file - y.file)
      const at = inLine[Math.floor(inLine.length / 2)]?.at
      if (at) path.push({ x: at.x, y: at.y })
      const before = alive(target).length
      total += spellHits(game, target, 1, Si, ap, { noArmour: !!e.ignoresArmour, flaming: !!e.flaming, multipleWounds: e.multipleWounds || null, label: `${spell.name} (rank ${i + 1}, Strength ${Si}): ` })
      if (isDead(target) || target.status.removed) break
      if (alive(target).length >= before) { say(game, 'roll', `${spell.name}: the model is not slain: it stops here.`); stopped = true; break }
    }
    game.onShot?.({ kind: 'pierce', shooter: caster, target, weapon: spell.name, key: null, path, stopped })
    return { hits: n, S, wounds: total }
  }
  const wounds = spellHits(game, target, n, S, ap, { noArmour: !!e.ignoresArmour, flaming: !!e.flaming || spell.lore === 'fire', multipleWounds: e.multipleWounds || null, poisoned: !!e.poisoned, label: `${spell.name}: ` })
  return { hits: n, S, wounds }
}

// Expire spell effects when the caster's next Magic phase starts (WAP Rulebook p.90-94: "until the start of the caster's next Magic phase")
export function expireMagicEffects (game, side) {
  const keep = []
  for (const e of game.effects || []) {
    if (e.until === 'nextMagicPhase' && e.side === side) { if (e.revert) e.revert(); continue }
    keep.push(e)
  }
  game.effects = keep
}
// Sum of a modifier recorded by spells on a unit (to hit, to wound, armour save), for the combat code to ask
export const modifierFor = (game, unit, mod) => (game.effects || []).filter(e => e.kind === 'mod' && e.unitId === unit.id && e.mod === mod).reduce((a, e) => a + (e.delta || 0), 0)

// Cast-time lore attribute adjustments. WAP Rulebook p.90 (Metallic Attraction), p.91 (Wildheart)
export function castingValueAdjust (lore, target, base) {
  const a = lore?.attribute?.effect
  if (!a || !target) return base
  if (a.kind === 'cv-mod' && a.when === 'target-troop-type' && (target.troopType || []).some(t => a.types.some(x => String(t).includes(x.replace(/s$/, ''))))) return Math.max(2, base + a.delta)
  if (a.kind === 'cv-mod' && a.when === 'majority-armour-save') {
    const sv = majorityArmourValue(target) // WAP Rulebook p.90: the majority of the unit's models, close combat armour save
    const band = sv <= 6 ? a.bands.find(b => sv >= b.from && sv <= b.to) : null
    return band ? Math.max(2, base + band.delta) : base
  }
  return base
}
// Other Wizards that know Lore of Light spells within 12" of the caster, not counting the caster (WAP Rulebook p.93, Banishment)
export function lightWizardsNear (game, caster) {
  const host = onTable(game).find(u => u === caster || u.joined?.includes?.(caster)) || caster
  return game.units.filter(w => w !== caster && w.placed && !w.status.removed && !isDead(w) && w.wizard && [w.wizard.lore, w.wizard.lore2].includes('light') && distanceBetween(host, w) <= 12).length
}
// Is the unit within `inches` of a forest (wood terrain)? WAP Rulebook p.91 (Awakening of the Wood: 3")
export function nearForest (game, u, inches) {
  return terrainOf(game).some(f => f.kind === 'wood' && polyDist(corners(u), f.poly) <= inches)
}
// Cast-time lore attribute that comes BEFORE the casting roll: Focus of Will, WAP Rulebook p.92: a Leadership test, +1 to the casting result if
// passed, -1 if failed. Returns the adjustment (0 when the lore has no such attribute).
export function preCastAdjust (game, caster, lore) {
  const a = lore?.attribute?.effect
  if (a?.kind !== 'pre-cast-test') return 0
  const ld = Math.max(0, ...alive(caster).map(m => m.profile?.Ld ?? 0)) || 7
  const t = testLeadership(game.rng, ld)
  say(game, 'roll', `${lore.attribute.name}: Leadership test ${t.dice.join('+')} = ${t.total} against ${ld} — ${t.passed ? 'passed, +1 to the casting result' : 'failed, -1 to the casting result'}.`)
  return t.passed ? a.onPass : a.onFail
}
// Attributes that fire on a successful cast (Lifebloom p.91, Fate Manipulation p.92, Smoke and Mirrors p.93)
export function onCastAttribute (game, caster, lore, spell, ctx = {}) {
  // WAP Desert Dead p.5 (The Restless Dead): an augment or conveyance from the Lore of Old Desert restores the target's dead:
  // Core units but chariots D6+1 Wounds, Special units, chariots and monstrous cavalry D3, others 1 (+1 under the Eternal)
  if (lore?.id === 'desert-dead-old-desert' && ['augment', 'conveyance'].includes(spell.spellType)) {
    const t = ctx.target || hostOf(game, caster) || caster
    const chariot = /Chariot/.test((t.troopType || []).join(' '))
    const slot = (() => { try { return findEntry(t.army, t.entryId)?.category } catch { return null } })()
    const n = (slot === 'core' && !chariot ? d6(game.rng) + 1 : slot === 'special' || chariot || /Monstrous Cavalry/.test((t.troopType || []).join(' ')) ? Math.ceil(d6(game.rng) / 2) : 1) + (caster.status.eternalDead || 0)
    say(game, 'good', `The Restless Dead: ${t.name} recovers ${n} Wounds' worth of models.`)
    regrow(game, t, n)
  }
  const a = lore?.attribute?.effect
  if (!a) return
  const name = lore.attribute.name
  if (a.kind === 'on-cast' && a.heal) {
    // WAP Rulebook p.91 (Lifebloom): the Wizard, or a friendly model within 12", recovers one lost Wound (its own unit first, then the nearest friend with a loss)
    const host = onTable(game).find(u => u === caster || u.joined?.includes?.(caster)) || caster
    const cands = [host, ...onTable(game).filter(u => u !== host && u.side === caster.side && distanceBetween(host, u) <= 12)]
    const hurt = cands.find(u => alive(u).some(m => m.wounds < (m.startW || 1)) || u.models.some(m => m.wounds <= 0 && m.startW > 1 && false))
    if (hurt) { healWounds(hurt, a.heal.wounds || 1); say(game, 'good', `${name}: ${hurt.name} recovers a lost Wound.`) } else say(game, '', `${name}: no friendly model within 12" has lost a Wound.`)
  } else if (a.kind === 'on-cast' && a.roll) {
    // WAP Rulebook p.92 (Fate Manipulation): a D6 on each success; 4+ gives this Wizard one re-roll for the rest of the phase (spent by castSpell on the casting dice, or by a hits spell on its number of hits)
    const r = d6(game.rng); say(game, 'roll', `${name}: D6 = ${r}, need ${a.need}+ — ${r >= a.need ? 'one re-roll this Magic phase (casting result or number of hits)' : 'no re-roll'}.`)
    if (r >= a.need && game.magic) { game.magic.rerollsBy = game.magic.rerollsBy || {}; game.magic.rerollsBy[caster.id] = (game.magic.rerollsBy[caster.id] || 0) + 1 }
  } else if (a.kind === 'post-cast-move') {
    // WAP Rulebook p.93 (Smoke and Mirrors): the Wizard may make a Fly (10) move, not a march, even in combat. The player picks the end point:
    // smokeAndMirrorsMove(game, caster, point) does it (<= 10" straight, not onto another unit).
    game.magic && (game.magic.smoke = { casterId: caster.id, fly: a.fly })
    say(game, '', `${name}: ${caster.name} may now make a Fly (${a.fly}) move (no march), even in combat.`)
  } else if (a.kind === 'on-resolve' && ctx.unsaved > 0) {
    // WAP Rulebook p.93 (Life Leeching): a D6 per unsaved wound; each 6 adds a die to the army's power pool
    const dice = rollDice(game.rng, ctx.unsaved); const k = dice.filter(d => d === a.on).length
    if (k && game.magic && game.magic.active === caster.side) game.magic.power += k * a.addPowerDie
    say(game, 'roll', `${name}: a D6 per unsaved wound [${dice.join(' ')}] — ${k} six${k === 1 ? '' : 'es'}, +${k * a.addPowerDie} power ${k === 1 ? 'die' : 'dice'}.`)
  } else if (a.kind === 'cumulative-ward') {
    // WAP High Elves p.4 (Shield of Magehold): a Magical Ward (6+) for the caster and their unit until the caster's next Magic phase, one step better per success (floor 2+: a 1 always fails)
    const host = onTable(game).find(u => u === caster || u.joined?.includes?.(caster)) || caster
    const n = (game.effects || []).filter(x => x.kind === 'sapheryWard' && x.casterId === caster.id).length + 1
    addEffect(game, { kind: 'sapheryWard', unitId: host.id, casterId: caster.id, side: caster.side, spellName: name, until: 'nextMagicPhase' })
    say(game, 'good', `${name}: ${host.name} gains a Magical Ward (${Math.max(a.floor, a.start - n + 1)}+) until the start of the next Magic phase.`)
  } else if (a.kind === 'steal-dispel') {
    // WAP O&G p.7 (Little War Cry!, Bad Moon, Spider God attribute): after a successful cast a D6; on a 6 a die moves from the opponent's dispel pool to this power pool
    const d = d6(game.rng)
    if (d === a.on && game.magic) {
      if (game.magic.dispel > 0) { game.magic.dispel--; game.magic.power++; say(game, 'roll', `${name}: D6 = 6: a dispel die is stolen into the power pool.`) } else say(game, 'roll', `${name}: D6 = 6 but the dispel pool is empty.`)
    } else say(game, 'roll', `${name}: D6 = ${d}, no dice stolen.`)
  } else if (a.kind === 'on-cast-stats') {
    // WAP Beastmen p.5 (Lore of Chaos attribute): WS, T and Ld +1 for the caster until the start of its next Magic phase
    for (const st of a.stats) { const revert = statModFor(game, caster, [st], a.delta, 1); addEffect(game, { kind: 'stat', unitId: caster.id, stat: st, delta: a.delta, casterId: caster.id, side: caster.side, spellName: name, until: 'nextMagicPhase', revert }) }
    say(game, 'good', `${name}: ${caster.name} +${a.delta} ${a.stats.join(', ')} until the start of its next Magic phase.`)
  } else if (a.kind === 'on-cast-roll-wound') {
    // WAP Beastmen p.6 (Lore of Plague attribute): D6, on a 6 the Wizard gains +1 Wound for the rest of the game
    const d = d6(game.rng)
    if (d >= a.on) { for (const m of caster.models) { if (m.profile && typeof m.profile.W === 'number') m.profile.W++; m.startW = (m.startW || 1) + 1; m.wounds++ } }
    say(game, 'roll', `${name}: D6 = ${d}, need ${a.on}+ — ${d >= a.on ? caster.name + ' gains +1 Wound for the rest of the game' : 'nothing'}.`)
  } else if (a.kind === 'on-cast-hits-foe') {
    // WAP Beastmen p.7 (Lore of Excess attribute): a spell cast on an enemy unit leaves it D6 Strength 3 hits afterwards
    const tg = ctx.target
    if (tg && tg.side !== caster.side) { const r = rollExpr(game.rng, a.count); say(game, 'roll', `${name}: ${tg.name} suffers ${r.text} = ${r.total} Strength ${a.S} hits.`); spellHits(game, tg, r.total, a.S, 0, { label: `${name}: ` }) }
  } else if (a.kind === 'on-cast-power-on-six') {
    // WAP Beastmen p.8 (Lore of Change attribute): a Power die for each natural 6 rolled on the casting dice
    const k = (ctx.dice || []).filter(x => x === 6).length
    if (k && game.magic) game.magic.power += k
    say(game, 'roll', `${name}: ${k} natural six${k === 1 ? '' : 'es'} on the casting dice: +${k} Power dice.`)
  } else if (a.kind === 'on-cast-flag') {
    // WAP Beastmen p.4 (Lore of the Wild attribute): cumulative +1 Leadership for Primal Fury tests of friendly units within 6" next close combat phase
    addEffect(game, { kind: 'flag', flag: a.flag, delta: 1, casterId: caster.id, side: caster.side, spellName: name, until: 'endOfTurn' })
    say(game, '', `${name}: friendly Primal Fury units within 6" gain a cumulative +1 Leadership for Primal Fury tests this turn.`)
  } else if (a.kind === 'on-cast-foe-hex') {
    // WAP Ratmen p.4-6 (Ruin, Plague, Stealth attributes), Frostland p.5 (Tempest: every enemy within 12"), p.6 (Hags: only for hex spells):
    // the attribute's penalty falls on the enemy unit the spell affected (or, with `within`, every enemy unit that close to the Wizard)
    if (a.onlyHex && spell.spellType !== 'hex') return
    const victims = a.within ? unitsWithin(game, caster, 'enemy', a.within) : (ctx.target && ctx.target.side !== caster.side ? [ctx.target] : [])
    for (const v of victims) runEffect(game, caster, v, a.effect, { spell: { id: lore.id, name } })
  } else if (a.kind === 'on-cast-self-rule') {
    // WAP Frostland p.4 (Lore of Ice): the Wizard and the unit it is with gain the rule until the start of its next Magic phase
    const host = onTable(game).find(u => u === caster || u.joined?.includes?.(caster)) || caster
    runEffect(game, caster, host, { kind: 'grant-rule', rule: a.rule, duration: 'next-magic-phase' }, { spell: { id: lore.id, name } })
  } else if (a.kind === 'on-resolve-regrow' && ctx.unsaved > 0) {
    // WAP Chaos Daemons p.5-8 (Lore attributes): a D6 per unsaved Wound; on a 5+ one friendly unit of the god's Daemons within 12" regains 1 Wound's worth of models
    const dice = rollDice(game.rng, ctx.unsaved); const k = dice.filter(d => d >= a.on).length
    say(game, 'roll', `${name}: a D6 per unsaved Wound [${dice.join(' ')}], need ${a.on}+ — ${k} success${k === 1 ? '' : 'es'}.`)
    const pool = unitsWithin(game, caster, 'friendly', 12).filter(u => !isDead(u) && (!a.tag || (WAP_ARMIES[u.army]?.units?.find(x => x.id === u.entryId)?.name || u.name || '').includes(a.tag) || hasRule(u, a.tag)))
    for (let i = 0; i < k && pool.length; i++) say(game, 'good', `${name}: ${pool[0].name} regains ${regrow(game, pool[0], 1)} Wound's worth of models.`)
  } else if (a.kind === 'manual' && !loreAttribute(game, caster, lore, spell, ctx, { run: runEffect, within: unitsWithin })) say(game, '', `${name} (lore attribute, apply by hand): ${lore.attribute.text}`)
}
// Smoke and Mirrors move (WAP Rulebook p.93): the Wizard's unit flies up to 10" to `point`; refused if further or onto another unit.
export function smokeAndMirrorsMove (game, caster, point) {
  const s = game.magic?.smoke
  if (!s || s.casterId !== caster.id) return { ok: false, reason: 'no Smoke and Mirrors move is available' }
  const d = Math.hypot(point.x - caster.pos.x, point.y - caster.pos.y)
  if (d > s.fly) return { ok: false, reason: `${d.toFixed(1)}" is more than ${s.fly}"` }
  const old = caster.pos; caster.pos = { ...point }
  if (onTable(game).some(o => o !== caster && polyDist(corners(o), corners(caster)) < 1e-6)) { caster.pos = old; return { ok: false, reason: 'that would overlap another unit' } }
  game.magic.smoke = null
  say(game, '', `${caster.name} flies ${d.toFixed(1)}" (Smoke and Mirrors, WAP Rulebook p.93).`)
  return { ok: true }
}

// Throne of Vines (WAP Rulebook p.91): while in play on the Wizard, its later Life spells are improved. `up` is the effect's `upgrades` entry.
function throneUpgrade (e, up) {
  if (e.kind === 'multi') return { ...e, effects: e.effects.map(x => throneUpgrade(x, up)) }
  const o = { ...e }
  if (up.S != null && e.kind === 'hits') o.S = up.S
  if (up.delta != null && (e.kind === 'augment' || e.kind === 'hex')) o.delta = up.delta
  if (up.wounds && e.kind === 'heal') o.wounds = up.wounds
  if (up.regenBonus && e.kind === 'grant-rule') o.rule = e.rule.replace(/\((\d)\+\)/, (_, n) => `(${Math.max(2, Number(n) - up.regenBonus)}+)`)
  return o
}
export const throneOf = (game, caster) => (game.effects || []).find(x => x.kind === 'flag' && x.flag === 'throne-of-vines' && x.casterId === caster.id)

// Execute a whole spell: chosen boosted version, then its effect on `target` (a unit) or at ctx.point.
export async function executeSpell (game, caster, spell, target, ctx = {}) {
  const v = withVariant(spell, ctx.variantIndex)
  say(game, '', `${spell.name} (${spell.source}) resolves${v.variant ? ' in its boosted version' : ''}.`)
  let effect = v.effect
  const th = throneOf(game, caster)
  const key = th && Object.keys(th.upgrades || {}).find(k => spell.id.endsWith('-' + k))
  if (key) { effect = throneUpgrade(effect, th.upgrades[key]); say(game, '', `Throne of Vines (WAP Rulebook p.91) improves ${spell.name}.`) }
  const res = await runEffect(game, caster, target, effect, { ...ctx, spell })
  // WAP Rulebook p.90 (Kindleflame): a Fire direct damage / magic missile at a unit already hit by one this Magic phase: an extra D6 hits
  if (spell.lore === 'fire' && ['direct damage', 'magic missile'].includes(spell.spellType) && target?.id && game.magic) {
    game.magic.fireHit = game.magic.fireHit || []
    if (game.magic.fireHit.includes(target.id) && res?.S != null) {
      const x = d6(game.rng); say(game, 'roll', `Kindleflame (WAP Rulebook p.90): ${target.name} was already hit by Fire this phase: an additional D6 = ${x} Strength ${res.S} hits.`)
      res.extraWounds = spellHits(game, target, x, res.S, 0, { flaming: true, label: 'Kindleflame: ' })
    }
    game.magic.fireHit.push(target.id)
  }
  // WAP Rulebook p.93 (Life Leeching) reads the unsaved wounds the spell caused
  const unsaved = (Array.isArray(res) ? res : [res]).reduce((a, x) => a + (Number(x?.wounds) || 0) + (Number(x?.extraWounds) || 0), 0)
  return Object.assign(Array.isArray(res) ? res : res || {}, { unsavedWounds: unsaved })
}

// Recover lost Wounds on living models (WAP Rulebook p.91, Lifebloom). Returns how many came back.
export function healWounds (u, n) {
  let got = 0
  for (const m of alive(u)) while (got < n && m.wounds < (m.startW || 1)) { m.wounds++; got++ }
  return got
}
// Regrowth, WAP Rulebook p.91: Wounds' worth of slain models, in the order command group, then multiple-Wound rank and
// file healed, then slain rank and file returned; never beyond starting size, never characters (cavalry count as 2).
export function regrow (game, u, n) {
  let left = n; let got = 0
  const cav = /cavalry/i.test((u.troopType || []).join(' ')) ? 2 : 1
  const revive = m => { const cost = (m.startW || 1) * (m.role === 'rank' ? cav : 1); if (cost > left) return false; m.wounds = m.startW || 1; left -= cost; got += cost; if (m.role !== 'rank') u.status[`lost_${m.role}`] = false; return true }
  for (const m of u.models.filter(x => x.wounds <= 0 && ['champion', 'standard', 'musician'].includes(x.role))) revive(m)
  for (const m of alive(u)) while (left > 0 && m.wounds < (m.startW || 1)) { m.wounds++; left--; got++ }
  for (const m of u.models.filter(x => x.wounds <= 0 && x.role === 'rank')) if (!revive(m)) break
  return got
}
