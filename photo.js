/* The still pictures on the home page (the photo and the book covers): pixels, tape colour,
   static at the edges, and now and then a few patches slip sideways and snap back.
   Works on any <div class="still"><img></div>; add the class "cover" for a book cover.
   Without WebGL, the ordinary picture shows instead. */
document.querySelectorAll(".still").forEach(function (box) {
  var cover = box.classList.contains("cover");
  var img = box.querySelector("img"), canvas = document.createElement("canvas");
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (img.alt) { canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", img.alt); } else canvas.setAttribute("aria-hidden", "true");
  var gl = null; try { gl = canvas.getContext("webgl", { premultipliedAlpha: false, antialias: false }); } catch (e) {}
  if (!gl) return;

  var FRAG = [
    "precision highp float;",
    "uniform sampler2D tex; uniform vec2 res; uniform float t; uniform vec4 patch_[4]; uniform float shift_[4]; uniform float below, shade, band; uniform vec2 pad, cells;",
    "float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }",
    "float soft(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);",
    "  return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }",
    // a little spare room above and to the left, so the fuzz does not eat the picture
    "vec3 at(vec2 p){ p=(p-pad)/(1.-pad);",
    "  p=(floor(p*cells)+.5)/cells;",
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
    "}"].join("\n");
  var U = {};
  function shader(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s;
  }

  var patches = new Float32Array(16), shifts = new Float32Array(4);
  var next = rnd(1500, 4000), until = 0, step = 0, seen = false, last = 0;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function scramble() {
    for (var i = 0; i < 4; i++) {
      var on = i < 2 || Math.random() < .5, wide = Math.random() < .4;
      patches.set([wide ? 0 : rnd(.05, .6), rnd(.06, .85), wide ? 1 : rnd(.18, .45), rnd(.02, .12)], i * 4);
      shifts[i] = on ? rnd(.02, .075) * (Math.random() < .5 ? -1 : 1) : 0;
    }
  }
  function size() {
    var s = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(box.clientWidth * s); canvas.height = Math.round(box.clientHeight * s);
    gl.viewport(0, 0, canvas.width, canvas.height); draw(last);
  }
  function draw(now) {
    gl.uniform2f(U.res, canvas.width, canvas.height); gl.uniform1f(U.t, calm ? 2 : (now / 1000) % 600);
    gl.uniform2f(U.cells, cover ? 230 : 270, cover ? 345 : 180);   // the pixels: lower numbers are chunkier
    gl.uniform2f(U.pad, cover ? 0 : .025, cover ? 0 : .045);
    gl.uniform1f(U.band, cover ? .028 : .10); gl.uniform1f(U.shade, cover ? 0 : .6);
    gl.uniform1f(U.below, innerWidth <= 640 ? 1 : 0);
    gl.uniform4fv(U.patch, patches); gl.uniform1fv(U.shift, shifts);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function tick(now) {
    requestAnimationFrame(tick);
    if (!seen || document.hidden || now - last < 40) return; last = now;
    if (now > next) { until = now + rnd(260, 520); next = until + (Math.random() < .3 ? 250 : rnd(2200, 5500)); step = 0; }
    if (now < until) { if (now > step) { scramble(); step = now + rnd(70, 140); } } else shifts.fill(0);
    draw(now);
  }
  function start() {
    try {
      var pr = gl.createProgram();
      gl.attachShader(pr, shader(gl.VERTEX_SHADER, "attribute vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }"));
      gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
        .forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      ["below", "shade", "band", "pad", "cells"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
      Object.assign(U, { res: gl.getUniformLocation(pr, "res"), t: gl.getUniformLocation(pr, "t"), patch: gl.getUniformLocation(pr, "patch_"), shift: gl.getUniformLocation(pr, "shift_") });
    } catch (e) { return; }              // e.g. page opened straight from disk
    // Layout is set here as well as in styles.css, so the picture can never show twice or at full size
    // if a browser is still holding an older stylesheet.
    box.style.position = "relative"; box.style.overflow = "hidden";
    canvas.style.cssText = "position:absolute;top:0;left:0;width:100%;height:100%";
    img.style.visibility = "hidden";
    box.appendChild(canvas); box.classList.add("on");
    canvas.addEventListener("webglcontextlost", function () { canvas.remove(); img.style.visibility = ""; box.classList.remove("on"); seen = false; });
    addEventListener("resize", size); size();
    if (calm) return;
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(box); else seen = true;
    requestAnimationFrame(tick);
  }
  if (img.complete && img.naturalWidth) start(); else img.addEventListener("load", start, { once: true });
});
