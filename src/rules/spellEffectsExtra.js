// Extra spell-effect kinds that the Orcs & Goblins lores (WAP Orcs & Goblins p.5-12) need and the rulebook lores do not:
// attacks, wound-table, stat-drain, advance, shove, teleport, nik-magic. spellEffects.runEffect calls extraEffect() for any
// kind it does not know. Every roll goes through game.rng and is logged. Distances are inches.
import { say } from './game.js'
import { rollDice, d6 } from './dice.js'
import { rollExpr, woundN, unitsWithin } from './spellEffects.js'
import { spellHits, statModFor, addEffect } from './spells.js'
import { combatToHit } from './combat.js'
import { toWoundNeed } from './damage.js'
import { targetToughness } from './shooting.js'
import { polyDist } from './geometry.js'
import { corners, centre, distanceBetween, isDead } from './units.js'
import { onTable as tableUnits } from './game.js'
import { WAP_ARMIES } from '../data/wap/index.js'
import { MORE_KINDS, moreEffect } from './spellEffectsMore.js'
import { ARMY_KINDS, armyEffect } from './spellEffectsArmies.js'

// the race tags the book gives a unit's entry ('Common Orc', 'Night Goblin' ...); used by 'Orc units' spell targets
export const raceTags = u => WAP_ARMIES[u?.army]?.units?.find(e => e.id === u.entryId)?.troopTags || []
export const isOrcUnit = u => raceTags(u).some(t => /Orc/.test(t))

const nearestEnemy = (game, u) => tableUnits(game).filter(o => o.side !== u.side && !isDead(o)).sort((a, b) => distanceBetween(u, a) - distanceBetween(u, b))[0]

export async function extraEffect (game, caster, target, e, ctx = {}) {
  const spell = ctx.spell || { id: 'spell', name: 'spell' }
  const rng = game.rng
  switch (e.kind) {
    // Fallin' Fists (WAP O&G p.8): 3D6 close combat attacks at WS 3, Strength 4, allocated onto rank and file like missiles.
    // To hit by the WS chart (WAP Rulebook p.31), then the normal To Wound table and saves (spellHits).
    case 'attacks': {
      if (!target) return null
      const r = rollExpr(rng, e.count)
      const tws = target.models?.[0]?.profile?.WS ?? 3
      const need = combatToHit(e.WS, tws)
      const dice = rollDice(rng, r.total)
      const hits = dice.filter(d => d !== 1 && (d === 6 || d >= need)).length
      say(game, 'roll', `${spell.name}: ${r.text} = ${r.total} attacks at WS ${e.WS} against WS ${tws}, need ${need}+: [${dice.join(' ')}] — ${hits} hit.`)
      const wounds = hits ? spellHits(game, target, hits, e.S, 0, { label: `${spell.name}: ` }) : 0
      return { attacks: r.total, hits, S: e.S, wounds }
    }
    // Squiggly Curse (WAP O&G p.9): a D6 picks how many Wounds a single model suffers (table = Wounds by die, '0' none).
    case 'wound-table': {
      if (!target) return null
      const d = d6(rng); const cell = e.table[d - 1]
      const w = cell === 0 ? { total: 0, text: '0' } : rollExpr(rng, cell)
      say(game, 'roll', `${spell.name}: D6 = ${d} gives ${w.text} Wound${w.total === 1 ? '' : 's'} on a single model of ${target.name}${e.ignoresArmour ? ', no armour saves' : ''}.`)
      if (w.total) await woundN(game, target, w.total, { ignoresArmour: !!e.ignoresArmour }, spell)
      return { rolled: d, wounds: w.total }
    }
    // Itchy Nuisance (WAP O&G p.7): one D6 taken off Movement and Initiative, minimum 1, until the caster's next Magic phase.
    case 'stat-drain': {
      if (!target) return null
      const r = rollExpr(rng, e.roll)
      say(game, 'roll', `${spell.name}: ${r.text} = ${r.total} off ${target.name}'s ${e.stats.join(' and ')} (minimum 1).`)
      for (const stat of e.stats) {
        const revert = statModFor(game, target, [stat], -r.total, 1)
        addEffect(game, { kind: 'stat', unitId: target.id, stat, delta: -r.total, duration: e.duration, casterId: caster.id, side: caster.side, spellId: spell.id, spellName: spell.name, until: e.duration === 'next-magic-phase' ? 'nextMagicPhase' : null, revert })
      }
      return { drained: r.total }
    }
    // WAR CRY! (WAP O&G p.7): every Orc unit within 12" of the caster moves 2D6" (random movement) toward the nearest enemy
    // in sight, else straight forward. Here: toward the nearest enemy, stopping 1" short (it cannot charge by this move).
    case 'advance': {
      const units = unitsWithin(game, caster, 'friendly', e.within).filter(u => (e.anyFriendly || isOrcUnit(u)) && !u.status?.engaged) // anyFriendly: WAP Beastmen p.4 (Bestial Surge) moves every unit in range
      const out = []
      for (const u of units) {
        const r = rollExpr(rng, e.dice); const foe = nearestEnemy(game, u)
        let go = r.total; const c = centre(u)
        let ang = u.facing
        if (foe) { const f = centre(foe); ang = Math.atan2(f.y - c.y, f.x - c.x); go = Math.max(0, Math.min(go, polyDist(corners(u), corners(foe)) - 1)) }
        u.pos = { x: u.pos.x + Math.cos(ang) * go, y: u.pos.y + Math.sin(ang) * go }; u.facing = ang
        say(game, 'roll', `${spell.name}: ${u.name} moves ${r.text} = ${r.total}" ${foe ? 'toward ' + foe.name : 'straight forward'}${go < r.total ? ` (stopped at ${go.toFixed(1)}", 1" short of the enemy)` : ''}.`)
        out.push({ unit: u.id, rolled: r.total, moved: go })
      }
      if (!units.length) say(game, '', `${spell.name}: no unengaged Orc unit within ${e.within}".`)
      return out
    }
    // Oi! Gerroff! (WAP O&G p.7): pushed 2D3" directly away from the caster; stops 1" short of another unit, and then both units
    // suffer D6 Strength 3 hits. A target that cannot move still suffers the hits (ctx.blocked forces that).
    case 'shove': {
      if (!target) return null
      const r = rollExpr(rng, e.distance)
      const a = Math.atan2(target.pos.y - caster.pos.y, target.pos.x - caster.pos.x)
      let go = r.total; let blocker = null
      for (const o of tableUnits(game).filter(o => o !== target && o !== caster && !o.joined?.includes?.(caster) && !isDead(o))) {
        const gap = polyDist(corners(target), corners(o)); const f = centre(o); const c = centre(target)
        const ahead = Math.cos(a) * (f.x - c.x) + Math.sin(a) * (f.y - c.y) > 0
        if (ahead && gap - 1 < go) { go = Math.max(0, gap - 1); blocker = o }
      }
      if (ctx.blocked) { go = 0; blocker = blocker || target }
      target.pos = { x: target.pos.x + Math.cos(a) * go, y: target.pos.y + Math.sin(a) * go }
      say(game, 'roll', `${spell.name}: ${r.text} = ${r.total}" directly away from ${caster.name}; ${target.name} moves ${go.toFixed(1)}"${blocker ? `, stopped by ${blocker === target ? 'something it cannot pass' : blocker.name}` : ''}.`)
      if (blocker) {
        const h = rollExpr(rng, e.collide.count)
        say(game, 'roll', `${spell.name}: collision, ${h.text} = ${h.total} Strength ${e.collide.S} hits on ${target.name}${blocker !== target ? ' and on ' + blocker.name : ''}.`)
        spellHits(game, target, h.total, e.collide.S, 0, { label: `${spell.name}: ` })
        if (blocker !== target) spellHits(game, blocker, h.total, e.collide.S, 0, { label: `${spell.name}: ` })
      }
      return { pushed: go, collided: !!blocker }
    }
    // The Hand of Brawn (WAP O&G p.8): the target is placed anywhere within 4D6" of where it stood (ctx.point, like a summoning
    // spell); with no point chosen, or one too far, it does not move.
    case 'teleport': {
      if (!target) return null
      const r = rollExpr(rng, e.distance)
      if (!ctx.point) { say(game, 'roll', `${spell.name}: ${r.text} = ${r.total}"; no point chosen, ${target.name} stays.`); return { range: r.total, moved: false } }
      const d = Math.hypot(ctx.point.x - target.pos.x, ctx.point.y - target.pos.y)
      if (d > r.total) { say(game, 'roll', `${spell.name}: ${r.text} = ${r.total}" but the point is ${d.toFixed(1)}" away; ${target.name} stays.`); return { range: r.total, moved: false } }
      target.pos = { ...ctx.point }
      say(game, 'roll', `${spell.name}: ${r.text} = ${r.total}"; ${target.name} is carried ${d.toFixed(1)}".`)
      return { range: r.total, moved: true }
    }
    // Nik Magic (WAP O&G p.10): choose one spell the target Wizard knows (ctx.spellSlug, else its highest level one); D6: 1-4 it
    // cannot use it in its next Magic phase, 5-6 it loses it for the rest of the game.
    case 'nik-magic': {
      const w = target?.wizard; if (!w || !w.spells?.length) { say(game, '', `${spell.name}: the target knows no spell.`); return null }
      const slug = ctx.spellSlug && w.spells.includes(ctx.spellSlug) ? ctx.spellSlug : w.spells[w.spells.length - 1]
      const d = d6(rng)
      w.forbidden = [...(w.forbidden || []), slug]
      if (d <= 4) {
        addEffect(game, { kind: 'flag', flag: 'nik-magic', unitId: target.id, casterId: caster.id, side: caster.side, spellId: spell.id, spellName: spell.name, until: 'nextMagicPhase', revert: () => { w.forbidden = (w.forbidden || []).filter(x => x !== slug) } })
        say(game, 'roll', `${spell.name}: D6 = ${d}: ${target.name} cannot use ${slug} until the caster's next Magic phase.`)
      } else say(game, 'roll', `${spell.name}: D6 = ${d}: ${target.name} loses ${slug} for the rest of the game.`)
      return { rolled: d, lost: d >= 5, spell: slug }
    }
    default:
      if (MORE_KINDS.has(e.kind)) return moreEffect(game, caster, target, e, ctx)
      if (ARMY_KINDS.has(e.kind)) return armyEffect(game, caster, target, e, ctx)
      say(game, 'bad', `${spell.name}: effect kind '${e.kind}' is not known; apply by hand: ${spell.text}`)
      return { manual: true }
  }
}
