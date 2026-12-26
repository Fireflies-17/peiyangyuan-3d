// 几何构建器。所有输入使用局部坐标: x 东, y 北, z 上 (米);
// 写入缓冲时换成 three 的 (x, z, -y), 这是一个纯旋转, 不改变绕向。
import * as THREE from 'three';

export const V = (x, y, z = 0) => [x, y, z];
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 通用顶点缓冲: 位置/法线/颜色/uv(米)/fac(4 个材质参数) */
export class Buf {
  constructor() {
    this.p = []; this.n = []; this.c = []; this.u = []; this.f = []; this.i = [];
    this.col = [1, 1, 1]; this.fac = [0, 0, 0, 0];
  }
  color(hex) { const c = new THREE.Color(hex); this.col = [c.r, c.g, c.b]; return this; }
  kind(a = 0, b = 0, c = 0, d = 0) { this.fac = [a, b, c, d]; return this; }
  vert(p, n, u = 0, v = 0) {
    this.p.push(p[0], p[2], -p[1]); this.n.push(n[0], n[2], -n[1]);
    this.c.push(...this.col); this.u.push(u, v); this.f.push(...this.fac);
    return this.p.length / 3 - 1;
  }
  tri(a, b, c, n = null, ua = null, ub = null, uc = null) {
    n = n || normalOf(a, b, c); if (!n) return;
    const i = this.vert(a, n, ...(ua || [a[0], a[1]]));
    this.vert(b, n, ...(ub || [b[0], b[1]])); this.vert(c, n, ...(uc || [c[0], c[1]]));
    this.i.push(i, i + 1, i + 2);
  }
  /** 四边形 a-b-c-d 逆时针; uv 默认取 a 为原点、ab 为 u、ad 为 v 的米制坐标 */
  quad(a, b, c, d, uv = null, n = null) {
    n = n || normalOf(a, b, c) || normalOf(a, c, d); if (!n) return;
    if (!uv) { const L = dist(a, b), H = dist(a, d); uv = [[0, 0], [L, 0], [L, H], [0, H]]; }
    const i = this.vert(a, n, ...uv[0]);
    this.vert(b, n, ...uv[1]); this.vert(c, n, ...uv[2]); this.vert(d, n, ...uv[3]);
    this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /** 带平滑法线的参数曲面 f(s,t) -> [x,y,z]; uv(s,t,p) 可另给米制贴图坐标 */
  surf(f, ns, nt, flip = false, uv = null) {
    const e = 1e-3, base = this.p.length / 3;
    for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) {
      const s = i / ns, t = j / nt, p = f(s, t);
      const at = (t) => cross(sub(f(Math.min(1, s + e), t), f(Math.max(0, s - e), t)), sub(f(s, Math.min(1, t + e)), f(s, Math.max(0, t - e))));
      let n = at(t); if (Math.hypot(...n) < 1e-10) n = at(t < .5 ? t + .02 : t - .02); // 球面极点处切向退化, 向内取法线, 否则着色得 NaN
      const l = Math.hypot(...n) || 1; n = n.map(v => v / l * (flip ? -1 : 1));
      this.vert(p, n, ...(uv ? uv(s, t, p) : [p[0], p[1] + p[2]]));
    }
    const w = ns + 1;
    for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) {
      const a = base + j * w + i, b = a + 1, c = b + w, d = a + w;
      flip ? this.i.push(a, c, b, a, d, c) : this.i.push(a, b, c, a, c, d);
    }
  }
  /** 轴对齐(可绕 z 旋转 ang)的长方体, 中心 cx,cy, 底 z0 顶 z1 */
  box(cx, cy, z0, z1, w, d, ang = 0, bottom = false) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const q = (u, v, z) => [cx + u * ca - v * sa, cy + u * sa + v * ca, z];
    const x = w / 2, y = d / 2, r = [[-x, -y], [x, -y], [x, y], [-x, y]];
    for (let k = 0; k < 4; k++) {
      const a = r[k], b = r[(k + 1) % 4];
      this.quad(q(...a, z0), q(...b, z0), q(...b, z1), q(...a, z1));
    }
    this.quad(q(-x, -y, z1), q(x, -y, z1), q(x, y, z1), q(-x, y, z1));
    if (bottom) this.quad(q(-x, y, z0), q(x, y, z0), q(x, -y, z0), q(-x, -y, z0));
  }
  /** 沿线段的矩形截面梁: 从 a 到 b, 宽 w, 高 h (a/b 为底面中心) */
  beam(a, b, w, h) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2;
    const A = [a[0] - nx, a[1] - ny, a[2]], B = [b[0] - nx, b[1] - ny, b[2]], C = [b[0] + nx, b[1] + ny, b[2]], D = [a[0] + nx, a[1] + ny, a[2]];
    const up = (p) => [p[0], p[1], p[2] + h];
    this.quad(A, B, up(B), up(A)); this.quad(B, C, up(C), up(B)); this.quad(C, D, up(D), up(C)); this.quad(D, A, up(A), up(D));
    this.quad(up(A), up(B), up(C), up(D)); this.quad(D, C, B, A);
  }
  cyl(cx, cy, z0, z1, r0, r1 = r0, seg = 12, cap = true, a0 = 0, a1 = Math.PI * 2) {
    const base = this.p.length / 3, sl = (r0 - r1) / Math.max(0.001, z1 - z0);
    for (let i = 0; i <= seg; i++) {
      const a = lerp(a0, a1, i / seg), c = Math.cos(a), s = Math.sin(a), n = norm([c, s, sl]);
      this.vert([cx + c * r0, cy + s * r0, z0], n, a * r0, 0); this.vert([cx + c * r1, cy + s * r1, z1], n, a * r0, z1 - z0);
    }
    for (let i = 0; i < seg; i++) { const k = base + i * 2; this.i.push(k, k + 2, k + 3, k, k + 3, k + 1); }
    if (cap && r1 > 0.01) this.disc(cx, cy, z1, r1, seg, 0, a0, a1);
  }
  disc(cx, cy, z, r, seg = 24, r0 = 0, a0 = 0, a1 = Math.PI * 2) {
    for (let i = 0; i < seg; i++) {
      const a = lerp(a0, a1, i / seg), b = lerp(a0, a1, (i + 1) / seg);
      const P = (t, q) => [cx + Math.cos(t) * q, cy + Math.sin(t) * q, z];
      if (r0 <= 0) this.tri([cx, cy, z], P(a, r), P(b, r), [0, 0, 1]);
      else this.quad(P(a, r0), P(a, r), P(b, r), P(b, r0), [P(a, r0), P(a, r), P(b, r), P(b, r0)].map(q => [q[0], q[1]]), [0, 0, 1]);
    }
  }
  /** 平面多边形(带孔) */
  poly(rings, z, down = false) {
    const o = rings[0].map(q => new THREE.Vector2(q[0], q[1]));
    const hs = rings.slice(1).map(r => r.map(q => new THREE.Vector2(q[0], q[1])));
    if (THREE.ShapeUtils.area(o) < 0) o.reverse();
    hs.forEach(h => { if (THREE.ShapeUtils.area(h) > 0) h.reverse(); });
    const f = THREE.ShapeUtils.triangulateShape(o, hs), all = o.concat(...hs), n = [0, 0, down ? -1 : 1];
    const zf = typeof z === 'function' ? z : () => z;
    const base = this.p.length / 3;
    all.forEach(q => this.vert([q.x, q.y, zf(q.x, q.y)], n, q.x, q.y));
    f.forEach(t => down ? this.i.push(base + t[0], base + t[2], base + t[1]) : this.i.push(base + t[0], base + t[1], base + t[2]));
  }
  get empty() { return !this.i.length; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aUv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('aFac', new THREE.Float32BufferAttribute(this.f, 4));
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere();
    return g;
  }
}

export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] || 0) - (b[2] || 0));
export const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
export function normalOf(a, b, c) {
  const n = cross(sub(b, a), sub(c, a)), l = Math.hypot(...n);
  return l < 1e-9 ? null : n.map(v => v / l);
}
export function area2(r) {
  let s = 0;
  for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return s / 2;
}
export const ccw = (r) => area2(r) < 0 ? r.slice().reverse() : r;
export const cw = (r) => area2(r) > 0 ? r.slice().reverse() : r;
export function inRing(x, y, r) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const a = r[i], b = r[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
export const inPoly = (x, y, rings) => inRing(x, y, rings[0]) && !rings.slice(1).some(h => inRing(x, y, h));
export function distRing(x, y, r) {
  let m = 1e9;
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], dx = b[0] - a[0], dy = b[1] - a[1];
    const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    m = Math.min(m, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t));
  }
  return m;
}
export const distPoly = (x, y, rings) => Math.min(...rings.map(r => distRing(x, y, r)));
export function bbox(r) {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (const [x, y] of r) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
  return [a, b, c, d];
}
/** 环向内(正值)偏移, 尖角按角平分线处理, 用于女儿墙内沿 */
export function inset(r, d) {
  const n = r.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = r[(i + n - 1) % n], b = r[i], c = r[(i + 1) % n];
    const u = norm([b[0] - a[0], b[1] - a[1]]), v = norm([c[0] - b[0], c[1] - b[1]]);
    const n1 = [-u[1], u[0]], n2 = [-v[1], v[0]], m = [n1[0] + n2[0], n1[1] + n2[1]], k = m[0] * n1[0] + m[1] * n1[1];
    const s = k > 0.3 ? d / k : d;
    out.push([b[0] + m[0] * s, b[1] + m[1] * s]);
  }
  return out;
}
/** 参考影像裁片像素 -> 局部米 (仅用于少量手工核对的位置) */
const CROPS = {
  main: [380, 820, -340, 180, 1266, 1500], lib: [-420, 60, -260, 180, 1500, 1380], gym: [420, 800, 180, 700, 1093, 1500],
  teach: [50, 480, -240, 180, 1500, 1469], n1: [-320, 440, 180, 480, 1638, 648], w1: [-900, -280, -480, -140, 1336, 735],
  sc: [-480, -240, -170, 110, 1035, 1210], ne: [690, 1010, 140, 380, 690, 519], east: [680, 960, -260, 60, 603, 691],
  s1: [-320, 440, -480, -240, 1638, 519], zy: [-470, -300, -445, -250, 1500, 1725],
};
export function px(crop, pts) {
  const [x0, x1, y0, y1, w, h] = CROPS[crop];
  return pts.map(([a, b]) => [x0 + a / w * (x1 - x0), y1 - b / h * (y1 - y0)]);
}
