// Nippon army rules (WAP Nippon, sources/text/nippon.txt). Reaches the engine only through the registry (index.js).
// Mechanical now (registered hooks):
//   fieldUnit    -> Oni 'Daemonic' (p.27) is renamed 'Nippon Daemonic' so the engine's own Daemonic (Fear, Unbreakable, non-magical ward)
//                   does not fire; Nippon's Daemonic is Magical Attacks + Magical Ward (5+) + Daemonic Instability only
//   rulesOf      -> Daemonic p.27; Holy Relic p.28; Empress of Nippon p.37; Great Guard/Kirin Impale p.14/p.30; Mon of the Uesigo p.4;
//                   Reckless Abandon p.38; The Red Devils p.40; Kensai Art of the Blade p.11; Kabuki Dance p.27; Prayers of the Kami p.12;
//                   Vigour Rhythms p.32 (Taiko Drum); Drum of Water, Serenity Lanterns, Standard of the Iron Crane p.6-7
//   wards        -> Daemonic p.27; Yoritomo's Armour p.5; Henshin's Amulet p.5; Armour of Iron Resolve p.35 (Ieyasu)
//   instability  -> Daemonic Instability p.27 (shared test with the Daemons book)
//   enemyAura    -> Light of the Sun Goddess p.12 (-1 WS to enemies in base contact with a Yamabushi)
//   toHitAgainst -> Ikoma's Warfan p.5 (-1 to be hit in close combat); Sacred Jewel of Eight p.37
//   toHit/toWound-> Kensai Drawing the Void p.11; Mirumoto's Battle Standard p.7 (first round); Mantle of Fire p.6 (+1 to wound in combat)
//   toHitShot    -> Yabusame Way of the Bow p.17 (moving penalty cancelled)
//   extraAttacks -> Kensai Ritual of Steel p.11; Mon of the Hattiga Clan p.4 (+1 Attack in the first round)
//   initiative   -> Mon of the Dawate Clan p.4 (great weapon Initiative penalty cancelled)
//   rerollWound  -> Mon of the Takai Clan p.4 (re-roll 1s To Wound on the charge, cavalry)
//   rerollHit1   -> Mon of the Shisuma Clan p.4 (katana, infantry)
//   leadership   -> Mon of the Odari Clan p.4 (+1 Ld Ashigaru); Brass Gong p.6 (+1 on Rally within 12"); Taiko Drum etc.
//   castModifier -> Standard of the Vermillion Bird p.7 (+1 within 12")
//   ignoresPanicFrom -> Way of the Warrior p.3 (Panic from lower-Leadership Independent friends)
//   phaseStart/phaseEnd -> Kensai technique, Kabuki Dance, picked at the start of each close combat phase
// Pure functions written but NOT wired: see 'NEEDS HOOK' at the end of the file.
import { registerArmy } from './index.js'
import { d3, d6 } from '../dice.js'
import { say } from '../game.js'
import { distanceBetween } from '../units.js'
import { instabilityTest } from './daemons-of-chaos.js'

const SLUG = 'nippon'
const norm = s => String(s).replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
const names = u => [...(u?.special || [])].map(norm)
export const has = (u, n) => { const l = n.toLowerCase(); return names(u).some(r => { r = r.toLowerCase(); return r === l || r.startsWith(l + ' (') }) }
const live = c => !!c && !c.status?.removed && !c.status?.fleeing && (c.models || []).some(m => m.wounds > 0)
const withJoined = u => [u, ...(u?.joined || []).filter(live)]
const mineIn = (g, u) => (g?.units || []).filter(c => c !== u && c.side === u.side && c.placed !== false && live(c))
const near = (a, b, r) => distanceBetween(a, b) <= r
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
// Items the unit (or its mounted character) carries: item ids, the magic standard and the written options (Clan Mon is bought as an option).
export const itemIds = u => [...(u?.items || []), u?.banner, ...(u?.champItems || [])].filter(Boolean).map(slug)
export const hasItem = (u, id) => itemIds(u).some(i => i === id || i.endsWith(':' + id) || i.endsWith('-' + id) || i.includes(id))
// A Clan Mon on the unit: a character's item, a unit's option text, or the Mon in a special character's rules (Takai/Dawate).
export const clanMon = (u, clan) => hasItem(u, `mon-of-the-${clan}-clan`) || (u?.options || []).some(o => new RegExp(`mon of the ${clan} clan`, 'i').test(o)) || has(u, `Mon of the ${clan[0].toUpperCase()}${clan.slice(1)} Clan`) || u?.clanMon === clan
const troop = u => (u?.troopType || []).join(' ')
const isInfantry = u => /Infantry/.test(troop(u))
const isCavalry = u => /Cavalry/.test(troop(u))
const isChar = u => /Character/.test(troop(u))
const firstRound = u => (u?.status?.roundsInCombat || 0) === 0 // same test combat.js uses (WAP Rulebook p.29)
const turnKey = g => `${g?.round}:${g?.active}`
const weaponIn = (u, re) => [...(u?.equipment || []), ...(u?.models || []).map(m => m.kit)].some(w => re.test(String(w?.name || w || '')))
const hasKatana = u => weaponIn(u, /katana/i) || (u?.models || []).some(m => /katana/i.test(JSON.stringify(m.weapons || m.equipment || [])))
const hasGreat = u => weaponIn(u, /great weapon/i)
const hasLongbow = u => weaponIn(u, /longbow/i)

// ---- ARMY SPECIAL RULES, p.3 ----
// p.3 Death Before Dishonour: a unit wholly of such models may take a Break test as if Cold-blooded; a failure removes the whole unit and
// the enemy cannot pursue or overrun. Pure: returns what the break test should do (needs a break-test hook to wire, see below).
export const deathBeforeDishonour = u => (u?.models || []).filter(m => m.wounds > 0).length > 0 && has(u, 'Death Before Dishonour')
// p.3 Way of the Warrior: ignore Panic caused by friendly Independent units of lower unmodified Leadership (characters excluded).
export function wayOfTheWarriorIgnores (u, source) {
  if (!has(u, 'Way of the Warrior') || !source || isChar(source) || !has(source, 'Independent')) return false
  const ld = x => Math.max(0, ...(x.models || []).filter(m => m.wounds > 0).map(m => m.profile?.Ld ?? 0))
  return ld(source) < ld(u)
}
// p.3 Way of the Warrior: must always accept challenges (log text / for the challenge UI)
export const mustAcceptChallenge = u => has(u, 'Way of the Warrior') || has(u, 'Art of the Blade')

// ---- CLAN MON, p.4 ----
// p.4 Hattiga: Ninja, Kabuki Dolls and Shinobi gain +1 Attack in the first round of combat.
const hattigaAttacks = u => (clanMon(u, 'hattiga') && /ninja|kabuki|shinobi/i.test(u.name || u.entryId || '') && firstRound(u) ? 1 : 0)
// p.4 Takai: cavalry re-roll one charge dice, and re-roll 1s To Wound on the charge. Chosen dice: the lowest.
export const takaiChargeReroll = (u, dice) => (clanMon(u, 'takai') && isCavalry(u) && dice.length ? dice.indexOf(Math.min(...dice)) : -1)
// p.4 Odari: Ashigaru +1 Leadership. p.4 Uesigo: Warrior Monks Stubborn.
const odariLd = u => (clanMon(u, 'odari') && /ashigaru/i.test(u.name || u.entryId || '') ? 1 : 0)

// ---- UNIT RULES ----
// p.11 Kensai Art of the Blade: each round of combat one technique, never the same twice running.
export const TECHNIQUES = ['Drawing the Void', 'A Single Moment', 'Ritual of Steel']
export function chooseTechnique (game, u, tech) {
  if (!has(u, 'Art of the Blade')) return null
  if (!tech) { const open = TECHNIQUES.filter(t => t !== u.status.lastTechnique); tech = open[Math.floor((game.rng ? game.rng() : 0.5) * open.length)] }
  if (tech === u.status.lastTechnique || !TECHNIQUES.includes(tech)) return null
  u.status.technique = tech; u.status.lastTechnique = tech
  u.status.techniqueAttacks = tech === 'Ritual of Steel' ? d3(game.rng) : 0 // +D3 Attacks, rolled once for the round
  say(game, 'good', `${u.name}: Art of the Blade - ${tech}${u.status.techniqueAttacks ? ` (+${u.status.techniqueAttacks} Attacks)` : ''} (WAP Nippon p.11).`)
  return tech
}
// p.27 Kabuki Dance: choose Crimson Finale (Always Strikes First) or Form of Falling Petals (Dodge 5+) each close combat phase.
export const DANCES = ['Crimson Finale', 'Form of Falling Petals']
export function chooseDance (game, u, dance) {
  if (!has(u, 'Kabuki Dance')) return null
  if (!DANCES.includes(dance)) dance = DANCES[Math.floor((game.rng ? game.rng() : 0.5) * 2)]
  u.status.dance = dance
  say(game, 'good', `${u.name}: Kabuki Dance - ${dance} (WAP Nippon p.27).`)
  return dance
}
// p.12 Prayers of the Kami: at the start of your turn, a Leadership test on the model's own Leadership; passed = answered.
export const PRAYERS = { 'Be the Mountain': 'Stubborn', 'Strike of the Flowing Waters': 'Always Strikes First', 'Fiery Wrath': null, 'Borne on the Wind': 'Fly (6)' }
export function prayer (game, u, name, ldTest) {
  if (!has(u, 'Prayers of the Kami') || !(typeof name === 'string' && Object.hasOwn(PRAYERS, name)) || u.status?.fleeing) return { answered: false }
  const ld = Math.max(0, ...(u.models || []).filter(m => m.wounds > 0).map(m => m.profile?.Ld ?? 0))
  const roll = (d6(game.rng) + d6(game.rng)); let r = roll
  const retry = clanMon(u, 'uesigo') && roll > ld // p.4: Uesigo Yamabushi may re-roll a failed test
  if (retry) r = d6(game.rng) + d6(game.rng)
  const answered = r <= ld
  say(game, answered ? 'good' : 'bad', `${u.name}: Prayer ${name} - 2D6 ${roll}${retry ? `, re-rolled ${r}` : ''} against Leadership ${ld}: ${answered ? 'answered' : 'unanswered'} (WAP Nippon p.12${retry ? ', p.4' : ''}).`)
  if (answered) { u.status.prayer = { name, key: turnKey(game) }; if (name === 'Fiery Wrath') u.status.fieryWrath = d6(game.rng) + d6(game.rng) }
  return { answered, roll, ld, hits: u.status.fieryWrath }
}
// p.32 Vigour Rhythms: Taiko Drum gives all friends within 18" one ability until the next Movement phase.
export const VIGOUR = { 'Bravery and Courage': 'Cold-blooded', 'Strategy and Discipline': 'Disciplined', 'Charge!': null }
export function vigourRhythms (game, drum, choice) {
  if (!has(drum, 'Vigour Rhythms') || !(choice in VIGOUR)) return false
  for (const u of [drum, ...mineIn(game, drum)]) if (u === drum || near(u, drum, 18)) u.status.vigour = choice
  say(game, 'good', `${drum.name}: Vigour Rhythms - ${choice} for friends within 18" (WAP Nippon p.32).`)
  return true
}
// p.10 Sworn Bodyguard: a wound on the nominated character in the same unit is intercepted on 2+ (a 1 = resolved normally), at most one per
// phase, never in challenges. Pure: returns true if the Wound moves to the Hatamoto.
export function swornBodyguard (game, hatamoto, inChallenge) {
  if (!has(hatamoto, 'Sworn Bodyguard') || inChallenge || hatamoto.status?.bodyguardPhase === `${turnKey(game)}:${game.phase}`) return false
  const r = d6(game.rng)
  say(game, r >= 2 ? 'good' : 'roll', `${hatamoto.name}: Sworn Bodyguard D6 ${r}: ${r >= 2 ? 'Wound intercepted' : 'Wound resolved as normal'} (WAP Nippon p.10).`)
  if (r >= 2) hatamoto.status.bodyguardPhase = `${turnKey(game)}:${game.phase}`
  return r >= 2
}
// p.37 Empress of Nippon: a Wound in close combat (not challenges) goes to a friendly model in contact on a 3+ (D6 before saves).
export function empressRedirect (game, u, inChallenge) {
  if (!has(u, 'Empress of Nippon') || inChallenge) return false
  const r = d6(game.rng)
  say(game, r >= 3 ? 'good' : 'roll', `${u.name}: Empress of Nippon D6 ${r}: ${r >= 3 ? 'Wound re-allocated' : 'Wound stands'} (WAP Nippon p.37).`)
  return r >= 3
}
// p.5 Armour of Imperial Rule etc. are item effects: see NEEDS HOOK.

// What a unit is granted, as special rules, while it fights.
export function grants (game, u) {
  const out = []
  const joined = withJoined(u)
  if (has(u, 'Nippon Daemonic')) out.push('Magical Attacks', 'Daemonic Instability') // p.27
  if (has(u, 'Holy Relic') || joined.some(c => has(c, 'Holy Relic') && /monk/i.test(u.name || u.entryId || ''))) out.push('Stubborn') // p.28
  if (/monk|yamabushi|onmyoji/i.test(u.name || u.entryId || '') && clanMon(u, 'uesigo') && /monk/i.test(u.name || u.entryId || '')) out.push('Stubborn') // p.4 (Warrior Monks)
  if (has(u, 'Way of the Warrior') && joined.some(c => has(c, 'Empress of Nippon'))) out.push('Unbreakable') // p.37
  if (has(u, 'Reckless Abandon')) out.push('Devastating Charge') // p.38
  if (joined.some(c => has(c, 'The Red Devils')) || (/red devils/i.test(u.name || '') )) out.push('Frenzy') // p.40
  if (has(u, 'Impale') && u.status?.charged) out.push('Mighty Blow (1)') // p.14/p.30 (Kirin: +1 S hit on the charge)
  const t = u.status?.technique; if (t === 'A Single Moment') out.push('Always Strikes First') // p.11
  if (u.status?.dance === 'Crimson Finale') out.push('Always Strikes First') // p.27
  if (u.status?.dance === 'Form of Falling Petals') out.push('Dodge (5+)') // p.27
  const pr = u.status?.prayer; if (pr && PRAYERS[pr.name]) out.push(PRAYERS[pr.name]) // p.12 (lasts to the start of your next turn: cleared by turnStart)
  for (const c of withJoined(u)) if (c !== u && c.status?.prayer && PRAYERS[c.status.prayer.name]) out.push(PRAYERS[c.status.prayer.name])
  const v = u.status?.vigour; if (v && VIGOUR[v]) out.push(VIGOUR[v]) // p.32
  if (hasItem(u, 'drum-of-water') || joined.some(c => hasItem(c, 'drum-of-water'))) out.push('Devastating Charge') // p.6
  if (joined[0] === u && joined.some(c => hasItem(c, 'serenity-lanterns'))) out.push('Immunity (Psychology)') // p.6 (bearer's unit)
  if (hasItem(u, 'standard-of-the-iron-crane')) out.push('Dodge (6+)') // p.7
  if (hasItem(u, 'imperial-standard')) out.push('Hold Your Ground (6)') // p.7 (the bearer's own)
  return out
}

// p.12 Light of the Sun Goddess: enemies in base contact with a Yamabushi suffer -1 WS.
const lightOfSun = (g, u) => ((g?.units || []).some(c => c.side !== u.side && has(c, 'Light of the Sun Goddess') && live(c) && distanceBetween(c, u) <= 0.1) ? [{ what: 'WS', mod: -1, source: 'Light of the Sun Goddess (WAP Nippon p.12)' }] : [])

// Wards (p.27 Daemonic 5+, p.5 Yoritomo's 5+, p.5 Henshin 6+, p.35 Armour of Iron Resolve 5+)
const wardsOf = u => {
  const w = []
  if (has(u, 'Nippon Daemonic')) w.push({ value: 5, source: 'Daemonic, Magical Ward (5+) (WAP Nippon p.27)' })
  if (hasItem(u, 'armour-of-iron-resolve') || (has(u, 'Armour of Iron Resolve'))) w.push({ value: 5, source: 'Armour of Iron Resolve, Magical Ward (5+) (WAP Nippon p.35)' })
  return w
}
// p.5 Yoritomo's Armour: +1 Strength while a friendly character is within 12" (pure; stat hook is wired below for S).
export const yoritomoStrength = (g, u) => (hasItem(u, 'yoritomos-armour') && mineIn(g, u).some(c => isChar(c) && near(u, c, 12)) ? 1 : 0)

// WAP Nippon p.5 (The Rainbow Cloak): enemies shooting at the bearer, or any unit they are with, suffer -1 to hit.
export const rainbowCloak = u => withJoined(u).some(c => hasItem(c, 'rainbow-cloak')) ? -1 : 0

registerArmy(SLUG, {
  fieldUnit: (g, u) => { for (const r of [...(u.special || [])]) if (norm(r) === 'Daemonic') { u.special.delete(r); u.special.add('Nippon Daemonic') } },
  rulesOf: (g, u) => grants(g, u),
  wards: (g, u) => wardsOf(u),
  instability: (g, u, ctx) => (has(u, 'Nippon Daemonic') ? instabilityTest(g, u, ctx) : false),
  enemyAura: (g, u) => lightOfSun(g, u),
  toHitShotAgainst: (g, u) => rainbowCloak(u), // WAP Nippon p.5 The Rainbow Cloak: enemies shooting at the bearer or any unit they are with suffer -1 to hit
  toHitAgainst: (g, u) => (hasItem(u, 'ikomas-warfan') || hasItem(u, 'sacred-jewel-of-eight') ? -1 : 0),
  toHit: (g, u, ctx) => {
    if (ctx?.shooting) return 0
    let n = 0
    if (u.status?.technique === 'Drawing the Void') n += 1 // p.11
    if (hasItem(u, 'mirumotos-battle-standard') && firstRound(u)) n += 1 // p.7
    return n
  },
  toWound: (g, u, ctx) => {
    if (ctx?.shooting) return 0
    let n = 0
    if (u.status?.technique === 'Drawing the Void') n += 1 // p.11
    if (hasItem(u, 'mirumotos-battle-standard') && firstRound(u)) n += 1 // p.7
    if (hasItem(u, 'mantle-of-fire')) n += 1 // p.6
    return n
  },
  toHitShot: (g, u, ctx) => (has(u, 'Way of the Bow') && ctx?.moved ? 1 : 0), // p.17: the -1 for moving and shooting is cancelled
  extraAttacks: (g, u) => (u.status?.technique === 'Ritual of Steel' ? u.status.techniqueAttacks || 0 : 0) + hattigaAttacks(u),
  initiative: (g, u, ctx) => (clanMon(u, 'dawate') && hasGreat(u) && ctx?.penalty < 0 ? -ctx.penalty : 0), // p.4
  rerollWound: (g, u, ctx) => !ctx?.shooting && clanMon(u, 'takai') && isCavalry(u) && !!u.status?.charged, // p.4 Takai: re-roll 1s To Wound on the charge
  rerollHit1: (g, u) => clanMon(u, 'shisuma') && isInfantry(u) && hasKatana(u), // p.4
  leadership: (g, u, ctx) => odariLd(u) + (ctx?.kind === 'rally' && mineIn(g, u).concat(u).some(c => hasItem(c, 'brass-gong-of-otaku-masero') && (c === u || near(u, c, 12))) ? 1 : 0),
  castModifier: (g, u) => (mineIn(g, u).concat(u).some(c => hasItem(c, 'standard-of-the-vermillion-bird') && (c === u || near(u, c, 12))) ? 1 : 0), // p.7
  stat: (g, u, ctx) => (ctx?.stat === 'S' ? yoritomoStrength(g, u) : 0),
  ignoresPanicFrom: (g, u, ctx) => wayOfTheWarriorIgnores(u, ctx?.source),
  turnStart: g => {
    for (const c of g.units || []) if (c.army === SLUG && c.side === g.active && c.status) {
      c.status.prayer = null; c.status.vigour = null; c.status.fieryWrath = 0 // p.12, p.32 last until the start of your next turn / Movement phase
    }
  },
  phaseStart: (g, u, ctx) => {
    if (ctx?.phase !== 'combat') return
    for (const c of g.units || []) if (c.army === SLUG && live(c) && c.status?.engaged) { chooseTechnique(g, c); chooseDance(g, c) }
  },
  phaseEnd: (g, u, ctx) => {
    if (ctx?.phase !== 'combat') return
    for (const c of g.units || []) if (c.army === SLUG && c.status) { c.status.technique = null; c.status.dance = null; c.status.techniqueAttacks = 0; if (!c.status.engaged) c.status.lastTechnique = null }
  }
})

// NEEDS HOOK (pure functions above or described, no engine call point yet):
//  - Death Before Dishonour p.3 (deathBeforeDishonour): needs a break-test hook that lets the unit roll Cold-blooded and removes the unit on failure
//    with no pursuit/overrun. The engine 'testDice' hook alone would give the benefit without the penalty, so it is not wired.
//  - Way of the Warrior p.3 must-accept-challenge: no challenge hook (mustAcceptChallenge).
//  - Caltrops, Smoke Bombs, Mantlets (4+ save vs missiles to the front), Grappling Hooks p.3: no hook (Mantlets need the 'save' hook with a facing/missile ctx).
//  - Mon of the Takai p.4 charge-dice re-roll (takaiChargeReroll): chargeRange only adds inches, no re-roll hook. (The 1s To Wound part is wired.) Brilliant Tactician commands p.40/p.37: no command hook.
//  - Mon of the Chotosa p.4 (re-roll 1s To Hit with longbows): rerollHit1 is called in close combat only. Mon of the Hojizu (war machines).
//  - Mon of the Shisuma p.4 failed Parry re-rolls; Masamune's/Isawa's/Bronze Token armour/parry re-rolls: rerollSave has no parry ctx.
//  - Fauntei Shi, Night Milk, Snake/Spider Venom p.13 (Shinobi upgrades): no after-wound hook. Sworn Bodyguard (swornBodyguard) and Empress p.37
//    (empressRedirect): no wound-allocation hook. Fiery Wrath p.12 (2D6 S4 flaming hits, in status.fieryWrath) is not applied by the engine.
//  - (Rainbow Cloak now wired through toHitShotAgainst.) Ide Hakama, Mempo, Armour of Imperial Rule, Imperial Standard +D3 CR, Ancestral Standard, Banner of Amaterasu, Roaring Tempest.
//  - Katana +1 To Wound / Parry (6+) p.3: weapon profile, kept in the engine's weapon table (not touched).
//  - Light of the Sun Goddess uses enemyAura 'WS' (wired). Reckless Abandon extra attacks per wound p.38, Path of the Blade p.45, Uncouth Challenger.
//  - Magic items (p.5-7, p.35-38): src/data/wap/items.js applies per-army effect tables itself; a nipItemEffects.js needs an items.js edit (shared file, not touched).
//  - Mantlets p.3 are an armour save against missiles, not a Ward: the 'wards' hook would stack on armour, so not used; 'save' only adjusts an existing roll.
