// WHAT EACH SPECIAL RULE DOES, for the hover help in the army builder and on the unit card. The 59 rules of the WAP
// Rulebook are told in our own words (RULEBOOK); an army's own rules are quoted from its army book (data/wap/<army>.json).
import { WAP_ARMIES } from './index.js'

export const RULEBOOK = {
  "Always Strikes First": [47, "Strikes first in close combat whatever its Initiative. If its Initiative is also higher than the enemy's, it re-rolls missed hits."],
  "Always Strikes Last": [47, "Strikes last whatever its Initiative. If its Initiative is also lower than the enemy's, it must re-roll successful hits. Cancels out with Always Strikes First."],
  "Ambushers": [42, "May stay off the table at the start. From turn 2, roll a dice each of your turns: on 3+ the unit arrives."],
  "Animated Construct": [47, "A magical machine or statue: cannot be poisoned and never flees, but cannot march."],
  "Aquatic": [46, "Moves through water, even deep water, as open ground, and can march and keep its rank bonus there."],
  "Armour Piercing": [46, "The enemy's armour save is worse by the number in brackets, on top of the penalty for Strength. Several sources add up."],
  "Breath Weapons": [47, "A special attack, such as dragon fire, usable once per shooting or combat phase."],
  "Devastating Charge": [46, "+1 Attack in the turn it charges."],
  "Dodge": [45, "A ward save against attacks from the front, including shooting. Not against spells or enemies that Always Strike First. Mounted models cannot use it."],
  "Ethereal": [48, "Walks through terrain. 2+ ward save against normal weapons, 5+ against magical ones. Its attacks are magical and it is Unstable."],
  "Expendable": [48, "Its death does not make other friendly units panic, unless they are Expendable too. Most characters cannot join it."],
  "Fast Cavalry": [43, "Light riders: get a free Vanguard move and can reform freely while moving."],
  "Fear": [41, "+1 combat result (+2 if it heavily outnumbers the enemy). Its own models are immune to other Fear."],
  "Fight in Extra Ranks": [47, "One more rank can attack from behind, for each number in brackets."],
  "Flammable": [44, "Attackers using fire may re-roll failed rolls to wound it."],
  "Flaming Attacks": [48, "Fire attacks: stop Regeneration, and frighten beasts, cavalry, chariots and flammable creatures."],
  "Fly": [41, "Flies over units and terrain, using its Fly distance instead of walking."],
  "Frenzy": [48, "+1 Attack and immune to psychology, but must charge if it can unless it passes a Leadership test, and cannot flee from a charge."],
  "Hatred": [46, "Re-rolls missed hits against the hated enemy in the first round of combat."],
  "Heroic Killing Blow": [47, "A 6 to wound kills outright, against any enemy except swarms, even big monsters."],
  "Hidden": [42, "Starts concealed inside a friendly unit and is revealed later."],
  "Ice Attacks": [48, "Enemies touching it, or hit by it, Always Strike Last."],
  "Ignores Armour Saves": [45, "No armour save allowed. Ward saves still work."],
  "Ignores Cover": [46, "Its shooting has no penalty for the target being in cover."],
  "Immunity": [48, "Ignores whatever is named in brackets, such as Poisoned Attacks, Killing Blow or Panic."],
  "Impact Hits": [42, "Automatic hits on the enemy in the turn it successfully charges, before anyone else strikes."],
  "Killing Blow": [49, "A 6 to wound kills outright, with no armour save. Against big creatures it only does one wound."],
  "Large Target": [45, "Taller than usual: sees further and is easier to see."],
  "Lightning Attacks": [43, "No armour save against it, except tough natural skin (Natural Armour)."],
  "Loremaster": [45, "The wizard knows every spell of one lore."],
  "Magic Resistance": [43, "A bonus to dispel spells aimed at it, and a ward save against spell damage."],
  "Magical Attacks": [45, "Counts as magic, which matters against things only magic can harm."],
  "Mixed Unit": [43, "Two kinds of model in one unit, usually beasts driven by handlers."],
  "Move or Fire": [45, "Cannot shoot in a turn it moved."],
  "Multiple Shots": [46, "Fires several shots instead of one, at -1 to hit."],
  "Multiple Wounds": [43, "Each wound that gets through counts as more than one."],
  "Natural Armour": [46, "Tough skin that gives an armour save, and adds to worn armour."],
  "Parry": [45, "A ward save in close combat against attacks from the front. Not against much stronger attackers, and not when mounted."],
  "Poisoned Attacks": [49, "+1 on rolls to wound."],
  "Quick to Fire": [48, "No penalty for moving and shooting, and can always shoot at a charging enemy."],
  "Random Attacks": [46, "Rolls a dice each time to see how many attacks it gets."],
  "Random Movement": [49, "Rolls dice to see how far it moves. Cannot march."],
  "Regeneration": [44, "A ward save from healing. Does not work against fire or a Killing Blow."],
  "Requires Two Hands": [46, "No shield in close combat while using this weapon."],
  "Scouts": [45, "Deploys after everyone else, and can set up anywhere more than 12\" from the enemy."],
  "Skirmishers": [49, "Spread-out troops that move and shoot more freely but are weak in a straight fight."],
  "Slow to Fire": [46, "Cannot shoot at an enemy that is charging it."],
  "Sniper": [50, "May aim at one particular model, such as a character, at -1 to hit."],
  "Stomp": [43, "A big creature gets extra automatic hits from trampling, struck last."],
  "Strength Bonus": [46, "Extra Strength in the first round of each new combat."],
  "Strider": [44, "Certain terrain does not slow it down."],
  "Stubborn": [44, "Never gets a penalty on its Break test for losing a combat."],
  "Stupidity": [42, "Must pass a Leadership test each turn or it just stumbles forward and does nothing else."],
  "Swiftstride": [44, "Rolls more dice when charging, fleeing and chasing, so it goes further."],
  "Terror": [44, "Causes Fear, and a unit it charges must take a Panic test."],
  "Unbreakable": [44, "Never flees from losing a combat and is immune to psychology."],
  "Unstable": [45, "Never flees, but loses an extra wound for each point it loses a combat by."],
  "Vanguard": [50, "Makes a free 6\" move after both armies have deployed."],
  "Volley Fire": [51, "The whole unit may shoot in an arc if one model can see the target, at -1 to hit."],
}

// Common rules the books explain in running text, told in our own words
const MORE = {
  'lance formation': 'Cavalry three models wide, up to five ranks deep. In a turn it charges successfully it Fights in Extra Ranks (1), riders may make two Supporting Attacks, and its ranks count double for Steadfast. (Bretonnia p.3)',
  'blessing of the lady': 'Magical Ward 6+, or 5+ against missiles (always 5+ with the Grail Vow). Lost if the model flees or refuses a challenge. (Bretonnia p.3)',
  'the knights vow': 'No Panic from friends who have not sworn a Chivalrous Vow. May only join units with the Knight\'s Vow. (Bretonnia p.3)',
  'the crusaders vow': 'No Panic from friends without a Vow, may re-roll failed Panic tests, and rolls an extra dice when charging, dropping the lowest. (Bretonnia p.3)',
  'the questing vow': 'No Panic from friends without a Vow, may re-roll failed Psychology tests, and may not use a heavy lance. (Bretonnia p.3)',
  'the grail vow': 'Immunity (Psychology) and Magical Attacks. Characters also gain +1 Weapon Skill, Attacks and Leadership. (Bretonnia p.3)',
  'the peasants duty': 'Treats any friend with a Chivalrous Vow as having Inspiring Presence (6). (Bretonnia p.3)',
  'daemon of khorne': 'Hatred (Daemons of Slaanesh), Magic Resistance (1) and Mighty Blow (1). (Daemons of Chaos p.3)',
  'daemon of nurgle': 'Hatred (Daemons of Tzeentch) and Poisoned Attacks; enemies touching it are -1 Weapon Skill. (Daemons of Chaos p.3)',
  'daemon of slaanesh': 'Hatred (Daemons of Khorne) and Armour Piercing (1); each close combat attack that wounds gives one more attack. (Daemons of Chaos p.3)',
  'daemon of tzeentch': 'Hatred (Daemons of Nurgle) and Magical Ward (6+); its Wizards re-roll channelling 1s. (Daemons of Chaos p.3)',
  'inspiring presence': 'While this leader is not fleeing, friendly units within the distance may use their Leadership instead of their own. The General\'s reaches 12". (WAP Rulebook p.106)',
  'magical ward': 'A ward save of the score shown, taken against any wound, even one that ignores armour.',
  'mighty blow': 'HOUSE RULE: +X Strength to the model\'s close combat attacks in the turn it charged. (The books give units this rule but never say what it does.)'
}
const WIZARD = /^level (\d) wizard$/

// 'Dodge (4+)', 'Hatred (Elves)', 'Expendable*', 'Cold-blooded', 'Hold the Line (see Commanders)' -> the bare name
const plain = s => String(s || '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[*"“”!.]/g, '').replace(/[’']/g, '').replace(/-/g, ' ').replace(/\s+/g, ' ').trim()
const standard = new Map(Object.entries(RULEBOOK).flatMap(([name, v]) => [[plain(name), [name, ...v]], [plain(name).replace(/s$/, ''), [name, ...v]]]))
const bookRules = book => new Map((book?.armyRules || []).filter(r => r.text).map(r => [plain(r.name), r]))
const books = new Map()
const rulesIn = id => { if (!books.has(id)) books.set(id, bookRules(WAP_ARMIES[id])); return books.get(id) }

// The explanation of a rule as lines of text, or null when no book we have says. `entry` is the army list entry, whose
// own wording comes first.
export function ruleHelp (armyId, entry, name) {
  const key = plain(name)
  const own = (entry?.specialRules || []).find(r => r.text && plain(r.name || r) === key)
  const army = rulesIn(armyId).get(key)
  // ('Forest Strider', 'Marsh Strider' are kinds of Strider)
  const std = standard.get(key) || standard.get(key.replace(/s$/, '')) || (/ striders?$/.test(key) ? standard.get('strider') : null)
  const more = MORE[key]
  const level = key.match(WIZARD)?.[1]
  const lines = []
  if (own) lines.push(own.text)
  else if (army) lines.push(`${army.text}`)
  if (std) lines.push(`${std[2]} (WAP Rulebook p.${std[1]})`)
  if (more && !own && !army) lines.push(more)
  if (level) lines.push(`A Wizard of Level ${level}: it chooses ${level} spell${level > 1 ? 's' : ''} from its lore, numbered 1 to ${Math.min(6, +level + 2)}, and always knows the lore's Signature spell too. (WAP Rulebook p.34)`)
  if (!lines.length) {
    // (a rule given by an upgrade or an ally: another army's book)
    for (const id of Object.keys(WAP_ARMIES)) { const r = rulesIn(id).get(key); if (r) { lines.push(r.text); break } }
  }
  return lines.length ? lines : null
}
