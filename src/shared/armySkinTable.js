// ONE ACCENT COLOUR FOR EACH WAP ARMY (Options > Table > Colour): [id, label, note, plate, edge, text, accent, highlight, ...]. Only the
// accent and highlight are used, as the Colour row's --c and --c2 (ui/skins.css `html.acc-<id>`, which carries them).
// (the other columns are the army's whole palette, kept for a themed interface per army if one is wanted again)
export const ARMY_SKINS = [
  ['empire', 'The Empire', 'Black and blood red, gold trim', '#1a1213', '#6a5424', '#f0e6d0', '#a31621', '#e0b84a', 'cut', true],
  ['orcs-goblins', 'Orcs & Goblins', 'Dark moss, war-paint green, rust', '#141a10', '#4a5a2a', '#e8e8d0', '#5a9a28', '#d0b060', 'cut'],
  ['high-elves', 'High Elves', 'Pale silver-blue panels, sapphire and gold', '#e6ecf6', '#9aa8c0', '#1e2a44', '#2b5aa8', '#b8902a', 'leaf', false, true],
  ['dark-elves', 'Dark Elves', 'Black-violet, amethyst, cold steel', '#140f1c', '#5a3a7a', '#e6dff0', '#7a2fa8', '#b08ad8', 'cut', true],
  ['wood-elves', 'Wood Elves', 'Deep forest, leaf green, amber', '#101a12', '#3d5a36', '#e8efdc', '#3f8a4a', '#d8a640', 'leaf'],
  ['dwarfs', 'Dwarfs', 'Grey stone, bronze, rune red', '#1c1a1a', '#7a5a30', '#eee2cc', '#a52a1c', '#d09a48', 'cut'],
  ['chaos-dwarfs', 'Chaos Dwarfs', 'Black iron, forge orange, brass', '#120e0e', '#6a3a18', '#f0dcc0', '#c4521a', '#e8a040', 'cut', true],
  ['skaven', 'Skaven', 'Sewer brown, rust, warpstone green', '#1a150e', '#5a4a20', '#e6dcc0', '#6a8a1e', '#a8d02a', 'cut'],
  ['lizardmen', 'Lizardmen', 'Deep teal, jade, temple gold', '#0e1a1c', '#2e6a68', '#dff2ee', '#14908a', '#e0b840', 'leaf'],
  ['tomb-kings', 'Tomb Kings', 'Pale sand panels, turquoise and gold', '#efe2bf', '#a8924e', '#2a2210', '#1a8a82', '#b8902a', 'cut', false, true],
  ['bretonnia', 'Bretonnia', 'Royal blue, white, pale gold', '#121a2c', '#5a6a98', '#eef0f8', '#2a4aa0', '#e8d890', 'cut', true],
  ['kislev', 'Kislev', 'Winter slate, ice blue, red', '#141c28', '#5a7a98', '#eaf2f8', '#b01e2a', '#9ad0f0', 'cut'],
  ['norsca', 'Norsca', 'Frost steel and rime', '#151a1e', '#4a5a66', '#e4ecf0', '#5a7a90', '#a8d8f0', 'cut'],
  ['ogre-kingdoms', 'Ogre Kingdoms', 'Hide brown, blood red, bone', '#201610', '#6a4a30', '#f0e2d0', '#8a2a1c', '#d8b890', 'cut'],
  ['beastmen', 'Beastmen', 'Mud brown, horn bone, dark red', '#1c140e', '#5a4430', '#eadcc8', '#7a3a1a', '#c8b090', 'cut'],
  ['daemons-of-chaos', 'Daemons of Chaos', 'Crimson on black, bronze', '#1a0c10', '#6a2a30', '#f2dcd8', '#b01828', '#d08a38', 'cut', true],
  ['halflings', 'Halflings', 'Meadow green, tan, brass', '#1a2012', '#6a7a3a', '#f0ecd0', '#5a8a2a', '#e0c070', 'cut'],
  ['hobgoblins', 'Hobgoblins', 'Steppe yellow, black, red', '#1a1808', '#6a5a14', '#f2eccc', '#c8a410', '#f0d030', 'cut'],
  ['estalia', 'Estalia', 'Wine red, gold, cream', '#20120e', '#7a4a24', '#f4e6d0', '#b0281c', '#e8c060', 'cut'],
  ['araby', 'Araby', 'Night blue, sapphire, gold', '#0e1626', '#3a5a8a', '#f2f0e0', '#1a60b0', '#e8c050', 'leaf'],
  ['albion', 'Albion', 'Moss, standing stone, woad blue', '#121a14', '#4a5a48', '#e4ece4', '#3a6a4a', '#8ab0d8', 'cut'],
  ['amazons', 'Amazons', 'Jungle jade, gold, earth brown', '#12201a', '#3a6a48', '#e8f0e0', '#1a8a5a', '#e0a838', 'leaf'],
  ['dogs-of-war', 'Dogs of War', 'Mercenary steel, red, brass', '#181a1e', '#5a6068', '#eceae4', '#8a2a2a', '#d0a040', 'cut'],
  ['grand-cathay', 'Grand Cathay', 'Lacquer red, imperial gold, jade', '#200e10', '#8a6a24', '#f6ead2', '#b81c28', '#e8c050', 'leaf'],
  ['kingdoms-of-ind', 'Kingdoms of Ind', 'Saffron, teal, ivory', '#1e140a', '#8a5a20', '#f6e8d0', '#d07a10', '#30b0a8', 'leaf'],
  ['nippon', 'Nippon', 'Ink black, vermilion, ivory', '#120e12', '#6a5a60', '#f2ece6', '#b81824', '#f0e6dc', 'leaf']
].map(([id, label, note, plate, edge, text, accent, hi, shape, gothic = false, pale = false]) => ({ id, label, note, plate, edge, text, accent, hi, shape, gothic, pale }))
