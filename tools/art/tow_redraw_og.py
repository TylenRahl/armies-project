# ORC & GOBLIN TRIBES, REDRAWN AS TOKENS — round 1: everyone on foot, after the Warriors of Chaos.
# The approved token style (previews/tow-token-radical-4.png, the orcs
# chosen there: bulky, seen from above, face and tusks, fur/iron shoulders) with every weapon kit the
# army list gives each unit (the kit survey, old-data-builders/tow_kit_survey.py): choppa, choppa + shield, paired choppas, spear (+shield),
# great weapon (+shield on the back), bows; a mix of looks per model. Plain shields (rim, boss, shading).
# The previous drawings of this army: tow_redraw_og_pixel_superseded.py; their pictures backed up in
# public/tow/images/superseded-og-pixel2/. Mounts, chariots, trolls, giant, wyvern, cave beast monsters and the
# machines keep their pictures this round (PARTIAL).
#
#   python3 tools/art/tow_redraw_og.py svg           -> tools/art/token-og/all.html (prints the page height)
#   tools/art/token-svg/shot.sh tools/art/token-og <h>   -> tools/art/token-og/all.png
#   python3 tools/art/tow_redraw_og.py preview       -> previews/tow-redraw-og-kits.png
#   python3 tools/art/tow_redraw.py write og         (only once the sheet is approved)
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, legs, torso, haft, axe_head, cleaver,
                           sword, spear, club, round_shield, shape_shield, banner_pole, chain, orc_head, INK, IW,
                           GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, BONE, IRON, GREEN, DGREEN, SKINP, CHECK, RUST, PAINT)
from tow_token_svg4 import (RH, LH, front_arms, orc_cap, great_choppa_front, great_axe_front, bow_front, skull, belt, BONE2,
                            OGREEN)
from tow_token_lib import Sheet, grow, main

PARTIAL = True
OVERHANG = 1.6
OUT = os.path.join(HERE, 'token-og')
SHEET = Sheet(OUT)
ROBE = pal('#2e2c36', '#141218', '#5a5668')
GOB = pal('#7fa83e', '#4a6a1e', '#b6d872')
NOSE = pal('#8fb84a', '#557a24', '#c4e080')
TUNIC = pal('#7a5a32', '#44301a', '#a88456')
HOODS = [ROBE, pal('#3a2a44', '#1a1220', '#6a5478'), pal('#2a3238', '#12161a', '#566470')]


# ---------------------------------------------------------------- bodies
class Orc:
    """An Orc Boy. look: head style, pads 'fur' | 'iron', cap None | 'horned' | 'plain' | 'boar'."""
    def __init__(self, head='mohawk', pads='fur', cap=None, skin=GREEN, belly=LEATH, plate=None, big=1.0, jaw=False, war=False):
        self.head, self.pads, self.cap, self.skin, self.belly, self.plate, self.big, self.jaw, self.war = head, pads, cap, skin, belly, plate, big, jaw, war
        self.up = self.fore = self.hand = skin
        self.gaunt = IRON if plate else LEATH
        self.aw, self.fr = (46, 36, 30), 21
        self.shield_face, self.shield_rim = (IRON if plate else WOOD), (METAL if plate else IRON)

    nolegs = False   # a rider (tow_og_big.rider): no legs

    def body(self, a):
        if not self.nolegs:
            legs(a, (174, 272), (228, 272), LEATH if not self.plate else IRON, LEATH if not self.plate else IRON,
                 hipL=(180, 236), hipR=(220, 236), w=34)
        if self.plate:
            torso(a, 200, 208, 86, 64, self.plate, sq=0.25)
            for y in (232, 252):
                a.line([(150, y), (250, y)], 4, '#0b0b0b')
        else:
            torso(a, 200, 208, 80, 62, self.skin, belly=self.belly)
        if self.war:   # Savage Orcs: warpaint and a bone necklace, a fur loincloth
            a.line([(150, 206), (176, 232)], 6, PAINT); a.line([(250, 206), (224, 232)], 6, PAINT)
            for x, y in ((156, 232), (176, 246), (200, 252), (224, 246), (244, 232)):
                a.blob([(x - 5, y - 6), (x, y + 10, 1), (x + 5, y - 6)], BONE['b'], BONE['d'], None, ink=3)

    def top(self, a):
        for x in (130, 270):
            if self.pads == 'fur':
                a.blob(ell(x, 184, 34, 28), FUR['b'], FUR['d'], FUR['l'])
            elif self.pads == 'iron':
                a.blob(ell(x, 184, 34, 28), IRON['b'], IRON['d'], IRON['l'])
            elif self.pads == 'check':
                T.pad(a, (x - 2 if x < 200 else x + 2, 182), 48, 40, IRON, CHECK, 0, spikes=3, out=-1 if x < 200 else 1, spike_col=IRON)
        if self.war:   # feathers fanned behind the head
            for i, c in enumerate(('#d9442f', '#f2d24b', '#2f6fd0', '#f2d24b', '#d9442f')):
                t = math.radians(-150 + i * 30)
                a.blob([(194, 150), (200 + math.cos(t) * 62 - 8, 150 + math.sin(t) * 62), (200 + math.cos(t) * 82, 150 + math.sin(t) * 82, 1),
                        (200 + math.cos(t) * 62 + 8, 150 + math.sin(t) * 62), (206, 150)], c, '#4a2a10', None, ink=4)
        r = 46 * self.big
        orc_head(a, (200, 182), r, self.skin, self.head, jaw_open=self.jaw)
        if self.war:
            a.line([(172, 198), (228, 198)], 6, PAINT)
        if self.cap:
            orc_cap(a, (200, 182), r, IRON if self.plate or self.cap != 'boar' else LEATH, self.cap)


class Gob:
    """A goblin: small, drawn on the orc's frame and scaled down. night=True: the black pointed hood."""
    def __init__(self, night=True, hood=0, nose=1.0):
        self.night, self.hoodp, self.nose = night, HOODS[hood % len(HOODS)], nose
        self.up = self.fore = self.hand = GOB
        self.gaunt = None
        self.aw, self.fr = (32, 26, 22), 15
        self.shield_face, self.shield_rim = (self.hoodp if night else TUNIC), IRON

    nolegs = False

    def body(self, a):
        if not self.nolegs:
            legs(a, (178, 270), (222, 270), GOB, LEATH, hipL=(184, 236), hipR=(216, 236), w=26)
        torso(a, 200, 210, 64, 52, self.hoodp if self.night else TUNIC)
        belt(a, 244, 60, LEATH, BRASS)

    def top(self, a):
        x, y = 200, 186
        for s in (-1, 1):   # long ears out to the sides
            a.blob([(x + s * 26, y), (x + s * 74, y - 22, 1), (x + s * 30, y + 16)], GOB['b'], GOB['d'], GOB['l'])
        # the face peeks out at the front; a long nose forward
        a.blob(ell(x, y + 22, 30, 24, 12), GOB['b'], GOB['d'], GOB['l'])
        a.blob([(x - 9, y + 26), (x, y + 26 + 34 * self.nose, 1), (x + 9, y + 26)], NOSE['b'], NOSE['d'], NOSE['l'], ink=4)
        for s in (-1, 1):
            a.dot(x + s * 13, y + 24, 4.2, '#ff2a12')
        if self.night:
            # the hood: rounded over the head, its point trailing BACK
            a.blob([(x - 38, y + 14), (x - 40, y - 20), (x - 14, y - 52), (x + 4, y - 96, 1), (x + 18, y - 50), (x + 40, y - 18), (x + 38, y + 14), (x, y + 2)],
                   self.hoodp['b'], self.hoodp['d'], self.hoodp['l'])
        else:
            a.blob([(x - 34, y + 10), (x - 32, y - 22), (x, y - 36), (x + 32, y - 22), (x + 34, y + 10), (x, y)], LEATH['b'], LEATH['d'], LEATH['l'])
            a.dot(x, y - 14, 4, BRASS['b'], ink=2)


# ---------------------------------------------------------------- weapons (shared)
def limb3(a, B, S_, E, H, gaunt=True):
    arm(a, S_, E, H, B.up, B.fore, B.hand, w=B.aw, gaunt=B.gaunt if gaunt else None)


def bone_club(a, H, u):
    club(a, H, u, 92, bone=True)


def right_weapon(a, B, kind='choppa'):
    H = (96, 286)
    limb3(a, B, (130, 194), (88, 238), H)
    if kind == 'choppa':
        cleaver(a, H, unit((-0.2, 1)), 1, 88)
    elif kind == 'bone':
        bone_club(a, H, unit((-0.2, 1)))
    elif kind == 'stabba':
        sword(a, H, unit((-0.2, 1)), 70, METAL, guard=IRON, w=8)
    fist(a, H, B.fr, B.hand, (0, 1))


def left_free(a, B):
    limb3(a, B, (270, 194), (308, 240), (286, 284))
    fist(a, (286, 284), B.fr, B.hand, (0, 1))


def left_shield(a, B, r=56):
    limb3(a, B, (270, 194), (304, 238), (270, 270), gaunt=False)
    round_shield(a, (282, 276), r, -20, B.shield_face, B.shield_rim, B.shield_rim, squash=0.62)


def back_shield(a, B, r=60):
    round_shield(a, (206, 116), r, 8, B.shield_face, B.shield_rim, B.shield_rim, squash=0.58, thick=7)


def right_spear(a, B, bone=False):
    limb3(a, B, (130, 194), (90, 214), (80, 172))
    spear(a, (86, 96), (70, 372), 11, BONE if bone else METAL, WOOD, 44)
    fist(a, (80, 172), B.fr, B.hand, (0, -1))


def paired(a, B, kind='choppa'):
    for S_, E, H, side, d in (((130, 194), (90, 240), (110, 286), 1, (-0.25, 1)), ((270, 194), (310, 240), (290, 286), -1, (0.25, 1))):
        limb3(a, B, S_, E, H)
        if kind == 'bone':
            bone_club(a, H, unit(d))
        elif kind == 'stabba':
            sword(a, H, unit(d), 66, METAL, guard=IRON, w=8)
        else:
            cleaver(a, H, unit(d), side, 80)
        fist(a, H, B.fr, B.hand, (0, 1))


def both_front(a, B, w):
    front_arms(a, B.up, fore=B.fore, gaunt=B.gaunt, hand=B.hand, w=B.aw, sh=((130, 194), (270, 194)))
    fist(a, RH, B.fr, B.hand, (0, 1)); w(); fist(a, LH, B.fr, B.hand, (0, 1))


def drum(a, B):
    # a war drum slung at the belly, a stick in each hand
    limb3(a, B, (130, 194), (110, 246), (150, 284))
    limb3(a, B, (270, 194), (290, 246), (250, 284))
    a.blob(ell(200, 300, 62, 40, 16), WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob(ell(198, 294, 50, 30, 16), BONE['b'], BONE['d'], BONE['l'], ink=4)
    for x in (156, 244):
        a.line([(x, 280), (x, 318)], 3, RED['b'])
    for H, d in (((150, 284), (0.5, 0.4)), ((250, 284), (-0.5, 0.4))):
        a.tube([H, add(H, unit(d), 40)], 7, WOOD['b'], WOOD['d'])
        a.blob(ell(*add(H, unit(d), 44), 8, 8), BONE['b'], BONE['d'], None, ink=3)
        fist(a, H, B.fr, B.hand, (0, 1))


def gob_horn(a, B):
    right_weapon(a, B, 'stabba')
    limb3(a, B, (270, 194), (306, 236), (296, 276))
    a.tube([(290, 262), (306, 290), (318, 322), (320, 346)], 12, BRASS['b'], BRASS['d'], BRASS['l'], smoothc=True)
    a.blob(ell(320, 354, 16, 11, 12), BRASS['b'], BRASS['d'], BRASS['l'])
    a.blob(ell(320, 356, 9, 5, 10), '#1a1208', '#000', None, ink=3)
    fist(a, (296, 276), B.fr, B.hand, (0, 1))


def figure(B, weapon='hand', shield=False, role=None, small=False):
    """weapon: hand | paired | spear | great | bow; role: champion | standard | musician."""
    goblin = isinstance(B, Gob)
    melee = 'stabba' if goblin else ('bone' if getattr(B, 'war', False) else 'choppa')

    def draw():
        a = Art(); a.shadow()
        if role == 'standard':
            if goblin:
                banner_pole(a, (222, 176), (250, 50), pal('#2a2a30', '#101014', '#5a5a66'))
                a.blob(ell(258, 92, 18, 18), '#f2e8b0', '#b0a060', None, ink=3)   # the bad moon, a plain disc
            else:
                banner_pole(a, (226, 172), (260, 36), RED)
                skull(a, 262, 40, 13, BONE2)
        if shield and weapon in ('great', 'paired', 'bow'):
            back_shield(a, B, 52 if goblin else 60)
        B.body(a)
        if role == 'champion':
            if goblin:
                right_weapon(a, B, 'stabba'); left_shield(a, B, 44)
            else:
                limb3(a, B, (130, 194), (84, 238), (90, 284))
                cleaver(a, (90, 284), unit((-0.15, 1)), 1, 112)
                fist(a, (90, 284), B.fr, B.hand, (0, 1))
                left_shield(a, B)
        elif role == 'musician':
            (gob_horn if goblin else drum)(a, B)
        elif weapon == 'hand':
            right_weapon(a, B, melee)
            if shield:
                left_shield(a, B, 44 if goblin else 56)
            else:
                left_free(a, B)
        elif weapon == 'spear':
            right_spear(a, B, bone=getattr(B, 'war', False))
            if shield:
                left_shield(a, B, 44 if goblin else 56)
            else:
                left_free(a, B)
        elif weapon == 'paired':
            paired(a, B, melee)
        elif weapon == 'great':
            both_front(a, B, (lambda: great_axe_front(a, METAL, WOOD, 1.25)) if B.plate else (lambda: great_choppa_front(a)))
        elif weapon == 'bow':
            limb3(a, B, (270, 194), (276, 262), (210, 322))
            limb3(a, B, (130, 194), (128, 250), (184, 262), gaunt=False)
            bow_front(a)
            fist(a, (210, 322), B.fr, B.hand, (0, 1)); fist(a, (184, 262), B.fr, B.hand, (1, 0))
        B.top(a)
        if goblin:
            grow(a, 0.82, 200, 236)
        return a
    return draw


# ---------------------------------------------------------------- characters with their own drawing
def warboss(weapon='hand', shield=False):
    B = Orc('scar', 'check', 'horned', skin=OGREEN, plate=IRON, big=1.1, jaw=True)
    B.aw, B.fr = (50, 40, 32), 22
    return figure(B, weapon, shield, role='champion' if weapon == 'hand' and shield else None)


def bigboss_bsb():
    def draw():
        a = Art(); a.shadow()
        haft(a, (220, 176), (262, 26), 10, WOOD)
        a.blob([(258, 30, 1), (316, 44, 1), (306, 120, 1), (262, 112, 1)], RED['b'], RED['d'], RED['l'], sharp=True)
        for i in range(3):
            for j in range(4):
                if (i + j) % 2 == 0:
                    x = 266 + i * 14; y = 40 + j * 18 + i * 3
                    a.raw(f'<rect x="{x}" y="{y}" width="13" height="16" fill="#141414" transform="rotate(10 {x} {y})"/>')
        skull(a, 260, 22, 13, BONE2)
        B = Orc('mohawk', 'iron', None, skin=GREEN, plate=IRON, jaw=True)
        B.body(a)
        right_weapon(a, B, 'choppa'); left_free(a, B)
        B.top(a)
        return a
    return draw


def weirdboy():
    a = Art(); a.shadow()
    a.blob([(130, 176), (200, 150), (270, 176), (290, 262, 1), (250, 240), (226, 276, 1), (200, 246), (174, 276, 1), (150, 240), (110, 262, 1)], FUR['b'], FUR['d'], FUR['l'])
    B = Orc('bald', None, None, skin=GREEN, belly=FUR)
    B.body(a)
    for x, y in ((176, 250), (200, 256), (224, 250)):
        skull(a, x, y, 8)
    # the staff, skulls and bones lashed at its head, held forward
    limb3(a, B, (130, 194), (92, 226), (80, 270))
    haft(a, (84, 150), (72, 350), 11, pal('#5a4a2a', '#2a2010', '#8a7a52'))
    skull(a, 72, 360, 15)
    for s in (-1, 1):
        a.tube([(72, 340), (72 + s * 26, 332)], 6, BONE['b'], BONE['d'])
    fist(a, (80, 270), 21, GREEN, (0, 1))
    # the other hand crackling with green War Cry! power
    limb3(a, B, (270, 194), (312, 234), (304, 280))
    a.blob([(282, 300), (290, 270), (300, 286), (306, 250, 1), (314, 282), (326, 264, 1), (328, 302), (306, 320)],
           '#8cff4a', '#3aa818', '#e6ffcc')
    fist(a, (304, 280), 21, GREEN, (0, 1))
    B.top(a)
    for i in range(6):   # a few sparks round the head
        t = math.radians(i * 60 + 15)
        a.line([(200 + math.cos(t) * 64, 182 + math.sin(t) * 60), (200 + math.cos(t) * 80, 182 + math.sin(t) * 74)], 5, '#8cff4a')
    return a


def bully():
    def draw():
        a = Art(); a.shadow()
        B = Orc('scar', 'iron', 'plain', skin=GREEN, jaw=True)
        B.body(a)
        right_weapon(a, B, 'choppa')
        # a whip coiled out from the other hand
        limb3(a, B, (270, 194), (308, 236), (292, 280))
        a.line([(292, 284), (320, 320), (300, 350), (330, 368), (350, 340)], 5, LEATH['d'], smoothc=True)
        fist(a, (292, 280), 21, GREEN, (0, 1))
        B.top(a)
        return a
    return draw


def crew():
    def draw():
        a = Art(); a.shadow()
        B = Gob(night=True)
        B.body(a)
        # a big mallet over the shoulder-forward, and a free hand
        limb3(a, B, (140, 196), (104, 236), (110, 278))
        haft(a, (114, 250), (98, 350), 9, WOOD)
        a.blob([(*add((98, 350), (-24, -4)), 1), (*add((98, 350), (22, -4)), 1), (*add((98, 350), (22, 26)), 1), (*add((98, 350), (-24, 26)), 1)],
               WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
        fist(a, (110, 278), 15, GOB, (0, 1))
        limb3(a, B, (260, 196), (296, 236), (280, 276))
        fist(a, (280, 276), 15, GOB, (0, 1))
        B.top(a)
        grow(a, 0.82, 200, 236)
        return a
    return draw


def fanatic():
    a = Art(); a.shadow(200, 220, 150, 130)
    # the spinning ball and chain: a motion ring, the iron ball out to one side
    a.raw('<circle cx="200" cy="220" r="150" fill="none" stroke="#c8c8c8" stroke-width="10" stroke-dasharray="26 18" opacity="0.8"/>')
    B = Gob(night=True)
    B.body(a)
    for S_, E, H in (((140, 196), (120, 160), (150, 130)), ((260, 196), (280, 160), (250, 130))):
        limb3(a, B, S_, E, H)
    chain(a, [(200, 126), (260, 96), (320, 110), (346, 150)], METAL, 6)
    ball = (350, 170)
    for i in range(8):
        d = (math.cos(math.radians(i * 45 + 10)), math.sin(math.radians(i * 45 + 10)))
        a.blob([add(ball, perp(d), 7), (*add(ball, d, 50), 1), add(ball, perp(d), -7)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
    a.blob(ell(ball[0], ball[1], 38, 38), IRON['b'], IRON['d'], IRON['l'])
    fist(a, (150, 130), 15, GOB, (0, -1)); fist(a, (250, 130), 15, GOB, (0, -1))
    B.top(a)
    return a


def cave-beast_hopper(champion=False):
    def draw():
        a = Art(); a.shadow(200, 220, 130, 120)
        SQ = pal('#d0402a', '#7a1a10', '#f2826a')
        # the cave-beast: a round red ball, all mouth at the front, two stubby feet
        for x in (150, 250):
            a.blob(ell(x, 300, 30, 22), SQ['d'], '#3a0a04', None)
        a.blob(ell(200, 220, 120, 112, 18), SQ['b'], SQ['d'], SQ['l'])
        a.blob([(110, 250), (290, 250), (260, 320), (200, 340), (140, 320)], '#3a0a0e', '#1a0406', None)
        for i in range(9):
            x = 128 + i * 18
            a.blob([(x - 7, 254), (x, 284, 1), (x + 7, 254)], BONE['l'], BONE['d'], None, sharp=True, ink=3)
        for s in (-1, 1):
            a.dot(200 + s * 60, 214, 11, '#ffe066', ink=3); a.dot(200 + s * 60, 214, 4, INK)
        # the goblin clinging on top, holding the cave beast's horns
        for s in (-1, 1):
            a.blob([(200 + s * 40, 150), (200 + s * 70, 120, 1), (200 + s * 56, 160)], BONE['b'], BONE['d'], None)
        B = Gob(night=True)
        g = Art(); g.n = 70000
        B.body(g)
        for S_, E, H in (((150, 196), (124, 170), (140, 140)), ((250, 196), (276, 170), (260, 140))):
            limb3(g, B, S_, E, H)
            fist(g, H, 15, GOB, (0, -1))
        if champion:
            spear(g, (110, 60), (130, 330), 9, METAL, WOOD, 34)
        B.top(g)
        a.raw('<g transform="translate(200,150) scale(0.62) translate(-200,-210)">' + ''.join(g.el) + '</g>')
        return a
    return draw


# ---------------------------------------------------------------- what the army gets (the kit survey, old-data-builders/tow_kit_survey.py)
ORC_LOOKS = [Orc('mohawk', 'fur'), Orc('scar', 'iron', jaw=True), Orc('topknot', 'fur'), Orc('bald', 'iron', 'horned')]
SAV_LOOKS = [Orc('bald', None, skin=SKINP, belly=FUR, war=True), Orc('mohawk', None, skin=SKINP, belly=FUR, war=True, jaw=True),
             Orc('topknot', None, skin=SKINP, belly=FUR, war=True)]
BLK_LOOKS = [Orc('scar', 'check', 'plain', skin=DGREEN, plate=IRON), Orc('bald', 'check', 'horned', skin=DGREEN, plate=IRON, jaw=True),
             Orc('mohawk', 'check', None, skin=DGREEN, plate=IRON), Orc('scar', 'check', 'boar', skin=DGREEN, plate=IRON)]
NG_LOOKS = [Gob(True, 0, 1.0), Gob(True, 1, 1.25), Gob(True, 2, 0.85)]
GB_LOOKS = [Gob(False, 0, 1.0), Gob(False, 0, 1.3), Gob(False, 0, 0.8)]

ORC_KITS = [('hand', 0), ('hand', 1), ('paired', 0), ('paired', 1), ('spear', 0), ('spear', 1)]
SAV_KITS = [('hand', 0), ('hand', 1), ('paired', 0), ('spear', 0), ('spear', 1)]
BLK_KITS = [('hand', 0), ('hand', 1), ('great', 0), ('great', 1), ('paired', 0), ('paired', 1)]
GOB_KITS = [('hand', 0), ('hand', 1), ('spear', 0), ('spear', 1), ('bow', 0)]
BOSS_KITS = [('hand', 1), ('hand', 0), ('great', 0), ('great', 1), ('paired', 0), ('paired', 1)]


def kit_key(base, weapon, sh):
    if weapon == 'bow':
        return base + '-shortbows'
    if weapon == 'hand':
        return base + ('-shield' if sh else '')
    return f'{base}-{weapon}' + ('-shield' if sh else '')


def add_family(base, looks, kits, size):
    for weapon, sh in kits:
        k = kit_key(base, weapon, sh)
        SHEET.add(k, figure(looks[0], weapon, sh), size)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', figure(L, weapon, sh), size)


add_family('tow-og-orc-boy', ORC_LOOKS, ORC_KITS, (25, 25))
add_family('tow-og-orc-boy-savage', SAV_LOOKS, SAV_KITS, (25, 25))
add_family('tow-og-black-orc', BLK_LOOKS, BLK_KITS, (30, 30))
add_family('tow-og-night-goblin', NG_LOOKS, GOB_KITS, (25, 25))
add_family('tow-og-goblin', GB_LOOKS, GOB_KITS, (25, 25))
SHEET.add('tow-og-orc-archer', figure(ORC_LOOKS[0], 'bow'), (25, 25))
for i, L in enumerate(ORC_LOOKS[1:], 1):
    SHEET.add(f'tow-og-orc-archer#v{i}', figure(L, 'bow'), (25, 25))
for role in ('champion', 'standard', 'musician'):
    SHEET.add(f'tow-og-orc-boy-{role}', figure(Orc('scar', 'iron', 'horned', jaw=True) if role == 'champion' else ORC_LOOKS[0], role=role), (25, 25))
    SHEET.add(f'tow-og-black-orc-{role}', figure(Orc('scar', 'check', 'horned', skin=DGREEN, plate=IRON, jaw=True) if role == 'champion' else BLK_LOOKS[0], role=role), (30, 30))
    SHEET.add(f'tow-og-night-goblin-{role}', figure(Gob(True, 1, 1.3) if role == 'champion' else NG_LOOKS[0], role=role), (25, 25))
    SHEET.add(f'tow-og-goblin-{role}', figure(Gob(False, 0, 1.3) if role == 'champion' else GB_LOOKS[0], role=role), (25, 25))
for weapon, sh in BOSS_KITS:
    k = 'tow-og-warboss' + ('' if (weapon, sh) == ('hand', 1) else ('-hand' if weapon == 'hand' else f'-{weapon}' + ('-shield' if sh else '')))
    SHEET.add(k, warboss(weapon, sh), (25, 25))
SHEET.add('tow-og-bigboss-bsb', bigboss_bsb(), (25, 25))
SHEET.add('tow-og-weirdboy', lambda: weirdboy(), (25, 25))
SHEET.add('tow-og-orc-bully', bully(), (25, 25))
SHEET.add('tow-og-goblin-crew', crew(), (25, 25))
SHEET.add('tow-og-fanatic', lambda: fanatic(), (25, 25))
SHEET.add('tow-og-cave-beast-hopper', cave-beast_hopper(False), (25, 25))
SHEET.add('tow-og-cave-beast-hopper-champion', cave-beast_hopper(True), (25, 25))

# ---------------------------------------------------------------- round 2: the big ones (tow_og_big.py)
import tow_og_big as OGB  # noqa: E402
NEW_KIND = {}
for k, (fn, base, ov, kind) in OGB.BIG.items():
    SHEET.add(k, fn, base, ov, OGB.canvas(base, ov))
    for i, vf in enumerate(OGB.BIGV.get(k, []), 1):
        SHEET.add(f'{k}#v{i}', vf, base, ov, OGB.canvas(base, ov))
    if kind:
        NEW_KIND[k] = kind
BASES = OGB.BASES

# --- NEW ART (no-picture units): Spider Swarms, Great Boar, Cave Beast Gobba, Colossal Cave Beast, Walking Idol ---
from tow_woc_big import Big, embed  # noqa: E402
def spider_swarm():
    a = Big(640, 640)
    a.shadow(320, 330, 230, 210)
    for i in range(9):
        ang = math.radians(i * 40)
        OGB.spider(a, 320 + math.cos(ang) * (70 + (i % 3) * 50), 320 + math.sin(ang) * (60 + (i % 3) * 45), 0.22, [OGB.SPID, pal('#5a4a3a', '#26180c', '#8a7660')][i % 2])
    return a


def great_boar():
    """50 x 100 mm x 1.3: a gigantic bloated beast, a vast gaping maw, orc crew on a platform on its back."""
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 650, 250, 540)
    P = pal('#8a9a6a', '#46522e', '#b8c898')
    a.tube([(cx, 480), (cx + 40, 330), (cx - 20, 200)], 80, P['b'], P['d'], P['l'], smoothc=True)
    for hip, paw in (((cx - 110, 600), (cx - 190, 540)), ((cx + 110, 600), (cx + 190, 540)), ((cx - 110, 900), (cx - 190, 960)), ((cx + 110, 900), (cx + 190, 960))):
        limb(a, hip, paw, 84, 60, P)
        a.blob(ell(paw[0], paw[1], 44, 30, 10), P['b'], P['d'], P['l'], ink=4)
    a.blob(ell(cx, 740, 190, 300, 18), P['b'], P['d'], P['l'])
    a.blob(ell(cx, 780, 120, 200, 16), pal('#d8d0a0', '#988e60', '#f4eccc')['b'], '#988e60', '#f4eccc', ink=4)
    a.blob(ell(cx, 1060, 150, 130, 16), P['b'], P['d'], P['l'])
    a.blob([(cx - 130, 1070), (cx + 130, 1070), (cx + 100, 1230), (cx, 1270, 1), (cx - 100, 1230)], '#3a0a0e', '#1a0406', None)
    for i in range(8):
        xx = cx - 90 + i * 26
        a.blob([(xx - 7, 1076), (xx, 1130, 1), (xx + 7, 1076)], BONE['l'], BONE['d'], None, sharp=True, ink=3)
    for s in (-1, 1):
        a.dot(cx + s * 70, 1020, 14, '#ff3b1f', ink=3)
    a.blob([(cx - 120, 560), (cx + 120, 560), (cx + 120, 800), (cx - 120, 800)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
    for x0, y0, g in ((cx - 60, 620, 0), (cx + 60, 620, 1), (cx, 740, 2)):
        OGB.rider(a, Gob(True, g), 'spear', False, None, x0, y0, 0.95)
    return a


def cave-beast_beast(big=False):
    def draw():
        a = Big(780, 1300) if big else Big(650, 975)
        cx = a.w // 2
        cy = 640 if big else 480
        a.shadow(cx, cy, 300 if big else 250, 520 if big else 400)
        r = 330 if big else 230
        OGB.cave beast(a, cx, cy + 60, r)
        for s in (-1, 1):
            a.blob(ell(cx + s * r * 0.9, cy + 60, 40, 60, 10), OGB.SQ['b'], OGB.SQ['d'], OGB.SQ['l'], ink=4)
        if big:
            for x0, y0, g in ((cx - 90, cy - 190, 0), (cx + 90, cy - 190, 1)):
                OGB.rider(a, Gob(True, g), 'spear', False, None, x0, y0, 0.95)
        else:   # the Gobba: a cave beast with a crude catapult strapped on, tenders with goads
            a.blob([(cx - 70, cy - 220), (cx + 70, cy - 220), (cx + 70, cy - 90), (cx - 70, cy - 90)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
            a.tube([(cx, cy - 150), (cx, cy + 10)], 20, WOOD['l'], WOOD['d'])
            a.blob(ell(cx, cy + 14, 34, 28), OGB.MUSH['b'], OGB.MUSH['d'], OGB.MUSH['l'], ink=4)
            for x0 in (cx - 120, cx + 120):
                OGB.rider(a, Gob(False, 0), 'spear', False, None, x0, cy - 140, 0.8)
        return a
    return draw


def idol():
    """100 x 100 mm x 1.3 = 1300: a vast stone idol of Brawn (or Cunning): a squat crude giant of rock with a jutting jaw."""
    a = Big(1300, 1300)
    cx, cy = 650, 650
    ST = pal('#9a9a92', '#52524c', '#cccac0')
    a.shadow(cx, cy, 560, 540)
    for s in (-1, 1):
        a.tube([(cx + s * 250, cy - 100), (cx + s * 400, cy + 100), (cx + s * 340, cy + 330)], 150, ST['b'], ST['d'], ST['l'], smoothc=True)
        a.blob(ell(cx + s * 340, cy + 350, 100, 80, 12), ST['l'], ST['b'], None, ink=5)
    a.blob(ell(cx, cy, 340, 300, 18), ST['b'], ST['d'], ST['l'])
    for i in range(10):
        a.line([(cx - 280 + i * 62, cy - 150), (cx - 260 + i * 62, cy + 120)], 6, ST['d'])
    a.blob([(cx - 260, cy + 120), (cx + 260, cy + 120), (cx + 220, cy + 330), (cx - 220, cy + 330)], ST['b'], ST['d'], ST['l'])
    a.blob(ell(cx, cy + 190, 190, 150, 14), ST['l'], ST['b'], None, ink=5)   # the great jaw
    for s in (-1, 1):
        a.blob([(cx + s * 70, cy + 260), (cx + s * 90, cy + 380, 1), (cx + s * 40, cy + 280)], BONE['b'], BONE['d'], BONE['l'], sharp=True, ink=4)
        a.dot(cx + s * 90, cy + 110, 30, '#ff3b1f', ink=5)
    a.blob([(cx - 160, cy - 210), (cx, cy - 320, 1), (cx + 160, cy - 210), (cx, cy - 150)], ST['b'], ST['d'], ST['l'])   # the crude crown
    a.blob(ell(cx, cy - 60, 70, 60), GREEN['b'], GREEN['d'], GREEN['l'], ink=5) if False else None
    return a


for k_, fn_, base_, ov_ in (('tow-og-spider-swarm', lambda: spider_swarm(), (40, 40), 1.6), ('tow-og-great-boar', lambda: great_boar(), (50, 100), 1.3),
                            ('tow-og-cave-beast-gobba', cave-beast_beast(False), (50, 75), 1.3), ('tow-og-colossal-cave-beast', cave-beast_beast(True), (60, 100), 1.3),
                            ('tow-og-rogue-idol', lambda: idol(), (100, 100), 1.3)):
    SHEET.add(k_, fn_, base_, ov_, OGB.canvas(base_, ov_))
    NEW_KIND[k_] = 'model'


MAINS = ('tow-og-orc-boy', 'tow-og-black-orc', 'tow-og-night-goblin', 'tow-og-goblin', 'tow-og-warboss', 'tow-og-orc-archer',
         'tow-og-wolf-rider', 'tow-og-boar-boy', 'tow-og-spider-rider', 'tow-og-troll', 'tow-og-troll-stone', 'tow-og-troll-river')
# new pictures with no old one, written beside one of the same base (common Goblins: their own look now)
BESIDE = {'tow-og-goblin': 'tow-og-night-goblin', 'tow-og-goblin-champion': 'tow-og-night-goblin-champion',
          'tow-og-goblin-standard': 'tow-og-night-goblin-standard', 'tow-og-goblin-musician': 'tow-og-night-goblin-musician'}
SPRITES, EXTRA, VARIANTS, OVERHANG_FOR = SHEET.wire(MAINS, BESIDE, NEW_KIND)
NEW = SHEET.NEW

CMD = lambda p: [f'tow-og-{p}-champion', f'tow-og-{p}-standard', f'tow-og-{p}-musician']
REGIMENTS = [
    (CMD('orc-boy'), 'tow-og-orc-boy-shield'),
    (CMD('orc-boy'), 'tow-og-orc-boy-savage-spear'),
    (CMD('black-orc'), 'tow-og-black-orc-great-shield'),
    (CMD('night-goblin'), 'tow-og-night-goblin-spear-shield'),
    (CMD('goblin'), 'tow-og-goblin-shortbows'),
]


def preview():
    """Every kit with its mix, 2x, then regiments at game size — for approval."""
    from PIL import ImageDraw
    from tow_redraw import regiment, FONT, BIG, FELT
    mains = [k for k, *_ in SHEET.items if '#v' not in k]
    imgs = {k: SHEET.token(k) for k, *_ in SHEET.items}
    variants = {}
    for k, *_ in SHEET.items:
        if '#v' in k:
            variants.setdefault(k.split('#')[0], []).append(imgs[k])
    groups = [('ORC WARRIORS', lambda k: k.startswith('tow-og-orc-boy') and 'savage' not in k), ('SAVAGE ORCS', lambda k: 'savage' in k),
              ('BLACK ORCS', lambda k: k.startswith('tow-og-black-orc')), ('NIGHT GOBLINS', lambda k: k.startswith('tow-og-night-goblin')),
              ('GOBLINS (their own look now)', lambda k: k.startswith('tow-og-goblin') and k != 'tow-og-goblin-crew'),
              ('BOSSES, ARCHERS, THE REST', lambda k: True)]
    done, blocks = set(), []
    for title, f in groups:
        ks = [k for k in mains if k not in done and f(k)]
        done.update(ks)
        blocks.append(('title', title))
        for i in range(0, len(ks), 8):
            blocks.append(('row', ks[i:i + 8]))
    fz = 2
    cell = 96 * fz + 12
    W = 16 + 8 * cell
    regs = [regiment(imgs, *r, variants=variants, overhang=OVERHANG) for r in REGIMENTS]
    rowh = lambda ks: max(imgs[k].height for k in ks) * fz + 26 + (64 if any(variants.get(k) for k in ks) else 0)
    H = 60 + sum(40 if b[0] == 'title' else rowh(b[1]) for b in blocks) + 50 + sum(r.height + 20 for r in regs)
    sheet = Image.new('RGB', (max(W, max(r.width for r in regs) + 32), H), FELT)
    d = ImageDraw.Draw(sheet)
    d.text((16, 14), 'Orc & Goblin Tribes tokens, round 1 (on foot): every weapon kit, 2x; small = the mix; shields held with choppa/spear, on the back otherwise', font=BIG, fill=(0xf2, 0xe6, 0xc8))
    y = 60
    for b in blocks:
        if b[0] == 'title':
            d.text((16, y + 8), b[1], font=BIG, fill=(0xf6, 0xd2, 0x5a)); y += 40
            continue
        x = 16
        for k in b[1]:
            d.text((x, y), k.replace('tow-og-', ''), font=FONT, fill=(0xf2, 0xe6, 0xc8))
            im = imgs[k].resize((imgs[k].width * fz, imgs[k].height * fz), Image.NEAREST)
            sheet.paste(im, (x, y + 20), im)
            vx = x
            for v in variants.get(k, []):
                sheet.paste(v, (vx, y + 24 + im.height), v); vx += v.width + 4
            x += cell
        y += rowh(b[1])
    d.text((16, y + 10), 'Regiments at game size (2x): bases a base apart, tokens overhang', font=BIG, fill=(0xf2, 0xe6, 0xc8))
    y += 50
    for r in regs:
        sheet.paste(r, (16, y), r); y += r.height + 20
    path = os.path.join(HERE, 'previews', 'tow-redraw-og-kits.png')
    sheet.save(path)
    print('preview', os.path.normpath(path), sheet.size)


from PIL import Image  # noqa: E402


def preview2():
    """Round 2 at 1x/2x: every picture, its mix, cavalry as units — for approval."""
    from PIL import ImageDraw
    from tow_redraw import FONT, BIG, FELT, big
    keys = [k for k in OGB.BIG]
    imgs = {k: SHEET.token(k) for k, *_ in SHEET.items if k.split('#')[0] in OGB.BIG}
    W = 2600
    x, y, rowh, place = 16, 60, 0, []
    for k in keys:
        f = 2 if imgs[k].width <= 160 else 1
        im = big(imgs[k], f)
        vs = [imgs[kk] for kk in imgs if kk.startswith(k + '#v')]
        w = max(im.width, sum(v.width + 4 for v in vs)) + 24
        h = im.height + 26 + (max((v.height for v in vs), default=0) + 6)
        if x + w > W:
            x, y, rowh = 16, y + rowh, 0
        place.append((k, im, vs, x, y)); x += w; rowh = max(rowh, h)
    H = y + rowh + 20
    sheet = Image.new('RGB', (W, H), FELT)
    d = ImageDraw.Draw(sheet)
    d.text((16, 14), 'Orc & Goblin Tribes round 2 — cavalry, chariots, trolls, monsters, cave beasts, tiny goblins, machines (cavalry 2x, big ones 1x; small = the mix)', font=BIG, fill=(0xf2, 0xe6, 0xc8))
    for k, im, vs, x0, y0 in place:
        d.text((x0, y0), k.replace('tow-og-', '') + ('  (new)' if k in NEW_KIND else ''), font=FONT, fill=(0xf2, 0xe6, 0xc8))
        sheet.paste(im, (x0, y0 + 20), im)
        vx = x0
        for v in vs:
            sheet.paste(v, (vx, y0 + 24 + im.height), v); vx += v.width + 4
    path = os.path.join(HERE, 'previews', 'tow-redraw-og-big.png')
    sheet.save(path)
    print('preview', os.path.normpath(path), sheet.size)

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'preview':
        preview()
    elif len(sys.argv) > 1 and sys.argv[1] == 'preview2':
        preview2()
    else:
        main(SHEET, sys.argv)
