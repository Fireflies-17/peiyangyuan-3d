// 郑东图书馆 (约 117 × 158 m, 内院约 72 × 66 m): 东西贯通的架空拱洞、错缝格构的内院、沿轴线的水池与树阵
import { ccw, cw, dist, lerp, inset, rng } from './geo.js';
import { STY, K } from './materials.js';
import { wallRing, prism, band, furnish } from './buildings.js';
import { sign, KAI } from './signs.js';
import { roofPx, edgesOf, onEdge, rectC, along, pierced } from './kit.js';

const H = 22, G = 3.9, LO = 8.9, METAL = '#6b6f70';
// 两处拱洞: y0..y1 净宽, yp 拱顶位置, sn/ss 南北两侧的坡缓程度(照片 04: 西侧拱顶偏南, 北坡缓而南坡陡)
const PASS = { w: { y0: -58.4, y1: -28, yp: -51, sn: 12, ss: 9.5 }, e: { y0: -58, y1: -31.5, yp: -45.4, sn: 9.5, ss: 10.5 } };
const X = { w: -92, wi: -65, ei: 6, e: 24.5 };
const PEAK = 5.2, sigma = (p, y) => y > p.yp ? p.sn : p.ss;
const bell = (p, y, k = 0) => G + PEAK * (1 - .13 * k) * Math.exp(-(((y - p.yp) / sigma(p, y)) ** 2)); // k: 0 外立面 -> 1 内院一侧, 略收低
const cutAt = (p, z) => { if (z >= G + PEAK) return null; if (z <= G + .02) return [p.yp - 26, p.yp + 26]; const t = Math.sqrt(Math.log(PEAK / (z - G))); return [p.yp - p.ss * t, p.yp + p.sn * t]; };
const soffit = (x, y) => x < -31 ? bell(PASS.w, y, (x - X.w) / (X.wi - X.w)) : bell(PASS.e, y, (X.e - x) / (X.e - X.ei));

/** 步行时可从东西拱洞穿过图书馆 */
export const libraryOpen = (x, y) => (x < -60 && x > -93 && y > PASS.w.y0 + .5 && y < PASS.w.y1 - .5) || (x > 2 && x < 26 && y > PASS.e.y0 + .5 && y < PASS.e.y1 - .5);

/** 首层墙: 顶边贴合拱底曲面 */
function baseWall(B, p, q, style, seed = 3) {
  const L = dist(p, q), n = Math.max(1, Math.ceil(L / 1.3)); B.wall.color('#ffffff').kind(STY[style], L, 9, seed);
  for (let i = 0; i < n; i++) { const a = onEdge(p, q, i / n), c = onEdge(p, q, (i + 1) / n), u = L * i / n, v = L * (i + 1) / n, za = soffit(...a) + .04, zc = soffit(...c) + .04; B.wall.quad([...a, 0], [...c, 0], [...c, zc], [...a, za], [[u, 0], [v, 0], [v, zc], [u, za]]); }
}

export function library(B, b) {
  const outer = ccw(b.p[0][0]), hole = cw(b.p[0][1].filter(p => Math.abs(p[0] + 31) > 5)); // 内院轮廓略去门楼处的凹口, 门楼另建
  const base = inset(outer, 2.6), court = inset(hole, .9), skin = inset(outer, .55);
  B.plain.color('#5d5f5e'); // 首层顶棚: 拱洞范围另做曲面
  const sq = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], W = PASS.w, E = PASS.e;
  for (const r of [sq(-91.7, 24.3, -4, 50.4), sq(-91.7, 24.3, -108.4, -77), sq(-91.7, X.wi, W.yp + 26, -4), sq(X.ei, 24.3, E.yp + 26, -4)]) B.plain.poly([r], G, true);
  groundFloor(B); vaults(B);
  facades(B, skin); courtyardWalls(B, hole, court); roof(B, outer, hole);
  gatehouse(B); return courtyard(B);
}

function groundFloor(B) {
  const xw = -89.4, xe = 21.9, yn = 47.9, ys = -105.9, a = X.wi - .9, c = X.ei + .9, n = -10.1, s = -77.9, { w, e } = PASS;
  for (const [p, q] of [[[xw, w.y1], [a, w.y1]], [[a, w.y1], [a, n]], [[a, n], [c, n]], [[c, n], [c, e.y1]], [[c, e.y1], [xe, e.y1]], [[xe, e.y1], [xe, yn]], [[xe, yn], [xw, yn]], [[xw, yn], [xw, w.y1]],
    [[xw, ys], [xe, ys]], [[xe, ys], [xe, e.y0]], [[xe, e.y0], [c, e.y0]], [[c, e.y0], [c, s]], [[c, s], [a, s]], [[a, s], [a, w.y0 - 11]], [[xw, w.y0 - 14], [xw, ys]]]) baseWall(B, p, q, 'glass');
  // 西侧拱洞南缘的砖砌体块, 中间留一道凹进的门洞
  baseWall(B, [a + 1.6, w.y0 - 11], [a + 1.6, w.y0], 'blankbrick', 5); baseWall(B, [a, w.y0 - 11], [a + 1.6, w.y0 - 11], 'blankbrick', 5);
  baseWall(B, [a + 1.6, w.y0], [-74.5, w.y0], 'blankbrick', 6); baseWall(B, [-74.5, w.y0], [-74.5, w.y0 - 4.2], 'blankbrick', 7); baseWall(B, [-79.5, w.y0 - 4.2], [-79.5, w.y0], 'blankbrick', 7);
  pierced(B, [-74.5, w.y0 - 4.2], [-79.5, w.y0 - 4.2], 0, 8.2, 'blankbrick', [{ a: 1, b: 4, z0: 0, z1: 3, glow: .9, mu: 1.5 }]);
  baseWall(B, [-79.5, w.y0], [-91, w.y0], 'blankbrick', 8); baseWall(B, [-91, w.y0], [-91, w.y0 - 10], 'blankbrick', 9); baseWall(B, [-91, w.y0 - 10], [xw, w.y0 - 10], 'blankbrick', 9); B.plain.color('#262423'); B.plain.quad([xw + .6, w.y0 - 10, 0], [xw + .6, w.y0 - 14, 0], [xw + .6, w.y0 - 14, 4.4], [xw + .6, w.y0 - 10, 4.4]);
  // 首层柱列, 避开洞口
  for (const [p, q] of edgesOf([[-91.2, -107.7], [23.7, -107.7], [23.7, 49.7], [-91.2, 49.7]])) { const m = Math.round(dist(p, q) / 9); for (let i = 0; i < m; i++) { const x = lerp(p[0], q[0], i / m), y = lerp(p[1], q[1], i / m), t = x < -90 ? w : x > 23 ? e : null; if (t && y > t.y0 - 12 && y < t.y1 + 3) continue; B.plain.color('#a39c90'); B.plain.cyl(x, y, 0, G, .42, .42, 12, false); } }
}

/** 拱底: 深灰金属板曲面, 外缘略翘出立面, 内院一侧收成浅色拱口 */
function vaults(B) {
  for (const [p, x0, x1, o] of [[PASS.w, X.w + .2, X.wi, -1], [PASS.e, X.e - .2, X.ei, 1]]) {
    const lip = (y) => 1.5 * Math.min(1, Math.exp(-(((y - p.yp) / 15) ** 4))), f = (s, t) => { const y = p.yp - 26 + 52 * s, a = x0 + o * lip(y), x = lerp(a, x1, t); return [x, y, bell(p, y, t) - .1 * (1 - t)]; };
    B.wall.color('#767b7d').kind(STY.panel, 52, 26, 3); B.wall.surf(f, 60, 6, o > 0, (s, t) => [52 * s, 26 * t]);
    const edge = (s, t) => { const q = f(s, 0); return [q[0], q[1], q[2] + .5 * t]; }, top = (s, t) => { const q = f(s, 0); return [lerp(q[0], x0 - o * .4, t), q[1], q[2] + .5]; };
    B.plain.color('#84898a'); B.plain.surf(edge, 60, 1, o < 0); B.plain.surf(top, 60, 1, o < 0);
    // 内院一侧浅色拱口
    const yi = (s) => p.yp - 21 + 42 * s, xi = x1 - o * .25; B.plain.color('#c6c1b5'); B.plain.surf((s, t) => { const y = yi(s); return [xi, y, bell(p, y, 1) + .75 * t]; }, 44, 1, o > 0); B.plain.surf((s, t) => { const y = yi(s); return [lerp(xi, x1 + o * 1.4, t), y, bell(p, y, 1) - .05]; }, 44, 1, o < 0);
    // 洞内地面与灯带
    B.surf.color('#9c928a').kind(K.plaza); B.surf.poly([ccw([[x0 + o * 13, p.y0 - 3], [x1, p.y0], [x1, p.y1], [x0 + o * 13, p.y1 + 3]])], .06);
    B.surf.kind(K.stone); for (const y of [-52.2, -47.6, -38.9]) B.surf.poly([ccw([[x0 + o * 13, y], [x1, y], [x1, y + .5], [x0 + o * 13, y + .5]])], .075);
    B.glow.color('#ffe2b0'); for (let i = 0; i < 4; i++) for (const y of [p.y0 + 5, p.y1 - 6]) { const x = lerp(x0, x1, (i + .7) / 4.4); B.glow.box(x, y, soffit(x, y) - .16, soffit(x, y) - .1, .5, .5, 0, true); }
  }
}

/** 外立面: 层层横向金属带夹玻璃带, 每层一高一低两道窗; 东西立面下缘随拱洞抬起 */
function facades(B, skin) {
  for (const [z, h, out] of [[21.15, .85, .6], [19.5, .85, .45], [18.05, 1.1, .6], [16.8, .65, .4], [14.85, .6, .45], [13.75, 1.05, .6], [12.5, .6, .4], [10.4, .55, .45], [9.3, .95, .6]]) band(B, skin, z, h, out, METAL);
  for (const [p, q] of edgesOf(skin)) {
    const L = dist(p, q), P = p[0] > 20 && q[0] > 20 ? PASS.e : p[0] < -88 && q[0] < -88 ? PASS.w : null, south = p[1] < -100 && q[1] < -100, sAt = (c) => P ? (c - p[1]) / (q[1] - p[1]) : (c - p[0]) / (q[0] - p[0]);
    const pane = (s0, s1, z0, z1) => { const a = onEdge(p, q, s0), c = onEdge(p, q, s1); B.glass.color('#ffffff').kind(.42, 2.6, 40, 5); B.glass.quad([...a, z0], [...c, z0], [...c, z1], [...a, z1]); };
    pane(0, 1, LO, H - .3); const [g0, g1] = south ? [sAt(-44), sAt(-6)] : [2, 2];
    if (south) { pane(0, g0, G, LO); pane(g1, 1, G, LO); }
    else if (P) { const n = 110; for (let i = 0; i < n; i++) { const a = onEdge(p, q, i / n), c = onEdge(p, q, (i + 1) / n), za = Math.min(LO, bell(P, a[1])), zc = Math.min(LO, bell(P, c[1])); if (za > LO - .01 && zc > LO - .01) continue; B.glass.color('#ffffff').kind(.42, 2.6, 40, 5); B.glass.quad([...a, za], [...c, zc], [...c, LO], [...a, LO]); } }
    else pane(0, 1, G, LO);
    for (const [z, h, out] of [[8.05, .5, .4], [5.9, .45, .45], [4.65, 1.15, .6], [3.9, .6, .4]]) {
      const e = out / L, seg = (a, c) => { if (c > a) B.plain.color(METAL).beam([...onEdge(p, q, a, out / 2), z], [...onEdge(p, q, c, out / 2), z], out, h); };
      if (south) { seg(-e, z < 4.6 ? 1 + e : g0); if (z >= 4.6) seg(g1, 1 + e); }
      else if (P) { const [u, v] = cutAt(P, z + .1).map(sAt).sort((a, c) => a - c); seg(-e, u); seg(v, 1 + e); }
      else seg(-e, 1 + e);
    }
    if (south) { // 南侧两层高凹廊, 内有斜撑桁架
      const D = -4.2, a = onEdge(p, q, g0), c = onEdge(p, q, g1), a2 = onEdge(p, q, g0, D), c2 = onEdge(p, q, g1, D); B.glass.color('#ffffff').kind(.6, 2.6, 4); B.glass.quad([...a2, 4.5], [...c2, 4.5], [...c2, LO], [...a2, LO]); B.plain.color('#55585a'); B.plain.quad([...a, 4.5], [...c, 4.5], [...c2, 4.5], [...a2, 4.5]); B.plain.quad([...a2, LO], [...c2, LO], [...c, LO], [...a, LO]); B.plain.quad([...a, 4.5], [...a2, 4.5], [...a2, LO], [...a, LO]); B.plain.quad([...c2, 4.5], [...c, 4.5], [...c, LO], [...c2, LO]);
      for (let i = 0; i < 8; i++) { const s = lerp(g0 + .1, g1, i / 8), t = lerp(g0 + .1, g1, (i + 1) / 8), up = i % 2; B.plain.color('#cfd1cd'); B.plain.beam([...onEdge(p, q, s, -1.6), up ? 8.6 : 4.6], [...onEdge(p, q, t, -1.6), up ? 4.6 : 8.6], .22, .25); }
    }
  }
}

/** 内院立面: 四层格构, 竖梃疏密相间并逐层错位; 顶层最高 */
function courtyardWalls(B, hole, court) {
  const LV = [4.3, 8.6, 12.6, 16.6, H - .5], COL = '#b3ada0', R = rng(26);
  hole.forEach((p, i) => {
    const q = hole[(i + 1) % hole.length], a = court[i], c = court[(i + 1) % court.length]; if (dist(p, q) < 3) return;
    const ew = Math.abs(p[0] - q[0]) < 2, P = ew ? (p[0] < -31 ? PASS.w : PASS.e) : null, low = (y) => P ? bell(P, y, 1) + .5 : G, S = along(p, q), L = S.L, back = along(a, c), n = ew ? 48 : 1;
    B.glass.color('#ffffff').kind(.62, 1.3, 2.1);
    for (let k = 0; k < n; k++) { const s0 = back.L * k / n, s1 = back.L * (k + 1) / n, A = back(s0, 0), C = back(s1, 0); B.glass.quad([A[0], A[1], low(A[1]) - .4], [C[0], C[1], low(C[1]) - .4], [C[0], C[1], H - .5], [A[0], A[1], H - .5], [[s0, 0], [s1, 0], [s1, H], [s0, H]]); }
    for (let f = 0; f < 4; f++) {
      let s = .12; const z1 = LV[f + 1]; let guard = 0;
      while (s < L && guard++ < 200) { const m = S(s, 0, -.42), z0 = Math.max(LV[f], P ? low(m[1]) : 0); if (z1 - z0 > .3) { B.plain.color(COL); B.plain.box(m[0], m[1], z0, z1, .17, .84, S.a); } s += [1.28, 1.28, 2.56, 1.92, 2.56][Math.floor(R() * 5)]; }
    }
    for (const z of [...LV.slice(0, 4), H - .55]) {
      const span = (s0, s1) => { const A = S(s0, z, -.45), C = S(s1, z, -.45); B.plain.color(COL); B.plain.beam(A, C, .98, z > 20 ? .55 : .34); }, cut = P && z < G + PEAK * .87 + .5 ? cutAt({ ...P }, G + (z - .5 - G) / .87) : null;
      if (cut) { const t = cut.map(y => (y - p[1]) / (q[1] - p[1]) * L).sort((m, v) => m - v); if (t[0] > .5) span(0, t[0]); if (t[1] < L - .5) span(t[1], L); } else span(0, L);
    }
  });
}

function roof(B, outer, hole) {
  const S = (pts) => roofPx('lib', pts, H), cuts = [
    S([[1128, 452], [1165, 452], [1165, 498], [1128, 498]]), S([[1222, 452], [1258, 452], [1258, 498], [1222, 498]]),
    S([[1100, 850], [1150, 850], [1150, 878], [1100, 878]]), S([[1243, 850], [1285, 850], [1285, 878], [1243, 878]]),
    S([[1030, 806], [1055, 806], [1055, 828], [1030, 828]]), S([[1332, 830], [1353, 830], [1353, 850], [1332, 850]])];
  const rOut = inset(outer, .4), rIn = inset(hole, .4);
  B.surf.color('#ffffff').kind(K.roofPale); B.surf.poly([rOut, rIn, ...cuts], H - .5);
  for (const c of cuts) { wallRing(B, cw(c), 6, H - .5, 'glass', 9); B.surf.kind(K.gravel); B.surf.poly([c], 6.05); band(B, ccw(c), H - .5, .45, .3, '#cfc7b8'); }
  for (const r of [outer, hole]) band(B, r, H - .2, .3, .1, '#cfc7b8');
  // 天窗: 北侧通长玻璃带、南北中庭、西侧方形天窗(影像)
  const sky = (r, k) => { r = ccw(r); B.plain.color('#8b8b88'); edgesOf(r).forEach(([p, c]) => B.plain.quad([...p, H - .5], [...c, H - .5], [...c, H + .7], [...p, H + .7])); const m = (i, j) => [(r[i][0] + r[j][0]) / 2, (r[i][1] + r[j][1]) / 2, H + (k ? 1.7 : 1.3)], a = m(0, 3), c = m(1, 2), Z = (p) => [...p, H + .7]; B.glass.color('#ffffff').kind(.55, 1.5, 1.5); B.glass.quad(Z(r[0]), Z(r[1]), c, a); B.glass.quad(Z(r[2]), Z(r[3]), a, c); B.glass.tri(Z(r[1]), Z(r[2]), c); B.glass.tri(Z(r[3]), Z(r[0]), a); };
  sky(S([[1065, 500], [1318, 500], [1318, 527], [1065, 527]]), 1); sky(S([[1167, 450], [1220, 450], [1220, 494], [1167, 494]]), 0); sky(S([[1182, 850], [1235, 850], [1235, 888], [1182, 888]]), 0); sky(rectC(-80.2, -40.8, 11, 11.4), 0);
  // 检修步道与风管
  const at = (x, y) => [x + .42 * H, y + .14 * H]; B.plain.color('#8f8578'); for (const [x0, y0, x1, y1] of [[-73, -3, -73, 6], [-68, -3, -68, 6], [-68, 6, -60, 6], [-15, -5, -15, 6], [-24, 6, -15, 6], [-10, -5, -10, 8], [-85.6, -97, -85.6, -87], [9.4, -80, 9.4, -70], [11.5, -29, 11.5, -22]]) B.plain.beam([...at(x0, y0), H - .3], [...at(x1, y1), H - .3], .9, .7);
  furnish(B, [rOut, rIn, ...cuts], H - .5, 'none', 77);
}

/** 内院门楼: 八字形入口, 钢梁门额 */
function gatehouse(B) {
  const X = -31.05, Y = -20.2, W = 5.2, y0 = Y - 4.6, zl = 7.9, zt = 14.3, box = [[X - W, y0], [X + W, y0], [X + W, Y + 9.4], [X - W, Y + 9.4]];
  prism(B, [box], zl, zt, 'blankbrick', { ph: .5, cornice: false, trim: '#7d5a4c' }); B.plain.color('#3a3634'); B.plain.poly([box], zl, true); B.glass.color('#ffffff').kind(.5, 1.4, 1.4); B.glass.box(X, Y + 2, zt - .4, zt + .15, 5, 6, 0);
  for (const s of [-1, 1]) { const r = ccw([[X + s * W, y0], [X + s * 4.1, y0], [X + s * 2.75, y0 + 2.6], [X + s * 2.75, Y + 4.5], [X + s * W, Y + 4.5]]); wallRing(B, r, .4, zl, 'blankbrick', 7); band(B, r, .4, .5, .06, '#a7a49b'); }
  wallRing(B, [[X - W, Y + 4.5], [X + W, Y + 4.5], [X + W, Y + 9.4], [X - W, Y + 9.4]], 0, zl, 'blankbrick', 8); B.glass.color('#ffffff').kind(1, 1.4, 2.6); B.glass.quad([X - 2.7, Y + 4.4, .5], [X + 2.7, Y + 4.4, .5], [X + 2.7, Y + 4.4, 5.6], [X - 2.7, Y + 4.4, 5.6]);
  B.plain.color('#a3a8a8'); B.plain.box(X, y0 - .08, 7.75, 9.25, 9.5, .3, 0, true); B.plain.color('#6d7272'); B.plain.box(X, y0 - .16, 9.2, 9.32, 9.6, .3, 0, true); B.plain.box(X, y0 - .16, 7.68, 7.8, 9.6, .3, 0, true);
  B.plain.color('#54372e'); B.plain.box(X, y0 - .01, 12.75, 12.85, 10.3, .06, 0); B.plain.box(X, y0 - .02, 12.85, 14, 2.3, .06, 0);
  sign('圖書館', [X, y0 - .26, 8.5], [1, 0], .92, { color: '#26292a', font: KAI, gap: 1.5 }); sign('TIANJIN UNIVERSITY LIBRARY', [X, y0 - .06, 10.05], [1, 0], .4, { color: '#2a211d', gap: .22 });
  for (let i = 0; i < 4; i++) { B.plain.color('#8f8a82'); B.plain.box(X, Y - 6.2 - i * .5, 0, .5 - i * .12, 16 + i * 2, 3.4 + i, 0); } B.plain.color('#97928a'); B.plain.box(X, Y, 0, .48, 10, 9.4, 0);
}

/** 内院: 轴线长水池、砖铺与浅色条石、法桐树阵、木平台与圆形砖座 */
function courtyard(B) {
  const pools = [], trees = [], R = rng(12), T = (x, y, s = .82) => trees.push([x + (R() - .5) * .3, y + (R() - .5) * .3, 2, s * (.94 + R() * .14)]);
  B.surf.color('#ffffff').kind(K.brickpave); B.surf.color('#9c928a').kind(K.plaza); B.surf.poly([[[-65, -77], [6, -77], [6, -11], [-65, -11]]], .03);
  const strip = (x0, x1, y0, y1, k = K.stone, z = .06) => { B.surf.color('#ffffff').kind(k); B.surf.poly([[[x0, y0], [x1, y0], [x1, y1], [x0, y1]]], z); };
  for (const y of [-58.6, -52.4, -36.4]) strip(-65, 6, y, y + .45); for (let x = -63; x < 5; x += 4.6) { strip(x, x + .7, -58.2, -52.4); if (Math.abs(x + 31) > 8) strip(x, x + .45, -36, -13); } strip(-34, -28, -36.4, -26, K.plaza, .055);
  for (const [x0, x1] of [[-60, -33.6], [-28.4, 3.4]]) { // 中部留横道
    pools.push([[x0, -47], [x1, -47], [x1, -40], [x0, -40]]); const c = B.plain.color('#8d8980'); for (const [a, q] of edgesOf([[x0, -47], [x1, -47], [x1, -40], [x0, -40]])) c.beam([...a, .03], [...q, .03], .5, .14);
  }
  const pit = (x, y) => { B.plain.color('#26221f'); B.plain.quad([x - .9, y - .9, .085], [x + .9, y - .9, .085], [x + .9, y + .9, .085], [x - .9, y + .9, .085]); };
  for (let x = -57; x < 5; x += 6.6) if (Math.abs(x + 31) > 3) for (const y of [-49.6, -37.6]) { pit(x, y); T(x, y, .74); }
  for (let x = -61; x < 5; x += 5.4) for (let y = -31.5; y < -13; y += 5.4) if (Math.abs(x + 31) > 9.5) { pit(x, y); T(x, y, .74); }
  for (let x = -62; x < 5; x += 4.4) T(x, -60.2, .74); // 铺地南缘的密植行道
  strip(-60, -6, -70, -62.2, K.deck, .16); B.plain.color('#5b4a3d'); for (const [a, q] of edgesOf([[-60, -70], [-6, -70], [-6, -62.2], [-60, -62.2]])) B.plain.quad([...a, .03], [...q, .03], [...q, .16], [...a, .16]);
  for (let x = -55; x < -8; x += 7.8) { B.plain.color('#26221f'); B.plain.disc(x, -66, .18, 1.1, 18); T(x, -66, .7); }
  { const c = [.2, -65.6], P = 36; for (let i = 0; i < P; i++) { const a = i / P * 6.283, d = (i + 1) / P * 6.283, w = (r0, r1, z) => { const p = (t, r) => [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r]; B.wall.quad([...p(a, r1), 0], [...p(d, r1), 0], [...p(d, r1), z], [...p(a, r1), z]); B.wall.quad([...p(d, r0), 0], [...p(a, r0), 0], [...p(a, r0), z], [...p(d, r0), z]); B.plain.quad([...p(a, r0), z], [...p(a, r1), z], [...p(d, r1), z], [...p(d, r0), z]); }; if (a > .9 && a < 1.7) continue; B.wall.color('#ffffff').kind(STY.blankbrick, 30, 1, 3); B.plain.color('#8b6455'); w(4.1, 4.6, .95); w(3.5, 4.1, .45); } B.surf.color('#ffffff').kind(K.deck); B.surf.poly([Array.from({ length: 30 }, (_, i) => [c[0] + Math.cos(i / 30 * 6.283) * 3.5, c[1] + Math.sin(i / 30 * 6.283) * 3.5])], .12); T(...c, .8); }
  strip(-64, 5, -75.6, -72.4, K.grass, .07);
  return { pools, trees, clear: [[[-65, -77], [6, -77], [6, -11], [-65, -11]], [[24, -62], [40, -62], [40, -29], [24, -29]], [[-107, -62], [-92, -62], [-92, -25], [-107, -25]]] };
}
