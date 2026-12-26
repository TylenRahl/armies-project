// Per-army corrections to what tools/build-army.mjs parses out of sources/text/<army>.txt.
// Applied by build-army.mjs (parseArmy) after parsing, so the JSON in this folder already carries them:
// edit here, then run `node tools/build-army.mjs <army>`. One entry per fix, each with the book page.
// Each army maps to a function that receives the parsed army and changes it in place.

// WAP Empire p.5 (KNIGHTLY ORDERS): what each Order costs, by troop type. Characters pay a flat price;
// units pay per model. A missing type means the Order cannot be taken by that type.
const ORDERS = [
  // [name, characters, cavalry, infantry, monstrous cavalry]   (points; null = not allowed)
  ['Palace Guard Knights', 0, 1, 1, 3],
  ['Knights of the Blazing Sun', 0, 1, null, 3],
  ['Knights Panther', 0, 1, null, null],
  ['Knights of the White Wolf', 10, 1, 1, 0],
  ['Black Guard of Gravefather', 0, 0, 0, null],
  ['Knights Griffon', 0, 1, null, 3],
  ['Knights of the Everlasting Light', 10, 1, null, null],
  ["Knights of Founder's Blood", 0, 1, null, null],
  ['Knights of the Black Bear', 0, 0, null, null],
  ['Knights of the Twin-Tailed Orb', 15, 2, null, null],
  ['Knights Encarmine', 10, 0, null, null],
  ['Sons of Seafather', 15, 2, null, null]
]
const COLUMN = { character: 1, cavalry: 2, infantry: 3, monstrous: 4 }

// Turns the book's bare line "May be upgraded to a Knightly Order  no points limit" (parsed with no choices)
// into a choose-one group listing the twelve Orders of p.5 with this unit type's price.
function orderChoices (kind) {
  const col = COLUMN[kind]
  return ORDERS.filter(o => o[col] !== null).map(o => ({ text: o[0], points: o[col], perModel: kind !== 'character' }))
}
function giveOrders (unit, kind) {
  const opt = (unit.options || []).find(o => /knightly order/i.test(o.text) && !(o.choices || []).length)
  if (!opt) throw new Error(`corrections: no Knightly Order option on ${unit.id}`)
  opt.text = 'May be upgraded to a Knightly Order:'
  opt.points = null; opt.perModel = false; opt.group = 'choose-one'
  opt.choices = orderChoices(kind)
}

const empire = army => {
  const unit = id => army.units.find(u => u.id === id)
  // WAP Empire p.5: Knights are Cavalry, Foot Knights Infantry, Great Gryphon Knights Monstrous Cavalry
  giveOrders(unit('knights'), 'cavalry')
  giveOrders(unit('foot-knights'), 'infantry')
  giveOrders(unit('great-gryphon-knights'), 'monstrous')
  // WAP Empire p.5: "Characters" column (Grand Masters and Chapter Masters, p.16)
  giveOrders(unit('masters-of-the-knightly-orders'), 'character')

  // WAP Empire p.36 (Flagellants): the rule text of "The End is Nigh!" was glued into its name
  const fl = unit('flagellants')
  for (const r of fl.specialRules) {
    const m = r.name.match(/^(The End is Nigh!)\s+(.*)$/s)
    if (m) { r.name = m[1]; r.text = m[2] }
  }

  // WAP Empire p.5 (Knights Griffon): the intro paragraph's last lines (two-column page) leaked into this rule's text
  const g = army.armyRules.find(r => r.name === 'KNIGHTS GRIFFON')
  if (g) g.text = g.text.replace(/\nOrders below as detailed[\s\S]*$/, '')
}

// WAP Orcs & Goblins: bullet-rule text glued into rule names, and the Fanatic's "Out of Control" bullets parsed as rules.
const orcsGoblins = army => {
  for (const u of army.units) {
    // p.55 (Mangler Cave Beasts: "Gone Crazy!", "Watch Out!"), p.77 (Crowned Warboss: "Get on Wiv it!"): rule text leaked into the name
    for (const r of u.specialRules || []) {
      const m = r.name.length > 40 && r.name.match(/^(Gone Crazy!|Watch Out!|Get on Wiv it!)\s+(.*)$/s)
      if (m) { r.name = m[1]; r.text = m[2] }
    }
    // p.35 (Fanatics, Out of Control): the five bullets under it are not special rules of their own
    if (u.id === 'fanatics') u.specialRules = u.specialRules.filter(r => !/^(It contacts|It moves off|It rolls a double|Any unit moves into contact)/.test(r.name))
  }
}


// WAP Dwarfs pp.6-10: the rune lists are two columns, so a master rune's name wrapped onto a second line leaked into the
// previous heading ("MASTER RUNE OF DRAGON / SLAYING"); the parser took the first line as the item type and the second
// as the name. Names are restored and each rune filed under its page's real section.
const DWARF_NAMES = {
  SLAYING: 'MASTER RUNE OF DRAGON SLAYING', // p.6
  'THE MAD': 'MASTER RUNE OF THE MAD SMITH', // p.6
  SPANGELHELM: 'MASTER RUNE OF OLD KING', // p.6
  BLACKHAMMER: 'MASTER RUNE OF BLACK HAMMER', // p.6
  'THE GRIM': 'MASTER RUNE OF THE GRIM SMITH', // p.6
  REDBEARD: 'MASTER RUNE OF THE REDBEARD', // p.9
  FLAME: 'MASTER RUNE OF BURSTING FLAME' // p.10
}
const dwarfs = army => {
  const section = { 6: 'WEAPON RUNES', 7: 'WEAPON RUNES', 9: 'BANNER RUNES', 10: 'ENGINEERING RUNES' }
  for (const m of army.magicItems || []) {
    if (DWARF_NAMES[m.name]) m.name = DWARF_NAMES[m.name]
    if (/^MASTER RUNE OF /.test(m.type) && section[m.page]) m.type = section[m.page]
  }
  // WAP Dwarfs pp.29-30, 36 (Bolt Thrower, Grudge Thrower, Cannon, Organ Gun, Flame Cannon): "May take engineering runes up
  // to 50 points" is a budget, not a 50-point option. The budget is carried by src/rules/runicItems.js (ENGINEERING_BUDGET).
  for (const u of army.units) u.options = (u.options || []).filter(o => !/^May take engineering runes up to/i.test(o.text))
}

// WAP Ratmen: rule names that carry stray punctuation or a cross-reference, and Hulking Bodyguard's glued troop type.
const ratmen = army => {
  const unit = id => army.units.find(u => u.id === id)
  const FIX = { 'Scurry Away!': 'Scurry Away', 'Verminous Valour.': 'Verminous Valour', 'Daemonic (see Rat Daemons)': 'Daemonic', 'Sensei (see Master Assassin)': 'Sensei', 'Leader of the Pack (see Master Mutators)': 'Leader of the Pack', 'Skittering (see Great Pox Rat)': 'Skittering', 'Clawguard (see Commanders)': 'Clawguard' }
  for (const u of army.units) for (const r of u.specialRules || []) if (FIX[r.name]) r.name = FIX[r.name] // pp.13-14, 16-17, 20, 48-55
  // WAP Ratmen p.47 (Hulking Bodyguard): "Hulking Bodyguard is Monstrous Infantry"; the Mk II is the same type
  const b = unit('hulking-bodyguard'); if (b) { b.troopType = 'Monstrous Infantry'; b.troopTags = [...new Set(b.troopTags)] }
}

// WAP High Elves: the item lists are two columns, so two long item names wrapped onto a second line and the parser kept only
// the second line as the name ("WYRMSCALE ARMOUR OF THE / DEEP" at the Magic Armour list; "AMULET OF THE PURIFYING / FLAME" at the Enchanted Items).
const HE_NAMES = { DEEP: 'WYRMSCALE ARMOUR OF THE DEEP', FLAME: 'AMULET OF THE PURIFYING FLAME' }
const highElves = army => { for (const m of army.magicItems || []) if (HE_NAMES[m.name]) m.name = HE_NAMES[m.name] }

// WAP Knightland p.34 (UNDEAD HUNTER DUKE): the heading's roman numeral was title-cased to "Undead Hunter Duke"
const knightland = army => {
  const t = army.units.find(u => u.id === 'undead-hunter-duke')
  if (!t) throw new Error('corrections: no undead-hunter-duke in knightland')
  t.name = 'Undead Hunter Duke'
}

// WAP Chaos Dwarfs p.43 (Goblin Overseer): the bullet rule's text leaked into its name
const chaosDwarfs = army => {
  const g = army.units.find(u => u.id === 'goblin-overseer')
  for (const r of g?.specialRules || []) {
    const m = r.name.match(/^(Fated\.\.\. Lucky\.\.\. Sneaky!)\s+(.*)$/s)
    if (m) { r.name = m[1]; r.text = m[2] }
  }
}

// (Kingdoms of Ind Beastmaster's Tiger: no longer corrected here; the adapter's companionRows() reads "may be accompanied by" from the notes.)

// WAP Albion p.12 (War Hounds): the parser left "UNIT SIZE: 10-30" + a stray "v" unparsed, so the unit had no size.
// WAP Albion p.3 (TRIBAL AFFILIATION): "May take one Tribal Affiliation" is a choice of the four Tribes (Falian, Finian, Fir Domain,
// Sessair), at the price printed on the option.
const TRIBES = ['Falian', 'Finian', 'Fir Domain', 'Sessair']
const albion = army => {
  const w = army.units.find(u => u.id === 'war-hounds')
  if (!w) throw new Error('corrections: no war-hounds in albion')
  w.unitSize = { min: 10, max: 30 }
  w.unparsed = (w.unparsed || []).filter(l => !/UNIT SIZE: 10-30/.test(l))
  for (const u of army.units) {
    for (const o of u.options || []) {
      if (/^May take one Tribal Affiliation$/i.test(o.text) && !(o.choices || []).length) {
        o.text = 'May take one Tribal Affiliation:'
        o.group = 'choose-one'
        o.choices = TRIBES.map(t => ({ text: t, points: o.points, perModel: o.perModel }))
        o.points = null; o.perModel = false
      }
    }
  }
}

// WAP Estalia pp.3, 10, 33: the two-column page layout glued rule names and texts together.
function estalia (army) {
  for (const r of army.armyRules || []) {
    // p.3: IMPALE's text swallowed the TACTICAL SUPREMACY heading and body next to it.
    if (r.name === 'IMPALE' && /TACTICAL SUPREMACY/.test(r.text)) {
      const [impale, rest] = r.text.split(/\s*TACTICAL SUPREMACY\s*/)
      r.text = impale.trim()
      const i = army.armyRules.indexOf(r)
      if (!army.armyRules.some(x => x.name === 'TACTICAL SUPREMACY')) army.armyRules.splice(i + 1, 0, { name: 'TACTICAL SUPREMACY', section: r.section, page: r.page, text: rest.trim() })
    }
  }
  for (const u of army.units || []) {
    for (const r of u.specialRules || []) {
      // p.10: "Face Me, You Coward!" is one rule, its name and text were run together.
      if (/^Face Me, You Coward!\s+\S/.test(r.name)) { r.text = r.name.replace(/^Face Me, You Coward!\s*/, ''); r.name = 'Face Me, You Coward!' }
    }
    // p.33: Diego's "Face Me, You Coward! (see Maestro)" was cut at the comma into "Face Me" and "You Coward! (see Maestro)".
    const sr = u.specialRules || []
    const a = sr.findIndex(r => r.name === 'Face Me'), b = sr.findIndex(r => r.name === 'You Coward! (see Maestro)')
    if (a >= 0 && b === a + 1) sr.splice(a, 2, { name: 'Face Me, You Coward! (see Maestro)' })
  }
}

// WAP Northland: two-column item pages. Two Talisman names wrapped to a second line (the parser kept only the last word as the name),
// and a few descriptions picked up a neighbouring heading or column. One entry per fix, each with its page.
const northland = army => {
  for (const m of army.magicItems || []) {
    if (m.name === 'CROW') { m.name = 'TALISMAN OF THE CARRION CROW'; m.type = 'TALISMANS' } // p.6
    else if (m.name === 'EAGLE') { m.name = 'TALISMAN OF THE SOARING EAGLE'; m.type = 'TALISMANS' } // p.6
    else if (m.name === 'THE GLEAMING TORC') m.text = m.text.replace(/\s*TALISMAN OF THE CARRION\s*$/, '') // p.6
    else if (m.name === 'SAGA OF THE SHINING HERO') { m.text = 'The model gains the Inspiring Presence (6) special rule.'; m.type = 'SAGAS' } // p.4
    else if (m.name === 'GARMR & GORMR') m.text = m.text.split('\n')[0] // p.5
    m.name = m.name.replace(/\*$/, '') // footnote star (pp.5-6)
  }
}

// WAP Desert Dead p.5 (THE LORE OF OLD DESERT): the two-column page wraps eight spell names onto a second line, so the parser kept only
// the last word as the name ("WIND", "DEAD", "HORROR"...) and left the first line of the next heading on the end of the previous
// spell's text. Names are restored from the page and the leaked heading line is cut from the text.
const OLD_DESERT_NAMES = {
  WIND: "THE DESERT INCANTATION OF THE DESERT WIND", DEAD: "THE ETERNAL INCANTATION OF THE ETERNAL DEAD",
  RETRIBUTION: "THE AVENGER INCANTATION OF RETRIBUTION", 'SCARAB SONG': "THE SCARAB INCANTATION OF THE SCARAB SONG",
  SMITING: "SUNLORD'S INCANTATION OF RIGHTEOUS SMITING", HORROR: "THE QUAKING INCANTATION OF QUAKING HORROR",
  DESICCATION: "THE WITHERING INCANTATION OF DESICCATION", SKULLSTORM: "LIONESS'S INCANTATION OF THE SKULLSTORM"
}
// WAP Desert Dead p.11 (LICH PRIESTS): the MAGIC line gives only "A Lich High Priest is a Level 3 Wizard"; the Lich Priest's level is
// not printed. House rule (docs/rules/house-rules.md): Level 1, as every other book's lesser wizard, and the book sells "an additional
// Wizard Level" (+35) on this entry.
const tombKings = army => {
  for (const sp of army.spells || []) {
    if (OLD_DESERT_NAMES[sp.name]) sp.name = OLD_DESERT_NAMES[sp.name]
    sp.text = String(sp.text || '').replace(/\n[A-Z][A-Z' ]+$/, '')
  }
  const lp = army.units.find(u => u.id === 'lich-priests')
  if (!lp) throw new Error('corrections: no lich-priests in desert-dead')
  if (!/Lich Priest is a Level/.test(lp.magic || '')) lp.magic = 'A Lich Priest is a Level 1 Wizard. ' + lp.magic
}

export const CORRECTIONS = { 'desert-dead': tombKings, northland, estalia, 'chaos-dwarfs': chaosDwarfs, knightland, empire, 'orcs-goblins': orcsGoblins, dwarfs, ratmen, 'high-elves': highElves, albion }
export function applyCorrections (army) {
  if (CORRECTIONS[army.army]) CORRECTIONS[army.army](army)
  return army
}
