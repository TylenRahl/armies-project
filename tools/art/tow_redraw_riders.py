# MOUNTED MUSICIANS AND STANDARD BEARERS for the Empire light cavalry (2026-12-11, TylenRahl: "musician for pistolers
# is not on a horse"). The drawings are tow_emp_big.light_rider with a command role; this renders only them.
#
#   python3 tools/art/tow_redraw_riders.py svg && tools/art/token-svg/shot.sh tools/art/token-riders 960
#   python3 tools/art/tow_redraw_riders.py write
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from tow_token_lib import Sheet
from tow_emp_big import BIG

ROOT = os.path.dirname(os.path.dirname(HERE))
KEYS = [f'tow-emp-{u}-{r}' for u in ('pistolier', 'outrider', 'road-warden') for r in ('standard', 'musician')]
SHEET = Sheet(os.path.join(HERE, 'token-riders'))
for k in KEYS:
    fn, base, ov = BIG[k]
    SHEET.add(k, fn, base, ov, (480, 960))   # the size light_rider draws on

if __name__ == '__main__':
    if sys.argv[1:] == ['write']:
        path = os.path.join(ROOT, 'public/images/manifest.json')
        text = open(path).read()
        have = json.loads(text)
        new = ''
        for k in KEYS:
            SHEET.token(k).save(os.path.join(ROOT, f'public/images/{k}.png'))
            if k not in have:
                new += f',\n  "{k}": {{ "file": "{k}.png", "baseMm": [30, 60], "kind": "model", "overhang": 1.6 }}'
        if new:
            text = text.rstrip().rstrip('}').rstrip() + new + '\n}\n'
            json.loads(text)
            open(path, 'w').write(text)
        print('written', len(KEYS))
    else:
        SHEET.write_svg()
