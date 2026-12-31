/* Plays the videos in videos.js, one fading into the next, through a VHS-style filter.
   If the browser has no WebGL, the plain video shows instead with softened edges. */
(function () {
  var hero = document.querySelector(".hero"), list = window.HERO_VIDEOS || [];
  if (!hero || !list.length) return;
  var canvas = hero.querySelector("canvas"), video = hero.querySelector("video"),
      caption = hero.querySelector(".hero-caption"), button = hero.querySelector(".hero-toggle");
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FADE = 1.4, GAP = 0.7;            // seconds
  var i = 0, fade = 0, phase = "wait", gap = 0, onscreen = true, userPaused = still, poster = null, last = 0;

  var gl = null, tex, U = {};
  try { gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: false, antialias: false }); } catch (e) {}

  var FRAG = [
    "precision highp float;",
    "uniform sampler2D tex; uniform vec2 res, vres, focus; uniform float t, fade, block;",
    "float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }",
    "vec2 cover(vec2 p){ float a=res.x/res.y, b=vres.x/vres.y; vec2 s=a>b?vec2(1.,b/a):vec2(a/b,1.); return (1.-s)*focus+p*s; }",
    "vec3 at(vec2 p){ return texture2D(tex, clamp(cover(p),.002,.998)).rgb; }",
    "void main(){",
    "  vec2 px=vec2(gl_FragCoord.x, res.y-gl_FragCoord.y), uv=px/res;",
    "  float f=floor(t*12.);",
    // how far this square is from the edge of the picture
    "  vec2 cell=floor(px/block), c=(cell+.5)*block;",
    "  float band=min(res.x,res.y)*.15;",
    "  float d=min(min(c.x,res.x-c.x),min(c.y,res.y-c.y))/band;",
    "  float n=mix(h(cell+7.),h(cell+f*.37+3.),.3);",
    // squares near the edge drop out; the whole picture also breaks up while fading
    "  float keep=smoothstep(n-.12,n+.12,d*1.15-.1);",
    "  keep*=smoothstep(n*.7,n*.7+.3,fade);",
    // blocky near the edges, and while fading
    "  float mosaic=max(1.-smoothstep(.5,1.5,d+(n-.5)*.7), 1.-smoothstep(.3,.95,fade+(n-.5)*.3));",
    "  vec2 p=mix(uv,c/res,step(.5,mosaic));",
    // tape wobble, one rolling tracking band, torn lines at the foot
    "  float line=floor(px.y/3.);",
    "  p.x+=(h(vec2(line,f))-.5)*.0018+sin(uv.y*9.+t*1.7)*.0007;",
    "  float roll=fract(t*.075), tb=smoothstep(.035,0.,abs(uv.y-roll*1.3+.15));",
    "  p.x+=tb*(h(vec2(line,f+9.))-.5)*.035;",
    "  float foot=smoothstep(.955,1.,uv.y); p.x+=foot*(h(vec2(line,f))-.3)*.07;",
    // colour bleeds sideways, brightness stays sharp
    "  vec3 a=at(p); vec3 L=vec3(.299,.587,.114); float y=dot(a,L);",
    "  vec3 b=(at(p+vec2(.005,0.))+at(p+vec2(.010,.001))+at(p-vec2(.003,0.)))/3.;",
    "  vec3 col=y+(b-dot(b,L))*1.12;",
    "  col.r=mix(col.r,at(p+vec2(.0035,0.)).r,.5); col.b=mix(col.b,at(p-vec2(.0035,0.)).b,.5);",
    "  col=mix(col,vec3(.045,.10,.23)+col*.86,.45);",
    "  col*=.93+.07*sin(px.y*3.14159/1.5);",
    "  float g=h(floor(px/1.5)+fract(t)*91.); col+=(g-.5)*.17;",
    "  col+=tb*step(.93,h(vec2(floor(px.x/14.),line+f)))*.45;",
    "  gl_FragColor=vec4(clamp(col,0.,1.),keep);",
    "}"
  ].join("\n");

  function shader(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function setup() {
    var pr = gl.createProgram();
    gl.attachShader(pr, shader(gl.VERTEX_SHADER, "attribute vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }"));
    gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
      .forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
    ["res", "vres", "focus", "t", "fade", "block"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
  }
  function plain() { gl = null; hero.classList.add("hero-plain"); }
  if (gl) { try { setup(); } catch (e) { plain(); } } else plain();
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); plain(); });

  function size() {
    var s = Math.min(window.devicePixelRatio || 1, 1.5, 1500 / canvas.clientWidth);
    canvas.width = Math.round(canvas.clientWidth * s); canvas.height = Math.round(canvas.clientHeight * s);
  }
  addEventListener("resize", size); size();

  function draw(now) {
    if (!gl) { video.style.opacity = fade; return; }
    var src = video.readyState >= 2 ? video : poster;
    if (!src) return;
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); }
    catch (e) { plain(); return; }      // e.g. page opened straight from disk
    var c = list[i];
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.res, canvas.width, canvas.height);
    gl.uniform2f(U.vres, src.videoWidth || src.naturalWidth, src.videoHeight || src.naturalHeight);
    gl.uniform2f(U.focus, (c.focus || [.5, .4])[0], (c.focus || [.5, .4])[1]);
    gl.uniform1f(U.t, still ? 2 : (now / 1000) % 600);
    gl.uniform1f(U.fade, fade);
    gl.uniform1f(U.block, Math.max(7, canvas.width / 110));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function load(n) {
    i = n % list.length;
    var c = list[i];
    fade = 0; phase = "wait"; poster = null;
    var im = new Image(); im.onload = function () { poster = im; }; im.src = c.poster;
    caption.textContent = c.caption || "";
    if (video.getAttribute("src") !== c.src) { video.src = c.src; video.poster = c.poster; }
    var begin = function () {
      if (Math.abs(video.currentTime - (c.start || 0)) > .05) video.currentTime = c.start || 0;
      if (!userPaused) play();
    };
    if (video.readyState >= 1) begin(); else video.addEventListener("loadedmetadata", begin, { once: true });
  }
  function play() {
    video.muted = true;
    var p = video.play();
    if (p) p.catch(function () { userPaused = true; label(); });   // browser refused autoplay
  }
  function label() { button.textContent = userPaused ? "Play video" : "Pause video"; }
  button.addEventListener("click", function () {
    userPaused = !userPaused; if (userPaused) video.pause(); else { still = false; play(); } label();
  });
  video.addEventListener("error", function () {
    if (list.length > 1) load(i + 1); else { userPaused = true; button.hidden = true; }
  });

  function tick(now) {
    requestAnimationFrame(tick);
    if (!onscreen || document.hidden || now - last < 30) return;
    var dt = Math.min((now - last) / 1000, .1); last = now;
    var c = list[i], ready = video.readyState >= 2 && !video.seeking;
    if (userPaused) { if (phase !== "out" && phase !== "gap") fade = Math.min(1, fade + dt / FADE); }
    else if (phase === "wait") { if (ready && !video.paused) phase = "in"; else if (poster) fade = 0; }
    else if (phase === "in" || phase === "on") {
      fade = Math.min(1, fade + dt / FADE); phase = "on";
      if (video.ended || video.currentTime >= (c.end || video.duration - FADE)) phase = "out";
    } else if (phase === "out") {
      fade = Math.max(0, fade - dt / FADE);
      if (fade === 0) { phase = "gap"; gap = 0; video.pause(); }
    } else if (phase === "gap") { gap += dt; if (gap >= GAP) load(i + 1); }
    draw(now);
  }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (e) {
    onscreen = e[0].isIntersecting;
    if (userPaused || phase === "gap") return;
    if (onscreen) play(); else video.pause();
  }).observe(hero);

  label(); load(0); requestAnimationFrame(tick);
})();
