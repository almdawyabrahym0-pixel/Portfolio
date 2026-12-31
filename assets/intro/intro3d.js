/* DA.HEMA — cinematic 3D intro (Three.js, MIT).
   Builds a WebGL scene over the page, plays once, then removes every node, style and
   listener it added. The page underneath is never modified: it is only re-revealed. */
(function () {
  "use strict";
  var API = window.__intro3d;
  var root = document.documentElement;
  if (!API) return;
  var playing = root.getAttribute("data-intro3d") === "on";

  function createReplay(show) {
    if (API.replay || !document.body) return;
    var b = document.createElement("button");
    b.id = "intro3d-replay";
    b.type = "button";
    b.title = "Replay intro";
    b.setAttribute("aria-label", "Replay intro");
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>';
    b.addEventListener("click", function () {
      b.style.display = "none";
      try { window.location.href = window.location.pathname + "?intro=1"; } catch (e) {}
    });
    if (show) b.style.display = "flex";
    document.body.appendChild(b);
    API.replay = b;
  }

  if (!playing) {
    if (document.body) createReplay(true);
    else document.addEventListener("DOMContentLoaded", function () { createReplay(true); }, { once: true });
    return;
  }
  if (!window.THREE) { API.hardAbort(); return; }
  var THREE = window.THREE;

  var REVEAL = [".site-header", ".hero .eyebrow", ".hero h1", ".hero .role", ".hero .lead",
                ".hero-actions", ".hero-meta", ".portrait"];

  var renderer, scene, camera, canvas, raf = 0, running = false;
  var T0 = 0, now = 0, killed = false, disposables = [], timers = [], logoFit = 1;

  var isMobile = window.matchMedia("(max-width: 719px)").matches;
  var DUR = 8.6;

  function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
  function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3); }
  function clamp01(t) { return t < 0 ? 0 : t > 1 ? 1 : t; }
  function seg(t, a, b) { return clamp01((t - a) / (b - a)); }

  /* ---------------------------------------------------------------- page hand-back */
  function clearPageStyles() {
    for (var i = 0; i < REVEAL.length; i++) {
      var el = document.querySelector(REVEAL[i]);
      if (!el) continue;
      el.style.opacity = "";
      el.style.transform = "";
      el.style.transition = "";
      el.style.willChange = "";
    }
  }

  function revealPage(fast) {
    var els = [];
    for (var i = 0; i < REVEAL.length; i++) {
      var el = document.querySelector(REVEAL[i]);
      if (el && el.getBoundingClientRect().height > 2) els.push(el);
    }
    for (var j = 0; j < els.length; j++) {
      var e = els[j];
      if (fast) { e.style.opacity = "1"; e.style.transform = "none"; continue; }
      e.style.transition = "opacity .85s cubic-bezier(.22,.68,.16,1), transform .95s cubic-bezier(.22,.68,.16,1)";
      e.style.opacity = "0";
      e.style.transform = "translateY(26px) scale(.995)";
      e.style.willChange = "opacity, transform";
    }
    if (fast) return;
    requestAnimationFrame(function () {
      for (var k = 0; k < els.length; k++) {
        (function (el, k2) {
          setTimeout(function () {
            el.style.transitionDelay = (k2 * 0.095).toFixed(3) + "s";
            el.style.opacity = "1";
            el.style.transform = "none";
          }, 20);
        })(els[k], k);
      }
    });
  }

  /* ---------------------------------------------------------------- teardown */
  function teardown() {
    killed = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
    timers = [];
    window.removeEventListener("resize", onResize);
    document.removeEventListener("visibilitychange", onVis);
    clearPageStyles();
    if (renderer) {
      try { renderer.dispose(); } catch (e) {}
      try { if (renderer.forceContextLoss) renderer.forceContextLoss(); } catch (e) {}
    }
    renderer = null;
    for (var d = 0; d < disposables.length; d++) {
      try { disposables[d].dispose(); } catch (e) {}
    }
    disposables = [];
    if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    canvas = null;
    if (API.curtain && API.curtain.parentNode) API.curtain.parentNode.removeChild(API.curtain);
    if (API.skip && API.skip.parentNode) API.skip.parentNode.removeChild(API.skip);
    API.blocker && API.blocker.parentNode && API.blocker.parentNode.removeChild(API.blocker);
    API.blocker = null;
    if (API.replay) API.replay.style.display = "flex";
  }

  function finish() {
    if (killed) return;
    API.done();
    teardown();
  }

  function skip() {
    if (killed) return;
    API.done();
    revealPage(true);
    if (canvas) { canvas.style.transition = "opacity .3s ease"; canvas.style.opacity = "0"; }
    if (API.skip) API.skip.style.opacity = "0";
    later(teardown, 320);
  }

  API.onSkip = skip;
  API.onAbort = function () { clearPageStyles(); API.hardAbort(); };

  /* ---------------------------------------------------------------- scene */
  function radialTexture(inner, outer) {
    var s = 128, c = document.createElement("canvas");
    c.width = c.height = s;
    var g = c.getContext("2d");
    var grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0, inner);
    grd.addColorStop(0.45, outer);
    grd.addColorStop(1, "rgba(4,7,15,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    disposables.push(tex);
    return tex;
  }

  function build() {
    var w = window.innerWidth, h = window.innerHeight;

    renderer = new THREE.WebGLRenderer({ antialias: !isMobile, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.6 : 2));
    renderer.setSize(w, h);
    renderer.setClearColor(0x04070f, 1);
    renderer.outputEncoding = THREE.sRGBEncoding;
    canvas = renderer.domElement;
    canvas.id = "intro3d-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    if (API.curtain && API.curtain.parentNode) API.curtain.parentNode.removeChild(API.curtain);

    API.blocker = document.createElement("div");
    API.blocker.id = "intro3d-block";
    API.blocker.setAttribute("aria-hidden", "true");
    document.body.appendChild(API.blocker);
    if (API.skip && API.skip.parentNode !== document.body) document.body.appendChild(API.skip);

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x04070f, 0.042);
    camera = new THREE.PerspectiveCamera(52, w / h, 0.1, 140);
    camera.position.set(0, 0.15, 7.4);
    camera.lookAt(0, 0, 0);

    var COL_A = new THREE.Color(0x2f6bff), COL_B = new THREE.Color(0x6ff0ff);

    /* --- star / particle field --- */
    var COUNT = isMobile ? 1500 : 4200;
    var pos = new Float32Array(COUNT * 3), size = new Float32Array(COUNT), seed = new Float32Array(COUNT);
    for (var i = 0; i < COUNT; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 46;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 44;
      size[i] = 0.7 + Math.random() * 2.6;
      seed[i] = Math.random();
    }
    var pg = new THREE.BufferGeometry();
    pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    pg.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    pg.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    var pm = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 }, uOpacity: { value: 0 }, uPixelRatio: { value: renderer.getPixelRatio() },
        uColA: { value: COL_A }, uColB: { value: COL_B }
      },
      vertexShader: [
        "uniform float uTime; uniform float uPixelRatio;",
        "attribute float aSize; attribute float aSeed;",
        "varying float vSeed; varying float vFade;",
        "void main(){",
        "  vSeed = aSeed;",
        "  vec3 p = position;",
        "  float sp = 0.5 + fract(aSeed*7.13)*1.6;",
        "  p.z = mod(p.z + uTime*sp*1.5 + 22.0, 44.0) - 22.0;",
        "  p.x += sin(uTime*0.35 + aSeed*9.0)*0.35;",
        "  vec4 mv = modelViewMatrix * vec4(p,1.0);",
        "  gl_Position = projectionMatrix * mv;",
        "  gl_PointSize = aSize * uPixelRatio * (150.0 / max(0.001, -mv.z));",
        "  vFade = smoothstep(0.4, 3.5, -mv.z) * (1.0 - smoothstep(14.0, 24.0, -mv.z));",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform vec3 uColA; uniform vec3 uColB; uniform float uOpacity; uniform float uTime;",
        "varying float vSeed; varying float vFade;",
        "void main(){",
        "  vec2 d = gl_PointCoord - 0.5;",
        "  float r = length(d);",
        "  if (r > 0.5) discard;",
        "  float a = smoothstep(0.5, 0.02, r);",
        "  float tw = 0.55 + 0.45*sin(uTime*1.7 + vSeed*6.283);",
        "  vec3 col = mix(uColA, uColB, fract(vSeed*3.7));",
        "  gl_FragColor = vec4(col, a*uOpacity*tw*vFade);",
        "}"
      ].join("\n"),
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    var points = new THREE.Points(pg, pm);
    scene.add(points);
    disposables.push(pg, pm);

    /* --- digital floor grid --- */
    var gGeo = new THREE.PlaneGeometry(90, 90, 1, 1);
    var gMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: [
        "varying vec2 vUv; uniform float uTime; uniform float uOpacity;",
        "void main(){",
        "  vec2 u = vUv*46.0;",
        "  u.y += uTime*0.6;",
        "  vec2 g = abs(fract(u) - 0.5) / fwidth(u);",
        "  float line = 1.0 - min(min(g.x, g.y), 1.0);",
        "  float fade = smoothstep(0.55, 0.02, vUv.y) * smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);",
        "  gl_FragColor = vec4(vec3(0.24,0.62,1.0), line*fade*uOpacity*0.6);",
        "}"
      ].join("\n"),
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    var grid = new THREE.Mesh(gGeo, gMat);
    grid.rotation.x = -Math.PI / 2;
    grid.position.y = -3.1;
    grid.position.z = -4;
    scene.add(grid);
    disposables.push(gGeo, gMat);

    /* --- soft blue haze behind the mark --- */
    var glowTex = radialTexture("rgba(120,220,255,0.95)", "rgba(40,110,255,0.35)");
    var glowMat = new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    var glow = new THREE.Sprite(glowMat);
    glow.scale.set(9, 9, 1);
    glow.position.set(0, 0.1, -1.4);
    scene.add(glow);
    disposables.push(glowMat);

    /* --- the mark: the real DA.HEMA logo, three layers deep, with a light sweep --- */
    var logoGroup = new THREE.Group();
    var tex = new THREE.TextureLoader().load("assets/logo-dahema-white.png");
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    disposables.push(tex);
    var logoMats = [];
    for (var L = 0; L < 3; L++) {
      var lm = new THREE.ShaderMaterial({
        uniforms: {
          map: { value: tex }, uShine: { value: -1 }, uOpacity: { value: 0 },
          uDepth: { value: L }
        },
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: [
          "uniform sampler2D map; uniform float uShine; uniform float uOpacity; uniform float uDepth;",
          "varying vec2 vUv;",
          "void main(){",
          "  vec4 t = texture2D(map, vUv);",
          "  float band = smoothstep(0.42, 0.0, abs(vUv.x - uShine));",
          "  vec3 col = t.rgb + band*vec3(0.45,0.95,1.0)*1.1;",
          "  float dim = 1.0 - uDepth*0.5;",
          "  gl_FragColor = vec4(col*dim, t.a*uOpacity*(1.0-uDepth*0.55));",
          "}"
        ].join("\n"),
        transparent: true, depthWrite: false
      });
      logoMats.push(lm);
      var mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), lm);
      mesh.position.z = -L * 0.07;
      logoGroup.add(mesh);
      disposables.push(mesh.geometry, lm);
    }
    logoGroup.position.set(0, 0.1, 0.4);
    /* keep the mark inside the frame on narrow screens */
    var viewH = 2 * Math.tan((52 / 2) * Math.PI / 180) * 6.9;
    logoFit = Math.min(1, (viewH * (w / h) * 0.84) / 4.4);
    scene.add(logoGroup);

    /* --- portal rings --- */
    var rings = [];
    for (var R = 0; R < 2; R++) {
      var rg = new THREE.TorusGeometry(2.05 + R * 0.42, R === 0 ? 0.022 : 0.012, 8, 200);
      var rm = new THREE.MeshBasicMaterial({ color: R === 0 ? 0x6ff0ff : 0x3d7bff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      var ring = new THREE.Mesh(rg, rm);
      ring.position.z = -0.6 - R * 0.5;
      ring.rotation.x = 0.12;
      rings.push(ring);
      scene.add(ring);
      disposables.push(rg, rm);
    }

    /* --- light burst for the portal opening --- */
    var burstTex = radialTexture("rgba(210,248,255,1)", "rgba(70,160,255,0.45)");
    var burstMat = new THREE.SpriteMaterial({ map: burstTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    var burst = new THREE.Sprite(burstMat);
    burst.position.set(0, 0, 0.9);
    burst.scale.set(0.1, 0.1, 1);
    scene.add(burst);
    disposables.push(burstMat);

    T0 = performance.now();
    running = true;
    raf = requestAnimationFrame(loop);
  }

  function loop(ts) {
    if (!running || killed) return;
    var t = (performance.now() - T0) / 1000;
    var w = window.innerWidth, h = window.innerHeight;

    /* camera: slow push, then a dive through the portal */
    var camZ;
    if (t < 3.2) camZ = 7.4 - 1.1 * ease(t / 3.2);
    else if (t < 5.6) camZ = 6.3 - 1.0 * ease((t - 3.2) / 2.4);
    else camZ = 5.3 - 6.9 * ease((t - 5.6) / 1.45);
    camera.position.z = camZ;
    camera.position.y = 0.15 + Math.sin(t * 0.6) * 0.06;
    camera.lookAt(0, 0.1, -0.4);

    var points = scene.children[0], grid = scene.children[1], glow = scene.children[2];
    var logoGroup = scene.children[3], rings = [scene.children[4], scene.children[5]], burst = scene.children[6];

    points.material.uniforms.uTime.value = t;
    points.material.uniforms.uOpacity.value = seg(t, 0, 1.5);
    grid.material.uniforms.uTime.value = t;
    grid.material.uniforms.uOpacity.value = seg(t, 0.6, 2.4) * (1 - seg(t, 5.9, 6.5));

    /* mark reveal */
    var lg = seg(t, 1.15, 2.85);
    var lgEase = ease(lg);
    logoGroup.scale.setScalar(logoFit * (0.62 + 0.38 * lgEase));
    logoGroup.rotation.y = (1 - lgEase) * 0.95;
    logoGroup.rotation.x = (1 - lgEase) * 0.28;
    logoGroup.position.y = 0.1 + Math.sin(t * 1.1) * 0.05;
    var logoOut = seg(t, 5.9, 6.6);
    var logoOpacity = lg * (1 - logoOut);
    for (var i = 0; i < logoGroup.children.length; i++) {
      var m = logoGroup.children[i].material;
      m.uniforms.uOpacity.value = logoOpacity;
      m.uniforms.uShine.value = -0.4 + 1.9 * seg(t, 1.5, 3.1);
    }

    glow.material.opacity = 0.85 * seg(t, 1.0, 2.8) * (1 - seg(t, 5.9, 6.7));
    glow.scale.setScalar(8.4 + Math.sin(t * 0.9) * 0.5);

    /* rings spin up, then blow open */
    var ringIn = seg(t, 1.9, 3.7);
    var ringOut = seg(t, 5.9, 6.95);
    for (var k = 0; k < rings.length; k++) {
      var ring = rings[k];
      ring.rotation.z = t * (0.35 + k * 0.22);
      ring.material.opacity = ringIn * (1 - ringOut) * (k === 0 ? 0.95 : 0.55);
      ring.scale.setScalar(0.75 + 0.25 * ease(ringIn) + ringOut * (7 + k * 3));
      ring.position.z = -0.6 - k * 0.5 + ringOut * 2.4;
    }

    /* the portal opens */
    var bt = seg(t, 6.25, 7.05);
    burst.material.opacity = bt > 0 ? Math.sin(bt * Math.PI) * 0.74 : 0;
    burst.scale.setScalar(0.2 + 26 * ease(bt));

    renderer.render(scene, camera);

    if (t >= 6.7 && !canvas.classList.contains("fading")) {
      canvas.classList.add("fading");
      canvas.style.opacity = "0";
      if (API.skip) API.skip.style.opacity = "0";
      revealPage(false);
    }
    if (t >= DUR - 0.15) { finish(); return; }
    raf = requestAnimationFrame(loop);
  }

  function onResize() {
    if (!renderer || !camera) return;
    var w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  function onVis() {
    if (document.hidden && !killed) { /* keep the clock honest on return */ T0 = performance.now() - now * 1000; }
  }

  API.ready = true;
  if (API.skipRequested) { API.done(); API.hardAbort(); return; }
  try {
    build();
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVis);
  } catch (e) {
    clearPageStyles();
    API.hardAbort();
    return;
  }

  createReplay(false);
})();
