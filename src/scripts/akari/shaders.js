// 「熊本の灯り」の描画プログラム（WebGL2 / GLSL ES 3.00）
// 座標は x=東, y=高さ×EX, z=南。単位はkm。
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
#define EX 2.7
uniform sampler2D uHi,uHo,uNi,uNo,uLi,uNz,uSh,uMk;
uniform vec4 uBi,uBo,uBl,uBs;
uniform mat4 uVP; uniform vec3 uEye; uniform vec2 uRes; uniform float uT,uDay,uPx;
#define CURVE 4200.
float Y(vec2 p,float h){vec2 d=p-uEye.xz;return h*EX-dot(d,d)/CURVE;} // 地球の丸み（強調）
float edge(vec2 u,float w){vec2 a=min(u,1.-u);return smoothstep(0.,w,min(a.x,a.y));}
// 標高(km)と海岸からの距離(km)。lodは粗さ
vec2 hs(vec2 p,float km){
  vec2 u=(p-uBi.xy)*uBi.zw,o=(p-uBo.xy)*uBo.zw; float w=edge(u,.06),f=edge(o,.05);
  vec2 a=w<1.?textureLod(uHo,o,log2(max(km/.8,1.))).rg:vec2(0);
  a=vec2(a.x*f,mix(-3.,a.y,f));
  if(w>0.)a=mix(a,textureLod(uHi,u,log2(max(km/.2,1.))).rg,w);
  return a;}
`;

const SKY = `
uniform vec3 uZen,uMid,uHor,uGlo,uSunC,uSun,uAmb,uKey; uniform float uStar,uDip; uniform vec3 uSunV;
vec3 sky(vec3 d){
  float e=max(d.y+uDip,0.); vec3 c=mix(uHor,uMid,1.-exp(-e*17.)); c=mix(c,uZen,smoothstep(.02,.42,e));
  vec2 h=normalize(d.xz+1e-5),s=normalize(uSun.xz); float a=max(dot(h,s),0.);
  c+=uGlo*(.62*pow(a,9.)*exp(-e*21.)+.85*pow(a,60.)*exp(-e*9.));
  float m=max(dot(d,uSunV),0.); c+=uSunC*(.05*pow(m,60.)+.24*pow(m,900.));
  return c;}
float nz(vec2 p){return texture(uNz,p).r;}
float fbm(vec2 p){return nz(p)*.5+nz(p*2.03+.17)*.27+nz(p*4.1+.41)*.15+nz(p*8.3+.73)*.08;}
`;

export const FULL = `#version 300 es
out vec2 v; void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}`;

export const SKY_FS = HEAD + SKY + `
uniform mat4 uIVP; in vec2 v; out vec4 o;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  vec4 f=uIVP*vec4(v*2.-1.,1,1); vec3 d=normalize(f.xyz/f.w-uEye);
  vec3 c=sky(d); float el=d.y+uDip;
  c+=uSunC*5.*smoothstep(.999955,.999972,dot(d,uSunV));
  if(uStar>.01&&el>0.){ // 星
    vec2 s=vec2(atan(d.x,-d.z),asin(el))*vec2(1.,1.12);
    for(int k=0;k<2;k++){ float n=k==0?90.:210.; vec2 g=s*n,i=floor(g),q=fract(g)-.5; float r=h21(i+float(k)*17.);
      vec2 j=(vec2(h21(i+3.1),h21(i+7.7))-.5)*.7; float b=smoothstep(k==0?.90:.86,1.,r);
      float px=n/uPx*1.15; float t=.70+.30*sin(uT*(1.+r*3.)+r*90.);
      c+=mix(vec3(.75,.85,1.),vec3(1.,.9,.75),h21(i+9.))*b*b*b*smoothstep(px*1.9,0.,length(q-j))*t*uStar*(k==0?1.5:.6)*smoothstep(.06,.30,el);}
  }
  // 高い空のうすい雲。平らな雲の層を見上げる形なので、地平線に近いほど細く重なる
  if(el>.006){ vec2 h=normalize(d.xz),s=normalize(uSun.xz); vec2 q=mat2(.80,.60,-.60,.80)*d.xz/(el+.10)*.060+vec2(uT*.0004,uT*.00012);
    float big=fbm(q*.46+.13),n=fbm(q*vec2(1.25,2.0)+(big-.5)*.30+.37)*.70+fbm(q*vec2(4.6,6.2)+.71)*.30;
    float n2=fbm((q+s*.020)*vec2(1.25,2.0)+(big-.5)*.30+.37)*.70+fbm((q+s*.012)*vec2(4.6,6.2)+.71)*.30;
    float k=smoothstep(.50,.80,n+(big-.5)*.62)*smoothstep(.006,.075,el); float a=pow(max(dot(h,s),0.),3.)*exp(-el*2.2),lt=clamp(.42+(n-n2)*9.-smoothstep(.62,.95,n+(big-.5)*.62)*.35,0.,1.);
    vec3 lo=uMid*.95+uHor*.12+uGlo*(.10+.45*a),hi=uHor*.80+uGlo*(.50+1.6*a)+uSunC*.18*a; vec3 cc=mix(lo,hi,clamp(lt*1.05+a*.18,0.,1.)*clamp(uDay*2.6,0.,1.));
    c=mix(c,cc,k*mix(.14,.70,smoothstep(.1,.5,uDay))); }
  o=vec4(c,1);}`;

// 朝日の当たり方（山の影）。太陽が動いたときだけ描き直す
export const SHADOW_FS = HEAD + `
uniform vec3 uSun; in vec2 v; out vec4 o;
void main(){
  vec2 p=uBs.xy+v/uBs.zw; float h=hs(p,.6).x*EX; vec2 s=normalize(uSun.xz); float tn=uSun.y/length(uSun.xz);
  float vis=1.,t=.7; for(int i=0;i<26;i++){ float q=hs(p+s*t,.35+t*.09).x*EX; vis=min(vis,1.-smoothstep(0.,1.,(q-h-t*tn)/(.05+t*.030)+.35)); t*=1.19; }
  o=vec4(vis,0,0,1);}`;

export const LAND_VS = HEAD + `
uniform ivec2 uN; uniform vec2 uC; out vec4 w;
float warp(float s){float a=abs(s);return sign(s)*(96.*a+640.*pow(a,9.));}
float cell(float s){float a=abs(s);return 96.+5760.*pow(a,8.);}
void main(){
  ivec2 i=ivec2(gl_VertexID%uN.x,gl_VertexID/uN.x); vec2 s=vec2(i)/vec2(uN-1)*2.-1.;
  vec2 p=uC+vec2(warp(s.x),warp(s.y)); float km=max(cell(s.x)/float(uN.x),cell(s.y)/float(uN.y))*2.;
  float h=hs(p,km*.8).x; w=vec4(p.x,Y(p,h),p.y,h*EX); gl_Position=uVP*vec4(w.xyz,1);}`;

export const LAND_FS = HEAD + SKY + `
uniform vec3 uMoon; uniform float uLuna,uHaze,uSea,uWave,uGrid,uLamp; uniform vec2 uCur; uniform float uCurOn,uFocus;
in vec4 w; out vec4 o;
vec3 city(float g){return mix(vec3(1.,.50,.19),vec3(1.,.78,.50),smoothstep(.25,.9,g));}
void main(){
  vec3 V=w.xyz-uEye; float dist=length(V); vec3 rd=V/dist; vec2 p=w.xz;
  float foot=dist/uPx*2.2; vec2 H=hs(p,max(foot,.2));
  vec2 ui=(p-uBi.xy)*uBi.zw,uo=(p-uBo.xy)*uBo.zw; float wi=edge(ui,.06);
  vec4 n4=texture(uNo,uo); if(wi>0.)n4=mix(n4,texture(uNi,ui),wi); n4*=edge(uo,.04);
  vec4 li=texture(uLi,(p-uBl.xy)*uBl.zw)*edge(uo,.03);
  float cw=max(fwidth(H.y),.02),land=smoothstep(-cw,cw,H.y);
  float hill=smoothstep(.03,.30,H.x)*(.35+min(length(n4.xy)*2.6,1.)); vec4 d1=texture(uNz,p/11.3),d2=texture(uNz,p.yx/4.1+.37);
  vec2 dt=((d1.gb-.5)*1.15+(d2.bg-.5)*.80*smoothstep(110.,30.,dist))*hill;
  vec3 n=normalize(vec3(-n4.x*EX-dt.x,1.,-n4.y*EX-dt.y));
  float ao=clamp(.60+n4.z*.62+n4.w*.44+((d1.a-.5)*.55+(d2.a-.5)*.35)*hill,.10,1.5);
  float sh=mix(1.,texture(uSh,(p-uBs.xy)*uBs.zw).r,edge((p-uBs.xy)*uBs.zw,.03));
  // 地面の色：平野の田畑・森・阿蘇の草原・岩
  float gr=nz(p*.045+.3);
  vec3 alb=mix(vec3(.150,.165,.085),vec3(.040,.078,.046),smoothstep(.02,.16,H.x+(gr-.5)*.10));
  alb=mix(alb,vec3(.165,.175,.080),smoothstep(26.,9.,length(p-vec2(36.,-9.)))*smoothstep(.40,.62,H.x+(gr-.5)*.2)*.85);
  alb=mix(alb,vec3(.13,.115,.095),smoothstep(.95,1.45,H.x)*.7); alb*=.78+.5*gr;
  alb=mix(alb,vec3(.20,.20,.205),clamp(li.g*1.5,0.,.75));
  float night=1.-smoothstep(.30,.86,uDay); float dif=max(dot(n,uSun),0.)*sh, hemi=.55+.45*n.y, moon=pow(max(dot(n,uMoon),0.),1.4);
  vec3 col=alb*(uKey*dif+uAmb*hemi*ao)+alb*uAmb*moon*5.2*uLuna*ao*night;
  float rim=pow(1.-max(dot(n,-rd),0.),4.); col+=uGlo*rim*.05*ao+uSunC*rim*sh*.010*smoothstep(0.,.25,uSun.y+.12);
  float gl=li.g*li.g;
  col+=city(li.g)*(gl*.20+li.b*li.b*.045*uHaze)*(.25+alb*3.4)*night*uLamp*ao;
  // 海
  float wv=(nz(p*.9+uT*.010)-.5)+(nz(p*.37-uT*.006)-.5)*.8; float cosT=max(-rd.y,.0);
  float calm=.05+.22*smoothstep(4.,70.,dist)*0.; vec3 sn=normalize(vec3(wv*.10,1.,(nz(p*.7+.5+uT*.008)-.5)*.10));
  vec3 rr=reflect(rd,sn); rr.y=abs(rr.y)+.02-uDip; float fr=.03+.97*pow(1.-cosT,5.);
  vec3 sea=mix(uMid*.16+uZen*.18,vec3(.010,.055,.085),.35+.35*uDay)*(.45+uDay*.8); sea=mix(sea,sky(normalize(rr)),clamp(fr*1.05,0.,.94));
  vec2 dh=normalize(rd.xz); float st=0.,sb=0.,ww=0.;
  for(int i=0;i<10;i++){ float t=.4+float(i)*(.8+float(i)*.16); vec4 q=textureLod(uLi,(p+dh*t-uBl.xy)*uBl.zw,1.+float(i)*.16); float k=exp(-t*.15)*(1.+float(i)*.25); st+=q.r*q.r*k; sb+=q.g*q.g*k; ww+=k; }
  float su=dot(p,vec2(dh.y,-dh.x)),sv=dot(p,dh),rip=(.18+1.25*smoothstep(.36,.70,nz(vec2(su*.15,sv*.006+.2))*.55+nz(vec2(su*.47+.31,sv*.011))*.45))*(.55+.9*nz(vec2(su*.55,sv*.85+uT*.012)));
  sea+=vec3(1.,.62,.30)*(st/ww*.62*rip*rip+sb/ww*.035)*night*uLamp*clamp(fr*1.75+.012,0.,1.)*edge(uo,.05);
  vec2 az=normalize(uSun.xz); float side=dot(dh,vec2(az.y,-az.x)); float gm=exp(-side*side*mix(900.,260.,smoothstep(10.,60.,dist)*0.+.5))*max(dot(dh,az),0.); float gt=.30+1.5*pow(nz(vec2(dot(p,vec2(dh.y,-dh.x))*.9,dot(p,dh)*.35-uT*.012)),3.)*2.4; sea+=uSunC*gm*gt*.42*fr*smoothstep(.02,.09,uSun.y)+uGlo*gm*.25*smoothstep(.1,.4,uDay)*(1.-smoothstep(.7,1.,uDay));
  sea+=uHor*.05*smoothstep(-.9,0.,H.y); // 浅瀬
  col=mix(sea,col,land);
  // 灯りの波（起点から広がる輪）と、うっすらした等高線
  if(uWave>0.&&uWave<1.){ float r=length(p-vec2(-.8,1.1)),q=r-uWave*150.; float ring=exp(-q*q*.045)*(1.-uWave)*land;
    float hh=H.x*22.,ct=1.-smoothstep(0.,1.6,abs(fract(hh)-.5)/max(fwidth(hh),1e-4)); col+=vec3(.30,.62,1.)*ring*(.05+ct*.55)*(1.-.6*uDay); }
  if(uGrid>0.){ float hh=H.x*16.,ct=1.-smoothstep(.2,1.5,abs(fract(hh)-.5)/max(fwidth(hh),1e-4)); col+=vec3(.16,.42,.9)*ct*land*uGrid*.12*smoothstep(150.,50.,dist); }
  if(uCurOn>0.){ float r=length(p-uCur); col+=city(.6)*exp(-r*r*.010)*uCurOn*(.03+alb*1.1)*night; }
  if(uFocus>0.){ vec2 mk=texture(uMk,ui).rg*edge(ui,.01)*uFocus; col+=vec3(1.,.52,.17)*(.030+alb*1.9*ao*(.30+moon))*mk.r; col=mix(col,vec3(1.9,1.05,.42),mk.g*.85); }
  // 盆地の朝霧・雲海（高さのそろった雲の面を、視線が通り抜ける厚みで描く）
  vec2 ca=(p-vec2(36.8,-10.5))/vec2(11.5,13.); float cal=exp(-pow(dot(ca,ca),2.2)),hito=exp(-dot(p-vec2(9.,64.),p-vec2(9.,64.))/420.);
  float basin=max(max(cal,hito),.40*smoothstep(-40.,50.,p.x)),nn=nz(p*.041+uT*.0005)-.5;
  float top=(mix(.15,.66,cal)+mix(.10,.20,cal)*nn)*EX;
  if(top>w.w&&uDay>.02&&uSea>0.){ float thick=(top-w.w)/max(-rd.y-dist*2./CURVE,.05); vec2 q=p-rd.xz*min(thick,12.); float dn=fbm(q*.075+vec2(uT*.0012,uT*.0005)),d3=fbm(q*.075+normalize(uSun.xz)*.035+vec2(uT*.0012,uT*.0005));
    float a=1.-exp(-thick*(.06+1.25*smoothstep(mix(.44,.20,cal),mix(.70,.50,cal),dn))*basin); a*=smoothstep(.04,.42,uDay)*land*uSea;
    float lt=.72+.40*(dn-.45)+clamp((dn-d3)*2.6,-.20,.50), fw=pow(max(dot(rd,uSunV),0.),4.);
    vec3 cc=(uAmb*1.25+uHor*.40)*lt+uKey*.13*max(lt-.35,0.)*(.35+.65*sh)+uGlo*.34*fw; col=mix(col,cc,min(a,.97)); }
  // 空気のかすみ
  float fg=1.-exp(-dist*mix(.0019,.0036,uDay)*uHaze-pow(dist/mix(420.,230.,clamp(uHaze,0.,1.)),3.)-(dist*.0050*exp(-w.w*.55))*mix(.30,.9,uDay)*uHaze);
  // 真下を見るときは、太陽の向きの明るさを混ぜない。街の上は灯りの色にかすむ
  vec3 fd=normalize(vec3(rd.x,max(rd.y,-uDip)+.004,rd.z)); vec3 fc=mix(uHor*.9+uMid*.1,sky(fd),smoothstep(.30,.80,length(rd.xz)))*mix(.82,.96,uDay); fc=mix(fc,vec3(.33,.195,.092)*uLamp,clamp(li.a*li.a*1.05,0.,.56)*(1.-.4*smoothstep(80.,190.,dist))*night*min(uHaze,1.));
  col=mix(col,fc,fg);
  o=vec4(col,1);}`;

// 灯りの粒。uMorphで空へ舞い上がり、数字の形にそろう
export const DOT_VS = HEAD + `
layout(location=0) in vec2 aP; layout(location=1) in vec4 aS; layout(location=2) in vec4 aA; layout(location=3) in vec2 aB;
uniform vec3 uShape; uniform float uMorph,uLamp,uSize,uWave,uGate,uMirror,uHaze; uniform mat4 uPlane; uniform vec2 uCur; uniform float uCurOn;
out vec4 c; out float g2;
vec3 tint(float r){return r<.34?vec3(1.,.55,.22):r<.72?vec3(1.,.74,.42):r<.93?vec3(1.,.93,.80):vec3(.72,.86,1.);}
void main(){
  if(uMirror>0.){ // 水面にゆれる灯り
    vec2 d=normalize(uEye.xz-aP); float t=aS.x*aS.x; vec2 r=aP+d*(.15+t*11.)+vec2(-d.y,d.x)*(aS.z-.5)*(.1+t*.5); vec2 g=hs(r,.2);
    vec4 P=uVP*vec4(r.x,Y(r,0.)+.02,r.y,1); float f=max(P.w,.1),s=uSize*uPx/f*.045,m=max(s,1.2),tw=pow(.5+.5*sin(uT*(1.4+aS.y*3.)+aS.z*90.),3.);
    float I=(.25+1.4*aS.w*aS.w)*exp(-t*4.2)*tw*min(1.,s*s/(m*m))*uLamp*(1.-smoothstep(.34,.90,uDay))*exp(-f*.0046)*step(g.y,-.04)*uMirror;
    c=vec4(tint(aS.y),I); g2=0.; gl_Position=I<.004?vec4(2,2,2,1):P; gl_PointSize=m; return; }
  float h=hs(aP,.2).x; vec3 a=vec3(aP.x,Y(aP,h)+.05,aP.y); float far=length(a-uEye);
  float fly=step(aS.y,uGate); vec3 q=a; float e=0.;
  if(uMorph>0.&&fly>0.){
    float dl=aS.x*.45; e=clamp((uMorph-dl)/(1.-.45),0.,1.); e=e*e*e*(e*(e*6.-15.)+10.);
    vec2 s=aA.xy*uShape.x+aA.zw*uShape.y+aB*uShape.z;
    vec3 b=(uPlane*vec4(s,(aS.z-.5)*.05,1)).xyz;
    float k=sin(3.14159*e); float an=aS.z*6.283+e*3.5; q=mix(a,b,e)+vec3(cos(an),.9+aS.w,sin(an))*k*(3.+9.*aS.x);
    q+=vec3(sin(uT*1.3+aS.x*40.),cos(uT*1.1+aS.z*50.),0.)*.05*e;
  }
  vec4 P=uVP*vec4(q,1),N=uVP*vec4(q+normalize(uEye-q)*1.6,1); float d=max(P.w,.1); P.z=N.z/max(N.w,.1)*P.w;
  float big=pow(aS.x,60.); float tw=.80+.20*sin(uT*(.5+aS.z*2.2)+aS.x*80.);
  float s=uSize*uPx/d*(.030+.045*aS.y+.055*big); float m=max(s,1.35*uRes.y/uRes.y); float en=min(1.,s*s/(m*m));
  float wave=0.; if(uWave>0.&&uWave<1.){float r=length(aP-vec2(-.8,1.1))-uWave*150.; wave=exp(-r*r*.03)*(1.-uWave)*3.;}
  float cur=uCurOn*exp(-dot(aP-uCur,aP-uCur)*.014)*2.2;
  float night=1.-smoothstep(.34,.90,uDay);
  float I=(.10+.95*aS.w*aS.w*(.35+aS.y)+1.6*big)*tw*en*uLamp*(1.+wave+cur);
  I*=mix(night*exp(-far*mix(.0012,.0046,min(uHaze,1.))),1.05*mix(1.,.55,uDay),e);
  c=vec4(mix(tint(aS.z),vec3(1.,.80,.52),.65*e),I); g2=big;
  if(I<.004){gl_Position=vec4(2,2,2,1);gl_PointSize=1.;return;}
  gl_Position=P; gl_PointSize=min(m*(1.+big*2.2)*mix(1.,.86,e),42.);}`;
export const DOT_FS = `#version 300 es
precision highp float; in vec4 c; in float g2; out vec4 o;
void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;float f=exp(-r*3.4)*(1.-r);
  if(g2>.3)f+=.22*(exp(-abs(p.x)*24.)+exp(-abs(p.y)*24.))*(1.-r)*g2; o=vec4(c.rgb*c.a*f,0);}`;

// 県境・新幹線・道すじの光の線
export const LINE_VS = HEAD + `
layout(location=0) in vec4 aL; layout(location=1) in vec4 aM; // 点, 次の点 / 左右, 道のり, 弧の高さ, 次の点の弧の高さ
uniform float uW,uLift,uFlat; out vec3 k; out vec2 q;
void main(){
  float g=1.-uFlat; vec3 a=vec3(aL.x,Y(aL.xy,hs(aL.xy,.5).x*g)+uLift+aM.z,aL.y),b=vec3(aL.z,Y(aL.zw,hs(aL.zw,.5).x*g)+uLift+aM.w,aL.w);
  vec4 A=uVP*vec4(a,1),B=uVP*vec4(b,1); vec2 d=(B.xy/B.w-A.xy/A.w)*uRes; d=length(d)>1e-5?normalize(d):vec2(1,0);
  float s=uW*(1.+18./A.w); A.xy+=vec2(-d.y,d.x)*aM.x*s/uRes*2.*A.w; A.z-=.0012*A.w; k=vec3(aM.x,aM.y,length(a-uEye)); q=aL.xy; gl_Position=A;}`;
export const LINE_FS = HEAD + `
in vec3 k; in vec2 q; out vec4 o; uniform vec3 uCol; uniform vec4 uDash; uniform float uOp;
void main(){ // uDash: 描き終わりの位置, 走る光の位置, 光の長さ, 光の強さ
  float a=1.-smoothstep(.0,1.,abs(k.x)); a=a*a*(.55+.9*exp(-k.x*k.x*26.));
  float draw=1.-smoothstep(uDash.x-.004,uDash.x,k.y); float t=uDash.y-k.y; float run=t>0.?exp(-t/uDash.z):exp(t*900.);
  vec3 c=uCol*(.85+uDash.w*run*vec3(1.,.92,.8)); float tip=exp(-abs(uDash.x-k.y)*220.)*step(.001,uDash.x)*step(uDash.x,.999);
  o=vec4(c*a*draw*uOp*exp(-k.z*.0035)+uCol*tip*a*2.*uOp,0);}`;

export const DOWN_FS = `#version 300 es
precision highp float; uniform sampler2D uA; uniform vec2 uTx; uniform float uKnee; in vec2 v; out vec4 o;
vec3 s(vec2 d){vec3 c=texture(uA,v+d*uTx).rgb;return min(c,vec3(24.));}
void main(){vec3 c=s(vec2(0))*.125+(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125
  +(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2)))*.0625+(s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2)))*.03125;
  if(uKnee>0.){float l=max(c.r,max(c.g,c.b)); c*=l*l/(l*l+uKnee*uKnee);} o=vec4(c,1);}`;
export const UP_FS = `#version 300 es
precision highp float; uniform sampler2D uA; uniform vec2 uTx; uniform float uK; in vec2 v; out vec4 o;
vec3 s(vec2 d){return texture(uA,v+d*uTx).rgb;}
void main(){vec3 c=s(vec2(0))*.25+(s(vec2(-1,0))+s(vec2(1,0))+s(vec2(0,-1))+s(vec2(0,1)))*.125+(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.0625;o=vec4(c*uK,1);}`;
export const OUT_FS = `#version 300 es
precision highp float; uniform sampler2D uA,uB,uC2; uniform float uExp,uBloom,uWhite,uVig,uSeed,uRay; uniform vec2 uAsp,uSunP; in vec2 v; out vec4 o;
vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture(uA,v).rgb+texture(uB,v).rgb*uBloom; if(uRay>0.){ vec2 st=(uSunP-v)*uAsp; float far=length(st); vec3 r=vec3(0); float k=1.,sum=0.; float jt=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); for(int i=0;i<18;i++){ vec2 p=v+(uSunP-v)*(float(i)+jt)/18.*.92; r+=max(texture(uC2,p).rgb-.42,0.)*k; sum+=k; k*=.965; } c+=r/sum*uRay*(1.+uWhite*3.)*exp(-far*(2.2-uWhite*1.6)); }
  vec2 q=(v-.5)*uAsp; c*=1.-uVig*smoothstep(.25,1.15,length(q));
  // uWhite：太陽から光があふれて、画面いっぱいに満ちる（1で、ロゴの場面の始まりと同じ明るい水色）
  if(uWhite>0.){ float g=uWhite*uWhite,r=length((v-uSunP)*uAsp),w=mix(.04,1.5,g); c=c*(1.+g*5.)+mix(vec3(1.,.9,.74),vec3(.42,.72,1.),smoothstep(0.,.55,r+uWhite*.35))*exp(-r*r/(w*w))*g*7.; }
  c=pow(film(c*uExp),vec3(1./2.2)); c=mix(c,vec3(.96,.99,1.),smoothstep(.62,1.,uWhite));
  float n=fract(sin(dot(gl_FragCoord.xy+uSeed,vec2(12.9898,78.233)))*43758.5453)-.5; o=vec4(c+n*(1.5-uWhite)/255.,1);}`;
