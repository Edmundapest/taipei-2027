/* Taipei 2027 — shared waypoints + chapter tracking for the engine lab builds
   (Babylon.js, PlayCanvas, Spline). The three.js main build has its own copy. */
window.TaipeiKit = (function () {
  "use strict";

  var WAYPOINTS = {
    hero:     { pos: [0, 30, 104],   look: [0, 40, 0],   top: 0x040A08, bot: 0x0E2A24, fog: 0x07120F, rain: 0.5,  glow: 0xE3BC4B, density: 0.0042 },
    overview: { pos: [-58, 46, 70],  look: [0, 34, 0],   top: 0x05100D, bot: 0x123A2F, fog: 0x081510, rain: 0.3,  glow: 0xE3BC4B, density: 0.0040 },
    eat:      { pos: [36, 14, 54],   look: [27, 11, 26], top: 0x0C0A06, bot: 0x3A2410, fog: 0x1A120B, rain: 0.2,  glow: 0xFFB347, density: 0.0052 },
    malaysia: { pos: [-56, 46, 66],  look: [0, 30, 0],   top: 0x060B12, bot: 0x123048, fog: 0x0A1520, rain: 0.45, glow: 0x7FB7D9, density: 0.0040 },
    stay:     { pos: [48, 24, 60],   look: [12, 18, 10], top: 0x05090D, bot: 0x18283A, fog: 0x0B1219, rain: 0.35, glow: 0xE3BC4B, density: 0.0044 },
    move:     { pos: [-44, 30, -26], look: [-8, 14, 0],  top: 0x050D0C, bot: 0x0E3030, fog: 0x081615, rain: 0.3,  glow: 0x6FE0C8, density: 0.0040 },
    money:    { pos: [-6, 34, 68],   look: [-32, 22, 26],top: 0x0D0B04, bot: 0x33290E, fog: 0x14110A, rain: 0.2,  glow: 0xE3BC4B, density: 0.0046 },
    know:     { pos: [0, 66, 118],   look: [0, 32, 0],   top: 0x03070A, bot: 0x0B1B26, fog: 0x07121A, rain: 0.95, glow: 0x9FC4D8, density: 0.0055 },
    book:     { pos: [34, 54, 86],   look: [0, 36, 0],   top: 0x080614, bot: 0x1B1436, fog: 0x0D0B1C, rain: 0.3,  glow: 0xC9A7FF, density: 0.0042 },
    sources:  { pos: [0, 46, 100],   look: [0, 38, 0],   top: 0x040A08, bot: 0x0C2019, fog: 0x06120E, rain: 0.2,  glow: 0xE3BC4B, density: 0.0040 }
  };

  var DAY_BOT = [0x0E2A24, 0x123026, 0x0E2438, 0x1D3A22, 0x2A2412, 0x14302E, 0x3A1B10, 0x112C36, 0x141A26];
  var DAY_RAIN = [0.4, 0.35, 0.7, 0.3, 0.35, 0.25, 0.2, 0.45, 0.4];
  var BEACON_POS = [];

  function beaconPos(i) {
    if (!BEACON_POS.length) {
      for (var k = 0; k < 9; k++) {
        var ang = -1.15 + k * (2.3 / 8);
        var radius = 42;
        BEACON_POS.push([Math.sin(ang) * radius, 30 + Math.sin(k * 1.35) * 8 + (k === 6 ? 5 : 0), Math.cos(ang) * radius]);
      }
    }
    return BEACON_POS[i];
  }

  function dayWaypoint(i) {
    var b = beaconPos(i);
    var ang = -0.95 + i * (1.9 / 8);
    var r = 84;
    var y = 30 + (i % 3) * 7;
    return {
      pos: [Math.sin(ang) * r, y, Math.cos(ang) * r],
      look: [b[0], b[1] + 1, b[2]],
      top: 0x040A08, bot: DAY_BOT[i], fog: 0x07120F,
      rain: DAY_RAIN[i], glow: i === 6 ? 0xFFB347 : 0xE3BC4B, density: 0.0042
    };
  }

  function hexTo01(hex) {
    return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
  }

  function chapterOf(el) {
    var ch = el.getAttribute("data-chapter");
    var day = el.getAttribute("data-day");
    if (ch === "day") {
      var i = Math.max(0, Math.min(8, parseInt(day, 10) - 1));
      return { ch: "day", day: i, key: "day" + (i + 1), wp: dayWaypoint(i), el: el };
    }
    return { ch: ch, day: -1, key: ch, wp: WAYPOINTS[ch] || WAYPOINTS.overview, el: el };
  }

  function setLabel(el, ch) {
    var lab = document.getElementById("chapterLabel");
    if (!lab) return;
    var text = "";
    if (ch === "day") {
      var h3 = el.querySelector("h3");
      text = "Day " + el.getAttribute("data-day") + " · " + (h3 ? h3.textContent.trim() : "");
    } else {
      var h2 = el.querySelector(".sec-head h2");
      text = h2 && h2.lastChild ? String(h2.lastChild.textContent).trim() : "";
      if (!text) text = el.id === "top" ? "Start · 台北" : "";
    }
    if (text) lab.textContent = text;
    document.documentElement.setAttribute("data-world-chapter", ch || "");
  }

  /* Calls cb(info) immediately and every time the chapter under the probe line changes. */
  function probe(cb) {
    var els = Array.prototype.slice.call(document.querySelectorAll("[data-chapter]"));
    var lastKey = "";
    function run() {
      var line = window.innerHeight * 0.42;
      var found = els[0];
      for (var i = 0; i < els.length; i++) {
        var r = els[i].getBoundingClientRect();
        if (r.top <= line) found = els[i];
      }
      if (!found) return;
      var info = chapterOf(found);
      if (info.key === lastKey) return;
      lastKey = info.key;
      setLabel(found, info.ch);
      cb(info);
    }
    var last = 0;
    window.addEventListener("scroll", function () {
      var now = performance.now();
      if (now - last < 80) return;
      last = now;
      run();
    }, { passive: true });
    window.addEventListener("resize", function () {
      els = Array.prototype.slice.call(document.querySelectorAll("[data-chapter]"));
      lastKey = "";
      run();
    });
    run();
    return { refresh: function () { lastKey = ""; run(); } };
  }

  /* Reads the latest budget tier (dispatched by app.js) into 8 normalised heights. */
  function tierBars(detail, maxHeight) {
    if (!detail || !detail.items) return null;
    var keys = ["stay", "food", "dinner", "sights", "extras", "transport", "esim", "gifts"];
    var max = 0;
    keys.forEach(function (k) { max = Math.max(max, (detail.items[k] && detail.items[k].nt) || 0); });
    if (!max) return null;
    return keys.map(function (k) {
      var v = (detail.items[k] && detail.items[k].nt) || 0;
      return 0.12 + (v / max) * (maxHeight || 13);
    });
  }

  function waitKeyAssets(done) {
    var imgs = Array.prototype.slice.call(document.querySelectorAll(".strip img")).slice(0, 4);
    var waits = [Promise.resolve()];
    if (document.fonts && document.fonts.ready) waits.push(document.fonts.ready);
    imgs.forEach(function (img) {
      waits.push(new Promise(function (res) {
        if (img.complete) return res();
        img.addEventListener("load", res, { once: true });
        img.addEventListener("error", res, { once: true });
      }));
    });
    Promise.race([Promise.all(waits), new Promise(function (r) { setTimeout(r, 3500); })]).then(done);
  }

  return {
    WAYPOINTS: WAYPOINTS,
    beaconPos: beaconPos,
    dayWaypoint: dayWaypoint,
    hexTo01: hexTo01,
    chapterOf: chapterOf,
    probe: probe,
    tierBars: tierBars,
    waitKeyAssets: waitKeyAssets
  };
})();
