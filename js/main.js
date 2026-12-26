import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { Water } from 'three/addons/objects/Water.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { N8AOPass } from 'n8ao';
import { Buf, ccw, inPoly, inRing, inset, bbox } from './geo.js';
import { U, facadeMaterial, surfaceMaterial, plainMaterial, metalMaterial, glassMaterial, glowMaterial, markMaterial } from './materials.js';
import { makeBuckets, genericBuilding } from './buildings.js';
import * as LM from './landmarks.js';
import { sportsCentre } from './sports.js';
import { libraryOpen } from './library.js';
import { mainBuilding, mainBlocked, sanwenBridge, bridgeAt, eastGate } from './core.js';
import { buildSigns } from './signs.js';
import { buildGround, buildMarks } from './ground.js';
import { Trees, Traffic, buildLamps } from './props.js';
import { SkyDome } from './sky.js';
import { INFO, CAT, VIEWS } from './info.js';

const $ = (s) => document.querySelector(s), Q = new URLSearchParams(location.search);
const canvas = $('#view'), coarse = matchMedia('(pointer: coarse)').matches;
const state = { hour: 9.6, season: 1, quality: Q.get('q') || (coarse ? 'low' : 'high'), labels: true, walk: false, tour: false, sel: null };
const progress = (p, t) => { $('#load-bar').style.transform = `scaleX(${p})`; $('#load-text').textContent = t; return new Promise(r => setTimeout(r, 0)); };

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: Q.has('shot') }); }
catch (e) { $('#load-text').textContent = '当前浏览器无法启用 WebGL 2，请更新浏览器或开启硬件加速后重试。'; throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .92;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 1, 9000);
const controls = new MapControls(camera, canvas);
Object.assign(controls, { enableDamping: true, dampingFactor: .08, maxPolarAngle: Math.PI * .495, minDistance: 8, maxDistance: 2600, zoomToCursor: true, screenSpacePanning: false });
const sky = new SkyDome(renderer, scene), L3 = (x, y, z = 0) => new THREE.Vector3(x, z, -y);

let D, trees, traffic, lamps, water = [], composer, ao, bloom, smaa, proxies = [], byId = {}, needShadow = true, shadowKey = '';

function shadowMesh(g, m, cast = true) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o); return o; }

async function build() {
  await progress(.05, '读取校区数据');
  const res = await fetch('data/campus.json'); if (!res.ok) throw new Error('校区数据加载失败 ' + res.status); D = await res.json();
  D.water = D.water.filter(w => { const [x0, y0, x1, y1] = bbox(w[0]); return x0 < -65 || x1 > 6 || y0 < -77 || y1 > -11; }); // 图书馆内院的浅水池由 library.js 另建, 不按河湖处理
  await progress(.25, '铺设地形、道路与水系');
  const B = makeBuckets(), ground = buildGround(B, D);
  await progress(.4, '建造地标建筑');
  D.buildings.forEach(b => byId[b.id] = b);
  const pools = [], clear = [], plant = [], take = (r) => { if (r?.pool) pools.push(r.pool); pools.push(...r?.pools ?? []); clear.push(...r?.clear ?? []); plant.push(...r?.trees ?? []); }, custom = new Set([528927157, 528929257, 528929258, 528929232, 528929233]);
  for (const [id, fn] of Object.entries(LM.LANDMARKS)) { custom.add(+id); take(fn(B, byId[id])); }
  take(mainBuilding(B)); take(sportsCentre(B)); LM.extras(B, byId); take(sanwenBridge(B)); take(eastGate(B, byId));
  D.trees = D.trees.filter(t => !clear.some(r => inRing(t[0], t[1], r))).concat(plant); // 让出新建体量与铺地, 再补种
  await progress(.55, '建造宿舍、教学楼与实验楼');
  for (const b of D.buildings) if (!custom.has(b.id)) genericBuilding(B, b);
  await progress(.7, '生成网格');
  const surf = surfaceMaterial(), glow = glowMaterial();
  { const F = 12000, [a, b, c, d] = D.ext, g = ground.color('#ffffff').kind(25); for (const q of [[-F, -F, F, b], [-F, d, F, F], [-F, b, a, d], [c, b, F, d]]) g.poly([[[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]]], 0); }
  shadowMesh(ground.geometry(), surf, false); const mk = shadowMesh(buildMarks(D).geometry(), markMaterial(), false); mk.renderOrder = 1;
  shadowMesh(B.wall.geometry(), facadeMaterial()); shadowMesh(B.surf.geometry(), surf); shadowMesh(B.plain.geometry(), plainMaterial()); shadowMesh(B.metal.geometry(), metalMaterial()); shadowMesh(B.glass.geometry(), glassMaterial());
  if (!B.glow.empty) shadowMesh(B.glow.geometry(), glow, false);
  scene.add(buildSigns()); buildWater(pools);
  await progress(.8, '种树');
  trees = new Trees(D.trees); scene.add(trees.group); lamps = buildLamps(D.lamps, glow); scene.add(lamps); traffic = new Traffic(D); scene.add(traffic.group);
  buildProxies();
  await progress(.9, '编译着色器');
  setupPost(); setTime(state.hour, state.season);
  window.__stats = () => ({ tri: renderer.info.render.triangles, calls: renderer.info.render.calls, geo: Object.fromEntries(Object.entries(B).map(([k, v]) => [k, v.i.length / 3])), ground: ground.i.length / 3 });
}

// ---------------------------------------------------------------- 水面
function waveNormals() {
  const n = 256, d = new Uint8Array(n * n * 4), w = []; let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { const k = 1 + Math.floor(R() * 13), l = Math.floor(R() * 25) - 12, m = Math.hypot(k, l); w.push([k, l, R() * 6.28, .9 / m ** .85]); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 0, b = 0; for (const [k, l, p, A] of w) { const c = Math.cos((k * x + l * y) / n * 6.28318 + p) * A; a += c * k; b += c * l; } const v = new THREE.Vector3(-a * .11, -b * .11, 1).normalize(), i = (y * n + x) * 4; d[i] = v.x * 127 + 128; d[i + 1] = v.y * 127 + 128; d[i + 2] = v.z * 127 + 128; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
function flatGeo(polys) { const b = new Buf(); polys.forEach(p => b.poly(p, 0)); const g = b.geometry(); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setXYZ(i, x, -z, 0); } g.computeBoundingSphere(); return g; } // Water 需要位于局部 XY 平面
let waterFlat;
/** 校园湖面是静水: 去掉百米级长波, 压低法线起伏 */
function calmWater(f) {
  const rep = (a, b) => { if (!f.includes(a)) console.error('水面着色器替换失败: ' + a); f = f.replace(a, b); };
  rep('float rf0 = 0.3;', 'float rf0 = 0.05;'); rep('vec2( 8907.0, 9803.0 )', 'vec2( 311.0, 287.0 )'); rep('vec2( 1091.0, 1027.0 )', 'vec2( 193.0, 211.0 )');
  rep('noise.xzy * vec3( 1.5, 1.0, 1.5 )', 'noise.xzy * vec3( .42, 1.0, .42 )'); return f;
}
function buildWater(pools) {
  const normals = waveNormals(), inner = [], outer = [];
  for (const p of D.water) { const [x0, y0, x1, y1] = bbox(p[0]); (x1 > -640 && x0 < 480 && y1 > -300 && y0 < 230 && x1 - x0 < 1300 ? inner : outer).push(p); }
  const mk = (polys, z, scale, res) => { const w = new Water(flatGeo(polys), { textureWidth: res, textureHeight: res, waterNormals: normals, sunDirection: new THREE.Vector3(), sunColor: 0xffffff, waterColor: 0x2c4a3a, distortionScale: scale, fog: true }); w.rotation.x = -Math.PI / 2; w.position.y = z; w.material.uniforms.size.value = 5.5; w.material.fragmentShader = calmWater(w.material.fragmentShader); w.material.needsUpdate = true; scene.add(w); return w; };
  water.push(mk(inner.length ? inner : D.water, -.95, 1.3, 1024)); water[0].userData.reflect = true;
  // 外围水面和小水池用轻量材质, 不做二次渲染
  waterFlat = new THREE.MeshStandardMaterial({ color: 0x1c3a35, roughness: .09, metalness: .25, normalMap: normals, normalScale: new THREE.Vector2(.22, .22) });
  const flat = (polys, z, m = waterFlat) => { const g = flatGeo(polys), P = g.attributes.position, uv = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { uv[i * 2] = P.getX(i) / 24; uv[i * 2 + 1] = P.getY(i) / 24; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.deleteAttribute('normal'); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.count * 3).map((_, i) => i % 3 === 2 ? 1 : 0), 3)); const o = new THREE.Mesh(g, m); o.rotation.x = -Math.PI / 2; o.position.y = z; o.receiveShadow = true; scene.add(o); return o; };
  if (inner.length) flat(outer, -.95);
  water[1] = flat(inner.length ? inner : D.water, -.95); water[1].visible = false; // 低画质替身
  flat(D.layers.pool, -.12); if (pools.length) flat(pools.map(p => [p]), .12);
}

function buildProxies() {
  const m = new THREE.MeshBasicMaterial();
  for (const b of D.buildings) { if (!b.inn) continue; for (const p of b.p) { const g = new Buf(), r = ccw(p[0]); for (let i = 0; i < r.length; i++) g.quad([...r[i], 0], [...r[(i + 1) % r.length], 0], [...r[(i + 1) % r.length], b.h], [...r[i], b.h]); g.poly(p, b.h); const o = new THREE.Mesh(g.geometry(), m); o.userData.b = b; o.updateMatrixWorld(); proxies.push(o); } }
}

// ---------------------------------------------------------------- 后期与画质
function setupPost() {
  const w = innerWidth, h = innerHeight; composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }));
  ao = new N8AOPass(scene, camera, w, h); Object.assign(ao.configuration, { aoRadius: 5, distanceFalloff: 1, intensity: 1.7, halfRes: true, gammaCorrection: false, aoSamples: 12, denoiseSamples: 6, denoiseRadius: 10 }); ao.configuration.color = new THREE.Color(0x1a1410);
  composer.plain = new RenderPass(scene, camera); bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), .32, .55, .82); smaa = new SMAAPass(w, h);
  composer.addPass(ao); composer.addPass(composer.plain); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(smaa); applyQuality();
}
function applyQuality() {
  const q = state.quality, hi = q === 'high', mid = q === 'mid'; renderer.setPixelRatio(Math.min(devicePixelRatio, hi ? 2 : mid ? 1.25 : 1));
  if (Q.has('pr')) renderer.setPixelRatio(+Q.get('pr'));
  { const t = ao.beautyRenderTarget, n = Q.has('aa') ? +Q.get('aa') : hi ? 4 : 0; if (t.samples !== n) { t.dispose(); t.samples = n; } } // 精细档: 多重采样, 压住密集砖肋的摩尔纹
  ao.enabled = q !== 'low'; composer.plain.enabled = q === 'low'; smaa.enabled = q !== 'low'; water[0].visible = hi; water[1].visible = !hi; const s = hi ? 4096 : mid ? 3072 : 2048;
  if (sky.sun.shadow.mapSize.x !== s) { sky.sun.shadow.mapSize.set(s, s); sky.sun.shadow.map?.dispose(); sky.sun.shadow.map = null; } trees.nearR = hi ? 170 : mid ? 110 : 60; trees.update(camera.position, true); needShadow = true; resize();
  document.querySelectorAll('#quality button').forEach(b => b.setAttribute('aria-pressed', b.dataset.q === q));
}
function resize() { const w = innerWidth, h = innerHeight; camera.aspect = w / h; camera.fov = w < h ? 58 : 42; camera.updateProjectionMatrix(); renderer.setSize(w, h, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }

function updateShadow() {
  const t = state.walk ? camera.position : controls.target, d = state.walk ? 40 : camera.position.distanceTo(controls.target), r = THREE.MathUtils.clamp(d * 1.15, 90, 1350), g = r / 6;
  const x = Math.round(t.x / g) * g, z = Math.round(t.z / g) * g, rq = 90 * 1.25 ** Math.ceil(Math.log(r / 90) / Math.log(1.25)), k = `${x}|${z}|${rq}|${sky.dir.toArray().map(v => v.toFixed(3))}`;
  if (k === shadowKey && !needShadow) return; shadowKey = k; needShadow = false; const L = sky.sun, c = L.shadow.camera; L.target.position.set(x, 0, z); L.position.copy(L.target.position).addScaledVector(sky.dir, 1800); L.target.updateMatrixWorld(); L.updateMatrixWorld();
  c.left = c.bottom = -rq; c.right = c.top = rq; c.near = 300; c.far = 3400; c.updateProjectionMatrix(); L.shadow.bias = -.0004; L.shadow.normalBias = Math.max(.05, rq / L.shadow.mapSize.x * 2.2); L.shadow.radius = 2.2; renderer.shadowMap.needsUpdate = true;
}

function setTime(h, s = state.season) {
  state.hour = h; if (s !== state.season || U.uSeason.value !== s) { state.season = s; U.uSeason.value = s; trees.setSeason(s); trees.update(camera.position, true); }
  sky.set(h, s); const n = sky.night, u = water[0].material.uniforms; u.sunDirection.value.copy(sky.dir); u.sunColor.value.copy(sky.sun.color).multiplyScalar(n > .5 ? .15 : .55); u.waterColor.value.set(0x3a5c48).multiplyScalar(1 - .85 * n); waterFlat.color.set(0x1c3a35).multiplyScalar(1 - .8 * n);
  bloom.enabled = n > .03 && state.quality !== 'low'; bloom.strength = .32 * n; renderer.toneMappingExposure = THREE.MathUtils.lerp(.92, 1.12, n); lamps.userData.pool.visible = n > .02; needShadow = true;
  $('#hour').value = h; const hh = Math.floor(h), mm = Math.floor((h - hh) * 60); $('#clock').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; $('#hour').setAttribute('aria-valuetext', $('#clock').textContent);
  document.documentElement.dataset.night = n > .5 ? '1' : '0'; document.querySelectorAll('#season button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.s === state.season));
}

// ---------------------------------------------------------------- 视点飞行
let fly = null;
function goto(v, ms = 2200) {
  exitWalk(); const t = L3(...v.t), c = L3(...v.c); document.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-current', b.dataset.v === v.id));
  const h1 = v.h ?? state.hour; if (ms === 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) { camera.position.copy(c); controls.target.copy(t); setTime(h1); controls.update(); return; }
  fly = { t0: performance.now(), ms, p0: camera.position.clone(), q0: controls.target.clone(), p1: c, q1: t, h0: state.hour, h1, lift: Math.min(260, camera.position.distanceTo(c) * .16), last: state.hour };
}
function stepFly(now) {
  if (!fly) return; const k = Math.min(1, (now - fly.t0) / fly.ms), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
  camera.position.lerpVectors(fly.p0, fly.p1, e); camera.position.y += Math.sin(e * Math.PI) * fly.lift; controls.target.lerpVectors(fly.q0, fly.q1, e); const h = fly.h0 + (fly.h1 - fly.h0) * e; if (Math.abs(h - fly.last) > .12 || k === 1) { setTime(h); fly.last = h; } if (k === 1) fly = null;
}
let tourI = 0, tourT = 0;
function setTour(on) { state.tour = on; $('#tour').setAttribute('aria-pressed', on); $('#tour').textContent = on ? '停止导览' : '自动导览'; if (on) { tourT = 0; tourI = 0; } controls.autoRotate = on; controls.autoRotateSpeed = .5; }

// ---------------------------------------------------------------- 漫步
const keys = {}, look = { yaw: 0, pitch: 0 };
function enterWalk() {
  setTour(false); fly = null; state.walk = true; controls.enabled = false; document.body.classList.add('walking'); $('#walk').setAttribute('aria-pressed', 'true'); let [x, y] = [controls.target.x, -controls.target.z]; if (blocked(x, y)) { const p = freeSpot(x, y); x = p[0]; y = p[1]; }
  const d = new THREE.Vector3(); camera.getWorldDirection(d); look.yaw = Math.atan2(-d.x, -d.z); look.pitch = 0; camera.position.set(x, 1.7, -y); if (!coarse) canvas.requestPointerLock?.();
}
function exitWalk() { if (!state.walk) return; state.walk = false; controls.enabled = true; document.body.classList.remove('walking'); $('#walk').setAttribute('aria-pressed', 'false'); if (document.pointerLockElement) document.exitPointerLock(); const d = new THREE.Vector3(); camera.getWorldDirection(d); d.y = -.35; controls.target.copy(camera.position).addScaledVector(d, 45).setY(0); camera.position.y = 24; controls.update(); }
const deckY = (x, y) => bridgeAt(x, y) ?? 0;
function blocked(x, y) {
  for (const b of D.buildings) { if (b.id === 528927157) { if (mainBlocked(x, y)) return true; continue; } if (b.id === 12461401 && libraryOpen(x, y)) continue; const q = b.c; if (Math.abs(q[0] - x) > 190 || Math.abs(q[1] - y) > 190) continue; for (const p of b.p) if (inPoly(x, y, p)) return true; }
  if (bridgeAt(x, y) !== null) return false;
  for (const w of D.water) if (inPoly(x, y, w)) return !D.layers.road.some(r => inPoly(x, y, r)); return false;
}
function freeSpot(x, y) { for (let r = 4; r < 160; r += 4) for (let a = 0; a < 6.28; a += .4) if (!blocked(x + Math.cos(a) * r, y + Math.sin(a) * r)) return [x + Math.cos(a) * r, y + Math.sin(a) * r]; return [500, -44]; }
const barred = (x, y) => blocked(x, y) || Math.abs(deckY(x, y) - deckY(camera.position.x, -camera.position.z)) > .5; // 高差处有栏杆, 如桥面与石阶之间
function stepWalk(dt) {
  const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + (joy.y || 0), s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + (joy.x || 0), v = (keys.ShiftLeft ? 14 : 4.6) * dt;
  const dx = (-Math.sin(look.yaw) * f + Math.cos(look.yaw) * s) * v, dz = (-Math.cos(look.yaw) * f - Math.sin(look.yaw) * s) * v; const p = camera.position; if (dx && !barred(p.x + dx, -p.z)) p.x += dx; if (dz && !barred(p.x, -(p.z + dz))) p.z += dz; p.y += (1.7 + deckY(p.x, -p.z) - p.y) * Math.min(1, dt * 8); camera.rotation.set(look.pitch, look.yaw, 0, 'YXZ');
}
const joy = { x: 0, y: 0 };
addEventListener('keydown', e => { if (e.target.matches('input')) return; keys[e.code] = true; if (e.code === 'Escape') { exitWalk(); select(null); setTour(false); } });
addEventListener('keyup', e => keys[e.code] = false); addEventListener('blur', () => Object.keys(keys).forEach(k => keys[k] = false));
canvas.addEventListener('pointermove', e => { if (state.walk && (document.pointerLockElement === canvas || e.buttons)) { look.yaw -= e.movementX * .0024; look.pitch = THREE.MathUtils.clamp(look.pitch - e.movementY * .0024, -1.2, 1.2); } });
{ const j = $('#joy'), end = () => { joy.x = joy.y = 0; j.firstElementChild.style.transform = ''; }; j.addEventListener('pointermove', e => { if (!e.buttons) return; const r = j.getBoundingClientRect(), x = THREE.MathUtils.clamp((e.clientX - r.left - r.width / 2) / (r.width / 2), -1, 1), y = THREE.MathUtils.clamp((e.clientY - r.top - r.height / 2) / (r.height / 2), -1, 1); joy.x = x; joy.y = -y; j.firstElementChild.style.transform = `translate(${x * 30}px,${y * 30}px)`; }); j.addEventListener('pointerdown', e => j.setPointerCapture(e.pointerId)); j.addEventListener('pointerup', end); j.addEventListener('pointercancel', end); }

// ---------------------------------------------------------------- 选中与信息面板
let hiMesh = null, down = null; const ray = new THREE.Raycaster();
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; if (fly) fly = null; if (state.tour) setTour(false); });
canvas.addEventListener('pointerup', e => { if (!down || state.walk || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); const h = ray.intersectObjects(proxies, false)[0]; select(h ? h.object.userData.b : null); });
canvas.addEventListener('wheel', () => { fly = null; if (state.tour) setTour(false); }, { passive: true });
function select(b, move = false) {
  state.sel = b; if (hiMesh) { scene.remove(hiMesh); hiMesh.geometry.dispose(); hiMesh = null; } const el = $('#card'); if (!b) { el.hidden = true; return; }
  const g = new Buf(); for (const p of b.p) p.forEach((r, i) => { const o = inset(i ? r : ccw(r), i ? 0 : -.5); for (let k = 0; k < o.length; k++) { const a = o[k], c = o[(k + 1) % o.length]; g.quad([...a, .1], [...c, .1], [...c, b.h + .6], [...a, b.h + .6]); } });
  hiMesh = new THREE.Mesh(g.geometry(), new THREE.MeshBasicMaterial({ color: 0xffa24a, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false })); scene.add(hiMesh);
  const f = INFO[b.id] || {}, rows = [['类别', CAT[b.cat] || '—'], ['占地', `约 ${b.a.toLocaleString()} m²`], ['层数', b.lv ? `${b.lv} 层` : '—'], ['建模高度', f.dim?.startsWith('高') ? f.dim.slice(2) + '（公开数据）' : `${b.h} m（估计）`]];
  if (f.dim && !f.dim.startsWith('高')) rows.push(['平面', f.dim]); if (f.a) rows.push(['设计', f.a]); rows.push(['轮廓来源', b.src === 'osm' ? 'OpenStreetMap' : '影像核对补绘']); if (f.src) rows.push(['说明来源', f.src]);
  $('#card-no').textContent = b.no || CAT[b.cat] || ''; $('#card-name').textContent = b.name || '未命名建筑'; $('#card-text').textContent = f.t || ''; const dl = $('#card-dl'); dl.replaceChildren(...rows.flatMap(([k, v]) => { const a = document.createElement('dt'), c = document.createElement('dd'); a.textContent = k; c.textContent = v; return [a, c]; })); el.hidden = false;
  if (move) { const r = Math.max(70, Math.sqrt(b.a) * 1.5); goto({ t: [b.c[0], b.c[1], b.h * .4], c: [b.c[0] + r * .75, b.c[1] - r * 1.05, b.h + r * .75] }, 1600); }
}

// ---------------------------------------------------------------- 标注
const labels = [];
function buildLabels() {
  const box = $('#labels'), seen = new Set(), pri = { culture: 0, sport: 0, admin: 3, teach: 2, canteen: 3, lab: 3, dorm: 4, resid: 4, service: 5 };
  const extra = [['三问桥', [438, -42], 6, 0], ['宣怀广场', [634, -50], 6, 1], ['北洋纪念亭', [616, -17], 19, 2], ['三问园', [-391, 240], 38, 2], ['青年湖', [-470, 10], 3, 0], ['东门', [893, -138], 8, 1], ['南门', [-255, -565], 6, 2], ['北门', [-215, 612], 6, 2], ['田径场', [592, 505], 5, 2]];
  const add = (n, p, h, k, b) => { const e = document.createElement(b ? 'button' : 'span'); e.className = 'label' + (k < 2 ? ' major' : ''); e.textContent = n; if (b) { e.tabIndex = -1; e.onclick = () => select(b); } box.append(e); labels.push({ e, p: L3(p[0], p[1], h), k, w: 0 }); };
  for (const [n, p, h, k] of extra) add(n, p, h, k);
  for (const b of D.buildings) { if (!b.inn || !b.no || b.cat === 'service' && b.a < 900) continue; const key = b.no + (b.cat === 'resid' || b.no === '专家楼' || b.no === '留园' ? '' : b.id); if (seen.has(key)) continue; seen.add(key); const big = [12461401, 528927157, 528910348, 528929257].includes(b.id); add({ 12461401: '郑东图书馆', 528927157: '主楼', 528910348: '大通学生中心', 528929251: '杏荪楼（1895）', 918149901: '未来技术学院', 1212174281: '地震模拟设施' }[b.id] || b.no, b.c, b.h + 5, big ? 0 : b.id === 528929251 ? 1 : pri[b.cat] ?? 5, b); }
  labels.sort((a, b) => a.k - b.k);
}
const tmp = new THREE.Vector3(); let occ = 0; const oray = new THREE.Raycaster();
function occlude() { // 低空时轮流检测标注是否被建筑遮挡
  if (camera.position.y > 90) { if (occ) { labels.forEach(l => l.hid = false); occ = 0; } return; }
  for (let i = 0; i < 6; i++) { const l = labels[occ++ % labels.length]; oray.ray.origin.copy(camera.position); oray.ray.direction.copy(l.p).sub(camera.position); oray.far = oray.ray.direction.length() - 14; oray.ray.direction.normalize(); l.hid = oray.far > 0 && oray.intersectObjects(proxies, false).length > 0; }
}
function updateLabels() {
  const vis = state.labels && !state.walk, W = innerWidth, H = innerHeight, used = [], cd = camera.position; const low = THREE.MathUtils.clamp(cd.y / 70, .12, 1), reach = [6000, 2600, 950, 760, 620, 420].map(v => v * low), pad = innerWidth > 760 ? $('#index').getBoundingClientRect().right + 8 : 0, bot = H - 100;
  for (const l of labels) { let on = vis && !fly; if (on) { const d = cd.distanceTo(l.p); on = d < reach[l.k]; if (on) { tmp.copy(l.p).project(camera); on = tmp.z < 1 && Math.abs(tmp.x) < 1.02 && Math.abs(tmp.y) < 1.02; if (on) { const x = (tmp.x + 1) / 2 * W, y = (1 - tmp.y) / 2 * H, w = l.w || (l.w = l.e.offsetWidth || 60); on = !l.hid && x - w / 2 > pad && y < bot && !(x < pad + 40 && y < 90) && !used.some(u => Math.abs(u[0] - x) < (u[2] + w) / 2 + 5 && Math.abs(u[1] - y) < 24); if (on) { used.push([x, y, w]); l.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; } } } } if (l.on !== on) { l.on = on; l.e.classList.toggle('on', on); } }
}

// ---------------------------------------------------------------- 界面
function setupUI() {
  $('#views').replaceChildren(...VIEWS.map((v, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.dataset.v = v.id; b.innerHTML = `<i>${String(i + 1).padStart(2, '0')}</i><b></b><small></small>`; b.children[1].textContent = v.n; b.children[2].textContent = v.d; b.onclick = () => { setTour(false); select(null); goto(v); document.body.classList.remove('menu'); }; li.append(b); return li; }));
  $('#hour').oninput = e => { fly = null; setTime(+e.target.value); }; document.querySelectorAll('#season button').forEach(b => b.onclick = () => setTime(state.hour, +b.dataset.s)); document.querySelectorAll('#quality button').forEach(b => b.onclick = () => { state.quality = b.dataset.q; applyQuality(); setTime(state.hour); });
  $('#toggle-labels').onclick = e => { state.labels = !state.labels; e.currentTarget.setAttribute('aria-pressed', state.labels); }; $('#tour').onclick = () => setTour(!state.tour); $('#walk').onclick = () => state.walk ? exitWalk() : enterWalk(); $('#card-close').onclick = () => select(null); $('#menu').onclick = () => document.body.classList.toggle('menu'); $('#about-open').onclick = () => $('#about').showModal(); $('#export').onclick = exportGLB;
  const list = D.buildings.filter(b => b.inn && b.name), box = $('#hits'), inp = $('#search'); const run = () => { const q = inp.value.trim().toLowerCase(); box.replaceChildren(...(q ? list.filter(b => (b.name + b.no + (CAT[b.cat] || '')).toLowerCase().includes(q)).slice(0, 8) : []).map(b => { const li = document.createElement('li'), a = document.createElement('button'); a.textContent = b.name; a.onclick = () => { inp.value = ''; run(); setTour(false); select(b, true); }; li.append(a); return li; })); box.hidden = !box.children.length; if (q && !box.children.length) { const li = document.createElement('li'); li.className = 'none'; li.textContent = '没有匹配的建筑，换个编号或名称试试'; box.append(li); box.hidden = false; } }; inp.oninput = run; inp.onkeydown = e => { if (e.key === 'Enter') box.querySelector('button')?.click(); if (e.key === 'Escape') { inp.value = ''; run(); inp.blur(); } };
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && state.walk && !coarse) exitWalk(); }); addEventListener('resize', resize);
}
async function exportGLB() {
  const btn = $('#export'); btn.disabled = true; btn.textContent = '正在导出…'; await new Promise(r => setTimeout(r, 60));
  try { const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js'), g = new THREE.Group(); scene.children.filter(o => o.isMesh && o.geometry.attributes.aFac && o !== hiMesh).forEach(o => { const q = o.geometry.clone(); q.deleteAttribute('aFac'); q.deleteAttribute('aUv'); g.add(new THREE.Mesh(q, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }))); }); const buf = await new GLTFExporter().parseAsync(g, { binary: true }), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf], { type: 'model/gltf-binary' })); a.download = 'beiyangyuan-campus.glb'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); btn.textContent = '导出 GLB 模型'; }
  catch (e) { console.error(e); btn.textContent = '导出失败，请重试'; } btn.disabled = false;
}
function updateScale() { const d = state.walk ? 20 : camera.position.distanceTo(controls.target), m = 2 * d * Math.tan(camera.fov * Math.PI / 360) / innerHeight * 110, p = 10 ** Math.floor(Math.log10(m)), s = [1, 2, 5, 10].map(k => k * p).filter(v => v <= m).pop() || p; $('#scale i').style.width = `${s / m * 110}px`; $('#scale b').textContent = s >= 1000 ? s / 1000 + ' km' : s + ' m'; camera.getWorldDirection(tmp); $('#north').style.transform = `rotate(${Math.atan2(tmp.x, -tmp.z) * -57.2958}deg)`; }

// ---------------------------------------------------------------- 主循环
let prev = performance.now(), frames = 0, slow = 0, tick = 0;
function frame(now) {
  const dt = Math.min(.1, (now - prev) / 1000); prev = now; if (document.hidden) return; U.uTime.value += dt; stepFly(now);
  if (state.tour && !fly) { tourT -= dt; if (tourT <= 0) { goto(VIEWS[tourI++ % VIEWS.length], 4200); tourT = 9; } }
  if (state.walk) stepWalk(dt); else { controls.update(dt); const t = controls.target; t.x = THREE.MathUtils.clamp(t.x, -1300, 1050); t.z = THREE.MathUtils.clamp(t.z, -950, 950); t.y = THREE.MathUtils.clamp(t.y, 0, 60); if (camera.position.y < 1.6) camera.position.y = 1.6; }
  const d = state.walk ? 6 : Math.max(6, Math.min(camera.position.distanceTo(controls.target), camera.position.y * 1.5 + 12)); const near = THREE.MathUtils.clamp(d * .03, .15, 14); if (Math.abs(near - camera.near) / camera.near > .15) { camera.near = near; camera.updateProjectionMatrix(); }
  if (trees.update(camera.position) && camera.position.y < 260) needShadow = true; updateShadow(); traffic.update(dt); if (water[0].visible) water[0].material.uniforms.time.value += dt * .35; waterFlat.normalMap.offset.x += dt * .004;
  renderer.info.autoReset = false; renderer.info.reset(); composer.render(dt); occlude(); if (++tick % 2 === 0) updateLabels(); if (tick % 6 === 0) updateScale();
  // 前几秒自动降档
  if (!Q.has('q') && !Q.has('shot') && ++frames < 200 && frames > 40) { slow += dt > .045 ? 1 : 0; if (slow > 70) { state.quality = state.quality === 'high' ? 'mid' : 'low'; applyQuality(); setTime(state.hour); frames = 0; slow = 0; } }
}

build().then(async () => {
  setupUI(); buildLabels(); const v = VIEWS.find(v => v.id === Q.get('view')) || VIEWS[0], v2 = { ...v }; if (Q.has('t')) v2.h = +Q.get('t'); if (Q.has('c')) { const n = Q.get('c').split(',').map(Number); v2.c = n.slice(0, 3); v2.t = n.slice(3); } goto(v2, 0); if (Q.has('s')) setTime(state.hour, +Q.get('s')); resize(); if (Q.has('walk')) enterWalk();
  await progress(1, '完成'); renderer.setAnimationLoop(frame); setTimeout(() => { $('#loading').classList.add('done'); window.__ready = true; }, 350);
}).catch(e => { console.error(e); $('#load-text').textContent = '加载失败：' + e.message + '。请刷新重试；若直接双击打开文件，请改用本地服务器访问。'; });
window.__app = { camera, controls, scene, renderer, state, goto, setTime, select, VIEWS };
