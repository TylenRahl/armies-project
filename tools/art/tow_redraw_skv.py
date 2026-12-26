# RATMEN, the gaps (Armies Project 9th edition) as TOKENS, prefix skv. Draws what tow_redraw_sk_token.py (prefix sk)
# left as borrowed stand-ins: the Rat Daemon, Night Clan Sorcerers, Master Moulders, Wolf Rats, the Night Clan Triad, the Brood Horror and
# Brood Terror, the Ratling Hexblaster and the named characters (Horned Prophet, Hulking Bodyguard and Hulking Bodyguard Mk II, Head Hunter,
# Foul Blade Chief, Spiked Tail Chief, Craven Chief, Rat Daemon King, Machine Seer, Master Night Assassin, Iron Assassin, Unclean Moulder the
# Unclean, Beast Moulder, Rat Ogre Champion, Plague Lord on Pox, Plague Prophet, Blood Plague, Chief Warlock, Master Caster).
# Same rat-man figure and palettes as sk (imported from it). Every key is tow-skv-<entry id>.
#
#   python3 tools/art/tow_redraw_skv.py svg ; tools/art/token-svg/shot.sh tools/art/token-skv <h>
#   python3 tools/art/tow_redraw_skv.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-skv-big <h>
#   python3 tools/art/tow_redraw.py write skv
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, local, limb, fist, legs, torso, haft, sword, axe_head,
                           INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, BONE, IRON, RUST)
from tow_token_svg4 import belt, skull, RH, LH
from tow_token_lib import Sheet
from tow_humans import BLACKC, limb3, both_front
from tow_woc_big import Big, embed, fresh
from tow_redraw_emp import figure
import tow_redraw_sk_token as SK
from tow_redraw_sk_token import Rat, FURS, PINK, WARP, ROBE

SHEET = Sheet(os.path.join(HERE, 'token-skv'))
BIGS = Sheet(os.path.join(HERE, 'token-skv-big'))
PX = 10

BROWN, GREY, DARK, WHITE = FURS
NIGHT CLAN = pal('#2c2c36', '#121218', '#55556a')
ESHINR = pal('#8a1e1e', '#4a0a0a', '#c04a4a')
SEERR = pal('#6a2238', '#360c1a', '#a0526a')
MOULD = pal('#7a3e2a', '#40180e', '#ac6e56')
YELLOWR = pal('#b8a040', '#6e5e18', '#e0cc70')
REDG = pal('#9a1c1c', '#520a0a', '#d0504a')
WARPARM = pal('#34503a', '#14261a', '#62906a')
PALE = pal('#c8b8a8', '#867464', '#f0e2d4')
FLESH = pal('#c89088', '#80504a', '#f0c0b8')
POX = pal('#7c8256', '#464a28', '#aab07e')
CHAIN = pal('#5a5e66', '#2a2c32', '#9aa0aa')
SMOKE = pal('#9ad85a', '#4a8a20', '#d8ffa8')
YSMOKE = pal('#d8d060', '#8a8420', '#fff8b0')
LIGHT = '#d8ffb0'


def swap(mod, **kw):
    """with swap(SK, PINK=...): run a drawing with some of a module's colours swapped."""
    class _S:
        def __enter__(self):
            self.old = {k: getattr(mod, k) for k in kw}
            for k, v in kw.items():
                setattr(mod, k, v)

        def __exit__(self, *e):
            for k, v in self.old.items():
                setattr(mod, k, v)
    return _S()


# ================================================================ the figure, with more tails and headgear
class Skv(Rat):
    """tail: plain | blade (a tail weapon) | spines (Spiked Tail Chief) | sores.
    hat (drawn over Rat's helm): skull | mask | goggles | eye | bighorns | crest | iron | band | cowl | crown."""
    def __init__(self, i=0, cloth=RUST, plate=None, helm='rust', robe=False, fur=None, tail='plain', hat=None, cloak=None):
        super().__init__(i, cloth, plate, helm, robe, fur)
        self.tailk, self.hat2, self.cloak = tail, hat, cloak

    def tail(self, a):
        if self.tailk == 'plain':
            a.tube([(200, 214), (230, 140), (200, 80), (226, 34)], 12, PINK['b'], PINK['d'], PINK['l'], smoothc=True)
            return
        if self.tailk == 'spines':   # (2026-11-27, rdb run) four separate pairs of spines standing straight out of the tail
            # with gaps between them, drawn UNDER the tail so each grows out of it (the old overlapping pairs read as a braid)
            sp = [(200, 214), (232, 166), (270, 132), (306, 102), (330, 62), (340, 36)]
            for i in (1, 2, 3, 4):
                (x0, y0), (x1, y1) = sp[i - 1], sp[i + 1]
                d = unit((x1 - x0, y1 - y0)); n = perp(d)
                x, y = sp[i]
                for s in (-1, 1):
                    tip = (x + n[0] * s * 54 - d[0] * 12, y + n[1] * s * 54 - d[1] * 12)
                    a.blob([(x - d[0] * 10, y - d[1] * 10), (*tip, 1), (x + d[0] * 10, y + d[1] * 10)], BONE['l'], BONE['d'], None, sharp=True, ink=3)
            a.tube(sp, 15, PINK['d'], '#3a1a1a', PINK['b'], smoothc=True)
            a.blob([(332, 50), (350, 14, 1), (346, 46)], BONE['b'], BONE['d'], BONE['l'], sharp=True, ink=3)
            return
        path = [(200, 214), (240, 156), (292, 122), (318, 70)]
        a.tube(path, 12, PINK['b'], PINK['d'], PINK['l'], smoothc=True)
        if self.tailk == 'blade':   # a curved blade strapped to the tail tip
            a.tube([(306, 92), (320, 66)], 14, LEATH['b'], LEATH['d'])
            a.blob([(310, 76), (340, 54), (352, 34, 1), (330, 46), (318, 64)], METAL['b'], METAL['d'], METAL['l'], shade=0.6)

    def body(self, a):
        self.tail(a)
        if not self.nolegs and not self.robe:
            legs(a, (180, 266), (220, 266), self.fur, self.fur, hipL=(186, 236), hipR=(214, 236), w=24)
        if self.robe:
            a.blob([(140, 200), (260, 200), (270, 286), (200, 300), (130, 286)], self.main['b'], self.main['d'], self.main['l'])
        torso(a, 200, 212, 60, 50, self.main)
        if self.plate:
            a.blob([(156, 198), (244, 198), (236, 246), (200, 256, 1), (164, 246)], self.plate['b'], self.plate['d'], self.plate['l'])
        belt(a, 248, 54, LEATH, RUST)

    def top(self, a):
        super().top(a)
        x, y, r = 200, 190, 28
        h = self.hat2
        if h == 'skull':   # Craven Chief's lucky skullhelm: a bone skull cap, eye holes forward
            a.blob(ell(x, y - 2, r * 0.82, r * 0.74, 12), BONE['b'], BONE['d'], BONE['l'])
            for s in (-1, 1):
                a.dot(x + s * 9, y + 8, 5, INK)
                a.blob([(x + s * 14, y - 12), (x + s * 34, y - 26, 1), (x + s * 20, y - 4)], BONE['b'], BONE['d'], None, ink=3)
            a.line([(x - 6, y + 17), (x + 6, y + 17)], 3, INK)
        elif h == 'mask':   # an Night Clan wrap over the head and snout, eyes left bare
            a.blob([(x - r, y + r * 0.3), (x - r * 0.9, y - r * 0.5), (x, y - r * 1.0), (x + r * 0.9, y - r * 0.5), (x + r, y + r * 0.3), (x, y + r * 0.1)],
                   self.main['b'], self.main['d'], self.main['l'])
            a.blob([(x - 14, y + 18), (x + 14, y + 18), (x + 8, y + 34), (x - 8, y + 34)], self.main['d'], INK, None, ink=3)
            for s in (-1, 1):
                a.dot(x + s * 9, y + 13, 3.5, '#ff3b1f')
        elif h == 'goggles':
            for s in (-1, 1):
                a.dot(x + s * 10, y + 12, 8, BRASS['b'], ink=3)
                a.dot(x + s * 10, y + 12, 4.5, WARP['l'])
            a.line([(x - 18, y + 8), (x - 26, y - 4)], 3, LEATH['d']); a.line([(x + 18, y + 8), (x + 26, y - 4)], 3, LEATH['d'])
        elif h == 'eye':   # Master Caster's Eye of Skraw: a great brass-rimmed green lens over one eye
            a.dot(x + 10, y + 12, 13, BRASS['b'], ink=4)
            a.dot(x + 10, y + 12, 8, WARP['b'], ink=2)
            a.dot(x + 8, y + 10, 3, '#ffffff')
            a.tube([(x + 20, y + 4), (x + 30, y - 16), (x + 22, y - 34)], 5, IRON['b'], IRON['d'])
        elif h == 'bighorns':   # great curling horns: a Grey Seer of note
            for s in (-1, 1):
                a.tube([(x + s * r * 0.3, y - r * 0.4), (x + s * r * 1.0, y - r * 1.1), (x + s * r * 1.7, y - r * 0.7), (x + s * r * 1.75, y + r * 0.1),
                        (x + s * r * 1.3, y + r * 0.4)], 15, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
        elif h == 'crest':   # Head Hunter's helm with a red horsehair crest down the back
            a.tube([(x, y - r * 0.5), (x + 4, y - r * 1.4), (x - 4, y - r * 2.1)], 12, REDG['b'], REDG['d'], REDG['l'], smoothc=True)
            for s in (-1, 1):
                a.blob([(x + s * r * 0.4, y - r * 0.3), (x + s * r * 0.9, y - r * 1.0, 1), (x + s * r * 0.7, y - r * 0.2)], METAL['b'], METAL['d'], None, ink=3)
        elif h == 'iron':   # Chief Warlock's iron mask, green eye slits
            a.blob(ell(x, y + 4, r * 0.78, r * 0.7, 12), IRON['b'], IRON['d'], IRON['l'])
            a.blob([(x - 12, y + 16), (x + 12, y + 16), (x + 6, y + 36), (x - 6, y + 36)], IRON['b'], IRON['d'], IRON['l'], ink=3)
            for s in (-1, 1):
                a.line([(x + s * 5, y + 10), (x + s * 15, y + 8)], 4, WARP['l'])
            for dx in (-12, 0, 12):
                a.dot(x + dx, y - 10, 2.5, IRON['l'])
        elif h == 'band':   # a moulder's leather headband and a stitched scar
            a.line([(x - r * 0.7, y - 2), (x + r * 0.7, y - 2)], 6, LEATH['d'])
            a.line([(x - 10, y - 14), (x + 6, y + 6)], 2.5, INK)
            for t in (0.2, 0.5, 0.8):
                q = (x - 10 + 16 * t, y - 14 + 20 * t)
                a.line([(q[0] - 4, q[1] + 3), (q[0] + 4, q[1] - 3)], 2, INK)
        elif h == 'cowl':   # a plague lord's tattered hood with horns through it
            for s in (-1, 1):
                a.tube([(x + s * r * 0.4, y - r * 0.4), (x + s * r * 0.9, y - r * 1.3), (x + s * r * 0.6, y - r * 1.8)], 11, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
            for s in (-1, 1):
                a.blob([(x + s * r * 0.95, y + r * 0.3), (x + s * r * 1.15, y + r * 0.9, 1), (x + s * r * 0.7, y + r * 0.45)], self.main['b'], self.main['d'], None, ink=3)
        elif h == 'crown':   # a spiked iron crown
            for i in range(5):
                t = math.radians(200 + i * 35)
                bx, by = x + math.cos(t) * r * 0.6, y - 4 + math.sin(t) * r * 0.5
                a.blob([(bx - 5, by), (*add((bx, by), unit((math.cos(t), math.sin(t))), 16), 1), (bx + 5, by)], IRON['b'], IRON['d'], None, sharp=True, ink=3)
            a.blob(ell(x, y - 4, r * 0.62, r * 0.5, 12), IRON['b'], IRON['d'], IRON['l'], ink=4)


def pic(B, act, back=None, pack=None, after=None):
    """One figure: the cloak and anything on its back, the body, the arms (act), the head, then anything over it."""
    def draw():
        a = Art(); a.shadow()
        B.back(a)
        if back:
            back(a)
        B.body(a)
        if pack:
            pack(a)
        act(a, B)
        B.top(a)
        if after:
            after(a)
        return a
    return draw


# ---------------------------------------------------------------- arms and weapons (figure frame, 400 px, facing down)
SR, SL = (134, 194), (266, 194)   # the image-left and image-right shoulders


def arm_to(a, B, side, H, E=None, gaunt=True):
    S_ = SR if side < 0 else SL
    E = E or ((96, 238) if side < 0 else (304, 238))
    limb3(a, B, S_, E, H, gaunt)


def blade(a, B, side, H, d, L=96, p=METAL, curved=0.0, w=8, E=None, drip=None):
    arm_to(a, B, side, H, E)
    sword(a, H, unit(d), L, p, curved=curved, guard=BRASS, w=w)
    if drip:
        f = local(H, unit(d), 1)
        for t in (0.45, 0.7, 0.95):
            a.dot(*f(L * t, 12), 4, drip, ink=2)
    fist(a, H, B.fr, B.hand, (0, 1))


def claws(a, B, side, H, d, L=60, p=METAL):
    """Night Clan fighting claws: three long blades from the fist."""
    arm_to(a, B, side, H)
    u = unit(d); n = perp(u)
    for k in (-1, 0, 1):
        b0 = add(H, n, k * 9)
        tip = add(add(b0, u, L - abs(k) * 10), n, k * 10)
        a.blob([add(b0, n, -4), (*tip, 1), add(b0, n, 4)], p['b'], p['d'], p['l'], sharp=True, ink=3)
    a.blob(ell(H[0], H[1], B.fr + 4, B.fr, 10), IRON['b'], IRON['d'], IRON['l'], ink=4)


def whip(a, B, side, H, glow=None):
    """A whip held low, the lash curling out forward and to the side."""
    arm_to(a, B, side, H)
    s = -1 if side < 0 else 1
    a.tube([H, (H[0] + s * 4, H[1] + 22)], 10, WOOD['b'], WOOD['d'], WOOD['l'])
    pts = [(H[0] + s * 4, H[1] + 22), (H[0] + s * 30, H[1] + 60), (H[0] + s * 10, H[1] + 92), (H[0] - s * 30, H[1] + 88), (H[0] - s * 40, H[1] + 60)]
    a.line(pts, 9, INK, smoothc=True)
    a.line(pts, 5, LEATH['b'], smoothc=True)
    if glow:
        a.dot(*pts[-1], 7, glow, ink=3)
    fist(a, H, B.fr, B.hand, (0, 1))


def catcher_end(a, P, u, p=IRON):
    """The things-catcher's head: a spiked iron fork closing on its prey."""
    n = perp(u)
    for s in (-1, 1):
        a.tube([add(P, n, s * 6), add(add(P, u, 22), n, s * 26), add(add(P, u, 54), n, s * 22), add(add(P, u, 64), n, s * 6)], 7, p['b'], p['d'], p['l'], smoothc=True)
        for t in (22, 44):
            q = add(add(P, u, t), n, s * 25)
            a.blob([add(q, u, -4), (*add(q, n, -s * 13), 1), add(q, u, 4)], METAL['b'], METAL['d'], None, sharp=True, ink=2)


def catcher_front(a, B):
    """The things-catcher held in both hands, the fork out past the left hand."""
    def w():
        u = unit(V(RH, LH))
        A = add(RH, u, -60); E = add(LH, u, 70)
        haft(a, A, E, 11, WOOD)
        catcher_end(a, E, unit((u[0] * 0.6, 0.8)))
    both_front(a, B, w)


def catcher_one(a, B, side, H):
    """The things-catcher held one-handed, pointing forward like a spear."""
    arm_to(a, B, side, H, E=((96, 214) if side < 0 else (304, 214)))
    u = unit((-0.06 if side < 0 else 0.06, 1))
    haft(a, add(H, u, -120), add(H, u, 96), 10, WOOD)
    catcher_end(a, add(H, u, 96), u)
    fist(a, H, B.fr, B.hand, (0, 1))


def pistol(a, B, side, H, d=(0.1, 1)):
    arm_to(a, B, side, H)
    u = unit(d)
    a.tube([add(H, u, -6), add(H, u, 46)], 10, BRASS['b'], BRASS['d'], BRASS['l'])
    a.blob(ell(*add(H, u, 30), 9, 7), WARP['b'], WARP['d'], None, ink=3)   # the hexstone chamber
    a.blob(ell(*add(H, u, -10), 9, 7), WOOD['b'], WOOD['d'], None, ink=3)
    fist(a, H, B.fr, B.hand, (0, 1))


def warp_flame(a, x, y, k=1.0, p=SMOKE):
    """A ball of green warp-fire in an open paw."""
    a.blob([(x - 18 * k, y + 6 * k), (x - 10 * k, y - 22 * k), (x - 2 * k, y - 8 * k), (x + 4 * k, y - 30 * k), (x + 12 * k, y - 6 * k), (x + 20 * k, y - 18 * k), (x + 18 * k, y + 8 * k), (x, y + 18 * k)],
           p['b'], p['d'], p['l'], ink=4)
    a.dot(x, y + 2 * k, 6 * k, '#ffffff')


def open_paw(a, B, side, H, flame=SMOKE, k=1.0):
    arm_to(a, B, side, H)
    warp_flame(a, H[0], H[1] + 14, k, flame)
    fist(a, H, B.fr, B.hand, (0, -1))


def staff(a, B, side, H, top, foot, head=None):
    arm_to(a, B, side, H)
    haft(a, top, foot, 10, WOOD)
    if head:
        head(foot)
    fist(a, H, B.fr, B.hand, (0, 1))


def smoke(a, pts, p=SMOKE, r=20):
    for i, (x, y) in enumerate(pts):
        a.blob(ell(x, y, r - i * 2, (r - i * 2) * 0.82), p['b'], p['d'], p['l'], ink=0)


def star4(a, x, y, r=9, p=METAL):
    a.blob([(x, y - r, 1), (x + r * 0.3, y - r * 0.3), (x + r, y, 1), (x + r * 0.3, y + r * 0.3), (x, y + r, 1), (x - r * 0.3, y + r * 0.3), (x - r, y, 1), (x - r * 0.3, y - r * 0.3)],
           p['b'], p['d'], None, sharp=True, ink=2.5)


def flies(a, n=6, ph=0, cx=200, cy=200, rx=150, ry=140):
    for i in range(n):
        t = math.radians(i * 360 / n + ph)
        a.dot(cx + math.cos(t) * rx, cy + math.sin(t) * ry, 3, INK)


def sash(a, p):
    a.line([(160, 176), (236, 248)], 12, p['d'])
    a.line([(160, 176), (236, 248)], 7, p['b'])


# ================================================================ on foot, 25 x 25
def sorcerer(lord=False):
    """Night Clan Sorcerer: a black-robed, hooded rat with a curved knife and green warp-fire in one paw. The Lord has a crescent-bladed
    staff, a red-lined cowl with a gold trim and a smoky aura."""
    B = Skv(1 if lord else 2, cloth=NIGHT CLAN, helm='hood', robe=True, cloak=(ESHINR if lord else None))

    def act(a, B):
        if lord:
            def head(P):   # the crescent blade at the staff's foot
                a.blob([(P[0] - 30, P[1] - 4), (P[0], P[1] + 6), (P[0] + 30, P[1] - 4), (P[0] + 36, P[1] + 22, 1), (P[0], P[1] + 26), (P[0] - 36, P[1] + 22, 1)],
                       METAL['b'], METAL['d'], METAL['l'], shade=0.6)
                a.dot(P[0], P[1] + 6, 8, WARP['b'], ink=3)
            staff(a, B, -1, (92, 272), (98, 130), (80, 330), head)
            open_paw(a, B, 1, (290, 270), k=1.25)
        else:
            blade(a, B, -1, (104, 280), (-0.2, 1), 70, curved=0.5)
            open_paw(a, B, 1, (288, 272))

    def after(a):
        if lord:
            a.line([(176, 168), (224, 168)], 5, GOLD['b'])
            smoke(a, [(90, 150), (70, 120), (60, 86)], pal('#7a8a6a', '#3a4a30', '#aabba0'), 16)
            smoke(a, [(320, 150), (340, 118)], pal('#7a8a6a', '#3a4a30', '#aabba0'), 14)
    return pic(B, act, after=after)


def master_moulder(mutator=False):
    """Master Moulder: leather apron, a headband, a whip in one paw and a cleaver in the other. The Master Mutator wears light
    armour and a hexstone collar and carries a things-catcher in both hands."""
    if mutator:
        B = Skv(0, cloth=MOULD, plate=RUST, helm='none', hat='band', tail='blade')

        def act(a, B):
            catcher_front(a, B)

        def after(a):
            for x in (184, 200, 216):
                a.dot(x, 214, 5, WARP['b'], ink=2)
        return pic(B, act, after=after)
    B = Skv(1, cloth=MOULD, helm='none', hat='band')

    def act(a, B):
        arm_to(a, B, -1, (102, 282))
        from tow_token_svg import cleaver
        cleaver(a, (102, 282), unit((-0.15, 1)), 1, 74, METAL)
        fist(a, (102, 282), B.fr, B.hand, (0, 1))
        whip(a, B, 1, (286, 272))

    def pack(a):   # the leather apron over the belly
        a.blob([(170, 220), (230, 220), (238, 290), (200, 298, 1), (162, 290)], LEATH['b'], LEATH['d'], LEATH['l'], ink=4)
        a.line([(170, 222), (150, 186)], 4, LEATH['d']); a.line([(230, 222), (250, 186)], 4, LEATH['d'])
    return pic(B, act, pack=pack)


def night-clan_triad(look=0):
    """An Night Clan Triad adept: black wraps and mask, a red sash hung with throwing stars, two curved blades held low."""
    B = Skv([2, 1, 0][look], cloth=NIGHT CLAN, helm='none', hat='mask', tail=['plain', 'blade', 'plain'][look])

    def act(a, B):
        if look == 2:   # this one has a star ready to throw
            blade(a, B, -1, (104, 280), (-0.25, 1), 66, curved=0.5)
            arm_to(a, B, 1, (300, 226), E=(316, 206))
            star4(a, 310, 248, 12)
            fist(a, (300, 226), B.fr, B.hand, (0, 1))
        else:
            for side, H, d in ((-1, (106, 282), (-0.25, 1)), (1, (294, 282), (0.25, 1))):
                blade(a, B, side, H, d, 66, curved=0.5)

    def pack(a):
        sash(a, ESHINR)
        for x, y in ((172, 202), (196, 224), (220, 244)):
            star4(a, x, y, 8)
    return pic(B, act, pack=pack)


def horned prophet():
    """Grey Seer Horned Prophet: white fur, great curling horns, deep red robes, the Staff of the Horned One (a horned rat skull with a
    hexstone in its jaws), the gold Amulet of the Horned One, a chunk of hexstone in his other paw."""
    B = Skv(3, cloth=SEERR, helm='none', robe=True, hat='bighorns', fur=WHITE)

    def act(a, B):
        def head(P):
            x, y = P
            for s in (-1, 1):
                a.tube([(x + s * 6, y - 6), (x + s * 26, y - 2), (x + s * 30, y + 16), (x + s * 18, y + 22)], 8, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
            a.blob([(x - 12, y - 10), (x + 12, y - 10), (x + 6, y + 24), (x, y + 30, 1), (x - 6, y + 24)], BONE['b'], BONE['d'], BONE['l'])
            a.dot(x, y + 18, 7, WARP['b'], ink=3)
            for s in (-1, 1):
                a.dot(x + s * 5, y + 2, 2.5, INK)
        staff(a, B, -1, (90, 268), (96, 120), (80, 320), head)
        arm_to(a, B, 1, (286, 268))
        a.blob([(276, 282), (292, 276), (302, 292), (288, 304)], WARP['b'], WARP['d'], WARP['l'], ink=4)
        fist(a, (286, 268), B.fr, B.hand, (0, 1))

    def pack(a):
        a.line([(170, 200), (230, 200)], 6, GOLD['b'])
        a.blob(ell(200, 240, 13, 12), GOLD['b'], GOLD['d'], GOLD['l'], ink=4)
        a.dot(200, 240, 5, RED['b'])
    return pic(B, act, pack=pack)


def head hunter():
    """Head Hunter: Hexstone Armour (green-black plate with glowing seams), the Dwarf-Gouger (a long pick) and a sword, his
    trophy rack of heads (dwarfs, a goblin) on poles over his back, a red crest."""
    B = Skv(2, cloth=REDG, plate=WARPARM, helm='rust', hat='crest')
    B.gaunt = WARPARM

    def back(a):   # the trophy rack, behind
        for x0, x1, top in ((188, 150, 50), (212, 252, 46), (200, 200, 36)):
            a.tube([(x0, 200), (x1, top)], 8, WOOD['b'], WOOD['d'], WOOD['l'])
        a.tube([(140, 92), (260, 88)], 8, WOOD['b'], WOOD['d'])
        for (x, y, kind) in ((150, 62, 'dwarf'), (252, 58, 'dwarf'), (200, 50, 'gob')):
            if kind == 'dwarf':
                a.blob([(x - 14, y + 4), (x + 14, y + 4), (x + 10, y + 30), (x, y + 38, 1), (x - 10, y + 30)], pal('#c0702a', '#7a3e10', '#e8a050')['b'], '#7a3e10', '#e8a050', ink=3)
                skull(a, x, y, 15, pal('#d8b090', '#9a6e50', '#f4d4b8'))
            else:
                skull(a, x, y, 14, pal('#7aa043', '#4a6824', '#b0d36c'))
                for s in (-1, 1):
                    a.blob([(x + s * 10, y - 2), (x + s * 26, y - 10, 1), (x + s * 12, y + 6)], '#7aa043', '#4a6824', None, ink=2)

    def act(a, B):
        # the Dwarf-Gouger: a long spike on a haft
        arm_to(a, B, -1, (102, 282))
        u = unit((-0.12, 1))
        haft(a, add((102, 282), u, -30), add((102, 282), u, 70), 10, WOOD)
        P = add((102, 282), u, 70)
        a.blob([add(P, (1, 0), -12), (*add(P, u, 34), 1), add(P, (1, 0), 12)], WARP['b'], WARP['d'], WARP['l'], ink=3)
        a.blob([add(P, (0, -1), 8), (*add(P, (-1, 0.1), 30), 1), add(P, (0, 1), 8)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
        fist(a, (102, 282), B.fr, B.hand, (0, 1))
        blade(a, B, 1, (294, 280), (0.2, 1), 84)

    def pack(a):
        for pts in (((164, 210), (190, 230)), ((236, 210), (212, 232)), ((200, 238), (200, 252))):
            a.line(pts, 3, WARP['l'])
    return pic(B, act, back=back, pack=pack)


def spiked tail chief():
    """Spiked Tail Chief: medium armour, the Blade of Corruption (two black blades dripping green), and his tail of bony spines."""
    B = Skv(1, cloth=BLACKC, plate=IRON, helm='rust', tail='spines')
    DKB = pal('#3a3a40', '#18181c', '#7a8a6a')

    def act(a, B):
        blade(a, B, -1, (104, 282), (-0.25, 1), 90, DKB, drip=WARP['b'])
        blade(a, B, 1, (296, 282), (0.25, 1), 90, DKB, drip=WARP['b'])
    return pic(B, act)


def craven chief():
    """Craven Chief: his lucky skullhelm, light armour, a sword and an axe, a blade strapped to his tail, black fur with
    mangy pale patches."""
    B = Skv(2, cloth=pal('#4a4a3a', '#24241a', '#7a7a60'), plate=RUST, helm='none', hat='skull', tail='blade')

    def act(a, B):
        blade(a, B, -1, (104, 282), (-0.2, 1), 82, curved=0.3)
        arm_to(a, B, 1, (292, 280))
        u = unit((0.2, 1))
        haft(a, add((292, 280), u, -20), add((292, 280), u, 66), 10)
        axe_head(a, add((292, 280), u, 54), u, -1, 0.75)
        fist(a, (292, 280), B.fr, B.hand, (0, 1))

    def pack(a):
        for x, y in ((174, 214), (226, 224)):
            a.blob(ell(x, y, 8, 6), PALE['b'], PALE['d'], None, ink=2)
    return pic(B, act, pack=pack)


def master night assassin():
    """Master Night Assassin: the black Cloak of Shadows spread wide, a wrapped mask, the three Weeping Blades (two in his paws, one
    on his tail) dripping green venom, hexstone stars at his belt."""
    B = Skv(2, cloth=NIGHT CLAN, helm='none', hat='mask', tail='blade', cloak=pal('#1e1e26', '#0a0a10', '#3a3a4a'))
    VEN = pal('#5a7a4a', '#2a3a1e', '#a8d080')

    def act(a, B):
        blade(a, B, -1, (100, 284), (-0.3, 1), 96, VEN, curved=0.2, drip=WARP['l'])
        blade(a, B, 1, (300, 284), (0.3, 1), 96, VEN, curved=0.2, drip=WARP['l'])

    def back(a):   # the cloak flares out past the shoulders
        a.blob([(110, 170), (200, 150), (290, 170), (330, 270, 1), (270, 236), (200, 262, 1), (130, 236), (70, 270, 1)], '#1e1e26', '#0a0a10', '#3a3a4a', ink=6)

    def pack(a):
        for x in (176, 200, 224):
            star4(a, x, 250, 9, WARP)
    return pic(B, act, back=back, pack=pack)


def iron assassin():
    """Iron Assassin: Night Clan fighting claws on both paws (three long blades each), light armour, a red scarf, a black mask."""
    B = Skv(1, cloth=NIGHT CLAN, plate=RUST, helm='none', hat='mask')
    B.main = NIGHT CLAN

    def act(a, B):
        claws(a, B, -1, (106, 280), (-0.2, 1), 74)
        claws(a, B, 1, (294, 280), (0.2, 1), 74)

    def after(a):
        a.blob(ell(200, 206, 26, 10), ESHINR['b'], ESHINR['d'], None, ink=3)
    return pic(B, act, after=after)


def unclean moulder():
    """Unclean Moulder: three arms (a great mutant arm grafted on), the Creature-killer things-catcher and the Whip of Domination,
    a stitched scar, a moulder's leather harness."""
    B = Skv(0, cloth=MOULD, helm='none', hat='band')
    B.aw, B.fr = (36, 30, 24), 16

    def act(a, B):
        catcher_one(a, B, -1, (96, 196))
        whip(a, B, 1, (290, 280))
        # the third arm: a big grey mutant arm reaching forward from the right shoulder blade, claws out
        G = GREY
        limb(a, (236, 178), (300, 200), 34, 30, G)
        limb(a, (300, 200), (330, 252), 30, 26, G)
        for k in (-1, 0, 1):
            a.blob([(330 + k * 10 - 5, 258), (*(338 + k * 16, 300), 1), (330 + k * 10 + 5, 258)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
        a.blob(ell(330, 256, 18, 16), G['b'], G['d'], G['l'])
        for t in (0.3, 0.6):
            a.line([(236 + 64 * t - 4, 178 + 22 * t + 8), (236 + 64 * t + 4, 178 + 22 * t - 8)], 2.5, INK)

    def pack(a):
        a.line([(160, 180), (240, 250)], 8, LEATH['d']); a.line([(240, 180), (160, 250)], 8, LEATH['d'])
    return pic(B, act, pack=pack)


def beast moulder():
    """Beast Moulder: a packmaster in light armour with the Warp-lash (a whip tipped with hexstone) and a rat hound
    straining at his side."""
    B = Skv(0, cloth=MOULD, plate=RUST, helm='rust')

    def back(a):   # the rat hound, at his left, head forward
        x, y = 318, 200
        a.tube([(x, y - 30), (x - 10, y - 80), (x + 10, y - 120)], 7, PINK['b'], PINK['d'], smoothc=True)
        for hip, paw in (((x - 16, y - 10), (x - 34, y - 34)), ((x + 16, y - 10), (x + 34, y - 34)), ((x - 16, y + 46), (x - 32, y + 70)), ((x + 16, y + 46), (x + 34, y + 70))):
            limb(a, hip, paw, 14, 10, DARK)
        a.blob(ell(x, y + 18, 26, 48), DARK['b'], DARK['d'], DARK['l'])
        a.blob([(x - 14, y + 58), (x + 14, y + 58), (x + 6, y + 100), (x, y + 108, 1), (x - 6, y + 100)], DARK['b'], DARK['d'], DARK['l'])
        for s in (-1, 1):
            a.blob(ell(x + s * 14, y + 56, 8, 7), DARK['b'], DARK['d'], None, ink=3)
            a.dot(x + s * 6, y + 78, 3, '#ff3b1f')
        a.tube([(x, y + 50), (290, 268)], 4, LEATH['b'], LEATH['d'])   # the leash

    def act(a, B):
        arm_to(a, B, 1, (290, 268))
        fist(a, (290, 268), B.fr, B.hand, (0, 1))
        whip(a, B, -1, (104, 280), glow=WARP['b'])
    return pic(B, act, back=back)


def plague prophet():
    """Plague Prophet: a rotting plague lord in tattered green robes and a horned cowl, the Rod of Corruption (a censer on a rod) and
    the Liber Bubonicus open in his other paw, flies about him."""
    B = Skv(1, cloth=pal('#5a6a3a', '#2e3a1a', '#8a9a6a'), helm='hood', robe=True, hat='cowl', fur=POX)

    def act(a, B):
        arm_to(a, B, -1, (100, 270))
        haft(a, (106, 236), (86, 330), 9, IRON)
        a.blob(ell(84, 342, 14, 14), BRASS['b'], BRASS['d'], BRASS['l'], ink=4)
        for i in range(4):
            a.blob([(84 - 2, 344), (84 + (-12, 12, -8, 8)[i] * 1.4, 344 + (-8, -6, 12, 14)[i] * 1.4, 1), (84 + 2, 344)], METAL['b'], METAL['d'], None, sharp=True, ink=2)
        smoke(a, [(70, 330), (56, 300), (50, 268)], SMOKE, 14)
        fist(a, (100, 270), B.fr, B.hand, (0, 1))
        arm_to(a, B, 1, (290, 274))
        # the book, open, held up in front
        a.blob([(256, 280), (290, 272), (292, 320), (258, 326)], PALE['l'], PALE['d'], None, sharp=True, ink=4)
        a.blob([(290, 272), (324, 280), (322, 326), (292, 320)], PALE['l'], PALE['d'], None, sharp=True, ink=4)
        for y in (286, 296, 306):
            a.line([(264, y), (284, y - 2)], 2, '#5a4a2a'); a.line([(298, y - 2), (316, y)], 2, '#5a4a2a')
        a.line([(290, 272), (292, 320)], 4, pal('#5a3a1a', '#2a1a0a', '#8a6a4a')['b'])
        fist(a, (290, 274), B.fr, B.hand, (0, 1))

    def after(a):
        flies(a, 7, 15)
        for x, y in ((176, 214), (228, 232)):
            a.dot(x, y, 5, '#d8d06a', ink=2)
    return pic(B, act, after=after)


def blood plague():
    """Blood Plague: yellow robes (the Yellow Death), a hooded plague censer champion swinging the Censer Mace two-handed in a
    cloud of yellow-green fumes, warp fleas hopping about him."""
    B = Skv(0, cloth=YELLOWR, helm='hood', robe=True)

    def act(a, B):
        from tow_redraw_woc import flail_front
        both_front(a, B, lambda: flail_front(a))
        smoke(a, [(340, 300), (352, 268), (346, 232), (330, 200)], YSMOKE, 24)

    def after(a):
        for x, y in ((150, 150), (250, 140), (120, 230), (190, 130), (276, 210)):
            a.dot(x, y, 3.5, '#5a1a10', ink=1.5)
        a.line([(176, 168), (224, 168)], 5, RED['b'])
    return pic(B, act, after=after)


def chief warlock():
    """Chief Warlock: the Iron Frame (a great iron claw in place of one arm, iron plates), the Supercharged Warp-Power Accumulator
    on his back (brass, glowing green cells), the Storm Daemon (a halberd crackling with warp lightning), an iron mask."""
    B = Skv(1, cloth=ROBE, plate=IRON, helm='none', hat='iron')

    def pack(a):   # the accumulator, high on the back
        a.blob([(150, 96), (250, 96), (256, 176), (144, 176)], BRASS['b'], BRASS['d'], BRASS['l'], sharp=True)
        for x in (172, 200, 228):
            a.blob([(x - 10, 106), (x + 10, 106), (x + 10, 160), (x - 10, 160)], WARP['b'], WARP['d'], WARP['l'], sharp=True, ink=3)
        for x in (156, 244):
            a.tube([(x, 96), (x, 60)], 12, IRON['b'], IRON['d'], IRON['l'])
            a.dot(x, 56, 8, WARP['l'], ink=3)
        a.line([(156, 60), (178, 44), (200, 62), (222, 44), (244, 60)], 4, LIGHT)

    def act(a, B):
        # the Storm Daemon in the left paw: a halberd, lightning about the blade
        arm_to(a, B, -1, (96, 250), E=(96, 218))
        u = unit((-0.05, 1))
        haft(a, (100, 150), (88, 350), 10, IRON)
        P = (88, 334)
        a.blob([(P[0] - 4, P[1] - 30), (P[0] - 40, P[1] - 18), (P[0] - 44, P[1] + 14, 1), (P[0] - 4, P[1] + 6)], METAL['b'], METAL['d'], METAL['l'], shade=0.6)
        a.blob([(P[0] - 6, P[1]), (P[0], P[1] + 34, 1), (P[0] + 6, P[1])], METAL['b'], METAL['d'], None, sharp=True, ink=3)
        a.line([(40, 300), (58, 320), (46, 338), (66, 360)], 4, LIGHT)
        a.line([(110, 330), (126, 346), (112, 362)], 4, LIGHT)
        fist(a, (96, 250), B.fr, B.hand, (0, 1))
        # the iron claw arm
        limb(a, (266, 194), (310, 236), 40, 34, IRON)
        limb(a, (310, 236), (298, 280), 34, 30, IRON)
        for k in (-1, 0, 1):
            a.blob([(298 + k * 12 - 6, 284), (*(298 + k * 20, 334), 1), (298 + k * 12 + 6, 284)], METAL['b'], METAL['d'], METAL['l'], sharp=True, ink=3)
        a.blob(ell(298, 282, 22, 18), IRON['b'], IRON['d'], IRON['l'])
        a.dot(298, 282, 6, WARP['l'], ink=2)
    return pic(B, act, pack=pack)


def master caster():
    """Master Caster: a warlock engineer in light armour and green robes, the Eye of Skraw over one eye, a small warp generator
    on his back with a cable to a hand weapon, warp lightning sparking from his other paw."""
    B = Skv(0, cloth=ROBE, plate=RUST, helm='rust', hat='eye')

    def pack(a):
        a.blob(ell(200, 140, 40, 30), IRON['b'], IRON['d'], IRON['l'])
        a.blob(ell(200, 140, 22, 16), WARP['b'], WARP['d'], WARP['l'], ink=3)
        a.tube([(170, 150), (126, 200), (110, 250)], 5, BRASS['b'], BRASS['d'])

    def act(a, B):
        blade(a, B, -1, (106, 280), (-0.2, 1), 80, BRASS)
        a.line([(80, 330), (96, 344), (84, 360)], 3.5, LIGHT)
        arm_to(a, B, 1, (288, 270))
        for d in ((0.6, 1), (0.1, 1), (-0.3, 1)):
            u = unit(d)
            p0 = add((288, 284), u, 6)
            a.line([p0, add(add(p0, u, 30), perp(u), 10), add(p0, u, 56)], 4, LIGHT)
        fist(a, (288, 270), B.fr, B.hand, (0, -1))
    return pic(B, act, pack=pack)


SHEET.add('tow-skv-sorcerers-sorcerer-lord', sorcerer(True), (25, 25))
SHEET.add('tow-skv-sorcerers-sorcerer', sorcerer(False), (25, 25))
SHEET.add('tow-skv-master-moulders-master-mutator', master_moulder(True), (25, 25))
SHEET.add('tow-skv-master-moulders-master-moulder', master_moulder(False), (25, 25))
SHEET.add('tow-skv-night-clan-triad', night-clan_triad(0), (25, 25))
SHEET.add('tow-skv-night-clan-triad#v1', night-clan_triad(1), (25, 25))
SHEET.add('tow-skv-night-clan-triad#v2', night-clan_triad(2), (25, 25))
SHEET.add('tow-skv-horned-prophet', horned prophet(), (25, 25))
SHEET.add('tow-skv-head-hunter', head hunter(), (25, 25))
SHEET.add('tow-skv-spiked-tail-chief', spiked tail chief(), (25, 25))
SHEET.add('tow-skv-craven-chief', craven chief(), (25, 25))
SHEET.add('tow-skv-master-night-assassin', master night assassin(), (25, 25))
SHEET.add('tow-skv-iron-assassin', iron assassin(), (25, 25))
SHEET.add('tow-skv-unclean-moulder', unclean moulder(), (25, 25))
SHEET.add('tow-skv-beast-moulder', beast moulder(), (25, 25))
SHEET.add('tow-skv-plague-prophet', plague prophet(), (25, 25))
SHEET.add('tow-skv-blood-plague', blood plague(), (25, 25))
SHEET.add('tow-skv-chief-warlock', chief warlock(), (25, 25))
SHEET.add('tow-skv-master-caster', master caster(), (25, 25))


# ================================================================ big (10 px per mm)
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def add_big(key, fn, base, ov=1.6):
    BIGS.add(key, fn, base, ov, canvas(base, ov))


def rat_head(a, x, y, r, fur, eye='#ff3b1f', fangs=False, ears=True):
    """A rat's head from above at any size, the snout pointing down (forward)."""
    if ears:
        for s in (-1, 1):
            a.blob(ell(x + s * r * 0.95, y - r * 0.2, r * 0.42, r * 0.4), fur['b'], fur['d'], None, ink=4)
            a.blob(ell(x + s * r * 0.95, y - r * 0.2, r * 0.24, r * 0.22), PINK['b'], PINK['d'], None, ink=0)
    a.blob([(x - r * 0.55, y + r * 0.1), (x + r * 0.55, y + r * 0.1), (x + r * 0.3, y + r * 1.2), (x, y + r * 1.55, 1), (x - r * 0.3, y + r * 1.2)], fur['b'], fur['d'], fur['l'])
    a.blob(ell(x, y + r * 1.5, r * 0.14, r * 0.1), PINK['d'], '#5a2a2a', None, ink=2)
    if fangs:
        for s in (-1, 1):
            a.blob([(x + s * r * 0.08, y + r * 1.25), (x + s * r * 0.14, y + r * 1.6, 1), (x + s * r * 0.22, y + r * 1.2)], BONE['l'], BONE['d'], None, ink=2)
    for s in (-1, 1):
        a.line([(x + s * r * 0.25, y + r * 1.25), (x + s * r * 0.9, y + r * 1.4)], max(2, r * 0.06), '#2a1a10')
        a.dot(x + s * r * 0.34, y + r * 0.5, r * 0.12, eye)
    a.blob(ell(x, y, r * 0.72, r * 0.66, 12), fur['b'], fur['d'], fur['l'])


def daemon_horns(a, x, y, r, p=BONE, sets=1, spread=1.0):
    """Rat Daemon horns: great ram horns curling out and back; more sets stacked behind for the Verminking."""
    for j in range(sets):
        k = 1.0 - j * 0.16
        oy = -j * r * 0.45
        for s in (-1, 1):
            a.tube([(x + s * r * 0.3, y - r * 0.3 + oy), (x + s * r * 1.0 * spread * k, y - r * 1.1 * k + oy), (x + s * r * 1.75 * spread * k, y - r * 0.8 * k + oy),
                    (x + s * r * 1.9 * spread * k, y + r * 0.1 * k + oy), (x + s * r * 1.45 * spread * k, y + r * 0.5 * k + oy)],
                   r * 0.42 * k, p['b'], p['d'], p['l'], smoothc=True)


def glaive(a, A, B_, p=METAL, haftp=IRON, blades=2, L=110):
    """The Doom Glaive: a long iron haft, a great curved blade at the fore end (and one at the butt)."""
    haft(a, A, B_, 14, haftp)
    for P, Q in ((B_, A), (A, B_))[:blades]:
        u = unit(V(Q, P)); n = perp(u)
        a.blob([add(P, n, 10), add(add(P, u, L * 0.36), n, L * 0.31), (*add(add(P, u, L), n, L * 0.13), 1), add(add(P, u, L * 0.55), n, -10), add(P, n, -12)],
               p['b'], p['d'], p['l'], shade=0.6)
        a.dot(*add(P, u, 8), 8, WARP['b'], ink=3)


def big_fig(B, act, back=None, pack=None, after=None):
    return pic(B, act, back, pack, after)()


def rat daemon():
    """Rat Daemon, 50 x 50: a towering rat daemon, near-black fur, great ram horns, a ragged robe, green-glowing eyes, the Doom
    Glaive held across the front in both paws."""
    a = Big(800, 800)
    a.shadow(400, 430, 300, 280)
    D = pal('#3a3236', '#18141a', '#6a5e66')
    B = Skv(0, cloth=pal('#4a3e30', '#241c14', '#7a6a50'), helm='none', fur=D)
    B.aw, B.fr = (44, 36, 28), 19

    def act(a2, B):
        def w():
            glaive(a2, add(RH, unit(V(RH, LH)), -40), add(LH, unit(V(RH, LH)), 30), L=66)
        both_front(a2, B, w)
    f = big_fig(B, act)
    embed(a, f, 400, 420, 200, 210, 1.9, drop_shadow=True)
    daemon_horns(a, 400, 420 - 20 * 1.9, 28 * 1.9)
    for s in (-1, 1):
        a.dot(400 + s * 18, 420 - 20 * 1.9 + 26, 7, '#7aff3a', ink=2)
    return a


def skreech():
    """Rat Daemon King, 100 x 50: the Rat King, a Rat Daemon crowned with the horns of every clan (three sets), four arms: the
    Doom Glaive and the Plaguereaper (a pair of wicked scythe blades) wide to the sides, a hexstone orb and a censer of plague."""
    a = Big(1300, 650)
    cx, cy = 650, 380
    a.shadow(cx, cy - 30, 560, 280)
    D = pal('#4e4246', '#221a1e', '#80727a')
    B = Skv(1, cloth=pal('#5a2a3a', '#2a0e18', '#8a5a6a'), helm='none', fur=D)
    B.aw, B.fr = (42, 34, 26), 18

    def act(a2, B):
        # lower pair of arms: the orb (image-left) and the censer (image-right), held close
        arm_to(a2, B, -1, (120, 270), E=(104, 230))
        a2.blob(ell(120, 290, 22, 20), WARP['b'], WARP['d'], WARP['l'], ink=4)
        fist(a2, (120, 270), B.fr, B.hand, (0, -1))
        arm_to(a2, B, 1, (282, 270), E=(300, 230))
        a2.tube([(282, 270), (296, 310)], 4, CHAIN['b'], CHAIN['d'])
        a2.blob(ell(298, 320, 16, 16), BRASS['b'], BRASS['d'], BRASS['l'], ink=4)
        fist(a2, (282, 270), B.fr, B.hand, (0, 1))
    # (2026-11-27, rdb run: he was too small in his frame) the figure at k 2.6 instead of 2.0, its own tail left off (the rat
    # king's tangled tails are drawn behind instead, so nothing runs off the top), the upper arms longer and heavier
    B.tail = lambda a2: None
    f = big_fig(B, act)
    k = 2.5
    cx, cy = 650, 312
    for s in (-1, 1):   # the tangled tails of a rat king behind
        a.tube([(cx + s * 30, cy - 120), (cx + s * 150, cy - 200), (cx + s * 90, cy - 230), (cx + s * 220, cy - 260)], 26, PINK['b'], PINK['d'], PINK['l'], smoothc=True)
    # upper arms first (they spread out wide behind the figure's shoulders)
    for s in (-1, 1):
        S_ = (cx + s * 130, cy - 40)
        E = (cx + s * 320, cy - 80)
        H = (cx + s * 450, cy + 10)
        limb(a, S_, E, 104, 88, D); limb(a, E, H, 88, 70, D)
        if s < 0:
            glaive(a, (H[0] + 50, H[1] - 210), (H[0] - 24, H[1] + 190), L=120)
        else:   # the Plaguereaper: two long hooked blades
            for dx, d in ((-20, (0.4, 1)), (30, (0.8, 0.6))):
                sword(a, (H[0] + dx, H[1]), unit(d), 200, pal('#6a7a5a', '#2e3a22', '#aac08a'), curved=0.9, guard=BRASS, w=19)
        fist(a, H, 42, D, (0, 1))
    embed(a, f, cx, cy, 200, 210, k, drop_shadow=True)
    hx, hy = cx, cy - 20 * k
    daemon_horns(a, hx, hy, 28 * k, sets=3, spread=1.05)
    for s in (-1, 1):
        a.dot(hx + s * 19, hy + 28, 7, '#7aff3a', ink=2)
    return a


def vizzik():
    """Machine Seer, 100 x 100: the Prophet of the Horned Rat, a Rat Daemon in a long hooded robe of the Grey Seers, great horns
    through the hood, a bell-hung staff, and a great scrying orb of hexstone floating before him."""
    a = Big(1300, 1300)
    cx, cy = 650, 640
    a.shadow(cx, cy + 30, 520, 480)
    D = pal('#8a8478', '#4a463e', '#bab4a8')
    B = Skv(3, cloth=pal('#3e3e48', '#1c1c24', '#6e6e7e'), helm='none', robe=True, fur=D)
    B.aw, B.fr = (44, 36, 28), 19

    def act(a2, B):
        def head(P):
            x, y = P
            a2.tube([(x - 30, y - 10), (x, y + 10), (x + 30, y - 10)], 8, BRASS['b'], BRASS['d'], smoothc=True)
            for dx in (-30, 0, 30):
                a2.blob(ell(x + dx, y + 16 + (dx == 0) * 10, 9, 10), BRASS['b'], BRASS['d'], BRASS['l'], ink=3)
        staff(a2, B, -1, (92, 270), (100, 110), (80, 340), head)
        arm_to(a2, B, 1, (290, 260), E=(310, 224))
        fist(a2, (290, 260), B.fr, B.hand, (0, -1))
    f = big_fig(B, act)
    k = 3.0
    embed(a, f, cx, cy, 200, 210, k, drop_shadow=True)
    hx, hy = cx, cy - 20 * k
    # the hood over the skull, the horns through it
    a.blob([(hx - 80, hy + 30), (hx - 70, hy - 50), (hx, hy - 80), (hx + 70, hy - 50), (hx + 80, hy + 30), (hx, hy + 10)], B.main['b'], B.main['d'], B.main['l'])
    daemon_horns(a, hx, hy, 28 * k * 0.95)
    for s in (-1, 1):
        a.dot(hx + s * 24, hy + 36, 9, '#7aff3a', ink=3)
    # the floating scrying orb with lightning about it
    ox, oy = cx + 230, cy + 330
    a.dot(ox, oy + 40, 60, '#9a9a9a')
    a.blob(ell(ox, oy, 70, 70, 18), WARP['b'], WARP['d'], WARP['l'])
    a.dot(ox - 18, oy - 20, 14, '#ffffff')
    for t in range(4):
        th = math.radians(t * 90 + 20)
        a.line([(ox + math.cos(th) * 74, oy + math.sin(th) * 74), (ox + math.cos(th + 0.25) * 110, oy + math.sin(th + 0.25) * 104), (ox + math.cos(th) * 140, oy + math.sin(th) * 136)], 6, LIGHT)
    return a


def wolf_rat_art(a, cx, y0, fur, k=1.0, spikes=True, scars=True):
    """A Wolf Rat, head down: long and lean, a ridge of bony spikes along the spine, a scarred hide, the long pink tail behind."""
    s = lambda v: v * k
    a.tube([(cx, y0 + s(60)), (cx + s(50), y0 - s(40)), (cx - s(30), y0 - s(120)), (cx + s(30), y0 - s(190))], s(16), PINK['b'], PINK['d'], PINK['l'], smoothc=True)
    for hip, paw in (((cx - s(40), y0 + s(110)), (cx - s(86), y0 + s(40))), ((cx + s(40), y0 + s(110)), (cx + s(86), y0 + s(40))),
                     ((cx - s(40), y0 + s(320)), (cx - s(90), y0 + s(390))), ((cx + s(40), y0 + s(320)), (cx + s(90), y0 + s(390)))):
        limb(a, hip, paw, s(40), s(26), fur)
        d = unit(V(hip, paw)); n = perp(d)
        for j in (-1, 0, 1):
            b0 = add(add(paw, d, s(10)), n, j * s(8))
            a.blob([add(b0, n, -s(3)), (*add(b0, d, s(14)), 1), add(b0, n, s(3))], BONE['b'], BONE['d'], None, sharp=True, ink=2)
    a.blob(ell(cx, y0 + s(200), s(66), s(170), 16), fur['b'], fur['d'], fur['l'])
    a.blob(ell(cx, y0 + s(310), s(58), s(70), 12), fur['b'], fur['d'], None, ink=4)
    if spikes:
        for i in range(6):
            y = y0 + s(80 + i * 44)
            a.blob([(cx - s(8), y + s(10)), (cx, y - s(22), 1), (cx + s(8), y + s(10))], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    if scars:
        for x1, y1, x2, y2 in ((-40, 150, -14, 196), (30, 230, 50, 270), (-30, 270, -50, 300)):
            a.line([(cx + s(x1), y0 + s(y1)), (cx + s(x2), y0 + s(y2))], s(4), PINK['d'])
    rat_head(a, cx, y0 + s(380), s(52), fur, fangs=True)


def wolf_rat(look=0):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 420, 130, 320)
        wolf_rat_art(a, 200 + (look - 1) * 4, 230, [pal('#5a4e46', '#2c2420', '#8a7e74'), pal('#6e5a48', '#3a2c20', '#a08a72'), pal('#4a4448', '#222024', '#7a7478')][look])
        return a
    return draw


def pox_rat_art(a, cx, y0, k=1.0):
    """Pox, a Great Pox Rat: a bloated diseased giant rat, boils and sores on a sickly grey-green hide."""
    s = lambda v: v * k
    a.tube([(cx, y0 + s(40)), (cx + s(60), y0 - s(30)), (cx + s(10), y0 - s(90)), (cx + s(60), y0 - s(140))], s(20), PINK['b'], PINK['d'], PINK['l'], smoothc=True)
    for hip, paw in (((cx - s(70), y0 + s(110)), (cx - s(130), y0 + s(60))), ((cx + s(70), y0 + s(110)), (cx + s(130), y0 + s(60))),
                     ((cx - s(70), y0 + s(300)), (cx - s(130), y0 + s(360))), ((cx + s(70), y0 + s(300)), (cx + s(130), y0 + s(360)))):
        limb(a, hip, paw, s(56), s(38), POX)
    a.blob(ell(cx, y0 + s(200), s(130), s(170), 18), POX['b'], POX['d'], POX['l'])
    for x, y, r in ((-80, 130, 14), (90, 180, 18), (-60, 280, 12), (70, 290, 10), (-100, 210, 9)):
        a.blob(ell(cx + s(x), y0 + s(y), s(r), s(r) * 0.85), '#d8d06a', '#888020', None, ink=3)
    rat_head(a, cx, y0 + s(360), s(70), POX, fangs=True)


def plague lord():
    """Plague Lord on Pox, 40 x 40: the Arch-Plaguelord (green robes, horned cowl, a rusted blade and the Bubonic Sceptre) riding the
    bloated Great Pox Rat, Bilios hunched behind him swinging a plague censer."""
    a = Big(640, 640)
    a.shadow(320, 330, 240, 250)
    pox_rat_art(a, 320, 150, 0.95)

    def rider_act(a2, B):
        blade(a2, B, -1, (104, 282), (-0.2, 1), 84, RUST)
        def head(P):
            a2.blob(ell(P[0], P[1], 16, 16), SMOKE['b'], SMOKE['d'], SMOKE['l'], ink=3)
            for s in (-1, 1):
                a2.blob([(P[0] + s * 8, P[1] - 8), (P[0] + s * 22, P[1] - 18, 1), (P[0] + s * 14, P[1] + 2)], BONE['b'], BONE['d'], None, ink=2)
        staff(a2, B, 1, (290, 272), (296, 180), (306, 330), head)
    R = Skv(1, cloth=pal('#4e6a32', '#26381a', '#80a060'), helm='hood', robe=True, hat='cowl', fur=POX)
    R.nolegs = True
    # Bilios behind on the rat's rump, set off to one side and drawn AFTER Plague Lord so he shows (2026-11-27, rdb run: he
    # was hidden under Plague Lord), in a pale sackcloth hood that stands out from Plague Lord's green
    Bi = Skv(0, cloth=pal('#a89a6a', '#5e5232', '#d4c898'), helm='hood', robe=True)
    Bi.nolegs = True
    Bi.tail = lambda a2: None

    def bil_act(a2, B):
        from tow_redraw_woc import flail_front
        both_front(a2, B, lambda: flail_front(a2))
    embed(a, big_fig(R, rider_act), 336, 330, 200, 210, 0.86, drop_shadow=True)
    embed(a, big_fig(Bi, bil_act), 214, 156, 200, 210, 0.7, drop_shadow=True)
    smoke(a, [(150, 110), (120, 84), (110, 50)], SMOKE, 18)
    flies(a, 7, 20, 320, 330, 260, 270)
    return a


def brood_horror():
    """Brood Horror, 50 x 100: a hulking moulder-bred monster, four clawed legs, a pale flayed hide with patches of fur, a ridge
    of bone spikes, too many eyes, a fanged head and two lashing tails."""
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 680, 270, 560)
    for s in (-1, 1):
        a.tube([(cx + s * 20, 400), (cx + s * 110, 300), (cx + s * 40, 210), (cx + s * 120, 110)], 26, PINK['b'], PINK['d'], PINK['l'], smoothc=True)
        a.blob([(cx + s * 108, 124), (cx + s * 150, 70, 1), (cx + s * 126, 112)], BONE['b'], BONE['d'], None, ink=3)
    for hip, paw in (((cx - 110, 560), (cx - 220, 470)), ((cx + 110, 560), (cx + 220, 470)), ((cx - 110, 900), (cx - 220, 1010)), ((cx + 110, 900), (cx + 220, 1010))):
        limb(a, hip, paw, 96, 66, FLESH)
        d = unit(V(hip, paw)); n = perp(d)
        for j in (-1, 0, 1):
            b0 = add(add(paw, d, 26), n, j * 20)
            a.blob([add(b0, n, -8), (*add(b0, d, 40), 1), add(b0, n, 8)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    a.blob(ell(cx, 720, 200, 330, 18), FLESH['b'], FLESH['d'], FLESH['l'])
    for x, y, rx, ry in ((-90, 560, 70, 90), (100, 760, 60, 110), (-60, 880, 80, 60)):
        a.blob(ell(cx + x, y, rx, ry, 12), BROWN['b'], BROWN['d'], None, ink=4)
    a.blob(ell(cx, 950, 170, 120, 16), FLESH['b'], FLESH['d'], FLESH['l'])
    for i in range(7):
        y = 470 + i * 64
        a.blob([(cx - 14, y + 18), (cx, y - 34, 1), (cx + 14, y + 18)], BONE['b'], BONE['d'], BONE['l'], sharp=True)
    for x, y in ((-110, 720), (120, 640), (80, 880)):   # stitches
        a.line([(cx + x - 30, y), (cx + x + 30, y + 10)], 5, INK)
        for t in (-20, 0, 20):
            a.line([(cx + x + t, y - 10 + t / 6), (cx + x + t + 2, y + 14 + t / 6)], 4, INK)
    rat_head(a, cx, 1010, 112, FLESH, fangs=True)
    for x, y in ((-40, 1020), (40, 1020), (0, 1000)):
        a.dot(cx + x, y, 10, '#ff3b1f', ink=3)
    return a


def brood_terror():
    """Brood Terror, 60 x 100: a towering two-legged moulder monster in rusted plates, hexstone growing from its back and fuming,
    a great flail grafted to one arm and a hexfire thrower to the other."""
    a = Big(780, 1300)
    cx, cy = 390, 620
    a.shadow(cx, cy + 40, 330, 520)
    F = pal('#8a6e5e', '#463026', '#bc9e8c')
    for s in (-1, 1):   # tail
        pass
    a.tube([(cx, cy - 100), (cx + 90, cy - 260), (cx - 40, cy - 380), (cx + 60, cy - 500)], 40, PINK['b'], PINK['d'], PINK['l'], smoothc=True)
    for s in (-1, 1):   # legs
        limb(a, (cx + s * 80, cy + 120), (cx + s * 120, cy + 300), 110, 80, F)
        a.blob(ell(cx + s * 124, cy + 320, 60, 50), F['b'], F['d'], None)
        for j in (-1, 0, 1):
            a.blob([(cx + s * 124 + j * 30 - 8, cy + 350), (cx + s * 124 + j * 40, cy + 400, 1), (cx + s * 124 + j * 30 + 8, cy + 350)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    a.blob(ell(cx, cy, 250, 210, 18), F['b'], F['d'], F['l'])
    a.blob(ell(cx, cy + 40, 160, 150, 16), RUST['b'], RUST['d'], RUST['l'])
    for x, y in ((-110, -10), (110, -10), (-100, 120), (100, 120), (0, 170)):
        a.dot(cx + x, cy + 40 + y * 0.8, 8, RUST['l'], ink=3)
    for x, y, r in ((-150, -120, 44), (140, -140, 36), (-40, -170, 30), (60, -110, 26)):   # hexstone crystals out of the back
        a.blob([(cx + x - r, cy + y + r * 0.4), (cx + x - r * 0.3, cy + y - r * 1.2, 1), (cx + x + r * 0.3, cy + y - r * 1.4, 1), (cx + x + r, cy + y + r * 0.4)],
               WARP['b'], WARP['d'], WARP['l'], sharp=True)
    smoke(a, [(cx - 160, cy - 230), (cx - 190, cy - 300), (cx - 170, cy - 370)], SMOKE, 34)
    for s in (-1, 1):   # shoulders and arms
        a.blob(ell(cx + s * 230, cy - 40, 90, 80), F['b'], F['d'], F['l'])
        a.blob(ell(cx + s * 240, cy - 50, 80, 64), RUST['b'], RUST['d'], RUST['l'])
        limb(a, (cx + s * 250, cy), (cx + s * 290, cy + 220), 100, 80, F)
    # image-left: the flail, a chain and spiked ball
    H = (cx - 290, cy + 240)
    a.blob(ell(*H, 54, 50), IRON['b'], IRON['d'], IRON['l'])
    pts = [H, (H[0] - 20, H[1] + 90), (H[0] + 20, H[1] + 170)]
    for i in range(2):
        for t in (0.25, 0.75):
            q = add(pts[i], V(pts[i], pts[i + 1]), t)
            a.blob(ell(q[0], q[1], 16, 12, 8), CHAIN['b'], CHAIN['d'], None, ink=3)
    ball = pts[-1]
    for i in range(8):
        d = (math.cos(math.radians(i * 45 + 10)), math.sin(math.radians(i * 45 + 10)))
        a.blob([add(ball, perp(d), 14), (*add(ball, d, 76), 1), add(ball, perp(d), -14)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
    a.blob(ell(*ball, 50, 50), IRON['b'], IRON['d'], IRON['l'])
    # image-right: the hexfire thrower, a brass barrel with green flame at the mouth
    H = (cx + 290, cy + 240)
    a.tube([H, (H[0] + 6, H[1] + 200)], 54, BRASS['b'], BRASS['d'], BRASS['l'])
    for y in (60, 130):
        a.line([(H[0] - 30, H[1] + y), (H[0] + 34, H[1] + y)], 10, IRON['b'])
    a.blob([(H[0] - 40, H[1] + 210), (H[0] - 20, H[1] + 290), (H[0] + 6, H[1] + 250), (H[0] + 30, H[1] + 300), (H[0] + 52, H[1] + 210)], SMOKE['b'], SMOKE['d'], SMOKE['l'])
    a.blob(ell(*H, 54, 50), IRON['b'], IRON['d'], IRON['l'])
    rat_head(a, cx, cy + 20, 120, F, fangs=True)
    return a


def hexblaster():
    """Ratling Hexblaster, 50 x 100: a huge rotary ratling cannon of eight barrels on a two-wheeled carriage, the warp generator
    behind it humming green, cables and brass (the crew stand behind it, drawn apart)."""
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 680, 250, 520)
    from tow_emp_big import wheel_pair
    a.tube([(cx, 300), (cx, 640)], 50, WOOD['b'], WOOD['d'], WOOD['l'])   # the trail
    wheel_pair(a, cx, 620, 210, 110)
    # the generator: an iron drum with a green glowing core, behind the gun
    a.blob(ell(cx, 400, 150, 120, 18), IRON['b'], IRON['d'], IRON['l'])
    a.blob(ell(cx, 400, 96, 74, 16), WARP['b'], WARP['d'], WARP['l'])
    for x in (-120, 120):
        a.tube([(cx + x, 360), (cx + x, 260)], 26, BRASS['b'], BRASS['d'], BRASS['l'])
        a.dot(cx + x, 252, 14, WARP['l'], ink=3)
    a.line([(cx - 120, 252), (cx - 60, 220), (cx, 250), (cx + 60, 216), (cx + 120, 252)], 6, LIGHT)
    # the barrels, forward
    for i in range(8):
        dx = (i - 3.5) * 26
        a.tube([(cx + dx, 560), (cx + dx * 0.9, 1140)], 22, IRON['b'], IRON['d'], IRON['l'])
    for y in (700, 900, 1100):
        a.blob([(cx - 120, y - 18), (cx + 120, y - 18), (cx + 112, y + 18), (cx - 112, y + 18)], BRASS['b'], BRASS['d'], BRASS['l'], sharp=True)
    a.blob(ell(cx, 560, 130, 70, 16), BRASS['b'], BRASS['d'], BRASS['l'])
    a.dot(cx, 560, 26, WARP['b'], ink=4)
    for x in (-60, 60):
        a.tube([(cx + x, 470), (cx + x * 1.2, 540)], 10, CHAIN['b'], CHAIN['d'])
    return a


def big_rat(fur, aw=(46, 38, 30)):
    B = Skv(0, cloth=fur, helm='none', fur=fur)
    B.aw, B.fr = aw, 20
    return B


def hulking bodyguard(mk2=False):
    """Hulking Bodyguard, 40 x 40: Horned Prophet's four-armed bodyguard, a pale bone-white rat ogre bolted with iron plates, a hexfire thrower
    in place of one fist. The Mk II is all iron and brass, a walking engine: two hexfire throwers, smoke stacks on its back."""
    def draw():
        a = Big(640, 640)
        a.shadow(320, 340, 240, 220)
        fur = PALE
        B = big_rat(fur)
        if mk2:
            B.plate = IRON
            B.main = IRON
            B.gaunt = IRON

        def thrower(a2, H, u):
            a2.tube([H, add(H, u, 80)], 22, BRASS['b'], BRASS['d'], BRASS['l'])
            a2.line([add(add(H, u, 30), perp(u), -12), add(add(H, u, 30), perp(u), 12)], 5, IRON['b'])
            P = add(H, u, 92)
            a2.blob([add(P, perp(u), -16), (*add(add(P, u, 40), perp(u), -12), 1), add(P, u, 22), (*add(add(P, u, 50), perp(u), 10), 1), add(P, perp(u), 16)],
                    SMOKE['b'], SMOKE['d'], SMOKE['l'])

        def act(a2, B):
            # the inner, lower pair of arms first
            for s, H in ((-1, (150, 300)), (1, (250, 300))):
                limb(a2, (200 + s * 30, 220), (200 + s * 50, 264), 30, 26, B.plate or fur)
                limb(a2, (200 + s * 50, 264), H, 26, 22, fur)
                if mk2:
                    thrower(a2, H, unit((s * 0.2, 1)))
                else:
                    for j in (-1, 0, 1):
                        a2.blob([(H[0] + j * 8 - 4, H[1] + 8), (*(H[0] + j * 12, H[1] + 34), 1), (H[0] + j * 8 + 4, H[1] + 8)], BONE['b'], BONE['d'], None, sharp=True, ink=2)
                fist(a2, H, 14, fur, (0, 1))
            arm_to(a2, B, -1, (100, 280))
            thrower(a2, (100, 280), unit((-0.1, 1)))
            fist(a2, (100, 280), B.fr, IRON if mk2 else fur, (0, 1))
            arm_to(a2, B, 1, (298, 282))
            if mk2:
                thrower(a2, (298, 282), unit((0.1, 1)))
            else:
                for j in (-1, 0, 1):
                    a2.blob([(298 + j * 12 - 6, 290), (*(298 + j * 18, 332), 1), (298 + j * 12 + 6, 290)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
            fist(a2, (298, 282), B.fr, IRON if mk2 else fur, (0, 1))

        def pack(a2):
            if mk2:
                for x in (160, 240):
                    a2.tube([(x, 170), (x, 110)], 22, IRON['b'], IRON['d'], IRON['l'])
                    a2.blob(ell(x, 104, 16, 10), '#2a2a2a', '#000', None, ink=3)
                smoke(a2, [(160, 86), (150, 60)], pal('#8a8a8a', '#4a4a4a', '#c8c8c8'), 14)
                smoke(a2, [(240, 86), (252, 60)], pal('#8a8a8a', '#4a4a4a', '#c8c8c8'), 14)
                for x, y in ((170, 210), (230, 210), (200, 240)):
                    a2.dot(x, y, 4, BRASS['l'], ink=2)
            else:
                a2.blob([(166, 186), (234, 186), (226, 230), (174, 230)], IRON['b'], IRON['d'], IRON['l'], sharp=True)
                for x, y in ((174, 194), (226, 194), (178, 222), (222, 222)):
                    a2.dot(x, y, 3, IRON['l'], ink=1.5)

        def after(a2):
            if mk2:   # the iron skull-helm over the head
                a2.blob(ell(200, 186, 26, 22), IRON['b'], IRON['d'], IRON['l'])
                for s in (-1, 1):
                    a2.line([(200 + s * 4, 196), (200 + s * 14, 194)], 4, WARP['l'])
            else:
                a2.tube([(176, 206), (224, 206)], 7, IRON['b'], IRON['d'])   # the iron collar
        f = pic(B, act, pack=pack, after=after)()
        embed(a, f, 320, 310, 200, 220, 1.32, drop_shadow=True)
        return a
    return draw


def rat ogre champion():
    """Rat Ogre Champion, 40 x 40: the Castellan of Hell Pit, a rat ogre with a ratmen's brain in a glass dome bolted into its skull, stitched
    grey-green hide, iron plates and great hooked blade-claws (Armour Piercing 3)."""
    a = Big(640, 640)
    a.shadow(320, 340, 240, 220)
    fur = pal('#7a8270', '#3e4436', '#acb4a0')
    B = big_rat(fur)
    B.plate = RUST

    def act(a2, B):
        for side, H, d in ((-1, (102, 282), (-0.2, 1)), (1, (298, 282), (0.2, 1))):
            arm_to(a2, B, side, H)
            u = unit(d); n = perp(u)
            for j in (-1, 0, 1):
                b0 = add(H, n, j * 12)
                tip = add(add(b0, u, 70 - abs(j) * 14), n, j * 16 + side * 10)
                a2.blob([add(b0, n, -6), add(add(b0, u, 40), n, side * 4), (*tip, 1), add(b0, n, 6)], METAL['b'], METAL['d'], METAL['l'], ink=3)
            fist(a2, H, B.fr, IRON, (0, 1))

    def after(a2):
        a2.dot(200, 178, 20, '#ffffff', ink=4)
        a2.blob(ell(200, 178, 15, 13, 10), FLESH['b'], FLESH['d'], FLESH['l'], ink=2)
        a2.line([(194, 170), (198, 180), (204, 172)], 2, FLESH['d'])
        a2.tube([(182, 186), (218, 186)], 5, BRASS['b'], BRASS['d'])
        for x, y in ((160, 220), (240, 214)):
            a2.line([(x - 16, y - 8), (x + 16, y + 8)], 3, INK)
            for t in (-10, 0, 10):
                a2.line([(x + t - 2, y + t / 2 - 6), (x + t + 2, y + t / 2 + 6)], 2.5, INK)
    f = pic(B, act, after=after)()
    embed(a, f, 320, 330, 200, 220, 1.6, drop_shadow=True)
    return a


def foul blade chief():
    """Foul Blade Chief, 40 x 50: a Clawlord of Clan Verminus in heavy black armour and a red cloak, Doomfang (a broad warp-green
    blade) in one paw, a hexlock pistol in the other, a spiked crown on his helm, a broken dwarf shield at his feet."""
    a = Big(640, 800)
    a.shadow(320, 420, 240, 300)
    B = Skv(2, cloth=REDG, plate=BLACKC, helm='rust', hat='crown', cloak=REDG)
    B.gaunt = BLACKC

    def act(a2, B):
        blade(a2, B, -1, (104, 282), (-0.15, 1), 104, WARP, w=12)
        pistol(a2, B, 1, (292, 276))
    f = pic(B, act)()
    # the broken dwarf shield, in front
    a.blob(ell(470, 690, 70, 44, 16, 20), '#5a5e66', '#2a2c32', '#9aa0aa')
    a.blob(ell(470, 690, 44, 26, 14, 20), GOLD['b'], GOLD['d'], GOLD['l'], ink=4)
    a.line([(430, 660), (460, 690), (444, 720)], 6, INK)
    embed(a, f, 320, 400, 200, 220, 1.9, drop_shadow=True)
    return a


add_big('tow-skv-rat-daemon', rat daemon, (50, 50))
add_big('tow-skv-rat-daemon-king', skreech, (100, 50), 1.3)
add_big('tow-skv-machine-seer', vizzik, (100, 100), 1.3)
add_big('tow-skv-wolf-rats', wolf_rat(0), (25, 50))
BIGS.add('tow-skv-wolf-rats#v1', wolf_rat(1), (25, 50), 1.6, canvas((25, 50), 1.6))
BIGS.add('tow-skv-wolf-rats#v2', wolf_rat(2), (25, 50), 1.6, canvas((25, 50), 1.6))
add_big('tow-skv-brood-horror', brood_horror, (50, 100), 1.3)
add_big('tow-skv-brood-terror', brood_terror, (60, 100), 1.3)
add_big('tow-skv-ratling-hexblaster', hexblaster, (50, 100), 1.3)
add_big('tow-skv-hulking-bodyguard-hulking-bodyguard', hulking bodyguard(False), (40, 40))
add_big('tow-skv-hulking-bodyguard-hulking-bodyguard-mk-ii', hulking bodyguard(True), (40, 40))
add_big('tow-skv-foul-blade-chief', foul blade chief, (40, 50))
add_big('tow-skv-rat-ogre-champion', rat ogre champion, (40, 40))
add_big('tow-skv-plague-lord', plague lord, (40, 40))


# ================================================================ characters on the mounts they buy (10 px per mm)
# Fielded bases: Great Pox Rat 20 x 40, War-litter and Rat Ogre Bonebreaker 40 x 40, Gnaw-beast 50 x 75, Brood Horror,
# Great Bell and Plague Furnace 50 x 100. The rider is the character's own foot picture with its legs off: sk's Clawlord
# (tow-sk-warlord-hand), Grey Seer (tow-sk-seer) and Plague Priest (tow-sk-plague-priest), skv's Master Moulder and Mutator.
SEER = Rat(3, cloth=pal('#5a5a5a', '#2a2a2a', '#8a8a8a'), helm='horns', robe=True)
PRIEST = Rat(0, cloth=ROBE, helm='hood', robe=True)
RIDERS = {'clawlord': lambda: figure(SK.LORD, 'sword', False)(), 'seer': lambda: figure(SEER, 'staff')(),
          'priest': lambda: figure(PRIEST, 'paired')(), 'moulder': master_moulder(False), 'mutator': master_moulder(True)}


def _rat_body_seated(self, a):
    """sk's Rat.body without the tail (a rider's tail would lie over its mount) or legs"""
    if self.robe:
        a.blob([(140, 200), (260, 200), (270, 286), (200, 300), (130, 286)], self.main['b'], self.main['d'], self.main['l'])
    torso(a, 200, 212, 60, 50, self.main)
    if self.plate:
        a.blob([(156, 198), (244, 198), (236, 246), (200, 256, 1), (164, 246)], self.plate['b'], self.plate['d'], self.plate['l'])
    belt(a, 248, 54, LEATH, RUST)


def rider(a, who, cx, cy, k=1.0):
    """embed a character's foot drawing, legs and tail off, its frame point (200, 220) on (cx, cy)"""
    with swap(Rat, nolegs=True, body=_rat_body_seated), swap(Skv, tail=lambda self, a: None):
        art = RIDERS[who]()
    embed(a, art, cx, cy, 200, 220, k, drop_shadow=True)


def embed2(a, other, cx, cy, ocx, ocy, kx, ky):
    """embed with separate x and y scales (a beast stretched to a wider base)"""
    import re
    body = re.sub(r'<ellipse [^>]*fill="#9a9a9a"/>', '', ''.join(other.el), count=1)
    a.raw(f'<g transform="translate({cx},{cy}) scale({kx},{ky}) translate({-ocx},{-ocy})">' + body + '</g>')


def saddle(a, cx, cy, rx, ry, p=REDG):
    a.blob(ell(cx, cy, rx, ry, 14), p['b'], p['d'], p['l'], ink=4)
    a.blob(ell(cx, cy - ry * 0.1, rx * 0.66, ry * 0.62, 12), LEATH['b'], LEATH['d'], LEATH['l'], ink=3)


def pusher(i, cloth, hood):
    """a rat pushing a shrine: both paws forward on the push bar (frame y 300)"""
    B = Skv(i, cloth=cloth, helm='hood' if hood else 'rust', robe=hood)

    def act(a, B):
        for side, H in ((-1, (150, 296)), (1, (250, 296))):
            arm_to(a, B, side, H, E=((112, 246) if side < 0 else (288, 246)))
            fist(a, H, B.fr, B.hand, (0, 1))
    return pic(B, act)


def on_pox_rat(who):
    """20 x 40: the character on a bloated Great Pox Rat"""
    def draw():
        a = Big(320, 640)
        a.shadow(160, 340, 122, 260)
        pox_rat_art(a, 160, 128, 0.78)
        saddle(a, 160, 272, 66, 56, LEATH)
        rider(a, who, 160, 290, 0.7)
        return a
    return draw


GNAW = pal('#6e5446', '#36261c', '#a08472')


def on_gnaw_beast(who):
    """50 x 75: a Gnaw-beast, a broad mutant rat beast with great chisel teeth, spines and iron studs, the rider on its back"""
    def draw():
        a = Big(650, 975)
        cx = 325
        a.shadow(cx, 500, 270, 400)
        f = fresh(400, 800, a)
        wolf_rat_art(f, 200, 230, GNAW, k=1.0)
        embed2(a, f, cx, 480, 200, 400, 1.9, 1.3)
        # the chisel incisors and a row of fangs, iron studs on the brow, hexstone grown into the shoulders
        for s in (-1, 1):
            a.blob([(cx + s * 4, 832), (cx + s * 22, 832), (cx + s * 20, 912), (cx + s * 8, 918, 1)], '#e8d8a0', '#8a7a40', '#fff4c8', sharp=True, ink=4)
            for j in range(3):
                x = cx + s * (40 + j * 18)
                a.blob([(x - 6, 808 - j * 14), (x + s * 2, 838 - j * 14, 1), (x + 6, 806 - j * 14)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
        for s in (-1, 1):
            a.dot(cx + s * 36, 728, 7, IRON['l'], ink=3)
            a.blob([(cx + s * 120, 620), (cx + s * 140, 572, 1), (cx + s * 156, 560, 1), (cx + s * 160, 616)], WARP['b'], WARP['d'], WARP['l'], sharp=True, ink=4)
        a.tube([(cx - 116, 684), (cx, 704), (cx + 116, 684)], 18, IRON['b'], IRON['d'], IRON['l'], smoothc=True)   # the collar
        for x in (-80, 0, 80):
            a.dot(cx + x, 696 - (x == 0) * -6, 6, IRON['l'], ink=2)
        saddle(a, cx, 500, 110, 96)
        rider(a, who, cx, 492, 1.15)
        return a
    return draw


BONEB = pal('#8a6e5e', '#463026', '#bc9e8c')


def on_bonebreaker(who):
    """40 x 40: a Rat Ogre Bonebreaker, a huge scarred rat ogre with bone spurs and iron collar, hooked claws out front, the
    character in a saddle on its hunched back"""
    def draw():
        a = Big(640, 640)
        a.shadow(320, 360, 240, 230)
        B = big_rat(BONEB)
        B.plate = RUST

        def act(a2, B):
            for side, H, d in ((-1, (100, 282), (-0.2, 1)), (1, (300, 282), (0.2, 1))):
                arm_to(a2, B, side, H)
                for j in (-1, 0, 1):
                    a2.blob([(H[0] + j * 12 - 6, H[1] + 8), (*(H[0] + j * 18 + side * 6, H[1] + 50), 1), (H[0] + j * 12 + 6, H[1] + 8)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
                fist(a2, H, B.fr, BONEB, (0, 1))

        def pack(a2):
            a2.tube([(170, 196), (200, 204), (230, 196)], 9, IRON['b'], IRON['d'], smoothc=True)   # the iron collar, under the head
            for x, y in ((166, 236), (236, 230)):   # stitched scars
                a2.line([(x - 14, y - 6), (x + 14, y + 6)], 3, INK)

        def after(a2):
            for s in (-1, 1):   # bone spurs through the shoulders
                for j in range(3):
                    x, y = 200 + s * (40 + j * 14), 186 - j * 6
                    a2.blob([(x - 5, y + 6), (x + s * 8, y - 24, 1), (x + 5, y + 6)], BONE['l'], BONE['d'], None, sharp=True, ink=2)
        f = pic(B, act, pack=pack, after=after)()
        embed(a, f, 320, 392, 200, 220, 1.55, drop_shadow=True)
        a.tube([(232, 292), (408, 292)], 8, LEATH['d'], INK)   # the saddle's girth
        saddle(a, 320, 246, 88, 64)
        rider(a, who, 320, 236, 0.84)
        return a
    return draw


def war_litter(who):
    """40 x 40: a War-litter, a wooden palanquin with a red-draped seat, carried on two poles by four rat warriors, banners at the back"""
    def draw():
        a = Big(640, 640)
        cx, cy = 320, 330
        a.shadow(cx, cy + 10, 260, 250)
        bearers = (((-1, 130), 0), ((1, 130), 1), ((-1, 520), 2), ((1, 520), 0))
        for (s, y), i in bearers:
            B = Skv(i, cloth=RUST, helm='rust')
            sh = 54 * 0.8   # its inner shoulder under the pole

            def act(a2, B, s=s):
                inner = 1 if s < 0 else -1
                H = (200 + inner * 60, 262)
                arm_to(a2, B, inner, H, E=(200 + inner * 82, 236))
                fist(a2, H, B.fr, B.hand, (0, 1))
                blade(a2, B, -inner, (200 - inner * 96, 282), (-inner * 0.2, 1), 70)
            embed(a, pic(B, act)(), cx + s * 128 - s * sh, y, 200, 220, 0.8, drop_shadow=True)
        for s in (-1, 1):   # the poles
            a.tube([(cx + s * 128, 64), (cx + s * 128, 610)], 18, WOOD['b'], WOOD['d'], WOOD['l'])
        for s in (-1, 1):   # banners on poles at the back corners
            a.tube([(cx + s * 118, 214), (cx + s * 118, 150)], 9, WOOD['d'], INK)
            a.blob([(cx + s * 118, 150), (cx + s * 178, 160), (cx + s * 160, 182, 1), (cx + s * 184, 204), (cx + s * 118, 200)], REDG['b'], REDG['d'], REDG['l'], ink=3)
        a.blob([(cx - 120, 200), (cx + 120, 200), (cx + 124, 462), (cx - 124, 462)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)   # the platform
        for y in (250, 300, 350, 400):
            a.line([(cx - 114, y), (cx + 114, y)], 3, WOOD['d'])
        a.blob([(cx - 100, 214), (cx + 100, 214), (cx + 108, 470), (cx, 490, 1), (cx - 108, 470)], REDG['b'], REDG['d'], REDG['l'])   # the drape
        for x in range(-90, 100, 30):
            a.blob([(cx + x - 8, 470 - abs(x) * 0.15), (cx + x, 494 - abs(x) * 0.15, 1), (cx + x + 8, 470 - abs(x) * 0.15)], GOLD['b'], GOLD['d'], None, sharp=True, ink=2)
        a.blob([(cx - 86, 196), (cx + 86, 196), (cx + 70, 250), (cx - 70, 250)], WOOD['d'], INK, WOOD['b'], sharp=True)   # the seat's back
        skull(a, cx, 214, 18, BONE)
        for s in (-1, 1):   # skulls on the front corners
            skull(a, cx + s * 112, 456, 15, BONE)
        rider(a, who, cx, 344, 1.0)
        return a
    return draw


def shrine_cart(a, cx=325, y0=440, y1=1190, spiked=False):
    """a Ratmen shrine's chassis: plank bed between two side beams, a push bar at the back, four big iron-shod wheels"""
    for y in (y0 + 170, y1 - 180):
        for s in (-1, 1):
            x = cx + s * 228
            a.blob([(x - 26, y - 100), (x + 26, y - 100), (x + 30, y + 100), (x - 30, y + 100)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
            for t in (-70, -24, 24, 70):
                a.line([(x - 26, y + t), (x + 26, y + t)], 5, IRON['b'])
            if spiked:
                for t in (-60, 0, 60):
                    a.blob([(x + s * 26, y + t - 10), (x + s * 62, y + t, 1), (x + s * 26, y + t + 10)], METAL['b'], METAL['d'], None, sharp=True, ink=3)
            a.dot(x, y, 14, IRON['l'], ink=3)
    a.blob([(cx - 200, y0), (cx + 200, y0), (cx + 206, y1), (cx - 206, y1)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
    for y in range(y0 + 60, y1, 70):
        a.line([(cx - 196, y), (cx + 196, y)], 4, WOOD['d'])
    for s in (-1, 1):
        a.tube([(cx + s * 200, y0 - 120), (cx + s * 204, y1)], 30, WOOD['d'], INK, WOOD['b'])
    a.tube([(cx - 214, y0 - 116), (cx + 214, y0 - 116)], 22, WOOD['b'], WOOD['d'], WOOD['l'])   # the push bar


def horned_icon(a, x, y, r=40):
    """the Horned Rat's sign on a pole at a shrine's front: a horned rat skull"""
    for s in (-1, 1):
        a.tube([(x + s * r * 0.3, y - r * 0.2), (x + s * r * 1.1, y - r * 0.7), (x + s * r * 1.5, y - r * 0.1), (x + s * r * 1.2, y + r * 0.4)], r * 0.32, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
    a.blob([(x - r * 0.5, y - r * 0.4), (x + r * 0.5, y - r * 0.4), (x + r * 0.3, y + r * 0.7), (x, y + r * 1.0, 1), (x - r * 0.3, y + r * 0.7)], BONE['b'], BONE['d'], BONE['l'])
    for s in (-1, 1):
        a.dot(x + s * r * 0.2, y + r * 0.05, r * 0.12, WARP['l'], ink=2)


def great_bell():
    """50 x 100: the Great Bell, a great bronze bell hung from a beam on a wheeled cart, warp-lightning and sound rings about
    it, a Rat Ogre pushing at the back, the Grey Seer at the front with his staff, the Horned Rat icon before him"""
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 680, 280, 600)
    B = Skv(0, cloth=pal('#8a6a5a', '#4a3226', '#b89a88'), helm='none', fur=pal('#8a6a5a', '#4a3226', '#b89a88'))
    B.aw, B.fr = (46, 38, 30), 20

    def act(a2, B):
        for side, H in ((-1, (150, 300)), (1, (250, 300))):
            arm_to(a2, B, side, H, E=((108, 250) if side < 0 else (292, 250)))
            fist(a2, H, B.fr, B.fur, (0, 1))
    embed(a, pic(B, act)(), cx, 296, 200, 220, 1.5, drop_shadow=True)
    shrine_cart(a, cx, 532, 1190)
    for s in (-1, 1):   # the uprights
        a.blob(ell(cx + s * 170, 720, 30, 30), WOOD['d'], INK, WOOD['b'])
    for r in (300, 250):   # the bell's ringing, in pale rings
        a.raw(f'<ellipse cx="{cx}" cy="720" rx="{r}" ry="{r}" fill="none" stroke="#e8e0b0" stroke-width="7" stroke-dasharray="40 28" opacity="0.8"/>')
    a.blob(ell(cx, 720, 176, 176, 24), BRASS['d'], '#3a2a08', BRASS['b'])   # the rim
    a.blob(ell(cx, 720, 146, 146, 22), BRASS['b'], BRASS['d'], BRASS['l'])   # the shoulder
    a.blob(ell(cx, 720, 84, 84, 18), BRASS['l'], BRASS['d'], '#fff0b8', ink=4)   # the crown
    for i in range(8):   # the Horned Rat's runes round the shoulder
        t = math.radians(i * 45 + 22)
        a.blob(ell(cx + math.cos(t) * 116, 720 + math.sin(t) * 116, 10, 10, 8), WARP['b'], WARP['d'], None, ink=2)
    a.tube([(cx - 214, 720), (cx + 214, 720)], 34, WOOD['b'], WOOD['d'], WOOD['l'])   # the beam it hangs from
    a.blob([(cx - 34, 694), (cx + 34, 694), (cx + 34, 746), (cx - 34, 746)], IRON['b'], IRON['d'], IRON['l'], sharp=True, ink=4)
    for d in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        a.line([(cx + d[0] * 190, 720 + d[1] * 40), (cx + d[0] * 230, 720 + d[1] * 120), (cx + d[0] * 210, 720 + d[1] * 170)], 5, LIGHT)
    a.blob([(cx - 150, 930), (cx + 150, 930), (cx + 150, 1110), (cx - 150, 1110)], REDG['b'], REDG['d'], REDG['l'], sharp=True)   # the seer's dais
    horned_icon(a, cx, 1170, 44)
    rider(a, 'seer', cx, 1010, 1.2)
    return a


def plague_furnace():
    """50 x 100: the Plague Furnace, a great iron cage of burning hexstone and plague hung from a gantry on a spiked cart, green
    fumes billowing, three Plague Monks pushing at the back, the Plaguelord at the front"""
    a = Big(650, 1300)
    cx = 325
    a.shadow(cx, 680, 280, 600)
    for x, i in ((cx - 150, 0), (cx, 2), (cx + 150, 1)):
        embed(a, pusher(i, ROBE, True)(), x, 240, 200, 220, 1.0, drop_shadow=True)
    shrine_cart(a, cx, 440, 1190, spiked=True)
    for s in (-1, 1):   # the gantry: two A-frames
        a.tube([(cx + s * 190, 520), (cx + s * 150, 650), (cx + s * 190, 780)], 26, WOOD['d'], INK, WOOD['b'])
    a.tube([(cx - 170, 650), (cx + 170, 650)], 28, WOOD['b'], WOOD['d'], WOOD['l'])
    for s in (-1, 1):   # the chains
        a.tube([(cx + s * 150, 650), (cx + s * 110, 660)], 8, CHAIN['b'], CHAIN['d'])
    a.blob(ell(cx, 680, 150, 150, 22), IRON['d'], INK, IRON['b'])   # the furnace cage
    a.blob(ell(cx, 680, 120, 120, 20), SMOKE['b'], SMOKE['d'], SMOKE['l'])
    a.blob(ell(cx, 690, 66, 60, 14), '#f4ffb0', SMOKE['b'], '#ffffff', ink=0)
    for t in range(-2, 3):   # the cage bars
        a.line([(cx + t * 46, 680 - math.sqrt(150 ** 2 - (t * 46) ** 2) + 6), (cx + t * 46, 680 + math.sqrt(150 ** 2 - (t * 46) ** 2) - 6)], 12, IRON['b'])
    a.line([(cx - 144, 680), (cx + 144, 680)], 12, IRON['b'])
    for i in range(10):
        t = math.radians(i * 36)
        a.blob([(cx + math.cos(t) * 140 - 8, 680 + math.sin(t) * 140), (cx + math.cos(t) * 178, 680 + math.sin(t) * 178, 1), (cx + math.cos(t) * 140 + 8, 680 + math.sin(t) * 140)],
               METAL['b'], METAL['d'], None, sharp=True, ink=3)
    smoke(a, [(cx + 60, 560), (cx + 120, 500), (cx + 190, 440), (cx + 240, 380)], SMOKE, 60)
    smoke(a, [(cx - 70, 570), (cx - 150, 520), (cx - 220, 470)], SMOKE, 48)
    for s in (-1, 1):   # bells hung on the gantry
        a.dot(cx + s * 196, 530, 22, BRASS['b'], ink=4)
        a.dot(cx + s * 196, 530, 9, BRASS['d'])
    a.blob([(cx - 150, 900), (cx + 150, 900), (cx + 150, 1100), (cx - 150, 1100)], pal('#5a6a3a', '#2e3a1a', '#8a9a6a')['d'], INK, ROBE['b'], sharp=True)
    horned_icon(a, cx, 1170, 44)
    rider(a, 'priest', cx, 1000, 1.2)
    flies(a, 9, 10, cx, 700, 290, 560)
    return a


def on_brood_horror(who):
    """50 x 100: the character in a saddle on the Brood Horror's back"""
    def draw():
        a = brood_horror()
        for s in (-1, 1):
            a.tube([(325 + s * 110, 640), (325 + s * 196, 720), (325 + s * 190, 820)], 14, LEATH['d'], INK)
        saddle(a, 325, 700, 130, 110)
        rider(a, who, 325, 712, 1.3)
        return a
    return draw


for eid, who in (('commanders', 'clawlord'), ('master-moulders-master-moulder', 'moulder'), ('master-moulders-master-mutator', 'mutator'),
                 ('plague-priests', 'priest')):
    add_big(f'tow-skv-{eid}-great-pox-rat', on_pox_rat(who), (20, 40))
for eid, who in (('commanders', 'clawlord'), ('master-moulders-master-moulder', 'moulder'), ('master-moulders-master-mutator', 'mutator')):
    add_big(f'tow-skv-{eid}-gnaw-beast', on_gnaw_beast(who), (50, 75), 1.3)
    add_big(f'tow-skv-{eid}-rat-ogre-bonebreaker', on_bonebreaker(who), (40, 40))
for eid, who in (('commanders', 'clawlord'), ('grey-seer', 'seer')):
    add_big(f'tow-skv-{eid}-war-litter', war_litter(who), (40, 40))
for eid, who in (('commanders', 'clawlord'), ('master-moulders-master-mutator', 'mutator')):
    add_big(f'tow-skv-{eid}-brood-horror', on_brood_horror(who), (50, 100), 1.3)
add_big('tow-skv-grey-seer-great-bell', great_bell, (50, 100), 1.3)
add_big('tow-skv-plague-priests-plaguelord-plague-furnace', plague_furnace, (50, 100), 1.3)

import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('skv', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
