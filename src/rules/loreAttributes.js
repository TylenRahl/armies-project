// The lore attributes the generic reader in spellEffects.js (onCastAttribute) could not take from the data: each is
// worked out here by lore, after a spell of that lore has been cast and not dispelled. Cited by army book page.
// Still by hand: Glamourweaving (WAP Wood Elves, Lore of Athel Loren), -3" to ranges against friends near the Wizard.
import { say } from './game.js'
import { d6 } from './dice.js'
import { spellHits, addEffect } from './spells.js'
import { hasRule, alive, isDead } from './units.js'

const phaseKey = game => `${game.round}:${game.active}`
const live = u => u && !u.status.removed && !isDead(u)

// WAP Dogs of War (Volatile Wizardry): +1 to cast for each success earlier this Magic phase, and the same again added
// to the Miscast table if it goes wrong.
export const volatileBonus = (game, u) => (u.status.volatile?.key === phaseKey(game) ? u.status.volatile.n : 0)
// WAP Ogre Kingdoms p.5 (Bloodgruel): +1 on the Wizard's next casting or dispelling total, spent when it is used.
export function takeBloodgruel (u) {
  if (!u?.status?.bloodgruel) return 0
  u.status.bloodgruel = false
  return 1
}

// Returns true when the lore's attribute was worked out here. `tools` = { run, within } from spellEffects.js.
export function loreAttribute (game, caster, lore, spell, ctx, { run, within }) {
  const name = lore.attribute.name
  const t = ctx.target
  const foe = t && t.side !== caster.side ? t : null
  const src = { spell: { id: lore.id, name } }
  switch (lore.id) {
    // (The Restless Dead is done before the attribute kinds are looked at, spellEffects.js)
    case 'tomb-kings-nehekhara': return true
    // WAP Bretonnia (Favour of the Lady): a friendly unit with the Blessing re-rolls Magical Ward 1s until the next
    // Bretonnian Magic phase
    case 'bretonnia-lady': {
      if (!t || t.side !== caster.side || !hasRule(t, 'Blessing of the Lady') || t.upgradeFlags?.rerollWard1) return true
      t.upgradeFlags = { ...(t.upgradeFlags || {}), rerollWard1: true }
      t.upgradeFlagFrom = { ...(t.upgradeFlagFrom || {}), rerollWard1: name }
      addEffect(game, { kind: 'lore', unitId: t.id, casterId: caster.id, side: caster.side, spellName: name, until: 'nextMagicPhase', revert: () => { delete t.upgradeFlags.rerollWard1; delete t.upgradeFlagFrom.rerollWard1 } })
      say(game, 'good', `${name}: ${t.name} re-rolls 1s on its Magical Ward saves until the next Magic phase.`)
      return true
    }
    // WAP Chaos Dwarfs (Killing Fire): D6 Strength 3 Flaming hits on every enemy unit within 6" of the Wizard
    case 'chaos-dwarfs-hashut': {
      for (const v of within(game, caster, 'enemy', 6).filter(live)) {
        const n = d6(game.rng)
        say(game, 'roll', `${name}: ${v.name} suffers D6 = ${n} Strength 3 Flaming hits.`)
        spellHits(game, v, n, 3, 0, { flaming: true, label: `${name}: ` })
      }
      return true
    }
    // WAP Dark Elves (Spiteful Conjuration): a hex, magic missile or direct damage spell cast with a double leaves its
    // target 2D6 Strength 2 hits, with a treble 3D6
    case 'dark-elves-dark-magic': {
      if (!foe || !live(foe) || !['hex', 'magic missile', 'direct damage'].includes(spell.spellType)) return true
      const same = Math.max(0, ...(ctx.dice || []).map(d => ctx.dice.filter(x => x === d).length))
      if (same < 2) return true
      const dice = Array.from({ length: same >= 3 ? 3 : 2 }, () => d6(game.rng))
      const n = dice.reduce((a, b) => a + b, 0)
      say(game, 'roll', `${name}: a ${same >= 3 ? 'treble' : 'double'} — ${foe.name} suffers [${dice.join(' ')}] = ${n} Strength 2 hits.`)
      spellHits(game, foe, n, 2, 0, { label: `${name}: ` })
      return true
    }
    case 'dogs-of-war-battle-magic': {
      const n = volatileBonus(game, caster) + 1
      caster.status.volatile = { key: phaseKey(game), n }
      say(game, '', `${name}: ${caster.name} is at +${n} to cast for the rest of this Magic phase (and +${n} on the Miscast table).`)
      return true
    }
    // WAP Grand Cathay (Power of Yin): enemy units within 6" are at -1 to their armour saves until the next Magic phase
    case 'grand-cathay-yin':
      for (const v of within(game, caster, 'enemy', 6).filter(live)) run(game, caster, v, { kind: 'hex', stat: 'armourSave', delta: -1, duration: 'next-magic-phase' }, src)
      return true
    // WAP Grand Cathay (Strength of Yang): friendly units within 6" gain Armour Piercing (1) until the next Magic phase
    case 'grand-cathay-yang':
      for (const v of within(game, caster, 'friendly', 6).filter(live)) if (!hasRule(v, 'Armour Piercing')) run(game, caster, v, { kind: 'grant-rule', rule: 'Armour Piercing (1)', duration: 'next-magic-phase' }, src)
      return true
    // WAP Hobgoblins p.4 (Sneaky Stealin'): D6, on a 6 one of the opponent's dispel dice becomes a power die
    case 'hobgoblins-hiiyaaarrghh': {
      const d = d6(game.rng)
      const got = d === 6 && game.magic?.dispel > 0
      if (got) { game.magic.dispel--; game.magic.power++ }
      say(game, 'roll', `${name}: D6 = ${d} — ${got ? 'a dispel die is stolen into the power pool' : 'nothing stolen'}.`)
      return true
    }
    // WAP Lizardmen (Earth Tremors): the enemy unit the spell fell on is at -1 Movement until the next Magic phase
    case 'lizardmen-geomancy':
      if (foe && live(foe) && !hasRule(foe, 'Fly') && !hasRule(foe, 'Strider')) run(game, caster, foe, { kind: 'hex', stat: 'M', delta: -1, duration: 'next-magic-phase' }, src)
      return true
    // WAP Ogre Kingdoms p.5 (Bloodgruel): D6; 2-6 the Wizard recovers a Wound and is +1 on his next cast or dispel,
    // 1 he suffers a Strength 6 hit
    case 'ogre-kingdoms-great-maw': {
      const d = d6(game.rng)
      if (d === 1) {
        say(game, 'bad', `${name}: D6 = 1 — ${caster.name} suffers a Strength 6 hit.`)
        spellHits(game, caster, 1, 6, 0, { label: `${name}: ` })
        return true
      }
      const m = alive(caster).find(m => m.wounds < (m.startW || m.profile?.W || 1))
      if (m) m.wounds++
      caster.status.bloodgruel = true
      say(game, 'good', `${name}: D6 = ${d} — ${caster.name} ${m ? 'recovers a Wound and ' : ''}is at +1 on his next casting or dispel total.`)
      return true
    }
    default: return false
  }
}
