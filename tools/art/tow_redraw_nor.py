# NORSCA (Warhammer Armies Project 9th edition) as TOKENS. Viking-style northmen on the shared human figure (tow_humans.Human):
# marauders in wool tunics, leg wraps, round painted shields, bearded axes and iron bowl / spangen helms (no black Chaos plate),
# huscarls in ring-mail, berserkers bare-chested in war paint and fur, shieldmaidens in winged helms, thralls in rags, shamans in
# rune robes and antlers, horsemen, war wolves and wolf-skin beasts, snow trolls, frost giants, the ice drake, the war mammoth.
#
#   python3 tools/art/tow_redraw_nor.py svg ; tools/art/token-svg/shot.sh tools/art/token-nor <h> ; python3 tools/art/tow_redraw.py write nor
#   python3 tools/art/tow_redraw_nor.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-nor-big <h>
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import Art, pal, ell, limb, fist, haft, sword, spear, unit, add, V, perp, torso, legs, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, BONE, IRON, FUR
from tow_token_lib import Sheet
from tow_humans import Human, STEEL, limb3, left_free, left_shield, back_shield, right_spear, head, flag, horn, both_front
from tow_token_svg4 import belt, axe_head, great_axe_front, halberd_front, bow_front, RH, LH
import tow_machines as M
import tow_redraw_ind as I
from tow_redraw_ksl import fur_ring
from tow_woc_big import Big, embed, horse, fresh, MANE, wings, four_legs

B20 = (20, 20)
B25 = (25, 25)

# ---------------------------------------------------------------- palette: undyed and plant-dyed wool, leather, iron, fur
NRED = pal('#a8402c', '#5a1c10', '#d8745a')
NBLU = pal('#34588a', '#18305a', '#6c96c8')
NGRN = pal('#587040', '#2c4020', '#8aaa6a')
NOCH = pal('#c09a42', '#6a4c14', '#e8c878')
NBRN = pal('#7a5a3a', '#3e2a16', '#a88660')
NGRY = pal('#8c8a80', '#4c4a44', '#bcbab0')
NWHT = pal('#dcd6c4', '#9c9684', '#f6f2e6')
NBLK = pal('#3a3630', '#181410', '#686058')
NICE = pal('#8cc4e8', '#3e7aa8', '#e0f4ff')
MAIL = pal('#a4abb4', '#555c66', '#dce2ea')
IRONH = pal('#8a8f98', '#464a52', '#c4c8d0')
FURW = pal('#eef0f4', '#a8aebc', '#ffffff')
FURB = pal('#7a5a3c', '#3e2a16', '#a88a62')
FURD = pal('#4a3626', '#221810', '#7a5e46')
FURG = pal('#9a9a9e', '#56565c', '#cacace')
BOOT = pal('#3a2a1e', '#18100a', '#5e4632')
WRAP = '#c8b890'
S1 = pal('#ecc8a8', '#b08a6a', '#fde8d0')
S2 = pal('#e0b090', '#a67a58', '#f6d2b2')
S3 = pal('#f2d8bc', '#b89a78', '#fff0e0')
S4 = pal('#d0a078', '#926a46', '#ecc49c')
SKINS = [S3, S1, S2, S3, S4, S1]
HAIRS = ['blond', 'brown', 'red', 'blond', 'black', 'grey', 'brown']
LOOKS = [(NBRN, NRED), (NBLU, NOCH), (NGRN, NBRN), (NGRY, NRED), (NRED, NWHT), (NOCH, NBLU)]
SHIELDS = [NRED, NBLU, NOCH, NGRN, NWHT, NBLK]

SHEET = Sheet(os.path.join(HERE, 'token-nor'))
BIGS = Sheet(os.path.join(HERE, 'token-nor-big'))


def horn_at(a, x, y, s, r, size=1.0):
    """a curved bone horn out of the side of a helm"""
    a.tube([(x + s * r * 0.85, y - r * 0.1), (x + s * r * (0.85 + 0.55 * size), y - r * 0.4), (x + s * r * (0.8 + 0.5 * size), y - r * (0.5 + 0.7 * size))], 13, BONE['b'], BONE['d'], BONE['l'], smoothc=True)


class Nor(Human):
    """A Norse figure. kind: tunic (wool tunic, leg wraps) | mail (ring-mail byrnie over a tunic) | bare (bare chest, war paint, fur kilt)
    | robe (rune robe: shamans) | rag (thrall's torn sack-cloth) | beast (a furred werebeast, claws).
    nhat: none | helm (iron bowl, brow band, nasal) | spangen (conical segmented helm) | horned | winged | wolf | bearhead | hood | cap
    | antler | raven | braids (bare head, plaits) | wolfhead (a beast's own head).   fur: draw fur mantles on the shoulders and a collar."""

    def __init__(self, main=NBRN, second=NRED, kind='tunic', hair='blond', nhat='helm', skin=S3, slim=0.92, beard=True, cloak=None, furc=FURB,
                 hatc=None, shieldc=None, pants=None, fur=False, paint=NBLU, big=False):
        super().__init__(main, second, plate=None, hat='none', hair=hair, skin=skin, slim=slim, cloak=cloak, robe=False, beard=beard)
        self.kind, self.nhat, self.furc, self.hatc, self.fur, self.paint = kind, nhat, furc, hatc or furc, fur, paint
        self.pants = pants or pal('#6a6050', '#322c22', '#9a8e78')
        self.up = main
        self.fore = skin if kind in ('tunic', 'bare', 'rag') else main
        if kind == 'mail':
            self.up, self.fore = MAIL, MAIL
        if kind == 'bare':
            self.up = skin
        if kind == 'beast':
            self.up = self.fore = self.hand = furc
        self.gaunt = None
        self.shield_face, self.shield_rim = (shieldc or main), WOOD
        self.flag = (main, second)

    def body(self, a):
        w = 70 * self.slim
        k = self.kind
        m, s = self.main, self.second
        if not self.nolegs:
            if k == 'robe':
                a.blob([(200 - w, 200), (200 + w, 200), (200 + w * 1.2, 288), (200, 308), (200 - w * 1.2, 288)], m['b'], m['d'], m['l'])
                a.line([(200, 240), (200, 302)], 4, m['d'])
                a.line([(200 - w * 1.1, 286), (200, 302), (200 + w * 1.1, 286)], 8, s['b'])
                for (x, y) in ((-30, 262), (0, 270), (30, 262), (-14, 244), (16, 246)):   # runes in the hem
                    a.line([(200 + x, y - 8), (200 + x, y + 8)], 3, s['l'])
                    a.line([(200 + x - 5, y - 2), (200 + x + 5, y + 4)], 3, s['l'])
            else:
                legs(a, (180, 284), (220, 284), self.pants if k != 'beast' else self.furc, BOOT, hipL=(184, 240), hipR=(216, 240), w=24 * self.slim)
                if k != 'beast':
                    for x in (180, 220):   # criss-cross leg wraps
                        for y in (262, 274):
                            a.line([(x - 11, y), (x + 11, y + 4)], 3, WRAP)
                if k == 'bare':   # a shaggy fur kilt
                    fur_ring(a, 200, 254, w * 0.78, 22, self.furc, 10)
                elif k == 'rag':
                    a.blob([(200 - w * 0.7, 238), (200 + w * 0.7, 238), (200 + w * 0.76, 266), (200 + w * 0.3, 262), (200, 274), (200 - w * 0.4, 262), (200 - w * 0.78, 270)], m['b'], m['d'], m['l'])
                elif k != 'beast':
                    a.blob([(200 - w * 0.74, 238), (200 + w * 0.74, 238), (200 + w * 0.82, 272), (200, 280), (200 - w * 0.82, 272)], m['b'], m['d'], m['l'])
                    a.line([(200 - w * 0.8, 272), (200, 280), (200 + w * 0.8, 272)], 6, s['b'])
        tp = self.skin if k in ('bare',) else (self.furc if k == 'beast' else m)
        torso(a, 200, 208, w, 54, tp)
        if k == 'mail':   # ring-mail: rows of ring dots, a plain hem
            a.blob([(200 - w * 0.66, 190), (200 + w * 0.66, 190), (200 + w * 0.6, 262), (200, 272, 1), (200 - w * 0.6, 262)], MAIL['b'], MAIL['d'], MAIL['l'])
            for y in range(198, 262, 10):
                for x in range(-3, 4):
                    a.dot(200 + x * w * 0.17 + (6 if (y // 10) % 2 else 0), y, 2.6, MAIL['d'])
            a.line([(200 - w * 0.6, 262), (200, 272), (200 + w * 0.6, 262)], 5, MAIL['d'])
        elif k == 'tunic':   # a laced neck-opening and a woven border down the front
            a.line([(200, 190), (200, 240)], 4, s['b'])
            for y in (198, 210, 222):
                a.line([(194, y), (206, y + 4)], 2.5, m['d'])
        elif k == 'bare':   # war paint: woad slashes across the chest and a hand-print
            for (x0, y0, x1, y1) in ((-46, 196, 4, 222), (-30, 190, 24, 236), (4, 200, 46, 226)):
                a.line([(200 + x0 * self.slim, y0), (200 + x1 * self.slim, y1)], 6, self.paint['b'])
            a.line([(200, 232), (200, 250)], 3, self.paint['d'])
        elif k == 'robe':
            a.line([(200, 214), (200, 262)], 4, s['b'])
            for (x, y) in ((-20, 224), (20, 224), (0, 240)):
                a.line([(200 + x - 4, y - 6), (200 + x + 4, y + 6)], 3, s['l'])
        elif k == 'beast':
            for k_ in range(7):
                a.line([(200 - w * 0.5 + k_ * w * 0.17, 196), (200 - w * 0.5 + k_ * w * 0.17 + 4, 250)], 4, self.furc['d'])
        if k not in ('robe', 'beast', 'rag'):
            belt(a, 254, w * 0.9, LEATH, IRONH)
        elif k == 'rag':
            a.line([(200 - w * 0.8, 252), (200 + w * 0.8, 252)], 6, pal('#8a7a5a', '#4a3e28', '#b8a880')['b'])

    def shoulders(self, a):
        for s in (-1, 1):
            x = 200 + s * 66 * self.slim
            k = self.kind
            if k == 'bare':
                a.blob(ell(x, 188, 26 * self.slim, 22, 12), self.skin['b'], self.skin['d'], self.skin['l'])
                a.line([(x - 12, 184), (x + 12, 192)], 5, self.paint['b'])
            elif k == 'mail':
                a.blob(ell(x, 188, 28 * self.slim, 24, 12), MAIL['b'], MAIL['d'], MAIL['l'])
            elif k == 'beast':
                a.blob(ell(x, 188, 32 * self.slim, 26, 12), self.furc['b'], self.furc['d'], self.furc['l'])
            else:
                a.blob(ell(x, 188, 28 * self.slim, 24, 12), self.main['b'], self.main['d'], self.main['l'])
            if self.fur:
                fur_ring(a, x, 190, 30 * self.slim, 25, self.furc, 7)

    def top(self, a):
        self.shoulders(a)
        r = 34 * min(1.0, self.slim + 0.1)
        x, y = 200, 186
        if self.fur and self.kind != 'beast':   # a fur collar and cloak edge across the chest
            fur_ring(a, x, y + r * 0.75, r * 1.2, r * 0.66, self.furc, 9)
        h = self.nhat
        c = self.hatc
        if h in ('braids', 'winged', 'bare', 'hood') or self.kind == 'rag':
            pass
        if h == 'hood':
            a.blob(ell(x, y + r * 0.1, r * 1.3, r * 1.2, 16), c['b'], c['d'], c['l'])
        if h in ('braids', 'winged'):   # two plaits hanging forward over the shoulders
            for s in (-1, 1):
                a.tube([(x + s * r * 0.8, y + r * 0.2), (x + s * r * 1.05, y + r * 1.1), (x + s * r * 0.95, y + r * 1.8)], 9, self.hairp['b'], self.hairp['d'], self.hairp['l'], smoothc=True)
                a.dot(x + s * r * 0.95, y + r * 1.85, 4.5, NRED['b'], ink=2)
        head(a, (x, y), r, self)
        if self.kind == 'bare' and h not in ('wolf', 'bearhead'):   # war paint across the eyes
            a.line([(x - r * 0.62, y + r * 0.34), (x + r * 0.62, y + r * 0.34)], 5, self.paint['b'])
        if h == 'helm':   # iron bowl: brow band, nasal bar, rivets
            a.blob(ell(x, y - r * 0.16, r * 1.0, r * 0.88, 16), IRONH['b'], IRONH['d'], IRONH['l'])
            a.line([(x - r * 0.9, y - r * 0.06), (x, y + r * 0.08), (x + r * 0.9, y - r * 0.06)], 6, IRONH['d'])
            a.line([(x, y - r * 0.75), (x, y + r * 0.5)], 5, IRONH['d'])
            a.line([(x - 2, y + r * 0.02), (x - 2, y + r * 0.5)], 6, IRONH['b'])
            for dx in (-0.62, -0.3, 0.3, 0.62):
                a.dot(x + r * dx, y - r * 0.06 + abs(dx) * 4, 2.6, IRONH['l'])
        elif h == 'spangen':   # a conical helm of riveted plates with a nasal
            a.blob([(x - r * 0.95, y + r * 0.1), (x - r * 0.7, y - r * 0.65), (x, y - r * 1.35, 1), (x + r * 0.7, y - r * 0.65), (x + r * 0.95, y + r * 0.1), (x, y + r * 0.22)], IRONH['b'], IRONH['d'], IRONH['l'])
            for dx in (-0.5, 0, 0.5):
                a.line([(x + r * dx * 0.5, y - r * 1.1 + abs(dx) * 14), (x + r * dx, y + r * 0.1)], 3, IRONH['d'])
            a.line([(x - r * 0.95, y + r * 0.0), (x, y + r * 0.2), (x + r * 0.95, y + r * 0.0)], 6, BRASS['b'])
            a.line([(x, y - r * 0.2), (x, y + r * 0.55)], 6, IRONH['d'])
            a.dot(x, y - r * 1.2, 4, BRASS['b'], ink=2)
        elif h == 'horned':   # iron bowl with long bone horns
            for s in (-1, 1):
                horn_at(a, x, y, s, r, 1.0)
            a.blob(ell(x, y - r * 0.16, r * 1.0, r * 0.88, 16), IRONH['b'], IRONH['d'], IRONH['l'])
            a.line([(x - r * 0.9, y - r * 0.06), (x, y + r * 0.08), (x + r * 0.9, y - r * 0.06)], 7, BRASS['d'])
            a.line([(x, y - r * 0.75), (x, y + r * 0.4)], 5, IRONH['d'])
        elif h == 'winged':   # a shieldmaiden's winged helm
            for s in (-1, 1):
                for j, (dy, L) in enumerate(((-0.5, 1.9), (-0.1, 2.0), (0.3, 1.7))):
                    a.blob([(x + s * r * 0.8, y + r * dy), (x + s * r * L, y + r * (dy - 0.5), 1), (x + s * r * (L - 0.2), y + r * (dy + 0.25), 1), (x + s * r * 0.8, y + r * (dy + 0.3))],
                           FURW['b'], FURW['d'], FURW['l'], sharp=True, ink=2)
            a.blob(ell(x, y - r * 0.16, r * 0.98, r * 0.86, 16), IRONH['b'], IRONH['d'], IRONH['l'])
            a.line([(x - r * 0.9, y - r * 0.06), (x, y + r * 0.08), (x + r * 0.9, y - r * 0.06)], 6, BRASS['b'])
            a.line([(x, y - r * 0.8), (x, y + r * 0.45)], 5, IRONH['d'])
        elif h == 'wolf':   # a wolf-skin hood: laid-back ears, a snout over the brow
            fur_ring(a, x, y - r * 0.2, r * 1.12, r * 0.98, c, 9)
            for s in (-1, 1):
                a.blob([(x + s * r * 0.25, y - r * 0.7), (x + s * r * 0.75, y - r * 1.4, 1), (x + s * r * 1.0, y - r * 0.55)], c['b'], c['d'], c['l'], sharp=True, ink=3)
            a.blob(ell(x, y - r * 0.12, r * 0.4, r * 0.55, 12), c['b'], c['d'], c['l'])
            a.dot(x, y + r * 0.2, 5, '#14100c', ink=2)
        elif h == 'bearhead':
            for s in (-1, 1):
                a.blob(ell(x + s * r * 0.8, y - r * 0.8, r * 0.34, r * 0.3, 10), c['b'], c['d'], c['l'], ink=3)
            fur_ring(a, x, y - r * 0.18, r * 1.1, r * 0.96, c, 9)
            a.blob(ell(x, y - r * 0.12, r * 0.6, r * 0.5, 12), c['d'], c['d'], c['b'], ink=2)
        elif h == 'cap':   # a wool cap with a fur band
            a.blob(ell(x, y - r * 0.2, r * 0.96, r * 0.8, 14), self.main['b'], self.main['d'], self.main['l'])
            a.line([(x - r * 0.9, y - r * 0.05), (x, y + r * 0.1), (x + r * 0.9, y - r * 0.05)], 8, c['b'])
        elif h == 'antler':   # a skull cap with antlers: seer and vitki
            a.blob(ell(x, y - r * 0.2, r * 0.98, r * 0.8, 14), BONE['b'], BONE['d'], BONE['l'])
            for s in (-1, 1):
                a.tube([(x + s * r * 0.5, y - r * 0.4), (x + s * r * 1.3, y - r * 1.2), (x + s * r * 1.5, y - r * 2.0)], 9, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
                for (t, dx, dy) in ((0.45, 0.8, -0.55), (0.75, 0.85, -0.2)):
                    px, py = x + s * r * (0.5 + 1.0 * t), y - r * (0.4 + 1.6 * t)
                    a.tube([(px, py), (px + s * r * dx * 0.5, py + r * dy)], 6, BONE['b'], BONE['d'], BONE['l'])
        elif h == 'raven':   # a crest of black feathers swept back, a beak over the brow
            for j in range(-3, 4):
                a.blob([(x + j * r * 0.2 - 8, y - r * 0.3), (x + j * r * 0.42, y - r * (1.25 + (3 - abs(j)) * 0.12), 1), (x + j * r * 0.2 + 8, y - r * 0.3)], NBLK['l'], NBLK['d'], NBLK['b'], sharp=True, ink=2)
            a.blob(ell(x, y - r * 0.2, r * 0.9, r * 0.7, 12), NBLK['b'], NBLK['d'], NBLK['l'])
            a.blob([(x - 8, y + 0), (x, y + r * 0.55, 1), (x + 8, y + 0)], BONE['b'], BONE['d'], None, sharp=True, ink=2)
        elif h == 'wolfhead':   # a werebeast's own head: pointed ears, snout, fangs
            fc = self.furc
            for s in (-1, 1):
                a.blob([(x + s * r * 0.3, y - r * 0.7), (x + s * r * 0.8, y - r * 1.5, 1), (x + s * r * 1.05, y - r * 0.5)], fc['b'], fc['d'], fc['l'], sharp=True, ink=3)
            a.blob(ell(x, y - r * 0.05, r * 1.05, r * 0.95, 14), fc['b'], fc['d'], fc['l'])
            a.blob(ell(x, y + r * 0.5, r * 0.5, r * 0.62, 12), fc['l'], fc['d'], None, ink=3)
            a.dot(x, y + r * 0.85, 6, '#14100c', ink=2)
            for s in (-1, 1):
                a.dot(x + s * r * 0.36, y + r * 0.1, 4.4, '#ffd23a', ink=2)
                a.blob([(x + s * r * 0.2, y + r * 1.0), (x + s * r * 0.26, y + r * 1.3, 1), (x + s * r * 0.34, y + r * 1.0)], BONE['l'], BONE['d'], None, sharp=True, ink=2)


def N(i=0, **kw):
    m, s = kw.pop('look', None) or LOOKS[i % len(LOOKS)]
    kw.setdefault('hair', HAIRS[i % len(HAIRS)])
    kw.setdefault('skin', SKINS[i % 6])
    kw.setdefault('beard', i % 3 != 1)
    kw.setdefault('furc', [FURB, FURD, FURG, FURB][i % 4])
    kw.setdefault('shieldc', SHIELDS[i % 6])
    return Nor(m, s, **kw)


# ---------------------------------------------------------------- weapons
def axe_right(a, B, L=1.0, hand=(98, 284)):
    """a bearded axe held low and forward in the right hand"""
    limb3(a, B, (134, 194), (94, 238), hand)
    u = unit((-0.2, 1))
    haft(a, add(hand, u, -26), add(hand, u, 62 * L + 20), 11)
    axe_head(a, add(hand, u, 52 * L + 14), u, 1, 0.9 * L, METAL, beard=0.6)
    fist(a, hand, B.fr, B.hand, (0, 1))


def axe_left(a, B, L=0.9):
    hand = (302, 284)
    limb3(a, B, (266, 194), (306, 238), hand)
    u = unit((0.2, 1))
    haft(a, add(hand, u, -26), add(hand, u, 62 * L + 20), 11)
    axe_head(a, add(hand, u, 52 * L + 14), u, -1, 0.9 * L, METAL, beard=0.6)
    fist(a, hand, B.fr, B.hand, (0, 1))


def throw_axes(B, shield=False):
    """an axe raised ready to throw; one more at the belt"""
    def draw():
        a = Art(); a.shadow()
        B.back(a); B.body(a)
        limb3(a, B, (134, 194), (96, 214), (86, 172))
        u = unit((-0.1, -1))
        haft(a, (88, 214), (82, 112), 10)
        axe_head(a, (82, 124), u, -1, 0.85, METAL, beard=0.5)
        fist(a, (86, 172), B.fr, B.hand, (0, -1))
        (left_shield if shield else left_free)(a, B)
        for (x, y) in ((250, 270), (262, 276)):   # axes tucked in the belt
            a.tube([(x, y - 14), (x + 6, y + 18)], 6, WOOD['b'], WOOD['d'])
            a.blob([(x - 9, y + 12), (x + 6, y + 20), (x + 12, y + 8)], METAL['b'], METAL['d'], None, sharp=True, ink=2)
        B.top(a)
        return a
    return draw


def javelins(B, shield=False):
    return I.javelins(B, shield)


def staff_rune(B):
    def draw():
        a = Art(); a.shadow()
        B.back(a); B.body(a)
        limb3(a, B, (134, 194), (96, 226), (84, 270))
        haft(a, (88, 150), (78, 356), 10, WOOD, wraps=(0.3, 0.6))
        a.blob(ell(86, 142, 15, 13), BONE['b'], BONE['d'], BONE['l'], ink=3)   # a horse skull
        a.dot(80, 140, 3.5, INK); a.dot(92, 140, 3.5, INK)
        for (dx, c) in ((-14, NRED), (14, NBLU)):   # feathers and ribbons
            a.tube([(86, 148), (86 + dx, 176)], 8, c['b'], c['d'], c['l'])
        for y in (200, 238):
            a.line([(72, y), (86, y + 8)], 3, NRED['b'])
        fist(a, (84, 270), B.fr, B.hand, (0, 1))
        left_free(a, B)
        B.top(a)
        return a
    return draw


def claws(B):
    def draw():
        a = Art(); a.shadow()
        B.back(a); B.body(a)
        for S_, E, H, d in (((134, 194), (100, 240), (104, 290), (-0.1, 1)), ((266, 194), (300, 240), (296, 290), (0.1, 1))):
            limb3(a, B, S_, E, H)
            fist(a, H, B.fr + 3, B.furc, (0, 1))
            for j in (-1, 0, 1):
                a.blob([(H[0] + j * 10 - 4, H[1] + 14), (H[0] + j * 12 + d[0] * 6, H[1] + 44, 1), (H[0] + j * 10 + 4, H[1] + 14)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
        B.top(a)
        return a
    return draw


def nfigure(B, weapon='sword', shield=False, role=None):
    """weapon: sword (axe) | spear | great | halberd | flail | paired | longbow | throw | javelins | staff | claws"""
    def draw():
        a = Art(); a.shadow()
        if weapon in ('staff', 'claws', 'throw', 'javelins') and not role:
            return {'staff': staff_rune, 'claws': claws, 'throw': lambda b: throw_axes(b, shield), 'javelins': lambda b: javelins(b, shield)}[weapon](B)()
        B.back(a)
        if role == 'standard':
            flag(a, *B.flag)
        if shield and weapon in ('great', 'halberd', 'longbow', 'flail', 'paired'):
            back_shield(a, B)
        B.body(a)
        if role == 'champion':
            axe_right(a, B, 1.15)
            (left_shield if shield else left_free)(a, B)
        elif role == 'musician':
            axe_right(a, B, 0.9); horn(a, B)
        elif weapon == 'sword':
            axe_right(a, B); (left_shield if shield else left_free)(a, B)
        elif weapon == 'spear':
            right_spear(a, B); (left_shield if shield else left_free)(a, B)
        elif weapon == 'great':
            both_front(a, B, lambda: great_axe_front(a, METAL, WOOD, 1.25, double=False))
        elif weapon == 'halberd':
            both_front(a, B, lambda: halberd_front(a))
        elif weapon == 'flail':
            from tow_redraw_woc import flail_front
            both_front(a, B, lambda: flail_front(a))
        elif weapon == 'paired':
            axe_right(a, B, 0.85); axe_left(a, B, 0.85)
        elif weapon == 'longbow':
            limb3(a, B, (266, 194), (272, 262), (210, 322))
            limb3(a, B, (134, 194), (130, 250), (184, 262), gaunt=False)
            bow_front(a)
            fist(a, (210, 322), B.fr, B.hand, (0, 1)); fist(a, (184, 262), B.fr, B.hand, (1, 0))
        else:
            axe_right(a, B); (left_shield if shield else left_free)(a, B)
        B.top(a)
        return a
    return draw


def add_unit(base, looks, kits, b=B20, commands=None):
    """kits: (suffix, weapon, shield). The first look is the main picture; the rest are the mix."""
    for suf, w, sh in kits:
        k = base + suf
        SHEET.add(k, nfigure(looks[0], w, sh), b)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', nfigure(L, w, sh), b)
    for role, (look, w, sh) in (commands or {}).items():
        SHEET.add(f'{base}-{role}', nfigure(look, w, sh, role), b)


def cmd(i, weapon='sword', sh=True, std=True, mus=True, **kw):
    ck = {'nhat': 'horned', **kw}
    out = {'champion': (N(i, **ck), weapon, sh)}
    if std:
        out['standard'] = (N(i + 1, **kw), weapon, False)
    if mus:
        out['musician'] = (N(i + 2, **kw), weapon, False)
    return out


KW = [('', 'sword', False), ('-shield', 'sword', True), ('-paired', 'paired', False), ('-spear', 'spear', False), ('-spear-shield', 'spear', True),
      ('-flail', 'flail', False), ('-great', 'great', False), ('-ranged', 'throw', False), ('-ranged-shield', 'throw', True), ('-halberd', 'halberd', False)]
HELMS = ['helm', 'cap', 'spangen', 'bare', 'helm']

# ---------------------------------------------------------------- CORE foot
BON = [N(i, kind='tunic', nhat=['cap', 'helm', 'bare', 'cap', 'helm'][i % 5], slim=0.9, fur=(i % 3 == 0), look=[(NBRN, NRED), (NGRY, NBLU), (NGRN, NBRN), (NBRN, NOCH), (NGRY, NRED)][i % 5]) for i in range(5)]
add_unit('tow-nor-bondsmen', BON, [('', 'sword', True), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-hand', 'sword', False)],
         commands=cmd(0, 'sword', True, nhat='helm', kind='tunic', slim=0.9, look=(NBRN, NRED)))
BOW = [N(i + 1, kind='tunic', nhat=['hood', 'cap', 'hood', 'bare', 'cap'][i % 5], hatc=[FURD, FURB, FURG, FURD, FURB][i % 5], slim=0.88, fur=(i % 2 == 0),
         look=[(NGRN, NBRN), (NBRN, NGRN), (NGRY, NBRN), (NGRN, NOCH), (NBRN, NRED)][i % 5]) for i in range(5)]
add_unit('tow-nor-bowmen', BOW, [('', 'longbow', False), ('-ranged', 'longbow', False), ('-hand', 'sword', False)],
         commands=cmd(1, 'longbow', False, std=False, kind='tunic', nhat='hood', hatc=FURD, slim=0.88, look=(NGRN, NBRN)))
MAR = [N(i, kind='tunic', nhat=['helm', 'horned', 'spangen', 'bare', 'helm'][i % 5], fur=(i % 2 == 0), slim=0.95, look=[(NRED, NBRN), (NBLU, NBRN), (NGRN, NOCH), (NBRN, NBLU), (NGRY, NRED)][i % 5]) for i in range(5)]
add_unit('tow-nor-marauders', MAR, KW, commands=cmd(0, 'sword', True, kind='tunic', fur=True, slim=0.95, look=(NRED, NBRN)))
REV = [N(i + 2, kind=['bare', 'tunic', 'bare', 'tunic', 'bare'][i % 5], nhat=['horned', 'wolf', 'bare', 'bearhead', 'horned'][i % 5], hatc=[FURG, FURD, FURB, FURW][i % 4], fur=True, slim=1.0, paint=[NBLU, NRED][i % 2],
         look=[(NBRN, NRED), (NGRY, NBLU), (NRED, NBRN), (NGRN, NOCH), (NBRN, NBLU)][i % 5]) for i in range(5)]
add_unit('tow-nor-reavers', REV, [('', 'sword', True), ('-shield', 'sword', True), ('-paired', 'paired', False), ('-ranged', 'throw', False), ('-ranged-shield', 'throw', True)],
         commands=cmd(2, 'sword', True, kind='bare', fur=True, slim=1.0, look=(NBRN, NRED), nhat='wolf', hatc=FURG))
WHA = [N(i + 3, kind='tunic', nhat=['cap', 'hood', 'cap', 'bare', 'helm'][i % 5], hatc=[FURD, NBLU, FURB, FURG, FURD][i % 5], fur=(i % 2 == 1), slim=0.96, look=[(NBLU, NGRY), (NGRY, NBLU), (NBRN, NBLU), (NBLU, NOCH), (NGRY, NBRN)][i % 5]) for i in range(5)]
add_unit('tow-nor-whalers', WHA, [('', 'javelins', False), ('-ranged', 'javelins', False), ('-ranged-shield', 'javelins', True), ('-shield', 'sword', True), ('-hand', 'sword', False)],
         commands={'champion': (N(3, kind='mail', nhat='helm', slim=0.98, look=(NBLU, NGRY)), 'sword', True), 'musician': (N(4, kind='tunic', nhat='cap', slim=0.96, look=(NBLU, NOCH)), 'sword', False)})
THR = [N(i + 4, kind='rag', nhat=['bare', 'cap', 'bare', 'hood', 'bare'][i % 5], hatc=[FURD, FURB, FURD, FURD, FURB][i % 5], slim=0.82, beard=(i % 2 == 0), hair=['brown', 'grey', 'black', 'brown', 'blond'][i % 5],
         look=[(pal('#8a7a5a', '#4a3e28', '#b8a880'), NBRN), (pal('#7a7468', '#3e3a30', '#a8a090'), NBRN), (pal('#9a8660', '#52422a', '#c8b488'), NGRY), (pal('#6a604a', '#342e20', '#968a70'), NBRN), (pal('#8a7a5a', '#4a3e28', '#b8a880'), NGRY)][i % 5],
         pants=pal('#6a6454', '#322e24', '#948c7a')) for i in range(5)]
add_unit('tow-nor-thralls', THR, [('', 'sword', False), ('-hand', 'sword', False), ('-spear', 'spear', False), ('-ranged', 'javelins', False)],
         commands={'champion': (N(2, kind='mail', nhat='helm', slim=0.96, look=(NBRN, NRED)), 'sword', False)})

# ---------------------------------------------------------------- SPECIAL foot
HUS = [N(i + 1, kind='mail', nhat=['helm', 'spangen', 'helm', 'spangen', 'horned'][i % 5], fur=(i % 2 == 1), slim=1.02, look=[(NRED, NOCH), (NBLU, NOCH), (NRED, NWHT), (NGRN, NOCH), (NBLU, NWHT)][i % 5], shieldc=[NRED, NBLU, NRED, NGRN, NBLU][i % 5]) for i in range(5)]
add_unit('tow-nor-huscarls', HUS, [('', 'sword', True), ('-shield', 'sword', True), ('-great', 'great', False), ('-great-shield', 'great', True), ('-ranged', 'throw', False), ('-ranged-shield', 'throw', True)],
         commands=cmd(0, 'sword', True, kind='mail', fur=True, slim=1.02, look=(NRED, NOCH), nhat='spangen'))
BER = [N(i + 2, kind='bare', nhat=['wolf', 'bare', 'bearhead', 'bare', 'wolf'][i % 5], hatc=[FURG, FURD, FURB, FURD, FURW][i % 5], fur=True, slim=1.06, paint=[NBLU, NRED, NBLU, NRED, NBLU][i % 5],
         look=[(NBRN, NRED), (NBRN, NBLU), (NBRN, NRED), (NGRY, NBLU), (NBRN, NRED)][i % 5], beard=(i % 2 == 0)) for i in range(5)]
add_unit('tow-nor-berserkers', BER, [('', 'sword', True), ('-shield', 'sword', True), ('-paired', 'paired', False), ('-great', 'great', False)],
         commands=cmd(1, 'paired', False, kind='bare', fur=True, slim=1.06, nhat='bearhead', hatc=FURD, look=(NBRN, NRED)))
SHM = [N(i, kind=['mail', 'tunic', 'mail', 'tunic', 'mail'][i % 5], nhat=['winged', 'braids', 'helm', 'winged', 'braids'][i % 5], slim=0.82, beard=False, fur=(i % 2 == 0), hair=['blond', 'red', 'brown', 'blond', 'black'][i % 5],
         skin=[S3, S1, S3, S2, S3][i % 5], look=[(NBLU, NWHT), (NRED, NOCH), (NGRN, NWHT), (NBLU, NOCH), (NRED, NWHT)][i % 5], shieldc=[NBLU, NRED, NGRN, NWHT, NOCH][i % 5]) for i in range(5)]
add_unit('tow-nor-shieldmaidens', SHM, [('', 'sword', True), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-ranged', 'javelins', False), ('-ranged-shield', 'javelins', True)],
         commands=cmd(0, 'sword', True, kind='mail', nhat='winged', slim=0.84, beard=False, hair='blond', look=(NBLU, NWHT)))
HUN = [N(i + 3, kind='tunic', nhat=['hood', 'wolf', 'hood', 'cap', 'wolf'][i % 5], hatc=[FURG, FURG, FURD, FURB, FURW][i % 5], fur=True, slim=0.86, look=[(NGRN, FURB), (NGRY, NGRN), (NBRN, NGRN), (NGRN, NBRN), (NGRY, NBRN)][i % 5]) for i in range(5)]
add_unit('tow-nor-hunters', HUN, [('', 'longbow', False), ('-ranged', 'longbow', False), ('-paired', 'paired', False), ('-hand', 'sword', False)],
         commands={'champion': (N(5, kind='tunic', nhat='wolf', hatc=FURW, fur=True, slim=0.86, look=(NGRN, FURB)), 'longbow', False), 'musician': (N(2, kind='tunic', nhat='hood', hatc=FURG, fur=True, slim=0.86, look=(NGRY, NGRN)), 'longbow', False)})
ULW = [N(i, kind='beast', nhat='wolfhead', furc=[pal('#6a6a70', '#34343a', '#9a9aa2'), pal('#5a4a3a', '#2a2018', '#8a7660'), pal('#8a8a8e', '#4a4a50', '#bcbcc2')][i % 3], slim=1.1, beard=False, look=(NBRN, NRED)) for i in range(3)]
add_unit('tow-nor-ulfwerenar', ULW, [('', 'claws', False)], b=B25, commands={'champion': (N(1, kind='beast', nhat='wolfhead', furc=pal('#4a4a52', '#222228', '#7a7a84'), slim=1.16, beard=False, look=(NBRN, NRED)), 'claws', False)})

# ---------------------------------------------------------------- CHARACTERS on foot
KC = [('', 'sword', False), ('-shield', 'sword', True), ('-paired', 'paired', False), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-great', 'great', False),
      ('-flail', 'flail', False), ('-ranged', 'throw', False), ('-ranged-shield', 'throw', True)]
JAR = N(0, kind='mail', nhat='spangen', look=(NRED, NOCH), fur=True, furc=FURD, cloak=NBLU, slim=1.02, beard=True, hair='red', shieldc=NRED)
HER = N(1, kind='mail', nhat='helm', look=(NBLU, NOCH), fur=True, furc=FURG, cloak=NRED, slim=0.98, beard=True, hair='blond', shieldc=NBLU)
for suf, w, sh in KC:
    SHEET.add('tow-nor-warleaders-jarl' + suf, nfigure(JAR, w, sh), B20)
    SHEET.add('tow-nor-warleaders-hersir' + suf, nfigure(HER, w, sh), B20)
SHEET.add('tow-nor-warleaders-hersir-standard', nfigure(N(2, kind='mail', nhat='helm', look=(NBLU, NOCH), fur=True, furc=FURG, slim=0.98), 'sword', False, 'standard'), B20)
SHEET.add('tow-nor-warleaders-jarl-standard', nfigure(N(2, kind='mail', nhat='spangen', look=(NRED, NOCH), fur=True, furc=FURD, slim=1.02), 'sword', False, 'standard'), B20)
VIT = N(3, kind='robe', nhat='antler', look=(NGRY, NRED), fur=True, furc=FURD, cloak=NBLK, slim=0.9, beard=True, hair='grey', skin=S4)
SEE = N(1, kind='robe', nhat='raven', look=(NBLK, NBLU), fur=False, cloak=None, slim=0.84, beard=False, hair='black', skin=S3)
for suf, w in (('', 'staff'), ('-hand', 'sword'), ('-great', 'great')):
    SHEET.add('tow-nor-shamans-vitki' + suf, nfigure(VIT, w), B20)
    SHEET.add('tow-nor-shamans-seer' + suf, nfigure(SEE, w), B20)
SKA = N(2, kind='tunic', nhat='horned', look=(NOCH, NRED), fur=True, furc=FURB, cloak=NRED, slim=0.96, beard=True, hair='red')
for suf, w, sh in (('', 'sword', False), ('-paired', 'paired', False), ('-great', 'great', False), ('-ranged', 'throw', False)):
    SHEET.add('tow-nor-skald' + suf, nfigure(SKA, w, sh), B20)
SHEET.add('tow-nor-skald-standard', nfigure(N(3, kind='tunic', nhat='horned', look=(NOCH, NRED), fur=True, slim=0.96), 'sword', False, 'standard'), B20)
BST = N(4, kind='tunic', nhat='wolf', hatc=FURG, look=(NGRN, NBRN), fur=True, furc=FURG, cloak=FURD, slim=0.98, beard=True, hair='brown')
for suf, w, sh in (('', 'sword', False), ('-paired', 'paired', False), ('-spear', 'spear', False), ('-ranged', 'throw', False)):
    SHEET.add('tow-nor-beastmaster' + suf, nfigure(BST, w, sh), B20)
VAL = N(0, kind='mail', nhat='winged', look=(NBLU, NWHT), fur=True, furc=FURW, cloak=NWHT, slim=0.84, beard=False, hair='blond', skin=S3, shieldc=NWHT)
for suf, w, sh in (('', 'sword', False), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True)):
    SHEET.add('tow-nor-valkyrie' + suf, nfigure(VAL, w, sh), B20)
# named characters
SHEET.add('tow-nor-erik-redaxe', nfigure(N(0, kind='mail', nhat='horned', look=(NRED, NBRN), fur=True, furc=FURD, cloak=NRED, slim=1.08, beard=True, hair='red', shieldc=NRED), 'sword', True), B20)
SHEET.add('tow-nor-keorl-thunderhand', nfigure(N(3, kind='mail', nhat='spangen', look=(NBLU, NGRY), fur=True, furc=FURG, slim=1.14, beard=True, hair='grey'), 'great'), B20)
SHEET.add('tow-nor-drenok-johansen', nfigure(N(2, kind='tunic', nhat='wolf', hatc=FURD, look=(NGRN, NBRN), fur=True, furc=FURD, slim=0.96, beard=True, hair='black'), 'sword'), B20)
SHEET.add('tow-nor-sigrun-the-proud', nfigure(N(1, kind='mail', nhat='winged', look=(NRED, NWHT), fur=True, furc=FURW, cloak=NRED, slim=0.84, beard=False, hair='red', skin=S3), 'sword', True), B20)
SHEET.add('tow-nor-njal-troelson', nfigure(N(4, kind='tunic', nhat='bare', look=(NBRN, NBLU), fur=True, furc=FURB, slim=0.96, beard=True, hair='brown'), 'paired'), B20)
SHEET.add('tow-nor-njal-troelson-ranged', nfigure(N(4, kind='tunic', nhat='bare', look=(NBRN, NBLU), fur=True, furc=FURB, slim=0.96, beard=True, hair='brown'), 'throw'), B20)
SHEET.add('tow-nor-jora-and-bjorn-jora', nfigure(N(5, kind='tunic', nhat='braids', look=(NGRN, NOCH), fur=True, furc=FURB, slim=0.84, beard=False, hair='red', skin=S3), 'spear'), B20)
SHEET.add('tow-nor-sturmjarl', nfigure(N(1, kind='bare', nhat='horned', look=(NBRN, NBLU), fur=True, furc=FURD, slim=1.1, beard=True, hair='blond', cloak=NBLU, paint=NBLU), 'sword'), B20)
SHEET.add('tow-nor-bragi-sturluson', nfigure(N(3, kind='mail', nhat='helm', look=(NOCH, NBRN), fur=True, furc=FURB, slim=0.98, beard=True, hair='grey'), 'sword'), B20)
SHEET.add('tow-nor-the-ravenswyrd', nfigure(N(2, kind='robe', nhat='raven', look=(NBLK, NGRY), fur=True, furc=FURD, cloak=NBLK, slim=0.88, beard=False, hair='black', skin=S1), 'staff'), B20)
SHEET.add('tow-nor-crew', nfigure(N(2, kind='tunic', nhat='cap', look=(NBRN, NRED), slim=0.9), 'sword'), B20)

# ================================================================ BIG sheet: horses, wolves, chariot, giants, trolls, mammoth
import tow_woc_big as WB   # noqa: E402
import tow_redraw_ksl as KS   # noqa: E402
import tow_redraw_ama as AM   # noqa: E402
from tow_redraw_ind import canvas, HB, rider_big   # noqa: E402


def add_big(key, fn, base, ov, vs=()):
    BIGS.add(key, fn, base, ov, canvas(base, ov))
    for j, v in enumerate(vs, 1):
        BIGS.add(f'{key}#v{j}', v, base, ov, canvas(base, ov))


def rider_on(a, B, weapon, role, cx=200, cy=350, k=0.74, shield=False):
    B.nolegs = True
    f = nfigure(B, weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


def pad(a, i, x0=140, x1=260, y0=300, y1=430):
    """a saddle pad in the rider's wool colours, a fur edge and woven bands"""
    m, s = LOOKS[i % 6]
    a.blob([(x0, y0), (x1, y0), (x1 + 4, y1), (x0 - 4, y1)], m['b'], m['d'], m['l'], sharp=True, ink=4)
    a.line([(x0, y1 - 8), (x1, y1 - 8)], 14, FURB['b'])
    a.line([(x0, y0 + 22), (x1, y0 + 22)], 5, s['b'])
    a.line([(x0, y0 + 36), (x1, y0 + 36)], 3, s['d'])


def lance(a, col=NRED):
    a.tube([(118, 270), (96, 690)], 9, WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob([(88, 678), (96, 722, 1), (104, 678)], METAL['b'], METAL['d'], METAL['l'], sharp=True, ink=3)
    a.blob([(94, 620), (96, 680), (126, 650)], col['b'], col['d'], None, sharp=True, ink=2)


def mounted(weapon='sword', role=None, i=0, look=None, shield=False, coat=None, lance_on=None):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 92, 330)
        B = look or N(i)
        h = fresh(400, 800, a)
        horse(h, coat or I.COATS[i % 5], MANE, cloth=None, barding=None, chanfron=None)
        embed(a, h, 200, 60, 200, 60, 1.0)
        pad(a, i)
        rider_on(a, B, weapon, role, cy=350, shield=shield)
        if (weapon == 'spear') if lance_on is None else lance_on:
            lance(a, LOOKS[i % 6][1])
        return a
    return draw


def horseman(i):
    return N(i + 2, kind=['tunic', 'mail', 'tunic', 'bare'][i % 4], nhat=['helm', 'spangen', 'cap', 'horned'][i % 4], fur=(i % 2 == 0), slim=0.92,
             look=[(NRED, NBRN), (NBLU, NOCH), (NGRN, NBRN), (NBRN, NRED)][i % 4])


def cavalry(base, looks, kits, cmdw='sword'):
    for suf, w, sh in kits:
        add_big(base + suf, mounted(w, None, 0, looks(0), sh), HB, 1.6, [mounted(w, None, i, looks(i), sh) for i in range(1, 4)])
    for r, i in (('champion', 1), ('standard', 2), ('musician', 3)):
        add_big(f'{base}-{r}', mounted(cmdw, r, i, looks(i + 4), r == 'champion'), HB, 1.6)


cavalry('tow-nor-horsemen', horseman, [('', 'sword', True), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-flail', 'flail', False),
                                       ('-ranged', 'throw', False), ('-ranged-shield', 'throw', True), ('-paired', 'paired', False), ('-hand', 'sword', False)])
add_big('tow-nor-warhorse-champion', mounted('sword', 'champion', 0, JAR, True), HB, 1.6)


def bare_horse(i=0):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 92, 330)
        h = fresh(400, 800, a)
        horse(h, I.COATS[i % 5], MANE, cloth=None, barding=None, chanfron=None)
        embed(a, h, 200, 60, 200, 60, 1.0)
        pad(a, i, y0=300, y1=430)
        return a
    return draw


add_big('tow-nor-warhorse', bare_horse(0), HB, 1.6, [bare_horse(i) for i in (1, 2, 3)])

# ---- wolves (drawn once on the 650 x 1083 lion canvas, embedded at any scale)
WOLFG = pal('#8a8a90', '#4a4a52', '#bcbcc4')
WOLFD = pal('#52463c', '#241c14', '#82725f')
WOLFT = pal('#a08058', '#54401e', '#d0b088')
WOLFW = pal('#eceef2', '#a0a6b4', '#ffffff')
WOLFI = pal('#c8e2f4', '#6a9cc4', '#f4fcff')


def wolf_art(o, coat=WOLFG, eye='#ffd23a', ice=False, scars=False):
    cx = 325
    four_legs(o, cx, coat, BONE)
    o.tube([(cx, 430), (cx + 46, 340), (cx + 20, 250)], 46, coat['b'], coat['d'], coat['l'], smoothc=True)   # a bushy tail
    o.blob(ell(cx, 590, 104, 196, 16), coat['b'], coat['d'], coat['l'])
    o.blob(ell(cx, 510, 110, 92, 14), coat['b'], coat['d'], coat['l'])
    for k in range(9):   # shaggy fur streaks
        y = 470 + k * 30
        for sg in (-1, 1):
            o.line([(cx + sg * (50 + (k % 3) * 20), y), (cx + sg * (42 + (k % 3) * 20), y + 26)], 5, coat['d'])
    if ice:
        for k in range(5):
            y = 450 + k * 62
            o.blob([(cx - 14, y), (cx, y - 64 - (k % 2) * 22, 1), (cx + 14, y)], WOLFW['l'], NICE['d'], NICE['b'], sharp=True, ink=3)
    if scars:
        for sg in (-1, 1):
            o.line([(cx + sg * 90, 520), (cx + sg * 60, 600)], 5, '#8a2a22')
    o.tube([(cx, 735), (cx, 820)], 104, coat['b'], coat['d'], coat['l'])
    for sg in (-1, 1):
        o.blob([(cx + sg * 26, 846), (cx + sg * 64, 776, 1), (cx + sg * 80, 856)], coat['b'], coat['d'], coat['l'], sharp=True, ink=4)
        o.blob([(cx + sg * 36, 840), (cx + sg * 62, 800, 1), (cx + sg * 68, 846)], coat['d'], coat['d'], None, sharp=True, ink=2)
    o.blob(ell(cx, 872, 68, 62, 14), coat['b'], coat['d'], coat['l'])
    o.blob(ell(cx, 940, 36, 46, 12), WOLFW['b'] if coat is not WOLFW else '#d8dce6', coat['d'], WOLFW['l'])
    o.blob(ell(cx, 974, 15, 10, 10), '#14100c', '#000', None, ink=3)
    for sg in (-1, 1):
        o.dot(cx + sg * 34, 880, 7, eye, ink=2)
        o.dot(cx + sg * 34, 880, 2.6, INK)
        o.blob([(cx + sg * 14, 982), (cx + sg * 18, 1010, 1), (cx + sg * 24, 982)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
    return o


def put_wolf(a, cx, cy, k, coat=WOLFG, **kw):
    o = fresh(a.w, a.h, a)
    o.w, o.h = 650, 1083
    wolf_art(o, coat, **kw)
    embed(a, o, cx, cy, 325, 541, k)


def war_wolf(coat=WOLFG, **kw):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 80, 330)
        put_wolf(a, 200, 400, 0.74, coat, **kw)
        return a
    return draw


add_big('tow-nor-war-wolves', war_wolf(WOLFG), HB, 1.6, [war_wolf(WOLFD), war_wolf(WOLFT), war_wolf(WOLFW, eye='#9ad0f0'), war_wolf(WOLFG, scars=True)])


def ice_wolf(coat=WOLFW):
    def draw():
        a = Big(650, 650)
        a.shadow(325, 330, 190, 290)
        put_wolf(a, 325, 325, 0.62, coat, eye='#bfe8ff', ice=True)
        return a
    return draw


add_big('tow-nor-ice-wolves', ice_wolf(), (50, 50), 1.3, [ice_wolf(WOLFI), ice_wolf(WOLFW)])


# ---- big men: a 20 mm figure embedded at a scale (Albion giants)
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
        return nfigure(B, weapon, shield, role)()
    return draw


def big_of(B, weapon, base, k, ov=1.3, shield=False, role=None, extra=None):
    w, h = canvas(base, ov)

    def draw():
        a = Big(w, h)
        a.shadow(w / 2, h / 2, w * 0.4, h * 0.4)
        embed(a, hulk_fig(B, weapon, shield, role)(), w / 2, h / 2, 200, 245, k, drop_shadow=True)
        if extra:
            extra(a, w / 2, h / 2, k)
        return a
    return draw


def big_kits(key, B, base, k, kits, extra=None, vs=()):
    for suf, w_, sh in kits:
        add_big(key + suf, big_of(B, w_, base, k, shield=sh, extra=extra), base, 1.3, [big_of(V_, w_, base, k, shield=sh, extra=extra) for V_ in vs])


TROLLS = [pal('#a8c4d0', '#5e7a88', '#d8eef6'), pal('#b4cad4', '#687e8c', '#e6f4fa'), pal('#9cb8c4', '#52707e', '#cce6ee')]


def troll(i):
    t = N(i, kind='bare', nhat='none', skin=TROLLS[i % 3], hair='grey', beard=False, slim=1.34, look=(NGRY, NBLU), furc=FURW, paint=NICE, fur=(i % 2 == 0))
    t.pants = pal('#8a9aa6', '#4a5a66', '#bccad4')
    return t


KT = [('', 'sword', False), ('-paired', 'paired', False), ('-great', 'club', False)]
big_kits('tow-nor-snow-trolls', troll(0), (40, 40), 1.3, KT, vs=[troll(1), troll(2)])
FST = pal('#b4c8dc', '#6a8098', '#e2f0fa')
FGI = N(0, kind='bare', nhat='braids', skin=FST, hair='grey', beard=True, slim=1.2, look=(NWHT, NBLU), furc=FURW, fur=True, paint=NICE, shieldc=NWHT)
FGI2 = N(2, kind='bare', nhat='horned', skin=FST, hair='blond', beard=True, slim=1.22, look=(NGRY, NBLU), furc=FURG, fur=True, paint=NICE, shieldc=NBLU)
big_kits('tow-nor-frost-giant', FGI, (50, 50), 2.0, [('', 'club', False), ('-hand', 'sword', False), ('-paired', 'paired', False), ('-shield', 'sword', True), ('-great', 'great', False)], vs=[FGI2])
STY = N(1, kind='mail', nhat='horned', skin=FST, hair='white' if False else 'grey', beard=True, slim=1.22, look=(NICE, NWHT), furc=FURW, fur=True, cloak=NICE, shieldc=NICE)
add_big('tow-nor-styrmir-rimefrost', big_of(STY, 'great', (50, 50), 2.0), (50, 50), 1.3)
ULF = N(2, kind='bare', nhat='wolf', hatc=FURG, skin=S3, hair='blond', beard=True, slim=1.25, look=(NBRN, NRED), furc=FURG, fur=True, paint=NRED)
big_kits('tow-nor-ulfjarl', ULF, (40, 40), 1.3, [('', 'sword', False), ('-paired', 'paired', False), ('-great', 'great', False)])
SKW = [N(i, kind='bare', nhat='wolf', hatc=[FURG, FURD, FURW][i % 3], skin=[S3, S1, S2][i % 3], hair='grey', beard=True, slim=1.2, look=(NBRN, NGRY), furc=[FURG, FURD, FURW][i % 3], fur=True, paint=NBLU) for i in range(3)]
add_big('tow-nor-skin-wolves', big_of(SKW[0], 'claws', (40, 40), 1.3), (40, 40), 1.3, [big_of(s_, 'claws', (40, 40), 1.3) for s_ in SKW[1:]])
add_big('tow-nor-skin-wolves-champion', big_of(N(3, kind='bare', nhat='wolf', hatc=FURB, skin=S1, hair='black', beard=True, slim=1.28, look=(NBRN, NGRY), furc=FURB, fur=True, paint=NRED, cloak=NGRY), 'claws', (40, 40), 1.3, role=None), (40, 40), 1.3)
WBS = N(1, kind='beast', nhat='wolfhead', furc=pal('#5a4638', '#281e16', '#8a7260'), slim=1.3, beard=False, look=(NBRN, NRED))
add_big('tow-nor-werebeast', big_of(WBS, 'claws', (50, 50), 2.0), (50, 50), 1.3, [big_of(N(2, kind='beast', nhat='wolfhead', furc=pal('#6a6a70', '#34343a', '#9a9aa2'), slim=1.3, beard=False, look=(NBRN, NRED)), 'claws', (50, 50), 2.0)])
FEN = N(1, kind='beast', nhat='wolfhead', furc=pal('#3e3e46', '#16161c', '#6a6a76'), slim=1.3, beard=False, look=(NBRN, NRED))
add_big('tow-nor-fenrir-wolfclaw', big_of(FEN, 'claws', (40, 40), 1.35), (40, 40), 1.3)
add_big('tow-nor-jora-and-bjorn-bjorn', lambda: (lambda a: (a.shadow(260, 260, 150, 210), KS.put_bear(a, 260, 260, 0.5, KS.BEAR, pal('#5a2a1a', '#2a1208', '#8a5a3a')), a)[-1])(Big(520, 520)), (40, 40), 1.3)


def ettin():
    """a two-headed giant: the second head grows from the other shoulder"""
    B = N(3, kind='bare', nhat='none', skin=pal('#a8a890', '#62624a', '#d0d0b8'), hair='brown', beard=True, slim=1.3, look=(NBRN, NGRY), furc=FURD, fur=True, paint=NGRN)
    B.pants = pal('#6a6a50', '#32322a', '#9a9a80')

    def head2(a, cx, cy, k):
        sk = B.skin
        hx, hy = cx + 74 * k, cy - 44 * k
        a.blob(ell(hx, hy, 36 * k, 34 * k, 14), sk['b'], sk['d'], sk['l'])
        a.blob(ell(hx, hy - 12 * k, 32 * k, 24 * k, 12), B.hairp['b'], B.hairp['d'], B.hairp['l'])
        for s in (-1, 1):
            a.dot(hx + s * 12 * k, hy + 8 * k, 4.5, '#1c1410')
        a.blob(ell(hx, hy + 22 * k, 16 * k, 8 * k, 10), '#5a2a22', '#2a1210', None, ink=2)
    return big_of(B, 'club', (50, 75), 2.0, extra=head2)


add_big('tow-nor-cursed-ettin', ettin(), (50, 75), 1.3)

# ---- Floki 'Lostson' on a cold one
FLO = N(1, kind='mail', nhat='horned', look=(NBLU, NOCH), fur=True, furc=FURD, cloak=NBLU, slim=0.96, beard=True, hair='blond', shieldc=NBLU)


def floki():
    a = Big(400, 800)
    a.shadow(200, 400, 92, 330)
    o = fresh(650, 1083, a)
    AM.saurian_art(o, AM.COLDS[1])
    embed(a, o, 200, 400, 325, 541, 0.74)
    pad(a, 1, 160, 240, 330, 430)
    rider_on(a, FLO, 'sword', 'champion', cy=380, shield=True)
    return a


add_big('tow-nor-floki-lostson', floki, HB, 1.6)


# ---- the war wolf chariot (50 x 100): a plank bed hung with shields, two wolves in the traces, two marauders
def wolf_chariot(role=None, lord=None):
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 250, 590)
        put_wolf(a, cx - 80, 1000, 0.5, WOLFG)
        put_wolf(a, cx + 80, 1000, 0.5, WOLFD)
        a.tube([(cx, 660), (cx, 900)], 16, WOOD['b'], WOOD['d'], WOOD['l'])
        for sg in (-1, 1):
            M.spoked_wheel(a, cx + sg * 230, 400, 70, 30, WOOD, IRON, BRASS)
            a.tube([(cx + sg * 210, 400 - 6), (cx + sg * 270, 400 - 6)], 10, IRON['b'], IRON['d'], IRON['l'])
        a.blob([(190, 190), (460, 190), (470, 520), (cx, 700, 1), (180, 520)], WOOD['d'], WOOD['d'], WOOD['b'], sharp=True, ink=5)
        a.blob([(206, 208), (444, 208), (452, 514), (cx, 670, 1), (198, 514)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=3)
        for y in range(240, 520, 44):
            a.line([(210, y), (440, y)], 3, WOOD['d'])
        for j, x in enumerate((222, 262, 302, 342, 382, 424)):   # round shields hung on the rails
            c = SHIELDS[j % 6]
            a.blob(ell(x, 220, 20, 16, 10), c['b'], c['d'], c['l'], ink=3)
            a.dot(x, 220, 5, IRONH['b'], ink=2)
        a.line([(206, 208), (444, 208)], 8, FURB['b'])
        for sg in (-1, 1):   # lashed on spears
            a.tube([(cx + sg * 90, 160), (cx + sg * 90, 60)], 7, WOOD['b'], WOOD['d'], WOOD['l'])
            a.blob([(cx + sg * 90 - 8, 66), (cx + sg * 90, 20, 1), (cx + sg * 90 + 8, 66)], METAL['b'], METAL['d'], METAL['l'], sharp=True, ink=3)
        if role == 'standard':
            T.flag if False else flag(a, NRED, NOCH, pole_from=(cx + 100, 430), pole_to=(cx + 120, 70))
        rider_on(a, N(2, kind='tunic', nhat='helm', fur=True, slim=0.92, look=(NRED, NBRN)), 'spear', None, cx=290, cy=340, k=0.62)
        rider_on(a, lord or N(4, kind='tunic', nhat='horned', fur=True, slim=0.95, look=(NBLU, NBRN)), 'sword', 'champion' if lord else None, cx=372, cy=430, k=0.62, shield=bool(lord))
        return a
    return draw


add_big('tow-nor-war-wolf-chariot', wolf_chariot(), (50, 100), 1.3)
add_big('tow-nor-war-wolf-chariot-standard', wolf_chariot('standard'), (50, 100), 1.3)
add_big('tow-nor-war-wolf-chariot-champion', wolf_chariot(lord=JAR), (50, 100), 1.3)

# ---- the ice drake: a frost-blue dragon, white belly, pale wings
ICED = pal('#7aa8d0', '#2e5a88', '#c8e4fa')
ICEWING = pal('#b8daf2', '#4a84b0', '#eaf8ff')


def ice_drake():
    a = Big(650, 1300)
    a.shadow(325, 650, 270, 580)
    d = WB.dragon(1, ICED, NWHT, False, pal('#f0f6fc', '#a8bcd0', '#ffffff'), ICEWING)()
    embed(a, d, 325, 640, 325, 541, 1.02)
    return a


add_big('tow-nor-ice-drake', ice_drake, (50, 100), 1.3)


# ---- the war mammoth (100 x 150): a shaggy elephant, long curved tusks, a plank platform, five marauders
FURM = pal('#6a4a2c', '#32200e', '#9a7448')


def mammoth(lord=None):
    def draw():
        o = Big(650, 975)
        o.shadow(325, 490, 250, 420)
        old = I.ELE
        I.ELE = FURM
        I.elephant_body(o, NRED, NOCH, True, NRED)
        I.ELE = old
        for k in range(14):   # shaggy fur streaks and a mane of hair along the back
            x = 180 + k * 20
            o.line([(x, 280 + (k % 3) * 60), (x - 8, 350 + (k % 3) * 60)], 6, FURM['d'])
            o.line([(x + 10, 520 + (k % 4) * 30), (x + 2, 590 + (k % 4) * 30)], 6, FURM['d'])
        for s in (-1, 1):   # long curved tusks sweeping out and forward
            o.tube([(325 + s * 48, 850), (325 + s * 120, 890), (325 + s * 150, 960)], 22, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
        o.blob([(222, 330), (428, 330), (438, 600), (212, 600)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=4)
        o.blob([(238, 346), (412, 346), (420, 586), (228, 586)], pal('#5a4630', '#2a2014', '#8a7252')['b'], '#2a2014', '#8a7252', sharp=True, ink=3)
        for y in (410, 480, 550):
            o.line([(238, y), (412, y)], 5, WOOD['d'])
        for (x, y) in ((222, 330), (428, 330), (438, 600), (212, 600)):
            o.dot(x, y, 12, BONE['b'], ink=3)
        crew = ((272, 400, 'spear'), (380, 400, 'throw'), (272, 480, 'throw'), (380, 480, 'spear'), (325, 540, 'sword'))
        for j, (x, y, w_) in enumerate(crew):
            if lord is not None and j == 4:
                rider_big(o, lord, 'sword', x, y - 30, 0.66, 'champion', True)
            else:
                rider_big(o, N(j + 2, kind='tunic', nhat=['helm', 'horned', 'cap', 'helm', 'spangen'][j], fur=True, slim=0.9, look=LOOKS[j]), w_, x, y, 0.46)
        rider_big(o, N(1, kind='tunic', nhat='cap', slim=0.9), 'sword', 325, 720, 0.4)   # the driver on the neck
        a = Big(1300, 1950)
        embed(a, o, 650, 975, 325, 487, 1.9)
        return a
    return draw


add_big('tow-nor-war-mammoth', mammoth(), (100, 150), 1.3)
add_big('tow-nor-war-mammoth-champion', mammoth(JAR), (100, 150), 1.3)

import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('nor', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
