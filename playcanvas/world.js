/* Taipei 2027 · PlayCanvas build (engine-only)
   Strengths on show: explicit ECS entity/component scene graph, custom GLSL
   ShaderMaterials (ground grid, river, camera-space rain) each in one draw call,
   canvas textures, and live performance telemetry straight from app.stats. */
(function () {
  "use strict";
  var canvas = document.getElementById("world");
  var root = document.documentElement, body = document.body;
  var K = window.TaipeiKit;
  var Loader = window.Loader || { set: function () {}, done: function () {} };
  if (!canvas || !K) return;

  var started = false, ready = false, frames = 0, t0 = 0, last = 0;
  var app, cameraEntity, camera, hovered = -1, chapter = null;
  var groundMat, riverMat, rainMat, rainEntity;
  var beacons = [], bars = [], barTarget = [8, 6, 5, 4, 3, 2, 1, 1], lanterns = [], steamers = [], train = null, trainPts = null, trainT = 0;
  var cur = null, tgtP = null, tgtL = null, orbit = { yaw: 0, pitch: 0, tyaw: 0, tpitch: 0, drag: false, lx: 0, ly: 0, moved: 0 };
  var pointer = { x: 0, y: 0, tx: 0, ty: 0 }, framing = { x: 0.34, y: 0 };
  var curBot = null, tgtBot = null, curRain = 0.4, tgtRain = 0.4;
  var hud = document.getElementById("pcHud"), hudT = 0;
  var motionOn = function () { return !root.classList.contains("no-motion"); };
  var rand = function (a, b) { return a + Math.random() * (b - a); };

  function fail(why) {
    if (why) console.info("PlayCanvas world:", why);
    root.classList.add("no-webgl");
    Loader.done();
  }

  function start() {
    if (started || ready) return;
    if (!motionOn()) { Loader.done(); return; }
    if (typeof pc === "undefined") { fail("playcanvas not loaded"); return; }
    started = true;
    Loader.set(34, "waking Taipei · PlayCanvas");
    try { init(); } catch (e) { started = false; fail(e && e.message); }
  }

  /* ── tiny helpers ────────────────────────────────────────── */
  function col(hex, a) {
    var c = K.hexTo01(hex);
    return new pc.Color(c[0], c[1], c[2], a === undefined ? 1 : a);
  }
  function stdMat(diffHex, emHex, emInt) {
    var m = new pc.StandardMaterial();
    m.diffuse = col(diffHex);
    m.emissive = col(emHex === undefined ? 0x000000 : emHex);
    m.emissiveIntensity = emInt === undefined ? 1 : emInt;
    m.specular = new pc.Color(0.04, 0.05, 0.05);
    m.useSkybox = false;
    m.update();
    return m;
  }
  function texFromCanvas(draw, w, h, repeat) {
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    var t = new pc.Texture(app.graphicsDevice);
    t.setSource(c);
    t.minFilter = pc.FILTER_LINEAR_MIPMAP_LINEAR;
    t.magFilter = pc.FILTER_LINEAR;
    t.addressU = repeat ? pc.ADDRESS_REPEAT : pc.ADDRESS_CLAMP_TO_EDGE;
    t.addressV = repeat ? pc.ADDRESS_REPEAT : pc.ADDRESS_CLAMP_TO_EDGE;
    t.anisotropy = 4;
    return t;
  }
  function entity(name, type, mat, pos, scl) {
    var e = new pc.Entity(name);
    e.addComponent("render", { type: type, material: mat, castShadows: false, receiveShadows: false });
    if (pos) e.setPosition(pos[0], pos[1], pos[2]);
    if (scl) e.setLocalScale(scl[0], scl[1], scl[2]);
    app.root.addChild(e);
    return e;
  }
  function v3(x, y, z) { return new pc.Vec3(x, y, z); }

  /* ── init ────────────────────────────────────────────────── */
  function init() {
    _fwd = new pc.Vec3(); _look = new pc.Vec3(); _tmp = new pc.Vec3();
    app = new pc.Application(canvas, {});
    app.setCanvasFillMode(pc.FILLMODE_NONE);
    app.setCanvasResolution(pc.RESOLUTION_AUTO);
    app.graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    app.start();

    try {
      app.scene.ambientLight = new pc.Color(0.16, 0.22, 0.19);
      app.scene.fog.type = pc.FOG_LINEAR;
      app.scene.fog.start = 70;
      app.scene.fog.end = 380;
      app.scene.fog.color = col(0x07120F);
    } catch (e) { /* fog API differs between minor versions */ }

    cameraEntity = new pc.Entity("camera");
    cameraEntity.addComponent("camera", {
      clearColor: col(0x07120F), fov: 55, nearClip: 0.3, farClip: 1500
    });
    camera = cameraEntity.camera;
    app.root.addChild(cameraEntity);

    /* lights */
    var sun = new pc.Entity("sun");
    sun.addComponent("light", { type: "directional", color: new pc.Color(0.75, 0.92, 0.84), intensity: 1.1, castShadows: false });
    sun.setEulerAngles(48, 30, 0);
    app.root.addChild(sun);

    buildGround();
    buildRiver();
    buildTower();
    buildCity();
    Loader.set(58, "lanterns · entities");
    buildLanterns();
    buildRain();
    buildBeacons();
    buildSteamers();
    buildTrain();
    buildBars();

    var w0 = K.WAYPOINTS.hero;
    cur = v3(w0.pos[0], w0.pos[1], w0.pos[2]);
    tgtP = cur.clone();
    tgtL = v3(w0.look[0], w0.look[1], w0.look[2]);
    curBot = col(w0.bot); tgtBot = col(w0.bot);
    curRain = tgtRain = w0.rain;

    K.probe(function (info) {
      chapter = info;
      var wp = info.wp;
      tgtP = v3(wp.pos[0], wp.pos[1], wp.pos[2]);
      tgtL = v3(wp.look[0], wp.look[1], wp.look[2]);
      tgtBot = col(wp.bot);
      tgtRain = wp.rain;
    });

    window.addEventListener("taipei:tier", function (e) { readTier(e.detail); });
    readTier(window.__lastTier);

    bindInput();

    var badge = document.getElementById("engineBadge");
    if (badge) {
      badge.textContent = "PlayCanvas " + pc.version + " · " + (app.graphicsDevice.isWebGPU ? "WebGPU" : "WebGL2") + " · " + app.root.children.length + " entities";
      badge.classList.add("is-ok");
    }

    window.addEventListener("resize", resize);
    resize();
    setupMotionWatch();

    ready = true;
    t0 = last = performance.now();
    Loader.set(90, "first light · PlayCanvas");
    app.on("update", onUpdate);
    K.waitKeyAssets(function () {
      Loader.set(97, "first light…");
      setTimeout(function () { body.classList.add("world-on"); Loader.done(); }, 320);
    });
  }

  function resize() {
    framing.x = window.innerWidth >= 1000 ? 0.34 : window.innerWidth >= 720 ? 0.22 : 0;
    framing.y = window.innerWidth >= 720 ? 0 : -0.1;
    app.resizeCanvas();
  }

  function setupMotionWatch() {
    var wasOn = motionOn();
    app.autoRender = wasOn;
    setInterval(function () {
      var on = motionOn() && !document.hidden;
      if (on !== wasOn) { wasOn = on; app.autoRender = on; }
    }, 400);
  }

  /* ── scene builders ──────────────────────────────────────── */
  function buildGround() {
    groundMat = new pc.ShaderMaterial({
      uniqueName: "twGround",
      vertexGLSL: [
        "attribute vec3 aPosition;",
        "uniform mat4 matrix_model; uniform mat4 matrix_viewProjection;",
        "varying vec3 vW;",
        "void main(void){ vec4 w = matrix_model * vec4(aPosition, 1.0); vW = w.xyz; gl_Position = matrix_viewProjection * w; }"
      ].join("\n"),
      fragmentGLSL: [
        "uniform float uTime; uniform vec3 uLine; uniform vec3 uBase;",
        "varying vec3 vW;",
        "void main(void){",
        "  vec2 p = vW.xz; float r = length(p);",
        "  vec2 g1 = abs(fract(p / 14.0) - 0.5); float road = smoothstep(0.475, 0.5, max(g1.x, g1.y));",
        "  vec2 g2 = abs(fract(p / 70.0) - 0.5); float road2 = smoothstep(0.48, 0.5, max(g2.x, g2.y));",
        "  vec3 col = uBase;",
        "  float fade = smoothstep(400.0, 30.0, r);",
        "  col += uLine * (road * 0.22 + road2 * 0.55) * fade;",
        "  col += vec3(0.89, 0.74, 0.29) * 0.09 * smoothstep(130.0, 6.0, r) * (0.65 + 0.35 * sin(uTime * 0.6 + r * 0.05));",
        "  float pulse = smoothstep(0.5, 0.0, abs(fract(p.x / 14.0 + uTime * 0.05) - 0.5));",
        "  col += vec3(0.89, 0.74, 0.29) * 0.05 * pulse * road * smoothstep(180.0, 20.0, r);",
        "  col = mix(col, vec3(0.02, 0.04, 0.034), smoothstep(220.0, 430.0, r));",
        "  gl_FragColor = vec4(col, 1.0);",
        "}"
      ].join("\n")
    });
    groundMat.setParameter("uTime", 0);
    groundMat.setParameter("uLine", [0.18, 0.42, 0.33]);
    groundMat.setParameter("uBase", [0.027, 0.07, 0.059]);
    groundMat.update();
    var g = entity("ground", "plane", groundMat, [0, 0, 0], [1300, 1, 1300]);
    g.render.meshInstances[0].material = groundMat;
  }

  function buildRiver() {
    riverMat = new pc.ShaderMaterial({
      uniqueName: "twRiver",
      vertexGLSL: [
        "attribute vec3 aPosition;",
        "uniform mat4 matrix_model; uniform mat4 matrix_viewProjection;",
        "varying vec3 vW;",
        "void main(void){ vec4 w = matrix_model * vec4(aPosition, 1.0); vW = w.xyz; gl_Position = matrix_viewProjection * w; }"
      ].join("\n"),
      fragmentGLSL: [
        "uniform float uTime; varying vec3 vW;",
        "void main(void){",
        "  float w1 = sin(vW.z * 0.14 + uTime * 1.1) * 0.5 + sin(vW.z * 0.05 - uTime * 0.7) * 0.5;",
        "  float w2 = sin(vW.x * 0.22 + vW.z * 0.11 + uTime * 1.7);",
        "  float shine = smoothstep(0.55, 1.0, w1 * 0.6 + w2 * 0.4 + 0.4);",
        "  vec3 c = mix(vec3(0.02, 0.07, 0.06), vec3(0.16, 0.36, 0.29), 0.35 + 0.35 * w1);",
        "  c += vec3(0.89, 0.74, 0.29) * shine * 0.3;",
        "  float edge = smoothstep(36.0, 26.0, abs(vW.x + 96.0));",
        "  gl_FragColor = vec4(c, 0.92 * edge + 0.04);",
        "}"
      ].join("\n")
    });
    riverMat.setParameter("uTime", 0);
    riverMat.blendType = pc.BLEND_NORMAL;
    riverMat.depthWrite = false;
    riverMat.update();
    entity("river", "plane", riverMat, [-96, 0.08, 0], [72, 1, 720]);
  }

  function buildTower() {
    var bodyMat = stdMat(0x143229, 0x03100C, 1);
    var bandMat = stdMat(0x3A2F0A, 0xE3BC4B, 2.6);
    var tealMat = stdMat(0x0A2A22, 0x4FD8AE, 1.8);
    entity("towerBase", "box", bodyMat, [0, 5, 0], [17, 10, 17]);
    entity("towerBase2", "box", bodyMat, [0, 11.5, 0], [13, 3, 13]);
    var y = 13.2;
    for (var i = 0; i < 8; i++) {
      entity("seg" + i, "box", bodyMat, [0, y + 2.5, 0], [9.6, 5, 9.6]);
      entity("cap" + i, "box", bodyMat, [0, y + 5.85, 0], [15.2, 1.7, 15.2]);
      entity("band" + i, "box", bandMat, [0, y + 0.35, 0], [10.4, 0.2, 10.4]);
      entity("band2" + i, "box", tealMat, [0, y + 6.8, 0], [8.2, 0.14, 8.2]);
      y += 6.9;
    }
    entity("spire", "cylinder", bodyMat, [0, y + 8.5, 0], [0.9, 17, 0.9]);
    entity("tip", "sphere", bandMat, [0, y + 17.2, 0], [1.6, 1.6, 1.6]);
  }

  function grilleCanvas(seed) {
    return function (x, w, h) {
      x.fillStyle = "#0A1613"; x.fillRect(0, 0, w, h);
      x.strokeStyle = "rgba(120,170,150,.18)"; x.lineWidth = 1;
      for (var g = -h; g < w; g += 10) {
        x.beginPath(); x.moveTo(g, 0); x.lineTo(g + h, h); x.stroke();
        x.beginPath(); x.moveTo(g + h, 0); x.lineTo(g, h); x.stroke();
      }
      var s = seed, rnd = function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
      for (var row = 0; row < 16; row++) for (var col = 0; col < 6; col++) {
        if (rnd() < 0.42) continue;
        var warm = rnd();
        x.fillStyle = warm < 0.25 ? "rgba(227,188,75,.95)" : warm < 0.45 ? "rgba(198,71,43,.9)" : "rgba(150,200,180,.6)";
        x.fillRect(5 + col * 10, 6 + row * 7.6, 6, 4.4);
      }
    };
  }
  function litMat(seed) {
    var t = texFromCanvas(grilleCanvas(seed), 64, 128, false);
    var m = new pc.StandardMaterial();
    m.diffuse = new pc.Color(0.5, 0.5, 0.5);
    m.diffuseMap = t;
    m.emissive = new pc.Color(1, 0.95, 0.85);
    m.emissiveMap = t;
    m.emissiveIntensity = 1.4;
    m.useSkybox = false;
    m.update();
    return m;
  }
  function buildCity() {
    var litA = litMat(11), litB = litMat(29);
    var darkA = stdMat(0x0B1A16, 0x020806, 1);
    var darkB = stdMat(0x0E211C, 0x030A08, 1);
    var count = window.innerWidth < 760 ? 40 : 64;
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var r = 20 + Math.pow(Math.random(), 0.7) * 150;
      var x = Math.cos(ang) * r, z = Math.sin(ang) * r;
      if (x < -58 && x > -134) continue;
      var w = rand(3, 7), d = rand(3, 7), h = rand(4, 15) * (r > 90 ? 1.5 : 1);
      var lit = Math.random() < 0.45;
      var e = entity("b" + i, "box", lit ? (Math.random() < 0.5 ? litA : litB) : (Math.random() < 0.5 ? darkA : darkB), [x, h / 2, z], [w, h, d]);
      e.setEulerAngles(0, Math.round(Math.random() * 3) * 90, 0);
    }
  }

  function buildLanterns() {
    var warm = stdMat(0x3A2410, 0xFFAE5A, 2.4);
    var gold = stdMat(0x3A2A08, 0xE3BC4B, 2.2);
    var red = stdMat(0x2A0E06, 0xE0552F, 2.2);
    var N = window.innerWidth < 760 ? 80 : 150;
    for (var i = 0; i < N; i++) {
      var a = Math.random() * Math.PI * 2;
      var r = 10 + Math.random() * 120;
      var s = rand(0.5, 1.3);
      var m = Math.random() < 0.55 ? warm : (Math.random() < 0.6 ? gold : red);
      var e = entity("lantern" + i, "sphere", m, [Math.cos(a) * r, rand(3, 70), Math.sin(a) * r], [s, s, s]);
      lanterns.push({ e: e, x0: e.getPosition().x, z0: e.getPosition().z, sp: rand(0.5, 1.3), ph: Math.random() * 6 });
    }
  }

  function buildRain() {
    rainMat = new pc.ShaderMaterial({
      uniqueName: "twRain",
      vertexGLSL: [
        "attribute vec3 aPosition;",
        "uniform mat4 matrix_model; uniform mat4 matrix_viewProjection;",
        "varying vec2 vUv;",
        "void main(void){ vUv = vec2(aPosition.x, aPosition.z) + 0.5; gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0); }"
      ].join("\n"),
      fragmentGLSL: [
        "uniform float uTime; uniform float uRain; varying vec2 vUv;",
        "float hash(float n){ return fract(sin(n * 127.1) * 43758.5453); }",
        "void main(void){",
        "  float x = vUv.x * 64.0; float colI = floor(x); float fx = fract(x) - 0.5;",
        "  float h = hash(colI);",
        "  float speed = 0.75 + h * 1.2;",
        "  float y = fract(vUv.y + uTime * speed + h * 7.0);",
        "  float len = 0.09 + h * 0.12;",
        "  float streak = smoothstep(0.0, 0.02, y) * smoothstep(len, len * 0.35, y) * smoothstep(0.46, 0.0, abs(fx));",
        "  float a = streak * (0.08 + 0.26 * uRain) * step(0.5, h);",
        "  gl_FragColor = vec4(0.8, 0.88, 0.86, a);",
        "}"
      ].join("\n")
    });
    rainMat.setParameter("uTime", 0);
    rainMat.setParameter("uRain", 0.4);
    rainMat.blendType = pc.BLEND_ADDITIVE;
    rainMat.depthWrite = false;
    rainMat.depthTest = false;
    rainMat.cull = pc.CULLFACE_NONE;
    rainMat.update();
    rainEntity = entity("rain", "plane", rainMat, [0, 0, 0], [3.4, 1, 3.4]);
    rainEntity.setLocalEulerAngles(90, 0, 0);
    rainEntity.setLocalPosition(0, 0, -1.2);
    rainEntity.reparent(cameraEntity);
  }

  function buildBeacons() {
    var names = ["27", "28", "29", "30", "31", "01", "02", "03", "04"];
    void names;
    for (var i = 0; i < 9; i++) {
      var b = K.beaconPos(i);
      var m = stdMat(0x3A2A08, i === 6 ? 0xFF6A3D : 0xE3BC4B, 3);
      var e = entity("beacon" + i, "sphere", m, [b[0], b[1], b[2]], [i === 6 ? 3.4 : 2.6, i === 6 ? 3.4 : 2.6, i === 6 ? 3.4 : 2.6]);
      e.setTag ? e.setTag("beacon") : null;
      beacons.push({ e: e, base: v3(b[0], b[1], b[2]), i: i });
    }
  }

  function buildSteamers() {
    var bamboo = texFromCanvas(function (x, w, h) {
      x.fillStyle = "#6B4A22"; x.fillRect(0, 0, w, h);
      x.strokeStyle = "rgba(240,210,140,.45)"; x.lineWidth = 2;
      for (var i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 8, 0); x.lineTo(i * 8, h); x.stroke(); }
      x.strokeStyle = "rgba(20,10,4,.6)"; x.lineWidth = 4;
      x.beginPath(); x.moveTo(0, 6); x.lineTo(w, 6); x.stroke();
      x.beginPath(); x.moveTo(0, h - 6); x.lineTo(w, h - 6); x.stroke();
    }, 64, 64, true);
    var bm = new pc.StandardMaterial();
    bm.diffuse = new pc.Color(0.55, 0.42, 0.24); bm.diffuseMap = bamboo;
    bm.emissive = new pc.Color(0.25, 0.16, 0.06); bm.emissiveMap = bamboo; bm.emissiveIntensity = 0.9;
    bm.useSkybox = false; bm.update();
    var knobMat = stdMat(0x3A2A08, 0xE3BC4B, 2.4);
    for (var i = 0; i < 3; i++) {
      var y = 9 + i * 1.6;
      var body = entity("steamer" + i, "cylinder", bm, [27 + (i - 1) * 7.5, y, 26 + (i % 2) * 4], [6.4, 1.5, 6.4]);
      var top = entity("steamerTop" + i, "cylinder", bm, [0, 1.2, 0], [5.2, 1.1, 5.2]);
      top.reparent(body);
      var knob = entity("knob" + i, "sphere", knobMat, [0, 2.0, 0], [0.9, 0.9, 0.9]);
      knob.reparent(body);
      steamers.push({ e: body, y0: y, ph: i * 2.1 });
    }
  }

  function buildTrain() {
    var raw = [[-74, 15, -46], [-42, 17, -14], [-4, 16, -44], [38, 15, -24], [74, 17, 10], [34, 15, 44], [-28, 15, 34]];
    var pts = raw.map(function (p) { return [p[0], p[1], p[2]]; });
    /* resample a closed catmull-rom loop */
    trainPts = [];
    var n = raw.length;
    for (var i = 0; i < n * 14; i++) {
      var u = i / 14;
      var i0 = Math.floor(u) % n;
      (function (u) {
        var seg = u - Math.floor(u);
        var p0 = raw[(i0 - 1 + n) % n], p1 = raw[i0], p2 = raw[(i0 + 1) % n], p3 = raw[(i0 + 2) % n];
        var t = seg, t2 = t * t, t3 = t2 * t;
        var out = [];
        for (var k = 0; k < 3; k++) {
          out.push(0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3));
        }
        trainPts.push(v3(out[0], out[1], out[2]));
      })(u);
    }
    var railMat = stdMat(0x0E3A2E, 0x1E6A54, 1.2);
    var step = Math.max(1, Math.floor(trainPts.length / 70));
    for (var j = 0; j < trainPts.length; j += step) {
      var p = trainPts[j], q = trainPts[(j + step) % trainPts.length];
      var mid = [(p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2];
      var dx = q.x - p.x, dz = q.z - p.z;
      var len = Math.sqrt(dx * dx + dz * dz) + 0.2;
      var seg = entity("rail" + j, "box", railMat, mid, [0.35, 0.3, len]);
      seg.setEulerAngles(0, Math.atan2(dx, dz) * 180 / Math.PI, 0);
    }
    train = entity("train", "sphere", stdMat(0x2A5A48, 0x9FF5D8, 3), [0, 16, -40], [1.6, 1.2, 4.2]);
  }

  function buildBars() {
    var padMat = stdMat(0x143028, 0x0A1A15, 1);
    entity("barPad", "cylinder", padMat, [-32, 19.6, 26], [18, 0.5, 18]);
    for (var i = 0; i < 8; i++) {
      var m = stdMat(i === 2 ? 0x3A160C : 0x1A3A2A, i === 2 ? 0xC6472B : i === 0 ? 0x4F8F72 : 0xE3BC4B, 1.6);
      var b = entity("bar" + i, "box", m, [-32 + (i - 3.5) * 1.9, 19.85, 26], [1.1, 1, 1.1]);
      bars.push(b);
    }
  }

  function readTier(detail) {
    var h = K.tierBars(detail, 13);
    if (h) barTarget = h.map(function (v) { return v + 0.4; });
  }

  /* ── input ───────────────────────────────────────────────── */
  function bindInput() {
    window.addEventListener("pointermove", function (e) {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
      if (orbit.drag) {
        orbit.tyaw = Math.max(-0.55, Math.min(0.55, orbit.tyaw + (e.clientX - orbit.lx) * 0.0035));
        orbit.tpitch = Math.max(-0.28, Math.min(0.32, orbit.tpitch + (e.clientY - orbit.ly) * 0.0025));
        orbit.moved += Math.abs(e.clientX - orbit.lx) + Math.abs(e.clientY - orbit.ly);
        orbit.lx = e.clientX; orbit.ly = e.clientY;
      } else if (ready) {
        /* beacon hover by projecting beacon centres to screen space */
        var best = -1, bestD = 60;
        for (var i = 0; i < beacons.length; i++) {
          var wp = beacons[i].e.getPosition();
          var sp = camera.worldToScreen(wp);
          if (sp.z < 0) continue;
          var dx = sp.x - e.clientX, dy = sp.y - e.clientY;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < bestD) { bestD = d; best = i; }
        }
        hovered = best;
        body.style.cursor = best >= 0 ? "pointer" : "";
      }
    }, { passive: true });
    window.addEventListener("pointerdown", function (e) {
      if (e.target.closest && e.target.closest("a,button,input,label,summary,select,textarea,.chipbar,.strip,.tiers,.checklist,.credits,.conv,.tablewrap")) return;
      orbit.drag = true; orbit.moved = 0; orbit.lx = e.clientX; orbit.ly = e.clientY;
    });
    window.addEventListener("pointerup", function () { orbit.drag = false; });
    window.addEventListener("click", function (e) {
      if (orbit.moved > 12) { orbit.moved = 0; return; }
      if (e.target.closest && e.target.closest("a,button,input,label,summary,select,textarea")) return;
      if (hovered >= 0) {
        var el = document.getElementById("d" + (hovered + 1));
        if (el) el.scrollIntoView({ behavior: motionOn() ? "smooth" : "auto", block: "start" });
      }
    });
  }

  /* ── per-frame ───────────────────────────────────────────── */
  var _fwd = null, _look = null, _tmp = null;
  function onUpdate(dt) {
    if (!ready) return;
    dt = Math.max(0, Math.min(0.05, dt));
    var now = performance.now();
    var t = (now - t0) / 1000;
    var k = 1 - Math.exp(-dt * 2.4);

    cur.lerp(cur, tgtP, k);
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    orbit.yaw += (orbit.tyaw - orbit.yaw) * 0.07;
    orbit.pitch += (orbit.tpitch - orbit.pitch) * 0.07;

    /* camera framing: look slightly left of the subject so it sits right of the column */
    _tmp.copy(cur);
    _tmp.x += pointer.x * 5 + orbit.yaw * 34;
    _tmp.y += -pointer.y * 3 + Math.sin(t * 0.5) * 0.35;
    _tmp.z += Math.abs(orbit.yaw) * 6;
    cameraEntity.setPosition(_tmp);

    _fwd.copy(tgtL).sub(cur);
    var dist = _fwd.length() || 1;
    _fwd.normalize();
    /* right = fwd × up */
    var rx = -_fwd.z, rz = _fwd.x;
    var rl = Math.sqrt(rx * rx + rz * rz) || 1;
    rx /= rl; rz /= rl;
    /* up = right × fwd */
    var ux = -rz * _fwd.y, uy = rz * _fwd.x - rx * _fwd.z, uz = rx * _fwd.y;
    var halfH = Math.tan(camera.fov * Math.PI / 360) * dist;
    var halfW = halfH * camera.aspectRatio;
    var sx = framing.x * halfW + pointer.x * 2.2;
    var sy = framing.y * halfH - pointer.y * 1.4;
    _look.set(
      tgtL.x - rx * sx + ux * sy,
      tgtL.y + uy * sy,
      tgtL.z - rz * sx + uz * sy
    );
    cameraEntity.lookAt(_look);

    /* colour mood */
    var mk = 1 - Math.exp(-dt * 1.5);
    curBot.lerp(curBot, tgtBot, mk);
    curRain += (tgtRain - curRain) * mk;
    camera.clearColor = new pc.Color(curBot.r * 0.5, curBot.g * 0.5, curBot.b * 0.5, 1);
    try { app.scene.fog.color = curBot; } catch (e) {}

    if (groundMat) groundMat.setParameter("uTime", t);
    if (riverMat) riverMat.setParameter("uTime", t);
    if (rainMat) { rainMat.setParameter("uTime", t); rainMat.setParameter("uRain", curRain); }

    /* lanterns drift */
    for (var i = 0; i < lanterns.length; i++) {
      var L = lanterns[i];
      var p = L.e.getPosition();
      var ny = p.y + L.sp * dt * 2.4;
      if (ny > 78) ny = 3;
      L.e.setPosition(L.x0 + Math.sin(t * 0.22 + L.ph) * 5, ny, L.z0 + Math.cos(t * 0.18 + L.ph) * 5);
      L.e.rotateLocal(0, dt * 22, 0);
    }

    /* beacons */
    var activeDay = chapter ? chapter.day : -1;
    for (var b = 0; b < beacons.length; b++) {
      var B = beacons[b];
      var act = b === activeDay, hov = b === hovered;
      var sc = (B.i === 6 ? 3.4 : 2.6) * (hov ? 1.35 : act ? 1.2 + Math.sin(t * 2.6) * 0.08 : 1);
      B.e.setLocalScale(sc, sc, sc);
      B.e.setPosition(B.base.x, B.base.y + Math.sin(t * 0.9 + b * 1.3) * 1.1, B.base.z);
    }

    /* steamers */
    for (var s = 0; s < steamers.length; s++) {
      var S = steamers[s];
      S.e.setPosition(S.e.getPosition().x, S.y0 + Math.sin(t * 0.8 + S.ph) * 1.3, S.e.getPosition().z);
      S.e.rotateLocal(0, dt * 16, 0);
    }

    /* train */
    if (train && trainPts && trainPts.length) {
      trainT = (trainT + dt * 0.03) % 1;
      var idx = Math.floor(trainT * (trainPts.length - 1));
      var tp = trainPts[idx], tq = trainPts[Math.min(trainPts.length - 1, idx + 1)];
      train.setPosition(tp.x, tp.y, tp.z);
      if (tq) train.setEulerAngles(0, Math.atan2(tq.x - tp.x, tq.z - tp.z) * 180 / Math.PI, 0);
    }

    /* budget bars */
    for (var q = 0; q < bars.length; q++) {
      var target = barTarget[q] || 1;
      var sc2 = bars[q].getLocalScale();
      bars[q].setLocalScale(1.1, sc2.y + (target - sc2.y) * Math.min(1, dt * 4), 1.1);
    }

    /* HUD */
    if (hud && now - hudT > 400) {
      hudT = now;
      try {
        var st = app.stats;
        var fps = Math.round(st.frame.fps || 0);
        var dc = st.drawCalls ? st.drawCalls.total : 0;
        hud.textContent = "PlayCanvas " + pc.version + " · " + (app.graphicsDevice.isWebGPU ? "WebGPU" : "WebGL2") + "\n" +
          fps + " fps · " + dc + " draw calls · " + app.root.children.length + " entities";
      } catch (e) {}
    }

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
