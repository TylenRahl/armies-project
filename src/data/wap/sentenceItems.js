// MAGIC ITEMS READ SENTENCE BY SENTENCE (2026-12-11). An item the older parser left as printed text is read here, and
// taken ONLY when every sentence of it is one of the shapes below: a sentence not understood leaves the whole item as
// text, so no item ever gets half of itself (a benefit without its drawback). Who may buy it is the list's business and
// those sentences are skipped.
const WHO = '(?:The |A |Any )?(?:bearer|wearer|wielder|owner|model|character|Daemon|Knight)(?: of (?:this|the|Great) [\\w\' -]+?)?'
const STATS = '(Weapon Skill|Ballistic Skill|Strength|Toughness|Initiative|Attacks?|Wounds?|Leadership|Movement)'
const STD = '(?:The |A |Any )?(?:unit (?:carrying|with|bearing) (?:this|the) [\\w\' -]*?(?:standard|banner|flag)|unit carrying it)'
const STAT = { 'weapon skill': 'WS', 'ballistic skill': 'BS', strength: 'S', toughness: 'T', initiative: 'I', attacks: 'A', attack: 'A', wounds: 'W', wound: 'W', leadership: 'Ld', movement: 'M' }
const re = s => new RegExp(`^${s}\\.?$`, 'i')
const RULE_NAME = /^(?:Always Strikes (?:First|Last)|Armour Piercing \(\d\)|Devastating Charge|Fear|Terror|Frenzy|Hatred(?: \([\w ]+\))?|Stubborn|Unbreakable|Swiftstride|Vanguard|Scouts|Ambushers|Strider|[\w]+ Strider|Fly \(\d+\)|Immunity \([\w ,]+\)|Immune to Psychology|Killing Blow|Heroic Killing Blow|Poisoned Attacks|Flaming Attacks|Magical Attacks|Ice Attacks|Lightning Attacks|Magic Resistance \(\d\)|Magical Ward \(\d\+\)|Regeneration \(\d\+\)|Natural Armour \(\d\+\)|Parry \(\d\+\)|Dodge \(\d\+\)|Multiple Wounds \((?:D3|D6|\d)\)|Mighty Blow \(\d\)|Impact Hits \((?:D3|D6|\d)(?:\+\d)?\)|Stomp \((?:D3|D6|\d)\)|Sniper|Quick Shot|Ethereal|Cold-[Bb]looded|Stupidity|Ignores Armour Saves|Inspiring Presence \(\d+\)|Hold Your Ground \(\d+\))$/
const ruleList = text => { const l = text.split(/,\s*(?![^()]*\))|\s+and\s+(?:the\s+)?(?![^()]*\))/).map(x => x.trim().replace(/^the /i, '')); return l.every(x => RULE_NAME.test(x)) ? l : null }
const grant = (list, scope) => list.map(r => { const w = r.match(/^Magical Ward \((\d)\+\)$/); return w ? { kind: 'ward', save: +w[1], ...(scope !== 'bearer' ? { scope: 'bearer-and-unit' } : {}) } : { kind: 'rule', rule: r, scope } })
const ARMOUR_OF = { 6: 'light', 5: 'medium', 4: 'heavy' }

// each shape: the sentence, and what it gives (null: this sentence does not fit after all)
const SHAPES = [
  [re(`(?:The |This )?[\\w' -]+? (?:gives|grants) (?:the |its )?(?:bearer|wearer|wielder) the (.+?) special rules?`), m => { const l = ruleList(m[1]); return l && grant(l, 'bearer') }],
  [re(`(?:The |This )?[\\w' -]+? (?:gives|grants) (?:the |its )?(?:bearer|wearer) and any unit (?:they|he) (?:are|is) with the (.+?) special rules?`), m => { const l = ruleList(m[1]); return l && grant(l, 'with-unit') }],
  [re(`(?:The |This )?[\\w' -]+? (?:gives|grants) (?:the )?(?:wearer|bearer) a (Magical Ward|Ward save) \\((\\d)\\+\\)`), m => [{ kind: 'ward', save: +m[2] }]],
  [re(`(?:This item|The wearer of this [\\w ]+?) (?:causes|gains the) (Fear|Terror)(?: special rule)?`), m => grant([m[1]], 'bearer')],
  [re(`${WHO} causes (Fear|Terror)`), m => grant([m[1]], 'bearer')],
  [re(`${STD}(?: \\(and [\\w ]+\\))? (?:gains?|has|have) a (?:Magical Ward|Ward save) \\((\\d)\\+\\)`), m => [{ kind: 'ward', save: +m[1], scope: 'bearer-and-unit' }]],
  [re(`${STD} (?:gains?|has) (?:a )?\\+(\\d) (?:bonus )?to (?:their|its) ${STATS}(?: characteristic)?`), m => [{ kind: 'stat', stat: STAT[m[2].toLowerCase()], delta: +m[1], scope: 'unit' }].filter(() => false)],
  [re(`All friendly (?:units )?within (\\d+)" (?:of [\\w' -]+? )?(?:gain|receive) \\+(\\d) (?:to their )?Leadership`), m => [{ kind: 'aura', radius: +m[1], who: 'friend', ld: +m[2] }]],
  [re(`(?:All )?[Ee]nemy units within (\\d+)" (?:of [\\w' -]+? )?suffer -(\\d) (?:to )?(?:their )?Leadership(?: characteristic)?`), m => [{ kind: 'aura', radius: +m[1], who: 'enemy', ld: -m[2] }]],
  [re(`(?:Enemy missile attacks|Enemy models targeting ${WHO} with missile attacks) suffers? (?:a )?-(\\d)(?: penalty)? (?:To|to) Hit(?: modifier| penalty)?(?: against the (?:wearer|bearer)(?: of this item)?)?`), m => [{ kind: 'enemy-hit-penalty', delta: -m[1], phase: 'shooting' }]],
  [re(`(?:The wearer gains .{0,0})?${WHO} (?:may|can) re-?roll (?:rolls of 1 (?:when taking|for) )?(armou?r|Ward) saves?(?: rolls?| results?)?(?: of 1)?`), m => (/of 1|rolls of 1/i.test(m[0]) ? [{ kind: 'flag', flag: /ward/i.test(m[1]) ? 'rerollWard1' : 'rerollArmour1' }] : [{ kind: 'flag', flag: /ward/i.test(m[1]) ? 'rerollWardFailed' : 'rerollArmourFailed' }])],
  [re(`${WHO} (?:may|can) re-?roll (?:any )?1'?s when taking (armou?r|Ward) saves`), m => [{ kind: 'flag', flag: /ward/i.test(m[1]) ? 'rerollWard1' : 'rerollArmour1' }]],
  [re(`${WHO} (?:will )?always (?:Hit|hits?) on a (\\d)\\+(?: in close combat)?`), m => [{ kind: 'flag', flag: 'hitsOn', value: +m[1] }]],
  [re(`(?:At the start of each (?:of your )?turn,? )${WHO.replace('(?:The ', '(?:the ')}(?: of this item)? (?:automatically )?(?:restores|regains|recovers) (?:a|1) Wound.*`), () => [{ kind: 'heal', amount: 1, each: 'turn' }]],
  [re('(light|medium|heavy) armour'), m => [{ kind: 'armour', armourType: m[1].toLowerCase() }]],
  [re('shield'), () => [{ kind: 'armour', armourType: 'shield' }]],
  [re('(light|medium|heavy) armour and (?:a )?shield'), m => [{ kind: 'armour', armourType: m[1].toLowerCase() }, { kind: 'armour', armourType: 'shield' }]],
  [re('([456])\\+ armour save'), m => [{ kind: 'armour', armourType: ARMOUR_OF[m[1]] }]],
  [re(`(?:This (?:item|armour|helm|helmet) (?:gives|grants) (?:the |its )?(?:wearer|bearer) a|${WHO} (?:gains|has|receives) a) ([456])\\+ armour save`), m => [{ kind: 'armour', armourType: ARMOUR_OF[m[1]] }]],
  [re(`(?:This (?:item|armour|talisman) (?:gives|grants) (?:the |its )?(?:wearer|bearer) a|${WHO} (?:gains|has|receives) (?:a )?) ?(?:Magical Ward|Ward [Ss]ave)(?: save)? \\((\\d)\\+\\)(?: special rule)?`), m => [{ kind: 'ward', save: +m[1] }]],
  [re(`${WHO} (?:gains?|has|have|receives) the (.+?) special rules?`), m => { const l = ruleList(m[1]); return l && grant(l, 'bearer') }],
  [re(`(?:This (?:item|talisman|weapon|armour|helm) (?:gives|grants) (?:the |its )?(?:wearer|bearer|wielder)) the (.+?) special rules?`), m => { const l = ruleList(m[1]); return l && grant(l, 'bearer') }],
  [re(`${STD} (?:gains?|has|have|receives) the (.+?) special rules?`), m => { const l = ruleList(m[1]); return l && grant(l, 'with-unit') }],
  [re(`${WHO} and (?:any |the )?unit (?:he|she|they|it)(?:'s| has| have| is| are)? ?(?:joins?|joined|with|leads?) (?:gains?|has|have) the (.+?) special rules?`), m => { const l = ruleList(m[1]); return l && grant(l, 'with-unit') }],
  [re(`${WHO} (?:gains?|has|receives) \\+(\\d) (?:to (?:his|her|their|its) )?(Weapon Skill|Ballistic Skill|Strength|Toughness|Initiative|Attacks?|Wounds?|Leadership|Movement)(?: characteristic)?`), m => [{ kind: 'stat', stat: STAT[m[2].toLowerCase()], delta: +m[1] }]],
  [re(`${WHO} (?:gains?|has|receives) \\+(\\d) (?:to (?:his|her|their|its) )?(Weapon Skill|Strength|Toughness|Initiative|Attacks?|Wounds?) and (?:\\+(\\d) (?:to (?:his|her|their|its) )?)?(Weapon Skill|Strength|Toughness|Initiative|Attacks?|Wounds?)`), m => [{ kind: 'stat', stat: STAT[m[2].toLowerCase()], delta: +m[1] }, { kind: 'stat', stat: STAT[m[4].toLowerCase()], delta: +(m[3] || m[1]) }]],
  [re(`${WHO} (?:may|can) re-?roll (?:all )?(?:their |his |her )?failed (?:rolls? )?To (Hit|Wound)(?: rolls)?(?: in close combat)?`), m => [{ kind: 'reroll', what: m[1].toLowerCase() === 'hit' ? 'toHit' : 'toWound' }]],
  [re(`All successful (?:rolls )?To Hit(?: rolls)?(?: made)? against the (?:wearer|bearer) must be re-?rolled`), () => [{ kind: 'flag', flag: 'forceHitReroll' }]],
  [re(`(?:Enemy models|Enemies) (?:attacking|targeting|striking) the (?:wearer|bearer)(?: in close combat)? suffer (?:a )?-1(?: penalty)? (?:To|to) Hit(?: modifier)?(?: in close combat)?`), () => [{ kind: 'enemy-hit-penalty', delta: -1, phase: 'combat' }]],
  [re(`${STD} (?:may|can) re-?roll (?:all )?failed (?:charge|charging) (?:distances?|rolls?|distance rolls)`), () => [{ kind: 'flag', flag: 'rerollCharge' }]],
  [re(`${STD} (?:may|can) re-?roll (?:all )?failed Panic tests?`), () => [{ kind: 'flag', flag: 'rerollPanic' }]],
  [re(`(?:${WHO}|${STD})(?: and any unit (?:they|he) (?:joins?|is with))? (?:may|can) re-?roll (?:any )?failed Leadership tests?`), () => [{ kind: 'flag', flag: 'rerollLd' }]],
  [re(`${STD} automatically pass(?:es)? (?:any |all )?Rally tests`), () => [{ kind: 'flag', flag: 'autoRallyUnit' }]],
  [re(`No (?:Magical )?Ward(?: saves?|s)? (?:may|can) be (?:used|taken) against (?:close combat )?(?:Attacks|Wounds) (?:made|caused) by (?:the bearer|the wielder|this weapon)`), () => [{ kind: 'flag', flag: 'noWardAll' }]],
  [re(`${WHO} (?:may|can) re-?roll (?:all )?failed (?:rolls )?To Hit with missile weapons(?: \\(excluding artillery\\))?`), () => [{ kind: 'flag', flag: 'rerollMissiles' }]],
  [re(`Neither the bearer of this item nor any unit they charge may ever voluntarily flee as a charge reaction`), () => [{ kind: 'flag', flag: 'noFleeReaction' }]],
  [re(`Whenever the bearer of this item declares a charge, the target must take a Panic test before choosing their charge reaction`), () => [{ kind: 'flag', flag: 'panicOnDeclare' }]],
  [re(`Attacks (?:made )?with (?:this|the) [\\w' -]+? (?:have|gain) the (.+?) special rules?`), m => { const l = ruleList(m[1]); return l && [{ kind: 'weapon', rules: l }] }],
  [re(`(?:This weapon (?:gives|grants) (?:the wielder|its wielder)|The wielder (?:gains|has|receives)) \\+(\\d) (?:to (?:their |his )?)?Strength`), m => [{ kind: 'weapon', S: `S+${m[1]}` }]],
  [re(`(great weapon|polearm|flail|two hand weapons|additional hand weapon)`), m => [{ kind: 'weapon', base: m[1].toLowerCase().replace('two hand weapons', 'additional hand weapon') }]]
]
// sentences that change nothing in the battle: the item's type, and who may take it
const SKIP = [/^(?:Magic (?:Weapon|Armour|Standard)|Talisman|Enchanted Item|Arcane Item|Charm|Relic|Staff|Familiar)\.?$/i, /^[A-Z][\w' ,()&-]{0,70}? only\.?$/, /^(?:Models?|Characters?) on foot only\.?$/i]

// "The wearer gains X and may re-roll Y": two sentences with one subject
function matchSentence (sentence) {
  for (const [shape, give] of SHAPES) { const m = sentence.match(shape); if (m) { const found = give(m); if (found?.length) return found } }
  return null
}
function readSentence (sentence) {
  const whole = matchSentence(sentence)
  if (whole) return whole
  const cut = sentence.match(/^(.*?)(?:,? and )((?:may|can|gains|has|causes) .*)$/)
  if (!cut) return null
  const a = matchSentence(cut[1].replace(/\.?$/, '.'))
  const subject = cut[1].match(/^(?:The |A )?(?:bearer|wearer|wielder|model|character|Daemon|Knight|unit carrying this standard)/i)?.[0]
  const b = subject && readSentence(`${subject} ${cut[2]}`)
  return a && b ? [...a, ...b] : null
}

export function readItem (category, text) {
  // (runes that give more for each one taken are not one effect: Dwarfs' "two Runes" wordings stay as text)
  if (/\b(?:two|three) Runes?\b/i.test(text)) return null
  const sentences = String(text).replace(/\s+/g, ' ').trim().split(/(?<=\.)\s+(?=[A-Z0-9(+])/)
  const parts = []
  for (const raw of sentences) {
    const sentence = raw.trim().replace(/^In addition, /i, '').replace(/^(\w)/, c => c.toUpperCase())
    if (!sentence || SKIP.some(r => r.test(sentence))) continue
    const found = readSentence(sentence)
    if (!found) return null
    parts.push(...found)
  }
  if (!parts.length) return null
  // several weapon sentences are one weapon; a magic weapon with none is still a weapon
  const weapons = parts.filter(p => p.kind === 'weapon')
  const rest = parts.filter(p => p.kind !== 'weapon')
  if (weapons.length || category === 'weapon') {
    const w = { kind: 'weapon' }
    for (const p of weapons) { if (p.S) w.S = p.S; if (p.base) w.base = p.base; if (p.rules) w.rules = [...(w.rules || []), ...p.rules] }
    rest.unshift(w)
  }
  return rest.length === 1 ? rest[0] : { kind: 'combo', parts: rest }
}
