# GRAND CATHAY, the gaps (Warhammer Armies Project 9th edition) as TOKENS, prefix cat. Draws what tow_redraw_gc.py (prefix gc) did not:
# hill tribesmen, monkey warriors, dragon guard and monks, onyx crowmen, terracotta warriors, grenadiers, bowmen, horsemen, the flamethrower,
# war chariot, war drum, compass, sky lantern, sky-junk, temple dogs, celestial and guardian lions, longma, the moon bird, and the named heroes.
# Same lacquered jade-and-red look as gc (the Cathayan figure is imported from it).
#
#   python3 tools/art/tow_redraw_cat.py svg ; tools/art/token-svg/shot.sh tools/art/token-cat <h> ; python3 tools/art/tow_redraw.py write cat
#   python3 tools/art/tow_redraw_cat.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-cat-big <h>
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import Art, pal, ell, limb, fist, haft, unit, add, V, perp, torso, legs, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, BONE, IRON
from tow_token_lib import Sheet
from tow_humans import Human, STEEL, BLACKC, limb3, left_free, left_shield, head, flag, both_front
import tow_machines as M
import tow_redraw_ind as I
import tow_redraw_gc as GC
import tow_redraw_nor as NOR
from tow_redraw_gc import Cathayan, JADE, LACQ, STRAW, SILK, SKINC
from tow_woc_big import Big, embed, horse, fresh, MANE, wings, four_legs, dragon_head
from tow_redraw_ind import canvas, HB
from tow_redraw_nor import fur_ring

B20 = (20, 20)
B25 = (25, 25)
SHEET = Sheet(os.path.join(HERE, 'token-cat'))
BIGS = Sheet(os.path.join(HERE, 'token-cat-big'))

CLAY = pal('#b8805a', '#6a4028', '#dca880')
CLAYD = pal('#9a6a48', '#54321c', '#c89470')
SAFF = pal('#e08a1e', '#8a4a08', '#ffc060')
BLKF = pal('#2a2a34', '#101018', '#5a5a6a')
FURM = pal('#8a6a3a', '#42300e', '#b8945a')
HIDE = pal('#8a6a48', '#46321c', '#b8946a')
WHITE2 = pal('#eceae4', '#a8a69e', '#ffffff')
BLUE = pal('#2a4a8a', '#12224e', '#6a8ac8')
MONKEY = pal('#a8784a', '#5a3a1c', '#d8a874')
FACE = pal('#e8c8a0', '#a88660', '#fae6c8')


class Cat(Cathayan):
    """Cathayan figure with more heads. helm: jade|straw|gold|scholar (as gc) | tribal (fur headband, braids) | bald (monk) | monkey (furred face, ears)
    | crow (black beak mask, feathers) | guard (jade helm, tall red plume) | clay (terracotta topknot, flat face) | bun (a samurai-like topknot)
    | goggles (alchemist) | dragon (gold dragon-crest helm) | cap (a soft hat).   wingsc: draws black wings behind."""

    def __init__(self, main=JADE, second=LACQ, helm='jade', wingsc=None, lamel=False, **kw):
        slim = kw.pop('slim', 1.0)
        skin = kw.pop('skin', None)
        super().__init__(main, second, helm=helm if helm in ('jade', 'straw', 'gold', 'scholar') else 'jade', **kw)
        self.slim = slim
        if skin:
            self.skin = self.hand = skin
        self.aw = (36 * slim, 28 * slim, 22 * slim)
        self.h2 = helm
        self.wingsc, self.lamel = wingsc, lamel

    def back(self, a):
        if self.wingsc:
            w = self.wingsc
            for s in (-1, 1):
                for j in range(5):
                    a.blob([(200 + s * 50, 170 + j * 16), (200 + s * (116 + j * 5), 150 + j * 26, 1), (200 + s * (96 + j * 3), 206 + j * 22), (200 + s * 50, 220 + j * 14)],
                           w['b'], w['d'], w['l'], sharp=True, ink=3)
        super().back(a)

    def body(self, a):
        super().body(a)
        if self.lamel or self.h2 in ('guard', 'dragon', 'clay'):
            w = 70 * self.slim
            for y in (206, 222, 238):
                a.line([(200 - w * 0.6, y), (200 + w * 0.6, y)], 3, self.main['d'])

    def top(self, a):
        h = self.h2
        if h in ('jade', 'straw', 'gold', 'scholar'):
            return super().top(a)
        self.shoulders(a)
        r, x, y = 34, 200, 186
        sk, hp = self.skin, self.hairp
        if h == 'crow':
            for j in range(-3, 4):
                a.blob([(x + j * r * 0.25 - 8, y - r * 0.3), (x + j * r * 0.5, y - r * (1.3 + (3 - abs(j)) * 0.1), 1), (x + j * r * 0.25 + 8, y - r * 0.3)], BLKF['l'], BLKF['d'], BLKF['b'], sharp=True, ink=2)
        head(a, (x, y), r, self)
        if h == 'tribal':
            a.line([(x - r * 0.8, y - r * 0.12), (x + r * 0.8, y - r * 0.12)], 9, FURM['b'])
            for s in (-1, 1):
                a.tube([(x + s * r * 0.85, y), (x + s * r * 1.0, y + r * 0.9), (x + s * r * 0.95, y + r * 1.6)], 8, hp['b'], hp['d'], smoothc=True)
            a.blob([(x + r * 0.4, y - r * 0.2), (x + r * 0.7, y - r * 1.1, 1), (x + r * 0.9, y - r * 0.2)], RED['b'], RED['d'], None, sharp=True, ink=2)
        elif h == 'bald':
            a.blob(ell(x, y - r * 0.1, r * 0.8, r * 0.76, 14), sk['b'], sk['d'], sk['l'])
            for s in (-1, 1):
                a.dot(x + s * r * 0.28, y + r * 0.48, 3, '#1c1410')
            for k_ in range(3):   # ordination scars
                a.dot(x + (k_ - 1) * 11, y - r * 0.5, 3, SAFF['d'])
        elif h == 'monkey':
            for s in (-1, 1):
                a.blob(ell(x + s * r * 0.95, y, r * 0.3, r * 0.34, 10), MONKEY['b'], MONKEY['d'], MONKEY['l'], ink=3)
            a.blob(ell(x, y - r * 0.15, r * 0.9, r * 0.8, 14), MONKEY['b'], MONKEY['d'], MONKEY['l'])
            a.blob(ell(x, y + r * 0.3, r * 0.62, r * 0.55, 12), FACE['b'], FACE['d'], FACE['l'])
            for s in (-1, 1):
                a.dot(x + s * r * 0.25, y + r * 0.2, 3.5, '#1c1410')
            a.dot(x, y + r * 0.5, 4, '#5a2a1a')
            a.line([(x - r * 0.9, y - r * 0.25), (x + r * 0.9, y - r * 0.25)], 6, GOLD['b'])   # a golden circlet
        elif h == 'crow':
            a.blob(ell(x, y - r * 0.2, r * 0.9, r * 0.7, 12), BLKF['b'], BLKF['d'], BLKF['l'])
            a.blob([(x - 12, y + r * 0.1), (x, y + r * 0.9, 1), (x + 12, y + r * 0.1)], GOLD['b'], GOLD['d'], None, sharp=True, ink=2)
        elif h == 'guard':
            a.blob(ell(x, y - r * 0.05, r * 1.15, r * 1.0, 16), JADE['b'], JADE['d'], JADE['l'])
            a.blob(ell(x, y - r * 0.15, r * 0.66, r * 0.6, 14), JADE['b'], JADE['d'], JADE['l'], ink=4)
            for j in range(-3, 4):
                a.line([(x, y - r * 0.2), (x + j * r * 0.5, y - r * 1.6 + abs(j) * r * 0.2)], 6, LACQ['b'])
            a.dot(x, y - r * 0.15, 6, GOLD['b'], ink=3)
        elif h == 'clay':
            a.blob(ell(x, y - r * 0.1, r * 0.8, r * 0.76, 14), CLAYD['b'], CLAYD['d'], CLAYD['l'])
            a.dot(x, y - r * 0.55, r * 0.3, CLAYD['b'], ink=3)
            a.line([(x - r * 0.7, y - r * 0.12), (x + r * 0.7, y - r * 0.12)], 5, CLAYD['d'])
        elif h == 'bun':
            a.dot(x, y - r * 0.6, r * 0.32, hp['b'], ink=3)
            a.line([(x - r * 0.7, y - r * 0.1), (x + r * 0.7, y - r * 0.1)], 6, LACQ['b'])
        elif h == 'goggles':
            a.blob(ell(x, y - r * 0.3, r * 0.9, r * 0.6, 12), SAFF['b'], SAFF['d'], SAFF['l'])
            for s in (-1, 1):
                a.blob(ell(x + s * r * 0.34, y + r * 0.22, r * 0.3, r * 0.26, 10), '#86c8d8', '#1c4a58', '#d8f4fa', ink=3)
            a.line([(x - r * 0.3, y + r * 0.22), (x + r * 0.3, y + r * 0.22)], 3, '#1c1410')
        elif h == 'dragon':
            a.blob(ell(x, y - r * 0.02, r * 1.15, r * 1.0, 16), GOLD['b'], GOLD['d'], GOLD['l'])
            a.blob(ell(x, y - r * 0.12, r * 0.66, r * 0.6, 14), GOLD['b'], GOLD['d'], GOLD['l'], ink=4)
            for s in (-1, 1):   # swept dragon horns
                a.tube([(x + s * r * 0.5, y - r * 0.5), (x + s * r * 1.2, y - r * 1.2), (x + s * r * 1.7, y - r * 1.1)], 9, LACQ['b'], LACQ['d'], LACQ['l'], smoothc=True)
        elif h == 'cap':
            a.blob(ell(x, y - r * 0.2, r * 0.9, r * 0.74, 14), self.main['b'], self.main['d'], self.main['l'])
            a.dot(x, y - r * 0.3, 5, GOLD['b'], ink=2)


def C(main=JADE, second=LACQ, helm='jade', **kw):
    kw.setdefault('hair', 'black')
    return Cat(main, second, helm=helm, **kw)


def cfigure(B, weapon='sword', shield=False, role=None):
    if weapon == 'grenade':
        return grenadier(B)
    if weapon == 'staff' and role is None:
        return I.kfigure(B, 'staff', shield, role)
    return I.kfigure(B, weapon, shield, role)


def grenadier(B):
    def draw():
        a = Art(); a.shadow()
        B.back(a); B.body(a)
        limb3(a, B, (134, 194), (96, 214), (86, 172))
        a.dot(86, 150, 20, '#1a1a1e', ink=3)
        a.dot(80, 144, 6, '#6a6a76')
        a.tube([(88, 132), (96, 112)], 4, '#c8a050', '#6a4a14')
        a.dot(97, 108, 7, '#ff8a20', ink=2); a.dot(97, 108, 3, '#ffe060')
        fist(a, (86, 172), B.fr, B.hand, (0, -1))
        left_free(a, B)
        for (x, y) in ((250, 262), (268, 270)):   # more bombs at the belt
            a.dot(x, y, 12, '#1a1a1e', ink=2)
        B.top(a)
        return a
    return draw


def add_unit(base, looks, kits, b=B20, commands=None):
    for suf, w, sh in kits:
        k = base + suf
        SHEET.add(k, cfigure(looks[0], w, sh), b)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', cfigure(L, w, sh), b)
    for role, (look, w, sh) in (commands or {}).items():
        SHEET.add(f'{base}-{role}', cfigure(look, w, sh, role), b)


def cmdset(maker, weapon='sword', std=True, mus=True, champ_helm='dragon'):
    out = {'champion': (maker(0, champ_helm), weapon, True)}
    if std:
        out['standard'] = (maker(1, None), weapon, False)
    if mus:
        out['musician'] = (maker(2, None), weapon, False)
    return out


# ---------------------------------------------------------------- foot
def tribe(i, helm=None):
    c = [(HIDE, FURM), (pal('#6a5a3a', '#30260e', '#9a8a62'), RED), (pal('#7a5a3a', '#3a260e', '#a8845a'), BLUE)][i % 3]
    return C(c[0], c[1], helm or 'tribal', hair=['black', 'brown', 'black'][i % 3], slim=0.96)


HT = [tribe(i) for i in range(4)]
add_unit('tow-cat-hill-tribesmen', HT, [('', 'sword', False), ('-hand', 'sword', False), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-paired', 'paired', False),
                                      ('-great', 'great', False), ('-ranged', 'throw', False)],
         commands=cmdset(lambda i, h: tribe(i, h or 'tribal'), 'sword', champ_helm='tribal'))


def monkey(i, helm=None):
    c = [(MONKEY, RED), (pal('#7a5a3a', '#3a260e', '#a8845a'), GOLD), (pal('#c09060', '#6a4a28', '#e8bc90'), JADE)][i % 3]
    B = C(c[0], c[1], 'monkey', skin=MONKEY, hair='brown', slim=0.92)
    B.fore = B.up = B.hand = MONKEY
    return B


MW = [monkey(i) for i in range(4)]
add_unit('tow-cat-monkey-warriors', MW, [('', 'sword', False), ('-hand', 'sword', False), ('-paired', 'paired', False), ('-spear', 'spear', False), ('-ranged', 'throw', False)],
         commands=cmdset(lambda i, h: monkey(i), 'sword'))


def dguard(i, helm='guard'):
    return C([JADE, JADE, pal('#2a6a5a', '#123a30', '#5aa890')][i % 3], [LACQ, SILK, LACQ][i % 3], helm, plate=JADE, lamel=True, hair=['black', 'brown'][i % 2])


DG = [dguard(i) for i in range(3)]
add_unit('tow-cat-celestial-dragon-guard', DG, [('', 'halberd', False), ('-halberd', 'halberd', False), ('-ranged', 'longbow', False), ('-hand', 'sword', False)],
         commands=cmdset(lambda i, h: dguard(i, h or 'guard'), 'halberd', champ_helm='dragon'))


def monk(i, helm='bald'):
    return C([SAFF, pal('#b0501a', '#58240a', '#e08a50'), SAFF][i % 3], [RED if False else LACQ, GOLD, LACQ][i % 3], helm, robe=True, skin=pal('#e0b88a', '#a07a4e', '#f6d8b0'))


CM = [monk(i) for i in range(3)]
add_unit('tow-cat-celestial-dragon-monks', CM, [('', 'paired', False), ('-hand', 'sword', False), ('-paired', 'paired', False)],
         commands=cmdset(lambda i, h: monk(i, 'bald'), 'paired', champ_helm='bald'))


def crow(i):
    return C(BLKF, GOLD, 'crow', wingsc=BLKF, plate=None, skin=pal('#c8a888', '#7a5a40', '#e8cab0'), hair='black', slim=0.9)


OC = [crow(0), crow(1)]
add_unit('tow-cat-onyx-crowmen', OC, [('', 'sword', False), ('-hand', 'sword', False), ('-paired', 'paired', False), ('-spear', 'spear', False)], commands=cmdset(lambda i, h: crow(i), 'sword', champ_helm='crow'))


def clay(i, helm='clay'):
    c = [(CLAY, CLAYD), (CLAYD, CLAY), (CLAY, CLAY)][i % 3]
    B = C(c[0], c[1], 'clay', skin=CLAYD, plate=CLAY, hair='black', slim=0.98)
    B.fore = B.up = B.hand = CLAYD
    return B


TW = [clay(i) for i in range(4)]
add_unit('tow-cat-terracotta-warriors', TW, [('', 'sword', True), ('-hand', 'sword', False), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-halberd', 'halberd', False)],
         commands=cmdset(lambda i, h: clay(i), 'sword'))


def jb(i, helm='jade'):
    return C(JADE if i % 2 == 0 else pal('#2a6a5a', '#123a30', '#5aa890'), LACQ, helm, plate=JADE, hair=['black', 'brown'][i % 2])


add_unit('tow-cat-jade-bowmen', [jb(i) for i in range(3)], [('', 'longbow', False), ('-ranged', 'longbow', False), ('-hand', 'sword', False)],
         commands=cmdset(lambda i, h: jb(i, h or 'jade'), 'longbow', std=False, champ_helm='gold'))


def pb(i):
    c = [(pal('#8a7a5a', '#4a3e2a', '#b8a888'), STRAW), (pal('#5a6a8a', '#2a3448', '#8a9ab8'), STRAW), (pal('#8a5a3a', '#4a2a14', '#b88a6a'), STRAW)][i % 3]
    return C(c[0], c[1], 'straw', hair=['black', 'brown'][i % 2])


add_unit('tow-cat-peasant-bowmen', [pb(i) for i in range(3)], [('', 'longbow', False), ('-ranged', 'longbow', False), ('-hand', 'sword', False)], commands=cmdset(lambda i, h: pb(i), 'longbow', std=False))
add_unit('tow-cat-grenadiers', [C(LACQ, JADE, 'jade', plate=LACQ, hair='black'), C(LACQ, SILK, 'jade', plate=LACQ, hair='brown'), C(pal('#6a2a2a', '#2e0e0e', '#a05a5a'), JADE, 'jade', plate=LACQ)],
         [('', 'grenade', False), ('-ranged', 'grenade', False), ('-hand', 'sword', False)], commands=cmdset(lambda i, h: C(LACQ, JADE, h or 'jade', plate=LACQ), 'sword', std=False, mus=False, champ_helm='gold'))
SHEET.add('tow-cat-crew', cfigure(C(pal('#8a7a5a', '#4a3e2a', '#b8a888'), STRAW, 'straw'), 'sword', False), B20)
# characters
SHU = C(LACQ, GOLD, 'dragon', plate=None, robe=True, cloak=LACQ)
for suf, w, sh in (('', 'staff', False), ('-hand', 'sword', False), ('-spear', 'spear', False), ('-ranged', 'pistols', False)):
    SHEET.add('tow-cat-dragon-blooded-shugengan' + suf, cfigure(SHU, w, sh), B20)
GAL = C(pal('#8a3aa8', '#40104e', '#c078d8'), SILK, 'goggles', robe=True, cloak=pal('#8a3aa8', '#40104e', '#c078d8'))
AL = C(pal('#c8782a', '#6a3a0c', '#eca860'), SILK, 'goggles', robe=True)
for suf, w, sh in (('', 'staff', False), ('-hand', 'sword', False)):
    SHEET.add('tow-cat-alchemists-grand-alchemist' + suf, cfigure(GAL, w, sh), B20)
    SHEET.add('tow-cat-alchemists-alchemist' + suf, cfigure(AL, w, sh), B20)
DD = C(JADE, GOLD, 'dragon', plate=GOLD, cloak=JADE, lamel=True)
BM = C(pal('#e4e0d4', '#9c988a', '#fcf8ec'), BLKF, 'bun', plate=None, hair='black', lamel=False, robe=False)
for suf, w, sh in (('', 'sword', False), ('-hand', 'sword', False), ('-shield', 'sword', True), ('-paired', 'paired', False), ('-spear', 'spear', False), ('-halberd', 'halberd', False), ('-great', 'great', False), ('-ranged', 'longbow', False)):
    SHEET.add('tow-cat-dragon-descendant' + suf, cfigure(DD, w, sh), B20)
    SHEET.add('tow-cat-blademaster' + suf, cfigure(BM, w, sh), B20)
# named
NAMED = {
    'miao-ying': (C(pal('#2a6a8a', '#12384a', '#5aa4c8'), SILK, 'gold', plate=JADE, hair='black', slim=0.84), 'sword', False),
    'zhao-ming': (C(LACQ, GOLD, 'dragon', plate=GOLD, cloak=LACQ, lamel=True), 'sword', True),
    'yuan-bo': (C(JADE, GOLD, 'gold', plate=JADE, cloak=JADE, lamel=True), 'sword', False),
    'lui-yun': (C(pal('#e4e0d4', '#9c988a', '#fcf8ec'), JADE, 'scholar', robe=True, hair='grey'), 'staff', False),
    'hua-gongzhu': (C(pal('#c83a5a', '#6a1428', '#f07a98'), GOLD, 'gold', plate=LACQ, hair='black', slim=0.8), 'sword', False),
    'taoyan-the-merciless': (C(BLKF, LACQ, 'guard', plate=BLKF, cloak=BLKF, lamel=True), 'great', False),
    'guan-fei': (C(LACQ, GOLD, 'guard', plate=LACQ, hair='black', lamel=True, slim=1.02), 'halberd', False),
    'tian-shi': (C(pal('#2a3a7a', '#121a42', '#6a7ac0'), SILK, 'scholar', robe=True, cloak=pal('#2a3a7a', '#121a42', '#6a7ac0')), 'staff', False),
    'zhuge-yi': (C(pal('#e0c050', '#9a7a14', '#fff0a0'), JADE, 'scholar', robe=True, hair='grey'), 'staff', False),
    'cheng-long': (C(JADE, SILK, 'dragon', plate=JADE, cloak=SILK, lamel=True), 'sword', True),
}
for k, (B, w, sh) in NAMED.items():
    SHEET.add('tow-cat-' + k, cfigure(B, w, sh), B20)
MK = C(pal('#d8b040', '#8a6a10', '#fce078'), RED if False else LACQ, 'monkey', skin=MONKEY, hair='brown', slim=1.0)
MK.fore = MK.up = MK.hand = MONKEY
SHEET.add('tow-cat-the-monkey-king', cfigure(MK, 'staff', False), B20)

# ================================================================ BIG sheet
def add_big(key, fn, base, ov, vs=()):
    BIGS.add(key, fn, base, ov, canvas(base, ov))
    for j, v in enumerate(vs, 1):
        BIGS.add(f'{key}#v{j}', v, base, ov, canvas(base, ov))


def rider_on(a, B, weapon, role, cx=240, cy=470, k=1.0, shield=False):
    B.nolegs = True
    f = cfigure(B, weapon, shield, role)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


COATS = [pal('#8a6a4a', '#4a3420', '#b8986e'), pal('#e8e4da', '#a8a29a', '#ffffff'), pal('#2e2a2a', '#100c0c', '#58504e'), pal('#b0763c', '#6a4018', '#dca06a')]


def horseman(weapon, role, i, look, shield=False, bard=None, lancep=False):
    def draw():
        a = Big(480, 960)
        a.shadow(240, 500, 108, 300)
        h = fresh(400, 800, a)
        horse(h, COATS[i % 4], MANE, cloth=None, barding=bard, chanfron=bard)
        embed(a, h, 240, 90, 200, 60, 1.2)
        rider_on(a, look, weapon, role, shield=shield)
        if lancep:
            a.tube([(150, 360), (128, 940)], 12, LACQ['b'], LACQ['d'], LACQ['l'])
            a.blob([(121, 910), (128, 950, 1), (135, 910)], STEEL['b'], STEEL['d'], STEEL['l'])
        return a
    return draw


def cavalry(base, looks, kits, bard=None):
    for suf, w, sh, lc in kits:
        add_big(base + suf, horseman(w, None, 0, looks(0), sh, bard, lc), (30, 60), 1.6, [horseman(w, None, i, looks(i), sh, bard, lc) for i in range(1, 4)])
    for r, i in (('champion', 1), ('standard', 2), ('musician', 3)):
        add_big(f'{base}-{r}', horseman('sword', r, i, looks(i + 4), r == 'champion', bard), (30, 60), 1.6)


cavalry('tow-cat-peasant-horsemen', lambda i: pb(i), [('', 'sword', False, False), ('-hand', 'sword', False, False), ('-spear', 'spear', False, False), ('-ranged', 'longbow', False, False)])
cavalry('tow-cat-jade-horsemen', lambda i: jb(i), [('', 'sword', False, False), ('-hand', 'sword', False, False), ('-shield', 'sword', True, False), ('-spear', 'spear', False, True), ('-ranged', 'longbow', False, False)])
add_big('tow-cat-jade-horsemen-champion', horseman('sword', 'champion', 1, jb(1, 'gold'), True), (30, 60), 1.6)


# ---- the longma (a horse-dragon): four legs, scaled barrel, a dragon head, a flowing mane and a long thin tail
def longma_art(o, coat=pal('#3a9a7a', '#16503e', '#80d4b4'), mane=LACQ):
    cx = 325
    four_legs(o, cx, coat, GOLD)
    o.tube([(cx, 450), (cx + 60, 330), (cx - 20, 210)], 26, mane['b'], mane['d'], mane['l'], smoothc=True)
    o.tube([(cx, 450), (cx - 60, 340), (cx + 30, 240)], 20, GOLD['b'], GOLD['d'], GOLD['l'], smoothc=True)
    o.blob(ell(cx, 590, 96, 190, 16), coat['b'], coat['d'], coat['l'])
    o.blob(ell(cx, 510, 100, 80, 14), coat['b'], coat['d'], coat['l'])
    for r_ in range(9):   # scale rows
        for c_ in range(-2, 3):
            o.dot(cx + c_ * 34 + (r_ % 2) * 17, 470 + r_ * 30, 8, coat['d'])
    for j in range(8):   # mane flames down the neck
        o.blob([(cx - 14, 690 + j * 14), (cx + (20 if j % 2 else -20), 710 + j * 14, 1), (cx + 14, 690 + j * 14)], mane['b'], mane['d'], None, sharp=True, ink=2)
    o.tube([(cx, 735), (cx, 820)], 90, coat['b'], coat['d'], coat['l'])
    dragon_head(o, (cx, 880), (0, 1), coat, size=0.8)
    return o


def put_longma(a, cx, cy, k, **kw):
    o = fresh(a.w, a.h, a)
    o.w, o.h = 650, 1083
    longma_art(o, **kw)
    embed(a, o, cx, cy, 325, 541, k)


def longma_mount(weapon='spear', role=None, i=0, look=None, shield=True):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 92, 330)
        put_longma(a, 200, 400, 0.76, coat=[pal('#3a9a7a', '#16503e', '#80d4b4'), pal('#e8e4da', '#a8a29a', '#ffffff'), pal('#c8a030', '#6a5010', '#f0d070'), pal('#3a6aa8', '#16305a', '#80a8e0')][i % 4])
        rider_on(a, look or jb(i), weapon, role, cx=200, cy=390, k=0.74, shield=shield)
        if weapon == 'spear' and role is None:
            a.tube([(118, 270), (96, 690)], 9, LACQ['b'], LACQ['d'], LACQ['l'])
            a.blob([(88, 678), (96, 722, 1), (104, 678)], METAL['b'], METAL['d'], METAL['l'], sharp=True, ink=3)
        return a
    return draw


for suf, w, sh in (('', 'spear', True), ('-shield', 'spear', True), ('-spear-shield', 'spear', True), ('-hand', 'sword', True)):
    add_big('tow-cat-longma-riders' + suf, longma_mount(w, None, 0, jb(0, 'dragon'), sh), (30, 60), 1.6, [longma_mount(w, None, i, jb(i, 'dragon'), sh) for i in range(1, 4)])
for r, i in (('champion', 1), ('standard', 2), ('musician', 3)):
    add_big(f'tow-cat-longma-riders-{r}', longma_mount('sword', r, i, jb(i, 'dragon'), r == 'champion'), (30, 60), 1.6)


# ---- lions and dogs of the temple: a four-legged guardian with a curled mane (fu dog)
def foo_art(o, coat, mane, armour=None, eye='#ffd23a'):
    cx = 325
    four_legs(o, cx, coat, GOLD)
    o.tube([(cx, 440), (cx + 60, 360), (cx + 10, 270)], 40, mane['b'], mane['d'], mane['l'], smoothc=True)   # a plumed tail
    o.blob(ell(cx, 590, 100, 190, 16), coat['b'], coat['d'], coat['l'])
    o.blob(ell(cx, 520, 110, 90, 14), coat['b'], coat['d'], coat['l'])
    if armour:
        o.blob([(cx - 80, 470), (cx + 80, 470), (cx + 90, 680), (cx - 90, 680)], armour['b'], armour['d'], armour['l'], sharp=True, ink=4)
        for y in range(490, 680, 22):
            o.line([(cx - 84, y), (cx + 84, y)], 3, armour['d'])
    for r_ in range(3):   # the curled mane around the head
        for j in range(12):
            t = j * math.pi * 2 / 12
            o.dot(cx + math.cos(t) * (110 + r_ * 12), 880 + math.sin(t) * (100 + r_ * 12), 24 - r_ * 4, mane['b'] if r_ % 2 == 0 else mane['d'], ink=2)
    o.blob(ell(cx, 880, 100, 92, 16), coat['b'], coat['d'], coat['l'])
    o.blob(ell(cx, 930, 56, 42, 12), coat['l'], coat['d'], None, ink=3)
    for s in (-1, 1):
        o.dot(cx + s * 38, 860, 12, '#ffffff', ink=3); o.dot(cx + s * 38, 864, 6, eye)
        o.blob([(cx + s * 14, 968), (cx + s * 20, 1000, 1), (cx + s * 28, 968)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
    o.blob(ell(cx, 940, 20, 12, 10), '#14100c', '#000', None, ink=2)
    return o


def put_foo(a, cx, cy, k, *args, **kw):
    o = fresh(a.w, a.h, a)
    o.w, o.h = 650, 1083
    foo_art(o, *args, **kw)
    embed(a, o, cx, cy, 325, 541, k)


STONE = pal('#9aa89a', '#5a685a', '#cad8ca')
JADEL = pal('#3a9a7a', '#16503e', '#80d4b4')
GOLDL = pal('#e0b030', '#8a6010', '#ffe078')


def temple_dog(i=0):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 92, 330)
        put_foo(a, 200, 400, 0.74, [JADEL, STONE, pal('#c83a2a', '#6a1410', '#f07a60')][i % 3], LACQ if i != 2 else GOLD)
        return a
    return draw


add_big('tow-cat-temple-dogs', temple_dog(0), (30, 60), 1.6, [temple_dog(1), temple_dog(2)])


def lion(coat, mane, base, k, armour=None, i=0):
    w, h = canvas(base, 1.3)

    def draw():
        a = Big(w, h)
        a.shadow(w / 2, h / 2, w * 0.4, h * 0.44)
        put_foo(a, w / 2, h / 2, k, coat, mane, armour)
        return a
    return draw


add_big('tow-cat-celestial-lion', lion(GOLDL, LACQ, (50, 75), 0.9, JADE), (50, 75), 1.3, [lion(pal('#f0f0f4', '#a0a4b4', '#ffffff'), JADEL, (50, 75), 0.9, GOLD)])
add_big('tow-cat-guardian-lion', lion(STONE, JADEL, (50, 100), 1.1, GOLD), (50, 100), 1.3, [lion(pal('#a84a2a', '#5a2010', '#d88a60'), GOLD, (50, 100), 1.1, STONE)])


# ---- the great moon bird: a white crane with spread wings
def moon_bird(i=0):
    W_ = [pal('#f4f4f8', '#a8acc0', '#ffffff'), pal('#d8e4f8', '#7890c0', '#ffffff')][i % 2]

    def draw():
        a = Big(650, 975)
        cx = 325
        a.shadow(cx, 490, 270, 440)
        for s in (-1, 1):
            for j in range(8):
                a.blob([(cx + s * 40, 380 + j * 28), (cx + s * (300 - j * 6), 320 + j * 44, 1), (cx + s * (230 - j * 8), 420 + j * 44), (cx + s * 40, 450 + j * 28)],
                       W_['b'] if j % 2 else W_['l'], W_['d'], W_['l'], sharp=True, ink=3)
            a.blob([(cx + s * 200, 300), (cx + s * 290, 330, 1), (cx + s * 240, 380)], BLUE['b'], BLUE['d'], None, sharp=True, ink=2)   # blue-black flight feathers
        a.blob(ell(cx, 560, 80, 190, 16), W_['b'], W_['d'], W_['l'])
        for s in (-1, 1):
            a.tube([(cx + s * 20, 740), (cx + s * 24, 880)], 14, GOLD['b'], GOLD['d'], GOLD['l'])
        a.blob([(cx - 40, 700), (cx, 920, 1), (cx + 40, 700)], W_['b'], W_['d'], W_['l'], sharp=True)
        a.tube([(cx, 390), (cx - 30, 300), (cx + 10, 220), (cx, 160)], 36, W_['b'], W_['d'], W_['l'], smoothc=True)
        a.blob(ell(cx, 130, 34, 40, 12), W_['b'], W_['d'], W_['l'])
        a.blob([(cx - 10, 110), (cx, 40, 1), (cx + 10, 110)], GOLD['b'], GOLD['d'], None, sharp=True, ink=2)
        a.dot(cx, 100, 7, LACQ['b'], ink=2)
        for s in (-1, 1):
            a.dot(cx + s * 16, 126, 5, '#14100c')
        return a
    return draw


add_big('tow-cat-great-moon-bird', moon_bird(0), (50, 75), 1.3, [moon_bird(1)])


# ---- machines and carts
def wheel2(a, x, y, r):
    M.spoked_wheel(a, x, y, r, 30, WOOD, IRON, BRASS)


def flamethrower():
    a = Big(400, 800)
    a.shadow(200, 400, 120, 330)
    a.tube([(200, 250), (200, 650)], 30, BRASS['b'], BRASS['d'], BRASS['l'])
    a.blob(ell(200, 270, 70, 80, 14), LACQ['b'], LACQ['d'], LACQ['l'])   # the fuel tank
    a.blob([(180, 640), (200, 720, 1), (220, 640)], '#ff8a20', '#c02a08', '#ffe060', sharp=True, ink=3)
    a.blob([(190, 690), (200, 770, 1), (210, 690)], '#ffd040', '#e05010', '#ffffff', sharp=True, ink=2)
    for s in (-1, 1):
        a.tube([(200, 450), (200 + s * 90, 520)], 12, WOOD['b'], WOOD['d'])
        embed(a, cfigure(C(JADE, LACQ, 'jade', plate=JADE), 'sword', False)(), 200 + s * 90, 340, 200, 220, 0.85, drop_shadow=True)
    return a


add_big('tow-cat-flamethrower', flamethrower, (25, 50), 1.6)
add_big('tow-cat-crane-gunners', lambda: GC.crane_gun(), (25, 50), 1.6)


def stormhurler():
    a = Big(650, 975)
    a.shadow(325, 500, 250, 420)
    embed(a, M.bolt_thrower(LACQ, BRASS)(), 325, 487, 325, 487, 1.0, drop_shadow=True)
    a.blob([(275, 330), (375, 330), (375, 470), (275, 470)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=4)   # the repeating magazine
    for j in range(4):
        a.line([(279, 350 + j * 28), (371, 350 + j * 28)], 3, WOOD['d'])
    embed(a, cfigure(C(JADE, LACQ, 'jade'), 'sword', False)(), 325, 790, 200, 220, 0.7, drop_shadow=True)
    return a


add_big('tow-cat-stormhurler-crossbow', stormhurler, (50, 75), 1.3)
add_big('tow-cat-dragon-cannon', M.cannon(pal('#2a2a2e', '#0e0e12', '#5a5a64'), LACQ, IRON, band=JADE, muzzle=GC.dragon_muzzle), (50, 75), 1.3)


def war_chariot(role=None, lord=None):
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 250, 590)
        for j, x in enumerate((cx - 80, cx + 80)):
            h = fresh(400, 800, a)
            horse(h, COATS[j], MANE, cloth=None, tail=False)
            embed(a, h, x, 880, 200, 300, 0.6)
        a.tube([(cx, 560), (cx, 840)], 16, WOOD['b'], WOOD['d'], WOOD['l'])
        for sg in (-1, 1):
            wheel2(a, cx + sg * 215, 400, 70)
        a.blob([(190, 190), (460, 190), (470, 520), (cx, 640, 1), (180, 520)], LACQ['d'], LACQ['d'], LACQ['b'], sharp=True, ink=5)
        a.blob([(206, 208), (444, 208), (452, 510), (cx, 610, 1), (198, 510)], LACQ['b'], LACQ['d'], LACQ['l'], sharp=True, ink=3)
        a.line([(206, 230), (444, 230)], 8, GOLD['b'])
        for x in (230, 325, 420):
            a.dot(x, 300, 14, GOLD['b'], ink=3)
        if role == 'standard':
            flag(a, LACQ, GOLD, pole_from=(cx + 100, 430), pole_to=(cx + 120, 70))
        rider_on(a, jb(1), 'longbow', None, cx=290, cy=340, k=0.6)
        rider_on(a, lord or jb(2, 'gold'), 'spear', 'champion' if lord else None, cx=372, cy=430, k=0.6, shield=bool(lord))
        return a
    return draw


add_big('tow-cat-war-chariot', war_chariot(), (50, 100), 1.3)
add_big('tow-cat-war-chariot-standard', war_chariot('standard'), (50, 100), 1.3)
add_big('tow-cat-war-chariot-champion', war_chariot(lord=jb(0, 'dragon')), (50, 100), 1.3)


def war_drum():
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 250, 590)
    for dx in (-60, 60):
        a.tube([(cx + dx, 960), (cx + dx, 1200)], 12, WOOD['b'], WOOD['d'])
    for j, x in enumerate((cx - 60, cx + 60)):
        embed(a, cfigure(pb(j), 'sword', False)(), x, 1150, 200, 220, 0.8, drop_shadow=True)
    for sg in (-1, 1):
        wheel2(a, cx + sg * 235, 520, 80)
    a.blob([(180, 180), (470, 180), (470, 900), (180, 900)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=5)
    a.dot(cx, 440, 210, LACQ['b'], ink=6)
    a.dot(cx, 440, 190, SILK['b'], ink=4)
    a.dot(cx, 440, 150, LACQ['b'], ink=3)
    for j in range(16):   # studs round the rim
        t = j * math.pi / 8
        a.dot(cx + math.cos(t) * 176, 440 + math.sin(t) * 176, 8, GOLD['b'], ink=2)
    a.dot(cx, 440, 54, GOLD['b'], ink=4)
    a.dot(cx, 440, 30, LACQ['d'], ink=3)
    for (x, y) in ((250, 800), (400, 800)):
        embed(a, cfigure(pb(1), 'sword', False)(), x, y, 200, 220, 0.6, drop_shadow=True)
    return a


add_big('tow-cat-zhangu-war-drum', war_drum, (50, 100), 1.3)


def compass():
    a = Big(1300, 1300)
    cx = cy = 650
    a.shadow(cx, cy, 560, 560)
    for k in range(8):   # an octagonal platform
        pass
    pts = [(cx + 560 * math.cos(math.pi / 8 + k * math.pi / 4), cy + 560 * math.sin(math.pi / 8 + k * math.pi / 4)) for k in range(8)]
    a.blob(pts, WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=6)
    els = [pal('#3a9a4a', '#18501e', '#80d490'), pal('#d83a2a', '#701610', '#f08a70'), pal('#d8a830', '#7a5a10', '#f8d878'), pal('#d8d8e0', '#8a8a98', '#ffffff'), pal('#2a4a8a', '#12224e', '#6a8ac8')]
    for k in range(5):   # five wedges: wood, fire, earth, metal, water
        t0, t1 = -math.pi / 2 + k * 2 * math.pi / 5, -math.pi / 2 + (k + 1) * 2 * math.pi / 5
        poly = [(cx, cy)] + [(cx + 420 * math.cos(t0 + (t1 - t0) * j / 8), cy + 420 * math.sin(t0 + (t1 - t0) * j / 8)) for j in range(9)]
        a.blob(poly, els[k]['b'], els[k]['d'], els[k]['l'], sharp=True, ink=4)
    a.dot(cx, cy, 90, GOLD['b'], ink=5)
    a.tube([(cx, cy + 70), (cx, cy - 330)], 22, LACQ['b'], LACQ['d'], LACQ['l'])   # the needle
    a.blob([(cx - 28, cy - 300), (cx, cy - 400, 1), (cx + 28, cy - 300)], LACQ['b'], LACQ['d'], None, sharp=True, ink=3)
    for k in range(8):
        t = math.pi / 8 + k * math.pi / 4 + math.pi / 8
        a.dot(cx + 500 * math.cos(t), cy + 500 * math.sin(t), 22, GOLD['b'], ink=3)
    for j, (x, y) in enumerate(((cx - 300, cy + 380), (cx + 300, cy + 380), (cx, cy + 470))):
        embed(a, cfigure(GC.GW if False else jb(j), 'sword', False)(), x, y, 200, 220, 1.0, drop_shadow=True)
    return a


add_big('tow-cat-wu-xing-war-compass', compass, (100, 100), 1.3)


def sky_lantern():
    a = Big(1300, 1300)
    cx = cy = 650
    a.shadow(cx, cy, 540, 540)
    for j in range(16):   # tassels round the rim
        t = j * math.pi / 8
        a.tube([(cx + 560 * math.cos(t), cy + 560 * math.sin(t)), (cx + 610 * math.cos(t), cy + 610 * math.sin(t))], 10, GOLD['b'], GOLD['d'])
    a.dot(cx, cy, 540, LACQ['b'], ink=8)
    a.dot(cx, cy, 500, LACQ['l'], ink=4)
    for j in range(16):   # the paper ribs
        t = j * math.pi / 8
        a.line([(cx, cy), (cx + 500 * math.cos(t), cy + 500 * math.sin(t))], 6, LACQ['d'])
    for r_ in (400, 280, 160):
        a.dot(cx, cy, r_, 'none' if False else (LACQ['b'] if r_ % 2 == 0 else SILK['b']), ink=3)
    a.dot(cx, cy, 130, GOLD['b'], ink=5)
    a.blob(ell(cx, cy, 90, 90, 12), WOOD['b'], WOOD['d'], WOOD['l'], ink=4)
    for j, x in enumerate((cx - 36, cx + 36)):
        embed(a, cfigure(jb(j), 'longbow', False)(), x, cy, 200, 220, 0.4, drop_shadow=True)
    return a


add_big('tow-cat-sky-lantern', sky_lantern, (100, 100), 1.3)


def sky_junk():
    a = Big(1300, 1950)
    cx = 650
    a.shadow(cx, 975, 480, 900)
    a.blob([(cx - 300, 400), (cx + 300, 400), (cx + 330, 1100), (cx + 200, 1700), (cx, 1880, 1), (cx - 200, 1700), (cx - 330, 1100)], WOOD['d'], WOOD['d'], WOOD['b'], sharp=True, ink=8)
    a.blob([(cx - 270, 430), (cx + 270, 430), (cx + 296, 1100), (cx + 176, 1680), (cx, 1830, 1), (cx - 176, 1680), (cx - 296, 1100)], pal('#a8682a', '#5a3410', '#d89a58')['b'], '#5a3410', '#d89a58', sharp=True, ink=4)
    for y in range(480, 1700, 70):
        a.line([(cx - 280 + (abs(y - 1000) // 40), y), (cx + 280 - (abs(y - 1000) // 40), y)], 3, '#5a3410')
    for k, (y, L) in enumerate(((620, 400), (1000, 470), (1380, 380))):   # three battened sails
        a.tube([(cx - L, y), (cx + L, y)], 16, WOOD['b'], WOOD['d'], WOOD['l'])
        a.blob([(cx - L + 8, y - 130), (cx + L - 8, y - 130), (cx + L - 8, y), (cx - L + 8, y)], LACQ['b'], LACQ['d'], LACQ['l'], sharp=True, ink=4)
        for j in range(1, 5):
            a.line([(cx - L + 8, y - 26 * j), (cx + L - 8, y - 26 * j)], 3, LACQ['d'])
        a.dot(cx, y - 70, 30, GOLD['b'], ink=3)
    for j, y in enumerate((520, 880, 1240, 1600)):   # rocket racks and crane guns
        for s in (-1, 1):
            a.tube([(cx + s * 250, y), (cx + s * 320, y + 10)], 22, BRASS['b'], BRASS['d'], BRASS['l'])
            a.blob([(cx + s * 320 - 8, y - 4), (cx + s * 350, y + 10, 1), (cx + s * 320 - 8, y + 24)], LACQ['l'], LACQ['d'], None, sharp=True, ink=2)
    for j, (x, y) in enumerate(((cx - 140, 800), (cx + 140, 800), (cx - 140, 1180), (cx + 140, 1180), (cx, 1500))):
        embed(a, cfigure(jb(j), 'longbow', False)(), x, y, 200, 220, 0.7, drop_shadow=True)
    a.dot(cx, 400, 50, GOLD['b'], ink=4)   # a dragon prow
    return a


add_big('tow-cat-sky-junk', sky_junk, (100, 150), 1.3)


# ---- big men: ogres, the terracotta sentinel, Saytang
def hulk(B, weapon, base, k):
    w, h = canvas(base, 1.3)

    def draw():
        a = Big(w, h)
        a.shadow(w / 2, h / 2, w * 0.4, h * 0.4)
        embed(a, cfigure(B, weapon, False)(), w / 2, h / 2, 200, 245, k, drop_shadow=True)
        return a
    return draw


OGR = lambda i: C([LACQ, JADE][i % 2], [GOLD, SILK][i % 2], 'bun', plate=GOLD, hair='black', slim=1.35, skin=pal('#d8a878', '#946a46', '#f0c89c'))
for suf, w in (('', 'sword'), ('-paired', 'paired'), ('-great', 'great')):
    add_big('tow-cat-mercenary-ogres' + suf, hulk(OGR(0), w, (40, 40), 1.3), (40, 40), 1.3, [hulk(OGR(1), w, (40, 40), 1.3)])
add_big('tow-cat-terracotta-sentinel', hulk(C(CLAY, CLAYD, 'clay', skin=CLAYD, plate=CLAY, slim=1.3), 'halberd', (50, 75), 1.8), (50, 75), 1.3)
add_big('tow-cat-saytang-the-watcher', hulk(C(pal('#7a8a7a', '#38483a', '#a8baa8'), JADE, 'dragon', skin=STONE, plate=STONE, slim=1.3, cloak=JADE), 'great', (50, 75), 1.8), (50, 75), 1.3)

import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('cat', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
