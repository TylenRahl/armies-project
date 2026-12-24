# Armies Project — 9th Edition

A turn-based battle game of rank-and-file regiments for two players at one keyboard, played in the browser.
Blocks of infantry and cavalry, monsters, chariots, war machines and wizards manoeuvre on a table measured in
inches, charge, shoot, cast spells and fight until one side breaks and flees. Every result comes from six-sided dice.
The game measures, rolls and keeps the log, showing what was rolled and what was needed; you make every decision.

It follows the **Warhammer Armies Project: Unofficial 9th Edition** rulebook (v2.2) and its army books (3.1),
page by page: every rule in the code names the page it comes from.

**This is the copy with music** (`sound_screen/`: the start screen, army builder, battle setup and battle songs), and the one
published on GitHub. The music's rights are its owner's (see `CREDITS.md`).

**26 armies:** Albion, Amazons, Araby, Beastmen, Bretonnia, Chaos Dwarfs, Daemons of Chaos, Dark Elves, Dogs of War,
Dwarfs, The Empire, Estalia, Grand Cathay, Halflings, High Elves, Hobgoblins, Kingdoms of Ind, Kislev, Lizardmen,
Nippon, Norsca, Ogre Kingdoms, Orcs & Goblins, Skaven, Tomb Kings and Wood Elves — every unit with its own picture.

## Run it

You need [Node.js](https://nodejs.org) 21 or newer.

```sh
npm install        # once: fetches PixiJS (drawing) and Vite (the local web server)
npm run dev        # starts the game at http://localhost:5177 — open that address in a browser
npm test           # runs the rules tests in the terminal (no browser needed)
npm run build      # makes a static copy in dist/ that any web host can serve
```

**Publish it on GitHub Pages:** push to a repository's `main` branch, then in the repository's Settings → Pages
choose "GitHub Actions" as the source. `.github/workflows/pages.yml` tests, builds and publishes it at
`https://<user>.github.io/<repository>/`.

## How to play

1. **Army Lists** — pick an army, add units from the left, choose their options, magic items and command, and save.
   The checks on the right show the rulebook's army composition limits (p.83).
2. **Battle** — choose two saved lists (or the default armies), a scenario and the table, then deploy.
3. **Play online** — the same battle against a friend on another computer, the two browsers connected directly
   (no game server). Step-by-step guide: `docs/PLAY-ONLINE.md`.
4. In the battle, the turn runs Movement (charges, rallying, compulsory and remaining moves), Magic, Shooting and
   Close Combat. The panel on the right ("What now?") says what can be done next; the roll log shows every die.

## Folders

| Folder | What is in it |
|---|---|
| `src/rules/` | The rules engine: plain JavaScript, works in inches, draws nothing. One seeded dice source, so a game replays exactly. |
| `src/rules/armies/` | One file per army: that army book's special rules, joined to the engine through the hook registry `index.js`. |
| `src/data/wap/` | The army books as data (`<army>.json`, built by `tools/build-army.mjs`), weapons, lores, magic items, corrections. |
| `src/data/*.js` | Older generated tables still used for points, magic items, spells and weapons (each file's first line names the script that made it; do not edit by hand). |
| `src/net/` | Online play: the direct browser-to-browser connection, invite and reply codes, safety words, the shared dice seed. |
| `src/view/` | The table and the unit pictures (PixiJS). |
| `src/ui/` | The screens: menu, army builder, battle setup, battle, log. |
| `src/shared/` | Small helpers the screens share: dice faces, pips, theme, music players. |
| `sound_screen/` | The music, one folder per screen: `startscreen/`, `build list/`, `battle screen/` (choosing the battle), `battle/` (the battle itself, turned off on the Options screen). Optional: without it the game plays silently. |
| `public/images/` | The unit pictures, one PNG per model, listed in `manifest.json`. |
| `sources/text/` | The rulebook and army books as text, page by page, which the data builder and the tests read. |
| `tools/` | The data builders, coverage reports, and `tools/art/`, the scripts that draw every unit picture. |
| `docs/` | `PLAY-ONLINE.md`, the guide to playing a friend online. How things were built: `docs/rules/house-rules.md` lists every place the books were silent or ambiguous and what the game does there; the coverage reports list what is still applied by hand. |

## What is not automatic yet

A few rules are still described to the players in the log instead of being applied by the game — mostly unusual
spells and magic items. `docs/rules/spell-coverage.md`, `docs/rules/item-coverage.md` and the "needs hook" notes at
the top of each `src/rules/armies/<army>.js` list them. Some named characters still use their army's general
picture (`docs/sprite-coverage.md`).

## Credits and disclaimer

The rules and army books are by Mathias Eliasson: they are the Warhammer Armies Project's (https://9th.whfb.app); their PDFs are not included here.
This is an unofficial, free fan project, not affiliated with or endorsed by Games Workshop. See `CREDITS.md`,
`DISCLAIMER.md` and `LICENSE`.
