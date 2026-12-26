/* Taipei Vita — small progressive enhancements (no libraries). */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ── header: solid on scroll + mobile menu ── */
  var hdr = $("#hdr");
  var onScroll = function () { hdr.classList.toggle("is-scrolled", window.scrollY > 40); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var burger = $("#burger");
  if (burger) {
    burger.addEventListener("click", function () {
      var open = hdr.classList.toggle("is-open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    $$("#nav a").forEach(function (a) {
      a.addEventListener("click", function () {
        hdr.classList.remove("is-open");
        burger.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ── hero title: word-by-word reveal ── */
  var title = $("#heroTitle");
  if (title) {
    var words = title.textContent.trim().split(/\s+/);
    if (reduce) {
      title.classList.add("is-in");
    } else {
      title.textContent = "";
      words.forEach(function (w, i) {
        var outer = document.createElement("span");
        outer.className = "w";
        outer.style.setProperty("--i", i);
        var inner = document.createElement("i");
        inner.textContent = w;
        outer.appendChild(inner);
        title.appendChild(outer);
        if (i < words.length - 1) title.appendChild(document.createTextNode(" "));
      });
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { title.classList.add("is-in"); });
      });
    }
  }

  /* ── countdown to landing ── */
  var cd = $("#countdown");
  function paintCountdown() {
    if (!cd) return;
    var arrival = new Date("2027-03-27T14:10:00+08:00").getTime();
    var depart = new Date("2027-04-04T15:10:00+08:00").getTime();
    var now = Date.now();
    if (now < arrival) cd.textContent = "T-" + Math.ceil((arrival - now) / 86400000);
    else if (now <= depart) cd.textContent = "In Taipei";
    else cd.textContent = "Done";
  }
  paintCountdown();
  setInterval(paintCountdown, 3600000);

  /* ── reveal on scroll ── */
  var reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  /* ── counters ── */
  var counters = $$(".count");
  function runCounter(el) {
    var to = parseFloat(el.getAttribute("data-to")) || 0;
    if (reduce) { el.textContent = to; return; }
    var start = performance.now(), dur = 950;
    (function step(t) {
      var k = Math.min(1, (t - start) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    })(start);
  }
  if ("IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { cio.unobserve(e.target); runCounter(e.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { cio.observe(el); });
  } else {
    counters.forEach(runCounter);
  }

  /* ── hero parallax ── */
  var bg = $("#heroBg");
  if (bg && !reduce) {
    var tick = false;
    var move = function () {
      tick = false;
      var y = Math.min(window.scrollY, window.innerHeight);
      bg.style.setProperty("--py", (y * 0.14).toFixed(1) + "px");
    };
    window.addEventListener("scroll", function () {
      if (!tick) { tick = true; requestAnimationFrame(move); }
    }, { passive: true });
    move();
  }

  /* ── guides carousel ── */
  var carousel = $("#carousel");
  if (carousel) {
    var track = $("#track");
    var slides = $$(".guide", track);
    var prev = $("#prev"), next = $("#next"), dotsWrap = $("#dots");
    var index = 0;

    function perView() {
      var w = window.innerWidth;
      return w <= 900 ? 1 : w <= 1080 ? 2 : 3;
    }
    function maxIndex() { return Math.max(0, slides.length - perView()); }
    function gap() {
      var g = getComputedStyle(track).columnGap || getComputedStyle(track).gap || "24px";
      return parseFloat(g) || 24;
    }
    function buildDots() {
      dotsWrap.innerHTML = "";
      var n = maxIndex() + 1;
      for (var i = 0; i < n; i++) {
        var b = document.createElement("button");
        b.type = "button";
        b.setAttribute("role", "tab");
        b.setAttribute("aria-label", "Go to place " + (i + 1));
        b.addEventListener("click", (function (k) { return function () { go(k); }; })(i));
        dotsWrap.appendChild(b);
      }
    }
    function paint() {
      var pv = perView();
      index = Math.max(0, Math.min(index, maxIndex()));
      var w = slides[0].getBoundingClientRect().width + gap();
      track.style.transform = "translate3d(" + (-index * w) + "px, 0, 0)";
      $$("button", dotsWrap).forEach(function (d, i) { d.classList.toggle("is-on", i === index); d.setAttribute("aria-selected", i === index ? "true" : "false"); });
      prev.disabled = index <= 0;
      next.disabled = index >= maxIndex();
      slides.forEach(function (s, i) {
        var visible = i >= index && i < index + pv;
        s.setAttribute("aria-hidden", visible ? "false" : "true");
      });
    }
    function go(i) { index = i; paint(); }
    prev.addEventListener("click", function () { go(index - 1); });
    next.addEventListener("click", function () { go(index + 1); });
    window.addEventListener("keydown", function (e) {
      var r = carousel.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      if (e.key === "ArrowLeft") go(index - 1);
      else if (e.key === "ArrowRight") go(index + 1);
    });
    /* swipe */
    var sx = null;
    carousel.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    carousel.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 46) go(index + (dx < 0 ? 1 : -1));
      sx = null;
    }, { passive: true });

    buildDots();
    paint();
    var rz;
    window.addEventListener("resize", function () {
      clearTimeout(rz);
      rz = setTimeout(function () { buildDots(); paint(); }, 150);
    });
  }
})();
