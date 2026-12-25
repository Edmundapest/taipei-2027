/* Taipei 2027 — WebGL hero layer: spring rain and Shifen-style sky lanterns.
   Loads three.js lazily from a CDN; if WebGL or the CDN is unavailable, the CSS
   rain + lantern fallback in the page keeps working untouched. */
(function () {
  "use strict";

  var THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
  var hero = document.querySelector(".hero");
  var canvas = document.getElementById("heroGl");
  if (!hero || !canvas) return;

  var motionOn = function () { return !document.documentElement.classList.contains("no-motion"); };
  var started = false, ready = false;
  var renderer, scene, camera, lanterns, rain, uniforms, raf = 0;
  var visible = true, frames = 0, clock = { t0: 0 };
  var mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  var scrollN = 0;

  function webglSupported() {
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
    } catch (e) { return false; }
  }

  function boot() {
    if (started || ready || !motionOn() || !webglSupported()) return;
    started = true;
    import(THREE_URL).then(function (THREE) {
      try { init(THREE); } catch (e) { started = false; console.info("WebGL hero skipped:", e && e.message); }
    }).catch(function (e) {
      started = false;
      console.info("three.js could not be loaded — using CSS rain instead:", e && e.message);
    });
  }

  function init(THREE) {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
    renderer.setClearColor(0x000000, 0);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(46, 1, 0.1, 40);
    camera.position.set(0, 0, 6.2);

    uniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uMouse: { value: new THREE.Vector2(0, 0) }
    };

    /* ── sky lanterns: rising warm points, perspective depth ── */
    var N = 54;
    var lPos = new Float32Array(N * 3);
    var lParam = new Float32Array(N * 4);
    for (var i = 0; i < N; i++) {
      var rightBias = Math.random();
      // 70% of lanterns drift on the right side, where the Taipei 101 photo is
      lPos[i * 3] = rightBias < 0.7 ? 0.4 + Math.random() * 4.2 : -4.4 + Math.random() * 4.4;
      lPos[i * 3 + 1] = Math.random() * 6.0;
      lPos[i * 3 + 2] = -2.6 + Math.random() * 5.4;
      lParam[i * 4] = 0.5 + Math.random() * 0.95;      // rise speed
      lParam[i * 4 + 1] = 0.12 + Math.random() * 0.32;  // sway
      lParam[i * 4 + 2] = 24 + Math.random() * 44;      // size
      lParam[i * 4 + 3] = Math.random();                // hue: lantern → sulphur
    }
    var lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute("position", new THREE.BufferAttribute(lPos, 3));
    lGeo.setAttribute("aParam", new THREE.BufferAttribute(lParam, 4));

    var lanternMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: [
        "uniform float uTime; uniform float uPixelRatio; uniform vec2 uMouse;",
        "attribute vec4 aParam;",
        "varying float vFade; varying float vHue;",
        "void main() {",
        "  vec3 p = position;",
        "  float y = mod(p.y + uTime * aParam.x * 0.38, 6.0) - 3.0;",
        "  p.y = y;",
        "  p.x += sin(uTime * 0.32 + p.z * 1.9 + p.y) * aParam.y + uMouse.x * (0.35 + p.z * 0.05);",
        "  p.y += uMouse.y * 0.25;",
        "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
        "  gl_Position = projectionMatrix * mv;",
        "  float life = smoothstep(-3.0, -2.2, y) * (1.0 - smoothstep(2.1, 3.0, y));",
        "  vFade = life;",
        "  vHue = aParam.w;",
        "  gl_PointSize = aParam.z * uPixelRatio * (5.6 / max(1.5, -mv.z));",
        "}"
      ].join("\n"),
      fragmentShader: [
        "varying float vFade; varying float vHue;",
        "void main() {",
        "  vec2 c = gl_PointCoord - 0.5;",
        "  float d = length(c);",
        "  float core = smoothstep(0.085, 0.0, d);",
        "  float glow = smoothstep(0.5, 0.0, d);",
        "  vec3 warm = mix(vec3(0.776, 0.278, 0.169), vec3(0.890, 0.737, 0.294), vHue);",
        "  vec3 col = warm * glow * 0.55 + vec3(1.0, 0.86, 0.6) * core * 0.85;",
        "  gl_FragColor = vec4(col, (glow * 0.5 + core * 0.85) * vFade);",
        "}"
      ].join("\n")
    });
    lanterns = new THREE.Points(lGeo, lanternMat);
    scene.add(lanterns);

    /* ── rain: 420 streaks drawn as line segments, animated in the shader ── */
    var D = 420;
    var rPos = new Float32Array(D * 2 * 3);
    var rEnd = new Float32Array(D * 2);
    var rSpeed = new Float32Array(D * 2);
    for (var d = 0; d < D; d++) {
      var bx = -5.2 + Math.random() * 10.4;
      var by = Math.random() * 7.5;
      var bz = -2.2 + Math.random() * 4.6;
      var sp = 3.4 + Math.random() * 3.2;
      for (var v = 0; v < 2; v++) {
        var idx = (d * 2 + v);
        rPos[idx * 3] = bx;
        rPos[idx * 3 + 1] = by;
        rPos[idx * 3 + 2] = bz;
        rEnd[idx] = v;
        rSpeed[idx] = sp;
      }
    }
    var rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute("position", new THREE.BufferAttribute(rPos, 3));
    rGeo.setAttribute("aEnd", new THREE.BufferAttribute(rEnd, 1));
    rGeo.setAttribute("aSpeed", new THREE.BufferAttribute(rSpeed, 1));

    var rainMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: [
        "uniform float uTime;",
        "attribute float aEnd; attribute float aSpeed;",
        "varying float vA;",
        "void main() {",
        "  float fall = mod(position.y - uTime * aSpeed, 7.5) - 3.75;",
        "  float x = mod(position.x - fall * 0.38 + 5.2, 10.4) - 5.2;",
        "  vec3 p = vec3(x, fall, position.z);",
        "  p.y += aEnd * 0.19 * (aSpeed / 4.6);",
        "  p.x += aEnd * 0.08 * (aSpeed / 4.6);",
        "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
        "  gl_Position = projectionMatrix * mv;",
        "  float edge = 1.0 - smoothstep(2.6, 3.75, abs(fall));",
        "  vA = (0.07 + 0.13 * fract(aSpeed * 7.13)) * edge;",
        "}"
      ].join("\n"),
      fragmentShader: [
        "varying float vA;",
        "void main() { gl_FragColor = vec4(0.80, 0.87, 0.85, vA); }"
      ].join("\n")
    });
    rain = new THREE.LineSegments(rGeo, rainMat);
    scene.add(rain);

    /* ── size, visibility, input ── */
    function resize() {
      var w = hero.clientWidth || 1, h = hero.clientHeight || 1;
      var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      uniforms.uPixelRatio.value = dpr;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(hero);
    else window.addEventListener("resize", resize);

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
      }, { threshold: 0.02 }).observe(hero);
    }

    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      mouse.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      mouse.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    }, { passive: true });
    hero.addEventListener("pointerleave", function () { mouse.tx = 0; mouse.ty = 0; }, { passive: true });
    window.addEventListener("scroll", function () {
      scrollN = Math.min(1, Math.max(0, window.scrollY / Math.max(1, hero.offsetHeight)));
    }, { passive: true });

    canvas.addEventListener("webglcontextlost", function (e) {
      e.preventDefault();
      ready = false; started = false;
      cancelAnimationFrame(raf);
      hero.classList.remove("webgl-on");
      console.info("WebGL context lost — back to CSS rain.");
    });

    clock.t0 = performance.now();
    ready = true;
    raf = requestAnimationFrame(frame);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!ready) return;
    if (!visible || document.hidden || !motionOn()) return;

    var t = (now - clock.t0) / 1000;
    uniforms.uTime.value = t;
    mouse.x += (mouse.tx - mouse.x) * 0.055;
    mouse.y += (mouse.ty - mouse.y) * 0.055;
    uniforms.uMouse.value.set(mouse.x, mouse.y);

    camera.position.x = mouse.x * 0.45;
    camera.position.y = -mouse.y * 0.28 + scrollN * 0.9;
    camera.lookAt(0, scrollN * 0.32, 0);

    renderer.render(scene, camera);
    frames++;

    if (frames === 1 && !hero.classList.contains("webgl-on")) hero.classList.add("webgl-on");
  }

  window.__taipeiHeroGl = {
    start: boot,
    stats: function () {
      return { ready: ready, frames: frames, active: hero.classList.contains("webgl-on"), motion: motionOn(), visible: visible };
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
