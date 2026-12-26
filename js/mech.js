// 机械教学组团(34、35、36 楼): 深褐砖、浅色横带、白色外框与白色涂料体块; 轮廓据 OSM, 分块与屋面据影像, 立面据照片
import { ccw, lerp, bbox } from './geo.js';
import { STY, K } from './materials.js';
import { prism, band, furnish } from './buildings.js';
import { sign, HEI } from './signs.js';
import { along, pierced, flight, glassCanopy } from './kit.js';

const PALE = '#cfc9bb', WHITE = '#e3e0d8', GREY = '#7c7a76';
const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const block = (B, r, h, style, o = {}) => { const i = prism(B, [r], o.z0 ?? 0, h, style, { trim: PALE, ph: .8, ...o }); if (o.gear) furnish(B, i, h - .8, o.gear, o.seed ?? 3); return i; };
/** 低缓双坡白色金属屋面, 脊平行于 y */
function whiteRoof(B, r, h, rise = 1) { const [x0, y0, x1, y1] = bbox(r), m = (x0 + x1) / 2, S = B.surf.color('#ffffff').kind(K.metal); S.quad([x0 - .3, y0 - .3, h], [m, y0 - .3, h + rise], [m, y1 + .3, h + rise], [x0 - .3, y1 + .3, h], [[y0, 0], [y0, 9], [y1, 9], [y1, 0]]); S.quad([m, y0 - .3, h + rise], [x1 + .3, y0 - .3, h], [x1 + .3, y1 + .3, h], [m, y1 + .3, h + rise], [[y0, 0], [y0, 9], [y1, 9], [y1, 0]]); B.plain.color('#c6c5bf'); B.plain.tri([x0 - .3, y0 - .3, h], [x1 + .3, y0 - .3, h], [m, y0 - .3, h + rise]); B.plain.tri([x1 + .3, y1 + .3, h], [x0 - .3, y1 + .3, h], [m, y1 + .3, h + rise]); band(B, r, h - .35, .35, .3, '#d6d4cc'); }

// ------------------------------------------------------------------ 36 楼: 西南角室外大台阶直上二层
export function building36(B) {
  block(B, rect(275, 351, -487, -469.4), 19, 'mech', { roof: K.gravel, seed: 1, gear: 'plain' }); block(B, rect(287, 351, -496, -487), 9, 'mech', { seed: 2 });
  block(B, rect(275, 288, -510, -487), 9.2, 'mech', { roof: K.roofRed, seed: 3 }); block(B, [[274, -548], [368, -548], [368, -530], [288, -530], [288, -510], [274, -510]], 19, 'mech', { roof: K.gravel, seed: 4, gear: 'equip' });
  block(B, rect(288, 379, -555.5, -548), 4.9, 'mech', { seed: 5, ph: .5 }); block(B, rect(368, 379, -548, -481), 9.2, 'mech', { seed: 6 });
  const lab = rect(379, 405.5, -569, -464); prism(B, [lab], 0, 11.4, 'mech', { ph: 0, cornice: false, seed: 7 }); whiteRoof(B, lab, 11.4, 1.1);
  // 大台阶: 自二层平台向南下行
  const z = 4.32; B.plain.color('#c9c6bd'); B.plain.box(278.6, -551.4, 0, z, 18.4, 6.8, 0); const D = flight(B, [269.4, -554.8], [287.8, -554.8], z, .46, { rails: 5 });
  const W = along([274, -548], [368, -548]); B.glass.color('#ffffff').kind(1, 1.2, 2.4); B.glass.quad(W(1.6, z, .12), W(13, z, .12), W(13, z + 3, .12), W(1.6, z + 3, .12)); glassCanopy(B, [274, -548], [368, -548], .4, 14.6, z + 3.5, 4.6, { ties: 3.4 });
  for (const s of [269.7, 287.5]) { B.metal.color('#7f95a3'); for (const h of [.5, 1]) B.metal.beam([s, -554.8, z + h], [s, -548.2, z + h], .08, .06); }
  return { clear: [rect(265, 292, -558 - D, -546)] };
}

// ------------------------------------------------------------------ 35 楼(实践教学中心): 北侧四个白色涂料体块带红色竖板; 东端屋面网格构架; 南侧白色金属屋面实验厅
export function building35(B) {
  block(B, [[306, -621.5], [385, -621.5], [385, -651], [404.5, -651], [404.5, -603], [306, -603]], 18.6, 'mech', { roof: K.slate, seed: 11, gear: 'plain' });
  const S = rect(253, 371, -686.5, -654.5); block(B, S, 14.4, 'mech', { roof: K.gravel, seed: 12 }); // 主实训厅, 屋脊一线采光带
  for (let x = 258; x < 368; x += 4.9) { B.plain.color('#8d9190'); B.plain.box(x, -670, 13.6, 14.1, 2.6, 8.6, 0); B.surf.color('#ffffff').kind(K.solar); B.surf.quad([x - 1.2, -674.2, 14.14], [x + 1.2, -674.2, 14.14], [x + 1.2, -665.8, 14.14], [x - 1.2, -665.8, 14.14]); }
  const E = rect(371, 405, -686.5, -655); block(B, E, 18.6, 'mech', { roof: K.gravel, seed: 13, gear: 'equip' }); for (let i = 0; i <= 8; i++) { const x = lerp(371.4, 404.6, i / 8), y = lerp(-686, -655.4, i / 8); B.plain.color('#b8a893'); B.plain.beam([x, -686, 18.4], [x, -655.4, 18.4], .45, .7); B.plain.beam([371.4, y, 18.4], [404.6, y, 18.4], .45, .7); }
  const L = rect(303, 336, -736.6, -688); prism(B, [L], 0, 9.8, 'mech', { ph: 0, cornice: false, seed: 14 }); whiteRoof(B, L, 9.8, .9);
  // 白色体块: 二、三层带形窗, 首层灰色退后
  let n = 0; for (const [x0, x1] of [[256, 286], [291, 320], [325, 344.5], [348, 370.5]]) {
    const y = -645.8, r = rect(x0, x1, -655, y), z0 = 4.1, H = 13.3, W = along([x1, y], [x0, y]), Lw = W.L, hs = [], red = [];
    for (const z of [5.5, 9.9]) { let s = 1.5, k = n * 5; while (s < Lw - 2.2) { const w = 1.32; hs.push({ a: s, b: Math.min(Lw - 1.4, s + w), z0: z, z1: z + 2.5, d: .22, mu: 9, mv: 9, rev: '#55585a', glow: .8 }); if ([0, 4, 6, 11, 13, 17, 20].includes((k + (z > 8 ? 3 : 0)) % 22)) red.push([s, z]); s += w + .07; k++; } }
    pierced(B, [x1, y], [x0, y], z0, H, 'white', hs, { rev: '#55585a' }); B.plain.color('#a01a28'); for (const [s, z] of red) B.plain.quad(W(s, z, -.16), W(s + 1.32, z, -.16), W(s + 1.32, z + 2.5, -.16), W(s, z + 2.5, -.16));
    for (const [p, q] of [[[x0, y], [x0, -655]], [[x1, -655], [x1, y]]]) { B.wall.color('#ffffff').kind(STY.white, 9, 9, 3); B.wall.quad([...p, z0], [...q, z0], [...q, H], [...p, H]); }
    B.plain.color('#8b8983'); B.plain.poly([r], z0, true); prism(B, [rect(x0 + .8, x1 - .8, -655, y - 1.1)], 0, z0, 'glass', { ph: 0, cornice: false, tint: '#c4c2bc', seed: n }); band(B, r, z0, .75, .08, GREY); band(B, r, 9, .3, .06, '#c9c5ba'); B.surf.color('#ffffff').kind(K.roofPale); B.surf.poly([r], H - .4); band(B, r, H - .25, .3, .1, WHITE); n++;
    if (n < 4) { B.wall.color('#ffffff').kind(STY.white, 9, 9, 3); const xa = x1, xb = [291, 325, 348][n - 1]; B.wall.quad([xb, -651.5, 3.6], [xa, -651.5, 3.6], [xa, -651.5, 9.4], [xb, -651.5, 9.4]); B.plain.color('#26282a'); B.plain.quad([xb, -651.6, 0], [xa, -651.6, 0], [xa, -651.6, 3.6], [xb, -651.6, 3.6]); B.surf.kind(K.roofPale); B.surf.poly([rect(xa, xb, -655, -651.5)], 9.3); }
  }
}

// ------------------------------------------------------------------ 34 楼(热动力大楼): 北翼白色外框夹深褐砖肋, 西长墙窄条窗, 转角玻璃连接体
export function building34(B, b, generic) {
  const r = b.p[0][0].filter(p => p[0] > 500); generic(B, { ...b, p: [[ccw([...r, [508, -803.5], [508, -707.9]])]], st: 'mech' }); // 西侧 13 m 进深与北翼另建
  const H = 19.6, x0 = 450.5, x1 = 514, xw = 495.3, ys = -726.4, yn = -708;
  // 北翼
  prism(B, [rect(x0 + .8, x1, ys + 2.2, yn - .3)], 0, 4.6, 'glass', { ph: 0, cornice: false, seed: 3 }); B.plain.color(WHITE); B.plain.poly([rect(x0, x1, ys, yn)], 4.3, true);
  prism(B, [rect(x0 + .5, x1, ys + .8, yn - .3)], 4.3, H, 'slit', { roof: K.roofPale, trim: WHITE, seed: 4, ph: .9 });
  const W = along([x0, ys], [xw, ys]), bar = (s0, s1, z0, z1, d = .8, o = 0) => { const m = W((s0 + s1) / 2, 0, o - d / 2); B.plain.color(WHITE); B.plain.box(m[0], m[1], z0, z1, s1 - s0, d, W.a, true); };
  bar(0, W.L, 4.2, 5); bar(0, W.L, H - .9, H + .15); bar(0, .9, 4.2, H + .15); B.glass.color('#ffffff').kind(.7, 1.25, 1.85); B.glass.quad(W(.9, 5, -.7), W(6.6, 5, -.7), W(6.6, H - .9, -.7), W(.9, H - .9, -.7));
  for (let s = 7.2; s < W.L - .4; s += 1.36) { const m = W(s, 0, -.4); B.wall.color('#c9b5ac').kind(STY.blankbrick, 2, 13, s % 7); B.wall.box(m[0], m[1], 5, H - .9, .5, .8, W.a); }
  { const V = along([x0, yn], [x0, ys]); B.wall.color('#ffffff').kind(STY.white, V.L, 15, 3); B.wall.quad(V(0, 4.2), V(V.L, 4.2), V(V.L, H + .15), V(0, H + .15)); B.plain.color('#a9a69e'); for (let k = 0; k < 4; k++) { const z = lerp(4.2, H, k / 4), zz = lerp(4.2, H, (k + 1) / 4); if (k) B.plain.quad(V(0, z - .03, .02), V(V.L, z - .03, .02), V(V.L, z + .03, .02), V(0, z + .03, .02)); for (const [a, c] of [[0, V.L / 2], [V.L / 2, V.L]]) B.plain.quad(V(a, z, .02), V(a + .09, z, .02), V(c, zz, .02), V(c - .09, zz, .02)); } const N = along([x1, yn], [x0, yn]); B.plain.color(WHITE); for (const [z, h] of [[4.2, .8], [H - .9, 1.05]]) { const m = N(N.L / 2, 0, -.1); B.plain.box(m[0], m[1], z, z + h, N.L, .8, 0, true); } }
  // 西长墙: 白色横檐以上三排窄条窗, 首层玻璃; 近北端顶部两层为玻璃盒
  const p = [xw, ys], q = [496, -799.2], V = along(p, q), h = 18.4, z0 = 4.6; B.glass.color('#ffffff').kind(.9, 1.35, 2.8); B.glass.quad(V(0, .7, -1.4), V(V.L, .7, -1.4), V(V.L, z0, -1.4), V(0, z0, -1.4)); B.plain.color('#c4bfb3'); B.plain.quad(V(0, 0, -1.3), V(V.L, 0, -1.3), V(V.L, .8, -1.3), V(0, .8, -1.3));
  B.wall.color('#ffffff').kind(STY.slit, V.L - 19.2, h - z0, 6); B.wall.quad(V(19.2, z0 + .5), V(V.L, z0 + .5), V(V.L, h), V(19.2, h), [[0, .5], [V.L - 19.2, .5], [V.L - 19.2, h - z0], [0, h - z0]]); B.wall.kind(STY.slit, 19.2, 4.3, 7); B.wall.quad(V(0, z0 + .5), V(19.2, z0 + .5), V(19.2, 9.6), V(0, 9.6), [[0, .5], [19.2, .5], [19.2, 5], [0, 5]]);
  B.glass.color('#ffffff').kind(.75, 1.2, 2.2); B.glass.quad(V(0, 9.6, .12), V(19.2, 9.6, .12), V(19.2, h - .3, .12), V(0, h - .3, .12)); B.metal.color('#3b4145'); for (const z of [9.45, h - .35]) { const m = V(9.6, 0, .1); B.metal.box(m[0], m[1], z, z + .3, 19.4, .35, V.a, true); }
  { const m = V(V.L / 2, 0, -.6); B.plain.color(WHITE); B.plain.box(m[0], m[1], z0 - .15, z0 + .6, V.L, 1.8, V.a, true); B.plain.color('#5a4a43'); const t = V(V.L / 2, 0, -.2); B.plain.box(t[0], t[1], h, h + .18, V.L, .7, V.a, true); }
  for (let s = 4; s < V.L; s += 9.6) { const c = V(s, 0, -.5); B.plain.color(WHITE); B.plain.box(c[0], c[1], 0, z0, .75, .75, V.a); } B.surf.color('#ffffff').kind(K.gravel); B.surf.poly([ccw([[xw + .2, ys], [496.3, -799], [508.4, -803.5], [508.4, ys]])], h - .5); { const E = along([496, -799.2], [508, -803.6]); B.wall.color('#ffffff').kind(STY.mech, E.L, h, 6); B.wall.quad(E(0, 0), E(E.L, 0), E(E.L, h), E(0, h)); }
  { const m = V(31, 0, 1.6); B.plain.color('#c9c6bd'); B.plain.box(m[0], m[1], 0, .5, 9, 3.4, V.a); }
  sign('热动力大楼', [...V(40, 0, .16).slice(0, 2), h - 1], [V.u[0], V.u[1]], 1.15, { color: '#d9d6cf', font: HEI, gap: .5 });
}
