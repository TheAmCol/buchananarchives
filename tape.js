/* The player for speech videos kept on this site, with a light VHS look and no glitches.

   <div class="video tape" data-words="video/NAME.json"><video src="video/NAME.mp4" poster="video/NAME.jpg" controls></video></div>
   NAME.json holds the second at which each word of the transcript below is spoken, in order (null = not in the video).
   While the video plays, the word being said is highlighted. Leave data-words out if there is no such file. */
(function () {
  var box = document.querySelector(".tape"); if (!box) return;
  var v = box.querySelector("video"), full = box.requestFullscreen || box.webkitRequestFullscreen;
  v.controls = false;
  function make(tag, cls, label, html) {
    var e = document.createElement(tag); e.className = cls;
    if (tag === "button") e.type = "button";
    if (label) e.setAttribute("aria-label", label);
    if (html) e.innerHTML = html; return e;
  }
  var ICON = {
    play: '<path d="M7 4v16l13-8z"/>', pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',
    loud: '<path d="M3 9v6h4l5 4V5L7 9z"/><path d="M15 8.5a5 5 0 0 1 0 7M17.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    mute: '<path d="M3 9v6h4l5 4V5L7 9z"/><path d="M15.5 9l6 6M21.5 9l-6 6" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2"/>'
  };
  function icon(b, n) { if (b.dataset.i !== n) { b.dataset.i = n; b.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + ICON[n] + "</svg>"; } }
  function clock(s) { s = Math.floor(s || 0); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); }

  var big = make("button", "tape-big", "Play video"), bar = make("div", "tape-bar"),
      play = make("button", "", "Play"), seek = make("input", "", "Position in the video"), time = make("span", "tape-time"),
      sound = make("button", "", "Mute"), wide = make("button", "", "Full screen");
  seek.type = "range"; seek.min = 0; seek.max = 1000; seek.value = 0; seek.step = 1;
  icon(big, "play"); icon(play, "play"); icon(sound, "loud"); icon(wide, "full");
  [play, seek, time, sound].forEach(function (e) { bar.appendChild(e); });
  if (full || v.webkitEnterFullscreen) bar.appendChild(wide);
  box.appendChild(big); box.appendChild(bar);

  function length() { return isFinite(v.duration) && v.duration ? v.duration : +box.dataset.length || 0; }
  function toggle() { if (v.paused) { var p = v.play(); if (p) p.catch(function () {}); } else v.pause(); }
  function state() {
    var on = !v.paused && !v.ended;
    icon(play, on ? "pause" : "play"); play.setAttribute("aria-label", on ? "Pause" : "Play");
    big.hidden = on; box.classList.toggle("playing", on);
    if (on) wake(); else follow();
  }
  var held = false, idle = 0;
  function tick() {
    var L = length();
    if (!held && L) { seek.value = v.currentTime / L * 1000; seek.style.setProperty("--p", v.currentTime / L * 100 + "%"); }
    seek.setAttribute("aria-valuetext", clock(v.currentTime) + " of " + clock(L));
    time.textContent = clock(v.currentTime) + " / " + clock(L);
  }
  function wake() {          // the controls fade out while it plays and nobody is touching it
    box.classList.remove("idle"); clearTimeout(idle);
    idle = setTimeout(function () { if (!v.paused && !bar.contains(document.activeElement)) box.classList.add("idle"); }, 2600);
  }
  big.onclick = play.onclick = v.onclick = function () { toggle(); wake(); };
  seek.oninput = function () { held = true; v.currentTime = seek.value / 1000 * length(); held = false; tick(); follow(); };
  sound.onclick = function () { v.muted = !v.muted; };
  v.addEventListener("volumechange", function () { icon(sound, v.muted ? "mute" : "loud"); sound.setAttribute("aria-label", v.muted ? "Unmute" : "Mute"); });
  wide.onclick = function () {
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else if (full) full.call(box); else v.webkitEnterFullscreen();
  };
  ["pointermove", "pointerdown", "focusin", "keydown"].forEach(function (n) { box.addEventListener(n, wake); });
  ["play", "pause", "ended"].forEach(function (n) { v.addEventListener(n, state); });
  ["timeupdate", "loadedmetadata", "seeked"].forEach(function (n) { v.addEventListener(n, tick); });
  tick();

  /* the word being spoken */
  var words = null, at = [], now = null, asked = false;
  function split(T) {
    var list = [];
    document.querySelectorAll(".prose p").forEach(function (p) {
      var bits = p.textContent.split(/(\s+)/); p.textContent = "";
      bits.forEach(function (b) {
        if (!b) return;
        if (/^\s+$/.test(b)) { p.appendChild(document.createTextNode(b)); return; }
        var s = document.createElement("span"); s.textContent = b; p.appendChild(s); list.push(s);
      });
    });
    if (list.length !== T.length) return;          // the transcript was edited and no longer matches: no highlight
    words = []; T.forEach(function (t, i) { if (t !== null) { at.push(t); words.push(list[i]); } });
  }
  function follow() {
    if (!words) return;
    var t = v.currentTime + .06, lo = 0, hi = at.length;
    while (lo < hi) { var m = (lo + hi) >> 1; if (at[m] <= t) lo = m + 1; else hi = m; }
    var w = lo && t - at[lo - 1] < 1.6 && t > .1 ? words[lo - 1] : null;      // nothing during applause
    if (w === now) return;
    if (now) now.classList.remove("said"); if (w) w.classList.add("said"); now = w;
  }
  function loop() { follow(); if (!v.paused && !v.ended) requestAnimationFrame(loop); }
  v.addEventListener("play", function () {
    if (!asked && box.dataset.words && window.fetch) {
      asked = true; fetch(box.dataset.words).then(function (r) { return r.json(); }).then(split).catch(function () {});
    }
    loop();
  });
  v.addEventListener("seeked", follow);
})();
