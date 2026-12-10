/* abBytes · Infinite Systems · the black hole. The portfolio's own lensed black hole (the shader from its "fall" hero,
   photons bent around a Schwarzschild hole with a glowing disk), made small and polite for this page:
   - it draws at a fraction of the screen's resolution and lets CSS scale it up (the look is soft anyway);
   - each canvas runs only while it is on screen and the tab is visible, at about 30 frames a second (24 on phones);
   - with reduced motion, little memory or Save-Data on, it draws one still frame and stops;
   - without WebGL the canvas is hidden and the CSS behind it (a dark radial glow) stands in.
   window.BH.mount(canvas, opts) → { draw, fall(ms), hover(), stop(), start(), set(opts) }
     opts: dist (camera distance, 40 = the whole disk in view), lift (camera height), roll, sx/sy (shift in the frame),
           scale (render scale, 0–1), steps (ray-march steps), spin (disk speed) */
(function () {
  'use strict';
  var w = window, d = document;
  var CALM = !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var LOW = !!(navigator.connection && navigator.connection.saveData) || (navigator.deviceMemory && navigator.deviceMemory <= 2);
  var PHONE = w.innerWidth < 760;
  var LITE = d.documentElement.classList.contains('lite');   /* low-end or data-saving device (set in the page head): no WebGL at all */

  var FS = 'precision highp float;uniform vec2 R,S;uniform float T,F,K,Q;uniform vec3 C,BX,BY,BZ;' +
    'float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
    'float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}' +
    'vec3 stars(vec3 d){vec3 a=abs(d);vec2 q;float fc;if(a.x>a.y&&a.x>a.z){q=d.yz/a.x;fc=sign(d.x);}else if(a.y>a.z){q=d.xz/a.y;fc=2.*sign(d.y);}else{q=d.xy/a.z;fc=3.*sign(d.z);}' +
    'vec2 g=q*34.+fc*17.,id=floor(g),f=fract(g)-.5;float h=h1(id);vec2 o=(vec2(h1(id+3.1),h1(id+7.7))-.5)*.7;float s=step(.9,h)*smoothstep(.2,.03,length(f-o));' +
    'float nb=ns(q*2.+fc)*ns(q*5.-fc);return vec3(.78,.86,1.)*s*(.35+.65*h1(id+1.3))+vec3(.11,.04,.17)*nb*.55;}' +
    'vec4 disk(vec3 p,vec3 v){float r=length(p.xz);if(r<3.||r>10.5)return vec4(0.);float w=5.2/(r*sqrt(r)),f1=fract(T*.06),f2=fract(T*.06+.5),a1=w*f1*16.,a2=w*f2*16.;' +
    'vec2 q1=mat2(cos(a1),sin(a1),-sin(a1),cos(a1))*p.xz,q2=mat2(cos(a2),sin(a2),-sin(a2),cos(a2))*p.xz;' +
    'float n1=ns(q1*1.1)*.58+ns(q1*2.9)*.3+ns(q1*5.2)*.12,n2=ns(q2*1.1+9.)*.58+ns(q2*2.9+9.)*.3+ns(q2*5.2+9.)*.12,n=mix(n1,n2,abs(2.*f1-1.));' +
    'float t=(r-3.)/7.5,I=pow(1.-t,2.1)*smoothstep(3.,3.5,r)*(.3+1.4*n*n)*(.72+.28*sin(r*6.+n*5.));' +
    'vec3 c=mix(vec3(1.,.96,.88),vec3(.96,.71,.34),smoothstep(0.,.3,t));c=mix(c,vec3(1.,.31,.85),smoothstep(.28,.7,t));c=mix(c,vec3(.5,.42,1.),smoothstep(.66,1.,t));' +
    'float dp=1.+.72*dot(normalize(vec3(p.z,0.,-p.x)),-normalize(v));I*=dp*dp*smoothstep(10.5,8.4,r);return vec4(c*I*2.3,clamp(I*1.7,0.,.93));}' +
    'void main(){vec2 uv=(gl_FragCoord.xy-.5*R)/R.y-S;vec3 v=normalize(uv.x*BX+uv.y*BY+F*BZ),p=C,hh=cross(p,v);float h2=dot(hh,hh),tr=1.;vec3 col=vec3(0.);' +
    'for(int i=0;i<190;i++){if(float(i)>Q)break;float r2=dot(p,p);if(r2<1.){tr=0.;break;}float r=sqrt(r2),dt=max(.03,.06*r);if(r<12.)dt=min(dt,abs(p.y)*.5+.15);v+=-1.5*h2*p/(r2*r2*r)*dt;vec3 np=p+v*dt;' +
    'if(p.y*np.y<0.){vec4 k=disk(mix(p,np,p.y/(p.y-np.y)),v);col+=tr*k.rgb;tr*=1.-k.a;}p=np;if(r2>6400.&&dot(p,v)>0.)break;}' +
    'col+=tr*stars(normalize(v));col=1.-exp(-col*1.35);col+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;float br=K*K*5.2;col=mix(col,vec3(1.),max(smoothstep(br+.001,br*.2,length(uv))*step(.0005,K),K*K*K*K));gl_FragColor=vec4(col,1.);}';

  function mount(cv, o) {
    o = o || {};
    var gl = null;
    try { if (!LITE) gl = cv.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power', preserveDrawingBuffer: false }); } catch (e) { gl = null; }
    var api = { ok: false, draw: function () {}, fall: function () { return Promise.resolve(); }, hover: function () {}, stop: function () {}, start: function () {}, set: function () {} };
    if (!gl) { cv.hidden = true; return api; }
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    var pr = gl.createProgram(), U = {};
    try {
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
      gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    } catch (e) { cv.hidden = true; return api; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    ['R', 'S', 'T', 'F', 'K', 'Q', 'C', 'BX', 'BY', 'BZ'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });

    var P = { dist: 40, lift: 7, roll: -.16, sx: 0, sy: 0, scale: PHONE ? .34 : .5, steps: PHONE ? 110 : 160, spin: 1, k: 0, fov: PHONE ? 52 : 40 };
    for (var key in o) P[key] = o[key];
    var still = CALM || LOW, run = false, seen = false, raf = 0, last = 0, t0 = performance.now() - 4000 * Math.random(), W = 0, H = 0, anim = null;

    function size() {
      var r = cv.getBoundingClientRect(), s = Math.min(w.devicePixelRatio || 1, PHONE ? 1.5 : 2) * P.scale;
      var nw = Math.max(16, Math.round(r.width * s)), nh = Math.max(16, Math.round(r.height * s));
      if (nw !== W || nh !== H) { W = cv.width = nw; H = cv.height = nh; gl.viewport(0, 0, W, H); return true; }
      return false;
    }
    function draw(now) {
      size();
      var D = P.dist, h = P.lift, L = Math.hypot(h, D), c = Math.cos(P.roll), s = Math.sin(P.roll);
      gl.uniform2f(U.R, W, H); gl.uniform2f(U.S, P.sx, P.sy);
      gl.uniform1f(U.T, ((now || performance.now()) - t0) / 1000 * P.spin); gl.uniform1f(U.F, 1 / Math.tan(P.fov * Math.PI / 360));
      gl.uniform1f(U.K, P.k); gl.uniform1f(U.Q, P.steps);
      gl.uniform3f(U.C, 0, h, D); gl.uniform3f(U.BZ, 0, -h / L, -D / L);
      gl.uniform3f(U.BX, c, s * D / L, -s * h / L); gl.uniform3f(U.BY, -s, c * D / L, -c * h / L);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    var gap = PHONE ? 41 : 33;
    function loop(now) {
      raf = 0; if (!run) return;
      if (anim) anim(now);
      if (now - last >= gap || anim) { last = now; draw(now); }
      raf = requestAnimationFrame(loop);
    }
    function want() { return seen && !d.hidden && (!still || !!anim); }
    function sync() { var on = want(); if (on && !run) { run = true; raf = requestAnimationFrame(loop); } else if (!on && run) { run = false; if (raf) cancelAnimationFrame(raf); raf = 0; } }
    if ('IntersectionObserver' in w) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (seen && still && !anim) draw(); sync(); }, { rootMargin: '80px' }).observe(cv);
    else { seen = true; }
    d.addEventListener('visibilitychange', sync);
    var rt; w.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (size()) draw(); }, 150); });

    api.ok = true;
    api.draw = function () { draw(); };
    api.set = function (q) { for (var k2 in q) P[k2] = q[k2]; if (!run) draw(); };
    api.start = function () { seen = true; if (still) draw(); sync(); };
    api.stop = function () { seen = false; sync(); };
    /* the fall: from far out to just above the disk (the ring frames the middle of the screen), where it hovers
       while the room loads. Resolves on arrival. bloom() then makes the last plunge, into white. */
    var NEAR = { dist: 11.5, lift: 2.3, roll: .2 };
    api.fall = function (ms, from) {
      ms = CALM ? 1 : (ms || 1700);
      var a = from || { dist: 44, lift: 8 }, start = null;
      P.dist = a.dist; P.lift = a.lift; P.k = 0; P.roll = -.16;
      return new Promise(function (res) {
        if (CALM) { P.dist = NEAR.dist; P.lift = NEAR.lift; P.roll = NEAR.roll; P.k = 0; seen = true; draw(); res(); return; }
        anim = function (now) {
          if (start === null) start = now;
          var q = Math.min(1, (now - start) / ms), e = q * q * (3 - 2 * q), e2 = 1 - Math.pow(1 - q, 2.2);
          P.dist = a.dist * Math.pow(NEAR.dist / a.dist, e2); P.lift = a.lift + (NEAR.lift - a.lift) * e; P.roll = -.16 + (NEAR.roll + .16) * e;
          if (q >= 1) { hov0 = now; anim = hoverFn; res(); }
        };
        seen = true; sync();
      });
    };
    var hov0 = 0, hoverFn = function (now) { var t = (now - hov0) / 1000; P.dist = NEAR.dist - Math.sin(t * .9) * .9; P.roll = NEAR.roll + Math.sin(t * .6) * .05; };
    api.hover = function () { hov0 = performance.now(); anim = hoverFn; sync(); };
    api.bloom = function (ms) {      /* the last plunge: through the ring into the white of the horizon, just as the room appears */
      return new Promise(function (res) {
        if (CALM) { res(); return; }
        var s0 = null, d0 = P.dist, l0 = P.lift; ms = ms || 520;
        anim = function (now) {
          if (s0 === null) s0 = now;
          var q = Math.min(1, (now - s0) / ms), e = q * q;
          P.dist = d0 + (2.4 - d0) * e; P.lift = l0 + (.4 - l0) * e; P.k = .9 * Math.max(0, (q - .35) / .65);
          if (q >= 1) { anim = null; res(); }
        };
        sync();
      });
    };
    api.reset = function (q) { anim = null; P.k = 0; for (var k3 in q || {}) P[k3] = q[k3]; };
    if (still) draw();
    return api;
  }
  w.BH = { mount: mount, calm: CALM };
})();
