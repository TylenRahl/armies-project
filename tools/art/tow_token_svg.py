# 13 RADICAL TOKEN DESIGNS EACH FOR THE CHAOS WARRIOR AND THE ORC BOY.
# Two rounds of tokens drawn pixel by pixel in code (public/tow-token-units*.png) came out stiff,
# symmetric and rubbery. This round draws each figure as a 400x400 VECTOR illustration instead —
# curved outlines, a thick ink line, hard cel shading, asymmetric poses, like learning/ideas/orcwarrioraxe.jpg —
# and shrinks it to a pixel token with the SAME converter as the ideas pictures (token_convert.py).
#
# Camera: top-down token, high overhead looking slightly forward; the figure FACES DOWN the picture.
# Image-left is the figure's right hand (main weapon), image-right its left (shield).
# Rules kept (t-ow-sprites): nothing crosses the head/face; hands never through shields; shields
# tilted with a rim band; two-handed weapons across the front; curved axes; long weapons on diagonals.
#
#   python3 tools/art/tow_token_svg.py svg     -> tools/art/token-svg/all.html (+ one .svg per design)
#   python3 tools/art/tow_token_svg.py sheet   -> reads tools/art/token-svg/all.png (chromium screenshot),
#                                             writes tokens + previews/tow-token-radical.png
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
OUT = os.path.join(HERE, 'token-svg')
SHEET = os.path.join(ROOT, 'tools', 'art', 'previews', 'tow-token-radical.png')
TITLE = 'TOKENS round 3 — vector illustrations (left) shrunk by token_convert.py: 96 px token at 2x | 5x3 regiment (64 px tokens on 40 px bases) | table size'
S = 400
INK = '#151114'
IW = 6  # ink width at 400 px


# ---------------------------------------------------------------- geometry
def V(a, b):
    return (b[0] - a[0], b[1] - a[1])


def add(p, v, k=1.0):
    return (p[0] + v[0] * k, p[1] + v[1] * k)


def unit(v):
    L = math.hypot(*v) or 1
    return (v[0] / L, v[1] / L)


def perp(u):
    return (-u[1], u[0])


def ang(deg):
    r = math.radians(deg)
    return (math.cos(r), math.sin(r))


def local(P, u, side=1):
    """-> f(a, b): a along u, b along the normal (flipped by side)."""
    n = perp(u)
    return lambda a, b: (P[0] + u[0] * a + n[0] * b * side, P[1] + u[1] * a + n[1] * b * side)


def ell(cx, cy, rx, ry, n=12, rot=0, sq=0.0):
    out = []
    for i in range(n):
        t = 2 * math.pi * i / n
        c, s = math.cos(t), math.sin(t)
        if sq:  # squarer
            c = math.copysign(abs(c) ** (1 - sq), c)
            s = math.copysign(abs(s) ** (1 - sq), s)
        x, y = rx * c, ry * s
        r = math.radians(rot)
        out.append((cx + x * math.cos(r) - y * math.sin(r), cy + x * math.sin(r) + y * math.cos(r)))
    return out


def smooth(pts, closed=True, k=1.0):
    """Catmull-Rom through points -> SVG path. A point (x, y, 1) is a sharp corner."""
    P = [(p[0], p[1]) for p in pts]
    sharp = [len(p) > 2 and p[2] for p in pts]
    n = len(P)
    f = lambda v: f'{v:.1f}'
    d = [f'M{f(P[0][0])},{f(P[0][1])}']
    segs = n if closed else n - 1
    for i in range(segs):
        p0 = P[(i - 1) % n] if (closed or i > 0) else P[i]
        p1, p2 = P[i], P[(i + 1) % n]
        p3 = P[(i + 2) % n] if (closed or i + 2 < n) else p2
        c1 = p1 if sharp[i] else (p1[0] + (p2[0] - p0[0]) / 6 * k, p1[1] + (p2[1] - p0[1]) / 6 * k)
        c2 = p2 if sharp[(i + 1) % n] else (p2[0] - (p3[0] - p1[0]) / 6 * k, p2[1] - (p3[1] - p1[1]) / 6 * k)
        d.append(f'C{f(c1[0])},{f(c1[1])} {f(c2[0])},{f(c2[1])} {f(p2[0])},{f(p2[1])}')
    if closed:
        d.append('Z')
    return ' '.join(d)


def poly(pts):
    return 'M' + ' L'.join(f'{p[0]:.1f},{p[1]:.1f}' for p in pts) + ' Z'


def bbox(pts):
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)


# ---------------------------------------------------------------- the canvas
class Art:
    _seq = 0

    def __init__(self):
        self.el = []
        self.n = 0

    def raw(self, s):
        self.el.append(s)

    def blob(self, pts, base, dark, light=None, sharp=False, ink=IW, shade=1.0, hl=0.42):
        """A filled shape with hard cel shading: dark rim bottom-right, base, a light patch top-left."""
        d = poly(pts) if sharp else smooth(pts)
        x0, y0, x1, y1 = bbox(pts)
        w, h = x1 - x0, y1 - y0
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        ox, oy = min(9, 0.07 * w + 1.5) * shade, min(11, 0.09 * h + 1.5) * shade
        # (a name unique in the WHOLE render page: every drawing is inline in one HTML page, where a repeated id
        # resolves to the first drawing's clip shape and the shading was lost — found 2026-10-14)
        self.n += 1
        Art._seq += 1
        cid = f'c{Art._seq}'
        s = [f'<clipPath id="{cid}"><path d="{d}"/></clipPath>', f'<path d="{d}" fill="{dark}"/>',
             f'<g clip-path="url(#{cid})"><path d="{d}" fill="{base}" transform="translate({-ox:.1f},{-oy:.1f})"/>']
        if light:
            hx, hy = cx - w * 0.17, cy - h * 0.2
            s.append(f'<path d="{d}" fill="{light}" transform="translate({hx:.1f},{hy:.1f}) scale({hl}) translate({-cx:.1f},{-cy:.1f})"/>')
        s.append('</g>')
        if ink:
            s.append(f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{ink}" stroke-linejoin="round"/>')
        self.el.append(''.join(s))

    def flat(self, pts, fill, sharp=False, ink=IW, opacity=1):
        d = poly(pts) if sharp else smooth(pts)
        st = f' stroke="{INK}" stroke-width="{ink}" stroke-linejoin="round"' if ink else ''
        self.el.append(f'<path d="{d}" fill="{fill}" opacity="{opacity}"{st}/>')

    def line(self, pts, w, col, cap='round', smoothc=False, opacity=1):
        d = smooth(pts, closed=False) if smoothc else 'M' + ' L'.join(f'{p[0]:.1f},{p[1]:.1f}' for p in pts)
        self.el.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="{cap}" stroke-linejoin="round" opacity="{opacity}"/>')

    def tube(self, pts, w, base, dark, light=None, cap='round', smoothc=False):
        """A stroked haft / chain / strap with ink, shade and highlight."""
        self.line(pts, w + 2 * IW, INK, cap, smoothc)
        self.line(pts, w, dark, cap, smoothc)
        off = [(p[0] - w * 0.14, p[1] - w * 0.14) for p in pts]
        self.line(off, w * 0.55, base, cap, smoothc)
        if light:
            off2 = [(p[0] - w * 0.25, p[1] - w * 0.25) for p in pts]
            self.line(off2, max(2, w * 0.18), light, cap, smoothc)

    def dot(self, x, y, r, col, ink=0):
        st = f' stroke="{INK}" stroke-width="{ink}"' if ink else ''
        self.el.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{col}"{st}/>')

    def shadow(self, cx=200, cy=222, rx=128, ry=104):
        self.el.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="#9a9a9a"/>')

    def svg(self):
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{S}" height="{S}" viewBox="0 0 {S} {S}">'
                f'<rect width="{S}" height="{S}" fill="#ffffff"/>' + ''.join(self.el) + '</svg>')


# ---------------------------------------------------------------- palettes
def pal(base, dark, light):
    return {'b': base, 'd': dark, 'l': light}


STEEL = pal('#4a5468', '#262c3a', '#8592ab')
BLACKP = pal('#33343c', '#17181d', '#6a6c78')
GOLD = pal('#c99a33', '#7f5c17', '#f3d77c')
BRASS = pal('#b57d2c', '#6e4513', '#e8bc66')
RED = pal('#9a2126', '#5b0f14', '#d0464a')
METAL = pal('#a9b0b6', '#5f676e', '#e9eef0')
RUST = pal('#8e5a2e', '#55331a', '#c08551')
WOOD = pal('#86582f', '#4f3218', '#b88552')
LEATH = pal('#6c4528', '#3f2614', '#9a6a40')
FUR = pal('#7a6a58', '#463b30', '#ab9a84')
BONE = pal('#ddd0a8', '#9c8d64', '#fff6dc')
GREEN = pal('#6e9a3a', '#405f1e', '#a2cc5e')
DGREEN = pal('#4f7a2c', '#2d4a17', '#7eab4a')
SKINP = pal('#7aa043', '#4a6824', '#b0d36c')
NURG = pal('#7d8a4a', '#4a5426', '#adb873')
TZE = pal('#2f5fa8', '#173363', '#69a1e6')
SLA = pal('#7b4a9a', '#45255c', '#b484d3')
KHO = pal('#a4262a', '#5e1014', '#df5a52')
CHECK = pal('#d1d1c8', '#202020', '#ffffff')
IRON = pal('#3d4046', '#1d1f23', '#757b85')
YEL = pal('#e3a52b', '#9c6614', '#ffd56a')
BLUEC = pal('#7aa7cc', '#3f6788', '#b9d8ee')
PAINT = '#2f6fd0'


# ---------------------------------------------------------------- body parts
def taper(A, B, wa, wb, bulge=1.12, at=0.38):
    u = unit(V(A, B)); n = perp(u)
    L = math.hypot(*V(A, B))
    M = add(A, u, L * at)
    wm = max(wa, wb) / 2 * bulge
    return [add(A, u, -wa * 0.42), add(A, n, wa / 2), add(M, n, wm), add(B, n, wb / 2),
            add(B, u, wb * 0.42), add(B, n, -wb / 2), add(M, n, -wm), add(A, n, -wa / 2)]


def limb(a, A, B, wa, wb, p, bulge=1.12):
    a.blob(taper(A, B, wa, wb, bulge), p['b'], p['d'], p['l'])


def fist(a, P, r, p, toward=(0, 1)):
    """A clenched hand; knuckle line facing `toward`."""
    a.blob(ell(P[0], P[1], r, r * 0.92, 10, sq=0.25), p['b'], p['d'], p['l'])
    u = unit(toward); n = perp(u)
    k = add(P, u, r * 0.35)
    a.line([add(k, n, -r * 0.6), add(add(k, u, r * 0.12), n, 0), add(k, n, r * 0.6)], 3, INK, smoothc=True)


def arm(a, S_, E, H, up, fore, hand, w=(40, 30, 24), gaunt=None):
    limb(a, S_, E, w[0], w[1] * 1.05, up)
    limb(a, E, H, w[1], w[2], fore, bulge=1.18)
    if gaunt:  # a bracer / vambrace over the forearm
        u = unit(V(E, H))
        g0 = add(E, u, math.hypot(*V(E, H)) * 0.35)
        limb(a, g0, H, w[1] * 1.12, w[2] * 1.15, gaunt, bulge=1.05)
    fist(a, H, w[2] * 0.72, hand, V(E, H))


def pad(a, C, rx, ry, p, trim=None, rot=0, spikes=0, spike_col=None, out=1, trimw=7):
    """A shoulder plate seen from above: a dome with an optional rim band and spikes along the outside."""
    if spikes:
        sc = spike_col or METAL
        for i in range(spikes):
            t = math.radians(rot - 70 + 140 * (i + 0.5) / spikes) if out > 0 else math.radians(rot + 110 + 140 * (i + 0.5) / spikes)
            d = (math.cos(t), math.sin(t))
            base = (C[0] + d[0] * rx * 0.75, C[1] + d[1] * ry * 0.75)
            tip = (C[0] + d[0] * (rx + 30), C[1] + d[1] * (ry + 30))
            n = perp(d)
            a.blob([add(base, n, 9), (tip[0], tip[1], 1), add(base, n, -9)], sc['b'], sc['d'], None, shade=0.5)
    if trim:
        a.blob(ell(C[0], C[1], rx, ry, 14, rot), trim['b'], trim['d'], trim['l'])
        a.blob(ell(C[0] - 2, C[1] - 3, rx - trimw, ry - trimw, 14, rot), p['b'], p['d'], p['l'], ink=3)
    else:
        a.blob(ell(C[0], C[1], rx, ry, 14, rot), p['b'], p['d'], p['l'])


def legs(a, L, R, p, boot, hipL=(176, 228), hipR=(224, 228), w=34):
    for hip, ft in ((hipL, L), (hipR, R)):
        limb(a, hip, ft, w, w * 0.9, p)
        a.blob(ell(ft[0], ft[1] + 6, w * 0.55, w * 0.7, 10, sq=0.2), boot['b'], boot['d'], boot['l'])


def torso(a, cx, cy, w, h, p, belly=None, sq=0.15, rot=0):
    a.blob(ell(cx, cy, w, h, 14, rot, sq), p['b'], p['d'], p['l'], hl=0.35)
    if belly:
        a.blob(ell(cx, cy + h * 0.45, w * 0.55, h * 0.45, 12, rot), belly['b'], belly['d'], belly['l'], ink=4)


def cloak(a, pts, p):
    a.blob(pts, p['b'], p['d'], p['l'], hl=0.3)


# ---------------------------------------------------------------- heads
def chaos_helm(a, C, r, p, style='dome', trim=GOLD, horn=BONE, eye='#ff3b1f'):
    # the helm sits FORWARD of the shoulder pads (not level with them) and a tone lighter, so the
    # head never reads as a third pad
    x, y = C[0], C[1] + 14
    p = {'b': p['l'], 'd': p['b'], 'l': '#ffffff' if p['l'] > '#a' else p['l']}
    a.blob(ell(x, y - r * 0.55, r * 0.8, r * 0.45, 12), p['d'], '#0d0e12', None, ink=IW)  # gorget
    # the face plate peeks out at the front (bottom) — a dark visor band, no face
    a.blob(ell(x, y + r * 0.42, r * 0.78, r * 0.55, 12), p['d'], '#0d0e12', None, ink=IW)
    a.line([(x - r * 0.42, y + r * 0.78), (x - r * 0.1, y + r * 0.86)], 4, eye)
    a.line([(x + r * 0.1, y + r * 0.86), (x + r * 0.42, y + r * 0.78)], 4, eye)
    if style == 'horns':
        for s in (-1, 1):
            a.blob([(x + s * r * 0.7, y - r * 0.1), (x + s * r * 1.5, y - r * 0.55), (x + s * r * 1.9, y - r * 1.25, 1),
                    (x + s * r * 1.45, y - r * 0.85), (x + s * r * 0.85, y + r * 0.3)], horn['b'], horn['d'], horn['l'])
    if style == 'ram':
        for s in (-1, 1):
            cx_, cy_ = x + s * r * 1.15, y + r * 0.15
            a.tube([(x + s * r * 0.6, y - r * 0.3), (cx_ + s * r * 0.3, y - r * 0.75), (cx_ + s * r * 0.75, cy_),
                    (cx_ + s * r * 0.2, cy_ + r * 0.55), (cx_ - s * r * 0.1, cy_ + r * 0.1)], r * 0.36, horn['b'], horn['d'], horn['l'], smoothc=True)
    if style == 'cheek':
        for s in (-1, 1):
            a.blob([(x + s * r * 0.55, y + r * 0.2), (x + s * r * 1.25, y + r * 0.55, 1), (x + s * r * 0.95, y + r * 1.05, 1),
                    (x + s * r * 0.4, y + r * 0.9)], p['b'], p['d'], p['l'], sharp=True)
    a.blob(ell(x, y, r, r * 0.95, 14), p['b'], p['d'], p['l'])
    # crest ridge front to back
    a.line([(x, y - r * 0.92), (x, y + r * 0.6)], 7, trim['b'])
    a.line([(x - 2, y - r * 0.85), (x - 2, y + r * 0.4)], 2.5, trim['l'])
    if style == 'crest':  # Tzeentch fin fanning backwards
        a.blob([(x - 8, y + r * 0.3), (x - r * 0.9, y - r * 1.5, 1), (x - r * 0.3, y - r * 1.25), (x, y - r * 1.75, 1),
                (x + r * 0.3, y - r * 1.25), (x + r * 0.9, y - r * 1.5, 1), (x + 8, y + r * 0.3)], trim['b'], trim['d'], trim['l'])
    if style == 'plume':
        a.blob([(x - 10, y - r * 0.3), (x - r * 0.55, y - r * 1.4), (x - r * 0.15, y - r * 2.3), (x + r * 0.5, y - r * 2.6, 1),
                (x + r * 0.45, y - r * 1.6), (x + 12, y - r * 0.3)], '#d65bb0', '#7d2766', '#f6a2dc')
    if style == 'spike':
        a.blob([(x - 9, y - r * 0.2), (x, y - r * 1.5, 1), (x + 9, y - r * 0.2)], trim['b'], trim['d'], trim['l'])


def orc_head(a, C, r, skin, style='bald', jaw_open=False, hair='#1d1a17', eye='#ff2a12', tusk=BONE):
    x, y = C
    # ears out to the sides and back
    for s in (-1, 1):
        a.blob([(x + s * r * 0.75, y - r * 0.05), (x + s * r * 1.6, y - r * 0.45, 1), (x + s * r * 0.85, y + r * 0.4)],
               skin['b'], skin['d'], skin['l'])
    # the jaw juts forward (down the picture), under the brow
    jw = r * (1.0 if not jaw_open else 1.05)
    a.blob(ell(x, y + r * 0.62, jw, r * 0.62, 12, sq=0.3), skin['b'], skin['d'], skin['l'])
    if jaw_open:
        a.blob(ell(x, y + r * 0.78, r * 0.6, r * 0.32, 10), '#5a1418', '#2c070a', None, ink=4)
    else:
        a.line([(x - r * 0.62, y + r * 0.85), (x - r * 0.2, y + r * 0.95), (x + r * 0.2, y + r * 0.95), (x + r * 0.62, y + r * 0.85)], 4, INK, smoothc=True)
    # the dome of the skull
    a.blob(ell(x, y - r * 0.08, r * 0.9, r * 0.82, 14), skin['b'], skin['d'], skin['l'])
    # heavy brow + eyes in its shadow
    a.blob([(x - r * 0.85, y + r * 0.32), (x - r * 0.3, y + r * 0.18), (x, y + r * 0.36), (x + r * 0.3, y + r * 0.18),
            (x + r * 0.85, y + r * 0.32), (x + r * 0.5, y + r * 0.55), (x, y + r * 0.5), (x - r * 0.5, y + r * 0.55)],
           skin['d'], skin['d'], None, ink=4)
    for s in (-1, 1):
        a.dot(x + s * r * 0.34, y + r * 0.48, r * 0.1, eye)
    # tusks up out of the lower jaw
    for s in (-1, 1):
        bx = x + s * r * 0.5
        a.blob([(bx - s * r * 0.12, y + r * 1.0), (bx + s * r * 0.05, y + r * 0.55, 1), (bx + s * r * 0.2, y + r * 0.98)],
               tusk['b'], tusk['d'], tusk['l'], ink=4)
    if style == 'mohawk':
        a.blob([(x - 9, y + r * 0.1), (x - 12, y - r * 0.5), (x, y - r * 1.15, 1), (x + 12, y - r * 0.5), (x + 9, y + r * 0.1)], hair, '#000', '#4a4038', ink=4)
    if style == 'topknot':
        a.tube([(x, y - r * 0.55), (x + r * 0.2, y - r * 1.2), (x + r * 0.55, y - r * 1.6)], 14, hair, '#000', '#4a4038', smoothc=True)
        a.blob(ell(x, y - r * 0.55, 13, 11), '#b98a3a', '#6e4f1c', '#e6c070', ink=4)
    if style == 'scar':
        a.line([(x - r * 0.45, y - r * 0.6), (x + r * 0.15, y + r * 0.1)], 4, '#3b5a1c')


def orc_helm(a, C, r, p, style='horned', horn=BONE):
    x, y = C
    if style == 'horned':
        for s in (-1, 1):
            a.blob([(x + s * r * 0.6, y - r * 0.2), (x + s * r * 1.35, y - r * 0.8), (x + s * r * 1.55, y - r * 1.55, 1),
                    (x + s * r * 1.15, y - r * 0.85), (x + s * r * 0.7, y + r * 0.25)], horn['b'], horn['d'], horn['l'])
    if style == 'boar':  # boar tusks curving up at the brow, snout plate
        for s in (-1, 1):
            a.blob([(x + s * r * 0.35, y + r * 0.1), (x + s * r * 0.9, y - r * 0.25), (x + s * r * 1.1, y - r * 0.85, 1),
                    (x + s * r * 0.65, y - r * 0.3), (x + s * r * 0.2, y + r * 0.3)], BONE['b'], BONE['d'], BONE['l'])
    a.blob(ell(x, y - r * 0.12, r * 0.95, r * 0.8, 14, sq=0.15), p['b'], p['d'], p['l'])
    a.line([(x - r * 0.7, y + r * 0.2), (x + r * 0.7, y + r * 0.2)], 5, p['d'])
    for s in (-1, 0, 1):
        a.dot(x + s * r * 0.45, y - r * 0.15 - abs(s) * r * 0.05, 3.5, p['l'], ink=2)


# ---------------------------------------------------------------- weapons
def haft(a, A, B, w=12, p=WOOD, wraps=()):
    a.tube([A, B], w, p['b'], p['d'], p['l'])
    for t in wraps:
        P = add(A, V(A, B), t)
        u = unit(V(A, B))
        a.tube([add(P, u, -5), add(P, u, 5)], w + 3, LEATH['b'], LEATH['d'], cap='butt')


def axe_head(a, P, u, side=1, size=1.0, p=METAL, chain=False, beard=0.0):
    f = local(P, u, side)
    k = size
    pts = [f(-20 * k, -4 * k), f(22 * k, -4 * k), f(16 * k, 12 * k), (*f(42 * k, (52 + beard * 10) * k), 1),
           f(24 * k, 66 * k), f(0, 70 * k), f(-24 * k, 64 * k), (*f((-46 - beard * 18) * k, 46 * k), 1), f(-16 * k, 12 * k)]
    a.blob(pts, p['b'], p['d'], p['l'])
    edge = [f(34 * k, 50 * k), f(20 * k, 58 * k), f(0, 62 * k), f(-22 * k, 57 * k), f(-38 * k, 44 * k)]
    a.line(edge, 3.5, p['l'], smoothc=True)
    if chain:
        for i in range(7):
            t = i / 6
            b = 70 - 14 * abs(t - 0.5) * 2 * 1.2
            q = f((-40 + 76 * t) * k, (b + 4) * k)
            q2 = f((-40 + 76 * t + 5) * k, (b + 14) * k)
            q3 = f((-40 + 76 * t + 10) * k, (b + 2) * k)
            a.blob([q, (*q2, 1), q3], METAL['l'], METAL['d'], None, sharp=True, ink=3)
    a.dot(*f(0, 4 * k), 5 * k, p['d'], ink=2)


def great_axe(a, H1, H2, length_after=60, behind=40, p=METAL, wood=WOOD, size=1.15):
    """Two-handed: H1 the lower (right) hand, H2 the upper hand; head beyond H2."""
    u = unit(V(H1, H2))
    A = add(H1, u, -behind)
    B = add(H2, u, length_after)
    haft(a, A, B, 13, wood, wraps=(0.15,))
    axe_head(a, add(B, u, -14), u, 1, size, p)
    axe_head(a, add(B, u, -14), u, -1, size * 0.75, p)
    a.blob([add(add(B, u, 8), perp(u), 7), (*add(B, u, 34), 1), add(add(B, u, 8), perp(u), -7)], p['b'], p['d'], p['l'], shade=0.5)


def cleaver(a, H, u, side=1, L=96, p=METAL, notch=True, rivets=True, wood=WOOD):
    f = local(H, u, side)
    haft(a, f(-26, 0), f(14, 0), 12, wood)
    pts = [(*f(10, -12), 1), (*f(L - 6, -22), 1), (*f(L + 8, 0), 1), (*f(L, 30), 1)]
    if notch:
        pts += [f(L * 0.72, 34), (*f(L * 0.62, 26), 1), f(L * 0.52, 36)]
    pts += [f(L * 0.3, 30), (*f(10, 16), 1)]
    a.blob(pts, p['b'], p['d'], p['l'])
    a.line([f(L * 0.2, -10), f(L - 8, -19)], 3.5, p['l'])
    if rivets:
        for t in (0.25, 0.5):
            a.dot(*f(L * t, 4), 3.5, p['d'], ink=2)


def sword(a, H, u, L=130, p=METAL, curved=0.0, guard=GOLD, w=8):
    f = local(H, u, 1)
    a.tube([f(-24, 0), f(-12, 0)], 10, LEATH['b'], LEATH['d'])
    a.blob(ell(*f(-26, 0), 7, 7), guard['b'], guard['d'], guard['l'], ink=4)
    c = curved
    pts = [(*f(14, -w), 1), f(L * 0.5, -w - c * 4), f(L * 0.85, -w * 0.6 + c * 14), (*f(L, c * 30), 1),
           f(L * 0.85, w * 0.9 + c * 22), f(L * 0.5, w + c * 10), (*f(14, w), 1)]
    a.blob(pts, p['b'], p['d'], p['l'], shade=0.6)
    a.line([f(18, -1), f(L * 0.8, c * 18)], 2.5, p['l'], smoothc=True)
    a.tube([f(10, -22), f(10, 22)], 9, guard['b'], guard['d'], guard['l'])


def flail(a, H, u, chain_pts, ball, p=METAL):
    f = local(H, u, 1)
    haft(a, f(-22, 0), f(38, 0), 13, WOOD, wraps=(0.3,))
    pts = [f(40, 0)] + chain_pts + [ball]
    for i in range(len(pts) - 1):
        A, B = pts[i], pts[i + 1]
        for t in (0.25, 0.75):
            q = add(A, V(A, B), t)
            a.blob(ell(q[0], q[1], 6, 4.5, 8, math.degrees(math.atan2(*reversed(V(A, B))))), METAL['b'], METAL['d'], None, ink=3)
    for i in range(8):
        d = ang(i * 45 + 10)
        a.blob([add(ball, perp(d), 6), (*add(ball, d, 34), 1), add(ball, perp(d), -6)], p['b'], p['d'], None, sharp=True, ink=3)
    a.blob(ell(ball[0], ball[1], 22, 22), p['b'], p['d'], p['l'])


def spear(a, A, B, w=11, p=METAL, wood=WOOD, head=40):
    haft(a, A, B, w, wood, wraps=(0.6,))
    u = unit(V(A, B)); f = local(B, u, 1)
    a.blob([(*f(-6, 0), 1), f(head * 0.3, 13), (*f(head, 0), 1), f(head * 0.3, -13)], p['b'], p['d'], p['l'])


def halberd(a, A, B, p=METAL):
    haft(a, A, B, 12, WOOD, wraps=(0.45, 0.62))
    u = unit(V(A, B))
    axe_head(a, add(B, u, -16), u, 1, 0.95, p, beard=1)
    f = local(B, u, 1)
    a.blob([f(-26, -6), (*f(-22, -34), 1), f(-10, -6)], p['b'], p['d'], None, shade=0.5)
    a.blob([f(-4, -7), (*f(46, 0), 1), f(-4, 7)], p['b'], p['d'], p['l'])


def club(a, H, u, L=110, p=WOOD, nails=True, bone=False):
    f = local(H, u, 1)
    if bone:
        a.blob([f(-20, -7), f(L * 0.7, -9), f(L * 0.92, -22), f(L + 8, -10), f(L + 6, 12), f(L * 0.92, 22), f(L * 0.7, 9), f(-20, 7)],
               BONE['b'], BONE['d'], BONE['l'])
        return
    a.blob([f(-22, -7), f(L * 0.5, -13), f(L, -24), f(L + 12, 0), f(L, 24), f(L * 0.5, 13), f(-22, 7)], p['b'], p['d'], p['l'])
    if nails:
        for t, b in ((0.7, -12), (0.85, 10), (0.95, -6), (0.6, 8)):
            a.blob([f(L * t - 4, b), (*f(L * t, b + (14 if b > 0 else -14)), 1), f(L * t + 4, b)], METAL['b'], METAL['d'], None, sharp=True, ink=3)


def claw(a, H, u, p=pal('#7a3a5a', '#3f1a2e', '#b06a8c'), talon=BONE):
    f = local(H, u, 1)
    for b, bend in ((-18, -1), (0, 0), (18, 1)):
        a.blob([f(4, b - 7), f(34, b + bend * 8 - 6), (*f(62, b + bend * 22 + 4), 1), f(38, b + bend * 10 + 6), f(4, b + 7)],
               talon['b'], talon['d'], talon['l'])
    a.blob(ell(H[0], H[1], 26, 24, 10), p['b'], p['d'], p['l'])


def round_shield(a, C, r, rot, face, rim=METAL, boss=METAL, squash=0.72, emblem=None, thick=10):
    # tilted: the thickness shows as a dark crescent below/right, the face is an ellipse with a rim band
    ec = ell(C[0] + thick * 0.5, C[1] + thick, r, r * squash, 16, rot)
    a.blob(ec, rim['d'], '#0b0b0b', None)
    a.blob(ell(C[0], C[1], r, r * squash, 16, rot), rim['b'], rim['d'], rim['l'])
    a.blob(ell(C[0] - 1, C[1] - 1, r - 9, (r - 9) * squash, 16, rot), face['b'], face['d'], face['l'], ink=3)
    if emblem:
        emblem(C, r, rot, squash)
    a.blob(ell(C[0] - 2, C[1] - 2, r * 0.22, r * 0.22 * squash + 2, 10, rot), boss['b'], boss['d'], boss['l'], ink=4)


def shape_shield(a, pts, face, rim=GOLD, thick=(6, 10)):
    a.blob([(p[0] + thick[0], p[1] + thick[1], *p[2:]) for p in pts], '#202020', '#0b0b0b', None)
    a.blob(pts, rim['b'], rim['d'], rim['l'])
    cx = sum(p[0] for p in pts) / len(pts); cy = sum(p[1] for p in pts) / len(pts)
    inner = [(cx + (p[0] - cx) * 0.8 - 1, cy + (p[1] - cy) * 0.8 - 1, *p[2:]) for p in pts]
    a.blob(inner, face['b'], face['d'], face['l'], ink=3)
    return cx, cy


def banner_pole(a, base, top, cloth, sym=GOLD, drape=(1, 0)):
    haft(a, base, top, 9, WOOD)
    u = unit(V(base, top))
    f = local(top, u, 1)
    pts = [(*f(-6, -6), 1), (*f(-6, 46), 1), f(-34, 50), (*f(-70, 54), 1), f(-62, 26), (*f(-72, -2), 1)]
    a.blob(pts, cloth['b'], cloth['d'], cloth['l'])
    return pts


def chain(a, pts, p=METAL, r=5):
    for i in range(len(pts) - 1):
        A, B = pts[i], pts[i + 1]
        L = math.hypot(*V(A, B)); n = max(1, int(L / 12))
        for j in range(n):
            q = add(A, V(A, B), (j + 0.5) / n)
            rot = math.degrees(math.atan2(B[1] - A[1], B[0] - A[0])) + (90 if j % 2 else 0)
            a.blob(ell(q[0], q[1], r * 1.3, r * 0.8, 8, rot), p['b'], p['d'], None, ink=3)


# ================================================================ CHAOS WARRIORS
def c1():
    """Lunging with a great axe on the diagonal, cloak trailing behind."""
    a = Art(); a.shadow(205, 225, 140, 110)
    cloak(a, [(140, 150), (195, 120), (255, 135), (300, 60), (250, 40, 1), (215, 70), (160, 45, 1), (120, 70)], RED)
    legs(a, (150, 300), (258, 250), STEEL, BLACKP, hipL=(178, 232), hipR=(228, 220))
    torso(a, 202, 195, 78, 62, STEEL, rot=-12)
    # right arm (image-left) low, left arm reaching across: both on the haft, head out top-left
    arm(a, (132, 196), (118, 252), (168, 272), STEEL, STEEL, BLACKP, gaunt=BLACKP)
    great_axe_pts = ((168, 272), (100, 160))
    arm(a, (276, 170), (262, 236), (196, 262), STEEL, STEEL, BLACKP, gaunt=BLACKP)
    pad(a, (138, 180), 44, 38, STEEL, GOLD, -15, spikes=3, out=-1)
    pad(a, (268, 160), 42, 36, STEEL, GOLD, -15)
    chaos_helm(a, (206, 168), 40, STEEL, 'horns')
    # the axe goes from the hands to upper-left, clear of the head
    u = unit(V((196, 262), (110, 200)))
    great_axe(a, (196, 262), (130, 218), 70, 50)
    fist(a, (196, 262), 17, BLACKP, (0, 1)); fist(a, (150, 230), 17, BLACKP, (-1, 1))
    return a


def c2():
    """Hulking spiked pauldrons, round shield tilted up, hand axe raised."""
    a = Art(); a.shadow()
    legs(a, (170, 292), (232, 292), STEEL, BLACKP)
    torso(a, 200, 205, 82, 60, STEEL)
    arm(a, (124, 196), (78, 168), (70, 112), STEEL, STEEL, BLACKP, gaunt=BLACKP)
    haft(a, (70, 140), (70, 50), 11)
    axe_head(a, (70, 64), (0, -1), 1, 0.9)
    fist(a, (70, 112), 18, BLACKP, (0, -1))
    arm(a, (276, 196), (310, 238), (272, 268), STEEL, STEEL, BLACKP)
    pad(a, (130, 180), 50, 44, STEEL, GOLD, 0, spikes=4, out=-1)
    pad(a, (270, 180), 50, 44, STEEL, GOLD, 0, spikes=4)
    chaos_helm(a, (200, 168), 40, STEEL, 'spike')
    round_shield(a, (282, 274), 54, -25, RED, GOLD, GOLD, squash=0.62,
                 emblem=lambda C, r, rot, sq: star8(a, C, r * 0.62, sq, rot))
    return a


def star8(a, C, r, sq=1, rot=0):
    for i in range(4):
        t = math.radians(i * 45)
        d = (math.cos(t) * r, math.sin(t) * r * sq)
        rr = math.radians(rot)
        d = (d[0] * math.cos(rr) - d[1] * math.sin(rr), d[0] * math.sin(rr) + d[1] * math.cos(rr))
        a.line([(C[0] - d[0], C[1] - d[1]), (C[0] + d[0], C[1] + d[1])], 5, GOLD['b'])


def c3():
    """Ram-horned helm, paired axes held wide."""
    a = Art(); a.shadow()
    legs(a, (162, 296), (238, 296), BLACKP, BLACKP)
    torso(a, 200, 205, 74, 58, BLACKP, belly=GOLD)
    arm(a, (130, 190), (82, 232), (58, 280), BLACKP, BLACKP, BLACKP, gaunt=GOLD)
    arm(a, (270, 190), (318, 232), (342, 280), BLACKP, BLACKP, BLACKP, gaunt=GOLD)
    for H, s, side in (((58, 280), -1, -1), ((342, 280), 1, 1)):
        u = unit((s * 0.35, -1))
        haft(a, add(H, u, -26), add(H, u, 80), 11)
        axe_head(a, add(H, u, 66), u, side, 0.8)
        fist(a, H, 17, BLACKP, (0, 1))
    pad(a, (132, 182), 40, 36, BLACKP, GOLD)
    pad(a, (268, 182), 40, 36, BLACKP, GOLD)
    chaos_helm(a, (200, 168), 38, BLACKP, 'ram', GOLD)
    return a


def c4():
    """Lean and tall in black plate with a fur mantle, flail swinging."""
    a = Art(); a.shadow(200, 225, 120, 110)
    legs(a, (176, 300), (226, 286), BLACKP, BLACKP, w=28)
    torso(a, 200, 205, 62, 66, BLACKP)
    a.blob([(112, 180), (150, 132), (200, 120), (250, 132), (288, 180), (272, 216), (240, 200), (200, 214), (160, 200), (128, 216)], FUR['b'], FUR['d'], FUR['l'])
    arm(a, (150, 190), (110, 230), (96, 268), BLACKP, BLACKP, BLACKP, w=(32, 26, 22))
    flail(a, (96, 268), unit((-0.3, 1)), [(70, 320), (52, 336)], (58, 364))
    fist(a, (96, 268), 15, BLACKP, (0, 1))
    arm(a, (250, 190), (286, 220), (262, 256), BLACKP, BLACKP, BLACKP, w=(32, 26, 22), gaunt=STEEL)
    chaos_helm(a, (200, 170), 34, BLACKP, 'spike', STEEL)
    return a


def c5():
    """Khorne: brass and red, hunched forward, chain axe."""
    a = Art(); a.shadow(200, 232, 130, 100)
    legs(a, (156, 290), (246, 288), KHO, BRASS, hipL=(170, 240), hipR=(232, 240))
    torso(a, 200, 220, 84, 56, KHO)
    arm(a, (122, 214), (86, 262), (120, 300), KHO, KHO, BRASS, gaunt=BRASS)
    axe_head(a, (78, 330), unit((-0.6, -0.8)), -1, 1.0, METAL, chain=True)
    haft(a, (138, 316), (76, 340), 13, IRON)
    axe_head(a, (88, 334), unit((-1, 0.35)), 1, 1.05, METAL, chain=True)
    fist(a, (120, 300), 18, BRASS, (0, 1))
    arm(a, (278, 214), (312, 256), (282, 292), KHO, KHO, BRASS, gaunt=BRASS)
    pad(a, (126, 200), 46, 38, BRASS, None, 0, spikes=3, out=-1, spike_col=BRASS)
    pad(a, (274, 200), 46, 38, BRASS, None, 0, spikes=3, spike_col=BRASS)
    chaos_helm(a, (200, 196), 38, KHO, 'horns', BRASS, BRASS)
    # Khorne rune on the back plate (above the head)
    a.line([(186, 140), (214, 140), (200, 160), (186, 140)], 5, BRASS['l'])
    return a


def c6():
    """Nurgle: bloated rusted plate, rusty cleaver, flies."""
    a = Art(); a.shadow(200, 225, 140, 112)
    legs(a, (164, 298), (236, 298), NURG, RUST, w=36)
    torso(a, 200, 212, 96, 74, RUST, belly=NURG, sq=0.05)
    for x, y in ((170, 250), (232, 262), (205, 278)):
        a.blob(ell(x, y, 9, 7), '#c9c55a', '#7f7b2a', '#f1ee9c', ink=3)
    arm(a, (118, 200), (84, 246), (104, 284), NURG, NURG, RUST, w=(44, 34, 26))
    cleaver(a, (104, 284), unit((-0.55, 0.85)), -1, 92, RUST, rivets=False)
    fist(a, (104, 284), 18, RUST, (0, 1))
    arm(a, (282, 200), (318, 244), (290, 276), NURG, NURG, RUST, w=(44, 34, 26))
    pad(a, (124, 188), 44, 36, RUST, None, 0)
    pad(a, (276, 188), 44, 36, RUST, None, 0)
    a.blob(ell(285, 175, 10, 8), '#c9c55a', '#7f7b2a', '#f1ee9c', ink=3)
    chaos_helm(a, (200, 168), 38, RUST, 'horns', RUST, NURG, '#c6ff3a')
    for x, y in ((60, 80), (78, 66), (330, 90), (318, 72), (345, 110), (300, 340), (90, 340), (70, 352)):
        a.dot(x, y, 4, INK)
        a.line([(x - 5, y - 4), (x + 5, y - 4)], 2, '#888')
    return a


def c7():
    """Tzeentch: blue and gold, flared crest, curved sword and kite shield."""
    a = Art(); a.shadow()
    legs(a, (172, 296), (230, 294), TZE, GOLD)
    torso(a, 200, 205, 74, 58, TZE)
    arm(a, (132, 196), (88, 218), (62, 172), TZE, TZE, GOLD, gaunt=GOLD)
    sword(a, (62, 172), unit((-0.15, -1)), 128, METAL, curved=1.0)
    fist(a, (62, 172), 16, GOLD, (0, -1))
    arm(a, (268, 196), (300, 244), (262, 268), TZE, TZE, GOLD)
    shape_shield(a, [(232, 222), (276, 214), (322, 228), (320, 274), (282, 336, 1), (246, 282)], TZE, GOLD)
    a.line([(278, 230), (282, 316)], 5, GOLD['l'])
    a.line([(254, 252), (306, 252)], 5, GOLD['l'])
    pad(a, (134, 182), 40, 34, TZE, GOLD, -10)
    pad(a, (266, 182), 40, 34, TZE, GOLD, 10)
    chaos_helm(a, (200, 172), 36, TZE, 'crest', GOLD, eye='#3dfcff')
    return a


def c8():
    """Slaanesh: slim purple plate, long plume, two blades."""
    a = Art(); a.shadow(200, 225, 135, 100)
    legs(a, (180, 302), (222, 272), SLA, BLACKP, w=28)
    torso(a, 200, 205, 60, 54, SLA)
    arm(a, (146, 192), (100, 210), (70, 246), SLA, SLA, BLACKP, w=(30, 24, 20), gaunt=GOLD)
    sword(a, (70, 246), unit((-0.6, 0.8)), 118, METAL, curved=0.4, guard=GOLD)
    fist(a, (70, 246), 14, BLACKP, (0, 1))
    arm(a, (254, 192), (300, 196), (332, 160), SLA, SLA, BLACKP, w=(30, 24, 20), gaunt=GOLD)
    sword(a, (332, 160), unit((0.55, -0.85)), 112, METAL, curved=-0.4, guard=GOLD)
    fist(a, (332, 160), 14, BLACKP, (1, -1))
    pad(a, (150, 182), 32, 28, SLA, GOLD)
    pad(a, (250, 182), 32, 28, SLA, GOLD)
    chaos_helm(a, (200, 170), 32, SLA, 'plume', GOLD, eye='#ff6ad5')
    return a


def c9():
    """Walking side-on: shield leading, axe cocked back."""
    a = Art(); a.shadow(200, 225, 130, 100)
    legs(a, (232, 300), (170, 250), STEEL, BLACKP, hipL=(214, 236), hipR=(178, 214))
    torso(a, 205, 200, 68, 70, STEEL, rot=55)
    # axe arm back and up (image-left/top), shield arm forward (down-right)
    arm(a, (164, 160), (112, 132), (92, 86), STEEL, STEEL, BLACKP, gaunt=BLACKP)
    haft(a, (100, 110), (70, 38), 11)
    axe_head(a, (74, 48), unit((-0.4, -1)), 1, 0.95)
    fist(a, (92, 86), 17, BLACKP, (0, -1))
    arm(a, (250, 236), (258, 280), (238, 300), STEEL, STEEL, BLACKP)
    pad(a, (166, 162), 40, 34, STEEL, GOLD, 40, spikes=2, out=-1)
    round_shield(a, (250, 300), 58, 30, BLACKP, GOLD, GOLD, squash=0.55,
                 emblem=lambda C, r, rot, sq: star8(a, C, r * 0.6, sq, rot))
    pad(a, (254, 222), 40, 34, STEEL, GOLD, 40)
    chaos_helm(a, (208, 186), 38, STEEL, 'horns')
    return a


def c10():
    """Halberd held two-handed diagonally across the body."""
    a = Art(); a.shadow()
    legs(a, (166, 298), (238, 292), STEEL, BLACKP)
    torso(a, 200, 205, 76, 60, STEEL, belly=RED)
    arm(a, (130, 192), (110, 250), (150, 284), STEEL, STEEL, BLACKP, gaunt=BLACKP)
    halberd(a, (110, 330), (330, 120))
    fist(a, (150, 284), 17, BLACKP, (0, 1))
    arm(a, (270, 192), (300, 240), (252, 240), STEEL, STEEL, BLACKP, gaunt=BLACKP)
    fist(a, (252, 240), 17, BLACKP, (1, -1))
    pad(a, (134, 180), 42, 36, STEEL, GOLD, -10)
    pad(a, (266, 180), 42, 36, STEEL, GOLD, 10)
    chaos_helm(a, (198, 166), 38, STEEL, 'cheek')
    return a


def c11():
    """Spiked chain cape spread like wings, cheek-guard helm, axe."""
    a = Art(); a.shadow(200, 220, 150, 110)
    for s in (-1, 1):
        wing = [(200, 150), (200 + s * 70, 120), (200 + s * 150, 90, 1), (200 + s * 128, 150), (200 + s * 168, 196, 1),
                (200 + s * 120, 214), (200 + s * 140, 262, 1), (200 + s * 70, 230)]
        a.blob(wing, RED['d'], '#2a0508', RED['b'])
        chain(a, [(200 + s * 60, 150), (200 + s * 145, 96)], METAL, 4)
        chain(a, [(200 + s * 60, 180), (200 + s * 160, 196)], METAL, 4)
    legs(a, (172, 296), (230, 296), BLACKP, BLACKP)
    torso(a, 200, 205, 72, 58, BLACKP)
    arm(a, (134, 192), (110, 246), (132, 286), BLACKP, BLACKP, STEEL, gaunt=STEEL)
    haft(a, (148, 272), (100, 352), 11)
    axe_head(a, (106, 340), unit((-0.5, 0.86)), 1, 0.95)
    fist(a, (132, 286), 17, STEEL, (0, 1))
    arm(a, (266, 192), (292, 246), (268, 284), BLACKP, BLACKP, STEEL, gaunt=STEEL)
    pad(a, (136, 182), 40, 34, BLACKP, STEEL, 0, spikes=3, out=-1)
    pad(a, (264, 182), 40, 34, BLACKP, STEEL, 0, spikes=3)
    chaos_helm(a, (200, 168), 38, BLACKP, 'cheek', STEEL)
    return a


def c12():
    """Mutated: one arm a claw, the other an axe."""
    a = Art(); a.shadow()
    legs(a, (168, 296), (236, 296), STEEL, BLACKP)
    torso(a, 200, 205, 78, 60, STEEL)
    MUT = pal('#8b4a6e', '#4b1f3a', '#c27fa4')
    arm(a, (130, 192), (92, 238), (100, 284), STEEL, STEEL, BLACKP, gaunt=BLACKP)
    haft(a, (108, 270), (84, 352), 11)
    axe_head(a, (88, 340), unit((-0.3, 1)), 1, 0.95)
    fist(a, (100, 284), 17, BLACKP, (0, 1))
    # the mutated arm: swollen, fleshy, ending in talons reaching out
    limb(a, (272, 190), (330, 226), 50, 46, MUT, 1.2)
    limb(a, (330, 226), (322, 290), 46, 40, MUT, 1.25)
    for x, y in ((314, 218), (338, 252)):
        a.blob(ell(x, y, 8, 6), '#e3a0c6', MUT['d'], None, ink=3)
    claw(a, (318, 300), unit((-0.15, 1)), MUT)
    pad(a, (134, 180), 44, 38, STEEL, GOLD, 0, spikes=3, out=-1)
    chaos_helm(a, (196, 166), 38, STEEL, 'horns', GOLD, pal('#8b4a6e', '#4b1f3a', '#c27fa4'))
    return a


def c13():
    """Heavy chosen: tower shield and a short sword, banner pole on the back."""
    a = Art(); a.shadow(205, 225, 135, 108)
    banner_pole(a, (230, 170), (262, 34), RED)
    legs(a, (168, 296), (234, 296), STEEL, BLACKP, w=38)
    torso(a, 200, 205, 82, 62, STEEL)
    arm(a, (126, 194), (82, 226), (78, 274), STEEL, STEEL, BLACKP, gaunt=GOLD)
    sword(a, (78, 274), unit((-0.2, 1)), 84, METAL, guard=GOLD, w=10)
    fist(a, (78, 274), 17, BLACKP, (0, 1))
    arm(a, (274, 194), (304, 240), (272, 270), STEEL, STEEL, BLACKP)
    shape_shield(a, [(226, 236, 1), (322, 222, 1), (330, 300), (320, 350, 1), (238, 356, 1), (230, 300)], BLACKP, GOLD)
    star8(a, (278, 290), 30, 1)
    pad(a, (128, 180), 48, 42, STEEL, GOLD, 0)
    pad(a, (272, 180), 48, 42, STEEL, GOLD, 0)
    chaos_helm(a, (200, 168), 40, STEEL, 'horns', GOLD)
    return a


# ================================================================ ORC BOYZ
def o1():
    """Charging, choppa raised high to the side, mouth open."""
    a = Art(); a.shadow(200, 225, 135, 110)
    legs(a, (160, 302), (244, 256), LEATH, LEATH, hipL=(176, 236), hipR=(226, 226), w=38)
    torso(a, 200, 205, 80, 64, GREEN, belly=LEATH)
    a.tube([(140, 150), (250, 262)], 12, LEATH['b'], LEATH['d'])
    arm(a, (128, 186), (78, 150), (60, 98), GREEN, GREEN, GREEN, w=(46, 36, 30), gaunt=LEATH)
    cleaver(a, (60, 98), unit((0.3, -1)), -1, 92)
    fist(a, (60, 98), 21, GREEN, (0, -1))
    arm(a, (272, 192), (318, 240), (290, 286), GREEN, GREEN, GREEN, w=(46, 36, 30))
    a.blob(ell(132, 174, 34, 28, 12, -20), FUR['b'], FUR['d'], FUR['l'])
    orc_head(a, (204, 178), 44, GREEN, 'mohawk', jaw_open=True)
    return a


def o2():
    """Hunched brute, huge spiked pauldron, big choppa (after learning/ideas/orcwarrioraxe.jpg)."""
    a = Art(); a.shadow(205, 230, 140, 110)
    legs(a, (160, 300), (240, 300), BLUEC, LEATH, w=40)
    torso(a, 200, 215, 84, 66, YEL)
    a.tube([(126, 160), (270, 268)], 14, LEATH['b'], LEATH['d'], LEATH['l'])
    arm(a, (122, 198), (80, 236), (94, 278), GREEN, GREEN, GREEN, w=(48, 38, 32), gaunt=LEATH)
    haft(a, (100, 330), (86, 120), 14, WOOD, wraps=(0.2, 0.6))
    axe_head(a, (86, 140), (0, -1), -1, 1.0, METAL)
    a.blob([(80, 124), (86, 86, 1), (92, 124)], METAL['b'], METAL['d'], None)
    fist(a, (94, 278), 22, GREEN, (0, 1))
    arm(a, (280, 200), (318, 248), (292, 290), GREEN, GREEN, GREEN, w=(48, 38, 32))
    pad(a, (288, 196), 62, 52, IRON, RED, -10, spikes=3, spike_col=IRON, trimw=9)
    a.line([(262, 172), (300, 214)], 6, '#e2572a')
    orc_head(a, (202, 196), 46, GREEN, 'scar')
    return a


def o3():
    """Shield bash: tilted round shield forward, choppa held back."""
    a = Art(); a.shadow()
    legs(a, (170, 296), (234, 300), LEATH, LEATH, w=38)
    torso(a, 200, 205, 80, 62, GREEN, belly=LEATH)
    arm(a, (128, 190), (88, 160), (100, 116), GREEN, GREEN, GREEN, w=(46, 36, 30), gaunt=LEATH)
    cleaver(a, (100, 116), unit((-0.6, -0.8)), 1, 88)
    fist(a, (100, 116), 21, GREEN, (0, -1))
    arm(a, (272, 194), (300, 250), (256, 286), GREEN, GREEN, GREEN, w=(46, 36, 30))
    a.blob(ell(132, 180, 34, 28), IRON['b'], IRON['d'], IRON['l'])
    round_shield(a, (250, 300), 62, -15, RED, IRON, METAL, squash=0.55,
                 emblem=lambda C, r, rot, sq: a.line([(C[0] - 30, C[1] - 10), (C[0] + 28, C[1] + 6)], 7, '#e8e0c8'))
    orc_head(a, (200, 178), 44, GREEN, 'bald')
    return a


def o4():
    """Two choppas held wide in a whirling stance."""
    a = Art(); a.shadow(200, 225, 150, 108)
    legs(a, (158, 296), (242, 296), LEATH, LEATH, w=38)
    torso(a, 200, 205, 78, 62, GREEN, rot=-15)
    arm(a, (126, 200), (76, 220), (40, 190), GREEN, GREEN, GREEN, w=(44, 34, 28), gaunt=LEATH)
    cleaver(a, (40, 190), unit((0.2, -1)), -1, 84)
    fist(a, (40, 190), 20, GREEN, (-1, 0))
    arm(a, (274, 180), (322, 196), (352, 240), GREEN, GREEN, GREEN, w=(44, 34, 28), gaunt=LEATH)
    cleaver(a, (352, 240), unit((-0.15, 1)), -1, 84)
    fist(a, (352, 240), 20, GREEN, (1, 0))
    a.blob(ell(130, 186, 30, 26), RED['b'], RED['d'], RED['l'])
    a.blob(ell(270, 176, 30, 26), RED['b'], RED['d'], RED['l'])
    orc_head(a, (198, 172), 42, GREEN, 'mohawk', jaw_open=True)
    return a


def o5():
    """Spear and hide shield in a crouch."""
    a = Art(); a.shadow(205, 230, 130, 100)
    legs(a, (150, 290), (250, 296), LEATH, LEATH, hipL=(172, 240), hipR=(228, 240), w=40)
    torso(a, 200, 222, 80, 56, DGREEN)
    arm(a, (128, 212), (98, 262), (138, 296), DGREEN, DGREEN, DGREEN, w=(44, 34, 28))
    spear(a, (190, 222), (70, 384), 11, METAL, WOOD, 46)
    fist(a, (138, 296), 20, DGREEN, (0, 1))
    arm(a, (272, 212), (306, 256), (276, 290), DGREEN, DGREEN, DGREEN, w=(44, 34, 28))
    shape_shield(a, [(236, 248), (296, 238), (338, 270), (322, 328), (264, 342), (228, 300)], FUR, LEATH)
    a.line([(250, 270), (320, 300)], 6, '#e9e2cc')
    a.line([(258, 316), (300, 258)], 6, '#e9e2cc')
    orc_head(a, (200, 200), 44, DGREEN, 'topknot')
    return a


def o6():
    """Big 'Un in heavy scrap armour with a horned helmet."""
    a = Art(); a.shadow(200, 225, 145, 115)
    legs(a, (162, 300), (238, 300), IRON, IRON, w=42)
    torso(a, 200, 210, 90, 70, RUST, sq=0.3)
    for x, y in ((166, 240), (232, 244), (200, 262)):
        a.dot(x, y, 4, RUST['d'], ink=2)
    arm(a, (118, 200), (76, 246), (92, 290), GREEN, GREEN, GREEN, w=(50, 40, 32), gaunt=RUST)
    cleaver(a, (92, 290), unit((-0.4, 0.9)), 1, 104, METAL)
    fist(a, (92, 290), 22, GREEN, (0, 1))
    arm(a, (282, 200), (324, 246), (304, 292), GREEN, GREEN, GREEN, w=(50, 40, 32), gaunt=RUST)
    a.blob([(300, 286), (330, 300, 1), (306, 312), (318, 340, 1), (292, 316)], METAL['b'], METAL['d'], None)
    fist(a, (304, 292), 22, GREEN, (0, 1))
    pad(a, (124, 186), 48, 40, RUST, IRON, -10, spikes=2, out=-1, spike_col=RUST)
    pad(a, (276, 186), 52, 44, IRON, RUST, 10)
    orc_head(a, (200, 190), 46, GREEN)
    orc_helm(a, (200, 176), 48, RUST, 'horned')
    return a


def o7():
    """Savage Orc: bare, painted, bone club and feather crest."""
    a = Art(); a.shadow()
    legs(a, (166, 298), (236, 296), SKINP, LEATH, w=36)
    torso(a, 200, 205, 76, 60, SKINP)
    a.blob([(150, 236), (200, 250), (250, 236), (250, 268), (200, 284), (150, 268)], FUR['b'], FUR['d'], FUR['l'])
    a.line([(150, 206), (176, 232)], 6, PAINT); a.line([(250, 206), (224, 232)], 6, PAINT)
    arm(a, (130, 190), (84, 214), (70, 170), SKINP, SKINP, SKINP, w=(44, 34, 28))
    a.line([(98, 206), (108, 194)], 5, PAINT); a.line([(88, 216), (98, 204)], 5, PAINT)
    club(a, (70, 170), unit((-0.3, -1)), 100, bone=True)
    fist(a, (70, 170), 20, SKINP, (0, -1))
    arm(a, (270, 192), (314, 232), (300, 280), SKINP, SKINP, SKINP, w=(44, 34, 28))
    a.line([(296, 216), (310, 230)], 5, PAINT)
    for i, c in enumerate(('#d9442f', '#f2d24b', '#2f6fd0', '#d9442f', '#f2d24b')):
        t = math.radians(-150 + i * 30)
        a.blob([(200 - 6, 150), (200 + math.cos(t) * 70 - 8, 150 + math.sin(t) * 70), (200 + math.cos(t) * 92, 150 + math.sin(t) * 92, 1),
                (200 + math.cos(t) * 70 + 8, 150 + math.sin(t) * 70), (206, 150)], c, '#4a2a10', None, ink=4)
    orc_head(a, (200, 176), 44, SKINP, 'bald')
    a.line([(176, 190), (224, 190)], 6, PAINT)
    return a


def o8():
    """Black Orc in black iron, great axe across the front."""
    a = Art(); a.shadow()
    legs(a, (168, 298), (234, 298), IRON, IRON, w=40)
    torso(a, 200, 208, 86, 64, IRON, sq=0.25)
    for y in (232, 252):
        a.line([(150, y), (250, y)], 4, '#0b0b0b')
    arm(a, (124, 196), (100, 250), (140, 282), DGREEN, DGREEN, DGREEN, w=(48, 38, 30), gaunt=IRON)
    arm(a, (276, 196), (306, 248), (258, 276), DGREEN, DGREEN, DGREEN, w=(48, 38, 30), gaunt=IRON)
    fist(a, (140, 282), 21, DGREEN, (0, 1))
    great_axe(a, (140, 282), (258, 276), 72, 60, METAL, WOOD, 1.25)
    fist(a, (258, 276), 21, DGREEN, (0, 1))
    pad(a, (128, 182), 50, 42, IRON, CHECK, 0, spikes=3, out=-1, spike_col=IRON)
    pad(a, (272, 182), 50, 42, IRON, CHECK, 0, spikes=3, spike_col=IRON)
    orc_head(a, (200, 178), 44, DGREEN)
    orc_helm(a, (200, 162), 42, IRON, 'plain')
    return a


def o9():
    """Topknot and a chain over the shoulder, cleaver."""
    a = Art(); a.shadow()
    legs(a, (168, 296), (236, 298), LEATH, LEATH, w=38)
    torso(a, 200, 205, 80, 62, GREEN, belly=RED)
    chain(a, [(124, 160), (190, 210), (250, 250), (282, 270)], METAL, 6)
    arm(a, (128, 190), (82, 222), (80, 270), GREEN, GREEN, GREEN, w=(46, 36, 30), gaunt=LEATH)
    cleaver(a, (80, 270), unit((-0.45, 0.9)), 1, 96)
    fist(a, (80, 270), 21, GREEN, (0, 1))
    arm(a, (272, 192), (312, 230), (300, 276), GREEN, GREEN, GREEN, w=(46, 36, 30))
    orc_head(a, (200, 176), 44, GREEN, 'topknot')
    return a


def o10():
    """Leather-strapped bruiser: spiked knuckle and a choppa."""
    a = Art(); a.shadow()
    legs(a, (172, 298), (232, 290), LEATH, LEATH, w=40)
    torso(a, 200, 205, 84, 64, GREEN)
    for (x0, y0), (x1, y1) in (((132, 162), (262, 262)), ((268, 162), (138, 262))):
        a.tube([(x0, y0), (x1, y1)], 14, LEATH['b'], LEATH['d'], LEATH['l'])
    a.blob(ell(200, 212, 13, 13), METAL['b'], METAL['d'], METAL['l'], ink=4)
    arm(a, (124, 192), (80, 236), (104, 276), GREEN, GREEN, GREEN, w=(48, 38, 30), gaunt=LEATH)
    cleaver(a, (104, 276), unit((-0.75, 0.66)), 1, 92)
    fist(a, (104, 276), 21, GREEN, (0, 1))
    arm(a, (276, 192), (306, 250), (268, 292), GREEN, GREEN, GREEN, w=(48, 38, 30), gaunt=LEATH)
    for d in ((-1, 0.6), (-0.2, 1), (0.5, 0.9)):
        u = unit(d)
        a.blob([add((268, 292), perp(u), 6), (*add((268, 292), u, 36), 1), add((268, 292), perp(u), -6)], METAL['b'], METAL['d'], None, sharp=True)
    fist(a, (268, 292), 22, METAL, (0, 1))
    orc_head(a, (200, 176), 44, GREEN, 'scar', jaw_open=True)
    return a


def o11():
    """Banner pole on the back, choppa and shield."""
    a = Art(); a.shadow(205, 225, 135, 110)
    banner_pole(a, (226, 170), (270, 30), CHECK)
    legs(a, (168, 296), (234, 296), LEATH, LEATH, w=38)
    torso(a, 200, 205, 80, 62, GREEN, belly=LEATH)
    arm(a, (128, 190), (84, 226), (82, 274), GREEN, GREEN, GREEN, w=(46, 36, 30), gaunt=LEATH)
    cleaver(a, (82, 274), unit((-0.3, 0.95)), 1, 90)
    fist(a, (82, 274), 21, GREEN, (0, 1))
    arm(a, (272, 192), (306, 240), (270, 276), GREEN, GREEN, GREEN, w=(46, 36, 30))
    round_shield(a, (278, 284), 54, 20, YEL, IRON, METAL, squash=0.62,
                 emblem=lambda C, r, rot, sq: a.line([(C[0] - 26, C[1] + 8), (C[0] - 6, C[1] - 12), (C[0] + 6, C[1] + 8), (C[0] + 26, C[1] - 12)], 6, '#1e1e1e'))
    a.blob(ell(130, 178, 32, 26), FUR['b'], FUR['d'], FUR['l'])
    orc_head(a, (200, 176), 44, GREEN, 'mohawk')
    return a


def o12():
    """Lean and fast: crouching, long arms, two short blades."""
    a = Art(); a.shadow(200, 228, 140, 96)
    legs(a, (140, 284), (262, 284), LEATH, LEATH, hipL=(176, 236), hipR=(224, 236), w=30)
    torso(a, 200, 220, 62, 50, DGREEN)
    arm(a, (146, 208), (90, 232), (62, 292), DGREEN, DGREEN, DGREEN, w=(34, 28, 24), gaunt=LEATH)
    sword(a, (62, 292), unit((-0.2, 1)), 70, METAL, guard=IRON, w=9)
    fist(a, (62, 292), 17, DGREEN, (0, 1))
    arm(a, (254, 208), (310, 232), (338, 292), DGREEN, DGREEN, DGREEN, w=(34, 28, 24), gaunt=LEATH)
    sword(a, (338, 292), unit((0.2, 1)), 70, METAL, guard=IRON, w=9)
    fist(a, (338, 292), 17, DGREEN, (0, 1))
    a.blob([(186, 172), (160, 130), (140, 96, 1), (168, 112), (176, 92, 1), (192, 128), (214, 172)], RED['b'], RED['d'], RED['l'])
    orc_head(a, (200, 206), 40, DGREEN, 'mohawk')
    return a


def o13():
    """Fur cloak and a boar-tusk helm, two-handed club."""
    a = Art(); a.shadow(200, 225, 135, 110)
    cloak(a, [(120, 180), (160, 135), (240, 135), (282, 180), (300, 110), (262, 60, 1), (230, 84), (200, 54, 1), (168, 84), (138, 60, 1), (100, 110)], FUR)
    legs(a, (166, 298), (236, 298), LEATH, LEATH, w=38)
    torso(a, 200, 208, 82, 62, GREEN, belly=LEATH)
    arm(a, (128, 194), (102, 250), (146, 282), GREEN, GREEN, GREEN, w=(46, 36, 30), gaunt=FUR)
    arm(a, (272, 194), (300, 246), (256, 270), GREEN, GREEN, GREEN, w=(46, 36, 30), gaunt=FUR)
    fist(a, (146, 282), 21, GREEN, (0, 1))
    club(a, (146, 282), unit(V((146, 282), (256, 270))), 196)
    fist(a, (256, 270), 21, GREEN, (0, 1))
    a.blob(ell(130, 184, 34, 28), FUR['b'], FUR['d'], FUR['l'])
    a.blob(ell(270, 184, 34, 28), FUR['b'], FUR['d'], FUR['l'])
    orc_head(a, (200, 180), 44, GREEN)
    orc_helm(a, (200, 166), 42, LEATH, 'boar')
    return a


CHAOS = [c1, c2, c3, c4, c5, c6, c7, c8, c9, c10, c11, c12, c13]
ORCS = [o1, o2, o3, o4, o5, o6, o7, o8, o9, o10, o11, o12, o13]


def write_svg():
    os.makedirs(OUT, exist_ok=True)
    cells = []
    for fn in CHAOS + ORCS:
        s = fn().svg()
        open(os.path.join(OUT, fn.__name__ + '.svg'), 'w').write(s)
        cells.append(f'<div style="width:{S}px;height:{S}px">{s}</div>')
    html = ('<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#fff}'
            f'.g{{display:grid;grid-template-columns:repeat(13,{S}px);width:{13 * S}px}}</style></head><body><div class="g">'
            + ''.join(cells) + '</div></body></html>')
    open(os.path.join(OUT, 'all.html'), 'w').write(html)
    print('wrote', os.path.join(OUT, 'all.html'), 13 * S, 2 * S)


def make_sheet():
    sys.path.insert(0, HERE)
    from token_convert import cut_out, tokenise, on_felt, FONT, BIG, FELT
    from PIL import Image, ImageDraw
    big = Image.open(os.path.join(OUT, 'all.png')).convert('RGB')
    fns = CHAOS + ORCS
    toks = {}
    for i, fn in enumerate(fns):
        im = big.crop(((i % 13) * S, (i // 13) * S, (i % 13 + 1) * S, (i // 13 + 1) * S))
        im.save(os.path.join(OUT, fn.__name__ + '-art.png'))
        fig, sh = cut_out(im)
        t96, t64 = tokenise(fig, sh, 96), tokenise(fig, sh, 64)
        t96.save(os.path.join(OUT, fn.__name__ + '-96.png')); t64.save(os.path.join(OUT, fn.__name__ + '-64.png'))
        toks[fn.__name__] = (im, t96, t64)

    def regiment(t, pitch, f):
        n = t.width
        W = pitch * 4 + n; H = pitch * 2 + n
        r = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        for row in range(3):
            for col in range(5):
                r.alpha_composite(t, (col * pitch, row * pitch))
        return on_felt(r, f)

    CW, CH = 600, 430
    cols = 4
    pad = 16
    secs = [('CHAOS WARRIOR', CHAOS), ('ORC BOY', ORCS)]
    H = 70
    for _, l in secs:
        H += 40 + ((len(l) + cols - 1) // cols) * CH
    sheet = Image.new('RGB', (pad * 2 + cols * CW, H + 20), (0x22, 0x22, 0x26))
    d = ImageDraw.Draw(sheet)
    d.text((pad, 14), TITLE,
           font=BIG, fill=(0xf2, 0xe6, 0xc8))
    y = 64
    for title, l in secs:
        d.text((pad, y), title, font=BIG, fill=(0xf6, 0xd2, 0x5a)); y += 36
        for i, fn in enumerate(l):
            x0 = pad + (i % cols) * CW; y0 = y + (i // cols) * CH
            im, t96, t64 = toks[fn.__name__]
            d.text((x0, y0), f'{i + 1}. {fn.__doc__[:78]}', font=FONT, fill=(0xf2, 0xe6, 0xc8))
            sheet.paste(im.resize((200, 200), Image.LANCZOS), (x0, y0 + 22))
            sheet.paste(on_felt(t96, 2).convert('RGB'), (x0 + 210, y0 + 22))
            reg = regiment(t64, 40, 1)
            sheet.paste(reg.convert('RGB'), (x0, y0 + 230))
            t21 = t64.resize((21, 21), Image.BOX)
            tab = regiment(t21, 13, 1)
            sheet.paste(tab.convert('RGB'), (x0 + 240, y0 + 230))
            sheet.paste(regiment(t21, 13, 3).convert('RGB'), (x0 + 330, y0 + 230))
        y += ((len(l) + cols - 1) // cols) * CH + 4
    sheet.save(SHEET)
    print('sheet', SHEET, sheet.size)


if __name__ == '__main__':
    {'svg': write_svg, 'sheet': make_sheet}[sys.argv[1]]()
