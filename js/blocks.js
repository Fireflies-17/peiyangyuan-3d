// 55 楼(计算机软件教学组团)与硕士公寓二期(25、26 斋): 按参考照片与卫星影像逐块搭建
import { ccw, dist, lerp, bbox } from './geo.js';
import { STY, K } from './materials.js';
import { prism, band, furnish } from './buildings.js';
import { sign, HEI } from './signs.js';
import { roofPx, edgesOf, along, pierced, shed, glassCanopy, colonnade } from './kit.js';

// ------------------------------------------------------------------ 55 楼: 五层主楼 + 两翼三层, 屋顶长砖梁框架, 通高玻璃入口
export function building55(B) {
  const xa = -88, xb = 29, ys = 250, yn = 270.6, H = 21.6, HW = 14.2, G = 4.3, BR = '#9c5d49', CAP = '#d9d5cb', WHT = '#e8e7e2';
  const wall = (p, q, z0, z1, holes = [], st = 'b55') => pierced(B, p, q, z0, z1, st, holes, { seed: 5, rev: '#6f4133' });
  const under = (r) => { B.plain.color('#a9a69e'); B.plain.poly([ccw(r)], G, true); };
  // 首层: 退后的玻璃与白色圆柱
  const base = (p, q, d = 2.4) => { const W = along(p, q); B.glass.color('#ffffff').kind(.85, 1.35, 2.6); B.glass.quad(W(0, 0, -d), W(W.L, 0, -d), W(W.L, G, -d), W(0, G, -d)); B.plain.color('#8b8981'); B.plain.quad(W(0, 0, -d + .04), W(W.L, 0, -d + .04), W(W.L, .5, -d + .04), W(0, .5, -d + .04)); };
  // 主楼
  const e0 = -38.6, e1 = -14.9, et = 15.2, S = [xa, ys], Sq = [xb, ys]; wall(S, Sq, G, H, [{ a: e0 - xa, b: e1 - xa, z0: G, z1: et, d: 1.6, back: 'none', rev: '#7a4a3a' }]);
  wall([xb, ys], [xb, yn], HW - 1, H); wall([xb, yn], [xa, yn], 0, H); wall([xa, yn], [xa, ys], HW - 1, H); under([[xa, ys], [xb, ys], [xb, yn], [xa, yn]]); base([-72, ys], [e0, ys]); base([e1, ys], [15, ys]);
  colonnade(B, [-72, ys], [e0, ys], 7.8, 0, G, .42, -.55, WHT); colonnade(B, [e1, ys], [15, ys], 7.8, 0, G, .42, -.55, WHT);
  const inn = [[xa + .4, ys + .4], [xb - .4, ys + .4], [xb - .4, yn - .4], [xa + .4, yn - .4]]; B.surf.color('#ffffff').kind(K.roofPale); B.surf.poly([inn], H - 1); band(B, [[xa, ys], [xb, ys], [xb, yn], [xa, yn]], H - .22, .24, .1, CAP); edgesOf(inn).forEach(([p, q]) => { B.plain.color('#b9b3a6'); B.plain.quad([...q, H - 1], [...p, H - 1], [...p, H], [...q, H]); });
  // 入口: 内凹玻璃大厅, 钢玻璃雨篷以斜杆悬吊
  { const W = along([e0, ys], [e1, ys]), L = W.L; B.glass.color('#ffffff').kind(1, 1.55, 2.2); B.glass.quad(W(0, 0, -1.6), W(L, 0, -1.6), W(L, et, -1.6), W(0, et, -1.6)); B.glass.quad(W(3.2, 0, .35), W(L - 2, 0, .35), W(L - 2, 13.4, .35), W(3.2, 13.4, .35)); for (const s of [3.2, L - 2]) { const v = [W(s, 0, -1.6), W(s, 0, .35), W(s, 13.4, .35), W(s, 13.4, -1.6)]; B.glass.quad(...(s < 5 ? v : [v[1], v[0], v[3], v[2]])); } B.metal.color('#6e7477'); B.metal.quad(W(3.2, 13.4, .35), W(L - 2, 13.4, .35), W(L - 2, 13.4, -1.6), W(3.2, 13.4, -1.6));
    glassCanopy(B, [e0, ys], [e1, ys], 5, L - 3.5, 4.5, 5.2, { ties: 1.7 }); B.plain.color('#c4c1b8'); B.plain.box((e0 + e1) / 2, ys - 3.2, 0, .32, L - 2, 5.6, 0); B.plain.box((e0 + e1) / 2, ys - 3.6, 0, .16, L, 7.4, 0); }
  // 屋顶前缘的架空长砖梁: 白色短柱承托, 两端折向两翼
  { const z0 = 23.4, z1 = 25.1, y = ys + .5, bar = (p, q) => { B.wall.color('#ffffff').kind(STY.blankbrick, dist(p, q), 2, 3); B.wall.beam([...p, z0], [...q, z0], 1.1, z1 - z0); B.plain.color(CAP); B.plain.beam([...p, z1], [...q, z1], 1.3, .2); B.plain.color('#8a5442'); };
    B.wall.color(BR); bar([xa + 6, y], [xb - 6, y]); for (const x of [xa + 6.4, xb - 6.4]) bar([x, y], [x, y - (x < 0 ? 0 : 0) + 9]);
    for (let x = xa + 10; x < xb - 8; x += 7.8) { B.plain.color(WHT); B.plain.cyl(x, y, H - .3, z0, .34, .34, 12, false); } for (let x = xa + 21.7; x < xb - 10; x += 23.4) { B.wall.color('#ffffff').kind(STY.blankbrick, 9, 2, 3); B.wall.beam([x, y, z0 + .3], [x, y + 8, z0 + .3], .5, 1); }
    for (const x of [xa + 6.4, xb - 6.4]) for (const d of [4.5, 8.6]) { B.plain.color(WHT); B.plain.cyl(x, y + d, H - 1, z0, .34, .34, 12, false); } }
  // 主楼与两翼相接处: 通高玻璃槽 + 水平砖格栅
  for (const [x, s] of [[-73.6, 1], [16.6, -1]]) { const a = s > 0 ? x - 2.6 : x - .4, b = a + 3; B.glass.color('#ffffff').kind(.7, 1.5, 2); B.glass.quad([a, ys - .12, HW], [b, ys - .12, HW], [b, ys - .12, H - .6], [a, ys - .12, H - .6]); const o = s > 0 ? a - 2.2 : b; for (let z = HW + .3; z < H + 1.6; z += .62) { B.wall.color('#ffffff').kind(STY.blankbrick, 4, 2, 3); B.wall.box(o + 1.1, ys - .15, z, z + .36, 2.2, .5, 0, true); } }
  // 屋面: 光伏与机房(影像)
  for (const [x, w] of [[-65, 9.6], [-53, 7.6], [-1.6, 7.6], [9, 9.6]]) { B.plain.color('#8f918f'); B.plain.box(x, 261, H - 1, H - .4, w, 3.4, 0); B.surf.color('#ffffff').kind(K.solar); B.surf.quad([x - w / 2, 259.4, H - .35], [x + w / 2, 259.4, H - .35], [x + w / 2, 262.6, H], [x - w / 2, 262.6, H]); }
  for (const [x, y] of [[-56, 264], [-7, 264], [14, 262]]) { B.wall.color('#ffffff').kind(STY.blankbrick, 9, 3, 2); B.wall.box(x, y, H - 1, H + 2.2, 6, 3.6, 0); B.plain.color(CAP); B.plain.box(x, y, H + 2.2, H + 2.4, 6.3, 3.9, 0); }
  // 两翼
  for (const [x0, x1, west] of [[-99, -72, 1], [15, 42, 0]]) {
    const y0 = 203.5, y1 = 273, r = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], ex = west ? x1 : x0; under(r);
    edgesOf(r).forEach(([p, q]) => {
      const inner = Math.abs(p[0] - ex) < .1 && Math.abs(q[0] - ex) < .1, L = dist(p, q), a = west ? 22.5 : L - 46.5, hs = inner ? [{ a, b: a + 24, z0: 9.4, z1: HW - .5, d: .5, mu: 1.1, mv: 4.4, glow: .7, gc: '#dfeef0' }] : [];
      wall(p, q, G, HW, hs); if (inner) { const W = along(p, q); B.metal.color('#4d6063'); for (let s = a + .2; s < a + 24; s += 1.1) { const m = W(s, 0, -.1); B.metal.box(m[0], m[1], 9.4, HW - .5, .1, .5, W.a); } }
      if (p[1] > 270 && q[1] > 270) { const W = along(p, q); B.wall.color('#ffffff').kind(STY.b55, L, H, 5); B.wall.quad(W(0, 0), W(L, 0), W(L, G), W(0, G)); return; } base(p, q, inner || p[1] < 210 ? 2.2 : .3); if (inner || p[1] < 210) colonnade(B, p, q, 7.8, 0, G, .42, -.5, WHT, inner ? (s) => (west ? s > 45 : s < 24) : null);
    });
    const ii = [[x0 + .35, y0 + .35], [x1 - .35, y0 + .35], [x1 - .35, y1 - .35], [x0 + .35, y1 - .35]]; B.surf.color('#ffffff').kind(K.roofPale); B.surf.poly([ii], HW - .9); band(B, r, HW - .22, .24, .1, CAP); B.plain.color('#b9b3a6'); edgesOf(ii).forEach(([p, q]) => B.plain.quad([...q, HW - .9], [...p, HW - .9], [...p, HW], [...q, HW]));
    furnish(B, [[[x0 + 1, y0 + 1], [x1 - 1, y0 + 1], [x1 - 1, 246], [x0 + 1, 246]]], HW - .9, 'none', west + 4); const c = west ? [-95, 250] : [37.5, 250]; for (let i = 0; i < 8; i++) { B.plain.color(i % 3 ? '#cfcec8' : '#a4a6a4'); B.plain.box(c[0] - 1.5 + (i % 2) * 3, c[1] - 5 + (i >> 1) * 3.4, HW - .9, HW + .9, 2.2, 2.2, 0); }
  }
  sign('计算机科学与技术学院', [-55, ys - .14, 4.85], [1, 0], .82, { color: '#3b3f41', font: HEI, gap: .18 });
  // 庭院: 条状草坪与铺装, 中轴两列树
  B.surf.color('#ffffff').kind(K.plaza); B.surf.poly([[[-71.5, 200], [14.5, 200], [14.5, 249.6], [-71.5, 249.6]]], .05); B.surf.kind(K.grass); const trees = [];
  for (const [x0, x1, y0, y1] of [[-66, -60, 206, 246], [-57, -51, 206, 246], [-48, -36, 203, 232], [-28, -16, 203, 232], [-9, -3, 206, 240], [0, 7, 206, 246]]) for (let y = y0; y < y1 - 3; y += 9.5) B.surf.poly([[[x0, y], [x1, y], [x1, Math.min(y1, y + 8.3)], [x0, Math.min(y1, y + 8.3)]]], .08);
  for (let y = 206; y < 233; y += 5.2) for (const [x, k] of [[-44.5, 1], [-39.5, 1], [-24.5, 1], [-19.5, 1]]) trees.push([x, y, k, .72]); for (const [x, y, k, s] of [[-63, 214, 2, .7], [-63, 226, 5, .9], [-54, 220, 4, .8], [-6, 215, 4, .8], [-6, 231, 5, .85], [3.5, 222, 2, .7], [-54, 236, 4, .75], [3.5, 238, 0, .6]]) trees.push([x, y, k, s]);
  return { clear: [[[-72, 200], [15, 200], [15, 250], [-72, 250]]], trees };
}

// ------------------------------------------------------------------ 硕士公寓二期: 每条翼由两道错位的单坡条带并成, 局部平屋面铺光伏
const EAVE = 21.1, RIDGE = 23.9, STONE = 4.1; // 首层石材 4.1 m, 其上五层各 3.4 m
/** 影像像素 -> 四边形 [檐0, 檐1, 脊1, 脊0], 逆时针 */
const quadOf = (px, h) => { const r = roofPx('zy', px, h); let a = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a > 0 ? r : [r[1], r[0], r[3], r[2]]; };
function flatWalls(B, r, z1, seed) {
  for (const [p, q] of edgesOf(r)) { const L = dist(p, q); if (L < .4) continue; const sm = L < 11, W = along(p, q); for (const [z0, zt, st] of [[0, STONE, sm ? 'granite' : 'zybase'], [STONE, z1, sm ? 'zyend' : 'zy']]) { B.wall.color('#ffffff').kind(STY[st], L, zt - z0, seed); B.wall.quad(W(0, z0), W(L, z0), W(L, zt), W(0, zt)); } }
  band(B, r, STONE - .5, .55, .16, '#cfc4ae');
}
function shedBar(B, px, { pv, seed = 3, z = EAVE, rise = RIDGE - EAVE } = {}) {
  const q = quadOf(px, z + 1), [a, b, c, d] = q; flatWalls(B, q, z, seed);
  // 山墙三角与脊侧立墙
  const tri = (p, r, zt) => { B.wall.color('#ffffff').kind(STY.blankbrick, 9, 3, 2); B.wall.tri([...p, z], [...r, z], [...zt, z + rise], null, [0, 0], [6, 0], [6, 2.8]); }; tri(b, c, c); B.wall.tri([...d, z], [...a, z], [...d, z + rise], null, [0, 0], [6, 0], [0, 2.8]); B.wall.quad([...c, z], [...d, z], [...d, z + rise], [...c, z + rise]);
  shed(B, q, z, z + rise, '#8fa3a6');
  if (pv) { const P = (s, t) => [lerp(lerp(a[0], b[0], s), lerp(d[0], c[0], s), t), lerp(lerp(a[1], b[1], s), lerp(d[1], c[1], s), t), z + rise * t + .3]; B.surf.color('#ffffff').kind(K.solar); const n = Math.round(dist(a, b) / 2.7); for (let i = 1; i < n; i++) { const s0 = i / n - .36 / n, s1 = i / n + .36 / n; B.surf.quad(P(s0, .16), P(s1, .16), P(s1, .84), P(s0, .84)); } }
}
function flatBar(B, px, { z = EAVE + .6, pv, seed = 5, gear } = {}) {
  const r = ccw(roofPx('zy', px, z)); flatWalls(B, r, z, seed); const i = prism(B, [r], z - .05, z, 'blankbrick', { ph: 0, cornice: false, roof: K.roofPale, seed }); band(B, r, z - .1, .5, .12, '#6a4438'); band(B, r, z + .38, .14, .16, '#4e5254');
  const [x0, y0, x1, y1] = bbox(r); if (pv) for (let x = x0 + 1.4; x < x1 - 1.2; x += 2.5) { B.surf.color('#ffffff').kind(K.solar); B.surf.quad([x, y0 + 1, z + .3], [x + 1.7, y0 + 1, z + .3], [x + 1.7, y1 - 1, z + .55], [x, y1 - 1, z + .55]); } if (gear) furnish(B, i, z, 'equip', seed);
}
/** 深灰金属框玻璃凸窗盒 */
function greyBox(B, p, q, s0, w, z0, z1, out = 1.5) {
  const W = along(p, q), F = '#474c50', bar = (a, b, y0, y1) => { const m = W((a + b) / 2, 0, out / 2); B.metal.color(F); B.metal.box(m[0], m[1], y0, y1, b - a, out, W.a, true); };
  bar(s0, s0 + .5, z0, z1); bar(s0 + w - .5, s0 + w, z0, z1); bar(s0, s0 + w, z1 - .7, z1); bar(s0, s0 + w, z0 - .1, z0 + .5); for (let z = z0 + 3.4; z < z1 - 1.5; z += 3.4) bar(s0 + .3, s0 + w - .3, z - .35, z + .35);
  B.glass.color('#ffffff').kind(.8, 1.45, 3.4); B.glass.quad(W(s0 + .4, z0, out - .75), W(s0 + w - .4, z0, out - .75), W(s0 + w - .4, z1, out - .75), W(s0 + .4, z1, out - .75));
  const m = W(s0 - 1.3, 0, .06); B.metal.color('#52585c'); B.metal.box(m[0], m[1], z0, z1 - 1, 2.6, .3, W.a, true); B.glass.color('#ffffff').kind(.6, 1.2, 3.4); B.glass.quad(W(s0 - 2.4, z0 + .8, .24), W(s0 - .3, z0 + .8, .24), W(s0 - .3, z1 - 1.8, .24), W(s0 - 2.4, z1 - 1.8, .24));
}
/** 浅米色石材门架与连廊 */
function stoneGate(B, pts, z = 5.2) {
  const C = '#cdbfa5'; pts.slice(0, -1).forEach((p, i) => { const q = pts[i + 1], W = along(p, q); B.plain.color(C); B.plain.beam([...p, z], [...q, z], 1.3, 1.5); B.plain.color('#dacdb4'); B.plain.beam([...p, z + 1.5], [...q, z + 1.5], 1.6, .22); B.plain.color('#b5a68b'); for (let s = 1; s < W.L - .6; s += 1.1) for (const d of [-.7, .7]) { const m = W(s, 0, d); B.plain.box(m[0], m[1], z + .2, z + 1.3, .55, .1, W.a); } });
  for (const p of pts) { B.wall.color('#ffffff').kind(STY.granite, 3, z, 2); B.wall.box(p[0], p[1], 0, z, 1.7, 1.7, 0); }
}
export function masterFlats(B, b) {
  if (b.id === 918325342) return; // 26 斋与 25 斋一并建造
  // 25 斋北翼
  shedBar(B, [[695, 205], [858, 368], [890, 330], [730, 168]]); shedBar(B, [[790, 112], [940, 268], [905, 335], [735, 158]]); shedBar(B, [[940, 268], [1055, 268], [1050, 340], [905, 335]]);
  flatBar(B, [[1055, 268], [1240, 268], [1240, 340], [1050, 340]], { gear: 1 }); shedBar(B, [[972, 410], [1255, 410], [1240, 355], [965, 355]], { pv: 1 }); flatBar(B, [[858, 368], [905, 335], [965, 345], [972, 410], [885, 412]], { z: 17.7 });
  flatBar(B, [[1122, 475], [1170, 475], [1170, 412], [1258, 412], [1262, 650], [1195, 650], [1122, 628]], { seed: 8 });
  // 中翼
  shedBar(B, [[932, 806], [1255, 806], [1240, 752], [925, 752]], { pv: 1 }); shedBar(B, [[920, 670], [1055, 670], [1055, 738], [925, 738]]); flatBar(B, [[1055, 672], [1240, 672], [1240, 738], [1055, 738]], { gear: 1 }); flatBar(B, [[797, 680], [920, 680], [920, 785], [797, 785]], { pv: 1 });
  shedBar(B, [[412, 478], [703, 765], [742, 712], [440, 440]]); shedBar(B, [[640, 528], [797, 680], [740, 712], [595, 565]]); flatBar(B, [[448, 425], [497, 385], [640, 528], [595, 565]], { gear: 1 }); flatBar(B, [[703, 765], [742, 712], [797, 690], [797, 806], [735, 806]], { z: 14.3 });
  // 西翼
  flatBar(B, [[246, 664], [418, 488], [470, 545], [322, 692]], { z: 18.3 }); shedBar(B, [[135, 738], [325, 945], [355, 912], [165, 705]]); shedBar(B, [[345, 985], [405, 1025], [437, 985], [372, 935]]); shedBar(B, [[318, 755], [492, 935], [440, 972], [275, 792]]); flatBar(B, [[178, 695], [215, 660], [318, 755], [275, 795]], { gear: 1 });
  // 26 斋
  shedBar(B, [[640, 1165], [780, 1040], [822, 1078], [680, 1210]]); shedBar(B, [[735, 1268], [880, 1130], [830, 1080], [682, 1222]]); shedBar(B, [[925, 995], [1110, 995], [1105, 1065], [920, 1065]]); flatBar(B, [[820, 995], [925, 995], [920, 1078], [822, 1078]], { pv: 1 }); flatBar(B, [[1110, 995], [1255, 995], [1255, 1064], [1105, 1064]], { gear: 1 });
  shedBar(B, [[925, 1132], [1267, 1132], [1252, 1078], [920, 1078]], { pv: 1 }); flatBar(B, [[830, 1082], [920, 1078], [925, 1132], [880, 1132]], { z: 17.7 }); flatBar(B, [[1140, 1195], [1195, 1195], [1195, 1132], [1280, 1132], [1280, 1325], [1140, 1320]], { seed: 9 });
  shedBar(B, [[970, 1365], [1130, 1365], [1120, 1436], [960, 1436]]); flatBar(B, [[1130, 1367], [1255, 1367], [1255, 1436], [1120, 1436]], { gear: 1 }); shedBar(B, [[950, 1523], [1268, 1523], [1255, 1455], [940, 1455]]);
  // 灰色凸窗盒: 设在形体转折与长立面近端
  const box = (px, s, w, z0 = 10.9) => { const q = quadOf(px, EAVE + 1); greyBox(B, q[0], q[1], s, w, z0, 22.4); }; box([[950, 1523], [1268, 1523], [1255, 1455], [940, 1455]], 27, 3.6); box([[135, 738], [325, 945], [355, 912], [165, 705]], 25, 4.2, 7.5); box([[932, 806], [1255, 806], [1240, 752], [925, 752]], 3.6, 4.6, 7.5); box([[925, 995], [1110, 995], [1105, 1065], [920, 1065]], 14, 4.6, 7.5); box([[695, 205], [858, 368], [890, 330], [730, 168]], 18, 4.4, 7.5); box([[735, 1268], [880, 1130], [830, 1080], [682, 1222]], 15, 4.4, 7.5);
  // 组团出入口的石材门架
  stoneGate(B, [[-320, -341.5], [-320, -345.5], [-320, -358], [-320, -362]]); stoneGate(B, [[-409.5, -363], [-405, -368], [-397, -376.5], [-393, -381]]);
}
