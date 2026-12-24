# HOBGOBLINS (Warhammer Armies Project 9th edition) as TOKENS. Steppe-nomad goblinoids: sallow yellow-green skin, tall and lean, pointed ears,
# drooping moustaches, topknots and braids, fur-trimmed caps and conical lamellar helms, lamellar coats in leather and iron, curved sabres and
# short bows, riding giant wolves, hobhounds and snarlfangs; wolf chariots and war wagons, rocket launchas, scorpions, the Almas, wind daemons.
#
#   python3 tools/art/tow_redraw_hob.py svg ; tools/art/token-svg/shot.sh tools/art/token-hob <h> ; python3 tools/art/tow_redraw.py write hob
#   python3 tools/art/tow_redraw_hob.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-hob-big <h>
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import Art, pal, ell, limb, fist, haft, sword, spear, unit, add, V, perp, torso, legs, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, BONE, IRON, FUR
from tow_token_lib import Sheet
from tow_humans import Human, limb3, left_free, left_shield, back_shield, right_spear, head, flag, horn, both_front
import tow_machines as M
import tow_redraw_ind as I
import tow_redraw_nor as NOR
from tow_redraw_nor import Nor, fur_ring, belt, MAIL, IRONH, FURB, FURD, FURG, FURW, BOOT, WRAP, NRED, NBLU, NGRN, NOCH, NBRN, NGRY, NWHT, NBLK
from tow_woc_big import Big, embed, horse, fresh, MANE, wings, four_legs, dragon_head
from tow_redraw_ind import canvas, HB

B20 = (20, 20)
B25 = (25, 25)

HSK = [pal('#c6c27a', '#8a8644', '#e6e4a6'), pal('#b8c078', '#7e8644', '#dce4a0'), pal('#d0c486', '#928848', '#eee4b0'), pal('#b4b470', '#7a7a40', '#d8d89c')]
HAIRS = ['black', 'black', 'brown', 'grey', 'black']
# deel colours of the steppe: ochre, teal, rust, indigo, moss, plum; the trim in a second colour
TEAL = pal('#2f7a78', '#164240', '#62b0ac')
RUST = pal('#a8542a', '#5a2410', '#d88a5a')
INDI = pal('#3a4a8c', '#1a2252', '#7088c8')
MOSS = pal('#6a7a36', '#343e14', '#a0b066')
PLUM = pal('#7a3a64', '#3e1630', '#b070a0')
OCHR = pal('#c8982e', '#745412', '#ecc866')
CREAM = pal('#e4dcc0', '#a49c80', '#f8f2dc')
LOOKS = [(OCHR, TEAL), (TEAL, RUST), (RUST, OCHR), (INDI, CREAM), (MOSS, PLUM), (PLUM, OCHR)]
LAMS = [pal('#6a4a2a', '#2e1c0c', '#a07a4c'), pal('#8a8f98', '#464a52', '#c4c8d0'), pal('#4a3a2a', '#1c140c', '#7a634a'), pal('#7a5a30', '#36240c', '#b08a52')]
SHIELDS = [RUST, TEAL, OCHR, INDI, MOSS, PLUM]

SHEET = Sheet(os.path.join(HERE, 'token-hob'))
BIGS = Sheet(os.path.join(HERE, 'token-hob-big'))


class Hob(Nor):
    """kind: lam (lamellar coat over a deel) | deel (a padded coat) | robe (shaman) | rag (slave).
    nhat: topknot | fur (round fur-trimmed cap) | cone (conical lamellar helm, horsehair) | khan (tall fur hat with feathers) | scarf | hood | skull (shaman's skull cap)."""

    def __init__(self, main=OCHR, second=TEAL, kind='lam', nhat='topknot', hair='black', skin=None, lam=None, slim=0.9, **kw):
        sk = skin or HSK[0]
        super().__init__(main, second, kind='tunic' if kind == 'lam' else kind, hair=hair, nhat='none', skin=sk, slim=slim, beard=False, **kw)
        self.hk, self.hh = kind, nhat
        self.lam = lam or LAMS[0]
        self.shield_face, self.shield_rim = (kw.get('shieldc') or second), IRONH

    def body(self, a):
        super().body(a)
        if self.hk == 'lam':
            w = 70 * self.slim
            L = self.lam
            a.blob([(200 - w * 0.68, 192), (200 + w * 0.68, 192), (200 + w * 0.62, 258), (200, 268, 1), (200 - w * 0.62, 258)], L['b'], L['d'], L['l'])
            for y in range(200, 262, 9):   # rows of small lamellae
                a.line([(200 - w * 0.62, y), (200 + w * 0.62, y)], 2.4, L['d'])
            for x in range(-3, 4):
                a.line([(200 + x * w * 0.17, 192), (200 + x * w * 0.17, 262)], 1.6, L['d'])
            a.line([(200, 192), (200, 262)], 4, self.second['b'])   # the red lacing
            a.line([(200 - w * 0.62, 258), (200, 268), (200 + w * 0.62, 258)], 5, self.second['d'])
            belt(a, 254, w * 0.9, LEATH, BRASS)

    def shoulders(self, a):
        super().shoulders(a)
        if self.hk == 'lam':
            for s in (-1, 1):
                x = 200 + s * 66 * self.slim
                a.blob(ell(x, 186, 25 * self.slim, 21, 12), self.lam['b'], self.lam['d'], self.lam['l'])
                for dy in (-8, 0, 8):
                    a.line([(x - 15 * self.slim, 186 + dy), (x + 15 * self.slim, 186 + dy)], 2.2, self.lam['d'])

    def top(self, a):
        self.shoulders(a)
        r = 34 * min(1.0, self.slim + 0.1)
        x, y = 200, 186
        sk, hp, h, c = self.skin, self.hairp, self.hh, self.hatc
        for s in (-1, 1):   # the long pointed ears
            a.blob([(x + s * r * 0.62, y - r * 0.05), (x + s * r * 1.85, y - r * 0.75, 1), (x + s * r * 0.8, y + r * 0.4)], sk['b'], sk['d'], sk['l'], sharp=True, ink=3)
        if h == 'hood':
            a.blob(ell(x, y + r * 0.1, r * 1.3, r * 1.2, 16), c['b'], c['d'], c['l'])
        if h == 'topknot':   # a plait hanging down the back (up in the picture)
            a.tube([(x, y - r * 0.5), (x + r * 0.15, y - r * 1.2), (x - r * 0.1, y - r * 1.7)], 10, hp['b'], hp['d'], hp['l'], smoothc=True)
        head(a, (x, y), r, self)
        for s in (-1, 1):   # a drooping moustache
            a.tube([(x + s * r * 0.1, y + r * 0.62), (x + s * r * 0.5, y + r * 0.95), (x + s * r * 0.58, y + r * 1.4)], 5, hp['b'], hp['d'])
        if h == 'topknot':
            a.dot(x, y - r * 0.62, r * 0.28, hp['b'], ink=3)
            a.line([(x - r * 0.7, y - r * 0.05), (x + r * 0.7, y - r * 0.05)], 6, self.second['b'])   # a headband
        elif h == 'fur':   # round cap, fur band
            a.blob(ell(x, y - r * 0.2, r * 0.98, r * 0.84, 14), self.main['b'], self.main['d'], self.main['l'])
            fur_ring(a, x, y - r * 0.1, r * 1.12, r * 0.98, c, 9)
            a.blob(ell(x, y - r * 0.22, r * 0.66, r * 0.55, 12), self.main['b'], self.main['d'], self.main['l'])
            a.dot(x, y - r * 0.22, 4.5, self.second['b'], ink=2)
        elif h == 'cone':   # conical lamellar helm with a fur brim and a horsehair tassel
            for j in range(-2, 3):
                a.tube([(x + j * 4, y - r * 1.1), (x + j * r * 0.35, y - r * 1.7), (x + j * r * 0.5, y - r * 2.0)], 5, self.second['b'], self.second['d'])
            a.blob([(x - r * 0.95, y + r * 0.05), (x - r * 0.6, y - r * 0.7), (x, y - r * 1.25, 1), (x + r * 0.6, y - r * 0.7), (x + r * 0.95, y + r * 0.05), (x, y + r * 0.2)], self.lam['b'], self.lam['d'], self.lam['l'])
            for dy in (-0.7, -0.4, -0.1):
                a.line([(x - r * (0.85 + dy * 0.6), y + r * dy), (x + r * (0.85 + dy * 0.6), y + r * dy)], 2.6, self.lam['d'])
            fur_ring(a, x, y + r * 0.02, r * 1.05, r * 0.42, c, 8)
            a.dot(x, y - r * 1.15, 4.5, GOLD['b'], ink=2)
        elif h == 'khan':   # a tall fur hat, a golden plaque, two eagle feathers
            for s in (-1, 1):
                a.blob([(x + s * r * 0.3, y - r * 0.5), (x + s * r * 1.15, y - r * 1.4, 1), (x + s * r * 0.7, y - r * 0.4)], CREAM['b'], CREAM['d'], CREAM['l'], sharp=True, ink=2)
            a.blob(ell(x, y - r * 0.18, r * 1.05, r * 0.88, 14), c['b'], c['d'], c['l'])
            fur_ring(a, x, y - r * 0.1, r * 1.16, r * 1.02, c, 10)
            a.blob(ell(x, y - r * 0.2, r * 0.58, r * 0.5, 12), self.main['b'], self.main['d'], self.main['l'])
            a.blob(ell(x, y - r * 0.2, r * 0.2, r * 0.2, 8), GOLD['b'], GOLD['d'], GOLD['l'], ink=2)
        elif h == 'scarf':   # a slave's knotted headcloth
            a.blob(ell(x, y - r * 0.2, r * 0.9, r * 0.74, 14), self.main['b'], self.main['d'], self.main['l'])
            a.blob([(x + r * 0.6, y - r * 0.3), (x + r * 1.1, y - r * 0.8), (x + r * 1.2, y - r * 0.1)], self.main['b'], self.main['d'], None, sharp=True, ink=2)
        elif h == 'skull':   # shaman's skull cap with horns and feathers
            a.blob(ell(x, y - r * 0.2, r * 0.98, r * 0.8, 14), BONE['b'], BONE['d'], BONE['l'])
            for s in (-1, 1):
                a.tube([(x + s * r * 0.6, y - r * 0.4), (x + s * r * 1.3, y - r * 0.9), (x + s * r * 1.2, y - r * 1.6)], 9, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
                a.tube([(x + s * r * 0.4, y - r * 0.5), (x + s * r * 0.5, y - r * 1.3)], 6, NRED['b'], NRED['d'])


def H(i=0, **kw):
    m, s = kw.pop('look', None) or LOOKS[i % len(LOOKS)]
    kw.setdefault('hair', HAIRS[i % 5])
    kw.setdefault('skin', HSK[i % 4])
    kw.setdefault('lam', LAMS[i % 4])
    kw.setdefault('furc', [FURB, FURD, FURG, FURB][i % 4])
    kw.setdefault('shieldc', SHIELDS[i % 6])
    return Hob(m, s, **kw)


def hfigure(B, weapon='sword', shield=False, role=None):
    """weapon: sword (curved sabre) | paired | spear | halberd | great | longbow | throw | javelins | staff | claws | flail"""
    if weapon == 'staff' and not role:
        return NOR.staff_rune(B)
    if weapon == 'claws':
        return NOR.claws(B)
    return I.kfigure(B, weapon, shield, role)


def add_unit(base, looks, kits, b=B20, commands=None):
    for suf, w, sh in kits:
        k = base + suf
        SHEET.add(k, hfigure(looks[0], w, sh), b)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', hfigure(L, w, sh), b)
    for role, (look, w, sh) in (commands or {}).items():
        SHEET.add(f'{base}-{role}', hfigure(look, w, sh, role), b)


def cmd(i, weapon='sword', sh=True, std=True, mus=True, **kw):
    ck = {**kw, 'nhat': 'cone'}
    out = {'champion': (H(i, **ck), weapon, sh)}
    if std:
        out['standard'] = (H(i + 1, **kw), weapon, False)
    if mus:
        out['musician'] = (H(i + 2, **kw), weapon, False)
    return out


KW = [('', 'sword', False), ('-hand', 'sword', False), ('-shield', 'sword', True), ('-paired', 'paired', False), ('-spear', 'spear', False), ('-spear-shield', 'spear', True),
      ('-halberd', 'halberd', False), ('-great', 'great', False), ('-ranged', 'longbow', False), ('-ranged-shield', 'longbow', True)]

# ---------------------------------------------------------------- CORE foot
CUT = [H(i, kind=['lam', 'deel', 'lam', 'deel', 'lam'][i % 5], nhat=['fur', 'topknot', 'cone', 'fur', 'topknot'][i % 5], hatc=[FURB, FURD, FURG, FURD, FURB][i % 5], slim=0.9) for i in range(5)]
add_unit('tow-hob-cutthroats', CUT, [('', 'sword', True), ('-hand', 'sword', False), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-paired', 'paired', False)],
         commands=cmd(0, 'sword', True, kind='lam', slim=0.9))
ARC = [H(i + 1, kind='deel', nhat=['fur', 'topknot', 'hood', 'fur', 'topknot'][i % 5], hatc=[FURD, FURB, FURG, FURD, FURB][i % 5], slim=0.86) for i in range(5)]
add_unit('tow-hob-archers', ARC, [('', 'longbow', False), ('-ranged', 'longbow', False), ('-hand', 'sword', False)],
         commands=cmd(1, 'longbow', False, std=False, kind='deel', slim=0.86))
SLV = [H(i, kind='rag', nhat='scarf', slim=0.8, hair=['brown', 'black', 'grey'][i % 3], skin=HSK[(i + 2) % 4], look=[(pal('#8a7a5a', '#4a3e28', '#b8a880'), NBRN), (pal('#7a7468', '#3e3a30', '#a8a090'), NBRN), (pal('#9a8660', '#52422a', '#c8b488'), NGRY)][i % 3],
         pants=pal('#6a6454', '#322e24', '#948c7a')) for i in range(5)]
add_unit('tow-hob-kharash', SLV, [('', 'sword', False), ('-hand', 'sword', False), ('-spear', 'spear', False), ('-ranged', 'javelins', False)],
         commands={'champion': (H(2, kind='deel', nhat='fur', hatc=FURD, slim=0.9, look=(RUST, OCHR)), 'sword', False)})   # the slavedriver
# ---------------------------------------------------------------- SPECIAL foot
GIT = [H(i + 3, kind='deel', nhat=['topknot', 'hood', 'scarf', 'topknot', 'hood'][i % 5], hatc=[FURD, FURB, FURD, FURG, FURB][i % 5], slim=0.84, look=[(MOSS, PLUM), (PLUM, MOSS), (INDI, RUST), (RUST, INDI), (TEAL, OCHR)][i % 5]) for i in range(5)]
add_unit('tow-hob-sneaky-gits', GIT, [('', 'paired', False), ('-paired', 'paired', False), ('-ranged', 'throw', False), ('-hand', 'sword', False)],
         commands={'champion': (H(3, kind='deel', nhat='hood', hatc=FURD, slim=0.86, look=(PLUM, MOSS)), 'paired', False)})
# characters
KHAN = H(0, kind='lam', nhat='khan', hatc=FURG, look=(RUST, OCHR), lam=LAMS[1], cloak=TEAL, slim=0.98, hair='black', fur=True, furc=FURG)
ORLOK = H(2, kind='lam', nhat='cone', hatc=FURD, look=(TEAL, RUST), lam=LAMS[0], slim=0.94, hair='black')
KC = [('', 'sword', False), ('-hand', 'sword', False), ('-shield', 'sword', True), ('-paired', 'paired', False), ('-spear', 'spear', False), ('-spear-shield', 'spear', True),
      ('-halberd', 'halberd', False), ('-great', 'great', False), ('-ranged', 'longbow', False), ('-ranged-shield', 'longbow', True)]
for suf, w, sh in KC:
    SHEET.add('tow-hob-warlords-khan' + suf, hfigure(KHAN, w, sh), B20)
    SHEET.add('tow-hob-warlords-orlok' + suf, hfigure(ORLOK, w, sh), B20)
SHEET.add('tow-hob-warlords-khan-standard', hfigure(H(1, kind='lam', nhat='khan', hatc=FURG, look=(RUST, OCHR), slim=0.98), 'sword', False, 'standard'), B20)
SHEET.add('tow-hob-warlords-orlok-standard', hfigure(H(3, kind='lam', nhat='cone', hatc=FURD, look=(TEAL, RUST), slim=0.94), 'sword', False, 'standard'), B20)
GSH = H(1, kind='robe', nhat='skull', look=(INDI, OCHR), fur=True, furc=FURD, cloak=NBLK, slim=0.88, hair='grey', skin=HSK[2])
SHA = H(3, kind='robe', nhat='skull', look=(PLUM, TEAL), fur=False, slim=0.84, hair='black', skin=HSK[1])
for suf, w in (('', 'staff'), ('-hand', 'sword'), ('-great', 'great')):
    SHEET.add('tow-hob-shamans-great-shaman' + suf, hfigure(GSH, w), B20)
    SHEET.add('tow-hob-shamans-shaman' + suf, hfigure(SHA, w), B20)
TSL = H(4, kind='deel', nhat='hood', hatc=NBLK, look=(pal('#4a4e3a', '#20240e', '#7a8060'), NRED), slim=0.84, hair='black', skin=HSK[3])
for suf, w in (('', 'paired'), ('-paired', 'paired'), ('-ranged', 'throw')):
    SHEET.add('tow-hob-throat-slasher' + suf, hfigure(TSL, w), B20)
# named
SHEET.add('tow-hob-hobgobla-khan', hfigure(H(5, kind='lam', nhat='khan', hatc=FURB, look=(PLUM, OCHR), lam=LAMS[1], cloak=PLUM, slim=0.98, fur=True, furc=FURB), 'sword', True), B20)
SHEET.add('tow-hob-nergui', hfigure(H(1, kind='lam', nhat='cone', hatc=FURG, look=(INDI, CREAM), lam=LAMS[1], slim=0.96, hair='grey'), 'sword', False), B20)
SHEET.add('tow-hob-crew', hfigure(H(2, kind='deel', nhat='fur', hatc=FURB, slim=0.88, look=(RUST, OCHR)), 'sword', False), B20)
SHEET.add('tow-hob-packmaster', hfigure(H(3, kind='deel', nhat='fur', hatc=FURD, slim=0.9, look=(MOSS, RUST)), 'sword', False), B20)


# ================================================================ BIG sheet: wolves, hounds, chariots, machines, beasts
def add_big(key, fn, base, ov, vs=()):
    BIGS.add(key, fn, base, ov, canvas(base, ov))
    for j, v in enumerate(vs, 1):
        BIGS.add(f'{key}#v{j}', v, base, ov, canvas(base, ov))


def rider_on(a, B, weapon, role, cx=200, cy=380, k=0.74, shield=False):
    B.nolegs = True
    f = hfigure(B, weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


def hpad(a, i, x0=150, x1=250, y0=330, y1=440, lam=False):
    m, s = LOOKS[i % 6]
    if lam:   # lamellar barding over the wolf's back
        L = LAMS[i % 4]
        a.blob([(x0 - 14, y0 - 30), (x1 + 14, y0 - 30), (x1 + 20, y1 + 40), (x0 - 20, y1 + 40)], L['b'], L['d'], L['l'], sharp=True, ink=4)
        for y in range(y0 - 20, y1 + 36, 14):
            a.line([(x0 - 16, y), (x1 + 16, y)], 2.4, L['d'])
        a.line([(200, y0 - 30), (200, y1 + 40)], 4, s['b'])
        return
    a.blob([(x0, y0), (x1, y0), (x1 + 4, y1), (x0 - 4, y1)], m['b'], m['d'], m['l'], sharp=True, ink=4)
    a.line([(x0, y1 - 8), (x1, y1 - 8)], 12, FURB['b'])
    a.line([(x0, y0 + 20), (x1, y0 + 20)], 5, s['b'])


def lance(a, col=RUST):
    a.tube([(118, 270), (96, 690)], 9, WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob([(88, 678), (96, 722, 1), (104, 678)], METAL['b'], METAL['d'], METAL['l'], sharp=True, ink=3)
    a.blob([(94, 620), (96, 680), (126, 650)], col['b'], col['d'], None, sharp=True, ink=2)


HOUND = pal('#b89a5a', '#6a5224', '#e0c88a')
SPOT = '#5a3e1c'


def put_hound(a, cx, cy, k, coat=HOUND):
    o = fresh(a.w, a.h, a)
    o.w, o.h = 650, 1083
    NOR.wolf_art(o, coat, eye='#e8a020')
    for r_ in range(7):   # the hyena's blotches
        for c_ in range(3):
            o.dot(325 + (c_ - 1) * 60 + (r_ % 2) * 22, 470 + r_ * 36, 11, SPOT)
    embed(a, o, cx, cy, 325, 541, k)


def wolf_mount(weapon='sword', role=None, i=0, look=None, shield=False, coat=None, lancep=False, lam=False, hound=False, kheshig=False):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 92, 330)
        c = coat or [NOR.WOLFG, NOR.WOLFD, NOR.WOLFT, NOR.WOLFG][i % 4]
        if hound:
            put_hound(a, 200, 400, 0.74, coat or HOUND)
        else:
            NOR.put_wolf(a, 200, 400, 0.74, c, scars=(i % 4 == 3))
        hpad(a, i, lam=lam)
        rider_on(a, look or H(i), weapon, role, shield=shield)
        if lancep:
            lance(a, LOOKS[i % 6][1])
        return a
    return draw


def raider(i):
    return H(i + 2, kind=['deel', 'lam', 'deel', 'lam'][i % 4], nhat=['fur', 'topknot', 'cone', 'fur'][i % 4], hatc=[FURB, FURD, FURG, FURD][i % 4], slim=0.88)


def cav(base, kits, looks, lam=False, cmdw='sword', hound=False, coat=None):
    for suf, w, sh, lc in kits:
        add_big(base + suf, wolf_mount(w, None, 0, looks(0), sh, lancep=lc, lam=lam, hound=hound, coat=coat), HB, 1.6,
                [wolf_mount(w, None, i, looks(i), sh, lancep=lc, lam=lam, hound=hound, coat=coat) for i in range(1, 4)])
    for r, i in (('champion', 1), ('standard', 2), ('musician', 3)):
        add_big(f'{base}-{r}', wolf_mount(cmdw, r, i, looks(i + 4), r == 'champion', lam=lam, hound=hound, coat=coat), HB, 1.6)


cav('tow-hob-wolf-raiders', [('', 'sword', False, False), ('-hand', 'sword', False, False), ('-shield', 'sword', True, False), ('-spear', 'spear', False, False), ('-spear-shield', 'spear', True, False),
                             ('-ranged', 'longbow', False, False)], raider)
cav('tow-hob-mangudai', [('', 'longbow', False, False), ('-ranged', 'longbow', False, False), ('-hand', 'sword', False, False)], raider, coat=NOR.WOLFT)
KHE = lambda i: H(i, kind='lam', nhat='cone', hatc=[FURG, FURD][i % 2], lam=LAMS[(i + 1) % 4], look=LOOKS[(i + 3) % 6], slim=0.94)
cav('tow-hob-kheshig-wolf-riders', [('', 'spear', True, True), ('-shield', 'spear', True, True), ('-spear-shield', 'spear', True, True), ('-hand', 'sword', True, False)], KHE, lam=True, coat=NOR.WOLFD)
cav('tow-hob-ravagers', [('', 'paired', False, False), ('-paired', 'paired', False, False), ('-great', 'great', False, False)],
    lambda i: H(i, kind='deel', nhat=['topknot', 'hood', 'topknot', 'fur'][i % 4], hatc=FURD, slim=0.9, look=LOOKS[(i + 1) % 6]), hound=True, cmdw='paired')
# hobhounds: a pack animal, no rider
def hound_only(i=0):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 80, 330)
        put_hound(a, 200, 400, 0.74, [HOUND, pal('#9a8a6a', '#54482e', '#c8bc9c'), pal('#a88848', '#5e4418', '#d4b476')][i % 3])
        return a
    return draw


add_big('tow-hob-hobhounds', hound_only(0), HB, 1.6, [hound_only(1), hound_only(2)])

# named riders on wolves
def named_rider(look, weapon, big=False, shield=True, coat=NOR.WOLFD, lancep=False):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 92, 330)
        NOR.put_wolf(a, 200, 400, 0.74 if not big else 0.82, coat)
        hpad(a, 1, lam=True)
        rider_on(a, look, weapon, 'champion', shield=shield)
        if lancep:
            lance(a, RUST)
        return a
    return draw


add_big('tow-hob-ghazak-khan', named_rider(H(2, kind='lam', nhat='khan', hatc=FURG, look=(MOSS, OCHR), lam=LAMS[1], slim=0.98, cloak=MOSS), 'longbow', True, False), (30, 60), 1.6)
add_big('tow-hob-maglah-khan', named_rider(H(4, kind='lam', nhat='khan', hatc=FURD, look=(INDI, CREAM), lam=LAMS[1], slim=0.98, cloak=INDI), 'spear', False, True, lancep=True), HB, 1.6)
add_big('tow-hob-sobutai', named_rider(H(0, kind='lam', nhat='cone', hatc=FURG, look=(RUST, OCHR), lam=LAMS[1], slim=1.0, cloak=NBLK, hair='grey'), 'sword', False, True, coat=NOR.WOLFW), HB, 1.6)
# the mount a character is fitted to: giant wolf, snarlfang (50 x 75), warghan, with the character's colours
add_big('tow-hob-warlords-mounted', named_rider(KHAN, 'sword', False, True, coat=NOR.WOLFG), HB, 1.6)


def snarlfang(role=None, i=0):
    def draw():
        a = Big(650, 975)
        a.shadow(325, 490, 150, 460)
        NOR.put_wolf(a, 325, 490, 0.98, [NOR.WOLFD, NOR.WOLFG][i % 2], scars=True)
        for s in (-1, 1):   # a spiked collar
            for j in range(3):
                a.blob([(325 + s * (40 + j * 14) - 6, 760 + j * 8), (325 + s * (50 + j * 14), 736 + j * 8, 1), (325 + s * (40 + j * 14) + 6, 760 + j * 8)], METAL['l'], METAL['d'], None, sharp=True, ink=2)
        hpad(a, i, 245, 405, 470, 640, lam=True)
        rider_on(a, KHE(i), 'spear', role, cx=325, cy=560, k=1.05, shield=True)
        if role is None:
            a.tube([(205, 470), (180, 930)], 11, WOOD['b'], WOOD['d'], WOOD['l'])
            a.blob([(170, 910), (180, 960, 1), (190, 910)], METAL['b'], METAL['d'], METAL['l'], sharp=True, ink=3)
        return a
    return draw


for suf, r in (('', None), ('-champion', 'champion'), ('-standard', 'standard'), ('-musician', 'musician')):
    add_big('tow-hob-kheshig-snarlfang-riders' + suf, snarlfang(r, 0), (50, 75), 1.3, [snarlfang(r, 1)] if r is None else [])
add_big('tow-hob-snarlfang-rider', snarlfang('champion', 1), (50, 75), 1.3)

# ---- wolf chariot and war wagon (50 x 100)
def team(a, cx, y, n=2, k=0.5):
    xs = (cx - 80, cx + 80) if n == 2 else (cx - 120, cx, cx + 120)
    for j, x in enumerate(xs):
        NOR.put_wolf(a, x, y, k, [NOR.WOLFG, NOR.WOLFD, NOR.WOLFT][j % 3])


def felt_bed(a, cx, y0, y1, w=130):
    a.blob([(cx - w, y0), (cx + w, y0), (cx + w + 10, y1 - 100), (cx, y1, 1), (cx - w - 10, y1 - 100)], WOOD['d'], WOOD['d'], WOOD['b'], sharp=True, ink=5)
    a.blob([(cx - w + 16, y0 + 18), (cx + w - 16, y0 + 18), (cx + w - 8, y1 - 110), (cx, y1 - 36, 1), (cx - w + 8, y1 - 110)], pal('#c8b890', '#8a7a58', '#eee0b8')['b'], '#8a7a58', '#eee0b8', sharp=True, ink=3)
    for y in range(int(y0 + 50), int(y1 - 110), 44):
        a.line([(cx - w + 18, y), (cx + w - 18, y)], 3, '#8a7a58')
    for j, x in enumerate(range(cx - w + 10, cx + w, 50)):
        c = SHIELDS[j % 6]
        a.blob(ell(x + 14, y0 + 6, 20, 15, 10), c['b'], c['d'], c['l'], ink=3)


def wolf_chariot(role=None, lord=None):
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 250, 590)
        team(a, cx, 1000)
        a.tube([(cx, 660), (cx, 900)], 16, WOOD['b'], WOOD['d'], WOOD['l'])
        for sg in (-1, 1):
            M.spoked_wheel(a, cx + sg * 215, 400, 70, 30, WOOD, IRON, BRASS)
            a.tube([(cx + sg * 190, 394), (cx + sg * 250, 394)], 10, IRON['b'], IRON['d'], IRON['l'])
            for j in range(3):   # scythe-blades on the hubs
                a.blob([(cx + sg * 270, 380 + j * 20), (cx + sg * 330, 390 + j * 20, 1), (cx + sg * 270, 400 + j * 20)], METAL['l'], METAL['d'], None, sharp=True, ink=3)
        felt_bed(a, cx, 190, 700)
        for sg in (-1, 1):
            a.tube([(cx + sg * 90, 190), (cx + sg * 90, 70)], 7, WOOD['b'], WOOD['d'], WOOD['l'])
            a.blob([(cx + sg * 90 - 8, 76), (cx + sg * 90, 26, 1), (cx + sg * 90 + 8, 76)], METAL['b'], METAL['d'], METAL['l'], sharp=True, ink=3)
        if role == 'standard':
            flag(a, RUST, OCHR, pole_from=(cx + 100, 430), pole_to=(cx + 120, 70))
        rider_on(a, H(2, kind='deel', nhat='fur', hatc=FURB, slim=0.9), 'spear', None, cx=290, cy=340, k=0.62)
        rider_on(a, lord or H(4, kind='lam', nhat='cone', hatc=FURD, slim=0.92), 'sword', 'champion' if lord else None, cx=372, cy=430, k=0.62, shield=bool(lord))
        return a
    return draw


add_big('tow-hob-wolf-chariot', wolf_chariot(), (50, 100), 1.3)
add_big('tow-hob-wolf-chariot-standard', wolf_chariot('standard'), (50, 100), 1.3)
add_big('tow-hob-wolf-chariot-champion', wolf_chariot(lord=KHAN), (50, 100), 1.3)


def war_wagon():
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 270, 600)
    team(a, cx, 1040, 3, 0.46)
    a.tube([(cx, 640), (cx, 930)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
    for y in (330, 560):   # two axles
        for sg in (-1, 1):
            M.spoked_wheel(a, cx + sg * 225, y, 64, 28, WOOD, IRON, BRASS)
    felt_bed(a, cx, 170, 740, 150)
    a.blob([(cx - 110, 440), (cx + 110, 440), (cx + 110, 520), (cx - 110, 520)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=4)   # a mount for the giant bow
    a.tube([(cx - 200, 250), (cx - 120, 360), (cx, 400), (cx + 120, 360), (cx + 200, 250)], 14, WOOD['b'], WOOD['d'], WOOD['l'], smoothc=True)   # the giant bow
    a.line([(cx - 200, 250), (cx, 510), (cx + 200, 250)], 4, '#e8e2d0')
    a.tube([(cx, 140), (cx, 500)], 12, METAL['b'], METAL['d'], METAL['l'])   # the bolt
    a.blob([(cx - 14, 150), (cx, 90, 1), (cx + 14, 150)], METAL['l'], METAL['d'], None, sharp=True, ink=3)
    for j, (x, y) in enumerate(((cx - 70, 600), (cx + 70, 600), (cx, 660))):
        rider_on(a, H(j + 1, kind='deel', nhat='fur', hatc=FURB, slim=0.9), 'longbow' if j < 2 else 'sword', None, cx=x, cy=y, k=0.6)
    return a


add_big('tow-hob-war-wagon', war_wagon, (50, 100), 1.3)

# ---- machines
def bolt_throwa():
    a = Big(650, 650)
    a.shadow(325, 340, 250, 280)
    embed(a, M.bolt_thrower(WOOD, METAL)(), 325, 325, 325, 487, 0.66, drop_shadow=True)
    return a


add_big('tow-hob-bolt-throwa', bolt_throwa, (50, 50), 1.3)


def rokkit():
    a = Big(650, 650)
    cx = 325
    a.shadow(cx, 340, 250, 280)
    for sg in (-1, 1):
        M.spoked_wheel(a, cx + sg * 190, 380, 90, 34, WOOD, IRON, BRASS)
    a.tube([(cx, 300), (cx, 600)], 30, WOOD['b'], WOOD['d'], WOOD['l'])   # the trail
    a.blob([(cx - 130, 150), (cx + 130, 150), (cx + 150, 420), (cx - 150, 420)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=4)
    for j in range(4):
        x = cx - 90 + j * 60
        a.tube([(x, 220), (x, 460)], 28, RUST['b'], RUST['d'], RUST['l'])
        a.blob([(x - 14, 220), (x, 160, 1), (x + 14, 220)], METAL['l'], METAL['d'], None, sharp=True, ink=3)
        a.blob([(x - 20, 440), (x, 400), (x + 20, 440), (x, 480)], OCHR['b'], OCHR['d'], None, sharp=True, ink=2)
    embed(a, hfigure(H(2, kind='deel', nhat='fur', hatc=FURB, slim=0.88, look=(RUST, OCHR)), 'sword', False)(), cx, 540, 200, 220, 0.55, drop_shadow=True)
    return a


add_big('tow-hob-rokkit-launcha', rokkit, (50, 50), 1.3)

# ---- beasts
def scorpion(i=0):
    P = [pal('#7a3a24', '#3a1608', '#b87050'), pal('#5a4a2a', '#26200e', '#8a7a52')][i % 2]

    def draw():
        a = Big(650, 975)
        cx = 325
        a.shadow(cx, 490, 270, 440)
        for s in (-1, 1):   # eight jointed legs
            for j in range(4):
                y = 420 + j * 62
                a.tube([(cx + s * 70, y), (cx + s * 190, y - 30 + j * 14), (cx + s * 250, y + 50)], 15, P['b'], P['d'], P['l'], smoothc=True)
        for s in (-1, 1):   # the claws
            a.tube([(cx + s * 60, 330), (cx + s * 150, 230), (cx + s * 130, 160)], 26, P['b'], P['d'], P['l'], smoothc=True)
            a.blob([(cx + s * 100, 190), (cx + s * 190, 120, 1), (cx + s * 120, 100), (cx + s * 60, 140)], P['b'], P['d'], P['l'], sharp=True)
        for j in range(5):   # the segmented body
            a.blob(ell(cx, 400 + j * 70, 100 - j * 8, 48, 14), P['b'], P['d'], P['l'])
        a.blob(ell(cx, 360, 96, 76, 14), P['b'], P['d'], P['l'])
        for s in (-1, 1):
            a.dot(cx + s * 30, 340, 8, '#ffcc30', ink=2)
        a.tube([(cx, 740), (cx - 20, 840), (cx + 30, 900), (cx + 10, 960)], 40, P['b'], P['d'], P['l'], smoothc=True)   # the curled tail
        a.blob([(cx - 4, 940), (cx + 14, 975, 1), (cx + 26, 940)], BONE['l'], BONE['d'], None, sharp=True, ink=3)
        return a
    return draw


add_big('tow-hob-giant-scorpions', scorpion(0), (50, 75), 1.3, [scorpion(1)])


def almas(i=0):
    B = H(i, kind='beast', nhat='none', slim=1.25, furc=[pal('#d8d4c8', '#8e8a7c', '#f6f4ea'), pal('#9a8a74', '#4e4232', '#c8b89c')][i % 2], skin=HSK[1], hair='grey', look=(NBRN, NGRY))
    B.fore = B.up = B.hand = B.furc
    return NOR.big_of(B, 'claws', (40, 40), 1.35)


add_big('tow-hob-almaslar', almas(0), (40, 40), 1.3, [almas(1)])


def giant_hob():
    B = H(1, kind='lam', nhat='cone', hatc=FURD, slim=1.2, look=(RUST, OCHR), lam=LAMS[3], skin=pal('#b4b87c', '#78803e', '#d8dca0'))
    return NOR.big_of(B, 'club', (50, 50), 2.0)


add_big('tow-hob-giant', giant_hob(), (50, 50), 1.3)


def wind_daemon(i=0):
    P = [pal('#cfe8f0', '#7aa4b8', '#ffffff'), pal('#d8d0f0', '#8878b8', '#ffffff')][i % 2]

    def draw():
        a = Big(520, 520)
        cx = cy = 260
        a.shadow(cx, cy, 190, 190)
        for j in range(5):   # a spiral of wind
            r = 200 - j * 34
            pts = [(cx + r * math.cos(t / 6 + j), cy + r * math.sin(t / 6 + j) * 0.9) for t in range(2, 34, 3)]
            a.tube(pts, 30 - j * 4, P['b'], P['d'], P['l'], smoothc=True)
        a.blob(ell(cx, cy, 66, 60, 14), '#2a3848', '#10161e', '#5a7088')
        for s in (-1, 1):
            a.dot(cx + s * 24, cy - 8, 9, '#ffe060', ink=2)
            a.blob([(cx + s * 60, cy + 10), (cx + s * 120, cy + 50, 1), (cx + s * 80, cy + 20)], P['l'], P['d'], None, sharp=True, ink=3)
        a.blob(ell(cx, cy + 26, 26, 12, 10), '#10161e', '#000', None, ink=2)
        return a
    return draw


add_big('tow-hob-wind-daemons', wind_daemon(0), (40, 40), 1.3, [wind_daemon(1)])


def vulture(i=0):
    P = pal('#4a3a2c', '#1e160e', '#7a6650')
    WNG = pal('#5a4630', '#241a0c', '#8a7254')

    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 280, 580)
        for s in (-1, 1):   # broad feathered wings
            for j in range(7):
                a.blob([(cx + s * 40, 440 + j * 26), (cx + s * (300 - j * 8), 380 + j * 54, 1), (cx + s * (240 - j * 8), 470 + j * 54), (cx + s * 40, 500 + j * 26)],
                       WNG['b'] if j % 2 else P['b'], WNG['d'], WNG['l'], sharp=True, ink=3)
        for s in (-1, 1):
            a.tube([(cx + s * 40, 740), (cx + s * 50, 900)], 40, P['b'], P['d'], P['l'])
            a.blob([(cx + s * 30, 880), (cx + s * 80, 960, 1), (cx + s * 60, 870)], BONE['l'], BONE['d'], None, sharp=True, ink=3)
        a.blob(ell(cx, 600, 100, 210, 16), P['b'], P['d'], P['l'])
        a.blob([(cx - 70, 760), (cx, 940, 1), (cx + 70, 760)], P['d'], P['d'], P['b'], sharp=True)   # the tail fan
        a.blob(ell(cx, 420, 120, 56, 14), CREAM['b'], CREAM['d'], CREAM['l'])   # a ruff of pale feathers
        a.tube([(cx, 400), (cx + 10, 290), (cx, 220)], 34, pal('#c88a8a', '#7a3a3a', '#e8b8b8')['b'], '#7a3a3a', '#e8b8b8', smoothc=True)   # the bare neck
        a.blob(ell(cx, 190, 44, 50, 12), pal('#c88a8a', '#7a3a3a', '#e8b8b8')['b'], '#7a3a3a', '#e8b8b8')
        a.blob([(cx - 18, 150), (cx, 70, 1), (cx + 18, 150)], pal('#d8c070', '#8a7430', '#f4e8a8')['b'], '#8a7430', None, sharp=True, ink=3)   # the hooked beak
        for s in (-1, 1):
            a.dot(cx + s * 22, 180, 6, '#ffcc30', ink=2)
        return a
    return draw


add_big('tow-hob-corpseripper-vulture', vulture(), (50, 100), 1.3)


def dread_maw():
    P = pal('#7a8a5a', '#38441e', '#b0c088')
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 260, 580)
    pts = [(cx + 20, 80), (cx - 90, 280), (cx + 90, 480), (cx - 70, 700), (cx, 900)]
    a.tube(pts, 190, P['b'], P['d'], P['l'], smoothc=True)
    for j in range(12):   # body rings
        t = 0.1 + j * 0.075
        y = 120 + j * 62
        x = cx + 80 * math.sin(j * 0.9)
        a.line([(x - 80, y), (x + 80, y + 12)], 4, P['d'])
    for s_ in (-1, 1):   # hooked spines
        for j in range(5):
            y = 220 + j * 120
            x = cx + 80 * math.sin(j * 1.8) + s_ * 100
            a.blob([(x, y - 14), (x + s_ * 50, y + 10, 1), (x, y + 18)], BONE['l'], BONE['d'], None, sharp=True, ink=3)
    my = 1010   # the maw: rings of teeth
    a.blob(ell(cx, my, 200, 190, 20), P['b'], P['d'], P['l'])
    a.blob(ell(cx, my, 150, 140, 20), '#7a2a2a', '#3a0e0e', '#b05050', ink=4)
    a.blob(ell(cx, my, 70, 66, 16), '#14080a', '#000', None, ink=3)
    for n_, r_ in ((14, 140), (10, 90)):
        for j in range(n_):
            t = j * 2 * math.pi / n_
            px, py = cx + r_ * math.cos(t), my + r_ * math.sin(t)
            a.blob([(px - 9, py - 9), (cx + (r_ - 38) * math.cos(t), my + (r_ - 38) * math.sin(t), 1), (px + 9, py + 9)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
    return a


add_big('tow-hob-dread-maw', dread_maw, (50, 100), 1.3)

import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('hob', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
