/* The tabs on the Speeches and Other Writings and Appearances pages.
   Every heading and entry in the list has data-tab, and data-sub if its tab is divided further.
   The address remembers the choice, so speeches.html#campaign-1996 opens there. Searching looks through every tab. */
(function () {
  var box = document.querySelector(".tabs"), list = document.querySelector(".list"); if (!box || !list) return;
  var tops = [].slice.call(box.querySelectorAll(".tabs-top button")), subs = [].slice.call(box.querySelectorAll(".tabs-sub")),
      parts = [].slice.call(list.children), input = document.querySelector(".finder input"),
      calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var tab = tops[0].dataset.tab, sub = "";

  function show(animate) {
    tops.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.tab === tab); });
    subs.forEach(function (s) {
      s.hidden = s.dataset.tab !== tab;
      [].forEach.call(s.querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", b.dataset.sub === sub); });
    });
    parts.forEach(function (e) {
      var on = e.dataset.tab === tab && (!sub || e.dataset.sub === sub), was = !e.classList.contains("off");
      e.classList.toggle("off", !on);
      if (!animate || !on) return;
      e.classList.remove("down", "up", "glitch-in");
      if (!was && !calm) { void e.offsetWidth; e.classList.add("glitch-in"); }
    });
  }
  function read() {
    var h = decodeURIComponent(location.hash.slice(1)), found = false;
    tops.forEach(function (b) {
      var t = b.dataset.tab; if (h !== t && h.indexOf(t + "-") !== 0) return;
      var s = h.slice(t.length + 1);
      if (s && !box.querySelector('.tabs-sub[data-tab="' + t + '"] [data-sub="' + s + '"]')) return;
      tab = t; sub = s; found = true;
    });
    return found;
  }
  box.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.tab) { tab = b.dataset.tab; sub = ""; } else sub = b.dataset.sub;
    if (input && input.value) { input.value = ""; input.dispatchEvent(new Event("input")); }
    history.replaceState(null, "", "#" + tab + (sub ? "-" + sub : ""));
    show(true);
  });
  addEventListener("hashchange", function () { if (read()) show(true); });
  box.hidden = false; read(); show(false);
})();
