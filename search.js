/* On pages with tabs it looks only in the open tab (see tabs.js).

   The search box on the Speeches, Authored Books, Other Writings, and On Buchanan pages.
   It looks at each entry's title, date, and place or publisher. If nothing matches there, it tries the
   descriptions. Entries that do not match glitch out; the rest slide up, best match first. */
(function () {
  var box = document.querySelector(".finder"), list = document.querySelector(".list"); if (!box || !list) return;
  var input = box.querySelector("input"), clear = box.querySelector("button"), status = box.querySelector(".found"), none = box.querySelector(".none");
  var noun = box.dataset.noun, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var MONTHS = "january february march april may june july august september october november december".split(" ");
  var OUT = 380, MOVE = 620, timer = 0, wait = 0;

  function words(s) {
    return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘']/g, "")
      .replace(/[^a-z0-9\/-]+/g, " ").split(" ").filter(function (w) { return /[a-z0-9]/.test(w); })
      .reduce(function (a, w) { a.push(w); if (/[a-z]-|-[a-z]/.test(w)) a.push.apply(a, w.split("-").filter(Boolean)); return a; }, []);
  }
  function text(el) { return el ? el.textContent : ""; }

  var home = [].slice.call(list.children);                         // the order everything starts in
  var items = home.filter(function (e) { return e.classList.contains("entry"); }).map(function (el) {
    var when = el.querySelector(".when").cloneNode(true), small = text(when.querySelector("small"));
    if (small) when.querySelector("small").remove();
    var year = text(when), date = words(year + " " + small), span = year.match(/(\d{4})\D+(\d{4})/), m = small.match(/^(\w+)\s*(\d+)?/);
    if (span) for (var y = +span[1]; y <= +span[2]; y++) date.push("" + y);
    if (m && MONTHS.indexOf(m[1].toLowerCase()) >= 0 && m[2]) {     // so 8/17/1992 and 1992-08-17 work too
      var n = MONTHS.indexOf(m[1].toLowerCase()) + 1, d = +m[2], p = function (v) { return (v < 10 ? "0" : "") + v; };
      date.push(n + "/" + d + "/" + year, p(n) + "/" + p(d) + "/" + year, n + "/" + d + "/" + year.slice(2), year + "-" + p(n) + "-" + p(d));
    }
    var where = el.querySelector(".where"), rest = [].filter.call(el.querySelectorAll("h3 ~ p"), function (q) { return q !== where; });
    return { el: el, title: words(text(el.querySelector("h3"))), date: date, where: words(text(where)), rest: words(rest.map(text).join(" ")), on: true };
  });

  function hit(list, t) {
    return list.some(function (w) {
      if (/^\d{1,2}$/.test(t)) return w === t || (/^\d{4}$/.test(w) && t.length === 2 && w.indexOf(t) === 0);
      return w.indexOf(t) === 0 || (t.length > 3 && w.indexOf(t) > 0);
    });
  }
  function score(it, ts, deep) {
    var s = 0;
    for (var i = 0; i < ts.length; i++) {
      var v = hit(it.title, ts[i]) ? 10 : hit(it.date, ts[i]) ? 8 : hit(it.where, ts[i]) ? 4 : deep && hit(it.rest, ts[i]) ? 1 : 0;
      if (!v) return 0; s += v;
    }
    return s;
  }
  function here(it) { return !it.el.classList.contains("off"); }          // in the open tab
  function search(q, all) {
    var ts = words(q); if (!ts.length) return null;
    function run(deep) {
      return items.map(function (it, i) { return { it: it, s: all || here(it) ? score(it, ts, deep) : 0, i: i }; })
        .filter(function (r) { return r.s; }).sort(function (a, b) { return b.s - a.s || a.i - b.i; }).map(function (r) { return r.it; });
    }
    var found = run(false); return found.length ? found : run(true);
  }

  function update() {
    var q = input.value.trim(), found = search(q);
    clear.hidden = !input.value;
    status.textContent = found ? found.length + " of " + items.filter(here).length : "";
    if (!found || found.length) none.hidden = true;             // otherwise it appears once the list has emptied
    else {
      var other = search(q, true).length;
      none.textContent = "No " + (box.dataset.noun || noun).replace(/^all /, "") + " match “" + q + "”. " + (other ? "" : "Try a year, a place, or one word from the title.");
      if (other) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = other === 1 ? "Show the 1 match in another tab" : "Show the " + other + " matches in other tabs";
        b.onclick = function () { list.dispatchEvent(new Event("searchall")); input.focus(); }; none.appendChild(b);
      }
    }
    var leaving = 0;
    items.forEach(function (it) {
      if (!here(it)) return;
      var keep = !found || found.indexOf(it) >= 0;
      if (it.on && !keep && !calm) { it.el.classList.add("glitch-out"); leaving++; } else it.el.classList.remove("glitch-out");
    });
    clearTimeout(timer); timer = setTimeout(function () { settle(found); }, leaving ? OUT : 0);
  }

  function settle(found) {
    none.hidden = !found || found.length > 0;
    var before = items.map(function (it) { return it.on && it.el.offsetParent ? it.el.getBoundingClientRect().top : null; });
    items.forEach(function (it) { if (it.slide) { it.slide.cancel(); it.slide = null; } });
    home.forEach(function (e) { if (!e.classList.contains("entry")) e.hidden = !!found; });         // group headings
    (found ? found.map(function (it) { return it.el; }).concat(home.filter(function (e) { return !found.some(function (it) { return it.el === e; }); })) : home)
      .forEach(function (e) { list.appendChild(e); });
    items.forEach(function (it) {
      it.on = !found || found.indexOf(it) >= 0; it.el.hidden = !it.on; it.el.classList.remove("glitch-out");
    });
    if (calm) return;
    items.forEach(function (it, i) {
      if (!it.on || !here(it)) return;
      it.el.classList.remove("glitch-in");
      if (before[i] === null) { void it.el.offsetWidth; it.el.classList.add("glitch-in"); return; }
      var d = before[i] - it.el.getBoundingClientRect().top, far = innerHeight * 1.1;
      if (Math.abs(d) < 2 || !it.el.animate) return;
      it.slide = it.el.animate([{ transform: "translateY(" + Math.max(-far, Math.min(far, d)) + "px)" }, { transform: "none" }],
        { duration: MOVE, easing: "cubic-bezier(.2,.75,.2,1)" });
    });
  }

  list.addEventListener("tabchange", update);
  box.hidden = false;
  input.addEventListener("input", function () {
    items.forEach(function (it) { it.el.classList.remove("down", "up"); });      // the scroll effect would fight the slide
    clearTimeout(wait); wait = setTimeout(update, 110);
  });
  input.addEventListener("keydown", function (e) { if (e.key === "Escape" && input.value) { e.preventDefault(); input.value = ""; update(); } });
  clear.addEventListener("click", function () { input.value = ""; update(); input.focus(); });
  if (input.value) update();                                                     // the browser kept it after Back
})();
