# OGRE CLANS, the gaps (Armies Project 9th edition) as TOKENS, prefix ogr. Draws what tow_redraw_ok.py
# (prefix ok) left as borrowed stand-ins: the Bruiser, Rimespeaker, Honcho, Groinbiters, Hunters, Cleavers, the Ice
# Mammoth, the Slave Giant and the named characters (Gold Tyrant, Iron-Skinned Champion on the Iron Rhino Ox, Butcher Prophet the
# Slaughterer with the Cauldron of the Great Maw, Ogre Stargazer, Lava Born, Ogre Executioner, Slave Lord
# with his slaves, Red Captain). Also the characters on the mounts they buy: Tyrant and Bruiser on a Great Tusker, a
# Grimhorn Rhino Ox and a Rhino Ox Chariot; the Slaughtermaster and Groth at the Great Mawpot; the Huntmaster on a
# Frost Tusker and a Rock Horn.
# Same ogre figure and palettes as ok (imported). Every key is tow-ogr-<entry id>[-<mount>].
#
#   python3 tools/art/tow_redraw_ogr.py svg ; tools/art/token-svg/shot.sh tools/art/token-ogr <h>
#   python3 tools/art/tow_redraw_ogr.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-ogr-big <h>
#   python3 tools/art/tow_redraw.py write ogr
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, legs, torso, haft, sword, spear, cleaver, local,
                           INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_svg4 import belt, skull, great_axe_front
from tow_token_lib import Sheet, grow
from tow_humans import Human, BLACKC, STEEL, limb3, left_free, both_front, right_sword
from tow_woc_big import Big, embed, fresh, four_legs
import tow_og_big as OGB
import tow_redraw_og as OG
from tow_redraw_emp import figure
import tow_redraw_ok as OK
from tow_redraw_ok import Ogre, OGSK, GUT, YETI, RHINO
import tow_redraw_grn as GRN
import tow_redraw_ind as I
import tow_redraw_nor as NOR

SHEET = Sheet(os.path.join(HERE, 'token-ogr'))
BIGS = Sheet(os.path.join(HERE, 'token-ogr-big'))
PX = 10
O40 = ((40, 40), 1.6, (640, 640))

# ---------------------------------------------------------------- colours
APRON = pal('#d8d0b8', '#988e74', '#f4eedc')       # the butchers' stained aprons (as ok)
BLOOD = pal('#9a1a14', '#560806', '#d04a3a')
GUTS = pal('#c87a7a', '#7e3a3e', '#f0aaa6')
FIRE = pal('#ff7a1a', '#c0300a', '#ffe08a')
LAVA = pal('#ff9a2a', '#c04a0a', '#fff0a0')
BASALT = pal('#4a4442', '#1e1a1a', '#7a7270')      # Lava Born's stone-grey skin
ICE = pal('#bfe8f8', '#5aa6c8', '#ffffff')
FROSTB = pal('#8ab8d0', '#3e6e8a', '#c6e6f4')
REDH = pal('#c0441e', '#6e1e08', '#ee7a4a')        # Red Captain's red hair
REDF = pal('#8a3a22', '#46160a', '#b86a4e')        # red-dyed furs
PURPLE = pal('#5a2a6a', '#2a0e34', '#8a5a9a')      # Gold Tyrant' robes
LAZ = pal('#3a2a3a', '#160c16', '#6a566a')         # Groth's Lazargh robes
OLDSK = pal('#b8a898', '#766658', '#e0d2c4')       # old, grey ogre skin
PALESK = pal('#d8c0b0', '#9a7e6e', '#f4e2d6')      # Butcher Prophet's pallid skin
SLAVE = pal('#8a7a5a', '#4a3e2a', '#b8a888')
WHITEH = pal('#e8e4dc', '#a09a8e', '#ffffff')      # white hair and beard
GOLDCOIN = pal('#e8b83a', '#9a6e10', '#fff0a0')
IRONS = pal('#5a5e66', '#2a2c32', '#8e949e')       # Iron-Skinned Champion's iron skin
RUST = pal('#8a5a3a', '#4a2a16', '#b88a62')
GNOBT = pal('#7a6a4a', '#3e321e', '#a89a74')       # lesser goblin scrap rags


# ---------------------------------------------------------------- the figure: ok's ogre with more heads and extras
class OgX(Ogre):
    """hat: topknot | helm | fur | bare | crown | hood | flame | sabre | ironhelm | yeti | skullcap | none.
    beard: a palette or None; jaw: iron | skin | gold; gutp: the gut-plate's palette (None: no gut-plate);
    face: bull | maw | None, the gut-plate's emblem; fat: belly size; deco: blood | lava | frost | guts | goldteeth | fangs"""
    def __init__(self, i=0, plate=None, cloth=RED, hat='topknot', skin=None, beard=None, jaw='iron', gutp=GUT, face=None,
                 fat=1.0, deco=(), hair=BLACKC, pads=None):
        super().__init__(i, plate=plate, cloth=cloth, hat='none')
        if skin:
            self.sk = self.up = self.fore = self.hand = skin
        self.oghat, self.beardp, self.jaw, self.gutp, self.face, self.fat, self.deco, self.hairc = hat, beard, jaw, gutp, face, fat, set(deco), hair,
        self.pads = pads

    def body(self, a):
        f = self.fat
        if not self.nolegs:
            legs(a, (172, 272), (228, 272), LEATH, FUR, hipL=(180, 238), hipR=(220, 238), w=38)
        torso(a, 200, 214, 92 * min(f, 1.1), 74, self.sk)
        if 'lava' in self.deco:   # glowing cracks over the stony chest
            for pts in (((150, 196), (170, 214), (162, 236)), ((250, 196), (232, 216), (240, 238)), ((186, 186), (200, 200), (214, 188))):
                a.line(pts, 6, LAVA['b'])
        if 'frost' in self.deco:   # shaggy white fur over the chest
            for i in range(9):
                x0 = 140 + i * 15
                a.line([(x0, 204 + (i % 3) * 8), (x0 - 6, 230 + (i % 3) * 8)], 5, self.sk['d'])
        if self.gutp:
            g = self.gutp
            a.blob(ell(200, 240, 64 * f, 48 * f, 14), g['b'], g['d'], g['l'])   # the gut-plate
            if self.face == 'bull':   # the Great Bullplate: a bull's head, horns sweeping out
                for s in (-1, 1):
                    a.tube([(200 + s * 16, 226), (200 + s * 46, 216), (200 + s * 56, 196)], 9, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
                a.blob(ell(200, 244, 22, 26, 10), g['d'], '#2a1a08', g['b'], ink=3)
                for s in (-1, 1):
                    a.dot(200 + s * 9, 238, 4, '#ff3a1a', ink=2)
                a.blob(ell(200, 264, 9, 6, 8), BRASS['l'], BRASS['d'], None, ink=2)   # a ring through the nose
            elif self.face == 'maw':   # a fanged maw on the plate
                a.blob(ell(200, 242, 30 * f, 18 * f, 12), '#3a0e0a', '#000', None, ink=3)
                for j in range(5):
                    dx = (-22 + j * 11) * f
                    a.blob([(200 + dx - 4, 226 * 1 + 4), (200 + dx, 240), (200 + dx + 4, 230)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
                    a.blob([(200 + dx - 4, 256), (200 + dx, 244), (200 + dx + 4, 256)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
            else:
                a.blob(ell(200, 240, 22 * f, 18 * f, 10), self.plate['b'] if self.plate else g['d'], '#3a2a10', None, ink=3)
            if 'blood' in self.deco:
                for x, y, r in ((176, 230, 9), (222, 252, 7), (206, 222, 5), (186, 258, 6)):
                    a.dot(x, y, r, BLOOD['b'])
        else:   # no gut-plate: a fur belly
            a.blob(ell(200, 240, 60 * f, 44 * f, 14), self.sk['b'], self.sk['d'], self.sk['l'])
        belt(a, 278 + (f - 1) * 30, 80 * f, LEATH, BRASS)
        if 'guts' in self.deco:   # Bragg: loops of guts hung from the belt as trophies
            for s in (-1, 1):
                a.tube([(200 + s * 40, 280), (200 + s * 58, 300), (200 + s * 40, 312), (200 + s * 62, 326)], 9, GUTS['b'], GUTS['d'], GUTS['l'], smoothc=True)

    def top(self, a):
        pp = self.pads or self.plate or self.sk
        for s in (-1, 1):
            a.blob(ell(200 + s * 80, 194, 34, 28), pp['b'], pp['d'], pp['l'])
        if 'frost' in self.deco:   # ice crusted on the shoulders
            for s in (-1, 1):
                for j in range(3):
                    x0 = 200 + s * (64 + j * 16)
                    a.blob([(x0 - 7, 190), (x0, 162 - j * 6, 1), (x0 + 7, 190)], ICE['b'], ICE['d'], ICE['l'], sharp=True, ink=2)
        x, y, r = 200, 186, 36
        h = self.oghat
        if h == 'sabre':   # a sabre cat pelt over the back and shoulders, before the head
            p = REDF
            a.blob([(x - 70, y + 6), (x - 50, y - 40), (x, y - 58, 1), (x + 50, y - 40), (x + 70, y + 6), (x, y - 10)], p['b'], p['d'], p['l'])
        if self.beardp:   # a long beard, forward from the chin
            b = self.beardp
            a.blob([(x - 30, y + 14), (x + 30, y + 14), (x + 22, y + 58), (x, y + 76, 1), (x - 22, y + 58)], b['b'], b['d'], b['l'])
        jp = {'iron': IRON, 'gold': GOLD, 'skin': self.sk}[self.jaw]
        a.blob(ell(x, y + r * 0.55, r * 0.85, r * 0.55, 12), jp['b'], jp['d'], jp['l'])   # the jaw
        if 'goldteeth' in self.deco or self.jaw == 'gold':
            for dx in (-14, 0, 14):
                a.dot(x + dx, y + r * 0.85, 4, GOLD['l'], ink=2)
        a.blob(ell(x, y, r * 0.85, r * 0.8, 14), self.sk['b'], self.sk['d'], self.sk['l'])
        eye = '#9ae8ff' if h == 'yeti' else ('#ffb21a' if 'lava' in self.deco else '#1c1410')
        for s in (-1, 1):
            a.dot(x + s * r * 0.32, y + r * 0.35, 4, eye)
        if 'fangs' in self.deco:
            for s in (-1, 1):
                a.blob([(x + s * 12, y + r * 0.8), (x + s * 16, y + r * 1.25, 1), (x + s * 20, y + r * 0.8)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
        if h == 'topknot':
            c = self.hairc
            a.tube([(x, y - r * 0.3), (x + 10, y - r * 1.2), (x - 6, y - r * 1.7)], 16, c['b'], c['d'], c['l'], smoothc=True)
        elif h == 'helm':
            a.blob(ell(x, y - r * 0.2, r * 0.82, r * 0.62, 12), IRON['b'], IRON['d'], IRON['l'], ink=4)
            for s in (-1, 1):
                a.blob([(x + s * r * 0.6, y - r * 0.3), (x + s * r * 1.3, y - r * 0.9, 1), (x + s * r * 0.8, y)], BONE['b'], BONE['d'], None, ink=4)
        elif h == 'fur':
            a.blob(ell(x, y - r * 0.15, r * 0.95, r * 0.75, 12), FUR['b'], FUR['d'], FUR['l'])
        elif h == 'crown':   # the Overtyrant's Crown: a heavy gold crown set with rubies
            a.blob(ell(x, y - r * 0.15, r * 0.9, r * 0.62, 12), GOLD['b'], GOLD['d'], GOLD['l'], ink=4)
            for i in range(5):
                t = math.radians(200 + i * 35)
                px, py = x + math.cos(t) * r * 0.86, y - r * 0.15 + math.sin(t) * r * 0.6
                a.blob([(px - 8, py + 4), (px + math.cos(t) * 26, py + math.sin(t) * 26, 1), (px + 8, py + 4)], GOLD['b'], GOLD['d'], GOLD['l'], sharp=True, ink=3)
            for dx in (-16, 0, 16):
                a.dot(x + dx, y - r * 0.2, 5, '#d01a2a', ink=2)
        elif h == 'hood':   # a butcher's leather hood, stained
            p = pal('#5a3a2a', '#2a160c', '#8a6a52')
            a.blob([(x - r * 0.95, y + r * 0.35), (x - r * 0.9, y - r * 0.6), (x, y - r * 1.05, 1), (x + r * 0.9, y - r * 0.6), (x + r * 0.95, y + r * 0.35), (x, y + r * 0.05)],
                   p['b'], p['d'], p['l'])
            for s in (-1, 1):
                a.blob(ell(x + s * r * 0.32, y + r * 0.3, 8, 6, 8), '#120a06', '#000', None, ink=2)
                a.dot(x + s * r * 0.32, y + r * 0.3, 3, '#ff3a1a')
            a.line([(x - 6, y - r * 0.8), (x + 4, y - r * 0.1)], 4, p['d'])   # a stitched seam
        elif h == 'flame':   # Lava Born: a crown of fire where hair should be
            for i in range(7):
                t = math.radians(195 + i * 25)
                a.blob([(x + math.cos(t) * 22, y + math.sin(t) * 22), (x + math.cos(t) * 82, y + math.sin(t) * 82, 1), (x + math.cos(t + 0.28) * 26, y + math.sin(t + 0.28) * 26)],
                       FIRE['b'], FIRE['d'], FIRE['l'], ink=3)
            a.blob(ell(x, y - r * 0.2, r * 0.5, r * 0.4, 10), LAVA['l'], LAVA['b'], None, ink=0)
        elif h == 'sabre':   # the sabre cat's skull over the brow, its fangs down past the eyes
            p = REDF
            a.blob(ell(x, y - r * 0.35, r * 0.8, r * 0.55, 12), p['b'], p['d'], p['l'])
            for s in (-1, 1):
                a.blob(ell(x + s * r * 0.55, y - r * 0.85, 9, 11, 8), p['d'], '#1a0804', None, ink=3)   # ears
                a.blob([(x + s * r * 0.5, y - r * 0.05), (x + s * r * 0.58, y + r * 0.75, 1), (x + s * r * 0.32, y - r * 0.05)], BONE['l'], BONE['d'], None, sharp=True, ink=3)
            for s in (-1, 1):   # red braids hanging forward
                a.tube([(x + s * r * 0.75, y + r * 0.1), (x + s * r * 0.95, y + r * 0.8), (x + s * r * 0.85, y + r * 1.3)], 9, REDH['b'], REDH['d'], REDH['l'], smoothc=True)
        elif h == 'ironhelm':   # Iron-Skinned Champion: a full iron helm, a face grille and an iron crest
            a.blob(ell(x, y + r * 0.05, r * 0.95, r * 0.92, 14), IRONS['b'], IRONS['d'], IRONS['l'], ink=4)
            for dx in (-12, 0, 12):
                a.line([(x + dx, y + r * 0.25), (x + dx, y + r * 0.8)], 4, '#121214')
            a.tube([(x, y - r * 0.85), (x, y + r * 0.1)], 12, IRON['l'], IRON['d'], None)
            for s in (-1, 1):
                a.dot(x + s * r * 0.36, y + r * 0.1, 4.5, '#ff6a1a', ink=2)
                a.dot(x + s * r * 0.7, y - r * 0.4, 4, METAL['l'], ink=2)
        elif h == 'yeti':   # a pale ape face under a crown of ice shards
            a.blob(ell(x, y + r * 0.4, r * 0.5, r * 0.4, 10), FROSTB['b'], FROSTB['d'], FROSTB['l'], ink=3)
            for s in (-1, 1):
                a.dot(x + s * r * 0.32, y + r * 0.35, 4.5, '#9ae8ff', ink=2)
            for i in range(5):
                t = math.radians(205 + i * 32)
                px, py = x + math.cos(t) * r * 0.6, y + math.sin(t) * r * 0.55
                a.blob([(px - 9, py + 6), (px + math.cos(t) * 46, py + math.sin(t) * 46, 1), (px + 9, py + 6)], ICE['b'], ICE['d'], ICE['l'], sharp=True, ink=3)
        elif h == 'skullcap':   # Groth: a horned beast skull worn as a cap
            a.blob(ell(x, y - r * 0.35, r * 0.7, r * 0.5, 12), BONE['b'], BONE['d'], BONE['l'], ink=4)
            for s in (-1, 1):
                a.tube([(x + s * r * 0.5, y - r * 0.5), (x + s * r * 1.3, y - r * 0.9), (x + s * r * 1.5, y - r * 0.2)], 12, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
                a.blob(ell(x + s * r * 0.26, y - r * 0.3, 6, 5, 8), '#1a1410', '#000', None, ink=2)
            if self.hairc:   # a white topknot out the back
                c = self.hairc
                a.tube([(x, y - r * 0.7), (x - 6, y - r * 1.5), (x + 8, y - r * 1.9)], 12, c['b'], c['d'], c['l'], smoothc=True)


def stone(a, x, y, r, p=pal('#8a847a', '#4a4640', '#bcb6aa')):
    a.blob(ell(x, y, r, r * 0.86, 9, 20), p['b'], p['d'], p['l'], ink=3)


# ---------------------------------------------------------------- the picture of one character, and the drawings kept to ride
def pic(B, act, back=None, after=None, pre=None):
    def draw():
        a = Art(); a.shadow()
        B.back(a)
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


CH = {}   # entry id -> (B, draw): the drawing a mounted or big picture embeds again


def on40(f, k=1.5):
    """a 400-frame ogre drawing set on the 40 x 40 token's 640 canvas (as ok's big_ogre)"""
    def draw():
        a = Big(640, 640)
        a.shadow(320, 340, 230, 210)
        embed(a, f(), 320, 330, 200, 220, k, drop_shadow=True)
        return a
    return draw


def char(eid, B, act, back=None, after=None, pre=None, sheet=True, k=1.5):
    f = pic(B, act, back, after, pre)
    CH[eid] = (B, f)
    if sheet:
        SHEET.add(f'tow-ogr-{eid}', on40(f, k), *O40)
    return f


def kit_char(eid, B, weapon, shield=False, role=None):
    """a character drawn by emp's figure() (every weapon kit), kept to ride"""
    f = figure(B, weapon, shield, role)
    CH[eid] = (B, f)
    return f


def ride(a, eid, cx, cy, k=1.0):
    """embed character eid's drawing, legs off, as a rider"""
    B, f = CH[eid]
    B.nolegs = True
    try:
        art = f()
    finally:
        B.nolegs = False
    embed(a, art, cx, cy, 200, 220, k, drop_shadow=True)


# ---- acts: arms and weapons
def staff_act(head, haftp=WOOD, top_y=130, bottom=360, left=None):
    def act(a, B):
        limb3(a, B, (134, 194), (96, 226), (84, 270))
        haft(a, (90, top_y), (78, bottom), 13, haftp)
        head(a, 78, bottom)
        fist(a, (84, 270), B.fr, B.hand, (0, 1))
        (left or left_free)(a, B)
    return act


def ice_head(a, x, y):   # the Rimespeaker's staff: a great shard of ice
    a.blob([(x - 22, y - 10), (x - 10, y + 50, 1), (x, y + 70), (x + 12, y + 46, 1), (x + 24, y - 8), (x, y - 22)], ICE['b'], ICE['d'], ICE['l'], sharp=True, ink=4)
    for s in (-1, 1):
        a.blob([(x + s * 18, y), (x + s * 38, y + 26, 1), (x + s * 20, y + 18)], ICE['l'], ICE['d'], None, sharp=True, ink=3)


def basalt_head(a, x, y):   # Lava Born's Basalt Staff: a rough black stone club, glowing cracks
    a.blob(ell(x, y + 10, 30, 36, 10, 15), BASALT['b'], BASALT['d'], BASALT['l'], ink=4)
    a.line([(x - 16, y - 6), (x - 2, y + 10), (x - 8, y + 30)], 5, LAVA['b'])
    a.line([(x + 14, y), (x + 4, y + 22)], 5, LAVA['b'])


def mawstaff_head(a, x, y):   # a great iron cleaver on a pole, a hook beside it (Groth)
    cleaver(a, (x, y - 30), unit((0, 1)), 1, 74)


def frost_breath(a, B):   # the Rimespeaker's icy breath, a cloud before the face
    for i, (dx, dy, r) in enumerate(((0, 262, 22), (-18, 290, 18), (16, 300, 20), (0, 326, 16))):
        a.blob(ell(200 + dx, dy, r, r * 0.8, 10), ICE['l'], FROSTB['b'], None, ink=2)


def fire_breath(a, B):   # Lava Born: fire roaring from his mouth
    a.blob([(184, 230), (166, 290), (176, 340), (200, 380, 1), (224, 340), (234, 290), (216, 230)], FIRE['b'], FIRE['d'], FIRE['l'], ink=3)
    a.blob([(192, 240), (186, 300), (200, 340, 1), (214, 300), (208, 240)], LAVA['l'], LAVA['b'], None, ink=0)


def onefinger_left(a, B):   # Groth: the left hand raised, one finger out
    H = (290, 250)
    limb3(a, B, (266, 194), (318, 220), H)
    a.tube([H, (300, 298)], 11, B.hand['b'], B.hand['d'], B.hand['l'])
    fist(a, H, B.fr, B.hand, (0, 1))


def javelins_back(a, B):   # Red Captain: a quiver of javelins over the back
    for dx in (-16, 0, 16):
        a.tube([(250 + dx, 230), (282 + dx, 96)], 7, WOOD['b'], WOOD['d'], WOOD['l'])
        a.blob([(276 + dx, 104), (284 + dx, 72, 1), (290 + dx, 104)], METAL['b'], METAL['d'], METAL['l'], sharp=True, ink=2)
    a.tube([(236, 236), (274, 140)], 26, LEATH['b'], LEATH['d'], LEATH['l'])


def javelin_act(a, B):   # a javelin raised to throw in the right hand
    H = (106, 250)
    limb3(a, B, (134, 194), (88, 222), H)
    spear(a, (118, 150), (90, 372), 9, METAL, WOOD, head=34)
    fist(a, H, B.fr, B.hand, (0, 1))
    left_free(a, B)


def sceptre_act(a, B):   # Gold Tyrant: the Sceptre of the Titans across the lap, a goblet in the left hand
    H = (112, 286)
    limb3(a, B, (130, 196), (90, 244), H)
    haft(a, (140, 236), (96, 352), 14, GOLD)
    a.blob(ell(92, 360, 30, 30, 12), GOLD['b'], GOLD['d'], GOLD['l'], ink=4)   # the sceptre's head
    for t in range(6):
        u = math.radians(t * 60)
        a.blob([(92 + math.cos(u) * 22, 360 + math.sin(u) * 22), (92 + math.cos(u) * 40, 360 + math.sin(u) * 40, 1), (92 + math.cos(u + 0.4) * 24, 360 + math.sin(u + 0.4) * 24)],
               GOLD['l'], GOLD['d'], None, sharp=True, ink=2)
    a.dot(92, 360, 9, '#d01a2a', ink=2)
    fist(a, H, B.fr, B.hand, (0, 1))
    G = (292, 290)
    limb3(a, B, (270, 196), (310, 244), G)
    a.blob(ell(G[0], G[1] + 14, 18, 16, 10), GOLD['b'], GOLD['d'], GOLD['l'], ink=3)   # a gold goblet
    a.blob(ell(G[0], G[1] + 14, 11, 9, 8), '#7a0e1a', '#3a0008', None, ink=2)
    fist(a, G, B.fr, B.hand, (0, 1))


def two_cleavers(L=96):
    def act(a, B):
        for S_, E, H, side, d in (((134, 194), (94, 240), (108, 288), 1, (-0.2, 1)), ((266, 194), (306, 240), (292, 288), -1, (0.2, 1))):
            limb3(a, B, S_, E, H)
            cleaver(a, H, unit(d), side, L)
            fist(a, H, B.fr, B.hand, (0, 1))
    return act


def one_cleaver(L=104):
    def act(a, B):
        H = (100, 288)
        limb3(a, B, (134, 194), (94, 240), H)
        cleaver(a, H, unit((-0.15, 1)), 1, L)
        fist(a, H, B.fr, B.hand, (0, 1))
        left_free(a, B)
    return act


def chains_act(a, B):   # Slave Lord: a Soul-binder chain in each hand, hanging forward
    for S_, E, H, end in (((134, 194), (96, 240), (110, 288), (60, 390)), ((266, 194), (304, 240), (290, 288), (340, 390))):
        limb3(a, B, S_, E, H)
        chain_links(a, H, end, 8, 11)
        a.blob(ell(end[0], end[1], 16, 16, 10), IRON['b'], IRON['d'], IRON['l'], ink=3)   # a spiked iron weight
        fist(a, H, B.fr, B.hand, (0, 1))


def chain_links(a, A, Bp, n=8, r=10, p=IRON):
    for i in range(n + 1):
        t = i / n
        x, y = A[0] + (Bp[0] - A[0]) * t, A[1] + (Bp[1] - A[1]) * t
        a.blob(ell(x, y, r, r * 0.7, 8, (math.degrees(math.atan2(Bp[1] - A[1], Bp[0] - A[0])) + (90 if i % 2 else 0))), p['b'], p['d'], None, ink=2)


def gutgouger_act(a, B):   # Bragg: the Great Gutgouger, a huge two-handed flail of hooked iron balls
    def w():
        A = (150, 300)
        a.tube([(250, 290), A], 15, WOOD['b'], WOOD['d'], WOOD['l'])
        for end in ((96, 378), (166, 392)):
            chain_links(a, A, end, 5, 8)
            a.blob(ell(end[0], end[1], 24, 24, 10), IRON['b'], IRON['d'], IRON['l'], ink=4)
            for t in range(6):
                u = math.radians(t * 60 + 15)
                a.blob([(end[0] + math.cos(u) * 18, end[1] + math.sin(u) * 18), (end[0] + math.cos(u) * 36, end[1] + math.sin(u) * 36, 1), (end[0] + math.cos(u + 0.4) * 20, end[1] + math.sin(u + 0.4) * 20)],
                       METAL['b'], METAL['d'], None, sharp=True, ink=2)
            a.tube([(end[0] + 20, end[1] + 4), (end[0] + 36, end[1] + 24), (end[0] + 24, end[1] + 34)], 6, METAL['l'], METAL['d'], None, smoothc=True)   # the gouging hook
    both_front(a, B, w)


def harpoon_act(a, B):   # a Hunter's harpoon launcher: a great crossbow held low across the front, a barbed harpoon
    def w():
        a.tube([(250, 286), (200, 300), (176, 330)], 22, WOOD['b'], WOOD['d'], WOOD['l'])   # the stock
        a.tube([(100, 330), (176, 336), (252, 330)], 12, WOOD['l'], WOOD['d'], None, smoothc=True)   # the prod
        a.line([(104, 332), (190, 300), (248, 332)], 3, '#e8e0c8')
        a.tube([(196, 290), (166, 390)], 8, WOOD['b'], WOOD['d'], None)   # the harpoon
        a.blob([(156, 380), (162, 420, 1), (176, 384)], METAL['b'], METAL['d'], METAL['l'], sharp=True, ink=3)
        for s in (-1, 1):
            a.line([(166, 388), (166 + s * 14, 370)], 4, METAL['d'])
        a.line([(196, 290), (214, 270), (236, 290), (220, 312)], 3, '#c8b890')   # the coiled rope
    both_front(a, B, w)


def fur_cloak(p=FUR):
    def back(a, B):
        T.cloak(a, [(124, 188), (200, 166), (276, 188), (300, 152, 1), (250, 134), (200, 144, 1), (150, 134), (100, 152, 1)], p)
    return back


def vulture(a, x, y, k=1.0):   # a blood vulture perched on the shoulder
    p = pal('#4a3a30', '#201610', '#7a6656')
    a.blob(ell(x, y, 22 * k, 30 * k, 10), p['b'], p['d'], p['l'])
    for s in (-1, 1):
        a.blob([(x + s * 14 * k, y - 18 * k), (x + s * 44 * k, y + 10 * k, 1), (x + s * 18 * k, y + 22 * k)], p['d'], '#100804', p['b'], ink=3)
    a.blob(ell(x, y + 30 * k, 10 * k, 10 * k, 8), pal('#c88a7a', '#7e4a3e', '#f0b4a4')['b'], '#7e4a3e', None, ink=2)
    a.blob([(x - 4 * k, y + 36 * k), (x, y + 52 * k, 1), (x + 4 * k, y + 36 * k)], BONE['b'], BONE['d'], None, sharp=True, ink=2)


# ================================================================ the characters on foot (40 x 40)
# ---- the Bruiser: the Tyrant's lieutenant: iron plates and gut-plate, a black topknot and beard, green tribe cloth;
#      every weapon kit (the main picture is the hand weapon)
BRUISER = OgX(2, plate=IRON, cloth=pal('#3a6a5a', '#1a3a2e', '#6a9a88'), hat='topknot', beard=pal('#2a2220', '#100c0a', '#4a403c'), gutp=IRON)
for suf, w_ in (('', 'hammer'), ('-great', 'greataxe'), ('-paired', 'paired'), ('-ranged', 'pistols'), ('-spear', 'spear'), ('-halberd', 'halberd')):
    f_ = figure(BRUISER, w_, False)
    SHEET.add(f'tow-ogr-chieftains-bruiser{suf}', on40(f_, 1.5), *O40)
    if not suf:
        CH['chieftains-bruiser'] = (BRUISER, f_)
# the Tyrant as ok drew him (brass, helm, red), kept to ride
kit_char('chieftains-tyrant', OK.TYR, 'hammer')
# the Slaughtermaster and Huntmaster as ok drew them, kept to ride
kit_char('butchers-slaughtermaster', OK.Ogre(1, cloth=APRON, hat='bare'), 'staff')
kit_char('huntmaster', OK.Ogre(1, cloth=FUR, hat='fur'), 'spear')

# ---- the Rimespeaker: a Yeti priest of the Everwinter: white fur, a crown of ice shards, an ice-shard staff, frost breath
RIME = OgX(0, cloth=YETI, hat='yeti', skin=YETI, jaw='skin', gutp=None, deco=('frost',))
char('rimespeaker', RIME, staff_act(ice_head, FROSTB, 120, 330), after=frost_breath)

# ---- Ogre Stargazer: the First Butcher, old and grey: a horned beast skull for a cap, a white beard and topknot,
#      the Lazargh's dark robes, a maw gut-plate, a cleaver-staff and one finger raised
GROTH = OgX(1, cloth=LAZ, hat='skullcap', skin=OLDSK, beard=WHITEH, jaw='skin', gutp=IRON, face='maw', hair=WHITEH, deco=('blood',))
char('ogre-stargazer', GROTH, staff_act(mawstaff_head, WOOD, 120, 330, left=onefinger_left))

# ---- Lava Born: the avatar of the Fire Mouth: basalt-grey, lava-cracked skin, a crown of fire, the Basalt Staff,
#      fire pouring from his mouth
LAVA BORN = OgX(0, cloth=pal('#3a1a10', '#1a0804', '#6a3a2a'), hat='flame', skin=BASALT, jaw='skin', gutp=pal('#3a3230', '#141010', '#6a5e5a'), deco=('lava',))
char('lava-born', LAVA BORN, staff_act(basalt_head, BASALT, 130, 340), after=fire_breath)

# ---- Ogre Executioner: the Great Gutgouger (a two-handed hooked flail), loops of guts hung from his belt, iron helm
BRAGG = OgX(2, plate=IRON, cloth=pal('#5a3a1a', '#2a1a08', '#8a6a42'), hat='helm', gutp=GUT, deco=('guts', 'blood'))
char('ogre-executioner', BRAGG, gutgouger_act)

# ---- Red Captain: the hunt-father: red braids and a sabre cat pelt for a hood, red furs, javelins
RED CAPTAIN = OgX(1, cloth=REDF, hat='sabre', beard=REDH, gutp=GUT, pads=REDF)
char('red-captain', RED CAPTAIN, javelin_act, back=javelins_back)

# ================================================================ the rank and file
# ---- Hunters: shaggy furs, fur hats, harpoon launchers; the leader with a blood vulture on his shoulder
HUNT = [OgX(1, cloth=FUR, hat='fur', gutp=GUT, pads=FUR), OgX(0, cloth=FUR, hat='topknot', beard=pal('#4a3a2a', '#201810', '#7a6a58'), gutp=GUT, pads=FUR),
        OgX(2, cloth=FUR, hat='fur', gutp=GUT, pads=FUR)]
for i, B_ in enumerate(HUNT):
    SHEET.add('tow-ogr-hunters' + (f'#v{i}' if i else ''), on40(pic(B_, harpoon_act, back=fur_cloak())), *O40)
SHEET.add('tow-ogr-hunters-champion', on40(pic(HUNT[0], harpoon_act, back=fur_cloak(), after=lambda a, B: vulture(a, 270, 170, 1.1))), *O40)

# ---- Cleavers: the butchers' gutseers: hooded, stained aprons, bloody iron gut-plates, cleavers
CLV = [OgX(0, cloth=APRON, hat='hood', gutp=IRON, deco=('blood',)), OgX(1, cloth=APRON, hat='bare', jaw='skin', gutp=IRON, deco=('blood',)),
       OgX(2, cloth=APRON, hat='hood', gutp=IRON, deco=('blood',))]
for suf, act_ in (('', one_cleaver()), ('-paired', two_cleavers())):
    for i, B_ in enumerate(CLV):
        SHEET.add(f'tow-ogr-cleavers{suf}' + (f'#v{i}' if i else ''), on40(pic(B_, act_)), *O40)
SHEET.add('tow-ogr-cleavers-champion', on40(pic(OgX(1, cloth=APRON, hat='hood', gutp=IRON, face='maw', deco=('blood',)), two_cleavers(118))), *O40)


# ---- Lesser Goblins: the Honcho and the Groinbiters (20 x 20), og's goblins in scrap
def gob_pic(B, weapon, shield=False, role=None, extra=None):
    f = OG.figure(B, weapon, shield, role)

    def draw():
        a = f()
        if extra:
            extra(a)
        return a
    return draw


def throw_act(B):
    """throwing weapons: a jagged stone raised in the right hand, two more in the left (drawn on og's frame, shrunk)"""
    def draw():
        a = Art(); a.shadow()
        B.body(a)
        limb3(a, B, (130, 194), (100, 210), (112, 160))
        stone(a, 112, 146, 16)
        fist(a, (112, 160), B.fr, B.hand, (0, -1))
        limb3(a, B, (270, 194), (300, 236), (282, 280))
        stone(a, 270, 292, 12); stone(a, 294, 290, 11)
        fist(a, (282, 280), B.fr, B.hand, (0, 1))
        B.top(a)
        grow(a, 0.82, 200, 236)
        return a
    return draw


GROIN = [GRN.G2('cap', nose=1.3, robe=GNOBT), GRN.G2('helm', nose=1.1, robe=RUST), GRN.G2('none', nose=1.5, robe=GNOBT)]
for suf, w_, sh in (('', 'hand', False), ('-paired', 'paired', False), ('-shield', 'hand', True)):
    for i, B_ in enumerate(GROIN):
        SHEET.add(f'tow-ogr-groinbiters{suf}' + (f'#v{i}' if i else ''), gob_pic(B_, w_, sh), (20, 20))
for i, B_ in enumerate(GROIN):
    SHEET.add('tow-ogr-groinbiters-ranged' + (f'#v{i}' if i else ''), throw_act(B_), (20, 20))
for role in ('champion', 'standard', 'musician'):
    SHEET.add(f'tow-ogr-groinbiters-{role}', gob_pic(GRN.G2('helm', nose=1.3, robe=RUST, armour=role == 'champion'), 'hand', False, role), (20, 20))


HONCHO = GRN.G2('helm', nose=1.6, robe=pal('#6a2a1a', '#34100a', '#9a5a46'), armour=True, feathers=1)
SHEET.add('tow-ogr-honcho', gob_pic(HONCHO, 'hand', True, 'champion'), (20, 20))


# ================================================================ BIG sheet
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def add_big(key, fn, base, ov=1.6, vs=(), size=None):
    BIGS.add(key, fn, base, ov, size or canvas(base, ov))
    for j, v in enumerate(vs, 1):
        BIGS.add(f'{key}#v{j}', v, base, ov, size or canvas(base, ov))


# ---- Gold Tyrant (40 x 80): the Overtyrant: vast, crowned, gold teeth and gold jaw, purple robes, the Sceptre of
#      the Titans and a goblet; heaped gold and chests behind him, two lesser goblin servants before him
GOLD TYRANT = OgX(0, plate=GOLD, cloth=PURPLE, hat='crown', jaw='gold', gutp=GOLD, fat=1.35, deco=('goldteeth',))
char('gold-tyrant', GOLD TYRANT, sceptre_act, sheet=False)


def gold_heap(a, cx, cy, w, h):
    a.blob(ell(cx, cy, w, h, 16), GOLDCOIN['b'], GOLDCOIN['d'], GOLDCOIN['l'], ink=4)
    for i in range(26):
        x = cx + ((i * 97) % int(w * 1.6)) - w * 0.8
        y = cy + ((i * 61) % int(h * 1.4)) - h * 0.7
        a.blob(ell(x, y, 16, 11, 8, (i * 37) % 180), GOLDCOIN['l'], GOLDCOIN['d'], None, ink=2)


def chest(a, x, y, w, h):
    a.blob([(x - w, y - h), (x + w, y - h), (x + w, y + h), (x - w, y + h)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=4)
    for yy in (y - h * 0.4, y + h * 0.4):
        a.line([(x - w, yy), (x + w, yy)], 7, BRASS['b'])
    a.blob(ell(x, y - h - 4, w * 0.8, 12, 10), GOLDCOIN['l'], GOLDCOIN['d'], None, ink=2)


def gold tyrant():
    a = Big(640, 1280)
    a.shadow(320, 660, 290, 560)
    gold_heap(a, 320, 330, 270, 220)
    chest(a, 150, 230, 70, 50); chest(a, 490, 250, 64, 46)
    gold_heap(a, 320, 520, 240, 110)
    embed(a, CH['gold-tyrant'][1](), 320, 690, 200, 230, 1.85, drop_shadow=True)
    for x0 in (150, 490):   # lesser goblin servants fanning and bowing before him
        G = GRN.G2('cap', nose=1.4, robe=PURPLE)
        embed(a, OG.figure(G, 'hand', False)(), x0, 1080, 200, 220, 0.85, drop_shadow=True)
    for x, y in ((90, 960), (560, 980), (260, 1180), (420, 1170)):
        a.blob(ell(x, y, 14, 10, 8), GOLDCOIN['l'], GOLDCOIN['d'], None, ink=2)   # spilt coins
    return a


add_big('tow-ogr-gold-tyrant', gold tyrant, (40, 80), 1.6)

# ---- Butcher Prophet (40 x 80): pallid, hooded, bloody, two cleavers; the Cauldron of the Great Maw chained to
#      his back, bones and stew in it
BUTCHER PROPHET = OgX(2, cloth=APRON, hat='hood', skin=PALESK, gutp=IRON, face='maw', deco=('blood', 'fangs'))
char('butcher-prophet', BUTCHER PROPHET, two_cleavers(110), sheet=False)


def cauldron(a, cx, cy, r, fire=True, stew=pal('#7a4a22', '#3e220a', '#a87a4a')):
    if fire:
        for i in range(7):
            t = math.radians(i * 52)
            x, y = cx + math.cos(t) * r * 0.92, cy + math.sin(t) * r * 0.92
            a.blob([(x - 18, y), (x + math.cos(t) * 40, y + math.sin(t) * 40, 1), (x + 18, y)], FIRE['b'], FIRE['d'], FIRE['l'], ink=3)
    a.blob(ell(cx, cy, r, r * 0.94, 18), IRON['b'], IRON['d'], IRON['l'], ink=5)
    a.blob(ell(cx, cy, r * 0.8, r * 0.75, 16), stew['b'], stew['d'], stew['l'], ink=3)
    for x, y, rr in ((-0.3, -0.2, 0.12), (0.25, 0.1, 0.1), (-0.05, 0.3, 0.08), (0.35, -0.3, 0.07)):
        a.blob(ell(cx + x * r, cy + y * r, rr * r, rr * r * 0.8, 8), stew['l'], stew['d'], None, ink=2)   # bubbles
    a.tube([(cx - r * 0.4, cy + r * 0.05), (cx + r * 0.1, cy - r * 0.35)], r * 0.08, BONE['b'], BONE['d'], BONE['l'])   # a thighbone
    skull(a, cx + r * 0.22, cy + r * 0.28, r * 0.13, BONE)
    for s in (-1, 1):   # the handles
        a.blob(ell(cx + s * r * 1.02, cy, r * 0.12, r * 0.2, 8), IRON['d'], '#000', IRON['b'], ink=3)


def butcher prophet():
    a = Big(640, 1280)
    a.shadow(320, 640, 290, 560)
    cauldron(a, 320, 400, 230, fire=False)
    for s in (-1, 1):   # chains from the cauldron's handles to his shoulders
        chain_links(a, (320 + s * 230, 400), (320 + s * 150, 640), 7, 12)
    for x, y in ((150, 250), (490, 260), (320, 170)):   # skulls hung from the rim
        skull(a, x, y, 22, BONE)
    embed(a, CH['butcher-prophet'][1](), 320, 800, 200, 220, 1.75, drop_shadow=True)
    return a


add_big('tow-ogr-butcher-prophet', butcher prophet, (40, 80), 1.6)

# ---- Slave Lord (40 x 80): the Great Bullplate, a Soul-binder chain in each hand, two shackled slaves before him
SLAVE LORD = OgX(1, plate=IRON, cloth=pal('#2a2a30', '#101014', '#5a5a66'), hat='helm', gutp=BRASS, face='bull', beard=pal('#3a2a1a', '#1a1008', '#6a5a46'))
char('slave-lord', SLAVE LORD, chains_act, sheet=False)


def slave(i):
    S_ = Human(SLAVE, SLAVE, plate=None, hat='none', hair=['brown', 'grey', 'black'][i % 3], beard=i % 2 == 0, slim=0.92)
    f = Art(); f.shadow()
    S_.body(f)
    limb3(f, S_, (140, 194), (170, 236), (192, 262))
    limb3(f, S_, (260, 194), (230, 236), (208, 262))
    f.blob(ell(200, 264, 26, 12, 8), IRON['b'], IRON['d'], IRON['l'], ink=3)   # manacles
    S_.top(f)
    f.blob(ell(200, 214, 34, 14, 10), IRON['b'], IRON['d'], IRON['l'], ink=3)   # the iron collar
    return f


def slave lord():
    a = Big(640, 1280)
    a.shadow(320, 640, 290, 560)
    for i, (x, y) in enumerate(((175, 1020), (465, 1020))):
        a.shadow(x, y + 10, 90, 76)
        embed(a, slave(i), x, y, 200, 220, 1.35, drop_shadow=True)
    # chains from the slaves' collars back to Slave Lord
    for x in (175, 465):
        chain_links(a, (x, 990), (320 + (x - 320) * 0.7, 780), 7, 12)
    embed(a, CH['slave-lord'][1](), 320, 520, 200, 220, 1.75, drop_shadow=True)
    return a


add_big('tow-ogr-slave-lord', slave lord, (40, 80), 1.6)

# ---- Iron-Skinned Champion on the Iron Rhino Ox (50 x 100): a daemon rhino ox of black iron plates, riveted, eyes like a furnace,
#      smoke from its nostrils; Iron-Skinned Champion iron-skinned in a full iron helm, a warhammer
IRON-SKINNED CHAMPION = OgX(0, plate=IRONS, cloth=BLACKC, hat='ironhelm', skin=OGSK[0], gutp=IRONS, pads=IRONS)
IRON-SKINNED CHAMPION.up = IRON-SKINNED CHAMPION.fore = IRONS
kit_char('iron-skinned-champion', IRON-SKINNED CHAMPION, 'hammer')
IRONR = pal('#4e5058', '#202228', '#80848e')


def iron_rhino-ox(a, cx):
    OGB.boar(a, cx, 180, 1.75, IRONR, armour=IRONS)
    for y in range(380, 1000, 90):   # riveted plate seams across the back
        a.line([(cx - 120, y), (cx + 120, y)], 6, '#141418')
        for dx in (-90, -30, 30, 90):
            a.dot(cx + dx, y + 10, 5, METAL['l'], ink=2)
    for s in (-1, 1):
        a.dot(cx + s * 36, 1040, 11, '#ff6a1a', ink=2)   # furnace eyes
    a.blob([(cx - 36, 1110), (cx, 1290, 1), (cx + 36, 1110)], IRONS['l'], IRONS['d'], IRONS['b'], ink=4)   # the iron horn
    for s in (-1, 1):   # smoke from the nostrils
        for j, r in enumerate((18, 24, 30)):
            a.blob(ell(cx + s * (40 + j * 26), 1140 + j * 40, r, r * 0.8, 10), pal('#8a8a8a', '#4a4a4a', '#c8c8c8')['b'], '#4a4a4a', '#c8c8c8', ink=2)


def iron-skinned champion():
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 250, 540)
    iron_rhino-ox(a, cx)
    ride(a, 'iron-skinned-champion', cx, 620, 1.5)
    return a


add_big('tow-ogr-iron-skinned-champion', iron-skinned champion, (50, 100), 1.3)


# ---- the Slave Giant (50 x 50): a captive giant, bald, an iron collar and broken chains, ogre brands on his skin
GIANT = NOR.N(1, kind='bare', nhat='none', skin=pal('#b89a80', '#76584a', '#e2c6ac'), hair='brown', beard=True, slim=1.3,
              look=(NOR.NBRN, NOR.NRED), furc=NOR.FURB, fur=True, paint=pal('#3a2a1a', '#1a1008', '#6a5a46'))
GIANT.hairp = GIANT.skin


def giant_extra(a, cx, cy, k):
    from tow_humans import RH, LH
    for H, s in ((RH, -1), (LH, 1)):   # iron manacles on both wrists, broken chains dangling
        x, y = cx + (H[0] - 200) * k, cy + (H[1] - 245) * k
        a.blob(ell(x + s * 6 * k, y - 22 * k, 20 * k, 12 * k, 10), IRON['b'], IRON['d'], IRON['l'], ink=4)
        chain_links(a, (x + s * 16 * k, y - 20 * k), (x + s * 60 * k, y + 30 * k), 4, 8 * k)


add_big('tow-ogr-slave-giant', NOR.big_of(GIANT, 'club', (50, 50), 2.0, ov=1.3, extra=giant_extra), (50, 50), 1.3)


# ---- the Ice Mammoth (100 x 150): a woolly white mammoth, frost on its back, great tusks; two ogre Beast Riders
WOOL = pal('#d8d2c4', '#8e887a', '#f6f2e8')
HIDE = pal('#6a4a30', '#34200e', '#9a7a5a')


def ice_mammoth():
    o = Big(650, 975)
    o.shadow(325, 490, 250, 420)
    old = I.ELE
    I.ELE = WOOL
    I.elephant_body(o, HIDE, BONE, True, pal('#5aa6c8', '#2a6a8a', '#9ad0e8'))
    I.ELE = old
    for k in range(14):   # shaggy wool streaks
        x = 180 + k * 20
        o.line([(x, 280 + (k % 3) * 60), (x - 8, 350 + (k % 3) * 60)], 6, WOOL['d'])
        o.line([(x + 10, 520 + (k % 4) * 30), (x + 2, 590 + (k % 4) * 30)], 6, WOOL['d'])
    for x, y in ((190, 300), (460, 330), (200, 620), (450, 640), (325, 260)):   # icicles in the wool
        o.blob([(x - 10, y), (x, y + 34, 1), (x + 10, y)], ICE['b'], ICE['d'], ICE['l'], sharp=True, ink=2)
    for s in (-1, 1):   # long curved tusks sweeping out and forward
        o.tube([(325 + s * 48, 850), (325 + s * 130, 890), (325 + s * 160, 965)], 24, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
    o.blob([(222, 320), (428, 320), (436, 650), (214, 650)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=4)   # a plank saddle
    for y in (400, 480, 560):
        o.line([(226, y), (424, y)], 5, WOOD['d'])
    for j, (x, y, w_) in enumerate(((325, 420, 'spear'), (325, 570, 'hammer'))):
        B = OK.Ogre(j + 1, cloth=FUR, hat='fur' if w_ == 'spear' else 'topknot')
        B.nolegs = True
        f = figure(B, w_, False)()
        B.nolegs = False
        embed(o, f, x, y, 200, 220, 0.66, drop_shadow=True)
    a = Big(1300, 1950)
    embed(a, o, 650, 975, 325, 487, 1.9)
    return a


add_big('tow-ogr-ice-mammoth', ice_mammoth, (100, 150), 1.3)


# ================================================================ characters on the mounts they buy
MFANG = pal('#4a3a2e', '#221a12', '#7a6a5a')


def great-tusker_ridden(eid):
    """a Great Tusker (fielded with a character on 50 x 100): a great shaggy boar-bear, long tusks; the character riding"""
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 250, 540)
        OGB.boar(a, cx, 170, 1.72, MFANG, armour=IRON)
        for y in range(420, 980, 60):   # long shaggy fur down the flanks
            for s in (-1, 1):
                a.line([(cx + s * 120, y), (cx + s * 150, y + 34)], 9, MFANG['d'])
        for s in (-1, 1):   # long tusks curving up and out
            a.tube([(cx + s * 40, 1100), (cx + s * 120, 1170), (cx + s * 150, 1110)], 22, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
        ride(a, eid, cx, 610, 1.5)
        return a
    return draw


def grimhorn_ridden(eid):
    """ok's Grimhorn Rhino Ox, the character riding"""
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 250, 540)
        OGB.boar(a, cx, 180, 1.75, pal('#6a5a4a', '#32281e', '#9a8a78'), armour=IRON)
        a.blob([(cx - 34, 1110), (cx, 1296, 1), (cx + 34, 1110)], BONE['b'], BONE['d'], BONE['l'])   # the grimhorn
        ride(a, eid, cx, 620, 1.5)
        return a
    return draw


def chariot_ridden(eid):
    """ok's Rhino Ox Chariot, the character in the car instead of the crew"""
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 230, 520)
        OGB.car(a, cx, 170, 480, lambda: ride(a, eid, cx, 330, 1.15))
        a.tube([(cx, 480), (cx, 600)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
        OGB.boar(a, cx, 520, 1.25, RHINO)
        a.blob([(cx - 22, 1180), (cx, 1296, 1), (cx + 22, 1180)], BONE['b'], BONE['d'], BONE['l'])
        return a
    return draw


for who in ('tyrant', 'bruiser'):
    eid = f'chieftains-{who}'
    add_big(f'tow-ogr-{eid}-great-tusker', great-tusker_ridden(eid), (50, 100), 1.3)
    add_big(f'tow-ogr-{eid}-grimhorn-rhino-ox', grimhorn_ridden(eid), (50, 100), 1.3)
    add_big(f'tow-ogr-{eid}-rhino-ox-chariot', chariot_ridden(eid), (50, 100), 1.3)


def mawpot(eid):
    """the Great Mawpot (fielded on 25 x 25): a great iron cauldron on a fire, the butcher behind it stirring, scalp-lesser-goblins"""
    def draw():
        a = Big(640, 640)
        a.shadow(320, 330, 290, 280)
        ride(a, eid, 320, 190, 1.0)
        cauldron(a, 320, 410, 170)
        a.tube([(250, 230), (300, 420)], 14, WOOD['b'], WOOD['d'], WOOD['l'])   # the stirring ladle
        for x0 in (90, 550):
            G = GRN.G2('none', nose=1.3, robe=GNOBT)
            embed(a, OG.figure(G, 'hand', False)(), x0, 470, 200, 220, 0.62, drop_shadow=True)
        return a
    return draw


add_big('tow-ogr-butchers-slaughtermaster-great-mawpot', mawpot('butchers-slaughtermaster'), (25, 25), 1.6, size=(640, 640))
add_big('tow-ogr-ogre-stargazer-great-mawpot', mawpot('ogre-stargazer'), (25, 25), 1.6, size=(640, 640))


def beast_ridden(kind, eid):
    """ok's Frost Tusker / Rock Horn (780 x 1300), the Huntmaster riding, set on the 100 x 150 base the game fields it on"""
    def draw():
        a = Big(1300, 1950)
        o = fresh(780, 1300, a)
        cx = 390
        o.shadow(cx, 680, 300, 520)
        S = pal('#7a6a5a', '#3e342a', '#aa9a88') if kind == 'rock-horn' else pal('#a8b0b8', '#5e666e', '#dce4ea')
        four_legs(o, cx, S, BONE, front=520, back=880)
        o.blob(ell(cx, 700, 230, 300, 18), S['b'], S['d'], S['l'])
        if kind == 'frost-tusker':
            for y in range(480, 940, 70):   # shaggy fur, an ice-rimed back
                o.line([(cx - 180, y), (cx - 140, y + 30)], 8, S['d']); o.line([(cx + 180, y), (cx + 140, y + 30)], 8, S['d'])
            o.blob(ell(cx, 860, 90, 70), ICE['b'], '#6ab0d0', '#ffffff')
            for s in (-1, 1):
                o.tube([(cx + s * 60, 1060), (cx + s * 180, 1180), (cx + s * 120, 1260)], 30, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
        else:
            for y in range(480, 940, 70):
                o.blob(ell(cx, y, 120, 26), S['l'], S['b'], None, ink=3)   # stony plates
            for s in (-1, 1):
                o.blob([(cx + s * 50, 1080), (cx + s * 150, 1180), (cx + s * 120, 1250, 1), (cx + s * 90, 1150)], BONE['b'], BONE['d'], BONE['l'])
        o.blob(ell(cx, 1060, 140, 110, 16), S['b'], S['d'], S['l'])
        for s in (-1, 1):
            o.dot(cx + s * 60, 1060, 10, '#ffd23a', ink=2)
        o.blob([(cx - 120, 520), (cx + 120, 520), (cx + 130, 760), (cx - 130, 760)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=4)   # a plank saddle
        ride(o, eid, cx, 620, 1.4)
        embed(a, o, 650, 975, 390, 650, 1.5)
        return a
    return draw


add_big('tow-ogr-huntmaster-frost-tusker', beast_ridden('frost-tusker', 'huntmaster'), (100, 150), 1.3)
add_big('tow-ogr-huntmaster-rock-horn', beast_ridden('rock-horn', 'huntmaster'), (100, 150), 1.3)


# ---------------------------------------------------------------- into the game:
import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('ogr', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
