/* The tabs on the Speeches, Other Writings and Appearances, and On Buchanan pages.
   Every heading and entry in the list has data-tab, and data-sub if its tab is divided further.
   The address remembers the choice, so speeches.html#campaign-1996 opens there. The search box
   looks only in the tab that is open; data-find on each button is what its label then says. */
(function () {
  var box = document.querySelector(".tabs"), list = document.querySelector(".list"); if (!box || !list) return;
  var tops = [].slice.call(box.querySelectorAll(".tabs-top button")), subs = [].slice.call(box.querySelectorAll(".tabs-sub")),
      parts = [].slice.call(list.children), input = document.querySelector(".finder input"),
      calm = matchMedia("(prefers-reduced-motion: reduce)").matches,
      finder = document.querySelector(".finder");
  var tab = tops[0].dataset.tab, sub = "";

  function show(animate) {
    tops.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.tab === tab); });
    subs.forEach(function (s) {
      s.hidden = s.dataset.tab !== tab;
      [].forEach.call(s.querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", b.dataset.sub === sub); });
    });
    parts.forEach(function (e) {
      var on = (tab === "all" || e.dataset.tab === tab) && (!sub || e.dataset.sub === sub), was = !e.classList.contains("off");
      e.classList.toggle("off", !on);
      if (!animate || !on) return;
      e.classList.remove("down", "up", "glitch-in");
      if (!was && !calm) { void e.offsetWidth; e.classList.add("glitch-in"); }
    });
  }
  function name() {          // tell the search box where it is looking
    if (!finder) return;
    var b = (sub && box.querySelector('.tabs-sub[data-tab="' + tab + '"] [data-sub="' + sub + '"]')) || box.querySelector('.tabs-top [data-tab="' + tab + '"]');
    finder.dataset.noun = b.dataset.find; finder.querySelector("label").textContent = "Search " + b.dataset.find;
  }
  function change() {
    var q = input && input.value.trim(); show(!q); name();
    if (q) list.dispatchEvent(new Event("tabchange"));          // the same search, in the newly opened tab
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
    history.replaceState(null, "", tab === "all" ? location.pathname + location.search : "#" + tab + (sub ? "-" + sub : ""));
    change();
  });
  addEventListener("hashchange", function () { if (read()) change(); });
  box.hidden = false; read(); show(false); name();
  list.addEventListener("searchall", function () { tab = "all"; sub = ""; history.replaceState(null, "", location.pathname + location.search); change(); });
})();
