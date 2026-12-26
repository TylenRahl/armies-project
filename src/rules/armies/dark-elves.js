// Dark Elf army rules (WAP Dark Elves v3.1, sources/text/dark-elves.txt). Reaches the engine only through the registry (index.js).
// Mechanical here: Elven Grace (Dodge 6+ in close combat, not against first strikers), Hatred (High Elves) via the engine,
//   Eternal Hatred (Hatred against everybody), Murderous Prowess (re-roll 1s To Wound in close combat), Spellqueen's Blessing (+1 to
//   cast), Cursed Coven (+1 to cast per 5 models), Orgy of Slaughter, Dance of Death + Trial of Blades + Paragon of Slaughter
//   (High Gladiatrix, Sisters of Slaughter), At Them, You Curs!, Idol of Worship, Enchanting Beauty, Impale, Altar of Murder,
//   printed Magical Ward (n+) rules (Doomfire Warlocks, Avatar, Seer Queen, Cauldron), and a few simple items and standards
//   (Banner of Shadowland, Banner of Cold Blood, Dread Banner, Standard of City Temple, Standard of Dark City, Sea Serpent Standard,
//   Deathmask, Black Amulet, Heart-stone of Darkness, Crown of Black Iron).
// Also wired in the engine-hooks round: Murder Cult joining limits (joinCheck), Dance of Death Dodge re-rolls (rerollSave, see its note).
// NEEDS HOOK / not built (still missing): Harness Shadow (no hook reads the TARGET's army on a shooting roll), Slavers (pursuit/flee
//   hook adds inches, it cannot re-roll the highest flee die), Show no Weakness (no per-unsaved-wound combat result hook), Blood Rites,
//   Blessings of Murder, Slavemaster and Fight and Flight (no pure function exists yet: the turnStart/rulesOf hooks could carry them),
//   Dance of Death's "no Rank Bonus / no Parry" on a chosen enemy (combatStart exists but nothing reads a rank-bonus/parry flag).
// NOT mechanical (logged text for the players): (Sea Dragon Cloak: Natural Armour 5+ against missiles, rules/damage.js saveFor),
//   Cold One Stupidity from the Blood Banner, mount upgrades (Manticore, War Hydra).
import { registerArmy } from './index.js'
import { distanceBetween } from '../units.js'
import { elvenGraceWard } from './high-elves.js'

const norm = s => String(s).replace(/[’‘]/g, "'")
const names = u => [...(u?.special || [])].map(norm)
const has = (u, n) => names(u).some(r => r === n || r.startsWith(n + ' ('))
// a rule printed with a restriction like "Elven Grace (Slave Master only)" applies to one model, not the unit
const wholeUnit = (u, n) => names(u).includes(n)
const alive = u => !u?.status?.removed && (u?.models || []).some(m => m.wounds > 0)
const liveModels = u => (u?.models || []).filter(m => m.wounds > 0).length
const withJoined = u => [u, ...(u?.joined || []).filter(alive)]
const item = (u, id) => withJoined(u).some(x => (x.items || []).some(i => String(i).replace(/^dark-elves:/, '') === id))
const carries = (u, id) => (u?.items || []).some(i => String(i).replace(/^dark-elves:/, '') === id)
const hostOf = (g, c) => (g?.units || []).find(h => (h.joined || []).includes(c)) || null
const isDE = u => u?.army === 'dark-elves'
const friendsOf = (g, u) => (g?.units || []).filter(c => c.side === u.side && c.placed && alive(c) && !c.status?.fleeing)

// WAP Dark Elves p.3 (Murder Cult): a Murder Cult may only join Murder Cult units (not Hidden deployers); a non-Murder Cult may not join them.
// Returns a reason it may not, or null. Written and tested but not wired (the engine has no join hook).
export function joinProblem (c, host) {
  if (has(c, 'Murder Cult') && !has(host, 'Murder Cult') && !c.status?.hidden) return `${c.name} is a Murder Cult: it may only join Murder Cult units (WAP Dark Elves p.3)`
  if (!has(c, 'Murder Cult') && has(host, 'Murder Cult')) return `${c.name} is not a Murder Cult: it may not join Murder Cult units (WAP Dark Elves p.3)`
  return null
}

// WAP Dark Elves p.3 (Eternal Hatred): Hatred in addition to Hatred (High Elves), i.e. against every enemy. p.16 (Orgy of Slaughter,
// Disciple of Murder): the model and any unit they join gain Hatred. p.10 (Banner of Shadowland): friendly Dark Elves within 12" of the
// standard gain Eternal Hatred.
export function hatesAll (g, u) {
  if (has(u, 'Eternal Hatred') || has(u, 'Orgy of Slaughter')) return true
  if ((u.joined || []).some(c => alive(c) && has(c, 'Orgy of Slaughter'))) return true
  if (g && isDE(u) && friendsOf(g, u).some(c => item(c, 'banner-of-shadowland') && distanceBetween(c, u) <= 12)) return true
  return false
}

// WAP Dark Elves p.17 / p.26 (Dance of Death): Dodge (5+) in close combat (re-rolling failed Dodges is not wired). A Dodge cannot be used
// against enemies that attack first (WAP Rulebook p.45): same check as Elven Grace.
function dodgeWard (u, ctx, value, label, page) {
  const w = elvenGraceWard({ special: [...(u.special || []), 'Elven Grace'], models: u.models }, ctx)
  return w ? { value, dodge: true, source: `${label}, Dodge (${value}+) (WAP Dark Elves p.${page})` } : null
}

// WAP Dark Elves p.3 (Spellqueen's Blessing): +1 casting bonus. p.32 (Cursed Coven): +1 more per 5 models with the rule in the unit.
export const castBonus = u => (has(u, "Spellqueen's Blessing") ? 1 : 0) + (has(u, 'Cursed Coven') ? Math.floor(liveModels(u) / 5) : 0)

// WAP Dark Elves p.17 (The Trial of Blades): +1 To Hit and To Wound if a foe model in contact has WS 5+ and/or S 4+.
const trialOfBlades = (u, foe) => has(u, 'The Trial of Blades') && (foe?.models || []).some(m => m.wounds > 0 && ((m.profile?.WS ?? 0) >= 5 || (m.profile?.S ?? 0) >= 4))

// WAP Dark Elves p.14 / p.44 (At Them, You Curs!): a Fleetmaster (or Corsair Lord) joined to Raider Fleet Corsairs: both may re-roll 1s To Hit.
const curs = u => has(u, 'At them, you Curs!') || has(u, 'At Them, You Curs!')
export function atThemYouCurs (g, u) {
  if (curs(u)) { const h = hostOf(g, u); return !!h && h.entryId === 'raider-fleet-corsairs' }
  return u.entryId === 'raider-fleet-corsairs' && (u.joined || []).some(c => alive(c) && curs(c))
}

registerArmy('dark-elves', {
  // p.24 Slaves, p.35 War Hydra, p.36 Sea Beast: "Elven Grace (Slave Master only)" and the like. The unit-level special set holds both the
  // plain and the "(... only)" name, so the plain one would cover every Slave. Drop it: only the one model has the rule, and models
  // are not told apart by the hooks (the Slave Master / Apprentice goes without it: a small loss, not a gain for 20 Slaves).
  fieldUnit: (g, u) => {
    for (const r of [...(u.special || [])]) {
      const m = /^(.*) \((?:[\w']+ ?)*only\)$/.exec(norm(r))
      if (m && u.special.has?.(m[1])) u.special.delete(m[1])
    }
  },
  // p.3 Murder Cult: Murder Cults join only Murder Cult units and vice versa (runs for the character's and the host's army)
  joinCheck: (g, u, ctx) => { const p = ctx?.character && ctx?.host ? joinProblem(ctx.character, ctx.host) : null; return p ? [p] : [] },
  // p.17 / p.26 Dance of Death: failed Dodge saves may be re-rolled (ctx.dodge marks a Dodge ward roll).
  rerollSave: (g, u, ctx) => has(u, 'Dance of Death') && ctx?.kind === 'ward' && !!ctx?.dodge && !!g?.combatAttacker, // only Dodge saves (ctx.dodge, set by damage.js saveFor)
  // p.3 Eternal Hatred, p.16 Orgy of Slaughter, p.10 Banner of Shadowland
  hates: (g, u) => hatesAll(g, u),
  // p.3 Murderous Prowess: re-roll all To Wound rolls of 1 in close combat (not the mount: engine passes !g.isMount)
  rerollWound: (g, u, ctx) => wholeUnit(u, 'Murderous Prowess') && !ctx.shooting,
  // p.14 / p.44 At Them, You Curs!
  rerollHit1: (g, u, ctx) => !ctx.shooting && atThemYouCurs(g, u),
  // p.3 Spellqueen's Blessing, p.32 Cursed Coven: casting bonus
  castModifier: (g, u) => castBonus(u),
  // p.17 / p.26 The Trial of Blades
  toHit: (g, u, ctx) => (!ctx.shooting && !ctx.isMount && trialOfBlades(u, ctx.foe) ? 1 : 0),
  toWound: (g, u, ctx) => (!ctx.shooting && trialOfBlades(u, ctx.foe) ? 1 : 0),
  // p.38 Enchanting Beauty (Seer Queen): -1 To Hit against her in close combat; no effect on Immunity (Psychology)
  toHitAgainst: (g, u, ctx) => {
    if (!has(u, 'Enchanting Beauty')) return 0
    return names(ctx.foe).some(r => /^Immunity \(.*Psychology.*\)$/.test(r)) ? 0 : -1
  },
  // p.37 Idol of Worship (Avatar of Murder): friendly Dark Elves within 12" gain +1 Leadership
  leadership: (g, u) => {
    if (!g || !isDE(u) || !u.placed) return 0
    return friendsOf(g, u).some(c => has(c, 'Idol of Worship') && distanceBetween(c, u) <= 12) || has(u, 'Idol of Worship') ? 1 : 0
  },
  // p.10 Banner of Cold Blood: Cold-blooded (3D6 for every test, discarding the highest)
  testDice: (g, u) => item(u, 'banner-of-cold-blood'),
  rulesOf: (g, u, ctx) => {
    const out = []
    // p.20 Impale (Dark Pegasus): Mighty Blow (1) in any turn it charges
    if (has(u, 'Impale') && u.status?.charged) out.push('Mighty Blow (1)')
    // p.17 Paragon of Slaughter: a High Gladiatrix, and Sisters of Slaughter joined by one, gain Armour Piercing (1)
    if (has(u, 'Paragon of Slaughter') || ((ctx?.joined || u.joined || []).some(c => alive(c) && has(c, 'Paragon of Slaughter')) && has(u, 'Dance of Death'))) out.push('Armour Piercing (1)')
    // p.33 Altar of Murder: a unit joined by the Cauldron of Blood gains Stubborn
    if ((ctx?.joined || u.joined || []).some(c => alive(c) && has(c, 'Altar of Murder'))) out.push('Stubborn')
    // p.10 standards, p.9 Deathmask
    if (carries(u, 'dread-banner')) out.push('Fear')
    if (carries(u, 'standard-of-city-temple') || carries(u, 'deathmask')) out.push('Terror')
    if (carries(u, 'standard-of-dark-city')) out.push('Always Strikes First')
    if (carries(u, 'sea-serpent-standard')) out.push('Frenzy')
    return out
  },
  wards: (g, u, ctx) => {
    const out = []
    // p.3 Elven Grace (only when the whole unit has it)
    if (wholeUnit(u, 'Elven Grace')) { const e = elvenGraceWard(u, ctx); if (e) out.push({ value: 6, dodge: true, source: 'Elven Grace, Dodge (6+) (WAP Dark Elves p.3)' }) }
    // p.17, p.26 Dance of Death
    if (has(u, 'Dance of Death') && ctx.phase === 'combat' && !ctx.magical) { const d = dodgeWard(u, ctx, 5, 'Dance of Death', 17); if (d) out.push(d) }
    // (a printed Dodge (X+) is the rulebook's rule: damage.js saveFor)
    // printed Magical Ward (n+): p.32 Doomfire Warlocks 4+, p.36 Avatar 5+, p.38 Seer Queen 6+, p.33 Altar of Murder 6+
    if (has(u, 'Altar of Murder')) out.push({ value: 6, source: 'Altar of Murder, Magical Ward (6+) (WAP Dark Elves p.33)' })
    if (has(u, 'A Thousand and One Dark Blessings')) out.push({ value: 6, source: 'A Thousand and One Dark Blessings, Magical Ward (6+) (WAP Dark Elves p.38)' })
    // p.7 The Black Amulet (4+), Heart-stone of Darkness (4+, close combat only), Crown of Black Iron (5+); the bearer's unit joined is the bearer's
    if (carries(u, 'heart-stone-of-darkness') && ctx.phase === 'combat') out.push({ value: 4, source: 'Heart-stone of Darkness, Magical Ward (4+) in close combat (WAP Dark Elves p.7)' })
    return out
  }
})
