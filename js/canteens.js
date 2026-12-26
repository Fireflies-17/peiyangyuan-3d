// 食堂入口与招牌: 兰园、梅园、竹园、菊园、棠园。做法据照片; 照片未标朝向, 入口所在立面按外形与周边道路推定
import { ccw } from './geo.js';
import { K } from './materials.js';
import { genericBuilding, band } from './buildings.js';
import { sign, KAI, SONG } from './signs.js';
import { along, pierced, edgesOf } from './kit.js';

const CAP = '#ddd6c9', INK = '#e6e4de';
const steps = (B, W, s0, s1, d, n = 4) => { for (let i = 0; i < n; i++) { const m = W((s0 + s1) / 2, 0, d + i * .36 / 2); B.plain.color(i % 2 ? '#bdb7ab' : '#c9c3b7'); B.plain.box(m[0], m[1], 0, .15 * (n - i), s1 - s0 + i * .5, .36 * (i + 1) + .1, W.a); } };
const mark = (t, W, s, z, h, o = {}) => sign(t, W(s, z, o.d ?? .1), [W.u[0], W.u[1]], h, { color: INK, font: KAI, gap: .12, ...o });

/** 兰园: 转角体量, 二层挑出, 角部深凹廊与百叶, 首层退后的玻璃门厅 */
function lanyuan(B, b) {
  genericBuilding(B, b); const o = 3, x = 255.6 - o, yn = 93.8, ys = 77.6, H = b.h + .5, z1 = 4.7, W = along([x, yn], [x, ys]), L = W.L, N = along([272, yn + .12], [x, yn + .12]), r = [[x, ys], [272, ys], [272, yn + .12], [x, yn + .12]];
  pierced(B, [x, yn + .12], [x, ys], z1, H, 'blankbrick', [{ a: .9, b: L - 1.6, z0: z1 + 2.7, z1: H - 2.3, d: 3, mu: 1.35, mv: 1.9, rev: '#a35f4c' }], { tint: '#d3a99d' }); pierced(B, [272, yn + .12], [x, yn + .12], z1, H, 'blankbrick', [{ a: N.L - 9.6, b: N.L - 5.4, z0: z1 + 1.6, z1: H - 2.6, mu: 1, mv: 1.3 }, { a: N.L - 3.6, b: N.L - .5, z0: z1 + 2.7, z1: H - 2.3, back: 'louver', lc: '#5a6067', d: .5 }, ...[1.2, 2.1, 3, 3.9].map(a => ({ a, b: a + .3, z0: z1 + 2.4, z1: H - 3, back: 'dark', d: .3 }))], { tint: '#d3a99d' }); pierced(B, [x, ys], [255.6, ys], z1, H, 'blankbrick', [], { tint: '#d3a99d' });
  B.plain.color('#d9d1c2'); B.plain.poly([r], z1, true); B.surf.color('#ffffff').kind(K.roofPale); B.surf.poly([ccw(r)], H - .5); band(B, ccw(r), H - .14, .22, .12, CAP); B.plain.color('#e4dccd'); for (const s of [5, 10.4]) { const m = W(s, 0, -1.5); B.plain.box(m[0], m[1], H - 2.8, H - 2.3, .4, 3, W.a, true); }
  B.glass.color('#ffffff').kind(1, 1.25, 1.5); B.glass.quad(W(.8, .5, -2), W(L, .5, -2), W(L, z1, -2), W(.8, z1, -2)); B.glass.quad(N(N.L - 4.4, .5, -.7), N(N.L - .9, .5, -.7), N(N.L - .9, z1, -.7), N(N.L - 4.4, z1, -.7)); B.plain.color('#d6d0c3'); { const m = W(L - 5.4, 0, -1.8); B.plain.box(m[0], m[1], .5, 1.3, 8, .3, W.a); }
  steps(B, W, 1.4, L - 4.4, -1.6, 5); { const m = W(-.6, 0, .4); B.plain.color('#c4beb2'); B.plain.box(m[0], m[1], 0, 1, 2.6, 3, W.a); }
  mark('兰园餐厅', W, 5, z1 + 1.5, .95); mark('学二食堂', W, 10, z1 + 1.38, .62); mark('LANYUAN RESTAURANT', W, 5, z1 + .8, .26, { font: SONG });
  return { clear: [[[238, 72], [256, 72], [256, 101], [238, 101]]] };
}
/** 梅园: 二层整体挑出, 大窗配浅色窗楣, 竖排楼名 */
function meiyuan(B, b) {
  genericBuilding(B, b); const x0 = 80, x1 = 108, yb = 393.3, o = 2.2, y = yb - o, z1 = 4.5, H = b.h - 1.2, W = along([x0, y], [x1, y]), V = along([x0, yb], [x1, yb]), T = '#d9b0a4', win = [[8.6, 16.4], [18, 25.8]];
  pierced(B, [x0, y], [x1, y], z1, H, 'blankbrick', win.map(([a, c]) => ({ a, b: c, z0: z1 + 2.1, z1: z1 + 5.4, mu: 1.3, mv: 1.35, d: .3 })), { tint: T }); for (const [a, c] of win) { const m = W((a + c) / 2, 0, .05); B.plain.color(CAP); B.plain.box(m[0], m[1], z1 + 5.4, z1 + 5.62, c - a + .3, .4, 0, true); }
  for (const [p, q] of [[[x0, yb], [x0, y]], [[x1, y], [x1, yb]]]) pierced(B, p, q, z1, H, 'blankbrick', [], { tint: T }); const r = [[x0, y], [x1, y], [x1, yb + .5], [x0, yb + .5]]; B.plain.color('#c7beb0'); B.plain.poly([r], z1, true); B.surf.color('#ffffff').kind(K.roofPale); B.surf.poly([r], H - .4); band(B, r, H - .14, .22, .12, CAP);
  pierced(B, [x0 + 3, yb - .15], [x1, yb - .15], 0, z1, 'blankbrick', [{ a: 3.3, b: 9, z0: .5, z1: z1 - .3, mu: 1.35, mv: 2.6, glow: 1 }, { a: 10.2, b: 17, z0: 1.3, z1: z1 - .3, mu: 1.3, mv: 1.1, glow: 1 }, { a: 18, b: 23.6, z0: 1.3, z1: z1 - .3, mu: 1.3, mv: 1.1 }], { tint: T }); steps(B, V, 4.6, 14, .2, 3);
  mark('梅园餐厅', W, 3.6, z1 + 3.8, .82, { vert: true }); mark('学一食堂', W, 2.4, z1 + 3.3, .5, { vert: true });
  return { clear: [[[80, 380], [104, 380], [104, 393], [80, 393]]] };
}
/** 竹园: 高低两体块, 高体块端墙竖排楼名 */
function zhuyuan(B, b) {
  genericBuilding(B, { ...b, tint: '#cdb8b0' }); const p = [126, -520.9], q = [144.7, -520.6], W = along([p[0], p[1] - 1.6], [q[0], q[1] - 1.6]), T = '#cdb8b0', H = b.h + 1.8;
  pierced(B, W(0, 0).slice(0, 2), W(W.L, 0).slice(0, 2), 0, H, 'blankbrick', [{ a: 9.6, b: 16.4, z0: 0, z1: 3.6, mu: 1.3, mv: 2.5, d: 1.4, glow: 1 }, { a: 10, b: 16, z0: 6, z1: 9, mu: 1.3, mv: 1.4 }], { tint: T }); const r = [W(0, 0).slice(0, 2), W(W.L, 0).slice(0, 2), [144.7, -508], [126, -508]];
  for (const [a, c] of edgesOf(r).slice(1)) pierced(B, a, c, a[1] < -515 || c[1] < -515 ? 0 : b.h - 1.2, H, 'blankbrick', [], { tint: T }); B.surf.color('#ffffff').kind(K.roofPale); B.surf.poly([r], H - .5); band(B, r, H - .1, .2, .1, '#3d3f41'); steps(B, W, 9, 17, .1, 3);
  mark('竹园餐厅', W, 3.4, H - 4.2, 1.15, { vert: true }); mark('学四食堂', W, 5.6, H - 4.4, .72, { vert: true });
}
/** 菊园(清真): 转角砖门廊, 单根白色圆柱, 无障碍坡道 */
function juyuan(B, b) {
  genericBuilding(B, b); const x = 137.4, y0 = 463, y1 = 475, o = 3.6, T = '#d9b0a4', W = along([x + o, y0], [x + o, y1]), V = along([x, y0], [x, y1]), z0 = 4, H = 6.6, r = [[x, y0], [x + o, y0], [x + o, y1], [x, y1]];
  pierced(B, [x + o, y0], [x + o, y1], z0, H, 'blankbrick', [], { tint: T }); for (const [p, q] of [[[x, y0], [x + o, y0]], [[x + o, y1], [x, y1]]]) pierced(B, p, q, z0, H, 'blankbrick', [], { tint: T }); pierced(B, [x + o, y0 - .01], [x + o, y0 + 1.8], 0, z0, 'blankbrick', [], { tint: T }); pierced(B, [x, y0], [x + o, y0], 0, z0, 'blankbrick', [], { tint: T }); pierced(B, [x + o, y0 + 1.8], [x, y0 + 1.8], 0, z0, 'blankbrick', [], { tint: T });
  B.plain.color('#d9d1c2'); B.plain.poly([r], z0, true); B.surf.color('#ffffff').kind(K.roofPale); B.surf.poly([r], H - .3); band(B, r, H - .06, .26, .16, CAP); { const c = W(W.L - .7, 0, -.7); B.plain.color('#e6e3db'); B.plain.cyl(c[0], c[1], 0, z0, .46, .46, 18, false); }
  B.glass.color('#ffffff').kind(1, 1.3, 2.5); B.glass.quad(V(2.2, .3, .1), V(10.6, .3, .1), V(10.6, 3, .1), V(2.2, 3, .1)); B.plain.color('#1f5a43'); B.plain.quad(V(2.2, 3, .14), V(10.6, 3, .14), V(10.6, 3.9, .14), V(2.2, 3.9, .14)); mark('天大清真餐厅', V, 6.4, 3.45, .62, { color: '#d9952f', d: .2 });
  B.plain.color('#c4beb2'); { const c = V(6.4, 0, 1.8); B.plain.box(c[0], c[1], 0, .3, 11, 3.6, V.a); } for (const s of [6, 8.2]) { B.metal.color('#9da3a6'); for (const h of [.5, .95]) B.metal.beam(V(s, .3 + h, 1.6), V(s, h - .02, 6.2), .05, .05); for (let k = 0; k < 5; k++) { const c = V(s, 0, 1.6 + k * 1.15); B.metal.box(c[0], c[1], 0, 1.25 - k * .07, .05, .05, V.a); } }
  mark('菊园餐厅', W, 4.2, 5.45, .8, { color: '#8d9194' }); mark('清真食堂', W, 8.2, 5.4, .58, { color: '#8d9194' });
  return { clear: [[[138, 462], [150, 462], [150, 478], [138, 478]]] };
}
export const CANTEENS = { 528910364: lanyuan, 528934968: meiyuan, 528988923: zhuyuan, 528934967: juyuan };
/** 棠园南入口: 楼名与首层玻璃 */
export function tangyuanSign(B) { const W = along([-190, 69.4], [-132, 69.7]); mark('棠园餐厅', W, 30, 5.7, 1.05); mark('学三食堂', W, 35.6, 5.6, .72); mark('TANGYUAN RESTAURANT', W, 30, 4.86, .32, { font: SONG }); mark('THIRD STUDENT CANTEEN', W, 35.6, 4.86, .22, { font: SONG }); B.plain.color('#33363c'); B.plain.quad(W(19, 3.4, .08), W(26.4, 3.4, .08), W(26.4, 6.4, .08), W(19, 6.4, .08)); }
