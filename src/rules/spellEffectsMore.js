// More spell-effect kinds, each needed by several army-book lores (Beastmen and Daemons of Chaos share the four Chaos lores,
// Kislev, Skaven and others reuse them): wound, ld-wounds, hits-until-pass, hits-plus, hits-then, power-dice, contact-hex, by-side,
// gate, boost-roll, self-attacks, glean, drain-heal, wound-or-heal. spellEffectsExtra.extraEffect hands any kind in MORE_KINDS
// here. Every die goes through game.rng and is logged with what was needed. Distances are inches.
import { say } from './game.js'
import { rollDice, d6, d3, testLeadership } from './dice.js'
import { rollExpr, woundN, runEffect, regrow, unitsWithin } from './spellEffects.js'
import { spellHits, statModFor, addEffect } from './spells.js'
import { combatToHit } from './combat.js'
import { alive, centre, distanceBetween, isDead } from './units.js'
import { onTable as tableUnits } from './game.js'

export const MORE_KINDS = new Set(['wound', 'ld-wounds', 'hits-until-pass', 'hits-plus', 'hits-then', 'power-dice', 'contact-hex', 'by-side', 'gate', 'boost-roll', 'self-attacks', 'glean', 'drain-heal', 'wound-or-heal'])

const ldOf = t => Math.max(0, ...alive(t).map(m => m.profile?.Ld ?? 0)) || 7
const isFriend = (caster, t) => t.side === caster.side

export async function moreEffect (game, caster, target, e, ctx = {}) {
  const spell = ctx.spell || { id: 'spell', name: 'spell' }
  const rng = game.rng
  switch (e.kind) {
    // "The target suffers N Wound(s) which Ignores Armour saves" (WAP Beastmen p.6 Magnificent Buboes; Fold Reality p.8: no saves allowed).
    case 'wound': {
      if (!target) return null
      const r = rollExpr(rng, e.count ?? 1)
      say(game, 'roll', `${spell.name}: ${target.name} suffers ${r.text} = ${r.total} Wound${r.total === 1 ? '' : 's'}, no saves.`)
      if (r.total) await woundN(game, target, r.total, { ignoresArmour: true }, spell)
      return { wounds: r.total }
    }
    // Leadership test on the target's own unmodified Leadership; one Wound (no armour) per point failed by (WAP Beastmen p.4 Devolve, p.7 Pavane of Slaanesh).
    case 'ld-wounds': {
      if (!target) return null
      const ld = ldOf(target)
      // e.dice: Gift of the Winter Wind (WAP Kislev p.5) takes the test on 3D6
      const t = e.dice ? (() => { const dd = rollDice(rng, e.dice); const total = dd.reduce((a, b) => a + b, 0); return { dice: dd, total, passed: total <= ld } })() : testLeadership(rng, ld)
      const by = t.passed ? 0 : t.total - ld
      say(game, 'roll', `${spell.name}: Leadership test for ${target.name}: ${t.dice.join('+')} = ${t.total} against ${ld} — ${t.passed ? 'passed, no Wounds' : `failed by ${by}: ${by} Wound${by === 1 ? '' : 's'}, no armour saves`}.`)
      if (by > 0) await woundN(game, target, by, { ignoresArmour: true }, spell)
      return { failedBy: by, need: ld, rolled: t.total }
    }
    // Hits, then the target must keep testing (Leadership or Toughness) and suffers the same number of hits again until it passes
    // or is removed (WAP Beastmen p.6 Rancid Visitations: Toughness; p.7 Slicing Shards: Leadership).
    case 'hits-until-pass': {
      if (!target) return null
      let total = 0
      for (let i = 0; i < 30 && !isDead(target) && alive(target).length; i++) {
        const r = rollExpr(rng, e.count)
        say(game, 'roll', `${spell.name}: ${r.text} = ${r.total} Strength ${e.S} hit${r.total === 1 ? '' : 's'} on ${target.name}.`)
        total += spellHits(game, target, r.total, e.S, 0, { noArmour: !!e.ignoresArmour, label: `${spell.name}: ` }) || 0
        if (isDead(target) || !alive(target).length) break
        let pass
        if (e.stat === 'Ld') { const ld = ldOf(target); const t = testLeadership(rng, ld); pass = t.passed; say(game, 'roll', `${spell.name}: Leadership test ${t.dice.join('+')} = ${t.total} against ${ld} — ${pass ? 'passed, the hits stop' : 'failed, more hits'}.`) }
        else { const v = target.models?.[0]?.profile?.[e.stat] ?? 3; const d = d6(rng); pass = d !== 6 && d <= v; say(game, 'roll', `${spell.name}: ${e.stat} test ${d} against ${v} (roll it or under, 6 fails) — ${pass ? 'passed, the hits stop' : 'failed, more hits'}.`) }
        if (pass) break
      }
      return { wounds: total }
    }
    // Hits whose Strength is itself rolled, with a bonus on certain dice. Baleful Transmogrification (WAP Beastmen p.8): D3 Strength D6, an extra D3 hits if
    // the number of hits is 3. Infernal Gateway (p.8): Strength 2D6 rolled first; on 11 or 12 the hits are Strength 10 and 3D6 instead of 2D6.
    case 'hits-plus': {
      if (!target) return null
      let S = e.S; let count = e.count
      if (typeof S === 'string') { const q = rollExpr(rng, S); S = q.total; say(game, 'roll', `${spell.name}: Strength ${q.text} = ${S}.`); if (e.bigS && e.bigS.on.includes(S)) { S = e.bigS.S; count = e.bigS.count; say(game, '', `${spell.name}: a ${q.total} gives Strength ${S} and ${count} hits.`) } }
      const r = rollExpr(rng, count); let n = r.total
      if (e.bonusOn && e.bonusOn.on.includes(n)) { const x = rollExpr(rng, e.bonusOn.extra); n += x.total; say(game, 'roll', `${spell.name}: ${r.text} is ${r.total}, so ${x.text} = ${x.total} more hits.`) }
      say(game, 'roll', `${spell.name}: ${n} Strength ${S} hit${n === 1 ? '' : 's'} on ${target.name}.`)
      const w = spellHits(game, target, n, S, 0, { noArmour: !!e.ignoresArmour, flaming: !!e.flaming, label: `${spell.name}: ` })
      return { hits: n, S, wounds: w }
    }
    // Hits that wound on a fixed score with no armour; and if at least one Wound is caused a follow-up effect (WAP Beastmen p.7 Cacophonic Choir: 3D6
    // hits wounding on 4+, then Always Strikes Last and Random Movement (D6)).
    case 'hits-then': {
      if (!target) return null
      const r = rollExpr(rng, e.count); const dice = rollDice(rng, r.total); const w = dice.filter(d => d >= e.toWound).length
      say(game, 'roll', `${spell.name}: ${r.text} = ${r.total} hits, wound on ${e.toWound}+: [${dice.join(' ')}] — ${w} Wound${w === 1 ? '' : 's'}, no armour saves.`)
      if (w) { await woundN(game, target, w, { ignoresArmour: true }, spell); if (e.ifWounded) await runEffect(game, caster, target, e.ifWounded, ctx) }
      return { hits: r.total, wounds: w }
    }
    // Power dice added to the pool (WAP Beastmen p.8 Boon of Tzeentch). The rule says only the Wizard may use them; the pool is shared here.
    case 'power-dice': {
      const r = rollExpr(rng, e.count)
      if (game.magic) game.magic.power += r.total
      say(game, 'roll', `${spell.name}: ${r.text} = ${r.total} Power dice added${game.magic ? '' : ' (no Magic phase running)'}.`)
      // WAP Dark Elves p.4 (Power of Darkness): a natural 6 among the dice costs the caster a Wound with no armour save
      if (e.sixWound && r.dice.includes(6)) { say(game, 'bad', `${spell.name}: a 6 was rolled: ${caster.name} suffers a Wound, no armour save.`); await woundN(game, caster, 1, { ignoresArmour: true }, spell) }
      return { dice: r.total }
    }
    // Every enemy unit in base contact with the target takes the hex (WAP Beastmen p.6 Miasma of Pestilence).
    case 'contact-hex': {
      if (!target) return null
      const foes = tableUnits(game).filter(o => o.side !== target.side && !isDead(o) && distanceBetween(o, target) <= 0.5)
      say(game, '', `${spell.name}: ${foes.length} enemy unit${foes.length === 1 ? '' : 's'} in base contact with ${target.name}.`)
      for (const f of foes) await runEffect(game, caster, f, e.effect, ctx)
      return { affected: foes.length }
    }
    // Augment when cast on a friendly unit, hex when cast on an enemy (WAP Beastmen p.6 Curse of the Leper).
    case 'by-side': {
      if (!target) return null
      return runEffect(game, caster, target, isFriend(caster, target) ? e.friend : e.foe, ctx)
    }
    // A Leadership test the target must pass or suffer the effect (WAP Beastmen p.5 Vision of Torment).
    case 'gate': {
      if (!target) return null
      const ld = ldOf(target); const t = testLeadership(rng, ld)
      say(game, 'roll', `${spell.name}: Leadership test for ${target.name}: ${t.dice.join('+')} = ${t.total} against ${ld} — ${t.passed ? 'passed' : 'failed'}.`)
      if (!t.passed) await runEffect(game, caster, target, e.onFail, ctx)
      return { passed: t.passed }
    }
    // +D6 to each of the stats, never above 10; a 6 on any of the dice also costs the model a Strength hit with no saves (WAP Beastmen p.4 Mantle of Ghorok).
    case 'boost-roll': {
      if (!target) return null
      let six = false; const got = {}
      for (const st of e.stats) {
        const r = rollExpr(rng, e.roll); got[st] = r.total; if (r.dice.includes(6)) six = true
        statModFor(game, target, [st], r.total, 1)
        say(game, 'roll', `${spell.name}: +${r.text} = +${r.total} ${st} for ${target.name} (max 10).`)
      }
      if (six && e.sixHit) { say(game, 'roll', `${spell.name}: a 6 was rolled: one Strength ${e.sixHit.S} hit, no saves of any kind.`); spellHits(game, target, 1, e.sixHit.S, 0, { noArmour: true, label: `${spell.name}: ` }) }
      return { got, six }
    }
    // Each model makes its Attacks against its own unit: to hit by the WS chart against the unit's own WS, to wound at its own Strength, normal saves
    // (WAP Daemons p.8 Treason of Tzeentch; the caster's weapon choice is not offered: the model's own Strength is used).
    case 'self-attacks': {
      if (!target) return null
      const ms = alive(target); const A = ms.reduce((a, m) => a + (m.profile?.A ?? 1), 0)
      const ws = ms[0]?.profile?.WS ?? 3; const S = ms[0]?.profile?.S ?? 3; const need = combatToHit(ws, ws)
      const dice = rollDice(rng, A); const hits = dice.filter(d => d !== 1 && (d === 6 || d >= need)).length
      say(game, 'roll', `${spell.name}: ${A} attacks by ${target.name} against itself at WS ${ws} v ${ws}, need ${need}+: [${dice.join(' ')}] — ${hits} hit at Strength ${S}.`)
      const w = hits ? spellHits(game, target, hits, S, 0, { label: `${spell.name}: ` }) : 0
      return { attacks: A, hits, wounds: w }
    }
    // Both roll a D6 and add Wizard level; if the caster is higher the target takes a Strength 4 Flaming hit and loses one Wizard level
    // (WAP Beastmen p.8 Glean Magic). The caster learning the spell is not done: it is logged for the players.
    case 'glean': {
      if (!target?.wizard) { say(game, '', `${spell.name}: ${target?.name || 'the target'} is not a Wizard.`); return null }
      const a = d6(rng); const b = d6(rng); const la = caster.wizard?.level ?? 1; const lb = target.wizard.level ?? 1
      say(game, 'roll', `${spell.name}: caster ${a}+${la} = ${a + la} against ${b}+${lb} = ${b + lb}.`)
      if (a + la > b + lb) {
        spellHits(game, target, 1, 4, 0, { flaming: true, label: `${spell.name}: ` })
        target.wizard.level = Math.max(0, lb - 1)
        // (and one spell, which armySpells.js glean teaches the caster)
        const had = target.wizard.spells || []
        if (had.length) { const lost = had[Math.floor(rng() * had.length)]; target.wizard.spells = had.filter(x => x !== lost); target.status.gleaned = lost }
        say(game, 'good', `${spell.name}: ${target.name} loses a Wizard level (now ${target.wizard.level}); the caster may learn the stolen spell by hand.`)
        return { won: true }
      }
      return { won: false }
    }
    // Hits wounding on a fixed score, no armour; each unsaved Wound lets one friendly unit within `within` recover 1 Wound's worth of slain models
    // (WAP Beastmen p.6 Grandfather Nurgle's Circle of Life).
    case 'drain-heal': {
      if (!target) return null
      const r = rollExpr(rng, e.count); const dice = rollDice(rng, r.total); const w = dice.filter(d => d >= e.toWound).length
      say(game, 'roll', `${spell.name}: ${r.text} = ${r.total} hits, wound on ${e.toWound}+: [${dice.join(' ')}] — ${w} Wound${w === 1 ? '' : 's'}, no armour saves.`)
      if (w) await woundN(game, target, w, { ignoresArmour: true }, spell)
      let healed = 0
      const near = unitsWithin(game, caster, 'friendly', e.within).filter(u => !isDead(u))
      for (let i = 0; i < w && near.length; i++) { const f = near.sort((x, y) => alive(x).length / (x.models.length || 1) - alive(y).length / (y.models.length || 1))[0]; healed += regrow(game, f, 1) }
      if (w) say(game, 'good', `${spell.name}: ${healed} Wound${healed === 1 ? '' : 's'}' worth of models returned to friendly units within ${e.within}".`)
      return { wounds: w, healed }
    }
    // D3+1 Wounds' worth of models return; if the D3 shows a 1 the target suffers that many Wounds instead (WAP Beastmen p.8 Fold Reality).
    case 'wound-or-heal': {
      if (!target) return null
      const die = d6(rng); const base = Math.ceil(die / 2); const n = base + 1
      say(game, 'roll', `${spell.name}: D6 ${die} = D3 ${base}, +1 = ${n}.`)
      if (base === 1) { say(game, 'bad', `${spell.name}: a 1 was rolled: ${target.name} suffers ${n} Wounds, no saves.`); await woundN(game, target, n, { ignoresArmour: true }, spell); return { wounds: n } }
      const got = regrow(game, target, n)
      say(game, 'good', `${spell.name}: ${got} Wound${got === 1 ? '' : 's'}' worth of models returned to ${target.name}.`)
      return { healed: got }
    }
    default: return null
  }
}
