// 程序化材质: 所有纹理都由着色器按米制坐标实时计算, 不依赖任何图片。
import * as THREE from 'three';

export const U = {
  uNight: { value: 0 },      // 0 白天 .. 1 夜晚
  uSeason: { value: 1 },     // 0 春 1 夏 2 秋 3 冬
  uTime: { value: 0 },
  uSun: { value: new THREE.Vector3(0, 1, 0) },
  uHi: { value: new THREE.Vector4(0, 0, 0, -1) }, // 选中建筑高亮 (x,z,半径,强度)
};

const NOISE = /* glsl */`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// 整数哈希(PCG): 逐窗随机用, 相邻格不相关
float hi(vec2 p,float s){uvec2 v=uvec2(ivec2(floor(p+.5))+ivec2(4096,4096)); v.x+=uint(s*97.+.5)*7919u; v=v*1664525u+1013904223u; v.x+=v.y*1664525u; v.y+=v.x*1664525u; v^=v>>16u; v.x+=v.y*1664525u; v.y+=v.x*1664525u; v^=v>>16u; return float(v.x>>8u)/16777216.;}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
// 盒滤波后的周期线: 周期 1, 线宽占比 w, 像素宽 f
float gl(float x,float w,float f){f=max(f,1e-4);x=fract(x);float a=clamp((min(x,1.-x)-w*.5)/f+.5,0.,1.);return mix(1.-a,w,smoothstep(.4,1.2,f));}
`;

// ---------------------------------------------------------------- 立面
// A: 层高, 开间, 窗宽, 窗高   B: 窗台高, 凹深, 竖梃数, 横梃数
// C: 墙色 rgb, 墙类型(0 砖 1 金属/石板 2 清水混凝土 3 涂料)   D: 窗框色 rgb, 端部留墙
// E: 首层高, 首层做法(0 同上 1 通高玻璃 2 石勒脚), 层间线, 格栅(空调/百叶)
export const STY = {};
const T = [];
const sty = (n, A, B, C, D, E) => { STY[n] = T.length; T.push([A, B, [...new THREE.Color(C[0]).toArray(), C[1]], [...new THREE.Color(D[0]).toArray(), D[1]], E]); };
sty('dorm', [3.55, 3.5, 1.75, 1.9], [.85, .28, 2, 1], ['#935344', 0], ['#e4e0d6', .9], [3.7, 0, .1, 1]);
sty('teach', [4.2, 3.0, 1.35, 2.75], [.75, .45, 1, 2], ['#8a4839', 0], ['#3b3a3a', 1.0], [4.4, 0, .0, 0]);
sty('main', [4.05, 2.75, 1.25, 3.0], [.45, .75, 1, 3], ['#7f4333', 0], ['#2f2d2c', .8], [4.6, 1, .0, 0]);
sty('dark', [4.2, 2.4, 1.15, 3.2], [.4, .7, 1, 2], ['#6e3427', 0], ['#2a2a2c', .8], [4.6, 1, .0, 0]);
sty('lib', [4.9, 1.5, 1.24, 4.1], [.35, .85, 1, 3], ['#a59f94', 1], ['#5e5d59', .3], [5.0, 1, .35, 0]);
sty('gym', [30, 6.4, 5.6, 2.6], [.5, .9, 4, 1], ['#874133', 0], ['#33302e', .8], [30, 0, .0, 0]);
sty('canteen', [4.4, 3.6, 2.7, 2.7], [.8, .35, 3, 1], ['#96503f', 0], ['#4b4a48', 1.0], [4.8, 1, .0, 0]);
sty('lab', [5.2, 4.2, 3.0, 2.2], [2.1, .3, 3, 1], ['#93483a', 0], ['#5a5c5e', 1.2], [5.6, 0, .0, 0]);
sty('solid', [4.2, 5.2, 1.5, 1.5], [1.4, .25, 2, 1], ['#96503f', 0], ['#4b4a48', 1.4], [4.2, 0, .0, 0]);
sty('resid', [3.1, 3.3, 1.9, 1.7], [.8, .3, 3, 1], ['#dcc6a4', 3], ['#f0ece2', .8], [3.4, 0, .22, 1]);
sty('outer', [3.4, 3.6, 1.9, 1.7], [.8, .2, 2, 1], ['#c9bfae', 3], ['#8b8b88', 1], [3.4, 0, .1, 0]);
sty('blankbrick', [99, 99, 0, 0], [0, 0, 1, 1], ['#8a4435', 0], ['#444444', 1], [99, 0, 0, 0]);
sty('concrete', [99, 99, 0, 0], [0, 0, 1, 1], ['#bdb8ad', 2], ['#444444', 1], [99, 0, 0, 0]);
sty('glass', [4.2, 1.6, 1.5, 4.0], [.1, .08, 1, 2], ['#4a5358', 1], ['#3a4044', .05], [4.2, 0, .0, 0]);
sty('mirror', [4.4, 1.9, 1.78, 4.1], [.15, .05, 1, 1], ['#8f9698', 1], ['#7d8486', .1], [4.6, 0, .0, 0]);
sty('panel', [99, 99, 0, 0], [0, 0, 1, 1], ['#c9c8c2', 1], ['#666666', 1], [99, 0, 0, 0]);
const NS = T.length;
const pack = (k) => T.map(t => new THREE.Vector4(...t[k]));

export function facadeMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0, vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { sA: { value: pack(0) }, sB: { value: pack(1) }, sC: { value: pack(2) }, sD: { value: pack(3) }, sE: { value: pack(4) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec2 aUv; attribute vec4 aFac; varying vec2 vF; flat varying vec4 vK; varying vec3 vW; varying vec3 vWN;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vF=aUv; vK=aFac; vW=(modelMatrix*vec4(position,1.)).xyz; vWN=normalize(mat3(modelMatrix)*normal);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vF; flat varying vec4 vK; varying vec3 vW; varying vec3 vWN;
      uniform vec4 sA[${NS}],sB[${NS}],sC[${NS}],sD[${NS}],sE[${NS}]; uniform float uNight,uSeason; uniform vec3 uSun; uniform vec4 uHi;
      ${NOISE}
      float fRough,fMetal; vec3 fEmit;
      float rectM(vec2 p,vec2 c,vec2 h,float f){vec2 d=abs(p-c)-h;return clamp(.5-max(d.x,d.y)/f,0.,1.);}`)
      .replace('#include <color_fragment>', `
      {
        int k=int(vK.x+.5); vec4 A=sA[k],B=sB[k],C=sC[k],D=sD[k],E=sE[k];
        float L=vK.y,H=vK.z,seed=vK.w; vec2 q=vF; float fw=max(max(fwidth(q.x),fwidth(q.y)),1e-4);
        // ---- 墙体
        vec3 wall=C.rgb*vColor; fRough=.92; fMetal=0.; fEmit=vec3(0);
        float big=fbm(q*.35+seed*7.);
        if(C.a<.5){ // 砖: 240x60 错缝
          vec2 b=vec2(q.x/.25,q.y/.072); float row=floor(b.y); b.x+=.5*mod(row,2.);
          float lod=smoothstep(.02,.11,fw), id=h21(vec2(floor(b.x),row)+seed);
          float mort=max(gl(b.x,.05,fw/.25),gl(b.y,.15,fw/.072));
          vec3 br=wall*(.74+.5*id); br=mix(br,wall*vec3(.62,.6,.66),step(.9,id));
          br=mix(br,vec3(.52,.47,.42),mort*.62);
          wall=mix(br,mix(wall,vec3(.52,.47,.42),.11),lod);
          wall*=.9+.2*big;
          wall*=1.-.05*gl(q.y/1.44,.05,fw/1.44);
        } else if(C.a<1.5){ // 板材
          float j=max(gl(q.x/1.5,.012,fw/1.5),gl(q.y/1.2,.014,fw/1.2)); wall*=.96+.06*h21(floor(vec2(q.x/1.5,q.y/1.2))+seed); wall*=1.-.4*j; fRough=.45; fMetal=.35;
        } else if(C.a<2.5){ // 清水混凝土: 木模板纹
          float j=max(gl(q.x/2.4,.008,fw/2.4),gl(q.y/1.2,.012,fw/1.2)); float bd=h21(vec2(floor(q.x/.12),floor(q.y/1.2)));
          wall*=(.9+.16*big)*(1.-.25*j)*(1.+.06*(bd-.5)*(1.-smoothstep(.03,.15,fw))); fRough=.86;
        } else { wall*=.94+.1*big; }
        float par=vK.x==0.?1.1:1.1, Hu=H-par; bool top=q.y>Hu;
        // ---- 分层
        float g=min(E.x,Hu), nf=max(1.,floor((Hu-g)/A.x+.5)), fh=(Hu-g)/nf, fi, y;
        if(Hu-g<A.x*.55){nf=0.;fh=Hu;g=Hu;}
        bool gnd=q.y<g; if(gnd){fi=0.;y=q.y;fh=g;}else{fi=1.+floor((q.y-g)/fh);y=(q.y-g)-(fi-1.)*fh;}
        float mg=D.a, Lu=L-2.*mg, nb=floor(Lu/A.y+.35), bw=Lu/max(nb,1.), bi=floor((q.x-mg)/bw), x=(q.x-mg)-(bi+.5)*bw;
        bool has=A.z>0.&&nb>=1.&&!top&&q.x>mg&&q.x<L-mg&&A.x<50.;
        // 层间线
        if(E.z>0.&&!top){float bd=clamp(.5-(abs(y-E.z*.5)-E.z*.5)/fw,0.,1.);wall=mix(wall,vec3(.74,.71,.66)*(C.a<.5?1.:.85),bd*.8);}
        wall*=mix(.78,1.,smoothstep(0.,1.4,q.y)); if(top) wall*=1.03;
        if(E.y>1.5&&q.y<1.1) wall=vec3(.42,.4,.38);
        float ww=min(A.z,bw-.35), wh=min(A.w,fh-B.x-.35), sill=B.x;
        if(gnd&&E.y>.5&&E.y<1.5){ww=bw-.42;sill=.12;wh=fh-.75;}
        float rec=B.y;
        if(has&&wh>.4){
          vec2 c=vec2(0.,sill+wh*.5),hh=vec2(ww,wh)*.5,p=vec2(x,y);
          float open=rectM(p,c,hh,fw), ratio=ww*wh/(bw*fh), lod=smoothstep(.3,1.3,fw/min(bw,fh)*1.6);
          open=mix(open,ratio,lod);
          vec3 N=normalize(vWN),Tn=normalize(vec3(N.z,0.,-N.x)),Vd=normalize(vW-cameraPosition);
          vec3 vt=vec3(dot(Vd,Tn),Vd.y,-dot(Vd,N)); vt.z=max(vt.z,.12);
          vec2 pg=p+vt.xy/vt.z*rec*(1.-lod);
          float inG=rectM(pg,c,hh,fw); inG=mix(inG,1.,lod);
          vec3 S=uSun; vec3 st=vec3(dot(S,Tn),S.y,dot(S,N)); vec2 ps=pg+st.xy/max(st.z,.08)*rec;
          float lit=st.z>.02?rectM(ps,c,hh,fw+.06):0.; lit=mix(lit,.6,lod);
          // 玻璃
          vec2 cell=vec2(bi,fi); float r1=hi(cell,seed),r2=hi(cell+vec2(511.,257.),seed);
          vec2 gu=(pg-c)/hh; // -1..1
          vec3 rd=vt/vt.z; vec2 back=pg-c+rd.xy*3.4; // 简化室内映射
          vec2 bq=back/vec2(bw*.5,fh*.5); float wallHit=smoothstep(.9,1.15,max(abs(bq.x),abs(bq.y)));
          float ceil_=smoothstep(.55,1.,bq.y);
          vec3 room=mix(vec3(.16,.15,.14),vec3(.09,.085,.08),wallHit)+ceil_*.05;
          float cur=step(.68,r2)*step(gu.y*-.5+.5,.25+.65*r1); // 卷帘
          vec3 glass=mix(vec3(.045,.065,.078),room*.8,.35); glass=mix(glass,vec3(.52,.5,.46),cur*.55);
          glass*=mix(.62,1.,lit);
          float fr=max(1.-rectM(pg,c,hh-.055,fw),max(B.z>1.5?gl((pg.x-c.x+hh.x)/(2.*hh.x/B.z),.05/(2.*hh.x/B.z),fw/(2.*hh.x/B.z)):0.,gl((pg.y-c.y+hh.y)/(2.*hh.y/max(B.w,1.)),.05/(2.*hh.y/max(B.w,1.)),fw/(2.*hh.y/max(B.w,1.)))));
          fr=mix(fr,.12,smoothstep(.12,.5,fw));
          vec3 win=mix(glass,D.rgb*mix(.55,1.,lit),fr);
          vec3 rev=wall*mix(.42,.8,lit); // 洞口侧壁
          vec3 col=mix(rev,win,inG);
          wall=mix(wall,col,open);
          float ga=open*inG*(1.-fr)*(1.-cur*.6);
          fRough=mix(fRough,.08,ga); fMetal=mix(fMetal,.42,ga);
          wall=mix(wall,max(wall,vec3(.10,.135,.155)),ga);
          // 夜间灯光
          float on=step(r1,gnd?.62:.46)*uNight; vec3 lc=mix(vec3(1.,.74,.42),vec3(.82,.9,1.),step(.72,r2));
          float shade=mix(1.,.45,wallHit)*(.7+.9*ceil_); fEmit=lc*on*open*inG*(1.-fr*.85)*mix(shade,.7,cur+lod*(1.-cur))*1.15;
          fEmit+=vec3(.05,.07,.1)*uNight*ga*.3;
          // 空调百叶 / 窗下格栅
          if(E.w>.5&&!gnd&&mod(bi,2.)<.5){vec2 a=vec2(ww*.5+.42,sill+.45);if(a.x+.36<bw*.5+.2){float gr=rectM(p,a,vec2(.34,.42),fw);float sl=gl(p.y/.09,.45,fw/.09);wall=mix(wall,mix(vec3(.55,.53,.5),vec3(.2),sl*.7),gr*(1.-lod));}}
        }
        diffuseColor.rgb=wall;
      }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=fRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=fMetal;')
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=fEmit;
        if(uHi.w>0.){float d=length(vW.xz-uHi.xy);totalEmissiveRadiance+=vec3(.9,.45,.12)*uHi.w*.22*(1.-smoothstep(uHi.z*.98,uHi.z,d));}`);
  };
  return m;
}

// ---------------------------------------------------------------- 地表与屋面
export const K = {
  asphalt: 0, plaza: 1, walk: 2, grass: 3, forest: 4, farm: 5, track: 6, turf: 7, courtBlue: 8, deck: 9, soil: 10,
  roofPale: 11, slate: 12, metal: 13, tile: 14, conc: 15, gravel: 16, parking: 17, bike: 18, reed: 19, bed: 20, solar: 21,
  brickpave: 22, courtRed: 23, vault: 24, base: 25, courtGreen: 26, roofRed: 27, stone: 28, sand: 29, greytile: 30,
};
export function surfaceMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: .95, metalness: 0, vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec2 aUv; attribute vec4 aFac; varying vec2 vF; flat varying vec4 vK; varying vec3 vW;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vF=aUv; vK=aFac; vW=(modelMatrix*vec4(position,1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vF; flat varying vec4 vK; varying vec3 vW; uniform float uNight,uSeason; ${NOISE}
      float sRough,sMetal;
      vec3 grassC(vec2 w,float dry){
        float n=fbm(w*.045),n2=fbm(w*.6),f=vn(w*5.);
        vec3 su=mix(vec3(.13,.21,.055),vec3(.24,.30,.10),n), sp=mix(vec3(.20,.25,.08),vec3(.36,.33,.16),n);
        vec3 au=mix(vec3(.29,.27,.10),vec3(.42,.33,.15),n), wi=mix(vec3(.40,.34,.21),vec3(.47,.40,.27),n);
        vec3 c=uSeason<.5?sp:uSeason<1.5?su:uSeason<2.5?au:wi; c=mix(c,vec3(.36,.29,.19),dry*(.35+.65*n2));
        return c*(.78+.28*n2+.16*f);
      }`)
      .replace('#include <color_fragment>', `
      {
        vec2 w=vec2(vW.x,-vW.z),q=vF; int k=int(vK.x+.5); float fw=max(max(fwidth(w.x),fwidth(w.y)),1e-4), n=fbm(w*.08), d=vn(w*9.)*(1.-smoothstep(.05,.3,fw));
        vec3 c=vec3(.5); sRough=.95; sMetal=0.;
        if(k==0||k==17){c=vec3(.150,.146,.140)*(.86+.3*n+.12*d); if(k==17)c*=1.25;}
        else if(k==1||k==28){ // 石材广场 600x1200
          float a=vK.y; vec2 r=mat2(cos(a),-sin(a),sin(a),cos(a))*w; vec2 t=vec2(r.x/1.2,r.y/.6); t.x+=.5*mod(floor(t.y),2.);
          float j=max(gl(t.x,.012,fw/1.2),gl(t.y,.02,fw/.6)); c=(k==1?vec3(.52,.49,.445):vec3(.42,.41,.395))*(.9+.16*h21(floor(t))*(1.-smoothstep(.3,1.2,fw))+.1*n)*(1.-.45*j);
          float bd=gl(r.x/9.6,.05,fw/9.6); c*=1.-.16*bd; sRough=.82;}
        else if(k==2){vec2 t=w/vec2(.6,.3); t.x+=.5*mod(floor(t.y),2.); float j=max(gl(t.x,.03,fw/.6),gl(t.y,.06,fw/.3)); c=vec3(.40,.375,.345)*(.88+.18*h21(floor(t))*(1.-smoothstep(.1,.5,fw))+.12*n)*(1.-.35*j);}
        else if(k==3)c=grassC(w,.12);
        else if(k==4){c=grassC(w,.62)*.86;}
        else if(k==5){float a=floor(fbm(w*.006)*6.)*.5+.4; float r=dot(w,vec2(cos(a),sin(a))); float st=gl(r/2.4,.42,fw/2.4); c=mix(vec3(.35,.28,.18),grassC(w,.3),.35+.35*vn(w*.02))*(1.-.22*st);}
        else if(k==6){c=vec3(.44,.13,.085)*(.9+.12*n+.1*d);}
        else if(k==7){float st=step(.5,fract(q.x/10.)); c=mix(vec3(.075,.19,.055),vec3(.10,.235,.07),st)*(.92+.14*d);}
        else if(k==8){c=vec3(.10,.17,.36)*(.95+.1*n);sRough=.8;}
        else if(k==26){c=vec3(.10,.30,.22)*(.93+.14*n);sRough=.8;}
        else if(k==23){c=vec3(.42,.15,.10)*(.93+.14*n);sRough=.85;}
        else if(k==9){float a=vK.y;float r=dot(w,vec2(cos(a),sin(a)));float r2=dot(w,vec2(-sin(a),cos(a))); float bd=h21(vec2(floor(r/1.2),floor(r2/3.6))); c=vec3(.39,.31,.24)*(.86+.24*h11(floor(r/.15))*(1.-smoothstep(.05,.2,fw)))*(.88+.2*bd*(1.-smoothstep(.4,1.6,fw))+.1*n)*(1.-.5*gl(r/.15,.07,fw/.15))*(1.-.35*max(gl(r2/3.6,.012,fw/3.6),gl(r/1.2,.02,fw/1.2)));sRough=.8;}
        else if(k==10){c=grassC(w,.55);}
        else if(k==25){vec2 r=mat2(.93,.37,-.37,.93)*w/vec2(210.,120.); r.y+=.37*floor(r.x)*.7; float id=h21(floor(r)); c=mix(grassC(w,.75),vec3(.42,.35,.25),.3*fbm(w*.02)); c=mix(c,mix(vec3(.38,.31,.19),grassC(w,.15),step(.45,id)),.55)*(.86+.28*id); c*=1.-.3*max(gl(r.x,.02,fw/210.),gl(r.y,.03,fw/120.));}
        else if(k==29){c=vec3(.50,.42,.31)*(.88+.22*n);}
        else if(k==11){vec2 t=q/vec2(.6,.6); float j=max(gl(q.x/6.,.02,fw/6.),gl(q.y/6.,.02,fw/6.)); c=vec3(.56,.52,.45)*(.88+.14*fbm(w*.25)+.05*h21(floor(t))*(1.-smoothstep(.1,.5,fw)))*(1.-.35*j)*(1.-.12*max(gl(t.x,.04,fw/.6),gl(t.y,.04,fw/.6)));}
        else if(k==12){c=vec3(.16,.185,.19)*(.85+.3*fbm(w*.3)); c*=1.-.15*gl(q.x/1.,.04,fw);}
        else if(k==13){float r=q.x; c=vec3(.56,.60,.62)*(.92+.1*n)*(1.-.35*gl(r/.45,.07,fw/.45)); sRough=.42;sMetal=.35;}
        else if(k==14){float r=gl(q.x/.26,.3,fw/.26),s2=gl(q.y/.33,.12,fw/.33); c=vec3(.52,.17,.10)*(.86+.24*h21(floor(vec2(q.x/.26,q.y/.33)))*(1.-smoothstep(.05,.3,fw)))*(1.-.28*r)*(1.-.3*s2); sRough=.7;}
        else if(k==30){float r=gl(q.x/.3,.18,fw/.3),s2=gl(q.y/.36,.12,fw/.36); c=vec3(.50,.50,.485)*(.88+.2*h21(floor(vec2(q.x/.3,q.y/.36)))*(1.-smoothstep(.05,.3,fw)))*(1.-.22*r)*(1.-.3*s2); sRough=.75;}
        else if(k==15){c=vec3(.56,.54,.50)*(.88+.2*fbm(w*.4));sRough=.88;}
        else if(k==16){c=vec3(.47,.465,.45)*(.82+.3*fbm(w*.5)+.1*d);}
        else if(k==18){c=vec3(.36,.215,.165)*(.92+.15*n+.08*d);}
        else if(k==19){c=mix(vec3(.20,.16,.09),vec3(.42,.32,.17),fbm(w*.12))*(.75+.5*vn(w*2.2)); if(uSeason>.5&&uSeason<1.5)c=mix(c,vec3(.17,.25,.08),.6);}
        else if(k==20){c=vec3(.10,.10,.075)*(.8+.4*n);}
        else if(k==21){float g=max(gl(q.x/1.05,.045,fw/1.05),gl(q.y/1.75,.03,fw/1.75)); float cs=max(gl(q.x/.175,.05,fw/.175),gl(q.y/.175,.05,fw/.175)); c=mix(vec3(.022,.032,.062),vec3(.10,.115,.15),cs*.35); c=mix(c,vec3(.55),g); sRough=.18; sMetal=.5;}
        else if(k==22){vec2 t=vec2(w.x/.2,w.y/.1); t.x+=.5*mod(floor(t.y),2.); c=vec3(.40,.20,.155)*(.84+.32*h21(floor(t))*(1.-smoothstep(.05,.2,fw))+.1*n);}
        else if(k==24){float j=gl(q.y/1.2,.02,fw/1.2); c=vec3(.70,.68,.63)*(.84+.2*fbm(w*.35)+.08*fbm(w*2.))*(1.-.22*j); sRough=.8;}
        else if(k==27){c=vec3(.50,.215,.15)*(.88+.18*fbm(w*.4));}
        // 冬季积雪
        if(uSeason>2.5&&(k==3||k==4||k==5||k==10||k==25||(k>=11&&k<=16&&k!=13)||k==24||k==27||k==30||k==19)){float far=k==25||k==5?1.:0.; float sn=mix(smoothstep(.34,.62,fbm(w*.09+3.)+.12*vn(w*1.3)),.55+.35*smoothstep(.3,.7,fbm(w*.012+9.)),far); sn=mix(sn,.68,smoothstep(1.5,7.,fw)); c=mix(c,vec3(.80,.83,.87),sn*.82);}
        diffuseColor.rgb=c*vColor;
      }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=sRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=sMetal;');
  };
  return m;
}

export function plainMaterial() { return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: .02 }); }
export function metalMaterial() { return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .65 }); }
export function glassMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0x20343d, roughness: .06, metalness: .55, vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFac; attribute vec2 aUv; varying vec4 vK; varying vec2 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=aFac; vF=aUv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vK; varying vec2 vF; uniform float uNight; ${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float gf=max(max(fwidth(vF.x),fwidth(vF.y)),1e-4); float mu=vK.y>0.?max(gl(vF.x/vK.y,.06/vK.y,gf/vK.y),gl(vF.y/max(vK.z,.5),.06/max(vK.z,.5),gf/max(vK.z,.5))):0.;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.165,.17),mu);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(1.,.72,.40)*vK.x*uNight*(1.-mu)*(.55+.45*h21(floor(vF/max(vec2(vK.y,vK.z),.5))));');
  };
  return m;
}
/** 道路标线: 远处淡出, 避免亚像素闪烁 */
export function markMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a*=1.-smoothstep(180.,620.,vViewPosition.z);\n#include <opaque_fragment>'); };
  return m;
}
/** 夜间发光件(灯头/灯带) */
export function glowMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNight = U.uNight;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vColor*uNight*3.2;');
  };
  return m;
}
