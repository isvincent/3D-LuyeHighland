// 鹿野高台與花東縱谷的真實地形：三層解析度（100、20、4 公尺），原點為熱氣球釋放場，x 向東、z 向南，單位公尺
import { T, mat, G, prep, fuse, rng, scatter, grain, clamp, lerp } from '../core/kit.js';
export const LON = 121.12085, LAT = 22.91605, KX = 111320 * Math.cos(LAT * Math.PI / 180), KY = 110750, Y0 = 357;
export const xz = (la, lo) => [(lo - LON) * KX, -(la - LAT) * KY];
const LV = [[13000, 100, 261, 10], [3000, 20, 301, 20], [500, 4, 251, 100]];
let D;
export function loadLand() {
  return D ||= (async () => {
    const [bin, geo] = await Promise.all([fetch('data/land.bin').then(r => r.arrayBuffer()), fetch('data/geo.json').then(r => r.json())]); let o = 0;
    const A = LV.map(([, , n, k]) => { const s = new Int16Array(bin, o, n * n), f = new Float32Array(n * n); o += n * n * 2; for (let i = 0; i < f.length; i++) f[i] = s[i] / k; return f; });
    const bil = (l, x, z) => { const [e, s, n] = LV[l], a = A[l], u = clamp((x + e) / s, 0, n - 1.001), v = clamp((z + e) / s, 0, n - 1.001), i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * n + i; return (a[k] * (1 - p) + a[k + 1] * p) * (1 - q) + (a[k + n] * (1 - p) + a[k + n + 1] * p) * q; };
    const H = (x, z) => { const m = Math.max(Math.abs(x), Math.abs(z)); return bil(m < 500 ? 2 : m < 3000 ? 1 : 0, x, z); };
    const pts = f => { const r = []; for (let i = 0; i < f.length; i += 2) r.push([f[i], f[i + 1]]); return r; };
    return { A, H, geo, pts };
  })();
}
const img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
function sheet(a, l, hole, k = 1, lift = 0) {
  const [e, s, n] = LV[l], P = new Float32Array(n * n * 3), U = new Float32Array(n * n * 2), I = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * n + i; P[q * 3] = (-e + i * s) * k; P[q * 3 + 1] = a[q] * k + lift; P[q * 3 + 2] = (-e + j * s) * k; U[q * 2] = i / (n - 1); U[q * 2 + 1] = 1 - j / (n - 1); }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const x = -e + i * s, z = -e + j * s; if (x >= -hole && x < hole && z >= -hole && z < hole) continue; const q = j * n + i; I.push(q, q + n, q + 1, q + 1, q + n, q + n + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/* 近看時疊上草地細紋，避免衛星影像放大後變糊 */
function groundMat(map, rep, near) {
  const m = new T.MeshStandardMaterial({ map, roughness: 1, metalness: 0 }), dt = grain('grass');
  m.onBeforeCompile = s => { s.uniforms.uD = { value: dt }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uD;varying vec3 vW;').replace('#include <map_fragment>', `#include <map_fragment>\nfloat dd=distance(vW,cameraPosition);vec3 g1=texture2D(uD,vW.xz*${rep.toFixed(4)}).rgb,g2=texture2D(uD,vW.xz*${(rep * .13).toFixed(4)}).rgb;diffuseColor.rgb*=mix(vec3(1.),g1*2.05,.75*(1.-smoothstep(${(near * .2).toFixed(1)},${near.toFixed(1)},dd)))*mix(vec3(1.),g2*1.9,.55);`); };
  return m;
}
/* 會場地面：道路、草坪、停車格、茶園都依 OpenStreetMap 位置畫上去 */
function paint(c, mid, L, rnd) {
  const S = c.width, g = c.getContext('2d', { willReadFrequently: true }), k = S / 1000, X = v => (v + 500) * k; g.drawImage(mid, 2500 / 6000 * mid.width, 2500 / 6000 * mid.height, mid.width / 6, mid.height / 6, 0, 0, S, S);
  g.fillStyle = 'rgba(96,124,58,.42)'; g.fillRect(0, 0, S, S);
  const poly = (p, close) => { g.beginPath(); p.forEach(([x, z], i) => i ? g.lineTo(X(x), X(z)) : g.moveTo(X(x), X(z))); close && g.closePath(); }; g.lineJoin = g.lineCap = 'round';
  const F = L.pts(L.geo.field); for (let i = 7; i >= 0; i--) { poly(F, 1); g.strokeStyle = `rgba(112,146,62,${.1 + (7 - i) * .03})`; g.lineWidth = i * 5 * k; g.stroke(); } poly(F, 1); g.fillStyle = '#7f9f49'; g.fill();
  g.save(); poly(F, 1); g.clip(); g.translate(X(0), X(0)); g.rotate(-.64); for (let i = -40; i < 40; i++) { g.fillStyle = i % 2 ? 'rgba(148,176,84,.35)' : 'rgba(92,124,50,.22)'; g.fillRect(-300 * k, i * 6 * k, 600 * k, 6 * k); } g.restore();
  g.save(); poly(F, 1); g.clip(); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${150 + rnd() * 40 | 0},${140 + rnd() * 30 | 0},80,${.05 + rnd() * .08})`; g.beginPath(); g.ellipse(rnd() * S, rnd() * S, (3 + rnd() * 9) * k, (2 + rnd() * 6) * k, rnd() * 3, 0, 7); g.fill(); } g.restore();
  for (const [x, z, w, h, r, a, b] of TEA) { g.save(); g.translate(X(x), X(z)); g.rotate(r); g.fillStyle = a; g.fillRect(-w / 2 * k, -h / 2 * k, w * k, h * k); g.fillStyle = b; for (let i = -h / 2; i < h / 2; i += 1.8) g.fillRect(-w / 2 * k, i * k, w * k, 1.05 * k); g.restore(); }
  for (const [x, z, w, h, r] of LOTS) { g.save(); g.translate(X(x), X(z)); g.rotate(r); g.fillStyle = '#8b8a80'; g.fillRect(-w / 2 * k, -h / 2 * k, w * k, h * k); g.fillStyle = '#e9e7da'; for (let i = -w / 2; i <= w / 2; i += 2.6) { g.fillRect(i * k, -h / 2 * k, .35 * k, 5 * k); g.fillRect(i * k, (h / 2 - 5) * k, .35 * k, 5 * k); } g.restore(); }
  const line = (p, w, col) => { poly(p); g.lineWidth = w * k; g.strokeStyle = col; g.stroke(); };
  const near = L.geo.roads.map(r => L.pts(r[1])).filter(p => p.some(([x, z]) => Math.abs(x) < 700 && Math.abs(z) < 700)); for (const p of near) line(p, 6, '#77776f'); for (const l of L.geo.loop) { const p = L.pts(l); line(p, 8.4, '#a8a58f'); line(p, 6.6, '#e4e2d4'); line(p, 6, '#6c6e6c'); }
  for (const [, l] of L.geo.trail) line(L.pts(l), 3.4, '#a88f68'); for (const p of PATHS) line(p, 2.6, '#c0b591');
  return { g, k, X };
}
export const TEA = [[330, 210, 120, 90, .3, '#5b6a3a', '#3f6a31'], [-330, 250, 90, 130, -.2, '#5b6a3a', '#416d33'], [300, -220, 130, 60, .45, '#5f6b3c', '#3f6a31'], [-60, -210, 110, 70, .1, '#5b6a3a', '#416d33'], [-90, 430, 120, 50, .12, '#5f6b3c', '#3f6a31']];
export const LOTS = [[268, -72, 74, 28, .38], [-262, 60, 30, 84, .32], [118, -196, 60, 24, .5]];
export const PATHS = [[[45, -118], [96, -112], [150, -126], [177, -123], [212, -112]], [[119, 156], [90, 132], [60, 118]], [[177, -123], [160, -88], [128, -46]]];
let W;
/* 組成可以直接加入場景的地景（會場與自由飛共用） */
export async function landscape() {
  if (W) return W; const L = await loadLand(), [bi, mi] = await Promise.all([img('data/big.webp'), img('data/mid.webp')]), rnd = rng(12), g = new T.Group(); const cv = (i) => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d', { willReadFrequently: true }).drawImage(i, 0, 0); return c; };
  const mc = cv(mi), inn = document.createElement('canvas'); inn.width = inn.height = 2048; const pt = paint(inn, mc, L, rnd);
  { const m = mc.getContext('2d'), k = mc.width / 6000, X = v => (v + 3000) * k; m.lineJoin = m.lineCap = 'round'; for (const [c, l] of L.geo.roads) { m.beginPath(); L.pts(l).forEach(([x, z], i) => i ? m.lineTo(X(x), X(z)) : m.moveTo(X(x), X(z))); m.lineWidth = Math.max(1, [16, 12, 10, 7][c - 1] * k); m.strokeStyle = c < 2 ? '#a7a69c' : '#8f8f85'; m.stroke(); } m.lineWidth = 1.1; m.strokeStyle = '#6d655a'; for (const l of L.geo.rail) { m.beginPath(); L.pts(l).forEach(([x, z], i) => i ? m.lineTo(X(x), X(z)) : m.moveTo(X(x), X(z))); m.stroke(); } }
  const far = new T.Mesh(sheet(L.A[0], 0, 3000), groundMat(tex(bi), .012, 1200)), mid = new T.Mesh(sheet(L.A[1], 1, 500), groundMat(tex(mc), .06, 420)), ins = new T.Mesh(sheet(L.A[2], 2, 0), groundMat(tex(inn), .3, 90)); ins.receiveShadow = true; g.add(far, mid, ins);
  const sea = new T.Mesh(new T.PlaneGeometry(9e4, 9e4), new T.MeshStandardMaterial({ color: '#1f5a7c', roughness: .25 })); sea.rotation.x = -Math.PI / 2; sea.position.y = -Y0 - 1.5; g.add(sea);
  // 樹林：依衛星影像的深綠處種樹，避開道路、草坪與停車場
  const mk = document.createElement('canvas'); mk.width = mk.height = 500; { const m = mk.getContext('2d', { willReadFrequently: true }), X = v => (v + 500) / 2; m.lineJoin = 'round'; m.strokeStyle = m.fillStyle = '#fff'; const P = (p, w, f) => { m.beginPath(); p.forEach(([x, z], i) => i ? m.lineTo(X(x), X(z)) : m.moveTo(X(x), X(z))); m.lineWidth = w / 2; m.stroke(); f && m.fill(); }; P(L.pts(L.geo.field), 22, 1); L.geo.loop.forEach(l => P(L.pts(l), 17)); L.geo.trail.forEach(l => P(L.pts(l[1]), 10)); PATHS.forEach(l => P(l, 9)); L.geo.roads.forEach(l => P(L.pts(l[1]), 13)); for (const [x, z, w, h, r] of [...TEA, ...LOTS]) { m.save(); m.translate(X(x), X(z)); m.rotate(r); m.fillRect(-w / 4 - 3, -h / 4 - 3, w / 2 + 6, h / 2 + 6); m.restore(); } for (const [x, z, r] of [[177, -123, 26], [225, -117, 30], [119, 156, 20], [-130, 314, 24], [-45, 218, 18]]) { m.beginPath(); m.arc(X(x), X(z), r / 2, 0, 7); m.fill(); } }
  const M = mk.getContext('2d').getImageData(0, 0, 500, 500).data, MS = mc.getContext('2d').getImageData(0, 0, mc.width, mc.width).data, lum = (x, z) => { const i = ((z + 3000) / 6000 * mc.width | 0) * mc.width + ((x + 3000) / 6000 * mc.width | 0); return (MS[i * 4] + MS[i * 4 + 1] + MS[i * 4 + 2]) / 3; };
  const tree = (n, sd, det) => { const r = rng(sd), p = [[G.cyl(.1, .17, 1.6, 5), { c: '#54483a', p: [0, .8, 0] }]]; for (let i = 0; i < n; i++) { const a = r() * 6.3, d = r() * .75, hy = 1.55 + r() * 1.35, q = new T.IcosahedronGeometry(.62 + r() * .42, det), P = q.attributes.position; for (let j = 0; j < P.count; j++) { const h = Math.abs(Math.sin(P.getX(j) * 37 + P.getY(j) * 71 + P.getZ(j) * 53 + i)) * .32 + .82; P.setXYZ(j, P.getX(j) * h, P.getY(j) * h * .85, P.getZ(j) * h); } { const N = q.attributes.normal, v = new T.Vector3(); for (let j = 0; j < P.count; j++) { v.set(P.getX(j) * 1.5 + Math.cos(a) * d * .7, P.getY(j) * 1.7 + (hy - 1.9) * .55 + .12, P.getZ(j) * 1.5 + Math.sin(a) * d * .7).normalize(); N.setXYZ(j, v.x, v.y, v.z); } } p.push([q, { c: ['#527a35', '#64893f', '#456a30', '#6f9147'][i % 4], p: [Math.cos(a) * d, hy, Math.sin(a) * d] }]); } return fuse(p); };
  // 分區合批：看不到的區塊不送進顯示卡
  const cells = (geo, m, list, size, sh) => { const k = {}; for (const q of list) (k[Math.floor(q[0] / size) + ',' + Math.floor(q[2] / size)] ||= []).push(q); for (const l of Object.values(k)) { const o = scatter(geo, m, l, sh); o.computeBoundingSphere(); if (!sh) o.receiveShadow = false; g.add(o); } };
  const a = [], b = []; for (let i = 0; i < 15000 && a.length < 1500; i++) { const x = rnd() * 980 - 490, z = rnd() * 980 - 490; if (M[((z + 500) / 2 | 0) * 2000 + ((x + 500) / 2 | 0) * 4] > 20) continue; if (rnd() > (lum(x, z) < 92 ? 1 : .22)) continue; const s = 2.1 + rnd() * 1.9; a.push([x, L.H(x, z) - .4, z, rnd() * 6, [s, s * (1 + rnd() * .4), s]]); }
  for (let i = 0; i < 40000 && b.length < 5200; i++) { const x = rnd() * 4200 - 2100, z = rnd() * 4200 - 2100; if (Math.max(Math.abs(x), Math.abs(z)) < 497 || lum(x, z) > 84) continue; const s = 3.2 + rnd() * 3; b.push([x, L.H(x, z) - .6, z, rnd() * 6, [s * 1.25, s, s * 1.25]]); }
  const tm = mat('matte'), g1 = tree(6, 4, 1), g2 = tree(5, 9, 1); cells(g1, tm, a.filter((_, i) => i % 2), 250, true); cells(g2, tm, a.filter((_, i) => !(i % 2)), 250, true); cells(tree(3, 6, 0), tm, b, 700, false);
  // 茶行：高台周邊茶園的低矮灌木列
  { const l = []; for (const [x, z, w, h, r] of TEA) for (let i = -h / 2 + 1; i < h / 2; i += 1.8) for (let j = -w / 2 + 1.6; j < w / 2; j += 3.2) { const c = Math.cos(r), s = Math.sin(r), px = x + j * c - i * s, pz = z + j * s + i * c; if (Math.abs(px) < 490 && Math.abs(pz) < 490) l.push([px, L.H(px, pz), pz, -r]); } const bush = fuse([[new T.IcosahedronGeometry(.62, 0), { c: '#4f7c37', p: [-.8, .3, 0], s: [1.6, .8, .85] }], [new T.IcosahedronGeometry(.62, 0), { c: '#5a8a3e', p: [.8, .3, 0], s: [1.6, .84, .85] }]]); cells(bush, tm, l, 160, false); }
  return W = { ...L, group: g, mids: mc, inner: inn, ins };
}
/* 沙盤用：縮小的整片縱谷 */
export async function tableLand(k) {
  const L = await loadLand(), [bi, mi] = await Promise.all([img('data/big.webp'), img('data/mid.webp')]), g = new T.Group();
  const a = new T.Mesh(sheet(L.A[0], 0, 3000, k), new T.MeshStandardMaterial({ map: tex(bi), roughness: .95 })), b = new T.Mesh(sheet(L.A[1], 1, 0, k), new T.MeshStandardMaterial({ map: tex(mi), roughness: .95 })); for (const m of [a, b]) { m.castShadow = m.receiveShadow = true; g.add(m); } return { ...L, group: g };
}
/* 其他場景的遠景：同一份真實地形，搬到指定地點當原點，近處壓低讓出場地 */
let bdTex; export async function backdrop(cx, cz, r = 260, drop = .5) {
  const L = await loadLand(); bdTex ||= Promise.all([img('data/big.webp'), img('data/mid.webp')]).then(a => a.map(tex)); const [bt, mt] = await bdTex, y0 = L.H(cx, cz), g = new T.Group(), near = Math.max(Math.abs(cx), Math.abs(cz)) < 2700;
  const ms = [new T.Mesh(sheet(L.A[0], 0, near ? 3000 : 0), groundMat(bt, .02, 900))]; if (near) ms.push(new T.Mesh(sheet(L.A[1], 1, 0), groundMat(mt, .06, 420)));
  for (const m of ms) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const d = Math.hypot(P.getX(i) - cx, P.getZ(i) - cz), k = clamp((d - r) / (r * .9 + (near ? 0 : 160))); const y = P.getY(i) - y0; P.setXYZ(i, P.getX(i) - cx, k <= 0 ? -drop : lerp(Math.min(y, -drop), y, k), P.getZ(i) - cz); } m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); g.add(m); } return { ...L, group: g };
}
