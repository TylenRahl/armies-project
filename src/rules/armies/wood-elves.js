// Wood Elf army rules (WAP Wood Elves, sources/text/wood-elves.txt). Reaches the engine only through the registry.
// Mechanical here: Wood Elf Archery, Elven Grace, Forest Spirit (+ its ward), Magical Ward (n+) rules, Blessings of the Ancients,
// Martial Memories, Impale, Swiftsense, Shredding Talons, Song of Elder Forest, Call to Battle, Regenesis.
// Also wired via the engine-hooks round: Shadow Dances of Trickster, Tree Aspects, Animal Form (combatStart + stat/extraAttacks/
// toHitAgainst/rulesOf), Forest Stalker (toHitShotAgainst, any shooter).
// NEEDS HOOK (still missing): Lethal Shot (no hook gives missile Killing Blow), enchanted arrows,
// Ambush from the Worldroots, Soulshriek, Fortress of Boughs, Tree Whack (the old engine still resolves it as the known world
// D3 hits; WAP p.4 says D6 Wounds ignoring armour), Dance of Doom / Choose Opponent (Wild Sorceress).
import { registerArmy } from './index.js'
import { currentGame } from '../knightland.js'
import { terrainOf } from '../terrain.js'
import { corners, distanceBetween } from '../units.js'
import { elvenGraceWard } from './high-elves.js'

const has = (u, n) => [...(u?.special || [])].some(r => r === n || r.startsWith(n + ' (') || r.startsWith(n + '.'))
const live = c => c && !c.status?.removed && c.models?.some(m => m.wounds > 0)
const withJoined = u => [u, ...(u?.joined || []).filter(live)]
const optText = u => [...(u?.options || []), u?.mountChoice || ''].map(o => (typeof o === 'string' ? o : o?.name || o?.text || '')).join(' | ')

// Distance from a unit's corners to the nearest forest polygon vertex/inside; true when within d inches of (or in) a forest.
const pointIn = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i].y > p.y) !== (poly[j].y > p.y) && p.x < (poly[j].x - poly[i].x) * (p.y - poly[i].y) / (poly[j].y - poly[i].y) + poly[i].x) c = !c; return c }
const segD = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy; const t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0; return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy) }
export function nearForest (game, u, d) {
  if (!game || !u?.pos) return false
  const cs = corners(u)
  return terrainOf(game).filter(f => f.kind === 'wood').some(f => cs.some(p => pointIn(p, f.poly) || f.poly.some((q, i) => segD(p, q, f.poly[(i + 1) % f.poly.length]) <= d)) || f.poly.some(q => pointIn(q, cs)))
}

// WAP Wood Elves p.3 (Blessings of the Ancients): a Wizard within 6" of a forest gains +1 casting and dispel.
export const blessings = (game, u) => (has(u, 'Blessings of the Ancients') && nearForest(game, u, 6) ? 1 : 0)

// WAP Wood Elves p.3 (Forest Spirit): Fear, Forest Strider, Immunity (Psychology), Magical Attacks and Magical Ward (5+).
export const FOREST_SPIRIT_RULES = ['Fear', 'Forest Strider', 'Immunity (Psychology)', 'Magical Attacks']

// The Magical Ward (n+) printed on a unit (WAP Wood Elves p.14, p.28 and others): read by damage.js (the one reader of
// that rule, since 2026-12-05); kept here for whatever else asks for the values.
export const printedWards = u => [...(u?.special || [])].map(r => /^Magical Ward \((\d)\+\)/.exec(r)).filter(Boolean).map(m => Number(m[1]))

const near = (game, u, from, d) => !!game && live(from) && !from.status?.fleeing && distanceBetween(from, u) <= d
const friends = (game, u) => (game?.units || []).filter(c => c.side === u.side && c.placed && live(c))

// WAP Wood Elves p.4 (Shadow Dances of Trickster, Tree Aspects) and p.28 (Animal Form): at the start of each round of close combat the
// unit picks one option, never the same as the previous round; it lasts to the end of that turn. All models choose alike.
export const FORMS = {
  'Shadow Dances of Trickster': { 'Whirling Death': { rules: ['Armour Piercing (1)', 'Killing Blow'] }, 'Storm of Blades': { A: 1 }, 'The Shadows Coil': { against: -1 }, 'Woven Mist': { rules: ['Always Strikes First'] } },
  'Tree Aspects': { 'Birch Aspect': { A: 1 }, 'Oak Aspect': { T: 1 }, 'Willow Aspect': { against: -1 } },
  'Animal Form': { Bear: { S: 1 }, Boar: { T: 1 }, Wolf: { A: 1, rules: ['Armour Piercing (1)'] }, Stag: { rules: ['Impact Hits (1)', 'Mighty Blow (1)'] } }
}
const formRule = u => Object.keys(FORMS).find(k => has(u, k))
const turnKey = g => `${g?.round}:${g?.active}`
// The option in force for u this turn (null if none chosen). u.status.form = { rule, pick, key, last }
export const formOf = (g, u) => { const f = u?.status?.form; return f && g && f.key === turnKey(g) ? FORMS[f.rule]?.[f.pick] || null : null }
// Picks the option: u.status.formWish (set by a UI or test) if legal, else the first legal one (a guess with no player to ask).
export function chooseForm (g, u) {
  const rule = formRule(u); if (!rule || !g) return null
  const prev = u.status.form?.pick, names = Object.keys(FORMS[rule]).filter(n => n !== prev)
  const pick = names.includes(u.status.formWish) ? u.status.formWish : names[0]
  u.status.form = { rule, pick, key: turnKey(g) }
  return pick
}
// WAP Wood Elves p.3 Forest Stalker: -1 to be hit by missiles while inside a wood (centre of the unit in a wood).
export const inWood = (g, u) => !!g && !!u?.pos && terrainOf(g).filter(f => f.kind === 'wood').some(f => pointIn(u.pos, f.poly))

registerArmy('wood-elves', {
  // p.4 / p.28: choose at the start of each round of combat, before Impact Hits
  combatStart: (g, u) => { chooseForm(g, u) },
  stat: (g, u, ctx) => { const f = formOf(g || currentGame(), u); return f && ctx.stat in f && ['S', 'T'].includes(ctx.stat) ? f[ctx.stat] : 0 },
  extraAttacks: (g, u) => formOf(g, u)?.A || 0,
  toHitAgainst: (g, u) => formOf(g, u)?.against || 0, // Willow Aspect / The Shadows Coil: attacks against the model -1 To Hit
  // p.3 Forest Stalker: -1 to be hit by missiles while in a wood; toHitShotAgainst runs for the target's army, whoever shoots
  toHitShotAgainst: (g, u) => (has(u, 'Forest Stalker') && inWood(g, u) ? -1 : 0),
  rulesOf: (g, u) => {
    const out = []
    if (has(u, 'Forest Spirit')) out.push(...FOREST_SPIRIT_RULES) // p.3
    if (has(u, 'Wood Elf Archery')) out.push('Move & Shoot') // p.3: no -1 To Hit for moving and shooting (shooting.js reads Move & Shoot)
    if (has(u, 'Impale') && u.status?.charged) out.push('Mighty Blow (1)') // p.18 Impale (Unicorn): only in a turn it charges
    if (/Swiftsense/i.test(optText(u)) && u.status?.charged) out.push('Always Strikes First') // p.32 Swiftsense: only in a turn it charges
    if (/Shredding Talons/i.test(optText(u))) out.push('Armour Piercing (1)') // p.32 Shredding Talons
    const fm = formOf(g || currentGame(), u); if (fm?.rules) out.push(...fm.rules) // p.4 / p.28
    const game = g || currentGame()
    if (game && has(u, 'Forest Spirit')) {
      if (friends(game, u).some(c => has(c, 'Call to Battle') && near(game, u, c, 6))) out.push('Frenzy') // p.15 Call to Battle (Arch-Revenant)
      if (friends(game, u).some(c => has(c, 'Regenesis') && near(game, u, c, 6)) && !has(u, 'Regeneration')) out.push('Regeneration (6+)') // p.17 Regenesis
    }
    return out
  },
  // p.3 Martial Memories: re-roll 1s To Hit and To Wound in close combat
  rerollHit1: (g, u, ctx) => has(u, 'Martial Memories') && !ctx.shooting,
  rerollWound: (g, u, ctx) => has(u, 'Martial Memories') && !ctx.shooting,
  castModifier: (g, u) => blessings(g, u), // p.3 Blessings of the Ancients
  dispelModifier: (g, u) => blessings(g, u),
  // p.16 Song of Elder Forest: friends within 12" of a Warsong Revenant +1 Leadership, enemies within 12" -1
  leadership: (g, u) => {
    if (!g) return 0
    let n = 0
    for (const c of g.units) {
      if (!has(c, 'Song of Elder Forest') || !live(c) || !c.placed || c.status?.fleeing || !near(g, u, c, 12) || c === u) continue
      n += c.side === u.side ? 1 : -1
    }
    return Math.max(-1, Math.min(1, n)) // one effect however many Revenants (the book says "one or more")
  },
  wards: (g, u, ctx) => {
    const out = []
    const e = elvenGraceWard(u, ctx); if (e) out.push({ ...e, source: 'Elven Grace, Dodge (WAP Wood Elves p.3)' })
    if (has(u, 'Forest Spirit')) out.push({ value: 5, source: 'Forest Spirit, Magical Ward (5+) (WAP Wood Elves p.3)' })
    return out
  }
})
