// The rules against the saved pages: the charts are read OUT OF earlier-edition/rules-text/*.md and
// compared cell by cell, so a mistyped number in the engine fails here. Then whole battles are
// played by a simple automatic player on many seeds, to shake out crashes and stuck states.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, dirname } from 'node:path'
import { combatToHit } from './combat.js'
import { toWoundNeed } from './damage.js'
import { TROOP_TYPES } from './troops.js'
import { createRng, testLeadership } from './dice.js'
import { WEAPONS } from '../data/weapons.js'
import { DEFAULT_LISTS, MORE_LISTS } from './testLists.js'
import { pray } from './knightland.js'
import { createGame, deployUnit, startBattle, onTable, unitsOf, whoDeploys, deployable } from './game.js'
import { beginTurn, nextStep } from './turn.js'
import { declareCharge, resolveCharge, canDeclareCharge, reactionsFor, fleeFrom, fleeMove, counterCharge } from './charge.js'
import { shoot, canShoot, shootingTargets, standAndShoot } from './shooting.js'
import { combatsToFight, fightCombat } from './combat.js'
import { makeMove } from './movement.js'
import { rallyPhase, startOfTurn, commandPhase } from './strategy.js'
import { checkVictory } from './victory.js'
import { isDead, distanceBetween, centre } from './units.js'
import { returnFromPursuit } from './movement.js'
import { formationsOf, width, depth } from './units.js'
import { unitByNames } from './roster.js'
import { canReserve, ambushRolls, decideArrival, arrivals, placeReinforcement } from './ambush.js'
import { holdInReserve } from './game.js'
import { onImpassable } from './terrain.js'
import { leadershipFor } from './leadership.js'
import { castable, castSpell, spellTargets, generateSpells } from './magic.js'
import { effects as spellEffects, moveVortices, IMPLEMENTED_LORES } from './spells.js'
import { setSub } from './turn.js'
import { centre as unitCentre } from './units.js'
import { unitStrength } from './troops.js'
import { supporters, supportOptions, supportingAction, supportChargeTargets, supportingCharge } from './regiments.js'
import { randomMovers, rollRandomMove, randomContactTargets, randomMoveIntoContact, randomMoveStay } from './randomMovement.js'
import { canRelease, releaseFanatic, fanaticsToMove, choosesDirection, moveFanatic, randomAngle } from './fanatics.js'

const TEXT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'rules-text')
const page = f => readFileSync(join(TEXT, f), 'utf8')
function table (md, after) {
  const lines = md.slice(md.indexOf(after)).split('\n').filter(l => l.startsWith('|'))
  return lines.filter(l => !/^\|-/.test(l)).map(l => l.split('|').slice(1, -1).map(c => c.replace(/\*/g, '').trim()))
}

test('combat To Hit chart = the page, every cell', () => {
  const rows = table(page('the-combat-phase__roll-to-hit-combat.md'), 'To Hit Chart')
  for (const r of rows.slice(1, 11)) {
    const ws = Number(r[0])
    for (let t = 1; t <= 10; t++) assert.equal(combatToHit(ws, t), Number(r[t].replace('+', '')), `WS${ws} vs WS${t}`)
  }
})

test('To Wound chart = the page, every cell', () => {
  const rows = table(page('the-shooting-phase__roll-to-wound-shooting.md'), 'To Wound Chart')
  for (const r of rows.slice(1, 11)) {
    const s = Number(r[0])
    for (let t = 1; t <= 10; t++) {
      const want = r[t] === '-' ? null : Number(r[t].replace('+', ''))
      assert.equal(toWoundNeed(s, t), want, `S${s} vs T${t}`)
    }
  }
})

test('Troop Type Table = the page', () => {
  const rows = table(page('troop-types-at-a-glance__troop-type-table.md'), 'Troop Type Table')
  const alias = { 'Light Chariots': 'Light Chariot', 'Heavy Chariots': 'Heavy Chariot', 'Monstrous Creatures': 'Monstrous Creature', Behemoths: 'Behemoth', 'War Machines': 'War Machine' }
  let checked = 0
  for (const [name, width, max, us] of rows) {
    const k = alias[name] || name
    const tt = TROOP_TYPES[k]
    if (!tt || /———/.test(width)) continue // a category heading row
    checked++
    assert.equal(tt.rankWidth, width === '-' ? null : Number(width), name + ' models per rank')
    assert.equal(tt.maxRanks, max === '-' ? 0 : Number(max.replace('+', '')), name + ' max rank bonus')
    if (/Starting Wounds/.test(us)) assert.equal(tt.us, 'wounds', name)
    else assert.equal(tt.us, Number(us), name + ' unit strength')
  }
  assert.ok(checked >= 13)
})

test('weapon profiles as read from the pages', () => {
  assert.deepEqual([WEAPONS.handgun.range, WEAPONS.handgun.S, WEAPONS.handgun.AP], ['24"', '4', '-1'])
  assert.deepEqual([WEAPONS.crossbow.range, WEAPONS.crossbow.S], ['30"', '4'])
  assert.deepEqual([WEAPONS['great weapon'].S, WEAPONS['great weapon'].AP], ['S+2', '-2'])
  assert.equal(WEAPONS['great cannon'].range, '60"')
  assert.equal(WEAPONS.mortar.range, '12-48"')
  assert.equal(WEAPONS['stone thrower'].range, '12-60"')
})

// WAP Rulebook p.3: 2D6 at or under Leadership passes; there is no automatic pass on a 2 or fail on a 12.
test('a Leadership test: no automatic pass on 2 or fail on 12 (WAP p.3)', () => {
  const r = createRng(1)
  for (let i = 0; i < 2000; i++) {
    const t = testLeadership(r, 12)
    if (t.total === 12) assert.equal(t.passed, true)
    const u = testLeadership(r, 1)
    if (u.total === 2) assert.equal(u.passed, false)
  }
})

// ---- whole battles by an automatic player ----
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
    // a detachment goes beside its regiment, within 3" (armies__regimental-deployment.md)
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

// every Wizard of the active side casts what it can now, at a random target; the other side
// dispels at random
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
  // Ambushers in reserve roll to arrive, and come on at the far end of the long edge behind the enemy
  for (const r of ambushRolls(g, g.active)) decideArrival(g, r)
  moveVortices(g)
  startOfTurn(g)
  // Fanatics: release one in front of each mob that can (rules/fanatics.js)
  for (const m of unitsOf(g, g.active).filter(m => canRelease(g, m).ok)) releaseFanatic(g, m, { x: m.pos.x + Math.cos(m.facing) * 1.5, y: m.pos.y + Math.sin(m.facing) * 1.5 })
  commandPhase(g)
  nextStep(g); nextStep(g) // conjuration
  await castAll(g)
  rallyPhase(g)
  nextStep(g) // to movement / charges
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
  nextStep(g) // charge moves -> compulsory
  nextStep(g) // -> compulsory
  for (const u of g.units.filter(u => u.side === g.active && u.status.offTable && !u.status.removed)) returnFromPursuit(g, u)
  for (const u of arrivals(g, g.active)) for (const p of [{ x: 0.5, y: 24 }, { x: 71.5, y: 24 }, { x: 10, y: 0.5 }, { x: 60, y: 47.5 }, { x: 36, y: 0.5 }, { x: 36, y: 47.5 }]) if (placeReinforcement(g, u, p).ok) break
  for (const u of unitsOf(g, g.active).filter(u => u.placed && u.status.fleeing && !u.status.fledThisPhase)) fleeMove(g, u)
  for (const f of fanaticsToMove(g)) if (!f.status.removed) moveFanatic(g, f, choosesDirection(g, f) ? f.facing : randomAngle(g))
  // Random Movement: roll, then bound into the first enemy in reach, or forward up to 4"
  for (const u of randomMovers(g)) {
    const r = rollRandomMove(g, u)
    const t = randomContactTargets(g, u)[0]
    if (!(t && randomMoveIntoContact(g, u, t.t).ok)) { const m = makeMove(g, u, [{ type: 'forward', d: Math.min(4, r) }], { random: true }); if (!m.ok) randomMoveStay(g, u) }
  }
  nextStep(g) // -> remaining
  for (const u of unitsOf(g, g.active).filter(u => u.placed && !u.status.moved && !u.status.engaged)) makeMove(g, u, [{ type: 'forward', d: 2 }])
  await castAll(g)
  nextStep(g) // -> shooting
  await castAll(g)
  for (const u of unitsOf(g, g.active).filter(u => u.placed)) {
    if (!canShoot(g, u).ok) continue
    const t = shootingTargets(g, u)[0]
    if (t) await shoot(g, u, t.unit, ask)
  }
  nextStep(g) // -> combat
  await castAll(g)
  for (let i = 0; i < 20; i++) {
    const c = combatsToFight(g)[0]
    if (!c) break
    // random answers to every combat question: challenges, pursuit, restraint, overrun
    await fightCombat(g, c, async (q, a) => a[Math.floor(g.rng() * a.length)][1])
  }
  if (checkVictory(g)) return
  nextStep(g) // next turn
}

test('thirty automatic battles end without errors or stuck units', async () => {
  let challenges = 0
  let fanaticBattles = 0
  let bounded = 0
  // the engines' battles: what happened in them (printed, so a rule that never fires is seen)
  const SEEN = { arrives: /ARRIVES as reinforcements/, steamCannon: /Steam Cannon/, storm: /Storm: D3/, breath: /Breath Weapon/, vomit: /Troll Vomit —/, motherly: /Motherly Love: D6/, doomDiver: /Doom Diver: D3/, hunger: /INDISCRIMINATE HUNGER/, witchBane: /Witch Bane/, assorted: /with the (ball & chain|hooked halberd|man-catcher)/, steamPower: /Steam Power roll/, mercs: /Mercenaries\): D6/, reaving: /Sword of Reaving/, wollopa: /Wollopa/, baduumm: /Staff of Baduumm/, laurels: /Laurels of Victory/, spite: /Spiteful Shield/, nomadz: /Nomadz/ }
  const seen = {}
  for (let seed = 1; seed <= 30; seed++) {
    // every third battle the Orcs bring two Goblin Wolf Chariots, an Orc Boar Chariot, a Giant,
    // Cave Beast Hoppers, a Mangler Cave Beast, a Warboss on a Wyvern and a Night Goblin Warboss on a Giant
    // Cave Cave Beast; the Empire a General on an Imperial Griffon
    // and every third battle after those (seed % 3 === 1, from 4) the engines and the Arcane Journal units:
    // a Steam Tank, a War Wagon, a Storm Rocket Battery, a Lector on the War Altar, a Witch Hunter, Harald
    // with Knights Panther, Imperial Ogres; a Troll Hag with Stone Trolls, Swamp Shaman, an Titan with its
    // lobber, Tooth Thief with Wolf Riders in reserve, a Doom Diver, Badlands Ogre Bulls
    const E = 'empire-of-man'; const O = 'orc-and-goblin-tribes'
    const engines = [{ ...DEFAULT_LISTS[0], points: 3500, units: [...DEFAULT_LISTS[0].units, unitByNames(E, 'steam-tank', 1), unitByNames(E, 'war-wagon', 1), unitByNames(E, 'helstrom-rocket-battery', 1), unitByNames(E, 'lector-of-founder', 1, { mount: 'War Altar' }), unitByNames(E, 'witch-hunter', 1, { options: ['The Revenant'] }), unitByNames(E, 'gunnery-captain', 1), unitByNames(E, 'inner-circle-knights-panther', 5), unitByNames(E, 'imperial-ogres', 3), unitByNames(E, 'captain-of-the-empire', 1, { items: ['sword-of-reaving', 'armour-of-dark-faith', 'crystal-ball'] }), unitByNames(E, 'general-of-the-empire', 1, { items: ['mace-of-storm', 'charmed-shield', 'laurels-of-victory'] }), unitByNames(E, 'master-mage', 1, { lore: 'battle-magic', items: ['power-scroll', 'twin-tailed-wand'] })] },
      { ...DEFAULT_LISTS[1], points: 3500, units: [...DEFAULT_LISTS[1].units, unitByNames(O, 'troll-hag', 1), unitByNames(O, 'stone-troll-mob-special', 3), unitByNames(O, 'swamp-shaman', 1), unitByNames(O, 'titan-spider', 1, { options: ['Spidersilk lobber'] }), unitByNames(O, 'tooth-thief', 1), unitByNames(O, 'goblin-wolf-rider-mob', 5, { ambushers: true }), unitByNames(O, 'doom-diver-catapult', 1), unitByNames(O, 'badland-ogre-bulls', 3), unitByNames(O, 'orc-warboss', 1, { items: ['grim-verdict', 'spiteful-shield', 'eadbuttin-at'] }), unitByNames(O, 'goblin-warboss', 1, { items: ['wollopas-one-hit-wunda', 'glittering-wotnots'] }), unitByNames(O, 'orc-weirdboy', 1, { lore: 'war-cry-magic', items: ['staff-of-baduumm', 'dispel-scroll'] }), unitByNames(O, 'goblin-wolf-rider-mob', 10, { command: ['Standard bearer'], items: ['da-banner-of-da-nomadz'] })] }]
    const lists = seed % 3 === 1 && seed > 1 ? engines : seed % 3 ? DEFAULT_LISTS : [{ ...DEFAULT_LISTS[0], units: [...DEFAULT_LISTS[0].units, unitByNames('empire-of-man', 'general-of-the-empire', 1, { mount: 'Griffon' })] }, { ...DEFAULT_LISTS[1], points: 2000, units: [...DEFAULT_LISTS[1].units, unitByNames('orc-and-goblin-tribes', 'goblin-wolf-chariot', 2), unitByNames('orc-and-goblin-tribes', 'orc-boar-chariots', 1), unitByNames('orc-and-goblin-tribes', 'giant', 1), unitByNames('orc-and-goblin-tribes', 'night-goblin-cave-beast-hopper-mob', 5), unitByNames('orc-and-goblin-tribes', 'mangler-cave-beasts', 1), unitByNames('orc-and-goblin-tribes', 'orc-warboss', 1, { mount: 'Wyvern' }), unitByNames('orc-and-goblin-tribes', 'night-goblin-warboss', 1, { mount: 'Giant Cave Cave Beast' }), unitByNames('orc-and-goblin-tribes', 'orc-bigboss', 1, { mount: 'Boar Chariot' })], points: 3200 }]
    const g = createGame({ lists, seed })
    // the Wizards take turns with every implemented lore, at Level 2, so all their spells get cast
    const lores = IMPLEMENTED_LORES
    for (const w of g.units.filter(u => u.wizard)) {
      w.lore = lores[(seed + w.side) % lores.length]
      w.special.add('Level 2 Wizard')
      generateSpells(g, w)
    }
    deployBoth(g)
    startBattle(g, seed % 2)
    beginTurn(g)
    for (let turn = 0; turn < 12 && g.phase !== 'over'; turn++) await playTurn(g)
    if (g.log.some(l => /CHALLENGE:/.test(l.text))) challenges++
    if (g.log.some(l => /RELEASES A FANATIC/.test(l.text))) fanaticBattles++
    if (g.log.some(l => /bounds [\d.]+" \(of/.test(l.text))) bounded++
    for (const [k, re] of Object.entries(SEEN)) if (g.log.some(l => re.test(l.text))) seen[k] = (seen[k] || 0) + 1
    // nobody may be engaged with a unit that is gone, or engaged with nothing
    for (const u of onTable(g)) {
      for (const id of Object.keys(u.engagedWith || {})) {
        const o = g.units.find(x => x.id === id)
        assert.ok(o && !o.status.removed && !isDead(o), `seed ${seed}: ${u.name} engaged with a unit that is gone (${o?.name}: ${o?.status.destroyed}) ` + g.log.filter(l => o && l.text.includes(o.name)).slice(-4).map(l => l.text).join(' // '))
      }
      if (u.status.engaged) assert.ok(Object.keys(u.engagedWith || {}).length, `seed ${seed}: ${u.name} engaged with nothing`)
      assert.ok(Number.isFinite(u.pos.x) && Number.isFinite(u.pos.y), `seed ${seed}: ${u.name} position`)
      assert.ok(!onImpassable(g, u), `seed ${seed}: ${u.name} ${u.id} ${u.equipment} at ${u.pos.x.toFixed(1)},${u.pos.y.toFixed(1)} facing ${u.facing.toFixed(2)} status ${JSON.stringify(Object.fromEntries(Object.entries(u.status).filter(([k, v]) => v === true)))} rocks ${JSON.stringify(g.terrain.filter(f => f.kind === "rocks").map(f => f.at))} ended on impassable terrain. ` + g.log.filter(l => l.text.includes(u.name)).slice(-6).map(l => l.text).join(" // "))
    }
  }
  console.log(`(challenges fought in ${challenges} of 30 battles; Fanatics released in ${fanaticBattles}; cave beasts bounded into an enemy in ${bounded})`)
  assert.ok(fanaticBattles > 0, 'no battle released a Fanatic')
  console.log('engines battles:', JSON.stringify(seen))
})

// tow: the armies made playable after the first two: each one's default list against the Empire and the Orcs, on
// both sides of the table
test('automatic battles for the other armies end without errors or stuck units', async () => {
  for (const other of MORE_LISTS) {
    const seen = {}
    const SEEN = { blessed: /prays for the Blessings/, blessingWard: /Blessings of the Lady/, lance: /Lance/, trebuchet: /Field Trebuchet|trebuchet/i, grail: /Grail/, peasantry: /Peasantry/, organGun: /Organ gun: Artillery/, mortar: /Mortar/, feint: /Feint & Dodge/, disdain: /Noble Disdain/, phalanx: /Phalanx/, mercs: /Mercenaries\): D6/, spellbreak: /Spellbreaking/, starmetal: /Starmetal/, steamGun: /Steam Gun/, deathblow: /Deathblow/, entrenched: /Entrenched/, resolute: /Resolute/, runeWeapon: /Rune of Might/, forging: /Rune of Forging/, oathstone: /Oathstone/, gaze: /Gaze of the Gods/, chaosArmour: /Chaos Armour/, ensorcelled: /Ensorcelled/, frenzy: /Frenzy/, undivided: /Mark of Chaos Undivided/, vomit: /Troll Vomit/, impact: /Impact Hits/, primalFury: /PRIMAL FURY until/, herdstone: /HERDSTONE/, bloodRage: /BLOOD RAGE/, bestial: /Bestial/, ogreCharge: /Ogre Charge/, greatOgreCannon: /Cannon of the Sky/, ogreGunner: /Ogre Gunner/, traps: /Traps & Snares/, silversteel: /Silversteel/, valour: /Valour of Ages/, witness: /Witness to Destiny/, boltThrower: /Bolt thrower|bolt thrower/, dance: /Dance of Trickster/, treeWhack: /TREE WHACK/, tattoos: /Talismanic Tattoos/, daughters: /Daughters of Eternity/, woodElf: /Wood Elf Longbow/, coven: /Deepwood Coven/, wilds: /Forest Enchantress's Blessing|Sapping Blight|Swirling Mists|Hidden Pathways|Ancient Treelord's Wrath|Fury of Elder Forest|Spiteful Torrent/, treeSpirit: /Tree Spirit/, murderous: /Murderous/, hydra: /Fiery Breath/, murder: /Extra Attacks \(\+D3\)/, hatred: /Hatred/, coldland: /Black Horror|Cursing Word/, unstable: /is Unstable/, indomitable: /Indomitable|banner, D3/, undeath: /Hellish Vigour|Raise Dead|Danse Macabre/, fallen: /magical animus/, dust: /Dry as Dust/, curse: /Curse of the Necropolis/, aspqueen: /Warbow/, casket: /Light of/, catapult: /Screaming Skull/, scurry: /Scurry Away/, ratling: /Ratling Gun/, longRifle: /Long Rifle/, horrible: /Too Horrible/, hexstone: /Hexstone/, coldBlooded: /Cold Blooded/, javelin: /Javelin/, giantBow: /Giant Bow/, dropRocks: /DROP ROCKS/, fireglaive: /Fireglaive/, stampede: /Bull Centaur/, dreadquake: /Dreadquake/, magma: /Magma|Fire thrower/, crane: /Crane Gun/, ironHail: /Iron Hail/, grandCannon: /Grand Cannon/, celestial: /Celestial Forged/, instability: /Daemonic Instability/, aether: /AETHER/, hellblade: /Hellblade/, skullCannon: /Cannon of Wrath/ }
    for (let seed = 1; seed <= 8; seed++) {
      const foe = DEFAULT_LISTS[seed % 2]
      const lists = seed % 4 < 2 ? [other, foe] : [foe, other]
      const g = createGame({ lists, seed })
      const side = lists.indexOf(other)
      deployBoth(g)
      if (other.army === 'kingdom-of-knightland' && seed % 2) { pray(g, side); startBattle(g, 1 - side) } else startBattle(g, seed % 2)
      beginTurn(g)
      for (let turn = 0; turn < 12 && g.phase !== 'over'; turn++) await playTurn(g)
      for (const [k, re] of Object.entries(SEEN)) if (g.log.some(l => re.test(l.text))) seen[k] = (seen[k] || 0) + 1
      for (const u of onTable(g)) {
        for (const id of Object.keys(u.engagedWith || {})) {
          const o = g.units.find(x => x.id === id)
          assert.ok(o && !o.status.removed && !isDead(o), `${other.name} seed ${seed}: ${u.name} engaged with a unit that is gone`)
        }
        if (u.status.engaged) assert.ok(Object.keys(u.engagedWith || {}).length, `${other.name} seed ${seed}: ${u.name} engaged with nothing`)
        assert.ok(Number.isFinite(u.pos.x) && Number.isFinite(u.pos.y), `${other.name} seed ${seed}: ${u.name} position`)
        assert.ok(!onImpassable(g, u), `${other.name} seed ${seed}: ${u.name} on impassable terrain`)
      }
    }
    console.log(`${other.name} battles:`, JSON.stringify(seen))
  }
})

test('the same seed plays the same battle', async () => {
  const run = async () => {
    const g = createGame({ lists: DEFAULT_LISTS, seed: 77 })
    deployBoth(g); startBattle(g, 0); beginTurn(g)
    for (let t = 0; t < 6 && g.phase !== 'over'; t++) await playTurn(g)
    return g.log.map(l => l.text).join('\n')
  }
  assert.equal(await run(), await run())
})

test('a character with a unit: its Leadership, its pace, its attacks, and it moves with the unit', async () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 4 })
  deployBoth(g)
  const gen = g.units.find(u => u.entryId === 'captain-of-the-empire')
  const host = g.units.find(u => u.id === gen.status.joinedTo)
  assert.ok(host, 'the Captain joined a unit at deployment')
  assert.ok(leadershipFor(g, host).value >= 9, 'the unit uses the Captain\'s Leadership (or the General\'s)')
  startBattle(g, 0); beginTurn(g)
  const y0 = host.pos.y
  makeMove(g, host, [{ type: 'forward', d: 3 }])
  assert.ok(Math.abs(gen.pos.y - (y0 - 3)) < 1e-6, 'the Captain moved with it')
  assert.equal(unitStrength(host), host.models.filter(m => m.wounds > 0).length + host.joined.length)
})

test('every spell of the implemented lores resolves', async () => {
  const { SPELLS } = await import('../data/spells.js')
  const { loreSpells } = await import('./magic.js')
  const { IMPLEMENTED_LORES, effectsOn } = await import('./spells.js')
  for (const lore of IMPLEMENTED_LORES) {
    const list = loreSpells(lore)
    assert.equal(list.length, 7, `${lore} has seven spells`)
    for (const s of list) {
      const g = createGame({ lists: DEFAULT_LISTS, seed: 9 })
      deployBoth(g)
      startBattle(g, 0); beginTurn(g)
      const caster = g.units.find(u => u.wizard && u.side === (lore === 'battle-magic' ? 0 : 1))
      const enemy = onTable(g).find(o => o.side !== caster.side && o.models.length >= 10)
      const friend = g.units.find(o => o.side === caster.side && o !== caster && (o.troopType || []).includes('Character'))
      let target = null
      if (s.category === 'Magical Vortex') target = { x: unitCentre(enemy).x, y: 24 }
      else if (s.category === 'Conveyance') target = (s.slug === 'hand-of-cunning-or-brawn' || s.slug === 'shimmering-dragon') ? friend : onTable(g).find(o => o.side === caster.side && o.models.length >= 10)
      else if (!/self/i.test(s.range)) target = enemy
      if (s.slug === 'arcane-urgency') target.status.moved = true
      const logBefore = g.log.length
      await spellEffects.resolve(g, caster, SPELLS[s.slug], target, { pickPoint: async () => null })
      // it resolved and said what it rolled or did (no "not in the game yet")
      const said = g.log.slice(logBefore).map(l => l.text).join('\n')
      assert.ok(said.length > 0 && !/not in the game yet/.test(said), `${s.name} resolved: ${said}`)
      if (s.slug === 'bad-moon-rizin') {
        const ws = target.models[0].profile.WS
        nextStep(g); while (g.sub !== 'start') nextStep(g)
        assert.ok(target.models[0].profile.WS > ws, 'Bad Moon ends at the end of the turn')
      }
      if (s.slug === 'column-of-crystal') assert.ok(g.terrain.some(f => f.spell), 'the column stands on the table as impassable terrain')
      else if (s.category === 'Magical Vortex') {
        assert.equal(effectsOn(g, 'vortex').length, 1)
        moveVortices(g)
      }
    }
  }
})

test('a challenge: duellists fight each other, wounds count once, overkill only for a character', async () => {
  const { engage } = await import('./charge.js')
  const g = createGame({ lists: DEFAULT_LISTS, seed: 12, terrain: false })
  deployBoth(g)
  startBattle(g, 0); beginTurn(g)
  const gen = g.units.find(u => u.entryId === 'captain-of-the-empire')
  const host = g.units.find(u => u.id === gen.status.joinedTo)
  const orcs = g.units.find(u => u.entryId === 'orc-mob' && u.models.length === 30)
  // put the orcs in contact with the general's unit, front to front
  orcs.facing = host.facing + Math.PI
  orcs.pos = { ...host.pos }
  engage(g, host, orcs, 'front'); host.status.charged = true
  g.phase = 'combat'; g.sub = 'fight'
  // the active player challenges with the General; the Orcs accept with their Boss
  const ask = async (q, a) => {
    if (/issue a challenge/.test(q)) return (a.find(([l]) => /Captain/.test(l)) || a[0])[1]
    if (/Accept it/.test(q)) return (a.find(([l]) => /Accept/.test(l)) || a[0])[1]
    return a[0][1]
  }
  const c = combatsToFight(g)[0]
  await fightCombat(g, c, ask)
  const text = g.log.map(l => l.text).join('\n')
  assert.match(text, /CHALLENGE: Captain of the Empire against /)
  // the result line: an overkill bonus, if any, never above +5
  const res = text.split('\n').find(l => l.startsWith('COMBAT RESULT'))
  const ok = [...res.matchAll(/overkill \+(\d)/g)].map(m => Number(m[1]))
  assert.ok(ok.every(n => n <= 5))
  // only the General's attacks (or the Boss's) were made in the challenge
  assert.ok(/Captain of the Empire in the challenge/.test(text))
})

test('a Goblin Wolf Chariot charges: Impact Hits, then crew and wolves fight; it uses its crew\'s Leadership', async () => {
  const { unitByNames } = await import('./roster.js')
  const { fieldUnit } = await import('./units.js')
  const { equip } = await import('./damage.js')
  const { engage } = await import('./charge.js')
  const g = createGame({ lists: DEFAULT_LISTS, seed: 31, terrain: false })
  const ch = fieldUnit('orc-and-goblin-tribes', unitByNames('orc-and-goblin-tribes', 'goblin-wolf-chariot', 1), 1)
  equip(ch); g.units.push(ch)
  const halb = g.units.find(u => u.entryId === 'state-troops')
  for (const u of [ch, halb]) u.placed = true
  halb.pos = { x: 30, y: 30 }; halb.facing = -Math.PI / 2; halb.files = 10
  ch.pos = { x: 30, y: 30 }; ch.facing = Math.PI / 2
  startBattle(g, 1); beginTurn(g)
  engage(g, ch, halb, 'front'); ch.status.charged = true; ch.status.chargeDistance = 6
  assert.equal(leadershipFor(g, ch).value, 6)
  g.phase = 'combat'; g.sub = 'fight'
  await fightCombat(g, combatsToFight(g)[0], async (q, a) => a[0][1])
  const text = g.log.map(l => l.text).join('\n')
  assert.match(text, /Impact Hits \(D3\+1\) = \d+ = \d+ Strength 5 hits/)
  assert.match(text, /Goblin Crew from 1 chariot/)
  assert.match(text, /Giant Wolves/)
})

test('a Giant fights: a Giant Attack or Pick Up And..., then Stomp Attacks', async () => {
  const { unitByNames } = await import('./roster.js')
  const { fieldUnit } = await import('./units.js')
  const { equip } = await import('./damage.js')
  const { engage } = await import('./charge.js')
  for (let seed = 1; seed <= 12; seed++) {
    const g = createGame({ lists: DEFAULT_LISTS, seed, terrain: false })
    const giant = fieldUnit('orc-and-goblin-tribes', unitByNames('orc-and-goblin-tribes', 'giant', 1), 1)
    equip(giant); g.units.push(giant)
    const halb = g.units.find(u => u.entryId === 'state-troops')
    for (const u of [giant, halb]) u.placed = true
    halb.pos = { x: 30, y: 30 }; halb.facing = -Math.PI / 2; halb.files = 10
    giant.pos = { x: 30, y: 30 }; giant.facing = Math.PI / 2
    startBattle(g, 1); beginTurn(g)
    engage(g, giant, halb, 'front')
    g.phase = 'combat'; g.sub = 'fight'
    await fightCombat(g, combatsToFight(g)[0], async (q, a) => a[Math.floor(g.rng() * a.length)][1])
    const text = g.log.map(l => l.text).join('\n')
    assert.match(text, /Giant Attacks D6 = \d|Pick Up And\.\.\.:/)
    assert.match(text, /Stomp Attacks \(D6\) = \d+ automatic Strength 6 hits, AP -2/)
  }
})
