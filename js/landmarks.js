// 地标建筑与场地。尺寸依据: OSM 轮廓 + 公开资料中的外形/高度; 未公开的尺寸为估计值。
import { px, ccw, cw, dist, lerp, inset, rng, bbox } from './geo.js';
import { STY, K } from './materials.js';
import { wallRing, prism, band, fins, furnish, hipCourt, genericBuilding } from './buildings.js';
import { sign, HEI, KAI } from './signs.js';
import { TAU, rad, roofPx, arc, edgesOf, wallEdge, onEdge, framed, rectC, ringSlab, ribbon, longest } from './kit.js';
import { library } from './library.js';
import { building48, building49 } from './shore.js';
import { CANTEENS, tangyuanSign } from './canteens.js';
import { building55, masterFlats } from './blocks.js';
import { building34, building35, building36 } from './mech.js';




// ------------------------------------------------------------------ 33 楼: 五座合院 + 会堂 + 连接体
export function building33(B) {
  const E = 12.6, court = (q, w, d, s) => hipCourt(B, roofPx('main', q, E + 2), w, d, E, 3.4, 'teach', s); // 屋面自外檐向内院单坡倾斜
  court([[370, 860], [510, 908], [462, 1047], [325, 1000]], 20, 22, 31);
  court([[660, 967], [805, 1015], [750, 1177], [605, 1130]], 21, 27, 32);
  court([[290, 1067], [410, 1105], [362, 1247], [243, 1200]], 17, 20, 33);
  court([[450, 1133], [567, 1172], [525, 1292], [410, 1255]], 22, 20, 34);
  court([[580, 1270], [698, 1312], [655, 1430], [538, 1388]], 20, 17, 35);
  const P = (q, h, st, rf, o = {}) => prism(B, [roofPx('main', q, h)], 0, h, st, { roof: rf, seed: h * 7, ...o });
  P([[572, 830], [668, 850], [642, 940], [625, 1012], [590, 1022], [500, 995], [530, 890]], 13.8, 'dark', K.slate, { trim: '#8f6357' });
  P([[512, 938], [640, 942], [624, 1010], [590, 1020], [502, 994]], 18.6, 'blankbrick', K.slate, { trim: '#8f6357' });
  const duct = (u, v, n, ang, z) => { const [c] = roofPx('main', [[u, v]], z); for (let i = 0; i < n; i++) { B.plain.color(i % 4 === 3 ? '#b5674a' : '#d3d5d2'); B.plain.box(c[0] + Math.cos(ang) * i * 1.7, c[1] + Math.sin(ang) * i * 1.7, z + .4, z + 1.7, 1.55, 1.5, ang); } }; // 屋顶风管
  for (const [u, v, n, a] of [[548, 868, 7, -1.9], [636, 872, 7, -1.9], [566, 862, 7, -.33], [566, 905, 8, -.33], [545, 925, 10, -.33]]) duct(u, v, n, a, 12.7); for (const u of [534, 552, 570, 600]) duct(u, 958, 8, -1.9, 17.5);
  P([[270, 1228], [442, 1268], [420, 1335], [258, 1283]], 8.2, 'teach', K.slate);
  P([[412, 1050], [470, 1040], [512, 1000], [528, 1010], [500, 1090], [440, 1110], [410, 1090]], 5.2, 'canteen', K.brickpave, { roofTint: '#b3a19b', trim: '#8f6357' });
  P([[404, 1108], [448, 1122], [408, 1240], [366, 1246]], 7.6, 'canteen', K.slate);
  P([[584, 1135], [660, 1160], [752, 1180], [735, 1250], [705, 1300], [585, 1262], [598, 1200], [578, 1190]], 5.2, 'canteen', K.brickpave, { roofTint: '#b3a19b', trim: '#8f6357' });
  for (const [u, v] of [[414, 1132], [428, 1137], [407, 1152], [421, 1157], [400, 1172], [414, 1177], [402, 1200], [388, 1218], [402, 1222]]) { const [c] = roofPx('main', [[u, v]], 7.6); B.plain.color('#c9cdcd'); B.plain.box(c[0], c[1], 6.8, 7.9, 2.6, 2, -.33); B.glass.color('#ffffff').kind(.5, 1.3, 1, 2); B.glass.box(c[0], c[1], 7.9, 8.15, 2.2, 1.6, -.33); } // 露台天窗
  P([[492, 1290], [550, 1300], [540, 1380], [488, 1360]], 7.6, 'teach', K.slate);
  // 会堂前台地台阶
  const [a, b, c] = px('main', [[525, 1040], [600, 1060], [575, 1130]]); const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
  for (let i = 0; i < 9; i++) { const p = [a[0] + v[0] * i / 9, a[1] + v[1] * i / 9]; B.plain.color('#b9b1a4'); B.plain.beam([...p, 0], [p[0] + u[0], p[1] + u[1], 0], 1.2, 1.9 - i * .2); }
}

// ------------------------------------------------------------------ 31 楼: 深色屋面多院落
export function building31(B) {
  const h = 18, S = (q) => roofPx('main', q, h);
  const body = [S([[790, 88], [1110, 192], [1030, 420], [708, 314]]), S([[795, 147], [928, 190], [880, 320], [750, 277]]), S([[958, 200], [1055, 235], [1036, 277], [942, 242]]), S([[935, 267], [1030, 300], [1006, 366], [910, 332]])];
  const inn = prism(B, body, 0, h, 'dark', { roof: K.slate, seed: 311, trim: '#8f5647' }); furnish(B, inn, h - 1.1, 'plain', 312);
  const w = [S([[610, 118], [765, 120], [772, 146], [712, 298], [610, 298]]), S([[683, 165], [722, 165], [722, 228], [683, 228]])];
  furnish(B, prism(B, w, 0, 13.5, 'dark', { roof: K.slate, seed: 313, trim: '#8f5647' }), 12.4, 'plain', 314);
  const lk = roofPx('main', [[782, 345], [832, 360], [808, 412], [774, 402]], 8); prism(B, [lk], 0, 8, 'canteen', { roof: K.roofPale, seed: 315 });
  { // 内院采光厅与西北角楼梯间
    const at = (c, u, v) => [0, 1].map(k => lerp(lerp(c[0][k], c[1][k], u), lerp(c[3][k], c[2][k], u), v)), box = (c, u0, v0, u1, v1) => ccw([at(c, u0, v0), at(c, u1, v0), at(c, u1, v1), at(c, u0, v1)]);
    const a = box(body[1], .35, .02, .64, .3), d = box(body[1], .37, .3, .62, .6); wallRing(B, a, 0, 13, 'glass', 5); B.glass.color('#ffffff').kind(.6, 1.5, 1.5); B.glass.quad(...a.map(p => [...p, 13])); band(B, a, 12.8, .35, .2, '#c9ccca'); prism(B, [d], 0, 8.4, 'dark', { roof: K.slate, seed: 9, ph: .5, trim: '#8f5647' }); prism(B, [box(body[0], -.02, .08, .065, .22)], h - 1, h + 3, 'blankbrick', { roof: K.slate, ph: .6, trim: '#8f5647' });
  }
  const e = edgesOf(ccw(body[0])); for (const [p, q] of e) if ((q[1] - p[1]) / dist(p, q) > .7) fins(B, p, q, 4.6, h - .6, 1.5, .28, .8, '#5d2d22');
}

// ------------------------------------------------------------------ 1895 行政服务中心: 对称多院落 + 柱林门廊
export function admin1895(B) {
  const h = 18.5, S = (q, z = h) => roofPx('gym', q, z);
  const L = (q, z, hs = [], o = {}) => prism(B, [S(q, z), ...hs.map(r => S(r, z))], 0, z, 'dark', { roof: K.roofPale, seed: z * 3 + q[0][0], ...o });
  L([[112, 1092], [198, 1092], [198, 1106], [165, 1106], [165, 1178], [58, 1178], [58, 1126], [112, 1126]], h); // 西北翼
  L([[404, 1092], [298, 1092], [298, 1106], [280, 1178], [385, 1178], [385, 1126], [404, 1126]].reverse(), h);
  L([[58, 1178], [385, 1178], [385, 1305], [58, 1305]], h, [[[68, 1184], [130, 1184], [130, 1252], [68, 1252]], [[312, 1184], [375, 1184], [375, 1252], [312, 1252]], [[202, 1182], [270, 1182], [270, 1214], [202, 1214]]], { roof: K.gravel }); // 主体
  L([[200, 1252], [236, 1252], [236, 1300], [200, 1300]], h + 3);
  const [a, , c] = S([[143, 1228], [298, 1228], [298, 1243]]); B.plain.color('#8b8b88'); B.plain.box((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, h - 1.1, h - .2, c[0] - a[0], 5.6, 0); B.glass.color('#ffffff').kind(.5, 1.6, 1.6); B.glass.box((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, h - .2, h + .5, c[0] - a[0] - .8, 4.8, 0);
  // 南立面: 两翼实墙夹前庭, 巨梁横跨, 其后五开间柱林三进
  const Z = 20, y0 = 233.4, y1 = 250.4, cx = 504;
  for (const [x0, x1] of [[448.4, 483], [525, 560.4]]) {
    const r = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; edgesOf(r).forEach(([p, q], i) => wallEdge(B, p, q, 0, Z, i === 0 ? 'blankbrick' : 'dark', x0 + i)); const inn = inset(r, .4); B.plain.color('#8f5647'); edgesOf(r).forEach(([p, q], i) => { const m = inn[i], n = inn[(i + 1) % 4]; B.plain.quad([...p, Z], [...q, Z], [...n, Z], [...m, Z]); B.plain.quad([...n, Z - 1], [...m, Z - 1], [...m, Z], [...n, Z]); }); B.surf.color('#ffffff').kind(K.roofPale); B.surf.poly([inn], Z - 1);
    B.wall.color('#ffffff').kind(STY.ashlar, 30, 1, 1); B.wall.box((x0 + x1) / 2, y0 - .06, 0, .95, x1 - x0 + .1, .2, 0);
    furnish(B, [inn], Z - 1, 'plain', x0 | 0);
    for (const [s, w, z] of [[3.6, 3.4, 14.6], [9.4, 2.4, 14.6], [15.4, 3.4, 14.6], [21.4, 2.4, 14.6], [27.4, 3.4, 14.6], [6.4, 2.2, 9.6], [18.6, 2.2, 9.6]]) { const a = x0 + s, y = y0 - .04; B.wall.color('#ffffff').kind(STY.lattice, w, 3, 2); B.wall.quad([a, y, z], [a + w, y, z], [a + w, y, z + 2.6], [a, y, z + 2.6]); } // 镂空砖花格(照片)
  }
  B.wall.color('#ffffff').kind(STY.blankbrick, 42, 2.7, 3); B.wall.box(cx, y0 + 1.5, 17.5, Z + .05, 42.4, 2.9, 0); B.plain.color('#a39f96'); B.plain.quad([cx - 21, y0 + 2.95, 17.48], [cx + 21, y0 + 2.95, 17.48], [cx + 21, y0 + .05, 17.48], [cx - 21, y0 + .05, 17.48]);
  B.plain.color('#8f5647'); B.plain.box(cx, y0 + 1.5, Z + .05, Z + .12, 42.4, 2.9, 0);
  for (let j = 0; j < 3; j++) {
    const y = 240.6 + j * 3.4, brick = (x, w, d, z0, z1) => { B.wall.color('#ffffff').kind(STY.blankbrick, w, z1 - z0, j + 2); B.wall.box(x, y, z0, z1, w, d, 0); };
    for (let i = 0; i < 6; i++) { const x = cx - 16.4 + i * 6.56; brick(x, 1.85, 1.9, 0, 15.5); if (j < 2) { B.plain.color('#8d8a82'); B.plain.box(x, y + 1.7, 14.9, 16.2, 1.1, 1.6, 0, true); } }
    brick(cx, 34.7, 1.9, 15.5, 17.4); if (!j) brick(cx, 10.8, 1.9, 17.4, 18.5); B.plain.color('#a39f96'); B.plain.quad([cx - 17.3, y + .95, 15.48], [cx + 17.3, y + .95, 15.48], [cx + 17.3, y - .95, 15.48], [cx - 17.3, y - .95, 15.48]); B.plain.color('#8f5647'); B.plain.box(cx, y, 17.4, 17.5, 34.7, 1.9, 0); if (!j) B.plain.box(cx, y, 18.5, 18.6, 10.8, 1.9, 0);
  }
  B.glass.color('#ffffff').kind(1, 1.7, 3.4); B.glass.quad([cx - 20.8, 250.1, .3], [cx + 20.8, 250.1, .3], [cx + 20.8, 250.1, 15.6], [cx - 20.8, 250.1, 15.6]);
  sign('1895', [cx, 239.6, 17.3], [1, 0], 1.15, { color: '#b08d80', gap: .75, font: HEI });
  B.surf.color('#ffffff').kind(K.stone); B.surf.poly([[[cx - 20.8, y0 - 1], [cx + 20.8, y0 - 1], [cx + 20.8, 250], [cx - 20.8, 250]]], .1);
  for (const s of [-1, 1]) { const x = cx + s * 18.6, y = 237.6; B.plain.color('#c9c6bd'); B.plain.box(x, y, 0, 1.1, 1.3, 2, 0); B.plain.box(x, y + .3, 1.1, 1.75, .8, 1.3, 0); B.plain.cyl(x, y - .3, 1.1, 2.3, .42, .34, 10); B.plain.cyl(x, y - .42, 2.2, 2.85, .4, .26, 10); }
  for (let i = 0; i < 10; i++) { const x = cx - 19 + i * 4.2; B.plain.color('#bdbab0'); B.plain.cyl(x, 230.4, 0, .6, .3, .3, 10); }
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

// ------------------------------------------------------------------ 大型地震工程模拟研究设施
export function seismicHall(B) {
  const HD = 37.5, HA = 39, LOW = 14.3, D = ccw(roofPx('w1', [[352, 268], [574, 372], [528, 458], [322, 352]], HD)), A = ccw(roofPx('w1', [[145, 98], [385, 232], [322, 370], [68, 240]], HA));
  // D 的局部坐标: s 沿长轴向东南, v 自西南长边向东北
  const near = (r, t) => r.reduce((a, p) => dist(p, t) < dist(a, t) ? p : a), [n0, n1, s1, s0] = roofPx('w1', [[352, 268], [574, 372], [528, 458], [322, 352]], HD).map(t => near(D, t)), L = dist(s0, s1), W = dist(s1, n1), e = [(s1[0] - s0[0]) / L, (s1[1] - s0[1]) / L], n = [-e[1], e[0]];
  const F = (s, v, z) => { const p = [s0[0] + e[0] * s + n[0] * v, s0[1] + e[1] * s + n[1] * v]; if (z !== undefined) p.push(z); return p; }, rect = (a, b, c, d) => [F(a, c), F(b, c), F(b, d), F(a, d)];
  const roof = (r, z, dark = 0, trim = '#9a4a35') => { const i = inset(r, .4); band(B, r, z - .5, .5, .12, trim); B.plain.color(trim); edgesOf(r).forEach(([p, q], k) => B.plain.quad([...p, z], [...q, z], [...i[(k + 1) % r.length], z], [...i[k], z])); B.surf.color(dark ? '#8f9294' : '#ffffff').kind(dark ? K.gravel : K.metal); B.surf.poly([i], z - .15); if (!dark) { B.surf.color('#828b90').kind(K.metal); B.surf.poly([inset(r, 4.2)], z - .08); } return i; }; // 大厅屋面: 深灰面板, 四周留白边
  const slits = (p, q, z0, z1, step) => { const m = Math.floor(dist(p, q) / step); for (let i = 1; i < m; i++) { const c = onEdge(p, q, i / m, .05), a = Math.atan2(q[1] - p[1], q[0] - p[0]), k = i % 3; B.plain.color('#34383c'); B.plain.box(c[0], c[1], z1 - (k ? 5.5 : 8), z1, .95, .22, a); B.glass.color('#ffffff').kind(.7, 1.2, 2.4); B.glass.box(c[0], c[1], z0, z1 - (k ? 5.5 : 8), .8, .16, a); } };
  // 水池大厅(西北)
  wallRing(B, A, 0, HA, 'terra', 5); roof(A, HA); edgesOf(A).forEach(([p, q]) => slits(p, q, 17, HA - 2, 7.6));
  // 振动台大厅(东南): 端部整面推拉大门, 上部挑出实墙
  const zd = 24.4, box = rect(0, L, 0, W), hood = rect(L - .2, L + 1.3, -.1, W + .1); roof(box, HD); edgesOf(box).forEach(([p, q], i) => { if (i !== 1) { wallEdge(B, p, q, 0, HD, 'terra', 7); if (i !== 3) slits(p, q, 17, HD - 1.5, 7.6); } });
  wallRing(B, hood, zd, HD, 'terra', 3); roof(hood, HD); B.plain.color('#5a3228'); B.plain.poly([hood], zd, true);
  const gate = (a, b, col, d) => { B.plain.color(col); const r = rect(L - .2, L + d, a * W, b * W); edgesOf(r).forEach(([p, q]) => B.plain.quad([...p, 0], [...q, 0], [...q, zd], [...p, zd])); };
  gate(0, .257, '#5f666c', .5); gate(.644, .887, '#5f666c', .5); wallRing(B, rect(L - .2, L + .3, .887 * W, W), 0, zd, 'terra', 4); for (const [a, b] of [[0, .257], [.644, .887]]) for (let i = 1; i < 9; i++) { const v = lerp(a, b, i / 9) * W; B.plain.color('#545b61'); const p = F(L + .52, v); B.plain.box(p[0], p[1], .3, zd - .3, .1, .08, Math.atan2(e[1], e[0])); }
  { // 大门开启处可见的桁架与高侧窗
    const v0 = .257 * W, v1 = .644 * W, dp = 16; B.plain.color('#4b4d4f'); B.plain.quad(F(L, v0, .1), F(L, v1, .1), F(L - dp, v1, .1), F(L - dp, v0, .1)); B.plain.color('#7d817f'); B.plain.quad(F(L - dp, v0 - 4, 0), F(L - dp, v1 + 4, 0), F(L - dp, v1 + 4, zd + 6), F(L - dp, v0 - 4, zd + 6)); B.plain.color('#5b5f60'); B.plain.quad(F(L, v0 - 4, 0), F(L - dp, v0 - 4, 0), F(L - dp, v0 - 4, zd + 6), F(L, v0 - 4, zd + 6)); B.plain.quad(F(L - dp, v1 + 4, 0), F(L, v1 + 4, 0), F(L, v1 + 4, zd + 6), F(L - dp, v1 + 4, zd + 6));
    B.glow.color('#fff4df'); for (let i = 0; i < 6; i++) { const v = lerp(v0 + 1, v1 - 1, i / 5); for (const [a, b] of [[3, 9], [11, 18], [19.5, 24]]) B.glow.quad(F(L - dp + .1, v - .45, a), F(L - dp + .1, v + .45, a), F(L - dp + .1, v + .45, b), F(L - dp + .1, v - .45, b)); }
    const T = B.plain; for (const [d, c] of [[3.5, '#8b9093'], [9.5, '#767b7e']]) { T.color(c); const m = 5; for (let i = 0; i <= m; i++) { const v = lerp(v0 + .4, v1 - .4, i / m), p = F(L - d, v); T.box(p[0], p[1], 0, zd + 2, .4, .4, 0); if (i < m) { const w = lerp(v0 + .4, v1 - .4, (i + 1) / m); for (let k = 0; k < 5; k++) { const a = k * 5, up = (i + k) % 2; T.beam(F(L - d, v, up ? a : a + 5), F(L - d, w, up ? a + 5 : a), .2, .22); } } } for (const z of [5, 10, 15, 20]) T.beam(F(L - d, v0, z), F(L - d, v1, z), .4, z === 15 ? 1.1 : .4); }
  }
  sign('国家大型地震工程模拟研究设施', F(L + 1.36, W * .5, 33.2), n, 2.35, { color: '#f2f0ea', font: HEI, gap: .08 }); sign('National Facility for Earthquake Engineering Simulation', F(L + 1.36, W * .5, 30.2), n, 1.2, { color: '#f2f0ea', font: HEI, weight: 600, gap: .02 });
  // 两侧低层: 西南为实验中心, 东北为辅助用房
  const lab = rect(-10, L + 1.6, -19, 0), aux = rect(8, L - 4, W, W + 17); for (const r of [lab, aux]) { wallRing(B, r, 0, LOW, 'terra', 9); furnish(B, [roof(r, LOW, 1)], LOW - .15, r === lab ? 'equip' : 'plain', 56); }
  { const s = L + 1.6, p = F(s, -19), q = F(s, 0); for (let i = 0; i < 11; i++) framed(B, p, q, (4.2 + i * 1.28) / 19, (5 + i * 1.28) / 19, 8.3, 10.4, '#4a4f54', .1); framed(B, p, q, 4 / 19, 17.4 / 19, 0, 5, '#4a4f54', .2); const c = F(s + 1.2, -8.4); B.plain.color('#3f4448'); B.plain.box(c[0], c[1], 5.1, 5.5, 2.6, 15, Math.atan2(e[1], e[0]), true); sign('实验中心', F(s + .06, -17.1, 9.4), n, 1.05, { color: '#f2f0ea', font: HEI, vert: true }); }
  { const p = F(-10, -19), q = F(L + 1.6, -19), m = 13; for (let i = 0; i < m; i++) { framed(B, p, q, (i + .18) / m, (i + .82) / m, 8, 9.9, '#4a4f54', .1); if (i % 3 !== 1) framed(B, p, q, (i + .22) / m, (i + .78) / m, 0, 4.6, '#4a4f54', .15); } const g = F(L - 4, W), h = F(L - 4, W + 17); framed(B, g, h, .28, .62, 0, 5.2, '#3f4448', .2); }
  // 屋面采光带
  for (const [r, h, k] of [[A, HA, 8], [box, HD, 6]]) { const u = (s, t) => [0, 1].map(d => lerp(lerp(r[0][d], r[1][d], s), lerp(r[3][d], r[2][d], s), t)), long = dist(r[0], r[1]) > dist(r[1], r[2]), g = long ? u : (s, t) => u(t, s); for (let i = 0; i < k; i++) { const s = (i + .5) / k, p = g(s, .12), q = g(s, .88); B.plain.color('#e4e2dc'); B.plain.beam([...p, h - .15], [...q, h - .15], 2.4, .5); B.glass.color('#ffffff').kind(.4, 1.5, 1.5); B.glass.quad(...ribbon(p, q, 1.7, h + .38)); } }
  return { clear: [rect(L - 18, L + 34, -24, W + 20)] };
}

// ------------------------------------------------------------------ 既有楼栋上的特征部件
export function extras(B, byId) {
  const drum = (x, y, r, z0, z1, st, dome) => { const ring = arc([x, y], r, 0, TAU, 32).slice(0, -1); wallRing(B, ring, z0, z1, st, 3); band(B, ring, z1 - .4, .5, .35); B.surf.color('#ffffff').kind(K.roofPale); B.surf.poly([ring], z1); if (dome) { B.glass.color('#ffffff').kind(.6, 1.5, 1.2); B.glass.surf((s, t) => [x + Math.cos(s * TAU) * r * .55 * Math.cos(t * 1.4), y + Math.sin(s * TAU) * r * .55 * Math.cos(t * 1.4), z1 + .3 + Math.sin(t * 1.4) * r * .3], 24, 6); } };
  { const h = 21.5, [a, b] = roofPx('s1', [[604, 230], [606, 318]], h); drum(...a, 9.5, 0, h, 'teach', true); drum(...b, 9.5, 0, h, 'teach', true); } // 43 楼双圆厅
  { const [a] = roofPx('s1', [[1475, 268]], 8); drum(...a, 10.5, 0, 8, 'canteen', false); } // 37 楼报告厅
  { const h = 19, q = ccw(roofPx('teach', [[970, 618], [1046, 600], [1064, 690], [986, 702]], h)); for (let i = 0; i <= 7; i++) { const t = i / 7, L = (a, b) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), h]; B.plain.color('#c9bfae'); B.plain.beam(L(q[0], q[1]), L(q[3], q[2]), .3, 1.5); B.plain.beam(L(q[0], q[3]), L(q[1], q[2]), .3, 1.5); } }
  // 37 楼东西两翼白色金属长屋面
  for (const q of [[[1236, 122], [1300, 122], [1300, 344], [1236, 344]], [[1506, 108], [1555, 108], [1555, 345], [1506, 345]]]) { const r = ccw(roofPx('s1', q, 19)), [x0, y0, x1, y1] = bbox(r), m = (x0 + x1) / 2; B.surf.color('#ffffff').kind(K.metal); B.surf.quad([x0, y0, 18.6], [m, y0, 20.6], [m, y1, 20.6], [x0, y1, 18.6], [[y0, 0], [y0, 9], [y1, 9], [y1, 0]]); B.surf.quad([m, y0, 20.6], [x1, y0, 18.6], [x1, y1, 18.6], [m, y1, 20.6], [[y0, 0], [y0, 9], [y1, 9], [y1, 0]]); B.plain.color('#cfcfca'); B.plain.tri([x0, y0, 18.6], [x1, y0, 18.6], [m, y0, 20.6]); B.plain.tri([x1, y1, 18.6], [x0, y1, 18.6], [m, y1, 20.6]); }
  // 44 楼采光顶
  for (const [q, a] of [[[1088, 1146], .27], [[1322, 1126], 0]]) { const [c] = roofPx('lib', [q], 15); B.plain.color('#8b8b88'); B.plain.box(c[0], c[1], 13.9, 14.8, 25, 19, a); B.glass.color('#ffffff').kind(.5, 1.6, 1.6); B.glass.box(c[0], c[1], 14.8, 15.3, 24, 18, a); }
}

// ------------------------------------------------------------------ 三问园: 浅灰涂料外墙, 竖向壁柱与黑色百叶, 屋顶构架
export function sanwenyuan(B, b) {
  const r = ccw(b.p[0][0]), H = b.h, [x0, y0, x1, y1] = bbox(r), G = '#c5c0b7';
  if (b.id === 9004) { prism(B, [r], 0, H, 'plaster', { roof: K.roofPale, seed: 4, trim: '#dad7cf' }); return; }
  if (b.id === 9005) { // 食堂与连廊
    furnish(B, prism(B, [r], 0, H, 'hall', { roof: K.roofPale, roofTint: '#ffffff', seed: 5, trim: '#dedbd4' }), H - 1.1, 'none', 6); for (const [p, q] of edgesOf(r)) fins(B, p, q, 0, H - 1.2, 3.9, .7, .45, G); band(B, r, H - 1.2, 1.2, .5, '#d5d1c9');
    const c = [[-470, 278], [-466.6, 278], [-466.6, 326], [-470, 326]]; prism(B, [c], 4.4, 7.8, 'panel', { roof: K.roofPale, ph: .3, trim: '#dedbd4' }); B.plain.color('#b9b5ac'); B.plain.poly([c], 4.4, true); for (let y = 280; y < 326; y += 7.6) for (const x of [-469.6, -467]) { B.plain.color(G); B.plain.box(x, y, 0, 4.4, .5, .5, 0); } for (const x of [-470.03, -466.57]) { B.glass.color('#ffffff').kind(.8, 1.9, 2); x < -468 ? B.glass.quad([x, 325, 5.4], [x, 279, 5.4], [x, 279, 7], [x, 325, 7]) : B.glass.quad([x, 279, 5.4], [x, 325, 5.4], [x, 325, 7], [x, 279, 7]); }
    return;
  }
  const inn = prism(B, [r], 0, H, 'plaster', { roof: K.roofPale, seed: b.id, trim: '#dad7cf' }), fl = (H - 1.1 - 3.9) / 9;
  for (const [p, q] of edgesOf(r)) { // 与 'plaster' 立面同开间: 壁柱落在窗间, 每三跨换成通高百叶
    const L = dist(p, q), n = Math.floor((L - 1) / 3.35 + .35), a = Math.atan2(q[1] - p[1], q[0] - p[0]), long = L > 40;
    for (let i = 0; i <= n; i++) { const s = (.5 + i * (L - 1) / n) / L; if (long && i % 3 === 1 && i < n * .72) { for (let f = 0; f < 9; f++) { const z = 3.9 + f * fl + .5, c = onEdge(p, q, s, .04), d = onEdge(p, q, s, .1); B.plain.color('#30363b'); B.plain.box(c[0], c[1], z, z + 2.5, .84, .1, a); for (let k = 0; k < 6; k++) { B.plain.color('#59626a'); B.plain.box(d[0], d[1], z + .16 + k * .4, z + .28 + k * .4, .8, .1, a); } } for (const o of [-.55, .55]) { const c = onEdge(p, q, s + o / L, .14); B.plain.color(G); B.plain.box(c[0], c[1], 0, H - .3, .24, .3, a); } } else { const c = onEdge(p, q, s, .14); B.plain.color(G); B.plain.box(c[0], c[1], 0, H - .3, i % n ? .55 : .9, .3, a); } }
    if (long) for (let f = 0; f < 9; f++) B.plain.color('#b9b4ab').beam([...onEdge(p, q, .01, .06), 3.9 + f * fl + .62], [...onEdge(p, q, .99, .06), 3.9 + f * fl + .62], .14, .16); // 窗台线
  }
  // 屋顶一圈构架、两组机房
  const fr = inset(r, .3); for (const [p, q] of edgesOf(fr)) { B.plain.color('#d6d3cb'); B.plain.beam([...p, H + 1.5], [...q, H + 1.5], .5, .42); const n = Math.round(dist(p, q) / 3.4); for (let i = 0; i < n; i++) { const c = onEdge(p, q, i / n); B.plain.box(c[0], c[1], H - .1, H + 1.5, .38, .38, 0); } }
  for (const s of [.2, .78]) { const x = lerp(x0, x1, s), y = (y0 + y1) / 2; prism(B, [rectC(x, y, 9, 6.4)], H - 1.1, H + 2, 'panel', { roof: K.roofPale, ph: .3, trim: '#dedbd4' }); } furnish(B, inn, H - 1.1, 'none', b.id);
  const my = b.id < 9002; if (b.id !== 9001) { const x = (x0 + x1) / 2, y = my ? y1 : y0, k = my ? 1 : -1; B.plain.color('#cfcbc2'); B.plain.box(x, y + k * 1.6, 3.5, 3.95, 9, 3.2, 0, true); for (const s of [-4, 4]) B.plain.box(x + s, y + k * 2.8, 0, 3.5, .6, .6, 0); return; }
  // 三问园主入口门廊(北侧)
  const x = -349, y = y1, F = 3.8, hw = 8.6; B.plain.color(G); for (const s of [-8, -3.9, 3.9, 8]) B.plain.box(x + s, y + F - .5, 0, 4.2, .95, .95, 0); B.plain.color('#c9c4bb'); B.plain.box(x, y + F / 2, 4.2, 6.2, hw * 2, F, 0, true); B.plain.color('#d6d2c9'); B.plain.box(x, y + F / 2 + .05, 6.2, 6.5, hw * 2 + .4, F + .3, 0, true);
  B.glass.color('#ffffff').kind(1, 1.25, 2.9); B.glass.quad([x + 3.9, y + .4, .5], [x - 3.9, y + .4, .5], [x - 3.9, y + .4, 4.1], [x + 3.9, y + .4, 4.1]); for (let i = 0; i < 3; i++) { B.plain.color('#b5b3ac'); B.plain.box(x, y + F / 2 + .5 + i * .2, 0, .48 - i * .16, 7.4, F + 1 + i * .4, 0); } for (const s of [-4.4, 4.4]) { B.plain.color('#bcbab3'); B.plain.box(x + s, y + F + .3, 0, .95, 1.2, 1.5, 0); }
  const T = (t, dx, h, o) => sign(t, [x - dx, y + F + .04, 5.2], [-1, 0], h, { color: '#93804f', font: HEI, ...o }); T('三问园', 0, 1.05, { gap: .45, font: KAI }); T('天津大学“一站式”学生社区', -5.4, .36, { color: '#5b574c' }); T('博学之 审问之 慎思之 明辨之 笃行之', 5.3, .36);
  B.surf.color('#ffffff').kind(K.plaza); B.surf.poly([[[-468, 278.4], [-314, 278.4], [-314, 293.6], [-468, 293.6]]], .07); for (let k = -466; k < -315; k += 5.2) { B.plain.color('#8f8d87'); B.plain.beam([k, 283.5, 0], [k, 293.4, 0], .5, .09); } B.surf.poly([[[-466, 249.6], [-316, 249.6], [-316, 261.8], [-466, 261.8]]], .06);
  return { clear: [[[-472, 277], [-312.5, 277], [-312.5, 295], [-472, 295]], [[-467, 249], [-315, 249], [-315, 262], [-467, 262]], [[-471, 294], [-431, 294], [-431, 347], [-471, 347]]] };
}

// ------------------------------------------------------------------ 棠园(学三食堂): 深褐砖、混凝土圈梁、西南角倒挂薯条与壁画
export function tangyuan(B, b) {
  tangyuanSign(B); genericBuilding(B, { ...b, tint: '#8b8c84' }); const r = ccw(b.p[0][0]), h = b.h, CON = '#a9a79f'; for (const z of [4.7, 8.5]) band(B, r, z, .55, .1, CON); band(B, r, h - 1, 1.02, .1, CON);
  const [p, q] = edgesOf(r).find(([a, c]) => a[0] < -189 && c[0] < -189), L = dist(p, q), w = (s, d) => onEdge(p, q, s / L, d), at = (s, z, d) => [...w(L - s, d), z]; // 西墙, s 自西南角量起
  { const a = w(L - 15, .07), c = w(L, .07); B.wall.color('#8b8c84').kind(STY.blankbrick, 15, 9, 3); B.wall.quad([...a, 5.25], [...c, 5.25], [...c, h - 1], [...a, h - 1]); framed(B, p, q, (L - 14) / L, (L - 3.2) / L, 6.5, 8.3, '#3a4148', .14); band(B, [w(L - 15, .07), w(L, .07)], 8.5, .55, .12, CON); }
  const Y = '#e9b53a', bar = (s0, z0, s1, z1, wd, d) => { const l = Math.hypot(s1 - s0, z1 - z0), nx = -(z1 - z0) / l * wd / 2, nz = (s1 - s0) / l * wd / 2, P = (s, z) => at(s, z, d); B.plain.quad(P(s0 + nx, z0 + nz), P(s0 - nx, z0 - nz), P(s1 - nx, z1 - nz), P(s1 + nx, z1 + nz)); B.plain.quad(P(s1 + nx, z1 + nz), P(s1 - nx, z1 - nz), P(s0 - nx, z0 - nz), P(s0 + nx, z0 + nz)); };
  // 倒置的红色薯条盒: 上窄下宽, 下缘弧形
  const cs = 7.4, zt = h + .35, zb = h - 2.5, D = 1.05, half = (z) => lerp(1.2, 1.75, (zt - z) / (zt - zb)), lip = (k) => zb + .55 * (1 - k * k); B.plain.color('#a01f36');
  for (let i = 0; i < 10; i++) { const a = -1 + i / 5, c = a + .2, P = (k, top, d) => { const z = top ? zt : lip(k); return at(cs - k * half(z), z, d); }; B.plain.quad(P(a, 0, D), P(c, 0, D), P(c, 1, D), P(a, 1, D)); B.plain.quad(P(c, 0, .1), P(a, 0, .1), P(a, 0, D), P(c, 0, D)); }
  B.plain.color('#7d1629'); for (const k of [-1, 1]) { const v = [at(cs - k * half(zb), zb, .1), at(cs - k * half(zb), zb, D), at(cs - k * half(zt), zt, D), at(cs - k * half(zt), zt, .1)]; B.plain.quad(...(k > 0 ? [v[1], v[0], v[3], v[2]] : v)); } B.plain.quad(at(cs + 1.2, zt, D), at(cs - 1.2, zt, D), at(cs - 1.2, zt, .1), at(cs + 1.2, zt, .1));
  B.plain.color('#f0bb3a'); for (const k of [-1, 1]) { let o = null; for (let i = 0; i <= 14; i++) { const t = i / 14 * Math.PI, m = [cs + k * .42 + Math.cos(t) * .4, zb + .85 + Math.sin(t) * 1.45]; if (o) bar(o[0], o[1], m[0], m[1], .17, D + .06); o = m; } }
  const R = rng(3); for (let i = 0; i < 13; i++) { const s = cs - 1.5 + i * .25, l = 1 + R() * 1.1, d = .3 + (i % 3) * .28, c = w(L - s, d); B.plain.color(i % 2 ? Y : '#d79f2c'); B.plain.box(c[0], c[1], zb - l + .2, zb + .5, .2, .22, 0, true); }
  B.plain.color(Y); for (const [a, z0, c, z1] of [[7.2, 10, 5.7, 7.6 + 1.6], [5.4, 9.9, 4.5, 9.1], [2.6, 8.4, 1.6, 6.4], [1.9, 6.1, 1.1, 4.2], [4.2, 10.4, 3.4, 9]]) bar(a, z0, c, z1, .3, .2);
  const petal = (s, z, a, l, col) => { const P = (t, k) => at(s + Math.cos(a) * t * l + Math.sin(a) * k, z + Math.sin(a) * t * l - Math.cos(a) * k, .22); B.plain.color(col); const m = l * .36, f = (t) => Math.sin(Math.PI * t ** 1.25) ** .7 * m; for (let i = 0; i < 6; i++) { const t0 = i / 6, t1 = (i + 1) / 6, v = [P(t0, -f(t0)), P(t1, -f(t1)), P(t1, f(t1)), P(t0, f(t0))]; B.plain.quad(...v); B.plain.quad(...v.reverse()); } };
  for (const [s, z, l] of [[2.3, 9.6, .62], [5.2, 5.75, .7], [cs - 1.9, zb + .1, .72]]) for (let i = 0; i < 5; i++) petal(s, z, i * TAU / 5 + .3, l, i % 2 ? '#eec3d4' : '#f5dde6'); petal(4.3, 11.2, -1, .8, '#eebccb'); petal(1.2, 7.7, -.8, .7, '#f0cdd8');
}

export const LANDMARKS = {
  ...CANTEENS,
  529020689: (B, b) => building34(B, b, genericBuilding), 529020695: building35, 529020693: building36,
  12461401: library, 528933946: building55, 1011387988: masterFlats, 918325342: masterFlats, 528927158: building33, 528927159: building31, 528929251: admin1895,
  528910348: studentCenter, 1212174281: seismicHall, 528911746: building48, 528911745: building49, 528910355: tangyuan,
  9000: sanwenyuan, 9001: sanwenyuan, 9002: sanwenyuan, 9003: sanwenyuan, 9004: sanwenyuan, 9005: sanwenyuan,
};
