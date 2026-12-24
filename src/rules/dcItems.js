// The Daemons of Chaos' Daemonic Gifts and Icons (magic-item__*.md), in the terms of items.js EFFECTS. No imports.
export const DC_EFFECTS = {
  'many-arms': { stats: { A: 1 } }, // magic-item__many-arms.md
  // magic-item__winged-horror.md: Daemonic Heralds on foot; Fly (8) and Swiftstride
  'winged-horror': { rules: ['Fly (8)', 'Swiftstride'], only: { troop: /Regular Infantry/, names: /Herald/ } },
  'banner-of-unholy-victory': { flags: { combatResultD3: true } }, // +D3 combat result (combat.js)
  'might-of-khorne': { stats: { S: 1 } }, // magic-item__might-of-khorne.md
  // magic-item__armour-of-khorne.md: heavy armour and a 5+ Ward
  'armour-of-khorne': { armour: { base: 5 }, ward: { value: 5 } },
  'skull-totem': { bannerRules: ['Furious Charge'] }, // (not its mounts: the whole unit here)
  // magic-item__trappings-of-nurgle.md: an armour value of 4+ that cannot be improved
  'trappings-of-nurgle': { armour: { base: 4, fixed: 4 } },
  // magic-item__allure-of-slaanesh.md: a Leadership test to hit it in combat (combat.js, as the Glamourweave)
  'allure-of-slaanesh': { flags: { glamourweave: true } },
  'soporific-musk': { rules: ['Soporific Musk'] }, // daemons.js musky
  'iridescent-corona': { flags: { splendour: true } }, // -1 to shoot at it (shooting.js; its unit too, here)
  'twin-heads': { flags: {} }, // one more spell (magic.js generateSpells)
  // magic-item__banner-of-discord.md: its unit Magic Resistance (-3) (the 6" aura is not in yet)
  'banner-of-discord': { bannerRules: ['Magic Resistance (-3)'] }
}
