# THE DARK ELF HARPY (2026-12-11, TylenRahl: "harpy sprite is old on WAP ... make a new one"). The old picture was a
# placeholder swordsman blob. A winged woman seen from above, facing DOWN like every token design: two great bat
# wings with finger bones and claws, pale skin, long black hair, clawed hands reaching and taloned feet.
#
#   python3 tools/art/tow_redraw_harpy.py svg && tools/art/token-svg/shot.sh tools/art/token-harpy 400 400
#   python3 tools/art/tow_redraw_harpy.py write
import json
import os
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from tow_token_svg import Art, pal, ell, torso, BONE
from tow_token_lib import Sheet

ROOT = os.path.dirname(os.path.dirname(HERE))
SKIN = pal('#d9b8a8', '#96705f', '#f6dccd')
WING = pal('#5b2f7e', '#2c1140', '#8d55b5')
MEMB = pal('#43205f', '#1f0a30', '#6a3c8e')
HAIR = pal('#2a2030', '#0e0814', '#55455f')


def harpy():
    a = Art()
    a.shadow(200, 215, 160, 105)
    for s in (-1, 1):
        x = lambda v: 200 + s * v
        # the membrane, scalloped along its trailing edge
        a.blob([(x(26), 190), (x(92), 128), (x(192), 104, 1), (x(176), 168), (x(190), 236, 1), (x(142), 214),
                (x(132), 276, 1), (x(88), 238), (x(62), 282, 1), (x(30), 238)], WING['b'], WING['d'], WING['l'])
        for tip in ((190, 234), (132, 274), (62, 280)):   # the finger bones
            a.tube([(x(96), 134), (x(tip[0] - 6), tip[1] - 12)], 9, MEMB['b'], MEMB['d'], MEMB['l'])
        a.tube([(x(24), 192), (x(94), 130), (x(188), 106)], 18, MEMB['b'], MEMB['d'], MEMB['l'], smoothc=True)   # the arm of the wing
        a.blob([(x(86), 122), (x(98), 86, 1), (x(110), 126)], BONE['b'], BONE['d'], None, sharp=True, ink=4)   # the thumb claw
        # a taloned foot trailing behind
        a.tube([(x(16), 150), (x(30), 108)], 16, SKIN['b'], SKIN['d'], SKIN['l'])
        for d in (-12, 4, 20):
            a.blob([(x(24 + d), 108), (x(30 + d * 1.3), 76, 1), (x(38 + d), 108)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
        # an arm reaching forward, three claws
        a.tube([(x(30), 224), (x(56), 270), (x(40), 304)], 20, SKIN['b'], SKIN['d'], SKIN['l'], smoothc=True)
        for d in (-14, 0, 14):
            a.blob([(x(32 + d), 302), (x(36 + d * 1.6), 336, 1), (x(48 + d), 302)], BONE['b'], BONE['d'], None, sharp=True, ink=3)
    torso(a, 200, 205, 54, 60, SKIN)
    a.blob([(176, 168), (224, 168), (216, 204), (200, 190, 1), (184, 204)], WING['b'], WING['d'], WING['l'])   # a scrap of cloth
    for dx, end in ((-26, 152), (26, 146)):   # two long locks of hair streaming back
        a.tube([(200 + dx * 0.5, 250), (200 + dx * 1.3, 205), (200 + dx * 1.1, end)], 13, HAIR['b'], HAIR['d'], HAIR['l'], smoothc=True)
    a.blob(ell(200, 260, 30, 30), HAIR['b'], HAIR['d'], HAIR['l'])
    a.blob(ell(200, 272, 25, 24), SKIN['b'], SKIN['d'], SKIN['l'])
    for s in (-1, 1):
        a.dot(200 + s * 9, 280, 4.5, '#ff3b1f')
    return a


SHEET = Sheet(os.path.join(HERE, 'token-harpy'))
SHEET.add('tow-de-harpy', harpy, (25, 25), 1.6)

if __name__ == '__main__':
    if sys.argv[1:] == ['write']:
        png = os.path.join(ROOT, 'public/images/tow-de-harpy.png')
        old = os.path.join(HERE, 'superseded-pictures/tow-de-harpy.before-1211.png')
        if not os.path.exists(old):
            shutil.copy(png, old)
        SHEET.token('tow-de-harpy').save(png)
        path = os.path.join(ROOT, 'public/images/manifest.json')
        text = open(path).read()
        m = json.loads(text)
        if m['tow-de-harpy'].get('overhang') != 1.6:
            import re
            text, n = re.subn(r'("tow-de-harpy":\s*\{[^}]*?)(\s*\})', r'\1, "overhang": 1.6\2', text, count=1)
            assert n == 1
            json.loads(text)
            open(path, 'w').write(text)
        print('written', png)
    else:
        SHEET.write_svg()
