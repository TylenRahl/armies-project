# ALBION (Warhammer Armies Project 9th edition) as TOKENS. A misty Celtic / ancient-British human army drawn on the shared human figure
# (tow_humans.Human + tow_redraw_emp.figure): woad-painted bare chests with blue spirals, tartan trews and sashes, gold torcs, long
# red / blond hair and moustaches, round hide shields, bronze horned helms, druids in robes and antlers. Horses from tow_woc_big.horse;
# the elk, centaur, chariot, mastodon, giants, fenbeasts and pixies are drawn here.
#
#   python3 tools/art/tow_redraw_alb.py svg ; tools/art/token-svg/shot.sh tools/art/token-alb <h> ; python3 tools/art/tow_redraw.py write alb
#   python3 tools/art/tow_redraw_alb.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-alb-big <h>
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
from tow_woc_big import Big, embed, horse, fresh, MANE, BAY, hound

B20 = (20, 20)
B25 = (25, 25)
HB = (25, 50)


def canvas(base, ov):
    return round(base[0] * ov * 10), round(base[1] * ov * 10)


# ---------------------------------------------------------------- palette
TGRN = pal('#3e7a4a', '#1e4a28', '#76b282')
TRED = pal('#a8402e', '#5e1a12', '#d87a62')
TBLU = pal('#3a5ea8', '#1c3264', '#7a9ee0')
TOCH = pal('#c89a3a', '#7a5214', '#f0cc70')
TPUR = pal('#7a4a8a', '#3a1a52', '#b490c4')
TTEAL = pal('#2e8a88', '#124c4a', '#6ac0bc')
TBRN = pal('#7a5a3a', '#3e2a14', '#aa8a62')
TGRY = pal('#8a8a84', '#4a4a46', '#bcbcb4')
LIN = pal('#e8e0c8', '#a89c7c', '#fffaea')
WOADP = pal('#2c52a8', '#14286a', '#5e84d8')
WOADC = '#2a4ea6'
BARK = pal('#6a5a3a', '#3a2e18', '#9a8860')
MOSS = pal('#5a8a3a', '#2c4a1c', '#90c068')
BRONZ = pal('#b88a3a', '#6a4a14', '#ecc878')
LEATB = pal('#7a5030', '#3e2412', '#aa7a52')
MAILC = pal('#9aa2ac', '#4a525c', '#d0d8e2')
S1 = pal('#ecc8a8', '#b08a6a', '#fde8d0')   # pale
S2 = pal('#dca07c', '#a46a48', '#f4c8a4')   # ruddy
S3 = pal('#f0d4b4', '#b8946e', '#fff0dc')   # fair
S4 = pal('#c89468', '#8a5e3a', '#e8bc90')   # weathered
SKINS = [S1, S2, S3, S4, S1, S2]
HAIRS = ['red', 'blond', 'brown', 'red', 'black', 'blond']
TARTS = [(TGRN, TRED), (TRED, TOCH), (TBLU, TGRN), (TOCH, TBRN), (TTEAL, TRED), (TBRN, TGRN)]
HORSE_COATS = I.COATS
GOLDT = GOLD


def spiral(a, cx, cy, r, turns=2.0, col=WOADC, w=4, rot=0.0, flip=1):
    pts = []
    for k in range(17):
        t = k / 16
        ang = rot + flip * t * turns * 2 * math.pi
        pts.append((cx + r * t * math.cos(ang), cy + r * t * math.sin(ang)))
    a.line(pts, w, col, smoothc=True)


class Alb(Human):
    """An Albion figure. kind: bare (woad-painted chest) | paint (all blue) | tunic (linen and leather) | mail | robe (druid) | bark (Viridian Lord).
    ahat: none | band | helm | hood | wreath | antlers | wolf | leaf | circlet.  style: long | braids | spikes | short."""

    def __init__(self, main=TGRN, second=TRED, kind='bare', hair='red', style='long', ahat='none', skin=S1, slim=1.0, woad=True, beard=False,
                 stache=True, cloak=None, sash=None, trews=True, torc=True, robec=None, hatc=None, shieldc=None, bare_legs=False):
        super().__init__(main, second, plate=None, hat='none', hair=hair, skin=skin, slim=slim, cloak=cloak, robe=False, beard=beard)
        self.kind, self.style, self.ahat, self.woad, self.stache, self.sash = kind, style, ahat, woad, stache, sash
        self.trews, self.torc, self.robec, self.hatc, self.bare_legs = trews, torc, robec or LIN, hatc, bare_legs
        self.up = self.fore = skin
        if kind == 'paint':
            self.up = self.fore = WOADP
        if kind == 'robe':
            self.up = self.robec
        self.gaunt = LEATB if kind in ('mail', 'tunic') else None
        self.shield_face, self.shield_rim = (shieldc or main), BRONZ
        self.flag = (main, second)
        self.iplume = False

    def back(self, a):
        super().back(a)
        if self.sash and self.sash is not True:   # a tall standard pole on the back
            pass

    def body(self, a):
        w = 70 * self.slim
        k = self.kind
        if k == 'robe':
            if not self.nolegs:
                a.blob([(200 - w, 200), (200 + w, 200), (200 + w * 1.2, 286), (200, 306), (200 - w * 1.2, 286)], self.robec['b'], self.robec['d'], self.robec['l'])
                a.line([(200, 236), (200, 300)], 4, self.robec['d'])
            torso(a, 200, 208, w, 54, self.robec)
            a.line([(200 - w * 0.5, 190), (200, 214), (200 + w * 0.5, 190)], 5, self.main['b'])
            a.line([(200, 214), (200, 262)], 4, self.main['d'])
            belt(a, 252, w * 0.9, LEATB, GOLD)
            return
        if not self.nolegs:
            lp = self.main if self.trews else self.skin
            if k == 'bark':
                lp = BARK
            elif k == 'paint':
                lp = self.main if self.trews else WOADP
            legs(a, (178, 272), (222, 272), lp, LEATB, hipL=(184, 236), hipR=(216, 236), w=26 * self.slim)
            if self.trews and k != 'bark':   # tartan checks on the trews
                for (x0, x1, y) in ((166, 194, 250), (166, 194, 262), (206, 234, 250), (206, 234, 262)):
                    a.line([(x0, y), (x1, y)], 3, self.second['b'])
                for x in (180, 220):
                    a.line([(x, 240), (x, 274)], 3, self.second['d'])
        tp = {'bare': self.skin, 'paint': WOADP, 'tunic': LIN, 'mail': LIN, 'bark': BARK}[k]
        torso(a, 200, 208, w, 54, tp)
        if k == 'bare' and self.woad:   # woad tattoos: a spiral on each breast, a line between
            spiral(a, 200 - w * 0.34, 214, 15, 2.2, rot=0.5)
            spiral(a, 200 + w * 0.34, 214, 15, 2.2, rot=2.6, flip=-1)
            a.line([(200, 190), (200, 246)], 3, WOADC)
            a.line([(200 - 18, 238), (200, 248), (200 + 18, 238)], 3, WOADC)
        elif k == 'paint':
            spiral(a, 200 - w * 0.34, 214, 15, 2.2, '#e8f0ff', 3, 0.5)
            spiral(a, 200 + w * 0.34, 214, 15, 2.2, '#e8f0ff', 3, 2.6, -1)
        elif k == 'tunic':
            a.blob([(200 - w * 0.6, 192), (200 + w * 0.6, 192), (200 + w * 0.5, 252), (200, 262, 1), (200 - w * 0.5, 252)], LEATB['b'], LEATB['d'], LEATB['l'])
            for y in (206, 222, 238):
                a.line([(200 - w * 0.4, y), (200 + w * 0.4, y)], 3, LEATB['d'])
        elif k == 'mail':
            a.blob([(200 - w * 0.62, 190), (200 + w * 0.62, 190), (200 + w * 0.56, 262), (200, 272, 1), (200 - w * 0.56, 262)], MAILC['b'], MAILC['d'], MAILC['l'])
            for y in range(202, 262, 12):
                for x in range(-3, 4):
                    a.dot(200 + x * w * 0.17 + (6 if (y // 12) % 2 else 0), y, 3, MAILC['d'])
        elif k == 'bark':
            for (x, y) in ((-0.4, 200), (0.35, 214), (-0.2, 238), (0.45, 240)):
                a.line([(200 + w * x - 10, y), (200 + w * x + 8, y + 12)], 4, BARK['d'])
            for (x, y) in ((-0.45, 196), (0.5, 230), (0.0, 254)):
                a.blob(ell(200 + w * x, y, 12, 8, 8), MOSS['b'], MOSS['d'], MOSS['l'], ink=2)
        # the plaid: a tartan sash from the right shoulder to the left hip, pinned with a brooch
        if k != 'bark':
            a.blob([(152, 178), (186, 172), (266, 244), (244, 266)], self.main['b'], self.main['d'], self.main['l'], sharp=True, ink=3)
            for t in (0.25, 0.5, 0.75):
                p = (152 + (244 - 152) * t, 178 + (266 - 178) * t)
                q = (186 + (266 - 186) * t, 172 + (244 - 172) * t)
                a.line([p, q], 3, self.second['b'])
            a.dot(160, 186, 6, GOLD['b'], ink=2)
        belt(a, 252, w * 0.9, LEATB, GOLD)
        if k in ('bare', 'paint', 'tunic', 'mail') and not self.nolegs:   # a short kilt hem
            a.blob([(200 - w * 0.5, 262), (200 + w * 0.5, 262), (200 + w * 0.56, 280), (200, 286), (200 - w * 0.56, 280)], self.main['b'], self.main['d'], self.main['l'], ink=3)
            a.line([(200 - w * 0.5, 272), (200 + w * 0.5, 272)], 3, self.second['b'])

    def shoulders(self, a):
        for s in (-1, 1):
            x = 200 + s * 66 * self.slim
            sp = {'bare': self.skin, 'paint': WOADP, 'tunic': LIN, 'mail': MAILC, 'bark': BARK, 'robe': self.robec}[self.kind]
            a.blob(ell(x, 188, 28 * self.slim, 24, 12), sp['b'], sp['d'], sp['l'])
            if self.kind == 'bare' and self.woad:
                spiral(a, x, 188, 11, 1.6, WOADC, 3, 1.0 * s)
            if self.kind == 'mail':
                a.blob(ell(x, 186, 20 * self.slim, 15, 10), LEATB['b'], LEATB['d'], LEATB['l'], ink=2)

    def top(self, a):
        self.shoulders(a)
        r = 34 * min(1.0, self.slim + 0.1)
        x, y = 200, 186
        hp = self.hairp
        if self.style == 'long':   # long hair falling behind onto the shoulders
            a.blob([(x - r * 1.0, y), (x + r * 1.0, y), (x + r * 1.25, y + r * 1.5), (x, y + r * 1.8, 1), (x - r * 1.25, y + r * 1.5)], hp['b'], hp['d'], hp['l'])
        elif self.style == 'braids':
            for s in (-1, 1):
                a.tube([(x + s * r * 0.8, y + r * 0.3), (x + s * r * 1.0, y + r * 1.2), (x + s * r * 0.8, y + r * 2.0)], 11, hp['b'], hp['d'], hp['l'], smoothc=True)
                for j in (1.0, 1.5, 1.9):
                    a.line([(x + s * r * (0.7 + (j - 1) * 0.1), y + r * j), (x + s * r * (1.1 + (j - 1) * 0.1), y + r * j)], 3, hp['d'])
        if self.ahat == 'hood':
            c = self.hatc or self.robec
            a.blob(ell(x, y + r * 0.1, r * 1.3, r * 1.2, 16), c['b'], c['d'], c['l'])
        head(a, (x, y), r, self)
        if self.style == 'spikes':   # limewashed spikes
            for j in range(-3, 4):
                a.blob([(x + j * r * 0.26 - 7, y - r * 0.4), (x + j * r * 0.34, y - r * 1.25 + abs(j) * 6, 1), (x + j * r * 0.26 + 7, y - r * 0.4)], '#efe8d8', '#a89c84', None, sharp=True, ink=2)
        if self.woad and self.kind not in ('robe',):   # face paint: blue bars on the cheeks and brow
            col = '#e8f0ff' if self.kind == 'paint' else WOADC
            for s in (-1, 1):
                a.line([(x + s * r * 0.62, y + r * 0.22), (x + s * r * 0.3, y + r * 0.46)], 4, col)
                a.line([(x + s * r * 0.58, y + r * 0.4), (x + s * r * 0.28, y + r * 0.64)], 4, col)
            a.line([(x - r * 0.6, y + r * 0.02), (x + r * 0.6, y + r * 0.02)], 4, col)
        if self.stache and not self.beard:   # a drooping moustache
            for s in (-1, 1):
                a.tube([(x, y + r * 0.62), (x + s * r * 0.34, y + r * 0.78), (x + s * r * 0.5, y + r * 1.05)], 6, hp['b'], hp['d'], None, smoothc=True)
        if self.torc:   # the gold torc, open at the throat, terminals like beads
            a.tube([(x - r * 0.78, y + r * 0.78), (x, y + r * 1.22), (x + r * 0.78, y + r * 0.78)], 8, GOLD['b'], GOLD['d'], GOLD['l'], smoothc=True)
            for s in (-1, 1):
                a.dot(x + s * r * 0.8, y + r * 0.76, 6, GOLD['l'], ink=2)
        h = self.ahat
        c = self.hatc or BRONZ
        if h == 'band':
            a.line([(x - r * 0.8, y - r * 0.12), (x, y - r * 0.28), (x + r * 0.8, y - r * 0.12)], 7, c['b'])
        elif h == 'circlet':
            a.tube([(x - r * 0.78, y - r * 0.02), (x, y - r * 0.2), (x + r * 0.78, y - r * 0.02)], 7, GOLD['b'], GOLD['d'], GOLD['l'], smoothc=True)
            a.dot(x, y - r * 0.18, 6, TRED['b'], ink=2)
        elif h == 'helm':   # a bronze dome with a nose guard, a crest and two horns
            for s in (-1, 1):
                a.blob([(x + s * r * 0.8, y - r * 0.2), (x + s * r * 1.5, y - r * 0.7), (x + s * r * 1.6, y - r * 1.2, 1), (x + s * r * 1.1, y - r * 0.8), (x + s * r * 0.7, y - r * 0.5)], BONE['b'], BONE['d'], BONE['l'], sharp=True, ink=2)
            a.blob(ell(x, y - r * 0.18, r * 0.92, r * 0.84, 14), c['b'], c['d'], c['l'])
            a.line([(x, y - r * 0.95), (x, y + r * 0.1)], 5, c['d'])
            a.line([(x - r * 0.9, y - r * 0.1), (x, y + r * 0.02), (x + r * 0.9, y - r * 0.1)], 5, c['d'])
            a.dot(x, y - r * 0.4, 5, TRED['b'], ink=2)
        elif h == 'hood':
            a.blob(ell(x, y - r * 0.2, r * 1.0, r * 0.82, 14), (self.hatc or self.robec)['b'], (self.hatc or self.robec)['d'], (self.hatc or self.robec)['l'])
            a.line([(x - r * 0.8, y + r * 0.08), (x, y + r * 0.26), (x + r * 0.8, y + r * 0.08)], 5, TGRN['b'])
        elif h == 'wreath':
            for j in range(11):
                t = math.radians(200 + j * 14)
                a.blob(ell(x + r * 0.92 * math.cos(t), y - r * 0.1 + r * 0.82 * math.sin(t), 9, 6, 8, math.degrees(t) + 90), MOSS['b'], MOSS['d'], MOSS['l'], ink=2)
            for j in (2, 5, 8):
                t = math.radians(200 + j * 14)
                a.dot(x + r * 0.92 * math.cos(t), y - r * 0.1 + r * 0.82 * math.sin(t), 4, '#f4f0e0', ink=1)
        elif h == 'antlers':   # a druid's antlered headdress
            for s in (-1, 1):
                a.tube([(x + s * r * 0.5, y - r * 0.4), (x + s * r * 1.3, y - r * 1.2), (x + s * r * 1.5, y - r * 2.0)], 9, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
                for (t, dx, dy) in ((0.45, 0.8, -0.55), (0.75, 0.85, -0.2)):
                    px, py = x + s * r * (0.5 + 1.0 * t), y - r * (0.4 + 1.6 * t)
                    a.tube([(px, py), (px + s * r * dx * 0.5, py + r * dy)], 6, BONE['b'], BONE['d'], BONE['l'])
            a.line([(x - r * 0.8, y - r * 0.15), (x, y - r * 0.3), (x + r * 0.8, y - r * 0.15)], 6, TGRN['b'])
        elif h == 'wolf':   # a wolfskin cap, the muzzle over the brow
            a.blob(ell(x, y - r * 0.2, r * 1.0, r * 0.86, 14), TGRY['b'], TGRY['d'], TGRY['l'])
            a.blob([(x - r * 0.3, y - r * 0.3), (x + r * 0.3, y - r * 0.3), (x + r * 0.2, y + r * 0.1), (x, y + r * 0.2, 1), (x - r * 0.2, y + r * 0.1)], TGRY['d'], '#2a2a2a', TGRY['b'], ink=2)
            for s in (-1, 1):
                a.blob([(x + s * r * 0.5, y - r * 0.6), (x + s * r * 0.8, y - r * 1.1, 1), (x + s * r * 0.9, y - r * 0.5)], TGRY['b'], TGRY['d'], None, sharp=True, ink=2)
        elif h == 'leaf':   # a crown of oak leaves and branches
            for j in range(9):
                t = math.radians(190 + j * 20)
                a.blob(ell(x + r * 0.9 * math.cos(t), y - r * 0.15 + r * 0.8 * math.sin(t), 11, 7, 8, math.degrees(t) + 90), MOSS['b'], MOSS['d'], MOSS['l'], ink=2)
            for s in (-1, 1):
                a.tube([(x + s * r * 0.4, y - r * 0.6), (x + s * r * 1.0, y - r * 1.5)], 7, BARK['b'], BARK['d'], BARK['l'])
                a.blob(ell(x + s * r * 1.05, y - r * 1.55, 10, 7, 8), MOSS['b'], MOSS['d'], MOSS['l'], ink=2)


def kfig(B, weapon='sword', shield=False, role=None):
    if weapon == 'javelins':
        return I.javelins(B, shield)
    if weapon == 'sling':
        return I.sling(B)
    return figure(B, weapon, shield, role)


def A_(i=0, **kw):
    m, s = kw.pop('look', None) or TARTS[i % len(TARTS)]
    kw.setdefault('hair', HAIRS[i % 6])
    kw.setdefault('skin', SKINS[i % 6])
    kw.setdefault('beard', i % 3 == 0)
    kw.setdefault('style', ['long', 'braids', 'long', 'spikes'][i % 4])
    return Alb(m, s, **kw)


SHEET = Sheet(os.path.join(HERE, 'token-alb'))
BIGS = Sheet(os.path.join(HERE, 'token-alb-big'))


def add_unit(base, looks, kits, b=B20, commands=None):
    """kits: (suffix, weapon, shield). The first look is the main picture; the rest are the mix."""
    for suf, w, sh in kits:
        k = base + suf
        SHEET.add(k, kfig(looks[0], w, sh), b)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', kfig(L, w, sh), b)
    for role, (look, w) in (commands or {}).items():
        SHEET.add(f'{base}-{role}', kfig(look, w, False, role), b)


def cmd(i, weapon='sword', std=True, mus=True, **kw):
    out = {'champion': (A_(i, ahat='helm', **kw), weapon)}
    if std:
        out['standard'] = (A_(i + 1, **kw), weapon)
    if mus:
        out['musician'] = (A_(i + 2, **kw), weapon)
    return out


KW = [('', 'sword', False), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True),
      ('-ranged', 'javelins', False), ('-ranged-shield', 'javelins', True)]
KW2 = KW + [('-paired', 'paired', False), ('-great', 'great', False)]
HATS = ['none', 'band', 'none', 'none', 'band']

# ---------------------------------------------------------------- CORE foot
WAR = [A_(i, kind='bare', ahat=HATS[i % 5]) for i in range(5)]
add_unit('tow-alb-warriors', WAR, KW, commands=cmd(0, 'sword', kind='bare'))
RAI = [A_(i + 2, kind='paint', style='spikes', hair='blond', skin=SKINS[i % 6], stache=True, torc=(i % 2 == 0), trews=False, look=[(TGRN, TRED), (TRED, TOCH), (TBLU, TGRN), (TOCH, TBRN), (TTEAL, TRED)][i % 5],
          ahat=['none', 'band', 'none', 'none', 'band'][i % 5]) for i in range(5)]
add_unit('tow-alb-woad-raiders', RAI, KW2, commands=cmd(1, 'sword', kind='paint', style='spikes', hair='blond', trews=False))
YNG = [A_(i + 1, kind='tunic', woad=(i % 3 == 0), slim=0.9, style=['short', 'braids', 'short', 'long'][i % 4], torc=False, stache=False, beard=False,
          ahat=['none', 'band', 'none', 'none'][i % 4]) for i in range(5)]
add_unit('tow-alb-youngbloods', YNG, [('', 'javelins', False), ('-ranged', 'javelins', False), ('-ranged-shield', 'javelins', True), ('-shield', 'javelins', True)],
         commands={'champion': (A_(3, kind='tunic', woad=True, slim=0.9, style='short', ahat='band', stache=False), 'javelins'),
                   'musician': (A_(4, kind='tunic', woad=False, slim=0.9, style='short', stache=False), 'javelins')})

# ---------------------------------------------------------------- SPECIAL foot
HEA = [A_(i + 3, kind='mail', ahat='helm', beard=(i % 2 == 0), slim=1.08, cloak=[TGRN, TRED, TBLU, TOCH][i % 4], look=[(TGRN, TRED), (TBLU, TGRN), (TRED, TOCH), (TBRN, TGRN)][i % 4]) for i in range(4)]
add_unit('tow-alb-hearthguard', HEA, KW2, commands=cmd(3, 'sword', kind='mail', slim=1.08, beard=True, cloak=TRED))
SWM = [A_(i, kind='bare', slim=0.9, stache=False, beard=False, torc=(i % 2 == 0), style=['long', 'braids', 'long', 'braids'][i % 4], hair=['red', 'blond', 'black', 'red'][i % 4],
          ahat=['none', 'circlet', 'none', 'none'][i % 4]) for i in range(4)]
add_unit('tow-alb-swordmaidens', SWM, [('', 'great', False), ('-great', 'great', False)],
         commands={'champion': (A_(1, kind='bare', slim=0.9, stache=False, beard=False, hair='red', ahat='circlet'), 'great'),
                   'standard': (A_(2, kind='bare', slim=0.9, stache=False, beard=False, hair='blond'), 'great'),
                   'musician': (A_(5, kind='bare', slim=0.9, stache=False, beard=False, hair='black'), 'great')})
HUN_ = pal('#4a6a3a', '#243a1c', '#7ea068')
HUN = [A_(i + 1, kind='tunic', woad=False, slim=0.95, hair=HAIRS[(i + 2) % 6], look=[(HUN_, TBRN), (TBRN, HUN_), (HUN_, TGRN), (TBRN, TGRY)][i % 4], cloak=[HUN_, TBRN, HUN_, TGRY][i % 4],
           ahat=['hood', 'wolf', 'hood', 'none'][i % 4], hatc=[HUN_, None, TBRN, None][i % 4], torc=False, style='short') for i in range(4)]
add_unit('tow-alb-hunters', HUN, [('', 'javelins', False), ('-ranged', 'javelins', False)],
         commands={'champion': (A_(4, kind='tunic', woad=False, hair='brown', look=(HUN_, TBRN), cloak=HUN_, ahat='wolf', torc=True, style='short'), 'longbow'),
                   'musician': (A_(5, kind='tunic', woad=False, hair='blond', look=(TBRN, HUN_), cloak=TBRN, ahat='hood', hatc=TBRN, torc=False, style='short'), 'longbow')})
DAN = [A_(i, kind='paint', ahat='antlers', style='spikes', hair=['red', 'blond', 'black', 'brown'][i % 4], slim=1.08, trews=False, torc=True,
          look=[(TGRN, TRED), (TTEAL, TRED), (TGRN, TOCH), (TTEAL, TOCH)][i % 4], beard=(i % 2 == 0)) for i in range(4)]
add_unit('tow-alb-warriors-of-danu', DAN, [('', 'great', False), ('-great', 'great', False)], b=B25,
         commands={'champion': (A_(1, kind='paint', ahat='antlers', style='spikes', hair='red', slim=1.08, trews=False, beard=True, look=(TGRN, TOCH)), 'great')})
VIR = [A_(i, kind='bark', ahat='leaf', style='short', hair='brown', skin=BARK, slim=1.1, woad=False, torc=False, stache=False,
          look=[(MOSS, BARK), (BARK, MOSS), (MOSS, BARK), (TGRN, BARK)][i % 4]) for i in range(4)]
for v in VIR:
    v.up = v.fore = BARK
    v.hairp = MOSS
add_unit('tow-alb-viridian-lords', VIR, [('', 'paired', False), ('-paired', 'paired', False), ('-great', 'great', False)],
         commands={'champion': (VIR[1], 'paired')})

# ---------------------------------------------------------------- RARE foot: neophytes, machine crew
NEO = [A_(i + 2, kind='robe', ahat=['hood', 'wreath', 'hood', 'wreath'][i % 4], slim=0.96, woad=False, torc=False, robec=[LIN, TGRN, LIN, TGRY][i % 4], hatc=[LIN, None, TGRN, None][i % 4],
          look=[(TGRN, TOCH), (TBLU, TOCH), (TGRN, TBRN), (TTEAL, TOCH)][i % 4], beard=(i % 2 == 0), hair=['grey', 'brown', 'blond', 'grey'][i % 4], style='short') for i in range(4)]
add_unit('tow-alb-druid-neophytes', NEO, [('', 'sword', False), ('-paired', 'paired', False), ('-halberd', 'halberd', False)],
         commands={'champion': (A_(1, kind='robe', ahat='antlers', slim=0.96, woad=False, robec=TGRN, look=(TGRN, TOCH), beard=True, hair='grey', style='short'), 'sword')})
CRW = A_(2, kind='tunic', woad=False, style='short', look=(TBRN, TGRN), torc=False)
SHEET.add('tow-alb-crew', kfig(CRW, 'sword'), B20)
SHEET.add('tow-alb-crew#v1', kfig(A_(5, kind='tunic', woad=False, style='short', look=(TGRN, TBRN), torc=False), 'sword'), B20)
SHEET.add('tow-alb-crew#v2', kfig(A_(1, kind='tunic', woad=True, style='long', look=(TRED, TBRN), torc=False), 'sword'), B20)

# ---------------------------------------------------------------- CHARACTERS on foot
KITS5 = [('', 'sword'), ('-shield', 'sword'), ('-paired', 'paired'), ('-spear', 'spear'), ('-spear-shield', 'spear'), ('-great', 'great'), ('-ranged', 'javelins'), ('-ranged-shield', 'javelins')]
CHI = A_(0, kind='mail', ahat='helm', cloak=TRED, look=(TRED, TOCH), beard=True, slim=1.1, hair='red', style='braids')
CHA = A_(3, kind='bare', ahat='band', cloak=TGRN, look=(TGRN, TRED), beard=True, slim=1.04, hair='blond', hatc=BRONZ)
for suf, w in KITS5:
    SHEET.add('tow-alb-warleaders-chieftain' + suf, kfig(CHI, w, 'shield' in suf), B20)
    SHEET.add('tow-alb-warleaders-champion' + suf, kfig(CHA, w, 'shield' in suf), B20)
SHEET.add('tow-alb-warleaders-champion-standard', kfig(A_(3, kind='bare', ahat='band', look=(TGRN, TRED), beard=True, slim=1.04, hair='blond', hatc=BRONZ), 'sword', False, 'standard'), B20)
TRU = A_(0, kind='robe', ahat='antlers', slim=1.04, woad=False, robec=LIN, cloak=TGRN, look=(TGRN, TOCH), beard=True, hair='grey', style='long')
WYR = A_(1, kind='robe', ahat='hood', slim=1.0, woad=False, robec=TGRN, hatc=TGRN, look=(TBRN, TOCH), beard=True, hair='brown', style='long')
for k, B in (('truthsayer', TRU), ('wyrd-druid', WYR)):
    SHEET.add(f'tow-alb-druid-elders-{k}', kfig(B, 'staff'), B20)
    SHEET.add(f'tow-alb-druid-elders-{k}-paired', kfig(B, 'paired'), B20)
    SHEET.add(f'tow-alb-druid-elders-{k}-halberd', kfig(B, 'halberd'), B20)
    SHEET.add(f'tow-alb-druid-elders-{k}-hand', kfig(B, 'sword'), B20)
# named characters
GWE = A_(1, kind='bare', ahat='circlet', slim=0.94, stache=False, beard=False, hair='red', style='long', look=(TRED, TGRN), cloak=TRED)
SHEET.add('tow-alb-gwenlaen', kfig(GWE, 'sword', True), B20)
SHEET.add('tow-alb-gwenlaen-ranged', kfig(GWE, 'javelins'), B20)
SHEET.add('tow-alb-gwenlaen-spear', kfig(GWE, 'spear'), B20)
COR = A_(0, kind='mail', ahat='helm', slim=1.12, beard=True, hair='red', look=(TGRN, TOCH), cloak=TGRN, style='braids')
SHEET.add('tow-alb-cormac-chath', kfig(COR, 'sword', True), B20)
CON = A_(2, kind='bare', ahat='band', slim=1.06, beard=True, hair='brown', look=(TBLU, TOCH), cloak=TBLU, hatc=GOLD, style='long')
SHEET.add('tow-alb-conor-mac-feud', kfig(CON, 'sword', True), B20)
ROT = A_(3, kind='paint', style='spikes', hair='red', slim=1.28, trews=False, look=(TRED, TOCH), beard=True, ahat='none')
SHEET.add('tow-alb-roth-mac-lyr', kfig(ROT, 'great'), B25)
AMA_ = pal('#3e5a34', '#1c2c18', '#6e9460')
AMA = A_(4, kind='tunic', woad=False, slim=0.96, ahat='hood', hatc=AMA_, cloak=AMA_, look=(AMA_, TBRN), hair='black', beard=False, style='short', torc=True)
SHEET.add('tow-alb-amanthas', kfig(AMA, 'longbow'), B20)
DUR = A_(1, kind='robe', ahat='antlers', slim=1.06, woad=False, robec=pal('#2e6a52', '#12382c', '#6aaa90'), cloak=TOCH, look=(TTEAL, TOCH), beard=True, hair='grey', style='long')
SHEET.add('tow-alb-dural-durak', kfig(DUR, 'staff'), B20)


def morrigan():
    def draw():
        a = Art(); a.shadow()
        BLK = pal('#2a2a34', '#0c0c12', '#5a5a70')
        for s in (-1, 1):   # black crow wings fanned behind
            for k in range(7):
                t = math.radians(-35 + k * 13)
                tip = (200 + s * (150 + 120 * math.cos(t)), 190 + 190 * math.sin(t))
                a.tube([(200 + s * 40, 190), (200 + s * 120, 170 + k * 6), tip], 40 - k * 3, BLK['b'], BLK['d'], BLK['l'], smoothc=True)
        B = A_(2, kind='bare', slim=0.9, stache=False, beard=False, hair='black', style='long', cloak=None, look=(pal('#2a2a34', '#0c0c12', '#5a5a70'), TRED), ahat='circlet')
        B.back(a); B.body(a)
        limb3(a, B, (134, 194), (100, 236), (110, 282))
        sword(a, (110, 282), unit((-0.2, 1)), 100, METAL, guard=BRASS)
        fist(a, (110, 282), B.fr, B.hand, (0, 1))
        left_free(a, B)
        B.top(a)
        return a
    return draw


SHEET.add('tow-alb-morrigan', morrigan(), B20)

# ---------------------------------------------------------------- BIG: mounted (25 x 50 mm bases, 400 x 800 px)
def add_big(key, fn, base, ov, vs=()):
    BIGS.add(key, fn, base, ov, canvas(base, ov))
    for j, v in enumerate(vs, 1):
        BIGS.add(f'{key}#v{j}', v, base, ov, canvas(base, ov))


def blanket(a, i, x0=138, x1=262, y0=290, y1=440):
    m, s = TARTS[i % 6]
    a.blob([(x0, y0), (x1, y0), (x1 + 4, y1), (x0 - 4, y1)], m['b'], m['d'], m['l'], sharp=True, ink=4)
    a.line([(x0, y1 - 20), (x1, y1 - 20)], 6, s['b'])
    a.line([(x0, y0 + 30), (x1, y0 + 30)], 5, s['b'])
    for x in (170, 230):
        a.line([(x, y0), (x, y1)], 4, s['d'])


def rider_on(a, B, weapon, role, cx=200, cy=350, k=0.74, shield=False):
    B.nolegs = True
    f = kfig(B, weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


def elk_head(a, coat):
    for s in (-1, 1):   # great palmate antlers
        a.tube([(200 + s * 14, 640), (200 + s * 60, 620), (200 + s * 110, 560)], 10, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
        a.blob([(200 + s * 80, 600), (200 + s * 150, 580), (200 + s * 170, 520, 1), (200 + s * 130, 540), (200 + s * 120, 490, 1), (200 + s * 100, 540), (200 + s * 70, 530)], BONE['b'], BONE['d'], BONE['l'], sharp=True, ink=3)


def mounted(weapon='sword', role=None, i=0, kind='horse', look=None, shield=False):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 92, 330)
        B = look or A_(i)
        h = fresh(400, 800, a)
        if kind == 'elk':
            horse(h, pal('#7a5a3a', '#3e2a14', '#aa8a62'), pal('#4a3420', '#241810', '#6a5238'), cloth=None, chanfron=None)
            elk_head(h, None)
        else:
            horse(h, HORSE_COATS[i % 5], MANE, cloth=None, chanfron=None)
        embed(a, h, 200, 60, 200, 60, 1.0)
        blanket(a, i)
        rider_on(a, B, weapon, role, cy=350, shield=shield)
        if weapon == 'spear':
            I.lance(a)
        return a
    return draw


def cav_look(i, bare=True):
    return A_(i + 1, kind='bare' if i % 2 == 0 else 'tunic', ahat=['none', 'band', 'none', 'helm'][i % 4], slim=0.96)


KH = [('', 'sword', True), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-ranged', 'javelins', False), ('-ranged-shield', 'javelins', True)]
for suf, w, sh in KH:
    add_big('tow-alb-aonbarr-horse-warriors' + suf, mounted(w, None, 0, 'horse', cav_look(0), sh), HB, 1.6, [mounted(w, None, i, 'horse', cav_look(i), sh) for i in (1, 2, 3)])
for r, i in (('champion', 1), ('standard', 2), ('musician', 3)):
    add_big(f'tow-alb-aonbarr-horse-warriors-{r}', mounted('sword', r, i, 'horse', A_(i + 4, kind='mail', ahat='helm')), HB, 1.6)
LORD = A_(0, kind='mail', ahat='helm', cloak=TRED, look=(TRED, TOCH), beard=True, slim=1.1, hair='red', style='braids')
add_big('tow-alb-warhorse-champion', mounted('sword', 'champion', 1, 'horse', LORD), HB, 1.6)
add_big('tow-alb-elk-champion', mounted('sword', 'champion', 0, 'elk', LORD), HB, 1.6)


def centaur(weapon='sword', role=None, i=0, look=None, shield=False):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 92, 330)
        coat = HORSE_COATS[i % 5]
        for hip, hoof in (((160, 290), (140, 236)), ((240, 290), (260, 236)), ((162, 520), (146, 580)), ((238, 520), (254, 580))):
            limb(a, hip, hoof, 36, 26, coat)
            a.blob(ell(hoof[0], hoof[1], 14, 12, 10), BLACKC['b'], BLACKC['d'], None, ink=4)
        a.tube([(200, 236), (208, 170), (194, 112), (210, 70)], 24, MANE['b'], MANE['d'], MANE['l'], smoothc=True)
        a.blob(ell(200, 290, 76, 70, 14), coat['b'], coat['d'], coat['l'])
        a.blob(ell(200, 410, 70, 142, 16), coat['b'], coat['d'], coat['l'])
        a.blob(ell(200, 520, 66, 60, 14), coat['b'], coat['d'], coat['l'])
        blanket(a, i, 150, 250, 300, 410)
        B = look or A_(i + 2, kind='bare', ahat='band')
        B.nolegs = True
        f = kfig(B, weapon, shield, role)()
        B.nolegs = False
        embed(a, f, 200, 520, 200, 225, 0.92, drop_shadow=True)
        return a
    return draw


for suf, w, sh in [('', 'sword', True), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-ranged', 'longbow', False), ('-great', 'great', False), ('-paired', 'paired', False)]:
    add_big('tow-alb-centaurs' + suf, centaur(w, None, 0, A_(1, kind='bare', ahat='none'), sh), HB, 1.6, [centaur(w, None, i, A_(i + 1, kind='bare', ahat=['none', 'band', 'none', 'band'][i]), sh) for i in (1, 2, 3)])
for r, i in (('champion', 1), ('standard', 2), ('musician', 3)):
    add_big(f'tow-alb-centaurs-{r}', centaur('sword', r, i, A_(i + 3, kind='mail', ahat='helm')), HB, 1.6)


# ---------------------------------------------------------------- war hounds (25 x 25)
HOUNDS = [pal('#8a8a84', '#4a4a46', '#bcbcb4'), pal('#a8845a', '#5e4424', '#d4b284'), pal('#3a3a3a', '#141414', '#6a6a6a'), pal('#8a6a48', '#46301a', '#b8946c')]


def hound_tok(i):
    def draw():
        a = Big(400, 400)
        a.shadow(200, 200, 90, 150)
        embed(a, hound(HOUNDS[i % 4])(), 200, 205, 166, 340, 0.52, drop_shadow=True)
        return a
    return draw


add_big('tow-alb-war-hounds', hound_tok(0), B25, 1.6, [hound_tok(i) for i in (1, 2, 3)])


def handler():
    def draw():
        a = Big(400, 400)
        a.shadow(200, 200, 90, 150)
        embed(a, kfig(A_(2, kind='tunic', woad=False, style='short', look=(TBRN, TGRN)), 'spear')(), 200, 200, 200, 225, 0.95, drop_shadow=True)
        return a
    return draw


add_big('tow-alb-war-hounds-champion', handler(), B25, 1.6)


# ---------------------------------------------------------------- chariot (50 x 100), shieldbearers (50 x 50), pixies, stone thrower
def chariot(i=0, role=None):
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 250, 560)
        m, s = TARTS[i % 6]
        for sd in (-1, 1):
            a.blob([(cx + sd * 176, 220), (cx + sd * 222, 220), (cx + sd * 226, 580), (cx + sd * 176, 580)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=4)
            for y in range(250, 580, 50):
                a.line([(cx + sd * 176, y), (cx + sd * 224, y)], 4, IRON['b'])
            a.blob(ell(cx + sd * 200, 400, 24, 24), BRONZ['b'], BRONZ['d'], BRONZ['l'])
        a.tube([(cx, 560), (cx, 1050)], 22, WOOD['b'], WOOD['d'], WOOD['l'])
        a.blob([(cx - 170, 170), (cx + 170, 170), (cx + 176, 560), (cx + 90, 620), (cx - 90, 620), (cx - 176, 560)], LEATB['b'], LEATB['d'], LEATB['l'], ink=4)
        a.blob([(cx - 146, 196), (cx + 146, 196), (cx + 150, 540), (cx + 76, 590), (cx - 76, 590), (cx - 150, 540)], m['b'], m['d'], m['l'], ink=3)
        for y in (260, 360, 460):
            a.line([(cx - 146, y), (cx + 146, y)], 8, s['b'])
        for x in (cx - 80, cx, cx + 80):
            a.line([(x, 196), (x, 570)], 5, s['d'])
        for sd in (-1, 1):
            a.dot(cx + sd * 150, 180, 12, BRONZ['b'], ink=3)
        if role == 'standard':
            a.tube([(cx + 130, 600), (cx + 130, 150)], 10, WOOD['b'], WOOD['d'], WOOD['l'])
            a.blob([(cx + 130, 150), (cx + 230, 170), (cx + 220, 260), (cx + 130, 250)], s['b'], s['d'], s['l'], sharp=True, ink=3)
        for j, (x, y) in enumerate(((cx - 66, 340), (cx + 66, 320))):
            I.rider_big(a, A_(i + j + 1, kind='bare', ahat=['helm', 'band'][j]), ('spear', 'javelins')[j] if False else 'spear', x, y, 0.62, 'champion' if (role == 'champion' and j == 0) else None)
        for x in (cx - 82, cx + 82):
            h = fresh(400, 800, a)
            horse(h, HORSE_COATS[(i + (x > cx)) % 5], MANE, cloth=m, barding=None, chanfron=None, tail=False)
            embed(a, h, x, 700, 200, 240, 0.8)
        return a
    return draw


add_big('tow-alb-chariots', chariot(0), (50, 100), 1.3, [chariot(i) for i in (1, 2, 3)])
for r, i in (('champion', 1), ('standard', 2), ('musician', 3)):
    add_big(f'tow-alb-chariots-{r}', chariot(i, r), (50, 100), 1.3)
add_big('tow-alb-chariot', chariot(1, 'champion'), (50, 100), 1.3)


def shieldbearers():
    def draw():
        a = Big(520, 520)
        cx = 260
        a.shadow(cx, 265, 220, 220)
        for k in range(8):
            t = math.radians(k * 45 + 22)
            I.rider_big(a, A_(k, kind='bare', ahat='none'), 'sword', cx + 175 * math.cos(t), 260 + 175 * math.sin(t), 0.46)
        m, s = TARTS[0]
        a.blob(ell(cx, 260, 150, 150, 24), BRONZ['b'], BRONZ['d'], BRONZ['l'], ink=4)
        a.blob(ell(cx, 260, 124, 124, 24), m['b'], m['d'], m['l'], ink=3)
        a.dot(cx, 260, 24, BRONZ['b'], ink=3)
        for k in range(6):
            t = math.radians(k * 60)
            a.line([(cx + 40 * math.cos(t), 260 + 40 * math.sin(t)), (cx + 118 * math.cos(t), 260 + 118 * math.sin(t))], 6, s['b'])
        I.rider_big(a, LORD, 'sword', cx, 270, 0.72, 'champion')
        return a
    return draw


add_big('tow-alb-shieldbearers', shieldbearers(), (50, 50), 1.3)


def pixies(seed=0):
    def draw():
        a = Big(520, 520)
        a.shadow(260, 260, 190, 190)
        cols = [pal('#f0a8d8', '#b05a98', '#ffd8f0'), pal('#a8e8f0', '#4a98a8', '#e0fcff'), pal('#c8f0a0', '#6aa03a', '#eeffd0'), pal('#f8e890', '#b89a2a', '#fff8c8')]
        for k in range(16):
            ph = seed * 1.3 + k * 2.4
            x, y = 260 + 150 * math.cos(ph * 1.7) * (0.4 + (k % 4) * 0.2), 260 + 140 * math.sin(ph * 1.1 + k) * (0.4 + (k % 3) * 0.3)
            c = cols[(k + seed) % 4]
            for sd in (-1, 1):
                a.blob(ell(x + sd * 22, y - 12, 24, 12, 10, sd * 35), '#e8f8ff', '#88b8d0', '#ffffff', ink=2)
            a.blob(ell(x, y, 10, 15, 10), c['b'], c['d'], c['l'], ink=3)
            a.dot(x, y - 16, 8, S3['b'], ink=2)
            a.dot(x + 14, y + 20, 3, '#fff8a0')
        return a
    return draw


add_big('tow-alb-pixie-swarms', pixies(0), (40, 40), 1.3, [pixies(i) for i in (1, 2, 3)])
add_big('tow-alb-stone-thrower', M.stone_thrower(wood=pal('#7a5a3a', '#3e2a14', '#aa8a62'), metal=IRON, runes=False), (50, 75), 1.3)


# ---------------------------------------------------------------- GIANTS, half-giants, fenbeasts, mastodon
def club_front(a):
    u = unit(V(RH, LH))
    A_p = add(RH, u, -40)
    B_p = add(LH, u, 50)
    a.tube([A_p, B_p], 26, WOOD['b'], WOOD['d'], WOOD['l'])
    for t in (0.5, 0.75, 0.95):
        p = (A_p[0] + (B_p[0] - A_p[0]) * t, A_p[1] + (B_p[1] - A_p[1]) * t)
        a.dot(p[0], p[1], 7, IRON['b'], ink=2)


def hulk_fig(B, weapon, shield=False, role=None):
    def draw():
        if weapon == 'club':
            a = Art(); a.shadow()
            B.back(a); B.body(a)
            both_front(a, B, lambda: club_front(a))
            B.top(a)
            return a
        return kfig(B, weapon, shield, role)()
    return draw


def big_of(B, weapon, w, h, k, cx=None, cy=None, extra=None, shield=False, role=None):
    def draw():
        a = Big(w, h)
        c = cx or w / 2
        y = cy or h / 2
        a.shadow(c, y, w * 0.4, h * 0.4)
        if extra:
            extra(a, c, y, k, 'back')
        embed(a, hulk_fig(B, weapon, shield, role)(), c, y, 200, 245, k, drop_shadow=True)
        if extra:
            extra(a, c, y, k, 'front')
        return a
    return draw


GS = pal('#d8a888', '#9a6a4a', '#f4ccaa')
GIA = A_(0, kind='bare', ahat='none', slim=1.2, hair='red', style='long', beard=True, skin=GS, look=(TBRN, TOCH), woad=True)
GIA2 = A_(3, kind='bare', ahat='band', slim=1.2, hair='brown', style='braids', beard=True, skin=S4, look=(TGRN, TRED), woad=True, hatc=BRONZ)
add_big('tow-alb-giant', big_of(GIA, 'club', 650, 650, 2.0), (50, 50), 1.3, [big_of(GIA2, 'club', 650, 650, 2.0)])


def sack(a, c, y, k, layer):
    if layer == 'back':
        a.blob(ell(c, y - 150 * k / 2.4, 150, 130, 14), pal('#9a8458', '#5a4a2a', '#c4ac7c')['b'], '#5a4a2a', '#c4ac7c', ink=4)
        for t in range(5):
            a.tube([(c - 60 + t * 30, y - 210 * k / 2.4), (c - 40 + t * 30, y - 130 * k / 2.4)], 12, BONE['b'], BONE['d'], BONE['l'])


add_big('tow-alb-bonegrinder-giant', big_of(GIA2, 'club', 650, 1300, 2.2, cy=700, extra=sack), (50, 100), 1.3)
KINGB = A_(0, kind='mail', ahat='helm', slim=1.25, hair='red', style='braids', beard=True, skin=GS, look=(TRED, TOCH), cloak=TRED, hatc=GOLD)
add_big('tow-alb-king-brood', big_of(KINGB, 'club', 1300, 1950, 4.4), (100, 150), 1.3)
MAE = A_(1, kind='bare', ahat='circlet', slim=1.1, hair='grey', style='long', beard=False, stache=False, skin=GS, look=(TPUR, TOCH), woad=True)
add_big('tow-alb-ma-maegran', big_of(MAE, 'club', 975, 975, 3.2), (75, 75), 1.3)
HG = [A_(i, kind='bare', ahat='none', slim=1.15, hair=HAIRS[i % 6], style=['long', 'braids', 'spikes', 'long'][i % 4], skin=GS if i % 2 == 0 else S4, beard=(i % 2 == 0)) for i in range(4)]
for suf, w, sh in (('', 'sword', False), ('-shield', 'sword', True), ('-paired', 'paired', False), ('-halberd', 'halberd', False), ('-great', 'great', False), ('-ranged', 'javelins', False)):
    add_big('tow-alb-half-giants' + suf, big_of(HG[0], w, 520, 520, 1.3, shield=sh), (40, 40), 1.3, [big_of(h, w, 520, 520, 1.3, shield=sh) for h in HG[1:]])
for r, i in (('champion', 1), ('standard', 2), ('musician', 3)):
    add_big(f'tow-alb-half-giants-{r}', big_of(HG[i], 'sword', 520, 520, 1.3, role=r), (40, 40), 1.3)

FEN = [(pal('#5a4a30', '#2a2012', '#8a7650'), '#6a8a3a'), (pal('#5a3a38', '#2a1414', '#8a5a58'), '#a02a2a'), (pal('#4a6a3a', '#223a18', '#80a468'), '#e870b0'), (pal('#6a6a2e', '#34340e', '#9a9a58'), '#c8c040')]


def fenbeast(v=0, big=False):
    def draw():
        a = Big(520, 520)
        c, tint = FEN[v % 4]
        a.shadow(260, 270, 200, 190)
        for s in (-1, 1):   # long dragging arms
            a.tube([(260 + s * 110, 230), (260 + s * 170, 320), (260 + s * 150, 410)], 52, c['b'], c['d'], c['l'], smoothc=True)
            a.blob(ell(260 + s * 150, 424, 36, 32, 12), c['b'], c['d'], c['l'], ink=4)
            for d in (-16, 0, 16):
                a.blob([(260 + s * 150 + d - 6, 442), (260 + s * 150 + d, 468, 1), (260 + s * 150 + d + 6, 442)], BONE['b'], BONE['d'], None, sharp=True, ink=2)
        a.blob(ell(260, 250, 140, 130, 18), c['b'], c['d'], c['l'])
        for (x, y, r) in ((-60, 190, 34), (50, 170, 30), (80, 270, 36), (-80, 290, 30), (0, 320, 28)):
            a.blob(ell(260 + x, y, r, r * 0.8, 10), c['l'], c['d'], None, ink=3)
        for k in range(7):   # reeds, moss and cattails rising from its back
            x = 160 + k * 33
            a.tube([(x, 190), (x + (k - 3) * 7, 100 + (k % 3) * 20)], 7, '#6a8a3a', '#2c4a18', '#a4c468')
            if k % 2:
                a.blob(ell(x + (k - 3) * 7, 98 + (k % 3) * 20, 8, 16, 8), '#5a3a1e', '#2a1a0a', None, ink=2)
        a.blob(ell(260, 350, 50, 44, 12), c['b'], c['d'], c['l'])
        for s in (-1, 1):
            a.dot(260 + s * 18, 358, 8, tint, ink=2)
        a.line([(236, 380), (260, 390), (284, 380)], 5, c['d'])
        if v == 1:
            for (x, y) in ((190, 250), (330, 230), (300, 320)):
                a.blob(ell(x, y, 22, 8, 8, 30), '#3a1010', '#1a0606', '#7a2a2a', ink=2)
        if v == 2:
            for (x, y) in ((200, 200), (320, 260), (230, 300), (300, 170)):
                a.dot(x, y, 9, tint, ink=2)
        if v == 3:
            for k in range(9):
                x, y = 260 + 120 * math.cos(k * 1.9), 250 + 120 * math.sin(k * 2.3)
                a.dot(x, y, 4, '#1a1a1a'); a.dot(x + 6, y - 5, 5, '#d8e8f8', ink=1)
        if big:
            return a
        return a
    return draw


def hulk(v=0):
    def draw():
        a = Big(650, 650)
        a.shadow(325, 325, 260, 250)
        embed(a, fenbeast(v)(), 325, 330, 260, 260, 1.22, drop_shadow=True)
        for s in (-1, 1):   # a crown of marsh lilies and willow
            a.tube([(325 + s * 40, 130), (325 + s * 110, 40)], 10, BARK['b'], BARK['d'], BARK['l'])
            a.blob(ell(325 + s * 114, 36, 20, 14, 8), MOSS['b'], MOSS['d'], MOSS['l'], ink=2)
        return a
    return draw


add_big('tow-alb-fenbeasts', fenbeast(0), (40, 40), 1.3, [fenbeast(i) for i in (1, 2, 3)])
for nm, v in (('', 0), ('-born-of-bloodmarsh', 1), ('-lifebloom-silt', 2), ('-fly-infested-rotweed', 3)):
    add_big('tow-alb-fenhulk' + nm, hulk(v), (50, 50), 1.3)

FUR_ = pal('#6a4a2c', '#32200e', '#9a7448')


def mastodon():
    def draw():
        a = Big(650, 1300)
        a.shadow(325, 650, 270, 560)
        old = I.ELE
        I.ELE = FUR_
        o = fresh(650, 975, a)
        I.elephant_body(o, TGRN, GOLD, True, TRED)
        I.ELE = old
        for k in range(12):   # shaggy fur streaks
            x = 200 + k * 20
            o.line([(x, 300 + (k % 3) * 60), (x - 8, 360 + (k % 3) * 60)], 5, FUR_['d'])
            o.line([(x + 10, 520 + (k % 4) * 30), (x + 2, 580 + (k % 4) * 30)], 5, FUR_['d'])
        embed(a, o, 325, 640, 325, 487, 1.18)
        m, s = TARTS[0]
        a.blob([(250, 440), (400, 440), (408, 690), (242, 690)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=4)
        a.blob([(264, 456), (386, 456), (392, 674), (258, 674)], m['b'], m['d'], m['l'], sharp=True, ink=3)
        for y in (520, 590, 650):
            a.line([(264, y), (386, y)], 7, s['b'])
        for j, (x, y) in enumerate(((290, 520), (360, 520), (325, 610))):
            I.rider_big(a, A_(j + 1, kind='bare', ahat=['helm', 'band', 'none'][j]), 'spear' if j == 2 else 'javelins', x, y, 0.42)
        I.rider_big(a, A_(4, kind='tunic', woad=False, style='short'), 'sword', 325, 840, 0.42)
        return a
    return draw


add_big('tow-alb-mastodon', mastodon(), (50, 100), 1.3)

import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('alb', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
