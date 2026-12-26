# CHAOS DAEMONS, the gaps (Armies Project 9th edition) as TOKENS, prefix dae. Draws what tow_redraw_dc.py (prefix dc)
# left as borrowed stand-ins: the named daemons (First Daemon Prince, Exiled Wrath Daemon, Butcher Daemon, Skulltaker, Three-Headed Hound, Bloodborn Beast, Plague Father, Rain Father,
# Plague Tallyman, Plague Gardener, Arch Tempter, Daemon Duellist, Winged Prince, Tempter Twins, Talon of Excess, Voice of Excess, the Masque, Two-Headed Oracle, Scholar Daemon,
# Shapeshifter), the Exalted Daemon, the Bilepiper and Scrivener, and the units that wore another unit's picture (Plague Toads,
# Screamers, Pleasureseekers, the Exalted Fire Daemon, Firewyrms, Plague Drones, the Exalted Seeker Chariot, the Flaying Chariot).
# Same flat look and god colours as dc (its palettes and figures are imported from it).
#
#   python3 tools/art/tow_redraw_dae.py svg ; tools/art/token-svg/shot.sh tools/art/token-dae <h> ; python3 tools/art/tow_redraw.py write dae
#   python3 tools/art/tow_redraw_dae.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-dae-big <h>
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, legs, torso, haft, sword, spear, chain,
                           INK, GOLD, BRASS, RED, METAL, WOOD, BONE, IRON)
from tow_token_svg4 import RH, LH, skull
from tow_token_lib import Sheet
from tow_woc_big import Big, embed, fresh, wings, four_legs
import tow_woc_big as WB
import tow_og_big as G
import tow_redraw_dc as DC
from tow_redraw_dc import KH, NU, SL, TZ, BLU, BRIM, HORNK, FIRE, STEEDP, STEEDC, canvas

SHEET = Sheet(os.path.join(HERE, 'token-dae'))
BIGS = Sheet(os.path.join(HERE, 'token-dae-big'))

BELLY = pal('#c8a050', '#806020', '#f0d090')
PUS = ('#d8d06a', '#888020')
PARCH = pal('#e8dcb0', '#a89a6a', '#fff6d8')
TONGUE = pal('#e04a8a', '#8a1a4a', '#ff8ac0')
DKBLADE = pal('#3a3436', '#18141a', '#8a2a2a')
PFIRE = pal('#ff6ad0', '#b02a8a', '#ffd0f4')   # pink fire of Change


def add_big(key, fn, base, ov=1.6):
    BIGS.add(key, fn, base, ov, canvas(base, ov))


def swap(mod, **kw):
    """Run a drawing with some of a module's colours swapped: with swap(DC, KH=...): ..."""
    class _S:
        def __enter__(self):
            self.old = {k: getattr(mod, k) for k in kw}
            for k, v in kw.items():
                setattr(mod, k, v)

        def __exit__(self, *e):
            for k, v in self.old.items():
                setattr(mod, k, v)
    return _S()


def big_head_horns(a, x, y, k, P, horn=HORNK, L=1.0):
    """The Wrath Daemon's head at any size: long swept horns, a fanged snout forward, yellow eyes."""
    for s in (-1, 1):
        a.blob([(x + s * 14 * k, y - 6 * k), (x + s * 40 * L * k, y - 50 * L * k), (x + s * 30 * L * k, y - 96 * L * k, 1), (x + s * 22 * k, y - 40 * k), (x + s * 6 * k, y - 10 * k)],
               horn['b'], horn['d'], horn['l'])
    a.blob([(x - 22 * k, y), (x + 22 * k, y), (x + 16 * k, y + 42 * k), (x, y + 54 * k, 1), (x - 16 * k, y + 42 * k)], P['b'], P['d'], P['l'])
    a.blob(ell(x, y - 6 * k, 26 * k, 24 * k), P['b'], P['d'], P['l'])
    for s in (-1, 1):
        a.dot(x + s * 10 * k, y + 12 * k, 4 * k, '#ffd23a')


# ================================================================ on foot, 25 x 25 (400 frame, facing down)
def plague_body(a, P=NU, belly=True, w=70):
    legs(a, (178, 268), (222, 268), P, P, hipL=(184, 236), hipR=(216, 236), w=28)
    torso(a, 200, 214, w, 62, P)
    if belly:
        a.blob(ell(200, 240, 40, 26), BELLY['b'], BELLY['d'], None, ink=4)
    for x, y in ((166, 200), (232, 212), (190, 250)):
        a.blob(ell(x, y, 8, 6), PUS[0], PUS[1], None, ink=3)


def plague_eye(a, x, y, r=30):
    a.blob(ell(x, y, r, r * 0.93), NU['b'], NU['d'], NU['l'])
    a.dot(x, y + 12, 9, '#fff2b0', ink=3); a.dot(x, y + 12, 4, INK)


def flies(a, n=5, ph=0):
    for i in range(n):
        t = math.radians(i * 360 / n + ph)
        a.dot(200 + math.cos(t) * 130, 200 + math.sin(t) * 120, 3, INK)


def bilepiper():
    """Plague Piper: a plague daemon jester squeezing the gutpipes, a bag of guts with three drone pipes, a fool's cap with bells."""
    a = Art(); a.shadow()
    plague_body(a)
    # the gutpipes under the left arm: a bulging bag, three drones sticking back over the shoulder
    for (x1, y1) in ((300, 120), (322, 150), (276, 104)):
        a.tube([(262, 220), (x1, y1)], 9, BONE['b'], BONE['d'], BONE['l'])
        a.blob(ell(x1, y1, 9, 8), BRASS['b'], BRASS['d'], None, ink=3)
    a.blob(ell(262, 240, 46, 38, 14, 20), pal('#b07a6a', '#6a3a30', '#e0aa9a')['b'], '#6a3a30', '#e0aa9a')
    for x, y in ((250, 226), (276, 250)):
        a.dot(x, y, 5, '#8a3a30')
    arm(a, (262, 198), (300, 236), (282, 268), NU, NU, NU, w=(26, 22, 18))
    fist(a, (282, 268), 15, NU, (0, 1))
    # the chanter from the mouth down to the right hand, finger holes along it
    a.tube([(200, 214), (196, 300)], 10, WOOD['b'], WOOD['d'], WOOD['l'])
    a.blob(ell(196, 306, 12, 9), BRASS['b'], BRASS['d'], None, ink=3)
    for y in (240, 260, 280):
        a.dot(198, y, 2.5, INK)
    arm(a, (138, 198), (140, 250), (192, 268), NU, NU, NU, w=(26, 22, 18))
    fist(a, (192, 268), 14, NU, (0, 1))
    # the head in a two-pointed fool's cap with bells
    x, y = 200, 186
    for s in (-1, 1):
        a.tube([(x + s * 10, y - 16), (x + s * 50, y - 40), (x + s * 78, y - 20)], 18, [PURP, NU][s > 0]['b'], [PURP, NU][s > 0]['d'], [PURP, NU][s > 0]['l'], smoothc=True)
        a.dot(x + s * 82, y - 16, 9, GOLD['b'], ink=3)
    plague_eye(a, x, y)
    a.blob(ell(x, y - 18, 28, 12), PURP['b'], PURP['d'], None, ink=3)
    flies(a, 5, 10)
    return a


PURP = pal('#7a3a6a', '#3e1634', '#b06a9c')


def scrivener():
    """Plague Scribe: a bloated plague daemon clerk, a long scroll of tallies unrolled down the front, a quill, a lolling tongue."""
    a = Art(); a.shadow()
    plague_body(a, w=80, belly=False)
    # the scroll, held across the chest, unrolled down over the belly to the ground
    a.blob([(150, 236), (250, 236), (258, 352), (142, 352)], PARCH['b'], PARCH['d'], PARCH['l'], sharp=True, ink=4)
    for y in range(252, 344, 14):
        a.line([(158, y), (158 + (y * 37) % 60 + 20, y)], 3, '#6a5a3a')
    for x in (150, 250):
        a.blob(ell(x, 236, 12, 14), PARCH['d'], '#6a5a3a', None, ink=3)
    a.blob(ell(200, 352, 62, 12), PARCH['d'], '#6a5a3a', None, ink=3)
    arm(a, (138, 198), (122, 232), (150, 238), NU, NU, NU, w=(26, 22, 18))
    fist(a, (150, 238), 14, NU, (0, 1))
    arm(a, (262, 198), (300, 240), (270, 286), NU, NU, NU, w=(26, 22, 18))
    # the quill in the left hand
    a.blob([(270, 286), (318, 230), (306, 222, 1), (262, 282)], '#f4f0e4', '#a8a090', None, ink=3)
    fist(a, (270, 286), 15, NU, (0, 1))
    x, y = 200, 180
    a.blob([(x - 6, y - 10), (x - 4, y - 66, 1), (x + 6, y - 10)], HORNK['b'], HORNK['d'], HORNK['l'])
    a.blob(ell(x, y, 34, 30), NU['b'], NU['d'], NU['l'])
    a.dot(x, y + 4, 10, '#fff2b0', ink=3); a.dot(x, y + 4, 4, INK)
    a.blob(ell(x + 14, y + 4, 16, 16), '#c8e4f0', '#4a6a7a', None, ink=3)   # a monocle over the eye
    a.dot(x + 14, y + 4, 4, INK)
    a.blob(ell(x, y + 24, 18, 8), '#4a0e18', '#20050a', None, ink=3)
    a.tube([(x, y + 26), (x - 4, y + 56), (x + 6, y + 70)], 10, TONGUE['b'], TONGUE['d'], TONGUE['l'], smoothc=True)
    flies(a, 4, 40)
    return a


def skulltaker():
    """Skulltaker: a Wrath Daemon champion in brass armour, a crested brass skull-helm, the Cloak of Skulls, the Slayer Sword."""
    a = Art(); a.shadow()
    # the cloak of skulls behind the shoulders
    a.blob([(140, 190), (260, 190), (290, 290), (200, 310), (110, 290)], pal('#6a1a1a', '#300808', '#9a3a3a')['b'], '#300808', None)
    for (x, y) in ((122, 272), (146, 294), (176, 304), (206, 306), (236, 300), (264, 290), (284, 268), (134, 244), (270, 242)):
        skull(a, x, y, 13)
    legs(a, (178, 268), (222, 268), KH, BRASS, hipL=(184, 236), hipR=(216, 236), w=26)
    torso(a, 200, 210, 62, 52, KH)
    a.blob(ell(200, 214, 42, 34), BRASS['b'], BRASS['d'], BRASS['l'], ink=4)   # the brass breastplate
    a.line([(186, 202), (214, 226)], 5, KH['d']); a.line([(214, 202), (186, 226)], 5, KH['d']); a.line([(184, 226), (216, 226)], 5, KH['d'])   # the Wrath rune
    # the Slayer Sword in the right hand, a broad golden blade straight down the front
    arm(a, (146, 196), (124, 240), (146, 270), KH, KH, KH, w=(30, 24, 20))
    sword(a, (146, 270), unit((0.1, 1)), 100, pal('#c8c8d0', '#6a6a78', '#ffffff'), guard=GOLD, w=16)
    fist(a, (146, 270), 15, KH, (0, 1))
    arm(a, (254, 196), (282, 236), (262, 266), KH, KH, KH, w=(30, 24, 20))
    skull(a, 266, 284, 16)   # a trophy skull in the left hand
    fist(a, (262, 266), 14, KH, (0, 1))
    # the head: a brass skull-helm with a tall red crest and swept horns
    x, y = 200, 184
    for s in (-1, 1):
        a.blob([(x + s * 14, y - 6), (x + s * 44, y - 40), (x + s * 40, y - 84, 1), (x + s * 22, y - 36), (x + s * 6, y - 10)], HORNK['b'], HORNK['d'], HORNK['l'])
    a.blob(ell(x, y, 30, 30), BRASS['b'], BRASS['d'], BRASS['l'])
    a.tube([(x, y - 30), (x, y + 6)], 12, KH['b'], KH['d'], KH['l'])
    for s in (-1, 1):
        a.dot(x + s * 12, y + 14, 5, '#ffd23a', ink=2)
    a.blob([(x - 12, y + 24), (x + 12, y + 24), (x, y + 40, 1)], BONE['b'], BONE['d'], None, ink=2)
    return a


def masque():
    """Cursed Dancer: a lithe dancer in a white mask, arms flung out, long ribbon streamers whirling round."""
    a = Art(); a.shadow()
    RIB = [pal('#8a3aaa', '#46165a', '#c07ae0'), pal('#e8c040', '#8a6a10', '#fff0a0')]
    a.tube([(200, 236), (300, 270), (320, 180), (260, 100), (170, 82)], 12, RIB[0]['b'], RIB[0]['d'], RIB[0]['l'], smoothc=True)
    a.tube([(200, 236), (98, 210), (86, 300), (150, 340), (240, 336)], 12, RIB[1]['b'], RIB[1]['d'], RIB[1]['l'], smoothc=True)
    legs(a, (176, 274), (230, 262), SL, SL, hipL=(186, 236), hipR=(214, 236), w=22)
    torso(a, 200, 212, 50, 48, SL)
    a.blob(ell(200, 220, 30, 24), RIB[0]['b'], RIB[0]['d'], None, ink=3)   # a purple bodice
    for S_, E, Hh, d in (((160, 196), (120, 170), (82, 140), (-0.8, -0.6)), ((240, 196), (286, 214), (322, 244), (0.8, 0.6))):
        arm(a, S_, E, Hh, SL, SL, SL, w=(24, 18, 16))
        u = unit(d)
        for k in (-1, 1):
            a.blob([add(Hh, perp(u), k * 6), (*add(add(Hh, u, 38), perp(u), k * 14), 1), add(add(Hh, u, 24), perp(u), k * 2)], STEEDC['b'], STEEDC['d'], None, ink=3)
        a.blob(ell(*Hh, 13, 11), SL['b'], SL['d'], None, ink=4)
    x, y = 200, 186
    HAIR = pal('#2a1a3a', '#100818', '#5a4a6a')
    a.tube([(x, y - 10), (x - 30, y - 50), (x - 70, y - 60)], 20, HAIR['b'], HAIR['d'], HAIR['l'], smoothc=True)
    a.blob(ell(x, y + 6, 24, 26), SL['b'], SL['d'], SL['l'])
    a.blob(ell(x, y - 6, 26, 18), HAIR['b'], HAIR['d'], HAIR['l'])
    # the mask: a white half face with dark slits and a gold edge
    a.blob([(x - 22, y + 2), (x + 22, y + 2), (x + 18, y + 26), (x, y + 32, 1), (x - 18, y + 26)], '#f6f2ee', '#a8a0a0', '#ffffff', ink=3)
    for s in (-1, 1):
        a.line([(x + s * 4, y + 12), (x + s * 14, y + 10)], 4, INK)
    a.dot(x, y + 2, 4, GOLD['b'], ink=2)
    return a


def changeling():
    """Shapeshifter: a hunched, hooded trickster in a shifting blue-and-pink cloak, glowing eyes in the hood, a crooked staff."""
    a = Art(); a.shadow()
    CL = pal('#3a4a9a', '#1a2252', '#7a8ad6')
    a.blob([(130, 170), (270, 170), (300, 280), (270, 320), (200, 334, 1), (130, 320), (100, 280)], CL['b'], CL['d'], CL['l'])
    for (x0, x1) in ((150, 140), (200, 200), (250, 262)):   # folds, trimmed in pink
        a.line([(x0, 220), (x1, 318)], 4, CL['d'])
    a.tube([(110, 290), (150, 326), (200, 336), (250, 326), (292, 290)], 10, TZ['b'], TZ['d'], TZ['l'], smoothc=True)
    # the staff in the right hand: crooked, a little eye at the top
    a.tube([(128, 120), (120, 200), (136, 280), (124, 350)], 11, WOOD['b'], WOOD['d'], WOOD['l'], smoothc=True)
    a.tube([(128, 120), (150, 96), (170, 110)], 11, WOOD['b'], WOOD['d'], WOOD['l'], smoothc=True)
    a.dot(170, 112, 13, TZ['b'], ink=3); a.dot(170, 114, 6, '#fff2b0'); a.dot(170, 114, 2.5, INK)
    for H in ((132, 262), (262, 262)):
        a.blob(ell(*H, 15, 14), TZ['b'], TZ['d'], TZ['l'], ink=4)
    a.tube([(262, 262), (290, 300)], 6, TZ['d'], TZ['d'])
    # the hood, pulled far forward, nothing but eyes inside
    x, y = 200, 196
    a.blob(ell(x, y - 4, 48, 46, 14), CL['b'], CL['d'], CL['l'])
    a.blob(ell(x, y + 18, 28, 22, 12), '#100818', '#05030a', None, ink=3)
    for s in (-1, 1):
        a.dot(x + s * 11, y + 16, 5, FIRE['l'])
    a.blob([(x - 8, y - 48), (x + 4, y - 86, 1), (x + 10, y - 46)], CL['b'], CL['d'], None, ink=3)   # the hood's pointed tip
    return a


SHEET.add('tow-dae-plague-piper', bilepiper, (25, 25))
SHEET.add('tow-dae-plague-scribe', scrivener, (25, 25))
SHEET.add('tow-dae-skulltaker', skulltaker, (25, 25))
SHEET.add('tow-dae-cursed-dancer', masque, (25, 25))
SHEET.add('tow-dae-shapeshifter', changeling, (25, 25))


# ================================================================ big (10 px per mm), facing down
EXD = pal('#5a4a7a', '#2a2040', '#8a7aaa')


def exalted_daemon():
    """Exalted Daemon, 40 x 40: an unaligned greater-than-herald daemon in slate violet, four horns, the eight-pointed star on its chest, a glaive."""
    a = Big(640, 640)
    cx = 320
    a.shadow(cx, 340, 220, 190)
    a.tube([(cx, 360), (cx + 40, 250), (cx - 20, 160), (cx + 20, 90)], 22, EXD['b'], EXD['d'], EXD['l'], smoothc=True)
    legs(a, (cx - 52, 430), (cx + 52, 430), EXD, HORNK, hipL=(cx - 36, 360), hipR=(cx + 36, 360), w=48)
    torso(a, cx, 320, 124, 92, EXD)
    a.blob(ell(cx, 320, 54, 46), GOLD['b'], GOLD['d'], GOLD['l'], ink=4)
    for i in range(8):   # the star of Chaos, eight arrows
        t = math.radians(i * 45)
        tip = (cx + math.cos(t) * 40, 320 + math.sin(t) * 34)
        a.line([(cx, 320), tip], 6, '#2a1a10')
        a.dot(*tip, 5, '#2a1a10')
    # the glaive, two hands, across the front: a long haft, a curved blade at the right
    aw = (56, 46, 36)
    arm(a, (cx - 100, 300), (cx - 150, 380), (cx - 110, 450), EXD, EXD, EXD, w=aw)
    arm(a, (cx + 100, 300), (cx + 150, 380), (cx + 110, 450), EXD, EXD, EXD, w=aw)
    haft(a, (cx - 200, 440), (cx + 190, 462), 16, pal('#3a2a2a', '#1a1010', '#6a4a4a'))
    a.blob([(cx + 170, 440), (cx + 250, 380), (cx + 290, 420, 1), (cx + 270, 500), (cx + 190, 484)], METAL['b'], METAL['d'], METAL['l'])
    a.blob([(cx - 210, 432), (cx - 240, 440, 1), (cx - 210, 452)], GOLD['b'], GOLD['d'], None, sharp=True, ink=3)
    for H in ((cx - 110, 450), (cx + 110, 450)):
        fist(a, H, 26, EXD, (0, 1))
    # the head: four horns, two swept up, two curling down beside the jaw
    x, y, r = cx, 300, 46
    for s in (-1, 1):
        a.blob([(x + s * r * 0.5, y - r * 0.3), (x + s * r * 1.3, y - r * 1.2), (x + s * r * 1.1, y - r * 2.4, 1), (x + s * r * 0.9, y - r * 1.2), (x + s * r * 0.2, y - r * 0.4)],
               BONE['b'], BONE['d'], BONE['l'])
        a.tube([(x + s * r * 0.8, y), (x + s * r * 1.5, y + r * 0.2), (x + s * r * 1.5, y + r * 0.9), (x + s * r * 1.1, y + r * 1.0)], 18, HORNK['b'], HORNK['d'], HORNK['l'], smoothc=True)
    a.blob(ell(x, y + r * 0.5, r * 0.66, r * 0.55, 12), EXD['b'], EXD['d'], EXD['l'])
    a.blob(ell(x, y, r * 0.9, r * 0.85, 14), EXD['b'], EXD['d'], EXD['l'])
    for s in (-1, 1):
        a.line([(x + s * r * 0.55, y + r * 0.42), (x + s * r * 0.15, y + r * 0.52)], 6, '#ffd23a')
    return a


TOAD = pal('#7a8a3a', '#3e4a18', '#aabb6a')


def plague_toad():
    """Plague Toad, 50 x 50: a huge warty toad of Plague, hind legs splayed back, bulging eyes, a wide mouth, a single horn."""
    a = Big(800, 800)
    cx = 400
    a.shadow(cx, 420, 300, 290)
    for s in (-1, 1):   # the hind legs folded back, webbed feet out at the corners
        a.tube([(cx + s * 120, 300), (cx + s * 260, 220), (cx + s * 220, 130)], 70, TOAD['b'], TOAD['d'], TOAD['l'], smoothc=True)
        a.tube([(cx + s * 220, 130), (cx + s * 300, 100)], 40, TOAD['b'], TOAD['d'], TOAD['l'])
        for t in (-1, 0, 1):
            a.blob([(cx + s * 300, 100), (cx + s * (340 + 10 * t), 70 + 34 * t, 1), (cx + s * 320, 112)], TOAD['d'], '#20280a', None, sharp=True, ink=3)
        # the front legs, short and forward
        a.tube([(cx + s * 140, 520), (cx + s * 220, 590), (cx + s * 210, 660)], 50, TOAD['b'], TOAD['d'], TOAD['l'], smoothc=True)
        for t in (-1, 0, 1):
            a.blob([(cx + s * 210 - 8, 660), (cx + s * (210 + 30 * t), 708, 1), (cx + s * 210 + 8, 660)], TOAD['d'], '#20280a', None, sharp=True, ink=3)
    a.blob(ell(cx, 360, 220, 230, 18), TOAD['b'], TOAD['d'], TOAD['l'])
    for x, y, r in ((cx - 90, 260, 30), (cx + 110, 300, 24), (cx - 40, 400, 20), (cx + 60, 200, 18), (cx + 120, 420, 26), (cx - 140, 380, 18)):
        a.blob(ell(x, y, r, r * 0.85), PUS[0], PUS[1], None, ink=3)
    for x, y in ((cx, 300), (cx - 60, 330), (cx + 40, 360), (cx - 120, 220), (cx + 160, 240)):
        a.dot(x, y, 7, TOAD['d'])
    # the head: broad and flat, the mouth right across the front
    a.blob(ell(cx, 560, 200, 130, 16), TOAD['b'], TOAD['d'], TOAD['l'])
    a.line([(cx - 170, 600), (cx - 80, 650), (cx, 664), (cx + 80, 650), (cx + 170, 600)], 8, '#2a1008', smoothc=True)
    for s in (-1, 1):
        a.blob(ell(cx + s * 110, 510, 46, 44), TOAD['b'], TOAD['d'], TOAD['l'])
        a.blob(ell(cx + s * 110, 516, 32, 30), '#e8c030', '#8a6a10', '#fff0a0', ink=3)
        a.blob(ell(cx + s * 110, 518, 7, 22), INK, INK, None, ink=0)
    a.blob([(cx - 16, 480), (cx + 4, 380, 1), (cx + 18, 480)], HORNK['b'], HORNK['d'], HORNK['l'])
    return a


def screamer_one():
    """Screamer, 40 x 40: one flying daemon-ray (dc's own screamer, alone, larger)."""
    a = Big(640, 640)
    a.shadow(320, 330, 200, 200)
    DC.screamer(a, 320, 330, 0.95)
    return a


SERP = pal('#a05ab0', '#52205e', '#d49ae0')


def pleasureseeker():
    """Pleasureseekers, 50 x 50: a Excess Daemon riding a Serpent of Excess, the long coiled body curling behind, a crest of purple spines."""
    a = Big(800, 800)
    cx = 400
    a.shadow(cx, 410, 300, 300)
    body = [(200, 130), (420, 110), (600, 200), (560, 360), (300, 400), (250, 540), (400, 620)]
    a.tube(body, 110, SERP['b'], SERP['d'], SERP['l'], smoothc=True)
    a.tube(body, 40, STEEDP['b'], STEEDP['d'], None, smoothc=True)   # the pale belly stripe along the back
    for (x, y) in ((260, 120), (360, 108), (470, 128), (570, 210), (590, 290), (500, 370), (380, 386), (280, 450), (270, 540)):
        a.blob([(x - 10, y), (x, y - 40, 1), (x + 10, y)], STEEDC['b'], STEEDC['d'], None, sharp=True, ink=3)
    a.blob(ell(200, 130, 50, 46), SERP['b'], SERP['d'], None)   # the tail tip
    # the head, broad and flat, fangs, a forked tongue
    a.blob([(cx - 70, 600), (cx + 70, 600), (cx + 60, 680), (cx, 720, 1), (cx - 60, 680)], SERP['b'], SERP['d'], SERP['l'])
    for s in (-1, 1):
        a.blob([(cx + s * 50, 610), (cx + s * 110, 570, 1), (cx + s * 60, 640)], STEEDC['b'], STEEDC['d'], None, sharp=True, ink=3)
        a.dot(cx + s * 30, 650, 9, '#ffd23a', ink=3)
        a.blob([(cx + s * 22, 700), (cx + s * 18, 736, 1), (cx + s * 10, 704)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
    for s in (-1, 1):
        a.tube([(cx, 716), (cx + s * 4, 744), (cx + s * 22, 764)], 7, TONGUE['b'], TONGUE['d'], None, smoothc=True)
    DC.ride(a, DC.excess daemon(1), cx - 30, 360, 1.2)
    return a


def exalted_fire_daemon():
    """Exalted Fire Daemon, 40 x 40: a bigger Flamer, gold-crowned, three fanged mouths in the trunk, four arms of pink and blue fire."""
    a = Big(640, 640)
    a.shadow(320, 330, 230, 200)
    P = pal('#c84a9a', '#701a52', '#f08ad0')
    for s in (-1, 1):   # the back pair of arms, out to the sides, blue fire
        a.tube([(320 + s * 100, 300), (320 + s * 210, 300), (320 + s * 250, 380)], 34, P['b'], P['d'], P['l'], smoothc=True)
        a.blob([(320 + s * 230, 380), (320 + s * 250, 440), (320 + s * 280, 470, 1), (320 + s * 290, 420), (320 + s * 270, 370)], FIRE['b'], FIRE['d'], FIRE['l'])
    a.blob([(200, 240), (440, 240), (460, 420), (320, 480), (180, 420)], P['b'], P['d'], P['l'])
    a.blob(ell(320, 220, 170, 120, 16), BLU['b'], BLU['d'], BLU['l'])
    for i in range(7):   # the gold crown round the cap
        t = math.radians(200 + i * 23)
        x, y = 320 + math.cos(t) * 150, 220 + math.sin(t) * 100
        a.blob([(x - 14, y + 8), (x + math.cos(t) * 40, y + math.sin(t) * 40, 1), (x + 14, y + 8)], GOLD['b'], GOLD['d'], None, sharp=True, ink=3)
    for s in (-1, 1):   # the front pair, long, pink fire
        a.tube([(320 + s * 90, 340), (320 + s * 160, 440), (320 + s * 140, 520)], 40, P['b'], P['d'], P['l'], smoothc=True)
        a.blob([(320 + s * 110, 520), (320 + s * 140, 580), (320 + s * 160, 620, 1), (320 + s * 180, 560), (320 + s * 170, 510)], PFIRE['b'], PFIRE['d'], PFIRE['l'])
    for x, y in ((270, 330), (370, 330), (320, 410)):   # three mouths
        a.blob(ell(x, y, 26, 14), '#2a0a20', '#100008', None, ink=3)
        for t in (-1, 1):
            a.blob([(x + t * 12, y - 8), (x + t * 9, y + 6, 1), (x + t * 4, y - 8)], BONE['l'], BONE['d'], None, sharp=True, ink=1)
    for s in (-1, 1):
        a.dot(320 + s * 34, 290, 10, '#fff2b0', ink=3); a.dot(320 + s * 34, 290, 4, INK)
    return a


def firewyrm():
    """Firewyrm, 50 x 50: a serpent of living flame, coiled, blue fire licking off its spine, pink belly, a fanged head breathing fire."""
    a = Big(800, 800)
    cx = 400
    a.shadow(cx, 410, 300, 290)
    body = [(560, 150), (300, 120), (170, 260), (240, 420), (520, 400), (600, 520), (440, 600)]
    for (x, y), j in zip(((520, 120), (380, 96), (250, 140), (160, 230), (170, 360), (300, 440), (470, 380), (600, 460), (610, 560)), range(9)):
        a.blob([(x - 22, y + 10), (x + (j % 2 * 2 - 1) * 14, y - 64, 1), (x + 22, y + 10)], FIRE['b'], FIRE['d'], FIRE['l'])   # flames off the spine
    a.tube(body, 96, BLU['b'], BLU['d'], BLU['l'], smoothc=True)
    a.tube(body, 34, TZ['b'], TZ['d'], TZ['l'], smoothc=True)
    a.blob(ell(560, 150, 44, 40), BLU['b'], BLU['d'], None)
    a.blob([(570, 120), (640, 80, 1), (600, 160)], FIRE['b'], FIRE['d'], FIRE['l'])   # the burning tail tip
    # the head, low and forward, jaws open on a gout of flame
    hx, hy = 400, 640
    a.blob([(hx - 120, 720), (hx - 60, 790, 1), (hx, 740), (hx + 60, 790, 1), (hx + 120, 720), (hx + 40, 690), (hx - 40, 690)], PFIRE['b'], PFIRE['d'], PFIRE['l'])
    a.blob([(hx - 64, hy - 30), (hx + 64, hy - 30), (hx + 54, hy + 50), (hx, hy + 80, 1), (hx - 54, hy + 50)], BLU['b'], BLU['d'], BLU['l'])
    for s in (-1, 1):
        a.blob([(hx + s * 44, hy - 24), (hx + s * 100, hy - 70, 1), (hx + s * 60, hy)], TZ['b'], TZ['d'], None, sharp=True, ink=3)
        a.dot(hx + s * 26, hy + 10, 9, '#fff2b0', ink=3); a.dot(hx + s * 26, hy + 10, 3.5, INK)
        a.blob([(hx + s * 24, hy + 62), (hx + s * 20, hy + 96, 1), (hx + s * 10, hy + 66)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
    return a


FLY = pal('#5a6a3a', '#2a321a', '#8a9a62')


def plague_drone():
    """Plague Drones, 50 x 75: a plague daemon on a Rot Fly: a long banded abdomen behind, four buzzing wings, red compound eyes,
    a long proboscis forward, death's heads hung at its sides."""
    a = Big(650, 975)
    cx = 325
    a.shadow(cx, 480, 230, 420)
    for s in (-1, 1):   # six thin legs
        for hy, fy in ((470, 420), (540, 580), (600, 700)):
            a.tube([(cx + s * 60, hy), (cx + s * 160, fy - 40), (cx + s * 180, fy)], 10, FLY['d'], '#141a0a', None, smoothc=True)
    for s in (-1, 1):
        for dy, rot in ((0, 25), (110, -20)):
            a.blob(ell(cx + s * 180, 340 + dy, 150, 52, 14, s * rot), '#d8e0c8', '#98a088', '#ffffff')
            a.line([(cx + s * 50, 340 + dy), (cx + s * 300, 340 + dy - s * s * (60 if rot > 0 else -50))], 3, '#98a088')
    a.blob(ell(cx, 250, 100, 190, 16), FLY['b'], FLY['d'], FLY['l'])   # the long abdomen behind
    for y in (140, 200, 260, 320, 380):
        a.line([(cx - 86 + abs(y - 260) * 0.25, y), (cx + 86 - abs(y - 260) * 0.25, y)], 10, '#c8b040')
    a.blob([(cx - 14, 64), (cx, 30, 1), (cx + 14, 64)], HORNK['b'], HORNK['d'], None, sharp=True, ink=3)   # the stinger
    a.blob(ell(cx - 50, 300, 22, 18), PUS[0], PUS[1], None, ink=3)
    a.blob(ell(cx, 540, 84, 100, 14), FLY['b'], FLY['d'], FLY['l'])
    for s in (-1, 1):   # death's heads in nets at its flanks
        skull(a, cx + s * 96, 600, 22)
        a.line([(cx + s * 70, 560), (cx + s * 96, 580)], 4, WOOD['d'])
    a.blob(ell(cx, 680, 74, 60, 12), FLY['b'], FLY['d'], FLY['l'])
    for s in (-1, 1):
        a.blob(ell(cx + s * 46, 694, 36, 34), '#a02a1a', '#5a0a04', '#e06a50', ink=4)
        for j in range(3):
            a.dot(cx + s * (40 + j * 8), 690 + j * 6, 2.5, '#5a0a04')
    a.tube([(cx, 730), (cx - 6, 830), (cx + 4, 900)], 14, FLY['d'], '#141a0a', FLY['b'], smoothc=True)   # the proboscis
    DC.ride(a, DC.plague daemon(2), cx, 500, 0.95)
    return a


def excess_car(a, cx, top, bot, half, crew):
    """A Excess chariot body: a lacquered purple shell edged in gold, a scythed wheel at each side, crew drawn by crew()."""
    for s in (-1, 1):
        hub = (cx + s * (half + 30), (top + bot) / 2)
        for j in range(8):   # the scythe blades raking out of the wheel
            t = j * math.pi / 4
            p0 = (hub[0] + math.cos(t) * 50, hub[1] + math.sin(t) * 70)
            p1 = (hub[0] + math.cos(t + 0.5) * 110, hub[1] + math.sin(t + 0.5) * 130)
            a.blob([p0, p1, (hub[0] + math.cos(t + 0.15) * 60, hub[1] + math.sin(t + 0.15) * 80)], METAL['l'], METAL['d'], None, sharp=True, ink=3)
        a.blob(ell(*hub, 40, 90), STEEDC['d'], '#1e0828', STEEDC['b'])
        a.blob(ell(*hub, 18, 18), GOLD['b'], GOLD['d'], GOLD['l'], ink=3)
    a.blob([(cx - half, top + 30), (cx, top, 1), (cx + half, top + 30), (cx + half + 10, bot - 60), (cx, bot, 1), (cx - half - 10, bot - 60)], STEEDC['b'], STEEDC['d'], STEEDC['l'])
    a.blob([(cx - half + 26, top + 50), (cx, top + 26, 1), (cx + half - 26, top + 50), (cx + half - 18, bot - 76), (cx, bot - 30, 1), (cx - half + 18, bot - 76)], SERP['b'], SERP['d'], None, ink=3)
    a.line([(cx - half, top + 30), (cx, top + 4), (cx + half, top + 30)], 8, GOLD['b'], smoothc=True)
    crew()


def exalted_seeker_chariot():
    """Exalted Seeker Chariot, 100 x 150: a great purple car on scythed wheels, three Excess Daemons and an Alluress, the Totem of Endless
    Pleasure on a pole behind, four Steeds of Excess in two pairs."""
    a = Big(1300, 1950)
    cx = 650
    a.shadow(cx, 975, 480, 900)
    a.tube([(cx, 700), (cx, 1700)], 22, STEEDC['b'], STEEDC['d'], STEEDC['l'])
    for row, y in enumerate((1030, 1560)):
        for x in (cx - 170, cx + 170):
            a.line([(cx, y - 380), (x, y - 270)], 7, STEEDC['d'])
            DC.steed_of_excess(a, x, y, 1.0)

    def crew():
        a.tube([(cx, 120), (cx, 260)], 18, GOLD['b'], GOLD['d'], GOLD['l'])
        a.blob(ell(cx, 110, 54, 50), GOLD['b'], GOLD['d'], GOLD['l'])
        a.blob(ell(cx, 110, 30, 26), STEEDC['b'], STEEDC['d'], None, ink=3)   # the totem's sigil
        a.dot(cx, 110, 10, GOLD['l'], ink=2)
        for j, x in enumerate((cx - 200, cx, cx + 200)):
            DC.ride(a, DC.excess daemon(j), x, 330 + (j % 2) * 30, 1.35)
        DC.ride(a, DC.herald('excess'), cx, 560, 1.5)   # the Alluress at the front
    excess_car(a, cx, 180, 760, 330, crew)
    return a


def flaying chariot():
    """Flaying Chariot, 100 x 50: a light car with the flayer, a drum of blades, slung across its front, two Excess Daemons and an Alluress,
    two Steeds of Excess in the traces."""
    a = Big(1300, 650)
    cx = 650
    a.shadow(cx, 330, 520, 280)
    for x in (cx - 180, cx + 180):
        a.line([(cx, 300), (x, 400)], 6, STEEDC['d'])
        DC.steed_of_excess(a, x, 470, 0.5)

    def crew():
        DC.ride(a, DC.excess daemon(0), cx - 120, 140, 0.8)
        DC.ride(a, DC.excess daemon(2), cx + 120, 140, 0.8)
        DC.ride(a, DC.herald('excess'), cx, 170, 0.9)
    excess_car(a, cx, 40, 290, 230, crew)
    # the flayer: a long drum of blades across the front of the car
    a.tube([(cx - 330, 330), (cx + 330, 330)], 34, IRON['b'], IRON['d'], IRON['l'])
    for x in range(cx - 310, cx + 320, 40):
        a.blob([(x - 8, 316), (x + 10, 366, 1), (x + 12, 330)], METAL['l'], METAL['d'], None, sharp=True, ink=2)
    for x in (cx - 340, cx + 340):
        a.blob(ell(x, 330, 22, 30), GOLD['b'], GOLD['d'], GOLD['l'], ink=3)
    return a


def first daemon prince():
    """First Daemon Prince, 50 x 50: the Dark Master, a daemon prince of shadow: black skin, vast black wings, a crown of horns,
    cold blue eyes, the violet Blade of Shadows, wisps of shadow round him."""
    a = Big(800, 800)
    with swap(WB, DAEMON=pal('#3a3a4a', '#16161e', '#6a6a80'), WING=pal('#22202a', '#0a0a10', '#4a4656')):
        p = WB.daemon_prince()
    cx = 271
    SH = pal('#8a6ad8', '#3a2280', '#e0d0ff')
    sword(p, (cx - 118, 388), unit((-0.1, 1)), 150, SH, guard=pal('#2a2a34', '#0a0a10', '#5a5a6a'), w=16)
    fist(p, (cx - 118, 388), 25, pal('#3a3a4a', '#16161e', '#6a6a80'), (0, 1))
    x, y, r = cx, 270, 44
    for i in range(5):   # a crown of black spikes
        t = math.radians(200 + i * 35)
        a_ = (x + math.cos(t) * r * 0.8, y + math.sin(t) * r * 0.75)
        p.blob([(a_[0] - 7, a_[1] + 4), (x + math.cos(t) * r * 1.4, y + math.sin(t) * r * 1.3, 1), (a_[0] + 7, a_[1] + 4)], '#2a2a34', '#0a0a10', None, sharp=True, ink=3)
    for s in (-1, 1):
        p.line([(x + s * r * 0.55, y + r * 0.42), (x + s * r * 0.15, y + r * 0.52)], 7, '#7ad8ff')
    for (wx, wy, rx, ry, rot) in ((120, 420, 70, 26, 20), (420, 430, 80, 24, -15), (90, 300, 50, 20, -30), (450, 330, 54, 20, 30), (271, 470, 110, 24, 0)):
        p.flat(ell(wx, wy, rx, ry, 14, rot), '#1a1a26', ink=0, opacity=0.55)   # the shadow wisps
    a.shadow(400, 420, 290, 230)
    embed(a, p, 400, 410, 271, 290, 1.4, drop_shadow=True)
    return a


def greater_frame(draw_fn, out_w, out_h, k, cy=760):
    """A greater daemon drawn on dc's 780 x 1300 frame, placed on a canvas of its own."""
    a = Big(out_w, out_h)
    sub = Big(780, 1300)
    sub.n = 500000
    draw_fn(sub)
    a.shadow(out_w / 2, out_h / 2 + 10, out_w * 0.38, out_h * 0.38)
    embed(a, sub, out_w / 2, out_h / 2, 390, cy, k, drop_shadow=True)
    return a


SKAR = pal('#d8502a', '#7a200e', '#ff9a5a')


def exiled wrath daemon():
    """Exiled Wrath Daemon, 100 x 100: the exiled Greater Wrath Daemon: torn and ragged wings, burning orange-red hide cracked with fire, an axe in each hand
    (Slaughter and Carnage), bellowing."""
    def draw(a):
        cx = 390
        RAG = pal('#3a1410', '#180604', '#6a3028')
        for s in (-1, 1):   # the wings, torn to tatters
            root = (cx + s * 60, 610)
            pts = [root, (cx + s * 180, 520), (cx + s * 260, 400, 1), (cx + s * 250, 470), (cx + s * 300, 450, 1), (cx + s * 270, 510), (cx + s * 340, 540, 1),
                   (cx + s * 280, 560), (cx + s * 310, 620, 1), (cx + s * 250, 610), (cx + s * 270, 700, 1), (cx + s * 200, 650), (cx + s * 170, 720, 1), (cx + s * 130, 660), (cx + s * 70, 680)]
            a.blob(pts, RAG['b'], RAG['d'], RAG['l'], sharp=True)
            for tip in ((cx + s * 260, 400), (cx + s * 340, 540), (cx + s * 270, 700)):
                a.line([(cx + s * 70, 610), tip], 9, RAG['d'])
        with swap(DC, KH=SKAR):
            sub = DC.wrath daemon(1, blade=False)()
        embed(a, sub, cx, 660, 200, 220, 2.6, drop_shadow=True)
        for (x0, y0, x1, y1) in ((cx - 60, 600, cx - 20, 660), (cx + 40, 610, cx + 70, 690), (cx - 20, 700, cx + 20, 760)):   # fire in the cracks
            a.line([(x0, y0), ((x0 + x1) / 2 + 10, (y0 + y1) / 2), (x1, y1)], 6, '#ffd23a')
        rh = (cx + (RH[0] - 200) * 2.6, 660 + (RH[1] - 220) * 2.6)
        lh = (cx + (LH[0] - 200) * 2.6, 660 + (LH[1] - 220) * 2.6)
        for H, s in ((rh, -1), (lh, 1)):   # two axes, swung out and down
            end = (H[0] + s * 170, H[1] + 130)
            haft(a, (H[0] - s * 30, H[1] - 25), end, 22, pal('#4a2a1a', '#22120a', '#7a4a32'))
            u = unit(V(H, end)); n = perp(u)
            hx, hy = add(H, u, 190)
            a.blob([add((hx, hy), n, -s * 10), add(add((hx, hy), n, -s * 120), u, -50), (*add(add((hx, hy), n, -s * 150), u, 20), 1), add(add((hx, hy), n, -s * 110), u, 80), add(add((hx, hy), u, 40), n, -s * 10)],
                   DKBLADE['b'], DKBLADE['d'], DKBLADE['l'])
            a.line([add(add((hx, hy), n, -s * 120), u, -46), add(add((hx, hy), n, -s * 146), u, 20), add(add((hx, hy), n, -s * 108), u, 76)], 8, '#ff6a2a')
            fist(a, H, 15 * 2.6, SKAR, (0, 1))
        a.blob(ell(cx, 700, 34, 22), '#3a0a04', '#1a0402', None, ink=3)   # the bellowing maw
        a.flat([(cx - 26, 716), (cx + 26, 716), (cx + 70, 800), (cx, 820), (cx - 70, 800)], '#ff8a2a', ink=0, opacity=0.75)
    return greater_frame(draw, 1300, 1300, 1.36, 640)


def butcher daemon():
    """Butcher Daemon, 100 x 100: a daemon prince of Wrath in brass plate, a horned brass helm, the Ancyte Shield (a great round brass
    shield with the skull rune) on his left arm, Harrow Meat, a huge butcher's cleaver, in his right."""
    def draw(a):
        cx = 390
        DK = pal('#8a1a1a', '#460808', '#c04a3a')
        a.tube([(cx, 700), (cx + 60, 560), (cx - 30, 470), (cx + 20, 410)], 34, DK['b'], DK['d'], DK['l'], smoothc=True)   # the tail
        with swap(DC, KH=DK):
            sub = DC.wrath daemon(1, blade=False)()
        embed(a, sub, cx, 660, 200, 220, 2.6, drop_shadow=True)
        a.blob(ell(cx, 700, 110, 90, 16), BRASS['b'], BRASS['d'], BRASS['l'])   # the breastplate
        for y in (680, 720):
            a.line([(cx - 90, y), (cx + 90, y)], 6, BRASS['d'])
        for s in (-1, 1):   # brass pauldrons
            a.blob(ell(cx + s * 140, 650, 60, 48, 14), BRASS['b'], BRASS['d'], BRASS['l'])
            for t in (-1, 0, 1):
                a.blob([(cx + s * 140 + t * 26 - 8, 620), (cx + s * (150 + 10 * abs(t)) + t * 26, 570, 1), (cx + s * 140 + t * 26 + 8, 620)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
        rh = (cx + (RH[0] - 200) * 2.6, 660 + (RH[1] - 220) * 2.6)
        lh = (cx + (LH[0] - 200) * 2.6, 660 + (LH[1] - 220) * 2.6)
        # Harrow Meat: a broad cleaver, its blade forward and out to his right
        haft(a, (rh[0] + 10, rh[1] - 30), (rh[0] - 10, rh[1] + 80), 24, pal('#4a2a1a', '#22120a', '#7a4a32'))
        a.blob([(rh[0] - 30, rh[1] + 60), (rh[0] + 20, rh[1] + 60), (rh[0] + 30, rh[1] + 250), (rh[0] - 190, rh[1] + 260), (rh[0] - 180, rh[1] + 90)], DKBLADE['b'], DKBLADE['d'], DKBLADE['l'], sharp=True)
        a.line([(rh[0] - 180, rh[1] + 98), (rh[0] - 190, rh[1] + 256)], 9, '#c83a2a')
        a.dot(rh[0] - 10, rh[1] + 100, 12, BRASS['b'], ink=3)
        fist(a, rh, 15 * 2.6, DK, (0, 1))
        # the Ancyte Shield on the left arm
        sx, sy = lh[0] + 20, lh[1] + 50
        a.blob(ell(sx, sy, 150, 140, 20), BRASS['b'], BRASS['d'], BRASS['l'])
        a.blob(ell(sx, sy, 118, 108, 20), DK['b'], DK['d'], None, ink=4)
        a.line([(sx - 50, sy - 50), (sx + 50, sy + 40)], 16, BRASS['b']); a.line([(sx + 50, sy - 50), (sx - 50, sy + 40)], 16, BRASS['b'])
        a.line([(sx - 56, sy + 44), (sx + 56, sy + 44)], 16, BRASS['b'])
        skull(a, sx, sy - 6, 26)
        # the horned brass helm
        x, y, k = cx, 566, 2.6
        for s in (-1, 1):
            a.blob([(x + s * 30, y - 20), (x + s * 120, y - 110), (x + s * 110, y - 230, 1), (x + s * 70, y - 110), (x + s * 14, y - 40)], HORNK['b'], HORNK['d'], HORNK['l'])
        a.blob(ell(x, y + 20, 74, 90, 14), BRASS['b'], BRASS['d'], BRASS['l'])
        a.blob([(x - 46, y + 40), (x + 46, y + 40), (x + 30, y + 110), (x - 30, y + 110)], '#1a0a08', '#0a0402', None, sharp=True, ink=3)
        for s in (-1, 1):
            a.dot(x + s * 22, y + 64, 9, '#ff4a1a')
        a.tube([(x, y - 70), (x, y + 30)], 22, KH['b'], KH['d'], KH['l'])
    return greater_frame(draw, 1300, 1300, 1.36, 660)


def three-headed hound():
    """Three-Headed Hound, 25 x 50: the three-headed Flesh Hound of Wrath, a brass collar of Wrath on each neck."""
    a = Big(333, 667)
    cx = 166
    c = KH
    a.shadow(cx, 340, 100, 250)
    for hip, paw in (((cx - 34, 230), (cx - 62, 180)), ((cx + 34, 230), (cx + 66, 190)), ((cx - 40, 410), (cx - 100, 470)), ((cx + 40, 410), (cx + 100, 460))):
        limb(a, hip, paw, 28, 18, c)
        a.blob(ell(paw[0], paw[1], 11, 10, 8), c['d'], '#1a1410', None, ink=4)
    a.tube([(cx, 210), (cx + 10, 150), (cx - 4, 100)], 14, c['b'], c['d'], c['l'], smoothc=True)
    a.blob(ell(cx, 236, 54, 46, 12), c['b'], c['d'], c['l'])
    a.blob(ell(cx, 340, 56, 118, 14), c['b'], c['d'], c['l'])
    for y in range(240, 440, 34):
        a.blob([(cx - 6, y), (cx, y - 26, 1), (cx + 6, y)], BRASS['b'], BRASS['d'], None, sharp=True, ink=3)
    for dx, ang_ in ((-60, -0.6), (60, 0.6), (0, 0)):   # three necks and heads, the middle one last (on top)
        u = unit((math.sin(ang_), math.cos(ang_)))
        n = perp(u)
        base = (cx + dx * 0.3, 420)
        hd = add((cx + dx * 0.6, 440), u, 34)
        limb(a, base, hd, 40, 32, c)
        a.blob(ell(*add(base, V(base, hd), 0.45), 26, 12, 10, math.degrees(-ang_)), BRASS['b'], BRASS['d'], None, ink=3)   # the collar
        P = lambda f, s_: add(add(hd, u, f * 1.25), n, s_ * 1.25)
        a.blob([P(-6, -24), P(-6, 24), P(40, 18), P(80, 8), P(92, 0), P(80, -8), P(40, -18)], c['b'], c['d'], c['l'])
        for s in (-1, 1):
            a.blob([P(4, s * 14), P(-26, s * 30), P(10, s * 28)], c['b'], c['d'], None, ink=4)
            a.dot(*P(30, s * 11), 4, '#ffcc33')
            a.blob([P(78, s * 9), P(100, s * 11), P(76, s * 13)], BONE['b'], BONE['d'], None, sharp=True, ink=2)
    WB.grow(a, 1.15, cx, 360)
    big = Big(400, 800)
    embed(big, a, 200, 380, 166, 333, 1.0)
    return big


SKA = pal('#a8281e', '#5a0e08', '#e0604a')


def bloodborn beast():
    """Bloodborn Beast, 100 x 150: a Great Bloodbeast of Wrath, a hulking four-legged daemon of red flesh and riveted brass (Infernal
    Iron), a spined back, great horns, a maw of burning blood."""
    b = Big(650, 1083)
    b.n = 600000
    cx = 325
    b.tube([(cx, 470), (cx + 30, 330), (cx - 10, 220), (cx + 20, 140)], 34, SKA['b'], SKA['d'], SKA['l'], smoothc=True)   # the tail
    b.blob([(cx + 6, 150), (cx + 20, 96, 1), (cx + 36, 150)], BRASS['b'], BRASS['d'], None, sharp=True, ink=3)
    four_legs(b, cx, SKA, BRASS)
    b.blob(ell(cx, 600, 150, 230, 16), SKA['b'], SKA['d'], SKA['l'])
    for y0, y1, w in ((420, 500, 90), (520, 610, 110), (630, 720, 110)):   # brass plates down the back
        b.blob([(cx - w, y0), (cx + w, y0), (cx + w + 8, y1), (cx, y1 + 16, 1), (cx - w - 8, y1)], BRASS['b'], BRASS['d'], BRASS['l'], ink=4)
        for s in (-1, 1):
            b.dot(cx + s * (w - 20), (y0 + y1) / 2, 6, BRASS['l'], ink=2)
    for y in range(400, 760, 50):   # spines along the spine
        b.blob([(cx - 10, y + 14), (cx, y - 34, 1), (cx + 10, y + 14)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
    for s in (-1, 1):
        chain(b, [(cx + s * 110, 480), (cx + s * 150, 600), (cx + s * 120, 720)], BRASS, 8)
    # the head: low and massive, a brass skull-mask, horns sweeping forward, a maw of burning blood
    b.tube([(cx, 760), (cx, 820)], 120, SKA['b'], SKA['d'], SKA['l'])
    for s in (-1, 1):
        b.tube([(cx + s * 60, 840), (cx + s * 150, 820), (cx + s * 170, 900), (cx + s * 130, 960)], 30, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
    b.blob([(cx - 84, 800), (cx + 84, 800), (cx + 70, 920), (cx, 960, 1), (cx - 70, 920)], BRASS['b'], BRASS['d'], BRASS['l'])
    for s in (-1, 1):
        b.blob(ell(cx + s * 34, 850, 14, 10, 10), '#ff3a1a', '#8a0a00', '#ffc080', ink=3)
    b.flat([(cx - 40, 950), (cx + 40, 950), (cx + 90, 1050), (cx, 1066), (cx - 90, 1050)], '#d0201a', ink=0, opacity=0.8)
    b.flat([(cx - 24, 950), (cx + 24, 950), (cx + 46, 1030), (cx - 46, 1030)], '#ffb02a', ink=0, opacity=0.8)
    a = Big(1300, 1950)
    a.shadow(650, 990, 470, 820)
    embed(a, b, 650, 990, 325, 600, 1.7)
    return a


def palanquin(a, cx, cy, w, h):
    """A rotting wooden palanquin carried on a heap of Plague Imps."""
    import tow_og_big as G_
    old = G_.SNOT
    G_.SNOT = pal('#9aaa5a', '#5a6a2a', '#cad88a')
    for j in range(10):
        t = 2 * math.pi * j / 10 + 0.3
        G.tiny goblin(a, cx + math.cos(t) * (w * 0.55), cy + math.sin(t) * (h * 0.55), 1.7)
    G_.SNOT = old
    a.blob([(cx - w / 2, cy - h / 2), (cx + w / 2, cy - h / 2), (cx + w / 2 + 10, cy + h / 2), (cx - w / 2 - 10, cy + h / 2)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
    for x in range(int(cx - w / 2 + 30), int(cx + w / 2), 40):
        a.line([(x, cy - h / 2 + 10), (x, cy + h / 2 - 10)], 4, WOOD['d'])
    for s in (-1, 1):
        a.tube([(cx + s * (w / 2 + 6), cy - h / 2 - 40), (cx + s * (w / 2 + 6), cy + h / 2 + 40)], 16, WOOD['d'], '#2a1a0a', WOOD['b'])


def gu_one(a, cx, cy, k, P=NU, mouth=True):
    """The Greater Plague Daemon's body, as dc draws it, at any size, with no arms (they are drawn by the caller)."""
    X = lambda v: cx + v * k
    Y = lambda v: cy + v * k
    a.blob(ell(cx, cy, 320 * k, 360 * k, 20), P['b'], P['d'], P['l'])
    a.blob(ell(cx, Y(100), 200 * k, 160 * k, 18), BELLY['b'], BELLY['d'], None)
    for x, y, r in ((-180, -120, 40), (160, -80, 34), (-60, -200, 26), (100, 180, 30)):
        a.blob(ell(X(x), Y(y), r * k, r * 0.8 * k), PUS[0], PUS[1], None, ink=4)


def gu_head(a, cx, cy, k, P=NU):
    X = lambda v: cx + v * k
    Y = lambda v: cy + v * k
    a.blob(ell(cx, cy, 120 * k, 100 * k, 16), P['b'], P['d'], P['l'])
    for s in (-1, 1):
        a.blob([(X(s * 60), Y(-60)), (X(s * 120), Y(-180), 1), (X(s * 90), Y(-50))], HORNK['b'], HORNK['d'], None)
        a.dot(X(s * 40), Y(10), 12 * k, '#fff2b0', ink=3); a.dot(X(s * 40), Y(10), 5 * k, INK)
    a.blob(ell(cx, Y(70), 70 * k, 30 * k), '#4a0e18', '#20050a', None)


def plague father():
    """Plague Father, 50 x 50: a Greater Plague Daemon sprawled on a palanquin borne by Plague Imps, a cauldron of filth at his side,
    a Plague Imp in his raised hand ready to hurl (Necrotic Missiles)."""
    a = Big(800, 800)
    cx = 400
    a.shadow(cx, 420, 330, 320)
    palanquin(a, cx, 420, 520, 520)
    a.blob(ell(cx + 230, 250, 70, 60, 14), IRON['b'], IRON['d'], IRON['l'])   # the cauldron
    a.blob(ell(cx + 230, 246, 52, 42, 14), '#7a9a2a', '#3a4a0a', '#c0e060', ink=3)
    for j in range(3):
        a.dot(cx + 210 + j * 20, 240 + (j % 2) * 10, 7, '#c0e060', ink=2)
    k = 0.62
    gu_one(a, cx, 380, k)
    for s in (-1, 1):
        H = (cx + s * 230, 560) if s < 0 else (cx + 250, 470)
        arm(a, (cx + s * 160, 300), (cx + s * 220, 420), H, NU, NU, NU, w=(70, 60, 50))
        fist(a, H, 34, NU, (0, 1))
    # the Plague Imp in his left hand
    old = G.SNOT
    G.SNOT = pal('#9aaa5a', '#5a6a2a', '#cad88a')
    G.tiny goblin(a, cx + 260, 500, 1.8)
    G.SNOT = old
    gu_head(a, cx, 290, k)
    for s in (-1, 1):   # the drooping tentacle-moustache of a brewmaster
        a.tube([(cx + s * 20, 340), (cx + s * 60, 380), (cx + s * 50, 430)], 12, NU['d'], '#2a321a', NU['b'], smoothc=True)
    return a


def rain father():
    """Rain Father, 100 x 100: the Generous One, a Greater Plague Daemon under a cloud of foul rain, the gnarled Gnarlrod staff in one hand,
    a gaping maw spilling a long tongue, Plague Imps splashing in the puddles at his feet."""
    a = Big(1300, 1300)
    cx = 650
    a.shadow(cx, 680, 520, 500)
    for x, y, rx in ((cx - 380, 1080, 130), (cx + 380, 1060, 110), (cx, 1160, 160)):   # brackish puddles
        a.blob(ell(x, y, rx, rx * 0.45), '#6a7a5a', '#3a4a2a', '#9aaa8a', ink=3)
    old = G.SNOT
    G.SNOT = pal('#9aaa5a', '#5a6a2a', '#cad88a')
    for x, y in ((cx - 420, 1060), (cx - 340, 1100), (cx + 380, 1040), (cx + 40, 1170)):
        G.tiny goblin(a, x, y, 2.4)
    G.SNOT = old
    k = 1.1
    gu_one(a, cx, 640, k)
    # the Gnarlrod in the right hand, gnarled, a nest of roots on top
    a.tube([(cx - 470, 200), (cx - 450, 500), (cx - 480, 800), (cx - 460, 1100)], 34, WOOD['b'], WOOD['d'], WOOD['l'], smoothc=True)
    for d in ((-60, -60), (50, -70), (0, -100), (-80, 10), (70, 0)):
        a.tube([(cx - 470, 220), (cx - 470 + d[0], 220 + d[1])], 16, WOOD['b'], WOOD['d'], None, smoothc=True)
    a.dot(cx - 470, 190, 30, '#7a9a2a', ink=4)
    arm(a, (cx - 300, 480), (cx - 430, 640), (cx - 470, 780), NU, NU, NU, w=(120, 100, 80))
    fist(a, (cx - 470, 780), 56, NU, (0, 1))
    arm(a, (cx + 300, 480), (cx + 400, 700), (cx + 320, 900), NU, NU, NU, w=(120, 100, 80))
    fist(a, (cx + 320, 900), 56, NU, (0, 1))
    gu_head(a, cx, 520, 1.15)
    a.blob(ell(cx, 610, 96, 44), '#4a0e18', '#20050a', None)   # the gaping maw, the tongue spilling out
    a.tube([(cx, 620), (cx + 30, 720), (cx - 20, 820)], 40, TONGUE['b'], TONGUE['d'], TONGUE['l'], smoothc=True)
    # the rain cloud over him, its rain streaking down
    for x in range(cx - 420, cx + 440, 60):
        a.line([(x, 220), (x - 30, 360)], 5, '#6a8aa0', opacity=0.8)
    for x, y, r in ((cx - 300, 140, 110), (cx - 120, 110, 130), (cx + 80, 120, 130), (cx + 280, 150, 110), (cx - 20, 190, 120)):
        a.blob(ell(x, y, r, r * 0.6), '#7a8a7a', '#3a4a3a', '#aabaaa', ink=4)
    return a


def plague tallyman():
    """Plague Tallyman, 50 x 50: Plague's Tallyman, a plague daemon on a palanquin carried by Plague Imps, a vast open ledger before him, a quill."""
    a = Big(800, 800)
    cx = 400
    a.shadow(cx, 420, 320, 320)
    palanquin(a, cx, 420, 440, 440)
    DC.ride(a, DC.plague daemon(1), cx, 380, 1.6)
    # the open ledger on a lectern in front of him
    a.blob([(cx - 150, 560), (cx, 580, 1), (cx + 150, 560), (cx + 150, 680), (cx, 700, 1), (cx - 150, 680)], PARCH['b'], PARCH['d'], PARCH['l'])
    a.line([(cx, 580), (cx, 700)], 5, '#6a5a3a')
    for y in range(600, 680, 16):
        a.line([(cx - 130, y), (cx - 30, y + 4)], 3, '#6a5a3a')
        a.line([(cx + 30, y + 4), (cx + 130, y)], 3, '#6a5a3a')
    a.blob([(cx + 120, 590), (cx + 200, 500), (cx + 214, 510, 1), (cx + 130, 600)], '#f4f0e4', '#a8a090', None, ink=3)   # the quill
    for x, y in ((cx - 240, 260), (cx + 240, 300), (cx - 200, 560)):   # stacked scrolls of tallies
        a.blob(ell(x, y, 40, 22, 12, 20), PARCH['b'], PARCH['d'], None, ink=3)
    return a


SNAIL = pal('#b0864a', '#5a3e18', '#e0b87a')
SLUG = pal('#8a9a6a', '#4a5434', '#bacc9a')


def horticulous():
    """Plague Gardener, 50 x 100: a plague daemon gardener riding Mulch, a giant snail: a spiral shell behind, a slimy body forward with
    eye stalks; he holds the great lopping shears."""
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 660, 230, 560)
    a.flat([(cx - 120, 120), (cx + 120, 120), (cx + 150, 1100), (cx - 150, 1100)], '#b8c890', ink=0, opacity=0.5)   # the slime trail
    a.blob([(cx - 120, 300), (cx + 120, 300), (cx + 150, 900), (cx + 110, 1080), (cx, 1130, 1), (cx - 110, 1080), (cx - 150, 900)], SLUG['b'], SLUG['d'], SLUG['l'])
    for s in (-1, 1):   # the eye stalks
        a.tube([(cx + s * 50, 1060), (cx + s * 100, 1180)], 20, SLUG['b'], SLUG['d'], SLUG['l'])
        a.dot(cx + s * 100, 1190, 20, SLUG['l'], ink=3); a.dot(cx + s * 100, 1196, 8, INK)
        a.tube([(cx + s * 30, 1110), (cx + s * 50, 1160)], 12, SLUG['b'], SLUG['d'], None)
    # the shell: a spiral of rings
    a.blob(ell(cx, 450, 230, 280, 18), SNAIL['b'], SNAIL['d'], SNAIL['l'])
    pts = [(cx + math.cos(t / 6) * (230 - t * 3.6) * 0.95, 450 + math.sin(t / 6) * (280 - t * 4.3) * 0.95) for t in range(0, 60)]
    a.line(pts, 12, SNAIL['d'], smoothc=True)
    for x, y in ((cx - 120, 380), (cx + 100, 560), (cx + 60, 280)):
        a.blob(ell(x, y, 24, 18), PUS[0], PUS[1], None, ink=3)
    # the rider on a saddle at the front of the shell, the great shears in both hands
    a.blob(ell(cx, 760, 110, 60, 12), WOOD['b'], WOOD['d'], WOOD['l'])
    DC.ride(a, DC.plague daemon(1), cx, 760, 1.3)
    for s in (-1, 1):
        a.tube([(cx - 160, 840 + s * 10), (cx - 40, 960 + s * 40)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
        a.blob([(cx - 40, 950 + s * 34), (cx + 60 - s * 10, 1060 + s * 20, 1), (cx - 10, 980 + s * 40)], METAL['l'], METAL['d'], None, sharp=True, ink=3)
    a.dot(cx - 60, 940, 12, BRASS['b'], ink=3)
    return a


def keeper(a, cx, cy, k, P, weapon=None, cloak=None, crown=False):
    """A Greater Excess Daemon at any size on a 780 x 1300 frame (cy is the body), four arms; weapon 'sword' or 'spear+shield'."""
    with swap(DC, SL=P):
        sub = DC.excess daemon(0)()
    if cloak:   # Daemon Duellist's Cloak of Constriction: a great serpent round the shoulders
        a.tube([(cx - 200, cy - 150), (cx - 260, cy - 40), (cx - 140, cy + 30), (cx, cy - 20), (cx + 140, cy + 30), (cx + 260, cy - 40), (cx + 210, cy - 160)], 50, cloak['b'], cloak['d'], cloak['l'], smoothc=True)
        a.blob(ell(cx + 210, cy - 180, 40, 34), cloak['b'], cloak['d'], cloak['l'])
        a.dot(cx + 196, cy - 190, 6, '#ffd23a', ink=2); a.dot(cx + 224, cy - 190, 6, '#ffd23a', ink=2)
    embed(a, sub, cx, cy, 200, 220, k, drop_shadow=True)
    for s in (-1, 1):
        arm(a, (cx + s * 100, cy - 40), (cx + s * 220, cy + 80), (cx + s * 250, cy + 220), P, P, P, w=(50, 40, 32))
        a.blob(ell(cx + s * 250, cy + 230, 30, 26), P['b'], P['d'], None, ink=4)
    if crown:
        for i in range(5):
            t = math.radians(210 + i * 30)
            hx, hy = cx, cy + (186 - 220) * k
            a.blob([(hx + math.cos(t) * 50 - 10, hy + math.sin(t) * 40), (hx + math.cos(t) * 110, hy + math.sin(t) * 100, 1), (hx + math.cos(t) * 50 + 10, hy + math.sin(t) * 40)], GOLD['b'], GOLD['d'], None, sharp=True, ink=3)


def arch tempter():
    """Arch Tempter, 50 x 50: the Arch-tempter, a Greater Excess Daemon in deep crimson-violet, a crown of gold horns, the long curved Witstealer Sword."""
    P = pal('#b04a8a', '#5e1a4a', '#e08ac0')

    def draw(a):
        cx = 390
        keeper(a, cx, 680, 2.6, P, crown=True)
        H = (cx - 250, 910)
        sword(a, H, unit((-0.25, 1)), 300, pal('#d0d0e8', '#6a6a8a', '#ffffff'), curved=0.25, guard=GOLD, w=26)
        a.blob(ell(*H, 30, 26), P['b'], P['d'], None, ink=4)
    return greater_frame(draw, 800, 800, 0.8, 700)


def daemon duellist():
    """Daemon Duellist, 100 x 100: the Monarch of the Hunt, a pale lilac Greater Excess Daemon with Soulpiercer, a long spear, the Shining Aegis
    shield, and the Cloak of Constriction, a serpent round her shoulders."""
    P = pal('#d8b8e8', '#8a6a9a', '#f6ecfc')

    def draw(a):
        cx = 390
        keeper(a, cx, 680, 2.6, P, cloak=pal('#5a8a5a', '#284a28', '#90c090'))
        spear(a, (cx - 260, 560), (cx - 240, 1230), w=18, p=pal('#e8e8f0', '#7a7a8a', '#ffffff'), head=90)
        a.blob(ell(cx - 250, 910, 30, 26), P['b'], P['d'], None, ink=4)
        sx, sy = cx + 250, 920
        a.blob(ell(sx, sy, 110, 120, 18), GOLD['b'], GOLD['d'], GOLD['l'])
        a.blob(ell(sx, sy, 84, 92, 18), pal('#e8e8f6', '#9a9aaa', '#ffffff')['b'], '#9a9aaa', '#ffffff', ink=4)
        a.dot(sx, sy, 24, STEEDC['b'], ink=3)
    return greater_frame(draw, 1300, 1300, 1.36, 700)


def winged prince():
    """Winged Prince, 50 x 50: Prince of Damnation, a daemon prince of Excess: pale lilac skin, a white mane, gold armour,
    great purple wings, the Daemonblade glowing magenta."""
    a = Big(800, 800)
    with swap(WB, DAEMON=pal('#d8a0d0', '#8a5a8a', '#f6d8f2'), WING=pal('#7a2a9a', '#3e104e', '#b066d0'), BLACK2=GOLD):
        p = WB.daemon_prince()
    cx = 271
    sword(p, (cx - 118, 388), unit((-0.1, 1)), 150, pal('#ff6ad0', '#b02a8a', '#ffd0f4'), guard=GOLD, w=16)
    fist(p, (cx - 118, 388), 25, pal('#d8a0d0', '#8a5a8a', '#f6d8f2'), (0, 1))
    x, y, r = cx, 270, 44
    HAIR = pal('#f0ecf4', '#a8a0b0', '#ffffff')
    p.tube([(x, y - 20), (x + 20, y - 80), (x - 10, y - 140)], 30, HAIR['b'], HAIR['d'], HAIR['l'], smoothc=True)   # the white mane
    p.blob(ell(x, y - 18, r * 0.8, r * 0.5), HAIR['b'], HAIR['d'], HAIR['l'])
    for s in (-1, 1):
        p.line([(x + s * r * 0.55, y + r * 0.42), (x + s * r * 0.15, y + r * 0.52)], 6, '#c01a8a')
    a.shadow(400, 420, 290, 230)
    embed(a, p, 400, 410, 271, 290, 1.4, drop_shadow=True)
    return a


def tempter twins():
    """Tempter Twins, 50 x 50: the Vengeful Allegiance, two Slaaneshi daemons joined at the waist: two torsos and heads splayed apart,
    Tempter with the Axe of Dominion, Tempter Steed with the Scourging Whip."""
    a = Big(800, 800)
    cx = 400
    a.shadow(cx, 420, 300, 260)
    P = pal('#c890c8', '#7a4a7a', '#f0c8f0')
    Q = pal('#a87ac8', '#5a3a7a', '#d8b8f0')
    legs(a, (cx - 60, 520), (cx + 60, 520), P, HORNK, hipL=(cx - 40, 450), hipR=(cx + 40, 450), w=50)
    a.blob(ell(cx, 450, 90, 60), P['b'], P['d'], P['l'])
    a.blob(ell(cx, 450, 70, 30), GOLD['b'], GOLD['d'], None, ink=3)   # the shared gold girdle
    for s, C, head_c in ((-1, P, pal('#6a2a8a', '#36104a', '#9a5aba')), (1, Q, pal('#e8e0f0', '#a8a0b0', '#ffffff'))):
        t0 = (cx + s * 60, 420)
        t1 = (cx + s * 170, 300)
        a.tube([t0, t1], 90, C['b'], C['d'], C['l'])
        a.blob(ell(*t1, 74, 60, 14, s * 40), C['b'], C['d'], C['l'])
        hx, hy = cx + s * 200, 290
        # the arms
        arm(a, (t1[0] - s * 50, t1[1] + 10), (t1[0] - s * 80, t1[1] + 120), (t1[0] - s * 40, t1[1] + 200), C, C, C, w=(34, 28, 22))
        arm(a, (t1[0] + s * 50, t1[1] + 10), (t1[0] + s * 110, t1[1] + 90), (t1[0] + s * 120, t1[1] + 180), C, C, C, w=(34, 28, 22))
        if s < 0:   # Tempter: the Axe of Dominion, a long haft and a crescent blade
            H = (t1[0] + s * 120, t1[1] + 180)
            haft(a, (H[0] + 20, H[1] - 120), (H[0] + 10, H[1] + 200), 16, pal('#3a1a3a', '#1a081a', '#6a3a6a'))
            a.blob([(H[0] + 10, H[1] + 110), (H[0] + 90, H[1] + 80), (H[0] + 110, H[1] + 160, 1), (H[0] + 90, H[1] + 230), (H[0] + 10, H[1] + 200)], METAL['b'], METAL['d'], METAL['l'])
            fist(a, H, 18, C, (0, 1))
        else:   # Tempter Steed: the Scourging Whip, lashing out in a long curve
            H = (t1[0] + s * 120, t1[1] + 180)
            a.tube([H, (H[0] + 40, H[1] + 120), (H[0] - 30, H[1] + 220), (H[0] - 140, H[1] + 250)], 8, '#3a1a2a', '#1a0810', None, smoothc=True)
            fist(a, H, 18, C, (0, 1))
        for H2 in ((t1[0] - s * 40, t1[1] + 200),):
            fist(a, H2, 18, C, (0, 1))
        for k_ in (-1, 1):   # horns, hair
            a.blob([(hx + k_ * 14, hy - 10), (hx + k_ * 40, hy - 50, 1), (hx + k_ * 20, hy)], HORNK['b'], HORNK['d'], None, ink=3)
        a.tube([(hx, hy - 10), (hx + s * 30, hy - 70), (hx + s * 10, hy - 120)], 24, head_c['b'], head_c['d'], head_c['l'], smoothc=True)
        a.blob(ell(hx, hy + 12, 30, 32), C['b'], C['d'], C['l'])
        a.blob(ell(hx, hy - 4, 32, 24), head_c['b'], head_c['d'], head_c['l'])
        for k_ in (-1, 1):
            a.dot(hx + k_ * 10, hy + 20, 4.5, '#2a0a2a')
    return a


def butterfly_fane(name):
    """Talon of Excess / Voice of Excess, 100 x 50: a Fane of Excess with great butterfly wings spread wide (Mesmerising Lepidoptera).
    Talon of Excess: magenta and orange wings, the Sceptre of Excess, a hammer-headed rod. Voice of Excess: teal and white wings, the Staff of Excess."""
    def draw():
        a = Big(1300, 650)
        cx = 650
        a.shadow(cx, 340, 560, 260)
        if name == 'talon-of-excess':
            W1, W2, SPOT, P = pal('#d83a9a', '#7a1050', '#ff8ad0'), pal('#f08a2a', '#8a4a0a', '#ffc070'), '#2a0a2a', pal('#e0a0d0', '#8a5a80', '#fad8f2')
        else:
            W1, W2, SPOT, P = pal('#2aa8a8', '#0e5050', '#80e8e0'), pal('#eef0f4', '#9aa0a8', '#ffffff'), '#1a3a6a', pal('#c8b0e8', '#7a609a', '#ece0fc')
        for s in (-1, 1):
            up = [(cx + s * 40, 300), (cx + s * 200, 60), (cx + s * 470, 40, 1), (cx + s * 600, 120), (cx + s * 560, 260), (cx + s * 300, 320)]
            lo = [(cx + s * 40, 340), (cx + s * 300, 330), (cx + s * 480, 420), (cx + s * 440, 590, 1), (cx + s * 260, 600), (cx + s * 60, 420)]
            a.blob(up, W1['b'], W1['d'], W1['l'])
            a.blob(lo, W2['b'], W2['d'], W2['l'])
            a.blob(ell(cx + s * 420, 150, 70, 54), W2['b'], W2['d'], None, ink=3)
            a.dot(cx + s * 420, 150, 30, SPOT, ink=3); a.dot(cx + s * 420, 150, 12, W1['l'])
            a.blob(ell(cx + s * 300, 470, 50, 40), W1['b'], W1['d'], None, ink=3)
            a.dot(cx + s * 300, 470, 18, SPOT, ink=2)
            for t in (0.3, 0.55, 0.8):
                a.line([(cx + s * 50, 310), (cx + s * (60 + 500 * t), 80 + 160 * t)], 4, W1['d'])
        with swap(DC, SL=P):
            sub = DC.excess daemon(0 if name == 'talon-of-excess' else 2)()
        embed(a, sub, cx, 330, 200, 220, 1.5, drop_shadow=True)
        H = (cx - 150, 414)
        if name == 'talon-of-excess':   # the Sceptre of Excess: a gold rod with a heavy hammer head
            haft(a, (H[0] + 20, H[1] - 80), (H[0] - 10, H[1] + 160), 14, GOLD)
            a.blob([(H[0] - 60, H[1] + 140), (H[0] + 40, H[1] + 140), (H[0] + 40, H[1] + 200), (H[0] - 60, H[1] + 200)], GOLD['b'], GOLD['d'], GOLD['l'], sharp=True)
            a.dot(H[0] - 10, H[1] + 170, 12, STEEDC['b'], ink=3)
        else:   # the Staff of Excess: a long staff, a pink orb crowned by a crescent
            haft(a, (H[0] + 30, H[1] - 300), (H[0] - 20, H[1] + 200), 12, GOLD)
            a.dot(H[0] + 30, H[1] - 310, 30, PFIRE['b'], ink=4)
            a.line([(H[0] - 10, H[1] - 360), (H[0] + 30, H[1] - 340), (H[0] + 70, H[1] - 360)], 10, GOLD['b'], smoothc=True)
        return a
    return draw


def greater_change_daemon(a, cx, heads=1, P=BLU, wing=BLU, staff=True, eye=False, orbs=False, armour=None):
    """A Greater Change Daemon on dc's 780 x 1300 frame: wings, a feathered body, arms; one or two bird heads."""
    from tow_emp_big import eagle_head
    wings(a, cx, 620, p=wing)
    a.blob(ell(cx, 700, 170, 230, 16), P['b'], P['d'], P['l'])
    if armour:
        a.blob(ell(cx, 720, 120, 150, 16), armour['b'], armour['d'], armour['l'])
        for y in (640, 700, 760):
            a.line([(cx - 100, y), (cx + 100, y)], 6, armour['d'])
    if eye:   # the All-Seeing Eye on the breast
        a.blob(ell(cx, 720, 50, 34), '#fff2b0', '#a89a50', None, ink=4)
        a.dot(cx, 720, 22, TZ['b'], ink=2); a.dot(cx, 720, 9, INK)
    for s in (-1, 1):
        arm(a, (cx + s * 140, 600), (cx + s * 220, 740), (cx + s * 180, 860), P, P, P, w=(60, 50, 40))
    if staff:
        haft(a, (cx - 180, 640), (cx - 190, 1180), 16, GOLD)
    if orbs:
        for s in (-1, 1):
            a.dot(cx + s * 180, 900, 44, PFIRE['b'] if s < 0 else FIRE['b'], ink=4)
            a.dot(cx + s * 180, 900, 22, '#ffffff')
    for s in (-1, 1):
        a.blob(ell(cx + s * 180, 866, 26, 24), P['b'], P['d'], None, ink=4)
    if heads == 1:
        eagle_head(a, (cx, 940), 1.7, P)
        for s in (-1, 1):
            a.blob([(cx + s * 60, 860), (cx + s * 180, 760, 1), (cx + s * 100, 880)], GOLD['b'], GOLD['d'], None)
    else:
        for s in (-1, 1):
            a.tube([(cx + s * 20, 860), (cx + s * 90, 920)], 60, P['b'], P['d'], P['l'])
            eagle_head(a, (cx + s * 100, 950), 1.2, P)
            a.blob([(cx + s * 120, 900), (cx + s * 200, 830, 1), (cx + s * 150, 920)], GOLD['b'], GOLD['d'], None)


def two-headed oracle():
    """Two-Headed Oracle, 50 x 50: the two-headed Oracle of Change, a Greater Change Daemon with twin bird heads (one sees the past, one the future),
    the Staff of Tomorrow, gold and crescent-topped."""
    def draw(a):
        cx = 390
        greater_change_daemon(a, cx, heads=2, P=pal('#3a8ac8', '#1a4474', '#82c0f0'), wing=pal('#e070b0', '#8a2a6a', '#ffb0de'))
        a.dot(cx - 190, 1190, 40, GOLD['b'], ink=4)
        a.line([(cx - 250, 1150), (cx - 190, 1130), (cx - 130, 1150)], 12, GOLD['b'], smoothc=True)
        a.dot(cx - 190, 1190, 18, BLU['l'], ink=2)
    return greater_frame(draw, 800, 800, 0.82, 820)


def amon():
    """Scholar Daemon, 50 x 50: a Greater Change Daemon in gold armour, sunset-orange and violet wings, the All-Seeing Eye on his breast,
    no staff but sorcery blazing in both hands (pink and blue fire)."""
    def draw(a):
        greater_change_daemon(a, 390, heads=1, P=pal('#5a3a9a', '#2a1a52', '#9a7ad6'), wing=pal('#e8842a', '#8a400a', '#ffc080'),
                       staff=False, eye=True, orbs=True, armour=GOLD)
    return greater_frame(draw, 800, 800, 0.82, 820)


def skulltaker_mounted():
    """Skulltaker on War Beast Steed, his Juggernaut: dc's Bloodcrusher steed with the Skulltaker riding it."""
    a = Big(640, 960)
    a.shadow(320, 480, 150, 360)
    DC.juggernaut(a, 320, 470, 1.25)
    DC.ride(a, lambda: skulltaker(), 320, 470, 1.0)
    return a


add_big('tow-dae-exalted-daemon', exalted_daemon, (40, 40))
add_big('tow-dae-plague-toads', plague_toad, (50, 50))
add_big('tow-dae-screamers', screamer_one, (40, 40))
add_big('tow-dae-pleasureseekers', pleasureseeker, (50, 50))
add_big('tow-dae-exalted-fire-daemon', exalted_fire_daemon, (40, 40))
add_big('tow-dae-firewyrms', firewyrm, (50, 50))
add_big('tow-dae-plague-drones', plague_drone, (50, 75), 1.3)
add_big('tow-dae-exalted-seeker-chariot', exalted_seeker_chariot, (100, 150), 1.3)
add_big('tow-dae-flaying-chariot', flaying chariot, (100, 50), 1.3)
add_big('tow-dae-first-daemon-prince', first daemon prince, (50, 50))
add_big('tow-dae-exiled-wrath-daemon', exiled wrath daemon, (100, 100), 1.3)
add_big('tow-dae-butcher-daemon', butcher daemon, (100, 100), 1.3)
add_big('tow-dae-three-headed-hound', three-headed hound, (25, 50))
add_big('tow-dae-bloodborn-beast', bloodborn beast, (100, 150), 1.3)
add_big('tow-dae-plague-father', plague father, (50, 50))
add_big('tow-dae-rain-father', rain father, (100, 100), 1.3)
add_big('tow-dae-plague-tallyman', plague tallyman, (50, 50))
add_big('tow-dae-plague-gardener', horticulous, (50, 100), 1.3)
add_big('tow-dae-arch-tempter', arch tempter, (50, 50))
add_big('tow-dae-daemon-duellist', daemon duellist, (100, 100), 1.3)
add_big('tow-dae-winged-prince', winged prince, (50, 50))
add_big('tow-dae-tempter-twins', tempter twins, (50, 50))
add_big('tow-dae-talon-of-excess', butterfly_fane('talon-of-excess'), (100, 50), 1.3)
add_big('tow-dae-voice-of-excess', butterfly_fane('voice-of-excess'), (100, 50), 1.3)
add_big('tow-dae-two-headed-oracle', two-headed oracle, (50, 50))
add_big('tow-dae-scholar-daemon', amon, (50, 50))
add_big('tow-dae-skulltaker-mounted', skulltaker_mounted, (40, 60))

import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('dae', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
