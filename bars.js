/* Home page section list: when a bar is highlighted, the 1992 Houston convention hall plays behind it,
   silent, at half speed, with a light VHS glitch. On touch screens, which have no pointer, the bar
   nearest the middle of the screen is highlighted as you scroll. */
(function () {
  var SRC = "video/1992-houston-crowd.mp4", SPEED = 0.5;
  // The bars are far wider than the picture. So the middle, where he stands, keeps its true shape, and the
  // crowd is stretched gently toward both ends. MAN: where he is in the clip. PUT: where he goes in the bar.
  var MAN = 0.32, PUT = 0.415, TOP = 0.235, TALL = 0.5;
  var list = document.querySelector(".doors"); if (!list) return;
  var bars = [].slice.call(list.querySelectorAll("a"));
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var c = document.createElement("canvas"), gl = null; c.className = "crowd"; c.setAttribute("aria-hidden", "true");
  try { gl = c.getContext("webgl", { premultipliedAlpha: false, antialias: false }); } catch (e) {}
  if (!gl) return;

  var FRAG = [
    "precision highp float;",
    "uniform sampler2D tex; uniform vec2 res, vres, view, bend; uniform float t, fade, man, put, gain; uniform vec3 slip[2];",
    "float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }",
    "vec3 at(vec2 p){ float d=p.x-put, c=d<0.?bend.x:bend.y;",
    "  float x=c>0.?man+sign(d)*gain*c*log(1.+abs(d)/c):p.x;",
    "  return texture2D(tex,clamp(vec2(x,view.x+p.y*view.y),.003,.997)).rgb; }",
    "void main(){",
    "  vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y), uv=px/res;",
    "  float f=floor(t*12.), g=1.-fade, line=floor(px.y/3.), row=floor(uv.y*7.), k=floor(t*11.);",
    "  float grain=h(floor(px/1.5)+fract(t)*91.);",
    // glitch in and out in strips
    "  vec2 cell=vec2(floor(uv.x*5.+h(vec2(row,7.))*5.),row);",
    "  float keep=step(h(cell+11.)*.65+h(cell+k*.31)*.35,fade*1.02-.01);",
    "  float move=(h(vec2(row,k))-.5)*.22*g+(h(vec2(line,f))-.5)*.0022+sin(uv.y*6.+t*1.5)*.0008, split=.0022+g*.01;",
    "  for(int i=0;i<2;i++) if(abs(uv.y-slip[i].x)<slip[i].y){ move+=slip[i].z; split+=abs(slip[i].z)*.2; }",
    "  vec2 p=vec2(uv.x+move,uv.y); vec3 a=at(p); a.r=at(p+vec2(split,0.)).r; a.b=at(p-vec2(split,0.)).b;",
    "  a=clamp((a-.36)*1.45+.36,0.,1.);",
    "  a=vec3(.018,.045,.12)+a*vec3(.53,.53,.61);",           // dim and navy, so the words stay readable
    "  a*=.92+.08*sin(px.y*3.14159/1.5); a+=(grain-.5)*.09;",
    // soft at both ends
    "  float d=min(uv.x,1.-uv.x)*res.x/(res.y*.55), e=smoothstep(0.,1.,d+(h(vec2(line,f))-.5)*.18);",
    "  e=clamp(e+(grain-.5)*2.*e*(1.-e),0.,1.);",
    "  gl_FragColor=vec4(clamp(a,0.,1.),keep*e);",
    "}"].join("\n"), U = {};
  try {
    var pr = gl.createProgram();
    [[gl.VERTEX_SHADER, "attribute vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }"], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (q) {
      var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(pr, s);
    });
    gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr); gl.useProgram(pr);
  } catch (e) { return; }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
    .forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
  ["res", "vres", "view", "bend", "man", "put", "gain", "t", "fade", "slip"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });

  var v = document.createElement("video"); v.muted = true; v.loop = true; v.playsInline = true; v.preload = "none";
  v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
  function fetchClip() { if (!v.src) { v.src = SRC; v.preload = "auto"; v.load(); } }

  var bar = null, want = null, fade = 0, last = 0, running = false, dead = false;
  var slips = new Float32Array(6), next = 0, until = 0, step = 0, before = 0;
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function light(b) {
    if (dead || b === want) return; want = b;
    bars.forEach(function (x) { x.classList.toggle("lit", x === b); });
    if (b) { fetchClip(); if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } }
  }
  function move(b) {
    bar = b; fade = 0; b.insertBefore(c, b.firstChild);
    var s = Math.min(window.devicePixelRatio || 1, 1.5);
    c.width = Math.max(1, Math.round(c.clientWidth * s)); c.height = Math.max(1, Math.round(c.clientHeight * s));
  }
  function curve(gain, room, span) {                      // how fast the stretch sets in, so the ends meet the clip's edges
    var lo = .001, hi = 50, m;
    for (var i = 0; i < 40; i++) { m = Math.sqrt(lo * hi); if (gain * m * Math.log(1 + room / m) < span) lo = m; else hi = m; }
    return m;
  }
  function frame() {
    var wide = (c.width / c.height) * TALL / (v.videoWidth / v.videoHeight), tall = TALL, top = TOP, l = 0, r = 0;
    if (wide * PUT > MAN && wide * (1 - PUT) > 1 - MAN) { l = curve(wide, PUT, MAN); r = curve(wide, 1 - PUT, 1 - MAN); }
    else { tall = Math.min(1, (v.videoWidth / v.videoHeight) / (c.width / c.height)); top = (1 - tall) * .3; }
    gl.uniform2f(U.view, top, tall); gl.uniform2f(U.bend, l, r);
    gl.uniform1f(U.man, MAN); gl.uniform1f(U.put, PUT); gl.uniform1f(U.gain, wide);
  }
  function tick(now) {
    if (dead) return;
    if (now - last < 33) { requestAnimationFrame(tick); return; }
    var dt = Math.min((now - last) / 1000, .1); last = now;
    if (want && want !== bar) { if (!bar || fade <= .35) move(want); else fade -= dt / .12; }
    else if (want) { if (v.readyState >= 2) fade = Math.min(1, fade + dt / .5); }
    else fade -= dt / .35;
    if (fade <= 0 && !want) { v.pause(); c.remove(); bar = null; running = false; return; }
    if (want && v.paused && !calm) { v.playbackRate = SPEED; var p = v.play(); if (p) p.catch(function () {}); }
    if (!calm) {                                          // light slips, and one to cover the loop point
      if (now > next || v.currentTime < before) { until = now + rnd(180, 380); next = until + rnd(1600, 4200); step = 0; }
      before = v.currentTime;
      if (now >= until) slips.fill(0);
      else if (now > step) { step = now + rnd(70, 130); for (var i = 0; i < 2; i++) slips.set([rnd(.1, .9), rnd(.03, .12), rnd(-.03, .03)], i * 3); }
    }
    if (v.readyState >= 2) {
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v); } catch (e) { dead = true; c.remove(); return; }
      gl.viewport(0, 0, c.width, c.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.res, c.width, c.height); gl.uniform2f(U.vres, v.videoWidth, v.videoHeight); frame();
      gl.uniform1f(U.t, calm ? 2 : (now / 1000) % 600); gl.uniform1f(U.fade, calm ? 1 : Math.max(0, fade)); gl.uniform3fv(U.slip, slips);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    requestAnimationFrame(tick);
  }
  c.addEventListener("webglcontextlost", function () { dead = true; c.remove(); });

  if ("IntersectionObserver" in window) new IntersectionObserver(function (e, o) {
    if (e[0].isIntersecting) { fetchClip(); o.disconnect(); }
  }, { rootMargin: "300px" }).observe(list);

  bars.forEach(function (b) {
    b.addEventListener("focus", function () { if (b.matches(":focus-visible")) light(b); });
    b.addEventListener("blur", function () { light(null); });
  });
  if (matchMedia("(hover: hover)").matches) {
    bars.forEach(function (b) { b.addEventListener("mouseenter", function () { light(b); }); });
    list.addEventListener("mouseleave", function () { light(null); });
  } else {
    var due = false, pick = function () {
      due = false; var mid = innerHeight * .5, hit = null;
      bars.forEach(function (b) { var r = b.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) hit = b; });
      light(hit);
    };
    addEventListener("scroll", function () { if (!due) { due = true; requestAnimationFrame(pick); } }, { passive: true }); pick();
  }
})();
