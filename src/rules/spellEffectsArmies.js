// Spell-effect kinds several army-book lores share (Desert Dead, Dogs of War, Wood Elves, Lizardmen, Dark Elves, Chaos Dwarfs ...):
// bonus-move, relocate, tests-wound, contact-hits, terrain-move, terrain-summon, choose-stat. spellEffectsExtra.extraEffect hands
// any kind in ARMY_KINDS here. Every die goes through game.rng and is logged. Distances are inches.
import { TABLE } from './table.js'
import { say } from './game.js'
import { rollDice } from './dice.js'
import { rollExpr, woundN } from './spellEffects.js'
import { spellHits, statModFor, addEffect } from './spells.js'
import { polyDist } from './geometry.js'
import { alive, corners, centre, isDead } from './units.js'
import { onTable } from './game.js'

export const ARMY_KINDS = new Set(['bonus-move', 'relocate', 'tests-wound', 'contact-hits', 'terrain-move', 'terrain-summon', 'choose-stat'])
const clamp = p => ({ x: Math.max(0, Math.min(TABLE.w, p.x)), y: Math.max(0, Math.min(TABLE.h, p.y)) })
const nearestFoe = (game, u) => onTable(game).filter(o => o.side !== u.side && !isDead(o)).sort((a, b) => polyDist(corners(u), corners(a)) - polyDist(corners(u), corners(b)))[0]

// Earth Tremors (WAP Lizardmen p.4): -1 Movement until the caster's next Magic phase, not for what flies or strides
function tremors (game, caster, units) {
  for (const u of units.filter(u => !hasSpecial(u, /^(Fly|Strider)/))) {
    addEffect(game, { kind: 'stat', unitId: u.id, stat: 'M', casterId: caster.id, side: caster.side, until: 'nextStartOfTurn', revert: statModFor(game, u, ['M'], -1, 1) })
    say(game, 'bad', `Earth Tremors: ${u.name} -1 Movement.`)
  }
}
const hasSpecial = (u, re) => [...(u.special || [])].some(r => re.test(r))
export async function armyEffect (game, caster, target, e, ctx = {}) {
  const spell = ctx.spell || { id: 'spell', name: 'spell' }
  const rng = game.rng
  switch (e.kind) {
    // Conveyance "move as if it were the Remaining Moves sub-phase" (WAP Desert Dead p.5 Khsar/Mankara, Dogs of War p.5 Flight of Zimmeran/Arcane
    // Urgency, Wood Elves p.5 Call of the Hunt, Knightland p.4 Steed of the Lady, O&G p.6/9). dist 'M' = the unit's Movement, a number = fixed
    // (Fly 10), an expression = Random Movement. Toward ctx.point, else the nearest enemy (toward:'enemy'), else straight forward; it stops 1" short
    // of an enemy and cannot charge.
    case 'bonus-move': {
      if (!target) return null
      const M = Math.max(...alive(target).map(m => m.profile?.M ?? 4), 0)
      const r = e.dist === 'M' ? { total: M, text: `M ${M}` } : typeof e.dist === 'number' ? { total: e.dist, text: String(e.dist) } : rollExpr(rng, e.dist)
      const c = centre(target); const foe = nearestFoe(game, target)
      let ang = target.facing; let go = r.total
      if (ctx.point) { ang = Math.atan2(ctx.point.y - c.y, ctx.point.x - c.x); go = Math.min(go, Math.hypot(ctx.point.x - c.x, ctx.point.y - c.y)) } else if (e.toward === 'enemy' && foe) { const f = centre(foe); ang = Math.atan2(f.y - c.y, f.x - c.x) }
      if (foe) { const f = centre(foe); const ahead = Math.cos(ang) * (f.x - c.x) + Math.sin(ang) * (f.y - c.y) > 0; if (ahead) go = Math.max(0, Math.min(go, polyDist(corners(target), corners(foe)) - 1)) }
      target.pos = clamp({ x: target.pos.x + Math.cos(ang) * go, y: target.pos.y + Math.sin(ang) * go }); target.facing = ang
      say(game, 'roll', `${spell.name}: ${target.name} moves ${r.text}${r.total !== go ? ` (stopped at ${go.toFixed(1)}")` : ''} = ${go.toFixed(1)}" ${ctx.point ? 'toward the chosen point' : e.toward === 'enemy' && foe ? 'toward ' + foe.name : 'straight forward'}.`)
      return { moved: go, rolled: r.total }
    }
    // Picked up and placed anywhere within `within` of the caster (WAP Lizardmen p.4 Telepathic Summons): ctx.point, else it stays.
    case 'relocate': {
      if (!target) return null
      const from = e.from === 'caster' ? centre(caster) : centre(target)
      if (!ctx.point) { say(game, '', `${spell.name}: no point chosen, ${target.name} stays.`); return { moved: false } }
      const d = Math.hypot(ctx.point.x - from.x, ctx.point.y - from.y)
      if (d > e.within) { say(game, '', `${spell.name}: the point is ${d.toFixed(1)}" away, more than ${e.within}"; ${target.name} stays.`); return { moved: false } }
      target.pos = { x: target.pos.x + ctx.point.x - centre(target).x, y: target.pos.y + ctx.point.y - centre(target).y }
      say(game, 'roll', `${spell.name}: ${target.name} is placed ${d.toFixed(1)}" from ${e.from === 'caster' ? caster.name : 'where it stood'}.`)
      return { moved: true }
    }
    // D3 Toughness tests, each failure a Wound with no armour save (WAP Dark Elves p.4 Death Spasm)
    case 'tests-wound': {
      if (!target) return null
      const r = rollExpr(rng, e.count); const val = target.models?.[0]?.profile?.[e.stat] ?? 3
      const dice = rollDice(rng, r.total); const fail = dice.filter(d => d === 6 || d > val).length
      say(game, 'roll', `${spell.name}: ${r.text} = ${r.total} ${e.stat} tests for ${target.name} (value ${val}, 6 always fails): [${dice.join(' ')}] — ${fail} fail, no armour saves.`)
      if (fail) await woundN(game, target, fail, { ignoresArmour: true }, spell)
      return { failed: fail }
    }
    // Every enemy unit in base contact with the target takes a hit at the target's own Strength (WAP Dark Elves p.4 Death Spasm)
    case 'contact-hits': {
      if (!target) return null
      const S = target.models?.[0]?.profile?.S ?? 3
      const foes = onTable(game).filter(o => o.side !== caster.side && o !== target && !isDead(o) && polyDist(corners(o), corners(target)) <= 0.5)
      for (const f of foes) { say(game, 'roll', `${spell.name}: ${f.name} is in base contact with ${target.name}: one Strength ${S} hit.`); spellHits(game, f, 1, S, 0, { label: `${spell.name}: ` }) }
      return { hit: foes.length }
    }
    // The nearest terrain feature of the kind moves D6+1" away from the caster (or toward ctx.point) (WAP Wood Elves p.5 Tree Singing, Lizardmen p.4 Tectonic Shift)
    case 'terrain-move': {
      const feats = (game.terrain || []).filter(f => !e.terrain || f.kind === e.terrain)
      const c = centre(caster); const f = feats.sort((a, b) => Math.hypot(a.at.x - c.x, a.at.y - c.y) - Math.hypot(b.at.x - c.x, b.at.y - c.y))[0]
      if (!f) { say(game, '', `${spell.name}: no ${e.terrain || 'terrain'} on the table.`); return null }
      const r = rollExpr(rng, e.distance)
      const ang = ctx.point ? Math.atan2(ctx.point.y - f.at.y, ctx.point.x - f.at.x) : Math.atan2(f.at.y - c.y, f.at.x - c.x)
      const dx = Math.cos(ang) * r.total; const dy = Math.sin(ang) * r.total
      // (the units standing in it go with it, unless fighting)
      const inside = p => { const poly = f.poly || []; let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i].y > p.y) !== (poly[j].y > p.y) && p.x < (poly[j].x - poly[i].x) * (p.y - poly[i].y) / (poly[j].y - poly[i].y) + poly[i].x) c = !c; return c }
      const riders = onTable(game).filter(u => !u.status.engaged && inside(centre(u)))
      f.at = { x: f.at.x + dx, y: f.at.y + dy }; f.poly = (f.poly || []).map(p => ({ x: p.x + dx, y: p.y + dy }))
      for (const u of riders) u.pos = { x: u.pos.x + dx, y: u.pos.y + dy }
      say(game, 'roll', `${spell.name}: ${r.text} = ${r.total}"; the ${f.kind} moves${riders.length ? `, carrying ${riders.map(u => u.name).join(', ')}` : ''}.`)
      if (/tectonic/i.test(spell.name)) tremors(game, caster, riders)
      return { moved: r.total, feature: f }
    }
    // A forest (WAP Wood Elves p.5 Madrigal of Greening) or a one-level hill (WAP Lizardmen p.4 Uproot the Mountains) at ctx.point, `diameter` across
    case 'terrain-summon': {
      const at = ctx.point ? { ...ctx.point } : centre(caster); const rad = e.diameter / 2
      const near = u => Math.hypot(centre(u).x - at.x, centre(u).y - at.y) <= rad + 1
      // (Uproot the Mountains cast on a hill that is there takes it away)
      const there = /uproot/i.test(spell.name) && (game.terrain || []).find(f => f.kind === 'hill' && Math.hypot(f.at.x - at.x, f.at.y - at.y) <= (f.size || 6) / 2)
      if (there) {
        game.terrain = game.terrain.filter(f => f !== there)
        say(game, 'good', `${spell.name}: the hill is torn away.`)
        tremors(game, caster, onTable(game).filter(near))
        return { removed: 'hill' }
      }
      if (/uproot/i.test(spell.name)) tremors(game, caster, onTable(game).filter(near))
      const poly = Array.from({ length: 12 }, (_, i) => ({ x: at.x + Math.cos(i * Math.PI / 6) * rad, y: at.y + Math.sin(i * Math.PI / 6) * rad }))
      game.terrain = [...(game.terrain || []), { id: `${e.terrain}-${spell.id}-${(game.terrain || []).length}`, kind: e.terrain, at, size: e.diameter, poly, levels: 1 }]
      say(game, 'good', `${spell.name}: a ${e.terrain} ${e.diameter}" across is summoned at (${at.x.toFixed(1)}, ${at.y.toFixed(1)}).`)
      return { summoned: e.terrain }
    }
    // One characteristic of the player's choice (ctx.stat, else the first listed) rises by an expression until the next Magic phase (WAP High Elves p.4 Hand of Glory)
    case 'choose-stat': {
      if (!target) return null
      const stat = e.stats.includes(ctx.stat) ? ctx.stat : e.stats[0]; const r = rollExpr(rng, e.roll)
      const revert = statModFor(game, target, [stat], r.total, 1)
      addEffect(game, { kind: 'stat', unitId: target.id, stat, delta: r.total, casterId: caster.id, side: caster.side, spellId: spell.id, spellName: spell.name, until: 'nextMagicPhase', revert })
      say(game, 'roll', `${spell.name}: ${r.text} = +${r.total} ${stat} for ${target.name} until the caster's next Magic phase.`)
      return { stat, delta: r.total }
    }
    default: return null
  }
}
