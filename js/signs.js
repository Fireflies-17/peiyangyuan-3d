// 招牌与刻字: 全部文字画进一张画布图集, 合成一个网格。字体取系统字体, 不复刻原题字。
import * as THREE from 'three';

const LIST = [];
export const HEI = '"Microsoft YaHei","PingFang SC","Noto Sans CJK SC","Source Han Sans SC",sans-serif';
export const SONG = '"STZhongsong","SimSun","Songti SC","Noto Serif CJK SC",serif';
export const KAI = '"STKaiti","KaiTi","Kaiti SC","Noto Serif CJK SC",serif';

/**
 * 登记一块文字。c 为中心 [x,y,z]; u 为阅读方向的单位向量, 文字朝 u×up 一侧;
 * h 为字高(米); o: color, font, weight, up(默认竖直), vert(竖排), gap(字距, 以字高计)
 */
export function sign(text, c, u, h, o = {}) { LIST.push({ text, c, u, h, up: [0, 0, 1], color: '#e9e4d8', font: SONG, weight: 700, gap: .06, vert: false, ...o }); }

export function buildSigns() {
  const W = 2048, H = 3072, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), pos = [], nor = [], uv = [], idx = []; let x = 4, y = 4, row = 0;
  g.textBaseline = 'middle'; LIST.sort((a, b) => a.vert - b.vert || (b.h > .6) - (a.h > .6)); // 同高的排在一起, 减少空隙
  for (const s of LIST) {
    const ch = [...s.text]; let px = s.vert ? 60 : s.h > .6 ? 104 : 72; const font = () => { g.font = `${s.weight} ${px}px ${s.font}`; return ch.reduce((a, k) => a + g.measureText(k).width + px * s.gap, 0); };
    if (!s.vert) { const w = font(); if (w > W - 24) px = Math.floor(px * (W - 24) / w); } font(); // 长句缩小字号以容进图集
    const sp = px * s.gap, ws = ch.map(k => g.measureText(k).width), w = Math.ceil(s.vert ? px * 1.1 : ws.reduce((a, b) => a + b + sp, 0) + 8), h = Math.ceil(s.vert ? ch.length * px * 1.12 : px * 1.24);
    if (x + w > W - 4) { x = 4; y += row + 6; row = 0; }
    if (y + h > H) { console.error('招牌图集已满, 跳过: ' + s.text); continue; }
    g.fillStyle = s.color; let q = x + 4;
    ch.forEach((k, i) => { if (s.vert) { g.textAlign = 'center'; g.fillText(k, x + w / 2, y + (i + .5) * px * 1.12); } else { g.textAlign = 'left'; g.fillText(k, q, y + h / 2); q += ws[i] + sp; } });
    const k = s.h / px, a = w * k / 2, b = h * k / 2, n = [s.u[1] * s.up[2], -s.u[0] * s.up[2], s.u[0] * s.up[1] - s.u[1] * s.up[0]], base = pos.length / 3;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const P = [0, 1, 2].map(d => s.c[d] + (s.u[d] || 0) * i * a + s.up[d] * j * b);
      pos.push(P[0], P[2], -P[1]); nor.push(n[0], n[2], -n[1]); uv.push((x + (i + 1) / 2 * w) / W, 1 - (y + (1 - j) / 2 * h) / H);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3); x += w + 6; row = Math.max(row, h);
  }
  const G = new THREE.BufferGeometry(), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx);
  const m = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .6, metalness: .15, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.receiveShadow = true; m.renderOrder = 2; m.matrixAutoUpdate = false; return m;
}
