// The one random source in the Old World game. Never Math.random() anywhere else: a seeded
// game has to replay identically or a surprising combat result can't be reproduced.
//
// mulberry32, the same generator as the 40k game's src/rules/dice.js. The algorithm is not
// from the rulebook; only the dice it feeds are.
//
// CITATIONS: every rule in src/rules cites the page it came from as
//   tow: <file in the saved rules pages> — "<heading>" (Rulebook p.N)
// The .md files are the pages of https://tow.whfb.app/, saved locally (not included here).

export function createRng (seed) {
  if (!Number.isInteger(seed)) throw new Error(`the random seed must be a whole number, got ${seed}`)
  let a = seed >>> 0
  const next = function () {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  // the state, so a saved game can carry on with the same dice
  next.state = () => a
  next.restore = s => { a = s >>> 0 }
  return next
}

// WATCHING THE DICE, for the dice strip on the battle screen
// (src/ui/diceStrip.js). A watcher is told about each roll AFTER it is made: the faces,
// and the target where the roll knows one. It cannot change a result, and watching draws no
// extra number from the random source, so a seeded game replays the same with or without it.
// A roll made of other rolls (2D6 for Leadership is rollDice is d6) is reported once, whole.
const watchers = new Set()
let depth = 0
export function watchRolls (fn) {
  watchers.add(fn)
  return () => watchers.delete(fn)
}
function report (roll) {
  if (depth > 0) return
  for (const fn of watchers) { try { fn(roll) } catch (e) { console.error(e) } }
}
function whole (make, describe) {
  depth++
  let out
  try { out = make() } finally { depth-- }
  if (watchers.size) report(describe(out))
  return out
}

// tow: general-principles__d6.md (Rulebook p.92): the regular six-sided dice.
export function d6 (rng) {
  const v = Math.floor(rng() * 6) + 1
  if (watchers.size) report({ kind: 'd6', dice: [v] })
  return v
}

// tow: general-principles__d6.md, "D3": roll a D6 and halve it, rounding up.
export function d3 (rng) {
  return whole(() => Math.ceil(d6(rng) / 2), v => ({ kind: 'd3', dice: [v] }))
}

// One D3 or D6 (a 'D3' is a D6 halved, rounded up).
export const dN = (rng, sides) => sides === 3 ? d3(rng) : d6(rng)
export function rollDice (rng, n) {
  return whole(() => {
    const dice = []
    for (let i = 0; i < n; i++) dice.push(d6(rng))
    return dice
  }, dice => ({ kind: 'd6', dice }))
}

export function sumDice (rng, n) {
  return whole(() => {
    const dice = rollDice(rng, n)
    return { dice, total: dice.reduce((a, b) => a + b, 0) }
  }, r => ({ kind: 'sum', dice: r.dice, total: r.total }))
}

// tow: general-principles__artillery-and-scatter-dice.md: the Artillery dice is marked 2, 4, 6, 8, 10 and Misfire.
export const ARTILLERY_FACES = [2, 4, 6, 8, 10, 'misfire']
export function artilleryDie (rng) {
  return whole(() => ARTILLERY_FACES[d6(rng) - 1], v => ({ kind: 'artillery', dice: [v] }))
}

// tow: general-principles__artillery-and-scatter-dice.md: the Scatter dice is "marked with arrows
// and Hit! symbols". The page does not say how many of each: TWO Hit! faces of six is the
// standard Games Workshop scatter dice and is ASSUMED here (flagged in the hand-off). The arrow
// is taken as any direction, an angle in degrees (0 = straight up the table).
export function scatterDie (rng) {
  return whole(() => {
    const face = d6(rng)
    const hit = face <= 2
    return { face, hit, angle: hit ? null : Math.floor(rng() * 360) }
  }, r => ({ kind: 'scatter', dice: [r.hit ? 'hit' : 'arrow'], angle: r.angle }))
}

// A test against a target number: what was rolled, what was needed, whether it passed.
// "Natural 1 always fails" and "natural 6 always passes" are per-roll rules and are applied by
// the caller that knows which applies (to hit, to wound, saves).
export function rollTarget (rng, n, need) {
  return whole(() => {
    const dice = rollDice(rng, n)
    return { dice, need, passes: dice.filter(d => d >= need).length }
  }, r => ({ kind: 'target', dice: r.dice, need }))
}

// A Leadership test: roll 2D6; at or under the Leadership value passes, over it fails. There is no
// automatic pass or fail on a natural 2 or 12. A Leadership of 0 (or less, or '-') automatically fails.
// WAP Rulebook p.3 (Leadership Tests)
export function testLeadership (rng, ld) {
  return whole(() => {
    const { dice, total } = sumDice(rng, 2)
    const auto = !(ld > 0)
    return { dice, total, need: ld, passed: !auto && total <= ld, auto }
  }, r => ({ kind: 'leadership', dice: r.dice, total: r.total, need: ld, passed: r.passed }))
}

// A characteristic test: roll a D6; equal to or under the characteristic passes. A natural 6 always
// fails and a natural 1 always passes, whatever the modifiers; a characteristic of 0 or '-' fails
// automatically (no roll needed, so no die is drawn).   WAP Rulebook p.3 (Characteristics Test,
// Automatic Pass and Fail). Not used for Leadership, which has its own test.
export function characteristicTest (rng, value) {
  if (!(value > 0)) return { die: null, need: value, passed: false, auto: true }
  return whole(() => {
    const die = d6(rng)
    return { die, need: value, passed: die === 1 || (die !== 6 && die <= value), auto: false }
  }, r => ({ kind: 'target', dice: [r.die], need: value }))
}
