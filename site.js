/* Film grain over every page, and entries that glitch in as you scroll. */
(function () {
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var c = document.createElement("canvas"), n = 200; c.width = c.height = n;
  var x = c.getContext("2d"), d = x.createImageData(n, n);
  for (var i = 0; i < d.data.length; i += 4) {
    var v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = Math.random() * 60;
  }
  x.putImageData(d, 0, 0);
  var g = document.createElement("div"); g.className = "grain"; g.setAttribute("aria-hidden", "true");
  g.style.backgroundImage = "url(" + c.toDataURL() + ")"; document.body.appendChild(g);

  if (still || !("IntersectionObserver" in window)) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("up"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -12% 0px" });
  document.querySelectorAll("[data-rise]").forEach(function (el) {
    if (el.getBoundingClientRect().top > innerHeight) { el.classList.add("down"); io.observe(el); }
  });
})();
