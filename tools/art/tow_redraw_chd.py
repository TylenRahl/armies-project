# CHAOS DWARFS, the gaps (Armies Project 9th edition) as TOKENS, prefix chd. Draws what tow_redraw_cd.py
# (prefix cd) left as borrowed stand-ins: Warriors, Razers, Orc / Goblin / Ogre Slaves, Zealot Berzerkers, Black Orcs,
# Immortals, Bull Centaurs, Bull Centaur Renders, the Bull Centaur Lord, the Hellcannon, the Great Fire Construct, the
# Siege Giant and the named characters (Iron High Priest, Ashen Sorcerer on Cinder Bull, Black Commander,
# Unbreakable Despot, Bull Executioner, Goblin Overseer). Also the characters on the mounts they buy:
# Sorcerers of Bullfather on a Palanquin, Great Taurus, Lammasu, Bale Taurus and the Altar of Bullfather; Despots on a Great
# Taurus and Bale Taurus; the Hobgoblin Chieftain and Goblin Overseer on a Giant Wolf.
# Same dwarf figure and palettes as cd (imported). Every key is tow-chd-<entry id>[-<mount>].
#
#   python3 tools/art/tow_redraw_chd.py svg ; tools/art/token-svg/shot.sh tools/art/token-chd <h>
#   python3 tools/art/tow_redraw_chd.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-chd-big <h>
#   python3 tools/art/tow_redraw.py write chd
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, local, limb, fist, arm, legs, torso, haft, sword, spear,
                           round_shield, chain, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, BONE, IRON)
import tow_token_svg as T
from tow_token_svg4 import RH, LH, belt, great_axe_front, skull
from tow_token_lib import Sheet
from tow_humans import BLACKC, STEEL, limb3, left_free, left_shield, back_shield, both_front, flag
from tow_woc_big import Big, embed, fresh, grow
import tow_woc_big as WB
import tow_og_big as OGB
import tow_redraw_og as OG
import tow_redraw_ok as OK
import tow_redraw_cd as CD
from tow_redraw_cd import CDwarf, BRONZE, DSKIN, BEARD, FIRE, EMBER, CDWOOD, CDIRON, blunderbuss, bull_head
from tow_redraw_emp import figure
import tow_redraw_woc as W

SHEET = Sheet(os.path.join(HERE, 'token-chd'))
BIGS = Sheet(os.path.join(HERE, 'token-chd-big'))
PX = 10
S25 = (25, 25)

# ---------------------------------------------------------------- colours
OBSID = pal('#2e2c34', '#121116', '#5a5866')      # blackshard / obsidian
GILT = pal('#c89a3a', '#7a5a16', '#f0d080')
SCARL = pal('#8a1e16', '#46080a', '#c0504a')
OCHRE = pal('#8a5a26', '#4a2e10', '#b88a56')
ASH = pal('#b8b2aa', '#76706a', '#e2ded8')
DARKT = pal('#26324a', '#0e1424', '#4e5e80')      # the Darktide Axe's blade
MALICE = pal('#7a3aa0', '#3a1250', '#c08ae0')
BEARD['white'] = pal('#d8d4cc', '#9a948a', '#f4f2ee')
BEARD['ash'] = pal('#8a8680', '#4e4a46', '#b6b2ac')
BEARD['red'] = pal('#7a2a16', '#3a1008', '#b05a3a')
BULLS = [pal('#3a302a', '#1a1410', '#6a5a50'), pal('#5a3a26', '#2a1a10', '#8a6448'), pal('#2a2626', '#100e0e', '#545050')]
ORCSK = pal('#6a8a3a', '#3e5a1a', '#98b866')      # a slave orc, duller
GOBSK = pal('#86a24a', '#506a24', '#bad27c')
RAG = pal('#7a6a50', '#463a28', '#a89878')
SLAVESK = [pal('#b09a80', '#6e5a48', '#d8c4ac'), pal('#a08a74', '#62503e', '#c8b4a0')]


# ---------------------------------------------------------------- the figure: cd's dwarf with more hats and bodies
class CD2(CDwarf):
    """hat: anything CDwarf draws, or bullhelm | tallbronze | razer | topknot | priest | none;
    kind: plate (cd) | scale | coat | bare; blaze: a beard burning at its tips"""
    def __init__(self, hat='tall', plate=IRON, trim=BRONZE, beard='black', cloak=None, robe=False, kind='plate', coat=None,
                 blaze=False, horns=BONE):
        super().__init__('none', plate, trim, beard, cloak, robe)
        self.hat2, self.kind, self.coat, self.blaze, self.horns = hat, kind, coat, blaze, horns
        if hat in ('tall', 'masked', 'bald'):
            self.cdhat = hat
        if kind == 'bare':
            self.up = self.fore = self.hand = DSKIN
            self.gaunt = trim
        if kind == 'coat':
            self.up = coat

    def body(self, a):
        if self.kind == 'plate':
            return super().body(a)
        if not self.nolegs and not self.robe:
            legs(a, (176, 262), (224, 262), BLACKC, BLACKC, hipL=(182, 236), hipR=(218, 236), w=34)
        if self.kind == 'bare':
            torso(a, 200, 212, 86, 56, DSKIN)
            for s in (-1, 1):   # scars and ritual brands
                a.line([(200 + s * 30, 200), (200 + s * 56, 232)], 4, '#7a2a20')
            a.blob([(140, 246), (260, 246), (252, 276), (200, 284, 1), (148, 276)], SCARL['b'], SCARL['d'], SCARL['l'], ink=4)   # a kilt
        elif self.kind == 'scale':
            torso(a, 200, 212, 88, 58, BLACKC)
            a.blob([(140, 196), (260, 196), (250, 254), (200, 266, 1), (150, 254)], self.plate['b'], self.plate['d'], self.plate['l'])
            for j, y in enumerate((208, 224, 240)):
                for i in range(6):
                    a.blob(ell(156 + i * 18 + (j % 2) * 9, y, 7, 6, 8), self.plate['d'], '#2a1a08', None, ink=2)
        elif self.kind == 'coat':
            torso(a, 200, 212, 88, 58, self.coat)
            a.blob([(146, 198), (254, 198), (246, 262), (200, 272, 1), (154, 262)], self.coat['b'], self.coat['d'], self.coat['l'])
            a.line([(200, 200), (200, 266)], 6, self.trim['b'])
            for y in (214, 236):   # bandolier
                a.dot(180, y, 6, BRASS['b'], ink=2); a.dot(220, y, 6, BRASS['b'], ink=2)
        belt(a, 254, 76, LEATH, self.trim)

    def top(self, a):
        if self.kind == 'bare':   # bare shoulders in a bronze ring (cd's pauldrons, their iron swapped for skin)
            keep, CD.IRON = CD.IRON, DSKIN
            try:
                super().top(a)
            finally:
                CD.IRON = keep
        else:
            super().top(a)
        x, y, r = 200, 184, 34
        h = self.hat2
        if self.blaze:   # the beard's tips burning
            for dx, dy in ((-16, 2.55), (0, 2.85), (16, 2.55)):
                a.blob([(x + dx - 10, y + r * dy - 6), (x + dx, y + r * dy + 26, 1), (x + dx + 10, y + r * dy - 6)], FIRE['b'], FIRE['d'], FIRE['l'], ink=3)
        if h == 'bullhelm':   # blackshard dome, a gilt face-plate, great horns sweeping out and forward
            for s in (-1, 1):
                a.tube([(x + s * r * 0.7, y - r * 0.2), (x + s * r * 1.5, y - r * 0.55), (x + s * r * 2.0, y - r * 0.1), (x + s * r * 2.05, y + r * 0.5)], 12,
                       self.horns['b'], self.horns['d'], self.horns['l'], smoothc=True)
            a.blob(ell(x, y - r * 0.05, r * 1.02, r * 0.95, 16), OBSID['b'], OBSID['d'], OBSID['l'])
            a.blob([(x - r * 0.15, y - r * 0.9), (x, y - r * 1.7, 1), (x + r * 0.15, y - r * 0.9)], self.trim['b'], self.trim['d'], None, ink=3)   # a crest spike back
            a.blob([(x - r * 0.62, y + r * 0.1), (x + r * 0.62, y + r * 0.1), (x + r * 0.5, y + r * 0.62), (x, y + r * 0.82, 1), (x - r * 0.5, y + r * 0.62)],
                   self.trim['b'], self.trim['d'], self.trim['l'], ink=4)
            a.line([(x - r * 0.4, y + r * 0.35), (x + r * 0.4, y + r * 0.35)], 4, '#ff7a1a')
        elif h in ('tallbronze', 'razer', 'priest'):
            cone = {'tallbronze': BRONZE, 'razer': LEATH, 'priest': OBSID}[h]
            band = {'tallbronze': BLACKC, 'razer': IRON, 'priest': GILT}[h]
            tall = 2.9 if h == 'priest' else 2.3
            brim = 1.32 if h == 'razer' else 1.1
            a.blob(ell(x, y - r * 0.05, r * brim, r * 0.95 * (1.1 if h == 'razer' else 1.0), 16), (LEATH if h == 'razer' else IRON)['b'],
                   (LEATH if h == 'razer' else IRON)['d'], (LEATH if h == 'razer' else IRON)['l'])
            if h == 'priest':   # bull horns from the hat's base
                for s in (-1, 1):
                    a.tube([(x + s * r * 0.7, y - r * 0.3), (x + s * r * 1.4, y - r * 0.9), (x + s * r * 1.5, y - r * 1.6)], 11, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
            a.blob([(x - r * 0.75, y - r * 0.1), (x - r * 0.35, y - r * tall * 0.7), (x, y - r * tall, 1), (x + r * 0.35, y - r * tall * 0.7), (x + r * 0.75, y - r * 0.1)],
                   cone['b'], cone['d'], cone['l'])
            for t in ((0.5, 1.1, 1.7) if h == 'priest' else (0.5, 1.1)):
                a.line([(x - r * 0.75 * (1 - t / tall), y - r * t), (x + r * 0.75 * (1 - t / tall), y - r * t)], 6, band['b'])
            if h == 'razer':   # brass goggles pushed up on the brim
                for s in (-1, 1):
                    a.dot(x + s * 13, y - r * 0.05, 8, BRASS['b'], ink=3); a.dot(x + s * 13, y - r * 0.05, 4, '#ffb04a')
        elif h == 'topknot':   # shaven head, one long braid burning at its end
            a.blob(ell(x, y - r * 0.05, r * 0.8, r * 0.76, 14), DSKIN['b'], DSKIN['d'], DSKIN['l'])
            a.line([(x - r * 0.5, y - r * 0.1), (x + r * 0.5, y - r * 0.1)], 4, '#7a2a20')
            a.tube([(x, y - r * 0.5), (x + 10, y - r * 1.2), (x - 4, y - r * 1.8)], 14, BEARD['red']['b'], BEARD['red']['d'], BEARD['red']['l'], smoothc=True)
            a.blob([(x - 16, y - r * 1.75), (x - 4, y - r * 2.6, 1), (x + 12, y - r * 1.75)], FIRE['b'], FIRE['d'], FIRE['l'], ink=3)


def pic(B, act, back=None, after=None, pre=None, flagp=None):
    def draw():
        a = Art(); a.shadow()
        B.back(a)
        if flagp:
            flag(a, *flagp)
        if back:
            back(a, B)
        B.body(a)
        if pre:
            pre(a, B)
        act(a, B)
        B.top(a)
        if after:
            after(a, B)
        return a
    return draw


def kit(B, weapon, shield=False, role=None):
    """cd's kits (blunderbuss too) and figure() command roles"""
    return CD.cd_figure(B, weapon, shield, role)


def regiment(base, looks, kits, roles_weapon=None, size=S25, maker=kit):
    """kits = [(weapon, shield, suffix)]; the first is the main picture; mix looks for every kit"""
    for weapon, sh, suf in kits:
        SHEET.add(base + suf, maker(looks[0], weapon, sh), size)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{base}{suf}#v{i}', maker(L, weapon, sh), size)
    if roles_weapon:
        w, sh = roles_weapon
        for role in ('champion', 'standard', 'musician'):
            SHEET.add(f'{base}-{role}', maker(looks[0], w, sh if role == 'champion' else False, role), size)


# ---- Warriors: bronze scale, tall bronze hats, axes, spears, great axes
WARR = [CD2('tallbronze', BRONZE, BRONZE, 'black', kind='scale'), CD2('tallbronze', BRONZE, BRONZE, 'curl', kind='scale'),
        CD2('tall', BRONZE, BRONZE, 'black', kind='scale')]
for B_ in WARR:
    B_.shield_face, B_.shield_rim = BRONZE, BLACKC
    B_.flag = (BRONZE, None)
regiment('tow-chd-warriors', WARR, [('axe', 0, ''), ('axe', 1, '-shield'), ('spear', 0, '-spear'), ('spear', 1, '-spear-shield'),
                                     ('greataxe', 0, '-great'), ('greataxe', 1, '-great-shield')], ('axe', True))

# ---- Razers: leather coats, wide-brimmed hats with goggles, blunderbusses
RAZ = [CD2('razer', None, BRASS, 'curl', kind='coat', coat=OCHRE), CD2('razer', None, BRASS, 'black', kind='coat', coat=SCARL),
       CD2('razer', None, BRASS, 'curl', kind='coat', coat=pal('#5a4a3a', '#2a2018', '#8a7a68'))]
for B_ in RAZ:
    B_.flag = (OCHRE, None)


def razer(B, weapon, sh, role=None):
    if role:
        return figure(B, 'axe', sh, role)

    def draw():
        a = CD.cd_figure(B, 'blunderbuss', False)()
        for i, (dx, dy, r) in enumerate(((-16, 380, 10), (16, 382, 9))):   # smoke at the muzzle
            a.blob(ell(164 + dx, dy - 4, r, r * 0.8, 10), '#d8d4cc', '#9a948a', '#f4f2ee', ink=2)
        return a
    return draw


regiment('tow-chd-razers', RAZ, [('blunderbuss', 0, '')], ('axe', False), maker=razer)

# ---- Immortals: blackshard plate, bull-horned helms with gilt face-plates, great axes
IMM = [CD2('bullhelm', OBSID, GILT, 'black'), CD2('bullhelm', OBSID, GILT, 'curl'), CD2('bullhelm', OBSID, BRONZE, 'black')]
for B_ in IMM:
    B_.gaunt = OBSID
    B_.flag = (OBSID, GILT)


def imm_kit(B, weapon, sh, role=None):
    if role:
        return figure(B, 'greataxe' if role != 'champion' else 'axe', sh, role)
    return pic(B, lambda a, B: both_front(a, B, lambda: great_axe_front(a, OBSID, BLACKC, 1.15)))


regiment('tow-chd-immortals', IMM, [('greataxe', 0, '')], ('axe', True), maker=imm_kit)

# ---- Zealot Berzerkers: bare-chested, shaven, blazing beards, an axe in each hand
ZEAL = [CD2('topknot', None, BRONZE, 'red', kind='bare', blaze=True), CD2('topknot', None, BRONZE, 'black', kind='bare', blaze=True),
        CD2('bald', None, BRONZE, 'red', kind='bare', blaze=True)]
for B_ in ZEAL:
    B_.flag = (SCARL, None)


def zeal_kit(B, weapon, sh, role=None):
    if role:
        return figure(B, 'paired' if role == 'champion' else 'axe', False, role)
    return figure(B, 'paired', False)


regiment('tow-chd-zealot-berzerkers', ZEAL, [('paired', 0, '')], ('paired', False), maker=zeal_kit)


# ---- Orc Slaves: bare grey-green orcs in iron collars and chains
def collar(a, x=200, y=214, w=40, chain_to=((236, 200), (262, 160), (250, 120))):
    a.tube([(x - w, y - 8), (x, y + 6), (x + w, y - 8)], 14, IRON['b'], IRON['d'], IRON['l'], smoothc=True)
    a.dot(x + w * 0.6, y - 2, 7, IRON['l'], ink=3)
    chain(a, [(x + w * 0.6, y - 2)] + list(chain_to), METAL, 5)


class SlaveOrc(OG.Orc):
    def top(self, a):
        super().top(a)
        collar(a, 200, 222, 44, ((246, 212), (278, 170), (266, 120)))


class SlaveGob(OG.Gob):
    def body(self, a):
        if not self.nolegs:
            legs(a, (178, 270), (222, 270), GOBSK, LEATH, hipL=(184, 236), hipR=(216, 236), w=26)
        torso(a, 200, 210, 64, 52, RAG)
        a.line([(150, 196), (250, 236)], 6, RAG['d'])
        belt(a, 244, 60, LEATH, IRON)

    def top(self, a):
        x, y = 200, 186
        for s in (-1, 1):
            a.blob([(x + s * 26, y), (x + s * 74, y - 22, 1), (x + s * 30, y + 16)], GOBSK['b'], GOBSK['d'], GOBSK['l'])
        a.blob(ell(x, y - 2, 34, 32, 12), GOBSK['b'], GOBSK['d'], GOBSK['l'])   # a bald head
        a.blob(ell(x, y + 22, 30, 24, 12), GOBSK['b'], GOBSK['d'], GOBSK['l'])
        a.blob([(x - 9, y + 26), (x, y + 26 + 34 * self.nose, 1), (x + 9, y + 26)], OG.NOSE['b'], OG.NOSE['d'], OG.NOSE['l'], ink=4)
        for s in (-1, 1):
            a.dot(x + s * 13, y + 24, 4.2, '#ff2a12')
        collar(a, 200, 226, 34, ((228, 214), (252, 180), (244, 140)))


OSL = [SlaveOrc('bald', None, skin=ORCSK, belly=RAG), SlaveOrc('mohawk', None, skin=ORCSK, belly=RAG, jaw=True), SlaveOrc('scar', None, skin=ORCSK, belly=RAG)]
for B_ in OSL:
    B_.shield_face, B_.shield_rim = WOOD, IRON


def og_kit(B, weapon, sh, role=None):
    return OG.figure(B, weapon, sh, role)


regiment('tow-chd-orc-slaves', OSL, [('hand', 0, ''), ('hand', 1, '-shield'), ('spear', 0, '-spear'), ('spear', 1, '-spear-shield'),
                                      ('paired', 0, '-paired'), ('great', 0, '-great')], maker=og_kit)
GSL = [SlaveGob(False, 0, 1.0), SlaveGob(False, 0, 1.3), SlaveGob(False, 0, 0.85)]
regiment('tow-chd-goblin-slaves', GSL, [('hand', 0, ''), ('hand', 1, '-shield'), ('spear', 0, '-spear'), ('spear', 1, '-spear-shield')], maker=og_kit)


# ---- Black Orcs in the Dawi Fire's service: blackened iron with bronze bands, bull-horned caps, the brand of Bullfather
class CDBlackOrc(OG.Orc):
    def body(self, a):
        super().body(a)
        a.line([(150, 214), (250, 214)], 8, BRONZE['b'])
        bull_head(a, 200, 228, 0.32, BRONZE)

    def top(self, a):
        super().top(a)
        for x in (130, 270):   # bronze rims on the pads
            a.tube([(x - 30, 196), (x, 206), (x + 30, 196)], 7, BRONZE['b'], BRONZE['d'], None, smoothc=True)


BLK = [CDBlackOrc('scar', 'iron', 'horned', skin=OG.DGREEN, plate=CDIRON), CDBlackOrc('bald', 'iron', 'horned', skin=OG.DGREEN, plate=CDIRON, jaw=True),
       CDBlackOrc('mohawk', 'iron', None, skin=OG.DGREEN, plate=CDIRON)]
for B_ in BLK:
    B_.shield_face, B_.shield_rim = BLACKC, BRONZE
regiment('tow-chd-black-orcs', BLK, [('hand', 0, ''), ('hand', 1, '-shield'), ('spear', 0, '-spear'), ('spear', 1, '-spear-shield'),
                                      ('paired', 0, '-paired'), ('great', 0, '-great'), ('great', 1, '-great-shield')], ('hand', True), maker=og_kit)


# ---- Ogre Slaves: 40 x 40, bare-chested ogres in iron collars, chains, rag loincloths
class SlaveOgre(OK.Ogre):
    def body(self, a):
        if not self.nolegs:
            legs(a, (172, 272), (228, 272), RAG, LEATH, hipL=(180, 238), hipR=(220, 238), w=38)
        torso(a, 200, 214, 92, 74, self.sk)
        a.blob(ell(200, 242, 60, 42, 14), self.sk['b'], self.sk['d'], self.sk['l'])   # the gut, bare
        a.line([(170, 230), (196, 252)], 4, '#7a2a20'); a.line([(232, 226), (210, 250)], 4, '#7a2a20')   # whip scars
        belt(a, 278, 80, RAG, IRON)

    def top(self, a):
        super().top(a)
        collar(a, 200, 240, 54, ((256, 228), (296, 170), (280, 112)))
        for s in (-1, 1):   # manacles on the arms
            a.blob(ell(200 + s * 80, 214, 18, 10, 10), IRON['b'], IRON['d'], IRON['l'], ink=3)


OGS = [SlaveOgre(0, cloth=RAG, hat='bare'), SlaveOgre(1, cloth=RAG, hat='bare'), SlaveOgre(2, cloth=RAG, hat='topknot')]
for B_ in OGS:
    B_.shield_face, B_.shield_rim = WOOD, IRON


def ogre_kit(B, weapon, sh, role=None):
    return OK.big_ogre(B, weapon, sh, role)


for weapon, sh, suf in (('hammer', 0, ''), ('hammer', 1, '-shield'), ('paired', 0, '-paired'), ('greataxe', 0, '-great')):
    SHEET.add('tow-chd-ogre-slaves' + suf, ogre_kit(OGS[0], weapon, sh), (40, 40), 1.6, (640, 640))
    for i, L in enumerate(OGS[1:], 1):
        SHEET.add(f'tow-chd-ogre-slaves{suf}#v{i}', ogre_kit(L, weapon, sh), (40, 40), 1.6, (640, 640))


# ================================================================ characters on foot
CH = {}   # entry id -> (B, draw): the drawing a mounted picture embeds again


def char(eid, B, act, back=None, after=None, pre=None, sheet=True, flagp=None):
    f = pic(B, act, back, after, pre, flagp)
    CH[eid] = (B, f)
    if sheet:
        SHEET.add(f'tow-chd-{eid}', f, S25)


def fire_hand(a, B, H=(296, 280), S_=(270, 194), E=(306, 236)):
    limb3(a, B, S_, E, H)
    a.blob([(H[0] - 20, H[1] + 20), (H[0] - 10, H[1] - 8), (H[0], H[1] + 8), (H[0] + 6, H[1] - 28, 1), (H[0] + 14, H[1] + 6), (H[0] + 24, H[1] - 12, 1),
            (H[0] + 26, H[1] + 24), (H[0] + 4, H[1] + 40)], FIRE['b'], FIRE['d'], FIRE['l'])
    fist(a, H, 18, B.hand, (0, 1))


def sorc_act(a, B, head=FIRE, haftp=IRON):
    limb3(a, B, (130, 194), (96, 226), (84, 270))
    haft(a, (88, 150), (78, 356), 11, haftp)
    a.blob([(66, 350), (90, 350), (96, 380), (78, 396, 1), (60, 380)], head['b'], head['d'], head['l'])
    fist(a, (84, 270), 18, B.hand, (0, 1))
    fire_hand(a, B)


# the Sorcerers of Bullfather (rider for their mounts): cd's sorcerer, robe and tall hat, a staff and a burning hand
SORC = CD2('tall', None, BRONZE, 'curl', cloak=RED, robe=True)
SORC.hand = DSKIN
char('sorcerers-of-bullfather', SORC, sorc_act, sheet=False)
# the Despots (rider for their mounts): cd's castellan, masked, gilt, an axe and shield
DESP = CD2('masked', IRON, GOLD, 'curl', cloak=RED)
CH['despots'] = (DESP, figure(DESP, 'axe', True))


# ---- Iron High Priest: the ancient High Priest, white-bearded, the lower body an iron engine on piston legs,
#      a boiler smoking on his back, the Black Hammer of Bullfather
class Iron High Priest(CD2):
    def body(self, a):
        if not self.nolegs:
            for s in (-1, 1):   # piston legs: iron rods, bronze joints, splayed feet
                a.tube([(200 + s * 24, 236), (200 + s * 44, 262), (200 + s * 40, 292)], 18, CDIRON['b'], CDIRON['d'], CDIRON['l'])
                a.dot(200 + s * 44, 262, 10, BRONZE['b'], ink=3)
                a.blob(ell(200 + s * 40, 298, 20, 12, 10), IRON['b'], IRON['d'], IRON['l'], ink=4)
        a.blob(ell(200, 240, 70, 40, 14), CDIRON['b'], CDIRON['d'], CDIRON['l'])   # the iron engine-belly
        a.blob(ell(200, 248, 22, 14, 10), FIRE['b'], FIRE['d'], FIRE['l'], ink=3)   # its furnace door
        super().body(a)


def ast_back(a, B):
    a.blob(ell(200, 128, 56, 42, 14), BRONZE['b'], BRONZE['d'], BRONZE['l'])   # the boiler on his back
    for x in (176, 224):
        a.blob(ell(x, 96, 14, 14, 10), CDIRON['b'], CDIRON['d'], None, ink=3)
        a.blob(ell(x, 74, 16, 14, 10), '#cfcac2', '#8a857e', '#f0ece6', ink=2)   # steam


def ast_act(a, B):
    H = (98, 290)
    limb3(a, B, (134, 194), (92, 238), H)
    u = unit((-0.1, 1))
    haft(a, add(H, u, -24), add(H, u, 86), 13, OBSID)
    f = local(add(H, u, 86), u, 1)
    a.blob([(*f(-22, -40), 1), (*f(22, -40), 1), (*f(22, 40), 1), (*f(-22, 40), 1)], OBSID['b'], OBSID['d'], OBSID['l'], sharp=True)
    a.blob(ell(*f(0, 0), 12, 12, 10), FIRE['b'], FIRE['d'], FIRE['l'], ink=3)   # the glowing rune on the hammer
    fist(a, H, 19, IRON, (0, 1))   # the iron hand
    fire_hand(a, B)


AST = Iron High Priest('priest', IRON, GILT, 'white', cloak=SCARL, robe=False)
AST.plate = OBSID
char('iron-high-priest', AST, ast_act, back=ast_back)


# ---- Black Commander: the Armour of the Forge (black), the Obsidian Axe, the Chaos Runeshield; his beard burning
def zh_act(a, B):
    H = (96, 288)
    limb3(a, B, (132, 194), (90, 238), H)
    haft(a, (H[0] + 6, H[1] - 24), (H[0] - 14, H[1] + 76), 12, BLACKC)
    T.axe_head(a, (H[0] - 10, H[1] + 60), unit((-0.2, 1)), 1, 1.25, OBSID)
    a.line([(H[0] - 34, H[1] + 70), (H[0] - 20, H[1] + 96)], 4, '#c04af0')   # the glassy edge
    fist(a, H, B.fr, B.hand, (0, 1))
    left_shield(a, B, 54)
    for i in range(3):   # red runes on the shield
        a.line([(268 + i * 12, 264), (276 + i * 12, 290)], 5, '#ff3b1f')


ZH = CD2('tall', OBSID, GILT, 'black', cloak=pal('#2a1a1a', '#100808', '#5a3a3a'), blaze=True)
ZH.shield_face, ZH.shield_rim = OBSID, GILT
ZH.gaunt = OBSID
char('black-commander', ZH, zh_act)


# ---- Unbreakable Despot: Captain of the Immortals, a gilt bull-helm, gilt-edged blackshard, a huge great axe
RYK = CD2('bullhelm', OBSID, GILT, 'curl', cloak=SCARL, horns=GILT)
RYK.gaunt = OBSID
char('unbreakable-despot', RYK, lambda a, B: both_front(a, B, lambda: great_axe_front(a, GILT, BLACKC, 1.35)))


# ---- Goblin Overseer: a hobgoblin in mail, a dark hooded cloak, the Blade of Malice (a wavy, purple-glowing knife), a shield
class Hob(OG.Gob):
    """cd's hobgoblin with a hat: 'helm' (a tall pointed iron helm, a plume), 'hood' (a dark cowl), 'cap' (gob's leather cap)"""
    def __init__(self, hat='cap', nose=1.0, coat=None, mail=False):
        super().__init__(False, 0, nose)
        self.hat, self.coat, self.mail = hat, coat, mail

    def body(self, a):
        if not self.nolegs:
            legs(a, (178, 270), (222, 270), OG.GOB, LEATH, hipL=(184, 236), hipR=(216, 236), w=26)
        torso(a, 200, 210, 64, 52, self.coat or OG.TUNIC)
        if self.mail:
            for j, y in enumerate((198, 212, 226)):
                for i in range(5):
                    a.dot(160 + i * 20 + (j % 2) * 10, y, 5, METAL['d'], ink=1)
        belt(a, 244, 60, LEATH, BRASS)

    def top(self, a):
        x, y = 200, 186
        if self.hat == 'cap':
            return super().top(a)
        for s in (-1, 1):
            a.blob([(x + s * 26, y), (x + s * 74, y - 22, 1), (x + s * 30, y + 16)], OG.GOB['b'], OG.GOB['d'], OG.GOB['l'])
        a.blob(ell(x, y + 22, 30, 24, 12), OG.GOB['b'], OG.GOB['d'], OG.GOB['l'])
        a.blob([(x - 9, y + 26), (x, y + 26 + 34 * self.nose, 1), (x + 9, y + 26)], OG.NOSE['b'], OG.NOSE['d'], OG.NOSE['l'], ink=4)
        for s in (-1, 1):
            a.dot(x + s * 13, y + 24, 4.2, '#ff2a12')
        if self.hat == 'hood':
            p = pal('#3a1a22', '#1a0a10', '#6a3a46')
            a.blob([(x - 38, y + 14), (x - 40, y - 20), (x - 18, y - 46), (x, y - 70, 1), (x + 18, y - 46), (x + 40, y - 18), (x + 38, y + 14), (x, y + 4)], p['b'], p['d'], p['l'])
        elif self.hat == 'helm':
            a.blob([(x - 36, y + 10), (x - 34, y - 22), (x, y - 40), (x + 34, y - 22), (x + 36, y + 10), (x, y)], IRON['b'], IRON['d'], IRON['l'])
            a.blob([(x - 12, y - 30), (x, y - 92, 1), (x + 12, y - 30)], IRON['b'], IRON['d'], IRON['l'], ink=4)   # the tall point
            a.tube([(x, y - 80), (x + 22, y - 100), (x + 44, y - 92)], 10, SCARL['b'], SCARL['d'], SCARL['l'], smoothc=True)   # a plume
            for s in (-1, 1):
                a.blob(ell(x + s * 46, y + 34, 22, 16, 10), FUR['b'], FUR['d'], FUR['l'])   # fur collar


def malice(a, B):
    H = (114, 282)
    OG.limb3(a, B, (134, 194), (98, 236), H)
    u = unit((-0.15, 1)); f = local(H, u, 1)
    pts = [f(0, -6)] + [f(10 + i * 12, (-8 if i % 2 else -3)) for i in range(7)] + [(*f(100, 0), 1)] + [f(10 + i * 12, (8 if i % 2 else 3)) for i in reversed(range(7))] + [f(0, 6)]
    a.blob(pts, MALICE['b'], MALICE['d'], MALICE['l'], ink=3)
    a.tube([f(-14, 0), f(0, 0)], 8, LEATH['b'], LEATH['d'])
    fist(a, H, B.fr, B.hand, (0, 1))
    OG.left_shield(a, B, 44)


def gob_pic(B, act):
    def draw():
        a = Art(); a.shadow()
        B.body(a); act(a, B); B.top(a)
        grow(a, 0.82, 200, 236)
        return a
    return draw


GORD = Hob('hood', 1.2, coat=pal('#4a4a52', '#22222a', '#7a7a86'), mail=True)
GORD.shield_face, GORD.shield_rim = pal('#3a1a22', '#1a0a10', '#6a3a46'), IRON
CH['goblin-overseer'] = (GORD, gob_pic(GORD, malice))
SHEET.add('tow-chd-goblin-overseer', CH['goblin-overseer'][1], S25)
# the Hobgoblin Chieftain (rider for his wolf): a tall iron helm, a plume and fur collar, a curved blade and shield
CHIEF = Hob('helm', 1.1, coat=pal('#6a2a1a', '#34120a', '#9a5a46'), mail=True)
CHIEF.shield_face, CHIEF.shield_rim = pal('#6a2a1a', '#34120a', '#9a5a46'), IRON


# ---- the Sorcerer-Prophet on the Altar of Bullfather: a black altar block with a bronze bull idol and a fire bowl behind him,
#      two Altar Guards with great axes at its corners (25 x 25: the game fields it on the Sorcerer's own base)
def altar():
    a = Art(); a.shadow(200, 210, 170, 150)
    a.blob([(96, 30), (304, 30), (316, 176), (84, 176)], BLACKC['b'], BLACKC['d'], BLACKC['l'], sharp=True)
    for y in (60, 150):
        a.line([(92, y), (308, y)], 8, BRONZE['b'])
    a.blob(ell(200, 64, 50, 26, 12), BRONZE['b'], BRONZE['d'], BRONZE['l'])   # the fire bowl
    a.blob([(164, 66), (176, 30), (190, 50), (200, 14, 1), (212, 48), (226, 28, 1), (236, 66)], FIRE['b'], FIRE['d'], FIRE['l'])
    bull_head(a, 200, 118, 0.62, BRONZE)
    for x in (110, 290):   # chains with a slave's manacles
        chain(a, [(x, 150), (x + (20 if x < 200 else -20), 190)], METAL, 5)
    for x in (72, 328):
        G = CD2('tall', IRON, BRONZE, 'black'); G.nolegs = True
        embed(a, figure(G, 'greataxe', False)(), x, 300, 200, 220, 0.42, drop_shadow=True)
    B, f = CH['sorcerers-of-bullfather']
    embed(a, f(), 200, 250, 200, 220, 0.8, drop_shadow=True)
    return a


SHEET.add('tow-chd-sorcerers-of-bullfather-altar-of-bullfather', altar, S25)


# ================================================================ BIG sheet
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def add_big(key, fn, base, ov=1.6, size=None):
    BIGS.add(key, fn, base, ov, size or canvas(base, ov))


def ride(a, eid, cx, cy, k=1.0):
    """embed character eid's drawing, legs off, as a rider"""
    B, f = CH[eid]
    B.nolegs = True
    try:
        art = f()
    finally:
        B.nolegs = False
    embed(a, art, cx, cy, 200, 220, k, drop_shadow=True)


# ---- bull centaurs: a bull's body drawn in a 400 x 800 design frame, stretched (kx, ky) onto the real canvas,
#      a Chaos Dwarf's upper body at the front
def centaur(B, act_or_kit, W_, H_, kx, ky, coat, k_fig, barding=None, horns=False, flagp=None, extra=None):
    def draw():
        a = Big(W_, H_)
        cx = W_ / 2
        X = lambda v: cx + v * kx
        Y = lambda v: 30 + v * ky
        a.shadow(cx, Y(380), 120 * kx, 300 * ky)
        a.tube([(X(0), Y(200)), (X(14), Y(130)), (X(-6), Y(70))], 16 * kx, coat['b'], coat['d'], coat['l'], smoothc=True)   # the tail
        a.blob(ell(X(-6), Y(62), 14 * kx, 18 * ky, 10), coat['d'], '#0e0a08', None, ink=3)
        for hip, paw in (((-60, 230), (-88, 170)), ((60, 230), (88, 170)), ((-70, 450), (-120, 650)), ((70, 450), (120, 650))):
            limb(a, (X(hip[0]), Y(hip[1])), (X(paw[0]), Y(paw[1])), 40 * kx, 28 * kx, coat)
            a.blob(ell(X(paw[0]), Y(paw[1]), 16 * kx, 13 * kx, 10), BRONZE['b'], BRONZE['d'], None, ink=4)   # bronze-shod hooves
        a.blob(ell(X(0), Y(360), 100 * kx, 180 * ky, 16), coat['b'], coat['d'], coat['l'])
        if barding:   # iron barding plates over the bull's back, bronze-riveted
            a.blob(ell(X(0), Y(370), 86 * kx, 150 * ky, 16), barding['b'], barding['d'], barding['l'])
            for v in (290, 370, 450):
                a.line([(X(-80), Y(v)), (X(80), Y(v))], 8 * kx, BRONZE['b'])
            for v in (250, 330, 410, 490):
                a.dot(X(0), Y(v), 6 * kx, BRONZE['l'], ink=2)
        if extra:
            extra(a, X, Y)
        B.nolegs = True
        try:
            f = act_or_kit()
        finally:
            B.nolegs = False
        embed(a, f, cx, Y(490), 200, 220, k_fig, drop_shadow=True)
        # (2026-11-27, rdb run) the front legs' lower halves and hooves drawn again OVER the dwarf, striding out past his
        # arms: drawn only under him they were hidden behind the arms and weapons
        for s in (-1, 1):
            knee, hoof = (X(s * 104), Y(560)), (X(s * 128), Y(660))
            limb(a, knee, hoof, 34 * kx, 26 * kx, coat)
            a.blob(ell(hoof[0], hoof[1], 17 * kx, 14 * kx, 10), BRONZE['b'], BRONZE['d'], None, ink=4)
        return a
    return draw


BCL = [CD2('tall', IRON, BRONZE, 'curl'), CD2('tall', BRONZE, BRONZE, 'black', kind='scale'), CD2('masked', IRON, BRONZE, 'black')]
for B_ in BCL:
    B_.flag = (RED, None)
S2550 = ((25, 50), 1.6, (400, 800))
S5075 = ((50, 75), 1.3, (650, 975))


def bc(B, weapon, sh, role, coat, base, barding=None):
    (W_, H_) = base[2]
    kx, ky = (1.0, 0.95) if W_ == 400 else (1.55, 1.12)
    kf = 1.0 if W_ == 400 else 1.5
    return centaur(B, kit(B, weapon, sh, role), W_, H_, kx, ky, coat, kf, barding)


for weapon, sh, suf in (('axe', 0, ''), ('axe', 1, '-shield'), ('paired', 0, '-paired'), ('greataxe', 0, '-great'), ('greataxe', 1, '-great-shield')):
    add_big('tow-chd-bull-centaurs' + suf, bc(BCL[0], weapon, sh, None, BULLS[0], S2550), *S2550)
    for i in (1, 2):
        add_big(f'tow-chd-bull-centaurs{suf}#v{i}', bc(BCL[i], weapon, sh, None, BULLS[i], S2550), *S2550)
for role in ('champion', 'standard', 'musician'):
    add_big(f'tow-chd-bull-centaurs-{role}', bc(BCL[0], 'axe', role == 'champion', role, BULLS[0], S2550), *S2550)

# Renders: 50 x 75, heavier, iron barding, the masked helm, shields
RND = [CD2('masked', IRON, BRONZE, 'black'), CD2('masked', IRON, GILT, 'curl'), CD2('tall', IRON, BRONZE, 'black')]
for B_ in RND:
    B_.flag = (RED, None)
for weapon, sh, suf in (('axe', 1, ''), ('paired', 0, '-paired'), ('greataxe', 0, '-great'), ('greataxe', 1, '-great-shield')):
    add_big('tow-chd-bull-centaur-renders' + suf, bc(RND[0], weapon, sh, None, BULLS[2], S5075, CDIRON), *S5075)
    for i in (1, 2):
        add_big(f'tow-chd-bull-centaur-renders{suf}#v{i}', bc(RND[i], weapon, sh, None, BULLS[i - 1], S5075, CDIRON), *S5075)
for role in ('champion', 'standard', 'musician'):
    add_big(f'tow-chd-bull-centaur-renders-{role}', bc(RND[0], 'axe', True, role, BULLS[2], S5075, CDIRON), *S5075)

# the Bull Centaur Lord: a gilt helm and gilt barding, a heavy axe and shield
TAUR = CD2('bullhelm', GILT, GILT, 'black', horns=BONE)
TAUR.shield_face, TAUR.shield_rim = BLACKC, GILT
add_big('tow-chd-bull-centaur-lord', centaur(TAUR, kit(TAUR, 'axe', True), 650, 975, 1.55, 1.12, BULLS[1], 1.55, GILT), *S5075)


# Bull Executioner: a black bull, light armour, the Mask of the Executioner (a blank iron mask, a hood), the Darktide Axe
class Exec(CD2):
    def top(self, a):
        super().top(a)
        x, y, r = 200, 184, 34
        a.blob(ell(x, y - 2, r * 1.0, r * 0.95, 14), SCARL['d'], '#200404', SCARL['b'])   # the hood
        a.blob([(x - r * 0.7, y + r * 0.05), (x + r * 0.7, y + r * 0.05), (x + r * 0.55, y + r * 0.7), (x, y + r * 0.9, 1), (x - r * 0.55, y + r * 0.7)],
               IRON['b'], IRON['d'], IRON['l'], ink=4)   # the iron mask
        for s in (-1, 1):
            a.blob(ell(x + s * r * 0.3, y + r * 0.35, 6, 3, 8), '#0b0b0b', '#000', None, ink=0)
            a.dot(x + s * r * 0.3, y + r * 0.35, 2.4, '#ff3b1f')
        for s in (-1, 1):   # the bull horns of a centaur lord out of the hood
            a.tube([(x + s * r * 0.75, y - r * 0.2), (x + s * r * 1.5, y - r * 0.6), (x + s * r * 1.7, y - r * 1.3)], 12, BONE['b'], BONE['d'], BONE['l'], smoothc=True)


SHAR = Exec('none', LEATH, IRON, 'black', kind='plate')
SHAR.cdhat = 'none'
add_big('tow-chd-bull-executioner', centaur(SHAR, pic(SHAR, lambda a, B: both_front(a, B, lambda: great_axe_front(a, DARKT, BLACKC, 1.35))),
                                                   650, 975, 1.55, 1.12, BULLS[2], 1.55), *S5075)


# ---- the Great Taurus and the Bale Taurus: a winged bull wreathed in flame, drawn head DOWN on woc's 650 x 1083 frame
def taurus(rider=None, bale=False, rk=None):
    rk = rk or (1.55 if bale else 1.3)
    coat = pal('#4a2416', '#200c06', '#7a4a30') if not bale else pal('#2a1a16', '#0e0806', '#5a3a30')
    wingp = pal('#7a2a10', '#3a1006', '#c05a2a') if not bale else pal('#3a1a10', '#160804', '#8a3a1a')
    t = Big(650, 1083)
    cx = 325
    t.shadow(cx, 560, 230, 400)
    t.tube([(cx, 440), (cx + 26, 330), (cx - 10, 250)], 22, coat['b'], coat['d'], coat['l'], smoothc=True)
    t.blob([(cx - 34, 270), (cx - 20, 200), (cx - 4, 236), (cx + 6, 170, 1), (cx + 18, 240), (cx + 30, 200, 1), (cx + 24, 272)], FIRE['b'], FIRE['d'], FIRE['l'])   # the burning tail tuft
    for hip, paw in (((cx - 74, 470), (cx - 130, 400)), ((cx + 74, 470), (cx + 130, 400)), ((cx - 74, 720), (cx - 130, 800)), ((cx + 74, 720), (cx + 130, 800))):
        limb(t, hip, paw, 70, 48, coat)
        t.blob(ell(paw[0], paw[1], 30, 24, 10), BRONZE['b'], BRONZE['d'], None, ink=4)   # bronze-shod hooves
        t.blob(ell(paw[0], paw[1] + 6, 20, 12, 10), FIRE['b'], FIRE['d'], None, ink=2)   # burning at every step
    t.blob(ell(cx, 590, 140, 220, 16), coat['b'], coat['d'], coat['l'])
    WB.wings(t, cx, 560, p=wingp)
    for y in range(470, 720, 50):   # flames along the spine
        t.blob([(cx - 20, y + 20), (cx - 6, y - 26), (cx, y - 4), (cx + 10, y - 40, 1), (cx + 22, y + 20)], FIRE['b'], FIRE['d'], FIRE['l'], ink=3)
    t.tube([(cx, 760), (cx, 850)], 120, coat['b'], coat['d'], coat['l'])   # the neck
    # the head: a broad brow, great horns sweeping out and forward, a bronze nose ring, fire at the nostrils
    x, y = cx, 900
    hk = 1.25 if bale else 1.0
    for s in (-1, 1):
        t.tube([(x + s * 60, y - 30), (x + s * 150 * hk, y - 70), (x + s * 210 * hk, y - 20), (x + s * 200 * hk, y + 50)], 26, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
    t.blob([(x - 80, y - 50), (x + 80, y - 50), (x + 66, y + 70), (x, y + 120, 1), (x - 66, y + 70)], coat['b'], coat['d'], coat['l'])
    for s in (-1, 1):
        t.blob(ell(x + s * 34, y + 6, 13, 10, 10), FIRE['b'], FIRE['d'], FIRE['l'], ink=3)
        t.blob([(x + s * 18, y + 116), (x + s * 34, y + 170, 1), (x + s * 44, y + 112)], FIRE['b'], FIRE['d'], FIRE['l'], ink=3)
    t.blob(ell(x, y + 104, 26, 16, 10), GOLD['b'], GOLD['d'], None, ink=3)
    if bale:   # bronze armour plates on the Bale Taurus's brow and flanks
        t.blob([(x - 50, y - 46), (x + 50, y - 46), (x + 36, y + 30), (x - 36, y + 30)], BRONZE['b'], BRONZE['d'], BRONZE['l'], ink=4)
    if rider:
        t.blob([(cx - 70, 500), (cx + 70, 500), (cx + 76, 640), (cx - 76, 640)], SCARL['b'], SCARL['d'], SCARL['l'], sharp=True, ink=4)
        ride(t, rider, cx, 580, rk)
    return t


def taurus_mount(rider, bale=False):
    def draw():
        t = taurus(rider, bale)
        if bale:   # 50 x 100 at 1.3 = 650 x 1300
            a = Big(650, 1300)
            a.shadow(325, 660, 250, 520)
            embed(a, t, 325, 640, 325, 541, 0.95, drop_shadow=True)
        else:      # 50 x 50 at 1.6 = 800 x 800
            a = Big(800, 800)
            a.shadow(400, 410, 300, 300)
            embed(a, t, 400, 400, 325, 541, 0.72, drop_shadow=True)
        return a
    return draw


# ---- the Lammasu (cd's, on 50 x 50) with a rider
def lammasu_mount(rider):
    def draw():
        t = Big(650, 1083)
        cx = 325
        t.shadow(cx, 560, 230, 400)
        BR = pal('#b07a3a', '#5e3a12', '#e0a862')
        t.tube([(cx, 440), (cx + 30, 330), (cx - 10, 230), (cx + 20, 160)], 22, BR['b'], BR['d'], BR['l'], smoothc=True)
        t.blob(ell(cx + 20, 150, 40, 40, 12), IRON['b'], IRON['d'], IRON['l'])
        WB.four_legs(t, cx, BR, BONE)
        t.blob(ell(cx, 580, 110, 190, 16), BR['b'], BR['d'], BR['l'])
        WB.wings(t, cx, p=pal('#3a2a30', '#1a1216', '#6a5058'))
        t.tube([(cx, 740), (cx, 830)], 100, BR['b'], BR['d'], BR['l'])
        x, y = cx, 880
        t.blob([(x - 70, y + 10), (x - 80, y + 90), (x - 40, y + 160), (x, y + 190, 1), (x + 40, y + 160), (x + 80, y + 90), (x + 70, y + 10)], BEARD['black']['b'], BEARD['black']['d'], BEARD['black']['l'])
        t.blob(ell(x, y + 20, 62, 56, 14), DSKIN['b'], DSKIN['d'], DSKIN['l'])
        for s in (-1, 1):
            t.dot(x + s * 24, y + 30, 8, '#ff3b1f', ink=2)
            t.blob([(x + s * 40, y - 20), (x + s * 110, y - 60), (x + s * 130, y - 130, 1), (x + s * 90, y - 70), (x + s * 50, y)], BONE['b'], BONE['d'], BONE['l'])
        t.blob([(x - 64, y - 6), (x - 50, y - 50), (x, y - 66), (x + 50, y - 50), (x + 64, y - 6)], BRONZE['b'], BRONZE['d'], BRONZE['l'])
        t.blob([(cx - 66, 480), (cx + 66, 480), (cx + 72, 620), (cx - 72, 620)], SCARL['b'], SCARL['d'], SCARL['l'], sharp=True, ink=4)
        ride(t, rider, cx, 560, 1.25)
        a = Big(800, 800)
        a.shadow(400, 410, 300, 300)
        embed(a, t, 400, 400, 325, 541, 0.72, drop_shadow=True)
        return a
    return draw


# ---- the Palanquin: 40 x 40 at 1.6 = 640, a bronze-and-black platform on two poles borne by four Chaos Dwarfs
def bearer(B):
    def act(a, B):
        for S_, E, H in (((134, 194), (112, 160), (120, 120)), ((266, 194), (288, 160), (280, 120))):   # both hands up on the poles
            limb3(a, B, S_, E, H)
            fist(a, H, B.fr, B.hand, (0, -1))
    return pic(B, act)


def palanquin(rider):
    def draw():
        a = Big(640, 640)
        cx = 320
        a.shadow(cx, 340, 270, 270)
        for i, (x, y) in enumerate(((cx - 150, 130), (cx + 150, 130), (cx - 150, 540), (cx + 150, 540))):
            G = CD2('tall', IRON, BRONZE, ['black', 'curl'][i % 2])
            embed(a, bearer(G)(), x, y, 200, 220, 0.62, drop_shadow=True)
        for x in (cx - 150, cx + 150):   # the poles over their shoulders
            a.tube([(x, 50), (x, 600)], 18, CDWOOD['b'], CDWOOD['d'], CDWOOD['l'])
            for y in (50, 600):
                a.blob(ell(x, y, 14, 14, 10), BRONZE['b'], BRONZE['d'], None, ink=3)
        a.blob([(cx - 170, 170), (cx + 170, 170), (cx + 170, 500), (cx - 170, 500)], BLACKC['b'], BLACKC['d'], BLACKC['l'], sharp=True)
        a.blob([(cx - 150, 190), (cx + 150, 190), (cx + 150, 480), (cx - 150, 480)], SCARL['b'], SCARL['d'], SCARL['l'], sharp=True, ink=4)
        for x, y in ((cx - 160, 180), (cx + 160, 180), (cx - 160, 490), (cx + 160, 490)):   # bronze bull heads at the corners
            bull_head(a, x, y, 0.32, BRONZE)
        a.blob(ell(cx, 240, 80, 40, 12), BRONZE['b'], BRONZE['d'], BRONZE['l'])   # the throne's back
        ride(a, rider, cx, 340, 1.0)
        return a
    return draw


# ---- the Giant Wolf (cd's wolf raider frame) with a hobgoblin rider
def wolf_mount(B, act=None, coat=pal('#5a4a3a', '#2e241a', '#8a7a68')):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 92, 250)
        OGB.wolf(a, 200, 110, 1.0, coat)
        B.nolegs = True
        try:
            f = (gob_pic(B, act) if act else OG.figure(B, 'hand', True))()
        finally:
            B.nolegs = False
        embed(a, f, 200, 360, 200, 220, 1.1, drop_shadow=True)
        return a
    return draw


# ---- Ashen Sorcerer on Cinder Bull: ashen skin and beard, heavy blackshard armour, a tall hat, the Graven Sceptre
DRZ = CD2('priest', OBSID, GILT, 'ash', cloak=pal('#3a3634', '#181614', '#6a6662'))
DRZ.up, DRZ.hand = OBSID, ASH
DRZ.skin = ASH
char('ashen-sorcerer', DRZ, lambda a, B: sorc_act(a, B, GILT, OBSID), sheet=False)

add_big('tow-chd-ashen-sorcerer', taurus_mount('ashen-sorcerer', bale=True), (50, 100), 1.3)
add_big('tow-chd-sorcerers-of-bullfather-palanquin', palanquin('sorcerers-of-bullfather'), (40, 40), 1.6)
add_big('tow-chd-sorcerers-of-bullfather-great-taurus', taurus_mount('sorcerers-of-bullfather'), (50, 50), 1.6)
add_big('tow-chd-sorcerers-of-bullfather-lammasu', lammasu_mount('sorcerers-of-bullfather'), (50, 50), 1.6)
add_big('tow-chd-sorcerers-of-bullfather-bale-taurus', taurus_mount('sorcerers-of-bullfather', bale=True), (50, 100), 1.3)
add_big('tow-chd-despots-great-taurus', taurus_mount('despots'), (50, 50), 1.6)
add_big('tow-chd-despots-bale-taurus', taurus_mount('despots', bale=True), (50, 100), 1.3)
add_big('tow-chd-hobgoblin-chieftain-giant-wolf', wolf_mount(CHIEF), (25, 50), 1.6)
add_big('tow-chd-goblin-overseer-giant-wolf', wolf_mount(GORD, malice, pal('#3a3430', '#1a1614', '#6a625a')), (25, 50), 1.6)


# ---- the Hellcannon: the Dawi Fire's own daemon-engine, a black iron body with a bronze bull-maw, burning grilles,
#      the daemon's clawed arms chained through the carriage, three Chaos Dwarf handlers hauling on chains
def hellcannon():
    t = Big(1083, 1625)
    cx = 541
    t.shadow(cx, 820, 420, 620)
    for s in (-1, 1):   # the wheels: black iron, bronze rims, spiked
        for y in (520, 1020):
            t.blob([(cx + s * 300, y - 160), (cx + s * 400, y - 160), (cx + s * 410, y), (cx + s * 400, y + 160), (cx + s * 300, y + 160), (cx + s * 290, y)],
                   CDIRON['b'], CDIRON['d'], CDIRON['l'])
            t.line([(cx + s * 350, y - 150), (cx + s * 350, y + 150)], 14, BRONZE['b'])
            for k in range(-3, 4):
                yy = y + k * 42
                t.blob([(cx + s * 404, yy - 10), (cx + s * 446, yy, 1), (cx + s * 404, yy + 10)], METAL['b'], METAL['d'], None, sharp=True, ink=4)
    t.blob([(cx - 300, 360), (cx + 300, 360), (cx + 320, 1180), (cx - 320, 1180)], CDWOOD['b'], CDWOOD['d'], CDWOOD['l'])
    for s in (-1, 1):   # the daemon's clawed arms reaching out, chained
        arm(t, (cx + s * 180, 760), (cx + s * 330, 820), (cx + s * 300, 960), EMBER, EMBER, EMBER, w=(80, 64, 50))
        for k in (-1, 0, 1):
            t.blob([(cx + s * 300 + k * 20, 990), (cx + s * 300 + k * 28, 1060, 1), (cx + s * 300 + k * 20 + 12, 990)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
        chain(t, [(cx + s * 330, 820), (cx + s * 300, 600), (cx + s * 200, 420)], METAL, 9)
    t.blob(ell(cx, 700, 260, 310, 18), BRONZE['b'], BRONZE['d'], BRONZE['l'])
    t.blob(ell(cx, 690, 220, 270, 18), BLACKC['b'], BLACKC['d'], BLACKC['l'])
    for y in (560, 700, 840):   # burning grilles
        t.blob([(cx - 150, y - 16), (cx + 150, y - 16), (cx + 150, y + 16), (cx - 150, y + 16)], FIRE['b'], FIRE['d'], FIRE['l'], sharp=True, ink=4)
        for x in range(cx - 130, cx + 150, 40):
            t.line([(x, y - 16), (x, y + 16)], 8, INK)
    t.blob([(cx - 130, 900), (cx + 130, 900), (cx + 150, 1300), (cx + 110, 1380), (cx - 110, 1380), (cx - 150, 1300)], CDIRON['b'], CDIRON['d'], CDIRON['l'])
    for y in (1000, 1160, 1300):
        t.line([(cx - 140, y), (cx + 140, y)], 16, BRONZE['b'])
    bull_head(t, cx, 1400, 2.1, BRONZE)   # the bull-maw at the muzzle
    t.blob(ell(cx, 1560, 70, 44, 14), FIRE['b'], FIRE['d'], FIRE['l'])
    # the handlers, behind the carriage hauling the chains
    for i, x in enumerate((cx - 220, cx, cx + 220)):
        G = CD2('masked' if i == 1 else 'tall', IRON, BRONZE, ['black', 'curl', 'black'][i])
        f = figure(G, 'axe', False)()
        embed(t, f, x, 220, 200, 220, 1.3, drop_shadow=True)
        chain(t, [(x + 70, 300), (x + 40, 380)], METAL, 8)
    a = Big(1200, 1800)
    a.shadow(600, 900, 460, 700)
    embed(a, t, 600, 900, cx, 812, 1.1, drop_shadow=True)
    return a


add_big('tow-chd-hellcannon', lambda: hellcannon(), (100, 150), 1.2)


# ---- the Great Fire Construct: a towering daemon of living fire bound in bronze, a bull-skull mask, gore blades, flames streaming back
def great_fire_construct():
    t = Big(650, 1083)
    cx = 325
    t.shadow(cx, 560, 230, 400)
    for i in range(9):   # flames streaming back
        th = math.radians(200 + i * 17)
        t.blob([(cx + math.cos(th - 0.2) * 90, 440 + math.sin(th - 0.2) * 70), (cx + math.cos(th) * 200, 400 + math.sin(th) * 200), (cx + math.cos(th) * 300, 380 + math.sin(th) * 330, 1),
                (cx + math.cos(th + 0.12) * 190, 400 + math.sin(th + 0.12) * 190), (cx + math.cos(th + 0.25) * 90, 440 + math.sin(th + 0.25) * 70)],
               FIRE['b'], FIRE['d'], FIRE['l'], ink=4)
    for hip, paw in (((cx - 80, 500), (cx - 150, 420)), ((cx + 80, 500), (cx + 150, 420)), ((cx - 80, 720), (cx - 160, 820)), ((cx + 80, 720), (cx + 160, 820))):
        limb(t, hip, paw, 70, 50, FIRE)
        t.blob(ell(paw[0], paw[1], 30, 26, 10), BRONZE['b'], BRONZE['d'], BRONZE['l'], ink=4)
        d = unit(V(hip, paw)); n = perp(d)
        for k in (-1, 0, 1):
            base = add(add(paw, d, 22), n, k * 16)
            t.blob([add(base, n, -7), (*add(add(base, d, 30), n, k * 8), 1), add(base, n, 7)], BRONZE['l'], BRONZE['d'], None, sharp=True, ink=3)
    t.blob(ell(cx, 600, 150, 230, 16), FIRE['b'], FIRE['d'], FIRE['l'])
    for y in (470, 560, 650, 740):   # the bronze cage-bands
        t.tube([(cx - 140, y), (cx, y + 20), (cx + 140, y)], 18, BRONZE['b'], BRONZE['d'], BRONZE['l'], smoothc=True)
    t.tube([(cx, 450), (cx, 790)], 22, BRONZE['b'], BRONZE['d'], BRONZE['l'])
    for s in (-1, 1):   # gore blades on the shoulders
        t.blob([(cx + s * 100, 760), (cx + s * 230, 700), (cx + s * 260, 620, 1), (cx + s * 200, 700), (cx + s * 110, 720)], METAL['b'], METAL['d'], METAL['l'], ink=4)
    t.blob(ell(cx, 830, 90, 70, 14), FIRE['b'], FIRE['d'], FIRE['l'])
    # the bull-skull mask
    x, y = cx, 880
    for s in (-1, 1):
        t.tube([(x + s * 50, y - 20), (x + s * 140, y - 60), (x + s * 200, y - 10), (x + s * 190, y + 60)], 24, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
    t.blob([(x - 70, y - 40), (x + 70, y - 40), (x + 56, y + 70), (x, y + 110, 1), (x - 56, y + 70)], BRONZE['b'], BRONZE['d'], BRONZE['l'])
    for s in (-1, 1):
        t.blob(ell(x + s * 28, y + 10, 14, 10, 10), '#fff2b0', '#ffb02a', None, ink=3)
    t.blob(ell(x, y + 84, 30, 20, 10), FIRE['l'], FIRE['b'], None, ink=3)
    a = Big(1200, 1800)
    a.shadow(600, 920, 500, 720)
    embed(a, t, 600, 900, cx, 541, 1.6, drop_shadow=True)
    return a


add_big('tow-chd-great-fire-construct', lambda: great_fire_construct(), (100, 150), 1.2)

# ---- the Siege Giant: 50 x 75, a giant in iron siege armour (a great riveted breastplate, a bronze-rimmed helm),
#      runes of hate, scaling spikes on the fists, a huge iron-shod maul
GSK = pal('#b8a08a', '#7a6250', '#dcc8b4')


def siege_giant():
    a = Big(650, 975)
    cx = 325
    a.shadow(cx, 500, 250, 380)
    legs(a, (cx - 80, 690), (cx + 80, 690), CDIRON, IRON, hipL=(cx - 60, 600), hipR=(cx + 60, 600), w=84)
    torso(a, cx, 480, 190, 150, GSK)
    a.blob([(cx - 170, 400), (cx + 170, 400), (cx + 150, 620), (cx, 660, 1), (cx - 150, 620)], CDIRON['b'], CDIRON['d'], CDIRON['l'])   # the siege breastplate
    a.tube([(cx - 166, 404), (cx + 166, 404)], 14, BRONZE['b'], BRONZE['d'], None)
    for y in (460, 520, 580):
        for x in range(cx - 120, cx + 130, 60):
            a.dot(x, y, 7, BRONZE['l'], ink=2)
    for s in (-1, 1):
        a.line([(cx + s * 40, 470), (cx + s * 70, 560)], 8, '#ff3b1f')   # runes of hate
    aw = (110, 90, 70)
    for S_, E, H in (((cx - 170, 450), (cx - 230, 620), (cx - 130, 700)), ((cx + 170, 450), (cx + 236, 600), (cx + 150, 690))):
        arm(a, S_, E, H, GSK, GSK, GSK, w=aw, gaunt=CDIRON)
    for s in (-1, 1):
        a.blob(ell(cx + s * 175, 430, 70, 56, 12), CDIRON['b'], CDIRON['d'], CDIRON['l'])   # pauldrons
        a.tube([(cx + s * 120, 420), (cx + s * 175, 460), (cx + s * 230, 420)], 10, BRONZE['b'], BRONZE['d'], None, smoothc=True)
    H1, H2 = (cx - 130, 700), (cx + 150, 690)
    u = unit(V(H1, H2))
    haft(a, add(H1, u, -60), add(H2, u, 60), 22, CDWOOD)
    f = local(add(H2, u, 70), u, 1)
    a.blob([(*f(-40, -70), 1), (*f(40, -70), 1), (*f(40, 70), 1), (*f(-40, 70), 1)], CDIRON['b'], CDIRON['d'], CDIRON['l'], sharp=True)   # the maul's head
    a.blob([(*f(-44, -74), 1), (*f(44, -74), 1), (*f(44, -58), 1), (*f(-44, -58), 1)], BRONZE['b'], BRONZE['d'], None, sharp=True, ink=3)
    for H in (H1, H2):
        fist(a, H, 52, GSK, (0, 1))
        for k in (-1, 0, 1):   # scaling spikes on the knuckles
            a.blob([(H[0] + k * 26 - 8, H[1] + 40), (H[0] + k * 26, H[1] + 74, 1), (H[0] + k * 26 + 8, H[1] + 40)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
    x, y, r = cx, 470, 92
    a.blob(ell(x, y + r * 0.45, r * 0.78, r * 0.55, 12), GSK['b'], GSK['d'], GSK['l'])
    a.blob(ell(x, y, r * 0.95, r * 0.9, 16), CDIRON['b'], CDIRON['d'], CDIRON['l'])   # the helm
    a.tube([(x - r * 0.9, y + r * 0.1), (x, y + r * 0.3), (x + r * 0.9, y + r * 0.1)], 14, BRONZE['b'], BRONZE['d'], None, smoothc=True)
    a.blob([(x - 12, y - r * 0.2), (x, y - r * 1.0, 1), (x + 12, y - r * 0.2)], BRONZE['b'], BRONZE['d'], None, ink=3)
    for s in (-1, 1):
        a.dot(x + s * r * 0.32, y + r * 0.42, 8, INK)
    return a


add_big('tow-chd-siege-giant', lambda: siege_giant(), (50, 75), 1.3)


import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('chd', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
