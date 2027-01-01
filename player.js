/* C-SPAN's video player on the speech pages.

   <div class="video" id="video" data-player="btHaxIr0-xS4RtpB7" data-start="189">
   data-player is the code from C-SPAN's embed link; data-start is the second to begin at.
   If the script cannot load or C-SPAN will not stream to it, C-SPAN's ordinary embed is shown instead, from its own beginning. */
(function () {
  var box = document.querySelector(".video[data-player]"); if (!box) return;
  var code = box.dataset.player, start = +box.dataset.start || 0, done = false, playing = false, player = null;
  var spot = document.createElement("div"), id = "botr_" + code.replace("-", "_") + "_div";
  spot.id = id; box.textContent = ""; box.appendChild(spot);

  function plain() {
    if (done) return; done = true;
    try { if (player) player.remove(); } catch (e) {}
    var f = document.createElement("iframe");
    f.src = "https://cdn.jwplayer.com/players/" + code + ".html"; f.title = box.dataset.title; f.allowFullscreen = true;
    box.textContent = ""; box.appendChild(f);
  }
  var s = document.createElement("script");
  s.src = "https://cdn.jwplayer.com/players/" + code + ".js";
  s.onerror = plain;
  s.onload = function () {
    var p; try { p = window.jwplayer(id); } catch (e) {}
    if (!p || !p.on) return plain();
    player = p;
    p.on("setupError", plain);
    p.on("error", function () { if (!playing) plain(); });      // C-SPAN refused the stream: use its own embed
    p.once("firstFrame", function () { playing = true; if (start && p.getPosition() < start - 1) p.seek(start); });
  };
  document.body.appendChild(s);
})();
