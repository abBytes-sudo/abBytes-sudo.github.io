/* The lamp at the end of every page: a woven dome light that follows the cursor on its cord, over the contact details.
   The heading is raised off the wall and brightens as the lamp comes near; its shadow, and the small text's, are worked out, not
   drawn: each bit of wall looks towards the bulb to see if a letter is in the way. Without WebGL it is all plain text.
   site.js loads this when the end of the page is near. */
(function () {
  'use strict';
  var box = document.querySelector('.reach'); if (!box || box.dataset.on) return; box.dataset.on = '1';
  var head = box.querySelector('.reach-t'), cv = document.createElement('canvas');
  var gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;
  var calm = matchMedia('(prefers-reduced-motion: reduce)');

  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FS = 'precision highp float;uniform sampler2D t;uniform vec2 size;uniform vec2 lamp;uniform float lit,hgt,tall,reach,tilt;' +
    'float at(vec2 p){return texture2D(t,p/size).r;}float small(vec2 p){return texture2D(t,p/size).b;}float soft(vec2 p){return texture2D(t,p/size).g;}' +
    'float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}' +
    'void main(){vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);vec2 L=lamp-p;float d=length(L);' +
    'float a=at(p);float k=hgt/sqrt(d*d+hgt*hgt);float f=k*k/(1.+d*d/(reach*reach));' +
    // the light that gets out through the weave, above the rim
    'vec2 q=vec2(L.x*cos(tilt)-L.y*sin(tilt),L.x*sin(tilt)+L.y*cos(tilt));float up=smoothstep(-.06,.2,q.y/max(d,1.));float an=atan(q.x,q.y);' +
    'float weave=.40+.07*smoothstep(-.6,.6,sin(an*38.));f*=mix(1.,weave,up);' +
    // shadow: walk from the wall towards the bulb while still lower than the letters
    'float sh=0.;float n=rnd(gl_FragCoord.xy);for(int i=0;i<28;i++){float s=(float(i)+n)/28.;vec2 q2=p+L*s*tall/hgt;sh=max(sh,max(at(q2),small(q2)*smoothstep(.42,.3,s)*.8)*(1.-s*.55));}' +
    'vec3 warm=vec3(1.,.80,.50);vec3 wall=vec3(.0550,.0470,.0392)+vec3(.40,.345,.262)*warm*f*lit*(1.-.93*sh);' +
    'vec2 e=vec2(size.x/1400.*1.6+.6,0.);vec2 g=vec2(soft(p+e.xy)-soft(p-e.xy),soft(p+e.yx)-soft(p-e.yx));' +
    'float edge=dot(-g,L/max(d,1.))*1.5;' +
    'vec3 face=vec3(.60,.565,.50)+vec3(.50,.47,.42)*lit*f*1.5+vec3(1.,.88,.66)*max(edge,0.)*lit*(f*.8+.045)-vec3(.34,.33,.30)*max(-edge,0.)*f;' +
    'vec3 c=mix(wall,face,a);float fade=smoothstep(0.,size.y*.22,size.y-p.y)*smoothstep(0.,hgt*.9,p.y);c=mix(vec3(.0550,.0470,.0392),c,max(fade,a));' +
    'gl_FragColor=vec4(min(c,vec3(1.))+(n-.5)/200.,1.);}';
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { if (window.console) console.warn(gl.getProgramInfoLog(pr)); return; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  var U = {}; ['size', 'lamp', 'lit', 'hgt', 'tall', 'reach', 'tilt'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]
    .forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });

  // the dome, woven like the ones over the rooftop: ribs from the crown, hoops around it
  var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), D = '', i;
  for (i = -4; i <= 4; i++) D += 'M0-46Q' + i * 13.5 + '-42 ' + i * 11.5 + ' 0';
  [[-36, 30], [-25, 39.500], [-13, 44.500]].forEach(function (r) { D += 'M' + -r[1] + ' ' + r[0] + 'Q0 ' + (r[0] + 7) + ' ' + r[1] + ' ' + r[0]; });
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = '<line class="cord"/><g><path class="shade" d="M-47 0C-47-30-26-46 0-46S47-30 47 0Q0 9 -47 0z"/><path class="weave" d="' + D +
    '"/><path class="rim" d="M-47 0Q0 9 47 0"/><ellipse class="bulb" cx="0" cy="3" rx="9" ry="6"/></g>';
  box.insertBefore(svg, box.firstChild); box.insertBefore(cv, svg);
  var cord = svg.querySelector('.cord'), dome = svg.querySelector('g');

  var W = 0, H = 0, R = 1, size = 100, low = 100, S = { x: 0, v: 0, len: 0, a: 0, w: 0, lit: 0 }, aim = null, seen = false, raf = 0, last = 0, t0 = 0, free = true;

  function letters() {
    W = box.clientWidth; H = box.clientHeight; if (!W || !H) return;
    R = Math.min(window.devicePixelRatio || 1, W > 900 ? 1.5 : 2);
    cv.width = Math.round(W * R); cv.height = Math.round(H * R); gl.viewport(0, 0, cv.width, cv.height);
    var b = box.getBoundingClientRect(), c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
    var x = c.getContext('2d', { willReadFrequently: true }), st = getComputedStyle(head); size = parseFloat(st.fontSize) * R;
    low = head.getBoundingClientRect().top - b.top - (W < 821 ? 14 : 22);           // the bulb stays above the words
    // every letter exactly where the page has set it
    var put = function (el) {
      var walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), t, rg = document.createRange();
      while ((t = walk.nextNode())) {
        var f = getComputedStyle(t.parentNode); x.font = f.fontWeight + ' ' + parseFloat(f.fontSize) * R + 'px ' + f.fontFamily;
        var m = x.measureText('Hg'), up = m.fontBoundingBoxAscent, all = up + m.fontBoundingBoxDescent;
        for (var i = 0; i < t.length; i++) {
          if (!t.data[i].trim()) continue;
          rg.setStart(t, i); rg.setEnd(t, i + 1); var r = rg.getBoundingClientRect();
          x.fillText(t.data[i], (r.left - b.left) * R, (r.top - b.top) * R + r.height * R * up / all);
        }
      }
    };
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'lighter'; x.fillStyle = '#f00'; put(head);
    x.fillStyle = '#00f'; [].forEach.call(box.querySelectorAll('.reach-l, .sub'), put);
    // a soft copy for the rounded edges: the same letters laid over themselves in a small circle (Safari has no canvas blur)
    x.fillStyle = 'rgb(0,16,0)';
    for (var k = 0; k < 16; k++) { var far = Math.max(1, size / 60) * (k % 2 ? 1 : .5); x.save(); x.translate(Math.cos(k * .785) * far, Math.sin(k * .785) * far); put(head); x.restore(); }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c);
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  }
  function draw() {
    var lx = S.x + Math.sin(S.a) * S.len, ly = Math.cos(S.a) * S.len, k = W < 821 ? .72 : .9, px = W < 821 ? 92 : 128;
    cord.setAttribute('x1', S.x); cord.setAttribute('y1', 0); cord.setAttribute('x2', lx - Math.sin(S.a) * 45 * k); cord.setAttribute('y2', ly - Math.cos(S.a) * 45 * k);
    dome.setAttribute('transform', 'translate(' + lx + ' ' + ly + ') rotate(' + -S.a * 57.3 + ') scale(' + k + ')');
    gl.uniform2f(U.size, cv.width, cv.height);
    gl.uniform2f(U.lamp, (lx + Math.sin(S.a) * 5) * R, (ly + 5) * R);
    gl.uniform1f(U.lit, S.lit); gl.uniform1f(U.hgt, px * R); gl.uniform1f(U.tall, px * .24 * R); gl.uniform1f(U.reach, px * 3.4 * R); gl.uniform1f(U.tilt, S.a);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function frame(now) {
    raf = 0; if (!seen) return;
    var dt = Math.min((now - last) / 1000 || .016, .033); last = now;
    if (free) {      // nobody is holding it: drift slowly along the name
      var s = (now - t0) / 1000; aim = { x: W * (.5 + .34 * Math.sin(s * .32 - .7)), y: low * .86 };
    }
    var still = calm.matches;
    if (still) { S.x = aim.x; S.len = aim.y; S.a = 0; S.w = 0; S.lit = 1; } else {
      var acc = (aim.x - S.x) * 130 - S.v * 21;                                  // the hook runs along the line above
      S.v += acc * dt; S.x += S.v * dt; S.len += (aim.y - S.len) * Math.min(1, dt * 7);
      S.w += (-(2600 * Math.sin(S.a) + acc * .24 * Math.cos(S.a)) / Math.max(S.len, 110) - S.w * 3.2) * dt;      // and the lamp swings from it
      S.a = Math.max(-.45, Math.min(.45, S.a + S.w * dt)); S.lit += (1 - S.lit) * Math.min(1, dt * 2.2);
    }
    draw();
    var moving = Math.abs(S.v) + Math.abs(S.w) * 60 + Math.abs(aim.x - S.x) + Math.abs(aim.y - S.len) > .4 || S.lit < .995;
    if (!still && (free || moving)) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function hold(ev) {
    var b = box.getBoundingClientRect(); free = false;
    aim = { x: Math.max(0, Math.min(W, ev.clientX - b.left)), y: low * (.62 + .38 * Math.max(0, Math.min(1, (ev.clientY - b.top) / H))) }; wake();
  }
  [box, document.querySelector('.foot')].forEach(function (el) {
    if (!el) return;
    el.addEventListener('pointermove', hold, { passive: true }); el.addEventListener('pointerdown', hold, { passive: true });
  });
  document.documentElement.addEventListener('pointerleave', function () { if (!calm.matches) { free = true; t0 = performance.now() - 2200; wake(); } });
  cv.addEventListener('webglcontextlost', function () { seen = false; box.classList.remove('live'); });

  Promise.all([document.fonts.load('320 60px Fraunces'), document.fonts.load('500 17px Hanken'), document.fonts.ready]).then(function () {
    letters(); S.x = W * .62; S.len = 0; t0 = performance.now(); box.classList.add('live');
    aim = { x: S.x, y: low * .86 }; draw();
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; wake(); }, { threshold: .05 }).observe(box);
    var tm; new ResizeObserver(function () { clearTimeout(tm); tm = setTimeout(function () { if (box.clientWidth !== W || box.clientHeight !== H) { letters(); S.x = Math.min(S.x, W); draw(); wake(); } }, 120); }).observe(box);
  });
})();
