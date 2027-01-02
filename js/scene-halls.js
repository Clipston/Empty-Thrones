// The six halls of the later parts: quay, gallery, snow, fair, below, feast. js/scene.js films them with the same camera, over the same war table,
// with the same brushes as the old ones; here is only what is their own: how each is lit, what it is made of (GLSL), and what stands in it.
// None of this is compiled or modelled before one of them is first asked for.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;

/* ---------- how they are lit: the same fields as MOODS in scene.js, and lamps, snow, flies: amounts · gust: how much the fires flicker ---------- */
export const HALL_MOODS = {
  quay: { set: "quay", fps: 30, moon: [.34, .44, .80], fire: [1.0, .47, .13], pour: [.10, .11, .15], embers: 0, dust: .25, lamps: 1, gust: .5 },
  gallery: { set: "gallery", fps: 30, moon: [.26, .25, .50], fire: [.20, .15, .34], pour: [.98, .94, 1.34], embers: 0, dust: 1.1, gust: .25 },
  snow: { set: "snow", fps: 30, moon: [.30, .50, .92], fire: [1.0, .40, .10], pour: [.05, .07, .11], embers: .25, dust: 0, snow: 1, lamps: 1 },
  fair: { set: "fair", fps: 30, moon: [.34, .44, .52], fire: [1.0, .46, .13], pour: [.10, .08, .05], embers: 1, dust: .2, lamps: 1, flies: 1 },
  below: { set: "below", fps: 30, moon: [.17, .125, .085], fire: [1.0, .47, .12], pour: [.42, .68, .78], embers: .3, dust: 1.6 },
  feast: { set: "feast", fps: 30, moon: [1.12, .52, .205], fire: [.72, .44, .20], pour: [.15, .20, .36], expo: .74, embers: 0, dust: 1.2, gust: .4 },
};
const INDEX = { quay: 4, gallery: 5, snow: 6, fair: 7, below: 8, feast: 9 }; // `fac`: which cover lies on the table

/* ---------- what they are made of, added to the materials of scene.js ---------- */
const N = { sky: 16, water: 17, snow: 18, canvas: 19, cloth: 20, silver: 21, clay: 22, lamp: 23, house: 24, rope: 25, root: 26, brick: 27, grass: 28, panel: 29, marble: 30, gate: 31, log: 32, fir: 33 }, GLASS = 9;
// the table: the cover under the cards (dark and quiet, each in its hall's own colour), its worn mark, the wood at the sides
export const COVER = "uFac<4.5?vec3(.026,.060,.072):uFac<5.5?vec3(.064,.058,.088):uFac<6.5?vec3(.034,.050,.082):uFac<7.5?vec3(.040,.066,.034):uFac<8.5?vec3(.074,.050,.032):vec3(.060,.046,.062)";
export const WOOD = "(uFac<4.5?vec3(.62,.72,.80):uFac<5.5?vec3(.50,.42,.56):uFac<6.5?vec3(1.05,1.0,.98):uFac<7.5?vec3(1.05,.92,.72):uFac<8.5?vec3(.80,.74,.66):vec3(.9,.86,.84))";
export const MATTER = `
  else if(m==${N.sky}){ // painted in slopes as seen from the eye: p.x to the side, p.y above the horizon
    float s=p.y,a=p.x,cl=fbm(vec2(a*3.2+k*9.,s*15.)),c2=fbm(vec2(a*9.+4.,s*40.+k));
    if(k<.5){ // the harbour at dusk: the last red low down, a far shore
      c=mix(vec3(1.,.40,.16),vec3(.92,.45,.34),smoothstep(.0,.045,s));c=mix(c,vec3(.62,.44,.62),smoothstep(.03,.10,s));c=mix(c,vec3(.42,.55,.95),smoothstep(.08,.20,s));
      g=mix(.50,.085,smoothstep(.0,.20,s))*(.72+.5*cl);float bar=smoothstep(.46,.66,cl)*smoothstep(.015,.05,s);g*=1.-.55*bar;c=mix(c,c*vec3(1.1,.72,.72),bar*.6);
      float shore=.012+.020*fbm(vec2(a*4.,2.))+.010*step(.55,h1(floor(a*46.)))*h1(floor(a*46.)+3.);float d=smoothstep(.003,-.002,s-shore);g=mix(g,.05,d);c=mix(c,vec3(.50,.52,.9),d);
    }else if(k<1.5){ // a winter night over the mountains
      float r1=.045+.030*fbm(vec2(a*9.,3.))+.17*(.45*abs(fract(a*1.35+.18)*2.-1.)+.35*abs(fract(a*3.1+.4)*2.-1.)+.20*abs(fract(a*7.3)*2.-1.)),r2=.006+.085*pow(fbm(vec2(a*3.3+2.,8.)),1.25)+.018*vn(vec2(a*15.,2.));
      float e=.012,sl=(fbm(vec2(a*16.+s*26.,s*13.))-.46)*2.2;
      c=mix(vec3(.62,.80,1.),vec3(.26,.42,.92),smoothstep(.02,.24,s));g=mix(.30,.10,smoothstep(.0,.25,s))*(.8+.4*cl)+.16*exp(-dot(vec2(a-.20,(s-.17)*1.3),vec2(a-.20,(s-.17)*1.3))*26.);
      float d1=smoothstep(.004,-.003,s-r1);float face=smoothstep(.1,.75,.42+sl+.3*(c2-.5)+1.6*(s-r1)+.35*sign(fract(a*1.35+.18)-.5)*-1.);g=mix(g,mix(.075,.40,face)*(.40+.60*smoothstep(.0,.14,s)),d1);c=mix(c,mix(vec3(.30,.46,.95),vec3(.88,.95,1.),face),d1);
      float tr=r2+.013*(1.-abs(fract(a*58.)*2.-1.))*h1(floor(a*58.));float d2=smoothstep(.002,-.002,s-tr);g=mix(g,.030+.03*c2+.055*smoothstep(.05,.0,s),d2);c=mix(c,vec3(.35,.55,.95),d2);
    }else if(k<2.5){ // midsummer: it never gets quite dark
      c=mix(vec3(1.,.50,.16),vec3(1.,.72,.34),smoothstep(.0,.05,s));c=mix(c,vec3(.80,.66,.52),smoothstep(.03,.07,s));c=mix(c,vec3(.34,.62,.70),smoothstep(.06,.13,s));c=mix(c,vec3(.16,.36,.66),smoothstep(.11,.24,s));
      g=mix(.48,.042,smoothstep(.0,.16,s))*(.8+.35*cl);float w=smoothstep(.5,.7,cl)*smoothstep(.02,.07,s);c=mix(c,vec3(1.,.55,.38),w*.5);g*=1.+.35*w;
      float h1_=.014+.020*fbm(vec2(a*2.6,3.)),h2_=.020+.055*pow(fbm(vec2(a*7.+3.,1.)),1.6);float d1=smoothstep(.003,-.003,s-h1_),d2=smoothstep(.004,-.003,s-h2_-.01*c2);g=mix(g,.085,d1);c=mix(c,vec3(.34,.62,.55),d1);g=mix(g,.028,d2);c=mix(c,vec3(.30,.60,.38),d2);
    }else{ // first light in the windows
      c=mix(vec3(1.,.62,.30),vec3(1.,.86,.66),smoothstep(-.02,.09,s));c=mix(c,vec3(.62,.86,1.),smoothstep(.07,.24,s));g=mix(.50,.22,smoothstep(.0,.25,s))*(.75+.5*cl);
      float h=.004+.02*fbm(vec2(a*5.,2.));float d=smoothstep(.003,-.003,s-h);g=mix(g,.16,d);c=mix(c,vec3(.70,.55,.55),d);}
  }else if(m==${N.water}){
    float r1=vn(vec2(p.x*1.6,p.y*4.2)),r2=vn(vec2(p.x*4.,p.y*10.)+7.);c=vec3(.016,.026,.034);n=normalize(vec3((r1-.5)*.34+(r2-.5)*.22,1.,(r2-.5)*.20));g=.92;h=0.;
  }else if(m==${N.snow}){c=vec3(.74,.80,.88)*(.72+.35*mid+.12*fine);h=mid*.05+fine*.01;g=.16;
  }else if(m==${N.canvas}){ // painted cloth: uv.x counts stripes, uv.y runs from the hem (0) up; k: which pair of colours
    float f=fract(p.x),st=smoothstep(.0,.05,min(f,.5-f))*step(f,.5);vec3 a=k<.5?vec3(.50,.085,.055):k<1.5?vec3(.055,.20,.13):vec3(.58,.34,.085);
    c=mix(vec3(.66,.56,.40),a,st)*(.66+.5*mid)*(.86+.2*vn(wp.xy*60.));c*=.72+.28*smoothstep(0.,.5,p.y);h=vn(wp.xy*50.)*.002;g=clamp(.9-p.y*.9,0.,.6);
  }else if(m==${N.cloth}){ // white linen; k: how much it has been woven with a pattern
    float d=abs(fract((p.x+p.y)*1.7)-.5)+abs(fract((p.x-p.y)*1.7)-.5);c=vec3(.74,.72,.69)*(.80+.26*mid)*(1.-.10*k*smoothstep(.45,.55,d));h=mid*.006;g=.12+.1*k;
  }else if(m==${N.silver}){c=mix(vec3(.34,.36,.40),vec3(.88,.90,.94),mid*.7+.25);h=fine*.003;g=.84;
  }else if(m==${N.clay}){
    c=k<.5?vec3(.30,.135,.06):k<1.5?vec3(.060,.115,.085):k<2.5?vec3(.36,.27,.17):k<3.5?vec3(.13,.07,.04):vec3(.10,.13,.19);c*=.55+.8*mid;float gl=smoothstep(.45,.6,fbm(vec2(p.x*3.,p.y*1.3)+k*4.));c=mix(c*.8,c*1.25,gl);h=sin(p.y*70.)*.0015+mid*.006;g=.30+.42*gl;
  }else if(m==${N.lamp}){c=vec3(1.,.86,.62);g=k;
  }else if(m==${N.house}){ // a front with timbers and windows, in metres; some have somebody at home
    vec2 cs=vec2(1.55,1.95),id=floor(p/cs),f=fract(p/cs)*cs;float r=h2(id+floor(k)*17.3),q=mod(floor(k),4.);vec3 pl=q<.5?vec3(.25,.20,.155):q<1.5?vec3(.21,.13,.10):q<2.5?vec3(.15,.17,.19):vec3(.27,.235,.20);
    c=pl*(.55+.7*mid)*(.8+.4*big);float tb=min(min(f.x,cs.x-f.x),min(f.y,cs.y-f.y)),di=abs(f.x/cs.x-f.y/cs.y)*step(.72,h2(id+9.));
    c=mix(c,vec3(.050,.034,.025)*(.6+.8*fine),max(smoothstep(.10,.07,tb),step(.72,h2(id+9.))*smoothstep(.06,.03,di)*.8));h=mid*.012+smoothstep(.10,.07,tb)*.02;g=.08;
    vec2 w=abs(f-vec2(.78,1.02))-vec2(.32,.46);float d=max(w.x,w.y);c=mix(c,vec3(.06,.04,.03),smoothstep(.09,.06,d));
    if(d<0.){float mu=smoothstep(.02,.04,min(abs(f.x-.78),abs(f.y-1.12)));if(r<.62&&fract(k)<.5){c=mix(vec3(1.,.62,.26),vec3(1.,.82,.5),r)*mu;g=(.30+.45*h2(id+4.))*mu;m=${N.lamp};}else{c=vec3(.035,.045,.07);g=.6;}}
  }else if(m==${N.rope}){float tw=.5+.5*sin((p.x*14.+p.y*46.));c=(k<.5?vec3(.27,.20,.12):k<1.5?vec3(.16,.05,.19):vec3(.05,.04,.035))*(.55+.7*tw);h=tw*.006;g=k<.5?.08:.25;
  }else if(m==${N.root}){c=mix(vec3(.055,.036,.022),vec3(.17,.115,.070),fbm(vec2(p.x*8.,p.y*2.)))*(.6+.7*mid);h=fbm(vec2(p.x*9.,p.y*3.))*.03;g=.1;
  }else if(m==${N.brick}){ // rubble and old brick, soot above
    vec4 a=ashlar(p,vec2(.52,.235));c=mix(vec3(.135,.075,.048),vec3(.27,.170,.115),a.y*.8+big*.5-.25);c=mix(c,vec3(.20,.18,.155),step(.80,a.w)*.7);c*=.5+.8*mid;c*=mix(.30,1.,a.x);c*=1.-.35*smoothstep(.5,.9,fbm(p*.8+k*5.));h=a.x*.020+mid*.016+a.w*.01;g=.12;
  }else if(m==${N.grass}){float bl=fbm(vec2(p.x*9.,p.y*3.));c=mix(vec3(.022,.040,.014),vec3(.085,.125,.040),bl)*(.6+.7*big);c=mix(c,vec3(.14,.11,.06)*(.6+.6*mid),smoothstep(.50,.66,fbm(p*.5+9.))*.7);h=bl*.03;g=.05;
  }else if(m==${N.panel}){ // palace walls: silk in frames over a dado, in metres; k 0 violet, 1 cream
    vec2 cs=vec2(2.,9.);float x=abs(mod(p.x,cs.x)-1.),e=min(.82-x,min(p.y-1.55,6.3-p.y)),lo=min(.82-x,min(p.y-.25,1.15-p.y));vec2 u=vec2(mod(p.x,.5)-.25,mod(p.y+.35*step(.25,mod(p.x+.25,1.)-.25),.7)-.35);float da=smoothstep(.02,-.02,length(u*vec2(1.,.62))-.13+.05*cos(atan(u.y,u.x)*5.));
    vec3 si=k<.5?vec3(.105,.085,.165):vec3(.40,.36,.33),wo=k<.5?vec3(.125,.115,.155):vec3(.50,.47,.43);c=e>0.?si*(.75+.40*da)*(.7+.5*mid):wo*(.75+.4*mid);
    float mo=smoothstep(.055,.03,abs(e))+smoothstep(.045,.02,abs(lo));c=mix(c,k<.5?vec3(.30,.28,.34):vec3(.62,.50,.28),min(mo,1.)*.8);h=mo*.02+mid*.004;g=.16+.3*min(mo,1.);
  }else if(m==${N.marble}){ // squares, polished; k as above
    vec2 q=p/1.15;float ch=mod(floor(q.x)+floor(q.y),2.);vec2 f=fract(q);float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float ve=smoothstep(.06,.0,abs(fbm(p*1.1+ch*7.)-.5));
    c=k<.5?mix(vec3(.030,.027,.045),vec3(.165,.155,.215),ch):mix(vec3(.13,.115,.11),vec3(.42,.39,.35),ch);c*=.75+.4*mid+.25*ve;c*=smoothstep(.0,.02,e)*.5+.5;h=mid*.002;g=.86;
  }else if(m==${N.gate}){ // a wall of tall windows, one every uGate2.y metres
    float z=abs(mod(uv.x+uGate2.y*.5,uGate2.y)-uGate2.y*.5);float d=lancet(vec2(z,p.y),uGate.x,uGate.y,uGate.z,uGate.w);
    if(d<0.){float br=smoothstep(.02,.05,min(min(z,abs(d+.03)),abs(fract(p.y*.8)-.5)*1.25));oA=vec4(sqrt(vec3(1.,.92,.80)*br),${GLASS}./255.);oN=vec4(n*.5+.5,.36*br*(.7+.5*big));return;}
    c=vec3(.46,.43,.40)*(.7+.45*mid)*(.8+.3*big);c*=smoothstep(0.,.05,abs(d-.16))*.5+.5;h=smoothstep(.0,.16,d)*.05+mid*.004;g=.14;
  }else if(m==${N.log}){float gr=fbm(vec2(p.x*9.,p.y*2.6+k*5.));c=mix(vec3(.070,.042,.026),vec3(.235,.150,.088),gr)*(.55+.7*mid);h=gr*.018;g=.14;
  }else if(m==${N.fir}){float sn=smoothstep(.30,.62,n.y+.55*fine);c=mix(vec3(.022,.040,.045),vec3(.62,.72,.84),sn*k)*(.7+.5*mid);h=fine*.05;g=.05;}`;

/* ---------- their light: the same four kinds as in scene.js (S.x the sky or the sun, S.y and S.z the fires left and right, S.w what falls from above), and the air before it ---------- */
export const LIGHT = (NF, head) => head + `
in vec2 uv;layout(location=0)out vec4 oS;layout(location=1)out vec4 oF;layout(location=2)out vec4 oX;
uniform sampler2D uA,uN,uD,uR;uniform mat4 uInv,uVP;uniform vec3 uEye,uFwd,uAxis,uSun;uniform vec4 uFire[${NF}],uPost[6];// posts that throw shadows: x, z, radius
uniform vec4 uSoft,uAmb,uPour,uRow,uGate,uFog;uniform vec2 uGate2;uniform float uMain,uND,uTable,uAir,uWet,uTop;
// uSoft: the large soft light (a window, the sky over the water), its place and reach · uAmb: from all round, more from above, strength of the soft light, of the sun
// uRow: places lit from above, mirrored: x, every z, from z, and one in the middle at z · uFog: how much, from how far, how fast, how low it lies
vec3 world(vec2 u,float d){vec4 q=uInv*vec4(vec3(u,d)*2.-1.,1.);return q.xyz/q.w;}
float post(vec2 p,vec2 l){float s=1.;for(int i=0;i<6;i++){vec4 c=uPost[i];if(c.z<=0.)continue;vec2 d=l-p;float t=dot(c.xy-p,d)/dot(d,d);float e=length(p+clamp(t,0.,1.)*d-c.xy);s*=1.-smoothstep(.0,.06,t)*smoothstep(1.,.95,t)*(1.-smoothstep(c.z*.75,c.z*1.35,e));}return s;}
float sun(vec3 p){if(uGate.x<=0.)return p.z<uGate2.x?1.:0.;vec3 q=p+uSun*((uGate2.x-p.x)/uSun.x);float z=abs(mod(q.z+uGate2.y*.5,uGate2.y)-uGate2.y*.5);return smoothstep(.05,-.12,lancet(vec2(z,q.y),uGate.x,uGate.y,uGate.z,uGate.w));}
vec3 spot(vec3 p){if(uRow.y<=0.)return p;if(abs(p.x)<uRow.x*.45)return p-vec3(0.,0.,uRow.w);p.x=abs(p.x);float n=clamp(floor((p.z-uRow.z)/uRow.y+.5),0.,4.);return p-vec3(p.x>uRow.x*1.5&&uGate2.y>1.?uRow.x+uGate2.y:uRow.x,0.,uRow.z+n*uRow.y);}
void main(){
  float d=texture(uD,uv).r;vec4 A=texture(uA,uv),N=texture(uN,uv);int m=int(A.a*255.+.05);vec3 alb=A.rgb*A.rgb,n=normalize(N.xyz*2.-1.);
  vec3 p=world(uv,d),v=p-uEye;float T=length(v);vec3 rd=v/T;float g=N.a,jit=h2(gl_FragCoord.xy),sway=0.;bool bg=d>=.99999,cv=m==${N.canvas};if(cv){sway=g;g=.06;}
  vec4 S=vec4(0.),F=vec4(0.);
  if(!bg){
    float ao=1.;
    if(uMain>.5&&m!=${N.sky}){float occ=0.,w=0.;float R=.55;for(int i=0;i<22;i++){float a=(float(i)+jit)*2.39996,r=R*(float(i)+.6)/22.;if(i>13)r*=2.6;vec3 o=vec3(cos(a),sin(a*1.7),sin(a))*r;if(dot(o,n)<0.)o=-o;vec3 q=p+n*.03+o;vec4 c=uVP*vec4(q,1.);vec2 s=c.xy/c.w*.5+.5;
        float dq=texture(uD,s).r;vec3 wq=world(s,dq);float zq=dot(q-uEye,uFwd),zs=dot(wq-uEye,uFwd);occ+=step(zs+.015,zq)*smoothstep(R*3.4,R*.7,zq-zs);w+=1.;}ao=pow(1.-occ/w,1.7);}
    if(m==${GLASS}||m==${N.sky})S.x=g*4.;
    else if(m==${N.lamp}){if(p.x<0.)S.y=g*4.;else S.z=g*4.;}
    else{
      bool met=m==6||m==12||m==7||m==${N.silver};float pw=met?mix(5.,26.,g*g):mix(6.,90.,g*g),sk=g*g*(met?3.4:1.6),thin=cv?.55:m==${N.cloth}?.25:0.;vec4 sp=vec4(0.);
      vec3 wl=uSoft.xyz-p;float wd=length(wl);wl/=wd;float rr=uSoft.w*uSoft.w,fall=rr/(wd*wd+rr);
      S.x+=ao*(uAmb.x+uAmb.y*(n.y*.5+.5))+(max(dot(n,wl),0.)*.9+max(dot(n,wl)*.5+.5,0.)*.15+thin*max(-dot(n,wl),0.))*fall*ao*uAmb.z;sp.x+=pow(max(dot(reflect(rd,n),wl),0.),mix(4.,26.,g))*sk*.5*ao*fall*uAmb.z;
      float ns=max(dot(n,uSun),0.)+thin*max(-dot(n,uSun),0.);if(uTable<.5&&uAmb.w>0.){float c=sun(p+n*.02);if(c>0.){c*=post(p.xz,p.xz+uSun.xz*20.)*uAmb.w;S.x+=ns*c;sp.x+=c*pow(max(dot(reflect(rd,n),uSun),0.),pw)*sk;}}
      for(int i=0;i<${NF};i++){vec4 f=uFire[i];if(f.w<=0.)continue;vec3 l=f.xyz-p;float dd=dot(l,l),dl=sqrt(dd);l/=dl;float sh=uTable<.5?post(p.xz,f.xz):1.,nd=dot(n,l),at=f.w/(dd+.35);
        float e=(max(nd,0.)*.95+max(nd*.5+.5,0.)*.05*ao+thin*max(-nd,0.))*at/(1.+dd*.012)*sh+ao*.045*f.w/(dd+14.),s=pow(max(dot(reflect(rd,n),l),0.),pw)*sk*at*sh;if(f.x<0.){S.y+=e;sp.y+=s;}else{S.z+=e;sp.z+=s;}}
      vec3 o=uTable>.5?p:spot(p),pl=uPour.xyz-o;float pd=length(pl);pl/=pd;float cone=uTable>.5?1.:smoothstep(uPour.w-.006,uPour.w+.02,dot(pl,uAxis));
      S.w=max(dot(n,pl),0.)*cone+.02*ao;if(uTable>.5)S.w*=uTop;sp.w=pow(max(dot(reflect(rd,n),pl),0.),pw)*sk*cone*.6;
      S*=mix(.35,1.,ao);sp*=ao;
      if(met){S*=m==7?.8:.5;S+=sp*1.5+vec4(.35,.25,.25,.2)*S*pow(1.-max(dot(n,-rd),0.),3.);}else F+=sp*(.10+.5*pow(1.-max(dot(n,-rd),0.),4.));
      if(m==8||m==4)S+=S*pow(1.-max(dot(n,-rd),0.),2.)*.9;
      if((m==2||m==${N.water}||m==${N.marble})&&uMain>.5){ // what stands on it, drawn out downwards as on wet stone
        float fr=(.10+.75*pow(1.-max(-rd.y,0.),4.))*uWet;vec2 off=n.xz*vec2(.09,.05);float lod=mix(4.,1.,g);vec4 rf=vec4(0.);for(int i=0;i<5;i++){float y=(float(i)-.6+jit*.6)*.022*(m==${N.water}?1.5:1.);vec4 q=textureLod(uR,uv+off+vec2(0.,y),lod+float(i)*.35);rf+=q*q;}F+=rf*.8*fr*(.25+.9*g)*mix(.5,1.,ao);
        if(uWet>2.)for(int i=0;i<${NF};i++){vec4 f=uFire[i];if(f.w<=0.)continue;vec2 to=f.xz-uEye.xz,at=p.xz-uEye.xz;float L=length(to);to/=L;float q=dot(at,to)/L,w=(.05+.009*L)*q;float a=at.x*to.y-at.y*to.x+n.x*(m==${N.water}?1.1:.4);// the path of light from each lantern towards us, broken up by the ripples
          float s=exp(-a*a/(w*w))*smoothstep(1.02,.90,q)*smoothstep(.12,.55,q)*(.1+1.3*smoothstep(.25,.75,vn(vec2(p.x*1.3,p.z*2.6))))*min(f.w,4.)*(m==${N.water}?.12:.11*g);if(f.x<0.)F.y+=s;else F.z+=s;}if(m==${N.water})sway=.22;}
    }
  }
  if(uMain>.5){
    float Tm=min(T,60.);
    for(int i=0;i<${NF};i++){vec4 f=uFire[i];if(f.w<=0.)continue;vec3 l=f.xyz-uEye;float b=dot(l,rd),h=sqrt(max(dot(l,l)-b*b,.02));float s=(atan((Tm-b)/h)+atan(b/h))/h*f.w*.0040;if(f.x<0.)F.y+=s;else F.z+=s;}
    if(uTable<.5){
      if(uAir>0.){float s=0.,q=0.;const int NS=32;float st=min(Tm,34.)/float(NS);for(int i=0;i<NS;i++){vec3 x=uEye+rd*st*(float(i)+jit);float den=.55+.9*vn(x.xy*.7+x.z*.4);if(uGate.x>0.&&x.x>uGate2.x)s+=sun(x)*den;vec3 o=spot(x);if(uRow.y<=0.||x.z<uRow.z+uRow.y*4.+1.5)q+=smoothstep(uPour.w-.004,uPour.w+.012,dot(normalize(uPour.xyz-o),uAxis))*den;}
        F.x+=s*st*.045*uAir;F.w+=q*st*.018*uAir;}
      F.x+=(1.-exp(-max(T-uFog.y,0.)*uFog.z))*uFog.x*exp(-max(p.y,0.)*uFog.w);}
  }
  if(uMain<.5){vec4 r=S*dot(alb,vec3(.3,.55,.15))+F;oS=sqrt(clamp(r*.25,0.,1.))*(bg?0.:1.);return;}
  float z=max(dot(v,uFwd),.01),dth=(jit-.5)/255.;
  oS=sqrt(clamp(S*.25,0.,1.))+dth;oF=sqrt(clamp(F*.5,0.,1.))+dth;oX=vec4(clamp(uND/z,0.,1.),sway,0.,bg?0.:1.);
}`;

/* ---------- small things in the air: lamps far off, snow, fireflies ---------- */
export const MOTES_V = (head, view) => head + view + `
layout(location=0)in vec4 aS;uniform mat4 uVP;uniform float uKind,uND,uPxs,uAmt;uniform vec4 uBox0,uBox1,uWarm;uniform sampler2D t3;uniform vec3 uTint,uCold;out vec4 c;
void main(){float t=uCam.w,i=float(gl_VertexID),a=1.,sz;vec4 s=aS;vec3 p;c=vec4(0.);
  if(uKind<.5){p=s.xyz;sz=abs(s.w);a=uAmt*(.86+.14*sin(t*1.3+i*2.4)*sin(t*.7+i));c.rgb=uTint;}
  else if(uKind<1.5){float v=.55+.5*s.w;p=vec3(fract(s.x+t*.012*(1.+s.y)),fract(s.y-t*.055*v),s.z);p=mix(uBox0.xyz,uBox1.xyz,p);p.x+=sin(t*.8*v+i)*.22;p.z+=cos(t*.5+i*1.3)*.15;sz=.06+.13*s.w*s.w;a=uAmt*(.55+.45*s.w);vec3 w=p-uWarm.xyz;c.rgb=uCold+uTint*uWarm.w/(1.+dot(w,w));}
  else{float e=t*(.10+.12*s.w);p=mix(uBox0.xyz,uBox1.xyz,s.xyz)+vec3(sin(e*3.1+i)+.5*sin(e*7.3+i*2.),.45*sin(e*4.3+i*1.7),cos(e*2.7+i))*.55;float b=sin(t*(.55+.5*s.y)+i*2.1);a=uAmt*smoothstep(-.1,.75,b+(t==0.?.8:0.));sz=.06;c.rgb=vec3(.62,1.,.20);}
  vec4 q=uVP*vec4(p,1.);if(q.w<.4){gl_Position=vec4(2.);return;}vec2 b=q.xy/q.w*.5+.5;float d=uND/q.w;if(textureLod(t3,b,0.).r>d*1.04)a=0.;
  b-=uCam.xy*(min(d,1.)-uRf);gl_Position=vec4((b-.5)*uCam.z*2.,0.,1.);float px=sz*uPxs/q.w;gl_PointSize=clamp(px,2.,60.);c.a=a*min(1.,px/2.);}`;
export const MOTES_F = head => head + `in vec4 c;out vec4 o;uniform float uKind,uAlpha;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;
  float a=uKind<.5?smoothstep(.40,.04,r)*.75+exp(-r*3.5)*.40*(1.-r):uKind<1.5?(1.-r)*.75:exp(-r*12.)+.35*(1.-r)*(1.-r);vec3 k=uKind<.5?c.rgb+vec3(.5,.42,.25)*smoothstep(.22,.0,r):c.rgb;o=vec4(k*a*c.a*uAlpha,0.);}`;

/* ---------- modelling: a few more tools on the mesh of scene.js ---------- */
const M = { wall: 0, column: 1, floor: 2, wood: 3, gilt: 6, iron: 7, velvet: 8, planks: 11, coal: 15 };
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
function kit(m) {
  const k = {
    // a bent surface: f(u, v) → [x, y, z], and what of it the brush sees
    sheet(nu, nv, f, uv = (u, v) => [u, v]) {
      const b = m.n, e = .004; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu, v = j / nv, p = f(u, v), a = f(Math.min(1, u + e), v), c = f(Math.max(0, u - e), v), d = f(u, Math.min(1, v + e)), q = f(u, Math.max(0, v - e)), x = a.map((w, n) => w - c[n]), y = d.map((w, n) => w - q[n]); let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; const L = Math.hypot(...n) || 1;
        m.vert(...p, n[0] / L, n[1] / L, n[2] / L, ...uv(u, v)); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i; m.tri(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); }
    },
    // a log from a to b, with its cut ends
    log(a, b, r, n = 8) { m.tube([a, b], r, n); const d = b.map((v, i) => v - a[i]), L = Math.hypot(...d); for (const [p, s] of [[a, -1], [b, 1]]) { const N = d.map(v => v / L * s), up = Math.abs(N[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let x = [N[1] * up[2] - N[2] * up[1], N[2] * up[0] - N[0] * up[2], N[0] * up[1] - N[1] * up[0]]; const l = Math.hypot(...x); x = x.map(v => v / l); const y = [N[1] * x[2] - N[2] * x[1], N[2] * x[0] - N[0] * x[2], N[0] * x[1] - N[1] * x[0]], o = m.vert(...p, ...N, 0, 0); for (let i = 0; i <= n; i++) { const t = i / n * TAU, c = Math.cos(t) * r, s = Math.sin(t) * r; m.vert(p[0] + x[0] * c + y[0] * s, p[1] + x[1] * c + y[1] * s, p[2] + x[2] * c + y[2] * s, ...N, c, s); if (i) m.tri(o, o + i, o + i + 1); } } },
    // a line hanging between two points
    sag(a, b, d, n = 10) { return Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [mix(a[0], b[0], u), mix(a[1], b[1], u) - d * 4 * u * (1 - u), mix(a[2], b[2], u)]; }); },
    turn(x, y, z, prof, seg = 14, smooth = true) { m.at(x, y, z); m.lathe(prof, seg, smooth); m.at(0, 0, 0); },
    // painted air at the end of everything, in slopes seen from the eye
    sky(which, eye, z, lo, hi, side) { const D = eye[2] - z, s = (a, b) => [a * D, eye[1] + b * D, z]; m.use(N.sky, which); m.quad(s(-side, lo), s(side, lo), s(side, hi), s(-side, hi), [[-side, lo], [side, lo], [side, hi], [-side, hi]]); },
    barrel(x, y, z, r, h) { m.use(N.log, 2); k.turn(x, y, z, [[r * .82, 0], [r * .97, h * .28], [r, h * .5], [r * .97, h * .72], [r * .82, h], [r * .74, h - .03], [0, h - .03]], 16); m.use(M.iron); for (const v of [.14, .34, .66, .86]) { const q = r * (.84 + .17 * Math.sin(v * Math.PI)) + .012; k.turn(x, y, z, [[q, h * v - .035], [q, h * v + .035]], 16); } },
    lantern(x, y, z, s = 1) { m.use(M.iron); k.turn(x, y, z, [[.06 * s, .46 * s], [.20 * s, .36 * s], [.17 * s, .33 * s]], 6, false); k.turn(x, y, z, [[.02, -.06 * s], [.15 * s, -.02 * s], [.16 * s, .02 * s]], 6, false); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; m.tube([[x + Math.cos(a) * .15 * s, y, z + Math.sin(a) * .15 * s], [x + Math.cos(a) * .17 * s, y + .35 * s, z + Math.sin(a) * .17 * s]], .012 * s, 4); } m.use(N.lamp, .75); k.turn(x, y + .05 * s, z, [[.07 * s, 0], [.09 * s, .12 * s], [.03 * s, .26 * s]], 8); },
    candle(x, y, z, h, r = .035) { m.use(N.cloth, 0); k.turn(x, y, z, [[r * 1.15, 0], [r, .05], [r * .92, h], [0, h + .005]], 8); m.use(N.lamp, 1); k.turn(x, y + h + .02, z, [[0, 0], [.022, .035], [.014, .08], [0, .13]], 6); },
  };
  return k;
}
// six kinds of empty chair, all facing us; s: size
function chair(m, k, x, y, z, kind, s = 1) {
  const q = (X0, Y0, Z0, X1, Y1, Z1, b = .02) => m.box(x + X0 * s, y + Y0 * s, z + Z0 * s, x + X1 * s, y + Y1 * s, z + Z1 * s, b * s), at = p => [x + p[0] * s, y + p[1] * s, z + p[2] * s], bar = (pts, r, n = 6) => m.tube(pts.map(at), r * s, n), ball = (a, b, c, r) => k.turn(x + a * s, y + b * s, z + c * s, [[0, -r * s], [r * .8 * s, -r * .6 * s], [r * s, 0], [r * .8 * s, r * .6 * s], [0, r * s]], 8);
  const wood = [[M.gilt, 1], [N.marble, 1], [M.gilt, 1], [M.gilt, 0], [M.iron, 0], [M.gilt, 1]][kind], trim = [[M.gilt, 0], [N.silver, 0], [N.silver, 0], [M.gilt, 0], [N.silver, 0], [M.gilt, 0]][kind], W = () => m.use(...wood), T = () => m.use(...trim), zb = -.52;
  const back = pts => m.plate(pts.map(p => [x + p[0] * s, y + p[1] * s, y + p[2] * s]), z + (zb - .08) * s, z + (zb + .06) * s), edge = (pts, r = .035) => bar(pts.map(p => [p[0], p[2], zb + .08]), r);
  W(); for (const a of [-1, 1]) { if (kind !== 1) { k.turn(x + a * .62 * s, y, z + .5 * s, [[.09, 0], [.06, .12], [.11, .3], [.06, .5], [.09, .66]].map(p => [p[0] * s, p[1] * s]), 8); q(a * .62 - .07, 0, zb - .07, a * .62 + .07, .68, zb + .07); } bar([[a * .68, 1.18, zb], [a * .68, 1.16, .3], [a * .68, 1.10, .56]], .075, 8); bar([[a * .66, .68, .44], [a * .68, 1.12, .46]], .05); T(); ball(a * .68, 1.14, .58, .10); W(); }
  if (kind === 1) q(-.74, 0, -.56, .74, .60, .60, .05); q(-.72, .58, -.56, .72, .74, .60, .03); m.use(M.velvet, 0); m.box(x - .60 * s, y + .74 * s, z - .44 * s, x + .60 * s, y + .88 * s, z + .54 * s, .05 * s); W();
  const H = [3.5, 2.9, 2.7, 3.2, 3.4, 2.8][kind], n = 20, top = [u => .7 * (1 - Math.abs(u)) ** .8, u => .62 * Math.sqrt(Math.max(0, 1 - u * u)), () => 0, u => [.25, .62, .18, .75, .25][Math.round(Math.abs(u) * 4)], u => .5 * (1 - Math.abs(u)), u => .55 * Math.sqrt(Math.max(0, 1 - u * u)) * (.9 + .1 * Math.cos(u * 16))][kind], w = kind === 4 ? .50 : .68;
  const P = Array.from({ length: n + 1 }, (_, i) => { const u = i / n * 2 - 1; return [u * w, .62, H - .62 + top(u)]; }); back(P); T(); edge(P, .04); for (const a of [-1, 1]) { bar([[a * w, .7, zb + .08], [a * w, H - .6, zb + .08]], .04); ball(a * w, H - .6 + top(a) + .10, zb, [.07, .11, .15, .10, .07, .09][kind]); }
  if (kind === 0 || kind === 4) for (const a of [-1, 1]) k.turn(x + a * w * s, y + (H - .55) * s, z + zb * s, [[.08, 0], [.05, .2], [.0, .8]].map(p => [p[0] * s, p[1] * s]), 6); ball(0, H - .62 + top(0) + .10, zb, .10);
  m.use(M.velvet, kind === 4 ? 0 : 1); { const w2 = w * .72, Q = Array.from({ length: 11 }, (_, i) => { const u = i / 10 * 2 - 1; return [x + u * w2 * s, y + .98 * s, y + (H - .86 + top(u * .9) * .8) * s]; }); m.plate(Q, z + (zb + .05) * s, z + (zb + .11) * s); }
  if (kind === 5 || kind === 1) { T(); for (let i = 0; i < 7; i++) { const a = Math.PI * (.14 + .72 * i / 6); bar([[Math.cos(a) * .10, H - .72 + Math.sin(a) * .1, zb + .13], [Math.cos(a) * .44, H - .72 + Math.sin(a) * .44, zb + .13]], .022, 5); } }
}

/* ---------- what stands in them. Each: what scene.js must know before it is built, and build*(m, k): the model, in small pieces ---------- */
// X(u, z): how far to the side something stands to be seen at u (0 left edge, 1 right) at depth z; so phones and wide screens both see it
const HALLS = {
  quay({ t, eye, X, lying }) {
    const hx = mix(-3.5, -7.0, t), qx = mix(-.35, -2.0, t), sx = X(lying ? .965 : mix(.85, .84, t), 0), ss = mix(.78, 1.12, t), posts = [6.3, -.5, -7.5, -14.5, -22], px = qx - .5, r = rnd(11);
    const fires = [...posts.map((z, i) => [px, 3.42, z, [2.0, 3.2, 3.4, 3.6, 4][i], .15, .46]), [sx - .2, 3.5 * ss, .5, 2.6, .16, .5], [sx, 5.4 * ss, -3.2, 2.0, .12, .36], [X(mix(.66, .68, t), -17), 3.0, -17, 3, .16, .5], [hx + 1.0, 2.5, 3.2, 2.4, .15, .44], [hx + 1.1, 2.7, -11, 3, .15, .44], [sx * .9, 1.6, 2.4, .8, 0, 0], ...[.47, .56].map(u => [X(mix(u + .06, u, t), -42), 1.6, -42, 4, 0, 0])];
    const lamps = []; for (let i = 0; i < 26; i++) { const a = mix(-.1, 1.15, r()); lamps.push([a * 58 * (.3 + .5 * t), 1.0 + r() * r() * 2.2, -42, .5 + .4 * r()]); }
    for (let i = 1; i < 9; i++) for (const [a, b] of [[posts[0], posts[1]], [posts[1], posts[2]], [posts[2], posts[3]]]) if (i < 8 && i % 2) lamps.push([px, 3.55 - .55 * 4 * (i / 8) * (1 - i / 8), mix(a, b, i / 8), .11]);
    return { fires, lamps, blur: .62, lit: { uSoft: [14, 9, -44, 26], uAmb: [.06, .17, .42, 0], uFog: [.15, 14, .045, .30], uWet: 2.8 }, *build(m, k) {
      k.sky(0, eye, -56, -.04, .5, 1.4); m.use(N.water); m.quad([-60, -.45, -56], [60, -.45, -56], [60, -.45, 18], [-60, -.45, 18]);
      m.use(M.floor); m.quad([-16, 0, -30], [qx, 0, -30], [qx, 0, 18], [-16, 0, 18]); m.use(M.column); for (let z = -30; z < 12; z += 1.5) m.box(qx - .42, -.9, z, qx + .06, .05, z + 1.47, .035); yield 1;
      // the street: every front a little before or behind the next, each with its own gable
      let z = 11; for (let i = 0; z > -30; i++) { const d = 4.2 + 2.0 * r(), h = 4.6 + 3.0 * r(), x = hx - .5 + .9 * r(), b = i + .1, D = x - 6; m.use(N.house, b); m.quad([x, 0, z - d], [x, 0, z], [x, h, z], [x, h, z - d], [[0, 0], [d, 0], [d, h], [0, h]]); m.quad([D, 0, z], [x, 0, z], [x, h, z], [D, h, z], [[40, 0], [46, 0], [46, h], [40, h]]);
        const c = z - d / 2, hh = d * .72; m.quad([x, h, z - d], [x, h, z], [x, h + hh, c], [x, h + hh, c], [[0, h], [d, h], [d / 2, h + hh], [d / 2, h + hh]]); m.use(M.wood, i); for (const s of [0, 1]) m.quad([x + .3, h - .18, z - s * d], [D, h - .18, z - s * d], [D, h + hh + .05, c], [x + .3, h + hh + .05, c]); m.box(x - .1, 2.45, z - d + .1, x + .26, 2.62, z - .1, .02); if (i % 2) { m.use(M.iron); m.tube([[x, 3.0, c], [x + 1.0, 3.05, c]], .03, 5); m.use(M.wood); m.box(x + .35, 2.3, c - .04, x + .95, 2.95, c + .04, .03); } z -= d + (i === 2 ? 1.6 : .05); yield 1; }
      // the gatehouse that closes it
      m.use(N.house, 6.1); m.quad([-12, 0, -29], [qx - .8, 0, -29], [qx - .8, 7.5, -29], [-12, 7.5, -29], [[0, 0], [12, 0], [12, 7.5], [0, 7.5]]); m.use(M.wood); m.quad([-12, 7.4, -28.6], [qx - .5, 7.4, -28.6], [qx - 2, 10.5, -31], [-11, 10.5, -31]); k.turn(qx - 2.2, 7, -30, [[1.0, 0], [1.0, 4], [1.25, 4.1], [0, 7.5]], 8, false); yield 1;
      // lanterns on posts, a line of small ones between them
      for (const z of posts) { m.use(M.iron); k.turn(px, 0, z, [[.20, 0], [.20, .16], [.10, .26], [.055, .5], [.05, 2.9], [.09, 2.96], [.04, 3.05]], 10); m.tube([[px - .3, 2.72, z], [px + .3, 2.72, z]], .02, 5); k.lantern(px, 3.12, z, 1.25); } m.use(N.rope, 2); for (let i = 0; i < 3; i++) m.tube(k.sag([px, 3.6, posts[i]], [px, 3.6, posts[i + 1]], .55), .014, 4);
      // things left on the stones
      m.use(M.iron); for (const z of [4.3, -3, -10]) k.turn(qx - .2, 0, z, [[.19, 0], [.14, .12], [.13, .42], [.22, .52], [.20, .62], [0, .68]], 12); m.use(N.rope); k.turn(qx - 1.0, 0, 4.6, [[.42, 0], [.46, .07], [.42, .14], [.45, .20], [.40, .27], [.43, .33], [.34, .36], [.2, .3]], 18); m.tube(k.sag([qx - .2, .45, 4.3], [sx - 1.2 * ss, 1.0 * ss, 1.2], .5), .045, 6); m.tube(k.sag([qx - .2, .45, -3], [sx - 1.3 * ss, 1.0 * ss, -2], .4), .045, 6); yield 1;
      const bx = hx + .9; k.barrel(bx, 0, 5.3, .42, 1.05); k.barrel(bx + .85, 0, 5.6, .40, 1.0); k.barrel(bx + .35, 1.05, 5.4, .36, .9); m.use(N.log, 1); m.box(bx - .5, 0, 1.4, bx + .6, .9, 2.5, .03); m.box(bx - .3, .9, 1.5, bx + .5, 1.6, 2.3, .03); m.box(bx + .7, 0, 1.2, bx + 1.5, .7, 2.0, .03); yield 1;
      ship(m, k, sx, 1.4, ss, 1); yield 1; ship(m, k, X(mix(.68, .68, t), -17), -16, .95, 2); yield 1; ship(m, k, X(mix(.93, .97, t), -26), -25, 1.1, 3); yield 1;
      // a rowing boat by the steps
      m.use(M.planks); const ox = mix(qx + .9, X(.66, 3.6), t); k.sheet(12, 8, (u, v) => { const a = (v - .5) * 2, b = .52 * Math.sin(Math.PI * Math.min(.98, .12 + u * .88)) ** .6; return [ox + a * b, -.42 + .46 * Math.abs(a) ** 2.2 + .12 * (u - .5) ** 2, 4.4 - u * 2.6]; }, (u, v) => [v * 1.2, u * 2.6]); m.box(ox - .45, -.18, 3.2, ox + .45, -.13, 3.5, .01);
    } };
  },

  gallery({ t, eye }) {
    const W = mix(3.7, 10.6, t), px = mix(2.05, 4.3, t), per = 4.3, z0 = -11.4, dx = 3.4, H = 7.4, zE = -19, ranks = t > .45 ? 2 : 1, rows = [0, 1, 2, 3, 4];
    const fires = [-1, 1].flatMap(s => [[s * (px - 1.2), 2.6, 5, 1.8, 0, 0], [s * (px - 1.2), 2.6, -4, 1.8, 0, 0]]);
    return { fires, blur: .60, lit: { uSoft: [0, 5.6, zE + .5, 4], uAmb: [.15, .13, 2.8, 0], uTop: .30, uPour: [0, 8.6, 2.6, .966], uAxis: [0, .955, .297], uRow: [px, per, z0, -16], uGate2: [0, dx], uFog: [.07, 9, .05, .08], uWet: 1.5, uAir: mix(1.4, 1.0, t) }, *build(m, k) {
      m.use(N.marble, 0); m.quad([-W, 0, zE], [W, 0, zE], [W, 0, 18], [-W, 0, 18]); m.use(N.panel, 0); for (const s of [-1, 1]) m.quad([s * W, 0, zE], [s * W, 0, 18], [s * W, H, 18], [s * W, H, zE]);
      // the end: a niche with its own light, and nothing in it
      const nw = 1.75, A = Array.from({ length: 21 }, (_, i) => { const a = Math.PI * i / 20; return [-Math.cos(a) * nw, 4.3 + Math.sin(a) * nw]; }), ze = zE; for (const s of [-1, 1]) m.quad([s * nw, 0, ze], [s * W, 0, ze], [s * W, H, ze], [s * nw, H, ze]); for (let i = 0; i < 20; i++) m.quad([A[i][0], A[i][1], ze], [A[i + 1][0], A[i + 1][1], ze], [A[i + 1][0], H, ze], [A[i][0], H, ze]);
      m.use(M.column); k.sheet(20, 12, (u, v) => { const a = Math.PI * u; return [-Math.cos(a) * nw, v * 4.3, ze - Math.sin(a) * 1.5]; }, (u, v) => [u * 5, v * 4.3]); k.sheet(20, 8, (u, v) => { const a = Math.PI * u, b = v * Math.PI / 2; return [-Math.cos(a) * nw * Math.cos(b), 4.3 + Math.sin(b) * nw, ze - Math.sin(a) * 1.5 * Math.cos(b)]; }, (u, v) => [u * 5, 4.3 + v * 2]); m.use(N.silver); m.tube([[-nw - .1, .0, ze + .08], [-nw - .1, 4.3, ze + .08], ...A.map(p => [p[0] * 1.06, 4.3 + (p[1] - 4.3) * 1.06, ze + .08]), [nw + .1, 4.3, ze + .08], [nw + .1, 0, ze + .08]], .09, 8); yield 1;
      // ceiling: deep coffers, one open to the sky over every chair
      m.use(N.panel, 0); m.quad([-W, H + .8, zE], [W, H + .8, zE], [W, H + .8, 18], [-W, H + .8, 18], [[0, 2], [0, 2.2], [1, 2.2], [1, 2]]); m.use(M.column, 1); const xs = ranks > 1 ? [px + dx / 2, px - dx / 2, px + 1.5 * dx] : [px - 1.3, px + 1.3]; for (const x of xs) for (const s of [-1, 1]) m.box(s * x - .22, H - .1, zE, s * x + .22, H + .8, 18, .05); for (const n of [-1, ...rows]) m.box(-W, H - .05, z0 + per * (n + .5) - .2, W, H + .8, z0 + per * (n + .5) + .2, .05);
      for (const s of [-1, 1]) { m.box(s * W - .3, H - .7, zE, s * W + .3, H - .1, 18, .08); for (const n of [-1, ...rows]) { const z = z0 + per * (n + .5); m.use(M.column, 2); m.box(s * W - .28, 0, z - .34, s * W + .28, .5, z + .34, .05); m.box(s * W - .18, .5, z - .24, s * W + .18, H - 1, z + .24, .04); m.box(s * W - .3, H - 1.05, z - .36, s * W + .3, H - .7, z + .36, .05); } } yield 1;
      let c = 0; const plinth = (x, z, h) => { m.use(M.column, 3); m.box(x - 1.02, 0, z - .95, x + 1.02, .14, z + .95, .03); m.box(x - .92, .14, z - .85, x + .92, h - .1, z + .85, .03); m.box(x - 1.0, h - .1, z - .93, x + 1.0, h, z + .93, .03); m.use(N.silver); m.box(x - .24, h * .45, z + .85, x + .24, h * .45 + .15, z + .88, .01); };
      for (const n of rows) for (let q = 0; q < ranks; q++) for (const s of [-1, 1]) { const x = s * (px + q * dx), z = z0 + per * n; m.use(N.sky, 3); m.quad([x - .75, H + .78, z - .75], [x + .75, H + .78, z - .75], [x + .75, H + .78, z + .75], [x - .75, H + .78, z + .75], [[0, .3], [.1, .3], [.1, .3], [0, .3]]); plinth(x, z, .62); chair(m, k, x, .62, z, (c * 5 + n + q * 2) % 6, mix(.92, 1.0, t)); c++; yield 1; }
      plinth(0, -16, .8); // the forty-first
      // silver posts, and a rope one may not step over
      const rx = px - 1.28, zs = [6.9, 4.0, 1.0, -2, -5, -8, -11, -13.6]; for (const s of [-1, 1]) { zs.forEach((z, i) => { m.use(N.silver); k.turn(s * rx, 0, z, [[.19, 0], [.19, .04], [.06, .10], [.035, .2], [.032, 1.0], [.06, 1.04], [.085, 1.12], [.05, 1.2], [0, 1.22]], 10); if (i) { m.use(N.rope, 1); m.tube(k.sag([s * rx, 1.0, zs[i - 1]], [s * rx, 1.0, z], .30), .040, 6); } }); } m.use(N.rope, 1); m.tube(k.sag([-rx, 1.0, -13.6], [rx, 1.0, -13.6], .35), .04, 6);
    } };
  },

  snow({ t, eye, X, lying }) {
    const zP = -1.4, sp = mix(2.9, 3.9, t), zs = mix(4.2, .1, t), up = .8 * t, stx = X(mix(.875, .875, t), zs), H = 4.75, ps = [-3.5, -2.5, -1.5, -.5, .5, 1.5, 2.5, 3.5].map(v => v * sp).filter(x => Math.abs(x) < 15), lx = X(lying ? .24 : .13, 2.2), r = rnd(23);
    return { fires: [[stx, .98 + up, zs + .55, mix(1.5, 2.4, t), .24, .42], [lx, 3.25, 2.2, 1.9, .15, .46], [stx - .2, 1.5 + up, zs + 1.1, 1.4, 0, 0]], emb: 1, turn: 1, lamps: [[X(.44, -32), 2.05 - .010 * (eye[2] + 32), -32, .34], [X(.455, -32), 2.05 - .012 * (eye[2] + 32), -32, .26], [X(.62, -38), 2.05 + .002 * (eye[2] + 38), -38, .30]], blur: .58,
      box: [[-X(1, -18), -.5, -20], [X(1, -18), 11, 1.5]], warm: [stx, 1.2, zs, 1.2],
      lit: { uSoft: [5, 9, -30, 22], uAmb: [.07, .10, .62, 1.15], uSun: [.50, .62, -.42], uGate2: [zP - .2, 0], uPost: ps.filter(x => Math.abs(x) < 8).slice(0, 6).map(x => [x, zP, .2, 0]), uFog: [.16, 12, .035, .20] }, *build(m, k) {
      k.sky(1, eye, -58, -.06, .6, 1.4);
      // the slope outside, and the firs on it
      const y = (x, z) => -.35 + .55 * Math.sin(x * .21 + 1.3) * Math.sin(z * .17) + .12 * Math.sin(x * .9 + z * .6) - Math.max(0, -z - 24) * .03; m.use(N.snow); k.sheet(40, 30, (u, v) => { const z = mix(-57, zP - .1, v ** .6), x = (u - .5) * (30 + 1.9 * (eye[2] - z)); return [x, y(x, z), z]; }, (u, v) => [u * 60, v * 40]); yield 1;
      for (let i = 0; i < 46; i++) { const z = -5 - 30 * (i / 46) ** 1.3 - r() * 2, hw = (X(1, z)) * 1.1, side = r() < .5 ? -1 : 1, x = side * hw * (i < 14 ? .42 + .58 * r() : .16 + .84 * r()), h = 3.4 + 2.8 * r(), b = y(x, z); m.use(N.fir, .9); for (let j = 0; j < 4; j++) { const q = j / 4; k.turn(x + .1 * r(), b + h * (.10 + q * .78), z, [[h * .235 * (1 - q * .80), 0], [h * .15 * (1 - q * .8), h * .10], [.01, h * .30]], 9, false); } m.use(N.log); m.tube([[x, b, z], [x, b + h * .2, z]], .09, 5); if (i % 8 === 7) yield 1; }
      // the loggia: boards, posts with braces, a rail with snow on it, the beam and the rafters
      m.use(M.planks); m.quad([-16, 0, zP], [16, 0, zP], [16, 0, 16], [-16, 0, 16]); m.use(N.snow); k.sheet(50, 5, (u, v) => { const x = mix(-16, 16, u); return [x, .015 + .30 * (1 - v) ** 1.6 * (.6 + .4 * Math.sin(x * 1.3) + .2 * Math.sin(x * 3.1)), zP - .3 + v * (1.5 + .7 * Math.sin(x * .8))]; }, (u, v) => [u * 32, v * 2]); yield 1;
      for (const x of ps) { m.use(N.log, 1); m.box(x - .17, 0, zP - .17, x + .17, H, zP + .17, .035); m.box(x - .24, 0, zP - .24, x + .24, .3, zP + .24, .03); for (const s of [-1, 1]) m.tube([[x + s * .12, H - 1.15, zP], [x + s * .42, H - .55, zP], [x + s * 1.0, H - .05, zP]], .085, 6); } m.box(-16, H - .05, zP - .2, 16, H + .32, zP + .2, .04); for (const h of [.55, 1.05]) m.box(-16, h - .05, zP - .06, 16, h + .06, zP + .06, .02); for (let x = -15; x < 15; x += .42) m.box(x - .03, .55, zP - .03, x + .03, 1.02, zP + .03, .008);
      m.use(N.snow); k.sheet(90, 4, (u, v) => { const x = mix(-16, 16, u), a = Math.PI * v; return [x, 1.10 + Math.sin(a) * (.09 + .035 * Math.sin(x * 2.3) + .02 * Math.sin(x * 7)), zP + Math.cos(a) * .12]; }, (u, v) => [u * 32, v]); yield 1;
      for (let x = -15.6; x < 16; x += 1.3) { m.use(N.log, 2); m.box(x - .09, H + .3, zP - .9, x + .09, H + .52, 15, .02); } m.use(M.planks); m.quad([-16, H + .55, zP - 1], [16, H + .55, zP - 1], [16, H + .55, 16], [-16, H + .55, 16]); m.use(N.snow); k.sheet(80, 3, (u, v) => { const x = mix(-16, 16, u); return [x, H + .50 + v * (.30 + .08 * Math.sin(x * 1.1)), zP - 1 - .15 * Math.sin(v * 3)]; }, (u, v) => [u * 32, v]); m.use(N.silver); for (let x = -12; x < 12; x += .31) { const l = .12 + .42 * r() * r(); k.turn(x, H + .46 - l, zP - .98, [[.002, 0], [.03, l]], 5); } yield 1;
      if (t > .5) { const a = X(-.06, zP), b = X(lying ? .20 : .078, zP); m.use(N.log, 1); for (let y = .16; y < H; y += .33) k.log([a, y, zP], [b, y, zP], .175, 8); m.box(b - .1, 0, zP - .2, b + .16, H, zP + .22, .03); } // the corner of the hut, dark behind the round
      stove(m, k, stx, zs, up); yield 1;
      // firewood, a bench with a blanket, the lantern on its hook
      for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - j; i++) { m.use(N.log, i + j * 3); const x = stx - mix(1.5, 2.3, t) - .5 + i * .27 + j * .135; k.log([x, .14 + j * .235, zs - .9], [x, .14 + j * .235, zs - .05 + .08 * r()], .13, 7); } yield 1;
      const bx = lx + mix(.1, .3, t); m.use(N.log, 3); m.box(bx - 1.1, .50, 2.5, bx + 1.1, .60, 3.1, .02); for (const s of [-.9, .9]) m.box(bx + s - .07, 0, 2.55, bx + s + .07, .5, 3.05, .02); m.box(bx - 1.1, .95, 2.44, bx + 1.1, 1.35, 2.52, .02); for (const s of [-.95, .95]) m.box(bx + s - .05, .5, 2.42, bx + s + .05, 1.4, 2.54, .02); m.use(N.canvas, 0); k.sheet(8, 8, (u, v) => [bx - .2 + u * .9, v < .5 ? .62 + .02 * Math.sin(u * 20) : 1.0 + .38 * Math.sin((v - .5) * Math.PI), v < .5 ? 3.16 - v * 1.1 : 2.60 - (v - .5) * .3], (u, v) => [u * 3, .7 + .1 * v]);
      m.use(M.iron); m.tube([[lx, H + .3, 2.2], [lx, 3.46, 2.2]], .014, 4); k.lantern(lx, 2.98, 2.2, 1.2);
    } };
  },

  fair({ t, eye, X, lying }) {
    const zV = .6, half = X(1, zV) * 1.16, bx = X(mix(.70, .79, t), -8), bz = -8, Y0 = eye[1] + mix(.128, .118, t) * (eye[2] - zV), pole = X(mix(.955, .93, t), zV + .3), far = X(mix(.26, .30, t), -10), r = rnd(31), lamps = [];
    const line = (a, b, d, n, s) => { for (let i = 1; i < n; i++) { const u = i / n; lamps.push([mix(a[0], b[0], u), mix(a[1], b[1], u) - d * 4 * u * (1 - u) - .07, mix(a[2], b[2], u), s]); } };
    const top = [far, 7.0, -10]; for (const s of [-1, 1]) { line([s * pole, Y0 + .05, zV], top, 1.0, 11, .26); line([s * X(.99, -14), 5.2, -14], top, .9, 9, .28); } line([-pole, Y0 - .1, zV + .2], [pole, Y0 - .1, zV + .2], mix(.35, .42, t), mix(12, 20, t) | 0, .20);
    return { fires: [[bx, 1.3, bz, 16, 1.25, 4.2], [bx - .6, 1.0, bz + .4, 3, .8, 2.3], [bx + .65, 1.05, bz + .2, 3, .8, 2.6], [-pole * .9, Y0 - .5, zV, 1.3, 0, 0], [pole * .9, Y0 - .5, zV, 1.3, 0, 0], [far, 4.2, -9, 3, 0, 0]], emb: 1, turn: 1, lamps, blur: .62,
      box: [[-half, .5, -7], [half, 3.4, 4.5]], lit: { uSoft: [-3, 7, -45, 26], uAmb: [.05, .12, .42, 0], uFog: [.10, 12, .035, .28] }, *build(m, k) {
      k.sky(2, eye, -56, -.05, .55, 1.4); m.use(N.grass); k.sheet(30, 20, (u, v) => { const z = mix(-56, 16, v), x = (u - .5) * (24 + 2 * (eye[2] - z)); return [x, .12 * Math.sin(x * .3) * Math.sin(z * .2) - .05, z]; }, (u, v) => [u * 70, v * 72]); yield 1;
      // the edge of our own tent: a scalloped valance, and the sides tied back
      { m.use(N.canvas, 0); const n = mix(9, 15, t) | 0, H = mix(1.15, 1.35, t); k.sheet(n * 12, 9, (u, v) => { const f = u * n % 1, hem = .30 * Math.sin(Math.PI * f) ** .6; return [mix(-half, half, u), Y0 + .34 - hem * (1 - v) + v * H, zV + .05 * Math.sin(u * n * TAU) + v * .8]; }, (u, v) => [u * n, v * .9]); }
      m.use(N.rope); m.tube(Array.from({ length: 41 }, (_, i) => [mix(-half, half, i / 40), Y0 + .52, zV + .18]), .035, 6); yield 1;
      for (const s of [-1, 1]) { const e = s * half * 1.04, w = mix(.72, 1.9, t); m.use(N.canvas, 0); k.sheet(40, 20, (u, v) => { const tie = Math.exp(-(((v - .42) / .17) ** 2)), sp = w * (1 - .62 * tie) * (v > .42 ? .55 + .75 * (v - .42) / .58 : .8 + .25 * (.42 - v)); return [e - s * u * sp, v * (Y0 + .9), zV + .25 + .11 * Math.sin(u * 30) * (1 - tie * .5) + .2 * u]; }, (u, v) => [u * 4, .25 + v * .7]); m.use(N.rope, 0); const tx = e - s * w * .2; m.tube([[tx - s * w * .24, (Y0 + .9) * .42, zV + .55], [tx, (Y0 + .9) * .41, zV + .6], [tx + s * w * .3, (Y0 + .9) * .43, zV + .5]], .06, 6); yield 1; }
      for (const s of [-1, 1]) { m.use(N.log, 2); m.tube([[s * pole, 0, zV], [s * pole, Y0 + 1, zV]], .09, 10); m.use(N.canvas, 2); m.tube(Array.from({ length: 50 }, (_, i) => [s * pole + Math.cos(i * .8) * .09, i * .08, zV + Math.sin(i * .8) * .09]), .035, 4); }
      // the maypole, and lines of lamps from it
      m.use(N.log, 1); m.tube([[far, 0, -10], [far, 7.4, -10]], .11, 8); m.use(N.grass); m.tube(Array.from({ length: 21 }, (_, i) => [far + Math.cos(i / 20 * TAU) * 1.0, 6.1 + .10 * Math.sin(i * 2), -10 + Math.sin(i / 20 * TAU) * 1.0]), .17, 7); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, a2 = a + .5; m.use(N.canvas, i % 3); k.sheet(2, 14, (u, v) => [far + Math.cos(a + a2 * v * .15) * (.9 + 1.1 * v ** 1.5) + (u - .5) * .2, 6.0 - v * 5.0, -10 + Math.sin(a) * (.9 + 1.1 * v)], (u, v) => [u * .4 + .05, .8]); } yield 1;
      // other tents, lit from within
      for (const [u, z, R, h, kk] of [[.08, -13, 2.3, 2.3, 1], [.42, -24, 2.6, 2.6, 0], [.90, -16, 2.2, 2.2, 1], [.62, -28, 2.6, 2.7, 2], [.16, -25, 2.8, 2.8, 2], [1.06, -10, 2.0, 2.1, 2]]) { const x = X(u, z); m.use(N.canvas, kk); k.sheet(36, 6, (a, v) => [x + Math.cos(a * TAU) * R, v * h, z + Math.sin(a * TAU) * R], (a, v) => [a * 12, .9]); k.sheet(36, 6, (a, v) => { const q = R * 1.1 * (1 - v) ** 1.25 + .03; return [x + Math.cos(a * TAU) * q, h + v * R * 1.15, z + Math.sin(a * TAU) * q]; }, (a, v) => [a * 12, .9]); if (!lying || u > .2) m.use(N.lamp, .17); m.quad([x - R * .34, 0, z + R * 1.01], [x + R * .34, 0, z + R * 1.01], [x + R * .20, h * .88, z + R * 1.01], [x - R * .20, h * .88, z + R * 1.01]); m.use(N.log); m.tube([[x, h, z], [x, h + R * 1.15 + .8, z]], .035, 4); m.use(N.canvas, (kk + 2) % 3); m.quad([x, h + R * 1.15 + .8, z], [x + .9, h + R * 1.15 + .55, z], [x + .9, h + R * 1.15 + .5, z], [x, h + R * 1.15 + .3, z], [[.1, .9], [.3, .9], [.3, .9], [.1, .9]]); yield 1; }
      // the bonfire, and people standing round it, seen against it
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; m.use(N.log, i); k.log([bx + Math.cos(a) * 1.15, 0, bz + Math.sin(a) * 1.15], [bx + Math.cos(a + .3) * .12, 2.0 + .4 * r(), bz + Math.sin(a + .3) * .12], .10, 6); } m.use(M.coal); k.turn(bx, 0, bz, [[1.0, 0], [.7, .28], [0, .45]], 14); yield 1;
      for (const [dx, dz, h, w] of [[-2.9, 1.4, 1.62, .95], [-2.15, 1.9, 1.30, .85], [2.5, 1.2, 1.70, 1.0], [-4.3, -.6, 1.66, 1.05], [3.5, -.4, 1.58, .9], [1.5, -2.9, 1.68, 1], [-1.3, -3, 1.6, 1]]) { const x = bx + dx * mix(.72, 1, t), z = bz + dz; m.use(M.wood, 1); k.turn(x, 0, z, [[.30 * w, 0], [.25 * w, h * .35], [.19 * w, h * .58], [.25 * w, h * .78], [.10, h * .86], [.075, h * .88], [.125, h * .93], [.13, h * .99], [0, h * 1.07]], 10); }
    } };
  },

  below({ t, eye, X, lying }) {
    const W = mix(2.95, 4.6, t), per = 4.4, zs = [6.2, 1.8, -2.6, -7, -11.4], H = 2.25, rise = mix(1.75, 1.9, t), out = W + mix(3.4, 4.8, t), zE = -14, oz = mix(-.2, -1.6, t), ox = X(mix(.90, .835, t), oz), side = Math.max(out, ox + 1.7), shz = mix(0, -2.2, t), shx = X(mix(.10, .155, t), shz), r = rnd(41), cand = [[shx - .55, 1.62, shz + .55], [shx + .5, 2.42, shz + .5], [-W + .62, 1.06, 5.5], [W - .55, 1.10, -4.6], [-W + .7, 1.0, -5], [X(.66, -9), .95, -9]];
    return { fires: [[ox, 1.02, oz + 1.35, 5.5, .46, .66], ...cand.map((c, i) => lying && i < 2 ? [c[0], c[1] + .30, c[2], .7, 0, 0] : [c[0], c[1] + .30, c[2], 2.2, .10, .34]), [ox - 1.2, 1.7, oz + 3.2, 3, 0, 0]], emb: 1, turn: 1, blur: .58, lamps: [],
      lit: { uTop: .30, uSoft: [0, 3, 9, 9], uAmb: [.30, .05, .55, 0], uPour: [X(.47, -11), 9, -13.4, .955], uAxis: [0, .955, -.297], uPost: [1.8, -2.6, -7].flatMap(z => [[-W, z, .45, 0], [W, z, .45, 0]]), uFog: [.06, 9, .05, .2], uWet: .7, uAir: 1.3 }, *build(m, k) {
      m.use(M.floor); m.quad([-side, 0, zE], [side, 0, zE], [side, 0, 16], [-side, 0, 16]); m.use(N.brick, 1); for (const s of [-1, 1]) m.quad([s * side, 0, zE], [s * side, 0, 16], [s * side, 4.6, 16], [s * side, 4.6, zE]);
      // end wall with the stair coming down from the trapdoor
      m.quad([-side, 0, zE], [side, 0, zE], [side, 5, zE], [-side, 5, zE]); const sx = X(.47, -11); m.use(M.column, 1); for (let i = 0; i < 9; i++) m.box(sx - .95, i * .42, -10.4 - i * .42, sx + .95, i * .42 + .40, -10.0 - i * .42 - .02 + .05, .02); m.use(N.brick, 3); for (const s of [-1, 1]) m.box(sx + s * 1.1 - .14, 0, zE, sx + s * 1.1 + .14, 2.1, -10.1, .03); yield 1;
      // vaults: a barrel down the middle, low arches to the sides, ribs from pillar to pillar
      const arc = (hw, y, h, a) => [-Math.cos(a) * hw, y + Math.sin(a) * h], R = W - .34; m.use(N.brick, 2); k.sheet(20, 14, (u, v) => { const [x, y] = arc(R, H, rise, Math.PI * u); return [x, y + .10, mix(zE, 16, v)]; }, (u, v) => [v * 30, u * 7]); yield 1;
      const zc = [10.6, ...zs, zE]; for (const s of [-1, 1]) for (let i = 0; i < zc.length - 1; i++) { const a = zc[i + 1], b = zc[i], c = (a + b) / 2, hz = (b - a) / 2 - .34; for (const f of [-.34, .34]) { const x = s * W + f; m.use(N.brick, 4); for (let j = 0; j < 12; j++) { const [p, y0] = arc(hz, H - .2, 1.25, Math.PI * j / 12), [q, y1] = arc(hz, H - .2, 1.25, Math.PI * (j + 1) / 12); m.quad([x, y0, c + p], [x, y1, c + q], [x, 4.4, c + q], [x, 4.4, c + p]); } } k.sheet(12, 1, (u, v) => { const [p, y] = arc(hz, H - .2, 1.25, Math.PI * u); return [s * W + (v - .5) * .68, y, c + p]; }, (u, v) => [v * .68, u * 4]); m.use(N.brick, 1); k.sheet(10, 2, (u, v) => { const [x, y] = arc(1.7, H - .1, 1.1, Math.PI * u); return [s * (W + 1.72) + x, y, mix(a, b, v)]; }, (u, v) => [v * 4.4, u * 4]); yield 1; }
      for (const z of zs) { m.use(M.column, 2); k.sheet(20, 4, (u, v) => { const [x, y] = arc(R + .02, H, rise, Math.PI * u), a = (v - .5) * 2; return [x * (1 - .05 * (1 - a * a)), y - .20 * (1 - a * a) + .1, z + a * .30]; }, (u, v) => [u * 8, v * .8]); for (const s of [-1, 1]) { k.turn(s * W, 0, z, [[.62, 0], [.62, .22], [.52, .30], [.48, .40]], 8, false); k.turn(s * W, 0, z, [[.44, .36], [.42, 1.0], [.43, 1.72]], 14); k.turn(s * W, 0, z, [[.46, 1.70], [.50, 1.76], [.46, 1.82], [.60, 2.02], [.64, 2.08]], 14); m.box(s * W - .58, 2.06, z - .58, s * W + .58, 2.28, z + .58, .04); } yield 1; }
      // the oven: a brick dome with a fire in its mouth
      m.use(N.brick, 5); m.box(ox - 1.5, 0, oz - 1.3, ox + 1.5, .72, oz + 1.15, .05); k.sheet(20, 9, (u, v) => { const a = Math.PI * u, b = v * Math.PI / 2; return [ox - Math.cos(a) * 1.35 * Math.cos(b), .7 + Math.sin(b) * 1.45, oz - .15 + Math.sin(a) * 1.0 * Math.cos(b)]; }, (u, v) => [u * 4, v * 2]); m.box(ox - .42, 1.9, oz - .7, ox + .42, 4.6, oz + .1, .04);
      const mw = .62, mz = oz + 1.02, mo = Array.from({ length: 13 }, (_, i) => arc(mw, 1.02, .48, Math.PI * i / 12)); for (let i = 0; i < 12; i++) { m.use(N.lamp, .55); m.quad([ox + mo[i][0], .74, mz], [ox + mo[i + 1][0], .74, mz], [ox + mo[i + 1][0], mo[i + 1][1], mz], [ox + mo[i][0], mo[i][1], mz]); } m.use(M.column, 1); m.tube([[ox - mw - .08, .74, mz + .04], ...mo.map(p => [ox + p[0] * 1.13, 1.02 + (p[1] - 1.02) * 1.13, mz + .04]), [ox + mw + .08, .74, mz + .04]], .12, 7); m.use(N.log, 2); for (let i = 0; i < 5; i++) k.log([ox - .4 + i * .18, .80 + (i % 2) * .08, mz + .02], [ox - .3 + i * .15, .80, mz + .22], .055, 6); m.box(ox - 1.6, .70, oz + .95, ox + 1.6, .80, oz + 1.35, .02); yield 1;
      // shelves: jars, each a little different
      const jar = (x, y, z, s, q) => { m.use(N.clay, q % 5); const f = [[[.20, 0], [.27, .14], [.28, .34], [.20, .50], [.13, .56], [.16, .62], [.15, .64], [0, .64]], [[.17, 0], [.18, .40], [.14, .48], [.17, .52], [0, .53]], [[.12, 0], [.25, .20], [.24, .32], [.09, .50], [.07, .66], [.10, .70], [0, .70]]][q % 3]; k.turn(x, y, z, f.map(p => [p[0] * s, p[1] * s]), 11); if (q % 3 === 1) { m.use(N.cloth, 0); k.turn(x, y + .48 * s, z, [[.20 * s, -.02], [.18 * s, .05 * s], [0, .07 * s]], 10); } };
      const sw = mix(1.15, 1.7, t); m.use(N.log, 1); for (const s of [-1, 1]) m.box(shx + s * sw - .06, 0, shz - .15, shx + s * sw + .06, 3.0, shz + .75, .02); for (const h of [.55, 1.45, 2.25]) m.box(shx - sw, h - .07, shz - .15, shx + sw, h, shz + .78, .015); m.box(shx - sw - .1, 2.96, shz - .2, shx + sw + .1, 3.05, shz + .82, .02); let q = 3; for (const [h, s] of [[.55, 1.1], [1.45, .95], [2.25, .9], [0, .75]]) for (let x = -sw + .3; x < sw - .2; x += .50 + .12 * r()) { if (cand.some(c => Math.abs(c[0] - shx - x) < .22 && Math.abs(c[1] - h) < .4)) continue; jar(shx + x, h, shz + .32 + .15 * r(), s * (.85 + .25 * r()), q++); if (q % 5 === 0) yield 1; }
      for (const [x, z, s] of [[-W + .2, 4.9, 1.5], [W - .2, 3.4, 1.3], [W - .5, -3.9, 1.5], [-W + .1, -4, 1.6], [W - .9, -4.5, 1.2]]) jar(x, 0, z, s, q++); k.barrel(-W + .62, 0, 5.5, .46, 1.05); k.barrel(W - .55, 0, -4.6, .48, 1.1); k.barrel(-W + .7, 0, -5, .44, 1.0); k.barrel(X(.66, -9), 0, -9, .5, .95); yield 1;
      for (const c of lying ? cand.slice(2) : cand) k.candle(c[0], c[1] - (c[1] > 1.3 ? .17 : 0), c[2], .2 + (c[1] > 1.3 ? .07 : 0), .05);
      // roots that have found their way through the vault
      m.use(N.root); for (let i = 0; i < 26; i++) { const z = 7.5 - 15 * r(), x = (r() * 2 - 1) * R * .86, y = H + rise * Math.sqrt(1 - (x / R) ** 2), l = .45 + 1.25 * r() * r() + .15, a = r() * 9, n = 9; for (let b = 0; b < 2; b++) { const pts = Array.from({ length: n }, (_, j) => { const v = j / (n - 1); return [x + .16 * Math.sin(v * 5 + a) * v + b * .22 * v * Math.cos(a), y + .2 - v * l * (b ? .6 : 1), z + .14 * Math.cos(v * 4 + a) * v + b * .2 * v]; }); for (let j = 0; j < n - 1; j += 2) m.tube(pts.slice(j, j + 3), (.055 - .045 * j / n) * (b ? .6 : 1), 5); } if (i % 6 === 5) yield 1; }
      for (const s of [-1, 1]) for (const z of [4, -.4, -4.8]) m.tube(Array.from({ length: 12 }, (_, j) => { const u = j / 11, [x, y] = arc(R - .04, H, rise - .02, u * Math.PI * .45 + .1); return [s * x * -1, y, z + .5 * Math.sin(u * 7 + z)]; }), .06, 6);
    } };
  },

  feast({ t, eye, X, lying }) {
    const W = mix(3.9, -X(.03, 2.1), t), per = 4.2, // on a wide screen the round stands at the left edge: there it is wall, not window
      gate = [mix(.80, .95, t), 1.35, 5.3, 1.35], zE = -15.5, H = 8.6, tx = mix(2.2, W * .55, t), hw = .74, zA = -8.5, zB = 7.0, cz = [5.6, 2.2, -1.6, -5.6], r = rnd(53), sc = mix(.9, 1, t);
    return { fires: [-1, 1].flatMap(s => [[s * tx, 2.35, cz[0], .5, 0, 0], [s * tx, 2.35, cz[2], .5, 0, 0], [s * 1.9, 3.0, -12.6, .6, 0, 0]]), blur: .60,
      lit: { uSoft: [mix(-3, -6, t), 6.5, zE + .5, 9], uTop: .8, uAmb: [.04, .03, mix(.11, .20, t), 3.4], uSun: [-.80, lying ? .32 : mix(.40, .20, t), -.34], uGate: gate, uGate2: [-W, per], uPour: [6, 24, 22, .2], uRow: [0, 0, 0, 0], uFog: [.035, 9, .045, .10], uWet: 1.0, uAir: mix(.30, .55, t) }, *build(m, k) {
      m.use(N.marble, 1); m.quad([-W, 0, zE], [W, 0, zE], [W, 0, 18], [-W, 0, 18]); m.use(N.gate); m.quad([-W, 0, zE], [-W, 0, 18], [-W, H, 18], [-W, H, zE]); m.use(N.panel, 1); m.quad([W, 0, zE], [W, 0, 18], [W, H, 18], [W, H, zE]); k.sky(3, eye, zE - 2, -.06, .5, 1.2); yield 1;
      // three tall windows at the end
      const ws = [-1, 0, 1].map(i => i * mix(2.35, 4.0, t)), ww = mix(.82, 1.25, t), y0 = 1.9, y1 = mix(5.3, 5.9, t), rs = mix(1.2, 1.6, t), head = a => y1 + rs * Math.sin(a); m.use(N.panel, 1); const edges = [-W, ...ws.flatMap(x => [x - ww, x + ww]), W]; for (let i = 0; i < edges.length; i += 2) m.quad([edges[i], 0, zE], [edges[i + 1], 0, zE], [edges[i + 1], H, zE], [edges[i], H, zE]);
      for (const x of ws) { m.use(N.panel, 1); m.quad([x - ww, 0, zE], [x + ww, 0, zE], [x + ww, y0, zE], [x - ww, y0, zE]); const A = Array.from({ length: 13 }, (_, i) => Math.PI * i / 12); for (let i = 0; i < 12; i++) { const a = x - Math.cos(A[i]) * ww, b = x - Math.cos(A[i + 1]) * ww; m.quad([a, head(A[i]), zE], [b, head(A[i + 1]), zE], [b, H, zE], [a, H, zE]); } m.use(M.column, 1); m.tube([[x - ww, y0, zE + .1], ...A.map(a => [x - Math.cos(a) * ww, head(a), zE + .1]), [x + ww, y0, zE + .1]], .11, 7); m.box(x - ww - .25, y0 - .2, zE, x + ww + .25, y0, zE + .35, .04); m.use(N.cloth); m.box(x - .035, y0, zE - .1, x + .035, y1 + rs, zE - .02, .01); for (let y = y0 + 1; y < y1 + .5; y += 1) m.box(x - ww, y - .025, zE - .1, x + ww, y + .025, zE - .02, .01);
        // curtains, drawn back
        for (const s of [-1, 1]) { m.use(N.cloth, 0); k.sheet(14, 10, (u, v) => { const w = .22 + .34 * v ** 2.2 + .12 * (1 - v) ** 2; return [x + s * (ww + .30 - u * w), .25 + v * (y1 + rs - .1), zE + .30 + .07 * Math.sin(u * 22)]; }, (u, v) => [u * .6, v * 6]); } yield 1; }
      // ceiling, cornice, pilasters between the windows
      m.use(M.column, 2); k.sheet(14, 2, (u, v) => { const a = Math.PI * u; return [-Math.cos(a) * W, H - .1 + Math.sin(a) * 2.2, mix(zE, 18, v)]; }, (u, v) => [u * 9, v * 30]); for (const s of [-1, 1]) { m.box(s * W - .32, H - .45, zE, s * W + .32, H, 18, .09); for (let i = -4; i < 3; i++) { const z = (i + .5) * per; if (z < zE) continue; m.box(s * W - .26, 0, z - .36, s * W + .26, .5, z + .36, .05); m.box(s * W - .16, .5, z - .25, s * W + .16, H - .8, z + .25, .04); m.box(s * W - .28, H - .85, z - .36, s * W + .28, H - .45, z + .36, .05); } } m.box(-W, H - .45, zE, W, H, zE + .32, .08); yield 1;
      // two long tables under white cloth, and the high one across the end
      const laid = (x0, x1, z0, z1, y) => { m.use(N.cloth, 1); m.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]); const F = [[x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z1, x1, z0]]; for (const [a, b, c, d] of F) { const L = Math.hypot(c - a, d - b), nx = (d - b) / L, nz = -(c - a) / L, n = Math.max(10, L * 7 | 0); m.use(N.cloth, 0); k.sheet(n, 4, (u, v) => { const o = .09 * (1 - v) * (1 + .7 * Math.sin(u * L * 5.2) + .3 * Math.sin(u * L * 11.7)); return [mix(a, c, u) - nx * o, .06 + v * (y - .06), mix(b, d, u) - nz * o]; }, (u, v) => [u * L, v]); } };
      for (const s of [-1, 1]) laid(s * tx - hw, s * tx + hw, zA, zB, 1.10); yield 1;
      const ty = 1.5; m.use(N.marble, 1); m.box(-W + .5, 0, -14.6, W - .5, .2, -10.9, .03); m.box(-W + .8, .2, -14.6, W - .8, .4, -11.3, .03); laid(-Math.min(3.3, W - 1.2), Math.min(3.3, W - 1.2), -13.1, -12.1, ty); yield 1;
      // silver: branched candlesticks, cups, dishes, and bread
      const stick = (x, y, z, s) => { m.use(N.silver); k.turn(x, y, z, [[.16, 0], [.15, .03], [.05, .09], [.035, .2], [.07, .3], [.03, .4], [.03, .72], [.06, .78], [.03, .84]].map(p => [p[0] * s, p[1] * s]), 10); for (const a of [-1, 1]) for (const [d, h] of [[.34, .74], [.17, .86]]) m.tube([[x, y + .5 * s, z], [x + a * d * .6 * s, y + .45 * s, z], [x + a * d * s, y + .56 * s, z], [x + a * d * s, y + h * s - .04, z]], .017 * s, 5); for (const [d, h] of [[-.34, .62], [-.17, .74], [0, .86], [.17, .74], [.34, .62]]) { m.use(N.cloth); k.turn(x + d * s, y + h * s, z, [[.026, 0], [.024, .18 * s], [0, .18 * s]], 6); } };
      const cup = (x, y, z) => { m.use(N.silver); k.turn(x, y, z, [[.075, 0], [.02, .03], [.018, .12], [.065, .17], [.075, .28], [.06, .28]], 9); }, dish = (x, y, z, R) => { m.use(N.silver); k.turn(x, y, z, [[R * .5, 0], [R, .05], [R * .9, .06]], 12); };
      for (const s of [-1, 1]) for (const z of cz) { stick(s * tx, 1.10, z, sc); yield 1; } for (const s of [-1, 1]) for (let z = zB - .5; z > zA; z -= 1.05) for (const e of [-.45, .45]) { dish(s * tx + e, 1.10, z, .21); cup(s * tx + e * .55, 1.10, z + .30); } yield 1; for (const s of [-1, 1]) for (const z of [3.9, .3, -3.6]) { dish(s * tx, 1.10, z, .36); m.use(N.clay, 2); for (let i = 0; i < 5; i++) { const a = i * 1.26; k.turn(s * tx + Math.cos(a) * .17, 1.15, z + Math.sin(a) * .17, [[.07, 0], [.12, .06], [.09, .14], [0, .17]], 8); } k.turn(s * tx, 1.27, z, [[.08, 0], [.12, .06], [0, .16]], 8); }
      for (const s of [-1, 1]) stick(s * 1.9, ty, -12.6, 1.25); for (let i = -2; i <= 2; i++) { if (i) cup(i * .8, ty, -12.3); dish(i * .8, ty, -12.5, .2); } yield 1;
      // chairs along the walls' side of the tables, the tall one in the middle of the high table
      const seat = (x, z, s, face) => { m.use(M.gilt, 1); m.box(x - .30, .50, z - .30, x + .30, .60, z + .30, .03); for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(x + a * .25 - .035, 0, z + b * .25 - .035, x + a * .25 + .035, .5, z + b * .25 + .035, .01); m.box(x + face * .25 - .04, .6, z - .29, x + face * .25 + .04, 1.95 * s, z + .29, .03); m.use(M.velvet, 0); m.box(x + face * .20 - .04, .8, z - .20, x + face * .20 + .04, 1.75 * s, z + .20, .02); m.box(x - .24, .6, z - .25, x + .24, .68, z + .25, .03); };
      for (const s of [-1, 1]) for (let z = zB - .9; z > zA + .3; z -= 1.5) { seat(s * (tx + hw + .42), z, 1, s); } yield 1; chair(m, k, 0, .4, -13.75, 3, 1.12); yield 1; for (const s of [-1, 1]) chair(m, k, s * 1.75, .4, -13.7, 5, .88);
    } };
  },
};

// a small ship lying with its stern to us
function ship(m, k, x, z, s, seed) {
  const L = 11 * s, B = 1.5 * s, top = u => s * (1.15 + .95 * Math.max(0, .30 - u) / .30 + .9 * Math.max(0, u - .72) ** 1.5 * 4), beam = u => B * (u < .55 ? .80 + .36 * u : Math.sqrt(Math.max(0, 1 - ((u - .55) / .46) ** 2)));
  m.use(M.planks, seed); k.sheet(18, 12, (u, v) => { const a = (v - .5) * 2, h = Math.abs(a) ** 1.7; return [x + Math.sign(a) * beam(u) * Math.min(1, Math.abs(a) * 1.25) ** .6, -.5 + h * (top(u) + .5), z - u * L]; }, (u, v) => [v * 7, u * L]);
  const yd = s * .95; m.quad([x - B * .9, yd, z - .1], [x + B * .9, yd, z - .1], [x + B * .7, yd, z - L * .9], [x - B * .7, yd, z - L * .9]);
  // the stern: boards, a row of cabin windows, a carved rail
  const h0 = -.45, h1 = top(0), w0 = B * .50, w1 = B * .82; m.use(M.wood, 2); m.quad([x - w0, h0, z + .02], [x + w0, h0, z + .02], [x + w1, h1, z + .02], [x - w1, h1, z + .02]); for (let i = -1; i <= 1; i++) { m.use(M.gilt, 1); const c = x + i * .42 * s, y = h1 - .78 * s; m.box(c - .17 * s, y - .05 * s, z, c + .17 * s, y + .40 * s, z + .05, .01); m.use(N.lamp, .55); m.box(c - .125 * s, y, z + .04, c + .125 * s, y + .33 * s, z + .065, .005); }
  m.use(M.gilt, 0); m.tube([[x - w1, h1, z + .05], [x, h1 + .10 * s, z + .07], [x + w1, h1, z + .05]], .05 * s, 6); m.tube([[x - w1 * .92, h1 - .95 * s, z + .05], [x + w1 * .92, h1 - .95 * s, z + .05]], .035 * s, 5); for (const e of [-1, 1]) m.tube(Array.from({ length: 12 }, (_, i) => { const u = i / 11 * .98; return [x + e * beam(u) * 1.0, top(u) + .05, z - u * L]; }), .05 * s, 5);
  for (const [u, H, R] of [[.34, 9.5, .15], [.68, 8.2, .13]]) {
    const mz = z - u * L, T = H * s, b = beam(u); m.use(N.log, seed); m.tube([[x, yd, mz], [x, T * .6, mz], [x, T, mz]], R * s, 8);
    for (const [h, w] of [[.42, 1.9], [.66, 1.45]]) { const y = T * h + .6, e = w * s; m.use(N.log, 1); m.tube([[x - e, y, mz + .15], [x + e, y, mz + .15]], .06 * s, 6); m.use(N.cloth, 0); const n = 15; for (let i = 0; i < n - 1; i++) { const a = i / (n - 1) * 2 - 1, c = (i + 1) / (n - 1) * 2 - 1, q = v => .16 * s * (1 - .55 * v * v) * (1 + .22 * Math.sin(v * 17)); m.tube([[x + a * e * .94, y - .13 * s - q(a) * .4, mz + .20], [x + c * e * .94, y - .13 * s - q(c) * .4, mz + .20]], (q(a) + q(c)) / 2, 7); } m.use(N.rope, 2); for (const d of [-1, 1]) { m.tube([[x + d * e, y, mz + .15], [x, y + 1.5 * s, mz]], .018, 4); m.tube(k.sag([x + d * e, y, mz + .15], [x + d * b * .9, top(u), mz + .8], .2, 6), .016, 4); } }
    for (const d of [-1, 1]) { for (let i = -2; i <= 2; i++) m.tube([[x + d * b, top(u), mz + i * .30 * s], [x + d * .1, T * .80, mz]], .018, 4); for (let h = 1; h < 8; h++) { const v = h / 10; m.tube([[x + d * mix(b, .1, v), mix(top(u), T * .8, v), mz - .6 * s * (1 - v)], [x + d * mix(b, .1, v), mix(top(u), T * .8, v), mz + .6 * s * (1 - v)]], .011, 3); } }
    m.tube([[x, T * .97, mz], [x, top(.95), z - L * .97]], .018, 4);
  }
  m.use(N.log, seed); m.tube([[x, top(.9), z - L * .92], [x, top(1) + 1.3 * s, z - L * 1.28]], .10 * s, 7); m.use(M.iron); m.tube([[x - .2, h1, z - .1], [x - .2, 3.2 * s, z + .1]], .03, 5); k.lantern(x - .2, 3.2 * s, z - .9, 1.3 * s);
}
// a pot-bellied iron stove with its door ajar
function stove(m, k, x, z, up) { // on a step of bricks, higher where the table would hide it
  m.use(N.brick, 2); m.box(x - .95, 0, z - .8, x + .95, .10 + up, z + .95, .02); m.use(M.iron); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; m.tube([[x + Math.cos(a) * .48, .08, z + Math.sin(a) * .48], [x + Math.cos(a) * .36, .42, z + Math.sin(a) * .36]], .05, 6); }
  k.turn(x, 0, z, [[.34, .38], [.46, .44], [.58, .72], [.60, 1.02], [.50, 1.34], [.38, 1.52], [.46, 1.56], [.46, 1.63], [.40, 1.66], [.15, 1.70], [.15, 1.78]], 22); for (const [q, y] of [[.60, .66], [.62, 1.12], [.45, 1.44]]) k.turn(x, 0, z, [[q, y], [q + .03, y + .025], [q, y + .05]], 22); m.tube([[x, 1.7, z], [x, 3.2, z], [x, 6, z]], .135, 12); for (const y of [2.4, 3.7]) k.turn(x, 0, z, [[.15, y], [.17, y + .03], [.15, y + .07]], 14); k.turn(x - .22, 1.66, z + .1, [[.14, 0], [.17, .08], [.14, .18], [.05, .22], [.04, .26], [0, .27]], 12); m.tube([[x - .36, 1.84, z + .1], [x - .22, 2.06, z + .1], [x - .08, 1.84, z + .1]], .015, 4);
  m.box(x - .30, .62, z + .46, x + .30, 1.16, z + .62, .03); m.use(N.lamp, 1); m.quad([x - .23, .69, z + .625], [x + .23, .69, z + .625], [x + .23, 1.09, z + .625], [x - .23, 1.09, z + .625]); m.use(M.iron); for (let i = -2; i <= 2; i++) m.box(x + i * .09 - .012, .69, z + .62, x + i * .09 + .012, 1.09, z + .65, .004); m.box(x + .32, .62, z + .60, x + .37, 1.16, z + 1.10, .01);
}

// what scene.js asks for: one of them, laid out for this shape of screen
export const isHall = kind => kind in HALLS;
export function hallSet(kind, { asp, t, cam, table, Mesh }) {
  const X = (u, z) => (u * 2 - 1) * cam.tan * asp * (cam.eye[2] - z), W = X(1, 2), lying = asp > 1.3 && globalThis.innerHeight < 500, h = HALLS[kind]({ asp, t, eye: cam.eye, X, lying }), none = [0, 0, 0, 0], low = z => cam.eye[1] - (cam.eye[2] - z) * 2 * cam.tan * mix(.115, .10, t) + .12;
  for (const f of h.fires) if (f[1] < low(f[2])) f[4] = f[5] = 0; // a flame the table would hide only gives light: flames out of focus are drawn over everything
  const lit = { uSoft: [0, 6, -30, 10], uAmb: [.08, .08, .5, 0], uSun: [0, 1, 0], uPour: [0, 60, 0, 2], uAxis: [0, 1, 0], uRow: none, uGate: none, uGate2: [0, 0], uFog: none, uWet: 1, uAir: 0, uTop: 1, uPost: [], ...h.lit }, l = Math.hypot(...lit.uSun); lit.uSun = lit.uSun.map(v => v / l); lit.uPost = new Float32Array(24); (h.lit.uPost || []).forEach((p, i) => lit.uPost.set(p, i * 4));
  // a phone lying down has the round over the right of the picture: there the bright thing goes to the left instead, and everything with it
  const turn = lying && h.turn; if (turn) { for (const f of [...h.fires, ...(h.lamps || [])]) f[0] *= -1; if (h.warm) h.warm[0] *= -1; lit.uSoft[0] *= -1; lit.uSun[0] *= -1; lit.uPour[0] *= -1; for (let i = 0; i < 24; i += 4) lit.uPost[i] *= -1; }
  const S = { kind, own: true, fac: INDEX[kind], W, H: 7, vr: 4, zT: 0, dais: 1, zB: -15, hw: 1, sill: 0, spring: 1, rise: 1, colZ: [0, 0, 0, 0, 0, 0], cam, fires: h.fires, emb: h.emb || 0, table, box: null, motes: h.box, warm: h.warm || [0, -99, 0, 0], lamps: h.lamps || [], blur: h.blur, lit, nd: (cam.eye[1] - 1.18) / (cam.tan * 1.75), dust: [[-W, .3, -9], [W, 6.5, cam.eye[2] - 2.5]], mesh: null };
  S.build = function* () {
    const m = Mesh(), k = kit(m); yield* h.build(m, k); m.at(0, 0, 0); S.nScene = m.ni; if (turn) for (let V = m.verts, i = 0; i < V.length; i += 10) { V[i] *= -1; V[i + 3] *= -1; } yield 1;
    const { hw, y, lw } = table, far = table.far - .24, near = table.near - .6; m.use(M.planks); m.quad([-hw, y, far], [hw, y, far], [hw, y, near + 1], [-hw, y, near + 1]); m.box(-hw - .05, y - .16, far - .05, hw + .05, y - .004, far + .05, .03); m.use(10); m.quad([-lw, y + .006, far + .24], [lw, y + .006, far + .24], [lw, y + .006, near + .6], [-lw, y + .006, near + .6]); S.mesh = m;
  };
  return S;
}

/* ---------- the same hall without WebGL: the model itself, seen at a few thousand points and lit once in script; out of focus anyway ---------- */
const FLAT = { [M.wall]: [.19, .17, .165], [M.column]: [.23, .21, .19], [M.floor]: [.12, .11, .105], [M.wood]: [.13, .075, .042], [M.iron]: [.085, .07, .065], [M.velvet]: [.11, .012, .018], [M.planks]: [.10, .056, .03], [M.coal]: [.9, .35, .1], [N.water]: [.02, .03, .04], [N.snow]: [.62, .67, .74], [N.cloth]: [.66, .64, .61], [N.silver]: [.5, .52, .56], [N.rope]: [.15, .11, .07], [N.root]: [.10, .068, .042], [N.brick]: [.15, .095, .065], [N.grass]: [.045, .07, .026], [N.gate]: [.38, .355, .33], [N.log]: [.13, .083, .05], [N.fir]: [.22, .27, .31] };
const step = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); }, m3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
function flatSky(k, a, s) { // colour and brightness: the big shapes of `sky` above
  if (k < .5) return s < .022 ? [.5, .52, .9, .05] : [...m3(m3([1, .42, .22], [.62, .44, .62], step(.03, .09, s)), [.42, .55, .95], step(.08, .2, s)), mix(.42, .08, step(0, .2, s))];
  if (k < 1.5) { const tri = f => Math.abs(((f % 1) + 1) % 1 * 2 - 1), r = .06 + .17 * (.45 * tri(a * 1.35 + .18) + .35 * tri(a * 3.1 + .4) + .2 * tri(a * 7.3)); return s < .04 ? [.35, .55, .95, .05] : s < r ? [.62, .74, 1, .07 + .22 * step(0, .14, s)] : [.42, .6, .95, .2]; }
  if (k < 2.5) return s < .035 ? [.32, .6, .45, .05] : [...m3(m3([1, .66, .36], [.34, .62, .7], step(.04, .12, s)), [.16, .36, .66], step(.11, .24, s)), mix(.4, .045, step(0, .16, s))];
  return [...m3([1, .74, .46], [.62, .86, 1], step(.05, .22, s)), mix(.55, .28, step(0, .22, s))];
}
export function flatHall(S, tan, asp, hor) {
  if (!S.mesh) for (const _ of S.build()); // all at once: this picture is drawn once
  const L = { ...HALL_MOODS[S.kind] }, H = Math.round(Math.sqrt(52e3 / asp)), W = Math.round(H * asp), rows = Math.ceil(H * .36), e = S.cam.eye, V = S.mesh.verts, I = S.mesh.index, Z = new Float32Array(W * rows), T = new Int32Array(W * rows).fill(-1);
  const kx = W / 2 / (tan * asp), ky = H / 2 / tan, cy = hor * H, near = .4, pt = i => [V[i * 10] - e[0], V[i * 10 + 1] - e[1], e[2] - V[i * 10 + 2]];
  const fill = (a, b, c, id) => { const P = [a, b, c].map(p => [W / 2 + p[0] / p[2] * kx, cy - p[1] / p[2] * ky, 1 / p[2]]), [A, B, C] = P, ar = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (Math.abs(ar) < 1e-6) return;
    const y0 = Math.max(0, Math.ceil(Math.min(A[1], B[1], C[1]) - .5)), y1 = Math.min(rows - 1, Math.floor(Math.max(A[1], B[1], C[1]) - .5)), x0 = Math.max(0, Math.ceil(Math.min(A[0], B[0], C[0]) - .5)), x1 = Math.min(W - 1, Math.floor(Math.max(A[0], B[0], C[0]) - .5));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const u = x + .5, v = y + .5, w1 = ((u - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (v - A[1])) / ar, w2 = ((B[0] - A[0]) * (v - A[1]) - (u - A[0]) * (B[1] - A[1])) / ar; if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue; const z = A[2] + (B[2] - A[2]) * w1 + (C[2] - A[2]) * w2, q = y * W + x; if (z > Z[q]) { Z[q] = z; T[q] = id; } } };
  for (let i = 0; i < S.nScene; i += 3) { const p = [pt(I[i]), pt(I[i + 1]), pt(I[i + 2])], o = []; if (p.every(a => a[2] > near)) { fill(...p, i); continue; } for (let j = 0; j < 3; j++) { const a = p[j], b = p[(j + 1) % 3]; if (a[2] > near) o.push(a); if ((a[2] > near) !== (b[2] > near)) { const k = (near - a[2]) / (b[2] - a[2]); o.push(a.map((v, n) => mix(v, b[n], k))); } } for (let j = 2; j < o.length; j++) fill(o[0], o[j - 1], o[j], i); }
  let F = new Float32Array(W * rows * 3); const c = document.createElement("canvas"); c.width = W; c.height = rows; const x = c.getContext("2d"), im = x.createImageData(W, rows), D = im.data, l = S.lit, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const q = Math.hypot(...a) || 1; return a.map(v => v / q); };
  const arch = (z, y, [hw, sill, spring, rise]) => Math.abs(z) < hw * (y < spring ? 1 : 1 - ((y - spring) / rise) ** 2) && y > sill && y < spring + rise, wrap = (z, n) => ((z + n / 2) % n + n) % n - n / 2;
  for (let q = 0; q < W * rows; q++) {
    const id = T[q]; let out = [0, 0, 0]; if (id >= 0) {
      const d = 1 / Z[q], p = [(q % W + .5 - W / 2) / kx * d + e[0], (cy - (q / W | 0) - .5) / ky * d + e[1], e[2] - d], [a, b, g] = [I[id] * 10, I[id + 1] * 10, I[id + 2] * 10], A = [V[a], V[a + 1], V[a + 2]], u = [V[b] - A[0], V[b + 1] - A[1], V[b + 2] - A[2]], v = [V[g] - A[0], V[g + 1] - A[1], V[g + 2] - A[2]], w = p.map((t, n) => t - A[n]), uu = dot(u, u), uv = dot(u, v), vv = dot(v, v), wu = dot(w, u), wv = dot(w, v), de = uu * vv - uv * uv || 1, s1 = clamp((vv * wu - uv * wv) / de), s2 = clamp((uu * wv - uv * wu) / de), at = n => V[a + n] + (V[b + n] - V[a + n]) * s1 + (V[g + n] - V[a + n]) * s2;
      const m = V[a + 8], k = V[a + 9], tu = at(6), tv = at(7); let n = unit([at(3), at(4), at(5)]), alb = FLAT[m], moon = 0, fire = 0; if (dot(n, [e[0] - p[0], e[1] - p[1], e[2] - p[2]]) < 0) n = n.map(t => -t);
      if (m === M.gilt) alb = k < .5 ? [.5, .33, .11] : [.09, .052, .03]; else if (m === N.clay) alb = [[.28, .13, .06], [.06, .11, .08], [.33, .25, .16], [.12, .065, .04], [.1, .12, .17]][k | 0]; else if (m === N.canvas) alb = ((tu % 1) + 1) % 1 < .5 ? [[.42, .075, .05], [.05, .17, .11], [.48, .29, .08]][k | 0] : [.55, .47, .34];
      else if (m === N.panel) alb = k < .5 ? [.10, .085, .15] : [.38, .345, .315]; else if (m === N.marble) alb = (Math.floor(tu / 1.15) + Math.floor(tv / 1.15)) & 1 ? (k < .5 ? [.15, .14, .19] : [.38, .35, .32]) : k < .5 ? [.035, .03, .05] : [.13, .12, .11];
      else if (m === N.sky) { const o = flatSky(k, tu, tv); alb = o; moon = o[3] * 4; } else if (m === N.lamp) { alb = [1, .86, .62]; fire = k * 4; }
      else if (m === N.house) { const X = tu / 1.55, Y = tv / 1.95, f = (X - Math.floor(X)) * 1.55, h = (Y - Math.floor(Y)) * 1.95, r = Math.abs(Math.sin(Math.floor(X) * 12.9 + Math.floor(Y) * 78.2 + (k | 0) * 37) * 4375) % 1; if (Math.abs(f - .78) < .32 && Math.abs(h - 1.02) < .46) { if (r < .62 && k % 1 < .5) { alb = [1, .74, .4]; fire = 1.8; } else alb = [.035, .045, .07]; } else alb = [[.18, .145, .115], [.15, .095, .075], [.11, .125, .14], [.2, .17, .145]][(k | 0) % 4]; }
      else if (m === N.gate && arch(wrap(tu, l.uGate2[1]), p[1], l.uGate)) { alb = [1, .92, .8]; moon = 1.8; }
      let c3 = [0, 0, 0]; if (moon || fire) c3 = alb.slice(0, 3).map((t, i) => t * (moon * L.moon[i] + fire * L.fire[i]));
      else {
        const to = o => { const d = [o[0] - p[0], o[1] - p[1], o[2] - p[2]], r = Math.hypot(...d) || 1; return [d.map(t => t / r), r]; }, [wl, wd] = to(l.uSoft), rr = l.uSoft[3] ** 2; let sx = l.uAmb[0] + l.uAmb[1] * (n[1] * .5 + .5) + (Math.max(dot(n, wl), 0) * .9 + Math.max(dot(n, wl) * .5 + .5, 0) * .15) * rr / (wd * wd + rr) * l.uAmb[2], sf = 0, sp = .02;
        if (l.uAmb[3]) { const s = l.uSun; let on = p[2] < l.uGate2[0]; if (l.uGate[0]) { const z = (l.uGate2[0] - p[0]) / s[0]; on = arch(wrap(p[2] + s[2] * z, l.uGate2[1]), p[1] + s[1] * z, l.uGate); } if (on) sx += Math.max(dot(n, s), 0) * l.uAmb[3]; }
        for (const f of S.fires) { const [o, r] = to(f), b = dot(n, o); sf += (Math.max(b, 0) * .95 + Math.max(b * .5 + .5, 0) * .05) * f[3] / (r * r + .35) / (1 + r * r * .012) + .045 * f[3] / (r * r + 14); }
        let o = p; if (l.uRow[1]) { const X = Math.abs(p[0]), R = l.uRow; o = X < R[0] * .45 ? [p[0], p[1], p[2] - R[3]] : [X - (X > R[0] * 1.5 && l.uGate2[1] > 1 ? R[0] + l.uGate2[1] : R[0]), p[1], p[2] - R[2] - clamp(Math.floor((p[2] - R[2]) / R[1] + .5), 0, 4) * R[1]]; } const pl = unit([l.uPour[0] - o[0], l.uPour[1] - o[1], l.uPour[2] - o[2]]); sp += Math.max(dot(n, pl), 0) * step(l.uPour[3] - .006, l.uPour[3] + .02, dot(pl, l.uAxis));
        c3 = alb.map((t, i) => t * (sx * L.moon[i] + sf * L.fire[i] + sp * L.pour[i]) * .8);
      }
      const fog = (1 - Math.exp(-Math.max(d - l.uFog[1], 0) * l.uFog[2])) * l.uFog[0] * Math.exp(-Math.max(p[1], 0) * l.uFog[3]); out = c3.map((t, i) => t + fog * L.moon[i]);
    }
    F.set(out, q * 3);
  }
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 0], [0, 1]]) { const G = new Float32Array(F.length); for (let y = 0; y < rows; y++) for (let x = 0; x < W; x++) for (let k = -2; k <= 2; k++) { const q = (clamp(y + dy * k, 0, rows - 1) * W + clamp(x + dx * k, 0, W - 1)) * 3, o = (y * W + x) * 3, w = [.375, .25, .0625][Math.abs(k)]; for (let i = 0; i < 3; i++) G[o + i] += F[q + i] * w; } F = G; } // out of focus, as light is: before it is turned into paint
  for (let q = 0; q < W * rows; q++) { for (let i = 0; i < 3; i++) { let t = F[q * 3 + i] * (L.expo ?? .9); t = t * (2.51 * t + .03) / (t * (2.43 * t + .59) + .14); D[q * 4 + i] = 255 * clamp(t) ** .4545; } D[q * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); x.globalCompositeOperation = "lighter"; if (L.lamps) for (const [a, b, z, s] of S.lamps) { const d = e[2] - z, u = W / 2 + (a - e[0]) / d * kx, v = cy - (b - e[1]) / d * ky, r = Math.max(.9, s / d * ky), i = (v | 0) * W + (u | 0); if (u < 0 || u >= W || v < 0 || v >= rows || Z[i] > 1.03 / d) continue; const g = x.createRadialGradient(u, v, 0, u, v, r); g.addColorStop(0, `rgba(255,214,150,${.8 * L.lamps})`); g.addColorStop(1, "rgba(255,140,50,0)"); x.fillStyle = g; x.fillRect(u - r, v - r, r * 2, r * 2); }
  return { c, part: rows / H, cover: { quay: ["#14252b", "#0b161b"], gallery: ["#241f35", "#13101a"], snow: ["#182136", "#0c111b"], fair: ["#1b2816", "#0e160c"], below: ["#2c2014", "#16100b"], feast: ["#281e2b", "#151017"] }[S.kind], wood: { quay: "#382b20", gallery: "#281f2e", snow: "#50321b", fair: "#503117", below: "#3a2717", feast: "#403127" }[S.kind] };
}
