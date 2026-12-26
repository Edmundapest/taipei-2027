/* TAIPEI POST — a tiny hand-inked island where the messenger delivers nine letters.
   Canvas 2D only (works everywhere, no WebGL). Inspired by abeto's Messenger:
   flat colour + hard shade, broken ink lines, crooked paper cards, stop-motion UI. */
(function () {
  "use strict";

  var TAU = Math.PI * 2;
  var INK = "#373F42";
  var C = {
    sky: "#81BFBC", sea: "#75B9B5", land: "#CFC8AE", landShade: "#B9B199",
    road: "#EDE6D0", mount: "#8CC48C", red: "#C25959", redSh: "#A64A4A",
    yellow: "#F3C258", yellowSh: "#D9AC3F", green: "#8CC48C", greenSh: "#73A873",
    orange: "#DE794E", orangeSh: "#C1653D", blue: "#66BDE6", white: "#F8F8F8",
    whiteSh: "#DAD7CD", skin: "#F0C9A8", skinSh: "#D6AE8C", dark: "#4B5457"
  };

  /* ── the nine letters ─────────────────────────────────────── */
  var STOPS = [
    { id: 1, code: "27 MAR", day: "DAY 1 · SAT", name: "ZHONGSHAN", title: "Land, get a card, eat",
      tab: C.blue, icon: "planeDown",
      lines: [
        "Landed 14:10. EasyCard from the arrivals booth, then the purple Airport MRT — NT$160 ≈ RM20 — to Taipei Main.",
        "Zhongshan is one stop away. Tonight: Ningxia Night Market. Taro balls, oyster omelette, chicken rice.",
        "Home by 20:30. Don't nap."
      ], meta: "≈ RM253 food & drink" },
    { id: 2, code: "28 MAR", day: "DAY 2 · SUN", name: "WANHUA", title: "Temples & old streets",
      tab: C.red, icon: "temple",
      lines: [
        "Soy-milk breakfast at a corner diner, then Longshan Temple while the incense is still busy.",
        "Walk Bopiliao, lunch at Nanjichang (two Bib Gourmand stalls), the Memorial Hall, then Dihua Street.",
        "Sunset at Dadaocheng Wharf, 18:05. Dinner at Yansan Night Market or Ching Jiao."
      ], meta: "≈ RM253" },
    { id: 3, code: "29 MAR", day: "DAY 3 · MON", name: "YELIU ROCKS", title: "Coast day trip",
      tab: C.yellow, icon: "rock",
      lines: [
        "Bus 1815 at 07:30 to Yehliu (NT$99 ≈ RM13). See the Queen's Head before the coaches arrive.",
        "Then train and bus to Shifen for a sky lantern, and up the hill to Jiufen for the lanterns at dusk.",
        "Bus 1062 home — NT$94 ≈ RM12. A long, good day."
      ], meta: "≈ RM135 fares" },
    { id: 4, code: "30 MAR", day: "DAY 4 · TUE", name: "YANGMINGSHAN", title: "Treasures & lilies",
      tab: C.green, icon: "lily",
      lines: [
        "Palace Museum in the morning — NT$350 ≈ RM44, closed Mondays.",
        "Then the bus up to Zhuzihu: calla lilies in bloom, mid-March to late April. Pick a bunch.",
        "Down to Jiantan for Shilin Night Market and the Bib Gourmand sheng jian bao."
      ], meta: "≈ RM58 + market" },
    { id: 5, code: "31 MAR", day: "DAY 5 · WED", name: "MAOKONG", title: "Tea, sunset, Raohe",
      tab: C.orange, icon: "mountain",
      lines: [
        "Maokong gondola — NT$180 ≈ RM23 — and a pot of oolong up in the hills.",
        "Back down for Songshan Cultural Park, then Elephant Mountain for the 18:10 sunset.",
        "Finish at Raohe Street Night Market: pepper buns and duck wings."
      ], meta: "≈ RM23 + food" },
    { id: 6, code: "01 APR", day: "DAY 6 · THU", name: "XINYI 101", title: "101 & dumplings",
      tab: C.blue, icon: "tower",
      lines: [
        "Taipei 101 Observatory — NT$800 ≈ RM101 from January 2027. Go early for the view.",
        "Then Din Tai Fung on Xinyi Road, a Yongkang Street crawl, Daan Forest Park and souvenirs.",
        "Dinner: T+T ★ (RM339 pp) or Lin Dong Fang beef noodles. Cocktails at Indulge."
      ], meta: "≈ RM164 + dinner" },
    { id: 7, code: "02 APR", day: "DAY 7 · FRI · ANNIVERSARY", name: "BEITOU", title: "Hot spring, then three stars",
      tab: C.yellow, icon: "spring",
      lines: [
        "💛 Anniversary. Fu Hang soy milk first thing (closed Mondays). A slow morning on Chifeng Street.",
        "Afternoon: a private hot-spring room in Beitou — NT$2,500–3,500 ≈ RM316–443 — or a cooking class.",
        "Then dinner: NOBUO ★★ ≈ RM1,303 for two, or Taïrroir ★★★ if you want the memory. Book 30 days ahead."
      ], meta: "book in early March 2027" },
    { id: 8, code: "03 APR", day: "DAY 8 · SAT", name: "TAMSUI", title: "River & seafood night",
      tab: C.red, icon: "ferry",
      lines: [
        "Red Line to Tamsui for iron eggs and fish balls. Ferry across to Bali — NT$40 ≈ RM5 — and back.",
        "The holiday weekend started, so keep it local and go early.",
        "Evening: TRA to Keelung's Miaokou seafood market — NT$62 ≈ RM8 — or a quiet dinner nearer home."
      ], meta: "≈ RM13 fares" },
    { id: 9, code: "04 APR", day: "DAY 9 · SUN", name: "TAOYUAN", title: "Fly home",
      tab: C.green, icon: "planeUp",
      lines: [
        "Breakfast, a last walk, check out by 09:45. In-town check-in at Taipei Main if your airline is covered.",
        "Airport MRT Express at 11:15 — NT$160 ≈ RM20 — at the airport by 12:05, three hours before 15:10.",
        "Children's Day, so leave strong. Happy anniversary."
      ], meta: "until next trip 🌙" }
  ];
  var N = STOPS.length;
  STOPS.forEach(function (s, i) {
    s.alpha = i * (TAU / N) + 0.2 + (hash(i * 7.7 + 1) - 0.5) * 0.1;
    s.seed = 11 + i * 37;
  });

  /* ── helpers ─────────────────────────────────────────────── */
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function norm(a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; }
  function angDiff(target, from) { return norm(target - from); }

  /* ── canvas & camera ─────────────────────────────────────── */
  var cv = document.getElementById("stage");
  var ctx = cv.getContext("2d");
  var W = 1, H = 1, DPR = 1;
  var cam = { cx: 0, cy: 0, R: 300 };

  function titleCam() { return { cx: W / 2, cy: H * 0.52, R: Math.min(W, H) * 0.265 }; }
  function playCam() {
    var R = clamp(W * 0.62, 250, 980);
    var groundY = H * (W < 720 ? 0.7 : 0.74);
    return { cx: W / 2, cy: groundY + R, R: R };
  }
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (state.mode === "title" || state.mode === "loading") { var t = titleCam(); cam.cx = t.cx; cam.cy = t.cy; cam.R = t.R; }
    else if (state.drop >= 1) { var p = playCam(); cam.cx = p.cx; cam.cy = p.cy; cam.R = p.R; }
  }
  function screenOf(beta) { return { x: cam.cx + Math.cos(beta) * cam.R, y: cam.cy + Math.sin(beta) * cam.R }; }

  /* ── ink drawing helpers ─────────────────────────────────── */
  function ink(pts, seed, opt) {
    opt = opt || {};
    var w = opt.w || 2.4, col = opt.col || INK, jit = opt.jit === undefined ? 1.3 : opt.jit, gap = opt.gap === undefined ? 0.09 : opt.gap;
    ctx.save(); ctx.strokeStyle = col; ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (var s = 0; s < pts.length - 1; s++) {
      if (hash(seed * 7.13 + s * 3.7) < gap) continue;
      var x1 = pts[s][0], y1 = pts[s][1], x2 = pts[s + 1][0], y2 = pts[s + 1][1];
      var n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 13));
      ctx.lineWidth = w * (0.72 + hash(seed + s * 5.3) * 0.55);
      ctx.beginPath();
      for (var i = 0; i <= n; i++) {
        var t = i / n;
        var x = x1 + (x2 - x1) * t + (hash(seed + s * 11.3 + i * 1.7) - 0.5) * 2 * jit;
        var y = y1 + (y2 - y1) * t + (hash(seed + s * 13.9 + i *2.3) - 0.5) * 2 * jit;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  function poly(pts, fill, seed, opt) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (!opt || opt.line !== false) ink(pts.concat([pts[0]]), seed, opt);
  }
  function rect(x, y, w, h, fill, seed, opt) { poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, seed, opt); }
  function disc(x, y, r, fill, seed, opt) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = fill; ctx.fill();
    if (!opt || opt.line !== false) {
      var pts = [];
      for (var i = 0; i <= 14; i++) { var a = i / 14 * TAU; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
      ink(pts, seed, opt || {});
    }
  }
  function inkArc(r, a0, a1, seed, w, col) {
    var pts = [], n = Math.max(6, Math.round(Math.abs(a1 - a0) / 0.055));
    for (var i = 0; i <= n; i++) {
      var a = a0 + (a1 - a0) * i / n;
      var rr = r + (hash(seed + i * 1.3) - 0.5) * 2.2;
      pts.push([cam.cx + Math.cos(a) * rr, cam.cy + Math.sin(a) * rr]);
    }
    ink(pts, seed, { w: w || 2.6, col: col || INK, jit: 1.1 });
  }

  /* ── landmarks (local: origin on the ground, up = -y) ─────── */
  function heart(x, y, r, fill) {
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.9);
    ctx.bezierCurveTo(x - r * 1.4, y - r * 0.2, x - r * 0.6, y - r * 1.2, x, y - r * 0.45);
    ctx.bezierCurveTo(x + r * 0.6, y - r * 1.2, x + r * 1.4, y - r * 0.2, x, y + r * 0.9);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2.3; ctx.stroke(); ctx.restore();
  }
  var LANDMARKS = {
    planeDown: function (seed) {
      for (var i = -1; i <= 1; i++) rect(i * 34 - 9, -3, 18, 4, C.road, seed + i, { w: 1.6 });
      poly([[-42, -30], [-6, -44], [36, -40], [46, -30], [30, -22], [-24, -20]], C.white, seed + 1);
      poly([[-24, -20], [30, -22], [46, -30], [42, -24], [28, -16], [-24, -15]], C.whiteSh, seed + 2, { line: false });
      poly([[-42, -30], [-52, -52], [-36, -44], [-28, -36]], C.blue, seed + 3);
      poly([[-6, -28], [16, -12], [26, -12], [4, -28]], C.blue, seed + 4);
      for (var w = 0; w < 4; w++) disc(-16 + w * 12, -33, 2.4, INK, 0, { line: false });
      disc(-6, -14, 5, C.dark, seed + 9, { w: 1.8 });
      disc(22, -14, 5, C.dark, seed + 10, { w: 1.8 });
    },
    temple: function (seed) {
      rect(-44, -12, 88, 12, C.road, seed);
      rect(-30, -46, 60, 34, "#E8E1CB", seed + 1);
      rect(8, -46, 22, 34, "#D5CDB4", seed + 2, { line: false });
      rect(-26, -46, 6, 34, C.red, seed + 3); rect(20, -46, 6, 34, C.red, seed + 4);
      rect(-8, -30, 16, 18, INK, seed + 5);
      poly([[-56, -46], [-40, -58], [-20, -64], [0, -66], [20, -64], [40, -58], [56, -46], [44, -50], [30, -54], [12, -56.5], [0, -57], [-12, -56.5], [-30, -54], [-44, -50]], C.red, seed + 6);
      disc(0, -70, 4, C.yellow, seed + 8, { w: 1.8 });
      disc(-34, -38, 4.5, C.orange, seed + 9, { w: 1.8 }); disc(34, -38, 4.5, C.orange, seed + 10, { w: 1.8 });
      rect(-22, -40, 12, 10, C.yellow, seed + 11, { w: 1.6 });
    },
    rock: function (seed) {
      poly([[-34, 0], [-22, -14], [-20, -44], [-34, -50], [-20, -58], [10, -60], [22, -50], [14, -44], [16, -14], [28, 0]], "#D8D1B6", seed);
      poly([[-20, -58], [10, -60], [22, -50], [14, -44], [16, -14], [28, 0], [10, 0], [8, -30], [2, -46], [-14, -52]], "#BDB59A", seed + 1, { line: false });
      poly([[40, -2], [46, -16], [58, -18], [64, -8], [62, -2]], "#C6BEA2", seed + 2);
      ink([[-48, -2], [-44, -14]], seed + 3, { w: 2 }); ink([[-42, -2], [-38, -12]], seed + 4, { w: 2 });
      rect(36, -80, 16, 20, C.orange, seed + 5, { w: 2 });
      rect(36, -80, 16, 7, C.yellow, seed + 6, { line: false });
      ink([[44, -60], [44, -46]], seed + 8, { w: 1.2, jit: 0.5 });
    },
    lily: function (seed) {
      poly([[-46, -40], [-10, -62], [26, -40]], "#E8E1CB", seed);
      rect(-40, -40, 60, 28, "#E8E1CB", seed + 1);
      for (var i = 0; i < 4; i++) rect(-34 + i * 14, -38, 5, 24, "#D5CDB4", seed + 2 + i, { w: 1.4 });
      ink([[34, -2], [30, -30], [38, -52]], seed + 10, { w: 3.2, col: C.greenSh });
      poly([[20, -70], [24, -58], [30, -46], [40, -40], [46, -48], [44, -62], [36, -72]], C.white, seed + 11);
      ink([[36, -62], [37, -50]], seed + 12, { w: 3, col: C.yellow });
      poly([[8, -2], [18, -24], [30, -14], [30, -2]], C.green, seed + 13);
      ink([[-2, -2], [-6, -22], [-4, -36]], seed + 14, { w: 2.6, col: C.greenSh });
      poly([[-16, -52], [-12, -44], [-6, -36], [0, -34], [4, -42], [0, -52], [-8, -56]], C.white, seed + 15);
    },
    mountain: function (seed) {
      poly([[-70, 0], [-46, -26], [-16, -46], [14, -52], [44, -36], [70, 0]], C.green, seed);
      poly([[14, -52], [44, -36], [70, 0], [26, 0], [10, -30]], C.greenSh, seed + 1, { line: false });
      ink([[-66, -54], [-10, -44], [44, -56]], seed + 2, { w: 2 });
      rect(-28, -40, 6, 12, INK, seed + 3, { w: 1.4 });
      rect(-36, -28, 22, 16, C.red, seed + 4, { w: 2 });
      rect(-32, -25, 8, 8, C.yellow, seed + 5, { w: 1.2 });
      rect(6, -62, 18, 12, C.white, seed + 6, { w: 2 });
      poly([[2, -62], [15, -70], [28, -62]], C.red, seed + 7, { w: 2 });
      ink([[15, -72], [12, -80], [17, -86]], seed + 8, { w: 1.6 });
      ink([[22, -72], [25, -80], [21, -86]], seed + 9, { w: 1.6 });
    },
    tower: function (seed) {
      rect(-22, -18, 44, 18, "#DAD3BA", seed);
      var y = -18, w = 34;
      for (var i = 0; i < 6; i++) {
        var h = 10;
        rect(-w / 2, y - h, w, h, "#E6DFC8", seed + 1 + i * 3);
        rect(w * 0.1, y - h, w * 0.4, h, "#CDC5AC", seed + 2 + i * 3, { line: false });
        poly([[-w / 2 - 4, y - h], [w / 2 + 4, y - h], [w / 2, y - h - 5], [-w / 2, y - h - 5]], C.yellow, seed + 3 + i * 3, { w: 1.8 });
        y -= h + 5; w *= 0.9;
      }
      ink([[0, y], [0, y - 22]], seed + 40, { w: 3 });
      disc(0, y - 24, 3.6, C.red, seed + 41, { w: 1.6 });
      disc(-34, -12, 9, C.white, seed + 42, { w: 1.6 });
      disc(34, -10, 7, C.white, seed + 43, { w: 1.6 });
    },
    spring: function (seed) {
      ink([[-30, -40], [-36, -58], [-28, -72]], seed + 1, { w: 2, col: C.white });
      ink([[0, -44], [-6, -64], [2, -78]], seed + 2, { w: 2, col: C.white });
      ink([[24, -40], [18, -56], [26, -68]], seed + 3, { w: 2, col: C.white });
      poly([[-48, -6], [-40, -22], [36, -24], [48, -8], [40, 0], [-40, 0]], "#C6BEA2", seed + 4);
      poly([[-40, -8], [-34, -20], [32, -22], [40, -9], [34, -4], [-34, -4]], C.blue, seed + 5);
      ink([[-22, -14], [-6, -16]], seed + 6, { w: 1.4 });
      ink([[8, -12], [24, -13]], seed + 7, { w: 1.4 });
      rect(44, -58, 5, 52, INK, seed + 8, { w: 1.6 });
      heart(46, -66, 11, C.red);
      disc(-46, -4, 8, "#B8B096", seed + 10); disc(52, -4, 7, "#B8B096", seed + 11);
    },
    ferry: function (seed) {
      for (var w = 0; w < 3; w++) {
        var yy = -6 - w * 8;
        ink([[-56, yy], [-36, yy - 5], [-16, yy], [4, yy - 5], [24, yy], [44, yy - 5], [60, yy]], seed + w * 5, { w: 2, col: C.sea });
      }
      poly([[-46, -14], [-38, -34], [30, -34], [44, -16], [30, -14]], C.red, seed + 20);
      poly([[20, -34], [30, -34], [44, -16], [30, -14]], C.redSh, seed + 21, { line: false });
      rect(-22, -52, 40, 18, C.white, seed + 22);
      rect(-16, -48, 10, 9, C.blue, seed + 23, { w: 1.6 });
      rect(-2, -48, 10, 9, C.blue, seed + 24, { w: 1.6 });
      ink([[-4, -52], [-4, -72]], seed + 25, { w: 2.4 });
      poly([[-4, -72], [16, -68], [-4, -62]], C.yellow, seed + 26, { w: 1.8 });
    },
    planeUp: function (seed) {
      for (var i = 0; i < 4; i++) disc(-20 - i * 16, -30 - i * 2, 2.6, C.white, 0, { line: false });
      ctx.save(); ctx.translate(8, -60); ctx.rotate(-0.35);
      poly([[-30, 0], [-6, -10], [26, -8], [34, 0], [22, 6], [-16, 6]], C.white, seed + 10);
      poly([[-30, 0], [-40, -16], [-26, -10], [-18, -4]], C.blue, seed + 11);
      poly([[-4, 2], [12, 18], [20, 18], [4, 0]], C.blue, seed + 12);
      for (var w = 0; w < 3; w++) disc(-12 + w * 10, -2, 2.2, INK, 0, { line: false });
      ctx.restore();
      rect(-40, -18, 22, 16, C.yellow, seed + 20, { w: 2 });
      ink([[-34, -18], [-34, -23], [-24, -23], [-24, -18]], seed + 21, { w: 2 });
    }
  };

  function drawMailbox(gold, delivered, near, t, seed) {
    var x = 34;
    rect(x - 3, -30, 6, 30, C.dark, seed + 1, { w: 1.8 });
    ctx.save();
    if (near && !delivered) { ctx.translate(x, -34); ctx.rotate(0.1 + Math.sin(t * 18) * 0.06); ctx.translate(-x, 34); }
    var col = gold ? C.yellow : C.red, sh = gold ? C.yellowSh : C.redSh;
    ctx.beginPath();
    ctx.moveTo(x - 15, -34); ctx.lineTo(x - 15, -56);
    ctx.quadraticCurveTo(x, -64, x + 15, -56);
    ctx.lineTo(x + 15, -34); ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = sh; ctx.fillRect(x, -64, 16, 32); ctx.restore();
    ink([[x - 15, -34], [x - 15, -56], [x - 8, -61], [x, -63], [x + 8, -61], [x + 15, -56], [x + 15, -34], [x - 15, -34]], seed + 2, { w: 2.2 });
    rect(x - 8, -52, 16, 4, INK, seed + 3, { line: false });
    if (delivered) {
      ink([[x + 15, -44], [x + 24, -52]], seed + 4, { w: 2 });
      poly([[x + 24, -52], [x + 34, -56], [x + 32, -48]], C.blue, seed + 5, { w: 1.6 });
      rect(x - 6, -62, 12, 8, C.white, seed + 7, { w: 1.6 });
    } else {
      ink([[x + 15, -40], [x + 24, -34]], seed + 6, { w: 2 });
      if (gold) heart(x, -72, 6, C.red);
    }
    ctx.restore();
  }

  /* ── decorative props along the road ─────────────────────── */
  var PROPS = [];
  (function () {
    var types = ["house", "tree", "house", "pole", "tree", "cone", "house", "vend", "tree", "sign", "bush", "pole", "house", "tree"];
    for (var i = 0; i < 46; i++) {
      var a = (i / 46) * TAU + (hash(i * 3.3) - 0.5) * 0.08;
      var nearStop = false;
      for (var k = 0; k < N; k++) if (Math.abs(norm(STOPS[k].alpha - a)) < 0.16) { nearStop = true; break; }
      if (nearStop) continue;
      PROPS.push({ alpha: a, type: types[i % types.length], seed: 500 + i * 13, scale: 0.82 + hash(i * 5.1) * 0.35,
        col: [C.red, C.yellow, C.blue, C.white, C.green][Math.floor(hash(i * 9.1) * 5)] });
    }
  })();

  function drawProps() {
    for (var i = 0; i < PROPS.length; i++) {
      var p = PROPS[i];
      var beta = norm(p.alpha - state.theta - Math.PI / 2);
      if (Math.abs(beta) > 1.45) continue;
      var pos = screenOf(beta);
      ctx.save();
      ctx.translate(pos.x, pos.y); ctx.rotate(beta + Math.PI / 2); ctx.scale(p.scale, p.scale);
      var s = p.seed;
      if (p.type === "house") {
        rect(-20, -34, 40, 34, "#E8E1CB", s);
        rect(6, -34, 14, 34, "#D5CDB4", s + 1, { line: false });
        poly([[-26, -34], [0, -52], [26, -34]], p.col, s + 2);
        rect(-6, -20, 10, 20, INK, s + 3, { w: 1.6 });
        rect(10, -28, 8, 8, C.yellow, s + 4, { w: 1.4 });
      } else if (p.type === "tree") {
        rect(-2, -18, 4, 18, C.dark, s, { w: 1.6 });
        disc(0, -32, 15, C.mount, s + 2, { w: 2 });
        disc(-10, -42, 10, C.mount, s + 3, { w: 1.8 });
      } else if (p.type === "pole") {
        rect(-2, -70, 4, 70, C.dark, s, { w: 1.6 });
        ink([[-2, -64], [14, -68]], s + 1, { w: 2 });
        ink([[-2, -56], [12, -60]], s + 2, { w: 2 });
        ink([[-40, -62], [-2, -64]], s + 3, { w: 1.2, jit: 0.6 });
      } else if (p.type === "cone") {
        poly([[-7, 0], [0, -18], [7, 0]], C.orange, s, { w: 1.8 });
        rect(-6, -8, 12, 3, C.white, s + 1, { line: false });
      } else if (p.type === "vend") {
        rect(-12, -44, 24, 44, p.col, s);
        rect(-8, -38, 16, 16, C.white, s + 1, { w: 1.4 });
        for (var k = 0; k < 3; k++) disc(-5 + k * 5, -34, 1.6, C.ink, 0, { line: false });
        rect(-8, -18, 16, 12, C.whiteSh, s + 2, { w: 1.2 });
      } else if (p.type === "sign") {
        rect(-2, -40, 4, 40, C.dark, s, { w: 1.6 });
        rect(-22, -58, 44, 20, C.white, s + 1);
        ink([[-16, -50], [-8, -46], [0, -50], [8, -46], [16, -50]], s + 2, { w: 1.8 });
      } else {
        disc(0, -8, 11, C.mount, s, { w: 2 });
      }
      ctx.restore();
    }
  }

  /* ── the messenger ───────────────────────────────────────── */
  function drawChar(t) {
    var R = cam.R, cx = cam.cx, groundY = cam.cy - R;
    var s = clamp(R / 520, 0.62, 1.05);
    ctx.save();
    ctx.translate(cx, groundY + 2);
    ctx.scale(s, s);
    ctx.fillStyle = C.landShade;
    ctx.beginPath(); ctx.ellipse(0, 0, 24, 6, 0, 0, TAU); ctx.fill();
    var walking = state.moving;
    var ph = state.walkPhase;
    var bob = walking ? Math.abs(Math.sin(ph)) * 2.4 : Math.sin(t * 1.6) * 0.8;
    ctx.scale(state.face, 1);
    ctx.translate(0, -bob);

    /* legs */
    var sw = walking ? Math.sin(ph) * 7 : 0;
    ctx.strokeStyle = C.dark; ctx.lineCap = "round"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-4, -22); ctx.lineTo(-5 + sw * 0.7, -3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, -22); ctx.lineTo(5 - sw * 0.7, -3); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(-5 + sw * 0.7, -1, 6, 3.4, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(5 - sw * 0.7, -1, 6, 3.4, 0, 0, TAU); ctx.fill();

    /* backpack */
    rect(-19, -46, 14, 20, C.yellow, 71, { w: 2 });
    ink([[-19, -40], [-6, -40]], 72, { w: 1.4 });

    /* body (jacket) */
    poly([[-11, -46], [11, -46], [13, -22], [-13, -22]], C.orange, 73, { w: 2.2 });
    poly([[2, -46], [11, -46], [13, -22], [4, -22]], C.orangeSh, 74, { line: false });
    /* arm */
    var armSw = walking ? -Math.sin(ph) * 8 : 0;
    ink([[2, -42], [6 + armSw, -28]], 75, { w: 5.4, col: C.orange });
    disc(6 + armSw, -26, 3, C.skin, 76, { line: false });

    /* head */
    disc(0, -57, 11, C.skin, 77, { w: 2.2 });
    /* hair */
    ctx.beginPath(); ctx.arc(0, -59, 11, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath();
    ctx.fillStyle = INK; ctx.fill();
    ink([[-11, -59], [-10, -64], [-4, -68], [4, -68], [10, -64], [11, -59]], 78, { w: 2 });
    /* face */
    var blink = hash(Math.floor(t * 0.6) * 3.1) > 0.92;
    ctx.fillStyle = INK;
    if (!blink) { ctx.beginPath(); ctx.arc(4, -57, 1.5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(-1, -57, 1.5, 0, TAU); ctx.fill(); }
    else ink([[1, -57], [5, -57]], 79, { w: 1.4 });
    ink([[0, -52], [4, -52]], 80, { w: 1.5 });
    ctx.restore();
  }

  /* ── world render ────────────────────────────────────────── */
  var clouds = [];
  for (var ci = 0; ci < 6; ci++) clouds.push({ x: hash(ci * 3.1), y: 0.08 + hash(ci * 7.3) * 0.34, s: 0.7 + hash(ci * 9.7) * 0.8, v: 0.004 + hash(ci * 5.5) * 0.006 });

  function drawClouds(t) {
    for (var i = 0; i < clouds.length; i++) {
      var c = clouds[i];
      var x = ((c.x + t * c.v) % 1.25 - 0.12) * W;
      var y = c.y * H;
      var s = c.s;
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      ctx.fillStyle = C.white;
      ctx.beginPath();
      ctx.arc(-22, 4, 16, 0, TAU); ctx.arc(0, -4, 22, 0, TAU); ctx.arc(24, 4, 17, 0, TAU); ctx.rect(-22, 4, 46, 14);
      ctx.fill();
      ink([[-38, 4], [-36, 14], [-22, 20], [24, 20], [40, 12], [41, 2], [24, -20], [12, -26], [0, -27], [-12, -22], [-24, -12]], 300 + i, { w: 2, gap: 0.06 });
      ctx.restore();
    }
  }

  function drawBirds(t) {
    if (state.birds <= 0) return;
    ctx.save(); ctx.globalAlpha = Math.min(1, state.birds);
    for (var f = 0; f < 2; f++) {
      for (var i = 0; i < 5; i++) {
        var x = ((t * (0.02 + f * 0.006) + f * 0.4 + i * 0.03) % 1.2 - 0.1) * W;
        var y = H * (0.14 + f * 0.05) + Math.sin(t * 1.3 + i * 1.7) * 12 + i * 9;
        var flap = Math.sin(t * 8 + i * 1.3) * 5;
        ink([[x - 9, y - 3 + flap], [x, y + 2], [x + 9, y - 3 + flap]], 420 + f * 10 + i, { w: 2, gap: 0 });
      }
    }
    ctx.restore();
  }

  function drawPlanet(t) {
    var cx = cam.cx, cy = cam.cy, R = cam.R;

    /* disc */
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fillStyle = C.land; ctx.fill();

    /* hard shade crescent (light from top-left) */
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.arc(cx - R * 0.14, cy - R * 0.18, R, 0, TAU);
    ctx.fillStyle = C.landShade; ctx.fill("evenodd");

    /* sea band around Tamsui */
    var seaA = STOPS[7].alpha - state.theta - Math.PI / 2;
    ctx.strokeStyle = C.sea; ctx.lineWidth = 42; ctx.lineCap = "butt";
    ctx.beginPath(); ctx.arc(cx, cy, R - 21, seaA - 0.42, seaA + 0.42); ctx.stroke();

    /* road band */
    ctx.strokeStyle = C.road; ctx.lineWidth = 22; ctx.lineCap = "butt";
    ctx.beginPath(); ctx.arc(cx, cy, R - 15, 0, TAU); ctx.stroke();
    ctx.restore();

    /* road ink edges + shore lines (only where the camera looks — the top of the circle) */
    var TOP = -Math.PI / 2;
    inkArc(R - 26, TOP - 1.35, TOP + 1.35, 601, 2.2);
    inkArc(R - 4, TOP - 1.35, TOP + 1.35, 602, 2.6);
    inkArc(R - 41, seaA - 0.42, seaA + 0.42, 603, 2, INK);

    drawProps(t);
    for (var i = 0; i < N; i++) drawStop(i, t);
    drawChar(t);

    /* broken rim */
    var rimN = 90;
    var pts = [];
    for (var k = 0; k <= rimN; k++) {
      var a = (k / rimN) * TAU;
      var rr = R + (hash(610 + k * 1.7) - 0.5) * 2.4;
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    ink(pts, 611, { w: 3.2, gap: 0.05 });

    /* title-only: little waves around the planet */
    if (state.mode === "title" || state.mode === "loading") {
      for (var w = 0; w < 7; w++) {
        var wa = (w / 7) * TAU + t * 0.08;
        var wx = cx + Math.cos(wa) * (R + 34), wy = cy + Math.sin(wa) * (R + 34);
        ink([[wx - 12, wy], [wx - 5, wy - 4], [wx + 2, wy], [wx + 9, wy - 4], [wx + 15, wy]], 620 + w, { w: 2, col: C.ink, gap: 0 });
      }
    }
  }

  function drawStop(i, t) {
    var s = STOPS[i];
    var beta = norm(s.alpha - state.theta - Math.PI / 2);
    if (Math.abs(beta) > 1.5) { s._sx = -9999; return; }
    var pos = screenOf(beta);
    var scale = clamp(cam.R / 720, 0.5, 1.08);
    ctx.save();
    ctx.translate(pos.x, pos.y); ctx.rotate(beta + Math.PI / 2); ctx.scale(scale, scale);
    ctx.fillStyle = C.road;
    ctx.beginPath(); ctx.ellipse(0, 0, 104, 14, 0, 0, TAU); ctx.fill();
    ink([[-100, 0], [-70, -11], [0, -15], [70, -11], [100, 0]], s.seed, { w: 2, jit: 1 });
    ctx.save(); ctx.translate(-26, 0); LANDMARKS[s.icon](s.seed * 3); ctx.restore();
    drawMailbox(s.id === 7, state.delivered.has(s.id), state.near === i && state.openIdx < 0, t, s.seed * 5);
    ctx.restore();
    s._sx = pos.x; s._sy = pos.y - 46 * scale; s._sr = 112 * scale;
  }

  function render(t) {
    ctx.fillStyle = C.sky; ctx.fillRect(0, 0, W, H);
    drawClouds(t);
    drawBirds(t);
    drawPlanet(t);
  }

  /* ── state ───────────────────────────────────────────────── */
  var state = {
    mode: "title", theta: STOPS[0].alpha - 0.34, target: null, autoOpen: null,
    face: 1, moving: false, walkPhase: 0, drop: 0, near: -1, openIdx: -1,
    delivered: new Set(), lastAuto: -1, typing: null, typingTimer: 0,
    birds: 0, introLine: 0, stepT: 0, endingShown: false, returning: false, startTime: 0
  };

  /* ── sound (tiny WebAudio blips, no assets) ──────────────── */
  var sfx = {
    ctx: null, on: true,
    ensure: function () {
      if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; } }
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    },
    blip: function (freq, dur, type, gain) {
      if (!this.on) return; this.ensure(); if (!this.ctx) return;
      var o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type || "square"; o.frequency.value = freq;
      g.gain.value = gain || 0.02;
      o.connect(g); g.connect(this.ctx.destination);
      var t = this.ctx.currentTime;
      g.gain.setValueAtTime(gain || 0.02, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.start(t); o.stop(t + dur + 0.03);
    },
    type: function () { this.blip(520 + Math.random() * 260, 0.022, "triangle", 0.022); },
    click: function () { this.blip(320, 0.05, "square", 0.03); },
    ding: function () { this.blip(660, 0.12, "triangle", 0.05); var self = this; setTimeout(function () { self.blip(880, 0.22, "triangle", 0.05); }, 90); },
    step: function () { this.blip(120 + Math.random() * 50, 0.045, "sine", 0.03); }
  };

  /* ── DOM ─────────────────────────────────────────────────── */
  var $ = function (id) { return document.getElementById(id); };
  var elTitle = $("title"), elBegin = $("begin"), elLoader = $("loader");
  var elIntro = $("intro"), elIntroText = $("introText");
  var elListCard = $("listCard"), elList = $("list"), elListCount = $("listCount"), elListToggle = $("listToggle");
  var elStamp = $("placeStamp"), elHint = $("hint");
  var elLetter = $("letter"), elLetterTab = $("letterTab"), elLetterTitle = $("letterTitle"),
      elLetterText = $("letterText"), elLetterMeta = $("letterMeta"), elLetterLink = $("letterLink"), elSeal = $("seal");
  var elEnding = $("ending"), elAgain = $("again"), elPlain = $("plain"), elPlainBody = $("plainBody");
  var elAudio = $("audio");

  var INTRO_LINES = [
    "I overslept. The plane already landed.",
    "Nine letters on the list — one for every day on the island.",
    "Walk left or right. Press E at a red postbox. Let’s go."
  ];

  /* checklist rows */
  STOPS.forEach(function (s, i) {
    var li = document.createElement("li");
    li.dataset.i = i;
    li.innerHTML = '<button class="row" type="button"><span class="code">' + s.code + '</span>' +
      '<span class="name"></span><span class="tick"></span></button>' +
      '<span class="strike" aria-hidden="true"><svg viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M2 6 C 18 2, 34 9, 52 5 S 80 3, 98 6"/></svg></span>';
    li.querySelector(".name").textContent = s.name;
    li.querySelector(".row").addEventListener("click", function (ev) {
      ev.stopPropagation();
      travelTo(i);
    });
    elList.appendChild(li);
  });

  /* plain text letters */
  (function () {
    var html = "";
    STOPS.forEach(function (s, i) {
      html += "<h3>" + s.day + " — " + s.name + " · " + s.title + "</h3>" +
        "<p>" + s.lines.join(" ") + "</p>" +
        "<p class='meta'>" + s.meta + " · <a href='../#d" + (i + 1) + "'>open the full day ↗</a></p>";
    });
    elPlainBody.innerHTML = html;
  })();

  /* ── persistence ─────────────────────────────────────────── */
  var STORE = "taipeipost.v1";
  (function restore() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORE) || "null");
      if (saved && saved.length) {
        if (saved.length >= N) { saved = []; localStorage.removeItem(STORE); }
        else saved.forEach(function (id) { state.delivered.add(id); });
      }
    } catch (e) {}
    state.returning = state.delivered.size > 0;
  })();
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(Array.from(state.delivered))); } catch (e) {}
  }

  function refreshList() {
    var rows = elList.children;
    for (var i = 0; i < rows.length; i++) {
      var li = rows[i];
      var id = STOPS[i].id;
      var done = state.delivered.has(id);
      li.classList.toggle("done", done);
      li.classList.toggle("here", state.near === i);
      li.querySelector(".tick").textContent = done ? "1/1" : "…";
    }
    elListCount.textContent = state.delivered.size + "/" + N;
  }
  refreshList();

  /* ── typewriter ──────────────────────────────────────────── */
  function stopTyping() { if (state.typingTimer) clearInterval(state.typingTimer); state.typingTimer = 0; state.typing = null; }
  function typewrite(el, lines, onDone) {
    stopTyping();
    el.innerHTML = "";
    var node = document.createTextNode("");
    el.appendChild(node);
    var tp = { el: el, lines: lines, li: 0, ci: 0, node: node, onDone: onDone };
    state.typing = tp;
    state.typingTimer = setInterval(function () {
      if (!state.typing || state.typing !== tp) return;
      var line = tp.lines[tp.li];
      if (tp.ci < line.length) {
        tp.ci++;
        tp.node.textContent = line.slice(0, tp.ci);
        if (tp.ci % 2 === 0) sfx.type();
      } else if (tp.li < tp.lines.length - 1) {
        tp.li++; tp.ci = 0;
        el.appendChild(document.createElement("br"));
        tp.node = document.createTextNode("");
        el.appendChild(tp.node);
      } else {
        clearInterval(state.typingTimer);
        state.typingTimer = 0; state.typing = null;
        if (tp.onDone) tp.onDone();
      }
    }, 26);
  }
  function finishTyping() {
    var tp = state.typing;
    if (!tp) return false;
    clearInterval(state.typingTimer);
    state.typingTimer = 0; state.typing = null;
    tp.el.innerHTML = "";
    tp.lines.forEach(function (ln, i) {
      if (i) tp.el.appendChild(document.createElement("br"));
      tp.el.appendChild(document.createTextNode(ln));
    });
    if (tp.onDone) tp.onDone();
    return true;
  }

  /* ── flow ────────────────────────────────────────────────── */
  function pop(el) {
    el.classList.remove("is-pop");
    void el.offsetWidth;
    el.classList.add("is-pop");
  }

  elBegin.textContent = state.returning ? "CONTINUE" : "BEGIN";
  elBegin.addEventListener("click", function () {
    sfx.click();
    if (sfx.on) sfx.ensure();
    elTitle.hidden = true;
    document.body.classList.add("mode-loading");
    elLoader.hidden = false;
    setTimeout(function () {
      elLoader.hidden = true;
      state.mode = "drop";
      state.drop = 0;
      state.startTime = performance.now();
      elPlain.open = false;
    }, 950);
  });

  function onDropDone() {
    /* always start just before the next stop that still needs a letter */
    var next = 0;
    for (var i = 0; i < N; i++) { if (!state.delivered.has(STOPS[i].id)) { next = i; break; } }
    state.theta = ((STOPS[next].alpha - 0.34) % TAU + TAU) % TAU;
    state.near = -1; state.lastAuto = -1;
    if (state.returning) {
      enterPlay();
    } else {
      state.mode = "intro";
      state.introLine = 0;
      elIntro.hidden = false;
      pop(elIntro);
      typewrite(elIntroText, [INTRO_LINES[0]], null);
    }
  }

  function enterPlay() {
    state.mode = "play";
    elIntro.hidden = true;
    elListCard.hidden = false;
    elHint.hidden = false;
    document.body.classList.add("mode-play");
    if (window.innerWidth < 720) {
      elListCard.classList.add("is-collapsed");
      elListToggle.setAttribute("aria-expanded", "false");
    }
    refreshList();
  }

  function advanceIntro() {
    if (state.typing) { finishTyping(); return; }
    state.introLine++;
    sfx.click();
    if (state.introLine >= INTRO_LINES.length) {
      enterPlay();
    } else {
      pop(elIntro);
      typewrite(elIntroText, [INTRO_LINES[state.introLine]], null);
    }
  }

  /* ── letters ─────────────────────────────────────────────── */
  function openLetter(i) {
    if (i < 0 || i >= N || state.openIdx === i) return;
    var s = STOPS[i];
    state.openIdx = i;
    elLetterTab.textContent = s.day + " · " + s.name;
    elLetterTab.style.setProperty("--tab", s.tab);
    elLetterTitle.textContent = s.title;
    elLetterMeta.textContent = s.meta;
    elLetterLink.href = "../#d" + s.id;
    elLetter.hidden = false;
    pop(elLetter);
    elHint.hidden = true;
    elStamp.classList.remove("is-on");
    sfx.click();
    typewrite(elLetterText, s.lines, null);
    if (!state.delivered.has(s.id)) {
      state.delivered.add(s.id);
      save();
      refreshList();
      sfx.ding();
    }
  }

  function sealLetter() {
    if (state.openIdx < 0) return;
    if (finishTyping()) { /* first press finishes typing */ }
    state.openIdx = -1;
    elLetter.hidden = true;
    elHint.hidden = state.mode !== "play";
    sfx.click();
    if (state.delivered.size >= N && !state.endingShown) {
      state.endingShown = true;
      setTimeout(showEnding, 320);
    }
  }

  function showEnding() {
    elEnding.hidden = false;
    sfx.ding();
  }
  elSeal.addEventListener("click", sealLetter);
  elAgain.addEventListener("click", function () {
    state.delivered.clear();
    save();
    state.endingShown = false;
    elEnding.hidden = true;
    state.theta = STOPS[0].alpha - 0.34;
    state.target = null; state.openIdx = -1; state.near = -1; state.lastAuto = -1;
    elLetter.hidden = true; elHint.hidden = false;
    elStamp.classList.remove("is-on");
    refreshList();
    sfx.click();
  });
  /* clicking the dimmer around the ending card continues */
  elEnding.addEventListener("click", function (e) { if (e.target === elEnding) elEnding.hidden = true; });

  /* ── checklist behaviour ─────────────────────────────────── */
  elListToggle.addEventListener("click", function () {
    var collapsed = elListCard.classList.toggle("is-collapsed");
    elListToggle.setAttribute("aria-expanded", collapsed ? "false" : "true");
    sfx.click();
  });

  function travelTo(i) {
    if (state.mode !== "play" && state.mode !== "intro") return;
    if (state.mode === "intro") { finishTyping(); enterPlay(); }
    if (state.openIdx >= 0) sealLetter();
    state.target = STOPS[i].alpha;
    state.autoOpen = i;
    sfx.click();
    if (elListCard.classList.contains("is-collapsed")) { /* keep collapsed */ }
    else if (window.innerWidth < 720) { elListCard.classList.add("is-collapsed"); elListToggle.setAttribute("aria-expanded", "false"); }
  }

  /* ── input ───────────────────────────────────────────────── */
  var keys = { left: false, right: false, shift: false };
  var pointer = { active: false, dir: 0, id: -1 };

  window.addEventListener("keydown", function (e) {
    var k = e.key;
    if (k === "ArrowLeft" || k === "a" || k === "A") { keys.left = true; e.preventDefault(); }
    else if (k === "ArrowRight" || k === "d" || k === "D") { keys.right = true; e.preventDefault(); }
    else if (k === "Shift") keys.shift = true;
    else if (k === " " || k === "Enter") {
      if (state.mode === "loading" || state.mode === "drop") return;
      e.preventDefault();
      if (state.mode === "title") { elBegin.click(); return; }
      if (state.mode === "intro") { advanceIntro(); return; }
      if (state.openIdx >= 0) { sealLetter(); return; }
      if (state.near >= 0) { openLetter(state.near); return; }
    }
    else if (k === "e" || k === "E") {
      if (state.openIdx >= 0) { sealLetter(); }
      else if (state.mode === "play" && state.near >= 0) { openLetter(state.near); }
    }
    else if (k === "Escape") {
      if (state.openIdx >= 0) sealLetter();
      else if (!elEnding.hidden) elEnding.hidden = true;
    }
  });
  window.addEventListener("keyup", function (e) {
    var k = e.key;
    if (k === "ArrowLeft" || k === "a" || k === "A") keys.left = false;
    else if (k === "ArrowRight" || k === "d" || k === "D") keys.right = false;
    else if (k === "Shift") keys.shift = false;
  });

  function hitStop(x, y) {
    for (var i = 0; i < N; i++) {
      var s = STOPS[i];
      if (s._sx === undefined) continue;
      var dx = x - s._sx, dy = y - s._sy;
      if (dx * dx + dy * dy < s._sr * s._sr) return i;
    }
    return -1;
  }

  cv.addEventListener("pointerdown", function (e) {
    if (state.mode === "title") { elBegin.click(); return; }
    if (state.mode !== "play") return;
    var hit = hitStop(e.clientX, e.clientY);
    if (hit >= 0) {
      if (state.near === hit) { openLetter(hit); }
      else { state.target = STOPS[hit].alpha; state.autoOpen = hit; }
      return;
    }
    pointer.active = true; pointer.id = e.pointerId;
    pointer.dir = e.clientX < W / 2 ? -1 : 1;
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  });
  cv.addEventListener("pointermove", function (e) {
    if (!pointer.active || e.pointerId !== pointer.id) return;
    pointer.dir = e.clientX < W / 2 ? -1 : 1;
  });
  function releasePointer(e) {
    if (e && e.pointerId !== undefined && e.pointerId !== pointer.id) return;
    pointer.active = false; pointer.id = -1;
  }
  cv.addEventListener("pointerup", releasePointer);
  cv.addEventListener("pointercancel", releasePointer);

  /* clicking the intro / letter card advances text */
  elIntro.addEventListener("click", function () {
    if (state.typing) finishTyping(); else advanceIntro();
  });
  elLetter.addEventListener("click", function (e) {
    if (e.target.closest("a,button")) return;
    if (state.typing) finishTyping();
  });

  /* hint wording for touch devices */
  if ("ontouchstart" in window || navigator.maxTouchPoints > 0) {
    elHint.textContent = "hold the left / right side to walk · tap a delivery in the list";
  }

  /* audio toggle */
  elAudio.addEventListener("click", function () {
    sfx.on = !sfx.on;
    elAudio.setAttribute("aria-pressed", sfx.on ? "true" : "false");
    elAudio.textContent = sfx.on ? "♪" : "✕";
    if (sfx.on) { sfx.ensure(); sfx.click(); }
  });

  /* ── update loop ─────────────────────────────────────────── */
  var last = performance.now();

  function update(dt, t) {
    /* camera */
    var T = titleCam(), P = playCam();
    if (state.mode === "title" || state.mode === "loading") {
      cam.cx = T.cx; cam.cy = T.cy; cam.R = T.R;
      if (state.mode === "title" && elTitle && !elTitle.hidden) state.theta += dt * 0.1;
    } else if (state.mode === "drop") {
      state.drop = Math.min(1, state.drop + dt / 1.9);
      var e = 1 - Math.pow(1 - state.drop, 3);
      cam.cx = lerp(T.cx, P.cx, e); cam.cy = lerp(T.cy, P.cy, e); cam.R = lerp(T.R, P.R, e);
      if (state.drop >= 1) onDropDone();
    } else {
      cam.cx = P.cx; cam.cy = P.cy; cam.R = P.R;
    }

    if (state.mode === "play") {
      if (state.birds < 1) state.birds = Math.min(1, state.birds + dt / 2.2);

      var dir = 0, run = false;
      if (state.target !== null) {
        var d = angDiff(state.target, state.theta);
        if (Math.abs(d) < 0.02) {
          state.theta = state.target; state.target = null;
          var ao = state.autoOpen; state.autoOpen = null;
          state.moving = false;
          if (ao !== null) openLetter(ao);
        } else { dir = Math.sign(d); run = true; }
      } else {
        if (keys.left) dir -= 1;
        if (keys.right) dir += 1;
        if (pointer.active) dir += pointer.dir;
        run = keys.shift;
      }
      dir = clamp(dir, -1, 1);
      state.moving = dir !== 0;
      if (dir !== 0 && state.openIdx < 0) {
        var speed = run ? 1.35 : 0.82;
        state.theta += dir * speed * dt;
        state.face = dir > 0 ? 1 : -1;
        state.walkPhase += dt * (run ? 13 : 9);
        state.stepT -= dt;
        if (state.stepT <= 0) { sfx.step(); state.stepT = run ? 0.2 : 0.3; }
        /* cancel auto-walk if the walker takes over */
        if (state.target === null && state.autoOpen !== null) state.autoOpen = null;
      }
      state.theta = ((state.theta % TAU) + TAU) % TAU;

      /* nearest stop */
      var best = -1, bestD = 0.15;
      for (var i = 0; i < N; i++) {
        var dd = Math.abs(angDiff(STOPS[i].alpha, state.theta));
        if (dd < bestD) { bestD = dd; best = i; }
      }
      if (best !== state.near) {
        state.near = best;
        if (best >= 0) {
          elStamp.textContent = STOPS[best].name;
          elStamp.classList.add("is-on");
        } else {
          elStamp.classList.remove("is-on");
        }
        refreshList();
      }
      if (state.near >= 0 && state.openIdx < 0 && !state.delivered.has(STOPS[state.near].id) && state.lastAuto !== state.near) {
        state.lastAuto = state.near;
        openLetter(state.near);
      }
      if (state.near < 0) state.lastAuto = -1;
      if (state.openIdx >= 0) { state.moving = false; }
    }
  }

  function loop(now) {
    requestAnimationFrame(loop);
    var dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    var t = now / 1000;
    update(dt, t);
    render(t);
  }

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(loop);

  /* debug hook for tests */
  window.__taipeiPost = {
    state: state,
    stops: STOPS,
    openLetter: openLetter,
    sealLetter: sealLetter,
    travelTo: travelTo,
    enterPlay: enterPlay
  };
})();
