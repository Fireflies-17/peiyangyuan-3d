// 地表、水岸、道路标线、桥梁、运动场
import { Buf, dist, ccw, lerp } from './geo.js';
import { K } from './materials.js';

const KIND = { road: K.asphalt, pool: K.bed, bike: K.bike, sport: K.track, sportpad: K.courtGreen, lawn: K.grass, deck: K.deck, plaza: K.plaza, ped: K.plaza, path: K.walk, parking: K.parking, curbgreen: K.grass, walk: K.walk, apron: K.walk, wetland: K.reed, forest: K.forest, grass: K.grass, farm: K.farm, campus: K.soil, base: K.base };

export function buildGround(B, D) {
  const g = new Buf(); g.color('#ffffff');
  for (const [k, polys] of Object.entries(D.layers)) {
    if (k === 'pool' || k === 'sport') continue;
    g.kind(KIND[k], k === 'deck' ? .5 : 0);
    for (const p of polys) g.poly(p, 0);
  }
  g.kind(K.track); for (const p of D.layers.sport) g.poly(p, 0);
  // 驳岸
  const P = B.plain;
  for (const poly of D.water) for (const r of poly) for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length]; if (dist(a, b) < .05) continue;
    P.color('#8b8271'); P.quad([...b, -2.6], [...a, -2.6], [...a, 0], [...b, 0]);
  }
  for (const poly of D.layers.pool) for (const r of poly) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; P.color('#4b4a47'); P.quad([...b, -.5], [...a, -.5], [...a, 0], [...b, 0]); }
  // 校内道路路缘石
  const [cx0, cy0, cx1, cy1] = [-1100, -830, 900, 800];
  for (const poly of D.layers.road) for (const r of poly) for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], L = dist(a, b); if (L < .3 || a[0] < cx0 || a[0] > cx1 || a[1] < cy0 || a[1] > cy1) continue;
    const nx = (b[1] - a[1]) / L * .2, ny = -(b[0] - a[0]) / L * .2; P.color('#b9b4a8');
    const A = [...a, 0], C = [...b, 0], a2 = [a[0] + nx, a[1] + ny], b2 = [b[0] + nx, b[1] + ny], h = .11;
    P.quad([...b, 0], [...a, 0], [...a, h], [...b, h]); P.quad([...a, h], [...a2, h], [...b2, h], [...b, h]); P.quad([...a2, 0], [...b2, 0], [...b2, h], [...a2, h]);
  }
  bridges(B, D); pitches(B, D);
  return g;
}

function dash(P, l, off, w, on, gap, z = .025) {
  let acc = 0;
  for (let i = 0; i < l.length - 1; i++) {
    const a = l[i], b = l[i + 1], L = dist(a, b); if (L < .1) continue;
    const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, nx = -uy, ny = ux; let s = 0;
    while (s < L) {
      const per = on + gap, ph = (acc + s) % per; let e = Math.min(L, s + (ph < on ? on - ph : per - ph)); if (e - s < .01) e = s + .01;
      if (ph < on) { const q = (t, v) => [a[0] + ux * t + nx * (off + v), a[1] + uy * t + ny * (off + v), z]; P.quad(q(s, -w / 2), q(e, -w / 2), q(e, w / 2), q(s, w / 2)); }
      s = e;
    }
    acc += L;
  }
}
export function buildMarks(D) {
  const P = new Buf();
  for (const m of D.marks) {
    if (m.k === 'motorway') { P.color('#d8d8d4'); for (const o of [-3.7, 0, 3.7]) dash(P, m.l, o, .16, 6, 9); for (const o of [-7, 7]) dash(P, m.l, o, .2, 1e6, 0); continue; }
    if (m.w >= 9) { P.color('#dcdcd8'); dash(P, m.l, 0, .15, 4, 6); for (const o of [-m.w / 2 + .5, m.w / 2 - .5]) dash(P, m.l, o, .14, 1e6, 0); }
    else if (m.w >= 7) { P.color(m.o ? '#dcdcd8' : '#c9a648'); dash(P, m.l, 0, .13, 3, 4.5); }
  }
  return P;
}

function bridges(B, D) {
  const P = B.plain;
  for (const b of D.bridges) {
    const L = dist(b.a, b.b), ux = (b.b[0] - b.a[0]) / L, uy = (b.b[1] - b.a[1]) / L, nx = -uy, ny = ux, w = b.w + (b.inn && b.hw === 'residential' ? 1.2 : .6);
    const at = (t, v, z) => [b.a[0] + ux * t + nx * v, b.a[1] + uy * t + ny * v, z];
    P.color('#a8a398'); for (const s of [-1, 1]) { P.beam(at(0, s * w / 2, -.9), at(L, s * w / 2, -.9), .5, 1.06); }
    P.quad(at(0, w / 2, -.7), at(L, w / 2, -.7), at(L, -w / 2, -.7), at(0, -w / 2, -.7));
    if (L > 16) { const n = Math.floor(L / 14); for (let i = 1; i <= n; i++) { const c = at(L * i / (n + 1), 0, 0); P.color('#8f8a7f'); P.box(c[0], c[1], -2.6, -.7, 1, w - .4, Math.atan2(uy, ux)); } }
    if (L < 9 && !b.inn) continue;
    for (const s of [-1, 1]) {
      const n = Math.max(1, Math.round(L / 2.4)); P.color('#cfc9bd');
      for (let i = 0; i <= n; i++) { const c = at(L * i / n, s * w / 2, 0); P.box(c[0], c[1], .1, 1.18, .24, .24, Math.atan2(uy, ux)); }
      P.beam(at(0, s * w / 2, .95), at(L, s * w / 2, .95), .16, .14); P.beam(at(0, s * w / 2, .45), at(L, s * w / 2, .45), .08, .08);
    }
  }
}

function pitches(B, D) {
  const S = B.surf, P = B.plain;
  for (const p of D.pitches) {
    const ca = Math.cos(p.a), sa = Math.sin(p.a), at = (u, v, z = .04) => [p.c[0] + u * ca - v * sa, p.c[1] + u * sa + v * ca, z];
    const rect = (u0, v0, u1, v1, z = .03) => S.quad(at(u0, v0, z), at(u1, v0, z), at(u1, v1, z), at(u0, v1, z), [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
    const line = (u0, v0, u1, v1, w = .1) => { const L = Math.hypot(u1 - u0, v1 - v0), x = -(v1 - v0) / L * w / 2, y = (u1 - u0) / L * w / 2; P.color('#eceae4'); P.quad(at(u0 - x, v0 - y, .05), at(u1 - x, v1 - y, .05), at(u1 + x, v1 + y, .05), at(u0 + x, v0 + y, .05)); };
    const box = (u0, v0, u1, v1, w) => { line(u0, v0, u1, v0, w); line(u1, v0, u1, v1, w); line(u1, v1, u0, v1, w); line(u0, v1, u0, v0, w); };
    const arcL = (cu, cv, r, a0, a1, w = .1, n = 28) => { for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n); line(cu + Math.cos(a) * r, cv + Math.sin(a) * r, cu + Math.cos(b) * r, cv + Math.sin(b) * r, w); } };
    const soccer = (L, W) => {
      const l = L / 2, w = W / 2; box(-l, -w, l, w, .14); line(0, -w, 0, w, .14); arcL(0, 0, Math.min(9.15, W * .16), 0, Math.PI * 2, .14, 40);
      const f = Math.min(1, W / 64); for (const s of [-1, 1]) { box(s * l, -20.15 * f, s * (l - 16.5 * f), 20.15 * f, .14); box(s * l, -9.15 * f, s * (l - 5.5 * f), 9.15 * f, .14); P.color('#f4f4f0'); const g = 3.66 * f, h = 2.44 * Math.max(.75, f); for (const y of [-g, g]) { const c = at(s * l, y); P.box(c[0], c[1], 0, h, .13, .13, p.a); const c2 = at(s * (l + 1.6), y); P.beam([c[0], c[1], h - .1], [c2[0], c2[1], 0], .07, .07); } P.beam(at(s * l, -g, h - .12), at(s * l, g, h - .12), .13, .13); }
    };
    S.color('#ffffff');
    if (p.k === 'track') { // 400 m 跑道
      const W = p.W, L = p.L, R = W / 2, half = L / 2 - R; const iw = W - 19.6; S.kind(K.turf); rect(-half - 9, -iw / 2 + 1, half + 9, iw / 2 - 1); soccer(Math.min(104, (half + 9) * 2 - 4), Math.min(68, iw - 6));
      for (let i = 0; i <= 8; i++) { const r = R - .4 - i * 1.18; for (const s of [-1, 1]) { line(-half, s * r, half, s * r, .07); arcL(s * half, 0, r, s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI * 1.5, .07, 34); } }
      for (const s of [-1, 1]) for (const t of [-1, 1]) { const c = at(s * (half + 24), t * (R + 5)); B.metal.color('#c5c8ca'); B.metal.cyl(c[0], c[1], 0, 21, .32, .16, 8); B.plain.color('#5b5d60'); B.plain.box(c[0], c[1], 20.4, 22.8, 3.4, .5, p.a + t * .4); B.glow.color('#fff3dc'); B.glow.box(c[0], c[1], 20.6, 22.6, 3, .56, p.a + t * .4); }
    } else if (p.k === 'soccer') { if (p.L < 110 && p.c[1] > 0) continue; S.kind(K.turf); rect(-p.L / 2, -p.W / 2, p.L / 2, p.W / 2); soccer(p.L - 6, p.W - 5); }
    else if (p.k === 'soccer5') { S.kind(K.turf); rect(-p.L / 2, -p.W / 2, p.L / 2, p.W / 2); soccer(p.L - 3, p.W - 3); }
    else if (p.k === 'tennis') { S.kind(K.courtBlue); rect(-p.L / 2, -p.W / 2, p.L / 2, p.W / 2); const l = Math.min(11.88, p.L / 2 - 1), w = Math.min(5.48, p.W / 2 - .8); box(-l, -w, l, w, .07); line(-l, -w * .75, l, -w * .75, .06); line(-l, w * .75, l, w * .75, .06); for (const s of [-1, 1]) line(s * l * .54, -w * .75, s * l * .54, w * .75, .06); line(-l * .54, 0, l * .54, 0, .06); P.color('#3f4446'); for (const s of [-1, 1]) { const c = at(0, s * (w + .6)); P.box(c[0], c[1], 0, 1.1, .1, .1, p.a); } P.color('#d9dbd8'); P.beam(at(0, -w - .6, .5), at(0, w + .6, .5), .03, .5); }
    else if (p.k === 'basket') { S.kind(p.c[1] < 0 ? K.courtGreen : K.courtRed); rect(-p.L / 2, -p.W / 2, p.L / 2, p.W / 2); const l = Math.min(14, p.L / 2 - .8), w = Math.min(7.5, p.W / 2 - .6); box(-l, -w, l, w, .07); line(0, -w, 0, w, .07); arcL(0, 0, 1.8, 0, Math.PI * 2, .07, 20); for (const s of [-1, 1]) { box(s * l, -2.45, s * (l - 5.8), 2.45, .06); arcL(s * (l - 1.6), 0, Math.min(6.4, w - .3), s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2, .06, 20); const c = at(s * (l + .9), 0), d = at(s * (l - 1.1), 0); B.metal.color('#4d5358'); B.metal.cyl(c[0], c[1], 0, 3.2, .1, .1, 6); B.metal.beam([c[0], c[1], 3], [d[0], d[1], 3.1], .1, .1); P.color('#f1f1ee'); P.box(d[0], d[1], 2.9, 3.95, .06, 1.8, p.a); P.color('#c9502c'); const e = at(s * (l - 1.45), 0); P.box(e[0], e[1], 3.03, 3.08, .45, .45, p.a); } }
    else if (p.k === 'rink') { S.kind(K.courtBlue); rect(-p.L / 2 + p.W / 2, -p.W / 2, p.L / 2 - p.W / 2, p.W / 2); for (const s of [-1, 1]) { const c = at(s * (p.L / 2 - p.W / 2), 0); S.disc(c[0], c[1], .03, p.W / 2, 30); } }
  }
  // 球场围网
  for (const r of D.layers.sportpad) for (const [a, b] of r[0].map((q, i) => [q, r[0][(i + 1) % r[0].length]])) { const L = dist(a, b); if (L < 6) continue; const n = Math.round(L / 3); for (let i = 0; i <= n; i++) { B.metal.color('#3d5a4c'); B.metal.box(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), 0, 3.6, .07, .07, 0); } for (const z of [.1, 1.2, 2.4, 3.55]) B.metal.beam([...a, z], [...b, z], .04, .04); }
}
