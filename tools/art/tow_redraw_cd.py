# CHAOS DWARFS as TOKENS — PREVIEW ONLY (every race previewed, alphabetically; not in the game).
# Stout dwarfs on the shared figure made broad and short, a long braided-and-curled beard forward, the tall conical hat-helm
# (seen from above, leaning back), black iron and bronze. Hobgoblins are the Orc module's goblins. Two sheets.
#
#   python3 tools/art/tow_redraw_cd.py svg | svgbig ; tools/art/token-svg/shot.sh <dir> <h> ; preview | preview2
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, legs, torso, haft, sword, spear, round_shield, chain, INK,
                           GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_svg4 import RH, LH, belt, great_axe_front, skull
from tow_token_lib import Sheet
from tow_humans import Human, BLACKC, STEEL, limb3, flag
import tow_redraw_emp as EMP
from tow_redraw_emp import figure, big_preview
from tow_woc_big import Big, embed, fresh
import tow_og_big as OGB

PX = 10
BRONZE = pal('#a8702e', '#5e3a12', '#dca262')
DSKIN = pal('#9a8a7a', '#5a4a3e', '#c4b4a4')    # grey, ashen skin
BEARD = {'black': pal('#2a2622', '#100e0c', '#4a4440'), 'curl': pal('#3a2e26', '#18120e', '#5e4e42')}
FIRE = pal('#ff7a1a', '#c0300a', '#ffe08a')
EMBER = pal('#3a1a10', '#1a0804', '#6a3a20')


class CDwarf(Human):
    def __init__(self, hat='tall', plate=IRON, trim=BRONZE, beard='black', cloak=None, robe=False):
        super().__init__(BLACKC, trim, plate=plate, hat='none', skin=DSKIN, slim=1.18, cloak=cloak, robe=robe)
        self.cdhat, self.trim = hat, trim
        self.beardp = BEARD[beard]
        self.aw, self.fr = (44, 36, 28), 19
        self.shield_face, self.shield_rim = BLACKC, BRONZE
        self.flag = (RED, None)

    def body(self, a):
        if not self.nolegs and not self.robe:   # short, thick legs
            legs(a, (176, 262), (224, 262), BLACKC, BLACKC, hipL=(182, 236), hipR=(218, 236), w=34)
        if self.robe:
            a.blob([(110, 200), (290, 200), (300, 286), (200, 304), (100, 286)], self.trim['b'], self.trim['d'], self.trim['l'])
        torso(a, 200, 212, 88, 58, BLACKC)
        if self.plate:
            a.blob([(140, 196), (260, 196), (250, 252), (200, 264, 1), (150, 252)], self.plate['b'], self.plate['d'], self.plate['l'])
            a.line([(150, 222), (250, 222)], 6, self.trim['b'])
        belt(a, 254, 76, LEATH, self.trim)

    def top(self, a):
        for s in (-1, 1):   # heavy round pauldrons, bronze-rimmed
            a.blob(ell(200 + s * 72, 190, 32, 26), self.trim['b'], self.trim['d'], self.trim['l'])
            a.blob(ell(200 + s * 72, 188, 24, 18), IRON['b'], IRON['d'], IRON['l'], ink=3)
        x, y, r = 200, 184, 34
        # the beard: long, forward over the chest, ringed with bronze
        a.blob([(x - r * 0.8, y + r * 0.3), (x - r * 0.9, y + r * 1.4), (x - r * 0.5, y + r * 2.4), (x, y + r * 2.8, 1), (x + r * 0.5, y + r * 2.4), (x + r * 0.9, y + r * 1.4), (x + r * 0.8, y + r * 0.3)],
               self.beardp['b'], self.beardp['d'], self.beardp['l'])
        for t in (1.3, 1.9, 2.4):
            a.line([(x - r * 0.4 * (2.9 - t), y + r * t), (x + r * 0.4 * (2.9 - t), y + r * t)], 6, self.trim['b'])
        a.blob(ell(x, y + r * 0.42, r * 0.7, r * 0.45, 12), DSKIN['b'], DSKIN['d'], DSKIN['l'])
        for s in (-1, 1):
            a.dot(x + s * r * 0.3, y + r * 0.45, 3.5, '#ff3b1f')
        if self.cdhat == 'tall':   # the tall hat-helm, leaning back: brim, cone, bronze bands
            a.blob(ell(x, y - r * 0.05, r * 1.1, r * 0.95, 16), IRON['b'], IRON['d'], IRON['l'])
            a.blob([(x - r * 0.75, y - r * 0.1), (x - r * 0.35, y - r * 1.6), (x, y - r * 2.3, 1), (x + r * 0.35, y - r * 1.6), (x + r * 0.75, y - r * 0.1)],
                   BLACKC['b'], BLACKC['d'], BLACKC['l'])
            for t in (0.5, 1.1):
                a.line([(x - r * 0.75 * (1 - t / 2.3), y - r * t), (x + r * 0.75 * (1 - t / 2.3), y - r * t)], 6, self.trim['b'])
        elif self.cdhat == 'masked':   # Ironsworn: a full bronze mask-helm with tusk horns
            a.blob(ell(x, y, r * 1.0, r * 0.95, 16), self.trim['b'], self.trim['d'], self.trim['l'])
            for s in (-1, 1):
                a.blob([(x + s * r * 0.6, y - r * 0.2), (x + s * r * 1.4, y - r * 0.7), (x + s * r * 1.6, y - r * 1.4, 1), (x + s * r * 1.1, y - r * 0.8), (x + s * r * 0.6, y + r * 0.2)],
                       BONE['b'], BONE['d'], BONE['l'])
            a.line([(x - r * 0.5, y + r * 0.45), (x + r * 0.5, y + r * 0.45)], 4, '#ff7a1a')
        elif self.cdhat == 'bald':
            a.blob(ell(x, y - r * 0.05, r * 0.8, r * 0.76, 14), DSKIN['b'], DSKIN['d'], DSKIN['l'])


def blunderbuss(a, B):
    """The Hailshot blunderbuss, held forward, its wide bell muzzle."""
    from tow_humans import gun
    stock, muzzle = (176, 236), (164, 380)
    limb3(a, B, (130, 194), (128, 246), (174, 262))
    limb3(a, B, (270, 194), (248, 262), (168, 318))
    a.tube([stock, (170, 300)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
    a.tube([(170, 296), muzzle], 14, BRONZE['b'], BRONZE['d'], BRONZE['l'])
    a.blob(ell(muzzle[0], muzzle[1] + 6, 26, 14), BRONZE['b'], BRONZE['d'], BRONZE['l'])
    a.blob(ell(muzzle[0], muzzle[1] + 8, 16, 7), '#0b0b0b', '#000', None, ink=3)
    fist(a, (174, 262), B.fr, B.hand, (0, 1)); fist(a, (168, 318), B.fr, B.hand, (0, 1))


def cd_figure(B, weapon, shield=False, role=None):
    if weapon != 'blunderbuss':
        return figure(B, weapon, shield, role)

    def draw():
        a = Art(); a.shadow()
        if shield:
            from tow_humans import back_shield
            back_shield(a, B)
        B.body(a); blunderbuss(a, B); B.top(a)
        return a
    return draw


SHEET = Sheet(os.path.join(HERE, 'token-cd'))
SHEET2 = Sheet(os.path.join(HERE, 'token-cd-big'))
GUARD = [CDwarf('tall', beard='black'), CDwarf('tall', beard='curl'), CDwarf('tall', IRON, BRASS, 'black')]
IRONS = [CDwarf('masked', beard='black'), CDwarf('masked', beard='curl')]


def fam(base, looks, kits, size=(25, 25)):
    for weapon, sh, suf in kits:
        k = base + suf
        SHEET.add(k, cd_figure(looks[0], weapon, sh), size)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', cd_figure(L, weapon, sh), size)


fam('tow-cd-guard', GUARD, [('axe', 1, ''), ('axe', 0, '-hand'), ('greataxe', 0, '-great'), ('greataxe', 1, '-great-shield'), ('blunderbuss', 0, '-ranged'), ('blunderbuss', 1, '-ranged-shield')])
fam('tow-cd-ironsworn', IRONS, [('greataxe', 0, ''), ('halberd', 0, '-halberd'), ('axe', 1, '-shield')])
for base, looks, w in (('tow-cd-guard', GUARD, 'axe'), ('tow-cd-ironsworn', IRONS, 'greataxe')):
    for role in ('champion', 'standard', 'musician'):
        SHEET.add(f'{base}-{role}', figure(looks[0], w, role == 'champion', role), (25, 25))
# hobgoblins: the Orc module's goblin, curved knives and bows, fur hats
import tow_redraw_og as OG  # noqa: E402
HOB = [OG.Gob(False, 0, 1.2), OG.Gob(False, 0, 0.9), OG.Gob(False, 0, 1.1)]
for i, L in enumerate(HOB):
    SHEET.add('tow-cd-hobgoblin' + (f'#v{i}' if i else ''), OG.figure(L, 'hand', True), (25, 25))
for i, L in enumerate(HOB):
    SHEET.add('tow-cd-hobgoblin-shortbows' + (f'#v{i}' if i else ''), OG.figure(L, 'bow', False), (25, 25))
for role in ('champion', 'standard', 'musician'):
    SHEET.add(f'tow-cd-hobgoblin-{role}', OG.figure(HOB[0], role=role), (25, 25))
CAST = CDwarf('masked', IRON, GOLD, 'curl', cloak=RED)
for weapon, sh, suf in (('axe', 1, ''), ('greataxe', 0, '-great'), ('blunderbuss', 0, '-ranged')):
    SHEET.add('tow-cd-castellan' + suf, cd_figure(CAST, weapon, sh), (25, 25))


def sorcerer():
    a = Art(); a.shadow()
    B = CDwarf('tall', None, BRONZE, 'curl', cloak=RED, robe=True)
    B.back(a); B.body(a)
    limb3(a, B, (130, 194), (96, 226), (84, 270))
    haft(a, (88, 150), (78, 356), 11, IRON)
    a.blob([(66, 350), (90, 350), (96, 380), (78, 396, 1), (60, 380)], FIRE['b'], FIRE['d'], FIRE['l'])
    fist(a, (84, 270), 18, DSKIN, (0, 1))
    limb3(a, B, (270, 194), (306, 236), (296, 280))
    a.blob([(276, 300), (286, 272), (296, 288), (302, 252, 1), (310, 286), (320, 268, 1), (322, 304), (300, 320)], FIRE['b'], FIRE['d'], FIRE['l'])
    fist(a, (296, 280), 18, DSKIN, (0, 1))
    B.top(a)
    return a


SHEET.add('tow-cd-sorcerer', lambda: sorcerer(), (25, 25))


# ---------------------------------------------------------------- big (10 px per mm)
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def bull_centaur(weapon='greataxe', role=None, look=0):
    """50 x 50 mm x 1.6 = 800: a black bull's body with a Chaos Dwarf's upper body at the front."""
    def draw():
        a = Big(800, 800)
        a.shadow(400, 420, 240, 300)
        BULLB = [pal('#3a302a', '#1a1410', '#6a5a50'), pal('#5a3a26', '#2a1a10', '#8a6448')][look % 2]
        a.tube([(400, 260), (420, 200), (400, 150)], 16, BULLB['b'], BULLB['d'], BULLB['l'], smoothc=True)
        for hip, paw in (((330, 300), (300, 250)), ((470, 300), (500, 250)), ((330, 520), (300, 590)), ((470, 520), (500, 590))):
            limb(a, hip, paw, 60, 44, BULLB)
            a.blob(ell(paw[0], paw[1], 22, 18), BRONZE['b'], BRONZE['d'], None, ink=4)
        a.blob(ell(400, 420, 120, 170, 16), BULLB['b'], BULLB['d'], BULLB['l'])
        B = CDwarf('masked' if look else 'tall', IRON, BRONZE, 'curl')
        B.nolegs = True
        f = cd_figure(B, weapon, role == 'champion', role)()
        B.nolegs = False
        embed(a, f, 400, 520, 200, 220, 1.25, drop_shadow=True)
        return a
    return draw


def fire construct():
    """40 mm x 1.6 = 640: a Fire Constructs — a bronze-caged daemon of living fire."""
    a = Big(640, 640)
    cx = 320
    a.shadow(cx, 340, 200, 180)
    for i in range(10):   # flames streaming back
        t = math.radians(200 + i * 14)
        a.blob([(cx + math.cos(t) * 60, 300 + math.sin(t) * 60), (cx + math.cos(t) * 230, 300 + math.sin(t) * 200, 1), (cx + math.cos(t + 0.15) * 70, 300 + math.sin(t + 0.15) * 70)],
               FIRE['b'], FIRE['d'], FIRE['l'], ink=4)
    a.blob(ell(cx, 330, 120, 110, 16), FIRE['b'], FIRE['d'], FIRE['l'])
    for s in (-1, 1):
        arm(a, (cx + s * 100, 320), (cx + s * 170, 400), (cx + s * 130, 470), BRONZE, FIRE, BRONZE, w=(50, 40, 32))
        for k in (-1, 0, 1):
            a.blob([(cx + s * 130 + k * 12, 480), (cx + s * 130 + k * 16, 530, 1), (cx + s * 130 + k * 12 + 8, 480)], BRONZE['l'], BRONZE['d'], None, sharp=True, ink=3)
    for y in (290, 340, 390):
        a.line([(cx - 100, y), (cx + 100, y)], 12, BRONZE['b'])
    a.blob(ell(cx, 420, 60, 50), BRONZE['b'], BRONZE['d'], BRONZE['l'])
    for s in (-1, 1):
        a.blob([(cx + s * 30, 400), (cx + s * 80, 340, 1), (cx + s * 60, 410)], BONE['b'], BONE['d'], None)
        a.dot(cx + s * 20, 440, 7, '#fff2b0', ink=2)
    return a


def iron_daemon():
    """50 x 100 mm x 1.3 = 650 x 1300: a steam engine with a daemon-bull's iron face, a cannon on top, towing nothing."""
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 240, 520)
    for s in (-1, 1):
        for y in (300, 560, 820):
            a.blob(ell(cx + s * 220, y, 44, 90), IRON['b'], IRON['d'], IRON['l'])
            a.blob(ell(cx + s * 220, y, 16, 16), BRONZE['b'], BRONZE['d'], None, ink=3)
    a.blob([(cx - 200, 200), (cx + 200, 200), (cx + 210, 960), (cx, 1100, 1), (cx - 210, 960)], BLACKC['b'], BLACKC['d'], BLACKC['l'])
    for y in (300, 500, 700, 900):
        a.line([(cx - 190, y), (cx + 190, y)], 12, BRONZE['b'])
    for x in (cx - 90, cx + 90):   # twin smoke stacks
        a.blob(ell(x, 330, 50, 50), BRONZE['b'], BRONZE['d'], BRONZE['l'])
        a.blob(ell(x, 330, 30, 30), '#1a1612', '#000', None, ink=5)
    a.tube([(cx, 520), (cx, 840)], 60, IRON['b'], IRON['d'], IRON['l'])
    a.blob(ell(cx, 1000, 120, 100, 14), BRONZE['b'], BRONZE['d'], BRONZE['l'])   # the bull face, forward
    for s in (-1, 1):
        a.blob([(cx + s * 70, 960), (cx + s * 190, 900), (cx + s * 220, 980, 1), (cx + s * 160, 940), (cx + s * 90, 1000)], BONE['b'], BONE['d'], BONE['l'])
        a.dot(cx + s * 44, 1000, 14, '#ff7a1a', ink=3)
    a.blob(ell(cx, 1070, 40, 26), '#ff7a1a', '#c0300a', '#ffe08a')
    return a


import tow_machines as M  # noqa: E402  (the shared, improved war machines)
CDWOOD = pal('#5a3a26', '#2e1a10', '#8a6248')   # dark, blackened timber
CDIRON = pal('#5a5660', '#2a2830', '#8a8690')


def bull_head(a, cx, y, k=1.0, p=None):
    """A bronze bull's head cast on a machine: a broad brow, horns sweeping out, a ring in the nose, glowing eyes."""
    p = p or BRONZE
    for s in (-1, 1):
        a.blob([(cx + s * 40 * k, y - 10 * k), (cx + s * 110 * k, y - 40 * k), (cx + s * 150 * k, y + 10 * k, 1), (cx + s * 100 * k, y - 10 * k), (cx + s * 50 * k, y + 20 * k)],
               BONE['b'], BONE['d'], BONE['l'])
    a.blob([(cx - 56 * k, y - 30 * k), (cx + 56 * k, y - 30 * k), (cx + 46 * k, y + 50 * k), (cx, y + 80 * k, 1), (cx - 46 * k, y + 50 * k)], p['b'], p['d'], p['l'])
    for s in (-1, 1):
        a.blob(ell(cx + s * 24 * k, y + 2 * k, 9 * k, 7 * k, 10), FIRE['b'], FIRE['d'], FIRE['l'], ink=3)
    a.blob(ell(cx, y + 70 * k, 18 * k, 12 * k, 10), GOLD['b'], GOLD['d'], None, ink=3)


def war_machine(kind='magma'):
    if kind == 'magma':
        def nozzle(a, cx, y):   # the barrel ends in a bull's head, lava in its mouth
            bull_head(a, cx, y - 30, 0.9)
            a.blob(ell(cx, y + 40, 40, 26, 12), FIRE['b'], FIRE['d'], FIRE['l'])
            for i, (dx, dy) in enumerate(((-30, 76), (24, 84), (0, 100))):   # dripping magma
                a.blob(ell(cx + dx, y + dy, 12, 10, 10), FIRE['b'], FIRE['d'], FIRE['l'], ink=2)
        def draw():
            a = M.flame_cannon(BRONZE, CDWOOD, CDIRON, tank=CDIRON, nozzle=nozzle)()
            a.blob(ell(325, 400, 54, 54, 14), FIRE['b'], FIRE['d'], FIRE['l'])   # the furnace glowing through the boiler's mouth
            a.blob(ell(325, 400, 28, 28, 12), FIRE['l'], FIRE['b'], None, ink=0)
            return a
        return draw
    if kind == 'mortar':
        def deco(a, cx):   # bull heads on the mortar's flanks, chains over the bed
            for s in (-1, 1):
                bull_head(a, cx + s * 150, 450, 0.55)
            chain(a, [(cx - 170, 760), (cx, 720), (cx + 170, 760)], METAL, 8)
        return M.mortar(BRONZE, CDWOOD, CDIRON, band=GOLD, deco=deco, spikes=METAL, size=1.12)
    if kind == 'rocket':
        def nose(a, cx, y):   # a daemon's screaming face on the warhead
            a.blob([(cx - 44, y - 20), (cx + 44, y - 20), (cx + 36, y + 60), (cx, y + 110, 1), (cx - 36, y + 60)], BRONZE['b'], BRONZE['d'], BRONZE['l'])
            for s in (-1, 1):
                a.blob([(cx + s * 30, y - 10), (cx + s * 70, y - 50, 1), (cx + s * 44, y + 10)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
                a.blob(ell(cx + s * 16, y + 20, 8, 6, 10), FIRE['b'], FIRE['d'], None, ink=2)
            a.blob(ell(cx, y + 60, 16, 22, 10), '#1a0a06', '#000', None, ink=3)
        return M.rocket(CDIRON, BRONZE, RED, CDWOOD, nose=nose)
    # the hobgoblin bolt thrower: blackened wood, iron-shod spiked arms
    return M.bolt_thrower(CDWOOD, CDIRON, spikes=True)


def wolf_raider(kit='spear', look=0):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 92, 250)
        OGB.wolf(a, 200, 110, 1.0, pal('#5a4a3a', '#2e241a', '#8a7a68'))
        OGB.rider(a, OG.Gob(False, 0, [1.2, 1.0, 1.1][look % 3]), kit, True, None, 200, 360, 1.0)
        return a
    return draw


BIG = {
    'tow-cd-centaur': (bull_centaur('greataxe'), (50, 50), 1.6), 'tow-cd-centaur-shield': (bull_centaur('axe'), (50, 50), 1.6),
    'tow-cd-centaur-champion': (bull_centaur('axe', 'champion'), (50, 50), 1.6), 'tow-cd-centaur-standard': (bull_centaur('greataxe', 'standard'), (50, 50), 1.6),
    'tow-cd-centaur-musician': (bull_centaur('greataxe', 'musician'), (50, 50), 1.6),
    'tow-cd-fire-construct': (lambda: fire construct(), (40, 40), 1.6),
    'tow-cd-iron-daemon': (lambda: iron_daemon(), (50, 100), 1.3),
    'tow-cd-magma-cannon': (war_machine('magma'), (50, 75), 1.3), 'tow-cd-dreadquake-mortar': (war_machine('mortar'), (50, 75), 1.3),
    'tow-cd-deathshrieker': (war_machine('rocket'), (50, 75), 1.3), 'tow-cd-bolt-thrower': (war_machine('bolt'), (50, 75), 1.3),
    'tow-cd-wolf-raider': (wolf_raider('spear'), (25, 50), 1.6), 'tow-cd-wolf-raider-shortbows': (wolf_raider('bow'), (25, 50), 1.6),
}
BIGV = {'tow-cd-centaur': [bull_centaur('greataxe', None, 1)], 'tow-cd-wolf-raider': [wolf_raider('spear', i) for i in (1, 2)]}
for k, (fn, base, ov) in BIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))
    for j, vf in enumerate(BIGV.get(k, []), 1):
        SHEET2.add(f'{k}#v{j}', vf, base, ov, canvas(base, ov))


# ---------------------------------------------------------------- added 2026-11: units that had no picture
import tow_woc_big as WB  # noqa: E402


def devastators():
    """25 x 50 mm x 1.6 = 400 x 800: a crew of two, the gunner at the front with a long bronze bazuka, a loader behind with a shell."""
    a = Big(400, 800)
    a.shadow(200, 400, 150, 300)
    L = CDwarf('tall', IRON, BRONZE, 'curl'); L.nolegs = False
    lf = cd_figure(L, 'hand', False)()
    embed(a, lf, 200, 190, 200, 220, 0.95, drop_shadow=True)
    a.blob(ell(250, 250, 20, 30, 10), BRONZE['b'], BRONZE['d'], BRONZE['l'])   # the shell on the loader's shoulder
    G = CDwarf('masked', IRON, BRONZE, 'black')
    gf = Art(); gf.shadow()
    G.body(gf); blunderbuss(gf, G)
    gf.tube([(168, 300), (164, 440)], 22, BRONZE['b'], BRONZE['d'], BRONZE['l'])   # the bazuka's long barrel
    gf.blob(ell(164, 448, 34, 18), BRONZE['b'], BRONZE['d'], BRONZE['l']); gf.blob(ell(164, 452, 22, 9), '#0b0b0b', '#000', None, ink=3)
    G.top(gf)
    embed(a, gf, 200, 440, 200, 220, 0.95, drop_shadow=True)
    return a


def whirlwind():
    """50 x 100 mm x 1.3 = 650 x 1300: a black iron chariot with whirling blade-wheels, two bull centaurs in the traces."""
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 230, 520)
    a.tube([(cx, 470), (cx, 1000)], 20, CDWOOD['b'], CDWOOD['d'], CDWOOD['l'])

    def crew():
        B = CDwarf('tall', IRON, BRONZE, 'curl'); B.nolegs = True
        f = cd_figure(B, 'hand', False)()
        embed(a, f, cx, 330, 200, 220, 0.95, drop_shadow=True)
    OGB.car(a, cx, 170, 480, crew)
    for s in (-1, 1):   # the whirling blades on each wheel
        for k in range(6):
            t = math.radians(k * 60 + 15)
            a.blob([(cx + s * 196, 325), (cx + s * 196 + math.cos(t) * 120, 325 + math.sin(t) * 120, 1), (cx + s * 196 + math.cos(t + 0.35) * 40, 325 + math.sin(t + 0.35) * 40)],
                   METAL['b'], METAL['d'], METAL['l'], sharp=True, ink=3)
    for x in (cx - 110, cx + 110):
        embed(a, bull_centaur('greataxe', None, x < cx)(), x, 760, 400, 400, 0.62, drop_shadow=True)
    return a


def lammasu():
    """50 x 75 mm x 1.3 = 650 x 975: a winged bronze lion with a bearded dwarf's face, horned crown, a mace on its tail."""
    t = Big(650, 1083)
    cx = 325
    t.shadow(cx, 560, 230, 400)
    BR = pal('#b07a3a', '#5e3a12', '#e0a862')
    t.tube([(cx, 440), (cx + 30, 330), (cx - 10, 230), (cx + 20, 160)], 22, BR['b'], BR['d'], BR['l'], smoothc=True)
    t.blob(ell(cx + 20, 150, 40, 40, 12), IRON['b'], IRON['d'], IRON['l'])   # mace tail
    for k in range(6):
        a2 = math.radians(k * 60)
        t.blob([(cx + 20 + math.cos(a2) * 34, 150 + math.sin(a2) * 34), (cx + 20 + math.cos(a2) * 60, 150 + math.sin(a2) * 60, 1), (cx + 20 + math.cos(a2 + 0.5) * 34, 150 + math.sin(a2 + 0.5) * 34)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
    four_legs_ = WB.four_legs
    four_legs_(t, cx, BR, BONE)
    t.blob(ell(cx, 580, 110, 190, 16), BR['b'], BR['d'], BR['l'])
    WB.wings(t, cx, p=pal('#3a2a30', '#1a1216', '#6a5058'))
    t.tube([(cx, 740), (cx, 830)], 100, BR['b'], BR['d'], BR['l'])
    # the face: grey skin, a black forked beard, a horned bronze crown
    x, y = cx, 880
    t.blob([(x - 70, y + 10), (x - 80, y + 90), (x - 40, y + 160), (x, y + 190, 1), (x + 40, y + 160), (x + 80, y + 90), (x + 70, y + 10)], BEARD['black']['b'], BEARD['black']['d'], BEARD['black']['l'])
    t.blob(ell(x, y + 20, 62, 56, 14), DSKIN['b'], DSKIN['d'], DSKIN['l'])
    for s in (-1, 1):
        t.dot(x + s * 24, y + 30, 8, '#ff3b1f', ink=2)
        t.blob([(x + s * 40, y - 20), (x + s * 110, y - 60), (x + s * 130, y - 130, 1), (x + s * 90, y - 70), (x + s * 50, y)], BONE['b'], BONE['d'], BONE['l'])
    t.blob([(x - 64, y - 6), (x - 50, y - 50), (x, y - 66), (x + 50, y - 50), (x + 64, y - 6)], BRONZE['b'], BRONZE['d'], BRONZE['l'])
    a = Big(650, 975)
    a.shadow(cx, 490, 230, 380)
    embed(a, t, cx, 470, cx, 541, 0.84, drop_shadow=True)
    return a


def siege_tower():
    """50 x 100 mm x 1.3 = 650 x 1300: a wheeled blackened tower, an iron bull's-head ram and a drop-ramp in front, crew on the battlements."""
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 250, 540)
    for s in (-1, 1):
        for y in (330, 620, 900):
            a.blob([(cx + s * 196, y - 80), (cx + s * 250, y - 80), (cx + s * 250, y + 80), (cx + s * 196, y + 80)], CDWOOD['d'], '#1a0a04', CDWOOD['b'])
            a.blob(ell(cx + s * 236, y, 16, 16), BRONZE['b'], BRONZE['d'], None, ink=3)
    a.blob([(cx - 200, 150), (cx + 200, 150), (cx + 210, 1000), (cx - 210, 1000)], CDWOOD['b'], CDWOOD['d'], CDWOOD['l'])
    for y in range(190, 1000, 70):
        a.line([(cx - 196, y), (cx + 196, y)], 5, CDWOOD['d'])
    for y in (180, 500, 820, 990):   # iron bands
        a.line([(cx - 204, y), (cx + 204, y)], 18, CDIRON['b'])
    for x in range(cx - 190, cx + 200, 60):   # battlements
        a.blob([(x, 150), (x + 38, 150), (x + 38, 190), (x, 190)], CDIRON['b'], CDIRON['d'], CDIRON['l'], ink=3)
    a.blob([(cx - 150, 260), (cx + 150, 260), (cx + 150, 880), (cx - 150, 880)], CDWOOD['d'], '#1a0a04', None)   # the open fighting platform
    for i, (dx, y) in enumerate(((-80, 400), (80, 420), (0, 620))):
        B = CDwarf('masked' if i == 1 else 'tall', IRON, BRONZE, 'curl'); B.nolegs = True
        embed(a, cd_figure(B, 'blunderbuss' if i == 2 else 'hand', False)(), cx + dx, y, 200, 220, 0.8, drop_shadow=True)
    a.blob([(cx - 120, 1000), (cx + 120, 1000), (cx + 100, 1180), (cx - 100, 1180)], CDWOOD['b'], CDWOOD['d'], CDWOOD['l'])   # the ramp
    for y in (1040, 1090, 1140):
        a.line([(cx - 110, y), (cx + 110, y)], 8, CDIRON['b'])
    bull_head(a, cx, 1180, 1.1, CDIRON)
    return a


def kolossus():
    """75 x 50 mm x 1.3 = 975 x 650: a towering bull-headed iron idol, a furnace glowing in its belly, a bane mace in each fist."""
    a = Big(975, 650)
    cx = 487
    a.shadow(cx, 330, 400, 240)
    for s in (-1, 1):
        a.blob([(cx + s * 70, 380), (cx + s * 150, 380), (cx + s * 160, 600), (cx + s * 50, 600)], CDIRON['b'], CDIRON['d'], CDIRON['l'])
        a.blob(ell(cx + s * 106, 590, 70, 30, 12), BRONZE['b'], BRONZE['d'], BRONZE['l'])
    a.blob([(cx - 190, 150), (cx + 190, 150), (cx + 170, 420), (cx, 460, 1), (cx - 170, 420)], BLACKC['b'], BLACKC['d'], BLACKC['l'])
    for y in (220, 300, 380):
        a.line([(cx - 170, y), (cx + 170, y)], 14, BRONZE['b'])
    a.blob(ell(cx, 320, 70, 70, 14), FIRE['b'], FIRE['d'], FIRE['l'])
    a.blob(ell(cx, 320, 36, 36, 12), FIRE['l'], FIRE['b'], None, ink=0)
    for s in (-1, 1):
        arm(a, (cx + s * 210, 200), (cx + s * 340, 330), (cx + s * 330, 470), BLACKC, CDIRON, BRONZE, w=(84, 70, 56))
        a.blob(ell(cx + s * 220, 180, 70, 56, 12), BRONZE['b'], BRONZE['d'], BRONZE['l'])
        a.tube([(cx + s * 330, 440), (cx + s * 380, 520)], 24, WOOD['b'], WOOD['d'], WOOD['l'])
        a.blob(ell(cx + s * 386, 545, 60, 50, 14), IRON['b'], IRON['d'], IRON['l'])
        for k in range(6):
            t = math.radians(k * 60)
            a.blob([(cx + s * 386 + math.cos(t) * 44, 545 + math.sin(t) * 40), (cx + s * 386 + math.cos(t) * 78, 545 + math.sin(t) * 70, 1), (cx + s * 386 + math.cos(t + 0.5) * 44, 545 + math.sin(t + 0.5) * 40)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
    bull_head(a, cx, 110, 1.6, BRONZE)
    return a


NEWBIG = {
    'tow-cd-devastators': (lambda: devastators(), (25, 50), 1.6),
    'tow-cd-whirlwind': (lambda: whirlwind(), (50, 100), 1.3),
    'tow-cd-lammasu': (lambda: lammasu(), (50, 75), 1.3),
    'tow-cd-siege-tower': (lambda: siege_tower(), (50, 100), 1.3),
    'tow-cd-kolossus': (lambda: kolossus(), (75, 50), 1.3),
}
for k, (fn, base, ov) in NEWBIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))


def preview():
    EMP.SHEET, keep = SHEET, EMP.SHEET
    EMP.REGIMENTS, keep_r = [(['tow-cd-guard-champion', 'tow-cd-guard-standard', 'tow-cd-guard-musician'], 'tow-cd-guard'),
                             (['tow-cd-guard-champion', 'tow-cd-guard-standard', 'tow-cd-guard-musician'], 'tow-cd-guard-ranged'),
                             (['tow-cd-ironsworn-champion', 'tow-cd-ironsworn-standard', 'tow-cd-ironsworn-musician'], 'tow-cd-ironsworn'),
                             (['tow-cd-hobgoblin-champion', 'tow-cd-hobgoblin-standard', 'tow-cd-hobgoblin-musician'], 'tow-cd-hobgoblin')], EMP.REGIMENTS
    EMP.preview('Chaos Dwarfs tokens, round 1 (on foot) — PREVIEW, not in the game', 'tow-redraw-cd-kits.png',
                [('INFERNAL GUARD (axe + shield, hand, great, great + shield, Hailshot blunderbuss)', lambda k: 'guard' in k),
                 ('INFERNAL IRONSWORN', lambda k: 'ironsworn' in k), ('HOBGOBLINS', lambda k: 'hobgoblin' in k), ('CASTELLAN (3 kits), SORCERER', lambda k: True)])
    EMP.SHEET, EMP.REGIMENTS = keep, keep_r


# ---------------------------------------------------------------- into the game:
# python3 tools/art/tow_redraw.py write cd
import tow_token_lib as _TL  # noqa: E402
ALIAS = {}   # drawn key -> the manifest picture it replaces, where the names differ
globals().update(_TL.wire_army('cd', [S_ for S_ in (globals().get('SHEET'), globals().get('SHEET2')) if S_], ALIAS))



if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'svg':
        SHEET.write_svg()
    elif cmd == 'svgbig':
        SHEET2.write_svg()
    elif cmd == 'preview':
        preview()
    elif cmd == 'preview2':
        big_preview(SHEET2, "Chaos Dwarfs round 2 — Bull Centaurs, Fire Construct, Iron Daemon, Magma Cannon, Dreadquake Mortar, Deathshrieker, Bolt Thrower, Hobgoblin Wolf Raiders (PREVIEW)", 'tow-redraw-cd-big.png')
