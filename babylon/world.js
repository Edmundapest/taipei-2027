/* Taipei 2027 · Babylon.js build
   Strengths on show: first-party lights + ShadowGenerator, GlowLayer bloom,
   built-in ParticleSystem (rain, lanterns, steam), ArcRotateCamera with drag +
   inertia, DynamicTexture art, and the Inspector. */
(function () {
  "use strict";
  var canvas = document.getElementById("world");
  var root = document.documentElement, body = document.body;
  var K = window.TaipeiKit;
  var Loader = window.Loader || { set: function () {}, done: function () {} };
  if (!canvas || !K) return;

  var started = false, ready = false, frames = 0, t0 = 0, last = 0;
  var engine, scene, camera, glow, shadow, move = null, chapter = null, hovered = -1;
  var beacons = [], bars = [], barTarget = [8, 6, 5, 4, 3, 2, 1, 1], steamers = [], train = null, trainPts = null, trainT = 0;
  var lanterns = [], dustPoints = null;
  var curCol = { top: null, bot: null, fog: null, glow: null }, tgtCol = { top: null, bot: null, fog: null, glow: null };
  var curRain = 0.4, tgtRain = 0.4, curDensity = 0.0042, tgtDensity = 0.0042;
  var motionOn = function () { return !root.classList.contains("no-motion"); };
  var rand = function (a, b) { return a + Math.random() * (b - a); };

  function fail(why) {
    if (why) console.info("Babylon world:", why);
    root.classList.add("no-webgl");
    Loader.done();
  }

  function start() {
    if (started || ready) return;
    if (!motionOn()) { Loader.done(); return; }
    if (typeof BABYLON === "undefined") { fail("babylon.js not loaded"); return; }
    started = true;
    Loader.set(34, "waking Taipei · Babylon.js");
    try { init(); } catch (e) { started = false; fail(e && e.message); }
  }

  /* ── helpers ─────────────────────────────────────────────── */
  function color3(hex) { var c = BABYLON.Color3.FromHexString("#" + ("000000" + hex.toString(16)).slice(-6)); return c; }
  function color4(hex, a) { var c = BABYLON.Color4.FromHexString("#" + ("000000" + hex.toString(16)).slice(-6) + "ff"); c.a = (a === undefined ? 1 : a); return c; }
  function mat(name, diffuseHex, emissiveHex) {
    var m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = color3(diffuseHex || 0x0E211C);
    m.specularColor = new BABYLON.Color3(0.04, 0.05, 0.05);
    if (emissiveHex !== undefined) m.emissiveColor = color3(emissiveHex);
    m.backFaceCulling = false;
    return m;
  }
  function canvasTexture(draw, w, h, repeat) {
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    var t = new BABYLON.DynamicTexture("dt" + Math.random(), { width: w, height: h }, scene, true);
    t.getContext().drawImage(c, 0, 0);
    t.update();
    if (repeat) {
      t.uScale = repeat; t.vScale = repeat;
      t.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE;
      t.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
    }
    return t;
  }
  function glowSpriteData(rgb) {
    var c = document.createElement("canvas"); c.width = c.height = 64;
    var x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(" + rgb + ",1)");
    g.addColorStop(0.4, "rgba(" + rgb + ",.5)");
    g.addColorStop(1, "rgba(" + rgb + ",0)");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return c.toDataURL();
  }

  /* ── scene ───────────────────────────────────────────────── */
  function init() {
    engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: false, stencil: false, antialias: true }, true);
    engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, 1.6));
    scene = new BABYLON.Scene(engine);
    scene.clearColor = color4(0x07120F);
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogDensity = 0.0042;
    scene.fogColor = color3(0x07120F);

    var w0 = K.WAYPOINTS.hero;
    camera = new BABYLON.ArcRotateCamera("cam", 0, 1, 50, BABYLON.Vector3.Zero(), scene);
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 18;
    camera.upperRadiusLimit = 150;
    camera.lowerBetaLimit = 0.3;
    camera.upperBetaLimit = 1.5;
    camera.wheelDeltaPercentage = 0.012;
    camera.panningSensibility = 0;
    camera.inertia = 0.86;
    camera.minZ = 0.5;
    camera.maxZ = 1400;
    camera.fov = 1.0;
    applyFraming();

    /* lights + shadows */
    var hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0, 1, 0), scene);
    hemi.intensity = 0.55;
    hemi.groundColor = color3(0x06110E);
    hemi.diffuse = color3(0x9FD8C0);
    var dir = new BABYLON.DirectionalLight("dir", new BABYLON.Vector3(-0.45, -1, 0.35), scene);
    dir.position = new BABYLON.Vector3(70, 120, -40);
    dir.intensity = 1.1;
    dir.diffuse = color3(0xBFE8D6);
    shadow = new BABYLON.ShadowGenerator(1024, dir);
    shadow.useBlurExponentialShadowMap = true;
    shadow.blurKernel = 18;
    shadow.darkness = 0.35;

    glow = new BABYLON.GlowLayer("glow", scene, { mainTextureFixedSize: 512, blurKernelSize: 48 });
    glow.intensity = 0.8;

    buildGround();
    buildTower();
    buildCity();
    Loader.set(58, "hanging lanterns · particles");
    buildParticles();
    buildBeacons();
    buildSteamers();
    buildTrain();
    buildBars();
    buildDust();

    /* state */
    curCol.top = color3(w0.top); curCol.bot = color3(w0.bot);
    curCol.fog = color3(w0.fog); curCol.glow = color3(w0.glow);
    tgtCol.top = curCol.top.clone(); tgtCol.bot = curCol.bot.clone();
    tgtCol.fog = curCol.fog.clone(); tgtCol.glow = curCol.glow.clone();
    curRain = tgtRain = w0.rain; curDensity = tgtDensity = w0.density;

    K.probe(function (info) {
      chapter = info;
      startCamMove(info.wp);
      tgtCol.top = color3(info.wp.top); tgtCol.bot = color3(info.wp.bot);
      tgtCol.fog = color3(info.wp.fog); tgtCol.glow = color3(info.wp.glow);
      tgtRain = info.wp.rain; tgtDensity = info.wp.density;
    });

    window.addEventListener("taipei:tier", function (e) { readTier(e.detail); });
    readTier(window.__lastTier);

    /* picking (beacons) */
    scene.onPointerObservable.add(function (pi) {
      if (pi.type === BABYLON.PointerEventTypes.POINTERPICK) {
        var m = pi.pickInfo && pi.pickInfo.pickedMesh;
        if (m && m.metadata && typeof m.metadata.day === "number") {
          var el = document.getElementById("d" + (m.metadata.day + 1));
          if (el) el.scrollIntoView({ behavior: motionOn() ? "smooth" : "auto", block: "start" });
        }
      } else if (pi.type === BABYLON.PointerEventTypes.POINTERMOVE) {
        var pick = scene.pick(scene.pointerX, scene.pointerY);
        var hm = pick && pick.pickedMesh && pick.pickedMesh.metadata && typeof pick.pickedMesh.metadata.day === "number" ? pick.pickedMesh.metadata.day : -1;
        hovered = hm;
        body.style.cursor = hm >= 0 ? "pointer" : "";
      }
    });
    scene.onPointerObservable.add(function (pi) {
      if (pi.type === BABYLON.PointerEventTypes.POINTERDOWN) move = null; /* hand control to the user */
    });

    /* inspector button */
    var insp = document.getElementById("babylonInspector");
    if (insp) insp.addEventListener("click", function () {
      try {
        if (scene.debugLayer.isVisible()) scene.debugLayer.hide(); else scene.debugLayer.show({ embedMode: false });
      } catch (e) { console.info("Inspector unavailable", e && e.message); }
    });

    var badge = document.getElementById("engineBadge");
    if (badge) {
      badge.textContent = "Babylon.js " + BABYLON.Engine.Version + " · WebGL2 · " + scene.meshes.length + " meshes · shadows + glow";
      badge.classList.add("is-ok");
    }

    window.addEventListener("resize", function () { engine.resize(); applyFraming(); });
    window.addEventListener("pointermove", function (e) {
      var r = canvas.getBoundingClientRect();
      window.__bx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      window.__by = ((e.clientY - r.top) / r.height - 0.5) * 2;
    }, { passive: true });

    ready = true;
    t0 = last = performance.now();
    Loader.set(90, "first light · Babylon.js");
    engine.runRenderLoop(frame);
    K.waitKeyAssets(function () {
      Loader.set(97, "first light…");
      setTimeout(function () {
        body.classList.add("world-on");
        Loader.done();
      }, 320);
    });
  }

  function applyFraming() {
    if (!camera) return;
    var w = window.innerWidth;
    var x = w >= 1000 ? -0.34 : w >= 720 ? -0.22 : 0;
    var y = w >= 720 ? 0 : 0.1;
    camera.targetScreenOffset = new BABYLON.Vector3(x, y, 0);
  }

  /* ── builders ────────────────────────────────────────────── */
  function buildGround() {
    var tex = canvasTexture(function (x, w, h) {
      x.fillStyle = "#07120F"; x.fillRect(0, 0, w, h);
      x.strokeStyle = "rgba(60,140,110,.55)"; x.lineWidth = 2;
      x.strokeRect(1, 1, w - 2, h - 2);
      x.strokeStyle = "rgba(60,140,110,.16)";
      for (var i = 1; i < 4; i++) {
        x.beginPath(); x.moveTo(i * w / 4, 0); x.lineTo(i * w / 4, h); x.stroke();
        x.beginPath(); x.moveTo(0, i * h / 4); x.lineTo(w, i * h / 4); x.stroke();
      }
    }, 128, 128, 46);
    var ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 1200, height: 1200 }, scene);
    var m = mat("groundMat", 0x06110E, 0x000000);
    m.diffuseTexture = tex;
    m.emissiveTexture = tex;
    m.emissiveColor = new BABYLON.Color3(0.35, 0.7, 0.55);
    ground.material = m;
    ground.receiveShadows = true;
  }

  function buildTower() {
    var bodyMat = mat("towerMat", 0x143229, 0x061814);
    var bandMat = mat("bandMat", 0x2A2208, 0xE3BC4B);
    var tealMat = mat("tealMat", 0x0A2A22, 0x5FD8B0);

    function add(mesh, shadowCast) {
      mesh.material = mesh.material || bodyMat;
      if (shadowCast) shadow.addShadowCaster(mesh);
      return mesh;
    }
    var base = BABYLON.MeshBuilder.CreateBox("base", { width: 17, height: 10, depth: 17 }, scene);
    base.position.y = 5; base.material = bodyMat; shadow.addShadowCaster(base);

    var y = 13.2;
    for (var i = 0; i < 8; i++) {
      var seg = BABYLON.MeshBuilder.CreateBox("seg" + i, { width: 9.6, height: 5, depth: 9.6 }, scene);
      seg.position.y = y + 2.5; seg.material = bodyMat; shadow.addShadowCaster(seg);
      var cap = BABYLON.MeshBuilder.CreateCylinder("cap" + i, { diameterTop: 16.8, diameterBottom: 13.8, height: 1.7, tessellation: 4 }, scene);
      cap.rotation.y = Math.PI / 4; cap.position.y = y + 5.85; cap.material = bodyMat; shadow.addShadowCaster(cap);
      var band = BABYLON.MeshBuilder.CreateBox("band" + i, { width: 10.3, height: 0.18, depth: 10.3 }, scene);
      band.position.y = y + 0.35; band.material = bandMat;
      var band2 = BABYLON.MeshBuilder.CreateBox("band2" + i, { width: 7.6, height: 0.12, depth: 7.6 }, scene);
      band2.position.y = y + 6.8; band2.material = tealMat;
      y += 6.9;
    }
    var spire = BABYLON.MeshBuilder.CreateCylinder("spire", { diameterTop: 0.6, diameterBottom: 1.8, height: 17, tessellation: 8 }, scene);
    spire.position.y = y + 8.5; spire.material = bodyMat; shadow.addShadowCaster(spire);
    var tip = BABYLON.MeshBuilder.CreateSphere("tip", { diameter: 1.6 }, scene);
    tip.position.y = y + 17.2; tip.material = bandMat;

    /* halo sprite */
    var halo = BABYLON.MeshBuilder.CreatePlane("halo", { size: 28 }, scene);
    halo.position.y = y + 17.6; halo.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;
    var hm = new BABYLON.StandardMaterial("haloMat", scene);
    hm.diffuseTexture = new BABYLON.Texture(glowSpriteData("227,188,75"), scene);
    hm.emissiveTexture = hm.diffuseTexture;
    hm.opacityTexture = hm.diffuseTexture;
    hm.disableLighting = true;
    hm.alphaMode = BABYLON.Engine.ALPHA_ADD;
    hm.backFaceCulling = false;
    halo.material = hm;
  }

  function grilleCanvas(seed) {
    return function (x, w, h) {
      x.fillStyle = "#0A1613"; x.fillRect(0, 0, w, h);
      x.strokeStyle = "rgba(120,170,150,.18)"; x.lineWidth = 1;
      for (var g = -h; g < w; g += 10) {
        x.beginPath(); x.moveTo(g, 0); x.lineTo(g + h, h); x.stroke();
        x.beginPath(); x.moveTo(g + h, 0); x.lineTo(g, h); x.stroke();
      }
      var s = seed;
      var rnd = function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
      for (var row = 0; row < 16; row++) for (var col = 0; col < 6; col++) {
        if (rnd() < 0.42) continue;
        var warm = rnd();
        x.fillStyle = warm < 0.25 ? "rgba(227,188,75,.9)" : warm < 0.45 ? "rgba(198,71,43,.85)" : "rgba(150,200,180,.55)";
        x.fillRect(5 + col * 10, 6 + row * 7.6, 6, 4.4);
      }
    };
  }

  function buildCity() {
    var texA = canvasTexture(grilleCanvas(11), 64, 128);
    var texB = canvasTexture(grilleCanvas(29), 64, 128);
    var litA = mat("litA", 0x14251F, 0x2C2415); litA.diffuseTexture = texA; litA.emissiveTexture = texA; litA.emissiveColor = new BABYLON.Color3(1, 0.9, 0.7);
    var litB = mat("litB", 0x14251F, 0x2C2415); litB.diffuseTexture = texB; litB.emissiveTexture = texB; litB.emissiveColor = new BABYLON.Color3(1, 0.85, 0.65);
    var darkA = mat("darkA", 0x0B1A16, 0x020806);
    var darkB = mat("darkB", 0x0E211C, 0x030A08);
    var box = BABYLON.MeshBuilder.CreateBox("b", { size: 1 }, scene);
    box.setEnabled(false);
    var count = window.innerWidth < 760 ? 44 : 78;
    var casters = 0;
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var r = 20 + Math.pow(Math.random(), 0.7) * 150;
      var px = Math.cos(ang) * r, pz = Math.sin(ang) * r;
      if (px < -58 && px > -134) continue;
      var w = rand(3, 7), d = rand(3, 7), h = rand(4, 15) * (r > 90 ? 1.5 : 1);
      var b = box.clone("b" + i);
      b.setEnabled(true);
      b.position.set(px, h / 2, pz);
      b.scaling.set(w, h, d);
      b.rotation.y = Math.round(Math.random() * 3) * Math.PI / 2;
      var lit = Math.random() < 0.45;
      b.material = lit ? (Math.random() < 0.5 ? litA : litB) : (Math.random() < 0.5 ? darkA : darkB);
      if (r < 62 && h > 8 && casters < 26) { shadow.addShadowCaster(b); casters++; }
    }
  }

  function buildParticles() {
    /* sky lanterns */
    var lanternTex = new BABYLON.Texture(glowSpriteData("255,170,90"), scene);
    var ps = new BABYLON.ParticleSystem("lanterns", 320, scene);
    ps.particleTexture = lanternTex;
    ps.emitter = new BABYLON.Vector3(0, 4, 0);
    ps.minEmitBox = new BABYLON.Vector3(-90, 0, -90);
    ps.maxEmitBox = new BABYLON.Vector3(90, 8, 90);
    ps.direction1 = new BABYLON.Vector3(-0.4, 2.4, -0.4);
    ps.direction2 = new BABYLON.Vector3(0.4, 3.4, 0.4);
    ps.minEmitPower = 0.8; ps.maxEmitPower = 1.6;
    ps.minLifeTime = 8; ps.maxLifeTime = 15;
    ps.minSize = 1.2; ps.maxSize = 3.4;
    ps.color1 = new BABYLON.Color4(0.78, 0.28, 0.17, 0.8);
    ps.color2 = new BABYLON.Color4(0.89, 0.74, 0.29, 0.85);
    ps.colorDead = new BABYLON.Color4(0.9, 0.6, 0.3, 0);
    ps.blendMode = BABYLON.ParticleSystem.BLENDMODE_ADD;
    ps.emitRate = 26;
    ps.gravity = new BABYLON.Vector3(0, 0.4, 0);
    ps.updateSpeed = 0.012;
    ps.start();
    lanterns.push(ps);

    /* rain */
    var rainTex = new BABYLON.Texture(glowSpriteData("205,225,220"), scene);
    var rain = new BABYLON.ParticleSystem("rain", 1400, scene);
    rain.particleTexture = rainTex;
    rain.emitter = new BABYLON.Vector3(0, 70, 0);
    rain.minEmitBox = new BABYLON.Vector3(-80, 0, -80);
    rain.maxEmitBox = new BABYLON.Vector3(80, 40, 80);
    rain.direction1 = new BABYLON.Vector3(6, -34, 2.5);
    rain.direction2 = new BABYLON.Vector3(9, -44, 3.5);
    rain.minEmitPower = 1.2; rain.maxEmitPower = 1.8;
    rain.minLifeTime = 1.2; rain.maxLifeTime = 2.0;
    rain.minSize = 0.16; rain.maxSize = 0.34;
    rain.color1 = new BABYLON.Color4(0.75, 0.85, 0.83, 0.35);
    rain.color2 = new BABYLON.Color4(0.65, 0.78, 0.76, 0.3);
    rain.colorDead = new BABYLON.Color4(0.7, 0.8, 0.8, 0);
    rain.blendMode = BABYLON.ParticleSystem.BLENDMODE_ADD;
    rain.emitRate = 520;
    rain.gravity = new BABYLON.Vector3(0, -8, 0);
    rain.updateSpeed = 0.016;
    if (BABYLON.ParticleSystem.BILLBOARDMODE_STRETCHED !== undefined) rain.billboardMode = BABYLON.ParticleSystem.BILLBOARDMODE_STRETCHED;
    rain.start();
    lanterns.push(rain);
  }

  function labelPlane(text, sub, colorHex) {
    var tex = canvasTexture(function (x, w, h) {
      x.clearRect(0, 0, w, h);
      x.textAlign = "center";
      x.shadowColor = colorHex; x.shadowBlur = 16;
      x.fillStyle = colorHex;
      x.font = "bold 84px Georgia, serif"; x.fillText(text, w / 2, 78);
      x.shadowBlur = 6;
      x.font = "600 22px Georgia, serif"; x.fillText(sub, w / 2, 114);
    }, 256, 128);
    var p = BABYLON.MeshBuilder.CreatePlane("lab", { width: 10, height: 5 }, scene);
    var m = new BABYLON.StandardMaterial("labMat" + Math.random(), scene);
    m.diffuseTexture = tex; m.emissiveTexture = tex; m.opacityTexture = tex;
    m.disableLighting = true; m.backFaceCulling = false;
    m.alphaMode = BABYLON.Engine.ALPHA_ADD;
    p.material = m;
    p.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;
    return p;
  }

  function buildBeacons() {
    var names = ["27", "28", "29", "30", "31", "01", "02", "03", "04"];
    var subs = ["SAT · LAND", "SUN · TEMPLES", "MON · COAST", "TUE · LILIES", "WED · SUNSET", "THU · 101", "FRI · ANNIV", "SAT · RIVER", "SUN · HOME"];
    for (var i = 0; i < 9; i++) {
      var b = K.beaconPos(i);
      var gold = i !== 6;
      var m = mat("beam" + i, 0x3A2A08, i === 6 ? 0xC6472B : 0xE3BC4B);
      var core = BABYLON.MeshBuilder.CreateSphere("beacon" + i, { diameter: i === 6 ? 3.2 : 2.4, segments: 12 }, scene);
      core.position.set(b[0], b[1], b[2]);
      core.material = m;
      core.metadata = { day: i };
      var ring = BABYLON.MeshBuilder.CreateTorus("ring" + i, { diameter: i === 6 ? 5.8 : 4.4, thickness: 0.14, tessellation: 40 }, scene);
      ring.position.copyFrom(core.position);
      ring.material = m;
      ring.metadata = { day: i };
      var label = labelPlane(names[i], subs[i], i === 6 ? "#FFB08A" : "#F3D68A");
      label.position.set(b[0], b[1] + 6, b[2]);
      beacons.push({ core: core, ring: ring, label: label, base: new BABYLON.Vector3(b[0], b[1], b[2]), i: i });
    }
  }

  function buildSteamers() {
    var bamboo = canvasTexture(function (x, w, h) {
      x.fillStyle = "#6B4A22"; x.fillRect(0, 0, w, h);
      x.strokeStyle = "rgba(240,210,140,.45)"; x.lineWidth = 2;
      for (var i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 8, 0); x.lineTo(i * 8, h); x.stroke(); }
      x.strokeStyle = "rgba(20,10,4,.6)"; x.lineWidth = 4;
      x.beginPath(); x.moveTo(0, 6); x.lineTo(w, 6); x.stroke();
      x.beginPath(); x.moveTo(0, h - 6); x.lineTo(w, h - 6); x.stroke();
    }, 64, 64);
    var bm = mat("bamboo", 0x6B4A22, 0x1A0F05); bm.diffuseTexture = bamboo; bm.emissiveTexture = bamboo; bm.emissiveColor = new BABYLON.Color3(0.35, 0.25, 0.12);
    for (var i = 0; i < 3; i++) {
      var body = BABYLON.MeshBuilder.CreateCylinder("steamer" + i, { diameter: 6.4, height: 1.5, tessellation: 24 }, scene);
      var top = BABYLON.MeshBuilder.CreateCylinder("steamerTop" + i, { diameterTop: 5.2, diameterBottom: 6.4, height: 1.1, tessellation: 24 }, scene);
      top.position.y = 1.3; top.parent = body;
      var knob = BABYLON.MeshBuilder.CreateSphere("knob" + i, { diameter: 0.9 }, scene);
      knob.position.y = 2.0; knob.parent = body;
      knob.material = mat("knob" + i, 0x2A2208, 0xE3BC4B);
      body.material = bm;
      body.position.set(27 + (i - 1) * 7.5, 9 + i * 1.6, 26 + (i % 2) * 4);
      steamers.push({ mesh: body, y0: body.position.y, phase: i * 2.1 });
    }
  }

  function buildTrain() {
    var pts = [];
    var raw = [[-74, 15, -46], [-42, 17, -14], [-4, 16, -44], [38, 15, -24], [74, 17, 10], [34, 15, 44], [-28, 15, 34]];
    raw.forEach(function (p) { pts.push(new BABYLON.Vector3(p[0], p[1], p[2])); });
    var path = BABYLON.Curve3.CreateCatmullRomSpline(pts, 12, true).getPoints();
    trainPts = path;
    var rail = BABYLON.MeshBuilder.CreateTube("rail", { path: path, radius: 0.22, tessellation: 6 }, scene);
    rail.material = mat("railMat", 0x0E3A2E, 0x1E6A54);
    train = BABYLON.MeshBuilder.CreateSphere("train", { diameter: 1.6, segments: 10 }, scene);
    train.scaling.y = 1; train.scaling.z = 3.2;
    train.material = mat("trainMat", 0x2A5A48, 0x9FF5D8);
  }

  function buildBars() {
    var baseMat = mat("barBase", 0x143028, 0x0A1A15);
    var pad = BABYLON.MeshBuilder.CreateCylinder("barPad", { diameter: 18, height: 0.5, tessellation: 32 }, scene);
    pad.position.set(-32, 19.6, 26); pad.material = baseMat;
    var labels = ["STAY", "FOOD", "DINNER", "SIGHTS", "SPRING", "TRANSPORT", "ESIM", "GIFTS"];
    for (var i = 0; i < 8; i++) {
      var m = mat("bar" + i, i === 2 ? 0x3A160C : 0x1A3A2A, i === 2 ? 0xC6472B : i === 0 ? 0x4F8F72 : 0xE3BC4B);
      var b = BABYLON.MeshBuilder.CreateBox("bar" + i, { width: 1.1, height: 1, depth: 1.1 }, scene);
      b.material = m;
      b.position.set(-32 + (i - 3.5) * 1.9, 19.85, 26);
      b.scaling.y = 1;
      var lab = labelPlane(labels[i], "", "#DCE8DF");
      lab.scaling.set(0.45, 0.45, 0.45);
      lab.position.set(b.position.x, 18.6, 26);
      bars.push(b);
    }
  }

  function buildDust() {
    var N = 140, positions = [], colors = [];
    for (var i = 0; i < N; i++) {
      var a = Math.random() * Math.PI * 2, r = 8 + Math.random() * 110;
      positions.push(Math.cos(a) * r, 1 + Math.random() * 16, Math.sin(a) * r);
      colors.push(1, 0.82, 0.5, 0.55);
    }
    dustPoints = new BABYLON.PointsCloudSystem("dust", 2, scene);
    dustPoints.addPoints(positions.length / 3, function (p, idx) {
      p.position = new BABYLON.Vector3(positions[idx * 3], positions[idx * 3 + 1], positions[idx * 3 + 2]);
      p.color = new BABYLON.Color4(1, 0.82, 0.5, 0.5);
      return p;
    });
    dustPoints.buildMeshAsync();
  }

  function readTier(detail) {
    var h = K.tierBars(detail, 13);
    if (h) barTarget = h.map(function (v) { return v + 0.4; });
  }

  /* ── camera glide (Babylon built-in animation easing) ─────── */
  function pose(wp) {
    var p = wp.pos, l = wp.look;
    var dx = p[0] - l[0], dy = p[1] - l[1], dz = p[2] - l[2];
    var r = Math.sqrt(dx * dx + dy * dy + dz * dz);
    return { alpha: Math.atan2(dz, dx), beta: Math.acos(Math.max(-1, Math.min(1, dy / r))), radius: r, target: new BABYLON.Vector3(l[0], l[1], l[2]) };
  }

  function startCamMove(wp) {
    var to = pose(wp);
    var from = { alpha: camera.alpha, beta: camera.beta, radius: camera.radius, target: camera.target.clone() };
    var da = to.alpha - from.alpha;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    to.alpha = from.alpha + da;
    move = { t: 0, dur: 1.4, from: from, to: to };
    /* a touch of built-in easing for the integer-driven properties */
    var ease = new BABYLON.CubicEase(); ease.setEasingMode(BABYLON.EasingFunction.EASINGMODE_EASEINOUT);
    try {
      BABYLON.Animation.CreateAndStartAnimation("camBeta", camera, "beta", 60, 84, from.beta, to.beta, 0, ease);
      BABYLON.Animation.CreateAndStartAnimation("camRadius", camera, "radius", 60, 84, from.radius, to.radius, 0, ease);
    } catch (e) { /* manual lerp below covers it */ }
  }

  function frame() {
    if (!ready) return;
    if (document.hidden || !motionOn()) return;
    var now = performance.now();
    var dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    var t = (now - t0) / 1000;

    if (move) {
      move.t += dt;
      var k = Math.min(1, move.t / move.dur);
      var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      camera.alpha = move.from.alpha + (move.to.alpha - move.from.alpha) * e;
      camera.target.x = move.from.target.x + (move.to.target.x - move.from.target.x) * e;
      camera.target.y = move.from.target.y + (move.to.target.y - move.from.target.y) * e;
      camera.target.z = move.from.target.z + (move.to.target.z - move.from.target.z) * e;
      if (k >= 1) move = null;
    } else {
      /* gentle pointer parallax on top of the user's own drag */
      var bx = window.__bx || 0, by = window.__by || 0;
      camera.alpha += (bx * 0.06 - (camera.alpha - (camera.alpha))) * 0;
      camera.beta = Math.max(camera.lowerBetaLimit, Math.min(camera.upperBetaLimit, camera.beta + by * 0.0006 * 0));
    }

    /* mood lerp */
    var mk = 1 - Math.exp(-dt * 1.6);
    BABYLON.Color3.LerpToRef(curCol.top, tgtCol.top, mk, curCol.top);
    BABYLON.Color3.LerpToRef(curCol.bot, tgtCol.bot, mk, curCol.bot);
    BABYLON.Color3.LerpToRef(curCol.fog, tgtCol.fog, mk, curCol.fog);
    BABYLON.Color3.LerpToRef(curCol.glow, tgtCol.glow, mk, curCol.glow);
    curRain += (tgtRain - curRain) * mk;
    curDensity += (tgtDensity - curDensity) * mk;
    scene.clearColor = new BABYLON.Color4(curCol.bot.r * 0.55, curCol.bot.g * 0.55, curCol.bot.b * 0.55, 1);
    scene.fogColor.copyFrom(curCol.fog);
    scene.fogDensity = curDensity;
    if (lanterns[1]) lanterns[1].emitRate = 120 + curRain * 620;
    if (lanterns[0]) lanterns[0].emitRate = 18 + (chapter && chapter.day === 6 ? 40 : 0);

    /* beacons */
    var activeDay = chapter ? chapter.day : -1;
    for (var i = 0; i < beacons.length; i++) {
      var b = beacons[i];
      var act = i === activeDay, hov = i === hovered;
      b.core.position.y = b.base.y + Math.sin(t * 0.9 + i * 1.3) * 1.1;
      b.ring.position.y = b.core.position.y;
      b.label.position.y = b.base.y + 6 + Math.sin(t * 0.9 + i * 1.3) * 1.1;
      b.ring.rotation.y += dt * (act ? 1.4 : 0.4);
      b.ring.rotation.x = Math.PI / 2;
      var sc = hov ? 1.45 : act ? 1.28 + Math.sin(t * 2.4) * 0.08 : 1;
      b.core.scaling.set(sc, sc, sc);
    }

    /* steamers bob */
    for (var s = 0; s < steamers.length; s++) {
      var st = steamers[s];
      st.mesh.position.y = st.y0 + Math.sin(t * 0.8 + st.phase) * 1.3;
      st.mesh.rotation.y += dt * 0.25;
    }

    /* train along the loop */
    if (train && trainPts && trainPts.length) {
      trainT = (trainT + dt * 0.028) % 1;
      var idx = Math.floor(trainT * (trainPts.length - 1));
      var p = trainPts[idx], p2 = trainPts[Math.min(trainPts.length - 1, idx + 1)];
      train.position.copyFrom(p);
      if (p2) train.rotation.y = Math.atan2(p2.x - p.x, p2.z - p.z);
    }

    /* bars */
    for (var q = 0; q < bars.length; q++) {
      var target = barTarget[q] || 1;
      bars[q].scaling.y += (target - bars[q].scaling.y) * Math.min(1, dt * 4);
    }

    scene.render();
    frames++;
  }

  window.__taipeiWorld = {
    start: start,
    stats: function () {
      return { ready: ready, frames: frames, webgl: !root.classList.contains("no-webgl"), motion: motionOn(), chapter: chapter && chapter.key, activeDay: chapter ? chapter.day : -1, hovered: hovered, bars: barTarget.slice(0, 3) };
    }
  };
  start();
})();
