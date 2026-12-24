# ESTALIA (Warhammer Armies Project 9th edition) as TOKENS. A fantasy-Spain human army on the shared human figure (tow_humans.Human):
# tercio pikemen and arquebusiers in morion helmets, breastplates, white ruffs and red sashes; rodeleros with round shields; diestros in
# plumed hats with rapier and dagger; almogavars in red barretina caps; sisters of fury in red hoods; hidalgos, jinetes (genitors) and
# plate knights on horses; aurochs and fire bulls; mastiffs; falconet, culverin and lombard; the War Altar of Myrmidia.
#
#   python3 tools/art/tow_redraw_est.py svg ; tools/art/token-svg/shot.sh tools/art/token-est <h> ; python3 tools/art/tow_redraw.py write est
#   python3 tools/art/tow_redraw_est.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-est-big <h>
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import Art, pal, ell, limb, fist, haft, sword, spear, unit, add, V, perp, torso, legs, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, BONE, IRON
from tow_token_lib import Sheet
from tow_humans import (Human, WHITE, BLACKC, BLUE, YELLOW, GREENC, PURPLE, STEEL, limb3, left_free, left_shield, right_sword, head, flag, gun, pistols, horn, both_front)
from tow_token_svg4 import belt
import tow_machines as M
import tow_redraw_ind as I
from tow_redraw_emp import figure
from tow_woc_big import Big, embed, horse, fresh, MANE, wings, four_legs, grow

B20 = (20, 20)
B25 = (25, 25)

# ---------------------------------------------------------------- palette
ERED = pal('#b02a30', '#5e1218', '#e4686c')
EBLK = pal('#36343a', '#17161a', '#6a6872')
EGLD = pal('#e6b834', '#8a6410', '#fff0a0')
EBLU = pal('#2a4a96', '#14286a', '#6a8cd8')
EGRN = pal('#3a6a40', '#1c4222', '#72a47c')
EWHT = pal('#f0ece2', '#aaa498', '#ffffff')
ETAN = pal('#b8864a', '#6a4a22', '#e2b87c')
EBRN = pal('#6e4a2c', '#36200e', '#a47a52')
EPUR = pal('#6a3a74', '#361a42', '#a478b0')
EGRY = pal('#8a8c94', '#4a4c54', '#bcbec8')
EORG = pal('#d8702a', '#8a3a0c', '#ffa860')
MORI = pal('#b4bcc4', '#626a74', '#f0f4f8')
GILT = pal('#e6b834', '#8a6410', '#fff0a0')
BOOT = pal('#3a2a1e', '#18100a', '#5e4632')
S1 = pal('#e0b48c', '#a47a56', '#f8d8b4')
S2 = pal('#d4a078', '#966a46', '#ecc29a')
S3 = pal('#e8c4a0', '#b08a62', '#fde4c4')
S4 = pal('#b88458', '#7a5230', '#dcaa7c')
SKINS = [S1, S2, S3, S4, S2, S1]
HAIRS = ['black', 'brown', 'black', 'brown', 'grey', 'black', 'red']
LOOKS = [(ERED, EGLD), (EBLK, EGLD), (ERED, EWHT), (EBLU, EGLD), (EBLK, ERED), (EGRN, EGLD)]

SHEET = Sheet(os.path.join(HERE, 'token-est'))
BIGS = Sheet(os.path.join(HERE, 'token-est-big'))
OWN_HATS = ('morion', 'cabasset', 'montero', 'barretina', 'wide', 'burg', 'cowl', 'coif', 'bareplume', 'mitre2')


def ruff(a, x, y, rx, ry, n=12):
    """a white ruff: a scalloped ring round the neck"""
    pts = []
    for i in range(n * 2):
        t = 2 * math.pi * i / (n * 2)
        r = 1.0 if i % 2 else 0.86
        pts.append((x + math.cos(t) * rx * r, y + math.sin(t) * ry * r, i % 2))
    a.blob(pts, EWHT['b'], EWHT['d'], EWHT['l'])


class Est(Human):
    """An Estalian figure. kind: doublet (slashed doublet, puffed trunk hose) | plate (breastplate over the doublet, tassets) | robe (long robe)
    | ogre (bare-armed brute in a vest). ehat: morion | cabasset | montero | barretina | wide | burg | cowl | coif | bareplume | sallet | wizard | mitre | none.
    sash: the red sash; bando: a bandolier of powder flasks; ruffed: a white ruff; hose: leg colour."""

    def __init__(self, main=ERED, second=EGLD, kind='doublet', hair='black', ehat='morion', skin=S1, slim=0.9, beard=False, cloak=None,
                 sash=None, bando=False, ruffed=True, hose=None, plume=None, hatc=None, trim=None):
        super().__init__(main, second, plate=None, hat=ehat if ehat not in OWN_HATS else 'none', hair=hair, skin=skin, slim=slim, cloak=cloak, robe=False, beard=beard, plume=plume)
        self.kind, self.ehat, self.sashc, self.bando, self.ruffed = kind, ehat, sash, bando, ruffed
        self.hose = hose or second
        self.hatc = hatc or main
        self.trim = trim or second
        self.up = main
        self.fore = main
        self.flag = (main, second)
        if kind in ('plate', 'ogre'):
            self.plate = MORI
            self.gaunt = MORI
        if kind == 'ogre':
            self.up = self.fore = skin
            self.gaunt = None
        self.shield_face, self.shield_rim = main, (GILT if kind == 'plate' else WOOD)

    def body(self, a):
        w = 70 * self.slim
        m, s = self.main, self.second
        if self.kind == 'robe':
            if not self.nolegs:
                a.blob([(200 - w, 200), (200 + w, 200), (200 + w * 1.2, 288), (200, 308), (200 - w * 1.2, 288)], m['b'], m['d'], m['l'])
                a.line([(200, 240), (200, 302)], 4, m['d'])
                a.line([(200 - w * 1.1, 286), (200, 302), (200 + w * 1.1, 286)], 8, s['b'])
            torso(a, 200, 208, w, 54, m)
            a.line([(200 - w * 0.5, 190), (200, 220), (200 + w * 0.5, 190)], 6, s['b'])
            a.line([(200, 220), (200, 262)], 4, s['b'])
            a.dot(200, 236, 9, GILT['b'], ink=2)
            belt(a, 254, w * 0.9, LEATH, GILT)
            return
        if not self.nolegs:
            # trunk hose: a puffed, slashed upper leg over plain hose and boots
            legs(a, (178, 284), (222, 284), self.hose, BOOT, hipL=(184, 240), hipR=(216, 240), w=22 * self.slim)
            for hx in (182, 218):
                a.blob(ell(hx, 250, 25 * self.slim, 24, 12), m['b'], m['d'], m['l'])
                for dx in (-7, 0, 7):
                    a.line([(hx + dx, 236), (hx + dx, 264)], 4, s['b'])
        torso(a, 200, 208, w, 54, m)
        for x in (200 - w * 0.5, 200 - w * 0.17, 200 + w * 0.17, 200 + w * 0.5):
            a.line([(x, 216), (x, 244)], 6 * self.slim, s['b'])
        if self.plate:
            # a peascod breastplate: a central ridge, gilt rivets along the edge
            a.blob([(200 - w * 0.62, 196), (200 + w * 0.62, 196), (200 + w * 0.54, 252), (200, 266, 1), (200 - w * 0.54, 252)], self.plate['b'], self.plate['d'], self.plate['l'])
            a.line([(200, 198), (200, 260)], 4, self.plate['d'])
            a.line([(196, 200), (196, 252)], 2, self.plate['l'])
            for y in (208, 228, 248):
                a.dot(200 - w * 0.5, y, 2.6, GILT['b'])
                a.dot(200 + w * 0.5, y, 2.6, GILT['b'])
            if self.kind == 'plate':   # tassets over the hips
                for sg in (-1, 1):
                    a.blob([(200 + sg * w * 0.1, 254), (200 + sg * w * 0.7, 250), (200 + sg * w * 0.74, 276), (200 + sg * w * 0.2, 282)], self.plate['b'], self.plate['d'], self.plate['l'], sharp=True, ink=3)
        if self.sashc:   # the red sash across the waist, a knot and a hanging end
            sc = self.sashc
            a.blob([(200 - w * 0.9, 244), (200 + w * 0.9, 244), (200 + w * 0.86, 262), (200 - w * 0.86, 262)], sc['b'], sc['d'], sc['l'], sharp=True, ink=3)
            if not self.nolegs:
                a.tube([(236, 258), (246, 292)], 9, sc['b'], sc['d'], sc['l'])
        else:
            belt(a, 252, w * 0.9, LEATH, GILT)
        if self.bando:   # a bandolier of powder flasks across the chest
            a.line([(200 - w * 0.62, 192), (200 + w * 0.62, 252)], 6, LEATH['d'])
            for k in range(7):
                t = k / 6
                a.dot(200 - w * 0.5 + w * 1.0 * t, 198 + 50 * t, 4.2, WOOD['b'], ink=2)

    def shoulders(self, a):
        for s in (-1, 1):
            x = 200 + s * 66 * self.slim
            if self.kind == 'ogre':
                a.blob(ell(x, 188, 28 * self.slim, 24, 12), self.skin['b'], self.skin['d'], self.skin['l'])
            else:
                a.blob(ell(x, 188, 28 * self.slim, 24, 12), self.main['b'], self.main['d'], self.main['l'])
                for dx in (-8, 0, 8):
                    a.line([(x + dx * self.slim, 174), (x + dx * self.slim, 202)], 5, self.second['b'])
            if self.plate:
                a.blob(ell(x + s * 4, 184, 26 * self.slim, 20, 12, s * 15), self.plate['b'], self.plate['d'], self.plate['l'])

    def top(self, a):
        self.shoulders(a)
        r = 34 * min(1.0, self.slim + 0.1)
        x, y = 200, 186
        if self.ruffed and self.kind != 'ogre' and self.ehat not in ('cowl', 'coif'):
            ruff(a, x, y + r * 0.72, r * 1.2, r * 0.74, 10)
        h = self.ehat
        c = self.hatc
        if h == 'cowl':   # a hood over the shoulders
            a.blob(ell(x, y + r * 0.2, r * 1.35, r * 1.2, 16), c['b'], c['d'], c['l'])
        head(a, (x, y), r, self)
        if h == 'morion':   # the morion: a dome, a high comb along the crown, the brim swept up to a point front and back
            a.blob([(x, y - r * 1.3, 1), (x + r * 0.92, y - r * 0.2), (x + r * 0.5, y + r * 0.3), (x, y + r * 0.66, 1), (x - r * 0.5, y + r * 0.3), (x - r * 0.92, y - r * 0.2)], MORI['d'], MORI['d'], MORI['b'])
            a.blob(ell(x, y - r * 0.22, r * 0.66, r * 0.62, 12), MORI['b'], MORI['d'], MORI['l'], ink=4)
            a.line([(x, y - r * 1.12), (x, y + r * 0.4)], 9, MORI['d'])
            a.line([(x - 2, y - r * 1.0), (x - 2, y + r * 0.28)], 3, MORI['l'])
            a.line([(x - r * 0.62, y - r * 0.1), (x, y + r * 0.1), (x + r * 0.62, y - r * 0.1)], 4, GILT['b'])   # a brass band
        elif h == 'cabasset':   # a round pot with a small point and a narrow brim
            a.blob(ell(x, y - r * 0.05, r * 1.05, r * 0.98, 16), MORI['d'], MORI['d'], MORI['b'])
            a.blob(ell(x, y - r * 0.18, r * 0.7, r * 0.66, 14), MORI['b'], MORI['d'], MORI['l'], ink=4)
            a.dot(x, y - r * 0.2, 4, GILT['b'], ink=2)
        elif h == 'montero':   # a soft hat with a wide upturned brim and a long plume, swept back
            a.blob(ell(x, y - r * 0.12, r * 1.18, r * 1.0, 16), c['d'], c['d'], c['b'])
            a.blob(ell(x, y - r * 0.2, r * 0.7, r * 0.62, 14), c['b'], c['d'], c['l'], ink=4)
            a.line([(x - r * 0.68, y - r * 0.05), (x, y + r * 0.12), (x + r * 0.68, y - r * 0.05)], 6, self.trim['b'])
            pl = self.plume or EWHT
            a.tube([(x + r * 0.5, y - r * 0.5), (x + r * 1.0, y - r * 1.2), (x + r * 0.7, y - r * 2.0)], 16, pl['b'], pl['d'], pl['l'], smoothc=True)
        elif h == 'barretina':   # a long red stocking cap flopping to one side
            a.blob(ell(x, y - r * 0.2, r * 0.96, r * 0.8, 14), c['b'], c['d'], c['l'])
            a.tube([(x - r * 0.3, y - r * 0.5), (x - r * 1.0, y - r * 0.8), (x - r * 1.3, y - r * 0.2)], 24, c['b'], c['d'], c['l'], smoothc=True)
            a.line([(x - r * 0.9, y - r * 0.05), (x, y + r * 0.1), (x + r * 0.9, y - r * 0.05)], 7, EBLK['b'])
        elif h == 'wide':   # a broad brown hat and a scarf
            a.blob(ell(x, y - r * 0.05, r * 1.5, r * 1.32, 18), c['b'], c['d'], c['l'])
            a.blob(ell(x, y - r * 0.12, r * 0.66, r * 0.6, 14), c['b'], c['d'], c['l'], ink=4)
            a.line([(x - r * 0.64, y + r * 0.0), (x + r * 0.64, y + r * 0.0)], 6, ERED['b'])
        elif h == 'burg':   # a burgonet: peaked steel helm, a comb and a feathered plume
            a.blob(ell(x, y - r * 0.05, r * 1.0, r * 1.0, 16), MORI['b'], MORI['d'], MORI['l'])
            a.blob([(x - r * 0.62, y + r * 0.45), (x, y + r * 0.98, 1), (x + r * 0.62, y + r * 0.45)], MORI['d'], '#30343a', None, ink=4)
            a.line([(x - r * 0.4, y + r * 0.62), (x + r * 0.4, y + r * 0.62)], 4, '#16161a')
            a.line([(x, y - r * 0.95), (x, y + r * 0.4)], 7, GILT['d'])
            pl = self.plume or ERED
            a.tube([(x, y - r * 0.8), (x - r * 0.2, y - r * 1.5), (x + r * 0.15, y - r * 2.2)], 20, pl['b'], pl['d'], pl['l'], smoothc=True)
        elif h == 'coif':   # a mail coif and a steel cap
            a.blob(ell(x, y - r * 0.1, r * 0.98, r * 0.92, 14), EGRY['b'], EGRY['d'], EGRY['l'])
            a.blob(ell(x, y - r * 0.3, r * 0.66, r * 0.6, 12), MORI['b'], MORI['d'], MORI['l'], ink=3)
        elif h == 'cowl':   # the red hood framing a bare face, a white headband
            a.blob(ell(x, y - r * 0.5, r * 1.0, r * 0.62, 14), c['b'], c['d'], c['l'])
            a.line([(x - r * 0.7, y - r * 0.28), (x, y - r * 0.12), (x + r * 0.7, y - r * 0.28)], 6, EWHT['b'])
        elif h == 'bareplume':   # a bare head, a gold circlet
            a.line([(x - r * 0.7, y + r * 0.0), (x, y - r * 0.2), (x + r * 0.7, y + r * 0.0)], 5, GILT['b'])


def E(i=0, **kw):
    m, s = kw.pop('look', None) or LOOKS[i % len(LOOKS)]
    kw.setdefault('hair', HAIRS[i % len(HAIRS)])
    kw.setdefault('skin', SKINS[i % 6])
    kw.setdefault('beard', i % 3 != 1)
    return Est(m, s, **kw)


# ---------------------------------------------------------------- the weapons Estalia adds to the shared kits
def efigure(B, weapon='sword', shield=False, role=None, small=False):
    """weapons of figure() plus: pike | rapier | musket | grenade | spear (a plain spear); shield=True a round shield, small=True a buckler"""
    if role in ('standard', 'musician') and weapon in ('pike', 'musket', 'grenade', 'rapier'):
        weapon = 'sword'
    if weapon == 'sword' and small:
        def draw():
            a = Art(); a.shadow()
            B.back(a)
            if role == 'standard':
                flag(a, *B.flag)
            B.body(a)
            right_sword(a, B, 112 if role == 'champion' else 104)
            left_shield(a, B, 34)
            if role == 'musician':
                pass
            B.top(a)
            return a
        return draw
    if weapon == 'pike':
        def draw():
            a = Art(); a.shadow()
            B.back(a); B.body(a)
            limb3(a, B, (134, 194), (96, 232), (86, 262))
            spear(a, (104, 20), (68, 396), 9, METAL, WOOD, 40)
            if shield:   # a buckler on the other arm
                left_shield(a, B, 32)
            else:
                limb3(a, B, (266, 194), (180, 262), (80, 322), gaunt=False)
                fist(a, (80, 322), B.fr, B.hand, (0, 1))
            fist(a, (86, 262), B.fr, B.hand, (0, 1))
            B.top(a)
            return a
        return draw
    if weapon == 'rapier':
        def draw():
            a = Art(); a.shadow()
            B.back(a); B.body(a)
            H = (100, 284)
            limb3(a, B, (134, 194), (94, 238), H)
            sword(a, H, unit((-0.2, 1)), 130, METAL, guard=BRASS, w=6)
            a.blob(ell(*add(H, unit((-0.2, 1)), 10), 15, 6, 10), BRASS['b'], BRASS['d'], BRASS['l'], ink=3)
            fist(a, H, B.fr, B.hand, (0, 1))
            limb3(a, B, (266, 194), (300, 238), (276, 276))
            sword(a, (276, 276), unit((0.3, 1)), 62, METAL, guard=BRASS, w=6)
            fist(a, (276, 276), B.fr, B.hand, (0, 1))
            B.top(a)
            return a
        return draw
    if weapon == 'musket':   # a long heavy gun, its forked rest in the left hand
        def draw():
            a = Art(); a.shadow()
            B.back(a)
            if shield:
                pass
            B.body(a)
            gun(a, B, 'handgun')
            a.tube([(168, 296), (162, 398)], 10, IRON['b'], IRON['d'], IRON['l'])
            a.tube([(210, 300), (172, 378)], 7, WOOD['b'], WOOD['d'], WOOD['l'])
            a.blob([(158, 372), (172, 392), (186, 372), (176, 368), (172, 380), (166, 368)], WOOD['d'], '#2a1a0a', None, sharp=True, ink=2)
            a.dot(176, 264, 3, EORG['b'])
            B.top(a)
            return a
        return draw
    if weapon == 'grenade':   # a lit bomb raised to throw, another at the belt
        def draw():
            a = Art(); a.shadow()
            B.back(a); B.body(a)
            limb3(a, B, (134, 194), (94, 204), (88, 150))
            for (bx, by, r) in ((86, 122, 24),):
                a.blob(ell(bx, by, r, r, 14), '#2a2a2e', '#0c0c10', '#585862', ink=4)
                a.tube([(bx + 8, by - 20), (bx + 20, by - 44)], 4, '#d8c8a0', '#8a7a58', None)
                a.dot(bx + 22, by - 48, 8, EORG['l'], ink=2)
                a.dot(bx + 22, by - 48, 4, EGLD['l'])
            fist(a, (88, 150), B.fr, B.hand, (0, -1))
            limb3(a, B, (266, 194), (302, 240), (284, 284))
            a.blob(ell(286, 306, 20, 20, 12), '#2a2a2e', '#0c0c10', '#585862', ink=4)
            fist(a, (284, 284), B.fr, B.hand, (0, 1))
            B.top(a)
            return a
        return draw
    if weapon == 'javelins':
        return I.javelins(B, shield)
    return figure(B, weapon, shield, role)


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
    out = {'champion': (E(i, **{'ehat': 'burg', 'kind': 'plate', **kw, **(champ or {})}), weapon if weapon not in ('pike',) else 'sword', sh, sm)}
    if std:
        out['standard'] = (E(i + 1, **kw), weapon, sh, sm)
    if mus:
        out['musician'] = (E(i + 2, **kw), weapon, sh, sm)
    return out


T_ = lambda sfx, w, sh=False, sm=False: (sfx, w, sh, sm)

# ---------------------------------------------------------------- CORE foot
PKL = [(ERED, EGLD), (EBLK, EGLD), (EBLU, EGLD), (ERED, EWHT), (EGRN, EGLD)]
PIK = [E(i, kind='doublet', ehat=['cabasset', 'morion', 'cabasset', 'morion', 'cabasset'][i], look=PKL[i], sash=ERED if i != 0 else EBLK, hose=[EGLD, EBLK, EGLD, EWHT, EBLK][i]) for i in range(5)]
add_unit('tow-est-pikemen', PIK, [T_('', 'pike'), T_('-spear', 'pike'), T_('-halberd', 'halberd')], commands=cmd(0, 'pike', kind='doublet', ehat='cabasset', look=PKL[0], sash=ERED, hose=EGLD))
ROD = [E(i + 1, kind='doublet', ehat=['cabasset', 'morion', 'cabasset', 'morion'][i % 4], look=[(EBLK, ERED), (EBRN, EGLD), (EBLK, EGLD), (ERED, EBLK)][i % 4], sash=[ERED, EGLD, ERED, EGLD][i % 4], hose=EBLK) for i in range(4)]
add_unit('tow-est-rodeleros', ROD, [T_('', 'sword', True), T_('-shield', 'sword', True), T_('-spear', 'spear', True), T_('-spear-shield', 'spear', True)],
         commands=cmd(1, 'sword', True, kind='doublet', ehat='cabasset', look=(EBLK, ERED), sash=ERED, hose=EBLK))
ARQ = [E(i + 2, kind='doublet', ehat=['morion', 'cabasset', 'morion', 'cabasset'][i % 4], bando=True, look=[(EBLK, EGLD), (ERED, EGLD), (EBRN, ERED), (EBLU, EGLD)][i % 4], sash=ERED, hose=[ERED, EBLK, EGLD, EBLK][i % 4]) for i in range(4)]
add_unit('tow-est-arquebusiers', ARQ, [T_('', 'handgun'), T_('-ranged', 'handgun'), T_('-hand', 'sword')], commands=cmd(2, 'handgun', look=(EBLK, EGLD), ehat='morion', bando=True, sash=ERED, hose=ERED))
CRB = [E(i + 3, kind='doublet', ehat=['cap', 'cabasset', 'cap', 'morion'][i % 4], plume=[EWHT, None, ERED, None][i % 4], look=[(EGRN, EGLD), (EBRN, EGLD), (EBLU, EWHT), (EGRN, ERED)][i % 4], sash=EGLD, hose=EBLK) for i in range(4)]
add_unit('tow-est-crossbowmen', CRB, [T_('', 'crossbow'), T_('-ranged', 'crossbow'), T_('-hand', 'sword')], commands=cmd(3, 'crossbow', look=(EGRN, EGLD), ehat='cabasset', sash=EGLD, hose=EBLK))

# ---------------------------------------------------------------- SPECIAL / RARE foot
TRC = [(ERED, EGLD), (ERED, EBLK), (EBLK, ERED), (ERED, EWHT)]
TER = [E(i, kind='plate', ehat='morion', look=TRC[i % 4], sash=ERED, hose=[EGLD, EBLK, ERED, EWHT][i % 4]) for i in range(4)]
add_unit('tow-est-tercios', TER, [T_('', 'pike', True, True), T_('-spear', 'pike'), T_('-spear-shield', 'pike', True), T_('-halberd', 'halberd'), T_('-ranged', 'handgun'), T_('-ranged-shield', 'handgun', True), T_('-hand', 'sword', False, True)],
         commands=cmd(0, 'pike', True, True, kind='plate', ehat='morion', look=(ERED, EGLD), sash=ERED, hose=EGLD))
DIE = [E(i + 1, kind='doublet', ehat='montero', hatc=[EBLK, ERED, EBLU, EBLK][i % 4], plume=[EWHT, EGLD, EWHT, ERED][i % 4], trim=EGLD, look=[(EBLK, EGLD), (ERED, EBLK), (EBLU, EWHT), (EBLK, ERED)][i % 4], sash=[ERED, EGLD, ERED, EGLD][i % 4], hose=EBLK, beard=(i % 2 == 0)) for i in range(4)]
add_unit('tow-est-diestros', DIE, [T_('', 'rapier'), T_('-hand', 'sword'), T_('-shield', 'sword', True, True), T_('-paired', 'rapier')],
         commands=cmd(1, 'rapier', std=False, mus=False, kind='doublet', ehat='montero', hatc=EBLK, plume=EGLD, look=(EBLK, EGLD), sash=ERED, hose=EBLK, champ={'kind': 'doublet', 'ehat': 'montero'}))
ALM = [E(i + 2, kind='doublet', ehat='barretina', hatc=[ERED, ERED, EBRN, ERED][i % 4], ruffed=False, look=[(EBRN, ERED), (ETAN, EBLK), (EBRN, EWHT), (ETAN, ERED)][i % 4], sash=ERED, hose=EBRN, slim=0.88) for i in range(4)]
add_unit('tow-est-almogavars', ALM, [T_('', 'javelins'), T_('-throw', 'javelins'), T_('-hand', 'sword'), T_('-shield', 'sword', True)],
         commands=cmd(2, 'sword', champ={'kind': 'doublet', 'ehat': 'barretina', 'hatc': ERED}, kind='doublet', ehat='barretina', hatc=ERED, ruffed=False, look=(EBRN, ERED), sash=ERED, hose=EBRN))
RGD = [E(i, kind='plate', ehat=['morion', 'burg', 'morion', 'burg'][i % 4], plume=[ERED, EWHT, ERED, EGLD][i % 4], look=[(EWHT, ERED), (ERED, EWHT), (EWHT, ERED), (ERED, EGLD)][i % 4], sash=ERED, hose=[ERED, EWHT, ERED, EWHT][i % 4], slim=0.96) for i in range(4)]
add_unit('tow-est-royal-guard', RGD, [T_('', 'halberd'), T_('-halberd', 'halberd'), T_('-spear', 'spear'), T_('-great', 'great')],
         commands=cmd(0, 'halberd', kind='plate', ehat='burg', plume=ERED, look=(EWHT, ERED), sash=ERED, hose=ERED, slim=0.96))
SOF = [E(i + 4, kind='plate', ehat='cowl', hatc=[ERED, ERED, EBLK, ERED][i % 4], ruffed=False, beard=False, look=[(ERED, EWHT), (EWHT, ERED), (EBLK, ERED), (ERED, EBLK)][i % 4], sash=EWHT, hose=EBLK, slim=0.84, hair=['black', 'brown', 'red', 'blond'][i % 4], skin=[S1, S3, S1, S2][i % 4]) for i in range(4)]
add_unit('tow-est-sisters-of-fury', SOF, [T_('', 'spear', True), T_('-spear-shield', 'spear', True), T_('-spear', 'spear'), T_('-shield', 'sword', True)],
         commands=cmd(4, 'spear', True, kind='plate', ehat='cowl', hatc=ERED, ruffed=False, beard=False, look=(ERED, EWHT), sash=EWHT, hose=EBLK, slim=0.84, hair='black', champ={'ehat': 'cowl'}))
MUS = [E(i + 1, kind='plate', ehat='morion', bando=True, look=[(EBLK, EGLD), (ERED, EBLK), (EBLK, ERED), (EBLU, EGLD)][i % 4], sash=EGLD, hose=[ERED, EBLK, EGLD, EBLK][i % 4], slim=0.96) for i in range(4)]
add_unit('tow-est-musketeers', MUS, [T_('', 'musket'), T_('-ranged', 'musket'), T_('-hand', 'sword')],
         commands=cmd(1, 'musket', kind='plate', ehat='morion', bando=True, look=(EBLK, EGLD), sash=EGLD, hose=ERED, slim=0.96))
GRE = [E(i + 3, kind='doublet', ehat='cabasset', look=[(EBLK, ERED), (EBRN, ERED), (EBLK, EGLD), (ERED, EBLK)][i % 4], sash=EORG, hose=EBLK) for i in range(4)]
add_unit('tow-est-grenadiers', GRE, [T_('', 'grenade'), T_('-ranged', 'grenade'), T_('-hand', 'sword')],
         commands={'champion': (E(3, kind='plate', ehat='burg', look=(EBLK, ERED), sash=EORG, hose=EBLK), 'grenade', False, False)})
BAN = [E(i, kind='doublet', ehat=['wide', 'wide', 'coif', 'wide'][i % 4], hatc=[EBRN, ETAN, EBRN, EGRY][i % 4], ruffed=False, look=[(EBRN, ETAN), (EGRN, EBRN), (ETAN, EBRN), (EGRY, EBRN)][i % 4], sash=[ERED, EBLK, ERED, EGLD][i % 4], hose=EBRN, slim=0.88, beard=True) for i in range(4)]
add_unit('tow-est-mountain-bandits', BAN, [T_('', 'longbow'), T_('-ranged', 'longbow'), T_('-hand', 'sword')],
         commands={'champion': (E(5, kind='doublet', ehat='wide', hatc=EBLK, ruffed=False, look=(EBLK, ERED), sash=ERED, hose=EBRN, beard=True), 'longbow', False, False),
                   'musician': (E(2, kind='doublet', ehat='wide', hatc=EBRN, ruffed=False, look=(EBRN, ETAN), sash=EGLD, hose=EBRN, beard=True), 'longbow', False, False)})

# ---------------------------------------------------------------- CHARACTERS on foot
KC = [('', 'sword'), ('-shield', 'sword'), ('-paired', 'paired'), ('-spear', 'spear'), ('-great', 'great'), ('-halberd', 'halberd'), ('-ranged', 'pistols')]
GRC = E(0, kind='plate', ehat='burg', plume=EWHT, look=(ERED, EGLD), cloak=ERED, sash=EGLD, hose=ERED, slim=1.0, beard=True, hair='black')
CAP = E(2, kind='plate', ehat='morion', look=(EBLK, EGLD), cloak=EBLU, sash=ERED, hose=EBLK, slim=0.96, beard=True, hair='brown')
for suf, w in KC:
    SHEET.add('tow-est-commanders-grand-commander' + suf, efigure(GRC, w, suf.endswith('shield')), B20)
    SHEET.add('tow-est-commanders-captain' + suf, efigure(CAP, w, suf.endswith('shield')), B20)
SHEET.add('tow-est-commanders-captain-standard', efigure(E(1, kind='plate', ehat='morion', look=(ERED, EGLD), sash=ERED, hose=ERED, slim=0.96), 'sword', False, 'standard'), B20)
SHEET.add('tow-est-commanders-grand-commander-standard', efigure(E(3, kind='plate', ehat='burg', plume=EWHT, look=(ERED, EGLD), sash=EGLD, hose=ERED, slim=1.0), 'sword', False, 'standard'), B20)
# magos: dark robes, a pointed hat, gold stars; the Grand Mago in deep blue with a cloak
GMG = E(1, kind='robe', ehat='wizard', look=(EBLU, EGLD), cloak=EBLK, ruffed=True, slim=0.94, beard=True, hair='grey')
MGO = E(3, kind='robe', ehat='wizard', look=(EBLK, EGLD), ruffed=True, slim=0.88, beard=False, hair='brown')
for suf, w in (('', 'staff'), ('-hand', 'sword')):
    SHEET.add('tow-est-magos-grand-mago' + suf, efigure(GMG, w), B20)
    SHEET.add('tow-est-magos-mago' + suf, efigure(MGO, w), B20)
# priests of Myrmidia: white robes with red and gold, a mitre
HPM = E(0, kind='robe', ehat='mitre', look=(EWHT, ERED), cloak=ERED, ruffed=False, slim=0.98, beard=True, hair='grey')
PRM = E(4, kind='robe', ehat='cowl', hatc=EWHT, look=(EWHT, EGLD), ruffed=False, slim=0.9, beard=False, hair='brown')
for suf, w in (('', 'staff'), ('-hand', 'sword'), ('-great', 'great')):
    SHEET.add('tow-est-priests-of-myrmidia-high-priest-of-myrmidia' + suf, efigure(HPM, w), B20)
    SHEET.add('tow-est-priests-of-myrmidia-priest-of-myrmidia' + suf, efigure(PRM, w), B20)
# the Maestro: a master of the blade, plumed hat, rapier and dagger
MAE = E(0, kind='doublet', ehat='montero', hatc=EBLK, plume=EWHT, trim=EGLD, look=(EBLK, EGLD), cloak=ERED, sash=ERED, hose=EBLK, slim=0.92, beard=True)
SHEET.add('tow-est-maestro', efigure(MAE, 'rapier'), B20)
SHEET.add('tow-est-maestro-hand', efigure(MAE, 'sword'), B20)
SHEET.add('tow-est-maestro-paired', efigure(MAE, 'rapier'), B20)
# named characters
ISA = E(1, kind='plate', ehat='burg', plume=EWHT, look=(EWHT, EGLD), cloak=ERED, sash=ERED, hose=EWHT, slim=0.86, beard=False, hair='black', skin=S3, ruffed=False)
SHEET.add('tow-est-isabella-giovanna-luccelli', efigure(ISA, 'great'), B20)
FRC = E(3, kind='plate', ehat='morion', look=(EBLK, EGLD), cloak=EBLK, sash=ERED, hose=EBLK, slim=1.0, beard=True, hair='black', bando=True)
SHEET.add('tow-est-francisco-cortez', efigure(FRC, 'rapier'), B20)
SHEET.add('tow-est-francisco-cortez-ranged', efigure(FRC, 'pistols'), B20)
DIM = E(2, kind='doublet', ehat='montero', hatc=EBLK, plume=ERED, trim=EGLD, look=(ERED, EBLK), sash=EBLK, hose=EBLK, slim=0.9, beard=True)
SHEET.add('tow-est-diego-montoya', efigure(DIM, 'rapier'), B20)
SHEET.add('tow-est-diego-montoya-ranged', efigure(DIM, 'pistols'), B20)
MDS = E(5, kind='doublet', ehat='bareplume', look=(EBLK, EWHT), sash=EWHT, hose=EBLK, slim=0.82, beard=False, hair='black', skin=S3, ruffed=False, cloak=EBLK)
SHEET.add('tow-est-maria-de-salvo', efigure(MDS, 'knives'), B20)
SHEET.add('tow-est-maria-de-salvo-throw', efigure(MDS, 'knives'), B20)
CRW = E(2, kind='doublet', ehat='cabasset', look=(EBRN, ERED), sash=EGLD, hose=EBLK, ruffed=False)
SHEET.add('tow-est-crew', efigure(CRW, 'sword'), B20)
SHEET.add('tow-est-drummer', efigure(E(1, kind='doublet', ehat='cabasset', look=(ERED, EGLD), sash=ERED, hose=EBLK), 'sword', False, 'musician'), B20)



# ================================================================ BIG sheet: horses, bulls, dogs, guns, the war altar
def add_big(key, fn, base, ov, vs=()):
    BIGS.add(key, fn, base, ov, I.canvas(base, ov))
    for j, v in enumerate(vs, 1):
        BIGS.add(f'{key}#v{j}', v, base, ov, I.canvas(base, ov))


def rider_on(a, B, weapon, role, cx=200, cy=350, k=0.74, shield=False, small=False):
    B.nolegs = True
    f = efigure(B, weapon, shield, role, small)()
    B.nolegs = False
    embed(a, f, cx, cy, 200, 220, k, drop_shadow=True)


def cloth(a, i, x0=138, x1=262, y0=290, y1=440, look=None):
    """a saddle cloth in the rider's colours with a gold fringe"""
    m, s = look or LOOKS[i % 6]
    a.blob([(x0, y0), (x1, y0), (x1 + 4, y1), (x0 - 4, y1)], m['b'], m['d'], m['l'], sharp=True, ink=4)
    a.line([(x0, y1 - 8), (x1, y1 - 8)], 12, s['b'])
    a.line([(x0, y0 + 24), (x1, y0 + 24)], 5, s['b'])
    for x in (170, 230):
        a.line([(x, y0 + 30), (x, y1 - 24)], 3, s['d'])


def lance(a, col=ERED, x=118):
    a.tube([(x, 270), (x - 22, 690)], 9, WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob([(x - 30, 678), (x - 22, 722, 1), (x - 14, 678)], STEEL['b'], STEEL['d'], STEEL['l'], sharp=True, ink=3)
    a.blob([(x - 24, 620), (x - 22, 680), (x + 8, 650)], col['b'], col['d'], None, sharp=True, ink=2)   # a pennon


STEED = [pal('#6a4a2e', '#341e0e', '#9a7452'), pal('#2e2a2a', '#100c0c', '#58504e'), pal('#c8c4bc', '#8a867e', '#f2eee6'), pal('#a8743a', '#5e3c18', '#d8a66a'), pal('#4a3a30', '#221812', '#7a6458')]


def mounted(weapon='sword', role=None, i=0, look=None, shield=False, coat=None, barding=None, lance_on=None, small=False, tack=None):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 92, 330)
        B = look or E(i)
        h = fresh(400, 800, a)
        horse(h, coat or STEED[i % 5], MANE, cloth=None, barding=barding, chanfron=GILT if barding else None)
        embed(a, h, 200, 60, 200, 60, 1.0)
        if not barding:
            cloth(a, i, look=tack)
        rider_on(a, B, weapon, role, cy=350, shield=shield, small=small)
        if (weapon == 'spear') if lance_on is None else lance_on:
            lance(a, (tack or LOOKS[i % 6])[0])
        return a
    return draw


def cavalry(base, looks, kits, coat_of=None, barding=None, cmdlook=None, cmdw='sword', lance_on=None, tack=None):
    for suf, w, sh in kits:
        add_big(base + suf, mounted(w, None, 0, looks(0), sh, coat_of(0) if coat_of else None, barding, lance_on, tack=tack),
                HB, 1.6, [mounted(w, None, i, looks(i), sh, coat_of(i) if coat_of else None, barding, lance_on, tack=tack) for i in range(1, 4)])
    for r, i in (('champion', 1), ('standard', 2), ('musician', 3)):
        add_big(f'{base}-{r}', mounted(cmdw, r, i, (cmdlook or looks)(i + 4) if callable(cmdlook or looks) else cmdlook, False, coat_of(i) if coat_of else None, barding, False, tack=tack), HB, 1.6)


HB = I.HB
BARD = pal('#9a2028', '#4a0c12', '#d4585e')


def hidalgo(i):
    return E(i, kind='plate', ehat=['morion', 'cabasset', 'morion', 'cabasset'][i % 4], look=[(ERED, EGLD), (EBLK, ERED), (ERED, EWHT), (EBLU, EGLD)][i % 4], sash=ERED, hose=[EGLD, EBLK, EWHT, EGLD][i % 4], cloak=[None, ERED, None, None][i % 4], plume=[None, None, ERED, EWHT][i % 4])


cavalry('tow-est-hidalgos', hidalgo, [('', 'sword', True), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-ranged', 'pistols', False)])


def jinete(i):
    return E(i + 2, kind='doublet', ehat=['cap', 'montero', 'cap', 'barretina'][i % 4], hatc=[EBLK, EBRN, EBLU, ERED][i % 4], plume=[EWHT, ERED, None, None][i % 4], ruffed=False, slim=0.84,
             look=[(EBRN, ERED), (EGRN, EGLD), (EBRN, EWHT), (ETAN, ERED)][i % 4], sash=ERED, hose=EBRN, beard=(i % 2 == 0))


cavalry('tow-est-genitors', jinete, [('', 'sword', True), ('-shield', 'sword', True), ('-spear', 'spear', False), ('-spear-shield', 'spear', True), ('-ranged', 'javelins', False), ('-ranged-shield', 'javelins', True)],
        coat_of=lambda i: [STEED[3], STEED[0], STEED[4], STEED[3]][i % 4], tack=(ETAN, ERED))


def knight(i):
    return E(i, kind='plate', ehat='burg', plume=[ERED, EWHT, EBLK, EGLD][i % 4], look=[(ERED, EGLD), (EWHT, ERED), (ERED, EWHT), (EBLK, EGLD)][i % 4], sash=ERED, hose=[EGLD, ERED, EGLD, ERED][i % 4], slim=1.0, cloak=[None, None, ERED, None][i % 4])


cavalry('tow-est-knights', knight, [('', 'spear', True), ('-spear-shield', 'spear', True), ('-spear', 'spear', False), ('-shield', 'sword', True), ('-great', 'great', False), ('-ranged', 'pistols', False)], barding=BARD, lance_on=None)


def conq(i):
    return E(i + 1, kind='plate', ehat='morion', bando=True, look=[(EBLK, EGLD), (EBRN, ERED), (EBLK, ERED), (ERED, EBLK)][i % 4], sash=EGLD, hose=EBLK, cloak=[EBLU, None, ERED, None][i % 4])


cavalry('tow-est-conquistadors', conq, [('', 'handgun', False), ('-ranged', 'handgun', False), ('-hand', 'sword', False)], tack=(EBLK, EGLD))
CAPT = E(1, kind='plate', ehat='burg', plume=EWHT, look=(ERED, EGLD), cloak=ERED, sash=EGLD, hose=ERED, slim=1.0, beard=True)
add_big('tow-est-warhorse-champion', mounted('sword', 'champion', 1, CAPT, True), HB, 1.6)


def bare_horse(i=0):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 92, 330)
        h = fresh(400, 800, a)
        horse(h, STEED[i % 5], MANE, cloth=None, chanfron=None)
        embed(a, h, 200, 60, 200, 60, 1.0)
        cloth(a, i, y0=300, y1=430)
        return a
    return draw


add_big('tow-est-warhorse', bare_horse(0), HB, 1.6, [bare_horse(i) for i in (1, 2, 3)])
# named riders: Juan Federico (barded warhorse, shield), Santiago de Vivar on Babieca (white, gilt barding), Don Lomente on Rocinante (a lean nag, a long lance)
JUA = E(0, kind='plate', ehat='burg', plume=EWHT, look=(EBLU, EGLD), cloak=EBLU, sash=EGLD, hose=EBLU, slim=1.04, beard=True)
add_big('tow-est-juan-federico', mounted('sword', 'champion', 0, JUA, True, STEED[0], pal('#2a4a96', '#14286a', '#6a8cd8')), HB, 1.6)
SAN = E(2, kind='plate', ehat='burg', plume=ERED, look=(EWHT, ERED), cloak=ERED, sash=ERED, hose=EWHT, slim=1.04, beard=True, hair='grey')
add_big('tow-est-babieca-champion', mounted('spear', None, 2, SAN, True, STEED[2], pal('#ece8e0', '#a8a498', '#ffffff'), True), HB, 1.6)
DON = E(4, kind='plate', ehat='cabasset', look=(EBRN, EGRY), cloak=None, sash=EGRY, hose=EBRN, slim=0.82, beard=True, hair='grey', ruffed=True)


def rocinante():
    a = Big(400, 800)
    a.shadow(200, 400, 80, 330)
    h = fresh(400, 800, a)
    horse(h, pal('#a89a86', '#625648', '#d4c8b4'), pal('#6a6054', '#34302a', '#988c7e'), cloth=None, chanfron=None)
    embed(a, h, 200, 70, 200, 60, 0.94)
    cloth(a, 4, x0=146, x1=254, y0=300, y1=430, look=(EGRY, EBRN))
    rider_on(a, DON, 'spear', None, cy=354, k=0.7, shield=True)
    lance(a, EBRN)
    return a


add_big('tow-est-rocinante-champion', rocinante, HB, 1.6)

# ---- bulls (drawn once on the 650 x 1083 lion canvas, then embedded at a scale)
AUR = pal('#3a2a24', '#16100c', '#6a5446')
AURB = pal('#5a2e22', '#2a120c', '#8a5440')
FIREB = pal('#2a2020', '#0c0808', '#584848')
HORNC = pal('#ece4cc', '#a89c7c', '#ffffff')
FLM = pal('#f08a2a', '#a8380c', '#ffe080')


def bull_art(o, coat=AUR, cloth_c=None, fire=False, spread=1.0):
    cx = 325
    four_legs(o, cx, coat, pal('#2a2018', '#0c0804', '#4a4038'))
    o.tube([(cx, 400), (cx + 24, 330), (cx + 10, 270)], 22, coat['b'], coat['d'], coat['l'], smoothc=True)   # tail
    o.blob(ell(cx + 10, 262, 26, 34, 10), coat['d'], '#0c0808', None, ink=3)
    o.blob(ell(cx, 590, 125, 205, 16), coat['b'], coat['d'], coat['l'])
    o.blob(ell(cx, 510, 140, 112, 14), coat['b'], coat['d'], coat['l'])   # the great shoulder hump
    for k in range(7):   # shaggy neck and hump
        y = 470 + k * 34
        for sg in (-1, 1):
            o.line([(cx + sg * (50 + (k % 3) * 24), y), (cx + sg * (44 + (k % 3) * 24), y + 26)], 6, coat['d'])
    if cloth_c:   # a caparison across the back with a gold fringe
        o.blob([(cx - 118, 560), (cx + 118, 560), (cx + 126, 740), (cx - 126, 740)], cloth_c['b'], cloth_c['d'], cloth_c['l'], sharp=True, ink=4)
        o.line([(cx - 124, 728), (cx + 124, 728)], 12, GILT['b'])
        o.line([(cx - 120, 600), (cx + 120, 600)], 6, GILT['b'])
    if fire:   # a ridge of flames along the spine
        for k in range(9):
            y = 440 + k * 40
            o.blob([(cx - 40, y), (cx - 14, y - 100 - (k % 3) * 20, 1), (cx + 4, y - 30), (cx + 24, y - 110, 1), (cx + 44, y)], FLM['b'], FLM['d'], FLM['l'], sharp=True, ink=3)
    o.tube([(cx, 735), (cx, 840)], 150, coat['b'], coat['d'], coat['l'])
    o.blob(ell(cx, 892, 84, 96, 14), coat['b'], coat['d'], coat['l'])
    for sg in (-1, 1):   # long horns sweeping out and forward, ears below
        o.blob(ell(cx + sg * 96, 862, 34, 17, 10, sg * -20), coat['b'], coat['d'], coat['l'], ink=4)
        o.tube([(cx + sg * 66, 848), (cx + sg * 138 * spread, 868), (cx + sg * 152 * spread, 940), (cx + sg * 128 * spread, 1002)], 26, HORNC['b'], HORNC['d'], HORNC['l'], smoothc=True)
        if fire:
            o.blob([(cx + sg * 118 * spread, 1000), (cx + sg * 128 * spread, 1054, 1), (cx + sg * 138 * spread, 1000)], FLM['b'], FLM['d'], FLM['l'], sharp=True, ink=2)
        o.dot(cx + sg * 44, 880, 8, '#ffcc33' if fire else '#e8d8a0', ink=2)
    o.blob(ell(cx, 962, 52, 40, 12), '#8a7a6a' if not fire else '#3a2a2a', '#3a2e26', '#b0a090')
    for sg in (-1, 1):
        o.dot(cx + sg * 20, 972, 7, '#14100c', ink=2)
    o.line([(cx - 36, 944), (cx + 36, 944)], 8, GILT['b'])   # a gilt nose ring
    return o


def put_bull(a, cx, cy, k, coat=AUR, cloth_c=None, fire=False, spread=1.0):
    o = fresh(a.w, a.h, a)
    o.w, o.h = 650, 1083
    bull_art(o, coat, cloth_c, fire, spread)
    embed(a, o, cx, cy, 325, 541, k)


def aurochs(rider=None, weapon='spear', role=None, coat=AUR, cloth_c=None, shield=False):
    def draw():
        a = Big(650, 975)
        a.shadow(325, 490, 210, 400)
        put_bull(a, 325, 487, 0.88, coat, cloth_c or (BARD if rider is not None else None))
        if rider is not None:
            rider_on(a, rider, weapon, role, cx=325, cy=470, k=0.8, shield=shield)
            if weapon == 'spear':
                a.tube([(268, 360), (240, 930)], 10, WOOD['b'], WOOD['d'], WOOD['l'])
                a.blob([(230, 916), (240, 962, 1), (250, 916)], STEEL['b'], STEEL['d'], STEEL['l'], sharp=True, ink=3)
        return a
    return draw


add_big('tow-est-aurochs', aurochs(), (50, 75), 1.3, [aurochs(coat=AURB)])
add_big('tow-est-aurochs-champion', aurochs(CAPT, 'sword', None, shield=True), (50, 75), 1.3)


def rbk(i):
    return E(i, kind='plate', ehat='burg', plume=[ERED, EWHT, ERED, EBLK][i % 4], look=[(ERED, EGLD), (EBLK, ERED), (ERED, EWHT), (EWHT, ERED)][i % 4], sash=ERED, hose=EGLD, slim=1.06, cloak=[ERED, None, EBLK, None][i % 4])


for suf, w, sh in [('', 'spear', True), ('-spear-shield', 'spear', True), ('-spear', 'spear', False), ('-shield', 'sword', True), ('-great', 'great', False)]:
    add_big('tow-est-knights-of-the-raging-bull' + suf, aurochs(rbk(0), w, None, AUR, None, sh), (50, 75), 1.3, [aurochs(rbk(j), w, None, [AUR, AURB, AUR][j - 1], None, sh) for j in (1, 2, 3)])
for r, i in (('champion', 1), ('standard', 2), ('musician', 3)):
    add_big(f'tow-est-knights-of-the-raging-bull-{r}', aurochs(rbk(i + 4), 'sword' if r != 'champion' else 'spear', r, AUR), (50, 75), 1.3)


def fire_bull(coat=FIREB):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 100, 330)
        put_bull(a, 200, 410, 0.6, coat, None, True, 0.9)
        return a
    return draw


add_big('tow-est-fire-bulls', fire_bull(), HB, 1.6, [fire_bull(pal('#4a2a20', '#1c0e0a', '#7a5244')), fire_bull(AUR)])


# ---- war dogs: a mastiff in a spiked collar and studded harness (25 x 50 mm)
def mastiff(coat):
    def draw():
        a = Big(333, 667)
        cx = 166
        a.shadow(cx, 340, 90, 250)
        for hip, paw in (((cx - 34, 230), (cx - 62, 180)), ((cx + 34, 230), (cx + 66, 190)), ((cx - 32, 430), (cx - 60, 494)), ((cx + 32, 430), (cx + 58, 480))):
            limb(a, hip, paw, 30, 20, coat)
            a.blob(ell(paw[0], paw[1], 12, 10, 8), coat['d'], '#1a1410', None, ink=4)
        a.tube([(cx, 220), (cx + 12, 160), (cx - 2, 110)], 14, coat['b'], coat['d'], coat['l'], smoothc=True)
        a.blob(ell(cx, 236, 54, 46, 12), coat['b'], coat['d'], coat['l'])
        a.blob(ell(cx, 340, 52, 118, 14), coat['b'], coat['d'], coat['l'])
        for y in (290, 380):   # studded leather harness
            a.line([(cx - 52, y), (cx + 52, y)], 12, LEATH['d'])
            for x in (-36, -12, 12, 36):
                a.dot(cx + x, y, 3.4, GILT['b'], ink=1)
        limb(a, (cx, 430), (cx, 500), 58, 48, coat)
        a.blob([(cx - 32, 494), (cx + 32, 494), (cx + 28, 540), (cx + 15, 584), (cx, 594), (cx - 15, 584), (cx - 28, 540)], coat['b'], coat['d'], coat['l'])
        a.blob(ell(cx, 572, 24, 18, 10), '#2e2420', '#14100c', '#5a4a40', ink=3)   # the black muzzle
        for s in (-1, 1):
            a.blob([(cx + s * 18, 498), (cx + s * 38, 468, 1), (cx + s * 34, 508)], coat['d'], '#1a1410', None, ink=4)
            a.dot(cx + s * 13, 528, 4, '#ffcc33')
            a.blob([(cx + s * 11, 586), (cx + s * 14, 604, 1), (cx + s * 18, 584)], BONE['b'], BONE['d'], None, sharp=True, ink=2)
        a.line([(cx - 40, 470), (cx + 40, 470)], 14, LEATH['d'])   # the collar with spikes
        for x in range(-36, 40, 18):
            a.blob([(cx + x - 5, 468), (cx + x, 448, 1), (cx + x + 5, 468)], IRON['l'], IRON['d'], None, sharp=True, ink=2)
        grow(a, 1.3, cx, 360)
        return a
    return draw


DOGC = [pal('#a8743a', '#5e3c18', '#d8a66a'), pal('#4a3a30', '#221812', '#7a6458'), pal('#c8b898', '#8a7a58', '#eadcbc'), pal('#7a6a5a', '#3e342a', '#a8987c')]
add_big('tow-est-war-dogs', mastiff(DOGC[0]), (25, 50), 1.333, [mastiff(c) for c in DOGC[1:]])

# ---- pegasus and griffon
WINGW = pal('#f6f4fa', '#aaa8bc', '#ffffff')
PEGC = pal('#f6f4f8', '#aaa8bc', '#ffffff')


def pegasus(rider=None, weapon='spear', role=None, shield=True, i=0):
    def draw():
        a = Big(480, 960)
        a.shadow(240, 440, 190, 340)
        h = fresh(400, 800, a)
        horse(h, PEGC, pal('#e8d8f4', '#9a88b4', '#ffffff'), cloth=None, chanfron=GILT)
        wings(h, 200, 440, WINGW, small=True)
        embed(a, h, 240, 0, 200, 0, 0.9)
        if rider is not None:
            cloth(a, i, x0=178, x1=302, y0=290, y1=440)
            rider_on(a, rider, weapon, role, cx=240, cy=350, shield=shield)
            if weapon == 'spear':
                lance(a, ERED, 158)
        return a
    return draw


add_big('tow-est-pegasus', pegasus(), (30, 60), 1.6)
add_big('tow-est-pegasus-champion', pegasus(CAPT, 'sword', 'champion', True), (30, 60), 1.6)
import tow_emp_big as EB   # noqa: E402


def griffon(rider=None, weapon='sword'):
    def draw():
        a = Big(900, 900)
        g = fresh(780, 1300, a)
        g.w, g.h = 780, 1300
        cx = 390
        g.tube([(cx, 520), (cx + 40, 380), (cx - 20, 260), (cx + 20, 160)], 30, EB.DGRY['b'], EB.DGRY['d'], EB.DGRY['l'], smoothc=True)
        g.blob(ell(cx + 20, 150, 30, 40), EB.DGRY['d'], '#5a4020', None)
        for hip, paw in (((cx - 90, 560), (cx - 160, 500)), ((cx + 90, 560), (cx + 160, 500)), ((cx - 90, 860), (cx - 160, 950)), ((cx + 90, 860), (cx + 160, 950))):
            limb(g, hip, paw, 74, 52, EB.DGRY if paw[1] < 700 else EB.FEATH)
            d = unit(V(hip, paw)); n = perp(d)
            for kk in (-1, 0, 1):
                base = add(add(paw, d, 20), n, kk * 16)
                g.blob([add(base, n, -7), (*add(add(base, d, 32), n, kk * 7), 1), add(base, n, 7)], GOLD['b'], GOLD['d'], None, sharp=True, ink=3)
        g.blob(ell(cx, 720, 150, 250, 16), EB.DGRY['b'], EB.DGRY['d'], EB.DGRY['l'])
        wings(g, cx, 680, p=EB.FEATH)
        g.blob(ell(cx, 960, 110, 90, 14), EB.FEATH['b'], EB.FEATH['d'], EB.FEATH['l'])
        EB.eagle_head(g, (cx, 1020), 1.25)
        if rider is not None:
            g.blob([(cx - 66, 560), (cx + 66, 560), (cx + 70, 760), (cx - 70, 760)], ERED['b'], ERED['d'], ERED['l'], sharp=True, ink=4)
            rider_on(g, rider, weapon, None, cx=cx, cy=660, k=1.1, shield=False)
        a.shadow(450, 450, 270, 320)
        embed(a, g, 450, 450, 390, 650, 0.66)
        return a
    return draw


add_big('tow-est-griffon', griffon(), (50, 50), 1.8)
add_big('tow-est-griffon-champion', griffon(CAPT, 'sword'), (50, 50), 1.8)

# ---- guns
BRZ = pal('#a8783a', '#5a3a10', '#e0b468')
OAK = pal('#7a4a2a', '#3e220e', '#a87a52')


def cannon_in(k, w, h, **kw):
    def draw():
        a = Big(w, h)
        embed(a, M.cannon(**kw)(), w / 2, h / 2, 325, 487, k)
        return a
    return draw


add_big('tow-est-falconet', cannon_in(0.8, 520, 780, metal=BRZ, wood=OAK, tyre=IRON, band=GILT, length=0.8), (40, 60), 1.3)
add_big('tow-est-culverin', M.cannon(metal=pal('#8a6a3a', '#4a3210', '#c0a066'), wood=OAK, tyre=IRON, band=GILT, length=1.08), (50, 75), 1.3)


def lombard():
    a = Big(650, 650)
    embed(a, M.mortar(metal=pal('#3a3a40', '#16161a', '#6a6a74'), wood=OAK, tyre=IRON, band=GILT)(), 325, 325, 325, 487, 0.66, drop_shadow=True)
    return a


add_big('tow-est-lombard', lombard, (50, 50), 1.3)


# ---- the War Altar of Myrmidia: a gilded shrine on a wagon drawn by bulls and aurochs (50 x 100 mm)
def war_altar():
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 260, 580)
    for dx, y in ((-96, 1010), (96, 1010)):
        put_bull(a, cx + dx, y, 0.5, AUR, BARD)
    for dx, y in ((-96, 820), (96, 820)):
        put_bull(a, cx + dx, y, 0.5, AURB, BARD)
    a.tube([(cx, 560), (cx, 1000)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
    for sg in (-1, 1):
        for y in (260, 520):
            M.spoked_wheel(a, cx + sg * 238, y, 68, 30, WOOD, IRON, BRASS)
    a.blob([(180, 100), (470, 100), (480, 640), (170, 640)], WOOD['d'], WOOD['d'], WOOD['b'], sharp=True, ink=5)
    a.blob([(196, 118), (454, 118), (462, 624), (188, 624)], EWHT['b'], EWHT['d'], EWHT['l'], sharp=True, ink=3)
    a.blob([(210, 140), (440, 140), (446, 610), (204, 610)], ERED['b'], ERED['d'], ERED['l'], sharp=True, ink=3)   # a red carpet
    for y in (160, 598):
        a.line([(204, y), (446, y)], 10, GILT['b'])
    a.blob(ell(cx, 250, 92, 92, 18), GILT['b'], GILT['d'], GILT['l'], ink=4)   # a gilded sun disc of Myrmidia
    for k in range(12):
        t = math.radians(k * 30)
        a.blob([(cx + math.cos(t - 0.12) * 92, 250 + math.sin(t - 0.12) * 92), (cx + math.cos(t) * 128, 250 + math.sin(t) * 128, 1), (cx + math.cos(t + 0.12) * 92, 250 + math.sin(t + 0.12) * 92)], GILT['b'], GILT['d'], GILT['l'], sharp=True, ink=2)
    a.blob(ell(cx, 250, 56, 56, 16), EWHT['b'], EWHT['d'], EWHT['l'], ink=3)
    a.blob([(cx - 8, 214), (cx + 8, 214), (cx + 8, 290), (cx - 8, 290)], STEEL['b'], STEEL['d'], STEEL['l'], sharp=True, ink=2)   # a spear and a shield in the disc
    a.blob([(cx - 8, 200), (cx, 180, 1), (cx + 8, 200)], STEEL['b'], STEEL['d'], STEEL['l'], sharp=True, ink=2)
    a.blob([(cx - 30, 330), (cx + 30, 330), (cx + 120, 400), (cx - 120, 400)], EWHT['b'], EWHT['d'], EWHT['l'], sharp=True, ink=4)   # the altar block
    a.blob(ell(cx, 460, 70, 46, 14), GILT['b'], GILT['d'], GILT['l'], ink=4)
    for sg in (-1, 1):
        a.tube([(cx + sg * 150, 150), (cx + sg * 150, 600)], 10, WOOD['b'], WOOD['d'], WOOD['l'])   # standard poles
        a.blob([(cx + sg * 150, 150), (cx + sg * 150 + sg * 40, 190), (cx + sg * 150, 230)], ERED['b'], ERED['d'], ERED['l'], sharp=True, ink=3)
    rider_on(a, HPM, 'staff', None, cx=cx, cy=540, k=0.64)
    return a


add_big('tow-est-war-altar-of-myrmidia', war_altar, (50, 100), 1.3)
import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('est', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
