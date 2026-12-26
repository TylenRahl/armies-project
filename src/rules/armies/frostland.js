// Frostland army rules (WAP Frostland, sources/text/frostland.txt). Reaches the engine only through the registry.
// Mechanical now (registered hooks):
//   rulesOf   -> By Our Blood p.3 (Stubborn in round one with more complete ranks); Glorious Charge p.3 (Fear on the charge, Cavalry);
//                Courage of Sacrifice p.11; Battle Prayers of Bearfather p.11 (Mighty Blow (1), Regeneration (6+)); Mark of the Bear God p.31;
//                Beloved of Frostland p.32 and Protectors of the Khan-queen p.32; Blaze of Devotion + Bearfathers Ward p.33; Gulyas p.36;
//                Tyrant p.37; Not A Step Back p.21; Commander of the Gryphon Legion p.40; Vampiric p.42; Drunken Stupor p.23
//                (Stupidity / Frenzy); Frost Shield p.4 (Natural Armour (6+), via status.kslFrostShield)
//   extraAttacks    -> Tor's Battle Hymn p.11 (+1 Attack)
//   toHitShot       -> Steady in the Ranks p.3 (cancels the -1 To Hit of Stand & Shoot)
//   rerollPanic     -> Beloved of Frostland p.32 (Frostlanders within 12" of the Tzarina)
//   rerollHit       -> The Dancing Blade p.42 (Ulrika, close combat); Lucky p.41 is a pure function (once per phase)
//   turnStart       -> Drunken Stupor p.23 (D6 per Kvassnics unit); Battle Prayers end at the start of the owner's next turn p.11
// Pure functions written and tested but NOT wired: see 'NEEDS HOOK' at the end.
import { registerArmy } from './index.js'
import { d3, d6 } from '../dice.js'
import { distanceBetween } from '../units.js'
import { currentGame } from '../knightland.js'

const SLUG = 'frostland'
const norm = s => String(s).replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
const has = (u, n) => { const l = n.toLowerCase(); return [...(u?.special || [])].map(norm).some(r => { r = r.toLowerCase(); return r === l || r.startsWith(l + ' (') }) }
const alive = u => (u?.models || []).filter(m => m.wounds > 0)
const live = c => !!c && c.placed !== false && !c.status?.removed && alive(c).length > 0
const near = (a, b, r) => { try { return distanceBetween(a, b) <= r } catch { return false } }
const friends = (g, u) => (g?.units || []).filter(c => c.side === u.side && c.army === SLUG && live(c))
const joinedLive = u => (u?.joined || []).filter(live)
const carriers = u => [u, ...joinedLive(u)]
const isCavalry = u => /Cavalry/.test([u?.troopType].flat().join(' '))
const nameIs = (u, re) => re.test(`${u?.entryId || ''} ${u?.name || ''}`)

// ---- By Our Blood, p.3 ----
// Complete ranks behind the first: ranks of at least five models (or the unit's file width if narrower).
export function completeRanksAfterFirst (u) {
  const files = Math.max(1, Math.min(u.files || alive(u).length, alive(u).length)); const n = alive(u).length
  if (files < 5 && n < 5) return 0
  return Math.max(0, Math.floor(n / files) - 1)
}
// p.3: Stubborn in the first round if the unit has more complete ranks after the first than every enemy unit in base contact.
export function byOurBloodStubborn (game, u) {
  if (!has(u, 'By Our Blood') || (u.status?.roundsInCombat || 0) !== 0 || !u.status?.engaged) return false
  const foes = (game?.units || []).filter(c => c.side !== u.side && live(c) && u.engagedWith?.[c.id])
  return foes.length > 0 && foes.every(f => completeRanksAfterFirst(u) > completeRanksAfterFirst(f))
}
// p.3: otherwise Steadfast in round one even with fewer ranks. NEEDS HOOK (breakVerdict computes Steadfast itself): pure answer.
export const byOurBloodSteadfast = u => has(u, 'By Our Blood') && (u.status?.roundsInCombat || 0) === 0

// ---- Fury of Bearfather, p.3 ----
// Models with it must always pursue fleeing enemies in close combat. NEEDS HOOK (combat.js offers Pursue/Restrain): pure answer.
export const mustPursue = u => carriers(u).some(c => has(c, 'Fury of Bearfather'))

// ---- Glorious Charge, p.3 ----
// Fear while charging is in rulesOf. The disengage after a won, unbroken charge: pass a Leadership test, then a flee move
// the enemy cannot pursue; rallies and reforms at once. NEEDS HOOK (post-combat choice): pure test.
export const gloriousChargeEligible = (u, { charged, won, enemyBroke }) => isCavalry(u) && has(u, 'Glorious Charge') && !!charged && !!won && !enemyBroke
export function gloriousChargeDisengage (game, u, ld) {
  const dice = [d6(game.rng), d6(game.rng)]; const total = dice[0] + dice[1]
  return { dice, total, needed: ld, passed: total <= ld, noPursuit: true, autoRally: true }
}

// ---- Steady in the Ranks, p.3 ----
// No -1 To Hit for firing at a charging enemy: the Stand & Shoot -1 (shooting.js) is cancelled by +1 through toHitShot.
const standingShot = (g, u, foe) => !!foe?.status?.charged && g && g.active !== u.side

// ---- Patriarchs: Battle Prayers of Bearfather, p.11 ----
export const PRAYERS = {
  bearfather: { name: "Bearfathers Roar", rules: ['Mighty Blow (1)'] },
  firefather: { name: "Firefather's Song of Winter Sunlight", move: 'D3' },
  salyak: { name: "Salyak's Lullaby", rules: ['Regeneration (6+)'] },
  tor: { name: "Tor's Battle Hymn", attacks: 1 }
}
// p.11: unless fleeing, at the start of the owner's turn a Patriarch tests on his own unmodified Leadership; if passed the prayer
// takes effect on him and his unit until the start of the next turn. A unit can be under only one prayer at a time.
export function battlePrayer (game, patriarch, host, prayer) {
  // (only its own prayers: a name every object has, such as "constructor", is none)
  const p = typeof prayer === 'string' && Object.hasOwn(PRAYERS, prayer) ? PRAYERS[prayer] : null
  if (!p || patriarch.status?.fleeing || !has(patriarch, 'Battle Prayers of Bearfather')) return { used: false }
  const ld = Number(alive(patriarch)[0]?.profile?.Ld ?? 8)
  const dice = [d6(game.rng), d6(game.rng)]; const total = dice[0] + dice[1]
  const unit = host || patriarch
  if (total > ld) return { used: true, passed: false, dice, total, needed: ld, name: p.name }
  for (const c of new Set([patriarch, unit])) (c.status ||= {}).kslPrayer = prayer
  const out = { used: true, passed: true, dice, total, needed: ld, name: p.name }
  if (p.move) out.moveBonus = d3(game.rng) // Firefather: +D3 to Movement; NEEDS HOOK (no Movement stat hook): recorded here
  if (p.move) unit.status.kslMoveBonus = out.moveBonus
  return out
}

// ---- Ranger, p.12 ----
// Heart Strike: Heroic Killing Blow with the longbow against Monstrous types (armour saves still allowed). NEEDS HOOK (weapon rules at the shot).
export const heartStrikeApplies = foe => /Monstrous|Monster/.test([foe?.troopType].flat().join(' '))
// Pathfinder: the Ranger and one friendly Infantry unit may deploy together as Ambushers. NEEDS HOOK (deployment choice).
export const pathfinderPartner = (ranger, unit) => has(ranger, 'Pathfinder') && unit.side === ranger.side && /Infantry/.test([unit.troopType].flat().join(' '))

// ---- Chekists, p.21 ----
// Not A Step Back: friendly units within 6" are Cold-blooded (rulesOf). The shot at a fleeing friend: NEEDS HOOK (flee event); a casualty means rally.
export const notAStepBackRallies = casualties => casualties > 0

// ---- Tundra Hunters, p.22 ----
// Trappers: when an enemy enters the same forest or hill, D6: on 2+ the enemy suffers D6 Strength 3 hits (may cause Panic). NEEDS HOOK (terrain entry).
export function trappers (game) { const roll = d6(game.rng); return roll >= 2 ? { roll, hits: d6(game.rng), s: 3 } : { roll, hits: 0, s: 3 } }

// ---- Kvassnics, p.23 ----
// Drunken Stupor: 1 = Stupidity, 2-4 = normal, 5-6 = Frenzy until the start of the owner's next turn.
export const drunkenStupor = roll => (roll === 1 ? 'Stupidity' : roll >= 5 ? 'Frenzy' : null)

// ---- War Wagon, p.27: Mobile Fortress ----
// Releasing the horses: the wagon can never move again, is Unbreakable, and its crew fire all round. NEEDS HOOK (unit rebuild); state only.
export function fortifyWarWagon (u) { (u.status ||= {}).kslFortified = true; u.status.cannotMove = true; return u }

// ---- Characters ----
// p.32 Beloved of Frostland: a joined unit is Stubborn; Frostlander units within 12" of the Tzarina re-roll failed Psychology tests.
const tzarinaNear = (g, u) => friends(g, u).some(c => has(c, 'Beloved of Frostland') && (c === u || near(c, u, 12)))
// p.35 Bitter Hatred: Saltan re-rolls all failed hits (not just turn one) and has +1 Strength in a challenge against Chaos, Daemons, Beastmen.
export const CHAOS_ARMIES = ['warriors-of-chaos', 'chaos-daemons', 'beastmen']
export const bitterHatredTarget = foe => CHAOS_ARMIES.includes(foe?.army)
export const bitterHatredStrength = (foe, inChallenge) => (bitterHatredTarget(foe) && inChallenge ? 1 : 0) // NEEDS HOOK (stat has no foe)
// p.39 Tzarina's Guardian: 3+ Look Out, Sir! for Ice Queen in close combat if Naryska is in her unit. NEEDS HOOK (hit allocation).
export const tzarinasGuardianSave = (host) => (has(host, "Tzarina's Guardian") || (host?.joined || []).some(c => has(c, "Tzarina's Guardian"))) ? 3 : null
// p.41 Lucky (Stepan Rasin): re-roll one To Hit or To Wound per phase. NEEDS HOOK (per-phase one-shot re-roll): pure.
export function luckyReroll (u, phase, roll) { if (u.status?.kslLuckyPhase === phase) return null; (u.status ||= {}).kslLuckyPhase = phase; return roll() }
// p.41 Hugely Resilient (Ilja): at 0 Wounds roll D6, 4+ stays at 1 Wound (not against outright kills). NEEDS HOOK (death check).
export function hugelyResilient (game, outright) { if (outright) return { survives: false, roll: null }; const roll = d6(game.rng); return { roll, survives: roll >= 4 } }
// p.41 Strength of the Great Bear: forfeits normal attacks for one with Multiple Wounds (D6) and Ignores Armour Saves.
export const GREAT_BEAR_ATTACK = { multipleWounds: 'D6', rules: ['Ignores Armour Saves'] }
// p.42 The Red Thirst: after killing in close combat, D6 at end of phase, 5+ recovers a Wound (not vs Animated Construct, Daemonic, Forest Spirit, Vampiric).
export function redThirst (game, killed, foe) {
  if (!killed || ['Animated Construct', 'Daemonic', 'Forest Spirit', 'Vampiric'].some(r => has(foe, r))) return { roll: null, heals: false }
  const roll = d6(game.rng); return { roll, heals: roll >= 5 }
}
// p.42 Vampiric: -1 To Wound against Ulrika unless Magical or Flaming Attacks. NEEDS HOOK (toWound registers under the attacker's army).
export const vampiricWoundPenalty = ({ magical, flaming }) => (magical || flaming ? 0 : -1)
// p.42 The Dancing Blade: enemies targeting her in close combat re-roll successful hits. NEEDS HOOK (defender-side re-roll).
export const dancingBladeForcesReroll = u => has(u, 'The Dancing Blade')
// p.33 Bearfathers Ward: Regeneration (5+) at two Wounds left, (3+) at one.
export const ursunsWard = u => { const w = alive(u).reduce((a, m) => a + m.wounds, 0); return w === 1 ? 'Regeneration (3+)' : w === 2 ? 'Regeneration (5+)' : null }
// p.4 Lore attribute Frost Shield: each successful Ice cast gives the caster and their unit Natural Armour (6+) until the next Magic phase (not vs Flaming).
export function frostShield (wizard) { for (const c of carriers(wizard)) (c.status ||= {}).kslFrostShield = true; return wizard }

registerArmy(SLUG, {
  rulesOf: (g, u) => {
    const out = []; const game = g || currentGame()
    if (byOurBloodStubborn(game, u)) out.push('Stubborn') // p.3
    if (isCavalry(u) && has(u, 'Glorious Charge') && u.status?.charged) out.push('Fear') // p.3
    const cs = carriers(u)
    if (cs.some(c => has(c, 'The Courage of Sacrifice'))) out.push('Stubborn') // p.11
    if (cs.some(c => has(c, 'Beloved of Frostland'))) out.push('Stubborn') // p.32
    if (cs.some(c => has(c, 'Commander of the Gryphon Legion'))) out.push('Stubborn') // p.40
    if (nameIs(u, /gryphon/i) && cs.some(c => has(c, 'Protectors of the Khan-queen'))) out.push('Cold-blooded (Break tests)') // p.32
    if (cs.some(c => has(c, 'Blaze of Devotion'))) out.push('Flaming Attacks') // p.33
    if (cs.some(c => has(c, 'Gulyas'))) out.push('Regeneration (6+)') // p.36
    const ward = has(u, "Bearfathers Ward") ? ursunsWard(u) : null
    if (ward) out.push(ward) // p.33
    if (has(u, 'Vampiric')) out.push('Fear', 'Immune to Psychology') // p.42
    if (nameIs(u, /kossars/i) && (u.status?.kslMark || /Mark of the Bear God/i.test((u.options || []).map(o => o?.name ?? o).join(' ')))) out.push('Devastating Charge') // p.31
    const pr = PRAYERS[u.status?.kslPrayer]
    if (pr?.rules) out.push(...pr.rules) // p.11
    if (u.status?.kslDrunk) out.push(u.status.kslDrunk) // p.23
    if (u.status?.kslFrostShield && !out.some(r => r.startsWith('Natural Armour'))) out.push('Natural Armour (6+)') // p.4 (not against Flaming Attacks: NEEDS HOOK)
    if (game && u.placed !== false) {
      if (friends(game, u).some(c => c !== u && has(c, 'Tyrant') && near(c, u, 12))) out.push('Cold-blooded') // p.37
      if (friends(game, u).some(c => c !== u && c.entryId === 'chekists' && has(c, 'Not A Step Back') && near(c, u, 6))) out.push('Cold-blooded') // p.21
    }
    return out
  },
  extraAttacks: (g, u) => (u.status?.kslPrayer === 'tor' ? 1 : 0), // p.11 Tor's Battle Hymn (the extra Attack goes to the front model)
  toHitShot: (g, u, ctx) => (has(u, 'Steady in the Ranks') && standingShot(g, u, ctx?.foe) ? 1 : 0), // p.3
  rerollPanic: (g, u) => tzarinaNear(g || currentGame(), u), // p.32
  rerollHit: (g, u, ctx) => ctx?.shooting !== true && (has(u, 'The Dancing Blade') || (has(u, 'Bitter Hatred') && bitterHatredTarget(ctx?.foe))), // p.42; p.35 Bitter Hatred (every round, not just the first)
  hates: (g, u, ctx) => has(u, 'Bitter Hatred') && bitterHatredTarget(ctx?.foe), // p.35
  steadfastRank: (g, u) => byOurBloodSteadfast(u), // p.3 By Our Blood: Steadfast in the first round even with fewer ranks
  // p.3 Fury of Bearfather: must always pursue: the Restraint test is made impossible to pass (Leadership -20)
  restrain: (g, u, ctx) => (ctx?.stage === 'restrain' && mustPursue(u) ? { ld: -20 } : undefined),
  turnStart: (g) => {
    for (const u of g?.units || []) {
      if (u.army !== SLUG || u.side !== g.active || !live(u)) continue
      if (u.status) { delete u.status.kslPrayer; delete u.status.kslMoveBonus; delete u.status.kslFrostShield } // p.11, p.4 (until the next turn / Magic phase)
      if (has(u, 'Drunken Stupor')) { // p.23
        const roll = d6(g.rng); u.status ||= {}; u.status.kslDrunk = drunkenStupor(roll); u.status.kslDrunkRoll = roll
        g.log?.push?.({ kind: 'roll', text: `${u.name}: Drunken Stupor rolled ${roll}: ${u.status.kslDrunk || 'acts as normal'} (WAP Frostland p.23)` })
      }
    }
  }
})

// Also wired in the hooks sweep: By Our Blood Steadfast p.3 (steadfastRank), Fury of Bearfather p.3 (restrain: Ld -20 so the Restraint test fails and the unit pursues),
// Bitter Hatred p.35 (hates + rerollHit against Chaos armies).
// NEEDS HOOK (still missing, why):
//  - Glorious Charge disengage p.3, Trappers p.22, Heart Strike p.12, Pathfinder p.12 (deployment hook runs after placing), Not A Step Back shot p.21: no post-combat choice,
//    terrain-entry, missile Killing Blow or flee-event hook.
//  - Bitter Hatred +1 Strength in a challenge p.35 and its forced challenges (stat has no foe / challenge state), Tzarina's Guardian p.39 (hit allocation),
//    Lucky p.41 (one re-roll per phase: rerollHit cannot be limited to one die), Hugely Resilient p.41 (no death-check hook), Strength of the Great Bear p.41 (weapon profile),
//    Red Thirst p.42 (modelsSlain runs for the victim's army, not the killer's), Vampiric -1 To Wound p.42 and Dancing Blade enemy re-roll p.42 (defender-side
//    toWound / rerollHit do not exist), Firefather's +D3 Movement p.11 (no Movement stat hook).
//  - Mobile Fortress p.27 (unit rebuild), Frost Shield versus Flaming Attacks p.4, Elemental Breath p.34 (breath weapon mapping).
