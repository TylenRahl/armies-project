// Araby army rules (WAP Araby, sources/text/araby.txt). Reaches the engine only through the registry (index.js).
// Mechanical now (registered hooks):
//   testDice     -> Zealotry p.3 (Cold-blooded on Break tests in the first round of combat)
//   rulesOf      -> Holy Fury p.9, Battle Prayers p.9 (Hatred / Stubborn), Bladedances p.20 (Killing Blow), Bodyguard p.27 (Immunity (Psychology)),
//                   Crown p.6, Ring of Ali al-Mawla p.6, Hand of Fatima p.5, Standard of Al-Haikk p.6, Banner of the Jewelled Oasis p.6,
//                   Scorpion Armour p.4, Helm of the Sun's Wrath p.4, Scales of Al-Tinnin p.4, Thirsting Blade p.4, Bedayah p.4, Dhami p.4
//   wards        -> Shield of Faith p.4, Talismanic Tunic p.5, Icon of the Blessed Wali p.6, Shield of the Crescent Moon p.9
//   toHit/toWound-> Bedayah (WS via stat), Serpent's Embrace p.20, Sunspear p.4, Dhami p.4
//   toHitAgainst -> Veil of Seduction p.20, Haboob Cloak p.5
//   stat         -> Bedayah +3 WS p.4, Banner of Holy Fervour +1 I p.6
//   combatResult -> Standard of Al-Haikk p.6, Great Sultan of Araby p.27 (+1 within 12")
//   leadership   -> Echo of the Hatif p.6, Horn of Shadhavar p.6, Despot of Araby p.31 (-1 outside 12")
//   enemyAura    -> Khar-mel's Curse p.35 (-1 To Hit within 6"), Banner of the Desert p.6 (-1 WS in base contact)
//   combatStart  -> Scare Horses p.10 (Fear against Equines)
//   autoHits     -> Radiant Aura p.11 / p.23 (D6 Strength 2 Magical hits at the start of each round)
//   phaseStart   -> Bladedances p.20 (dance chosen each close combat phase), phaseEnd clears it
//   turnStart    -> Battle Prayers / Echo of the Hatif / Horn of Shadhavar last until the start of your next turn
// Pure functions written but NOT wired: see 'NEEDS HOOK' at the end of the file.
import { registerArmy } from './index.js'
import { d3, d6 } from '../dice.js'
import { say } from '../game.js'
import { distanceBetween } from '../units.js'

const SLUG = 'araby'
const norm = s => String(s).replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
const names = u => [...(u?.special || [])].map(norm)
export const has = (u, n) => { const l = n.toLowerCase(); return names(u).some(r => { r = r.toLowerCase(); return r === l || r.startsWith(l + ' (') }) }
const live = c => !!c && !c.status?.removed && !c.status?.fleeing && (c.models || []).some(m => m.wounds > 0)
const withJoined = u => [u, ...(u?.joined || []).filter(live)]
const mineIn = (g, u) => (g?.units || []).filter(c => c !== u && c.side === u.side && c.placed !== false && live(c))
const near = (a, b, r) => distanceBetween(a, b) <= r
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const itemIds = u => [...(u?.items || []), u?.banner, ...(u?.champItems || [])].filter(Boolean).map(slug)
export const hasItem = (u, id) => itemIds(u).some(i => i === id || i.endsWith(':' + id) || i.endsWith('-' + id) || i.includes(id))
const carries = (u, id) => withJoined(u).some(c => hasItem(c, id))
const troop = u => (u?.troopType || []).join(' ')
const firstRound = u => (u?.status?.roundsInCombat || 0) === 0 // same test combat.js uses
const turnKey = g => `${g?.round}:${g?.active}`
const nameOf = u => `${u?.name || ''} ${u?.entryId || ''}`
const ldOf = u => Math.max(0, ...(u?.models || []).filter(m => m.wounds > 0).map(m => m.profile?.Ld ?? 0))

// ---- ARMY SPECIAL RULES, p.3 ----
// p.3 Zealotry: one extra rank when working out Steadfast (pure: the engine's rank count has no hook, see NEEDS HOOK).
export const zealotryRanks = (u, ranks) => (has(u, 'Zealotry') ? ranks + 1 : ranks)
// p.3 Zealotry: Cold-blooded on Break tests taken in the first round of combat.
export const zealotryColdBlooded = u => has(u, 'Zealotry') && !has(u, 'Zealotry (Crew only)') && firstRound(u) // War Elephant: crew only (p.24)
// p.3 Tactical Withdrawal: Swiftstride when the Flee charge reaction is chosen (and only then).
export const tacticalWithdrawalSwiftstride = (u, reaction) => has(u, 'Tactical Withdrawal') && reaction === 'flee'

// ---- UNIT RULES ----
// p.9 Battle Prayers of The One (Cleric): Leadership test on unmodified Leadership at the start of your turn; one prayer per unit at a time.
export const PRAYERS = ['Invocation of the Blade', 'Resolve of the Devout', 'Shield of the Crescent Moon']
export function battlePrayer (game, cleric, target, name) {
  if (!has(cleric, 'Battle Prayers of The One') && !has(cleric, 'Clerics of the One') || !PRAYERS.includes(name) || cleric.status?.fleeing) return { answered: false }
  if (target.status?.prayerOfTheOne) return { answered: false, reason: 'one Battle Prayer at a time (WAP Araby p.9)' }
  const reach = has(cleric, 'Clerics of the One') || hasItem(cleric, 'scriptures-of-the-prophet') // p.26 Khalil's Scriptures: any Zealotry unit within 12"
  if (target !== cleric && !(withJoined(cleric).includes(target)) && !(reach && has(target, 'Zealotry') && near(cleric, target, 12))) return { answered: false, reason: 'out of reach' }
  const ld = ldOf(cleric); const r = d6(game.rng) + d6(game.rng)
  const answered = r <= ld
  say(game, answered ? 'good' : 'bad', `${cleric.name}: Battle Prayer ${name} - 2D6 ${r} against Leadership ${ld}: ${answered ? 'answered' : 'unanswered'} (WAP Araby p.9).`)
  if (answered) target.status.prayerOfTheOne = { name, key: turnKey(game) }
  return { answered, roll: r, ld }
}
// p.20 Bladedances: one dance per combat round, never the same twice running in one engagement.
export const DANCES = ['Kiss of the Scorpion', "Serpent's Embrace", 'Veil of Seduction']
export function chooseDance (game, u, dance) {
  if (!/bladedancer/i.test(nameOf(u))) return null
  const open = DANCES.filter(d => d !== u.status.lastDance)
  if (!open.includes(dance)) dance = open[Math.floor((game.rng ? game.rng() : 0.5) * open.length)]
  u.status.dance = dance; u.status.lastDance = dance
  say(game, 'good', `${u.name}: Bladedances - ${dance} (WAP Araby p.20).`)
  return dance
}
// p.14 Slavemaster: Leadership test each of your turns; failure = D6 Strength 3 Hits per Slavemaster. Returns the hits (caller applies them).
export function slavemasterTest (game, slaves, masters = 1) {
  const ld = ldOf(slaves); const r = d6(game.rng) + d6(game.rng)
  if (r <= ld) { say(game, 'good', `${slaves.name}: Slavemaster test 2D6 ${r} against Leadership ${ld}: passed (WAP Araby p.14).`); return { failed: false, roll: r, ld, hits: 0 } }
  let hits = 0; for (let i = 0; i < masters; i++) hits += d6(game.rng)
  say(game, 'bad', `${slaves.name}: Slavemaster test 2D6 ${r} against Leadership ${ld}: failed, ${hits} Strength 3 Hits (WAP Araby p.14).`)
  return { failed: true, roll: r, ld, hits, s: 3 }
}
// p.11 Genie Binding: Leadership test (the Magus's own) to summon; -1 cumulative for each earlier slaying. Book of Idols p.5 re-rolls a failure.
export function genieBinding (game, magus, genie, { bookOfIdols = false } = {}) {
  const penalty = genie?.slainCount || 0
  const ld = ldOf(magus) - penalty
  let r = d6(game.rng) + d6(game.rng); let rerolled = null
  if (r > ld && (bookOfIdols || hasItem(magus, 'book-of-idols'))) { rerolled = r; r = d6(game.rng) + d6(game.rng) }
  const ok = r <= ld
  say(game, ok ? 'good' : 'bad', `${magus.name}: Genie Binding 2D6 ${r}${rerolled ? ` (re-roll of ${rerolled}, p.5)` : ''} against Leadership ${ld} (penalty ${penalty}): ${ok ? 'summoned' : 'fails'} (WAP Araby p.11).`)
  return { summoned: ok, roll: r, ld, range: hasItem(magus, 'book-of-idols') ? 12 : 6 }
}
// p.11 Genies: the upgrade each kind must take.
export const GENIE_UPGRADES = { Dao: ['Natural Armour (4+)'], Djinn: ['Fly (10)'], Efreet: ['Hatred', 'Flaming Attacks', 'Immunity (Flaming Attacks)'], Marid: ['Magic Resistance (2)'] }
// p.10 Scare Horses (Camels): Fear against Equines. p.8 Arabyan Steed is an Equine.
export const scareHorsesFear = (u, foe) => /camel/i.test(nameOf(u)) && /Equine|steed|horse|pegasus|charger|destrier/i.test(`${troop(foe)} ${foe?.mount?.name || ''}`) // mount name stands in for the Equine type
// p.11, p.23 Radiant Aura (Radiant Pegasus / Pegasus Guard): D6 Strength 2 Magical hits on each unit in base contact at the start of each round.
export const radiantAura = game => d6(game.rng)
// p.22 Carpet Bombing: D3 Strength 2 Poisoned hits per Carpet Rider, as shooting against the rear.
export const carpetBombing = (game, riders) => { let n = 0; for (let i = 0; i < riders; i++) n += d3(game.rng); return n }
// p.24 Stampede (War Elephant): a missile wound forces a Panic test; Flee in a random direction; D3 Strength 5 hits through units.
export const stampedeHits = game => d3(game.rng)
// p.27 Khalil's Great Sultan / Bodyguard (p.27): Palace Guard are Immunity (Psychology) while Khalil lives.
const khalilLive = (g, u) => (g?.units || []).some(c => c.side === u.side && has(c, 'Great Sultan of Araby') && live(c))
const bearers = (g, u, id) => [u, ...mineIn(g, u)].filter(c => carries(c, id))

// What a unit is granted, as special rules, while it fights.
export function grants (game, u) {
  const out = []
  const joined = withJoined(u)
  const pr = u.status?.prayerOfTheOne?.name
  if (pr === 'Invocation of the Blade') out.push('Hatred') // p.9
  if (pr === 'Resolve of the Devout') out.push('Stubborn') // p.9
  if (joined.some(c => has(c, 'Holy Fury') || has(c, 'Battle Prayers of The One'))) out.push('Frenzy') // p.9 Holy Fury
  if (u.status?.dance === 'Kiss of the Scorpion') out.push('Killing Blow') // p.20
  if (/palace guard/i.test(nameOf(u)) && khalilLive(game, u)) out.push('Immunity (Psychology)') // p.27 Bodyguard
  if (joined.some(c => has(c, 'Righteousness of Faith')) && joined[0] === u) out.push('Re-roll Psychology tests') // p.28 label only (log text)
  if (joined[0] === u && joined.some(c => hasItem(c, 'crown-of-sultan-shaddad'))) out.push('Inspiring Presence (6)') // p.6 (wearer)
  if (joined.some(c => hasItem(c, 'ring-of-ali-al-mawla'))) out.push('Immunity (Fear)', 'Immunity (Panic)') // p.6 wearer and unit joined
  if (hasItem(u, 'hand-of-fatima')) out.push('Magic Resistance (1)') // p.5
  if (hasItem(u, 'standard-of-al-haikk')) out.push('Fear') // p.6
  if (hasItem(u, 'banner-of-the-jewelled-oasis')) out.push('Vanguard') // p.6
  if (hasItem(u, 'scorpion-armour')) out.push('Poisoned Attacks') // p.4
  if (hasItem(u, 'helm-of-the-suns-wrath')) out.push('Immunity (Flaming Attacks)', 'Hatred') // p.4
  if (hasItem(u, 'scales-of-al-tinnin')) out.push('Terror') // p.4
  if (hasItem(u, 'thirsting-blade')) out.push('Frenzy') // p.4
  if (hasItem(u, 'bedayah')) out.push('Always Strikes First') // p.4
  if (hasItem(u, 'dhami')) out.push('Lightning Attacks') // p.4
  if (hasItem(u, 'fire-eater')) out.push('Immunity (Flaming Attacks)') // p.4 (the breath weapon is a profile, see NEEDS HOOK)
  if (hasItem(u, 'banner-of-the-djinn')) out.push('Ethereal (movement only)') // p.6 label; see NEEDS HOOK
  if (hasItem(u, 'sunspear') || hasItem(u, 'horn-of-the-al-miraj')) out.push('Magical Attacks')
  if (u.status?.scareHorses) out.push('Fear') // p.10
  const opts = JSON.stringify(u.options || []) + (u.optionText || '')
  if (/spike chain/i.test(opts) && /elephant/i.test(nameOf(u))) out.push('Impact Hits (D3)') // p.24
  return out
}

const wardsOf = (g, u) => {
  const w = []
  if (hasItem(u, 'icon-of-the-blessed-wali')) w.push({ value: 6, nonMagical: true, source: 'Icon of the Blessed Wali, Magical Ward (6+) vs non-Magical Attacks (WAP Araby p.6)' })
  if (withJoined(u).some(c => c.status?.prayerOfTheOne?.name === 'Shield of the Crescent Moon') || u.status?.prayerOfTheOne?.name === 'Shield of the Crescent Moon') w.push({ value: 6, source: 'Shield of the Crescent Moon, Magical Ward (6+) (WAP Araby p.9)' })
  return w
}
const hasDance = (u, d) => u.status?.dance === d

registerArmy(SLUG, {
  rulesOf: (g, u) => grants(g, u),
  wards: (g, u) => wardsOf(g, u),
  testDice: (g, u, ctx) => ctx?.kind === 'break' && zealotryColdBlooded(u), // p.3 Zealotry
  toHit: (g, u, ctx) => {
    if (ctx?.shooting) return 0
    let n = 0
    if (hasDance(u, "Serpent's Embrace")) n += 1 // p.20
    if (hasItem(u, 'sunspear')) n += 1 // p.4
    return n
  },
  toWound: (g, u, ctx) => (!ctx?.shooting && hasItem(u, 'dhami') ? 1 : 0), // p.4
  toHitAgainst: (g, u) => (hasDance(u, 'Veil of Seduction') ? -1 : 0) + (hasItem(u, 'haboob-cloak') ? -1 : 0), // p.20, p.5
  stat: (g, u, ctx) => (ctx?.stat === 'WS' && hasItem(u, 'bedayah') ? 3 : 0) + (ctx?.stat === 'I' && hasItem(u, 'banner-of-holy-fervour') ? 1 : 0), // p.4, p.6
  combatResult: (g, u) => {
    let n = 0
    if (mineIn(g, u).concat(u).some(c => (hasItem(c, 'standard-of-al-haikk') || has(c, 'Great Sultan of Araby')) && (c === u || near(u, c, 12)))) n += 1 // p.6, p.27
    return n
  },
  leadership: (g, u, ctx) => {
    let n = 0
    if ([u, ...mineIn(g, u)].some(c => c.status?.shadhavar === turnKey(g) && (c === u || near(u, c, 12)))) n += 1 // p.6 Horn of Shadhavar (used by a bearer this turn)
    const jaffar = [u, ...mineIn(g, u)].find(c => has(c, 'Despot of Araby'))
    if (jaffar && !near(u, jaffar, 12)) n -= 1 // p.31 outside his Inspiring Presence range
    return n
  },
  enemyAura: (g, u) => {
    const out = []
    for (const c of g?.units || []) {
      if (c.side === u.side || !live(c)) continue
      if (has(c, "Khar-mel's Curse") && distanceBetween(c, u) <= 6) out.push({ what: 'toHit', mod: -1, source: "Khar-mel's Curse (WAP Araby p.35)" })
      if (hasItem(c, 'banner-of-the-desert') && distanceBetween(c, u) <= 0.1) out.push({ what: 'WS', mod: -1, source: 'Banner of the Desert (WAP Araby p.6)' })
    }
    return out
  },
  // p.10 Scare Horses (Camel Riders): Fear against Equines, judged at the start of each combat
  combatStart: (g, u, ctx) => { if (has(u, 'Scare Horses') && u.status) u.status.scareHorses = (ctx?.units || []).some(c => c.side !== u.side && scareHorsesFear(u, c)) },
  // p.11 / p.23 Radiant Aura: D6 Strength 2 Magical hits on the unit in base contact at the start of each round
  autoHits: (g, u, ctx) => {
    if (!has(u, 'Radiant Aura') || !ctx?.inContact) return []
    const n = radiantAura(g)
    say(g, 'roll', `${u.name}: Radiant Aura, D6 = ${n} Strength 2 Magical hits (WAP Araby p.11, p.23).`)
    return [{ label: 'Radiant Aura', weapon: 'Radiant Aura', models: n, s: 2, ap: 0, rules: ['Magical Attacks'] }]
  },
  turnStart: g => {
    for (const c of g.units || []) if (c.army === SLUG && c.side === g.active && c.status) { c.status.prayerOfTheOne = null; c.status.shadhavar = null } // p.9 prayers last to your next turn
  },
  phaseStart: (g, u, ctx) => {
    if (ctx?.phase !== 'combat') return
    for (const c of g.units || []) if (c.army === SLUG && live(c) && c.status?.engaged) chooseDance(g, c)
  },
  phaseEnd: (g, u, ctx) => {
    if (ctx?.phase !== 'combat') return
    for (const c of g.units || []) if (c.army === SLUG && c.status) { c.status.dance = null; if (!c.status.engaged) c.status.lastDance = null }
  }
})

// NEEDS HOOK (pure functions above or described, no engine call point yet):
//  - Zealotry p.3 extra Steadfast rank (zealotryRanks): the Steadfast rank count has no hook.
//  - Tactical Withdrawal p.3 (tacticalWithdrawalSwiftstride): Swiftstride only on the Flee charge reaction; granting it via rulesOf would also
//    give Swiftstride charges and pursuit, which the book does not.
//  - Scare Horses is only judged at the start of a combat (Fear tests on the charge come before it).
//  - Carpet Bombing p.22 / Slavemaster p.14 / Stampede p.24: dice written, no point to apply the hits.
//  - Genie Binding p.11 (genieBinding): needs a summon/spawn action; Lamp of Ala Ud-Din p.6, Rope of Kadizar p.6, Conjure Genies (see book).
//  - Martyr's Shard, Thirsting Blade 6s, Dagger of the Grand Master, Blade of Holy Wrath, Fire Eater breath, Efreet's Blade, Chalice of Pain,
//    Armour of Deflection, Bracers of the Snake, Orb of Illusion, Cloak of Shadows (-2 to be shot), Banner of the Desert (-to be shot),
//    Standard of Bel-Aliad, Standard of the Steed, Ring of Divine Healing, Nazar Amulet, Arcane items: no wound / shooting-defender / spell hook.
//  - Hand of Fatima re-roll, Haboob Cloak soft cover, Echo of the Hatif / Horn of Shadhavar activation (status.shadhavar is read, nothing sets it).
//  - Khar-mel's Curse -1 to armour and invulnerable saves p.35 (enemyAura has no save kind); Counterattack (Malik) p.34; Enchanting Beauty p.29.
//  - Strategic Genius p.28 (Core Units as Ambushers): deployment hook has no ambush choice.
//  - Magic items (p.4-6, p.26): src/data/wap/items.js applies per-army effect tables itself; an arItemEffects.js needs an items.js edit (shared file, not touched).
