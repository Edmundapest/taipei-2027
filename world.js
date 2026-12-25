/* Taipei 2027 — the whole page lives in a three.js world.
   A procedural night Taipei (Taipei 101, city grid, river, hills, sky lanterns,
   rain, day beacons, steamer baskets, a flying train and a 3D budget chart)
   reacts to scrolling, pointer movement and the budget tier buttons.
   Falls back to CSS background + rain if WebGL or the CDN is unavailable. */
(function () {
  "use strict";

  var THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
  var canvas = document.getElementById("world");
  var root = document.documentElement;
  var body = document.body;
  if (!canvas) return;

  var motionOn = function () { return !root.classList.contains("no-motion"); };
  var Loader = window.Loader || { set: function () {}, done: function () {} };
  var started = false, ready = false, raf = 0, frames = 0, THREE = null;
  var renderer, scene, camera, fog, clock = { last: 0, t: 0 };
  var W = 1, H = 1, isSmall = false;

  var beacons = [], hitTargets = [], BEACON_POS = [];
  var skyUni, gUni, rainUni, riverUni, lanternUni, dustUni;
  var bigLanterns = [], steamers = [], steamPoints, steamGeo, trainMesh, trainCurve;
  var bars = [], barsGroup;
  var curPos = null, curLook = null, tgtPos = null, tgtLook = null;
  var moods = { top: null, bot: null, fog: null, glow: null, rain: 0.4, density: 0.0045 };
  var tgt = { top: null, bot: null, fog: null, glow: null, rain: 0.4, density: 0.0045 };
  var activeDay = -1;
  var pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  var orbit = { yaw: 0, pitch: 0, tyaw: 0, tpitch: 0, dragging: false, lx: 0, ly: 0, moved: 0 };
  var raycaster, ndc, hovered = -1, lastChapterKey = "";
  var barsTarget = [8, 6, 5, 4, 3, 2, 1, 1];
  var framing = { x: 0.42, y: 0 };
  var chapterEls = [], chapterLabelEl = null;

  /* ── waypoints ─────────────────────────────────────────────── */

  var WAYPOINTS = {
    hero:     { pos: [-6, 30, 104], look: [0, 40, 0],   top: 0x040A08, bot: 0x0E2A24, fog: 0x07120F, rain: 0.5,  glow: 0xE3BC4B, density: 0.0042 },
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

  function dayWaypoint(i) {
    var b = BEACON_POS[i] || [0, 34, 42];
    var ang = -0.95 + i * (1.9 / 8);
    var r = 84;
    var y = 30 + (i % 3) * 7;
    return {
      pos: [Math.sin(ang) * r, y, Math.cos(ang) * r],
      look: [b.x, b.y + 1, b.z],
      top: 0x040A08, bot: DAY_BOT[i], fog: 0x07120F,
      rain: DAY_RAIN[i], glow: i === 6 ? 0xFFB347 : 0xE3BC4B, density: 0.0042
    };
  }

  /* ── boot ──────────────────────────────────────────────────── */

  function webglSupported() {
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
    } catch (e) { return false; }
  }

  function fallback() {
    root.classList.add("no-webgl");
    body.classList.add("is-loaded");
    Loader.done();
  }

  function start() {
    if (started || ready) return;
    if (!motionOn()) { body.classList.add("is-loaded"); Loader.done(); return; }
    if (!webglSupported()) { fallback(); return; }
    started = true;
    Loader.set(34, "waking Taipei…");
    import(THREE_URL).then(function (mod) {
      THREE = mod;
      try { init(); } catch (err) {
        started = false;
        console.info("three.js world failed:", err && err.message);
        fallback();
      }
    }).catch(function (err) {
      started = false;
      console.info("three.js could not be loaded — using CSS fallback:", err && err.message);
      fallback();
    });
  }

  /* ── helpers ───────────────────────────────────────────────── */

  function rand(a, b) { return a + Math.random() * (b - a); }

  function glowTexture(rgb) {
    var c = document.createElement("canvas");
    c.width = c.height = 128;
    var x = c.getContext("2d");
    var g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(" + rgb + ",1)");
    g.addColorStop(0.35, "rgba(" + rgb + ",.55)");
    g.addColorStop(1, "rgba(" + rgb + ",0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function labelTexture(num, sub, color) {
    var c = document.createElement("canvas");
    c.width = 256; c.height = 128;
    var x = c.getContext("2d");
    x.clearRect(0, 0, 256, 128);
    x.textAlign = "center";
    x.shadowColor = color;
    x.shadowBlur = 18;
    x.fillStyle = color;
    x.font = "bold 82px Georgia, 'Noto Serif TC', serif";
    x.fillText(num, 128, 76);
    x.shadowBlur = 8;
    x.font = "600 22px Georgia, serif";
    x.fillText(sub, 128, 112);
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function cityTexture(seed) {
    var c = document.createElement("canvas");
    c.width = 64; c.height = 128;
    var x = c.getContext("2d");
    x.fillStyle = "#0A1613";
    x.fillRect(0, 0, 64, 128);
    /* iron-window grille: diagonal lattice */
    x.strokeStyle = "rgba(120,170,150,.16)";
    x.lineWidth = 1;
    for (var g = -128; g < 128; g += 12) {
      x.beginPath(); x.moveTo(g, 0); x.lineTo(g + 128, 128); x.stroke();
      x.beginPath(); x.moveTo(g + 128, 0); x.lineTo(g, 128); x.stroke();
    }
    /* lit windows */
    var rnd = (function (s) { return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; })(seed || 7);
    for (var row = 0; row < 16; row++) {
      for (var col = 0; col < 6; col++) {
        if (rnd() < 0.42) continue;
        var warm = rnd();
        x.fillStyle = warm < 0.25 ? "rgba(227,188,75,.85)" : warm < 0.45 ? "rgba(198,71,43,.8)" : "rgba(150,200,180,.55)";
        x.fillRect(5 + col * 10, 6 + row * 7.6, 6, 4.4);
      }
    }
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  /* ── build world ───────────────────────────────────────────── */

  function init() {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setClearColor(0x050908, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));

    scene = new THREE.Scene();
    fog = new THREE.FogExp2(0x07120F, 0.0042);
    scene.fog = fog;

    camera = new THREE.PerspectiveCamera(55, 1, 0.1, 1500);
    isSmall = window.innerWidth < 760;

    buildSky();
    buildGround();
    Loader.set(52, "building the tower…");
    buildTower();
    buildHills();
    buildRiver();
    buildCity();
    Loader.set(68, "hanging the lanterns…");
    buildLanterns();
    buildRain();
    buildBeacons();
    Loader.set(82, "steaming the dumplings…");
    buildSteamers();
    buildTrain();
    buildBars();
    buildDust();

    raycaster = new THREE.Raycaster();
    ndc = new THREE.Vector2();

    /* initial camera */
    var w0 = WAYPOINTS.hero;
    curPos = new THREE.Vector3().fromArray(w0.pos);
    curLook = new THREE.Vector3().fromArray(w0.look);
    tgtPos = curPos.clone();
    tgtLook = curLook.clone();
    moods.top = new THREE.Color(w0.top); moods.bot = new THREE.Color(w0.bot);
    moods.fog = new THREE.Color(w0.fog); moods.glow = new THREE.Color(w0.glow);
    moods.rain = w0.rain; moods.density = w0.density;
    tgt.top = moods.top.clone(); tgt.bot = moods.bot.clone(); tgt.fog = moods.fog.clone(); tgt.glow = moods.glow.clone();
    rainUni.uRain.value = w0.rain;
    fog.color.copy(moods.fog); fog.density = w0.density;

    resize();
    window.addEventListener("resize", resize);
    bindInput();
    readTier(window.__lastTier);
    window.addEventListener("taipei:tier", function (e) { readTier(e.detail); });

    var firstChapter = document.querySelector('[data-chapter]');
    if (firstChapter) setChapter(firstChapter);

    ready = true;
    clock.last = performance.now();
    raf = requestAnimationFrame(frame);
    canvas.addEventListener("webglcontextlost", function (e) {
      e.preventDefault();
      ready = false; started = false;
      cancelAnimationFrame(raf);
      body.classList.remove("world-on");
      fallback();
    });

    /* finish the loader once the first frame and the key images are in */
    var keyImgs = Array.prototype.slice.call(document.querySelectorAll(".hero ~ nav ~ main img, .strip img")).slice(0, 4);
    var waits = [Promise.resolve()];
    if (document.fonts && document.fonts.ready) waits.push(document.fonts.ready);
    keyImgs.forEach(function (img) {
      waits.push(new Promise(function (res) {
        if (img.complete) return res();
        img.addEventListener("load", res, { once: true });
        img.addEventListener("error", res, { once: true });
      }));
    });
    Promise.race([Promise.all(waits), new Promise(function (r) { setTimeout(r, 3500); })]).then(function () {
      Loader.set(97, "first light…");
      setTimeout(function () {
        body.classList.add("is-loaded");
        body.classList.add("world-on");
        Loader.done();
      }, 320);
    });
  }

  function buildSky() {
    skyUni = {
      uTop: { value: new THREE.Color(0x040A08) },
      uBottom: { value: new THREE.Color(0x0E2A24) },
      uGlow: { value: new THREE.Color(0xE3BC4B) },
      uTime: { value: 0 }
    };
    var sky = new THREE.Mesh(
      new THREE.SphereGeometry(700, 32, 20),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyUni,
        vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: [
          "uniform vec3 uTop; uniform vec3 uBottom; uniform vec3 uGlow; uniform float uTime; varying vec3 vP;",
          "float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }",
          "void main(){",
          "  vec3 d = normalize(vP);",
          "  float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);",
          "  vec3 col = mix(uBottom, uTop, pow(h, 0.72));",
          "  float horizon = smoothstep(0.55, 0.0, abs(d.y - 0.02));",
          "  col += uGlow * horizon * 0.16;",
          "  float cell = hash(floor(d * 420.0));",
          "  float star = step(0.9968, cell) * smoothstep(0.02, 0.45, d.y);",
          "  float tw = 0.55 + 0.45 * sin(uTime * 1.6 + cell * 60.0);",
          "  col += vec3(0.82, 0.9, 0.84) * star * tw;",
          "  gl_FragColor = vec4(col, 1.0);",
          "}"
        ].join("\n")
      })
    );
    scene.add(sky);
  }

  function buildGround() {
    gUni = {
      uTime: { value: 0 },
      uBase: { value: new THREE.Color(0x07120F) },
      uLine: { value: new THREE.Color(0x2E6B55) },
      uGlow: { value: new THREE.Color(0xE3BC4B) }
    };
    var ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1400, 1400, 1, 1),
      new THREE.ShaderMaterial({
        uniforms: gUni, fog: false,
        vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
        fragmentShader: [
          "uniform float uTime; uniform vec3 uBase; uniform vec3 uLine; uniform vec3 uGlow; varying vec3 vW;",
          "void main(){",
          "  vec2 p = vW.xz; float r = length(p);",
          "  vec3 col = uBase;",
          "  vec2 g1 = abs(fract(p / 14.0) - 0.5);",
          "  float road = smoothstep(0.475, 0.5, max(g1.x, g1.y));",
          "  vec2 g2 = abs(fract(p / 70.0) - 0.5);",
          "  float road2 = smoothstep(0.48, 0.5, max(g2.x, g2.y));",
          "  float fade = smoothstep(360.0, 30.0, r);",
          "  col += uLine * (road * 0.20 + road2 * 0.5) * fade;",
          "  col += uGlow * 0.10 * smoothstep(130.0, 6.0, r) * (0.65 + 0.35 * sin(uTime * 0.6 + r * 0.05));",
          "  float pulse = smoothstep(0.5, 0.0, abs(fract(p.x / 14.0 + uTime * 0.05) - 0.5));",
          "  col += uGlow * 0.06 * pulse * road * smoothstep(180.0, 20.0, r);",
          "  col = mix(col, vec3(0.02, 0.04, 0.034), smoothstep(200.0, 420.0, r));",
          "  gl_FragColor = vec4(col, 1.0);",
          "}"
        ].join("\n")
      })
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);
  }

  function buildTower() {
    var g = new THREE.Group();
    var bodyMat = new THREE.MeshBasicMaterial({ color: 0x123028 });
    var bandMat = new THREE.MeshBasicMaterial({ color: 0xE3BC4B, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    var glowMat = new THREE.MeshBasicMaterial({ color: 0x8FE0C4, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });

    var base = new THREE.Mesh(new THREE.BoxGeometry(17, 10, 17), bodyMat); base.position.y = 5; g.add(base);
    var base2 = new THREE.Mesh(new THREE.BoxGeometry(13, 3, 13), bodyMat); base2.position.y = 11.5; g.add(base2);
    var y = 13.5;
    for (var i = 0; i < 8; i++) {
      var h = 5.0;
      var seg = new THREE.Mesh(new THREE.BoxGeometry(9.6, h, 9.6), bodyMat);
      seg.position.y = y + h / 2; g.add(seg);
      var cap = new THREE.Mesh(new THREE.CylinderGeometry(8.4, 6.9, 1.7, 4, 1), bodyMat);
      cap.rotation.y = Math.PI / 4; cap.position.y = y + h + 0.85; g.add(cap);
      var band = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.16, 10.2), bandMat);
      band.position.y = y + 0.35; g.add(band);
      var band2 = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.12, 7.4), glowMat);
      band2.position.y = y + h + 1.75; g.add(band2);
      y += h + 1.7;
    }
    var spire = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.9, 17, 8), bodyMat);
    spire.position.y = y + 8.5; g.add(spire);
    var tip = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 10), bandMat);
    tip.position.y = y + 17.2; g.add(tip);
    var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("227,188,75"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.75 }));
    halo.scale.set(26, 26, 1); halo.position.y = y + 17.5; g.add(halo);

    /* crown lights around the base */
    for (var c = 0; c < 4; c++) {
      var a = c * Math.PI / 2 + Math.PI / 4;
      var l = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8), glowMat);
      l.position.set(Math.cos(a) * 8.6, 12.2, Math.sin(a) * 8.6);
      g.add(l);
    }
    scene.add(g);
  }

  function buildHills() {
    var mat = new THREE.MeshBasicMaterial({ color: 0x0A1A15 });
    var mat2 = new THREE.MeshBasicMaterial({ color: 0x0C231C });
    [[-150, 0, -110, 70, 34, mat], [160, 0, -90, 80, 40, mat2], [-90, 0, 170, 60, 26, mat2], [190, 0, 120, 76, 30, mat], [20, 0, -210, 110, 46, mat]].forEach(function (h) {
      var m = new THREE.Mesh(new THREE.ConeGeometry(h[3], h[4], 7, 1), h[5]);
      m.position.set(h[0], h[4] / 2 - 1, h[2]);
      m.rotation.y = Math.random() * 3;
      scene.add(m);
    });
  }

  function buildRiver() {
    riverUni = {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(0x061512) },
      uShine: { value: new THREE.Color(0x2E6B55) },
      uGlow: { value: new THREE.Color(0xE3BC4B) }
    };
    var river = new THREE.Mesh(
      new THREE.PlaneGeometry(70, 700, 1, 1),
      new THREE.ShaderMaterial({
        uniforms: riverUni, fog: false, transparent: true,
        vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
        fragmentShader: [
          "uniform float uTime; uniform vec3 uDeep; uniform vec3 uShine; uniform vec3 uGlow; varying vec3 vW;",
          "void main(){",
          "  float w1 = sin(vW.z * 0.14 + uTime * 1.1) * 0.5 + sin(vW.z * 0.05 - uTime * 0.7) * 0.5;",
          "  float w2 = sin(vW.x * 0.22 + vW.z * 0.11 + uTime * 1.7);",
          "  float shimmer = smoothstep(0.55, 1.0, w1 * 0.6 + w2 * 0.4 + 0.4);",
          "  vec3 col = mix(uDeep, uShine, 0.35 + 0.35 * w1);",
          "  col += uGlow * shimmer * 0.35;",
          "  float edge = smoothstep(35.0, 26.0, abs(vW.x + 96.0));",
          "  gl_FragColor = vec4(col, 0.9 * edge + 0.05);",
          "}"
        ].join("\n")
      })
    );
    river.rotation.x = -Math.PI / 2;
    river.position.set(-96, 0.08, 0);
    scene.add(river);
  }

  function buildCity() {
    var texA = cityTexture(11), texB = cityTexture(29);
    var matLitA = new THREE.MeshBasicMaterial({ map: texA });
    var matLitB = new THREE.MeshBasicMaterial({ map: texB });
    var matDark = new THREE.MeshBasicMaterial({ color: 0x0B1A16 });
    var matDark2 = new THREE.MeshBasicMaterial({ color: 0x0E211C });
    var geo = new THREE.BoxGeometry(1, 1, 1);
    var count = isSmall ? 42 : 86;
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var r = 20 + Math.pow(Math.random(), 0.7) * 150;
      var x = Math.cos(ang) * r, z = Math.sin(ang) * r;
      if (x < -58 && x > -134) continue; /* keep the river clear */
      if (r < 22) continue;
      var w = rand(3, 7), d = rand(3, 7), h = rand(4, 15) * (1 + (r > 90 ? 0.6 : 0));
      var lit = Math.random() < 0.45;
      var m = new THREE.Mesh(geo, lit ? (Math.random() < 0.5 ? matLitA : matLitB) : (Math.random() < 0.5 ? matDark : matDark2));
      m.position.set(x, h / 2, z);
      m.scale.set(w, h, d);
      m.rotation.y = Math.round(Math.random() * 3) * Math.PI / 2;
      scene.add(m);
    }
  }

  function buildLanterns() {
    /* rising sky lanterns — points */
    var N = isSmall ? 60 : 130;
    var pos = new Float32Array(N * 3);
    var par = new Float32Array(N * 4);
    for (var i = 0; i < N; i++) {
      var ang = Math.random() * Math.PI * 2;
      var r = 10 + Math.random() * 130;
      pos[i * 3] = Math.cos(ang) * r;
      pos[i * 3 + 1] = Math.random() * 90;
      pos[i * 3 + 2] = Math.sin(ang) * r;
      par[i * 4] = 0.5 + Math.random() * 1.1;
      par[i * 4 + 1] = 0.2 + Math.random() * 0.8;
      par[i * 4 + 2] = 20 + Math.random() * 46;
      par[i * 4 + 3] = Math.random();
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aParam", new THREE.BufferAttribute(par, 4));
    lanternUni = { uTime: { value: 0 }, uPixelRatio: { value: renderer.getPixelRatio() } };
    var mat = new THREE.ShaderMaterial({
      uniforms: lanternUni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: [
        "uniform float uTime; uniform float uPixelRatio;",
        "attribute vec4 aParam; varying float vFade; varying float vHue;",
        "void main(){",
        "  vec3 p = position;",
        "  float y = mod(p.y + uTime * aParam.x * 2.6, 92.0) + 3.0;",
        "  p.y = y;",
        "  p.x += sin(uTime * 0.25 + p.z * 0.05 + aParam.w * 6.0) * aParam.y;",
        "  p.z += cos(uTime * 0.21 + p.x * 0.05 + aParam.w * 4.0) * aParam.y * 0.7;",
        "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
        "  gl_Position = projectionMatrix * mv;",
        "  vFade = smoothstep(0.0, 8.0, y) * (1.0 - smoothstep(74.0, 92.0, y));",
        "  vHue = aParam.w;",
        "  gl_PointSize = aParam.z * uPixelRatio * (30.0 / max(6.0, -mv.z));",
        "}"
      ].join("\n"),
      fragmentShader: [
        "varying float vFade; varying float vHue;",
        "void main(){",
        "  vec2 c = gl_PointCoord - 0.5; float d = length(c);",
        "  float core = smoothstep(0.09, 0.0, d);",
        "  float glow = smoothstep(0.5, 0.0, d);",
        "  vec3 warm = mix(vec3(0.776, 0.278, 0.169), vec3(0.890, 0.737, 0.294), vHue);",
        "  vec3 col = warm * glow * 0.75 + vec3(1.0, 0.86, 0.6) * core * 0.95;",
        "  gl_FragColor = vec4(col, (glow * 0.55 + core * 0.85) * vFade);",
        "}"
      ].join("\n")
    });
    scene.add(new THREE.Points(geo, mat));

    /* a few big 3D lanterns drifting through the scene */
    var lanternGeo = new THREE.CylinderGeometry(0.85, 0.65, 1.5, 8, 1, true);
    var lanternGeo2 = new THREE.CylinderGeometry(0.65, 0.85, 0.35, 8, 1, true);
    for (var j = 0; j < 9; j++) {
      var grp = new THREE.Group();
      var hue = Math.random();
      var col = new THREE.Color().setHSL(0.06 + hue * 0.07, 0.85, 0.55);
      var body = new THREE.Mesh(lanternGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
      var rim = new THREE.Mesh(lanternGeo2, new THREE.MeshBasicMaterial({ color: 0xE3BC4B, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
      rim.position.y = 0.9;
      var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("227,150,80"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 }));
      halo.scale.set(8, 8, 1);
      grp.add(body, rim, halo);
      grp.position.set(rand(-70, 70), rand(8, 70), rand(-70, 70));
      grp.userData = { speed: rand(0.35, 0.9), phase: Math.random() * 6, x0: grp.position.x, z0: grp.position.z };
      scene.add(grp);
      bigLanterns.push(grp);
    }
  }

  function buildRain() {
    var D = isSmall ? 420 : 900;
    var pos = new Float32Array(D * 2 * 3);
    var end = new Float32Array(D * 2);
    var spd = new Float32Array(D * 2);
    for (var d = 0; d < D; d++) {
      var bx = rand(-90, 90), by = Math.random() * 120, bz = rand(-90, 90), sp = rand(28, 54);
      for (var v = 0; v < 2; v++) {
        var idx = d * 2 + v;
        pos[idx * 3] = bx; pos[idx * 3 + 1] = by; pos[idx * 3 + 2] = bz;
        end[idx] = v; spd[idx] = sp;
      }
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aEnd", new THREE.BufferAttribute(end, 1));
    geo.setAttribute("aSpeed", new THREE.BufferAttribute(spd, 1));
    rainUni = { uTime: { value: 0 }, uRain: { value: 0.4 }, uCam: { value: new THREE.Vector3() } };
    var mat = new THREE.ShaderMaterial({
      uniforms: rainUni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: [
        "uniform float uTime; uniform float uRain; uniform vec3 uCam;",
        "attribute float aEnd; attribute float aSpeed; varying float vA;",
        "void main(){",
        "  vec3 p = position;",
        "  float fall = mod(p.y - uTime * aSpeed, 120.0) - 14.0;",
        "  p.x += fall * -0.16;",
        "  p.z += fall * -0.07;",
        "  p.y = fall;",
        "  p.y += aEnd * 2.4 * (aSpeed / 40.0);",
        "  p.x += aEnd * 0.55 * (aSpeed / 40.0);",
        "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
        "  gl_Position = projectionMatrix * mv;",
        "  float dist = length(p - uCam);",
        "  vA = uRain * (0.06 + 0.10 * fract(aSpeed * 3.7)) * smoothstep(150.0, 30.0, dist);",
        "}"
      ].join("\n"),
      fragmentShader: "varying float vA; void main(){ gl_FragColor = vec4(0.78, 0.87, 0.84, vA); }"
    });
    scene.add(new THREE.LineSegments(geo, mat));
  }

  function buildBeacons() {
    var names = ["27", "28", "29", "30", "31", "01", "02", "03", "04"];
    var subs = ["SAT · LAND", "SUN · TEMPLES", "MON · COAST", "TUE · LILIES", "WED · SUNSET", "THU · 101", "FRI · ANNIV", "SAT · RIVER", "SUN · HOME"];
    for (var i = 0; i < 9; i++) {
      var ang = -1.15 + i * (2.3 / 8);
      var radius = 42;
      var y = 30 + Math.sin(i * 1.35) * 8 + (i === 6 ? 5 : 0);
      var p = new THREE.Vector3(Math.sin(ang) * radius, y, Math.cos(ang) * radius);
      BEACON_POS.push(p);
      var gold = i !== 6;
      var col = i === 6 ? 0xC6472B : 0xE3BC4B;
      var grp = new THREE.Group();
      grp.position.copy(p);

      var core = new THREE.Mesh(
        new THREE.SphereGeometry(i === 6 ? 1.7 : 1.25, 14, 12),
        new THREE.MeshBasicMaterial({ color: col, fog: false, transparent: true, opacity: 0.95 })
      );
      var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(i === 6 ? "255,120,80" : "227,188,75"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
      halo.scale.set(i === 6 ? 16 : 12, i === 6 ? 16 : 12, 1);
      var ring = new THREE.Mesh(
        new THREE.TorusGeometry(i === 6 ? 2.9 : 2.2, 0.07, 6, 48),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
      );
      ring.rotation.x = Math.PI / 2;
      var lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(names[i], subs[i], i === 6 ? "#FFB08A" : gold ? "#F3D68A" : "#F3D68A"), transparent: true, depthWrite: false, fog: false }));
      lab.scale.set(10, 5, 1);
      lab.position.y = 6;

      var hit = new THREE.Mesh(new THREE.SphereGeometry(4.6, 8, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.001, depthWrite: false, fog: false }));
      hit.userData.day = i;

      grp.add(core, halo, ring, lab, hit);
      scene.add(grp);
      beacons.push({ grp: grp, core: core, halo: halo, ring: ring, lab: lab, base: p.clone(), i: i, hover: 0 });
      hitTargets.push(hit);
    }
  }

  function buildSteamers() {
    var bamboo = (function () {
      var c = document.createElement("canvas");
      c.width = 64; c.height = 64;
      var x = c.getContext("2d");
      x.fillStyle = "#6B4A22"; x.fillRect(0, 0, 64, 64);
      x.strokeStyle = "rgba(240,210,140,.45)"; x.lineWidth = 2;
      for (var i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 8, 0); x.lineTo(i * 8, 64); x.stroke(); }
      x.strokeStyle = "rgba(20,10,4,.6)"; x.lineWidth = 4;
      x.beginPath(); x.moveTo(0, 6); x.lineTo(64, 6); x.stroke();
      x.beginPath(); x.moveTo(0, 58); x.lineTo(64, 58); x.stroke();
      var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    var lidMat = new THREE.MeshBasicMaterial({ map: bamboo, side: THREE.DoubleSide });
    for (var i = 0; i < 3; i++) {
      var g = new THREE.Group();
      var body = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.0, 1.5, 24, 1, true), lidMat);
      var top = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 1.1, 24, 1, true), lidMat);
      top.position.y = 1.3;
      var knob = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshBasicMaterial({ color: 0xE3BC4B, fog: false }));
      knob.position.y = 2.0;
      var glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("255,180,90"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.4 }));
      glow.scale.set(12, 12, 1);
      g.add(body, top, knob, glow);
      g.position.set(27 + (i - 1) * 7.5, 9 + i * 1.6, 26 + (i % 2) * 4);
      g.userData = { phase: i * 2.1, y0: g.position.y };
      scene.add(g);
      steamers.push(g);
    }
    /* steam particles */
    var N = 90;
    var sp = new Float32Array(N * 3);
    for (var s = 0; s < N; s++) {
      sp[s * 3] = 27 + (Math.random() - 0.5) * 20;
      sp[s * 3 + 1] = 11 + Math.random() * 12;
      sp[s * 3 + 2] = 27 + (Math.random() - 0.5) * 10;
    }
    steamGeo = new THREE.BufferGeometry();
    steamGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    steamPoints = new THREE.Points(steamGeo, new THREE.PointsMaterial({
      map: glowTexture("230,240,235"), size: 5, transparent: true, opacity: 0.22,
      depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false
    }));
    scene.add(steamPoints);
  }

  function buildTrain() {
    trainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-74, 15, -46), new THREE.Vector3(-42, 17, -14), new THREE.Vector3(-4, 16, -44),
      new THREE.Vector3(38, 15, -24), new THREE.Vector3(74, 17, 10), new THREE.Vector3(34, 15, 44),
      new THREE.Vector3(-28, 15, 34)
    ], true, "catmullrom", 0.5);
    var rail = new THREE.Mesh(
      new THREE.TubeGeometry(trainCurve, 160, 0.22, 5, true),
      new THREE.MeshBasicMaterial({ color: 0x1C5C4A, transparent: true, opacity: 0.85 })
    );
    scene.add(rail);
    trainMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.62, 3.4, 4, 8),
      new THREE.MeshBasicMaterial({ color: 0xD8F5E6, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
    );
    trainMesh.rotation.z = Math.PI / 2;
    var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("120,240,200"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 }));
    halo.scale.set(9, 9, 1);
    trainMesh.add(halo);
    scene.add(trainMesh);
  }

  function buildBars() {
    barsGroup = new THREE.Group();
    barsGroup.position.set(-32, 20, 26);
    var baseMat = new THREE.MeshBasicMaterial({ color: 0x143028, transparent: true, opacity: 0.85, fog: false });
    var pad = new THREE.Mesh(new THREE.CylinderGeometry(9, 9.4, 0.5, 32), baseMat);
    pad.position.y = -0.35;
    var ring = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.09, 6, 64), new THREE.MeshBasicMaterial({ color: 0xE3BC4B, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    ring.rotation.x = Math.PI / 2;
    barsGroup.add(pad, ring);

    var labels = ["STAY", "FOOD", "DINNER", "SIGHTS", "SPRING", "TRANSPORT", "ESIM", "GIFTS"];
    var geo = new THREE.BoxGeometry(1.1, 1, 1.1);
    geo.translate(0, 0.5, 0);
    for (var i = 0; i < 8; i++) {
      var mat = new THREE.MeshBasicMaterial({ color: i === 2 ? 0xC6472B : i === 0 ? 0x4F8F72 : 0xE3BC4B, transparent: true, opacity: 0.92, fog: false });
      var m = new THREE.Mesh(geo, mat);
      m.position.x = (i - 3.5) * 1.9;
      m.scale.y = 1;
      barsGroup.add(m);
      bars.push(m);
      var lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTextureSmall(labels[i]), transparent: true, depthWrite: false, fog: false, opacity: 0.8 }));
      lab.scale.set(4.6, 1.1, 1);
      lab.position.set(m.position.x, -1.1, 0);
      barsGroup.add(lab);
    }
    scene.add(barsGroup);
  }

  function labelTextureSmall(text) {
    var c = document.createElement("canvas");
    c.width = 128; c.height = 32;
    var x = c.getContext("2d");
    x.clearRect(0, 0, 128, 32);
    x.textAlign = "center";
    x.fillStyle = "#DCE8DF";
    x.font = "600 17px Georgia, serif";
    x.fillText(text, 64, 22);
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function buildDust() {
    var N = isSmall ? 120 : 240;
    var pos = new Float32Array(N * 3);
    for (var i = 0; i < N; i++) {
      var a = Math.random() * Math.PI * 2, r = 8 + Math.random() * 110;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 1 + Math.random() * 16;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    dustUni = { uTime: { value: 0 } };
    var mat = new THREE.ShaderMaterial({
      uniforms: dustUni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: [
        "uniform float uTime; varying float vA;",
        "void main(){",
        "  vec3 p = position;",
        "  p.y += sin(uTime * 0.5 + p.x * 0.1) * 1.6 + mod(uTime * 0.6 + p.z, 6.0) - 3.0;",
        "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
        "  gl_Position = projectionMatrix * mv;",
        "  vA = 0.25 + 0.25 * sin(uTime * 1.1 + p.x);",
        "  gl_PointSize = 3.0;",
        "}"
      ].join("\n"),
      fragmentShader: "varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); gl_FragColor = vec4(0.95, 0.8, 0.5, smoothstep(0.5, 0.0, d) * vA); }"
    });
    scene.add(new THREE.Points(geo, mat));
  }

  /* ── tier bars ─────────────────────────────────────────────── */

  function readTier(detail) {
    if (!detail || !detail.items) return;
    var keys = ["stay", "food", "dinner", "sights", "extras", "transport", "esim", "gifts"];
    var max = 0;
    keys.forEach(function (k) { max = Math.max(max, (detail.items[k] && detail.items[k].nt) || 0); });
    if (!max) return;
    barsTarget = keys.map(function (k) {
      var v = (detail.items[k] && detail.items[k].nt) || 0;
      return 1 + (v / max) * 13;
    });
  }

  /* ── input ─────────────────────────────────────────────────── */

  function bindInput() {
    window.addEventListener("pointermove", function (e) {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
      if (orbit.dragging) {
        orbit.tyaw = Math.max(-0.55, Math.min(0.55, orbit.tyaw + (e.clientX - orbit.lx) * 0.0035));
        orbit.tpitch = Math.max(-0.3, Math.min(0.35, orbit.tpitch + (e.clientY - orbit.ly) * 0.0025));
        orbit.moved += Math.abs(e.clientX - orbit.lx) + Math.abs(e.clientY - orbit.ly);
        orbit.lx = e.clientX; orbit.ly = e.clientY;
      } else {
        if (!ndc || !raycaster || !camera) return;
        ndc.x = pointer.tx; ndc.y = -pointer.ty;
        {
          raycaster.setFromCamera(ndc, camera);
          var hits = raycaster.intersectObjects(hitTargets, false);
          hovered = hits.length ? hits[0].object.userData.day : -1;
          body.style.cursor = hovered >= 0 ? "pointer" : "";
        }
      }
    }, { passive: true });

    window.addEventListener("pointerdown", function (e) {
      if (e.target.closest && e.target.closest("a,button,input,label,summary,select,textarea,.chipbar,.strip,.tiers,.checklist,.credits,.conv,.tablewrap,[data-nodrag]")) return;
      orbit.dragging = true; orbit.moved = 0; orbit.lx = e.clientX; orbit.ly = e.clientY;
    });
    window.addEventListener("pointerup", function () { orbit.dragging = false; });
    window.addEventListener("pointercancel", function () { orbit.dragging = false; });

    window.addEventListener("click", function (e) {
      if (orbit.moved > 12) { orbit.moved = 0; return; }
      if (e.target.closest && e.target.closest("a,button,input,label,summary,select,textarea")) return;
      if (hovered >= 0) {
        var el = document.getElementById("d" + (hovered + 1));
        if (el) el.scrollIntoView({ behavior: motionOn() ? "smooth" : "auto", block: "start" });
      }
    });

    /* chapter tracking: the last [data-chapter] block whose top has passed the probe line */
    chapterEls = Array.prototype.slice.call(document.querySelectorAll("[data-chapter]"));
    chapterLabelEl = document.getElementById("chapterLabel");
    var lastCheck = 0;
    var probeChapter = function () {
      var probe = window.innerHeight * 0.42;
      var found = chapterEls[0];
      for (var i = 0; i < chapterEls.length; i++) {
        var r = chapterEls[i].getBoundingClientRect();
        if (r.top <= probe) found = chapterEls[i];
        else if (r.bottom > probe && r.top < probe) found = chapterEls[i];
      }
      if (found) setChapter(found);
    };
    window.addEventListener("scroll", function () {
      var now = performance.now();
      if (now - lastCheck < 80) return;
      lastCheck = now;
      probeChapter();
    }, { passive: true });
    window.addEventListener("resize", function () {
      chapterEls = Array.prototype.slice.call(document.querySelectorAll("[data-chapter]"));
      probeChapter();
    });
    probeChapter();
  }

  function setChapter(el) {
    var ch = el.getAttribute("data-chapter");
    var key = ch + (el.getAttribute("data-day") || "");
    if (key === lastChapterKey) return;
    lastChapterKey = key;
    var wp;
    if (ch === "day") {
      var idx = parseInt(el.getAttribute("data-day"), 10) - 1;
      activeDay = idx;
      wp = dayWaypoint(idx);
    } else {
      activeDay = -1;
      wp = WAYPOINTS[ch] || WAYPOINTS.overview;
    }
    tgtPos.set(wp.pos[0], wp.pos[1], wp.pos[2]);
    tgtLook.set(wp.look[0], wp.look[1], wp.look[2]);
    tgt.top.set(wp.top); tgt.bot.set(wp.bot); tgt.fog.set(wp.fog); tgt.glow.set(wp.glow);
    tgt.rain = wp.rain; tgt.density = wp.density;
    root.setAttribute("data-world-chapter", ch || "");
    if (chapterLabelEl) {
      var lab = "";
      if (ch === "day") {
        var h3 = el.querySelector("h3");
        lab = "Day " + el.getAttribute("data-day") + " · " + (h3 ? h3.textContent.trim() : "");
      } else {
        var h2 = el.querySelector(".sec-head h2");
        lab = h2 && h2.lastChild ? String(h2.lastChild.textContent).trim() : "";
        if (!lab) lab = el.id === "top" ? "Start · 台北" : "";
      }
      if (lab) chapterLabelEl.textContent = lab;
    }
  }

  /* ── resize ────────────────────────────────────────────────── */

  function resize() {
    if (!renderer) return;
    W = window.innerWidth; H = window.innerHeight;
    isSmall = W < 760;
    var dpr = Math.min(window.devicePixelRatio || 1, isSmall ? 1.4 : 1.6);
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    if (lanternUni) lanternUni.uPixelRatio.value = dpr;
    /* keep the 3D subject in the open space beside the reading column */
    if (W >= 1000) { framing.x = 0.42; framing.y = 0; }
    else if (W >= 720) { framing.x = 0.3; framing.y = -0.04; }
    else { framing.x = 0.0; framing.y = -0.14; }
  }

  /* ── frame loop ────────────────────────────────────────────── */

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!ready) return;
    if (document.hidden || !motionOn()) return;
    var dt = Math.max(0, Math.min(0.05, (now - clock.last) / 1000));
    clock.last = now;
    clock.t += dt;
    var t = clock.t;

    /* camera: damped follow + pointer parallax + drag orbit */
    var k = 1 - Math.exp(-dt * 2.4);
    curPos.lerp(tgtPos, k);
    curLook.lerp(tgtLook, k);
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    orbit.yaw += (orbit.tyaw - orbit.yaw) * 0.07;
    orbit.pitch += (orbit.tpitch - orbit.pitch) * 0.07;

    var px = pointer.x * 5 + orbit.yaw * 34;
    var py = -pointer.y * 3 + orbit.pitch * 18;
    camera.position.set(curPos.x + px, curPos.y + py + Math.sin(t * 0.5) * 0.35, curPos.z + Math.abs(orbit.yaw) * 6);

    /* frame the subject in the open space beside the reading column */
    var dx = curLook.x - curPos.x, dy = curLook.y - curPos.y, dz = curLook.z - curPos.z;
    var dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    var fX = dx / dist, fY = dy / dist, fZ = dz / dist;
    var rX = -fZ, rZ = fX;
    var rl = Math.sqrt(rX * rX + rZ * rZ) || 1;
    rX /= rl; rZ /= rl;
    var uX = -rZ * fY, uY = rZ * fX - rX * fZ, uZ = rX * fY;
    var halfH = Math.tan(camera.fov * Math.PI / 360) * dist;
    var halfW = halfH * camera.aspect;
    var shiftX = framing.x * halfW + pointer.x * 2.2;
    var shiftY = framing.y * halfH - pointer.y * 1.4;
    camera.lookAt(
      curLook.x - rX * shiftX + uX * shiftY,
      curLook.y - 0 * shiftX + uY * shiftY,
      curLook.z - rZ * shiftX + uZ * shiftY
    );

    /* mood lerp */
    var mk = 1 - Math.exp(-dt * 1.5);
    moods.top.lerp(tgt.top, mk); moods.bot.lerp(tgt.bot, mk);
    moods.fog.lerp(tgt.fog, mk); moods.glow.lerp(tgt.glow, mk);
    moods.rain += (tgt.rain - moods.rain) * mk; moods.density += (tgt.density - moods.density) * mk;
    skyUni.uTop.value.copy(moods.top); skyUni.uBottom.value.copy(moods.bot);
    skyUni.uGlow.value.copy(moods.glow); skyUni.uTime.value = t;
    gUni.uTime.value = t; gUni.uGlow.value.copy(moods.glow);
    riverUni.uTime.value = t; riverUni.uGlow.value.copy(moods.glow);
    riverUni.uDeep.value.copy(moods.fog);
    fog.color.copy(moods.fog); fog.density = moods.density;
    rainUni.uTime.value = t; rainUni.uRain.value = moods.rain; rainUni.uCam.value.copy(camera.position);
    lanternUni.uTime.value = t; dustUni.uTime.value = t;

    /* lanterns drift */
    for (var l = 0; l < bigLanterns.length; l++) {
      var L = bigLanterns[l], ud = L.userData;
      L.position.y += ud.speed * dt * 2.6;
      if (L.position.y > 86) L.position.y = 4;
      L.position.x = ud.x0 + Math.sin(t * 0.2 + ud.phase) * 5;
      L.position.z = ud.z0 + Math.cos(t * 0.17 + ud.phase) * 5;
      L.rotation.y += dt * 0.3;
    }

    /* beacons */
    for (var b = 0; b < beacons.length; b++) {
      var B = beacons[b];
      var isActive = (b === activeDay);
      var isHover = (b === hovered);
      B.grp.position.y = B.base.y + Math.sin(t * 0.9 + b * 1.3) * 1.1;
      B.ring.rotation.z = t * (isActive ? 1.3 : 0.4) + b;
      B.ring.scale.setScalar(isActive ? 1.25 + Math.sin(t * 3) * 0.12 : isHover ? 1.18 : 1);
      var targetScale = isHover ? 1.45 : isActive ? 1.3 + Math.sin(t * 2.4) * 0.08 : 1;
      B.s = (B.s || 1) + (targetScale - (B.s || 1)) * 0.14;
      B.core.scale.set(B.s, B.s, B.s);
      B.halo.material.opacity = isActive ? 0.95 : isHover ? 0.9 : 0.55;
    }

    /* steamers bob */
    for (var s = 0; s < steamers.length; s++) {
      var S = steamers[s];
      S.position.y = S.userData.y0 + Math.sin(t * 0.8 + S.userData.phase) * 1.3;
      S.rotation.y += dt * 0.25;
    }
    if (steamGeo) {
      var arr = steamGeo.attributes.position.array;
      for (var i = 1; i < arr.length; i += 3) {
        arr[i] += dt * 2.2;
        if (arr[i] > 24) arr[i] = 11;
        arr[i - 1] += Math.sin(t + i) * dt * 0.4;
      }
      steamGeo.attributes.position.needsUpdate = true;
    }

    /* train along the elevated loop */
    if (trainCurve && trainMesh) {
      var tt = Math.max(0, Math.min(0.995, (t * 0.016) % 1));
      var pos = trainCurve.getPointAt(tt);
      var tan = trainCurve.getTangentAt(tt);
      trainMesh.position.copy(pos);
      trainMesh.rotation.y = Math.atan2(tan.x, tan.z);
    }

    /* budget bars grow toward the current tier */
    if (barsGroup) {
      barsGroup.rotation.y = Math.sin(t * 0.25) * 0.16;
      var show = activeDay === -1;
      barsGroup.visible = true;
      for (var q = 0; q < bars.length; q++) {
        var target = barsTarget[q] || 1;
        bars[q].scale.y += (target - bars[q].scale.y) * Math.min(1, dt * 4);
      }
      void show;
    }

    renderer.render(scene, camera);
    frames++;
  }

  /* ── public API ────────────────────────────────────────────── */

  window.__taipeiWorld = {
    start: start,
    stats: function () {
      return {
        ready: ready, frames: frames, webgl: !root.classList.contains("no-webgl"),
        motion: motionOn(), chapter: lastChapterKey, activeDay: activeDay,
        hovered: hovered, bars: barsTarget.slice(0, 3), loader: window.Loader ? window.Loader.get() : null
      };
    },
    chapter: function (key) {
      var el = document.querySelector('[data-chapter="' + key + '"]');
      if (el) setChapter(el);
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
