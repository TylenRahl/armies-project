// THE LISTS A CHOICE POINTS TO. Some army books sell "a Blessed Spawning", "a Clan Mon" or "Spites up to 50 points"
// and print the things to choose from on another page; the book reader kept the line and lost the list, so the tick
// bought nothing. The lists are written out here, and `withChoiceLists` puts them into the army's entries.
// `rules`: special rules the choice gives in the game. `playedByHand`: what it does that the game does not do itself.

// WAP Lizardmen p.5. `cost` is what a character pays; a unit pays its own price per model.
export const SPAWNINGS = [
  { name: 'Blessed Mark of the Old Ones', cost: 10, characterOnly: true, onePerArmy: true, text: 'Re-roll a total of 3 dice (To Hit, To Wound, armour or ward saves) during the game.', playedByHand: true },
  { name: 'Blessed Spawning of Sunserpent', cost: 10, text: 'Re-rolls failed Charge and Pursuit distances.', playedByHand: 'the Pursuit re-roll' },
  { name: 'Blessed Spawning of Skyserpent', cost: 10, text: 'Magic Resistance (2).', rules: ['Magic Resistance (2)'] },
  { name: 'Blessed Spawning of Snakelord', cost: 10, text: 'Devastating Charge.', rules: ['Devastating Charge'] },
  { name: 'Blessed Spawning of Beastlord', cost: 5, only: 'mounted', text: 'Mounted only. Re-rolls Stupidity and Berserk Rage tests.', playedByHand: true },
  { name: 'Blessed Spawning of Featherlord', cost: 5, text: 'Its armour save can never be reduced to worse than 6+.', playedByHand: true },
  { name: 'Blessed Spawning of Jaguarlord', cost: 5, only: 'foot', text: 'On foot only. Ambushers and Forest Strider.', rules: ['Ambushers', 'Forest Strider'] },
  { name: 'Blessed Spawning of Stillone', cost: 5, text: 'May re-roll failed Psychology tests.', playedByHand: true },
  { name: 'Blessed Spawning of Waterlord', cost: 5, only: 'foot', text: 'On foot only. Aquatic, and +2 Initiative.', rules: ['Aquatic'], playedByHand: '+2 Initiative' }
]

// WAP Nippon p.4. One Mon only in an army.
export const MONS = [
  { name: 'Mon of the Hattiga Clan', cost: 20, text: 'Shinobi add +1 when choosing sides and Scouts order; Ninja, Kabuki Dolls and Shinobi +1 Attack in the first round.', playedByHand: true },
  { name: 'Mon of the Dawate Clan', cost: 15, text: 'Great weapons only: no Initiative penalty for them.', playedByHand: true },
  { name: 'Mon of the Uesigo Clan', cost: 15, text: 'Warrior Monks gain Stubborn; Yamabushi may re-roll failed tests for Prayers of the Kami.', rules: ['Stubborn'], rulesIf: /monk/i },
  { name: 'Mon of the Shisuma Clan', cost: 10, only: 'infantry', text: 'Infantry only: with katanas, re-roll 1s To Hit and failed Parry saves.', playedByHand: true },
  { name: 'Mon of the Takai Clan', cost: 10, only: 'cavalry', text: 'Cavalry may re-roll one charge dice, and re-roll 1s To Wound on the charge.', playedByHand: true },
  { name: 'Mon of the Chotosa Clan', cost: 5, text: 'Longbows only: re-roll 1s To Hit with them.', playedByHand: true },
  { name: 'Mon of the Hojizu Clan', cost: 0, only: 'war machine', text: 'War Machines only: re-roll one failed To Hit roll or Artillery dice once a battle.', playedByHand: true },
  { name: 'Mon of the Odari Clan', cost: 0, only: 'ashigaru', text: 'Ashigaru only: +1 Leadership.', playedByHand: true }
]

// WAP Wood Elves p.6. Each Spite once in an army.
export const SPITES = [
  { name: 'A Blight of Terrors', cost: 25, text: 'The character causes Terror.', rules: ['Terror'] },
  { name: 'A Cluster of Radiants', cost: 25, text: 'Forest Spirit only: one more Dispel dice in the enemy\'s Magic phase.', playedByHand: true },
  { name: 'An Annoyance of Netlings', cost: 20, text: 'Enemies striking the character in close combat are -1 To Hit.', playedByHand: true },
  { name: 'A Muster of Malevolents', cost: 20, text: 'An extra shooting attack: 6/12", Strength 2, Magical Attacks, Multiple Shots (D6), Poisoned Attacks, Quick Shot.', playedByHand: true },
  { name: 'Hagbane Spite', cost: 20, text: 'One use: instead of dispelling, the enemy Wizard who cast within 24" takes D3 hits wounding on 4+, no armour save.', playedByHand: true },
  { name: 'A Pageant of Shrikes', cost: 15, text: 'An extra shooting attack: 12/18", Strength 4, Cumbersome, Magical Attacks, Sniper.', playedByHand: true },
  { name: 'A Befuddlement of Mischiefs', cost: 10, text: 'Bound spell (cast on 7+): a unit within 18" is subject to Stupidity until your next Magic phase.', playedByHand: true },
  { name: 'A Lamentation of Despairs', cost: 10, text: 'Bound spell (cast on 7+): a Character or Monster within 12" passes a Leadership test or takes D3 Wounds, no armour save.', playedByHand: true },
  { name: 'A Murder of Spites', cost: 10, text: 'An extra close combat attack: Strength 2, Magical Attacks, Poisoned Attacks, D6 attacks.', playedByHand: true },
  { name: 'A Resplendence of Luminescents', cost: 10, text: 'The character and its unit have Magical Attacks.', rules: ['Magical Attacks'], playedByHand: 'the part for its unit' }
]

// weapon lists the reader lost (WAP Empire p.37 and p.45, Dwarfs p.40): bought for the unit's champion
const CHAMPION_GUNS = {
  'may replace handgun with one of the following:': [['Brace of pistols', 0], ['Repeater handgun', 5], ['Highland long rifle', 10]],
  'may replace repeater handgun with one of the following:': [['Brace of pistols including one repeater pistol', 0], ['Grenade launching blunderbuss', 0], ['Highland long rifle', 0]],
  'may replace drakegun with one of the following:': [['Brace of drakefire pistols', 0], ['Trollhammer torpedo', 15]]
}

export const ALL_CHOICES = [...SPAWNINGS, ...MONS, ...SPITES]
export const choiceByName = name => ALL_CHOICES.find(c => c.name === name) || null
// the special rules a unit gets from the choices it has taken
export const choiceRules = (unitName, chosen) => chosen.flatMap(n => { const c = choiceByName(n); return c?.rules && (!c.rulesIf || c.rulesIf.test(unitName)) ? c.rules : [] })

const about = c => c.text + (c.playedByHand ? ` (The game does not do ${c.playedByHand === true ? 'this' : c.playedByHand} for you: apply it yourself.)` : '')
const mounted = e => /cavalry|chariot|monster|war beast/i.test((e.troopType || []).join(' '))
const isChar = e => ['lords', 'heroes', 'characters'].includes(e.category)

// may this unit (not a character) take a Mon with that limit?
const monFits = (m, e) => {
  const kind = (e.troopType || []).join(' ')
  if (!m.only) return true
  if (m.only === 'war machine') return /war machine/i.test(kind)
  if (m.only === 'ashigaru') return /ashigaru/i.test(e.name)
  if (m.only === 'cavalry') return /cavalry/i.test(kind)
  return /infantry/i.test(kind)
}

// Add the lists to one army's entry. The broken tick stays where it was, hidden, so saved lists keep their places.
export function withChoiceLists (armyId, e, bookUnit) {
  const opts = e.options || []
  const add = o => opts.push(o)
  // does the book let this character spend its magic allowance on one of these? ("A Priest may take Blessed
  // Spawnings and/or Magic Items up to ...")
  const allowed = word => isChar(e) && (bookUnit?.magicItems?.allowances || []).some(a => word.test(a.text) && (/^may /i.test(a.text) || a.text.toLowerCase().includes(String(e.name).toLowerCase().split(' ').pop())))
  if (armyId === 'lizardmen') {
    const sold = opts.find(o => /^may take a blessed spawning$/i.test(o.name))
    const character = allowed(/blessed spawning/i)
    if (sold || character) {
      const price = sold ? { points: sold.points, perModel: sold.perModel } : null
      if (sold) { sold.hidden = true; sold.points = 0 }
      const most = e.category === 'lords' ? 3 : 2
      for (const s of SPAWNINGS) {
        if (s.characterOnly && !character) continue
        // (a character's mount is chosen later, so it is checked with the list: choiceProblems)
        if (s.only && (s.only === 'mounted') !== mounted(e) && !character) continue
        add({ name: s.name, points: character ? s.cost : price.points, perModel: character ? false : price.perModel, group: 'spawning', most, allowance: character, only: s.only, onePerArmy: !!s.onePerArmy, text: about(s) })
      }
    }
  }
  if (armyId === 'nippon') {
    const sold = opts.find(o => /^may take a clan mon$/i.test(o.name))
    const character = allowed(/clan mon/i)
    if (sold || character) {
      const price = sold ? { points: sold.points, perModel: !!sold.perModel } : null
      if (sold) { sold.hidden = true; sold.points = 0 }
      const mons = MONS.filter(m => (character ? m.cost : monFits(m, e)))
      add({ name: 'Clan Mon', points: 0, perModel: false, options: [{ name: 'None', points: 0, active: true }, ...mons.map(m => ({ name: m.name, points: character ? m.cost : price.points, perModel: character ? false : price.perModel, allowance: character, text: about(m) }))] })
    }
  }
  if (armyId === 'wood-elves') {
    const sold = opts.find(o => /^may take spites up to a total of/i.test(o.name))
    if (sold) {
      sold.hidden = true
      const limit = Number(sold.points) || 50
      sold.points = 0
      for (const s of SPITES) add({ name: s.name, points: s.cost, perModel: false, group: 'spite', limit, onePerArmy: true, text: about(s) })
    } else if (allowed(/one spite/i)) {
      for (const s of SPITES) add({ name: s.name, points: s.cost, perModel: false, group: 'spite', most: 1, allowance: true, onePerArmy: true, text: about(s) })
    }
  }
  if (armyId === 'northland') {
    // "May take Talismans up to a total of 50": an allowance of magic items, talismans only
    const sold = opts.find(o => /^may take talismans up to a total of/i.test(o.name))
    if (sold) { sold.hidden = true; e.wapMagicPoints = Number(sold.points) || 50; sold.points = 0; e.magicOnly = 'talisman' }
  }
  // (the same guns are also listed as ticks of their own, which would arm the whole unit: hidden)
  const champion = opts.flatMap(o => (CHAMPION_GUNS[String(o.name).toLowerCase()] || []).map(([n]) => n.toLowerCase()))
  for (const o of opts) if (champion.includes(String(o.name).toLowerCase())) { o.hidden = true; o.points = 0 }
  for (const o of opts) {
    const guns = CHAMPION_GUNS[String(o.name).toLowerCase()]
    if (guns) Object.assign(o, { name: 'Champion\'s gun', points: 0, options: [{ name: 'None', points: 0, active: true }, ...guns.map(([name, points]) => ({ name: `Champion: ${name}`, points, perModel: false }))] })
    // "May take up to 2 Name-Lesser Goblins +3 points/Lesser Goblin", "may be accompanied by up to two Genies +85 points/Genie": a count
    const many = String(o.name).match(/up to (\d+|one|two|three|four|five|six) (?:(?:additional|extra) )?([A-Za-z][A-Za-z -]*?)s? \+(\d+(?:\.\d+)?) points?\/[\w -]+$/i)
    if (many) Object.assign(o, { name: many[2] === 'Crew' ? 'Extra crew' : `${many[2]}s`, points: Number(many[3]), perModel: false, stackable: true, minimum: 0, maximum: Number(many[1]) || ['one', 'two', 'three', 'four', 'five', 'six'].indexOf(many[1].toLowerCase()) + 1 })
  }
  e.options = opts
  return e
}

// what is wrong with the choices of a whole list: too many on one model, over its allowance, or taken twice
export function choiceProblems (list, findEntry, itemPoints) {
  const out = []
  const seen = new Map()
  const mons = new Set()
  for (const u of list.units) {
    const e = findEntry(list.army, u.entryId)
    const taken = u.options.map(i => e.options[i]).filter(Boolean)
    const spawn = taken.filter(o => o.group === 'spawning')
    if (spawn.length > (spawn[0]?.most ?? 9)) out.push(`${e.name}: at most ${spawn[0].most} Blessed Spawnings`)
    const rides = u.mount != null && !/^on foot$/i.test(e.mounts?.[u.mount]?.name || 'On foot')
    for (const o of spawn.filter(o => o.allowance && o.only && (o.only === 'mounted') !== rides)) out.push(`${e.name}: ${o.name} is for ${o.only === 'mounted' ? 'mounted models' : 'models on foot'} only`)
    const sub = u.options.map(i => e.options[i]?.options?.[u.optionSub?.[i]]).filter(Boolean)
    const spites = taken.filter(o => o.group === 'spite')
    if (spites.length > (spites[0]?.most ?? 99)) out.push(`${e.name}: only one Spite`)
    const paid = [...spawn.filter(o => o.allowance), ...sub.filter(o => o.allowance), ...spites.filter(o => o.allowance)].reduce((a, o) => a + (o.points || 0), 0)
    if (paid && e.wapMagicPoints && paid + itemPoints(u) > e.wapMagicPoints) out.push(`${e.name}: its magic items and blessings come to ${paid + itemPoints(u)} points, over its ${e.wapMagicPoints}`)
    const spent = spites.reduce((a, o) => a + o.points, 0)
    if (spites.length && spites[0].limit && spent > spites[0].limit) out.push(`${e.name}: ${spent} points of Spites, over its ${spites[0].limit}`)
    for (const o of taken.filter(o => o.onePerArmy)) seen.set(o.name, (seen.get(o.name) || 0) + 1)
    for (const o of sub) if (/^Mon of /.test(o.name)) mons.add(o.name)
  }
  for (const [name, n] of seen) if (n > 1) out.push(`${name}: only one in an army (${n})`)
  if (mons.size > 1 && !list.units.some(u => /tokudaira/i.test(u.entryId))) out.push(`only one Clan Mon in an army: ${[...mons].join(', ')}`)
  return out
}
