/* About page: two thin white lines beside the text that turn slowly around each other, the turn
   travelling from top to bottom. */
(function () {
  var c = document.querySelector(".twine"); if (!c) return;
  var x = c.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SWAY = 5, TWIST = 620, TURN = 16;       // half-width in px, px of height per full twist, seconds per turn
  var w = 0, h = 0, last = 0;
  function size() {
    var s = Math.min(window.devicePixelRatio || 1, 2); w = c.clientWidth; h = c.clientHeight;
    c.width = Math.round(w * s); c.height = Math.round(h * s); x.setTransform(s, 0, 0, s, 0, 0); draw(last);
  }
  function draw(now) {
    var spin = calm ? .6 : now / 1000 / TURN * Math.PI * 2, step = 6;
    x.clearRect(0, 0, w, h); x.lineWidth = 1.25;
    for (var k = 0; k < 2; k++) for (var y = 0; y < h; y += step) {
      var a = y / TWIST * Math.PI * 2 - spin + k * Math.PI, b = (y + step) / TWIST * Math.PI * 2 - spin + k * Math.PI;
      x.strokeStyle = "rgba(255,255,255," + (.66 + .24 * Math.sin(a)).toFixed(3) + ")";    // nearer side a little brighter
      x.beginPath(); x.moveTo(w / 2 + SWAY * Math.cos(a), y); x.lineTo(w / 2 + SWAY * Math.cos(b), Math.min(h, y + step)); x.stroke();
    }
  }
  function tick(now) { requestAnimationFrame(tick); if (document.hidden || now - last < 33) return; last = now; draw(now); }
  if ("ResizeObserver" in window) new ResizeObserver(size).observe(c); else addEventListener("resize", size);
  size(); if (!calm) requestAnimationFrame(tick);
})();
