# AMAZONS (Warhammer Armies Project 9th edition) as TOKENS. Lustrian jungle warrior-women drawn on the shared human figure
# (tow_humans.Human + tow_redraw_emp.figure): bronzed bare skin, cloth bandeaux and short wraps, gold and jade jewellery, feather
# crowns, jaguar and python pelts, eagle feather capes, piranha-tooth paint, priestesses in snake crowns and sun gold. Jaguars,
# culchans (terror birds), cold ones, terradons, the stegadon, great wyrm, swamp python, gorols and sentinels are drawn here.
#
#   python3 tools/art/tow_redraw_ama.py svg ; tools/art/token-svg/shot.sh tools/art/token-ama <h> ; python3 tools/art/tow_redraw.py write ama
#   python3 tools/art/tow_redraw_ama.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-ama-big <h>
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, limb, fist, haft, sword, unit, add, V, perp, torso, legs, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, BONE, IRON, FUR)
from tow_token_lib import Sheet, grow
from tow_humans import Human, WHITE, BLACKC, BLUE, YELLOW, GREENC, PURPLE, STEEL, limb3, left_free, left_shield, head, flag, both_front
from tow_token_svg4 import belt, RH, LH
import tow_machines as M
from tow_redraw_emp import figure
import tow_redraw_ind as I
from tow_woc_big import Big, embed, horse, fresh, four_legs, dragon_head, wings, dragon

B20 = (20, 20)
B25 = (25, 25)
HB = (25, 50)


def canvas(base, ov):
    return round(base[0] * ov * 10), round(base[1] * ov * 10)


# ---------------------------------------------------------------- palette
JADE = pal('#2e9a6a', '#125a3a', '#6ed0a0')
TEAL = pal('#2a8a92', '#10505a', '#68c4cc')
CORAL = pal('#d0503a', '#7a2214', '#f2927a')
ORNG = pal('#e08a2a', '#8a4a0c', '#f8c068')
MAGN = pal('#b03a78', '#601a42', '#e07eb0')
SUNG = pal('#e8b830', '#8a6410', '#fce480')
LEAF = pal('#4a8a3a', '#245018', '#86bc66')
CREAMA = pal('#f0e6c8', '#aa9e7c', '#ffffff')
SKY = pal('#3a7ac8', '#1a3e84', '#7ab0f0')
BRN = pal('#7a5030', '#3e2412', '#aa7a52')
JAGC = pal('#e0a030', '#8a5a0c', '#f8d070')
BLKJ = pal('#3a3a40', '#121216', '#6a6a74')
PYTH = pal('#5a8a2e', '#2a4a0e', '#98c260')
SCALE = pal('#3a8a5a', '#174a2e', '#76c496')
FEATH = pal('#f2eee4', '#a8a498', '#ffffff')
STONEP = pal('#8a948a', '#464e46', '#bec8be')
A1 = pal('#c8925c', '#8a5a30', '#e8b888')   # bronze
A2 = pal('#b07a48', '#74482a', '#d8a26e')   # deeper
A3 = pal('#d8a878', '#9a683e', '#f4d0a4')   # light
A4 = pal('#8a5a38', '#52301a', '#b88460')   # dark
SKINS = [A1, A2, A3, A4, A1, A2]
HAIRS = ['black', 'black', 'brown', 'black', 'red', 'brown']
LOOKS = [(JADE, SUNG), (CORAL, SUNG), (TEAL, ORNG), (MAGN, SUNG), (ORNG, JADE), (SKY, SUNG)]   # (cloth, trim)
FEATHERS = [(CORAL, SUNG), (JADE, TEAL), (SKY, CREAMA), (MAGN, ORNG), (ORNG, CORAL), (LEAF, SUNG)]
LEATB = BRN


def rosette(a, x, y, s, base, ring='#2a1808'):
    a.dot(x, y, s, ring)
    a.dot(x, y, s * 0.55, base)


def spots(a, cx, cy, w, h, base, n=7, ring='#2a1808', s=7, seed=0):
    for k in range(n):
        ph = seed + k * 2.39
        rosette(a, cx + w * 0.8 * math.cos(ph * 1.3) * (0.3 + (k % 3) * 0.3), cy + h * 0.8 * math.sin(ph * 1.7 + k) * (0.3 + (k % 2) * 0.5), s, base, ring)


class Ama(Human):
    """An Amazon. kind: warrior | armour | jag | eagle | piranha | python | serpent (priestess robe) | stone | god.
    ahat: none | feather | band | jaguar | eagle | piranha | python | serpent | sun | spear.  style: long | braids | short."""

    def __init__(self, main=JADE, second=SUNG, kind='warrior', hair='black', style='long', ahat='feather', skin=A1, slim=0.94, cloak=None,
                 hatc=None, paint=None, torc=True, hatc2=None, wrapc=None):
        super().__init__(main, second, plate=None, hat='none', hair=hair, skin=skin, slim=slim, cloak=cloak, robe=False, beard=False)
        self.kind, self.style, self.ahat, self.paint, self.torc = kind, style, ahat, paint, torc
        self.hatc = hatc or main
        self.hatc2 = hatc2 or second
        self.wrapc = wrapc or main
        self.up = self.fore = skin
        if kind == 'stone':
            self.up = self.fore = STONEP
        self.gaunt = GOLD if kind in ('armour',) else None
        self.shield_face, self.shield_rim = main, GOLD
        self.flag = (main, second)
        self.iplume = False

    def body(self, a):
        w = 70 * self.slim
        k = self.kind
        sk = STONEP if k == 'stone' else self.skin
        if k == 'serpent':
            if not self.nolegs:
                a.blob([(200 - w, 200), (200 + w, 200), (200 + w * 1.15, 288), (200, 308), (200 - w * 1.15, 288)], self.main['b'], self.main['d'], self.main['l'])
                for x in (-0.6, -0.2, 0.2, 0.6):   # scale-pattern bands down the robe
                    a.blob(ell(200 + w * x, 270, 12, 8, 8), self.second['b'], self.second['d'], None, ink=2)
                a.line([(200, 236), (200, 300)], 4, self.main['d'])
            torso(a, 200, 208, w, 54, self.main)
            a.blob([(200 - w * 0.55, 190), (200 + w * 0.55, 190), (200 + w * 0.4, 232), (200, 244, 1), (200 - w * 0.4, 232)], self.second['b'], self.second['d'], self.second['l'], ink=3)
            a.dot(200, 214, 8, JADE['b'], ink=2)
            belt(a, 252, w * 0.9, LEATB, SUNG)
            a.tube([(200 - w * 0.8, 254), (200, 266), (200 + w * 0.8, 254)], 8, PYTH['b'], PYTH['d'], PYTH['l'], smoothc=True)   # a snake belt
            return
        if not self.nolegs:
            legs(a, (178, 272), (222, 272), sk, LEATB, hipL=(184, 236), hipR=(216, 236), w=24 * self.slim)
            for s in (-1, 1):   # a gold anklet
                a.line([(200 + s * 22 - 12, 276), (200 + s * 22 + 12, 276)], 4, GOLD['b'])
        torso(a, 200, 208, w, 54, sk)
        if k == 'stone':
            for (x, y) in ((-0.35, 206), (0.3, 224), (0.0, 244)):
                a.line([(200 + w * x - 14, y), (200 + w * x + 14, y)], 4, STONEP['d'])
                a.line([(200 + w * x, y - 8), (200 + w * x, y + 10)], 4, STONEP['d'])
            a.dot(200, 214, 9, JADE['l'], ink=2)
        elif k == 'armour':   # a gold and leather corselet over the chest
            a.blob([(200 - w * 0.6, 190), (200 + w * 0.6, 190), (200 + w * 0.54, 254), (200, 266, 1), (200 - w * 0.54, 254)], GOLD['b'], GOLD['d'], GOLD['l'])
            for y in (206, 224, 242):
                a.line([(200 - w * 0.5, y), (200 + w * 0.5, y)], 3, GOLD['d'])
            a.blob(ell(200, 214, 12, 12, 10), JADE['b'], JADE['d'], JADE['l'], ink=2)
        elif k == 'jag':   # a jaguar pelt slung from the left shoulder across the chest
            a.blob([(140, 178), (176, 174), (262, 252), (236, 268)], JAGC['b'], JAGC['d'], JAGC['l'], sharp=True, ink=3)
            for (x, y) in ((158, 190), (186, 206), (214, 226), (240, 248), (200, 236)):
                rosette(a, x, y, 6, JAGC['d'])
        elif k == 'python':   # a python-skin sash over the chest, diamond marked
            a.blob([(138, 176), (170, 172), (264, 246), (240, 268)], PYTH['b'], PYTH['d'], PYTH['l'], sharp=True, ink=3)
            for t in (0.15, 0.35, 0.55, 0.75):
                x, y = 150 + 96 * t, 180 + 80 * t
                a.blob(ell(x, y, 8, 6, 8, 45), PYTH['d'], '#1a2a08', None, ink=1)
        elif k == 'piranha':   # a red painted chest with white teeth stripes
            for y in (200, 216, 232, 248):
                a.line([(200 - w * 0.55, y), (200 + w * 0.55, y)], 4, CORAL['b'])
            for x in (-0.4, -0.15, 0.15, 0.4):
                a.blob([(200 + w * x - 6, 192), (200 + w * x, 206, 1), (200 + w * x + 6, 192)], '#f4f0e0', '#a8a498', None, sharp=True, ink=1)
        elif k == 'eagle':   # rows of white and brown feathers across the shoulders and chest
            for row, y in enumerate((196, 214, 232)):
                for j in range(-3, 4):
                    c = FEATH if (j + row) % 2 == 0 else BRN
                    a.blob([(200 + j * w * 0.18 - 9, y), (200 + j * w * 0.18, y + 22, 1), (200 + j * w * 0.18 + 9, y)], c['b'], c['d'], c['l'], sharp=True, ink=2)
        elif k == 'god':
            a.blob([(200 - w * 0.62, 190), (200 + w * 0.62, 190), (200 + w * 0.56, 262), (200, 272, 1), (200 - w * 0.56, 262)], SUNG['b'], SUNG['d'], SUNG['l'])
            for y in range(204, 262, 14):
                a.line([(200 - w * 0.5, y), (200 + w * 0.5, y)], 3, SUNG['d'])
            a.dot(200, 222, 10, TEAL['b'], ink=2)
        else:   # warrior: a cloth bandeau
            a.blob([(200 - w * 0.55, 192), (200 + w * 0.55, 192), (200 + w * 0.48, 224), (200, 232, 1), (200 - w * 0.48, 224)], self.main['b'], self.main['d'], self.main['l'], ink=3)
            a.line([(200 - w * 0.5, 210), (200 + w * 0.5, 210)], 3, self.second['b'])
            a.dot(200, 212, 5, self.second['l'], ink=1)
            if self.paint:   # painted stripes on the stomach
                for x in (-0.3, 0, 0.3):
                    a.line([(200 + w * x, 236), (200 + w * x, 252)], 4, self.paint)
        belt(a, 252, w * 0.9, LEATB, GOLD)
        if not self.nolegs:   # a short wrap, jaguar-spotted for the jag kind, with a hanging fringe
            if k == 'jag':
                a.blob([(200 - w * 0.5, 262), (200 + w * 0.5, 262), (200 + w * 0.56, 284), (200, 290), (200 - w * 0.56, 284)], JAGC['b'], JAGC['d'], JAGC['l'], ink=3)
                for x in (-0.3, 0.1, 0.35):
                    rosette(a, 200 + w * x, 276, 5, JAGC['d'])
            elif k in ('stone', 'god'):
                a.blob([(200 - w * 0.5, 262), (200 + w * 0.5, 262), (200 + w * 0.56, 284), (200, 290), (200 - w * 0.56, 284)], STONEP['b'] if k == 'stone' else self.main['b'], STONEP['d'] if k == 'stone' else self.main['d'], None, ink=3)
            else:
                wc = self.wrapc
                a.blob([(200 - w * 0.5, 262), (200 + w * 0.5, 262), (200 + w * 0.58, 284), (200, 292), (200 - w * 0.58, 284)], wc['b'], wc['d'], wc['l'], ink=3)
                a.line([(200 - w * 0.5, 272), (200 + w * 0.5, 272)], 3, self.second['b'])
                for x in (-0.45, -0.15, 0.15, 0.45):
                    a.blob([(200 + w * x - 6, 284), (200 + w * x, 300, 1), (200 + w * x + 6, 284)], self.second['b'], self.second['d'], None, sharp=True, ink=1)

    def shoulders(self, a):
        for s in (-1, 1):
            x = 200 + s * 66 * self.slim
            if self.kind == 'stone':
                sp = STONEP
            elif self.kind == 'eagle':
                sp = BRN
            elif self.kind == 'serpent':
                sp = self.main
            else:
                sp = self.skin
            a.blob(ell(x, 188, 28 * self.slim, 24, 12), sp['b'], sp['d'], sp['l'])
            if self.kind == 'eagle':
                for j in range(3):
                    c = FEATH if j % 2 == 0 else BRN
                    a.blob([(x - 12 + j * 10, 176), (x - 8 + j * 10, 204, 1), (x + 2 + j * 10, 178)], c['b'], c['d'], c['l'], sharp=True, ink=2)
            elif self.kind == 'jag':
                a.blob(ell(x, 186, 24 * self.slim, 18, 10), JAGC['b'], JAGC['d'], JAGC['l'], ink=2)
                rosette(a, x, 186, 5, JAGC['d'])
            elif self.kind == 'serpent':
                a.blob(ell(x, 186, 18 * self.slim, 14, 10), SUNG['b'], SUNG['d'], SUNG['l'], ink=2)
            else:   # a gold armband
                a.line([(x - 16, 202), (x + 16, 202)], 5, GOLD['b'])

    def top(self, a):
        self.shoulders(a)
        r = 34 * min(1.0, self.slim + 0.1)
        x, y = 200, 186
        hp = self.hairp
        if self.style == 'long':
            a.blob([(x - r * 1.0, y), (x + r * 1.0, y), (x + r * 1.2, y + r * 1.6), (x, y + r * 1.9, 1), (x - r * 1.2, y + r * 1.6)], hp['b'], hp['d'], hp['l'])
        elif self.style == 'braids':
            for s in (-1, 1):
                a.tube([(x + s * r * 0.8, y + r * 0.3), (x + s * r * 1.0, y + r * 1.2), (x + s * r * 0.8, y + r * 2.1)], 11, hp['b'], hp['d'], hp['l'], smoothc=True)
                for j in (1.0, 1.5, 1.9):
                    a.line([(x + s * r * 0.7, y + r * j), (x + s * r * 1.1, y + r * j)], 3, self.second['b'])
        h = self.ahat
        if h in ('feather', 'eagle', 'sun', 'serpent'):   # behind the head: a fan of feathers, rays or the cobra hood
            n = 11
            for j in range(n):
                t = math.radians(205 + j * (130 / (n - 1)))
                c = (self.hatc, self.hatc2)[j % 2]
                if h == 'eagle':
                    c = (FEATH, BRN)[j % 2]
                if h == 'sun':
                    c = SUNG
                if h == 'serpent':
                    c = (JADE, SUNG)[j % 2]
                ln = r * (2.0 if j % 2 else 1.7)
                px, py = x + r * 0.7 * math.cos(t), y + r * 0.6 * math.sin(t)
                qx, qy = x + ln * math.cos(t), y + ln * 0.95 * math.sin(t)
                nx, ny = -math.sin(t) * r * 0.2, math.cos(t) * r * 0.2
                a.blob([(px - nx, py - ny), (qx - nx * 0.4, qy - ny * 0.4), (qx + 0, qy + 0, 1), (qx + nx * 0.4, qy + ny * 0.4), (px + nx, py + ny)], c['b'], c['d'], c['l'], sharp=True, ink=2)
        if h == 'python':
            a.tube([(x - r * 0.95, y - r * 0.1), (x - r * 0.6, y - r * 0.85), (x + r * 0.6, y - r * 0.85), (x + r * 0.95, y - r * 0.1)], 12, PYTH['b'], PYTH['d'], PYTH['l'], smoothc=True)
        head(a, (x, y), r, self)
        if self.paint:   # face paint: two stripes under the eyes
            for s in (-1, 1):
                a.line([(x + s * r * 0.62, y + r * 0.18), (x + s * r * 0.26, y + r * 0.44)], 4, self.paint)
        if self.torc:   # a gold collar with a jade drop
            a.tube([(x - r * 0.78, y + r * 0.8), (x, y + r * 1.2), (x + r * 0.78, y + r * 0.8)], 7, GOLD['b'], GOLD['d'], GOLD['l'], smoothc=True)
            a.dot(x, y + r * 1.22, 6, JADE['b'], ink=2)
        if h in ('feather', 'sun', 'serpent', 'eagle', 'band', 'python'):
            a.line([(x - r * 0.8, y - r * 0.1), (x, y - r * 0.26), (x + r * 0.8, y - r * 0.1)], 7, GOLD['b'])
            a.dot(x, y - r * 0.22, 5, JADE['b'] if h != 'sun' else CORAL['b'], ink=2)
        if h == 'sun':
            a.blob(ell(x, y - r * 0.4, r * 0.5, r * 0.34, 12), SUNG['b'], SUNG['d'], SUNG['l'], ink=2)
        if h == 'serpent':   # a gold cobra reared up over the brow
            a.blob([(x - r * 0.3, y - r * 0.3), (x, y - r * 0.95, 1), (x + r * 0.3, y - r * 0.3)], GOLD['b'], GOLD['d'], GOLD['l'], ink=2)
            a.dot(x, y - r * 0.74, 4, CORAL['b'], ink=1)
        if h == 'python':
            a.blob(ell(x, y - r * 0.5, r * 0.3, r * 0.26, 10), PYTH['b'], PYTH['d'], PYTH['l'], ink=2)
            a.line([(x, y - r * 0.28), (x, y - r * 0.1)], 3, CORAL['b'])
        elif h == 'eagle':   # a gold beak on the brow
            a.blob([(x - r * 0.22, y - r * 0.34), (x, y - r * 0.02, 1), (x + r * 0.22, y - r * 0.34)], SUNG['b'], SUNG['d'], SUNG['l'], sharp=True, ink=2)
        elif h == 'jaguar':   # the jaguar's head as a cap, ears and fangs over the brow
            a.blob(ell(x, y - r * 0.18, r * 1.0, r * 0.84, 14), JAGC['b'], JAGC['d'], JAGC['l'])
            for s in (-1, 1):
                a.blob(ell(x + s * r * 0.72, y - r * 0.78, r * 0.26, r * 0.22, 8), JAGC['b'], JAGC['d'], JAGC['l'], ink=2)
                rosette(a, x + s * r * 0.5, y - r * 0.2, 4, JAGC['d'])
            a.blob(ell(x, y + r * 0.0, r * 0.4, r * 0.26, 10), JAGC['l'], JAGC['d'], None, ink=2)
            for s in (-1, 1):
                a.blob([(x + s * r * 0.16 - 4, y + r * 0.1), (x + s * r * 0.18, y + r * 0.34, 1), (x + s * r * 0.16 + 4, y + r * 0.1)], '#f6f2e6', '#a8a498', None, sharp=True, ink=1)
        elif h == 'piranha':   # a crest of fin and jaw teeth on the brow
            a.blob([(x - r * 0.8, y - r * 0.1), (x - r * 0.4, y - r * 1.0, 1), (x, y - r * 0.5), (x + r * 0.4, y - r * 1.0, 1), (x + r * 0.8, y - r * 0.1)], CORAL['b'], CORAL['d'], CORAL['l'], sharp=True, ink=2)
            for j in range(-3, 4):
                a.blob([(x + j * r * 0.2 - 4, y - r * 0.06), (x + j * r * 0.2, y + r * 0.14, 1), (x + j * r * 0.2 + 4, y - r * 0.06)], '#f6f2e6', '#a8a498', None, sharp=True, ink=1)
        elif h == 'spear':   # a stone mask crown
            a.line([(x - r * 0.8, y - r * 0.12), (x + r * 0.8, y - r * 0.12)], 7, STONEP['d'])
            a.dot(x, y - r * 0.2, 6, JADE['l'], ink=2)
        if self.kind == 'stone':   # glowing jade eyes
            for s in (-1, 1):
                a.dot(x + s * r * 0.32, y + r * 0.22, 5, JADE['l'], ink=1)


def kfig(B, weapon='sword', shield=False, role=None):
    if weapon == 'javelins':
        return I.javelins(B, shield)
    if weapon == 'sling':
        return I.sling(B)
    if weapon == 'blowpipe':
        return I.blowpipe(B)
    if weapon == 'shortbow':
        return figure(B, 'longbow', shield, role)
    return figure(B, weapon, shield, role)


def A_(i=0, **kw):
    m, s = kw.pop('look', None) or LOOKS[i % len(LOOKS)]
    kw.setdefault('hair', HAIRS[i % 6])
    kw.setdefault('skin', SKINS[i % 6])
    kw.setdefault('style', ['long', 'braids', 'long', 'braids'][i % 4])
    kw.setdefault('slim', 0.84)
    kw.setdefault('hatc', FEATHERS[i % 6][0])
    kw.setdefault('hatc2', FEATHERS[i % 6][1])
    kw.setdefault('wrapc', LOOKS[(i + 2) % 6][0] if i % 2 else m)
    return Ama(m, s, **kw)


SHEET = Sheet(os.path.join(HERE, 'token-ama'))
BIGS = Sheet(os.path.join(HERE, 'token-ama-big'))


def add_unit(base, looks, kits, b=B20, commands=None):
    """kits: (suffix, weapon, shield). The first look is the main picture; the rest are the mix."""
    for suf, w, sh in kits:
        k = base + suf
        SHEET.add(k, kfig(looks[0], w, sh), b)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', kfig(L, w, sh), b)
    for role, (look, w) in (commands or {}).items():
        SHEET.add(f'{base}-{role}', kfig(look, w, False, role), b)


def cmds(mk, weapon='sword', std=True, mus=True, champ=True):
    out = {}
    if champ:
        out['champion'] = (mk(0, champ=True), weapon)
    if std:
        out['standard'] = (mk(1), weapon)
    if mus:
        out['musician'] = (mk(2), weapon)
    return out


KW = [('', 'sword', False), ('-hand', 'sword', False), ('-shield', 'sword', True), ('-paired', 'paired', False), ('-paired-shield', 'paired', True),
      ('-spear', 'spear', False), ('-spear-shield', 'spear', True)]

# ---------------------------------------------------------------- CORE foot
def war(i, champ=False):
    return A_(i, kind='warrior', ahat='band' if champ else ['feather', 'none', 'feather', 'band'][i % 4], paint=[None, CORAL['b'], None, SKY['b']][i % 4], torc=(i % 2 == 0))


add_unit('tow-ama-warriors', [war(i) for i in range(5)], KW, commands=cmds(lambda i, champ=False: war(i + 1, champ)))


def arch(i, champ=False):
    return A_(i + 1, kind='warrior', ahat=['feather', 'none', 'band', 'feather'][i % 4], slim=0.9, look=[(LEAF, ORNG), (JADE, SUNG), (TEAL, CORAL), (SKY, SUNG)][i % 4])


add_unit('tow-ama-archers', [arch(i) for i in range(5)], [('', 'shortbow', False), ('-ranged', 'shortbow', False), ('-hand', 'shortbow', False)],
         commands=cmds(lambda i, champ=False: arch(i + 2), 'shortbow'))


def skir(i, champ=False):
    return A_(i + 3, kind='warrior', ahat=['none', 'band', 'none', 'feather'][i % 4], slim=0.88, look=[(LEAF, CORAL), (TEAL, ORNG), (JADE, CORAL), (BRN, SUNG)][i % 4], paint=[LEAF['b'], None, CREAMA['b'], None][i % 4], torc=False)


add_unit('tow-ama-skirmishers', [skir(i) for i in range(5)], [('', 'javelins', False), ('-ranged', 'javelins', False), ('-ranged-shield', 'javelins', True), ('-hand', 'sword', False), ('-shield', 'sword', True)],
         commands=cmds(lambda i, champ=False: skir(i + 1), 'javelins', std=False))


def hunt_foot(i, champ=False):
    return A_(i + 2, kind='jag', ahat='band', look=[(ORNG, SUNG), (BRN, SUNG), (CORAL, SUNG)][i % 3])


# ---------------------------------------------------------------- SPECIAL foot
def pir(i, champ=False):
    return A_(i, kind='piranha', ahat='piranha', paint=CREAMA['b'], look=[(CORAL, CREAMA), (TEAL, CORAL), (CORAL, SUNG), (SKY, CORAL)][i % 4], torc=False, wrapc=[SKY, TEAL, CORAL][i % 3])


PK = [('', 'javelins', False), ('-ranged', 'javelins', False), ('-ranged-shield', 'javelins', True), ('-hand', 'sword', False), ('-shield', 'sword', True), ('-paired', 'paired', False)]
add_unit('tow-ama-piranha-warriors', [pir(i) for i in range(5)], PK, commands=cmds(lambda i, champ=False: pir(i + 1)))


def eag(i, champ=False):
    return A_(i + 1, kind='eagle', ahat='eagle', look=[(SKY, SUNG), (BRN, SUNG), (JADE, SUNG), (CORAL, SUNG)][i % 4], wrapc=[SKY, BRN, JADE][i % 3])


EK = [('', 'spear', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-shield', 'sword', True), ('-hand', 'sword', False)]
add_unit('tow-ama-eagle-warriors', [eag(i) for i in range(5)], EK, commands=cmds(lambda i, champ=False: eag(i + 1)))


def jagw(i, champ=False):
    return A_(i, kind='jag', ahat='jaguar', look=[(ORNG, BRN), (BRN, SUNG), (ORNG, SUNG)][i % 3], torc=(i % 2 == 0))


JK = [('', 'sword', True), ('-shield', 'sword', True), ('-hand', 'sword', False), ('-paired', 'paired', False), ('-paired-shield', 'paired', True)]
add_unit('tow-ama-jaguar-warriors', [jagw(i) for i in range(5)], JK, commands=cmds(lambda i, champ=False: jagw(i + 1)))


def pyw(i, champ=False):
    return A_(i + 2, kind='python', ahat='python', slim=0.92, look=[(PYTH, SUNG), (LEAF, CORAL), (JADE, SUNG)][i % 3], wrapc=[PYTH, LEAF, JADE][i % 3], paint=PYTH['d'])


add_unit('tow-ama-python-warriors', [pyw(i) for i in range(5)], [('', 'shortbow', False), ('-ranged', 'shortbow', False), ('-paired', 'paired', False), ('-hand', 'sword', False)],
         commands=cmds(lambda i, champ=False: pyw(i + 1), 'shortbow', std=False))

# ---------------------------------------------------------------- RARE foot
def sgd(i, champ=False):
    return A_(i, kind='armour', ahat='serpent', look=[(JADE, SUNG), (TEAL, SUNG), (JADE, CORAL)][i % 3], wrapc=[JADE, TEAL, JADE][i % 3], slim=1.0)


SK = [('', 'halberd', True), ('-halberd', 'halberd', False), ('-halberd-shield', 'halberd', True), ('-shield', 'sword', True), ('-hand', 'sword', False), ('-paired', 'paired', False)]
add_unit('tow-ama-serpent-guard', [sgd(i) for i in range(5)], SK, commands=cmds(lambda i, champ=False: sgd(i + 1), 'halberd'))
BCREW = A_(2, kind='warrior', ahat='none', look=(BRN, SUNG), style='braids', torc=False)
for j, c in enumerate((BCREW, A_(5, kind='warrior', ahat='band', look=(LEAF, SUNG), torc=False), A_(1, kind='warrior', ahat='feather', look=(CORAL, SUNG), torc=False))):
    SHEET.add('tow-ama-crew' + ('' if j == 0 else f'#v{j}'), kfig(c, 'sword'), B20)

# ---------------------------------------------------------------- CHARACTERS on foot
KITS5 = [('', 'sword'), ('-shield', 'sword'), ('-paired', 'paired'), ('-spear', 'spear'), ('-spear-shield', 'spear'), ('-great', 'great'), ('-halberd', 'halberd'),
         ('-ranged', 'shortbow'), ('-ranged-shield', 'javelins')]
MAT = A_(0, kind='armour', ahat='sun', look=(CORAL, SUNG), hatc=SUNG, hatc2=CORAL, slim=1.0, hair='black', style='braids')
MIS = A_(3, kind='warrior', ahat='feather', look=(JADE, SUNG), hatc=CORAL, hatc2=SUNG, slim=0.96, hair='brown', style='long', paint=SUNG['b'])
for suf, w in KITS5:
    SHEET.add('tow-ama-matriarchs-matriarch' + suf, kfig(MAT, w, 'shield' in suf), B20)
    SHEET.add('tow-ama-matriarchs-mistress' + suf, kfig(MIS, w, 'shield' in suf), B20)
SHEET.add('tow-ama-matriarchs-mistress-standard', kfig(MIS, 'sword', False, 'standard'), B20)
SHEET.add('tow-ama-matriarchs-matriarch-standard', kfig(MAT, 'sword', False, 'standard'), B20)
HPR = A_(1, kind='serpent', ahat='serpent', look=(JADE, SUNG), hair='black', style='braids', slim=1.0)
PRI = A_(4, kind='serpent', ahat='sun', look=(TEAL, SUNG), hair='brown', style='long', slim=0.98, hatc=SUNG)
for k, B in (('serpent-high-priestess', HPR), ('serpent-priestess', PRI)):
    for suf, w in (('', 'staff'), ('-hand', 'sword'), ('-paired', 'paired'), ('-halberd', 'halberd')):
        SHEET.add(f'tow-ama-serpent-priestesses-{k}{suf}', kfig(B, w), B20)
# named characters
THA = A_(0, kind='armour', ahat='sun', look=(CORAL, SUNG), hatc=SUNG, hatc2=CORAL, slim=1.04, hair='black', style='braids', cloak=CORAL)
for suf, w, sh in (('', 'sword', False), ('-shield', 'sword', True), ('-ranged', 'shortbow', False), ('-ranged-shield', 'shortbow', True)):
    SHEET.add('tow-ama-thalestris' + suf, kfig(THA, w, sh), B20)
AZU = A_(3, kind='serpent', ahat='band', look=(SKY, CREAMA), hair='grey', style='long', slim=0.96, skin=A3, hatc=CREAMA)
AZU.main = SKY
SHEET.add('tow-ama-azura', kfig(AZU, 'paired'), B20)
MEL = A_(2, kind='warrior', ahat='feather', look=(LEAF, SUNG), hatc=LEAF, hatc2=SUNG, hair='red', style='braids', slim=0.92)
SHEET.add('tow-ama-melandra-hawkeye', kfig(MEL, 'shortbow'), B20)
PEN = A_(1, kind='python', ahat='python', look=(PYTH, SUNG), hair='black', style='braids', slim=0.94, paint=PYTH['d'])
SHEET.add('tow-ama-penthesilea', kfig(PEN, 'paired'), B20)
LWX = A_(5, kind='serpent', ahat='sun', look=(pal('#3a4a7a', '#181e44', '#7a8ac0'), SUNG), hair='grey', style='long', slim=0.96, skin=A4, hatc=pal('#3a4a7a', '#181e44', '#7a8ac0'))
SHEET.add('tow-ama-lwaxana', kfig(LWX, 'staff'), B20)


# ---------------------------------------------------------------- BIG: beasts and mounts
def add_big(key, fn, base, ov, vs=()):
    BIGS.add(key, fn, base, ov, canvas(base, ov))
    for j, v in enumerate(vs, 1):
        BIGS.add(f'{key}#v{j}', v, base, ov, canvas(base, ov))


def jaguar_art(o, coat=JAGC, ring='#2a1808'):
    """a jaguar on the 650 x 1083 lion canvas, head DOWN: rosettes over the coat"""
    I.tiger_art(o, coat, coat['d'])
    for row, y in enumerate(range(450, 730, 40)):
        for x in ((-96, -50, 0, 50, 96) if row % 2 == 0 else (-72, -24, 24, 72)):
            rosette(o, 325 + x, y + (x % 7), 12, coat['b'], ring)
    for (x, y) in ((384, 342), (338, 262), (356, 196)):   # rosettes on the tail
        rosette(o, x, y, 9, coat['b'], ring)
    return o


def blanket(a, i, x0=150, x1=250, y0=300, y1=430):
    m, s = LOOKS[i % 6]
    a.blob([(x0, y0), (x1, y0), (x1 + 4, y1), (x0 - 4, y1)], m['b'], m['d'], m['l'], sharp=True, ink=4)
    a.line([(x0, y1 - 18), (x1, y1 - 18)], 6, s['b'])
    for x in (176, 224):
        a.line([(x, y0 + 6), (x, y1 - 24)], 3, s['d'])


def rider_on(a, B, weapon, role, cx=200, cy=350, k=0.74, shield=False):
    B.nolegs = True
    f = kfig(B, weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


def lance(a, x=118):
    a.tube([(x, 270), (x - 22, 690)], 9, WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob([(x - 30, 678), (x - 22, 722, 1), (x - 14, 678)], STEEL['b'], STEEL['d'], STEEL['l'], sharp=True, ink=3)
    a.blob([(x - 24, 640), (x - 22, 680), (x - 8, 660)], CORAL['b'], CORAL['d'], None, sharp=True, ink=2)


def jaguar_mount(coat=JAGC, ring='#2a1808'):
    o = fresh(650, 1083, Big(1, 1))
    jaguar_art(o, coat, ring)
    return o


def culchan_art(a, plum, i=0):
    """a culchan (terror bird), head DOWN on 400 x 800"""
    for s in (-1, 1):   # long scaly legs, big talons splayed forward
        a.tube([(200 + s * 40, 330), (200 + s * 70, 400), (200 + s * 66, 470)], 22, '#c8a060', '#7a5a2a', '#e8c88a', smoothc=True)
        for d in (-1, 0, 1):
            a.blob([(200 + s * 66 + d * 12 - 6, 470), (200 + s * 66 + d * 24, 510, 1), (200 + s * 66 + d * 12 + 6, 470)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    for k in range(7):   # a fan of tail feathers
        t = math.radians(-40 + k * 13)
        a.tube([(200, 200), (200 + 90 * math.sin(t), 90 - 40 * math.cos(t) + 80)], 22, plum['d'], '#1a1a1a', plum['b'])
    a.blob(ell(200, 320, 78, 118, 16), plum['b'], plum['d'], plum['l'])
    for s in (-1, 1):   # small wings folded at the sides
        a.blob([(200 + s * 66, 260), (200 + s * 100, 340), (200 + s * 80, 420), (200 + s * 56, 400)], plum['d'], '#1a1a1a', plum['b'], ink=3)
    for y in range(240, 420, 36):
        a.line([(150, y), (180, y + 8)], 4, plum['d']); a.line([(250, y), (220, y + 8)], 4, plum['d'])
    a.tube([(200, 420), (200, 520), (204, 590)], 44, plum['b'], plum['d'], plum['l'], smoothc=True)   # the neck
    a.blob([(160, 600), (240, 600), (244, 660), (204, 730, 1), (164, 660)], plum['b'], plum['d'], plum['l'], ink=4)   # a huge head
    a.blob([(180, 660), (228, 660), (214, 740), (204, 770, 1), (196, 740)], '#e8c070', '#8a5a18', '#ffe8a0', ink=4)   # the hooked beak
    for s in (-1, 1):
        a.dot(200 + s * 32, 630, 6, '#ffcc30', ink=2); a.dot(200 + s * 32, 630, 2.5, INK)
    for j, c in enumerate((CORAL, SUNG, SKY, CORAL, SUNG)):   # a feather crest
        a.blob([(200 + (j - 2) * 14 - 7, 600), (200 + (j - 2) * 20, 560, 1), (200 + (j - 2) * 14 + 7, 600)], c['b'], c['d'], c['l'], sharp=True, ink=2)


PLUMS = [pal('#3a8a72', '#14463a', '#76c4a8'), pal('#c8503a', '#6a2012', '#f08a70'), pal('#3a62b0', '#182e68', '#78a0e8'), pal('#d8a82a', '#7a5a0a', '#f8d870')]


def saurian_art(o, p):
    """a cold one on the lion canvas, head DOWN"""
    o.tube([(325, 440), (360, 330), (310, 230), (340, 130)], 56, p['b'], p['d'], p['l'], smoothc=True)   # a thick tail
    four_legs(o, 325, p, BONE)
    o.blob(ell(325, 580, 100, 190, 16), p['b'], p['d'], p['l'])
    for y in range(440, 740, 40):   # a spine of plates
        o.blob([(325 - 12, y), (325, y - 30, 1), (325 + 12, y)], CORAL['b'], CORAL['d'], None, sharp=True, ink=3)
    o.blob(ell(325, 610, 52, 140, 14), pal('#d8c890', '#8a7a48', '#f4ecc0')['b'], '#8a7a48', '#f4ecc0', ink=3)
    o.tube([(325, 740), (325, 820)], 80, p['b'], p['d'], p['l'])
    dragon_head(o, (325, 850), (0, 1), p, horns=BONE, size=0.78)


COLDS = [pal('#6a8a5a', '#2c4a22', '#a0c490'), pal('#4a7a8a', '#1c424e', '#86b8c8'), pal('#8a7a4a', '#463a18', '#bcae7a'), pal('#7a4a6a', '#3a1a30', '#b484a4')]


def terradon_art(a, p, cx=360, y=330):
    wings(a, cx, y, p=p, small=True)
    a.blob(ell(cx, y + 20, 44, 110, 14), p['b'], p['d'], p['l'])
    a.tube([(cx, y + 100), (cx, y + 180), (cx, y + 230)], 34, p['b'], p['d'], p['l'], smoothc=True)
    a.blob([(cx - 26, y + 220), (cx + 26, y + 220), (cx + 12, y + 330), (cx, y + 350, 1), (cx - 12, y + 330)], p['b'], p['d'], p['l'], ink=4)   # a long toothy beak
    a.blob([(cx - 20, y + 180), (cx + 20, y + 180), (cx, y + 60)], '#e8c070', '#8a5a18', None, sharp=True, ink=3)
    for s in (-1, 1):
        a.dot(cx + s * 16, y + 230, 4, '#ffcc30', ink=1)
    a.blob([(cx - 14, y - 90), (cx, y - 170, 1), (cx + 14, y - 90)], CORAL['b'], CORAL['d'], None, sharp=True, ink=3)   # a tail vane
    a.tube([(cx, y - 80), (cx, y - 120)], 8, p['d'], p['d'])


TERRS = [pal('#5a9a8a', '#245046', '#92d0c0'), pal('#c8704a', '#6a2e14', '#f0a888'), pal('#6a7ac0', '#2a3470', '#a4b0ec'), pal('#a8a04a', '#545018', '#d8d286')]


def mounted(mount, weapon='sword', role=None, i=0, look=None, shield=False):
    def draw():
        if mount == 'terradon':
            a = Big(720, 720)
            a.shadow(360, 360, 300, 260)
            terradon_art(a, TERRS[i % 4])
            B = look or A_(i)
            rider_on(a, B, weapon, role, cx=360, cy=330, k=0.52, shield=shield)
            return a
        a = Big(400, 800)
        a.shadow(200, 400, 92, 330)
        B = look or A_(i)
        if mount == 'jaguar':
            o = jaguar_mount(JAGC if i % 4 else JAGC)
            embed(a, o, 200, 400, 325, 541, 0.74)
            blanket(a, i, 160, 240, 330, 430)
            rider_on(a, B, weapon, role, cy=380)
        elif mount == 'blackfang':
            o = jaguar_mount(BLKJ, '#0a0a0e')
            embed(a, o, 200, 400, 325, 541, 0.74)
            blanket(a, 2, 160, 240, 330, 430)
            rider_on(a, B, weapon, role, cy=380)
        elif mount == 'culchan':
            culchan_art(a, PLUMS[i % 4], i)
            blanket(a, i, 160, 240, 290, 380)
            rider_on(a, B, weapon, role, cy=330)
        elif mount == 'coldone':
            o = fresh(650, 1083, a)
            saurian_art(o, COLDS[i % 4])
            embed(a, o, 200, 400, 325, 541, 0.74)
            blanket(a, i, 160, 240, 330, 430)
            rider_on(a, B, weapon, role, cy=380)
        if weapon == 'spear':
            lance(a)
        return a
    return draw


def cav(base_key, mount, kits, mk_look, n=4, cmdkit='sword'):
    base = (40, 40) if mount == 'terradon' else HB
    ov = 1.8 if mount == 'terradon' else 1.6
    for suf, w, sh in kits:
        add_big(base_key + suf, mounted(mount, w, None, 0, mk_look(0), sh), base, ov, [mounted(mount, w, None, i, mk_look(i), sh) for i in range(1, n)])
    add_big(base_key + '-champion', mounted(mount, cmdkit, 'champion', 1, mk_look(5)), base, ov)
    if mount != 'terradon':
        add_big(base_key + '-standard', mounted(mount, cmdkit, 'standard', 2, mk_look(6)), base, ov)
        add_big(base_key + '-musician', mounted(mount, cmdkit, 'musician', 3, mk_look(7)), base, ov)


CKITS = [('', 'spear', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-shield', 'sword', True), ('-hand', 'sword', False),
         ('-ranged', 'shortbow', False), ('-ranged-shield', 'javelins', True)]


def hl(i):
    return A_(i + 1, kind='warrior', ahat=['feather', 'band', 'feather', 'none'][i % 4], look=[(ORNG, SUNG), (LEAF, SUNG), (CORAL, SUNG), (TEAL, SUNG)][i % 4])


def cl(i):
    return A_(i + 2, kind='warrior', ahat=['feather', 'feather', 'band', 'feather'][i % 4], look=[(SKY, SUNG), (CORAL, SUNG), (JADE, SUNG), (ORNG, SUNG)][i % 4])


def nl(i):
    return A_(i + 3, kind='armour', ahat=['band', 'feather', 'sun', 'feather'][i % 4], look=[(JADE, SUNG), (CORAL, SUNG), (TEAL, SUNG), (MAGN, SUNG)][i % 4])


def tl(i):
    return A_(i + 4, kind='warrior', ahat=['feather', 'band', 'feather', 'none'][i % 4], slim=0.8, look=[(SKY, SUNG), (TEAL, CORAL), (MAGN, SUNG), (LEAF, ORNG)][i % 4])


cav('tow-ama-huntresses', 'jaguar', [('', 'spear', False), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-ranged', 'shortbow', False), ('-ranged-shield', 'javelins', True),
                                      ('-shield', 'sword', True), ('-hand', 'sword', False)], hl)
cav('tow-ama-culchan-riders', 'culchan', CKITS, cl)
cav('tow-ama-cold-one-riders', 'coldone', [('', 'sword', True), ('-shield', 'sword', True), ('-hand', 'sword', False), ('-spear', 'spear', False), ('-spear-shield', 'spear', True)], nl)
cav('tow-ama-terradon-riders', 'terradon', [('', 'sword', False), ('-hand', 'sword', False), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True),
                                            ('-ranged', 'shortbow', False), ('-ranged-shield', 'javelins', True)], tl, n=3)

# character mounts
LORD = A_(0, kind='armour', ahat='sun', look=(CORAL, SUNG), hatc=SUNG, hatc2=CORAL, hair='black', style='braids')
for nm, mt in (('jaguar', 'jaguar'), ('culchan', 'culchan'), ('coldone', 'coldone')):
    add_big(f'tow-ama-{nm}-champion', mounted(mt, 'sword', 'champion', 0, LORD), HB, 1.6)
add_big('tow-ama-terradon-champion', mounted('terradon', 'sword', 'champion', 0, LORD), (40, 40), 1.8)
LYS = A_(4, kind='armour', ahat='feather', look=(TEAL, SUNG), hair='black', style='braids', slim=0.8, hatc=TEAL, hatc2=SUNG)
add_big('tow-ama-lysippe', mounted('blackfang', 'sword', None, 0, LYS), HB, 1.6)


# ---------------------------------------------------------------- jaguar hunting pack (25 x 25), beastmistress, jaguar pack animals
def jag_tok(i):
    def draw():
        a = Big(400, 400)
        a.shadow(200, 200, 90, 150)
        coat = [JAGC, BLKJ, pal('#d0a860', '#7a5a28', '#f0d298'), JAGC][i % 4]
        o = jaguar_mount(coat, '#0a0a0e' if coat is BLKJ else '#2a1808')
        embed(a, o, 200, 200, 325, 541, 0.5, drop_shadow=True)
        return a
    return draw


add_big('tow-ama-jaguar-hunting-pack', jag_tok(0), B25, 1.6, [jag_tok(i) for i in (1, 2, 3)])


def handler():
    def draw():
        a = Big(400, 400)
        a.shadow(200, 200, 90, 150)
        embed(a, kfig(A_(1, kind='jag', ahat='jaguar', look=(ORNG, BRN)), 'paired')(), 200, 200, 200, 225, 0.95, drop_shadow=True)
        return a
    return draw


add_big('tow-ama-jaguar-hunting-pack-champion', handler(), B25, 1.6)


# ---------------------------------------------------------------- snake swarms (40 x 40)
def swarm(seed=0):
    def draw():
        a = Big(520, 520)
        a.shadow(260, 260, 200, 200)
        cols = [pal('#4a9a3a', '#1e4a14', '#88cc6a'), pal('#d8a82a', '#7a5a0a', '#f4d870'), pal('#c8402a', '#6a1a0e', '#f08a70'), pal('#2a6a8a', '#10384a', '#6aa8c8')]
        for k in range(9):
            ph = seed * 1.7 + k * 2.4
            c = cols[(k + seed) % 4]
            x0, y0 = 260 + 150 * math.cos(ph) * 0.8, 260 + 150 * math.sin(ph * 1.3) * 0.8
            pts = []
            for j in range(7):
                t = j / 6
                pts.append((x0 + 130 * math.cos(ph + 2.0) * t + 36 * math.sin(t * 9 + ph), y0 + 130 * math.sin(ph + 2.0) * t + 36 * math.cos(t * 9 + ph)))
            a.tube(pts, 20, c['b'], c['d'], c['l'], smoothc=True)
            hx, hy = pts[-1]
            a.blob(ell(hx, hy, 15, 12, 10), c['b'], c['d'], c['l'], ink=3)
            a.dot(hx - 5, hy - 3, 2.5, '#ffe030'); a.dot(hx + 5, hy - 3, 2.5, '#ffe030')
            a.line([(hx, hy + 10), (hx, hy + 22)], 2, CORAL['b'])
        return a
    return draw


add_big('tow-ama-snake-swarms', swarm(0), (40, 40), 1.3, [swarm(i) for i in (1, 2, 3)])


# ---------------------------------------------------------------- big infantry: sentinels, gorols, Avatar of Rigg (40 x 40)
def embed_fig(B, weapon, w, h, k, shield=False, role=None, extra=None):
    def draw():
        a = Big(w, h)
        a.shadow(w / 2, h / 2, w * 0.4, h * 0.4)
        if extra:
            extra(a, w / 2, h / 2, k, 'back')
        embed(a, kfig(B, weapon, shield, role)(), w / 2, h / 2, 200, 245, k, drop_shadow=True)
        if extra:
            extra(a, w / 2, h / 2, k, 'front')
        return a
    return draw


def sentinel(i=0):
    return A_(i, kind='stone', ahat='spear', slim=1.15, skin=STONEP, look=[(STONEP, JADE), (STONEP, SUNG), (STONEP, TEAL)][i % 3], style='short', torc=False, hair='grey')


for B in range(3):
    pass
for suf, w in (('', 'sword'), ('-hand', 'sword'), ('-great', 'great')):
    add_big('tow-ama-ancient-sentinels' + suf, embed_fig(sentinel(0), w, 520, 520, 1.3), (40, 40), 1.3, [embed_fig(sentinel(i), w, 520, 520, 1.3) for i in (1, 2)])
add_big('tow-ama-ancient-sentinels-champion', embed_fig(sentinel(1), 'sword', 520, 520, 1.3, role='champion'), (40, 40), 1.3)

GFUR = [pal('#5a4a3a', '#2a2018', '#8a7660'), pal('#3a3a40', '#141418', '#6a6a74'), pal('#7a5a3a', '#3a2a14', '#a88a60')]


def gorol(v=0, weapon=None, armour=False, leader=False):
    def draw():
        a = Big(520, 520)
        c = GFUR[v % 3]
        a.shadow(260, 270, 200, 190)
        for s in (-1, 1):   # long knuckling arms
            a.tube([(260 + s * 110, 220), (260 + s * 170, 320), (260 + s * 150, 410)], 56, c['b'], c['d'], c['l'], smoothc=True)
            a.blob(ell(260 + s * 150, 424, 36, 32, 12), c['b'], c['d'], c['l'], ink=4)
            for d in (-16, 0, 16):
                a.dot(260 + s * 150 + d, 448, 8, '#1a1410', ink=1)
        if weapon:   # a great club in the right fist
            a.tube([(404, 430), (420, 540)], 26, WOOD['b'], WOOD['d'], WOOD['l'])
            a.blob(ell(424, 520, 24, 30, 10), WOOD['b'], WOOD['d'], WOOD['l'], ink=3)
        a.blob(ell(260, 250, 104, 96, 18), c['b'], c['d'], c['l'])
        for (x, y) in ((-70, 200), (60, 190), (80, 270), (-80, 280), (0, 300), (0, 220)):
            a.line([(260 + x - 14, y), (260 + x + 14, y + 14)], 6, c['d'])
        if armour:   # a light jaguar-hide jerkin
            a.blob([(170, 180), (350, 180), (340, 300), (260, 320, 1), (180, 300)], JAGC['b'], JAGC['d'], JAGC['l'], ink=3)
            for (x, y) in ((210, 220), (300, 230), (260, 270)):
                rosette(a, x, y, 8, JAGC['d'])
        a.blob(ell(260, 330, 66, 58, 12), c['l'], c['d'], c['l'], ink=4)   # a bare face, heavy brow
        a.line([(220, 332), (300, 332)], 8, c['d'])
        for s in (-1, 1):
            a.dot(260 + s * 18, 344, 6, '#ffcc33', ink=2); a.dot(260 + s * 18, 344, 2.5, INK)
        a.line([(236, 372), (260, 380), (284, 372)], 5, c['d'])
        a.blob([(236, 366), (244, 384, 1), (252, 366)], '#f6f2e6', '#a8a498', None, sharp=True, ink=1)
        a.blob([(268, 366), (276, 384, 1), (284, 366)], '#f6f2e6', '#a8a498', None, sharp=True, ink=1)
        if leader:
            a.line([(200, 312), (320, 312)], 8, GOLD['b'])
            for j in range(5):
                a.blob([(200 + j * 28, 296), (210 + j * 28, 262, 1), (220 + j * 28, 296)], (CORAL, SUNG, SKY, CORAL, SUNG)[j]['b'], '#5a2a10', None, sharp=True, ink=2)
        return a
    return draw


for suf, w, ar in (('', None, False), ('-hand', None, False), ('-great', 1, False)):
    add_big('tow-ama-gorols' + suf, gorol(0, w, ar), (40, 40), 1.3, [gorol(i, w, ar) for i in (1, 2)])
add_big('tow-ama-gorols-champion', gorol(2, 1, True, True), (40, 40), 1.3)

RIGG = A_(0, kind='god', ahat='sun', look=(TEAL, SUNG), skin=pal('#3a8aa8', '#164a62', '#7ac4de'), hair='black', style='long', slim=1.2, hatc=SUNG, torc=True)
RIGG.up = RIGG.fore = RIGG.skin


def rigg_extra(a, c, y, k, layer):
    if layer == 'back':
        for j in range(12):   # a halo of rippling water and fire
            t = math.radians(j * 30)
            col = (TEAL, SKY, SUNG)[j % 3]
            a.blob([(c + 150 * math.cos(t - 0.12), y + 150 * math.sin(t - 0.12)), (c + 215 * math.cos(t), y + 215 * math.sin(t), 1), (c + 150 * math.cos(t + 0.12), y + 150 * math.sin(t + 0.12))], col['b'], col['d'], col['l'], sharp=True, ink=2)


add_big('tow-ama-avatar-of-rigg', embed_fig(RIGG, 'sword', 520, 520, 1.3, extra=rigg_extra), (40, 40), 1.3)
add_big('tow-ama-avatar-of-rigg-hand', embed_fig(RIGG, 'sword', 520, 520, 1.3, extra=rigg_extra), (40, 40), 1.3)

# ---------------------------------------------------------------- bolt thrower (50 x 50)
def bolt_tok():
    def draw():
        a = Big(650, 650)
        a.shadow(325, 325, 240, 270)
        embed(a, M.bolt_thrower(wood=pal('#8a5a30', '#4a2a10', '#b88a58'), metal=pal('#c89a3a', '#6a4a14', '#ecc878'), deco=None)(), 325, 325, 325, 487, 0.66, drop_shadow=True)
        return a
    return draw


add_big('tow-ama-bolt-thrower', bolt_tok(), (50, 50), 1.3)


# ---------------------------------------------------------------- 50 x 100: stegadon, swamp python, great wyrm
def stegadon(i=0, rider=None):
    def draw():
        a = Big(650, 1300)
        a.shadow(325, 650, 270, 560)
        p = [pal('#4a8a62', '#1c4a2e', '#86c49a'), pal('#4a7a9a', '#1c3e56', '#86b4d2'), pal('#8a7a4a', '#463a18', '#bcae7a')][i % 3]
        o = fresh(650, 1083, a)
        o.tube([(325, 440), (365, 330), (300, 220), (330, 120)], 70, p['b'], p['d'], p['l'], smoothc=True)
        four_legs(o, 325, p, BONE, front=420, back=700)
        o.blob(ell(325, 580, 130, 210, 16), p['b'], p['d'], p['l'])
        for y in range(440, 760, 36):
            for s in (-1, 1):
                o.blob([(325 + s * 100, y), (325 + s * 130, y - 20, 1), (325 + s * 120, y + 14)], BONE['b'], BONE['d'], None, sharp=True, ink=2)
        # the great bony frill behind the head, spiked, with painted eyes
        fr = [(325 - 170, 760), (325 - 150, 840, 1), (325 - 90, 800), (325 - 60, 880, 1), (325, 810), (325 + 60, 880, 1), (325 + 90, 800), (325 + 150, 840, 1), (325 + 170, 760), (325 + 100, 720), (325 - 100, 720)]
        o.blob(fr, CORAL['b'], CORAL['d'], CORAL['l'], sharp=True, ink=4)
        o.dot(325, 780, 16, SUNG['b'], ink=3); o.dot(325 - 70, 770, 10, TEAL['b'], ink=2); o.dot(325 + 70, 770, 10, TEAL['b'], ink=2)
        o.tube([(325, 770), (325, 840)], 100, p['b'], p['d'], p['l'])
        dragon_head(o, (325, 880), (0, 1), p, horns=BONE, size=1.0)
        o.blob([(325 - 16, 960), (325, 1030, 1), (325 + 16, 960)], BONE['b'], BONE['d'], BONE['l'], sharp=True, ink=3)   # nose horn
        embed(a, o, 325, 650, 325, 541, 1.1)
        # the howdah: a plank platform, a giant bow at the front and the Amazon crew
        a.blob([(238, 420), (412, 420), (420, 760), (230, 760)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=4)
        a.blob([(252, 436), (398, 436), (406, 744), (244, 744)], LEAF['b'], LEAF['d'], LEAF['l'], sharp=True, ink=3)
        for y in (500, 580, 660):
            a.line([(252, y), (398, y)], 6, SUNG['b'])
        a.line([(210, 660), (440, 660)], 12, WOOD['d'])   # the giant bow's arms across the front
        a.line([(210, 660), (325, 740), (440, 660)], 4, '#e8e2d0')
        a.tube([(325, 740), (325, 560)], 9, METAL['b'], METAL['d'], METAL['l'])
        for j, (x, y) in enumerate(((290, 500), (362, 500), (325, 600))):
            rider_big(a, A_(j + 1, kind='warrior', ahat=['feather', 'band', 'none'][j]), 'javelins' if j < 2 else 'sword', x, y, 0.46)
        if rider:
            rider_big(a, rider, 'sword', 325, 540, 0.5, 'champion')
        return a
    return draw


def rider_big(a, B, weapon, cx, cy, k, role=None, shield=False):
    B.nolegs = True
    f = kfig(B, weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


add_big('tow-ama-stegadon', stegadon(0), (50, 100), 1.3, [stegadon(1), stegadon(2)])
add_big('tow-ama-stegadon-champion', stegadon(0, LORD), (50, 100), 1.3)


def python_art(seed=0):
    def draw():
        a = Big(650, 1300)
        a.shadow(325, 650, 270, 560)
        p = PYTH if seed == 0 else pal('#3a6a6a', '#143a3a', '#76a8a6')
        pts = [(380, 90), (180, 200), (470, 330), (170, 480), (470, 640), (190, 800), (420, 940), (325, 1090)]
        a.tube(pts, 150, p['d'], '#102008', p['b'], smoothc=True)
        a.tube(pts, 118, p['b'], p['d'], p['l'], smoothc=True)
        for k in range(1, len(pts) - 1):   # diamond pattern along the back
            x, y = pts[k]
            a.blob([(x - 30, y), (x, y - 26, 1), (x + 30, y), (x, y + 26, 1)], p['d'], '#102008', None, sharp=True, ink=2)
            a.blob(ell(x, y, 10, 9, 8), CORAL['b'], CORAL['d'], None, ink=1)
        # the head, DOWN, tongue out
        a.blob([(325 - 70, 1090), (325 + 70, 1090), (325 + 50, 1190), (325, 1230, 1), (325 - 50, 1190)], p['b'], p['d'], p['l'], ink=5)
        for s in (-1, 1):
            a.dot(325 + s * 46, 1130, 10, '#ffd030', ink=2); a.dot(325 + s * 46, 1130, 4, INK)
            a.blob([(325 + s * 20, 1200), (325 + s * 24, 1232, 1), (325 + s * 30, 1196)], '#f6f2e6', '#a8a498', None, sharp=True, ink=1)
        a.line([(325, 1230), (325, 1270), (305, 1288)], 5, CORAL['b']); a.line([(325, 1270), (345, 1288)], 5, CORAL['b'])
        return a
    return draw


add_big('tow-ama-amaxon-swamp-python', python_art(0), (50, 100), 1.3, [python_art(1)])
WYRM = pal('#2e8a62', '#124a32', '#6cc0a0')
add_big('tow-ama-great-wyrm-champion', dragon(1, WYRM, pal('#d8c070', '#8a7430', '#f4e8a0'), True, None, pal('#3aa07a', '#14583e', '#78d0aa')), (50, 100), 1.3)

import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('ama', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
