// Taipei 2027 — interactions, visuals, and motion.
(function () {
  "use strict";

  var root = document.documentElement;
  var motionOn = function () { return !root.classList.contains("no-motion"); };
  var Loader = window.Loader || { set: function () {} };
  Loader.set(16, "reading the plan…");
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { Loader.set(28, "setting the type…"); });

  /* ── currency: RM1 ≈ NT$7.90 (Wise, Dec 2026 — source 41) ── */
  var RATE = 7.9;
  var rm = function (ntd) { return "RM" + Math.round(ntd / RATE).toLocaleString("en-MY"); };

  /* ── 0. motion toggle ── */
  var motionBtn = document.getElementById("motionToggle");
  var paintMotionBtn = function () {
    if (!motionBtn) return;
    var on = motionOn();
    motionBtn.setAttribute("aria-pressed", on ? "true" : "false");
    motionBtn.textContent = on ? "✦ Motion on" : "✦ Motion off";
    motionBtn.title = on ? "Turn animations off" : "Turn animations on";
  };
  if (motionBtn) {
    motionBtn.addEventListener("click", function () {
      var on = motionOn();
      if (on) root.classList.add("no-motion"); else root.classList.remove("no-motion");
      try { localStorage.setItem("taipei2027.motion", on ? "off" : "on"); } catch (e) {}
      paintMotionBtn();
      if (!on && window.__taipeiWorld) window.__taipeiWorld.start();
    });
  }
  paintMotionBtn();

  /* ── focus mode: dims + blurs the 3D world for easier reading ── */
  var readBtn = document.getElementById("readToggle");
  var paintReadBtn = function () {
    if (!readBtn) return;
    var on = root.classList.contains("read-mode");
    readBtn.setAttribute("aria-pressed", on ? "true" : "false");
    readBtn.textContent = on ? "◐ Focus on" : "◐ Focus";
    readBtn.title = on ? "Show the world at full strength" : "Dim the world for easier reading";
  };
  paintReadBtn();
  if (readBtn) {
    readBtn.addEventListener("click", function () {
      root.classList.toggle("read-mode");
      try { localStorage.setItem("taipei2027.focus", root.classList.contains("read-mode") ? "on" : "off"); } catch (e) {}
      paintReadBtn();
    });
  }

  /* ── 1. scroll progress bar + back to top ── */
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
    window.scrollTo({ top: 0, behavior: motionOn() ? "smooth" : "auto" });
  });

  /* ── 2. countdown to landing, ticking every second ── */
  var arrival = new Date("2027-03-27T14:10:00+08:00");
  var departure = new Date("2027-04-04T15:10:00+08:00");
  var cd = document.getElementById("countdown");
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var lastSecond = -1;
  var renderCount = function () {
    if (!cd) return;
    var now = new Date();
    if (now >= arrival) {
      cd.textContent = now <= departure ? "Now in Taipei — 台北 🏮" : "Trip complete — 台北 2027";
      return;
    }
    var ms = arrival - now;
    var d = Math.floor(ms / 86400000);
    var h = Math.floor((ms % 86400000) / 3600000);
    var m = Math.floor((ms % 3600000) / 60000);
    var s = Math.floor((ms % 60000) / 1000);
    cd.textContent = d + "d " + pad(h) + "h " + pad(m) + "m " + pad(s) + "s until touchdown — 台北";
    if (s !== lastSecond) {
      lastSecond = s;
      cd.classList.remove("tick");
      void cd.offsetWidth;
      cd.classList.add("tick");
    }
  };
  renderCount();
  setInterval(renderCount, 1000);

  /* ── 3. section icons (line glyphs) ── */
  var icons = {
    spark: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    bowl: '<path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M8 3v4M12 2v5M16 3v4"/>',
    flag: '<path d="M5 21V4M5 4h11l-1.5 3.5L16 11H5"/>',
    bed: '<path d="M3 18v-7h13a5 5 0 0 1 5 5v2M3 11V7M3 18h18"/><circle cx="7.5" cy="9" r="1.6"/>',
    train: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M8 21l1.5-4M16 21l-1.5-4"/><circle cx="9" cy="14" r="1"/><circle cx="15" cy="14" r="1"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M9 8.5h6M9 12h6M12 8.5V16"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.6 2.6L16 9"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>'
  };
  document.querySelectorAll(".chipbar i[data-ic]").forEach(function (el) {
    el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (icons[el.getAttribute("data-ic")] || "") + "</svg>";
  });

  /* ── 4. reveal-on-scroll (also runs in no-motion mode so content is always shown) ── */
  document.querySelectorAll(".sec-head").forEach(function (h) { h.classList.add("reveal"); });
  var revealEls = document.querySelectorAll(".reveal");
  var hotspots = document.querySelectorAll(".route, .hotels li");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    revealEls.forEach(function (el) { io.observe(el); });
    hotspots.forEach(function (el) { io.observe(el); });

    var countIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, target = parseInt(el.getAttribute("data-count"), 10);
        countIO.unobserve(el);
        if (!motionOn()) { el.textContent = target; return; }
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
  /* safety net: anything that passes through the viewport gets revealed,
     even if the observer missed it during a fast scroll */
  var furthest = 0;
  var sweepReveals = function () {
    var vh = window.innerHeight;
    var y = window.scrollY;
    if (y + vh > furthest) furthest = y + vh;
    revealEls.forEach(function (el) {
      if (el.classList.contains("in")) return;
      var r = el.getBoundingClientRect();
      var absTop = r.top + y;
      if (absTop < furthest - vh * 0.02) el.classList.add("in");
    });
  };
  var sweepQueued = false;
  window.addEventListener("scroll", function () {
    if (sweepQueued) return;
    sweepQueued = true;
    requestAnimationFrame(function () { sweepQueued = false; sweepReveals(); });
  }, { passive: true });
  setTimeout(sweepReveals, 500);

  /* ── 5. chip nav active state ── */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.chipbar a[href^="#"]'));
  var sections = navLinks.map(function (a) { return document.querySelector(a.getAttribute("href")); }).filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    var chapterLabel = document.getElementById("chapterLabel");
    var setActive = function (id) {
      navLinks.forEach(function (a) {
        var on = a.getAttribute("href") === "#" + id;
        a.classList.toggle("is-active", on);
        if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
      if (chapterLabel && id !== "plan") {
        var sec = document.getElementById(id);
        var head = sec && sec.querySelector(".sec-head h2");
        var txt = head && head.lastChild ? String(head.lastChild.textContent).trim() : "";
        if (txt) chapterLabel.textContent = txt;
      }
    };
    var seen = {};
    var secIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { seen[e.target.id] = e.isIntersecting; });
      var first = sections.find(function (s) { return seen[s.id]; });
      if (first) setActive(first.id);
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { secIO.observe(s); });
  }

  /* ── 6. day strip arrows + follow the day in view ── */
  var strip = document.getElementById("strip");
  var step = 220;
  var prev = document.getElementById("stripPrev");
  var next = document.getElementById("stripNext");
  if (strip) {
    if (prev) prev.addEventListener("click", function () { strip.scrollBy({ left: -step, behavior: motionOn() ? "smooth" : "auto" }); });
    if (next) next.addEventListener("click", function () { strip.scrollBy({ left: step, behavior: motionOn() ? "smooth" : "auto" }); });
    if ("IntersectionObserver" in window) {
      var dayIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var card = strip.querySelector('a[href="#' + e.target.id + '"]');
          if (!card) return;
          var l = card.offsetLeft - strip.offsetLeft;
          if (l < strip.scrollLeft || l + card.offsetWidth > strip.scrollLeft + strip.clientWidth) {
            strip.scrollTo({ left: Math.max(0, l - 16), behavior: motionOn() ? "smooth" : "auto" });
          }
        });
      }, { rootMargin: "-40% 0px -55% 0px" });
      document.querySelectorAll(".day").forEach(function (d) { dayIO.observe(d); });
    }
  }

  /* ── 7. hero + day-photo parallax ── */
  var heroCopy = document.querySelector(".hero__copy");
  var mediaImgs = Array.prototype.slice.call(document.querySelectorAll(".day__media > img"));
  var ticking = false;
  var parallax = function () {
    ticking = false;
    var vh = window.innerHeight;
    if (!motionOn()) {
      if (heroCopy) heroCopy.style.removeProperty("--hy");
      mediaImgs.forEach(function (img) { img.style.removeProperty("--py"); });
      return;
    }
    if (heroCopy) {
      var sy = Math.min(window.scrollY, vh);
      heroCopy.style.setProperty("--hy", (sy * 0.16).toFixed(1) + "px");
    }
    mediaImgs.forEach(function (img) {
      var fig = img.parentElement.getBoundingClientRect();
      if (fig.bottom < -80 || fig.top > vh + 80) return;
      var mid = (fig.top + fig.height / 2 - vh / 2) / vh;
      img.style.setProperty("--py", (mid * -7).toFixed(2) + "%");
    });
  };
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(parallax); }
  }, { passive: true });
  window.addEventListener("resize", parallax);
  parallax();

  /* ── 8. itemised budget, three tiers, exact arithmetic ── */
  var TIERS = {
    value: {
      label: "Value",
      note: "3-star room in Zhongshan, street food and night markets, public transport, a one-star anniversary dinner.",
      items: {
        stay: { nt: 24000, a: "8 nights × NT$3,000" },
        food: { nt: 18000, a: "9 days × NT$2,000 (≈ RM253 a day for two)" },
        dinner: { nt: 5896, a: "T+T ★ × 2 = NT$5,360 + 10% service" },
        sights: { nt: 2900, a: "101 1,600 + museum 700 + gondola 360 + Yehliu 240" },
        extras: { nt: 2500, a: "Beitou hot-spring day room" },
        transport: { nt: 3884, a: "Airport MRT 640 + EasyCards 200 + top-ups 1,200 + day trips 1,044 + taxis 800" },
        esim: { nt: 1300, a: "2 × ≈ US$20 for 10 days" },
        gifts: { nt: 3000, a: "Tea, pineapple cakes, small things" }
      }
    },
    mid: {
      label: "Recommended",
      note: "Mid-range hotel in Zhongshan, street food plus restaurants, a two-star anniversary dinner, MRT and a few taxis.",
      items: {
        stay: { nt: 40000, a: "8 nights × NT$5,000" },
        food: { nt: 24300, a: "9 days × NT$2,700 (≈ RM342 a day for two)" },
        dinner: { nt: 10296, a: "NOBUO ★★ × 2 = NT$9,360 + 10% service" },
        sights: { nt: 2900, a: "101 1,600 + museum 700 + gondola 360 + Yehliu 240" },
        extras: { nt: 3000, a: "Mid-range private hot-spring room" },
        transport: { nt: 4284, a: "Airport MRT 640 + EasyCards 200 + top-ups 1,200 + day trips 1,044 + taxis 1,200" },
        esim: { nt: 1400, a: "2 × ≈ US$22 for 10 days" },
        gifts: { nt: 5000, a: "Tea, pineapple cakes, gifts" }
      }
    },
    comfort: {
      label: "Comfort",
      note: "Five-star hotel, three-star Taïrroir dinner, top hot-spring room plus a cooking class, more taxis.",
      items: {
        stay: { nt: 72000, a: "8 nights × NT$9,000 (5★)" },
        food: { nt: 36000, a: "9 days × NT$4,000 (≈ RM506 a day for two)" },
        dinner: { nt: 19536, a: "Taïrroir ★★★ × 2 = NT$17,760 + 10% service (wine pairing extra)" },
        sights: { nt: 2900, a: "101 1,600 + museum 700 + gondola 360 + Yehliu 240" },
        extras: { nt: 8100, a: "Top hot-spring room 3,500 + cooking class 4,600 (2 × 2,300)" },
        transport: { nt: 6084, a: "Airport MRT 640 + EasyCards 200 + top-ups 1,600 + day trips 1,044 + taxis 2,600" },
        esim: { nt: 1400, a: "2 × ≈ US$22 for 10 days" },
        gifts: { nt: 8000, a: "Tea, pineapple cakes, gifts" }
      }
    }
  };
  var tierBtns = Array.prototype.slice.call(document.querySelectorAll(".tiers button"));
  var tierNote = document.getElementById("tierNote");
  var table = document.getElementById("budgetTable");
  var currentTotal = 0;
  var morph = function (el, from, to, fmt) {
    if (!motionOn() || from === to) { el.textContent = fmt(to); return; }
    var start = performance.now(), dur = 500;
    var step = function (t) {
      var p = Math.min((t - start) / dur, 1);
      el.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  var paintTier = function (key, animate) {
    var t = TIERS[key];
    if (!t || !table) return;
    tierBtns.forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-tier") === key ? "true" : "false"); });
    if (tierNote) tierNote.textContent = t.note;
    var subtotal = 0;
    Object.keys(t.items).forEach(function (k) {
      var row = table.querySelector('tr[data-row="' + k + '"]');
      var item = t.items[k];
      subtotal += item.nt;
      if (!row) return;
      row.querySelector("[data-assump]").textContent = item.a;
      row.querySelector("[data-nt]").textContent = item.nt.toLocaleString("en-US");
      row.querySelector("[data-rm]").textContent = rm(item.nt);
    });
    var buffer = Math.round((subtotal * 0.1) / 100) * 100;
    var total = subtotal + buffer;
    table.querySelector("[data-sub-note]").textContent = "Sum of the 8 lines above";
    document.getElementById("subNT").textContent = subtotal.toLocaleString("en-US");
    document.getElementById("subRM").textContent = rm(subtotal);
    document.getElementById("bufNT").textContent = buffer.toLocaleString("en-US");
    document.getElementById("bufRM").textContent = rm(buffer);
    var totalNTEl = document.getElementById("totalNT");
    var totalRMEl = document.getElementById("totalRM");
    document.getElementById("totalMath").textContent = "Subtotal NT$" + subtotal.toLocaleString("en-US") + " + buffer NT$" + buffer.toLocaleString("en-US");
    if (animate === false) {
      totalNTEl.textContent = total.toLocaleString("en-US");
      totalRMEl.textContent = rm(total);
    } else {
      morph(totalNTEl, currentTotal, total, function (v) { return Math.round(v).toLocaleString("en-US"); });
      morph(totalRMEl, currentTotal, total, rm);
    }
    currentTotal = total;
    window.__lastTier = { key: key, label: t.label, items: t.items };
    try { window.dispatchEvent(new CustomEvent("taipei:tier", { detail: window.__lastTier })); } catch (e) {}
    table.classList.remove("swap");
    void table.offsetWidth;
    table.classList.add("swap");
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

  /* ── 10. booking checklist, progress bar, confetti ── */
  var boxes = Array.prototype.slice.call(document.querySelectorAll("#checklist input[type=checkbox]"));
  var KEY = "taipei2027.bookings.v2";
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { saved = {}; }
  var fill = document.getElementById("checkFill");
  var countEl = document.getElementById("checkCount");
  var confettiDone = false;
  var confetti = function () {
    if (!motionOn()) return;
    var wrap = document.createElement("div");
    wrap.className = "confetti";
    wrap.setAttribute("aria-hidden", "true");
    var colors = ["#E3BC4B", "#C6472B", "#3F6B52", "#DEE5DC", "#E3BC4B"];
    for (var i = 0; i < 70; i++) {
      var s = document.createElement("span");
      s.style.left = (Math.random() * 100).toFixed(1) + "%";
      s.style.background = colors[i % colors.length];
      s.style.setProperty("--dur", (2.1 + Math.random() * 1.6).toFixed(2) + "s");
      s.style.setProperty("--delay", (Math.random() * 0.5).toFixed(2) + "s");
      s.style.setProperty("--rot", Math.round(360 + Math.random() * 720) + "deg");
      wrap.appendChild(s);
    }
    document.body.appendChild(wrap);
    setTimeout(function () { wrap.remove(); }, 4600);
  };
  var paintCheck = function () {
    var done = boxes.filter(function (b) { return b.checked; }).length;
    var pct = boxes.length ? (done / boxes.length) * 100 : 0;
    if (fill) fill.style.width = pct + "%";
    if (countEl) countEl.textContent = done + " of " + boxes.length + " booked" + (done === boxes.length ? " — you're set 🎉" : "");
    if (done === boxes.length && !confettiDone) { confettiDone = true; confetti(); }
    if (done < boxes.length) confettiDone = false;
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

  /* ── 11. initial budget render ── */
  paintTier("mid", false);
  Loader.set(24, "counting the days…");
})();
