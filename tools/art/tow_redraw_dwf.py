# DWARFS, the gaps (Warhammer Armies Project 9th edition) as TOKENS, prefix dwf. Draws what tow_redraw_dw_token.py
# (prefix dw) left as borrowed stand-ins: the Brewmaster, the Fire Thrower team, Giant Slayers, Doomseekers, Rune
# Guardians and the named characters (Kazador Thunderhorn, Belegar Ironhammer, Grombrindal, Ungrim and Garagrim
# Ironfist, Josef Bugman, Burlok Damminson, Grimm Burloksson). Also the characters on what they ride: a King or
# Thane on an Oathstone, a King on Shieldbearers, Alrik Ranulfsson on his Shieldbearers, Thorgrim Grudgebearer on the
# Throne of Power, a Runelord and Thorek Ironbrow on the Anvil of Doom, the Brewmaster on his Beer Cart.
# Same dwarf figure and palettes as dw (imported). Every key is tow-dwf-<entry id>[-<mount>].
#
#   python3 tools/art/tow_redraw_dwf.py svg ; tools/art/token-svg/shot.sh tools/art/token-dwf <h>
#   python3 tools/art/tow_redraw_dwf.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-dwf-big <h>
#   python3 tools/art/tow_redraw.py write dwf
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, local, limb, fist, arm, legs, torso, haft, sword,
                           round_shield, chain, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, BONE, IRON)
import tow_token_svg as T
from tow_token_svg4 import RH, LH, belt, great_axe_front
from tow_token_lib import Sheet
from tow_humans import BLACKC, STEEL, limb3, left_free, left_shield, back_shield, both_front, flag, horn
from tow_woc_big import Big, embed, fresh, grow, horse, BAY, MANE
from tow_emp_big import wheel_pair
import tow_redraw_dw_token as DW
from tow_redraw_dw_token import Dwarf, RUDDY, BEARDS, DBLUE, KING
from tow_redraw_emp import figure
import tow_redraw_woc as W

SHEET = Sheet(os.path.join(HERE, 'token-dwf'))
BIGS = Sheet(os.path.join(HERE, 'token-dwf-big'))
PX = 10
S25 = (25, 25)

# ---------------------------------------------------------------- colours
MAROON = pal('#7a2a2a', '#3a1010', '#aa5a5a')      # the runesmiths' and hammerers' red
GREEN = pal('#3e5e3a', '#1c3018', '#6e8e66')       # rangers' cloaks, Karak Eight Peaks
PURPLE = pal('#4e3a6a', '#24183a', '#7e6a9a')       # Karak Azul
APRON = pal('#b08a5a', '#6e5230', '#d8b888')
TANK = pal('#c89a3a', '#7a5a16', '#f0d080')
STONE = pal('#9a948a', '#5e5a52', '#c8c2b8')
STONED = pal('#7a756c', '#46423c', '#a8a298')
RUNE = pal('#7ad0ff', '#2a7ab0', '#e0f6ff')
FIRE = pal('#ff7a1a', '#c0300a', '#ffe08a')
SCALEO = pal('#c0581e', '#6e2a0a', '#f09050')      # the Dragon Cloak of Fyrskar
GLIMRIL = pal('#d8dee6', '#8a96a4', '#ffffff')
BEARDS['black'] = pal('#2e2a28', '#121010', '#5a524c')
BEARDS['stone'] = pal('#8a857c', '#504c46', '#b4afa6')
BEARDS['ginger'] = pal('#d0702a', '#7a3a10', '#f0a060')
INKC = '#1c1410'


# ---------------------------------------------------------------- the figure: dw's dwarf with more hats and bodies
class DW2(Dwarf):
    """hat: anything Dwarf draws (round horned crest winged ironbreaker slayer hood), or
    crown | kingcrown | thunder | runehelm | slayercrown | gcrest | bald | cap | brim | goggles | hair | stone;
    beard_len: 1.0 normal, 1.6 down to the knees; paunch: a big belly; bare: a slayer's bare chest"""
    def __init__(self, hat='round', beard='brown', main=DBLUE, plate=STEEL, trim=GOLD, cloak=None, robe=False,
                 beard_len=1.0, paunch=False, bare=False, crest=None, mantle=None, scale=None, skin=RUDDY):
        std = hat in ('round', 'horned', 'crest', 'winged', 'ironbreaker', 'slayer', 'hood')
        super().__init__(hat if std else 'round', beard, main, plate, trim, cloak, robe)
        self.hat2 = None if std else hat
        self.beard_len, self.paunch, self.bare, self.crestp, self.mantle, self.scale = beard_len, paunch, bare, crest or BEARDS['red'], mantle, scale
        self.skin = self.hand = skin
        if bare:
            self.up = self.fore = skin

    def body(self, a):
        if not self.bare and not self.paunch and not self.scale:
            return super().body(a)
        if not self.nolegs:
            legs(a, (176, 262), (224, 262), self.mainc, BLACKC, hipL=(182, 236), hipR=(218, 236), w=34)
        if self.bare:
            torso(a, 200, 212, 88, 58, self.skin)
            for y in (204, 228):   # tattoos
                a.line([(156, y), (182, y + 12)], 5, '#3a5aa8'); a.line([(244, y), (218, y + 12)], 5, '#3a5aa8')
            a.line([(186, 244), (214, 244)], 5, '#3a5aa8')
        elif self.paunch:
            torso(a, 200, 214, 96, 64, self.mainc)
            a.blob(ell(200, 238, 64, 44, 14), self.mainc['b'], self.mainc['d'], self.mainc['l'])     # the belly
            a.blob([(156, 214), (244, 214), (250, 286), (200, 300, 1), (150, 286)], APRON['b'], APRON['d'], APRON['l'], ink=4)
        else:   # scale armour (Glimril scales)
            torso(a, 200, 212, 88, 58, self.mainc)
            sp = self.scale
            a.blob([(140, 196), (260, 196), (250, 254), (200, 266, 1), (150, 254)], sp['b'], sp['d'], sp['l'])
            for j, y in enumerate((208, 224, 240)):
                for i in range(6):
                    a.blob(ell(156 + i * 18 + (j % 2) * 9, y, 7, 6, 8), sp['d'], '#3a4048', None, ink=2)
        belt(a, 256 if self.paunch else 254, 80, LEATH, self.trim)

    def _beard(self, a, x, y, r):
        bp, L = self.beardp, self.beard_len
        a.blob([(x - r * 0.85, y + r * 0.3), (x - r * 0.95 - (L - 1) * 8, y + r * 1.3), (x - r * 0.55, y + r * (1.3 + 1.0 * L)), (x, y + r * (1.3 + 1.3 * L), 1),
                (x + r * 0.55, y + r * (1.3 + 1.0 * L)), (x + r * 0.95 + (L - 1) * 8, y + r * 1.3), (x + r * 0.85, y + r * 0.3)], bp['b'], bp['d'], bp['l'])
        a.line([(x, y + r * 0.9), (x, y + r * (1.0 + 1.3 * L))], 3, bp['d'])
        if L > 1.2:   # braids and gold beard rings down a long beard
            for t in (1.6, 2.2, 2.8):
                if t < 1.2 + 1.3 * L:
                    a.line([(x - r * 0.3, y + r * t), (x + r * 0.3, y + r * t)], 6, GOLD['b'])
        a.blob(ell(x, y + r * 0.42, r * 0.7, r * 0.45, 12), self.skin['b'], self.skin['d'], self.skin['l'])
        a.blob(ell(x, y + r * 0.6, r * 0.2, r * 0.16), self.skin['d'], '#7a4a32', None, ink=3)   # the nose
        eye = '#7ad0ff' if self.hat2 == 'stone' else INKC
        for s in (-1, 1):
            a.dot(x + s * r * 0.3, y + r * 0.38, 3.6 if self.hat2 == 'stone' else 3.2, eye)

    def _shoulders(self, a):
        if self.mantle:   # a cloak worn over the shoulders (reads from above where a back cloak hides)
            m = self.mantle
            a.blob([(110, 176), (150, 160), (200, 168), (250, 160), (290, 176), (300, 214), (270, 206), (200, 214), (130, 206), (100, 214)], m['b'], m['d'], m['l'])
            if m is SCALEO:
                for i in range(9):
                    a.blob(ell(122 + i * 20, 186 + (i % 2) * 6, 8, 7, 8), m['d'], '#3a1404', None, ink=2)
        for s in (-1, 1):
            if self.bare:
                a.blob(ell(200 + s * 70, 192, 30, 24), self.skin['b'], self.skin['d'], self.skin['l'])
                a.line([(200 + s * 56, 206), (200 + s * 84, 206)], 6, GOLD['b'])   # gold armbands
            elif not self.mantle:
                p = self.plate or STEEL
                a.blob(ell(200 + s * 72, 190, 32, 26), self.trim['b'], self.trim['d'], self.trim['l'])
                a.blob(ell(200 + s * 72, 188, 24, 18), p['b'], p['d'], p['l'], ink=3)

    def top(self, a):
        if not self.hat2 and not self.mantle and self.beard_len == 1.0 and not self.bare:
            return super().top(a)
        x, y, r = 200, 184, 34
        self._shoulders(a)
        self._beard(a, x, y, r)
        h = self.hat2 or self.helm
        crest = self.crestp
        if h in ('slayer', 'slayercrown', 'gcrest'):
            a.blob(ell(x, y - r * 0.05, r * 0.8, r * 0.76, 14), self.skin['b'], self.skin['d'], self.skin['l'])
            if h == 'gcrest':   # the Giant Slayers: a towering, wide crest, its tips bleached
                a.blob([(x - 16, y + r * 0.3), (x - 22, y - r * 0.8), (x, y - r * 2.4, 1), (x + 22, y - r * 0.8), (x + 16, y + r * 0.3)], crest['b'], crest['d'], crest['l'])
                a.blob([(x - 9, y - r * 1.2), (x, y - r * 2.3, 1), (x + 9, y - r * 1.2)], '#f4dc94', '#c0a050', None, ink=3)
            else:
                a.blob([(x - 12, y + r * 0.3), (x - 15, y - r * 0.6), (x, y - r * 1.95, 1), (x + 15, y - r * 0.6), (x + 12, y + r * 0.3)], crest['b'], crest['d'], crest['l'])
            if h == 'slayercrown':   # the Slayer Crown: a gold ring round the crest, spikes up
                a.tube([(x - r * 0.78, y - r * 0.1), (x - r * 0.4, y - r * 0.55), (x + r * 0.4, y - r * 0.55), (x + r * 0.78, y - r * 0.1)], 10, GOLD['b'], GOLD['d'], GOLD['l'], smoothc=True)
                for px_ in (-0.62, -0.25, 0.25, 0.62):
                    a.blob([(x + r * px_ - 7, y - r * 0.4), (x + r * px_, y - r * 0.95, 1), (x + r * px_ + 7, y - r * 0.4)], GOLD['b'], GOLD['d'], None, ink=3)
            return
        if h == 'bald':
            a.blob(ell(x, y - r * 0.05, r * 0.8, r * 0.76, 14), self.skin['b'], self.skin['d'], self.skin['l'])
            return
        if h == 'hair':   # bare head, a short brush of hair, brass goggles pushed up
            a.blob(ell(x, y - r * 0.3, r * 0.8, r * 0.62, 14), BEARDS['brown']['b'], BEARDS['brown']['d'], BEARDS['brown']['l'])
            a.line([(x - r * 0.78, y - r * 0.35), (x + r * 0.78, y - r * 0.35)], 5, LEATH['d'])
            for s in (-1, 1):
                a.dot(x + s * 15, y - r * 0.4, 11, BRASS['b'], ink=3); a.dot(x + s * 15, y - r * 0.4, 6, '#9ad0e0')
            return
        if h == 'cap':   # a brewer's floppy cloth cap
            a.blob(ell(x, y - r * 0.08, r * 0.95, r * 0.86, 14), APRON['b'], APRON['d'], APRON['l'])
            a.blob(ell(x + r * 0.25, y - r * 0.7, r * 0.55, r * 0.4, 12), APRON['b'], APRON['d'], APRON['l'], ink=3)
            a.line([(x - r * 0.88, y + r * 0.1), (x + r * 0.88, y + r * 0.1)], 7, MAROON['b'])
            return
        if h == 'brim':   # a broad-brimmed leather hat (Bugman)
            a.blob(ell(x, y - r * 0.05, r * 1.55, r * 1.25, 18), LEATH['b'], LEATH['d'], LEATH['l'])
            a.blob(ell(x, y - r * 0.15, r * 0.8, r * 0.72, 14), LEATH['d'], '#2a1a0a', LEATH['b'], ink=3)
            a.line([(x - r * 0.78, y + r * 0.05), (x + r * 0.78, y + r * 0.05)], 6, GREEN['b'])
            return
        if h == 'stone':   # a carved stone helm with a glowing rune
            a.blob(ell(x, y - r * 0.08, r * 0.95, r * 0.9, 16), STONE['b'], STONE['d'], STONE['l'])
            a.line([(x - r * 0.8, y + r * 0.1), (x + r * 0.8, y + r * 0.1)], 6, STONED['d'])
            a.blob([(x - 8, y - r * 0.2), (x, y - r * 0.75, 1), (x + 8, y - r * 0.2), (x, y - r * 0.4)], RUNE['b'], RUNE['d'], RUNE['l'], ink=2)
            return
        # metal helms
        a.blob(ell(x, y - r * 0.08, r * 0.92, r * 0.86, 16), STEEL['b'], STEEL['d'], STEEL['l'])
        a.line([(x, y - r * 0.9), (x, y + r * 0.5)], 7, GOLD['b'])
        a.line([(x - r * 0.8, y + r * 0.1), (x + r * 0.8, y + r * 0.1)], 6, GOLD['b'])
        if h in ('crown', 'kingcrown', 'thunder'):   # a gold crown round the helm, points out
            a.tube([(x - r * 0.86, y + r * 0.05), (x - r * 0.5, y - r * 0.5), (x + r * 0.5, y - r * 0.5), (x + r * 0.86, y + r * 0.05)], 11, GOLD['b'], GOLD['d'], GOLD['l'], smoothc=True)
            for px_ in (-0.7, -0.35, 0, 0.35, 0.7):
                a.blob([(x + r * px_ - 8, y - r * 0.4 + abs(px_) * 14), (x + r * px_, y - r * 1.0 + abs(px_) * 14, 1), (x + r * px_ + 8, y - r * 0.4 + abs(px_) * 14)], GOLD['b'], GOLD['d'], None, ink=3)
            a.dot(x, y - r * 0.5, 6, '#c0202a', ink=2)
        if h == 'kingcrown':   # and gold wings (Belegar)
            for s in (-1, 1):
                a.blob([(x + s * r * 0.75, y), (x + s * r * 1.6, y - r * 0.6, 1), (x + s * r * 1.35, y - r * 0.15), (x + s * r * 1.7, y + r * 0.1, 1), (x + s * r * 0.9, y + r * 0.35)],
                       GOLD['b'], GOLD['d'], GOLD['l'])
        if h == 'thunder':   # great curling horns (Kazador)
            for s in (-1, 1):
                a.tube([(x + s * r * 0.7, y - r * 0.1), (x + s * r * 1.45, y - r * 0.45), (x + s * r * 1.8, y + r * 0.1), (x + s * r * 1.55, y + r * 0.6)], 13,
                       BONE['b'], BONE['d'], BONE['l'], smoothc=True)
        if h == 'runehelm':   # the Rune Helm of Zhufbar: tall gold wings and a crest
            for s in (-1, 1):
                a.blob([(x + s * r * 0.7, y), (x + s * r * 1.3, y - r * 1.0, 1), (x + s * r * 1.15, y - r * 0.3), (x + s * r * 1.65, y - r * 0.25, 1), (x + s * r * 0.9, y + r * 0.35)],
                       GOLD['b'], GOLD['d'], GOLD['l'])
            a.blob([(x - 9, y + r * 0.2), (x - 12, y - r * 0.9), (x, y - r * 1.6, 1), (x + 12, y - r * 0.9), (x + 9, y + r * 0.2)], GLIMRIL['b'], GLIMRIL['d'], GLIMRIL['l'])
            a.dot(x, y - r * 0.35, 6, RUNE['b'], ink=2)
        if h == 'goggles':   # brass goggles on the brow of an engineer's helm
            for s in (-1, 1):
                a.dot(x + s * 15, y + r * 0.02, 12, BRASS['b'], ink=3); a.dot(x + s * 15, y + r * 0.02, 7, '#9ad0e0')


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


# ---------------------------------------------------------------- weapons and hands
def hammer_r(a, B, head=GOLD, size=1.0, glow=None, haftp=WOOD, H=(98, 286)):
    limb3(a, B, (134, 194), (92, 238), H)
    u = unit((-0.15, 1))
    haft(a, add(H, u, -24), add(H, u, 80 * size), 12, haftp)
    f = local(add(H, u, 80 * size), u, 1)
    a.blob([(*f(-18, -32 * size), 1), (*f(18, -32 * size), 1), (*f(18, 32 * size), 1), (*f(-18, 32 * size), 1)], head['b'], head['d'], head['l'], sharp=True)
    if glow:
        a.blob(ell(*f(0, 0), 10, 10, 10), glow['b'], glow['d'], glow['l'], ink=3)
    fist(a, H, B.fr, B.hand, (0, 1))


def axe_r(a, B, size=0.95, p=METAL, glow=None):
    H = (96, 286)
    limb3(a, B, (132, 194), (90, 238), H)
    haft(a, (H[0] + 6, H[1] - 24), (H[0] - 12, H[1] + 66), 11)
    T.axe_head(a, (H[0] - 8, H[1] + 52), unit((-0.2, 1)), 1, size, p)
    if glow:
        a.dot(H[0] - 12, H[1] + 78, 7, glow['b'], ink=2)
    fist(a, H, B.fr, B.hand, (0, 1))


def tankard(a, B, H=(284, 284)):
    """the left hand holding up a foaming tankard"""
    limb3(a, B, (266, 194), (304, 240), H)
    a.blob([(H[0] - 22, H[1] - 4), (H[0] + 22, H[1] - 4), (H[0] + 20, H[1] + 44), (H[0] - 20, H[1] + 44)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
    for yy in (H[1] + 6, H[1] + 34):
        a.line([(H[0] - 21, yy), (H[0] + 21, yy)], 5, BRASS['b'])
    a.blob(ell(H[0], H[1] + 46, 24, 12, 12), '#f4ecd8', '#c8bca0', '#ffffff', ink=3)   # the foam
    fist(a, H, B.fr, B.hand, (0, 1))


def keg_back(a, B, x=200, y=120, r=46):
    a.blob(ell(x, y, r, r * 0.8, 14), WOOD['l'], WOOD['d'], WOOD['b'])
    a.raw(f'<ellipse cx="{x}" cy="{y}" rx="{r * 0.72:.0f}" ry="{r * 0.56:.0f}" fill="none" stroke="#3a3a3a" stroke-width="6"/>')
    a.dot(x, y, 7, BRASS['b'], ink=2)


def paired_axes(a, B, p=METAL, size=0.85, glow=None):
    for S_, E, H, side, d in (((132, 194), (92, 240), (112, 286), 1, (-0.25, 1)), ((268, 194), (308, 240), (288, 286), -1, (0.25, 1))):
        limb3(a, B, S_, E, H)
        u = unit(d)
        haft(a, add(H, u, -24), add(H, u, 66), 11)
        T.axe_head(a, add(H, u, 52), u, side, size, p)
        if glow:
            a.dot(*add(H, u, 74), 6, glow['b'], ink=2)
        fist(a, H, B.fr, B.hand, (0, 1))


def great_axe(a, B, p=METAL, size=1.15):
    both_front(a, B, lambda: great_axe_front(a, p, WOOD, size))


def great_hammer(a, B, head=STEEL, glow=None):
    def w():
        u = unit(V(RH, LH))
        A_ = add(RH, u, -50); E_ = add(LH, u, 70)
        haft(a, A_, E_, 14, WOOD, wraps=(0.12,))
        f = local(add(LH, u, 70), u, 1)
        a.blob([(*f(-22, -40), 1), (*f(22, -40), 1), (*f(22, 44), 1), (*f(-22, 44), 1)], head['b'], head['d'], head['l'], sharp=True)
        if glow:
            a.blob(ell(*f(0, 2), 11, 11, 10), glow['b'], glow['d'], glow['l'], ink=3)
    both_front(a, B, w)


def cmd_kit(B, weapon, shield=False, role=None):
    return figure(B, weapon, shield, role)


# ================================================================ regiments
def regiment(base, looks, kits, roles=None, size=S25, maker=None, ov=1.6, canvas_=(400, 400)):
    """kits = [(maker_arg, suffix)]; the first is the main picture; mix looks for every kit; roles = {role: draw(B)}"""
    for arg, suf in kits:
        SHEET.add(base + suf, maker(looks[0], arg), size, ov, canvas_)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{base}{suf}#v{i}', maker(L, arg), size, ov, canvas_)
    for role, fn in (roles or {}).items():
        SHEET.add(f'{base}-{role}', fn, size, ov, canvas_)


def necklace(a, B):   # a string of giant's teeth across the chest
    pts = [(150, 214), (176, 236), (200, 244), (224, 236), (250, 214)]
    a.line(pts, 3, '#3a2a1a', smoothc=True)
    for x, y in pts[1:-1] + [(162, 226), (238, 226)]:
        a.blob([(x - 6, y - 2), (x, y + 16, 1), (x + 6, y - 2)], BONE['l'], BONE['d'], None, ink=2)


# ---- Giant Slayers: towering bleached crests, giant's-tooth necklaces, axes / paired / great axes
GSL = [DW2('gcrest', 'red', plate=None, bare=True, crest=BEARDS['ginger']), DW2('gcrest', 'blond', plate=None, bare=True, crest=BEARDS['red']),
       DW2('gcrest', 'brown', plate=None, bare=True, crest=BEARDS['ginger'])]


def gs_kit(B, weapon):
    act = {'axe': lambda a, B: (axe_r(a, B), left_free(a, B)), 'paired': paired_axes, 'great': lambda a, B: great_axe(a, B, METAL, 1.3)}[weapon]
    return pic(B, act, pre=necklace)


GSC = DW2('gcrest', 'white', plate=None, bare=True, crest=BEARDS['ginger'])
regiment('tow-dwf-giant-slayers', GSL, [('axe', ''), ('paired', '-paired'), ('great', '-great')], maker=gs_kit,
         roles={'champion': pic(GSC, lambda a, B: great_axe(a, B, GOLD, 1.35), pre=necklace),
                'standard': pic(GSL[0], lambda a, B: (axe_r(a, B), left_free(a, B)), pre=necklace, flagp=(SCALEO, None)),
                'musician': pic(GSL[1], lambda a, B: (axe_r(a, B), horn(a, B)), pre=necklace)})


# ---- Doomseekers: a lone slayer whirling two axes on chains, the air round him blurred
def doomseeker_act(a, B):
    a.raw('<circle cx="200" cy="220" r="176" fill="none" stroke="#c8c8c8" stroke-width="5" stroke-dasharray="40 26" opacity="0.9"/>')
    for S_, E, H, end, side in (((132, 194), (88, 214), (66, 236), (44, 330), 1), ((268, 194), (312, 214), (334, 236), (356, 120), -1)):
        limb3(a, B, S_, E, H)
        chain(a, [H, ((H[0] + end[0]) / 2, (H[1] + end[1]) / 2 + 10 * side), end], METAL, 7)
        u = unit(V(H, end))
        T.axe_head(a, end, perp(u) if side > 0 else (-perp(u)[0], -perp(u)[1]), side, 1.0)
        fist(a, H, B.fr, B.hand, (0, 1))


DOOM = [DW2('slayer', 'red', plate=None, bare=True, crest=BEARDS['ginger']), DW2('slayer', 'black', plate=None, bare=True, crest=BEARDS['red']),
        DW2('slayer', 'blond', plate=None, bare=True, crest=BEARDS['ginger'])]
regiment('tow-dwf-doomseekers', DOOM, [(None, '')], maker=lambda B, _: pic(B, doomseeker_act))


# ---- Rune Guardians: animated stone dwarfs, glowing runes, 40 x 40 (ogre-size canvas 640)
class Guardian(DW2):
    def body(self, a):
        if not self.nolegs:
            legs(a, (176, 262), (224, 262), STONED, STONED, hipL=(182, 236), hipR=(218, 236), w=36)
        torso(a, 200, 212, 92, 60, STONE)
        a.blob([(138, 196), (262, 196), (252, 254), (200, 268, 1), (148, 254)], STONED['b'], STONED['d'], STONED['l'])
        for pts in ([(170, 206), (200, 236), (230, 206)], [(200, 236), (200, 262)], [(166, 248), (234, 248)]):   # the runes, glowing
            a.line(pts, 16, RUNE['d'], opacity=0.6)
            a.line(pts, 9, RUNE['b'])
            a.line(pts, 3, RUNE['l'])
        belt(a, 256, 84, STONED, RUNE)


def guard_runes(a, B):
    """glowing runes cut into the beard and the shoulder stones"""
    for pts in ([(186, 226), (200, 244), (214, 226)], [(200, 244), (200, 262)], [(122, 182), (134, 196), (122, 208)], [(278, 182), (266, 196), (278, 208)]):
        a.line(pts, 14, RUNE['d'], opacity=0.6)
        a.line(pts, 8, RUNE['b'])
        a.line(pts, 3, RUNE['l'])


def guardian(B, weapon):
    def draw():
        a = Big(640, 640)
        a.shadow(320, 340, 230, 200)
        if weapon == 'paired':
            act = lambda a_, B_: paired_axes(a_, B_, STONE, 0.95, RUNE)
        else:
            act = lambda a_, B_: great_hammer(a_, B_, STONED, RUNE)
        f = pic(B, act, after=guard_runes)()
        embed(a, f, 320, 330, 200, 220, 1.5, drop_shadow=True)
        return a
    return draw


def mk_guard(beard_len=1.0, plate=STONED):
    G = Guardian('stone', 'stone', main=STONE, plate=plate, trim=RUNE, skin=STONE, beard_len=beard_len)
    G.up = G.fore = STONE
    G.hand = STONED
    G.gaunt = None
    return G


RG = [mk_guard(1.0), mk_guard(1.3)]
regiment('tow-dwf-rune-guardians', RG, [('paired', ''), ('paired', '-paired'), ('great', '-great')], size=(40, 40), maker=guardian, canvas_=(640, 640))


# ================================================================ characters on foot
CH = {}   # entry id -> (B, draw): the drawing a mounted picture embeds again


def char(eid, B, act, back=None, after=None, pre=None, sheet=True, flagp=None):
    f = pic(B, act, back, after, pre, flagp)
    CH[eid] = (B, f)
    if sheet:
        SHEET.add(f'tow-dwf-{eid}', f, S25)
    return f


# ---- the Brewmaster: a big-bellied dwarf in a leather apron and a floppy cap, a mallet and a foaming tankard, a keg on his back
BREW = DW2('cap', 'ginger', main=pal('#6a5a3a', '#3a2e18', '#9a8a68'), plate=None, paunch=True, beard_len=1.2)
char('brewmaster', BREW, lambda a, B: (hammer_r(a, B, WOOD, 0.85), tankard(a, B)), back=lambda a, B: keg_back(a, B))
SHEET.add('tow-dwf-brewmaster-great', pic(BREW, lambda a, B: great_axe(a, B), back=lambda a, B: keg_back(a, B)), S25)


# ---- Kazador Thunderhorn, King of Karak Azul: a crowned helm with great curled horns, a black beard, purple,
#      the Hammer of Karak Azul (a great gold-headed rune hammer), the Thunderhorn slung across his back
def thunderhorn(a, B):
    a.tube([(120, 150), (170, 110), (236, 100), (290, 120)], 18, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
    a.blob(ell(296, 126, 22, 18, 12), BONE['b'], BONE['d'], BONE['l'])
    a.blob(ell(298, 128, 12, 9, 10), '#2a1a0a', '#000', None, ink=3)
    for t in ((150, 124), (210, 100), (262, 108)):
        a.dot(*t, 8, GOLD['b'], ink=2)


KAZ = DW2('thunder', 'black', main=PURPLE, plate=STEEL, trim=GOLD, beard_len=1.3)
char('kazador-thunderhorn', KAZ, lambda a, B: (hammer_r(a, B, GOLD, 1.25, RUNE), left_free(a, B)), back=thunderhorn)


# ---- Belegar Ironhammer, King of the Eight Peaks: winged crown-helm, brown beard, green, the Hammer of Angrund,
#      the Shield of Defiance (big, gold-rimmed, an eight-pointed star of the Eight Peaks)
def defiance(a, B):
    limb3(a, B, (266, 194), (300, 238), (268, 270), gaunt=False)
    round_shield(a, (282, 278), 62, -20, GREEN, GOLD, GOLD, squash=0.64, thick=10)
    for k in range(8):
        t = k * math.pi / 4
        a.line([(282, 278), (282 + 34 * math.cos(t), 278 + 22 * math.sin(t))], 5, GOLD['b'])
    a.dot(282, 278, 8, RUNE['b'], ink=2)


BEL = DW2('kingcrown', 'brown', main=GREEN, plate=STEEL, trim=GOLD, beard_len=1.2)
char('belegar-ironhammer', BEL, lambda a, B: (hammer_r(a, B, STEEL, 1.1, RUNE), defiance(a, B)))


# ---- Grombrindal, the White Dwarf: the Rune Helm of Zhufbar (tall wings, a white crest), a snow-white beard to his
#      knees, Glimril scale armour, the white Rune Cloak of Valaya over his shoulders, the Rune Axe of Grimnir
GROM = DW2('runehelm', 'white', main=pal('#d8d4cc', '#9a968e', '#f4f2ee'), plate=GLIMRIL, trim=GOLD, beard_len=1.8,
           scale=GLIMRIL, mantle=pal('#eeeae2', '#aeaaa2', '#ffffff'))
char('grombrindal', GROM, lambda a, B: (axe_r(a, B, 1.15, GLIMRIL, RUNE), left_free(a, B)))


# ---- Ungrim Ironfist, the Slayer King: the Slayer Crown round his crest, the Dragon Cloak of Fyrskar (orange scales)
#      over his shoulders, the Axe of Dargo (a great axe with a gold blade)
UNG = DW2('slayercrown', 'red', plate=None, bare=True, crest=BEARDS['ginger'], mantle=SCALEO, beard_len=1.3)
char('ungrim-ironfist', UNG, lambda a, B: great_axe(a, B, GOLD, 1.35))


# ---- Garagrim Ironfist, the War-mourner: a slayer with a black beard and a tall crest, the two Axes of Kadrin
#      (gold-edged, rune-glowing)
GAR = DW2('slayer', 'black', plate=None, bare=True, crest=BEARDS['ginger'], beard_len=1.1)
char('garagrim-ironfist', GAR, lambda a, B: paired_axes(a, B, GOLD, 0.95, FIRE), pre=lambda a, B: a.tube([(150, 214), (250, 214)], 8, LEATH['b'], LEATH['d']))


# ---- Josef Bugman, the master brewer: a broad-brimmed hat, blond beard, a ranger's green, Ol' Trustworthy, his tankard,
#      a keg on his back
BUG = DW2('brim', 'blond', main=GREEN, plate=STEEL, trim=BRASS, beard_len=1.2)
char('josef-bugman', BUG, lambda a, B: (axe_r(a, B, 1.0, METAL, RUNE), tankard(a, B)), back=lambda a, B: keg_back(a, B, 200, 112, 50))


# ---- Burlok Damminson, the Engineer Guildmaster: goggles on his helm, leather, the Furnace Hammer (its head glowing),
#      the brass New-matic Constrictor Arm with a pincer claw
def constrictor(a, B):
    S_, E, H = (268, 194), (316, 236), (300, 290)
    for P, Q in ((S_, E), (E, H)):
        a.tube([P, Q], 26, BRASS['b'], BRASS['d'], BRASS['l'])
    for P in (S_, E):
        a.blob(ell(*P, 18, 18, 10), IRON['b'], IRON['d'], IRON['l'])
    for s in (-1, 1):   # the pincer jaws
        a.tube([H, (H[0] + s * 22, H[1] + 30), (H[0] + s * 8, H[1] + 54)], 10, IRON['b'], IRON['d'], IRON['l'], smoothc=True)
    a.blob(ell(*H, 14, 14, 10), BRASS['b'], BRASS['d'], BRASS['l'])


BURL = DW2('goggles', 'brown', main=LEATH, plate=STEEL, trim=BRASS, beard_len=1.2)
char('burlok-damminson', BURL, lambda a, B: (hammer_r(a, B, IRON, 1.1, FIRE), constrictor(a, B)))


# ---- Grimm Burloksson, the upstart engineer: bare-headed, goggles up, a short black beard, the Grudge-raker (a stubby
#      many-barrelled gun) held forward, the toothed Cog Axe on his back
def grudge_raker(a, B):
    limb3(a, B, (134, 194), (130, 246), (174, 262))
    limb3(a, B, (266, 194), (246, 262), (196, 316))
    a.tube([(178, 236), (186, 300)], 20, WOOD['b'], WOOD['d'], WOOD['l'])
    for dx in (-14, 0, 14):
        a.tube([(186 + dx * 0.5, 296), (190 + dx, 380)], 11, IRON['b'], IRON['d'], IRON['l'])
        a.blob(ell(190 + dx, 384, 6, 4), '#0b0b0b', '#000', None, ink=2)
    a.line([(172, 330), (208, 330)], 8, BRASS['b'])
    fist(a, (174, 262), B.fr, B.hand, (0, 1)); fist(a, (196, 316), B.fr, B.hand, (0, 1))


def cog_axe(a, B):
    haft(a, (130, 80), (270, 150), 10, WOOD)
    cx, cy, r = 278, 154, 30
    pts = []
    for i in range(16):
        t = i * math.pi / 8
        rr = r + (8 if i % 2 == 0 else 0)
        pts.append((cx + rr * math.cos(t), cy + rr * math.sin(t)))
    a.blob(pts, METAL['b'], METAL['d'], METAL['l'], sharp=True)
    a.dot(cx, cy, 9, BRASS['b'], ink=2)


GRIMM = DW2('hair', 'red', main=pal('#5a4a3a', '#2a2018', '#8a7a68'), plate=STEEL, trim=BRASS, beard_len=0.8)
char('grimm-burloksson', GRIMM, grudge_raker, back=cog_axe)


# ---- the riders: a King (dw's KING look), a Thane, a Runelord (dw's runesmith look), Alrik, Thorgrim, Thorek
def king_act(weapon):
    return {'axe': lambda a, B: (W.right_axe(a, B, 0.85), left_shield(a, B)), 'great': lambda a, B: great_axe(a, B, METAL, 1.1)}[weapon]


CH['lords-king'] = (KING, pic(KING, king_act('axe')))
CH['lords-king-great'] = (KING, pic(KING, king_act('great')))
THANE = Dwarf('horned', 'red', cloak=DBLUE)
CH['lords-thane'] = (THANE, pic(THANE, king_act('axe')))
CH['lords-thane-great'] = (THANE, pic(THANE, king_act('great')))
RUNEL = DW2('crest', 'grey', main=MAROON, plate=STEEL, trim=GOLD, beard_len=1.3)
CH['runesmiths-runelord'] = (RUNEL, pic(RUNEL, lambda a, B: (hammer_r(a, B, GOLD, 1.1, RUNE), left_free(a, B))))
# Alrik Ranulfsson, King of Karak Hirn: a horned crown-helm, an ash-blond beard, crimson, Hrappi-klad (heavy armour),
# the Axe of Retribution (a great axe)
ALR = DW2('crown', 'grey', main=pal('#8a1e16', '#46080a', '#c0504a'), plate=STEEL, trim=GOLD, beard_len=1.3)
CH['alrik-ranulfsson'] = (ALR, pic(ALR, lambda a, B: great_axe(a, B, GLIMRIL, 1.25)))
# Thorgrim Grudgebearer: the Dragon Crown of Karaz, a white beard, blue and gold, the Axe of Grimnir
THOR = DW2('crown', 'white', main=DBLUE, plate=GLIMRIL, trim=GOLD, beard_len=1.6, mantle=pal('#a01e1e', '#5a0a0a', '#d0504a'))
# Thorek Ironbrow: a huge white beard, a bare head with a rune band, maroon, Klad Brakak (a rune hammer)
THOREK = DW2('bald', 'white', main=MAROON, plate=STEEL, trim=GOLD, beard_len=1.8)


def dragon_crown(a, B):
    """the Dragon Crown of Karaz: gold dragon wings spread from the crown"""
    x, y, r = 200, 184, 34
    for s in (-1, 1):
        a.blob([(x + s * r * 0.7, y - r * 0.3), (x + s * r * 1.5, y - r * 1.2, 1), (x + s * r * 1.45, y - r * 0.7), (x + s * r * 2.0, y - r * 0.6, 1),
                (x + s * r * 1.5, y - r * 0.2), (x + s * r * 1.9, y + r * 0.1, 1), (x + s * r * 0.9, y + r * 0.25)], GOLD['b'], GOLD['d'], GOLD['l'])
    a.blob([(x - 10, y - r * 0.6), (x, y - r * 1.35, 1), (x + 10, y - r * 0.6)], GOLD['b'], GOLD['d'], GOLD['l'], ink=3)   # the dragon's head
    a.dot(x, y - r * 0.85, 4, '#c0202a')


def rune_band(a, B):
    a.tube([(200 - 26, 172), (200, 166), (200 + 26, 172)], 7, GOLD['b'], GOLD['d'], smoothc=True)
    a.dot(200, 167, 5, RUNE['b'], ink=2)


CH['thorgrim-grudgebearer'] = (THOR, pic(THOR, lambda a, B: great_axe(a, B, GOLD, 1.3), after=dragon_crown))
CH['thorek-ironbrow'] = (THOREK, pic(THOREK, lambda a, B: (hammer_r(a, B, IRON, 1.2, RUNE), left_free(a, B)), after=rune_band))


# ---- a King or Thane standing on an Oathstone: a carved rune-stone plinth under his feet (25 x 25)
def oathstone(eid):
    def draw():
        a = Art(); a.shadow(200, 216, 176, 150)
        pts = [(200 + 168 * math.cos(t), 212 + 140 * math.sin(t)) for t in [k * math.pi / 4 + math.pi / 8 for k in range(8)]]
        a.blob(pts, STONE['b'], STONE['d'], STONE['l'], sharp=True)
        pts2 = [(200 + 140 * math.cos(t), 206 + 114 * math.sin(t)) for t in [k * math.pi / 4 + math.pi / 8 for k in range(8)]]
        a.blob(pts2, STONED['b'], STONED['d'], STONED['l'], sharp=True, ink=3)
        for t in [k * math.pi / 4 for k in range(8)]:   # runes cut round its rim
            cx, cy = 200 + 154 * math.cos(t), 210 + 127 * math.sin(t)
            a.line([(cx - 7, cy - 6), (cx, cy + 6), (cx + 7, cy - 6)], 4, GOLD['b'])
        B, f = CH[eid]
        embed(a, f(), 200, 214, 200, 220, 0.86, drop_shadow=True)
        return a
    return draw


for who in ('king', 'thane'):
    SHEET.add(f'tow-dwf-lords-{who}-oathstone', oathstone(f'lords-{who}'), S25)
    SHEET.add(f'tow-dwf-lords-{who}-oathstone-great', oathstone(f'lords-{who}-great'), S25)


# ---- Thorek Ironbrow at the Anvil of Doom: drawn for his fielded 20 x 20 base (overhang 1.8, 450 px): the anvil in
#      front of him, Kraggi with his forge at the side, two Anvil Guards behind
def ride(a, eid, cx, cy, k=1.0):
    """embed character eid's drawing, legs off, as a rider"""
    B, f = CH[eid]
    B.nolegs = True
    try:
        art = f()
    finally:
        B.nolegs = False
    embed(a, art, cx, cy, 200, 220, k, drop_shadow=True)


def anvil_block(a, cx, cy, k=1.0):
    """the Anvil of Doom itself, glowing rune on its face, horn out to the front-left"""
    K = lambda dx, dy: (cx + dx * k, cy + dy * k)
    a.blob([K(-110, -60), K(110, -60), K(90, 70), K(-90, 70)], STONE['b'], STONE['d'], STONE['l'], sharp=True)   # its stone foot
    a.blob([K(-90, -40), K(90, -40), K(70, 50), K(-70, 50)], IRON['b'], IRON['d'], IRON['l'], sharp=True)
    a.blob([K(-70, 0), (*K(-150, 20), 1), K(-70, 36)], IRON['b'], IRON['d'], None, sharp=True)
    a.blob(ell(*K(0, 4), 30 * k, 22 * k, 12), RUNE['b'], RUNE['d'], RUNE['l'])
    a.blob(ell(*K(0, 4), 13 * k, 9 * k, 10), '#ffffff', RUNE['b'], None, ink=0)
    for dx, dy, ex, ey in ((30, -10, 80, -50), (-20, 20, -70, 60), (24, 24, 70, 64)):   # sparks of power
        a.line([K(dx, dy), K((dx + ex) / 2 + 10, (dy + ey) / 2 - 6), K(ex, ey)], 4 * k, '#bff0ff')


def guard(beard):
    G = Dwarf('crest', beard, main=MAROON)
    G.nolegs = True
    return G


def thorek():
    a = Big(450, 450)
    cx = 225
    a.shadow(cx, 240, 200, 180)
    a.blob(ell(cx, 236, 196, 176, 16), STONED['b'], STONED['d'], STONED['l'])   # the stone platform
    for gx, b in ((96, 'grey'), (354, 'brown')):
        embed(a, figure(guard(b), 'hammer', False)(), gx, 110, 200, 220, 0.5, drop_shadow=True)
    ride(a, 'thorek-ironbrow', cx, 200, 0.82)
    anvil_block(a, cx, 350, 0.62)
    # Kraggi with his little forge and tongs at the right
    a.blob(ell(390, 270, 34, 30, 12), IRON['b'], IRON['d'], IRON['l'])
    a.blob(ell(390, 268, 18, 15, 10), FIRE['b'], FIRE['d'], FIRE['l'], ink=2)
    K = Dwarf('round', 'blond', main=LEATH, plate=None)
    K.nolegs = True
    embed(a, figure(K, 'hammer', False)(), 360, 340, 200, 220, 0.46, drop_shadow=True)
    return a


SHEET.add('tow-dwf-thorek-ironbrow', lambda: thorek(), S25, 1.8, (450, 450))


# ================================================================ BIG sheet (10 px per mm)
def canvas(base, ov):
    return round(base[0] * ov * PX), round(base[1] * ov * PX)


def add_big(key, fn, base, ov=1.3, size=None):
    BIGS.add(key, fn, base, ov, size or canvas(base, ov))


# ---- the Fire Thrower team, 25 x 50 (fielded 20 x 40): the gunner in front aims the brass nozzle, the dwarf behind
#      carries the fuel tank, a hose between them
FT = [Dwarf('round', 'brown', main=DBLUE), Dwarf('horned', 'red', main=DBLUE)]


def nozzle_act(a, B):
    limb3(a, B, (134, 194), (130, 246), (176, 262))
    limb3(a, B, (266, 194), (246, 262), (196, 316))
    a.tube([(184, 236), (190, 300)], 18, BRASS['b'], BRASS['d'], BRASS['l'])
    a.tube([(190, 296), (196, 372)], 13, IRON['b'], IRON['d'], IRON['l'])
    a.blob(ell(196, 378, 16, 10, 10), BRASS['b'], BRASS['d'], BRASS['l'])
    a.blob([(184, 384), (196, 420, 1), (208, 384)], FIRE['b'], FIRE['d'], FIRE['l'], ink=2)   # the pilot flame
    fist(a, (176, 262), B.fr, B.hand, (0, 1)); fist(a, (196, 316), B.fr, B.hand, (0, 1))


def tank_act(a, B):
    for S_, E, H in (((134, 194), (112, 246), (150, 290)), ((266, 194), (288, 246), (250, 290))):
        limb3(a, B, S_, E, H)
    a.blob([(140, 262), (260, 262), (262, 340), (138, 340)], TANK['b'], TANK['d'], TANK['l'])   # the tank, held before him
    for yy in (280, 322):
        a.line([(140, yy), (260, yy)], 6, IRON['d'])
    a.blob(ell(200, 300, 14, 14, 10), IRON['b'], IRON['d'], None, ink=3)   # the valve
    fist(a, (150, 290), B.fr, B.hand, (0, 1)); fist(a, (250, 290), B.fr, B.hand, (0, 1))


def fire_thrower():
    a = Big(400, 800)
    a.shadow(200, 400, 160, 330)
    f2 = pic(FT[1], tank_act)()
    embed(a, f2, 200, 230, 200, 220, 0.95, drop_shadow=True)
    a.tube([(200, 330), (250, 420), (250, 500), (212, 560)], 12, LEATH['b'], LEATH['d'], LEATH['l'], smoothc=True)   # the hose
    f1 = pic(FT[0], nozzle_act)()
    embed(a, f1, 200, 500, 200, 220, 1.0, drop_shadow=True)
    return a


SHEET.add('tow-dwf-fire-thrower', lambda: fire_thrower(), (25, 50), 1.6, (400, 800))


# ---- a King / Alrik on Shieldbearers, 25 x 50 (fielded 20 x 40) at 1.6 = 400 x 800: a great round shield borne by
#      two dwarfs front and back, the lord standing on it
def bearer(B, front):
    """front: both hands raised back over the shoulders to the load behind him; else both hands forward to the load in front"""
    def act(a, B):
        if front:
            arms = (((134, 194), (110, 150), (124, 108)), ((266, 194), (290, 150), (276, 108)))
        else:
            arms = (((134, 194), (118, 250), (150, 300)), ((266, 194), (282, 250), (250, 300)))
        for S_, E, H in arms:
            limb3(a, B, S_, E, H)
            fist(a, H, B.fr, B.hand, (0, -1) if front else (0, 1))
    return pic(B, act)


def shieldbearers(eid):
    def draw():
        a = Big(400, 800)
        a.shadow(200, 400, 170, 330)
        for y, b in ((150, 'brown'), (650, 'red')):
            G = Dwarf('round', b, main=DBLUE)
            embed(a, bearer(G, y > 400)(), 200, y + (80 if y > 400 else 0), 200, 220, 0.9, drop_shadow=True)
        round_shield(a, (200, 410), 180, 0, GOLD, STEEL, STEEL, squash=1.0, thick=12)
        for k in range(8):   # rune spokes
            t = k * math.pi / 4
            a.line([(200 + 60 * math.cos(t), 410 + 60 * math.sin(t)), (200 + 150 * math.cos(t), 410 + 150 * math.sin(t))], 6, GOLD['b'])
        B, f = CH[eid]
        embed(a, f(), 200, 400, 200, 220, 1.0, drop_shadow=True)
        return a
    return draw


SHEET.add('tow-dwf-lords-king-shieldbearers', shieldbearers('lords-king'), (25, 50), 1.6, (400, 800))
SHEET.add('tow-dwf-lords-king-shieldbearers-great', shieldbearers('lords-king-great'), (25, 50), 1.6, (400, 800))
SHEET.add('tow-dwf-alrik-ranulfsson', shieldbearers('alrik-ranulfsson'), (25, 50), 1.6, (400, 800))


# ---- Thorgrim Grudgebearer on the Throne of Power, 50 x 75 (fielded 40 x 60) at 1.3 = 650 x 975: four Thronebearers
#      at the corners, the throne's high gold back behind him, the Great Book of Grudges open on its lectern before him
def throne():
    a = Big(650, 975)
    cx = 325
    a.shadow(cx, 500, 290, 440)
    for i, (x, y) in enumerate(((cx - 200, 200), (cx + 200, 200), (cx - 200, 770), (cx + 200, 770))):
        G = Dwarf(['round', 'crest'][i % 2], ['brown', 'grey', 'red', 'blond'][i], main=DBLUE)
        embed(a, bearer(G, y > 400)(), x, y, 200, 220, 1.0, drop_shadow=True)
    for x in (cx - 200, cx + 200):   # the carrying poles
        a.tube([(x, 90), (x, 900)], 22, WOOD['b'], WOOD['d'], WOOD['l'])
        for y in (90, 900):
            a.blob(ell(x, y, 16, 16, 10), GOLD['b'], GOLD['d'], None, ink=3)
    a.blob([(cx - 220, 240), (cx + 220, 240), (cx + 220, 760), (cx - 220, 760)], STONE['b'], STONE['d'], STONE['l'], sharp=True)   # the platform
    a.blob([(cx - 196, 262), (cx + 196, 262), (cx + 196, 738), (cx - 196, 738)], DBLUE['b'], DBLUE['d'], DBLUE['l'], sharp=True, ink=4)
    for x, y in ((cx - 206, 252), (cx + 206, 252), (cx - 206, 748), (cx + 206, 748)):
        a.blob(ell(x, y, 18, 18, 10), GOLD['b'], GOLD['d'], GOLD['l'])
    a.blob([(cx - 150, 270), (cx + 150, 270), (cx + 130, 380), (cx - 130, 380)], GOLD['b'], GOLD['d'], GOLD['l'])   # the throne's back
    a.blob(ell(cx, 300, 46, 30, 12), RUNE['b'], RUNE['d'], RUNE['l'])
    for s in (-1, 1):   # its arms
        a.blob([(cx + s * 120, 380), (cx + s * 160, 380), (cx + s * 160, 560), (cx + s * 120, 560)], GOLD['b'], GOLD['d'], GOLD['l'], sharp=True)
    ride(a, 'thorgrim-grudgebearer', cx, 470, 1.45)
    # the Great Book of Grudges on a lectern at the front
    a.tube([(cx, 640), (cx, 720)], 14, WOOD['b'], WOOD['d'], WOOD['l'])
    for s in (-1, 1):
        a.blob([(cx, 650), (cx + s * 90, 640), (cx + s * 92, 716), (cx, 724)], '#f2e8d0', '#b8a888', '#ffffff')
        for yy in (664, 682, 700):
            a.line([(cx + s * 14, yy), (cx + s * 78, yy - 4)], 3, '#6a5a48')
    a.blob([(cx - 8, 646), (cx + 8, 646), (cx + 8, 728), (cx - 8, 728)], pal('#8a1e16', '#46080a', '#c0504a')['b'], '#46080a', None, sharp=True, ink=3)
    return a


add_big('tow-dwf-thorgrim-grudgebearer', lambda: throne(), (50, 75), 1.3)


# ---- a Runelord on the Anvil of Doom, 75 x 75 at 1.3 = 975: the runelord behind the great anvil striking the runes,
#      two Anvil Guards with great hammers at its front corners
def anvil_of_doom():
    a = Big(975, 975)
    cx = 487
    a.shadow(cx, 500, 420, 400)
    a.blob([(cx - 360, 130), (cx + 360, 130), (cx + 380, 860), (cx - 380, 860)], STONED['b'], STONED['d'], STONED['l'])
    for y in (300, 560):
        a.line([(cx - 360, y), (cx + 360, y)], 8, STONE['d'])
    for x, y in ((cx - 290, 210), (cx + 290, 210)):   # braziers at the back corners
        a.blob(ell(x, y, 46, 40, 12), IRON['b'], IRON['d'], IRON['l'])
        a.blob(ell(x, y - 4, 28, 22, 10), FIRE['b'], FIRE['d'], FIRE['l'], ink=2)
    ride(a, 'runesmiths-runelord', cx, 340, 1.3)
    anvil_block(a, cx, 600, 1.5)
    for gx, b in ((cx - 270, 'grey'), (cx + 270, 'brown')):
        G = Dwarf('crest', b, main=MAROON)
        embed(a, pic(G, lambda a_, B_: great_hammer(a_, B_, STEEL))(), gx, 740, 200, 220, 1.0, drop_shadow=True)
    return a


add_big('tow-dwf-runesmiths-runelord-anvil-of-doom', lambda: anvil_of_doom(), (75, 75), 1.3)


# ---- the Brewmaster on his Beer Cart, 40 x 60 at 1.3 = 520 x 780: a cart of ale barrels, the brewmaster on its front
#      bench, a draft pony between the shafts in front
def beer_cart():
    a = Big(520, 780)
    cx = 260
    a.shadow(cx, 400, 220, 360)
    for s_ in (-1, 1):   # the shafts
        a.tube([(cx + s_ * 74, 330), (cx + s_ * 70, 640)], 14, WOOD['b'], WOOD['d'], WOOD['l'])
    p = fresh(400, 800, a)
    horse(p, pal('#8a6a4a', '#4a3420', '#b8946e'), MANE, cloth=None)
    a.raw(f'<g transform="translate({cx},560) scale(0.95,0.6) translate(-200,-400)">' + ''.join(p.el) + '</g>')   # a stocky draft pony
    wheel_pair(a, cx, 190, 150, 70)
    a.blob([(cx - 150, 24), (cx + 150, 24), (cx + 150, 360), (cx - 150, 360)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True)
    for y in (34, 350):
        a.line([(cx - 146, y), (cx + 146, y)], 10, WOOD['d'])
    for x, y in ((cx - 72, 92), (cx + 72, 92), (cx - 72, 200), (cx + 72, 200)):   # barrels of ale, end up
        a.blob(ell(x, y, 54, 50), WOOD['l'], WOOD['d'], WOOD['b'])
        a.raw(f'<ellipse cx="{x}" cy="{y}" rx="39" ry="35" fill="none" stroke="#3a3a3a" stroke-width="6"/>')
        a.dot(x, y, 8, BRASS['b'], ink=2)
    ride(a, 'brewmaster', cx, 300, 0.95)
    return a


add_big('tow-dwf-brewmaster-beer-cart', lambda: beer_cart(), (40, 60), 1.3)


# ---------------------------------------------------------------- into the game:
# python3 tools/art/tow_redraw.py write dwf
import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('dwf', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
