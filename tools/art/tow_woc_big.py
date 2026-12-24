# WARRIORS OF CHAOS TOKENS — round 2: everything bigger than a man, drawn after the infantry
# was approved. Knights, Marauder Horsemen, Warhounds, Chaos Ogres, the Daemon Prince, Chaos
# Spawn, the big monster (dragons, manticores, the Chimera...), Dragon Ogres and the Hellcannon.
# Imported by tow_redraw_woc.py (the army module tow_redraw.py loads).
#
# SCALE: one canvas pixel is the same size on every picture (8.33 canvas px per mm, as the infantry: a 30 mm
# base x 1.6 overhang = 48 mm = 400 px), so a knight's rider is the same size as a Chaos Warrior on foot.
# Canvas = base mm x overhang x 8.33. Everything FACES DOWN here and is turned 180 for the board.
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, limb, fist, arm, legs, torso, haft, axe_head, sword,
                           spear, round_shield, banner_pole, chain, INK, IW,
                           GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_svg4 import BLACK2, DSTEEL, lames, helm, belt, skull, cape, great_axe_front, halberd_front

PXMM = 400 / 48
HELM = pal('#7d8799', '#3e4553', '#c3cbd8')
SKIN = pal('#d6a07a', '#93603f', '#f2c9a4')
HAIRS = {'blond': pal('#d8b25a', '#8e6d26', '#f4dc94'), 'dark': pal('#4a3426', '#22160e', '#7a5a42'), 'red': pal('#b0532c', '#6a2a12', '#e08a5a')}
BAY = pal('#7a4a2a', '#43260f', '#a8724a')
BLACKH = pal('#3a3436', '#18141a', '#6a6066')
MANE = pal('#2a2220', '#0e0a0a', '#54463e')
HIDE = pal('#7b6f66', '#433a34', '#ab9e92')
RAW = pal('#a3443a', '#5e1c18', '#d9766a')
OGRE = pal('#b8a090', '#76604f', '#e2cdbd')
DAEMON = pal('#8a3048', '#4c1424', '#c7647e')
WING = pal('#4a2a3c', '#24121c', '#7a5468')
SCALE = pal('#5a2a2a', '#2c1010', '#8e4a46')
SCALEG = pal('#5d7a52', '#30452a', '#94b386')
FLESH = pal('#c27f8a', '#7d3f4a', '#ecb3bb')


class Big(Art):
    def __init__(self, w, h):
        super().__init__()
        self.w, self.h = w, h

    def svg(self):
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.w}" height="{self.h}" viewBox="0 0 {self.w} {self.h}">'
                f'<rect width="{self.w}" height="{self.h}" fill="#ffffff"/>' + ''.join(self.el) + '</svg>')


def grow(a, k, cx, cy):
    """Scale everything drawn so far about (cx, cy): for a figure drawn too small for its base."""
    a.el = [f'<g transform="translate({cx},{cy}) scale({k}) translate({-cx},{-cy})">' + ''.join(a.el) + '</g>']


def canvas(base_mm, ov):
    return round(base_mm[0] * ov * PXMM), round(base_mm[1] * ov * PXMM)


# ---------------------------------------------------------------- horses (canvas 400 x 800, head DOWN)
def horse(a, coat, mane, cloth=None, barding=None, chanfron=None, eye=None, tail=True):
    # legs first, mostly under the body: hind legs reach back, fore legs forward
    for hip, hoof in (((160, 290), (140, 236)), ((240, 290), (260, 236)), ((162, 520), (146, 580)), ((238, 520), (254, 580))):
        limb(a, hip, hoof, 36, 26, coat)
        a.blob(ell(hoof[0], hoof[1], 14, 12, 10), BLACK2['b'], BLACK2['d'], None, ink=4)
    if tail:
        a.tube([(200, 236), (208, 170), (194, 112), (210, 70)], 24, mane['b'], mane['d'], mane['l'], smoothc=True)
    a.blob(ell(200, 290, 76, 70, 14), coat['b'], coat['d'], coat['l'])
    a.blob(ell(200, 410, 70, 142, 16), coat['b'], coat['d'], coat['l'])
    if cloth:  # a caparison hanging over the flanks, dagged edge
        pts = []
        for i in range(9):
            y = 260 + i * 36
            pts.append((200 - 92 - (8 if i % 2 else 0), y, 1))
        right = [(400 - p[0], p[1], 1) for p in reversed(pts)]
        a.blob(pts + right, cloth['b'], cloth['d'], cloth['l'], sharp=True)
    if barding:
        a.blob(ell(200, 400, 62, 128, 16), barding['b'], barding['d'], barding['l'])
        a.blob(ell(200, 288, 66, 54, 14), barding['b'], barding['d'], barding['l'])
        for y in (250, 300, 470, 520):
            a.blob([(196, y), (200, y - 22, 1), (204, y)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
    limb(a, (200, 500), (200, 612), 80, 58, barding or coat)
    a.tube([(200, 506), (200, 600)], 14, mane['b'], mane['d'])
    head = [(178, 602), (222, 602), (228, 660), (218, 714), (200, 728), (182, 714), (172, 660)]
    for s in (-1, 1):
        a.blob([(200 + s * 14, 606), (200 + s * 26, 580, 1), (200 + s * 30, 608)], coat['b'], coat['d'], None, ink=4)
    a.blob(head, coat['b'], coat['d'], coat['l'])
    if chanfron:
        a.blob([(184, 606), (216, 606), (220, 650), (212, 694), (188, 694), (180, 650)], chanfron['b'], chanfron['d'], chanfron['l'])
        a.blob([(194, 640), (200, 600, 1), (206, 640)], BONE['b'], BONE['d'], BONE['l'])
    for s in (-1, 1):
        a.dot(200 + s * 9, 716, 3.5, INK)
        if eye:
            a.dot(200 + s * 20, 640, 4, eye)


def knight_rider(a, kit, role, plate=BLACK2, trim=GOLD, helmp=HELM, style='horns'):
    if role == 'standard':
        banner_pole(a, (222, 372), (250, 190), RED)
    for s in (-1, 1):
        limb(a, (200 + s * 30, 396), (200 + s * 62, 452), 32, 28, plate)
        a.blob(ell(200 + s * 66, 468, 16, 22, 10), BLACK2['b'], BLACK2['d'], None)
    torso(a, 200, 382, 62, 46, plate)
    # right arm (image-left)
    if kit == 'spear':
        arm(a, (150, 378), (122, 414), (140, 452), plate, plate, BLACK2, w=(36, 30, 24), gaunt=BLACK2)
        a.tube([(146, 300), (126, 786)], 15, WOOD['b'], WOOD['d'], WOOD['l'])
        a.blob([(116, 470), (140, 440), (146, 470)], METAL['b'], METAL['d'], METAL['l'])
        a.blob([(119, 760), (126, 794, 1), (133, 760)], METAL['b'], METAL['d'], METAL['l'])
        fist(a, (140, 452), 16, BLACK2, (0, 1))
    elif role == 'champion':
        arm(a, (150, 378), (118, 420), (122, 462), plate, plate, BLACK2, w=(36, 30, 24), gaunt=trim)
        sword(a, (122, 462), unit((-0.1, 1)), 112)
        fist(a, (122, 462), 16, BLACK2, (0, 1))
    else:
        arm(a, (150, 378), (118, 420), (124, 460), plate, plate, BLACK2, w=(36, 30, 24), gaunt=BLACK2)
        haft(a, (128, 436), (114, 548), 11)
        axe_head(a, (116, 532), unit((-0.12, 1)), 1, 0.9)
        fist(a, (124, 460), 16, BLACK2, (0, 1))
    # left arm: shield, or the horn
    if role == 'musician':
        arm(a, (250, 378), (286, 416), (276, 456), plate, plate, BLACK2, w=(36, 30, 24))
        a.tube([(270, 444), (290, 480), (306, 520), (310, 548)], 15, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
        a.blob(ell(310, 556, 18, 13, 12), BRASS['b'], BRASS['d'], BRASS['l'])
        a.blob(ell(310, 558, 10, 6, 10), '#1a1208', '#000', None, ink=3)
        fist(a, (276, 456), 16, BLACK2, (0, 1))
    else:
        arm(a, (250, 378), (282, 410), (258, 440), plate, plate, BLACK2, w=(36, 30, 24))
        round_shield(a, (272, 446), 50, -20, plate, GOLD, GOLD, squash=0.62)
    lames(a, (150, 370), -1, plate, trim, n=2, big=0.85)
    lames(a, (250, 370), 1, plate, trim, n=2, big=0.85)
    helm(a, (200, 372), 36, helmp, style, trim)


def knight(kit='hand', role=None, style='horns'):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 430, 96, 250)
        horse(a, BLACKH, MANE, cloth=RED, barding=BLACK2, chanfron=BLACK2, eye='#ff3b1f')
        knight_rider(a, kit, role, style=style)
        return a
    return draw


def human_head(a, C, r, hair, style='braids'):
    from tow_redraw_woc import human_head as hh
    hh(a, C, r, hair, style)


def horseman(kit='hand', shield=False, role=None, hair='blond', style='braids'):
    def draw():
        hp = HAIRS[hair]
        a = Big(400, 800)
        a.shadow(200, 430, 96, 250)
        horse(a, BAY, MANE)
        a.blob(ell(200, 392, 74, 60, 12), FUR['b'], FUR['d'], FUR['l'])  # a fur saddle cloth
        if role == 'standard':
            banner_pole(a, (222, 372), (250, 196), FUR)
            skull(a, 252, 200, 12)
        if shield and kit in ('great', 'ranged'):
            round_shield(a, (204, 330), 50, 6, WOOD, IRON, IRON, squash=0.58, thick=6)
        for s in (-1, 1):
            limb(a, (200 + s * 28, 396), (200 + s * 58, 450), 28, 24, LEATH)
            a.blob(ell(200 + s * 62, 464, 14, 18, 10), FUR['b'], FUR['d'], None)
        torso(a, 200, 384, 56, 42, SKIN)
        a.tube([(156, 360), (240, 410)], 9, LEATH['b'], LEATH['d'])
        aw = (32, 26, 22)
        if kit == 'great':
            arm(a, (152, 380), (130, 420), (160, 448), SKIN, SKIN, SKIN, w=aw, gaunt=LEATH)
            arm(a, (248, 380), (270, 420), (238, 444), SKIN, SKIN, SKIN, w=aw, gaunt=LEATH)
            fist(a, (160, 448), 14, SKIN, (0, 1))
            u = unit(V((160, 448), (238, 444)))
            haft(a, add((160, 448), u, -44), add((238, 444), u, 60), 12)
            axe_head(a, add((238, 444), u, 46), u, 1, 0.85)
            fist(a, (238, 444), 14, SKIN, (0, 1))
        else:
            if kit == 'spear':
                arm(a, (152, 380), (126, 410), (136, 446), SKIN, SKIN, SKIN, w=aw, gaunt=LEATH)
                spear(a, (142, 320), (124, 680), 10, METAL, WOOD, 38)
                fist(a, (136, 446), 14, SKIN, (0, 1))
            elif kit == 'ranged':
                arm(a, (152, 380), (120, 372), (124, 330), SKIN, SKIN, SKIN, w=aw, gaunt=LEATH)
                spear(a, (130, 250), (116, 520), 8, METAL, WOOD, 30)
                fist(a, (124, 330), 14, SKIN, (0, -1))
            elif role == 'champion':
                arm(a, (152, 380), (120, 420), (124, 460), SKIN, SKIN, SKIN, w=aw, gaunt=LEATH)
                sword(a, (124, 460), unit((-0.1, 1)), 100, METAL, guard=IRON)
                fist(a, (124, 460), 14, SKIN, (0, 1))
            else:
                arm(a, (152, 380), (120, 420), (124, 460), SKIN, SKIN, SKIN, w=aw, gaunt=LEATH)
                haft(a, (128, 438), (116, 534), 10)
                axe_head(a, (118, 520), unit((-0.12, 1)), 1, 0.78)
                fist(a, (124, 460), 14, SKIN, (0, 1))
            if role == 'musician':
                arm(a, (248, 380), (282, 416), (272, 454), SKIN, SKIN, SKIN, w=aw)
                a.tube([(266, 444), (286, 480), (300, 518), (304, 544)], 14, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
                a.blob(ell(304, 552, 16, 12, 12), BONE['b'], BONE['d'], BONE['l'])
                a.blob(ell(304, 554, 9, 6, 10), '#1a1208', '#000', None, ink=3)
                fist(a, (272, 454), 14, SKIN, (0, 1))
            elif shield or role == 'champion':
                arm(a, (248, 380), (278, 410), (256, 438), SKIN, SKIN, SKIN, w=aw)
                round_shield(a, (268, 444), 44, -20, WOOD, IRON, IRON, squash=0.62)
            else:
                arm(a, (248, 380), (282, 416), (270, 456), SKIN, SKIN, SKIN, w=aw, gaunt=LEATH)
                fist(a, (270, 456), 14, SKIN, (0, 1))
        for s in (-1, 1):
            a.blob(ell(200 + s * 46, 370, 26, 22), FUR['b'], FUR['d'], FUR['l'])
        human_head(a, (200, 370), 32, hp, style)
        return a
    return draw


# ---------------------------------------------------------------- warhound (25x50 mm x 1.6 -> 333 x 667)
def hound(coat=HIDE):
    def draw():
        a = Big(333, 667)
        cx = 166
        a.shadow(cx, 340, 90, 250)
        for hip, paw in (((cx - 34, 230), (cx - 62, 180)), ((cx + 34, 230), (cx + 66, 190)), ((cx - 32, 430), (cx - 60, 494)), ((cx + 32, 430), (cx + 58, 480))):
            limb(a, hip, paw, 28, 18, coat)
            a.blob(ell(paw[0], paw[1], 11, 10, 8), coat['d'], '#1a1410', None, ink=4)
        a.tube([(cx, 210), (cx + 10, 150), (cx - 4, 100)], 14, coat['b'], coat['d'], coat['l'], smoothc=True)
        a.blob(ell(cx, 236, 54, 46, 12), coat['b'], coat['d'], coat['l'])
        a.blob(ell(cx, 340, 50, 118, 14), coat['b'], coat['d'], coat['l'])
        for x, y, r in ((cx - 22, 300, 12), (cx + 20, 360, 10), (cx - 14, 400, 8)):
            a.blob(ell(x, y, r, r * 0.8), RAW['b'], RAW['d'], RAW['l'], ink=3)
        for y in range(240, 440, 34):
            a.blob([(cx - 6, y), (cx, y - 26, 1), (cx + 6, y)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
        limb(a, (cx, 430), (cx, 500), 56, 46, coat)
        a.blob([(cx - 30, 494), (cx + 30, 494), (cx + 26, 540), (cx + 14, 584), (cx, 594), (cx - 14, 584), (cx - 26, 540)], coat['b'], coat['d'], coat['l'])
        for s in (-1, 1):
            a.blob([(cx + s * 16, 498), (cx + s * 34, 470, 1), (cx + s * 32, 506)], coat['b'], coat['d'], None, ink=4)
            a.dot(cx + s * 13, 530, 4, '#ffcc33')
            a.blob([(cx + s * 12, 576), (cx + s * 15, 600, 1), (cx + s * 18, 574)], BONE['b'], BONE['d'], None, sharp=True, ink=2)
        grow(a, 1.45, cx, 360)
        return a
    return draw


# ---------------------------------------------------------------- Chaos Ogre (40 mm x 1.6 -> 533)
def ogre(kit='hand'):
    def draw():
        a = Big(533, 533)
        a.shadow(266, 290, 170, 140)
        cx = 266
        legs(a, (cx - 40, 360), (cx + 40, 360), IRON, BLACK2, hipL=(cx - 30, 316), hipR=(cx + 30, 316), w=48)
        torso(a, cx, 270, 120, 84, OGRE)
        a.blob(ell(cx, 312, 76, 50, 14), IRON['b'], IRON['d'], IRON['l'])  # gut plate
        a.blob(ell(cx, 312, 22, 18, 10), BRASS['b'], BRASS['d'], BRASS['l'], ink=4)
        aw = (62, 50, 40)
        if kit == 'great':
            arm(a, (cx - 92, 262), (cx - 120, 340), (cx - 64, 384), OGRE, OGRE, OGRE, w=aw, gaunt=IRON)
            arm(a, (cx + 92, 262), (cx + 124, 334), (cx + 74, 370), OGRE, OGRE, OGRE, w=aw, gaunt=IRON)
            fist(a, (cx - 64, 384), 28, OGRE, (0, 1))
            u = unit(V((cx - 64, 384), (cx + 74, 370)))
            haft(a, add((cx - 64, 384), u, -70), add((cx + 74, 370), u, 110), 18)
            axe_head(a, add((cx + 74, 370), u, 88), u, 1, 1.5)
            axe_head(a, add((cx + 74, 370), u, 88), u, -1, 1.0)
            fist(a, (cx + 74, 370), 28, OGRE, (0, 1))
        else:
            n = 2 if kit == 'paired' else 1
            for i, (S_, E, H, side) in enumerate((((cx - 92, 262), (cx - 134, 324), (cx - 120, 384), 1), ((cx + 92, 262), (cx + 134, 324), (cx + 120, 384), -1))):
                arm(a, S_, E, H, OGRE, OGRE, OGRE, w=aw, gaunt=IRON)
                if i < n:
                    u = unit((-0.15 * side, 1))
                    haft(a, add(H, u, -30), add(H, u, 90), 15)
                    T.cleaver(a, add(H, u, 10), u, side, 90, METAL, rivets=True)
                fist(a, H, 28, OGRE, (0, 1))
        for s in (-1, 1):
            lames(a, (cx + s * 86, 252), s, IRON, BRASS, n=2, big=1.25)
        helm(a, (cx, 246), 46, IRON, 'bighorns', BRASS)
        return a
    return draw


# ---------------------------------------------------------------- Daemon Prince (50 mm x 1.3 -> 542)
def daemon_prince():
    a = Big(542, 542)
    cx = 271
    a.shadow(cx, 290, 200, 150)
    for s in (-1, 1):  # bat wings spread to the sides and back
        pts = [(cx + s * 60, 230), (cx + s * 150, 110), (cx + s * 250, 70, 1), (cx + s * 226, 150), (cx + s * 262, 200, 1),
               (cx + s * 210, 236), (cx + s * 240, 290, 1), (cx + s * 170, 290), (cx + s * 180, 336, 1), (cx + s * 90, 300)]
        a.blob(pts, WING['b'], WING['d'], WING['l'])
        for tip in ((cx + s * 250, 70), (cx + s * 262, 200), (cx + s * 240, 290)):
            a.line([(cx + s * 70, 236), tip], 5, WING['d'])
    a.tube([(cx, 300), (cx + 30, 200), (cx - 20, 120), (cx + 10, 70)], 22, DAEMON['b'], DAEMON['d'], DAEMON['l'], smoothc=True)
    legs(a, (cx - 46, 380), (cx + 46, 380), DAEMON, BLACK2, hipL=(cx - 32, 320), hipR=(cx + 32, 320), w=46)
    torso(a, cx, 284, 104, 76, DAEMON)
    for y in (286, 316):
        a.line([(cx - 40, y), (cx + 40, y)], 4, DAEMON['d'])
    aw = (56, 46, 36)
    arm(a, (cx - 84, 270), (cx - 130, 330), (cx - 118, 388), DAEMON, DAEMON, DAEMON, w=aw, gaunt=BLACK2)
    sword(a, (cx - 118, 388), unit((-0.1, 1)), 140, METAL, guard=BRASS, w=12)
    fist(a, (cx - 118, 388), 25, DAEMON, (0, 1))
    arm(a, (cx + 84, 270), (cx + 128, 334), (cx + 108, 390), DAEMON, DAEMON, DAEMON, w=aw)
    T.claw(a, (cx + 108, 398), unit((-0.1, 1)), DAEMON)
    for s in (-1, 1):
        lames(a, (cx + s * 80, 262), s, BLACK2, BRASS, n=2, big=1.15)
    # a horned daemon head, face forward
    x, y, r = cx, 270, 44
    for s in (-1, 1):
        a.blob([(x + s * r * 0.6, y - r * 0.3), (x + s * r * 1.5, y - r * 0.9), (x + s * r * 2.0, y - r * 1.9, 1),
                (x + s * r * 1.4, y - r * 1.2), (x + s * r * 0.7, y + r * 0.2)], BONE['b'], BONE['d'], BONE['l'])
    a.blob(ell(x, y + r * 0.5, r * 0.7, r * 0.55, 12), DAEMON['b'], DAEMON['d'], DAEMON['l'])
    a.blob(ell(x, y, r * 0.9, r * 0.85, 14), DAEMON['b'], DAEMON['d'], DAEMON['l'])
    for s in (-1, 1):
        a.line([(x + s * r * 0.55, y + r * 0.42), (x + s * r * 0.15, y + r * 0.52)], 5, '#ffd23a')
    for s in (-1, 1):
        a.blob([(x + s * r * 0.35, y + r * 0.95), (x + s * r * 0.3, y + r * 0.6, 1), (x + s * r * 0.2, y + r * 0.95)], BONE['b'], BONE['d'], None, ink=3)
    return a


# ---------------------------------------------------------------- Chaos Spawn (50 mm x 1.3 -> 542)
def spawn():
    a = Big(542, 542)
    cx, cy = 271, 280
    a.shadow(cx, cy + 10, 190, 170)
    for ang_, L, w in ((200, 190, 34), (240, 170, 28), (300, 200, 30), (340, 160, 26), (20, 190, 32), (70, 170, 30), (110, 200, 34), (150, 150, 24)):
        t = math.radians(ang_)
        d = (math.cos(t), math.sin(t)); n = perp(d)
        pts = [(cx + d[0] * 60, cy + d[1] * 60), (cx + d[0] * L * 0.55 + n[0] * 26, cy + d[1] * L * 0.55 + n[1] * 26),
               (cx + d[0] * L * 0.85 - n[0] * 20, cy + d[1] * L * 0.85 - n[1] * 20), (cx + d[0] * L + n[0] * 14, cy + d[1] * L + n[1] * 14)]
        a.tube(pts, w, FLESH['b'], FLESH['d'], FLESH['l'], smoothc=True)
    a.blob([(cx - 120, cy - 20), (cx - 90, cy - 100), (cx - 10, cy - 130), (cx + 80, cy - 110), (cx + 128, cy - 30), (cx + 110, cy + 70),
            (cx + 40, cy + 120), (cx - 50, cy + 116), (cx - 112, cy + 60)], FLESH['b'], FLESH['d'], FLESH['l'])
    for x, y, r in ((cx - 50, cy - 50, 26), (cx + 40, cy - 60, 20), (cx + 60, cy + 30, 22), (cx - 30, cy + 40, 18)):
        a.blob(ell(x, y, r, r * 0.85), FLESH['l'], FLESH['b'], None, ink=4)
    for x, y in ((cx - 20, cy - 20), (cx + 30, cy - 10), (cx - 60, cy + 10), (cx + 70, cy - 70)):
        a.dot(x, y, 9, '#fff3b0', ink=3); a.dot(x, y, 4, INK)
    # a fanged maw at the front
    a.blob(ell(cx, cy + 74, 46, 28, 12), '#4a0e18', '#20050a', None)
    for i in range(6):
        x = cx - 36 + i * 14
        a.blob([(x - 5, cy + 56), (x, cy + 76, 1), (x + 5, cy + 56)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
    grow(a, 1.2, cx, cy)
    return a


# ---------------------------------------------------------------- the monsters (60x100 mm x 1.3 -> 650 x 1083)
# Each monster gets its own model, and Chaos dragons have two heads. 'woc-monster' stays the one-headed dragon other armies borrow; Chaos gets a
# two-headed Chaos Dragon (ridden, and Galrauch), a Manticore (ridden), the Chimera, the Warpfire Dragon and
# the Gigantic Spawn.
TAWNY = pal('#b5853f', '#6e4c1c', '#e0b46c')
MANE2 = pal('#6a3a1a', '#371c08', '#9a6236')
WARPS = pal('#3e4e9a', '#1c2456', '#7a8ad6')
FIRE = pal('#ff7a1a', '#c0300a', '#ffe08a')
WFIRE = pal('#7ee0ff', '#2a8ac0', '#e8fbff')


def wings(a, cx, y=540, p=WING, small=False):
    """Bat wings drawn OVER the body, sweeping out BETWEEN the hind and front legs so every leg shows
    (under the legs they hid them)."""
    k = 0.78 if small else 1.0
    X = lambda s, d: cx + s * (60 + (d - 60) * k)
    for s in (-1, 1):
        root = (cx + s * 56, y - 10)
        pts = [root, (X(s, 170), y - 70), (X(s, 262), y - 210, 1), (X(s, 250), y - 120), (X(s, 320), y - 140, 1), (X(s, 284), y - 60),
               (X(s, 322), y + 20, 1), (X(s, 254), y + 20), (X(s, 262), y + 110, 1), (X(s, 166), y + 80), (cx + s * 66, y + 60)]
        a.blob(pts, p['b'], p['d'], p['l'])
        # the arm bone to the wing's elbow, the fingers from there to each tip (inside the membrane)
        a.line([root, pts[1]], 9, p['d'])
        for tip in (pts[2], pts[4], pts[6], pts[8]):
            a.line([pts[1], tip[:2]], 6, p['d'])


def four_legs(a, cx, p, claw=BONE, front=440, back=720):
    for hip, paw in (((cx - 70, front), (cx - 130, front - 60)), ((cx + 70, front), (cx + 130, front - 60)),
                     ((cx - 70, back), (cx - 136, back + 80)), ((cx + 70, back), (cx + 136, back + 80))):
        limb(a, hip, paw, 64, 44, p)
        d = unit(V(hip, paw)); n = perp(d)
        for k in (-1, 0, 1):
            base = add(add(paw, d, 18), n, k * 14)
            a.blob([add(base, n, -6), (*add(add(base, d, 24), n, k * 6), 1), add(base, n, 6)], claw['b'], claw['d'], None, sharp=True, ink=3)


def dragon_head(a, at, dirn, p, horns=BONE, eye='#ffb02a', size=1.0, flame=None):
    """A dragon head at `at`, snout pointing along dirn (down-ish)."""
    f = T.local(at, unit(dirn), 1)
    k = size
    if flame:
        a.blob([f(80 * k, -20 * k), f(130 * k, -50 * k), f(170 * k, -20 * k, ), (*f(210 * k, 0), 1), f(170 * k, 24 * k), f(130 * k, 50 * k), f(80 * k, 20 * k)],
               flame['b'], flame['d'], flame['l'])
    for sgn in (-1, 1):
        a.blob([f(-10 * k, sgn * 30 * k), f(-60 * k, sgn * 70 * k), (*f(-130 * k, sgn * 90 * k), 1), f(-60 * k, sgn * 44 * k), f(10 * k, sgn * 20 * k)],
               horns['b'], horns['d'], horns['l'])
    a.blob([f(-20 * k, -54 * k), f(40 * k, -50 * k), f(100 * k, -26 * k), (*f(130 * k, 0), 1), f(100 * k, 26 * k), f(40 * k, 50 * k), f(-20 * k, 54 * k)],
           p['b'], p['d'], p['l'])
    for sgn in (-1, 1):
        a.line([f(30 * k, sgn * 34 * k), f(48 * k, sgn * 18 * k)], 6, eye)
        a.dot(*f(112 * k, sgn * 10 * k), 5 * k, INK)


def lord_rider(a, cx, cy):
    """A Chaos Lord riding, drawn by knight_rider and moved onto the beast's shoulders."""
    r = Big(400, 800)
    r.n = 50000 + a.n  # its own clipPath ids
    knight_rider(r, 'hand', 'champion', plate=BLACK2, trim=GOLD, helmp=GOLD, style='bighorns')
    a.raw(f'<g transform="translate({cx - 200},{cy - 380})">' + ''.join(r.el) + '</g>')


def dragon(heads=1, p=SCALE, belly=pal('#a8743a', '#5e3c18', '#d8a66a'), rider=False, flame=None, wingp=WING):
    def draw():
        a = Big(650, 1083)
        cx = 325
        a.shadow(cx, 560, 230, 400)
        a.tube([(cx, 420), (cx + 40, 300), (cx - 30, 180), (cx + 20, 80), (cx + 70, 50)], 46, p['b'], p['d'], p['l'], smoothc=True)
        a.blob([(cx + 50, 40), (cx + 110, 30, 1), (cx + 80, 74)], BONE['b'], BONE['d'], None)
        four_legs(a, cx, p)
        a.blob(ell(cx, 580, 120, 200, 16), p['b'], p['d'], p['l'])
        a.blob(ell(cx, 610, 64, 150, 14), belly['b'], belly['d'], belly['l'], ink=4)
        for y in range(440, 760, 44):
            a.blob([(cx - 10, y), (cx, y - 34, 1), (cx + 10, y)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
        wings(a, cx, p=wingp)
        if heads == 1:
            a.tube([(cx, 740), (cx - 20, 820), (cx, 880)], 90, p['b'], p['d'], p['l'], smoothc=True)
            dragon_head(a, (cx, 900), (0, 1), p, flame=flame)
        else:  # two necks forking from the chest, heads apart
            for sgn in (-1, 1):
                a.tube([(cx + sgn * 20, 740), (cx + sgn * 60, 820), (cx + sgn * 96, 880)], 74, p['b'], p['d'], p['l'], smoothc=True)
            for sgn in (-1, 1):
                dragon_head(a, (cx + sgn * 100, 890), (sgn * 0.3, 1), p, size=0.85, flame=flame)
        if rider:
            lord_rider(a, cx, 520)
        return a
    return draw


def lion_body(a, cx, coat, tail_sting=False):
    if tail_sting:  # a scorpion tail, segmented, arching up over the back
        pts = [(cx, 440), (cx + 50, 330), (cx + 30, 220), (cx - 30, 160), (cx - 50, 230)]
        for i in range(len(pts) - 1):
            a.tube([pts[i], pts[i + 1]], 40 - i * 5, coat['d'], '#2a1a08', coat['b'])
        a.blob([(cx - 66, 222), (cx - 50, 290, 1), (cx - 34, 226)], BONE['b'], BONE['d'], BONE['l'])
    else:
        a.tube([(cx, 440), (cx + 30, 330), (cx - 10, 230), (cx + 20, 150)], 22, coat['b'], coat['d'], coat['l'], smoothc=True)
        a.blob(ell(cx + 22, 140, 22, 30), MANE2['b'], MANE2['d'], MANE2['l'])
    four_legs(a, cx, coat, BONE)
    a.blob(ell(cx, 580, 110, 190, 16), coat['b'], coat['d'], coat['l'])


def lion_head(a, at, size=1.0):
    x, y = at
    k = size
    pts = []
    for i in range(18):
        t = 2 * math.pi * i / 18
        r = (78 if i % 2 else 62) * k
        pts.append((x + math.cos(t) * r, y + math.sin(t) * r * 0.9, i % 2))
    a.blob(pts, MANE2['b'], MANE2['d'], MANE2['l'])
    a.blob(ell(x, y + 18 * k, 44 * k, 48 * k, 12), TAWNY['b'], TAWNY['d'], TAWNY['l'])
    for s in (-1, 1):
        a.dot(x + s * 18 * k, y + 20 * k, 5 * k, '#ffd23a', ink=2)
        a.blob([(x + s * 10 * k, y + 54 * k), (x + s * 12 * k, y + 74 * k, 1), (x + s * 16 * k, y + 54 * k)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
    a.blob(ell(x, y + 48 * k, 14 * k, 10 * k), '#3a1a10', '#1a0a04', None, ink=3)


def ram_head(a, at, size=1.0):
    x, y = at
    k = size
    for s in (-1, 1):
        a.tube([(x + s * 20 * k, y - 20 * k), (x + s * 60 * k, y - 40 * k), (x + s * 80 * k, y), (x + s * 56 * k, y + 30 * k), (x + s * 40 * k, y + 10 * k)],
               22 * k, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
    a.blob([(x - 30 * k, y - 20 * k), (x + 30 * k, y - 20 * k), (x + 26 * k, y + 50 * k), (x, y + 80 * k, 1), (x - 26 * k, y + 50 * k)], FUR['b'], FUR['d'], FUR['l'])
    for s in (-1, 1):
        a.dot(x + s * 13 * k, y + 16 * k, 4 * k, '#ffd23a', ink=2)


def manticore(rider=True):
    def draw():
        a = Big(650, 1083)
        cx = 325
        a.shadow(cx, 560, 230, 400)
        lion_body(a, cx, TAWNY, tail_sting=True)
        wings(a, cx, p=pal('#6a3a3a', '#3a1a1a', '#9a6464'))
        a.tube([(cx, 740), (cx, 830)], 100, TAWNY['b'], TAWNY['d'], TAWNY['l'])
        lion_head(a, (cx, 870))
        if rider:
            lord_rider(a, cx, 540)
        return a
    return draw


def chimera():
    a = Big(650, 1083)
    cx = 325
    a.shadow(cx, 560, 230, 400)
    lion_body(a, cx, TAWNY)
    wings(a, cx, p=WING, small=True)
    for sgn in (-1, 1):
        a.tube([(cx + sgn * 30, 740), (cx + sgn * 80, 810), (cx + sgn * 120, 860)], 70, TAWNY['b'], TAWNY['d'], TAWNY['l'], smoothc=True)
    a.tube([(cx, 740), (cx, 830)], 96, TAWNY['b'], TAWNY['d'], TAWNY['l'])
    dragon_head(a, (cx - 124, 870), (-0.35, 1), SCALE, size=0.72, flame=FIRE)
    ram_head(a, (cx + 130, 870), 1.0)
    lion_head(a, (cx, 880), 0.95)
    return a


def gigantic_spawn():
    a = Big(650, 1083)
    cx, cy = 325, 560
    a.shadow(cx, cy, 250, 400)
    for ang_, L, w in ((190, 280, 44), (215, 300, 40), (250, 330, 46), (290, 330, 46), (325, 300, 40), (350, 280, 44),
                       (20, 300, 46), (55, 400, 50), (90, 440, 54), (125, 400, 50), (160, 300, 46)):
        t = math.radians(ang_)
        d = (math.cos(t), math.sin(t)); n = perp(d)
        pts = [(cx + d[0] * 90, cy + d[1] * 90), (cx + d[0] * L * 0.55 + n[0] * 34, cy + d[1] * L * 0.55 + n[1] * 34),
               (cx + d[0] * L * 0.85 - n[0] * 26, cy + d[1] * L * 0.85 - n[1] * 26), (cx + d[0] * L + n[0] * 18, cy + d[1] * L + n[1] * 18)]
        a.tube(pts, w, FLESH['b'], FLESH['d'], FLESH['l'], smoothc=True)
    a.blob([(cx - 170, cy - 120), (cx - 110, cy - 240), (cx, cy - 280), (cx + 120, cy - 230), (cx + 180, cy - 90), (cx + 170, cy + 110),
            (cx + 80, cy + 220), (cx - 70, cy + 230), (cx - 170, cy + 110)], FLESH['b'], FLESH['d'], FLESH['l'])
    for x, y, r in ((cx - 70, cy - 120, 40), (cx + 60, cy - 140, 30), (cx + 80, cy + 30, 36), (cx - 50, cy + 60, 30), (cx, cy - 40, 24)):
        a.blob(ell(x, y, r, r * 0.85), FLESH['l'], FLESH['b'], None, ink=5)
    for x, y in ((cx - 30, cy - 60), (cx + 40, cy - 40), (cx - 90, cy - 10), (cx + 100, cy - 100), (cx + 10, cy - 170)):
        a.dot(x, y, 13, '#fff3b0', ink=4); a.dot(x, y, 6, INK)
    a.blob(ell(cx, cy + 160, 80, 46, 12), '#4a0e18', '#20050a', None)
    for i in range(8):
        x = cx - 63 + i * 18
        a.blob([(x - 7, cy + 130), (x, cy + 162, 1), (x + 7, cy + 130)], BONE['l'], BONE['d'], None, sharp=True, ink=3)
    return a


monster = dragon(1)


# ---------------------------------------------------------------- Dragon Ogre (50x75 mm x 1.3 -> 542 x 812)
def dragon_ogre(kit='hand'):
    def draw():
        a = Big(542, 812)
        cx = 271
        a.shadow(cx, 420, 200, 330)
        a.tube([(cx, 300), (cx + 30, 200), (cx - 20, 110), (cx + 30, 50)], 38, SCALEG['b'], SCALEG['d'], SCALEG['l'], smoothc=True)
        for hip, paw in (((cx - 70, 300), (cx - 120, 236)), ((cx + 70, 300), (cx + 120, 236)), ((cx - 74, 470), (cx - 128, 520)), ((cx + 74, 470), (cx + 128, 520))):
            limb(a, hip, paw, 58, 40, SCALEG)
            a.blob(ell(paw[0], paw[1], 20, 18, 10), SCALEG['d'], '#0e140c', None, ink=4)
        a.blob(ell(cx, 340, 104, 150, 16), SCALEG['b'], SCALEG['d'], SCALEG['l'])
        for y in range(230, 460, 40):
            a.blob([(cx - 9, y), (cx, y - 30, 1), (cx + 9, y)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
        # the upright ogre-like torso at the front
        torso(a, cx, 520, 100, 70, SCALEG)
        aw = (56, 46, 36)
        if kit in ('great', 'halberd'):
            for S_, E, H in (((cx - 82, 510), (cx - 116, 590), (cx - 60, 626)), ((cx + 82, 510), (cx + 120, 584), (cx + 70, 614))):
                arm(a, S_, E, H, SCALEG, SCALEG, SCALEG, w=aw, gaunt=BRASS)
            fist(a, (cx - 60, 626), 25, SCALEG, (0, 1))
            u = unit(V((cx - 60, 626), (cx + 70, 614)))
            if kit == 'great':
                haft(a, add((cx - 60, 626), u, -70), add((cx + 70, 614), u, 110), 17)
                axe_head(a, add((cx + 70, 614), u, 90), u, 1, 1.45)
                axe_head(a, add((cx + 70, 614), u, 90), u, -1, 1.0)
            else:
                haft(a, add((cx - 60, 626), u, -90), add((cx + 70, 614), u, 150), 16)
                axe_head(a, add((cx + 70, 614), u, 126), u, 1, 1.25, beard=1)
                f = T.local(add((cx + 70, 614), u, 150), u, 1)
                a.blob([f(-4, -9), (*f(56, 0), 1), f(-4, 9)], METAL['b'], METAL['d'], METAL['l'])
            fist(a, (cx + 70, 614), 25, SCALEG, (0, 1))
        else:
            n = 2 if kit == 'paired' else 1
            for i, (S_, E, H, side) in enumerate((((cx - 82, 510), (cx - 126, 570), (cx - 112, 630), 1), ((cx + 82, 510), (cx + 126, 570), (cx + 112, 630), -1))):
                arm(a, S_, E, H, SCALEG, SCALEG, SCALEG, w=aw, gaunt=BRASS)
                if i < n:
                    u = unit((-0.12 * side, 1))
                    haft(a, add(H, u, -30), add(H, u, 100), 14)
                    axe_head(a, add(H, u, 84), u, side, 1.05)
                fist(a, H, 25, SCALEG, (0, 1))
        for s in (-1, 1):
            lames(a, (cx + s * 78, 500), s, BRASS, BLACK2, n=2, big=1.1)
        x, y, r = cx, 506, 42
        for s in (-1, 1):
            a.blob([(x + s * r * 0.5, y - r * 0.2), (x + s * r * 1.2, y - r * 1.0), (x + s * r * 1.1, y - r * 1.8, 1),
                    (x + s * r * 0.9, y - r * 1.0), (x + s * r * 0.4, y + r * 0.3)], BONE['b'], BONE['d'], BONE['l'])
        a.blob(ell(x, y + r * 0.5, r * 0.72, r * 0.55, 12), SCALEG['b'], SCALEG['d'], SCALEG['l'])
        a.blob(ell(x, y, r * 0.88, r * 0.82, 14), SCALEG['b'], SCALEG['d'], SCALEG['l'])
        for s in (-1, 1):
            a.dot(x + s * r * 0.33, y + r * 0.5, 4.5, '#ffd23a')
        return a
    return draw


# ---------------------------------------------------------------- Hellcannon (100x150 mm x 1.3 -> 1083 x 1625)
def hellcannon():
    a = Big(1083, 1625)
    cx = 541
    a.shadow(cx, 820, 420, 620)
    # the carriage: two great spiked wheels each side, seen from above as thick bands
    for s in (-1, 1):
        for y in (520, 1020):
            a.blob([(cx + s * 300, y - 150), (cx + s * 400, y - 150), (cx + s * 410, y), (cx + s * 400, y + 150), (cx + s * 300, y + 150), (cx + s * 290, y)],
                   IRON['b'], IRON['d'], IRON['l'])
            for k in range(-3, 4):
                yy = y + k * 42
                a.blob([(cx + s * 404, yy - 10), (cx + s * 446, yy, 1), (cx + s * 404, yy + 10)], METAL['b'], METAL['d'], None, sharp=True, ink=4)
    a.blob([(cx - 300, 360), (cx + 300, 360), (cx + 320, 1180), (cx - 320, 1180)], BLACK2['b'], BLACK2['d'], BLACK2['l'])
    chain(a, [(cx - 290, 420), (cx - 120, 520), (cx + 120, 520), (cx + 290, 420)], METAL, 9)
    chain(a, [(cx - 300, 1120), (cx - 140, 1040), (cx + 140, 1040), (cx + 300, 1120)], METAL, 9)
    # the daemon-engine body: a brass-banded iron mass, the barrel FORWARD (down)
    a.blob(ell(cx, 700, 250, 300, 18), BRASS['b'], BRASS['d'], BRASS['l'])
    a.blob(ell(cx, 690, 210, 260, 18), IRON['b'], IRON['d'], IRON['l'])
    for y in (560, 700, 840):
        a.line([(cx - 200, y), (cx + 200, y)], 14, BRASS['b'])
    a.blob([(cx - 130, 900), (cx + 130, 900), (cx + 150, 1300), (cx + 110, 1420), (cx - 110, 1420), (cx - 150, 1300)], IRON['b'], IRON['d'], IRON['l'])
    for y in (1000, 1160, 1300):
        a.line([(cx - 140, y), (cx + 140, y)], 16, BRASS['b'])
    # the maw at the muzzle: a horned daemon face, fire inside
    for s in (-1, 1):
        a.blob([(cx + s * 100, 1380), (cx + s * 220, 1300), (cx + s * 300, 1180, 1), (cx + s * 200, 1290), (cx + s * 130, 1420)], BONE['b'], BONE['d'], BONE['l'])
    a.blob(ell(cx, 1440, 130, 90, 14), BRASS['b'], BRASS['d'], BRASS['l'])
    a.blob(ell(cx, 1460, 96, 60, 14), '#ff7a1a', '#c0300a', '#ffe08a')
    for i in range(7):
        x = cx - 84 + i * 28
        a.blob([(x - 9, 1406), (x, 1440, 1), (x + 9, 1406)], BONE['l'], BONE['d'], None, sharp=True, ink=3)
    for s in (-1, 1):
        a.blob(ell(cx + s * 70, 1350, 22, 14), '#ffd23a', '#c07a10', '#fff2b0', ink=4)
    # a chained daemon eye on top
    a.blob(ell(cx, 640, 70, 60), '#ffe9a0', '#b08a30', '#fffbe8')
    a.dot(cx, 650, 26, '#c01a10', ink=4); a.dot(cx, 650, 10, INK)
    return a


# ---------------------------------------------------------------- round 3: trolls, chariots, ridden lords
# (the last old Chaos pictures, redrawn: Chaos Trolls, the chariots, characters on a
# Chaos Steed or a Daemonic Mount.)
TROLL = pal('#9aaa7c', '#5a6640', '#cad6aa')
GOREB = pal('#8a7d74', '#4a403a', '#b8aca2')
JUGG = pal('#9a2a22', '#561210', '#d0584a')


def embed(a, other, cx, cy, ocx, ocy, k=1.0, drop_shadow=False):
    """Draw another picture's shapes into this one: its point (ocx, ocy) lands on (cx, cy), scaled k."""
    body = ''.join(other.el)
    if drop_shadow:
        # remove only the ground shadow (the first #9a9a9a ellipse): a goblin's drawing is wrapped in one scaled
        # group, so dropping the first element dropped the whole goblin (2026-10-14)
        import re
        body = re.sub(r'<ellipse [^>]*fill="#9a9a9a"/>', '', body, count=1)
    a.raw(f'<g transform="translate({cx},{cy}) scale({k}) translate({-ocx},{-ocy})">' + body + '</g>')


def fresh(w, h, a):
    b = Big(w, h)
    b.n = a.n + 100000 + len(a.el) * 1000  # its own clipPath ids
    return b


def troll(kit='hand'):
    def draw():
        a = Big(533, 533)
        cx = 266
        a.shadow(cx, 290, 170, 150)
        legs(a, (cx - 46, 360), (cx + 46, 360), TROLL, TROLL, hipL=(cx - 34, 316), hipR=(cx + 34, 316), w=46)
        torso(a, cx, 262, 112, 88, TROLL)
        for x, y, r in ((cx - 50, 230, 12), (cx + 40, 214, 10), (cx + 12, 300, 9), (cx - 70, 290, 8), (cx + 74, 270, 9)):
            a.blob(ell(x, y, r, r * 0.8), TROLL['l'], TROLL['b'], None, ink=3)
        aw = (58, 46, 36)
        if kit == 'great':
            for S_, E, H in (((cx - 92, 250), (cx - 130, 340), (cx - 70, 392)), ((cx + 92, 250), (cx + 132, 330), (cx + 80, 376))):
                arm(a, S_, E, H, TROLL, TROLL, TROLL, w=aw)
            fist(a, (cx - 70, 392), 27, TROLL, (0, 1))
            T.club(a, (cx - 70, 392), unit(V((cx - 70, 392), (cx + 80, 376))), 250, WOOD)
            fist(a, (cx + 80, 376), 27, TROLL, (0, 1))
        else:
            n = 2 if kit == 'paired' else 1
            for i, (S_, E, H, sd) in enumerate((((cx - 92, 250), (cx - 140, 318), (cx - 132, 400), 1), ((cx + 92, 250), (cx + 140, 318), (cx + 132, 400), -1))):
                arm(a, S_, E, H, TROLL, TROLL, TROLL, w=aw)
                if i < n:
                    T.club(a, H, unit((-0.12 * sd, 1)), 120, WOOD)
                fist(a, H, 27, TROLL, (0, 1))
        # the head slung low and FORWARD of the shoulders, the face showing
        x, y, r = cx, 300, 44
        for sd in (-1, 1):
            a.blob([(x + sd * r * 0.7, y), (x + sd * r * 1.5, y - r * 0.3, 1), (x + sd * r * 0.8, y + r * 0.4)], TROLL['b'], TROLL['d'], None, ink=4)
        a.blob(ell(x, y + r * 0.55, r * 0.8, r * 0.55, 12), TROLL['b'], TROLL['d'], TROLL['l'])
        a.blob(ell(x, y, r * 0.85, r * 0.75, 12), TROLL['b'], TROLL['d'], TROLL['l'])
        a.blob(ell(x - 8, y - r * 0.4, r * 0.5, r * 0.3), '#3a3a2a', '#1a1a10', None, ink=3)
        for sd in (-1, 1):
            a.dot(x + sd * r * 0.3, y + r * 0.45, 6, '#ffd23a', ink=2)
            a.blob([(x + sd * r * 0.3, y + r * 0.95), (x + sd * r * 0.25, y + r * 0.62, 1), (x + sd * r * 0.12, y + r * 0.95)], BONE['b'], BONE['d'], None, ink=3)
        return a
    return draw


def chaos_crew(a, at, look, kit='halberd', k=0.8):
    """A Chaos Warrior standing in the car: the infantry drawing, without its own ground shadow."""
    from tow_redraw_woc import figure, Chaos
    f = figure(Chaos(**look), kit, False)()
    f.n = a.n + 200000 + len(a.el) * 1000
    # re-run with unique ids: figure() made its own Art; renumber by drawing again into a fresh counter
    embed(a, f, at[0], at[1], 200, 210, k, drop_shadow=True)


def car(a, cx, top, bot, trim, plate):
    for sd in (-1, 1):  # big wheels each side, seen from above as tall bands, with scythes from the hubs
        x0 = cx + sd * 160
        a.blob([(x0, top + 30), (x0 + sd * 40, top + 30), (x0 + sd * 42, (top + bot) / 2), (x0 + sd * 40, bot - 30), (x0, bot - 30), (x0 - sd * 2, (top + bot) / 2)],
               IRON['b'], IRON['d'], IRON['l'])
        hub = (x0 + sd * 20, (top + bot) / 2)
        a.blob([(hub[0], hub[1] - 14), (hub[0] + sd * 110, hub[1] + 10, 1), (hub[0] + sd * 60, hub[1] + 20), (hub[0], hub[1] + 14)], METAL['b'], METAL['d'], METAL['l'])
        a.blob(ell(hub[0], hub[1], 20, 20), trim['b'], trim['d'], trim['l'])
    a.blob([(cx - 150, top), (cx + 150, top), (cx + 158, bot - 40), (cx + 90, bot), (cx - 90, bot), (cx - 158, bot - 40)], plate['b'], plate['d'], plate['l'])
    a.blob([(cx - 132, top + 18), (cx + 132, top + 18), (cx + 138, bot - 50), (cx + 80, bot - 18), (cx - 80, bot - 18), (cx - 138, bot - 50)], WOOD['b'], WOOD['d'], WOOD['l'], ink=3)
    for x in range(cx - 110, cx + 120, 36):  # floor planks
        a.line([(x, top + 24), (x, bot - 30)], 3, WOOD['d'])
    for x in (cx - 120, cx, cx + 120):
        a.blob([(x - 10, bot - 30), (x, bot + 20, 1), (x + 10, bot - 30)], trim['b'], trim['d'], None, sharp=True, ink=3)


def chariot(kind='chaos'):
    def draw():
        a = Big(650, 1083)
        cx = 325
        a.shadow(cx, 540, 200, 380)
        chosen = kind == 'chosen'
        trim, plate = (GOLD, BLACK2) if chosen else (BRASS, BLACK2)
        look = dict(plate=DSTEEL if chosen else BLACK2, trim=GOLD, helmp=GOLD if chosen else HELM, cloth=RED if chosen else None)
        a.tube([(cx, 420), (cx, 830)], 20, WOOD['b'], WOOD['d'], WOOD['l'])  # the yoke pole forward
        car(a, cx, 150, 470, trim, plate)
        chaos_crew(a, (cx - 66, 320), {**look, 'style': 'bighorns'}, 'halberd')
        chaos_crew(a, (cx + 70, 300), {**look, 'style': 'horns'}, 'hand')
        if kind == 'gorebeast':
            gorebeast(a, cx, 520)
        else:
            for x in (cx - 82, cx + 82):
                h = fresh(400, 800, a)
                horse(h, BLACKH, MANE, cloth=RED if chosen else None, barding=BLACK2, chanfron=BLACK2, eye='#ff3b1f', tail=False)
                embed(a, h, x, 470, 200, 240, 0.8)
        return a
    return draw


def gorebeast(a, cx, top):
    """One huge horned beast: wide body, short thick legs, a bony horned head forward."""
    for hip, paw in (((cx - 110, top + 80), (cx - 160, top + 30)), ((cx + 110, top + 80), (cx + 160, top + 30)),
                     ((cx - 110, top + 300), (cx - 166, top + 360)), ((cx + 110, top + 300), (cx + 166, top + 360))):
        limb(a, hip, paw, 80, 62, GOREB)
        a.blob(ell(paw[0], paw[1], 30, 24, 10), BLACK2['b'], BLACK2['d'], None, ink=4)
    a.blob(ell(cx, top + 200, 160, 200, 16), GOREB['b'], GOREB['d'], GOREB['l'])
    for y in range(top + 40, top + 360, 50):
        a.blob([(cx - 12, y), (cx, y - 36, 1), (cx + 12, y)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    a.blob(ell(cx, top + 390, 96, 86, 14), GOREB['b'], GOREB['d'], GOREB['l'])
    a.blob([(cx - 70, top + 360), (cx + 70, top + 360), (cx + 60, top + 450), (cx, top + 480, 1), (cx - 60, top + 450)], BONE['b'], BONE['d'], BONE['l'])
    a.blob([(cx - 14, top + 440), (cx, top + 520, 1), (cx + 14, top + 440)], BONE['l'], BONE['d'], None)
    for sd in (-1, 1):
        a.blob([(cx + sd * 60, top + 430), (cx + sd * 110, top + 470), (cx + sd * 100, top + 520, 1), (cx + sd * 80, top + 470)], BONE['b'], BONE['d'], None)
        a.dot(cx + sd * 40, top + 410, 7, '#ff3b1f', ink=2)


def lord_steed(daemonic=False):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 430, 96, 250)
        if daemonic:
            # a Juggernaut-like daemon beast: brass-plated red hide, horned bull head, a ring through the nose
            for hip, hoof in (((160, 290), (136, 236)), ((240, 290), (264, 236)), ((160, 520), (140, 586)), ((240, 520), (260, 586))):
                limb(a, hip, hoof, 46, 34, JUGG)
                a.blob(ell(hoof[0], hoof[1], 18, 14, 10), BRASS['b'], BRASS['d'], None, ink=4)
            a.blob(ell(200, 290, 86, 76, 14), JUGG['b'], JUGG['d'], JUGG['l'])
            a.blob(ell(200, 410, 84, 150, 16), JUGG['b'], JUGG['d'], JUGG['l'])
            a.blob(ell(200, 400, 66, 120, 16), BRASS['b'], BRASS['d'], BRASS['l'])
            a.blob(ell(200, 610, 66, 62, 12), JUGG['b'], JUGG['d'], JUGG['l'])
            for sd in (-1, 1):
                a.blob([(200 + sd * 40, 590), (200 + sd * 110, 560), (200 + sd * 130, 500, 1), (200 + sd * 90, 570), (200 + sd * 50, 620)], BONE['b'], BONE['d'], BONE['l'])
                a.dot(200 + sd * 24, 626, 5, '#ffd23a', ink=2)
            a.blob(ell(200, 660, 34, 26), BRASS['b'], BRASS['d'], BRASS['l'])
            a.blob(ell(200, 690, 16, 12), 'none', 'none', None, ink=5)
        else:
            horse(a, BLACKH, MANE, cloth=RED, barding=BLACK2, chanfron=BLACK2, eye='#ff3b1f')
        knight_rider(a, 'hand', 'champion', plate=BLACK2, trim=GOLD, helmp=GOLD, style='bighorns')
        return a
    return draw


# ---------------------------------------------------------------- the list
BIG = {}       # key -> (draw, base_mm, overhang)
KN = (30, 60)
for role in (None, 'champion', 'standard', 'musician'):
    suf = f'-{role}' if role else ''
    BIG['tow-woc-knight' + suf] = (knight('hand', role), KN, 1.6)
    BIG['tow-woc-horseman' + suf] = (horseman('hand', shield=role == 'champion', role=role, hair='dark' if role == 'champion' else 'blond', style='horned' if role == 'champion' else 'braids'), KN, 1.6)
BIG['tow-woc-knight-spear-shield'] = (knight('spear'), KN, 1.6)
for kit, sh in (('hand', 1), ('spear', 0), ('spear', 1), ('great', 0), ('great', 1), ('ranged', 0), ('ranged', 1)):
    k = 'tow-woc-horseman' + ('-shield' if kit == 'hand' else f'-{kit}' + ('-shield' if sh else ''))
    BIG[k] = (horseman(kit, shield=bool(sh)), KN, 1.6)
BIG['tow-woc-hound'] = (hound(), (25, 50), 1.6)
BIG['tow-woc-ogre'] = (ogre('hand'), (40, 40), 1.6)
BIG['tow-woc-ogre-great'] = (ogre('great'), (40, 40), 1.6)
BIG['tow-woc-ogre-paired'] = (ogre('paired'), (40, 40), 1.6)
BIG['tow-woc-daemon-prince'] = (lambda: daemon_prince(), (50, 50), 1.3)
BIG['tow-woc-spawn'] = (lambda: spawn(), (50, 50), 1.3)
BIG['tow-woc-monster'] = (dragon(1), (60, 100), 1.3)
BIG['tow-woc-chaos-dragon'] = (dragon(2), (60, 100), 1.3)                      # Galrauch
BIG['tow-woc-chaos-dragon-rider'] = (dragon(2, rider=True), (60, 100), 1.3)    # a character on a Chaos Dragon
BIG['tow-woc-manticore-rider'] = (manticore(True), (60, 100), 1.3)             # a character on a Manticore
BIG['tow-woc-chimera'] = (lambda: chimera(), (60, 100), 1.3)
BIG['tow-woc-warpfire-dragon'] = (dragon(1, WARPS, pal('#8a6ad6', '#4a2a8a', '#c6b2f6'), flame=WFIRE, wingp=pal('#3a2a6a', '#1a1238', '#6a5aa6')), (60, 100), 1.3)
BIG['tow-woc-gigantic-spawn'] = (lambda: gigantic_spawn(), (60, 100), 1.3)
for kit in ('hand', 'great', 'halberd', 'paired'):
    BIG['tow-woc-dragon-ogre' + ('' if kit == 'hand' else f'-{kit}')] = (dragon_ogre(kit), (50, 75), 1.3)
BIG['tow-woc-hellcannon'] = (lambda: hellcannon(), (100, 150), 1.3)
BIG['tow-woc-troll'] = (troll('hand'), (40, 40), 1.6)
BIG['tow-woc-troll-paired'] = (troll('paired'), (40, 40), 1.6)
BIG['tow-woc-troll-great'] = (troll('great'), (40, 40), 1.6)
BIG['tow-woc-chariot'] = (chariot('chaos'), (60, 100), 1.3)
BIG['tow-woc-chosen-chariot'] = (chariot('chosen'), (60, 100), 1.3)
BIG['tow-woc-gorebeast-chariot'] = (chariot('gorebeast'), (60, 100), 1.3)
BIG['tow-woc-lord-steed'] = (lord_steed(False), (30, 60), 1.6)
BIG['tow-woc-daemonic-mount'] = (lord_steed(True), (30, 60), 1.6)
# the mix: knights' helmets, horsemen's hair
BIGV = {
    'tow-woc-knight': [knight('hand', None, s) for s in ('bighorns', 'wings', 'onehorn')],
    'tow-woc-knight-spear-shield': [knight('spear', None, s) for s in ('bighorns', 'wings', 'onehorn')],
}
for k, (fn, b, o) in list(BIG.items()):
    if k.startswith('tow-woc-horseman') and not k.endswith(('-champion', '-standard', '-musician')):
        kit = 'hand' if k in ('tow-woc-horseman', 'tow-woc-horseman-shield') else k.split('-')[3]
        sh = k.endswith('-shield')
        BIGV[k] = [horseman(kit, shield=sh, hair=h, style=s) for h, s in (('dark', 'horned'), ('red', 'topknot'), ('blond', 'horned'))]
