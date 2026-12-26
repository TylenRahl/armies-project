// Army rules that GIVE other special rules: the Knightly Orders of the Empire, the Witch Hunter's
// specialisms, and who counts as what for Hatred (X) and Fear of Elves. Read by rulesOf (units.js),
// so every other rule sees the granted rules as the unit's own.
// This file imports nothing from units.js: it works on the unit record alone.

// tow: magic-item__order-of-the-*.md — "Knightly Orders of the Empire" (Arcane Journal: Empire of Man p.45).
// The Knights, Inner Circle Knights and Great Gryphon Knights entries of an Order carry it in their id
// (empire-knights-panther...); a Grand Master or Chapter Master buys it as an option.
export const ORDERS = {
  panther: 'Order of the Knights Panther',
  'white-wolf': 'Order of the White Wolf',
  'blazing-sun': 'Order of the Blazing Sun',
  gravefather: 'Order of the Knights of Gravefather',
  'fiery-heart': 'Order of the Fiery Heart'
}
// (what Order a unit belongs to never changes: kept on the unit, out of sight of anything that copies it)
export function orderOf (u) {
  if (!u) return null
  if (Object.prototype.hasOwnProperty.call(u, '_order')) return u._order
  const o = orderOf0(u)
  if (u.entryId) Object.defineProperty(u, '_order', { value: o, enumerable: false, writable: true })
  return o
}
function orderOf0 (u) {
  // tow: special-rules__grand-master-of-the-knights-panther.md: Gunnery Captain belongs to the Knights Panther
  if (u.entryId === 'gunnery-captain') return 'panther'
  const m = (u.entryId || '').match(/^(?:empire-knights|inner-circle-knights|great[ -]gryphon-knights)-(panther|white-wolf|blazing-sun|gravefather|fiery-heart)(?:-core)?$/)
  if (m) return m[1]
  for (const [k, name] of Object.entries(ORDERS)) if ((u.options || []).includes(name)) return k
  return null
}
// "a Grand Master, Chapter Master or unit of Inner Circle Knights belonging to the Order"
export const isOrderMaster = u => !!orderOf(u) && /^(grand-master|chapter-master|gunnery-captain|inner-circle-knights-)/.test(u.entryId || '')

// The special rules each Order gives its models, and its masters besides.
const ORDER_RULES = {
  // magic-item__order-of-the-knights-panther.md (Charge roll re-roll: charge.js chargeRoll)
  panther: { all: ['Hatred (Warriors of Chaos + Beastmen Brayherds + Daemonic models)'], master: ['Magic Resistance (-1)'] },
  // magic-item__order-of-the-white-wolf.md (the 5+ Ward against Flaming Attacks: orderWards)
  'white-wolf': { all: ['Furious Charge'], master: [] },
  // magic-item__order-of-the-blazing-sun.md (the +1 combat result on the charge: combat.js)
  'blazing-sun': { all: ['Evasive', 'Flaming Attacks'], master: [] },
  // magic-item__order-of-the-knights-of-gravefather.md (the 6+ Ward against non-magical attacks: orderWards)
  gravefather: { all: ['Hatred (Undead models)'], master: ['Fear', 'Magical Attacks'] },
  // magic-item__order-of-the-fiery-heart.md (+1 Initiative in the first round, the re-rolls: combat.js;
  // who may join: joining.js)
  'fiery-heart': { all: ['Hatred (enemy Wizards + Orcs & Goblins)'], master: [] }
}

// tow: special-rules__suffer-not.md: the Witch Hunter's specialism, chosen in the muster list (the
// builder's options 'The Witch', 'The Revenant'...), for the Witch Hunter and any unit it has joined
const SPECIALISMS = {
  'The Witch': ['Hatred (enemy Wizards)', 'Magic Resistance (-2)'],
  'The Revenant': ['Hatred (Undead models)', 'Flaming Attacks'],
  'The Mutant': ['Hatred (Warriors of Chaos + Beastmen Brayherds)', 'Magic Resistance (-1)'],
  'The Daemon': ['Hatred (Daemonic models)', 'Magical Attacks']
}
export const specialismOf = u => (u?.entryId === 'witch-hunter' && Object.keys(SPECIALISMS).find(k => u.special?.has(k))) || null

// Every rule granted to `u` by the above. `joined`: the characters with it (their specialisms reach it).
export function grantedRules (u, joined = []) {
  const out = []
  const o = orderOf(u)
  if (o) {
    out.push(...ORDER_RULES[o].all)
    if (isOrderMaster(u)) out.push(...ORDER_RULES[o].master)
  }
  for (const c of [u, ...joined.filter(c => !c.status?.removed && c.models?.some(m => m.wounds > 0))]) {
    const sp = specialismOf(c)
    if (sp) out.push(...SPECIALISMS[sp])
  }
  return out
}

// The Orders' Ward saves, in saveFor's form (damage.js)
export function orderWards (u) {
  const o = orderOf(u)
  if (o === 'gravefather') return [{ value: 6, nonMagical: true, source: ORDERS.gravefather }]
  if (o === 'white-wolf' && isOrderMaster(u)) return [{ value: 7, flaming: 5, source: ORDERS['white-wolf'] }]
  return []
}

// Who is who, for Hatred (X) and the like. Armies are told apart by their army id; Undead and
// Daemonic models by their own special rules as well.
const ELVES = new Set(['high-elf-realms', 'wood-elf-realms', 'dark-elves'])
export const isElf = u => ELVES.has(u?.army)
const has = (u, name) => [...(u?.special || [])].some(r => r === name || r.startsWith(name + ' ('))
const KINDS = [
  [/^all enemies$/i, () => true],
  [/^enemy wizards?$/i, b => [...(b.special || [])].some(r => /^(Level \d )?Wizard$/.test(r))],
  [/^(enemy )?characters?$/i, b => (b.troopType || []).includes('Character')],
  [/^orcs? (&|and) goblins?$/i, b => b.army === 'orc-and-goblin-tribes'],
  [/^undead( models)?$/i, b => has(b, 'Undead') || ['vampire-counts', 'desert-dead-of-sand-city'].includes(b.army)],
  [/^warriors of chaos$/i, b => b.army === 'warriors-of-chaos'],
  [/^(beastmen brayherds|beasts of chaos|beastmen)$/i, b => b.army === 'beastmen-brayherds'],
  [/^daemonic( models)?$/i, b => has(b, 'Daemonic') || b.army === 'chaos-daemons'],
  // (an army named: High Elves are the High Elf Realms' models, not every elf)
  [/^high elves$/i, b => b.army === 'high-elf-realms'],
  [/^wood elves$/i, b => b.army === 'wood-elf-realms'],
  [/^dark elves$/i, b => b.army === 'dark-elves'],
  [/^elves$/i, b => isElf(b)],
  // (magic-item__dwarf-hide-banner.md: the Dwarfs' army)
  [/^dwarfs$/i, b => b.army === 'dwarfen-mountain-holds'],
  [/^ratmen$/i, b => b.army === 'ratmen'],
  // (special-rules__daemon-of-wrath.md and the rest: a god's Daemons — the same reading as daemons.js godOf)
  [/^daemons? of (wrath|plague|excess|change)$/i, (b, part) => { const g = part.split(' ').pop().toLowerCase(); return [...(b?.special || [])].some(r => r.toLowerCase() === `daemons of ${g}` || r.toLowerCase() === `daemon of ${g}`) }]
]
// Does a unit with these rules hate `b`? tow: special-rules__hatred.md: "Hatred (X)" names whom.
export function hates (rules, b) {
  for (const r of rules.filter(r => r.startsWith('Hatred'))) {
    const inside = (r.match(/\(([^)]*)\)/) || [])[1] || 'all enemies'
    // ('Orcs & Goblins' is one name; elsewhere '&' joins two: 'Beastmen Brayherds & Daemonic models')
    for (const part of inside.replace(/Orcs? & Goblins?/gi, 'Orcs and Goblins').split(/[+,&]/).map(x => x.trim()).filter(Boolean)) {
      const k = KINDS.find(([re]) => re.test(part))
      // (a name that is none of the kinds: the enemy's unit name or army, as a whole word)
      if (k ? k[1](b, part) : part.length > 2 && new RegExp(`\\b${part.replace(/s$/i, '').replace(/[^\w ]/g, '')}`, 'i').test(b.name + ' ' + (b.army || '').replace(/-/g, ' '))) return true
    }
  }
  return false
}
