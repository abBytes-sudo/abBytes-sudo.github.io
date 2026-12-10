/* A working drawing stands up into the room it describes, driven by scrolling.
   Geometry comes from room-geo.js (sheet B-02) or room-b01.js (sheet B-01), and each room's light
   from a baked picture (see tools/bake.js). A page may hold more than one: later ones load when near.
   No libraries. If WebGL2 is missing or anything fails, the still pictures stay on the page. */
(function () {
  'use strict';
  var G = window.RoomGeo;

  /* everything about the first room that is not geometry */
  var B02 = {
    id: 'b02', size: [192, 156], albedo: {},
    view: {
      sheet: { ppi: 27.71 / 12, margin: [52, 14, 14, 56], plan: 38 },
      exposure: 1.85, balance: [.985, .975, 1.075],
      /* camera solved from the sheet's reference render: 10 ft behind wall D, level, 4 ft off the floor */
      cam: { eye: [-119.1, 48.9, 76.7], yaw: -0.0305, f: 1367.2, px: 751.6, py: 610.8, w: 1600, h: 1199 },
      over: { x: 96, z: [92, 66], halfW: [305, 188], halfH: [205, 250] },
      /* the walk inside: where you stand and what you look at */
      tour: [
        { eye: [14, 66, 128], at: [128, 44, 34], h: 82 },        // the bed
        { eye: [34, 62, 96], at: [192, 60, 70], h: 74 },         // the window
        { eye: [150, 64, 40], at: [62, 50, 156], h: 82 }         // doors and mirror
      ],
      env: [96, 62, 80],
      mirror: { group: 'wallC', wall: 'C', skip: 'C', gap: 5.65, p: [65, 64, 155.65], n: [0, 0, -1], pts: [[51, 16, 155.6], [79, 16, 155.6], [51, 111, 155.6], [79, 111, 155.6], [65, 64, 155.6]] },
      glows: [[40.5, 45, 9, 30, .17], [146, 45, 9, 30, .17], [96, 104, 78, 18, .08], [186, 70, 78, 62, .10]].concat(
        [[31, 17], [75, 17], [117, 17], [161, 17], [31, 139], [75, 139], [117, 139], [161, 139], [18, 55], [18, 101], [174, 55], [174, 101]]
          .map(function (p) { return [p[0], 127, p[1], 6.5, .42]; }))
    }
  };

  function mount(root, R) {
  var V = R.view, WALLS = R.WALLS || G.WALLS, X = R.size[0], Z = R.size[1];
  var pin = root.querySelector('.stage-pin'), canvas = pin.querySelector('canvas');
  var gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) { root.classList.remove('is-live'); root.classList.add('is-still'); return; }
  var base = root.getAttribute('data-room');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function fail(why) { root.classList.remove('is-live', 'is-ready'); root.classList.add('is-still'); if (window.console) console.warn('room: ' + why); }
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
    'layout(location=0)in vec3 aPos;layout(location=1)in vec3 aNrm;layout(location=2)in vec2 aUv;layout(location=3)in float aMat;uniform sampler2D uLight;' +
    'uniform mat4 uVP,uModel,uMirror;uniform float uRelief,uWall;' +
    'out vec3 vN,vW,vL,vG;out vec2 vUv;flat out int vMat;' +
    'void main(){vec3 p=aPos;if(uWall>.5)p.z=.04+p.z*uRelief;' +
    'vec4 w=uModel*vec4(p,1.);vW=w.xyz;vL=aPos;vN=mat3(uModel)*aNrm;vUv=aUv;vec3 L=texelFetch(uLight,ivec2(gl_VertexID%512,gl_VertexID/512),0).rgb;vG=L*L*6.;vMat=int(aMat+.5);gl_Position=uVP*(uMirror*w);}';

  var FS = '#version 300 es\nprecision highp float;precision highp int;' +
    'in vec3 vN,vW,vL,vG;in vec2 vUv;flat in int vMat;' +
    'uniform vec3 uAlb[' + NMAT + '],uEm[' + NMAT + '],uEye;' +
    'uniform sampler2D uDraw,uRug,uRefl;uniform samplerCube uEnv;' +
    'uniform vec2 uRes;uniform vec4 uClip;uniform float uWall,uFloor,uLen,uBuild,uFold,uXray,uAlpha,uPass,uExp;' +
    'out vec4 o;' +
    'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}' +
    'float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+17.1;a*=.5;}return s;}' +
    'vec3 env(vec3 r,float lod){vec3 c=textureLod(uEnv,r,lod).rgb;return c*c*4.;}' +
    'vec3 tone(vec3 x){x*=uExp*vec3(' + V.balance.map(num).join(',') + ');x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(1./2.2));}' +
    /* line work of the sheet at this point of a wall or of the floor */
    'float ink(){vec2 uv;if(uWall>.5){float k=' + num(V.sheet.ppi) + ';uv=vec2((' + num(V.sheet.margin[0]) + '+vL.x*k)/(' + num(V.sheet.margin[0] + V.sheet.margin[2]) + '+uLen*k),(' + num(V.sheet.margin[1]) + '+(132.-vL.y)*k)/(' + num(V.sheet.margin[1] + V.sheet.margin[3]) + '+132.*k));}' +
    'else{float m=' + num(V.sheet.plan / V.sheet.ppi) + ';uv=vec2((vW.x+m)/(' + num(X) + '+2.*m),(vW.z+m)/(' + num(Z) + '+2.*m));}' +
    'return clamp((1.-texture(uDraw,uv,-.8).r)*1.7,0.,1.);}' +
    'void main(){' +
    'if(dot(vW,uClip.xyz)<uClip.w)discard;' +                  /* nothing behind a mirror shows in it */
    'vec3 night=vec3(.070,.060,.049);vec3 line=mix(vec3(.93,.89,.80),vec3(.93,.70,.34),uFold);' +
    'if(vMat==' + PAPER + '){float k=ink()*uAlpha;if(k<.02)discard;o=vec4(line*k,k);return;}' +
    'vec3 n=normalize(vN),v=normalize(uEye-vW);if(dot(n,v)<0.)n=-n;float nv=clamp(dot(n,v),0.,1.);vec3 r=reflect(-v,n);' +
    'float fres=pow(1.-nv,5.);vec3 G=vG,alb=uAlb[vMat],c;' +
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
    'else if(vMat==' + M.screen + '){c=env(r,1.)*(.035+.4*fres)+.002;}' +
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
      if (im.naturalWidth !== 512 || im.naturalHeight !== Math.ceil((count + 1) / 512)) throw new Error('light does not match the model: run tools/bake.js');
      return im;
    });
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

    var n = at, pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), uv = new Float32Array(n * 2), mt = new Uint8Array(n);
    pos.set(geo.pos); pos.set(P, geo.count * 3); nrm.set(geo.nrm); uv.set(geo.uv); mt.set(geo.mat); mt.set(Mt, geo.count);
    var index = new Uint32Array(geo.index.length + I.length); index.set(geo.index); index.set(I, geo.index.length);

    vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    [[pos, 3, gl.FLOAT, false], [nrm, 3, gl.FLOAT, false], [uv, 2, gl.FLOAT, false], [mt, 1, gl.UNSIGNED_BYTE, false]].forEach(function (a, i) {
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
    main = program(VS, FS, ['uVP', 'uModel', 'uMirror', 'uRelief', 'uWall', 'uFloor', 'uLen', 'uAlb', 'uEm', 'uEye', 'uDraw', 'uRug', 'uRefl', 'uEnv', 'uRes', 'uBuild', 'uFold', 'uXray', 'uAlpha', 'uPass', 'uExp', 'uLight', 'uClip']);
    glow = program(QVS, GFS, ['uRect', 'uTint']);
    gl.useProgram(main.p);
    var alb = [], em = [];
    G.MATS.forEach(function (m) { alb.push.apply(alb, R.albedo[m.name] || m.albedo); em.push.apply(em, R.emit && R.emit[m.name] || m.emit); });
    gl.uniform3fv(main.u.uAlb, alb); gl.uniform3fv(main.u.uEm, em);
    gl.uniform1i(main.u.uDraw, 0); gl.uniform1i(main.u.uRug, 1); gl.uniform1i(main.u.uRefl, 2); gl.uniform1i(main.u.uEnv, 3); gl.uniform1i(main.u.uLight, 4);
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
  function renderFit() {
    var s = Math.max(W / CAM.w, Ht / CAM.h);
    return { s: s, off: [state.pan * Math.max(0, (CAM.w * s - W) / 2), 0] };
  }
  function renderCam() {
    var f = renderFit(), s = f.s;
    var e = CAM.eye;
    return { eye: e, at: [e[0] + 200 * Math.cos(CAM.yaw), e[1], e[2] + 200 * Math.sin(CAM.yaw)],
      p00: 2 * CAM.f * s / W, p11: 2 * CAM.f * s / Ht, sx: 2 * ((CAM.px - CAM.w / 2) * s + f.off[0]) / W, sy: 2 * (CAM.h / 2 - CAM.py) * s / Ht };
  }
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

  /* ============ the story, p from 0 to 1 ============ */
  var state = { p: 0, target: 0, lift: 0, look: 0, tilt: 0, pan: 0, xray: 0, xrayWant: 0 };
  function story(p) {
    var fold = ease((p - .055) / .27), build = clamp((p - .27) / .2);
    var c;
    if (p < .45) {
      var k = glide((p - .05) / .4), a = overhead(), b = tourCam(0);
      c = between(a, b, k);
      var arc = Math.sin(PI * k);                            // swing up and over the wall on the way in
      c.eye = [c.eye[0] - 40 * arc, c.eye[1] + 55 * arc, c.eye[2] + 40 * arc];
    } else if (p < .79) c = tourCam(clamp((p - .46) / .31));
    else c = between(tourCam(1), renderCam(), glide((p - .79) / .12));     // step back and hold: the model is the end
    return { fold: Math.max(fold, state.lift * (1 - fold)), build: build, cam: c };
  }

  function matrices(c) {
    var back = norm(sub(c.eye, c.at)), right = norm(cross([0, 1, 0], back)), up = cross(back, right), e = c.eye;
    var d = Math.sqrt(dot(sub(c.eye, c.at), sub(c.eye, c.at))), near = Math.max(3, d - 900), far = d + 1100;
    var P = new Float32Array([c.p00, 0, 0, 0, 0, c.p11, 0, 0, -c.sx, -c.sy, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]);
    var V = new Float32Array([right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0, -dot(right, e), -dot(up, e), -dot(back, e), 1]);
    return { vp: times(P, V), right: right, up: up, back: back };
  }
  /* drag turns the head while standing inside */
  function turned(c) {
    var inside = ease((state.p - .43) / .04) * (1 - ease((state.p - .78) / .04));
    if (!inside || (!state.look && !state.tilt)) return c;
    var d = sub(c.at, c.eye), yaw = Math.atan2(d[0], d[2]) + state.look * inside, flat = Math.sqrt(d[0] * d[0] + d[2] * d[2]);
    var pitch = Math.max(-.7, Math.min(.7, Math.atan2(d[1], flat) + state.tilt * inside)), l = Math.sqrt(dot(d, d));
    return { eye: c.eye, at: [c.eye[0] + l * Math.cos(pitch) * Math.sin(yaw), c.eye[1] + l * Math.sin(pitch), c.eye[2] + l * Math.cos(pitch) * Math.cos(yaw)], p00: c.p00, p11: c.p11, sx: c.sx, sy: c.sy };
  }

  /* ============ drawing ============ */
  function range(r) { gl.drawElements(gl.TRIANGLES, r[1], gl.UNSIGNED_INT, r[0] * 4); }

  /* everything solid, as seen from `eye`; mirror reflects the whole scene for reflection passes */
  function scene(vp, eye, s, o) {
    var u = main.u, mirror = o.mirror || IDENT, pass = o.pass || 0;
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniformMatrix4fv(u.uMirror, false, mirror);
    gl.uniform3fv(u.uEye, eye); gl.uniform1f(u.uPass, pass);
    gl.uniform1f(u.uBuild, pass ? 1 : s.build); gl.uniform1f(u.uFold, s.fold);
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

  function draw() {
    if (!main || gl.isContextLost()) return;
    var s = story(state.p), c = turned(s.cam), m = matrices(c), u = main.u;
    gl.useProgram(main.p); gl.bindVertexArray(vao);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.rug);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_CUBE_MAP, env);

    var Mi = V.mirror, off = dot(sub(c.eye, Mi.p), Mi.n);
    var mirrorSeen = c.eye[1] < 140 && s.build > .02 && off > Mi.gap && onScreen(m.vp, Mi.pts);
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
    chrome(s);
  }

  /* ============ words and controls ============ */
  var $$ = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
  var beats = $$('[data-beat]'), bar = root.querySelector('.stage-progress i'), xrayBtn = root.querySelector('[data-xray]'), cue = root.querySelector('.stage-cue');
  var RANGES = [[-1, .06], [.09, .27], [.3, .46], [.52, .8], [.9, 2]];
  function chrome() {
    var p = state.p;
    beats.forEach(function (b, i) { b.classList.toggle('on', p >= RANGES[i][0] && p <= RANGES[i][1]); });
    bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    var canXray = p > .46 && p < .8;
    xrayBtn.classList.toggle('on', canXray); xrayBtn.tabIndex = canXray ? 0 : -1;
    if (!canXray && state.xrayWant) setXray(0);
    cue.classList.toggle('on', p < .03);
    root.setAttribute('data-p', p.toFixed(3));
  }
  function setXray(v) { state.xrayWant = v; xrayBtn.setAttribute('aria-pressed', v ? 'true' : 'false'); xrayBtn.textContent = v ? 'Hide the drawing' : 'Show the drawing'; paint(); }

  var raf = 0, t0 = 0;
  function paint() { if (!raf) raf = requestAnimationFrame(step); }
  function step(now) {
    raf = 0;
    var more = false;
    var d = state.target - state.p;
    if (Math.abs(d) > .0004 && !calm) { state.p += d * .16; more = true; } else state.p = state.target;
    var x = state.xrayWant - state.xray;
    if (Math.abs(x) > .01 && !calm) { state.xray += x * .14; more = true; } else state.xray = state.xrayWant;
    /* on first view the walls stir, to show the sheet can stand */
    if (!calm && t0 && state.target < .002) {
      var k = (now - t0) / 2600;
      state.lift = .11 * ease(k);
      if (k < 1) more = true;
    }
    draw();
    if (more) paint();
  }
  function onScroll() {
    var r = root.getBoundingClientRect(), span = r.height - pin.offsetHeight;
    var t = clamp(-r.top / (span || 1));
    if (Math.abs(t - state.target) > .01) { state.look *= .5; state.tilt *= .5; }
    state.target = t;
    if (t < .8) state.pan = 0;
    if (r.bottom > -50 && r.top < (window.innerHeight || 800) + 50) paint();
  }
  function size() {
    W = pin.clientWidth || 1; Ht = pin.clientHeight || 1; aspect = W / Ht;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(2600000 / (W * Ht)));
    var cw = Math.round(W * dpr), ch = Math.round(Ht * dpr);
    if (cw !== canvas.width || ch !== canvas.height) {
      canvas.width = cw; canvas.height = ch;
      ['floor', 'mirror'].forEach(function (k) {
        if (refl[k]) { gl.deleteFramebuffer(refl[k].f); gl.deleteTexture(refl[k].t); gl.deleteRenderbuffer(refl[k].d); }
        gl.activeTexture(gl.TEXTURE2);
        refl[k] = target(Math.max(2, cw >> 1), Math.max(2, ch >> 1));
        gl.generateMipmap(gl.TEXTURE_2D);
      });
    }
    onScroll();
    draw();
  }

  function wire() {
    xrayBtn.addEventListener('click', function () { setXray(state.xrayWant ? 0 : 1); });
    var down = null;
    canvas.addEventListener('pointerdown', function (ev) { down = { x: ev.clientX, y: ev.clientY, look: state.look, tilt: state.tilt, pan: state.pan }; });
    canvas.addEventListener('pointermove', function (ev) {
      if (!down) return;
      var dx = ev.clientX - down.x, dy = ev.clientY - down.y;
      if (state.p > .9) { state.pan = Math.max(-1, Math.min(1, down.pan + dx / (W * .45))); paint(); return; }
      state.look = Math.max(-1.6, Math.min(1.6, down.look + dx * .0045));
      if (ev.pointerType === 'mouse') state.tilt = Math.max(-.5, Math.min(.5, down.tilt + dy * .003));
      paint();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { canvas.addEventListener(n, function () { down = null; }); });
    canvas.addEventListener('keydown', function (ev) {
      var k = { ArrowLeft: .18, ArrowRight: -.18 }[ev.key];
      if (!k) return;
      ev.preventDefault(); state.look = Math.max(-1.6, Math.min(1.6, state.look + k)); paint();
    });
    window.addEventListener('scroll', onScroll, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(size).observe(pin); else window.addEventListener('resize', size);
    canvas.addEventListener('webglcontextlost', function () { fail('graphics context lost'); });
  }

  function start() {
    try { setupPrograms(); geo = G.build(false, R.make ? R : null); } catch (e) { fail(e.message); return; }
    var query = (root.getAttribute('data-light').match(/\?.*$/) || [''])[0];   // the build's ?v=, for the light and the sheets
    Promise.all([
      lightMap(root.getAttribute('data-light'), geo.count),
      Promise.all(['A', 'B', 'C', 'D', 'plan', 'rug'].map(function (n) { return image(base + n + '.webp' + query); }))
    ]).then(function (got) {
      gl.activeTexture(gl.TEXTURE0);
      ['A', 'B', 'C', 'D', 'plan', 'rug'].forEach(function (n, i) { tex[n] = texture(got[1][i]); });
      dataTexture(got[0]);
      buildBuffers();
      gl.useProgram(main.p); gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.rug);
      captureEnv();
      wire();
      size();
      state.p = state.target;
      root.classList.add('is-ready');
      t0 = performance.now(); paint();
    }).catch(function (e) { fail(e.message); });
  }
  start();
  }

  var stages = Array.prototype.slice.call(document.querySelectorAll('[data-room]'));
  var able = !!(G && window.WebGL2RenderingContext);
  stages.forEach(function (el, i) {
    var R = el.getAttribute('data-spec') === 'b01' ? window.RoomB01 : B02;
    if (!able || !R) { el.classList.add('is-still'); return; }
    el.classList.add('is-live');                              // its height is held while it waits
    if (!i || !window.IntersectionObserver) { mount(el, R); return; }
    var seen = new IntersectionObserver(function (hit) {
      if (hit.some(function (h) { return h.isIntersecting; })) { seen.disconnect(); mount(el, R); }
    }, { rootMargin: '120% 0px' });
    seen.observe(el);
  });
})();
