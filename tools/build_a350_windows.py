#!/usr/bin/env python3
"""The A350's real windows, window pillars, brow, ceiling, walls and floor, put into cockpits/A350-shell.bin.

    python3 tools/build_a350_windows.py        (reads and rewrites cockpits/A350-shell.bin; run it as often as you like)

It keeps the free model's seats, side consoles and small parts (tools/build_a350_shell.py) and takes away its walls,
window frames and roof, whose windows were not the A350's.

Where the shapes come from: WS, W1 and W2 are the outlines of the A350's glass (metres), measured from photos on
Wikimedia Commons, not guessed: the nose from ahead ("The nose of an Airbus A350 XWB (-1000 variant)"), from the side
("Airbus A350 cockpit windows (14274972354)"), and the flight deck inside ("Airbus A-350 XWB F-WWYB cockpit view",
"A350-900 full flight simulator cockpit VHHH"). The cameras of all four were solved together with the shapes (bundle
adjustment); the scale is the fuselage's width, 5.96 m, and the display units', 32.6 cm. The window edges then land
within some 5 pixels of the photos, the windscreen comes out flat to 3 mm, and the captain sees 20 degrees down over
the glareshield, as Airbus's Aircraft Characteristics (4-4-0) say.

Frame: src/cockpit3d.js's (x right, y ahead, z up, from between the pilots' eyes). Only the right side is written down;
the left is its mirror image.
"""
import math, os, struct

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'cockpits', 'A350-shell.bin')

WS = [(0.729, 0.347, 0.14), (0.686, 0.315, 0.2), (0.625, 0.333, 0.216), (0.439, 0.466, 0.178), (0.254, 0.604, 0.135),
      (0.162, 0.677, 0.109), (0.113, 0.738, 0.071), (0.088, 0.799, 0.018), (0.085, 0.933, -0.127), (0.084, 1.084, -0.293),
      (0.105, 1.113, -0.337), (0.19, 1.115, -0.39), (0.324, 1.069, -0.418), (0.434, 0.998, -0.403), (0.618, 0.855, -0.355),
      (0.741, 0.765, -0.327), (0.864, 0.69, -0.317), (0.892, 0.649, -0.288), (0.872, 0.604, -0.227), (0.806, 0.497, -0.071)]
W1 = [(1.037, -0.094, 0.174), (0.988, -0.078, 0.233), (0.946, -0.036, 0.259), (0.904, 0.036, 0.263), (0.872, 0.111, 0.249),
      (0.85, 0.191, 0.216), (0.857, 0.259, 0.152), (0.918, 0.387, -0.039), (0.962, 0.486, -0.181), (0.985, 0.547, -0.262),
      (1.009, 0.568, -0.315), (1.037, 0.563, -0.351), (1.069, 0.534, -0.374), (1.211, 0.343, -0.427), (1.324, 0.19, -0.467),
      (1.378, 0.114, -0.486), (1.398, 0.066, -0.476), (1.398, 0.018, -0.438), (1.381, -0.013, -0.388), (1.314, -0.032, -0.277),
      (1.173, -0.063, -0.047)]
W2 = [(1.173, -0.16, 0.16), (1.175, -0.192, 0.19), (1.196, -0.24, 0.203), (1.236, -0.309, 0.196), (1.302, -0.408, 0.167),
      (1.363, -0.48, 0.118), (1.437, -0.545, 0.035), (1.51, -0.594, -0.064), (1.566, -0.615, -0.16), (1.603, -0.615, -0.239),
      (1.629, -0.598, -0.316), (1.634, -0.547, -0.383), (1.621, -0.484, -0.428), (1.591, -0.402, -0.458), (1.54, -0.287, -0.478),
      (1.495, -0.197, -0.487), (1.457, -0.144, -0.467), (1.421, -0.118, -0.418), (1.381, -0.113, -0.339), (1.3, -0.126, -0.151),
      (1.199, -0.143, 0.086)]

# the free model's parts that stay, by their colours (console, seat, dark seat, metal, frame-coloured bits: below)
KEEP = {(0x57, 0x5c, 0x64), (0x3d, 0x43, 0x4d), (0x23, 0x26, 0x2b)}
PILLAR, RUBBER, BROW, CEILING, WALL, FLOOR, REAR, DOOR, WELL = (
    (74, 81, 91), (28, 30, 33), (72, 78, 87), (166, 173, 181), (118, 128, 141), (45, 48, 54), (136, 143, 151), (92, 98, 106), (30, 32, 36))

# the skin's columns, top to bottom, where the window facets meet: the centre post, the pillar between the windscreen
# and the first side window, the post between the side windows, behind the second one
TRIM = 0.045   # (how far inside the glass the trim round it lies)
COLS = [((0, 0.673, 0.20), (0, 1.399, -0.60)), ((0.767, 0.185, 0.30), (1.040, 0.798, -0.60)),
        ((1.055, -0.135, 0.30), (1.530, -0.022, -0.65)), ((1.430, -0.750, 0.30), (1.900, -0.750, -0.65))]
FLOOR_Z, REAR_Y = -1.33, -1.75

add = lambda a, b: tuple(x + y for x, y in zip(a, b))
sub = lambda a, b: tuple(x - y for x, y in zip(a, b))
mul = lambda a, k: tuple(x * k for x in a)
dot = lambda a, b: sum(x * y for x, y in zip(a, b))
cross = lambda a, b: (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def norm(a):
    l = math.sqrt(dot(a, a)) or 1
    return mul(a, 1 / l)
mix = lambda a, b, t: tuple(x + (y - x) * t for x, y in zip(a, b))

tris = []
# below the glareshield's top nothing of the windscreen's facet shows: it would only stick out under it, before the
# screens (y, z: the top's line from its lip to the sill, and 3 cm); outboard of its end, x 0.95, it stays
UNDER = lambda p: p[2] + 0.186 + 0.40 * (p[1] - 0.512) + 0.03
clip = [False]
def cut(P, f):
    """the part of a polygon where f is not negative"""
    out = []
    for i in range(len(P)):
        p, q = P[i - 1], P[i]
        if (f(p) < 0) != (f(q) < 0): out.append(mix(p, q, f(p) / (f(p) - f(q))))
        if f(q) >= 0: out.append(q)
    return out
def tri(a, b, c, col, toward=(0, 0, 0), normals=None):
    """a triangle, facing `toward` (the middle of the deck), and its mirror image on the left"""
    if clip[0] and min(map(UNDER, (a, b, c))) < 0 and min(p[0] for p in (a, b, c)) < 0.95:
        clip[0] = False
        side = [a, b, c]
        for part in (cut(side, lambda p: p[0] - 0.95), cut(cut(side, lambda p: 0.95 - p[0]), UNDER)):
            for i in range(1, len(part) - 1): tri(part[0], part[i], part[i + 1], col, toward)
        clip[0] = True
        return
    n = norm(cross(sub(b, a), sub(c, a)))
    if dot(n, sub(toward, a)) < 0:
        n, b, c = mul(n, -1), c, b
        if normals: normals = [normals[0], normals[2], normals[1]]
    ns = normals or [n] * 3
    tris.append(([a, b, c], ns, col))
    m = lambda p: (-p[0], p[1], p[2])
    tris.append(([m(a), m(c), m(b)], [m(ns[0]), m(ns[2]), m(ns[1])], col))
def quad(a, b, c, d, col, toward=(0, 0, 0)):
    tri(a, b, c, col, toward); tri(a, c, d, col, toward)
def loft(rows, cols, toward=(0, -0.4, 0)):
    """strips between rows of points, shaded smooth"""
    R, C = len(rows), len(rows[0])
    N = [[(0, 0, 0)] * C for _ in range(R)]
    faces = []
    for i in range(R - 1):
        for j in range(C - 1):
            for t in (((i, j), (i, j + 1), (i + 1, j + 1)), ((i, j), (i + 1, j + 1), (i + 1, j))):
                p = [rows[a][b] for a, b in t]
                n = cross(sub(p[1], p[0]), sub(p[2], p[0]))
                if dot(n, n) < 1e-14: continue
                if dot(n, sub(toward, p[0])) < 0: n, t = mul(n, -1), (t[0], t[2], t[1])
                for a, b in t: N[a][b] = add(N[a][b], n)
                faces.append((t, cols[i] if isinstance(cols, list) else cols))
    for t, col in faces:
        tri(*[rows[a][b] for a, b in t], col, toward, [norm(N[a][b]) for a, b in t])

def spline(P, n=5):
    """a closed Catmull-Rom curve through the measured points"""
    out, L = [], len(P)
    for i in range(L):
        p0, p1, p2, p3 = P[i - 1], P[i], P[(i + 1) % L], P[(i + 2) % L]
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
                             for a, b, c, d in zip(p0, p1, p2, p3)))
    return out

def earclip(P):
    """triangles (indices) of a simple polygon, 2D"""
    area = sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P)))
    I = list(range(len(P))) if area > 0 else list(range(len(P)))[::-1]
    cr = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    out = []
    while len(I) > 3:
        best = None
        for k in range(len(I)):
            a, b, c = I[k - 1], I[k], I[(k + 1) % len(I)]
            A, B, C = P[a], P[b], P[c]
            if cr(A, B, C) <= 1e-12: continue
            if any(cr(A, B, P[j]) >= -1e-12 and cr(B, C, P[j]) >= -1e-12 and cr(C, A, P[j]) >= -1e-12
                   for j in I if P[j] not in (A, B, C)): continue
            best = k; out.append((a, b, c)); break
        if best is None: raise SystemExit(f'a facet did not triangulate ({len(I)} corners left)')
        I.pop(best)
    if len(I) == 3: out.append(tuple(I))
    return out

def facet(c0, c1, glass):
    """the skin between two columns with a window in it: the trim's face, and the rubber from its edge out to the glass"""
    (t0, b0), (t1, b1) = c0, c1
    at = lambda u, v: mix(mix(t0, t1, u), mix(b0, b1, u), v)
    G = spline(glass)
    mid = mul(tuple(map(sum, zip(*G))), 1 / len(G))
    n = (0, 0, 0)
    for i in range(len(G)): n = add(n, cross(sub(G[i - 1], mid), sub(G[i], mid)))
    n = norm(n)
    if dot(n, mul(mid, -1)) < 0: n = mul(n, -1)     # (inwards)
    # the trim's opening: the glass's outline a little larger, found on the skin along the glass's normal
    def uv(p):
        u, v = 0.5, 0.5
        for _ in range(12):
            q = at(u, v); du = sub(at(u + 1e-4, v), q); dv = sub(at(u, v + 1e-4), q)
            du, dv, r = mul(du, 1e4), mul(dv, 1e4), sub(p, q)
            m = cross(dv, n); k = dot(du, m); u += dot(r, m) / k
            m = cross(du, n); k = dot(dv, m); v += dot(r, m) / k
        return u, v
    ring = []
    for i, p in enumerate(G):
        d = norm(sub(G[(i + 1) % len(G)], G[i - 1])); o = norm(cross(d, n))
        if dot(o, sub(p, mid)) < 0: o = mul(o, -1)
        ring.append(uv(add(p, mul(o, 0.022))))
    if not all(0.005 < c < 0.995 for q in ring for c in q): raise SystemExit(f'a window runs over its facet: {[tuple(round(c, 2) for c in q) for q in ring if not all(0.005 < c < 0.995 for c in q)]}')
    hole = [at(u, v) for u, v in ring]
    # the rubber: from the trim's edge out to the glass
    loft([hole + hole[:1], [add(p, mul(n, 0.0)) for p in G] + G[:1]], RUBBER, toward=add(mid, mul(n, 0.0)))
    # the face round the hole: cut open along a bridge, so one simple polygon
    N = 1
    edge = [(i / N, 0) for i in range(N)] + [(1, i / N) for i in range(N)] + [(1 - i / N, 1) for i in range(N)] + [(0, 1 - i / N) for i in range(N)]
    sa = lambda P: sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P)))
    if sa(ring) * sa(edge) > 0: ring = ring[::-1]
    # (the closest pair of corners)
    i, j = min(((i, j) for i in range(len(edge)) for j in range(len(ring))), key=lambda ij: (edge[ij[0]][0] - ring[ij[1]][0]) ** 2 + (edge[ij[0]][1] - ring[ij[1]][1]) ** 2)
    e = 1e-6
    poly = edge[:i + 1] + ring[j:] + ring[:j] + [(ring[j][0] + e, ring[j][1] + e)] + [(edge[i][0] + e, edge[i][1] + e)] + edge[i + 1:]
    for t in earclip(poly):
        tri(*[at(*poly[k]) for k in t], PILLAR)

# the skin: the columns moved inside the glass by the trim's thickness
inward = lambda p: add(p, mul(norm((-p[0], -p[1] - 0.5, -p[2] * 0.5)), TRIM)) if p[0] > 0 else add(p, (0, -TRIM, 0))
cols = [(inward(a), inward(b)) for a, b in COLS]
for i, g in enumerate((WS, W1, W2)):
    clip[0] = i == 0
    facet(cols[i], cols[i + 1], g)
clip[0] = False
# (behind the seams between the facets, so that no light comes through them)
for i in (1, 2):
    (a, b), l, r = cols[i], cols[i - 1], cols[i + 1]
    back = mul(norm((a[0], a[1] + 0.5, a[2] * 0.5)), 0.004)
    P = [[add(mix(p, side[k], 0.03), back) for k, p in enumerate((a, b))] for side in (l, r)]
    M = [add(p, back) for p in (a, b)]
    for q in P: quad(q[0], M[0], M[1], q[1], PILLAR)
top = [c[0] for c in cols] + [(1.46, REAR_Y, 0.30)]
low = [c[1] for c in cols] + [(1.86, REAR_Y, -0.65)]
quad(top[3], top[4], low[4], low[3], WALL)

# the brow over the windows and the ceiling up to the overhead panel's edges
M1 = [(0, 0.635, 0.180), (0.63, 0.225, 0.325), (0.86, -0.12, 0.42), (1.17, -0.72, 0.47), (1.20, REAR_Y, 0.47)]
M2 = [(0, 0.600, 0.160), (0.50, 0.360, 0.290), (0.66, -0.02, 0.48), (0.84, -0.55, 0.60), (0.86, REAR_Y, 0.62)]
IN = [(0, 0.562, 0.141), (0.35, 0.562, 0.141), (0.35, 0.12, 0.337), (0.35, -0.095, 0.432), (0.35, REAR_Y, 0.62)]   # (tucked just over the overhead panel's edges)
loft([top, M1, M2, IN], [BROW, CEILING, CEILING])
quad((0, -0.095, 0.432), (0.35, -0.095, 0.432), (0.35, REAR_Y, 0.62), (0, REAR_Y, 0.62), CEILING)

# below the windows down to the floor; the footwell's front and the rear wall with its door
bot = [(0, 1.40, FLOOR_Z), (1.10, 0.95, FLOOR_Z), (1.55, 0.05, FLOOR_Z), (1.80, -0.75, FLOOR_Z), (1.80, REAR_Y, FLOOR_Z)]
loft([low[1:], bot[1:]], WALL)
quad(low[0], low[1], bot[1], bot[0], WELL)
for a, b in zip(bot, bot[1:]):
    tri((0, -0.4, FLOOR_Z), a, b, FLOOR, toward=(0, -0.4, 1))
tri((0, -0.4, FLOOR_Z), bot[4], (0, REAR_Y, FLOOR_Z), FLOOR, toward=(0, -0.4, 1))
rear = [(0.35, REAR_Y, 0.62), (0.86, REAR_Y, 0.62), (1.20, REAR_Y, 0.47), top[4], low[4], bot[4], (0.35, REAR_Y, FLOOR_Z)]
for a, b in zip(rear[1:], rear[2:]): tri(rear[0], a, b, REAR)
quad((0, REAR_Y, 0.62), (0.35, REAR_Y, 0.62), (0.35, REAR_Y, FLOOR_Z), (0, REAR_Y, FLOOR_Z), DOOR)

def main():
    d = open(OUT, 'rb').read()
    n = struct.unpack_from('<I', d, 8)[0]
    kept = [d[12 + i * 36:48 + i * 36] for i in range(n) if tuple(d[12 + i * 36 + 9:12 + i * 36 + 12]) in KEEP]
    out = bytearray()
    for P, N, col in tris:
        for p, m in zip(P, N):
            out += struct.pack('<hhh', *(round(c * 1000) for c in p)) + struct.pack('<bbb', *(max(-127, min(127, round(c * 127))) for c in m)) + bytes(col)
    with open(OUT, 'wb') as f:
        f.write(b'A35S' + struct.pack('<II', 1, len(kept) + len(tris)) + b''.join(kept) + out)
    print(f'{len(kept)} triangles kept, {len(tris)} made')

if __name__ == '__main__':
    main()
