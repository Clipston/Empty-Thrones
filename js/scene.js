// The hall behind the whole game. No images: the hall is a small 3D model that is lit ONCE into flat layers
// (surface colour, how much each light reaches it, haze, depth). Each frame only remixes those layers with the
// lights as they flicker, then adds flames, embers and dust, so real light falls on real stone for a few texture reads.
// Without WebGL 2 a plainer painted hall is drawn on a 2D canvas instead. Contract: docs/ARCHITECTURE.md
// The halls of the later parts (quay, gallery, snow, fair, below, feast) are modelled in scene-halls.js and filmed here in the same way.
import { HALL_MOODS, MATTER, COVER, WOOD, LIGHT, MOTES_V, MOTES_F, isHall, hallSet, flatHall } from "./scene-halls.js";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const FADE = 800, OVER = 1.07, FACTIONS = { iron: 0, stone: 1, gold: 2 };

/* ---------- moods: which set they are filmed on, and how its lights are mixed ---------- */
// moon, fire, pour: light colours · expo · vig: vignette · lod: softness · flame: size of the flames · embers, dust, smoke, spark, glint: amounts
const BASE = { moon: [.17, .38, .90], fire: [.84, .325, .092], pour: [.10, .075, .045], expo: 1, vig: 1, lod: 0, flame: 1, embers: 1, dust: 1, smoke: 0, spark: 0, glint: 0, haze: 1, lamps: 0, snow: 0, flies: 0, gust: 1 };
const MOODS = {
  title: { set: "hall", fps: 60 },
  quiet: { set: "hall", fps: 30, moon: [.13, .22, .44], fire: [.30, .12, .04], pour: [.02, .015, .01], expo: .72, lod: 2.2, flame: .55, embers: .35, dust: .5, vig: 1.3, haze: .7 },
  victory: { set: "hall", fps: 60, moon: [1.05, .55, .20], fire: [.62, .24, .07], pour: [3.1, 1.95, .72], expo: .95, embers: 1.4, dust: 2.4, vig: .8, haze: 1.1 },
  defeat: { set: "hall", fps: 60, moon: [.17, .33, .68], fire: [.05, .018, .008], pour: [0, 0, 0], expo: .8, flame: .1, embers: .28, dust: .6, smoke: 1, vig: 1.35, haze: 1.1 },
  table: { set: "table", fps: 30 },
  iron: { set: "iron", fps: 30, moon: [1.0, .25, .05], fire: [1.0, .36, .09], spark: 1 },
  stone: { set: "stone", fps: 30, moon: [.36, .27, .82], fire: [.62, .34, .34], dust: 1.4 },
  gold: { set: "gold", fps: 30, moon: [.13, .46, .30], fire: [.95, .52, .14], glint: 1 },
  regent: { set: "regent", fps: 30, moon: [.07, .065, .07], fire: [.80, .46, .13], pour: [.95, .86, .70], embers: .6 },
};
Object.assign(MOODS, HALL_MOODS);
for (const k in MOODS) MOODS[k] = { ...BASE, ...(MOODS[k].set !== "hall" ? { expo: .9, vig: .9, embers: .5, dust: .5, haze: .8 } : {}), ...MOODS[k] };

/* ---------- shaders ---------- */
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
`;
const NOISE = `
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}
`;
// the great window (z = uWin.w plane): shape shared by the glass, the light it throws and the shafts
const WINDOW = `
uniform vec4 uWin;uniform vec2 uWin2;// hw, sill, spring, wallZ · rise, moon height
float archY(float u){return sqrt(max(0.,4.-(u+1.)*(u+1.)))/1.7321;}
float lancet(vec2 p,float hw,float sill,float spring,float rise){
  float k=1.7321*hw/rise;vec2 q=vec2(abs(p.x),(p.y-spring)*k);
  float d=q.y<0.?q.x-hw:length(vec2(q.x+hw,q.y))-2.*hw;return max(d,sill-p.y);}
float bars(vec2 p){float hw=uWin.x,s=uWin.z,t=hw/3.;
  float m=max(abs(abs(p.x)-t),p.y-s-uWin2.x*.12);
  float cx=abs(p.x)<t?0.:sign(p.x)*2.*t;
  m=min(m,max(abs(lancet(p-vec2(cx,0.),t*.93,uWin.y,s-uWin2.x*.32,uWin2.x*.42)),s-.6*uWin2.x-p.y));
  vec2 c=p-vec2(0.,s+uWin2.x*.42);float r=length(c),R=hw*.37;
  m=min(m,abs(r-R));float a=atan(c.y,c.x);float pet=abs(r-R*(.46+.34*abs(cos(a*3.))));if(r<R)m=min(m,pet*1.1);
  return m;}
float glassAt(vec2 p){float d=lancet(p,uWin.x,uWin.y,uWin.z,uWin2.x);return smoothstep(.03,-.05,d)*smoothstep(.03,.1,bars(p));}
`;
const VS_FULL = HEAD + `out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;

const VS_GEO = HEAD + `
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=3)in vec2 aM;
uniform mat4 uVP;out vec3 wp;out vec3 nn;out vec2 uv;flat out vec2 mk;
void main(){wp=aP;nn=aN;uv=aU;mk=aM;gl_Position=uVP*vec4(aP,1.);}`;

const M = { wall: 0, column: 1, floor: 2, wood: 3, carpet: 4, banner: 5, gilt: 6, iron: 7, velvet: 8, glass: 9, leather: 10, planks: 11, coins: 12, mask: 13, aisle: 14, coal: 15 };
// own: with the materials of the later halls, and their covers on the table
const geoFs = own => HEAD + NOISE + WINDOW + `${own ? "uniform vec4 uGate;uniform vec2 uGate2;" : ""}
in vec3 wp;in vec3 nn;in vec2 uv;flat in vec2 mk;
layout(location=0)out vec4 oA;layout(location=1)out vec4 oN;
uniform vec3 uEye;uniform float uClip,uFac,uSoot;uniform sampler2D uEmb;uniform vec4 uMat;uniform vec2 uRing;// table: half width, near z, far z, leather half width
vec3 facCol(float f){return f<.5?vec3(.50,.20,.075):f<1.5?vec3(.215,.115,.36):vec3(.055,.24,.135);}
vec4 ashlar(vec2 p,vec2 sz){float row=floor(p.y/sz.y);float x=p.x/sz.x+.5*mod(row,2.)+h1(row+3.)*.35;vec2 id=vec2(floor(x),row),f=vec2(fract(x),fract(p.y/sz.y));
  vec2 e=min(f,1.-f)*sz;float n=vn(p*9.);float d=min(e.x,e.y)-n*.018-.012*step(.8,h2(id+7.))*vn(p*22.);
  return vec4(smoothstep(-.004,.03,d),h2(id),d,h2(id+19.));}
void main(){
  if(wp.y<uClip)discard;
  vec3 n=normalize(nn);if(dot(n,uEye-wp)<0.)n=-n;
  int m=int(mk.x+.5);float k=mk.y;vec3 c=vec3(.3);float h=0.,g=.15;vec2 p=uv;
  float big=fbm(p*.55+k*7.),mid=fbm(p*2.3+11.),fine=fbm(p*11.);
  if(m==${M.wall}||m==${M.aisle}){
    vec4 a=ashlar(p,vec2(.95,.44));
    c=mix(vec3(.13,.125,.135),vec3(.27,.245,.225),big*.7+a.y*.5-.1);c*=.5+.8*mid;c=mix(c,c*vec3(.55,.62,.5),smoothstep(.55,.8,fbm(p*.9+40.))*.6);
    c*=mix(.32,1.,a.x);float drip=smoothstep(.5,.9,fbm(vec2(p.x*3.1,p.y*.35)));c*=1.-.45*drip;
    h=a.x*.022+fine*.014+mid*.018+a.w*.012;g=.1;
    if(m==${M.aisle}){float z=abs(mod(uv.x+2.,4.)-2.);float d=lancet(vec2(z,p.y),.62,2.6,5.2,1.2);
      if(d<0.&&k<0.){float br=smoothstep(.02,.05,min(z,abs(d+.02)));float lat=min(abs(fract((z+p.y*.6)*3.)-.5),abs(fract((z-p.y*.6)*3.)-.5));
        oA=vec4(sqrt(vec3(.75,.85,1.)*br),${M.glass}./255.);oN=vec4(n*.5+.5,.16*br*smoothstep(.02,.07,lat)*(.6+.5*big));return;}
      c*=smoothstep(0.,.05,abs(d-.06))*.6+.4;h+=smoothstep(.0,.1,abs(d-.05))*.03;}
  }else if(m==${M.column}){
    vec4 a=ashlar(p,vec2(1.3,.62));c=mix(vec3(.17,.16,.165),vec3(.33,.30,.265),mid*.8+a.y*.4-.1);c*=.68+.5*big;c*=mix(.45,1.,a.x);
    float chip=smoothstep(.62,.72,fbm(p*4.+a.y*9.));c=mix(c,c*1.35,chip*.5);h=a.x*.012+fine*.012-chip*.02+mid*.01;g=.2;
    c*=.55+.45*smoothstep(0.,2.2,wp.y);
  }else if(m==${M.floor}){
    vec4 a=ashlar(p,vec2(1.05,1.05));c=mix(vec3(.08,.075,.085),vec3(.185,.165,.155),a.y*.8+big*.3-.1);c*=.55+.75*mid;c*=mix(.3,1.,a.x);
    float crack=smoothstep(.035,.0,abs(fbm(p*1.3+a.y*30.)-.5))*step(.55,a.w);c*=1.-.6*crack;
    h=a.x*.012+mid*.012-crack*.01+a.w*.006*p.x+fine*.004;g=(.55+.4*a.w)*a.x*(1.-.55*mid);
  }else if(m==${M.wood}){
    float gr=fbm(vec2(p.x*30.,p.y*2.2));c=mix(vec3(.10,.055,.03),vec3(.24,.14,.075),gr);h=gr*.008;g=.3;
  }else if(m==${M.carpet}){
    float e=abs(p.x);float weave=vn(p*vec2(120.,120.))*.5+.5;c=vec3(.155,.014,.016)*(.55+.7*mid)*weave*1.2;
    float tr=smoothstep(.012,.0,abs(e-.80))+smoothstep(.02,.0,abs(e-.88))*.9;vec2 q=vec2(fract(p.y*1.6)-.5,e-.0);
    float dia=smoothstep(.02,.0,abs(abs(q.x)*.62+q.y-.26))*.55+smoothstep(.02,.0,abs(abs(q.x)*.62+q.y-.12))*.4;
    c=mix(c,vec3(.52,.33,.11)*(.5+.7*mid),clamp(tr+dia,0.,1.)*.75*smoothstep(.75,.45,big));c*=.45+.55*smoothstep(1.,.85,e);h=weave*.004+mid*.012;g=.05;
  }else if(m==${M.banner}){
    float tat=1.-p.y;float edge=.035*fbm(vec2(p.x*14.+k*9.,k))+.055*abs(p.x-.5)*0.;float tail=.13*(1.-abs(p.x-.5)*2.);
    if(p.y<tail+edge)discard;
    float ex=min(p.x,1.-p.x),ey=min(1.-p.y,p.y-tail);float e=min(ex,ey*3.2);
    c=facCol(k)*(.65+.8*fbm(p*vec2(5.,16.)+k*5.));c*=.86+.2*sin(p.y*900.)*.5+.1*vn(p*vec2(300.,300.));
    float gold=smoothstep(.022,.008,abs(e-.075));vec2 q=(p-vec2(.5,.56))*vec2(1.,2.85)/.74+.5;
    float em=0.;if(all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.))))em=texture(uEmb,vec2((q.x+k)/3.,1.-q.y)).r;
    vec3 gc=mix(vec3(.24,.15,.05),vec3(.90,.68,.33),em);c=mix(c,gc*(.85+.3*fine),clamp(gold*.8+smoothstep(.12,.3,em),0.,1.));
    c*=mix(.4,1.,smoothstep(-.15,.5,p.y))*mix(1.,.62,smoothstep(.55,.8,fbm(p*vec2(3.,9.)+k*3.)));h=vn(p*vec2(90.,260.))*.002+em*.01;g=tat;
  }else if(m==${M.gilt}){
    float w=smoothstep(.3,.62,fbm(wp.xy*4.+wp.z*3.));
    if(k<.5){c=mix(vec3(.16,.075,.022),vec3(.83,.55,.19),w*.8+.12);h=fine*.006+mid*.008;g=.62+.25*w;}
    else{float gr=fbm(vec2((wp.x+wp.z)*26.,wp.y*2.4));c=mix(vec3(.030,.019,.014),vec3(.115,.066,.038),gr);h=gr*.006+mid*.006;g=.55;
      vec2 q=vec2(wp.x,wp.y);float leaf=fbm(q*7.+3.);c=mix(c,vec3(.42,.26,.09),smoothstep(.66,.74,leaf)*.55);}
  }else if(m==${M.iron}){
    c=mix(vec3(.055,.05,.05),vec3(.15,.12,.10),mid);h=fine*.012;g=.5;
  }else if(m==${M.velvet}){
    c=vec3(.125,.010,.017)*(.5+.8*mid);if(k>.5){vec2 q=p*vec2(4.6,4.6);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q)-.5;float r=length(f);h=-.03*smoothstep(.55,.0,r)-.02*smoothstep(.08,.0,r);h*=-1.;float cr=smoothstep(.09,.05,r);c=mix(c*(.55+.75*smoothstep(.6,.1,r)),vec3(.75,.5,.2),cr);}g=.12;
  }else if(m==${M.glass}){
    float e=glassAt(p);vec2 q=p-vec2(0.,0.);float r=length(p-vec2(uWin2.y*.0+.35,uWin2.y));
    float cl=fbm(p*vec2(.45,.9)+3.);float moon=smoothstep(1.32,1.24,r)*(.78+.35*fbm(p*2.1+9.));float halo=exp(-r*.42)*1.1+exp(-r*1.3)*.9;
    float sky=.10+halo*(.55+.8*cl)+.12*smoothstep(uWin.y,uWin.z+3.,p.y);
    float l1=min(abs(fract((p.x+p.y*.62)*1.9)-.5),abs(fract((p.x-p.y*.62)*1.9)-.5));float lead=smoothstep(.0,.055,l1-.012);
    vec2 cell=vec2(floor((p.x+p.y*.62)*1.9+.5),floor((p.x-p.y*.62)*1.9+.5));float pane=h2(cell);
    vec3 tint=vec3(.92,.97,1.);if(pane>.86)tint=mix(tint,(p.x<-uWin.x/3.?vec3(1.5,.75,.45):p.x>uWin.x/3.?vec3(.55,1.25,.75):vec3(1.05,.7,1.35)),.5);
    c=clamp(tint*(.75+.3*pane),0.,1.);g=(sky*(.65+.5*pane)+moon*2.6)*mix(.25,1.,lead)*.25;
    if(uFac==0.){float ht=fbm(vec2(p.x*.9,p.y*.7));g=(.35+1.6*exp(-abs(p.y-3.4)*.32)*(.4+ht))*.25*mix(.5,1.,lead);}
    if(e<.5){m=${M.wall};c=vec3(.2)*(.6+.6*mid);g=.1;}
    else g*=e;
  }else if(m==${M.leather}){
    // tooled hide on the war table: border lines, brass studs, a worn crown ring in the middle
    float gx=min(uMat.w-abs(wp.x),99.),gz=min(uMat.y-.0-wp.z,wp.z-uMat.z);float e=min(gx,gz+.0);vec2 rq=vec2(wp.x,uRing.x-wp.z)/uRing.y;
    vec2 cel=p*26.;float cr=vn(cel)*.5+vn(cel*2.1)*.5;vec3 base=${own ? COVER : "uFac<-.5?vec3(.115,.062,.036):uFac<.5?vec3(.098,.050,.030):uFac<1.5?vec3(.088,.060,.128):uFac<2.5?vec3(.034,.082,.055):vec3(.017,.015,.014)"};
    c=base*(.7+.55*big+.35*mid)*(.72+.45*cr);h=cr*.0035+mid*.006;g=.34*(.5+.8*mid);
    float ln=smoothstep(.006,.0,abs(e-.075))+smoothstep(.004,.0,abs(e-.098));{float rr=length(rq);ln+=smoothstep(.020,.006,abs(rr-1.))+smoothstep(.012,.003,abs(rr-.93));
      vec2 k=vec2(abs(rq.x),rq.y+.10);float tp=k.x<.26?mix(.62,.12,k.x/.26):k.x<.52?mix(.12,.50,(k.x-.26)/.26):9.;float cw=max(max(k.x-(.44+.16*(k.y+.3)),-.38-k.y),k.y-min(tp,mix(.12,.5,clamp((k.x-.26)/.26,0.,1.))+(k.x<.26?9.:0.)));
      ln+=smoothstep(.022,.006,abs(cw))*step(k.x,.62)+smoothstep(.016,.004,abs(k.y+.24))*step(k.x,.45);c=mix(c,${own ? "" : "uFac>2.5?vec3(.062,.042,.018)*(.6+.8*cr):"}c*vec3(1.5,1.32,1.05),smoothstep(.01,-.01,cw)*.6);}
    h-=min(ln,1.)*.004;c*=1.-.5*clamp(ln,0.,1.);
    float su=fract((gx<gz?wp.z:wp.x)*7.)-.5;float st=length(vec2(su/7.,e-.03));if(st<.0155){c=vec3(.50,.34,.14)*(.6+.6*mid);h=.02*sqrt(max(0.,1.-st*st/.00024));g=.75;}
    c*=mix(.45,1.,smoothstep(.0,.02,e));
  }else if(m==${M.planks}){
    float b=floor(p.x/.23);float f=fract(p.x/.23);float jn=smoothstep(.0,.05,min(f,1.-f));float gr=fbm(vec2(p.x*34.+b*9.,p.y*1.7+b*5.)),kn=fbm(vec2(p.x*7.+b*3.,p.y*.9));
    c=mix(vec3(.052,.028,.016),vec3(.165,.092,.048),gr*.7+kn*.5-.12)*(.75+.5*h1(b));c*=mix(.25,1.,jn);h=gr*.006+jn*.012;g=.38*jn;${own ? `c*=${WOOD};` : ""}
  }else if(m==${M.coins}){
    vec2 q=p*vec2(13.,13.);q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q),f=fract(q)-.5;float r=length(f*vec2(1.,1.5));float t=h2(id);
    c=mix(vec3(.30,.19,.05),vec3(.95,.70,.26),t)*smoothstep(.56,.4,r);h=.03*t+.02*smoothstep(.5,.3,r);g=.95;n=normalize(n+(vec3(h2(id+3.),h2(id+5.),h2(id+9.))-.5)*1.1);
  }else if(m==${M.mask}){
    vec2 q=vec2(abs(p.x),p.y);float eye=length((q-vec2(.36,.18))*vec2(1.,1.9));float mo=length((q-vec2(0.,-.48))*vec2(1.,3.2));
    c=vec3(.86,.80,.70)*(.75+.35*mid);c*=smoothstep(.20,.25,eye)*smoothstep(.16,.21,mo);c=mix(c,vec3(.75,.5,.18),smoothstep(.03,.0,abs(eye-.30))*.8+step(.0,.03-abs(p.x))*step(.35,p.y)*.7);g=.35;
  }${own ? MATTER : ""}else{c=vec3(.9,.35,.1);g=.3;}
  c*=mix(1.,.6,uSoot);
  vec3 dx=dFdx(wp),dy=dFdy(wp);vec3 r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);
  if(m!=${M.glass}){vec3 gd=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);vec3 nb=abs(det)*n-gd;float L=length(nb);if(L>1e-9)n=normalize(mix(n,nb/L,.85));}
  oA=vec4(sqrt(clamp(c,0.,1.)),(float(m)+.1)/255.);oN=vec4(n*.5+.5,clamp(g,0.,1.));
}`;

// lighting: how much of each of the four lights (moon, fires left, fires right, the light from above) reaches each point, and hangs in the air before it
const NF = 14, NC = 6;
const FS_LIGHT = HEAD + NOISE + WINDOW + `
in vec2 uv;layout(location=0)out vec4 oS;layout(location=1)out vec4 oF;layout(location=2)out vec4 oX;
uniform sampler2D uA,uN,uD,uR;uniform mat4 uInv,uVP;uniform vec3 uEye,uFwd,uMoon;uniform vec4 uFire[${NF}];uniform float uCol[${NC}];uniform vec4 uHall;// W, colR, throneZ, daisH
uniform vec4 uPour;uniform vec3 uAxis;uniform float uMain,uND,uTable,uSide;uniform vec2 uPx;
vec3 world(vec2 u,float d){vec4 q=uInv*vec4(vec3(u,d)*2.-1.,1.);return q.xyz/q.w;}
float cyl(vec2 p,vec2 l,vec2 c,float r){vec2 d=l-p;float t=dot(c-p,d)/dot(d,d);float e=length(p+clamp(t,0.,1.)*d-c);float on=smoothstep(.0,.06,t)*smoothstep(1.,.95,t);return 1.-on*(1.-smoothstep(r*.75,r*1.35,e));}
float cols(vec2 p,vec2 l){float s=1.;for(int i=0;i<${NC};i++){float z=uCol[i];s*=cyl(p,l,vec2(-uHall.x,z),uHall.y)*cyl(p,l,vec2(uHall.x,z),uHall.y);}return s;}
float bx(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float thr(vec3 p){p-=vec3(0.,uHall.w,uHall.z);return min(min(bx(p-vec3(0.,2.1,-.62),vec3(.92,1.95,.10)),bx(p-vec3(0.,.55,.05),vec3(1.02,.5,.62))),bx(p-vec3(0.,4.2,-.62),vec3(.30,.55,.08)));}
float thrSh(vec3 p,vec3 l,float mx){float r=1.,t=.42;for(int i=0;i<16;i++){float d=thr(p+l*t);r=min(r,9.*d/t);t+=clamp(d,.12,1.1);if(t>mx||r<.01)break;}return smoothstep(0.,1.,clamp(r,0.,1.));}
float cookie(vec3 p){vec3 q=p+uMoon*((uWin.w-p.z)/uMoon.z);return glassAt(q.xy);}
// moonlight falling in from the left aisle, between the columns
const vec3 SM=normalize(vec3(-1.,.80,-.28));
float side(vec3 p){vec3 q=p+SM*((-uHall.x-3.4-p.x)/SM.x);float z=abs(mod(q.z+2.,4.)-2.);return smoothstep(.05,-.12,lancet(vec2(z,q.y),.62,2.6,5.2,1.2))*step(q.z,14.);}
void main(){
  float d=texture(uD,uv).r;vec4 A=texture(uA,uv),N=texture(uN,uv);int m=int(A.a*255.+.05);vec3 alb=A.rgb*A.rgb,n=normalize(N.xyz*2.-1.);
  vec3 p=world(uv,d),v=p-uEye;float T=length(v);vec3 rd=v/T;float g=N.a;if(m==${M.banner})g=.06;
  bool bg=d>=.99999;vec4 S=vec4(0.),F=vec4(0.);float lum=dot(alb,vec3(.3,.55,.15));
  float jit=h2(gl_FragCoord.xy);
  if(!bg){
    float ao=1.;
    if(uMain>.5){float occ=0.,w=0.;float R=.55;for(int i=0;i<22;i++){float a=(float(i)+jit)*2.39996,r=R*(float(i)+.6)/22.;if(i>13)r*=2.6;vec3 o=vec3(cos(a),sin(a*1.7),sin(a))*r;if(dot(o,n)<0.)o=-o;vec3 q=p+n*.03+o;vec4 c=uVP*vec4(q,1.);vec2 s=c.xy/c.w*.5+.5;
        float dq=texture(uD,s).r;vec3 wq=world(s,dq);float zq=dot(q-uEye,uFwd),zs=dot(wq-uEye,uFwd);occ+=step(zs+.015,zq)*smoothstep(R*3.4,R*.7,zq-zs);w+=1.;}ao=pow(1.-occ/w,1.7);}
    if(m==${M.glass}){S.x=g*4.;S.yz=vec2(.015);}
    else if(m==${M.mask}){S.w=.10+1.1*pow(max(n.z*.75+n.y*.45,0.),1.6);S.yz=vec2(.12);}
    else{
      bool met=m==${M.gilt}||m==${M.coins}||m==${M.iron};float pw=met?mix(5.,26.,g*g):mix(6.,90.,g*g),sk=g*g*(met?3.4:1.6);
      vec4 sp=vec4(0.);
      // moon: through the great window, through the aisle windows, and the soft glow of the window itself
      float nl=max(dot(n,uMoon),0.);if(uTable<.5){float ck=p.z>uWin.w?cookie(p+n*.02):0.;
        if(nl>0.&&ck>0.)ck*=cols(p.xz,p.xz+uMoon.xz*20.)*thrSh(p+n*.08,uMoon,14.);S.x+=nl*ck*2.3;sp.x+=ck*pow(max(dot(reflect(rd,n),uMoon),0.),pw)*sk*1.5;}
      float ns=max(dot(n,SM),0.);if(uTable<.5&&ns>0.){float sd=side(p)*uSide;if(sd>0.)sd*=cols(p.xz,p.xz+SM.xz*20.)*thrSh(p+n*.08,SM,9.);S.x+=ns*sd*1.5;}
      vec3 wc=vec3(0.,(uWin.y+uWin.z)*.5+1.,uWin.w+.4),wl=wc-p;float wd=length(wl);wl/=wd;float wsh=uTable>.5?1.:mix(.35,1.,thrSh(p+n*.08,wl,9.));
      S.x+=(max(dot(n,wl),0.)*.9+max(dot(n,wl)*.5+.5,0.)*.12)*wsh*ao*26./(wd*wd+26.);sp.x+=pow(max(dot(reflect(rd,n),wl),0.),mix(4.,26.,g))*sk*.5*wsh*ao*30./(wd*wd+30.);
      S.x+=ao*(.075+.045*n.y);
      for(int i=0;i<${NF};i++){vec4 f=uFire[i];if(f.w<=0.)continue;vec3 l=f.xyz-p;float dd=dot(l,l);float dl=sqrt(dd);l/=dl;
        float sh=1.;if(uTable<.5){sh=cols(p.xz,f.xz);if(abs(f.z-uHall.z)<3.5||m!=${M.gilt})sh*=mix(.12,1.,thrSh(p+n*.06,l,dl-.1));}
        float nd=dot(n,l);float at=f.w/(dd+.35);float e=(max(nd,0.)*.95+max(nd*.5+.5,0.)*.05*ao)*at/(1.+dd*.012)*sh+ao*.045*f.w/(dd+14.);
        float s=pow(max(dot(reflect(rd,n),l),0.),pw)*sk*at*sh;if(f.x<0.){S.y+=e;sp.y+=s;}else{S.z+=e;sp.z+=s;}}
      vec3 pl=uPour.xyz-p;float pd=length(pl);pl/=pd;float cone=smoothstep(uPour.w,uPour.w+.02,dot(pl,uAxis));float ps=uTable>.5?1.:thrSh(p+n*.08,pl,8.);
      S.w=max(dot(n,pl),0.)*cone*ps+.018*ao+(uTable>.5?0.:.34*ao*max(n.y*.3+.5,0.)/(1.+.10*dot(p-vec3(0.,uHall.w+.5,uHall.z+1.),p-vec3(0.,uHall.w+.5,uHall.z+1.))));sp.w=pow(max(dot(reflect(rd,n),pl),0.),pw)*sk*cone*ps*.6;
      S*=mix(.35,1.,ao);sp*=ao;
      if(met){S*=m==${M.iron}?.8:.5;S+=sp*1.5+vec4(.35,.25,.25,.2)*S*pow(1.-max(dot(n,-rd),0.),3.);}else F+=sp*(.10+.5*pow(1.-max(dot(n,-rd),0.),4.));
      if(m==${M.velvet}||m==${M.banner}||m==${M.carpet})S+=S*pow(1.-max(dot(n,-rd),0.),2.)*.9;
      if(m==${M.floor}&&uMain>.5){float fr=.10+.75*pow(1.-max(-rd.y,0.),4.);vec2 off=n.xz*vec2(.05,.10);float lod=mix(4.4,1.2,g);
        vec4 rf=textureLod(uR,uv+off,lod)*.6+textureLod(uR,uv+off+vec2(0.,.012),lod+1.3)*.4;F+=rf*rf*4.*fr*(.35+1.1*g)*mix(.5,1.,ao);}
    }
  }
  if(uMain>.5){
    // haze: light hanging in the air between the eye and the surface
    float Tm=min(T,60.);
    for(int i=0;i<${NF};i++){vec4 f=uFire[i];if(f.w<=0.)continue;vec3 l=f.xyz-uEye;float b=dot(l,rd),h=sqrt(max(dot(l,l)-b*b,.02));float s=(atan((Tm-b)/h)+atan(b/h))/h*f.w*.0040;if(f.x<0.)F.y+=s;else F.z+=s;}
    if(uTable<.5){float s=0.,q=0.,w=0.;const int NS=44;float st=min(Tm,34.)/float(NS);for(int i=0;i<NS;i++){vec3 x=uEye+rd*st*(float(i)+jit);
        float den=.55+.9*vn(x.xy*.7+x.z*.4);if(x.z>uWin.w){float c=cookie(x);if(c>0.&&x.z>uHall.z-.6){vec3 y=x+uMoon*((uHall.z-.62-x.z)/uMoon.z);y-=vec3(0.,uHall.w,0.);float ax=abs(y.x);c*=smoothstep(-.12,.2,max(ax-.95,y.y-(3.5+1.4*(1.-ax/.95))));}s+=c*den;}
        if(abs(x.x)<uHall.x+3.3)w+=side(x)*den*uSide*smoothstep(-uHall.x-1.,-uHall.x+1.,x.x+1.2);
        vec3 pl=normalize(uPour.xyz-x);float c=smoothstep(uPour.w-.004,uPour.w+.012,dot(pl,uAxis));q+=c*den*(1.-smoothstep(10.,16.,abs(x.z)));}
      F.x+=(s*.042+w*.045)*st;F.w+=q*st*.0048;F.x+=(1.-exp(-max(T-7.,0.)*.030))*.05;}
  }
  if(uMain<.5){vec4 r=S*lum+F;oS=sqrt(clamp(r*.25,0.,1.))*(bg?0.:1.);return;}
  float z=max(dot(v,uFwd),.01);float dth=(jit-.5)/255.;
  oS=sqrt(clamp(S*.25,0.,1.))+dth;oF=sqrt(clamp(F*.5,0.,1.))+dth;
  oX=vec4(clamp(uND/z,0.,1.),m==${M.banner}?N.a:0.,m==${M.floor}?clamp(g,0.,1.):m==${M.carpet}?.12:0.,bg?0.:1.);
}`;

// brush pass: each point takes the calmest of eight wedges around it, which gives broad strokes with firm edges
const FS_PAINT = HEAD + NOISE + `
in vec2 uv;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;layout(location=2)out vec4 o2;layout(location=3)out vec4 o3;
uniform sampler2D t0,t1,t2,t3,b0,b1,b2,b3;uniform vec2 uPx;uniform float uR,uTable;
void main(){
  float cov=1.;vec4 X=texture(t3,uv);if(uTable>.5){cov=smoothstep(.1,.9,X.a);if(cov<.01){o0=texture(b0,uv);o1=texture(b1,uv);o2=texture(b2,uv);o3=texture(b3,uv);return;}}
  float an=fbm(uv/uPx*.012)*6.283*1.5;vec2 ax=vec2(cos(an),sin(an));
  vec4 A=vec4(0.),S=vec4(0.),F=vec4(0.);float W=0.;
  for(int k=0;k<6;k++){float a0=an+float(k)*1.0472;vec4 a=vec4(0.),s=vec4(0.),f=vec4(0.);float m=0.,m2=0.,w=0.;
    for(int i=0;i<7;i++){float r=i==0?0.:i<4?.52:1.,a1=a0+(i==0?0.:i<4?(float(i)-2.)*.42:(float(i)-5.)*.38);vec2 q=vec2(cos(a1),sin(a1))*r*uR;q+=ax*dot(q,ax)*.7;vec2 u=uv+q*uPx;
      vec4 ca=texture(t0,u),cs=texture(t1,u),cf=texture(t2,u);float l=dot(ca.rgb,vec3(.33))*dot(cs,vec4(.6,1.,1.,.2))+dot(cf,vec4(.6,.6,.6,.1));
      float g=i==0?1.3:1.;a+=ca*g;s+=cs*g;f+=cf*g;m+=l*g;m2+=l*l*g;w+=g;}
    m/=w;float va=max(m2/w-m*m,0.);float q=1./(1.+pow(va*6000.,2.5));q+=1e-5;A+=a/w*q;S+=s/w*q;F+=f/w*q;W+=q;}
  o0=A/W;o1=S/W;o2=F/W;o3=X;
  if(cov<1.){o0=mix(texture(b0,uv),o0,cov);o1=mix(texture(b1,uv),o1,cov);o2=mix(texture(b2,uv),o2,cov);o3=mix(texture(b3,uv),o3,cov);}
}`;
// smooth the stair-steps on edges, the same way in every layer
const FS_EDGE = HEAD + `in vec2 uv;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;layout(location=2)out vec4 o2;layout(location=3)out vec4 o3;uniform sampler2D t0,t1,t2,t3;uniform vec2 uPx;
float L(vec2 o){vec2 u=uv+o*uPx;return sqrt(dot(texture(t0,u).rgb,vec3(.33))*dot(texture(t1,u),vec4(.7,1.,1.,.3))+dot(texture(t2,u),vec4(.5,.5,.5,.1)));}
void main(){float a=L(vec2(-1.,-1.)),b=L(vec2(1.,-1.)),c=L(vec2(-1.,1.)),d=L(vec2(1.,1.)),m=L(vec2(0.));float lo=min(m,min(min(a,b),min(c,d))),hi=max(m,max(max(a,b),max(c,d)));
  vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float k=1./(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03,.004));g=clamp(g*k,-6.,6.)*uPx*smoothstep(.02,.06,hi-lo);
  #define T(t) (texture(t,uv+g*(-.1667))+texture(t,uv+g*.1667))*.32+(texture(t,uv-g*.42)+texture(t,uv+g*.42))*.18
  o0=T(t0);o1=T(t1);o2=T(t2);o3=texture(t3,uv);}`;
const FS_BLUR = HEAD + `in vec2 uv;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;layout(location=2)out vec4 o2;layout(location=3)out vec4 o3;uniform sampler2D t0,t1,t2,t3;uniform vec2 uDir;uniform float uK;
void main(){vec4 a=vec4(0.),b=a,c=a,d=a;float w=0.;for(int i=-7;i<=7;i++){float g=exp(-float(i*i)/22.);vec2 u=uv+uDir*float(i);vec4 S=texture(t1,u);a+=texture(t0,u)*g;b+=S*S*g;vec4 F=texture(t2,u);c+=F*F*g;d+=texture(t3,u)*g;w+=g;}o0=a/w;o1=sqrt(b/w)*uK;o2=sqrt(c/w)*uK;o3=d/w;}`;
const FS_NOISE = HEAD + `in vec2 uv;out vec4 o;
float h(vec2 p,float per,float s){p=mod(p,per)+s;vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p,float per,float s){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i,per,s),h(i+vec2(1,0),per,s),f.x),mix(h(i+vec2(0,1),per,s),h(i+vec2(1,1),per,s),f.x),f.y);}
float f(float s){float a=.5,r=0.,p=6.;for(int i=0;i<5;i++){r+=a*n(uv*p,p,s);p*=2.;a*=.5;}return clamp((r-.18)*1.55,0.,1.);}
void main(){o=vec4(f(3.),f(41.),f(97.),h(gl_FragCoord.xy,256.,7.));}`;

// every frame: remix the layers
const VIEW = `uniform vec4 uCam;uniform float uRf;`; // parallax xy, zoom, time
const FS_SHOW = HEAD + VIEW + `
in vec2 uv;out vec4 o;uniform sampler2D t0,t1,t2,t3,uNoise;
uniform vec3 uCm,uCv,uFl,uFr,uFl2,uFr2;uniform float uExpo,uVig,uLod,uAlpha,uHaze,uAsp,uSway,uSplit;
void main(){
  vec2 u=(uv-.5)/uCam.z+.5;float t=uCam.w;
  float r=textureLod(t3,u,1.).r;r=textureLod(t3,u+uCam.xy*(r-uRf),1.).r;vec2 b=u+uCam.xy*(r-uRf);
  vec4 X=textureLod(t3,b,0.);
  float sw=X.g*uSway,ph=b.y*17.+b.x*31.;float wv=sin(ph-t*1.5)+.6*sin(ph*.57-t*.93+2.);b.x+=wv*sw*.0045/uAsp;b.y+=cos(ph*.8-t*1.2)*sw*.0012;
  vec4 A=textureLod(t0,b,uLod),S=textureLod(t1,b,uLod),F=textureLod(t2,b,uLod);A*=A;S*=S*4.;F*=F*2.;
  float k=smoothstep(uSplit*.8,uSplit*1.25,X.r);vec3 L=mix(uFl,uFl2,k),R=mix(uFr,uFr2,k);
  float fold=1.+sw*.22*sin(b.x*uAsp*150.+wv*1.6-t*1.1);
  vec3 c=A.rgb*(S.x*uCm+S.y*L+S.z*R+S.w*uCv)*fold;
  float mist=texture(uNoise,vec2(b.x*uAsp*.55-t*.011,b.y*.75+t*.006)).r*.6+texture(uNoise,vec2(b.x*uAsp*1.3+t*.017,b.y*1.9-t*.009)).g*.4;
  c+=(F.x*uCm*(.45+1.1*mist)+(F.y*L+F.z*R)*(.7+.6*mist)+F.w*uCv*(.6+.8*mist))*uHaze;
  c*=uExpo;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
  float l=dot(c,vec3(.3,.55,.15));c=mix(vec3(l),c,1.12);c+=vec3(.0016,.0014,.0034)*(1.-l);
  vec2 v=(uv-vec2(.5,.52))*vec2(1.,1.);float vg=dot(v,v);c*=1.-uVig*(smoothstep(.10,.60,vg)*.86);c*=1.-.34*min(uVig,1.)*smoothstep(.70,1.,uv.y);
  float gr=texture(uNoise,gl_FragCoord.xy/256.+fract(vec2(t*7.3,t*3.1))).a-.5;c+=gr*(.0025+.018*l);
  o=vec4(pow(max(c,0.),vec3(.4545)),1.)*uAlpha;
}`;

const VS_FLAME = HEAD + VIEW + `
uniform mat4 uVP;uniform vec4 uPos;uniform vec3 uSize;uniform float uND,uZoomX;out vec2 q;out vec2 su;out float dz;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);q=vec2(c.x*2.-1.,c.y);vec4 p=uVP*vec4(uPos.xyz,1.);float z=p.w;
  vec2 n=p.xy/z;n+=vec2(q.x*uSize.x,(c.y-.16)*uSize.y)/z;vec2 b=n*.5+.5;dz=uND/z;su=b;
  b-=uCam.xy*(clamp(dz,0.,1.)-uRf);gl_Position=vec4(((b-.5)*uCam.z)*2.,0.,1.);}`;
const FS_FLAME = HEAD + VIEW + `
in vec2 q;in vec2 su;in float dz;out vec4 o;uniform sampler2D uNoise,t3;uniform vec4 uLook;uniform vec3 uTint;uniform float uSeed,uRefl;// look: size, soft, smoke, weight
void main(){
  vec4 X=texture(t3,su);float vis=uRefl>.5?smoothstep(.02,.5,X.b):1.-smoothstep(dz*1.018,dz*1.04,X.r);if(uLook.y>.7)vis=1.;if(vis<=0.)discard;
  float t=uCam.w,x=q.x*1.55,y=(q.y-.16)/.84,s=uSeed;
  if(uLook.y>.7){ // out of focus
    float a=texture(uNoise,vec2(s,y*.2-t*.5)).r-.5;vec2 d=vec2((x+a*y*1.2)*1.9,(y-.30)*(y<.30?3.4:2.1));float k=dot(d,d),b=exp(-k*1.7),g=exp(-dot(vec2(x,y-.32),vec2(x,y-.32))*3.6)*smoothstep(1.55,.7,abs(x))*smoothstep(1.,.55,y)*smoothstep(-.19,.1,y);
    o=vec4((vec3(1.,.50,.13)*b*.75+vec3(1.,.8,.45)*exp(-k*5.)*.35+vec3(1.,.36,.08)*g*.22)*uTint*uLook.w*vis,b*.3*uLook.w);return;}
  if(uLook.z>.5){ // smoke
    float a=texture(uNoise,vec2(x*.16+s,y*.42-t*.05)).r,b=texture(uNoise,vec2(x*.4-s,y*.9-t*.11)).g;float xx=x+(a-.5)*2.2*y+.25*sin(y*5.-t*.7+s*9.)*y;
    float w=.07+.5*y;float d=exp(-xx*xx/(w*w))*smoothstep(0.,.06,y)*pow(max(1.-y,0.),1.3)*(.25+1.2*b);o=vec4(uTint*d*uLook.w*vis,0.);return;}
  float n1=texture(uNoise,vec2(x*.10+s,y*.22-t*.40)).r-.5,n2=texture(uNoise,vec2(x*.26+s*2.3,y*.36-t*.88)).g-.5,n3=texture(uNoise,vec2(x*.8-s,y*.7-t*1.5)).b-.5;
  float up=clamp(y,0.,1.);float xx=x+(n1*1.7+n2*.95)*up*(.45+.75*up)+n3*.16*up;
  float w=mix(.52,.60,up)*pow(clamp(1.-y,0.,1.),.85)*sqrt(clamp((y+.07)/.14,0.,1.));w*=1.+n1*.6;
  float e=1.-abs(xx)/max(w,.02);
  float tong=texture(uNoise,vec2(xx*.42+s*5.,y*.16-t*.62)).g-.5; // tongues: tall narrow streaks that climb
  float f=e-up*(.10+tong*2.3+n3*.7)-up*up*.42;
  float sf=1.2*uLook.y;float body=smoothstep(-.04-sf,.50+sf*.4,f)*smoothstep(-.055,.03,y);
  float core=smoothstep(.30,1.05,f*(1.10-up*.75));float mid=smoothstep(.02,.55,f);
  vec3 c=mix(vec3(.80,.16,.015),vec3(1.,.42,.06),mid);c=mix(c,vec3(1.,.72,.26),core);c=mix(c,vec3(1.,.93,.70),core*core*.9);
  c=mix(c,c*uTint,.85);float lum=body*(.40+.85*mid);
  float gl=exp(-dot(vec2(x*1.1,(y-.24)*1.5),vec2(x*1.1,(y-.24)*1.5))*2.6)*.26*smoothstep(1.55,.8,abs(x))*smoothstep(1.,.6,y)*smoothstep(-.19,.0,y);
  vec3 a=c*lum+uTint*vec3(1.,.42,.10)*gl;o=vec4(a*uLook.w*vis,body*mid*.6*min(uLook.w,1.)*vis*(1.-uRefl));
}`;

const VS_DUST = HEAD + VIEW + `
layout(location=0)in vec4 aS;uniform mat4 uVP;uniform vec4 uFire[${NF}];uniform int uNF;uniform float uKind,uND,uPxs,uAmt;uniform vec4 uBox0,uBox1;uniform sampler2D t2,t3;uniform vec3 uTint;out vec4 c;
void main(){float t=uCam.w,i=float(gl_VertexID);vec3 p;float a=1.,sz=1.;vec4 s=aS;c=vec4(0.);
  if(uKind<.5){ // embers off the fires
    vec4 f=uFire[int(s.x*float(uNF))%max(uNF,1)];float L=2.6+3.*s.y,k=fract(t/L+s.z);float cyc=floor(t/L+s.z);float r=fract(s.w+cyc*.37);
    p=f.xyz+vec3((r-.5)*.4,.15+k*(2.2+2.6*s.w)*sqrt(f.w)*.62,(s.y-.5)*.3);p.x+=(sin(t*1.1+s.z*40.)*.35+sin(t*2.3+r*30.)*.16)*k+(r-.5)*1.6*k*k;p.z+=.8*k*s.x;
    a=smoothstep(0.,.06,k)*pow(1.-k,1.4)*(.65+.35*sin(t*(9.+9.*s.w)+i))*step(s.w*.0+fract(s.x*7.7),uAmt);sz=.030+.022*s.w;c.rgb=mix(vec3(1.,.28,.05),vec3(1.,.72,.3),1.-k)*uTint;
  }else if(uKind<1.5){ // dust, seen only where light crosses it
    p=mix(uBox0.xyz,uBox1.xyz,fract(s.xyz+vec3(t*.004*(s.w-.5),t*.006*(s.y-.35),t*.003)));p+=vec3(sin(t*.31+i),sin(t*.23+i*1.7),0.)*.22;a=(.55+.45*sin(t*.9+i*2.))*min(uAmt,2.5);sz=.012+.02*s.w*s.w;c.rgb=vec3(1.);
  }else if(uKind<2.5){ // foundry sparks
    float L=1.1+1.3*s.y,k=fract(t/L+s.z),cyc=floor(t/L+s.z);float r=fract(s.w*7.+cyc*.61),r2=fract(s.x*3.+cyc*.37);p=mix(uBox0.xyz,uBox1.xyz,vec3(step(.5,s.x)*.92+.04,0.,s.y));
    p+=vec3((r-.5)*3.4*k,(2.2+2.6*r2)*k-3.1*k*k,(r2-.5)*k);a=pow(1.-k,.8)*step(fract(s.x*9.1),uAmt)*step(r,.72);sz=.035;c.rgb=mix(vec3(1.,.35,.06),vec3(1.,.85,.5),1.-k);
  }else{ // glints on treasure
    p=mix(uBox0.xyz,uBox1.xyz,vec3(step(.5,s.x)*.8+.2*s.w,s.y*s.y,s.z));a=pow(max(0.,sin(t*(.5+s.w)+i*3.1)),14.)*uAmt;sz=.10+.05*s.w;c.rgb=vec3(1.,.86,.5);}
  vec4 q=uVP*vec4(p,1.);if(q.w<.4){gl_Position=vec4(2.);return;}vec2 b=q.xy/q.w*.5+.5;float d=uND/q.w;
  float Z=textureLod(t3,b,0.).r;if(Z>d*1.04)a=0.;if(uKind>.5&&uKind<1.5){vec4 F=textureLod(t2,b,2.);F*=F*2.;c.rgb=(F.x*vec3(.55,.75,1.1)*3.2+(F.y+F.z)*vec3(1.6,.8,.35)*2.2+F.w*uTint*3.4);}
  b-=uCam.xy*(min(d,1.)-uRf);gl_Position=vec4((b-.5)*uCam.z*2.,0.,1.);float px=sz*uPxs/q.w;gl_PointSize=clamp(px,1.6,34.);c.a=a*min(1.,px/1.6)*(px>9.&&uKind<1.5?.5:1.);}`;
const FS_DUST = HEAD + `in vec4 c;out vec4 o;uniform float uKind,uAlpha;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float a=uKind>2.5?max(0.,1.-r)*(exp(-abs(q.x)*9.)+exp(-abs(q.y)*9.)+exp(-r*18.))*.6:(1.-r)*(1.-r)+exp(-r*9.)*.6;o=vec4(c.rgb*a*c.a*uAlpha,0.);}`;

/* ---------- the hall as a mesh ---------- */
function Mesh() {
  let V = new Float32Array(6e5), I = new Uint32Array(2e5), nv = 0, ni = 0, mat = 0, k = 0, ox = 0, oy = 0, oz = 0;
  const m = {
    get n() { return nv / 10; }, get ni() { return ni; }, get verts() { return V.subarray(0, nv); }, get index() { return I.subarray(0, ni); },
    tri(...t) { if (ni + 6 > I.length) { const o = I; I = new Uint32Array(o.length * 2); I.set(o); } for (let i = 0; i < t.length; i++) I[ni++] = t[i]; },
    use(a, b = 0) { mat = a; k = b; return m; }, at(x, y, z) { ox = x; oy = y; oz = z; return m; },
    vert(x, y, z, nx, ny, nz, a, b) { if (nv + 10 > V.length) { const o = V; V = new Float32Array(o.length * 2); V.set(o); } V[nv] = x + ox; V[nv + 1] = y + oy; V[nv + 2] = z + oz; V[nv + 3] = nx; V[nv + 4] = ny; V[nv + 5] = nz; V[nv + 6] = a; V[nv + 7] = b; V[nv + 8] = mat; V[nv + 9] = k; nv += 10; return nv / 10 - 1; },
    quad(a, b, c, d, uvs) { // corners in order; flat normal
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; let L = Math.hypot(...n);
      if (L < 1e-9) { const g = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]; L = Math.hypot(...n) || 1; } n = n.map(q => q / L);
      const ax = Math.abs(n[0]) > .7 ? [2, 1] : Math.abs(n[1]) > .7 ? [0, 2] : [0, 1], P = [a, b, c, d];
      const i = P.map((p, j) => m.vert(p[0], p[1], p[2], n[0], n[1], n[2], uvs ? uvs[j][0] : p[ax[0]] + (ax[0] ? oz : ox), uvs ? uvs[j][1] : p[ax[1]] + (ax[1] === 1 ? oy : oz)));
      m.tri(i[0], i[1], i[2], i[0], i[2], i[3]);
    },
    box(x0, y0, z0, x1, y1, z1, b = .03) {
      const X = [x0, x1], Y = [y0, y1], Z = [z0, z1], c = (i, j, l, ax) => [X[i] + (ax === 0 ? 0 : (i ? -b : b)), Y[j] + (ax === 1 ? 0 : (j ? -b : b)), Z[l] + (ax === 2 ? 0 : (l ? -b : b))];
      for (const s of [0, 1]) {
        m.quad(c(s, 0, 0, 0), c(s, 1, 0, 0), c(s, 1, 1, 0), c(s, 0, 1, 0)); m.quad(c(0, s, 0, 1), c(1, s, 0, 1), c(1, s, 1, 1), c(0, s, 1, 1)); m.quad(c(0, 0, s, 2), c(1, 0, s, 2), c(1, 1, s, 2), c(0, 1, s, 2));
        for (const t of [0, 1]) { m.quad(c(s, t, 0, 0), c(s, t, 1, 0), c(s, t, 1, 1), c(s, t, 0, 1)); m.quad(c(s, 0, t, 0), c(s, 1, t, 0), c(s, 1, t, 2), c(s, 0, t, 2)); m.quad(c(0, s, t, 1), c(1, s, t, 1), c(1, s, t, 2), c(0, s, t, 2)); }
      }
    },
    lathe(prof, seg = 20, smooth = false, a0 = 0, a1 = Math.PI * 2, sx = 1, sz = 1) { // [[radius, y], …] bottom to top
      const N = prof.length, nr = []; let run = 0;
      for (let i = 0; i < N - 1; i++) { const dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], L = Math.hypot(dr, dy) || 1; nr.push([dy / L, -dr / L, L]); }
      for (let i = 0; i < N - 1; i++) {
        const A = smooth && i ? [(nr[i][0] + nr[i - 1][0]) / 2, (nr[i][1] + nr[i - 1][1]) / 2] : nr[i], B = smooth && i < N - 2 ? [(nr[i][0] + nr[i + 1][0]) / 2, (nr[i][1] + nr[i + 1][1]) / 2] : nr[i]; const base = m.n, rr = Math.max(prof[i][0], prof[i + 1][0], .12);
        for (let j = 0; j <= seg; j++) { const a = mix(a0, a1, j / seg), c = Math.cos(a), s = Math.sin(a); for (const [q, n, u] of [[prof[i], A, run], [prof[i + 1], B, run + nr[i][2]]]) m.vert(c * q[0] * sx, q[1], s * q[0] * sz, c * n[0], n[1], s * n[0], a * rr, u); }
        for (let j = 0; j < seg; j++) { const q = base + j * 2; m.tri(q, q + 1, q + 3, q, q + 3, q + 2); } run += nr[i][2];
      }
    },
    ball(x, y, z, r, sy = 1) { const s = [ox, oy, oz]; m.at(ox + x, oy + y, oz + z); m.lathe(Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + Math.PI * i / 8; return [Math.max(0, Math.cos(a) * r), Math.sin(a) * r * sy]; }), 14, true); m.at(...s); },
    tube(pts, r, seg = 8, closed = false) {
      const n = pts.length, base = m.n; let run = 0;
      for (let i = 0; i < n; i++) {
        const a = pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]; let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...t) || 1; t = t.map(q => q / L);
        const up = Math.abs(t[2]) > .9 ? [0, 1, 0] : [0, 0, 1]; let s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]]; L = Math.hypot(...s) || 1; s = s.map(q => q / L); const w = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
        if (i) run += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
        for (let j = 0; j <= seg; j++) { const q = j / seg * Math.PI * 2, c = Math.cos(q), d = Math.sin(q), N = [0, 1, 2].map(z => s[z] * c + w[z] * d); m.vert(pts[i][0] + N[0] * r, pts[i][1] + N[1] * r, pts[i][2] + N[2] * r, N[0], N[1], N[2], q * r * 2, run); }
      }
      for (let i = 0; i < (closed ? n : n - 1); i++) for (let j = 0; j < seg; j++) { const a = base + i * (seg + 1) + j, b = base + ((i + 1) % n) * (seg + 1) + j; m.tri(a, a + 1, b + 1, a, b + 1, b); }
    },
    plate(out, z0, z1) { // extrude an outline given as [x, y] that is a function graph per x: filled by columns from its lower to its upper edge
      const P = out; for (let i = 0; i < P.length - 1; i++) { const [xa, la, ha] = P[i], [xb, lb, hb] = P[i + 1]; m.quad([xa, la, z1], [xb, lb, z1], [xb, hb, z1], [xa, ha, z1]); m.quad([xb, lb, z0], [xa, la, z0], [xa, ha, z0], [xb, hb, z0]); m.quad([xa, ha, z1], [xb, hb, z1], [xb, hb, z0], [xa, ha, z0]); }
      const e = P[P.length - 1], s = P[0]; m.quad([s[0], s[1], z0], [s[0], s[1], z1], [s[0], s[2], z1], [s[0], s[2], z0]); m.quad([e[0], e[1], z1], [e[0], e[1], z0], [e[0], e[2], z0], [e[0], e[2], z1]);
    },
  };
  return m;
}
const archF = u => Math.sqrt(Math.max(0, 4 - (u + 1) ** 2)) / Math.sqrt(3);
const arch = (hw, spring, rise, n = 14) => Array.from({ length: n * 2 + 1 }, (_, i) => { const u = i / n - 1; const q = Math.sign(u) * (1 - (1 - Math.abs(u)) ** 1.35); return [q * hw, spring + rise * archF(Math.abs(q))]; });

function throne(m, x, y, z) {
  const oak = () => m.use(M.gilt, 1), gold = () => m.use(M.gilt, 0), bar = (pts, r, n = 8) => m.tube(pts, r, n), zb = -.62, zf = zb + .13;
  m.at(x, y, z); oak(); m.box(-1.22, 0, -.92, 1.22, .13, 1.08, .04); m.box(-1.12, .13, -.84, 1.12, .24, .96, .03); gold(); bar([[-1.12, .25, .96], [1.12, .25, .96]], .022, 6); bar([[-1.22, .13, 1.08], [1.22, .13, 1.08]], .02, 6);
  for (const s of [-1, 1]) {
    // side panel under the arm, turned front leg, arm with a scroll
    const X = s * .86; oak(); m.box(X - .10, .24, -.6, X + .10, 1.16, .66, .02); gold(); for (const h of [.34, 1.04]) bar([[X - s * -.115, h, -.5], [X - s * -.115, h, .6]], .02, 6);
    m.at(x + X, y + .24, z + .80); m.lathe([[.17, 0], [.17, .07], [.10, .10], [.13, .17], [.15, .27], [.12, .38], [.075, .46], [.105, .50], [.075, .54], [.10, .62], [.125, .74], [.10, .84], [.16, .90], [.16, .96]], 18, true); m.at(x, y, z);
    oak(); bar([[X, 1.29, -.58], [X, 1.28, .1], [X, 1.25, .5], [X, 1.26, .74]], .115, 12); gold(); m.tube(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * 5.4 - 1.2, r = .19 - i * .0085; return [X, 1.26 + Math.sin(a) * r, .90 + Math.cos(a) * r]; }), .055, 8); for (const e of [-1, 1]) m.ball(X + e * .05, 1.27, .90, .075);
    // back posts: a square core with two gilt colonnettes, then a tall spire
    oak(); m.box(s * .90 - .12, .24, zb - .15, s * .90 + .12, 3.95, zb + .13, .03); gold(); for (const e of [-.085, .085]) bar([[s * .90 + e, .3, zf + .015], [s * .90 + e, 3.9, zf + .015]], .032, 8); for (const h of [1.55, 2.75, 3.92]) { m.box(s * .90 - .16, h, zb - .19, s * .90 + .16, h + .055, zb + .19, .018); m.box(s * .90 - .14, h + .055, zb - .17, s * .90 + .14, h + .10, zb + .17, .018); }
    m.at(x + s * .90, y + 4.02, z + zb); m.lathe([[.13, 0], [.085, .05], [.14, .13], [.15, .22], [.10, .31], [.05, .36], [.095, .43], [.04, .50], [.028, .75], [.008, 1.15]], 14, true); m.ball(0, .73, 0, .06); m.at(x, y, z);
  }
  oak(); m.box(-.78, .24, -.55, .78, .74, .70, .03); gold(); bar([[-.78, .72, .71], [.78, .72, .71]], .035); bar([[-.78, .30, .71], [.78, .30, .71]], .025); for (let i = 0; i < 5; i++) { const cx = -.56 + i * .28, A = arch(.10, .50, .11, 5).map(p => [cx + p[0], p[1], .712]); bar([[cx - .10, .33, .712], ...A, [cx + .10, .33, .712]], .014, 5); }
  m.use(M.velvet, 0); const cu = []; for (let i = 0; i <= 14; i++) { const u = i / 14 * 2 - 1; cu.push([u * .72, .76, .82 + .15 * Math.max(0, 1 - Math.abs(u) ** 4) ** .5]); } m.plate(cu, -.5, .64); bar([[-.70, .86, .64], [.70, .86, .64]], .095, 12); gold(); for (const s of [-1, 1]) m.ball(s * .74, .86, .66, .055);
  // the back rises to a crown of five points, each with its ball
  const pt = [[-.80, 3.55], [-.66, 4.12], [-.50, 3.72], [-.34, 4.62], [-.17, 4.06], [0, 5.22], [.17, 4.06], [.34, 4.62], [.50, 3.72], [.66, 4.12], [.80, 3.55]];
  oak(); m.plate(pt.map(p => [p[0], .7, p[1]]), zb - .09, zb + .09); gold(); bar(pt.map(p => [p[0], p[1] - .01, zb + .09]), .038); for (const [i, r] of [[1, .065], [3, .08], [5, .11], [7, .08], [9, .065]]) m.ball(pt[i][0], pt[i][1] + r * .7, zb, r);
  // padded panel, double gilt arch, tracery and a roundel in the head
  const pa = arch(.56, 2.62, .72, 8), fr = (k, dy, zz, r) => bar([[-.56 * k, .8, zz], ...pa.map(p => [p[0] * k, p[1] + dy, zz]), [.56 * k, .8, zz]], r); m.use(M.velvet, 1); m.plate(pa.map(p => [p[0], .8, p[1]]), zb + .07, zf + .02); gold(); fr(1.03, .02, zf + .03, .05); fr(1.27, .16, zf - .01, .026);
  const ring = (cx, cy, R, r) => m.tube(Array.from({ length: 22 }, (_, i) => { const a = i / 22 * Math.PI * 2; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R, zf]; }), r, 8, true); ring(0, 3.86, .185, .03); ring(-.40, 3.62, .10, .02); ring(.40, 3.62, .10, .02); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; bar([[Math.cos(a) * .19, 3.86 + Math.sin(a) * .19, zf], [Math.cos(a) * .29, 3.86 + Math.sin(a) * .29, zf]], .016, 5); }
  m.use(M.velvet, 0); m.ball(0, 3.86, zf - .03, .14); m.at(0, 0, 0);
}
function brazier(m, x, y, z, s = 1) {
  m.at(x, y, z).use(M.iron); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; m.tube([[Math.cos(a) * .36 * s, 0, Math.sin(a) * .36 * s], [Math.cos(a) * .12 * s, .55 * s, Math.sin(a) * .12 * s], [Math.cos(a) * .10 * s, .8 * s, Math.sin(a) * .10 * s], [Math.cos(a) * .34 * s, 1.18 * s, Math.sin(a) * .34 * s]], .028 * s, 6); }
  m.lathe([[.05, .88], [.20, .92], [.34, 1.04], [.42, 1.18], [.45, 1.2], [.45, 1.25], [.40, 1.25]].map(p => [p[0] * s, p[1] * s]), 22); m.lathe([[.17, .5], [.2, .53], [.17, .56]].map(p => [p[0] * s, p[1] * s]), 16);
  for (let i = 0; i < 9; i++) { const a = i * .7; m.box(Math.cos(a) * .42 * s - .02, 1.24 * s, Math.sin(a) * .42 * s - .02, Math.cos(a) * .42 * s + .02, 1.36 * s, Math.sin(a) * .42 * s + .02, .008); }
  m.use(M.coal); m.lathe([[.40 * s, 1.2 * s], [.25 * s, 1.27 * s], [0, 1.3 * s]], 14); m.at(0, 0, 0);
}

// lay out one set for this aspect: camera and lights at once; `build()` then models it in small pieces
function buildSet(kind, asp) {
  const hall = kind === "hall", fac = FACTIONS[kind] ?? (kind === "regent" ? 3 : -1), t = clamp((asp - .5) / 1.1), wide = clamp((asp - 1.6) / .6);
  const W = mix(3.25, 5.0, t), bay = 4, zT = 0, dais = 1.04, zB = -15, cam = hall
    ? { tan: mix(.60, .40, t), eye: [0, 1.72, mix(mix(11.6, 13.2, t), 11.2, wide)], hor: mix(.535, .60, t) }
    : { tan: mix(.62, .46, t), eye: [0, 2.05, mix(15.5, 13.5, t)], hor: mix(.17, .235, t) };
  const m = Mesh(), colZ = [2, -2, -6, -10, 6, 10].map(z => z); const hw = Math.min(W - .95, 3.0), spring = 8, rise = hw * 1.5, sill = 2.4, H = 7.2, vr = Math.min(W * 1.45, 6.2);
  const bx = mix(1.98, 2.15, t), tz = hall ? [-2, 2, -6, -10] : [-2, 2, -6, -10, 6], fires = []; // [x, y, z, power, width, height] left and right in turn
  for (const z of tz) for (const s of [-1, 1]) fires.push([s * (W - .74), 2.93, z + .42, z === 6 ? 2.4 : 2.6, .36, 1.02]);
  for (const s of [-1, 1]) fires.push([s * bx, dais + 1.52, zT + 1.0, 4.6, .62, 1.7]);
  if (kind === "gold") for (const s of [-1, 1]) fires.push([s * 1.9, 2.6, 7.6, 1.5, 0, 0]);
  let table = null, box = null; if (!hall) { // the war table in front of the camera
    const ty = 1.18, e = cam.eye, near = e[2] - .25, dep = (e[1] - ty) / (2 * cam.tan * mix(.115, .10, t)), far = e[2] - dep, hwT = dep * cam.tan * asp * 1.25, lx = dep * cam.tan * asp * .8, sp = lx / 1.7, f = mix(1.4, .8, t) * sp * sp;
    table = { y: ty, hw: hwT, near: near + .6, far: far + .24, lw: hwT * mix(.46, .42, t), fires: [[-lx, ty + .75 * sp, far + dep * .16, f], [lx, ty + .75 * sp, far + dep * .16, f]], pour: [0, ty + 2.4, far + dep * .52], ring: [e[2] - dep * .27, dep * .27 * cam.tan * Math.min(asp, 1.1) * .62] };
  }
  if (kind === "iron") box = [[-W * .8, .5, 4], [W * .8, .5, -3]]; if (kind === "gold") box = [[-W * .92, .25, 6], [W * .92, 1.7, 3.6]];
  if (isHall(kind)) return hallSet(kind, { asp, t, cam, table, Mesh });
  const S = { kind, fac, W, H, vr, zT, dais, zB, hw, sill, spring, rise, colZ, cam, fires, table, box, nd: hall ? 2.2 : (cam.eye[1] - 1.18) / (cam.tan * 1.75), dust: [[-W, .3, -9], [W, 7.5, cam.eye[2] - 2.5]], mesh: null }; S.build = function* () {
  // floor, carpet, steps
  m.use(M.floor); m.quad([-W - 4, 0, zB], [W + 4, 0, zB], [W + 4, 0, 20], [-W - 4, 0, 20]);
  const steps = 4, R0 = 2.55, dr = .46; for (let i = 0; i < steps; i++) { const r = R0 + (steps - 1 - i) * dr, y0 = i * dais / steps, y1 = (i + 1) * dais / steps; m.at(0, 0, zT).use(M.column, i); m.lathe([[r - .05, y0], [r - .05, y1 - .09], [r, y1 - .07], [r + .02, y1 - .03], [r, y1]], 72, false, 0, Math.PI * 2); m.use(M.floor, 0); m.lathe([[r, y1], [i === steps - 1 ? 0 : r - dr - .1, y1]], 72); }
  m.at(0, 0, 0).use(M.carpet); { const cw = .92; const path = []; path.push([dais + .012, zT + .9]); for (let i = steps - 1; i >= 0; i--) { const r = R0 + (steps - 1 - i) * dr + .045, y1 = (i + 1) * dais / steps, y0 = i * dais / steps; path.push([y1 + .014, zT + r - .03], [y1 - .03, zT + r], [y0 + .014, zT + r + .005]); } path.push([.014, 20]); let run = 0; for (let i = 0; i < path.length - 1; i++) { const [ya, za] = path[i], [yb, zb] = path[i + 1], L = Math.hypot(yb - ya, zb - za); m.quad([-cw * .8, ya, za], [cw * .8, ya, za], [cw * .8, yb, zb], [-cw * .8, yb, zb], [[-1, run], [1, run], [1, run + L], [-1, run + L]].map(q => [q[0] * .92, q[1]])); run += L; } }
  yield 1; throne(m, 0, dais, zT); yield 1;
  // end wall with the great window, aisle walls
  const wallAt = (x0, x1, y1, z, open) => { const xs = new Set([x0, x1]); for (let i = 0; i <= 60; i++) xs.add(mix(x0, x1, i / 60)); open.forEach(o => arch(o.hw, 0, 1).forEach(p => xs.add(clamp(o.x + p[0], x0, x1)))); const X = [...xs].sort((a, b) => a - b); const o4 = x => open.find(o => Math.abs(x - o.x) < o.hw); for (let i = 0; i < X.length - 1; i++) { const a = X[i], b = X[i + 1]; if (b - a < 1e-6) continue; const o = o4((a + b) / 2); if (!o) { m.quad([a, 0, z], [b, 0, z], [b, y1, z], [a, y1, z]); continue; } const ya = o.spring + o.rise * archF(Math.abs(a - o.x) / o.hw), yb = o.spring + o.rise * archF(Math.abs(b - o.x) / o.hw); if (o.sill > 0) m.quad([a, 0, z], [b, 0, z], [b, o.sill, z], [a, o.sill, z]); m.quad([a, ya, z], [b, yb, z], [b, y1, z], [a, y1, z]); m.quad([a, ya, z], [b, yb, z], [b, yb, z - .7], [a, ya, z - .7]); } for (const o of open) { for (const s of [-1, 1]) m.quad([o.x + s * o.hw, o.sill, z], [o.x + s * o.hw, o.spring, z], [o.x + s * o.hw, o.spring, z - .7], [o.x + s * o.hw, o.sill, z - .7]); m.quad([o.x - o.hw, o.sill, z], [o.x + o.hw, o.sill, z], [o.x + o.hw, o.sill, z - .7], [o.x - o.hw, o.sill, z - .7]); } };
  m.use(M.wall); wallAt(-W - 3.4, W + 3.4, 18, zB, [{ x: 0, hw: hw + .16, sill, spring, rise: rise + .2 }]);
  m.use(M.glass); m.quad([-hw - .3, sill, zB - .45], [hw + .3, sill, zB - .45], [hw + .3, spring + rise + .4, zB - .45], [-hw - .3, spring + rise + .4, zB - .45]);
  m.use(M.column); { const o = [[-hw - .3, sill - .1, zB + .06], ...arch(hw + .3, spring, rise + .34).map(p => [p[0], p[1], zB + .06]), [hw + .3, sill - .1, zB + .06]]; m.tube(o, .13, 8); m.box(-hw - .6, sill - .3, zB - .2, hw + .6, sill - .05, zB + .3, .05); }
  for (const s of [-1, 1]) { m.use(M.aisle, s); m.quad([s * (W + 3.4), 0, zB], [s * (W + 3.4), 0, 20], [s * (W + 3.4), 8, 20], [s * (W + 3.4), 8, zB]); m.use(M.wall, 1); m.quad([s * W, 7.6, zB], [s * (W + 3.4), 6.4, zB], [s * (W + 3.4), 6.4, 20], [s * W, 7.6, 20]); }
  yield 1; // arcade: pointed arches between columns, wall above, vault with ribs
  const zc = colZ.slice().sort((a, b) => a - b); zc.unshift(-14.6);
  for (const s of [-1, 1]) {
    for (let i = 0; i < zc.length; i++) {
      const z0 = zc[i], z1 = zc[i + 1] ?? 14, c = (z0 + z1) / 2, hz = (z1 - z0) / 2 - .34, A = arch(hz, 4.75, Math.min(2.1, hz * 1.35), 8); m.use(M.wall, 2);
      for (const f of [-.36, .36]) { const x = s * W + f; const pts = [[z0, 4.75], ...A.map(p => [c + p[0], p[1]]), [z1, 4.75]]; for (let j = 0; j < pts.length - 1; j++) m.quad([x, pts[j][1], pts[j][0]], [x, pts[j + 1][1], pts[j + 1][0]], [x, H + 1.2, pts[j + 1][0]], [x, H + 1.2, pts[j][0]]); }
      for (let j = 0; j < A.length - 1; j++) m.quad([s * W - .36, A[j][1], c + A[j][0]], [s * W + .36, A[j][1], c + A[j][0]], [s * W + .36, A[j + 1][1], c + A[j + 1][0]], [s * W - .36, A[j + 1][1], c + A[j + 1][0]]);
      m.use(M.column); m.tube(A.map(p => [s * (W - .37), p[1] + .02, c + p[0]]), .085, 8); m.tube(A.map(p => [s * (W - .30), p[1] - .10, c + p[0]]), .07, 8);
      m.box(s * W - .46, H - .12, z0, s * W + .46, H + .06, z1, .04); yield 1;
    }
  }
  const vw = W - .36, V = arch(vw, H, vr, 12); m.use(M.wall, 3); for (let j = 0; j < V.length - 1; j++) for (let z = zB; z < 20; z += 5) m.quad([V[j][0], V[j][1] + .12, z], [V[j + 1][0], V[j + 1][1] + .12, z], [V[j + 1][0], V[j + 1][1] + .12, z + 5], [V[j][0], V[j][1] + .12, z + 5]);
  m.use(M.column, 1); for (const z of zc) m.tube(V.map(p => [p[0], p[1], z]), .17, 8); m.tube([[0, H + vr, zB], [0, H + vr, 0], [0, H + vr, 20]], .12, 8);
  yield 1; for (let i = 0; i < zc.length - 1; i++) for (const s of [-1, 1]) m.tube(V.map(p => [p[0], p[1] + .03, mix(zc[i], zc[i + 1], .5 + s * .5 * p[0] / vw)]), .10, 6);
  for (const z of zc) for (const s of [-1, 1]) {
    yield 1;
    m.at(s * W, 0, z).use(M.column, z); m.lathe([[.78, 0], [.78, .30], [.72, .36]], 8); m.lathe([[.68, .36], [.70, .42], [.64, .50], [.55, .54], [.58, .62], [.50, .70]], 20, true); m.lathe([[.40, .68], [.385, 4.2]], 20);
    for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; m.at(s * W + Math.cos(a) * .40, 0, z + Math.sin(a) * .40); m.lathe([[.17, .64], [.12, .72], [.115, 4.18], [.15, 4.24]], 8); }
    m.at(s * W, 0, z); m.lathe([[.52, 4.16], [.56, 4.21], [.52, 4.26], [.50, 4.32], [.60, 4.52], [.74, 4.62], [.70, 4.66]], 24, true); m.lathe([[.80, 4.62], [.80, 4.80], [.1, 4.80]], 8);
    m.at(s * (W - .42), 0, z); m.lathe([[.13, 4.8], [.13, H - .3], [.22, H - .1], [.22, H + .05]], 10); m.at(0, 0, 0);
  }
  // torches on the columns
  const torch = (s, z) => { const x = s * (W - .74), y = 2.55, zz = z + .42; m.at(x, y, zz).use(M.iron); m.lathe([[.02, -.62], [.05, -.55], [.045, 0], [.13, .08], [.15, .2], [.12, .2]], 12); m.tube([[0, -.3, 0], [s * .2, -.42, -.1], [s * .42, -.2, -.3]], .025, 6); m.at(0, 0, 0); };
  // banners: copper, violet, green, hung so each side shows all three
  const banner = (x, y, z, w, h, f, sd) => { m.use(M.banner, f); const nx = 12, ny = 18, base = m.n; const zf = (u, v) => .105 * (1 - v * .75) * Math.sin(u * 15 + sd + v * 2.2 + Math.sin(v * 5 + sd) * .5) + .035 * Math.sin(u * 27 + sd * 2 - v * 3); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, e = .01, dx = (zf(u + e, v) - zf(u - e, v)) / (2 * e * w); const L = Math.hypot(dx, 1); m.vert(x + (u - .5) * w * (1 - .06 * (1 - v)), y - h + v * h, z + zf(u, v), -dx / L, 0, 1 / L, u, v); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = base + j * (nx + 1) + i; m.tri(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); } m.use(M.gilt); m.tube([[x - w / 2 - .12, y + .03, z], [x + w / 2 + .12, y + .03, z]], .035, 8); m.ball(x - w / 2 - .14, y + .03, z, .065); m.ball(x + w / 2 + .14, y + .03, z, .065); m.use(M.iron); m.tube([[x - w * .4, y + .03, z], [x, y + .5, z], [x + w * .4, y + .03, z]], .012, 4); };
  const order = [[0, 1, 2, 0], [2, 0, 1, 2]], bw = mix(1.05, 1.35, t);
  [-2, 2, -6, -10].forEach((z, i) => { for (const s of [-1, 1]) { banner(s * (W - .62 - bw / 2), 6.95, z + .1, bw, mix(3.05, 3.4, t), fac >= 0 && fac < 3 ? fac : order[(s + 1) / 2][i], z + s); torch(s, z); } }); yield 1;
  if (!hall) for (const s of [-1, 1]) torch(s, 6);
  // braziers beside the throne
  for (const s of [-1, 1]) brazier(m, s * bx, dais, zT + 1.0, 1.05); yield 1;
  if (kind === "gold") for (const [x, z, r, h] of [[-2.9, 3.4, 1.7, 2.0], [2.8, 3.6, 1.8, 1.8], [-1.75, 5.0, 1.0, .85], [1.7, 5.3, .95, .75], [-3.3, 6.8, 1.2, 1.5], [3.4, 7, 1.2, 1.4]]) { m.at(x * (W / 3.6), 0, z).use(M.coins); m.lathe([[r, 0], [r * .8, h * .35], [r * .55, h * .66], [r * .28, h * .9], [0, h]], 30, true); m.at(0, 0, 0); }
  if (kind === "regent") for (const [x, y, z, r] of [[-.86, 3.95, 6.5, .46], [.80, 3.75, 6.2, .50], [-.55, 4.55, 4, .38], [.52, 4.75, 4.4, .36], [1.6, 3.5, 5, .5], [-1.62, 3.3, 5, .5], [-2.2, 3.7, 4, .5], [2.2, 3.4, 4, .5]]) { const X = x * (W - 1.2); m.at(X, y, z).use(M.mask); const n = 14, b = m.n; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, v = j / n * 2 - 1, wd = Math.sqrt(Math.max(0, 1 - v * v)) * (v < 0 ? 1 + v * .22 : 1); const px = u * wd * .72; const q = Math.max(0, 1 - u * u); m.vert(px * r, v * r * 1.05, q ** .5 * wd * r * .55, px, v * .8, .9, px / .72, v); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = b + j * (n + 1) + i; m.tri(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); } m.at(0, 0, 0); }
  S.nScene = m.ni;
  if (table) { const { hw: hwT, far: f, y: ty, lw } = table, far = f - .24, near = table.near - .6; m.use(M.planks); m.quad([-hwT, ty, far], [hwT, ty, far], [hwT, ty, near + 1], [-hwT, ty, near + 1]); m.box(-hwT - .05, ty - .16, far - .05, hwT + .05, ty - .004, far + .05, .03);
    m.use(M.leather); m.quad([-lw, ty + .006, far + .24], [lw, ty + .006, far + .24], [lw, ty + .006, near + .6], [-lw, ty + .006, near + .6]); }
  S.mesh = m; };
  return S;
}

/* ---------- small matrix kit ---------- */
function mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
function inverse(m) { const a = Array.from({ length: 4 }, (_, r) => Array.from({ length: 8 }, (_, c) => c < 4 ? m[c * 4 + r] : +(c - 4 === r))); for (let i = 0; i < 4; i++) { let p = i; for (let r = i + 1; r < 4; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r;[a[i], a[p]] = [a[p], a[i]]; const d = a[i][i]; for (let c = 0; c < 8; c++) a[i][c] /= d; for (let r = 0; r < 4; r++) if (r !== i) { const f = a[r][i]; for (let c = 0; c < 8; c++) a[r][c] -= f * a[i][c]; } } const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r][c + 4]; return o; }
function camera(c, asp, over) { // looks straight down the hall; the horizon is moved by shifting the lens, so walls stay upright
  const n = .1, f = 80, P = new Float32Array(16); P[0] = 1 / (c.tan * asp * over); P[5] = 1 / (c.tan * over); P[9] = -(1 - 2 * c.hor) / over; P[10] = -(f + n) / (f - n); P[11] = -1; P[14] = -2 * f * n / (f - n);
  const V = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -c.eye[0], -c.eye[1], -c.eye[2], 1]); return mul(P, V);
}

/* ---------- banner emblems: helm, castle, chest, as on the card backs ---------- */
function emblems() {
  const S = 192, c = document.createElement("canvas"); c.width = S * 3; c.height = S; const x = c.getContext("2d"); x.fillStyle = "#000"; x.fillRect(0, 0, S * 3, S);
  const poly = (col, pts) => { x.fillStyle = col; x.beginPath(); pts.forEach((p, i) => x[i ? "lineTo" : "moveTo"](p[0] * S / 100, p[1] * S / 100)); x.closePath(); x.fill(); }, hi = "#fff", md = "#b4b4b4", lo = "#6e6e6e", no = "#000";
  x.save(); poly(hi, [[50, 6], [53, 22], [70, 34], [76, 52], [24, 52], [30, 34], [47, 22]]); poly(md, [[50, 6], [53, 22], [70, 34], [76, 52], [50, 52]]); poly(hi, [[22, 52], [78, 52], [78, 60], [22, 60]]); poly(md, [[24, 60], [44, 60], [44, 92], [38, 94], [26, 82]]); poly(lo, [[76, 60], [56, 60], [56, 92], [62, 94], [74, 82]]); poly(hi, [[46, 52], [54, 52], [53, 82], [50, 86], [47, 82]]); poly(no, [[28, 64], [44, 64], [44, 70], [28, 70]]); poly(no, [[72, 64], [56, 64], [56, 70], [72, 70]]); x.restore();
  x.save(); x.translate(S, 0); poly(md, [[28, 40], [72, 40], [72, 88], [28, 88]]); for (let i = 0; i < 4; i++) poly(md, [[32 + i * 10, 34], [38 + i * 10, 34], [38 + i * 10, 42], [32 + i * 10, 42]]); for (const s of [12, 66]) { poly(hi, [[s, 24], [s + 22, 24], [s + 20, 88], [s + 2, 88]]); for (let i = 0; i < 3; i++) poly(hi, [[s - 1 + i * 9, 13], [s + 5 + i * 9, 13], [s + 5 + i * 9, 26], [s - 1 + i * 9, 26]]); poly(no, [[s + 8, 38], [s + 13, 38], [s + 13, 50], [s + 8, 50]]); } poly(hi, [[8, 86], [92, 86], [92, 93], [8, 93]]); poly(no, [[41, 88], [41, 66], [45, 59], [50, 57], [55, 59], [59, 66], [59, 88]]); for (let i = 0; i < 3; i++) poly(md, [[44 + i * 5, 60], [46 + i * 5, 60], [46 + i * 5, 87], [44 + i * 5, 87]]); x.restore();
  x.save(); x.translate(S * 2, 0); poly(hi, [[12, 50], [14, 34], [24, 22], [76, 22], [86, 34], [88, 50]]); poly(md, [[12, 54], [88, 54], [88, 86], [12, 86]]); poly(hi, [[9, 84], [91, 84], [91, 91], [9, 91]]); for (const s of [22, 72]) poly(lo, [[s, 22], [s + 6, 22], [s + 6, 86], [s, 86]]); poly(no, [[12, 49], [88, 49], [88, 53], [12, 53]]); poly(hi, [[42, 46], [58, 46], [58, 64], [50, 70], [42, 64]]); poly(no, [[48, 52], [52, 52], [53, 62], [47, 62]]); x.restore();
  return c;
}

/* ---------- WebGL renderer ---------- */
function glRenderer(gl, quality) {
  const full4k = quality === 1, soft = /swiftshader|llvmpipe|software|basic render/i.test((() => { try { const e = gl.getExtension("WEBGL_debug_renderer_info"); return gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER); } catch (e) { return ""; } })() || "");
  const src = { geo: [VS_GEO, geoFs(false)], light: [VS_FULL, FS_LIGHT], paint: [VS_FULL, FS_PAINT], blur: [VS_FULL, FS_BLUR], edge: [VS_FULL, FS_EDGE], noise: [VS_FULL, FS_NOISE], show: [VS_FULL, FS_SHOW], flame: [VS_FLAME, FS_FLAME], dust: [VS_DUST, FS_DUST] }, raw = {};
  const later = { geoH: () => [VS_GEO, geoFs(true)], lightH: () => [VS_FULL, LIGHT(NF, HEAD + NOISE + WINDOW)], motes: () => [MOTES_V(HEAD, VIEW), MOTES_F(HEAD)] }; // compiled when the first of the later halls is asked for
  const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); p["s" + t] = o; } gl.linkProgram(p); return p; };
  const P = {}; let q = 1, warm = false; const pace = { px: soft ? 1.5e4 : 5e4 }; // how many pixels of heavy work one step may do
  // steps yield 1 after a bit of script, 2 while waiting for the driver, nothing after handing work to the GPU
  function* compile(list) {
    const side = gl.getExtension("KHR_parallel_shader_compile"); for (const k in list) { raw[k] ||= prog(...(list[k].call ? list[k]() : list[k])); yield 1; }
    if (side) while (!Object.keys(list).every(k => gl.getProgramParameter(raw[k], side.COMPLETION_STATUS_KHR))) yield 2;
    for (const k in list) { use(k); yield 1; }
  }
  function* warmUp() { yield* compile(src); prepare(); warm = true; yield; }
  const use = name => {
    let p = P[name]; if (!p) {
      const o = raw[name]; if (!gl.getProgramParameter(o, gl.LINK_STATUS)) { if (gl.isContextLost()) throw new Error("context lost"); throw new Error(name + ": " + gl.getProgramInfoLog(o) + (gl.getShaderInfoLog(o["s" + gl.VERTEX_SHADER]) || "") + (gl.getShaderInfoLog(o["s" + gl.FRAGMENT_SHADER]) || "")); }
      const u = {}, n = gl.getProgramParameter(o, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(o, i), nm = a.name.replace("[0]", ""); u[nm] = { l: gl.getUniformLocation(o, a.name), t: a.type }; }
      p = P[name] = { o, u, unit: 0 };
    } gl.useProgram(p.o); p.unit = 0; return p;
  };
  const set = (p, vals) => { for (const k in vals) { const u = p.u[k], v = vals[k]; if (!u) continue; switch (u.t) { case gl.FLOAT: v.length ? gl.uniform1fv(u.l, v) : gl.uniform1f(u.l, v); break; case gl.INT: gl.uniform1i(u.l, v); break; case gl.FLOAT_VEC2: gl.uniform2fv(u.l, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(u.l, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(u.l, v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.l, false, v); break; case gl.SAMPLER_2D: gl.activeTexture(gl.TEXTURE0 + p.unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u.l, p.unit++); break; } } };
  const tex = (w, h, o = {}) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); const lv = o.mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1; gl.texStorage2D(gl.TEXTURE_2D, lv, o.f || gl.RGBA8, w, h); const fl = o.near ? gl.NEAREST : gl.LINEAR; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : fl); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fl); const wr = o.wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr); return t; };
  const mips = ts => ts.forEach(t => { gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); });
  const target = (w, h, texs, depth) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); texs.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0); gl.drawBuffers(texs.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return { f, w, h, texs, depth, free(keep) { gl.deleteFramebuffer(f); if (!keep) texs.concat(depth || []).forEach(t => gl.deleteTexture(t)); } }; };
  const bind = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, t.w, t.h); };
  const empty = gl.createVertexArray(), full = () => { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  // a slow full-screen pass is drawn in strips, as tall as the GPU has shown it can manage in a frame
  function* strips(t, weight) { for (let a = 0; a < t.h;) { const n = Math.min(t.h - a, Math.max(4, Math.round(pace.px / (t.w * weight)))), y = a; a += n; yield () => { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y, t.w, n); full(); gl.disable(gl.SCISSOR_TEST); }; } }
  let noise, emb; const prepare = () => {
    noise = tex(256, 256, { mip: 1, wrap: 1 }); const t = target(256, 256, [noise]); bind(t); use("noise"); full(); t.free(true); mips([noise]);
    emb = tex(576, 192, { mip: 1 }); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, emblems()); mips([emb]);
  };
  const ND = 240, dustV = gl.createVertexArray(); { gl.bindVertexArray(dustV); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: ND * 4 }, r), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); }

  // film one set into four flat layers. A generator: each step is a small piece of GPU work
  let kept = null; // the last model, used again when the same set is filmed at a finer grain
  function* bake(kind, W, H, grain) {
    if (!warm) yield* warmUp(); if (isHall(kind) && !P.motes) yield* compile(later);
    q = grain;
    const asp = W / H, S = kept?.kind === kind && kept.asp === asp ? kept.S : buildSet(kind, asp); if (!S.mesh) { yield* S.build(); kept = { kind, asp, S }; } const t0 = performance.now(), fac = S.fac, hall = kind === "hall", px = Math.sqrt(W * H);
    const cap = Math.min(1, Math.sqrt((soft && !full4k ? 6e5 : hall ? 2.0e6 : 1.3e6) / (W * H * OVER * OVER))) * (hall ? 1 : .85) * q, w = Math.round(W * OVER * cap), h = Math.round(H * OVER * cap);
    const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, S.mesh.verts, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, S.mesh.index, gl.STATIC_DRAW);
    [[3, 0], [3, 12], [2, 24], [2, 32]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); });
    const VP = camera(S.cam, asp, OVER), flip = new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const win = { uWin: [S.hw, S.sill, S.spring, S.zB], uWin2: [S.rise, hall ? 9.6 : 7] };
    const geo = (t, vp, eye, clip, from, to) => { bind(t); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const p = use(S.own ? "geoH" : "geo"), T = S.table; set(p, { uVP: vp, uEye: eye, uClip: clip, uFac: S.fac, uSoot: 0, uEmb: emb, uMat: T ? [T.hw, T.near, T.far, T.lw] : [1, 1, 1, 1], uRing: T ? T.ring : [0, 1], ...win, ...S.lit }); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, to - from, gl.UNSIGNED_INT, from * 4); gl.disable(gl.DEPTH_TEST); };
    const gb = (a, b) => target(a, b, [tex(a, b, { near: 1 }), tex(a, b, { near: 1 })], tex(a, b, { near: 1, f: gl.DEPTH_COMPONENT24 }));
    const moon = [.10, .60, -1], ml = Math.hypot(...moon), fires = new Float32Array(NF * 4); S.fires.forEach((f, i) => fires.set(f.slice(0, 4), i * 4));
    const light = (g, vp, eye, main, tb, refl) => { const T = S.table; let fr = fires; if (tb) { fr = new Float32Array(NF * 4); T.fires.forEach((f, i) => fr.set(f, i * 4)); } const p = use(S.own ? "lightH" : "light"); set(p, { uA: g.texs[0], uN: g.texs[1], uD: g.depth, uR: refl || noise, uInv: inverse(vp), uVP: vp, uEye: eye, uFwd: [0, 0, -1], uMoon: moon.map(v => v / ml), uFire: fr, uCol: new Float32Array(S.colZ), uHall: [S.W, .52, S.zT, S.dais], uPour: tb ? [...T.pour, .0] : [0, 15, S.zT + 7, .975], uAxis: tb ? [0, 1, 0] : [0, .874, .486], uMain: +main, uND: S.nd, uTable: +!!tb, uSide: kind === "iron" ? 0 : 1, uPx: [1 / g.w, 1 / g.h], ...win, ...S.lit, ...(tb && S.own ? { uPour: [...T.pour, 0], uAxis: [0, 1, 0] } : {}) }); };
    const sc = hall ? 1 : .4, W1 = Math.round(w * sc), H1 = Math.round(h * sc);
    // what the polished floor mirrors
    const rw = W1 >> 1, rh = H1 >> 1, rg = gb(rw, rh), rt = target(rw, rh, [tex(rw, rh, { mip: 1 })]), eyeM = [S.cam.eye[0], -S.cam.eye[1], S.cam.eye[2]], VPm = mul(VP, flip);
    geo(rg, VPm, eyeM, .02, 0, S.nScene); yield; bind(rt); light(rg, VPm, eyeM, false); full(); mips(rt.texs); rg.free(); yield;
    const g = gb(W1, H1); geo(g, VP, S.cam.eye, -9, 0, S.nScene); yield;
    const lit = target(W1, H1, [tex(W1, H1), tex(W1, H1), tex(W1, H1)]);
    for (const draw of strips(lit, 1)) { bind(lit); light(g, VP, S.cam.eye, true, false, rt.texs[0]); draw(); yield; }
    rt.free();
    const outs = () => [0, 1, 2, 3].map(() => tex(w, h, { mip: 1 })), out = target(w, h, [0, 1, 2, 3].map(() => tex(w, h))), fin = target(w, h, outs());
    const paint = function* (l, a, behind) { for (const draw of strips(out, .5)) { bind(out); set(use("paint"), { t0: a, t1: l.texs[0], t2: l.texs[1], t3: l.texs[2], b0: behind?.[0] || noise, b1: behind?.[1] || noise, b2: behind?.[2] || noise, b3: behind?.[3] || noise, uPx: [1 / l.w, 1 / l.h], uR: clamp(px * q / 330, 1.1, 4) * (behind ? .55 : 1), uTable: +!!behind }); draw(); yield; } };
    if (hall) { yield* paint(lit, g.texs[0]); g.free(); lit.free(); }
    else { // the hall is out of focus; the table is sharp in front of it
      gl.bindTexture(gl.TEXTURE_2D, g.texs[0]); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      const mk = () => target(W1, H1, [0, 1, 2, 3].map(() => tex(W1, H1))), b1 = mk(), b2 = mk(), r = px * q * .4 / 640 * (S.own ? S.blur : fac < 0 ? 1.35 : fac < 3 ? 1 : .8); let src = [g.texs[0], ...lit.texs];
      for (const s of [1, .6]) { bind(b1); set(use("blur"), { t0: src[0], t1: src[1], t2: src[2], t3: src[3], uDir: [r * s / W1, 0], uK: 1 }); full(); bind(b2); set(use("blur"), { t0: b1.texs[0], t1: b1.texs[1], t2: b1.texs[2], t3: b1.texs[3], uDir: [0, r * s / H1], uK: s === 1 ? 1 : S.own ? .86 : .74 }); full(); src = b2.texs; if (s === 1) { yield; bind(b1); } }
      yield; g.free(); lit.free(); const tg = gb(w, h); geo(tg, VP, S.cam.eye, -9, S.nScene, S.mesh.ni); yield; const tl = target(w, h, [tex(w, h), tex(w, h), tex(w, h)]);
      for (const draw of strips(tl, .5)) { bind(tl); light(tg, VP, S.cam.eye, true, true); draw(); yield; }
      yield* paint(tl, tg.texs[0], b2.texs); tg.free(); tl.free(); b1.free(); b2.free();
    }
    for (const draw of strips(fin, .25)) { bind(fin); set(use("edge"), { t0: out.texs[0], t1: out.texs[1], t2: out.texs[2], t3: out.texs[3], uPx: [1 / w, 1 / h] }); draw(); yield; }
    let lamps = null, lampB; if (S.lamps?.length) { lamps = gl.createVertexArray(); lampB = gl.createBuffer(); gl.bindVertexArray(lamps); gl.bindBuffer(gl.ARRAY_BUFFER, lampB); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(S.lamps.flat()), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); }
    out.free(); mips(fin.texs); fin.free(true); gl.deleteBuffer(vb); gl.deleteBuffer(ib); gl.deleteVertexArray(vao);
    return { ...S, mesh: null, W, H, grain, took: performance.now() - t0, VP, tex: fin.texs, uFire: fires, lampV: lamps, free() { fin.texs.forEach(t => gl.deleteTexture(t)); if (lamps) { gl.deleteVertexArray(lamps); gl.deleteBuffer(lampB); } } };
  }

  // one finished set on screen with one mix of lights
  function show(S, L, t, cam, alpha, cw, ch) {
    const T = S.tex, hall = S.kind === "hall", asp = S.W / S.H, zoom = OVER * (cam.zoom ?? 1), base = { uCam: [cam.x, cam.y, zoom, t], uRf: S.nd / S.cam.eye[2], uND: S.nd, t2: T[2], t3: T[3], uNoise: noise };
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cw, ch); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST); alpha < 1 ? (gl.enable(gl.BLEND), gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)) : gl.disable(gl.BLEND);
    const f = i => L.fire.map(v => v * L.fl[i]);
    set(use("show"), { ...base, t0: T[0], t1: T[1], uCm: L.moon, uCv: L.pour, uFl: f(0), uFr: f(1), uFl2: f(2), uFr2: f(3), uExpo: L.expo, uVig: L.vig, uLod: L.lod * S.grain, uAlpha: alpha, uHaze: L.haze, uAsp: asp, uSway: +!!t, uSplit: S.nd / (S.cam.eye[2] - 1.5) }); full();
    gl.enable(gl.BLEND); gl.bindVertexArray(empty);
    const sx = 2 * 0 + 1 / (S.cam.tan * asp * OVER), sy = 1 / (S.cam.tan * OVER), a = alpha * Math.min(1, L.expo) * (hall ? 1 - L.lod * .16 : .8), mx = Math.max(...L.fire, .001), tint = L.fire.map((v, i) => v / mx / [1, .44, .147][i]).map(v => clamp(v, .25, 3)), p = use("flame"); set(p, base); set(p, { uVP: S.VP });
    if (L.flame > .02) S.fires.forEach((e, i) => { if (!e[4]) return; const fl = L.fl[i % 2 + (e[3] > 4 ? 0 : 2)], sz = L.flame * (.86 + .16 * fl); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const look = { uSeed: i * .173 + .05, uTint: tint, uLook: [1, hall ? L.lod * .35 : .8, 0, a * clamp(.55 + .5 * fl, 0, 1.3) * clamp(L.flame * 2.2, 0, 1)] };
      if (hall && e[2] > -4) { gl.blendFunc(gl.ONE, gl.ONE); set(p, { ...look, uRefl: 1, uPos: [e[0], -e[1] - .1, e[2], 0], uSize: [e[4] * 1.2 * sx, -e[5] * 1.7 * sz * sy, 0], uLook: [1, 1, 0, look.uLook[3] * .22] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
      set(p, { ...look, uRefl: 0, uPos: [e[0], e[1] - .12, e[2], 0], uSize: [e[4] * 1.55 * sx * (.75 + .25 * sz), e[5] * sz * sy, 0] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
    if (L.smoke > .01) { gl.blendFunc(gl.ONE, gl.ONE); S.fires.forEach((e, i) => { if (e[4]) set(p, { uRefl: 0, uSeed: i * .31, uTint: [.30, .38, .52], uLook: [1, 0, 1, a * .20 * L.smoke], uPos: [e[0], e[1] + .1, e[2], 0], uSize: [e[4] * 2.6 * sx, e[5] * 3.1 * sy, 0] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }); }
    gl.blendFunc(gl.ONE, gl.ONE); const d = use("dust"); set(d, { ...base, uVP: S.VP, uFire: S.uFire, uNF: S.own ? S.emb : S.fires.filter(f => f[4]).length, uPxs: ch / (S.cam.tan * 2), uAlpha: a, uTint: tint }); gl.bindVertexArray(dustV);
    const pts = (kind, amt, n, v = {}) => { if (amt > .01) { set(d, { uKind: kind, uAmt: amt, ...v }); gl.drawArrays(gl.POINTS, 0, n); } };
    pts(1, L.dust, ND, { uBox0: [...S.dust[0], 0], uBox1: [...S.dust[1], 0], uTint: L.pour }); if (!S.own || S.emb) pts(0, L.embers * .5, ND, { uTint: tint });
    if (S.box) { const b = { uBox0: [...S.box[0], 0], uBox1: [...S.box[1], 0] }; pts(2, L.spark, 130, b); pts(3, L.glint, 70, b); }
    if (S.own && (S.motes || S.lampV)) { const o = use("motes"), bx = S.motes || S.dust; set(o, { ...base, uVP: S.VP, uPxs: ch / (S.cam.tan * 2), uAlpha: a, uTint: L.fire, uCold: L.moon.map(v => v * .85), uWarm: S.warm, uBox0: [...bx[0], 0], uBox1: [...bx[1], 0] });
      const some = (kind, amt, n, v) => { if (amt > .01) { gl.bindVertexArray(v); set(o, { uKind: kind, uAmt: amt }); gl.drawArrays(gl.POINTS, 0, n); } }; if (S.lampV) some(0, L.lamps, S.lamps.length, S.lampV); if (S.motes) { some(1, L.snow, ND, dustV); some(2, L.flies, 34, dustV); } }
    gl.disable(gl.BLEND);
  }
  return { bake, show, soft, pace };
}

/* ---------- the same hall painted flat: on screen at once while the real one is lit, and for good where WebGL cannot run ---------- */
function flatRenderer(ctx) {
  let back = null, key = "";
  const rgb = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join()})`;
  const paint = (kind, w, h) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), asp = w / h, S = buildSet(kind, asp), VP = camera(S.cam, asp, 1), e = S.cam.eye, hall = kind === "hall", W = S.W, sc = z => VP[5] / (e[2] - z) * h / 2;
    const pr = (a, b, z) => { const d = Math.max(.35, e[2] - z); return [(VP[0] * a / d * .5 + .5) * w, (.5 - (VP[5] * (b - e[1]) / d - VP[9]) * .5) * h]; };
    const path = pts => { x.beginPath(); pts.forEach((p, i) => x[i ? "lineTo" : "moveTo"](...pr(...p))); x.closePath(); }, poly = (col, pts) => { x.fillStyle = col; path(pts); x.fill(); };
    const lin = (a, b, stops) => { const g = x.createLinearGradient(...a, ...b); stops.forEach(([t, q]) => g.addColorStop(t, q)); return g; };
    const glow = (a, b, z, R, col, k) => { const [u, v] = pr(a, b, z), q = R * sc(z), g = x.createRadialGradient(u, v, 0, u, v, q); g.addColorStop(0, `rgba(${col},${k})`); g.addColorStop(.35, `rgba(${col},${k * .42})`); g.addColorStop(1, `rgba(${col},0)`); x.globalCompositeOperation = "lighter"; x.fillStyle = g; x.fillRect(u - q, v - q, q * 2, q * 2); x.globalCompositeOperation = "source-over"; };
    const zs = [-15, -10, -6, -2, 2, 6, 10, e[2] - .4], cool = { iron: "150,60,14", gold: "40,120,84", stone: "96,74,190", regent: "44,40,38" }[kind] || "74,112,196";
    x.fillStyle = "#0b0a10"; x.fillRect(0, 0, w, h); let own = null; if (S.own) { own = flatHall(S, S.cam.tan, asp, S.cam.hor); x.imageSmoothingQuality = "high"; x.drawImage(own.c, 0, 0, w, h * own.part); } else {
    // window, then vault and walls bay by bay from the far end
    const win = arch(S.hw, S.spring, S.rise).map(p => [p[0], p[1], S.zB]); poly("#1b1a26", [[-W, 0, S.zB], [W, 0, S.zB], [W, 14, S.zB], [-W, 14, S.zB]]); poly(lin(pr(0, S.spring + S.rise, S.zB), pr(0, S.sill, S.zB), [[0, "#a9c4f2"], [.35, "#6f8fd0"], [1, "#2b3c6c"]]), [[-S.hw, S.sill, S.zB], ...win, [S.hw, S.sill, S.zB]]);
    x.strokeStyle = "#10121c"; x.lineWidth = Math.max(1, sc(S.zB) * .12); for (const u of [-1 / 3, 1 / 3]) { x.beginPath(); x.moveTo(...pr(S.hw * u, S.sill, S.zB)); x.lineTo(...pr(S.hw * u, S.spring + S.rise * .7, S.zB)); x.stroke(); }
    const V = arch(W - .3, S.H, S.vr, 7), order = [[0, 1, 2, 0], [2, 0, 1, 2]], cols = ["#7a3a1a", "#4b2d7c", "#1d5a3a"];
    for (let i = 0; i < zs.length - 1; i++) {
      const z0 = zs[i], z1 = zs[i + 1], k = 1 - i / 8;
      for (let j = 0; j < V.length - 1; j++) { const s = .55 + .45 * Math.abs(j / (V.length - 2) * 2 - 1); poly(rgb([46, 41, 54], k * s), [[V[j][0], V[j][1], z0], [V[j + 1][0], V[j + 1][1], z0], [V[j + 1][0], V[j + 1][1], z1], [V[j][0], V[j][1], z1]]); }
      for (const m of [-1, 1]) { poly(rgb([44, 38, 44], k), [[m * W, 4.7, z0], [m * W, S.H, z0], [m * W, S.H, z1], [m * W, 4.7, z1]]); poly(rgb([26, 24, 36], k), [[m * W, 0, z0], [m * W, 4.7, z0], [m * W, 4.7, z1], [m * W, 0, z1]]); }
      if (i < 1) continue; x.strokeStyle = rgb([70, 60, 62], k); x.lineWidth = sc(z0) * .3; x.beginPath(); V.forEach((p, j) => x[j ? "lineTo" : "moveTo"](...pr(p[0], p[1], z0))); x.stroke();
    }
    // floor, moonlight on it, the round dais, the carpet
    poly(lin(pr(0, 0, S.zB), [0, h], [[0, "#3a3540"], [.5, "#241f24"], [1, "#0f0c0e"]]), [[-30, 0, S.zB], [30, 0, S.zB], [30, 0, e[2] - .5], [-30, 0, e[2] - .5]]);
    x.strokeStyle = "rgba(0,0,0,.35)"; x.lineWidth = Math.max(1, w / 500); for (let z = 3; z < e[2] - 1; z += 1.05) { x.beginPath(); x.moveTo(...pr(-9, 0, z)); x.lineTo(...pr(9, 0, z)); x.stroke(); }
    const disc = (R, y) => { const [cx, cy] = pr(0, y, 0), rx = pr(R, y, 0)[0] - cx, f = pr(0, y, Math.min(R, e[2] - 2))[1] - cy; x.beginPath(); x.ellipse(cx, cy, rx * 1.03, Math.max(1, f), 0, 0, 7); };
    for (let i = 0; i < 4; i++) { const R = 2.55 + (3 - i) * .46; x.fillStyle = "#1c181d"; for (const f of [0, .5, 1]) { disc(R, (i + f * .9) * S.dais / 4); x.fill(); } x.fillStyle = rgb([92, 78, 76], .7 + i * .1); disc(R, (i + 1) * S.dais / 4); x.fill(); }
    poly(lin(pr(0, 0, 4), [0, h], [[0, "#64151a"], [1, "#22090d"]]), [[-.74, 0, 3.9], [.74, 0, 3.9], [.74, 0, e[2] - .5], [-.74, 0, e[2] - .5]]); for (let i = 0; i < 4; i++) { const z = 2.55 + (3 - i) * .46, y = (i + 1) * S.dais / 4; poly("#7c1a1d", [[-.74, y, z], [.74, y, z], [.74, y, z - .5], [-.74, y, z - .5]]); poly("#2a0a0d", [[-.74, y, z], [.74, y, z], [.74, y - .26, z], [-.74, y - .26, z]]); }
    // columns and banners
    for (const z of [-10, -6, -2, 2, 6]) for (const m of [-1, 1]) {
      const k = clamp(1.05 - (z + 10) / 26), a = m * (W - .55), b = m * (W + .55), warm = kind === "stone" ? [122, 100, 112] : [142, 104, 70]; x.fillStyle = lin(pr(a, 0, z), pr(b, 0, z), [[0, rgb(warm, k * .62)], [.35, rgb(warm, k * .5)], [1, rgb([26, 22, 30], k)]]); path([[a, 0, z], [a, S.H, z], [b, S.H, z], [b, 0, z]]); x.fill(); poly(rgb(warm, k * .55), [[m * (W - .8), 4.55, z], [m * (W - .8), 4.85, z], [m * (W + .8), 4.85, z], [m * (W + .8), 4.55, z]]); poly(rgb(warm, k * .4), [[m * (W - .78), 0, z], [m * (W - .7), .6, z], [m * (W + .7), .6, z], [m * (W + .78), 0, z]]);
      if (z < 6) { const f = S.fac >= 0 && S.fac < 3 ? S.fac : order[(m + 1) / 2][[-2, 2, -6, -10].indexOf(z)], u = m * (W - .62), v = m * (W - .62 - mix(1.05, 1.35, clamp((asp - .5) / 1.1))), y = 6.95 - mix(3.05, 3.4, clamp((asp - .5) / 1.1)); poly(lin(pr(0, 6.95, z), pr(0, y, z), [[0, "#0d0a12"], [.25, cols[f]], [1, cols[f]]]), [[u, 6.95, z], [v, 6.95, z], [v, y, z], [(u + v) / 2, y + .45, z], [u, y, z]]); }
    }
    glow(0, 7.5, S.zB, 11, cool, .5); glow(-1.6, 3, -3, 5, cool, .34);
    if (hall) { x.globalCompositeOperation = "lighter"; x.fillStyle = lin(pr(-.6, 7, -8), pr(-3.4, 0, 2), [[0, `rgba(${cool},.30)`], [1, `rgba(${cool},.04)`]]); path([[-1.1, 8, -3], [-.9, 5, -.6], [-1.1, 1, -.6], [-1.9, 0, 4], [-4.6, 0, 3]]); x.fill(); x.globalCompositeOperation = "source-over"; }
    // braziers, torches, throne
    const D = S.dais; for (const f of S.fires) { if (!f[4]) continue; const [a, b, z] = f, big = f[3] > 4; x.fillStyle = "#17110f"; if (big) { path([[a - .46, b - .22, z], [a + .46, b - .22, z], [a + .2, b - .56, z], [a - .2, b - .56, z]]); x.fill(); x.strokeStyle = "#17110f"; x.lineWidth = sc(z) * .06; for (const q of [-.36, 0, .36]) { x.beginPath(); x.moveTo(...pr(a + q * .4, b - .5, z)); x.lineTo(...pr(a + q, D, z)); x.stroke(); } } else { path([[a - .15, b - .2, z], [a + .15, b - .2, z], [a + .04, b - .95, z], [a - .04, b - .95, z]]); x.fill(); } }
    const Y = D, gold = lin(pr(-1, 0, -.5), pr(1, 0, -.5), [[0, "#c98d35"], [.2, "#7a4e1c"], [.5, "#5a3816"], [.8, "#7a4e1c"], [1, "#c98d35"]]), z = -.55;
    poly("#20140f", [[-1.02, Y, z], [-1.02, Y + 3.95, z], [-.8, Y + 3.55, z], [-.66, Y + 4.12, z], [-.5, Y + 3.72, z], [-.34, Y + 4.62, z], [-.17, Y + 4.06, z], [0, Y + 5.22, z], [.17, Y + 4.06, z], [.34, Y + 4.62, z], [.5, Y + 3.72, z], [.66, Y + 4.12, z], [.8, Y + 3.55, z], [1.02, Y + 3.95, z], [1.02, Y, z]]);
    x.strokeStyle = gold; x.lineJoin = "round"; x.lineWidth = Math.max(1, sc(z) * .07); path([[-.8, Y + 3.5, z], [-.66, Y + 4.12, z], [-.5, Y + 3.72, z], [-.34, Y + 4.62, z], [-.17, Y + 4.06, z], [0, Y + 5.22, z], [.17, Y + 4.06, z], [.34, Y + 4.62, z], [.5, Y + 3.72, z], [.66, Y + 4.12, z], [.8, Y + 3.5, z]]); x.stroke();
    x.fillStyle = gold; for (const m of [-1, 1]) { path([[m * .80, Y, z], [m * .80, Y + 4, z], [m * 1.0, Y + 4, z], [m * 1.0, Y, z]]); x.fill(); path([[m * .82, Y + 4, z], [m * .9, Y + 5.1, z], [m * .98, Y + 4, z]]); x.fill(); path([[m * .70, Y, .8], [m * .70, Y + 1.4, .8], [m * 1.04, Y + 1.4, .8], [m * 1.04, Y, .8]]); x.fill(); } for (const [a, b] of [[-.66, 4.2], [-.34, 4.7], [0, 5.3], [.34, 4.7], [.66, 4.2]]) { x.beginPath(); x.arc(...pr(a, Y + b, z), sc(z) * .1, 0, 7); x.fill(); }
    path([[-.6, Y + .8, z], ...arch(.6, Y + 2.62, .76).map(p => [p[0], p[1], z]), [.6, Y + .8, z]]); x.fillStyle = "#5c1218"; x.fill(); x.stroke(); poly("#1b110d", [[-.76, Y, .7], [-.76, Y + .74, .7], [.76, Y + .74, .7], [.76, Y, .7]]); poly("#7a181d", [[-.74, Y + .72, .7], [-.74, Y + .95, .7], [.74, Y + .95, .7], [.74, Y + .72, .7]]); poly("#1b110d", [[-1.2, Y, 1], [-1.2, Y + .2, 1], [1.2, Y + .2, 1], [1.2, Y, 1]]);
    }
    if (!hall) { // out of focus behind the war table
      const T = S.table; if (!own) { const sm = document.createElement("canvas"); sm.width = Math.max(8, w >> 4); sm.height = Math.max(8, h >> 4); const y = sm.getContext("2d"); y.imageSmoothingQuality = "high"; y.drawImage(c, 0, 0, sm.width, sm.height); x.imageSmoothingQuality = "high"; x.drawImage(sm, 0, 0, w, h); x.fillStyle = "rgba(6,4,6,.35)"; x.fillRect(0, 0, w, h); }
      const n = e[2] - .36, lea = own?.cover || { iron: ["#4a2010", "#1c0e0b"], stone: ["#33244a", "#17101f"], gold: ["#1b3a25", "#0c1610"], regent: ["#241f1a", "#110f0e"] }[kind] || ["#3a2015", "#17100f"], ty = pr(0, T.y, T.far)[1], wood = own?.wood || { stone: "#4a2c20" }[kind] || "#5c3216"; poly(lin([0, ty], [0, h], [[0, wood], [.5, "#1a0f0a"], [1, "#0d0807"]]), [[-T.hw * 9, T.y, T.far - .24], [T.hw * 9, T.y, T.far - .24], [T.hw * 9, T.y, n], [-T.hw * 9, T.y, n]]); poly(lin([0, ty], [0, h], [[0, lea[0]], [.4, lea[1]], [1, "#0e0a0b"]]), [[-T.lw, T.y, T.far], [T.lw, T.y, T.far], [T.lw, T.y, n], [-T.lw, T.y, n]]);
    }
    const [u, v] = [w / 2, h * .48], g = x.createRadialGradient(u, v, Math.min(w, h) * .35, u, v, Math.hypot(w, h) * .62); g.addColorStop(0, "rgba(4,2,8,0)"); g.addColorStop(1, "rgba(4,2,8,.8)"); x.fillStyle = g; x.fillRect(0, 0, w, h);
    return { c, hall, own: !!own, fires: S.fires.filter(f => f[4]).map(f => [...pr(f[0], f[1] + (own ? f[5] * .3 : .22), f[2]), sc(f[2]) * (own ? f[5] * .8 : f[3] > 4 ? 1.45 : .9)]) };
  };
  return {
    show(set, L, t, w, h) {
      const k = [set, w, h].join(); if (k !== key) { key = k; back = paint(set, w, h); } const x = ctx, amb = back.own ? 1 : clamp(L.expo * (.34 + .48 * Math.min(1, L.fire[0]))); x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; x.drawImage(back.c, 0, 0);
      x.fillStyle = `rgba(3,3,9,${1 - amb})`; x.fillRect(0, 0, w, h); x.globalCompositeOperation = "lighter"; const mx = Math.max(...L.fire, .9), col = L.fire.map(v => Math.round(255 * Math.sqrt(v / mx))).join(), dim = L.expo * clamp(L.fire[0] * 1.2);
      if (dim > .03) back.fires.forEach(([a, b, r], i) => {
        const f = L.fl[i % 4] * dim, R = r * 3.1 * (.9 + .1 * f), g = x.createRadialGradient(a, b, 0, a, b, R); g.addColorStop(0, `rgba(${col},${clamp(.27 * f)})`); g.addColorStop(.3, `rgba(${col},${clamp(.11 * f)})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(a - R, b - R, R * 2, R * 2);
        const H = r * .5 * (.85 + .2 * f) * Math.max(.4, L.flame); if (!back.hall) { const g = x.createRadialGradient(a, b - H * .4, 0, a, b - H * .4, H * .8); g.addColorStop(0, `rgba(255,196,104,${clamp(.85 * dim)})`); g.addColorStop(1, "rgba(255,120,30,0)"); x.fillStyle = g; x.fillRect(a - H, b - H * 1.4, H * 2, H * 2); return; } for (const [n, q, al] of [[1, "255,96,16", .5], [.7, "255,150,40", .55], [.4, "255,215,140", .6]]) { const sway = Math.sin(t * 5 + i * 2 + n) * .1 * r * n, l = r * .2 * n; x.fillStyle = `rgba(${q},${clamp(al * dim)})`; x.beginPath(); x.moveTo(a - l, b); x.quadraticCurveTo(a - l * 1.1, b - H * n * .5, a + sway, b - H * n * 1.25); x.quadraticCurveTo(a + l * 1.1, b - H * n * .5, a + l, b); x.quadraticCurveTo(a, b + l * .8, a - l, b); x.fill(); }
      });
      if (L.pour[0] > 1 && back.hall) { const g = x.createRadialGradient(w / 2, h * .36, 0, w / 2, h * .36, h * .5); g.addColorStop(0, "rgba(255,196,104,.42)"); g.addColorStop(1, "rgba(255,196,104,0)"); x.fillStyle = g; x.fillRect(0, 0, w, h); }
      x.fillStyle = "#ffab52"; const d = Math.max(1, h / 420); for (let i = 0; i < 26 * L.embers; i++) { const s = i * .618 % 1, k = (t / (5 + s * 4) + s * 7) % 1; x.globalAlpha = (1 - k) * .6; x.fillRect(w * (.5 + (s - .5) * .8 + .03 * Math.sin(t + i)), h * (back.hall ? .55 - k * .45 : .24 - k * .22), d, d); } if (L.snow || L.flies) for (let i = 0; i < (L.snow ? 90 * L.snow : 24 * L.flies); i++) { const s = i * .618 % 1, v = i * .377 % 1, a = L.snow ? [(s + t * .01 * (1 + v) + .01 * Math.sin(t + i)) % 1, (v + t * .03 * (.6 + s)) % 1 * .28] : [s + .02 * Math.sin(t * .4 + i), .12 + v * .15 + .01 * Math.sin(t * .6 + i * 2)]; x.fillStyle = L.snow ? "#a8c4f0" : "#b8f04a"; x.globalAlpha = L.snow ? .25 + .4 * v : Math.max(0, Math.sin(t * .8 + i * 2)) * .6; x.fillRect(w * a[0], h * a[1], d * 1.3, d * 1.3); } x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    },
  };
}

/* ---------- the scene ---------- */
const PULSE = { // kept gentle: a swell of light, never a flash of the whole screen
  strike: { c: [1.35, .17, .06], ms: 900, k: .65, pour: 0 }, shield: { c: [.20, .46, 1.35], ms: 1000, k: .5, pour: 0, moon: .5 },
  gold: { c: [1.35, .74, .19], ms: 1100, k: .5, pour: .35 }, throne: { c: [1.5, .78, .24], ms: 2600, k: 1, pour: 1.3, moon: .4 },
};
const lerpMood = (a, b, k) => { const o = {}; for (const q in BASE) o[q] = Array.isArray(a[q]) ? a[q].map((v, i) => mix(v, b[q][i], k)) : mix(a[q], b[q], k); return o; };

export function createScene(canvas, app, { quality } = {}) {
  try { if (/[?&]scene=full\b/.test(location.search)) quality ??= 1; } catch (e) {} // full detail on a software renderer, for screenshots
  let gl = null, R = null, dead = false, paused = false, raf = 0, last = 0, clock = 7.3, W = 1, H = 1, res = 1, spent = 0, lost = 0;
  let mood = "title", pulses = [], cam = { x: 0, y: 0 }, aim = { x: 0, y: 0 };
  let sets = new Map(), job = null, cur = null, old = null, fine = quality ?? 1; // cur/old: { name, set, from, t0 }; fine: how detailed this device can afford the hall
  const COARSE = .36, reduced = () => { try { return !!app?.reduced?.(); } catch (e) { return false; } };
  // the painted hall sits on its own canvas over the other one: there from the first moment, gone once the lit hall is ready
  const board = document.createElement("canvas"), pen = board.getContext("2d"), flat = pen && flatRenderer(pen); let flatOn = !!flat, flatOnly = false, face = { name: mood, t0: -1e9 }, flatAt = -1e9;
  board.setAttribute("aria-hidden", "true"); board.style.cssText = "position:fixed;inset:0;width:100%;height:100%;display:block;z-index:0;pointer-events:none;transition:opacity .7s"; canvas.after?.(board);
  const flatShow = on => { if (!flat || flatOn === on) return; flatOn = on; board.style.visibility = "visible"; board.style.opacity = on ? 1 : 0; flatAt = -1e9; if (!on) setTimeout(() => { if (!flatOn) { board.style.visibility = "hidden"; board.width = board.height = 1; } }, 750); };
  const flatDraw = (now, still) => {
    if (now - flatAt < (flatOnly ? 30 : 90) && face.name === mood) return; flatAt = now; if (face.name !== mood) face = { name: mood, t0: now, from: lerpMood(face.from || MOODS[face.name], MOODS[face.name], clamp((now - face.t0) / FADE)) };
    const k = flatOnly ? Math.min(devicePixelRatio || 1, 1.25) : .4, w = Math.max(8, Math.round((canvas.clientWidth || innerWidth) * k)), h = Math.max(8, Math.round((canvas.clientHeight || innerHeight) * k)); if (board.width !== w || board.height !== h) { board.width = w; board.height = h; }
    flat.show(MOODS[mood].set, mixNow(still ? { name: mood } : face, still ? 0 : clock, now), still ? 0 : clock, w, h);
  };
  const giveUp = why => { if (flatOnly) return; if (why) console.warn("scene: using the painted hall,", why); flatOnly = true; R = null; job = null; cur = old = null; sets.clear(); flatShow(true); };
  const start = () => {
    try { gl ||= canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" }); R = gl && !gl.isContextLost() ? glRenderer(gl, quality) : null; size(); if (!gl) giveUp(); } catch (e) { giveUp(e.message); }
  };
  const bd = () => { const d = devicePixelRatio || 1; return R?.soft && quality == null ? Math.min(d, 1) : Math.min(d, innerWidth < 700 || innerHeight < 500 ? 1.8 : 1.5); };
  const size = () => {
    const w = canvas.clientWidth || innerWidth || 1, h = canvas.clientHeight || innerHeight || 1, d = Math.min(bd() * res, Math.sqrt((R?.soft && quality == null ? 6e5 : 2.6e6) / (w * h)));
    const cw = Math.max(2, Math.round(w * d)), ch = Math.max(2, Math.round(h * d)); if (R && (canvas.width !== cw || canvas.height !== ch)) { canvas.width = cw; canvas.height = ch; } if (Math.abs(W / H - w / h) > .004 || Math.abs(w - W) > W * .12) { W = w; H = h; }
  };
  const usable = k => { const s = sets.get(k); return s && s.cw === W && s.ch === H ? s : null; };
  // carry on filming a set, never more than a few milliseconds of script or one strip of GPU work at a time
  function work(k, grain) {
    if (!job || job.k !== k || job.W !== W || job.H !== H || job.grain !== grain) job = { k, W, H, grain, it: R.bake(k, Math.round(W * bd()), Math.round(H * bd()), grain) };
    const now = performance.now(), P = R.pace;
    if (job.sync) { if (gl.getSyncParameter(job.sync, gl.SYNC_STATUS) !== gl.SIGNALED) return; const dt = now - job.at; gl.deleteSync(job.sync); job.sync = null; P.px = clamp(P.px * (dt < 24 ? 1.7 : dt > 60 ? .6 : 1), 5e3, cur ? 1.6e5 : 6e5); }
    for (;;) {
      const r = job.it.next();
      if (r.done) {
        const s = Object.assign(r.value, { cw: W, ch: H }), was = sets.get(k); job = null; sets.delete(k); sets.set(k, s);
        if (was) { if (cur?.set === was) { old = { ...cur }; cur = { name: cur.name, set: s, t0: now }; } else if (old?.set !== was) was.free(); } // sharpen by cross-fade
        if (grain < fine && quality == null) fine = clamp(grain * Math.sqrt(4500 / s.took), .6, 1);
        for (const [n, v] of sets) if (sets.size > 3 && v !== s && v !== cur?.set && v !== old?.set) { v.free(); sets.delete(n); } return;
      }
      if (r.value === 1) { if (performance.now() - now > 5) return; continue; } if (r.value === 2) return;
      job.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); job.at = performance.now(); gl.flush(); return;
    }
  }
  const flick = (t, s) => .86 + .16 * Math.sin(t * 7.1 + s * 5) * Math.sin(t * 3.3 + s * 11) + .10 * Math.sin(t * 13.7 + s * 3) + .08 * Math.sin(t * 23.3 + s * 17) * Math.sin(t * 1.7 + s);
  // rises fast, dies slowly; struck again while still lit, it climbs from where it is instead of blinking
  const swell = (p, now) => { const k = clamp((now - p.t0) / p.ms); return k < .14 ? mix(p.low, 1, Math.sin(k / .14 * Math.PI / 2)) : (1 - (k - .14) / .86) ** 2; };
  function mixNow(name, t, now) { // the mood's lights at this moment, with flicker and any pulse
    const L = lerpMood(name.from || MOODS[name.name], MOODS[name.name], name.from ? clamp((now - name.t0) / FADE) : 1); L.fl = [0, 1, 2, 3].map(i => t ? mix(.95, flick(t, i), L.gust) : .95);
    for (const p of pulses) { const e = swell(p, now), P = PULSE[p.kind], m = Math.min(.85, e * 1.3); L.fire = L.fire.map((v, i) => mix(v, P.c[i] * mix(.7, 1, Math.min(1, L.expo)), m)); L.fl = L.fl.map(v => v * (1 + P.k * e)); L.pour = L.pour.map((v, i) => v + P.c[i] * P.pour * e * .8); if (P.moon) L.moon = L.moon.map((v, i) => v * (1 + P.moon * e) + P.c[i] * .08 * e); L.flame = Math.max(L.flame, .35 * e) * (1 + .4 * e * P.k); L.embers *= 1 + 1.5 * e; }
    return L;
  }
  function draw(now, still) {
    const t = still ? 0 : clock; pulses = pulses.filter(p => now - p.t0 < p.ms); if (!cur?.set) return;
    const c = still ? { x: 0, y: 0 } : { x: cam.x, y: cam.y, zoom: 1 + .006 * Math.sin(t * .11) }, fade = still ? 1 : clamp((now - cur.t0) / FADE), sm = fade * fade * (3 - 2 * fade);
    if (old && fade < 1) R.show(old.set, mixNow(old, t, now), t, c, 1, canvas.width, canvas.height); else if (old) { if (![...sets.values()].includes(old.set)) old.set.free(); old = null; }
    R.show(cur.set, mixNow(cur, t, now), t, c, old ? sm : 1, canvas.width, canvas.height); if (flatOn) flatShow(false);
  }
  const goTo = (now, s) => { // the set for `mood` is ready: begin the change
    if (cur && cur.set === s) { const k = cur.from ? clamp((now - cur.t0) / FADE) : 1; cur = { name: mood, set: s, from: lerpMood(cur.from || MOODS[cur.name], MOODS[cur.name], k), t0: now }; }
    else { old = cur ? { ...cur } : null; cur = { name: mood, set: s, t0: old ? now : now - FADE }; }
  };
  let slow = 0, seen = 0, prev = 0;
  function frame(now) {
    raf = 0; if (dead || paused || document.hidden) return;
    try {
      const still = reduced(), k = MOODS[mood].set, have = R && usable(k), gone = gl?.isContextLost();
      if (still) { // one picture, then rest until something changes
        if (R && !gone) { if (!have || have.grain < fine) { work(k, have ? fine : Math.min(COARSE, fine)); next(); } if (usable(k)) { goTo(now, usable(k)); draw(now, true); } }
        if (flatOn) { pulses = []; flatDraw(now, true); } return;
      }
      next(); const busy = old || cur?.from && now - cur.t0 < FADE || pulses.length, gap = 1000 / (cur && !busy ? MOODS[cur.name].fps : 60), light = R?.soft && quality == null;
      if (R && !gone) {
        if (!have) work(k, cur ? fine : Math.min(COARSE, fine)); else if (cur?.name !== mood || !cur.set) { if (!old) goTo(now, have); } else if (cur.set !== have) goTo(now, have);
        else if (!busy) { if (have.grain < fine) work(k, fine); else if (!light && k === "hall" && now - cur.t0 > 2500 && !usable("table")) work("table", fine); else job = null; } // the war table is made ready early, so the first battle opens without a wait
        if (!cur) { spent += Math.min(100, now - prev); if (spent > 40000) giveUp("WebGL is too slow here"); }
      }
      if (now - last >= (light ? 95 : gap - 6)) {
        const dt = Math.min(.1, (now - last) / 1000); last = now; clock += dt; cam.x += (aim.x + .010 * Math.sin(clock * .23) - cam.x) * Math.min(1, dt * 2.5); cam.y += (aim.y + .005 * Math.sin(clock * .17) - cam.y) * Math.min(1, dt * 2.5);
        if (flatOn) { if (!cur) pulses = pulses.filter(p => now - p.t0 < p.ms); flatDraw(now, false); } if (R && !gone) draw(now, false);
        // a phone that cannot keep up gets a slightly softer picture
        if (cur && !busy && !job && MOODS[mood].fps === 60 && !R?.soft && quality == null) { const d = now - prev; if (d < 200) { seen++; slow += d > 24; } if (seen > 90) { if (slow > 45 && res > .6) { res *= .8; size(); } seen = slow = 0; } }
      } prev = now;
    } catch (e) { if (gl?.isContextLost()) return; if (flat && !flatOnly) giveUp(e.message); else { dead = true; console.warn("scene stopped", e); } }
  }
  const next = () => { if (!raf && !dead && !paused && !document.hidden) raf = requestAnimationFrame(frame); };
  try { if (flat) flatDraw(performance.now(), reduced()); } catch (e) { console.warn("scene", e); }
  requestAnimationFrame(() => setTimeout(() => { start(); next(); }, 0)); next(); // let that first picture reach the screen before WebGL is woken
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); R = null; job = null; cur = old = null; sets = new Map(); flatShow(true); if (++lost > 3) giveUp("the graphics context keeps being lost"); next(); });
  canvas.addEventListener("webglcontextrestored", () => { if (!flatOnly) { spent = 0; start(); next(); } });
  let rs = 0; const resized = () => { clearTimeout(rs); rs = setTimeout(() => { size(); flatAt = -1e9; next(); }, 120); }; addEventListener("resize", resized); addEventListener("orientationchange", resized);
  addEventListener("pointermove", e => { if (e.pointerType === "touch" && !e.isPrimary) return; aim.x = (e.clientX / innerWidth - .5) * .045; aim.y = (.5 - e.clientY / innerHeight) * .02; }, { passive: true });
  document.addEventListener("visibilitychange", () => { last = performance.now(); next(); });
  try { app?.settings?.on?.(() => next()); matchMedia("(prefers-reduced-motion:reduce)").addEventListener?.("change", next); } catch (e) {}
  next();
  return {
    set(name) { if (!MOODS[name]) name = "quiet"; mood = name; next(); },
    pulse(kind) { if (!PULSE[kind] || reduced() || paused || document.hidden) return; const now = performance.now(), was = pulses.find(p => p.kind === kind); pulses = pulses.filter(p => p !== was).slice(-2); pulses.push({ kind, t0: now, ms: PULSE[kind].ms, low: was ? swell(was, now) : 0 }); next(); },
    pause(on) { paused = !!on; if (paused) { cancelAnimationFrame(raf); raf = 0; } else { last = performance.now(); next(); } },
    // for tests: ready is true once the full picture of the current mood is on screen
    get mood() { return flatOnly ? face.name : cur?.name; }, get kind() { return flatOnly ? "2d" : R ? "webgl2" : "none"; },
    get ready() { return flatOnly ? face.name === mood : !!cur && cur.name === mood && !old && cur.set.grain >= fine && usable(MOODS[mood].set) === cur.set; }, get detail() { return cur?.set?.grain ?? 0; },
  };
}
