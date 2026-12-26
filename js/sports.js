// 综合体育馆与游泳馆: 筒拱与锥柱、锯齿状弧拱、直纹锥拱屋面、挑砖墙、环抱庭院的白色长廊
import { ccw, dist, lerp } from './geo.js';
import { STY, K } from './materials.js';
import { wallRing, prism, fins } from './buildings.js';
import { along, pierced } from './kit.js';

const CONC = '#d3cec2', GREY = '#a9a59c', IRON = '#34332f', PI = Math.PI;
const X0 = 463.2, XN = 508.4, XF = 518, Y3 = 577.8, Y2 = 549.6, Y1 = 529.4, YG = 527.4, YB = 510.6, Y0 = 481.4; // 北跨 / 中北跨 / 砖筒缝 / 中南跨 / 南跨
const OVER = 4.8; // 首层柱廊高

const vault = (B, f, ns, nt, tint = '#ffffff') => { B.surf.color(tint).kind(K.vault); B.surf.surf(f, ns, nt); };
/** 两条轮廓线之间的错缝分格玻璃: top/bot 为 x 的函数, 面朝 dir(±1) 的 y 方向 */
function archGlass(B, x0, x1, y, bot, top, dir, n = 16, mu = 1.06, mv = -1.7) {
  B.glass.color('#ffffff').kind(1, mu, mv); const P = (x, z) => [x, y, z];
  for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n), q = [[a, bot(a)], [b, bot(b)], [b, top(b)], [a, top(a)]]; if (q[2][1] - q[1][1] < .02 && q[3][1] - q[0][1] < .02) continue; const v = dir < 0 ? q : [q[1], q[0], q[3], q[2]]; B.glass.quad(...v.map(p => P(...p)), v.map(p => [(p[0] - x0) + .02, p[1]])); }
}
/** 混凝土锥柱: 下段近圆柱, 上段收至拱脚 */
function cone(B, x, y, zt, r, rt, zk, i) { B.wall.color('#dcdee0').kind(STY.concrete, 40, 40, i); B.wall.cyl(x, y, 0, zk, r, r * .95, 26, false); B.wall.cyl(x, y, zk, zt, r * .95, rt, 26, false); }

export function sportsCentre(B) {
  const p1 = northHall(B); arcHalls(B); westFront(B); eastHall(B); gallery(B); pool(B); return northCourt(B, p1);
}

/** 北跨: 7 个南北向筒拱, 8 根锥柱, 拱窗与下方梯形窗, 再下为 V 形砖墙 */
function northHall(B) {
  const N = 7, w = (XN - X0) / N, a = w / 2, zs = 19.4, b = 3.95, zg = 14.7, x = (i) => X0 + w * i, top = (cx, k = 0) => (v) => zs + (b - k) * Math.sqrt(Math.max(0, 1 - ((v - cx) / (a - k)) ** 2)), R = (z) => z < 6.4 ? 3.1 : lerp(2.95, .55, (z - 6.4) / (zs - 6.4));
  // 砖墙: 东端平顶体量较低
  B.wall.color('#ffffff').kind(STY.blankbrick, w * N, 19, 4); B.wall.quad([XN, Y3, 0], [X0, Y3, 0], [X0, Y3, zg], [XN, Y3, zg]); B.wall.quad([X0, Y2, 0], [XN, Y2, 0], [XN, Y2, zs - 1.4], [X0, Y2, zs - 1.4]);
  prism(B, [[[XN, Y2], [XF, Y2], [XF, Y3], [XN, Y3]]], 0, 15, 'blankbrick', { roof: K.vault, seed: 5, trim: CONC, ph: .5 });
  for (let i = 0; i < N; i++) {
    const cx = x(i) + a, z = top(cx), zi = top(cx, .42), T = (s) => cx - a * Math.cos(PI * s), Z = (s) => zs + b * Math.sin(PI * s), Ti = (s) => cx - (a - .42) * Math.cos(PI * s), Zi = (s) => zs + (b - .42) * Math.sin(PI * s);
    vault(B, (s, t) => [T(s), lerp(Y2 - .5, Y3 + 1.7, t), Z(s)], 14, 2);
    for (const [y, d] of [[Y3 + 1.7, 1], [Y2 - .5, -1]]) { B.plain.color(GREY); B.plain.surf((s, t) => [lerp(T(s), Ti(s), t), y, lerp(Z(s), Zi(s), t)], 14, 1, d > 0); B.plain.color('#8f8b82'); B.plain.surf((s, t) => [Ti(s), lerp(y, d > 0 ? Y3 : Y2, t), Zi(s)], 14, 1, d < 0); }
    archGlass(B, cx - a + .42, cx + a - .42, Y3 + .25, () => zs, zi, 1); archGlass(B, cx - a + .42, cx + a - .42, Y2 - .06, () => zs - 1.4, zi, -1);
    // 梯形窗: 两侧边即锥柱轮廓
    archGlass(B, cx - a, cx + a, Y3 + .25, () => zg, () => zs - .5, 1, 1); B.metal.color(IRON); B.metal.beam([cx - a, Y3 + .42, zs - .45], [cx + a, Y3 + .42, zs - .45], .42, .5); B.metal.beam([cx - a, Y3 + .36, zg - .1], [cx + a, Y3 + .36, zg - .1], .3, .22);
  }
  for (let i = 0; i <= N; i++) { cone(B, x(i), Y3 + .9, zs + .1, 3.12, .56, 6.4, i); B.plain.color(CONC); B.plain.box(x(i), Y3 + .9, zs - .1, zs + .45, 1.2, 1.5, 0); }
  // 山墙端部与压顶
  for (const [X, s] of [[X0, -1], [XN, 1]]) { B.plain.color(CONC); B.plain.box(X + s * .12, (Y2 + Y3) / 2, 18.5, 19.5, .5, Y3 - Y2 + .4, 0); }
  // 东端山墙: 梯形高窗(照片 09)
  { const W = along([XN + .02, Y2], [XN + .02, Y3]), L = W.L; B.wall.color('#ffffff').kind(STY.white, L, 6, 2); B.wall.quad(W(0, 14.6), W(L, 14.6), W(L, 19), W(0, 19)); B.glass.color('#ffffff').kind(1, 2, 2); B.glass.quad(W(5, 15.4, .06), W(L - 5, 15.4, .06), W(L - 1.6, 18.6, .06), W(1.6, 18.6, .06)); }
  // 外挂钢梯与检修门(自东数第五根锥柱)
  const c = x(2), y = Y3 + .9; B.metal.color('#4a4a48'); B.metal.box(c, y + 3.15, 6.5, 8.8, 1.5, .5, 0); B.plain.color('#c9ccca'); B.plain.box(c, y + 3.42, 6.6, 8.6, 1.1, .06, 0);
  B.metal.color('#4d4f50'); B.metal.box(c, y + 3.9, 6.3, 6.46, 2, 1.5, 0, true); B.metal.beam([c + 1, y + 4.1, 6.2], [c + 8, y + 4.1, 2.1], 1, .2); for (const d of [3.65, 4.55]) for (const h of [.5, 1]) B.metal.beam([c + 1, y + d, 6.4 + h], [c + 8, y + d, 2.3 + h], .05, .05); for (let k = 0; k <= 5; k++) B.metal.box(c + 1 + k * 1.4, y + 4.6, 0, 7.3 - k * .82, .08, .08, 0);
}

/** 三跨东西向弧拱: 横剖面为缓弧, 沿长向一段段起翘, 段间立面为高侧窗(朝东) */
function arcHalls(B) {
  for (const [y0, y1, xe, z, rise, n, pv, tooth] of [[Y1, Y2, 501.2, 16, 3.1, 6, [2, 3], .8], [YB, YG, 498, 13.4, 3.3, 5, [3, 4], .85], [Y0, YB, 497, 18.2, 3.3, 5, [], 1.05]]) {
    const w = (xe - X0) / n, arcZ = (s) => z - .5 + rise * Math.sin(PI * s) ** .82, up = (s, t) => t * tooth * (.75 + .5 * Math.sin(PI * s));
    for (let i = 0; i < n; i++) {
      const xa = X0 + w * i - (i ? 0 : .5), xb = X0 + w * (i + 1), f = (s, t) => [lerp(xb, xa, t), lerp(y0 - .3, y1 + .3, s), arcZ(s) + up(s, 1 - t)]; vault(B, f, 18, 2);
      if (pv.includes(i)) { B.surf.color('#ffffff').kind(K.solar); const g = (s, t) => { const p = f(lerp(.12, .88, s), lerp(.12, .86, t)); return [p[0], p[1], p[2] + .14]; }; B.surf.surf(g, 14, 1); }
      // 段间弧形高侧窗 + 两端三角封口
      B.glass.color('#ffffff').kind(.8, 1.4, 4); B.glass.surf((s, t) => { const p = f(1 - s, 0); return [p[0], p[1], p[2] - (up(1 - s, 1)) * t]; }, 18, 1, true); B.plain.color(CONC); for (let k = 0; k < 18; k++) { const A = f(k / 18, 0), C = f((k + 1) / 18, 0); B.plain.quad([A[0] + .02, A[1], A[2] - .22], [C[0] + .02, C[1], C[2] - .22], C, A); }
      for (const [s, d] of [[0, -1], [1, 1]]) { const p = f(s, 0), q = f(s, 1), v = [[q[0], q[1], z - 1.4], [p[0], p[1], z - 1.4], p, q]; B.plain.color('#8f8b84'); B.plain.quad(...(d < 0 ? v : [v[1], v[0], v[3], v[2]])); }
    }
    // 西端弧形封檐
    B.plain.color('#c9c4b8'); B.plain.surf((s, t) => [X0 - .1, lerp(y1, y0, s), lerp(z - .7, arcZ(1 - s) - .05, t)], 20, 1); B.plain.surf((s, t) => [xe - .03, lerp(y0, y1, s), lerp(z - .7, arcZ(s), t)], 20, 1);
    B.plain.color(CONC); B.plain.surf((s, t) => [X0 - .52, lerp(y1 + .3, y0 - .3, s), arcZ(1 - s) - .45 * (1 - t)], 20, 1); B.plain.surf((s, t) => [lerp(X0 - .52, X0, t), lerp(y0 - .3, y1 + .3, s), arcZ(s) - .45], 20, 1);
    B.wall.color('#ffffff').kind(STY.blankbrick, 40, z, 3); B.wall.quad([X0, y0, OVER], [xe, y0, OVER], [xe, y0, z], [X0, y0, z]); B.wall.quad([xe, y0, 9], [xe, y1, 9], [xe, y1, z], [xe, y0, z]); B.wall.quad([xe, y1, OVER], [X0, y1, OVER], [X0, y1, z], [xe, y1, z]);
    B.plain.color(CONC); for (const y of [y0, y1]) B.plain.box((X0 + xe) / 2, y, z - .7, z + .05, xe - X0, .3, 0);
  }
}

/** 西立面: 挑砖凸点墙悬于柱廊之上, 混凝土压顶随各跨高低跌落, 第二、三跨间嵌一道弧形砖筒 */
function westFront(B) {
  const P = [[Y3, Y2, 18.6], [Y2, Y1, 16], [YG, YB, 13.4], [YB, Y0, 18.2]];
  for (const [a, b, z] of P) {
    B.wall.color('#ffffff').kind(STY.corbel, Math.abs(a - b), z, 2); B.wall.quad([X0, a, OVER], [X0, b, OVER], [X0, b, z], [X0, a, z], [[-a, OVER], [-b, OVER], [-b, z], [-a, z]]);
    B.plain.color(CONC); B.plain.box(X0 - .1, (a + b) / 2, z - .55, z + .1, .5, a - b + .3, 0);
  }
  B.plain.color(CONC); for (const [y, z0, z1] of [[Y2, 15.5, 19.4], [Y1, 11.8, 16], [YG, 11.8, 13.4], [YB, 12.9, 18.2]]) B.plain.box(X0 - .1, y, z0, z1, .5, .55, 0); B.plain.box(X0 - .1, (Y1 + YG) / 2, 11.5, 12.1, .5, Y1 - YG + .5, 0);
  { const m = (Y1 + YG) / 2, r = (Y1 - YG) / 2; B.wall.color('#ffffff').kind(STY.blankbrick, 4, 12, 3); B.wall.surf((s, t) => { const a = PI * s; return [X0 + .1 + r * 1.3 * Math.sin(a), m + r * Math.cos(a), lerp(OVER, 11.6, t)]; }, 10, 1, false, (s, t) => [s * 3.4, lerp(OVER, 11.6, t)]); B.plain.color('#54372d'); B.plain.box(X0 + .3, m, 5.6, 10.8, .9, 1.1, 0); }
  // 首层柱廊
  const xr = X0 + 2, W = along([xr, Y3], [xr, Y0]); B.wall.color('#e2dccf').kind(STY.concrete, W.L, 5, 2); B.wall.quad(W(0, 0), W(W.L, 0), W(W.L, OVER), W(0, OVER));
  B.plain.color('#b9b4a8'); B.plain.quad([X0, Y0, OVER], [X0, Y3, OVER], [xr, Y3, OVER], [xr, Y0, OVER]); B.plain.color('#b4aea2'); B.plain.box(X0 + .6, (Y0 + Y3) / 2, 0, .45, 3.2, Y3 - Y0, 0);
  for (let s = 1; s < W.L - 11; s += 13.6) {
    B.glass.color('#ffffff').kind(.9, 1.4, 1.6); B.glass.quad(W(s, .95, .06), W(s + 10.6, .95, .06), W(s + 10.6, 4.1, .06), W(s, 4.1, .06)); B.plain.color('#24211f'); B.plain.quad(W(s + 11.4, .45, .06), W(s + 12.8, .45, .06), W(s + 12.8, 3.4, .06), W(s + 11.4, 3.4, .06));
    for (const k of [-.5, 11, 13.1]) { const c = W(s + k, 0, 1.5); B.plain.color('#cfc7b6'); B.plain.box(c[0], c[1], 0, OVER, 1.1, .85, 0); }
    const c = W(s + 5.3, 0, 1.35); B.plain.color('#c5bdae'); B.plain.box(c[0], c[1], 0, .9, .7, 10.4, 0);
  }
}

/** 公共大厅: 平缓的大曲面, 南端收成数道波浪 */
function eastHall(B) {
  const hx0 = 497, hx1 = 527.4, Z = (s, t) => 12.6 + 1.3 * Math.sin(PI * s) + (1 - s) * .5 + Math.exp(-t * 3.4) * Math.sin(t * PI * 9) * 1.05 * (1 - s) ** .6;
  wallRing(B, ccw([[hx0, Y0], [517, Y0], [525, 497], [525, Y2], [hx0, Y2]]), 0, 12.4, 'white', 73);
  const xe = (t) => { const y = lerp(Y0 - .4, Y2 + .2, t); return y < 497 ? lerp(518.4, hx1 + .6, Math.max(0, (y - Y0) / (497 - Y0))) : hx1 + .6; };
  vault(B, (s, t) => [lerp(hx0 - .2, xe(t), s), lerp(Y0 - .4, Y2 + .2, t), Z(s, t)], 12, 60); B.plain.color(CONC); B.plain.surf((s, t) => [lerp(hx0, xe(0), s), Y0 - .4, lerp(11.6, Z(s, 0), t)], 12, 1);
}

/** 东侧白色长廊: 二层通长条窗, 首层砖墙退后; 北段为架空跑道; 南段折转并环抱庭院 */
function gallery(B) {
  const x0 = 518.6, x1 = 529.2, yn = 636.2, zb = 8.4, zt = 15.2, WHT = '#e4e1d9';
  const strip = (W, z0, z1) => { const h = []; for (let s = 1.6; s < W.L - 3; s += 3.6) h.push({ a: s, b: s + 3.2, z0, z1, d: .35, mu: 1.6, mv: 3, rev: '#cfcbc1', glow: .85 }); return h; };
  // 主体
  { const p = [x1, 497], q = [x1, yn], W = along(p, q); pierced(B, p, q, zb, zt, 'white', strip(W, 10.4, 13.2), { rev: '#cfcbc1' }); B.plain.color(WHT); B.plain.box(x1 + .2, (497 + yn) / 2, zt - .25, zt + .15, .5, yn - 497, 0); }
  { const p = [518.4, Y0], q = [x1, 497]; pierced(B, p, q, 0, zt, 'white', [{ a: 2, b: 7, z0: 10.4, z1: 13.2, mu: 1.6, mv: 3, rev: '#cfcbc1' }, { a: 9, b: 16, z0: 10.4, z1: 13.2, mu: 1.6, mv: 3, rev: '#cfcbc1' }, { a: 5, b: 9, z0: 0, z1: 3.4, mu: 1.3 }], { rev: '#cfcbc1' }); }
  { const W = along([526, 497], [526, Y3]); B.wall.color('#ffffff').kind(STY.blankbrick, W.L, 9, 6); B.wall.quad(W(0, 0), W(W.L, 0), W(W.L, zb), W(0, zb)); for (let s = 4; s < W.L - 6; s += 9) { B.glass.color('#ffffff').kind(.9, 1.5, 2.6); B.glass.quad(W(s, .4, .06), W(s + 6, .4, .06), W(s + 6, 4, .06), W(s, 4, .06)); } }
  B.plain.color('#c9c5bb'); B.plain.poly([[[x0, 497], [x1, 497], [x1, yn], [x0, yn]]], zb, true);
  wallRing(B, [[x1, yn], [x0, yn]].concat([[x0, Y3], [x0, Y3]]).slice(0, 3), zb, zt, 'white', 4); { const W = along([x1, yn], [x0, yn]); B.glass.color('#ffffff').kind(.9, 2, 3); B.glass.quad(W(1, 9.4, .06), W(W.L - 1, 9.4, .06), W(W.L - 1, 14.2, .06), W(1, 14.2, .06)); }
  B.surf.color('#ffffff').kind(K.vault); B.surf.poly([ccw([[x0 - .4, 497], [x1 + .3, 497], [x1 + .3, yn + .3], [x0 - .4, yn + .3]])], zt + .02); B.surf.poly([ccw([[518.4, Y0], [x1, 497], [x0 - .4, 497], [514, Y0]])], zt + .02);
  // 屋面沿东缘的方形采光齿
  for (let y = 500; y < yn - 2; y += 3.1) { B.plain.color('#58595a'); B.plain.quad([x1 - 1.7, y, zt + .06], [x1 - .5, y, zt + .06], [x1 - .5, y + 1.7, zt + .06], [x1 - 1.7, y + 1.7, zt + .06]); }
  for (let y = Y3 + 6; y < yn; y += 14) for (const s of [-1, 1]) { B.plain.color(CONC); B.plain.beam([524 - s * .7, y, 0], [524 + s * 3.8, y, zb - .5], .8, .8); }
  prism(B, [[[520, yn - 9], [528, yn - 9], [528, yn - 1.5], [520, yn - 1.5]]], 0, zb, 'white', { ph: 0, cornice: false, seed: 9 });
  // 看台雨棚
  B.plain.color(WHT); B.plain.box(532, 515, 8.6, 9.3, 7, 25, 0, true); B.glass.color('#ffffff').kind(.3, 2.4, 2.4); B.glass.box(532, 515, 9.3, 9.42, 4.4, 20, 0); B.plain.color('#b9b4a9'); for (let i = 0; i < 5; i++) B.plain.box(530.6 + i * 1.1, 512, 0, .9 - i * .18, 1.1, 44, 0);
  // 环抱庭院的弧形体量: 东侧大拱门通向操场, 西端露砖
  const H = 11, outE = [[519.6, 432], [520.2, 456], [518.4, Y0]], ringIn = [[463.6, 472]], arcP = Array.from({ length: 15 }, (_, i) => { const a = PI / 2 - PI * i / 14; return [496.6 + 17 * Math.cos(a), 455.7 + 16.3 * Math.sin(a)]; }), sw = Array.from({ length: 7 }, (_, i) => { const a = PI / 2 * i / 6; return [453.8 + 12 * Math.sin(a), 439.4 - 11.4 * Math.cos(a)]; });
  const court = [...ringIn, ...arcP, ...sw.reverse()]; // 自西北沿庭院内缘至西南
  for (const [p, q] of court.slice(0, -1).map((p, i) => [p, court[i + 1]])) { if (dist(p, q) < .05) continue; const out = p[0] > 497; B.wall.color('#ffffff').kind(STY[out ? 'white' : 'blankbrick'], dist(p, q), H, 5); B.wall.quad([...p, 3.8], [...q, 3.8], [...q, H], [...p, H]); B.glass.color('#ffffff').kind(.95, 1.3, 3.8); B.glass.quad([...p, 0], [...q, 0], [...q, 3.8], [...p, 3.8]); }
  B.plain.color(CONC); for (let i = 0; i < court.length - 1; i++) B.plain.beam([...court[i], 3.7], [...court[i + 1], 3.7], .9, .4); for (let i = 0; i < court.length - 1; i++) B.plain.beam([...court[i], H - .3], [...court[i + 1], H - .3], .5, .7);
  pierced(B, [453.8, 428], [453.8, 420], 0, H, 'corbel', [{ a: 2, b: 5.4, z0: 0, z1: 3.2, mu: 1.2 }]); pierced(B, [463.2, Y0], [463.6, 472], 0, H, 'blankbrick', [{ a: 2, b: 7, z0: .4, z1: 3.6 }]);
  // 东立面: 拱门
  { const p = outE[0], q = outE[2], W = along(p, q), L = W.L, a0 = 8, a1 = 40, zA = (s) => 3.4 + 3.4 * Math.sqrt(Math.max(0, 1 - ((s - (a0 + a1) / 2) / ((a1 - a0) / 2)) ** 2)) * 1; B.wall.color('#ffffff').kind(STY.white, L, zt, 3); const st = [0, a0, ...Array.from({ length: 21 }, (_, i) => lerp(a0, a1, (i + .5) / 21)), a1, L];
    for (let i = 0; i < st.length - 1; i++) { const a = st[i], b = st[i + 1], inA = a >= a0 && b <= a1; B.wall.quad(W(a, inA ? zA(a) : 0), W(b, inA ? zA(b) : 0), W(b, zt), W(a, zt), [[a, 0], [b, 0], [b, zt], [a, zt]]); if (inA) { B.plain.color('#c4c0b6'); B.plain.quad(W(a, zA(a), -5), W(b, zA(b), -5), W(b, zA(b)), W(a, zA(a))); B.glass.color('#ffffff').kind(.9, 1.6, 3); B.glass.quad(W(a, 0, -5), W(b, 0, -5), W(b, zA(b), -5), W(a, zA(a), -5)); } }
    for (const s of [a0, a1]) { B.plain.color('#c4c0b6'); const v = [W(s, 0, -5), W(s, 0), W(s, zA(s)), W(s, zA(s), -5)]; B.plain.quad(...v); B.plain.quad(...v.reverse()); } }
  prism(B, [[[513, 432], [519.6, 432], [520.2, 456], [518.4, Y0], [514.6, Y0], [515, 456], [514, 440]]], H - .2, zt, 'white', { roof: K.vault, ph: .4, cornice: false, trim: WHT, seed: 6 });
  B.surf.color('#ffffff').kind(K.vault); B.surf.poly([ccw([...court, [453.8, 420], [519.4, 420], [519.6, 432], [520.2, 456], [518.4, Y0], [463.2, Y0]])], H + .02); B.plain.color(CONC); B.plain.box(486, 420.2, H - .4, H + .5, 65, .5, 0);
  B.wall.color('#ffffff').kind(STY.white, 12, H, 3); B.wall.quad([519.4, 420, 0], [519.6, 432, 0], [519.6, 432, H], [519.4, 420, H]); prism(B, [Array.from({ length: 16 }, (_, i) => [521.6 + 2.6 * Math.cos(i / 16 * 2 * PI), 427.5 + 4.4 * Math.sin(i / 16 * 2 * PI)])], 0, 9.4, 'white', { ph: .3, roof: K.vault, cornice: false, trim: WHT, seed: 7 });
}

/** 游泳馆: 南端 5 个大拱、北端 4 个错半跨的小拱, 其间为直纹面; 南面椭圆窗, 西墙一片凹陷的挑砖曲面 */
function pool(B) {
  const x0 = 453.6, x1 = 520.4, y0 = 379.6, y1 = 420, n = 5, w = (x1 - x0) / n, a = w / 2, zs = 12.2, bS = 5.1, bN = 2.6, low = 4.1;
  const S = (x) => { const u = ((x - x0) / w) % 1; return Math.sin(Math.acos(Math.min(1, Math.max(-1, 2 * u - 1)))); }, N = (x) => { const u = (x - x0) / w - .5; return u < 0 || u > n - 1 ? 0 : Math.sin(Math.acos(2 * (u % 1) - 1)); };
  const Z = (x, t) => zs - .7 * Math.sin(PI * t) + lerp(bS * S(x), bN * N(x), t);
  for (let i = 0; i < n * 2; i++) { const xa = x0 + a * i + 1e-4, xb = x0 + a * (i + 1) - 1e-4, sp = (s) => lerp(xa, xb, i % 2 ? 1 - Math.cos(s * PI / 2) : Math.sin(s * PI / 2)), sq = (s) => { const k = i % 2 ? s : s; return sp(k); }; vault(B, (s, t) => [sq(s), lerp(y0 - 2.4, y1 + .7, t), Z(sq(s), t)], 10, 12); }
  for (const [y, z] of [[y1, zs]]) { B.wall.color('#ffffff').kind(STY.blankbrick, x1 - x0, z, 3); B.wall.quad([x1, y, 0], [x0, y, 0], [x0, y, z], [x1, y, z]); }
  // 南面: 椭圆窗(下半落在两锥柱之间)、V 形砖墙、贴地小窗
  B.wall.color('#ffffff').kind(STY.blankbrick, x1 - x0, zs, 4); B.wall.quad([x0, y0, 0], [x1, y0, 0], [x1, y0, zs - low - .2], [x0, y0, zs - low - .2], [[0, 0], [67, 0], [67, zs - low], [0, zs - low]]);
  for (let i = 0; i < n; i++) {
    const cx = x0 + w * (i + .5), e = (k) => (x) => Math.sqrt(Math.max(0, 1 - ((x - cx) / (a - k)) ** 2)), T = (s, k = 0) => cx - (a - k) * Math.cos(PI * s), up = (s, k = 0) => zs + (bS - k) * Math.sin(PI * s);
    archGlass(B, cx - a + .5, cx + a - .5, y0 - .25, () => zs, (x) => zs + (bS - .5) * e(.5)(x), -1, 22, 1.25, -1.9); archGlass(B, cx - a + .5, cx + a - .5, y0 - .25, (x) => zs - low * e(.5)(x), () => zs, -1, 22, 1.25, -1.9);
    { const m = 22; B.wall.color('#ffffff').kind(STY.blankbrick, w, zs, 4); for (let k = 0; k < m; k++) { const p = lerp(cx - a, cx + a, k / m), q = lerp(cx - a, cx + a, (k + 1) / m), zp = zs - low * e(.5)(p), zq = zs - low * e(.5)(q); B.wall.quad([p, y0 - .2, zs - low - .3], [q, y0 - .2, zs - low - .3], [q, y0 - .2, zq], [p, y0 - .2, zp], [[p, 0], [q, 0], [q, zq], [p, zp]]); B.metal.color(IRON); if (Math.abs((p + q) / 2 - cx) < a - .5) B.metal.quad([p, y0 - .42, zp - .16], [q, y0 - .42, zq - .16], [q, y0 - .42, zq + .06], [p, y0 - .42, zp + .06]); } }
    B.metal.color(IRON); B.metal.beam([cx - a, y0 - .45, zs - .2], [cx + a, y0 - .45, zs - .2], .35, .42);
    B.plain.color(GREY); B.plain.surf((s, t) => [lerp(T(s), T(s, .5), t), y0 - 2.4, lerp(up(s), up(s, .5), t)], 20, 1); B.plain.color('#8f8b82'); B.plain.surf((s, t) => [T(s, .5), lerp(y0 - 2.4, y0, t), up(s, .5)], 20, 1, true);
    B.glass.color('#bfe6e2').kind(1, 1.1, 2.4); B.glass.quad([cx - 2.2, y0 - .1, .5], [cx + 2.2, y0 - .1, .5], [cx + 2.2, y0 - .1, 2.9], [cx - 2.2, y0 - .1, 2.9]); B.plain.color('#c9c4b8'); B.plain.beam([cx - 3, y0 - .3, 2.9], [cx + 3, y0 - .3, 2.9], .5, .3);
    // 北端小拱窗
    if (i < n - 1) { const c = x0 + w * (i + 1); archGlass(B, c - a, c + a, y1 + .3, () => zs - .6, (x) => zs + (bN - .25) * Math.sqrt(Math.max(0, 1 - ((x - c) / a) ** 2)), 1, 16, 1.3, 3); }
  }
  for (let i = 0; i <= n; i++) { cone(B, x0 + w * i, y0 - 1.1, zs + .1, 4.1, .62, 1.6, i); B.plain.color(CONC); B.plain.box(x0 + w * i, y0 - 1.1, zs - .1, zs + .4, 1.3, 2.6, 0); }
  // 西墙: 凹入的碟形挑砖面
  const D = (y, z) => { const r = Math.hypot((y - 398) / 9.5, (z - 3.6) / 5.6); return r < 1 ? 1.35 * Math.cos(r * PI / 2) ** 1.1 : 0; }, top = (y) => zs - .7 * Math.sin(PI * (y - y0) / (y1 - y0));
  B.wall.color('#ffffff').kind(STY.corbel, y1 - y0, zs, 5); B.wall.surf((s, t) => { const y = lerp(y1, y0, s), z = top(y) * t; return [x0 + D(y, z), y, z]; }, 64, 26, false, (s, t, p) => [-p[1], p[2]]);
  B.wall.color('#ffffff').kind(STY.white, y1 - y0, zs, 5); for (let i = 0; i < 12; i++) { const p = lerp(y0, y1, i / 12), q = lerp(y0, y1, (i + 1) / 12); B.wall.quad([x1, p, 0], [x1, q, 0], [x1, q, top(q)], [x1, p, top(p)]); B.plain.color(CONC); for (const [X, s] of [[x0, -1], [x1, 1]]) B.plain.beam([X + s * .12, p, top(p) - .55], [X + s * .12, q, top(q) - .55], .6, .6); }
  fins(B, [x1, y0 + 3], [x1, y1 - 2], .5, 9.6, 2.1, .3, .7, '#e4e1d9'); B.glass.color('#ffffff').kind(.8, 2.1, 3); B.glass.quad([x1 + .06, y0 + 4, .8], [x1 + .06, y1 - 3, .8], [x1 + .06, y1 - 3, 8.8], [x1 + .06, y0 + 4, 8.8]);
}

/** 北广场: 层层砖砌大台阶、折线形高墙、浅色斜面 */
function northCourt(B) {
  const zig = [[452.5, 610.8], [474, 620], [477, 612.6], [490.2, 620.9], [493.4, 612.8], [508.6, 625.8], [513, 617]];
  for (let i = 0; i < zig.length - 1; i++) { const p = zig[i], q = zig[i + 1], L = dist(p, q), a = Math.atan2(q[1] - p[1], q[0] - p[0]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], h = [8.4, 8.4, 7.4, 7.4, 6.2, 6.2][i]; B.wall.color('#ffffff').kind(STY.blankbrick, L, h, i); B.wall.box(...m, 0, h, L + 1, 1.7, a); B.plain.color('#c5bbae'); B.plain.box(...m, h, h + .16, L + 1.2, 1.95, a); }
  { const q = [[456, 609.6], [468.6, 613.4], [473.8, 604.6], [461, 597.6]], Z = [.35, .35, 2.2, 2.2], P = q.map((p, i) => [...p, Z[i]]), F = q.map(p => [...p, 0]); B.plain.color('#dcd8ce'); B.plain.quad(P[3], P[2], P[1], P[0]); B.plain.color('#5a4640'); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; B.plain.quad(F[j], F[i], P[i], P[j]); } }
  // 台阶: 东高西低, 逐级错落
  for (const [x0, x1, y0, n, up] of [[503.6, 517.6, 583, 13, .42], [492, 503.6, 588, 9, .4], [482, 492, 594, 5, .38]]) for (let k = 0; k < n; k++) { const h = up * (n - k), y = y0 + k * 1.25; B.wall.color('#ffffff').kind(STY.blankbrick, 12, h, 4); B.wall.box((x0 + x1) / 2, y, 0, h - .1, x1 - x0, 1.25, 0); B.plain.color(k % 2 ? '#a9988c' : '#9d8c80'); B.plain.box((x0 + x1) / 2, y, h - .1, h, x1 - x0 + .1, 1.29, 0); }
  B.wall.color('#ffffff').kind(STY.blankbrick, 12, 6, 4); B.wall.box(510.6, 580.6, 0, 5.4, 14, 3.4, 0); B.plain.color('#a9988c'); B.plain.box(510.6, 580.6, 5.4, 5.55, 14, 3.4, 0);
  for (const [x, y, w, d] of [[474, 598, 12, 5], [478, 601, 14, 4]]) { B.plain.color('#9d8c80'); B.plain.box(x, y, 0, .4, w, d, .1); }
  return { clear: [[[450, 579], [530, 579], [530, 640], [450, 628]], [[461, 440], [514, 440], [514, 473], [461, 473]].map(p => p), [[526, 480], [538, 480], [538, 580], [526, 580]]], trees: [[470, 466, 1, .6], [484, 461, 4, .8], [478, 455, 6, .9], [496, 466, 1, .55], [492, 450, 6, 1], [467, 452, 6, .9]] };
}
