// The Dark Elves' own rules (Forces of Fantasy and the Arcane Journal, Dark Elves; special-rules__*.md).

import { say } from './game.js'
import { hasRule, alive, isDead } from './units.js'
import { rollDice } from './dice.js'

const live = c => !c.status?.removed && !isDead(c)
const turnKey = game => `${game.round}:${game.active}`
const hostIn = (game, c) => game?.units?.find(h => (h.joined || []).includes(c)) || null

// Ward saves (damage.js saveFor):
// tow: special-rules__dark-runes.md 5+ against non-magical attacks; magic-item__pendant-of-khaeleth.md 5+ against
// Strength 4 or lower, 4+ against Strength 5 or higher
export function deWards (u, strength) {
  const out = []
  if (hasRule(u, 'Dark Runes')) out.push({ value: 5, nonMagical: true, source: 'Dark Runes' })
  if ((u.items || []).includes('pendant-of-khaeleth')) out.push({ value: (strength ?? 0) >= 5 ? 4 : 5, source: 'the Pendant of Khaeleth' })
  return out
}
// tow: special-rules__sea-dragon-cloak.md — +1 armour value against non-magical shooting (to 2+) (damage.js)
export const seaDragonCloak = u => hasRule(u, 'Sea Dragon Cloak')

// tow: special-rules__eternal-hatred.md — against High Elves, Hatred in every round of combat (not its mount)
export const eternalHatred = (a, b) => hasRule(a, 'Eternal Hatred') && b.army === 'high-elf-realms'

// tow: special-rules__murderous.md — fighting with a single non-magical hand weapon, natural 1s To Wound re-rolled
// (not its mount) (combat.js)
export const murderous = (a, g) => hasRule(a, 'Murderous') && !g.isMount && !g.itemId && /^hand weapons?$/i.test(String(g.weapon || '').replace(/,.*$/, '').trim())

// Extra Attacks as a model's own rule (special-rules__extra-attacks.md): '+remaining Wounds' (a War Hydra: its Wounds
// left), '+D3' (magic-item__rune-of-khaine.md) — rolled once when its combat is chosen (here: once a turn) (combat.js)
export function ownExtraAttacks (game, a, roll) {
  const r = [...(a.special || [])].find(x => x.startsWith('Extra Attacks'))
  const rune = (a.items || []).includes('rune-of-khaine')
  if (!r && !rune) return 0
  if (r && /remaining Wounds/i.test(r)) return Math.max(0, alive(a).find(m => m.role !== 'handler')?.wounds ?? 0)
  if (a.status.ownXA?.key === turnKey(game)) return a.status.ownXA.n
  const m = (r || 'Extra Attacks (+D3)').match(/\(\+(D?)(\d+)\)/)
  const n = !m ? 1 : m[1] ? roll(Number(m[2])) : Number(m[2])
  a.status.ownXA = { key: turnKey(game), n }
  if (m?.[1]) say(game, 'roll', `${a.name}: Extra Attacks (+D${m[2]}) = ${n}.`)
  return n
}

// tow: special-rules__abyssal-howl.md — enemy units within 6" -1 Leadership (to 2), not cumulative;
// special-rules__cry-of-war.md — within the Command range of a Death Hag with it (not fleeing), -1 (leadership.js)
export const abyssalHowl = (game, u, distanceBetween) => game.units.some(c => c.side !== u.side && c.placed && live(c) && hasRule(c, 'Abyssal Howl') && distanceBetween(c, u) <= 6)
export const cryOfWar = (game, u, distanceBetween, commandRange) => game.units.some(c => c.side !== u.side && c.placed && live(c) && !c.status.fleeing && (c.items || []).includes('cry-of-war') && distanceBetween(hostIn(game, c) || c, u) <= commandRange(c))

// tow: special-rules__dance-of-death.md — a successful charge: the target -1 to its Maximum Rank Bonus until the end
// of that turn's Combat phase (charge.js, combat.js rankBonus)
export function danceOfDeath (game, u, t) {
  if (!hasRule(u, 'Dance of Death')) return
  t.status.danceOfDeath = turnKey(game)
  say(game, '', `${u.name}'s Dance of Death: ${t.name} -1 to its Maximum Rank Bonus this Combat phase.`)
}
export const dancedOn = (game, u) => u.status?.danceOfDeath === turnKey(game)

// tow: special-rules__goad-beast.md — in the Command sub-phase of its turn, a friendly monster within its Command range
// (its own mount too) +D3 Attacks (to 10) until the end of the turn (ui/phases.js; combat.js reads status.goaded)
export const canGoad = (game, u) => hasRule(u, 'Goad Beast') && live(u) && u.side === game.active && u.status.goadTurn !== turnKey(game) && !u.status.fleeing
const isMonster = x => /Behemoth|Monstrous Creature|Monster/.test((x.troopType || []).join(' ') + ' ' + (x.category || ''))
export function goadTargets (game, u, distanceBetween, commandRange) {
  // (its own mount, if a monster: a Manticore or Black Dragon — the High Beastmaster's ridden monsters)
  const own = u.mount && /Monstrous Creature|Behemoth/.test((u.mount.troopType || []).join(' ') || '') || /manticore|dragon/i.test(u.mount?.name || '') ? [u] : []
  return [...own, ...game.units.filter(x => x !== u && x.side === u.side && x.placed && live(x) && isMonster(x) && distanceBetween(hostIn(game, u) || u, x) <= commandRange(u))]
}
export function goad (game, u, t) {
  u.status.goadTurn = turnKey(game)
  const n = Math.ceil(rollDice(game.rng, 1)[0] / 2)
  t.status.goaded = { key: turnKey(game), n, mount: t === u }
  say(game, 'roll', `${u.name} goads ${t === u ? 'its mount' : t.name}: D3 = ${n} — +${n} Attacks this turn.`)
}
// (its own mount: the mount's Attacks, combat.js mount group; another monster: its own)
export const goaded = (game, a, mount = false) => a.status?.goaded?.key === turnKey(game) && !!a.status.goaded.mount === mount ? a.status.goaded.n : 0

// tow: special-rules__cursed-coven.md — Doomfire Warlocks know a single spell from Dark Magic or Daemonology, chosen
// before deployment (its player's choice, asked: ui/battle.js, `slug`; with no player, the lore's first numbered
// spell), cast as a Bound spell: Power Level 2 with a Master and Unit Strength 10+, 1 with a Master, else 0 (magic.js
// boundSpellsOf)
export const covenChoices = loreSpells => [...loreSpells('dark-magic'), ...loreSpells('daemonology')]
export function covenOfDoom (game, u, loreSpells, slug = null) {
  const lore = ['dark-magic', 'daemonology'].includes(u.lore) ? u.lore : 'dark-magic'
  const s = (slug && covenChoices(loreSpells).find(x => x.slug === slug)) || loreSpells(lore).find(x => x.number)
  if (!s) return
  u.covenSpell = s.slug
  say(game, '', `${u.name} (Cursed Coven) know ${s.name}.`)
}
export function cursedCovenPower (u, unitStrength) {
  const master = alive(u).some(m => m.role === 'champion')
  return master && unitStrength(u) >= 10 ? 2 : master ? 1 : 0
}

// tow: weapons-of-war__petrifying-gaze.md — To Wound against the target's Initiative instead of its Toughness; no
// armour save (shooting.js)
export const petrifying = w => w.key === 'petrifying gaze'
