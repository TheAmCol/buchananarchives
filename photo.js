/* The VHS look for still pictures: book covers, the home page photo, the logos and the gold stars.

   <div class="still"><img></div>          the photo: chunky pixels, wide fuzzy edge
   <div class="still cover"><img></div>    a book cover: finer pixels, crisper edge
   <div class="still print"><img></div>    a photo in the text: fine pixels, slim fuzzy edge
   <span class="still wave"><img></span>   a logo or star: keeps its own shape, and a soft
                                           distortion rolls through it from top to bottom

   Everything is drawn by one shared WebGL canvas and copied into place, because browsers limit how
   many WebGL canvases a page may have. Without WebGL, the ordinary pictures show instead. */
(function () {
  var boxes = [].slice.call(document.querySelectorAll(".still")); if (!boxes.length) return;
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var glc = document.createElement("canvas"), gl = null;
  try { gl = glc.getContext("webgl", { premultipliedAlpha: false, antialias: false }); } catch (e) {}
  if (!gl) return;

  var HEAD = [
    "precision highp float;",
    "uniform sampler2D tex; uniform vec2 res; uniform float t, seed;",
    "float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }",
    "float soft(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);",
    "  return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }"
  ];
  var TAPE = HEAD.concat([
    "uniform vec4 patch_[4]; uniform float shift_[4], below, shade, band; uniform vec2 pad, cells;",
    // pad: a little spare room above and to the left, so the fuzz does not eat the picture
    "vec3 at(vec2 p){ p=(p-pad)/(1.-pad); p=(floor(p*cells)+.5)/cells;",
    "  return texture2D(tex, clamp(p,.004,.996)).rgb; }",
    "void main(){",
    "  vec2 px=vec2(gl_FragCoord.x, res.y-gl_FragCoord.y), uv=px/res;",
    "  float m=min(res.x,res.y), f=floor(t*12.), line=floor(px.y/2.);",
    "  float grain=h(floor(px/1.5)+fract(t)*91.);",
    "  vec2 q=1.-clamp(min(px,res-px)/(m*band),0.,1.);",
    "  float d=1.-length(q);",
    "  float haze=soft(px/m*7.+vec2(t*.10,-t*.07))*.6+soft(px/m*17.-vec2(t*.16,t*.05))*.4;",
    "  d+=(haze-.5)*.42*(1.-smoothstep(.55,1.,d))+(h(vec2(line,f))-.5)*.10*q.x;",
    "  float keep=smoothstep(.02,.72,d);",
    "  keep=clamp(keep+(grain-.5)*2.2*keep*(1.-keep),0.,1.);",
    "  float move=0., split=.0035;",
    "  for(int i=0;i<4;i++){ vec4 r=patch_[i];",
    "    if(uv.x>r.x&&uv.x<r.x+r.z&&uv.y>r.y&&uv.y<r.y+r.w){ move+=shift_[i]; split+=abs(shift_[i])*.16; } }",
    "  vec2 p=uv; p.x+=move+(h(vec2(floor(px.y/3.),f))-.5)*.0016;",
    "  vec3 c=at(p); c.r=mix(c.r,at(p+vec2(split,0.)).r,.8); c.b=mix(c.b,at(p-vec2(split,0.)).b,.8);",
    "  c=mix(c,vec3(.045,.10,.23)+c*.80,.5);",
    "  c*=.93+.07*sin(px.y*3.14159/1.5); c+=(grain-.5)*.15;",
    // darker where the heading crosses it: the right side, or the foot on phones
    "  float under=mix(smoothstep(.70,.82,uv.x),smoothstep(.76,.92,uv.y),below);",
    "  c=mix(c,vec3(.043,.114,.259),under*shade);",
    "  gl_FragColor=vec4(clamp(c,0.,1.),keep);",
    "}"]).join("\n");
  var WAVE = HEAD.concat([
    // the canvas is a little wider than the picture, leaving room for it to sway
    "vec4 at(vec2 p){ p.x=(p.x-.5)*ROOM+.5; if(p.x<0.||p.x>1.) return vec4(0.); return texture2D(tex,p); }",
    "void main(){",
    "  vec2 px=vec2(gl_FragCoord.x, res.y-gl_FragCoord.y), uv=px/res;",
    "  float s=t+seed*9., f=floor(t*14.);",
    // the pulse: starts above the picture, rolls down through it, then a short rest
    "  float y0=fract(s/4.2)*1.8-.35, w=exp(-pow((uv.y-y0)/.21,2.));",
    "  float beat=.75+.25*sin(s*5.);",
    "  float move=w*beat*sin(uv.y*15.-s*6.)*.034+w*(h(vec2(floor(px.y/2.),f))-.5)*.013;",
    "  move+=sin(uv.y*7.-s*1.7)*.0035;",
    // once in a while, one strip jumps
    "  float strip=floor(uv.y*7.), jump=step(.978,h(vec2(strip+seed*31.,f)));",
    "  move+=jump*(h(vec2(f,strip))-.5)*.07;",
    "  float split=.005+w*.012+jump*.012;",
    "  vec2 p=vec2(uv.x+move,uv.y);",
    "  vec4 a=at(p+vec2(split,0.)), b=at(p), c=at(p-vec2(split,0.));",
    "  float al=max(b.a,max(a.a,c.a)*.8);",
    "  vec3 col=vec3(a.r,b.g,c.b)/max(al,.001);",
    "  col*=.93+.07*sin(px.y*3.14159/1.5); col+=(h(floor(px/1.5)+fract(t)*91.)-.5)*(.08+.08*w)+w*.09;",
    "  gl_FragColor=vec4(clamp(col,0.,1.),al);",
    "}"]).join("\n");
  var ROOM = 1.16; WAVE = WAVE.replace("ROOM", ROOM.toFixed(2));

  function shader(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s;
  }
  function program(src) {
    var pr = gl.createProgram(), at = {};
    gl.attachShader(pr, shader(gl.VERTEX_SHADER, "attribute vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }"));
    gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, src)); gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr);
    ["res", "t", "seed", "below", "shade", "band", "pad", "cells", "patch_", "shift_"].forEach(function (n) { at[n] = gl.getUniformLocation(pr, n); });
    return { pr: pr, at: at };
  }
  var tape, wave;
  try { tape = program(TAPE); wave = program(WAVE); } catch (e) { return; }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  function rnd(a, b) { return a + Math.random() * (b - a); }
  var items = [], last = 0, lost = false;

  function Item(box) {
    var o = this; o.box = box; o.img = box.querySelector("img");
    o.wave = box.classList.contains("wave"); o.cover = box.classList.contains("cover"); o.print = box.classList.contains("print");
    o.seed = Math.random(); o.patches = new Float32Array(16); o.shifts = new Float32Array(4);
    o.next = rnd(1500, 4000); o.until = 0; o.step = 0; o.seen = false; o.ready = false;
    if (o.img.complete && o.img.naturalWidth) o.start(); else o.img.addEventListener("load", function () { o.start(); }, { once: true });
  }
  Item.prototype.start = function () {
    var o = this, c = o.canvas = document.createElement("canvas"); o.ctx = c.getContext("2d");
    if (o.img.alt) { c.setAttribute("role", "img"); c.setAttribute("aria-label", o.img.alt); } else c.setAttribute("aria-hidden", "true");
    // Layout is set here as well as in styles.css, so a picture can never show twice or at full size
    // if a browser is still holding an older stylesheet.
    o.box.style.position = "relative";
    c.style.cssText = o.wave
      ? "position:absolute;top:0;left:" + (50 - ROOM * 50) + "%;width:" + ROOM * 100 + "%;height:100%;max-width:none"
      : "position:absolute;top:0;left:0;width:100%;height:100%";
    if (!o.wave) o.box.style.overflow = "hidden";
    o.tex = gl.createTexture();
    try { o.size(); } catch (e) { return; }        // e.g. page opened straight from disk
    o.img.style.visibility = "hidden"; o.box.appendChild(c); o.box.classList.add("on"); o.ready = true;
    if (!calm) { if (watch) watch.observe(o.box); else o.seen = true; }
  };
  Item.prototype.size = function () {
    var o = this, s = Math.min(window.devicePixelRatio || 1, o.wave ? 2 : 1.5), src = o.img;
    var w = Math.max(1, Math.round(o.box.clientWidth * s)), h = Math.max(1, Math.round(o.box.clientHeight * s));
    o.canvas.width = o.wave ? Math.round(w * ROOM) : w; o.canvas.height = h;
    if (o.wave) {                                   // shrink it smoothly to the size it is shown at
      src = document.createElement("canvas"); src.width = w; src.height = h;
      var x = src.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(o.img, 0, 0, w, h);
    }
    gl.bindTexture(gl.TEXTURE_2D, o.tex);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
      .forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    o.draw(last);
  };
  Item.prototype.slip = function (now) {            // now and then a few patches slip sideways and snap back
    var o = this;
    if (now > o.next) { o.until = now + rnd(260, 520); o.next = o.until + (Math.random() < .3 ? 250 : rnd(2200, 5500)); o.step = 0; }
    if (now >= o.until) { o.shifts.fill(0); return; }
    if (now < o.step) return;
    o.step = now + rnd(70, 140);
    for (var i = 0; i < 4; i++) {
      var wide = Math.random() < .4;
      o.patches.set([wide ? 0 : rnd(.05, .6), rnd(.06, .85), wide ? 1 : rnd(.18, .45), rnd(.02, .12)], i * 4);
      o.shifts[i] = i < 2 || Math.random() < .5 ? rnd(.02, .075) * (Math.random() < .5 ? -1 : 1) : 0;
    }
  };
  Item.prototype.draw = function (now) {
    var o = this, w = o.canvas.width, h = o.canvas.height, p = o.wave ? wave : tape, at = p.at;
    if (glc.width < w) glc.width = w; if (glc.height < h) glc.height = h;
    gl.viewport(0, 0, w, h); gl.useProgram(p.pr); gl.bindTexture(gl.TEXTURE_2D, o.tex);
    gl.uniform2f(at.res, w, h); gl.uniform1f(at.t, calm ? 2 : (now / 1000) % 600); gl.uniform1f(at.seed, calm ? .19 : o.seed);
    if (!o.wave) {
      gl.uniform2f(at.cells, o.cover ? 230 : o.print ? Math.round(o.box.clientWidth / 1.7) : 270, o.cover ? Math.round(230 * h / w) : o.print ? Math.round(o.box.clientHeight / 1.7) : 180);   // the pixels: lower numbers are chunkier
      gl.uniform2f(at.pad, o.cover || o.print ? 0 : .025, o.cover || o.print ? 0 : .045);
      gl.uniform1f(at.band, o.cover ? .028 : o.print ? .05 : .10); gl.uniform1f(at.shade, o.cover || o.print ? 0 : .6);
      gl.uniform1f(at.below, innerWidth <= 640 ? 1 : 0);
      gl.uniform4fv(at.patch_, o.patches); gl.uniform1fv(at.shift_, o.shifts);
    }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    o.ctx.clearRect(0, 0, w, h); o.ctx.drawImage(glc, 0, glc.height - h, w, h, 0, 0, w, h);
  };

  var watch = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { items.forEach(function (o) { if (o.box === e.target) o.seen = e.isIntersecting; }); });
  }) : null;
  glc.addEventListener("webglcontextlost", function () {
    lost = true;
    items.forEach(function (o) { if (o.ready) { o.canvas.remove(); o.img.style.visibility = ""; o.box.classList.remove("on"); } });
  });
  var wait = 0;
  addEventListener("resize", function () {
    clearTimeout(wait); wait = setTimeout(function () { if (!lost) items.forEach(function (o) { if (o.ready) o.size(); }); }, 120);
  });
  boxes.forEach(function (b) { items.push(new Item(b)); });

  function tick(now) {
    if (lost) return;
    requestAnimationFrame(tick);
    if (document.hidden || now - last < 40) return; last = now;
    items.forEach(function (o) { if (o.ready && o.seen) { if (!o.wave) o.slip(now); o.draw(now); } });
  }
  if (!calm) requestAnimationFrame(tick);
})();
