import { volatileBonus, takeBloodgruel } from './loreAttributes.js'
import { alive } from './units.js'
import { spellShield } from './armySpells.js'
import { leechloam } from './gearUpgrades.js'
import { brayStaff, cloakRoll } from './gearMore.js'
import { castExtra, castAdjust, afterCast, scrollDispel, onGearDispel, ignoreMiscast, endOfMagicGear } from './gearMagic.js'
// Magic: Wizards, their spells, casting, dispelling and miscasts. The spells' own effects are in
// spells.js; the spell list (casting values, ranges, lores) is src/data/spells.js.
//
// tow: magic__levels-of-wizardry.md: Level 1 to 4.
// tow: magic__spells-and-spell-generation-magic.md: before deployment, roll a D6 per Level,
//   re-rolling duplicates; a Wizard may then swap one for its lore's signature spell.
// tow: magic__casting-spells.md: Enchantment and Hex in the Conjuration sub-phase, Conveyance in
//   Remaining Moves, Magic Missile and Magical Vortex in the Shooting phase, Assailment in combat;
//   as many casting attempts a turn as its Level, each spell once a turn; engaged Wizards cast only
//   Assailment or range 'Self' spells.
// tow: magic__casting-roll-casting-result-and-casting-value.md: 2D6 + Level/2 (rounded up);
//   cast if it equals or beats the casting value.
// tow: magic__miscast.md: a natural double 1 miscasts — roll on the Miscast table.
// tow: magic__perfect-invocations.md: a natural double 6 is cast whatever the value, and cannot
//   be dispelled.
// WAP Rulebook p.43: Magic Resistance (X) gives the target a dispel bonus and a (7-X)+ Ward save against spell damage (specialRules.js).
// tow: magic__choosing-a-target.md: in the vision arc (no line of sight needed), in range, not
//   engaged in combat.
// tow: magic__dispel.md / types-of-dispel.md / wizardly-dispel.md / fated-dispel.md /
//   dispel-roll-and-dispel-result.md: Wizardly — a Wizard within Dispel range (18" at Level 1-2,
//   24" at 3-4) of the caster, 2D6 + Level/2; Fated — once a turn, 2D6. Dispelled if it EXCEEDS the
//   casting result.
// tow: magic__outclassed-in-the-art.md: a natural double 1 on a Wizardly dispel: the dispeller
//   rolls on the Miscast table.
// tow: magic__unbinding.md: a natural double 6 on any dispel dispels it (not a perfect invocation).
// tow: magic__miscast-table.md: 2-4 Dimensional Cascade (5" template, S10 AP-4); 5-6 Calamitous
//   Detonation (3", S6 AP-2); 7 Careless Conjuration (S4 AP-1 hit on the Wizard); 8-9 Barely
//   Controlled Power (cast at its value, no more spells this turn); 10-12 Power Drain (perfect
//   invocation, no more spells this turn).
// tow: magic__wizards-and-armour.md: a Wizard in armour or with a shield cannot cast or dispel.
// tow: magic__channelling-the-winds-of-magic.md (optional, game.options.channelling): each Wizard
//   has a pool of Channelling dice (Level 1 D3, 2 D3+1, 3 2D3, 4 2D3+1), rolled just before its
//   spells. One die: re-roll one spell when generating; an extra D6 on a Wizardly dispel (discard
//   the lowest); add a rolled D6 in inches to a spell's range or the Dispel range. Two dice:
//   re-roll a failed Casting or Dispel roll (never to avoid a miscast). With three dice, a double
//   1 or 6 on any two of them counts.

import { armyHooks } from './armies/index.js'
import { daemonOfTzeentch, godOf } from './daemons.js'
import { celestialWizard, elementalMastery } from './cathay.js'
import { sorcerersCurse, blackshardWizard } from './chaosdwarfs.js'
import { screenedTeam } from './ratmen.js'
import { covenant } from './tombkings.js'
import { elfWizardArmour } from './highelves.js'
import { covenPower, nearWood } from './woodelves.js'
import { cursedCovenPower } from './darkelves.js'
import { shareInWoods } from './terrain.js'
import { currentGame } from './knightland.js'
import { soulEaterNerve, darkSorcery, dtp } from './beastmen.js'
import { tzeentchCasting } from './chaos.js'
import { standsBack } from './dwarfs.js'
import { untutored } from './renegade.js'
import { touchingNatural } from './ambush.js'
import { polyDist as polyDistM } from './geometry.js'
import { castingValueFor, wandBackfire, feedback, transmogrificationRoll, glowyAmulet } from './arcane.js'
import { commandRange } from './leadership.js'
import { protectedBoss, syphonedStrength } from './trolls.js'
import { say, onTable, sideName } from './game.js'
import { channelBonus, portalSpell, bloodForestCast } from './terrainFeatures.js'
import { canSee } from './sight.js'
import { rollDice, d6, d3, testLeadership } from './dice.js'
import { rulesOf, ruleValue, distanceBetween, centre, isDead, corners, hasRule, modelSlots } from './units.js'
import { unitStrength } from './troops.js'
import { pointInPoly, pointSegDist } from './geometry.js'
import { LORES, spellById, pickSpells, maxSpellLevelFor, RULEBOOK_LORE_IDS } from '../data/wap/lores.js'
import { executeSpell, onCastAttribute, expireMagicEffects, withVariant, castingValueAdjust, preCastAdjust, throneOf, nearForest } from './spellEffects.js'
import { startOfMagicEffects } from './spellPhases.js'
// a spell by id, from the WAP lore table (data/wap/lores.js)
const spellOf = slug => spellById(slug)
import { hostOf } from './joining.js'
import { spellHits } from './spells.js'
import { itemFlag, itemWith, itemName, itemSum, spendItem, itemLeft, EFFECTS as ITEM_EFFECTS } from './items.js'
import { offerPloy, canPloy, usePloy } from './ploys.js'
import { magicResistanceDispelBonus } from './specialRules.js'
import { rollRuse, dispelRuse, useDispelRuse, RUSE_NAMES } from './ruses.js'
import { applyWounds } from './damage.js'
import { spellFlagOn } from './spellFlags.js'
import { rollWinds, channelPower, channelDispel, maxCastDice, cappedBonus, castRoll, dispelRoll, boundRoll, boundDiceLimits, boundMiscast, miscastResult, typeRules } from './winds.js'

// At the end of a Magic phase, items that store unused dice for the next one (flag storeDice): 'one' — one unused dice of
// its side's pool, either player's Magic phase (Wizzbang the Power Cave Beast, WAP O&G p.70); 'dispel3' — up to three unused dispel
// dice at the end of the opponent's Magic phase, added to its next power pool (the Staff of Deathlord, WAP Desert Dead p.35)
export function storeMagicDice (game) {
  endOfMagicGear(game)
  // (the Blood Shard's bonus is for "her next Magic phase": spent once her own Magic phase ends)
  for (const c of game.units.filter(c => c.side === game.active && c.status?.bloodShard)) c.status.bloodShard = 0
  const m = game.magic
  if (!m) return
  for (const c of game.units.filter(c => c.placed && !c.status.removed && !isDead(c) && itemFlag(c, 'storeDice', { personal: true }))) {
    const how = itemFlag(c, 'storeDice', { personal: true })
    const mine = c.side === game.active
    if (how === 'dispel3' && mine) continue
    const left = mine ? m.power : m.dispel
    const k = Math.min(left, how === 'dispel3' ? 3 : 1)
    if (k <= 0) continue
    if (mine) m.power -= k; else m.dispel -= k
    c.status.storedDice = (c.status.storedDice || 0) + k; c.status.storedFrom = itemWith(c, 'storeDice')
    say(game, '', `${c.name} stores ${k} unused ${mine ? 'power' : 'dispel'} dice in ${itemName(itemWith(c, 'storeDice'))} for the next Magic phase.`)
  }
}
// (flag enemyCastMinus12: enemy Wizards within 12" of it -1 to cast — the Obsidian Sentinel, WAP Cathay p.41)
const obsidianNear = (game, u) => (game.units || []).some(c => c.side !== u.side && c.placed && !c.status.removed && !isDead(c) && itemFlag(c, 'enemyCastMinus12', { personal: true }) && distanceBetween(hostOf(game, c) || c, hostOf(game, u) || u) <= 12) ? 1 : 0

export const wizardLevel = u => {
  const levels = [...u.special].filter(s => /^Level \d Wizard$/.test(s)).map(s => Number(s.match(/\d/)[0]))
  const lv = levels.length ? Math.max(...levels) : (u.special.has('Wizard') ? 1 : 0)
  // (special-rules__spirit-of-galrauch.md: while his spirit rebels, Level 1)
  return u.status?.spiritRebels ? Math.min(lv, 1) : lv
}
export const isWizard = u => wizardLevel(u) > 0 && !u.status.removed && !isDead(u)
// tow: special-rules__rune-lore.md — an Rune Anvil, Runelord or Runesmith dispels as if a Wizard, with its own Dispel
// range and modifier (24" +3, 21" +2, 18" +1) in place of a Level of Wizardry
const RUNE_LORE = { 'rune-anvil': [24, 3], runelord: [21, 2], runesmith: [18, 1] }
const runeLoreOf = u => u.special?.has('Rune Lore') ? (RUNE_LORE[u.entryId] || [18, 1]) : null
export const canDispel = u => !u.status.removed && !isDead(u) && ((u.wizard && isWizard(u)) || !!runeLoreOf(u))
const dispelState = u => u.wizard || (u.runeLore = u.runeLore || {})
export const halfLevel = u => runeLoreOf(u) && !isWizard(u) ? runeLoreOf(u)[1] : Math.ceil(wizardLevel(u) / 2)
// (Idol of Cunning, Book of Ashur: +3" — magic-item__idol-of-cunning.md, magic-item__book-of-ashur.md)
// (magic-item__oaken-stave.md: +3" within 3" of a woodland terrain feature)
const oaken = u => (u.items || []).includes('oaken-stave') && !!currentGame() && nearWood(currentGame(), hostOf(currentGame(), u) || u, 3)
export const dispelRange = u => (runeLoreOf(u) && !isWizard(u) ? runeLoreOf(u)[0] : wizardLevel(u) >= 3 ? 24 : 18) + itemSum(u, 'dispelRange') + (oaken(u) ? 3 : 0)
// (magic armour counts too, except the Armour of Tarnus, which a Wizard may wear: magic-item__armour-of-tarnus.md)
// (special-rules__chaos-armour-warriors-of-chaos.md: a Wizard with Chaos Armour may wear armour without penalty)
export const armoured = u => !hasRule(u, 'Chaos Armour') && !elfWizardArmour(u) && !blackshardWizard(u) && !celestialWizard(u) && ((u.armour && !/^$/.test(u.armour) && !/no armour/i.test(u.armour)) || u.kit?.shield || (u.items || []).some(id => ITEM_EFFECTS[id]?.armour && !ITEM_EFFECTS[id]?.flags?.wizardArmour))

export function loreSpells (lore) {
  return (LORES[lore]?.spells || []).slice().sort((a, b) => (a.number ?? 9) - (b.number ?? 9))
}

// Spell generation, before deployment. Returns what was rolled, for the log.
export function generateSpells (game, u) {
  const level = wizardLevel(u)
  // WAP Rulebook p.97 (Wizarding Hat): "a randomly chosen spell lore from any of the Eight Lores of Magic at the start
  // of the game". Rolled with the game's dice so it can be seen and replayed: a D6 for the half of the list (1-3 the
  // first four, 4-6 the last four), then a D6 re-rolled until it shows 1 to 4 for the lore in that half.
  if (u.hatLore && !u.wizard) {
    const half = d6(game.rng)
    let k = d6(game.rng); const rolls = [k]
    while (k > 4) { k = d6(game.rng); rolls.push(k) }
    u.lore = RULEBOOK_LORE_IDS[(half <= 3 ? 0 : 4) + k - 1]
    say(game, 'roll', `${u.name}'s Wizarding Hat chooses its lore at random (WAP Rulebook p.97): D6 ${half} (${half <= 3 ? 'the first four lores' : 'the last four'}), then ${rolls.join(', ')} — ${LORES[u.lore]?.name || u.lore}.`)
  }
  const lore = u.lore
  // WAP Rulebook p.19-20: spells are chosen before deployment (an explicit choice u.chosenSpells, else a seeded pick for
  // the automatic battles): a number equal to the level, spell level up to level+2, none already known in the army, and the
  // lore's Signature spell on top
  if (LORES[lore]) {
    game.spellsTaken = game.spellsTaken || [new Map(), new Map()]
    const pick = pickSpells({ level, lores: [lore, ...(u.lore2 && LORES[u.lore2] ? [u.lore2] : [])], taken: game.spellsTaken[u.side], rng: game.rng, fixed: !!LORES[lore].fixed, choose: u.chosenSpells ? avail => u.chosenSpells.find(id => avail.some(s => s.id === id)) : null })
    // WAP Rulebook p.45 (Loremaster (Lore)): it knows every spell of that lore, as far as its Level allows (p.19-20:
    // spell level up to Level + 2)
    const master = rulesOf(u).some(r => r === 'Loremaster' || r === `Loremaster (${LORES[lore].name})`)
    const whole = master ? [...LORES[lore].spells.filter(x => x.signature || (x.level ?? 1) <= level + 2), ...pick.spells.filter(x => !LORES[lore].spells.includes(x))] : null
    const all = LORES[lore].fixed ? LORES[lore].spells : whole || pick.spells
    u.wizard = { level, lore, spells: all.map(x => x.id), castThisTurn: [], attempts: 0, bewildered: 0, noMoreThisTurn: false, channel: 0, rangeBonus: 0 }
    say(game, '', `${u.name} (Level ${level} Wizard, ${LORES[lore].name}) knows ${all.map(x => `${x.name} (${x.castingValue}+, ${x.source})`).join(', ')}${pick.signatures.length ? ' (the signature spell comes with the lore, WAP Rulebook p.20)' : ''}.`)
    return
  }
  const spells = loreSpells(lore).filter(s => s.number)
  // magic-item__tome-of-midnight.md: one more spell than its Level gives (it still casts only its Level's number)
  // (magic-item__tome-of-shadows.md: the same)
  const count = Math.min(level + ((u.items || []).includes('tome-of-midnight') || (u.items || []).includes('tome-of-shadows') || (u.items || []).includes('spell-familiar') || (u.items || []).includes('learned-feng-shi-bo') || (u.items || []).includes('scrolls-of-wei-jin') || (u.items || []).includes('twin-heads') ? 1 : 0), 6)
  // magic-item__arcane-familiar.md: spells from two lores, each rolled separately (here the rolls alternate between
  // them, starting with its first lore — the page does not say how many from each; a guess)
  const lore2 = (u.items || []).includes('arcane-familiar') && u.lore2 && u.lore2 !== lore ? u.lore2 : null
  if (!spells.length) {
    say(game, 'bad', `${u.name}: the ${lore} lore is not in the game yet; it knows no spells.`)
    u.wizard = { level, lore, spells: [], castThisTurn: [], attempts: 0, channel: 0 }
    if (u.ruseBought) rollRuse(game, u) // (its Ruse is still its own)
    return
  }
  const known = new Set()
  const rolls = []
  // the Channelling pool is rolled immediately before the spells (magic__channelling-the-winds-of-magic.md)
  let channel = 0
  if (game.options?.channelling) {
    const d = Array.from({ length: level >= 3 ? 2 : 1 }, () => d3(game.rng))
    channel = d.reduce((a, b) => a + b, 0) + (level === 2 || level === 4 ? 1 : 0)
    say(game, 'roll', `${u.name} (Level ${level}) rolls its Channelling dice: ${level >= 3 ? '2D3' : 'D3'}${level === 2 || level === 4 ? '+1' : ''} = ${d.join('+')}${level === 2 || level === 4 ? '+1' : ''} = ${channel}.`)
  }
  // magic__sorcerous-ruses.md: a Wizard's Ruse is rolled immediately before its spells
  let ruse = null
  if (u.ruseBought) { u.wizard = { level, lore }; rollRuse(game, u); ruse = u.wizard.ruse }
  const known2 = new Set()
  const spells2 = lore2 ? loreSpells(lore2).filter(s => s.number) : []
  // magic-item__lore-familiar.md: no random spells — its player chooses (in the battle's setup, ui/battle.js:
  // chooseSpells); until then it knows the lowest-numbered ones
  const familiar = (u.items || []).includes('lore-familiar')
  for (let k = 0; known.size + known2.size < count && k < 100; k++) {
    const second = spells2.length && (known.size + known2.size) % 2 === 1
    if (familiar) { for (const s of spells) if (known.size < count) known.add(s.number); break }
    const r = d6(game.rng)
    rolls.push(second ? `${r} (${lore2})` : r)
    ;(second ? known2 : known).add(r)
  }
  const list = [...[...known].sort().map(n => spells.find(s => s.number === n)?.slug), ...[...known2].sort().map(n => spells2.find(s => s.number === n)?.slug)].filter(Boolean)
  u.wizard = { level, lore, lore2, spells: list, castThisTurn: [], attempts: 0, bewildered: 0, noMoreThisTurn: false, channel, rangeBonus: 0, ruse, familiar }
  // tow: magic-item__grimoire-of-ogvold.md: it knows all seven spells of its lore (it still casts only its Level's number)
  if ((u.items || []).includes('grimoire-of-ogvold')) { u.wizard.spells = loreSpells(lore).map(s => s.slug); say(game, '', `${u.name}'s Grimoire of Ogvold: it knows every spell of its lore.`) }
  // magic-item__infernal-familiar.md: Doombolt or Winds of Chaos as well (its player chooses at setup; Doombolt until then)
  if ((u.items || []).includes('infernal-familiar')) { u.wizard.infernal = 'doombolt'; u.wizard.infernalGranted = !list.includes('doombolt'); if (u.wizard.infernalGranted) u.wizard.spells.push('doombolt') }
  if (familiar) { say(game, '', `${u.name} (Level ${level} Wizard, Lore Familiar): its spells are chosen, not rolled — ${u.wizard.spells.map(s => spellOf(s).name).join(', ')} for now.`); return }
  say(game, 'roll', `${u.name} (Level ${level} Wizard, ${spellOf(u.wizard.spells[0])?.loreName || lore}) rolls for spells: ${rolls.join(', ')}${rolls.length > known.size + known2.size ? ' (duplicates re-rolled)' : ''} — knows ${u.wizard.spells.map(s => spellOf(s).name).join(', ')}.`)
}

// WAP Rulebook p.34 (Choosing Spells): what a deployed Wizard may choose from. null when it does not choose (a fixed
// lore, or a Loremaster who knows them all). `taken`: spells another Wizard of the army already knows.
export function spellOptions (game, u) {
  const w = u.wizard
  // (an item that gives the whole lore leaves nothing to choose)
  const gear = name => [...(u.items || [])].map(id => ITEM_EFFECTS[id]?.flags?.[name]).find(Boolean)
  if (!w || !LORES[w.lore] || LORES[w.lore].fixed || gear('knowsLore') || rulesOf(u).some(r => r === 'Loremaster' || r === `Loremaster (${LORES[w.lore].name})`)) return null
  const lores = [w.lore, ...(u.lore2 && LORES[u.lore2] ? [u.lore2] : [])]
  const taken = new Set(game.units.filter(o => o !== u && o.side === u.side && !o.status.removed).flatMap(o => o.wizard?.spells || []).filter(id => !spellById(id)?.signature))
  // (a spell an item gives is known on top of the chosen ones)
  const given = new Set(gear('knowsSpells') || [])
  const pool = lores.flatMap(id => LORES[id].spells.filter(s => !s.signature && !given.has(s.id) && s.number <= maxSpellLevelFor(w.level)))
  const known = (w.spells || []).filter(id => pool.some(s => s.id === id))
  return { lores, level: w.level, pool, count: Math.min(w.level, pool.length), taken, known }
}
// The player chooses again, before the battle starts. Signature spells and any from items stay.
export function setSpells (game, u, ids) {
  if (game.phase !== 'deploy') return { ok: false, reason: 'spells are chosen before the battle' }
  const o = spellOptions(game, u)
  if (!o) return { ok: false, reason: `${u.name} does not choose its spells` }
  const want = [...new Set(ids || [])]
  if (want.length !== o.count || want.some(id => !o.pool.some(s => s.id === id))) return { ok: false, reason: `choose ${o.count} spell${o.count === 1 ? '' : 's'} its level allows` }
  // p.34: each spell once in an army, unless there are not enough others left
  const free = o.pool.filter(s => !o.taken.has(s.id)).length
  const doubled = want.filter(id => o.taken.has(id))
  if (doubled.length > Math.max(0, o.count - free)) return { ok: false, reason: `another of your Wizards already knows ${spellById(doubled[0]).name}` }
  const others = u.wizard.spells.filter(id => !o.pool.some(s => s.id === id))
  u.wizard.spells = [...others, ...want]
  say(game, '', `${u.name} chooses its spells: ${u.wizard.spells.map(id => spellById(id)?.name || id).join(', ')}.`)
  return { ok: true }
}

// Channelled Spells: one Channelling die re-rolls one spell, before the signature swap; the
// result stands even if the same spell comes up again (duplicates of its OTHER spells re-rolled).
// magic-item__lore-familiar.md: the Wizard's player chooses its spells from its lore, the signature spell too
export function chooseSpells (game, u, slugs) {
  const ok = slugs.filter(x => spellOf(x)?.lore === u.wizard.lore).slice(0, Math.max(1, u.wizard.spells.filter(x => spellOf(x)?.lore === u.wizard.lore).length))
  if (!ok.length) return
  const others = u.wizard.spells.filter(x => spellOf(x)?.lore !== u.wizard.lore)
  u.wizard.spells = [...ok, ...others]
  say(game, '', `${u.name} chooses its spells (Lore Familiar): ${ok.map(x => spellOf(x).name).join(', ')}.`)
}
// magic-item__infernal-familiar.md: Doombolt or Winds of Chaos, in addition to its other spells
export function chooseInfernal (game, u, slug) {
  if (!u.wizard?.infernal || !['doombolt', 'winds-of-chaos'].includes(slug)) return
  // (only the spell the familiar gave is taken back: one the Wizard knew already stays)
  if (u.wizard.infernalGranted) u.wizard.spells = u.wizard.spells.filter(x => x !== u.wizard.infernal)
  u.wizard.infernal = slug
  u.wizard.infernalGranted = !u.wizard.spells.includes(slug)
  if (u.wizard.infernalGranted) u.wizard.spells.push(slug)
  say(game, '', `${u.name}'s Infernal Familiar whispers ${spellOf(slug).name}.`)
}
export function channelSpell (game, u, slug) {
  const w = u.wizard
  if (!w || (w.channel || 0) < 1) return false
  const spells = loreSpells(w.lore).filter(s => s.number)
  const others = new Set(w.spells.filter(x => x !== slug).map(x => spellOf(x).number))
  const rolls = []
  let r
  do { r = d6(game.rng); rolls.push(r) } while (others.has(r))
  w.channel--
  const now = spells.find(s => s.number === r).slug
  w.spells = w.spells.map(x => x === slug ? now : x)
  say(game, 'roll', `${u.name} spends a Channelling die to re-roll ${spellOf(slug).name}: ${rolls.join(', ')} — ${spellOf(now).name}. ${w.channel} Channelling ${w.channel === 1 ? 'die' : 'dice'} left.`)
  return true
}

// Range Magnification: one Channelling die, rolled, adds that many inches to the next spell's range.
export function magnifyRange (game, u) {
  const w = u.wizard
  if (!w || (w.channel || 0) < 1) return 0
  w.channel--
  const r = d6(game.rng)
  w.rangeBonus = r
  say(game, 'roll', `${u.name} spends a Channelling die to magnify its range: +${r}". ${w.channel} left.`)
  return r
}

// A spell's range in inches. A rolled range such as Gaze of Brawn's 5D6" is taken at its most (30") for
// choosing a target; the spell rolls its own length when cast.
// WAP Rulebook p.8 (templates), p.92 (Comet of Casandora, "any fixed point"): spells that are aimed at a point of the table
// rather than at a unit. The caller passes the point as the target; castSpell hands it to the effect as ctx.point.
// (a summoned forest or hill goes where the player points, and a moved one goes that way: WAP Wood Elves p.5, Lizardmen p.4)
export const needsPoint = s => { const walk = e => !e ? false : e.kind === 'multi' ? e.effects.some(walk) : /^template/.test(e.target || '') || e.kind === 'comet' || e.kind === 'terrain-summon' || e.kind === 'terrain-move'; return walk(s.effect) }
export const baseRange = s => { const r = String(s.range || ''); const d = r.match(/(\d+)D6/i); return d ? Number(d[1]) * 6 : Number((r.match(/\d+/) || [0])[0]) }

// tow: the-lores-of-magic__lore-of-brawn.md / lore-of-cunning.md: a Wizard with the 'Lore of Brawn' (or
// Cunning) special rule who discards a spell may take its lore's signature spell or Gaze of Brawn (Cunning's Curse)
export function swapChoices (u) {
  const out = []
  const sig = signatureOf(u.wizard?.lore)
  if (sig) out.push(sig)
  // (the spells "listed below" on those pages: every spell of the Lore of Brawn, Gaze of Brawn and Brain
  // Bursta, or of the Lore of Cunning, Cunning's Curse and Itchy Nuisance)
  if (hasRule(u, 'Lore of Brawn')) out.push(...loreSpells('lore-of-brawn'))
  if (hasRule(u, 'Lore of Cunning')) out.push(...loreSpells('lore-of-cunning'))
  // (the-lores-of-magic__lore-of-the-lady.md: the same, from the Lore of the Lady)
  if (hasRule(u, 'Lore of the Lady')) out.push(...loreSpells('lore-of-the-lady'))
  // tow: the-lores-of-magic__lore-of-magehold.md: or one of the Lore of Magehold's spells
  if (hasRule(u, 'Lore of Magehold')) out.push(...loreSpells('lore-of-magehold'))
  // tow: the-lores-of-magic__lore-of-the-great-maw.md: or one of the Great Maw's spells
  if (hasRule(u, 'Lore of the Great Maw')) out.push(...loreSpells('lore-of-the-great-maw'))
  // tow: the-lores-of-magic__lore-of-beasts.md: or one of the Lore of Beasts' spells
  if (hasRule(u, 'Lore of Beasts')) out.push(...loreSpells('lore-of-beasts'))
  // tow: the-lores-of-magic__lore-of-elder-forest.md: or Flock of Doom, Forest Walker or Tree Singing
  if (hasRule(u, 'Lore of Elder Forest')) out.push(...loreSpells('lore-of-atheln'))
  // tow: the-lores-of-magic__lore-of-coldland.md: or Black Horror or Cursing Word
  if (hasRule(u, 'Lore of Coldland')) out.push(...loreSpells('lore-of-coldland'))
  // tow: the-lores-of-magic__lore-of-undeath.md: or Hellish Vigour, Raise Dead or Vanhal's Danse Macabre
  if (hasRule(u, 'Lore of Undeath')) out.push(...loreSpells('lore-of-undeath'))
  // tow: the-lores-of-magic__lore-of-old-desert.md: or one of the three Incantations
  if (hasRule(u, 'Lore of Old Desert')) out.push(...loreSpells('lore-of-old-desert'))
  // tow: the-lores-of-magic__lore-of-the-horned-rat.md: or Cloud of Corruption, Skitterleap or Warp Lightning
  if (hasRule(u, 'Lore of the Horned Rat')) out.push(...loreSpells('lore-of-the-horned-rat'))
  // tow: the-lores-of-magic__lore-of-junglands.md: or Apotheosis or Monsoon
  if (hasRule(u, 'Lore of Junglands')) out.push(...loreSpells('lore-of-junglands'))
  // tow: the-lores-of-magic__lore-of-bullfather.md: or Curse of Bullfather, Flames of Bullfather or Storm of Ash
  if (hasRule(u, 'Lore of Bullfather')) out.push(...loreSpells('lore-of-bullfather'))
  // tow: the-lores-of-magic__lore-of-yin.md, lore-of-yang.md: or one of their spells
  if (hasRule(u, 'Lore of Yin')) out.push(...loreSpells('lore-of-yin'))
  // tow: the-lores-of-magic__lore-of-daemons.md: or the spell of its Daemonic Alignment
  if (hasRule(u, 'Lore of Daemons')) out.push(...loreSpells('lore-of-daemons').filter(s => (s.text || '').startsWith(`Daemons of ${godOf(u)} only`)))
  if (hasRule(u, 'Lore of Yang')) out.push(...loreSpells('lore-of-yang'))
  // tow: the-lores-of-magic__lore-of-chaos.md: or the spell of its Mark of Chaos
  if (hasRule(u, 'Lore of Chaos')) {
    const mark = { 'Mark of Chaos Undivided': 'winds-of-chaos', 'Mark of Excess': 'acquiescence', 'Mark of Change': 'blue-fire', 'Mark of Plague': 'fleshy-abundance' }
    for (const [m, slug] of Object.entries(mark)) if (hasRule(u, m) && spellOf(slug)) out.push(spellOf(slug))
  }
  // tow: magic-item__tome-of-the-dark-gods.md: any spell of the Lore of Chaos, as if it had that Mark
  if ((u.items || []).includes('tome-of-the-dark-gods')) {
    for (const slug of ['winds-of-chaos', 'acquiescence', 'blue-fire', 'fleshy-abundance']) if (spellOf(slug)) out.push(spellOf(slug))
  }
  return [...new Map(out.filter(x => x && !u.wizard.spells.includes(x.slug)).map(x => [x.slug, x])).values()]
}
export function signatureOf (lore) {
  return loreSpells(lore).find(s => /signature/i.test(s.type))
}
export function swapForSignature (game, u, slug, take = null) {
  const sig = take ? spellOf(take) : signatureOf(u.wizard.lore)
  if (!sig) return
  u.wizard.spells = u.wizard.spells.map(s => s === slug ? sig.slug : s)
  const own = sig.slug === signatureOf(u.wizard.lore)?.slug
  say(game, '', `${u.name} swaps ${spellOf(slug).name} for ${own ? 'its signature spell, ' : `${sig.loreName}'s `}${sig.name}.`)
}

// Which phase a spell belongs to (magic__casting-spells.md)
// WAP Rulebook p.7: every spell is cast in the Magic phase (the old per-category phases are folded into it for now)
export const CATEGORY_PHASE = { Enchantment: 'magic', Hex: 'magic', Conveyance: 'magic', 'Magic Missile': 'magic', 'Magical Vortex': 'magic', Assailment: 'magic' }
// The phase a spell is cast in. The WAP lores give each spell a spell type (spellType: magic missile, augment, hex...),
// not an old-style category, and every WAP spell is cast in the Magic phase (WAP Rulebook p.7: move, then cast spells,
// then shoot). Without this no WAP spell was ever castable and the Magic phase skipped itself.
// WAP Rulebook p.21: "Some unique spells do not have a type – their text will contain any casting restrictions that
// apply": a spell without one of the five types (conveyance, summoning, the army books' "special type of spell") is
// still cast in the Magic phase, so any spell with a casting value belongs there.
export const castPhase = s => CATEGORY_PHASE[s.category] || (typeRules(s.spellType) || s.castingValue != null ? 'magic' : null)

// magic-item__twin-tailed-wand.md: once a turn, one of its spells may be attempted a second time
export const wandRepeat = u => (u.items || []).includes('twin-tailed-wand') && !u.wizard?.wandUsed
export function castable (game, u) {
  if (!u.wizard || !isWizard(u)) return []
  const w = u.wizard
  // (magic-item__scroll-of-transmogrification.md: a frog casts nothing — arcane.js)
  if (u.status.frog) return []
  if (u.status.fleeing || u.status.stupid || w.noMoreThisTurn) return []
  if (u.status.itemBan?.cast || hostOf(game, u)?.status.itemBan?.cast) return [] // (the Guqin of Everlasting Repose, commandItems.js)
  if (armoured(u)) return []
  // (flag noCastInContact: no model in base contact with its bearer may cast spells — the Armour of the Founder, WAP Empire
  // p.90; read as the Wizard's unit engaged with the bearer's)
  { const mine = hostOf(game, u) || u; if (game.units.some(v => v.side !== u.side && !v.status.removed && !isDead(v) && itemFlag(v, 'noCastInContact', { personal: true }) && ((hostOf(game, v) || v).engagedWith?.[mine.id] || mine.engagedWith?.[(hostOf(game, v) || v).id]))) return [] }
  const engaged = u.status.engaged || (hostOf(game, u)?.status.engaged)
  return w.spells.map(s => spellOf(s)).filter(s => {
    if (!s || (w.stolen || []).includes(s.slug) || (w.forbidden || []).includes(s.slug)) return false // (Spell Thief; an Infernal Familiar's spell lost to a miscast)
    if (w.castThisTurn.includes(s.slug)) return false // WAP p.21: each spell once a turn
    if (castPhase(s) !== game.sub) return false
    const tr = typeRules(s.spellType) // WAP p.21: a type may bar casting while engaged (magic missiles)
    // (a WAP spell of no type of the five — conveyance, summoning, "special": p.21, "their text will contain any casting
    // restrictions" — has no engaged limit of its own; the known world one, below, is for spells without a WAP type)
    if (tr ? (engaged && !tr.casterEngaged) : s.spellType ? false : (engaged && s.category !== 'Assailment' && !/self/i.test(s.range) && !s.engagedOk)) return false
    return true
  })
}

// The units a spell may target from this Wizard.
// `anywhere`: Towering Conjuration (magic__towering-conjuration.md, ploy) — any target, whatever its
// range or line of sight
// Where a Magical Vortex may be placed: its centre within the spell's range of the caster (measured
// from the caster's base, as all ranges are), with its range items and a magnified range, not on a model.
// The template's size: a WAP vortex names it in its effect (WAP Rulebook p.8: the small round template is 3" across,
// the large 5"); otherwise from the spell's text, a 3" or 5" template.
const vortexSize = s => s.effect?.kind === 'vortex' && s.effect.template ? (s.effect.template === 'large' ? 5 : 3) : Number((String(s.text || '').match(/(\d)" (?:blast )?template/) || [])[1] || 3)
const distToBase = (p, cs) => pointInPoly(p, cs) ? 0 : Math.min(...cs.map((c, i) => pointSegDist(p, c, cs[(i + 1) % cs.length])))
const circle = (p, r) => Array.from({ length: 16 }, (_, i) => ({ x: p.x + Math.cos(i / 16 * Math.PI * 2) * r, y: p.y + Math.sin(i / 16 * Math.PI * 2) * r }))
// a point in front of the unit's front edge, between the 45-degree lines from its front corners (as inVision below)
function pointInFront (u, p) {
  const f = { x: Math.cos(u.facing), y: Math.sin(u.facing) }; const r = { x: -f.y, y: f.x }
  const [fl, fr] = corners(u)
  const a = (p.x - fl.x) * f.x + (p.y - fl.y) * f.y
  return a >= 0 && ((p.x - fl.x) * r.x + (p.y - fl.y) * r.y) >= -a && ((p.x - fr.x) * r.x + (p.y - fr.y) * r.y) <= ((p.x - fr.x) * f.x + (p.y - fr.y) * f.y)
}
export function vortexPointOk (game, u, s, p) {
  const range = baseRange(s) + (itemFlag(u, 'spellRange', { personal: true }) || 0) + (u.wizard?.rangeBonus || 0)
  const from = hostOf(game, u) || u
  // WAP Rulebook p.21 (Magical Vortexes): a vortex with no range of its own "uses one of the round templates, which is
  // placed in base contact with the caster and with its centre within the caster's front arc", and it "may not be used in
  // such a way that [it affects] any friendly models or models engaged in close combat when initially cast". The click
  // gives the way: the template is put touching the caster's base on the line from the caster's centre through the
  // click (`point`, the template's centre, is what is cast at).
  if (typeRules(s.spellType) && !baseRange(s)) {
    const r = vortexSize(s) / 2
    const c = centre(from); const cs = corners(from)
    const len = Math.hypot(p.x - c.x, p.y - c.y)
    if (len < 1e-6) return { ok: false, range: 0, frontArc: true, reason: `click in front of ${u.name}, the way the vortex goes` }
    const dir = { x: (p.x - c.x) / len, y: (p.y - c.y) / len }
    // (along a line out of a convex base the distance to it only grows: halve the step until the edge is r away)
    let lo = 0; let hi = 200
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (distToBase({ x: c.x + dir.x * m, y: c.y + dir.y * m }, cs) < r) lo = m; else hi = m }
    const at = { x: c.x + dir.x * hi, y: c.y + dir.y * hi }
    if (!pointInFront(from, at)) return { ok: false, range: 0, frontArc: true, point: at, reason: `its centre would not be in ${u.name}'s front arc` }
    const tpl = circle(at, r - 0.01)
    const mine = new Set([from, ...(from.joined || [])])
    const near = onTable(game).find(o => !mine.has(o) && (o.side === u.side || o.status.engaged) && polyDistM(corners(o), tpl) < 1e-6)
    if (near) return { ok: false, range: 0, frontArc: true, point: at, reason: `its ${r * 2}" template would touch ${near.name}${near.side === u.side ? ' (friendly)' : ' (engaged in combat)'}` }
    return { ok: true, range: 0, frontArc: true, point: at }
  }
  const d = distToBase(p, corners(from))
  if (d > range) return { ok: false, range, reason: `that is ${d.toFixed(1)}" from ${u.name}, more than ${range}"` }
  const on = onTable(game).find(o => pointInPoly(p, corners(o)))
  if (on) return { ok: false, range, reason: `that is on ${on.name}` }
  // tow: magic__magical-vortex.md: its template is placed "not touching the bases of any models"
  const size = vortexSize(s)
  const near = onTable(game).find(o => polyDistM(corners(o), circle(p, size / 2)) < 1e-6)
  if (near) return { ok: false, range, reason: `its ${size}" template would touch ${near.name}` }
  return { ok: true, range, point: { x: p.x, y: p.y } }
}
// A vortex spell cast at a point vortexPointOk refuses: said in the log, and the cast refused (null when it is fine).
function vortexPointRefused (game, u, s, point) {
  if (!s || s.category !== 'Magical Vortex' || !point) return null
  const ok = vortexPointOk(game, u, s, point)
  if (ok.ok) return null
  say(game, 'bad', `${u.name} cannot cast ${s.name} there: ${ok.reason}.`)
  return { cast: false, refused: 'vortex-point', reason: ok.reason }
}
export function spellTargets (game, u, s, { anywhere = false, variant = undefined } = {}) {
  // WAP Rulebook p.22: a boosted version has its own range. `variant` = the chosen version's index (null = base); left undefined (the version
  // is not chosen yet) every version's targets are allowed. A 'Self' spell whose boosted version has a range (Earth Blood, p.91: one unit within
  // 12") targets the Wizard's own unit or, boosted, a friendly unit within that range.
  const vs = variant === undefined ? s.variants || [] : variant === null ? [] : [s.variants?.[variant]].filter(Boolean)
  const base = variant === undefined || variant === null ? s : null
  const reaches = [...(base ? [base.range] : []), ...vs.map(v => v.range || s.range)]
  const selfOnly = reaches.every(r => /self/i.test(r))
  if (selfOnly) return [hostOf(game, u) || u]
  if (/self/i.test(s.range) && reaches.some(r => /self/i.test(r))) { const wide = spellTargets(game, u, { ...s, range: vs.map(v => v.range).filter(r => !/self/i.test(r))[0] || s.range, variants: null }, { anywhere }); return [...new Set([hostOf(game, u) || u, ...wide])] }
  const s0 = s
  s = { ...s, range: reaches.filter(r => !/self/i.test(r)).sort((a, b) => baseRange({ range: b }) - baseRange({ range: a }))[0] || s.range }
  // magic-item__idol-of-brawn.md: +3" to the range of all the bearer's spells
  const range = baseRange(s) + (itemFlag(u, 'spellRange', { personal: true }) || 0) + (u.wizard?.rangeBonus || 0)
  const tr = typeRules(s.spellType) // WAP p.21: targeting by spell type
  const friendly = tr ? tr.target === 'friend' : (s.category === 'Enchantment' || s.category === 'Conveyance')
  const caster = hostOf(game, u) || u
  // the spells' own exceptions: Vindictive Glare may target an engaged unit (spell__vindictive-glare.md);
  // Hand of Cunning only friendly characters, engaged or with a unit (spell__hand-of-cunning-or-brawn.md)
  // (spell__skitterleap.md: friendly infantry characters, even engaged)
  // (spell__apotheosis.md: friendly infantry or cavalry characters, even engaged)
  // (spell__curse-of-bullfather.md: an enemy character, even one with a unit or engaged)
  const charactersOnly = s.slug === 'hand-of-cunning-or-brawn' || s.slug === 'skitterleap' || s.slug === 'apotheosis' || s.slug === 'curse-of-bullfather'
  // (spell__sapping-blight.md may target an enemy unit engaged in combat)
  // (spell__accursed-mirror.md, great-bastion.md: may target an engaged unit)
  const allowEngaged = !!tr?.engagedTarget || s.slug === 'accursed-mirror' || s.slug === 'great-bastion' || s.slug === 'curse-of-bullfather' || s.slug === 'vindictive-glare' || s.slug === 'sapping-blight' || s.slug === 'fury-of-murder' || charactersOnly
  // WAP spells that take one model, "even a character in a unit": characters inside units can be picked, and only a single model
  const oneModel = /curse-of-the-lady|doom-of-dol|forgefathers-unmaking|big-war[ -]cry-eadbutt|ice-death-frost|nikkit-nikkit/.test(s.id || '')
  const pool = charactersOnly ? game.units.filter(c => c.placed && !c.status.removed && !isDead(c) && (c.troopType || []).includes('Character'))
    : oneModel ? game.units.filter(c => c.placed && !c.status.removed && !isDead(c) && (/nikkit/.test(s.id) ? (c.troopType || []).includes('Character') : alive(c).length === 1)) : onTable(game)
  const closestEnemy = onTable(game).filter(t => t.side !== u.side && !t.status.engaged).sort((a, b) => distanceBetween(caster, a) - distanceBetween(caster, b))[0]
  return pool.filter(t => {
    if (friendly ? t.side !== u.side : t.side === u.side) return false
    // WAP Cathay p.4 (Cloak of Jet): no enemy spells can target the unit
    if (t.side !== u.side && spellFlagOn(game, t, 'no-enemy-spells')) return false
    if (!tr && s.category === 'Assailment') return !!caster.engagedWith?.[t.id]
    if (t.status.engaged && !allowEngaged && !oneModel) return false
    // tow: special-rules__protect-da-boss.md: not while within 3" of his Trolls, unless the closest target
    if (!friendly && protectedBoss(game, t, closestEnemy)) return false
    // tow: special-rules__stand-back-chief.md (dwarfs.js)
    if (!friendly && standsBack(game, t)) return false
    // tow: special-rules__targeting-weapon-teams.md: nor by enemy spells (ratmen.js)
    if (!friendly && t !== closestEnemy && screenedTeam(game, t, distanceBetween)) return false
    // magic-item__mantle-of-drifting-shadow.md: not targeted by spells from more than 6" away
    if (!friendly && itemFlag(t, 'farShotImmune', { personal: true }) && distanceBetween(caster, t) > 6) return false
    if (charactersOnly && t === u) return true
    // tow: spell__forest-walker.md: only a friendly Wood Elf character completely within a woodland terrain feature
    if (s.slug === 'forest-walker' && !((t.troopType || []).includes('Character') && shareInWoods(game, t) >= 1)) return false
    if (anywhere) return true
    if (distanceBetween(caster, t) > range) return false
    // vision arc: the front arc of the Wizard (or its unit)
    if (tr && !tr.arc) return true
    return t === caster || (inVision(caster, t) && (!tr?.los || canSee(game, caster, t)))
  })
}
function inVision (u, t) {
  const f = { x: Math.cos(u.facing), y: Math.sin(u.facing) }
  const r = { x: -f.y, y: f.x }
  const [fl, fr] = corners(u)
  return corners(t).concat([centre(t)]).some(p => {
    const a = (p.x - fl.x) * f.x + (p.y - fl.y) * f.y
    return a >= 0 && ((p.x - fl.x) * r.x + (p.y - fl.y) * r.y) >= -a && ((p.x - fr.x) * r.x + (p.y - fr.y) * r.y) <= ((p.x - fr.x) * f.x + (p.y - fr.y) * f.y)
  })
}

// ---- WAP casting core (WAP Rulebook p.19-24; the dice maths is in winds.js) ----
// WAP Rulebook p.92 (Transformation of Kadon): a Wizard transformed into a monster cannot channel (the effect record is stamped on it by spellEffects.js)
const transformed = (game, w) => (game.effects || []).some(e => e.kind === 'transform' && (e.casterId === w.id || e.unitId === w.id))
const sideWizards = (game, side) => game.units.filter(w => w.side === side && w.placed && !w.status.removed && !isDead(w) && !w.status.fleeing && wizardLevel(w) > 0 && !transformed(game, w))

// WAP Rulebook p.20: roll the Winds of Magic, fill the power and dispel pools, then channel. Called when the Magic phase starts.
export function startMagicPhase (game) {
  // spells that last until the start of the caster's next Magic phase end now (WAP Rulebook p.90-94)
  expireMagicEffects(game, game.active)
  startOfMagicEffects(game) // the Comet counts down; spells whose caster or target is gone end (WAP Rulebook p.24, p.92)
  const rolled = rollWinds(game.rng, game.points || 2000)
  const m = game.magic = { round: game.round, active: game.active, power: rolled.power, dispel: rolled.dispel, windsDice: rolled.dice }
  // WAP Rulebook p.20 (The Dispel Pool): the highest half of the dice rolled (2D6: the higher die)
  const keep = rolled.dice.length / 2
  const kept = [...rolled.dice].sort((a, b) => b - a).slice(0, keep)
  const which = keep === 1 ? `the higher of the two dice: ${kept[0]}` : `the highest ${keep} of the ${rolled.dice.length} dice: ${kept.join('+')}`
  say(game, 'roll', `Winds of Magic: ${rolled.dice.join('+')} = power pool ${rolled.power}; dispel pool ${rolled.dispel} (${which}, p.20).`)
  // WAP Rulebook p.78 (Elven Waystone): a Wizard within 6" adds +1 to each of its channelling dice. One call per Wizard rolls the
  // same dice in the same order as one call for all the levels, so a battle without a Waystone replays as before.
  const cl = sideWizards(game, game.active).reduce((a, w) => a + wizardLevel(w), 0)
  if (cl) { const c = { dice: [], extra: 0 }; for (const w of sideWizards(game, game.active)) { const r = channelPower(game.rng, wizardLevel(w)); const b = (Number(itemFlag(w, 'channelPlus', { personal: true })) || 0) + channelBonus(game, w) + itemSum(w, 'channelBonus') + armyHooks.channelRoll(game, w, {}); if (itemFlag(w, 'rerollChannel', { personal: true })) { const miss = r.dice.map((d, i) => i).filter(i => r.dice[i] + b < 5); const again = rollDice(game.rng, miss.length); miss.forEach((i, k) => { r.dice[i] = again[k] }); if (miss.length) say(game, 'roll', `${w.name}: ${miss.length} failed Channelling ${miss.length === 1 ? 'die' : 'dice'} re-rolled (${itemName(itemWith(w, 'rerollChannel'))}): ${again.join(', ')}.`) } /* the Babbling Wand, WAP Orcs & Goblins */ c.dice.push(...r.dice); c.extra += r.dice.filter(d => d + b >= 5).length + armyHooks.channel(game, w, { kind: 'power' }) } m.power += c.extra; say(game, 'roll', `Channelling power (a D6 per Wizard level, 5+): ${c.dice.join(', ')} — ${c.extra} extra power dice (pool ${m.power}).`) }
  const dl = sideWizards(game, 1 - game.active).reduce((a, w) => a + wizardLevel(w), 0)
  if (dl) { const c = channelDispel(game.rng, dl); c.extra += sideWizards(game, 1 - game.active).reduce((a, w) => a + armyHooks.channel(game, w, { kind: 'dispel' }), 0); m.dispel += c.extra; say(game, 'roll', `Channelling dispel (a D6 per Wizard level, 6s): ${c.dice.join(', ')} — ${c.extra} extra dispel dice (pool ${m.dispel}).`) }
  // per-army extra dice in the pools (armies/index.js magicPool: Empire Locus of Sky / Locus of Light)
  // dice an item stored at the end of the last Magic phase (storeMagicDice below): to its side's power pool if that side is
  // casting, else to its dispel pool (Wizzbang the Power Cave Beast, WAP O&G p.70; the Staff of Deathlord, WAP Desert Dead p.35: lost if
  // its bearer has fallen)
  for (const c of game.units.filter(c => c.status?.storedDice)) {
    const k = c.status.storedDice; c.status.storedDice = 0
    if (c.status.removed || isDead(c)) { say(game, '', `${c.name} has fallen: the ${k} dice stored in ${itemName(c.status.storedFrom)} are lost.`); continue }
    if (c.side === game.active) m.power += k; else m.dispel += k
    say(game, '', `${c.name}: ${itemName(c.status.storedFrom)} adds ${k} stored dice to the ${c.side === game.active ? 'power' : 'dispel'} pool.`)
  }
  m.power += armyHooks.magicPool(game, null, { kind: 'power', side: game.active })
  // (flag powerPoolD3: D3 more Power dice each of its Magic phases — the Celestial Robe, WAP Cathay)
  for (const c of game.units.filter(x => x.side === game.active && x.placed && !x.status.removed && itemFlag(x, 'powerPoolD3', { personal: true }))) { const k = d3(game.rng); m.power += k; say(game, 'roll', `${c.name}: ${itemName(itemWith(c, 'powerPoolD3'))} adds D3 = ${k} Power dice.`) }
  m.dispel += armyHooks.magicPool(game, null, { kind: 'dispel', side: 1 - game.active })
  // items of the defending side: +N dice in its Dispel pool (flag dispelPoolDice: the Amulet of First City, WAP Lizardmen); one Power
  // Dice taken from the enemy pool into its Dispel pool (flag stealPowerDie: the Fleur-de-lys Banner, WAP Knightland)
  for (const c of (game.units || []).filter(x => x.side !== game.active && x.placed && !x.status.removed && x.models?.some(q => q.wounds > 0))) {
    const add = Number(itemFlag(c, 'dispelPoolDice')) || 0
    if (add) { m.dispel += add; say(game, '', `${c.name}: ${itemName(itemWith(c, 'dispelPoolDice'))} adds ${add} dice to the Dispel pool (pool ${m.dispel}).`) }
    if (itemFlag(c, 'stealPowerDie') && m.power > 0) { m.power -= 1; m.dispel += 1; say(game, '', `${c.name}: ${itemName(itemWith(c, 'stealPowerDie'))} takes one Power Dice into the Dispel pool (power ${m.power}, dispel ${m.dispel}).`) }
  }
  // WAP Rulebook p.78 (Sorcerous Portal): after the dice are generated and before spells are cast, it belches out a spell (the
  // roll is logged and kept in game.magic.portal; casting it on the nearest unit is not done yet)
  for (const f of game.terrain || []) if (f.feature === 'sorcerous-portal') (m.portal = m.portal || []).push(portalSpell(game))
  return m
}
const ensureMagic = game => (game.magic && game.magic.round === game.round && game.magic.active === game.active) ? game.magic : startMagicPhase(game)

// Choose a number of dice from lo..hi (asks the player of `side`; with no asker, a sensible number for `need`).
async function chooseDice (ask, side, prompt, lo, hi, auto) {
  if (hi <= lo) return lo
  if (!ask) return Math.max(lo, Math.min(hi, auto))
  return ask(prompt, Array.from({ length: hi - lo + 1 }, (_, i) => [`${lo + i} dice`, lo + i]), { side })
}
const autoDice = (need, bonus) => Math.ceil(Math.max(1, need - bonus) / 3.5) + 1

export async function castSpell (game, u, slug, target, ask, effects, opts = {}) {
  return castSpellInner(game, u, slug, target, ask, effects, opts)
}
async function castSpellInner (game, u, slug, target, ask, effects, { free = false, dice: want = null, variant = undefined, point = null, direction = null } = {}) {
  const s = spellOf(slug)
  const w = u.wizard
  if (target && !target.models && typeof target.x === 'number') { point = target; target = null } // a point on the table, not a unit
  // a vortex point is checked here, whoever gave it (the screen, a replay, the other copy online): not behind the
  // caster, not on or touching friends (WAP Rulebook p.21). A bad one is refused before anything is spent or rolled.
  const badPoint = vortexPointRefused(game, u, s, point)
  if (badPoint) return badPoint
  // (spells that hide or guard their target, rules/armySpells.js)
  if (target?.id && target.side !== u.side) { const why = spellShield(game, u, target); if (why) { say(game, 'bad', `${why}.`); return { cast: false, refused: 'shielded' } } }
  // (the Cloak of Shadows: its wearer is found only within 12", on a 4+)
  if (target?.id && target.side !== u.side && !cloakRoll(game, u, target, 'cast at')) return { cast: false, refused: 'cloak' }
  const m = ensureMagic(game)
  // WAP Rulebook p.24 (Remains In Play): the same remains-in-play spell cannot be cast again while it is in play;
  // p.24 (Duplicate Spells): a unit is never targeted by the same remains-in-play / multi-turn spell twice in a Magic phase
  if (s.remainsInPlay || s.remains) {
    const live = (game.effects || []).find(x => x.spellId === s.id && x.casterId === u.id && x.remains)
    if (live) { say(game, 'bad', `${u.name} cannot cast ${s.name} again while it is still in play (WAP Rulebook p.24).`); return { cast: false, refused: 'in-play' } }
  }
  if (target?.id && (s.remainsInPlay || s.remains || s.effect?.duration === 'next-magic-phase') && (m.targeted || []).includes(`${s.id}:${target.id}`)) { say(game, 'bad', `${target.name} was already targeted by ${s.name} this Magic phase (WAP Rulebook p.24).`); return { cast: false, refused: 'duplicate' } }
  // WAP Rulebook p.21: a Wizard can attempt each spell only once per turn
  if (!free) { w.attempts++; w.castThisTurn.push(slug) }
  // WAP Rulebook p.21 (Choose Number of Power Dice): at least 1 die from the pool, at most Wizard level + 2
  const hi = Math.min(maxCastDice(w.level) + armyHooks.castDiceMax(game, u, { spell: s }), m.power)
  if (hi < 1) { say(game, 'bad', `${u.name} cannot cast ${s.name}: the power pool is empty.`); return { cast: false } }
  // WAP Rulebook p.22 (boosted spells): the player picks the base or a boosted version; the boosted one has its own casting value.
  // `variant` is an index into the spell's variants (null = base); undefined asks the player when the spell has a boosted version.
  let variantIndex = variant ?? null
  if (variant === undefined && ask && s.variants?.length) {
    variantIndex = await ask(`${u.name} casts ${s.name}: base (${s.castingValue}+) or boosted?`, [[`Base (${s.castingValue}+)`, null], ...s.variants.map((v, i) => [`Boosted (${v.castingValue}+${v.range ? ', ' + v.range : ''})`, i])], { side: u.side })
  }
  const chosen = withVariant(s, variantIndex)
  // lore attributes and items that change the casting value of this cast (WAP Rulebook p.90, p.91)
  const needValue = castingValueAdjust(LORES[s.lore], target, chosen.castingValue ?? s.castingValue)
  if (needValue !== (chosen.castingValue ?? s.castingValue)) say(game, '', `${s.name}: casting value ${chosen.castingValue ?? s.castingValue} becomes ${needValue} (${LORES[s.lore]?.attribute?.name}).`)
  // WAP Rulebook p.22: level / 2 rounded up, at most +5; WAP Rulebook p.97 Wand of Jet: +1 to casting attempts
  const bonus = cappedBonus(w.level) + itemSum(u, 'castBonus') + armyHooks.castModifier(game, u, { spell: s }) + armyHooks.castPenalty(game, u, { spell: s, caster: u }) - obsidianNear(game, u) + Math.min(3, u.status.bloodShard || 0) + (u.status.spiteBonus || 0) + volatileBonus(game, u) + (u.status.bloodgruel ? 1 : 0) + (itemFlag(u, 'forestCastBonus', { personal: true }) && nearForest(game, u, 6) ? 1 : 0) // (the Blood Shard, WAP Frostland p.42; the Daemonspite Crucible, WAP Chaos Dwarfs p.40: combat.js counts them)
  // (a spell cast with no dice: the Celestial Robe, WAP Cathay; the Verse of Flame Eternal once a Magic phase)
  const flame = u.status.verse === 'flame' && u.status.flameUsed !== `${game.round}:${game.active}` && ask && await ask(`${u.name}: cast ${s.name} with the Verse of Flame Eternal (no Power dice)?`, [['Yes', true], ['No', false]], { side: u.side })
  const auto = u.status.autoCast === `${game.round}:${game.active}` || flame // (the Robe's free cast lasts its own phase)
  if (auto) {
    delete u.status.autoCast
    if (flame) u.status.flameUsed = `${game.round}:${game.active}`
    say(game, 'good', `${u.name} casts ${s.name}${target?.name ? ` at ${target.name}` : ''} automatically, with no dice.`)
    if (target?.id) (m.targeted = m.targeted || []).push(`${s.id}:${target.id}`)
    m.lastCastDice = 0
    // (always the spell's lowest version)
    return finishCast(game, u, s, target, flame ? 5 : s.castingValue, false, ask, effects, { variantIndex: null, point, direction })
  }
  const n = want || await chooseDice(ask, u.side, `${u.name} casts ${s.name} (casting value ${needValue}, +${bonus} bonus). How many power dice (pool ${m.power})?`, 1, hi, autoDice(needValue, bonus))
  m.power -= n
  // an item giving free power dice to one spell a turn (flag freeCastDice: the Fire-stone of Agni, WAP Empire, +2; the Staff of
  // Cyeos, WAP High Elves, +1): its player says which spell
  const fd = Number(itemFlag(u, 'freeCastDice', { personal: true })) || 0
  const fdKey = `${game.round}:${game.active}`
  let itemFree = 0
  if (fd && u.status.freeCastTurn !== fdKey && ask && await ask(`${u.name}: use ${itemName(itemWith(u, 'freeCastDice'))} for ${s.name} (+${fd} free power dice, once a turn)?`, [['Yes', true], ['No', false]], { side: u.side })) { itemFree = fd; u.status.freeCastTurn = fdKey; say(game, '', `${u.name} uses ${itemName(itemWith(u, 'freeCastDice'))}: +${fd} free power dice.`) }
  const freeDice = Math.max(0, armyHooks.powerDieFree(game, u, { spell: s })) + itemFree // registry 'powerDieFree' hook (Reckless): extra casting dice that cost nothing from the pool
  const gear = castExtra(game, u, s)
  if (gear.fail) return { cast: false }
  takeBloodgruel(u) // (counted in `bonus` above; spent only now that dice are rolled, not on a free automatic cast)
  let r = castRoll(game.rng, { n: n + freeDice + gear.dice, bonus, need: needValue })
  r = castAdjust(game, u, r, gear, needValue)
  // (a Rat Daemon re-rolls a failed attempt at its own spell, WAP Ratmen)
  const own = itemFlag(u, 'castRerollSpell', { personal: true })
  if (!r.success && !r.notEnough && own && new RegExp(own, 'i').test(s.name)) { say(game, 'roll', `${u.name}: ${r.total} fails ${s.name}; it re-rolls the attempt.`); r = castRoll(game.rng, { n: n + freeDice + gear.dice, bonus: bonus, need: needValue }) }
  // registry 'castReroll' hook (Spider Venom): one casting die, the lowest, of a failed cast is re-rolled
  if (!r.success && !r.notEnough && r.dice.length && armyHooks.castReroll(game, u, { spell: s, total: r.total, need: needValue })) {
    const lo = Math.min(...r.dice); const nd = d6(game.rng); r.dice[r.dice.indexOf(lo)] = nd; r.total += nd - lo; r.success = r.total >= needValue
    say(game, 'roll', `Army rule re-roll: casting die ${lo} becomes ${nd}; total ${r.total}.`)
  }
  // WAP Rulebook p.92 (Focus of Will): Leadership test before the roll, +1 / -1 to the casting result
  const adj = preCastAdjust(game, u, LORES[s.lore])
  if (adj) { r.total += adj; r.success = !r.notEnough && r.total >= needValue }
  // WAP Rulebook p.92 (Fate Manipulation): a re-roll token re-rolls one casting die of a failed cast (the lowest, if a better roll could win it)
  if (!r.success && !r.notEnough && m.rerollsBy?.[u.id] > 0 && r.dice.length && needValue - r.total <= 5) {
    const lo = Math.min(...r.dice); const nd = d6(game.rng); const i = r.dice.indexOf(lo)
    m.rerollsBy[u.id]--; r.dice[i] = nd; r.total += nd - lo; r.success = r.total >= needValue
    say(game, 'roll', `Fate Manipulation (WAP Rulebook p.92): re-rolls a casting die ${lo} to ${nd}; total ${r.total}.`)
  }
  // (flag rerollCastOnce: once a Magic phase, right after rolling, even a miscast, all the casting dice re-rolled — the Lich
  // Staff, WAP Desert Dead p.34; its player says whether)
  const pk = `${m.round}:${m.active}`
  if (itemFlag(u, 'rerollCastOnce', { personal: true }) && u.status.licheUsed !== pk && (!r.success || r.miscast) && ask && await ask(`${u.name}: ${r.dice.join('+')} = ${r.total}${r.miscast ? ', a MISCAST' : ''} (needs ${needValue}). Re-roll all the casting dice with ${itemName(itemWith(u, 'rerollCastOnce'))} (once a Magic phase)?`, [['Re-roll', true], ['Keep', false]], { side: u.side })) {
    u.status.licheUsed = pk
    const was = r.dice.join('+'); r = castRoll(game.rng, { n: n + freeDice, bonus, need: needValue }); if (adj) { r.total += adj; r.success = !r.notEnough && r.total >= needValue }
    say(game, 'roll', `${itemName(itemWith(u, 'rerollCastOnce'))}: the casting dice ${was} re-rolled — ${r.dice.join('+')}${r.free.length ? ` + free ${r.free.join('+')}` : ''}, total ${r.total}.`)
  }
  // (flag bonusDieFailed: once a Magic phase, one more dice added to a failed casting attempt; it counts for Ultimate Power and
  // Miscast as normal — the Circlet of Iron, WAP Dark Elves p.37; its player says whether)
  if (!r.success && !r.notEnough && itemFlag(u, 'bonusDieFailed', { personal: true }) && u.status.circletUsed !== pk && ask && await ask(`${u.name}: the cast failed (${r.total}, needs ${needValue}). Add a bonus dice with ${itemName(itemWith(u, 'bonusDieFailed'))} (once a Magic phase)?`, [['Add a dice', true], ['No', false]], { side: u.side })) {
    u.status.circletUsed = pk
    const nd = d6(game.rng); const extra = nd === 6 ? [d6(game.rng)] : [] // (WAP Rulebook p.22, Ultimate Power: a 6 adds a free dice)
    r.dice.push(nd); r.free.push(...extra); r.total += nd + extra.reduce((a, b) => a + b, 0); r.diceUsed += 1 + extra.length
    r.miscast = [...r.dice, ...r.free].filter(d => d === 1).length >= 2; r.success = r.total >= needValue
    say(game, 'roll', `${itemName(itemWith(u, 'bonusDieFailed'))}: a bonus dice ${nd}${extra.length ? ` and a free dice ${extra[0]} (Ultimate Power)` : ''} — total ${r.total}${r.miscast ? ', a MISCAST' : ''}.`)
  }
  // WAP High Elves p.4 (Fortune is Fickle): a double on the casting dice is a Miscast while the hex is on the caster's unit
  if (!r.miscast && (game.effects || []).some(x => x.kind === 'flag' && x.flag === 'fortune-is-fickle' && x.unitId === u.id) && new Set(r.dice).size < r.dice.length) { r.miscast = true; say(game, 'bad', `Fortune is Fickle: ${r.dice.join('+')} is a double — a Miscast.`) }
  const head = `${u.name} casts ${s.name}${target?.name ? ` at ${target.name}` : ''}: ${n} power dice ${r.dice.join('+')}${r.free.length ? ` + ${r.free.length} free dice from 6s (${r.free.join('+')})` : ''} + ${r.bonus} bonus = ${r.total}, needs ${needValue}${variantIndex != null ? ' (boosted)' : ''}`
  leechloam(game, u, s, r.success)
  bloodForestCast(game, u, target) // WAP Rulebook p.75 (Blood Forest): cast by or at a model in it
  // WAP Rulebook p.22 (Not Enough Power / Broken Concentration)
  if (r.brokenConcentration) { w.noMoreThisTurn = true; say(game, 'roll', `${head} — natural total ${r.natural} is under 3: FAILED and concentration broken (no more spells this phase).`) } else say(game, 'roll', `${head} — ${r.success ? 'CAST' : 'not cast'}.`)
  if (!r.success) await effects?.fizzleFx?.(u, s)
  let out = { cast: false, result: r.total }
  m.lastCastDice = r.diceUsed // (the Lion's Shield's Magic Resistance: the dice used to cast, tryDispel)
  if (r.success) { afterCast(game, u); if (target?.id) (m.targeted = m.targeted || []).push(`${s.id}:${target.id}`); out = await finishCast(game, u, s, target, r.total, false, ask, effects, { variantIndex, point, direction, dice: [...r.dice, ...(r.free || [])] }) }
  // WAP Rulebook p.22: a miscast (two or more unmodified 1s) is rolled after the spell is resolved or dispelled
  const throne = r.miscast && throneOf(game, u)
  const ignored = throne ? d6(game.rng) : 0
  if (throne) say(game, 'roll', `Throne of Vines (WAP Rulebook p.91): D6 = ${ignored} — ${ignored >= (throne.miscastIgnore?.need || 4) ? 'the miscast is ignored' : 'the miscast stands'}.`)
  if (r.miscast && !(throne && ignored >= (throne.miscastIgnore?.need || 4))) {
    say(game, 'bad', `${u.name} rolled two or more 1s: MISCAST!`); await miscast(game, u, effects, ask, { diceUsed: r.diceUsed, spell: s })
    // (a Rune Caller's other head takes over after a miscast, WAP Northland p.25)
    if (itemFlag(u, 'shiftOnMiscast', { personal: true })) { u.status.head = (u.status.head || 'Betrayer') === 'Betrayer' ? 'Savage' : 'Betrayer'; say(game, 'bad', `${u.name}'s other head takes over: the ${u.status.head}.`) }
  }
  return out
}

// ---- Bound spells (WAP Rulebook p.24) ----

// ---- Bound spells ----
// tow: magic__bound-spells.md: a Bound spell (here from a magic item, items.js `bound`) is cast in
//   the usual manner, its Power Level added to the 2D6 Casting roll; no miscast, no perfect
//   invocation; it may be dispelled (with no risk of being outclassed); one Bound spell per model a
//   phase; it does not make the model a Wizard.
export function boundSpellsOf (u) {
  // (flag moreBounds: an item holding further Bound spells — the Well of Endless Dunes, WAP Araby)
  const more = (u.items || []).filter(id => itemLeft(u, id) > 0).flatMap(id => (ITEM_EFFECTS[id]?.flags?.moreBounds || []).map(b => ({ item: id, slug: b.spell, power: b.power, singleUse: false })))
  more.push(...(u.upgradeFlags?.moreBounds || []).map(b => ({ item: null, slug: b.spell, power: b.power, singleUse: false })))
  const out = (u.items || []).filter(id => ITEM_EFFECTS[id]?.bound && itemLeft(u, id) > 0).map(id => ({ item: id, slug: ITEM_EFFECTS[id].bound.spell, power: ITEM_EFFECTS[id].bound.power, singleUse: !!ITEM_EFFECTS[id].bound.singleUse }))
  out.push(...more)
  // tow: special-rules__strike-the-runes.md: the Rune Anvil's own Bound spells, Power Level 2
  // tow: special-rules__leering-spirit.md: Ruin Prophet's Leering Spirit casts Devolve as a Bound spell, Power Level 3 (here
  // cast from Ruin Prophet himself: the marker is not placed — a simplification)
  if (u.special?.has('Leering Spirit')) out.push({ item: null, slug: 'devolve', power: 3, singleUse: false })
  if (u.special?.has('Storm Call')) out.push({ item: null, slug: 'elder-storm-call', power: 1, singleUse: false })
  // tow: special-rules__deepwood-coven.md: the Sisters' one spell, Power Level 0-2 (woodelves.js)
  if (u.special?.has('Deepwood Coven') && u.covenSpell) out.push({ item: null, slug: u.covenSpell, power: covenPower(u), singleUse: false })
  // tow: special-rules__cursed-coven.md: the Doomfire Warlocks' spell, Power Level 0-2 (darkelves.js)
  // tow: special-rules__vortex-of-souls.md: a Casket of Souls' two Bound spells, Power Level 2
  if (u.special?.has('Vortex of Souls')) for (const slug of ['light-of-death', 'light-of-protection']) out.push({ item: null, slug, power: 2, singleUse: false })
  if (u.special?.has('Cursed Coven') && u.covenSpell) out.push({ item: null, slug: u.covenSpell, power: cursedCovenPower(u, unitStrength), singleUse: false })
  if (u.special?.has('Strike the Runes')) for (const slug of ['rune-of-oath-and-steel', 'rune-of-hearth-and-home', 'rune-of-haste-and-urgency', 'rune-of-wrath-and-ruin']) out.push({ item: null, slug, power: 2, singleUse: false })
  return out
}
const phaseKey = game => `${game.round}:${game.active}:${game.sub}`
export function boundCastable (game, u) {
  if (u.status.removed || isDead(u) || u.status.fleeing || u.status.stupid) return []
  if ((u.status.boundCast || []).includes(`${phaseKey(game)}:*`)) return [] // WAP p.24: innate bound miscast
  // WAP p.24: bound spells work even when concentration is broken
  const engaged = u.status.engaged || (hostOf(game, u)?.status.engaged)
  return boundSpellsOf(u).filter(b => {
    const s = spellOf(b.slug)
    if (!s || castPhase(s) !== game.sub) return false
    if ((u.status.boundCast || []).includes(`${phaseKey(game)}:${b.slug}`)) return false
    if ((u.wizard?.stolen || []).includes(b.slug)) return false // (Spell Thief)
    const tr = typeRules(s.spellType) // WAP p.21: a type may bar casting while engaged (as castable above)
    if (tr ? (engaged && !tr.casterEngaged) : s.spellType ? false : (engaged && s.category !== 'Assailment' && !/self/i.test(s.range))) return false
    return true
  })
}
export async function castBound (game, u, b, target, ask, effects, { again = false } = {}) {
  const s = spellOf(b.slug)
  // (a bound vortex is checked as a Wizard's own is: castSpellInner)
  const badPoint = vortexPointRefused(game, u, s, target && !target.models && typeof target.x === 'number' ? target : null)
  if (badPoint) return badPoint
  u.boundPower = b.power
  const m = ensureMagic(game)
  u.status.boundCast = [...(u.status.boundCast || []).filter(k => k.startsWith(phaseKey(game))), `${phaseKey(game)}:${b.slug}`]
  if (b.singleUse && !again) spendItem(u, b.item)
  const fromItem = !!b.item
  const lim = boundDiceLimits(fromItem)
  if (m.power < lim.min) { say(game, 'bad', `${u.name} cannot cast ${s.name}: the power pool is empty.`); return { cast: false } }
  // WAP Rulebook p.24: at least one pool die, at most three dice counting the free die an item gives
  const n = await chooseDice(ask, u.side, `${u.name}'s bound ${s.name} (power level ${b.power}): how many power dice (pool ${m.power})?`, 1, Math.min(lim.maxPool, m.power), Math.ceil(b.power / 3.5))
  m.power -= n
  const r = boundRoll(game.rng, { n, fromItem, powerLevel: b.power })
  const head = `${u.name} casts bound ${s.name}: ${r.dice.join('+')}${r.free.length ? ` + free ${r.free.join('+')}` : ''} = ${r.total}, needs power level ${b.power}${fromItem ? ' (+1 free die from the item)' : ''}`
  say(game, 'roll', `${head} — ${r.success ? 'CAST' : 'not cast'}.`)
  let out = { cast: false, result: r.total }
  if (!r.success) await effects?.fizzleFx?.(u, s)
  if (r.success) out = await finishCast(game, u, s, target, r.total, false, ask, effects, { dice: [...r.dice, ...(r.free || [])] })
  // "Roll a D6 each time the Staff has been used. On a roll of a 1, the staff can no longer be used" (bound.breaksOn1:
  // the Staff of Retribution, WAP Amazons p.27)
  if (b.item && ITEM_EFFECTS[b.item]?.bound?.breaksOn1 && itemLeft(u, b.item) > 0) { const d = d6(game.rng); say(game, 'roll', `${itemName(b.item)}: D6 after use = ${d}${d === 1 ? ' — it can no longer be used' : ''}.`); if (d === 1) spendItem(u, b.item) }
  if (r.miscast) {
    // WAP Rulebook p.24: an item crumbles; an innate bound spell just cannot cast more bound spells this phase
    const bm = boundMiscast(fromItem)
    if (bm.item) { if (b.item) spendItem(u, b.item); say(game, 'bad', `${u.name}'s bound spell miscasts: the item crumbles to dust.`) } else { u.status.boundCast = [...(u.status.boundCast || []), `${phaseKey(game)}:*`]; say(game, 'bad', `${u.name}'s innate bound spell miscasts: no more bound spells this phase.`) }
  }
  return out
}

async function finishCast (game, u, s, target, result, perfect, ask, effects, ctx = {}) {
  target = await spellAttraction(game, u, s, target, ask)
  // WAP Rulebook p.92 (Comet of Casandora): once cast it cannot be dispelled
  // items of the TARGET against spells cast at it or its unit (the bearer or a character with it):
  //   autoDispel N: on an N+ the spell is dispelled before any attempt (the Amulet of the Great Toad, WAP Amazons, 4+)
  //   castAtBacklash: the caster suffers D3 Strength 4 hits (the Tabard of Kings, WAP Knightland)
  //   dispelBacklash: a spell its bearer dispels: the caster's unit suffers D6 magical Strength 6 hits (the Supreme
  //   Spellshield, WAP Dark Elves)
  const guards = target?.id && target.side !== u.side ? [target, ...(target.joined || []), hostOf(game, target)].filter(Boolean) : []
  const flagOf = f => guards.map(c => [c, itemFlag(c, f, { personal: true })]).find(([, v]) => v)
  const ad = flagOf('autoDispel')
  if (ad && !s.effect?.undispellable) {
    const r = d6(game.rng)
    say(game, 'roll', `${ad[0].name}'s ${itemName(itemWith(ad[0], 'autoDispel'))}: D6 = ${r}, needs ${ad[1]}+ — ${r >= ad[1] ? `${s.name} is dispelled` : 'no effect'}.`)
    if (r >= ad[1]) return { cast: false, dispelled: true, result }
  }
  game.lastDispeller = null
  game.spellAsk = ask // (for the choices a spell's own effect asks: rules/gearMagic.js)
  const d = s.effect?.undispellable ? false : await tryDispel(game, u, s, result, ask, effects, { target })
  if (d) {
    // (the table shows the spell gathering at its caster and the dispel breaking it, view/spellFx.js dispel; nothing in node tests)
    await effects.dispelFx?.(u, s, target || ctx.point || null, game.lastDispeller)
    const sh = game.lastDispeller && itemFlag(game.lastDispeller, 'dispelBacklash', { personal: true }) && guards.includes(game.lastDispeller) ? game.lastDispeller : null
    if (sh) { const n = d6(game.rng); say(game, 'roll', `${sh.name}'s ${itemName(itemWith(sh, 'dispelBacklash'))}: ${u.name}'s unit suffers D6 = ${n} magical Strength 6 hits.`); spellHits(game, hostOf(game, u) || u, n, 6, 0, { label: `${itemName(itemWith(sh, 'dispelBacklash'))}: ` }) }
    const back = await onGearDispel(game, u, s, game.lastDispeller, guards, ask)
    if (back.castBack && s.effect) {
      const at = hostOf(game, u) || u
      const stopped = await tryDispel(game, back.castBack, s, s.castingValue, ask, effects, { target: at, fromPower: true, side: u.side })
      if (!stopped) await executeSpell(game, back.castBack, s, at, { targetUnit: at })
    }
    return { cast: false, dispelled: true, result }
  }
  // (castAtBacklash: an enemy spell at the bearer or its unit that is successfully cast — not dispelled — inflicts D3
  // Strength 4 hits on the Wizard who cast it: the Tabard of Kings, WAP Knightland)
  const tab = flagOf('castAtBacklash')
  if (tab) { const n = d3(game.rng); say(game, 'roll', `${tab[0].name}'s ${itemName(itemWith(tab[0], 'castAtBacklash'))}: ${u.name} suffers D3 = ${n} Strength 4 hits.`); spellHits(game, u, n, 4, 0, { label: `${itemName(itemWith(tab[0], 'castAtBacklash'))}: ` }) }
  // WAP lore spells carry structured effects: run them with the one interpreter, then the lore attribute (p.90-94)
  if (s.effect) {
    // (the spell's kind and caster, while it is worked out, for the wards and items against some kinds of spell:
    // spells.js spellHits — Spellshield, the Hagtree Fetish, Loremaster's Cloak, the Jet Pendant, the Quickening Storm;
    // the category comes from the spell type, data/wap/lores.js)
    game.spellCategory = s.category || null; game.spellCaster = u; game.spellFor = s
    // the table draws it first and it is worked out as it strikes (view/spellFx.js through actions.js cast's castFx;
    // nothing in node tests). Before 2026-12-05 only the old resolver below drew, so no WAP lore spell was ever seen.
    await effects.castFx?.(u, s, target || ctx.point || null)
    let res
    try { res = await executeSpell(game, u, s, target, { result, variantIndex: ctx.variantIndex ?? null, point: ctx.point || null, direction: ctx.direction ?? undefined, targetUnit: target }) } finally { game.spellCategory = null; game.spellCaster = null; game.spellFor = null }
    onCastAttribute(game, u, LORES[s.lore], s, { unsaved: res?.unsavedWounds || 0, target, dice: ctx.dice || [] }) // (the casting dice: Spiteful Conjuration, the Lore of Change)
  } else await effects.resolve(game, u, s, target, { perfect: false, result, ask })
  return { cast: true, perfect: false, result }
}

// tow: magic-item__amulet-of-spell-attraction.md: once a turn, a friendly unit within the bearer's Command range
// targeted by a Magic Missile or Hex: the bearer may take a Leadership test and, passed, take the spell itself
async function spellAttraction (game, caster, s, target, ask) {
  if (!ask || !target?.id || target.side === caster.side || !['Magic Missile', 'Hex'].includes(s.category)) return target
  const key = `${game.round}:${game.active}`
  const bearers = game.units.filter(b => b.side === target.side && b.placed && !b.status.removed && !isDead(b) && (b.items || []).includes('amulet-of-spell-attraction') && b.status.attractTurn !== key && (b === target || hostOf(game, b) === target || distanceBetween(hostOf(game, b) || b, target) <= commandRange(b)))
  for (const b of bearers) {
    if (b === target) continue
    const go = await ask(`${sideName(game, b.side)}: ${s.name} targets ${target.name}. ${b.name} may test Leadership to draw it onto itself (Amulet of Spell Attraction, once a turn)?`, [['Test Leadership', true], ['No', false]], { side: b.side })
    if (!go) continue
    b.status.attractTurn = key
    const ld = Math.max(...b.models.filter(m => m.wounds > 0).map(m => m.profile.Ld ?? 0))
    const t = testLeadership(game.rng, ld)
    say(game, 'roll', `${b.name}: Amulet of Spell Attraction, Leadership test ${t.dice.join('+')} = ${t.total} against ${ld} — ${t.passed ? 'passed' : 'failed'}.`)
    if (!t.passed) continue
    const yes = await ask(`${b.name} may take ${s.name} itself instead of ${target.name}. Redirect it?`, [['Redirect it', true], ['Leave it', false]], { side: b.side })
    if (yes) { say(game, 'good', `${s.name} is drawn onto ${b.name} (Amulet of Spell Attraction).`); return b }
  }
  return target
}


// WAP Rulebook p.23 (Dispel): the other player picks a Wizard (any on the table, no range or sight; none left, the
// army dispels with no bonus), picks any number of dice from the dispel pool and needs to equal or beat the casting result.
// `fromPower`: Lost Concentration (p.22), the casting player dispels with power dice against the spell's basic value.
async function tryDispel (game, caster, s, result, ask, effects, { target = null, fromPower = false, side = 1 - caster.side } = {}) {
  const m = ensureMagic(game)
  const pool = () => fromPower ? m.power : m.dispel
  if (!fromPower) { const sc = await scrollDispel(game, caster, s, result, ask, side, dispelRoll); if (sc != null) { game.lastDispeller = null; if (sc) return true } }
  if (pool() < 1) return false
  const able = game.units.filter(w => w.side === side && canDispel(w) && !w.status.fleeing && w.placed && !dispelState(w).dispelBroken)
  let who = null
  if (ask) {
    const pick = await ask(`${sideName(game, side)}: dispel ${s.name}? Casting result ${result} (${pool()} ${fromPower ? 'power' : 'dispel'} dice left).`, [...able.map(w => [`Wizardly dispel with ${w.name}`, w]), ...(able.length ? [] : [['Army dispel (no Wizard)', 'army']]), ['No dispel', null]], { side })
    if (!pick) { say(game, '', `${game.sides[side].name} does not dispel.`); return false }
    who = pick === 'army' ? null : pick
  } else return false
  // WAP Rulebook p.43 (Magic Resistance): +X to dispel rolls against a spell that targets the model directly (not a template placed on it);
  // a joined character's Magic Resistance covers the whole unit
  game.lastDispeller = who
  // (flag dispelBonusVsTarget: +N to dispel spells cast at the bearer or its unit — the Amulet of Dark Fire, WAP Dark Elves, +5)
  const guardBonus = target?.id && target.side === side ? Math.max(0, ...[target, ...(target.joined || []), hostOf(game, target)].filter(Boolean).map(c => Number(itemFlag(c, 'dispelBonusVsTarget', { personal: true })) || 0)) : 0
  // (flag mrByCastDice: Magic Resistance equal to the dice used to cast the spell, at most 3 — the Lion's Shield, WAP Knightland
  // p.32; the better of it and the unit's own Magic Resistance)
  const lionMr = target?.id && target.side === side && [target, ...(target.joined || []), hostOf(game, target)].filter(Boolean).some(c => itemFlag(c, 'mrByCastDice', { personal: true })) ? Math.min(3, m.lastCastDice || 0) : 0
  m.lastCastDice = null // (read once: a later cast that does not set it gives no Magic Resistance from it)
  const ownMr = (target?.special && target.side === side ? magicResistanceDispelBonus([target, ...(target.joined || [])].flatMap(c => rulesOf(c)), { templatePlacedOnIt: ['Magical Vortex', 'Template'].includes(s.category) || !!s.template }) : 0)
  const mr = guardBonus + Math.max(lionMr, ownMr) + (who && who.status.mirror?.key === `${game.round}:${game.active}` && who.status.mirror.id === caster.id ? who.status.mirror.bonus : 0) // (Fay Enchantress's Mirror: commandItems.js)
  // WAP Rulebook p.97 Sceptre of Stability: +1 to dispelling attempts
  const bonus = (who ? halfLevel(who) + itemSum(who, 'dispelBonus') + armyHooks.dispelModifier(game, who, { spell: s }) + takeBloodgruel(who) : 0) + mr
  const n = await chooseDice(ask, side, `How many dice to dispel ${s.name} (need ${result}; +${bonus} bonus; pool ${pool()})?`, 1, pool(), Math.ceil((result - bonus) / 3.5) + 1)
  if (fromPower) m.power -= n; else m.dispel -= n
  let r = dispelRoll(game.rng, { n, bonus, need: result })
  // an item re-rolling a failed dispel (flag rerollDispel: true every time, the Wand of Wych Elm, WAP Wood Elves p.37;
  // 'phase' once a Magic phase, the Ejsgard Runes, WAP Northland): the same dice rolled again, none taken from the pool
  const rrDispel = who && !r.success && itemFlag(who, 'rerollDispel', { personal: true })
  if (rrDispel && (rrDispel !== 'phase' || dispelState(who).rerolledDispel !== m.round + ':' + m.active)) {
    if (rrDispel === 'phase') dispelState(who).rerolledDispel = m.round + ':' + m.active
    say(game, 'roll', `${who.name} dispels ${s.name}: ${r.dice.join('+')}${r.free.length ? ` + free ${r.free.join('+')}` : ''} + ${r.bonus} = ${r.total}, needs ${result} — failed; re-rolled (${itemName(itemWith(who, 'rerollDispel'))}).`)
    r = dispelRoll(game.rng, { n, bonus, need: result })
  }
  // (the Circlet of Iron on a failed dispel, once a Magic phase: one bonus dice, counting for Ultimate Power — WAP Dark Elves p.37)
  if (who && !r.success && !r.notEnough && itemFlag(who, 'bonusDieFailed', { personal: true }) && who.status.circletUsed !== `${m.round}:${m.active}` && ask && await ask(`${who.name}: the dispel failed (${r.total}, needs ${result}). Add a bonus dice with ${itemName(itemWith(who, 'bonusDieFailed'))} (once a Magic phase)?`, [['Add a dice', true], ['No', false]], { side })) {
    who.status.circletUsed = `${m.round}:${m.active}`
    const nd = d6(game.rng); const extra = nd === 6 ? [d6(game.rng)] : []
    r.dice.push(nd); r.free.push(...extra); r.total += nd + extra.reduce((a, b) => a + b, 0); r.success = r.total >= result
    say(game, 'roll', `${itemName(itemWith(who, 'bonusDieFailed'))}: a bonus dice ${nd}${extra.length ? ` and a free dice ${extra[0]}` : ''} — total ${r.total}.`)
  }
  say(game, 'roll', `${who ? who.name : 'The army'} dispels ${s.name}: ${n} dice ${r.dice.join('+')}${r.free.length ? ` + free ${r.free.join('+')}` : ''} + ${r.bonus} bonus = ${r.total}, needs ${result} — ${r.success ? 'DISPELLED' : r.notEnough ? 'natural total under 3: failed' : 'failed'}.`)
  if (r.brokenConcentration && who) { dispelState(who).dispelBroken = true; say(game, 'bad', `${who.name} breaks concentration and cannot dispel for the rest of the phase.`) }
  return r.success
}

// WAP Rulebook p.24 (Remains In Play Spells): a spell still in play can be dispelled at any point in a later Magic phase.
// The opposing player uses dispel dice; the caster's own side may use power dice as if they were dispel dice on its own
// turn. The number to beat is the spell's basic casting value (not the old result, not the boosted value).
export function remainsInPlay (game) { return (game.effects || []).filter(e => e.remains && !e.undispellable && spellOf(e.spellId)) }
export async function dispelRemaining (game, side, rec, ask, effects) {
  const s = spellOf(rec.spellId)
  if (!s || !rec.remains || rec.undispellable) return false
  const fromPower = side === game.active // on your own turn, power dice count as dispel dice
  const ok = await tryDispel(game, unitOfId(game, rec.casterId) || game.units[0], s, s.castingValue, ask, effects, { fromPower, side })
  if (ok) {
    for (const e of (game.effects || []).filter(e => e.spellId === rec.spellId && e.casterId === rec.casterId && e.remains)) if (e.revert) e.revert()
    game.effects = game.effects.filter(e => !(e.spellId === rec.spellId && e.casterId === rec.casterId && e.remains))
    say(game, 'good', `${s.name} is dispelled and ends (WAP Rulebook p.24).`)
  }
  return ok
}
// The caster may also end its own remains-in-play spell at the start of any Magic phase (WAP Rulebook p.24).
export function endRemaining (game, rec) {
  if (rec.revert) rec.revert()
  game.effects = (game.effects || []).filter(e => e !== rec)
  say(game, '', `${rec.spellName || rec.spellId} is ended by its caster (WAP Rulebook p.24).`)
}
const unitOfId = (game, id) => game.units.find(u => u.id === id)

// WAP Rulebook p.22-23: the Miscast table (the reading of the extracted page is in winds.js).
export async function miscast (game, u, effects, ask = null, { diceUsed = 2, spell = null } = {}) {
  const m = ensureMagic(game)
  if (await ignoreMiscast(game, u, ask)) return { kind: 'ignored' }
  if (armyHooks.miscast(game, u, { diceUsed, spell, effects })) return { kind: 'army' } // an army book's own Miscast table (WAP O&G p.4)
  const d = d6(game.rng)
  if (brayStaff(game, u, d)) return { kind: 'spawn' }
  const volatile = volatileBonus(game, u) // (Volatile Wizardry adds to the Miscast table: loreAttributes.js)
  const res = miscastResult(d, diceUsed + volatile)
  say(game, 'bad', `Miscast table: D6 ${d} + ${diceUsed} dice used${volatile ? ` + ${volatile} Volatile Wizardry` : ''} = ${res.total}. ${res.text}`)
  const w = u.wizard
  const host = hostOf(game, u) || u
  const at = centre(host)
  switch (res.kind) {
    case 'loss-of-power': if (w) w.noMoreThisTurn = true; break
    case 'power-drain': { const x = d3(game.rng); m.power = Math.max(0, m.power - x); say(game, 'roll', `D3 = ${x}: the power pool falls to ${m.power}.`); break }
    case 'magical-feedback':
      for (const o of game.units.filter(o => o.side === u.side && o.placed && !o.status.removed && !isDead(o) && (o === u || (wizardLevel(o) > 0 && distanceBetween(hostOf(game, o) || o, host) <= 12)))) effects.hitModel(game, o, 4, 0)
      if (w) w.noMoreThisTurn = true; break
    case 'lost-concentration': await lostConcentration(game, u, spell, ask, effects); break
    case 'detonation':
      effects.hitModel(game, u, 10, 0)
      // (models in base contact: other units touching the Wizard's unit; its own unit-mates are not separately hit here)
      for (const o of onTable(game)) if (o !== host && o !== u && distanceBetween(o, host) <= 0.1) effects.hitModel(game, o, 10, 0)
      // WAP Rulebook p.23 (Detonation): "all models in base contact with him": his unit-mates touching his base take a Strength 10 hit each
      { const slots = modelSlots(host); const me = slots.find(q => q.model === u.models?.[0]) || slots[0]; const wd = host.base?.w || 1
        const mates = me ? slots.filter(q => q !== me && Math.hypot(q.at.x - me.at.x, q.at.y - me.at.y) <= wd + 0.1).length : 0
        if (mates) { say(game, 'bad', `Detonation: ${mates} model${mates === 1 ? '' : 's'} of ${host.name} in base contact with ${u.name} each suffer a Strength 10 hit.`); for (let k = 0; k < mates && !isDead(host); k++) effects.hitModel(game, host, 10, 0) } }
      break
    case 'amnesia': if (w && spell) { w.forbidden = [...(w.forbidden || []), spell.slug]; say(game, 'bad', `${u.name} can never cast ${spell.name} again this battle.`) } break
    case 'calamitous-detonation': effects.template(game, at, 1.5, 10, 0, u); break // small template is 3" across (p.2)
    case 'daemonic-possession': {
      effects.hitModel(game, u, 10, 0)
      if (w && !u.status.removed) {
        w.level = Math.max(0, w.level - 1)
        u.special = new Set([...u.special].filter(x => !/^Level \d Wizard$/.test(x))); if (w.level) u.special.add(`Level ${w.level} Wizard`)
        const top = [...w.spells].sort((a, b) => (spellOf(b)?.number ?? 0) - (spellOf(a)?.number ?? 0))[0]
        if (top) w.spells = w.spells.filter(x => x !== top)
        say(game, 'bad', `${u.name} is now Level ${w.level}${top ? ` and forgets ${spellOf(top).name}` : ''}.`)
      }
      break
    }
    case 'dimensional-cascade': effects.template(game, at, 2.5, 10, 0, u); break // large template is 5" across (p.2)
    default: applyWounds(game, u, 999, 'Damned By Chaos')
  }
  // (flag miscastHit: an enemy Wizard miscasting within 12" of the bearer takes a hit at that Strength after the miscast — the
  // Brass Collar of Bloody Vengeance, WAP Daemons p.54, S10)
  for (const c of game.units.filter(c => c.side !== u.side && c.placed && !c.status.removed && !isDead(c) && itemFlag(c, 'miscastHit', { personal: true }))) {
    if (u.status.removed || isDead(u) || distanceBetween(hostOf(game, c) || c, host) > 12) continue
    const S = Number(itemFlag(c, 'miscastHit', { personal: true }))
    say(game, 'bad', `${c.name}'s ${itemName(itemWith(c, 'miscastHit'))}: ${u.name} miscast within 12" — a Strength ${S} hit.`)
    effects.hitModel(game, u, S, 0)
    break
  }
  return res
}

// WAP Rulebook p.22 (Lost Concentration): the opponent casts one of their spells of the same casting value or less,
// automatically; the casting player may dispel it with power dice, needing the spell's basic casting value.
async function lostConcentration (game, u, spell, ask, effects) {
  const foe = 1 - u.side
  const cv = spell?.castingValue ?? 99
  const opts = []
  for (const w of game.units.filter(w => w.side === foe && isWizard(w) && w.wizard && w.placed)) for (const sl of w.wizard.spells) { const sp = spellOf(sl); if (sp && sp.castingValue <= cv && sp.category !== 'Magical Vortex') opts.push([`${w.name}: ${sp.name}`, [w, sp]]) }
  if (!ask || !opts.length) { say(game, '', 'The opponent has no spell to cast for free.'); return }
  const pick = await ask(`${sideName(game, foe)}: Lost Concentration — cast a spell of casting value ${cv} or less for free?`, [...opts, ['No spell', null]], { side: foe })
  if (!pick) return
  const [w, sp] = pick
  const ts = spellTargets(game, w, sp)
  const target = /self/i.test(sp.range) ? null : ts.length === 1 ? ts[0] : ts.length ? await ask(`Target for ${sp.name}?`, ts.map(t => [t.name, t]), { side: foe }) : null
  if (!/self/i.test(sp.range) && !target) { say(game, '', `${sp.name}: no target.`); return }
  say(game, 'roll', `${w.name} casts ${sp.name} automatically (Lost Concentration).`)
  const dispelled = await tryDispel(game, w, sp, sp.castingValue, ask, effects, { target, fromPower: true, side: u.side })
  if (!dispelled) await effects.resolve(game, w, sp, target, { perfect: false, result: sp.castingValue, ask })
}

export function newTurnForWizards (game) {
  for (const u of game.units) {
    if (u.wizard) Object.assign(u.wizard, { castThisTurn: [], attempts: 0, noMoreThisTurn: false, dispelBroken: false, rangeBonus: u.wizard.keptRange || 0, wandUsed: false })
    if (u.runeLore) u.runeLore.dispelBroken = false
  }
}
