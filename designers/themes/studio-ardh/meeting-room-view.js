/* A meeting room you can look around.
   Loaded and started by meeting-room.js. Geometry is meeting-room-geo.js, light is baked into
   pictures (meeting-room-tools/) and mixed here: three positions of the blinds by day, and the
   lamps. No libraries. If anything fails, the still picture stays on the page. */
window.MeetingView = function (root, base, query) {
  'use strict';
  var view = root.querySelector('.mr-view'), canvas = view.querySelector('canvas');
  var $$ = function (sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); };
  var G = window.MeetingGeo, LM = window.MeetingLight;
  var bar = window.getComputedStyle(root.querySelector('.mr-panel'));
  var gl = null;
  try { gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
  function fail(why) {
    root.classList.add('mr-failed');
    root.classList.remove('mr-live', 'mr-ready');
    if (window.console) console.warn('meeting room: ' + why);
  }
  if (!gl || !G || !LM) { fail(gl ? 'files missing' : 'no WebGL2'); return; }
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) { fail('no float render targets'); return; }
  root.classList.add('mr-live');

  var calmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var phone = window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;
  var M = G.M, NMAT = G.MATS.length, ROOM = G.ROOM, W = ROOM.W, L = ROOM.L, H = ROOM.H, PI = Math.PI;
  var num = function (v) { var s = String(Math.round(v * 1e6) / 1e6); return s.indexOf('.') < 0 && s.indexOf('e') < 0 ? s + '.' : s; };
  var vec = function (a) { return 'vec' + a.length + '(' + a.map(num).join(',') + ')'; };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var glide = function (v) { v = clamp(v, 0, 1); return v * v * v * (v * (v * 6 - 15) + 10); };

  /* ============ what can be chosen ============ */
  var CEILINGS = [
    { dark: [.028, .011, .0055], mid: [.078, .032, .0155], light: [.150, .069, .031], edge: [.29, .17, .085] },   // dark walnut
    { dark: [.055, .026, .009], mid: [.165, .088, .031], light: [.31, .185, .072], edge: [.40, .26, .11] },      // teak
    { dark: [.15, .105, .058], mid: [.30, .225, .135], light: [.46, .37, .24], edge: [.48, .38, .24] }           // pale oak
  ];
  /* ends: base, cloud, vein. middle: base, cloud, vein */
  var TABLES = [
    { e: [[.56, .46, .31], [.70, .61, .45], [.40, .29, .17]], c: [[.016, .012, .009], [.060, .043, .028], [.42, .34, .23]] },  // cream and black
    { e: [[.72, .71, .68], [.82, .81, .78], [.24, .24, .25]], c: [[.085, .087, .092], [.17, .17, .18], [.62, .61, .60]] },     // white and grey
    { e: [[.56, .46, .31], [.70, .61, .45], [.40, .29, .17]], c: [[.006, .028, .019], [.022, .085, .055], [.40, .52, .38]] }   // cream and green
  ];

  /* chair backs: the quilting only, the seats stay pale */
  var CHAIRS = [
    { quilt: [.058, .092, .148] },                             // blue
    { quilt: [.205, .062, .028] },                             // rust
    { quilt: [.092, .128, .082] }                              // sage
  ];
  /* standing height once inside; where the first move takes you */
  var EYE = 62, ENTRY = [92, 225];
  /* viewpoints: eye, yaw (0 looks at the shelf wall, positive turns right), pitch (up) */
  var VIEWS = {
    end:   { eye: [92.84, 48.63, 303.81], yaw: 0, pitch: 0 },                  // the first view, outside the room
    window:{ eye: [139, EYE, 224], yaw: -.62, pitch: -.10 },
    side:  { eye: [36, EYE, 18], yaw: 2.46, pitch: -.10 },
    table: { eye: [68, EYE, 207], yaw: .46, pitch: -.26 }
  };
  /* the day's white balance */
  var DAY = { exposure: 2.07, balance: [1.0, 1.0, 1.0], light: [.978, 1.0, 1.072], saturation: .975 };
  var FIT = { w: 949 / 1156, h: 711 / 1156 };                // half width and height of the matched view, at 1 inch

  var picked = function (kind) { var i = root.querySelector('input[name=mr-' + kind + ']:checked'); return i ? +i.value : 0; };
  var state = { view: 'end', time: 'day', ceiling: picked('ceiling'), table: picked('table'), chair: picked('chair'), blind: ROOM.blind.mid, lights: { chandelier: true, table: true, ceiling: true, shelf: true } };
  var cam = { eye: VIEWS.end.eye.slice(), yaw: 0, pitch: 0, shift: 0 };
  var evening = 0, ceil = CEILINGS[state.ceiling], table = TABLES[state.table], chair = CHAIRS[state.chair], tweens = {};
  var sw = [1, 1, 1, 1];                                       // chandelier, table lamps, ceiling light, shelf light
  var hot = 0, mark = { x: 0, z: 0, a: 0 }, grid = null, quality = 0;

  /* ============ shaders ============ */
  var COMMON =
    'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}';

  var VS = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;' +
    'layout(location=0)in vec3 aPos;layout(location=1)in vec3 aNrm;layout(location=2)in vec2 aUv;layout(location=3)in float aMat;layout(location=4)in vec2 aLit;' +
    'uniform mat4 uVP;uniform vec2 uMirrorY;uniform sampler2D uVert;uniform vec3 uDay,uDayTint,uLampTint;' +
    'out vec3 vW,vN,vE;out vec2 vUv,vLm;flat out int vMat,vChart;' +
    'uniform vec4 uSw;uniform vec3 uTint[4];' +
    'vec3 lampMix(vec3 all,vec3 f){vec3 a=f.r*uTint[0],b=f.g*uTint[1],c=f.b*uTint[2],d=max(0.,1.-f.r-f.g-f.b)*uTint[3];' +
    'return all*(a*uSw.x+b*uSw.y+c*uSw.z+d*uSw.w)/max(a+b+c+d,vec3(1e-4));}' +
    'vec3 at(int s,int layer){vec3 c=texelFetch(uVert,ivec2(s%' + LM.vertW + ',s/' + LM.vertW + '+layer*' + LM.vertH + '),0).rgb;return c*c*' + num(LM.max) + ';}' +
    'vec3 shareAt(int s){return texelFetch(uVert,ivec2(s%' + LM.vertW + ',s/' + LM.vertW + '+4*' + LM.vertH + '),0).rgb;}' +
    'void main(){vW=aPos;vN=aNrm;vUv=aUv;vMat=int(aMat+.5);vLm=aLit;vChart=aLit.y>=0.?1:0;vE=vec3(0.);' +
    'if(vChart==0){int s=int(aLit.x+.5);vE=(at(s,0)*uDay.x+at(s,1)*uDay.y+at(s,2)*uDay.z)*uDayTint+lampMix(at(s,3),shareAt(s))*uLampTint;}' +
    'vec3 p=aPos;p.y=p.y*uMirrorY.x+uMirrorY.y;gl_Position=uVP*vec4(p,1.);}';

  var FS = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;' +
    'in vec3 vW,vN,vE;in vec2 vUv,vLm;flat in int vMat,vChart;' +
    'uniform vec3 uEye,uDay,uDayTint,uLampTint,uAlb[' + NMAT + '],uEm[' + NMAT + '];' +
    'uniform sampler2D uFlat,uFloorTex,uTimber,uStone,uQuilt,uArt1,uArt2,uRefl,uReflTop;uniform samplerCube uEnv;' +
    'uniform vec2 uRes;uniform vec4 uClip;uniform float uPass,uEvening,uLamp,uHasTop;' +
    'uniform vec3 uWoodD,uWoodM,uWoodL,uWoodE,uStoneE[3],uStoneC[3],uChair;' +
    'uniform sampler2D uShare;uniform vec2 uBulb;uniform float uAmb,uPick;uniform int uHot;uniform vec3 uMark;' +
    'uniform vec4 uSw;uniform vec3 uTint[4];' +
    'vec3 lampMix(vec3 all,vec3 f){vec3 a=f.r*uTint[0],b=f.g*uTint[1],c=f.b*uTint[2],d=max(0.,1.-f.r-f.g-f.b)*uTint[3];' +
    'return all*(a*uSw.x+b*uSw.y+c*uSw.z+d*uSw.w)/max(a+b+c+d,vec3(1e-4));}' +
    'out vec4 o;' + COMMON +
    /* which touchable thing a point belongs to */
    'int thing(int m,vec3 p){' +
    'if(m==' + M.floor + ')return 1;' +
    'if(m==' + M.shelfled + '||(p.z<-.05&&p.x>2.&&p.x<56.))return 9;' +
    'if((distance(p.xz,vec2(13.4,62.5))<11.&&p.y>30.3&&p.y<54.)||(distance(p.xz,vec2(11.6,136.))<11.&&p.y>30.3&&p.y<54.))return 7;' +
    'if(m==' + M.timber + '||m==' + M.raftedge + ')return 2;' +
    'if(m==' + M.stonec + '||m==' + M.stoned + ')return 3;' +
    'if(m==' + M.quilt + '||m==' + M.leather + '||m==' + M.piping + ')return 4;' +
    'if(m==' + M.blind + ')return 5;' +
    'if(m==' + M.chandm + '||m==' + M.petal + '||m==' + M.chandbulb + ')return 6;' +
    'if(m==' + M.strip + '||m==' + M.coveled + '||m==' + M.downled + ')return 8;' +
    'return 0;}' +
    'vec3 lin(vec3 c){return pow(c,vec3(2.2));}' +
    'vec3 flatLight(){vec2 s=vLm/vec2(' + num(LM.flatW) + ',' + num(LM.flatH * 4) + ');' +
    'vec3 a=texture(uFlat,s).rgb,b=texture(uFlat,s+vec2(0.,.25)).rgb,c=texture(uFlat,s+vec2(0.,.5)).rgb,d=texture(uFlat,s+vec2(0.,.75)).rgb;' +
    'vec3 f=texture(uShare,vLm/vec2(' + num(LM.flatW) + ',' + num(LM.flatH) + ')).rgb;' +
    'return ((a*a*uDay.x+b*b*uDay.y+c*c*uDay.z)*uDayTint+lampMix(d*d,f)*uLampTint)*' + num(LM.max) + ';}' +
    /* the room as seen from its middle, corrected to the walls it lies on */
    'vec3 env(vec3 p,vec3 r,float lod){vec3 lo=vec3(-4.,-.1,-2.),hi=vec3(' + num(W + 4) + ',' + num(H + 1) + ',' + num(L + 8) + ');' +
    'vec3 q=clamp(p,lo+.5,hi-.5);vec3 ir=1./(r+vec3(1e-5));vec3 t=max((hi-q)*ir,(lo-q)*ir);float d=min(t.x,min(t.y,t.z));' +
    'return textureLod(uEnv,q+r*d-vec3(92.,66.,121.),lod).rgb;}' +
    'vec3 wood(vec2 uv,float lift){float g=texture(uTimber,uv).r;vec3 c=g<.5?mix(uWoodD,uWoodM,g*2.):mix(uWoodM,uWoodL,g*2.-1.);return c*lift;}' +
    /* bend the normal by a slope map laid along the surface coordinates */
    'vec3 bump(vec3 n,vec2 uv,vec2 slope){vec3 dp1=dFdx(vW),dp2=dFdy(vW);vec2 du1=dFdx(uv),du2=dFdy(uv);' +
    'vec3 p2=cross(dp2,n),p1=cross(n,dp1);vec3 T=p2*du1.x+p1*du2.x,B=p2*du1.y+p1*du2.y;float s=max(dot(T,T),dot(B,B));if(s<=0.)return n;' +
    'float k=inversesqrt(s);return normalize(n+(T*slope.x+B*slope.y)*k);}' +
    'float schlick(float nv,float f0){return f0+(1.-f0)*pow(1.-nv,5.);}' +
    'void main(){' +
    'if(dot(vW,uClip.xyz)<uClip.w)discard;' +
    'if(uPick>.5){o=vec4(float(thing(vMat,vW))/255.,0.,0.,1.);return;}' +
    'vec3 v=normalize(uEye-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;' +
    'float nv=clamp(dot(n,v),0.,1.);vec3 r=reflect(-v,n);' +
    'vec3 E=vChart==1?flatLight():vE;vec3 alb=uAlb[vMat],c=vec3(0.);float alpha=1.;' +
    'int m=vMat;' +
    /* ---- floor: polished marble in large tiles ---- */
    'if(m==' + M.floor + '||m==' + M.skirt + '){' +
    'vec2 q=m==' + M.floor + '?vec2(vW.x-5.,vW.z-1.5):vec2(vUv.x,vUv.y+7.);' +
    'vec3 t=lin(texture(uFloorTex,q/100.,-.4).rgb);' +
    'if(m==' + M.floor + '){vec2 g=abs(fract(q/25.+.5)-.5)*25.,w=fwidth(q);float line=max(1.-smoothstep(.02,.03+w.x,g.x),1.-smoothstep(.02,.03+w.y,g.y));t*=1.-.17*line;}' +
    'c=t*E*1.03;float F=schlick(nv,.045);' +
    'if(uPass<.5&&m==' + M.floor + '){vec2 s=gl_FragCoord.xy/uRes;vec2 wob=vec2(noise(vW.xz*.11)-.5,noise(vW.xz*.13+7.)-.5)*.0016;' +
    'vec3 rf=textureLod(uRefl,s+wob,.4).rgb*.74+textureLod(uRefl,s+wob*2.,2.6).rgb*.26;c=c*(1.-F)+rf*min(1.,F*2.1+.025);}' +
    'else c+=env(vW,r,2.)*F;}' +
    /* ---- painted and panelled surfaces ---- */
    'else if(m==' + M.grey + '){float a=noise(vW.xy*.23+vW.z*.19)*.6+noise(vW.zy*.9+vW.x*.8)*.3+noise((vW.xz+vW.y)*3.1)*.1;' +
    'alb*=.9+.2*a;c=alb*E+env(vW,r,4.5)*schlick(nv,.035);}' +
    'else if(m==' + M.cream + '||m==' + M.ceilp + '){c=alb*E+env(vW,r,5.)*schlick(nv,.018)*.6;}' +
    'else if(m==' + M.groove + '||m==' + M.slot + '||m==' + M.soil + '||m==' + M.exterior + '){c=alb*E;}' +
    /* ---- timber ---- */
    'else if(m==' + M.timber + '){vec2 uv=vec2(vUv.x/74.+.13*floor(vUv.y/55.5),vUv.y/37.);vec3 t=wood(uv,1.);c=t*E*1.05;' +
    'float F=schlick(nv,.05);vec3 rf;if(uHasTop>.5&&uPass<.5){vec2 s=gl_FragCoord.xy/uRes;float w=(texture(uTimber,uv*3.).r-.5)*.003;rf=textureLod(uReflTop,s+vec2(w,w*2.),.6).rgb*.7+textureLod(uReflTop,s,2.8).rgb*.3;}else rf=env(vW,r,1.4);' +
    'c+=rf*min(.7,F*1.5+.022);}' +
    'else if(m==' + M.raftedge + '){float g=texture(uTimber,vec2(vUv.x/60.,vUv.y/22.)).r;c=uWoodE*(.55+.9*g)*E+env(vW,r,2.)*schlick(nv,.04);}' +
    'else if(m==' + M.walnut + '){vec2 q=abs(n.y)>.6?vW.xz:vec2(vW.y,vW.x+vW.z);vec2 uv=vec2(q.x/70.,q.y/34.);float g=texture(uTimber,uv).r;' +
    'alb*=.5+1.15*g;c=alb*E+env(vW,r,1.8)*schlick(nv,.04);}' +
    'else if(m==' + M.sbtop + '){float g=texture(uTimber,vec2(vW.z/80.,vW.x/40.)).r;alb*=.55+g;c=alb*E+env(vW,r,.8)*schlick(nv,.06)*1.2;}' +
    /* ---- lacquer, metal, cut glass ---- */
    'else if(m==' + M.gloss + '||m==' + M.piping + '||m==' + M.frame + '){c=alb*E+env(vW,r,1.2)*schlick(nv,.045);}' +
    'else if(m==' + M.matte + '){alb*=.85+.3*noise(vW.xy*2.3+vW.z*1.7);c=alb*E+env(vW,r,4.5)*min(.07,schlick(nv,.02));}' +
    'else if(m==' + M.flute + '){float g=texture(uTimber,vec2(vW.y/60.,(vW.x+vW.z)/9.)).r;vec3 F=mix(vec3(.25,.215,.175),vec3(.9),pow(1.-nv,5.));c=env(vW,r,1.+g*1.5)*F*(.55+.9*g)+alb*E*.55;}' +
    'else if(m==' + M.brass + '){vec3 F=mix(vec3(.74,.55,.27),vec3(1.,.92,.74),pow(1.-nv,5.));c=env(vW,r,2.2)*F*.9+alb*E*.55;}' +
    'else if(m==' + M.metal + '||m==' + M.ring + '){vec3 F=mix(vec3(.55,.52,.47),vec3(1.),pow(1.-nv,5.));c=env(vW,r,1.)*F*.8+alb*E*.3;}' +
    'else if(m==' + M.crystal + '){vec2 f=vec2(vUv.x*26.+vUv.y*1.3,vUv.x*26.-vUv.y*1.3);vec2 id=floor(f),fr=fract(f)-.5;vec3 bn=normalize(n+vec3(fr.x,fr.y*.6,-fr.x)*1.7);' +
    'vec3 rr=reflect(-v,bn);float s=hash(id);c=env(vW,rr,.5)*(.28+.85*s)*vec3(1.,.9,.74)+alb*E*.45+vec3(1.,.6,.24)*uBulb.y*(.03+.3*pow(s,6.));}' +
    /* ---- stone ---- */
    'else if(m==' + M.stonec + '||m==' + M.stoned + '){bool dk=m==' + M.stoned + ';vec2 uv=vec2(vW.x/34.+.17,vW.z/68.);vec3 s=texture(uStone,dk?uv*1.25+.4:uv).rgb;' +
    'vec3 b=dk?uStoneC[0]:uStoneE[0],cl=dk?uStoneC[1]:uStoneE[1],ve=dk?uStoneC[2]:uStoneE[2];' +
    'alb=mix(b,cl,dk?s.r*s.r*.7:.2+.6*s.r);alb=mix(alb,ve,clamp(s.g*(dk?.75:.6),0.,1.));alb*=.95+.1*s.b;' +
    'c=alb*E*(dk?1.:1.12)+env(vW,r,.6)*min(dk?.22:.42,schlick(nv,.04)*.9);}' +
    /* ---- upholstery ---- */
    'else if(m==' + M.leather + '){vec3 q=vW*5.3;float g=noise(q.xy+q.z*.7)-.5,h=noise(q.zy*1.1+q.x)-.5;vec3 bn=normalize(n+vec3(g,h,g-h)*.16);' +
    'float rim=pow(1.-nv,3.);alb*=.96+.07*noise(vW.xz*.7+vW.y*.9);c=alb*E*(1.+.16*rim+.05*dot(bn-n,vec3(.5,.8,.3))*8.)+env(vW,reflect(-v,bn),3.6)*schlick(nv,.03);}' +
    'else if(m==' + M.quilt + '){vec2 uv=vUv/4.6;vec3 q=texture(uQuilt,uv,-.35).rgb;vec2 sl=(q.rg-.5)*2.;vec3 bn=bump(n,uv,sl*1.15);' +
    'float lift=dot(bn-n,normalize(vec3(.45,.8,.35)));float ao=q.b;' +
    'alb=uChair*(.95+.1*noise(vUv*7.));c=alb*E*clamp(1.+1.25*lift,.35,1.9)*mix(.5,1.1,ao)*(1.+.5*pow(1.-nv,3.))+env(vW,reflect(-v,bn),3.)*schlick(clamp(dot(bn,v),0.,1.),.035)*ao;}' +
    /* ---- things that give light ---- */
    'else if(m==' + M.shade + '){float p=abs(fract(vUv.x)-.5)*2.;float fold=.72+.42*smoothstep(.1,.95,p);float h=vUv.y;' +
    'c=uEm[m]*fold*(.62+.55*(1.-smoothstep(.15,1.,h)))*(.7+.3*nv)+alb*E*mix(1.,.35,min(1.,uEm[m].r*2.4))*fold;}' +
    'else if(m==' + M.strip + '||m==' + M.coveled + '||m==' + M.shelfled + '){c=uEm[m]+alb*E*mix(.95,.2,min(1.,uEm[m].r*1.5));}' +
    'else if(m==' + M.downled + '||m==' + M.lampbulb + '||m==' + M.chandbulb + '){c=uEm[m]+alb*E*mix(.6,.1,min(1.,uEm[m].r));}' +
    'else if(m==' + M.chandm + '||m==' + M.petal + '){vec3 F=m==' + M.petal + '?vec3(.78,.57,.26):vec3(.6,.4,.16);c=env(vW,r,1.2)*F*.8+F*E*.3+F*vec3(1.,.7,.36)*uBulb.x*(m==' + M.petal + '?.045:.015);}' +
    /* ---- soft furnishings of the window ---- */
    'else if(m==' + M.blind + '){float h=vUv.y,z=vUv.x,y=vW.y;' +
    'float weave=.9+.2*noise(vec2(z*9.,y*2.2))*noise(vec2(z*1.7,y*13.))*2.;float slub=.94+.12*noise(vec2(z*.35,y*3.));' +
    'float post=1.;float pz[6]=float[6](1.5,49.,96.5,146.5,194.,241.5);float mz[5]=float[5](25.5,72.7,121.5,170.2,217.7);' +
    'for(int i=0;i<6;i++)post*=1.-.30*(1.-smoothstep(2.2,6.5,abs(z-pz[i])));for(int i=0;i<5;i++)post*=1.-.13*(1.-smoothstep(.5,2.6,abs(z-mz[i])));' +
    'float opening=(1.-smoothstep(111.,115.,y))*smoothstep(24.,30.,y);' +
    'float stacked=1.-smoothstep(10.,18.,h+1.8*sin(z*.16)+.9*sin(z*.47));vec3 layers=mix(vec3(1.),vec3(.64,.55,.43),stacked);float fold=clamp(.84+.75*n.y,.34,1.18);' +
    'float seam=1.-.28*(1.-smoothstep(.05,.34,abs(fract((y-3.)/14.5)-.5)*14.5));' +
    'float gap=1.-smoothstep(.1,.75,min(min(abs(z-61.7),abs(z-121.6)),abs(z-181.7)));' +
    'vec3 through=uEm[m]*mix(.34,1.,opening)*mix(1.,post,opening)*layers*mix(1.,fold,stacked)*seam;' +
    'vec3 front=alb*(vec3(.13,.12,.105)*uDayTint*(uDay.x+uDay.y*.8+uDay.z*.65)+vec3(.27,.19,.112)*uLampTint*uAmb)*(.72+.28*abs(n.x))*fold*seam;' +
    'c=(through+front)*weave*slub+uEm[m]*gap*opening*.8;}' +
    'else if(m==' + M.sky + '){float y=vUv.y;vec3 day=mix(vec3(.80,.82,.86),vec3(1.12,1.14,1.16),smoothstep(-20.,60.,y));day=mix(day,vec3(.70,.78,.93),smoothstep(70.,210.,y));' +
    'float roofs=step(y,2.+30.*hash(vec2(floor(vUv.x/11.),4.))+5.*hash(vec2(floor(vUv.x/3.5),9.)));day=mix(day,vec3(.66,.68,.73),roofs*.22);' +
    'vec3 dusk=mix(vec3(.070,.040,.036),vec3(.008,.015,.038),smoothstep(-5.,75.,y));' +
    'vec2 cell=floor(vec2(vUv.x/2.3,y/1.8));float lit=step(.93,hash(cell))*roofs;vec3 night=mix(dusk,vec3(.005,.006,.010),roofs)+lit*vec3(.42,.25,.10)*(.3+hash(cell+3.));' +
    'c=mix(day*uEm[m].x,night,uEvening);}' +
    /* ---- the small things ---- */
    /* three narrow leaves along one twig, cut from a card: each its own olive, shaded deep in the clump */
    'else if(m==' + M.leaf + '){float k=floor(vUv.y*.5+.001),x=(vUv.y-2.*k-.5)*2.,s=vUv.x;float hit=0.,rib=0.,id=0.;' +
    'for(int i=-1;i<=1;i++){float fi=float(i),h=hash(vec2(k,fi+3.+floor(vW.y*.21))),from=i==0?.16:i<0?.02:.1+.18*h,lf=i==0?.84:.5+.34*h;' +
    'float a=(s-from)/lf;if(a<0.||a>1.||(i!=0&&h<.14))continue;' +
    'float mid=fi*(.1+(.34+.3*h)*a)+(h-.5)*.55*a*a,wid=.175*pow(sin(3.14159*clamp(a*.9+.03,0.,1.)),.9)*(1.-.3*a);float d=abs(x-mid);' +
    'if(d<wid){hit=1.;rib=1.-smoothstep(.01,.03,d);id=h;break;}}' +
    'if(hit<.5&&!(abs(x)<.032&&s<.4))discard;' +
    'float tone=hash(vec2(k*1.7,id*9.));vec3 g=mix(vec3(1.18,.8,.55),vec3(2.95,1.7,.8),tone*tone);g=mix(g,vec3(2.9,1.6,.7),step(.945,hash(vec2(k,id*31.)))*smoothstep(.35,1.,s));' +
    'alb*=g*(.8+.36*s)*(1.+.3*rib);' +
    'vec2 pot[5]=vec2[5](vec2(19.5,181.),vec2(15.5,35.),vec2(163.5,46.),vec2(161.5,17.5),vec2(163.,215.));float near=1e4;for(int i=0;i<5;i++)near=min(near,distance(vW.xz,pot[i]));' +
    'float open=clamp(near/11.+(vW.y-34.)/34.,0.,1.);float shade=mix(.8,1.3,open*open*(3.-2.*open));float own=hash(vec2(k*3.1,id*17.+floor((vW.x+vW.z)*.3)));alb*=.62+1.25*own*own;' +
    'vec3 up=normalize(vN),sun=normalize(vec3(.8,.55,.2));up*=dot(up,v)<0.?-1.:1.;float lit=dot(up,sun),day=1.-uEvening;' +
    'vec3 fill=vec3(.085,.072,.048)*(1.-.45*uEvening),L=E+fill;float pk=max(L.r,max(L.g,L.b));if(pk>.34)L*=(.34+(pk-.34)*.22)/pk;' +
    'c=alb*L*shade*(.9+.5*max(lit,0.))+alb*vec3(1.2,1.3,.45)*L*max(-lit,0.)*day*.6;' +
    'c+=vec3(.9,.85,.5)*pow(max(dot(reflect(-v,up),sun),0.),6.)*.045*shade*day+env(vW,r,4.)*min(.012,schlick(nv,.015))*shade;}' +
    'else if(m==' + M.art1 + '||m==' + M.art2 + '){vec3 a1=texture(uArt1,vUv,-.3).rgb,a2=texture(uArt2,vUv,-.3).rgb;vec3 t=lin(m==' + M.art1 + '?a1:a2);c=t*E*.37+env(vW,r,3.)*schlick(nv,.012);}' +
    'else if(m==' + M.book + '){float k=fract(vUv.x*1.9);alb*=.9+.1*step(.14,k);c=alb*E;}' +
    'else if(m==' + M.glass + '){float F=schlick(nv,.045);vec3 g=env(vW,r,0.)*min(1.,F*2.8+.07);float rim=pow(1.-nv,2.4);g+=vec3(.95,.9,.8)*rim*.15*(uLamp+.5*(1.-uEvening));' +
    'o=vec4(g,clamp(.04+rim*.5,0.,.7));return;}' +
    'else{c=alb*E+env(vW,r,3.)*schlick(nv,.035);}' +
    /* under the pointer: what can be touched lifts a little; on the floor, a ring where you would walk */
    'if(uPass<.5){if(uHot>1&&thing(m,vW)==uHot)c=c*1.28+vec3(.05,.036,.016)*(1.+uEvening);' +
    'if(m==' + M.floor + '&&uMark.z>0.){float d=distance(vW.xz,uMark.xy);' +
    'c*=1.-.6*uMark.z*(1.-smoothstep(.35,.9,abs(d-6.3)));' +
    'float ring=max(1.-smoothstep(.45,.95,abs(d-5.1)),1.-smoothstep(1.,1.5,d));c=mix(c,vec3(1.05,.88,.60),ring*uMark.z);}}' +
    'o=vec4(c,alpha);}';

  /* ---- full-screen passes ---- */
  var QVS = '#version 300 es\nlayout(location=0)in vec2 a;out vec2 q;void main(){q=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
  var COPY = '#version 300 es\nprecision highp float;uniform sampler2D uTex;uniform float uAlpha;in vec2 q;out vec4 o;void main(){o=vec4(textureLod(uTex,q,0.).rgb,uAlpha);}';
  var BLOOM = '#version 300 es\nprecision highp float;uniform sampler2D uTex;uniform vec2 uPx;uniform float uCut;in vec2 q;out vec4 o;' +
    'vec3 s(vec2 d){vec3 c=textureLod(uTex,q+d*uPx,0.).rgb;if(uCut>0.){float l=max(c.r,max(c.g,c.b));c*=max(l-uCut,0.)/max(l,1e-4);c=min(c,vec3(7.));}return c;}' +
    'void main(){vec3 c=s(vec2(0.))*.25+(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125+(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2)))*.0625;o=vec4(c,1.);}';
  var OUT = '#version 300 es\nprecision highp float;uniform sampler2D uTex,uB1,uB2,uB3;uniform float uExp,uGlow,uSat;uniform vec3 uBalance,uLight;in vec2 q;out vec4 o;' + COMMON +
    'void main(){vec3 c=textureLod(uTex,q,0.).rgb;c+=(textureLod(uB1,q,0.).rgb*.55+textureLod(uB2,q,0.).rgb*.30+textureLod(uB3,q,0.).rgb*.22)*uGlow;' +
    'c*=uExp*uBalance;vec2 d=q-.5;c*=1.-dot(d,d)*.20;' +
    /* straight up to a soft shoulder: the shadows stay as open as in a rendered interior */
    'float pk=max(c.r,max(c.g,c.b));if(pk>.60){float top=1.-.16/(pk-.20);c*=top/pk;c=mix(c,vec3(top),clamp((pk-top)*.11,0.,.7));}' +
    'c=pow(clamp(c,0.,1.),vec3(1./2.2));' +
    'c=mix(c,c*c*(3.-2.*c),.14);float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,uSat)*mix(vec3(1.),uLight,smoothstep(.3,.8,y));c+=(hash(gl_FragCoord.xy)-.5)/255.;o=vec4(c,1.);}';

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(vs, fs) {
    var p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var name = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name); }
    return { p: p, u: u };
  }

  /* ============ textures and targets ============ */
  var tex = {};
  function bitmap(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + ' ' + r.status);
      return r.blob();
    }).then(function (b) { return createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); });
  }
  function texture(im, repeat, mips) {
    var t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, im);
    var wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mips === 'none' ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips === true ? gl.LINEAR_MIPMAP_LINEAR : mips === 'none' ? gl.NEAREST : gl.LINEAR);
    if (mips === true) {
      gl.generateMipmap(gl.TEXTURE_2D);
      var an = gl.getExtension('EXT_texture_filter_anisotropic');
      if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    }
    return t;
  }
  function checkLight(im) {
    var c = document.createElement('canvas'); c.width = im.width; c.height = 1;
    var x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, Math.floor(LM.samples / LM.vertW), im.width, 1, 0, 0, im.width, 1);
    var d = x.getImageData(LM.samples % LM.vertW, 0, 1, 1).data;
    var n = d[0] * 65536 + d[1] * 256 + d[2];
    if (Math.abs(n - LM.samples) > 2) throw new Error('the baked light is older than the model: run meeting-room-tools/bake.js');
  }
  function target(w, h, opt) {
    opt = opt || {};
    var t = gl.createTexture(), f = gl.createFramebuffer(), depth = null, ms = null;
    var levels = opt.mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA16F, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, opt.mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    var out = { tex: t, fb: f, w: w, h: h, mips: !!opt.mips, ms: null, rb: [] };
    if (opt.samples > 1) {
      ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
      var col = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, col);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, opt.samples, gl.RGBA16F, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, col);
      out.ms = ms; out.rb.push(col);
    }
    if (opt.depth) {
      depth = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      if (opt.samples > 1) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, opt.samples, gl.DEPTH_COMPONENT24, w, h);
      else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      out.rb.push(depth);
    }
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('render target incomplete');
    return out;
  }
  function drop(t) {
    if (!t) return;
    gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); if (t.ms) gl.deleteFramebuffer(t.ms);
    t.rb.forEach(function (r) { gl.deleteRenderbuffer(r); });
  }

  /* ============ geometry ============ */
  var room, blinds = { vao: null, buf: [], count: 0 }, quad;
  function upload(g, into) {
    var vao = into.vao || gl.createVertexArray();
    gl.bindVertexArray(vao);
    var attrs = [[g.pos, 3, gl.FLOAT], [g.nrm, 3, gl.FLOAT], [g.uv, 2, gl.FLOAT], [g.mat, 1, gl.UNSIGNED_BYTE], [g.lit, 2, gl.FLOAT]];
    attrs.forEach(function (a, i) {
      var b = into.buf[i] || (into.buf[i] = gl.createBuffer());
      gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a[0], gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, a[1], a[2], false, 0, 0);
    });
    var ib = into.buf[5] || (into.buf[5] = gl.createBuffer());
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.index, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    into.vao = vao; into.count = g.index.length; into.groups = g.groups;
    return into;
  }
  var blindAt = null;
  function setBlinds() {
    if (blindAt !== null && Math.abs(blindAt - state.blind) < .05) return;
    blindAt = state.blind;
    upload(G.build({ only: 'blind', blind: blindAt }), blinds);
  }

  /* ============ cameras ============ */
  function basis(yaw, pitch) {
    var c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return { right: [c, 0, s], up: [-s * sp, cp, c * sp], ahead: [s * cp, sp, -c * cp] };
  }
  function matrix(eye, yaw, pitch, sx, sy, shift, jx, jy) {
    var near = 3, far = 1500, b = basis(yaw, pitch), right = b.right, up = b.up, back = [-b.ahead[0], -b.ahead[1], -b.ahead[2]];
    var P = [1 / sx, 0, 0, 0, 0, 1 / sy, 0, 0, jx, shift / sy + jy, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0];
    var dot = function (a, c) { return a[0] * c[0] + a[1] * c[1] + a[2] * c[2]; };
    var V = [right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0, -dot(right, eye), -dot(up, eye), -dot(back, eye), 1];
    var o = new Float32Array(16);
    for (var col = 0; col < 4; col++) for (var row = 0; row < 4; row++) for (var k = 0; k < 4; k++) o[col * 4 + row] += P[k * 4 + row] * V[col * 4 + k];
    return o;
  }
  function lens() {
    /* a wide page keeps the matched view's height and shows more of the sides, up to a point;
       a tall screen gives up some of the sides before showing much more floor and ceiling */
    var a = canvas.width / canvas.height;
    var sy = a < 1.2 ? Math.min(1.0, Math.max(FIT.h, (a < 1 ? .60 : .74) / a)) : Math.min(FIT.h, Math.max(.575, 1.12 / a), 1.42 / a);
    /* with the choices laid over the foot of the picture, take in a little more floor */
    var over = (bar.position === 'absolute' || bar.position === 'fixed') && bar.visibility !== 'hidden';   // choices lying over the picture
    if (over) sy = Math.min(sy * 1.06, 1.43 / a);
    return { sx: sy * a, sy: sy, lift: over ? sy * .055 : 0 };
  }

  /* ============ drawing ============ */
  var prog, copyProg, bloomProg, outProg, T = {}, cube = {};
  var ALWAYS = ['floor', 'wallA', 'wallW', 'wallB', 'wallD', 'ceil', 'sky', 'furn', 'detail', 'plant1', 'plant4', 'chand'];

  function lighting() {
    var d = 1 - evening, b = state.blind, B = ROOM.blind;
    var up = b > B.mid ? (b - B.mid) / (B.up - B.mid) : 0, down = b < B.mid ? (B.mid - b) / (B.mid - B.down) : 0;
    var day = [up, 1 - up - down, down];
    var dayTint = [mix(.030, 1.0, d), mix(.045, 1.0, d), mix(.095, 1.0, d)];
    var lampK = mix(1.12, .82, d);
    var lampTint = [lampK, lampK, lampK];
    var em = new Float32Array(NMAT * 3);
    var set = function (name, c, k) { var i = M[name] * 3; em[i] = c[0] * k; em[i + 1] = c[1] * k; em[i + 2] = c[2] * k; };
    var lamp = mix(1, .92, d);
    set('strip', [.98, .79, .54], lamp * sw[2]);
    set('coveled', [1.5, 1.08, .62], lamp * sw[2]);
    set('shelfled', [1.7, 1.1, .52], lamp * sw[3]);
    set('downled', [13, 10, 6.2], lamp * sw[2]);
    set('lampbulb', [6.5, 4.1, 1.9], lamp * sw[1]);
    set('chandbulb', [10, 7.2, 3.8], lamp * sw[0]);
    set('shade', [.42, .245 - .02 * evening, .080 - .012 * evening], lamp * sw[1]);
    set('sky', [.34, .34, .34], d);
    var open = day[0] + day[1] * .96 + day[2] * .9;
    /* what comes through the cloth: daylight, or a trace of dusk */
    set('blind', [.255 * d * open + .004, .245 * d * open + .006, .228 * d * open + .014], 1);
    var level = .35 * sw[0] + .12 * sw[1] + .45 * sw[2] + .08 * sw[3];
    var bright = lamp * mix(.85, 1.1, evening);
    return { day: day, dayTint: dayTint, lampTint: lampTint, em: em, lamp: bright * level, bulb: [bright * sw[0], bright * sw[1]], amb: .4 * sw[0] + .6 * sw[2], level: level, dayness: d };
  }

  function bindScene(l, vp, eye, pass, mirror, clip, res) {
    var u = prog.u;
    gl.useProgram(prog.p);
    gl.uniformMatrix4fv(u.uVP, false, vp);
    gl.uniform2fv(u.uMirrorY, mirror);
    gl.uniform4fv(u.uClip, clip);
    gl.uniform3fv(u.uEye, eye);
    gl.uniform3fv(u.uDay, l.day); gl.uniform3fv(u.uDayTint, l.dayTint); gl.uniform3fv(u.uLampTint, l.lampTint);
    gl.uniform3fv(u.uEm, l.em);
    gl.uniform1f(u.uPass, pass); gl.uniform1f(u.uEvening, evening); gl.uniform1f(u.uLamp, l.lamp);
    gl.uniform4fv(u.uSw, sw); gl.uniform2fv(u.uBulb, l.bulb); gl.uniform1f(u.uAmb, l.amb); gl.uniform3fv(u.uChair, chair.quilt);
    gl.uniform1i(u.uHot, hot); gl.uniform3f(u.uMark, mark.x, mark.z, mark.a); gl.uniform1f(u.uPick, 0);
    if (u.uRes) gl.uniform2fv(u.uRes, res);
    gl.uniform3fv(u.uWoodD, ceil.dark); gl.uniform3fv(u.uWoodM, ceil.mid); gl.uniform3fv(u.uWoodL, ceil.light); gl.uniform3fv(u.uWoodE, ceil.edge);
    gl.uniform3fv(u.uStoneE, [].concat.apply([], table.e)); gl.uniform3fv(u.uStoneC, [].concat.apply([], table.c));
  }
  var SAMPLERS = ['uFlat', 'uVert', 'uFloorTex', 'uTimber', 'uStone', 'uQuilt', 'uArt1', 'uArt2', 'uRefl', 'uReflTop', 'uEnv', 'uShare'];
  function bindTextures(refl, reflTop, env) {
    var list = [tex.flat, tex.vert, tex.floor, tex.timber, tex.stone, tex.quilt, tex.art1, tex.art2, refl, reflTop];
    for (var i = 0; i < list.length; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, list[i]); }
    gl.activeTexture(gl.TEXTURE0 + 10); gl.bindTexture(gl.TEXTURE_CUBE_MAP, env);
    gl.activeTexture(gl.TEXTURE0 + 11); gl.bindTexture(gl.TEXTURE_2D, tex.share);
  }
  function range(r) { gl.drawElements(gl.TRIANGLES, r[1], gl.UNSIGNED_INT, r[0] * 4); }
  /* leave: groups not to draw */
  function drawRoom(leave, withBlinds) {
    gl.bindVertexArray(room.vao);
    ALWAYS.forEach(function (n) { if (!leave[n] && room.groups[n]) range(room.groups[n]); });
    if (withBlinds) { gl.bindVertexArray(blinds.vao); range(blinds.groups.blind); }
    gl.bindVertexArray(null);
  }
  function drawGlass() {
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.bindVertexArray(room.vao); range(room.groups.glass); gl.bindVertexArray(null);
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
  function hidden(eye) {
    var o = {};
    if (eye[2] > L - .6) o.wallD = true;
    if (eye[0] > W - .6) o.wallW = true;
    if (eye[0] < .6) o.wallA = true;
    if (eye[2] < .6) o.wallB = true;
    return o;
  }

  /* the room seen from its middle, for reflections */
  var FACES = [[1, 0, 0, 0, -1, 0], [-1, 0, 0, 0, -1, 0], [0, 1, 0, 0, 0, 1], [0, -1, 0, 0, 0, -1], [0, 0, 1, 0, -1, 0], [0, 0, -1, 0, -1, 0]];
  function faceMatrix(f, eye) {
    var d = f.slice(0, 3), up = f.slice(3), s = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]];
    var u = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]];
    var dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
    var V = [s[0], u[0], -d[0], 0, s[1], u[1], -d[1], 0, s[2], u[2], -d[2], 0, -dot(s, eye), -dot(u, eye), dot(d, eye), 1];
    var n = 2, far = 900, P = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, (far + n) / (n - far), -1, 0, 0, 2 * far * n / (n - far), 0];
    var o = new Float32Array(16);
    for (var col = 0; col < 4; col++) for (var row = 0; row < 4; row++) for (var k = 0; k < 4; k++) o[col * 4 + row] += P[k * 4 + row] * V[col * 4 + k];
    return o;
  }
  function makeCube() {
    var n = phone ? 128 : 256;
    cube.n = n; cube.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, cube.tex);
    gl.texStorage2D(gl.TEXTURE_CUBE_MAP, Math.log2(n) + 1, gl.RGBA16F, n, n);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    cube.empty = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, cube.empty);
    gl.texStorage2D(gl.TEXTURE_CUBE_MAP, 1, gl.RGBA16F, 4, 4);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    cube.fb = gl.createFramebuffer(); cube.depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, cube.depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, n, n);
  }
  function captureEnv() {
    var l = lighting(), eye = [92, 66, 121];
    /* drawn twice: the second time, surfaces in it reflect the first */
    for (var turn = 0; turn < (cube.ready ? 1 : 2); turn++) {
      var other = cube.ready || turn ? cube.copy : cube.empty;
      gl.bindFramebuffer(gl.FRAMEBUFFER, cube.fb);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, cube.depth);
      gl.viewport(0, 0, cube.n, cube.n);
      gl.enable(gl.DEPTH_TEST);
      for (var i = 0; i < 6; i++) {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, cube.tex, 0);
        gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        bindTextures(null, null, other);
        bindScene(l, faceMatrix(FACES[i], eye), eye, 1, [1, 0], [0, 0, 0, -1e9], [cube.n, cube.n]);
        gl.uniform1f(prog.u.uHasTop, 0);
        drawRoom({}, true);
      }
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, cube.tex); gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
      var swap = cube.tex; cube.tex = cube.copy; cube.copy = swap;
    }
    cube.ready = true;
  }

  var samples = 0, jitterAt = 0, envStale = true, lastEnv = 0;
  var RUN = phone ? 10 : 16;
  function halton(i, b) { var f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }

  function sizeTargets() {
    var cw = view.clientWidth, ch = view.clientHeight;
    if (!cw || !ch) return false;
    var budget = (phone ? 1.25e6 : 2.4e6) * (quality > 1 ? .55 : 1);
    var dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(budget / (cw * ch)));
    var w = Math.max(2, Math.round(cw * dpr)), h = Math.max(2, Math.round(ch * dpr));
    if (canvas.width === w && canvas.height === h && T.scene && T.quality === quality) return true;
    canvas.width = w; canvas.height = h;
    Object.keys(T).forEach(function (k) { if (k !== 'quality') drop(T[k]); }); T = { quality: quality };
    var can = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES);
    var ms = quality > 1 ? 0 : Math.min(phone ? 2 : 4, can && can.length ? can[0] : 0);
    T.scene = target(w, h, { depth: true, samples: ms });
    T.sum = target(w, h);
    var k = quality > 1 ? .33 : quality ? .45 : phone ? .5 : .75;
    T.refl = target(Math.round(w * k), Math.round(h * k), { depth: true, mips: true });
    if (!phone && !quality) T.top = target(Math.round(w * .5), Math.round(h * .5), { depth: true, mips: true });
    [2, 4, 8, 16].forEach(function (d) { T['b' + d] = target(Math.max(1, w >> Math.log2(d)), Math.max(1, h >> Math.log2(d))); });
    samples = 0;
    return true;
  }

  function full(p, to, w, h) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, w, h);
    gl.useProgram(p.p); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
  }
  function one(unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }

  function render() {
    var l = lighting(), s = lens(), eye = cam.eye, leave = hidden(eye);
    var jx = 0, jy = 0;
    if (samples) { jx = (halton(samples, 2) - .5) * 2 / canvas.width; jy = (halton(samples, 3) - .5) * 2 / canvas.height; }
    var vp = matrix(eye, cam.yaw, cam.pitch, s.sx, s.sy, cam.shift - s.lift, jx, jy);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);

    /* what the polished floor sees */
    function reflect(t, mirror, clip, skip) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, t.w, t.h);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      bindTextures(null, null, cube.copy);
      bindScene(l, vp, [eye[0], eye[1] * mirror[0] + mirror[1], eye[2]], 1, mirror, clip, [t.w, t.h]);
      gl.uniform1f(prog.u.uHasTop, 0);
      var o = {}; Object.keys(leave).forEach(function (k) { o[k] = true; }); skip.forEach(function (k) { o[k] = true; });
      drawRoom(o, true);
      gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.generateMipmap(gl.TEXTURE_2D);
    }
    reflect(T.refl, [-1, 0], [0, 1, 0, .05], ['floor']);
    if (T.top) reflect(T.top, [-1, 2 * H], [0, -1, 0, -(H - .5)], ['ceil']);

    gl.bindFramebuffer(gl.FRAMEBUFFER, T.scene.ms || T.scene.fb); gl.viewport(0, 0, T.scene.w, T.scene.h);
    gl.clearColor(.004, .004, .004, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    bindTextures(T.refl.tex, T.top ? T.top.tex : null, cube.copy);
    bindScene(l, vp, eye, 0, [1, 0], [0, 0, 0, -1e9], [T.scene.w, T.scene.h]);
    gl.uniform1f(prog.u.uHasTop, T.top ? 1 : 0);
    drawRoom(leave, true);
    drawGlass();
    if (T.scene.ms) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.scene.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.scene.fb);
      gl.blitFramebuffer(0, 0, T.scene.w, T.scene.h, 0, 0, T.scene.w, T.scene.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }

    /* a still room is drawn several times, shifted by fractions of a pixel, and averaged */
    gl.disable(gl.DEPTH_TEST);
    one(0, T.scene.tex);
    gl.useProgram(copyProg.p); gl.uniform1i(copyProg.u.uTex, 0); gl.uniform1f(copyProg.u.uAlpha, 1 / (samples + 1));
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    full(copyProg, T.sum.fb, T.sum.w, T.sum.h);
    gl.disable(gl.BLEND);

    var from = T.sum;
    [2, 4, 8, 16].forEach(function (d) {
      var to = T['b' + d];
      one(0, from.tex);
      gl.useProgram(bloomProg.p); gl.uniform1i(bloomProg.u.uTex, 0);
      gl.uniform2f(bloomProg.u.uPx, 1 / from.w, 1 / from.h); gl.uniform1f(bloomProg.u.uCut, d === 2 ? mix(.72, .55, evening) : 0);
      full(bloomProg, to.fb, to.w, to.h);
      from = to;
    });
    one(0, T.sum.tex); one(1, T.b4.tex); one(2, T.b8.tex); one(3, T.b16.tex);
    gl.useProgram(outProg.p);
    gl.uniform1i(outProg.u.uTex, 0); gl.uniform1i(outProg.u.uB1, 1); gl.uniform1i(outProg.u.uB2, 2); gl.uniform1i(outProg.u.uB3, 3);
    gl.uniform1f(outProg.u.uExp, mix(DAY.exposure, 2.15 * (1 + .7 * (1 - l.level)), evening));      // the eye opens up in the dark
    gl.uniform3f(outProg.u.uBalance, mix(DAY.balance[0], 1.0, evening), mix(DAY.balance[1], 1.0, evening), mix(DAY.balance[2], 1.06, evening));
    gl.uniform1f(outProg.u.uSat, mix(DAY.saturation, 1.0, evening));
    gl.uniform3f(outProg.u.uLight, mix(DAY.light[0], 1.0, evening), mix(DAY.light[1], 1.0, evening), mix(DAY.light[2], 1.0, evening));
    gl.uniform1f(outProg.u.uGlow, mix(.20, .34, evening));
    full(outProg, null, canvas.width, canvas.height);
    samples++;
  }

  /* ============ the loop: draws only while something is changing ============ */
  var raf = 0, ready = false, lost = false, seen = false, lastT = 0, keys = {}, held = false;
  function wake(changed) {
    if (changed !== false) { samples = 0; root.removeAttribute('data-settled'); }
    if (!raf && ready && !lost && seen && !document.hidden) raf = requestAnimationFrame(step);
  }
  function step(now) {
    raf = 0;
    if (!seen || document.hidden) { lastT = 0; return; }       // off the screen: nothing is drawn
    try { frame(now); } catch (e) { lost = true; fail(e.message || String(e)); }
  }
  /* a slower machine gets coarser reflections and fewer pixels, not a slower walk */
  var slow = 0, timed = 0;
  function watchSpeed(ms) {
    timed++; if (ms > 34) slow++;
    if (timed < 30) return;
    if (slow > 14 && quality < 2) { quality++; samples = 0; }
    timed = 0; slow = 0;
  }
  function frame(now) {
    var moving = false, dt = lastT ? Math.min(.05, (now - lastT) / 1000) : .016;
    Object.keys(tweens).forEach(function (k) {
      var t = tweens[k];
      if (t.start === null) t.start = now;
      var p = t.ms ? clamp((now - t.start) / t.ms, 0, 1) : 1;
      t.run(glide(p), p);
      if (p >= 1) { if (tweens[k] === t) delete tweens[k]; } else moving = true;
      samples = 0;
    });
    if (Object.keys(keys).length) { stepKeys(dt); moving = true; samples = 0; }
    setBlinds();
    if (!sizeTargets()) return;
    /* the picture used in reflections is retaken when the light or a finish changes, not as you walk */
    var changing = tweens.time || tweens.ceiling || tweens.table || tweens.chair || tweens.blind || tweens.lights;
    if (envStale && (!changing || now - lastEnv > 140)) { captureEnv(); envStale = !!changing; lastEnv = now; samples = 0; }
    render();
    root.classList.add('mr-ready');
    if (moving || held) { if (lastT) watchSpeed(now - lastT); lastT = now; hideDots(); hideHelp(); }
    else lastT = 0;
    if (moving || envStale || samples < RUN) raf = requestAnimationFrame(step);
    else { root.setAttribute('data-settled', '1'); placeDots(); placeHelp(); }
    if (moving) root.removeAttribute('data-settled');
  }
  function tween(name, ms, run) {
    tweens[name] = { ms: calmQuery.matches ? 0 : ms, start: null, run: run };
    wake();
  }

  /* ============ walking and looking ============ */
  var outside = function () { return cam.eye[2] > L - 3; };
  function heading(dx, dz) { return Math.atan2(dx, -dz); }
  function turnTo(from, to) { var d = to - from; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; return d; }
  /* go along a line of points. end: {yaw, pitch, y, keepLook} */
  function travel(points, end) {
    var lengths = [0];
    for (var i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    var total = lengths[lengths.length - 1];
    var y0 = cam.eye[1], yaw0 = cam.yaw, pitch0 = cam.pitch, shift0 = cam.shift;
    var yawBy = end.keepLook ? 0 : turnTo(yaw0, end.yaw);
    var walk = { free: !!end.keepLook };
    tween('walk', clamp(total / 75 * 1000 + 450, 700, 3600), function (k, p) {
      var s = total * k, j = 1;
      while (j < points.length - 1 && lengths[j] < s) j++;
      var a = points[j - 1], b = points[j], f = lengths[j] > lengths[j - 1] ? (s - lengths[j - 1]) / (lengths[j] - lengths[j - 1]) : 1;
      cam.eye = [mix(a[0], b[0], f), mix(y0, end.y, glide(p * 1.8)), mix(a[1], b[1], f)];
      cam.shift = mix(shift0, 0, glide(p * 1.8));
      if (!walk.free) { cam.yaw = yaw0 + yawBy * glide(p * 1.5); cam.pitch = mix(pitch0, end.pitch, glide(p * 1.5)); }
      if (p >= 1) { mark.a = 0; }
    });
    tweens.walk.look = walk;
  }
  function route(to) {
    var from = [cam.eye[0], cam.eye[2]];
    if (outside()) return [from].concat(grid.path(ENTRY, to));
    return grid.path(from, to);
  }
  function pressed(name) { $$('[data-view]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-view') === name ? 'true' : 'false'); }); }
  /* how far it is to a wall, looking this way */
  function sightFrom(p, yaw) {
    var dx = Math.sin(yaw), dz = -Math.cos(yaw);
    return Math.min(dx > 1e-4 ? (W - p[0]) / dx : dx < -1e-4 ? -p[0] / dx : 1e9, dz > 1e-4 ? (L - p[1]) / dz : dz < -1e-4 ? -p[1] / dz : 1e9);
  }
  /* arrive facing the way walked, turned towards the middle of the room if that would be into a wall */
  function arrive(from, to) {
    var yaw = heading(to[0] - from[0], to[1] - from[1]), middle = turnTo(yaw, heading(W / 2 - to[0], L / 2 - to[1]));
    for (var k = 0; k <= 1; k += .125) if (sightFrom(to, yaw + middle * k) > 90) return yaw + middle * k;
    return yaw + middle;
  }
  function walkTo(x, z, end) {
    end = end || {};
    var points = route([x, z]), from = points[0], to = points[points.length - 1];
    var far = Math.hypot(to[0] - from[0], to[1] - from[1]);
    travel(points, {
      y: EYE, keepLook: end.keepLook,
      yaw: end.yaw !== undefined ? end.yaw : far > 8 ? arrive(from, to) : cam.yaw,
      pitch: end.pitch !== undefined ? end.pitch : clamp(cam.pitch, -.22, .06)
    });
    state.view = end.view || null;
    pressed(state.view);
  }
  /* the first move leaves the first view and comes into the room */
  function stepInside() {
    if (!outside() || tweens.walk) return;
    walkTo(ENTRY[0], ENTRY[1], { keepLook: true });
  }
  function go(name) {
    var v = VIEWS[name];
    if (!v) return;
    used('');
    if (name !== 'end') { walkTo(v.eye[0], v.eye[2], { yaw: v.yaw, pitch: v.pitch, view: name }); return; }
    var from = [cam.eye[0], cam.eye[2]];
    var points = outside() ? [from] : grid.path(from, ENTRY);
    travel(points.concat([[v.eye[0], v.eye[2]]]), { y: v.eye[1], yaw: 0, pitch: 0 });
    state.view = 'end';
    pressed('end');
  }
  function turnBy(dyaw, dpitch) {
    if (tweens.walk) tweens.walk.look.free = true;            // looking about takes over from the walk
    cam.yaw += dyaw; cam.pitch = clamp(cam.pitch + dpitch, -1.0, 1.3);
    stepInside();
    wake();
  }
  /* walking ahead into a chair or the table goes round it rather than stopping dead */
  var AROUND = [0, .5, -.5, 1, -1, 1.45, -1.45, 1.571, -1.571, 2, -2];
  function moveBy(d) {
    if (outside() || tweens.walk) return;
    var steps = Math.max(1, Math.ceil(Math.abs(d) / 2.5)), one = d / steps, moved = false;
    for (var n = 0; n < steps; n++) {
      var x = cam.eye[0], z = cam.eye[2], to = null;
      for (var i = 0; i < AROUND.length && !to; i++) {
        var a = cam.yaw + AROUND[i], nx = x + Math.sin(a) * one, nz = z - Math.cos(a) * one;
        if (grid.free(nx, nz)) to = [nx, EYE, nz];
      }
      if (!to) break;
      cam.eye = to; moved = true;
    }
    if (moved && state.view) { state.view = null; pressed(null); }
  }
  function stepKeys(dt) {
    var turn = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), tilt = (keys.u ? 1 : 0) - (keys.d ? 1 : 0), ahead = (keys.f ? 1 : 0) - (keys.b ? 1 : 0);
    if (turn || tilt) { if (tweens.walk) tweens.walk.look.free = true; cam.yaw += turn * 1.7 * dt; cam.pitch = clamp(cam.pitch + tilt * 1.1 * dt, -1.0, 1.3); }
    if (ahead) moveBy(ahead * 60 * dt);
  }

  /* ============ what can be touched ============ */
  var NAMES = ['', '', 'Ceiling timber', 'Table stone', 'Chair colour', 'Blinds', 'Chandelier', 'Table lamps', 'Ceiling light', 'Shelf light'];
  var LIGHTS = ['chandelier', 'table', 'ceiling', 'shelf'];
  var pickT = null, pickSig = '';
  function ensurePick() {
    var cw = view.clientWidth, ch = view.clientHeight, k = Math.min(1, 640 / Math.max(cw, ch));
    var w = Math.max(2, Math.round(cw * k)), h = Math.max(2, Math.round(ch * k));
    if (!pickT || pickT.w !== w || pickT.h !== h) {
      if (pickT) { gl.deleteTexture(pickT.tex); gl.deleteRenderbuffer(pickT.depth); gl.deleteFramebuffer(pickT.fb); }
      pickT = { w: w, h: h, tex: gl.createTexture(), depth: gl.createRenderbuffer(), fb: gl.createFramebuffer() };
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, pickT.tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
      gl.bindRenderbuffer(gl.RENDERBUFFER, pickT.depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, pickT.fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pickT.tex, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, pickT.depth);
      pickSig = '';
    }
    var sig = cam.eye.join() + '/' + cam.yaw + '/' + cam.pitch + '/' + cam.shift + '/' + state.blind + '/' + canvas.width + 'x' + canvas.height;
    if (sig === pickSig) return;
    pickSig = sig;
    var s = lens(), vp = matrix(cam.eye, cam.yaw, cam.pitch, s.sx, s.sy, cam.shift - s.lift, 0, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, pickT.fb); gl.viewport(0, 0, w, h);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.clearColor(0, 1, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);     // green marks where nothing is drawn
    bindTextures(null, null, cube.copy);
    bindScene(lighting(), vp, cam.eye, 0, [1, 0], [0, 0, 0, -1e9], [w, h]);
    gl.uniform1f(prog.u.uPick, 1);
    drawRoom(hidden(cam.eye), true);
    gl.uniform1f(prog.u.uPick, 0);
  }
  /* what is at a point of the picture (CSS pixels from its top left), allowing for a fingertip */
  function pickAt(x, y, radius) {
    ensurePick();
    var cw = view.clientWidth, ch = view.clientHeight, w = pickT.w, h = pickT.h;
    var px = clamp(Math.floor(x / cw * w), 0, w - 1), py = clamp(Math.floor((1 - y / ch) * h), 0, h - 1);
    var r = Math.max(0, Math.round(radius * w / cw));
    var x0 = Math.max(0, px - r), y0 = Math.max(0, py - r), bw = Math.min(w, px + r + 1) - x0, bh = Math.min(h, py + r + 1) - y0;
    var data = new Uint8Array(bw * bh * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, pickT.fb);
    gl.readPixels(x0, y0, bw, bh, gl.RGBA, gl.UNSIGNED_BYTE, data);
    var centre = data[((py - y0) * bw + (px - x0)) * 4], near = {}, i, j;
    for (j = 0; j < bh; j++) for (i = 0; i < bw; i++) {
      var id = data[(j * bw + i) * 4], d = Math.hypot(i + x0 - px, j + y0 - py);
      if (id && d <= r && (near[id] === undefined || d < near[id])) near[id] = d;
    }
    var closest = function (ids) { var best = 0, bd = 1e9; ids.forEach(function (id) { if (near[id] !== undefined && near[id] < bd) { bd = near[id]; best = id; } }); return best; };
    var obj = centre;
    /* thin things (a light strip, the leaves of the chandelier) win over what is behind them */
    if (obj === 0) obj = closest([6, 7, 8, 9, 5, 4, 3, 2]);
    else if (obj === 2 || obj === 5) { var thin = closest([6, 8]); if (thin && near[thin] <= r * .6) obj = thin; }
    var out = { obj: obj, floor: null };
    if (obj === 1) {
      var s = lens(), nx = x / cw * 2 - 1, ny = 1 - y / ch * 2, shift = cam.shift - s.lift, b = basis(cam.yaw, cam.pitch);
      var dir = [0, 1, 2].map(function (a) { return b.ahead[a] + b.right[a] * nx * s.sx + b.up[a] * (ny * s.sy + shift); });
      if (dir[1] < -1e-3) { var t = -cam.eye[1] / dir[1]; out.floor = [cam.eye[0] + dir[0] * t, cam.eye[2] + dir[2] * t]; }
    }
    return out;
  }
  function project(p) {
    var s = lens(), b = basis(cam.yaw, cam.pitch);
    var v = [p[0] - cam.eye[0], p[1] - cam.eye[1], p[2] - cam.eye[2]];
    var dot = function (a) { return a[0] * v[0] + a[1] * v[1] + a[2] * v[2]; };
    var z = dot(b.ahead);
    if (z < 3) return null;
    var nx = dot(b.right) / (z * s.sx), ny = (dot(b.up) / z - (cam.shift - s.lift)) / s.sy;
    if (Math.abs(nx) > .94 || Math.abs(ny) > .9) return null;
    return [(nx + 1) / 2 * view.clientWidth, (1 - ny) / 2 * view.clientHeight];
  }

  var sayer = document.createElement('p');
  sayer.className = 'mr-say'; sayer.setAttribute('aria-live', 'polite'); view.appendChild(sayer);
  var tip = document.createElement('p');
  tip.className = 'mr-label'; tip.setAttribute('aria-hidden', 'true'); tip.hidden = true; view.appendChild(tip);
  function say(text) { sayer.textContent = text; }
  function showTip(text, x, y) {
    clearTimeout(tipTimer);
    tip.textContent = text; tip.hidden = false;
    tip.style.left = clamp(x, 60, view.clientWidth - 60) + 'px';
    tip.style.top = clamp(y - 34, 8, view.clientHeight - 40) + 'px';
  }
  var tipTimer = 0;
  function flashTip(text, x, y) { showTip(text, x, y); tipTimer = setTimeout(function () { tip.hidden = true; }, 1400); }

  function check(name, value) { $$('input[name=' + name + ']').forEach(function (i) { i.checked = i.value === String(value); }); }
  function setLight(name, on) {
    state.lights[name] = !!on;
    $$('input[name=mr-light][value=' + name + ']').forEach(function (i) { i.checked = !!on; });
    var from = sw.slice(), to = LIGHTS.map(function (n) { return state.lights[n] ? 1 : 0; });
    envStale = true;
    tween('lights', 350, function (k) { sw = from.map(function (v, i) { return mix(v, to[i], k); }); envStale = true; });
  }
  function setBlindTo(value) {
    var from = +slider.value;
    tween('blind', 1400, function (k) {
      slider.value = Math.round(mix(from, value, k));
      state.blind = mix(ROOM.blind.down, ROOM.blind.up, mix(from, value, k) / 100);
      envStale = true;
    });
  }
  function activate(obj) {
    var text = NAMES[obj];
    if (obj >= 6) {
      var name = LIGHTS[obj - 6], on = !state.lights[name];
      setLight(name, on); text += on ? ' on' : ' off';
    } else if (obj === 5) {
      var up = +slider.value < 50;
      setBlindTo(up ? 100 : 0); text += up ? ' up' : ' down';
    } else {
      var kind = obj === 2 ? 'ceiling' : obj === 3 ? 'table' : 'chair', next = (state[kind] + 1) % 3;
      setFinish(kind, next); check('mr-' + kind, next);
      var input = root.querySelector('input[name=mr-' + kind + '][value="' + next + '"]');
      var label = input && (input.getAttribute('aria-label') || input.parentNode.textContent.trim());
      if (label) text += ': ' + label;
    }
    used(text);
    return text;
  }

  /* on touch screens a few dots mark what can be touched, until something has been */
  var DOTS = [[9, [30, 74, -6]], [5, [179.4, 108, 150]], [3, [92, 30.4, 170]], [4, [119, 33, 160]], [2, [64, 122, 150]]];
  var coarse = window.matchMedia('(pointer: coarse)').matches, dots = [], taught = false;
  if (coarse) dots = DOTS.map(function (d) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'mr-dot'; b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); b.hidden = true;
    b.addEventListener('click', function () { var at = [b.offsetLeft, b.offsetTop]; flashTip(activate(d[0]), at[0], at[1]); });
    view.appendChild(b);
    return { el: b, obj: d[0], p: d[1] };
  });
  function hideDots() { dots.forEach(function (d) { d.el.hidden = true; }); }
  function placeDots() {
    if (taught || !dots.length) return;
    var kinds = {};
    dots.forEach(function (d) {
      var at = project(d.p);
      var show = !!at && !kinds[d.obj] && pickAt(at[0], at[1], 6).obj === d.obj;
      if (show) { kinds[d.obj] = 1; d.el.style.left = at[0] + 'px'; d.el.style.top = at[1] + 'px'; }
      d.el.hidden = !show;
    });
  }

  /* a label on the chandelier and on one table lamp says what a click does, and can be clicked itself */
  var HELP = [
    { obj: 6, side: true, reach: 17, at: [[91.4, 80, 121]] },
    { obj: 7, side: false, reach: 6, at: [[13.4, 49, 62.5], [11.6, 49, 136]] }
  ];
  HELP.forEach(function (h) {
    var b = h.el = document.createElement('button');
    b.type = 'button'; b.className = 'mr-help' + (h.side ? ' mr-help-side' : ''); b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); b.hidden = true;
    b.addEventListener('click', function () { activate(h.obj); });
    view.appendChild(b);
  });
  function helpText(obj) { return (coarse ? 'Tap' : 'Click') + ' to turn ' + (state.lights[LIGHTS[obj - 6]] ? 'off' : 'on'); }
  function hideHelp() { HELP.forEach(function (h) { h.el.hidden = true; }); }
  function placeHelp() {
    var W = view.clientWidth, right = basis(cam.yaw, cam.pitch).right, put = [];
    HELP.forEach(function (h) {
      h.el.hidden = true;
      h.at.some(function (p) {
        var at = project(p);
        if (!at || pickAt(at[0], at[1], 8).obj !== h.obj) return false;
        var edge = project(h.side ? p.map(function (v, i) { return v + right[i] * h.reach; }) : [p[0], p[1] + h.reach, p[2]]);
        if (!edge) return false;
        h.el.textContent = helpText(h.obj); h.el.hidden = false;
        var w = h.el.offsetWidth, tall = h.el.offsetHeight, x, y, flip = false;
        if (h.side) {
          x = edge[0] + 26; y = at[1] - tall / 2; flip = x + w > W - 8;
          if (flip) x = 2 * at[0] - edge[0] - 26 - w;
        } else { x = clamp(at[0] - w / 2, 8, W - w - 8); y = edge[1] - (coarse ? 32 : 22) - tall; h.el.style.setProperty('--mr-stem', (at[0] - x) + 'px'); }
        var hits = put.some(function (o) { return x < o[0] + o[2] + 8 && o[0] < x + w + 8 && y < o[1] + o[3] + 8 && o[1] < y + tall + 22; });
        if (x < 4 || y < 50 || hits) { h.el.hidden = true; return false; }
        h.el.classList.toggle('mr-help-flip', flip);
        h.el.style.left = x + 'px'; h.el.style.top = y + 'px';
        put.push([x, y, w, tall]);
        return true;
      });
    });
  }
  var hint = root.querySelector('.mr-hint');
  function used(text) {
    if (hint) hint.hidden = true;
    if (!text) return;
    say(text);
    taught = true; hideDots();
  }

  function tap(x, y, touch) {
    var got = pickAt(x, y, touch ? 15 : 5);
    if (got.obj === 1 && got.floor) {
      var to = grid.nearest(got.floor[0], got.floor[1]);
      mark = { x: to[0], z: to[1], a: 1 };
      walkTo(to[0], to[1]);
      used('');
    } else if (got.obj > 1) {
      flashTip(activate(got.obj), x, y);
    }
  }
  /* the mouse: show what a click would do */
  var hoverAt = null, hoverQueued = false;
  function clearHover() {
    hoverAt = null; tip.hidden = true; canvas.classList.remove('mr-point');
    if (hot || (mark.a && !tweens.walk)) { hot = 0; if (!tweens.walk) mark.a = 0; wake(); }
  }
  function hover() {
    hoverQueued = false;
    if (!hoverAt || !ready || lost || held || tweens.walk || !seen) return;
    var got = pickAt(hoverAt[0], hoverAt[1], 4), obj = got.obj > 1 ? got.obj : 0;
    var spot = null;
    if (got.obj === 1 && got.floor) {
      spot = grid.nearest(got.floor[0], got.floor[1]);
      if (Math.hypot(spot[0] - got.floor[0], spot[1] - got.floor[1]) > 16) spot = null;
    }
    canvas.classList.toggle('mr-point', !!(obj || spot));
    if (obj) showTip(obj >= 6 ? NAMES[obj] + ': ' + helpText(obj).toLowerCase() : NAMES[obj], hoverAt[0], hoverAt[1]); else tip.hidden = true;
    var next = spot ? { x: spot[0], z: spot[1], a: .85 } : { x: 0, z: 0, a: 0 };
    if (obj !== hot || next.a !== mark.a || Math.hypot(next.x - mark.x, next.z - mark.z) > .8) { hot = obj; mark = next; wake(); }
  }

  /* ============ controls ============ */
  function setTime(name) {
    state.time = name;
    check('mr-time', name);
    var a = evening, b = name === 'evening' ? 1 : 0;
    envStale = true;
    tween('time', 1100, function (k) { evening = mix(a, b, k); envStale = true; });
    root.classList.toggle('mr-evening', b === 1);
  }
  function mixFinish(a, b, k) {
    var o = {};
    Object.keys(a).forEach(function (key) {
      var A = a[key], B = b[key];
      o[key] = Array.isArray(A[0]) ? A.map(function (c, i) { return c.map(function (v, j) { return mix(v, B[i][j], k); }); }) : A.map(function (v, i) { return mix(v, B[i], k); });
    });
    return o;
  }
  function setFinish(kind, i) {
    state[kind] = i;
    var from = kind === 'ceiling' ? ceil : kind === 'table' ? table : chair;
    var to = (kind === 'ceiling' ? CEILINGS : kind === 'table' ? TABLES : CHAIRS)[i];
    envStale = true;
    tween(kind, 500, function (k) {
      var now = mixFinish(from, to, k);
      if (kind === 'ceiling') ceil = now; else if (kind === 'table') table = now; else chair = now;
      envStale = true;
    });
  }
  var slider = root.querySelector('input[type=range]');
  function fromSlider() { return mix(ROOM.blind.down, ROOM.blind.up, slider.value / 100); }

  var fullButton = document.createElement('button');
  fullButton.type = 'button'; fullButton.className = 'mr-fullbtn'; fullButton.textContent = 'Full screen';
  fullButton.setAttribute('aria-pressed', 'false'); view.appendChild(fullButton);
  var isFull = false;
  function setFull(on) {
    isFull = on;
    root.classList.toggle('mr-full', on);
    document.documentElement.classList.toggle('mr-noscroll', on);
    fullButton.textContent = on ? 'Close' : 'Full screen';
    fullButton.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (on) canvas.focus({ preventScroll: true });
    if (hint) { hint.textContent = hintText(); }
    seen = seen || on;
    wake();
  }
  function hintText() {
    if (!coarse) return 'Click the floor to walk, drag to look';
    return isFull ? 'Tap the floor to walk, drag to look' : 'Tap the floor to walk, swipe sideways to look';
  }
  function openMore(which) {
    $$('.mr-more').forEach(function (m) {
      var on = m === which && !m.classList.contains('mr-on');
      m.classList.toggle('mr-on', on);
      var b = m.querySelector('.mr-open');
      if (b) b.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
  }

  function wire() {
    $$('[data-view]').forEach(function (b) { b.addEventListener('click', function () { go(b.getAttribute('data-view')); }); });
    $$('input[name=mr-time]').forEach(function (i) { i.addEventListener('change', function () { if (i.checked) setTime(i.value); }); });
    ['ceiling', 'table', 'chair'].forEach(function (kind) {
      $$('input[name=mr-' + kind + ']').forEach(function (i) { i.addEventListener('change', function () { if (i.checked) { setFinish(kind, +i.value); used(''); } }); });
    });
    $$('input[name=mr-light]').forEach(function (i) { i.addEventListener('change', function () { setLight(i.value, i.checked); used(''); }); });
    slider.addEventListener('input', function () { delete tweens.blind; state.blind = fromSlider(); envStale = true; wake(); });
    $$('.mr-open').forEach(function (b) { b.addEventListener('click', function () { openMore(b.parentNode); }); });
    document.addEventListener('pointerdown', function (ev) { if (!ev.target.closest || !ev.target.closest('.mr-more')) openMore(null); });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      var open = root.querySelector('.mr-more.mr-on .mr-open');
      if (open) { openMore(null); open.focus(); }
      else if (isFull) { setFull(false); fullButton.focus(); }
    });
    fullButton.addEventListener('click', function () { setFull(!isFull); });
    if (hint) hint.textContent = hintText();

    var down = null;
    var local = function (ev) { var r = canvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    canvas.addEventListener('pointerdown', function (ev) {
      if (ev.button > 0 || down) return;
      var at = local(ev);
      down = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, at: at, t: ev.timeStamp, dragged: false, touch: ev.pointerType !== 'mouse' };
      if (canvas.setPointerCapture) canvas.setPointerCapture(ev.pointerId);
    });
    canvas.addEventListener('pointermove', function (ev) {
      if (!down) {
        if (ev.pointerType !== 'mouse') return;
        hoverAt = local(ev);
        if (!hoverQueued) { hoverQueued = true; requestAnimationFrame(hover); }
        return;
      }
      if (ev.pointerId !== down.id) return;
      if (!down.dragged) {
        if (Math.hypot(ev.clientX - down.x0, ev.clientY - down.y0) < (down.touch ? 10 : 5)) return;
        down.dragged = true;
        down.scrolls = down.touch && !isFull && Math.abs(ev.clientY - down.y0) > Math.abs(ev.clientX - down.x0);
        if (down.scrolls) return;                                // the page is being scrolled: leave the room as it is
        held = true; tip.hidden = true; hot = 0; if (!tweens.walk) mark.a = 0;
        canvas.classList.add('mr-held');
        used('');
      }
      if (down.scrolls) return;
      var s = lens(), dx = ev.clientX - down.x, dy = ev.clientY - down.y;
      down.x = ev.clientX; down.y = ev.clientY;
      if (down.touch && !isFull) dy = 0;                         // a finger moving up or down scrolls the page
      /* the room follows the finger */
      turnBy(-dx * 2 * s.sx / canvas.clientWidth * .8, dy * 2 * s.sy / canvas.clientHeight * .8);
    });
    var lift = function (ev, cancelled) {
      if (!down || ev.pointerId !== down.id) return;
      var d = down;
      down = null; held = false; canvas.classList.remove('mr-held');
      if (!cancelled && !d.dragged && ev.timeStamp - d.t < 700) tap(d.at[0], d.at[1], d.touch);
      else wake(false);
    };
    canvas.addEventListener('pointerup', function (ev) { lift(ev, false); });
    canvas.addEventListener('pointercancel', function (ev) { lift(ev, true); });
    canvas.addEventListener('lostpointercapture', function (ev) { lift(ev, true); });
    canvas.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse' && !down) clearHover(); });

    var keyFor = function (ev) {
      var k = ev.key, c = ev.code;
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return null;
      if (k === 'ArrowUp') return ev.shiftKey ? 'u' : 'f';
      if (k === 'ArrowDown') return ev.shiftKey ? 'd' : 'b';
      if (k === 'ArrowLeft') return 'l';
      if (k === 'ArrowRight') return 'r';
      return { KeyW: 'f', KeyS: 'b', KeyA: 'l', KeyD: 'r', KeyR: 'u', KeyF: 'd' }[c] || null;
    };
    canvas.addEventListener('keydown', function (ev) {
      var dir = keyFor(ev);
      if (dir) {
        ev.preventDefault();
        used(''); clearHover();
        if (outside()) { stepInside(); if (dir === 'f' || dir === 'b') return; }
        if (calmQuery.matches) {                               // one step at a time, no gliding
          if (dir === 'f') moveBy(16); else if (dir === 'b') moveBy(-16);
          else if (dir === 'l') cam.yaw -= .26; else if (dir === 'r') cam.yaw += .26;
          else cam.pitch = clamp(cam.pitch + (dir === 'u' ? .2 : -.2), -1.0, 1.3);
          wake();
        } else { keys[dir] = true; wake(); }
        return;
      }
      if (ev.key >= '1' && ev.key <= '4') go(['end', 'window', 'side', 'table'][+ev.key - 1]);
      else if (ev.key === 'Home' || ev.key === '0') go('end');
      else return;
      ev.preventDefault();
    });
    canvas.addEventListener('keyup', function (ev) {
      if (ev.key === 'Shift') { delete keys.u; delete keys.d; return; }
      var k = ev.key, c = ev.code;
      if (k === 'ArrowUp') { delete keys.f; delete keys.u; }
      else if (k === 'ArrowDown') { delete keys.b; delete keys.d; }
      else { var dir = keyFor(ev); if (dir) delete keys[dir]; else delete keys[{ KeyW: 'f', KeyS: 'b', KeyA: 'l', KeyD: 'r', KeyR: 'u', KeyF: 'd' }[c]]; }
      wake(false);
    });
    canvas.addEventListener('blur', function () { keys = {}; });

    canvas.addEventListener('webglcontextlost', function (ev) { ev.preventDefault(); lost = true; if (isFull) setFull(false); fullButton.hidden = true; hideDots(); hideHelp(); tip.hidden = true; fail('graphics context lost'); });
    var later = 0;
    var resized = function () { clearTimeout(later); later = setTimeout(function () { wake(); }, 80); };
    window.addEventListener('resize', resized);
    if (window.ResizeObserver) new ResizeObserver(resized).observe(view);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(false); else keys = {}; });
    new IntersectionObserver(function (hits) {
      seen = hits[hits.length - 1].isIntersecting;
      if (seen) wake(false); else keys = {};
    }).observe(view);
  }

  /* ============ start ============ */
  function start() {
    var dir = base + 'meeting-room-img/';
    var names = ['floor', 'timber', 'stone', 'quilt', 'art1', 'art2'];
    Promise.all(names.map(function (n) { return bitmap(dir + n + '.webp' + (query || '')); }).concat([
      bitmap(dir + 'light-flat.webp?' + LM.version), bitmap(dir + 'light-vert.webp?' + LM.version), bitmap(dir + 'light-share.webp?' + LM.version)
    ])).then(function (got) {
      checkLight(got[7]);
      prog = program(VS, FS); copyProg = program(QVS, COPY); bloomProg = program(QVS, BLOOM); outProg = program(QVS, OUT);
      gl.useProgram(prog.p);
      SAMPLERS.forEach(function (n, i) { if (prog.u[n]) gl.uniform1i(prog.u[n], i); });
      var alb = [];
      G.MATS.forEach(function (m) { alb.push.apply(alb, m.albedo); });
      gl.uniform3fv(prog.u.uAlb, alb);
      gl.uniform3fv(prog.u.uTint, [].concat.apply([], LM.tints));
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      tex.floor = texture(got[0], true, true); tex.timber = texture(got[1], true, true); tex.stone = texture(got[2], true, true);
      tex.quilt = texture(got[3], true, true); tex.art1 = texture(got[4], false, true); tex.art2 = texture(got[5], false, true);
      tex.flat = texture(got[6], false, false); tex.vert = texture(got[7], false, 'none'); tex.share = texture(got[8], false, false);
      var built = G.build({});
      grid = window.MeetingWalk.make(built, ROOM, ENTRY);
      room = upload(built, { buf: [] });
      quad = gl.createVertexArray(); gl.bindVertexArray(quad);
      var qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      makeCube();
      cube.copy = cube.tex; cube.tex = (function () {
        var t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_CUBE_MAP, t);
        gl.texStorage2D(gl.TEXTURE_CUBE_MAP, Math.log2(cube.n) + 1, gl.RGBA16F, cube.n, cube.n);
        gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        return t;
      })();
      state.blind = fromSlider();
      ready = true;
      wire();
      wake();
      /* for the screenshot script, which also times a frame and walks the room with it */
      window.meetingRoom = { go: go, state: state, camera: cam, wake: wake, walkTo: walkTo, activate: activate, pickAt: pickAt, project: project, grid: grid,
        place: function (x, z, yaw, pitch) { tweens = {}; cam.eye = [x, EYE, z]; cam.yaw = yaw; cam.pitch = pitch; cam.shift = 0; wake(); },
        quality: function (q) { if (q !== undefined) { quality = q; wake(); } return quality; },
        /* share of the picture where nothing at all was drawn */
        holes: function () { pickSig = ''; ensurePick(); var d = new Uint8Array(pickT.w * pickT.h * 4); gl.readPixels(0, 0, pickT.w, pickT.h, gl.RGBA, gl.UNSIGNED_BYTE, d); var n = 0; for (var i = 1; i < d.length; i += 4) if (d[i] === 255) n++; return n / (pickT.w * pickT.h); },
        frame: function () { samples = 0; render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return [canvas.width, canvas.height]; } };
    }).catch(function (e) { fail(e.message || String(e)); });
  }
  start();
};
