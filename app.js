// Taipei 2027 — interactions, visuals, and a little motion.
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── currency: RM1 ≈ NT$7.90 (Dec 2026) ── */
  var RATE = 7.9;
  var rm = function (ntd) { return "RM" + (ntd / RATE).toLocaleString("en-MY", { maximumFractionDigits: 0 }); };

  /* ── 1. scroll progress bar ── */
  var bar = document.getElementById("progress");
  var totop = document.getElementById("totop");
  var updateScroll = function () {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var p = max > 0 ? (h.scrollTop / max) * 100 : 0;
    if (bar) bar.style.width = p.toFixed(2) + "%";
    if (totop) totop.classList.toggle("is-on", h.scrollTop > 700);
  };
  window.addEventListener("scroll", updateScroll, { passive: true });
  updateScroll();
  if (totop) totop.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  });

  /* ── 2. countdown to landing ── */
  var arrival = new Date("2027-03-27T14:10:00+08:00");
  var departure = new Date("2027-04-04T15:10:00+08:00");
  var cd = document.getElementById("countdown");
  var renderCount = function () {
    if (!cd) return;
    var now = new Date();
    if (now >= arrival) {
      cd.textContent = now <= departure ? "Now in Taipei — 台北 🏮" : "Trip complete — 台北 2027";
      return;
    }
    var ms = arrival - now;
    var d = Math.floor(ms / 86400000);
    var hrs = Math.floor((ms % 86400000) / 3600000);
    var mins = Math.floor((ms % 3600000) / 60000);
    cd.textContent = d + " days " + hrs + "h " + mins + "m until touchdown — 台北";
  };
  renderCount();
  setInterval(renderCount, 20000);

  /* ── 3. section icons (simple line glyphs) ── */
  var icons = {
    spark: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    bowl: '<path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M8 3v4M12 2v5M16 3v4"/>',
    moon: '<path d="M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10Z"/>',
    bed: '<path d="M3 18v-7h13a5 5 0 0 1 5 5v2M3 11V7M3 18h18"/><circle cx="7.5" cy="9" r="1.6"/>',
    train: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M8 21l1.5-4M16 21l-1.5-4"/><circle cx="9" cy="14" r="1"/><circle cx="15" cy="14" r="1"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M9 8.5h6M9 12h6M12 8.5V16"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.6 2.6L16 9"/>'
  };
  document.querySelectorAll(".chipbar i[data-ic]").forEach(function (el) {
    el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (icons[el.getAttribute("data-ic")] || "") + "</svg>";
  });

  /* ── 4. reveal on scroll ── */
  var revealEls = document.querySelectorAll(".reveal");
  var hotspots = document.querySelectorAll(".route, .bars, .hotels li");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
    hotspots.forEach(function (el) { io.observe(el); });

    /* count-up numbers when visible */
    var countIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, target = parseInt(el.getAttribute("data-count"), 10);
        countIO.unobserve(el);
        var start = performance.now(), dur = 900;
        var step = function (t) {
          var p = Math.min((t - start) / dur, 1);
          el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.38 });
    document.querySelectorAll("[data-count]").forEach(function (el) { countIO.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
    hotspots.forEach(function (el) { el.classList.add("in"); });
  }

  /* ── 5. chip nav active state ── */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.chipbar a[href^="#"]'));
  var sections = navLinks.map(function (a) { return document.querySelector(a.getAttribute("href")); }).filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    var setActive = function (id) {
      navLinks.forEach(function (a) {
        var on = a.getAttribute("href") === "#" + id;
        a.classList.toggle("is-active", on);
        if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
    };
    var seen = {};
    var secIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { seen[e.target.id] = e.isIntersecting; });
      var first = sections.find(function (s) { return seen[s.id]; });
      if (first) setActive(first.id);
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { secIO.observe(s); });
  }

  /* ── 6. day strip arrows + scroll-snap ── */
  var strip = document.getElementById("strip");
  var step = 220;
  var prev = document.getElementById("stripPrev");
  var next = document.getElementById("stripNext");
  if (strip) {
    if (prev) prev.addEventListener("click", function () { strip.scrollBy({ left: -step, behavior: reduce ? "auto" : "smooth" }); });
    if (next) next.addEventListener("click", function () { strip.scrollBy({ left: step, behavior: reduce ? "auto" : "smooth" }); });
    /* center the card for the day in view */
    if ("IntersectionObserver" in window) {
      var cards = Array.prototype.slice.call(strip.children);
      var dayIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var card = strip.querySelector('a[href="#' + e.target.id + '"]');
          if (!card) return;
          var l = card.offsetLeft - strip.offsetLeft;
          if (l < strip.scrollLeft || l + card.offsetWidth > strip.scrollLeft + strip.clientWidth) {
            strip.scrollTo({ left: Math.max(0, l - 16), behavior: reduce ? "auto" : "smooth" });
          }
        });
      }, { rootMargin: "-40% 0px -55% 0px" });
      document.querySelectorAll(".day").forEach(function (d) { dayIO.observe(d); });
      void cards;
    }
  }

  /* ── 7. subtle image parallax on day photos ── */
  if (!reduce) {
    var mediaImgs = Array.prototype.slice.call(document.querySelectorAll(".day__media > img"));
    var ticking = false;
    var parallax = function () {
      ticking = false;
      var vh = window.innerHeight;
      mediaImgs.forEach(function (img) {
        var fig = img.parentElement.getBoundingClientRect();
        if (fig.bottom < -80 || fig.top > vh + 80) return;
        var mid = (fig.top + fig.height / 2 - vh / 2) / vh; // -1..1
        img.style.setProperty("--py", (mid * -7).toFixed(2) + "%");
      });
    };
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(parallax); }
    }, { passive: true });
    window.addEventListener("resize", parallax);
    parallax();
  }

  /* ── 8. budget tiers ── */
  var TIERS = {
    value: {
      label: "Value",
      note: "3-star room in Zhongshan, street food and night markets, public transport, one Bib Gourmand-style star dinner.",
      cats: { stay: 24000, food: 18000, dinner: 5900, play: 5000, move: 3500, misc: 10200 }
    },
    mid: {
      label: "Recommended",
      note: "Mid-range hotel in Zhongshan, street food plus restaurants, one two-star anniversary dinner, MRT and a few taxis.",
      cats: { stay: 40000, food: 24000, dinner: 10300, play: 9500, move: 5000, misc: 16400 }
    },
    comfort: {
      label: "Comfort",
      note: "Five-star or Beitou hot-spring stay, three-star Taïrroir dinner, private hot spring, more taxis and hotels.",
      cats: { stay: 70000, food: 40000, dinner: 19540, play: 14000, move: 8000, misc: 24460 }
    }
  };
  var tierBtns = Array.prototype.slice.call(document.querySelectorAll(".tiers button"));
  var totalRMEl = document.getElementById("totalRM");
  var totalNTEl = document.getElementById("totalNT");
  var noteEl = document.getElementById("tierNote");
  var barsEl = document.getElementById("bars");
  var morph = function (el, from, to, fmt) {
    if (reduce) { el.textContent = fmt(to); return; }
    var start = performance.now(), dur = 550;
    var step = function (t) {
      var p = Math.min((t - start) / dur, 1);
      var v = from + (to - from) * (1 - Math.pow(1 - p, 3));
      el.textContent = fmt(v);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  var currentTotal = 0;
  var paintTier = function (key, animate) {
    var t = TIERS[key];
    if (!t) return;
    var total = Object.values(t.cats).reduce(function (a, b) { return a + b; }, 0);
    var maxCat = Math.max.apply(null, Object.values(t.cats));
    tierBtns.forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-tier") === key ? "true" : "false"); });
    if (barsEl) {
      Object.keys(t.cats).forEach(function (cat) {
        var li = barsEl.querySelector('li[data-cat="' + cat + '"]');
        if (!li) return;
        var fill = li.querySelector("b");
        var em = li.querySelector("em");
        var pct = Math.max(3, Math.round((t.cats[cat] / maxCat) * 100));
        if (fill) fill.style.setProperty("--w", pct + "%");
        if (em) morph(em, parseInt((em.textContent || "0").replace(/[^\d]/g, ""), 10) || 0, Math.round(t.cats[cat] / RATE), rm);
      });
    }
    if (totalRMEl) {
      if (animate === false || reduce) totalRMEl.textContent = rm(total);
      else morph(totalRMEl, currentTotal, total, rm);
    }
    if (totalNTEl) totalNTEl.textContent = "≈ NT$" + total.toLocaleString("en-US");
    if (noteEl) noteEl.textContent = t.note;
    currentTotal = total;
  };
  tierBtns.forEach(function (b) {
    b.addEventListener("click", function () { paintTier(b.getAttribute("data-tier"), true); });
  });

  /* ── 9. NT$ → RM converter ── */
  var convNT = document.getElementById("convNT");
  var convRM = document.getElementById("convRM");
  if (convNT && convRM) {
    convNT.addEventListener("input", function () {
      var v = parseFloat(convNT.value);
      convRM.textContent = isNaN(v) ? "RM —" : "RM " + (v / RATE).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    });
  }

  /* ── 10. booking checklist with progress ── */
  var boxes = Array.prototype.slice.call(document.querySelectorAll("#checklist input[type=checkbox]"));
  var KEY = "taipei2027.bookings.v2";
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { saved = {}; }
  var fill = document.getElementById("checkFill");
  var countEl = document.getElementById("checkCount");
  var paintCheck = function () {
    var done = boxes.filter(function (b) { return b.checked; }).length;
    var pct = boxes.length ? (done / boxes.length) * 100 : 0;
    if (fill) fill.style.width = pct + "%";
    if (countEl) countEl.textContent = done + " of " + boxes.length + " booked" + (done === boxes.length ? " — you're set 🎉" : "");
  };
  boxes.forEach(function (box) {
    var key = box.getAttribute("data-key");
    if (saved[key]) box.checked = true;
    box.addEventListener("change", function () {
      saved[key] = box.checked;
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {}
      paintCheck();
    });
  });
  paintCheck();

  /* ── 11. kick off tier + reveal for budget bars ── */
  paintTier("mid", false);
})();
