// ARMY RULES CONNECTED TO THE ENGINE (2026-12-11). The army files (rules/armies/*.js) wrote these rules as functions
// that nothing called, because the engine had no place to call them. The places now exist; this file connects them.
// Page citations are on each function in its army file.
import { registerArmy, armyHooks } from './armies/index.js'
import { say } from './game.js'
import * as NO from './armies/norsca.js'
import * as DW from './armies/dogs-of-war.js'
import * as ES from './armies/estalia.js'
import * as OK from './armies/ogre-kingdoms.js'
import * as KI from './armies/kislev.js'
import * as LZ from './armies/lizardmen.js'
import * as TK from './armies/tomb-kings.js'
import * as IN from './armies/kingdoms-of-ind.js'
import * as GC from './armies/grand-cathay.js'
import * as DC from './armies/daemons-of-chaos.js'
import * as NI from './armies/nippon.js'
import * as BM from './armies/beastmen.js'
import * as CD from './armies/chaos-dwarfs.js'
import { applyWounds } from './damage.js'
import { spellHits } from './spells.js'
import { d6, d3 } from './dice.js'
import * as AR from './armies/araby.js'
import * as AL from './armies/albion.js'
import * as HG from './armies/hobgoblins.js'
import { rankBonus } from './combat.js'

const has = (u, n) => [...(u?.special || [])].some(r => r === n || r.startsWith(n + ' ('))
const flag = (u, k, v) => { u.upgradeFlags = { ...(u.upgradeFlags || {}), [k]: v } }
const attackFlag = (u, k, v) => { u.upgradeAttackFlags = { ...(u.upgradeAttackFlags || {}), [k]: v } }
const withJoined = u => [u, ...(u.joined || [])].filter(c => !c.status.removed)
const turnKey = g => `${g.round}:${g.active}`
// Up to `n` lost Wounds come back to models still standing.
function heal (g, u, n, why) {
  let got = 0
  for (const m of u.models) while (got < n && m.wounds > 0 && m.wounds < (m.startW || m.profile?.W || 1)) { m.wounds++; got++ }
  if (got) say(g, 'good', `${why}: ${u.name} regains ${got} Wound${got === 1 ? '' : 's'}.`)
}
// One D6 for each Wound caused; every 6 gives one back.
const healOnSixes = (g, u, n, why) => { let k = 0; for (let i = 0; i < n; i++) if (d6(g.rng) === 6) k++; heal(g, u, k, why) }
// Extra Combat Result points gathered during this round of combat, read back by the combatResult hook.
const addResult = (g, u, n) => { const c = u.status.crExtra; u.status.crExtra = { key: turnKey(g), n: n + (c?.key === turnKey(g) ? c.n : 0) } }
const gathered = (g, u) => withJoined(u).reduce((a, c) => a + (c.status.crExtra?.key === turnKey(g) ? c.status.crExtra.n : 0), 0)
// Charge dice rolled again at the positions in `at`: the new dice go back to charge.js as the roll itself.
function rerollCharge (g, u, ctx, at, why) {
  if (!at.length) return 0
  const dice = [...ctx.dice]
  for (const i of at) dice[i] = ctx.rollDie()
  const kept = ctx.swift ? [...dice].sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0) : Math.max(...dice)
  say(g, 'roll', `${why}: charge dice [${ctx.dice.join(' ')}] re-rolled to [${dice.join(' ')}].`)
  ctx.dice = dice; ctx.kept = kept
  ctx.rerolled = { dice, kept }
  return 0
}
// "May re-roll the lowest die": done when that die is not being kept (nothing to lose) or shows 3 or less
function lowestAt (ctx) {
  const dice = ctx?.dice || []
  if (dice.length < 2) return []
  const low = Math.min(...dice)
  return low < 6 && (dice.length > (ctx.swift ? 2 : 1) || low <= 3) ? [dice.indexOf(low)] : []
}
// The rule itself, not a "(Crew only)" or "(Handler only)" version of it
const hasWhole = (u, n) => has(u, n) && ![...(u.special || [])].some(r => r.startsWith(n + ' (') && /only\)/i.test(r))

// ---- Norsca ----
registerArmy('norsca', {
  fieldUnit: (g, u) => {
    // p.25 Hammer Hand: one more Attack at Strength 8 with Heroic Killing Blow
    const h = NO.hammerHandAttack(u)
    if (h) flag(u, 'extraAttack', { name: h.label, s: h.s, rules: h.rules })
    if (NO.hasItem(u, 'sword-of-rage')) flag(u, 'extraAttackOn6', true) // p.5
    if (NO.beowulfWounds(u)) { const m = u.models[0]; if (m) { m.wounds += 1; m.startW = (m.startW || m.wounds - 1) + 1 } } // p.5
  },
  save: (g, u, ctx) => (ctx?.kind === 'ward' ? 0 : NO.shieldwallSaveBonus(u, ctx || {})), // p.18
  deathSave: (g, u, ctx) => !ctx?.outright && NO.eternalWarrior(g, u), // p.4
  enemyStrengthCap: (g, u) => (NO.hasItem(u, 'gjermundbu-mail-shirt') ? [4] : []), // p.5
  outnumberDenied: (g, u) => NO.noOutnumber(u), // p.6
  chargeReroll: (g, u) => NO.hasItem(u, 'vegvisir') || NO.fenrirChargeReroll(g, u), // p.6, p.34
  woundTaken: (g, u) => { if (has(u, 'Two-headed')) u.status.headHurt = true },
  endOfRound: (g, u) => { if (u.status.headHurt && !u.status.removed) { u.status.headHurt = false; NO.ettinHeadTest(g, u) } } // p.25
})

// ---- Dogs of War ----
registerArmy('dogs-of-war', {
  fieldUnit: (g, u) => {
    if (DW.invincibleToHit(u)) attackFlag(u, 'hitsOn', 2) // p.56
    if (has(u, 'Black Lotus')) attackFlag(u, 'autoWoundOnHit', 6) // p.55
  },
  enemyRerollWound: (g, u) => has(u, 'Grizzled Warrior'), // p.6
  grantSave: (g, u, ctx) => { const v = DW.gutPlateSave(u, (ctx?.arc || 'front') === 'front'); return v ? [{ kind: 'armour', value: v, source: 'Gut-plate' }] : [] }, // p.4
  deathSave: (g, u, ctx) => has(u, 'Difficult to Slay') && !ctx?.outright && DW.difficultToSlay(g, false).survives, // p.46
  rerollHit1: (g, u, ctx) => !!ctx?.shooting && DW.crossbowAccuracy(u, (u.kit?.ranged || []).map(w => w.name || w.key).join(' ')) // p.53
})

// ---- Estalia ----
registerArmy('estalia', {
  fieldUnit: (g, u) => { if ((u.items || []).some(i => /relic-sword/.test(i))) attackFlag(u, 'woundOn', 3) }, // p.4
  endOfRound: (g, u) => { if (u.status.removed) return; if (ES.maceBackfire(g, u)) { const m = u.models.find(x => x.wounds > 0); if (m) m.wounds -= 1 } }, // p.4
  combatStart: (g, u) => {
    if (u.status.spearTurn === `${g.round}:${g.active}`) return
    const n = ES.spearOfRighteousness(g, u) // p.4
    if (!n) return
    u.status.spearTurn = `${g.round}:${g.active}`
    // (what each model really gained, so exactly that comes off again: a characteristic stops at 10)
    u.status.spearDeltas = u.models.map(m => {
      const was = m.profile
      const now = { ...was, WS: Math.min(10, was.WS + n), S: Math.min(10, was.S + n), A: Math.min(10, was.A + n), I: Math.min(10, was.I + n) }
      m.profile = now
      return { WS: now.WS - was.WS, S: now.S - was.S, A: now.A - was.A, I: now.I - was.I }
    })
  },
  turnStart: g => {
    for (const u of (g.units || []).filter(x => x.status?.spearDeltas)) {
      u.models.forEach((m, i) => { const d = u.status.spearDeltas[i]; if (d) m.profile = { ...m.profile, WS: m.profile.WS - d.WS, S: m.profile.S - d.S, A: m.profile.A - d.A, I: m.profile.I - d.I } })
      u.status.spearDeltas = null
    }
  },
  deathSave: (g, u, ctx) => !ctx?.outright && ES.aegisRevive(g, u) // p.5
})

// ---- Ogre Kingdoms ----
registerArmy('ogre-kingdoms', {
  fieldUnit: (g, u) => {
    if (/sword-gnoblar/i.test(JSON.stringify(u.options || []))) { const a = OK.swordGnoblarAttack(); flag(u, 'extraAttack', { name: a.label, s: a.s, rules: [] }) } // p.4
    if (/mawpot/i.test(`${u.mountChoice || ''} ${(u.options || []).join(' ')}`)) flag(u, 'spellRange', 6) // p.19
  },
  halveMultipleWounds: (g, u) => has(u, 'Stone Skeleton'), // p.34
  rerollSave: (g, u) => { if (!OK.useLuckGnoblar(u)) return false; say(g, 'good', `${u.name}'s Luck-Gnoblar: the failed save is re-rolled (WAP Ogre Kingdoms p.4).`); return true } // p.4
})

// ---- Kislev ----
registerArmy('kislev', {
  deathSave: (g, u, ctx) => has(u, 'Hugely Resilient') && !ctx?.outright && KI.hugelyResilient(g, false).survives, // p.41
  enemyRerollHit: (g, u) => KI.dancingBladeForcesReroll(u) // p.42
})

// ---- Lizardmen, Tomb Kings, Kingdoms of Ind, Grand Cathay, Daemons, Nippon, Beastmen, Chaos Dwarfs ----
registerArmy('lizardmen', {
  enemyRerollWound: (g, u) => LZ.mustRerollWound(u) // p.38 Resilient
})
registerArmy('tomb-kings', {
  toHitShotAgainst: (g, u) => TK.cloudOfDust(u, true) // p.15
})
registerArmy('kingdoms-of-ind', {
  // p.10 Poisoned Blood: each Wound lost in close combat, a 6 wounds the one who struck
  woundTaken: (g, u, ctx) => {
    if (ctx?.phase !== 'combat' || !ctx.attacker || ctx.attacker.status.removed) return
    const r = IN.poisonedBlood(g, u, ctx.n)
    if (r.hits) applyWounds(g, ctx.attacker, r.hits, 'Poisoned Blood')
  },
  // p.3 Bad Karma: its 6s To Hit and To Wound are rolled again
  turnStart: g => { for (const u of g.units.filter(x => x.army === 'kingdoms-of-ind')) u.status.reroll6s = IN.badKarma(u) ? 'Bad Karma' : null },
  combatStart: (g, u) => { u.status.reroll6s = IN.badKarma(u) ? 'Bad Karma' : u.status.reroll6s === 'Bad Karma' ? null : u.status.reroll6s }
})
registerArmy('grand-cathay', {
  disruptImmune: (g, u) => GC.bastionDefenders(u), // p.14
  woundTaken: (g, u) => { GC.fuelledByVengeance(g, u) } // p.46
})
registerArmy('daemons-of-chaos', {
  // p.62 Joyous Battle Fury: one more Attack for each round after the first, to 10
  extraAttacks: (g, u) => { if (![...u.special].includes('Joyous Battle Fury')) return 0; const A = u.models[0]?.profile?.A || 1; return DC.joyousFuryAttacks(A, (u.status.roundsInCombat || 0) + 1) - A }
})
registerArmy('nippon', {
  challengeBan: (g, u) => NI.mustAcceptChallenge(u) // p.3
})
registerArmy('beastmen', {
  // p.34 Spurting Bile-blood: each Wound it loses in close combat, a Strength 5 hit on the unit that struck
  woundTaken: (g, u, ctx) => {
    if (ctx?.phase !== 'combat' || !has(u, 'Spurting Bile-blood') || !ctx.attacker || ctx.attacker.status.removed) return
    const n = BM.bileBloodHits(ctx.n)
    if (n) { say(g, 'roll', `${u.name}'s Spurting Bile-blood: ${n} Strength 5 hit${n === 1 ? '' : 's'} on ${ctx.attacker.name}.`); spellHits(g, ctx.attacker, n, 5, 0, { label: 'Bile-blood: ' }) }
  }
})
registerArmy('chaos-dwarfs', {
  // p.3 Blazing Body: attacks that are not magical are at -1 Strength against it
  enemyStrengthCap: (g, u, ctx) => (ctx?.S && !ctx.magical && has(u, 'Blazing Body') ? [Math.max(1, CD.blazingBodyStrength(u, ctx.S, false))] : [])
})

// ---- Wounds caused, flanks, charge dice (second round of connections) ----
registerArmy('daemons-of-chaos', {
  woundDealt: (g, u, ctx) => { if (has(u, 'Life Eater')) healOnSixes(g, u, ctx.n, 'Life Eater') }, // p.55
  // p.55 Undying Hate: slain, a Strength 5 hit that ignores armour on what it was fighting
  unitDestroyed: (g, u) => {
    if (!has(u, 'Undying Hate')) return
    DC.undyingHate(g, u, g.units.filter(f => f.side !== u.side && !f.status.removed && (u.engagedWith?.[f.id] || f.engagedWith?.[u.id])))
  }
})
registerArmy('hobgoblins', {
  woundDealt: (g, u, ctx) => { if (has(u, 'Scavenger')) { const r = HG.scavenger(g, u, ctx.n); heal(g, u, r.regained, 'Scavenger') } }
})
registerArmy('lizardmen', {
  woundDealt: (g, u, ctx) => { LZ.triggerBloodFrenzy(g, u, ctx.n) }, // p.3
  turnStart: g => { for (const u of g.units.filter(x => x.status?.bloodFrenzyUntil != null)) if (!LZ.bloodFrenzied(g, u)) u.status.bloodFrenzyUntil = null }
})
registerArmy('estalia', {
  // p.31 Champion of Estalia: each Wound he causes counts as D3 for combat resolution
  woundDealt: (g, u, ctx) => {
    if (!has(u, 'Champion of Estalia')) return
    let extra = 0
    for (let i = 0; i < ctx.n; i++) extra += d3(g.rng) - 1
    if (extra) { addResult(g, u, extra); say(g, 'roll', `Champion of Estalia: ${ctx.n} Wound${ctx.n === 1 ? '' : 's'} count as ${ctx.n + extra} for combat resolution.`) }
  },
  // p.3 Tercio Formation: a unit that has not moved has no flanks or rear, but loses a rank of bonus for each it is
  // fought in
  flankDenied: (g, u) => has(u, 'Tercio Formation') && !u.status.moved && !u.status.charged,
  disruptImmune: (g, u) => has(u, 'Tercio Formation') && !u.status.moved && !u.status.charged,
  combatResult: (g, u) => {
    const side = has(u, 'Tercio Formation') && !u.status.moved && !u.status.charged ? ES.tercioRankPenalty(u, [...new Set(Object.values(u.engagedWith || {}))]) : 0
    return gathered(g, u) - Math.min(side, side ? rankBonus(g, u) : 0)
  }
})
registerArmy('albion', {
  // p.31 Hero of Albion: +1 combat resolution for each Wound Cormac causes, to +3
  woundDealt: (g, u, ctx) => { if (has(u, 'Hero of Albion')) addResult(g, u, ctx.n) },
  combatResult: (g, u) => AL.heroOfAlbionBonus(gathered(g, u)),
  // p.3 War Fury: 1s on the charge dice are rolled again
  chargeRange: (g, u, ctx) => (hasWhole(u, 'War Fury') ? rerollCharge(g, u, ctx, (ctx.dice || []).map((d, i) => (d === 1 ? i : -1)).filter(i => i >= 0), 'War Fury') : 0)
})
registerArmy('beastmen', {
  // p.30 Consuming Hatred: Wounds it suffers count for its own side's combat result too
  woundTaken: (g, u, ctx) => { if (ctx?.phase === 'combat' && has(u, 'Consuming Hatred')) addResult(g, u, ctx.n) },
  combatResult: (g, u) => gathered(g, u),
  chargeRange: (g, u, ctx) => (BM.slaaneshRerollLowest(u) ? rerollCharge(g, u, ctx, lowestAt(ctx), 'Mark of Slaanesh') : 0) // p.3
})
registerArmy('nippon', {
  // p.4 Takai cavalry: one charge die rolled again
  chargeRange: (g, u, ctx) => (NI.takaiChargeReroll(u, ctx.dice || []) >= 0 ? rerollCharge(g, u, ctx, lowestAt(ctx), 'Takai Clan') : 0)
})
registerArmy('norsca', {
  flankDenied: (g, u) => NO.ragingBeastNoFlanks(u), // p.24
  // p.25 Bitter Cruelty: its flank or rear charge counts double that round (this adds the second half)
  combatResult: (g, u, ctx) => {
    if (!u.status.charged || NO.bitterCrueltyBonus(u, 1) !== 2) return 0
    const arcs = (ctx?.sides || []).flat().filter(f => f.side !== u.side && !f.status.removed && f.id === u.status.chargedUnit && !armyHooks.flankDenied(g, f, {})).map(f => f.engagedWith?.[u.id])
    return arcs.reduce((a, arc) => a + (arc === 'rear' ? 2 : arc === 'left' || arc === 'right' ? 1 : 0), 0)
  }
})
registerArmy('araby', {
  steadfastRank: (g, u) => hasWhole(u, 'Zealotry'), // p.3 Zealotry: one more rank for Steadfast
  // p.14 Slavemaster: Leadership test at the start of the unit's turn, or D6 Strength 3 hits for each Slavemaster
  turnStart: g => {
    for (const u of g.units.filter(x => x.army === 'araby' && x.side === g.active && x.placed && !x.status.removed && has(x, 'Slavemaster'))) {
      const masters = u.models.filter(m => m.wounds > 0 && /slavemaster/i.test(m.profile?.Name || m.profile?.name || m.name || '')).length
      if (!masters) continue
      const r = AR.slavemasterTest(g, u, masters)
      if (r.hits) spellHits(g, u, r.hits, 3, 0, { nonMagical: true, label: 'Slavemaster: ' })
    }
  }
})
