# RATMEN as TOKENS — PREVIEW ONLY (not in the game; the approved pixel Ratmen in
# the game, tow_redraw_sk.py, are untouched). Ratmen on the shared figure: hunched, a long snout forward, round ears out to
# the sides, a pink tail behind, rusty armour, green hexstone.
#
#   python3 tools/art/tow_redraw_sk_token.py svg | svgbig ; tools/art/token-svg/shot.sh <dir> <h> ; preview | preview2
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, legs, torso, haft, sword, spear, chain, INK, GOLD, BRASS, RED,
                           METAL, WOOD, LEATH, FUR, BONE, IRON, RUST)
from tow_token_svg4 import belt, skull
from tow_token_lib import Sheet
from tow_humans import Human, BLACKC, STEEL, limb3
import tow_redraw_emp as EMP
from tow_redraw_emp import figure, big_preview
from tow_woc_big import Big, embed, fresh, four_legs

PX = 10
FURS = [pal('#7a5a3e', '#40301e', '#a8865e'), pal('#6a6058', '#383028', '#9a9088'), pal('#4a3a2e', '#221a12', '#7a6a5a'), pal('#b0aaa0', '#706a60', '#e0dad0')]
PINK = pal('#d8a0a0', '#9a6060', '#f4cccc')
WARP = pal('#7ae03a', '#3a8a10', '#d0ff9a')
ROBE = pal('#5a6a3a', '#2e3a1a', '#8a9a6a')


class Rat(Human):
    """helm: rust (a rusty iron cap) | hood | none | horns (a grey seer)."""
    def __init__(self, i=0, cloth=RUST, plate=None, helm='rust', robe=False, fur=None):
        f = fur or FURS[i % len(FURS)]
        super().__init__(cloth, LEATH, plate=plate, hat='none', skin=f, robe=robe)
        self.fur, self.helm = f, helm
        self.up = self.fore = self.hand = f
        self.gaunt = plate
        self.aw, self.fr = (32, 26, 20), 14
        self.shield_face, self.shield_rim = WOOD, RUST
        self.flag = (pal('#6a3a2a', '#361a10', '#9a6a5a'), None)

    def body(self, a):
        a.tube([(200, 214), (230, 140), (200, 80), (226, 30)], 12, PINK['b'], PINK['d'], PINK['l'], smoothc=True)   # the tail, behind
        if not self.nolegs and not self.robe:
            legs(a, (180, 266), (220, 266), self.fur, self.fur, hipL=(186, 236), hipR=(214, 236), w=24)
        if self.robe:
            a.blob([(140, 200), (260, 200), (270, 286), (200, 300), (130, 286)], self.main['b'], self.main['d'], self.main['l'])
        torso(a, 200, 212, 60, 50, self.main)
        if self.plate:
            a.blob([(156, 198), (244, 198), (236, 246), (200, 256, 1), (164, 246)], self.plate['b'], self.plate['d'], self.plate['l'])
        belt(a, 248, 54, LEATH, RUST)

    def top(self, a):
        for s in (-1, 1):
            a.blob(ell(200 + s * 54, 192, 22, 18), (self.plate or self.fur)['b'], (self.plate or self.fur)['d'], (self.plate or self.fur)['l'])
        x, y, r = 200, 190, 28
        for s in (-1, 1):   # round ears out to the sides
            a.blob(ell(x + s * r * 0.95, y - r * 0.2, r * 0.42, r * 0.4), self.fur['b'], self.fur['d'], None, ink=4)
            a.blob(ell(x + s * r * 0.95, y - r * 0.2, r * 0.24, r * 0.22), PINK['b'], PINK['d'], None, ink=0)
        a.blob([(x - r * 0.55, y + r * 0.1), (x + r * 0.55, y + r * 0.1), (x + r * 0.3, y + r * 1.2), (x, y + r * 1.55, 1), (x - r * 0.3, y + r * 1.2)], self.fur['b'], self.fur['d'], self.fur['l'])
        a.blob(ell(x, y + r * 1.5, r * 0.14, r * 0.1), PINK['d'], '#5a2a2a', None, ink=2)
        for s in (-1, 1):   # whiskers
            a.line([(x + s * r * 0.25, y + r * 1.25), (x + s * r * 0.9, y + r * 1.4)], 2, '#2a1a10')
            a.dot(x + s * r * 0.34, y + r * 0.5, 3.5, '#ff3b1f')
        a.blob(ell(x, y, r * 0.72, r * 0.66, 12), self.fur['b'], self.fur['d'], self.fur['l'])
        if self.helm == 'rust':
            a.blob(ell(x, y - r * 0.1, r * 0.76, r * 0.58, 12), RUST['b'], RUST['d'], RUST['l'], ink=4)
            a.line([(x, y - r * 0.6), (x, y + r * 0.3)], 4, RUST['d'])
        elif self.helm == 'hood':
            a.blob([(x - r, y + r * 0.3), (x - r * 0.9, y - r * 0.5), (x, y - r * 1.0), (x + r * 0.9, y - r * 0.5), (x + r, y + r * 0.3), (x, y + r * 0.1)], self.main['b'], self.main['d'], self.main['l'])
        elif self.helm == 'horns':
            for s in (-1, 1):
                a.tube([(x + s * r * 0.4, y - r * 0.3), (x + s * r * 1.1, y - r * 0.8), (x + s * r * 1.4, y - r * 0.1), (x + s * r * 1.1, y + r * 0.3)], 12, BONE['b'], BONE['d'], BONE['l'], smoothc=True)


def censer(a, B):
    """A plague censer swung low in both hands, green smoke trailing."""
    from tow_redraw_woc import flail_front
    from tow_humans import both_front
    both_front(a, B, lambda: flail_front(a))
    for i in range(5):
        a.blob(ell(330 + i * 6, 300 - i * 30, 22 - i * 2, 18 - i * 2), WARP['b'], WARP['d'], WARP['l'], ink=0)


def rfig(B, weapon, shield=False, role=None):
    if weapon == 'censer':
        def draw():
            a = Art(); a.shadow()
            B.body(a); censer(a, B); B.top(a)
            return a
        return draw
    if weapon == 'globe':
        def draw():
            a = Art(); a.shadow()
            B.body(a)
            limb3(a, B, (146, 196), (110, 240), (120, 286))
            a.blob(ell(120, 300, 24, 24), WARP['b'], WARP['d'], WARP['l'])
            fist(a, (120, 286), B.fr, B.hand, (0, 1))
            limb3(a, B, (254, 196), (290, 240), (276, 282))
            fist(a, (276, 282), B.fr, B.hand, (0, 1))
            B.top(a)
            a.blob(ell(200, 214, 30, 24), pal('#c8c8b8', '#888878', '#ffffff')['b'], '#888878', None, ink=4)   # the mask
            return a
        return draw
    return figure(B, weapon, shield, role)


SHEET = Sheet(os.path.join(HERE, 'token-sk'))
SHEET2 = Sheet(os.path.join(HERE, 'token-sk-big'))
CLAN = [Rat(0), Rat(1), Rat(2), Rat(0, helm='none')]
STORM = [Rat(2, cloth=BLACKC, plate=IRON, helm='rust'), Rat(1, cloth=BLACKC, plate=IRON, helm='rust')]
SLAVE = [Rat(1, cloth=pal('#7a6a4e', '#463a28', '#a8987a'), helm='none'), Rat(0, cloth=pal('#7a6a4e', '#463a28', '#a8987a'), helm='none')]
MONK = [Rat(0, cloth=ROBE, helm='hood', robe=True), Rat(2, cloth=ROBE, helm='hood', robe=True), Rat(1, cloth=ROBE, helm='hood', robe=True)]
RUNNER = [Rat(2, cloth=BLACKC, helm='hood'), Rat(1, cloth=BLACKC, helm='hood')]


def fam(base, looks, kits):
    for weapon, sh, suf in kits:
        k = base + suf
        SHEET.add(k, rfig(looks[0], weapon, sh), (25, 25))
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', rfig(L, weapon, sh), (25, 25))


fam('tow-sk-rat-warrior', CLAN, [('sword', 1, '-shield'), ('spear', 1, '-spear-shield'), ('sword', 0, ''), ('spear', 0, '-spear')])
fam('tow-sk-elite-ratmen', STORM, [('halberd', 0, ''), ('halberd', 1, '-halberd-shield')])
fam('tow-sk-slave', SLAVE, [('sword', 0, ''), ('pistols', 0, '-ranged')])
fam('tow-sk-plague-monk', MONK, [('knives', 0, '')])
fam('tow-sk-censer', MONK[:2], [('censer', 0, '')])
fam('tow-sk-runner', RUNNER, [('knives', 0, ''), ('pistols', 0, '-ranged')])
fam('tow-sk-bomb-thrower', [Rat(1, cloth=ROBE, helm='rust')], [('globe', 0, '')])
for base, looks, w in (('tow-sk-rat-warrior', CLAN, 'spear'), ('tow-sk-elite-ratmen', STORM, 'halberd'), ('tow-sk-plague-monk', MONK, 'knives')):
    for role in ('champion', 'standard', 'musician'):
        SHEET.add(f'{base}-{role}', figure(looks[0], 'sword' if role == 'champion' else w, role == 'champion', role), (25, 25))
LORD = Rat(3, cloth=pal('#6a1a1a', '#360a0a', '#9a4a4a'), plate=IRON, helm='rust')
for weapon, sh, suf in (('sword', 1, ''), ('great', 0, '-great'), ('halberd', 0, '-halberd'), ('paired', 0, '-paired'), ('sword', 0, '-hand')):
    SHEET.add('tow-sk-warlord' + suf, figure(LORD, weapon, sh), (25, 25))
SHEET.add('tow-sk-grey-seer', figure(Rat(3, cloth=pal('#5a5a5a', '#2a2a2a', '#8a8a8a'), helm='horns', robe=True), 'staff'), (25, 25))
SHEET.add('tow-sk-engineer', figure(Rat(1, cloth=ROBE, helm='rust'), 'handgun'), (25, 25))
SHEET.add('tow-sk-assassin', figure(Rat(2, cloth=BLACKC, helm='hood'), 'knives'), (25, 25))
SHEET.add('tow-sk-plague-priest', figure(Rat(0, cloth=ROBE, helm='hood', robe=True), 'paired'), (25, 25))


def swarm():
    a = Big(640, 640)
    a.shadow(320, 330, 230, 210)
    for i in range(11):
        ang = math.radians(i * 33)
        cx, cy = 320 + math.cos(ang) * (60 + (i % 3) * 50), 330 + math.sin(ang) * (50 + (i % 3) * 45)
        F = FURS[i % 4]
        a.tube([(cx, cy - 20), (cx + 20, cy - 60)], 5, PINK['b'], PINK['d'])
        a.blob(ell(cx, cy, 22, 30, 10), F['b'], F['d'], F['l'])
        a.blob([(cx - 10, cy + 20), (cx + 10, cy + 20), (cx, cy + 44, 1)], F['b'], F['d'], None, ink=3)
        a.dot(cx - 6, cy + 18, 3, '#ff3b1f'); a.dot(cx + 6, cy + 18, 3, '#ff3b1f')
    return a


def giant_rat():
    a = Art(); a.shadow(200, 220, 100, 150)
    F = FURS[1]
    a.tube([(200, 140), (230, 80), (210, 30)], 12, PINK['b'], PINK['d'], PINK['l'], smoothc=True)
    for hip, paw in (((170, 170), (140, 130)), ((230, 170), (260, 130)), ((170, 280), (140, 320)), ((230, 280), (260, 320))):
        limb(a, hip, paw, 26, 18, F)
    a.blob(ell(200, 230, 54, 90, 14), F['b'], F['d'], F['l'])
    a.blob([(176, 300), (224, 300), (210, 360), (200, 380, 1), (190, 360)], F['b'], F['d'], F['l'])
    for s in (-1, 1):
        a.blob(ell(200 + s * 26, 296, 14, 12), F['b'], F['d'], None, ink=3)
        a.dot(200 + s * 10, 330, 4, '#ff3b1f')
    return a


SHEET.add('tow-sk-rat-swarm', lambda: swarm(), (40, 40), 1.6, (640, 640))
SHEET.add('tow-sk-giant-rat', lambda: giant_rat(), (25, 25))


# ---------------------------------------------------------------- big (10 px per mm)
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def rat_ogre():
    a = Big(640, 640)
    a.shadow(320, 340, 230, 210)
    B = Rat(0, cloth=pal('#8a6a5a', '#4a3226', '#b89a88'), helm='none', fur=pal('#8a6a5a', '#4a3226', '#b89a88'))
    B.aw, B.fr = (46, 38, 30), 20
    f = figure(B, 'paired', False)()
    embed(a, f, 320, 330, 200, 220, 1.6, drop_shadow=True)
    for x, y in ((280, 300), (360, 320)):   # hexstone stitched into the flesh
        a.blob(ell(x, y, 14, 12), WARP['b'], WARP['d'], WARP['l'], ink=3)
    return a


def team(kind='ratling'):
    """A two-rat weapon team, 25 x 50 mm: a gunner and a loader with a ratling gun, or a long rifle pair."""
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 120, 300)
        for x0, y0, i in ((140, 300, 0), (260, 320, 2)):
            f = figure(Rat(i), 'sword', False)()
            embed(a, f, x0, y0, 200, 220, 0.9, drop_shadow=True)
        if kind == 'ratling':
            for dx in (-14, 0, 14):
                a.tube([(200 + dx, 300), (200 + dx, 620)], 14, IRON['b'], IRON['d'], IRON['l'])
            a.blob(ell(200, 340, 50, 40), BRASS['b'], BRASS['d'], BRASS['l'])
            a.blob(ell(150, 280, 34, 34), WARP['b'], WARP['d'], WARP['l'])
        else:
            a.tube([(200, 260), (200, 720)], 14, WOOD['b'], WOOD['d'], WOOD['l'])
            a.tube([(200, 500), (200, 740)], 9, IRON['b'], IRON['d'], IRON['l'])
            a.blob(ell(200, 300, 60, 40), WOOD['l'], WOOD['d'], WOOD['b'])   # the pavise
        return a
    return draw


def death wheel():
    a = Big(650, 975)
    cx = 325
    a.shadow(cx, 490, 260, 380)
    a.blob(ell(cx, 490, 250, 400, 18), WOOD['d'], '#2a1a0a', WOOD['b'])   # the great wheel, seen from above as a long band
    a.blob(ell(cx, 490, 200, 360, 18), IRON['b'], IRON['d'], IRON['l'])
    for y in range(160, 840, 60):
        a.line([(cx - 190, y), (cx + 190, y)], 8, WOOD['b'])
    a.blob(ell(cx, 490, 90, 90), BRASS['b'], BRASS['d'], BRASS['l'])
    a.blob(ell(cx, 490, 50, 50), WARP['b'], WARP['d'], WARP['l'])
    for i in range(4):   # warp lightning crackling
        t = math.radians(i * 90 + 30)
        a.line([(cx + math.cos(t) * 60, 490 + math.sin(t) * 60), (cx + math.cos(t) * 140, 490 + math.sin(t) * 110), (cx + math.cos(t + 0.3) * 200, 490 + math.sin(t + 0.3) * 160)],
               6, WARP['l'])
    return a


def wl_cannon(kind='warp'):
    def draw():
        a = Big(650, 975)
        cx = 325
        a.shadow(cx, 500, 220, 380)
        from tow_emp_big import wheel_pair
        a.tube([(cx, 200), (cx, 540)], 50, WOOD['b'], WOOD['d'], WOOD['l'])
        wheel_pair(a, cx, 560, 150, 84)
        if kind == 'warp':
            a.blob([(cx - 70, 380), (cx + 70, 380), (cx + 50, 860), (cx - 50, 860)], BRASS['b'], BRASS['d'], BRASS['l'])
            for y in (440, 560, 680, 800):
                a.raw(f'<ellipse cx="{cx}" cy="{y}" rx="80" ry="22" fill="none" stroke="#3a8a10" stroke-width="10"/>')
            a.blob(ell(cx, 870, 46, 26), WARP['b'], WARP['d'], WARP['l'])
        else:   # the plague: a catapult, a bucket of plague at the back
            a.tube([(cx, 300), (cx, 860)], 34, WOOD['b'], WOOD['d'], WOOD['l'])
            a.blob(ell(cx, 300, 80, 70), WOOD['d'], '#2a1a0a', WOOD['b'])
            a.blob(ell(cx, 296, 56, 48), WARP['b'], WARP['d'], WARP['l'])
            for s in (-1, 1):
                a.tube([(cx + s * 200, 400), (cx + s * 200, 900)], 30, WOOD['b'], WOOD['d'], WOOD['l'])
        return a
    return draw


BIG = {'tow-sk-rat-ogre': (lambda: rat_ogre(), (40, 40), 1.6), 'tow-sk-team-ratling-gun': (team('ratling'), (25, 50), 1.6),
       'tow-sk-team-long-rifle': (team('long-rifle'), (25, 50), 1.6), 'tow-sk-death-wheel': (lambda: death wheel(), (50, 75), 1.3),
       'tow-sk-warp-lightning-cannon': (wl_cannon('warp'), (50, 75), 1.3), 'tow-sk-plague': (wl_cannon('plague'), (50, 75), 1.3)}
for k, (fn, base, ov) in BIG.items():
    SHEET2.add(k, fn, base, ov, canvas(base, ov))


def preview():
    EMP.SHEET, keep = SHEET, EMP.SHEET
    CMD = lambda p: [f'tow-sk-{p}-champion', f'tow-sk-{p}-standard', f'tow-sk-{p}-musician']
    EMP.REGIMENTS, keep_r = [(CMD('rat-warrior'), 'tow-sk-rat-warrior-spear-shield'), (CMD('elite-ratmen'), 'tow-sk-elite-ratmen'), (CMD('plague-monk'), 'tow-sk-plague-monk')], EMP.REGIMENTS
    EMP.preview('Ratmen tokens, round 1 (on foot) — PREVIEW (the pixel Ratmen stay in the game)', 'tow-redraw-sk-kits.png',
                [('RAT WARRIORS', lambda k: 'rat-warrior' in k), ('ELITE RATMEN, SLAVES', lambda k: 'elite-ratmen' in k or 'slave' in k),
                 ('PLAGUE MONKS, CENSER BEARERS', lambda k: 'plague-monk' in k or 'censer' in k), ('RUNNERS, BOMB THROWERS, SWARMS, GIANT RATS', lambda k: any(x in k for x in ('runner', 'bomb-thrower', 'swarm', 'giant'))),
                 ('WARLORD (5 kits), GREY SEER, WARLOCK ENGINEER, ASSASSIN, PLAGUE PRIEST', lambda k: True)])
    EMP.SHEET, EMP.REGIMENTS = keep, keep_r


# --- NEW ART (no-picture units): Hexvolt Scourger, Storm Brute ---
def scourger():
    a = Big(480, 960)
    a.shadow(240, 480, 130, 330)
    for x0, y0, i in ((170, 330, 0), (300, 360, 2)):
        embed(a, figure(Rat(i), 'sword', False)(), x0, y0, 200, 220, 1.05, drop_shadow=True)
    for dx in (-24, 24):   # two long hexvolt barrels, the warp-battery behind
        a.tube([(240 + dx, 380), (240 + dx, 800)], 22, BRASS['b'], BRASS['d'], BRASS['l'])
        a.blob(ell(240 + dx, 806, 18, 12), WARP['b'], WARP['d'], WARP['l'], ink=3)
    a.blob(ell(240, 280, 80, 56), IRON['b'], IRON['d'], IRON['l'])
    a.blob(ell(240, 280, 44, 30), WARP['b'], WARP['d'], WARP['l'])
    for i in range(3):
        a.line([(240 + (i - 1) * 40, 330), (250 + (i - 1) * 50, 450), (230 + (i - 1) * 60, 560)], 5, WARP['l'])
    return a


def storm brute():
    a = Big(800, 800)
    a.shadow(400, 420, 290, 300)
    B = Rat(0, cloth=pal('#8a6a5a', '#4a3226', '#b89a88'), helm='none', fur=pal('#8a6a5a', '#4a3226', '#b89a88'))
    B.aw, B.fr = (50, 42, 34), 22
    embed(a, figure(B, 'paired', False)(), 400, 400, 200, 220, 2.2, drop_shadow=True)
    for s in (-1, 1):   # a warp-lightning cannon in place of each fist
        a.tube([(400 + s * 190, 470), (400 + s * 200, 700)], 56, IRON['b'], IRON['d'], IRON['l'])
        a.blob(ell(400 + s * 200, 706, 34, 22), WARP['b'], WARP['d'], WARP['l'], ink=4)
    a.blob(ell(400, 360, 40, 36), WARP['b'], WARP['d'], WARP['l'], ink=4)
    return a


SHEET2.add('tow-sk-hexvolt-scourger', lambda: scourger(), (25, 50), 1.6, canvas((25, 50), 1.6))
SHEET2.add('tow-sk-storm-brute', lambda: storm brute(), (50, 50), 1.6, canvas((50, 50), 1.6))


# ---------------------------------------------------------------- into the game:
# python3 tools/art/tow_redraw.py write sk
import tow_token_lib as _TL  # noqa: E402
ALIAS = {'tow-sk-plague-monk': 'tow-sk-monk', 'tow-sk-plague-monk-champion': 'tow-sk-monk-champion', 'tow-sk-plague-monk-standard': 'tow-sk-monk-standard',
         'tow-sk-plague-monk-musician': 'tow-sk-monk-musician', 'tow-sk-rat-ogre': 'tow-sk-ogre', 'tow-sk-giant-rat': 'tow-sk-rat', 'tow-sk-grey-seer': 'tow-sk-seer'}   # drawn key -> the manifest picture it replaces, where the names differ
globals().update(_TL.wire_army('sk', [S_ for S_ in (globals().get('SHEET'), globals().get('SHEET2')) if S_], ALIAS))



if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'svg':
        SHEET.write_svg()
    elif cmd == 'svgbig':
        SHEET2.write_svg()
    elif cmd == 'preview':
        preview()
    elif cmd == 'preview2':
        big_preview(SHEET2, 'Ratmen round 2 — Rat Ogre, Ratling Gun and Long Rifle teams, Death Wheel, Warp Lightning Cannon, Plague (PREVIEW)', 'tow-redraw-sk-big.png')
