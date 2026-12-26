# DARK ELVES, the gaps (Armies Project 9th edition) as TOKENS, prefix drk. Draws what tow_redraw_de.py
# (prefix de) left as borrowed stand-ins: Bleakswords, Darkshards, Blood Hags, Serpent Elves, Winged Elves, Shadowstalkers, the
# Raider Fleet Fleetmaster, Beastmaster, Disciple of Murder, Murder Cult Assassin, High Gladiatrix, Serpent Elves Ironscale and the
# named characters (Dread King, Seer Queen, Cursed Highborn, Blood Crone, Beast Lord on Old Dragon, Crone Seer,
# Guard Captain, Chief Executioner, Corsair Lord, Master Assassin). Also the characters on the mounts they buy:
# Dreadlords and Dreadmasters on a Dark Steed, Cold One, Dark Pegasus, Manticore and in a Cold One Chariot; Sorceresses
# on a Dark Steed, Cold One and Dark Pegasus; the Hag Queen and Blood Crone on the Cauldron of Blood; the Beastmaster in a
# Scourgerunner Chariot and on a Manticore; Blood Crone on a Manticore; Dread King on a Cold One, in a Cold One Chariot and on
# Royal Dragon; Seer Queen on Royal Pegasus Steed; Cursed Highborn on Spite.
# Same elf figure and palettes as de (imported), helpers from tow_redraw_hel. Every key is tow-drk-<entry id>[-<mount>].
#
#   python3 tools/art/tow_redraw_drk.py svg ; tools/art/token-svg/shot.sh tools/art/token-drk <h>
#   python3 tools/art/tow_redraw_drk.py svgbig ; tools/art/token-svg/shot.sh tools/art/token-drk-big <h>
#   python3 tools/art/tow_redraw.py write drk
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from tow_token_svg import (Art, pal, ell, add, V, unit, perp, local, limb, fist, haft, sword, spear, round_shield,
                           INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, FUR, BONE, IRON)
from tow_token_svg4 import RH, LH, bow_front, halberd_front
from tow_token_lib import Sheet
from tow_humans import (WHITE, BLACKC, STEEL, limb3, right_sword, left_free, left_shield, back_shield, right_spear,
                        both_front, greatsword_front, pistols)
from tow_woc_big import Big, embed, fresh, horse, wings, dragon as woc_dragon
import tow_woc_big as WB
import tow_og_big as G
import tow_redraw_de as DE
from tow_redraw_de import de, witch, DPUR, DARKS, SEAG, SKINW, WHAIR, COLD, LORD, cold_one
from tow_redraw_he import Elf, ELFSKIN, SHADOW, figure
from tow_redraw_hel import (left_sword, right_blade, paired_swords, staff_r, left_cast, flame, head_r, star, crescent)

SHEET = Sheet(os.path.join(HERE, 'token-drk'))
BIGS = Sheet(os.path.join(HERE, 'token-drk-big'))
PX = 10
S25 = (25, 25)

# ---------------------------------------------------------------- colours
CRIM = pal('#9a1a22', '#4e0a0e', '#d8505a')
BLOOD = pal('#b0141e', '#5a060c', '#f05a64')
GILT = pal('#c89a3a', '#7a5a16', '#f0d080')
OBSID = pal('#3a3c48', '#16171e', '#6a6e80')     # Dread King's Armour of Midnight
IRONC = pal('#4a4c54', '#1e2026', '#7c808c')
VENOM = pal('#7ad04a', '#2e6a1a', '#d0ffa0')
WARP = pal('#c03ad0', '#5a1066', '#f0a0ff')
TZG = pal('#5ae07a', '#1a7a32', '#c8ffd4')       # Soulbinder's daemon green
SMOKE = pal('#3a3446', '#18141e', '#6a6278')
LEATHD = pal('#5a3e2e', '#2a1a12', '#8a6a54')
HIDE = pal('#4a6a4a', '#22382a', '#7a9a78')
FEATH = pal('#2a2832', '#0e0c12', '#56546a')
SNAKE = pal('#4a6a3a', '#22361a', '#7a9a62')
SNAKE2 = pal('#5a4a6a', '#2a2234', '#8a7a9a')
SNAKE3 = pal('#3a5a5a', '#182c2c', '#6a8e8e')
BELLY = pal('#c8c090', '#7a7250', '#f0ecc4')
BOLT = pal('#d4d0c8', '#8a867e', '#ffffff')


def DEL(main, second, slim=None, skin=None, **kw):
    """a de elf: hat 'none' by default (the helm is drawn after), dark shields and banners"""
    kw.setdefault('hat', 'none')
    kw.setdefault('plume', DPUR)
    B = Elf(main, second, **kw)
    B.shield_face, B.shield_rim = BLACKC, DARKS
    B.flag = (DPUR, None)
    if slim:   # (Elf has no slim argument: set it and the arm widths after)
        B.slim = slim
        B.aw = (36 * slim, 28 * slim, 22 * slim)
    if skin:   # bare arms
        B.up = B.fore = skin
    return B


# ---------------------------------------------------------------- headgear
def dhelm(a, B, p=DARKS, crest=DPUR, plume=None, blades=True, fins=None, horns=None):
    """a druchii helm: dark steel, a tall blade crest running back, swept-back cheek blades (or sea fins, or horns)"""
    x, y, r = 200, 186, head_r(B)
    a.blob([(x - r * 0.72, y + r * 0.45), (x - r * 0.86, y - r * 0.4), (x, y - r * 1.1), (x + r * 0.86, y - r * 0.4), (x + r * 0.72, y + r * 0.45),
            (x, y + r * 0.78, 1)], p['b'], p['d'], p['l'])
    a.blob([(x - r * 0.3, y + r * 0.42), (x, y + r * 0.95, 1), (x + r * 0.3, y + r * 0.42)], p['d'], '#101014', None, ink=3)   # the face plate's point
    if plume:
        a.tube([(x, y - r * 0.9), (x + r * 0.25, y - r * 1.7), (x - r * 0.15, y - r * 2.5)], 13, plume['b'], plume['d'], plume['l'], smoothc=True)
    if crest:
        a.blob([(x - r * 0.16, y), (x - r * 0.08, y - r * 1.4), (x, y - r * 2.0, 1), (x + r * 0.08, y - r * 1.4), (x + r * 0.16, y)], crest['b'], crest['d'], crest['l'], ink=4)
    for s in (-1, 1):
        if horns:
            a.tube([(x + s * r * 0.6, y - r * 0.2), (x + s * r * 1.3, y - r * 0.6), (x + s * r * 1.5, y - r * 1.4)], 11, horns['b'], horns['d'], horns['l'], smoothc=True)
        elif fins:
            a.blob([(x + s * r * 0.6, y + r * 0.3), (x + s * r * 1.35, y, 1), (x + s * r * 1.2, y - r * 0.9, 1), (x + s * r * 0.7, y - r * 0.4)], fins['b'], fins['d'], fins['l'])
        elif blades:
            a.blob([(x + s * r * 0.62, y + r * 0.25), (x + s * r * 1.3, y - r * 0.3), (x + s * r * 1.55, y - r * 1.1, 1), (x + s * r * 0.8, y - r * 0.35)], p['b'], p['d'], p['l'], ink=4)


def blade_crown(a, B, p=IRONC, n=7, tall=1.6, gem=None, band=None):
    """a crown of tall points round the brow (the Iron Circlet, a hag queen's crown of blades)"""
    x, y, r = 200, 186, head_r(B)
    for i in range(n):
        dx = -0.75 + 1.5 * i / (n - 1)
        h = tall * (1 - 0.45 * abs(dx))
        a.blob([(x + r * dx - 7, y - r * 0.15), (x + r * dx * 1.15, y - r * h, 1), (x + r * dx + 7, y - r * 0.15)], p['b'], p['d'], p['l'], ink=3)
    a.line([(x - r * 0.82, y + r * 0.12), (x, y - r * 0.2), (x + r * 0.82, y + r * 0.12)], 9, INK)
    a.line([(x - r * 0.8, y + r * 0.12), (x, y - r * 0.2), (x + r * 0.8, y + r * 0.12)], 6, (band or p)['b'])
    if gem:
        a.dot(x, y - r * 0.05, 5.5, gem, ink=2)


def hood_mask(a, B, p=BLACKC):
    """a black cloth mask over the lower face, eyes showing"""
    x, y, r = 200, 186, head_r(B)
    a.blob([(x - r * 0.62, y + r * 0.5), (x + r * 0.62, y + r * 0.5), (x + r * 0.5, y + r * 0.86), (x, y + r * 0.98, 1), (x - r * 0.5, y + r * 0.86)],
           p['b'], p['d'], None, ink=3)


def wild_hair(a, B, p=WHAIR, n=7):
    """a witch's wild mane fanning back"""
    x, y, r = 200, 186, head_r(B)
    for i in range(n):
        t = math.radians(200 + i * 140 / (n - 1))
        a.tube([(x, y - r * 0.2), (x + math.cos(t) * r * 1.3, y - r * 0.2 + math.sin(t) * r * 1.5)], 11, p['b'], p['d'], p['l'])


def scales(a, pts, p, r=7):
    for x, y in pts:
        a.blob([(x - r, y - r * 0.4), (x, y + r * 0.8, 1), (x + r, y - r * 0.4)], p['l'], p['d'], None, ink=2)


def sea_cloak(a, B):
    """the Sea Dragon Cloak: its scaly hem shows round the sides and back"""
    scales(a, [(124, 236), (132, 254), (276, 236), (268, 254), (160, 262), (240, 262), (200, 270)], SEAG)


def spikes(a, B, n=3, p=DARKS, L=30):
    """spikes up off both pauldrons"""
    for s in (-1, 1):
        x0 = 200 + s * 66 * B.slim
        for i in range(n):
            t = math.radians(-90 + s * (20 + i * 26))
            bx, by = x0 + math.cos(t) * 16, 184 + math.sin(t) * 14
            a.blob([(bx - 6, by), (bx + math.cos(t) * L, by + math.sin(t) * L, 1), (bx + 6, by)], p['l'], p['d'], None, sharp=True, ink=3)


# ---------------------------------------------------------------- weapons and arms
def whip(a, B, Hh=(292, 282), path=((322, 330), (300, 372), (340, 384), (366, 350)), p=LEATHD):
    limb3(a, B, (266, 194), (304, 236), Hh)
    haft(a, add(Hh, (0, -14), 1), add(Hh, (6, 30), 1), 9, LEATH)
    a.tube([add(Hh, (6, 28), 1)] + list(path), 5, p['b'], p['d'], p['l'], smoothc=True)
    fist(a, Hh, B.fr, B.hand, (0, 1))


def handbow(a, B, Hh=(292, 282)):
    """a repeater handbow in the left hand, pointing forward"""
    limb3(a, B, (266, 194), (304, 236), Hh)
    a.tube([add(Hh, (0, -6), 1), add(Hh, (2, 46), 1)], 9, WOOD['b'], WOOD['d'], WOOD['l'])
    a.tube([add(Hh, (-26, 30), 1), add(Hh, (2, 40), 1), add(Hh, (30, 30), 1)], 5, IRONC['b'], IRONC['d'], smoothc=True)
    a.blob([add(Hh, (-8, 4), 1), add(Hh, (12, 4), 1), add(Hh, (12, 22), 1), add(Hh, (-8, 22), 1)], IRONC['b'], IRONC['d'], None, sharp=True, ink=3)
    fist(a, Hh, B.fr, B.hand, (0, 1))


def knives_pair(a, B, p=METAL, L=64, w=7, glow=None):
    for S_, El, Hh, d in (((134, 194), (100, 236), (110, 282), (-0.25, 1)), ((266, 194), (300, 236), (290, 282), (0.25, 1))):
        limb3(a, B, S_, El, Hh)
        sword(a, Hh, unit(d), L, p, guard=BRASS, w=w)
        if glow:
            a.flat(ell(*add(Hh, unit(d), L * 0.6), 9, L * 0.3, 10, math.degrees(math.atan2(d[0], d[1])) * -1), glow, ink=0, opacity=0.45)
        fist(a, Hh, B.fr, B.hand, (0, 1))


def sickles(a, B, p=METAL):
    """two curved sacrificial knives"""
    for S_, El, Hh, s in (((134, 194), (100, 236), (110, 282), -1), ((266, 194), (300, 236), (290, 282), 1)):
        limb3(a, B, S_, El, Hh)
        x, y = Hh
        a.blob([(x - 4, y + 8), (x + s * 8, y + 40), (x + s * 26, y + 62, 1), (x + s * 14, y + 36), (x + 4, y + 8)], p['b'], p['d'], p['l'], ink=3)
        fist(a, Hh, B.fr, B.hand, (0, 1))


def glaive_front(a, p=METAL, haftp=BLACKC, glow=None):
    """a long-bladed polearm held across the front (as halberd_front), the blade a long curved leaf"""
    u = unit(V(RH, LH))
    A = add(RH, u, -40)
    tip = add(LH, u, 70)
    a.tube([A, tip], 10, haftp['b'], haftp['d'], haftp['l'])
    n = perp(u)
    b0 = add(LH, u, 50)
    a.blob([add(b0, n, -9), (*add(add(b0, u, 56), n, 4), 1), add(add(b0, u, 90), n, 2), (*add(add(b0, u, 50), n, 14), 1), add(b0, n, 9)], p['b'], p['d'], p['l'])
    if glow:
        a.flat(ell(*add(b0, u, 44), 32, 12, 12, math.degrees(math.atan2(u[1], u[0]))), glow, ink=0, opacity=0.45)


def throwing_knives(a, B, x0=168, y0=232):
    """a bandolier of throwing knives across the chest"""
    a.line([(150, 210), (250, 252)], 8, LEATH['d'])
    for i in range(4):
        x, y = x0 + i * 18, y0 + i * 7
        a.blob([(x - 3, y), (x, y - 16, 1), (x + 3, y)], METAL['l'], METAL['d'], None, sharp=True, ink=2)


def heater_left(a, B, emblem=None):
    left_shield(a, B, heater=True)
    if emblem:
        emblem(a)


# ---------------------------------------------------------------- the figure builders (as tow_redraw_hel)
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


def kit_pic(B, weapon, shield=False, role=None, back=None, after=None, pre=None):
    """the shared figure() kit (with command roles), plus extras behind and over it"""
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
        SHEET.add(f'tow-drk-{eid}', f, S25)


def char_kit(eid, B, weapon, shield=False, back=None, after=None, sheet=True):
    f = kit_pic(B, weapon, shield, None, back, after)
    CH[eid] = (B, f)
    if sheet:
        SHEET.add(f'tow-drk-{eid}', f, S25)


def regiment(base, looks, act, champ, champ_act=None, back=None, after=None, kits=(), shield=False, weapon='sword'):
    """rank and file drawn by act (a pic), mix looks, kit pictures, and the command (figure() roles)"""
    SHEET.add(base, pic(looks[0], act, back, after), S25)
    for i, L in enumerate(looks[1:], 1):
        SHEET.add(f'{base}#v{i}', pic(L, act, back, after), S25)
    for suf, kact in kits:
        SHEET.add(base + suf, pic(looks[0], kact, back, after), S25)
        for i, L in enumerate(looks[1:], 1):
            SHEET.add(f'{base}{suf}#v{i}', pic(L, kact, back, after), S25)
    SHEET.add(f'{base}-champion', pic(champ, champ_act or act, back, after), S25)
    for role in ('standard', 'musician'):
        SHEET.add(f'{base}-{role}', kit_pic(looks[0], weapon, shield, role, back, after), S25)


# ================================================================ the regiments
# Bleakswords: sword and a tall purple kite shield, dark helms with blade crests and black horsehair
def bleak(hair, plume=BLACKC, main=BLACKC):
    B = DEL(main, DPUR, plate=DARKS, hair=hair, plume=plume)
    B.shield_face, B.shield_rim = DPUR, DARKS
    return B


def bleak_emblem(a):
    a.blob([(282, 246), (290, 268), (282, 300, 1), (274, 268)], STEEL['b'], STEEL['d'], STEEL['l'], ink=3)   # a silver blade on the shield


def bleak_act(a, B):
    right_sword(a, B, 104)
    heater_left(a, B, bleak_emblem)


BLEAK = [bleak('black'), bleak('grey', DPUR), bleak('black', pal('#2a2632', '#100e14', '#4a4656'), pal('#2e2a36', '#141218', '#56506a'))]
BLEAK_CH = bleak('grey', BLOOD)
BLEAK_CH.plate = BLEAK_CH.gaunt = OBSID
regiment('tow-drk-bleakswords', BLEAK, bleak_act, BLEAK_CH, after=lambda a, B: dhelm(a, B, DARKS, DPUR, B.plume), shield=True)


# Darkshards: hooded helms, purple cloaks, the Deathrain repeater crossbow with its bolt magazine on top
def dshard(hair, cloak=DPUR):
    B = DEL(BLACKC, DPUR, plate=DARKS, hair=hair, cloak=cloak)
    return B


def magazine(a, B):
    a.blob([(150, 282), (182, 282), (180, 326), (152, 326)], IRONC['b'], IRONC['d'], IRONC['l'], sharp=True, ink=4)   # the bolt box on top
    for x in (158, 166, 174):
        a.line([(x, 286), (x, 320)], 2.5, BOLT['l'])


def ds_act(a, B):
    DE_gun(a, B)
    magazine(a, B)


def DE_gun(a, B):
    from tow_humans import gun
    gun(a, B, 'crossbow')


def ds_after(a, B):
    x, y, r = 200, 186, head_r(B)
    dhelm(a, B, DARKS, None, None, blades=True)
    a.blob([(x - r * 0.9, y + r * 0.2), (x - r * 0.95, y - r * 0.6), (x, y - r * 1.25), (x + r * 0.95, y - r * 0.6), (x + r * 0.9, y + r * 0.2), (x, y - r * 0.3)],
           B.cloak['b'], B.cloak['d'], B.cloak['l'], ink=4)   # the cowl drawn up over the helm


DSH = [dshard('black'), dshard('grey'), dshard('black', pal('#2a2632', '#100e14', '#4a4656'))]
DSH_CH = dshard('grey', CRIM)
DSH_CH.plate = DSH_CH.gaunt = OBSID
regiment('tow-drk-darkshards', DSH, ds_act, DSH_CH, champ_act=lambda a, B: (right_sword(a, B, 108), handbow(a, B)), after=ds_after, weapon='crossbow')


# Blood Hags: Murder Cult witches in blackened mail, wild hair, poisoned glaives, throwing knives
def bhag(hair, main=CRIM):
    B = DEL(main, BLACKC, plate=DARKS, hair='red', skin=SKINW, slim=0.82)
    B.hairp = hair
    B.flag = (CRIM, None)
    return B


def bh_act(a, B):
    both_front(a, B, lambda: glaive_front(a, METAL, BLACKC, VENOM['b']))


def bh_after(a, B):
    wild_hair(a, B, B.hairp, 7)
    blade_crown(a, B, IRONC, 5, 1.2)


BHAG = [bhag(WHAIR), bhag(pal('#2a2622', '#100e0c', '#4a4440')), bhag(pal('#e8e0d0', '#a8a090', '#ffffff'), pal('#6a1a2a', '#360a14', '#9a4a5a'))]
BHAG_CH = bhag(WHAIR, BLOOD)
SHEET.add('tow-drk-blood-hags', pic(BHAG[0], bh_act, None, bh_after, throwing_knives), S25)
for i, L in enumerate(BHAG[1:], 1):
    SHEET.add(f'tow-drk-blood-hags#v{i}', pic(L, bh_act, None, bh_after, throwing_knives), S25)
SHEET.add('tow-drk-blood-hags-champion', pic(BHAG_CH, lambda a, B: knives_pair(a, B, METAL, 70, 8, VENOM['b']), None, bh_after, throwing_knives), S25)
for role in ('standard', 'musician'):
    SHEET.add(f'tow-drk-blood-hags-{role}', kit_pic(BHAG[0], 'sword', False, role, None, bh_after), S25)


# Shadowstalkers: hooded murderers wrapped in living shadow, two blades (or repeater handbows)
def sstalk(main=SMOKE, hair='black'):
    B = DEL(main, BLACKC, plate=None, hat='hood', hair=hair, cloak=pal('#221e2a', '#0c0a10', '#4a4456'))
    return B


def shadow_wisps(a, B):
    for cx, cy, rx, ry in ((110, 290, 54, 22), (296, 300, 60, 22), (200, 336, 84, 20), (96, 200, 30, 44), (306, 206, 30, 44)):
        a.flat(ell(cx, cy, rx, ry, 14), '#2a2236', ink=0, opacity=0.55)


def ss_act(a, B):
    knives_pair(a, B, pal('#8a8aa0', '#3a3a4a', '#d0d0e0'), 70, 7, '#a070ff')


def ss_ranged(a, B):
    pistols(a, B)


def ss_after(a, B):
    hood_mask(a, B)
    x, y, r = 200, 186, head_r(B)
    for s in (-1, 1):
        a.dot(x + s * r * 0.28, y + r * 0.4, 3.2, '#c070ff')   # eyes glowing out of the shadow


SST = [sstalk(), sstalk(pal('#2e2a3a', '#141018', '#5a5268')), sstalk(SMOKE, 'grey')]
SST_CH = sstalk(pal('#4a2a5e', '#22122e', '#7a5a92'))
regiment('tow-drk-shadowstalkers', SST, ss_act, SST_CH, back=shadow_wisps, after=ss_after, kits=(('-ranged', ss_ranged),), weapon='sword')


# Winged Elves: winged Murder Cult harpy-maidens, light armour, sword and shield (javelins slung)
def khin(hair, main=pal('#4a1a2a', '#240a14', '#7a4a5a')):
    B = DEL(main, BLACKC, plate=DARKS, hair='black', skin=SKINW, slim=0.8)
    B.hairp = hair
    B.shield_face, B.shield_rim = CRIM, DARKS
    return B


def bat_wings(a, B, p=pal('#3a2a3a', '#180e18', '#6a5068'), span=1.0):
    for s in (-1, 1):
        root = (200 + s * 30, 176)
        pts = [root, (200 + s * 90 * span, 120), (200 + s * 168 * span, 112, 1), (200 + s * 150 * span, 168), (200 + s * 170 * span, 206, 1),
               (200 + s * 130 * span, 214), (200 + s * 146 * span, 256, 1), (200 + s * 90 * span, 232), (200 + s * 40, 210)]
        a.blob(pts, p['b'], p['d'], p['l'])
        for tip in ((200 + s * 168 * span, 112), (200 + s * 170 * span, 206), (200 + s * 146 * span, 256)):
            a.line([(root[0] + s * 30, 150), tip], 4, p['d'])


def kh_back(a, B):
    bat_wings(a, B)
    for dx in (-10, 6):   # javelins slung behind
        a.line([(150 + dx, 120), (258 + dx, 290)], 6, INK); a.line([(150 + dx, 120), (258 + dx, 290)], 3, WOOD['l'])


def kh_act(a, B):
    right_sword(a, B, 96)
    left_shield(a, B, 44)


def kh_after(a, B):
    wild_hair(a, B, B.hairp, 5)
    dhelm(a, B, DARKS, None, None, blades=False, fins=CRIM)


KHIN = [khin(pal('#2a2622', '#100e0c', '#4a4440')), khin(WHAIR), khin(pal('#e8e0d0', '#a8a090', '#ffffff'))]
KHIN_CH = khin(WHAIR, CRIM)
regiment('tow-drk-winged-elves', KHIN, kh_act, KHIN_CH, back=kh_back, after=kh_after, shield=True)


# ================================================================ characters (foot)
# generic riders: their foot pictures are de's (Dreadlord, Sorceress, Hag)
char_kit('commanders', LORD, 'sword', True, sheet=False)
SORC = de(BLACKC, DPUR, plate=None, hat='diadem', hair='black', robe=True, cloak=DPUR)
char_kit('sorceresses', SORC, 'staff', after=lambda a, B: flame(a, 284, 300, 0.7, WARP), sheet=False)
HAGQ = witch(0)
char_kit('hags-of-murder', HAGQ, 'knives', after=lambda a, B: blade_crown(a, B, IRONC, 5, 1.3), sheet=False)

# ---- Raider Fleet Fleetmaster: sea green, the Sea Dragon Cloak, cutlass and a repeater handbow, a finned captain's helm
FM = DEL(SEAG, BLACKC, plate=DARKS, hair='black', cloak=SEAG)
char('raider-fleet-fleetmaster', FM, lambda a, B: (right_blade(a, B, 100, METAL, GILT), handbow(a, B)), back=sea_cloak,
     after=lambda a, B: dhelm(a, B, DARKS, GILT, None, blades=False, fins=SEAG))

# ---- Beastmaster: cold-one hide, a spear and a barbed whip, a bone-horned helm
BM = DEL(LEATHD, HIDE, plate=DARKS, hair='black', cloak=HIDE)


def bm_back(a, B):
    scales(a, [(124, 236), (276, 236), (150, 260), (250, 260), (200, 270)], HIDE)


char('beastmaster', BM, lambda a, B: (right_spear(a, B), whip(a, B)), back=bm_back,
     after=lambda a, B: dhelm(a, B, DARKS, None, None, horns=BONE))

# ---- Disciple of Murder: crimson robes, bare arms, two sacrificial sickles, a crown of bone blades
DK = DEL(CRIM, BLACKC, plate=None, hair='red', robe=True, skin=SKINW, slim=0.84, cloak=pal('#3a0a10', '#1a0406', '#6a2a30'))


def dk_after(a, B):
    blade_crown(a, B, BONE, 7, 1.4, '#e8202a')
    for x, y in ((150, 300), (252, 314), (204, 330)):   # blood dripping
        a.blob(ell(x, y, 5, 8), BLOOD['b'], BLOOD['d'], None, ink=2)


char('disciple-of-murder', DK, sickles, after=dk_after)

# ---- Murder Cult Assassin: black hood and mask, two poisoned blades dripping green
KA = DEL(BLACKC, SHADOW, plate=None, hat='hood', hair='black', cloak=pal('#1e1e24', '#0a0a0e', '#46464e'))
char('murder-cult-assassin', KA, lambda a, B: knives_pair(a, B, pal('#9ad06a', '#3a6a1a', '#e0ffc0'), 66, 7, VENOM['b']),
     after=lambda a, B: hood_mask(a, B))

# ---- High Gladiatrix: a pit queen in a bladed headdress, buckler and barbed whip, white hair
HG = DEL(pal('#6a1a2a', '#360a14', '#9a4a5a'), BLACKC, plate=None, hair='grey', skin=SKINW, slim=0.82)
HG.hairp = pal('#e8e0d0', '#a8a090', '#ffffff')
HG.shield_face, HG.shield_rim = GILT, DARKS


def hg_act(a, B):
    Hh = (100, 284)
    limb3(a, B, (134, 194), (94, 238), Hh)
    a.tube([(100, 290), (70, 340), (110, 372), (76, 392)], 5, LEATHD['b'], LEATHD['d'], LEATHD['l'], smoothc=True)   # the barbed whip
    for p in ((84, 318), (90, 362), (96, 384)):
        a.blob([(p[0] - 4, p[1]), (p[0] + 6, p[1] - 6, 1), (p[0] + 4, p[1] + 4)], METAL['l'], METAL['d'], None, sharp=True, ink=2)
    fist(a, Hh, B.fr, B.hand, (0, 1))
    limb3(a, B, (266, 194), (300, 238), (272, 272), gaunt=False)
    round_shield(a, (282, 276), 30, -20, B.shield_face, B.shield_rim, B.shield_rim, squash=0.7)


def hg_after(a, B):
    x, y, r = 200, 186, head_r(B)
    for dx in (-0.9, -0.55, -0.2, 0.2, 0.55, 0.9):   # a fan of steel blades behind the head
        a.blob([(x + r * dx * 0.6 - 6, y - r * 0.3), (x + r * dx * 1.5, y - r * 1.9, 1), (x + r * dx * 0.6 + 6, y - r * 0.3)], STEEL['b'], STEEL['d'], STEEL['l'], ink=3)
    a.line([(x - r * 0.75, y + r * 0.1), (x, y - r * 0.15), (x + r * 0.75, y + r * 0.1)], 6, GILT['b'])


char('high-gladiatrix', HG, hg_act, after=hg_after)

# ---- Guard Captain: Captain of the Black Guard, the spiked Armour of Grief, Crimson Death (a red glaive)
KD = DEL(BLACKC, DPUR, plate=OBSID, hair='black', cloak=DPUR, slim=0.92)
KD.gaunt = OBSID


def kd_act(a, B):
    both_front(a, B, lambda: halberd_front(a, pal('#c8303a', '#6a0a12', '#ff8a90')))


char('guard-captain', KD, kd_act, after=lambda a, B: (spikes(a, B, 3, OBSID, 32), dhelm(a, B, OBSID, BLOOD, DPUR)))

# ---- Chief Executioner: the Hand of Murder, heavy armour and a blood-red tabard, the First Draich (a great blade)
TD = DEL(BLACKC, BLOOD, plate=DARKS, hair='black', cloak=CRIM, slim=0.9)
TD.gaunt = DARKS


def td_act(a, B):
    both_front(a, B, lambda: greatsword_front(a))
    a.flat(ell(330, 310, 46, 9, 10, 40), '#ff3a3a', ink=0, opacity=0.35)


def td_pre(a, B):
    a.blob([(184, 230), (216, 230), (220, 300), (200, 312, 1), (180, 300)], BLOOD['b'], BLOOD['d'], BLOOD['l'], ink=4)   # the tabard


char('chief-executioner', TD, td_act, pre=td_pre, after=lambda a, B: dhelm(a, B, DARKS, BLOOD, BLOOD))

# ---- Corsair Lord: the Helm of the Kraken (tentacles round the face), the Red Blades, the Sea Dragon Cloak
LF = DEL(SEAG, BLACKC, plate=DARKS, hair='black', cloak=SEAG, slim=0.92)


def lf_after(a, B):
    x, y, r = 200, 186, head_r(B)
    KR = pal('#4a6a6a', '#1e3232', '#7a9e9e')
    a.blob(ell(x, y - r * 0.25, r * 1.0, r * 1.05, 14), KR['b'], KR['d'], KR['l'])   # the kraken's head as a helm
    for s in (-1, 1):
        a.dot(x + s * r * 0.5, y - r * 0.5, 6, '#e8d040', ink=2)
        for i, (dx, dy) in enumerate(((0.9, 0.5), (0.7, 0.95), (0.35, 1.2))):   # tentacles curling down past the face
            a.tube([(x + s * r * 0.55, y + r * 0.1), (x + s * r * (dx + 0.25), y + r * dy * 0.7), (x + s * r * dx, y + r * dy + 12)], 9 - i,
                   KR['b'], KR['d'], KR['l'], smoothc=True)


char('corsair-lord', LF, lambda a, B: paired_swords(a, B, 92, pal('#d83a3a', '#7a0a10', '#ff9a9a')), back=sea_cloak, after=lf_after)

# ---- Master Assassin: Hand of Murder, black hood and mask, two blades, throwing knives, the Heart of Woe
SB = DEL(pal('#1e1c22', '#0a090c', '#46424e'), CRIM, plate=None, hat='hood', hair='black', cloak=pal('#16141a', '#060508', '#3a3640'))


def sb_after(a, B):
    hood_mask(a, B, pal('#3a0a10', '#1a0406', '#6a2a30'))
    a.blob(ell(200, 238, 10, 9), BLOOD['b'], BLOOD['d'], BLOOD['l'], ink=3)   # the Heart of Woe


char('master-assassin', SB, lambda a, B: knives_pair(a, B, pal('#a0a0b8', '#3e3e50', '#e8e8f8'), 72, 7), pre=throwing_knives, after=sb_after)

# ---- Dread King: the Witch King, the Armour of Midnight, the Iron Circlet, Destroyer and the Supreme Spellshield
MK = DEL(OBSID, DPUR, plate=OBSID, hair='black', cloak=DPUR, slim=0.98)
MK.gaunt = OBSID
MK.shield_face, MK.shield_rim = OBSID, GILT


def mk_act(a, B):
    right_blade(a, B, 118, pal('#4a4a5a', '#1a1a24', '#a090c0'), GILT, 10)
    a.flat(ell(80, 350, 12, 42, 10), '#a060ff', ink=0, opacity=0.35)   # Destroyer's black-purple glow
    left_shield(a, B, 50)
    a.blob(ell(282, 278, 12, 10), WARP['b'], WARP['d'], WARP['l'], ink=2)


def mk_after(a, B):
    spikes(a, B, 3, OBSID, 34)
    x, y, r = 200, 186, head_r(B)
    a.blob(ell(x, y - r * 0.1, r * 0.86, r * 0.84, 14), OBSID['b'], OBSID['d'], OBSID['l'])   # the closed iron mask-helm
    a.line([(x - r * 0.4, y + r * 0.3), (x + r * 0.4, y + r * 0.3)], 4, '#c060ff')
    blade_crown(a, B, IRONC, 7, 2.0, '#c060ff')


char('dread-king', MK, mk_act, after=mk_after)

# ---- Seer Queen: the Hag Sorceress, black hair, a tall horned crown, Heartrender (a spear) and the Darksword
MO = DEL(BLACKC, DPUR, plate=None, hair='black', robe=True, cloak=pal('#5a1a4a', '#2a0a22', '#8a4a7a'), slim=0.82)
MO.up = MO.fore = SKINW


def mo_act(a, B):
    right_spear(a, B)
    left_sword(a, B, 84, pal('#5a5a6a', '#20202a', '#b0a0d0'), GILT)
    a.flat(ell(312, 340, 14, 30, 10), '#c060ff', ink=0, opacity=0.4)


def mo_after(a, B):
    x, y, r = 200, 186, head_r(B)
    a.tube([(x, y - r * 0.5), (x + r * 0.15, y - r * 1.4), (x - r * 0.1, y - r * 2.1)], 24, B.hairp['b'], B.hairp['d'], B.hairp['l'], smoothc=True)
    for s in (-1, 1):   # the tall swept horns of her crown
        a.tube([(x + s * r * 0.4, y - r * 0.4), (x + s * r * 0.8, y - r * 1.3), (x + s * r * 0.6, y - r * 2.1)], 9, GILT['b'], GILT['d'], GILT['l'], smoothc=True)
    a.line([(x - r * 0.72, y + r * 0.1), (x, y - r * 0.2), (x + r * 0.72, y + r * 0.1)], 7, GILT['d'])
    a.dot(x, y - r * 0.1, 5.5, '#c060ff', ink=2)


char('seer-queen', MO, mo_act, after=mo_after)

# ---- Cursed Highborn: heavy armour, a red cloak over the Sea Dragon Cloak, the Hexsword of Murder, Soulbinder's eye
MD = DEL(BLACKC, CRIM, plate=DARKS, hair='black', cloak=CRIM, slim=0.92)
MD.gaunt = DARKS


def md_act(a, B):
    right_blade(a, B, 112, pal('#6ae08a', '#1a6a32', '#d8ffe4'), GILT, 9)
    a.flat(ell(76, 350, 13, 44, 10), TZG['b'], ink=0, opacity=0.4)
    left_free(a, B)


def md_after(a, B):
    dhelm(a, B, DARKS, CRIM, None, horns=pal('#2a2832', '#0e0c12', '#56546a'))
    x, y, r = 200, 186, head_r(B)
    for s in (-1, 1):
        a.dot(x + s * r * 0.26, y + r * 0.45, 3.5, '#5aff7a')   # Soulbinder behind his eyes


char('cursed-highborn', MD, md_act, back=sea_cloak, after=md_after)

# ---- Blood Crone: the Hag Queen of City Temple, red mane, crown of blades, Deathsword and the Cursed Blade
HB = DEL(pal('#6a1a2a', '#360a14', '#9a4a5a'), BLACKC, plate=DARKS, hair='red', skin=SKINW, slim=0.84, cloak=pal('#3a0a10', '#1a0406', '#6a2a30'))
HB.hairp = WHAIR


def hb_act(a, B):
    for S_, El, Hh, d, L, p in (((134, 194), (98, 238), (106, 284), (-0.22, 1), 112, pal('#e0e0ea', '#6a6a7a', '#ffffff')),
                                ((266, 194), (302, 238), (294, 284), (0.22, 1), 86, pal('#5a3a4a', '#20101a', '#a0708a'))):
        limb3(a, B, S_, El, Hh)
        sword(a, Hh, unit(d), L, p, guard=GILT, w=9)
        fist(a, Hh, B.fr, B.hand, (0, 1))
    flame(a, 200, 232, 0.5, WARP)   # the Amulet of Dark Fire


def hb_after(a, B):
    wild_hair(a, B, WHAIR, 9)
    blade_crown(a, B, GILT, 7, 1.7, '#e8202a', BLOOD)


char('blood-crone', HB, hb_act, after=hb_after)

# ---- riders only: Beast Lord, Beastlord of Clar Ship City: the Beast Armour, the Whip of Agony
RK = DEL(LEATHD, BLOOD, plate=OBSID, hair='grey', cloak=pal('#3a2a2a', '#1a1010', '#6a5050'), slim=0.92)
RK.gaunt = OBSID
char('beast-lord', RK, lambda a, B: (right_sword(a, B, 100), whip(a, B, path=((330, 330), (296, 372), (346, 390), (372, 344)), p=pal('#c83a3a', '#6a0a10', '#ff8a8a'))),
     after=lambda a, B: (spikes(a, B, 2, BONE, 26), dhelm(a, B, OBSID, None, None, horns=BONE)), sheet=False)

# ---- Crone Seer: hooded grey crone, the staff of Fatecrone, drawn on her own big base with wings and ravens
KR = DEL(pal('#3a3a44', '#18181e', '#6a6a78'), BLACKC, plate=None, hat='none', hair='grey', robe=True, cloak=FEATH, slim=0.82)
RAGS = pal('#7e6c56', '#3e3226', '#ae9c84')   # faded sackcloth
CRONE = pal('#c8a888', '#7e6248', '#e8ccb0')  # old, sallow skin
KR.hairp = RAGS   # her long hair-tail under the hood becomes the hood's own long liripipe tip down her back


def crone_hood(a, B):
    """(2026-11-27, rdb run: hat 'hood' read as a helm) a crone's hood: soft sackcloth with a limp peak flopping down the back,
    a ragged hem, fold lines, open at the front on a wrinkled face with a hooked nose and straggling grey hair"""
    x, y, r = 200, 186, head_r(B)
    for s in (-1, 1):   # straggling grey hair out of the hood's mouth
        for dx in (0.45, 0.65):
            a.tube([(x + s * r * dx, y + r * 0.2), (x + s * r * (dx + 0.12), y + r * 0.8), (x + s * r * (dx + 0.02), y + r * 1.2)], 5, WHAIR['b'], WHAIR['d'], smoothc=True)
    # a mantle of the same cloth over the shoulders, then the hood: round, its limp tip flopped down to one side
    a.blob([(x - r * 1.5, y + r * 0.9), (x - r * 1.45, y + r * 0.1), (x - r * 0.9, y - r * 0.5), (x + r * 0.9, y - r * 0.5), (x + r * 1.45, y + r * 0.1),
            (x + r * 1.5, y + r * 0.9), (x + r * 1.1, y + r * 0.7), (x + r * 0.8, y + r * 1.0, 1), (x + r * 0.5, y + r * 0.7), (x - r * 0.5, y + r * 0.7),
            (x - r * 0.8, y + r * 1.0, 1), (x - r * 1.1, y + r * 0.7)], RAGS['d'], '#241e18', RAGS['b'])
    a.blob([(x - r * 0.98, y + r * 0.6), (x - r * 1.18, y - r * 0.15), (x - r * 0.8, y - r * 0.9), (x - r * 0.1, y - r * 1.15), (x + r * 0.55, y - r * 1.05),
            (x + r * 0.95, y - r * 1.45), (x + r * 1.15, y - r * 1.3, 1), (x + r * 1.05, y - r * 0.7), (x + r * 1.2, y - r * 0.1), (x + r * 0.98, y + r * 0.6),
            (x + r * 0.62, y + r * 0.36), (x, y + r * 0.18), (x - r * 0.62, y + r * 0.36)], RAGS['b'], RAGS['d'], RAGS['l'])
    for s in (-1, 1):   # soft folds running back to the peak
        a.line([(x + s * r * 0.55, y + r * 0.25), (x + s * r * 0.55, y - r * 0.5), (x + s * r * 0.2, y - r * 0.95)], 3, RAGS['d'], smoothc=True)
        for t in (0.0, 0.5):   # the ragged hem: notches at the front edge
            a.line([(x + s * r * (0.95 - t * 0.3), y + r * (0.55 - t * 0.12)), (x + s * r * (0.8 - t * 0.3), y + r * (0.38 - t * 0.1))], 3, RAGS['d'])
    a.blob(ell(x, y + r * 0.5, r * 0.5, r * 0.36, 12), CRONE['b'], CRONE['d'], CRONE['l'], ink=3)   # the face in the opening
    for s in (-1, 1):
        a.dot(x + s * r * 0.22, y + r * 0.42, 3, '#1a1010')
        a.line([(x + s * r * 0.1, y + r * 0.66), (x + s * r * 0.34, y + r * 0.6)], 2, CRONE['d'])   # wrinkles
    a.blob([(x - r * 0.08, y + r * 0.44), (x, y + r * 0.86, 1), (x + r * 0.08, y + r * 0.44)], CRONE['d'], '#5a4a3a', None, ink=2)   # the hooked nose


def kr_act(a, B):
    staff_r(a, B, lambda a, x, y: (a.blob(ell(x, y + 8, 16, 16), BONE['b'], BONE['d'], BONE['l']), a.dot(x, y + 10, 6, '#7ad0ff', ink=2)), p=pal('#3a3030', '#181010', '#6a5a5a'))
    left_cast(a, B)


char('crone-seer', KR, kr_act, after=crone_hood, sheet=False)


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


BLACKST = pal('#2a2622', '#100e0c', '#4a4440')
DMANE = pal('#1a1618', '#08060a', '#3a3438')


def saddle(a, p, s=GILT, cx=240, y0=396, y1=560, w=66):
    a.blob([(cx - w, y0), (cx + w, y0), (cx + w + 4, y1), (cx - w - 4, y1)], p['b'], p['d'], p['l'], sharp=True, ink=4)
    a.line([(cx - w, y1 - 10), (cx + w, y1 - 10)], 10, s['b'])


def dark_steed(eid, cloth=DPUR):
    """30 x 60 mm (as de's Dark Riders): a black steed, the character astride"""
    def draw():
        a = Big(480, 960)
        a.shadow(240, 500, 108, 300)
        h = fresh(400, 800, a)
        horse(h, BLACKST, DMANE, cloth=None, chanfron=DARKS)
        embed(a, h, 240, 90, 200, 60, 1.2)
        saddle(a, cloth, DARKS)
        ride(a, eid, 240, 470, 1.0)
        return a
    return draw


def cold_one_mount(eid, k=1.0, coat=None):
    """30 x 60 mm (as de's Cold One Knights): a cold one, the character on its back"""
    def draw():
        a = Big(480, 960)
        a.shadow(240, 500, 108, 300)
        if coat:
            keep = dict(DE.COLD); DE.COLD.update(coat)
        try:
            cold_one(a, 240, 60, 1.15)
        finally:
            if coat:
                DE.COLD.update(keep)
        a.blob([(190, 380), (290, 380), (294, 500), (186, 500)], DPUR['b'], DPUR['d'], DPUR['l'], sharp=True, ink=4)
        ride(a, eid, 240, 500, k)
        return a
    return draw


def dark_pegasus(eid, cloth=DPUR):
    """30 x 60 mm: a black pegasus with dark bat-feathered wings and a horned brow, the character on its back"""
    def draw():
        a = Big(480, 960)
        a.shadow(240, 400, 170, 300)
        h = fresh(400, 800, a)
        horse(h, BLACKST, DMANE, cloth=None, chanfron=DARKS)
        wings(h, 200, 440, FEATH, small=True)
        for s in (-1, 1):   # the horns on its brow
            h.tube([(200 + s * 16, 650), (200 + s * 34, 690), (200 + s * 30, 730)], 9, BONE['b'], BONE['d'], BONE['l'], smoothc=True)
        embed(a, h, 240, 60, 200, 0, 0.8)
        a.blob([(186, 318), (294, 318), (298, 440), (182, 440)], cloth['b'], cloth['d'], cloth['l'], sharp=True, ink=4)
        a.line([(184, 430), (296, 430)], 10, DARKS['b'])
        ride(a, eid, 240, 372, 0.8)
        return a
    return draw


MCOAT = pal('#6a4a5a', '#34222c', '#9a7a8a')
MMANE = pal('#2a2026', '#100a0e', '#544650')
MWING = pal('#4a2a4e', '#221024', '#7a5a80')


def manticore(eid, coat=MCOAT, k=1.05):
    """50 x 50 mm x 1.8: woc's manticore in druchii colours (dusky hide, black mane, purple wings), the character astride"""
    def draw():
        m = Big(650, 1083)
        cx = 325
        keep = (WB.TAWNY, WB.MANE2)
        WB.TAWNY, WB.MANE2 = coat, MMANE
        try:
            WB.lion_body(m, cx, coat, tail_sting=True)
            wings(m, cx, p=MWING)
            m.tube([(cx, 740), (cx, 830)], 100, coat['b'], coat['d'], coat['l'])
            WB.lion_head(m, (cx, 870))
        finally:
            WB.TAWNY, WB.MANE2 = keep
        m.blob([(cx - 60, 470), (cx + 60, 470), (cx + 64, 640), (cx - 64, 640)], DPUR['b'], DPUR['d'], DPUR['l'], sharp=True, ink=4)
        ride(m, eid, cx, 560, k)
        a = Big(900, 900)
        a.shadow(450, 450, 290, 330)
        embed(a, m, 450, 450, 325, 541, 0.8)
        return a
    return draw


DRAGON = (pal('#2a2832', '#121016', '#5a5868'), pal('#5a3a6a', '#2a1a34', '#8a6a9a'))
OLD DRAGON = (pal('#26262e', '#0e0e12', '#52525e'), pal('#6a2a2e', '#341014', '#9a5a5e'))


def black_dragon(eid, P=DRAGON, k=1.15):
    """50 x 50 mm x 1.8: de's black dragon (woc's dragon recoloured), the character on its back, scaled into the square"""
    def draw():
        d = woc_dragon(1, P[0], P[1], wingp=P[0])()
        ride(d, eid, 325, 520, k)
        a = Big(900, 900)
        embed(a, d, 450, 450, 325, 541, 0.8)
        return a
    return draw


def cauldron(eid):
    """60 x 100 mm x 1.3 (as de's Cauldron of Blood): the character atop the cauldron's prow, two hags at its rim"""
    def draw():
        a = Big(780, 1300)
        cx = 390
        a.shadow(cx, 650, 300, 520)
        a.blob([(cx - 260, 180), (cx + 260, 180), (cx + 270, 1000), (cx, 1100, 1), (cx - 270, 1000)], DARKS['b'], DARKS['d'], DARKS['l'])
        for s in (-1, 1):
            for y in (320, 640, 920):
                a.blob(ell(cx + s * 290, y, 40, 90), IRON['b'], IRON['d'], IRON['l'])
        for y in (260, 940):
            a.line([(cx - 250, y), (cx + 250, y)], 14, DPUR['b'])
        a.blob(ell(cx, 600, 220, 240, 18), IRON['b'], IRON['d'], IRON['l'])
        a.blob(ell(cx, 600, 184, 204, 18), '#8a0a14', '#4a0408', '#d8404a')
        for x, y in ((cx - 60, 560), (cx + 70, 640), (cx - 20, 720)):
            a.blob(ell(x, y, 34, 28, 10), '#c01a24', '#6a0810', '#f07a80', ink=2)
        for i in range(10):
            t = math.radians(i * 36)
            a.blob([(cx + math.cos(t) * 214, 600 + math.sin(t) * 234), (cx + math.cos(t) * 252, 600 + math.sin(t) * 272, 1),
                    (cx + math.cos(t + 0.2) * 214, 600 + math.sin(t + 0.2) * 234)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
        for x in (cx - 200, cx + 200):
            DE.on_it(a, witch(1), 'knives', False, None, x, 300, 0.9)
        a.blob([(cx - 110, 200), (cx + 110, 200), (cx + 120, 360), (cx - 120, 360)], DPUR['b'], DPUR['d'], DPUR['l'], sharp=True, ink=4)   # her platform
        ride(a, eid, cx, 300, 1.2)
        a.tube([(cx, 1090), (cx, 1260)], 20, WOOD['b'], WOOD['d'], WOOD['l'])
        return a
    return draw


def chariot(eid, kind='coldone'):
    """50 x 100 mm (as de's Cold One / Scourgerunner chariots): the character takes one crewman's place"""
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 220, 520)
        a.tube([(cx, 470), (cx, 1000)], 18, BLACKC['b'], BLACKC['d'], BLACKC['l'])

        def crew():
            DE.on_it(a, DE.XBOW[1] if kind == 'coldone' else DE.WARR[0], 'crossbow' if kind == 'coldone' else 'spear', False, None, cx + 70, 300, 0.92)
            ride(a, eid, cx - 62, 320, 1.0)
            if kind == 'scourge':   # the ravager harpoon on the car's front rail
                a.tube([(cx + 10, 430), (cx + 30, 560)], 12, WOOD['b'], WOOD['d'], WOOD['l'])
                a.blob([(cx + 20, 552), (cx + 32, 600, 1), (cx + 44, 552)], METAL['b'], METAL['d'], METAL['l'], sharp=True, ink=3)
        G.car(a, cx, 170, 480, crew)
        for x in (cx - 90, cx + 90):
            if kind == 'coldone':
                cold_one(a, x, 500, 0.68)
            else:
                h = fresh(400, 800, a)
                horse(h, BLACKST, DMANE)
                embed(a, h, x, 560, 200, 240, 0.82)
        return a
    return draw


def serpent-elves_body(eid_or_B, act=None, after=None, back=None, tail=SNAKE, k=1.0, extra=None):
    """30 x 30 mm x 1.6: a serpent-bodied Murder Cult: the coils behind and to one side, the elf torso rising at the front"""
    def draw():
        a = Big(480, 480)
        a.shadow(240, 250, 190, 180)
        a.tube([(240, 300), (330, 330), (390, 250), (360, 150), (260, 100), (150, 120), (100, 200)], 64, tail['b'], tail['d'], tail['l'], smoothc=True)
        a.tube([(240, 300), (330, 330), (390, 250), (360, 150), (260, 100), (150, 120), (100, 200)], 22, BELLY['b'], BELLY['d'], None, smoothc=True)
        a.tube([(100, 200), (84, 270), (110, 320)], 40, tail['b'], tail['d'], tail['l'], smoothc=True)
        a.blob([(100, 312), (126, 360, 1), (122, 316)], tail['d'], '#101010', None, ink=3)
        if isinstance(eid_or_B, str):
            ride(a, eid_or_B, 240, 250, k)
        else:
            B = eid_or_B
            B.nolegs = True
            try:
                f = pic(B, act, back, after)()
            finally:
                B.nolegs = False
            embed(a, f, 240, 250, 200, 220, k, drop_shadow=True)
        if extra:
            extra(a)
        return a
    return draw


# ---- Serpent Elves: snake-bodied Murder Cult warriors, Heartshard glaives (or Heartseeker bows)
def mel(hair, main=pal('#4a1a2a', '#240a14', '#7a4a5a')):
    B = DEL(main, BLACKC, plate=DARKS, hair='black', skin=SKINW, slim=0.84)
    B.hairp = hair
    return B


def mel_glaive(a, B):
    both_front(a, B, lambda: glaive_front(a, pal('#e04a5a', '#7a0a1a', '#ffb0b8'), BLACKC, '#ff3a4a'))


def mel_bow(a, B):
    limb3(a, B, (266, 194), (272, 262), (210, 322))
    limb3(a, B, (134, 194), (130, 250), (184, 262), gaunt=False)
    bow_front(a, pal('#5a2a3a', '#2a0e18', '#8a5a6a'))
    fist(a, (210, 322), B.fr, B.hand, (0, 1)); fist(a, (184, 262), B.fr, B.hand, (1, 0))


def mel_after(a, B):
    wild_hair(a, B, B.hairp, 5)
    blade_crown(a, B, IRONC, 5, 1.2)


MEL = [(mel(WHAIR), SNAKE), (mel(pal('#2a2622', '#100e0c', '#4a4440')), SNAKE2), (mel(pal('#e8e0d0', '#a8a090', '#ffffff')), SNAKE3)]
for suf, act in (('', mel_glaive), ('-ranged', mel_bow)):
    for i, (L, t) in enumerate(MEL):
        add_big(f'tow-drk-serpent-elves{suf}' + (f'#v{i}' if i else ''), serpent-elves_body(L, act, mel_after, tail=t), (30, 30))
MEL_CH = mel(WHAIR, CRIM)
MEL_CH.plate = MEL_CH.gaunt = OBSID
add_big('tow-drk-serpent-elves-champion', serpent-elves_body(MEL_CH, mel_glaive, mel_after, tail=SNAKE2), (30, 30))
for role in ('standard', 'musician'):
    add_big(f'tow-drk-serpent-elves-{role}', (lambda r: (lambda: _mel_role(r)))(role), (30, 30))


def _mel_role(role):
    a = Big(480, 480)
    a.shadow(240, 250, 190, 180)
    pts = [(240, 300), (330, 330), (390, 250), (360, 150), (260, 100), (150, 120), (100, 200)]
    a.tube(pts, 64, SNAKE['b'], SNAKE['d'], SNAKE['l'], smoothc=True)
    a.tube(pts, 22, BELLY['b'], BELLY['d'], None, smoothc=True)
    B = MEL[0][0]
    B.nolegs = True
    try:
        f = kit_pic(B, 'sword', False, role, None, mel_after)()
    finally:
        B.nolegs = False
    embed(a, f, 240, 250, 200, 220, 1.0, drop_shadow=True)
    return a


# ---- Serpent Elves Ironscale: bigger, iron scale armour, the Keldrisaíth (a glowing blood-red glaive), a tall crest
IS = DEL(pal('#3a1a22', '#1a0a10', '#6a4a52'), BLACKC, plate=OBSID, hair='black', skin=SKINW, slim=0.9)
IS.hairp = WHAIR
IS.gaunt = OBSID


def is_after(a, B):
    wild_hair(a, B, WHAIR, 7)
    dhelm(a, B, OBSID, BLOOD, None, blades=True)


add_big('tow-drk-serpent-elves-ironscale', serpent-elves_body(IS, lambda a, B: both_front(a, B, lambda: glaive_front(a, pal('#ff4a5a', '#8a0a1a', '#ffc0c8'), GILT, '#ff2a3a')),
                                                  is_after, tail=OBSID, k=1.08), (30, 30))


# ---- Crone Seer: 50 x 50 mm x 1.6, great raven wings spread, a flock of crows round her
def raven(a, x, y, s=1.0, ang=0.0):
    f = local((x, y), (math.cos(ang), math.sin(ang)), 1)
    a.blob([f(-26 * s, 0), (*f(-4 * s, -30 * s), 1), f(6 * s, -6 * s), (*f(-4 * s, 30 * s), 1)], FEATH['b'], FEATH['d'], FEATH['l'], ink=3)
    a.blob([f(0, -6 * s), f(20 * s, -4 * s), (*f(30 * s, 0), 1), f(20 * s, 4 * s), f(0, 6 * s)], FEATH['b'], FEATH['d'], None, ink=3)
    a.blob([f(28 * s, -3 * s), (*f(40 * s, 0), 1), f(28 * s, 3 * s)], GOLD['b'], GOLD['d'], None, sharp=True, ink=2)


def crone seer():
    a = Big(800, 800)
    a.shadow(400, 420, 300, 300)
    for s in (-1, 1):   # great black feathered wings, the trailing edge scalloped into long feathers
        X = lambda v: 400 + s * v
        pts = [(X(40), 330), (X(180), 200), (X(320), 130), (X(370), 160, 1), (X(360), 250), (X(372), 290, 1), (X(320), 320), (X(334), 370, 1),
               (X(270), 390), (X(276), 444, 1), (X(210), 440), (X(204), 500, 1), (X(140), 470), (X(60), 450)]
        a.blob(pts, FEATH['b'], FEATH['d'], FEATH['l'])
        for tip in ((X(366), 200), (X(366), 288), (X(330), 368), (X(274), 440), (X(204), 496)):
            a.line([(X(70), 380), tip], 4, FEATH['d'])
    ride(a, 'crone-seer', 400, 420, 1.6)
    for x, y, s, ang in ((170, 620, 1.9, 0.9), (630, 620, 1.8, 2.3), (400, 680, 1.7, 1.57)):
        raven(a, x, y, s, ang)
    return a


add_big('tow-drk-crone-seer', lambda: crone seer(), (50, 50), 1.6)

# ---- mounted characters
S30 = (30, 60)
add_big('tow-drk-commanders-dark-steed', dark_steed('commanders'), S30)
add_big('tow-drk-commanders-cold-one', cold_one_mount('commanders'), S30)
add_big('tow-drk-commanders-dark-pegasus', dark_pegasus('commanders'), S30)
add_big('tow-drk-commanders-cold-one-chariot', chariot('commanders', 'coldone'), (50, 100), 1.3)
add_big('tow-drk-commanders-manticore', manticore('commanders'), (50, 50), 1.8)
add_big('tow-drk-sorceresses-dark-steed', dark_steed('sorceresses', BLACKC), S30)
add_big('tow-drk-sorceresses-cold-one', cold_one_mount('sorceresses'), S30)
add_big('tow-drk-sorceresses-dark-pegasus', dark_pegasus('sorceresses', BLACKC), S30)
add_big('tow-drk-hags-of-murder-cauldron-of-blood', cauldron('hags-of-murder'), (60, 100), 1.3)
add_big('tow-drk-beastmaster-scourgerunner-chariot', chariot('beastmaster', 'scourge'), (50, 100), 1.3)
add_big('tow-drk-beastmaster-manticore', manticore('beastmaster', pal('#5a5a3a', '#2c2c1a', '#8a8a62')), (50, 50), 1.8)
add_big('tow-drk-blood-crone-manticore', manticore('blood-crone', pal('#7a3a3a', '#3e1a1a', '#aa6a6a')), (50, 50), 1.8)
add_big('tow-drk-blood-crone-cauldron-of-blood', cauldron('blood-crone'), (60, 100), 1.3)
add_big('tow-drk-dread-king-cold-one', cold_one_mount('dread-king', coat=pal('#3a4a4a', '#1a2626', '#6a7a7a')), S30)
add_big('tow-drk-dread-king-cold-one-chariot', chariot('dread-king', 'coldone'), (50, 100), 1.3)
add_big('tow-drk-dread-king-royal-dragon', black_dragon('dread-king', DRAGON), (50, 50), 1.8)
add_big('tow-drk-seer-queen-royal-pegasus-steed', dark_pegasus('seer-queen', pal('#5a1a4a', '#2a0a22', '#8a4a7a')), S30)
add_big('tow-drk-cursed-highborn-spite', cold_one_mount('cursed-highborn', coat=pal('#5a6a3a', '#2c361a', '#8a9a62')), S30)
add_big('tow-drk-beast-lord', black_dragon('beast-lord', OLD DRAGON), (50, 50), 1.8)


import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('drk', [SHEET, BIGS], ALIAS))

if __name__ == '__main__':
    cmd_ = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd_ == 'svg':
        SHEET.write_svg()
    elif cmd_ == 'svgbig':
        BIGS.write_svg()
