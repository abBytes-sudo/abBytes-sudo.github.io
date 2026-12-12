/* The Studio opening with the meeting room (mr-geo.js): the kitchen's renderer with the meeting room's own light (11 Dec).
   Was: the room of the opening on Home: version 1's drawing that stands up and fills with light.
   A copy of the viewer in room.js (left as it is, Drawings and Bungalow use it), cut down to what the opening needs:
   its walk round the room, but out through the window at the end. types.js owns the canvas, the scroll and the drag; geometry and light are room-geo.js and
   room-light.webp as they are. */
(function () {
  'use strict';
  var G = window.RoomGeo;

  /* everything about the first room that is not geometry */
  /* everything about the meeting room that is not geometry (mr-geo.js; light: meeting-room-img/light-*.webp, MeetingLight) */
  var LM = window.MeetingLight;
  var MR = {
    id: 'meeting-room', size: [183.6, 243], albedo: {},
    view: {
      sheet: { ppi: 5.081699, margin: [0, 0, 0, 0], plan: 0, inkH: 121.6 },
      exposure: 1.25, balance: [1, .99, .97],
      over: { x: 91.8, z: [131.5, 111.5], halfW: [300, 200], halfH: [280, 340] },
      /* the walk inside: in at the door, the head of the table, the windows */
      tour: [
        { eye: [26, 62, 222], at: [120, 44, 120], h: 80 },
        { eye: [92, 58, 206], at: [92, 34, 60], h: 76 },
        { eye: [118, 62, 112], at: [183, 58, 112], h: 80 }
      ],
      exit: { end: [158, 62, 121], at: [183.6, 62, 121], look: [182, 121] },
      env: [92, 60, 121],
      glows: []
    }
  };

  /* gl is shared with the photographs: this leaves texture unit 5 and up alone */
  function create(gl, canvas, base, lightUrl) {
  var R = MR, V = R.view, WALLS = R.WALLS || G.WALLS, X = R.size[0], Z = R.size[1];

  var num = function (v) { return v.toFixed(8); };

  /* ============ maths ============ */
  var PI = Math.PI, H = G.H;
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var ease = function (v) { v = clamp(v); return v * v * (3 - 2 * v); };
  var glide = function (v) { v = clamp(v); return v * v * v * (v * (v * 6 - 15) + 10); };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var mix3 = function (a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
  var sub = function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; };
  var dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
  var cross = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; };
  var norm = function (a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  function times(a, b) {                                   // column-major 4x4
    var o = new Float32Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) for (var k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return o;
  }
  var IDENT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

  /* ============ shaders ============ */
  var NMAT = G.MATS.length, M = G.M, PAPER = NMAT;
  var panes = '';
  if (V.panes) {
    var bar = V.panes.y.map(function (y) { return 'abs(vW.y-' + num(y) + ')'; }).reduce(function (a, b) { return 'min(' + a + ',' + b + ')'; });
    panes = 'float g=min(abs(fract((vW.z-' + num(V.panes.z) + ')/' + num(V.panes.dz) + '+.5)-.5)*' + num(V.panes.dz) + ',' + bar + ');c*=mix(.62,1.,smoothstep(.3,1.7,g));';
  }
  var VS = '#version 300 es\n' +
    'layout(location=0)in vec3 aPos;layout(location=1)in vec3 aNrm;layout(location=2)in vec2 aUv;layout(location=3)in float aMat;layout(location=4)in vec2 aLit;uniform sampler2D uLight,uVert;uniform vec3 uDay,uDayTint,uLampTint,uTint[4];uniform vec4 uSw;' +
    'uniform mat4 uVP,uModel,uMirror;uniform float uRelief,uWall,uStep;uniform vec3 uFoot;' +
    'out vec3 vN,vW,vL,vG;out vec2 vUv,vLm;flat out int vMat,vChart;' +
    'vec3 lampMix(vec3 all,vec3 f){vec3 a=f.r*uTint[0],b=f.g*uTint[1],c=f.b*uTint[2],d=max(0.,1.-f.r-f.g-f.b)*uTint[3];return all*(a*uSw.x+b*uSw.y+c*uSw.z+d*uSw.w)/max(a+b+c+d,vec3(1e-4));}' +
    'vec3 at(int s,int layer){vec3 c=texelFetch(uVert,ivec2(s%' + LM.vertW + ',s/' + LM.vertW + '+layer*' + LM.vertH + '),0).rgb;return c*c*' + num(LM.max) + ';}' +
    'vec3 shareAt(int s){return texelFetch(uVert,ivec2(s%' + LM.vertW + ',s/' + LM.vertW + '+4*' + LM.vertH + '),0).rgb;}' +
    'void main(){vec3 p=aPos;if(uWall>.5)p.z=.04+p.z*uRelief;' +
    'vec4 w=uModel*vec4(p,1.);vW=w.xyz;vL=aPos;vN=mat3(uModel)*aNrm;vUv=aUv;vLm=aLit;vChart=aLit.y>=0.?1:0;vG=vec3(0.);if(vChart==0){int s=int(aLit.x+.5);vG=(at(s,0)*uDay.x+at(s,1)*uDay.y+at(s,2)*uDay.z)*uDayTint+lampMix(at(s,3),shareAt(s))*uLampTint;}vMat=int(aMat+.5);' +
    'if(uStep>0.&&uWall<.5&&aPos.z>80.&&aPos.y<31.&&(vMat==' + M.linen + '||vMat==' + M.throw + '))vG=mix(vG,max(vG,uFoot),uStep);' +
    'gl_Position=uVP*(uMirror*w);}';

  var FS = '#version 300 es\nprecision highp float;precision highp int;' +
    'in vec3 vN,vW,vL,vG;in vec2 vUv,vLm;flat in int vMat,vChart;uniform sampler2D uFlat,uShare;uniform vec3 uDay,uDayTint,uLampTint,uTint[4];uniform vec4 uSw;' +
    'vec3 lampMix(vec3 all,vec3 f){vec3 a=f.r*uTint[0],b=f.g*uTint[1],c=f.b*uTint[2],d=max(0.,1.-f.r-f.g-f.b)*uTint[3];return all*(a*uSw.x+b*uSw.y+c*uSw.z+d*uSw.w)/max(a+b+c+d,vec3(1e-4));}' +
    'vec3 flatLight(){vec2 s=vLm/vec2(' + num(LM.flatW) + ',' + num(LM.flatH * 4) + ');vec3 a=texture(uFlat,s).rgb,b=texture(uFlat,s+vec2(0.,.25)).rgb,c=texture(uFlat,s+vec2(0.,.5)).rgb,d=texture(uFlat,s+vec2(0.,.75)).rgb;' +
    'vec3 f=texture(uShare,vLm/vec2(' + num(LM.flatW) + ',' + num(LM.flatH) + ')).rgb;return ((a*a*uDay.x+b*b*uDay.y+c*c*uDay.z)*uDayTint+lampMix(d*d,f)*uLampTint)*' + num(LM.max) + ';}' +
    'uniform vec3 uAlb[' + NMAT + '],uEm[' + NMAT + '],uEye;' +
    'uniform sampler2D uDraw,uRug,uRefl;uniform samplerCube uEnv;' +
    'uniform vec2 uRes;uniform vec4 uClip;uniform float uWall,uFloor,uLen,uBuild,uFold,uXray,uAlpha,uPass,uExp,uStep;' +
    'out vec4 o;' +
    'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}' +
    'float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+17.1;a*=.5;}return s;}' +
    'vec3 env(vec3 r,float lod){vec3 c=textureLod(uEnv,r,lod).rgb;return c*c*4.;}' +
    'vec3 tone(vec3 x){x*=uExp*vec3(' + V.balance.map(num).join(',') + ');x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(1./2.2));}' +
    /* line work of the sheet at this point of a wall or of the floor */
    'float ink(){vec2 uv;if(uWall>.5){float k=' + num(V.sheet.ppi) + ';uv=vec2((' + num(V.sheet.margin[0]) + '+vL.x*k)/(' + num(V.sheet.margin[0] + V.sheet.margin[2]) + '+uLen*k),(' + num(V.sheet.margin[1]) + '+(' + num(V.sheet.inkH) + '-vL.y)*k)/(' + num(V.sheet.margin[1] + V.sheet.margin[3]) + '+' + num(V.sheet.inkH) + '*k));}' +
    'else{float m=' + num(V.sheet.plan / V.sheet.ppi) + ';uv=vec2((vW.x+m)/(' + num(X) + '+2.*m),(vW.z+m)/(' + num(Z) + '+2.*m));}' +
    'return clamp((1.-texture(uDraw,uv,-.8).r)*1.7,0.,1.);}' +
    'void main(){' +
    'if(dot(vW,uClip.xyz)<uClip.w)discard;' +                  /* nothing behind a mirror shows in it */
    'vec3 night=vec3(.070,.060,.049);vec3 line=mix(vec3(.93,.89,.80),vec3(.93,.70,.34),uFold);' +
    'if(vMat==' + PAPER + '){float k=ink()*uAlpha;if(k<.02)discard;o=vec4(line*k,k);return;}' +
    'vec3 n=normalize(vN),v=normalize(uEye-vW);if(dot(n,v)<0.)n=-n;float nv=clamp(dot(n,v),0.,1.);vec3 r=reflect(-v,n);' +
    'float fres=pow(1.-nv,5.);vec3 G=vChart==1?flatLight():vG,alb=uAlb[vMat],c;' +
    'if(vMat==' + M.paint + '){alb*=.985+.03*noise(vW.xy*1.7+vW.z);c=alb*G+env(r,6.)*(.01+.12*fres);}' +
    'else if(vMat==' + M.trim + '||vMat==' + M.wood + '){c=alb*G+env(r,3.)*(.035+.3*fres);}' +
    'else if(vMat==' + M.gold + '){vec3 F=vec3(' + (V.gilt || [.66, .43, .19]).map(num).join(',') + ');F=mix(F,vec3(1.,.9,.7),fres);c=F*(env(r,1.2)*.72+G*.17)+F*pow(max(dot(r,normalize(vec3(-.5,.65,.4))),0.),24.)*.22*G;}' +
    'else if(vMat==' + M.marble + '||vMat==' + M.black + '){vec2 q=vW.xz/34.;vec2 warp=vec2(fbm(q*1.3),fbm(q*1.3+5.2));' +
    'float a=abs(fbm(q+warp*2.2)-.5),b=abs(fbm(q*2.6+warp*3.1+9.)-.5);float vein=smoothstep(.05,0.,a),fine=smoothstep(.022,0.,b);' +
    'if(vMat==' + M.marble + '){alb=mix(alb,vec3(.50,.40,.27),vein*.55);alb=mix(alb,vec3(.42,.38,.33),fine*.35);alb*=.94+.1*fbm(q*3.);}' +
    'else{alb=mix(alb,vec3(.36,.34,.30),vein*.55+fine*.3);}' +
    'vec2 tile=abs(fract(vW.xz/48.)-.5);float joint=smoothstep(.4965,.4995,max(tile.x,tile.y));alb*=1.-.22*joint;' +
    'vec3 rf;if(uPass<.5){vec2 s=gl_FragCoord.xy/uRes+(warp-.5)*.004;rf=textureLod(uRefl,s,1.4).rgb*.6+textureLod(uRefl,s,3.2).rgb*.4;rf=rf*rf*4.;}else rf=env(r,3.);' +
    'c=alb*G+rf*(.055+.7*fres);}' +
    'else if(vMat==' + M.rug + '){vec3 t=pow(texture(uRug,vUv).rgb,vec3(2.2));t*=.9+.2*noise(vW.xz*2.4);c=t*G*.88;}' +
    'else if(vMat==' + M.drape + '||vMat==' + M.throw + '){alb*=.92+.14*noise(vW.zy*vec2(3.1,.5))*noise(vW.xy*2.);c=alb*G*(1.+.55*pow(1.-nv,3.));}' +
    'else if(vMat==' + M.velvet + '){alb*=.8+.4*noise(vW.xz*1.9+vW.y*1.3)*(.6+.8*noise(vW.xy*.7+vW.z*.4));c=alb*G*(1.+2.4*pow(1.-nv,3.))+env(r,5.)*(.012+.05*fres);}' +
    'else if(vMat==' + M.linen + '){alb*=.97+.05*noise(vW.xz*2.7+vW.y);c=alb*G*(1.+.2*pow(1.-nv,3.));}' +
    'else if(vMat==' + M.mirror + '){if(uPass<.5){vec3 t=textureLod(uRefl,gl_FragCoord.xy/uRes,0.).rgb;c=t*t*4.*.86;}else c=env(r,0.)*.8;}' +
    'else if(vMat==' + M.screen + '){c=env(r,1.)*(.035+.4*fres*(1.-.93*uStep))+.002;}' +      /* inside, a dark screen from any angle */
    'else if(vMat==' + M.dark + '){c=alb*G+env(r,2.)*(.05+.4*fres);}' +
    'else if(vMat==' + M.shade + '){c=uEm[vMat]*(.42+.58*pow(nv,1.4))+alb*G*.25;c*=.86+.28*smoothstep(39.,46.,vW.y);}' +
    'else if(vMat==' + M.daylight + '||vMat==' + M.sheer + '){float f=.42+.58*pow(abs(n.x),5.);c=uEm[vMat]*f*(vMat==' + M.daylight + '?.62:1.)+alb*G*.5;' + panes + '}' +
    'else if(vMat==' + M.glass + '){c=uEm[vMat]*(.10+.30*pow(nv,2.))+env(r,1.)*(.12+.5*fres)+alb*G*.25;}' +
    'else c=uEm[vMat]*(vMat==' + M.cove + '?.55:.5)+alb*G;' +
    /* reflection and environment passes keep light linear, packed into 8 bits */
    'if(uPass>.5){o=vec4(sqrt(clamp(c/4.,0.,1.)),1.);return;}' +
    'vec3 col=tone(c);col+=(hash(gl_FragCoord.xy)-.5)/255.;' +
    'float alpha=uAlpha;' +
    'if(uBuild<.999){' +                                     /* the room is built from the floor up */
    'float front=uBuild*150.-8.;float h=vW.y;if(uFloor>.5)h=length(vW.xz-vec2(' + num(X / 2) + ',' + num(Z / 2) + '))*.55-40.+uBuild*30.;' +
    'float built=1.-smoothstep(front-3.,front+3.,h);if(uBuild<.001)built=0.;' +
    'if(uWall<.5&&uFloor<.5){if(built<.5)discard;}' +
    'else{vec3 sheet=mix(night,line,ink());col=mix(sheet,col,built);}' +
    'col+=vec3(1.,.72,.34)*exp(-abs(h-front)/1.4)*.7*step(.001,uBuild);}' +
    'if(uXray>.001&&(uWall>.5||uFloor>.5)){float k=ink();vec3 paper=vec3(.95,.92,.85)*(.55+.45*dot(col,vec3(.33)));col=mix(col,mix(paper,vec3(.17,.10,.05),k),uXray*.93);}' +
    'o=vec4(col*alpha,alpha);}';

  var QVS = '#version 300 es\nlayout(location=0)in vec2 a;uniform vec4 uRect;out vec2 q;void main(){q=a;gl_Position=vec4(uRect.xy+a*uRect.zw,0.,1.);}';
  var GFS = '#version 300 es\nprecision highp float;uniform vec3 uTint;in vec2 q;out vec4 o;' +
    'void main(){float d=length(q);float a=pow(max(0.,1.-d),2.4);o=vec4(uTint*a,0.);}';

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(vs, fs, names) {
    var p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}; names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); });
    return { p: p, u: u };
  }

  /* ============ assets ============ */
  function image(url) {
    return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { no(new Error(url)); }; im.src = url; });
  }
  function texture(im, wrap) {
    var t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap || gl.CLAMP_TO_EDGE);
    var an = gl.getExtension('EXT_texture_filter_anisotropic');
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  }
  /* one pixel of light per vertex, kept byte for byte */
  function lightMap(url, count) {
    return image(url).then(function (im) {
      if (im.naturalWidth !== 512 || im.naturalHeight < 2 * Math.ceil((count + 1) / 512)) throw new Error('light does not match the model: run tools/bake.js');
      return im;
    });
  }
  function footLight(im) {
    var c = document.createElement('canvas'), sum = [0, 0, 0], n = 0;
    c.width = im.naturalWidth; c.height = im.naturalHeight;
    var g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0);
    var d = g.getImageData(0, 0, c.width, c.height).data;
    for (var i = 0; i < geo.count; i++) {
      if (geo.mat[i] !== M.linen || geo.pos[i * 3 + 1] > 20 || Math.abs(geo.pos[i * 3] - 85) < 34 || geo.pos[i * 3 + 2] < 40) continue;
      for (var k = 0; k < 3; k++) { var L = d[i * 4 + k] / 255; sum[k] += L * L * 6; }
      n++;
    }
    gl.useProgram(main.p);
    gl.uniform3f(main.u.uFoot, sum[0] / (n || 1), sum[1] / (n || 1), sum[2] / (n || 1));
  }
  function dataTexture(im) {
    var t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    return t;
  }

  /* ============ scene ============ */
  var geo, main, glow, vao, quadVao, tex = {}, env, refl = {}, margins = {};
  var KEYS = ['A', 'B', 'C', 'D'];

  function buildBuffers() {
    /* the paper round each elevation and the plan carries the dimensions: added here, unlit */
    var P = [], U = [], Mt = [], I = [], at = geo.count, PPI = V.sheet.ppi, S = V.sheet.margin;
    var quad = function (c) { c.forEach(function (p) { P.push(p[0], p[1], p[2]); Mt.push(PAPER); }); I.push(at, at + 1, at + 2, at, at + 2, at + 3); at += 4; };
    var start = geo.index.length;
    KEYS.forEach(function (k) {
      var L = WALLS[k].len, l = -S[0] / PPI, r = L + S[2] / PPI, t = H + S[1] / PPI, b = -S[3] / PPI, from = I.length;
      [[l, b, r, 0], [l, H, r, t], [l, 0, 0, H], [L, 0, r, H]].forEach(function (q) { quad([[q[0], q[1], 0], [q[2], q[1], 0], [q[2], q[3], 0], [q[0], q[3], 0]]); });
      margins[k] = [start + from, I.length - from];
    });
    var m = V.sheet.plan / PPI, from = I.length;
    [[-m, -m, X + m, 0], [-m, Z, X + m, Z + m], [-m, 0, 0, Z], [X, 0, X + m, Z]].forEach(function (q) {
      quad([[q[0], 0, q[3]], [q[2], 0, q[3]], [q[2], 0, q[1]], [q[0], 0, q[1]]]);
    });
    margins.floor = [start + from, I.length - from];

    var n = at, pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), uv = new Float32Array(n * 2), mt = new Uint8Array(n), lt = new Float32Array(n * 2);
    lt.set(geo.lit);
    pos.set(geo.pos); pos.set(P, geo.count * 3); nrm.set(geo.nrm); uv.set(geo.uv); mt.set(geo.mat); mt.set(Mt, geo.count);
    var index = new Uint32Array(geo.index.length + I.length); index.set(geo.index); index.set(I, geo.index.length);

    vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    [[pos, 3, gl.FLOAT, false], [nrm, 3, gl.FLOAT, false], [uv, 2, gl.FLOAT, false], [mt, 1, gl.UNSIGNED_BYTE, false], [lt, 2, gl.FLOAT, false]].forEach(function (a, i) {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, a[0], gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, a[1], a[2], a[3], 0, 0);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);

    quadVao = gl.createVertexArray(); gl.bindVertexArray(quadVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }

  function setupPrograms() {
    main = program(VS, FS, ['uVP', 'uModel', 'uMirror', 'uRelief', 'uWall', 'uFloor', 'uLen', 'uAlb', 'uEm', 'uEye', 'uDraw', 'uRug', 'uRefl', 'uEnv', 'uRes', 'uBuild', 'uFold', 'uXray', 'uAlpha', 'uPass', 'uExp', 'uLight', 'uClip', 'uStep', 'uFoot', 'uVert', 'uFlat', 'uShare', 'uDay', 'uDayTint', 'uLampTint', 'uSw', 'uTint']);
    glow = program(QVS, GFS, ['uRect', 'uTint']);
    gl.useProgram(main.p);
    var alb = [], em = [];
    G.MATS.forEach(function (m) { alb.push.apply(alb, R.albedo[m.name] || m.albedo); em.push.apply(em, R.emit && R.emit[m.name] || m.emit); });
    gl.uniform3fv(main.u.uAlb, alb); gl.uniform3fv(main.u.uEm, em);
    gl.uniform1i(main.u.uDraw, 0); gl.uniform1i(main.u.uRug, 1); gl.uniform1i(main.u.uRefl, 2); gl.uniform1i(main.u.uEnv, 3); gl.uniform1i(main.u.uLight, 4); gl.uniform1i(main.u.uVert, 4); gl.uniform1i(main.u.uFlat, 5); gl.uniform1i(main.u.uShare, 6);
    gl.uniform3f(main.u.uDay, 0, 1, 0); gl.uniform3f(main.u.uDayTint, 1, 1, 1); gl.uniform3f(main.u.uLampTint, .82, .82, .82);
    gl.uniform3fv(main.u.uTint, [].concat.apply([], LM.tints)); gl.uniform4f(main.u.uSw, 0, 0, 0, 0);
    gl.uniform1f(main.u.uExp, V.exposure);
  }

  function target(w, h) {
    var t = gl.createTexture(), d = gl.createRenderbuffer(), f = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { f: f, t: t, d: d, w: w, h: h };
  }

  /* wall placement: lying open round the plan (fold 0) to standing (fold 1) */
  function wallPose(k, fold) {
    var w = WALLS[k], psi = Math.atan2(w.U[2], w.U[0]), th = (1 - fold) * PI / 2, gap = 26 * (1 - fold);
    var E = [Math.cos(psi), 0, Math.sin(psi)], N = [-Math.sin(psi), 0, Math.cos(psi)];
    var up = [-Math.sin(th) * N[0], Math.cos(th), -Math.sin(th) * N[2]];
    var front = [Math.cos(th) * N[0], Math.sin(th), Math.cos(th) * N[2]];
    var o = [w.o[0] - N[0] * gap, 0, w.o[2] - N[2] * gap];
    return { o: o, front: front, m: new Float32Array([E[0], E[1], E[2], 0, up[0], up[1], up[2], 0, front[0], front[1], front[2], 0, o[0], o[1], o[2], 1]) };
  }

  /* ============ camera ============ */
  var W = 1, Ht = 1, aspect = 1;
  var CAM = V.cam;
  function view(eye, at, vfov) {
    var p11 = 1 / Math.tan(vfov / 2);
    return { eye: eye, at: at, p00: p11 / aspect, p11: p11, sx: 0, sy: 0 };
  }
  /* a horizontal angle on wide screens, held back on tall ones */
  function lens(hdeg, vmax) { return Math.min(vmax * PI / 180, 2 * Math.atan(Math.tan(hdeg * PI / 360) / aspect)); }
  function between(a, b, t) {
    return { eye: mix3(a.eye, b.eye, t), at: mix3(a.at, b.at, t), p00: 1 / mix(1 / a.p00, 1 / b.p00, t), p11: 1 / mix(1 / a.p11, 1 / b.p11, t), sx: mix(a.sx, b.sx, t), sy: mix(a.sy, b.sy, t) };
  }
  function overhead() {
    var vfov = 30 * PI / 180, t = Math.tan(vfov / 2), pitch = (aspect < .9 ? 70 : 56) * PI / 180;
    var tall = aspect < .9 ? 1 : 0, halfW = V.over.halfW[tall], halfH = V.over.halfH[tall];
    var dist = Math.max(halfW / (t * aspect), halfH / t);
    var c = [V.over.x, 0, V.over.z[tall]];
    var o = view([c[0], dist * Math.sin(pitch), c[2] + dist * Math.cos(pitch)], c, vfov);
    if (aspect > 1.15) o.sx = .25; else if (aspect < .9) o.sy = .12;     // leave room for the name
    return o;
  }
  var TOUR = V.tour;
  function spline3(list, key, t) {
    var n = list.length - 1, i = Math.min(n - 1, Math.floor(t * n)), k = t * n - i;
    var p0 = list[Math.max(0, i - 1)][key], p1 = list[i][key], p2 = list[i + 1][key], p3 = list[Math.min(n, i + 2)][key];
    return [0, 1, 2].map(function (c) {
      var m1 = (p2[c] - p0[c]) / 2, m2 = (p3[c] - p1[c]) / 2, k2 = k * k, k3 = k2 * k;
      return (2 * k3 - 3 * k2 + 1) * p1[c] + (k3 - 2 * k2 + k) * m1 + (-2 * k3 + 3 * k2) * p2[c] + (k3 - k2) * m2;
    });
  }
  function tourCam(t) {
    var i = Math.min(1, Math.floor(t * 2)), k = t * 2 - i, eased = (i + glide(k) * .8 + k * .2) / 2;
    var eye = spline3(TOUR, 'eye', eased), at = spline3(TOUR, 'at', eased);
    var tall = clamp((1.1 - aspect) / .6);                  // a tall screen shows more ceiling: look a little down
    at = [at[0], at[1] - 11 * tall, at[2]];
    return view(eye, at, lens(mix(TOUR[i].h, TOUR[i + 1].h, glide(k)), 72));
  }

  /* ============ the story ============ */
  var state = { xray: 0 };
  /* looking another way from the same spot, by angle */
  function aim(c, yaw, pitch) {
    var l = Math.sqrt(dot(sub(c.at, c.eye), sub(c.at, c.eye))), e = c.eye;
    return { eye: e, at: [e[0] + l * Math.cos(pitch) * Math.sin(yaw), e[1] + l * Math.sin(pitch), e[2] + l * Math.cos(pitch) * Math.cos(yaw)], p00: c.p00, p11: c.p11, sx: c.sx, sy: c.sy };
  }
  function angles(c) {
    var d = sub(c.at, c.eye);
    return [Math.atan2(d[0], d[2]), Math.atan2(d[1], Math.sqrt(d[0] * d[0] + d[2] * d[2]))];
  }
  /* the way out: turn round to the window as a person would, then walk to it, keeping its light in the middle
     so neither curtain comes across */
  function leave(c, w) {
    var a = angles(c), turn = glide(w / .62), walk = glide((w - .3) / .7);
    var end = view(V.exit.end, V.exit.at, lens(80, 72));
    var eye = mix3(c.eye, end.eye, walk), yaw = mix(a[0], Math.atan2(V.exit.look[0] - eye[0], V.exit.look[1] - eye[2]), turn), pitch = mix(a[1], .015, turn);
    var at = [eye[0] + 100 * Math.cos(pitch) * Math.sin(yaw), eye[1] + 100 * Math.sin(pitch), eye[2] + 100 * Math.cos(pitch) * Math.cos(yaw)];
    return { eye: eye, at: at, p00: 1 / mix(1 / c.p00, 1 / end.p00, turn), p11: 1 / mix(1 / c.p11, 1 / end.p11, turn), sx: 0, sy: 0 };
  }
  /* f.p runs exactly as in version 1: the sheet, the walls, the light, then its walk round the room (.46 to .77).
     f.exit then takes you out through the window. f.look and f.tilt are the visitor's drag while inside. */
  function story(f) {
    var p = f.p, fold = ease((p - .055) / .27), build = clamp((p - .27) / .2);
    var c;
    if (p < .45) {
      var k = glide((p - .05) / .4), a = overhead(), b = tourCam(0);
      c = between(a, b, k);
      var arc = Math.sin(PI * k);                            // swing up and over the wall on the way in
      c.eye = [c.eye[0] - 40 * arc, c.eye[1] + 55 * arc, c.eye[2] + 40 * arc];
    } else c = tourCam(clamp((p - .46) / .31));
    var inside = ease((p - .43) / .04) * (1 - ease(f.exit / .2));
    if (inside && (f.look || f.tilt)) {
      var g = angles(c);
      c = aim(c, g[0] + f.look * inside, Math.max(-.7, Math.min(.7, g[1] + f.tilt * inside)));
    }
    if (f.exit > 0) c = leave(c, f.exit);
    return { fold: Math.max(fold, f.lift * (1 - fold)), build: build, cam: c, exit: f.exit };
  }

  /* stepped inside: from wherever the story has the camera (k 0) to the visitor's own (k 1). The room is whole by
     then, whatever the story's walls are doing, and the lens opens wider. */
  function stepped(s, w) {
    var k = w.k, c = s.cam, a = angles(c), d = w.yaw - a[0], last = w.d == null ? 0 : w.d;
    d = last + Math.atan2(Math.sin(d - last), Math.cos(d - last));
    w.d = d;
    var yaw = a[0] + d * k, pitch = mix(a[1], w.pitch, k), eye = mix3(c.eye, w.eye, k);
    var v = view(eye, eye, lens(96, aspect < 1 ? 92 : 84));
    s.cam = {
      eye: eye, at: [eye[0] + 100 * Math.cos(pitch) * Math.sin(yaw), eye[1] + 100 * Math.sin(pitch), eye[2] + 100 * Math.cos(pitch) * Math.cos(yaw)],
      p00: 1 / mix(1 / c.p00, 1 / v.p00, k), p11: 1 / mix(1 / c.p11, 1 / v.p11, k), sx: c.sx * (1 - k), sy: c.sy * (1 - k)
    };
    s.fold = mix(s.fold, 1, k); s.build = mix(s.build, 1, k); s.exit *= 1 - k;
  }

  function matrices(c) {
    var back = norm(sub(c.eye, c.at)), right = norm(cross([0, 1, 0], back)), up = cross(back, right), e = c.eye;
    var d = Math.sqrt(dot(sub(c.eye, c.at), sub(c.eye, c.at))), near = Math.max(3, d - 900), far = d + 1100;
    var P = new Float32Array([c.p00, 0, 0, 0, 0, c.p11, 0, 0, -c.sx, -c.sy, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]);
    var V = new Float32Array([right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0, -dot(right, e), -dot(up, e), -dot(back, e), 1]);
    return { vp: times(P, V), right: right, up: up, back: back };
  }

  /* ============ drawing ============ */
  function range(r) { gl.drawElements(gl.TRIANGLES, r[1], gl.UNSIGNED_INT, r[0] * 4); }

  /* everything solid, as seen from `eye`; mirror reflects the whole scene for reflection passes */
  function scene(vp, eye, s, o) {
    var u = main.u, mirror = o.mirror || IDENT, pass = o.pass || 0;
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniformMatrix4fv(u.uMirror, false, mirror);
    gl.uniform3fv(u.uEye, eye); gl.uniform1f(u.uPass, pass);
    gl.uniform1f(u.uBuild, pass ? 1 : s.build); gl.uniform1f(u.uFold, s.fold);
    var B = pass ? 1 : s.build, on = function (a, b) { return ease((B - a) / (b - a)); };
    gl.uniform4f(u.uSw, on(.55, .95), on(.4, .8), on(.05, .45), on(.3, .7));
    gl.uniform1f(u.uXray, pass ? 0 : state.xray); gl.uniform1f(u.uAlpha, 1);
    var relief = Math.max(.001, ease(s.fold * 1.4 - .4));

    gl.uniformMatrix4fv(u.uModel, false, IDENT); gl.uniform1f(u.uWall, 0);
    if (!o.noFloor) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.plan);
      gl.uniform1f(u.uFloor, 1); range(geo.groups.floor); gl.uniform1f(u.uFloor, 0);
    }
    KEYS.forEach(function (k) {
      var w = wallPose(k, s.fold);
      if (o.skip === k) return;
      if (pass !== 2 && dot(sub(eye, w.o), w.front) <= 0) return;      // doll's house: no wall between you and the room
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[k]);
      gl.uniformMatrix4fv(u.uModel, false, w.m); gl.uniform1f(u.uWall, 1); gl.uniform1f(u.uLen, WALLS[k].len); gl.uniform1f(u.uRelief, relief);
      range(geo.groups['wall' + k]);
    });
    gl.uniformMatrix4fv(u.uModel, false, IDENT); gl.uniform1f(u.uWall, 0);
    if (pass || s.build > 0) {
      if (!o.noCeil && (pass || eye[1] < 190)) range(geo.groups.ceil);
      var ghost = !pass && state.xray > .01;
      if (ghost) { gl.enable(gl.BLEND); gl.depthMask(false); gl.uniform1f(u.uAlpha, 1 - .86 * state.xray); }
      range(geo.groups.furn);
      if (geo.groups.mirror && o.skip !== 'mirror') range(geo.groups.mirror);
      if (ghost) { gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(u.uAlpha, 1); }
    }
  }

  var CUBE = [[[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]]];
  /* what gold and lacquer reflect: the room itself, seen from its middle */
  function captureEnv() {
    var size = 128, eye = V.env, depth = gl.createRenderbuffer(), fb = gl.createFramebuffer();
    var blank = gl.createTexture();
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_CUBE_MAP, blank);
    for (var i = 0; i < 6; i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([100, 80, 60, 255]));
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    env = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, env);
    for (i = 0; i < 6; i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, size, size);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, blank);              // never read the map being written
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    gl.viewport(0, 0, size, size); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    CUBE.forEach(function (face, n) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + n, env, 0);
      gl.clearColor(.2, .16, .11, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var f = face[0], up = face[1], back = [-f[0], -f[1], -f[2]], right = cross(up, back), u2 = cross(back, right);
      var P = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1.004, -1, 0, 0, -4.008, 0]);
      var V = new Float32Array([right[0], u2[0], back[0], 0, right[1], u2[1], back[1], 0, right[2], u2[2], back[2], 0, -dot(right, eye), -dot(u2, eye), -dot(back, eye), 1]);
      scene(times(P, V), eye, { build: 1, fold: 1 }, { pass: 2, noFloor: false });
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, env);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
    gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(depth); gl.deleteTexture(blank);
  }

  function glows(m, c, strength) {
    gl.useProgram(glow.p); gl.bindVertexArray(quadVao);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    var vp = m.vp;
    V.glows.forEach(function (g) {
      var to = norm(sub(c.eye, [g[0], g[1], g[2]])), at = [g[0] + to[0] * 9, g[1] + to[1] * 9, g[2] + to[2] * 9];
      var x = vp[0] * at[0] + vp[4] * at[1] + vp[8] * at[2] + vp[12], y = vp[1] * at[0] + vp[5] * at[1] + vp[9] * at[2] + vp[13];
      var w = vp[3] * at[0] + vp[7] * at[1] + vp[11] * at[2] + vp[15];
      if (w < 12) return;
      gl.uniform4f(glow.u.uRect, x / w, y / w, g[3] * c.p00 / w, g[3] * c.p11 / w);
      var k = g[4] * strength;
      gl.uniform3f(glow.u.uTint, k, k * .78, k * .46);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.BLEND); gl.depthMask(true);
  }

  function onScreen(vp, points) {
    return points.some(function (p) {
      var w = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
      return w > 0 && Math.abs(vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12]) < w * 1.15 && Math.abs(vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13]) < w * 1.15;
    });
  }
  /* reflection in the plane through p with normal n */
  function mirrorMatrix(p, n) {
    var a = n[0], b = n[1], c = n[2], d = 2 * dot(p, n);
    return new Float32Array([1 - 2 * a * a, -2 * a * b, -2 * a * c, 0, -2 * a * b, 1 - 2 * b * b, -2 * b * c, 0, -2 * a * c, -2 * b * c, 1 - 2 * c * c, 0, d * a, d * b, d * c, 1]);
  }

  function draw(f) {
    if (!main || gl.isContextLost()) return;
    var s = story(f);
    if (f.free && f.free.k > 0) stepped(s, f.free);
    var c = s.cam, m = matrices(c), u = main.u;
    gl.useProgram(main.p); gl.bindVertexArray(vao);
    gl.uniform1f(u.uStep, f.free ? f.free.k : 0);
    gl.uniform1f(u.uExp, V.exposure * (1 + 2.6 * ease((s.exit - .55) / .45)));    // the window takes over
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.rug);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_CUBE_MAP, env);

    var Mi = V.mirror || { p: [0, 0, 0], n: [0, 1, 0] }, off = dot(sub(c.eye, Mi.p), Mi.n);
    var mirrorSeen = !!V.mirror && c.eye[1] < 140 && s.build > .02 && off > Mi.gap && onScreen(m.vp, Mi.pts);
    if (s.build > 0) {
      /* reflections first: the mirror when it is in view, then the polished floor */
      var pass = function (t, mat, eye, opt) {
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, t.w, t.h);
        gl.clearColor(.2, .16, .11, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        opt.mirror = mat; opt.pass = 1;
        scene(m.vp, eye, s, opt);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.generateMipmap(gl.TEXTURE_2D);
      };
      if (mirrorSeen) {
        if (!Mi.wall) gl.uniform4f(u.uClip, Mi.n[0], Mi.n[1], Mi.n[2], dot(Mi.p, Mi.n));
        pass(refl.mirror, mirrorMatrix(Mi.p, Mi.n), sub(c.eye, [2 * off * Mi.n[0], 2 * off * Mi.n[1], 2 * off * Mi.n[2]]), { skip: Mi.skip || 'mirror' });
        gl.uniform4f(u.uClip, 0, 0, 0, 0);
      }
      pass(refl.floor, new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), [c.eye[0], -c.eye[1], c.eye[2]], { noFloor: true });
    }

    gl.viewport(0, 0, canvas.width, canvas.height);
    var b = ease(s.build * 1.4);
    gl.clearColor(mix(.070, .105, b), mix(.060, .085, b), mix(.049, .062, b), 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    {
      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, refl.floor.t);
      /* whatever carries the mirror samples the mirror's own picture */
      var o = { skip: mirrorSeen ? (Mi.skip || 'mirror') : null };
      scene(m.vp, c.eye, s, o);
      if (mirrorSeen) {
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, refl.mirror.t);
        if (Mi.wall) {
          var w = wallPose(Mi.wall, s.fold);
          if (dot(sub(c.eye, w.o), w.front) > 0) {
            gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[Mi.wall]);
            gl.uniformMatrix4fv(u.uModel, false, w.m); gl.uniform1f(u.uWall, 1); gl.uniform1f(u.uLen, WALLS[Mi.wall].len); gl.uniform1f(u.uRelief, 1); gl.uniform1f(u.uAlpha, 1);
            range(geo.groups[Mi.group]);
          }
        } else {
          gl.uniformMatrix4fv(u.uModel, false, IDENT); gl.uniform1f(u.uWall, 0); gl.uniform1f(u.uAlpha, 1);
          range(geo.groups[Mi.group]);
        }
      }
      /* dimensions and labels round the sheet, until the walls are up */
      var paper = 1 - ease(s.fold * 2.2);
      if (paper > .01) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
        gl.uniform1f(u.uAlpha, paper); gl.uniform1f(u.uFold, s.fold);
        KEYS.forEach(function (k) {
          var w = wallPose(k, s.fold);
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[k]);
          gl.uniformMatrix4fv(u.uModel, false, w.m); gl.uniform1f(u.uWall, 1); gl.uniform1f(u.uLen, WALLS[k].len); gl.uniform1f(u.uRelief, 0);
          range(margins[k]);
        });
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.plan);
        gl.uniformMatrix4fv(u.uModel, false, IDENT); gl.uniform1f(u.uWall, 0); gl.uniform1f(u.uFloor, 1); range(margins.floor); gl.uniform1f(u.uFloor, 0);
        gl.disable(gl.BLEND); gl.depthMask(true);
      }
      var shine = ease((s.build - .55) / .45) * (1 - state.xray);
      if (shine > .01) glows(m, c, shine);
    }
    if (f.ring) ring(m.vp, f.ring);
    return {
      fold: s.fold, build: s.build, pts: f.pins ? pins(f.pins, m.vp, c.eye, s.fold) : [],
      cam: { eye: c.eye, right: m.right, up: m.up, back: m.back, p00: c.p00, p11: c.p11, sx: c.sx, sy: c.sy }
    };
  }

  /* ============ walking ============ */
  /* where a click would take you: a thin ring lying on the floor */
  var ringProg, ringVao, ringCount;
  function ring(vp, r) {
    if (!ringProg) {
      ringProg = program('#version 300 es\nlayout(location=0)in vec3 a;uniform mat4 uVP;uniform vec2 uAt;out float e;' +
        'void main(){e=a.z;gl_Position=uVP*vec4(a.x+uAt.x,.8,a.y+uAt.y,1.);}',
        '#version 300 es\nprecision mediump float;uniform float uA;in float e;out vec4 o;' +
        'void main(){vec3 c=mix(vec3(.10,.07,.04),vec3(.91,.66,.30),step(.5,e));float a=uA*(e>.5?.95:.5);o=vec4(c*a,a);}', ['uVP', 'uAt', 'uA']);
      var v = [], n = 48, band = function (r0, r1, tone) {
        for (var i = 0; i < n; i++) {
          var a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, q = function (th, rr) { v.push(rr * Math.cos(th), rr * Math.sin(th), tone); };
          q(a, r0); q(a, r1); q(b, r1); q(a, r0); q(b, r1); q(b, r0);
        }
      };
      band(4.6, 7.6, 0); band(5.4, 6.8, 1); band(0, 1.2, 1);
      ringCount = v.length / 3;
      ringVao = gl.createVertexArray(); gl.bindVertexArray(ringVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    }
    gl.useProgram(ringProg.p); gl.bindVertexArray(ringVao);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.uniformMatrix4fv(ringProg.u.uVP, false, vp); gl.uniform2f(ringProg.u.uAt, r.x, r.z); gl.uniform1f(ringProg.u.uA, r.a);
    gl.drawArrays(gl.TRIANGLES, 0, ringCount);
    gl.disable(gl.BLEND); gl.depthMask(true);
  }

  /* How high the furniture stands over each square inch of floor, read off the model itself: what stops a visitor
     walking, and what the little plan draws. The rug is walked on; anything wholly above the head is not in the way. */
  function survey() {
    var nx = X, nz = Z, high = new Float32Array(nx * nz), rug = [X, Z, 0, 0], from = geo.groups.furn[0], to = from + geo.groups.furn[1];
    for (var i = from; i < to; i += 3) {
      var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9, isRug = false;
      for (var k = 0; k < 3; k++) {
        var v = geo.index[i + k], x = geo.pos[v * 3], y = geo.pos[v * 3 + 1], z = geo.pos[v * 3 + 2];
        if (geo.mat[v] === M.rug) isRug = true;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
      }
      if (isRug) { rug = [Math.min(rug[0], x0), Math.min(rug[1], z0), Math.max(rug[2], x1), Math.max(rug[3], z1)]; continue; }
      if (y0 > 70 || y1 < 1) continue;
      for (var cz = Math.max(0, Math.floor(z0)); cz <= Math.min(nz - 1, Math.floor(z1)); cz++) {
        for (var cx = Math.max(0, Math.floor(x0)); cx <= Math.min(nx - 1, Math.floor(x1)); cx++) {
          high[cz * nx + cx] = Math.max(high[cz * nx + cx], y1);
        }
      }
    }
    return { size: [X, Z], high: high, rug: rug };
  }

  /* The floor as a visitor can use it: where there is room to stand, the way from one spot to another, what a pointer
     is on, and the little plan. All in inches, as room-geo.js has them. */
  var BODY = 12, ASIDE = 16, CELL = 2;            /* clear of furniture, and further from the walls */
  function floor(from) {
    var sv = survey(), high = sv.high, gx = Math.ceil(X / CELL), gz = Math.ceil(Z / CELL), free = new Uint8Array(gx * gz);
    var i, j, dx, dz;
    for (j = 0; j < gz; j++) for (i = 0; i < gx; i++) {
      var x = (i + .5) * CELL, z = (j + .5) * CELL, yes = x >= ASIDE && x <= X - ASIDE && z >= ASIDE && z <= Z - ASIDE;
      for (dz = -BODY; dz <= BODY && yes; dz++) for (dx = -BODY; dx <= BODY; dx++) {
        if (dx * dx + dz * dz > BODY * BODY) continue;
        if (high[Math.min(Z - 1, Math.floor(z + dz)) * X + Math.min(X - 1, Math.floor(x + dx))] > 4) { yes = false; break; }
      }
      free[j * gx + i] = yes ? 1 : 0;
    }
    var cell = function (x, z) { return Math.floor(z / CELL) * gx + Math.floor(x / CELL); };
    var ok = function (x, z) { return x >= 0 && x < X && z >= 0 && z < Z && free[cell(x, z)] === 1; };
    var middle = function (c) { return [(c % gx + .5) * CELL, (Math.floor(c / gx) + .5) * CELL]; };
    var around = function (c, fn) {
      var ci = c % gx, cj = Math.floor(c / gx);
      for (var b = -1; b <= 1; b++) for (var a = -1; a <= 1; a++) {
        var ni = ci + a, nj = cj + b;
        if ((!a && !b) || ni < 0 || nj < 0 || ni >= gx || nj >= gz || !free[nj * gx + ni]) continue;
        if (a && b && (!free[cj * gx + ni] || !free[nj * gx + ci])) continue;          /* no cutting corners */
        fn(nj * gx + ni, a && b ? 1.4142 : 1);
      }
    };
    function nearest(x, z) {
      if (ok(x, z)) return [x, z];
      var best = null, least = 1e12;
      for (var c = 0; c < free.length; c++) {
        if (!free[c]) continue;
        var m = middle(c), d = (m[0] - x) * (m[0] - x) + (m[1] - z) * (m[1] - z);
        if (d < least) { least = d; best = m; }
      }
      return best;
    }
    /* keep only what can be walked to from where one arrives */
    var start = nearest(from[0], from[1]), had = new Uint8Array(gx * gz), queue = [cell(start[0], start[1])];
    had[queue[0]] = 1;
    while (queue.length) around(queue.pop(), function (n) { if (!had[n]) { had[n] = 1; queue.push(n); } });
    for (i = 0; i < free.length; i++) free[i] = had[i];

    function straight(a, b) {
      var n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])));
      for (var i = 1; i <= n; i++) if (!ok(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n))) return false;
      return true;
    }
    /* the shortest way over the floor cells, then pulled straight wherever nothing is in the line */
    function path(a, b) {
      if (straight(a, b)) return [b];
      var s = cell(a[0], a[1]), t = cell(b[0], b[1]), g = [], came = [], done = [], open = [[0, s]], to = middle(t);
      g[s] = 0;
      while (open.length) {
        var at = 0;
        for (var i = 1; i < open.length; i++) if (open[i][0] < open[at][0]) at = i;
        var c = open[at][1];
        open[at] = open[open.length - 1];
        open.pop();
        if (c === t) break;
        if (done[c]) continue;
        done[c] = true;
        around(c, function (n, step) {
          var d = g[c] + step;
          if (g[n] !== undefined && g[n] <= d) return;
          g[n] = d; came[n] = c;
          var m = middle(n);
          open.push([d + Math.sqrt((m[0] - to[0]) * (m[0] - to[0]) + (m[1] - to[1]) * (m[1] - to[1])) / CELL, n]);
        });
      }
      var way = [b];
      for (var k = came[t]; k !== undefined && k !== s; k = came[k]) way.unshift(middle(k));
      var out = [], here = a, n = 0;
      while (n < way.length) {
        var far = way.length - 1;
        while (far > n && !straight(here, way[far])) far--;
        out.push(here = way[far]);
        n = far + 1;
      }
      return out;
    }
    /* the spot of floor under a pointer (nx, ny from -1 to 1), or null for a wall, the ceiling or a piece of furniture */
    function pick(c, nx, ny) {
      var a = (nx - c.sx) / c.p00, b = (ny - c.sy) / c.p11, e = c.eye;
      var d = norm([c.right[0] * a + c.up[0] * b - c.back[0], c.right[1] * a + c.up[1] * b - c.back[1], c.right[2] * a + c.up[2] * b - c.back[2]]);
      if (d[1] > -.02) return null;
      var end = e[1] / -d[1];
      for (var t = 0; t < end; t += 1.5) {
        var x = e[0] + d[0] * t, z = e[2] + d[2] * t;
        if (x < 0 || x >= X || z < 0 || z >= Z) return null;
        if (e[1] + d[1] * t < high[Math.floor(z) * X + Math.floor(x)]) return null;
      }
      var px = e[0] + d[0] * end, pz = e[2] + d[2] * end;
      return px >= 0 && px < X && pz >= 0 && pz < Z ? [px, pz] : null;
    }
    return { ok: ok, nearest: nearest, path: path, pick: pick, plan: function (box) { return plan(box, sv); } };
  }

  /* the outline of everything standing higher than `over`, as closed lines */
  function outlines(sv, over) {
    var high = sv.high, on = function (i, j) { return i >= 0 && j >= 0 && i < X && j < Z && high[j * X + i] > over ? 1 : 0; };
    var ends = {}, segs = [];
    var key = function (p) { return p[0] + ',' + p[1]; };
    var seg = function (a, b) {
      var n = segs.push([a, b]) - 1;
      (ends[key(a)] = ends[key(a)] || []).push(n);
      (ends[key(b)] = ends[key(b)] || []).push(n);
    };
    for (var j = -1; j < Z; j++) for (var i = -1; i < X; i++) {
      var t = [i + 1, j + .5], r = [i + 1.5, j + 1], b = [i + 1, j + 1.5], l = [i + .5, j + 1];
      var c = on(i, j) * 8 + on(i + 1, j) * 4 + on(i + 1, j + 1) * 2 + on(i, j + 1);
      if (c === 1 || c === 14) seg(l, b); else if (c === 2 || c === 13) seg(b, r); else if (c === 3 || c === 12) seg(l, r);
      else if (c === 4 || c === 11) seg(t, r); else if (c === 6 || c === 9) seg(t, b); else if (c === 7 || c === 8) seg(t, l);
      else if (c === 5) { seg(t, l); seg(b, r); } else if (c === 10) { seg(t, r); seg(l, b); }
    }
    var used = [], d = '';
    var thin = function (p, from, to, keep) {
      var a = p[from], b = p[to], len = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1])) || 1, far = 0, at = 0;
      for (var i = from + 1; i < to; i++) {
        var off = Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / len;
        if (off > far) { far = off; at = i; }
      }
      if (far > .8) { thin(p, from, at, keep); keep[at] = true; thin(p, at, to, keep); }
    };
    segs.forEach(function (first, n) {
      if (used[n]) return;
      used[n] = true;
      var line = [first[0], first[1]];
      for (;;) {
        var tip = line[line.length - 1], next = (ends[key(tip)] || []).filter(function (m) { return !used[m]; })[0];
        if (next === undefined) break;
        used[next] = true;
        line.push(key(segs[next][0]) === key(tip) ? segs[next][1] : segs[next][0]);
      }
      var xs = line.map(function (p) { return p[0]; }), ys = line.map(function (p) { return p[1]; });
      if ((Math.max.apply(null, xs) - Math.min.apply(null, xs)) * (Math.max.apply(null, ys) - Math.min.apply(null, ys)) < 80) return;
      var half = line.length >> 1, keep = {};
      keep[0] = keep[half] = true;
      thin(line, 0, half, keep);
      thin(line, half, line.length - 1, keep);
      d += 'M' + line.filter(function (p, i) { return keep[i]; }).map(function (p) { return p[0] + ' ' + p[1]; }).join('L') + 'Z';
    });
    return d;
  }

  /* The plan, wall A at the top. Doors, window and mirror are where room-geo.js builds them on walls B and C. */
  var WINDOW = [48, 108], DOORS = [[0, 39, 4, 34.5], [91, 125, 94, 122]], GLASS = [45, 85], THICK = 5;
  function plan(box, sv) {
    var NS = 'http://www.w3.org/2000/svg';
    var make = function (tag, attrs, into) {
      var n = document.createElementNS(NS, tag);
      for (var k in attrs) n.setAttribute(k, attrs[k]);
      if (into) into.appendChild(n);
      return n;
    };
    var svg = make('svg', { viewBox: (-THICK - 5) + ' ' + (-THICK - 5) + ' ' + (X + 2 * THICK + 10) + ' ' + (Z + 2 * THICK + 10), focusable: 'false' });
    var line = function (x1, y1, x2, y2) { return 'M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2; };
    var T = THICK, walls = line(0, 0, X, 0) + line(-T, -T, X + T, -T) + line(0, 0, 0, Z) + line(-T, -T, -T, Z + T) +
      line(X, 0, X, WINDOW[0]) + line(X, WINDOW[1], X, Z) + line(X + T, -T, X + T, WINDOW[0]) + line(X + T, WINDOW[1], X + T, Z + T) +
      line(X, WINDOW[0], X + T, WINDOW[0]) + line(X, WINDOW[1], X + T, WINDOW[1]);
    var xs = [[-T, 0], [DOORS[0][1], DOORS[1][0]], [DOORS[1][1], X + T]];
    walls += line(DOORS[0][1], Z, DOORS[1][0], Z) + line(DOORS[1][1], Z, X, Z);
    xs.forEach(function (r) { walls += line(r[0], Z + T, r[1], Z + T); });
    var openings = line(X + T / 2, WINDOW[0], X + T / 2, WINDOW[1]) + line(X, WINDOW[0], X, WINDOW[1]) + line(X + T, WINDOW[0], X + T, WINDOW[1]);
    DOORS.forEach(function (d) {
      walls += line(d[0], Z, d[0], Z + T) + line(d[1], Z, d[1], Z + T);
      openings += 'M' + d[2] + ' ' + (Z + 1) + 'H' + d[3] + 'V' + (Z + 3) + 'H' + d[2] + 'Z';
    });
    make('rect', { 'class': 'rug', x: sv.rug[0], y: sv.rug[1], width: sv.rug[2] - sv.rug[0], height: sv.rug[3] - sv.rug[1] }, svg);
    make('path', { 'class': 'top', d: outlines(sv, 27) }, svg);
    make('path', { 'class': 'things', d: outlines(sv, 4) }, svg);
    make('path', { 'class': 'openings', d: openings + line(GLASS[0], Z - 1.5, GLASS[1], Z - 1.5) }, svg);
    make('path', { 'class': 'walls', d: walls }, svg);
    var you = make('g', {}, svg), cone = make('path', { 'class': 'cone' }, you);
    make('circle', { 'class': 'dot', r: 4.6 }, you);
    box.textContent = '';
    box.appendChild(svg);
    return {
      /* yaw as the camera has it; half the width of the view, in radians */
      show: function (x, z, yaw, half) {
        var r = 34, h = Math.min(half, .9), c = r * Math.cos(h), n = r * Math.sin(h);
        you.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + z.toFixed(1) + ') rotate(' + (90 - yaw * 180 / PI).toFixed(1) + ')');
        cone.setAttribute('d', 'M0 0L' + c.toFixed(1) + ' ' + (-n).toFixed(1) + 'A' + r + ' ' + r + ' 0 0 1 ' + c.toFixed(1) + ' ' + n.toFixed(1) + 'Z');
      },
      at: function (ev) {
        var m = svg.getScreenCTM();
        if (!m) return null;
        var p = svg.createSVGPoint();
        p.x = ev.clientX; p.y = ev.clientY;
        p = p.matrixTransform(m.inverse());
        return [Math.max(0, Math.min(X - 1, p.x)), Math.max(0, Math.min(Z - 1, p.y))];
      }
    };
  }


  /* ============ where the notes are pinned ============ */
  /* Each pin is a point of the room (or of a wall as it folds: from `a` lying flat to `b` standing). Back come its
     place on the screen and, if it asks to be tested, whether anything stands in front of it. The test is an
     occlusion query against the picture just drawn; its answer arrives a frame later (see poll). */
  var dotProg, queries = [], seen = [], waiting = [];
  var DVS = '#version 300 es\nlayout(location=0)in vec2 a;uniform vec4 uAt;uniform vec2 uSize;void main(){gl_Position=uAt+vec4(a*uSize*uAt.w,0.,0.);}';
  var DFS = '#version 300 es\nprecision mediump float;out vec4 o;void main(){o=vec4(0.);}';

  function clip(vp, p) {
    return [0, 1, 2, 3].map(function (r) { return vp[r] * p[0] + vp[4 + r] * p[1] + vp[8 + r] * p[2] + vp[12 + r]; });
  }
  function pins(list, vp, eye, fold) {
    if (!dotProg) dotProg = program(DVS, DFS, ['uAt', 'uSize']);
    poll();
    gl.useProgram(dotProg.p); gl.bindVertexArray(quadVao);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false); gl.colorMask(false, false, false, false);
    gl.uniform2f(dotProg.u.uSize, 3 / canvas.width, 3 / canvas.height);
    var out = list.map(function (pin, i) {
      var p = pin.p;
      if (pin.wall) {
        var l = mix3(pin.a, pin.b, fold), M = wallPose(pin.wall, fold).m;
        p = [0, 1, 2].map(function (r) { return M[r] * l[0] + M[4 + r] * l[1] + M[8 + r] * l[2] + M[12 + r]; });
      }
      var q = clip(vp, p), front = q[3] > 6;
      var at = { x: (q[0] / q[3] + 1) / 2 * W, y: (1 - q[1] / q[3]) / 2 * Ht, front: front };
      if (pin.test && front && !waiting[i] && Math.abs(q[0]) < q[3] && Math.abs(q[1]) < q[3]) {
        var to = norm(sub(eye, p));                                    /* just off the surface it is pinned to */
        gl.uniform4fv(dotProg.u.uAt, clip(vp, [p[0] + to[0] * 2.5, p[1] + to[1] * 2.5, p[2] + to[2] * 2.5]));
        if (!queries[i]) queries[i] = gl.createQuery();
        gl.beginQuery(gl.ANY_SAMPLES_PASSED, queries[i]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.endQuery(gl.ANY_SAMPLES_PASSED);
        waiting[i] = true;
      }
      return at;
    });
    gl.colorMask(true, true, true, true); gl.depthMask(true);
    return out;
  }
  /* take in any answers that have arrived; true while some are still on their way */
  function poll() {
    var more = false;
    waiting.forEach(function (w, i) {
      if (!w) return;
      if (gl.getQueryParameter(queries[i], gl.QUERY_RESULT_AVAILABLE)) { seen[i] = !!gl.getQueryParameter(queries[i], gl.QUERY_RESULT); waiting[i] = false; }
      else more = true;
    });
    return more;
  }

  function size(w, h) {
    W = w; Ht = h; aspect = W / Ht;
    ['floor', 'mirror'].forEach(function (k) {
      if (refl[k]) { gl.deleteFramebuffer(refl[k].f); gl.deleteTexture(refl[k].t); gl.deleteRenderbuffer(refl[k].d); }
      gl.activeTexture(gl.TEXTURE2);
      refl[k] = target(Math.max(2, canvas.width >> 1), Math.max(2, canvas.height >> 1));
      gl.generateMipmap(gl.TEXTURE_2D);
    });
  }

  setupPrograms();
  geo = G.build(false, null);
  return Promise.all([
    Promise.all(['vert', 'flat', 'share'].map(function (n) { return image(lightUrl.replace('light-vert', 'light-' + n)); })),
    Promise.all(['A', 'B', 'C', 'D', 'plan', 'rug'].map(function (n) { return image(base + n + '.webp' + (lightUrl.match(/\?.*$/) || [''])[0]); }))
  ]).then(function (got) {
    gl.activeTexture(gl.TEXTURE0);
    ['A', 'B', 'C', 'D', 'plan', 'rug'].forEach(function (n, i) { tex[n] = texture(got[1][i]); });
    dataTexture(got[0][0]);
    [[got[0][1], gl.TEXTURE5], [got[0][2], gl.TEXTURE6]].forEach(function (f) { gl.activeTexture(f[1]); var tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f[0]); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); });
    buildBuffers();
    gl.useProgram(main.p); gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.rug);
    captureEnv();
    return { size: size, draw: draw, poll: poll, seen: seen, floor: floor };
  });
  }

  if (G && window.MeetingLight) window.TypesRoom = { create: create, room: 'meeting-room' };
})();
