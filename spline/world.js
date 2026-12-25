/* Taipei 2027 · Spline build
   Strengths on show: a designer-authored .splinecode scene played by the tiny
   @splinetool/runtime; runtime object lookup + transform animation, background
   colour per chapter, Spline events via emitEvent, and swap-in scene URLs. */
(function () {
  "use strict";
  var canvas = document.getElementById("world");
  var root = document.documentElement, body = document.body;
  var K = window.TaipeiKit;
  var Loader = window.Loader || { set: function () {}, done: function () {} };
  if (!canvas || !K) return;

  var RUNTIME_URL = "https://cdn.jsdelivr.net/npm/@splinetool/runtime@2.0.259/build/runtime.js";
  var DEFAULT_SCENE = "https://prod.spline.design/6Wq1Q7YGyM-iab9i/scene.splinecode";
  var STORE_KEY = "taipei2027.splineScene";

  var started = false, ready = false, frames = 0, t0 = 0, app = null, runtime = null;
  var objects = [], bases = [], chapter = null, spin = 0.2, spinTgt = 0.2, pulse = 0, pulses = [];
  var curBg = null, tgtBg = null, sceneName = "";
  var motionOn = function () { return !root.classList.contains("no-motion"); };

  function fail(why) {
    if (why) console.info("Spline world:", why);
    root.classList.add("no-webgl");
    var badge = document.getElementById("engineBadge");
    if (badge) { badge.textContent = "Spline runtime failed to load — using CSS fallback"; badge.classList.add("is-warn"); }
    Loader.done();
  }

  function storedScene() {
    try { var u = localStorage.getItem(STORE_KEY); if (u && /^https?:\/\//.test(u)) return u; } catch (e) {}
    return DEFAULT_SCENE;
  }

  function hexString(hex) {
    return "#" + ("000000" + hex.toString(16)).slice(-6);
  }

  function start() {
    if (started || ready) return;
    if (!motionOn()) { Loader.done(); return; }
    started = true;
    Loader.set(34, "waking Taipei · Spline");
    boot(storedScene());
  }

  function freshCanvas() {
    /* the runtime owns the canvas — replace it if we need to load a second scene */
    var next = canvas.cloneNode(false);
    canvas.parentNode.replaceChild(next, canvas);
    canvas = next;
    app = null;
  }

  async function boot(url) {
    Loader.set(38, "loading Spline scene…");
    var badge = document.getElementById("engineBadge");
    if (badge) { badge.textContent = "Spline · loading scene…"; badge.classList.remove("is-warn"); }
    try {
      if (!runtime) runtime = await import(RUNTIME_URL);
      if (!app) app = new runtime.Application(canvas);
      if (ready) freshCanvas(), app = new runtime.Application(canvas);
      await app.load(url);
      sceneName = url.split("/").slice(-2).join("/");
      collect();
      applyBackground(K.WAYPOINTS.hero.bot, true);
      wireControls();
      ready = true;
      started = true;
      t0 = performance.now();
      requestAnimationFrame(loop);
      Loader.set(88, "first light · Spline");
      if (!chapter) K.probe(onChapter);
      else onChapter(chapter);
      K.waitKeyAssets(function () {
        Loader.set(97, "first light…");
        setTimeout(function () { body.classList.add("world-on"); Loader.done(); }, 320);
      });
      if (badge) {
        badge.textContent = "Spline runtime 2.0.259 · " + objects.length + " scene objects · " + sceneName;
        badge.classList.add("is-ok");
      }
    } catch (e) {
      fail(e && e.message ? e.message : String(e));
    }
  }

  function collect() {
    objects = [];
    bases = [];
    var seen = {};
    var list = [];
    try { list = app.getAllObjects() || []; } catch (e) { list = []; }
    list.forEach(function (o) {
      if (!o || !o.name) return;
      objects.push(o);
      var b = { rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1, px: 0, py: 0, pz: 0, ok: false };
      try {
        if (o.rotation) { b.rx = o.rotation.x || 0; b.ry = o.rotation.y || 0; b.rz = o.rotation.z || 0; }
        if (o.scale) { b.sx = o.scale.x || 1; b.sy = o.scale.y || 1; b.sz = o.scale.z || 1; }
        if (o.position) { b.px = o.position.x || 0; b.py = o.position.y || 0; b.pz = o.position.z || 0; }
        b.ok = true;
      } catch (e) {}
      bases.push(b);
      seen[o.name] = objects.length - 1;
    });
    window.__splineObjectCount = objects.length;
    pulses = [];
  }

  function byName(name) {
    try { return app.findObjectByName(name); } catch (e) { return null; }
  }

  function applyBackground(hex, immediate) {
    tgtBg = hexString(hex);
    if (immediate) curBg = tgtBg;
  }

  function onChapter(info) {
    chapter = info;
    applyBackground(info.wp.bot, false);
    spinTgt = info.ch === "day" ? 0.22 + info.day * 0.09 : 0.2;
  }

  /* ── per-frame: animate the Spline objects from the runtime API ── */
  function loop() {
    requestAnimationFrame(loop);
    if (!ready || document.hidden || !motionOn()) return;
    var now = performance.now();
    var t = (now - t0) / 1000;

    spin += (spinTgt - spin) * 0.04;
    for (var i = 0; i < objects.length; i++) {
      var o = objects[i], b = bases[i];
      if (!b.ok) continue;
      var n = (o.name || "").toLowerCase();
      var speed = n.indexOf("cylinder") === 0 ? spin : spin * 0.6;
      try {
        if (o.rotation) {
          o.rotation.y = b.ry + t * speed * (i % 2 ? 1 : -1);
          o.rotation.x = b.rx + Math.sin(t * 0.4 + i) * 0.08;
        }
        if (o.position) {
          o.position.y = b.py + Math.sin(t * 0.7 + i * 1.3) * (n.indexOf("cylinder") === 0 ? 0.09 : 0.04);
        }
      } catch (e) { /* property not writable on this object */ }
    }

    /* click pulse: squash & stretch the cube if it exists */
    if (pulse > 0) {
      pulse = Math.max(0, pulse - 0.03);
      var cube = byName("Cube");
      if (cube && cube.scale) {
        var s = 1 + Math.sin((1 - pulse) * Math.PI) * 0.35;
        var idx = objects.indexOf(cube);
        var sb = idx >= 0 ? bases[idx] : { sx: 1, sy: 1, sz: 1 };
        try { cube.scale.x = sb.sx * s; cube.scale.y = sb.sy * s; cube.scale.z = sb.sz * s; } catch (e) {}
      }
    }

    /* background colour lerp */
    if (curBg && tgtBg && app) {
      var c0 = parseHex(curBg), c1 = parseHex(tgtBg);
      var k = 0.05;
      var r = c0[0] + (c1[0] - c0[0]) * k, g = c0[1] + (c1[1] - c0[1]) * k, bl = c0[2] + (c1[2] - c0[2]) * k;
      curBg = "#" + [r, g, bl].map(function (v) { return ("0" + Math.round(v).toString(16)).slice(-2); }).join("");
      try { app.setBackgroundColor(curBg); } catch (e1) { /* runtime expects a CSS colour string */ }
    }

    frames++;
  }

  function parseHex(h) {
    var s = h.replace("#", "");
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  }

  /* ── page controls: scene URL + Spline event ─────────────── */
  function wireControls() {
    var form = document.getElementById("splineForm");
    var input = document.getElementById("splineUrl");
    var loadBtn = document.getElementById("splineLoad");
    var pulseBtn = document.getElementById("splinePulse");
    if (form && !form.dataset.wired) {
      form.dataset.wired = "1";
      form.addEventListener("submit", function (e) { e.preventDefault(); });
    }
    if (input && !input.dataset.wired) {
      input.dataset.wired = "1";
      input.placeholder = DEFAULT_SCENE;
      input.value = storedScene() === DEFAULT_SCENE ? "" : storedScene();
    }
    if (loadBtn && !loadBtn.dataset.wired) {
      loadBtn.dataset.wired = "1";
      loadBtn.addEventListener("click", function () {
        var v = (input && input.value || "").trim();
        if (!/^https?:\/\//.test(v)) {
          var badge = document.getElementById("engineBadge");
          if (badge) { badge.textContent = "Paste a full https:// scene URL first"; badge.classList.add("is-warn"); }
          return;
        }
        try { localStorage.setItem(STORE_KEY, v); } catch (e) {}
        ready = false;
        boot(v);
      });
    }
    if (pulseBtn && !pulseBtn.dataset.wired) {
      pulseBtn.dataset.wired = "1";
      pulseBtn.addEventListener("click", function () {
        pulse = 1;
        try { if (app && app.emitEvent) app.emitEvent("mouseDown", "Cube"); } catch (e) {}
      });
    }
  }

  window.__taipeiWorld = {
    start: start,
    stats: function () {
      return { ready: ready, frames: frames, webgl: !root.classList.contains("no-webgl"), motion: motionOn(), chapter: chapter && chapter.key, activeDay: chapter ? chapter.day : -1, hook: !!app, objects: objects.length, scene: sceneName };
    }
  };
  start();
})();
