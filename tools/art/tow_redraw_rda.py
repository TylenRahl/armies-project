# PICTURES REDRAWN ON THE BASE THE GAME FIELDS THEM ON, prefix rda (armies Albion to Estalia). Each picture here was drawn
# for one base shape and fielded on another (scratch list redraw-a.txt, from stretch-wap.mjs): the board keeps a picture's
# proportions, so the painted base and the figure did not match the footprint. Every one is the SAME art re-laid on the
# fielded canvas, imported from the module that drew it:
#   Albion (tow_redraw_alb: the stone thrower on 20 x 20, the Chieftain on Shieldbearers on 20 x 40), Araby (tow_redraw_ara: the
#   Pegasus Guard and the Emir's Radiant Pegasus on 40 x 40, the Qamar Sandglass on a wagon on 50 x 75), Beastmen (Great Boar on
#   50 x 50), Knightland (Pegasus Knights on 40 x 40), Chaos Dwarfs (bolt thrower and Lammasu on 50 x 50, the siege tower on
#   50 x 75, the magma cannon on 50 x 100), Daemons (Bloodcrushers, Pox Riders on Plague Toads, Fiends, the four Greater
#   Daemons, Daemon Scribes, U'zhul on War Beast Steed on 50 x 50; a Gaunt Summoner's Disc on 40 x 40; the Infernal
#   Enrapturess on 25 x 50; the Daemon Engine on 150 x 100), Dark Elves (Medusa on 40 x 40, a Dreadlord's Black Dragon on
#   50 x 50), Dogs of War (the Giant on 50 x 50), Dwarfs (bolt thrower, cannon, organ gun on 50 x 50), the Empire (Hunting
#   Hounds on 25 x 25, Emperor on a Griffon on 50 x 50), Estalia (War Dogs on 25 x 25).
# War machines on a shorter base are SHORTENED, not shrunk: tow_machines' drawing is replayed into a YBig, a canvas that maps
# every y through a piecewise-linear squeeze (the trail most, the gun least) while ellipses keep their size.
# Wrong pictures fixed on the way: Pox Riders showed a Plague Drone (they ride Plague Toads), Fiends showed a Seeker (a rider
# on a steed), Daemon Scribes showed a single pink horror on an old pixel disc.
#
#   python3 tools/art/tow_redraw_rda.py svg ; tools/art/token-svg/shot.sh tools/art/token-rda <h>
#   python3 tools/art/tow_redraw.py write rda
import math
import os
import sys
from contextlib import contextmanager

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import Art, pal, ell, limb, fist, haft, unit, add, V, perp, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, BONE, IRON
from tow_token_lib import Sheet
from tow_woc_big import Big, embed, fresh
import tow_woc_big as WB
import tow_machines as M
import tow_og_big as OGB
import tow_emp_big as EB
import tow_redraw_alb as ALB
import tow_redraw_ara as ARA
import tow_redraw_brt as BRT
import tow_redraw_bre as BRE
import tow_redraw_cd as CD
import tow_redraw_dc as DC
import tow_redraw_dae as DAE
import tow_redraw_de as DE
import tow_redraw_dw_token as DWT
import tow_redraw_imp as IMP
import tow_redraw_mnt as MNT
import tow_redraw_est as ES

SHEET = Sheet(os.path.join(HERE, 'token-rda'))


def canvas(base, ov):
    return round(base[0] * ov * 10), round(base[1] * ov * 10)


def add_big(key, fn, base, ov, size=None, vs=()):
    SHEET.add(key, fn, base, ov, size or canvas(base, ov))
    for j, v in enumerate(vs, 1):
        SHEET.add(f'{key}#v{j}', v, base, ov, size or canvas(base, ov))


@contextmanager
def swap(mod, **kw):
    old = {k: getattr(mod, k) for k in kw}
    for k, v in kw.items():
        setattr(mod, k, v)
    try:
        yield
    finally:
        for k, v in old.items():
            setattr(mod, k, v)


# ================================================================ shortening a machine: YBig
def piecewise(pts):
    """y -> Y through breakpoints [(y0, Y0), (y1, Y1), ...], extended past the ends; and its slope at y"""
    def seg(y):
        for (a, A), (b, B) in zip(pts, pts[1:]):
            if y <= b:
                return a, A, b, B
        return pts[-2][0], pts[-2][1], pts[-1][0], pts[-1][1]
    def f(y):
        a, A, b, B = seg(y)
        return A + (y - a) * (B - A) / (b - a)
    def s(y):
        a, A, b, B = seg(y)
        return (B - A) / (b - a)
    return f, s


class YBig(Big):
    """a canvas that maps every y it is given through f (the drawing code stays the 650 x 975 machine's)"""
    def __init__(self, w, h, f, s):
        super().__init__(w, h)
        self.f, self.s = f, s

    def _p(self, pts):
        return [(p[0], self.f(p[1]), *p[2:]) for p in pts]

    def blob(self, pts, *a, **k):
        super().blob(self._p(pts), *a, **k)

    def flat(self, pts, *a, **k):
        super().flat(self._p(pts), *a, **k)

    def line(self, pts, *a, **k):
        super().line(self._p(pts), *a, **k)

    def dot(self, x, y, r, col, ink=0):
        super().dot(x, self.f(y), r, col, ink)

    def shadow(self, cx=200, cy=222, rx=128, ry=104):
        super().shadow(cx, self.f(cy), rx, ry * self.s(cy))


def reshaped(fn, h, pts, mods=(M,)):
    """draw machine fn (a tow_machines draw(), 650 wide) onto a 650 x h canvas with y mapped through pts"""
    f, s = piecewise(pts)

    def draw():
        keep = [(m, m.Big, m.ell) for m in mods]
        for m in mods:
            m.Big = lambda w, hh: YBig(w, h, f, s)
            m.ell = lambda cx, cy, rx, ry, *a, **k: ell(cx, cy, rx, ry / s(cy), *a, **k)   # (YBig squeezes it back to round)
        try:
            return fn()
        finally:
            for m, b, e in keep:
                m.Big, m.ell = b, e
    return draw


SHORT = [(100, 70), (430, 218), (960, 615)]   # 50 x 75 -> 50 x 50: the trail squeezed most, the gun least


# ================================================================ ALBION
def alb_stone_thrower():
    """20 x 20 (the stone thrower's own base in WAP): the catapult shortened, then set on a 450 canvas (overhang 1.8)"""
    sq = reshaped(M.stone_thrower(wood=pal('#7a5a3a', '#3e2a14', '#aa8a62'), metal=IRON, runes=False), 650, [(150, 70), (965, 600)])()
    a = Big(450, 450)
    a.shadow(225, 230, 175, 175)
    embed(a, sq, 225, 225, 325, 335, 0.69, drop_shadow=True)
    return a


add_big('tow-rda-alb-stone-thrower', alb_stone_thrower, (20, 20), 1.8, (450, 450))


def alb_shieldbearers():
    """20 x 40: the Chieftain on the great round shield, two bearers in front and two behind"""
    a = Big(400, 800)
    cx, cy = 200, 400
    a.shadow(cx, cy, 170, 330)
    for k, (x, y) in enumerate(((128, 236), (272, 236), (128, 566), (272, 566))):
        I_ = ALB.I
        I_.rider_big(a, ALB.A_(k, kind='bare', ahat='none'), 'sword', x, y, 0.58)
    m, s = ALB.TARTS[0]
    a.blob(ell(cx, cy, 140, 140, 24), ALB.BRONZ['b'], ALB.BRONZ['d'], ALB.BRONZ['l'], ink=4)
    a.blob(ell(cx, cy, 116, 116, 24), m['b'], m['d'], m['l'], ink=3)
    for k in range(6):
        t = math.radians(k * 60)
        a.line([(cx + 38 * math.cos(t), cy + 38 * math.sin(t)), (cx + 110 * math.cos(t), cy + 110 * math.sin(t))], 6, s['b'])
    ALB.I.rider_big(a, ALB.LORD, 'sword', cx, cy + 12, 0.86, 'champion')
    return a


add_big('tow-rda-alb-shieldbearers', alb_shieldbearers, (20, 40), 1.6, (400, 800))


# ================================================================ ARABY: Radiant Pegasi on 40 x 40, the Sandglass on 50 x 75
def ara_rider(look, weapon, shield, role):
    def r(a, cx, cy, k):
        look.nolegs = True
        f = ARA.kfigure(look, weapon, shield, role)()
        look.nolegs = False
        embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)
        if weapon == 'spear':   # the lance, shorter than on the long base so it stays inside the square
            q = k / 0.74
            a.tube([(cx - 82 * q, cy - 80 * q), (cx - 100 * q, cy + 230 * q)], 9, WOOD['b'], WOOD['d'], WOOD['l'])
            tip = (cx - 100 * q, cy + 230 * q)
            a.blob([(tip[0] - 8, tip[1] - 10), (tip[0], tip[1] + 32, 1), (tip[0] + 8, tip[1] - 10)], ARA.STEEL['b'], ARA.STEEL['d'], ARA.STEEL['l'], sharp=True, ink=3)
    return r


def ara_pegasus(weapon='spear', role=None, look=None, shield=True, i=0):
    c = ARA.JEWEL[i % 6]
    return BRE.pegasus(ara_rider(look, weapon, shield, role), 640, coat=ARA.PEG, wing=ARA.WING_W, cloth=(c, GOLD), chanfron=GOLD, rider_k=0.74)


P40 = (40, 40)
for suf, w, sh in [('', 'spear', True), ('-spear-shield', 'spear', True), ('-ranged-shield', 'longbow', True), ('-shield', 'sword', True)]:
    add_big('tow-rda-ara-pegasus-guard' + suf, ara_pegasus(w, None, ARA.pgl(0), sh), P40, 1.6, vs=[ara_pegasus(w, None, ARA.pgl(i), sh, i) for i in range(1, 4)])
add_big('tow-rda-ara-pegasus-guard-champion', ara_pegasus('spear', 'champion', ARA.pgl(5), False, 1), P40, 1.6)
add_big('tow-rda-ara-pegasus-guard-standard', ara_pegasus('spear', 'standard', ARA.pgl(6), False, 2), P40, 1.6)
add_big('tow-rda-ara-pegasus-guard-musician', ara_pegasus('spear', 'musician', ARA.pgl(7), False, 3), P40, 1.6)
add_big('tow-rda-ara-pegasus-champion', ara_pegasus('spear', 'champion', ARA.EMIR, True), P40, 1.6)


def ara_sandglass():
    """50 x 75: the Qamar Sandglass on its wagon, four wheels and a draught pole"""
    a = Big(650, 975)
    cx = 325
    a.shadow(cx, 490, 250, 400)
    wd, ir = WOOD, IRON
    for y in (250, 730):
        for s in (-1, 1):
            M.spoked_wheel(a, cx + s * 236, y, 92, 36, wd, ir, GOLD)
        a.tube([(cx - 236, y), (cx + 236, y)], 20, ir['b'], ir['d'], ir['l'])
    a.tube([(cx, 800), (cx, 940)], 22, wd['b'], wd['d'], wd['l'])   # the draught pole and its yoke bar
    a.tube([(cx - 90, 930), (cx + 90, 930)], 16, wd['b'], wd['d'], wd['l'])
    a.blob([(cx - 210, 140), (cx + 210, 140), (cx + 214, 840), (cx - 214, 840)], wd['b'], wd['d'], wd['l'], sharp=True)
    for y in range(180, 840, 60):
        a.line([(cx - 206, y), (cx + 206, y)], 4, wd['d'])
    for y in (150, 830):
        a.line([(cx - 212, y), (cx + 212, y)], 12, ARA.CRIM['b'])
    g = ARA.sandglass()
    embed(a, g, cx, 490, 325, 325, 0.88, drop_shadow=True)
    return a


add_big('tow-rda-ara-qamar-sandglass', ara_sandglass, (50, 75), 1.3)


# ================================================================ BEASTMEN: the Great Boar on 50 x 50
def embed2(a, other, cx, cy, ocx, ocy, kx, ky):
    import re
    body = re.sub(r'<ellipse [^>]*fill="#9a9a9a"/>', '', ''.join(other.el), count=1)
    a.raw(f'<g transform="translate({cx},{cy}) scale({kx},{ky}) translate({-ocx},{-ocy})">' + body + '</g>')


def great boar():
    """bm's great boar (og's boar at 1.5 with bony spurs) widened and shortened to fill the square"""
    o = Big(800, 1200)
    OGB.boar(o, 400, 260, 1.5, pal('#4a3428', '#22160e', '#7a5e4a'))
    for x0, y0 in ((340, 480), (460, 520), (400, 400)):
        o.blob([(x0 - 14, y0), (x0, y0 - 46, 1), (x0 + 14, y0)], BONE['b'], BONE['d'], None, sharp=True, ink=4)
    a = Big(800, 800)
    a.shadow(400, 410, 260, 320)
    embed2(a, o, 400, 404, 400, 730, 1.12, 0.78)
    return a


add_big('tow-rda-bm-great-boar', great boar, (50, 50), 1.6)


# ================================================================ KNIGHTLAND: Pegasus Knights on 40 x 40
def brt_peg_knight(role=None, i=5):
    K = BRT.Knight(i, plate=BRT.STEEL)
    m, s = K.heraldry

    def rider(a, cx, cy, k):
        BRT.on_horse(a, K, 'spear' if role == 'musician' else 'sword', True, role, cx, cy, k)
        if role != 'musician':
            BRE.lance(a, cx, cy, k, m, s, length=300, up=90)
    return BRE.pegasus(rider, 640, coat=BRT.WHITE if i % 2 == 0 else BRT.BAY, wing=BRE.PEGW, cloth=(m, s), chanfron=BRT.STEEL, rider_k=0.82)


add_big('tow-rda-brt-pegasus-knight', brt_peg_knight(None, 5), P40, 1.6)
for r_ in ('champion', 'standard', 'musician'):
    add_big(f'tow-rda-brt-pegasus-knight-{r_}', brt_peg_knight(r_, 4), P40, 1.6)


# ================================================================ CHAOS DWARFS
add_big('tow-rda-cd-bolt-thrower', reshaped(CD.war_machine('bolt'), 650, SHORT), (50, 50), 1.3)
# the magma cannon on 50 x 100: the trail and the barrel drawn out, the wheels and the boiler kept round
add_big('tow-rda-cd-magma-cannon', reshaped(CD.war_machine('magma'), 1300, [(100, 110), (250, 365), (1000, 1265)], (M, CD)), (50, 100), 1.3)


def siege_tower():
    """50 x 75: cd's tower three quarters as tall, the same crew on its platform"""
    a = Big(650, 975)
    cx = 325
    Y = lambda v: v * 0.75
    CDW, CDI, BRZ = CD.CDWOOD, CD.CDIRON, CD.BRONZE
    a.shadow(cx, Y(650), 250, 410)
    for s in (-1, 1):
        for y in (330, 620, 900):
            a.blob([(cx + s * 196, Y(y) - 66), (cx + s * 250, Y(y) - 66), (cx + s * 250, Y(y) + 66), (cx + s * 196, Y(y) + 66)], CDW['d'], '#1a0a04', CDW['b'])
            a.blob(ell(cx + s * 236, Y(y), 16, 16), BRZ['b'], BRZ['d'], None, ink=3)
    a.blob([(cx - 200, Y(150)), (cx + 200, Y(150)), (cx + 210, Y(1000)), (cx - 210, Y(1000))], CDW['b'], CDW['d'], CDW['l'])
    for y in range(190, 1000, 70):
        a.line([(cx - 196, Y(y)), (cx + 196, Y(y))], 5, CDW['d'])
    for y in (180, 500, 820, 990):
        a.line([(cx - 204, Y(y)), (cx + 204, Y(y))], 16, CDI['b'])
    for x in range(cx - 190, cx + 200, 60):
        a.blob([(x, Y(150)), (x + 38, Y(150)), (x + 38, Y(150) + 34), (x, Y(150) + 34)], CDI['b'], CDI['d'], CDI['l'], ink=3)
    a.blob([(cx - 150, Y(260)), (cx + 150, Y(260)), (cx + 150, Y(880)), (cx - 150, Y(880))], CDW['d'], '#1a0a04', None)
    for i, (dx, y) in enumerate(((-80, 390), (80, 410), (0, 620))):
        B = CD.CDwarf('masked' if i == 1 else 'tall', IRON, BRZ, 'curl'); B.nolegs = True
        embed(a, CD.cd_figure(B, 'blunderbuss' if i == 2 else 'hand', False)(), cx + dx, Y(y), 200, 220, 0.74, drop_shadow=True)
    a.blob([(cx - 120, Y(1000)), (cx + 120, Y(1000)), (cx + 100, Y(1150)), (cx - 100, Y(1150))], CDW['b'], CDW['d'], CDW['l'])
    for y in (1035, 1075, 1115):
        a.line([(cx - 110, Y(y)), (cx + 110, Y(y))], 8, CDI['b'])
    CD.bull_head(a, cx, Y(1150), 0.95, CDI)
    return a


add_big('tow-rda-cd-siege-tower', siege_tower, (50, 75), 1.3)


def lammasu():
    """50 x 50: cd's lammasu (650 x 1083 frame) set at 0.72 into 800 x 800, the mace tail swung out to the side"""
    t = Big(650, 1083)
    cx = 325
    BR = pal('#b07a3a', '#5e3a12', '#e0a862')
    t.tube([(cx, 440), (cx + 30, 340), (cx - 10, 280), (cx - 80, 250)], 22, BR['b'], BR['d'], BR['l'], smoothc=True)   # the tail curled short
    mx, my = cx - 104, 248
    t.blob(ell(mx, my, 40, 40, 12), IRON['b'], IRON['d'], IRON['l'])
    for k in range(6):
        a2 = math.radians(k * 60)
        t.blob([(mx + math.cos(a2) * 34, my + math.sin(a2) * 34), (mx + math.cos(a2) * 60, my + math.sin(a2) * 60, 1), (mx + math.cos(a2 + 0.5) * 34, my + math.sin(a2 + 0.5) * 34)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
    WB.four_legs(t, cx, BR, BONE)
    t.blob(ell(cx, 580, 110, 190, 16), BR['b'], BR['d'], BR['l'])
    WB.wings(t, cx, p=pal('#3a2a30', '#1a1216', '#6a5058'))
    t.tube([(cx, 740), (cx, 830)], 100, BR['b'], BR['d'], BR['l'])
    x, y = cx, 880
    BEARD, DSKIN = CD.BEARD, CD.DSKIN
    t.blob([(x - 70, y + 10), (x - 80, y + 90), (x - 40, y + 160), (x, y + 190, 1), (x + 40, y + 160), (x + 80, y + 90), (x + 70, y + 10)], BEARD['black']['b'], BEARD['black']['d'], BEARD['black']['l'])
    t.blob(ell(x, y + 20, 62, 56, 14), DSKIN['b'], DSKIN['d'], DSKIN['l'])
    for s in (-1, 1):
        t.dot(x + s * 24, y + 30, 8, '#ff3b1f', ink=2)
        t.blob([(x + s * 40, y - 20), (x + s * 110, y - 60), (x + s * 130, y - 130, 1), (x + s * 90, y - 70), (x + s * 50, y)], BONE['b'], BONE['d'], BONE['l'])
    t.blob([(x - 64, y - 6), (x - 50, y - 50), (x, y - 66), (x + 50, y - 50), (x + 64, y - 6)], CD.BRONZE['b'], CD.BRONZE['d'], CD.BRONZE['l'])
    a = Big(800, 800)
    a.shadow(400, 410, 250, 300)
    embed(a, t, 400, 400, 325, 700, 0.74)
    return a


add_big('tow-rda-cd-lammasu', lammasu, (50, 50), 1.6)


# ================================================================ CHAOS DAEMONS
def bloodcrusher(look=0, role=None):
    def draw():
        a = Big(800, 800)
        a.shadow(400, 420, 200, 330)
        DC.juggernaut(a, 400, 390, 1.32)
        DC.ride(a, DC.wrath daemon(look, role), 400, 400, 1.15)
        return a
    return draw


B50 = (50, 50)
add_big('tow-rda-dc-bloodcrusher', bloodcrusher(0), B50, 1.6)
for r_ in ('champion', 'standard', 'musician'):
    add_big(f'tow-rda-dc-bloodcrusher-{r_}', bloodcrusher(1, r_), B50, 1.6)


def pox_rider(look=0, role=None):
    """a Plague Daemon on a Plague Toad (dae's toad): the Pox Riders' own mount, they showed a Plague Drone"""
    def draw():
        a = DAE.plague_toad()
        a.blob(ell(400, 330, 110, 80, 14), DC.NU['d'], '#2a321a', DC.NU['b'], ink=4)
        DC.ride(a, DC.plague daemon(look, role), 400, 320, 1.3)
        return a
    return draw


add_big('tow-rda-dc-pox-rider', pox_rider(0), B50, 1.6)
for r_ in ('champion', 'standard', 'musician'):
    add_big(f'tow-rda-dc-pox-rider-{r_}', pox_rider(2 if r_ == 'champion' else 1, r_), B50, 1.6)


def greater(god, weapon='axe', k=0.66, cy=700):
    """dc's greater daemon (780 x 1300 frame) set into the 50 x 50 square"""
    def draw():
        a = Big(800, 800)
        a.shadow(400, 420, 300, 290)
        embed(a, DC.greater(god, weapon)(), 400, 400, 390, cy, k, drop_shadow=True)
        return a
    return draw


add_big('tow-rda-dc-greater-wrath-daemon', greater('wrath', k=0.82, cy=715), B50, 1.6)
add_big('tow-rda-dc-greater-wrath-daemon-flail', greater('wrath', 'flail', k=0.82, cy=715), B50, 1.6)
add_big('tow-rda-dc-greater-plague-daemon', greater('plague', k=0.72, cy=690), B50, 1.6)
add_big('tow-rda-dc-greater-excess-daemon', greater('excess', k=0.95, cy=650), B50, 1.6)
add_big('tow-rda-dc-greater-change-daemon', greater('change', k=0.72, cy=780), B50, 1.6)


def fiend():
    """50 x 50: a Fiend of Excess, which showed a Seeker (a Excess Daemon riding). Four long legs, a barbed scorpion tail curled
    over its back, two great claws forward, a narrow head with a purple crest and a lolling tongue."""
    a = Big(800, 800)
    cx = 400
    P, C = DC.STEEDP, DC.STEEDC
    a.shadow(cx, 420, 280, 300)
    for (hip, knee, foot) in (((-60, 330), (-190, 260), (-220, 160)), ((60, 330), (190, 260), (220, 160)),
                              ((-60, 460), (-200, 470), (-230, 580)), ((60, 460), (200, 470), (230, 580))):
        limb(a, (cx + hip[0], hip[1]), (cx + knee[0], knee[1]), 44, 30, P)
        limb(a, (cx + knee[0], knee[1]), (cx + foot[0], foot[1]), 30, 20, P)
        a.blob(ell(cx + foot[0], foot[1], 16, 14, 10), BONE['l'], BONE['d'], None, ink=3)
    a.blob(ell(cx, 400, 112, 146, 16), P['b'], P['d'], P['l'])
    tail = [(cx, 300), (cx + 40, 200), (cx + 10, 110), (cx - 90, 100), (cx - 130, 170), (cx - 100, 240)]
    a.tube(tail, 40, P['b'], P['d'], P['l'], smoothc=True)
    for (x, y) in ((cx + 36, 220), (cx + 30, 140), (cx - 40, 96), (cx - 112, 130)):
        a.blob([(x - 8, y - 6), (x + 2, y - 34, 1), (x + 10, y - 2)], C['b'], C['d'], None, sharp=True, ink=3)
    a.blob([(cx - 118, 230), (cx - 70, 300, 1), (cx - 84, 236)], BONE['l'], BONE['d'], BONE['b'], sharp=True, ink=4)   # the sting
    for i in range(6):
        y = 300 + i * 34
        a.blob([(cx - 9, y), (cx, y - 30, 1), (cx + 9, y)], C['b'], C['d'], None, sharp=True, ink=3)
    for s in (-1, 1):   # the claws
        a.tube([(cx + s * 70, 470), (cx + s * 150, 560), (cx + s * 130, 640)], 34, P['b'], P['d'], P['l'], smoothc=True)
        bx, by = cx + s * 130, 640
        a.blob(ell(bx, by, 40, 34, 12), C['b'], C['d'], C['l'])
        a.blob([(bx + s * 10, by + 10), (bx + s * 54, by + 60), (bx + s * 30, by + 120, 1), (bx + s * 20, by + 50)], C['b'], C['d'], C['l'])   # the pincer
        a.blob([(bx - s * 14, by + 14), (bx - s * 36, by + 70), (bx - s * 10, by + 110, 1), (bx - s * 2, by + 40)], C['b'], C['d'], C['l'])
    a.tube([(cx, 520), (cx, 580)], 54, P['b'], P['d'], P['l'])
    a.blob([(cx - 36, 570), (cx + 36, 570), (cx + 24, 650), (cx, 680, 1), (cx - 24, 650)], P['b'], P['d'], P['l'])
    for s in (-1, 1):
        a.blob([(cx + s * 20, 576), (cx + s * 66, 540, 1), (cx + s * 30, 600)], C['b'], C['d'], None, sharp=True, ink=3)
        a.dot(cx + s * 15, 616, 7, '#1a0a20')
    a.tube([(cx, 676), (cx - 18, 712), (cx + 12, 744)], 10, DAE.TONGUE['b'], DAE.TONGUE['d'], DAE.TONGUE['l'], smoothc=True)
    return a


add_big('tow-rda-dc-fiend', fiend, B50, 1.6)


def disc(a, cx, cy, rx, ry):
    """a Disc of Change (as dc's Burning Chariot disc): blue, a rim of pink eyes"""
    a.blob(ell(cx, cy, rx, ry, 18), DC.BLU['b'], DC.BLU['d'], DC.BLU['l'])
    a.blob(ell(cx, cy, rx * 0.72, ry * 0.72, 18), DC.BLU['d'], '#10204a', None, ink=3)
    for i in range(12):
        th = 2 * math.pi * i / 12
        a.dot(cx + math.cos(th) * rx * 0.88, cy + math.sin(th) * ry * 0.88, max(6, rx * 0.04), DC.TZ['l'], ink=3)


def gaunt_disc():
    """40 x 40: the Gaunt Summoner (his foot picture, the Change herald) on a Disc"""
    a = Big(640, 640)
    a.shadow(320, 330, 250, 240)
    disc(a, 320, 330, 240, 220)
    DC.ride(a, DC.herald('change'), 320, 320, 1.25)
    return a


add_big('tow-rda-dc-gaunt-summoner-disc', gaunt_disc, P40, 1.6)


def blue_scribes():
    """50 x 50: Daemon Scribes, two Blue Horrors on one Disc, one with a scroll, one with a quill"""
    a = Big(800, 800)
    a.shadow(400, 410, 310, 300)
    disc(a, 400, 410, 300, 280)
    DC.ride(a, DC.horror('blue', 1), 300, 400, 1.35)
    DC.ride(a, DC.horror('blue', 2), 500, 400, 1.35)
    P = DAE.PARCH
    a.blob([(220, 520), (380, 520), (384, 600), (216, 600)], P['b'], P['d'], P['l'], sharp=True, ink=4)   # the scroll unrolled
    for y in (540, 560, 580):
        a.line([(236, y), (366, y)], 3, '#6a3a8a')
    for x in (216, 384):
        a.blob(ell(x, 560, 12, 46), P['d'], '#7a6a40', None, ink=3)
    a.tube([(560, 470), (610, 560)], 7, P['l'], P['d'])   # the quill
    a.blob([(552, 456), (594, 520), (616, 556, 1), (580, 514)], DC.TZ['b'], DC.TZ['d'], DC.TZ['l'], ink=3)
    return a


add_big('tow-rda-dc-blue-scribes', blue_scribes, B50, 1.6)


def enrapturess():
    """25 x 50: the Infernal Enrapturess, a Excess herald with the Heartstring Lyre, its music rippling out ahead"""
    a = Big(400, 800)
    a.shadow(200, 400, 130, 300)
    for j, r in enumerate((120, 190, 260)):   # the waves of sound ahead of her
        a.line([(200 - r * 0.7, 470 + r * 0.6), (200, 470 + r * 1.0), (200 + r * 0.7, 470 + r * 0.6)], 10 - j * 2, DC.SL['l'], smoothc=True, opacity=0.55)
    DC.ride(a, DC.herald('excess'), 200, 330, 1.35)
    L = GOLD   # the lyre held out in front
    a.tube([(150, 450), (130, 520), (160, 600)], 14, L['b'], L['d'], L['l'], smoothc=True)
    a.tube([(250, 450), (270, 520), (240, 600)], 14, L['b'], L['d'], L['l'], smoothc=True)
    a.tube([(150, 600), (250, 600)], 14, L['b'], L['d'], L['l'])
    for x in (170, 190, 210, 230):
        a.line([(x, 466), (x, 598)], 3, '#fff0f8')
    a.blob(ell(200, 450, 54, 18, 12), DC.STEEDC['b'], DC.STEEDC['d'], DC.STEEDC['l'], ink=3)
    return a


add_big('tow-rda-dc-infernal-enrapturess', enrapturess, (25, 50), 1.6, (400, 800))


def daemon_engine():
    """150 x 100 (1950 x 1300): dc's Daemon Engine, its four mechanical legs splayed out wide across the base like a spider's,
    the daemon torso, hellblade and harvester cannon as before"""
    a = Big(1950, 1300)
    cx = 975
    KH, BR, IR = DC.KH, BRASS, IRON
    a.shadow(cx, 680, 800, 520)
    for s_ in (-1, 1):
        for hip, knee, foot in (((cx + s_ * 160, 450), (cx + s_ * 480, 260), (cx + s_ * 770, 420)), ((cx + s_ * 160, 820), (cx + s_ * 480, 900), (cx + s_ * 750, 1110))):
            a.tube([hip, knee], 64, BR['b'], BR['d'], BR['l'])
            a.tube([knee, foot], 48, IR['b'], IR['d'], IR['l'])
            a.blob(ell(*knee, 38, 38, 12), BR['b'], BR['d'], BR['l'], ink=4)
            d = unit(V(knee, foot)); n = perp(d)
            for t in (-1, 0, 1):
                b0 = add(foot, n, t * 22)
                a.blob([add(b0, n, -9), (*add(add(b0, d, 54), n, t * 10), 1), add(b0, n, 9)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
    sub = Big(780, 1300)
    sub.n = 400000
    # the body: dc's engine, torso, arms and head, drawn without its legs (copied from tow_redraw_dc.daemon_engine)
    c = 390
    sub.blob(ell(c, 640, 190, 300, 18), IR['b'], IR['d'], IR['l'])
    for y in (440, 560, 680, 800):
        sub.line([(c - 160, y), (c + 160, y)], 14, BR['b'])
    for s_ in (-1, 1):
        sub.tube([(c + s_ * 80, 480), (c + s_ * 110, 760)], 22, METAL['b'], METAL['d'], METAL['l'])
    sub.blob(ell(c, 400, 70, 50, 12), '#ff7a1a', '#c0300a', '#ffe08a')
    for x in (-40, -14, 14, 40):
        sub.line([(c + x, 360), (c + x, 440)], 6, IR['d'])
    sub.blob(ell(c, 900, 150, 110, 16), KH['b'], KH['d'], KH['l'])
    for y in (870, 910, 950):
        sub.line([(c - 90, y), (c + 90, y)], 5, KH['d'])
    T.arm(sub, (c - 130, 880), (c - 230, 980), (c - 210, 1060), KH, KH, KH, w=(56, 46, 38))
    T.sword(sub, (c - 210, 1060), unit((0.08, 1.0)), 200, pal('#3a3436', '#18141a', '#8a2a2a'), guard=BR, w=22)
    fist(sub, (c - 210, 1060), 30, KH, (0, 1))
    T.arm(sub, (c + 130, 880), (c + 220, 960), (c + 220, 1000), KH, KH, KH, w=(56, 46, 40))
    sub.blob([(c + 170, 960), (c + 270, 960), (c + 262, 1220), (c + 178, 1220)], IR['b'], IR['d'], IR['l'])
    for y in (1000, 1080, 1160, 1214):
        sub.line([(c + 166, y), (c + 274, y)], 14, BR['b'])
    sub.blob(ell(c + 220, 1236, 46, 22, 12), IR['b'], IR['d'], IR['l'])
    sub.blob(ell(c + 220, 1240, 30, 13, 12), '#ff7a1a', '#c0300a', '#ffe08a', ink=3)
    x, y, k = c, 930, 1.6
    HK = DC.HORNK
    for s_ in (-1, 1):
        sub.blob([(x + s_ * 14 * k, y - 6 * k), (x + s_ * 40 * k, y - 50 * k), (x + s_ * 30 * k, y - 96 * k, 1), (x + s_ * 22 * k, y - 40 * k), (x + s_ * 6 * k, y - 10 * k)], HK['b'], HK['d'], HK['l'])
    sub.blob([(x - 22 * k, y), (x + 22 * k, y), (x + 16 * k, y + 42 * k), (x, y + 54 * k, 1), (x - 16 * k, y + 42 * k)], KH['b'], KH['d'], KH['l'])
    sub.blob(ell(x, y - 6 * k, 26 * k, 24 * k), KH['b'], KH['d'], KH['l'])
    for s_ in (-1, 1):
        sub.dot(x + s_ * 10 * k, y + 12 * k, 4 * k, '#ffd23a')
    embed(a, sub, cx, 650, c, 760, 1.2)
    return a


add_big('tow-rda-dc-daemon-engine', daemon_engine, (150, 100), 1.3)


def uzhul_juggernaut():
    """50 x 50: Skulltaker on War Beast Steed (dae's picture was 40 x 60)"""
    a = Big(800, 800)
    a.shadow(400, 420, 200, 330)
    DC.juggernaut(a, 400, 390, 1.32)
    DC.ride(a, lambda: DAE.skulltaker(), 400, 400, 1.15)
    return a


add_big('tow-rda-dc-skulltaker-juggernaut', uzhul_juggernaut, B50, 1.6)


# ================================================================ DARK ELVES
def medusa():
    """40 x 40: the Blood Medusa, her serpent body coiled round behind her instead of trailing back"""
    a = Big(640, 640)
    cx = 320
    a.shadow(cx, 330, 250, 240)
    SN = pal('#4a6a3a', '#22361a', '#7a9a62')
    coil = [(cx + 10, 400), (cx + 150, 390), (cx + 200, 270), (cx + 120, 140), (cx - 40, 120), (cx - 170, 190), (cx - 190, 330), (cx - 110, 420), (cx - 30, 440)]
    a.tube(coil, 64, SN['b'], SN['d'], SN['l'], smoothc=True)
    for i in range(1, len(coil) - 1):   # belly scutes along the coil
        p0, p1 = coil[i - 1], coil[i]
        m = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)
        a.dot(*m, 9, SN['l'], ink=2)
    a.blob([(cx - 40, 430), (cx - 10, 452, 1), (cx - 40, 470)], SN['d'], '#10200a', None, ink=3)   # the tail tip
    B = DE.witch(0)
    B.hairp = SN
    DE.on_it(a, B, 'spear', False, None, cx, 360, 1.12)
    for i in range(6):   # snake hair
        t = math.radians(200 + i * 25)
        a.tube([(cx, 326), (cx + math.cos(t) * 58, 326 + math.sin(t) * 58)], 9, SN['b'], SN['d'], SN['l'])
    return a


add_big('tow-rda-de-medusa', medusa, P40, 1.6)


def dreadlord_dragon():
    """50 x 50: de's black dragon (woc's dragon) with the Dreadlord, set at 0.8 into 900 x 900 (as drk's Royal Dragon)"""
    d = DE.woc_dragon(1, pal('#2a2832', '#121016', '#5a5868'), pal('#5a3a6a', '#2a1a34', '#8a6a9a'), wingp=pal('#2a2832', '#121016', '#5a5868'))()
    DE.on_it(d, DE.LORD, 'spear', True, 'champion', 325, 520, 1.25)
    a = Big(900, 900)
    embed(a, d, 450, 450, 325, 541, 0.8)
    return a


add_big('tow-rda-de-dreadlord-black-dragon', dreadlord_dragon, B50, 1.8)


# ================================================================ DOGS OF WAR: the Giant on 50 x 50
def giant():
    a = Big(650, 650)
    a.shadow(325, 335, 250, 250)
    embed(a, OGB.giant(), 325, 330, 325, 560, 0.85, drop_shadow=True)
    return a


add_big('tow-rda-dow-giant', giant, B50, 1.3)


# ================================================================ DWARFS: machines shortened onto 50 x 50
add_big('tow-rda-dw-bolt-thrower', reshaped(DWT.machine('bolt'), 650, SHORT), B50, 1.3)
add_big('tow-rda-dw-cannon', reshaped(DWT.machine('cannon'), 650, SHORT), B50, 1.3)
add_big('tow-rda-dw-organ-gun', reshaped(DWT.machine('organ'), 650, SHORT), B50, 1.3)


# ================================================================ HOUNDS on 25 x 25 (the Empire's Hunting Hounds, Estalia's War Dogs)
def dog_square(coat, kind='hound'):
    """25 x 25 (400): woc's hound / est's mastiff drawn short: haunches, a short back, the head forward, the tail curled
    to one side over the rump (the long dog of the 25 x 50 picture does not fit a square)"""
    def draw():
        a = Big(400, 400)
        cx = 200
        a.shadow(cx, 212, 120, 150)
        for hip, paw in (((cx - 40, 140), (cx - 92, 104)), ((cx + 40, 140), (cx + 92, 112)), ((cx - 34, 262), (cx - 70, 312)), ((cx + 34, 262), (cx + 68, 300))):
            limb(a, hip, paw, 34, 22, coat)
            a.blob(ell(paw[0], paw[1], 13, 11, 8), coat['d'], '#1a1410', None, ink=4)
        a.tube([(cx - 10, 112), (cx - 56, 82), (cx - 86, 100), (cx - 76, 130)], 16, coat['b'], coat['d'], coat['l'], smoothc=True)   # the curled tail
        a.blob(ell(cx, 144, 60, 50, 12), coat['b'], coat['d'], coat['l'])
        a.blob(ell(cx, 206, 56, 86, 14), coat['b'], coat['d'], coat['l'])
        if kind == 'hound':
            for x, y, r in ((cx - 24, 186, 13), (cx + 22, 222, 11)):
                a.blob(ell(x, y, r, r * 0.8), WB.RAW['b'], WB.RAW['d'], WB.RAW['l'], ink=3)
            for y in range(150, 272, 30):
                a.blob([(cx - 7, y), (cx, y - 26, 1), (cx + 7, y)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
        else:
            for y in (176, 236):   # studded leather harness
                a.line([(cx - 56, y), (cx + 56, y)], 12, LEATH['d'])
                for x in (-38, -13, 13, 38):
                    a.dot(cx + x, y, 3.6, ES.GILT['b'], ink=1)
        limb(a, (cx, 270), (cx, 316), 62, 52, coat)
        a.blob([(cx - 34, 310), (cx + 34, 310), (cx + 30, 346), (cx + 16, 374), (cx, 382), (cx - 16, 374), (cx - 30, 346)], coat['b'], coat['d'], coat['l'])
        if kind != 'hound':
            a.blob(ell(cx, 362, 24, 16, 10), '#2e2420', '#14100c', '#5a4a40', ink=3)   # the black muzzle
        for s in (-1, 1):
            a.blob([(cx + s * 18, 314), (cx + s * 40, 288, 1), (cx + s * 36, 324)], coat['d'] if kind != 'hound' else coat['b'], coat['d'] if kind == 'hound' else '#1a1410', None, ink=4)
            a.dot(cx + s * 14, 338, 4.4, '#ffcc33')
            a.blob([(cx + s * 11, 372), (cx + s * 14, 388, 1), (cx + s * 18, 370)], BONE['b'], BONE['d'], None, sharp=True, ink=2)
        if kind != 'hound':
            a.line([(cx - 42, 296), (cx + 42, 296)], 14, LEATH['d'])   # the spiked collar
            for x in range(-36, 40, 18):
                a.blob([(cx + x - 5, 294), (cx + x, 276, 1), (cx + x + 5, 294)], IRON['l'], IRON['d'], None, sharp=True, ink=2)
        return a
    return draw


H25 = (25, 25)
import tow_redraw_emp as EMPM  # noqa: E402
add_big('tow-rda-emp-hunting-hound', dog_square(EMPM._HOUNDS[0]), H25, 1.6, (400, 400), [dog_square(EMPM._HOUNDS[1])])
add_big('tow-rda-est-war-dogs', dog_square(ES.DOGC[0], 'mastiff'), H25, 1.6, (400, 400), [dog_square(c, 'mastiff') for c in ES.DOGC[1:]])


# ================================================================ EMPIRE: Emperor on a Griffon (50 x 50)
def kf_griffon():
    """imp's Emperor Griffon art (emp's griffon in darker gold, the crimson and ermine caparison) set at 0.64 into 800 x 800,
    the Emperor riding at k 1.0 on the canvas (as the mnt griffon riders)"""
    a = Big(800, 800)
    a.shadow(400, 410, 260, 300)
    o = MNT.griffon_frame(a, IMP.DCLAW, IMP.DFEATH, (IMP.CRIM, IMP.ERMINE), IMP.GILT)
    P = MNT.framed(a, o, 400, 400, 390, 680, 0.64)
    IMP.ride(a, 'emperor', *P(390, 640), 1.0)
    return a


add_big('tow-rda-imp-emperor-griffon', kf_griffon, B50, 1.6)


import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('rda', [SHEET], ALIAS))

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'svg':
        SHEET.write_svg()
