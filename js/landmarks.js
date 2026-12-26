// 地标建筑与场地。尺寸依据: OSM 轮廓 + 公开资料中的外形/高度; 未公开的尺寸为估计值。
import { px, ccw, cw, dist, lerp, inset, rng, bbox } from './geo.js';
import { STY, K } from './materials.js';
import { wallRing, prism, band, fins, furnish, hipCourt, hipRoof } from './buildings.js';

const TAU = Math.PI * 2, rad = (d) => d * Math.PI / 180;
/** 屋顶描点 -> 地面位置: 影像倾斜改正 */
const roofPx = (crop, pts, h) => px(crop, pts).map(([x, y]) => [x + .42 * h, y + .14 * h]);
const arc = (c, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; });
const sector = (c, r0, r1, a0, a1, n = 48) => [...arc(c, r1, a0, a1, n), ...arc(c, r0, a1, a0, n)];
const edgesOf = (r) => r.map((p, i) => [p, r[(i + 1) % r.length]]);

// ------------------------------------------------------------------ 郑东图书馆 (约 117 × 158 m, 内院约 72 × 72 m)
export function library(B, b) {
  const H = 22, [outer, hole] = [ccw(b.p[0][0]), cw(b.p[0][1])];
  const G = 4.6; // 首层内退, 上部格栅悬出
  const base = inset(outer, 2.6), baseH = inset(hole, .9);
  wallRing(B, base, 0, G, 'glass', 3); wallRing(B, baseH, 0, H, 'glass', 4);
  wallRing(B, inset(outer, .9), G, H, 'glass', 5);
  B.plain.color('#8d867a'); B.plain.poly([outer], G, true);
  // 真实进深的铝格栅: 竖梃 + 楼层板带
  for (const [ring, z0] of [[outer, G], [hole, .4]]) {
    for (const [p, q] of edgesOf(ring)) { if (dist(p, q) < 3) continue; fins(B, ...shift(p, q, -.95), z0, H - .6, 1.5, .2, .8, '#b4ada0', 'plain', .1); }
    const lv = [G, G + 4.35, G + 8.7, G + 13.05, H - .55];
    for (const z of lv) { const r2 = inset(ring, .95); edgesOf(ring).forEach(([p, q], i) => { const a = r2[i], c = r2[(i + 1) % r2.length]; const P = B.plain.color('#beb7aa'); P.quad([...p, z], [...q, z], [...q, z + .5], [...p, z + .5]); P.quad([...p, z + .5], [...q, z + .5], [...c, z + .5], [...a, z + .5]); P.quad([...a, z], [...c, z], [...q, z], [...p, z]); }); }
  }
  // 首层柱列
  for (const [p, q] of edgesOf(inset(outer, .8))) { const n = Math.round(dist(p, q) / 9); for (let i = 0; i <= n; i++) { B.plain.color('#a39c90'); B.plain.cyl(lerp(p[0], q[0], i / n), lerp(p[1], q[1], i / n), 0, G, .42, .42, 12, false); } }
  // 屋面与天井、玻璃带
  const S = (pts) => roofPx('lib', pts, H), cuts = [
    S([[1128, 452], [1165, 452], [1165, 498], [1128, 498]]), S([[1222, 452], [1258, 452], [1258, 498], [1222, 498]]),
    S([[1100, 850], [1150, 850], [1150, 878], [1100, 878]]), S([[1243, 850], [1285, 850], [1285, 878], [1243, 878]]),
    S([[1030, 806], [1055, 806], [1055, 828], [1030, 828]]), S([[1332, 830], [1353, 830], [1353, 850], [1332, 850]])];
  const rOut = inset(outer, .4), rIn = inset(hole, .4);
  B.surf.color('#ffffff').kind(K.roofPale); B.surf.poly([rOut, rIn, ...cuts], H - .5);
  for (const c of cuts) { wallRing(B, cw(c), 6, H - .5, 'glass', 9); B.surf.kind(K.gravel); B.surf.poly([c], 6.05); band(B, ccw(c), H - .5, .45, .3, '#cfc7b8'); }
  for (const r of [outer, hole]) band(B, r, H - .2, .3, .1, '#cfc7b8');
  for (const [q, k] of [[[[1065, 500], [1318, 500], [1318, 527], [1065, 527]], 1], [[[1167, 450], [1220, 450], [1220, 494], [1167, 494]], 0], [[[1182, 850], [1235, 850], [1235, 888], [1182, 888]], 0]]) {
    const r = ccw(S(q)); B.plain.color('#8b8b88'); edgesOf(r).forEach(([p, c]) => B.plain.quad([...p, H - .5], [...c, H - .5], [...c, H + .7], [...p, H + .7]));
    const m = (i, j) => [(r[i][0] + r[j][0]) / 2, (r[i][1] + r[j][1]) / 2, H + (k ? 1.7 : 1.3)], a = m(0, 3), c = m(1, 2), Z = (p) => [...p, H + .7];
    B.glass.color('#ffffff').kind(.55, 1.5, 1.5); B.glass.quad(Z(r[0]), Z(r[1]), c, a); B.glass.quad(Z(r[2]), Z(r[3]), a, c); B.glass.tri(Z(r[1]), Z(r[2]), c); B.glass.tri(Z(r[3]), Z(r[0]), a);
  }
  furnish(B, [rOut, rIn, ...cuts], H - .5, 'none', 77);
  // 内院: 砖砌门斗、台阶、浅水池
  const X = -31.05, Y = -20.2;
  const box = [[X - 5.2, Y - 4.6], [X + 5.2, Y - 4.6], [X + 5.2, Y + 9], [X - 5.2, Y + 9]];
  prism(B, [box], 0, 9.8, 'blankbrick', { ph: .5, cornice: false });
  B.plain.color('#2c2a29'); B.plain.quad([X - 3.2, Y - 4.66, .5], [X + 3.2, Y - 4.66, .5], [X + 3.2, Y - 4.66, 5.4], [X - 3.2, Y - 4.66, 5.4]);
  B.glass.color('#ffffff').kind(1, 1.6, 2.4); B.glass.quad([X - 2.9, Y - 4.72, .5], [X + 2.9, Y - 4.72, .5], [X + 2.9, Y - 4.72, 4.2], [X - 2.9, Y - 4.72, 4.2]);
  for (let i = 0; i < 4; i++) { B.plain.color('#8f8a82'); B.plain.box(X, Y - 6.2 - i * .5, 0, .5 - i * .12, 16 + i * 2, 3.4 + i, 0); }
  B.surf.color('#ffffff').kind(K.brickpave); B.surf.poly([inset(ccw(hole), 0).map(p => p)], .03);
  B.surf.kind(K.grass); for (const s of [-1, 1]) B.surf.poly([rectC(X + s * 20.5, -28, 21, 13)], .08);
  B.surf.kind(K.plaza); B.surf.poly([rectC(X, -47, 5, 56)], .07);
  return { pool: rectC(X, -66, 46, 13) };
}
const rectC = (x, y, w, d, a = 0) => { const c = Math.cos(a), s = Math.sin(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + u * w / 2 * c - v * d / 2 * s, y + u * w / 2 * s + v * d / 2 * c]); };
/** 沿外法线平移线段 (d<0 向内) */
function shift(p, q, d) { const L = dist(p, q), nx = (q[1] - p[1]) / L, ny = -(q[0] - p[0]) / L; return [[p[0] + nx * d, p[1] + ny * d], [q[0] + nx * d, q[1] + ny * d]]; }

// ------------------------------------------------------------------ 主楼: 环抱圆形广场
export function mainBuilding(B, M) {
  const C = M.c, R1 = M.r, H = 21.5, Ri = 57;
  // 主环 (西侧轴线处架空通廊)
  const gapW = [rad(175.2), rad(184.8)], a0 = rad(12), a1 = rad(318);
  for (const [s, e] of [[a0, gapW[0]], [gapW[1], a1]]) prism(B, [sector(C, Ri, R1, s, e, 64)], 0, H, 'main', { roof: K.slate, seed: 21, trim: '#a59b8c' });
  prism(B, [sector(C, Ri, R1, gapW[0], gapW[1], 6)], 9.6, H, 'main', { roof: K.slate, seed: 23, trim: '#a59b8c' });
  B.plain.color('#6b6259'); B.plain.poly([sector(C, Ri, R1, gapW[0], gapW[1], 6)], 9.6, true);
  // 内侧退台: 两层, 带柱廊
  prism(B, [sector(C, 52.2, Ri, a0 + .05, gapW[0], 64)], 0, 9.4, 'main', { roof: K.plaza, seed: 25, trim: '#cbc1b0' });
  prism(B, [sector(C, 52.2, Ri, gapW[1], a1 - .05, 64)], 0, 9.4, 'main', { roof: K.plaza, seed: 27, trim: '#cbc1b0' });
  const pil = 62; for (let i = 0; i <= pil; i++) { const a = lerp(a0 + .06, a1 - .06, i / pil); if (a > gapW[0] - .02 && a < gapW[1] + .02) continue; B.plain.color('#c6baa8'); B.plain.box(C[0] + Math.cos(a) * 49.2, C[1] + Math.sin(a) * 49.2, 0, 4.7, .5, .9, a); }
  for (const [s, e] of [[a0 + .05, gapW[0]], [gapW[1], a1 - .05]]) { ringSlab(B, C, 48.4, 52.4, s, e, 4.7, 5.15, '#cbc1b0', 64); }
  // 屋顶环形采光带与放射肋
  for (const [s, e] of [[a0 + .03, a1 - .03]]) {
    const n = 74; for (let i = 0; i < n; i++) { const a = lerp(s, e, i / n), c = lerp(s, e, (i + 1) / n), P = (t, r, z) => [C[0] + Math.cos(t) * r, C[1] + Math.sin(t) * r, z]; B.glass.color('#ffffff').kind(.45, 2, 2); B.glass.quad(P(a, 65, H + .3), P(a, 71.5, H + .3), P(c, 71.5, H + .3), P(c, 65, H + .3)); }
    for (let i = 0; i <= n; i++) { const a = lerp(s, e, i / n); B.plain.color('#d6cdbd'); B.plain.beam([C[0] + Math.cos(a) * 63.5, C[1] + Math.sin(a) * 63.5, H - .6], [C[0] + Math.cos(a) * 73, C[1] + Math.sin(a) * 73, H - .6], .28, 1.2); }
  }
  // 外圈构架: 独立弧形砖墙 + 连梁
  const o0 = rad(17), o1 = rad(212), Rw = 86.2;
  for (const [s, e] of [[o0, gapW[0] - .02], [gapW[1] + .02, o1]]) {
    const w = sector(C, Rw, Rw + .7, s, e, 56);
    wallRing(B, ccw(w), 12.4, 16.8, 'blankbrick', 5); B.plain.color('#a59b8c'); B.plain.poly([ccw(w)], 16.8); B.plain.poly([ccw(w)], 12.4, true);
    const n = Math.round((e - s) / rad(3.2)); for (let i = 0; i <= n; i++) { const a = lerp(s, e, i / n), cs = Math.cos(a), sn = Math.sin(a); B.wall.color('#ffffff').kind(STY.blankbrick, 3, 13, i); B.wall.box(C[0] + cs * (Rw + .35), C[1] + sn * (Rw + .35), 0, 12.4, .7, 1.15, a); B.plain.color('#5b4a42'); B.plain.beam([C[0] + cs * R1, C[1] + sn * R1, 15.6], [C[0] + cs * Rw, C[1] + sn * Rw, 15.6], .35, .7); }
  }
  // 东南侧红瓦小体量
  for (const [q, h] of [[[[480, 790], [523, 780], [560, 815], [518, 840]], 8.5], [[[703, 845], [770, 838], [778, 880], [707, 888]], 8.5], [[[800, 806], [838, 782], [862, 826], [806, 856]], 8.5], [[[832, 492], [862, 470], [905, 510], [893, 560], [866, 560]], 8.5]]) prism(B, [roofPx('main', q, h)], 0, h, 'main', { roof: K.roofRed, seed: h * 3, trim: '#a59b8c' });
  // 宣怀广场: 环形铺地与放射草坪
  const S = B.surf.color('#ffffff');
  S.kind(K.stone); S.disc(C[0], C[1], .05, 48.2, 96, 35.6); S.kind(K.plaza); S.disc(C[0], C[1], .06, 35.6, 96, 23);
  const mx = C[0] - 8.5, my = C[1] + 15.5, r0 = 7.6, r2 = 23;
  S.kind(K.grass); S.disc(C[0], C[1], .06, r2, 64); S.kind(K.plaza); S.disc(mx, my, .1, r0, 40);
  for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + .3, t = [C[0] + Math.cos(a) * r2 * .98, C[1] + Math.sin(a) * r2 * .98], d = Math.atan2(t[1] - my, t[0] - mx); const p = [mx + Math.cos(d) * r0 * .9, my + Math.sin(d) * r0 * .9]; strip(S, p, t, 1.1, .1); }
  for (let k = 0; k < 3; k++) ringSlab(B, C, 35.6 + k * .5, 36.1 + k * .5, 0, TAU, 0, .12 + k * .1, '#8f897f', 96);
  // 广场中心竖向构筑物(抽象示意)
  B.plain.color('#d9d2c4'); B.plain.cyl(mx, my, 0, .5, 5.2, 5.2, 40); B.plain.cyl(mx, my, .5, 1, 4.4, 4.4, 40); B.plain.cyl(mx, my, 1, 3.2, 2.6, 2.3, 8);
  B.plain.cyl(mx, my, 3.2, 12.5, 1.45, .95, 8); B.metal.color('#a08a58'); B.metal.cyl(mx, my, 12.5, 13, 1.2, 1.2, 24); B.metal.cyl(mx, my, 13, 14.6, .9, .1, 16);
}
function ringSlab(B, C, r0, r1, a0, a1, z0, z1, col, n = 48) {
  const P = (a, r, z) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r, z], b = B.plain.color(col);
  for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), c = lerp(a0, a1, (i + 1) / n); b.quad(P(a, r0, z1), P(a, r1, z1), P(c, r1, z1), P(c, r0, z1)); b.quad(P(a, r1, z0), P(c, r1, z0), P(c, r1, z1), P(a, r1, z1)); b.quad(P(c, r0, z0), P(a, r0, z0), P(a, r0, z1), P(c, r0, z1)); if (z0 > .5) b.quad(P(a, r0, z0), P(c, r0, z0), P(c, r1, z0), P(a, r1, z0)); }
}
function strip(S, p, q, w, z) { const L = dist(p, q), nx = -(q[1] - p[1]) / L * w / 2, ny = (q[0] - p[0]) / L * w / 2; S.quad([p[0] - nx, p[1] - ny, z], [q[0] - nx, q[1] - ny, z], [q[0] + nx, q[1] + ny, z], [p[0] + nx, p[1] + ny, z]); }

// ------------------------------------------------------------------ 33 楼: 五座合院 + 会堂 + 连接体
export function building33(B) {
  const E = 11.5, court = (q, w, d, s) => hipCourt(B, roofPx('main', q, E), w, d, E, 3.4, 'teach', s);
  court([[370, 860], [510, 908], [462, 1047], [325, 1000]], 18, 18, 31);
  court([[660, 967], [805, 1015], [750, 1177], [605, 1130]], 18, 25, 32);
  court([[290, 1067], [410, 1105], [362, 1247], [243, 1200]], 15, 18, 33);
  court([[450, 1133], [567, 1172], [525, 1292], [410, 1255]], 17, 17, 34);
  court([[580, 1270], [698, 1312], [655, 1430], [538, 1388]], 16, 16, 35);
  const P = (q, h, st, rf, o = {}) => prism(B, [roofPx('main', q, h)], 0, h, st, { roof: rf, seed: h * 7, ...o });
  const hall = P([[572, 830], [668, 850], [642, 940], [625, 1012], [590, 1022], [500, 995], [530, 890]], 17, 'dark', K.slate);
  furnish(B, hall, 15.9, 'equip', 332);
  P([[270, 1228], [442, 1268], [420, 1335], [258, 1283]], 8.2, 'teach', K.slate);
  P([[412, 1050], [470, 1040], [512, 1000], [528, 1010], [500, 1090], [440, 1110], [410, 1090]], 5.2, 'canteen', K.brickpave);
  P([[404, 1108], [448, 1122], [408, 1240], [366, 1246]], 7.6, 'canteen', K.slate);
  P([[584, 1135], [660, 1160], [752, 1180], [735, 1250], [705, 1300], [585, 1262], [598, 1200], [578, 1190]], 5.2, 'canteen', K.brickpave);
  P([[492, 1290], [550, 1300], [540, 1380], [488, 1360]], 7.6, 'teach', K.slate);
  // 会堂前台地台阶
  const [a, b, c] = px('main', [[525, 1040], [600, 1060], [575, 1130]]); const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
  for (let i = 0; i < 9; i++) { const p = [a[0] + v[0] * i / 9, a[1] + v[1] * i / 9]; B.plain.color('#b9b1a4'); B.plain.beam([...p, 0], [p[0] + u[0], p[1] + u[1], 0], 1.2, 1.9 - i * .2); }
}

// ------------------------------------------------------------------ 31 楼: 深色屋面多院落
export function building31(B) {
  const h = 18, S = (q) => roofPx('main', q, h);
  const body = [S([[790, 88], [1110, 192], [1030, 420], [708, 314]]), S([[795, 147], [928, 190], [880, 320], [750, 277]]), S([[958, 200], [1055, 235], [1036, 277], [942, 242]]), S([[935, 267], [1030, 300], [1006, 366], [910, 332]])];
  const inn = prism(B, body, 0, h, 'dark', { roof: K.slate, seed: 311, trim: '#6f7677' }); furnish(B, inn, h - 1.1, 'plain', 312);
  const w = [S([[610, 118], [765, 120], [772, 146], [712, 298], [610, 298]]), S([[683, 165], [722, 165], [722, 228], [683, 228]])];
  furnish(B, prism(B, w, 0, 13.5, 'dark', { roof: K.slate, seed: 313, trim: '#6f7677' }), 12.4, 'plain', 314);
  const lk = roofPx('main', [[782, 345], [832, 360], [808, 412], [774, 402]], 8); prism(B, [lk], 0, 8, 'canteen', { roof: K.roofPale, seed: 315 });
  const e = edgesOf(ccw(body[0])); for (const [p, q] of e) if ((q[1] - p[1]) / dist(p, q) > .7) fins(B, p, q, 4.6, h - .6, 1.5, .28, .8, '#5d2d22');
}

// ------------------------------------------------------------------ 1895 行政服务中心: 对称多院落 + 柱林门廊
export function admin1895(B) {
  const h = 18.5, S = (q, z = h) => roofPx('gym', q, z);
  const L = (q, z, hs = [], o = {}) => prism(B, [S(q, z), ...hs.map(r => S(r, z))], 0, z, 'dark', { roof: K.roofPale, seed: z * 3 + q[0][0], ...o });
  L([[112, 1092], [198, 1092], [198, 1106], [165, 1106], [165, 1178], [58, 1178], [58, 1126], [112, 1126]], h); // 西北翼
  L([[404, 1092], [298, 1092], [298, 1106], [280, 1178], [385, 1178], [385, 1126], [404, 1126]].reverse(), h);
  L([[58, 1178], [385, 1178], [385, 1305], [58, 1305]], h, [[[68, 1184], [130, 1184], [130, 1252], [68, 1252]], [[312, 1184], [375, 1184], [375, 1252], [312, 1252]], [[202, 1182], [270, 1182], [270, 1214], [202, 1214]]], { roof: K.gravel }); // 主体
  L([[68, 1305], [115, 1305], [115, 1346], [68, 1346]], 14.5); L([[330, 1305], [402, 1305], [402, 1346], [330, 1346]], 14.5);
  L([[200, 1252], [236, 1252], [236, 1300], [200, 1300]], h + 3);
  const [a, , c] = S([[143, 1228], [298, 1228], [298, 1243]]); B.plain.color('#8b8b88'); B.plain.box((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, h - 1.1, h - .2, c[0] - a[0], 5.6, 0); B.glass.color('#ffffff').kind(.5, 1.6, 1.6); B.glass.box((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, h - .2, h + .5, c[0] - a[0] - .8, 4.8, 0);
  // 南侧柱林
  const [p, q] = S([[118, 1346], [328, 1306]], 16), x0 = p[0], x1 = q[0], y0 = p[1] - .5, y1 = q[1];
  for (let i = 0; i <= 14; i++) for (let j = 0; j < 3; j++) { const x = lerp(x0 + 1, x1 - 1, i / 14); if (Math.abs(x - (x0 + x1) / 2) < 4 && j === 0) continue; B.wall.color('#ffffff').kind(STY.blankbrick, 4, 15, i); B.wall.box(x, lerp(y0 + 1, y1 - 3, j / 2), .6, 15, 1, 1, 0); }
  B.plain.color('#8c8377'); for (let i = 0; i <= 14; i++) B.plain.beam([lerp(x0 + 1, x1 - 1, i / 14), y0, 15], [lerp(x0 + 1, x1 - 1, i / 14), y1, 15], .7, 1.1); for (let j = 0; j < 4; j++) B.plain.beam([x0, lerp(y0 + 1, y1 - 1, j / 3), 15], [x1, lerp(y0 + 1, y1 - 1, j / 3), 15], .7, 1.1);
  for (let i = 0; i < 4; i++) { B.plain.color('#a79f92'); B.plain.box((x0 + x1) / 2, y0 - .5 - i * .45 + 4, 0, .6 - i * .15, x1 - x0 + 2 + i, 11 + i * .9, 0); }
}

// ------------------------------------------------------------------ 大通学生中心: 三个体块由曲线底面串联
export function studentCenter(B) {
  const S = (q, h) => roofPx('sc', q, h);
  // 东块: 红砖规则窗洞, 方形天井
  const e = S([[685, 420], [755, 375], [946, 373], [948, 512], [934, 526], [738, 526]], 14.5);
  furnish(B, prism(B, [e, S([[826, 417], [900, 417], [900, 467], [826, 467]], 14.5), S([[712, 455], [770, 418], [770, 498], [738, 498]], 14.5)], 0, 14.5, 'teach', { seed: 401 }), 13.4, 'plain', 402);
  // 中块: 反射性外墙, 红色屋面, 底层架空玻璃
  const h = 17.5, m = ccw(S([[645, 373], [738, 505], [562, 637], [470, 493]], h)), mi = inset(m, 3);
  wallRing(B, mi, 0, 5.4, 'glass', 41); B.plain.color('#d8d5cc'); B.plain.poly([m], 5.4, true);
  prism(B, [m], 5.4, h, 'mirror', { roof: K.roofRed, seed: 403, trim: '#b7bbbb' });
  for (const p of inset(m, 1.2)) { B.plain.color('#cfcac0'); B.plain.cyl(p[0], p[1], 0, 5.4, .5, .5, 12, false); }
  // 西块: 临湖通透玻璃
  const w = ccw(S([[298, 452], [360, 456], [398, 448], [436, 462], [470, 495], [528, 588], [440, 606], [368, 600], [284, 586]], 14));
  wallRing(B, w, 0, 14, 'glass', 44); fins(B, ...longest(w), .3, 13.4, 1.8, .16, .7, '#d2cdc2');
  const inn = inset(w, .4); B.surf.color('#ffffff').kind(K.roofPale); B.surf.poly([inn], 13.6); band(B, w, 13.5, .6, .5, '#d2cdc2'); band(B, w, 4.6, .4, 1.4, '#d2cdc2'); band(B, w, 9, .35, .3, '#d2cdc2');
  prism(B, [S([[300, 490], [381, 502], [370, 590], [284, 578]], 17)], 13.6, 17, 'mirror', { roof: K.roofRed, seed: 405, trim: '#b7bbbb' });
  // 南侧曲线雨棚
  const A = S([[440, 606], [562, 640]], 0), D = S([[738, 526], [950, 540]], 0);
  const path = [A[0], A[1], D[0], D[1]], n = 60, cr = (t) => { const k = t * 3, i = Math.min(2, Math.floor(k)), f = k - i, P = [path[Math.max(0, i - 1)], path[i], path[i + 1], path[Math.min(3, i + 2)]]; return [0, 1].map(d => .5 * (2 * P[1][d] + (P[2][d] - P[0][d]) * f + (2 * P[0][d] - 5 * P[1][d] + 4 * P[2][d] - P[3][d]) * f * f + (3 * P[1][d] - P[0][d] - 3 * P[2][d] + P[3][d]) * f ** 3)); };
  for (const [flip, dz] of [[false, .35], [true, 0]]) { B.plain.color('#e4e0d6'); B.plain.surf((s, t) => { const p = cr(s), q = cr(Math.min(1, s + .01)), r = cr(Math.max(0, s - .01)), l = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1, nx = (q[1] - r[1]) / l, ny = -(q[0] - r[0]) / l, o = lerp(-1.5, 5.5 + 1.6 * Math.sin(s * 9), 1 - t); return [p[0] + nx * o, p[1] + ny * o, 5.6 + .9 * Math.sin(s * Math.PI * 3) + dz]; }, n, 4, flip); }
  // 广场: 树池、波形台地墙、阶梯剧场、亲水台阶
  const bed = [[640, 760], [662, 790], [683, 822], [670, 855], [702, 850], [690, 886], [728, 884], [712, 916], [738, 850], [745, 912], [760, 878], [783, 908], [628, 698], [650, 728], [670, 698], [690, 726], [708, 698], [730, 728], [712, 757], [735, 785], [752, 812], [768, 780], [788, 812], [772, 842], [795, 870], [826, 862], [812, 900], [845, 890]];
  for (const [x, y] of px('sc', bed)) { B.plain.color('#c9c1b3'); B.plain.box(x, y, 0, .42, 3.1, 3.1, .5); B.surf.color('#ffffff').kind(K.grass); B.surf.quad([x - 1, y - 1, .44], [x + 1, y - 1, .44], [x + 1, y + 1, .44], [x - 1, y + 1, .44]); }
  const pits = px('sc', bed).map(p => [p[0], p[1], 0, .62]);
  for (const c of [[[322, 712], [310, 745], [325, 780], [358, 810], [380, 850], [392, 895], [430, 925], [478, 945]], [[376, 715], [370, 755], [392, 790], [425, 820], [435, 865], [470, 900], [515, 915], [540, 945]]]) { const P = px('sc', c); for (let i = 0; i < P.length - 1; i++) { B.plain.color('#e6e0d3'); B.plain.beam([...P[i], 0], [...P[i + 1], 0], 1.7, .75); } }
  const am = px('sc', [[955, 1085]])[0]; B.surf.kind(K.stone); B.surf.disc(am[0], am[1], .1, 8, 32);
  for (let k = 0; k < 7; k++) ringSlab(B, am, 12 + k * 2.4, 13 + k * 2.4, rad(195), rad(345), 0, .3 + k * .22, '#cfc7b8', 24);
  for (const c of [[[232, 992], [332, 1208]], [[262, 1000], [352, 1208]], [[292, 1006], [378, 1208]]]) { const [p, q] = px('sc', c); B.plain.color('#cdc6b8'); B.plain.beam([...p, 0], [...q, 0], .8, .4); }
  return { trees: pits };
}
const longest = (r) => edgesOf(r).sort((a, b) => dist(...b) - dist(...a))[0];

// ------------------------------------------------------------------ 综合体育馆 + 游泳馆: 筒拱、锥柱、直纹曲面
export function gymnasium(B) {
  const X0 = 463.2, X1 = 517.4, XB = 502, Y3 = 577.8, Y2 = 550, Y1 = 529.6, Y0b = 510.5, Y0 = 481;
  const CONC = '#d3cec2', GREY = '#b3aea4';
  const brick = (ring, z0, z1) => { B.wall.color('#ffffff').kind(STY.gym, 1, 1, 1); wallRing(B, ccw(ring), z0, z1, 'blankbrick', 7); };
  const base = [[X0, Y0], [XB, Y0], [XB, Y2], [X1, Y2], [X1, Y3], [X0, Y3]];
  // 首层: 混凝土柱 + 通长窗, 上部砖墙悬挑
  wallRing(B, inset(ccw(base), 1.6), 0, 4.8, 'glass', 71); B.plain.color(CONC); B.plain.poly([base], 4.8, true); band(B, ccw(base), 4.55, .45, .06, CONC);
  for (let y = Y0 + 2; y < Y3; y += 6.4) { B.plain.color(CONC); B.plain.box(X0 + .8, y, 0, 4.8, 1.3, .7, 0); }
  // 分段砖墙: 北跨最高, 中间两跨低拱, 南跨锯齿拱
  const segs = [[Y2, Y3, 18.4], [Y1, Y2, 14.6], [Y0b, Y1, 12.6], [Y0, Y0b, 16]];
  for (const [a, b, z] of segs) { const xe = b === Y3 ? X1 : XB; brick([[X0, a], [xe, a], [xe, b], [X0, b]], 4.8, z); band(B, ccw([[X0, a], [xe, a], [xe, b], [X0, b]]), z - .55, .55, .12, CONC); }
  const vault = (f, ns, nt) => { B.surf.color('#ffffff').kind(K.vault); B.surf.surf(f, ns, nt); };
  const lune = (P, n, st) => { B.glass.color('#ffffff').kind(.95, 1.35, 1.5); for (let i = 0; i < n; i++) { const a = P(i / n), b = P((i + 1) / n), z = st; B.glass.quad([a[0], a[1], z], [b[0], b[1], z], b, a); } };
  // 北跨 7 个筒拱 (轴线南北向), 北端拱窗与锥柱
  const N = 7, w = (X1 - X0) / N, r = w / 2, zs = 23.35 - r;
  for (let i = 0; i < N; i++) {
    const cx = X0 + w * (i + .5), a = (s) => Math.PI * (1 - s);
    vault((s, t) => [cx + Math.cos(a(s)) * r, lerp(Y2 - .4, Y3 + 1.6, t), zs + Math.sin(a(s)) * r], 14, 2);
    B.plain.color(GREY); B.plain.surf((s, t) => [cx + Math.cos(a(s)) * lerp(r, r - .45, t), Y3 + 1.6, zs + Math.sin(a(s)) * lerp(r, r - .45, t)], 14, 1, true); B.plain.surf((s, t) => [cx + Math.cos(a(s)) * (r - .45), lerp(Y3 + 1.6, Y3, t), zs + Math.sin(a(s)) * (r - .45)], 14, 1);
    for (const y of [Y3 + .05, Y2 - .3]) lune((s) => [cx + Math.cos(a(s)) * (r - .3), y > Y3 ? Y3 + .22 : y, zs + Math.sin(a(s)) * (r - .3)], 14, y > Y3 ? 13 : zs - 1.6);
    B.plain.color('#4a4744'); B.plain.beam([cx - r, Y3 + .3, zs - .2], [cx + r, Y3 + .3, zs - .2], .5, .5);
  }
  for (let i = 0; i <= N; i++) { B.wall.color('#c9c7c2').kind(STY.concrete, 40, 40, i); const x = X0 + w * i; B.wall.cyl(Math.min(X1 - .8, Math.max(X0 + .8, x)), Y3 + .7, 0, zs, 3.05, .55, 22, false); }
  // 中间两跨: 东西向缓拱
  for (const [a, b, z, rise] of [[Y1, Y2, 14.6, 3.6], [Y0b, Y1, 12.6, 3.3]]) {
    vault((s, t) => [lerp(XB, X0 - .6, t), lerp(a, b, s), z + rise * Math.sin(Math.PI * s) ** .85], 20, 6);
    for (const x of [X0 - .5]) { B.plain.color(CONC); for (let i = 0; i < 20; i++) { const f = (s) => [x, lerp(b, a, s), z + rise * Math.sin(Math.PI * s) ** .85]; const p = f(i / 20), q = f((i + 1) / 20); B.plain.quad([p[0], p[1], z - .3], [q[0], q[1], z - .3], q, p); } }
    for (let k = 0; k < 6; k++) { const x = lerp(X0 + 5, XB - 4, k / 5), m = (a + b) / 2; B.glass.color('#ffffff').kind(.6, 1.2, 1.2); B.glass.box(x, m, z + rise - .1, z + rise + .35, 2.4, 8, 0); }
  }
  // 南跨: 五道扭转直纹拱
  for (let i = 0, n = 5, ww = (XB - X0) / n; i < n; i++) { const cx = X0 + ww * (i + .5); vault((s, t) => [cx + (s - .5) * ww, lerp(Y0, Y0b, t), 16 + lerp(.5, 3.4, t) * Math.sin(Math.PI * s)], 12, 8); lune((s) => [cx + (s - .5) * ww, Y0b, 16 + 3.4 * Math.sin(Math.PI * s)], 12, 15.6); }
  // 公共大厅: 波浪渐变直纹屋面
  const hx0 = XB, hx1 = 527.4; wallRing(B, ccw([[hx0, Y0], [hx1, Y0], [hx1, Y2], [hx0, Y2]]), 0, 11.8, 'glass', 73);
  B.surf.color('#ffffff').kind(K.vault); B.surf.surf((s, t) => [lerp(hx0 - .2, hx1 + 1, s), lerp(Y0 - .5, Y2 + .3, t), 12.4 + Math.sin(t * Math.PI * 5) * lerp(1.3, .1, s) + lerp(1.6, 0, s)], 10, 60); B.plain.color(CONC); B.plain.surf((s, t) => [lerp(hx0 - .2, hx1 + 1, s), lerp(Y0 - .5, Y2 + .3, t), 11.9 + Math.sin(t * Math.PI * 5) * lerp(1.3, .1, s) + lerp(1.6, 0, s)], 10, 60, true);
  prism(B, [[[X1, Y2], [hx1, Y2], [hx1, Y3], [X1, Y3]]], 0, 13, 'concrete', { roof: K.vault, seed: 74, trim: CONC });
  // 架空室内跑道 (约 140 m), 北端悬挑
  const tx0 = 518.6, tx1 = 528.6, ty0 = 496, ty1 = 636.4;
  wallRing(B, ccw([[tx0, Y3], [tx1, Y3], [tx1, ty1], [tx0, ty1]]), 6.4, 13.8, 'concrete', 75); B.plain.color(CONC); B.plain.poly([[[tx0, Y3], [tx1, Y3], [tx1, ty1], [tx0, ty1]]], 6.4, true); B.surf.color('#ffffff').kind(K.vault); B.surf.poly([[[tx0 - .3, ty0], [tx1 + .5, ty0], [tx1 + .5, ty1 + .4], [tx0 - .3, ty1 + .4]]], 13.82);
  wallRing(B, ccw([[tx0, ty0], [tx1, ty0], [tx1, Y3], [tx0, Y3]]), 6.4, 13.8, 'concrete', 76);
  for (let y = ty0 + 1; y < ty1; y += 2.1) { B.plain.color('#e0dacd'); B.plain.box(tx1 + .45, y, 6.9, 13.4, .9, .28, 0); }
  B.glass.color('#ffffff').kind(.8, 2.1, 5); B.glass.quad([tx1 + .06, ty0 + 1, 8], [tx1 + .06, ty1 - 1, 8], [tx1 + .06, ty1 - 1, 12.6], [tx1 + .06, ty0 + 1, 12.6]); B.glass.quad([tx1 - 1, ty1 + .06, 7.4], [tx0 + 1, ty1 + .06, 7.4], [tx0 + 1, ty1 + .06, 13], [tx1 - 1, ty1 + .06, 13]);
  for (const y of [590, 606, 622]) for (const s of [-1, 1]) { B.plain.color(CONC); B.plain.beam([tx0 + 5 - s * .6, y, 0], [tx0 + 5 + s * 3.6, y, 6], .7, .7); }
  // 环抱庭院的曲线连廊
  const gal = ccw([[519, 481], [528, 496], [527.6, 481], [519.6, 456], [519.4, 420], [453.4, 420], [454.7, 427.8], [457.9, 428.2], [462.6, 431], [465.6, 435.7], [465.8, 438.9], [504.4, 439.3], [509, 442.7], [513.3, 449], [513.7, 456], [513.2, 462], [510, 468.3], [504.1, 471.5], [463.6, 472], [463.2, 481]]);
  wallRing(B, gal, 0, 8.6, 'canteen', 77); band(B, gal, 8.1, .7, .7, CONC); B.surf.color('#ffffff').kind(K.vault); B.surf.poly([gal], 8.65);
  // 游泳馆: 五个锥拱, 南高北低, 南端锥柱拱窗
  const PX0 = 453.6, PX1 = 520.4, PY0 = 379.5, PY1 = 420, n = 5, pw = (PX1 - PX0) / n;
  brick([[PX0, PY0], [PX1, PY0], [PX1, PY1], [PX0, PY1]], 0, 11);
  for (const x of [PX0, PX1]) { const s = x === PX0 ? -1 : 1; B.plain.color(CONC); B.plain.box(x + s * .1, (PY0 + PY1) / 2, 10.5, 11.1, .5, PY1 - PY0, 0); }
  for (let i = 0; i < n; i++) {
    const cx = PX0 + pw * (i + .5), rs = pw / 2, H = (t) => lerp(6.2, 1.8, t), W = (s) => Math.PI * (1 - s);
    vault((s, t) => { const a = W(s); return [cx + Math.cos(a) * rs, lerp(PY0 - 2, PY1 + .6, t), 11 + Math.sin(a) * H(t) + Math.sin(t * Math.PI) * .5 * Math.cos(a * 2)]; }, 18, 12);
    B.plain.color(GREY); B.plain.surf((s, t) => { const a = W(s); return [cx + Math.cos(a) * lerp(rs, rs - .5, t), PY0 - 2, 11 + Math.sin(a) * lerp(6.2, 5.7, t)]; }, 18, 1); B.plain.surf((s, t) => { const a = W(s); return [cx + Math.cos(a) * (rs - .5), lerp(PY0 - 2, PY0, t), 11 + Math.sin(a) * 5.7]; }, 18, 1, true);
    lune((s) => { const a = W(s); return [cx + Math.cos(a) * (rs - .4), PY0 - .25, 11 + Math.sin(a) * 5.8]; }, 18, 5.6); lune((s) => { const a = W(s); return [cx + Math.cos(a) * rs, PY1 + .5, 11 + Math.sin(a) * 1.8]; }, 12, 10.6);
    B.plain.color('#4a4744'); B.plain.beam([cx - rs, PY0 - .5, 10.8], [cx + rs, PY0 - .5, 10.8], .5, .45);
  }
  for (let i = 0; i <= n; i++) { B.wall.color('#c9c7c2').kind(STY.concrete, 40, 40, i); B.wall.cyl(Math.min(PX1 - .9, Math.max(PX0 + .9, PX0 + pw * i)), PY0 - .9, 0, 11.2, 3.9, .6, 24, false); }
  // 西北侧折线砖墙与看台台阶
  const zig = [[454, 607.4], [471, 614], [473.8, 605.4], [486.4, 612.4], [490.4, 605.4], [504, 616.4], [508.5, 613.6], [517.2, 613.4]];
  for (let i = 0; i < zig.length - 1; i++) { const [p, q] = [zig[i], zig[i + 1]], L = dist(p, q), a = Math.atan2(q[1] - p[1], q[0] - p[0]); B.wall.color('#ffffff').kind(STY.blankbrick, L, 4.2, i); B.wall.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0, 4.2, L, .6, a); B.plain.color(CONC); B.plain.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 4.2, 4.4, L + .1, .8, a); }
  for (let k = 0; k < 6; k++) { B.plain.color('#a9a195'); B.plain.box(494, 594 + k * 1.3, 0, .35 * (k + 1), 26 - k * 1.4, 1.3, 0); }
}

// ------------------------------------------------------------------ 大型地震工程模拟研究设施
export function seismicHall(B) {
  const P = (q, h, st, rf, o = {}) => ({ r: roofPx('w1', q, h), i: prism(B, [roofPx('w1', q, h)], 0, h, st, { roof: rf, seed: h * 5, trim: '#d8d5cc', ...o }) });
  const A = P([[145, 98], [385, 232], [322, 370], [68, 240]], 27, 'blankbrick', K.metal), D = P([[352, 268], [574, 372], [528, 458], [322, 352]], 23, 'blankbrick', K.metal);
  P([[398, 214], [614, 322], [598, 364], [384, 248]], 17, 'lab', K.metal); P([[330, 352], [530, 455], [512, 497], [285, 388]], 9, 'lab', K.slate);
  for (const [b, h, n] of [[A.r, 27, 8], [D.r, 23, 5]]) { const [a, c, d, e] = b, r = (s, t) => [0, 1].map(k => lerp(lerp(a[k], c[k], s), lerp(e[k], d[k], s), t)); for (let i = 0; i < n; i++) { const s = (i + .6) / n, p = r(s, .1), q = r(s, .8); B.plain.color('#e4e2dc'); B.plain.beam([...p, h - 1.1], [...q, h - 1.1], 2.7, 1); B.glass.color('#ffffff').kind(.4, 1.5, 1.5); B.glass.quad(...ribbon(p, q, 1.9, h - .05)); } for (const [p, q] of edgesOf(ccw(b))) fins(B, p, q, 0, h - .6, 7.5, .9, .5, '#7a3a2c'); band(B, ccw(b), h * .62, 1.1, .1, '#c9c4b8'); }
}
const ribbon = (p, q, w, z) => { const L = dist(p, q), nx = -(q[1] - p[1]) / L * w / 2, ny = (q[0] - p[0]) / L * w / 2; return [[p[0] - nx, p[1] - ny, z], [q[0] - nx, q[1] - ny, z], [q[0] + nx, q[1] + ny, z], [p[0] + nx, p[1] + ny, z]]; };

// ------------------------------------------------------------------ 既有楼栋上的特征部件
export function extras(B, byId) {
  const drum = (x, y, r, z0, z1, st, dome) => { const ring = arc([x, y], r, 0, TAU, 32).slice(0, -1); wallRing(B, ring, z0, z1, st, 3); band(B, ring, z1 - .4, .5, .35); B.surf.color('#ffffff').kind(K.roofPale); B.surf.poly([ring], z1); if (dome) { B.glass.color('#ffffff').kind(.6, 1.5, 1.2); B.glass.surf((s, t) => [x + Math.cos(s * TAU) * r * .55 * Math.cos(t * 1.4), y + Math.sin(s * TAU) * r * .55 * Math.cos(t * 1.4), z1 + .3 + Math.sin(t * 1.4) * r * .3], 24, 6); } };
  { const h = 21.5, [a, b] = roofPx('s1', [[604, 230], [606, 318]], h); drum(...a, 9.5, 0, h, 'teach', true); drum(...b, 9.5, 0, h, 'teach', true); } // 43 楼双圆厅
  { const [a] = roofPx('s1', [[1475, 268]], 8); drum(...a, 10.5, 0, 8, 'canteen', false); } // 37 楼报告厅
  { const h = 14, [a] = roofPx('teach', [[1030, 885]], h); ringSlab(B, a, 15.6, 16.5, rad(-20), rad(250), h, h + 3.4, '#cbbfac', 40); B.glass.color('#ffffff').kind(.7, 1.6, 1.6); const s = 6.5; const q = [[-s, -s], [s, -s], [s, s], [-s, s]].map(([u, v]) => [a[0] + u, a[1] + v]); for (let i = 0; i < 4; i++) B.glass.tri([...q[i], 19.4], [...q[(i + 1) % 4], 19.4], [a[0], a[1], 23]); }
  { const h = 19, q = ccw(roofPx('teach', [[970, 618], [1046, 600], [1064, 690], [986, 702]], h)); for (let i = 0; i <= 7; i++) { const t = i / 7, L = (a, b) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), h]; B.plain.color('#c9bfae'); B.plain.beam(L(q[0], q[1]), L(q[3], q[2]), .3, 1.5); B.plain.beam(L(q[0], q[3]), L(q[1], q[2]), .3, 1.5); } }
  // 37 楼东西两翼白色金属长屋面
  for (const q of [[[1236, 122], [1300, 122], [1300, 344], [1236, 344]], [[1506, 108], [1555, 108], [1555, 345], [1506, 345]]]) { const r = ccw(roofPx('s1', q, 19)), [x0, y0, x1, y1] = bbox(r), m = (x0 + x1) / 2; B.surf.color('#ffffff').kind(K.metal); B.surf.quad([x0, y0, 18.6], [m, y0, 20.6], [m, y1, 20.6], [x0, y1, 18.6], [[y0, 0], [y0, 9], [y1, 9], [y1, 0]]); B.surf.quad([m, y0, 20.6], [x1, y0, 18.6], [x1, y1, 18.6], [m, y1, 20.6], [[y0, 0], [y0, 9], [y1, 9], [y1, 0]]); B.plain.color('#cfcfca'); B.plain.tri([x0, y0, 18.6], [x1, y0, 18.6], [m, y0, 20.6]); B.plain.tri([x1, y1, 18.6], [x0, y1, 18.6], [m, y1, 20.6]); }
  // 44 楼采光顶
  for (const [q, a] of [[[1088, 1146], .27], [[1322, 1126], 0]]) { const [c] = roofPx('lib', [q], 15); B.plain.color('#8b8b88'); B.plain.box(c[0], c[1], 13.9, 14.8, 25, 19, a); B.glass.color('#ffffff').kind(.5, 1.6, 1.6); B.glass.box(c[0], c[1], 14.8, 15.3, 24, 18, a); }
}

// ------------------------------------------------------------------ 三问桥: 双肢曲线桥, 中央眼形镂空, 梭形桥墩
export function sanwenBridge(B) {
  const x0 = 407.4, x1 = 468.4, yc = -42.4, n = 48;
  const Z = (t) => .1 + 1.5 * Math.sin(Math.PI * t) ** 1.2, off = (t) => 1.9 + 4 * Math.sin(Math.PI * t) ** 1.6, wd = 4;
  for (const s of [-1, 1]) {
    const P = (t, v, dz) => [lerp(x0, x1, t), yc + s * (off(t) + (v - .5) * wd), Z(t) + dz];
    B.surf.color('#ffffff').kind(K.stone); B.surf.surf((u, v) => P(u, s > 0 ? v : 1 - v, 0), n, 2);
    B.plain.color('#d9d4c8'); B.plain.surf((u, v) => P(u, s > 0 ? v : 1 - v, -.55), n, 2, true);
    for (const v of [0, 1]) {
      const fl = (v === 1) === (s > 0); B.plain.color('#e2ddd1'); B.plain.surf((u, k) => { const p = P(u, v, lerp(-.55, .12, k)); return p; }, n, 1, !fl ? false : true); B.plain.surf((u, k) => P(u, v, lerp(-.55, .12, k)), n, 1, !fl ? true : false);
      for (let i = 0; i <= n; i++) { const p = P(i / n, v ? .97 : .03, 0); B.metal.color('#8d9194'); B.metal.box(p[0], p[1], p[2], p[2] + 1.08, .07, .07, 0); if (i < n) { const q = P((i + 1) / n, v ? .97 : .03, 0); for (const h of [.45, .75, 1.05]) B.metal.beam([p[0], p[1], p[2] + h], [q[0], q[1], q[2] + h], h > 1 ? .12 : .04, h > 1 ? .07 : .04); } }
    }
  }
  const L = 21, sp = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = lerp(-1, 1, t); sp.push([438 + 2.7 * (1 - a * a), yc - a * L]); } for (let i = 1; i < 24; i++) { const a = lerp(1, -1, i / 24); sp.push([438 - 2.7 * (1 - a * a), yc - a * L]); }
  const ring = ccw(sp); edgesOf(ring).forEach(([p, q]) => { B.plain.color('#cfc9bc'); B.plain.quad([...p, -2.4], [...q, -2.4], [...q, -.5], [...p, -.5]); }); B.surf.kind(K.stone); B.surf.poly([ring], -.5);
}

// ------------------------------------------------------------------ 东门与校前区
export function eastGate(B) {
  // 桥面中分带、道闸
  const [a, b] = px('east', [[438, 430], [605, 487]]), d = Math.atan2(b[1] - a[1], b[0] - a[0]), u = [Math.cos(d), Math.sin(d)], n = [-u[1], u[0]], L = dist(a, b);
  for (const s of [-1, 1]) for (let t = 0; t <= 1.0001; t += .1) { const x = lerp(a[0], b[0], t) + n[0] * s * 17, y = lerp(a[1], b[1], t) + n[1] * s * 17; B.plain.color('#cfc8ba'); B.plain.box(x, y, 0, 1.3, .5, .5, d); if (t < .99) B.plain.beam([x, y, .85], [x + u[0] * L * .1, y + u[1] * L * .1, .85], .24, .22); }
  B.plain.color('#c7bfb0'); B.plain.beam([a[0] + u[0] * 4, a[1] + u[1] * 4, 0], [b[0] - u[0] * 6, b[1] - u[1] * 6, 0], 5.5, .32); B.surf.color('#ffffff').kind(K.grass); B.surf.quad(...ribbon([a[0] + u[0] * 5, a[1] + u[1] * 5], [b[0] - u[0] * 7, b[1] - u[1] * 7], 4.6, .36));
  for (const s of [-1, 1]) for (const k of [5.2, 10.6]) { const x = a[0] - u[0] * 3 + n[0] * s * k, y = a[1] - u[1] * 3 + n[1] * s * k; B.metal.color('#c8a43a'); B.metal.box(x, y, 0, 1.1, .4, .5, d); B.plain.color('#e8e4da'); B.plain.beam([x, y, 1], [x + n[0] * 4.6, y + n[1] * 4.6, 1], .1, .12); }
  // 十二方素面石碑: 左右各六, 高度渐变 (不复刻碑文)
  const [p, q] = px('east', [[262, 356], [398, 398]]), e = norm2(p, q), m = [-e[1], e[0]], D = dist(p, q);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const t = (i + .5) / 6 * D, x = p[0] + e[0] * t + m[0] * s * 6.4, y = p[1] + e[1] * t + m[1] * s * 6.4, h = 3.1 + i * .28; B.plain.color('#8f8a83'); B.plain.box(x, y, 0, .3, 2.7, 1.5, d); B.plain.color('#77726c'); B.plain.box(x, y, .3, h, 2, .62, d); }
  for (const s of [-1, 1]) { const x = (p[0] + q[0]) / 2 + m[0] * s * 6.4, y = (p[1] + q[1]) / 2 + m[1] * s * 6.4; B.surf.kind(K.grass); B.surf.quad(...ribbon([x - e[0] * D / 2, y - e[1] * D / 2], [x + e[0] * D / 2, y + e[1] * D / 2], 4.4, .12)); }
  // 旗杆
  const [f] = px('main', [[1005, 700]]); for (const k of [-1, 0, 1]) { const x = f[0] + m[0] * k * 3.2, y = f[1] + m[1] * k * 3.2; B.plain.color('#cfc8ba'); B.plain.box(x, y, 0, .5, 1.4, 1.4, d); B.metal.color('#c9ccce'); B.metal.cyl(x, y, .5, k ? 14 : 16, .09, .06, 8); }
}
const norm2 = (p, q) => { const L = dist(p, q); return [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; };

export const LANDMARKS = {
  12461401: library, 528927158: building33, 528927159: building31, 528929251: admin1895,
  528910348: studentCenter, 1212174281: seismicHall,
};
