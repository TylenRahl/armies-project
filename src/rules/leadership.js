import { say } from './game.js'
import { despairFailed } from './armySpells.js'
// Leadership: whose Leadership a unit tests on, and whether it may re-roll.
//
// WAP Rulebook p.66 (Inspiring Presence): unless the General is fleeing, friendly units within 12" may use the
//   General's Leadership instead of their own; 18" if the General has a Line of Sight value of 5 or more. A
//   modifier to the unit's Leadership still applies (see leadershipTest); a Steadfast unit uses the General's
//   Leadership for a Break test only if it is higher than its own after the combat-result penalty (combat.js
//   breakVerdict, which is given `ownLd` from here).
// WAP Rulebook p.66 (Hold Your Ground!): unless the Battle Standard Bearer is fleeing, friendly models within 12"
//   (18" with Line of Sight value 5+) re-roll failed Panic and Break tests. Not Rally tests.
// WAP Rulebook p.65-66: a character that refused a challenge has no usable Leadership that turn, and a Battle
//   Standard Bearer that refused loses Hold Your Ground until the end of the turn (status.refusedChallenge).
// WAP Rulebook p.60 (Follow Me!, Form On Me!): see leadershipTest.

import { musicianPlays } from './musicians.js'
import { beaconNear, willOfDragons, grandStrategist } from './cathay.js'
import { quellsPanic } from './chaosdwarfs.js'
import { weaponTeamLd } from './ratmen.js'
import { commandingVoice } from './highelves.js'
import { boldest, treeSpiritLd, wraithstoned, lamenting } from './woodelves.js'
import { abyssalHowl, cryOfWar } from './darkelves.js'
import { fearsomeEdifice, dtp } from './beastmen.js'
import { sightTo } from './sight.js'
import { undividedReroll, frydaalNear } from './chaos.js'
import { venerableNear } from './dwarfs.js'
import { peasantLeader, questingReroll, levyReroll } from './knightland.js'
import { rollDice } from './dice.js'
import { isMercenary, commanderOf } from './mercenaries.js'
import { trollCalla } from './trolls.js'
import { hostOf } from './joining.js'
import { effects } from './alliances.js'
import { armyHooks, enemyAuraSum } from './armies/index.js'
import { distanceBetween, hasRule, isDead, alive, itemAuras } from './units.js'
import { troopType } from './troops.js'
import { testLeadership } from './dice.js'
import { rankBonus } from './combat.js'
import { nearAura } from './spells.js'
import { itemFlag, itemLeft, spendItem, itemName, itemWith, EFFECTS as ITEM_EFFECTS } from './items.js'
import { leadershipMod as terrainLeadershipMod } from './terrainFeatures.js'

// WAP Rulebook p.51-55 (troop type tables): the Line of Sight value of each troop type.
export const LOS_BY_TROOP_TYPE = { Infantry: 1, 'Monstrous Infantry': 2, Cavalry: 2, 'Monstrous Cavalry': 3, 'War Beasts': 1, Swarms: 0, 'Monstrous Beasts': 2, Monsters: 5, Chariots: 2, 'War Machines': 1, Shrines: 2 }
export const losValue = u => LOS_BY_TROOP_TYPE[troopType(u).name] ?? 1
// WAP Rulebook p.66: the range of Inspiring Presence and Hold Your Ground is 12", plus 6" at Line of Sight value 5+
export const presenceRange = u => 12 + (losValue(u) >= 5 ? 6 : 0)
// The turn on which a character that refused a challenge has no Leadership and (a BSB) no Hold Your Ground
const refusedNow = (game, c) => !!c.status?.refusedChallenge && c.status.refusedChallenge === `${game.round}:${game.active}`

export function commandRange (u) {
  // (magic-item__halfling-cookbook.md: +3")
  // (special-rules__commanding-voice.md: Sea Captain +3")
  const cook = ((u.items || []).includes('halfling-cookbook') ? 3 : 0) + commandingVoice(u)
  if (u.isGeneral || u.isBSB) return presenceRange(u) + cook
  // special-rules__symbol-of-might.md: a Lector of Founder on the War Altar: 12"
  if (hasRule(u, 'Symbol of Might')) return 12
  return Math.max(0, ...u.models.filter(m => m.wounds > 0).map(m => m.profile.Ld ?? 0)) + cook
}
export const INSPIRE_RANGE = 12

// tow: special-rules__holy-fervour.md: unless the War Altar is fleeing, friendly units within 6" of it pass
// any Fear tests automatically and may re-roll failed Panic tests
export const holyFervour = (game, u) => game.units.some(a => a.side === u.side && a.placed && !a.status.removed && !isDead(a) && !a.status.fleeing && hasRule(a, 'Holy Fervour') && (a === u || distanceBetween(hostOf(game, a) || a, u) <= 6))

// the highest Leadership in the unit, its joined characters included (model-profiles__leadership-tests.md)
// The General or the Battle Standard Bearer of a side, joined to a unit or not, and where to
// measure from (its unit when it has joined one).
function leader (game, side, key, forUnit = null) {
  // (WAP p.66: a BSB that refused a challenge has no Hold Your Ground this turn; p.65 no Leadership either)
  // WAP Rulebook p.85 (Allied Armies): below Bound by Blood, an allied General gives no Inspiring Presence and an allied Battle
  // Standard Bearer no Hold Your Ground! (alliances.js effects)
  const usable = o => !forUnit || o === forUnit || effects(game, o, forUnit)[key === 'isGeneral' ? 'inspiringPresence' : 'holdYourGround']
  // (flag noIPEngaged: no friendly unit may use his Inspiring Presence while he is engaged in close combat — Doomfang, WAP Ratmen p.48)
  const silenced = o => key === 'isGeneral' && itemFlag(o, 'noIPEngaged', { personal: true }) && (hostOf(game, o) || o).status.engaged
  const c = game.units.find(o => o.side === side && o[key] && usable(o) && o.placed && !o.status.removed && !isDead(o) && !o.status.fleeing && !refusedNow(game, o) && !silenced(o))
  return c ? { c, at: hostOf(game, c) || c } : null
}
const within = (game, l, u) => l && (l.c === u || l.at === u || distanceBetween(l.at, u) <= commandRange(l.c))

// (a chariot's or war machine's Leadership is its crew's — split profiles)
// WAP Rulebook p.63: a combined unit tests on the highest Leadership in it. p.65: not a character that refused a challenge.
const bestLd = (u, game = null) => Math.max(...[u, ...(u.joined || []).filter(c => !c.status.removed && !(game && refusedNow(game, c)))].flatMap(x => [...x.models.filter(m => m.wounds > 0).map(m => m.profile.Ld ?? 0), ...(x.crew || []).map(c => c.profile.Ld ?? 0)]), 0)

// tow: special-rules__warband.md: unless fleeing, a Warband adds its current Rank Bonus to its
// Leadership (to at most 10) — but not for a Restraint test, nor for an Impetuous test.
export function leadershipFor (game, u, opts = {}) {
  const r = leadershipFor0(game, u, opts)
  // tow: spell__spiritual-vortex.md: within 8" of an enemy Spiritual Vortex, -1 Leadership (min 2)
  let out = r
  // (item auras with a Leadership change: units.js itemAuras — the Grisly Totem, WAP Beastmen; the Hood of Night, WAP O&G)
  const auraLd = itemAuras(game, u).reduce((n, a) => n + (a.ld || 0), 0)
  const armyLd = enemyAuraSum(game, u, 'Ld') + armyHooks.leadership(game, u, { kind: opts.kind || 'leadership' }) + auraLd // per-army Leadership modifiers (registry)
  if (armyLd) out = { ...out, value: Math.max(2, Math.min(10, out.value + armyLd)), from: [out.from, `army rule ${armyLd > 0 ? '+' : ''}${armyLd}`].filter(Boolean).join(', ') }
  // tow: special-rules__commander-and-captain.md: Marauders near Frydaal +1 (to 10) (chaos.js)
  // tow: magic-item__master-of-mortals.md: the same within the Command range of a character with this Gift
  if (/^(chaos-marauders|marauder-horsemen)/.test(u.entryId || '') && game.units.some(c => c.side === u.side && c.placed && !c.status.removed && !isDead(c) && !c.status.fleeing && itemFlag(c, 'masterOfMortals', { personal: true }) && distanceBetween(hostOf(game, c) || c, u) <= commandRange(c))) out = { ...out, value: Math.min(10, out.value + 1), from: [out.from, 'Master of Mortals +1'].filter(Boolean).join(', ') }
  if (u.status?.mangelder === `${game.round}:${game.active}`) out = { ...out, value: Math.max(2, out.value - 1), from: [out.from, 'Mangelder -1'].filter(Boolean).join(', ') }
  // tow: magic-item__manbane-standard.md: enemy units within 6" of its carrier -1 (min 2)
  if (!itemFlag(u, 'ladysGrace') && game.units.some(c => c.side !== u.side && c.placed && !c.status.removed && !isDead(c) && itemFlag(c, 'manbane') && distanceBetween(hostOf(game, c) || c, u) <= 6)) out = { ...out, value: Math.max(2, out.value - 1), from: [out.from, 'Manbane Standard -1'].filter(Boolean).join(', ') }
  // tow: magic-item__rune-of-the-beast-ascendant.md: Great Beast, Gor and Lesser Beast Herds within the bearer's Command range +1 (to 10)
  if (/^(great[ -]beast-herds|beast-herds|gors$|lesser[ -]beast)/.test(u.entryId || '') && game.units.some(c => c.side === u.side && c.placed && !c.status.removed && !isDead(c) && !c.status.fleeing && itemFlag(c, 'ascendant', { personal: true }) && distanceBetween(hostOf(game, c) || c, u) <= commandRange(c))) out = { ...out, value: Math.min(10, out.value + 1), from: [out.from, 'Rune of the Beast Ascendant +1'].filter(Boolean).join(', ') }
  // tow: magic-item__doom-totem.md: an enemy unit that can see the totem's bearer -1 (min 2)
  if (!itemFlag(u, 'ladysGrace') && game.units.some(c => c.side !== u.side && c.placed && !c.status.removed && !isDead(c) && itemFlag(c, 'doomTotem') && sightTo(game, u, hostOf(game, c) || c).sees)) out = { ...out, value: Math.max(2, out.value - 1), from: [out.from, 'Doom Totem -1'].filter(Boolean).join(', ') }
  if (frydaalNear(game, u, commandRange)) out = { ...out, value: Math.min(10, out.value + 1), from: [out.from, 'Frydaal +1'].filter(Boolean).join(', ') }
  if (nearAura(game, 'spiritualVortex', u, 8)) out = { ...out, value: Math.max(2, out.value - 1), from: [out.from, 'Spiritual Vortex -1'].filter(Boolean).join(', ') }
  // magic-item__grisly-trophy-rack.md: enemy units within 6" of the bearer -1 Leadership (min 2)
  if (game.units.some(c => c.side !== u.side && c.placed && !c.status.removed && !isDead(c) && itemFlag(c, 'trophyRack', { personal: true }) && distanceBetween(hostOf(game, c) || c, u) <= 6)) out = { ...out, value: Math.max(2, out.value - 1), from: [out.from, 'Grisly Trophy Rack -1'].filter(Boolean).join(', ') }
  // tow: special-rules__weapon-team-leadership.md: within 3" of its parent, + the parent's Rank Bonus (to 10) (ratmen.js)
  const wtl = weaponTeamLd(game, u, distanceBetween, rankBonus)
  if (wtl) out = { ...out, value: Math.min(10, out.value + wtl), from: [out.from, `its parent's Rank Bonus +${wtl}`].filter(Boolean).join(', ') }
  // tow: magic-item__wraithstone.md: enemy units within 6" of its bearer (not fleeing) -1 (min 2)
  if (!itemFlag(u, 'ladysGrace') && wraithstoned(game, u, distanceBetween)) out = { ...out, value: Math.max(2, out.value - 1), from: [out.from, 'the Wraithstone -1'].filter(Boolean).join(', ') }
  // tow: special-rules__abyssal-howl.md (not cumulative, min 2), special-rules__cry-of-war.md: -1 (no minimum given: 1)
  if (!itemFlag(u, 'ladysGrace') && abyssalHowl(game, u, distanceBetween)) out = { ...out, value: Math.max(2, out.value - 1), from: [out.from, 'Abyssal Howl -1'].filter(Boolean).join(', ') }
  if (!itemFlag(u, 'ladysGrace') && cryOfWar(game, u, distanceBetween, commandRange)) out = { ...out, value: Math.max(1, out.value - 1), from: [out.from, 'Cry of War -1'].filter(Boolean).join(', ') }
  // tow: special-rules__boldest-of-the-bold.md: Bold Lord ignores every negative modifier to his Leadership
  if (boldest(u) && out.value < r.value) out = { ...r, from: [r.from, 'Boldest of the Bold: no negative modifiers'].filter(Boolean).join(', ') }
  return out
}
function leadershipFor0 (game, u, { noWarband = false } = {}) {
  // Gathering Darkness, Spirit Leech, a Spiritual Vortex: no Inspiring Presence for this unit
  // (tow: special-rules__levies.md: Levies cannot use Inspiring Presence nor Hold Your Ground)
  // (special-rules__mercenaries.md: nor Mercenaries, unless Hans von Löwenhacke is the General — mercenaries.js)
  const noInspire = itemFlag(u, 'darkHeart') || u.status.noInspire || nearAura(game, 'spiritualVortex', u, 8) || hasRule(u, 'Levies') || (isMercenary(u) && !commanderOf(game, u.side))
  let own = bestLd(u, game)
  // tow: armies__regimental-leadership.md: a detachment within 3" of its regimental unit
  // (not fleeing) may use the regiment's Leadership if it is higher
  const reg = u.regiment
  let regimental = ''
  // (the regimental unit's own Leadership: not a character joined to it)
  const regLd = reg ? Math.max(0, ...reg.models.filter(m => m.wounds > 0).map(m => m.profile.Ld ?? 0)) : 0
  if (reg && reg.placed && !reg.status.removed && !isDead(reg) && !reg.status.fleeing && distanceBetween(u, reg) <= 3 && regLd > own) { own = regLd; regimental = `${reg.name}'s Leadership ${own} (Regimental Leadership)` }
  // (knightland.js: Peasantry within 6" of a knight with a Vow use the knight's Leadership)
  const peasant = peasantLeader(game, u)
  if (peasant && peasant.value > own) { own = peasant.value; regimental = peasant.from }
  // (trolls.js: Troll Mobs within Swamp Shaman's Command range may use his Leadership)
  const calla = trollCalla(game, u, commandRange)
  if (calla && calla.value > own) { own = calla.value; regimental = calla.from }
  let warband = ''
  if (!noWarband && hasRule(u, 'Warband') && !u.status.fleeing) {
    const rb = rankBonus(game, u)
    if (rb > 0 && own < 10) { const was = own; own = Math.min(10, own + rb); warband = `Warband: ${was} + Rank Bonus ${rb} = ${own}` }
  }
  if (warband) {
    const gl = leader(game, u.side, 'isGeneral', u)
    if (!noInspire && gl && within(game, gl, u) && treeSpiritLd(u, gl.c) && bestLd(gl.c, game) > own) return { value: bestLd(gl.c, game), ownLd: own, from: `the General's Leadership ${bestLd(gl.c, game)}, Inspiring Presence` }
    return { value: own, from: warband }
  }
  const gl = leader(game, u.side, 'isGeneral', u)
  // tow: special-rules__tree-spirit.md: a Tree Spirit unit uses the Leadership of Tree Spirit characters only
  if (!noInspire && gl && within(game, gl, u) && treeSpiritLd(u, gl.c)) {
    const g = bestLd(gl.c, game)
    if (g > own) return { value: g, ownLd: own, from: `the General's Leadership ${g}, Inspiring Presence` }
  }
  // tow: special-rules__grand-strategist.md: or a Magistrate's, within its Command range (not for the General — cathay.js)
  if (!noInspire) { const gs = grandStrategist(game, u, distanceBetween, commandRange, hostOf); if (gs && gs.ld > own) return { value: gs.ld, from: `${gs.c.name}'s Leadership ${gs.ld} (Grand Strategist)` } }
  // (special-rules__tree-spirit.md: or that of a friendly Tree Spirit character, not fleeing, within its Command range)
  if (!noInspire && hasRule(u, 'Tree Spirit')) {
    const ts = game.units.filter(c => c !== u && c.side === u.side && c.placed && !c.status.removed && !isDead(c) && !c.status.fleeing && (c.troopType || []).includes('Character') && hasRule(c, 'Tree Spirit') && distanceBetween(hostOf(game, c) || c, u) <= commandRange(c)).sort((x, y) => bestLd(y) - bestLd(x))[0]
    if (ts && bestLd(ts) > own) return { value: bestLd(ts), from: `${ts.name}'s Leadership ${bestLd(ts)} (Tree Spirit)` }
  }
  return { value: own, from: regimental || null }
}

const imperialNear = (game, u) => game.units.some(c => c.side === u.side && c.placed && !c.status.removed && !isDead(c) && (itemFlag(c, 'imperialBanner') || (c.joined || []).some(j => itemFlag(j, 'imperialBanner'))) && (c === u || distanceBetween(hostOf(game, c) || c, u) <= commandRange(c)))
export function bsbNear (game, u) {
  if (hasRule(u, 'Levies') || isMercenary(u)) return false
  return !!within(game, leader(game, u.side, 'isBSB', u), u)
}

// A Leadership test with every helper applied, described for the log.
// `mod` is a modifier to the Leadership value; `natural11` is the "only a double 1" case.
// tow: special-rules__veteran.md: a unit mostly of Veterans re-rolls failed Leadership tests.
// `kind`: 'panic' or 'rally' let the Battle Standard re-roll a failure.
export function leadershipTest (game, u, opts = {}) {
  // (an item re-rolling any failed test is one more reason for the single re-roll, never a second one)
  if (!opts.reroll && [u, ...(u.joined || [])].some(c => itemFlag(c, 'rerollLd'))) opts = { ...opts, reroll: 'its item' }
  const args = [opts]
  const r = leadershipTest0(game, u, opts)
  if (!r.passed && args[0]?.kind === 'rally' && itemFlag(u, 'autoRallyUnit')) return { ...r, passed: true, text: `${u.name} rallies automatically (its standard).` }
  if (!r.passed) despairFailed(game, u)
  return r
}
function leadershipTest0 (game, u, { mod = 0, label = 'Leadership test', doubleOneOnly = false /* ignored: WAP has no double-1 test, p.3 */, noWarband = false, reroll = null, kind = null, halve = false } = {}) {
  // WAP Rulebook p.75 (Abyssal Wood), p.77 (Charnel Pit): -1 Leadership from named terrain
  mod += terrainLeadershipMod(game, u)
  // (flag southmarch: enemy units within 12" take -2 on these Leadership tests — the Chalice of Southmarch, WAP Knightland)
  if (/rally|march|hold|redirect|reform|restrain|pursu|break/i.test(`${kind || ''} ${label}`)) {
    const cup = (game.units || []).find(c => c.side !== u.side && c.placed && !c.status.removed && itemFlag(c, 'southmarch', { personal: true }) && distanceBetween(c.status.joinedTo ? game.units.find(h => h.id === c.status.joinedTo) || c : c, u) <= 12)
    if (cup) mod -= 2
  }
  const ld = leadershipFor(game, u, { noWarband, kind })
  // (flag ipPanicImmune on the General: friendly units that may use his Leadership have Immunity (Panic) — the Crown of
  // Knightland, WAP Knightland p.32)
  if (kind === 'panic') { const gl = leader(game, u.side, 'isGeneral', u); if (gl && itemFlag(gl.c, 'ipPanicImmune', { personal: true }) && within(game, gl, u)) return { passed: true, dice: [], total: 0, need: ld.value, rerolled: false, text: `${label}: passed automatically (${itemName(itemWith(gl.c, 'ipPanicImmune'))}: Immunity (Panic))` } }
  // tow: magic-item__rune-of-courage.md: its unit passes any Fear or Terror test automatically
  if ((kind === 'fear' || kind === 'terror') && itemFlag(u, 'courage')) return { passed: true, dice: [], total: 0, need: ld.value, rerolled: false, text: `${label}: passed automatically (Rune of Courage)` }
  // (flag firstLdPass, one use: the bearer and any unit it joins pass the first Leadership test of the game — the Holy Relic,
  // WAP Empire, Grand Matriarch)
  { const holder = [u, ...(u.joined || []).filter(c => !c.status?.removed)].find(c => (c.items || []).some(id => ITEM_EFFECTS[id]?.flags?.firstLdPass && itemLeft(c, id) > 0))
    if (holder) { const id = holder.items.find(x => ITEM_EFFECTS[x]?.flags?.firstLdPass && itemLeft(holder, x) > 0); spendItem(holder, id); return { passed: true, dice: [], total: 0, need: ld.value, rerolled: false, text: `${label}: passed automatically (${itemName(id)}, one use only)` } } }
  // (magic-item__banner-of-the-ladys-grace.md: its unit ignores negative modifiers to its Leadership)
  // tow: special-rules__herdstones.md, Fearsome Edifice: an enemy within 12" of a Beastmen Herdstone, -1 for Fear, Panic, Terror
  if (['fear', 'panic', 'terror'].includes(kind) && fearsomeEdifice(game, u, dtp)) mod -= 1
  // tow: magic-item__dark-majesty.md: a Fear or Terror test within the Command range of an enemy with it, -1 (min 2)
  if ((kind === 'fear' || kind === 'terror') && game.units.some(c => c.side !== u.side && c.placed && !c.status.removed && !isDead(c) && !c.status.fleeing && itemFlag(c, 'darkMajesty', { personal: true }) && distanceBetween(hostOf(game, c) || c, u) <= commandRange(c))) mod -= 1
  // tow: magic-item__a-lamentation-of-despairs.md: within 6" of an enemy with it, -1 for Fear, Panic and Terror tests
  if (['fear', 'panic', 'terror'].includes(kind) && lamenting(game, u, distanceBetween)) mod -= 1
  // (special-rules__boldest-of-the-bold.md: Bold Lord ignores negative modifiers)
  if (mod < 0 && (itemFlag(u, 'ladysGrace') || boldest(u))) mod = 0
  // (WAP has no musician +1 to Rally or march tests: its musician lets a fleeing unit re-roll the Rally test, p.60)
  // WAP Rulebook p.3: pass on 2D6 at or under the Leadership value; a Leadership of 0 or less automatically fails
  // (no minimum of 2, no automatic pass on a 2 or fail on a 12)
  // WAP Rulebook p.16 (Rally Fleeing Units): when Leadership is halved, it is halved after all other modifiers
  // (such as the musician) are applied, rounded up
  const need = halve ? Math.ceil((ld.value + mod) / 2) : ld.value + mod
  // magic-item__the-banner-of-the-dark-heart.md (its unit), imperial-banner.md (friendly units within the carrier's
  // Command range): a Fear, Panic or Terror test rolls 3D6 and discards the highest
  const fearLike = ['fear', 'panic', 'terror'].includes(kind)
  // (special-rules__cold-blooded.md: the Lizardmen the same — lizardmen.js)
  const third = fearLike && (itemFlag(u, 'darkHeart') ? 'the Banner of the Dark Heart' : imperialNear(game, u) ? 'the Imperial Banner' : armyHooks.testDice(game, u, { kind }) ? 'Cold-blooded' : null)
  // Halflings Irresistible Aroma (halflings.js): Cold-blooded on Rally tests too, so the hook is asked for 'rally' as well
  const thirdRally = kind === 'rally' && armyHooks.testDice(game, u, { kind }) ? 'Cold-blooded' : null
  const roll = () => {
    // (Doomroar: a third dice, the highest dropped for friends of its caster, the lowest for foes)
    if (u.status?.ldDice) {
      const d = rollDice(game.rng, 3)
      const sorted = [...d].sort((a, b) => a - b)
      const kept = u.status.ldDice === 'best' ? sorted.slice(0, 2) : sorted.slice(1)
      return { dice: kept, all: d, total: kept[0] + kept[1], passed: need > 0 && kept[0] + kept[1] <= need }
    }
    if (third || thirdRally) {
      const d = rollDice(game.rng, 3)
      const kept = [...d].sort((a, b) => a - b).slice(0, 2)
      const total = kept[0] + kept[1]
      return { dice: kept, all: d, total, passed: need > 0 && total <= need }
    }
    const t = testLeadership(game.rng, need)
    return t
  }
  let t = roll()
  const parts = [`${label}: rolled ${t.all ? `${t.all.join(', ')} (3D6, the highest discarded: ${third || thirdRally})` : t.dice.join('+')}=${t.total}, needs ${need > 0 ? need + ' or less' : 'automatic fail (Leadership 0 or less)'}${ld.from ? ` (${ld.from})` : ''}${mod ? ` (${mod > 0 ? '+' : ''}${mod} to Leadership)` : ''}${halve ? ' (halved, rounded up, after modifiers)' : ''}`]
  let rerolled = false
  // magic-item__guffs-windy-banner.md (Panic), magic-item__banner-of-duty.md (Rally): re-roll a failure
  const bannerReroll = kind === 'panic' && itemFlag(u, 'rerollPanic') ? itemName(itemWith(u, 'rerollPanic')) : kind === 'rally' && itemFlag(u, 'rerollRally') ? itemName(itemWith(u, 'rerollRally')) : null // (the item or upgrade that gives it: Guff's Windy Banner, a Mahout Expert)
  // WAP Rulebook p.66 (Hold Your Ground!): failed Panic tests (Break tests: combat.js) re-rolled near the Battle Standard
  // WAP Rulebook p.60 (Follow Me!): a unit with a champion re-rolls failed tests to march within 8", redirect a charge,
  // reform from defeat and restrain from pursuit; (Form On Me!): a fleeing unit with a musician re-rolls its Rally test
  const champion = alive(u).some(m => m.role === 'champion')
  const formOnMe = kind === 'rally' && musicianPlays(game, u, distanceBetween, hostOf)
  let why = !t.passed && (kind === 'panic' && bsbNear(game, u) ? 'the Battle Standard, Hold Your Ground' : champion && ['march', 'redirect', 'reform', 'restrain'].includes(kind) ? 'Follow Me!, the champion' : formOnMe ? 'Form On Me!, the musician' : hasRule(u, 'Veteran') ? 'Veteran' : bannerReroll || reroll)
  // magic-item__the-gleaming-pennant.md: single use, a single failed Leadership test re-rolled (not a Break test;
  // used on the first failure — a guess at the player's choice)
  // tow: special-rules__the-questing-vow.md: failed Fear, Panic or Terror tests re-rolled; special-rules__peasants-duty.md:
  // Levies near a Sergeant-at-Arms re-roll a failed Panic test
  if (!t.passed && !why && questingReroll(u, kind)) why = 'the Questing Vow'
  if (!t.passed && !why && kind === 'panic' && levyReroll(game, u)) why = "the Sergeant-at-Arms (Peasant's Duty)"
  // tow: magic-item__jade-lion.md: the bearer and its unit, failed Fear, Panic, Rally and Terror tests
  if (!t.passed && !why && ['fear', 'panic', 'rally', 'terror'].includes(kind) && [u, ...(u.joined || [])].some(x => itemFlag(x, 'jadeLion', { personal: true }))) why = 'the Jade Lion'
  // tow: magic-item__kineater.md: friends within the General's Command range, failed Panic and Rally tests
  if (!t.passed && !why && ['panic', 'rally'].includes(kind) && game.units.some(c => c.side === u.side && c.placed && !c.status.removed && !isDead(c) && !c.status.fleeing && itemFlag(c, 'kineater', { personal: true }) && distanceBetween(hostOf(game, c) || c, u) <= commandRange(c))) why = 'the Kineater'
  // tow: special-rules__mark-of-chaos-undivided.md (chaos.js)
  if (!t.passed && !why && undividedReroll(u, kind)) why = 'the Mark of Chaos Undivided'
  // tow: special-rules__venerable.md (dwarfs.js)
  if (!t.passed && !why && kind === 'panic' && venerableNear(game, u)) why = 'the Longbeards nearby (Venerable)'
  // tow: special-rules__quell-panic.md: Levies near Infernal Ironsworn (chaosdwarfs.js)
  if (!t.passed && !why && kind === 'panic' && armyHooks.rerollPanic(game, u, { from: null, why: label })) why = 'an army rule (Panic re-roll)'
  // (flag rerollLdUsers: units using its bearer's Leadership re-roll failed Leadership tests — the Takai War Fan, WAP Nippon p.37:
  // its own unit, or any unit using his Inspiring Presence)
  if (!t.passed && !why) { const c = [u, ...(u.joined || [])].find(x => itemFlag(x, 'rerollLdUsers', { personal: true })) || (() => { const gl = leader(game, u.side, 'isGeneral', u); return gl && itemFlag(gl.c, 'rerollLdUsers', { personal: true }) && /Inspiring Presence/.test(ld.from || '') ? gl.c : null })(); if (c) why = itemName(itemWith(c, 'rerollLdUsers')) }
  if (!t.passed && !why && ['fear', 'terror'].includes(kind) && armyHooks.rerollPsychology(game, u, { kind, why: label })) why = 'an army rule (Psychology re-roll)'
  if (!t.passed && !why && kind === 'rally' && armyHooks.rallyReroll(game, u, { why: label })) why = 'an army rule (Rally re-roll)'
  if (!t.passed && !why && kind === 'panic' && quellsPanic(game, u, distanceBetween)) why = 'the Infernal Ironsworn (Quell Panic)'
  // tow: special-rules__heavenly-beacon.md: within 12" of a Sky Lantern, a failed Panic or Rally test (cathay.js)
  if (!t.passed && !why && (kind === 'panic' || kind === 'rally') && beaconNear(game, u, distanceBetween)) why = 'the Sky Lantern (Heavenly Beacon)'
  // tow: special-rules__will-of-the-dragons.md: a Panic test for a friend destroyed nearby or for being fled through
  if (!t.passed && !why && kind === 'panic' && willOfDragons(u, label)) why = 'the Will of the Dragons'
  if (!t.passed && !why && kind !== 'break' && itemFlag(u, 'pennant') && !u.status.pennantUsed) { u.status.pennantUsed = true; why = 'the Gleaming Pennant (single use)' }
  if (why) {
    t = roll()
    rerolled = true
    parts.push(`re-rolled (${why}): ${t.dice.join('+')}=${t.total}`)
  }
  // registry 'rerollSuccess' hook (Knights of the Black Bear): a PASSED test is re-rolled and the new result stands
  if (t.passed && !rerolled && armyHooks.rerollSuccess(game, u, { kind, foe: null })) {
    t = roll(); rerolled = true
    parts.push(`passed, but re-rolled by an army rule (the new result stands): ${t.dice.join('+')}=${t.total}`)
  }
  // (flag enemyRerollPsych: enemy units within 6" of its bearer must re-roll successful Psychology tests — Panic, Fear and Terror,
  // WAP Rulebook p.40-41 — the Pelt of Chogor, WAP Albion p.30)
  if (t.passed && !rerolled && ['panic', 'fear', 'terror'].includes(kind) && u.placed) {
    const at = hostOf(game, u) || u
    const c = game.units.find(c => c.side !== u.side && c.placed && !c.status.removed && !isDead(c) && itemFlag(c, 'enemyRerollPsych', { personal: true }) && distanceBetween(hostOf(game, c) || c, at) <= 6)
    if (c) { t = roll(); rerolled = true; parts.push(`passed, but re-rolled (${itemName(itemWith(c, 'enemyRerollPsych'))} within 6"): ${t.dice.join('+')}=${t.total}`) }
  }
  parts.push(t.passed ? 'PASSED' : 'FAILED')
  return { passed: t.passed, dice: t.dice, total: t.total, need, rerolled, text: parts.join(' — ') }
}
