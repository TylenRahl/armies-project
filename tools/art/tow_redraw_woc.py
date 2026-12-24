# WARRIORS OF CHAOS, REDRAWN AS TOKENS — round 1: the infantry, in the style of the round-4 token
# sheet (previews/tow-token-radical-4.png) with plain shields, no heraldry, the details and shadows kept.
#
# Each picture is a 400x400 vector illustration (helpers from tow_token_svg.py / tow_token_svg4.py)
# rendered by headless chromium, then shrunk by token_convert.py to a pixel TOKEN 1.6x its base
# (OVERHANG), rotated so the figure faces UP (the unit's front, as the board draws every picture), on the
# house base square. Rules kept: two-handed weapons low across the front; nothing over the head; plain
# shields (rim, boss, shading, no emblem); Chaos shoulders as stacked plates and a contrasting helm.
#
# KITS: for each faction, every kit its army list allows: single-handed weapon, spear, halberd, two-handed
# weapon, ranged weapon, each also with a shield (on the back with a two-handed weapon). Which kits each unit can field: the kit survey, old-data-builders/tow_kit_survey.py. A kit is a
# weapon + a shield state: the shield is HELD with a hand weapon or a spear, SLUNG ON THE BACK with a great
# weapon, halberd, flail, paired weapons or a missile weapon. Keys '<picture>-<weapon>[-shield]', the hand
# weapon + shield being plain '-shield' as before; src/view/spriteMap.js kitsOf picks one.
# The cavalry, hounds, monsters and the Hellcannon keep their old pictures this round (PARTIAL).
#
#   python3 tools/art/tow_redraw_woc.py svg           -> tools/art/token-woc/all.html (prints the page height)
#   tools/art/token-svg/shot.sh tools/art/token-woc <h>   -> tools/art/token-woc/all.png
#   python3 tools/art/tow_redraw_woc.py preview       -> previews/tow-redraw-woc-kits.png (every kit, every look)
#   python3 tools/art/tow_redraw.py sheet woc         -> previews/tow-redraw-woc.png (old | new)
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from PIL import Image
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, local, limb, fist, arm, legs, torso, haft, axe_head,
                           sword, spear, round_shield, banner_pole, INK, IW,
                           GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_svg4 import (BLACK2, SILVER, DSTEEL, RH, LH, front_arms, lames, helm, fur_collar, tabard, belt, skull,
                            cape, great_axe_front, halberd_front, bow_front)

PARTIAL = True
OVERHANG = 1.6
OUT = os.path.join(HERE, 'token-woc')
S = 400
COLS = 13
MUT = pal('#8b4a6e', '#4b1f3a', '#c27fa4')
SKIN = pal('#d6a07a', '#93603f', '#f2c9a4')
VIOLET = pal('#5b3a7a', '#2e1a44', '#8f6ab4')
WARP = pal('#7ee0ff', '#2a8ac0', '#e8fbff')
HELM = pal('#7d8799', '#3e4553', '#c3cbd8')
HAIRS = {'blond': pal('#d8b25a', '#8e6d26', '#f4dc94'), 'dark': pal('#4a3426', '#22160e', '#7a5a42'), 'red': pal('#b0532c', '#6a2a12', '#e08a5a')}
BACK = ('great', 'halberd', 'flail', 'paired', 'ranged', 'bow')   # a shield with these goes on the back


# ---------------------------------------------------------------- the two bodies: armoured, and marauder
class Chaos:
    def __init__(self, plate=BLACK2, trim=GOLD, helmp=HELM, style='horns', horn=BONE, cloth=None, collar=False, cape=False, w=78):
        self.plate, self.trim, self.helmp, self.style, self.horn = plate, trim, helmp, style, horn
        self.cloth, self.collar, self.cape, self.w = cloth, collar, cape, w
        self.up, self.fore, self.hand, self.gaunt, self.aw, self.fr = plate, plate, BLACK2, BLACK2, (40, 32, 26), 18
        self.shield_face, self.shield_rim = plate, GOLD

    def back(self, a):
        if self.cape:
            cape(a, [(126, 178), (200, 150), (274, 178), (300, 260, 1), (262, 232), (246, 276, 1), (222, 240), (200, 286, 1),
                     (178, 240), (154, 276, 1), (138, 232), (100, 260, 1)], RED)

    def body(self, a):
        # legs tucked under: the token is turned to face UP, and long legs at the front read as fingers
        legs(a, (174, 272), (228, 272), self.plate, BLACK2, hipL=(180, 236), hipR=(220, 236), w=30)
        torso(a, 200, 205, self.w, 60, self.plate)
        if self.cloth:
            tabard(a, self.cloth, trim=self.trim)
        belt(a, p=LEATH, buckle=self.trim)

    def top(self, a):
        if self.collar:
            fur_collar(a, (200, 176), 84, 50)
        lames(a, (134, 186), -1, self.plate, self.trim)
        lames(a, (266, 186), 1, self.plate, self.trim)
        helm(a, (200, 182), 42, self.helmp, self.style, self.trim, self.horn)


class Marauder:
    def __init__(self, hair='blond', style='braids'):
        self.hp, self.style = HAIRS[hair], style
        self.up, self.fore, self.hand, self.gaunt, self.aw, self.fr = SKIN, SKIN, SKIN, LEATH, (38, 30, 24), 16
        self.shield_face, self.shield_rim = WOOD, IRON
        self.cloth = FUR

    def back(self, a):
        pass

    def body(self, a):
        legs(a, (176, 272), (226, 272), LEATH, FUR, hipL=(182, 238), hipR=(218, 238), w=28)
        torso(a, 200, 208, 72, 56, SKIN)
        a.blob([(150, 236), (200, 248), (250, 236), (254, 272), (200, 288), (146, 272)], FUR['b'], FUR['d'], FUR['l'])
        a.tube([(140, 168), (250, 254)], 11, LEATH['b'], LEATH['d'])

    def top(self, a):
        for x in (134, 266):
            a.blob(ell(x, 186, 32, 26), FUR['b'], FUR['d'], FUR['l'])
        human_head(a, (200, 184), 38, self.hp, self.style)


def human_head(a, C, r, hair, style='braids', beard=True):
    x, y = C
    if style == 'braids':
        for s in (-1, 1):
            a.tube([(x + s * r * 0.55, y - r * 0.35), (x + s * r * 0.75, y - r * 1.0), (x + s * r * 0.6, y - r * 1.6)], 12, hair['b'], hair['d'], hair['l'], smoothc=True)
    if style == 'topknot':
        a.tube([(x, y - r * 0.5), (x - r * 0.2, y - r * 1.2), (x + r * 0.1, y - r * 1.7)], 14, hair['b'], hair['d'], hair['l'], smoothc=True)
    # face at the front (down the picture), under the brow
    a.blob(ell(x, y + r * 0.45, r * 0.68, r * 0.5, 12), SKIN['b'], SKIN['d'], SKIN['l'])
    if beard:
        a.blob([(x - r * 0.6, y + r * 0.55), (x - r * 0.35, y + r * 1.15), (x, y + r * 1.45, 1), (x + r * 0.35, y + r * 1.15), (x + r * 0.6, y + r * 0.55)],
               hair['b'], hair['d'], hair['l'])
    a.blob(ell(x, y - r * 0.1, r * 0.82, r * 0.78, 14), hair['b'], hair['d'], hair['l'])
    for s in (-1, 1):
        a.dot(x + s * r * 0.3, y + r * 0.5, 3.2, '#1c1410')
    if style == 'horned':
        for s in (-1, 1):
            a.blob([(x + s * r * 0.55, y - r * 0.3), (x + s * r * 1.25, y - r * 0.8), (x + s * r * 1.35, y - r * 1.45, 1),
                    (x + s * r * 0.95, y - r * 0.9), (x + s * r * 0.6, y - r * 0.0)], BONE['b'], BONE['d'], BONE['l'])
        a.blob([(x - r * 0.85, y), (x - r * 0.72, y - r * 0.6), (x, y - r * 0.92), (x + r * 0.72, y - r * 0.6), (x + r * 0.85, y),
                (x, y + r * 0.12)], IRON['b'], IRON['d'], IRON['l'])


# ---------------------------------------------------------------- arms and weapons, shared by both bodies
def limb3(a, B, S_, E, H, gaunt=True):
    arm(a, S_, E, H, B.up, B.fore, B.hand, w=B.aw, gaunt=B.gaunt if gaunt else None)


def right_axe(a, B, size=0.95):
    H = (96, 286)
    limb3(a, B, (132, 194), (90, 238), H)
    haft(a, (H[0] + 6, H[1] - 24), (H[0] - 12, H[1] + 66), 11)
    axe_head(a, (H[0] - 8, H[1] + 52), unit((-0.2, 1)), 1, size)
    fist(a, H, B.fr, B.hand, (0, 1))


def left_free(a, B):
    limb3(a, B, (268, 194), (306, 240), (284, 284))
    fist(a, (284, 284), B.fr, B.hand, (0, 1))


def left_shield(a, B):
    limb3(a, B, (268, 194), (304, 238), (270, 270), gaunt=False)
    round_shield(a, (282, 276), 56, -20, B.shield_face, B.shield_rim, B.shield_rim, squash=0.62)


def back_shield(a, B):
    # slung on the back: behind the shoulders, tilted, most of it hidden by the body
    round_shield(a, (206, 116), 66, 8, B.shield_face, B.shield_rim, B.shield_rim, squash=0.58, thick=7)


def both_front(a, B, draw_weapon):
    front_arms(a, B.up, fore=B.fore, gaunt=B.gaunt, hand=B.hand, w=B.aw, sh=((132, 194), (268, 194)))
    fist(a, RH, B.fr, B.hand, (0, 1)); draw_weapon(); fist(a, LH, B.fr, B.hand, (0, 1))


def flail_front(a):
    """Two-handed flail low across the front: haft between the hands, chain and spiked head out past the left hand."""
    u = unit(V(RH, LH))
    A = add(RH, u, -40); B = add(LH, u, 30)
    haft(a, A, B, 13, WOOD, wraps=(0.15,))
    ball = add(add(B, u, 70), perp(u), 26)
    pts = [B, add(add(B, u, 30), perp(u), 16), ball]
    for i in range(len(pts) - 1):
        for t in (0.25, 0.75):
            q = add(pts[i], V(pts[i], pts[i + 1]), t)
            a.blob(ell(q[0], q[1], 6, 4.5, 8), METAL['b'], METAL['d'], None, ink=3)
    import math
    for i in range(8):
        d = (math.cos(math.radians(i * 45 + 10)), math.sin(math.radians(i * 45 + 10)))
        a.blob([add(ball, perp(d), 6), (*add(ball, d, 32), 1), add(ball, perp(d), -6)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
    a.blob(ell(ball[0], ball[1], 21, 21), IRON['b'], IRON['d'], IRON['l'])


def paired(a, B):
    for S_, E, H, side, d in (((132, 194), (92, 240), (112, 286), 1, (-0.25, 1)), ((268, 194), (308, 240), (288, 286), -1, (0.25, 1))):
        limb3(a, B, S_, E, H)
        u = unit(d)
        haft(a, add(H, u, -24), add(H, u, 66), 11)
        axe_head(a, add(H, u, 52), u, side, 0.8)
        fist(a, H, B.fr, B.hand, (0, 1))


def right_spear(a, B):
    # held overhand out to the side, pointing forward (down the picture), clear of the head
    limb3(a, B, (132, 194), (90, 214), (80, 172))
    spear(a, (86, 96), (70, 372), 11, METAL, WOOD, 44)
    fist(a, (80, 172), B.fr, B.hand, (0, -1))


def right_javelin(a, B):
    # a javelin raised to throw: arm cocked back and up, the point forward
    limb3(a, B, (132, 194), (94, 176), (98, 130))
    spear(a, (104, 40), (88, 290), 8, METAL, WOOD, 32)
    fist(a, (98, 130), B.fr, B.hand, (0, -1))
    # two more in the other hand, low
    limb3(a, B, (268, 194), (306, 240), (284, 284))
    for dx in (-5, 5):
        spear(a, (280 + dx, 214), (292 + dx, 352), 7, METAL, WOOD, 26)
    fist(a, (284, 284), B.fr, B.hand, (0, 1))


def figure(B, weapon='hand', shield=False, role=None):
    def draw():
        a = Art(); a.shadow()
        B.back(a)
        if role == 'standard':
            banner_pole(a, (226, 172), (260, 36), B.cloth or RED)
            if isinstance(B, Marauder):
                skull(a, 262, 40, 12)
        if shield and weapon in BACK:
            back_shield(a, B)
        B.body(a)
        if role == 'champion':
            # the sword thrust out FORWARD (down here; the token is turned to face up)
            limb3(a, B, (132, 194), (88, 236), (84, 282))
            sword(a, (84, 282), unit((-0.15, 1)), 108)
            fist(a, (84, 282), B.fr, B.hand, (0, 1))
            left_shield(a, B)
        elif role == 'musician':
            right_axe(a, B)
            # the war horn, bell FORWARD
            limb3(a, B, (268, 194), (310, 236), (300, 280))
            a.tube([(292, 262), (312, 290), (330, 326), (334, 356)], 16, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
            a.blob(ell(334, 364, 20, 14, 12), BRASS['b'], BRASS['d'], BRASS['l'])
            a.blob(ell(334, 366, 11, 7, 10), '#1a1208', '#000', None, ink=3)
            fist(a, (300, 280), B.fr, B.hand, (0, 1))
        elif role == 'lord':
            # a big double axe held out FORWARD
            limb3(a, B, (130, 194), (86, 236), (86, 280))
            haft(a, (90, 252), (78, 370), 12, IRON)
            axe_head(a, (79, 352), unit((-0.1, 1)), -1, 1.05)
            axe_head(a, (79, 352), unit((-0.1, 1)), 1, 0.8)
            fist(a, (86, 280), B.fr, B.hand, (0, 1))
            (left_shield if shield else left_free)(a, B)
        elif weapon == 'hand':
            right_axe(a, B); (left_shield if shield else left_free)(a, B)
        elif weapon == 'spear':
            right_spear(a, B); (left_shield if shield else left_free)(a, B)
        elif weapon == 'great':
            both_front(a, B, lambda: great_axe_front(a))
        elif weapon == 'halberd':
            both_front(a, B, lambda: halberd_front(a))
        elif weapon == 'flail':
            both_front(a, B, lambda: flail_front(a))
        elif weapon == 'paired':
            paired(a, B)
        elif weapon == 'ranged':
            right_javelin(a, B)
        elif weapon == 'bow':
            limb3(a, B, (268, 194), (276, 262), (210, 322))
            limb3(a, B, (132, 194), (128, 250), (184, 262), gaunt=False)
            bow_front(a)
            fist(a, (210, 322), B.fr, B.hand, (0, 1)); fist(a, (184, 262), B.fr, B.hand, (1, 0))
        B.top(a)
        return a
    return draw


# ---------------------------------------------------------------- characters with their own drawing
def sorcerer():
    a = Art(); a.shadow(200, 225, 135, 110)
    cape(a, [(130, 176), (200, 150), (270, 176), (292, 262, 1), (250, 240), (200, 276, 1), (150, 240), (108, 262, 1)], VIOLET)
    legs(a, (176, 272), (226, 272), VIOLET, BLACK2, hipL=(182, 236), hipR=(218, 236), w=30)
    torso(a, 200, 205, 74, 60, VIOLET)
    belt(a, buckle=GOLD)
    for x in (172, 228):
        skull(a, x, 256, 9)
    arm(a, (132, 194), (92, 222), (78, 176), BLACK2, VIOLET, BLACK2, w=(38, 30, 24), gaunt=GOLD)
    # the skull end FORWARD
    haft(a, (80, 90), (76, 330), 11, pal('#3a2a1e', '#1a120a', '#6a5038'))
    for s in (-1, 1):
        a.blob([(76 + s * 8, 344), (76 + s * 26, 362, 1), (76 + s * 14, 340)], BONE['b'], BONE['d'], None, ink=4)
    skull(a, 76, 338, 16)
    fist(a, (78, 176), 17, BLACK2, (0, -1))
    arm(a, (268, 194), (310, 232), (304, 278), BLACK2, VIOLET, BLACK2, w=(38, 30, 24))
    a.blob([(282, 300), (290, 270), (300, 286), (306, 252, 1), (314, 282), (326, 266, 1), (328, 302), (306, 318)], WARP['b'], WARP['d'], WARP['l'])
    fist(a, (304, 278), 16, BLACK2, (0, 1))
    lames(a, (134, 186), -1, BLACK2, GOLD, n=2); lames(a, (266, 186), 1, BLACK2, GOLD, n=2)
    helm(a, (200, 182), 40, GOLD, 'crest', VIOLET, eye='#7ee0ff')
    return a


def forsaken():
    a = Art(); a.shadow()
    legs(a, (174, 274), (228, 270), MUT, BLACK2, hipL=(180, 236), hipR=(220, 236), w=30)
    torso(a, 200, 208, 80, 62, MUT)
    for x, y, r in ((170, 236, 9), (232, 246, 7), (208, 222, 6), (150, 214, 5)):
        a.blob(ell(x, y, r, r * 0.8), '#e3a0c6', MUT['d'], None, ink=3)
        a.dot(x, y, r * 0.4, '#2a0c1c')
    a.tube([(272, 200), (330, 228), (346, 280), (320, 318), (290, 320)], 30, MUT['b'], MUT['d'], MUT['l'], smoothc=True)
    a.tube([(320, 318), (290, 320), (276, 304)], 18, MUT['b'], MUT['d'], MUT['l'], smoothc=True)
    limb(a, (130, 194), (84, 236), 46, 42, MUT, 1.2)
    limb(a, (84, 236), (92, 290), 42, 36, MUT, 1.25)
    T.claw(a, (92, 300), unit((-0.1, 1)), MUT)
    lames(a, (134, 186), -1, RED, None, n=2)
    helm(a, (200, 184), 40, IRON, 'onehorn', RED, MUT)
    return a


# ---------------------------------------------------------------- what the army gets (from the kit survey, old-data-builders/tow_kit_survey.py)
W = dict(plate=BLACK2, trim=GOLD, helmp=HELM)                 # Chaos Warriors: black plate, dull steel helm
C = dict(plate=DSTEEL, trim=GOLD, helmp=GOLD, cloth=RED)       # Chosen: steel plate, gold helm, red cloth
LORD = dict(plate=BLACK2, trim=GOLD, helmp=GOLD, style='bighorns', cloth=RED, collar=True, cape=True, w=84)
WSTY = ['horns', 'bighorns', 'wings', 'onehorn']               # the helmet mix through a unit
CSTY = ['bighorns', 'horns', 'crest', 'wings']
MSTY = [('blond', 'braids'), ('dark', 'horned'), ('red', 'topknot'), ('blond', 'horned')]
# Chaos Warriors / Chosen: hand, paired, great, halberd, each with or without shields
ARMOURED_KITS = [('hand', 0), ('hand', 1), ('paired', 0), ('paired', 1), ('great', 0), ('great', 1), ('halberd', 0), ('halberd', 1)]
# Marauders (+ Berserkers, Huscarls, Cultists drawn as marauders): hand, great, flail, paired, spear, javelins
# or throwing axes, shortbows; shields where the list allows them
MARAUDER_KITS = [('hand', 0), ('hand', 1), ('great', 0), ('great', 1), ('flail', 0), ('flail', 1), ('paired', 0),
                 ('spear', 0), ('spear', 1), ('ranged', 0), ('ranged', 1), ('bow', 0)]
# a Chaos Lord / Exalted / Aspiring Champion on foot: hand, paired, great, halberd, +/- shield
LORD_KITS = [('hand', 0), ('hand', 1), ('paired', 0), ('paired', 1), ('great', 0), ('great', 1), ('halberd', 0), ('halberd', 1)]


def kit_key(base, weapon, shield):
    if weapon == 'hand':
        return base + ('-shield' if shield else '')
    if weapon == 'bow':
        return base + '-shortbows'          # the unit's own weapon (Cultists: 'Hand weapons, Shortbows')
    return f'{base}-{weapon}' + ('-shield' if shield else '')


DESIGNS = {}
for weapon, sh in ARMOURED_KITS:
    for base, kw, sty in (('tow-woc-warrior', W, WSTY), ('tow-woc-chosen', C, CSTY)):
        k = kit_key(base, weapon, sh)
        DESIGNS[k] = figure(Chaos(style=sty[0], **kw), weapon, sh)
        for i, st in enumerate(sty[1:], 1):
            DESIGNS[f'{k}#v{i}'] = figure(Chaos(style=st, **kw), weapon, sh)
for weapon, sh in MARAUDER_KITS:
    k = kit_key('tow-woc-marauder', weapon, sh)
    DESIGNS[k] = figure(Marauder(*MSTY[0]), weapon, sh)
    for i, hs in enumerate(MSTY[1:], 1):
        DESIGNS[f'{k}#v{i}'] = figure(Marauder(*hs), weapon, sh)
for weapon, sh in LORD_KITS:
    k = kit_key('tow-woc-lord', weapon, sh)
    DESIGNS[k] = figure(Chaos(**LORD), weapon, sh, role='lord' if weapon == 'hand' else None)
for role in ('champion', 'standard', 'musician'):
    DESIGNS[f'tow-woc-warrior-{role}'] = figure(Chaos(style='bighorns' if role == 'champion' else 'horns', **{**W, 'cloth': RED if role == 'standard' else None}), role=role)
    DESIGNS[f'tow-woc-chosen-{role}'] = figure(Chaos(style='bighorns', **C), role=role)
    DESIGNS[f'tow-woc-marauder-{role}'] = figure(Marauder('dark', 'horned') if role == 'champion' else Marauder(), role=role)
DESIGNS['tow-woc-sorcerer'] = sorcerer
DESIGNS['tow-woc-forsaken'] = forsaken
ORDER = list(DESIGNS)
MAINS = ('tow-woc-warrior', 'tow-woc-chosen', 'tow-woc-marauder', 'tow-woc-lord')

# ---------------------------------------------------------------- render + token
_art = {}


def art(key):
    if not _art:
        big = Image.open(os.path.join(OUT, 'all.png')).convert('RGB')
        for i, k in enumerate(ORDER):
            _art[k] = big.crop(((i % COLS) * S, (i // COLS) * S, (i % COLS + 1) * S, (i // COLS + 1) * S))
    return _art[key]


_tok = {}


def token(key, base_mm=(30, 30)):
    if key in _tok:
        return _tok[key]
    from token_convert import cut_out, tokenise
    from tow_sprites import base_image, PX_PER_MM
    bw, bh = base_mm[0] * PX_PER_MM, base_mm[1] * PX_PER_MM
    size = round(bw * OVERHANG)
    fig, sh = cut_out(art(key))
    t = tokenise(fig, sh, size).rotate(180)  # the figure faces UP, the unit's front
    out = Image.new('RGBA', (size, round(bh * OVERHANG)), (0, 0, 0, 0))
    out.alpha_composite(base_image(bw, bh, sum(map(ord, key))), ((out.width - bw) // 2, (out.height - bh) // 2))
    out.alpha_composite(t, (0, (out.height - size) // 2))
    _tok[key] = out
    return out


def _fn(k):
    return lambda: token(k)


SPRITES, EXTRA, VARIANTS = {}, {}, {}
for k in ORDER:
    if '#v' in k:
        VARIANTS.setdefault(k.split('#')[0], []).append(_fn(k))
        continue
    parent = next((p for p in MAINS if k.startswith(p + '-') and not k.endswith(('-champion', '-standard', '-musician'))), None)
    if parent:
        EXTRA[k] = (parent, _fn(k))
    else:
        SPRITES[k] = _fn(k)

# ---------------------------------------------------------------- round 2: the big ones (tow_woc_big.py)
# Rendered on their own page (tools/art/token-woc-big/all.html, every picture at its own size, positions in
# pos.json); same token conversion, padded square for token_convert then cut back to the base's shape.
import json
import tow_woc_big as BIGM
OUT_BIG = os.path.join(HERE, 'token-woc-big')
OVERHANG_FOR = {k: ov for k, (fn, b, ov) in BIGM.BIG.items()}
BIG_ORDER = []
for k, (fn, b, ov) in BIGM.BIG.items():
    BIG_ORDER.append((k, fn, b, ov))
    for i, vf in enumerate(BIGM.BIGV.get(k, []), 1):
        BIG_ORDER.append((f'{k}#v{i}', vf, b, ov))


def big_layout():
    pos, x, y, rowh = {}, 0, 0, 0
    for k, fn, b, ov in BIG_ORDER:
        w, h = BIGM.canvas(b, ov)
        if x + w > 5200:
            x, y, rowh = 0, y + rowh, 0
        pos[k] = (x, y, w, h)
        x += w; rowh = max(rowh, h)
    return pos, y + rowh


def write_big_svg():
    os.makedirs(OUT_BIG, exist_ok=True)
    pos, H = big_layout()
    cells = ''.join(f'<div style="position:absolute;left:{pos[k][0]}px;top:{pos[k][1]}px">{fn().svg()}</div>' for k, fn, b, ov in BIG_ORDER)
    open(os.path.join(OUT_BIG, 'all.html'), 'w').write('<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#fff}</style></head>'
                                                       f'<body><div style="position:relative;width:5200px;height:{H}px">{cells}</div></body></html>')
    json.dump(pos, open(os.path.join(OUT_BIG, 'pos.json'), 'w'))
    print(len(BIG_ORDER), 'big drawings; page height', H)


_bigart = {}


def big_token(key):
    if key in _tok:
        return _tok[key]
    from token_convert import cut_out, tokenise
    from tow_sprites import base_image, PX_PER_MM
    if not _bigart:
        _bigart['img'] = Image.open(os.path.join(OUT_BIG, 'all.png')).convert('RGB')
        _bigart['pos'] = json.load(open(os.path.join(OUT_BIG, 'pos.json')))
    x, y, w, h = _bigart['pos'][key]
    art_ = _bigart['img'].crop((x, y, x + w, y + h))
    side = max(w, h)
    sq = Image.new('RGB', (side, side), (255, 255, 255))
    sq.paste(art_, ((side - w) // 2, (side - h) // 2))
    b = next(bb for kk, fn, bb, ov in BIG_ORDER if kk == key)
    ov = OVERHANG_FOR[key.split('#')[0]]
    bw, bh = b[0] * PX_PER_MM, b[1] * PX_PER_MM
    tw, th = round(bw * ov), round(bh * ov)
    fig, sh = cut_out(sq)
    t = tokenise(fig, sh, max(tw, th)).rotate(180)
    t = t.crop(((t.width - tw) // 2, (t.height - th) // 2, (t.width - tw) // 2 + tw, (t.height - th) // 2 + th))
    out = Image.new('RGBA', (tw, th), (0, 0, 0, 0))
    out.alpha_composite(base_image(bw, bh, sum(map(ord, key))), ((tw - bw) // 2, (th - bh) // 2))
    out.alpha_composite(t)
    _tok[key] = out
    return out


def _bfn(k):
    return lambda: big_token(k)


BIG_MAINS = ('tow-woc-knight', 'tow-woc-horseman', 'tow-woc-ogre', 'tow-woc-dragon-ogre', 'tow-woc-troll')
# new pictures with no old one: written beside the one-headed monster, same base and kind
NEW_BESIDE = {'tow-woc-chaos-dragon': 'tow-woc-monster', 'tow-woc-chaos-dragon-rider': 'tow-woc-monster', 'tow-woc-manticore-rider': 'tow-woc-monster',
              'tow-woc-chimera': 'tow-woc-monster', 'tow-woc-warpfire-dragon': 'tow-woc-monster', 'tow-woc-gigantic-spawn': 'tow-woc-monster',
              'tow-woc-troll': 'tow-woc-ogre', 'tow-woc-chariot': 'tow-woc-monster', 'tow-woc-chosen-chariot': 'tow-woc-monster',
              'tow-woc-gorebeast-chariot': 'tow-woc-monster', 'tow-woc-lord-steed': 'tow-woc-knight', 'tow-woc-daemonic-mount': 'tow-woc-knight'}
for k, fn, b, ov in BIG_ORDER:
    if '#v' in k:
        VARIANTS.setdefault(k.split('#')[0], []).append(_bfn(k))
        continue
    parent = NEW_BESIDE.get(k) or next((p for p in BIG_MAINS if k.startswith(p + '-') and not k.endswith(('-champion', '-standard', '-musician'))), None)
    if parent:
        EXTRA[k] = (parent, _bfn(k))
    else:
        SPRITES[k] = _bfn(k)

CMD = lambda p: [f'tow-woc-{p}-champion', f'tow-woc-{p}-standard', f'tow-woc-{p}-musician']
REGIMENTS = [
    (CMD('warrior'), 'tow-woc-warrior-shield'),
    (CMD('warrior'), 'tow-woc-warrior-great-shield'),
    (CMD('chosen'), 'tow-woc-chosen-halberd'),
    (CMD('marauder'), 'tow-woc-marauder-spear-shield'),
    (CMD('marauder'), 'tow-woc-marauder-flail'),
    (['tow-woc-lord-great', 'tow-woc-sorcerer'], 'tow-woc-forsaken'),
]


def write_svg():
    os.makedirs(OUT, exist_ok=True)
    cells = ''.join(f'<div style="width:{S}px;height:{S}px">{DESIGNS[k]().svg()}</div>' for k in ORDER)
    rows = (len(ORDER) + COLS - 1) // COLS
    html = ('<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#fff}'
            f'.g{{display:grid;grid-template-columns:repeat({COLS},{S}px);width:{COLS * S}px}}</style></head><body><div class="g">'
            + cells + '</div></body></html>')
    open(os.path.join(OUT, 'all.html'), 'w').write(html)
    print(len(ORDER), 'drawings; page height', rows * S)


def preview():
    """Every kit with its mix, 2x, labelled; then the regiments at game size. For approval."""
    from PIL import ImageDraw
    from tow_redraw import regiment, FONT, BIG, FELT
    groups = [('CHAOS WARRIORS', 'tow-woc-warrior'), ('CHOSEN', 'tow-woc-chosen'), ('MARAUDERS (+ Berserkers, Huscarls, Cultists)', 'tow-woc-marauder'),
              ('LORDS on foot', 'tow-woc-lord')]
    mains = [k for k in ORDER if '#v' not in k]
    rows = []
    for title, base in groups:
        ks = [k for k in mains if (k == base or k.startswith(base + '-'))]
        rows.append((title, ks))
    rows.append(('SORCERER, FORSAKEN', ['tow-woc-sorcerer', 'tow-woc-forsaken']))
    f = 2
    cell = 96 * f + 12
    W = 16 + 8 * cell
    blocks = []
    for title, ks in rows:
        blocks.append(('title', title))
        for i in range(0, len(ks), 8):
            blocks.append(('row', ks[i:i + 8]))
    imgs = {k: token(k) for k in mains}
    for k in ORDER:
        if '#v' in k:
            imgs[k] = token(k)
    variants = {}
    for k in ORDER:
        if '#v' in k:
            variants.setdefault(k.split('#')[0], []).append(imgs[k])
    regs = [regiment(imgs, *r, variants=variants, overhang=OVERHANG) for r in REGIMENTS]
    H = 60 + sum(40 if b[0] == 'title' else cell + 26 + (0 if not any(variants.get(k) for k in b[1]) else 96 + 8) for b in blocks) + 50 + sum(r.height + 20 for r in regs)
    sheet = Image.new('RGB', (max(W, max(r.width for r in regs) + 32), H), FELT)
    d = ImageDraw.Draw(sheet)
    d.text((16, 14), 'Warriors of Chaos tokens: every weapon kit (shield HELD with hand weapon/spear, on the BACK otherwise), 2x; small = the mix', font=BIG, fill=(0xf2, 0xe6, 0xc8))
    y = 60
    for b in blocks:
        if b[0] == 'title':
            d.text((16, y + 8), b[1], font=BIG, fill=(0xf6, 0xd2, 0x5a)); y += 40
            continue
        x = 16
        for k in b[1]:
            d.text((x, y), k.replace('tow-woc-', ''), font=FONT, fill=(0xf2, 0xe6, 0xc8))
            im = imgs[k].resize((96 * f, 96 * f), Image.NEAREST)
            sheet.paste(im, (x, y + 20), im)
            vx = x
            for v in variants.get(k, []):
                v2 = v.resize((48, 48), Image.NEAREST)
                sheet.paste(v2, (vx, y + 26 + 96 * f), v2); vx += 50
            x += cell
        y += cell + 26 + (96 + 8 if any(variants.get(k) for k in b[1]) else 0)
    d.text((16, y + 10), 'Regiments at game size (2x): bases a base apart, tokens overhang', font=BIG, fill=(0xf2, 0xe6, 0xc8))
    y += 50
    for r in regs:
        sheet.paste(r, (16, y), r); y += r.height + 20
    path = os.path.join(HERE, 'previews', 'tow-redraw-woc-kits.png')
    sheet.save(path)
    print('preview', os.path.normpath(path), sheet.size)


def preview_big():
    """The round-2 pictures at 1x and the mix; cavalry in a 5x2 unit; for approval."""
    from PIL import ImageDraw
    from tow_redraw import FONT, BIG, FELT, big
    mains = [k for k, fn, b, ov in BIG_ORDER if '#v' not in k]
    imgs = {k: big_token(k) for k, fn, b, ov in BIG_ORDER}
    f = 2
    x, y, rowh, W = 16, 60, 0, 2400
    place = []
    for k in mains:
        im = big(imgs[k], f)
        vs = [big(imgs[kk], 1) for kk, *_ in BIG_ORDER if kk.startswith(k + '#v')]
        w = max(im.width, sum(v.width + 6 for v in vs)) + 24
        h = im.height + 26 + (max((v.height for v in vs), default=0) + 8)
        if x + w > W:
            x, y, rowh = 16, y + rowh, 0
        place.append((k, im, vs, x, y))
        x += w; rowh = max(rowh, h)
    y += rowh + 20
    # cavalry units as on the table: 5 wide 2 deep, bases a base apart
    def unit_block(rank, front):
        t = imgs[rank]; ov = OVERHANG_FOR[rank]
        pw, ph = round(t.width / ov), round(t.height / ov)
        ox, oy = (t.width - pw) // 2, (t.height - ph) // 2
        looks = [t] + [imgs[kk] for kk, *_ in BIG_ORDER if kk.startswith(rank + '#v')]
        blk = Image.new('RGBA', (pw * 5 + 2 * ox, ph * 2 + 2 * oy), (0, 0, 0, 0))
        for r in range(2):
            for c in range(5):
                k = front[c - 1] if r == 0 and 1 <= c <= 3 else None
                pic = imgs[k] if k else looks[(r * 5 + c) % len(looks)]
                blk.alpha_composite(pic, (c * pw, r * ph))
        return big(blk, 2)
    blocks = [unit_block('tow-woc-knight-spear-shield', CMD('knight')), unit_block('tow-woc-horseman-spear-shield', CMD('horseman'))]
    H = y + sum(b.height + 30 for b in blocks) + 40
    sheet = Image.new('RGB', (W, H), FELT)
    d = ImageDraw.Draw(sheet)
    d.text((16, 14), 'Warriors of Chaos round 2 — cavalry, hounds, ogres, monsters, Hellcannon (2x; small = the mix at 1x)', font=BIG, fill=(0xf2, 0xe6, 0xc8))
    for k, im, vs, x, y0 in place:
        d.text((x, y0), k.replace('tow-woc-', ''), font=FONT, fill=(0xf2, 0xe6, 0xc8))
        sheet.paste(im, (x, y0 + 20), im)
        vx = x
        for v in vs:
            sheet.paste(v, (vx, y0 + 26 + im.height), v); vx += v.width + 6
    yy = y
    d.text((16, yy), 'Units at game size (2x): knights with lances, horsemen with spears and shields', font=BIG, fill=(0xf2, 0xe6, 0xc8))
    yy += 34
    for b in blocks:
        sheet.paste(b, (16, yy), b); yy += b.height + 30
    path = os.path.join(HERE, 'previews', 'tow-redraw-woc-big.png')
    sheet.save(path)
    print('preview', os.path.normpath(path), sheet.size)


if __name__ == '__main__':
    if (sys.argv[1] if len(sys.argv) > 1 else 'svg') != 'previewr3':
        {'svg': write_svg, 'svgbig': write_big_svg, 'preview': preview, 'previewbig': lambda: preview_big()}[sys.argv[1] if len(sys.argv) > 1 else 'svg']()


def preview_r3():
    """Round 3 (trolls, chariots, ridden lords) at 2x for approval."""
    from PIL import ImageDraw
    from tow_redraw import FONT, BIG, FELT, big
    ks = ['tow-woc-troll', 'tow-woc-troll-paired', 'tow-woc-troll-great', 'tow-woc-chariot', 'tow-woc-chosen-chariot',
          'tow-woc-gorebeast-chariot', 'tow-woc-lord-steed', 'tow-woc-daemonic-mount']
    ims = [(k, big(big_token(k), 2)) for k in ks]
    W = 16 + sum(im.width + 24 for k, im in ims)
    H = 60 + max(im.height for k, im in ims) + 40
    sheet = Image.new('RGB', (W, H), FELT)
    d = ImageDraw.Draw(sheet)
    d.text((16, 14), 'Warriors of Chaos round 3 — Chaos Trolls (3 kits), the three chariots, a lord on a Chaos Steed and on a Daemonic Mount (2x)', font=BIG, fill=(0xf2, 0xe6, 0xc8))
    x = 16
    for k, im in ims:
        d.text((x, 44), k.replace('tow-woc-', ''), font=FONT, fill=(0xf2, 0xe6, 0xc8))
        sheet.paste(im, (x, 64), im); x += im.width + 24
    path = os.path.join(HERE, 'previews', 'tow-redraw-woc-r3.png')
    sheet.save(path)
    print('preview', os.path.normpath(path), sheet.size)


if __name__ == '__main__' and len(sys.argv) > 1 and sys.argv[1] == 'previewr3':
    preview_r3()
