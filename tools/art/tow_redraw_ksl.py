# KISLEV (Warhammer Armies Project 9th edition) as TOKENS. A fantasy-Russian / Polish human army on the shared human figure
# (tow_humans.Human via the Ind kfigure, which supplies every weapon kit with a curved sabre): kossars in long kaftans and tall fur
# hats, streltsi in red coats, winged lancers with feather wings on the back, horse archers, boyars in ornate scale, ice witches in
# white and blue furs, bears (war bears, Great Bear mounts, bear riders), war sleds and wagons, the Tzar Cannon.
#
#   python3 tools/art/tow_redraw_ksl.py svg ; tools/art/token-svg/shot.sh tools/art/token-ksl <h> ; python3 tools/art/tow_redraw.py write ksl
#   python3 tools/art/tow_redraw_ksl.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-ksl-big <h>
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import Art, pal, ell, limb, fist, haft, sword, unit, add, V, perp, torso, legs, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, BONE, IRON, FUR
from tow_token_lib import Sheet
from tow_humans import Human, WHITE, BLACKC, BLUE, YELLOW, GREENC, PURPLE, STEEL, limb3, left_free, left_shield, head, flag
from tow_token_svg4 import belt
import tow_machines as M
import tow_redraw_ind as I
from tow_redraw_ind import kfigure, rider_big, canvas, HB
from tow_woc_big import Big, embed, horse, fresh, MANE, wings, four_legs

B20 = (20, 20)
B25 = (25, 25)

# ---------------------------------------------------------------- palette
KRED = pal('#b02a2e', '#5e1216', '#e0686a')
KBLU = pal('#2c4ea0', '#14286a', '#6c90dc')
KGRN = pal('#3a7048', '#1c4228', '#72a880')
KBRN = pal('#7a5030', '#3e2412', '#aa7a52')
KWHT = pal('#eceff4', '#a4aec0', '#ffffff')
KICE = pal('#8cc4e8', '#3e7aa8', '#e0f4ff')
KPUR = pal('#6a3e8a', '#341a52', '#a47cc4')
KGRY = pal('#8a8e96', '#4a4e56', '#bcc0c8')
KBLK = pal('#34343c', '#16161c', '#626270')
FURW = pal('#eef0f4', '#a8aebc', '#ffffff')
FURB = pal('#7a5a3c', '#3e2a16', '#a88a62')
FURD = pal('#4a3626', '#221810', '#7a5e46')
FURG = pal('#9a9a9e', '#56565c', '#cacace')
SCALE = pal('#b4bcc4', '#626a74', '#f0f4f8')
GILT = pal('#e8c040', '#8a6a10', '#fff0a0')
BOOT = pal('#3a2a1e', '#18100a', '#5e4632')
S1 = pal('#ecc8a8', '#b08a6a', '#fde8d0')
S2 = pal('#e0b090', '#a67a58', '#f6d2b2')
S3 = pal('#f2d8bc', '#b89a78', '#fff0e0')
S4 = pal('#d0a078', '#926a46', '#ecc49c')
SKINS = [S1, S2, S3, S4, S1, S2]
HAIRS = ['blond', 'brown', 'brown', 'grey', 'red', 'blond', 'black']
LOOKS = [(KRED, GILT), (KBLU, KWHT), (KGRN, GILT), (KRED, KWHT), (KBLU, GILT), (KBRN, KRED)]

SHEET = Sheet(os.path.join(HERE, 'token-ksl'))
BIGS = Sheet(os.path.join(HERE, 'token-ksl-big'))


def fur_ring(a, x, y, rx, ry, f, n=14):
    """a ruff of fur: a fluffy ring of overlapping tufts round (x, y)"""
    pts = []
    for i in range(n * 2):
        t = 2 * math.pi * i / (n * 2)
        r = 1.0 if i % 2 else 0.84
        pts.append((x + math.cos(t) * rx * r, y + math.sin(t) * ry * r, i % 2))
    a.blob(pts, f['b'], f['d'], f['l'])


class Ksl(Human):
    """A Kislev figure. kind: kaftan (long coat, sash, frogging) | scale (kaftan with mail / scale and fur) | fur (winter furs, white and blue)
    | robe (long robe: priests, witches) | hide (a barbarian in a bearskin).
    khat: none | kolpak (tall fur hat with a coloured crown) | ushanka (fur hat with ear flaps) | helm (a spiked round helm with an aventail)
    | kokoshnik (an ice crown) | hood | antler | bearhead | cap | crown.   wing: draw feather wings on the back (winged lancers)."""

    def __init__(self, main=KRED, second=GILT, kind='kaftan', hair='brown', khat='kolpak', skin=S1, slim=0.88, beard=False, cloak=None, furc=FURB,
                 hatc=None, sash=None, wing=False, shieldc=None, pants=None, collar=True, plate=None):
        super().__init__(main, second, plate=None, hat='none', hair=hair, skin=skin, slim=slim, cloak=cloak, robe=False, beard=beard)
        self.kind, self.khat, self.furc, self.hatc, self.sashc, self.wing, self.collar = kind, khat, furc, hatc or furc, sash or second, wing, collar
        self.pants = pants or pal('#4a4a56', '#22222a', '#76768a')
        self.up = main
        self.fore = main
        self.gaunt = None
        self.shield_face, self.shield_rim = (shieldc or main), (GILT if kind == 'scale' else WOOD)
        self.flag = (main, second)
        self.iplume = False
        self.plate = plate

    def back(self, a):
        if self.wing:   # a pair of upright feathered wings on a frame behind the shoulders (the winged hussar's kryly)
            for s in (-1, 1):
                for k in range(8):
                    ang = math.radians(-100 + k * 11) if s > 0 else math.radians(-80 - k * 11)
                    L = 150 - abs(k - 3) * 6
                    base = (200 + s * 40, 180)
                    tip = (base[0] + math.cos(ang) * L * 0.9, base[1] + math.sin(ang) * L)
                    a.tube([base, tip], 22 - k, KWHT['b'], KWHT['d'], KWHT['l'])
            a.line([(160, 176), (240, 176)], 8, WOOD['d'])
        super().back(a)

    def body(self, a):
        w = 70 * self.slim
        k = self.kind
        m, s = self.main, self.second
        if not self.nolegs:
            if k in ('robe',):
                a.blob([(200 - w, 200), (200 + w, 200), (200 + w * 1.2, 288), (200, 308), (200 - w * 1.2, 288)], m['b'], m['d'], m['l'])
                a.line([(200, 240), (200, 302)], 4, m['d'])
                a.line([(200 - w * 1.1, 286), (200, 302), (200 + w * 1.1, 286)], 8, self.furc['l'])
            else:
                legs(a, (180, 284), (220, 284), self.pants, BOOT, hipL=(184, 240), hipR=(216, 240), w=24 * self.slim)
                # the kaftan skirt, long to the knee, with a fur or gold hem
                a.blob([(200 - w * 0.78, 238), (200 + w * 0.78, 238), (200 + w * 0.92, 282), (200, 292), (200 - w * 0.92, 282)], m['b'], m['d'], m['l'])
                a.line([(200 - w * 0.9, 282), (200, 292), (200 + w * 0.9, 282)], 8, (self.furc if k in ('fur', 'scale') else s)['b'])
                a.line([(200, 250), (200, 288)], 3, m['d'])
        torso(a, 200, 208, w, 54, m)
        if k == 'scale':   # scale or mail armour over the kaftan: rows of small plates, gilt rivets
            a.blob([(200 - w * 0.64, 190), (200 + w * 0.64, 190), (200 + w * 0.58, 254), (200, 264, 1), (200 - w * 0.58, 254)], SCALE['b'], SCALE['d'], SCALE['l'])
            for y in range(200, 256, 11):
                for x in range(-3, 4):
                    a.dot(200 + x * w * 0.17 + (7 if (y // 11) % 2 else 0), y, 3.2, SCALE['d'])
            a.line([(200, 190), (200, 258)], 3, GILT['d'])
        elif k in ('kaftan', 'fur'):
            # frogging: braided cross-bars down the chest in the second colour, with button dots
            for y in (200, 214, 228, 242):
                a.line([(200 - w * 0.34, y), (200 + w * 0.34, y)], 4, s['b'])
            for y in (200, 214, 228, 242):
                a.dot(200, y, 3.4, GILT['b'], ink=1)
            if k == 'fur':
                a.blob([(200 - w * 0.5, 192), (200 + w * 0.5, 192), (200 + w * 0.4, 250), (200, 258), (200 - w * 0.4, 250)], self.furc['b'], self.furc['d'], self.furc['l'], ink=3)
                for y in (204, 220, 236):
                    a.line([(200 - w * 0.34, y), (200 + w * 0.34, y)], 3, self.furc['d'])
        elif k == 'robe':
            a.line([(200 - w * 0.5, 190), (200, 214), (200 + w * 0.5, 190)], 6, self.furc['b'])
            a.line([(200, 214), (200, 262)], 4, s['b'])
        if self.plate:
            a.blob([(200 - w * 0.62, 196), (200 + w * 0.62, 196), (200 + w * 0.54, 252), (200, 262, 1), (200 - w * 0.54, 252)], self.plate['b'], self.plate['d'], self.plate['l'])
        # the sash: a broad coloured cloth belt tied at the waist with hanging ends
        a.blob([(200 - w * 0.9, 246), (200 + w * 0.9, 246), (200 + w * 0.86, 262), (200 - w * 0.86, 262)], self.sashc['b'], self.sashc['d'], self.sashc['l'], sharp=True, ink=3)
        if k != 'robe' and not self.nolegs:
            a.tube([(228, 258), (240, 290)], 9, self.sashc['b'], self.sashc['d'], self.sashc['l'])
        belt(a, 254, w * 0.9, LEATH, GILT)

    def shoulders(self, a):
        for s in (-1, 1):
            x = 200 + s * 66 * self.slim
            sp = SCALE if self.kind == 'scale' else self.main
            a.blob(ell(x, 188, 28 * self.slim, 24, 12), sp['b'], sp['d'], sp['l'])
            if self.kind == 'scale':
                a.blob(ell(x, 186, 20 * self.slim, 15, 10), GILT['b'], GILT['d'], GILT['l'], ink=2)
            if self.kind == 'fur':
                fur_ring(a, x, 190, 28 * self.slim, 24, self.furc, 7)

    def top(self, a):
        self.shoulders(a)
        r = 34 * min(1.0, self.slim + 0.1)
        x, y = 200, 186
        if self.collar and self.kind in ('kaftan', 'scale', 'fur', 'robe'):   # a fur collar round the neck
            fur_ring(a, x, y + r * 0.7, r * 1.15, r * 0.7, self.furc, 9)
        h = self.khat
        c = self.hatc
        if h == 'hood':
            a.blob(ell(x, y + r * 0.1, r * 1.3, r * 1.2, 16), c['b'], c['d'], c['l'])
        head(a, (x, y), r, self)
        if h == 'kolpak':   # a tall fur hat, its coloured cloth crown showing on top
            fur_ring(a, x, y - r * 0.18, r * 1.1, r * 0.98, c, 9)
            a.blob(ell(x, y - r * 0.22, r * 0.68, r * 0.62, 12), self.main['b'], self.main['d'], self.main['l'], ink=3)
            a.line([(x - r * 0.55, y - r * 0.5), (x + r * 0.45, y + r * 0.1)], 4, self.second['b'])
            a.dot(x + r * 0.05, y - r * 0.22, 5, GILT['b'], ink=2)
        elif h == 'ushanka':   # a fur hat with the ear flaps down either side of the face
            for sg in (-1, 1):
                a.blob(ell(x + sg * r * 0.95, y + r * 0.35, r * 0.34, r * 0.6, 10), c['b'], c['d'], c['l'])
            a.blob(ell(x, y - r * 0.2, r * 1.02, r * 0.86, 14), c['b'], c['d'], c['l'])
            for k in range(-2, 3):
                a.line([(x + k * r * 0.34, y - r * 0.8), (x + k * r * 0.36, y + r * 0.08)], 3, c['d'])
            a.dot(x, y - r * 0.15, 6, GILT['b'], ink=2)
        elif h == 'helm':   # a gilt spiked round helm with a mail aventail over the nape and a nose bar
            a.blob(ell(x, y - r * 0.02, r * 1.12, r * 0.98, 14), SCALE['d'], SCALE['d'], SCALE['b'])
            a.blob(ell(x, y - r * 0.2, r * 0.86, r * 0.8, 14), SCALE['b'], SCALE['d'], SCALE['l'])
            a.line([(x - r * 0.85, y - r * 0.05), (x, y + r * 0.08), (x + r * 0.85, y - r * 0.05)], 5, GILT['b'])
            a.line([(x, y - r * 0.9), (x, y + r * 0.3)], 5, GILT['b'])
            a.blob([(x - 7, y - r * 0.3), (x, y - r * 1.15, 1), (x + 7, y - r * 0.3)], GILT['l'], GILT['d'], None, sharp=True, ink=2)
        elif h == 'kokoshnik':   # a tall crown of ice, spikes up round the brow
            for k in range(-3, 4):
                a.blob([(x + k * r * 0.3 - 8, y - r * 0.22), (x + k * r * 0.34, y - r * (1.0 + (3 - abs(k)) * 0.14), 1), (x + k * r * 0.3 + 8, y - r * 0.22)], KICE['l'], KICE['d'], KICE['b'], sharp=True, ink=2)
            a.line([(x - r * 0.9, y - r * 0.15), (x, y - r * 0.3), (x + r * 0.9, y - r * 0.15)], 7, KICE['b'])
            a.dot(x, y - r * 0.28, 6, KWHT['l'], ink=2)
        elif h == 'antler':   # a shaman's antlered skull and fur cap
            a.blob(ell(x, y - r * 0.2, r * 1.0, r * 0.82, 14), c['b'], c['d'], c['l'])
            for sg in (-1, 1):
                a.tube([(x + sg * r * 0.5, y - r * 0.4), (x + sg * r * 1.3, y - r * 1.2), (x + sg * r * 1.5, y - r * 2.0)], 9, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
                for (t, dx, dy) in ((0.45, 0.8, -0.55), (0.75, 0.85, -0.2)):
                    px, py = x + sg * r * (0.5 + 1.0 * t), y - r * (0.4 + 1.6 * t)
                    a.tube([(px, py), (px + sg * r * dx * 0.5, py + r * dy)], 6, BONE['b'], BONE['d'], BONE['l'])
        elif h == 'bearhead':   # a bearskin hood: round ears and a brow of fur
            for sg in (-1, 1):
                a.blob(ell(x + sg * r * 0.8, y - r * 0.8, r * 0.34, r * 0.3, 10), c['b'], c['d'], c['l'], ink=3)
            fur_ring(a, x, y - r * 0.18, r * 1.1, r * 0.96, c, 9)
            a.blob(ell(x, y - r * 0.12, r * 0.6, r * 0.5, 12), c['d'], c['d'], c['b'], ink=2)
        elif h == 'cap':   # a plain wool cap with a fur band
            a.blob(ell(x, y - r * 0.2, r * 0.96, r * 0.8, 14), self.main['b'], self.main['d'], self.main['l'])
            a.line([(x - r * 0.9, y - r * 0.05), (x, y + r * 0.1), (x + r * 0.9, y - r * 0.05)], 8, c['b'])
        elif h == 'crown':   # a gilt crown with arches, over a fur band
            a.line([(x - r * 0.9, y - r * 0.08), (x, y + r * 0.06), (x + r * 0.9, y - r * 0.08)], 9, c['b'])
            for k in range(-2, 3):
                a.blob([(x + k * r * 0.34 - 7, y - r * 0.2), (x + k * r * 0.36, y - r * 0.85, 1), (x + k * r * 0.34 + 7, y - r * 0.2)], GILT['b'], GILT['d'], GILT['l'], sharp=True, ink=2)
            a.dot(x, y - r * 0.5, 6, KRED['b'], ink=2)


def K(i=0, **kw):
    m, s = kw.pop('look', None) or LOOKS[i % len(LOOKS)]
    kw.setdefault('hair', HAIRS[i % len(HAIRS)])
    kw.setdefault('skin', SKINS[i % 6])
    kw.setdefault('beard', i % 3 != 1)
    kw.setdefault('furc', [FURB, FURD, FURG, FURB][i % 4])
    return Ksl(m, s, **kw)


def add_unit(base, looks, kits, b=B20, commands=None):
    """kits: (suffix, weapon, shield). The first look is the main picture; the rest are the mix."""
    for suf, w, sh in kits:
        k = base + suf
        SHEET.add(k, kfigure(looks[0], w, sh), b)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', kfigure(L, w, sh), b)
    for role, (look, w) in (commands or {}).items():
        SHEET.add(f'{base}-{role}', kfigure(look, w, False, role), b)


def cmd(i, weapon='sword', std=True, mus=True, **kw):
    out = {'champion': (K(i, **{'khat': 'helm', **kw}), weapon)}
    if std:
        out['standard'] = (K(i + 1, **kw), weapon)
    if mus:
        out['musician'] = (K(i + 2, **kw), weapon)
    return out


KW = [('', 'sword', False), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True),
      ('-ranged', 'longbow', False), ('-paired', 'paired', False), ('-great', 'great', False), ('-halberd', 'halberd', False)]
KHATS = ['kolpak', 'ushanka', 'kolpak', 'cap', 'ushanka']

# ---------------------------------------------------------------- CORE foot
KOS = [K(i, khat=KHATS[i % 5], look=[(KRED, KWHT), (KBLU, KWHT), (KGRN, KWHT), (KRED, GILT), (KBLU, GILT)][i % 5]) for i in range(5)]
add_unit('tow-ksl-kossars', KOS, KW, commands=cmd(0, 'sword', look=(KRED, KWHT)))
MIL = [K(i + 2, khat=['cap', 'ushanka', 'cap', 'kolpak'][i % 4], collar=False, slim=0.86, look=[(KBRN, KRED), (KGRN, KBRN), (KBRN, KBLU), (KGRY, KRED)][i % 4], beard=(i % 2 == 0)) for i in range(4)]
add_unit('tow-ksl-city-militia', MIL, [('', 'halberd', False), ('-halberd', 'halberd', False), ('-spear-shield', 'spear', True), ('-spear', 'spear', False)],
         commands=cmd(1, 'halberd', collar=False, slim=0.86, look=(KBRN, KRED), khat='cap'))

# ---------------------------------------------------------------- SPECIAL foot
KRM = [K(i + 1, kind='scale', khat='helm', slim=0.96, beard=(i % 2 == 0), look=[(KRED, GILT), (KBLU, GILT), (KRED, GILT), (KGRN, GILT)][i % 4], shieldc=[KRED, KBLU, KRED, KGRN][i % 4]) for i in range(4)]
add_unit('tow-ksl-kreml-guard', KRM, [('', 'sword', True), ('-shield', 'sword', True), ('-great', 'great', False)],
         commands=cmd(0, 'sword', kind='scale', slim=0.96, look=(KRED, GILT)))
ICG = [K(i, kind='fur', khat=['ushanka', 'bearhead', 'ushanka', 'bearhead'][i % 4], furc=[FURW, FURG, FURW, FURG][i % 4], look=[(KICE, KWHT), (KBLU, KWHT), (KICE, KBLU), (KWHT, KICE)][i % 4],
         hair=['blond', 'grey', 'blond', 'brown'][i % 4]) for i in range(4)]
add_unit('tow-ksl-ice-guard', ICG, [('', 'sword', False), ('-paired', 'paired', False), ('-halberd', 'halberd', False), ('-spear-shield', 'spear', True), ('-spear', 'spear', False), ('-ranged', 'longbow', False), ('-ranged-shield', 'longbow', True), ('-shield', 'sword', True)],
         commands=cmd(0, 'sword', kind='fur', khat='ushanka', furc=FURW, look=(KICE, KWHT)))
STR = [K(i, khat=['kolpak', 'kolpak', 'ushanka', 'kolpak'][i % 4], furc=[FURD, FURB, FURD, FURG][i % 4], look=[(KRED, KBLU), (KRED, KBLU), (KRED, GILT), (KRED, KWHT)][i % 4], slim=0.86) for i in range(5)]
add_unit('tow-ksl-streltsi', STR, [('', 'handgun', False), ('-ranged', 'handgun', False), ('-halberd', 'halberd', False)],
         commands=cmd(0, 'handgun', look=(KRED, KBLU), khat='kolpak'))
HUN = [K(i + 2, kind='fur', khat=['hood', 'ushanka', 'bearhead', 'hood'][i % 4], hatc=[FURD, None, FURB, FURG][i % 4], furc=[FURD, FURB, FURG, FURD][i % 4], slim=0.84,
         look=[(KGRN, FURB), (KBRN, KGRN), (KGRY, KBRN), (KGRN, KBRN)][i % 4], hair=HAIRS[(i + 2) % 7]) for i in range(4)]
add_unit('tow-ksl-sibyrian-hunters', HUN, [('', 'longbow', False), ('-ranged', 'longbow', False), ('-crossbow', 'crossbow', False), ('-throw', 'javelins', False)],
         commands={'champion': (K(5, kind='fur', khat='bearhead', slim=0.84, look=(KGRN, FURB), furc=FURD), 'longbow'),
                   'musician': (K(3, kind='fur', khat='hood', hatc=FURG, slim=0.84, look=(KBRN, KGRN), furc=FURG), 'longbow')})
KVA = [K(i + 3, khat=['cap', 'ushanka', 'cap', 'ushanka'][i % 4], collar=False, slim=0.86, pants=pal('#6a5a4a', '#32281e', '#9a8a78'),
         look=[(pal('#8a6a3a', '#42300e', '#bc9a64'), KRED), (pal('#7a7a70', '#3a3a34', '#aaaaa0'), KRED), (KBRN, KRED), (pal('#8a6a3a', '#42300e', '#bc9a64'), KBLU)][i % 4]) for i in range(4)]
add_unit('tow-ksl-kvassnics', KVA, [('', 'javelins', False), ('-ranged', 'javelins', False)],
         commands={})


# ---------------------------------------------------------------- CHARACTERS on foot
KC = [('', 'sword'), ('-shield', 'sword'), ('-paired', 'paired'), ('-spear', 'spear'), ('-great', 'great'), ('-halberd', 'halberd'), ('-ranged', 'handgun')]
BOY = K(0, kind='scale', khat='helm', look=(KRED, GILT), furc=FURD, cloak=KBLU, slim=0.96, beard=True, hair='brown')
ATA = K(1, kind='kaftan', khat='kolpak', look=(KBLU, KWHT), furc=FURB, cloak=None, slim=0.9, beard=True, hair='black', sash=KRED)
for suf, w in KC:
    SHEET.add('tow-ksl-commanders-boyar' + suf, kfigure(BOY, w, suf.endswith('shield')), B20)
    SHEET.add('tow-ksl-commanders-ataman' + suf, kfigure(ATA, w, suf.endswith('shield')), B20)
SHEET.add('tow-ksl-commanders-ataman-standard', kfigure(K(2, kind='kaftan', khat='kolpak', look=(KBLU, KWHT), furc=FURB, slim=0.9, beard=True), 'sword', False, 'standard'), B20)
SHEET.add('tow-ksl-commanders-boyar-standard', kfigure(K(2, kind='scale', khat='helm', look=(KRED, GILT), slim=0.96), 'sword', False, 'standard'), B20)
# ice witches and frost maidens: white and blue furs, ice crowns; hags: dark crones in grey and plum
IWI = K(1, kind='robe', khat='kokoshnik', look=(KICE, KWHT), furc=FURW, cloak=KWHT, slim=0.9, beard=False, hair='blond', skin=S3, sash=KBLU)
FRM = K(0, kind='robe', khat='kokoshnik', look=(KWHT, KICE), furc=FURW, cloak=None, slim=0.84, beard=False, hair='blond', skin=S3, sash=KICE)
for suf, w in (('', 'staff'), ('-hand', 'sword'), ('-great', 'great')):
    SHEET.add('tow-ksl-ice-witches-ice-witch' + suf, kfigure(IWI, w), B20)
    SHEET.add('tow-ksl-ice-witches-frost-maiden' + suf, kfigure(FRM, w), B20)
HGM = K(3, kind='robe', khat='hood', hatc=KBLK, look=(KBLK, KPUR), furc=FURG, cloak=KPUR, slim=0.9, beard=False, hair='grey', skin=S4, sash=KPUR)
HGW = K(2, kind='robe', khat='hood', hatc=KGRY, look=(KGRY, KPUR), furc=FURD, cloak=None, slim=0.86, beard=False, hair='grey', skin=S4, sash=KPUR)
for suf, w in (('', 'staff'), ('-hand', 'sword')):
    SHEET.add('tow-ksl-hags-hag-mother' + suf, kfigure(HGM, w), B20)
    SHEET.add('tow-ksl-hags-hag-witch' + suf, kfigure(HGW, w), B20)
# patriarchs of Ursun: heavy bear-fur robes, a bear skull staff
PAT = K(3, kind='robe', khat='bearhead', hatc=FURB, look=(KBRN, GILT), furc=FURB, cloak=FURB, slim=1.0, beard=True, hair='grey', sash=KRED)
PAT2 = K(1, kind='robe', khat='bearhead', hatc=FURD, look=(KBRN, KRED), furc=FURD, cloak=None, slim=0.94, beard=True, hair='brown', sash=GILT)
for suf, w in (('', 'staff'), ('-hand', 'sword'), ('-great', 'great')):
    SHEET.add('tow-ksl-patriarchs-supreme-patriarch' + suf, kfigure(PAT, w), B20)
    SHEET.add('tow-ksl-patriarchs-patriarch' + suf, kfigure(PAT2, w), B20)
SHA = K(2, kind='fur', khat='antler', hatc=FURD, look=(KBRN, KGRN), furc=FURD, cloak=FURB, slim=0.86, beard=True, hair='grey', skin=S4)
SHEET.add('tow-ksl-shaman', kfigure(SHA, 'staff'), B20)
SHEET.add('tow-ksl-shaman-hand', kfigure(SHA, 'sword'), B20)
RGR = K(2, kind='fur', khat='hood', hatc=FURG, look=(KGRN, FURB), furc=FURG, cloak=KGRN, slim=0.86, beard=True, hair='brown')
for suf, w in (('', 'longbow'), ('-ranged', 'longbow'), ('-hand', 'sword'), ('-paired', 'paired'), ('-great', 'great')):
    SHEET.add('tow-ksl-ranger' + suf, kfigure(RGR, w), B20)
DRO = K(4, kind='kaftan', khat='ushanka', look=(KRED, KWHT), furc=FURB, slim=0.88, beard=False, hair='red', sash=KBLU)
SHEET.add('tow-ksl-droyaska', kfigure(DRO, 'paired'), B20)
SHEET.add('tow-ksl-droyaska-hand', kfigure(DRO, 'sword'), B20)
# named characters
BOR = K(3, kind='fur', khat='bearhead', hatc=FURD, look=(KBRN, KRED), furc=FURD, slim=1.12, beard=True, hair='brown', cloak=FURD)
SHEET.add('tow-ksl-boris-ursus', kfigure(BOR, 'great', True), B20)
KAT = K(1, kind='robe', khat='crown', hatc=FURW, look=(KICE, KWHT), furc=FURW, cloak=KICE, slim=0.88, beard=False, hair='blond', skin=S3, sash=GILT)
SHEET.add('tow-ksl-tzarina-katarin-bokha', kfigure(KAT, 'staff'), B20)
KOT = K(0, kind='scale', khat='crown', hatc=FURW, look=(KBLU, GILT), furc=FURW, cloak=KRED, slim=1.0, beard=True, hair='brown')
SHEET.add('tow-ksl-kostaltyn', kfigure(KOT, 'sword', True), B20)
YUR = K(0, kind='scale', khat='helm', look=(KBLU, GILT), furc=FURB, cloak=KBLU, slim=1.02, beard=True, hair='brown')
SHEET.add('tow-ksl-yuri-barkhov', kfigure(YUR, 'sword', True), B20)
SAL = K(2, kind='kaftan', khat='crown', hatc=FURW, look=(KGRN, GILT), furc=FURW, cloak=KGRN, slim=0.96, beard=True, hair='grey')
SHEET.add('tow-ksl-tzar-saltan', kfigure(SAL, 'sword', True), B20)
OST = K(3, kind='robe', khat='hood', hatc=pal('#6a5a4a', '#32281e', '#9a8a78'), look=(pal('#6a5a4a', '#32281e', '#9a8a78'), KPUR), furc=FURG, slim=0.8, beard=False, hair='grey', skin=S4, sash=KPUR)
SHEET.add('tow-ksl-mother-ostankya', kfigure(OST, 'staff'), B20)
IGR = K(1, kind='scale', khat='helm', look=(KBLK, GILT), furc=FURD, cloak=KBLK, slim=1.06, beard=True, hair='black')
SHEET.add('tow-ksl-igor-the-terrible', kfigure(IGR, 'great'), B20)
MIS = K(4, kind='fur', khat='bearhead', hatc=FURW, look=(KGRY, KRED), furc=FURW, slim=1.1, beard=True, hair='red', cloak=None)
SHEET.add('tow-ksl-miska-the-slaughterer', kfigure(MIS, 'great'), B20)
NAR = K(1, kind='scale', khat='helm', look=(KGRY, GILT), furc=FURG, slim=0.88, beard=False, hair='blond', skin=S3, plate=SCALE)
SHEET.add('tow-ksl-naryska-leysa', kfigure(NAR, 'sword', True), B20)
ILJ = K(2, kind='fur', khat='bearhead', hatc=FURB, look=(KGRN, FURB), furc=FURB, slim=1.1, beard=True, hair='grey')
SHEET.add('tow-ksl-ilja-of-murova', kfigure(ILJ, 'great'), B20)
SHEET.add('tow-ksl-ilja-of-murova-ranged', kfigure(ILJ, 'longbow'), B20)
ULR = K(1, kind='fur', khat='ushanka', look=(KBLU, KWHT), furc=FURW, slim=0.84, beard=False, hair='blond', skin=S3, cloak=KBLU)
SHEET.add('tow-ksl-ulrika-magdova-straghov', kfigure(ULR, 'longbow'), B20)
CRW = K(2, khat='cap', collar=False, look=(KBRN, KRED), slim=0.86)
SHEET.add('tow-ksl-crew', kfigure(CRW, 'sword'), B20)
SHEET.add('tow-ksl-drummer', kfigure(K(1, khat='kolpak', look=(KRED, KWHT)), 'sword', False, 'musician'), B20)


# ---------------------------------------------------------------- BIG sheet: bears, horses, sleds, wagons
def add_big(key, fn, base, ov, vs=()):
    BIGS.add(key, fn, base, ov, canvas(base, ov))
    for j, v in enumerate(vs, 1):
        BIGS.add(f'{key}#v{j}', v, base, ov, canvas(base, ov))


def rider_on(a, B, weapon, role, cx=200, cy=350, k=0.74, shield=False):
    B.nolegs = True
    f = kfigure(B, weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


def cloth(a, i, x0=138, x1=262, y0=290, y1=440):
    """a saddle cloth in the rider's colours, fur-trimmed at the hem"""
    m, s = LOOKS[i % 6]
    a.blob([(x0, y0), (x1, y0), (x1 + 4, y1), (x0 - 4, y1)], m['b'], m['d'], m['l'], sharp=True, ink=4)
    a.line([(x0, y1 - 8), (x1, y1 - 8)], 14, FURW['b'])
    a.line([(x0, y0 + 24), (x1, y0 + 24)], 5, s['b'])
    for x in (170, 230):
        a.line([(x, y0 + 30), (x, y1 - 20)], 3, s['d'])


def lance(a, col=KRED):
    a.tube([(118, 270), (96, 690)], 9, WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob([(88, 678), (96, 722, 1), (104, 678)], STEEL['b'], STEEL['d'], STEEL['l'], sharp=True, ink=3)
    a.blob([(94, 620), (96, 680), (126, 650)], col['b'], col['d'], None, sharp=True, ink=2)   # a pennon


def mounted(weapon='sword', role=None, i=0, look=None, shield=False, coat=None, barding=None, lance_on=None, cl=True):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 92, 330)
        B = look or K(i)
        h = fresh(400, 800, a)
        horse(h, coat or I.COATS[i % 5], MANE, cloth=None, barding=barding, chanfron=None)
        embed(a, h, 200, 60, 200, 60, 1.0)
        if cl:
            cloth(a, i)
        rider_on(a, B, weapon, role, cy=350, shield=shield)
        if (weapon == 'spear') if lance_on is None else lance_on:
            lance(a, LOOKS[i % 6][0])
        return a
    return draw


# ---- bears (drawn once on the 650 x 1083 lion canvas, then embedded at a scale)
BEAR = pal('#6a4a30', '#34200e', '#9a7452')
BEARD = pal('#3e2e22', '#1a120a', '#6a5238')
BEARW = pal('#e8eaee', '#9aa0ac', '#ffffff')
ICEB = pal('#9ad0f0', '#3e80b0', '#e8f8ff')
SNOWL = pal('#dce0e8', '#8a90a0', '#fafcff')


def bear_art(o, coat=BEAR, harness=None, ice=False):
    cx = 325
    four_legs(o, cx, coat, BONE if not ice else KICE)
    o.tube([(cx, 400), (cx, 360)], 50, coat['b'], coat['d'], coat['l'])   # a stub tail
    o.blob(ell(cx, 590, 135, 205, 16), coat['b'], coat['d'], coat['l'])
    o.blob(ell(cx, 505, 122, 100, 14), coat['b'], coat['d'], coat['l'])   # the shoulder hump
    for k in range(10):   # shaggy fur streaks
        y = 470 + k * 30
        for sg in (-1, 1):
            o.line([(cx + sg * (60 + (k % 3) * 22), y), (cx + sg * (50 + (k % 3) * 22), y + 26)], 6, coat['d'])
    if ice:   # frozen crystal spines
        for k in range(6):
            y = 440 + k * 56
            o.blob([(cx - 16, y), (cx, y - 70 - (k % 2) * 24, 1), (cx + 16, y)], KWHT['l'], KICE['d'], KICE['b'], sharp=True, ink=3)
    if harness:   # a harness of broad straps with gilt studs, a spiked collar
        for y in (480, 640):
            o.line([(cx - 140, y), (cx + 140, y)], 22, harness['d'])
            o.line([(cx - 136, y - 4), (cx + 136, y - 4)], 6, harness['l'])
            for x in range(-120, 130, 48):
                o.dot(cx + x, y, 6, GILT['b'], ink=2)
    o.tube([(cx, 735), (cx, 830)], 150, coat['b'], coat['d'], coat['l'])
    o.blob(ell(cx, 885, 90, 82, 14), coat['b'], coat['d'], coat['l'])   # the head
    for sg in (-1, 1):   # round ears
        o.blob(ell(cx + sg * 66, 834, 26, 24, 10), coat['b'], coat['d'], coat['l'], ink=4)
        o.blob(ell(cx + sg * 66, 836, 12, 11, 8), coat['d'], coat['d'], None, ink=2)
        o.dot(cx + sg * 36, 890, 8, '#fff6c0' if ice else '#2a1a0a', ink=2)
    sn = BONE if not ice else KWHT
    o.blob(ell(cx, 945, 44, 40, 12), sn['b'] if coat is not BEAR else '#b08a62', sn['d'], sn['l'])
    o.blob(ell(cx, 972, 18, 12, 10), '#14100c', '#000', None, ink=3)
    for sg in (-1, 1):
        o.blob([(cx + sg * 14, 982), (cx + sg * 18, 1010, 1), (cx + sg * 24, 982)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
    if harness:
        o.line([(cx - 70, 860), (cx + 70, 860)], 12, harness['d'])
    return o


def put_bear(a, cx, cy, k, coat=BEAR, harness=None, ice=False):
    o = fresh(a.w, a.h, a)
    o.w, o.h = 650, 1083
    bear_art(o, coat, harness, ice)
    embed(a, o, cx, cy, 325, 541, k)


def war_bear(coat=BEAR, harness=pal('#5a2a1a', '#2a1208', '#8a5a3a')):
    def draw():
        a = Big(520, 520)
        a.shadow(260, 270, 150, 210)
        put_bear(a, 260, 260, 0.5, coat, harness)
        return a
    return draw


add_big('tow-ksl-war-bears', war_bear(), (40, 40), 1.3, [war_bear(BEARD), war_bear(BEAR), war_bear(BEARW)])


def great_bear(look=None, coat=BEAR, weapon='sword', role=None, shield=False, barded=False):
    def draw():
        a = Big(650, 975)
        a.shadow(325, 490, 220, 400)
        put_bear(a, 325, 487, 0.9, coat, pal('#7a1a1e', '#3a080a', '#b04a4e') if barded or look else None)
        if look is not None:
            a.blob([(255, 380), (395, 380), (402, 560), (248, 560)], KRED['b'], KRED['d'], KRED['l'], sharp=True, ink=4)
            a.line([(250, 548), (400, 548)], 12, FURW['b'])
            rider_on(a, look, weapon, role, cx=325, cy=470, k=0.78, shield=shield)
        return a
    return draw


add_big('tow-ksl-great-bear', great_bear(), (50, 75), 1.3, [great_bear(coat=BEARD)])
add_big('tow-ksl-great-bear-champion', great_bear(BOY, BEAR, 'sword', 'champion', True), (50, 75), 1.3)


def bear_rider(weapon, shield, i, role=None, look=None, coat=BEAR):
    def draw():
        a = Big(650, 650)
        a.shadow(325, 330, 230, 270)
        put_bear(a, 325, 325, 0.68, coat, pal('#7a1a1e', '#3a080a', '#b04a4e'))
        a.blob([(268, 230), (382, 230), (388, 400), (262, 400)], LOOKS[i % 6][0]['b'], LOOKS[i % 6][0]['d'], LOOKS[i % 6][0]['l'], sharp=True, ink=4)
        a.line([(264, 390), (386, 390)], 11, FURW['b'])
        rider_on(a, look or WLN(i, 'scale'), weapon, role, cx=325, cy=300, k=0.6, shield=shield)
        if weapon == 'spear':
            a.tube([(260, 220), (240, 600)], 9, WOOD['b'], WOOD['d'], WOOD['l'])
            a.blob([(232, 590), (240, 636, 1), (248, 590)], STEEL['b'], STEEL['d'], STEEL['l'], sharp=True, ink=3)
        return a
    return draw


def WLN(i, kind='scale', **kw):
    kw.setdefault('wing', True)
    kw.setdefault('furc', FURW)
    return K(i, kind=kind, khat='helm', slim=0.96, look=[(KRED, GILT), (KBLU, GILT), (KGRN, GILT), (KRED, KWHT)][i % 4], beard=(i % 2 == 0), **kw)


for suf, w, sh in [('', 'halberd', False), ('-halberd', 'halberd', False), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-shield', 'sword', True), ('-ranged', 'pistols', False)]:
    add_big('tow-ksl-war-bear-riders' + suf, bear_rider(w, sh, 0, look=WLN(0)), (50, 50), 1.3, [bear_rider(w, sh, j, look=WLN(j), coat=[BEAR, BEARD, BEARW][j % 3]) for j in (1, 2, 3)])
for r, i in (('champion', 1), ('standard', 2), ('musician', 3)):
    add_big(f'tow-ksl-war-bear-riders-{r}', bear_rider('spear', False, i, r, look=WLN(i + 4, 'scale')), (50, 50), 1.3)


def snow_leopard(i=0):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 90, 330)
        o = fresh(650, 1083, a)
        I.tiger_art(o, SNOWL, '#aab0c0')
        for r_, y in enumerate(range(450, 730, 46)):   # ring-and-dot rosettes on the flanks
            for s in (-1, 1):
                x = 325 + s * (80 + (r_ % 2) * 22)
                o.blob(ell(x, y, 17, 14, 10), '#6a7084', '#3a3e4c', None, ink=2)
                o.dot(x, y, 6, SNOWL['b'])
        embed(a, o, 200, 400, 325, 541, 0.74)
        return a
    return draw


add_big('tow-ksl-snow-leopards', snow_leopard(), HB, 1.6)

# ---- horses
KCAV = [('', 'sword', False), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-ranged', 'longbow', False), ('-ranged-shield', 'longbow', True)]


def cavalry(base, looks, kits, coat_of=None, barding=None, cmdlook=None, cmdw='sword', lance_on=None, cl=True):
    for suf, w, sh in kits:
        add_big(base + suf, mounted(w, None, 0, looks(0), sh, coat_of(0) if coat_of else None, barding, lance_on, cl),
                HB, 1.6, [mounted(w, None, i, looks(i), sh, coat_of(i) if coat_of else None, barding, lance_on, cl) for i in range(1, 4)])
    for r, i in (('champion', 1), ('standard', 2), ('musician', 3)):
        add_big(f'{base}-{r}', mounted(cmdw, r, i, (cmdlook or looks)(i + 4) if callable(cmdlook or looks) else cmdlook, False, coat_of(i) if coat_of else None, barding, False, cl), HB, 1.6)


def ungol(i):
    return K(i + 1, khat=['ushanka', 'kolpak', 'ushanka', 'cap'][i % 4], slim=0.84, look=[(KBRN, KRED), (KGRN, KBRN), (KBRN, KBLU), (KGRY, KRED)][i % 4], furc=[FURB, FURD, FURG, FURB][i % 4])


STEPPE = [pal('#a8743a', '#5e3c18', '#d8a66a'), pal('#7a4a2a', '#43260f', '#a8724a'), pal('#c8c4bc', '#8a867e', '#f2eee6'), pal('#5a4030', '#2a1c12', '#8a6a52')]
cavalry('tow-ksl-ungols', ungol, [('', 'sword', False), ('-paired', 'paired', False), ('-ranged', 'longbow', False), ('-shortbows', 'longbow', False)], coat_of=lambda i: STEPPE[i % 4])


def druz(i):
    return K(i + 2, kind='fur' if i % 2 else 'kaftan', khat=['kolpak', 'ushanka', 'kolpak', 'cap'][i % 4], slim=0.88, look=[(KBLU, KWHT), (KRED, KWHT), (KGRN, GILT), (KBLU, GILT)][i % 4])


cavalry('tow-ksl-druzhina', druz, KCAV)


def lancer(i):
    return WLN(i)


cavalry('tow-ksl-winged-lancers', lancer, [('', 'spear', True), ('-spear-shield', 'spear', True), ('-spear', 'spear', False), ('-ranged', 'pistols', False), ('-shield', 'sword', True)], lance_on=None)


def gryph(i):
    return K(i, kind='scale', khat='helm', wing=True, slim=1.0, furc=FURG, look=[(KBLU, GILT), (KBLU, GILT), (KGRY, GILT), (KBLU, GILT)][i % 4], plate=SCALE, beard=(i % 2 == 0))


GRYB = pal('#2c4ea0', '#14286a', '#6c90dc')
cavalry('tow-ksl-gryphon-legion', gryph, [('', 'spear', True), ('-spear-shield', 'spear', True), ('-spear', 'spear', False), ('-ranged', 'pistols', False), ('-shield', 'sword', True)], barding=GRYB)


def chek(i):
    return K(i + 3, khat='ushanka', slim=0.86, collar=True, look=[(KBLK, KRED), (KBLK, KRED), (KGRY, KRED), (KBLK, KWHT)][i % 4], furc=FURD, hair=['black', 'brown', 'black', 'grey'][i % 4])


cavalry('tow-ksl-chekists', chek, [('', 'sword', False), ('-ranged', 'pistols', False)], coat_of=lambda i: [I.COATS[1], I.COATS[1], I.COATS[0], I.COATS[1]][i % 4])


def brother(i):
    return K(i, kind='fur', khat='bearhead', slim=0.9, furc=[FURD, FURB, FURD, FURG][i % 4], hatc=[FURD, FURB, FURD, FURG][i % 4], look=[(KGRN, FURB), (KBRN, KGRN), (KGRN, FURB), (KGRY, KGRN)][i % 4])


cavalry('tow-ksl-brotherhood-of-the-bear', brother, [('', 'spear', True), ('-spear-shield', 'spear', True), ('-spear', 'spear', False), ('-ranged', 'longbow', False), ('-ranged-shield', 'longbow', True)])
add_big('tow-ksl-warhorse-champion', mounted('sword', 'champion', 1, BOY), HB, 1.6)


def bare_horse(i=0, barded=False):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 92, 330)
        h = fresh(400, 800, a)
        horse(h, I.COATS[i % 5], MANE, cloth=None, barding=GRYB if barded else None, chanfron=None)
        embed(a, h, 200, 60, 200, 60, 1.0)
        cloth(a, i, y0=300, y1=430)
        return a
    return draw


add_big('tow-ksl-warhorse', bare_horse(0), HB, 1.6, [bare_horse(i) for i in (1, 2, 3)])


# ---- team animals for sleds and wagons
def team(a, xs, y, k, coats, tail=False, barded=False):
    for j, x in enumerate(xs):
        h = fresh(400, 800, a)
        horse(h, coats[j % len(coats)], MANE, cloth=None, barding=GRYB if barded else None, chanfron=None, tail=tail)
        embed(a, h, x, y, 200, 240, k)


def crew_on(a, i, w, x, y, k=0.5, role=None, look=None):
    rider_big(a, look or K(i, khat='ushanka', slim=0.86), w, x, y, k, role)


def sled_body(a, cx, y0, y1, hw, m, s, runners=True, plated=False):
    if runners:
        for sg in (-1, 1):   # two long curved runners
            a.tube([(cx + sg * (hw + 24), y0 - 40), (cx + sg * (hw + 24), y1 - 20), (cx + sg * (hw + 8), y1 + 40)], 20, IRON['b'], IRON['d'], IRON['l'], smoothc=True)
    a.blob([(cx - hw - 12, y0), (cx + hw + 12, y0), (cx + hw + 12, y1), (cx + hw - 20, y1 + 26), (cx - hw + 20, y1 + 26), (cx - hw - 12, y1)], WOOD['b'], WOOD['d'], WOOD['l'], ink=4)
    a.blob([(cx - hw + 4, y0 + 20), (cx + hw - 4, y0 + 20), (cx + hw - 4, y1 - 10), (cx - hw + 4, y1 - 10)], m['b'], m['d'], m['l'], sharp=True, ink=3)
    for y in range(int(y0 + 60), int(y1 - 20), 70):
        a.line([(cx - hw + 4, y), (cx + hw - 4, y)], 8, s['b'])
    if plated:
        for sg in (-1, 1):
            for y in range(int(y0 + 24), int(y1 - 20), 44):
                a.dot(cx + sg * (hw - 14), y, 6, GILT['b'], ink=2)
    a.blob([(cx - hw - 4, y1 - 4), (cx + hw + 4, y1 - 4), (cx + hw - 20, y1 + 20), (cx - hw + 20, y1 + 20)], FURW['b'], FURW['d'], FURW['l'], ink=3)   # fur-lined prow


def light_sled(i=0):
    def draw():
        a = Big(650, 1300)
        a.shadow(325, 650, 240, 560)
        for sg in (-1, 1):   # the traces
            a.line([(325 + sg * 60, 730), (325 + sg * 75, 900)], 7, LEATH['d'])
        sled_body(a, 325, 170, 740, 110, KBLU, KWHT)
        a.tube([(325, 740), (325, 800)], 14, WOOD['b'], WOOD['d'], WOOD['l'])
        team(a, (270, 380), 770, 0.7, [I.COATS[2], I.COATS[4]], tail=False)
        crew_on(a, 1, 'handgun', 285, 470, 0.5)
        crew_on(a, 3, 'spear', 370, 340, 0.5)
        a.tube([(395, 300), (395, 720)], 9, WOOD['b'], WOOD['d'], WOOD['l'])
        a.blob([(387, 710), (395, 756, 1), (403, 710)], STEEL['b'], STEEL['d'], STEEL['l'], sharp=True, ink=3)
        return a
    return draw


def heavy_sled(i=0, cannon=False):
    def draw():
        a = Big(650, 1300)
        a.shadow(325, 650, 270, 580)
        sled_body(a, 325, 130, 700, 140, KRED, GILT, plated=True)
        a.tube([(325, 700), (325, 780)], 16, WOOD['b'], WOOD['d'], WOOD['l'])
        put_bear(a, 245, 890, 0.46, BEARD, pal('#7a1a1e', '#3a080a', '#b04a4e'))
        put_bear(a, 405, 890, 0.46, BEAR, pal('#7a1a1e', '#3a080a', '#b04a4e'))
        if cannon:   # the Tzar Cannon: a vast bronze mortar lashed to the bed, mouth forward
            a.blob(ell(325, 380, 124, 220, 18), BRASS['b'], BRASS['d'], BRASS['l'], ink=4)
            for y in (250, 380, 500):
                a.line([(205, y), (445, y)], 12, GILT['d'])
            a.blob(ell(325, 540, 96, 44, 14), '#101010', '#000', None, ink=3)
            a.blob(ell(325, 232, 74, 52, 14), BRASS['d'], BRASS['d'], BRASS['b'], ink=3)
            crew_on(a, 2, 'sword', 210, 650, 0.46)
            crew_on(a, 4, 'sword', 440, 650, 0.46)
        else:
            crew_on(a, 1, 'handgun', 270, 300, 0.56)
            crew_on(a, 2, 'spear', 380, 420, 0.56)
            crew_on(a, 5, 'sword', 270, 540, 0.56, look=K(5, kind='fur', khat='bearhead', furc=FURD, slim=0.9))
        return a
    return draw


add_big('tow-ksl-light-war-sled', light_sled(), (50, 100), 1.3)
add_big('tow-ksl-heavy-war-sled', heavy_sled(), (50, 100), 1.3)
add_big('tow-ksl-tzar-cannon', heavy_sled(cannon=True), (50, 100), 1.3)


def war_wagon(i=0):
    def draw():
        a = Big(650, 1300)
        a.shadow(325, 650, 260, 580)
        team(a, (255, 395), 850, 0.5, [I.COATS[0], I.COATS[1]], tail=False)
        team(a, (255, 395), 1010, 0.5, [I.COATS[3], I.COATS[0]], tail=False)
        a.tube([(325, 600), (325, 1100)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
        for sg in (-1, 1):   # four great wooden wheels, spoked, iron-tyred
            for y in (240, 520):
                M.spoked_wheel(a, 325 + sg * 238, y, 70, 30, WOOD, IRON, BRASS)
        # the armoured box: heavy planks, hide-covered, with firing loops and a banner of the army
        a.blob([(190, 100), (460, 100), (470, 640), (180, 640)], WOOD['d'], WOOD['d'], WOOD['b'], sharp=True, ink=5)
        a.blob([(204, 120), (446, 120), (456, 626), (194, 626)], KBRN['b'], KBRN['d'], KBRN['l'], sharp=True, ink=3)
        for y in range(160, 620, 52):
            a.line([(204, y), (446, y)], 5, KBRN['d'])
        for y in (180, 280, 380, 480, 580):
            for x in (214, 436):
                a.blob(ell(x, y, 7, 12, 8), '#14100c', '#000', None, ink=2)
        a.blob([(230, 150), (420, 150), (424, 330), (226, 330)], KRED['b'], KRED['d'], KRED['l'], sharp=True, ink=3)
        a.line([(325, 150), (325, 330)], 7, GILT['b'])
        a.line([(230, 240), (420, 240)], 7, GILT['b'])
        for sg in (-1, 1):
            for y in (110, 630):
                a.dot(325 + sg * 120, y, 12, IRON['b'], ink=3)
        for j, (x, y, w) in enumerate(((270, 400, 'longbow'), (385, 400, 'crossbow'), (270, 520, 'handgun'), (385, 520, 'halberd'), (325, 460, 'handgun'))):
            crew_on(a, j + 1, w, x, y, 0.5)
        return a
    return draw


add_big('tow-ksl-war-wagon', war_wagon(), (50, 100), 1.3)

# ---- guns
OAK = pal('#7a4a2a', '#3e220e', '#a87a52')
add_big('tow-ksl-cannon', M.cannon(metal=pal('#a87a3a', '#5a3a10', '#e0b468'), wood=OAK, tyre=IRON, band=GILT), (50, 75), 1.3)
add_big('tow-ksl-urugan-cannon', M.organ_gun(7, metal=pal('#b4bcc4', '#626a74', '#f0f4f8'), wood=OAK, band=GILT, tyre=IRON), (50, 75), 1.3)

# ---- Mother Ostankya's flying mortar and pestle, the Chicken-Legged Hut
STONE = pal('#8a8e96', '#4a4e56', '#bcc0c8')


def mortar_pestle():
    a = Big(400, 800)
    a.shadow(200, 400, 120, 330)
    a.tube([(200, 560), (250, 640), (290, 740)], 30, WOOD['b'], WOOD['d'], WOOD['l'], smoothc=True)   # the pestle trailing behind
    a.blob(ell(290, 748, 34, 26, 12), STONE['b'], STONE['d'], STONE['l'], ink=3)
    for k in range(7):   # a broom of twigs
        a.line([(200, 600), (200 + (k - 3) * 18, 760)], 5, WOOD['d'])
    a.blob(ell(200, 380, 140, 170, 20), STONE['b'], STONE['d'], STONE['l'], ink=5)
    a.blob(ell(200, 380, 112, 142, 20), STONE['d'], STONE['d'], STONE['b'], ink=4)
    a.blob(ell(200, 392, 96, 124, 20), pal('#4a3a30', '#221812', '#6a5448')['b'], '#221812', None, ink=3)
    for y in (260, 330, 400, 470, 530):
        a.line([(130, y), (270, y)], 3, STONE['d'])
    rider_on(a, OST, 'staff', None, cx=200, cy=400, k=0.8)
    return a


add_big('tow-ksl-mother-ostankya-mortar', mortar_pestle, HB, 1.6)


def hut():
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 250, 560)
    TALON = pal('#c8a84a', '#6a5410', '#ecd47a')
    for (x, y, sg) in ((78, 330, -1), (572, 330, 1), (78, 760, -1), (572, 760, 1)):   # four great scaly bird legs, claws spread
        a.tube([(cx + (x - cx) * 0.7, y), (x, y)], 46, TALON['b'], TALON['d'], TALON['l'])
        for ang in (-50, 0, 50):
            t = math.radians(ang + 90)
            a.tube([(x, y), (x + 80 * math.cos(t) * 0.8 + sg * 40, y + 90 * math.sin(t))], 20, TALON['b'], TALON['d'], TALON['l'])
            a.blob([(x + 80 * math.cos(t) * 0.8 + sg * 40 - 7, y + 90 * math.sin(t) - 3), (x + 94 * math.cos(t) * 0.8 + sg * 48, y + 108 * math.sin(t), 1), (x + 80 * math.cos(t) * 0.8 + sg * 40 + 7, y + 90 * math.sin(t) + 3)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
    a.blob([(cx - 200, 220), (cx + 200, 220), (cx + 210, 880), (cx - 210, 880)], WOOD['d'], WOOD['d'], WOOD['b'], sharp=True, ink=5)
    # a thatched roof: two pitches either side of the ridge, straw hatching
    for sg in (-1, 1):
        a.blob([(cx, 220) if sg < 0 else (cx, 220), (cx + sg * 200, 232), (cx + sg * 214, 868), (cx, 880)], pal('#c8a45a', '#7a5c22', '#ecd08a')['b'], '#7a5c22', '#ecd08a', sharp=True, ink=4)
        for k in range(14):
            a.line([(cx + sg * 20, 250 + k * 44), (cx + sg * 190, 260 + k * 44)], 4, '#8a6a2a')
    a.tube([(cx, 220), (cx, 880)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob([(cx + 60, 360), (cx + 130, 360), (cx + 130, 430), (cx + 60, 430)], STONE['b'], STONE['d'], STONE['l'], sharp=True, ink=3)   # a stone chimney
    a.blob(ell(cx + 95, 395, 22, 22, 10), '#2a2420', '#000', None, ink=2)
    for (x, y) in ((cx - 150, 200), (cx + 150, 200), (cx - 160, 900), (cx + 160, 900)):   # skulls on the fence posts
        a.tube([(x, y), (x, y + 30)], 12, WOOD['b'], WOOD['d'], WOOD['l'])
        a.blob(ell(x, y - 8, 20, 18, 10), BONE['b'], BONE['d'], BONE['l'], ink=3)
    a.blob([(cx - 36, 880), (cx + 36, 880), (cx + 36, 960), (cx - 36, 960)], WOOD['d'], WOOD['d'], WOOD['b'], sharp=True, ink=3)   # the door
    a.dot(cx + 18, 920, 5, GILT['b'], ink=2)
    return a


add_big('tow-ksl-chicken-legged-hut', hut, (50, 100), 1.3)


# ---- monsters: the Elemental Bear and the Frost Wyrm
def elemental_bear():
    a = Big(650, 1300)
    a.shadow(325, 650, 270, 560)
    put_bear(a, 325, 650, 1.18, ICEB, None, True)
    return a


add_big('tow-ksl-elemental-bear', elemental_bear, (50, 100), 1.3)
import tow_woc_big as WB   # noqa: E402
ICEW = pal('#b4dcf4', '#4a88b4', '#f0fbff')
ICEWING = pal('#a8d0ec', '#3a70a0', '#e4f6ff')


def frost_wyrm():
    a = Big(650, 1300)
    a.shadow(325, 650, 270, 580)
    d = WB.dragon(1, ICEW, KWHT, False, pal('#e8f8ff', '#8ab8d8', '#ffffff'), ICEWING)()
    embed(a, d, 325, 640, 325, 541, 1.02)
    return a


add_big('tow-ksl-frost-wyrm', frost_wyrm, (50, 100), 1.3)

import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('ksl', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
