// 天空穹顶、太阳位置(按天津经纬度计算)、环境光照
import * as THREE from 'three';
import { U } from './materials.js';

const D2R = Math.PI / 180, DECL = [10, 23, -9, -23]; // 春(4月中) 夏 秋 冬
export function sunDir(hour, season) {
  const lat = 38.997 * D2R, dec = DECL[season] * D2R, H = (hour + (117.31 - 120) / 15 - 12) * 15 * D2R;
  const alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(-Math.cos(dec) * Math.sin(H), Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.cos(H) * Math.sin(lat)); // 北起顺时针
  return { alt: alt / D2R, dir: new THREE.Vector3(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt)) };
}
// 高度角 -> 天顶/地平/阳光/强度/雾
const KEY = [
  [-14, '#060a16', '#0d1424', '#000000', 0, '#0d1422'], [-6, '#13203c', '#4a4358', '#ff8a5a', 0, '#2c2f42'], [-1, '#2f4a78', '#d98c62', '#ff7a42', .25, '#7b6a70'],
  [5, '#4a76ae', '#f0bf8c', '#ffa35e', 1.5, '#cfae93'], [15, '#4b86c8', '#dcdcd2', '#ffd3a0', 2.7, '#c9cdcc'], [35, '#3f7fca', '#cfdfe9', '#fff0dc', 3.5, '#c3d2dc'], [75, '#3877c6', '#c8dcea', '#fff7ec', 3.8, '#bfd0dc'],
].map(k => [k[0], new THREE.Color(k[1]), new THREE.Color(k[2]), new THREE.Color(k[3]), k[4], new THREE.Color(k[5])]);
function key(a) { let i = 0; while (i < KEY.length - 2 && a > KEY[i + 1][0]) i++; const A = KEY[i], B = KEY[i + 1], t = THREE.MathUtils.clamp((a - A[0]) / (B[0] - A[0]), 0, 1); return { zen: A[1].clone().lerp(B[1], t), hor: A[2].clone().lerp(B[2], t), sun: A[3].clone().lerp(B[3], t), I: A[4] + (B[4] - A[4]) * t, fog: A[5].clone().lerp(B[5], t) }; }

const FRAG = /* glsl */`
varying vec3 vD; uniform vec3 zen,hor,sunC,sunD; uniform float night,time,disk;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
void main(){
  vec3 d=normalize(vD); float y=max(d.y,0.), s=max(dot(d,sunD),0.);
  vec3 c=mix(hor,zen,pow(smoothstep(0.,.62,y),.55)); c+=sunC*(pow(s,9.)*.16+pow(s,90.)*.35)*(1.-night);
  if(d.y>.015){ vec2 p=d.xz/(d.y+.12)*1.15+time*.004; float k=smoothstep(.52,.86,fb(p*1.1)+.12*fb(p*4.)); float lit=.75+.25*s; vec3 cl=mix(mix(hor,vec3(1.),.62)*lit+sunC*pow(s,5.)*.35, vec3(.05,.06,.09), night); c=mix(c,cl,k*.72*smoothstep(.015,.2,d.y)); }
  c+=sunC*smoothstep(.99985,.99994,s)*22.*disk;
  if(night>.02&&d.y>0.){ vec2 g=vec2(atan(d.z,d.x)*120.,d.y*150.); vec2 i=floor(g); float r=h(i); float st=smoothstep(.16,0.,length(fract(g)-.5-.3*(vec2(h(i+7.),h(i+13.))-.5)))*step(.985,r); c+=st*night*(.4+.6*h(i+3.))*smoothstep(0.,.25,d.y); vec3 md=normalize(vec3(-.45,.52,.5)); float m=dot(d,md); c+=vec3(.9,.92,1.)*smoothstep(.99972,.99980,m)*night*1.3+vec3(.25,.3,.42)*pow(max(m,0.),380.)*night*.6; }
  if(d.y<0.) c=mix(c,hor*.62,smoothstep(0.,-.12,d.y));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class SkyDome {
  constructor(renderer, scene) {
    this.r = renderer; this.scene = scene;
    const mk = () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3() }, night: U.uNight, time: U.uTime, disk: { value: 1 } }, vertexShader: 'varying vec3 vD; void main(){vD=position; vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); gl_Position=p.xyww;}', fragmentShader: FRAG });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mk()); this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
    this.envScene = new THREE.Scene(); const em = mk(); em.uniforms.disk = { value: 0 }; em.vertexShader = 'varying vec3 vD; void main(){vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position*50.,1.);}'; this.envDome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), em); this.envScene.add(this.envDome);
    this.pm = new THREE.PMREMGenerator(renderer); this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x6b6455, .3); scene.add(this.hemi); scene.fog = new THREE.Fog(0xc3d2dc, 900, 6200);
  }
  set(hour, season) {
    const { alt, dir } = sunDir(hour, season), k = key(alt), night = 1 - THREE.MathUtils.smoothstep(alt, -7, 4);
    U.uNight.value = night; for (const m of [this.dome.material, this.envDome.material]) { const u = m.uniforms, E = m === this.envDome.material; u.zen.value.copy(k.zen); u.hor.value.copy(k.hor); if (E) { const g = (c, t) => { const l = c.r * .3 + c.g * .55 + c.b * .15; c.lerp(new THREE.Color(l * 1.06, l, l * .93), t); }; g(u.zen.value, .62); g(u.hor.value, .4); } u.sunC.value.copy(k.sun); u.sunD.value.copy(dir); }
    this.alt = alt; const moon = alt < -3; this.dir = moon ? new THREE.Vector3(-.45, .52, .5).normalize() : dir.clone(); if (!moon && this.dir.y < .03) this.dir.setY(.03).normalize(); U.uSun.value.copy(this.dir);
    this.sun.color.copy(moon ? new THREE.Color('#8fa6d8') : k.sun); this.sun.intensity = moon ? .85 * THREE.MathUtils.smoothstep(-alt, 3, 8) : k.I;
    this.hemi.intensity = .38; this.hemi.color.copy(k.zen).lerp(new THREE.Color('#fff4e6'), .75).lerp(new THREE.Color('#7f93c4'), night * .8); this.scene.fog.color.copy(k.fog).lerp(k.hor, .55); this.scene.environmentIntensity = .66 + night * 1.1;
    const old = this.env; this.env = this.pm.fromScene(this.envScene, 0, .1, 200); this.scene.environment = this.env.texture; old?.dispose(); this.night = night;
  }
}
