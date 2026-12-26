// 中轴线: 主楼(环楼)、宣怀广场与北洋纪念亭、三问桥、东门校前区。
// 形制与比例依 reference photos 校核: 俯拍图定平面与半径, 桥上与东侧平视图定高度。
import { ccw, dist, lerp, clamp, rng, inset, inRing } from './geo.js';
import { STY, K } from './materials.js';
import { wallRing, prism, band } from './buildings.js';
import { sign, KAI } from './signs.js';

const TAU = Math.PI * 2, rad = (d) => d * Math.PI / 180;
const STONE = '#d2cabd', CAP = '#8f6357', DARK = '#2a2523';
const C = [625.82, -37.45]; // 环楼圆心
const SOLID = []; // 漫步时不可穿过的小件: 亭墩、坐像、年份石、校名墙
const pol = (a, r, z) => { const p = [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r]; if (z !== undefined) p.push(z); return p; };
/** 俯拍图裁片像素 -> 局部米。相机近似悬停在圆心正上方, 高 132 (模型单位), 高处物体按比例外扩; 照片北向相对模型转 19.5° */
const shot = (pts, z = 0) => { const s = 5.82 / (1 - z / 132), c = Math.cos(rad(19.5)), n = Math.sin(rad(19.5)); return pts.map(([u, v]) => { const x = (u - 702) / s, y = (712 - v) / s; return [C[0] + x * c + y * n, C[1] - x * n + y * c]; }); };

// ------------------------------------------------------------------ 弧形构件
const steps = (a0, a1) => Math.max(1, Math.ceil((a1 - a0) / rad(1.8)));
const arc = (a0, a1, r) => { const n = steps(a0, a1), f = typeof r === 'function' ? r : () => r; return Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return pol(a, f(a)); }); };
const sector = (a0, a1, r0, r1) => [...arc(a0, a1, r1), ...arc(a0, a1, r0).reverse()];
/** 弧墙; out 为真时朝外, 否则朝圆心 */
function arcWall(B, a0, a1, r, z0, z1, style, seed, out = true, tint = '#ffffff') {
  const n = steps(a0, a1), l = 2 * r * Math.sin((a1 - a0) / n / 2), b = B.wall.color(tint).kind(STY[style], l * n, z1 - z0, seed % 97 / 7);
  for (let i = 0; i < n; i++) { const s = lerp(a0, a1, (out ? i : n - i) / n), e = lerp(a0, a1, (out ? i + 1 : n - i - 1) / n), u = i * l; b.quad(pol(s, r, z0), pol(e, r, z0), pol(e, r, z1), pol(s, r, z1), [[u, 0], [u + l, 0], [u + l, z1 - z0], [u, z1 - z0]]); }
}
/** 径向墙; face=1 朝角度增大一侧 */
function radWall(B, a, r0, r1, z0, z1, style, face, tint = '#ffffff') { const p = pol(a, face > 0 ? r1 : r0), q = pol(a, face > 0 ? r0 : r1); B.wall.color(tint).kind(STY[style], r1 - r0, z1 - z0, 3); B.wall.quad([...p, z0], [...q, z0], [...q, z1], [...p, z1]); }
/** 与 'slot' 立面开间对齐的径向砖柱 */
const BAY = 1.8;
function arcFins(B, a0, a1, rw, r0, r1, z0, z1, w = .92) { const n = Math.max(1, Math.floor((a1 - a0) * rw / BAY + .35)); for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), p = pol(a, (r0 + r1) / 2); B.wall.color('#ffffff').kind(STY.blankbrick, 2, z1 - z0, i % 9); B.wall.box(p[0], p[1], z0, z1, r1 - r0, w, a); } }
function ringSlab(B, c, r0, r1, a0, a1, z0, z1, col, n = 48) {
  const P = (a, r, z) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, z], b = B.plain.color(col);
  for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), e = lerp(a0, a1, (i + 1) / n); b.quad(P(a, r0, z1), P(a, r1, z1), P(e, r1, z1), P(e, r0, z1)); b.quad(P(a, r1, z0), P(e, r1, z0), P(e, r1, z1), P(a, r1, z1)); b.quad(P(e, r0, z0), P(a, r0, z0), P(a, r0, z1), P(e, r0, z1)); if (z0 > .5) b.quad(P(e, r0, z0), P(e, r1, z0), P(a, r1, z0), P(a, r0, z0)); }
}
const slab = (B, a0, a1, r0, r1, z0, z1, col) => ringSlab(B, C, r0, r1, a0, a1, z0, z1, col, steps(a0, a1));
/** 砖砌环梁: 内外砖面 + 压顶 + 底面 */
function ringBeam(B, a0, a1, r0, r1, z0, z1, seed) { arcWall(B, a0, a1, r1, z0, z1, 'blankbrick', seed); arcWall(B, a0, a1, r0, z0, z1, 'blankbrick', seed + 3, false); slab(B, a0, a1, r0, r1, z1 - .02, z1 + .1, CAP); B.plain.color('#6b4a40'); B.plain.poly([sector(a0, a1, r0, r1)], z0, true); }
const surfRing = (B, kind, a0, a1, r0, r1, z, tint = '#ffffff') => { B.surf.color(tint).kind(kind); B.surf.poly([ccw(sector(a0, a1, r0, r1))], z); };
/** 竖直圆章 */
function medal(B, c, u, r, col, d) { const P = (a, k = r) => [c[0] + u[0] * Math.cos(a) * k + u[1] * d, c[1] + u[1] * Math.cos(a) * k - u[0] * d, c[2] + Math.sin(a) * k]; B.plain.color(col); for (let i = 0; i < 36; i++) B.plain.tri(P(0, 0), P(i / 36 * TAU), P((i + 1) / 36 * TAU)); }
/** 四棱台: 下底 b 与上底 t 均为逆时针四点 */
function frustum(b, rb, rt, z0, z1) { for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.quad([...rb[i], z0], [...rb[j], z0], [...rt[j], z1], [...rt[i], z1]); } b.quad(...rt.map(p => [...p, z1])); }

// ------------------------------------------------------------------ 主楼
const RING = { H: 31.2, E: 24.4, o: 70.8, t1: 68.5, t0: 65.1, i0: 62.8, f: 59.7 }; // 顶高, 退台标高, 外墙/屋顶深槽/内环墙/内侧低层墙半径
const aN = rad(-1.1), aS = rad(320.9), GAP = rad(181.3), HG = rad(1.1), HP = rad(7.4), EB = rad(9.6); // 南北端、西侧豁口、门洞半宽、端部实墙
const LOWR = [[10, 84.5], [30, 83.5], [45, 82], [60, 80.6], [90, 79], [180, 78.7], [195, 80], [212, 82]];
const lowR = (a) => { const d = a / rad(1); for (let i = 1; i < LOWR.length; i++) if (d <= LOWR[i][0]) return lerp(LOWR[i - 1][1], LOWR[i][1], clamp((d - LOWR[i - 1][0]) / (LOWR[i][0] - LOWR[i - 1][0]), 0, 1)); return 82; };

export function mainBuilding(B) {
  const { H, E, o, t1, t0, i0, f } = RING, LV = [7.6, 11.8, 16, 20.2], R = rng(32);
  // 高环: 门洞两侧落地, 门洞上方自 9.5 m 起, 正中留 2.7 m 竖缝
  for (const [s, e, zb] of [[aN + EB, GAP - HP, 0], [GAP - HP, GAP - HG, 9.5], [GAP + HG, GAP + HP, 9.5], [GAP + HP, aS - EB, 0]]) {
    const zs = zb ? 11.8 : 3.4;
    arcWall(B, s, e, o - .9, zs, 25.5, 'slot', 21); arcWall(B, s, e, f + .8, zs, 25.5, 'slot', 25, false);
    if (zb) { arcWall(B, s, e, o, zb, zs, 'blankbrick', 5); arcWall(B, s, e, f, zb, zs, 'blankbrick', 6, false); B.plain.color('#4d4643'); B.plain.poly([sector(s, e, f, o)], zb, true); }
    else { arcWall(B, s, e, o - .9, 0, zs, 'glass', 3); arcWall(B, s, e, f + .8, 0, zs, 'glass', 4, false); }
    arcFins(B, s, e, o - .9, o - .9, o, zb ? zs : 0, E); arcFins(B, s, e, f + .8, f, f + .8, zb ? zs : 0, E);
    for (const z of [...LV, E]) if (z > zb) { slab(B, s, e, o - .9, o + .14, z - .12, z + .2, STONE); if (z < E) slab(B, s, e, f - .14, f + .8, z - .12, z + .2, STONE); }
    // 顶层: 内外两道通透柱列托环梁, 中间是露天深槽
    for (const [r0, r1, k] of [[t1, o, 0], [i0, t0, 1]]) { arcFins(B, s, e, k ? f + .8 : o - .9, r0, r1, E, 28.6); slab(B, s, e, r0 + .3, r1 - .3, 28.32, 28.62, STONE); ringBeam(B, s, e, r0, r1, 28.6, H, 9 + k); }
    surfRing(B, K.slate, s, e, i0, o - .9, E + .06); surfRing(B, K.roofPale, s, e, f + .5, i0 + .2, E + .1); slab(B, s, e, f - .16, f + .6, E - .1, 25.35, STONE);
  }
  for (let a = aN + EB + .03; a < aS - EB - .03; a += rad(2.6 + R() * 3)) { if (Math.abs(a - GAP) < HG + .02) continue; B.plain.color('#dcd8ce'); B.plain.beam(pol(a, t0 - .1, 29.4), pol(a + (R() < .28 ? rad(2) : 0), t1 + .1, 29.4), .55, .85); if (R() < .22) B.plain.beam(pol(a, t0 - .1, 29.4), pol(a - rad(1.6), t1 + .1, 29.4), .5, .85); }
  // 豁口两壁与门洞侧壁
  for (const s of [-1, 1]) { const a = GAP + s * HG; radWall(B, a, i0, o, 9.5, H + .05, 'blankbrick', -s); radWall(B, a, f, i0, 9.5, 25.3, 'blankbrick', -s); radWall(B, GAP + s * HP, f, lowR(GAP) - .9, 0, 9.5, 'concrete', -s, '#77726e'); }
  { const p = pol(GAP, 65.6), q = pol(GAP, 61.4); B.glass.color('#ffffff').kind(.9, 1, 1.2); B.glass.box(p[0], p[1], 9.6, 13.2, 5, 2.3, GAP); B.wall.color('#ffffff').kind(STY.blankbrick, 3, 3, 1); B.wall.box(q[0], q[1], 9.5, 12.6, 3, 2.7, GAP); }
  endBlocks(B); lowRing(B); court(B);
  return { clear: [arc(0, TAU, 87)], trees: plaza(B) };
}

/** 南北两端的实墙砖体: 北端有通高玻璃缝, 南端外墙有方洞, 端面为竖向百叶 */
function endBlocks(B) {
  const { H, o, i0, f } = RING, r0 = 64.6, solid = (a0, a1, z1 = H) => { arcWall(B, a0, a1, o, 0, z1, 'blankbrick', 11); arcWall(B, a0, a1, r0, 0, z1, 'blankbrick', 12, false); radWall(B, a0, r0, o, 0, z1, 'blankbrick', -1); radWall(B, a1, r0, o, 0, z1, 'blankbrick', 1); slab(B, a0, a1, r0, o, z1 - .02, z1 + .1, CAP); if (a1 - a0 > .06) surfRing(B, K.roofPale, a0 + .012, a1 - .012, r0 + .8, o - .8, z1 + .13); };
  const s0 = aN + rad(1.9), s1 = aN + rad(2.75); solid(aN, s0); solid(s1, aN + EB); solid(s0, s1, 9); solid(aS - EB, aS);
  B.glass.color('#ffffff').kind(.7, .8, 1.6); for (const [r, k] of [[o - .5, 1], [r0 + .5, 0]]) { const p = pol(k ? s0 : s1, r), q = pol(k ? s1 : s0, r); B.glass.quad([...p, 9], [...q, 9], [...q, H - .2], [...p, H - .2]); }
  radWall(B, aN + EB, f, r0, 0, 25.35, 'blankbrick', -1); radWall(B, aN + EB, i0, r0, 24.4, H, 'blankbrick', -1); radWall(B, aS - EB, f, r0, 0, 25.35, 'blankbrick', 1); radWall(B, aS - EB, i0, r0, 24.4, H, 'blankbrick', 1);
  for (const [a, k] of [[aN, -1], [aS, 1]]) { // 端面百叶
    const e = a + k * .0006, p = pol(e, k > 0 ? 69.6 : 65.9), q = pol(e, k > 0 ? 65.9 : 69.6); B.plain.color(DARK); B.plain.quad([...p, 5], [...q, 5], [...q, H - 1.8], [...p, H - 1.8]);
    for (let i = 0; i <= 5; i++) { const c = pol(a + k * .0045, lerp(65.9, 69.6, i / 5)); B.wall.color('#ffffff').kind(STY.blankbrick, 1, 25, i); B.wall.box(c[0], c[1], 5, H - 1.8, .3, .6, a); }
  }
  { const a = aS - rad(3.7), w = rad(1.35), p = pol(a - w, o + .04), q = pol(a + w, o + .04); B.plain.color('#171312'); B.plain.quad([...p, 22.2], [...q, 22.2], [...q, 27.4], [...p, 27.4]); for (let i = 0; i < 5; i++) { const c = pol(a - w + (i + .7) * w * .4, o + .1); B.plain.color('#5c4038'); B.plain.box(c[0], c[1], 22.2, 27.4, .2, .2, a); } B.plain.color(STONE); const c = pol(a, o + .06); B.plain.box(c[0], c[1], 27.3, 27.6, .3, w * o * 2, a, true); }
}

/** 外侧低环: 与高环之间夹露台与采光井, 西侧跨过轴线成为门楼 */
function lowRing(B) {
  const { o } = RING, Z = 16.9, R = rng(7), hp = rad(6.7), W = (a0, a1, z0) => { const r = ccw([...arc(a0, a1, lowR), ...arc(a0, a1, (a) => lowR(a) - .9).reverse()]); wallRing(B, r, z0, Z, 'blankbrick', 31); B.plain.color(CAP); B.plain.poly([inset(r, -.08)], Z + .1); if (z0) { B.plain.color('#4d4643'); B.plain.poly([r], z0, true); } };
  W(rad(10), GAP - hp, 0); W(GAP - hp, GAP + hp, 9.5); W(GAP + hp, rad(212), 0);
  slab(B, GAP - hp, GAP + hp, lowR(GAP) - .92, lowR(GAP) + .1, 9.42, 9.68, STONE);
  for (let a = rad(12); a < rad(211); a += rad(1.42)) { // 疏密不一的竖向窄窗
    const d = Math.abs(a - GAP); if (d < rad(1.9)) continue;
    for (const [z0, z1, k] of [[12.4, 15.2, d < hp ? .8 : .55], [4.4, 7.2, d < rad(9) ? 0 : .5]]) { if (R() > k) continue; const r = lowR(a) + .05, w = .42 / r, p = pol(a - w, r), q = pol(a + w, r), c = pol(a, r); B.glass.color('#ffffff').kind(.8, .84, 1.4); B.glass.quad([...p, z0], [...q, z0], [...q, z1], [...p, z1]); B.plain.color(STONE); B.plain.box(c[0], c[1], z1, z1 + .28, .16, 1.1, a); }
  }
  { const c = pol(GAP, lowR(GAP)), u = [-Math.sin(GAP), Math.cos(GAP)]; B.plain.color('#5d4a42'); B.plain.box(c[0], c[1], 12.2, 15.5, .3, 3.4, GAP); const m = [c[0], c[1], 13.85]; medal(B, m, u, 1.42, '#a9745c', .2); medal(B, m, u, 1.18, '#8a5b49', .22); medal(B, m, u, .98, '#b98468', .24); }
  // 露台(其下为房间)与门楼上的平台
  for (const [s, e] of [[27, 46], [62, 80], [94, 113], [121, 134], [146, 165], [194, 209]]) { const a0 = rad(s), a1 = rad(e), r = ccw([...arc(a0, a1, (a) => lowR(a) - .9), ...arc(a0, a1, o).reverse()]); wallRing(B, r, 0, 11.7, 'blankbrick', s); B.surf.color('#c9a9a0').kind(K.deck, a0); B.surf.poly([r], 11.7); for (let a = a0 + .02; a < a1; a += rad(1.9)) { B.plain.color('#b7a99c'); B.plain.beam(pol(a, o + .3, 11.7), pol(a, lowR(a) - 1.2, 11.7), .16, .05); } }
  { const r = ccw([...arc(GAP - HP, GAP + HP, (a) => lowR(a) - .9), ...arc(GAP - HP, GAP + HP, o).reverse()]); wallRing(B, r, 9.5, 11.5, 'blankbrick', 8); B.surf.color('#b09890').kind(K.deck, 1.6); B.surf.poly([r], 11.5); B.plain.color('#4d4643'); B.plain.poly([r], 9.5, true); }
  surfRing(B, K.walk, rad(12), rad(211), o - .2, 78, .06);
  // 外贴楼梯塔
  for (const d of [102, 127, 233.5]) { const a = rad(d), c = pol(a, 73), oct = Array.from({ length: 8 }, (_, i) => { const t = (i + .5) / 8 * TAU; return [c[0] + Math.cos(a + t) * 3.4, c[1] + Math.sin(a + t) * 3.4]; }); wallRing(B, oct, 0, 27.6, 'blankbrick', d); B.plain.color(CAP); B.plain.poly([oct], 27.6); B.surf.color('#ffffff').kind(K.roofPale); B.surf.poly([inset(oct, .5)], 27.64); const g = pol(a, 76.2), t = [-Math.sin(a), Math.cos(a)]; B.glass.color('#ffffff').kind(.8, .9, 2.1); B.glass.quad([g[0] - t[0] * .9, g[1] - t[1] * .9, 1], [g[0] + t[0] * .9, g[1] + t[1] * .9, 1], [g[0] + t[0] * .9, g[1] + t[1] * .9, 26], [g[0] - t[0] * .9, g[1] - t[1] * .9, 26]); }
  // 南侧贴建的低层体量
  for (const [s, e, r1, h] of [[218.5, 230.5, 94, 11.6], [274.5, 291, 90, 11.6], [294, 307, 87, 10.4]]) { const a0 = rad(s), a1 = rad(e), r = ccw(sector(a0, a1, o - .5, r1)); prism(B, [r], 0, h, 'blankbrick', { roof: K.deck, roofTint: '#c9a9a0', seed: s, trim: CAP, ph: .8 }); for (let a = a0 + .03; a < a1 - .01; a += rad(2.2)) { B.plain.color('#c7b3a6'); B.plain.beam(pol(a, o + .5, h - .8), pol(a, r1 - .6, h - .8), .16, .06); const c = pol(a, r1 + .04); B.glass.color('#ffffff').kind(.8, .9, 1.4); B.glass.box(c[0], c[1], 3.2, 6.4, .06, .9, a); } }
  // 与 31 楼相接的混凝土平台
  { const q = shot([[656, 176], [752, 176], [757, 40], [656, 40]], 4); prism(B, [q], 0, 4.4, 'concrete', { roof: K.plaza, ph: .9, seed: 4, trim: '#b9b6ad', cornice: false }); const g = shot([[688, 160], [728, 160], [728, 92], [688, 92]], 4); B.plain.color('#8f928f'); for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0]]) B.plain.beam([...g[i], 3.5], [...g[j], 3.5], .4, 1.1); B.glass.color('#ffffff').kind(.7, 1.4, 1.4); B.glass.quad(...ccw(g).map(p => [...p, 4.5])); }
}

/** 广场一侧: 蜿蜒的单层砖廊、露台与混凝土门架 */
function court(B) {
  const { f } = RING;
  const spline = (P, n) => { const out = []; for (let i = 0; i < P.length - 1; i++) { const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3))); } } out.push(P[P.length - 1]); return out; };
  const N = [[398, 750], [398, 660], [425, 570], [470, 520], [500, 490], [525, 455], [570, 425], [630, 408], [700, 402], [780, 406], [850, 425], [905, 460], [950, 505], [985, 548]];
  const S = [[447, 905], [495, 960], [560, 1008], [640, 1035], [740, 1035], [820, 1015], [890, 975], [945, 930], [988, 882]];
  for (const line of [N, S]) {
    const P = spline(shot(line, 7.5), 4), off = (d) => P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = dist(a, b); let n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; if (n[0] * (C[0] - p[0]) + n[1] * (C[1] - p[1]) < 0) n = [-n[0], -n[1]]; return [p[0] + n[0] * d, p[1] + n[1] * d]; });
    const inn = off(1.7), out = off(-1.7), ring = ccw([...inn, ...out.slice().reverse()]);
    wallRing(B, ring, 4.9, 7.7, 'blankbrick', 41); B.plain.color(CAP); B.plain.poly([ring], 7.75); B.plain.color('#5b4b44'); B.plain.poly([ring], 4.9, true);
    const back = off(-1.4), col = off(1.2); let acc = 0; B.glass.color('#ffffff').kind(1, 1.6, 2.5);
    for (let i = 0; i < back.length - 1; i++) { const L = dist(back[i], back[i + 1]); B.glass.quad([...back[i], 0], [...back[i + 1], 0], [...back[i + 1], 4.9], [...back[i], 4.9], [[acc, 0], [acc + L, 0], [acc + L, 4.9], [acc, 4.9]]); acc += L; }
    acc = 0; for (let i = 0; i < col.length - 1; i++) { const L = dist(col[i], col[i + 1]), a = Math.atan2(col[i + 1][1] - col[i][1], col[i + 1][0] - col[i][0]); for (let s = (2.2 - acc % 2.2) % 2.2; s < L; s += 2.2) { B.wall.color('#ffffff').kind(STY.blankbrick, 1, 5, i % 7); B.wall.box(lerp(col[i][0], col[i + 1][0], s / L), lerp(col[i][1], col[i + 1][1], s / L), 0, 4.9, .55, .95, a); } acc += L; }
  }
  for (const [s, e] of [[62, 77], [41, 50], [90, 98], [223, 281]]) { const r = ccw(sector(rad(s), rad(e), 51.5, f + .3)); prism(B, [r], 0, 7.2, 'canteen', { roof: K.deck, roofTint: '#b7a39b', seed: s, ph: .5, trim: CAP, cornice: false }); }
  // 门洞内侧的混凝土门架
  const fr = (a0, a1, z0) => { const r = ccw(sector(GAP + rad(a0), GAP + rad(a1), 56.2, f - .1)); prism(B, [r], z0, 9.9, 'concrete', { roof: K.conc, ph: 0, seed: 5, tint: '#c3cbca', cornice: false }); if (z0) { B.plain.color('#8b9291'); B.plain.poly([r], z0, true); } };
  fr(-10.2, -7.5, 0); fr(7.5, 10.2, 0); fr(-7.5, 7.5, 7.4);
  { const c = pol(GAP, 56.1), u = [Math.sin(GAP), -Math.cos(GAP)]; B.plain.color('#858c8b'); B.plain.box(c[0], c[1], 7.7, 9.6, .5, 2.6, GAP); const p = pol(GAP, 55.82); sign('北洋', [...p, 8.95], u, .7, { color: '#2f3332', font: KAI }); sign('1895', [...p, 8.15], u, .42, { color: '#2f3332', gap: .2 }); }
}

// ------------------------------------------------------------------ 宣怀广场与北洋纪念亭
function plaza(B) {
  const S = B.surf, [L, P] = [shot([[658, 668]])[0], shot([[618, 630]])[0]];
  surfRing(B, K.grass, aN, aS, 48, 60.4, .05); S.color('#9c8287').kind(K.brickpave); S.disc(C[0], C[1], .07, 51.4, 96, 34.9);
  { const u = [Math.cos(GAP), Math.sin(GAP)], n = [-u[1], u[0]], q = (r, v) => [C[0] + u[0] * r + n[0] * v, C[1] + u[1] * r + n[1] * v, .1]; S.color('#ffffff').kind(K.stone, GAP); S.quad(q(48, -8.6), q(80, -8.6), q(80, 8.6), q(48, 8.6), null, [0, 0, 1]); }
  { const q = shot([[440, 480], [482, 445], [590, 545], [548, 580]]).map(p => [...p, .09]); S.color('#ffffff').kind(K.stone, .8); S.quad(q[3], q[2], q[1], q[0], null, [0, 0, 1]); }
  S.color('#c9ced2').kind(K.stone); S.disc(C[0], C[1], .1, 34.9, 96); ringSlab(B, C, 34.7, 35.1, 0, TAU, 0, .16, '#b9b8b0', 96); ringSlab(B, C, 28.6, 28.8, 0, TAU, 0, .125, '#c6c6be', 72);
  S.color('#ffffff').kind(K.grass); S.disc(L[0], L[1], .14, 22.3, 72); ringSlab(B, L, 22.2, 22.7, 0, TAU, 0, .2, '#c2c3bb', 72);
  const star = shot([[664, 566], [712, 550], [697, 597], [770, 604], [705, 638], [782, 707], [680, 688], [700, 792], [628, 712], [597, 782], [582, 710], [543, 727], [548, 684]]);
  B.plain.color('#e6e6e0'); for (let i = 0; i < star.length - 1; i++) B.plain.beam([...star[i], .1], [...star[i + 1], .1], .75, .1);
  for (let k = 0; k < 3; k++) { B.plain.color(['#b4b7b3', '#bdc0bb', '#c6c9c3'][k]); B.plain.cyl(P[0], P[1], 0, .16 * (k + 1), 14.4 - k * .65, 14.4 - k * .65, 64); }
  pavilion(B, shot([[601, 612]], 12)[0], .48);
  // 广场上的双排法桐
  const T = [], R = rng(1895); for (const [s, e] of [[73, 112], [-4, 62], [122, 166], [193, 238], [270, 326]]) for (const r of [40.2, 44.9]) { const n = Math.round(rad(e - s) * r / 5.4); for (let i = 0; i <= n; i++) { const p = pol(rad(lerp(s, e, i / n)), r); if (dist(p, P) > 17) T.push([+p[0].toFixed(1), +p[1].toFixed(1), 2, .74 + R() * .16]); } }
  return T;
}

/** 五边形石亭: 每面一拱, 转角石墩, 檐上穹顶 */
function pavilion(B, c, z0) {
  const RR = 6.1, ap = RR * Math.cos(Math.PI / 5), hw = RR * Math.sin(Math.PI / 5), th = .95, top = z0 + 11, aw = 1.75, sp = z0 + 5.1, a0 = rad(-20.7), W = B.wall.color('#ffffff');
  const arch = (s) => Math.abs(s) >= aw ? z0 : sp + Math.sqrt(aw * aw - s * s);
  for (let k = 0; k < 5; k++) {
    const a = a0 + k * TAU / 5, n = [Math.cos(a), Math.sin(a)], t = [-n[1], n[0]], P = (s, d, z) => [c[0] + n[0] * d + t[0] * s, c[1] + n[1] * d + t[1] * s, z], N = 14, S = [-hw, ...Array.from({ length: N + 1 }, (_, i) => -aw * Math.cos(i / N * Math.PI)), hw];
    W.kind(STY.ashlar, hw * 2, 11, k);
    for (let i = 0; i < S.length - 1; i++) { const p = S[i], q = S[i + 1], solid = i === 0 || i === S.length - 2, zp = solid ? z0 : arch(p), zq = solid ? z0 : arch(q); W.quad(P(p, ap, zp), P(q, ap, zq), P(q, ap, top), P(p, ap, top), [[p + 9, zp], [q + 9, zq], [q + 9, top], [p + 9, top]]); const f = (hw - th * .73) / hw; W.quad(P(q * f, ap - th, zq), P(p * f, ap - th, zp), P(p * f, ap - th, top), P(q * f, ap - th, top), [[q, zq], [p, zp], [p, top], [q, top]]); if (!solid) W.quad(P(q, ap, zq), P(p, ap, zp), P(p, ap - th, zp), P(q, ap - th, zq)); }
    for (const s of [-1, 1]) { const e = s * aw; W.quad(...(s < 0 ? [P(e, ap, z0), P(e, ap - th, z0), P(e, ap - th, sp), P(e, ap, sp)] : [P(e, ap - th, z0), P(e, ap, z0), P(e, ap, sp), P(e, ap - th, sp)])); }
    const v = a + Math.PI / 5, q = [c[0] + Math.cos(v) * (RR - .55), c[1] + Math.sin(v) * (RR - .55)]; // 转角石墩, 底部外撇
    W.kind(STY.ashlar, 2, 9, k); W.box(q[0], q[1], z0 + .9, top - 1.7, 1.25, 1.9, v); B.plain.color('#cfcdc3'); B.plain.box(q[0], q[1], z0, z0 + .55, 1.9, 2.6, v); B.plain.box(q[0], q[1], z0 + .55, z0 + .9, 1.6, 2.25, v); { const e = [Math.cos(v) * 1.2, Math.sin(v) * 1.2], f = [-Math.sin(v) * 1.6, Math.cos(v) * 1.6]; SOLID.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [q[0] + e[0] * i + f[0] * j, q[1] + e[1] * i + f[1] * j])); }
    B.glow.color('#ffe9c4'); const g = P(0, ap - 1.7, 0); B.glow.box(g[0], g[1], z0, z0 + .08, .3, 1.6, a); const l = P(0, ap - th - .12, 0); B.glow.box(l[0], l[1], z0 + 7.6, z0 + 7.9, .2, 4.6, a);
  }
  const ring = (r) => Array.from({ length: 5 }, (_, k) => { const v = a0 + (k + .5) * TAU / 5; return [c[0] + Math.cos(v) * r, c[1] + Math.sin(v) * r]; });
  B.plain.color('#d8d6cd'); B.plain.poly([ring(RR)], top); band(B, ring(RR), top - .55, .55, .22, '#dedcd3'); band(B, ring(RR), top - 1.75, .2, .1, '#d3d1c7'); B.plain.color('#8f8d86'); B.plain.poly([ring(RR - 1)], top - .4, true);
  B.plain.color('#c4c7c3'); B.plain.cyl(c[0], c[1], top, top + .5, 4.75, 4.65, 40, false); B.plain.surf((s, t) => { const u = t * 1.36; return [c[0] + Math.cos(s * TAU) * 4.6 * Math.cos(u), c[1] + Math.sin(s * TAU) * 4.6 * Math.cos(u), top + .5 + Math.sin(u) * 3.7]; }, 40, 10); B.plain.color('#b1b4b0'); B.plain.cyl(c[0], c[1], top + 4, top + 4.25, .98, .9, 24);
  // 坐像, 仅作体量示意
  SOLID.push(Array.from({ length: 10 }, (_, i) => [c[0] + Math.cos(i / 10 * TAU) * 1.6, c[1] + Math.sin(i / 10 * TAU) * 1.6]));
  B.plain.color('#4a4845'); B.plain.box(c[0], c[1], z0, z0 + 1.25, 1.7, 2, a0); B.metal.color('#2c2a28'); const fx = [c[0] + Math.cos(a0) * .25, c[1] + Math.sin(a0) * .25]; B.metal.box(c[0] - Math.cos(a0) * .3, c[1] - Math.sin(a0) * .3, z0 + 1.25, z0 + 3, .5, 1.3, a0); B.metal.cyl(fx[0], fx[1], z0 + 1.25, z0 + 2.2, .78, .62, 14); B.metal.cyl(c[0], c[1], z0 + 2, z0 + 3.35, .58, .4, 14); B.metal.cyl(c[0], c[1], z0 + 3.35, z0 + 3.85, .24, .2, 12); B.metal.cyl(c[0], c[1], z0 + 3.8, z0 + 4, .34, .12, 12);
  { const n = [Math.cos(a0), Math.sin(a0)]; sign('北洋纪念亭', [c[0] + n[0] * (ap + .04), c[1] + n[1] * (ap + .04), z0 + 8.4], [-n[1], n[0]], .68, { color: '#8a867c', font: KAI, gap: .16 }); }
}

/** 漫步碰撞: 主楼实体与中轴线上的石作 */
export function mainBlocked(x, y) {
  if (SOLID.some(r => inRing(x, y, r))) return true;
  const r = Math.hypot(x - C[0], y - C[1]); if (r > 95 || r < 44) return false; let a = Math.atan2(y - C[1], x - C[0]); if (a < aN - .02) a += TAU; if (Math.abs(a - GAP) < HP * 66 / Math.max(66, r) - .008) return false;
  if (r > RING.f - .4 && r < RING.o + .4 && a > aN - .006 && a < aS + .006) return true; if (a > rad(10) && a < rad(212) && r > RING.o && r < lowR(a) + .4) return true;
  return r > RING.o && (a > rad(218) && a < rad(231) && r < 94.5 || a > rad(274) && a < rad(291.5) && r < 90.5 || a > rad(293.5) && a < rad(307.5) && r < 87.5);
}

// ------------------------------------------------------------------ 三问桥: 梭形桥面, 中央菱形开口下两跑石阶到湖心台
const BR = { x0: 407.4, x1: 468.4, y: -42.4, h0: .253, h1: .747, s0: .396, s1: .601, pf: -.5 };
const brZ = (t) => .08 + 1.8 * Math.sin(Math.PI * clamp(t, 0, 1)) ** 1.2;
const brW = (t) => 5.5 + 1.95 * Math.sin(Math.PI * clamp(t, 0, 1)) ** 2;
const brH = (t) => 1.57 + 1.48 * Math.sin(Math.PI * clamp((t - BR.h0) / (BR.h1 - BR.h0), 0, 1));
const stairZ = (t) => { if (t >= BR.s0 && t <= BR.s1) return BR.pf; const lo = t < .5, e = lo ? BR.h0 : BR.h1, k = clamp(Math.abs(t - e) / Math.abs((lo ? BR.s0 : BR.s1) - e), 0, 1), n = Math.ceil(k * 14); return lerp(brZ(e), BR.pf, n / 14); };
const GATE = rad(-21.07); // 校前区轴线方向
/** 三问桥或东门桥面中分带上某点的行走标高; 不在桥上返回 null */
export function bridgeAt(x, y) { const dx = x - C[0], dy = y - C[1], r = dx * Math.cos(GATE) + dy * Math.sin(GATE), w = Math.abs(dy * Math.cos(GATE) - dx * Math.sin(GATE)); if (r > 273 && r < 362 && w < 4.6) return .14; const t = (x - BR.x0) / (BR.x1 - BR.x0), v = Math.abs(y - BR.y); if (t < 0 || t > 1 || v > brW(t) - .25) return null; return t > BR.h0 && t < BR.h1 && v < brH(t) ? stairZ(t) : brZ(t); }

export function sanwenBridge(B) {
  const { x0, x1, y: yc, h0, h1, s0, s1, pf } = BR, X = (t) => lerp(x0, x1, t), P = (t, v, z) => [X(t), yc + v, z], PAINT = '#a5afac', S = B.surf;
  const deck = (t0, t1, va, vb, n) => { S.color('#b3c0cd').kind(K.stone, 0); S.surf((u, w) => { const t = lerp(t0, t1, u); return P(t, lerp(va(t), vb(t), w), brZ(t)); }, n, 1); B.plain.color('#7d8683'); B.plain.surf((u, w) => { const t = lerp(t0, t1, u); return P(t, lerp(va(t), vb(t), w), brZ(t) - .5); }, n, 1, true); };
  const W = brW, Hh = brH, neg = (f) => (t) => -f(t);
  deck(0, h0, neg(W), W, 16); deck(h1, 1, neg(W), W, 16); deck(h0, h1, Hh, W, 30); deck(h0, h1, neg(W), neg(Hh), 30);
  // 主梁下缘: 两跨拱, 桥墩处落到湖心台, 正中留出台上的通道
  const crown = brZ(.2) - .62, low = (t) => { const q = t < .5 ? t : 1 - t; if (q < .37) return lerp(-1.1, crown, Math.sin(Math.PI * clamp((q - .015) / .355, 0, 1)) ** .75); return q < .44 ? -1.1 : lerp(-1.1, brZ(.5) - .85, Math.sin(Math.PI / 2 * (q - .44) / .06) ** .5); };
  for (const s of [-1, 1]) {
    const edge = (f, z0, z1, col, n = 60, both = false) => { B.plain.color(col); for (const fl of both ? [false, true] : [s > 0]) B.plain.surf((u, k) => P(u, s * f(u), lerp(z0(u), z1(u), k)), n, 1, fl); };
    edge(W, (t) => brZ(t) - .4, (t) => brZ(t) + .1, PAINT); edge((t) => W(t) - .75, low, (t) => brZ(t) - .35, '#aab4b0', 72, true);
    for (let i = 1; i < 34; i++) { // 悬挑肋板, 近桥墩处加深成扇形
      const t = i / 34, q = Math.abs(t - .5), z = brZ(t) - .36, d = q > .05 && q < .2 ? lerp(2.2, .8, (q - .05) / .15) : .6, zb = Math.max(low(t), z - d), a = P(t, s * W(t) - s * .06, z), b = P(t, s * (W(t) - .75), z), c = P(t, s * (W(t) - .75), zb), m = P(t, s * (W(t) - .5), lerp(z, zb, .5));
      B.plain.color(PAINT); for (const e of [-.05, .05]) { const o = (p) => [p[0] + e, p[1], p[2]], fw = (e > 0) === (s > 0); fw ? (B.plain.tri(o(a), o(b), o(m)), B.plain.tri(o(b), o(c), o(m))) : (B.plain.tri(o(b), o(a), o(m)), B.plain.tri(o(c), o(b), o(m))); }
    }
    // 外侧栏杆: 外倾扁钢立柱 + 横索
    const n = 42; for (let i = 0; i <= n; i++) { const t = i / n, v = s * (W(t) - .14), p = P(t, v, brZ(t)); B.metal.color('#a9afb1'); B.metal.beam([p[0], p[1], p[2]], [p[0], p[1] + s * .12, p[2] + 1.05], .16, .1); B.metal.box(p[0], p[1] + s * .05, p[2], p[2] + 1.12, .14, .06, 0); if (i < n) { const t2 = (i + 1) / n, q = P(t2, s * (W(t2) - .1), brZ(t2)); for (const h of [.25, .48, .71, .94]) B.metal.beam([p[0], p[1] + s * .04, p[2] + h], [q[0], q[1], q[2] + h], .035, .035); B.metal.beam([p[0], p[1] + s * .06, p[2] + 1.1], [q[0], q[1] + s * .02, q[2] + 1.1], .1, .05); } }
    // 开口一侧: 密排竖条栏杆与侧板
    const wall = (u, k) => { const t = lerp(h0, h1, u); return P(t, s * Hh(t), lerp(Math.max(pf, brZ(t) - 1.2), brZ(t) + .12, k)); }; B.plain.color('#c9cfcf'); B.plain.surf(wall, 40, 1, s < 0); B.plain.surf(wall, 40, 1, s > 0);
    for (let i = 0; i <= 84; i++) { const t = lerp(h0, h1, i / 84), p = P(t, s * (Hh(t) + .1), brZ(t)); B.metal.color('#6d767a'); B.metal.box(p[0], p[1], p[2], p[2] + 1.08, .05, .05, 0); if (i % 4 === 0 && i < 84) { const t2 = lerp(h0, h1, (i + 4) / 84), q = P(t2, s * (Hh(t2) + .1), brZ(t2)); B.metal.beam([p[0], p[1], p[2] + 1.06], [q[0], q[1], q[2] + 1.06], .09, .06); } }
    for (const t of [.352, .645]) lamp(B, ...P(t, s * (W(t) + .3), brZ(t) - .4), 5.8); for (const [t, k] of [[-.02, 0], [1.02, 0]]) lamp(B, ...P(t, s * 6.1, k), 6);
  }
  // 石阶与湖心台
  for (const [e, f] of [[h0, s0], [h1, s1]]) for (let i = 0; i < 14; i++) { const a = lerp(e, f, i / 14), b = lerp(e, f, (i + 1) / 14), m = (a + b) / 2, z = lerp(brZ(e), pf, (i + 1) / 14), p = P(m, 0, 0), land = i === 6; B.plain.color(land ? '#d3d4cd' : i % 2 ? '#c4c5be' : '#cbccc5'); B.plain.box(p[0], p[1], pf - 1.2, z, Math.abs(b - a) * (x1 - x0) + .02, Hh(m) * 2, 0); }
  const isl = ccw([[435.4, yc - 22.3], [440.4, yc - 22.3], [444.9, yc - 7.4], [444.9, yc + 7.4], [440.4, yc + 22.3], [435.4, yc + 22.3], [431, yc + 7.4], [431, yc - 7.4]]);
  for (let i = 0; i < 8; i++) { const p = isl[i], q = isl[(i + 1) % 8]; B.wall.color('#c9a393').kind(STY.blankbrick, dist(p, q), 3, i); B.wall.quad([...p, -3], [...q, -3], [...q, -.42], [...p, -.42]); }
  S.color('#ffffff').kind(K.gravel); S.poly([isl], -.56); band(B, inset(isl, .5), -.6, .2, .5, '#b7b0a3'); S.color('#ffffff').kind(K.walk); S.poly([[[X(s0), yc - 7.6], [X(s1), yc - 7.6], [X(s1), yc + 7.6], [X(s0), yc + 7.6]]], pf);
  for (const s of [-1, 1]) { // V 形坡顶砖墙, 围出临水的三角小院
    const tip = [438, yc + s * 18.2]; S.color('#ffffff').kind(K.walk); S.poly([ccw([[434.6, yc + s * 7.4], [441.4, yc + s * 7.4], tip])], pf + .01);
    for (const k of [-1, 1]) { const a = [438 + k * 3.5, yc + s * 6.6], b = [438 + k * .7, yc + s * 17.4], L = dist(a, b), nx = -(b[1] - a[1]) / L * .3, ny = (b[0] - a[0]) / L * .3, rb = ccw([[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]]), zt = (p) => dist(p, a) < 1 ? 1 : .35; B.wall.color('#ffffff').kind(STY.blankbrick, L, 2, 2); for (let i = 0; i < 4; i++) { const p = rb[i], q = rb[(i + 1) % 4]; B.wall.quad([...p, -.6], [...q, -.6], [...q, zt(q)], [...p, zt(p)]); } B.plain.color(CAP); B.plain.quad(...rb.map(p => [...p, zt(p) + .02])); }
    B.wall.color('#ffffff').kind(STY.blankbrick, 2, 1, 1); B.wall.box(438, yc + s * 18, -.6, .55, 2.6, 2.4, 0);
  }
  for (const q of [.4, .6]) { const p = P(q, 0, 0); for (const s of [-1, 1]) { B.plain.color('#97a09d'); B.plain.box(p[0], yc + s * 5.2, -1.2, brZ(q) - .5, 2.6, 2.4, 0); } }
  // 桥头花池、石球
  const T = [];
  for (const [x, w, d, s] of [[394.6, 7.4, 5.6, -1], [394.6, 7.4, 5.6, 1], [479.6, 6.6, 5.2, -1], [479.6, 6.6, 5.2, 1]]) { const y = yc + s * 10.6; B.plain.color('#c6c4bb'); B.plain.box(x, y, 0, .62, w, d, 0); S.color('#ffffff').kind(K.grass); S.quad([x - w / 2 + .3, y - d / 2 + .3, .64], [x + w / 2 - .3, y - d / 2 + .3, .64], [x + w / 2 - .3, y + d / 2 - .3, .64], [x - w / 2 + .3, y + d / 2 - .3, .64]); T.push([x, y, 2, .82]); }
  const ball = (x, y) => { B.plain.color('#bdbab0'); B.plain.cyl(x, y, 0, .12, .2, .18, 10, false); B.plain.surf((s, t) => { const a = s * TAU, e = (t - .5) * Math.PI; return [x + Math.cos(a) * Math.cos(e) * .3, y + Math.sin(a) * Math.cos(e) * .3, .4 + Math.sin(e) * .3]; }, 12, 7); };
  for (let i = 0; i < 9; i++) { ball(391.6, yc - 6.4 + i * 1.6); ball(487, yc - 7.2 + i * 1.8); ball(489.6, yc - 6.3 + i * 1.8); }
  // 西岸亲水台阶(以浅阶示意)
  for (const s of [-1, 1]) for (const [x, k] of [[396.2, 0], [397.1, 1], [398, 2], [398.9, 3], [402, 1], [402.9, 2], [403.8, 3]]) { const a = [x + 1.2, yc + s * 15.6], b = [x - .4, yc + s * 52]; B.plain.color(k % 2 ? '#a9a69c' : '#bcb8ad'); B.plain.beam([...a, 0], [...b, 0], .42, .1); }
  return { trees: T, clear: [[[388, yc - 16], [408, yc - 16], [408, yc + 16], [388, yc + 16]], [[464, yc - 13.6], [494, yc - 13.6], [494, yc + 13.6], [464, yc + 13.6]]] };
}
/** 倒锥灯头的步道灯 */
function lamp(B, x, y, z = 0, h = 5.6) { B.metal.color('#a6acaf'); B.metal.cyl(x, y, z, z + h - .9, .1, .07, 8, false); B.metal.cyl(x, y, z + h - .9, z + h - .14, .08, .34, 12, false); B.metal.cyl(x, y, z + h - .14, z + h, .34, .58, 16, false); B.metal.cyl(x, y, z + h, z + h + .05, .58, .58, 16); B.glow.color('#fff0d2'); B.glow.cyl(x, y, z + h - .3, z + h - .16, .3, .36, 12); }

// ------------------------------------------------------------------ 东门: 年份石、校名墙、岗亭、旗杆、水池
export function eastGate(B, byId) {
  const th = GATE, u = [Math.cos(th), Math.sin(th)], n = [-u[1], u[0]], at = (r, v, z) => { const p = [C[0] + u[0] * r + n[0] * v, C[1] + u[1] * r + n[1] * v]; if (z !== undefined) p.push(z); return p; };
  const GR = '#c6b9a2', S = B.surf;
  // 桥面中分带: 石材铺地
  { const q = [at(273, -4.7), at(362, -4.7), at(362, 4.7), at(273, 4.7)]; S.color('#ffffff').kind(K.plaza, th); S.quad(...q.map(p => [...p, .14]), null, [0, 0, 1]); for (const s of [-1, 1]) { B.plain.color('#c7bfb0'); B.plain.beam(at(273, s * 4.7, -.8), at(362, s * 4.7, -.8), .3, .98); } B.plain.color('#8f8a7f'); B.plain.quad(...q.slice().reverse().map(p => [...p, -.8])); }
  for (const s of [-1, 1]) for (let r = 277; r <= 357; r += 8) { const p = at(r, s * 17); B.plain.color('#cfc8ba'); B.plain.box(p[0], p[1], 0, 1.3, .5, .5, th); if (r < 350) B.plain.beam(at(r, s * 17, .85), at(r + 8, s * 17, .85), .24, .22); }
  // 十二方年份石 1905–2015, 左右交错; 内侧面向步道斜削
  const YEAR = [[1905, '乙巳蛇'], [1915, '乙卯兔'], [1925, '乙丑牛'], [1935, '乙亥猪'], [1945, '乙酉鸡'], [1955, '乙未羊'], [1965, '乙巳蛇'], [1975, '乙卯兔'], [1985, '乙丑牛'], [1995, '乙亥猪'], [2005, '乙酉鸡'], [2015, '乙未羊']];
  YEAR.forEach(([y, g], i) => {
    const s = i % 2 ? 1 : -1, r = 350 - i * 6.2, v0 = 2.3 * s, v1 = 4.6 * s, d = .95, quad = (e, k) => ccw([at(r - d * k, v0 - e * s), at(r + d * k, v0 - e * s), at(r + d * k, v1), at(r - d * k, v1)]);
    SOLID.push(inset(quad(.32, 1), -.3)); B.plain.color('#7b7162'); frustum(B.plain, inset(quad(0, 1), .18), inset(quad(0, 1), .18), .14, .4); B.plain.color(GR); B.plain.quad(...inset(quad(.32, 1), 0).slice().reverse().map(p => [...p, .4])); frustum(B.plain, quad(.32, 1), quad(-.12, .92), .4, 2.05);
    const c = at(r + d * .97 + .03, (v0 + v1) / 2); sign(String(y), [...c, 1.5], n, .62, { color: '#7d7261', gap: .04 }); sign('农历' + g + '年', [...c, .95], n, .22, { color: '#7d7261' });
  });
  // 校名墙
  SOLID.push([at(275.6, -5.8), at(277.4, -5.8), at(277.4, 5.8), at(275.6, 5.8)]);
  { const c = at(276.5, 0); B.wall.color('#ffffff').kind(STY.granite, 11, 3.8, 1); B.wall.box(c[0], c[1], .14, 3.9, 1.1, 11, th); B.plain.color('#b5a990'); B.plain.box(c[0], c[1], 0, .3, 2, 12, th); const f = at(277.09, 0); sign('天津大学', [...f, 2.95], n, .95, { color: '#6f6552', font: KAI, gap: .35 }); sign('TIANJIN UNIVERSITY', [...f, 2.05], n, .34, { color: '#6f6552', gap: .16 }); sign('1895–2015', [...f, 1.4], n, .3, { color: '#6f6552', gap: .1 }); }
  // 入口地刻与不锈钢护栏
  { const c = at(357.6, 0); B.plain.color('#b8ab94'); B.plain.box(c[0], c[1], .1, .26, .9, 3.4, th); sign('20th CENTURY', at(357.6, 0, .28), n, .42, { color: '#786c59', up: [-u[0], -u[1], 0] }); B.metal.color('#c9ccce'); for (const r of [357, 358.4]) { for (const v of [-1.9, 0, 1.9]) { const p = at(r, v); B.metal.cyl(p[0], p[1], .1, .95, .06, .06, 8); } B.metal.beam(at(r, -1.95, .92), at(r, 1.95, .92), .11, .11); } }
  // 岗亭: 深色砖身、长条玻璃, 米色厚檐向车道挑出并斜收
  for (const id of [528929232, 528929233]) {
    const q = ccw(byId[id].p[0][0]), c = [0, 1].map(k => q.reduce((a, p) => a + p[k], 0) / 4), side = Math.sign((c[0] - C[0]) * n[0] + (c[1] - C[1]) * n[1]), R = (du, dv0, dv1) => ccw([[-du, dv0], [du, dv0], [du, dv1], [-du, dv1]].map(([a, b]) => [c[0] + u[0] * a - n[0] * side * b, c[1] + u[1] * a - n[1] * side * b]));
    prism(B, [R(3.4, -3.6, 2.6)], 0, 3.3, 'dark', { ph: 0, cornice: false, seed: 5 }); const g = R(3.46, -1.9, 2.66); for (let i = 0; i < 4; i++) { const p = g[i], w = g[(i + 1) % 4]; B.glass.color('#ffffff').kind(.9, 1.3, 3); B.glass.quad([...p, 1.05], [...w, 1.05], [...w, 2.75], [...p, 2.75]); }
    const lo = R(4.6, -4.8, 3.6), hi = R(5.2, -5.2, 5.6); B.plain.color('#cbbfa9'); frustum(B.plain, lo, hi, 3.2, 3.75); frustum(B.plain, hi, hi, 3.75, 4.35); B.plain.color('#a69a86'); B.plain.quad(...lo.slice().reverse().map(p => [...p, 3.2])); S.color('#ffffff').kind(K.roofPale); S.poly([inset(hi, .4)], 4.38);
    for (const v of [5.4, 11]) { const p = at(287, side * v); B.metal.color('#d8d9d6'); B.metal.box(p[0], p[1], 0, 1.15, .4, .5, th); B.plain.color(v > 6 ? '#e8e4da' : '#d2573f'); B.plain.beam(at(287, side * v, 1), at(287, side * (v + 4.4), 1), .1, .12); }
    const l = at(296, side * 6); B.plain.color('#c6b9a2'); B.plain.box(l[0], l[1], 0, 1, 1, 1, th); lamp(B, l[0], l[1], 1, 3.2);
  }
  // 旗杆
  { const f = at(103.6, 1.6); B.plain.color('#d5d0c4'); B.plain.box(f[0], f[1], 0, .35, 4.2, 4.2, th); B.plain.box(f[0], f[1], .35, .7, 2.6, 2.6, th); B.metal.color('#d3d6d8'); B.metal.cyl(f[0], f[1], .7, 21, .13, .07, 10); B.plain.color('#c8202a'); for (const fl of [false, true]) B.plain.surf((s, t) => { const w = Math.sin(s * 5) * .22 * s; return [f[0] - n[0] * s * 3.4 + u[0] * w, f[1] - n[1] * s * 3.4 + u[1] * w, lerp(18.4, 20.7, t) - s * .25]; }, 12, 1, fl); }
  // 校前区水池与石鼓: 占用原中分带草坪
  const lawn = ccw([[777.76, -101.73], [733.97, -85.35], [734.42, -76.47], [780.95, -92.99]]), pad = [at(114.6, -4), at(125, -4), at(125, 4), at(114.6, 4)], pool = [at(127, -3.4), at(161, -3.4), at(161, 3.4), at(127, 3.4)];
  S.color('#ffffff').kind(K.stone, th); S.poly([lawn], .06); band(B, ccw(pool), 0, .3, .7, '#cbc6ba'); { const c = at(121, 0); for (const [r, z0, z1, col] of [[2.6, 0, .3, '#cfcabd'], [2.05, .3, 1.75, '#c2bcae'], [2.2, 1.75, 1.95, '#d3cec2']]) { B.plain.color(col); B.plain.cyl(c[0], c[1], z0, z1, r, r, 40); } }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { B.plain.color(k % 2 ? '#bdb7a9' : '#c9c4b7'); B.plain.beam(at(127, s * (4.3 + k * .45), 0), at(161, s * (4.3 + k * .45), 0), .45, .28 - k * .08); }
  return { pools: [pool], clear: [[at(272, -5.4), at(364, -5.4), at(364, 5.4), at(272, 5.4)], lawn] };
}
