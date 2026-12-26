/* TAIPEI INC. — a frozen-in-fog, scroll-driven dossier for the Taipei trip.
   Homage to abeto + Bureaux's igloo.inc (Awwwards SOTY 2024): one camera route
   diving through a cold fog world, mono lab-instrument UI, crystal ice blocks,
   a jagged ice-sheet transition with RGB split, and a snow-particle statue. */
(function () {
  "use strict";

  var THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
  var $ = function (id) { return document.getElementById(id); };
  var doc = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── constants ───────────────────────────────────────────── */
  var BOUNDS = [0.36, 0.72];
  var BLOCK_Z = -30;
  var RING_Z = -60;
  var PLAT_Z = -88;
  var FOG_COL = 0x2E3E56;
  var TAU = Math.PI * 2;

  /* ── tiny helpers ────────────────────────────────────────── */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerp3(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function sectionOf(p) { return p < BOUNDS[0] ? 0 : p < BOUNDS[1] ? 1 : 2; }

  /* ── DOM refs ────────────────────────────────────────────── */
  var elLoad = $("load"), elPct = $("loadPct"), elNote = $("loadNote");
  var elLogo = $("logo"), elManifesto = $("manifesto"), elS1 = $("s1Meta"), elTminus = $("tminus");
  var elBlk0 = $("blk0"), elBlk1 = $("blk1"), elBlks = [elBlk0, elBlk1];
  var elLines = $("lines");
  var elS3 = $("s3Ui"), elFrames = document.querySelectorAll(".fr"), elPrev = $("prevShape"), elNext = $("nextShape"), elS3Read = $("s3Read");
  var elSound = $("sound"), elHint = $("scrollHint"), elProg = $("progFill"), elProgN = $("progN");
  var elDossier = $("dossier"), elDossierBody = $("dossierBody"), elClose = $("closeDossier");
  var elSound2 = null;

  /* ── dossiers (the real content, in plain DOM) ───────────── */
  var DOSSIERS = {
    "nine-days": [
      '<div class="dossier__col">',
      '<h1>The nine days</h1>',
      '<p class="lead">27 March → 4 April 2027. Nine days, eight nights, two people. Land 14:10 on the Saturday, fly home 15:10 the next Sunday. Base in Zhongshan.</p>',
      '<p class="dim">Fares, hours and prices checked December 2026. Every figure links to a numbered source on the main site.</p>',
      '<h2>Summary</h2>',
      '<p>Seven real days plus arriving and leaving. Monday is closing day for the Palace Museum and the Maokong gondola, so Monday becomes the north-east coast. The anniversary dinner is Friday 2 April. The 3–6 April public-holiday weekend stays local and calm.</p>',
      '<h3>The days</h3>',
      '<div class="row"><b>DAY 01</b><i>SAT 27.03</i><span>Land 14:10 · EasyCard · Airport MRT NT$160 ≈ RM20 · check in Zhongshan · Ningxia Night Market</span><em>≈ RM253 · <a href="../#d1">OPEN ↗</a></em></div>',
      '<div class="row"><b>DAY 02</b><i>SUN 28.03</i><span>Longshan Temple · Bopiliao · Nanjichang lunch · CKS Memorial Hall · Dihua Street · Dadaocheng sunset 18:05</span><em>≈ RM253 · <a href="../#d2">OPEN ↗</a></em></div>',
      '<div class="row"><b>DAY 03</b><i>MON 29.03</i><span>Bus 1815 to Yehliu · Shifen sky lantern · Jiufen at dusk · bus 1062 home</span><em>≈ RM135 fares · <a href="../#d3">OPEN ↗</a></em></div>',
      '<div class="row"><b>DAY 04</b><i>TUE 30.03</i><span>Palace Museum NT$350 ≈ RM44 · Zhuzihu calla lilies in bloom · Shilin Night Market</span><em>≈ RM58 + market · <a href="../#d4">OPEN ↗</a></em></div>',
      '<div class="row"><b>DAY 05</b><i>WED 31.03</i><span>Maokong gondola NT$180 ≈ RM23 · tea in the hills · Elephant Mountain sunset 18:10 · Raohe</span><em>≈ RM23 + food · <a href="../#d5">OPEN ↗</a></em></div>',
      '<div class="row"><b>DAY 06</b><i>THU 01.04</i><span>Taipei 101 Observatory NT$800 ≈ RM101 · Din Tai Fung · Yongkang Street · Daan Forest Park · T+T ★</span><em>≈ RM164 + dinner · <a href="../#d6">OPEN ↗</a></em></div>',
      '<div class="row"><b>DAY 07</b><i>FRI 02.04</i><span>💛 Anniversary — Fu Hang breakfast · Beitou private hot spring · Michelin dinner · cocktails</span><em>book in early March · <a href="../#d7">OPEN ↗</a></em></div>',
      '<div class="row"><b>DAY 08</b><i>SAT 03.04</i><span>Tamsui · ferry to Bali NT$40 ≈ RM5 · TRA to Keelung Miaokou seafood market NT$62 ≈ RM8</span><em>≈ RM13 fares · <a href="../#d8">OPEN ↗</a></em></div>',
      '<div class="row"><b>DAY 09</b><i>SUN 04.04</i><span>Check out 09:45 · in-town check-in · Airport MRT Express 11:15 → airport 12:05 · 15:10 depart</span><em>— · <a href="../#d9">OPEN ↗</a></em></div>',
      '<h3>Budget · recommended tier, for two</h3>',
      '<table><thead><tr><th>Line</th><th>RM</th></tr></thead><tbody>',
      '<tr><td>Stay · 8 nights × NT$5,000</td><td>RM5,063</td></tr>',
      '<tr><td>Food &amp; drink · 9 days × NT$2,700</td><td>RM3,076</td></tr>',
      '<tr><td>Anniversary dinner · NOBUO ★★ ×2 +10%</td><td>RM1,303</td></tr>',
      '<tr><td>Attractions · 101, museum, gondola, Yehliu</td><td>RM367</td></tr>',
      '<tr><td>Hot spring · private room</td><td>RM380</td></tr>',
      '<tr><td>Transport · airport MRT, cards, day trips, taxis</td><td>RM542</td></tr>',
      '<tr><td>eSIM · 2 × US$22</td><td>RM177</td></tr>',
      '<tr><td>Souvenirs &amp; gifts</td><td>RM633</td></tr>',
      '<tr><td>Buffer +10%</td><td>RM1,152</td></tr>',
      '<tr><td><b>Total for two</b></td><td><b>NT$100,280 ≈ RM12,694</b></td></tr>',
      '</tbody></table>',
      '<p class="dim">Value tier RM 8,554 · Recommended RM 12,694 · Comfort RM 21,446 (RM1 ≈ NT$7.90, Dec 2026).</p>',
      '<h3>Sources</h3>',
      '<p>46 numbered sources are listed on the main site — operator pages for fares and hours, Michelin guides for restaurants, CWA normals for weather. <a href="../#sources">Open the source list ↗</a></p>',
      '<a class="scrollup" href="../">[ OPEN THE FULL PLAN ↗ ]</a>',
      '</div>'
    ].join(""),
    "anniversary": [
      '<div class="dossier__col">',
      '<h1>The anniversary · 2 April 2027</h1>',
      '<p class="lead">Friday 2 April. Nothing on this day is rushed: breakfast, a slow street, an afternoon for the two of you, then the dinner you book in early March.</p>',
      '<h2>Summary</h2>',
      '<p>Fu Hang soy milk at seven. A slow morning on Chifeng Street. A private hot-spring room in Beitou, or a cooking class. Then a Michelin dinner and cocktails. Book about 30 days ahead — the first week of March 2027.</p>',
      '<h3>Morning</h3>',
      '<p>07:00 — <b>Fu Hang Soy Milk</b>, 2F, 108 Zhongxiao E Rd Sec 1 (Tue–Sun 05:30–12:30, closed Mondays). Thick soy milk, shaobing, fan tuan.<br>08:30 — Chifeng Street boutiques and a café, or the Taipei Fine Arts Museum.</p>',
      '<h3>Afternoon</h3>',
      '<table><thead><tr><th>Option</th><th>Cost</th></tr></thead><tbody>',
      '<tr><td>Private hot-spring room, Beitou — Grand View Resort, ≈90 min, reservation only</td><td>NT$2,500–3,500 ≈ RM316–443</td></tr>',
      '<tr><td>Cooking class — CookInn Xiao Long Bao Tea Time, Fri 14:30–16:30</td><td>NT$2,300 ≈ RM291 pp</td></tr>',
      '</tbody></table>',
      '<h3>Dinner</h3>',
      '<p>Prices are per person before the 10% service charge. <b>NOBUO</b> and <b>Taïrroir</b> release tables 30 days ahead; Taïrroir is closed Tue/Wed.</p>',
      '<table><thead><tr><th>Restaurant</th><th>Stars</th><th>Each (NT$)</th><th>Two (RM)</th></tr></thead><tbody>',
      '<tr><td>NOBUO <span class="pill">OUR PICK</span></td><td>★★</td><td>4,680</td><td>≈ 1,303</td></tr>',
      '<tr><td>Taïrroir</td><td>★★★</td><td>8,880</td><td>≈ 2,473</td></tr>',
      '<tr><td>A</td><td>★★</td><td>≈ 6,850</td><td>≈ 1,911</td></tr>',
      '<tr><td>Molino de Urdániz</td><td>★★</td><td>5,680</td><td>≈ 1,582</td></tr>',
      '<tr><td>logy</td><td>★★</td><td>4,750</td><td>≈ 1,323</td></tr>',
      '<tr><td>Mume</td><td>★</td><td>3,980</td><td>≈ 1,109</td></tr>',
      '<tr><td>T+T</td><td>★</td><td>2,680</td><td>≈ 747</td></tr>',
      '</tbody></table>',
      '<p>Say it’s your anniversary when booking, and ask for the counter or a quiet corner.</p>',
      '<h3>After</h3>',
      '<p>21:30 — cocktails at <b>Indulge Experimental Bistro</b> (Aki Wang’s tea cocktails) or <b>Bar Mood</b> (#82 Asia’s 50 Best Bars 2026). Or dessert back at the hotel.</p>',
      '<h3>Sources</h3>',
      '<p>Restaurant prices and booking windows checked December 2026 — <a href="../#s12">source 12</a> · hot spring <a href="../#s30">30</a> · cooking class <a href="../#s29">29</a> · bars <a href="../#s37">37</a>, <a href="../#s38">38</a>.</p>',
      '<a class="scrollup" href="../#d7">[ OPEN THE FULL DAY ↗ ]</a>',
      '</div>'
    ].join("")
  };

  /* ── sound (procedural, off until first gesture) ─────────── */
  var audio = {
    ctx: null, on: false, muted: false, master: null, started: false,
    build: function () {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var c = this.ctx = new Ctx();
      this.master = c.createGain(); this.master.gain.value = 0; this.master.connect(c.destination);
      /* wind: looped noise through a bandpass with slow LFO */
      var len = c.sampleRate * 2;
      var buf = c.createBuffer(1, len, c.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      var src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      var bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 420; bp.Q.value = 0.6;
      var wg = c.createGain(); wg.gain.value = 0.22;
      src.connect(bp); bp.connect(wg); wg.connect(this.master);
      var lfo = c.createOscillator(); lfo.frequency.value = 0.08;
      var lg = c.createGain(); lg.gain.value = 0.1;
      lfo.connect(lg); lg.connect(wg.gain); lfo.start();
      src.start();
      /* pad: two detuned sines */
      var pg = c.createGain(); pg.gain.value = 0.05;
      var lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 500;
      [110, 164.8, 220.5].forEach(function (f, k) {
        var o = c.createOscillator(); o.type = "sine"; o.frequency.value = f;
        var g = c.createGain(); g.gain.value = k === 2 ? 0.35 : 0.6;
        o.connect(g); g.connect(lp); o.start();
      });
      lp.connect(pg); pg.connect(this.master);
    },
    enable: function () {
      if (!this.ctx) this.build();
      if (!this.ctx) return;
      if (this.ctx.state === "suspended") this.ctx.resume();
      this.on = true;
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.linearRampToValueAtTime(0.55, this.ctx.currentTime + 0.8);
    },
    disable: function () {
      this.on = false;
      if (this.ctx) this.master.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.3);
    },
    noiseBurst: function (dur, f0, f1, gain) {
      if (!this.on || !this.ctx) return;
      var c = this.ctx, len = Math.floor(c.sampleRate * dur);
      var b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var s = c.createBufferSource(); s.buffer = b;
      var f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = f0; f.Q.value = 0.8;
      f.frequency.linearRampToValueAtTime(f1, c.currentTime + dur);
      var g = c.createGain(); g.gain.value = gain;
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      s.connect(f); f.connect(g); g.connect(this.master); s.start();
    },
    tone: function (f0, f1, dur, gain, type) {
      if (!this.on || !this.ctx) return;
      var c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.type = type || "sine"; o.frequency.value = f0;
      if (f1) o.frequency.linearRampToValueAtTime(f1, c.currentTime + dur);
      g.gain.value = gain; g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      o.connect(g); g.connect(this.master); o.start(); o.stop(c.currentTime + dur + 0.03);
    },
    cue: function (k) {
      if (k === "sweep") this.noiseBurst(0.95, 180, 1400, 0.22);
      else if (k === "tick") this.tone(1500, 0, 0.03, 0.035, "square");
      else if (k === "open") { this.tone(220, 440, 0.35, 0.08); this.noiseBurst(0.4, 300, 900, 0.1); }
      else if (k === "close") { this.tone(440, 200, 0.3, 0.07); }
      else if (k === "switch") { this.noiseBurst(0.55, 1400, 260, 0.2); this.tone(520, 390, 0.3, 0.04); }
      else if (k === "snap") this.tone(880, 660, 0.12, 0.04);
    }
  };
  function paintSound() {
    elSound.textContent = audio.on ? "Sound: On" : "Sound: Off";
    elSound.setAttribute("aria-pressed", audio.on ? "true" : "false");
  }
  elSound.addEventListener("click", function () {
    if (audio.on) { audio.disable(); audio.muted = true; }
    else { audio.enable(); audio.muted = false; audio.cue("tick"); }
    paintSound();
  });
  var firstGesture = function () {
    if (!audio.started) {
      audio.started = true;
      if (!audio.muted && !audio.on) { audio.enable(); paintSound(); }
    }
  };
  window.addEventListener("pointerdown", firstGesture, { once: false });
  window.addEventListener("keydown", firstGesture);

  /* ── state ───────────────────────────────────────────────── */
  var state = {
    p: 0.0, vel: 0, prevP: 0, section: 0, uiSection: 0,
    sweep: null, snap: null, dossier: null, hovered: -1, intro: !reduceMotion, introT: 0, ready: false,
    blocks: [], shape: 0, switchT: 1, fromShape: 1, toShape: 0, burst: 0,
    stir: 0, cursor: [0, 0, 0], cursorVel: [0, 0, 0], prevCursor: null,
    pointer: { x: 0, y: 0, nx: 0, ny: 0 }, dragging: false, dragY: 0, dragMoved: 0, downX: 0, downY: 0
  };

  /* ── three.js ────────────────────────────────────────────── */
  var THREE = null, renderer, scene, camera, fog;
  var renderer2 = null;
  var rt, postMat, postScene, postCam;
  var towerG, towerMats = [], towerEdgeMat, towerEdges = [];
  var snowUni, snowPts, dustPts;
  var ringG, ringMats = [], ringGlow;
  var platG, statMesh, statUni, statGeo;
  var clock = { t: 0, last: 0 };
  var NDC_Z = 0;

  var POST_FRAG = [
    "uniform sampler2D tDiffuse; uniform float uTime, uAberr, uSweep, uGlitch; uniform vec2 uRes;",
    "varying vec2 vUv;",
    "float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }",
    "float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);",
    "  return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), f.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), f.x), f.y); }",
    "vec3 samp(vec2 uv, float shift){",
    "  vec2 d = uv - 0.5;",
    "  vec2 o = d * shift + vec2(shift * 0.35, 0.0);",
    "  float r = texture2D(tDiffuse, uv + o).r;",
    "  float g = texture2D(tDiffuse, uv).g;",
    "  float b = texture2D(tDiffuse, uv - o).b;",
    "  return vec3(r, g, b);",
    "}",
    "void main(){",
    "  vec2 uv = vUv;",
    "  float jag = (noise(vec2(uv.y * 18.0, 2.3)) - 0.5) * 0.18 + (noise(vec2(uv.y * 70.0, 9.1)) - 0.5) * 0.05;",
    "  float yj = uv.y + uv.x * -0.34 + jag;",
    "  float cut = mix(-0.45, 1.45, uSweep);",
    "  float covered = smoothstep(cut + 0.012, cut - 0.012, yj);",
    "  float edge = smoothstep(0.085, 0.0, abs(yj - cut));",
    "  // blocky glitch displacement inside the sheet",
    "  vec2 blk = floor(uv * vec2(30.0, 18.0));",
    "  float bh = hash(blk + floor(uTime * 26.0));",
    "  vec2 uv2 = uv + vec2((bh - 0.5) * 0.06, (hash(blk + 7.3) - 0.5) * 0.03) * covered * uGlitch;",
    "  float shift = uAberr + edge * 0.045 + uGlitch * 0.012 * covered;",
    "  vec3 base = samp(uv2, shift);",
    "  float fn = noise(uv * 8.0 + vec2(0.0, uTime * 0.15)) * 0.62 + noise(uv * 32.0) * 0.38;",
    "  vec3 ice = mix(vec3(0.55, 0.66, 0.80), vec3(0.93, 0.96, 1.0), fn);",
    "  ice += vec3(0.85, 0.25, -0.15) * edge * 0.45 + vec3(-0.2, 0.25, 0.9) * smoothstep(0.05, 0.0, abs(yj - cut - 0.05)) * 0.35;",
    "  vec3 col = mix(base, ice, covered);",
    "  col = mix(col, vec3(1.0), edge * 0.5);",
    "  col = col * 1.06 + 0.008 + (hash(uv * uRes + uTime) - 0.5) * 0.014;",
    "  col *= 1.0 - 0.22 * smoothstep(0.42, 0.95, length(vUv - 0.5));",
    "  gl_FragColor = vec4(col, 1.0);",
    "}"
  ].join("\n");

  function init() {
    renderer = new THREE.WebGLRenderer({ canvas: $("gl"), antialias: false, alpha: false, powerPreference: "high-performance" });
    renderer.setClearColor(0x162234, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);

    scene = new THREE.Scene();
    fog = new THREE.FogExp2(FOG_COL, 0.012);
    scene.fog = fog;
    camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 600);

    /* lights */
    var hemi = new THREE.HemisphereLight(0xC6D8EC, 0x16202E, 1.35); scene.add(hemi);
    var dir = new THREE.DirectionalLight(0xFFFFFF, 2.4); dir.position.set(24, 70, 50); scene.add(dir);
    var rim = new THREE.DirectionalLight(0x8AB6EA, 1.35); rim.position.set(-30, 24, -70); scene.add(rim);

    /* soft fog light behind the tower */
    (function () {
      var c = document.createElement("canvas"); c.width = c.height = 128;
      var x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(130,165,205,.55)"); g.addColorStop(0.45, "rgba(90,120,160,.22)"); g.addColorStop(1, "rgba(60,80,110,0)");
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      sp.scale.set(230, 230, 1); sp.position.set(6, 38, -64);
      scene.add(sp);
    })();

    buildMountainCity();
    buildTower();
    buildSnow();
    buildBlocks();
    buildRing();
    buildPlatformAndStatue();

    /* post pipeline */
    rt = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, { depthBuffer: true });
    postMat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: rt.texture }, uTime: { value: 0 }, uAberr: { value: 0.0016 },
        uSweep: { value: 0 }, uGlitch: { value: 0 }, uRes: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) }
      },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: POST_FRAG
    });
    postScene = new THREE.Scene();
    postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));

    /* events */
    window.addEventListener("resize", resize);
    bindInput();
    paintSound();
    initTminus();

    state.ready = true;
    clock.last = performance.now();

    if (!state.intro) finishIntroVisuals();

    /* deep link → skip the intro */
    var deep = parseHash();
    if (deep) {
      state.intro = false;
      skipIntroUi();
      openDossier(deep, true);
    } else {
      runIntro();
    }
    requestAnimationFrame(loop);
  }

  /* ── build: mountain + city ──────────────────────────────── */
  function buildMountainCity() {
    var mMat = new THREE.MeshStandardMaterial({ color: 0x3A4A64, roughness: 0.85, metalness: 0.05, flatShading: true });
    var mound = new THREE.Mesh(new THREE.ConeGeometry(30, 12, 9, 1), mMat);
    mound.position.y = 2.4; mound.rotation.y = 0.4; scene.add(mound);
    var ridge2 = new THREE.Mesh(new THREE.ConeGeometry(24, 9, 7, 1), mMat);
    ridge2.position.set(26, 1.6, -14); ridge2.rotation.y = 1.2; scene.add(ridge2);
    var ridge3 = new THREE.Mesh(new THREE.ConeGeometry(20, 7, 6, 1), mMat);
    ridge3.position.set(-24, 1.2, 10); ridge3.rotation.y = 0.2; scene.add(ridge3);

    /* city blocks */
    var geo = new THREE.BoxGeometry(1, 1, 1);
    var mat = new THREE.MeshStandardMaterial({ color: 0x33445E, roughness: 0.7, metalness: 0.15, flatShading: true });
    var count = window.innerWidth < 760 ? 70 : 150;
    var inst = new THREE.InstancedMesh(geo, mat, count);
    var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
    var lightPos = [], lightCol = [];
    for (var i = 0; i < count; i++) {
      var a = Math.random() * TAU, r = 20 + Math.pow(Math.random(), 0.7) * 82;
      var x = Math.cos(a) * r, z = Math.sin(a) * r;
      var w = 2.5 + Math.random() * 4, d = 2.5 + Math.random() * 4, h = 2.5 + Math.random() * (r < 45 ? 9 : 14);
      v.set(x, h / 2 - 0.5, z); s.set(w, h, d);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.round(Math.random() * 3) * Math.PI / 2);
      m4.compose(v, q, s); inst.setMatrixAt(i, m4);
      if (Math.random() < 0.55) {
        for (var k = 0; k < 2; k++) {
          lightPos.push(x + (Math.random() - 0.5) * w * 0.5, h * (0.35 + Math.random() * 0.5), z + (Math.random() - 0.5) * d * 0.5);
          var warm = Math.random() < 0.4;
          lightCol.push(warm ? 1.0 : 0.75, warm ? 0.82 : 0.88, warm ? 0.55 : 1.0);
        }
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    scene.add(inst);

    var lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(lightPos, 3));
    lg.setAttribute("color", new THREE.Float32BufferAttribute(lightCol, 3));
    dustPts = new THREE.Points(lg, new THREE.PointsMaterial({
      size: 0.5, vertexColors: true, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, fog: true
    }));
    scene.add(dustPts);
  }

  /* ── build: tower (with wireframe intro edges) ───────────── */
  function addEdges(mesh, geos) {
    var eg = new THREE.EdgesGeometry(mesh.geometry, 20);
    var pos = eg.attributes.position;
    var scatter = new Float32Array(pos.count * 3);
    for (var i = 0; i < pos.count; i++) {
      var rx = hash(i * 3.1 + mesh.id) - 0.5, ry = hash(i * 5.7 + mesh.id) - 0.5, rz = hash(i * 9.3 + mesh.id) - 0.5;
      var len = 10 + hash(i * 1.7 + mesh.id) * 34;
      scatter[i * 3] = rx * len; scatter[i * 3 + 1] = ry * len; scatter[i * 3 + 2] = rz * len;
    }
    eg.setAttribute("aScatter", new THREE.BufferAttribute(scatter, 3));
    var lines = new THREE.LineSegments(eg, towerEdgeMat);
    lines.position.copy(mesh.position); lines.rotation.copy(mesh.rotation); lines.scale.copy(mesh.scale);
    towerG.add(lines);
    towerEdges.push(lines);
    void geos;
  }

  function buildTower() {
    towerG = new THREE.Group();
    towerG.position.set(0, 5.2, 0);
    var bodyMat = new THREE.MeshStandardMaterial({ color: 0xA8C2DC, roughness: 0.3, metalness: 0.35, flatShading: true, transparent: true, opacity: 0, emissive: 0x16283C, emissiveIntensity: 0.6 });
    var seamMat = new THREE.MeshBasicMaterial({ color: 0xDCEFFF, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    towerMats = [bodyMat, seamMat];
    towerEdgeMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uBuild: { value: 0 }, uOpacity: { value: 1 } },
      vertexShader: "attribute vec3 aScatter; uniform float uBuild; void main(){ vec3 p = position + aScatter * (1.0 - uBuild); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }",
      fragmentShader: "uniform float uOpacity; void main(){ gl_FragColor = vec4(0.80, 0.90, 1.0, uOpacity); }"
    });

    function box(w, h, d, x, y, z, mat) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); towerG.add(m); addEdges(m); return m;
    }
    box(17, 6, 17, 0, 3, 0, bodyMat);
    box(13, 2.6, 13, 0, 7.3, 0, bodyMat);
    var y = 8.6;
    for (var i = 0; i < 8; i++) {
      box(9.4, 5.0, 9.4, 0, y + 2.5, 0, bodyMat);
      var cap = new THREE.Mesh(new THREE.CylinderGeometry(8.0, 6.6, 1.7, 4, 1), bodyMat);
      cap.rotation.y = Math.PI / 4; cap.position.y = y + 5.85; towerG.add(cap); addEdges(cap);
      var seam = new THREE.Mesh(new THREE.BoxGeometry(10.1, 0.14, 10.1), seamMat);
      seam.position.y = y + 0.45; towerG.add(seam);
      var seam2 = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.12, 7.6), seamMat);
      seam2.position.y = y + 6.8; towerG.add(seam2);
      y += 6.9;
    }
    var spire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.8, 16, 6), bodyMat);
    spire.position.y = y + 8; towerG.add(spire); addEdges(spire);
    var tip = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8), seamMat);
    tip.position.y = y + 16.1; towerG.add(tip);
    scene.add(towerG);
  }

  /* ── build: snow ─────────────────────────────────────────── */
  function buildSnow() {
    var N = window.innerWidth < 760 ? 500 : 1100;
    var pos = new Float32Array(N * 3), seed = new Float32Array(N);
    for (var i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 110;
      pos[i * 3 + 1] = Math.random() * 72;
      pos[i * 3 + 2] = -110 + Math.random() * 150;
      seed[i] = Math.random();
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    snowUni = { uTime: { value: 0 }, uOpacity: { value: 0 }, uPR: { value: renderer.getPixelRatio() } };
    snowPts = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: snowUni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: [
        "uniform float uTime, uPR; attribute float aSeed; varying float vA;",
        "void main(){",
        "  vec3 p = position;",
        "  p.y = mod(p.y - uTime * (1.2 + aSeed * 1.6), 72.0);",
        "  p.x += sin(uTime * 0.4 + aSeed * 30.0) * 1.6;",
        "  p.z += cos(uTime * 0.3 + aSeed * 22.0) * 1.2;",
        "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
        "  gl_Position = projectionMatrix * mv;",
        "  vA = 0.35 + aSeed * 0.5;",
        "  gl_PointSize = (1.0 + aSeed * 2.0) * uPR * (26.0 / max(4.0, -mv.z));",
        "}"
      ].join("\n"),
      fragmentShader: "uniform float uOpacity; varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); gl_FragColor = vec4(0.86, 0.92, 1.0, smoothstep(0.5, 0.0, d) * vA * uOpacity); }"
    }));
    scene.add(snowPts);
  }

  /* ── build: the two ice blocks ───────────────────────────── */
  function buildBlocks() {
    var defs = [
      { key: "nine-days", x: -2.9, y: 8.7, w: 2.6, h: 3.9, d: 1.7, rot: 0.28, spin: 0.16, phase: 0.4 },
      { key: "anniversary", x: 2.9, y: 8.1, w: 3.2, h: 2.8, d: 2.0, rot: -0.34, spin: -0.13, phase: 2.1 }
    ];
    defs.forEach(function (df, i) {
      var g = new THREE.Group();
      var mat = new THREE.MeshPhysicalMaterial({
        color: 0xA6C4E2, roughness: 0.16, metalness: 0.0, transparent: true, opacity: 0.6,
        emissive: 0x1A3350, emissiveIntensity: 0.9, clearcoat: 0.9, clearcoatRoughness: 0.25, flatShading: false
      });
      var box = new THREE.Mesh(new THREE.BoxGeometry(df.w, df.h, df.d), mat);
      g.add(box);
      var eg = new THREE.EdgesGeometry(box.geometry);
      var edgeMat = new THREE.LineBasicMaterial({ color: 0xD9EBFB, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
      g.add(new THREE.LineSegments(eg, edgeMat));
      /* crystal specks inside */
      var n = 260, cp = new Float32Array(n * 3), cs = new Float32Array(n);
      for (var k = 0; k < n; k++) {
        cp[k * 3] = (Math.random() - 0.5) * df.w * 0.86;
        cp[k * 3 + 1] = (Math.random() - 0.5) * df.h * 0.86;
        cp[k * 3 + 2] = (Math.random() - 0.5) * df.d * 0.86;
        cs[k] = Math.random();
      }
      var cg = new THREE.BufferGeometry();
      cg.setAttribute("position", new THREE.BufferAttribute(cp, 3));
      cg.setAttribute("aSeed", new THREE.BufferAttribute(cs, 1));
      var cMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
        uniforms: { uTime: { value: 0 }, uLift: { value: 0 }, uPR: { value: renderer.getPixelRatio() } },
        vertexShader: [
          "uniform float uTime, uLift, uPR; attribute float aSeed; varying float vA;",
          "void main(){",
          "  vec3 p = position;",
          "  p += vec3(sin(uTime * 0.7 + aSeed * 20.0), cos(uTime * 0.6 + aSeed * 17.0), sin(uTime * 0.5 + aSeed * 13.0)) * 0.06;",
          "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
          "  gl_Position = projectionMatrix * mv;",
          "  vA = 0.35 + aSeed * 0.6 + uLift * 0.4;",
          "  gl_PointSize = (1.0 + aSeed * 2.2) * uPR * (15.0 / max(2.0, -mv.z));",
          "}"
        ].join("\n"),
        fragmentShader: "varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); gl_FragColor = vec4(0.8, 0.9, 1.0, smoothstep(0.5, 0.0, d) * vA); }"
      });
      g.add(new THREE.Points(cg, cMat));
      g.position.set(df.x, df.y, BLOCK_Z);
      g.rotation.y = df.rot;
      scene.add(g);
      state.blocks.push({ key: df.key, g: g, mat: mat, edgeMat: edgeMat, cMat: cMat, base: [df.x, df.y, BLOCK_Z], rot: df.rot, spin: df.spin, phase: df.phase, lift: 0, hover: 0 });
    });
  }

  /* ── build: ring gate ────────────────────────────────────── */
  function buildRing() {
    ringG = new THREE.Group();
    ringG.position.set(0, 9.2, RING_Z);
    var mat = new THREE.MeshBasicMaterial({ color: 0xCFE6FF, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
    var torus = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.1, 6, 80), mat);
    ringG.add(torus); ringMats.push(mat);
    for (var i = 0; i < 12; i++) {
      var a = (i / 12) * TAU;
      var arc = new THREE.Mesh(new THREE.TorusGeometry(5.2 + (hash(i * 3.1) - 0.5) * 0.5, 0.055, 5, 10, 0.32), mat);
      arc.rotation.z = a;
      arc.position.z = (hash(i * 5.3) - 0.5) * 1.6;
      ringG.add(arc);
    }
    /* soft glow disc */
    var c = document.createElement("canvas"); c.width = c.height = 128;
    var x = c.getContext("2d"), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(190,220,255,.55)"); gr.addColorStop(0.5, "rgba(140,180,230,.2)"); gr.addColorStop(1, "rgba(140,180,230,0)");
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    var tex = new THREE.CanvasTexture(c);
    ringGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    ringGlow.scale.set(26, 26, 1);
    ringG.add(ringGlow);
    scene.add(ringG);
  }

  /* ── build: platform + particle statue ───────────────────── */
  function buildPlatformAndStatue() {
    platG = new THREE.Group();
    platG.position.set(0, 3.4, PLAT_Z);
    var base = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.8, 0.6, 48), new THREE.MeshStandardMaterial({ color: 0x2A3648, roughness: 0.4, metalness: 0.5, flatShading: true }));
    platG.add(base);
    var rim = new THREE.Mesh(new THREE.TorusGeometry(4.32, 0.05, 5, 80), new THREE.MeshBasicMaterial({ color: 0xCFE6FF, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.32; platG.add(rim);
    (function () {
      var c = document.createElement("canvas"); c.width = c.height = 128;
      var x = c.getContext("2d"), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, "rgba(120,160,215,.5)"); gr.addColorStop(0.5, "rgba(70,100,150,.2)"); gr.addColorStop(1, "rgba(50,70,110,0)");
      x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
      var glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      glow.scale.set(34, 34, 1); glow.position.set(0, 5.2, -3);
      platG.add(glow);
    })();
    var inner = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.03, 5, 64), rim.material);
    inner.rotation.x = Math.PI / 2; inner.position.y = 0.33; platG.add(inner);
    scene.add(platG);

    /* shapes sampled from 2D drawings */
    var isSmall = window.innerWidth < 760;
    var COUNT = isSmall ? 6500 : 15000;
    var A = sampleShape(drawTaipei, COUNT);
    var B = sampleShape(drawTower101, COUNT);
    var C = sampleShape(drawHeart, COUNT);
    var seed = new Float32Array(COUNT);
    for (var i = 0; i < COUNT; i++) seed[i] = hash(i * 1.37 + 4.2);

    statGeo = new THREE.BufferGeometry();
    statGeo.setAttribute("position", new THREE.BufferAttribute(A, 3));
    statGeo.setAttribute("aPosB", new THREE.BufferAttribute(B, 3));
    statGeo.setAttribute("aPosC", new THREE.BufferAttribute(C, 3));
    statGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    statGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 8);

    statUni = {
      uTime: { value: 0 }, uSwitch: { value: 1 }, uBurst: { value: 0 }, uRot: { value: 0 },
      uFromW: { value: new THREE.Vector3(1, 0, 0) }, uToW: { value: new THREE.Vector3(1, 0, 0) },
      uCursor: { value: new THREE.Vector3(99, 99, 99) }, uCursorVel: { value: new THREE.Vector3() },
      uStir: { value: 0 }, uPixelRatio: { value: renderer.getPixelRatio() }, uOpacity: { value: 0 }
    };
    var mat = new THREE.ShaderMaterial({
      uniforms: statUni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: [
        "uniform float uTime, uSwitch, uBurst, uRot, uStir, uPixelRatio, uOpacity;",
        "uniform vec3 uFromW, uToW, uCursor, uCursorVel;",
        "attribute vec3 aPosB, aPosC; attribute float aSeed;",
        "varying float vGlow;",
        "void main(){",
        "  vec3 p0 = position * uFromW.x + aPosB * uFromW.y + aPosC * uFromW.z;",
        "  vec3 p1 = position * uToW.x + aPosB * uToW.y + aPosC * uToW.z;",
        "  float k = smoothstep(aSeed * 0.35, 0.55 + aSeed * 0.4, uSwitch);",
        "  vec3 p = mix(p0, p1, k);",
        "  vec3 dirB = normalize(p + vec3(sin(aSeed * 43.0), cos(aSeed * 37.0), sin(aSeed * 29.0)) + 0.001);",
        "  p += dirB * uBurst * (0.5 + aSeed * 1.6);",
        "  float c = cos(uRot), s = sin(uRot);",
        "  p = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c);",
        "  p += vec3(sin(uTime * 1.1 + aSeed * 30.0), cos(uTime * 0.9 + aSeed * 23.0), sin(uTime * 0.7 + aSeed * 17.0)) * 0.03;",
        "  vec3 d = p - uCursor; float fall = smoothstep(2.6, 0.0, length(d));",
        "  p += normalize(d + 0.001) * fall * uStir * 1.5 + uCursorVel * fall * 2.4;",
        "  vGlow = 0.5 + fall * uStir * 1.8 + uBurst * 0.9;",
        "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
        "  gl_Position = projectionMatrix * mv;",
        "  gl_PointSize = (1.15 + aSeed * 1.9) * uPixelRatio * (15.0 / max(2.0, -mv.z));",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform float uOpacity; varying float vGlow;",
        "void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); float a = smoothstep(0.5, 0.04, d);",
        "  gl_FragColor = vec4(vec3(0.85, 0.91, 1.0) * min(1.7, vGlow), a * 0.85 * uOpacity); }"
      ].join("\n")
    });
    statMesh = new THREE.Points(statGeo, mat);
    statMesh.position.set(0, 8.6, PLAT_Z);
    scene.add(statMesh);
  }

  function drawTaipei(x, S) {
    x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
    x.font = "900 " + Math.round(S * 0.44) + "px 'Noto Sans TC','Microsoft YaHei','PingFang TC',sans-serif";
    x.fillText("台北", S / 2, S * 0.52);
  }
  function drawTower101(x, S) {
    x.fillStyle = "#fff";
    var cx = S / 2, y = S * 0.84;
    x.beginPath(); x.moveTo(cx - S * 0.13, S * 0.92); x.lineTo(cx - S * 0.07, y); x.lineTo(cx + S * 0.07, y); x.lineTo(cx + S * 0.13, S * 0.92); x.closePath(); x.fill();
    for (var i = 0; i < 5; i++) {
      var w = S * (0.105 - i * 0.013);
      x.fillRect(cx - w, y - S * 0.1, w * 2, S * 0.085); y -= S * 0.1;
      var w2 = w + S * 0.022;
      x.fillRect(cx - w2, y - S * 0.018, w2 * 2, S * 0.02); y -= S * 0.02;
    }
    x.fillRect(cx - S * 0.008, y - S * 0.13, S * 0.016, S * 0.14);
  }
  function drawHeart(x, S) {
    x.fillStyle = "#fff";
    var cx = S / 2, cy = S * 0.52, r = S * 0.32;
    x.beginPath();
    x.moveTo(cx, cy + r * 0.95);
    x.bezierCurveTo(cx - r * 1.5, cy - r * 0.3, cx - r * 0.72, cy - r * 1.35, cx, cy - r * 0.5);
    x.bezierCurveTo(cx + r * 0.72, cy - r * 1.35, cx + r * 1.5, cy - r * 0.3, cx, cy + r * 0.95);
    x.fill();
  }
  function sampleShape(drawFn, n) {
    var S = 256, c = document.createElement("canvas");
    c.width = c.height = S;
    var x = c.getContext("2d");
    x.fillStyle = "#000"; x.fillRect(0, 0, S, S);
    drawFn(x, S);
    var d = x.getImageData(0, 0, S, S).data;
    var px = [];
    for (var yy = 0; yy < S; yy += 1) for (var xx = 0; xx < S; xx += 1) {
      if (d[(yy * S + xx) * 4] > 110) px.push(xx, yy);
    }
    var total = px.length / 2;
    var out = new Float32Array(n * 3);
    var scale = 6.4 / S;
    for (var i = 0; i < n; i++) {
      var pick = total ? Math.floor(Math.random() * total) : 0;
      var qx = px[pick * 2] !== undefined ? px[pick * 2] : S / 2;
      var qy = px[pick * 2 + 1] !== undefined ? px[pick * 2 + 1] : S / 2;
      out[i * 3] = (qx - S / 2) * scale + (Math.random() - 0.5) * 0.1;
      out[i * 3 + 1] = (S / 2 - qy) * scale + (Math.random() - 0.5) * 0.1;
      out[i * 3 + 2] = (Math.random() - 0.5) * 0.8;
    }
    return out;
  }

  /* ── intro ───────────────────────────────────────────────── */
  function finishIntroVisuals() {
    state.introComplete = true;
    if (towerMats.length) { towerMats[0].opacity = 1; towerMats[1].opacity = 0.85; }
    if (towerEdgeMat) { towerEdgeMat.uniforms.uBuild.value = 1; towerEdgeMat.uniforms.uOpacity.value = 0; }
    if (snowUni) snowUni.uOpacity.value = 1;
    if (statUni) statUni.uOpacity.value = 1;
  }
  function skipIntroUi() {
    elLoad.classList.add("is-done");
    elBlks.forEach(function (b, i) {
      var spans = b.querySelectorAll(".scr");
      spans.forEach(function (s) { if (!s.dataset.orig) s.dataset.orig = s.textContent; s.textContent = s.dataset.orig; });
    });
    doc.classList.add("is-ready");
    finishIntroVisuals();
  }

  function runIntro() {
    elPct.textContent = "00";
    var t0 = performance.now();
    (function tickCount() {
      var p = Math.min(1, (performance.now() - t0) / 900);
      elPct.textContent = ("0" + Math.round(p * 100)).slice(-3);
      elNote.textContent = p < 0.4 ? "// loading ice" : p < 0.75 ? "// assembling tower" : "// freezing fog";
      if (p < 1) requestAnimationFrame(tickCount);
    })();
    setTimeout(function () { elLoad.classList.add("is-done"); }, 950);
    setTimeout(function () {
      doc.classList.add("is-ready");
      var els = [elLogo, elManifesto, elS1, elS3, elSound, elHint];
      els.forEach(function (e, i) { if (e) e.style.transitionDelay = (i * 0.12) + "s"; if (e) e.classList.add("ui-reveal"); });
    }, 1250);
    state.introT2 = 0; /* seconds of 3D intro elapsed */
  }

  /* ── scroll / input ──────────────────────────────────────── */
  function bindInput() {
    window.addEventListener("wheel", function (e) {
      if (state.dossier) return;
      e.preventDefault();
      state.vel += e.deltaY * 0.0016;
      state.vel = clamp(state.vel, -0.9, 0.9);
      state.snap = null;
    }, { passive: false });

    window.addEventListener("pointermove", function (e) {
      state.pointer.x = e.clientX; state.pointer.y = e.clientY;
      state.pointer.nx = (e.clientX / window.innerWidth - 0.5) * 2;
      state.pointer.ny = (e.clientY / window.innerHeight - 0.5) * 2;
      if (state.dragging && !state.dossier) {
        var dy = e.clientY - state.dragY;
        state.dragY = e.clientY;
        state.dragMoved += Math.abs(dy);
        state.vel += -dy * 0.0042;
        state.vel = clamp(state.vel, -0.9, 0.9);
        state.snap = null;
      }
    }, { passive: true });

    window.addEventListener("pointerdown", function (e) {
      if (state.dossier) return;
      if (e.target.closest && e.target.closest("button,a,.blk,.dossier,.sel")) return;
      state.dragging = true; state.dragY = e.clientY; state.dragMoved = 0;
      state.downX = e.clientX; state.downY = e.clientY;
    });
    window.addEventListener("pointerup", function (e) {
      var wasDrag = state.dragging;
      state.dragging = false;
      if (state.dossier || !wasDrag) return;
      if (state.dragMoved < 7 && e.target && (e.target.id === "gl" || e.target === document.body)) {
        if (state.hovered >= 0) openDossier(state.blocks[state.hovered].key);
      }
    });
    window.addEventListener("pointercancel", function () { state.dragging = false; });

    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { if (state.dossier) closeDossier(); return; }
      if (state.dossier) return;
      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") { e.preventDefault(); state.vel += 0.34; state.snap = null; }
      else if (e.key === "ArrowUp" || e.key === "PageUp") { e.preventDefault(); state.vel -= 0.34; state.snap = null; }
      else if (e.key === "ArrowRight") { if (state.uiSection === 2) switchShape(1); }
      else if (e.key === "ArrowLeft") { if (state.uiSection === 2) switchShape(-1); }
    });

    elLogo.addEventListener("click", function () {
      if (state.dossier) { closeDossier(); }
      state.p = 0; state.vel = 0; state.snap = null;
    });
    elBlks.forEach(function (b) {
      b.addEventListener("click", function () { openDossier(b.dataset.key); });
      b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDossier(b.dataset.key); } });
      b.addEventListener("pointerenter", function () { audio.cue("tick"); });
    });
    elPrev.addEventListener("click", function () { switchShape(-1); });
    elNext.addEventListener("click", function () { switchShape(1); });
    elClose.addEventListener("click", function () { closeDossier(); });
    window.addEventListener("popstate", function () {
      var k = parseHash();
      if (k) openDossier(k, true); else if (state.dossier) closeDossier(true);
    });
  }

  /* touch swipe for shape switch */
  var touchX = null;
  window.addEventListener("touchstart", function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  window.addEventListener("touchend", function (e) {
    if (touchX === null || state.dossier) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50 && state.uiSection === 2) switchShape(dx < 0 ? 1 : -1);
    touchX = null;
  }, { passive: true });

  /* ── routing / dossier ───────────────────────────────────── */
  function parseHash() {
    var m = (location.hash || "").match(/^#\/dossier\/([a-z-]+)/);
    return m && DOSSIERS[m[1]] ? m[1] : null;
  }
  function openDossier(key, instant) {
    if (!DOSSIERS[key] || state.dossier === key) return;
    state.dossier = key; state.vel = 0;
    elDossierBody.innerHTML = DOSSIERS[key];
    elDossier.hidden = false;
    elDossierBody.scrollTop = 0;
    if (instant) elDossier.classList.add("is-open");
    else requestAnimationFrame(function () { elDossier.classList.add("is-open"); });
    if (location.hash !== "#/dossier/" + key) {
      try { history.pushState(null, "", "#/dossier/" + key); } catch (e) { location.hash = "#/dossier/" + key; }
    }
    audio.cue("open");
  }
  function closeDossier(instant) {
    if (!state.dossier) return;
    state.dossier = null;
    elDossier.classList.remove("is-open");
    setTimeout(function () { if (!state.dossier) elDossier.hidden = true; }, instant ? 0 : 560);
    try { history.pushState(null, "", location.pathname + location.search); } catch (e) { location.hash = ""; }
    audio.cue("close");
  }

  /* ── scramble labels ─────────────────────────────────────── */
  var SCRAMBLE = "01/\\[]{}<>*#%&ABCDEFXYZ—";
  function scrambleBlock(idx) {
    var el = elBlks[idx];
    if (!el) return;
    el.querySelectorAll(".scr").forEach(function (span, k) {
      if (!span.dataset.orig) span.dataset.orig = span.textContent;
      var target = span.dataset.orig;
      var start = performance.now() + k * 90;
      var dur = 620;
      if (span.dataset.animating === "1") return;
      span.dataset.animating = "1";
      (function step() {
        var now = performance.now();
        if (now < start) { requestAnimationFrame(step); return; }
        var t = clamp((now - start) / dur, 0, 1);
        var out = "";
        for (var i = 0; i < target.length; i++) {
          if (target[i] === " ") { out += " "; continue; }
          var thr = i / target.length;
          if (t > thr * 0.9 + 0.1) out += target[i];
          else out += SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)];
        }
        span.textContent = out;
        if (t < 1) requestAnimationFrame(step);
        else { span.textContent = target; span.dataset.animating = ""; }
      })();
    });
  }

  /* ── T-minus ─────────────────────────────────────────────── */
  function initTminus() {
    var arrival = new Date("2027-03-27T14:10:00+08:00").getTime();
    var depart = new Date("2027-04-04T15:10:00+08:00").getTime();
    var now = Date.now();
    var txt;
    if (now < arrival) txt = "T-" + Math.ceil((arrival - now) / 86400000) + " DAYS";
    else if (now <= depart) txt = "T-00 · IN TAIPEI";
    else txt = "T+ DONE · 2027";
    if (elTminus) elTminus.textContent = txt;
  }

  /* ── transitions & scroll update ─────────────────────────── */
  function triggerSweep(fromSec, toSec, oldEdge) {
    state.sweep = { t: 0, dur: reduceMotion ? 0.45 : 1.05, oldEdge: oldEdge, from: fromSec, to: toSec };
    audio.cue("sweep");
    glitchDom();
  }
  function glitchDom() {
    [elManifesto, elS1, elLogoTarget, elBlk0, elBlk1, elHint].forEach(function (el) {
      if (!el) return;
      el.classList.remove("glitching");
      void el.offsetWidth;
      el.classList.add("glitching");
      setTimeout(function () { el.classList.remove("glitching"); }, 620);
    });
  }
  var elLogoTarget = elLogo;

  function updateScroll(dt) {
    var p = state.p;
    if (state.snap) {
      state.snap.t += dt;
      var k = clamp(state.snap.t / state.snap.dur, 0, 1);
      state.p = lerp(state.snap.from, state.snap.to, easeInOut(k));
      if (k >= 1) { state.p = state.snap.to; state.snap = null; }
    } else if (!state.dossier) {
      state.vel *= Math.exp(-dt * 3.1);
      if (Math.abs(state.vel) < 0.002) state.vel = 0;
      state.p += state.vel * dt;
      /* idle snap to nearest boundary */
      if (state.vel === 0) {
        var best = null, bestD = 0.05;
        [0, BOUNDS[0], BOUNDS[1], 1].forEach(function (b) {
          var d = Math.abs(state.p - b);
          if (d < bestD && d > 0.0005) { bestD = d; best = b; }
        });
        if (best !== null) { state.snap = { from: state.p, to: best, t: 0, dur: reduceMotion ? 0.3 : 0.95 }; audio.cue("snap"); }
      }
    }
    /* wrap */
    if (state.p >= 1) state.p -= 1;
    if (state.p < 0) state.p += 1;

    /* boundary crossing → sweep */
    var prev = p, cur = state.p;
    if (prev !== cur) {
      var cross = null;
      if (prev < BOUNDS[0] && cur >= BOUNDS[0]) cross = { a: 0, b: 1, up: true };
      else if (prev >= BOUNDS[0] && cur < BOUNDS[0]) cross = { a: 1, b: 0, up: false };
      else if (prev < BOUNDS[1] && cur >= BOUNDS[1]) cross = { a: 1, b: 2, up: true };
      else if (prev >= BOUNDS[1] && cur < BOUNDS[1]) cross = { a: 2, b: 1, up: false };
      else if (prev > cur && (prev - cur) > 0.5) cross = { a: 2, b: 0, up: true, wrapFwd: true };
      else if (cur > prev && (cur - prev) > 0.5) cross = { a: 0, b: 2, up: false, wrapBack: true };
      if (cross && (!state.sweep || state.sweep.t > 0.6)) {
        var oldEdge;
        if (cross.wrapFwd) oldEdge = 0.9999;
        else if (cross.wrapBack) oldEdge = 0.0001;
        else if (cross.up) oldEdge = cross.a === 0 ? BOUNDS[0] - 0.0005 : BOUNDS[1] - 0.0005;
        else oldEdge = cross.a === 1 ? BOUNDS[0] + 0.0005 : BOUNDS[1] + 0.0005;
        triggerSweep(cross.a, cross.b, oldEdge);
      }
    }

    /* sweep progress */
    if (state.sweep) {
      state.sweep.t += dt / state.sweep.dur;
      if (state.sweep.t >= 1) state.sweep = null;
    }
  }

  function camPose(p) {
    var pose;
    if (p < BOUNDS[0]) {
      var s = p / BOUNDS[0], e = easeInOut(s);
      pose = { pos: lerp3([0, 33, 104], [7, 30, 88], e), look: lerp3([0, 39, 0], [0, 41, 0], e), fov: 42, density: 0.011 };
    } else if (p < BOUNDS[1]) {
      var s2 = (p - BOUNDS[0]) / (BOUNDS[1] - BOUNDS[0]), e2 = easeInOut(s2);
      pose = { pos: lerp3([0, 8.4, -16.5], [-1.6, 8.7, -22.5], e2), look: [0, 8.2, BLOCK_Z], fov: 40, density: 0.024 };
    } else {
      var s3 = (p - BOUNDS[1]) / (1 - BOUNDS[1]);
      if (s3 < 0.55) {
        var e3 = easeInOut(s3 / 0.55);
        pose = { pos: lerp3([0, 9.4, -50], [0, 8.9, -75.5], e3), look: lerp3([0, 9.2, RING_Z], [0, 8.4, PLAT_Z], e3), fov: 42, density: 0.018 };
      } else {
        var e4 = easeInOut((s3 - 0.55) / 0.45);
        pose = { pos: lerp3([0, 8.9, -75.5], [0, 8.5, -78.6], e4), look: [0, 8.4, PLAT_Z], fov: 42, density: 0.018 };
      }
    }
    return pose;
  }

  /* ── particle shapes ─────────────────────────────────────── */
  var SHAPE_NAMES = ["台北", "101", "♥"];
  function switchShape(dir) {
    if (state.switchT < 1) return;
    state.fromShape = state.shape;
    state.toShape = (state.shape + dir + 3) % 3;
    state.shape = state.toShape;
    state.switchT = 0;
    var wf = [0, 0, 0], wt = [0, 0, 0];
    wf[state.fromShape] = 1; wt[state.toShape] = 1;
    statUni.uFromW.value.set(wf[0], wf[1], wf[2]);
    statUni.uToW.value.set(wt[0], wt[1], wt[2]);
    elFrames.forEach(function (f, i) { f.classList.toggle("is-on", i === state.shape); });
    elS3Read.textContent = "SHAPE_0" + (state.shape + 1) + " // " + SHAPE_NAMES[state.shape] + " · MOVE THE CURSOR TO STIR";
    audio.cue("switch");
  }

  /* ── resize ──────────────────────────────────────────────── */
  function resize() {
    if (!renderer) return;
    var w = window.innerWidth, h = window.innerHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h);
    rt.setSize(Math.round(w * dpr), Math.round(h * dpr));
    postMat.uniforms.uRes.value.set(w * dpr, h * dpr);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    if (snowUni) snowUni.uPR.value = renderer.getPixelRatio();
    if (statUni) statUni.uPixelRatio.value = renderer.getPixelRatio();
  }

  /* ── main loop ───────────────────────────────────────────── */
  var tmpV = null, tmpV2 = null;
  function frame(now) {
    if (!THREE || !state.ready) return;
    var dt = Math.min(0.05, (now - clock.last) / 1000);
    clock.last = now;
    clock.t += dt;
    var t = clock.t;

    /* ── intro timing ── */
    if (state.intro && !state.introComplete) {
      state.introT2 = (state.introT2 || 0) + dt;
      var it = state.introT2;
      if (towerEdgeMat) {
        towerEdgeMat.uniforms.uBuild.value = easeOut(clamp(it / 1.35, 0, 1));
        towerEdgeMat.uniforms.uOpacity.value = 1 - clamp((it - 1.5) / 0.8, 0, 1);
      }
      if (snowUni) snowUni.uOpacity.value = clamp((it - 0.6) / 1.0, 0, 1);
      var sol = clamp((it - 1.5) / 0.9, 0, 1);
      towerMats[0].opacity = sol;
      towerMats[1].opacity = sol * 0.85;
      if (statUni) statUni.uOpacity.value = clamp((it - 1.2) / 1.0, 0, 1);
      if (it > 2.5) state.introComplete = true;
    }

    /* ── scroll & sweeps ── */
    updateScroll(dt);
    var p = state.p;
    var sec = sectionOf(p);

    /* camera pose (held at old section edge until the ice sheet covers) */
    var camP = p;
    if (state.sweep && state.sweep.t < 0.45) camP = state.sweep.oldEdge;
    var pose = camPose(camP);
    var px = state.pointer.nx * 1.6, py = -state.pointer.ny * 1.1;
    var camY = pose.pos[1] + (state.intro && !state.introComplete ? (1 - easeOut(clamp((state.introT2 || 0) / 1.6, 0, 1))) * 14 : 0);
    var camZ = pose.pos[2] + (state.intro && !state.introComplete ? (1 - easeOut(clamp((state.introT2 || 0) / 1.6, 0, 1))) * 48 : 0);
    camera.position.set(pose.pos[0] + px, camY + py * 0.4, camZ);
    camera.fov = pose.fov; camera.updateProjectionMatrix();
    camera.lookAt(pose.look[0] + px * 0.8, pose.look[1] + py * 0.5, pose.look[2]);

    /* fog: stronger fog during a sweep */
    var targetDensity = pose.density + (state.sweep ? 0.09 * Math.sin(Math.PI * state.sweep.t) : 0);
    fog.density += (targetDensity - fog.density) * Math.min(1, dt * 6);

    /* ── block hover (pointer → plane z = BLOCK_Z) ── */
    var hovered = -1;
    if (sec === 1 && !state.dossier && tmpV) {
      tmpV.set(state.pointer.nx, -state.pointer.ny, 0.5).unproject(camera);
      tmpV.sub(camera.position).normalize();
      var tt = (BLOCK_Z - camera.position.z) / tmpV.z;
      var hx = camera.position.x + tmpV.x * tt, hy = camera.position.y + tmpV.y * tt;
      var bestD = 2.3;
      state.blocks.forEach(function (b, i) {
        var d = Math.hypot(hx - b.base[0], hy - b.base[1]);
        if (d < bestD) { bestD = d; hovered = i; }
      });
      if (hovered !== state.hovered && hovered >= 0) audio.cue("tick");
      state.hovered = hovered;
      document.body.style.cursor = hovered >= 0 ? "pointer" : "";
    } else {
      if (state.hovered !== -1) { state.hovered = -1; document.body.style.cursor = ""; }
    }
    state.blocks.forEach(function (b, i) {
      var hov = (i === state.hovered && sec === 1) ? 1 : 0;
      b.hover += (hov - b.hover) * Math.min(1, dt * 6);
      b.g.position.y = b.base[1] + b.hover * 0.75 + Math.sin(t * 0.6 + b.phase) * 0.12 * (1 - b.hover * 0.5);
      b.g.position.x = b.base[0] + Math.sign(b.base[0]) * b.hover * 0.45;
      b.g.rotation.y = b.rot + t * b.spin + Math.sin(t * 1.3 + b.phase) * 0.05 + b.hover * 0.22;
      b.g.rotation.z = Math.sin(t * 5.0 + b.phase) * 0.015 * b.hover;
      b.mat.opacity = 0.6 + b.hover * 0.26;
      b.mat.emissiveIntensity = 0.9 + b.hover * 2.2;
      b.edgeMat.opacity = 0.5 + b.hover * 0.45;
      b.cMat.uniforms.uTime.value = t;
      b.cMat.uniforms.uLift.value = b.hover;
      b.cMat.uniforms.uPR.value = renderer.getPixelRatio();
    });

    /* ── ring & platform ── */
    if (ringG) {
      var ringVis = clamp((p - 0.60) / 0.1, 0, 1);
      ringG.rotation.z = t * 0.12;
      var rs = 0.75 + 0.25 * easeOut(ringVis) + Math.sin(t * 1.2) * 0.02;
      ringG.scale.setScalar(rs);
      ringMats.forEach(function (m) { m.opacity = 0.75 * ringVis * (state.sweep ? 1 : 1); });
      if (ringGlow) ringGlow.material.opacity = 0.5 * ringVis;
    }
    if (platG) {
      platG.rotation.y = t * 0.1;
      var pv = clamp((p - 0.70) / 0.08, 0, 1);
      platG.visible = pv > 0.01;
    }

    /* ── particle statue ── */
    if (statUni) {
      statUni.uTime.value = t;
      statUni.uRot.value = t * 0.22 + (state.switchT < 1 ? (1 - state.switchT) * 1.4 : 0);
      if (state.switchT < 1) {
        state.switchT = Math.min(1, state.switchT + dt / 0.95);
        statUni.uSwitch.value = easeInOut(state.switchT);
        statUni.uBurst.value = Math.sin(Math.PI * state.switchT) * 1.1;
      } else { statUni.uBurst.value *= Math.exp(-dt * 4); }
      statUni.uOpacity.value = (state.intro && !state.introComplete) ? statUni.uOpacity.value : 1;
      /* cursor stir: intersect pointer with plane z = PLAT_Z, convert to statue-local space */
      if (!state.dossier && tmpV) {
        tmpV.set(state.pointer.nx, -state.pointer.ny, 0.5).unproject(camera);
        tmpV.sub(camera.position).normalize();
        var dz = tmpV.z;
        if (Math.abs(dz) > 0.001) {
          var tc = (PLAT_Z - camera.position.z) / dz;
          var wx = camera.position.x + tmpV.x * tc - statMesh.position.x;
          var wy = camera.position.y + tmpV.y * tc - statMesh.position.y;
          var wz = camera.position.z + tmpV.z * tc - statMesh.position.z;
          var rot = statUni.uRot.value;
          var cr = Math.cos(-rot), sr = Math.sin(-rot);
          var lx = wx * cr - wz * sr, lz = wx * sr + wz * cr;
          statUni.uCursor.value.set(lx, wy, lz);
          if (state.prevCursor) {
            var dvx = lx - state.prevCursor[0], dvy = wy - state.prevCursor[1], dvz = lz - state.prevCursor[2];
            var sp = Math.hypot(dvx, dvy, dvz);
            state.stir = Math.min(1.3, state.stir * 0.88 + sp * 0.5);
            statUni.uCursorVel.value.set(dvx * 2.2, dvy * 2.2, dvz * 2.2);
          }
          state.prevCursor = [lx, wy, lz];
        }
      }
      state.stir *= Math.exp(-dt * 1.6);
      statUni.uStir.value = state.stir;
    }

    snowUni.uTime.value = t;

    /* ── UI state per section ── */
    var uiSec = sectionOf(camP);
    if (uiSec !== state.uiSection) {
      state.uiSection = uiSec;
      updateUiForSection(uiSec);
    }
    /* block labels */
    var showBlk = uiSec === 1 && !state.dossier;
    elBlks.forEach(function (b, i) {
      b.classList.toggle("is-on", showBlk);
      b.classList.toggle("is-hover", state.hovered === i);
    });
    elS3.classList.toggle("is-on", uiSec === 2 && !state.dossier);
    /* progress */
    if (elProg) elProg.style.width = (p * 100).toFixed(1) + "%";
    if (elProgN) elProgN.textContent = "0" + (sec + 1);
    /* block leader lines */
    updateLines(showBlk);

    /* ── post uniforms ── */
    var sweepU = state.sweep ? easeInOut(clamp(state.sweep.t, 0, 1)) : 0;
    postMat.uniforms.uTime.value = t;
    postMat.uniforms.uSweep.value = state.sweep ? sweepU : 0;
    postMat.uniforms.uGlitch.value = state.sweep ? Math.sin(Math.PI * state.sweep.t) * (reduceMotion ? 0.3 : 1) : 0;
    postMat.uniforms.uAberr.value = 0.0016 + (state.hovered >= 0 ? 0.0008 : 0) + (state.dossier ? 0.0006 : 0);

    /* ── render: scene → rt → post quad ── */
    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
  }

  function updateUiForSection(sec) {
    if (sec === 1) {
      /* scramble labels in */
      scrambleBlock(0); scrambleBlock(1);
    }
    elS1.style.opacity = sec === 0 ? "" : "0";
    elManifesto.style.opacity = sec === 0 ? "" : "0";
    elHint.textContent = sec === 0 ? "↓ Scroll / drag · ↑ ↓ keys" : sec === 1 ? "↓ Scroll on · click a block" : "← → switch shape · ↓ loop back";
  }

  function updateLines(show) {
    if (!elLines) return;
    while (elLines.firstChild) elLines.removeChild(elLines.firstChild);
    if (!show || !tmpV) return;
    state.blocks.forEach(function (b, i) {
      tmpV.set(b.g.position.x, b.g.position.y, b.g.position.z).project(camera);
      if (tmpV.z > 1) return;
      var sx = (tmpV.x * 0.5 + 0.5) * window.innerWidth;
      var sy = (-tmpV.y * 0.5 + 0.5) * window.innerHeight;
      var el = elBlks[i];
      var r = el.getBoundingClientRect();
      var ax = i === 0 ? r.right + 12 : r.left - 12;
      var ay = r.top + 34;
      var l = document.createElementNS("http://www.w3.org/2000/svg", "line");
      l.setAttribute("x1", ax); l.setAttribute("y1", ay);
      l.setAttribute("x2", sx); l.setAttribute("y2", sy);
      elLines.appendChild(l);
      var c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      c.setAttribute("cx", sx); c.setAttribute("cy", sy); c.setAttribute("r", 3.2);
      elLines.appendChild(c);
    });
  }

  function loop(now) {
    requestAnimationFrame(loop);
    frame(now);
  }

  /* ── boot ────────────────────────────────────────────────── */
  function fail(e) {
    console.info("TAIPEI INC.: three.js unavailable — falling back to the main site.", e && e.message);
    elLoad.classList.add("is-done");
    elDossierBody.innerHTML = DOSSIERS["nine-days"];
    elDossier.hidden = false; elDossier.classList.add("is-open");
  }

  import(THREE_URL).then(function (mod) {
    THREE = mod;
    tmpV = new THREE.Vector3(); tmpV2 = new THREE.Vector3();
    try { init(); } catch (err) { fail(err); }
  }).catch(fail);
})();
