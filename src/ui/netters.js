// Netters (Orcs & Goblins p.34). The data has no option for them, so the list builder keeps a count on the
// selection (sel.netters, saved with the list); the battle copies it onto the fielded unit's status.netters as the
// game is made (rules/game.js createGame), which is where the engine (rules/armies/orcs-goblins.js netEntangle)
// reads it. Used by the list builder (ui/lists.js) for which entries offer the count.

export { NETTER_ENTRIES } from '../rules/game.js'
