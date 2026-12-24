// WHAT A CHOICE IN THE ARMY BUILDER DOES: a weapon's profile, what a piece of armour saves, what a champion, standard
// bearer or musician is for, what a mount is, and any special rule or army-book upgrade the choice names.
// optionHelp(armyId, entry, name) -> lines of text, or null when there is nothing to say.
import { WAP_ARMIES } from './index.js'
import { choiceByName } from './choiceLists.js'
import { lookupWapWeapon } from './weapons.js'
import { ruleHelp, RULEBOOK } from './ruleHelp.js'
import { ARMOUR_PLUS } from '../../rules/saves.js'

const save = n => `+${n} armour (a ${7 - n}+ save on its own)`
const ARMOUR = [
  ['light armour', () => `Light armour: ${save(ARMOUR_PLUS.light.combat)}. (WAP Rulebook p.95)`],
  ['medium armour', () => `Medium armour: ${save(ARMOUR_PLUS.medium.combat)}. (WAP Rulebook p.95)`],
  ['heavy armour', () => `Heavy armour: ${save(ARMOUR_PLUS.heavy.combat)}. (WAP Rulebook p.95)`],
  ['shield', () => `Shield: ${save(ARMOUR_PLUS.shield.combat)}; foot soldiers get 1 more against shooting from the front, and none from behind. (WAP Rulebook p.95)`],
  ['buckler', () => `Buckler: ${save(ARMOUR_PLUS.buckler.combat)} in close combat only, nothing against shooting. (WAP Rulebook p.95)`],
  ['barding', () => `Barding: the mount is armoured, ${save(ARMOUR_PLUS.barding.combat)}, but moves 1" less. (WAP Rulebook p.95)`]
]
const COMMAND = [
  [/^general$/i, 'The army\'s leader. Friendly units within 12" may use the General\'s Leadership. An army needs exactly one; if it has Lords, it must be a Lord. (WAP Rulebook p.106)'],
  [/battle standard/i, 'Carries the army\'s great banner: friends nearby may re-roll failed Leadership tests, and it adds to the combat result. (WAP Rulebook p.106)'],
  [/standard bearer/i, 'Standard bearer: the unit adds +1 to its combat result, and may carry a magic standard if its book allows. (WAP Rulebook p.97)'],
  [/musician/i, 'Musician: a fleeing unit may re-roll its Rally test, it can make a swift reform, and it helps in a close-fought combat. (WAP Rulebook p.98)'],
  [/\(champion\)$/i, 'Champion: the unit\'s leader, with better characteristics (usually +1 Attack or +1 Ballistic Skill). The unit may use its help on Leadership tests, and it can fight challenges. (WAP Rulebook p.97)']
]
const profileLine = p => ['M', 'WS', 'BS', 'S', 'T', 'W', 'I', 'A', 'Ld'].filter(k => p[k] != null && p[k] !== '-').map(k => `${k} ${p[k]}`).join('  ')
const bare = name => String(name || '').replace(/\s*\([^()]*only[^()]*\)/gi, '').trim()

function weaponText (armyId, name) {
  const w = lookupWapWeapon(name, armyId)
  if (!w) return null
  const range = w.range === 'Combat' || w.range == null ? 'Close combat' : `Range ${w.range}`
  const s = w.S != null ? `, Strength ${w.S}` : ''
  const ap = w.AP && w.AP !== '-' ? `, Armour Piercing ${w.AP}` : ''
  return `${name.replace(/^./, c => c.toUpperCase())}: ${range}${s}${ap}.${w.rules?.length ? ` ${w.rules.join(', ')}.` : ''}`
}

export function optionHelp (armyId, entry, name) {
  const text = bare(name)
  if (!text || /^(none|as listed|on foot)$/i.test(text)) return null
  const lower = text.toLowerCase()
  const lines = []
  const book = WAP_ARMIES[armyId]
  const own = text.match(/^Champion: (.+)$/)
  if (own) return [weaponText(armyId, own[1].replace(/ including.*$/, '')) || own[1], 'For the unit\'s champion only. The game does not fire it for you yet.']
  // a Blessed Spawning, Clan Mon, Spite: from its own list
  const listed = choiceByName(text)
  if (listed) return [listed.text, ...(listed.playedByHand ? [`The game does not do ${listed.playedByHand === true ? 'this' : listed.playedByHand} for you yet.`] : [])]
  // the army book's own words for an upgrade (Black Orc, a Verminlord's Corruptor ...)
  for (const u of book?.units || []) {
    if (entry && u.page !== entry.page) continue
    for (const up of u.upgrades || []) if (up.text && lower.includes(up.name.toLowerCase()) && !lines.includes(up.text)) lines.push(up.text.replace(/\s+/g, ' '))
  }
  const cmd = COMMAND.find(([re]) => re.test(text))
  if (cmd) lines.push(cmd[1])
  for (const [word, say] of ARMOUR) if (lower.includes(word)) lines.push(say())
  // the weapons it names: "Spears", "May take a shortbow", "Two hand weapons"
  const rest = lower.replace(/^(may |can )?(take|have|be equipped with|replace [a-z ]+ with|exchange [a-z ]+ for|upgrade [a-z ]+ (with|to))\s+(an? |the )?/, '')
  for (const part of rest.split(/,| and | or | & /).map(s => s.trim().replace(/^(an? |the |additional (?=great))/, '')).filter(Boolean)) {
    if (ARMOUR.some(([word]) => part.includes(word))) continue
    const w = weaponText(armyId, part)
    if (w) lines.push(w)
  }
  // special rules it names ("May have the Ambushers special rule", "Mark of Nurgle")
  const rules = new Set([...Object.keys(RULEBOOK), ...(book?.armyRules || []).map(r => r.name)])
  for (const r of rules) {
    if (r.length > 3 && new RegExp(`\\b${r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text)) {
      const help = ruleHelp(armyId, entry, r)
      if (help) lines.push(`${r.replace(/\b([A-Z])([A-Z']+)\b/g, (_, a, b) => a + b.toLowerCase())}: ${help[0]}`)
    }
  }
  if (!lines.length) { const whole = ruleHelp(armyId, entry, text); if (whole) lines.push(...whole) }
  const ward = text.match(/magical ward \((\d)\+\)/i)
  if (ward) lines.push(`Magical Ward: a ${ward[1]}+ save against any wound, even one that ignores armour.`)
  if (/additional (peasant )?(crew|skink|beast rider|giant wolf|warhorses)/i.test(text)) lines.push('One more of them: more attacks (and for a vehicle, more Unit Strength).')
  if (/wizard level|level \d wizard/i.test(text)) lines.push('One more Wizard Level: it knows one more spell, may know higher numbered ones, and casts them better. (WAP Rulebook p.34)')
  return lines.length ? [...new Set(lines)] : null
}

// A mount: its own line of characteristics, from the book that prints it.
export function mountHelp (armyId, entry, name) {
  const want = bare(name).toLowerCase()
  if (!want || want === 'on foot') return null
  const rows = [...(entry?.profile || []), ...(WAP_ARMIES[armyId]?.units || []).flatMap(u => (u.profiles || []).map(p => ({ ...p, Name: p.name || p.Name, ...(p.stats || {}) })))]
  const row = rows.find(p => String(p.Name || '').toLowerCase().replace(/s$/, '') === want.replace(/s$/, ''))
  const lines = [`${bare(name)}: the character rides it, using the mount's Movement.`]
  if (row && profileLine(row)) lines.push(profileLine(row))
  return lines
}
