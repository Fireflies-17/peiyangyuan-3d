// 植被(两级细节)、路灯、车辆、行人
import * as THREE from 'three';
import { Buf, rng, dist, lerp } from './geo.js';
import { U } from './materials.js';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------- 叶簇贴图 (程序绘制)
function leafTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), R = rng(42);
  g.clearRect(0, 0, 256, 256); g.fillStyle = 'rgba(190,190,190,0.02)'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 190; i++) {
    const a = R() * TAU, r = Math.sqrt(R()) * 104, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, s = 8 + R() * 9, l = 150 + R() * 105 | 0;
    g.save(); g.translate(x, y); g.rotate(R() * TAU); g.fillStyle = `rgb(${l},${l},${l})`; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * .62, s, 0); g.quadraticCurveTo(0, s * .62, -s, 0); g.fill(); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// 种类: 冠幅半径、冠高、冠心高、树干高、树干粗、外形
const SP = [
  { r: 2.9, h: 5.6, c: 5.9, t: 3.4, w: .17 }, // 国槐/白蜡
  { r: 2.2, h: 7.0, c: 6.0, t: 2.9, w: .15 }, // 银杏
  { r: 3.4, h: 6.6, c: 6.9, t: 3.8, w: .22 }, // 法桐
  { r: 3.3, h: 6.4, c: 5.1, t: 2.8, w: .22, weep: 1 }, // 垂柳
  { r: 2.0, h: 3.0, c: 2.9, t: 1.4, w: .10 }, // 海棠
  { r: 2.0, h: 7.6, c: 4.4, t: 1.0, w: .16, cone: 1 }, // 松柏
  { r: 1.0, h: 1.5, c: .75, t: 0, w: 0 }, // 灌木球
  { r: 2.3, h: 9.4, c: 8.0, t: 4.2, w: .2 }, // 杨树
];
// 每季叶色 [主色, 变化色]; 冬季 null 表示落叶
const COL = {
  0: [['#6f8a3c', '#8ea04e'], ['#8fa64a', '#a5b65c'], ['#7d9544', '#9aab57'], ['#93a94e', '#aebd68'], ['#d98aa6', '#efb7c6'], ['#2f4a2c', '#3f5a36'], ['#5c7a37', '#7a8f45'], ['#7f9447', '#97a85a']],
  1: [['#3f6328', '#557a36'], ['#4f7a34', '#66903f'], ['#456b2a', '#5f8438'], ['#5d7f38', '#789549'], ['#486a33', '#5f7d3f'], ['#28452a', '#365634'], ['#3f6a2c', '#55803a'], ['#43682f', '#5a7f3d']],
  2: [['#9a8a35', '#c08f35'], ['#e0ac2b', '#f0c445'], ['#a5803a', '#c4753a'], ['#9aa045', '#b6a94a'], ['#a5552f', '#b9743a'], ['#2c4729', '#3a5733'], ['#7c7a38', '#9a5a34'], ['#b39a3c', '#cdaa45']],
  3: [null, null, null, null, null, ['#2b4130', '#3b5240'], ['#59603f', '#6b6d4b'], null],
};

function crownPoint(s, a, u) { // a 方位, u -1..1
  const q = Math.sqrt(Math.max(0, 1 - u * u)); let r = s.r * q, z = s.c + u * s.h / 2;
  if (s.cone) r = s.r * (1 - (u + 1) / 2) * 1.05 + .12;
  if (s.weep) r = s.r * (u > 0 ? q : .78 + .22 * q);
  return [Math.cos(a) * r, Math.sin(a) * r, z];
}
function trunk(b, s, seg, branches) {
  if (!s.t) return; b.color(s === SP[2] ? '#a39a86' : s === SP[7] ? '#9b9a88' : '#5d4c3c');
  b.cyl(0, 0, 0, s.t + (s.cone ? s.h * .7 : 1.4), s.w, s.w * .55, seg, false);
  if (branches) for (let i = 0; i < 6; i++) { const a = i * 1.05 + .4, z = s.t * .8 + i * .28, e = [Math.cos(a) * s.r * .7, Math.sin(a) * s.r * .7, z + s.h * .36]; b.beam([0, 0, z], e, .09, .09); b.beam([e[0] * .5, e[1] * .5, (z + e[2]) / 2], [e[0] * .4 + .6 * Math.cos(a + 1), e[1] * .4 + .6 * Math.sin(a + 1), e[2] + .5], .05, .05); }
}
function nearCrown(s, k) {
  const R = rng(100 + k), g = { p: [], n: [], u: [], c: [], i: [] }, N = k === 6 ? 26 : s.cone ? 84 : 78, sz = k === 6 ? .95 : k === 4 ? 1.35 : 2.05;
  for (let i = 0; i < N; i++) {
    const u = 1 - 2 * (i + .5) / N, a = i * 2.39996 + R() * .5, sh = i % 3 === 0 ? .55 + R() * .2 : .84 + R() * .16; let p = crownPoint(s, a, u); p = [p[0] * sh, p[1] * sh, s.c + (p[2] - s.c) * sh];
    const n = new THREE.Vector3(p[0] / s.r, p[1] / s.r, (p[2] - s.c) / (s.h / 2) + .25).normalize(), q = sz * (.75 + R() * .5) * (s.cone ? .6 + .5 * (1 - (u + 1) / 2) : 1);
    const d = new THREE.Vector3(R() - .5, R() - .5, R() - .5).multiplyScalar(1.1).add(n).normalize(), t1 = new THREE.Vector3(0, 0, 1).cross(d); if (t1.length() < .1) t1.set(1, 0, 0); t1.normalize(); const t2 = d.clone().cross(t1), base = g.p.length / 3, ao = lerp(.5, 1.08, Math.min(1, Math.max(0, (u + 1) / 2 * .6 + (sh - .5) * .8)));
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = t1.clone().multiplyScalar(x * q / 2).add(t2.clone().multiplyScalar(y * q * (s.weep && u < .3 ? 1.5 : 1) / 2)); g.p.push(p[0] + v.x, p[2] + v.z, -(p[1] + v.y)); g.n.push(n.x, n.z, -n.y); g.u.push((x + 1) / 2, (y + 1) / 2); g.c.push(ao, ao, ao); }
    g.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); G.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3)); G.setIndex(g.i); return G;
}
function farCrown(s, k) { // 实心核 + 少量大叶簇卡片
  const R = rng(k + 5), p = [], n = [], u = [], c = [], ix = [], N = k === 6 ? 5 : s.cone ? 13 : 12, sz = s.r * (s.cone ? 1.05 : k === 6 ? 1.5 : 1.28);
  const I = new THREE.IcosahedronGeometry(1, 0), P = I.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), q = crownPoint(s, Math.atan2(-z, x), y * .97), l = .8; p.push(q[0] * l, s.c + (q[2] - s.c) * l, -q[1] * l); n.push(x, y, z); u.push(.5, .5); const ao = lerp(.42, .86, (y + 1) / 2); c.push(ao, ao, ao); ix.push(i); }
  for (let i = 0; i < N; i++) {
    const v = 1 - 2 * (i + .5) / N, a = i * 2.39996 + R(), q = crownPoint(s, a, v).map((t, j) => j < 2 ? t * .74 : s.c + (t - s.c) * .8), nn = new THREE.Vector3(q[0] / s.r, q[1] / s.r, (q[2] - s.c) / (s.h / 2) + .3).normalize(), d = nn.clone().add(new THREE.Vector3(R() - .5, R() - .5, R() - .5)).normalize(), t1 = new THREE.Vector3(0, 0, 1).cross(d); if (t1.length() < .1) t1.set(1, 0, 0); t1.normalize(); const t2 = d.clone().cross(t1), w = sz * (.85 + R() * .35) * (s.cone ? .55 + .7 * (1 - (v + 1) / 2) : 1), b = p.length / 3, ao = lerp(.62, 1.08, (v + 1) / 2);
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const e = t1.clone().multiplyScalar(x * w * .62).add(t2.clone().multiplyScalar(y * w * .62)); p.push(q[0] + e.x, q[2] + e.z, -(q[1] + e.y)); n.push(nn.x, nn.z, -nn.y); u.push((x + 1) / 2, (y + 1) / 2); c.push(ao, ao, ao); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); G.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); G.setIndex(ix); return G;
}
const stdGeo = (b) => { const g = b.geometry(); g.deleteAttribute('aUv'); g.deleteAttribute('aFac'); return g; };

export class Trees {
  constructor(list) {
    this.group = new THREE.Group(); this.by = SP.map(() => []); const R = rng(9);
    for (const [x, y, k, s] of list) this.by[k].push({ x, y, s: s * (.92 + R() * .16), a: R() * TAU, v: R() });
    const tex = leafTexture();
    const soft = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=1.5;'); };
    const wind = (m) => { m.onBeforeCompile = (s) => { soft(s); s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip=vec3(instanceMatrix[3]); float wv=sin(uTime*1.3+ip.x*.08+ip.z*.11+position.y*.5)+.5*sin(uTime*2.7+ip.x*.3+position.x*2.); transformed.x+=wv*.035*max(0.,position.y-1.); transformed.z+=wv*.02*max(0.,position.y-1.);`); }; return m; };
    this.leafMat = wind(new THREE.MeshStandardMaterial({ map: tex, alphaTest: .42, side: THREE.DoubleSide, vertexColors: true, roughness: .85 }));
    this.farMat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: .3, side: THREE.DoubleSide, vertexColors: true, roughness: .95 });
    this.farMat.onBeforeCompile = soft;
    this.barkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
    this.sets = SP.map((s, k) => {
      const n = this.by[k].length; if (!n) return null; const near = Math.min(n, 700);
      const tb = new Buf(); trunk(tb, s, 7, true); const tf = new Buf(); trunk(tf, s, 4, false);
      const mk = (g, m, c, sh) => { const o = new THREE.InstancedMesh(g, m, c); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.count = 0; o.frustumCulled = false; o.castShadow = sh; o.receiveShadow = true; this.group.add(o); return o; };
      const col = (o, c) => { o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(c * 3), 3); o.instanceColor.setUsage(THREE.DynamicDrawUsage); return o; };
      const o = { s, k, cap: near, nc: col(mk(nearCrown(s, k), this.leafMat, near, true), near), fc: col(mk(farCrown(s, k), this.farMat, n, true), n) };
      if (s.t) { o.nt = mk(stdGeo(tb), this.barkMat, near, true); o.ft = mk(stdGeo(tf), this.barkMat, n, false); }
      return o;
    });
    this.last = new THREE.Vector3(1e9, 0, 0); this.nearR = 150; this.setSeason(1);
  }
  setSeason(q) {
    this.season = q; const A = new THREE.Color(), B = new THREE.Color();
    this.by.forEach((l, k) => { const c = COL[q][k]; for (const t of l) { if (!c) { t.c = null; continue; } A.set(c[0]); B.set(c[1]); A.lerp(B, t.v); t.c = [A.r, A.g, A.b]; } }); this.last.x = 1e9;
  }
  update(cam, force) {
    if (!force && this.last.distanceTo(cam) < 9) return false; this.last.copy(cam);
    const m = new Float32Array(16); m[15] = 1; const R2 = this.nearR ** 2;
    this.sets.forEach((o, k) => {
      if (!o) return; let a = 0, b = 0, at = 0, bt = 0; const bare = !COL[this.season][k];
      for (const t of this.by[k]) {
        const dx = t.x - cam.x, dz = -t.y - cam.z, d2 = dx * dx + dz * dz + cam.y * cam.y, near = d2 < R2 && a + (bare ? at : 0) < o.cap, c = Math.cos(t.a) * t.s, s = Math.sin(t.a) * t.s;
        m[0] = c; m[2] = -s; m[5] = t.s * (.94 + t.v * .14); m[8] = s; m[10] = c; m[12] = t.x; m[13] = 0; m[14] = -t.y;
        if (near || (bare && at < o.cap && d2 < R2 * 6)) { if (!bare) { o.nc.instanceMatrix.array.set(m, a * 16); o.nc.instanceColor.array.set(t.c, a * 3); a++; } if (o.nt) o.nt.instanceMatrix.array.set(m, at++ * 16); }
        else { if (!bare) { o.fc.instanceMatrix.array.set(m, b * 16); o.fc.instanceColor.array.set(t.c, b * 3); b++; } if (o.ft) o.ft.instanceMatrix.array.set(m, bt++ * 16); }
      }
      const fin = (x, n) => { if (!x) return; x.count = n; x.instanceMatrix.clearUpdateRanges(); x.instanceMatrix.addUpdateRange(0, n * 16); x.instanceMatrix.needsUpdate = true; if (x.instanceColor) { x.instanceColor.clearUpdateRanges(); x.instanceColor.addUpdateRange(0, n * 3); x.instanceColor.needsUpdate = true; } };
      fin(o.nc, a); fin(o.fc, b); fin(o.nt, at); fin(o.ft, bt);
    }); return true;
  }
}

function instanced(geo, mat, items, set, shadow = true) {
  const o = new THREE.InstancedMesh(geo, mat, items.length), d = new THREE.Object3D(); items.forEach((t, i) => { d.rotation.set(0, 0, 0); d.scale.setScalar(1); set(d, t, i, o); d.updateMatrix(); o.setMatrixAt(i, d.matrix); });
  o.castShadow = shadow; o.receiveShadow = true; o.computeBoundingSphere(); return o;
}

export function buildLamps(list, glowMat) {
  const g = new THREE.Group(), b = new Buf(), h = new Buf();
  b.color('#5a5f62'); b.cyl(0, 0, 0, .5, .16, .13, 8); b.cyl(0, 0, .5, 7.6, .085, .055, 8, false); b.beam([0, 0, 7.5], [1.7, 0, 7.9], .07, .07); b.box(1.9, 0, 7.84, 7.98, 1, .3, 0, true);
  h.color('#ffe2b0'); h.quad([1.45, .12, 7.83], [2.35, .12, 7.83], [2.35, -.12, 7.83], [1.45, -.12, 7.83]);
  const set = (d, t) => { d.position.set(t[0], 0, -t[1]); d.rotation.y = t[2]; };
  g.add(instanced(stdGeo(b), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .5 }), list, set)); const hd = instanced(stdGeo(h), glowMat, list, set, false); g.add(hd);
  // 夜间地面光斑
  const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNight: U.uNight }, vertexShader: 'varying vec2 v; void main(){v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v; uniform float uNight; void main(){float d=length(v); float a=pow(max(0.,1.-d),1.8)*uNight; gl_FragColor=vec4(vec3(1.,.72,.40)*a*.42,a);}' });
  const pg = new THREE.PlaneGeometry(23, 23).rotateX(-Math.PI / 2); const pool = instanced(pg, pm, list, (d, t) => { d.position.set(t[0] + Math.cos(t[2]) * 1.9, .12, -t[1] - Math.sin(t[2]) * 1.9); }, false); pool.receiveShadow = false; pool.renderOrder = 2; g.add(pool); g.userData.pool = pool;
  return g;
}

function carGeo() {
  // 车身截面(侧视) 从车尾到车头: [x, z, 半宽]; 下半车身 + 收窄的座舱
  const b = new Buf(), low = [[-2.24, .62, .78], [-2.2, .92, .8], [-1.55, .98, .86], [-.2, .95, .88], [.95, .93, .87], [1.85, .82, .82], [2.22, .62, .72]], zb = .26;
  const roof = [[-1.72, .97, .8], [-1.05, 1.42, .62], [.12, 1.44, .62], [1.0, .93, .8]];
  const strip = (pr, glass) => { for (let i = 0; i < pr.length - 1; i++) { const [x0, z0, w0] = pr[i], [x1, z1, w1] = pr[i + 1]; b.color(glass && i !== 1 ? '#1a2126' : '#ffffff'); b.quad([x0, -w0, z0], [x1, -w1, z1], [x1, w1, z1], [x0, w0, z0]); } };
  strip(low, false); strip(roof, true);
  for (const s of [-1, 1]) {
    const q = (A, B, C, D, c) => { b.color(c); s < 0 ? b.quad(A, B, C, D) : b.quad(D, C, B, A); };
    for (let i = 0; i < low.length - 1; i++) { const [x0, z0, w0] = low[i], [x1, z1, w1] = low[i + 1]; q([x0, s * w0, zb], [x1, s * w1, zb], [x1, s * w1, z1], [x0, s * w0, z0], '#ffffff'); }
    // 侧窗: 前后两扇, 中间留 B 柱
    const [r0, r1, r2, r3] = roof, P = (p) => [p[0], s * p[2], p[1]], mid = (t, u) => [lerp(lerp(r0[0], r3[0], t), lerp(r1[0], r2[0], t), u), s * lerp(.8, .62, u), lerp(.97, 1.43, u)];
    q(P(r0), P(r3), P(r2), P(r1), '#1a2126'); const e = s * .012, o = (p) => [p[0], p[1] + e, p[2]]; q(o(mid(.5, 0)), o(mid(.55, 0)), o(mid(.57, 1)), o(mid(.5, 1)), '#ffffff');
  }
  const cap = (x, w, z, f) => { const r = [[x, -w, zb], [x, w, zb], [x, w, z], [x, -w, z]]; f > 0 ? b.quad(...r) : b.quad(...r.reverse()); }; b.color('#ffffff'); cap(2.22, .72, .62, 1); cap(-2.24, .78, .62, -1);
  b.color('#f4f1e6'); for (const s of [-1, 1]) b.box(2.2, s * .54, .5, .62, .08, .3, 0); b.color('#8e1f1a'); for (const s of [-1, 1]) b.box(-2.22, s * .6, .64, .78, .06, .3, 0);
  // 车轮: 横置圆柱
  for (const x of [-1.38, 1.36]) for (const s of [-1, 1]) { const n = 10, r = .32, y0 = s * .66, y1 = s * .89; for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, C = (a, y, k = 1) => [x + Math.cos(a) * r * k, y, r + Math.sin(a) * r * k]; b.color('#17181a'); s > 0 ? b.quad(C(a0, y1), C(a0, y0), C(a1, y0), C(a1, y1)) : b.quad(C(a0, y0), C(a0, y1), C(a1, y1), C(a1, y0)); s > 0 ? b.tri([x, y1, r], C(a1, y1), C(a0, y1)) : b.tri([x, y1, r], C(a0, y1), C(a1, y1)); const h = (p) => [p[0], p[1] + s * .012, p[2]]; b.color('#a7abad'); s > 0 ? b.tri(h([x, y1, r]), h(C(a1, y1, .6)), h(C(a0, y1, .6))) : b.tri(h([x, y1, r]), h(C(a0, y1, .6)), h(C(a1, y1, .6))); } }
  return stdGeo(b);
}
const PAINT = ['#e8e8e6', '#e8e8e6', '#d3d5d6', '#8d9296', '#2a2c2f', '#2a2c2f', '#7a1f1c', '#22406b', '#c7bfae'];

export class Traffic {
  constructor(D) {
    this.group = new THREE.Group(); const R = rng(77), cg = carGeo(), cm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .35 }), c = new THREE.Color();
    const parked = instanced(cg, cm, D.cars, (d, t, i, o) => { d.position.set(t[0], 0, -t[1]); d.rotation.y = t[2]; o.setColorAt(i, c.set(PAINT[R() * PAINT.length | 0])); }); this.group.add(parked);
    const len = (l) => l.reduce((s, p, i) => i ? s + dist(p, l[i - 1]) : 0, 0);
    const paths = D.marks.map(m => ({ ...m, L: len(m.l) })), out = paths.filter(m => !m.inn && m.w >= 9 && m.L > 250), inn = paths.filter(m => m.inn && m.L > 90);
    const mk = (n, set, sp, off) => Array.from({ length: set.length ? n : 0 }, () => { const m = set[R() * set.length | 0], dir = m.o ? 1 : R() < .5 ? 1 : -1; return { m, s: R() * m.L, dir, v: sp * (.8 + R() * .5), off: (m.o ? (R() < .5 ? -1 : 1) * m.w * .22 : -m.w * .25) * off, r: R() }; });
    this.cars = [...mk(110, out, 14, 1), ...mk(12, inn, 5, 1)]; this.carMesh = new THREE.InstancedMesh(cg, cm, this.cars.length); this.cars.forEach((_, i) => this.carMesh.setColorAt(i, c.set(PAINT[R() * PAINT.length | 0])));
    // 行人
    const pb = new Buf(); pb.color('#2b2f3a'); pb.box(0, .09, 0, .82, .15, .14, 0); pb.box(0, -.09, 0, .82, .15, .14, 0); pb.color('#ffffff'); pb.cyl(0, 0, .78, 1.42, .2, .17, 8); pb.color('#c99f82'); pb.cyl(0, 0, 1.42, 1.72, .1, .1, 8); pb.color('#1f1a18'); pb.cyl(0, 0, 1.62, 1.76, .115, .07, 8);
    this.ped = mk(420, inn, 1.25, 0).map(p => ({ ...p, off: (p.m.w / 2 + 3.2 + p.r * .8) * (R() < .5 ? 1 : -1) }));
    const SH = ['#c8553d', '#e9e4d8', '#4a6fa5', '#2f3e46', '#d9a441', '#7a9e7e', '#b56576', '#f2f2f2', '#39424e']; this.pedMesh = new THREE.InstancedMesh(stdGeo(pb), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), this.ped.length); this.ped.forEach((_, i) => this.pedMesh.setColorAt(i, c.set(SH[R() * SH.length | 0])));
    for (const o of [this.carMesh, this.pedMesh]) { o.frustumCulled = false; o.castShadow = false; o.receiveShadow = true; this.group.add(o); }
    this.o = new THREE.Object3D(); this.update(0);
  }
  update(dt) {
    const step = (list, mesh) => { list.forEach((c, i) => { c.s += c.v * c.dir * dt; if (c.s > c.m.L) c.s -= c.m.L; if (c.s < 0) c.s += c.m.L; let s = c.s, k = 1; const l = c.m.l; while (k < l.length - 1) { const d = dist(l[k - 1], l[k]); if (s < d) break; s -= d; k++; } const a = l[k - 1], b = l[k], L = dist(a, b) || 1, t = Math.min(1, s / L), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, f = c.off * c.dir; this.o.position.set(lerp(a[0], b[0], t) - uy * f, 0, -(lerp(a[1], b[1], t) + ux * f)); this.o.rotation.y = Math.atan2(uy * c.dir, ux * c.dir); this.o.updateMatrix(); mesh.setMatrixAt(i, this.o.matrix); }); mesh.instanceMatrix.needsUpdate = true; };
    step(this.cars, this.carMesh); step(this.ped, this.pedMesh);
  }
}
