// 地标建筑共用的小工具: 描点换算、墙面定位、带洞口的墙、金属坡屋面、栏杆与台阶
import { px, ccw, dist, lerp } from './geo.js';
import { STY, K } from './materials.js';

export const TAU = Math.PI * 2, rad = (d) => d * Math.PI / 180;
export const roofPx = (crop, pts, h) => px(crop, pts).map(([x, y]) => [x + .42 * h, y + .14 * h]);
export const arc = (c, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; });
export const edgesOf = (r) => r.map((p, i) => [p, r[(i + 1) % r.length]]);
export const wallEdge = (B, p, q, z0, z1, style, seed = 1, tint = '#ffffff') => { B.wall.color(tint).kind(STY[style], dist(p, q), z1 - z0, seed % 97 / 7); B.wall.quad([...p, z0], [...q, z0], [...q, z1], [...p, z1]); };
export const onEdge = (p, q, s, d = 0) => { const L = dist(p, q); return [lerp(p[0], q[0], s) + (q[1] - p[1]) / L * d, lerp(p[1], q[1], s) - (q[0] - p[0]) / L * d]; };
export const rectC = (x, y, w, d, a = 0) => { const c = Math.cos(a), s = Math.sin(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + u * w / 2 * c - v * d / 2 * s, y + u * w / 2 * s + v * d / 2 * c]); };
export function shift(p, q, d) { const L = dist(p, q), nx = (q[1] - p[1]) / L, ny = -(q[0] - p[0]) / L; return [[p[0] + nx * d, p[1] + ny * d], [q[0] + nx * d, q[1] + ny * d]]; }
export const ribbon = (p, q, w, z) => { const L = dist(p, q), nx = -(q[1] - p[1]) / L * w / 2, ny = (q[0] - p[0]) / L * w / 2; return [[p[0] - nx, p[1] - ny, z], [q[0] - nx, q[1] - ny, z], [q[0] + nx, q[1] + ny, z], [p[0] + nx, p[1] + ny, z]]; };
export const longest = (r) => edgesOf(r).sort((a, b) => dist(...b) - dist(...a))[0];
export function framed(B, p, q, s0, s1, z0, z1, col = '#dcdad2', t = .32) {
  const a = onEdge(p, q, s0, .06), b = onEdge(p, q, s1, .06), c = onEdge(p, q, s0, .16), d = onEdge(p, q, s1, .16); B.glass.color('#ffffff').kind(.8, 1.6, 3); B.glass.quad([...a, z0], [...b, z0], [...b, z1], [...a, z1]);
  B.plain.color(col); B.plain.beam([...c, z1], [...d, z1], .34, t); if (z0 > .4) B.plain.beam([...c, z0 - t], [...d, z0 - t], .34, t); const ang = Math.atan2(q[1] - p[1], q[0] - p[0]); for (const e of [c, d]) B.plain.box(e[0], e[1], Math.max(0, z0 - t), z1 + t, t, .34, ang);
}
export function ringSlab(B, C, r0, r1, a0, a1, z0, z1, col, n = 48) {
  const P = (a, r, z) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r, z], b = B.plain.color(col);
  for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), c = lerp(a0, a1, (i + 1) / n); b.quad(P(a, r0, z1), P(a, r1, z1), P(c, r1, z1), P(c, r0, z1)); b.quad(P(a, r1, z0), P(c, r1, z0), P(c, r1, z1), P(a, r1, z1)); b.quad(P(c, r0, z0), P(a, r0, z0), P(a, r0, z1), P(c, r0, z1)); if (z0 > .5) b.quad(P(a, r0, z0), P(c, r0, z0), P(c, r1, z0), P(a, r1, z0)); }
}

/** 沿 p->q 以米定位: s 沿墙, z 高, d 外移 */
export const along = (p, q) => { const L = dist(p, q), u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; return Object.assign((s, z, d = 0) => [p[0] + u[0] * s + u[1] * d, p[1] + u[1] * s - u[0] * d, z], { L, u, a: Math.atan2(u[1], u[0]) }); };

/**
 * 带真实洞口的墙, 外侧在 p->q 右手。holes: {a, b, z0, z1, d 深, ...}
 *   a/b 沿墙的米数; back: 'glass' | 'dark' | 'louver' | 'none'; mu/mv 分格; glow 夜间亮度
 *   rev 侧壁色; sill/head 浅色窗台、过梁厚; frame 外凸边框色; ac 空调机
 */
export function pierced(B, p, q, z0, z1, style, holes, { seed = 1, tint = '#ffffff', rev = '#5b372d', lite = '#d8d2c4', depth = .38 } = {}) {
  const W = along(p, q), L = W.L, e = 1e-3; holes = holes.filter(h => h.b - h.a > .05 && h.a > -e && h.b < L + e);
  const uniq = (v) => [...new Set(v.map(x => +x.toFixed(3)))].sort((a, b) => a - b), Z = uniq([z0, z1, ...holes.flatMap(h => [Math.max(z0, h.z0), Math.min(z1, h.z1)])]);
  for (let k = 0; k < Z.length - 1; k++) {
    const a = Z[k], b = Z[k + 1], m = (a + b) / 2, row = holes.filter(h => h.z0 < m && h.z1 > m).sort((x, y) => x.a - y.a); let s = 0;
    const solid = (s0, s1) => { if (s1 - s0 < .01) return; B.wall.color(tint).kind(STY[style], L, z1, seed % 97 / 7); B.wall.quad(W(s0, a), W(s1, a), W(s1, b), W(s0, b), [[s0, a], [s1, a], [s1, b], [s0, b]]); };
    for (const h of row) { solid(s, h.a); s = Math.max(s, h.b); } solid(s, L);
  }
  for (const h of holes) {
    const d = -(h.d ?? depth), a = h.a, b = h.b, y0 = h.z0, y1 = h.z1, T = B.plain.color(h.rev ?? rev);
    T.quad(W(a, y0), W(a, y0, d), W(a, y1, d), W(a, y1)); T.quad(W(b, y0, d), W(b, y0), W(b, y1), W(b, y1, d)); T.quad(W(a, y1, d), W(b, y1, d), W(b, y1), W(a, y1)); if (y0 > z0 + .02) T.quad(W(a, y0), W(b, y0), W(b, y0, d), W(a, y0, d));
    const k = h.back ?? 'glass';
    if (k === 'glass') { B.glass.color(h.gc ?? '#ffffff').kind(h.glow ?? .55, h.mu ?? 1.2, h.mv ?? 1.5, h.lit ?? 0); B.glass.quad(W(a, y0, d), W(b, y0, d), W(b, y1, d), W(a, y1, d)); }
    else if (k === 'dark') B.plain.color('#1d1a19').quad(W(a, y0, d), W(b, y0, d), W(b, y1, d), W(a, y1, d));
    else if (k === 'louver') { B.plain.color('#241d1b').quad(W(a, y0, d), W(b, y0, d), W(b, y1, d), W(a, y1, d)); const n = Math.max(2, Math.round((y1 - y0) / .32)); B.plain.color(h.lc ?? '#6b4034'); for (let i = 0; i < n; i++) { const z = lerp(y0, y1, (i + .5) / n), m = W((a + b) / 2, z, d / 2); B.plain.box(m[0], m[1], z - .07, z + .07, b - a, .22, W.a, true); } }
    const slab = (z, t, o, g = .12) => { const m = W((a + b) / 2, z, (o + d) / 2); B.plain.color(lite); B.plain.box(m[0], m[1], z, z + t, b - a + g * 2, o - d, W.a, true); };
    if (h.sill) slab(y0 - h.sill * .5, h.sill, .14); if (h.head) slab(y1 - h.head * .5, h.head, .1);
    if (h.ac) { const m = W(h.ac > 0 ? b - .62 : a + .62, 0, -.06); B.plain.color('#dcdbd6'); B.plain.box(m[0], m[1], y0 + .1, y0 + .72, .84, .34, W.a); }
    if (h.frame) { const t = h.ft ?? .3, o = h.fo ?? .32; B.plain.color(h.frame); const bar = (s0, s1, w0, w1) => { const m = W((s0 + s1) / 2, 0, o / 2); B.plain.box(m[0], m[1], w0, w1, s1 - s0, o, W.a, true); }; bar(a - t, b + t, y1, y1 + t); if (y0 > z0 + .1) bar(a - t, b + t, y0 - t, y0); bar(a - t, a, y0, y1); bar(b, b + t, y0, y1); }
  }
  return W;
}

/** 单坡金属屋面。q: 檐口两点、脊两点(逆时针), 檐高 z0, 脊高 z1; 同时补出两端三角墙 */
export function shed(B, q, z0, z1, col = '#93a3a5', over = .35) {
  const [a, b, c, d] = q, Z = [z0, z0, z1, z1], up = (z, k = 0) => (p) => [p[0], p[1], z + k];
  const n = along(a, b), oa = n(-over, z0, over), ob = n(n.L + over, z0, over), t = (z1 - z0) / Math.max(.1, dist(a, d)); oa[2] -= t * over; ob[2] -= t * over;
  const m = along(c, d), oc = m(-over, z1), od = m(m.L + over, z1);
  B.surf.color(col).kind(K.metal); B.surf.quad(oa, ob, oc, od);
  const low = (p) => [p[0], p[1], p[2] - .22]; B.plain.color('#5d6467'); for (const [p, r] of [[oa, ob], [ob, oc], [oc, od], [od, oa]]) B.plain.quad(low(p), low(r), r, p); B.plain.color('#6d655b'); B.plain.quad(low(od), low(oc), low(ob), low(oa));
  return { up, Z };
}

/** 直跑台阶: 顶边 p->q (外侧在右手), 自 z 降到 0, 每步深 t; 附侧墙与多道扶手 */
export function flight(B, p, q, z, t = .32, { rails = 0, col = '#c9c6bd', side = '#b7ab98', rise = .16 } = {}) {
  const W = along(p, q), n = Math.round(z / rise), D = n * t;
  for (let i = 0; i < n; i++) { const m = W(W.L / 2, 0, (i + .5) * t); B.plain.color(i % 2 ? col : '#d4d1c8'); B.plain.box(m[0], m[1], 0, z * (n - i) / n, W.L, t + .01, W.a); }
  for (const s of [-.2, W.L + .2]) { const a = W(s, 0, 0), b = W(s, 0, D); B.plain.color(side); const nx = W.u[0] * .2, ny = W.u[1] * .2; for (const k of [-1, 1]) { const v = [[a[0] + nx * k, a[1] + ny * k, 0], [b[0] + nx * k, b[1] + ny * k, 0], [b[0] + nx * k, b[1] + ny * k, .35], [a[0] + nx * k, a[1] + ny * k, z + .35]]; B.plain.quad(...(k > 0 ? v.reverse() : v)); } B.plain.quad([a[0] - nx, a[1] - ny, z + .35], [b[0] - nx, b[1] - ny, .35], [b[0] + nx, b[1] + ny, .35], [a[0] + nx, a[1] + ny, z + .35]); B.plain.quad([b[0] - nx, b[1] - ny, 0], [b[0] + nx, b[1] + ny, 0], [b[0] + nx, b[1] + ny, .35], [b[0] - nx, b[1] - ny, .35]); }
  for (let r = 0; r < rails; r++) { const s = lerp(.3, W.L - .3, rails > 1 ? r / (rails - 1) : .5), a = W(s, z), b = W(s, 0, D); B.metal.color('#7f95a3'); for (const h of [.5, 1]) B.metal.beam([a[0], a[1], z + h], [b[0], b[1], h], .08, .06); for (let i = 0; i <= 6; i++) { const c = W(s, 0, D * i / 6), g = z * (1 - i / 6); B.metal.box(c[0], c[1], g, g + 1.03, .07, .07, W.a); } }
  return D;
}

/** 点支玻璃雨篷: 斜撑钢梁托起玻璃板 */
export function glassCanopy(B, p, q, s0, s1, z, d = 3, { step = 2.4, ties = 0 } = {}) {
  const W = along(p, q), n = Math.max(1, Math.round((s1 - s0) / step)); B.metal.color('#50575b');
  for (let i = 0; i <= n; i++) { const s = lerp(s0 + .3, s1 - .3, i / n); B.metal.beam(W(s, z - .45, .05), W(s, z - .02, d - .2), .1, .16); if (ties) B.metal.beam(W(s, z + ties, .05), W(s, z + .1, d * .7), .07, .07); }
  for (const k of [.3, .62, .94]) B.metal.beam(W(s0 + .1, z - .1 - .32 * (1 - k), d * k), W(s1 - .1, z - .1 - .32 * (1 - k), d * k), .07, .07);
  B.glass.color('#dfeef0').kind(.15, step, 1.5, .8); B.glass.quad(W(s0, z + .05, .1), W(s1, z + .05, .1), W(s1, z + .18, d), W(s0, z + .18, d)); 
}

/** 圆柱列 */
export function colonnade(B, p, q, step, z0, z1, r, d, col = '#dfddd6', skip = null) { const W = along(p, q), n = Math.max(1, Math.round(W.L / step)); for (let i = 0; i <= n; i++) { const s = lerp(r + .2, W.L - r - .2, i / n); if (skip?.(s)) continue; const c = W(s, 0, d); B.plain.color(col); B.plain.cyl(c[0], c[1], z0, z1, r, r, 14, false); } }
