// 乘坐與飛行模擬：以真實浮力公式計算升降，風向隨高度順時針偏轉
import { T, mat, clamp, lerp } from '../core/kit.js';
import { person } from '../core/people.js';
import { h } from '../core/chart.js';
import { Balloon } from './balloon.js';
export const V = 3000, MASS = 700, G9 = 9.81; // 球皮體積（立方公尺）、總重（公斤）：球皮、藤籃、燃料與乘客的示意值
/* 空氣密度：氣壓隨海拔遞減，單位公斤每立方公尺 */
export const rho = (alt, tc) => 101325 * Math.pow(1 - 2.25577e-5 * alt, 5.25588) / (287.05 * (tc + 273.15));
export const lift = (alt, ta, th, v = V) => (rho(alt, ta) - rho(alt, th)) * v; // 可載重，公斤
export const needT = (alt, ta, m = MASS, v = V) => { const r = rho(alt, ta) - m / v; return r > 0 ? rho(alt, 0) * 273.15 / r - 273.15 : 999; };
/* 各高度的風：往哪個方位吹（度，正北為 0、順時針）與風速 */
export const windAt = a => ({ dir: 128 + clamp(a / 450, 0, 1.25) * 92, sp: 1 + Math.min(6, Math.max(0, a) * .009) });
export const LAND = [330, 745]; // 龍田大草坪
export class Flight {
  constructor(z, { H, L, rope, ropeG }) {
    Object.assign(this, { z, H, L, rope }); const o = this.b = new Balloon({ skin: 'dawn', R: 9, seed: 77, pilot: person({ style: 'tee', top: '#1d3557', hat: 'cap', hatColor: '#e63946', seed: 40 }) }); o.group.visible = false; z.group.add(o.group); z.people.push(o.pilot); o.pilot.pose('hold'); this.v = new T.Vector3(); this.on = null; this.alt = 0; this.speed = 1;
    this.ropes = [0, 1, 2].map(() => { const m = new T.Mesh(ropeG, mat('fabric')); m.visible = false; z.group.add(m); return m; }); this.anch = [0, 1, 2].map(i => { const a = i * 2.094 + .3, x = 12 + Math.sin(a) * 17, zz = 8 + Math.cos(a) * 17; return new T.Vector3(x, H(x, zz) + .3, zz); });
    const ring = this.ring = new T.Mesh(new T.RingGeometry(34, 42, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffb02e', transparent: true, opacity: .85, depthTest: false, fog: false })); ring.position.set(LAND[0], H(...LAND) + 2, LAND[1]); ring.visible = false; ring.renderOrder = 9; z.group.add(ring); this.lb = z.label('龍田大草坪', [LAND[0], H(...LAND) + 24, LAND[1]], { on: false, far: 9000, cls: 'warm' });
    this.hud();
  }
  hud() {
    const hold = (l, c, k) => { const e = h('button', { type: 'button', class: c }, l), f = v => ev => { ev.preventDefault(); this[k] = v; if (v) this.auto = false; e.classList.toggle('dn', v); }; e.addEventListener('pointerdown', f(true)); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) e.addEventListener(n, f(false)); e.addEventListener('contextmenu', ev => ev.preventDefault()); e.addEventListener('keydown', ev => { if ((ev.key === ' ' || ev.key === 'Enter') && !ev.repeat) f(true)(ev); }); e.addEventListener('keyup', f(false)); return e; };
    const g = (l, u) => { const b = h('b', {}, '0'), e = h('div', { class: 'fg' }, h('span', {}, l), b, h('i', {}, u)); return [e, b]; };
    const q = this.q = { a: g('離地', '公尺'), v: g('升降', '公尺／秒'), t: g('球內', '°C'), w: g('地速', '公尺／秒'), f: g('瓦斯', '%') }; this.map = h('canvas', { width: 240, height: 240, 'aria-label': '飛行路線圖' }); this.msg = h('p', { class: 'fm', role: 'status' });
    this.bView = h('button', { type: 'button', onclick: () => this.view(this.vw === 'in' ? 'out' : 'in') }, '籃內視角'); this.bSp = h('button', { type: 'button', onclick: () => { this.speed = this.speed === 1 ? 4 : this.speed === 4 ? 10 : 1; this.bSp.textContent = `時間 ${this.speed} 倍`; } }, '時間 4 倍'); this.bAuto = h('button', { type: 'button', onclick: () => { this.auto = !this.auto; } }, '飛行員代飛');
    this.el = h('section', { id: 'fly', 'aria-label': '飛行儀表', hidden: true }, h('div', { class: 'fgs' }, Object.values(q).map(x => x[0])), h('div', { class: 'fr' }, this.map, h('div', { class: 'fb' }, hold('燃燒器', 'burn', 'fire'), hold('排氣', 'vent', 'vent')), h('div', { class: 'fx2' }, this.bAuto, this.bView, this.bSp, h('button', { type: 'button', onclick: () => { this.stop(); this.z.stage.goHome(); } }, '結束飛行'))), this.msg); document.body.append(this.el);
    addEventListener('keydown', e => { if (this.on !== 'free' || this.z.stage.zone !== this.z || /INPUT|SELECT/.test(e.target.tagName)) return; if (e.key === 'b' || e.key === 'B') { this.fire = true; this.auto = false; } if (e.key === 'v' || e.key === 'V') { this.vent = true; this.auto = false; } }); addEventListener('keyup', e => { if (/b/i.test(e.key)) this.fire = false; if (/v/i.test(e.key)) this.vent = false; });
  }
  start(mode, view = 'out', auto = true) {
    const { z, b, H } = this; this.stop(true); this.on = mode; b.pose(1, 1); b.group.visible = true; this.p = new T.Vector3(12, H(12, 8), 8); this.vy = 0; this.vel = [0, 0]; this.T = 78; this.fuel = 100; this.time = 0; this.dist = 0; this.fire = this.vent = false; this.auto = auto; this.done = false; this.np = 0; this.track = []; this.speed = mode === 'free' ? 4 : 1; this.bSp.textContent = `時間 ${this.speed} 倍`; b.group.position.copy(this.p); b.group.rotation.y = Math.atan2(38, -28); this.ropes.forEach(r => { r.visible = mode === 'tether'; }); this.ring.visible = this.lb.on = mode === 'free'; this.msg.textContent = mode === 'free' ? '按住燃燒器升空。換高度就會換風向，試著降落在龍田大草坪的圓圈裡。' : '';
    this.view(view); return this;
  }
  open(v) { this.el.hidden = !v; document.body.classList.toggle('fly', v); setTimeout(() => this.z.stage.zone && dispatchEvent(new Event('resize')), 40); }
  view(k) { const st = this.z.stage, { p, H } = this; this.vw = k; this.b.pilot.root.visible = k !== 'in'; this.bView.textContent = k === 'in' ? '外觀視角' : '籃內視角'; st.flyTw?.kill(); this.z._fl = null; this.z.follow = this.b.group; const d = this.on === 'free' ? new T.Vector3(320, -120, 740).normalize() : new T.Vector3(-.75, -.1, .66); if (k === 'in') { st.ctl.target.set(p.x + d.x * .3, p.y + 1.665, p.z + d.z * .3); st.cam.position.set(p.x - d.x * .1, p.y + 1.7, p.z - d.z * .1); } else { const f = this.on === 'free' ? [-34, 20, -46] : [34, 9, -26], q = st.fit([p.x + f[0], p.y + f[1], p.z + f[2]], [p.x, p.y + 8, p.z]); st.cam.position.copy(q); st.ctl.target.set(p.x, p.y + 8, p.z); } st.ctl.update(); }
  stop(quiet) { if (!this.on) return; this.on = null; this.b.group.visible = false; this.ropes.forEach(r => { r.visible = false; }); this.ring.visible = this.lb.on = false; this.z.follow = null; if (!this.el.hidden) this.open(false); }
  tick(t, dt) {
    if (!this.on) return; const { b, p, H } = this;
    if (this.on === 'tether') { this.time += dt; const k = this.time % 60, tg = k < 4 ? 0 : k < 26 ? 22 * Math.sin((k - 4) / 22 * Math.PI / 2) : k < 38 ? 22 : k < 56 ? 22 * (1 - (k - 38) / 18) : 0; const y0 = H(p.x, p.z), o = p.y; p.y = y0 + tg; this.alt = tg; this.vy = (p.y - o) / Math.max(dt, .001); if (this.vy > .1 && b.burning <= 0 && Math.random() < dt) { b.burn(1.1); this.z.stage.on.sfx?.('burn'); } b.group.position.set(p.x + Math.sin(t * .5) * tg * .05, p.y, p.z + Math.cos(t * .4) * tg * .05); this.ropes.forEach((m, i) => { const a = i * 2.094; this.rope(m, this.v.copy(b.group.position).add(new T.Vector3(Math.sin(a) * .6, .6, Math.cos(a) * .5)).clone(), this.anch[i]); }); b.tick(t, dt); return; }
    const n = Math.ceil(this.speed * dt / .05), s = this.speed * dt / n; for (let i = 0; i < n && !this.done; i++) this.step(s);
    b.group.position.copy(p); b.env.rotation.z = Math.sin(t * .5) * .015; b.tick(t, dt); if (this.fire && this.fuel > 0) { if (b.burning < .15) this.z.stage.on.sfx?.('burn'); b.burn(.3); } this.draw(t);
  }
  step(s) {
    const { p, H } = this, y0 = H(p.x, p.z), agl = p.y - y0, A0 = 357 + p.y, a9 = p.y - H(12, 8); this.time += s; const Ta = 24 - Math.max(0, a9) * .0065;
    if (this.auto) { // 每五秒重新估算：升到哪個高度、停多久再下降，落點最靠近龍田大草坪
      if (this.time >= (this.np || 0)) { this.np = this.time + 5; this.plan = this.think(a9); } const pl = this.plan, tg = pl.t > 0 ? pl.h : -999; pl.t -= s; const vw = tg < 0 ? (agl < 45 ? -1.1 : -2.9) : clamp((tg - a9) * .08, -2.9, 2.9);
      const Fd = .5 * rho(A0, Ta) * .5 * 254 * vw * Math.abs(vw) / G9, Tt = needT(A0, Ta, MASS + Fd + (vw - this.vy) * 60); this.fire = this.T < Tt - .8 && this.T < 121; this.vent = this.T > Tt + 5; }
    if (this.fire && this.fuel > 0) { this.T += 1.35 * s; this.fuel = Math.max(0, this.fuel - .055 * s); } this.T -= (this.T - Ta) * .0052 * s; if (this.vent) this.T -= 1.6 * s; this.T = clamp(this.T, Ta, 121);
    const F = (lift(A0, Ta, this.T) - MASS) * G9, m = MASS + V * 1.6, drag = .5 * rho(A0, Ta) * .5 * 254 * this.vy * Math.abs(this.vy); this.vy += (F - drag) / m * s;
    const w = windAt(a9), r = w.dir * Math.PI / 180, air = agl > .15 || this.vy > .05, k = air ? .25 * s : .9 * s; const wx = air && agl > 1 ? Math.sin(r) * w.sp : 0, wz = air && agl > 1 ? -Math.cos(r) * w.sp : 0; this.vel[0] += (wx - this.vel[0]) * Math.min(1, k); this.vel[1] += (wz - this.vel[1]) * Math.min(1, k); p.x += this.vel[0] * s; p.z += this.vel[1] * s; this.dist += Math.hypot(...this.vel) * s; p.y += this.vy * s;
    const y1 = H(p.x, p.z); if (p.y <= y1) { const hit = -this.vy; p.y = y1; if (this.time > 40 && this.dist > 150) { this.finish(hit); return; } this.vy = Math.max(0, this.vy); }
    this.alt = p.y - y1; if (Math.max(Math.abs(p.x), Math.abs(p.z)) > 11500) this.finish(0, true); if (!this.track.length || Math.hypot(p.x - this.track.at(-1)[0], p.z - this.track.at(-1)[1]) > 15) this.track.push([p.x, p.z]);
  }
  think(a9) {
    let best = { e: 1e9, h: 200, t: 60 }; const { H } = this; for (let h = 40; h <= 640; h += 40) for (let tm = 0; tm <= 330; tm += 22) { let x = this.p.x, z = this.p.z, y = a9, t = 0; const y0 = H(12, 8); for (let i = 0; i < 160; i++) { const dt = 5, up = t < tm; y += up ? clamp(h - y, -2.6 * dt, 2.6 * dt) : -2.6 * dt; const w = windAt(y), r = w.dir * Math.PI / 180; x += Math.sin(r) * w.sp * dt; z -= Math.cos(r) * w.sp * dt; t += dt; if (y + y0 <= H(x, z) && t > 25) break; } const e = Math.hypot(x - LAND[0], z - LAND[1]); if (e < best.e) best = { e, h, t: tm }; } return best;
  }
  finish(v, out) { this.done = true; this.fire = this.vent = false; const D = Math.hypot(this.p.x - LAND[0], this.p.z - LAND[1]), m = Math.round(this.time / 60); this.msg.textContent = out ? '飛出地圖範圍了，按「結束飛行」再試一次。' : `${v < 1.6 ? '輕輕落地' : v < 3 ? '落地有點重，乘客要屈膝抓緊' : '下降太快，真實飛行會很危險'}。飛了 ${m} 分鐘、${(this.dist / 1000).toFixed(1)} 公里，離龍田大草坪 ${D < 60 ? '不到 60 公尺，漂亮！' : D < 1000 ? Math.round(D) + ' 公尺' : (D / 1000).toFixed(1) + ' 公里'}`; this.z.stage.on.sfx?.(D < 150 && v < 2 && !out ? 'star' : 'thud'); this.onEnd?.({ v, D }); }
  draw(t) {
    if (this.el.hidden || t - (this._d || 0) < .1) return; this._d = t; const q = this.q, w = Math.hypot(...this.vel); q.a[1].textContent = Math.max(0, Math.round(this.alt)); q.v[1].textContent = (this.vy >= 0 ? '+' : '−') + Math.abs(this.vy).toFixed(1); q.t[1].textContent = Math.round(this.T); q.w[1].textContent = w.toFixed(1); q.f[1].textContent = Math.round(this.fuel); q.t[0].classList.toggle('hot', this.T > 115); this.bAuto.setAttribute('aria-pressed', String(!!this.auto));
    const g = this.map.getContext('2d'), S = 240, R = 1500, m = this.L.mids, k = m.width / 6000, cx = clamp(this.p.x, -1500, 1500), cz = clamp(this.p.z, -1500, 1500); g.drawImage(m, (cx - R + 3000) * k, (cz - R + 3000) * k, 2 * R * k, 2 * R * k, 0, 0, S, S); const X = x => (x - cx + R) / (2 * R) * S, Y = z => (z - cz + R) / (2 * R) * S; g.strokeStyle = '#ffffff'; g.lineWidth = 2.5; g.beginPath(); this.track.forEach(([x, z], i) => i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z))); g.stroke(); g.strokeStyle = '#ffb02e'; g.lineWidth = 4; g.beginPath(); g.arc(X(LAND[0]), Y(LAND[1]), 9, 0, 7); g.stroke(); g.fillStyle = '#e4380f'; g.beginPath(); g.arc(X(this.p.x), Y(this.p.z), 6, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
    const a0 = this.p.y - this.H(12, 8); g.fillStyle = 'rgba(8,28,24,.72)'; g.fillRect(172, 0, 68, 112); g.font = '600 13px sans-serif'; g.textBaseline = 'middle';[600, 400, 200, 50].forEach((a, i) => { const y = 16 + i * 27, d = windAt(a).dir * Math.PI / 180, on = Math.abs(a0 - a) < 110; g.fillStyle = on ? '#ffb02e' : '#e5efec'; g.fillText(a, 178, y); g.save(); g.translate(224, y); g.rotate(d); g.strokeStyle = g.fillStyle; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 9); g.lineTo(0, -9); g.moveTo(-5, -3); g.lineTo(0, -9); g.lineTo(5, -3); g.stroke(); g.restore(); });
  }
}
