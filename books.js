/* The rotating books on the home page. The front book is larger and brighter.
   Click any book, use the arrow buttons, or swipe to turn them; left alone, they turn every 15 seconds. */
(function () {
  var EVERY = 15000;
  var root = document.querySelector(".carousel"); if (!root) return;
  var books = [].slice.call(root.querySelectorAll(".book")), notes = [].slice.call(root.querySelectorAll(".note"));
  var n = books.length, front = n >> 1, timer = 0, visible = true, held = false;

  function show(k, byHand) {
    front = (k + n) % n;
    books.forEach(function (b, i) {
      var place = (i - front + n) % n, was = +b.dataset.place;   // 0 front, then 1, 2, 3 to the right and -1, -2, -3 to the left
      if (place > n / 2) place -= n;
      b.classList.remove("hop");
      if (Math.abs(place - was) > n / 2) { void b.offsetWidth; b.classList.add("hop"); }   // going round the back: fade in at the other end
      b.dataset.place = place;
      b.setAttribute("aria-label", place ? "Bring to front: " + b.dataset.title : b.dataset.title + ", in front. Show the next book");
    });
    notes.forEach(function (t, i) { t.classList.toggle("on", i === front); });
    root.querySelector(".notes").setAttribute("aria-live", byHand ? "polite" : "off");
    wait();
  }
  function wait() {
    clearTimeout(timer);
    if (visible && !held && !document.hidden) timer = setTimeout(function () { show(front + 1); }, EVERY);
  }

  root.classList.add("live");
  var swiped = false, x0 = null;
  books.forEach(function (b, i) {
    b.disabled = false;
    b.addEventListener("click", function () { if (swiped) { swiped = false; return; } show(i === front ? front + 1 : i, true); });
  });
  root.querySelector(".turn-back").addEventListener("click", function () { show(front - 1, true); });
  root.querySelector(".turn-on").addEventListener("click", function () { show(front + 1, true); });

  var stage = root.querySelector(".stage");
  stage.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; swiped = false; }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    var d = e.changedTouches[0].clientX - x0;
    if (Math.abs(d) > 40) { swiped = true; show(front + (d < 0 ? 1 : -1), true); setTimeout(function () { swiped = false; }, 400); }
  });

  // hold still while someone is reading the details or using the keyboard here
  notes[0].parentNode.addEventListener("mouseenter", function () { held = true; wait(); });
  notes[0].parentNode.addEventListener("mouseleave", function () { held = false; wait(); });
  root.addEventListener("focusin", function (e) { held = e.target.matches(":focus-visible"); wait(); });
  root.addEventListener("focusout", function () { held = false; wait(); });
  document.addEventListener("visibilitychange", wait);
  if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; wait(); }, { threshold: .3 }).observe(root);
  show(front);
})();
