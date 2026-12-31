/* Plays the videos in videos.js, one glitching into the next, through a VHS-style filter.
   If the browser has no WebGL, the plain video shows instead with softened edges. */
(function () {
  var hero = document.querySelector(".hero"), list = window.HERO_VIDEOS || [];
  if (!hero || !list.length) return;
  var canvas = hero.querySelector("canvas"), video = hero.querySelector("video"),
      caption = hero.querySelector(".hero-caption"), button = hero.querySelector(".hero-toggle");
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FADE = 0.9, GAP = 0.6;            // seconds to glitch in or out, and the pause between
  var calm = still;                      // reduced motion: plain fades, no glitches
  var sound = hero.querySelector(".hero-sound"), loud = false;     // always starts silent
  var patches = new Float32Array(16), shifts = new Float32Array(4), nextSlip = 0, slipEnd = 0, slipStep = 0;
  var i = 0, fade = 0, phase = "wait", gap = 0, onscreen = true, userPaused = still, poster = null, last = 0;

  var gl = null, tex, U = {};
  try { gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: false, antialias: false }); } catch (e) {}

  var FRAG = [
    "precision highp float;",
    "uniform sampler2D tex; uniform vec2 res, vres, focus; uniform float t, fade, calm; uniform vec4 patch_[4]; uniform float shift_[4];",
    "float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }",
    "float soft(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);",
    "  return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }",
    "vec2 cover(vec2 p){ float a=res.x/res.y, b=vres.x/vres.y; vec2 s=a>b?vec2(1.,b/a):vec2(a/b,1.); return (1.-s)*focus+p*s; }",
    "vec3 at(vec2 p){ return texture2D(tex, clamp(cover(p),.002,.998)).rgb; }",
    "void main(){",
    "  vec2 px=vec2(gl_FragCoord.x, res.y-gl_FragCoord.y), uv=px/res;",
    "  float f=floor(t*12.), m=min(res.x,res.y), line=floor(px.y/2.);",
    "  float grain=h(floor(px/1.5)+fract(t)*91.);",
    // distance in from the edge, rounded at the corners, wandering slowly like smoke
    "  vec2 e=min(px,res-px)/(m*.24); vec2 q=1.-clamp(e,0.,1.);",
    "  float d=1.-length(q);",
    "  float haze=soft(px/m*7.+vec2(t*.10,-t*.07))*.6+soft(px/m*17.-vec2(t*.16,t*.05))*.4;",
    "  d+=(haze-.5)*.42*(1.-smoothstep(.55,1.,d));",
    // each scan line frays a little differently at the ends
    "  d+=(h(vec2(line,f))-.5)*.10*smoothstep(0.,1.,q.x);",
    // out-of-focus toward the edges
    "  float edge=smoothstep(.02,.72,d), away=1.-edge;",
    // coming and going: the picture breaks into blocks that slide into place (or out of it).
    // Each block mostly switches once, so it breaks up without strobing.
    "  float g=(1.-fade)*(1.-calm), k=floor(t*11.);",
    "  float row=floor(uv.y*11.+h(vec2(3.,floor(t*1.3)))*2.), thin=floor(uv.y*44.);",
    "  vec2 cell=vec2(floor(uv.x*4.+h(vec2(row,7.))*4.),row);",
    "  float gate=h(cell+11.)*.42+h(vec2(thin,5.))*.23+h(cell+k*.31)*.35;",
    "  float keep=edge*mix(step(gate,fade*1.02-.01),fade,calm);",
    "  float move=((h(vec2(row,k+3.))-.5)*.45*step(.3,h(vec2(row,k+8.)))+(h(vec2(thin,k))-.5)*.10)*g;",
    "  float split=g*.016;",
    // now and then, a few patches slip sideways and snap back
    "  for(int i=0;i<4;i++){ vec4 r=patch_[i];",
    "    if(uv.x>r.x&&uv.x<r.x+r.z&&uv.y>r.y&&uv.y<r.y+r.w){ move+=shift_[i]; split+=abs(shift_[i])*.16; } }",
    // static eats into the soft part, so it dissolves instead of just dimming
    "  keep=clamp(keep+(grain-.5)*1.1*keep*(1.-keep)*2.,0.,1.);",
    // tape wobble
    "  vec2 p=uv; p.x+=move+(h(vec2(floor(px.y/3.),f))-.5)*(.0018+.006*away)+sin(uv.y*9.+t*1.7)*.0007;",
    // colour bleeds sideways, brightness stays sharp
    "  float r=.022*away*away; vec2 o=vec2(r,r*res.x/res.y);",
    "  vec3 a=(at(p)*2.+at(p+o*vec2(.7,.7))+at(p+o*vec2(-.7,.7))+at(p+o*vec2(.7,-.7))+at(p-o*vec2(.7,.7))+at(p+vec2(o.x,0.))+at(p-vec2(o.x,0.))+at(p+vec2(0.,o.y))+at(p-vec2(0.,o.y)))/10.;",
    "  vec3 L=vec3(.299,.587,.114); float y=dot(a,L);",
    "  vec3 b=(at(p+vec2(.005,0.))+at(p+vec2(.010,.001))+at(p-vec2(.003,0.)))/3.;",
    "  vec3 col=y+(b-dot(b,L))*1.12;",
    "  float sh=.5*(1.-away)+.35*smoothstep(0.,.006,split); split+=.0035;",
    "  col.r=mix(col.r,at(p+vec2(split,0.)).r,sh); col.b=mix(col.b,at(p-vec2(split,0.)).b,sh);",
    "  col=mix(col,vec3(.045,.10,.23)+col*.86,.45);",
    "  col*=.93+.07*sin(px.y*3.14159/1.5);",
    "  col+=(grain-.5)*(.17+.16*away);",
    "  col+=g*step(.982,h(vec2(floor(px.x/(res.x*.03)),thin+k)))*.3;",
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
    ["res", "vres", "focus", "t", "fade", "calm"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    U.patch = gl.getUniformLocation(pr, "patch_"); U.shift = gl.getUniformLocation(pr, "shift_");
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
    gl.uniform1f(U.fade, fade); gl.uniform1f(U.calm, calm ? 1 : 0);
    gl.uniform4fv(U.patch, patches); gl.uniform1fv(U.shift, shifts);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function load(n) {
    i = n % list.length;
    var c = list[i];
    fade = 0; phase = "wait"; poster = null; label();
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
    video.muted = !loud;
    var p = video.play();
    if (p) p.catch(function (e) {
      if (e && e.name === "AbortError") return;          // paused again before it began
      if (loud) { loud = false; label(); play(); }       // browser refused sound: carry on silently
      else { userPaused = true; label(); }               // browser refused autoplay
    });
  }
  function label() {
    button.textContent = userPaused ? "Play video" : "Pause video";
    sound.setAttribute("aria-pressed", loud); sound.title = loud ? "Turn sound off" : "Turn sound on";
    sound.hidden = list[i].sound === false;
  }
  sound.addEventListener("click", function () {
    loud = !loud; video.muted = !loud;
    if (loud && userPaused) { userPaused = false; still = false; play(); }
    label();
  });

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function slip(now) {
    if (calm || phase !== "on" || fade < 1) { shifts.fill(0); nextSlip = now + rnd(1500, 4000); return; }
    if (now > nextSlip) { slipEnd = now + rnd(250, 480); nextSlip = slipEnd + rnd(2800, 6500); slipStep = 0; }
    if (now >= slipEnd) { shifts.fill(0); return; }
    if (now < slipStep) return;
    slipStep = now + rnd(70, 140);
    for (var q = 0; q < 4; q++) {
      var wide = Math.random() < .4;
      patches.set([wide ? 0 : rnd(.05, .6), rnd(.05, .85), wide ? 1 : rnd(.18, .45), rnd(.02, .12)], q * 4);
      shifts[q] = q < 2 || Math.random() < .5 ? rnd(.015, .06) * (Math.random() < .5 ? -1 : 1) : 0;
    }
  }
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
    slip(now); draw(now);
  }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (e) {
    onscreen = e[0].isIntersecting;
    if (userPaused || phase === "gap") return;
    if (onscreen) play(); else video.pause();
  }).observe(hero);

  label(); load(0); requestAnimationFrame(tick);
})();
