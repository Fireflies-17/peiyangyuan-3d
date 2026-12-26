// 核心岛东缘: 48、49 楼与三问桥头相对的圆鼓、网格方盒, 以及临水的斜墙楔形体(照片"实验楼滨水外立面")
import { lerp } from './geo.js';
import { STY, K } from './materials.js';
import { wallRing, prism, band, fins, furnish, genericBuilding } from './buildings.js';
import { TAU, rad, arc, along, framed, rectC, ringSlab, edgesOf, pierced } from './kit.js';

const TINT = '#aea29b', PALE = '#dcdad2'; // 压暗成深褐砖

/**
 * 临水体量: 四层主条(平屋面与玻璃采光带) + 低一级的楔形体。
 * m = 1 为桥南 48 楼, m = -1 为桥北 49 楼(关于轴线近似镜像); Y(v) 把到桥头一侧端头的距离换成 y
 */
function wedge(B, m) {
  const y0 = m > 0 ? -101.3 : 16.8, Y = (v) => y0 - m * v, xs = 345.4, xm = 357.6, H = 17.6, Hw = 10.4, E0 = [381.2, Y(0)], E1 = [369.6, Y(m > 0 ? 44.2 : 46.4)], Lv = Math.abs(E1[1] - y0);
  const wall = (p, q, z0, z1, h = [], st = 'blankbrick') => m > 0 ? pierced(B, p, q, z0, z1, st, h, { tint: TINT, seed: 48, rev: '#33231f' }) : (() => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); return pierced(B, q, p, z0, z1, st, h.map(o => ({ ...o, a: L - o.b, b: L - o.a })), { tint: TINT, seed: 49, rev: '#33231f' }); })();
  const poly = (r) => m > 0 ? r : [...r].reverse(); // 镜像后保持逆时针
  // 楔形体临水斜墙(自远端向桥头): 深凹洞口、白色挑阳台、镂空砖花格
  const F = [E1, E0], L = Math.hypot(E0[0] - E1[0], E0[1] - E1[1]), S = m > 0 ? along(E1, E0) : (() => { const w = along(E0, E1); return (s, z, d) => w(L - s, z, d); })(), ang = Math.atan2(E0[1] - E1[1], E0[0] - E1[0]);
  wall(...F, 0, Hw, [
    { a: L - 13.6, b: L - 7.2, z0: 4.9, z1: 9.3, d: 2.4, mu: 1.6, mv: 2.2 }, { a: L - 13.6, b: L - 7.2, z0: 0, z1: 3.6, d: 2.2, mu: 1.6, mv: 3 }, { a: L - 25.4, b: L - 18.4, z0: 0, z1: 4, d: 3, back: 'dark' },
    { a: 13.4, b: 17.6, z0: .6, z1: 3.2, d: .5 }, { a: 5.2, b: 11.4, z0: 4.8, z1: 9, d: 2.4, mu: 1.6, mv: 2.2 }, { a: 1.4, b: 4, z0: 6.6, z1: 8.4, d: .4 }, { a: 4, b: 9, z0: 0, z1: 3.2, d: 1.6 }]);
  const pat = (s0, s1, z0, z1) => { B.wall.color(TINT).kind(STY.lattice, 6, 6, 2); const v = [S(s0, z0, .03), S(s1, z0, .03), S(s1, z1, .03), S(s0, z1, .03)], u = [[0, 0], [s1 - s0, 0], [s1 - s0, z1 - z0], [0, z1 - z0]]; m > 0 ? B.wall.quad(...v, u) : B.wall.quad(v[1], v[0], v[3], v[2], u); };
  pat(L - 21, L - 18.8, 6, 8.8); pat(L - 26.4, L - 24.6, 6.2, 8.4); pat(L - 29.4, L - 27.8, 6.2, 8.4);
  const balcony = (s0, s1, z, o, W = S, a = ang) => { const c = W((s0 + s1) / 2, 0, o / 2 - .1); B.plain.color(PALE); B.plain.box(c[0], c[1], z - .25, z + .85, s1 - s0, o + .2, a, true); const e = W((s0 + s1) / 2, 0, o); B.metal.color('#4b4e50'); for (const h of [1.05, 1.25]) B.metal.box(e[0], e[1], z + h - .03, z + h + .03, s1 - s0, .05, a); for (let k = 0; k <= 6; k++) { const g = W(lerp(s0, s1, k / 6), 0, o); B.metal.box(g[0], g[1], z + .85, z + 1.25, .05, .05, a); } };
  balcony(L - 14, L - 6.8, 4.7, 1.5); balcony(4.8, 11.8, 4.6, .5);
  // 端墙(朝桥头)与远端
  wall([381.2, Y(0)], [xm, Y(0)], 0, Hw, [{ a: 14, b: 18, z0: 0, z1: 3.4, d: 1.2 }]); wall([xm, Y(Lv)], E1, 0, Hw, [{ a: 2, b: 5, z0: 1, z1: 3.4 }]);
  // 红瓦色平台屋面, 中间留采光天井
  const c1 = [[xm, 6.6], [364.4, 6.6], [364.4, 14.6], [xm, 14.6]], c2 = [[xm + .1, 17], [m > 0 ? 374.4 : 373.6, 17], [m > 0 ? 371.2 : 370.6, 29.4], [xm + .1, 29.4]], hole = (c) => c.map(([x, v]) => [x, Y(v)]);
  const roofR = poly([[xm, Y(Lv)], E1, E0, [xm, Y(0)]]); B.surf.color('#ffffff').kind(K.roofRed); B.surf.poly([roofR, hole(c1), hole(c2)], Hw - .7); band(B, roofR, Hw - .12, .14, .06, '#6b4a40');
  for (const c of [c1, c2]) { const h = hole(c), cw = m > 0 ? h : [...h].reverse(); edgesOf(cw).forEach(([p, q]) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); B.wall.color(TINT).kind(STY.canteen, l, Hw, 3); B.wall.quad([...p, 0], [...q, 0], [...q, Hw - .7], [...p, Hw - .7], [[0, 0], [l, 0], [l, Hw - .7], [0, Hw - .7]]); }); B.surf.color('#ffffff').kind(K.walk); B.surf.poly([h], .06); }
  // 四层主条: 临水一侧小窗与白阳台, 桥头一端升起塔体与通高凹缝
  const strip = [[xs, Y(43)], [xm, Y(43)], [xm, Y(0)], [xs, Y(0)]], st = poly(strip);
  { const T = m > 0 ? along([xm, Y(43)], [xm, Y(0)]) : (() => { const w = along([xm, Y(0)], [xm, Y(43)]); return (s, z, d) => w(43 - s, z, d); })(); wall([xm, Y(43)], [xm, Y(0)], Hw - .7, H, [{ a: 31.6, b: 34, z0: 12.6, z1: 15.6, d: .5 }, { a: 25, b: 30, z0: 11.2, z1: 14.8, d: 2, mu: 1.6 }, { a: 21.6, b: 22.8, z0: 11.6, z1: 14.4, d: .5 }, { a: 19, b: 20.2, z0: 11.6, z1: 14.4, d: .5 }, { a: 14, b: 17.4, z0: 11.2, z1: 14.4, d: 2 }, ...[2, 4.4, 6.8, 9.2, 11.4].map(a => ({ a, b: a + 1.2, z0: 11.8, z1: 14, d: .4 }))]); balcony(24.6, 30.4, 11, 1.6, T, Math.PI / 2); balcony(13.6, 17.8, 11, 1.1, T, Math.PI / 2); }
  wall([xm, Y(0)], [xs, Y(0)], 0, H, [{ a: 1.2, b: 4.2, z0: Hw + .4, z1: H - 1.6, d: 1.8, mu: 1.5 }, { a: 7, b: 9.6, z0: 4.6, z1: 7.4 }]); wall([xs, Y(43)], [xm, Y(43)], 0, H, [{ a: 3, b: 5, z0: 5, z1: 7.6 }, { a: 3, b: 5, z0: 9.4, z1: 12 }]);
  wallRing(B, m > 0 ? [[xs, Y(0)], [xs, Y(43)]] : [[xs, Y(43)], [xs, Y(0)]], 0, H, 'dark', 7); B.surf.color('#ffffff').kind(K.roofPale); B.surf.poly([st], H - .7); band(B, st, H - .1, .14, .08, '#8b7a70');
  { const x = xm - 1.9; B.plain.color('#8b8b88'); B.plain.box(x, Y(22), H - .8, H + .1, 3, 28, 0); B.glass.color('#ffffff').kind(.5, 1.5, 1.5); B.glass.box(x, Y(22), H + .1, H + .35, 2.6, 27.6, 0); } for (const v of [10, 24, 37]) { B.plain.color('#bcb8af'); B.plain.box(xs + 4, Y(v), H - .7, H + .7, 2.4, 1.8, 0); }
  { const t = [[xm - 5, Y(5)], [xm, Y(5)], [xm, Y(0)], [xm - 5, Y(0)]]; prism(B, [poly(t)], H - .8, H + 1.5, 'blankbrick', { ph: .4, trim: '#8b7a70', tint: TINT, cornice: false }); prism(B, [poly([[xs, Y(43)], [xs + 7, Y(43)], [xs + 7, Y(35)], [xs, Y(35)]])], H - .8, H + 2.6, 'blankbrick', { ph: .4, trim: '#8b7a70', tint: TINT, cornice: false }); }
  // 与内侧楼栋相连的小连桥
  B.wall.color(TINT).kind(STY.blankbrick, 6, 6, 2); B.wall.box(352.4, Y(-2.2), 6, 12.4, 4.2, 5, 0, true);
  // 远端向地面跌落的砖墙(延续临水斜线)
  { const a = E1, b = m > 0 ? [350.2, -190.8] : [360.4, 88], n = 12; for (let i = 0; i < n; i++) { const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], q = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)], h = Hw - (Hw - (m > 0 ? 1.4 : 7)) * (i + .5) / n; B.wall.color(TINT).kind(STY.blankbrick, 6, 9, 4); B.wall.beam([...p, 0], [...q, 0], .6, h); } }
}

export function building48(B, b) {
  const c = [353.4, -73], r = 17.3, h = 14.6, p = b.p[0][0], i = p.findIndex(q => q[0] === 337.16);
  genericBuilding(B, { ...b, tint: TINT, p: [[[...p.slice(0, i + 1), [345.6, -90.4], ...p.slice(-2)]]] }); wedge(B, 1);
  const ring = arc(c, r, 0, TAU, 56).slice(0, -1); wallRing(B, ring, 0, h, 'blankbrick', 48, TINT); B.surf.color('#ffffff').kind(K.roofPale); B.surf.poly([ring], h - .3); ringSlab(B, c, r - .5, r + .4, 0, TAU, h - .5, h + .25, '#dddbd3', 56);
  // 东南侧首层白色柱列, 南端竖向混凝土板, 屋顶玻璃厅
  for (let a = -56; a < 48; a += 4.2) { const t = rad(a); B.plain.color(PALE); B.plain.box(c[0] + Math.cos(t) * (r + .3), c[1] + Math.sin(t) * (r + .3), 0, 4.3, .8, .62, t); const g = arc(c, r + .08, t, t + rad(4.2), 1); B.glass.color('#ffffff').kind(.9, 1.3, 2.2); B.glass.quad([...g[0], .3], [...g[1], .3], [...g[1], 4.2], [...g[0], 4.2]); }
  ringSlab(B, c, r, r + .75, rad(-58), rad(48), 4.25, 4.75, PALE, 28); { const t = rad(-62); B.plain.color('#d8d6ce'); B.plain.box(c[0] + Math.cos(t) * (r + .6), c[1] + Math.sin(t) * (r + .6), 0, h + .9, 2.2, 1.7, t); }
  const g = rectC(c[0] - 1, c[1], 21, 15); wallRing(B, g, h - .3, h + 5.2, 'glass', 5); fins(B, g[1], g[2], h, h + 5, 2.5, .14, .3, '#a9aeb0'); fins(B, g[0], g[1], h, h + 5, 2.5, .14, .3, '#a9aeb0'); prism(B, [rectC(c[0] - 1, c[1], 22, 16)], h + 5, h + 5.6, 'panel', { roof: K.metal, ph: .1, cornice: false });
}
export function building49(B, b) {
  const q = [[340.43, -21.59], [366.26, -16.98], [362.13, 7.94], [336.3, 3.35]], h = 20.4, p = b.p[0][0], j = p.findIndex(v => v[0] === 337.98);
  genericBuilding(B, { ...b, tint: TINT, p: [[[p[0], p[1], [345.8, 5], [336.5, 3.4], ...p.slice(j)]]] }); wedge(B, -1);
  furnish(B, prism(B, [q], 0, h, 'blankbrick', { seed: 49, trim: '#c9c3b6', tint: TINT }), h - 1.1, 'plain', 49);
  framed(B, q[1], q[2], .002, .36, 13.5, 15.8); framed(B, q[0], q[1], .9, .998, 13.5, 15.8); framed(B, q[1], q[2], .745, .94, 13.6, 17.8, PALE, .4); framed(B, q[1], q[2], .08, .66, .2, 3.8, PALE, .5); framed(B, q[0], q[1], .66, .82, 0, 6.6, PALE, .4);
}
