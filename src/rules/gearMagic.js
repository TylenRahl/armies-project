import { spellsMagicEnd } from './armySpells.js'
import { castBound, spellTargets } from './magic.js'
import { runMoreUse, useOneReroll } from './gearMore.js'
// SPECIAL CHARACTERS' OWN ARCANE ITEMS AND SPELLS (their army books; each entry in the data cites its page). magic.js,
// commandItems.js, game.js and actions.js call these; every roll goes to the log.
import { say, onTable } from './game.js'
import { d3, d6, rollDice } from './dice.js'
import { alive, isDead, distanceBetween, centre, hasRule } from './units.js'
import { hostOf, joinedOf } from './joining.js'
import { itemFlag, itemName, itemWith, spendItem, itemLeft } from './items.js'
import { applyWounds } from './damage.js'
import { spellHits, addEffect, statModFor, flagFor } from './spells.js'
import { LORES, spellById } from '../data/wap/lores.js'

const flagOf = (u, f) => itemFlag(u, f, { personal: true })
const nameOf = (u, f) => itemName(itemWith(u, f))
const s2 = n => (n === 1 ? '' : 's')
const phase = game => `${game.round}:${game.active}`
const WINDS = ['fire', 'beasts', 'metal', 'light', 'life', 'heavens', 'shadow', 'death']
const ldOf = u => Math.max(0, ...alive(u).map(m => m.profile?.Ld ?? 0))
function ldTest (game, u, why) {
  const d = rollDice(game.rng, 2)
  const ok = d[0] + d[1] <= ldOf(u)
  say(game, 'roll', `${why}: ${u.name} takes a Leadership test: ${d.join('+')} = ${d[0] + d[1]} against ${ldOf(u)} — ${ok ? 'passed' : 'failed'}.`)
  return { ok, total: d[0] + d[1] }
}
const loreSpellList = lore => LORES[lore]?.spells || []

// ---- before the spells are generated: items that make their bearer a Wizard ----
// (flag makesWizard { level, lore }: the Talisman of Wisdom, WAP High Elves, one of the eight Winds; the Crown of Sorcery,
// WAP O&G p.67, the Lore of Death)
export function setupGearWizard (game, u) {
  const f = flagOf(u, 'makesWizard') || u.upgradeFlags?.makesWizard
  if (!f) return
  u.special.add(`Level ${f.level} Wizard`)
  if (Array.isArray(f.lore)) { if (!f.lore.includes(u.lore)) u.lore = f.lore[Math.floor(game.rng() * f.lore.length)] } else if (f.lore === 'wind') {
    if (!WINDS.includes(u.lore)) { u.lore = WINDS[Math.floor(game.rng() * WINDS.length)] }
  } else u.lore = f.lore
  say(game, '', `${u.name} is a Level ${f.level} Wizard (${LORES[u.lore]?.name || u.lore}).`)
}
// ---- after: items that give more spells ----
// (flag knowsSpells [ids]: the Stellar Staff's Comet of Casandora, WAP Lizardmen; flag knowsLore: every spell of the lore,
// the Necronomicon and the Black Book's Loremaster, WAP Araby)
export function gearSpells (game, u) {
  if (!u.wizard) return
  const add = [...(flagOf(u, 'knowsSpells') || []), ...(flagOf(u, 'knowsLore') ? loreSpellList(u.wizard.lore).map(s => s.id) : [])].filter(id => !u.wizard.spells.includes(id) && spellById(id))
  if (!add.length) return
  u.wizard.spells.push(...add)
  say(game, '', `${u.name}'s items: also knows ${add.map(id => spellById(id).name).join(', ')}.`)
}

// ---- the choices made at the start of the battle (actions.js beginBattle) ----
export async function gearPreBattle (game, io) {
  for (const u of game.units.filter(x => !x.status.removed && !x.status.gearChosen)) {
    u.status.gearChosen = true
    // WAP Knightland (the Staff of the Elements): the Signature Spell of the Lore of Life or of Heavens as well
    if (flagOf(u, 'signatureChoice') && u.wizard) {
      const picks = flagOf(u, 'signatureChoice').map(l => loreSpellList(l).find(s => s.signature)).filter(s => s && !u.wizard.spells.includes(s.id))
      const id = picks.length > 1 ? await io.ask(`${u.name}'s ${nameOf(u, 'signatureChoice')}: which signature spell?`, picks.map(s => [`${s.name} (${s.loreName || s.lore})`, s.id]), { side: u.side }) : picks[0]?.id
      if (id) { u.wizard.spells.push(id); say(game, '', `${u.name} also knows ${spellById(id).name}.`) }
    }
    // WAP High Elves (the Book of the Phoenix): one verse is read for the whole battle
    if (flagOf(u, 'phoenixBook')) {
      const verse = await io.ask(`${u.name}: which verse of the Book of the Phoenix?`, [['Destruction: double Strength', 'destruction'], ['Flame Eternal: one spell a Magic phase without Power dice', 'flame'], ['Rebirth: the first death burns those touching him and he lives', 'rebirth']], { side: u.side })
      u.status.verse = verse || 'destruction'
      if (u.status.verse === 'destruction') for (const m of u.models) m.profile = { ...m.profile, S: Math.min(10, m.profile.S * 2) }
      say(game, '', `${u.name} reads the Verse of ${{ destruction: 'Destruction: his Strength is doubled', flame: 'Flame Eternal', rebirth: 'Rebirth' }[u.status.verse]}.`)
    }
  }
}

// The Verse of Rebirth (damage.js, when its reader would fall): a Flaming Strength 6 hit on everyone touching him, and he
// stands again with D3 Wounds.
export function rebirth (game, u) {
  if (u.status?.verse !== 'rebirth' || u.status.reborn || !isDead(u)) return false
  u.status.reborn = true
  const at = hostOf(game, u) || u
  say(game, 'good', `${u.name}: the Verse of Rebirth.`)
  for (const o of onTable(game)) if (o !== at && o !== u && distanceBetween(at, o) <= 0.1) spellHits(game, o, 1, 6, 0, { flaming: true, label: 'Verse of Rebirth: ' })
  const m = u.models[0]
  m.wounds = Math.min(m.startW || m.profile.W, d3(game.rng))
  say(game, 'good', `${u.name} rises with ${m.wounds} Wound${s2(m.wounds)}.`)
  return true
}

// ---- casting ----
// Extra dice for a casting attempt. { dice, tchar, spell fails outright }
export function castExtra (game, u, s) {
  const out = { dice: 0, tchar: false, fail: false }
  // WAP Northland (the Gift of Tchar, flag giftDie): one more free power dice every cast
  if (flagOf(u, 'giftDie')) { out.dice += 1; out.tchar = true }
  // WAP High Elves (the Moon Staff's full power used this phase)
  if (u.status.moonFull === phase(game)) out.dice += 1
  // WAP Araby (the Black Book, flag bloodPrice): D3 models of his unit die and add that many dice; too few and all die
  if (flagOf(u, 'bloodPrice')) {
    const n = d3(game.rng)
    const host = hostOf(game, u)
    const have = host ? alive(host).length : 0
    say(game, 'roll', `${nameOf(u, 'bloodPrice')}: D3 = ${n} model${s2(n)} of his unit pay for the casting.`)
    if (have < n) {
      if (host) applyWounds(game, host, alive(host).reduce((a, m) => a + m.wounds, 0), 'the Black Book, no saves')
      applyWounds(game, u, alive(u).reduce((a, m) => a + m.wounds, 0), 'the Black Book, no saves')
      out.fail = true
    } else { applyWounds(game, host, alive(host).slice(-n).reduce((a, m) => a + m.wounds, 0), 'the Black Book, no saves'); out.dice += n }
  }
  return out
}
// After the casting dice are rolled; may change them. Returns the roll.
export function castAdjust (game, u, r, extra, need) {
  // (one dice of the bearer's re-rolled, on a failed cast: its lowest)
  if (!r.success && !r.notEnough && r.dice.length) {
    const lo = Math.min(...r.dice)
    const one = lo <= 2 ? useOneReroll(game, u, r.dice, d => d !== lo) : null
    if (one) { r.total = r.dice.reduce((a, b) => a + b, 0) + (r.free || []).reduce((a, b) => a + b, 0) + (r.bonus || 0); r.success = r.total >= need; r.miscast = [...r.dice, ...(r.free || [])].filter(d => d === 1).length >= 2; say(game, 'roll', `${one}; total ${r.total}.`) }
  }
  // the Gift of Tchar's dice (the last rolled): a 1, a Leadership test or a miscast
  if (extra.tchar && r.dice.length && r.dice[r.dice.length - 1] === 1 && !r.miscast) {
    if (!ldTest(game, u, `${nameOf(u, 'giftDie')} rolled a 1`).ok) r.miscast = true
  }
  // the Necronomicon (flag rerollCast1s): 1s on the casting dice re-rolled
  if (flagOf(u, 'rerollCast1s') && r.dice.includes(1)) {
    const was = r.dice.join('+')
    r.dice = r.dice.map(d => { if (d !== 1) return d; const nd = d6(game.rng); r.total += nd - 1; return nd })
    r.miscast = [...r.dice, ...(r.free || [])].filter(d => d === 1).length >= 2
    r.success = !r.notEnough && r.total >= need
    say(game, 'roll', `${nameOf(u, 'rerollCast1s')}: 1s re-rolled (${was} becomes ${r.dice.join('+')}), total ${r.total}.`)
  }
  return r
}
// After a successful cast. WAP Araby (the Necronomicon, flag castingToll): a Leadership test; failed on an even total he
// turns Stupid, on an odd one he loses a Wound.
export function afterCast (game, u) {
  const m = game.magic
  if (m) (m.castOk = m.castOk || []).push(u.id)
  if (!flagOf(u, 'castingToll')) return
  const t = ldTest(game, u, nameOf(u, 'castingToll'))
  if (t.ok) return
  if (t.total % 2 === 0) { u.status.stupid = true; say(game, 'bad', `${u.name} turns Stupid.`) } else applyWounds(game, u, 1, `${nameOf(u, 'castingToll')}, no saves`)
}
// The end of a Magic phase: the Black Book takes a Wound from a bearer who cast nothing.
export function endOfMagicGear (game) {
  spellsMagicEnd(game)
  for (const u of game.units.filter(x => x.side === game.active && x.placed && !x.status.removed && !isDead(x) && flagOf(x, 'bloodPrice'))) {
    if (!(game.magic?.castOk || []).includes(u.id)) applyWounds(game, u, 1, `${nameOf(u, 'bloodPrice')}: no spell cast this phase, no saves`)
  }
}

// Re-rolling the number of hits a spell causes (flag rerollSpellHits { match } or { missiles }: the War Crown of Magehold,
// the Staff of Overwhelming Thunder, the Staff of Storms). The caster's player says whether.
export async function rerollSpellCount (game, caster, spell, r, roll) {
  const f = flagOf(caster, 'rerollSpellHits')
  if (!f || !r.dice?.length) return r
  if (f.match && !new RegExp(f.match, 'i').test(spell.name)) return r
  if (f.missiles && !/missile/i.test(`${spell.spellType} ${spell.category}`)) return r
  const again = game.spellAsk ? await game.spellAsk(`${caster.name}: ${spell.name} rolled ${r.text} = ${r.total}. Re-roll with ${nameOf(caster, 'rerollSpellHits')}?`, [['Keep', false], ['Re-roll', true]], { side: caster.side }) : false
  if (!again) return r
  const n = roll()
  say(game, 'roll', `${nameOf(caster, 'rerollSpellHits')}: re-rolled, ${n.text} = ${n.total}.`)
  return n
}

// ---- dispelling ----
// Scrolls offered instead of dispel dice. Returns null (none used), or whether the spell is dispelled.
export async function scrollDispel (game, caster, s, result, ask, side, dispelRoll) {
  if (!ask) return null
  const holders = game.units.filter(w => w.side === side && w.placed && !w.status.removed && !isDead(w) && (flagOf(w, 'scrollDice') || flagOf(w, 'cursingScroll')))
  if (!holders.length) return null
  const label = w => itemName(itemWith(w, 'scrollDice') || itemWith(w, 'cursingScroll'))
  const pick = await ask(`${game.sides[side].name}: use a scroll against ${s.name} (casting result ${result})?`, [['No scroll', null], ...holders.map(w => [`${w.name}: ${label(w)}`, w])], { side })
  if (!pick) return null
  // WAP High Elves (the Scroll of Wisdom): 6 free dice; then both roll a D6, and if Loremage Prince wins the caster forgets the spell
  if (flagOf(pick, 'scrollDice')) {
    const id = itemWith(pick, 'scrollDice'); const n = flagOf(pick, 'scrollDice')
    spendItem(pick, id)
    const r = dispelRoll(game.rng, { n, bonus: 0, need: result })
    say(game, 'roll', `${pick.name} reads the ${itemName(id)}: ${r.dice.join('+')} = ${r.total}, needs ${result} — ${r.success ? 'DISPELLED' : 'not dispelled'}.`)
    const a = d6(game.rng); const b = d6(game.rng)
    say(game, 'roll', `${itemName(id)}: ${pick.name} ${a}, ${caster.name} ${b}${a > b ? ` — ${caster.name} forgets ${s.name}` : ''}.`)
    if (a > b && caster.wizard) caster.wizard.spells = caster.wizard.spells.filter(x => x !== s.id && x !== s.slug)
    return r.success
  }
  // WAP Desert Dead (the Scroll of the Cursing Word): a Dispel Scroll; then the caster tests Toughness
  const id = itemWith(pick, 'cursingScroll')
  spendItem(pick, id)
  say(game, 'good', `${pick.name} reads the ${itemName(id)}: ${s.name} is DISPELLED.`)
  const T = alive(caster)[0]?.profile?.T ?? 3
  const d = d6(game.rng)
  const failed = d !== 1 && (d === 6 || d > T)
  say(game, 'roll', `${itemName(id)}: ${caster.name} tests Toughness ${T}: ${d} — ${failed ? 'failed, it casts no more spells this turn' : 'passed'}.`)
  if (failed && caster.wizard) caster.wizard.noMoreThisTurn = true
  if (failed && d === 6) applyWounds(game, caster, d3(game.rng), `${itemName(id)}, no saves`)
  return true
}
// A spell its bearer has just dispelled. Returns { castBack: bearer } when the Eight Span Mirror throws it back.
export async function onGearDispel (game, caster, s, dispeller, guards, ask) {
  if (!dispeller || !guards.includes(dispeller)) return {}
  // WAP Wood Elves (the Heartstone of Elder Forest): a spell at Forest Enchantress that she dispels: the caster tests Leadership or loses a
  // Wizard level and that spell
  if (flagOf(dispeller, 'heartstone') && caster.wizard && !ldTest(game, caster, nameOf(dispeller, 'heartstone')).ok) {
    caster.wizard.level = Math.max(0, caster.wizard.level - 1)
    caster.wizard.spells = caster.wizard.spells.filter(x => x !== s.id && x !== s.slug)
    say(game, 'bad', `${caster.name} loses a Wizard level and forgets ${s.name}.`)
  }
  // WAP Nippon (the Eight Span Mirror): she may throw the spell back as a Bound spell at its own casting value
  if (flagOf(dispeller, 'spellMirror') && ask && await ask(`${dispeller.name}: cast ${s.name} back at ${caster.name} with ${nameOf(dispeller, 'spellMirror')}?`, [['Cast it back', true], ['No', false]], { side: dispeller.side })) return { castBack: dispeller }
  return {}
}
// WAP High Elves (the Moon Staff of Moonmaiden): its full power may instead undo a miscast, before the roll on the table.
export async function ignoreMiscast (game, u, ask) {
  const id = flagOf(u, 'moonStaff') && itemWith(u, 'moonStaff')
  if (!id || !ask || !await ask(`${u.name}: use the full power of ${itemName(id)} to ignore the miscast? It gives no more dice afterwards.`, [['Ignore the miscast', true], ['No', false]], { side: u.side })) return false
  spendItem(u, id)
  say(game, 'good', `${u.name} ignores the miscast (${itemName(id)}).`)
  return true
}

// ---- "Use ..." buttons with their own effect (data use({ do }), commandItems.js useActivated) ----
export function runGearUse (game, u, id, what) {
  const label = itemName(id)
  runMoreUse(game, u, id, what)
  if (what === 'moonStaff') { u.status.moonFull = phase(game); say(game, 'good', `${u.name} unleashes ${label}: +1 power dice to each of his casting attempts this phase.`) }
  // WAP High Elves (the Stave of Evergrove): a spell already attempted this phase may be attempted again
  if (what === 'recast') {
    const w = u.wizard
    const last = w?.castThisTurn?.pop()
    if (w) { w.attempts = Math.max(0, w.attempts - 1); w.noMoreThisTurn = false }
    say(game, 'good', last ? `${u.name} uses ${label}: ${spellById(last)?.name || last} may be cast again.` : `${u.name} uses ${label}, with no spell yet to repeat.`)
  }
  // WAP Cathay (the Celestial Robe): the next spell is cast with no dice, at its lowest level
  if (what === 'autoCast') { u.status.autoCast = phase(game); say(game, 'good', `${u.name} spends ${label}: his next spell is cast automatically, with no Power dice.`) }
  // WAP Hobgoblins p.30 (the Staff of Wind Daemons): every enemy unit within 12" suffers D6 Strength 4 hits
  if (what === 'windDaemons') {
    const at = hostOf(game, u) || u
    for (const o of onTable(game).filter(o => o.side !== u.side && distanceBetween(at, o) <= 12)) { const n = d6(game.rng); say(game, 'roll', `${label}: ${o.name} suffers D6 = ${n} Strength 4 hits.`); spellHits(game, o, n, 4, 0, { label: `${label}: ` }) }
  }
  // WAP Desert Dead p.37 (the Sacred Crook of Shapesh): the stored Wounds as Strength 4 hits, within 24"
  if (what === 'crook') {
    const n = u.status.storedWounds || 0
    const at = hostOf(game, u) || u
    const foes = onTable(game).filter(o => o.side !== u.side && distanceBetween(at, o) <= 24).sort((a, b) => distanceBetween(at, a) - distanceBetween(at, b))
    if (n && foes.length) { say(game, 'roll', `${label} is unleashed: ${n} Strength 4 hits on ${foes[0].name}.`); u.status.storedWounds = 0; spellHits(game, foes[0], n, 4, 0, { label: `${label}: ` }) }
  }
}

// ---- the spells only these items cast (data/wap/itemSpells.js, effect { kind: 'gear', gear }) ----
export async function runGearSpell (game, caster, target, gear, spell) {
  const at = hostOf(game, caster) || caster
  const near = (r, enemy) => onTable(game).filter(o => (enemy ? o.side !== caster.side : o.side === caster.side) && distanceBetween(at, o) <= r)
  const ask = game.spellAsk
  // WAP Dogs of War (the Ring of Luccina): every fleeing friend within 12" rallies
  if (gear === 'rally') {
    for (const o of near(12, false).filter(o => o.status.fleeing)) { o.status.fleeing = false; say(game, 'good', `${o.name} rallies.`) }
  }
  // WAP Daemons (the Gnarlrod of Plague): D6 enemy units within 24" of the caster's choosing, D6 Strength 3 hits each, no armour
  if (gear === 'gnarlrod') {
    let foes = near(24, true)
    const k = d6(game.rng)
    say(game, 'roll', `${spell.name}: D6 = ${k} enemy unit${s2(k)} affected.`)
    for (let i = 0; i < k && foes.length; i++) {
      const pick = foes.length > 1 && ask ? await ask(`${spell.name}: unit ${i + 1} of ${k}?`, foes.map(o => [o.name, o]), { side: caster.side }) : foes[0]
      const o = pick || foes[0]
      foes = foes.filter(x => x !== o)
      const n = d6(game.rng)
      spellHits(game, o, n, 3, 0, { noArmour: true, label: `${spell.name} on ${o.name}: ` })
    }
  }
  // WAP O&G p.71 (Great Shaman's Revenge): each enemy Wizard within 12", a D6; on a 6 it is gone. Wizzbang stores a dice for each.
  if (gear === 'great-shaman') {
    const wizards = game.units.filter(o => o.side !== caster.side && !o.status.removed && !isDead(o) && o.wizard && distanceBetween(at, hostOf(game, o) || o) <= 12)
    if (!wizards.length) say(game, '', `${spell.name}: no enemy Wizard within 12".`)
    for (const o of wizards) {
      const d = d6(game.rng)
      say(game, 'roll', `${spell.name} on ${o.name}: ${d}${d === 6 ? ' — turned into a Squiggly Beast and removed' : ' — shaken off'}.`)
      if (d !== 6) continue
      applyWounds(game, o, alive(o).reduce((a, m) => a + m.wounds, 0), `${spell.name}, no saves`)
      caster.status.storedDice = (caster.status.storedDice || 0) + 1
    }
  }
  // a move through the air as if in the Remaining Moves: the Kage Mask (WAP Nippon, himself, 10") and the Gyroscope of Eternal
  // Radiance (WAP Amazons, a unit within 12", 10")
  if (gear === 'fly') {
    const t = target || at
    t.status.moved = false
    const revert = flagFor(t, 'fly', 10)
    addEffect(game, { kind: 'ench', category: 'Enchantment', spell: spell.name, side: caster.side, casterId: caster.id, unitId: t.id, until: 'endOfTurn', revert })
    say(game, 'good', `${spell.name}: ${t.name} may now fly up to 10".`)
  }
  // WAP Araby (the Well of Endless Dunes). Sandstorm: until the caster's next Magic phase, every unit within 12" cannot shoot
  // or fly, and enemies there cannot march
  if (gear === 'sandstorm') {
    for (const o of onTable(game).filter(o => distanceBetween(at, o) <= 12)) {
      const reverts = [flagFor(o, 'noShoot'), flagFor(o, 'noFly'), flagFor(o, 'sandHidden'), ...(o.side !== caster.side ? [flagFor(o, 'noMarchSpell')] : [])]
      addEffect(game, { kind: 'hex', category: 'Hex', spell: spell.name, side: caster.side, casterId: caster.id, unitId: o.id, until: 'nextStartOfTurn', revert: () => reverts.forEach(f => f()) })
      say(game, 'bad', `${o.name} is lost in the sandstorm: no shooting, no flying${o.side !== caster.side ? ', no marching' : ''}.`)
    }
  }
  // Shifting Sands: the target's movement halved, and a Dangerous Terrain test whenever it moves
  if (gear === 'shiftingSands' && target) {
    const M = alive(target)[0]?.profile?.M ?? 4
    const reverts = [statModFor(game, target, ['M'], -Math.floor(M / 2), 1), flagFor(target, 'sandsDanger')]
    addEffect(game, { kind: 'hex', category: 'Hex', spell: spell.name, side: caster.side, casterId: caster.id, unitId: target.id, until: 'nextStartOfTurn', revert: () => reverts.forEach(f => f()) })
    say(game, 'bad', `${spell.name}: ${target.name} moves half as far and takes a Dangerous Terrain test when it moves.`)
  }
  // Mirage: the target walks 2D6" towards a marker the caster places; it ends on reaching it or on joining a combat
  if (gear === 'mirage' && target) {
    const c = centre(target); const me = centre(at)
    const away = Math.atan2(c.y - me.y, c.x - me.x)
    const spots = [['Away from me', away], ['Towards me', away + Math.PI], ['To its left', away - Math.PI / 2], ['To its right', away + Math.PI / 2]]
    const a = ask ? await ask(`${spell.name}: where does the mirage appear, from ${target.name}?`, spots, { side: caster.side }) : away
    target.status.mirage = { x: c.x + Math.cos(a ?? away) * 18, y: c.y + Math.sin(a ?? away) * 18, side: caster.side }
    say(game, 'bad', `${spell.name}: ${target.name} sees a mirage and will march towards it.`)
  }
  // WAP Daemons (the Scrolls of Sorcery): one of the eight Winds, the spell by a D6 (never its signature)
  if (gear === 'scrolls') {
    const lore = ask ? await ask(`${caster.name}'s Scrolls of Sorcery: which lore?`, WINDS.map(l => [LORES[l]?.name || l, l]), { side: caster.side }) : WINDS[0]
    const list = loreSpellList(lore || WINDS[0]).filter(x => !x.signature)
    const d = d6(game.rng)
    const picked = list[(d - 1) % list.length]
    say(game, 'good', `Scrolls of Sorcery: D6 = ${d} — ${picked.name}.`)
    // (cast at once, as the Bound spell it is, at its casting value: the Scribes are not Wizards)
    const targets = spellTargets(game, caster, picked)
    const t = ask && targets.length ? await ask(`${caster.name}: cast ${picked.name} at whom?`, [...targets.map(o => [o.name, o]), ['Do not cast it', null]], { side: caster.side }) : null
    if (!t) { say(game, '', `${caster.name} casts no spell from the scrolls.`); return }
    await castBound(game, caster, { item: null, slug: picked.id, power: picked.castingValue }, t, ask, {})
  }
}

// The Movement phase of a unit under a mirage (turn.js, as its turn starts).
export function mirageWalk (game, u) {
  const m = u.status.mirage
  if (!m || u.status.removed || isDead(u)) return
  if (u.status.engaged || u.status.fleeing) { delete u.status.mirage; say(game, '', `${u.name} is no longer led by the mirage.`); return }
  // (Titillating Delusions: a Leadership test passed, it is not drawn this turn)
  if (m.test && ldTest(game, u, 'Titillating Delusions').ok) return
  const c = centre(u); const d = Math.hypot(m.x - c.x, m.y - c.y)
  const roll = d6(game.rng) + d6(game.rng)
  const go = Math.min(roll, d)
  u.facing = Math.atan2(m.y - c.y, m.x - c.x)
  const next = { x: u.pos.x + Math.cos(u.facing) * go, y: u.pos.y + Math.sin(u.facing) * go }
  // (it stops short of any enemy)
  const clear = onTable(game).every(o => o === u || o.side === u.side || distanceBetween({ ...u, pos: next }, o) > 1)
  if (clear) u.pos = next
  u.status.moved = true
  say(game, 'roll', `${u.name} walks towards the mirage: 2D6 = ${roll}"${clear ? '' : ', stopped by an enemy'}.`)
  if (d <= roll) { delete u.status.mirage; say(game, '', `${u.name} reaches the mirage; the spell ends.`) }
}
