# Drawing a new army's pictures

How the pictures for an army with little or no art are made. Halflings (`tow_redraw_hal.py`, prefix `hal`) was the
first army drawn this way and is the model to copy.

## Steps
1. Read `README.md`, `tow_token_lib.py`, `tow_redraw_hal.py` and one finished army close to the new one
   (humans: `tow_redraw_brt.py`, `tow_redraw_emp.py`; small folk: `tow_redraw_hal.py`, `tow_redraw_og.py`;
   elves: `tow_redraw_he.py`; monsters and horses: `tow_woc_big.py`).
2. Read the army's units in `docs/sprite-coverage.md` and `src/data/wap/<army>.json`: base size, equipment,
   mounts, chariots, command (champion, standard, musician).
3. Write `tools/art/tow_redraw_<prefix>.py`: designs drawn FACING DOWN, keys `tow-<prefix>-<unit>[-champion|-standard|-musician]`,
   weapon kits `-<kit>` (hand, shield, spear, spear-shield, great, halberd, flail, paired, ranged) where the choice changes the look,
   and `#v1..#vN` mix looks so a unit is not a block of clones. End with
   `globals().update(_TL.wire_army('<prefix>', [SHEET, SHEET2], ALIAS))`.
4. Add `'<prefix>': '<Army name>'` to `ARMIES` in `tow_redraw.py`.
5. For each sheet: `python3 tools/art/tow_redraw_<prefix>.py svg` (prints the page height; use the printed value)
   then `tools/art/token-svg/shot.sh tools/art/token-<prefix> <height>`. A second sheet is `svgbig` and `token-<prefix>-big`.
6. Look at `tools/art/token-<prefix>/all.png` (Read the image). Fix what does not read at token size.
7. `python3 tools/art/tow_redraw.py write <prefix>` (over 2 minutes: run it in the background).
8. Map every entry id of the army to its key in `src/view/spriteTables.js`; crews in `src/view/spriteMap.js`.
9. `node tools/sprite-coverage.mjs` and `node --test src/view/spriteMap.test.js`. The army should show 0 none.

## Sizes
- Infantry sheet: 400 px cells, about 8.33 px per mm. Big sheet (cavalry, chariots, monsters, machines): 10 px per mm,
  canvas `base * overhang * 10`. `tow_woc_big.canvas` gives 8.33 and clips machines.
- Anything drawn at 8.33 px/mm and enlarged needs `grow(a, k, 0, 0)` AND `a.w`, `a.h` set to the new size,
  or the SVG viewBox clips it.

## Rules
- One headless Chromium at a time, only through `token-svg/shot.sh`. Check `free -m` first (want 600 MB available).
- Match the house style: flat top-down tokens, dark ink outline, three-tone palette from `tow_token_svg.pal`, grey base shadow.
- Existing art that genuinely fits (Ogres from `tow-ok-*`, a Treeman from `tow-we-treeman`) may be aliased instead of redrawn.
- Known weak spots to avoid: armour in one flat grey, robes that do not read at token size, oversized machine shadows.

## Added after the Nippon run (`tow_redraw_nip.py`)
- A new look for a shared human figure: subclass `Human`, set `hat='none'`, override `body/shoulders/top`, and draw the hat yourself after `head()` (see `Nip`, `jhat`). No edit to `tow_humans.py` needed.
- Bare-skinned figures (sumo, oni): reassign `B.main/up/fore` to the skin palette after construction.
- Horse-sized beasts (komainu): draw on the 650x1083 lion canvas with `fresh()`, then `embed(..., 0.66)` into the 400x800 mounted canvas.
- `cloth=` on `tow_woc_big.horse` is a huge rug; draw a small saddle cloth instead.
- Keep heads, whiskers and tails 30 px inside the canvas edge (kitsune tails, mizuchi whiskers were cut).
- spriteMap `weaponWord` did not know polearm or pike: added (both map to the halberd / spear kits).
- A named character on a mount needs a `spriteMap.pictureOf` special case, because the mount table wins over the unit table.

## Added after the Ind run (`tow_redraw_ind.py`)
- Re-run `svg` AND `shot.sh` after every added design: the sheet height changes and a stale `all.png` crops blank cells, which crashes `write` in `token_convert.lum` ("not enough values to unpack").
- A hat function can be extended without editing the original: define `ihat2` that handles new styles and falls back to the old one, then `ihat = ihat2` (the figure looks the name up at call time).
- Big beasts: draw once on the 650x1083 lion canvas (`fresh`), then `embed` at a scale into the real canvas (tiger on 50x75 at 0.9, on 25x50 at 0.74, yali on 50x100 at 1.2). Riders/crew: `embed` a `nolegs` figure at 0.45-0.75.
- Mounted characters: MOUNT_TABLE rows need the army as 4th field when two armies share a mount name (`warhorse`); a character on a mount of its own picture (Mhogli) needs a `pictureOf` special case.
- Two-base units (50x75 or 50x100): draw the first listed size.

## Added after the Araby run (`tow_redraw_ara.py`)
- Reuse a finished army by import: `import tow_redraw_ind as I`, take `Ind`, `kfigure`, `mounted`, `elephant`, `camel_art`. Extend its hats with `_prev = I.ihat; ...; I.ihat = mine` (the figure looks `ihat` up in the Ind module). The Ind elephant looks `crew_man` up in its own module too: `I.crew_man = mine` re-dresses the crew.
- `canvas(base, ov)` sets the SVG size: a flying mount with wings (pegasus) or a roc with a wide span needs a base whose canvas is big enough (pegasus: list 40x60, draw 640x960, `wings(..., small=True)`; roc: ov 1.8 gives 900x1800, keep wing tips inside 900).
- A tall smoke tail or flames on a 520 px genie clipped at y=0: keep every shape 30 px inside the canvas, check the sheet.
- `shot.sh` page height can be over 12000; pass the height `svgbig` prints.
- A named character with a mount of their own picture (Layla) needs a `pictureOf` special case, as Mhogli did.
- Multi-profile entries (genies, commanders) have ids `<entry>-<profile>`; map each in `UNIT_TABLE`.

## Added after the Albion run (`tow_redraw_alb.py`)
- A new look for the shared human figure can subclass `Human` directly (class `Alb`): bare skin = reassign `up/fore` to the skin palette, draw woad spirals over `torso`, a tartan sash blob, and hair/torc/antlers in `top()` after `head()`. `figure()` from `tow_redraw_emp` supplies every weapon kit; `I.javelins` / `I.sling` from the Ind module supply the missing ones.
- Giants and half-giants: embed the infantry figure (`embed(a, fig, cx, cy, 200, 245, k)`) at k 1.3 (40 mm), 2.0 (50 mm), 3.2-4.4 (75-100 mm). A weapon drawn with `both_front` overshoots the canvas edge at big k: keep clubs short (50 px past the hand).
- Centaur: draw the horse body without `horse()` (it always draws the head), embed a `nolegs` figure at the chest (y 520, k 0.92).
- Mastodon: set `I.ELE` to a fur palette around `I.elephant_body`, restore it after; keep the platform small or it hides the beast.
- A single-name chariot unit ("Chariots") is matched in `CHARIOT_TABLE` by `/^chariots?$/`; mounts shared with other armies (warhorse) need the army as 4th field.
- Adding an army to the sprite tables makes `spriteMap.test.js` "unit with no art" fail if it names that army: point it at an undrawn army (Amazons).
- `write` takes about 6 minutes for 340 pictures: background it and poll for "pictures written".

## Added after the Amazons run (`tow_redraw_ama.py`)
- Write the infantry part of the script first, run `svg` + `shot.sh`, and look at it before drawing the big sheet: a figure that reads as a stocky man (shared figure's wide shoulders) is cheapest to fix in the `Ama.__init__` default `slim` (0.84 here) before 250 cells depend on it.
- To look at a few cells of a 12000 px sheet, crop them out with PIL (`python3 -I`, `Image.MAX_IMAGE_PIXELS=None`) using `pos.json`, and paste thumbnails into one contact sheet; the whole `all.png` is too big to Read.
- A new beast from existing parts: `I.tiger_art(o, coat, stripe=coat['d'])` plus a grid of ring-and-dot rosettes (rows alternating x offsets) is a jaguar; random-phase rosettes form a visible chain, use a grid. A dinosaur is `four_legs` + a thick tube tail + `dragon_head`; the hornback adds a spiked frill blob behind the head and a plank howdah with `embed`ded crew.
- `M.<machine>()` draws 650x975 whatever its base: for a 50x50 base `embed(a, M.bolt_thrower(...)(), 325, 325, 325, 487, 0.66, drop_shadow=True)` into a `Big(650, 650)`; passing it straight to `add_big` crops the bottom.
- A terror bird / pterosaur mount on 25x50 draws directly on 400x800; a 40x40 flyer needs ov 1.8 (720x720) with `wings(..., small=True)`.
- Mounted characters on a mount of the army's own animals need MOUNT_TABLE rows with the army as 4th field (`jaguar`, `culchan`, `cold one`, `glider`, `hornback`, `great wyrm`); a named mounted character (Lysippe on Blackfang) can use a row on the mount's own name (`/blackfang/`) instead of a `pictureOf` special case.
- The spriteMap.test.js "unit with no art" example was moved to Frostland `kossars`; when Frostland is drawn, pick another army from docs/sprite-coverage.md.

## Added after the Frostland run (`tow_redraw_ksl.py`)
- A new human look = subclass `Human` (`Ksl`: kaftan, scale, fur, robe kinds; hats drawn after `head()`), default `slim` 0.88 from the start. `I.kfigure` (Ind) gives every weapon kit with a curved sabre; wings on the back go in `back()` (called by `kfigure` even when the rider is embedded `nolegs`).
- Bear: `four_legs` + two ellipses + round ears, drawn once on the 650x1083 canvas (`put_bear` embeds it at any scale); the same art in ice colours with crystal spikes is the Elemental Bear, `WB.dragon(...)` in ice colours embedded at 1.0 is the Frost Wyrm (1.2 clipped the wing tips).
- Sleds and wagons: legs/claws of a hut must sit OUTSIDE the body shape or they are hidden; horse teams embed `horse(..., tail=False)` at k 0.5-0.7 in two rows.
- Mount rows for a character on a named mount (`Seraphima (Warhorse)`, `Urskin (Great Bear)`) need a regex with the army as 4th field; the plain `^warhorse$` rows only match exact names.
- `spriteMap.test.js` "no art" example now uses a fabricated unit id, so it survives the next army.
- Preview tool: crop cells by regex from `pos.json` into one contact sheet (see lesson from Amazons); look at it before `write`.

## Added after the Estalia run (`tow_redraw_est.py`)
- A new human look = subclass `Human` (`Est`: kinds doublet / plate / robe / ogre; hats `ehat` drawn after `head()`; ruff, sash, bandolier flags). `figure()` from `tow_redraw_emp` gives most kits; add pike, rapier+dagger, musket, grenade in an `efigure` wrapper; `I.javelins` for javelins (`figure()` silently draws nothing for 'javelins').
- Bull: `four_legs` + body/hump ellipses + horn tubes on the 650x1083 canvas, `put_bull` embeds at any scale (aurochs 0.88, fire bull 0.6, wagon team 0.5).
- Griffon art in `tow_emp_big.griffon` has a fixed rider: copy its body code to ride your own figure. A 30x60 pegasus with small wings still clips at 1.0: embed the horse at 0.9.
- `M.cannon(length=1.25)` runs off a 50x75 canvas: use 1.08.
- Mount rows for Estalia go BEFORE the generic griffon/pegasus rows in MOUNT_TABLE (first match wins); Juan Federico (plain Warhorse) needs a `pictureOf` special case. CHARIOT_TABLE has no army field: a character on the Estalian War Altar still gets the Empire wagon.
- `write` for 171 pictures took about 9 minutes; poll for "pictures written".

## Added after the Dogs of War run (`tow_redraw_dow.py`)
- Reuse a finished army by import: `import tow_redraw_est as ES`; take `Est`, `efigure`, `mounted`, `bare_horse`, `pegasus`, `griffon`, `rider_on`, `cloth`. Subclass `Est` (`Dow`) and draw new hats after `super().top(a)` (`dhat`; pass `ehat='none'` so the parent draws no hat). Pegasus and griffon art with a rider of your own: call `ES.pegasus(rider, ...)` / `ES.griffon(rider, ...)` inside your own sheet.
- Mercenary armies: alias races that already have art in `UNIT_TABLE` (no `B` flag): dwarfs `dw-warrior`, ogres `ok-bull`, halflings `hal-militia`, hot pot `hal-hot-pot`, giant `og-giant`; a wolf-mounted hobgoblin/Raider uses `cd-wolf-raider` through a MOUNT_TABLE row scoped to the army.
- `CHARIOT_TABLE` rows now take the army as a 4th field (`[re, family, borrowed, army]`); scoped rows come first, the old unscoped rows stay as fallbacks. `pictureOf` checks `only === army`.
- Bare-armed gladiators: `kind='ogre'`, then set `plate = None` and `gaunt = None` after construction.
- A wagon with a mule team: `horse(h, coat, MANE, cloth=None, chanfron=None, tail=False)` on `fresh(400, 800, a)`, `embed(a, h, cx, y, 200, 400, 0.5)` in pairs. `write` for about 311 pictures: run in the background and poll the log for "pictures written".

## Added after the Northland run (`tow_redraw_nor.py`)
- A new human look = subclass `Human` (`Nor`: kinds tunic / mail / bare / robe / rag / beast; hats `nhat` drawn after `head()`: helm, spangen, horned, winged, wolf, bearhead, hood, cap, antler, raven, braids, wolfhead). `fur_ring` from `tow_redraw_ksl` gives fur mantles. Own `nfigure` for the weapon kits: bearded axe (`axe_head(..., beard=0.6)`), paired axes, Dane axe (`great_axe_front(..., double=False)`), throwing axes, rune staff, claws; spear/bow/flail reuse Human / `tow_token_svg4` / `tow_redraw_woc`.
- A prefix with no manifest pictures yet needs nothing special: every key is NEW. Remember `PREFIX`, `COMMAND_FALLBACK`, `CHARACTER_FALLBACK`, `RIDER_FALLBACK` in spriteTables.js, and the `spriteMap.test.js` line that named the old stand-in family.
- Wolf: `four_legs` + body/shoulder ellipses + bushy tube tail + pointed ear blobs + snout, drawn once on the 650x1083 canvas (`put_wolf` embeds at any scale: war wolf 0.74 on 25x50, ice wolf 0.62 on 50x50, chariot team 0.5).
- Big men (trolls, giants, ulfjarl, werebeast): `embed(a, fig, cx, cy, 200, 245, k)` with k 1.3 (40 mm) / 2.0 (50 mm); a troll is the `bare` kind with an icy skin palette and `nhat='none'`. A two-headed ettin is the same figure plus a second head ellipse drawn in the `extra` callback.
- A mammoth on 100x150: draw on `Big(650, 975)` with `I.elephant_body` after swapping `I.ELE` for a fur palette, crew via `rider_big`, then `embed` that into `Big(1300, 1950)` at 1.9.
- Cold one for a named rider: `import tow_redraw_ama as AM`, `AM.lizard_art(o, AM.COLDS[i])`.
- Several mount rows can share a name across armies: Northland rows are scoped with the army (`'northland'`) and `war mammoth` / `war wolf chariot` rows exist in both MOUNT_TABLE and CHARIOT_TABLE (the engine may put either on the unit).
- The 5200 px wide sheet fits a 1300 px mammoth cell; page height printed was 10800 (infantry) and 10025 (big): crop with a contact-sheet script, do not Read `all.png`.

## Added after the Hobgoblins and Cathay-gaps run (`tow_redraw_hob.py`, `tow_redraw_cat.py`)
- Reuse by import again: `import tow_redraw_nor as NOR` gives `Nor` (subclass it: `Hob` adds a `lam` lamellar overlay in `body`/`shoulders` and its own hats in `top`, pointed ears drawn BEFORE `head()`), `wolf_art`/`put_wolf`, `staff_rune`, `claws`, `big_of`. `I.kfigure` gives curved-sabre kits for any `Human` subclass.
- A hyena/hobhound is `wolf_art` plus a grid of spot dots on the body; a scorpion, vulture, wind spiral and maw are plain tubes and blobs on a 650-wide canvas.
- A second army that only fills gaps in an older one (Cathay `gc` -> `cat`) subclasses the old figure class (`Cat(Cathayan)`): `Cathayan.__init__` has no `slim` or `skin` argument, pop them and set `self.slim`, `self.aw`, `self.skin`, `self.hand` afterwards.
- `horse(..., cloth=LACQ)` is still a huge rug on a 30x60 rider: use `cloth=None`. Giants embedded at k 2.1 on 50x75 clip a halberd or great sword: use 1.8.
- A new prefix needs: `PREFIX`, `COMMAND_FALLBACK`, `CHARACTER_FALLBACK`, `RIDER_FALLBACK`, `MOUNT_TABLE` / `CHARIOT_TABLE` rows scoped to the army, `CREW` in spriteMap.js, and the old assertions in spriteMap.test.js that named the borrowed stand-in.
- `write` prints the count of main pictures (109 for hob), the 122 mix looks are counted separately; move `public/images/superseded-<prefix>` to `tools/art/superseded-pictures/` afterwards.

## Added after the Chaos Daemons gaps run (`tow_redraw_dae.py`, old prefix `dc`)
- Every gap picture is NEW: key `tow-dae-<entry id>` and the UNIT_TABLE row `[/^<entry id>$/, 'dae-<entry id>']`, so the key names the entry. `tow_redraw.py` gets its prefix as its own line (`ARMIES['dae'] = ...`) after the `ARMIES.update`, so parallel runs editing that line do not collide.
- Recolour an old figure for one call by swapping its module palette: a small `swap(DC, KH=...)` context (the dc figures read `KH`, `SL` at call time); `swap(WB, DAEMON=..., WING=...)` recolours `tow_woc_big.daemon_prince`, then draw extras into the returned art in its own coordinates before `embed`.
- Greater daemons: draw on dc's 780 x 1300 frame in a sub `Big` and embed it into the real canvas (`greater_frame`). A weapon held by a figure embedded at 2.6 and framed at 1.36 runs off the 1300 canvas fast: axes and cleavers clipped twice; keep weapon ends within (630 / k) of the frame centre.
- "50x50, 100x100 or 100x150": the game fields the first size (adapter `baseOf`). 50x50 monsters were drawn at overhang 1.6 (800 px) so they read bigger than 1.3.
- A three-headed hound: the heads must splay (+-0.6 rad) or they read as one blob; a wide 100 x 50 chariot (Flaying Chariot) fits at steed scale 0.5 with the car in the top 300 px.

## Added after the Ratmen gaps run (`tow_redraw_skv.py`, old prefix `sk`)
- The old Ratmen token module is `tow_redraw_sk_token.py` (`MODULE['sk']`), not `tow_redraw_sk.py` (that is the retired pixel art). Import `Rat`, `FURS`, `PINK`, `WARP`, `ROBE` from it; subclass `Rat` (`Skv`) to add tail kinds (`blade`, `spines`) by overriding `body` (the tail is drawn first there) and headgear after `super().top()`.
- Named characters fall through to `CHARACTER_FALLBACK` when no row names them, so every one needs its own `UNIT_TABLE` row; Plague Lord (mount "Bilios") needed a `pictureOf` special case, the Hexblaster a `CREW` entry (`sk-rat-warrior`) so its crew are not grey squares.
- Big daemons and brutes: draw the 400 px rat figure with your own arms (`pic(B, act, ...)()`), `embed` it at k 1.3-3.0, then draw horns / weapons in canvas coordinates. Weapons held at the hands run off fast: a Doom Glaive across a 50x50 Rat Daemon at k 1.9 needs the haft within 40 px of the hands and 66 px blades; hexfire nozzles on a 40x40 brute clip at k 1.55 (1.32 fits).
- A 100x50 base (Skreech) is a wide, short canvas: put the extra arms and weapons out to the sides, keep the figure at k 2.0 or the tail runs off the top.

## Added after the Empire gaps run (`tow_redraw_imp.py`, old prefix `emp`)
- The live Empire module is `tow_redraw_emp.py` (no `MODULE` entry) plus `tow_emp_big.py` for horses, griffon and wagons; import `figure`, `greathammer` and `EB` (`mounted_horse`, `eagle_head`, `GREY`) from them.
- Write each named character once as `(B, draw)` (`char(eid, B, act, back, after, pre)` keeps them in `CH`); every mounted picture then embeds the same drawing with `B.nolegs = True` (`ride(a, eid, cx, cy, k)`), so a character looks the same on foot, horse, pegasus, griffon, dragon and altar.
- Characters on the mounts they buy are wired by a new `CHARACTER_MOUNT_TABLE` in spriteTables.js (`[army, entry re, mount re, family]`), checked first in `pictureOf`. Match against `unit.mountChoice`, `unit.mount.name` and `unit.chariotMount` together: Outlaw Captain's War Altar of Wolffather is fielded as `chariotMount` "War Altar", only `mountChoice` says Wolffather. Put altar/chariot rows before warhorse rows (an altar's draught horses make `unit.mount.name` "Warhorse").
- Pegasus on 30 x 60: embed the horse at 0.8 (0.9 in the Estalia version touches the canvas edge with the wings), rider at y 372.
- A dwarf with a halberd and a back shield puts the shield over the head on the dwarf frame: leave that kit out (the unit falls back to `-halberd`).

## Added after the Orcs & Goblins gaps run (`tow_redraw_grn.py`, old prefix `og`)
- The live og module is `tow_redraw_og.py` (no `MODULE` entry); its big pictures come from `tow_og_big.py` on the same sheet. Import `Orc`, `Gob`, `figure`, `limb3` and `OGB.rider` / `boar` / `wolf` / `spider` / `cave-beast` / `car`.
- A goblin with new looks = subclass `Gob` (`G2`: hood, mask, helm, shaman hat, crown, forest feathers, Fat Goblin King's paunch). Goblins are drawn on the orc frame and shrunk 0.82 at the end, so anything placed in canvas coordinates (a cave beast at the feet) goes in a `post` step after the shrink.
- `Orc.nolegs` is a class attribute: set it on the class to make the old `OG.weirdboy()` a rider. `OGB.wyvern_rider()` looks `rider` up in its module, so swapping `OGB.rider` for one call puts a shaman on the wyvern. `OGB.cave beast` reads the module's `SQ`: recolour by updating that dict and restoring it.
- Brutes in dark iron with big spiked pads read as one black blob at token size: rust-brown armour with yellow trim, pads 42 x 34.
- Beasts on 50 x 75 bases (great wolf, boar): copy `OGB.wolf` / `OGB.boar` with separate x and y scales (kx 1.9-2.0, ky 1.5) so they fill the wider base.
- A cavalry unit whose main picture is lance + shield also needs a `-spear-shield` picture, or lance + shield finds `-spear` first and drops the shield.

## Added after the High Elves gaps run (`tow_redraw_hel.py`, old prefix `he`)
- The live High Elf module is `tow_redraw_he.py` (no `MODULE` entry); import `Elf`, its palettes, `PRINCE`, `LOOKS`, `elf_on`, `elf_horse`, `lion`, `eagle`, `phoenix`. `Elf.__init__` has no `slim` argument: set `B.slim` and `B.aw` after construction.
- Headgear in a new metal: build the figure with `hat='none'` and draw the tall helm yourself in `after` (`ehelm`: crest, plume, wings or sea fins). A white blindfold on a white-and-silver elf does not read; dark does.
- `kit_pic` wraps he's `figure()` (every kit and command role) and draws extras over it; extras behind the figure are drawn into a fresh `Art` and prepended to `a.el`.
- Characters fielded WITH their mount (Sun Prince on Silver Steed, Dragon Lord on his Star Dragon, the Dragon Mage) never reach `UNIT_TABLE`: the mount table answers first, so they showed a Silver Helm champion / he's spear prince while counted "fitting". They need `CHARACTER_MOUNT_TABLE` rows. Grim Warden is fielded on 50 x 50 with no mount: his main picture is him on War Griffon.
- A Elven Chariot makes `unit.mount.name` "Elven Steed": chariot rows go before steed rows. The griffon frame (`tow_redraw_est.griffon`, 780 x 1300 embedded at 0.66) needs the rider at k 1.35 to read.

## Added after the Dark Elves gaps run (`tow_redraw_drk.py`, old prefix `de`)
- The live Dark Elf module is `tow_redraw_de.py` (no `MODULE` entry); import `de`, `witch`, `LORD`, `cold_one`, `on_it` and its palettes. The hel helpers (`right_blade`, `paired_swords`, `staff_r`, `left_cast`, `flame`, `head_r`) import cleanly from `tow_redraw_hel`.
- Manticores and Black Dragons (Royal Dragon, Old Dragon) are fielded on 50 x 50: draw woc's 650 x 1083 monster, then `embed` it at 0.8 into `Big(900, 900)` (ov 1.8). woc's `lion_head` reads `WB.TAWNY` / `WB.MANE2`: swap them for one call to recolour the manticore.
- A Cold One Chariot makes `unit.mount.name` "Cold One" and a Scourgerunner "Dark Steed": chariot and cauldron rows go before cold one / steed rows. Beast Lord (no mount choice, fielded with "Old Dragon (Black Dragon)") showed the generic dragon until a `CHARACTER_MOUNT_TABLE` row named him.
- Snake-bodied Serpent Elves on 30 x 30: a thick tail tube coiled round `Big(480, 480)` with a belly stripe, the `nolegs` figure embedded in front at k 1.0.
- Feathered wings drawn as one thin blob per feather read as sticks; one scalloped blob with feather lines over it reads.

## Added after the Chaos Dwarfs gaps run (`tow_redraw_chd.py`, old prefix `cd`)
- The live cd module is `tow_redraw_cd.py` (no `MODULE` entry); import `CDwarf`, `cd_figure`, `blunderbuss`, `bull_head` and the palettes. New hats and bodies = subclass `CDwarf` (`CD2`): build it with hat `'none'`, draw your hat after `super().top()`. Its pauldrons read `IRON` from the cd module at call time: swap `CD.IRON` for one call to make bare shoulders.
- Slaves: subclass `OG.Orc` / `OG.Gob` / `OK.Ogre` and draw the collar in `top()` (a goblin is shrunk inside `OG.figure`, so anything added after the figure lands in the wrong place).
- A bull centaur on any base: draw the bull in a 400 x 800 design frame through `X(v) = cx + v*kx`, `Y(v) = top + v*ky` (kx 1.0 / ky 0.95 on 25 x 50, 1.55 / 1.12 on 50 x 75) and embed the `nolegs` dwarf at k 1.0 / 1.5. Front legs are hidden by the dwarf's arms unless splayed wide (±112).
- A winged monster on 50 x 50 (Great Taurus, Lammasu): woc's 650 x 1083 frame embedded at 0.72 into `Big(800, 800)`; on 50 x 100 (Bale Taurus) at 0.95 into `Big(650, 1300)`, the rider at k 1.55 or it is lost.
- Ashen Sorcerer is fielded with his mount ("Cinder Bull (Bale Taurus)") and no `mountChoice`: his `CHARACTER_MOUNT_TABLE` row matches the mount name. The Altar of Bullfather is a `chariotMount` on the Sorcerer's own 20 x 20 base: drawn as a 25 x 25 token.

## Added after the Beastmen gaps run (`tow_redraw_bst.py`, old prefix `bm`)
- The live bm module is `tow_redraw_bm.py` (no `MODULE` entry); import `Beast`, `beast_head`, the palettes, `GOR`, `BEST`, `LORD`, `beast_on`. A new head = subclass `Beast` (`BX`) and redraw `top()`: a second pair of horns is a second `beast_head` call under the real one (the second head hides the first exactly, only its horns show); antlers, hoods, skull masks, crowns, a tongue go before or after it.
- A Ramhorn is fielded as a `chariotMount` with no `unit.mount`; a Tusked Chariot makes `unit.mount.name` "Gor". Both are matched by `CHARACTER_MOUNT_TABLE` rows on the mount name; Cruel Beastlord's row goes before the generic chieftain row.
- Wolves, hounds and a ridden Chaos beast all come from `NOR.wolf_art` drawn into a 650 x 1083 `fresh` frame plus overlays (spines, raw patches, bone plates, horns, extra eyes) before `embed`: 0.7 on 25 x 50, 0.92 (pivot y 630) on 50 x 50; 0.72 left a 50 x 50 balewolf lost on its base.
- Trolls / giants through `NOR.big_of(..., extra=)`: a `bare` Nor figure shows a grey hair dome that reads as a helmet; set `B.hairp` to the skin palette for a bald head.
- Halfhorn (an lesser beast hero on foot) was mapped to the centaur beast picture: now `bm-lesser-beast`.

## Added after the Ogre Clans gaps run (`tow_redraw_ogr.py`, old prefix `ok`)
- The live ok module is `tow_redraw_ok.py` (no `MODULE` entry); import `Ogre`, `OGSK`, `GUT`, `YETI`, `RHINO`, `TYR` and `big_ogre`. New heads and gut-plates = subclass `Ogre` (`OgX`) and redraw `body` / `top` (crown, hood, flame, sabre cat pelt, iron helm, yeti ice shards, horned skull cap; bull or maw gut-plate emblems). Ogres are drawn on the 400 frame and set at k 1.5 on a 640 canvas registered as `(40, 40), 1.6, (640, 640)` on the infantry sheet.
- The game stretches a picture to the FIELDED base x overhang, so draw at the fielded base, not the book's: a character on a Great Tusker is fielded on 50 x 100 (ok's Great Tusker picture is 50 x 75), a Huntmaster on a Frost Tusker / Rock Horn on 100 x 150 (ok's 780 x 1300 beast embedded at 1.5 into `Big(1300, 1950)`), the Great Mawpot (a `chariotMount`) on 25 x 25. The canvas size is free (`add_big(..., size=(640, 640))`): only its aspect must match the base.
- A Rhino Ox Chariot makes `unit.mount.name` "Young Rhino Ox" and the Great Tusker/Grimhorn rows match "rhino-ox" too: the `/rhino-ox chariot/` rows go first. Iron-Skinned Champion is fielded with "Iron Rhino Ox (Daemon)" and no MOUNT_TABLE row matches it: his UNIT_TABLE row answers, a `CHARACTER_MOUNT_TABLE` row backs it up.
- A collar drawn after a giant figure lands over its face (the face is the lower half of a top-down head): use wrist manacles at `tow_humans.RH` / `LH` instead.

## Added after the Wood Elves gaps run (`tow_redraw_wel.py`, old prefix `we`)
- The live we module is `tow_redraw_we.py` (no `MODULE` entry); import `we`, `figure`, `LORD`, `GG`, `on_it` and the palettes; the hel helpers (`pic`, `staff_r`, `longbow`, `paired_swords`, `ehelm`, `circlet`, `star`, `saddle`) import cleanly from `tow_redraw_hel`. `we()` has no `robe` argument: set `B.robe` after.
- Fielded bases: Elven Steed / Unicorn 25 x 50, Great Eagle / Warhawk 40 x 40, Great Stag and a character's Forest Dragon 50 x 50 (woc's dragon embedded at 0.8 into `Big(900, 900)`), Elder Twin & Younger Twin on Twin Eagle 50 x 100 and "on foot" 40 x 40, Forest Champion 100 x 150. we's own `tow-we-forest-dragon` (the monster entry) is drawn 60 x 100 for a 50 x 50 base: left as it is.
- Tree spirits (Branch Queen, Vine Lady, the Grove Guardian, Forest Champion) come from one `spirit()` builder on the dryad body (crown: leaves / thorns / antlers / vines; arms: claws / spear / great); a bare `Rider` object carries `nolegs` so the same drawing rides the Greatspite.
- An eagle on a long base: `eagle_art(..., kx, ky, sweep)` scales body and wings separately and keeps the head round (Twin Eagle 1.0 x 1.55).
- The Wild Hunter and Forest Champion were counted "fitting" but showed a Glade Rider champion: their mounts (Elven Steed, Carnelian Greatspite) have no MOUNT_TABLE row, so `RIDER_FALLBACK` answered. The mount check script calls a fallback rider "own"; look for `RIDER_FALLBACK` keys in its output too.

## Added after the Knightland gaps run (`tow_redraw_bre.py`, old prefix `brt`)
- The live brt module is `tow_redraw_brt.py` (no `MODULE` entry); import `Knight`, `peasant`, `HERALDRY`, `TAN`, `DRAB`, `GRAIL`; imp's helpers (`staff_r`, `crown`, `longbow`, `runeblade`, `ermine_cloak`, `orb`, `star`, `wide_hat`) import cleanly from `tow_redraw_imp`.
- Fielded bases: Warhorse / Horse / Silver Unicorn 25 x 50, Pegasus 40 x 40, Royal Pegasus / Royal Hippogryph / Royal Beast / Tempete / Hippogryph Knights 50 x 50, Elise on White Unicorn 40 x 60. brt's own Pegasus Knights are drawn 30 x 60 and stretched to 40 x 40 (left as they are).
- A cloak drawn in `back` hides under the shoulders from above: show a pelt by putting its head on the back of the shoulders, above the helm (Lionhearted King's lion: a ragged ring of mane locks, a narrow face, no round ears or it reads as a bear).
- A feathered wing that reads: smooth leading edge, then a fan of rounded flight-feather tips with notches pulled toward the root, all one blob (`fwing`); the sharp-tipped bat outline read as a bat. Keep the span within 0.40 x canvas from the root or the tips touch the edge.
- Hippogryph from above (`hippogryph`): horse rump, hind legs splayed out sideways (straight back they read as ears), feathered front body, taloned forelegs, `EB.eagle_head`; rider at k 1.0 on the 800 canvas.
- The knights who always ride (Beast Hunter Duke, Tancred, Tristan and Jules, Odo and Suliman, Elise) counted "fitting" with brt's generic mounted lord (`RIDER_FALLBACK`): they need `CHARACTER_MOUNT_TABLE` rows on `/warhorse/` (or the unicorn's name). A lance in canvas coordinates (`lance()`) is drawn after the rider from the fist's frame point (100, 284), scaled by the rider's k.

## Added after the Dwarfs gaps run (`tow_redraw_dwf.py`, old prefix `dw`)
- The live dw module is `tow_redraw_dw_token.py` (`MODULE['dw']`; `tow_redraw_dw.py` is the old pixel art). Import `Dwarf`, `RUDDY`, `BEARDS`, `DBLUE`, `KING`. New heads = subclass `Dwarf` (`DW2`) and redraw `top()` whole (pauldrons, beard, face, hat); call `super().top()` only for dw's own helms. A hair dome drawn as big as a helm hides the face: keep it high (`y - 0.3 r`).
- The Oathstone is only `unit.mountChoice` (no `unit.mount`), so `pictureOf` now also asks `CHARACTER_MOUNT_TABLE` when only `mountChoice` is set.
- Fielded bases: Shieldbearers 20 x 40 (dw's 50 x 50 shieldbearers picture was being squashed), Thronebearers 40 x 60, Beer Cart 40 x 60, a Runelord's Rune Anvil 75 x 75, Master Runesmith's Anvil 20 x 20 (drawn at overhang 1.8 on a 450 canvas). High King, Slayer Prince and Master Runesmith counted "fitting" with `RIDER_FALLBACK`'s shieldbearers: they need `CHARACTER_MOUNT_TABLE` rows.
- Runes on a dwarf's chest vanish under the beard: draw them in `after`, on the beard and the pauldrons. woc's `horse` at 0.6 reads as a weasel; a draft pony is the same horse stretched `scale(0.95, 0.6)` in a raw `<g>`.

## Added after the Desert Dead gaps run (`tow_redraw_tmb.py`, old prefix `tk`)
- The live tk module is `tow_redraw_tk.py` (no `MODULE` entry); import `Skel`, `BONEP`, `BRONZE`, `LAPIS`, `LINEN`, `STONE`. `Skel.top` draws its own skull (no `head()`): a new head = subclass (`SK2`) and redraw `top` whole (behind-the-skull shapes, skull, eyes, then on-top shapes: crowns, hoods, cobra hood, crests, vulture wings, scarab helm, mummy wrappings).
- Fielded bases: Skeletal Steed 25 x 50, Necroserpent / Skeleton Chariot / War Sphinx / Tomb Barque 50 x 100, Casket of Souls 50 x 50, Necrolith Bone Dragon 100 x 150, Imperishable King (Chariot of the Gods) 100 x 100.
- Imperishable King was counted "fitting" with `RIDER_FALLBACK`'s horseman champion: he is fielded with "Skeletal Steed" as `unit.mount` and no `mountChoice`, so his `CHARACTER_MOUNT_TABLE` row matches any mount (`/./`). Every steed / serpent / dragon line also showed that fallback.
- A Skeleton Chariot (and Black Liche's Chariot of the Lich King) makes `unit.mount.name` "Skeletal Steed" and `chariotMount` "Skeleton Chariot": chariot rows before steed rows; Black Liche's row matches `lich king|chariot`.
- Bone dragon from bones: tail of dotted vertebrae, wing-skin blob with holes then bone struts over it, a dark ribcage hollow with a glow ellipse and rib tubes over the spine, `dragon_head` in bone; drawn on 650 x 1083, embedded at 1.75 into `Big(1300, 1950)`, rider at k 2.1.
- Translucent ghost-fire: `a.line(..., opacity=0.45)` strokes; a solid blob read as green bars.

## Added after the Lizardmen gaps run (`tow_redraw_liz.py`, old prefix `lz`)
- The live lz module is `tow_redraw_lz_token.py` (`MODULE['lz']`; `tow_redraw_lz.py` is the old pixel art). Import `Lizard`, `SAUR`, `GECKOS`, `OLD` and the palettes; new heads = subclass `Lizard` (`LZ2`): feather fans go BEFORE `super().top()` (the shoulders hide their roots), helms / masks / bands after it.
- lz's beast functions (`raptor`, `thunder-raptor`, `cave-drake`, `cold_one_rider`, `hornback`) embed their crew through the module's `on_it`: a `riders(...)` context that swaps `LZ.on_it` call by call puts the character on lz's own beast without copying it. lz draws them 30 x 60 / 60 x 100; the game fields them 25 x 50 / 50 x 100, so embed at 0.833.
- The Toad and Ancient Mage-Lord are fielded with `unit.mount` "Gecko Attendant", so `RIDER_FALLBACK` (a Cold One rider) answered; Sun Mage-Lord, Carnivore Rider and Sky Chief come with their mount by name. All five need `CHARACTER_MOUNT_TABLE` rows on `/./`. Carnivore Rider is fielded 50 x 50: Old Carnivore's tail is swept to the side and the frame set at 0.66 into 800 x 800.
- A Gecko Priest's "Hornback with an Engine of the Gods" and a Chief's "Hornback" both make `chariotMount` "Hornback": the engine row (on the mountChoice text) goes first.
- A two-handed blowpipe longer than 150 px from the snout runs off the 400 cell.

## Added after the Ratmen mounts run (`tow_redraw_skv.py`, characters on their mounts)
- A Ratmen rider is the character's foot drawing with legs AND tail off: `rider()` swaps sk's `Rat.body` for a tailless copy and `Skv.tail` for a no-op for one call (a rider's tail lay right across the mount and read as a second tail).
- Fielded bases: Great Pox Rat 20 x 40, War-litter and Rat Ogre Bonebreaker 40 x 40, Gnaw-beast 50 x 75, Brood Horror, Great Bell and Plague Furnace 50 x 100. The Great Bell is fielded with `unit.mount` "Rat Ogre" (its crew) and the Plague Furnace with "Plague Monk": shrine rows first.
- A beast stretched to a wider base without redrawing it: `embed2` (separate x and y scales in a raw `<g>`); `wolf_rat_art` at 1.9 x 1.3 is the Gnaw-beast. A rider on a Rat Ogre must sit behind its shoulders (saddle over the upper back), or it hides the ogre's head; a collar drawn in `after` lands across the face, draw it in `pack`.
- Horned Prophet, Head Hunter and Plague Prophet have no mount choice in WAP (Hulking Bodyguard is its own entry); Plague Lord was already drawn on Pox.

## Added after the last mounts run (`tow_redraw_mnt.py`, prefix `mnt`, several armies at once)
- One cross-army prefix works: every key is NEW (`tow-mnt-<army prefix>-<entry id>-<mount>`), the script imports each army's module and draws with its figure and beast (alb, ama, dc + dae, emp + imp + tow_emp_big, cat, hal + ok, ind, ksl, nip). No `PREFIX` / fallback entries are needed; only `CHARACTER_MOUNT_TABLE` rows (army-scoped) and `UNIT_TABLE` rows. Importing tow_redraw_ara mutates `I.crew_man` for every later Ind elephant: leave it out unless needed.
- A module's beast with a fixed crew can be re-crewed without copying it: swap the module's `rider_big` (or `DC.plague daemon`) for one call with a wrapper that skips one crew place (`(cx, cy) == (325, 600)`) or returns the herald, then draw the character there.
- Characters whose mount is only a `chariotMount` / `mountChoice` (Mastodon, Hornback, War Elephant, Royal Elephant, Sky Lantern, the Flying Mortar) never reach `MOUNT_TABLE` (it needs `unit.mount`): they showed their foot picture. The Emir's and the Rajahs' existing elephant pictures (`ara-elephant-emir`, `ind-royal-elephant[-maharajah]`) already show them, so their rows point there.
- Fielded bases: Blood Throne 50 x 100, Juggernaut / Plague Toad / Serpent 50 x 50, Palanquin and Ogre Bodyguard 40 x 40, Rot Fly 50 x 75, Griffon 50 x 50, Imperial Griffon 50 x 100, Wu Xing War Compass and Sky Lantern 100 x 100, Mizuchi and Royal Elephant 50 x 75, Urskin 50 x 50, Forest Crone's mortar 20 x 20 (drawn at overhang 1.8 on 450).
- emp's 780 x 1300 griffon frame: 0.64 into 800 x 800 (rider k 1.0), 0.88 into 650 x 1300 (0.98 clipped the wing tips). A Sky Lantern from straight above hides its gondola: balloon in the top half, gondola hung below on ropes.

## Added after the fielded-base redraw run (`tow_redraw_rda.py`, prefix `rda`, Albion to Estalia)
- A machine on a shorter (or longer) base: replay tow_machines' own drawing into a `YBig` (`reshaped(fn, h, breakpoints, mods)`): a canvas
  whose blob/line/dot/shadow map every y through a piecewise-linear function, with the module's `ell` patched for one call to pre-stretch
  `ry` by 1/slope so wheels' hubs, kegs and shot stay round. 50 x 75 -> 50 x 50: `[(100, 70), (430, 218), (960, 615)]` (the trail
  squeezed most). Pass the army module too (`(M, CD)`) when its wrapper draws extra ellipses into the machine. Only patch modules
  whose `ell` draws nothing but the machine (a crew figure drawn through a patched `ell` would come out squashed).
- A machine fielded on 20 x 20 (Albion's stone thrower): reshape it to 650 x 650, then `embed` at 0.69 into 450 x 450 (overhang 1.8).
- Square-base re-lays that worked: Greater Daemons (dc's 780 x 1300 frame) embedded at 0.72-0.95 into 800 x 800 with the pivot at the
  middle of what is drawn (measure it on the first contact sheet: 0.66 left them small); a 40 x 60 pegasus as `tow_redraw_bre.pegasus`
  (640, wings spread with `fwing`) with the army's own rider callable; a 25 x 50 dog redrawn short (haunches, short back, tail curled
  over the rump) on 400 x 400; a long boar widened with `embed2` (kx 1.12, ky 0.78 of bm's 1.5 boar); a coiled serpent tail (Medusa).
- A 150 x 100 Daemon Engine: legs drawn on the wide canvas splayed like a spider's, the legless body drawn on dc's frame and embedded at 1.2.
- Wrong pictures found while there: Pox Riders showed a Plague Drone (they ride Plague Toads: dae's toad + a Plague Daemon), Fiends showed a
  Seeker (a rider), Daemon Scribes an old pixel horror; a Viceleader's Exalted Chariot showed the small Seeker Chariot (now
  `dae-exalted-seeker-chariot`, already 100 x 150, by a `CHARACTER_MOUNT_TABLE` row). Characters on a Disc (Blue Scribes, Gaunt
  Summoner) never reach `UNIT_TABLE` (the disc MOUNT_TABLE row answers): they need `CHARACTER_MOUNT_TABLE` rows.
- `CHARACTER_MOUNT_TABLE` matches `mountChoice | mount.name`: "Emperor Griffon (Imperial Griffon)" contains "griffon", so a Emperor Griffon row must
  come before a plain Griffon row. A renamed machine family needs its `CREW` entry renamed too (spriteMap.js), or its crew go grey.

## Added after the second fielded-base redraw run (`tow_redraw_rdb.py`, prefix `rdb`, Cathay to Wood Elves)
- 60 x 100 -> 50 x 100 (x1.20): `relay(fn, 650, 1300, k)` embeds the module's own drawing at k 0.84-0.86 (shadow kept); a frame
  of wood or an oval hull (trebuchet, Steam Tank) narrows with `kx` 0.82 and keeps its length. Dragons on 50 x 100 at 0.98.
- Curling a tail without copying the beast: `curled(mod, w, path, tip)` swaps the module's `Big` for a `TailBig` for one call; it
  replaces the FIRST tube of width w (the tail) by `path` and the blob after it (the tail tip) by `tip`. woc's dragon (w 46) and
  og's wyvern (w 50) curl beside the rump; then the 650 x 1083 frame fits an 800 x 800 square at 0.92-0.98 (pivot y 655 / 770),
  about the size it had on 60 x 100.
- A beast kept at its own scale on a smaller base: draw it on a bigger overhang (treeman on 50 x 50 at 1.8 = 900 px, same 10 px/mm
  as its 60 x 100 canvas). The 75 x 50 Treelord Ancient spreads canopy and arms with `kx` 1.65.
- Two pictures faced backwards (head to the rear): cat's Great Moon Bird and hob's Giant Scorpions. Check facing: the SVG head goes DOWN.
- Fixes in other prefixes: Spiked Tail Chief's spines (separate pairs drawn under the tail tube, perpendicular to it), Skreech at k 2.5 with
  his own tail off (`B.tail = lambda a: None`), Bilios drawn after Plague Lord and off to one side; Bull Centaurs' lower front legs drawn
  again over the dwarf; the Dragon Ogres' three looks by colour, horns (ram / swept / bull) and armour (bronze / iron / bare);
  Crone Seer's hood: hat 'none' + `crone_hood` (cloth mantle, round hood, open face) and `KR.hairp = RAGS` (an elf's grey hair-tail
  read as a helm crest; in hood cloth it reads as the hood's long tip).
- Re-writing a prefix re-tokenises EVERY picture from its sheets' all.png: run `svg` and `svgbig` and shoot both sheets first.
