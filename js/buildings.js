// 通用建筑生成: 墙体、女儿墙、檐口、砖肋、雨篷、屋顶设备、光伏板、坡屋顶
import { Buf, rng, ccw, cw, inset, inPoly, distPoly, bbox, dist, lerp, norm } from './geo.js';
import { STY, K } from './materials.js';

export function makeBuckets() {
  return { wall: new Buf(), surf: new Buf(), plain: new Buf(), metal: new Buf(), glass: new Buf(), glow: new Buf() };
}

const TRIM = '#c9bfae', DARK = '#3c3a39';
const ROOFK = { flat: K.roofPale, equip: K.gravel, grey: K.gravel, slate: K.slate, metal: K.metal, tile: K.tile, red: K.roofRed, blue: K.metal, special: K.roofPale };

/** 把环拆成若干"连续墙面": 转角小于 24° 的相邻边合并, 使曲墙上的开窗连续 */
function runs(r) {
  const n = r.length, turn = [];
  for (let i = 0; i < n; i++) {
    const a = r[(i + n - 1) % n], b = r[i], c = r[(i + 1) % n];
    const t = Math.abs(Math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])));
    turn.push(t > 0.42);
  }
  let s = turn.indexOf(true); if (s < 0) s = 0;
  const out = []; let cur = null;
  for (let k = 0; k < n; k++) {
    const i = (s + k) % n;
    if (!cur || turn[i]) { cur = []; out.push(cur); }
    cur.push([r[i], r[(i + 1) % n]]);
  }
  return out;
}

/** 环形墙。ring 需已按"外部在右侧"定向(外环逆时针, 孔顺时针) */
export function wallRing(B, ring, z0, z1, style, seed, tint = '#ffffff') {
  const b = B.wall; b.color(tint);
  for (const run of runs(ring)) {
    const L = run.reduce((s, e) => s + dist(e[0], e[1]), 0);
    let u = 0;
    for (const [p, q] of run) {
      const l = dist(p, q); if (l < 0.02) continue;
      b.kind(STY[style], L, z1 - z0, seed % 97 / 7);
      b.quad([...p, z0], [...q, z0], [...q, z1], [...p, z1], [[u, 0], [u + l, 0], [u + l, z1 - z0], [u, z1 - z0]]);
      u += l;
    }
  }
}

/** 女儿墙内侧 + 压顶, 返回屋面可用环 */
function parapet(B, ring, z1, ph, t = 0.35, col = TRIM) {
  const inn = inset(ring, t); const n = ring.length; const b = B.plain.color(col);
  for (let i = 0; i < n; i++) {
    const a = ring[i], c = ring[(i + 1) % n], a2 = inn[i], c2 = inn[(i + 1) % n];
    if (dist(a, c) < 0.02) continue;
    b.quad([...a, z1], [...c, z1], [...c2, z1], [...a2, z1], null, [0, 0, 1]);
    b.quad([...c2, z1 - ph], [...a2, z1 - ph], [...a2, z1], [...c2, z1]);
  }
  return inn;
}

/** 沿环挑出的水平线脚 */
export function band(B, ring, z, h, out, col = TRIM, bucket = 'plain') {
  const o = inset(ring, -out), n = ring.length, b = B[bucket].color(col);
  for (let i = 0; i < n; i++) {
    const a = ring[i], c = ring[(i + 1) % n], a2 = o[i], c2 = o[(i + 1) % n];
    if (dist(a, c) < 0.05) continue;
    b.quad([...a2, z], [...c2, z], [...c2, z + h], [...a2, z + h]);
    b.quad([...a2, z + h], [...c2, z + h], [...c, z + h], [...a, z + h]);
    b.quad([...a, z], [...c, z], [...c2, z], [...a2, z]);
  }
}

/** 直立棱柱 + 平屋顶 */
export function prism(B, rings, z0, z1, style, o = {}) {
  const { roof = K.roofPale, seed = 1, ph = 1.1, trim = TRIM, cornice = true, tint, roofTint = '#ffffff' } = o;
  const rs = [ccw(rings[0]), ...rings.slice(1).map(cw)];
  rs.forEach((r, i) => wallRing(B, r, z0, z1, style, seed + i * 13, tint));
  const inn = rs.map(r => ph > 0 ? parapet(B, r, z1, ph, 0.35, trim) : r);
  if (cornice) rs.forEach(r => band(B, r, z1 - 0.28, 0.28, 0.14, trim));
  B.surf.color(roofTint).kind(roof); B.surf.poly(inn, z1 - ph);
  return inn;
}

/** 墙面外挂竖向砖肋/遮阳片 */
export function fins(B, p, q, z0, z1, step, w, d, col, bucket = 'plain', skip = 0.6) {
  const L = dist(p, q), n = Math.floor((L - 2 * skip) / step); if (n < 1) return;
  const ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, nx = uy, ny = -ux, ang = Math.atan2(uy, ux), s0 = (L - n * step) / 2;
  const b = B[bucket].color(bucket === 'wall' ? '#ffffff' : col); if (bucket === 'wall') b.kind(STY.blankbrick, 9, z1 - z0 + 2, 3);
  for (let i = 0; i <= n; i++) {
    const s = s0 + i * step;
    b.box(p[0] + ux * s + nx * d / 2, p[1] + uy * s + ny * d / 2, z0, z1, w, d, ang);
  }
}

function entrance(B, p, q, h = 3.6) {
  const L = dist(p, q); if (L < 9) return;
  const ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, nx = uy, ny = -ux, a = Math.atan2(uy, ux), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
  const w = Math.min(7, L * .4);
  B.plain.color('#b8b0a2'); B.plain.box(mx + nx * 1.5, my + ny * 1.5, 0, 0.32, w + 1.6, 3.4, a); B.plain.box(mx + nx * 2.6, my + ny * 2.6, 0, 0.16, w + 2.4, 3.4, a);
  B.metal.color('#4a4b4d'); B.metal.box(mx + nx * 1.6, my + ny * 1.6, h, h + 0.28, w, 3.2, a, true);
  B.plain.color(DARK); for (const s of [-1, 1]) B.plain.box(mx + ux * s * (w / 2 - .3) + nx * 2.9, my + uy * s * (w / 2 - .3) + ny * 2.9, .3, h, .24, .24, a);
  B.glass.color('#ffffff').kind(.8, 1.4, 3.2); B.glass.quad([mx - ux * (w / 2 - .5) + nx * .12, my - uy * (w / 2 - .5) + ny * .12, .32], [mx + ux * (w / 2 - .5) + nx * .12, my + uy * (w / 2 - .5) + ny * .12, .32], [mx + ux * (w / 2 - .5) + nx * .12, my + uy * (w / 2 - .5) + ny * .12, h], [mx - ux * (w / 2 - .5) + nx * .12, my - uy * (w / 2 - .5) + ny * .12, h]);
}

/** 屋顶设备 */
export function furnish(B, rings, z, mode, seed) {
  const R = rng(seed), [x0, y0, x1, y1] = bbox(rings[0]);
  // 主方向: 最长边
  let ang = 0, best = 0; rings[0].forEach((p, i) => { const q = rings[0][(i + 1) % rings[0].length], l = dist(p, q); if (l > best) { best = l; ang = Math.atan2(q[1] - p[1], q[0] - p[0]); } });
  const put = [], ok = (x, y, r) => inPoly(x, y, rings) && distPoly(x, y, rings) > r && !put.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] + r);
  const spot = (r, tries = 26) => { for (let i = 0; i < tries; i++) { const x = lerp(x0, x1, R()), y = lerp(y0, y1, R()); if (ok(x, y, r)) { put.push([x, y, r]); return [x, y]; } } return null; };
  const area = (x1 - x0) * (y1 - y0);
  if (mode !== 'none') { // 楼梯间
    const n = Math.max(1, Math.round(area / 2600));
    for (let i = 0; i < n; i++) { const s = spot(3.6); if (s) { B.wall.color('#ffffff').kind(STY.blankbrick, 9, 3, i); B.wall.box(s[0], s[1], z, z + 3.1, 6, 3.6, ang); B.plain.color(TRIM); B.plain.box(s[0], s[1], z + 3.1, z + 3.35, 6.4, 4, ang); } }
  }
  if (mode === 'solar') {
    const n = Math.round(area / 520);
    for (let i = 0; i < n; i++) {
      const s = spot(4.4, 40); if (!s) continue;
      for (let k = -1; k <= 1; k++) { // 三排南倾光伏
        const cy = s[1] + k * 2.3, a = [s[0] - 4.2, cy - .85, z + .35], b = [s[0] + 4.2, cy - .85, z + .35], c = [s[0] + 4.2, cy + .85, z + 1.15], d = [s[0] - 4.2, cy + .85, z + 1.15];
        B.surf.color('#ffffff').kind(K.solar); B.surf.quad(a, b, c, d);
        B.metal.color('#8a8c8e'); B.metal.quad([...d.slice(0, 2), z], [...c.slice(0, 2), z], c, d); B.metal.quad(b, a, d, c);
      }
    }
  }
  if (mode === 'equip') {
    const n = Math.round(area / 95);
    for (let i = 0; i < n; i++) {
      const s = spot(1.7, 14); if (!s) continue; const t = R();
      if (t < .5) { B.plain.color('#c4c3bd'); B.plain.box(s[0], s[1], z + .3, z + 1.5 + R(), 2.6, 1.5, ang); B.plain.color('#55575a'); B.plain.cyl(s[0], s[1], z + 1.6, z + 2.7, .5, .5, 8); }
      else if (t < .8) { B.metal.color('#a9acae'); B.metal.box(s[0], s[1], z + .4, z + 1.1, 3.1, .8, ang + (R() < .5 ? 0 : Math.PI / 2)); }
      else { B.metal.color('#9da0a2'); B.metal.cyl(s[0], s[1], z, z + 3 + R() * 2, .32, .32, 8); }
    }
  } else {
    const n = Math.min(14, Math.round(area / 260));
    for (let i = 0; i < n; i++) { const s = spot(1.3, 10); if (!s) continue; B.plain.color(R() < .5 ? '#b9b7b0' : '#8f918f'); B.plain.box(s[0], s[1], z, z + .8 + R() * .9, 1.2 + R() * 1.6, 1 + R(), ang); }
  }
  if (mode === 'skylight') { const s = spot(5, 60); if (s) { B.plain.color('#8f918f'); B.plain.box(s[0], s[1], z, z + .9, 12.6, 8.6, ang); B.glass.color('#ffffff').kind(.5, 1.5, 1.5); B.glass.box(s[0], s[1], z + .9, z + 1.25, 12, 8, ang); } }
}

/** 四坡(庑殿式)屋顶: 四边形平面 */
export function hipRoof(B, quad, z, rise, over = 0.9, kind = K.tile) {
  const q = inset(ccw(quad), -over); const L1 = dist(q[0], q[1]), L2 = dist(q[1], q[2]);
  const k = L1 >= L2 ? 0 : 1, a = q[k], b = q[(k + 1) % 4], c = q[(k + 2) % 4], d = q[(k + 3) % 4];
  const Lg = dist(a, b), W = dist(b, c), t = Math.min(.5, W / 2 / Lg);
  const m1 = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], m2 = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2];
  const r1 = [lerp(m1[0], m2[0], t), lerp(m1[1], m2[1], t), z + rise], r2 = [lerp(m2[0], m1[0], t), lerp(m2[1], m1[1], t), z + rise];
  const P = (p) => [p[0], p[1], z], s = Math.hypot(W / 2, rise), S = B.surf.color('#ffffff').kind(kind);
  S.quad(P(a), P(b), r2, r1, [[0, 0], [Lg, 0], [Lg * (1 - t), s], [Lg * t, s]]);
  S.quad(P(c), P(d), r1, r2, [[0, 0], [Lg, 0], [Lg * (1 - t), s], [Lg * t, s]]);
  S.tri(P(b), P(c), r2, null, [0, 0], [W, 0], [W / 2, s]); S.tri(P(d), P(a), r1, null, [0, 0], [W, 0], [W / 2, s]);
  B.plain.color('#8c8579'); B.plain.quad(P(d), P(c), P(b), P(a));
  B.plain.beam([r1[0], r1[1], r1[2] - .1], [r2[0], r2[1], r2[2] - .1], .4, .35);
}

/** 合院四坡顶: 外檐低、近内院处起脊 */
export function hipCourt(B, corners, courtW, courtD, eave, rise, style, seed) {
  const o = ccw(corners), c = [0, 1].map(k => o.reduce((s, p) => s + p[k], 0) / 4);
  const e1 = norm([o[1][0] - o[0][0], o[1][1] - o[0][1]]), e2 = norm([o[3][0] - o[0][0], o[3][1] - o[0][1]]);
  const rect = (w, d) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [c[0] + e1[0] * a * w / 2 + e2[0] * b * d / 2, c[1] + e1[1] * a * w / 2 + e2[1] * b * d / 2]);
  const W = dist(o[0], o[1]), D = dist(o[1], o[2]);
  const out = rect(W, D), eaveR = rect(W + 2, D + 2), ridge = rect(courtW + (W - courtW) * .42, courtD + (D - courtD) * .42), inn = rect(courtW - 1.4, courtD - 1.4), wallIn = rect(courtW, courtD);
  wallRing(B, out, 0, eave, style, seed); wallRing(B, cw(wallIn), 0, eave, style, seed + 5);
  const S = B.surf.color('#ffffff').kind(K.greytile);
  const slope = (A, C, za, zc) => { for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, L = dist(A[i], A[j]), l = dist(C[i], C[j]), h = Math.hypot(Math.abs(D - courtD) / 4, zc - za), off = (L - l) / 2; S.quad([...A[i], za], [...A[j], za], [...C[j], zc], [...C[i], zc], [[0, 0], [L, 0], [L - off, h], [off, h]]); } };
  slope(eaveR, ridge, eave, eave + rise);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; S.quad([...ridge[i], eave + rise], [...ridge[j], eave + rise], [...inn[j], eave + .7], [...inn[i], eave + .7]); B.plain.color('#8b8a85').beam([...ridge[i], eave + rise - .06], [...ridge[j], eave + rise - .06], .45, .32); B.plain.beam([...eaveR[i], eave - .3], [...eaveR[j], eave - .3], .3, .3); B.plain.beam([...eaveR[i], eave - .05], [...ridge[i], eave + rise - .05], .4, .28); }
  B.plain.color('#6d655b'); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; B.plain.quad([...eaveR[j], eave - .02], [...eaveR[i], eave - .02], [...out[i], eave - .02], [...out[j], eave - .02]); }
  return { out, wallIn };
}

const DORMFIN = '#8d4a3a', TEACHFIN = '#7f3e30';

/** 普通建筑(非地标) */
export function genericBuilding(B, b) {
  const seed = (b.id % 9973) + 7, h = b.h;
  for (const rings of b.p) {
    const rs = [ccw(rings[0]), ...rings.slice(1).map(cw)];
    const quad = rs[0].length === 4 && rs.length === 1;
    if (b.rf === 'tile' && b.st === 'resid') {
      residential(B, b, rs, seed); continue;
    }
    if (b.rf === 'tile' || (b.rf === 'slate' && b.h < 6 && quad)) {
      wallRing(B, rs[0], 0, h, b.st, seed);
      if (quad) hipRoof(B, rs[0], h, b.h < 6 ? 1.7 : 3.2, .8, b.rf === 'tile' ? K.tile : K.greytile);
      else { band(B, rs[0], h - .3, .3, .5); wings(B, rs[0], h, 2.6, K.tile); }
      continue;
    }
    if (b.st === 'lab') { labHall(B, b, rs, seed); continue; }
    const low = h < 7;
    const inn = prism(B, rs, 0, h, b.st, { roof: ROOFK[b.rf] ?? K.roofPale, seed, ph: low ? .5 : 1.1, roofTint: b.rf === 'red' ? '#ffffff' : b.rf === 'blue' ? '#4f74c8' : '#ffffff' });
    if (!b.inn) { if (b.a > 300) furnish(B, inn, h - 1.1, 'plain', seed); continue; }
    // 东西向山墙的竖向砖肋 (影像中宿舍与教学楼东立面的显著特征)
    if (b.st === 'dorm' || b.st === 'teach') {
      let done = 0;
      for (const [p, q] of rs[0].map((p, i) => [p, rs[0][(i + 1) % rs[0].length]])) {
        const L = dist(p, q), nx = (q[1] - p[1]) / L;
        if (nx > .85 && L > 12 && done < 4) { fins(B, p, q, 4.1, h - .5, b.st === 'dorm' ? 1.75 : 1.5, .26, .75, b.st === 'dorm' ? DORMFIN : TEACHFIN, 'wall'); done++; }
      }
    }
    const edges = rs[0].map((p, i) => [p, rs[0][(i + 1) % rs[0].length]]).sort((a, c) => dist(...c) - dist(...a));
    if (!low) { entrance(B, ...edges[0]); if (b.a > 1800 && edges[1]) entrance(B, ...edges[1]); }
    if (b.a > 160 && !low) furnish(B, inn, h - 1.1, b.st === 'dorm' ? 'solar' : b.rf === 'equip' ? 'equip' : b.rf === 'grey' ? 'skylight' : 'plain', seed);
  }
}

/** 折线形平面的红瓦坡顶: 沿每条长边做内倾坡面 */
function wings(B, ring, z, rise, kind) {
  const inn = inset(ring, 3.6), out = inset(ring, -.6), n = ring.length, S = B.surf.color('#ffffff').kind(kind);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, L = dist(out[i], out[j]); if (L < .3) continue; S.quad([...out[i], z], [...out[j], z], [...inn[j], z + rise], [...inn[i], z + rise], [[0, 0], [L, 0], [L, 4.6], [0, 4.6]]); }
  B.surf.kind(K.roofRed); B.surf.poly([inn], z + rise);
}

function residential(B, b, rs, seed) {
  const h = b.h, r = rs[0];
  wallRing(B, r, 0, h, 'resid', seed); band(B, r, h - .4, .4, .5, '#e9e0cf'); band(B, r, 8.2, .35, .18, '#e9e0cf');
  if (h > 30) {
    const [x0, y0, x1, y1] = bbox(r), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let a = 0, m = 0;
    r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = dist(p, q); if (l > m) { m = l; a = Math.atan2(q[1] - p[1], q[0] - p[0]); } });
    B.surf.color('#ffffff').kind(K.roofPale); B.surf.poly([r], h);
    const ca = Math.cos(a), sa = Math.sin(a), R = (u, v) => [cx + u * ca - v * sa, cy + u * sa + v * ca];
    for (const s of [-1, 1]) { const q = [R(s * 7 - 5, -5), R(s * 7 + 5, -5), R(s * 7 + 5, 5), R(s * 7 - 5, 5)]; wallRing(B, ccw(q), h, h + 2.4, 'resid', seed); hipRoof(B, q, h + 2.4, 3, .7); }
    // 阳台
    r.forEach((p, i) => { const q = r[(i + 1) % r.length], L = dist(p, q), ny = -(q[0] - p[0]) / L; if (L > 7 && ny < -.5) for (let f = 1; f < b.lv; f++) { const ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, n = Math.floor(L / 6.6); for (let k = 0; k < n; k++) { const s = (k + .5) * L / n, z = 3.4 + (f - 1) * 3.1; B.plain.color('#efe7d8'); B.plain.box(p[0] + ux * s + uy * .7, p[1] + uy * s - ux * .7, z, z + 1.05, 3.4, 1.4, Math.atan2(uy, ux), true); } } });
  } else wings(B, r, h, 3, K.tile);
}

/** 实验厂房: 砖墙 + 高侧窗 + 金属屋面 */
function labHall(B, b, rs, seed) {
  const h = b.h, metal = b.rf === 'metal';
  const inn = prism(B, rs, 0, h, 'lab', { roof: metal ? K.metal : K.gravel, seed, ph: .7 });
  const [x0, y0, x1, y1] = bbox(rs[0]);
  for (let x = x0 + 8; x < x1 - 8; x += 9) for (const y of [lerp(y0, y1, .3), lerp(y0, y1, .7)]) {
    if (!inPoly(x, y, inn) || distPoly(x, y, inn) < 3) continue;
    B.metal.color('#b9bec0'); B.metal.box(x, y, h - .7, h - .1, 1.6, 5, 0); B.glass.color('#ffffff').kind(.4, 1.2, 1.2); B.glass.box(x, y, h - .1, h + .12, 1.4, 4.8, 0);
  }
  const edges = rs[0].map((p, i) => [p, rs[0][(i + 1) % rs[0].length]]);
  for (const [p, q] of edges) { const L = dist(p, q), nx = (q[1] - p[1]) / L; if (nx > .85 && L > 12) fins(B, p, q, 5.6, h - .8, 2.1, .3, .6, TEACHFIN, 'wall'); }
  const E = edges.sort((a, c) => dist(...c) - dist(...a))[0], L = dist(...E), ux = (E[1][0] - E[0][0]) / L, uy = (E[1][1] - E[0][1]) / L;
  for (const t of [.2, .8]) { const x = E[0][0] + ux * L * t + uy * .06, y = E[0][1] + uy * L * t - ux * .06; B.metal.color('#7e8a92'); B.metal.box(x, y, 0, 4.6, 4.4, .2, Math.atan2(uy, ux)); }
}
