# ARABY (Warhammer Armies Project 9th edition) as TOKENS. The Kingdoms of Ind figure (tow_redraw_ind.Ind: turbans, mirror plate, round
# shields, curved blades) re-dressed for the Arabian nights: keffiyeh and agal, bork and tarboosh caps, veils, robes in azure, emerald
# and gold. The Ind camel, horse rider, elephant, cannon and bombard drawing code is reused; carpets, pegasi, genies, the roc and the
# sandglass are drawn here.
#
#   python3 tools/art/tow_redraw_ara.py svg ; tools/art/token-svg/shot.sh tools/art/token-ara <h> ; python3 tools/art/tow_redraw.py write ara
#   python3 tools/art/tow_redraw_ara.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-ara-big <h>
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import Art, pal, ell, limb, fist, haft, sword, unit, add, V, perp, torso, legs, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, BONE, IRON, FUR
from tow_token_lib import Sheet
from tow_humans import WHITE, BLACKC, BLUE, YELLOW, GREENC, PURPLE, STEEL, limb3, left_free, left_shield, head, flag
import tow_machines as M
import tow_redraw_ind as I
from tow_redraw_ind import (Ind, kfigure, rider_big, rider_on, mounted, canvas, camel_art, HB, B20, B25, MAIL, BRONZ, UMBER, SAND, CREAM, WHT, CRIM, EMER, TURQ, SAFF,
                            MAROON, INDI, NIGHT, SK1, SK2, SK3, SK4, ELE, LAQ, JEWEL, COATS, CAMEL)
from tow_woc_big import Big, embed, horse, fresh, MANE, BAY, wings

AZ = pal('#2a5ea8', '#12306a', '#6a9ae0')
PURP = pal('#6a3a8a', '#321a4c', '#a478c4')
OCHRE = pal('#c8943a', '#7a5214', '#f0c470')
SILK = pal('#e8e0f0', '#9a90b0', '#ffffff')
LOOKS = [(AZ, CREAM), (EMER, GOLD), (CRIM, CREAM), (SAND, TURQ), (PURP, GOLD), (WHT, AZ)]
SKINS = [SK1, SK2, SK3, SK4, SK1, SK2]
HAIRS = ['black', 'black', 'black', 'brown', 'black', 'grey']
TURB = [WHT, AZ, CRIM, CREAM, EMER, SAND]

SHEET = Sheet(os.path.join(HERE, 'token-ara'))
BIGS = Sheet(os.path.join(HERE, 'token-ara-big'))


# ---------------------------------------------------------------- new head-dress styles (the Ind ihat looked up by name at call time)
_prev_ihat = I.ihat


def ihat_ara(a, C, r, B, behind=False):
    x, y = C
    h = B.ihat
    hc = B.hatc
    if h == 'keffiyeh':   # a head-cloth held by two black agal rings, ends falling to the shoulders
        for s in (-1, 1):
            a.blob([(x + s * r * 0.6, y - r * 0.2), (x + s * r * 1.35, y + r * 0.3), (x + s * r * 1.2, y + r * 1.1), (x + s * r * 0.7, y + r * 0.7)], hc['b'], hc['d'], hc['l'], ink=3)
        a.blob(ell(x, y - r * 0.12, r * 1.08, r * 0.98, 16), hc['b'], hc['d'], hc['l'])
        for k in (-0.5, 0, 0.5):
            a.line([(x + r * k, y - r * 0.9), (x + r * k * 1.1, y + r * 0.1)], 3, hc['d'])
        a.line([(x - r * 0.95, y + r * 0.08), (x, y + r * 0.3), (x + r * 0.95, y + r * 0.08)], 7, '#1c1812')
    elif h == 'bork':   # a janissary's tall white felt cap with the sleeve hanging behind
        a.blob([(x + r * 0.1, y - r * 0.3), (x + r * 0.95, y - r * 1.1), (x + r * 1.15, y - r * 0.1), (x + r * 0.5, y + r * 0.2)], hc['b'], hc['d'], hc['l'], ink=3)
        a.blob(ell(x, y - r * 0.2, r * 0.92, r * 0.82, 14), hc['b'], hc['d'], hc['l'])
        a.blob(ell(x, y - r * 0.25, r * 0.5, r * 0.45, 12), hc['l'], hc['d'], None, ink=2)
        a.line([(x - r * 0.85, y + r * 0.12), (x, y + r * 0.3), (x + r * 0.85, y + r * 0.12)], 6, B.second['b'])
        a.dot(x, y + r * 0.26, 6, GOLD['b'], ink=2)
    elif h == 'fez':   # a red tarboosh with a black tassel
        a.blob(ell(x, y - r * 0.22, r * 0.85, r * 0.75, 14), CRIM['b'], CRIM['d'], CRIM['l'])
        a.blob(ell(x, y - r * 0.26, r * 0.55, r * 0.48, 12), CRIM['d'], CRIM['d'], None, ink=2)
        a.tube([(x, y - r * 0.26), (x + r * 0.5, y - r * 0.5), (x + r * 0.85, y - r * 0.05)], 7, '#1c1812', '#000', None, smoothc=True)
        a.line([(x - r * 0.8, y + r * 0.1), (x, y + r * 0.26), (x + r * 0.8, y + r * 0.1)], 6, hc['b'])
    elif h == 'sikke':   # a dervish's tall felt cap
        a.blob(ell(x, y - r * 0.18, r * 0.78, r * 0.74, 14), '#b89468', '#6e5430', '#dcc094')
        a.blob(ell(x, y - r * 0.22, r * 0.5, r * 0.46, 12), '#a07a4c', '#6e5430', None, ink=2)
        a.dot(x, y - r * 0.22, 5, '#6e5430')
    elif h == 'bigturban':   # a sorcerer's great turban, a jewel and a tall feather
        a.tube([(x + r * 0.1, y - r * 0.3), (x + r * 0.35, y - r * 1.3), (x + r * 0.1, y - r * 1.9)], 12, WHT['b'], WHT['d'], WHT['l'], smoothc=True)
        a.blob(ell(x, y - r * 0.2, r * 1.3, r * 1.12, 16), hc['b'], hc['d'], hc['l'])
        for k in (0.95, 0.65, 0.35):
            a.line([(x - r * k, y), (x - r * k * 0.3, y - r * 0.6 * k), (x + r * k, y - r * 0.1)], 3, hc['d'], smoothc=True)
        a.line([(x - r * 1.1, y + r * 0.34), (x, y + r * 0.58), (x + r * 1.1, y + r * 0.34)], 7, GOLD['b'])
        a.dot(x, y + r * 0.5, 9, PURP['b'], ink=2)
    elif h == 'hood':   # an assassin's cowl and face veil
        a.blob(ell(x, y - r * 0.1, r * 1.1, r * 1.0, 14), hc['b'], hc['d'], hc['l'])
        a.blob([(x - r * 0.68, y + r * 0.3), (x + r * 0.68, y + r * 0.3), (x + r * 0.55, y + r * 0.95), (x, y + r * 1.1, 1), (x - r * 0.55, y + r * 0.95)], hc['d'], '#101010', hc['b'], ink=3)
        a.line([(x - r * 0.6, y + r * 0.4), (x + r * 0.6, y + r * 0.4)], 4, '#c8b080')
    elif h == 'scarf':   # a corsair's knotted head-scarf, tails flying
        a.tube([(x + r * 0.5, y - r * 0.1), (x + r * 1.1, y + r * 0.4), (x + r * 1.3, y + r * 1.0)], 12, hc['b'], hc['d'], hc['l'], smoothc=True)
        a.tube([(x + r * 0.5, y - r * 0.1), (x + r * 1.3, y - r * 0.1), (x + r * 1.6, y + r * 0.5)], 10, hc['b'], hc['d'], hc['l'], smoothc=True)
        a.blob(ell(x, y - r * 0.2, r * 1.0, r * 0.82, 14), hc['b'], hc['d'], hc['l'])
        a.line([(x - r * 0.9, y + r * 0.05), (x, y + r * 0.24), (x + r * 0.9, y + r * 0.05)], 5, B.second['b'])
    elif h == 'saracen':   # a mail coif under a spiked round helm and a turban band
        a.blob(ell(x, y - r * 0.05, r * 1.12, r * 1.0, 14), B.mail['d'], B.mail['d'], B.mail['b'])
        a.blob(ell(x, y - r * 0.2, r * 0.86, r * 0.8, 14), B.mail['b'], B.mail['d'], B.mail['l'])
        a.blob(ell(x, y - r * 0.2, r * 0.5, r * 0.46, 12), hc['b'], hc['d'], hc['l'], ink=2)
        a.blob([(x - 6, y - r * 0.2), (x, y - r * 1.0, 1), (x + 6, y - r * 0.2)], B.mail['l'], B.mail['d'], None, sharp=True, ink=2)
        a.line([(x, y + r * 0.1), (x, y + r * 0.55)], 5, B.mail['d'])
    else:
        _prev_ihat(a, C, r, B, behind)


I.ihat = ihat_ara


def N(i=0, **kw):
    m, s = kw.pop('look', None) or LOOKS[i % len(LOOKS)]
    kw.setdefault('hair', HAIRS[i % len(HAIRS)])
    kw.setdefault('skin', SKINS[i % len(SKINS)])
    kw.setdefault('hatc', TURB[i % len(TURB)])
    kw.setdefault('plume', False)
    return Ind(m, s, **kw)


def add_unit(base, looks, kits, b=B20, commands=None):
    """kits: (suffix, weapon, shield). The first look is the main picture; the rest are the mix."""
    for suf, w, sh in kits:
        k = base + suf
        SHEET.add(k, kfigure(looks[0], w, sh), b)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', kfigure(L, w, sh), b)
    for role, (look, w) in (commands or {}).items():
        SHEET.add(f'{base}-{role}', kfigure(look, w, False, role), b)


def cmd(look_i, weapon='sword', std=True, mus=True, armour=None, **kw):
    out = {'champion': (N(look_i, armour=armour, **{'hatc': CRIM, **kw}), weapon)}
    if std:
        out['standard'] = (N(look_i + 1, armour=armour, **kw), weapon)
    if mus:
        out['musician'] = (N(look_i + 2, armour=armour, **kw), weapon)
    return out


KITS_W = [('', 'sword', False), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True)]
HATS = ['turban', 'keffiyeh', 'turban', 'cap']

# ---------------------------------------------------------------- CORE foot
WAR = [N(i, armour=[None, 'light'][i % 2], ihat=HATS[i % 4], pants=[WHT, CREAM, SAND, WHT][i % 4]) for i in range(5)]
add_unit('tow-ara-warriors', WAR, KITS_W, commands=cmd(0, 'sword'))
BOW = [N(i + 1, armour=[None, 'light'][i % 2], ihat=['keffiyeh', 'turban', 'cap', 'keffiyeh'][i % 4]) for i in range(5)]
add_unit('tow-ara-bowmen', BOW, [('', 'longbow', False), ('-ranged', 'longbow', False), ('-ranged-shield', 'longbow', True)], commands=cmd(1, 'longbow'))
TRI = [N(i + 3, armour=None, ihat=['keffiyeh', 'keffiyeh', 'cap', 'keffiyeh'][i % 4], slim=0.92, look=[(UMBER, SAND), (OCHRE, UMBER), (SAND, UMBER), (UMBER, OCHRE)][i % 4],
         hatc=[WHT, SAND, CREAM, OCHRE][i % 4], pants=[SAND, UMBER, SAND, WHT][i % 4], skin=[SK2, SK4, SK1, SK4][i % 4]) for i in range(5)]
add_unit('tow-ara-tribal-skirmishers', TRI, [('', 'javelins', False), ('-ranged', 'javelins', False), ('-ranged-shield', 'javelins', True), ('-shield', 'javelins', True)],
         commands={'champion': (N(4, ihat='keffiyeh', slim=0.92, hatc=CRIM, skin=SK2, look=(OCHRE, UMBER)), 'javelins'),
                   'musician': (N(5, ihat='keffiyeh', slim=0.92, hatc=OCHRE, skin=SK4, look=(UMBER, SAND)), 'javelins'),
                   'standard': (N(2, ihat='keffiyeh', slim=0.92, hatc=WHT, skin=SK1, look=(SAND, UMBER), sash=OCHRE), 'javelins')})
COR = [N(i + 2, armour=None, ihat=['scarf', 'turban', 'scarf', 'cap'][i % 4], hatc=[CRIM, WHT, AZ, CRIM][i % 4], look=[(WHT, CRIM), (AZ, CREAM), (CRIM, WHT), (WHT, AZ)][i % 4],
         pants=[AZ, CRIM, WHT, CREAM][i % 4], beard=(i % 2 == 0)) for i in range(5)]
add_unit('tow-ara-corsairs', COR, [('', 'sword', False), ('-shield', 'sword', True), ('-paired', 'paired', False), ('-ranged', 'javelins', False)],
         commands=cmd(1, 'sword', ihat='scarf', look=(WHT, CRIM)))
SLV = [N(i, armour=None, ihat=['cap', 'keffiyeh', 'none', 'cap'][i % 4], slim=0.9, look=[(SAND, UMBER), (UMBER, SAND), (CREAM, UMBER), (SAND, SAND)][i % 4],
         hatc=[SAND, UMBER, CREAM, SAND][i % 4], pants=[UMBER, SAND, UMBER, CREAM][i % 4], skin=SKINS[(i + 2) % 6]) for i in range(5)]
add_unit('tow-ara-slave-levies', SLV, KITS_W)
SIL_ = pal('#3a3a46', '#16161e', '#6a6a7c')
SIL = [N(i, armour='light', ihat='veil', slim=1.04, look=[(SIL_, SILK), (SIL_, GOLD), (SIL_, SILK), (SIL_, GOLD)][i % 4], hatc=[SIL_, SIL_, WHT, SIL_][i % 4],
         skin=SK4, pants=SIL_) for i in range(4)]
add_unit('tow-ara-silent-guard', SIL, [('', 'spear', True), ('-spear-shield', 'spear', True), ('-spear', 'spear', False), ('-shield', 'sword', True)],
         commands=cmd(0, 'spear', armour='light', ihat='veil', slim=1.04, look=(SIL_, GOLD), skin=SK4, hatc=SIL_, pants=SIL_))

# ---------------------------------------------------------------- SPECIAL foot
PGC = pal('#a8b0bc', '#5a6270', '#d8dee8')
PAL = [N(i, armour='medium', ihat=['helm', 'saracen', 'helm', 'saracen'][i % 4], slim=1.1, look=[(AZ, GOLD), (CRIM, GOLD), (AZ, GOLD), (EMER, GOLD)][i % 4], beard=(i % 2 == 0),
        hatc=[WHT, CREAM, WHT, CRIM][i % 4]) for i in range(4)]
add_unit('tow-ara-palace-guard', PAL, [('', 'great', False), ('-great', 'great', False)],
         commands=cmd(0, 'great', armour='medium', ihat='helm', slim=1.1, look=(AZ, GOLD), beard=True))
JAN = [N(i, armour=[None, 'light'][i % 2], ihat='bork', look=[(AZ, GOLD), (AZ, CRIM), (AZ, GOLD), (AZ, CRIM)][i % 4], hatc=WHT, pants=AZ) for i in range(5)]
add_unit('tow-ara-janissaries', JAN, [('', 'sword', False), ('-shield', 'sword', True), ('-halberd', 'halberd', False), ('-ranged', 'handgun', False)],
         commands=cmd(0, 'handgun', ihat='bork', look=(AZ, GOLD), hatc=WHT, pants=AZ))
BLD = [N(i + 1, armour=None, ihat='veil', slim=0.88, hair='black', skin=[SK3, SK1, SK3, SK2][i % 4], hatc=[PURP, CRIM, AZ, EMER][i % 4], look=[(PURP, GOLD), (CRIM, GOLD), (AZ, GOLD), (EMER, GOLD)][i % 4],
         pants=[PURP, CRIM, AZ, EMER][i % 4]) for i in range(5)]
add_unit('tow-ara-bladedancers', BLD, [('', 'paired', False), ('-paired', 'paired', False)],
         commands={'champion': (N(2, ihat='veil', slim=0.88, hatc=GOLD, skin=SK3, look=(PURP, GOLD), pants=PURP), 'paired'),
                   'standard': (N(3, ihat='veil', slim=0.88, hatc=CRIM, skin=SK1, look=(CRIM, GOLD), pants=CRIM, sash=CRIM), 'paired'),
                   'musician': (N(4, ihat='veil', slim=0.88, hatc=AZ, skin=SK3, look=(AZ, GOLD), pants=AZ), 'paired')})
DER = [N(i, armour=None, ihat='sikke', robe=True, slim=1.0, look=[(WHT, EMER), (WHT, AZ), (WHT, CRIM), (WHT, EMER)][i % 4], beard=(i % 2 == 0), skin=SKINS[i % 6]) for i in range(4)]
add_unit('tow-ara-whirling-dervishes', DER, [('', 'paired', False), ('-paired', 'paired', False)],
         commands={'champion': (N(1, ihat='sikke', robe=True, look=(WHT, GOLD), beard=True, hair='grey'), 'paired')})


def naphtha(B, siphon=False):
    def draw():
        a = Art(); a.shadow()
        B.back(a)
        if siphon:   # a clay tank on the back, a nozzle held out front
            a.blob(ell(200, 150, 50, 36, 14), UMBER['b'], UMBER['d'], UMBER['l'], ink=4)
        B.body(a)
        if siphon:
            limb3(a, B, (134, 194), (98, 244), (112, 300))
            a.tube([(112, 300), (140, 340)], 16, BRONZ['b'], BRONZ['d'], BRONZ['l'])
            a.blob([(128, 340), (152, 340), (170, 392, 1), (110, 392, 1)], '#ff9a2a', '#c4400a', '#ffe070', sharp=False, ink=2)
            fist(a, (112, 300), B.fr, B.hand, (0, 1))
            limb3(a, B, (266, 194), (292, 248), (238, 292), gaunt=False)
            a.line([(238, 292), (170, 340)], 6, '#c8b080')
            fist(a, (238, 292), B.fr, B.hand, (0, 1))
        else:   # a clay naphtha pot raised with a burning wick, another at the belt
            limb3(a, B, (266, 194), (296, 150), (276, 104))
            a.blob(ell(276, 88, 22, 22, 12), UMBER['b'], UMBER['d'], UMBER['l'], ink=4)
            a.blob([(266, 70), (276, 22, 1), (288, 70)], '#ff9a2a', '#c4400a', '#ffe070', ink=2)
            fist(a, (276, 104), B.fr, B.hand, (0, -1))
            limb3(a, B, (134, 194), (96, 240), (112, 290))
            a.blob(ell(112, 306, 18, 18, 12), UMBER['b'], UMBER['d'], UMBER['l'], ink=4)
            fist(a, (112, 290), B.fr, B.hand, (0, 1))
        B.top(a)
        return a
    return draw


NAF = [N(i + 2, armour=None, ihat=['keffiyeh', 'turban', 'keffiyeh', 'cap'][i % 4], hatc=[OCHRE, CRIM, OCHRE, SAND][i % 4], look=[(OCHRE, UMBER), (CRIM, UMBER), (OCHRE, SAND), (UMBER, CRIM)][i % 4],
         pants=UMBER) for i in range(4)]
SHEET.add('tow-ara-naffatun', naphtha(NAF[0]), B20)
SHEET.add('tow-ara-naffatun-siphon', naphtha(NAF[0], True), B20)
for i, L in enumerate(NAF[1:], 1):
    SHEET.add(f'tow-ara-naffatun#v{i}', naphtha(L), B20)
    SHEET.add(f'tow-ara-naffatun-siphon#v{i}', naphtha(L, True), B20)
NOM = [N(i, armour=None, ihat='keffiyeh', slim=0.94, look=[(SAND, UMBER), (UMBER, OCHRE), (SAND, AZ), (OCHRE, UMBER)][i % 4], hatc=[WHT, SAND, AZ, CREAM][i % 4], pants=SAND, skin=[SK1, SK2, SK4, SK2][i % 4]) for i in range(4)]
add_unit('tow-ara-nomad-scouts', NOM, [('', 'handgun', False), ('-ranged', 'handgun', False)],
         commands={'champion': (N(3, ihat='keffiyeh', slim=0.94, hatc=CRIM, look=(UMBER, OCHRE), skin=SK2), 'handgun')})

# ---------------------------------------------------------------- CHARACTERS on foot
KITS5 = [('', 'sword'), ('-shield', 'sword'), ('-paired', 'paired'), ('-spear', 'spear'), ('-great', 'great'), ('-halberd', 'halberd'), ('-ranged', 'longbow')]
EMIR = N(0, armour='medium', ihat='crown', look=(AZ, GOLD), hatc=AZ, cloak=AZ, beard=True, slim=1.06, plate=MAIL, skin=SK2)
SHEIK = N(1, armour='light', ihat='keffiyeh', look=(EMER, GOLD), hatc=WHT, cloak=EMER, beard=True, skin=SK1)
for suf, w in KITS5:
    SHEET.add('tow-ara-emir' + suf, kfigure(EMIR, w, suf.endswith('shield')), B20)
    SHEET.add('tow-ara-sheikh' + suf, kfigure(SHEIK, w, suf.endswith('shield')), B20)
SHEET.add('tow-ara-sheikh-standard', kfigure(N(2, armour='light', ihat='keffiyeh', look=(EMER, GOLD), hatc=WHT, sash=EMER, beard=True), 'sword', False, 'standard'), B20)
MAG = N(4, armour=None, ihat='bigturban', robe=True, look=(PURP, GOLD), hatc=PURP, cloak=PURP, beard=True, hair='grey', skin=SK2)
SAH = N(5, armour=None, ihat='bigturban', robe=True, look=(AZ, GOLD), hatc=AZ, cloak=AZ, beard=False, skin=SK3)
SHEET.add('tow-ara-magus', kfigure(MAG, 'staff'), B20)
SHEET.add('tow-ara-sahir', kfigure(SAH, 'staff'), B20)
CLE = N(0, armour=None, ihat='keffiyeh', robe=True, look=(WHT, EMER), hatc=WHT, cloak=WHT, beard=True, hair='grey', skin=SK1)
SHEET.add('tow-ara-cleric-of-the-one', kfigure(CLE, 'staff'), B20)
SHEET.add('tow-ara-cleric-of-the-one-hand', kfigure(CLE, 'sword'), B20)
HAS_ = pal('#4a2a3a', '#20101a', '#7a5a6a')
HAS = N(2, armour=None, ihat='hood', look=(HAS_, CRIM), hatc=HAS_, slim=0.92, skin=SK3, pants=HAS_)
SHEET.add('tow-ara-hashishin', kfigure(HAS, 'throw'), B20)
SHEET.add('tow-ara-hashishin-hand', kfigure(HAS, 'sword'), B20)
SHEET.add('tow-ara-hashishin-paired', kfigure(HAS, 'paired'), B20)
# named characters
SAL = N(1, armour='medium', ihat='saracen', look=(EMER, GOLD), hatc=WHT, cloak=WHT, beard=True, slim=1.06, plate=pal('#b8c0cc', '#6a7280', '#e8eef8'), skin=SK1)
SHEET.add('tow-ara-salah-ad-din', kfigure(SAL, 'sword', True), B20)
MEH = N(0, armour='medium', ihat='bork', look=(AZ, GOLD), hatc=WHT, beard=True, slim=1.06, plate=MAIL, pants=AZ, skin=SK2)
SHEET.add('tow-ara-mehmed-agha', kfigure(MEH, 'handgun'), B20)
SIN = N(3, armour=None, ihat='scarf', look=(WHT, AZ), hatc=CRIM, beard=True, cloak=AZ, pants=AZ, skin=SK2)
SHEET.add('tow-ara-sindabad', kfigure(SIN, 'paired'), B20)
JAF = N(4, armour=None, ihat='crown', robe=True, look=(PURP, GOLD), hatc=PURP, cloak=BLACKC, beard=True, hair='grey', skin=SK2)
SHEET.add('tow-ara-sultan-jaffar', kfigure(JAF, 'staff'), B20)
GOL_ = pal('#e8c040', '#8a6a10', '#fff0a0')
GOM = N(0, armour=None, ihat='bigturban', robe=True, look=(GOL_, GOLD), hatc=GOL_, cloak=GOL_, beard=True, hair='grey', skin=SK3)
SHEET.add('tow-ara-the-golden-magus', kfigure(GOM, 'staff'), B20)
ALH = N(3, armour=None, ihat='keffiyeh', robe=True, look=(pal('#6a6a60', '#34342e', '#9a9a8c'), SAND), hatc=pal('#6a6a60', '#34342e', '#9a9a8c'), beard=True, hair='grey', skin=SK3, slim=0.94)
SHEET.add('tow-ara-abdul-alhazred', kfigure(ALH, 'staff'), B20)
MAL = N(5, armour='light', ihat='hood', look=(pal('#3a4a3a', '#1a241a', '#6a7a6a'), OCHRE), hatc=pal('#3a4a3a', '#1a241a', '#6a7a6a'), slim=0.94, skin=SK4, pants=NIGHT)
SHEET.add('tow-ara-malik-ibn-laahad', kfigure(MAL, 'throw'), B20)
KAS = N(2, armour=None, ihat='scarf', look=(PURP, OCHRE), hatc=OCHRE, slim=0.86, skin=SK3, pants=PURP)
SHEET.add('tow-ara-kassim', kfigure(KAS, 'paired'), B20)
CRW = N(2, armour=None, ihat='keffiyeh', look=(UMBER, SAND), hatc=SAND)
SHEET.add('tow-ara-crew', kfigure(CRW, 'sword'), B20)
SHEET.add('tow-ara-drummer', kfigure(N(1, armour='light', ihat='turban'), 'sword', False, 'musician'), B20)


# ---------------------------------------------------------------- MOUNTED (25 x 50 mm bases): steeds, camels
def add_big(key, fn, base, ov, vs=()):
    BIGS.add(key, fn, base, ov, canvas(base, ov))
    for j, v in enumerate(vs, 1):
        BIGS.add(f'{key}#v{j}', v, base, ov, canvas(base, ov))


def cav(base_key, kind, kits, mk_look, n=4, cmdkit='sword'):
    for suf, w, sh in kits:
        add_big(base_key + suf, mounted(w, None, 0, kind, mk_look(0), sh), HB, 1.6, [mounted(w, None, i, kind, mk_look(i), sh) for i in range(1, n)])
    add_big(base_key + '-champion', mounted(cmdkit, 'champion', 1, kind, mk_look(5)), HB, 1.6)
    add_big(base_key + '-standard', mounted(cmdkit, 'standard', 2, kind, mk_look(6)), HB, 1.6)
    add_big(base_key + '-musician', mounted(cmdkit, 'musician', 3, kind, mk_look(7)), HB, 1.6)


def dr(i):
    return N(i, armour=None, ihat=['keffiyeh', 'turban', 'keffiyeh', 'keffiyeh'][i % 4], slim=0.94, look=[(SAND, AZ), (WHT, EMER), (OCHRE, UMBER), (AZ, CREAM)][i % 4], hatc=[WHT, CREAM, SAND, WHT][i % 4])


def dl(i):
    return N(i + 1, armour='light', ihat=['keffiyeh', 'turban', 'cap', 'turban'][i % 4])


def sp(i):
    return N(i + 2, armour='light', ihat=['turban', 'helm', 'turban', 'saracen'][i % 4], look=[(AZ, GOLD), (CRIM, GOLD), (EMER, GOLD), (PURP, GOLD)][i % 4])


def mk(i):
    return N(i + 3, armour='medium', ihat=['saracen', 'helm', 'saracen', 'helm'][i % 4], look=[(CRIM, GOLD), (AZ, GOLD), (EMER, GOLD), (PURP, GOLD)][i % 4], beard=(i % 2 == 0))


SHL = [('', 'sword', False), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-ranged', 'longbow', False), ('-ranged-shield', 'longbow', True)]
cav('tow-ara-sipahis', 'horse', SHL, sp)
cav('tow-ara-desert-riders', 'horse', SHL, dr)
cav('tow-ara-camel-riders', 'camel', SHL, dl)
cav('tow-ara-mamelukes', 'horse', [('', 'spear', True), ('-spear-shield', 'spear', True), ('-ranged-shield', 'longbow', True), ('-shield', 'sword', True)], mk)
# character mounts
add_big('tow-ara-steed-champion', mounted('sword', 'champion', 1, 'horse', EMIR), HB, 1.6)
add_big('tow-ara-camel-champion', mounted('sword', 'champion', 0, 'camel', EMIR), HB, 1.6)
add_big('tow-ara-salah-ad-din-mounted', mounted('sword', 'champion', 2, 'horse', SAL, True), HB, 1.6)

LAYM = pal('#e0e4ec', '#8a90a0', '#ffffff')


def layla():
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 92, 330)
        h = fresh(400, 800, a)
        horse(h, LAYM, pal('#f4f4fa', '#a8aab8', '#ffffff'), cloth=None, chanfron=None)
        embed(a, h, 200, 60, 200, 60, 1.0)
        a.blob([(138, 290), (262, 290), (266, 440), (134, 440)], PURP['b'], PURP['d'], PURP['l'], sharp=True, ink=4)
        a.line([(138, 420), (262, 420)], 6, GOLD['b'])
        B = N(2, armour=None, ihat='veil', slim=0.9, look=(PURP, GOLD), hatc=PURP, skin=SK3, pants=PURP)
        rider_on(a, B, 'sword', 'champion', cy=350)
        return a
    return draw


add_big('tow-ara-layla-bint-suraya', layla(), HB, 1.6)


# ---------------------------------------------------------------- flying carpets (40 x 40 mm) and pegasi
def carpet(a, cx, cy, w, h, c1, c2):
    """a woven carpet, fringed at both ends, a medallion and a border"""
    for s in (-1, 1):
        for k in range(-5, 6):
            x = cx + k * (w * 0.17)
            a.line([(x, cy + s * h / 2), (x + 3, cy + s * (h / 2 + 34))], 5, GOLD['b'])
    a.blob([(cx - w / 2, cy - h / 2), (cx + w / 2, cy - h / 2), (cx + w / 2, cy + h / 2), (cx - w / 2, cy + h / 2)], GOLD['b'], GOLD['d'], GOLD['l'], sharp=True, ink=4)
    a.blob([(cx - w / 2 + 14, cy - h / 2 + 14), (cx + w / 2 - 14, cy - h / 2 + 14), (cx + w / 2 - 14, cy + h / 2 - 14), (cx - w / 2 + 14, cy + h / 2 - 14)], c1['b'], c1['d'], c1['l'], sharp=True, ink=3)
    a.blob([(cx, cy - h / 2 + 34), (cx + w / 2 - 36, cy), (cx, cy + h / 2 - 34), (cx - w / 2 + 36, cy)], c2['b'], c2['d'], c2['l'], sharp=True, ink=3)
    a.dot(cx, cy, 14, GOLD['b'], ink=3)
    for s in (-1, 1):
        a.dot(cx + s * (w / 2 - 26), cy - h / 2 + 26, 7, c2['l'], ink=2)
        a.dot(cx + s * (w / 2 - 26), cy + h / 2 - 26, 7, c2['l'], ink=2)


def carpet_unit(riders, c1=AZ, c2=CRIM, weapon='longbow', role=None, look0=0, lord=None):
    def draw():
        a = Big(520, 520)
        a.shadow(260, 260, 190, 190)
        carpet(a, 260, 270, 300, 300, c1, c2)
        if lord is not None:
            rider_big(a, lord, weapon, 260, 290, 0.78, role)
        else:
            for j in range(riders):
                x = 260 + (j - (riders - 1) / 2) * 120
                rider_big(a, N(look0 + j, armour=None, ihat=['keffiyeh', 'turban', 'cap'][j % 3], slim=0.9), weapon, x, 280, 0.62)
        return a
    return draw


add_big('tow-ara-flying-carpet-riders', carpet_unit(2), (40, 40), 1.3, [carpet_unit(2, c1, c2, look0=i) for i, (c1, c2) in ((1, (EMER, GOLD)), (2, (PURP, CRIM)), (3, (CRIM, AZ)))])
add_big('tow-ara-flying-carpet-riders-ranged', carpet_unit(2), (40, 40), 1.3)
add_big('tow-ara-carpet-champion', carpet_unit(1, lord=EMIR, weapon='sword', role='champion'), (40, 40), 1.3)
add_big('tow-ara-carpet-magus', carpet_unit(1, lord=MAG, weapon='staff', c1=PURP, c2=GOLD), (40, 40), 1.3)

WING_W = pal('#f2f0f8', '#a8a4bc', '#ffffff')
PEG = pal('#f4f2f8', '#aaa8bc', '#ffffff')


def pegasus_art(a, coat=PEG):
    h = fresh(400, 800, a)
    horse(h, coat, pal('#e8d8f4', '#9a88b4', '#ffffff'), cloth=None, chanfron=GOLD)
    wings(h, 200, 440, WING_W, small=True)
    return h


def pegasus(weapon='spear', role=None, look=None, shield=True, i=0):
    def draw():
        a = Big(640, 960)
        a.shadow(320, 440, 200, 340)
        embed(a, pegasus_art(a), 320, 0, 200, 0, 1.0)
        c = JEWEL[i % 6]
        a.blob([(258, 290), (382, 290), (386, 440), (254, 440)], c['b'], c['d'], c['l'], sharp=True, ink=4)
        a.line([(258, 420), (382, 420)], 6, GOLD['b'])
        look.nolegs = True
        f = kfigure(look, weapon, shield, role)()
        look.nolegs = False
        embed(a, f, 320, 350, 200, 220, 0.74, drop_shadow=True)
        if weapon == 'spear':
            a.tube([(238, 270), (216, 690)], 9, WOOD['b'], WOOD['d'], WOOD['l'])
            a.blob([(208, 678), (216, 722, 1), (224, 678)], STEEL['b'], STEEL['d'], STEEL['l'], sharp=True, ink=3)
        return a
    return draw


def pgl(i):
    return N(i + 3, armour='medium', ihat=['helm', 'saracen', 'helm', 'saracen'][i % 4], look=[(WHT, AZ), (WHT, GOLD), (AZ, GOLD), (WHT, CRIM)][i % 4], beard=(i % 2 == 0), plate=pal('#c8d0dc', '#6a7280', '#f0f4fa'))


for suf, w, sh in [('', 'spear', True), ('-spear-shield', 'spear', True), ('-ranged-shield', 'longbow', True), ('-shield', 'sword', True)]:
    add_big('tow-ara-pegasus-guard' + suf, pegasus(w, None, pgl(0), sh), (40, 60), 1.6, [pegasus(w, None, pgl(i), sh, i) for i in range(1, 4)])
add_big('tow-ara-pegasus-guard-champion', pegasus('spear', 'champion', pgl(5), False, 1), (40, 60), 1.6)
add_big('tow-ara-pegasus-guard-standard', pegasus('spear', 'standard', pgl(6), False, 2), (40, 60), 1.6)
add_big('tow-ara-pegasus-guard-musician', pegasus('spear', 'musician', pgl(7), False, 3), (40, 60), 1.6)
add_big('tow-ara-pegasus-champion', pegasus('spear', 'champion', EMIR, True), (40, 60), 1.6)

# ---------------------------------------------------------------- genies (40 x 40 mm)
DAO = pal('#9a6a42', '#5a3a1e', '#c89a6e')
MARID = pal('#3a7ac8', '#183e7a', '#7ab4f0')
DJINN = pal('#c8d4e4', '#7a8aa4', '#f4f8ff')
EFREET = pal('#d8402a', '#7a1a0c', '#ff8a5a')


def genie(skin, trail, kind):
    def draw():
        a = Big(520, 520)
        cx = 260
        a.shadow(cx, 280, 150, 190)
        # the smoke tail swirling away behind
        a.tube([(cx, 250), (cx - 60, 170), (cx + 30, 130), (cx - 10, 90)], 100, trail['b'], trail['d'], trail['l'], smoothc=True)
        a.tube([(cx, 250), (cx + 70, 180), (cx + 10, 130)], 50, trail['l'], trail['d'], None, smoothc=True)
        if kind == 'efreet':
            for k, x in enumerate((-70, -20, 30, 80)):
                a.blob([(cx + x - 18, 130), (cx + x, 70 - 20 * (k % 2), 1), (cx + x + 18, 130)], '#ffb030', '#d05010', '#ffe880', ink=2)
        # broad bare chest, gold armlets
        a.blob(ell(cx, 280, 110, 82, 18), skin['b'], skin['d'], skin['l'])
        for s in (-1, 1):
            a.blob(ell(cx + s * 118, 262, 42, 36, 12), skin['b'], skin['d'], skin['l'])
        a.blob([(cx - 100, 320), (cx + 100, 320), (cx + 70, 350), (cx - 70, 350)], GOLD['b'], GOLD['d'], GOLD['l'], ink=3)   # a gold sash
        # arms: one swings a scimitar, one holds an item (kind-dependent)
        limb(a, (cx - 118, 262), (cx - 138, 380), 54, 40, skin)
        limb(a, (cx + 118, 262), (cx + 148, 372), 54, 40, skin)
        for s in (-1, 1):
            a.blob(ell(cx + s * 126, 300, 30, 12, 10), GOLD['b'], GOLD['d'], GOLD['l'], ink=3)
        if kind == 'dao':   # a great stone club
            a.tube([(cx - 138, 380), (cx - 150, 470)], 46, '#7a7a82', '#44444a', '#a8a8b0')
        elif kind == 'marid':   # a trident of water
            a.tube([(cx - 138, 330), (cx - 150, 500)], 10, GOLD['b'], GOLD['d'], GOLD['l'])
            for dx in (-22, 0, 22):
                a.blob([(cx - 150 + dx - 6, 490), (cx - 150 + dx, 518, 1), (cx - 150 + dx + 6, 490)], METAL['b'], METAL['d'], METAL['l'], sharp=True, ink=2)
        else:
            sword(a, (cx - 138, 380), unit((-0.1, 1)), 120, METAL, curved=0.3, guard=GOLD, w=12)
        fist(a, (cx - 138, 380), 22, skin, (0, 1)); fist(a, (cx + 148, 372), 22, skin, (0, 1))
        if kind == 'djinn':   # a whirl of wind round the fist
            a.line([(cx + 120, 380), (cx + 190, 400), (cx + 160, 450)], 8, '#ffffff', smoothc=True)
        else:
            sword(a, (cx + 148, 372), unit((0.1, 1)), 110, METAL, curved=-0.3, guard=GOLD, w=11)
        # head: bald with a topknot, big moustache, gold earrings
        a.blob(ell(cx, 232, 46, 44, 14), skin['b'], skin['d'], skin['l'])
        a.blob(ell(cx, 192, 14, 18, 10), '#101010', '#000', None, ink=2)
        for s in (-1, 1):
            a.dot(cx + s * 17, 250, 4, '#ffffff', ink=2); a.dot(cx + s * 17, 251, 2, INK)
            a.dot(cx + s * 46, 244, 6, GOLD['b'], ink=2)
        a.blob([(cx - 30, 266), (cx, 262), (cx + 30, 266), (cx + 24, 280), (cx, 272), (cx - 24, 280)], '#101010', '#000', None, ink=2)
        if kind == 'efreet':
            for s in (-1, 1):
                a.blob([(cx + s * 26, 202), (cx + s * 48, 164), (cx + s * 36, 150, 1), (cx + s * 18, 196)], BONE['b'], BONE['d'], BONE['l'], sharp=True, ink=2)
        return a
    return draw


for k, s, t in (('dao', DAO, pal('#8a6a4a', '#4a3a28', '#b89a72')), ('marid', MARID, pal('#5a9ae0', '#24508a', '#a8d0ff')), ('djinn', DJINN, pal('#e8eef8', '#9aa8c0', '#ffffff')),
                ('efreet', EFREET, pal('#e0502a', '#8a200c', '#ff9a5a'))):
    add_big('tow-ara-genie-' + k, genie(s, t, k), (40, 40), 1.3)
add_big('tow-ara-khar-mel', genie(pal('#6a4aa8', '#321e64', '#a888e0'), pal('#8a6ac8', '#4a2a88', '#c8b0f4'), 'djinn'), (40, 40), 1.3)

# ---------------------------------------------------------------- elephants (reused from Ind)
def arab_crew(i, w):
    return N(i + 1, armour='light', ihat=['keffiyeh', 'turban', 'keffiyeh', 'cap'][i % 4], look=[(AZ, GOLD), (EMER, GOLD), (CRIM, GOLD), (PURP, GOLD)][i % 4])


I.crew_man = arab_crew   # the Ind elephant takes its crew by name at call time
add_big('tow-ara-war-elephant', I.elephant('war', AZ, GOLD, 0), (50, 75), 1.3, [I.elephant('war', c, GOLD, i) for i, c in ((1, EMER), (2, PURP), (3, CRIM))])
add_big('tow-ara-elephant-emir', I.elephant('royal', AZ, GOLD, 1, lord=EMIR), (50, 75), 1.3)


def thronebearers():
    a = Big(520, 520)
    cx = 260
    a.shadow(cx, 265, 220, 220)
    for s in (-1, 1):
        a.tube([(cx + s * 120, 40), (cx + s * 120, 480)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
    for i, (x, y) in enumerate(((cx - 120, 90), (cx + 120, 90), (cx - 120, 220), (cx + 120, 220), (cx - 120, 350), (cx + 120, 350), (cx - 120, 450), (cx + 120, 450))):
        b = N(i + 1, armour=None, ihat=['keffiyeh', 'turban'][i % 2], hatc=[WHT, CRIM][i % 2], look=[(SAND, AZ), (UMBER, CRIM)][i % 2], slim=0.9, skin=SK4)
        rider_big(a, b, 'sword', x, y, 0.42)
    a.blob([(cx - 100, 90), (cx + 100, 90), (cx + 100, 440), (cx - 100, 440)], GOLD['b'], GOLD['d'], GOLD['l'], sharp=True, ink=4)
    a.blob([(cx - 84, 108), (cx + 84, 108), (cx + 84, 422), (cx - 84, 422)], AZ['b'], AZ['d'], AZ['l'], sharp=True, ink=3)
    a.blob([(cx - 56, 300), (cx + 56, 300), (cx + 56, 410), (cx - 56, 410)], GOLD['l'], GOLD['d'], GOLD['b'], sharp=True, ink=3)
    K = N(0, armour='medium', ihat='crown', look=(AZ, GOLD), hatc=GOLD, cloak=AZ, beard=True, slim=1.06, plate=MAIL, skin=SK2)
    rider_big(a, K, 'sword', cx, 320, 0.72, 'champion')
    return a


add_big('tow-ara-thronebearers', thronebearers, (40, 40), 1.3)

# ---------------------------------------------------------------- MACHINES and the roc
add_big('tow-ara-cannon', M.cannon(metal=BRONZ, wood=pal('#7a4a2a', '#3e220e', '#a87a52'), tyre=IRON, band=GOLD), (50, 75), 1.3)
add_big('tow-ara-monster-bombard', M.bombard(metal=BRONZ, wood=pal('#7a4a2a', '#3e220e', '#a87a52'), hoop=GOLD), (50, 100), 1.3)


def sandglass():
    a = Big(650, 650)
    cx = cy = 325
    a.shadow(cx, cy, 250, 250)
    for k in range(8):   # the brass claw feet round a ring
        t = math.radians(k * 45 + 22)
        a.tube([(cx + 150 * math.cos(t), cy + 150 * math.sin(t)), (cx + 250 * math.cos(t), cy + 250 * math.sin(t))], 40, BRONZ['b'], BRONZ['d'], BRONZ['l'])
    a.blob(ell(cx, cy, 230, 230, 24), BRONZ['b'], BRONZ['d'], BRONZ['l'])
    a.blob(ell(cx, cy, 190, 190, 24), GOLD['b'], GOLD['d'], GOLD['l'], ink=4)
    for k in range(12):
        t = math.radians(k * 30)
        a.line([(cx + 150 * math.cos(t), cy + 150 * math.sin(t)), (cx + 190 * math.cos(t), cy + 190 * math.sin(t))], 6, BRONZ['d'])
    a.blob(ell(cx, cy, 130, 130, 24), pal('#a8d8e0', '#4a8a9a', '#e4faff')['b'], '#4a8a9a', '#e4faff', ink=4)   # the glass, seen from above
    a.blob(ell(cx, cy, 90, 90, 24), '#e8c878', '#a8842c', '#ffe9a8', ink=3)   # the sand
    for k in range(5):   # a swirl of sand
        t = math.radians(k * 72)
        a.line([(cx, cy), (cx + 80 * math.cos(t + 0.8), cy + 80 * math.sin(t + 0.8))], 5, '#a8842c', smoothc=True)
    a.dot(cx, cy, 12, '#7a5a1c', ink=2)
    for s in (-1, 1):   # the two gilded pillars either side of the glass
        a.tube([(cx + s * 170, cy - 120), (cx + s * 170, cy + 120)], 24, GOLD['b'], GOLD['d'], GOLD['l'])
        a.dot(cx + s * 170, cy - 120, 20, CRIM['b'], ink=3)
        a.dot(cx + s * 170, cy + 120, 20, CRIM['b'], ink=3)
    return a


add_big('tow-ara-qamar-sandglass', sandglass, (50, 50), 1.3)

ROCP = pal('#e8dcc0', '#9a8a62', '#fffaea')
ROCW = pal('#c8a068', '#6e4a22', '#ecd09a')


def roc():
    a = Big(900, 1500)
    cx = 450
    a.shadow(cx, 700, 300, 520)
    for s in (-1, 1):   # great wings, feathers fanned from the shoulder
        for k in range(9):
            t = math.radians(-40 + k * 14)
            tip = (cx + s * (290 + 100 * math.cos(t) * (1 + k * 0.03)), 520 + 330 * math.sin(t))
            c = [ROCW, ROCP][k % 2]
            a.tube([(cx + s * 80, 520), (cx + s * 190, 470 + k * 6), tip], 74 - k * 4, c['b'], c['d'], c['l'], smoothc=True)
    for k in range(7):   # the tail fan
        t = math.radians(-36 + k * 12)
        a.tube([(cx, 780), (cx + 220 * math.sin(t) * 0.7, 1000 + 180 * math.cos(t))], 62, [ROCW, ROCP][k % 2]['b'], [ROCW, ROCP][k % 2]['d'], [ROCW, ROCP][k % 2]['l'], smoothc=True)
    for s in (-1, 1):   # talons tucked beneath
        a.tube([(cx + s * 60, 760), (cx + s * 90, 880)], 40, '#c8a840', '#7a6410', '#ecd070')
        for dx in (-26, 0, 26):
            a.blob([(cx + s * 90 + dx - 8, 880), (cx + s * 90 + dx, 930, 1), (cx + s * 90 + dx + 8, 880)], '#2a2018', '#000', None, sharp=True, ink=2)
    a.blob(ell(cx, 600, 120, 220, 18), ROCP['b'], ROCP['d'], ROCP['l'])   # the body
    for y in range(480, 740, 44):   # breast feathers
        a.line([(cx - 90, y), (cx, y + 20), (cx + 90, y)], 6, ROCP['d'], smoothc=True)
    a.tube([(cx, 400), (cx, 330)], 90, ROCP['b'], ROCP['d'], ROCP['l'])
    a.blob(ell(cx, 300, 76, 80, 14), ROCP['b'], ROCP['d'], ROCP['l'])   # the head and its crest
    for k in range(-2, 3):
        a.blob([(cx + k * 22 - 10, 250), (cx + k * 30, 190, 1), (cx + k * 22 + 10, 250)], CRIM['b'], CRIM['d'], CRIM['l'], sharp=True, ink=2)
    a.blob([(cx - 34, 340), (cx + 34, 340), (cx + 20, 400), (cx, 450, 1), (cx - 20, 400)], YELLOW['b'], YELLOW['d'], YELLOW['l'], ink=3)   # the hooked beak
    for s in (-1, 1):
        a.dot(cx + s * 46, 300, 11, '#ffffff', ink=2); a.dot(cx + s * 46, 304, 5, INK)
    return a


add_big('tow-ara-roc', roc, (50, 100), 1.8)

import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('ara', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
