/* upgrade.js: an opt-in finishing pipeline for a WebGL2 room viewer, and a set of material functions.
   No libraries. See README.md for the hooks a viewer calls.

   What it does, once a viewer draws its room into begin() instead of the canvas:
   - keeps the picture in half-float (RGBA16F) with its own multisampling, so bright lamps and windows keep
     their strength until the very end;
   - while nothing moves, draws the room again with the camera shifted by a fraction of a pixel and averages
     the frames (Halton steps), so thin rails, legs and far edges settle clean;
   - spreads light round anything brighter than a cut-off, in three sizes (bloom);
   - maps the light to the screen with a toe (true blacks), a straight run up to a knee and a soft shoulder after it, so shadows
     stay open and lamps roll off to white without clipping, then vignette, saturation, a highlight tint and
     dither;
   - steps down on a slow machine (fewer samples, fewer pixels) instead of slowing the walk.
   Upgrade.GLSL holds the material functions (fresnel, coloured metals, lacquer, velvet, glass, slope bump)
   for the viewer's own fragment shader. */
(function (host) {
  'use strict';

  var TRI = '#version 300 es\nout vec2 q;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));q=p;gl_Position=vec4(p*2.-1.,0.,1.);}';
  var HEAD = '#version 300 es\nprecision highp float;in vec2 q;out vec4 o;';

  /* the averaged frames: the newest frame laid over the running mean with weight uA */
  var FS_ADD = HEAD + 'uniform sampler2D uT;uniform float uA;void main(){o=vec4(textureLod(uT,q,0.).rgb,uA);}';

  /* the bright part, brought down to half size with a 2x2 box */
  var FS_BRIGHT = HEAD + 'uniform sampler2D uT;uniform vec2 uPx;uniform float uCut,uExp;' +
    'vec3 b(vec2 d){vec3 c=textureLod(uT,q+d*uPx,0.).rgb*uExp;float l=max(c.r,max(c.g,c.b));return min(c*max(l-uCut,0.)/max(l,1e-4),vec3(12.));}' +
    'void main(){o=vec4((b(vec2(-.5,-.5))+b(vec2(.5,-.5))+b(vec2(-.5,.5))+b(vec2(.5,.5)))*.25,1.);}';

  /* each smaller size: a centre tap and four diagonal taps between texels, so it is soft and cheap */
  var FS_DOWN = HEAD + 'uniform sampler2D uT;uniform vec2 uPx;' +
    'void main(){vec3 c=textureLod(uT,q,0.).rgb*4.;c+=textureLod(uT,q+uPx*vec2(-1.,-1.),0.).rgb+textureLod(uT,q+uPx*vec2(1.,-1.),0.).rgb+' +
    'textureLod(uT,q+uPx*vec2(-1.,1.),0.).rgb+textureLod(uT,q+uPx*vec2(1.,1.),0.).rgb;o=vec4(c/8.,1.);}';

  /* to the screen */
  var FS_OUT = HEAD + 'uniform sampler2D uT,uB1,uB2,uB3;uniform float uExp,uGlow,uSat,uVig,uKnee,uGrade,uToe;uniform vec3 uBal,uTint;uniform vec2 uAsp;' +
    'float h(vec2 p){vec3 r=fract(vec3(p.xyx)*.1031);r+=dot(r,r.yzx+33.33);return fract((r.x+r.y)*r.z);}' +
    'vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}' +
    'void main(){vec3 c=textureLod(uT,q,0.).rgb*uExp*uBal;' +
    'if(uGlow>0.)c+=(textureLod(uB1,q,0.).rgb*.5+textureLod(uB2,q,0.).rgb*.32+textureLod(uB3,q,0.).rgb*.24)*uGlow;' +
    'vec2 d=(q-.5)*uAsp;c*=max(0.,1.-uVig*dot(d,d)*2.);' +
    /* straight to the knee, then an exponential shoulder towards 1; very hot colours also go towards white */
    'float p=max(c.r,max(c.g,c.b));if(p>uKnee){float r=1.-uKnee,t=uKnee+r*(1.-exp(-(p-uKnee)/r));c*=t/p;c=mix(c,vec3(t),clamp((p-1.)*.18,0.,.6));}' +
    /* a toe: the darks bend down to a true black (1 stays 1), so shadows keep their depth */
    'c=clamp(c,0.,1.);c=c*c*(1.+uToe)/(c+uToe+1e-6);' +
    'c=enc(c);c=mix(c,c*c*(3.-2.*c),uGrade);' +
    'float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,uSat)*mix(vec3(1.),uTint,smoothstep(.35,.85,y));' +
    'c+=(h(gl_FragCoord.xy)+h(gl_FragCoord.xy+vec2(17.,41.))-1.)/255.;o=vec4(c,1.);}';

  /* material functions for the viewer's own fragment shader (colours linear, n and v unit vectors,
     nv = clamp(dot(n, v), 0, 1); refl is what the viewer's reflection gives for reflect(-v, n)) */
  var GLSL = [
    'float upPow5(float x){float y=x*x;return y*y*x;}',
    /* how much a surface reflects, face-on f0, rising to all of it at grazing angles */
    'float upFresnel(float nv,float f0){return f0+(1.-f0)*upPow5(1.-nv);}',
    'vec3 upFresnelTint(float nv,vec3 f0){return f0+(vec3(1.)-f0)*upPow5(1.-nv);}',
    /* sRGB colour as picked (0..1) to linear light */
    'vec3 upLin(vec3 s){return mix(s/12.92,pow((s+.055)/1.055,vec3(2.4)),step(.04045,s));}',
    /* bend a normal by a slope picture (r, g = slope along u, v around .5) with no stored tangents:
       the surface frame comes from screen derivatives of the position and the picture coordinates */
    'vec3 upBump(vec3 n,vec3 p,vec2 uv,vec2 slope){vec3 a=dFdx(p),b=dFdy(p);vec2 s=dFdx(uv),t=dFdy(uv);' +
      'vec3 bp=cross(b,n),ap=cross(n,a);vec3 T=bp*s.x+ap*t.x,B=bp*s.y+ap*t.y;' +
      'float k=inversesqrt(max(1e-12,max(dot(T,T),dot(B,B))));return normalize(n+(T*slope.x+B*slope.y)*k);}',
    'vec2 upSlope(vec4 px,float strength){return (px.rg-.5)*2.*strength;}',
    /* metals: the reflection takes the metal's colour face-on and goes white at grazing angles;
       a little of the light round about shows in a rough metal */
    'vec3 upMetal(vec3 tint,float nv,vec3 refl,vec3 light,float rough){return refl*upFresnelTint(nv,tint)+tint*light*.1*rough;}',
    /* lacquer and polished stone: a coloured body under a clear coat; the coat takes its share of the light
       from the body and gives it back as reflection. gloss 0..1 */
    'vec3 upLacquer(vec3 alb,vec3 light,float nv,vec3 refl,float gloss){float F=upFresnel(nv,.04+.02*gloss);return alb*light*(1.-F)+refl*F*(.3+.7*gloss);}',
    /* velvet: the pile sends light back at grazing angles, so folds and edges glow and the faces turned to you
       go deeper. nap 0..1 from the velvet picture's blue, sheen about .5 to 1.2 */
    'vec3 upVelvet(vec3 alb,vec3 light,float nv,float nap,float sheen){float rim=pow(1.-nv,2.2),face=.6+.4*nv;vec3 lift=mix(alb,vec3(.8),.35);' +
      'return light*(alb*face*(.86+.28*nap)+lift*rim*sheen*(.55+.5*nap));}',
    /* fabric with no sheen (boucle, linen, carpet): a soft wrap so it never looks like plastic */
    'vec3 upCloth(vec3 alb,vec3 light,float nv,float shade){return alb*light*(.82+.18*nv)*mix(.55,1.,shade);}',
    /* glass: reflection at grazing angles, a pale edge, see-through elsewhere. Draw with
       blendFunc(ONE, ONE_MINUS_SRC_ALPHA) and write vec4(result.rgb, result.a) */
    'vec4 upGlass(vec3 tint,float nv,vec3 refl,vec3 light){float F=upFresnel(nv,.04),e=upPow5(1.-nv)*(1.-nv);' +
      'return vec4(refl*F+tint*light*.02+light*e*.1,clamp(.05+.9*F+.25*e,0.,.92));}'
  ].join('\n') + '\n';

  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  function halton(i, b) { var f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }

  function create(gl, opt) {
    opt = opt || {};
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;
    var canvas = opt.canvas || gl.canvas;
    var phone = opt.phone !== undefined ? !!opt.phone : !!(host.matchMedia && host.matchMedia('(pointer: coarse)').matches);
    var budget = opt.budget || (phone ? 1.3e6 : 2.6e6);
    var RUN = opt.run || (phone ? 8 : 16);
    var tone = { exposure: 1, balance: [1, 1, 1], saturation: 1, tint: [1, 1, 1], vignette: .14, glow: .5, cut: 1.1, knee: .62, grade: .12, toe: .045 };
    var quality = 0, slow = 0, count = 0, T = null, css = [0, 0], vao = gl.createVertexArray();

    function shader(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('upgrade.js shader: ' + gl.getShaderInfoLog(s));
      return s;
    }
    function program(fs, names) {
      var p = gl.createProgram();
      gl.attachShader(p, shader(gl.VERTEX_SHADER, TRI)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('upgrade.js link: ' + gl.getProgramInfoLog(p));
      var u = {}; names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); });
      return { p: p, u: u };
    }
    var P = {
      add: program(FS_ADD, ['uT', 'uA']),
      bright: program(FS_BRIGHT, ['uT', 'uPx', 'uCut', 'uExp']),
      down: program(FS_DOWN, ['uT', 'uPx']),
      out: program(FS_OUT, ['uT', 'uB1', 'uB2', 'uB3', 'uExp', 'uGlow', 'uSat', 'uVig', 'uKnee', 'uGrade', 'uToe', 'uBal', 'uTint', 'uAsp'])
    };

    /* the largest sample count the card offers for half-float, up to what this quality step wants */
    function samplesFor(q) {
      var want = q === 0 ? (phone ? 2 : 4) : q === 1 ? 2 : 0;
      if (!want) return 0;
      var can = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) || [];
      for (var i = 0; i < can.length; i++) if (can[i] <= want) return can[i];
      return 0;
    }
    function texTarget(w, h, depth) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      var d = null;
      if (depth) {
        d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
      }
      return { f: f, t: t, d: d, w: w, h: h };
    }
    function msTarget(w, h, n) {
      var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      var c = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, c);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA16F, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c);
      var d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
      return { f: f, c: c, d: d, w: w, h: h };
    }
    function drop() {
      if (!T) return;
      ['scene', 'acc', 'b1', 'b2', 'b3'].forEach(function (k) {
        var x = T[k]; if (!x) return;
        gl.deleteFramebuffer(x.f); if (x.t) gl.deleteTexture(x.t); if (x.d) gl.deleteRenderbuffer(x.d);
      });
      if (T.ms) { gl.deleteFramebuffer(T.ms.f); gl.deleteRenderbuffer(T.ms.c); gl.deleteRenderbuffer(T.ms.d); }
      T = null;
    }

    var up = {
      GLSL: GLSL,
      /* fit the canvas to its box (CSS pixels) within the pixel budget; returns [width, height] in pixels */
      size: function (cw, ch) {
        css = [Math.max(1, cw), Math.max(1, ch)];
        var k = quality === 0 ? 1 : quality === 1 ? .62 : .42;
        var dpr = Math.min(host.devicePixelRatio || 1, 2, Math.sqrt(budget * k / (css[0] * css[1])));
        var w = Math.max(2, Math.round(css[0] * dpr)), h = Math.max(2, Math.round(css[1] * dpr));
        if (T && T.w === w && T.h === h && T.q === quality) return [w, h];
        drop();
        canvas.width = w; canvas.height = h;
        var n = samplesFor(quality);
        T = { w: w, h: h, q: quality, n: n };
        T.ms = n ? msTarget(w, h, n) : null;
        T.scene = texTarget(w, h, !n);
        T.acc = texTarget(w, h, false);
        T.b1 = texTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), false);
        T.b2 = texTarget(Math.max(1, w >> 2), Math.max(1, h >> 2), false);
        T.b3 = texTarget(Math.max(1, w >> 3), Math.max(1, h >> 3), false);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindRenderbuffer(gl.RENDERBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null);
        count = 0;
        return [w, h];
      },
      /* bind the target the room is drawn into; the viewer clears it and draws as it would to the canvas,
         writing linear light (no tone mapping, no gamma) */
      begin: function () {
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms ? T.ms.f : T.scene.f);
        gl.viewport(0, 0, T.w, T.h);
        return T.ms ? T.ms.f : T.scene.f;
      },
      /* this frame's sub-pixel shift in clip units [x, y]; [0, 0] for the first frame after a change */
      offset: function () {
        if (!T || !count) return [0, 0];
        return [(halton(count, 2) - .5) * 2 / T.w, (halton(count, 3) - .5) * 2 / T.h];
      },
      /* a copy of a column-major projection matrix with this frame's shift in it */
      jitter: function (m) {
        var o = up.offset(), r = new Float32Array(m);
        if (m[11] !== 0) { r[8] -= o[0] * (m[11] < 0 ? 1 : -1); r[9] -= o[1] * (m[11] < 0 ? 1 : -1); }
        else { r[12] += o[0]; r[13] += o[1]; }
        return r;
      },
      /* finish the frame: resolve, average, bloom, tone onto the canvas. Returns true while more frames
         would still improve the picture (keep the animation loop going), false once it has settled */
      end: function () {
        var w = T.w, h = T.h;
        gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.depthMask(true);
        if (T.ms) {
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.scene.f);
          gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
        }
        gl.bindVertexArray(vao);
        gl.activeTexture(gl.TEXTURE0);
        /* average */
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.acc.f); gl.viewport(0, 0, w, h);
        gl.useProgram(P.add.p); gl.uniform1i(P.add.u.uT, 0); gl.uniform1f(P.add.u.uA, 1 / (count + 1));
        gl.bindTexture(gl.TEXTURE_2D, T.scene.t);
        if (count) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.disable(gl.BLEND);
        count++;
        /* bloom */
        var glow = quality > 1 ? 0 : tone.glow;
        if (glow > 0) {
          var pass = function (prog, src, dst, px) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, dst.w, dst.h);
            gl.useProgram(prog.p); gl.uniform1i(prog.u.uT, 0); gl.uniform2f(prog.u.uPx, 1 / src.w * px, 1 / src.h * px);
            gl.bindTexture(gl.TEXTURE_2D, src.t);
            return prog;
          };
          var b = pass(P.bright, T.acc, T.b1, 1); gl.uniform1f(b.u.uCut, tone.cut); gl.uniform1f(b.u.uExp, tone.exposure); gl.drawArrays(gl.TRIANGLES, 0, 3);
          pass(P.down, T.b1, T.b2, 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
          pass(P.down, T.b2, T.b3, 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        /* to the screen */
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
        var u = P.out.u; gl.useProgram(P.out.p);
        [T.acc, T.b1, T.b2, T.b3].forEach(function (t, i) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.t); });
        gl.uniform1i(u.uT, 0); gl.uniform1i(u.uB1, 1); gl.uniform1i(u.uB2, 2); gl.uniform1i(u.uB3, 3);
        gl.uniform1f(u.uExp, tone.exposure); gl.uniform1f(u.uGlow, glow); gl.uniform1f(u.uSat, tone.saturation);
        gl.uniform1f(u.uVig, tone.vignette); gl.uniform1f(u.uKnee, tone.knee); gl.uniform1f(u.uGrade, tone.grade); gl.uniform1f(u.uToe, Math.max(0, tone.toe));
        gl.uniform3fv(u.uBal, tone.balance); gl.uniform3fv(u.uTint, tone.tint);
        var a = w / h; gl.uniform2f(u.uAsp, a > 1 ? 1 : a, a > 1 ? 1 / a : 1);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        for (var i = 3; i >= 0; i--) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); }
        gl.bindVertexArray(null);
        return count <= RUN;
      },
      /* something changed (camera, light, a look): start the average again */
      reset: function () { count = 0; },
      settled: function () { return count > RUN; },
      frames: function () { return count; },
      /* the tone settings; any subset: exposure, balance [r,g,b], saturation, tint [r,g,b], vignette,
         glow, cut, knee, grade, toe. Changing them needs no new average, only a new end() */
      tone: function (t) { if (t) Object.keys(t).forEach(function (k) { tone[k] = t[k]; }); return tone; },
      /* feed the time each frame took while moving (ms). Returns true when the quality stepped down; the canvas
         then has a new size, so resize anything kept at the canvas's size */
      sample: function (ms) {
        if (quality >= 2) return false;
        slow = ms > (opt.slowMs || 28) ? slow + 1 : Math.max(0, slow - 2);
        if (slow < 24) return false;
        slow = 0; quality++;
        up.size(css[0], css[1]);
        if (opt.onQuality) opt.onQuality(quality);
        return true;
      },
      quality: function (q) { if (q !== undefined && q !== quality) { quality = clamp(q | 0, 0, 2); if (css[0]) up.size(css[0], css[1]); } return quality; },
      info: function () { return T ? { width: T.w, height: T.h, samples: T.n, quality: quality, frames: count, run: RUN } : null; },
      destroy: function () { drop(); Object.keys(P).forEach(function (k) { gl.deleteProgram(P[k].p); }); gl.deleteVertexArray(vao); }
    };
    return up;
  }

  host.Upgrade = { create: create, GLSL: GLSL, supported: function (gl) { return !!(gl && gl.getExtension('EXT_color_buffer_float')); } };
})(typeof window !== 'undefined' ? window : this);
