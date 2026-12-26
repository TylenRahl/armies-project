// THE CHALLENGE SCENE: when a challenge is accepted the two heroes step out and meet between the units, and the units they
// were fighting with drop back and cheer, hopping up and down; then everything goes back where it really is.
//
// A PICTURE ONLY. By the printed rules (WAP Rulebook p.65) the units stay locked in combat and every other model still fights that
// round; the scene is played before any dice are rolled (rules/combat.js calls game.onChallenge as the challenge is accepted)
// and nothing here is read by the rules: no unit is moved, the positions drawn are an offset that ends at nothing.
// No Math.random: each model hops out of step by its place in the unit.

import { corners } from '../rules/units.js'
import { dirOf } from '../rules/geometry.js'
import { slotsWithJoined } from './joinedSlots.js'

const BACK = 3 // inches the units drop back
const IN = 800; const HOLD = 1800; const OUT = 600 // milliseconds: step out, cheer, return
const ease = t => t * t * (3 - 2 * t)
const mid = cs => ({ x: (cs[0].x + cs[1].x) / 2, y: (cs[0].y + cs[1].y) / 2 })

export function createDuelFx ({ redraw, enabled = () => true, cheer = () => {} }) {
  let scene = null
  const k = now => {
    const t = now - scene.t0
    return t < IN ? ease(t / IN) : t < IN + HOLD ? 1 : Math.max(0, 1 - ease((t - IN - HOLD) / OUT))
  }
  const TOTAL = IN + HOLD + OUT
  // THE STAND-OFF (TylenRahl, 2026-12-23: "people should be squaring each other off"): when the scene is over the units are back in their
  // places but the two heroes stay out in the middle, facing each other and circling slowly, until the fight is done (`end`).
  const frame = () => {
    if (!scene) return
    if (!scene.over && performance.now() - scene.t0 >= TOTAL) { scene.over = true; const done = scene.done; done() }
    redraw()
    requestAnimationFrame(frame)
  }
  // where a side's hero stands in its unit now (its front rank), the host's front edge, and the way to the foe
  function side (me, foe) {
    const host = me.host
    const front = mid(corners(host)); const theirs = mid(corners(foe.host))
    const d = Math.hypot(theirs.x - front.x, theirs.y - front.y) || 1
    const back = dirOf(host.facing) // (the unit drops straight back, the way its own ranks run, not along the line to the foe)
    const slot = me.unit === host
      ? null // (a hero fighting on its own is the whole unit: it stays and hops)
      : slotsWithJoined(host).find(s => me.model ? s.model === me.model : s.unit === me.unit)
    return { me, host, front, away: { x: -back.x, y: -back.y }, slot }
  }
  return {
    get active () { return !!scene },
    // the scene itself is running (the combat smoke is cleared for it), as against the stand-off after it
    get playing () { return !!scene && !scene.over },
    end () { if (scene) { scene = null; redraw() } },
    // resolves when the scene is over (at once when switched off, or when a hero cannot be placed)
    // `resume`: a challenge carried over from the last round: no scene, the heroes go straight out to face each other
    play ({ a, b, resume = false }) {
      if (!enabled() || scene || !a?.host || !b?.host) return Promise.resolve()
      const A = side(a, b); const B = side(b, a)
      const M = { x: (A.front.x + B.front.x) / 2, y: (A.front.y + B.front.y) / 2 }
      if (resume) { scene = { t0: performance.now() - TOTAL - 1, sides: [A, B], M, done: () => {}, over: true }; frame(); return Promise.resolve() }
      setTimeout(() => { if (scene) cheer() }, IN - 100) // (the units are back in their places: the crowd roars)
      return new Promise(resolve => { scene = { t0: performance.now(), sides: [A, B], M, done: resolve }; frame() })
    },
    // the middle of the two fronts (where the camera goes)
    meetingPoint ({ a, b }) { const A = mid(corners(a.host)); const B = mid(corners(b.host)); return { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 } },
    // how far a unit is drawn from where it is (null: not in the scene)
    offsetFor (unit, now) {
      const s = scene?.sides.find(x => x.host.id === unit.id)
      if (!s || !s.slot) return null
      const f = k(now) * BACK
      return { x: s.away.x * f, y: s.away.y * f }
    },
    // how high a model hops, 0 to 1 (a cheering unit, its models out of step)
    hopFor (unit, index, now) {
      if (!scene || !scene.sides.some(x => x.host.id === unit.id)) return 0
      const t = (now - scene.t0) / 1000
      return k(now) < 0.6 ? 0 : Math.abs(Math.sin(t * 7 + index * 1.7))
    },
    // a hero drawn out of its unit's ranks while it steps out
    hides (unit, slot) {
      return !!scene && scene.sides.some(s => s.slot && s.host.id === unit.id && (s.me.model ? slot.model === s.me.model : slot.unit === s.me.unit))
    },
    // the heroes as they stand now: [{ owner, model, at, facing }]
    heroes (now) {
      if (!scene) return []
      const [A, B] = scene.sides
      // (they walk out in the first part of the scene and stay out; after it they circle each other, squared off)
      const t = now - scene.t0
      const kk = t < IN ? ease(t / IN) : 1
      const circling = t > IN ? 0.5 * Math.sin((t - IN) / 1100) : 0
      const line = Math.atan2(B.front.y - A.front.y, B.front.x - A.front.x) + circling
      const gap = t > IN + HOLD ? 0.8 + 0.12 * Math.sin((t - IN - HOLD) / 500) : 0.8 // (a step in, a step out)
      return [[A, line, -gap], [B, line + Math.PI, gap]].filter(([s]) => s.slot).map(([s, face, g]) => {
        const meet = { x: scene.M.x + Math.cos(line) * g, y: scene.M.y + Math.sin(line) * g }
        return { owner: s.slot.unit, model: s.slot.model, facing: face, at: { x: s.slot.at.x + (meet.x - s.slot.at.x) * kk, y: s.slot.at.y + (meet.y - s.slot.at.y) * kk } }
      })
    }
  }
}
