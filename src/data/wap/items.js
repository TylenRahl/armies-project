import { readItem } from './sentenceItems.js'
// WAP magic items: the common items of WAP Rulebook p.95-98 and every army book's items, in one shape.
//
// Item shape (the same for common and army items):
//   id          slug of the name; an army item is `${armyId}:${slug}` so two books may print the same name
//   name        display name, in title case
//   points      cost (an item printed with a tiered cost keeps the first tier here and all of them in `tiers`)
//   category    'weapon' | 'armour' | 'talisman' | 'enchanted' | 'arcane' | 'standard'
//               (army items that are none of these: 'rune', 'gift', 'other' -- part 2 refines them)
//   type        the same category in the spelling the older roster code reads ('weapon', 'armor', 'talisman',
//               'enchanted-item', 'arcane-item', 'banner')
//   army        'common' or the army book's id
//   page        the page it is printed on, `source` the citation string
//   text        the rules text as printed
//   oneUse      true when the text says "One use only"
//   restrictions  who may carry it (see RESTRICTIONS below)
//   effect      what it does, as data the rules interpreter (rules/itemEffects.js) reads. A single object or
//               { kind: 'combo', parts: [...] }. kinds:
//     stat {stat, delta | set}            weapon {S?, rules?}             rule {rule, scope: 'bearer'|'unit'|'with-unit'}
//     ward {save, vs?: 'shooting'|'missile'|'war-machine', once?}           armour {armourType, save?|fixed?|plus?}
//     reroll {what, once?}                hit-bonus {delta, phase?}       wound-on {need}
//     enemy-hit-penalty {delta}           combat-result {delta | dice}    hit-multiply {factor}
//     bound-spell {spell, power, remains?, custom?}                       dispel-bonus {delta}
//     cast-bonus {delta}                  channel-bonus {delta}           extra-dice {delta}
//     extra-power-dice {delta}            extra-spell {n}                 on-wound {...}
//     magic-resistance {value}            heal {dice}                     temp-stat {stat, dice}
//     extra-attack {S}                    one-use {trigger, does}         manual {text}
//   A part with kind 'manual' keeps only the printed text: the engine does not act on it.
// Every common item below is cited to the page it is printed on (WAP Rulebook p.95-98).

import { WAP_ARMIES } from './index.js'
import COMMON from './commonItems.json' with { type: 'json' }
import { ITEM_EFFECT_FILES } from './itemEffectsRegistry.js'
import { RULEBOOK_WEAPONS } from './weapons.js'

export const slug = s => String(s).toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const CATEGORIES = ['weapon', 'armour', 'talisman', 'enchanted', 'arcane', 'standard']
export const CATEGORY_NAMES = { weapon: 'Magic Weapon', armour: 'Magic Armour', talisman: 'Talisman', enchanted: 'Enchanted Item', arcane: 'Arcane Item', standard: 'Magic Standard', rune: 'Rune', gift: 'Gift', other: 'Item' }
// the spelling the older roster code reads
const LEGACY_TYPE = { weapon: 'weapon', armour: 'armor', talisman: 'talisman', enchanted: 'enchanted-item', arcane: 'arcane-item', standard: 'banner', rune: 'rune', gift: 'gift', other: 'other' }
const FROM_PRINTED = { 'Magic Weapon': 'weapon', 'Magic Armour': 'armour', Talisman: 'talisman', 'Arcane Item': 'arcane', 'Enchanted Item': 'enchanted', 'Magic Standard': 'standard' }
const FROM_ARMY_TYPE = { 'MAGIC WEAPONS': 'weapon', 'MAGIC ARMOUR': 'armour', TALISMANS: 'talisman', 'ARCANE ITEMS': 'arcane', 'ENCHANTED ITEMS': 'enchanted', 'MAGIC STANDARDS': 'standard' }

const rule = (r, scope = 'bearer') => ({ kind: 'rule', rule: r, scope })
const weapon = (o = {}) => ({ kind: 'weapon', ...o })
const armour = (armourType, o = {}) => ({ kind: 'armour', armourType, ...o })
const ward = (save, o = {}) => ({ kind: 'ward', save, ...o })
const stat = (s, delta) => ({ kind: 'stat', stat: s, delta })
const combo = (...parts) => ({ kind: 'combo', parts })
const manual = text => ({ kind: 'manual', text })

// What each common item does. The text for each is in commonItems.json (copied from the page).
const EFFECTS = {
  // ---- Magic Weapons, WAP Rulebook p.95 ----
  'relic-sword': { kind: 'wound-on', need: 3 }, // p.95: wounds on a 3+ unless it would normally need lower
  'sword-of-fortitude': rule('Immunity (Psychology)', 'with-unit'), // p.95
  'blade-of-sea-gold': weapon({ rules: ['Armour Piercing (3)'] }), // p.95
  'shrieking-blade': rule('Fear'), // p.95
  'sword-of-battle': combo(weapon(), stat('A', 1)), // p.95
  'sword-of-might': weapon({ S: 'S+1' }), // p.95
  'sword-of-striking': combo(weapon(), { kind: 'hit-bonus', delta: 1, phase: 'combat' }), // p.95
  'berserker-sword': combo(weapon(), rule('Frenzy'), { kind: 'flag', flag: 'cannotLoseFrenzy' }), // p.95
  'blade-of-slicing': weapon({ rules: ['Armour Piercing (2)'] }), // p.95
  'venom-sword': weapon({ rules: ['Poisoned Attacks'] }), // p.95
  'biting-blade': weapon({ rules: ['Armour Piercing (1)'] }), // p.95
  'tormentor-sword': combo(weapon(), { kind: 'on-wound', vs: ['monster', 'character'], gives: { rule: 'Stupidity', for: 'game' } }), // p.95
  'warrior-bane': combo(weapon(), { kind: 'on-wound', vs: ['monster', 'character'], gives: { lose: 'A', per: 'wound', min: 1, for: 'game' } }), // p.95
  'dragon-blade': combo(weapon(), { kind: 'hit-multiply', factor: 2, phase: 'combat' }), // p.95
  'giant-blade': weapon({ S: 'S+3' }), // p.95
  'sword-of-bloodshed': combo(weapon(), stat('A', 3)), // p.95
  'ogre-blade': weapon({ S: 'S+2' }), // p.95
  'sword-of-anti-heroes': combo(weapon(), manual('+1 Strength and +1 Attack for every enemy character in base contact with the bearer or its unit, worked out at the start of each round of combat (WAP Rulebook p.95).')), // p.95
  'sword-of-strife': combo(weapon(), stat('A', 2)), // p.95
  'fencers-blades': combo(weapon(), { kind: 'stat', stat: 'WS', set: 10 }), // p.95 (the two hand weapons: its extra Attack is the usual additional hand weapon)
  'obsidian-blade': weapon({ rules: ['Ignores Armour saves'] }), // p.95
  'sword-of-swift-slaying': combo(weapon(), rule('Always Strikes First')), // p.95
  'bone-blade': weapon({ rules: ['Multiple Wounds (D3)'] }), // p.95
  'parrying-blade': combo(weapon(), rule('Parry (5+)')), // p.95
  // ---- Magic Armour, WAP Rulebook p.95-96 ----
  'armour-of-destiny': combo(armour('heavy'), ward(4)), // p.95
  'armour-of-fortune': combo(armour('medium'), ward(5)), // p.95
  'armour-of-resilience': combo(armour('heavy'), stat('T', 1)), // p.95
  'tricksters-helm': combo(armour('helmet', { save: 6 }), { kind: 'reroll', what: 'successfulWoundsAgainst' }), // p.96
  'armour-of-silvered-steel': armour('heavy', { fixed: 2 }), // p.96
  'glittering-scales': combo(armour('light'), { kind: 'enemy-hit-penalty', delta: -1, phase: 'combat' }), // p.96
  'gamblers-armour': combo(armour('light'), ward(6)), // p.96
  'helm-of-discord': combo(armour('helmet', { save: 6 }), manual('At the start of each Close Combat phase choose an enemy character in base contact with the bearer or its unit; it takes a Leadership test and if failed cannot attack and is hit automatically that phase (WAP Rulebook p.96).')), // p.96
  'shield-of-ptolos': combo(armour('shield'), { kind: 'armour', armourType: 'shield-vs', save: 1, vs: 'shooting' }), // p.96
  spellshield: combo(armour('shield'), { kind: 'magic-resistance', value: 1 }), // p.96
  dragonhelm: combo(armour('helmet', { save: 6 }), rule('Immunity (Flaming Attacks)')), // p.96
  'enchanted-shield': armour('shield', { plus: 2 }), // p.96
  'charmed-shield': combo(armour('shield'), { kind: 'one-use', trigger: 'first-hit', does: { kind: 'ignore-hit', roll: 2 } }), // p.96
  // ---- Talismans, WAP Rulebook p.96 ----
  'talisman-of-preservation': ward(4), // p.96
  'obsidian-lodestone': { kind: 'magic-resistance', value: 3 }, // p.96
  'talisman-of-endurance': ward(5), // p.96
  dawnstone: { kind: 'reroll', what: 'armour', failed: true }, // p.96
  'obsidian-amulet': { kind: 'magic-resistance', value: 2 }, // p.96
  'opal-amulet': { kind: 'one-use', trigger: 'first-unsaved-wound', does: ward(2) }, // p.96
  'talisman-of-protection': ward(6), // p.96
  'obsidian-trinket': { kind: 'magic-resistance', value: 1 }, // p.96
  'seed-of-rebirth': rule('Regeneration (6+)'), // p.96
  'dragonbane-gem': rule('Immunity (Flaming Attacks)'), // p.96
  'lucky-trinket': { kind: 'one-use', trigger: 'failed-save', does: { kind: 'reroll', what: 'armourOrWard', n: 1 } }, // p.96
  // ---- Arcane Items, WAP Rulebook p.96-97 ----
  'channeling-staff': { kind: 'channel-bonus', delta: 1 }, // p.96
  'destroy-magic-scroll': { kind: 'one-use', trigger: 'enemy-spell', does: { kind: 'dispel-dice', dice: 6, destroyOn: 4 } }, // p.96
  'feedback-scroll': { kind: 'one-use', trigger: 'enemy-spell', does: { kind: 'feedback', hitOn: 5 } }, // p.96
  'sivejirs-hex-scroll': { kind: 'one-use', trigger: 'enemy-spell', does: { kind: 'toad' } }, // p.96
  'rod-of-power': manual('At the end of each Magic phase store up to three unused power or dispel dice in the rod; at the start of each later Magic phase roll a dice: equal or higher than the number stored adds them to the pool, lower and they are lost (WAP Rulebook p.96).'), // p.96
  'dispel-scroll': { kind: 'one-use', trigger: 'enemy-spell', does: { kind: 'dispel-dice', dice: 6, remainsInPlay: true } }, // p.96
  'the-mystic-shield-of-brag': { kind: 'one-use', trigger: 'enemy-spell-on-friendly', does: { kind: 'cancel-spell' } }, // p.96
  'scroll-of-leeching': { kind: 'one-use', trigger: 'enemy-spell', does: { kind: 'leech-dice' } }, // p.97
  'book-of-ashur': rule('Loremaster'), // p.97
  'spell-familiar': { kind: 'extra-spell', n: 1 }, // p.97
  'wizards-staff': { kind: 'extra-dice', delta: 1 }, // p.97
  'mystic-maze': { kind: 'one-use', trigger: 'enemy-spell-on-friendly', does: { kind: 'scatter-spell', dice: '3D6' } }, // p.97
  'power-familiar': { kind: 'extra-power-dice', delta: 1 }, // p.97
  'sceptre-of-stability': { kind: 'dispel-bonus', delta: 1 }, // p.97
  'tricksters-shard': { kind: 'one-use', trigger: 'own-magic-phase', does: { kind: 'dispelled-spell-wounds', roll: 4 } }, // p.97
  'wand-of-jet': { kind: 'cast-bonus', delta: 1 }, // p.97
  'earthing-rod': { kind: 'one-use', trigger: 'miscast', does: { kind: 'reroll', what: 'miscast' } }, // p.97
  'forbidden-rod': { kind: 'one-use', trigger: 'own-magic-phase', does: { kind: 'extra-power-dice', dice: 'D6', selfWound: 1 } }, // p.97
  'hypnotic-eye-scroll': { kind: 'one-use', trigger: 'enemy-spell', does: { kind: 'steal-target', ldTest: true } }, // p.97
  'power-scroll': { kind: 'one-use', trigger: 'casting', does: { kind: 'doubles-count-six' } }, // p.97
  'the-gem-of-taranto': { kind: 'one-use', trigger: 'dispelled-enemy-spell', does: { kind: 'learn-spell' } }, // p.97
  luckstone: { kind: 'one-use', trigger: 'casting-or-dispelling', does: { kind: 'reroll', what: 'allCastingOrDispelDice' } }, // p.97
  'power-stone': { kind: 'one-use', trigger: 'before-casting', does: { kind: 'extra-power-dice', dice: 'D3' } }, // p.97
  'scroll-of-shielding': { kind: 'one-use', trigger: 'enemy-spell', does: { kind: 'magic-resistance', value: 3, target: 'spell-target' } }, // p.97
  // ---- Enchanted Items, WAP Rulebook p.97-98 ----
  'fozzriks-folding-fortress': manual('After deployment zones are agreed, before deploying, place a watchtower of no more than 10x10 cm base in your deployment zone; it is treated as a standard building (WAP Rulebook p.97).'), // p.97
  'wizarding-hat': combo(rule('Level 2 Wizard'), rule('Stupidity'), { kind: 'flag', flag: 'randomLore' }), // p.97
  'crown-of-command': rule('Stubborn', 'with-unit'), // p.97
  'ruby-ring-of-ruin': { kind: 'bound-spell', spell: 'fireball', power: 4 }, // p.97
  'lifestone-of-ashraaz': { kind: 'one-use', trigger: 'start-of-combat', does: { kind: 'swap-wounds' } }, // p.97
  'orb-of-thunder': { kind: 'bound-spell', spell: 'orb-of-thunder', power: 4, remains: true, custom: true }, // p.97 (a hex on all Fly models: no spell page yet)
  'arabyan-carpet': rule('Fly (10)'), // p.97 (cannot join units)
  'healing-potion': { kind: 'one-use', trigger: 'start-of-turn', does: { kind: 'heal', dice: 'D3' } }, // p.97
  'the-other-tricksters-shard': { kind: 'reroll', what: 'successfulWards', scope: 'bearer-and-touching' }, // p.97
  'the-terrifying-mask-of-eee': combo(rule('Terror'), manual('Other models can never use their Leadership (WAP Rulebook p.97).')), // p.97
  'boots-of-flight': combo(stat('M', 10), rule('Strider'), rule('Swiftstride')), // p.97 (sets Movement to 10)
  'potion-of-speed': { kind: 'one-use', trigger: 'start-of-phase', does: { kind: 'temp-stat', stat: 'A', dice: 'D3' } }, // p.97
  'potion-of-strength': { kind: 'one-use', trigger: 'start-of-phase', does: { kind: 'temp-stat', stat: 'S', dice: 'D3' } }, // p.97
  'potion-of-toughness': { kind: 'one-use', trigger: 'start-of-phase', does: { kind: 'temp-stat', stat: 'T', dice: 'D3' } }, // p.98
  'ironcurse-icon': ward(6, { vs: 'war-machine', scope: 'bearer-and-unit' }), // p.98
  'warrior-familiar': { kind: 'extra-attack', S: 3 }, // p.98
  // ---- Magic Standards, WAP Rulebook p.98 ----
  'lichbone-pennant': { kind: 'rule', rule: 'Magic Resistance (1)', scope: 'unit' }, // p.98
  'banner-of-duty': { kind: 'reroll', what: 'rallyLeadership', delta: 1, scope: 'unit' }, // p.98: +1 Leadership when taking Rally tests
  'gleaming-pennant': { kind: 'one-use', trigger: 'first-failed-leadership-test', does: { kind: 'reroll', what: 'leadership' } }, // p.98
  'scarecrow-banner': manual('A unit with this magic standard causes Fear in models with the Fly special rule (WAP Rulebook p.98).'), // p.98
  'battle-banner': { kind: 'combat-result', dice: 'D6' }, // p.98
  'banner-of-might': { kind: 'hit-bonus', delta: 1, phase: 'first-round', scope: 'unit' }, // p.98
  'banner-of-defiance': rule('Stubborn', 'unit'), // p.98
  'wailing-banner': rule('Terror', 'unit'), // p.98
  'rampagers-standard': { kind: 'reroll', what: 'chargeDistance', scope: 'unit' }, // p.98
  'razor-standard': rule('Armour Piercing (1)', 'unit'), // p.98
  'rangers-standard': rule('Strider', 'unit'), // p.98
  'standard-of-shielding': ward(6, { vs: 'missile', scope: 'unit' }), // p.98
  'banner-of-swiftness': rule('Swiftstride', 'unit'), // p.98
  'banner-of-valour': rule('Immunity (Panic)', 'unit'), // p.98
  'standard-of-arcane-warding': rule('Magic Resistance (2)', 'unit'), // p.98
  'war-banner': { kind: 'combat-result', delta: 1 }, // p.98
  'banner-of-courage': { kind: 'reroll', what: 'breakTest', failed: true, scope: 'unit' }, // p.98
  'standard-of-discipline': combo(stat('Ld', 1), manual('The unit cannot use the General\'s Inspiring Presence; if the General joins it, other units using Inspiring Presence do not get the +1 Leadership (WAP Rulebook p.98).')), // p.98
  'banner-of-eternal-flame': rule('Flaming Attacks', 'unit') // p.98
}

// Who may carry what, beyond the category rules (WAP Rulebook p.94-98).
//   footOnly       "Model on foot only" (p.96, p.97)
//   infantryOnFoot "Infantry models on foot only" (p.97, Arabyan Carpet)
//   needs          the armour the model must be able to take as a mundane option or have already:
//                  'heavy' | 'medium' | 'light' | 'shield' (p.95: "must be able to pick this (or another armour
//                  that gives a better save value)"); a helmet needs any armour (p.95)
//   noArcane       may not choose Arcane Items (Wizarding Hat, p.97)
//   noJoin         cannot join units (Arabyan Carpet, p.97)
//   uniqueNote     (none: every item is unique, p.94)
const RESTRICTIONS = {
  'tricksters-helm': { footOnly: true, needs: 'armour' },
  'armour-of-destiny': { needs: 'heavy' },
  'armour-of-fortune': { needs: 'medium' },
  'armour-of-resilience': { needs: 'heavy' },
  'armour-of-silvered-steel': { needs: 'heavy' },
  'glittering-scales': { needs: 'light' },
  'gamblers-armour': { needs: 'light' },
  'helm-of-discord': { needs: 'armour' },
  dragonhelm: { needs: 'armour' },
  'shield-of-ptolos': { needs: 'shield' },
  spellshield: { needs: 'shield' },
  'enchanted-shield': { needs: 'shield' },
  'charmed-shield': { needs: 'shield' },
  'arabyan-carpet': { infantryOnFoot: true, noJoin: true },
  'boots-of-flight': { footOnly: true },
  'wizarding-hat': { noArcane: true }
}

// ---- building the table ----
const ITEMS = {}
export { ITEMS }

function add (it) {
  it.type = LEGACY_TYPE[it.category]
  it.oneUse = it.oneUse ?? /one use only/i.test(it.text)
  ITEMS[it.id] = it
  return it
}

// The common items, from commonItems.json (copied out of WAP Rulebook p.95-98 by the item headers).
for (const c of COMMON) {
  const id = slug(c.name)
  add({
    id, name: c.name, points: c.points, category: FROM_PRINTED[c.category], army: 'common',
    page: c.page, source: `WAP Rulebook p.${c.page}`, text: c.text,
    restrictions: RESTRICTIONS[id] || {},
    effect: EFFECTS[id] || manual(c.text)
  })
}
export const COMMON_IDS = Object.keys(ITEMS)

// ---- army items: parsed from the books' own lists into the same shape ----
// An army item's effect is read from its text where the wording is one the engine knows (a ward save, an
// armour value, a Strength bonus, a bound spell, a special rule the bearer gains); the rest stay 'manual' with
// the printed text. Part 2 refines these item by item.
const titleCase = s => String(s).toLowerCase().replace(/(^|[\s(-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Of|The|And|To|In|For|A|An)\b(?!$)/g, w => w.toLowerCase()).replace(/^./, c => c.toUpperCase())

// ---- conditions on a bonus (WAP army books: "Against X", "When charging", "if ... base contact ... Toughness 3 or lower") ----
// A sentence that carries a bonus (Strength, Armour Piercing, Multiple Wounds, Killing Blow, Ward save, a re-roll) AND a
// condition must not be applied always. It becomes { kind:'conditional', when, parts } when the condition is one the
// engine can test at attack time (itemEffects.js conditionHolds, read by combat.js), otherwise a logged manual part.
// when: { charging, firstRound, vsToughnessMin, vsToughnessMax, vsTags: [words matched against the target's army, troop
// types, category and rules] }.
const BONUS_RE = /\+\d (?:to their |to its |on their )?Strength|Armour Piercing \(\d\)|(?:Ward save|Magical Ward) \(\d\+\)|Multiple Wounds \(|Killing Blow|re-roll|\+\d Attack|special rules?\b/i
const CONDITION_RE = /\b(against|vs\.?|when|whenever|if|only|first round|while|unless|charging|except|as long as|after|until|each|every|turn|equal to|remainder|at the start|close combat|shooting|missile|roll|D6|chart|instead|choose|chosen)\b/i
export const CONDITIONAL_COUNT = { conditional: 0, manual: 0 }
const toTags = list => list.split(/,| and /).map(x => x.trim().replace(/^(?:all |any )/i, '').toLowerCase()).filter(Boolean)
function conditionOf (s) {
  let m
  const when = {}
  if (/\bWhen charging\b/i.test(s)) when.charging = true
  if (/\bIn the first round of (?:close )?combat\b/i.test(s)) when.firstRound = true
  if ((m = s.match(/\bAgainst (?:all |any )?(?:enemies|enemy models|models) (?:that have|with) Toughness (\d+) or (?:greater|higher|more)/i))) when.vsToughnessMin = +m[1]
  if ((m = s.match(/in base contact with one or more enemies with Toughness (\d+) or (?:lower|less)/i))) when.vsToughnessMax = +m[1]
  if (!Object.keys(when).length) {
    if ((m = s.match(/\bAgainst (?:all models from Warhammer: )?([A-Z][A-Za-z ,]*?),\s+(?:all|the|any|they|hits|attacks|each|every|its|their|a |an )/)) && !/^(?:Attacks|Enemies|Models|Hits|Wounds)/.test(m[1])) when.vsTags = toTags(m[1])
    else if ((m = s.match(/\bagainst ([A-Z][A-Za-z]+)\.?$/))) when.vsTags = toTags(m[1])
  }
  return Object.keys(when).length ? when : null
}
function bonusParts (s) {
  const out = []
  let m
  const w = {}
  if ((m = s.match(/\+(\d) (?:to their |to its |on their )?Strength/i))) w.S = `S+${m[1]}`
  const rules = []
  for (const r of s.matchAll(/Armour Piercing \(\d\)|Multiple Wounds \((?:D3|D6|\d)\)|Mighty Blow \(\d\)|Killing Blow/g)) rules.push(r[0])
  if (rules.length) w.rules = rules
  if (w.S || w.rules) out.push(weapon(w))
  if ((m = s.match(/\+(\d) Attacks?\b/i))) out.push({ kind: 'attacks', delta: +m[1] })
  if (/re-roll all failed (?:rolls )?To Wound|re-roll all failed To Wound/i.test(s)) out.push({ kind: 'reroll', what: 'toWound' })
  if (/successful Magical Ward saves must be re-rolled/i.test(s)) out.push({ kind: 'reroll', what: 'successfulWards' })
  return out
}
// Terror/Fear and the like, a Ward save under a condition, or a re-roll not recognised cannot be tested at attack time here.
const INEXPRESSIBLE_RE = /\+\d To Wound|Terror|Fear|(?:Ward [Ss]ave|Magical Ward) \(|Toughness (?!\d)|Hatred|Immun|Frenzy|Stubborn/i

// "Flaming Attacks, Magical Attacks and Multiple Wounds (D3)" -> the three names (commas inside brackets kept)
// (the books' spellings vary: one name each, as the engine looks it up; "Immunity (Fear, Terror)" is two immunities)
const RULE_SPELLING = { 'Always Strike First': 'Always Strikes First', 'Ignores Armour saves': 'Ignores Armour Saves', 'Ignore Armour Saves': 'Ignores Armour Saves' }
const splitRuleList = list => list.split(/,\s*(?![^()]*\))|\s+and\s+(?![^()]*\))/).map(x => x.trim().replace(/^the /i, '')).filter(x => /^[A-Z]/.test(x) && x.length < 40)
  .flatMap(x => { const im = x.match(/^Immunity \((.+,.+)\)$/); return im ? im[1].split(/,\s*/).map(y => `Immunity (${y.trim()})`) : [RULE_SPELLING[x] || x] })
export function parseArmyEffect (category, text) {
  const t = String(text).replace(/\s+/g, ' ')
  const parts = []
  let m
  const sentences = t.split(/(?<=[.!?])\s+/)
  const plain = []
  for (const s of sentences) {
    if (!BONUS_RE.test(s) || !CONDITION_RE.test(s)) { plain.push(s); continue }
    const when = conditionOf(s)
    const ps = when ? bonusParts(s) : []
    // the trailing sentence of "However, ..." drawbacks and anything the engine cannot test stays printed text
    if (when && ps.length && !INEXPRESSIBLE_RE.test(s)) { parts.push({ kind: 'conditional', when, parts: ps, text: s }); CONDITIONAL_COUNT.conditional++ } else { parts.push(manual(s)); CONDITIONAL_COUNT.manual++ }
  }
  const pt = plain.join(' ')
  const own = []
  // a ward save the bearer always has: the older "Ward save (N+)" and the WAP books' "Magical Ward (N+)" (WAP Rulebook
  // p.45); one under a condition was routed to a conditional or manual part above
  // (a ward for the bearer's unit, or a standard's for its unit, covers the unit: itemEffects.js scope)
  if ((m = pt.match(/(?:Ward save|Magical Ward) \((\d)\+\)/i))) {
    const sent = plain.find(x => /(?:Ward save|Magical Ward) \(\d\+\)/i.test(x)) || ''
    own.push(/\b(unit|units)\b/i.test(sent) || category === 'standard' ? ward(+m[1], { scope: 'bearer-and-unit' }) : ward(+m[1]))
  }
  const rules = []
  if ((m = pt.match(/Armour Piercing \((\d)\)/i)) && category === 'weapon') rules.push(`Armour Piercing (${m[1]})`)
  if (category === 'weapon') {
    for (const r of pt.matchAll(/Multiple Wounds \((?:D3|D6|\d)\)|Mighty Blow \(\d\)|Killing Blow/g)) rules.push(r[0])
    // "Magic Weapon. Great weapon. ...": the magic weapon is that kind of weapon, with its Strength and rules (WAP
    // Rulebook p.95: a magic weapon is a hand weapon unless it says otherwise; the weapons' profiles are p.60-62)
    // (only the kind named as the item's own first sentence after "Magic Weapon." and any "X only.", and only the kinds
    // whose profile has no charge-only bonus: a lance's or spear's starred bonuses would apply always through a magic
    // weapon, so those keep the hand weapon profile and their book text)
    const firstSentence = t.replace(/^Magic Weapon[.:]\s*/i, '').replace(/^[A-Z][\w' ,-]*? only\.\s*/, '').split(/(?<=\.)\s+/)[0] || ''
    const kind = (firstSentence.match(/^(Polearm|Great weapon|Flail|Additional hand weapon|Two hand weapons)\.?$/i) || [])[1]?.replace(/^Two hand weapons$/i, 'Additional hand weapon')
    const base = kind && RULEBOOK_WEAPONS[kind.toLowerCase()]
    if (base) for (const r of base.rules || []) if (!rules.includes(r)) rules.push(r)
    // the rules the weapon's attacks have ("Attacks made with this weapon have the Flaming Attacks and Killing Blow special rules")
    for (const sent of plain) {
      const wm = sent.match(/^Attacks (?:made )?with (?:this|the) (?:weapon|[\w' -]+?) (?:have|gain) the (.+?) special rules?\.?$/i)
      if (wm && !/\b(within|enemy|enemies|friendly|unit|may|once)\b/i.test(wm[1])) for (const r of splitRuleList(wm[1])) if (!rules.includes(r)) rules.push(r)
    }
    const w = rules.length ? { rules } : {}
    // (+N Strength only from a plain sentence: not one use, cumulative, per thing, a choice or a roll)
    const plusSent = plain.find(x => /\+(\d) (?:to their |to its |on their )?Strength/i.test(x)) || ''
    const plus = plusSent && !/one use|cumulative|for each|per |each |\bor |on a \d|round|turn|wounds? (?:lost|suffered)|instead|included/i.test(plusSent) && !/one use only/i.test(t) ? +plusSent.match(/\+(\d)/)[1] : 0
    const baseS = base && /^S\+(\d)$/.test(base.S) ? +base.S.slice(2) : 0
    if (plus || baseS) w.S = `S+${plus + baseS}`
    own.push(weapon(w))
  }
  // "The bearer has the Hatred special rule" / "Ikit gains the Fear and Stubborn special rules": rules the bearer
  // itself always has. A sentence about other units, enemies, a range, a choice or a single use is left as text.
  for (const sent of plain) {
    const rm = sent.match(/^(?:The )?[A-Z][\w' -]{0,40}? (?:has|have|gains?|is subject to) the (.+?) special rules?\.?$/)
    if (!rm || /\battacks (?:made )?with\b|^attacks |\bshots?\b|\bhits?\b/i.test(sent) || /\b(within|enemy|enemies|friendly|units?|army|may|once|instead|if|when|while|until|against)\b/i.test(sent)) continue
    for (const r of splitRuleList(rm[1])) {
      const wm = r.match(/^Magical Ward \((\d)\+\)$/) // a ward named as a rule is a ward save
      if (wm) { if (!own.some(p => p.kind === 'ward')) own.push(ward(+wm[1])); continue }
      if (!own.some(p => p.kind === 'rule' && p.rule === r)) own.push(rule(r))
    }
  }
  if ((m = pt.match(/\+(\d) Strength and Toughness/i))) own.push(stat('T', +m[1]))
  parts.unshift(...own)
  if ((m = t.match(/Bound spell,? Power [Ll]evel (\d)/))) {
    const sp = t.match(/contains the (?:spell )?([A-Z][\w' -]+?) (?:spell )?from the Lore of/)
    parts.push({ kind: 'bound-spell', spell: sp ? slug(sp[1]) : null, power: +m[1], custom: !sp })
  }
  // the armour a magic armour is (WAP Rulebook p.95-96, p.58): named at the start of its text, or after "Magic Armour."
  const head = t.replace(/^Magic Armour\.\s*/i, '').split(/(?<=\.)\s+/).slice(0, 2).join(' ')
  const fixed = head.match(/^(?:Heavy|Medium|Light) armour/i) || head.match(/^(?:Shield|Helmet)/i)
  if (category === 'armour' && fixed) parts.push(armour(fixed[0].toLowerCase().replace(' armour', '')))
  if (category === 'armour' && fixed && /^(?:Heavy|Medium|Light) armour/i.test(fixed[0]) && /^(?:Heavy|Medium|Light) armour and (?:a )?shield/i.test(head)) parts.push(armour('shield'))
  if (!parts.length || parts.every(p => p.kind === 'manual')) return manual(text)
  // anything the text says beyond what was read is kept alongside
  return parts.length === 1 ? parts[0] : combo(...parts)
}

export const ARMY_ITEM_COUNT = { parsed: 0, structured: 0, manual: 0, skipped: 0 }
for (const [armyId, book] of Object.entries(WAP_ARMIES)) {
  const seen = new Set()
  for (const m of book.magicItems || []) {
    // charts and headings carry no price: not items
    if (m.points == null) { ARMY_ITEM_COUNT.skipped++; continue }
    let id = `${armyId}:${slug(m.name)}`
    for (let n = 2; seen.has(id); n++) id = `${armyId}:${slug(m.name)}-${n}`
    seen.add(id)
    const category = FROM_ARMY_TYPE[m.type] || (/RUNE|TATTOO/.test(m.type || '') ? 'rune' : /^GIFTS? OF/.test(m.type || '') ? 'gift' : /ARMOUR/.test(m.type || '') ? 'armour' : 'other')
    const first = category === 'other' || category === 'rune' || category === 'gift' ? manual(m.text) : parseArmyEffect(category, m.text)
    // (where that leaves any of it unread, it is read again sentence by sentence, and taken only if wholly understood)
    const unread = first.kind === 'manual' || (first.parts || []).some(p => p.kind === 'manual')
    const effect = (unread && readItem(category, m.text)) || first
    const it = add({
      id, name: titleCase(m.name), points: m.points, ...(m.pointsTiers ? { tiers: m.pointsTiers } : {}), category, army: armyId,
      page: m.page, source: `WAP ${book.army || armyId} p.${m.page}`, text: m.text,
      restrictions: armyRestrictions(m.text), effect
    })
    ARMY_ITEM_COUNT.parsed++
    ARMY_ITEM_COUNT[it.effect.kind === 'manual' ? 'manual' : 'structured']++
  }
}

// Per-army effect files (itemEffectsRegistry.js) are applied below, after the fixed items exist.

// ---- fixed items: the items a Special Character's own entry lists (magicItems.fixed), WAP army books ----
// These are not bought: the unit carries them from the start (units.js fieldUnit). They are filed under army
// 'fixed' so the list builder never offers them to anyone else; FIXED_ITEMS[armyId][unit name] lists their ids.
const FIXED_KIND = [[/^Magic Weapon/i, 'weapon'], [/^Magic Armour/i, 'armour'], [/^Talisman/i, 'talisman'], [/^Arcane Item/i, 'arcane'], [/^Enchanted Item/i, 'enchanted'], [/^Magic Standard/i, 'standard']]
export const FIXED_ITEMS = {}
for (const [armyId, book] of Object.entries(WAP_ARMIES)) {
  for (const u of book.units || []) {
    for (const f of u.magicItems?.fixed || []) {
      const category = (FIXED_KIND.find(([re]) => re.test(f.text)) || [])[1] || 'other'
      const id = `fixed:${armyId}:${slug(u.name)}:${slug(f.name)}`
      if (ITEMS[id]) continue
      const effect = category === 'other' ? manual(f.text) : parseArmyEffect(category, f.text)
      add({
        id, name: f.name, points: 0, category, army: 'fixed', fixedFor: u.name,
        page: u.page ?? null, source: `WAP ${book.army || armyId}, ${u.name}`, text: f.text,
        restrictions: {}, effect
      })
      ;((FIXED_ITEMS[armyId] = FIXED_ITEMS[armyId] || {})[u.name] = FIXED_ITEMS[armyId][u.name] || []).push(id)
    }
  }
}

// Items the parser left manual, given structured effects by the per-army files listed in itemEffectsRegistry.js.
// A key is an item slug within the army, or a full id starting 'fixed:' for a Special Character's own item.
export const APPLIED_EFFECT_FILES = {}
export const OVERRIDDEN_PARSES = []
const partsOfEffect = e => !e ? [] : e.kind === 'combo' ? e.parts.flatMap(partsOfEffect) : [e]
for (const { armyId, effects } of ITEM_EFFECT_FILES) {
  let n = 0
  for (const [k, effect] of Object.entries(effects)) {
    const id = k.startsWith('fixed:') ? k : `${armyId}:${k}`
    const it = ITEMS[id]
    if (!it) throw new Error(`item effects for ${armyId}: no item ${id}`)
    if (it.army !== 'fixed' && it.effect.kind === 'manual') { ARMY_ITEM_COUNT.manual--; ARMY_ITEM_COUNT.structured++ }
    // An override file replaces what the parser read. It is kept (the files are hand-checked against the book), but never
    // silently: every replaced non-manual parse is listed in OVERRIDDEN_PARSES, and conditional parts the parser read
    // (a bonus that only applies against X / when charging) are kept alongside an override that has none of its own.
    let next = effect
    if (it.effect.kind !== 'manual') {
      const keep = partsOfEffect(it.effect).filter(p => p.kind === 'conditional' && !partsOfEffect(effect).some(q => q.kind === 'conditional'))
      if (keep.length) next = { kind: 'combo', parts: [...partsOfEffect(effect), ...keep] }
      OVERRIDDEN_PARSES.push({ id, parsed: it.effect.kind, keptConditional: keep.length })
    }
    it.effect = next
    n++
  }
  APPLIED_EFFECT_FILES[armyId] = (APPLIED_EFFECT_FILES[armyId] || 0) + n
}

// "General only", "Wizards only", "Infantry only" ... the first sentence of an army item's text.
function armyRestrictions (text) {
  const r = {}
  const t = String(text)
  if (/^(Army )?General only/i.test(t)) r.generalOnly = true
  if (/^(Battle Standard Bearer only|BSB only)/i.test(t)) r.bsbOnly = true
  if (/Wizards? only/i.test(t.slice(0, 80))) r.wizardOnly = true
  if (/on foot only/i.test(t.slice(0, 80))) r.footOnly = true
  const only = t.match(/^([A-Z][\w' ,]+?) only\./)
  if (only && !r.generalOnly && !r.wizardOnly) r.onlyFor = only[1]
  return r
}

export const itemById = id => ITEMS[id] || null
export const allItems = () => Object.values(ITEMS)
export const commonItems = () => COMMON_IDS.map(id => ITEMS[id])
export const armyItems = armyId => Object.values(ITEMS).filter(i => i.army === armyId)
