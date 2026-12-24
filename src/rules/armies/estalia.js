// Estalia army rules (WAP Estalia, sources/text/estalia.txt). Reaches the engine only through the registry (index.js).
// Mechanical now (registered hooks):
//   rulesOf      -> Tactical Supremacy p.3 (Disciplined), Impale p.3 (Mighty Blow (1) on the charge), Blessing of Myrmidia p.9 (Always Strikes First,
//                   the model and its unit), Holy Fervour p.12 (Humans within 6" of a War Altar), Battle Prayers p.9 (Spear: AP (1) + Magical Attacks),
//                   Duelling Techniques p.10 (Defence Parry (5+), Perforation Killing Blow), Ogre Charge p.28 (Impact Hits (1) on the charge),
//                   Grand Master p.31 (Immunity (Psychology)), upgrades pp.11-12 and p.21 (Shredding Talons, Swooping Strike), magic items p.4-5
//   toHit        -> Skill of Combat p.9 (+1 close combat), Figuera's Rapier p.4 (+1)
//   toHitAgainst -> Scintillating Shield p.5 (-1 to hit the bearer)
//   enemyAura    -> Knights of the Blazing Sun p.21 (-1 WS and BS on the unit they charged)
//   rerollWound  -> Knights of the Righteous Spear p.21 (only the turn they charged); Maestro p.10 Face Me (in a challenge)
//   rerollHit    -> Maestro p.10 (in a challenge), Lance of Rectitude p.4 (close combat)
//   rerollPanic  -> Living Saint p.30 (units within 12" of Isabella)
//   hates        -> Avenger p.33 (Diego Montoya against the enemy character he chose)
//   wards        -> Insane Luck p.36 (Don Lomente 3+), Amulet of Dawn p.5, Rat Catcher's Charm no, Sacred items as listed below
//   stat         -> Inner Circle p.31 (+1 S, +1 I), Fencer's Blades p.4 (WS 10), Mace of Sacrifice p.4 (+2 S)
//   extraAttacks -> Quick Strikes p.10 (+D3, rolled once when chosen), Sword of Talabaro p.4 (+1 until a Leadership test is failed)
//   leadership   -> Sword of Talabaro p.4 (+1)
//   channel      -> Staff of Arcane Draining p.5 (+1 dispel dice from the bearer's channelling)
//   toHitShotAgainst -> Scintillating Shield p.5 vs missiles; impactStrength + steadfastRank -> Ogre Charge p.28
//   turnStart    -> Battle Prayers p.9 end at the start of your next turn (they are made only when the player picks one: pray(), ui/phases.js)
// Pure functions written but NOT wired: see NEEDS HOOK at the end of the file.
import { registerArmy } from './index.js'
import { d3, d6 } from '../dice.js'
import { say } from '../game.js'
import { distanceBetween } from '../units.js'

const SLUG = 'estalia'
const norm = s => String(s).replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
const names = u => [...(u?.special || [])].map(norm)
export const has = (u, n) => { const l = n.toLowerCase(); return names(u).some(r => { r = r.toLowerCase(); return r === l || r.startsWith(l + ' (') }) }
const live = c => !!c && !c.status?.removed && !c.status?.fleeing && (c.models || []).some(m => m.wounds > 0)
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const itemIds = u => [...(u?.items || []), u?.banner, ...(u?.champItems || [])].filter(Boolean).map(slug)
export const hasItem = (u, id) => itemIds(u).some(i => i === id || i.endsWith('-' + id) || i.endsWith(':' + id))
const optText = u => [...(u?.options || []), ...(u?.upgrades || [])].map(o => String(o?.name ?? o)).join(' | ') + ' | ' + [u?.equipment, u?.equipmentText].flat().filter(x => typeof x === 'string').join(' ')
export const takes = (u, re) => re.test(optText(u))
const nameOf = u => `${u?.name || ''} ${u?.entryId || ''}`
const near = (a, b, r) => distanceBetween(a, b) <= r
const turnKey = g => `${g?.round}:${g?.active}`
const withJoined = u => [u, ...(u?.joined || []).filter(live)]
const ldOf = u => Math.max(0, ...(u?.models || []).filter(m => m.wounds > 0).map(m => m.profile?.Ld ?? 0))
const isHuman = u => /human/i.test((u?.troopTags || []).concat(u?.troopType || []).join(' '))
const isBovine = u => /bovine/i.test((u?.troopTags || []).concat(u?.troopType || [], u?.mount || '').join(' ')) || /aurochs|bull/i.test(nameOf(u))
const status = u => (u.status ||= {})

// ---- BATTLE PRAYERS, p.9 ----
export const PRAYERS = ['Skill of Combat', 'Shield of Myrmidia', 'Spear of Myrmidia']
const isPriest = u => has(u, 'Battle Prayers of Myrmidia') || /priest|isabella/i.test(nameOf(u)) && has(u, 'Blessing of Myrmidia')
// p.9 Blessing of Myrmidia: the model and any unit it is in; p.12 Holy Fervour: Human units within 6" of a War Altar of Myrmidia.
const blessed = (g, u) => withJoined(u).some(c => has(c, 'Blessing of Myrmidia')) ||
  (isHuman(u) && (g?.units || []).some(a => a.side === u.side && live(a) && has(a, 'Holy Fervour') && (a === u || near(a, u, 6))) ) ||
  (u.joinedHost ? withJoined(u.joinedHost).some(c => has(c, 'Blessing of Myrmidia')) : false)
// p.9: the prayer affects the priest and any unit they are with (p.12 Power of Myrmidia: also units within 6" of the altar, p.30 Isabella: within 12").
export const prayerTargets = (g, priest) => {
  const t = new Set([priest, ...(priest.joinedHost ? [priest.joinedHost] : [])])
  const reach = has(priest, 'Living Saint') ? 12 : (has(priest, 'Holy Fervour') || takes(priest, /altar of myrmidia/i) || /altar/i.test(nameOf(priest))) ? 6 : 0
  if (reach) for (const u of g?.units || []) if (u.side === priest.side && live(u) && near(u, priest, reach)) t.add(u)
  return [...t]
}
// p.9 Battle Prayers: at the start of your turn, a Leadership test on own unmodified Leadership (2D6, equal or under); passed = answered.
// p.30 Living Saint: Isabella may re-roll the failed test. One prayer per unit at a time: a new one replaces the old.
export function pray (game, priest, prayer) {
  if (!has(priest, 'Battle Prayers of Myrmidia') || priest.status?.fleeing) return { ok: false, reason: 'cannot pray' }
  if (!PRAYERS.includes(prayer)) return { ok: false, reason: 'no such prayer chosen' } // the player chooses; no default pick
  const ld = ldOf(priest); let a = d6(game.rng), b = d6(game.rng), roll = a + b, passed = roll <= ld, rerolled = false
  if (!passed && has(priest, 'Living Saint')) { a = d6(game.rng); b = d6(game.rng); roll = a + b; passed = roll <= ld; rerolled = true }
  say(game, 'roll', `${priest.name}: Battle Prayer (${prayer}), Leadership test 2D6 ${roll} against ${ld}${rerolled ? ' (re-rolled, Living Saint p.30)' : ''}: ${passed ? 'answered' : 'unanswered'} (WAP Estalia p.9).`)
  if (passed) for (const u of prayerTargets(game, priest)) status(u).prayer = { name: prayer, key: turnKey(game) }
  return { ok: true, passed, roll, ld, prayer, rerolled }
}
const prayerOf = u => u?.status?.prayer?.name || (u?.joinedHost?.status?.prayer?.name) || null
// p.9 Shield of Myrmidia: a 6+ armour save (NEEDS HOOK: the 'save' hook is not read for armour saves; this is the value to use).
export const prayerArmourSave = u => (prayerOf(u) === 'Shield of Myrmidia' ? 6 : null)

// ---- MAESTRO, p.10 ----
export const TECHNIQUES = ['Quick Strikes', 'Defence', 'Perforation']
// p.10 Duelling Techniques: chosen at the start of each round of close combat; not the same two rounds running. Quick Strikes: +D3 Attacks (rolled once, kept).
export function duellingTechnique (game, u, tech) {
  if (!has(u, 'Duelling Techniques')) return null
  const st = status(u)
  if (!TECHNIQUES.includes(tech) || tech === st.technique) return null
  st.technique = tech; st.techniqueAttacks = tech === 'Quick Strikes' ? d3(game.rng) : 0
  say(game, 'good', `${u.name}: Duelling Technique ${tech}${tech === 'Quick Strikes' ? ` (+${st.techniqueAttacks} Attacks)` : ''} (WAP Estalia p.10).`)
  return tech
}
// p.10 Face Me, You Coward!: a Maestro must issue and accept Challenges (needs hook: challenge declaring is engine-side).
export const mustChallenge = u => has(u, 'Face Me, You Coward!') || has(u, 'Face Me') || /maestro/i.test(nameOf(u))
// p.10: refused challenge: the one enemy character in the unit takes a Psychology test (2D6 against Leadership); failed = must accept.
export function forceChallenge (game, enemyChar) { const r = d6(game.rng) + d6(game.rng); const ld = ldOf(enemyChar); const failed = r > ld; say(game, failed ? 'good' : 'bad', `Face Me, You Coward!: ${enemyChar.name} Psychology test 2D6 ${r} against ${ld}: ${failed ? 'must accept the challenge' : 'may refuse'} (WAP Estalia p.10).`); return { failed, roll: r, ld } }

// ---- ARMY RULES, p.3 (pure, no hook) ----
// p.3 Countermarch Fire: a front-rank model ignores Ponderous when moving if a friendly model with the rule stands in base contact behind it.
export const ignoresPonderous = (u, { backedUp = true } = {}) => has(u, 'Countermarch Fire') && !!backedUp
// p.3 Tactical Supremacy: charged in the Movement phase, chose Hold, not in combat: Leadership test, pass = immediate turn (formation change).
export function tacticalTurn (game, u) {
  if (!has(u, 'Tactical Supremacy') || u.status?.engaged) return { ok: false }
  const r = d6(game.rng) + d6(game.rng); const ld = ldOf(u); const passed = r <= ld
  say(game, passed ? 'good' : 'bad', `${u.name}: Tactical Supremacy, Leadership test 2D6 ${r} against ${ld}: ${passed ? 'may turn at once' : 'stays as it is'} (WAP Estalia p.3).`)
  return { ok: true, passed, roll: r, ld }
}
// p.3 Tercio Formation: flanks and rear fire too; no flank/rear (Disruption, combat resolution) if it has not moved; -1 rank bonus per flank/rear arc engaged.
export const tercioArcs = u => (has(u, 'Tercio Formation') ? ['front', 'left', 'right', 'rear'] : ['front'])
export const tercioNoFlanks = (u, moved) => has(u, 'Tercio Formation') && !moved
export const tercioRankPenalty = (u, engagedArcs) => (has(u, 'Tercio Formation') ? (engagedArcs || []).filter(a => a !== 'front').length : 0)
// p.3 Support Fire: shooters within 3" of a Tercio that is charged may Stand and Shoot for it on a Leadership test (no -1), re-rollable with a Leader.
export const canSupportFire = (shooter, tercio) => /crossbow|arquebus|musket/i.test(nameOf(shooter)) && has(tercio, 'Tercio Formation') && near(shooter, tercio, 3)
// p.18 Close Formation (Almogavars): regular or skirmish formation, again at every Reform.
export const closeFormations = u => (has(u, 'Close Formation') ? ['regular', 'skirmish'] : [])
// p.23 Caracole (Conquistadors): shoot to the flanks, up to two files either side. p.24 Guerrilla Fighters (Mountain Bandits): move back after shooting.
export const caracoleFlankFiles = u => (has(u, 'Caracole') ? 2 : 0)
export const guerrillaFightersMove = (u, { charged, marched, fled }) => (has(u, 'Guerrilla Fighters') && !charged && !marched && !fled ? u.models?.[0]?.profile?.M ?? 0 : 0)
// p.28 Ogre Charge: Impact Hits (1), Strength + current rank bonus; counts one more rank for Steadfast on the turn it charges.
export const ogreChargeStrength = (u, rankBonus, s) => (has(u, 'Ogre Charge') && u.status?.charged ? s + rankBonus : s)
export const ogreChargeSteadfastRanks = (u, ranks) => (has(u, 'Ogre Charge') && u.status?.charged ? ranks + 1 : ranks)
// p.29 Bull Run (Fire Bulls): lit by the Picadors at the start of a Movement phase; then Flaming Attacks, Immunity (Psychology), Random Movement (3D6).
export function lightBulls (game, u) {
  if (!has(u, 'Bull Run') || u.status?.bullsLit) return false
  u.status.bullsLit = true; say(game, 'good', `${u.name}: the Bulls' horns are lit (WAP Estalia p.29).`); return true
}
export const bullRunRules = u => (has(u, 'Bull Run') && u.status?.bullsLit ? ['Flaming Attacks', 'Immunity (Psychology)', 'Random Movement (3D6)'] : [])
// p.31 Santiago: each Wound he causes in close combat counts as D3 Wounds for combat resolution.
export function championOfEstalia (game, u, wounds) { if (!/santiago/i.test(nameOf(u)) && !has(u, 'Champion of Estalia')) return wounds; let t = 0; for (let i = 0; i < wounds; i++) t += d3(game.rng); return t }
// p.33 Diego Montoya: choose an enemy character at the start of the game: Hatred, and the target re-rolls successful To Wound against him (needs hook).
export function chooseTarget (u, foe, rule) { if (rule === 'Avenger' || rule === 'Mark of Death') status(u)[rule === 'Avenger' ? 'avengerTarget' : 'markTarget'] = foe?.id; return foe?.id }
// p.35 Don Lomente: moves at the nearest Monster/building in sight (needs hook: forced movement).
export const tiltsAtWindmills = u => /lomente/i.test(nameOf(u))
// p.36 Maria de Salvo: Killing Blow against her chosen character.
export const mariaKillingBlow = (u, foe) => /maria/i.test(nameOf(u)) && !!foe && u.status?.markTarget === foe.id
// p.4 Relic Sword: always wounds on a 3+ unless the number needed is already lower. p.4 Sword of the Vendetta: chosen enemy hit and wounded on 2+.
export const relicSwordWound = needed => Math.min(needed, 3)
// p.5 Amulet of Dawn: Magical Ward equal to game turn + 1; no effect on turn 6.
export const amuletOfDawnWard = turn => (turn <= 5 ? turn + 1 : null)
// p.4 Mace of Sacrifice: at the end of the close combat phase roll a D6, a 6 = the wielder loses an unsaveable Wound.
export function maceBackfire (game, u) { if (!hasItem(u, 'mace-of-sacrifice')) return false; const r = d6(game.rng); say(game, r === 6 ? 'bad' : 'good', `${u.name}: Mace of Sacrifice D6 ${r}${r === 6 ? ', suffers a Wound, no saves' : ''} (WAP Estalia p.4).`); return r === 6 }
// p.4 Spear of Righteousness: at the start of each combat round, D3 added to WS, S, A and I until the end of the turn.
export function spearOfRighteousness (game, u) { if (!hasItem(u, 'spear-of-righteousness')) return 0; const n = d3(game.rng); say(game, 'good', `${u.name}: Spear of Righteousness +${n} WS, S, A, I (WAP Estalia p.4).`); return n }
// p.4 Sword of Talabaro: +1 Ld and A, lost when the wielder fails a Leadership test (call when that happens).
export const talabaroFailed = u => { if (hasItem(u, 'sword-of-talabaro')) status(u).talabaroLost = true }
// p.5 Aegis of the Maiden: one use, brought back with 1 Wound where it fell.
export function aegisRevive (game, u) { if (!hasItem(u, 'aegis-of-the-maiden') || u.status?.aegisUsed) return false; u.status.aegisUsed = true; say(game, 'good', `${u.name}: Aegis of the Maiden, back with 1 Wound (WAP Estalia p.5).`); return true }

// ---- rules granted ----
export function grants (game, u) {
  const out = []
  const charged = !!u.status?.charged
  if (has(u, 'Tactical Supremacy')) out.push('Disciplined') // p.3
  if (has(u, 'Impale') && charged && isBovine(u)) out.push('Mighty Blow (1)') // p.3
  if (has(u, 'Impale') && charged && !isBovine(u) && /bull|aurochs/i.test(nameOf(u))) out.push('Mighty Blow (1)') // p.3 (bull riders: the mount is the Bovine)
  if (blessed(game, u)) out.push('Always Strikes First') // p.9, p.12
  const pr = prayerOf(u)
  if (pr === 'Spear of Myrmidia') out.push('Armour Piercing (1)', 'Magical Attacks') // p.9
  if (u.status?.technique === 'Defence') out.push('Parry (5+)') // p.10
  if (u.status?.technique === 'Perforation') out.push('Killing Blow') // p.10
  if (has(u, 'Ogre Charge') && charged) out.push('Impact Hits (1)') // p.28
  if (has(u, 'Grand Master') || withJoined(u).some(c => has(c, 'Grand Master'))) out.push('Immunity (Psychology)') // p.31 (Juan and the Righteous Spear unit he joins)
  if (mariaKillingBlow(u, null)) out.push('Killing Blow')
  out.push(...bullRunRules(u))
  if (takes(u, /shredding talons/i)) out.push('Armour Piercing (1)') // p.12
  if (takes(u, /swooping strike/i)) out.push('Devastating Charge') // p.12
  // magic items, pp.4-5
  if (hasItem(u, 'wolfslayer')) out.push('Heroic Killing Blow') // p.4
  if (hasItem(u, 'basilisk-blade') || hasItem(u, 'figueras-rapier')) out.push('Armour Piercing (1)') // p.4
  if (hasItem(u, 'sword-of-fortitude')) out.push('Immunity (Psychology)') // p.4 (the unit too: withJoined at the engine's rulesOf call)
  if (hasItem(u, 'shield-of-honour')) out.push('Parry (5+)') // p.5
  if (hasItem(u, 'shield-of-the-wolf-rampant')) out.push('Fear') // p.5
  if (hasItem(u, 'cuirass-of-the-blazing-sun')) out.push('Immunity (Flaming Attacks)') // p.5
  if (hasItem(u, 'cape-of-velacruz')) out.push('Immunity (Impact Hits, Stomp)') // p.5
  if (hasItem(u, 'rat-catchers-charm')) out.push('Immunity (Poisoned Attacks)', 'Regeneration (6+)') // p.5
  if (hasItem(u, 'morion-of-the-eagle') && charged) out.push('Always Strikes First', 'Devastating Charge') // p.5
  if (hasItem(u, 'armour-of-virtue')) out.push('Cold-Blooded') // p.31 (Break tests only: also testDice)
  for (const c of u.joined || []) if (live(c) && hasItem(c, 'sword-of-fortitude') && !out.includes('Immunity (Psychology)')) out.push('Immunity (Psychology)') // p.4
  return out
}
const wardsOf = (g, u) => {
  const w = []
  if (/lomente/i.test(nameOf(u))) w.push({ value: 3, source: 'Insane Luck, 3+ invulnerable save (WAP Estalia p.36)' })
  if (hasItem(u, 'amulet-of-dawn')) { const v = amuletOfDawnWard(g?.round ?? 1); if (v) w.push({ value: v, source: `Amulet of Dawn, Magical Ward (${v}+) (WAP Estalia p.5)` }) }
  if (hasItem(u, 'blessed-cuirass')) w.push({ value: 4, source: 'Blessed Cuirass, Magical Ward (4+, re-rollable) (WAP Estalia p.30)' })
  if (has(u, 'Magical Ward') && /war altar/i.test(nameOf(u))) w.push({ value: 4, source: 'War Altar of Myrmidia, Magical Ward (4+) (WAP Estalia p.12)' })
  return w
}
const inChallenge = u => !!u.status?.inChallenge
const livingSaintNear = (g, u) => (g?.units || []).some(a => a.side === u.side && live(a) && has(a, 'Living Saint') && (a === u || near(a, u, 12)))

registerArmy(SLUG, {
  rulesOf: (g, u) => grants(g, u),
  wards: (g, u) => wardsOf(g, u),
  toHit: (g, u, ctx) => {
    let n = 0
    if (!ctx?.shooting) { if (prayerOf(u) === 'Skill of Combat') n += 1 /* p.9 */; if (hasItem(u, 'figueras-rapier')) n += 1 /* p.4 */ }
    return n
  },
  toHitAgainst: (g, u) => (hasItem(u, 'scintillating-shield') ? -1 : 0), // p.5 (combat only; shooting needs hook)
  toHitShotAgainst: (g, u) => (hasItem(u, 'scintillating-shield') ? -1 : 0), // p.5 Scintillating Shield against missiles
  impactStrength: (g, u, ctx) => (has(u, 'Ogre Charge') && u.status?.charged ? ogreChargeStrength(u, ctx?.rankBonus || 0, 0) : 0), // p.28 Strength + Rank Bonus
  steadfastRank: (g, u) => has(u, 'Ogre Charge') && !!u.status?.charged && ogreChargeSteadfastRanks(u, 0) >= 1, // p.28 one more rank for Steadfast
  rerollHit: (g, u, ctx) => (!ctx?.shooting && (hasItem(u, 'lance-of-rectitude') || (has(u, 'Face Me, You Coward!') && inChallenge(u)))), // p.4, p.10
  rerollWound: (g, u, ctx) => (!ctx?.shooting && ((has(u, 'Knights of the Righteous Spear') || takes(u, /righteous spear/i)) && !!u.status?.charged || (has(u, 'Face Me, You Coward!') && inChallenge(u)))), // p.21, p.10
  rerollPanic: (g, u) => livingSaintNear(g, u), // p.30 (Psychology tests: Panic is the one the engine offers)
  hates: (g, u, ctx) => !!u.status?.avengerTarget && ctx?.foe?.id === u.status.avengerTarget, // p.33
  stat: (g, u, ctx) => {
    const st = ctx?.stat; let n = 0
    if (u.status?.innerCircle || /inner circle/i.test(optText(u))) { if (st === 'S' || st === 'I') n += 1 } // p.31
    if (hasItem(u, 'fencers-blades') && st === 'WS') n += Math.max(0, 10 - (ctx?.model?.profile?.WS ?? 10)) // p.4
    if (hasItem(u, 'mace-of-sacrifice') && st === 'S') n += 2 // p.4
    // (the Spear of Righteousness, p.4, changes the profile itself: rules/armyWiring.js)
    return n
  },
  extraAttacks: (g, u) => (u.status?.technique === 'Quick Strikes' ? u.status.techniqueAttacks || 0 : 0) + (hasItem(u, 'sword-of-talabaro') && !u.status?.talabaroLost ? 1 : 0), // p.10, p.4
  leadership: (g, u) => (hasItem(u, 'sword-of-talabaro') && !u.status?.talabaroLost ? 1 : 0), // p.4
  testDice: (g, u, ctx) => ctx?.kind === 'break' && (hasItem(u, 'armour-of-virtue') || (u.joined || []).some(c => live(c) && hasItem(c, 'armour-of-virtue'))), // p.31
  channel: (g, u, ctx) => (ctx?.kind === 'dispel' && hasItem(u, 'staff-of-arcane-draining') ? 1 : 0), // p.5
  enemyAura: (g, u) => {
    const out = []
    for (const c of g?.units || []) {
      if (c.side === u.side || c.army !== SLUG || !live(c) || !c.status?.charged) continue
      if (!c.engagedWith?.[u.id] && !u.engagedWith?.[c.id]) continue
      if (!takes(c, /blazing sun/i)) continue
      out.push({ what: 'WS', mod: -1, source: 'Knights of the Blazing Sun (WAP Estalia p.21)' }, { what: 'BS', mod: -1, source: 'Knights of the Blazing Sun (WAP Estalia p.21)' })
    }
    return out
  },
  turnStart: g => {
    for (const c of g.units || []) {
      if (c.army !== SLUG || c.side !== g.active || !c.status || !live(c)) continue
      if (c.status.prayer && c.status.prayer.key !== turnKey(g)) c.status.prayer = null // p.9 until the start of your next turn
      if (c.status.technique) { /* p.10 chosen again each combat round */ }
    }
  }
})

// NEEDS HOOK (pure functions above or described, no engine call point yet):
//  - Shield of Myrmidia p.9 (prayerArmourSave): the 'save' hook only improves an existing armour save (damage.js skips it when there is none), so it cannot grant a 6+.
//  - Face Me, You Coward! p.10 (mustChallenge, forceChallenge) and its re-rolls (status.inChallenge is never set by the engine).
//  - Countermarch Fire p.3, Tercio Formation and Support Fire p.3, Close Formation p.18, Caracole p.23, Guerrilla Fighters p.24, Tactical Supremacy turn p.3.
//  - Santiago p.31 D3 wounds for combat resolution (combatResult has no wound count).
//  - Avenger p.33 / Mark of Death p.36 (target chosen at start of game; successful wound re-rolls against Diego; Killing Blow only against the target).
//  - Tilting at Windmills p.35, Bull Run p.29 (random movement), Righteous Charge p.30 (the book never defines it: left unimplemented).
//  - Cuirass of the Blazing Sun p.5 (-1 to Wound against wearer), Scintillating Shield p.5 WS drain, Cape of Velacruz re-rolls,
//    Sword of the Vendetta, Wolfslayer Leadership test, Basilisk Blade backlash, Pistols of the Duel / Staff of Tomas weapon profiles, Custodia of Sanctuary,
//    Aegis of the Maiden (aegisRevive), Mace of Sacrifice backfire (maceBackfire), Spear of Righteousness start-of-round roll (spearOfRighteousness),
//    Gem of Taranto, Temperance Crystal, Living Deadwood Staff, Ring of the Sanctioned Thaumaturge, Estalian standards pp.5-6.
//  - Living Saint p.30: only Panic tests are offered to rerollPanic; Fear/Terror psychology re-rolls need a wider hook.
//  - Item wiring (items.js, not touched): the magic-item entries above (pp.4-6).

// WAP Estalia p.9 (Shield of Myrmidia): the prayer gives a 6+ armour save even to a unit with none (grantSave hook).
registerArmy(SLUG, {
  grantSave: (g, u) => (prayerArmourSave(u) ? [{ kind: 'armour', value: prayerArmourSave(u), source: 'Shield of Myrmidia (WAP Estalia p.9)' }] : [])
})
