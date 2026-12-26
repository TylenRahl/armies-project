# PICTURES FOR THE PUBLIC COPY OF THE GAME (prefix dwx). That copy fields some units on other bases than this game does, and
# had a few mounts with no picture of their own; these are drawn here, with this game's own tools, and copied over by hand.
# Every picture is the SAME art as the one it replaces, re-laid on the base that copy fields it on, imported from the module
# that drew it (the way tow_redraw_rda.py / tow_redraw_rdb.py did it here):
#   - a wider base, same length (50 x 100 -> 60 x 100, 30 x 60 -> 40 x 60): the drawing kept at its own scale (relay()).
#   - a narrower base (60 x 100 -> 50 x 100): the drawing a little smaller.
#   - a square picture on a long base (50 x 50 -> 60 x 100, 50 x 75): the beast's own frame (the 650 x 1083 or 780 x 1300
#     picture the module drew it in before squeezing it into the square) embedded bigger (reframe()).
#   - war machines on a 25 x 25 base: shortened (tow_redraw_rda.reshaped) and set on a 450 canvas (overhang 1.8).
#   - new pictures for mounts that had none: a vampire and a necromancer on a winged bat-beast, a ghoul king on the great
#     bat-beast, a herald on a daemon steed and one on a disc, a goblin boss on a great wolf, a beast keeper with his hound.
# Keys: tow-dwx-<short generic name>-on-<w>x<d> where the picture is a re-lay; the copy's own names only.
#
#   python3 tools/art/tow_redraw_dwx.py svg ; tools/art/token-svg/shot.sh tools/art/token-dwx <h>
#   python3 tools/art/tow_redraw.py write dwx
import math
import os
import sys
from contextlib import contextmanager

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tow_token_svg as T
from tow_token_svg import Art, pal, ell, limb, fist, haft, unit, add, V, perp, INK, GOLD, BRASS, RED, METAL, WOOD, LEATH, BONE, IRON
from tow_token_lib import Sheet, wire_army
from tow_woc_big import Big, embed, fresh, wings
import tow_woc_big as WB
import tow_machines as M
import tow_og_big as OGB
import tow_emp_big as EB
import tow_redraw_rda as RDA
import tow_redraw_rdb as RDB
import tow_redraw_cd as CD
import tow_redraw_chd as CHD
import tow_redraw_ren as REN
import tow_redraw_mnt as MNT
import tow_redraw_imp as IMP
import tow_redraw_dwf as DWF
import tow_redraw_ok as OK
import tow_redraw_he as HE
import tow_redraw_hel as HEL
import tow_redraw_cat as CAT
import tow_redraw_bre as BRE
import tow_redraw_brt as BRT
import tow_redraw_wel as WEL
import tow_redraw_we as WE
import tow_redraw_tk as TK
import tow_redraw_tmb as TMB
import tow_redraw_lz_token as LZ
import tow_redraw_dc as DC
import tow_redraw_dae as DAE
import tow_redraw_drk as DRK
import tow_redraw_bm as BM
import tow_redraw_vc as VC
import tow_redraw_og as OG
import tow_redraw_nor as NOR

SHEET = Sheet(os.path.join(HERE, 'token-dwx'))
swap, relay = RDB.swap, RDB.relay


def canvas(base, ov):
    return round(base[0] * ov * 10), round(base[1] * ov * 10)


NEW = {}


def add_big(key, fn, base, ov, size=None, vs=(), kind='model'):
    SHEET.add(key, fn, base, ov, size or canvas(base, ov))
    NEW[key] = kind
    for j, v in enumerate(vs, 1):
        SHEET.add(f'{key}#v{j}', v, base, ov, size or canvas(base, ov))


# ---------------------------------------------------------------- where a picture was drawn: its module's sheets or BIG tables
def src(key, *mods):
    for mod in mods:
        for v in vars(mod).values():
            if isinstance(v, Sheet):
                for k, fn, *_ in v.items:
                    if k == key:
                        return fn
            elif isinstance(v, dict) and key in v and isinstance(v[key], tuple) and callable(v[key][0]):
                return v[key][0]
    raise KeyError(key)


def reframe(mod, fn, W, H, k, cy=None, shadow=None):
    """fn's beast as drawn in its own frame (the LAST embed fn makes, mod.embed, is the frame set into its square canvas),
    set into a W x H canvas at scale k instead"""
    def draw():
        got = []
        real = mod.embed

        def cap(a, o, cx, cy_, ox, oy, kk=1.0, **kw):
            got.append((o, ox, oy, kw))
            return real(a, o, cx, cy_, ox, oy, kk, **kw)
        with swap(mod, embed=cap):
            fn()
        o, ox, oy, kw = got[-1]
        a = Big(W, H)
        sx, sy = shadow or (o.w * 0.4 * k, o.h * 0.4 * k)
        a.shadow(W / 2, (cy or H / 2) + 10, sx, sy)
        embed(a, o, W / 2, cy or H / 2, ox, oy, k, **kw)
        return a
    return draw


def wider(fn, W, H):
    """fn's picture at the scale that keeps its length: a wider base, the same art at its own size"""
    def draw():
        o = fn()
        return relay(lambda: o, W, H, H / o.h)()
    return draw


def small_machine(fn, pts, k=0.55):
    """a 650 x 975 machine shortened to 650 x 650 (tow_redraw_rda.reshaped), then set on a 25 x 25 base at overhang 1.8"""
    def draw():
        sq = RDA.reshaped(fn, 650, pts)()
        a = Big(450, 450)
        a.shadow(225, 230, 175, 175)
        embed(a, sq, 225, 225, 325, 335, k, drop_shadow=True)
        return a
    return draw


B60, B50L, B4060, B50 = (60, 100), (50, 100), (40, 60), (50, 50)
C60, C50L, C4060 = (780, 1300), (650, 1300), (640, 960)

# ================================================================ 50 x 100 -> 60 x 100: the same drawing at its own scale
for key, fn in (('tow-dwx-iron-behemoth-on-60x100', src('tow-cd-iron-daemon', CD)),
                ('tow-dwx-sorcerer-bale-taurus-on-60x100', src('tow-chd-sorcerers-of-bullfather-bale-taurus', CHD)),
                ('tow-dwx-castellan-bale-taurus-on-60x100', src('tow-chd-despots-bale-taurus', CHD)),
                ('tow-dwx-general-royal-griffon-on-60x100', src('tow-mnt-emp-commanders-general-imperial-griffon', MNT)),
                ('tow-dwx-wizard-lord-royal-griffon-on-60x100', src('tow-mnt-emp-battle-wizards-battle-wizard-lord-imperial-griffon', MNT)),
                ('tow-dwx-junkflinger-on-60x100', src('tow-ok-scraplauncher', OK)),
                ('tow-dwx-gutcannon-on-60x100', src('tow-ok-great-ogre-cannon', OK)),
                ('tow-dwx-skycutter-on-60x100', src('tow-he-skycutter', HE))):
    add_big(key, relay(fn, *C60, 1.04), B60, 1.3)
add_big('tow-dwx-war-wagon-on-60x100', relay(src('tow-emp-war-wagon', EB), *C60, 1.0, kx=1.15), B60, 1.3)

# ================================================================ 30 x 60 -> 40 x 60: the rider and mount at their own scale
for key, fn in (('tow-dwx-pegasus-mage-on-40x60', src('tow-imp-pegasus-wizard', IMP)),
                ('tow-dwx-pegasus-captain-on-40x60', src('tow-imp-pegasus-captain', IMP)),
                ('tow-dwx-unmade-mount-on-40x60', src('tow-woc-daemonic-mount', WB)),
                ('tow-dwx-mage-unicorn-on-40x60', src('tow-hel-mages-unicorn', HEL)),
                ('tow-dwx-damsel-unicorn-on-40x60', src('tow-bre-fay-enchantress-silver-unicorn', BRE)),
                ('tow-dwx-lyonne-lord-mounted-on-40x60', src('tow-brt-lord-mounted', BRT)),
                ('tow-dwx-weavesinger-unicorn-on-40x60', src('tow-wel-spellsingers-unicorn', WEL)),
                ('tow-dwx-sorceress-dark-pegasus-on-40x60', src('tow-drk-sorceresses-dark-pegasus', DRK)),
                ('tow-dwx-vhar-lord-dark-pegasus-on-40x60', src('tow-drk-commanders-dark-pegasus', DRK))):
    add_big(key, wider(fn, *C4060), B4060, 1.6)
for role in ('', '-champion', '-standard', '-musician'):
    add_big(f'tow-dwx-pegasus-knight{role}-on-40x60', wider(src(f'tow-brt-pegasus-knight{role}', BRT), *C4060), B4060, 1.6)
# the paladin's pegasus (40 x 40 -> 40 x 60): bre's own pegasus drawn on its 640 square, set into the longer canvas
add_big('tow-dwx-paladin-pegasus-on-40x60', relay(src('tow-bre-lords-pegasus', BRE), *C4060, 1.0), B4060, 1.6)

# ================================================================ 60 x 100 -> 50 x 100: a little smaller
add_big('tow-dwx-great-carnivore-on-50x100', relay(src('tow-lz-great-carnivore', LZ), *C50L, 0.85), B50L, 1.3)

# ================================================================ square pictures on a long base: the beast's own frame, bigger
add_big('tow-dwx-sorcerer-great-taurus-on-60x100', reframe(CHD, src('tow-chd-sorcerers-of-bullfather-great-taurus', CHD), *C60, 1.1), B60, 1.3)
add_big('tow-dwx-castellan-great-taurus-on-60x100', reframe(CHD, src('tow-chd-despots-great-taurus', CHD), *C60, 1.1), B60, 1.3)
add_big('tow-dwx-sorcerer-lammasu-on-50x75', reframe(CHD, src('tow-chd-sorcerers-of-bullfather-lammasu', CHD), 650, 975, 0.86), (50, 75), 1.3)
add_big('tow-dwx-noble-griffon-on-60x100', reframe(HEL, src('tow-hel-commanders-griffon', HEL), *C60, 0.96), B60, 1.3)
add_big('tow-dwx-vhar-lord-manticore-on-60x100', reframe(DRK, src('tow-drk-commanders-manticore', DRK), *C60, 1.1), B60, 1.3)
add_big('tow-dwx-beastmaster-manticore-on-60x100', reframe(DRK, src('tow-drk-beastmaster-manticore', DRK), *C60, 1.1), B60, 1.3)


def realm_griffon(rider):
    """the plain Griffon (grey, red-and-white caparison) on 60 x 100: mnt's griffon frame at 0.96, the rider at 1.35"""
    def draw():
        a = Big(*C60)
        a.shadow(390, 660, 300, 500)
        o = MNT.griffon_frame(a, EB.DGRY, EB.FEATH, (RED, MNT.WHITE))
        P = MNT.framed(a, o, 390, 650, 390, 660, 0.96)
        rider(a, *P(390, 640), 1.35)
        return a
    return draw


add_big('tow-dwx-realm-general-griffon-on-60x100', realm_griffon(MNT.gen_r), B60, 1.3)


def juggernaut_herald():
    """50 x 75: the herald of wrath on its brass beast (mnt's picture), the beast drawn longer"""
    a = Big(650, 975)
    a.shadow(325, 500, 190, 400)
    DC.juggernaut(a, 325, 470, 1.32)
    DC.ride(a, MNT.KH_HERALD, 325, 480, 1.15)
    return a


add_big('tow-dwx-wrath-herald-juggernaut-on-50x75', juggernaut_herald, (50, 75), 1.3)

# ================================================================ bull centaurs: chd's hewers are drawn 50 x 75 already (copied, not drawn)

# ================================================================ war machines on 25 x 25 / 50 x 50
add_big('tow-dwx-groundbreaker-mortar-on-25x25', small_machine(src('tow-cd-dreadquake-mortar', CD), RDA.SHORT), (25, 25), 1.8, (450, 450), kind='machine')
add_big('tow-dwx-bombard-on-25x25', small_machine(src('tow-ren-bombard', REN), RDA.SHORT), (25, 25), 1.8, (450, 450), kind='machine')
add_big('tow-dwx-marchlords-organ-gun-on-50x50', relay(RDA.reshaped(src('tow-ren-organ-gun', REN), 650, RDA.SHORT), 650, 650, 0.92), B50, 1.3, kind='machine')


def urn_small():
    """25 x 25: the urn of souls (rdb's 50 x 50 picture) set on a 450 canvas"""
    a = Big(450, 450)
    a.shadow(225, 230, 170, 170)
    embed(a, src('tow-rdb-tk-casket', RDB)(), 225, 225, 325, 325, 0.5, drop_shadow=True)
    return a


add_big('tow-dwx-urn-of-souls-on-25x25', urn_small, (25, 25), 1.8, (450, 450))

# ================================================================ the rest, one by one
add_big('tow-dwx-pedal-cart-on-50x100', relay(src('tow-og-pump-wagon', OGB), *C50L, 1.25, ocy=487, kx=1.0), B50L, 1.3)


def king_shieldbearers():
    """50 x 50: the king on his shield, carried by four bearers (dwf's two bearers, and two more at the sides)"""
    def draw():
        a = Big(800, 800)
        a.shadow(400, 410, 330, 330)
        o = src('tow-dwf-lords-king-shieldbearers', DWF)()
        embed(a, o, 400, 400, 200, 400, 0.88, drop_shadow=True)
        return a
    return draw


add_big('tow-dwx-king-shieldbearers-on-50x50', king_shieldbearers(), B50, 1.6)


def peryton():
    """75 x 50: bm's peryton (its own 650 x 1083 frame at the scale it had), great bat wings spread across the wide base"""
    def draw():
        got = []
        real = BM.embed

        def cap(a, o, cx, cy_, ox, oy, kk=1.0, **kw):
            got.append((o, ox, oy))
            return real(a, o, cx, cy_, ox, oy, kk, **kw)
        with swap(BM, embed=cap):
            src('tow-bm-winged-stag', BM)()
        o, ox, oy = got[-1]
        a = Big(975, 650)
        a.shadow(487, 335, 420, 280)
        embed(a, o, 487, 325, ox, oy, 0.85, drop_shadow=True)
        wings(a, 487, 300, p=pal('#4a3a2c', '#221a12', '#7a6650'))
        return a
    return draw


add_big('tow-dwx-peryton-on-75x50', peryton(), (75, 50), 1.3)


def bone_scorpion():
    """75 x 50: tk's scorpion set into the wide canvas, legs and claws spread"""
    return relay(src('tow-tk-tomb-scorpion', TK), 975, 650, 0.8, kx=1.2)


add_big('tow-dwx-bone-scorpion-on-75x50', bone_scorpion(), (75, 50), 1.3)


def chariot_of_the_gods():
    """100 x 150: the great king on his golden chariot (tmb's 100 x 100 picture), the four steeds drawn out longer"""
    return relay(src('tow-tmb-imperishable-king', TMB), 1300, 1950, 1.1)


add_big('tow-dwx-chariot-of-the-gods-on-100x150', chariot_of_the_gods(), (100, 150), 1.3)

add_big('tow-dwx-endurance-beast-on-50x75', relay(src('tow-dc-plague-beast', DC), 650, 975, 1.0, kx=0.95), (50, 75), 1.3)
add_big('tow-dwx-rapture-fiend-on-50x75', relay(RDA.fiend, 650, 975, 0.82), (50, 75), 1.3)
add_big('tow-dwx-blighted-greater-on-150x100', relay(src('tow-dc-plague-greater', DC), 1950, 1300, 0.98, kx=1.5), (150, 100), 1.3)
add_big('tow-dwx-flaying-chariot-on-100x60', relay(DAE.flaying chariot, 1300, 780, 1.0), (100, 60), 1.3)


def cipher_herald_disc():
    """50 x 50: the herald of cipher on its disc (rda's disc and dc's herald), bigger"""
    a = Big(800, 800)
    a.shadow(400, 410, 310, 300)
    RDA.disc(a, 400, 410, 300, 275)
    DC.ride(a, DC.herald('change'), 400, 400, 1.5)
    return a


add_big('tow-dwx-cipher-herald-disc-on-50x50', cipher_herald_disc, B50, 1.6)


def rapture_herald_steed():
    """30 x 60: the herald of rapture on a daemon steed (dc's seeker steed, the herald riding)"""
    a = Big(480, 960)
    a.shadow(240, 480, 100, 330)
    STEED = pal('#c8a0d8', '#7a5a8a', '#f0d8f8')
    b = fresh(400, 800, a)
    WB.horse(b, STEED, pal('#6a2a8a', '#36104a', '#9a5aba'))
    b.tube([(200, 720), (210, 790)], 10, pal('#e04a8a', '#8a1a4a', '#ff8ac0')['b'], '#8a1a4a', None)
    embed(a, b, 240, 60, 200, 60, 1.14)
    DC.ride(a, DC.herald('excess'), 240, 450, 1.08)
    return a


add_big('tow-dwx-rapture-herald-steed', rapture_herald_steed, (30, 60), 1.6)


# ---------------------------------------------------------------- the bat-beasts (vc's great bat, the Dreadwing)
def abyssal_terror(rider_fig, k_rider=1.25):
    """50 x 100: a winged bat-beast smaller than the great one (vc's terrorgheist frame at 0.82), the rider astride its
    shoulders"""
    def draw():
        a = Big(*C50L)
        a.shadow(325, 670, 240, 480)
        o = VC.terrorgheist()
        embed(a, o, 325, 650, 390, 680, 0.82, drop_shadow=True)
        rider_fig(a, 325, 600, k_rider)
        return a
    return draw


def ride_vc(B, weapon, shield=False):
    pic = VC.figure(B, weapon, shield, 'champion')

    def put(a, x, y, k):
        B.nolegs = True
        try:
            f = pic()
        finally:
            B.nolegs = False
        embed(a, f, x, y, 200, 220, k, drop_shadow=True)
    return put


VAMP = VC.vampire()
NECRO = VC.Human(VC.BLACKC, VC.CRIM, hat='hood', robe=True, skin=VC.PALE, cloak=VC.BLACKC)
add_big('tow-dwx-blood-count-abyssal-terror', abyssal_terror(ride_vc(VAMP, 'sword')), B50L, 1.3)
add_big('tow-dwx-necromancer-abyssal-terror', abyssal_terror(ride_vc(NECRO, 'staff')), B50L, 1.3)


def ghoul_king_dreadwing():
    """100 x 150: the ghoul king on the great bat-beast (vc's terrorgheist at 1.45), crouched on its back"""
    a = Big(1300, 1950)
    a.shadow(650, 990, 520, 760)
    o = VC.terrorgheist()
    embed(a, o, 650, 975, 390, 680, 1.45, drop_shadow=True)
    G = VC.ghoul(0)
    pic = VC.claws(G)
    G.nolegs = True
    try:
        f = pic()
    finally:
        G.nolegs = False
    embed(a, f, 650, 880, 200, 220, 2.0, drop_shadow=True)
    return a


add_big('tow-dwx-ghoul-king-dreadwing', ghoul_king_dreadwing, (100, 150), 1.3)


# ---------------------------------------------------------------- a goblin boss on his great wolf (25 x 50)
def boss_on_wolf():
    a = Big(400, 800)
    a.shadow(200, 400, 110, 270)
    OGB.wolf(a, 200, 80, 1.14, coat=pal('#4a4440', '#201c1a', '#7a7068'))
    G = OG.Gob(True, 2, 1.0)
    OGB.rider(a, G, 'spear', True, 'champion', 200, 360, 1.12)
    # the trophy rack on his back: a pole with skulls and teeth
    a.tube([(200, 300), (200, 210)], 8, WOOD['b'], WOOD['d'], WOOD['l'])
    a.tube([(160, 220), (240, 220)], 7, WOOD['b'], WOOD['d'], WOOD['l'])
    for x in (164, 200, 236):
        a.blob(ell(x, 210, 13, 12), BONE['l'], BONE['d'], BONE['b'], ink=3)
    return a


add_big('tow-dwx-titch-on-nosher', boss_on_wolf, (25, 50), 1.6)

# ---------------------------------------------------------------- the lianshi on a Great Spirit Longma (60 x 100)
def great_longma():
    """60 x 100: cat's longma rider (the champion's dragon-helmed look) on a bigger, pale-gold Great Spirit Longma"""
    a = Big(*C60)
    a.shadow(390, 660, 250, 500)
    CAT.put_longma(a, 390, 640, 1.22, coat=pal('#f0ead8', '#b0a688', '#ffffff'), mane=GOLD)
    CAT.rider_on(a, CAT.jb(1, 'dragon'), 'sword', 'champion', cx=390, cy=630, k=1.15, shield=True)
    return a


add_big('tow-dwx-lianshi-great-longma-on-60x100', great_longma, B60, 1.3)


# ---------------------------------------------------------------- a goblin boss on a Gigantic Spider (50 x 50)
def boss_on_spider():
    """50 x 50: og's spider rider at the size of the gigantic spider, the boss in his champion's kit"""
    a = Big(800, 800)
    a.shadow(400, 420, 330, 330)
    OGB.spider(a, 400, 430, 1.45)
    OGB.rider(a, OG.Gob(True, 1, 1.0), 'spear', True, 'champion', 400, 375, 1.35)
    return a


add_big('tow-dwx-boss-gigantic-spider-on-50x50', boss_on_spider, B50, 1.6)


# ---------------------------------------------------------------- a beast keeper and his hound (25 x 50)
def beast_keeper():
    """25 x 50: the copy fields the keeper on his beasts' base; we's scout look (hooded, light armour) with a hand weapon, his
    hound (we's grey wolf) behind him"""
    a = Big(400, 800)
    a.shadow(200, 400, 120, 300)
    OGB.wolf(a, 200, 40, 0.56, coat=pal('#4a4a50', '#22222a', '#7a7a84'))
    embed(a, WE.figure(WE.SCOUT[0], 'sword', False)(), 200, 560, 200, 220, 1.0, drop_shadow=True)
    return a


add_big('tow-dwx-beast-keeper-on-25x50', beast_keeper, (25, 50), 1.6)


# ---------------------------------------------------------------- the keeper's four beasts on his 25 x 50 base
def pack_beast(kind):
    """25 x 50: we's four beasts (tow_redraw_we.beast: og's grey wolf, he's tawny lion, og's brown boar, we's bear) in their
    own colours, head DOWN, drawn bigger along the long base instead of squeezed into the 40 x 40 square"""
    def draw():
        a = Big(400, 800)
        a.shadow(200, 410, 115, 265)
        if kind == 'hound':
            OGB.wolf(a, 200, 70, 1.15, pal('#4a4a50', '#22222a', '#7a7a84'))
        elif kind == 'cat':
            TAWNY = pal('#c8a060', '#866030', '#ecca90')
            HE.lion(a, 200, 470, 1.05, TAWNY, TAWNY)
        elif kind == 'boar':
            OGB.boar(a, 200, 30, 1.25, pal('#5a4a30', '#2e2416', '#8a7a5a'))
        else:
            b = fresh(400, 800, a)
            WE.bear(b, 200, 400, 1.0)
            RDA.embed2(a, b, 200, 410, 200, 400, 0.98, 1.32)
        return a
    return draw


for kind, name in (('hound', 'hound'), ('cat', 'forest-cat'), ('boar', 'sylvan-boar'), ('bear', 'bear')):
    add_big(f'tow-dwx-{name}-on-25x50', pack_beast(kind), (25, 50), 1.6)

KINDS = NEW
globals().update(wire_army('dwx', [SHEET], {}))
NEW = {k: (fn, b, KINDS.get(k, kind)) for k, (fn, b, kind) in NEW.items()}

if __name__ == '__main__':
    from tow_token_lib import main
    main(SHEET, sys.argv)
