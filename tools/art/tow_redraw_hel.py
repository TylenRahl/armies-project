# HIGH ELF REALMS, the gaps (Warhammer Armies Project 9th edition) as TOKENS, prefix hel. Draws what tow_redraw_he.py
# (prefix he) left as borrowed stand-ins: Sentinels, Hawkeyes, Wardens, Rangers, the Lord of Aenarion, the Priests of
# Mathlann (Storm Weaver, Mist Weaver) and the named characters (Teclis, Finubar, Alarielle, Eltharion the Grim on
# Stormwing, Eltharion the Blind, Alith Anar, Sea Lord Aislinn, Althran Stormrider, Belannaer, Korhil Lionmane,
# Caradryan, Ishaya Vess, Phytrion, Gilead, Fithvael). Also the characters on the mounts they buy: Princes and Nobles
# on an Elven Steed, Pegasus, Great Eagle, Griffon and in a Tiranoc Chariot; Mages on an Elven Steed, Unicorn, Great
# Eagle, Moon Dragon and in a Tiranoc Chariot; the Lord of Aenarion's steed; Althran on Sharpclaw; Caradryan on Ashtari;
# Korhil in his Lion Chariot; Aislinn on a Skycutter; and Tyrion on Malhandir, Imrik on Minaithnir and the Dragon Mage
# on his Sun Dragon (they showed a plain Silver Helm champion / a generic prince as the rider).
# Same elf figure, palettes, horses, lions, eagle, dragons and phoenix as he (imported). Every key is
# tow-hel-<entry id>[-<mount>].
#
#   python3 tools/art/tow_redraw_hel.py svg ; tools/art/token-svg/shot.sh tools/art/token-hel <h>
#   python3 tools/art/tow_redraw_hel.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-hel-big <h>
#   python3 tools/art/tow_redraw.py write hel
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, local, limb, fist, haft, sword, spear, round_shield, shape_shield,
                           INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_svg4 import RH, LH, bow_front, great_axe_front, halberd_front
from tow_token_lib import Sheet
from tow_humans import (WHITE, BLACKC, BLUE, STEEL, limb3, right_sword, left_free, left_shield, back_shield, right_spear,
                        both_front, greatsword_front, flag)
from tow_woc_big import Big, embed, fresh, horse, wings, dragon_head, dragon as woc_dragon
import tow_emp_big as EB
import tow_redraw_he as HE
from tow_redraw_he import Elf, ELFSKIN, HEBLUE, SEA, PHX, SHADOW, WLION, SILVER, figure

SHEET = Sheet(os.path.join(HERE, 'token-hel'))
BIGS = Sheet(os.path.join(HERE, 'token-hel-big'))
PX = 10
S25 = (25, 25)

# ---------------------------------------------------------------- colours
GILT = pal('#e2b440', '#97701a', '#fff0a0')
CRIM = pal('#9a1a22', '#4e0a0e', '#d8505a')
OBSID = pal('#4a4c5a', '#202228', '#7c8092')     # the Lord of Aenarion's dark steel
DKPL = pal('#5e6270', '#2a2c34', '#9096a8')
MIST = pal('#bcc8cc', '#7a868a', '#eef4f6')
DEEP = pal('#1e4a6a', '#0c2236', '#4e86b0')      # deep sea blue
YVR = pal('#8a96a8', '#4a5262', '#c4cedc')       # Yvresse grey
MIDN = pal('#2a3256', '#12162c', '#5a6496')
MOONS = pal('#dce4f4', '#8a96b4', '#ffffff')     # moon-silver
HAWKB = pal('#7a6040', '#3e2e18', '#a88a62')
FOREST = pal('#3e5a3a', '#1e321c', '#6a8a64')
AVEL = pal('#5a9a4a', '#2a5a22', '#9ad884')      # Avelorn green
LIONG = pal('#3e7a3e', '#1e4a1e', '#76b276')
FIREP = pal('#ff9a2a', '#c0420a', '#ffe08a')
SKY = pal('#4a86c8', '#1e4a80', '#9ac4f4')
ELEC = pal('#fff6a0', '#d8b020', '#ffffff')
PEARL = pal('#f4f0ff', '#b0a8c8', '#ffffff')
SLATE = pal('#5a6470', '#2c323a', '#8a96a2')
TEAL = pal('#2e7a8a', '#14424a', '#6ab4c4')


def E(main, second, slim=None, **kw):
    kw.setdefault('hat', 'none')
    B = Elf(main, second, **kw)
    if slim:   # (Elf has no slim argument: set it and the arm widths after)
        B.slim = slim
        B.aw = (36 * slim, 28 * slim, 22 * slim)
    return B


# ---------------------------------------------------------------- arms, weapons, headgear
def left_sword(a, B, L=96, p=METAL, guard=GOLD):
    Hh = (300, 284)
    limb3(a, B, (266, 194), (306, 238), Hh)
    sword(a, Hh, unit((0.2, 1)), L, p, guard=guard)
    fist(a, Hh, B.fr, B.hand, (0, 1))


def right_blade(a, B, L=108, p=METAL, guard=GOLD, w=8):
    Hh = (100, 284)
    limb3(a, B, (134, 194), (94, 238), Hh)
    sword(a, Hh, unit((-0.2, 1)), L, p, guard=guard, w=w)
    fist(a, Hh, B.fr, B.hand, (0, 1))


def paired_swords(a, B, L=92, p=METAL):
    for S_, El, Hh, d in (((134, 194), (98, 238), (106, 284), (-0.22, 1)), ((266, 194), (302, 238), (294, 284), (0.22, 1))):
        limb3(a, B, S_, El, Hh)
        sword(a, Hh, unit(d), L, p, guard=GOLD, w=8)
        fist(a, Hh, B.fr, B.hand, (0, 1))


def staff_r(a, B, head=None, foot=(78, 356), p=WOOD):
    limb3(a, B, (134, 194), (96, 226), (84, 270))
    haft(a, (88, 150), foot, 10, p)
    if head:
        head(a, *foot)
    fist(a, (84, 270), B.fr, B.hand, (0, 1))


def left_cast(a, B, Hh=(292, 280)):
    limb3(a, B, (266, 194), (304, 236), Hh)
    fist(a, Hh, B.fr, B.hand, (0, 1))


def longbow(a, B, wood=WOOD):
    limb3(a, B, (266, 194), (272, 262), (210, 322))
    limb3(a, B, (134, 194), (130, 250), (184, 262), gaunt=False)
    bow_front(a, wood)
    fist(a, (210, 322), B.fr, B.hand, (0, 1)); fist(a, (184, 262), B.fr, B.hand, (1, 0))


def flame(a, x, y, k=1.0, p=FIREP, up=False):
    s = -1 if up else 1
    a.blob([(x - 18 * k, y), (x - 10 * k, y + s * 26 * k), (x, y + s * 48 * k, 1), (x + 10 * k, y + s * 24 * k), (x + 18 * k, y),
            (x, y - s * 14 * k)], p['b'], p['d'], p['l'])
    a.blob(ell(x, y + s * 6 * k, 7 * k, 10 * k), p['l'], p['b'], None, ink=0)


def crescent(a, x, y, r, p=MOONS, ink=3):
    pts = []
    for i in range(9):
        t = math.radians(200 + i * 17.5)
        pts.append((x + math.cos(t) * r, y + math.sin(t) * r))
    for i in range(8, -1, -1):
        t = math.radians(200 + i * 17.5)
        pts.append((x + math.cos(t) * r * 0.7, y + 0.22 * r + math.sin(t) * r * 0.62))
    a.blob(pts, p['b'], p['d'], p['l'], ink=ink)


def bolt(a, pts, w=5):
    a.line(pts, w + 4, ELEC['d'])
    a.line(pts, w, ELEC['l'])


def head_r(B):
    return 34 * min(1.0, B.slim + 0.1)


def ehelm(a, B, p=SILVER, crest=GOLD, plume=None, wing=None, fin=None):
    """an elf's tall helm in any metal (drawn over a bare head: hat='none'): crest back, cheek wings or sea fins"""
    x, y, r = 200, 186, head_r(B)
    a.blob([(x - r * 0.7, y + r * 0.45), (x - r * 0.85, y - r * 0.4), (x, y - r * 1.05), (x + r * 0.85, y - r * 0.4), (x + r * 0.7, y + r * 0.45),
            (x, y + r * 0.7, 1)], p['b'], p['d'], p['l'])
    if crest:
        a.blob([(x - r * 0.18, y - r * 0.1), (x, y - r * 1.9, 1), (x + r * 0.18, y - r * 0.1)], crest['b'], crest['d'], crest['l'])
    if plume:
        a.tube([(x, y - r * 0.9), (x + r * 0.2, y - r * 1.6), (x - r * 0.1, y - r * 2.3)], 12, plume['b'], plume['d'], plume['l'], smoothc=True)
    for s in (-1, 1):
        if wing:   # a feathered wing out of each side, sweeping back
            a.blob([(x + s * r * 0.6, y + r * 0.2), (x + s * r * 1.5, y - r * 0.4), (x + s * r * 1.9, y - r * 1.4, 1), (x + s * r * 1.2, y - r * 0.9),
                    (x + s * r * 1.35, y - r * 1.5, 1), (x + s * r * 0.7, y - r * 0.6)], wing['b'], wing['d'], wing['l'])
        elif fin:
            a.blob([(x + s * r * 0.6, y + r * 0.3), (x + s * r * 1.3, y - r * 0.1, 1), (x + s * r * 1.1, y - r * 0.9, 1), (x + s * r * 0.7, y - r * 0.4)],
                   fin['b'], fin['d'], fin['l'])
        else:
            a.blob([(x + s * r * 0.6, y + r * 0.1), (x + s * r * 1.15, y - r * 0.45, 1), (x + s * r * 0.75, y - r * 0.2)], p['b'], p['d'], None, ink=4)


def circlet(a, B, p=GILT, gem='#3ab0ff'):
    x, y, r = 200, 186, head_r(B)
    a.line([(x - r * 0.72, y + r * 0.12), (x, y - r * 0.16), (x + r * 0.72, y + r * 0.12)], 6, p['d'])
    a.line([(x - r * 0.72, y + r * 0.12), (x, y - r * 0.16), (x + r * 0.72, y + r * 0.12)], 3, p['l'])
    a.dot(x, y + r * 0.05, 5, gem, ink=2)


def feathers(a, x, y, p=HAWKB, n=2):
    for i in range(n):
        dx = (i - (n - 1) / 2) * 14
        a.blob([(x + dx - 5, y), (x + dx - 2, y - 40, 1), (x + dx + 6, y - 2)], p['b'], p['d'], p['l'], ink=3)
        a.line([(x + dx, y - 4), (x + dx - 1, y - 34)], 2, p['d'])


# ---------------------------------------------------------------- the figure builder (as tow_redraw_imp.pic)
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


def kit_pic(B, weapon, shield=False, role=None, back=None, after=None):
    """the he figure() kit (with command roles), plus extras behind and over it"""
    base = figure(B, weapon, shield, role)

    def draw():
        a = base()
        if back:   # behind everything: put the extras first
            b = Art(); back(b, B)
            a.el = b.el + a.el
        if after:
            after(a, B)
        return a
    return draw


CH = {}   # entry id -> (B, draw): every character's own drawing, worn again by its mounted pictures


def char(eid, B, act, back=None, after=None, pre=None, sheet=True):
    f = pic(B, act, back, after, pre)
    CH[eid] = (B, f)
    if sheet:
        SHEET.add(f'tow-hel-{eid}', f, S25)


def char_kit(eid, B, weapon, shield=False, back=None, after=None, sheet=True):
    f = kit_pic(B, weapon, shield, None, back, after)
    CH[eid] = (B, f)
    if sheet:
        SHEET.add(f'tow-hel-{eid}', f, S25)


# ================================================================ the regiments
def regiment(base, looks, weapon, shield, champ, after=None, back=None, kits=()):
    SHEET.add(base, kit_pic(looks[0], weapon, shield, None, back, after), S25)
    for i, L in enumerate(looks[1:], 1):
        SHEET.add(f'{base}#v{i}', kit_pic(L, weapon, shield, None, back, after), S25)
    for suf, w, sh, act in kits:
        k = base + suf
        SHEET.add(k, pic(looks[0], act, back, after) if act else kit_pic(looks[0], w, sh, None, back, after), S25)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{k}#v{i}', pic(L, act, back, after) if act else kit_pic(L, w, sh, None, back, after), S25)
    for role in ('champion', 'standard', 'musician'):
        L = champ if role == 'champion' else looks[0]
        SHEET.add(f'{base}-{role}', kit_pic(L, weapon, shield, role, back, after), S25)


def tall_after(p=SILVER, crest=GOLD, plume=None, wing=None):
    return lambda a, B: ehelm(a, B, p, crest, plume or B.plume, wing)


# Sentinels: the grey-and-silver Silverin Guard of Yvresse, spear and shield, long midnight cloaks, white horsehair plumes
def sent(hair, plume=WHITE, main=MIDN):
    B = E(main, YVR, plate=YVR, hair=hair, plume=plume, cloak=MIDN)
    B.shield_face, B.shield_rim = MIDN, SILVER
    B.flag = (MIDN, MOONS)
    return B


SENT = [sent('blond'), sent('black'), sent('grey', MIDN)]
SENT_CH = sent('grey', GILT)
SENT_CH.plate = SENT_CH.gaunt = MOONS
regiment('tow-hel-sentinels', SENT, 'spear', True, SENT_CH, after=lambda a, B: ehelm(a, B, MOONS, MIDN, B.plume))


# Hawkeyes: archers in russet and forest green, bare-headed with hawk feathers braided into their hair, longbows
def hawk(hair, hat='none'):
    B = E(HAWKB, FOREST, plate=None, hair=hair, hat=hat, cloak=FOREST)
    B.flag = (FOREST, HAWKB)
    return B


def hawk_after(a, B):
    if B.hat == 'none':
        circlet(a, B, pal('#c8a050', '#7a5a20', '#f0d890'), '#5ac85a')
    feathers(a, 214, 172, HAWKB, 2)


HAWK = [hawk('blond'), hawk('black'), hawk('brown')]
HAWK_CH = E(HAWKB, FOREST, plate=SILVER, hair='grey', cloak=HAWKB)
regiment('tow-hel-hawkeyes', HAWK, 'longbow', False, HAWK_CH, after=hawk_after)


# Wardens: white and forest green, sword and a green shield, tall green-plumed helms
def ward(hair, plume=LIONG):
    B = E(LIONG, WHITE, plate=SILVER, hair=hair, plume=plume, cloak=pal('#2e5a2e', '#143014', '#5a8a5a'))
    B.shield_face, B.shield_rim = WHITE, LIONG
    B.flag = (LIONG, WHITE)
    return B


WARD = [ward('blond'), ward('red', WHITE), ward('black')]
WARD_CH = ward('grey', GILT)
regiment('tow-hel-wardens', WARD, 'sword', True, WARD_CH, after=lambda a, B: ehelm(a, B, SILVER, GILT, B.plume))


# Rangers: skirmishers in hooded forest cloaks and light armour, two swords (or a great weapon)
def rang(hair, main=FOREST):
    B = E(main, HAWKB, plate=SILVER, hair=hair, hat='hood', cloak=pal('#2e4a2c', '#142412', '#5a7a56'))
    B.flag = (FOREST, HAWKB)
    return B


RANG = [rang('blond'), rang('black', pal('#4e5e3a', '#28321a', '#7e8e64')), rang('brown')]
RANG_CH = rang('grey', HAWKB)
SHEET.add('tow-hel-rangers', pic(RANG[0], paired_swords), S25)
for i, L in enumerate(RANG[1:], 1):
    SHEET.add(f'tow-hel-rangers#v{i}', pic(L, paired_swords), S25)
SHEET.add('tow-hel-rangers-great', kit_pic(RANG[0], 'great'), S25)
for i, L in enumerate(RANG[1:], 1):
    SHEET.add(f'tow-hel-rangers-great#v{i}', kit_pic(L, 'great'), S25)
for role in ('champion', 'standard', 'musician'):
    SHEET.add(f'tow-hel-rangers-{role}', kit_pic(RANG_CH if role == 'champion' else RANG[0], 'sword', False, role), S25)


# ================================================================ generic characters (riders only: their foot pictures are he's)
char_kit('commanders', HE.PRINCE, 'sword', True, sheet=False)
HE.PRINCE.shield_face = HEBLUE
MAGE = E(WHITE, HEBLUE, plate=None, hat='diadem', hair='grey', robe=True, cloak=HEBLUE)
char_kit('mages', MAGE, 'staff', sheet=False)


# ================================================================ the Lord of Aenarion: Aenarion's cursed blood, dark steel and crimson
LA = E(OBSID, CRIM, plate=DKPL, hair='black', cloak=CRIM, slim=0.9)
LA.gaunt = OBSID
LA.shield_face, LA.shield_rim = CRIM, OBSID


def la_act(a, B):
    right_blade(a, B, 116, pal('#e8d0d0', '#8a3a3a', '#ffffff'), GILT, 9)
    left_cast(a, B)
    a.blob(ell(292, 292, 14, 12), '#ff4a2a', '#8a1a0a', '#ffb08a', ink=2)   # the battle-trance fire in his fist


def la_after(a, B):
    ehelm(a, B, OBSID, CRIM, None, wing=CRIM)   # a dragon-winged helm, Aenarion's own
    for s in (-1, 1):
        a.dot(200 + s * 9, 202, 3.5, '#ff3a1a')


char('lords-of-aenarion', LA, la_act, after=la_after)

# ---- Priests of Mathlann, the sea god
SW = E(TEAL, WHITE, plate=None, hair='black', robe=True, cloak=DEEP)


def trident(p=GILT):
    def h(a, x, y):
        a.line([(x - 18, y - 6), (x + 18, y - 6)], 7, p['d'])
        for dx in (-18, 0, 18):
            a.blob([(x + dx - 5, y - 8), (x + dx, y + 24 + (8 if dx == 0 else 0), 1), (x + dx + 5, y - 8)], p['b'], p['d'], p['l'], sharp=True, ink=3)
    return h


def sw_act(a, B):
    staff_r(a, B, trident())
    left_cast(a, B, (294, 282))
    bolt(a, [(300, 296), (320, 316), (306, 330), (330, 356), (316, 368), (338, 392)])
    bolt(a, [(306, 300), (284, 330), (296, 340), (276, 368)], 4)


def sw_after(a, B):
    x, y, r = 200, 186, head_r(B)
    a.blob([(x - r * 0.8, y + r * 0.1), (x - r * 0.4, y - r * 0.6), (x, y - r * 1.4, 1), (x + r * 0.4, y - r * 0.6), (x + r * 0.8, y + r * 0.1),
            (x, y - r * 0.2)], TEAL['b'], TEAL['d'], TEAL['l'], ink=4)   # a sea-fin crown
    a.dot(x, y - r * 0.3, 5, '#e8f8ff', ink=2)


char('priests-of-mathlann-storm-weaver', SW, sw_act, after=sw_after)
MW = E(MIST, TEAL, plate=None, hair='grey', hat='hood', robe=True, cloak=pal('#9aa8ac', '#5a686c', '#d4dee0'))


def mist_wisps(a, B):
    for cx, cy, rx, ry in ((110, 300, 60, 26), (300, 320, 64, 24), (200, 352, 90, 22), (90, 220, 34, 40), (316, 220, 34, 40)):
        a.flat(ell(cx, cy, rx, ry, 14), '#e4eef2', ink=0, opacity=0.75)


def mw_act(a, B):
    staff_r(a, B, lambda a, x, y: a.blob(ell(x, y + 8, 16, 16), PEARL['b'], PEARL['d'], PEARL['l']))
    left_cast(a, B)


def mw_after(a, B):
    for cx, cy, rx, ry in ((292, 300, 26, 16), (318, 330, 22, 12), (120, 330, 26, 12)):
        a.flat(ell(cx, cy, rx, ry, 12), '#f2f8fa', ink=0, opacity=0.8)


char('priests-of-mathlann-mist-weaver', MW, mw_act, back=mist_wisps, after=mw_after)

# ---- Teclis: frail, robed white and blue over light armour, the Moon Staff of Lileath, the Sword of Teclis, the War Crown of Saphery
TC = E(WHITE, HEBLUE, plate=SILVER, hair='black', robe=True, cloak=HEBLUE, slim=0.8)


def moon_head(a, x, y):
    crescent(a, x, y + 22, 22, MOONS)


def tc_act(a, B):
    staff_r(a, B, moon_head, p=pal('#e8e4da', '#a8a29a', '#ffffff'))
    left_sword(a, B, 92, pal('#d8ecff', '#5a8ab8', '#ffffff'))


def tc_after(a, B):
    x, y, r = 200, 186, head_r(B)
    for dx, h in ((-0.6, 1.3), (-0.3, 1.6), (0, 2.1), (0.3, 1.6), (0.6, 1.3)):   # the War Crown of Saphery: tall silver-gilt points
        a.blob([(x + r * dx - 9, y - r * 0.2), (x + r * dx, y - r * h, 1), (x + r * dx + 9, y - r * 0.2)], MOONS['b'], MOONS['d'], MOONS['l'])
    a.blob([(x - r * 0.85, y + r * 0.2), (x, y - r * 0.4), (x + r * 0.85, y + r * 0.2), (x, y + r * 0.05)], GILT['b'], GILT['d'], GILT['l'])
    a.dot(x, y - r * 0.1, 7, '#3ab0ff', ink=2)


char('teclis', TC, tc_act, after=tc_after)

# ---- Finubar the Seafarer, the Phoenix King: gilded armour, a sea-blue cloak, sword and the flaming Royal Sceptre, the phoenix crown
FB = E(WHITE, SEA, plate=GILT, hair='blond', cloak=SEA, slim=0.9)
FB.gaunt = GILT


def fb_act(a, B):
    right_blade(a, B, 104)
    Hh = (298, 280)
    limb3(a, B, (266, 194), (306, 236), Hh)
    u = unit((0.12, 1))
    haft(a, add(Hh, u, -22), add(Hh, u, 62), 9, GILT)
    a.blob(ell(*add(Hh, u, 70), 12, 12), GILT['b'], GILT['d'], GILT['l'])
    flame(a, *add(Hh, u, 80), 0.9)
    fist(a, Hh, B.fr, B.hand, (0, 1))


def phoenix_crown(a, B, p=GILT, gem='#e8302a'):
    x, y, r = 200, 186, head_r(B)
    for s in (-1, 1):   # a gold phoenix spreading its wings across the brow
        a.blob([(x, y - r * 0.2), (x + s * r * 0.9, y - r * 0.5), (x + s * r * 1.3, y - r * 1.2, 1), (x + s * r * 0.5, y - r * 0.9)], p['b'], p['d'], p['l'], ink=3)
    a.blob([(x - 8, y - r * 0.1), (x, y - r * 1.5, 1), (x + 8, y - r * 0.1)], p['b'], p['d'], p['l'], ink=3)
    a.line([(x - r * 0.75, y + r * 0.1), (x, y - r * 0.2), (x + r * 0.75, y + r * 0.1)], 7, p['d'])
    a.dot(x, y - r * 0.1, 6, gem, ink=2)


char('finubar-the-seafarer', FB, fb_act, after=phoenix_crown)

# ---- Alarielle the Radiant, the Everqueen: white and Avelorn green gown, the Stave of Avelorn, the Star of Avelorn, a crown of flowers
AL = E(WHITE, AVEL, plate=None, hair='blond', robe=True, cloak=AVEL, slim=0.84)


def star(a, x, y, r, p=PEARL, ink=3):
    pts = []
    for i in range(16):
        t = math.radians(i * 22.5 - 90)
        rr = r if i % 2 == 0 else r * 0.45
        pts.append((x + math.cos(t) * rr, y + math.sin(t) * rr, i % 2 == 0))
    a.blob([(px, py, 1) if s else (px, py) for px, py, s in pts], p['b'], p['d'], p['l'], ink=ink)


def al_act(a, B):
    staff_r(a, B, lambda a, x, y: (a.blob(ell(x, y + 6, 20, 14), AVEL['b'], AVEL['d'], AVEL['l'], ink=3), star(a, x, y + 8, 14, GILT, 2)),
            p=pal('#c8b080', '#7a6440', '#f0dcb0'))
    left_cast(a, B, (290, 282))
    a.flat(ell(290, 300, 26, 26, 16), '#fffbe0', ink=0, opacity=0.7)
    star(a, 290, 300, 18, PEARL)


def al_after(a, B):
    x, y, r = 200, 186, head_r(B)
    for i in range(10):   # a ring of leaves with white flowers
        t = math.radians(i * 36)
        lx, ly = x + math.cos(t) * r * 0.78, y - r * 0.1 + math.sin(t) * r * 0.72
        a.blob(ell(lx, ly, 9, 6, 8, math.degrees(t)), AVEL['b'], AVEL['d'], None, ink=2)
        if i % 2 == 0:
            a.dot(lx, ly, 4.5, '#fff4f8', ink=1)
    a.dot(x, y - r * 0.82, 6, GILT['l'], ink=2)


char('alarielle-the-radiant', AL, al_act, after=al_after)

# ---- Eltharion the Grim, Warden of Tor Yvresse: silver and Yvresse grey, the Helm of Yvresse with its great wings,
#      a lance and the Fangsword; always on Stormwing, his griffon (the entry is fielded on 50 x 50)
EG = E(YVR, MIDN, plate=SILVER, hair='blond', cloak=MIDN)
EG.shield_face, EG.shield_rim = MIDN, SILVER


def eg_act(a, B):
    right_spear(a, B)
    left_sword(a, B, 100, pal('#e0eaf4', '#6a7a8a', '#ffffff'))


char('eltharion-the-grim', EG, eg_act, after=lambda a, B: ehelm(a, B, MOONS, MIDN, None, wing=WHITE), sheet=False)

# ---- Eltharion the Blind: a Swordmaster of Hoeth now, white robes, blindfolded, the White Sword (a great weapon)
EB2 = E(WHITE, YVR, plate=SILVER, hair='grey', cloak=WHITE)


def eb_act(a, B):
    both_front(a, B, lambda: greatsword_front(a))


def eb_after(a, B):
    x, y, r = 200, 186, head_r(B)
    a.line([(x - r * 0.78, y + r * 0.4), (x + r * 0.78, y + r * 0.4)], 15, INK)
    a.line([(x - r * 0.74, y + r * 0.4), (x + r * 0.74, y + r * 0.4)], 10, '#3a3640')   # a dark blindfold over the eyes
    a.tube([(x + r * 0.6, y + r * 0.4), (x + r * 0.9, y - r * 0.4), (x + r * 0.7, y - r * 1.2)], 7, BLACKC['b'], BLACKC['d'])   # the blindfold's tail


char('eltharion-the-blind', EB2, eb_act, after=eb_after)

# ---- Alith Anar, the Shadow King: black and shadow grey, hooded, the silver Moonbow, the Stone of Midnight at his throat
AA = E(BLACKC, SHADOW, plate=None, hat='hood', hair='black', cloak=pal('#1e1e24', '#0a0a0e', '#46464e'))


def aa_act(a, B):
    longbow(a, B, MOONS)
    a.flat(ell(200, 318, 70, 18, 14), '#e8f0ff', ink=0, opacity=0.35)
    crescent(a, 200, 330, 13, MOONS, 2)


def aa_after(a, B):
    a.blob(ell(200, 232, 10, 10), '#1a1a2a', '#000', '#6a6aa0', ink=3)   # the Stone of Midnight
    crescent(a, 172, 168, 10, MOONS, 2)


char('alith-anar', AA, aa_act, after=aa_after)

# ---- Sea Lord Aislinn: sea green and silver, the Mask of the Merlord, two swords, a fin-crested helm
AS = E(SEA, WHITE, plate=SILVER, hair='black', cloak=DEEP)


def as_after(a, B):
    ehelm(a, B, SILVER, None, None, fin=SEA)
    x, y, r = 200, 186, head_r(B)
    a.blob([(x - r * 0.62, y + r * 0.2), (x + r * 0.62, y + r * 0.2), (x + r * 0.5, y + r * 0.8), (x, y + r * 1.0, 1), (x - r * 0.5, y + r * 0.8)],
           MOONS['b'], MOONS['d'], MOONS['l'], ink=3)   # the silver mask
    for s in (-1, 1):
        a.dot(x + s * r * 0.28, y + r * 0.5, 3.5, '#0a3a4a')


char('sea-lord-aislinn', AS, lambda a, B: paired_swords(a, B, 96, pal('#cfe8ee', '#5a8a96', '#ffffff')), after=as_after)

# ---- Althran Stormrider: sky blue and silver, the Stormrider's Sword, a shield, a white-winged helm
AT = E(SKY, WHITE, plate=SILVER, hair='blond', cloak=SKY)
AT.shield_face, AT.shield_rim = WHITE, SKY


def at_act(a, B):
    right_blade(a, B, 110, pal('#e0f0ff', '#5a86b8', '#ffffff'))
    left_shield(a, B)
    bolt(a, [(282, 262), (272, 280), (288, 288), (276, 306)], 3)   # a lightning bolt on the shield


char('althran-stormrider', AT, at_act, after=lambda a, B: ehelm(a, B, SILVER, SKY, None, wing=WHITE))

# ---- Belannaer the Wise, Loremaster: white robes, the Blade of Bel-Korhadris (a great sword), a book of Hoeth at his belt
BL = E(WHITE, HEBLUE, plate=None, hair='grey', robe=True, cloak=pal('#d8d4ca', '#98928a', '#f8f6f0'))


def bl_act(a, B):
    both_front(a, B, lambda: greatsword_front(a))
    flame(a, 352, 270, 0.8, pal('#8ad0ff', '#2a7ab0', '#e8faff'))


def bl_after(a, B):
    circlet(a, B, STEEL, '#3ab0ff')
    a.blob([(248, 236), (286, 230), (290, 262), (252, 268)], HEBLUE['b'], HEBLUE['d'], HEBLUE['l'], ink=4)   # the book, blue-bound
    a.line([(268, 232), (271, 266)], 3, GILT['b'])


char('belannaer-the-wise', BL, bl_act, after=bl_after)

# ---- Korhil Lionmane: Captain of the White Lions, the gold-maned Pelt of Charandis, Chayal (a gold great axe)
KO = E(WHITE, LIONG, plate=SILVER, hair='blond', pelt=True, slim=0.94)


def ko_act(a, B):
    both_front(a, B, lambda: great_axe_front(a, GILT, WOOD, 1.2))


def ko_after(a, B):
    x, y = 200, 160
    for i in range(14):   # the great mane of Charandis
        t = math.radians(200 + i * 10.5)
        a.blob(ell(x + math.cos(t) * 50, y + 20 + math.sin(t) * 40, 14, 10, 8, math.degrees(t)), '#e8d8a8', '#a89868', None, ink=3)


char('korhil-lionmane', KO, ko_act, after=ko_after)

# ---- Caradryan of the Flame, Captain of the Phoenix Guard: crimson and gold, the Phoenix Blade (a flaming polearm), a phoenix helm
CA = E(PHX, GOLD, plate=GILT, hair='blond', cloak=PHX)
CA.gaunt = GILT


def ca_act(a, B):
    both_front(a, B, lambda: halberd_front(a, GILT))
    flame(a, 352, 250, 1.0)


char('caradryan-of-the-flame', CA, ca_act, after=lambda a, B: ehelm(a, B, GILT, PHX, None, wing=pal('#e8582a', '#8a1a08', '#ffa060')))

# ---- Ishaya Vess, Lothern Sea Helm: sea green, Mathlann's Ire (a glowing spear), a shield, red hair, a shortbow slung
IV = E(SEA, WHITE, plate=SILVER, hair='red', cloak=WHITE, slim=0.84)
IV.shield_face, IV.shield_rim = SEA, SILVER


def iv_back(a, B):
    a.tube([(120, 150), (200, 120), (280, 150)], 8, WOOD['b'], WOOD['d'], WOOD['l'], smoothc=True)


def iv_act(a, B):
    right_spear(a, B)
    a.flat(ell(80, 360, 16, 22, 12), '#9ae8ff', ink=0, opacity=0.7)
    left_shield(a, B)


char('ishaya-vess', IV, iv_act, back=iv_back, after=lambda a, B: ehelm(a, B, SILVER, SEA, SEA))

# ---- Phytrion of Yvresse: the Moonshade Armour (silver-blue heavy plate), a midnight cloak, sword and a moon shield
PH = E(MIDN, MOONS, plate=MOONS, hair='blond', cloak=MIDN)
PH.gaunt = MOONS
PH.shield_face, PH.shield_rim = MIDN, MOONS


def ph_act(a, B):
    right_blade(a, B, 104)
    left_shield(a, B)
    crescent(a, 280, 270, 18, MOONS, 2)


char('phytrion', PH, ph_act, after=lambda a, B: ehelm(a, B, MOONS, MIDN, None))

# ---- Gilead and Fithvael: Gilead, black-haired, slate and grey, the Blade of Galeth and a shield, a longbow slung;
#      Fithvael, grey-haired, forest green and brown, his longbow drawn, the shield on his back
GL = E(SLATE, YVR, plate=SILVER, hair='black', cloak=pal('#3e4650', '#1c2228', '#6a747e'))
GL.shield_face, GL.shield_rim = SLATE, SILVER


def gl_back(a, B):
    a.tube([(124, 140), (200, 112), (276, 140)], 8, WOOD['b'], WOOD['d'], WOOD['l'], smoothc=True)


def gl_act(a, B):
    right_blade(a, B, 106, pal('#d8e4ee', '#6a7a8a', '#ffffff'))
    left_shield(a, B)


char('gilead-and-fithvael-gilead', GL, gl_act, back=gl_back, after=lambda a, B: circlet(a, B, STEEL, '#7a8aa0'))
FV = E(FOREST, HAWKB, plate=SILVER, hair='grey', cloak=HAWKB)
FV.shield_face, FV.shield_rim = FOREST, SILVER
char('gilead-and-fithvael-fithvael', FV, longbow, back=lambda a, B: back_shield(a, B), after=lambda a, B: circlet(a, B, STEEL, '#5ac85a'))

# ---- riders only: Tyrion, Imrik, the Dragon Mage
TY = E(GILT, CRIM, plate=GILT, hair='blond', cloak=CRIM)   # the Dragon Armour of Aenarion, Sunfang
TY.gaunt = GILT
TY.shield_face, TY.shield_rim = CRIM, GILT


def ty_act(a, B):
    right_blade(a, B, 116, pal('#fff0c0', '#c08a20', '#ffffff'), GILT, 9)
    flame(a, 70, 392, 0.6)
    left_shield(a, B)
    a.blob(ell(200, 232, 9, 9), '#5ad05a', '#1a6a1a', '#c0ffc0', ink=2)   # the Heart of Avelorn


char('tyrion', TY, ty_act, after=lambda a, B: ehelm(a, B, GILT, CRIM, None, wing=GILT), sheet=False)
IM = E(CRIM, GOLD, plate=GILT, hair='black', cloak=CRIM)   # the Armour of Caledor, the Star Lance
IM.gaunt = GILT
IM.shield_face, IM.shield_rim = CRIM, GILT


def im_act(a, B):
    right_spear(a, B)
    star(a, 76, 378, 12, pal('#e8f0ff', '#8aa0d0', '#ffffff'), 2)
    left_shield(a, B)


char('imrik', IM, im_act, after=lambda a, B: ehelm(a, B, GILT, CRIM, CRIM, fin=None), sheet=False)
DM = E(CRIM, GILT, plate=None, hair='blond', robe=True, cloak=pal('#d86a2a', '#7a2a08', '#f8a870'))


def dm_act(a, B):
    staff_r(a, B, lambda a, x, y: (a.blob(ell(x, y + 8, 16, 16), FIREP['b'], FIREP['d'], FIREP['l']), flame(a, x, y + 14, 0.6)), p=GILT)
    left_cast(a, B)
    flame(a, 296, 300, 0.8)


char('dragon-mages-of-caledor', DM, dm_act, after=lambda a, B: ehelm(a, B, GILT, CRIM, None, fin=CRIM), sheet=False)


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


def saddle(a, p, s=GILT, cx=240, y0=396, y1=560, w=66):
    a.blob([(cx - w, y0), (cx + w, y0), (cx + w + 4, y1), (cx - w - 4, y1)], p['b'], p['d'], p['l'], sharp=True, ink=4)
    a.line([(cx - w, y1 - 10), (cx + w, y1 - 10)], 10, s['b'])


ELFST = pal('#f4f2ee', '#b4b0a6', '#ffffff')
GREYST = pal('#a8aab4', '#64666e', '#d8dae2')
BLACKST = pal('#3a3a42', '#16161a', '#66666e')


def steed(eid, coat=ELFST, barding=None, cloth=None, horn=False, k=1.0, extra=None):
    """30 x 60 mm (as he's Silver Helms): an elven steed, or a unicorn (horn=True), the character astride"""
    def draw():
        a = Big(480, 960)
        a.shadow(240, 500, 108, 300)
        h = fresh(400, 800, a)
        horse(h, coat, pal('#e8e4da', '#a8a29a', '#ffffff') if coat is not BLACKST else pal('#2a2a30', '#0e0e12', '#4a4a52'),
              cloth=None, barding=barding, chanfron=barding)
        if horn:   # the unicorn's spiral horn out of its brow, pearl-white, a silvery mane
            h.tube([(200, 650), (200, 742)], 12, PEARL['b'], PEARL['d'], PEARL['l'])
            h.blob([(194, 736), (200, 770, 1), (206, 736)], PEARL['b'], PEARL['d'], PEARL['l'], sharp=True, ink=3)
            for y in (668, 690, 712):
                h.line([(194, y), (206, y + 8)], 2.5, PEARL['d'])
        embed(a, h, 240, 90, 200, 60, 1.2)
        if cloth:
            saddle(a, *cloth)
        if extra:
            extra(a)
        ride(a, eid, 240, 470, k)
        return a
    return draw


PEG = pal('#f6f4f8', '#aaa8bc', '#ffffff')


def pegasus(eid, cloth=(HEBLUE, SILVER)):
    """30 x 60 mm: a white pegasus (as tow_redraw_imp), the character on its back"""
    def draw():
        a = Big(480, 960)
        a.shadow(240, 400, 170, 300)
        h = fresh(400, 800, a)
        horse(h, PEG, pal('#e0e8f4', '#9aa4b4', '#ffffff'), cloth=None, chanfron=SILVER)
        wings(h, 200, 440, pal('#f6f4fa', '#aaa8bc', '#ffffff'), small=True)
        embed(a, h, 240, 60, 200, 0, 0.8)
        a.blob([(186, 318), (294, 318), (298, 440), (182, 440)], cloth[0]['b'], cloth[0]['d'], cloth[0]['l'], sharp=True, ink=4)
        a.line([(184, 430), (296, 430)], 10, cloth[1]['b'])
        ride(a, eid, 240, 372, 0.8)
        return a
    return draw


def great_eagle(eid):
    """40 x 40 mm x 1.8: he's Great Eagle, wings spread, the character on its back"""
    def draw():
        a = Big(720, 720)
        embed(a, HE.eagle(), 360, 360, 325, 325, 1.0)
        a.blob(ell(360, 330, 52, 60, 12), HEBLUE['b'], HEBLUE['d'], HEBLUE['l'], ink=4)   # a saddle cloth
        ride(a, eid, 360, 330, 0.8)
        return a
    return draw


TAWNY = pal('#d8b070', '#8a6430', '#f4d8a0')
WFEATH = pal('#f0ece4', '#a8a296', '#ffffff')
STORMB = pal('#7a8498', '#3a4252', '#aab4c8')    # Stormwing: storm grey
STORMF = pal('#c8d0dc', '#7a8494', '#f0f4fa')
SHARPB = pal('#c89a52', '#80581e', '#f0cc88')    # Sharpclaw: golden
SHARPF = pal('#f4e8c8', '#b0a07a', '#ffffff')


def griffon(eid, body=TAWNY, feath=WFEATH, cloth=HEBLUE, k=1.35):
    """50 x 50 mm x 1.8 (as tow_redraw_est.griffon): a griffon in its own colours, the character on its back"""
    def draw():
        a = Big(900, 900)
        g = fresh(780, 1300, a)
        g.w, g.h = 780, 1300
        cx = 390
        g.tube([(cx, 520), (cx + 40, 380), (cx - 20, 260), (cx + 20, 160)], 30, body['b'], body['d'], body['l'], smoothc=True)
        g.blob(ell(cx + 20, 150, 30, 40), body['d'], '#3a3020', None)
        for hip, paw in (((cx - 90, 560), (cx - 160, 500)), ((cx + 90, 560), (cx + 160, 500)), ((cx - 90, 860), (cx - 160, 950)), ((cx + 90, 860), (cx + 160, 950))):
            limb(g, hip, paw, 74, 52, body if paw[1] < 700 else feath)
            d = unit(V(hip, paw)); n = perp(d)
            for kk in (-1, 0, 1):
                base = add(add(paw, d, 20), n, kk * 16)
                g.blob([add(base, n, -7), (*add(add(base, d, 32), n, kk * 7), 1), add(base, n, 7)], GOLD['b'], GOLD['d'], None, sharp=True, ink=3)
        g.blob(ell(cx, 720, 150, 250, 16), body['b'], body['d'], body['l'])
        wings(g, cx, 680, p=feath)
        g.blob(ell(cx, 960, 110, 90, 14), feath['b'], feath['d'], feath['l'])
        EB.eagle_head(g, (cx, 1020), 1.25, feath)
        g.blob([(cx - 66, 560), (cx + 66, 560), (cx + 70, 760), (cx - 70, 760)], cloth['b'], cloth['d'], cloth['l'], sharp=True, ink=4)
        ride(g, eid, cx, 660, k)
        a.shadow(450, 450, 270, 320)
        embed(a, g, 450, 450, 390, 650, 0.66)
        return a
    return draw


def tiranoc(eid):
    """50 x 100 mm (as he's Tiranoc Chariot): the character takes one crewman's place, beside a spearman"""
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 220, 520)
        a.tube([(cx, 470), (cx, 1000)], 18, WHITE['b'], WHITE['d'], WHITE['l'])
        for s in (-1, 1):
            a.blob([(cx + s * 150, 200), (cx + s * 178, 200), (cx + s * 180, 340), (cx + s * 178, 480), (cx + s * 150, 480)], SILVER['b'], SILVER['d'], SILVER['l'])
            a.blob([(cx + s * 178, 330), (cx + s * 260, 344, 1), (cx + s * 178, 356)], SILVER['b'], SILVER['d'], None, sharp=True, ink=3)
        a.blob([(cx - 150, 190), (cx + 150, 190), (cx + 156, 420), (cx, 500, 1), (cx - 156, 420)], HEBLUE['b'], HEBLUE['d'], HEBLUE['l'])
        a.blob([(cx - 126, 214), (cx + 126, 214), (cx + 130, 404), (cx, 470), (cx - 130, 404)], WHITE['b'], WHITE['d'], WHITE['l'], ink=3)
        HE.elf_on(a, HE.LOOKS['spearman'][1], 'spear', False, None, cx + 70, 300, 0.9)
        ride(a, eid, cx - 56, 330, 1.0)
        for x in (cx - 90, cx + 90):
            HE.elf_horse(a, x, 560, 0.82, WHITE, barding=None)
        return a
    return draw


def lion_chariot(eid):
    """50 x 100 mm (as he's Lion Chariot of Chrace): Korhil takes a crewman's place beside a White Lion"""
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 220, 520)
        a.tube([(cx, 470), (cx, 1000)], 18, WHITE['b'], WHITE['d'], WHITE['l'])
        for s in (-1, 1):
            a.blob([(cx + s * 150, 200), (cx + s * 178, 200), (cx + s * 180, 340), (cx + s * 178, 480), (cx + s * 150, 480)], SILVER['b'], SILVER['d'], SILVER['l'])
            a.blob([(cx + s * 178, 330), (cx + s * 260, 344, 1), (cx + s * 178, 356)], SILVER['b'], SILVER['d'], None, sharp=True, ink=3)
        a.blob([(cx - 150, 190), (cx + 150, 190), (cx + 156, 420), (cx, 500, 1), (cx - 156, 420)], LIONG['b'], LIONG['d'], LIONG['l'])
        a.blob([(cx - 126, 214), (cx + 126, 214), (cx + 130, 404), (cx, 470), (cx - 130, 404)], WHITE['b'], WHITE['d'], WHITE['l'], ink=3)
        HE.elf_on(a, HE.LOOKS['whitelion'][1], 'greataxe', False, None, cx + 70, 300, 0.9)
        ride(a, eid, cx - 60, 330, 1.0)
        for x in (cx - 90, cx + 90):
            HE.lion(a, x, 760, 0.82)
        return a
    return draw


def skycutter(eid):
    """50 x 100 mm (as he's Lothern Skycutter): Aislinn takes a crewman's place at the bow, a Sea Guard archer behind"""
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 260, 520)
        a.blob([(cx - 140, 180), (cx + 140, 180), (cx + 150, 420), (cx, 560, 1), (cx - 150, 420)], WHITE['b'], WHITE['d'], WHITE['l'])
        a.blob([(cx - 112, 210), (cx + 112, 210), (cx + 118, 400), (cx, 510), (cx - 118, 400)], SEA['b'], SEA['d'], SEA['l'], ink=3)
        HE.elf_on(a, HE.LOOKS['seaguard'][1], 'longbow', False, None, cx + 54, 280, 0.9)
        ride(a, eid, cx - 40, 350, 1.0)
        a.line([(cx - 40, 540), (cx - 30, 720)], 4, '#e8e2d0'); a.line([(cx + 40, 540), (cx + 30, 720)], 4, '#e8e2d0')
        ROC = pal('#e8e2d0', '#a8a08a', '#ffffff')
        for s in (-1, 1):
            a.blob([(cx + s * 30, 760), (cx + s * 170, 660), (cx + s * 310, 620, 1), (cx + s * 260, 740), (cx + s * 300, 800, 1), (cx + s * 200, 820), (cx + s * 50, 860)],
                   ROC['b'], ROC['d'], ROC['l'])
        a.blob(ell(cx, 830, 70, 120, 14), ROC['b'], ROC['d'], ROC['l'])
        EB.eagle_head(a, (cx, 960), 0.9, HEBLUE)
        return a
    return draw


DRAGONS = {'sun': (pal('#c03a22', '#6a1a0e', '#f0784e'), pal('#f0c040', '#a07a10', '#fff0a0')),
           'moon': (pal('#c8ccd6', '#7a808e', '#f4f6fa'), pal('#8aa0c8', '#4a5a7a', '#c4d4f0')),
           'star': (pal('#2a3a7a', '#121a42', '#6a7ac0'), pal('#c8c0e8', '#8a80aa', '#f0ecff'))}


def he_dragon(colour, eid, k=1.05):
    """60 x 100 mm x 1.3 (as he's dragons): the character, not he's spear-prince, on the dragon's back"""
    def draw():
        P = DRAGONS[colour]
        a = woc_dragon(1, P[0], P[1], wingp=P[0])()
        ride(a, eid, 325, 520, k)
        return a
    return draw


def ashtari(eid):
    """50 x 100 mm x 1.3: Ashtari, he's Frostheart Phoenix, Caradryan on its back"""
    def draw():
        a = HE.phoenix('frost')()
        ride(a, eid, 325, 620, 0.95)
        return a
    return draw


S30 = (30, 60)
add_big('tow-hel-commanders-elven-steed', steed('commanders', ELFST, GILT, (HEBLUE, GILT)), S30)
add_big('tow-hel-commanders-pegasus', pegasus('commanders'), S30)
add_big('tow-hel-commanders-great-eagle', great_eagle('commanders'), (40, 40), 1.8)
add_big('tow-hel-commanders-griffon', griffon('commanders'), (50, 50), 1.8)
add_big('tow-hel-commanders-tiranoc-chariot', tiranoc('commanders'), (50, 100), 1.3)
add_big('tow-hel-mages-elven-steed', steed('mages', ELFST, None, (HEBLUE, WHITE)), S30)
add_big('tow-hel-mages-unicorn', steed('mages', PEARL, None, (WHITE, HEBLUE), horn=True), S30)
add_big('tow-hel-mages-great-eagle', great_eagle('mages'), (40, 40), 1.8)
add_big('tow-hel-mages-moon-dragon', he_dragon('moon', 'mages'), (60, 100), 1.3)
add_big('tow-hel-mages-tiranoc-chariot', tiranoc('mages'), (50, 100), 1.3)
add_big('tow-hel-lords-of-aenarion-elven-steed', steed('lords-of-aenarion', BLACKST, OBSID, (CRIM, OBSID)), S30)
add_big('tow-hel-althran-stormrider-sharpclaw', griffon('althran-stormrider', SHARPB, SHARPF, SKY), (50, 50), 1.8)
add_big('tow-hel-eltharion-the-grim', griffon('eltharion-the-grim', STORMB, STORMF, MIDN), (50, 50), 1.8)
add_big('tow-hel-caradryan-of-the-flame-ashtari', ashtari('caradryan-of-the-flame'), (50, 100), 1.3)
add_big('tow-hel-korhil-lionmane-lion-chariot', lion_chariot('korhil-lionmane'), (50, 100), 1.3)
add_big('tow-hel-sea-lord-aislinn-skycutter', skycutter('sea-lord-aislinn'), (50, 100), 1.3)
add_big('tow-hel-tyrion', steed('tyrion', ELFST, GILT, (CRIM, GILT)), S30)
add_big('tow-hel-imrik', he_dragon('star', 'imrik'), (60, 100), 1.3)
add_big('tow-hel-dragon-mages-of-caledor', he_dragon('sun', 'dragon-mages-of-caledor'), (60, 100), 1.3)


import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('hel', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
