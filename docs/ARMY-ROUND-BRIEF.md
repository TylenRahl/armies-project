# One army round

What a round for one army does. The engine already plays the rulebook (charts, saves, combat, magic, war machines,
terrain, special rules A–Z in `src/rules/specialRules.js`, magic items in `src/rules/itemEffects.js`). An army round
makes one army book play as written.

## Sources
- The book's text: `sources/text/<army>.txt` (`=== PAGE n ===` markers; cite `// WAP <Army> p.N`).
- Parsed data: `src/data/wap/<army>.json` (units, armyRules, spells, magicItems), fed through `src/data/wap/adapter.js`.
- Rule usage across all armies: `docs/rules/rule-usage.md`.
- Spells: `src/data/wap/lores.js` (army lores; `effect.kind === 'manual'` means not yet mechanical).
- Items: `src/data/wap/items.js` (`effect.kind === 'manual'` means not yet mechanical).

## Steps
1. **Data check.** Compare every unit in the JSON with the book: points, profile, unit size, troop type, base, equipment,
   options and prices, special rules. Fix parse errors in `tools/build-army.mjs` if the cause is general, otherwise as
   a per-army correction table in `src/data/wap/corrections.js` (one entry per fix, with the page). Rebuild with
   `node tools/build-army.mjs <army>`.
2. **Army rules.** Every army-wide rule and every unit-specific rule defined in the book (the bullet rules under
   SPECIAL RULES) goes in `src/rules/armies/<army>.js`, page-cited, and reaches the engine ONLY through the hook
   registry `src/rules/armies/index.js`: the file ends with `registerArmy('<slug>', { hookName: (game, unit, ctx) => ... })`
   and gets one `import './<army>.js'` line in `src/rules/armies/load.js`. Do NOT edit units.js, combat.js, charge.js,
   magic.js etc. for an army rule, and do not import an army file from the engine. Hook points (full list with `ctx`
   fields at the top of index.js): rulesOf, stat, toHit, toWound, save, rerollHit, rerollWound, rerollSave, hates,
   combatResult, leadership, testDice (Cold-blooded), chargeRange, flee, pursuit, turnStart, turnEnd, phaseStart,
   phaseEnd, subPhaseStart, subPhaseEnd, deployment, castModifier, dispelModifier, channel, fieldUnit, listCheck.
   Each returns by kind: collect (arrays), sum (numbers added), any (true/false), run (side effects).
   Not yet called by the engine (registering them is accepted but nothing fires): stat, save, rerollWound, rerollSave.
   If one is missing or not yet called, add the single engine call there and document it in index.js. Reuse
   `specialRules.js` for anything that is a rulebook rule with a new name. The earlier-edition files in `src/rules/*.js`
   (knightland.js, ratmen.js, ...) are reference only: port what the book still says, then stop importing it.
   See `src/rules/armies/empire.js` for a worked example.
3. **Spells.** Turn the army lore's `manual` spells into structured effects where they are mechanical; the lore attribute too.
4. **Items.** Turn the army's `manual` magic items (and fixed items) into structured effects where mechanical;
   special item systems (runes, gifts, marks, virtues) as the book defines them.
5. **War machines.** Army war machines that `src/rules/warMachines.js` does not map yet: implement from the book's profile and rules.
6. **Tests.** `src/rules/armies/<army>.test.js`: one page-cited test per army rule and per special item system,
   on real fielded units. `node --test "src/**/*.test.js"` must stay green.
7. **Report.** What is mechanical now, and what is still `manual` (logged text for the players) and why.

## Rules of the house
- No git, no dev servers, no browsers, no full `npm test` (run `node --test "src/**/*.test.js"`).
- Plain-English comments; every rule names its page. Rolls observable in the log. No `Math.random`.
- Don't touch `tools/art/`, `public/`, `src/view/` (another agent draws pictures).
