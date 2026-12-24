# DOGS OF WAR (Warhammer Armies Project 9th edition) as TOKENS. Tilean-style mercenary companies on the Estalia figure (tow_redraw_est.Est):
# pikemen in sallets and slashed doublets, crossbowmen, sellswords, duellists in plumed berets, stradiots and freelancer knights on horses,
# the paymaster with his pay chest, gladiators, norse mercenaries, assassins, hireling wizards, the Tilean guns, the Paycart, the Marienburg
# Land Ship and the named mercenaries. Dwarfs, ogres, halflings, orcs, elves and the giant wear the genuine art of their own races (see
# src/view/spriteTables.js 'dogs-of-war').
#
#   python3 tools/art/tow_redraw_dow.py svg ; tools/art/token-svg/shot.sh tools/art/token-dow <h> ; python3 tools/art/tow_redraw.py write dow
#   python3 tools/art/tow_redraw_dow.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-dow-big <h>
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import Art, pal, ell, limb, fist, sword, spear, unit, add, V, perp, torso, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, BONE, IRON
from tow_token_lib import Sheet
from tow_humans import limb3, right_sword, flag
import tow_machines as M
import tow_redraw_ind as I
import tow_redraw_est as ES
from tow_redraw_est import (Est, efigure, ERED, EBLK, EGLD, EBLU, EGRN, EWHT, ETAN, EBRN, EPUR, EGRY, EORG, MORI, GILT, S1, S2, S3, S4, SKINS, HAIRS,
                            LOOKS, STEED, BARD, rider_on, cloth, lance, put_bull, STEEL)
from tow_woc_big import Big, embed, horse, fresh, MANE

B20 = (20, 20)
B25 = (25, 25)
HB = I.HB

SHEET = Sheet(os.path.join(HERE, 'token-dow'))
BIGS = Sheet(os.path.join(HERE, 'token-dow-big'))
DL = [(EGRN, ERED), (EBLU, EGLD), (ERED, EWHT), (EBLK, EGLD), (EBRN, ERED), (EPUR, EGLD)]   # Tilean company colours
DHATS = ('beret', 'kettle', 'hood', 'turban', 'crest', 'nhelm')


class Dow(Est):
    """A Tilean mercenary. Est kinds (doublet / plate / robe / ogre) and Est hats, plus dhat: beret | kettle | hood | turban | crest | nhelm."""

    def __init__(self, main=ERED, second=EGLD, dhat=None, **kw):
        if dhat:
            kw['ehat'] = 'none'
        super().__init__(main, second, **kw)
        self.dhat = dhat

    def top(self, a):
        super().top(a)
        h = self.dhat
        if not h:
            return
        r = 34 * min(1.0, self.slim + 0.1)
        x, y = 200, 186
        c = self.hatc
        if h == 'beret':   # a broad flat beret slumped to one side with a long plume curling forward
            a.blob(ell(x - r * 0.15, y - r * 0.3, r * 1.3, r * 0.98, 16), c['d'], c['d'], c['b'])
            a.blob(ell(x - r * 0.22, y - r * 0.4, r * 0.96, r * 0.7, 14), c['b'], c['d'], c['l'], ink=4)
            a.line([(x - r * 0.85, y - r * 0.1), (x - r * 0.1, y + r * 0.0), (x + r * 0.6, y - r * 0.12)], 5, self.trim['b'])
            pl = self.plume or EWHT
            a.tube([(x + r * 0.2, y - r * 0.8), (x + r * 1.15, y - r * 1.15), (x + r * 1.45, y - r * 0.3)], 15, pl['b'], pl['d'], pl['l'], smoothc=True)
            a.dot(x - r * 0.3, y - r * 0.45, 4.2, GILT['b'], ink=2)
        elif h == 'kettle':   # a steel kettle hat, wide round brim
            a.blob(ell(x, y - r * 0.1, r * 1.45, r * 1.28, 18), MORI['d'], MORI['d'], MORI['b'])
            a.blob(ell(x, y - r * 0.2, r * 0.72, r * 0.66, 14), MORI['b'], MORI['d'], MORI['l'], ink=4)
            a.dot(x, y - r * 0.2, 4, GILT['b'], ink=2)
        elif h == 'hood':   # a dark hood and a mask over the lower face
            a.blob(ell(x, y - r * 0.1, r * 1.02, r * 1.0, 14), c['b'], c['d'], c['l'])
            a.blob(ell(x, y + r * 0.42, r * 0.7, r * 0.42, 12), '#1c1c20', '#0c0c10', None)
            for s in (-1, 1):
                a.dot(x + s * r * 0.28, y + r * 0.3, 3.2, '#e8e0d0')
            a.line([(x - r * 0.7, y - r * 0.05), (x + r * 0.7, y - r * 0.05)], 4, c['d'])
        elif h == 'turban':   # a wound white turban, a jewel and a plume
            a.blob(ell(x, y - r * 0.2, r * 1.12, r * 1.02, 16), EWHT['b'], EWHT['d'], EWHT['l'])
            for dy in (-0.6, -0.2, 0.15):
                a.line([(x - r * 0.9, y + r * dy), (x, y + r * (dy - 0.28)), (x + r * 0.9, y + r * dy)], 4, EWHT['d'])
            a.dot(x, y - r * 0.05, 5, ERED['b'], ink=2)
            a.tube([(x, y - r * 0.5), (x + r * 0.3, y - r * 1.2), (x + r * 0.1, y - r * 1.7)], 12, EGLD['b'], EGLD['d'], EGLD['l'], smoothc=True)
        elif h == 'crest':   # a gladiator's full helm: dome, a red crest front to back, a dark visor
            a.blob(ell(x, y - r * 0.05, r * 1.0, r * 1.0, 16), MORI['b'], MORI['d'], MORI['l'])
            a.line([(x, y - r * 0.95), (x, y + r * 0.4)], 15, ERED['b'])
            a.line([(x - 3, y - r * 0.9), (x - 3, y + r * 0.3)], 4, ERED['l'])
            a.blob([(x - r * 0.62, y + r * 0.25), (x + r * 0.62, y + r * 0.25), (x + r * 0.5, y + r * 0.62), (x - r * 0.5, y + r * 0.62)], '#2a2a30', '#0c0c10', None, sharp=True, ink=3)
            a.line([(x - r * 0.4, y + r * 0.43), (x + r * 0.4, y + r * 0.43)], 3, '#0a0a0c')
        elif h == 'nhelm':   # a round norse helm with bone horns and a fur rim
            a.blob(ell(x, y - r * 0.12, r * 1.0, r * 0.96, 16), MORI['b'], MORI['d'], MORI['l'])
            a.line([(x - r * 0.8, y + r * 0.0), (x, y + r * 0.15), (x + r * 0.8, y + r * 0.0)], 9, EBRN['b'])
            for s in (-1, 1):
                a.tube([(x + s * r * 0.85, y - r * 0.2), (x + s * r * 1.3, y - r * 0.55), (x + s * r * 1.2, y - r * 1.05)], 12, BONE['b'], BONE['d'], BONE['l'], smoothc=True)


def D(i=0, **kw):
    m, s = kw.pop('look', None) or DL[i % len(DL)]
    kw.setdefault('hair', HAIRS[i % len(HAIRS)])
    kw.setdefault('skin', SKINS[i % 6])
    kw.setdefault('beard', i % 3 != 1)
    kw.setdefault('ruffed', False)
    if kw.get('dhat'):
        kw.setdefault('hatc', m)
    return Dow(m, s, **kw)


def add_unit(base, looks, kits, b=B20, commands=None):
    """kits: (suffix, weapon, shield, small). The first look is the main picture; the rest are the mix."""
    for suf, w, sh, sm in kits:
        k = base + suf
        SHEET.add(k, efigure(looks[0], w, sh, None, sm), b)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', efigure(L, w, sh, None, sm), b)
    for role, (look, w, sh, sm) in (commands or {}).items():
        SHEET.add(f'{base}-{role}', efigure(look, w, sh, role, sm), b)


def cmd(i, weapon='sword', sh=False, sm=False, std=True, mus=True, champ=None, **kw):
    ck = {'kind': 'plate', **kw, **(champ or {})}
    if not ck.get('dhat') and 'ehat' not in ck:
        ck['ehat'] = 'burg'
    out = {'champion': (D(i, **ck), weapon if weapon != 'pike' else 'sword', sh, sm)}
    if std:
        out['standard'] = (D(i + 1, **kw), weapon, sh, sm)
    if mus:
        out['musician'] = (D(i + 2, **kw), weapon, sh, sm)
    return out


T_ = lambda sfx, w, sh=False, sm=False: (sfx, w, sh, sm)
PL = [EWHT, ERED, EGLD, None]

# ---------------------------------------------------------------- the paymaster: the pay chest carried in the left arm
def chestfig(B, weapon='sword'):
    def draw():
        a = Art(); a.shadow()
        B.back(a); B.body(a)
        right_sword(a, B, 96)
        limb3(a, B, (266, 194), (302, 244), (284, 300))
        a.blob([(238, 292), (338, 292), (338, 372), (238, 372)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=4)
        a.blob([(238, 292), (338, 292), (330, 312), (246, 312)], WOOD['l'], WOOD['d'], None, sharp=True, ink=3)
        for x in (252, 324):
            a.line([(x, 294), (x, 370)], 6, GILT['b'])
        a.line([(238, 332), (338, 332)], 6, GILT['b'])
        a.dot(288, 332, 7, GILT['l'], ink=2)
        for (cx, cy) in ((262, 288), (294, 284), (320, 290), (280, 296)):
            a.dot(cx, cy, 6.5, GILT['b'], ink=2)
        fist(a, (284, 300), B.fr, B.hand, (0, 1))
        B.top(a)
        return a
    return draw


def pay(i, **kw):
    return D(i, kind='doublet', dhat='beret', hatc=EPUR, plume=EGLD, trim=EGLD, look=(EPUR, EGLD), cloak=EBLK, sash=EGLD, hose=EBLK, slim=1.0, ruffed=True, **kw)


PM = pay(0, beard=True, hair='black')
ML = D(3, kind='robe', dhat='turban', look=(EGRN, EGLD), cloak=EGLD, slim=0.96, beard=True, hair='black', skin=S4)
for nm, B in (('paymaster', PM), ('money-lender', ML)):
    SHEET.add(f'tow-dow-{nm}', chestfig(B), B20)
    for suf, w in (('-hand', 'sword'), ('-paired', 'paired'), ('-halberd', 'halberd'), ('-great', 'great'), ('-ranged', 'pistols')):
        SHEET.add(f'tow-dow-{nm}{suf}', efigure(B, w), B20)

# ---------------------------------------------------------------- characters on foot
KC = [('', 'sword'), ('-shield', 'sword'), ('-paired', 'paired'), ('-spear', 'spear'), ('-great', 'great'), ('-halberd', 'halberd'), ('-ranged', 'pistols')]
GEN = D(0, kind='plate', ehat='burg', plume=EWHT, look=(ERED, EGLD), cloak=ERED, sash=EGLD, hose=EBLK, slim=1.0, beard=True, hair='black')
CAP = D(1, kind='plate', dhat='beret', hatc=EBLK, plume=ERED, trim=EGLD, look=(EBLU, EGLD), cloak=EBLU, sash=ERED, hose=EBLK, slim=0.96, beard=True, hair='brown')
for suf, w in KC:
    SHEET.add('tow-dow-general' + suf, efigure(GEN, w, suf.endswith('shield')), B20)
    SHEET.add('tow-dow-captain' + suf, efigure(CAP, w, suf.endswith('shield')), B20)
SHEET.add('tow-dow-general-standard', efigure(D(3, kind='plate', ehat='burg', plume=EWHT, look=(ERED, EGLD), sash=EGLD, hose=EBLK, slim=1.0), 'sword', False, 'standard'), B20)
SHEET.add('tow-dow-captain-standard', efigure(D(2, kind='plate', dhat='beret', hatc=EBLK, look=(EBLU, EGLD), sash=ERED, hose=EBLK, slim=0.96), 'sword', False, 'standard'), B20)
WLD = D(1, kind='robe', ehat='wizard', look=(EPUR, EGLD), cloak=EBLK, ruffed=True, slim=0.94, beard=True, hair='grey')
WIZ = D(4, kind='robe', ehat='wizard', look=(EBLU, EGLD), ruffed=True, slim=0.88, beard=False, hair='brown')
for suf, w in (('', 'staff'), ('-hand', 'sword')):
    SHEET.add('tow-dow-wizard-lord' + suf, efigure(WLD, w), B20)
    SHEET.add('tow-dow-wizard' + suf, efigure(WIZ, w), B20)
ASN = D(2, kind='doublet', dhat='hood', look=(EBLK, EBLK), hatc=EBLK, sash=EBLK, hose=EBLK, slim=0.84, beard=False, cloak=EBLK)
for suf, w in (('', 'knives'), ('-paired', 'knives'), ('-hand', 'sword'), ('-ranged', 'pistols'), ('-throw', 'knives')):
    SHEET.add('tow-dow-assassin' + suf, efigure(ASN, w), B20)

# ---------------------------------------------------------------- CORE and SPECIAL foot
PKL = [(EGRN, ERED), (ERED, EGLD), (EBLU, EGLD), (EBLK, ERED), (EPUR, EGLD)]
PIK = [D(i, kind='doublet', ehat=['sallet', 'morion', 'cabasset', 'sallet', 'morion'][i], look=PKL[i], sash=[ERED, EGLD, ERED, EBLK, EGLD][i], hose=[EGLD, EBLK, ERED, EWHT, EBLK][i]) for i in range(5)]
add_unit('tow-dow-pikemen', PIK, [T_('', 'pike'), T_('-spear', 'pike'), T_('-halberd', 'halberd')], commands=cmd(0, 'pike', kind='doublet', ehat='sallet', look=PKL[0], sash=ERED, hose=EGLD))
CBL = [(EBLU, EGLD), (EGRN, ERED), (ERED, EWHT), (EBRN, EGLD)]
CRB = [D(i + 3, kind='doublet', ehat='cabasset', dhat=['beret', None, 'beret', None][i], plume=PL[i], look=CBL[i], sash=EGLD, hose=EBLK) for i in range(4)]
add_unit('tow-dow-crossbowmen', CRB, [T_('', 'crossbow'), T_('-ranged', 'crossbow'), T_('-hand', 'sword')], commands=cmd(3, 'crossbow', kind='doublet', dhat='beret', look=(EBLU, EGLD), sash=EGLD, hose=EBLK))
SWL = [(ERED, EBLK), (EGRN, EGLD), (EBLK, ERED), (EBRN, EWHT), (EBLU, ERED)]
SW = [D(i + 1, kind='doublet', ehat=['cabasset', 'none', 'morion', 'none', 'cabasset'][i], dhat=['', 'beret', '', 'beret', ''][i] or None, look=SWL[i], sash=[EGLD, ERED, EGLD, EBLK, EGLD][i], hose=[EBLK, EBRN, EGLD, EBLK, ERED][i], plume=PL[i % 4]) for i in range(5)]
add_unit('tow-dow-sellswords', SW, [T_('', 'sword'), T_('-shield', 'sword', True), T_('-spear', 'spear'), T_('-spear-shield', 'spear', True), T_('-paired', 'paired'), T_('-flail', 'flail'),
                                    T_('-halberd', 'halberd'), T_('-great', 'great'), T_('-ranged', 'javelins'), T_('-halberd-shield', 'halberd', True), T_('-great-shield', 'great', True)],
         commands=cmd(1, 'sword', False, kind='doublet', dhat='beret', look=(ERED, EBLK), sash=EGLD, hose=EBLK))
DUL = [D(i + 1, kind='doublet', dhat='beret', hatc=[EBLK, ERED, EBLU, EGRN][i % 4], plume=[EWHT, EGLD, EWHT, ERED][i % 4], trim=EGLD, look=[(EBLK, EGLD), (ERED, EBLK), (EBLU, EWHT), (EGRN, ERED)][i % 4], sash=[ERED, EGLD, ERED, EGLD][i % 4], hose=EBLK, slim=0.88, beard=(i % 2 == 0)) for i in range(4)]
add_unit('tow-dow-duellists', DUL, [T_('', 'rapier'), T_('-hand', 'sword'), T_('-shield', 'sword', True, True), T_('-paired', 'rapier'), T_('-ranged', 'pistols')],
         commands=cmd(1, 'rapier', std=False, mus=False, kind='doublet', dhat='beret', hatc=EBLK, plume=EGLD, look=(EBLK, EGLD), sash=ERED, hose=EBLK, champ={'kind': 'doublet'}))
GBL = [(EBRN, ERED), (EBRN, EGLD), (ETAN, ERED), (EBRN, EBLK)]
GLA = [D(i, kind='ogre', dhat='crest', look=GBL[i % 4], slim=0.98, hose=EBRN, beard=i % 2 == 0, skin=[S4, S2, S4, S1][i % 4]) for i in range(4)]
for g in GLA:
    g.plate = None
    g.gaunt = None
    g.shield_face, g.shield_rim = EBRN, MORI
add_unit('tow-dow-gladiators', GLA, [T_('', 'sword', True, True), T_('-shield', 'sword', True), T_('-paired', 'paired'), T_('-spear', 'spear'), T_('-spear-shield', 'spear', True)],
         commands={'champion': (D(2, kind='ogre', dhat='crest', look=(EBRN, ERED), slim=1.0, hose=EBRN, skin=S4), 'sword', True, True)})
BDL = [D(i + 1, kind='doublet', dhat='kettle', look=[(EBLK, EGLD), (ERED, EBLK), (EBLK, ERED), (EBLU, EGLD)][i % 4], sash=EGLD, hose=[EBLK, ERED, EBLK, EGLD][i % 4], slim=0.98) for i in range(4)]
for b_ in BDL:
    b_.plate = MORI; b_.kind = 'plate'
add_unit('tow-dow-paymasters-bodyguard', BDL, [T_('', 'halberd'), T_('-halberd', 'halberd'), T_('-halberd-shield', 'halberd', True), T_('-shield', 'sword', True), T_('-hand', 'sword')],
         commands=cmd(0, 'halberd', kind='plate', dhat='kettle', look=(EBLK, EGLD), sash=EGLD, hose=EBLK, slim=0.98))
NOR = [D(i, kind='doublet', dhat='nhelm' if i % 2 == 0 else None, ehat='none', look=[(EBLU, EBRN), (EBRN, EGRY), (EGRN, EBRN), (EGRY, EBLU)][i % 4], sash=EBRN, hose=EBRN, slim=1.0, beard=True, hair=['blond', 'brown', 'red', 'blond'][i % 4], cloak=[EBRN, None, EGRY, EBRN][i % 4], skin=[S3, S1, S3, S2][i % 4]) for i in range(4)]
add_unit('tow-dow-norsemen', NOR, [T_('', 'sword', True), T_('-shield', 'sword', True), T_('-paired', 'paired'), T_('-spear', 'spear', True), T_('-spear-shield', 'spear', True), T_('-flail', 'flail'), T_('-great', 'great'), T_('-ranged', 'javelins')],
         commands=cmd(0, 'sword', True, dhat='nhelm', look=(EBLU, EBRN), sash=EBRN, hose=EBRN, cloak=EBRN, beard=True, hair='red', champ={'kind': 'doublet'}))
CRW = D(2, kind='doublet', ehat='cabasset', look=(EBRN, ERED), sash=EGLD, hose=EBLK)
SHEET.add('tow-dow-crew', efigure(CRW, 'sword'), B20)

# ---------------------------------------------------------------- named mercenaries on foot
SHEET.add('tow-dow-mydas-the-mean', efigure(D(3, kind='plate', dhat='turban', look=(EGRN, EGLD), cloak=EGLD, sash=EGLD, hose=EGRN, slim=0.98, beard=True, skin=S4, hair='black'), 'sword', True), B20)
SHEET.add('tow-dow-lorenzo-lupo', efigure(D(1, kind='ogre', ehat='none', look=(EBRN, ERED), slim=1.0, hose=EBLK, beard=False, hair='black', skin=S1), 'sword'), B20)
MRC = D(2, kind='plate', dhat='beret', hatc=EBLU, plume=EWHT, look=(EBLU, EGLD), cloak=EBLU, sash=EGLD, hose=EBLU, slim=0.94, beard=True, hair='brown')
SHEET.add('tow-dow-marco-colombo', efigure(MRC, 'crossbow'), B20)
SHEET.add('tow-dow-marco-colombo-ranged', efigure(MRC, 'crossbow'), B20)
LEO = D(4, kind='robe', dhat='beret', hatc=EPUR, plume=EGLD, look=(EPUR, EGLD), cloak=EBRN, ruffed=True, slim=0.92, beard=True, hair='grey')
SHEET.add('tow-dow-leonardo-da-miragliano', efigure(LEO, 'staff'), B20)
ULL = D(1, kind='ogre', dhat='nhelm', look=(EBRN, EGRY), cloak=EBRN, slim=1.14, hose=EBRN, beard=True, hair='red', skin=S3)
ULL.plate = None
SHEET.add('tow-dow-ulli-and-marquand-ulli', efigure(ULL, 'great'), B20)
MAQ = D(0, kind='doublet', dhat='beret', hatc=EBLK, plume=ERED, trim=EGLD, look=(ERED, EBLK), sash=EBLK, hose=EBLK, slim=0.88, beard=False, hair='black')
SHEET.add('tow-dow-ulli-and-marquand-marquand', efigure(MAQ, 'rapier'), B20)
SHEET.add('tow-dow-nicodemus', efigure(D(5, kind='robe', ehat='cowl', hatc=EBLK, look=(EBLK, EGRY), cloak=EBLK, slim=0.9, beard=False, hair='grey', skin=S3), 'staff'), B20)
SHEET.add('tow-dow-simius-gantt', efigure(D(4, kind='robe', ehat='wizard', look=(ETAN, EBRN), cloak=EBRN, slim=0.86, beard=True, hair='grey', skin=S4), 'staff'), B20)
JOH = D(2, kind='doublet', dhat='hood', hatc=EGRN, look=(EGRN, EBLK), cloak=EBLK, sash=EBLK, hose=EBLK, slim=0.84)
SHEET.add('tow-dow-johann-the-knife', efigure(JOH, 'knives'), B20)
SHEET.add('tow-dow-aenur', efigure(D(5, kind='plate', ehat='bareplume', look=(EWHT, EBLU), cloak=EBLU, sash=EBLU, hose=EWHT, slim=0.84, beard=False, hair='blond', skin=S3), 'sword'), B20)
MCH = D(5, kind='doublet', ehat='bareplume', look=(ERED, EBLK), cloak=ERED, sash=EBLK, hose=EBLK, slim=0.8, beard=False, hair='red', skin=S3)
SHEET.add('tow-dow-marianna-chevaux', efigure(MCH, 'crossbow'), B20)


# ================================================================ BIG sheet
def add_big(key, fn, base, ov, vs=()):
    BIGS.add(key, fn, base, ov, I.canvas(base, ov))
    for j, v in enumerate(vs, 1):
        BIGS.add(f'{key}#v{j}', v, base, ov, I.canvas(base, ov))


def cavalry(base, looks, kits, coat_of=None, barding=None, cmdlook=None, cmdw='sword', lance_on=None, tack=None):
    for suf, w, sh in kits:
        add_big(base + suf, ES.mounted(w, None, 0, looks(0), sh, coat_of(0) if coat_of else None, barding, lance_on, tack=tack), HB, 1.6,
                [ES.mounted(w, None, i, looks(i), sh, coat_of(i) if coat_of else None, barding, lance_on, tack=tack) for i in range(1, 4)])
    for r, i in (('champion', 1), ('standard', 2), ('musician', 3)):
        add_big(f'{base}-{r}', ES.mounted(cmdw, r, i, (cmdlook or looks)(i + 4), False, coat_of(i) if coat_of else None, barding, False, tack=tack), HB, 1.6)


def stradiot(i):
    return D(i + 2, kind='doublet', dhat='beret', hatc=[EGRN, ERED, EBLU, EBRN][i % 4], plume=[EWHT, None, ERED, EGLD][i % 4], slim=0.86,
             look=[(EGRN, ERED), (EBRN, EGLD), (ERED, EWHT), (EBLU, EGLD)][i % 4], sash=ERED, hose=EBRN, beard=(i % 2 == 0), cloak=[None, EBRN, None, None][i % 4])


cavalry('tow-dow-stradiots', stradiot, [('', 'sword', True), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-ranged', 'crossbow', False), ('-ranged-shield', 'crossbow', True)],
        coat_of=lambda i: [STEED[3], STEED[0], STEED[4], STEED[3]][i % 4], tack=(EGRN, ERED))


def freelancer(i):
    return D(i, kind='plate', ehat=['morion', 'burg', 'morion', 'burg'][i % 4], plume=[ERED, None, EWHT, EGLD][i % 4], look=[(EBLU, EGLD), (ERED, EBLK), (EGRN, EGLD), (EBLK, ERED)][i % 4],
             sash=EGLD, hose=[EBLK, EGLD, EBLK, ERED][i % 4], slim=1.0, cloak=[None, EBLU, None, None][i % 4])


BARD2 = pal('#2a4a96', '#14286a', '#6a8cd8')
cavalry('tow-dow-freelancers', freelancer, [('', 'spear', True), ('-spear-shield', 'spear', True), ('-spear', 'spear', False), ('-shield', 'sword', True), ('-great', 'great', False)], barding=BARD2)
CPT = D(1, kind='plate', ehat='burg', plume=EWHT, look=(ERED, EGLD), cloak=ERED, sash=EGLD, hose=ERED, slim=1.0, beard=True)
add_big('tow-dow-warhorse-champion', ES.mounted('sword', 'champion', 1, CPT, True), HB, 1.6)
add_big('tow-dow-warhorse', ES.bare_horse(0), HB, 1.6, [ES.bare_horse(i) for i in (1, 2, 3)])
# named riders
BOR = D(0, kind='plate', ehat='burg', plume=ERED, look=(ERED, EGLD), cloak=ERED, sash=EGLD, hose=ERED, slim=1.06, beard=True, hair='red')
add_big('tow-dow-borgio-the-besieger', ES.mounted('sword', 'champion', 0, BOR, True, STEED[0], BARD), HB, 1.6)
LUC = D(5, kind='doublet', dhat='beret', hatc=EBLK, plume=ERED, trim=EGLD, look=(EBLK, ERED), cloak=EBLK, sash=ERED, hose=EBLK, slim=0.82, beard=False, hair='black', skin=S3)
add_big('tow-dow-lucrezzia-belladonna', ES.mounted('paired', 'champion', 1, LUC, False, STEED[1], None, False, tack=(EBLK, ERED)), HB, 1.6)
LIE = D(3, kind='plate', ehat='burg', plume=EBLK, look=(EBLK, EGLD), cloak=EBLK, sash=EBLK, hose=EBLK, slim=1.04, beard=True, hair='black')
add_big('tow-dow-lietpold-the-black', ES.mounted('spear', None, 1, LIE, True, STEED[1], pal('#2a2a30', '#0e0e12', '#585862'), True), HB, 1.6)
# wings and talons for hireling wizards
add_big('tow-dow-pegasus', ES.pegasus(), (30, 60), 1.6)
add_big('tow-dow-pegasus-champion', ES.pegasus(CPT, 'sword', 'champion', True), (30, 60), 1.6)
add_big('tow-dow-griffon', ES.griffon(), (50, 50), 1.8)
add_big('tow-dow-griffon-champion', ES.griffon(CPT, 'sword'), (50, 50), 1.8)

# ---- guns and machines (crew drawn from tow-dow-crew)
BRZ = pal('#a8783a', '#5a3a10', '#e0b468')
OAK = ES.OAK


def mach(fn, w, h, k, **kw):
    def draw():
        a = Big(w, h)
        embed(a, fn(**kw)(), w / 2, h / 2, 325, 487, k, drop_shadow=True)
        return a
    return draw


add_big('tow-dow-ballista', mach(M.bolt_thrower, 520, 520, 0.52, wood=OAK, metal=pal('#c89a3a', '#6a4a14', '#ecc878')), (40, 40), 1.3)
add_big('tow-dow-scorpion', mach(M.bolt_thrower, 325, 325, 0.33, wood=OAK, metal=IRON), (25, 25), 1.3)
add_big('tow-dow-serpentine', M.cannon(metal=pal('#8a6a3a', '#4a3210', '#c0a066'), wood=OAK, tyre=IRON, band=GILT, length=1.08), (50, 75), 1.3)
add_big('tow-dow-onager', M.stone_thrower(wood=OAK, metal=IRON, runes=False), (50, 75), 1.3)
add_big('tow-dow-ribault', M.organ_gun(9, metal=BRZ, wood=OAK, band=GILT, tyre=IRON), (50, 75), 1.3)


# ---- the Paycart (a wagon drawn by two mules, a banded chest on the bed) and the Paychest carried by its bodyguards
def team(a, cx, ys, coats, k=0.5, dx=70):
    for n, y in enumerate(ys):
        for sg in (-1, 1):
            h = fresh(400, 800, a)
            horse(h, coats[(n + (sg > 0)) % len(coats)], MANE, cloth=None, chanfron=None, tail=False)
            embed(a, h, cx + sg * dx, y, 200, 400, k)


MULE = [pal('#8a7a6a', '#4a4036', '#b8a894'), pal('#6a5a4a', '#342a20', '#9a8670')]


def paycart():
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 250, 590)
    team(a, cx, (1060, 840), MULE)
    a.tube([(cx, 640), (cx, 1000)], 16, WOOD['b'], WOOD['d'], WOOD['l'])
    for sg in (-1, 1):
        for y in (300, 560):
            M.spoked_wheel(a, cx + sg * 236, y, 66, 30, WOOD, IRON, BRASS)
    a.blob([(170, 120), (480, 120), (490, 700), (160, 700)], WOOD['d'], WOOD['d'], WOOD['b'], sharp=True, ink=5)
    a.blob([(186, 136), (464, 136), (472, 684), (178, 684)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=3)
    for y in (200, 270, 340, 410):
        a.line([(186, y), (464, y)], 3, WOOD['d'])
    a.blob([(210, 160), (440, 160), (446, 450), (204, 450)], '#4a3020', '#24160c', '#6e4a30', sharp=True, ink=5)   # the great pay chest
    a.blob([(204, 160), (446, 160), (436, 210), (214, 210)], WOOD['l'], WOOD['d'], None, sharp=True, ink=3)
    for x in (230, 325, 420):
        a.line([(x, 164), (x, 446)], 12, GILT['d'])
    for y in (300, 420):
        a.line([(206, y), (444, y)], 12, GILT['d'])
    a.dot(cx, 300, 16, GILT['l'], ink=3)
    for (x, y) in ((250, 120), (330, 110), (410, 124), (360, 140)):
        a.dot(x, y, 12, GILT['b'], ink=2)
    sh = D(3, kind='robe', dhat='turban', look=(EGRN, EGLD), cloak=EGLD, slim=0.96, beard=True, hair='black', skin=S4)
    rider_on(a, sh, 'sword', None, cx=cx, cy=600, k=0.7)
    return a


add_big('tow-dow-paycart', paycart, (50, 100), 1.3)


def paychest():
    a = Big(520, 520)
    cx = 260
    a.shadow(cx, 260, 220, 200)
    for sg in (-1, 1):
        a.tube([(cx + sg * 90, 40), (cx + sg * 90, 480)], 14, WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob([(150, 150), (370, 150), (370, 370), (150, 370)], '#4a3020', '#24160c', '#6e4a30', sharp=True, ink=5)
    a.blob([(150, 150), (370, 150), (360, 200), (160, 200)], WOOD['l'], WOOD['d'], None, sharp=True, ink=3)
    for x in (180, 260, 340):
        a.line([(x, 154), (x, 366)], 12, GILT['d'])
    a.line([(152, 270), (368, 270)], 12, GILT['d'])
    a.dot(cx, 270, 14, GILT['l'], ink=3)
    for (x, y) in ((220, 160), (290, 156), (260, 176)):
        a.dot(x, y, 11, GILT['b'], ink=2)
    for (x, y) in ((cx - 90, 70), (cx + 90, 70), (cx - 90, 450), (cx + 90, 450)):
        B = BDL[(x + y) % 4]
        B.nolegs = True
        f = efigure(B, 'halberd')()
        B.nolegs = False
        embed(a, f, x, y, 200, 220, 0.5, drop_shadow=True)
    return a


add_big('tow-dow-paychest', paychest, (40, 40), 1.3)


# ---- the Marienburg Land Ship: a hull on six wheels, a furled sail, a chase gun in the bow (50 x 100 mm)
def land_ship():
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 270, 590)
    for sg in (-1, 1):
        for y in (300, 620, 940):
            M.spoked_wheel(a, cx + sg * 250, y, 66, 30, WOOD, IRON, BRASS)
    a.blob([(190, 90), (460, 90), (490, 640), (cx, 1230, 1), (160, 640)], WOOD['d'], WOOD['d'], WOOD['b'], sharp=True, ink=5)
    a.blob([(208, 108), (442, 108), (468, 640), (cx, 1190, 1), (182, 640)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=3)
    for y in range(180, 1100, 56):
        a.line([(210 + max(0, y - 640) * 0.3, y), (440 - max(0, y - 640) * 0.3, y)], 3, WOOD['d'])
    a.line([(208, 108), (442, 108)], 14, GILT['b'])
    for y in (470, 800):   # two masts with furled sails across
        a.tube([(120, y), (530, y)], 22, EWHT['b'], EWHT['d'], EWHT['l'])
        a.line([(130, y - 4), (520, y - 4)], 4, EWHT['l'])
        a.dot(cx, y, 20, WOOD['d'], ink=4)
        a.dot(cx, y, 9, WOOD['l'])
    a.blob([(cx - 60, 140), (cx + 60, 140), (cx + 60, 250), (cx - 60, 250)], ERED['b'], ERED['d'], ERED['l'], sharp=True, ink=3)   # a stern banner
    a.line([(cx - 60, 160), (cx + 60, 160)], 8, GILT['b'])
    embed(a, M.cannon(metal=BRZ, wood=OAK, tyre=IRON, band=GILT, length=0.9)(), cx, 1000, 325, 487, 0.4, drop_shadow=True)
    for (x, y) in ((250, 330), (400, 330), (325, 640), (260, 930), (390, 930)):
        B = D(x, kind='doublet', ehat='cabasset', look=DL[x % 6], sash=EGLD, hose=EBLK)
        B.nolegs = True
        f = efigure(B, 'handgun' if x % 2 else 'sword')()
        B.nolegs = False
        embed(a, f, x, y, 200, 220, 0.55, drop_shadow=True)
    return a


add_big('tow-dow-marienburg-land-ship', land_ship, (50, 100), 1.3)

import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('dow', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
