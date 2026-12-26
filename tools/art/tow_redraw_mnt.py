# CHARACTERS ON THEIR MOUNTS, the last run across several armies, prefix mnt. Every character x mount choice whose picture
# did not show the mount (scratch list mount-final.txt), and the last two borrowed stand-ins (the Halflings' Vale Ogres, the
# Kingdoms of Ind Beastmaster). Each picture imports its own army's figure and beast from that army's module, so it matches:
#   Albion (tow_redraw_alb: Alb figure, the mastodon from Ind's elephant), Amazons (tow_redraw_ama: Ama figure, hornback),
#   Daemons (tow_redraw_dc / tow_redraw_dae: heralds, juggernaut, blood chariot, palanquin, plague toad, rot fly),
#   Empire (tow_redraw_emp / tow_redraw_imp / tow_emp_big: the general, the Battle Wizard, the griffon),
#   Cathay (tow_redraw_cat: Cat figure, the Wu Xing War Compass and the Sky Lantern), Halflings (tow_redraw_hal: farm-animal
#   ponies, the halfling figure; Ogres from tow_redraw_ok), Ind (tow_redraw_ind: the Beastmaster's figure), Frostland
#   (tow_redraw_ksl: bear, Boris, Forest Crone), Nippon (tow_redraw_nip: the Mizuchi, the daimyo and the named lords).
# Keys: tow-mnt-<army prefix>-<entry id>[-<mount>]. Each drawn on the base the game fields that mounted unit on.
#
#   python3 tools/art/tow_redraw_mnt.py svg ; tools/art/token-svg/shot.sh tools/art/token-mnt <h>
#   python3 tools/art/tow_redraw.py write mnt
import math
import os
import sys
from contextlib import contextmanager

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from tow_token_svg import Art, pal, ell, limb, fist, haft, unit, add, V, perp, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, BONE, IRON
from tow_token_lib import Sheet, grow
from tow_humans import Human, WHITE, BLACKC, STEEL, limb3, left_free, left_shield
from tow_woc_big import Big, embed, fresh, wings, dragon_head
import tow_woc_big as WB
import tow_og_big as G
from tow_token_svg4 import skull, belt
import tow_emp_big as EB
from tow_redraw_emp import figure
import tow_redraw_imp as IMP
import tow_redraw_dc as DC
import tow_redraw_dae as DAE
import tow_redraw_alb as ALB
import tow_redraw_ama as AM
import tow_redraw_cat as CAT
import tow_redraw_hal as HAL
import tow_redraw_ind as I
import tow_redraw_ksl as KS
import tow_redraw_nip as NIP
import tow_redraw_ok as OK

SHEET = Sheet(os.path.join(HERE, 'token-mnt'))


def canvas(base, ov):
    return round(base[0] * ov * 10), round(base[1] * ov * 10)


def add_big(key, fn, base, ov, size=None, vs=()):
    SHEET.add(key, fn, base, ov, size or canvas(base, ov))
    for j, v in enumerate(vs, 1):
        SHEET.add(f'{key}#v{j}', v, base, ov, size or canvas(base, ov))


@contextmanager
def swap(mod, **kw):
    old = {k: getattr(mod, k) for k in kw}
    for k, v in kw.items():
        setattr(mod, k, v)
    try:
        yield
    finally:
        for k, v in old.items():
            setattr(mod, k, v)


def framed(a, o, cx, cy, ocx, ocy, k):
    """embed frame o into a, returning the frame -> canvas point map"""
    embed(a, o, cx, cy, ocx, ocy, k)
    return lambda x, y: (cx + (x - ocx) * k, cy + (y - ocy) * k)


# ================================================================ ALBION: the Chieftain on a War Mastodon (50 x 100)
def alb_mastodon():
    a = Big(650, 1300)
    a.shadow(325, 650, 270, 560)
    old = I.ELE
    I.ELE = ALB.FUR_
    o = fresh(650, 975, a)
    I.elephant_body(o, ALB.TRED, GOLD, True, ALB.TGRN)
    I.ELE = old
    for k in range(12):   # shaggy fur streaks
        x = 200 + k * 20
        o.line([(x, 300 + (k % 3) * 60), (x - 8, 360 + (k % 3) * 60)], 5, ALB.FUR_['d'])
        o.line([(x + 10, 520 + (k % 4) * 30), (x + 2, 580 + (k % 4) * 30)], 5, ALB.FUR_['d'])
    embed(a, o, 325, 640, 325, 487, 1.18)
    m, s = ALB.TARTS[1]
    a.blob([(244, 430), (406, 430), (414, 700), (236, 700)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=4)
    a.blob([(258, 446), (392, 446), (398, 684), (252, 684)], m['b'], m['d'], m['l'], sharp=True, ink=3)
    for y in (510, 600, 660):
        a.line([(258, y), (392, y)], 7, s['b'])
    # the chieftain's war banner on a pole at the back of the platform: a red field, a gold boar
    a.line([(390, 470), (390, 330)], 8, WOOD['d'])
    a.blob([(390, 336), (460, 336), (460, 410), (425, 396), (390, 410)], ALB.TRED['b'], ALB.TRED['d'], ALB.TRED['l'], sharp=True, ink=4)
    a.dot(425, 368, 14, GOLD['b'], ink=3)
    for j, x in enumerate((282, 368)):   # two javelin men at the back corners
        I.rider_big(a, ALB.A_(j + 1, kind='bare', ahat=['band', 'none'][j]), 'javelins', x, 486, 0.4)
    ALB.rider_on(a, ALB.CHI, 'sword', None, cx=325, cy=592, k=0.8, shield=True)
    I.rider_big(a, ALB.A_(4, kind='tunic', woad=False, style='short'), 'sword', 325, 850, 0.4)   # the driver on the neck
    return a


add_big('tow-mnt-alb-warleaders-chieftain-mastodon', alb_mastodon, (50, 100), 1.3)


# ================================================================ AMAZONS: the Matriarch on a Hornback (50 x 100)
def ama_hornback():
    orig = AM.rider_big

    def crew_only(a, B, weapon, cx, cy, k, role=None, shield=False):
        if (cx, cy) != (325, 600):   # her place at the front of the howdah, where the third crewman stood
            orig(a, B, weapon, cx, cy, k, role, shield)
    with swap(AM, rider_big=crew_only):
        a = AM.hornback(0)()
    orig(a, AM.MAT, 'spear', 325, 590, 0.76, None, True)
    return a


add_big('tow-mnt-ama-matriarchs-matriarch-hornback', ama_hornback, (50, 100), 1.3)


# ================================================================ DAEMONS
KH_HERALD = DC.herald('wrath')
NU_HERALD = DC.herald('plague')
SL_HERALD = DC.herald('excess')


def blood_throne(rider_fn, k=1.35, skulls=False):
    """The Blood Throne (50 x 100): a brass throne on a chariot of skulls pulled by two Juggernauts, a Wrath Daemon at the reins."""
    def draw():
        a = Big(650, 1300)
        cx = 325
        a.shadow(cx, 650, 220, 520)
        a.tube([(cx, 470), (cx, 1000)], 20, BRASS['b'], BRASS['d'], BRASS['l'])
        for x in (cx - 95, cx + 95):
            DC.juggernaut(a, x, 700, 0.95)
        DC.chain(a, [(cx - 95, 820), (cx, 860), (cx + 95, 820)], BRASS, 8)

        def crew():
            # the throne: a high brass back with horns and a skull, the seat under the herald
            a.blob([(cx - 100, 190), (cx + 100, 190), (cx + 110, 300), (cx - 110, 300)], BRASS['b'], BRASS['d'], BRASS['l'], ink=5)
            for s in (-1, 1):
                a.blob([(cx + s * 90, 200), (cx + s * 150, 150), (cx + s * 160, 90, 1), (cx + s * 120, 170), (cx + s * 70, 220)], DC.HORNK['b'], DC.HORNK['d'], DC.HORNK['l'])
            skull(a, cx, 206, 28)
            a.blob([(cx - 86, 280), (cx + 86, 280), (cx + 90, 420), (cx - 90, 420)], DC.KH['d'], '#3a0808', DC.KH['b'], ink=4)
            for x in (cx - 120, cx + 120):
                skull(a, x, 440, 18)
            DC.ride(a, rider_fn, cx, 340, k)
            if skulls:   # Skulltaker: a heap of trophy skulls at his feet
                for (x, y) in ((cx - 60, 446), (cx - 20, 456), (cx + 22, 452), (cx + 62, 444)):
                    skull(a, x, y, 15)
        G.car(a, cx, 170, 480, crew)
        return a
    return draw


add_big('tow-mnt-dc-bloodmaster-blood-throne', blood_throne(KH_HERALD), (50, 100), 1.3)
add_big('tow-mnt-dc-skulltaker-blood-throne', blood_throne(lambda: DAE.skulltaker(), 1.35, True), (50, 100), 1.3)


def bloodmaster_juggernaut():
    a = Big(800, 800)
    a.shadow(400, 420, 200, 330)
    DC.juggernaut(a, 400, 390, 1.32)
    DC.ride(a, KH_HERALD, 400, 400, 1.15)
    return a


add_big('tow-mnt-dc-bloodmaster-juggernaut', bloodmaster_juggernaut, (50, 50), 1.6)


def plague-herald_palanquin():
    a = Big(640, 640)
    a.shadow(320, 330, 270, 270)
    DAE.palanquin(a, 320, 330, 320, 320)
    DC.ride(a, NU_HERALD, 320, 320, 1.45)
    return a


add_big('tow-mnt-dc-plague-herald-palanquin', plague-herald_palanquin, (40, 40), 1.6)


def plague-herald_toad():
    a = DAE.plague_toad()
    a.blob(ell(400, 330, 110, 80, 14), DC.NU['d'], '#2a321a', DC.NU['b'], ink=4)   # a mouldering saddle cloth
    DC.ride(a, NU_HERALD, 400, 320, 1.3)
    return a


add_big('tow-mnt-dc-plague-herald-plague-toad', plague-herald_toad, (50, 50), 1.6)


def plague-herald_rot_fly():
    orig = DC.plague daemon
    with swap(DC, plague daemon=lambda look=0, role=None: orig(2, 'champion')):
        return DAE.plague_drone()


add_big('tow-mnt-dc-plague-herald-rot-fly', plague-herald_rot_fly, (50, 75), 1.3)


def serpent_of_excess():
    """A Serpent of Excess (50 x 50): a long lilac serpent coiled in an S, purple spines down its back, a crested head and a
    long pink tongue, the Herald riding the middle coil."""
    a = Big(800, 800)
    a.shadow(400, 420, 300, 300)
    P, C = DC.STEEDP, DC.STEEDC
    path = [(560, 80), (300, 140), (220, 270), (400, 370), (580, 470), (520, 600), (400, 620)]
    a.tube(path, 104, P['b'], P['d'], P['l'], smoothc=True)
    a.line(path, 34, DC.SL['b'], smoothc=True)   # the pale belly line down the back
    for (x, y) in ((500, 98), (380, 120), (280, 170), (232, 250), (300, 330), (470, 400), (560, 450), (566, 530), (510, 600)):
        a.blob([(x - 9, y), (x, y - 36, 1), (x + 9, y)], C['b'], C['d'], None, sharp=True, ink=3)
    a.blob([(570, 66), (630, 40, 1), (590, 90)], C['b'], C['d'], None, sharp=True, ink=3)   # a barbed tail tip
    # the head: a narrow wedge pointing down, a crest of purple fins, pale eyes, the tongue
    a.tube([(400, 620), (400, 660)], 80, P['b'], P['d'], P['l'])
    a.blob([(360, 650), (440, 650), (430, 720), (400, 750, 1), (370, 720)], P['b'], P['d'], P['l'])
    for s in (-1, 1):
        a.blob([(400 + s * 20, 650), (400 + s * 80, 600, 1), (400 + s * 34, 672)], C['b'], C['d'], C['l'], sharp=True, ink=3)
        a.dot(400 + s * 18, 694, 7, '#fff2b0', ink=2)
    a.tube([(400, 746), (388, 770), (406, 784)], 7, DAE.TONGUE['b'], DAE.TONGUE['d'], DAE.TONGUE['l'], smoothc=True)
    a.blob(ell(400, 370, 92, 70, 14, -30), C['b'], C['d'], C['l'], ink=4)   # the saddle cloth
    DC.ride(a, SL_HERALD, 400, 360, 1.25)
    return a


add_big('tow-mnt-dc-viceleader-serpent-of-excess', serpent_of_excess, (50, 50), 1.6)


# ================================================================ EMPIRE: General and Battle Wizard Lord on a Griffon / Imperial Griffon
GEN = Human(RED, WHITE, plate=STEEL, hat='sallet', plume=WHITE, beard=True, cloak=RED, slim=1.1)   # emp's general
GEN_PIC = figure(GEN, 'sword', True, 'champion')
IGOLD = pal('#c8963a', '#7a5414', '#f0c470')   # the Imperial Griffon: a bigger, golden beast
IFEATH = pal('#f2e8cc', '#a8986a', '#ffffff')


def griffon_frame(a, body, feath, cloth=None, crest=None):
    """emp's griffon (tow_emp_big.griffon) without its rider, on a 780 x 1300 frame"""
    o = fresh(780, 1300, a)
    cx = 390
    o.tube([(cx, 520), (cx + 40, 380), (cx - 20, 260), (cx + 20, 160)], 30, body['b'], body['d'], body['l'], smoothc=True)
    o.blob(ell(cx + 20, 150, 30, 40), body['d'], '#5a4020', None)
    for hip, paw in (((cx - 90, 560), (cx - 160, 500)), ((cx + 90, 560), (cx + 160, 500)), ((cx - 90, 860), (cx - 160, 950)), ((cx + 90, 860), (cx + 160, 950))):
        limb(o, hip, paw, 74, 52, body if paw[1] < 700 else feath)
        d = unit(V(hip, paw)); n = perp(d)
        for kk in (-1, 0, 1):
            b0 = add(add(paw, d, 20), n, kk * 16)
            o.blob([add(b0, n, -7), (*add(add(b0, d, 32), n, kk * 7), 1), add(b0, n, 7)], GOLD['b'], GOLD['d'], None, sharp=True, ink=3)
    o.blob(ell(cx, 720, 150, 250, 16), body['b'], body['d'], body['l'])
    wings(o, cx, 680, p=feath)
    o.blob(ell(cx, 960, 110, 90, 14), feath['b'], feath['d'], feath['l'])
    EB.eagle_head(o, (cx, 1020), 1.25, feath)
    if cloth:   # a caparison under the saddle
        c, t = cloth
        o.blob([(cx - 76, 560), (cx + 76, 560), (cx + 84, 790), (cx - 84, 790)], c['b'], c['d'], c['l'], sharp=True, ink=4)
        o.line([(cx - 84, 776), (cx + 84, 776)], 14, t['b'])
    if crest:   # a gilt eagle crest on the brow
        o.blob([(cx - 14, 990), (cx, 950, 1), (cx + 14, 990)], crest['b'], crest['d'], crest['l'], sharp=True, ink=3)
    return o


def emp_griffon(rider, imperial=False):
    """rider(a, cx, cy, k). Griffon: 50 x 50 (800 x 800). Imperial Griffon: 50 x 100 (650 x 1300), gold, crimson caparison."""
    def draw():
        if imperial:
            a = Big(650, 1300)
            a.shadow(325, 660, 250, 500)
            o = griffon_frame(a, IGOLD, IFEATH, (IMP.CRIM, IMP.ERMINE), IMP.GILT)
            P = framed(a, o, 325, 650, 390, 660, 0.88)
            rider(a, *P(390, 640), 1.3)
        else:
            a = Big(800, 800)
            a.shadow(400, 410, 260, 300)
            o = griffon_frame(a, EB.DGRY, EB.FEATH, (RED, WHITE))
            P = framed(a, o, 400, 400, 390, 680, 0.64)
            rider(a, *P(390, 640), 1.0)
        return a
    return draw


gen_r = lambda a, x, y, k: IMP.ride_fig(a, GEN_PIC, GEN, x, y, k)
wiz_r = lambda a, x, y, k: IMP.ride_fig(a, IMP.WIZ_PIC, IMP.WIZ, x, y, k)
add_big('tow-mnt-emp-commanders-general-griffon', emp_griffon(gen_r), (50, 50), 1.6)
add_big('tow-mnt-emp-commanders-general-imperial-griffon', emp_griffon(gen_r, True), (50, 100), 1.3)
add_big('tow-mnt-emp-battle-wizards-battle-wizard-lord-griffon', emp_griffon(wiz_r), (50, 50), 1.6)
add_big('tow-mnt-emp-battle-wizards-battle-wizard-lord-imperial-griffon', emp_griffon(wiz_r, True), (50, 100), 1.3)


# ================================================================ CATHAY: astromancers on the Wu Xing War Compass, magistrates on a Sky Lantern (100 x 100)
ASTRO = CAT.C(pal('#2a3a7a', '#121a42', '#6a7ac0'), CAT.SILK, 'scholar', robe=True, cloak=pal('#2a3a7a', '#121a42', '#6a7ac0'))   # gc's astromancer
TIAN = CAT.NAMED['tian-shi'][0]
MAGI = CAT.C(CAT.SILK, CAT.LACQ, 'scholar', robe=True)   # gc's magistrate
ZHUGE = CAT.NAMED['zhuge-yi'][0]


def star5(a, x, y, r, p=GOLD):
    pts = []
    for j in range(10):
        t = -math.pi / 2 + j * math.pi / 5
        rr = r if j % 2 == 0 else r * 0.45
        pts.append((x + rr * math.cos(t), y + rr * math.sin(t)))
    a.blob(pts, p['b'], p['d'], p['l'], sharp=True, ink=3)


def war_compass(rider, named=False):
    def draw():
        a = Big(1300, 1300)
        cx = cy = 650
        a.shadow(cx, cy, 560, 560)
        rim = GOLD if named else WOOD
        pts = [(cx + 560 * math.cos(math.pi / 8 + k * math.pi / 4), cy + 560 * math.sin(math.pi / 8 + k * math.pi / 4)) for k in range(8)]
        a.blob(pts, rim['b'], rim['d'], rim['l'], sharp=True, ink=6)
        if named:
            pts2 = [(cx + 520 * math.cos(math.pi / 8 + k * math.pi / 4), cy + 520 * math.sin(math.pi / 8 + k * math.pi / 4)) for k in range(8)]
            a.blob(pts2, CAT.LACQ['b'], CAT.LACQ['d'], CAT.LACQ['l'], sharp=True, ink=4)
        els = [pal('#3a9a4a', '#18501e', '#80d490'), pal('#d83a2a', '#701610', '#f08a70'), pal('#d8a830', '#7a5a10', '#f8d878'), pal('#d8d8e0', '#8a8a98', '#ffffff'), pal('#2a4a8a', '#12224e', '#6a8ac8')]
        for k in range(5):   # five wedges: wood, fire, earth, metal, water
            t0, t1 = -math.pi / 2 + k * 2 * math.pi / 5, -math.pi / 2 + (k + 1) * 2 * math.pi / 5
            poly = [(cx, cy)] + [(cx + 420 * math.cos(t0 + (t1 - t0) * j / 8), cy + 420 * math.sin(t0 + (t1 - t0) * j / 8)) for j in range(9)]
            a.blob(poly, els[k]['b'], els[k]['d'], els[k]['l'], sharp=True, ink=4)
        for k in range(8):
            t = math.pi / 8 + k * math.pi / 4 + math.pi / 8
            a.dot(cx + 500 * math.cos(t), cy + 500 * math.sin(t), 22, GOLD['b'], ink=3)
        a.tube([(cx, cy + 300), (cx, cy - 330)], 22, CAT.LACQ['b'], CAT.LACQ['d'], CAT.LACQ['l'])   # the needle
        a.blob([(cx - 28, cy - 300), (cx, cy - 400, 1), (cx + 28, cy - 300)], CAT.LACQ['b'], CAT.LACQ['d'], None, sharp=True, ink=3)
        a.dot(cx, cy, 170, GOLD['b'], ink=6)   # the gold dais at the hub, the astromancer standing on it
        a.dot(cx, cy, 130, pal('#1a2450', '#0a1028', '#3a4a90')['b'], ink=4)
        for k in range(8):
            t = k * math.pi / 4
            star5(a, cx + 150 * math.cos(t), cy + 150 * math.sin(t), 14)
        for j, (x, y) in enumerate(((cx - 330, cy + 380), (cx + 330, cy + 380))):   # two attendants at the front corners
            embed(a, CAT.cfigure(CAT.jb(j), 'sword', False)(), x, y, 200, 220, 0.95, drop_shadow=True)
        CAT.rider_on(a, rider, 'staff', None, cx=cx, cy=cy - 10, k=1.85)
        if named:   # the Staff of Overwhelming Thunder: blue lightning crackling round him
            for (x0, y0, s) in ((cx - 210, cy - 120, -1), (cx + 210, cy - 80, 1), (cx - 170, cy + 150, -1)):
                a.line([(x0, y0), (x0 + s * 40, y0 + 30), (x0 + s * 10, y0 + 60), (x0 + s * 60, y0 + 100)], 10, '#8ad8ff')
                a.line([(x0, y0), (x0 + s * 40, y0 + 30), (x0 + s * 10, y0 + 60), (x0 + s * 60, y0 + 100)], 4, '#ffffff')
        return a
    return draw


add_big('tow-mnt-gc-astromancers-wu-xing-war-compass', war_compass(ASTRO), (100, 100), 1.3)
add_big('tow-mnt-gc-tian-shi-wu-xing-war-compass', war_compass(TIAN, True), (100, 100), 1.3)


def sky_lantern(rider, weapon='staff', named=False):
    """The Sky Lantern seen from above and behind: the paper balloon up the picture, the gondola hung below it with the
    character standing at its front rail, two crossbowmen beside him."""
    def draw():
        a = Big(1300, 1300)
        cx = 650
        bx, by, br = cx, 430, 380
        a.shadow(cx, 700, 520, 520)
        col = CAT.JADE if named else CAT.LACQ
        for j in range(16):   # tassels round the rim
            t = j * math.pi / 8
            a.tube([(bx + (br + 20) * math.cos(t), by + (br + 20) * math.sin(t)), (bx + (br + 60) * math.cos(t), by + (br + 60) * math.sin(t))], 10, GOLD['b'], GOLD['d'])
        for s in (-1, 1):   # the ropes down to the gondola
            a.line([(bx + s * 260, by + 280), (cx + s * 250, 820)], 8, WOOD['d'])
            a.line([(bx + s * 120, by + 360), (cx + s * 120, 820)], 8, WOOD['d'])
        a.dot(bx, by, br, col['b'], ink=8)
        a.dot(bx, by, br - 36, col['l'], ink=4)
        for j in range(16):   # the paper ribs
            t = j * math.pi / 8
            a.line([(bx, by), (bx + (br - 36) * math.cos(t), by + (br - 36) * math.sin(t))], 6, col['d'])
        for r_ in (280, 180):
            a.dot(bx, by, r_, col['b'] if r_ == 280 else CAT.SILK['b'], ink=3)
        a.dot(bx, by, 90, GOLD['b'], ink=5)
        # the gondola: a lacquered basket with a gold rail
        a.blob([(cx - 290, 800), (cx + 290, 800), (cx + 270, 1180), (cx - 270, 1180)], WOOD['b'], WOOD['d'], WOOD['l'], sharp=True, ink=6)
        a.blob([(cx - 256, 830), (cx + 256, 830), (cx + 238, 1150), (cx - 238, 1150)], CAT.LACQ['d'], '#2a0606', CAT.LACQ['b'], sharp=True, ink=3)
        a.line([(cx - 280, 1170), (cx + 280, 1170)], 14, GOLD['b'])
        for j, x in enumerate((cx - 160, cx + 160)):
            embed(a, CAT.cfigure(CAT.jb(j + 1), 'crossbow' if False else 'longbow', False)(), x, 920, 200, 220, 1.0, drop_shadow=True)
        CAT.rider_on(a, rider, weapon, None, cx=cx, cy=1000, k=1.7)
        if named:   # Zhuge Yi's Phoenix Feather Fan, red and gold, in his off hand
            fx, fy = cx + 150, 1120
            for j in range(7):
                t = math.radians(40 + j * 16)
                a.blob(ell(fx + 50 * math.cos(t), fy + 50 * math.sin(t), 14, 40, 10, math.degrees(t) + 90),
                       [CAT.LACQ, GOLD][j % 2]['b'], [CAT.LACQ, GOLD][j % 2]['d'], None, ink=3)
            a.dot(fx, fy, 10, GOLD['b'], ink=3)
        return a
    return draw


add_big('tow-mnt-gc-magistrates-sky-lantern', sky_lantern(MAGI, 'staff'), (100, 100), 1.3)
add_big('tow-mnt-gc-zhuge-yi-sky-lantern', sky_lantern(ZHUGE, 'staff', True), (100, 100), 1.3)


# ================================================================ HALFLINGS: characters on a Farm Animal (25 x 50), on an Ogre Bodyguard (40 x 40)
HB = (25, 50)
add_big('tow-mnt-hal-hisme-stoutheart-farm-animal', HAL.x12(HAL.hobilar('sword', False, None, 1, HAL.SPECIAL['hisme'])), HB, 1.6)
add_big('tow-mnt-hal-nicholas-warfoot-farm-animal', HAL.x12(HAL.hobilar('sword', True, None, 3, HAL.SPECIAL['nicholas'])), HB, 1.6)
add_big('tow-mnt-hal-officials-moot-elder-farm-animal', HAL.x12(HAL.hobilar('staff', False, None, 2, HAL.ELDER)), HB, 1.6)
add_big('tow-mnt-hal-officials-sheriff-farm-animal', HAL.x12(HAL.hobilar('sword', True, None, 0, HAL.SHERIFF)), HB, 1.6)


class MootOgre(OK.Ogre):
    """An Ogre in the Moot's pay: farm-coloured patched breeches and a waistcoat, a mustard sash, a halfling-style cap or a
    straw hat."""
    def __init__(self, i=0, cloth=None, hat='cap', capc=None, sash=None, plate=None):
        super().__init__(i, plate=plate, cloth=cloth or HAL.MOSS, hat='bare')
        self.mhat, self.capc, self.msash = hat, capc or HAL.BROWN, sash or HAL.MUSTARD
        self.shield_face, self.shield_rim = HAL.MUSTARD, WOOD
        self.flag = (cloth or HAL.MOSS, HAL.MUSTARD)

    def body(self, a):
        super().body(a)
        if not self.nolegs:
            for (x, y, c) in ((160, 262, HAL.OAT), (238, 270, HAL.RUST)):   # patches on the breeches
                a.blob([(x - 12, y - 12), (x + 12, y - 12), (x + 12, y + 12), (x - 12, y + 12)], c['b'], c['d'], None, sharp=True, ink=3)
        for s in (-1, 1):   # waistcoat fronts over the bare chest
            a.blob([(200 + s * 30, 186), (200 + s * 84, 196), (200 + s * 80, 262), (200 + s * 44, 268)], self.main['b'], self.main['d'], self.main['l'], ink=4)
        a.line([(124, 186), (276, 276)], 13, self.msash['b'])

    def top(self, a):
        super().top(a)
        x, y, r = 200, 186, 36
        c = self.capc
        if self.mhat == 'cap':   # a flat cap, the peak forward
            a.blob(ell(x, y - r * 0.15, r * 0.95, r * 0.8, 14), c['b'], c['d'], c['l'])
            a.blob(ell(x, y + r * 0.42, r * 0.62, r * 0.24, 10), c['d'], c['d'], c['b'], ink=3)
        elif self.mhat == 'straw':   # a wide straw hat
            a.blob(ell(x, y, r * 1.45, r * 1.3, 18), HAL.OAT['b'], HAL.OAT['d'], HAL.OAT['l'])
            a.blob(ell(x, y - r * 0.1, r * 0.8, r * 0.72, 14), HAL.OAT['l'], HAL.OAT['d'], None, ink=3)
            a.line([(x - r * 0.78, y + r * 0.1), (x + r * 0.78, y + r * 0.1)], 6, c['b'])


MOG = [MootOgre(0, HAL.MOSS, 'cap', HAL.BROWN), MootOgre(1, HAL.RUST, 'straw', HAL.MOSS), MootOgre(2, HAL.BROWN, 'cap', HAL.SLATE, HAL.OAT)]
O40 = (40, 40)
for suf, w, sh in (('', 'sword', False), ('-paired', 'paired', False), ('-shield', 'sword', True), ('-great', 'great', False)):
    add_big('tow-mnt-hal-vale-ogres' + suf, OK.big_ogre(MOG[0], w, sh), O40, 1.6, (640, 640), [OK.big_ogre(m, w, sh) for m in MOG[1:]])
add_big('tow-mnt-hal-vale-ogres-champion', OK.big_ogre(MootOgre(1, HAL.MUSTARD, 'cap', HAL.RUST, HAL.MOSS, plate=STEEL), 'great', False, 'champion'), O40, 1.6, (640, 640))
add_big('tow-mnt-hal-vale-ogres-standard', OK.big_ogre(MootOgre(2, HAL.MOSS, 'straw', HAL.MUSTARD), 'sword', False, 'standard'), O40, 1.6, (640, 640))
add_big('tow-mnt-hal-vale-ogres-musician', OK.big_ogre(MootOgre(0, HAL.SLATE, 'cap', HAL.BROWN), 'sword', False, 'musician'), O40, 1.6, (640, 640))


def ogre_bodyguard(B, weapon, shield, ogre):
    """A Moot official carried in a wicker chair strapped to an Ogre's back, the Ogre in Moot livery."""
    def draw():
        a = Big(640, 640)
        a.shadow(320, 340, 230, 220)
        f = figure(ogre, 'sword', False)()
        embed(a, f, 320, 360, 200, 220, 1.42, drop_shadow=True)
        # the wicker back-chair over the shoulders, behind the head
        a.blob([(212, 130), (428, 130), (440, 250), (200, 250)], HAL.OAT['b'], HAL.OAT['d'], HAL.OAT['l'], sharp=True, ink=5)
        for y in (160, 190, 220):
            a.line([(214, y), (426, y)], 4, HAL.OAT['d'])
        for s in (-1, 1):   # the straps down over the shoulders
            a.line([(320 + s * 90, 240), (320 + s * 100, 300)], 12, LEATH['d'])
        HAL.rider_on(a, B, weapon, shield, None, 320, 190, 0.74)
        return a
    return draw


add_big('tow-mnt-hal-officials-moot-elder-ogre-bodyguard', ogre_bodyguard(HAL.ELDER, 'staff', False, MootOgre(0, HAL.MOSS, 'cap', HAL.BROWN)), O40, 1.6, (640, 640))
add_big('tow-mnt-hal-officials-sheriff-ogre-bodyguard', ogre_bodyguard(HAL.SHERIFF, 'sword', True, MootOgre(2, HAL.SLATE, 'cap', HAL.MUSTARD)), O40, 1.6, (640, 640))


# ================================================================ KINGDOMS OF IND: the Beastmaster (20 x 20), whip and goad, a tiger-head pelt
class BeastInd(I.Ind):
    """Ind's figure with a tiger pelt: the tiger's head worn as a hood over the brow, its striped hide over the shoulders."""
    def shoulders(self, a):
        for s in (-1, 1):
            x = 200 + s * 66 * self.slim
            a.blob(ell(x, 188, 30 * self.slim, 26, 12), I.TIGER['b'], I.TIGER['d'], I.TIGER['l'])
            for dy in (-10, 4):
                a.line([(x - 16, 188 + dy), (x + 2 * s, 182 + dy), (x + 16, 190 + dy)], 5, I.STRIPE, smoothc=True)

    def top(self, a):
        super().top(a)
        x, y, r = 200, 186, 34
        T_ = I.TIGER
        a.blob(ell(x, y - r * 0.5, r * 0.98, r * 0.62, 14), T_['b'], T_['d'], T_['l'])   # the tiger's head over the brow
        for s in (-1, 1):
            a.blob(ell(x + s * r * 0.74, y - r * 0.98, 11, 11, 10), T_['b'], T_['d'], T_['l'], ink=3)   # round ears
            a.dot(x + s * r * 0.74, y - r * 0.96, 4.5, I.STRIPE)
            a.line([(x + s * r * 0.8, y - r * 0.55), (x + s * r * 0.45, y - r * 0.42)], 5, I.STRIPE)
            a.dot(x + s * r * 0.3, y - r * 0.36, 4, '#ffd23a', ink=2)   # the pelt's glass eyes
        for dx in (-0.3, 0, 0.3):
            a.line([(x + r * dx, y - r * 1.05), (x + r * dx * 0.7, y - r * 0.7)], 5, I.STRIPE)
        a.blob(ell(x, y - r * 0.1, r * 0.3, r * 0.15, 8), I.WTIGER['b'], I.WTIGER['d'], None, ink=2)   # the pelt's muzzle


BMX = BeastInd(I.UMBER, I.SAFF, armour='light', ihat='none', pants=I.SAND, skin=I.SK2, beard=True, hair='black')


def whip_goad(B):
    """a coiled whip lashing out from the right hand, an ankus (elephant goad: a bronze spike and hook) in the left"""
    def draw():
        a = Art(); a.shadow()
        B.back(a); B.body(a)
        H = (100, 284)
        limb3(a, B, (134, 194), (94, 238), H)
        a.line([(100, 290), (70, 340), (96, 376), (150, 372), (176, 340), (150, 318)], 6, LEATH['d'], smoothc=True)
        a.line([(150, 318), (120, 330), (128, 350)], 4, LEATH['d'], smoothc=True)
        fist(a, H, B.fr, B.hand, (0, 1))
        H2 = (296, 284)
        limb3(a, B, (266, 194), (306, 238), H2)
        haft(a, (300, 236), (288, 356), 9, WOOD)
        a.blob([(282, 352), (288, 392, 1), (296, 352)], I.BRONZ['b'], I.BRONZ['d'], I.BRONZ['l'], sharp=True, ink=3)
        a.tube([(290, 360), (312, 370), (314, 386)], 7, I.BRONZ['b'], I.BRONZ['d'], I.BRONZ['l'], smoothc=True)   # the hook
        fist(a, H2, B.fr, B.hand, (0, 1))
        B.top(a)
        return a
    return draw


B20 = (20, 20)
SHEET.add('tow-mnt-ind-beastmaster', whip_goad(BMX), B20)
SHEET.add('tow-mnt-ind-beastmaster-paired', I.kfigure(BMX, 'paired'), B20)
SHEET.add('tow-mnt-ind-beastmaster-ranged', I.kfigure(BMX, 'longbow'), B20)
SHEET.add('tow-mnt-ind-beastmaster-javelins', I.kfigure(BMX, 'javelins'), B20)


# ================================================================ FROSTLAND: Bear Tzar on Urskin (50 x 50), Forest Crone's mortar (20 x 20)
def boris_urskin():
    a = Big(800, 800)
    a.shadow(400, 420, 240, 330)
    KS.put_bear(a, 400, 400, 0.72, KS.BEARD, pal('#7a1a1e', '#3a080a', '#b04a4e'))
    a.blob([(326, 300), (474, 300), (482, 470), (318, 470)], KS.KRED['b'], KS.KRED['d'], KS.KRED['l'], sharp=True, ink=4)   # a red saddle cloth, fur trimmed
    a.line([(318, 458), (482, 458)], 12, KS.FURW['b'])
    KS.rider_on(a, KS.BOR, 'great', None, cx=400, cy=390, k=0.98, shield=True)
    return a


add_big('tow-mnt-ksl-bear-tzar-urskin', boris_urskin, (50, 50), 1.6)


def forest-crone_mortar():
    a = Big(450, 450)
    a.shadow(225, 235, 170, 170)
    S = KS.STONE
    a.tube([(225, 240), (330, 330), (400, 410)], 26, WOOD['b'], WOOD['d'], WOOD['l'], smoothc=True)   # the pestle, trailing behind
    a.blob(ell(404, 414, 30, 24, 12, 45), S['b'], S['d'], S['l'], ink=3)
    for k in range(6):   # the broom that sweeps away her trail
        a.line([(150, 330), (90 + k * 14, 430 - abs(k - 2.5) * 6)], 5, WOOD['d'])
    a.tube([(225, 260), (150, 330)], 12, WOOD['d'], '#2a1a0a', WOOD['b'])
    a.blob(ell(225, 220, 160, 160, 20), S['b'], S['d'], S['l'], ink=5)
    a.blob(ell(225, 220, 130, 130, 20), S['d'], S['d'], S['b'], ink=4)
    a.blob(ell(225, 230, 112, 112, 20), '#4a3a30', '#221812', None, ink=3)
    for t in range(0, 360, 40):   # chisel marks round the rim
        r = math.radians(t)
        a.line([(225 + 132 * math.cos(r), 220 + 132 * math.sin(r)), (225 + 154 * math.cos(r), 220 + 154 * math.sin(r))], 4, S['d'])
    KS.rider_on(a, KS.OST, 'staff', None, cx=225, cy=230, k=0.9)
    return a


add_big('tow-mnt-ksl-forest-crone-mortar', forest-crone_mortar, (20, 20), 1.8, (450, 450))


# ================================================================ NIPPON: the Daimyo and the named lords on a Mizuchi (50 x 75)
def on_mizuchi(B, weapon, cloth):
    def draw():
        a = NIP.mizuchi()
        a.blob(ell(325, 430, 96, 70, 14, -36), cloth['b'], cloth['d'], cloth['l'], ink=4)   # the saddle on the middle coil
        a.line([(255, 470), (395, 390)], 8, GOLD['b'])
        NIP.rider_on(a, B, weapon, None, cx=325, cy=420, k=1.0)
        return a
    return draw


MZ = (50, 75)
add_big('tow-mnt-nip-commanders-daimyo-mizuchi', on_mizuchi(NIP.DAI, 'sword', NIP.CRIMSON), MZ, 1.3)
for eid, key in (('tokudaira-ieyasu', 'ieyasu'), ('odari-nobuhide', 'nobuhide'), ('takai-katsuyori', 'katsuyori'), ('dawate-tadamune', 'tadamune'), ('uesigo-norimasa', 'norimasa')):
    B_, w = NIP.SPEC[key]
    add_big(f'tow-mnt-nip-{eid}-mizuchi', on_mizuchi(B_, w, B_.main), MZ, 1.3)


import tow_token_lib as _TL  # noqa: E402
ALIAS = {}
globals().update(_TL.wire_army('mnt', [SHEET], ALIAS))

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'svg':
        SHEET.write_svg()
