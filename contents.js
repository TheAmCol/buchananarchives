/* Biography page: a small white bar in the table of contents marks the section being read,
   and slides to the next one as you scroll. */
(function () {
  var toc = document.querySelector(".toc ol"); if (!toc) return;
  var links = [].slice.call(toc.querySelectorAll("a")), parts = links.map(function (a) { return document.getElementById(a.hash.slice(1)); });
  var bar = document.createElement("span"); bar.className = "here"; bar.setAttribute("aria-hidden", "true"); toc.parentNode.appendChild(bar);
  var now = -1, due = false;
  function place() {
    var a = links[now], t = toc.parentNode.getBoundingClientRect().top, r = a.getBoundingClientRect();
    bar.style.transform = "translateY(" + (r.top - t) + "px)"; bar.style.height = r.height + "px";
  }
  function check() {
    due = false;
    var line = innerHeight * .35, k = 0, end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    parts.forEach(function (p, i) { if (p.getBoundingClientRect().top <= line) k = i; });
    if (end) k = parts.length - 1;
    if (k === now) return;
    if (now >= 0) links[now].removeAttribute("aria-current");
    now = k; links[k].setAttribute("aria-current", "true"); place();
  }
  function ask() { if (!due) { due = true; requestAnimationFrame(check); } }
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", function () { check(); place(); });
  check(); requestAnimationFrame(function () { bar.classList.add("ready"); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
})();
