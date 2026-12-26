// Northland army rules (WAP Northland v3.1, sources/text/northland.txt). Reaches the engine only through the registry (index.js).
// Mechanical now (registered hooks):
//   rulesOf      -> Blood Rage p.3 (Frenzy after a charge), Beastmaster p.10 (Devastating Charge for the beasts), Skald songs p.9 (Stubborn / Unbreakable),
//                   Defiant p.30, Hymns of Malice p.32 (Hatred), Two-headed p.25 (Betrayer: Hatred; Savage: Frenzy), Sagas p.4, Raven Banner p.6,
//                   Wolf-teeth Amulet p.6, Berserker Helm p.5 and other items with plain special rules pp.5-6
//   stat         -> Huskarl Plates p.5 (+1 T), Girdle of Might p.6 (S doubled), Flaming Axe of Cormac p.5, Chieftain's Blade p.5 (+1 S), Savage head p.25
//   toHit        -> Beastslayer p.4 (+1 vs big things), Tyrfang p.5 (+1), Chieftain's Blade p.5 (+1 in a challenge), Hrungnir's Heart p.6
//   toHitAgainst -> Ever-Vigilant p.4 (-1 to hit the model), Shield of Svalinn p.5
//   toWound      -> Beastslayer p.4 (+1 vs big things), War Chant of Hunlaf p.9 (+1)
//   rerollHit / rerollWound -> Glorious Hunter p.4 (against the quarry), Tormented Mind p.34 (failed his test)
//   rerollPanic  -> Flóki Fearless p.29
//   extraAttacks -> Ballad of Three Heroes p.9, Relentless Warrior p.4
//   leadership   -> Gleaming Torc p.6 (+1), Savage head p.25 (-1)
//   testDice     -> Fearless Leader p.4 (Cold-Blooded)
//   autoHits     -> Frost Breath p.23 (Snow Trolls)
//   hates        -> Deep Bond p.31 (Jora, after Bjorn is slain)
//   turnStart    -> Tormented Mind p.34 (Leadership test), The Ravens p.33 (D6 to restore a characteristic)
// Pure functions written but NOT wired: see NEEDS HOOK at the end of the file.
import { registerArmy } from './index.js'
import { d3, d6 } from '../dice.js'
import { say } from '../game.js'
import { distanceBetween } from '../units.js'

const SLUG = 'northland'
const norm = s => String(s).replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
const names = u => [...(u?.special || [])].map(norm)
export const has = (u, n) => { const l = n.toLowerCase(); return names(u).some(r => { r = r.toLowerCase(); return r === l || r.startsWith(l + ' (') }) }
const live = c => !!c && !c.status?.removed && !c.status?.fleeing && (c.models || []).some(m => m.wounds > 0)
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const itemIds = u => [...(u?.items || []), u?.banner, ...(u?.champItems || [])].filter(Boolean).map(i => slug(i?.name ?? i))
export const hasItem = (u, id) => itemIds(u).some(i => i === id || i.endsWith('-' + id) || i.endsWith(':' + id))
const nameOf = u => `${u?.name || ''} ${u?.entryId || ''} ${u?.id || ''}`
const status = u => (u.status ||= {})
const near = (a, b, r) => distanceBetween(a, b) <= r
const joinedLive = u => (u?.joined || []).filter(live)
const withJoined = u => [u, ...joinedLive(u)]
const hostOf = u => u?.joinedHost || null
const ldOf = u => Math.max(0, ...(u?.models || []).filter(m => m.wounds > 0).map(m => m.profile?.Ld ?? 0))
const turnKey = g => `${g?.round}:${g?.active}`
const liveModels = u => (u?.models || []).filter(m => m.wounds > 0).length

// A saga or item the unit (or a character joined to it) owns. Special characters list the saga as a rule (p.28-30); others buy it as an item (p.4).
const owns = (u, saga) => has(u, saga) || hasItem(u, slug(saga))
// A character gives its Saga to itself; Fearless Leader (p.4) also to the unit it is with.
const sagaCarrier = (u, saga) => owns(u, saga) ? u : joinedLive(u).find(c => owns(c, saga)) || null

// "War Beasts, Monstrous Beasts, Monstrous Creatures or Monsters" (p.4 Saga of the Beastslayer).
const BIG = /monster|monstrous (beast|creature)|war beast/i
export const isBigThing = f => BIG.test([f?.troopType, ...(f?.troopTags || [])].filter(Boolean).join(' '))

// ---- BLOOD RAGE, p.3 ----
// p.3: after a successful charge (also Counter-Charge, Pursuit, Overrun) Frenzy in the following round, and ranks count double for Steadfast.
// The engine sets status.charged on a charge; status.bloodRage is for the other three (set by whoever resolves them).
export const bloodRageActive = u => has(u, 'Blood Rage') && !!(u.status?.charged || u.status?.bloodRage)
export const bloodRageSteadfastRanks = (u, ranks) => (bloodRageActive(u) ? ranks * 2 : ranks) // needs hook (Steadfast), see end
// p.3 Fur Cloak: Natural Armour (6+) against missile attacks only: applied in rules/damage.js saveFor (this helper only reports it).
export const furCloakSave = (u, { missile = true } = {}) => (missile && (/fur cloak/i.test([u?.equipment, u?.options, u?.upgrades].flat().map(o => o?.name ?? o).join('|')) || hasItem(u, 'fur-cloak')) ? 6 : null)

// ---- SKALD, p.9-10; BRAGI p.32 ----
export const SONGS = ['The Ballad of Three Heroes', 'The Tale of Beowulf', 'The War Chant of Hunlaf']
// p.9: at the start of each round of close combat the Skald may sing one song; it lasts the turn. p.32 Rune-etched Tongue: Bragi's song reaches
// every friendly unit within 8". status.song = { name, key } on the unit; the caller picks the song.
export function sing (game, skald, unit, song) {
  if (!has(skald, 'Skald') || !SONGS.includes(song)) return false
  const targets = has(skald, 'Rune-etched Tongue') ? [unit, ...(game?.units || []).filter(f => f.side === skald.side && live(f) && near(f, skald, 8))] : [unit]
  for (const t of new Set(targets)) status(t).song = { name: song, key: turnKey(game) }
  say(game, 'good', `${skald.name}: sings ${song} (WAP Northland p.9${has(skald, 'Rune-etched Tongue') ? ', p.32: all friendly units within 8"' : ''}).`)
  return true
}
const songOf = (g, u) => { const s = u?.status?.song; return s && (!g || s.key === turnKey(g)) ? s.name : null }
// p.9 Tale of Beowulf: Stubborn, or Unbreakable if already Stubborn.
export const beowulfRule = u => (has(u, 'Stubborn') ? 'Unbreakable' : 'Stubborn')
// p.10 Beastmaster: only joins War Wolves, Ice Wolves or Snow Trolls.
export const beastmasterCanJoin = host => /war wolves|ice wolves|snow trolls/i.test(nameOf(host))
export const beastmasterGrant = u => (u?.joined || []).some(c => live(c) && has(c, 'Beastmaster')) && /war wolves|ice wolves|snow trolls/i.test(nameOf(u))

// ---- HUSCARLS, p.18 ----
// p.18 Shieldwall: +1 to the armour save against missiles from the front and sides (NEEDS HOOK: save is not read for armour saves).
export const shieldwallSaveBonus = (u, { missile, arc }) => (has(u, 'Shieldwall') && missile && (arc === 'front' || arc === 'left' || arc === 'right') ? 1 : 0)

// ---- SNOW TROLLS, p.23 ----
// p.23 Frost Breath: one automatic Strength 4 hit per model, Ice Attacks, Ignores Armour Saves, after the normal Attacks; not with supporting attacks.
export const frostBreathHits = (u, { supporting = false } = {}) => (has(u, 'Frost Breath') && !supporting ? liveModels(u) : 0)
// ---- WEREBEAST p.24 / CURSED ETTIN p.25 ----
// p.24 Raging Beast: no flanks or rear for combat result bonuses.
export const ragingBeastNoFlanks = u => has(u, 'Raging Beast')
// p.25 Bitter Cruelty: the flank/rear charge bonus doubles that round (also the Betrayer head, p.25).
// (the Ettin's list entry names the rule outright, but it is the Betrayer head's: a Two-headed model needs that head)
export const bitterCrueltyBonus = (u, bonus) => ((has(u, 'Two-headed') ? ettinHead(u) === 'Betrayer' : has(u, 'Bitter Cruelty')) ? bonus * 2 : bonus)
// p.25 Hammer Hand: one extra Attack at Strength 8 with Heroic Killing Blow.
export const hammerHandAttack = u => (has(u, 'Hammer Hand') ? { label: 'Hammer Hand', attacks: 1, s: 8, rules: ['Heroic Killing Blow'] } : null)
// p.25 Two-headed: chosen at the start of the game; after a phase in which it suffered a Wound, a Leadership test: fail = the other head.
export const ettinHead = u => (has(u, 'Two-headed') ? u.status?.head || 'Betrayer' : null)
export function ettinHeadTest (game, u) {
  if (!has(u, 'Two-headed')) return null
  const ld = ldOf(u); const r = d6(game.rng) + d6(game.rng); const passed = r <= ld
  if (!passed) status(u).head = ettinHead(u) === 'Betrayer' ? 'Savage' : 'Betrayer'
  say(game, passed ? 'good' : 'bad', `${u.name}: Two-headed Leadership test 2D6 ${r} against ${ld}: ${passed ? 'keeps the ' + ettinHead(u) : 'the ' + status(u).head + ' takes over'} (WAP Northland p.25).`)
  return { passed, roll: r, ld, head: ettinHead(u) }
}
export const chooseHead = (u, head) => { if (has(u, 'Two-headed') && ['Betrayer', 'Savage'].includes(head)) status(u).head = head }

// ---- WAR MAMMOTH, p.26 ----
const mammothSmall = ['Trample', 'Trample', 'Stomp', 'Stomp', 'Bellow', 'Pick up']
const mammothBig = ['Butt', 'Butt', 'Gore', 'Gore', 'Gore', 'Bellow']
// p.26 Mammoth Attacks: D6 on the Man-sized Things chart (1-2 Trample, 3-4 Stomp, 5 Bellow, 6 Pick up) or the Big Things chart (1-2 Butt, 3-5 Gore, 6 Bellow).
export const mammothAction = (die, big) => (big ? mammothBig : mammothSmall)[Math.min(6, Math.max(1, die)) - 1]
export function mammothRoll (game, big) { const die = d6(game.rng); const action = mammothAction(die, big); say(game, '', `War Mammoth: D6 ${die} on the ${big ? 'Big' : 'Man-sized'} Things chart: ${action} (WAP Northland p.26).`); return { die, action } }
// p.26 Trample: D6 S7 hits plus D3 per rank of five or more. Stomp: 3D6 hits. Gore: D6 attacks with Heroic Killing Blow. Butt: D3 S7 hits, Multiple Wounds (D3). Bellow: wins by 3, no fighting.
export function mammothEffect (game, action, { ranksOfFive = 0 } = {}) {
  const r = game.rng
  switch (action) {
    case 'Trample': { let n = d6(r); for (let i = 0; i < ranksOfFive; i++) n += d3(r); return { hits: n, s: 7 } }
    case 'Stomp': return { hits: d6(r) + d6(r) + d6(r) }
    case 'Gore': return { attacks: d6(r), rules: ['Heroic Killing Blow'] }
    case 'Butt': return { hits: d3(r), s: 7, rules: ['Multiple Wounds (D3)'] }
    case 'Bellow': return { noFighting: true, autoWinBy: 3 }
    default: return {}
  }
}
// p.26 Pick up and...: D6 for the victim: 1-2 thrown back (D3 S6 Ignores Armour on him, D6 S3 on his unit); 3-4 hurled (removed, D6 S3 on an enemy unit within 12"); 5 eaten (Mammoth heals 1 Wound); 6 squash and grab another.
export function mammothPickUp (game) {
  const die = d6(game.rng)
  const result = die <= 2 ? 'Throw back into combat' : die <= 4 ? 'Hurl' : die === 5 ? 'Eat' : 'Squash and grab another'
  return { die, result, victimHits: die <= 2 ? { hits: d3(game.rng), s: 6, ignoresArmour: true } : null, unitHits: die <= 4 ? { hits: d6(game.rng), s: 3 } : null, heal: die === 5 ? 1 : 0, again: die === 6, victimRemoved: die >= 3 }
}

// ---- CHARACTERS ----
// p.28 Invocation of Thunder: once per game at the start of your turn; -1 to hit for all missile fire until your next turn; one enemy unit takes D6 S4 hits, Ignores Armour Saves.
export function invocationOfThunder (game, erik, target) {
  if (!has(erik, 'Invocation of Thunder') || status(erik).thunderUsed) return null
  status(erik).thunderUsed = true; const hits = d6(game.rng)
  say(game, 'good', `${erik.name}: Invocation of Thunder. ${target?.name || 'one enemy unit'} suffers ${hits} Strength 4 hits (Ignores Armour saves); missile fire at -1 to hit until the next Norse turn (WAP Northland p.28).`)
  return { hits, s: 4, ignoresArmour: true, target }
}
// p.29 Warhird of Skeggi: one Horsemen unit becomes Norse Cold One Riders: Fear, Natural Armour (6+), Stupidity, Special unit.
export const coldOneRiderRules = ['Fear', 'Natural Armour (6+)', 'Stupidity']
// p.30 Shield Bash: each successful Parry save by Sigrun = one extra Attack back at the striker (weapon effects do not apply).
export const shieldBashAttacks = (u, parrySaves) => (has(u, 'Shield Bash') ? parrySaves : 0)
// p.31 Deep Bond: 4+ on a D6 for each Hit on Jora, Bjorn takes it instead; Jora slain = Bjorn Unbreakable; Bjorn slain = Jora Unbreakable and Hates the killers.
export function deepBondRedirect (game, jora) { const r = d6(game.rng); const t = r >= 4; say(game, t ? 'good' : '', `Deep Bond: D6 ${r}: ${t ? 'Bjorn steps in and takes the Hit' : 'the Hit lands on Jora'} (WAP Northland p.31).`); return t }
// Bjorn slain: Jora Unbreakable and Hates the killers; Jora slain: Bjorn Unbreakable. `who` is 'jora' or 'bjorn' (the survivor being asked about).
export const deepBondRules = (u, { joraAlive, bjornAlive, who }) => {
  if (!has(u, 'Deep Bond')) return []
  if (joraAlive && bjornAlive) return ['Immunity (Psychology)']
  return (who === 'bjorn' && !joraAlive && bjornAlive) || (who === 'jora' && joraAlive && !bjornAlive) ? ['Unbreakable'] : []
}
// p.33 The Ravens: two extra Attacks at WS3 S3 (no bonuses). Each wound suffered: 2+ ignores it and lowers S, T or A by 1. Start of Norse turn: 6 restores 1 point (never above starting value).
export function ravenswyrdWound (game, u, stat) {
  if (!has(u, 'The Ravens')) return false
  const r = d6(game.rng); const ignored = r >= 2
  if (ignored) { const l = (status(u).ravenLoss ||= { S: 0, T: 0, A: 0 }); if (l[stat] !== undefined && l[stat] < 3) l[stat]++ }
  say(game, ignored ? 'good' : 'bad', `${u.name}: Ravens D6 ${r}: ${ignored ? 'wound ignored, loses 1 ' + stat : 'the wound stands'} (WAP Northland p.33).`)
  return ignored
}
export function ravenswyrdRecover (game, u) {
  if (!has(u, 'The Ravens')) return null
  const r = d6(game.rng); const l = u.status?.ravenLoss; const stat = l && ['S', 'T', 'A'].find(s => l[s] > 0)
  if (r === 6 && stat) l[stat]--
  say(game, r === 6 ? 'good' : '', `${u.name}: Ravens D6 ${r}${r === 6 && stat ? ': regains 1 ' + stat : ''} (WAP Northland p.33).`)
  return r === 6 ? stat || null : null
}
// p.34 King of the Wolfkin: Werewolves are Core if Fenrir is General; Werewolves and Skin Wolves within 12" re-roll charge distances (needs hook: chargeRange is a sum).
export const fenrirChargeReroll = (g, u) => /werewolves|skin wolves/i.test(nameOf(u)) && (g?.units || []).some(f => f.side === u.side && live(f) && has(f, 'King of the Wolfkin') && near(f, u, 12))
export const ulfwerenarAreCore = (u, general) => /werewolves/i.test(nameOf(u)) && !!general && has(general, 'King of the Wolfkin')
// p.34 Tormented Mind: start of your turn a Leadership test; failed = auto-fail Berserk Rage tests this turn but re-roll failed to-hit in combat.
export function tormentedMind (game, u) {
  if (!has(u, 'Tormented Mind')) return null
  const ld = ldOf(u); const r = d6(game.rng) + d6(game.rng); const passed = r <= ld
  status(u).tormented = passed ? null : turnKey(game)
  say(game, passed ? 'good' : 'bad', `${u.name}: Tormented Mind, Leadership test 2D6 ${r} against ${ld}: ${passed ? 'keeps control' : 'fails Berserk Rage tests, re-rolls failed To Hit'} (WAP Northland p.34).`)
  return { passed, roll: r, ld }
}
const tormentedNow = (g, u) => has(u, 'Tormented Mind') && u.status?.tormented === turnKey(g)

// ---- SAGAS, p.4 (pure parts) ----
// p.4 Eternal Warrior: at 0 Wounds roll a D6, 4+ = stays with 1 Wound; no effect against Killing Blow or other instant kills.
export function eternalWarrior (game, u, { instantKill = false } = {}) {
  if (!owns(u, 'Saga of the Eternal Warrior') || instantKill) return false
  const r = d6(game.rng); const ok = r >= 4
  say(game, ok ? 'good' : 'bad', `${u.name}: Saga of the Eternal Warrior D6 ${r}: ${ok ? 'fights on with 1 Wound' : 'falls'} (WAP Northland p.4).`)
  return ok
}
// p.4 Relentless Warrior: +1 Attack per enemy model in base contact at the time of striking, to a maximum of +3.
export const relentlessAttacks = (u, enemiesInContact) => (owns(u, 'Saga of the Relentless Warrior') ? Math.min(3, Math.max(0, enemiesInContact)) : 0)
// p.4 Glorious Hunter: after deployment choose one enemy character, Monstrous Creature or Monster as the primary quarry.
export function chooseQuarry (u, foe) { if (owns(u, 'Saga of the Glorious Hunter') && /character|monster/i.test([foe?.troopType, ...(foe?.troopTags || [])].join(' '))) { status(u).quarry = foe.id; return true } return false }

// ---- MAGIC ITEMS (pure parts), pp.5-6 ----
// p.5 Kaosfaenir: no Magical Ward saves; each unsaved Wound a Strength test or instantly slain.
export const kaosfaenirStrengthTest = (game, toughestS, victimS) => { const r = d6(game.rng); return { roll: r, slain: r > victimS } }
// p.5 Naegling: Mighty Blow (2), +2 Attacks in the first round of combat.
export const naeglingAttacks = (u, round) => (hasItem(u, 'naegling') && round === 1 ? 2 : 0)
// p.5 Sword of Rage: Frenzy; each natural 6 to hit is an extra Attack.
export const swordOfRageExtra = (u, sixes) => (hasItem(u, 'sword-of-rage') ? sixes : 0)
// p.5 Tyrfang: if the wielder kills no opponent in a round, 1 Wound ignoring armour and Regeneration.
export const tyrfangBackfire = (u, kills) => hasItem(u, 'tyrfang') && kills === 0
// p.5 Gjermundbu Mail Shirt: attacks against the wearer cannot exceed Strength 4.
export const gjermundbuStrength = (u, s) => (hasItem(u, 'gjermundbu-mail-shirt') ? Math.min(4, s) : s)
// p.5 Armour of Beowulf: +1 Wound (W is not read through the stat hook) and Regeneration (4+).
export const beowulfWounds = u => (hasItem(u, 'armour-of-beowulf') ? 1 : 0)
// p.6 Talisman of the Soaring Eagle: 5+ invulnerable save against Magical Attacks.
export const soaringEagleWard = u => (hasItem(u, 'talisman-of-the-soaring-eagle') ? { value: 5, magicalOnly: true } : null)
// p.6 Idunn's Apple: Regeneration (4+), lost for the game if a 1 is rolled on the save.
export const iduunsAppleLost = (u, roll) => { if (hasItem(u, 'idunns-apple') && roll === 1) status(u).appleLost = true; return !!u.status?.appleLost }
// p.6 Henbane Potion: one use, D6 at start of a Magic phase; 2+ = D3 extra Power or Dispel dice; 1 = lose a Wound, no saves.
export function henbane (game, u) { if (!hasItem(u, 'henbane-potion') || status(u).henbaneUsed) return null; status(u).henbaneUsed = true; const r = d6(game.rng); const dice = r >= 2 ? d3(game.rng) : 0; say(game, r >= 2 ? 'good' : 'bad', `${u.name}: Henbane Potion D6 ${r}: ${r >= 2 ? `+${dice} dice` : 'loses a Wound, no saves'} (WAP Northland p.6).`); return { roll: r, dice, wound: r === 1 } }
// p.6 Hollering Horn: enemy units within 12" take a Panic test; friendly Blood Rage units within 12" move at the nearest foe, Random Movement (D6).
export const horn = (game, bearer) => ({ panic: (game.units || []).filter(f => f.side !== bearer.side && live(f) && near(f, bearer, 12)), rage: (game.units || []).filter(f => f.side === bearer.side && live(f) && has(f, 'Blood Rage') && near(f, bearer, 12)) })
// p.6 Vial of Troll Blood: one use, Unbreakable for the turn (the unit may still break).
// p.6 Vegvisir: re-roll failed charge and pursuit distances (chargeRange is a sum: NEEDS HOOK).
// p.6 Banner of the Baying Hound: Vanguard. Sea Raider's Crest: Fear, and Terror against a flank/rear charge target.
// p.6 Skallagrim's Banner: Mighty Blow (1) on the charge; enemies cannot claim Outnumber against the unit.
export const noOutnumber = u => hasItem(u, 'skallagrims-banner')

// ---- rules granted ----
export function grants (game, u) {
  const out = []
  const charged = !!u.status?.charged
  if (bloodRageActive(u)) out.push('Frenzy') // p.3
  if (beastmasterGrant(u)) out.push('Devastating Charge') // p.10
  const song = songOf(game, u)
  if (song === SONGS[1]) out.push(beowulfRule(u)) // p.9
  if (has(u, 'Defiant') || joinedLive(u).some(c => has(c, 'Defiant') && /shieldmaiden/i.test(nameOf(u)))) out.push('Stubborn') // p.30
  if (/shieldmaiden/i.test(nameOf(u)) && joinedLive(u).some(c => has(c, 'Defiant')) && !has(u, 'Stubborn')) out.push('Stubborn')
  if (has(u, 'Hymns of Malice') || joinedLive(u).some(c => has(c, 'Hymns of Malice'))) { if (has(u, 'Blood Rage') || hostOf(u)?.special && has(hostOf(u), 'Blood Rage')) out.push('Hatred') } // p.32
  const head = ettinHead(u); if (head === 'Betrayer') out.push('Hatred'); if (head === 'Savage') out.push('Frenzy') // p.25
  if (has(u, 'Two-headed') && head === 'Betrayer') out.push('Bitter Cruelty') // p.25
  // Sagas p.4
  if (sagaCarrier(u, 'Saga of the Fearless Leader')) out.push('Cold-Blooded')
  if (owns(u, 'Saga of the Ever-Vigilant')) out.push('Parry (6+)')
  if (owns(u, 'Saga of the Shining Hero')) out.push('Inspiring Presence (6)')
  if (owns(u, 'Saga of the Beastslayer')) out.push('Immunity (Terror)')
  // Magic items pp.5-6
  if (hasItem(u, 'sword-of-rage') || hasItem(u, 'berserker-helm')) out.push('Frenzy')
  if (hasItem(u, 'kaosfaenir') || hasItem(u, 'armour-ripper-of-skorlm')) out.push('Great Weapon')
  if (hasItem(u, 'the-swaying-spear')) out.push('Heroic Killing Blow')
  if (hasItem(u, 'the-crusher')) out.push('Lightning Attacks', 'Multiple Wounds (D6)')
  if (hasItem(u, 'skars-kraken-killer')) out.push('Armour Piercing (3)')
  if (hasItem(u, 'tyrfang')) out.push('Ignores Armour Saves', 'Flaming Attacks')
  if (hasItem(u, 'naegling')) out.push('Mighty Blow (2)')
  if (hasItem(u, 'flaming-axe-of-cormac') && !u.status?.cormacLost) out.push('Flaming Attacks')
  if (hasItem(u, 'troll-fang-dagger') || hasItem(u, 'talisman-of-the-carrion-crow')) out.push('Poisoned Attacks')
  if (hasItem(u, 'armour-of-beowulf')) out.push('Regeneration (4+)')
  if (hasItem(u, 'idunns-apple') && !u.status?.appleLost) out.push('Regeneration (4+)')
  if (hasItem(u, 'talisman-of-the-carrion-crow')) out.push('Regeneration (5+)')
  if (hasItem(u, 'ancient-frost-wyrm-scale')) out.push('Ice Attacks')
  if (hasItem(u, 'mighty-serpents-scalemail')) out.push('Always Strikes First')
  if (hasItem(u, 'shield-of-svalinn')) out.push('Immunity (Flaming Attacks)')
  if (hasItem(u, 'reavers-helm')) out.push('Ambushers')
  if (hasItem(u, 'talisman-of-the-soaring-eagle')) out.push('Magic Resistance (2)')
  if (hasItem(u, 'wolf-teeth-amulet')) out.push('Devastating Charge')
  if (hasItem(u, 'skallagrims-banner') && charged) out.push('Mighty Blow (1)')
  if (hasItem(u, 'banner-of-the-baying-hound')) out.push('Vanguard')
  if (hasItem(u, 'sea-raiders-crest')) out.push('Fear')
  if (hasItem(u, 'vial-of-troll-blood') && u.status?.vialUsed === turnKey(game)) out.push('Unbreakable')
  // Raven Banner p.6: friendly units within 12"
  for (const f of game?.units || []) if (f.side === u.side && live(f) && hasItem(f, 'raven-banner') && (f === u || near(f, u, 12))) { out.push('Immunity (Fear)', 'Immunity (Panic)'); break }
  if (u.status?.coldOne) out.push(...coldOneRiderRules) // p.29
  return out
}

const bigFoe = ctx => isBigThing(ctx?.foe)
const inChallenge = u => !!u.status?.inChallenge
const quarryOf = (u, foe) => !!foe && withJoined(u).some(c => c.status?.quarry && c.status.quarry === foe.id)

registerArmy(SLUG, {
  rulesOf: (g, u) => grants(g, u),
  stat: (g, u, ctx) => {
    const st = ctx?.stat; let n = 0
    if (st === 'T' && hasItem(u, 'huskarl-plates')) n += 1 // p.5
    if (st === 'S' && hasItem(u, 'girdle-of-might')) n += ctx?.model?.profile?.S ?? 0 // p.6 doubles
    if (st === 'S' && hasItem(u, 'flaming-axe-of-cormac') && !u.status?.cormacLost) n += 1 // p.5
    if (st === 'S' && hasItem(u, 'chieftains-blade')) n += 1 // p.5
    if (ettinHead(u) === 'Savage') { if (st === 'S') n += 1; if (st === 'WS') n -= 1 } // p.25
    return n
  },
  toHit: (g, u, ctx) => {
    let n = 0
    if (!ctx?.shooting) {
      if (owns(u, 'Saga of the Beastslayer') && bigFoe(ctx)) n += 1 // p.4
      if (hasItem(u, 'tyrfang')) n += 1 // p.5
      if (hasItem(u, 'chieftains-blade') && inChallenge(u)) n += 1 // p.5
    } else if (owns(u, 'Saga of the Beastslayer') && bigFoe(ctx)) { /* p.4 speaks of close combat only */ }
    if (u.status?.heartHit === turnKey(g)) n += 1 // p.6 Hrungnir's Heart
    return n
  },
  toHitAgainst: (g, u) => (owns(u, 'Saga of the Ever-Vigilant') ? -1 : 0), // p.4 (Shield of Svalinn p.5 is a NEEDS HOOK item)
  toWound: (g, u, ctx) => {
    let n = 0
    if (!ctx?.shooting) {
      if (owns(u, 'Saga of the Beastslayer') && bigFoe(ctx)) n += 1 // p.4
      if (songOf(g, u) === SONGS[2]) n += 1 // p.9 War Chant of Hunlaf
    }
    return n
  },
  rerollHit: (g, u, ctx) => quarryOf(u, ctx?.foe) || tormentedNow(g, u) && !ctx?.shooting, // p.4, p.34
  rerollWound: (g, u, ctx) => quarryOf(u, ctx?.foe), // p.4
  rerollPanic: (g, u) => withJoined(u).some(c => /floki/i.test(nameOf(c)) && has(c, 'Fearless')), // p.29
  extraAttacks: (g, u, ctx) => {
    let n = 0
    if (songOf(g, u) === SONGS[0]) n += 1 // p.9 Ballad of Three Heroes
    const c = sagaCarrier(u, 'Saga of the Relentless Warrior')
    if (c === u) n += relentlessAttacks(u, ctx?.inContact ?? Object.keys(u.engagedWith || {}).length) // p.4
    n += naeglingAttacks(u, (u.status?.roundsInCombat || 0) === 0 ? 1 : 2) // p.5 Naegling: +2 Attacks in the first round of combat
    return n
  },
  leadership: (g, u) => (hasItem(u, 'the-gleaming-torc') ? 1 : 0) + (ettinHead(u) === 'Savage' ? -1 : 0), // p.6, p.25
  testDice: (g, u) => !!sagaCarrier(u, 'Saga of the Fearless Leader'), // p.4 Cold-Blooded
  autoHits: (g, u, ctx) => { const n = frostBreathHits(u); return n && ctx?.inContact ? [{ label: 'Frost Breath', weapon: 'Frost Breath', models: n, s: 4, ap: -10, rules: ['Ignores Armour Saves', 'Ice Attacks'] }] : [] }, // p.23
  hates: (g, u, ctx) => !!u.status?.jorasVengeance && ctx?.foe?.id === u.status.jorasVengeance, // p.31
  // p.9 / p.32 Skald songs: at the start of each round of combat the Skald sings one (status.songWish if set, else the first: no player to ask)
  combatStart: (g, u) => {
    const sk = withJoined(u).find(c => has(c, 'Skald') && status(c).sungKey !== turnKey(g))
    if (sk && sing(g, sk, u, sk.status.songWish || SONGS[0])) sk.status.sungKey = turnKey(g)
  },
  // p.6 Talisman of the Soaring Eagle: 5+ invulnerable save against Magical Attacks
  wards: (g, u) => { const w = soaringEagleWard(u); return w ? [{ ...w, source: 'Talisman of the Soaring Eagle (WAP Northland p.6)' }] : [] },
  turnStart: g => {
    for (const c of g.units || []) {
      if (c.army !== SLUG || c.side !== g.active || !c.status || !live(c)) continue
      if (has(c, 'Tormented Mind')) tormentedMind(g, c) // p.34
      if (has(c, 'The Ravens')) ravenswyrdRecover(g, c) // p.33
    }
  }
})

// WIRED in the sweep: Skald songs (combatStart: the first song, or status.songWish), Talisman of the Soaring Eagle (wards), Naegling +2 Attacks (extraAttacks, first round).
// NEEDS HOOK (pure functions above or described, still no engine call point):
//  - Blood Rage p.3 ranks counted double for Steadfast: steadfastRank is a boolean 'has the full rank' and the book's "double" is not a yes/no; status.bloodRage after Counter-Charge, Pursuit, Overrun is never set by the engine.
//  - (Fur Cloak p.3 now in damage.js saveFor) Shieldwall p.18: 'save' only adjusts an existing save, it cannot grant a Natural Armour save against missiles and has no arc/missile in ctx.
//  - Hammer Hand p.25 (an extra rolled Attack, not an automatic hit); Bitter Cruelty p.25 and Raging Beast p.24 (combatResult ctx does not say which bonus applies).
//  - Two-headed p.25 end-of-phase Leadership test (needs a 'suffered a Wound this phase' event; modelsSlain only reports models removed).
//  - Mammoth Attacks p.26 (no hook inside the attack-group step). Invocation of Thunder p.28, Hollering Horn p.6, Henbane Potion p.6, Hrungnir's Heart p.6 activation: each needs a player choice (target / when) and no hook asks one.
//  - Deep Bond p.31 redirect, The Ravens p.33 wounds, Eternal Warrior p.4, Idunn's Apple p.6 (no event for a Wound / save roll before it lands).
//  - King of the Wolfkin p.34 charge re-roll and Vegvisir p.6 (chargeRange is a sum, not a re-roll). Glorious Hunter quarry choice p.4 (a choice at deployment).
//  - Defender-side rules (no hook runs for the defender's army on to-wound / attacker's save): Berserker Helm p.5 (re-roll successful To Wound), Armour-Ripper p.5 (re-roll armour saves), Gjermundbu Strength cap p.5, Shield of Svalinn p.5 6s, Kaosfaenir p.5.
//  - Armour of Beowulf +1 Wound p.5 (W is not read through the stat hook), Sword of Rage 6s p.5, Tyrfang backfire p.5, Banner of the Valkyrie, Skallagrim's Outnumber (noOutnumber), Swaying Spear 2+, Reaver's Helm VP.
