# 產生 data/：真實地形高度、衛星底圖、道路鐵路河川與路線。執行：python tools/bake.py <OSM 資料夾>
# 高程：AWS Terrain Tiles；底圖：Sentinel-2 cloudless 2016（EOX，CC BY 4.0）；線形：OpenStreetMap（ODbL）
import json, math, io, sys, heapq, urllib.request
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
R = Path(__file__).resolve().parent.parent; W = Path(sys.argv[1]); O = (121.12085, 22.91605); Y0 = 357
KX = 111320 * math.cos(math.radians(O[1])); KY = 110750
def get(u):
    for i in range(4):
        try: return Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=25).read())).convert('RGB')
        except Exception as e: err = e
    raise err
def mosaic(url, z, ext):
    N = 2**z; X = lambda l: (l + 180) / 360 * N; Y = lambda p: (1 - math.asinh(math.tan(math.radians(p))) / math.pi) / 2 * N
    w, e, s, n = O[0] - ext / KX, O[0] + ext / KX, O[1] - ext / KY, O[1] + ext / KY; x0, x1, y0, y1 = int(X(w)), int(X(e)), int(Y(n)), int(Y(s))
    L = [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]
    with ThreadPoolExecutor(8) as p: T = list(p.map(lambda t: np.asarray(get(url.format(z=z, x=t[0], y=t[1]))), L))
    n_ = x1 - x0 + 1; M = np.vstack([np.hstack(T[i:i + n_]) for i in range(0, len(T), n_)]).astype(float)
    def uv(xs, zs): return (((O[0] + xs / KX) + 180) / 360 * N - x0) * 256 - .5, np.array([(Y(O[1] - q / KY) - y0) * 256 - .5 for q in np.ravel(zs)]).reshape(np.shape(zs))
    return M, uv
def dem(ext, z):
    M, uv = mosaic('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', z, ext); H = M[..., 0] * 256 + M[..., 1] + M[..., 2] / 256 - 32768; return H, uv
def grid(ext, step):
    a = np.arange(-ext, ext + 1, step, float); return np.meshgrid(a, a)
xz = lambda p: ((p['lon'] - O[0]) * KX, -(p['lat'] - O[1]) * KY)
E = lambda n: json.load(open(W / f'{n}.json', encoding='utf8'))['elements']
# ---- 高度 ----
Hb, ub = dem(13500, 12); Hm, um = dem(3400, 14); Hm = gaussian_filter(Hm, 2.2)
def smp(H, uv, X, Z): u, v = uv(X, Z); return map_coordinates(H, [v, u], order=1, mode='nearest')
big = smp(gaussian_filter(Hb, .7), ub, *grid(13000, 100))
def bil(A, ext, step, X, Z): return map_coordinates(A, [(Z + ext) / step, (X + ext) / step], order=1, mode='nearest')
Xm, Zm = grid(3000, 20); mid = smp(Hm, um, Xm, Zm); d = 3000 - np.maximum(abs(Xm), abs(Zm)); k = np.clip(d / 300, 0, 1); mid = mid * k + bil(big, 13000, 100, Xm, Zm) * (1 - k)
Xi, Zi = grid(500, 4); ins = smp(gaussian_filter(Hm, 1.5), um, Xi, Zi)
loc = E('r4'); fld = next(e for e in loc if '釋放點' in e['tags'].get('name', '')); poly = np.array([xz(p) for p in fld['geometry']])
def segd(X, Z, P):
    D = np.full(X.shape, 1e9); T = np.zeros(X.shape)
    for i in range(len(P) - 1):
        a, b = P[i], P[i + 1]; ab = b - a; l = ab @ ab + 1e-9; t = np.clip(((X - a[0]) * ab[0] + (Z - a[1]) * ab[1]) / l, 0, 1); q = np.hypot(X - a[0] - ab[0] * t, Z - a[1] - ab[1] * t); m = q < D; D[m] = q[m]; T[m] = (i + t)[m]
    return D, T
def inside(X, Z, P):
    c = np.zeros(X.shape, bool)
    for i in range(len(P) - 1):
        (x1, y1), (x2, y2) = P[i], P[i + 1]; c ^= ((y1 > Z) != (y2 > Z)) & (X < (x2 - x1) * (Z - y1) / (y2 - y1 + 1e-9) + x1)
    return c
D, _ = segd(Xi, Zi, poly); D[inside(Xi, Zi, poly)] = 0; s = lambda t: t * t * (3 - 2 * t)
dd = Xi * .8 - Zi * .6; shaped = Y0 + 12.5 * s(np.clip((dd - 42) / 125, 0, 1)) - 1.2 * s(np.clip((-dd - 40) / 120, 0, 1)); w = 1 - s(np.clip(D / 75, 0, 1)); ins = ins * (1 - w) + shaped * w
# 道路壓平
roads = [np.array([xz(p) for p in e['geometry']]) for e in loc if e['tags'].get('name') == '高台路42巷' or e['tags'].get('highway') == 'service' and 'geometry' in e]
for P in roads:
    n = max(2, int(np.sum(np.hypot(*np.diff(P, axis=0).T)) / 6)); L = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; q = np.linspace(0, L[-1], n); P2 = np.c_[np.interp(q, L, P[:, 0]), np.interp(q, L, P[:, 1])]
    h = gaussian_filter(bil(ins, 500, 4, P2[:, 0], P2[:, 1]), 5, mode='nearest'); D, T = segd(Xi, Zi, P2); hh = np.interp(T, np.arange(n), h); w = 1 - s(np.clip((D - 5) / 12, 0, 1)); ins = ins * (1 - w) + hh * w
d = 500 - np.maximum(abs(Xi), abs(Zi)); k = np.clip(d / 90, 0, 1); ins = ins * k + bil(mid, 3000, 20, Xi, Zi) * (1 - k)
q = lambda A, k: np.round((A - Y0) * k).astype('<i2').tobytes(); (R / 'data/land.bin').write_bytes(q(big, 10) + q(mid, 20) + q(ins, 100)); print('land', big.shape, mid.shape, ins.shape, big.max())
# ---- 衛星底圖 ----
def clean(I, elev): # 去除山區雲塊、提亮暗部
    lum = I.mean(2); sat = I.max(2) - I.min(2); c = ((elev > 430) & (lum > 62) & (sat < 34)).astype(float); c = np.clip(gaussian_filter(gaussian_filter(c, 2.5) * 6, 2), 0, 1); base = np.dstack([gaussian_filter(I[..., k] * (1 - c), 26) / (gaussian_filter(1 - c, 26) + .02) for k in range(3)]); r = np.random.default_rng(1).normal(0, 3, lum.shape); I = I * (1 - c[..., None]) + (base + gaussian_filter(r, 1)[..., None] * 3) * c[..., None]
    return 255 * (np.clip(I, 0, 255) / 255) ** .72 * np.array([1.03, 1.02, .93])
S2 = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'
for name, ext, z, px in (('big', 13000, 13, 1536), ('mid', 3000, 15, 1024)):
    M, uv = mosaic(S2, z, ext); a = (np.arange(px) + .5) / px * 2 * ext - ext; X, Z = np.meshgrid(a, a); u, v = uv(X, Z); I = np.dstack([map_coordinates(M[..., c], [v, u], order=1, mode='nearest') for c in range(3)]); I = clean(I, bil(big, 13000, 100, X, Z)); Image.fromarray(np.clip(I, 0, 255).astype('u1')).save(R / f'data/{name}.webp', quality=72, method=6); print(name, (R / f'data/{name}.webp').stat().st_size // 1024, 'KB')
# ---- 線形 ----
rd = lambda P: [round(float(v)) for p in P for v in p]
def thin(P, tol):
    P = np.array(P); 
    if len(P) < 3: return P
    a, b = P[0], P[-1]; n = b - a; l = np.hypot(*n) + 1e-9; dv = abs(n[0] * (P[:, 1] - a[1]) - n[1] * (P[:, 0] - a[0])) / l if l > 1 else np.hypot(*(P - a).T); i = int(dv.argmax()); return np.vstack([thin(P[:i + 1], tol)[:-1], thin(P[i:], tol)]) if dv[i] > tol else np.array([a, b])
hw = [(e['tags'], [xz(p) for p in e['geometry']]) for e in E('r1') if 'geometry' in e]; out = {'roads': [], 'field': rd(poly), 'loop': [], 'trail': [], 'rail': [], 'river': [], 'routes': {}}
for t, P in hw: out['roads'].append([{'primary': 1, 'secondary': 2, 'tertiary': 3}.get(t['highway'], 4), rd(thin(P, 4))])
for e in E('r2'):
    if e['tags'].get('service'): continue
    out['rail'].append(rd(thin([xz(p) for p in e['geometry']], 4)))
for e in E('r3'): out['river'].append([e['tags'].get('name', ''), rd(thin([xz(p) for p in e['geometry']], 15))])
for e in loc:
    n = e['tags'].get('name', '')
    if n == '高台路42巷': out['loop'].append([round(v, 1) for p in e['geometry'] for v in xz(p)])
    if '龍高' in n and 'geometry' in e: out['trail'].append([e['tags']['highway'], [round(v, 1) for p in e['geometry'] for v in xz(p)]])
# 路網最短路徑
G = {}; key = lambda p: (round(p[0], 1), round(p[1], 1))
for t, P in hw + [({}, [xz(p) for p in e['geometry']]) for e in loc if e['tags'].get('highway') in ('unclassified', 'residential', 'tertiary') and 'geometry' in e]:
    for a, b in zip(P, P[1:]):
        a, b = key(a), key(b); l = math.dist(a, b); G.setdefault(a, []).append((b, l)); G.setdefault(b, []).append((a, l))
def route(name, *pts):
    pts = [min(G, key=lambda n: math.dist(n, ((lo - O[0]) * KX, -(la - O[1]) * KY))) for la, lo in pts]; full = []; tot = 0
    for s0, t0 in zip(pts, pts[1:]):
        Q = [(0, s0)]; D = {s0: 0}; pv = {}
        while Q:
            d, u = heapq.heappop(Q)
            if u == t0: break
            if d > D[u]: continue
            for v, l in G[u]:
                if d + l < D.get(v, 1e18): D[v] = d + l; pv[v] = u; heapq.heappush(Q, (d + l, v))
        if t0 not in D: print('!!', name, '不通'); return
        r = [t0]
        while r[-1] != s0: r.append(pv[r[-1]])
        full += r[::-1]; tot += D[t0]
    out['routes'][name] = {'m': round(tot), 'p': rd(thin(full, 4))}; print(name, round(tot))
F = (22.9151, 121.1221); ST = (22.9122, 121.1358); VC = (22.9237, 121.1249)
route('station', ST, VC, F); route('longtian', F, (22.9040, 121.1199)); route('aqua', F, VC, (22.9515, 121.1628)); route('wuling', F, VC, (22.9600, 121.1248)); route('st2lt', ST, (22.9040, 121.1199))
(R / 'data/geo.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), 'utf8'); print('geo', (R / 'data/geo.json').stat().st_size // 1024, 'KB')
