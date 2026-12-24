// The army-hook registry: the ONLY way a per-army rule file (src/rules/armies/<slug>.js) reaches the engine.
// An army module calls registerArmy('<slug>', { hookName: fn, ... }) once when it loads; the engine calls
// armyHooks.<hookName>(game, unit, ctx) at each point below. Nothing registered = a cheap no-op (no handlers, neutral result).
// Rounds must NOT edit units.js, combat.js, charge.js etc. to add an army rule: add a handler here instead. If a needed
// hook point does not exist, add it HERE (to HOOKS below) and call it once from the engine file; never import an army file
// from the engine.
//
// Every handler is  (game, unit, ctx) => value.  `game` may be null (rulesOf, checkList run without one).
// Which handlers run: those registered under unit.army (the unit's WAP slug, e.g. 'empire', 'orcs-goblins'). When there is
// no unit (turn/phase/deployment/magic/list hooks) ctx.army names one army, else every army that has a unit in game.units.
// How results combine depends on the hook's kind:
//   collect - handlers return arrays (or nothing); the engine gets all items joined into one array.
//   sum     - handlers return numbers; the engine gets the total (0 if none). Modifiers are in the engine's own units
//             (dice pips for hit/wound/save, Leadership points, inches, Combat Result points).
//   any     - handlers return true/false; the engine gets true if any said true (re-rolls, "does it apply" questions).
//   run     - handlers are called for their side effects; the engine gets nothing back. Use say(game, ...) to log.
//
// HOOK POINTS (name: kind - where the engine calls it - ctx)
//   rulesOf:        collect - units.js rulesOf: special rules granted to a unit/its models (strings) - {joined}
//   stat:           sum     - model stat lookup: added to a stat - {stat:'WS'|'BS'|'S'|'T'|'W'|'I'|'A'|'Ld'|'Sv', model}
//   toHit:          sum     - to-hit roll: +/- to the dice roll - {foe, shooting:boolean}
//   toWound:        sum     - to-wound roll: +/- to the dice roll - {foe, shooting}
//   save:           sum     - armour/cover/ward save: +/- to the roll - {foe, kind:'armour'|'cover'|'ward'}
//   toHitAgainst:   sum     - combat.js close-combat to-hit, called for the DEFENDER's army: +/- to the attacker's roll (negative = harder to hit) - {foe:attacker, shooting:false}
//   autoHits:       collect - combat.js attackGroups: extra automatic-hit attack groups for the unit in close combat (e.g. Troll Vomit); each item {label, weapon, models:n hits, s, ap, rules:[]} - {inContact, foe}
//   rerollHit:      any     - may re-roll failed to-hit dice - {foe, shooting}
//   rerollHit1:     any     - may re-roll natural 1s to hit in close combat (combat.js) - {foe, shooting:false}
//   rerollWound:    any     - in close combat (combat.js) may re-roll natural 1s to wound; (shooting: not called yet) - {foe, shooting}
//   (old text) may re-roll failed to-wound dice - {foe, shooting}
//   rerollPanic:    any     - shooting.js panicTest: may re-roll a failed Panic test (WAP High Elves p.3 Valour of Ages) - {from:the unit that caused it, why:text}
//   rerollSave:     any     - may re-roll failed saves - {foe, kind}
//   hates:          any     - treated as Hatred against ctx.foe in the first round of combat - {foe}
//   combatResult:   sum     - extra Combat Result points for the unit's side - {foe, sides}
//   leadership:     sum     - added to Leadership for any test (leadershipFor) - {kind:'break'|'panic'|'rally'|'fear'|'terror'|'restrain'|'march'|'redirect'|'reform'|'leadership'}; kind comes from leadershipTest's `kind` option, so a caller that passes no kind (e.g. the Break test in combat.js, which calls leadershipFor directly) is 'leadership' unless it passes {kind:'break'}
//   testDice:       any     - Cold-blooded style: roll 3D6 and discard the highest for this test - {kind:'break'|'panic'|'fear'|'leadership'}
//   chargeRange:    sum     - extra inches added to a Charge roll (use ctx.d3() for a logged D3") - {d3, dice:the charge dice already rolled, kept:what they give now (highest die, or the best two summed with Swiftstride), swift:boolean, rollDie:()=>one more D6 from the game's seeded source}. A handler wanting an extra die with the lowest discarded rolls ctx.rollDie() and returns the gain over ctx.kept (WAP Bretonnia p.3 Crusader's Vow)
//   rankWidth:      sum     - troops.js troopType (game is NULL; read the unit only): models-wide a rank needs for the Rank Bonus / Steadfast, added to the troop type's width (never below 1; not asked for troop types with no ranks) - {base:the troop type's width}. WAP Bretonnia p.3 Lance Formation
//   flee:           sum     - inches added to a flee distance - {from}
//   pursuit:        sum     - inches added to a pursuit distance - {from}
//   turnStart:      run     - beginTurn, before anything is cleared - {} (unit null; once per army in play)
//   turnEnd:        run     - end of a player turn - {}
//   phaseStart:     run     - setSub when a new phase begins - {phase}
//   phaseEnd:       run     - nextStep when a phase finishes - {phase}
//   subPhaseStart:  run     - every setSub - {phase, sub}
//   subPhaseEnd:    run     - nextStep, leaving a sub-phase - {phase, sub}
//   deployment:     run     - when a unit is deployed (unit set) - {pos}
//   castModifier:   sum     - added to a casting roll by the caster's army - {spell}
//   castDiceMax:    sum     - magic.js cast: more power dice the Wizard may put on one spell than its Level + 2 (WAP Skaven p.19 Supercharged Warp-Power Accumulator) - {spell}
//   channelRoll:    sum     - magic.js startMagicPhase: added to each of the Wizard's channelling dice (WAP Skaven p.19 Upgraded Warp-Energy Condenser) - {}
//   dispelModifier: sum     - added to a dispel roll by the dispeller's army - {spell}
//   channel:        sum     - extra power/dispel dice from channelling by that army's wizard - {kind:'power'|'dispel'}
//   fieldUnit:      run     - end of units.js fieldUnit: edit the new unit (u.special, u.models, ...) - {sel, entry}
//   miscast:        any     - magic.js miscast(): true = the army's own Miscast table was used, skip the normal one (it must be synchronous; ctx.effects has hitModel/template) - {diceUsed, spell, effects}
//   wards:          collect - damage.js saveFor: extra Ward saves for the defender, each {value:n (the n+ needed), source, magicalOnly?, nonMagical?, shootingOnly?, combatOnly?} - {strength, magical, flaming, phase, template, spell, attacker, attackInit} (close combat wounds, combat.js, pass phase:'combat', attacker:unit, attackInit:the attacker's Initiative for the attack group, so a Dodge ward can check who strikes first)
//   magicPool:      sum     - magic.js startMagicPhase: extra dice for a side's pool - {kind:'power'|'dispel', side} (unit null; once per army in play)
//   deathblow:      sum     - combat.js, after a model of the unit is slain by close combat attacks: returns the wounds it caused by striking back (WAP Dwarfs p.3 Deathblow). ctx {killer, slain:n, strike:(group)=>wounds} (strike resolves one attack group of the unit against the killer)
//   initiative:     sum     - combat.js initOf: added to the attacker's Initiative after the weapon's own modifier (e.g. cancel a great weapon's -2; WAP High Elves p.3 Swordmaster) - {penalty:the weapon's Initiative modifier, weapon}
//   machineType:    collect - warMachines.js warMachineType: a war machine/weapon the rulebook (p.67-73) does not map: return [{ type:'key', spec:{...WEAPON_TYPES entry} }] (first wins; unmapped units return nothing) - {}
//   machineMisfire: any     - warMachines.js machineMisfire / organ gun misfire: true = the army's own chart handled it (set ctx.row to its name; ctx.organ=true when inside a Rapid Fire sequence, then ctx.stop / ctx.destroyed tell the loop) - {weapon, aim, organ, shots}
//   machineFire:    any     - warMachines.js machineShoot: true = the army fired the weapon itself (weapon.fire is set by machineType) - {weapon, target, sight, click}
//   ignoresPanicFrom: any   - shooting.js panicFromFriend: true = the unit takes no Panic test caused by ctx.source (WAP Bretonnia p.3 Vows) - {source}
//   listCheck:      collect - roster.js checkList: problem strings for an army list - {list} (unit null)
//   --- hook points added in the engine-hooks round ---
//   instability:    any     - combat.js, a unit with Daemonic Instability lost a combat: true = the army ran its own WAP test (the old double-6 wipe is gone from the engine) - {diff:points lost by, applyWounds, removeUnit}
//   toHitShot:      sum     - shooting.js rollToHit: +/- to the SHOOTING to-hit roll of the shooter's army (Forest Stalker, Chameleon, Yin...); +1 helps - {foe:target, weapon, moved:boolean}
//   combatStart:    run     - combat.js, once per unit at the start of each combat (round) before any blow is struck (Shadow Dances, Tree Aspects, Martial Arts) - {units:every unit in the fight}
//   extraAttacks:   sum     - combat.js attack groups: added to the A characteristic of the unit's front model (Predatory Fighter, Slaanesh) - {foe, charged, model}
//   joinCheck:      collect - joining.js canJoin: problem strings; any string stops the join. Runs for the character's army and the host's army (Khainite, unaligned Daemons, Bretonnian joining) - {character, host}
//   restrain:       collect - combat.js after a break, per winner. ctx.stage 'overrun': return {noOverrun:true} to forbid an Overrun (Bloodgreed); stage 'restrain': return {ld:n} to change the Restraint test (Predatory Fighter penalty), or act on ctx.fleeing and return nothing (Backstabbers' hits) - {stage:'overrun'|'restrain', fleeing:unit, diff}
//   moveBan:        collect - movement.js checkMove: reason strings; any one forbids the move (Treachery, Animosity, Bicker) - {march, fly}
//   shootBan:       collect - shooting.js canShoot: reason strings; any one forbids the shot - {weapon}
//   enemyAura:      collect - rules that affect ENEMY units near the source (Dark Master, Aura of Slaanesh, Infernal Iron, Rage Embodied). The engine asks it for the AFFECTED unit (unit = the enemy unit) and runs the handlers of every army that has a unit on the other side (ctx.enemyArmy names it); the handler looks for its own source units in game.units and returns items {what:'WS'|'BS'|'S'|'T'|'I'|'A'|'Ld'|'toHit', mod:n, source:text}. Stats are read through statMod() (below), Ld through leadershipFor - {what:undefined}
//   castPenalty:    sum     - magic.js casting roll, run for the armies on the OTHER side of the caster (Obsidian): added to the caster's roll, so return a negative number to hurt - {spell, caster}
//   rallyReroll:    any     - leadership.js, a failed Rally test (kind 'rally'): true = re-roll it once - {why}
//   rerollPsychology: any   - leadership.js leadershipTest: may re-roll a failed Fear or Terror test (kind 'fear'|'terror'); Panic stays on rerollPanic (WAP Bretonnia p.3, Questing Vow: re-roll failed Psychology tests) - {kind, why}
//   rerollPanic:    (not a new hook) leadership.js now also offers it on every failed Panic test (kind 'panic'), not only those from shooting.js; no separate panicReroll exists
//   save kind 'ward' is now read too (damage.js saveFor): +n makes the Ward save n easier (never past 2+). rerollSave is read in damage.js itemSaveRerolls, so every armour, ward and regeneration save roll (combat, shooting, spells, war machines) offers it - {kind, foe}
//   stat is read for WS, S, I, A (the attacker, combat.js), WS and T (the defender) and BS and T (shooting.js). W, Sv and Ld are NOT read through it (use save / leadership).
//   --- hook points added in the shared-engine gaps round ---
//   toHitShotAgainst: sum   - shooting.js rollToHit, run for the TARGET's army: +/- to the shooter's roll (negative = harder to hit): Forest Stalker, Chameleon - {foe:shooter, weapon, moved}
//   impactStrength: sum     - combat.js Impact Hits: Strength added to the unit's Impact Hits (Ogre Charge adds the Rank Bonus, WAP Ogre Kingdoms p.3) - {rankBonus:the unit's Rank Bonus now, target, S}
//   steadfastRank:  any     - combat.js breakVerdict: true = the unit counts as having its full rank for Steadfast (Ogre Charge: one more rank) - {}
//   halveMultipleWounds: any - damage.js applyMultipleWounds: true = each Multiple Wounds wound is halved, rounding up (Stone Skeleton, WAP Ogre Kingdoms p.34) - {source}
//   modelsSlain:    run     - damage.js applyWounds/applyMultipleWounds, whenever one or more models of the unit were removed - {slain:n, killer:the enemy unit dealing the wounds or null (combat: the striking unit, shooting: the last shooter), how:source text}
//   unitDestroyed:  run     - damage.js removeUnit when a unit is wiped out (after trophies, before Explosive Demise etc.) - {how, killer}. Tomb Kings Unleashed Souls / Curse death hits use it
//   restrainResult: run     - combat.js, right AFTER the Restraint test of a winner that chose to restrain (restrain fires BEFORE the test) - {fleeing:unit, passed:boolean, diff}. Backstabbers acts here when passed
//   testWaived:     any     - movement.js tryMarch: true = no Leadership test is needed to march near the enemy (Relentless) - {kind:'march'}
//   misfireMod:     sum     - warMachines.js machineMisfire: added to the Misfire chart D6 (Hellbound -1) - {weapon}
//   enemyAura item {what:'strikesLast'} (mod ignored): combat.js initOf: the affected enemy unit Always Strikes Last (Numbing Chill). Use mod:1. Read through enemyAuraSum(game, unit, 'strikesLast')
//   rerollSave ctx also has dodge:boolean (a ward object with dodge:true marks a Dodge; damage.js saveFor sets sv.dodge for combat saves) so Dance of Death can re-roll Dodges only
//   unit.status.brokeTurn = '<round>:<active side>' is set in combat.js when the unit breaks from combat (Down to the Ironguts etc.); compare with `${game.round}:${game.active}`
//   Blazing Body style 'enemyAura' items may be {what:'S', mod:-1}: statMod reads them for the attacker's Strength in close combat
//   --- hook points added in the missing-hooks round ---
//   rerollSuccess:  any     - FORCES a re-roll of a SUCCESSFUL roll, the new result standing (Daemon Slayer, Knights of the Black Bear). damage.js itemSaveRerolls (armour/ward/regen dice that passed and were not re-rolled yet) and leadership.js leadershipTest (a passed test) - {kind:'armour'|'ward'|'regen'|'break'|'panic'|'march'|..., foe}
//   outnumberDenied: any    - combat.js combat result: true = the enemy side cannot claim the Outnumber point against this unit (Black Bear, Skallagrim's Banner) - {}
//   chargeReactionBan: any  - charge.js reactionsFor, asked of the CHARGED unit: true = it may not choose ctx.reaction ('flee' | 'stand' | 'fireflee') (Griffon, Oath Stone) - {reaction, charger}
//   challengeBan:   any     - combat.js challenge: true = a character of the unit cannot REFUSE a challenge (must accept) - {action:'refuse', issuer}
//   disruptImmune:  any     - combat.js isDisrupted: true = the unit cannot be Disrupted (Oath Stone) - {}
//   endOfRound:     run     - combat.js fightCombat, once per unit when a round of close combat has been fought (blows struck, before the next round) - {units}
//   woundTaken:     run     - damage.js applyWounds, whenever the unit actually loses wounds (after saves), with the unit that dealt them - {n, attacker:unit|null, how:source text, phase}
//   specialAttackTable: any - combat.js: true = the army resolved this unit's attacks itself (Giant / Troll Hag / monster tables) and its normal attack groups are skipped this round - {foe}
//   forcedMove:     any     - randomMovement.js randomMovementDice: true = the unit makes a Random Movement this turn (We'll Show 'Em, Chili Pepper); dice from randomMove, else D6 - {} (game is null here: read unit.status)
//   randomMove:     collect - randomMovement.js randomMovementDice: dice specs ('D6', '2D6', 'D6+2'): the first is the unit's Random Movement dice (Pump Wagon) - {} (game null)
//   powerDieFree:   sum     - magic.js cast: extra casting dice for this cast that cost nothing from the power pool (Reckless) - {spell}
//   castReroll:     any     - magic.js cast: true = the caster re-rolls ONE casting die (the lowest) of a failed cast (Spider Venom) - {spell, total, need}
//   rerollArmour1s: any     - damage.js itemSaveRerolls: natural 1s on armour saves re-rolled (Sigmar's Hammer) - {foe}
//   grantSave:      collect - damage.js saveFor: the army GIVES the unit a save: [{kind:'armour', value:6, source}] (Shield of Myrmidia); used only when it beats the armour score the unit already has (value = score needed) - {strength, missile, arc, phase}
//   save ctx (armour and ward) now also has missile (bool) and arc ('front'|'flank'|'rear'; combat reads engagedWith, shooting reads `front`)
//   rerollHit1 is now also asked by shooting.js rollToHit with {foe:target, shooting:true} (Yin Harmony)

export const HOOKS = {
  rulesOf: 'collect', listCheck: 'collect',
  stat: 'sum', toHit: 'sum', toHitAgainst: 'sum', autoHits: 'collect', toWound: 'sum', save: 'sum', combatResult: 'sum', leadership: 'sum',
  chargeRange: 'sum', rankWidth: 'sum', flee: 'sum', pursuit: 'sum', castModifier: 'sum', dispelModifier: 'sum', channel: 'sum',
  rerollHit: 'any', rerollHit1: 'any', rerollWound: 'any', rerollSave: 'any', rerollPanic: 'any', rerollPsychology: 'any', hates: 'any', testDice: 'any',
  turnStart: 'run', turnEnd: 'run', phaseStart: 'run', phaseEnd: 'run', subPhaseStart: 'run', subPhaseEnd: 'run',
  machineType: 'collect', machineMisfire: 'any', machineFire: 'any', initiative: 'sum', deployment: 'run', fieldUnit: 'run', miscast: 'any', wards: 'collect', magicPool: 'sum', deathblow: 'sum',
  ignoresPanicFrom: 'any',
  instability: 'any', toHitShot: 'sum', combatStart: 'run', extraAttacks: 'sum', joinCheck: 'collect', restrain: 'collect', moveBan: 'collect', shootBan: 'collect',
  enemyAura: 'collect', castPenalty: 'sum', rallyReroll: 'any',
  toHitShotAgainst: 'sum', impactStrength: 'sum', steadfastRank: 'any', halveMultipleWounds: 'any', modelsSlain: 'run', unitDestroyed: 'run',
  restrainResult: 'run', testWaived: 'any', misfireMod: 'sum',
  rerollSuccess: 'any', outnumberDenied: 'any', chargeReactionBan: 'any', challengeBan: 'any', disruptImmune: 'any', endOfRound: 'run', woundTaken: 'run',
  specialAttackTable: 'any', forcedMove: 'any', randomMove: 'collect', powerDieFree: 'sum', castReroll: 'any', rerollArmour1s: 'any', grantSave: 'collect',
  channelRoll: 'sum', castDiceMax: 'sum',
  // asked of the unit being attacked (rules/armyWiring.js): deathSave true = a model at its last Wound keeps it;
  // enemyRerollHit / enemyRerollWound true = successful rolls against it are re-rolled; enemyStrengthCap [n] = attacks on
  // it are no stronger than n; chargeReroll true = a failed charge roll is rolled again
  deathSave: 'any', enemyRerollHit: 'any', enemyRerollWound: 'any', enemyStrengthCap: 'collect', chargeReroll: 'any',
  // woundDealt: asked of the attacker after its close combat blows - {n: unsaved Wounds caused, target}
  // flankDenied: true = the enemy gets no flank or rear Combat Result points against this unit
  woundDealt: 'run', flankDenied: 'any'
}

// Hooks run for the armies on the OTHER side of the unit they are asked about.
const ENEMY_HOOKS = new Set(['enemyAura', 'castPenalty'])
// Hooks that run for the character's army and also the host's army.
const BOTH_HOOKS = new Set(['joinCheck'])

const registry = new Map() // slug -> { hookName: [fn, ...] }
let total = 0 // how many handlers exist; 0 makes every call a quick return

export function registerArmy (slug, handlers) {
  const mine = registry.get(slug) || {}
  for (const [name, fn] of Object.entries(handlers)) {
    if (!HOOKS[name]) throw new Error(`armyHooks: unknown hook point "${name}" (known: ${Object.keys(HOOKS).join(', ')})`)
    ;(mine[name] ||= []).push(fn); total++
  }
  registry.set(slug, mine)
}

// For tests: forget one army's handlers (or all).
export function unregisterArmy (slug) {
  if (slug == null) { registry.clear(); total = 0; return }
  const mine = registry.get(slug)
  if (mine) for (const l of Object.values(mine)) total -= l.length
  registry.delete(slug)
}

// The armies whose handlers should run for this call.
function armiesFor (game, unit, ctx) {
  if (unit?.army) return [unit.army]
  if (ctx?.army) return [ctx.army]
  return [...new Set((game?.units || []).map(u => u.army))]
}

function call (name, kind, game, unit, ctx = {}) {
  const neutral = kind === 'collect' ? [] : kind === 'sum' ? 0 : kind === 'any' ? false : undefined
  if (!total) return neutral
  let out = neutral
  let slugs = armiesFor(game, unit, ctx)
  if (ENEMY_HOOKS.has(name)) slugs = [...new Set((game?.units || []).filter(u => u.side !== unit?.side).map(u => u.army))]
  else if (BOTH_HOOKS.has(name) && ctx.host?.army) slugs = [...new Set([...slugs, ctx.host.army])]
  for (const slug of slugs) {
    if (kind === 'any' && out) break // 'any': the first true settles it; later handlers (which may have side effects) are not run
    for (const fn of registry.get(slug)?.[name] || []) {
      if (kind === 'any' && out) break
      const r = fn(game, unit, ENEMY_HOOKS.has(name) ? { ...ctx, enemyArmy: slug } : ctx)
      if (kind === 'collect') { if (r) out = out.concat(r) } else if (kind === 'sum') out += (typeof r === 'number' ? r : 0); else if (kind === 'any') out = out || !!r
    }
  }
  return out
}

// armyHooks.<point>(game, unit, ctx): what the engine calls.
export const armyHooks = Object.fromEntries(Object.entries(HOOKS).map(([name, kind]) => [name, (game, unit, ctx) => call(name, kind, game, unit, ctx)]))

// A characteristic change for one unit: the 'stat' hook of its own army plus every 'enemyAura' item that names this stat.
export function statMod (game, unit, stat, model) {
  return armyHooks.stat(game, unit, { stat, model }) + enemyAuraSum(game, unit, stat)
}
// The total of the enemyAura items (see the hook list) that name `what` for this unit.
export function enemyAuraSum (game, unit, what) {
  return armyHooks.enemyAura(game, unit, {}).reduce((a, i) => a + (i && i.what === what && typeof i.mod === 'number' ? i.mod : 0), 0)
}
