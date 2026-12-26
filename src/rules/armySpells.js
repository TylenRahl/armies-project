// WHAT THE ARMY SPELLS WITH THEIR OWN MECHANICS DO (data/wap/specialSpells.js lists them; each comment gives the spell).
// spellEffects.js runEffect calls runSpecialSpell. Lasting ones are effects on the game (spells.js addEffect), so they end
// when their time is up or, if they Remain in Play, when dispelled. Every roll goes to the log.
import { say, onTable, TABLE } from './game.js'
import { d3, d6, rollDice } from './dice.js'
import { alive, isDead, distanceBetween, centre, modelSlots, fieldUnit } from './units.js'
import { hostOf } from './joining.js'
import { applyWounds, saveFor, equip } from './damage.js'
import { spellHits, addEffect, statModFor, flagFor, templateHits, flameTemplate } from './spells.js'
import { findEntry, newUnit } from './roster.js'
import { itemName } from './items.js'
import { ITEMS } from '../data/wap/items.js'
import { spellById } from '../data/wap/lores.js'

const live = u => u && !u.status.removed && !isDead(u)
const s2 = n => (n === 1 ? '' : 's')
const val = (u, k) => alive(u)[0]?.profile?.[k] ?? 3
const woundsOf = u => alive(u).reduce((n, m) => n + m.wounds, 0)
const troop = u => (u.troopType || []).join(' ')
const has = (u, r) => [...(u.special || [])].some(x => x === r || x.startsWith(r + ' ('))
const fails = (game, v) => { const d = d6(game.rng); return d !== 1 && (d === 6 || d > v) }
const engagedWith = u => !!u.status.engaged
const unitById = (game, id) => game.units.find(u => u.id === id)

// a spell that stays on a unit for a time: `flags` are set on its status, `reverts` undone with them
function lasting (game, caster, spell, unit, flags = {}, reverts = [], extra = {}) {
  const undo = [...Object.entries(flags).map(([k, v]) => flagFor(unit, k, v)), ...reverts]
  addEffect(game, {
    // (not filed as a Hex: an older rule ends a unit's other hexes when a new one lands, and some of these are augments)
    kind: 'spell', category: 'Army spell', spell: spell.name, spellId: spell.id, side: caster.side, casterId: caster.id, unitId: unit?.id,
    remains: !!spell.remainsInPlay, until: spell.remainsInPlay ? undefined : 'nextStartOfTurn', revert: () => undo.forEach(f => f()), ...extra
  })
}
// a spell that stays on the table itself (a marker, a template), with no unit
function onGround (game, caster, spell, record) {
  addEffect(game, { kind: 'ground', spell: spell.name, spellId: spell.id, side: caster.side, casterId: caster.id, remains: !!spell.remainsInPlay, ...record })
}
export const groundOf = (game, what) => (game.effects || []).filter(e => e.kind === 'ground' && e.what === what)

const pointFrom = (game, caster, target, ctx) => ctx.point || (target ? centre(target) : centre(hostOf(game, caster) || caster))
const modelsNear = (u, c, r) => modelSlots(u).filter(sl => Math.hypot(sl.at.x - c.x, sl.at.y - c.y) <= r + (u.base?.w || 1) / 2).length
const unitsNear = (game, c, r) => onTable(game).filter(u => modelsNear(u, c, r))
async function choose (game, caster, question, units) {
  if (!units.length) return null
  if (units.length === 1 || !game.spellAsk) return units[0]
  return await game.spellAsk(question, units.map(u => [u.name, u]), { side: caster.side }) || units[0]
}
// a D6 for each Wound on every model, 4+ a Wound with no armour or Regeneration save
function crush (game, u, models, label) {
  const per = alive(u)[0]?.startW || val(u, 'W') || 1
  const dice = rollDice(game.rng, models * per)
  const n = dice.filter(d => d >= 4).length
  say(game, 'roll', `${label}: ${u.name}, ${models} model${s2(models)}, a D6 per Wound [${dice.join(' ')}] — ${n} Wound${s2(n)}, no armour save.`)
  if (n) applyWounds(game, u, n, `${label}, no armour save`)
}
// every model within half an inch of a straight line takes the crush
function lineStrike (game, caster, from, to, length, label) {
  const l = Math.hypot(to.x - from.x, to.y - from.y) || 1
  const end = { x: from.x + (to.x - from.x) / l * length, y: from.y + (to.y - from.y) / l * length }
  for (const u of onTable(game)) {
    if (u === caster) continue
    const n = modelSlots(u).filter(sl => {
      const dx = end.x - from.x; const dy = end.y - from.y
      const k = Math.max(0, Math.min(1, ((sl.at.x - from.x) * dx + (sl.at.y - from.y) * dy) / (dx * dx + dy * dy || 1)))
      return Math.hypot(sl.at.x - from.x - dx * k, sl.at.y - from.y - dy * k) <= 0.5 + (u.base?.w || 1) / 2
    }).length
    if (n) crush(game, u, n, label)
  }
}
const patch = (c, r) => Array.from({ length: 8 }, (_, i) => ({ x: c.x + Math.cos(i * Math.PI / 4) * r, y: c.y + Math.sin(i * Math.PI / 4) * r }))

// walk a unit up to `inches` in a direction, stopping an inch short of anyone and at the table edge
function drift (game, u, angle, inches) {
  const start = { ...u.pos }
  let gone = 0
  for (let d = 0.5; d <= inches + 1e-6; d += 0.5) {
    const next = { x: start.x + Math.cos(angle) * d, y: start.y + Math.sin(angle) * d }
    const trial = { ...u, pos: next }
    const c = centre(trial)
    if (c.x < 0 || c.y < 0 || c.x > TABLE.w || c.y > TABLE.h || onTable(game).some(o => o !== u && distanceBetween(trial, o) < 1)) break
    u.pos = next; gone = d
  }
  return gone
}

const quagmire = (game, caster, target, spell) => {
  if (!target) return
  if (has(target, 'Fly') || has(target, 'Ethereal') || has(target, 'Strider')) { say(game, '', `${spell.name} has no effect on ${target.name}.`); return }
  const sv = saveFor(target, { phase: 'combat' }).armour
  let lost = 0
  for (let i = 0, n = alive(target).length; i < n; i++) {
    if (!fails(game, val(target, 'I'))) continue
    // (it must now FAIL to be saved: a passed armour save drags it under; no armour passes on a 6)
    if (d6(game.rng) >= (sv <= 6 ? sv : 6)) lost++
  }
  say(game, 'roll', `${spell.name}: ${lost} model${s2(lost)} of ${target.name} sink, weighed down by their armour.`)
  if (lost) applyWounds(game, target, alive(target).slice(-lost).reduce((n, m) => n + m.wounds, 0), `${spell.name}, no saves`)
}
const delusions = (game, caster, target, spell, ctx) => {
  if (!target) return
  const m = ctx.point && ctx.point !== target ? ctx.point : centre(caster)
  target.status.mirage = { x: m.x, y: m.y, side: caster.side, test: true }
  lasting(game, caster, spell, target, {}, [() => { delete target.status.mirage }])
  say(game, 'bad', `${spell.name}: ${target.name} must pass a Leadership test each Movement phase or walk towards the marker.`)
}
const seduction = (game, caster, target, spell) => {
  if (!target) return
  lasting(game, caster, spell, target, { noShoot: true, held: true, seducedBy: caster.id })
  say(game, 'bad', `${spell.name}: ${target.name} is in the caster's power: it cannot move or shoot, and tests Leadership each turn to break free.`)
}
const pinkFire = (game, caster, target, spell, ctx) => {
  const from = centre(hostOf(game, caster) || caster)
  const to = pointFrom(game, caster, target, ctx)
  const l = Math.hypot(to.x - from.x, to.y - from.y) || 1
  const move = d6(game.rng) + d6(game.rng); const S = d6(game.rng) + 1
  const start = { x: from.x + (to.x - from.x) / l * move, y: from.y + (to.y - from.y) / l * move }
  say(game, 'roll', `${spell.name}: the template moves 2D6 = ${move}" forward; Strength D6+1 = ${S}.`)
  templateHits(game, null, 0, S, 0, { poly: flameTemplate(start, { x: start.x + (to.x - from.x), y: start.y + (to.y - from.y) }), except: caster, flaming: true, label: `${spell.name}: ` })
}
const SPELLS = {
  // every enemy ridden beast within 12" turns on its rider: its Attacks as hits, at its own Strength
  'beastmen-wild-traitor-kin': (game, caster, t, spell) => {
    const at = hostOf(game, caster) || caster
    for (const u of onTable(game).filter(o => o.side !== caster.side && distanceBetween(at, o) <= 12 && o.mount && /Cavalry|Chariot|Monster/.test(troop(o)))) {
      const n = alive(u).length * (u.mount.profile.A || 1) * (u.beasts || 1)
      spellHits(game, u, n, u.mount.profile.S || 3, 0, { label: `${spell.name}, ${u.mount.name}: ` })
    }
  },
  // a Devourer, Bog Horror or Chaos Giant at a table edge
  'beastmen-wild-savage-dominion': async (game, caster, t, spell, ctx) => {
    if (game.units.some(u => u.summonedBy === caster.id && live(u))) { say(game, '', `${spell.name}: the caster already has a monster summoned.`); return }
    const kinds = ['devourer', 'bog-horror', 'chaos-giant', 'giant'].map(id => findEntry(caster.army, id) || findEntry('beastmen', id)).filter(Boolean)
    if (!kinds.length) return
    const entry = kinds.length > 1 && game.spellAsk ? await game.spellAsk(`${spell.name}: which monster?`, kinds.map(e => [e.name, e]), { side: caster.side }) || kinds[0] : kinds[0]
    const sel = newUnit(entry); sel.count = 1
    const m = fieldUnit('beastmen', sel, caster.side, entry, game)
    equip(m)
    const p = pointFrom(game, caster, t, ctx)
    const gaps = [[p.x, { x: 3, y: p.y }, 0], [TABLE.w - p.x, { x: TABLE.w - 3, y: p.y }, Math.PI], [p.y, { x: p.x, y: 3 }, Math.PI / 2], [TABLE.h - p.y, { x: p.x, y: TABLE.h - 3 }, -Math.PI / 2]].sort((a, b) => a[0] - b[0])
    Object.assign(m, { pos: gaps[0][1], facing: gaps[0][2], placed: true, summonedBy: caster.id })
    m.status.summonWounds = woundsOf(m)
    game.units.push(m)
    say(game, 'good', `${spell.name}: a ${entry.name} arrives at the table edge.`)
  },
  'beastmen-plague-cloying-quagmire': (g, c, t, s) => quagmire(g, c, t, s),
  'chaos-daemons-plague-cloying-quagmire': (g, c, t, s) => quagmire(g, c, t, s),
  'beastmen-excess-titillating-delusions': delusions,
  'chaos-daemons-excess-titillating-delusions': delusions,
  'beastmen-excess-song-of-seduction': (g, c, t, s) => seduction(g, c, t, s),
  'chaos-daemons-excess-song-of-seduction': (g, c, t, s) => seduction(g, c, t, s),
  'beastmen-change-pink-fire-of-change': pinkFire,
  'chaos-daemons-change-pink-fire-of-change': pinkFire,
  'knightland-lady-beguilement-of-blondel': (game, caster, t, spell) => {
    if (!t) return
    const had = t.special.has('Stupidity')
    t.special.add('Stupidity')
    lasting(game, caster, spell, t, {}, [() => { if (!had) t.special.delete('Stupidity') }])
    say(game, 'bad', `${t.name} is subject to Stupidity.`)
  },
  // a chosen knight hits and wounds the victim on 2+, no armour save (combat.js reads status.doomFoe)
  'knightland-lady-doom-of-dol': async (game, caster, t, spell) => {
    if (!t) return
    const knights = onTable(game).concat(game.units.filter(u => u.status.joinedTo && u.placed)).filter(u => u.side === caster.side && (u.troopType || []).includes('Character') && [...u.special].some(r => /vow/i.test(r)))
    const k = await choose(game, caster, `${spell.name}: which knight is chosen?`, knights)
    if (!k) { say(game, '', `${spell.name}: no knight with a Vow to choose.`); return }
    lasting(game, caster, spell, k, { doomFoe: t.id })
    say(game, 'good', `${k.name} will hit and wound ${t.name} on 2+, with no armour save.`)
  },
  // one model becomes a frog until it passes a Leadership test at the start of its turn
  'knightland-lady-the-curse-of-the-lady': (game, caster, t, spell) => {
    if (!t || alive(t).length !== 1) { say(game, '', `${spell.name} takes a single model.`); return }
    const host = hostOf(game, t)
    if (host) { host.joined = (host.joined || []).filter(c => c !== t); t.status.joinedTo = null; t.joinedHost = null }
    t.status.frog = true
    t.status.ladyFrog = true
    t.placed = false
    say(game, 'bad', `${t.name} is turned into a frog.`)
  },
  // friends roll a third dice and drop the highest on Leadership tests, enemies drop the lowest
  'chaos-dwarfs-bullfather-doomroar': (game, caster, t, spell) => {
    const at = hostOf(game, caster) || caster
    for (const u of onTable(game).filter(o => distanceBetween(at, o) <= 12)) lasting(game, caster, spell, u, { ldDice: u.side === caster.side ? 'best' : 'worst' })
    say(game, 'good', `${spell.name}: friends within 12" are steadier, enemies shakier.`)
  },
  'cathay-yin-missile-mirror': (game, caster, t, spell) => { if (t) { lasting(game, caster, spell, t, { mirrorShots: true }); say(game, 'bad', `Each shot ${t.name} fires may come back at it (4+).`) } },
  // 5D6 attacks, Weapon Skill 4, Strength 4
  'cathay-yin-ancestral-warriors': (game, caster, t, spell) => {
    if (!t) return
    const n = rollDice(game.rng, 5).reduce((a, b) => a + b, 0)
    const ws = val(t, 'WS'); const need = ws < 4 ? 3 : ws > 8 ? 5 : 4
    const hits = rollDice(game.rng, n).filter(d => d >= need).length
    say(game, 'roll', `${spell.name}: 5D6 = ${n} attacks on ${t.name}, ${hits} hit (${need}+).`)
    spellHits(game, t, hits, 4, 0, { label: `${spell.name}: ` })
  },
  'high-elves-high-magic-glamour-of-loremage-prince': (game, caster, t, spell) => { if (t) { lasting(game, caster, spell, t, { glamoured: true }); say(game, 'bad', `${t.name} must pass a Leadership test to move.`) } },
  'high-elves-high-magic-coruscation-of-flame': (game, caster, t, spell) => {
    const w = caster.wizard
    if (!w) return
    w.keptRange = (w.keptRange || 0) + 12
    w.rangeBonus = (w.rangeBonus || 0) + 12
    lasting(game, caster, spell, caster, {}, [() => { w.keptRange -= 12; w.rangeBonus = Math.max(0, (w.rangeBonus || 0) - 12) }])
    say(game, 'good', `${caster.name}'s spells reach 12" further.`)
  },
  // one model: a D6 at or over its armour save wounds it; then one of its magic items is destroyed
  'high-elves-high-magic-forgefathers-unmaking': async (game, caster, t, spell) => {
    if (!t) return
    const sv = saveFor(t, { phase: 'combat' }).armour
    const d = d6(game.rng)
    say(game, 'roll', `${spell.name}: ${d} against ${t.name}'s armour save ${sv <= 6 ? sv + '+' : 'none'} — ${sv <= 6 && d >= sv ? 'a Wound' : 'no wound'}.`)
    if (sv <= 6 && d >= sv) applyWounds(game, t, 1, `${spell.name}, no armour save`)
    const items = [...new Set(t.items || [])]
    if (!items.length || !live(t)) return
    say(game, '', `${t.name} carries: ${items.map(itemName).join(', ')}.`)
    const gone = game.spellAsk ? await game.spellAsk(`${spell.name}: destroy which item?`, items.map(i => [itemName(i), i]), { side: caster.side }) || items[0] : items[0]
    t.items = t.items.filter(i => i !== gone)
    t.kit = null
    say(game, 'bad', `${itemName(gone)} is destroyed.`)
  },
  'frostland-ice-bridge-of-ice': (game, caster, t, spell) => { if (t && !engagedWith(t) && !t.status.fleeing) { t.status.moved = false; say(game, 'good', `${spell.name}: ${t.name} may move again now.`) } },
  'frostland-ice-glacial-barrier': (game, caster, t, spell, ctx) => {
    const c = pointFrom(game, caster, t, ctx)
    if (unitsNear(game, c, 2).length) { say(game, 'bad', `${spell.name}: no room for the wall there.`); return }
    const f = (hostOf(game, caster) || caster).facing
    const r = { x: -Math.sin(f), y: Math.cos(f) }; const d = { x: Math.cos(f), y: Math.sin(f) }
    const poly = [[-3, -0.5], [3, -0.5], [3, 0.5], [-3, 0.5]].map(([a, b]) => ({ x: c.x + r.x * a + d.x * b, y: c.y + r.y * a + d.y * b }))
    game.terrain.push({ id: `ice-wall-${game.terrain.length}`, kind: 'rocks', at: c, size: 6, poly, ice: true })
    say(game, 'good', `${spell.name}: a wall of ice rises, impassable.`)
  },
  // within 6" of the marker nobody sees out
  'frostland-tempest-invocation-of-the-ice-storm': (game, caster, t, spell, ctx) => { onGround(game, caster, spell, { what: 'icestorm', at: pointFrom(game, caster, t, ctx), r: 6 }); say(game, 'good', `${spell.name}: nothing within 6" of the marker can see out.`) },
  'frostland-hags-the-forbidden-fens': (game, caster, t, spell) => { if (t) { lasting(game, caster, spell, t, { sandsDanger: true, noMarchSpell: true }); say(game, 'bad', `${t.name} moves as through marshland.`) } },
  // do as the caster says, or every model is hit and wounded on 4+
  'frostland-hags-cursed-pledge': async (game, caster, t, spell) => {
    if (!t) return
    const refuse = game.spellAsk ? await game.spellAsk(`${t.name}: obey ${spell.name} (the caster moves it or turns its shooting on its own side), or refuse and be hurt?`, [['Refuse', true], ['Obey', false]], { side: t.side }) : true
    const friends = onTable(game).filter(o => o.side === t.side && o !== t)
    if (!refuse && friends.length && t.ranged) {
      const v = await choose(game, caster, `${spell.name}: which of its friends does ${t.name} shoot?`, friends)
      const { shoot } = await import('./shooting.js')
      const was = t.status.shot
      t.status.shot = false
      await shoot(game, t, v, game.spellAsk)
      t.status.shot = was
      return
    }
    const n = alive(t).length
    const w = rollDice(game.rng, n).filter(d => d >= 4).length
    say(game, 'roll', `${spell.name}: ${t.name} refuses: ${n} hits, ${w} wound on 4+.`)
    const sv = saveFor(t, { spell: true }).armour
    const through = sv <= 6 ? rollDice(game.rng, w).filter(d => d < sv).length : w
    if (through) applyWounds(game, t, through, spell.name)
  },
  'lizardmen-geomancy-entomb': (game, caster, t, spell) => { if (t && !engagedWith(t)) { lasting(game, caster, spell, t, { entombed: true, noShoot: true, held: true }); say(game, 'bad', `${t.name} is entombed: it cannot move, shoot or be harmed.`) } },
  'lizardmen-geomancy-cavernous-crevasse': (game, caster, t, spell, ctx) => {
    const from = pointFrom(game, caster, t, ctx); const me = centre(hostOf(game, caster) || caster)
    const l = Math.hypot(from.x - me.x, from.y - me.y) || 1
    lineStrike(game, caster, from, { x: from.x + (from.x - me.x) / l, y: from.y + (from.y - me.y) / l }, 12, spell.name)
  },
  'ratmen-ruin-cracks-call': (game, caster, t, spell, ctx) => lineStrike(game, caster, centre(hostOf(game, caster) || caster), pointFrom(game, caster, t, ctx), 24, spell.name),
  'ogre-clans-great-maw-feast-of-the-fallen': (game, caster, t, spell) => { if (t) { lasting(game, caster, spell, t, { feasting: true }); say(game, 'good', `${t.name} regains a Wound for each it causes in combat.`) } },
  // a template of dangerous ground that fails on 1-2; it bites whoever is on it each turn
  'ogre-clans-great-maw-voracious-maw': (game, caster, t, spell, ctx) => {
    game.effects = (game.effects || []).filter(e => !(e.kind === 'ground' && e.what === 'maw'))
    const c = pointFrom(game, caster, t, ctx)
    onGround(game, caster, spell, { what: 'maw', at: c, r: 2.5, remains: false })
    say(game, 'bad', `${spell.name} opens.`)
    mawBite(game)
  },
  'orcs-goblins-big-war-cry-raise-great-idol': (game, caster, t, spell, ctx) => { onGround(game, caster, spell, { what: 'idol', at: pointFrom(game, caster, t, ctx), r: 6, remains: false }); say(game, 'good', `${spell.name}: friendly Orcs within 6" of it re-roll missed attacks; units there re-roll failed charges.`) },
  'orcs-goblins-bad-moon-cave-beast-lure': (game, caster, t, spell) => {
    if (!t || !/cave[ -]beast/i.test(`${t.name} ${t.entryId}`)) { say(game, '', `${spell.name} only moves Cave Beasts.`); return }
    const n = d6(game.rng) + d6(game.rng)
    say(game, 'roll', `${spell.name}: ${t.name} bounds forward 2D6 = ${n}" (moved ${drift(game, t, t.facing, n)}").`)
  },
  'orcs-goblins-bad-moon-mesmerise': (game, caster, t, spell) => { if (t && !engagedWith(t)) { lasting(game, caster, spell, t, { mesmerised: caster.id }); say(game, 'bad', `${t.name} cannot charge, shoot or cast at ${caster.name}.`) } },
  'orcs-goblins-bad-moon-call-da-moon': (game, caster, t, spell, ctx) => {
    let c = pointFrom(game, caster, t, ctx)
    const roll = d6(game.rng)
    if (roll === 1) { c = centre(caster); say(game, 'bad', `${spell.name}: misfire — it falls on the caster.`) } else if (roll <= 4) {
      const drop = d6(game.rng); const a = game.rng() * Math.PI * 2
      c = { x: c.x + Math.cos(a) * drop, y: c.y + Math.sin(a) * drop }
      say(game, 'roll', `${spell.name} scatters ${drop}".`)
    }
    let hole = true
    for (const u of unitsNear(game, c, 1.5)) {
      const n = modelsNear(u, c, 1.5)
      if (hole) { hole = false; spellHits(game, u, 1, 6, 0, { multipleWounds: 'D3', label: `${spell.name}, centre: ` }); if (n > 1) spellHits(game, u, n - 1, 3, 0, { label: `${spell.name}: ` }) } else spellHits(game, u, n, 3, 0, { label: `${spell.name}: ` })
    }
  },
  'orcs-goblins-spider-god-deadly-webbing': (game, caster, t, spell) => { if (t) { lasting(game, caster, spell, t, { sandsDanger: true, noMarchSpell: true }); say(game, 'bad', `${t.name} treats all ground as dangerous and cannot march.`) } },
  'orcs-goblins-spider-god-web-of-fear': (game, caster, t, spell) => {
    const at = hostOf(game, caster) || caster
    for (const u of onTable(game).filter(o => o.side !== caster.side && distanceBetween(at, o) <= 18)) lasting(game, caster, spell, u, { webFear: true })
    say(game, 'bad', `${spell.name}: enemies within 18" fear every Arachnid.`)
  },
  'ratmen-ruin-warp-shield': (game, caster, t, spell, ctx) => {
    const u = t || hostOf(game, caster) || caster
    const n = Math.min(10, Math.max(1, Number(ctx.result) || d6(game.rng) + d6(game.rng)))
    lasting(game, caster, spell, u, { warpShield: n })
    say(game, 'good', `${u.name} will ignore the next ${n} missile hits.`)
  },
  // once cast it cannot be dispelled: each Magic phase a D6, 4+ it opens
  'ratmen-ruin-pit-of-the-underworld': (game, caster, t, spell, ctx) => { onGround(game, caster, spell, { what: 'pit', at: pointFrom(game, caster, t, ctx), r: 2.5, remains: false }); say(game, 'bad', `${spell.name}: the ground there begins to give.`) },
  'ratmen-ruin-madness': (game, caster, t, spell) => {
    if (!t || engagedWith(t)) return
    const a = game.rng() * Math.PI * 2; const n = d6(game.rng) + d6(game.rng)
    t.facing = a
    say(game, 'bad', `${spell.name}: ${t.name} turns and runs 2D6 = ${n}" (moved ${drift(game, t, a, n)}").`)
  },
  'ratmen-plague-pestilent-breath': (game, caster, t, spell, ctx) => {
    const from = centre(caster)
    templateHits(game, null, 0, 2, 0, { poly: flameTemplate(from, pointFrom(game, caster, t, ctx)), except: caster, noArmour: true, label: `${spell.name}: ` })
  },
  'ratmen-plague-purulent-world-sores': (game, caster, t, spell, ctx) => {
    const c = pointFrom(game, caster, t, ctx)
    game.terrain.push({ id: `sores-${game.terrain.length}`, kind: 'marsh', at: c, size: 6, poly: patch(c, 3), sores: true })
    onGround(game, caster, spell, { what: 'sores', at: c, r: 3, bitten: [], remains: false })
    say(game, 'bad', `${spell.name}: a festering marsh appears.`)
    soresBite(game)
  },
  'ratmen-stealth-stickypaws': (game, caster, t, spell) => { if (t) { const had = t.special.has('Strider'); t.special.add('Strider'); lasting(game, caster, spell, t, {}, [() => { if (!had) t.special.delete('Strider') }]); say(game, 'good', `${t.name} clambers over anything.`) } },
  'ratmen-stealth-brittle-bone': (game, caster, t, spell) => { if (t) { lasting(game, caster, spell, t, { sandsDanger: true }); say(game, 'bad', `${t.name} takes a Dangerous Terrain test whenever it moves.`) } },
  'ratmen-stealth-pelt-of-the-assassin': (game, caster, t, spell) => { if (t) { lasting(game, caster, spell, t, { pelted: { ...t.pos } }); say(game, 'good', `${t.name} cannot be seen from more than 12" away while it stays still.`) } },
  'desert-dead-old-desert-the-eternal-incantation-of-the-eternal-dead': (game, caster, t, spell) => { lasting(game, caster, spell, caster, { eternalDead: 1 }); say(game, 'good', `${caster.name}'s magic restores one more Wound.`) }
}

export async function runSpecialSpell (game, caster, target, id, spell, ctx) {
  const f = SPELLS[id]
  if (!f) { say(game, '', `${spell.name}: apply it from its text. ${spell.text}`); return null }
  await f(game, caster, target, spell, ctx)
  return {}
}
export const specialIds = () => Object.keys(SPELLS)

function mawBite (game) {
  for (const e of groundOf(game, 'maw')) {
    let caused = 0
    for (const u of unitsNear(game, e.at, e.r)) {
      const n = modelsNear(u, e.at, e.r)
      const w = rollDice(game.rng, n).filter(d => d <= 2).length
      say(game, 'roll', `${e.spell}: ${u.name}, ${n} Dangerous Terrain test${s2(n)} failing on 1-2 — ${w} Wound${s2(w)}.`)
      if (w) { applyWounds(game, u, w, e.spell); caused += w }
    }
    if (caused >= 5) { game.effects = game.effects.filter(x => x !== e); say(game, '', `${e.spell} is sated and closes.`) }
  }
}
function soresBite (game) {
  for (const e of groundOf(game, 'sores')) {
    for (const u of unitsNear(game, e.at, e.r)) {
      if (e.bitten.includes(u.id)) continue
      e.bitten.push(u.id)
      spellHits(game, u, modelsNear(u, e.at, e.r), 1, 0, { noArmour: true, label: `${e.spell}: ` })
    }
  }
}

// ---- as each turn starts (turn.js) ----
export function spellsTurnStart (game) {
  mawBite(game)
  soresBite(game)
  for (const e of groundOf(game, 'pit')) {
    const d = d6(game.rng)
    say(game, 'roll', `${e.spell}: D6 = ${d}${d >= 4 ? ' — the pit opens' : ''}.`)
    if (d < 4) continue
    for (const u of unitsNear(game, e.at, e.r)) crush(game, u, modelsNear(u, e.at, e.r), e.spell)
    game.effects = game.effects.filter(x => x !== e)
  }
  const ld = u => { const d = rollDice(game.rng, 2); return { ok: d[0] + d[1] <= Math.max(0, ...alive(u).map(m => m.profile.Ld ?? 0)), text: d.join('+') } }
  // a summoned monster's wounds, its death included, are felt by its summoner
  for (const u of game.units.filter(u => u.summonedBy != null)) {
    const now = u.status.removed ? 0 : woundsOf(u)
    const lost = (u.status.summonWounds ?? now) - now
    u.status.summonWounds = now
    const w = unitById(game, u.summonedBy)
    for (let i = 0; i < lost && w && live(w); i++) if (fails(game, val(w, 'T') || 3)) applyWounds(game, w, 1, 'the summoned monster\'s wounds, no saves')
  }
  for (const u of game.units) {
    if (u.status.removed || isDead(u)) continue
    // the frog (the Curse of the Lady): on its own turn it tests to return, or hops away
    if (u.status.ladyFrog && u.side === game.active) {
      const t = ld(u)
      say(game, 'roll', `${u.name} the frog tests Leadership: ${t.text} — ${t.ok ? 'it is itself again' : 'still a frog'}.`)
      const a = game.rng() * Math.PI * 2
      if (t.ok) { u.status.frog = false; u.status.ladyFrog = false; u.placed = true; u.facing = a } else { const hop = d6(game.rng); u.pos = { x: Math.max(1, Math.min(TABLE.w - 1, u.pos.x + Math.cos(a) * hop)), y: Math.max(1, Math.min(TABLE.h - 1, u.pos.y + Math.sin(a) * hop)) } }
      continue
    }
    if (!u.placed) continue
    if (u.status.glamoured && u.side === game.active) {
      const d = rollDice(game.rng, 3).sort((a, b) => b - a)
      const ok = d[0] + d[1] <= Math.max(0, ...alive(u).map(m => m.profile.Ld ?? 0))
      say(game, 'roll', `Glamour of Loremage Prince: ${u.name} tests Leadership on the higher two of [${d.join(' ')}] — ${ok ? 'it may move' : 'bewildered'}.`)
      if (!ok) { const a = game.rng() * Math.PI * 2; const n = d6(game.rng); say(game, 'roll', `${u.name} wanders D6 = ${n}" (moved ${drift(game, u, a, n)}").`); u.status.moved = true }
    }
    if (u.status.pelted && Math.hypot(u.pos.x - u.status.pelted.x, u.pos.y - u.status.pelted.y) > 0.1) endOn(game, u, /pelt of the assassin/i)
  }
}
function endOn (game, u, re) {
  for (const e of (game.effects || []).filter(e => e.unitId === u.id && re.test(e.spell || e.spellName || spellById(e.spellId)?.name || ''))) {
    game.effects = game.effects.filter(x => x !== e)
    e.revert?.()
    say(game, '', `${e.spell || e.spellName || spellById(e.spellId)?.name} ends on ${u.name}.`)
  }
}

// ---- being targeted (shooting.js, charge.js, magic.js) ----
// why `u` may not shoot at, charge or cast at `t` because of one of these spells, or null
export function spellShield (game, u, t) {
  if (t.status.entombed) return `${t.name} is entombed and cannot be touched`
  const m = u.status.mesmerised
  if (m != null && (m === t.id || m === t.status.joinedTo || (t.joined || []).some(c => c.id === m))) return `${u.name} is mesmerised and cannot turn on ${t.name}`
  if (t.status.pelted && Math.hypot(t.pos.x - t.status.pelted.x, t.pos.y - t.status.pelted.y) <= 0.1 && distanceBetween(u, t) > 12) return `${t.name} cannot be seen from more than 12" away (the Pelt of the Assassin)`
  for (const e of groundOf(game, 'icestorm')) {
    const inside = x => { const c = centre(x); return Math.hypot(c.x - e.at.x, c.y - e.at.y) <= e.r }
    if (inside(u) && !inside(t)) return `${u.name} cannot see out of the ice storm`
  }
  return null
}
// the hits of a volley that get past a Warp Shield; a Missile Mirror throws some back
export function spellVolley (game, u, t, hits, S) {
  let n = hits
  if (u.status.mirrorShots && n) {
    const back = rollDice(game.rng, n).filter(d => d >= 4).length
    say(game, 'roll', `Missile Mirror: ${back} of ${n} shot${s2(n)} come back at ${u.name}.`)
    if (back) spellHits(game, u, back, S, 0, { label: 'Missile Mirror: ' })
    n -= back
  }
  if (t.status.warpShield && n) {
    const stop = Math.min(n, t.status.warpShield)
    say(game, 'roll', `Warp Shield: ${stop} hit${s2(stop)} on ${t.name} ignored.`)
    const over = n > t.status.warpShield
    t.status.warpShield -= stop
    n -= stop
    if (over) { endOn(game, t, /warp shield/i); const x = d6(game.rng); say(game, 'bad', `The Warp Shield bursts: D6 = ${x} Strength 3 hits.`); spellHits(game, t, x, 3, 0, { label: 'Warp Shield: ' }) }
  }
  return n
}
// the Great Idol: +re-roll of missed close combat attacks for friendly Orcs beside it
export const idolBlesses = (game, u) => /orc/i.test(`${u.name} ${(u.troopType || []).join(' ')}`) && groundOf(game, 'idol').some(e => e.side === u.side && Math.hypot(centre(u).x - e.at.x, centre(u).y - e.at.y) <= e.r)
export const idolNear = (game, u) => groundOf(game, 'idol').some(e => Math.hypot(centre(u).x - e.at.x, centre(u).y - e.at.y) <= e.r)
// the Feast of the Fallen: a Wound back for each caused in close combat
export function feast (game, a, unsaved) {
  if (!a.status.feasting || !unsaved) return
  let left = unsaved; let back = 0
  for (const m of a.models) {
    const max = m.startW || m.profile?.W || 1
    const k = Math.min(left, max - Math.max(0, m.wounds))
    if (k > 0) { m.wounds = Math.max(0, m.wounds) + k; left -= k; back += k }
  }
  if (back) say(game, 'good', `Feast of the Fallen: ${a.name} regains ${back} Wound${s2(back)}.`)
}

// =====================================================================================================================
// THE SPELLS THE TEXT PARSER ONLY HALF READ (data/wap/specialSpells.js)
const sumD6 = (game, n) => rollDice(game.rng, n).reduce((a, b) => a + b, 0)
const fromCaster = (game, caster) => centre(hostOf(game, caster) || caster)
const lostModels = (u, before) => !u.status.removed && alive(u).length < before
const panic = async (game, u, from, why) => { const { panicTest } = await import('./shooting.js'); if (live(u) && !u.status.fleeing) panicTest(game, u, from, why) }
// every model touched by a cone from the caster takes what `hit` says
const breath = (S, o = {}) => (game, caster, t, spell, ctx) => {
  const from = fromCaster(game, caster)
  const poly = flameTemplate(from, pointFrom(game, caster, t, ctx))
  templateHits(game, null, 0, S, o.AP || 0, { poly, except: caster, flaming: !!o.flaming, noArmour: !!o.noArmour, label: `${spell.name}: ` })
}
const insidePoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i].y > p.y) !== (poly[j].y > p.y) && p.x < (poly[j].x - poly[i].x) * (p.y - poly[i].y) / (poly[j].y - poly[i].y) + poly[i].x) c = !c; return c }
// a test for each model; a failure is a Wound with no armour save
function testOrWound (game, u, models, stat, label) {
  const v = val(u, stat)
  let n = 0
  for (let i = 0; i < models; i++) if (fails(game, v)) n++
  say(game, 'roll', `${label}: ${models} ${stat === 'T' ? 'Toughness' : 'Strength'} test${s2(models)} for ${u.name} (${v}) — ${n} failed.`)
  if (n) applyWounds(game, u, n, `${label}, no armour save`)
}
const streamOfCorruption = (game, caster, t, spell, ctx) => {
  const poly = flameTemplate(fromCaster(game, caster), pointFrom(game, caster, t, ctx))
  for (const u of onTable(game).filter(u => u !== caster)) {
    const n = modelSlots(u).filter(sl => insidePoly(sl.at, poly)).length
    if (n) testOrWound(game, u, n, 'T', spell.name)
  }
}
// the models along a line `length` long, from the caster towards the point
function alongLine (game, from, to, length, except) {
  const l = Math.hypot(to.x - from.x, to.y - from.y) || 1
  const dx = (to.x - from.x) / l * length; const dy = (to.y - from.y) / l * length
  return onTable(game).filter(u => u !== except).map(u => [u, modelSlots(u).filter(sl => {
    const k = Math.max(0, Math.min(1, ((sl.at.x - from.x) * dx + (sl.at.y - from.y) * dy) / (dx * dx + dy * dy || 1)))
    return Math.hypot(sl.at.x - from.x - dx * k, sl.at.y - from.y - dy * k) <= 0.5 + (u.base?.w || 1) / 2
  }).length]).filter(([, n]) => n)
}
const line = (length, S, o = {}, after = null) => async (game, caster, t, spell, ctx) => {
  for (const [u, n] of alongLine(game, fromCaster(game, caster), pointFrom(game, caster, t, ctx), length, caster)) {
    const before = alive(u).length
    spellHits(game, u, n, S, o.AP || 0, { flaming: !!o.flaming, noArmour: !!o.noArmour, multipleWounds: o.multipleWounds || null, label: `${spell.name}: ` })
    if (after && lostModels(u, before)) await after(game, caster, u, spell)
  }
}
const noMarchAfter = (game, caster, u, spell) => { lasting(game, caster, spell, u, { noMarchSpell: true }); say(game, 'bad', `${u.name} may not march in its next Movement phase.`) }
const panicAfter = (game, caster, u, spell) => panic(game, u, caster, `casualties from ${spell.name}`)
// round templates: `count` of them, the first at the point, the rest on enemies the caster picks within range
async function templatesAt (game, caster, t, spell, ctx, count, r, hit) {
  let c = pointFrom(game, caster, t, ctx)
  const range = Number(String(spell.range).match(/\d+/)?.[0] || 24)
  for (let i = 0; i < count; i++) {
    for (const u of unitsNear(game, c, r)) await hit(u, modelsNear(u, c, r))
    if (i + 1 >= count) break
    const next = await choose(game, caster, `${spell.name}: where does template ${i + 2} go?`, onTable(game).filter(o => o.side !== caster.side && distanceBetween(hostOf(game, caster) || caster, o) <= range))
    if (!next) break
    c = centre(next)
  }
}
const singleWound = (game, t, S, label) => spellHits(game, t, 1, S, 0, { noArmour: true, multipleWounds: 'D3', label: `${label}: ` })
// roll a D6 for each unit within range; the score each kind needs to be caught
const wave = (r, need, dice, S, o) => (game, caster, t, spell) => {
  const at = hostOf(game, caster) || caster
  for (const u of onTable(game).filter(u => u !== at && distanceBetween(at, u) <= r)) {
    const d = d6(game.rng)
    const n = need(u, caster)
    say(game, 'roll', `${spell.name}: ${u.name} ${d}, caught on ${n}+.`)
    if (d >= n) spellHits(game, u, sumD6(game, dice), S, 0, { noArmour: !!o.noArmour, label: `${spell.name} on ${u.name}: ` })
  }
}
// a spell that bites again at the end of each Magic phase
const again = (game, caster, spell, unit, what, extra = {}) => addEffect(game, { fresh: what === 'phoenix' || what === 'spirits', kind: 'again', what, spell: spell.name, spellId: spell.id, side: caster.side, casterId: caster.id, unitId: unit.id, remains: !!spell.remainsInPlay, ...extra })

Object.assign(SPELLS, {
  'beastmen-wild-bray-scream': breath(4),
  'cathay-yang-dragons-breath': breath(5, { flaming: true }),
  'frostland-ice-midwinters-kiss': breath(4),
  'frostland-hags-witchbrew': breath(4),
  'orcs-goblins-big-war-cry-green-puke': breath(3, { AP: -2 }),
  'orcs-goblins-troll-magic-torrent-of-filth': breath(4, { noArmour: true }),
  'beastmen-plague-stream-of-corruption': streamOfCorruption,
  'chaos-daemons-plague-stream-of-corruption': streamOfCorruption,
  'beastmen-excess-lash-of-excess': line(24, 4, { AP: -1 }, noMarchAfter),
  'chaos-daemons-excess-lash-of-excess': line(24, 4, { AP: -1 }, noMarchAfter),
  'chaos-dwarfs-bullfather-hell-hammer': line(18, 6, { flaming: true, multipleWounds: 'D3' }, panicAfter),
  'hobgoblins-hiiyaaarrghh-gaze-of-brawn-khan': line(24, 3, { noArmour: true }),
  'orcs-goblins-little-war-cry-gaze-of-brawn': line(24, 3, { noArmour: true }),
  'frostland-ice-frostbeam': line(30, 4, { AP: -1 }),
  'frostland-tempest-biting-wind': line(18, 2),
  'orcs-goblins-big-war-cry-gaze-of-cunning': line(30, 5),
  // from the table corner nearest the point to the caster
  'lizardmen-geomancy-earth-line': (game, caster, t, spell, ctx) => {
    const p = pointFrom(game, caster, t, ctx)
    const corner = [{ x: 0, y: 0 }, { x: TABLE.w, y: 0 }, { x: 0, y: TABLE.h }, { x: TABLE.w, y: TABLE.h }].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]
    const to = fromCaster(game, caster)
    for (const [u, n] of alongLine(game, corner, to, Math.hypot(to.x - corner.x, to.y - corner.y), caster)) testOrWound(game, u, n, 'T', spell.name)
  },
  'chaos-dwarfs-bullfather-lava-storm': (game, caster, t, spell, ctx) => templatesAt(game, caster, t, spell, ctx, d3(game.rng), 1.5, (u, n) => spellHits(game, u, n, 5, 0, { flaming: true, multipleWounds: 'D3', label: `${spell.name}: ` })),
  'frostland-hags-cursed-cauldron': (game, caster, t, spell, ctx) => templatesAt(game, caster, t, spell, ctx, d3(game.rng), 1.5, (u, n) => spellHits(game, u, n, 3, 0, { label: `${spell.name}: ` })),
  // the stomp, then a D6: 1 the enemy places it again, 2-3 it ends, 4-6 again
  'orcs-goblins-big-war-cry-foot-of-brawn': async (game, caster, t, spell, ctx) => {
    let c = pointFrom(game, caster, t, ctx)
    for (let i = 0; i < 12; i++) {
      for (const u of unitsNear(game, c, 1.5)) spellHits(game, u, modelsNear(u, c, 1.5), 5, 0, { multipleWounds: 'D3', label: `${spell.name}: ` })
      const d = d6(game.rng)
      say(game, 'roll', `${spell.name}: ${d} — ${d === 1 ? 'your opponent places the next stomp' : d <= 3 ? 'it ends' : 'it stamps again'}.`)
      if (d === 2 || d === 3) return
      const chooser = d === 1 ? { ...caster, side: 1 - caster.side } : caster
      const next = await choose(game, chooser, `${spell.name}: where does the foot land?`, onTable(game).filter(o => o.side !== chooser.side))
      if (!next) return
      c = centre(next)
      if (d === 1) { for (const u of unitsNear(game, c, 1.5)) spellHits(game, u, modelsNear(u, c, 1.5), 5, 0, { multipleWounds: 'D3', label: `${spell.name}: ` }); return }
    }
  },
  'frostland-ice-heart-of-winter': async (game, caster, t, spell, ctx) => {
    await templatesAt(game, caster, t, spell, ctx, 1, 1.5, (u, n) => {
      testOrWound(game, u, n, 'T', spell.name)
      if (live(u)) lasting(game, caster, spell, u, {}, [statModFor(game, u, ['M'], -Math.floor(val(u, 'M') / 2), 1)])
    })
  },
  'ratmen-ruin-scorch': async (game, caster, t, spell, ctx) => {
    await templatesAt(game, caster, t, spell, ctx, 1, 2.5, async (u, n) => {
      const before = alive(u).length
      spellHits(game, u, n, 4, 0, { flaming: true, label: `${spell.name}: ` })
      if (lostModels(u, before)) await panicAfter(game, caster, u, spell)
    })
  },
  'frostland-ice-death-frost': (game, caster, t, spell) => {
    if (!t) return
    const T = val(t, 'T')
    if (!fails(game, T)) { say(game, 'roll', `${spell.name}: ${t.name} passes its Toughness test.`); return }
    const n = d6(game.rng)
    say(game, 'bad', `${spell.name}: ${t.name} fails its Toughness test and suffers D6 = ${n} Wounds.`)
    applyWounds(game, t, n, `${spell.name}, no armour save`)
  },
  'orcs-goblins-big-war-cry-eadbutt': (game, caster, t, spell) => { if (t) singleWound(game, t, 4, spell.name) },
  'ratmen-stealth-shadow-strike': (game, caster, t, spell) => {
    if (!t) return
    const n = sumD6(game, 3); const ws = val(t, 'WS')
    let failed = 0
    for (let i = 0; i < n; i++) if (fails(game, ws)) failed++
    say(game, 'roll', `${spell.name}: 3D6 = ${n} Weapon Skill tests for ${t.name} (${ws}) — ${failed} failed.`)
    spellHits(game, t, failed, 4, 0, { label: `${spell.name}: ` })
  },
  'ratmen-ruin-hexstorm': wave(12, (u, c) => (u.side === c.side ? 6 : 3), 1, 5, { noArmour: true }),
  'ratmen-plague-air-of-pestilence': wave(12, (u, c) => ([...u.special].some(r => /Pestilens/i.test(r)) || /plague/i.test(u.name) ? 5 : u.side === c.side ? 4 : 2), 2, 3, { noArmour: true }),
  // every model tests Toughness; then it may spread
  'ratmen-plague-plague': async (game, caster, t, spell) => {
    if (!t) return
    const struck = new Set()
    const catches = u => { struck.add(u.id); testOrWound(game, u, alive(u).length, 'T', spell.name) }
    for (const u of [t, ...(t.status.engaged ? onTable(game).filter(o => t.engagedWith?.[o.id]) : [])]) if (live(u)) catches(u)
    for (let i = 0; i < 12; i++) {
      const d = d6(game.rng)
      if (d >= 2 && d <= 4) { say(game, 'roll', `${spell.name}: ${d} — it burns out.`); return }
      const side = d === 1 ? 1 - caster.side : caster.side
      const near = onTable(game).filter(u => !struck.has(u.id) && onTable(game).concat([t]).some(p => struck.has(p.id) && distanceBetween(p, u) <= 6))
      if (!near.length) return
      const pick = game.spellAsk ? await game.spellAsk(`${spell.name} rolled ${d}: spread it to another unit?`, [['End it', null], ...near.map(u => [u.name, u])], { side }) : null
      if (!pick) return
      catches(pick)
    }
  },
  'dark-elves-dark-magic-anchan-rogar-the-soul-stealer': (game, caster, t, spell) => {
    if (!t) return
    const n = rollDice(game.rng, alive(t).length).filter(d => d >= 5).length
    say(game, 'roll', `${spell.name}: ${n} Wound${s2(n)} on ${t.name}, no armour save.`)
    if (!n) return
    applyWounds(game, t, n, `${spell.name}, no armour save`)
    const gain = rollDice(game.rng, n).filter(d => d >= 5).length
    const m = caster.models[0]
    const k = Math.min(gain, 10 - m.wounds)
    if (k > 0) { m.wounds += k; m.startW = Math.max(m.startW || 1, m.wounds); say(game, 'good', `${caster.name} steals ${k} Wound${s2(k)}.`) }
  },
  'wood-elves-elder-forest-cage-of-thorns': (game, caster, t, spell) => { if (t) { lasting(game, caster, spell, t, { thorned: true }, [statModFor(game, t, ['M'], -Math.floor(val(t, 'M') / 2), 1)]); say(game, 'bad', `${t.name} is caged: half movement, and D6 Strength 3 hits whenever it moves.`) } },
  'lizardmen-geomancy-ruination-of-cities': (game, caster, t, spell) => {
    if (!t) return
    const n = sumD6(game, t.status.garrison ? 3 : 2)
    const before = woundsOf(t)
    spellHits(game, t, n, 5, 0, { label: `${spell.name}: ` })
    if (live(t) && woundsOf(t) < before) lasting(game, caster, spell, t, {}, [statModFor(game, t, ['M'], -Math.floor(val(t, 'M') / 2), 1)])
  },
  'ogre-clans-great-maw-braingobbler': async (game, caster, t, spell) => {
    if (!t) return
    const { panicTest } = await import('./shooting.js')
    if (!panicTest(game, t, caster, spell.name, { testOnly: true })) { await panic(game, t, caster, spell.name); return }
    const had = t.special.has('Stupidity')
    t.special.add('Stupidity')
    lasting(game, caster, spell, t, {}, [() => { if (!had) t.special.delete('Stupidity') }])
    say(game, 'bad', `${t.name} keeps its nerve but is left Stupid.`)
  },
  'orcs-goblins-bad-moon-face-of-da-bad-moon': (game, caster, t, spell) => {
    const had = caster.special.has('Terror')
    caster.special.add('Terror')
    lasting(game, caster, spell, caster, {}, [() => { if (!had) caster.special.delete('Terror') }])
    for (const u of onTable(game).filter(o => o.side !== caster.side)) lasting(game, caster, spell, u, {}, [statModFor(game, u, ['Ld'], -1, 1)])
    say(game, 'bad', `${caster.name} wears the Face of da Bad Moon: it causes Terror, and the enemy is at -1 Leadership.`)
  },
  'dogs-of-war-battle-magic-arrow-storm': (game, caster, t, spell) => { if (t) { lasting(game, caster, spell, t, { extraShot: true }); say(game, 'good', `${t.name} fires an extra shot with each missile weapon.`) } },

  // ---- additions to what the parser read ----
  // every model attacks its own unit, with the weapon the caster picks
  'beastmen-change-treason-of-change': (g, c, t, s) => treason(g, c, t, s),
  'chaos-daemons-change-treason-of-change': (g, c, t, s) => treason(g, c, t, s),
  '+frostland-ice-form-of-the-frostfiend': (g, c, t, s) => beastShape(g, c, s),
  '+frostland-hags-form-of-the-ancient-widow': (g, c, t, s) => beastShape(g, c, s),
  // (these three are vortexes: what they do to whoever they touch is in vortexTouched and sunBlesses below)
  '+frostland-tempest-iceshard-blizzard': () => {},
  '+ratmen-stealth-veil-of-shadows': () => {},
  '+orcs-goblins-savage-war-cry-the-evil-sun': () => {},
  '+dogs-of-war-battle-magic-sword-of-rezhebel': (game, caster, t, spell) => {
    if (!t) return
    const reverts = [statModFor(game, t, ['A'], 1)]
    for (const r of ['Flaming Attacks', 'Magical Attacks']) { const had = t.special.has(r); t.special.add(r); reverts.push(() => { if (!had) t.special.delete(r) }) }
    lasting(game, caster, spell, t, {}, reverts)
  },
  '+desert-dead-old-desert-sunlords-incantation-of-righteous-smiting': (game, caster, t, spell) => { if (t) lasting(game, caster, spell, t, { extraShot: true }) },
  '+wood-elves-elder-forest-the-hidden-path': (game, caster, t, spell) => { if (t) lasting(game, caster, spell, t, { hiddenPath: true }) },
  '+wood-elves-elder-forest-the-twilight-host': (game, caster, t, spell) => { if (t) lasting(game, caster, spell, t, { twilight: true }) },
  // every 6 it rolls To Hit, To Wound or to save is rolled again (combat.js, shooting.js, damage.js)
  'hobgoblins-hiiyaaarrghh-brawn-khanll-fix-it': (game, caster, t, spell) => { if (t) { lasting(game, caster, spell, t, { reroll6s: spell.name, morksCurse: true }); say(game, 'bad', `${t.name} must roll its 6s again.`) } },
  'dark-elves-dark-magic-shroud-of-despair': (game, caster, t, spell) => {
    const at = hostOf(game, caster) || caster
    for (const u of onTable(game).filter(o => o.side !== caster.side && distanceBetween(at, o) <= 12)) lasting(game, caster, spell, u, { noInspire: true, despair: true })
  },
  '+high-elves-high-magic-flames-of-the-phoenix': (game, caster, t, spell) => { if (t) again(game, caster, spell, t, 'phoenix', { S: 3 }) },
  '+frostland-hags-vengeance-of-spirits': (game, caster, t, spell) => { if (t) again(game, caster, spell, t, 'spirits', { S: 1 }) },
  '+frostland-hags-hags-curse': (game, caster, t, spell) => { if (t) again(game, caster, spell, t, 'hag', { reverts: [] }) },
  '+orcs-goblins-bad-moon-spore-maws': (game, caster, t, spell) => { if (t) again(game, caster, spell, t, 'maws') },
  '+ratmen-ruin-death-frenzy': (game, caster, t, spell) => { if (t?.status.deathFrenzied) again(game, caster, spell, t, 'frenzy'); if (t) t.status.deathFrenzied = true },
  '+hobgoblins-hiiyaaarrghh-sneaky-stabbin': (game, caster, t, spell) => { if (t) lasting(game, caster, spell, t, { sneaky: true }) },
  '+orcs-goblins-little-war-cry-sneaky-stabbin': (game, caster, t, spell) => { if (t) lasting(game, caster, spell, t, { sneaky: true }) },
  '+hobgoblins-hiiyaaarrghh-nikkit-nikkit': (g, c, t, s) => nikkit(g, c, t, s),
  '+orcs-goblins-little-war-cry-nikkit-nikkit': (g, c, t, s) => nikkit(g, c, t, s),
  '+beastmen-change-glean-magic': (g, c, t) => glean(g, c, t),
  '+chaos-daemons-change-glean-magic': (g, c, t) => glean(g, c, t),
  // it leaps on to further enemy units within 6", a 3+ each time
  '+frostland-hags-curse-of-the-ancient-witch': (game, caster, t, spell) => {
    const seen = new Set([t?.id])
    let from = t
    while (from && d6(game.rng) >= 3) {
      const next = onTable(game).filter(u => u.side !== caster.side && !seen.has(u.id) && distanceBetween(from, u) <= 6).sort((a, b) => distanceBetween(from, a) - distanceBetween(from, b))[0]
      if (!next) break
      seen.add(next.id)
      lasting(game, caster, spell, next, { mustRerollSaves: true })
      say(game, 'bad', `${spell.name} leaps to ${next.name}.`)
      from = next
    }
    if (t) lasting(game, caster, spell, t, { mustRerollSaves: true })
  },
  '+frostland-tempest-curse-of-the-midnight-wind': (game, caster, t, spell) => { if (t) lasting(game, caster, spell, t, { windCursed: true }) },
  '+frostland-ice-ice-sheet': (game, caster, t, spell) => { if (t) lasting(game, caster, spell, t, { sandsDanger: true }) },
  '+desert-dead-old-desert-soulweighers-incantation-of-vengeance': (game, caster, t, spell) => { if (t) lasting(game, caster, spell, t, { sandsDanger: true }) },
  '+frostland-ice-crystal-sanctuary': (game, caster, t, spell) => { const u = t || hostOf(game, caster) || caster; lasting(game, caster, spell, u, { endsOnMove: { name: spell.name, at: { ...u.pos } } }) },
  '+lizardmen-geomancy-earthen-ramparts': (game, caster, t, spell) => { if (t) lasting(game, caster, spell, t, { endsOnMove: { name: spell.name, at: { ...t.pos } } }) },
  '+orcs-goblins-bad-moon-night-shroud': (game, caster, t, spell) => { const u = hostOf(game, caster) || caster; lasting(game, caster, spell, u, { shrouded: true }) },
  '+orcs-goblins-spider-god-chitinous-armour': (game, caster, t, spell) => {
    if (!t || !/forest goblin|spider/i.test(`${t.name} ${t.entryId}`)) return
    const had = t.special.has('Natural Armour (5+)')
    t.special.add('Natural Armour (5+)')
    lasting(game, caster, spell, t, {}, [() => { if (!had) t.special.delete('Natural Armour (5+)') }])
  },
  '+orcs-goblins-troll-magic-rapid-regeneration': (game, caster, t, spell) => { if (t && [...t.special].some(r => /^Regeneration \([234]\+\)/.test(r))) lasting(game, caster, spell, t, { rerollRegen: true }) },
  // the D3 Wounds come when the spell ends
  '+ratmen-ruin-warp-power': (game, caster, t, spell) => { if (t) lasting(game, caster, spell, t, {}, [() => { if (live(t)) { const n = d3(game.rng); say(game, 'bad', `Warp Power fades: ${t.name} suffers D3 = ${n} Wounds.`); applyWounds(game, t, n, 'Warp Power, no armour save') } }]) }
})

async function treason (game, caster, t, spell) {
  if (!t) return
  const { equip: kit } = await import('./damage.js')
  if (!t.kit) kit(t)
  const weapons = [t.kit.hand, ...(t.kit.melee || [])].filter(Boolean)
  const w = weapons.length > 1 && game.spellAsk ? await game.spellAsk(`${spell.name}: which of ${t.name}'s weapons do they use on each other?`, weapons.map(x => [x.name, x]), { side: caster.side }) || weapons[0] : weapons[0]
  const S = val(t, 'S') + Number(String(w?.S || '').match(/^S\+(\d+)$/)?.[1] || 0)
  const n = alive(t).length * val(t, 'A')
  const ws = val(t, 'WS')
  const hits = rollDice(game.rng, n).filter(d => d >= 4).length
  say(game, 'roll', `${spell.name}: ${t.name} turns on itself with ${w?.name || 'its weapons'}: ${n} attacks at Weapon Skill ${ws}, ${hits} hit (4+), Strength ${S}.`)
  spellHits(game, t, hits, S, Number(String(w?.AP || '').match(/-\d+/)?.[0] || 0), { label: `${spell.name}: ` })
}
// a Wizard in a beast's shape loses the use of every magic item but talismans while it lasts
function beastShape (game, caster, spell) {
  const kept = (caster.items || []).filter(i => ITEMS[i]?.type === 'talisman')
  const gone = (caster.items || []).filter(i => !kept.includes(i))
  if (!gone.length) return
  caster.items = kept
  caster.kit = null
  lasting(game, caster, spell, caster, {}, [() => { caster.items = [...caster.items, ...gone]; caster.kit = null }])
  say(game, '', `${caster.name}'s magic items, talismans apart, do nothing while the shape lasts.`)
}
// what a vortex does besides its hits (spellPhases.js moveVortex)
export function vortexTouched (game, o, v) {
  if (/iceshard blizzard/i.test(v.spellName || '') && !o.status.chilled) {
    const f = statModFor(game, o, ['M'], -Math.floor(val(o, 'M') / 2), 1)
    o.status.chilled = true
    addEffect(game, { kind: 'hex', spell: 'Iceshard Blizzard chill', side: v.side, unitId: o.id, until: 'nextStartOfTurn', revert: () => { f(); delete o.status.chilled } })
    addEffect(game, { kind: 'mod', mod: 'toHit', delta: -1, unitId: o.id, side: v.side, until: 'nextStartOfTurn' })
    say(game, 'bad', `${o.name} is chilled: half movement and -1 To Hit with missiles.`)
  }
  if (/veil of shadows/i.test(v.spellName || '')) { o.status.disruptedTurn = `${game.round}:${game.active}`; say(game, 'bad', `${o.name} is Disrupted for the rest of the turn.`) }
}
// the Evil Sun: friendly Savage Orcs within 6" of it re-roll 1s To Hit
export const sunBlesses = (game, u) => /savage/i.test(`${u.name} ${(u.options || []).join(' ')}`) && (game.effects || []).some(e => e.kind === 'vortex' && e.at && e.side === u.side && /evil sun/i.test(e.spellName || '') && Math.hypot(centre(u).x - e.at.x, centre(u).y - e.at.y) <= 6 + (e.r || 1.5))

// an item of a random kind taken from an enemy character (Nikkit! Nikkit!)
function nikkit (game, caster, t, spell) {
  const items = [...new Set(t?.items || [])]
  if (!items.length) return
  const i = items[Math.floor(game.rng() * items.length)]
  const d = d6(game.rng)
  say(game, 'roll', `${spell.name}: ${itemName(i)}, ${d} — ${d >= 3 ? 'stolen' : 'kept'}.`)
  if (d < 3) return
  t.items = t.items.filter(x => x !== i)
  t.kit = null
  const kind = x => ITEMS[x]?.type
  if (!(caster.items || []).some(x => kind(x) === kind(i))) { caster.items = [...(caster.items || []), i]; caster.kit = null; say(game, 'good', `${caster.name} may use it.`) } else say(game, '', 'The caster has one of that kind already: it is destroyed.')
}
// the Wizard Glean Magic beats loses a spell, and the caster learns it
function glean (game, caster, t) {
  const lost = t?.status.gleaned
  if (!lost || !caster.wizard || caster.wizard.spells.includes(lost) || spellById(lost)?.spellType === 'summoning') return
  caster.wizard.spells.push(lost)
  say(game, 'good', `${caster.name} may now cast ${spellById(lost).name}.`)
}

// ---- the end of each Magic phase (gearMagic.js endOfMagicGear) ----
export function spellsMagicEnd (game) {
  for (const u of game.units.filter(u => u.status.seducedBy != null && live(u))) {
    const d = rollDice(game.rng, 2)
    const ok = d[0] + d[1] <= Math.max(0, ...alive(u).map(m => m.profile.Ld ?? 0))
    say(game, 'roll', `${u.name} fights the Song of Seduction: ${d.join('+')} — ${ok ? 'free' : 'still held'}.`)
    if (ok) endOn(game, u, /seduction/i)
  }
  for (const e of (game.effects || []).filter(e => e.kind === 'again')) {
    const u = unitById(game, e.unitId)
    if (!u || !live(u)) { game.effects = game.effects.filter(x => x !== e); continue }
    if (e.fresh) { e.fresh = false; continue } // ("each subsequent Magic phase")
    if (e.what === 'phoenix' || e.what === 'spirits') {
      e.S += 1
      spellHits(game, u, alive(u).length, e.S, 0, { flaming: e.what === 'phoenix', noArmour: e.what === 'spirits', label: `${e.spell}: ` })
    }
    if (e.what === 'hag') {
      e.reverts.push(statModFor(game, u, ['WS', 'BS', 'S', 'T', 'I', 'A', 'Ld', 'M'], -1, 1))
      e.revert = () => e.reverts.forEach(f => f())
      say(game, 'bad', `${e.spell} deepens: ${u.name} loses 1 from every characteristic.`)
    }
    if (e.what === 'maws') for (const o of onTable(game).filter(o => o.side !== u.side && u.engagedWith?.[o.id])) spellHits(game, o, sumD6(game, 3), 3, 0, { label: `${e.spell}: ` })
    if (e.what === 'frenzy') { const n = d3(game.rng); say(game, 'bad', `${e.spell}: ${u.name} suffers D3 = ${n} Wounds.`); applyWounds(game, u, n, `${e.spell}, no armour save`) }
  }
}

// ---- when a unit has moved (movement.js makeMove) ----
export function spellMoved (game, u) {
  if (u.status.thorned) { const n = d6(game.rng); say(game, 'bad', `The Cage of Thorns tears at ${u.name}: D6 = ${n} Strength 3 hits.`); spellHits(game, u, n, 3, 0, { label: 'Cage of Thorns: ' }) }
  if (u.status.pelted && Math.hypot(u.pos.x - u.status.pelted.x, u.pos.y - u.status.pelted.y) > 0.1) endOn(game, u, /pelt of the assassin/i)
  const e = u.status.endsOnMove
  if (e && Math.hypot(u.pos.x - e.at.x, u.pos.y - e.at.y) > 0.1) endOn(game, u, new RegExp(e.name, 'i'))
}
// ---- when a charge goes home (charge.js) ----
export function spellCharged (game, charger, target) {
  for (const u of [charger, target]) {
    if (u.status.hiddenPath) endOn(game, u, /hidden path/i)
    if (u.status.seducedBy != null) endOn(game, u, /seduction/i)
  }
  if (target.status.shrouded) {
    const n = alive(charger).length
    const w = rollDice(game.rng, n).filter(d => d === 1).length
    say(game, 'roll', `Night Shroud: ${charger.name} takes ${n} Dangerous Terrain test${s2(n)} — ${w} failed.`)
    if (w) applyWounds(game, charger, w, 'Night Shroud')
  }
}
// ---- a failed Leadership test under the Shroud of Despair ----
export function despairFailed (game, u) {
  if (!u.status.despair) return
  for (const e of (game.effects || []).filter(e => /shroud of despair/i.test(e.spell || '') && e.unitId != null)) {
    const o = unitById(game, e.unitId)
    if (!o || !live(o)) continue
    const f = statModFor(game, o, ['Ld'], -1, 1)
    const was = e.revert
    e.revert = () => { f(); was?.() }
  }
  say(game, 'bad', 'The Shroud of Despair deepens: -1 Leadership.')
}
