/* DA.HEMA — Intro 2.0 (Intro 2.0 brief). Free stack only: three.js r147 (MIT) + the
   GLTFLoader that ships with it + a Mixamo-rigged character stored in the repo.
   One continuous camera move through three worlds, then the mark and the way in. */
(function () {
  var api = window.__intro2 = window.__intro2 || {};
  var root = document.documentElement;
  if (root.getAttribute("data-intro2") !== "on") { api.done = api.hardAbort = function () {}; api.ready = true; return; }

  var ar = root.getAttribute("lang") === "ar";
  var reduced = false;
  try { reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var mobile = Math.min(window.innerWidth, window.innerHeight) < 700;
  var lowPower = mobile || (navigator.hardwareConcurrency || 4) <= 4;
  var DUR = 11.4;                        // seconds of choreography before the CTA holds
  var host = document.getElementById("i2-root");
  var canvas = document.getElementById("i2-canvas");
  var bar = document.getElementById("i2-bar");
  var skipBtn = document.getElementById("i2-skip");
  var final = document.getElementById("i2-final");
  var caps = Array.prototype.slice.call(document.querySelectorAll(".i2-cap"));
  var finished = false, running = false, t0 = 0, raf = 0;

  api.ready = true;
  api.done = function () { try { sessionStorage.setItem("intro3d:s", "1"); } catch (e) {} };

  var hasWebGL = (function () {
    try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); }
    catch (e) { return false; }
  })();
  function bail() { try { api.done(); } catch (e) {} root.removeAttribute("data-intro2"); if (host && host.parentNode) host.parentNode.removeChild(host); }
  api.hardAbort = bail;
  if (!hasWebGL || !window.THREE) { bail(); return; }

  /* ---------- renderer / scene ---------- */
  var THREE = window.THREE;
  var renderer, scene, camera, clock;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !lowPower, alpha: false, powerPreference: "high-performance" });
  } catch (e) { bail(); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.3 : 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  if (renderer.outputEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03060c);
  scene.fog = new THREE.FogExp2(0x03060c, 0.052);
  camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 220);

  /* ---------- lights ---------- */
  scene.add(new THREE.HemisphereLight(0x22344f, 0x04060b, 0.55));
  var key = new THREE.SpotLight(0xcfeaff, 1.15, 26, 0.72, 0.55, 1.4);
  key.position.set(1.6, 7.2, 3.2);
  key.target.position.set(0, 1.1, 0);
  scene.add(key); scene.add(key.target);
  var rim = new THREE.PointLight(0x54e2ff, 5.2, 20, 2);
  rim.position.set(2.2, 2.1, -2.4); scene.add(rim);
  var fill = new THREE.PointLight(0x14314f, 1.6, 20, 2);
  fill.position.set(3.4, 1.4, 2.2); scene.add(fill);
  var back = new THREE.SpotLight(0xbfeeff, 7.0, 20, 0.95, 0.9, 1.1);
  back.position.set(-1.1, 4.2, -3.6);
  back.target.position.set(0, 1.2, 0);
  scene.add(back); scene.add(back.target);

  /* ---------- world 1: data field ---------- */
  var data = new THREE.Group(); scene.add(data);
  var grid = new THREE.GridHelper(160, 80, 0x0d4a63, 0x082231);
  grid.material.transparent = true; grid.material.opacity = 0.5; grid.position.y = 0;
  data.add(grid);

  var N = lowPower ? 900 : 2400;
  var pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (var i = 0; i < N; i++) {
    var r = 4 + Math.pow(Math.random(), 0.6) * 26, a = Math.random() * Math.PI * 2;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = Math.random() * 14 - 0.4;
    pos[i * 3 + 2] = Math.sin(a) * r;
    seed[i] = Math.random();
  }
  var pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  var pMat = new THREE.PointsMaterial({ color: 0x9fe6ff, size: 0.055, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
  var points = new THREE.Points(pGeo, pMat); data.add(points);

  var cols = new THREE.Group(); data.add(cols);
  var colCount = lowPower ? 14 : 30;
  for (var c = 0; c < colCount; c++) {
    var h = 1.2 + Math.random() * 6.5;
    var g = new THREE.BoxGeometry(0.045, h, 0.045);
    var m = new THREE.MeshBasicMaterial({ color: 0x37c8f0, transparent: true, opacity: 0.16 + Math.random() * 0.3 });
    var bar1 = new THREE.Mesh(g, m);
    var ang = Math.random() * Math.PI * 2, rad = 2.6 + Math.random() * 13;
    bar1.position.set(Math.cos(ang) * rad, h / 2, Math.sin(ang) * rad);
    bar1.userData.base = h; bar1.userData.ph = Math.random() * 6.28;
    cols.add(bar1);
  }

  /* ---------- the figure (world 2/3) ---------- */
  var figure = new THREE.Group(); scene.add(figure);
  var figureReady = false, mixer = null, idleAction = null;

  var cone = new THREE.Mesh(
    new THREE.ConeGeometry(2.35, 7.4, 44, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x7fdcff, transparent: true, opacity: 0.038, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  cone.position.set(0, 3.7, 0); figure.add(cone);

  var pool = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 48),
    new THREE.MeshBasicMaterial({ color: 0x1aa6cf, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  pool.rotation.x = -Math.PI / 2; pool.position.y = 0.012; figure.add(pool);

  var ring = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.19, 64),
    new THREE.MeshBasicMaterial({ color: 0x8ce8ff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; figure.add(ring);

  function boneBounds() {
    var minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, v = new THREE.Vector3();
    figure.traverse(function (o) {
      if (o.isSkinnedMesh && o.skeleton && o.skeleton.bones && o.skeleton.bones.length) {
        o.skeleton.bones.forEach(function (b) {
          b.getWorldPosition(v);
          if (!isFinite(v.y)) return;
          minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y);
          minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
          minZ = Math.min(minZ, v.z); maxZ = Math.max(maxZ, v.z);
        });
      }
    });
    if (!isFinite(minY) || maxY - minY < 1e-4) return null;
    return { minY: minY, maxY: maxY, h: maxY - minY, cx: (minX + maxX) / 2, cz: (minZ + maxZ) / 2 };
  }

  function dressFigure(gltf) {
    var obj = gltf.scene || gltf.scenes[0];
    obj.traverse(function (o) {
      if (o.isMesh || o.isSkinnedMesh) {
        o.frustumCulled = false;
        o.castShadow = false;
        var mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(function (mm) {
          if (!mm) return;
          mm.vertexColors = false;
          mm.map = null; mm.normalMap = null; mm.roughnessMap = null; mm.metalnessMap = null;
          mm.aoMap = null; mm.emissiveMap = null; mm.alphaMap = null;
          mm.metalness = 0.0; mm.roughness = 1.0;
          if ('specularIntensity' in mm) mm.specularIntensity = 0.15;
          if ('clearcoat' in mm) mm.clearcoat = 0;
          if (mm.color) mm.color.setHex(0x05080c);
          if (mm.emissive) { mm.emissive.setHex(0x000000); mm.emissiveIntensity = 0; }
          mm.needsUpdate = true;
        });
      }
    });
    figure.add(obj);
    // Mixamo rigs carry their bones in centimetres while the mesh sits in metres, so the
    // rendered height has to be measured from the bones, not from the geometry box.
    scene.updateMatrixWorld(true);
    var b = boneBounds();
    if (b) {
      var k = 1.74 / b.h;
      obj.scale.multiplyScalar(k);
      scene.updateMatrixWorld(true);
      b = boneBounds();
      if (b) { obj.position.y -= b.minY; obj.position.x -= b.cx; obj.position.z -= b.cz; }
      obj.rotation.y = -0.42;
    }
    if (gltf.animations && gltf.animations.length) {
      mixer = new THREE.AnimationMixer(obj);
      var clip = null;
      for (var i = 0; i < gltf.animations.length; i++) {
        if (/idle/i.test(gltf.animations[i].name)) { clip = gltf.animations[i]; break; }
      }
      clip = clip || gltf.animations[0];
      idleAction = mixer.clipAction(clip);
      idleAction.play();
    }
    figureReady = true; api.figure = true;
  }

  if (window.THREE.GLTFLoader) {
    var loader = new THREE.GLTFLoader();
    loader.load("assets/intro/character.glb", function (g) { try { dressFigure(g); } catch (e) { window.__i2err = String((e && e.stack) || e).slice(0, 400); } },
      undefined, function (e) { window.__i2err = "load:" + String(e).slice(0, 200); });
  }

  /* ---------- camera choreography ---------- */
  var KEYS = [
    { t: 0.0,  p: [0.0, 1.30, 15.4], l: [0.0, 1.25, 0.0] },
    { t: 2.6,  p: [2.6, 2.15, 9.4],  l: [0.0, 1.45, 0.0] },
    { t: 4.9,  p: [0.9, 1.75, 6.4],  l: [0.0, 1.25, 0.0] },
    { t: 6.9,  p: [-2.05, 2.05, 5.5], l: [0.0, 1.15, 0.0] },
    { t: 8.9,  p: [0.0, 3.05, 9.2],  l: [0.0, 2.15, 0.0] },
    { t: 11.4, p: [0.0, 2.95, 9.9],  l: [0.0, 2.10, 0.0] }
  ];
  function smooth(x) { return x * x * (3 - 2 * x); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  var tmpP = new THREE.Vector3(), tmpL = new THREE.Vector3();
  function cameraAt(t) {
    var i = 0;
    while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
    var a = KEYS[i], b = KEYS[i + 1];
    var k = smooth(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))));
    tmpP.set(lerp(a.p[0], b.p[0], k), lerp(a.p[1], b.p[1], k), lerp(a.p[2], b.p[2], k));
    tmpL.set(lerp(a.l[0], b.l[0], k), lerp(a.l[1], b.l[1], k), lerp(a.l[2], b.l[2], k));
    var n = t * 0.9;
    tmpP.x += Math.sin(n * 1.7) * 0.028; tmpP.y += Math.cos(n * 1.3) * 0.020;
    // portrait screens: pull back so the whole figure stays in frame and the face never fills it
    var pull = camera.aspect < 1 ? (1 + (1 - camera.aspect) * 0.62) : 1;
    tmpP.sub(tmpL).multiplyScalar(pull).add(tmpL);
    camera.position.copy(tmpP);
    camera.lookAt(tmpL);
  }

  /* ---------- captions + final panel ---------- */
  var PHASES = [
    { from: 0.55, to: 2.85, el: caps[0] },
    { from: 3.55, to: 5.35, el: caps[1] },
    { from: 6.05, to: 7.55, el: caps[2] }
  ];
  var shown = [];
  function syncCaptions(t) {
    for (var i = 0; i < PHASES.length; i++) {
      var ph = PHASES[i], on = t >= ph.from && t <= ph.to;
      if (on !== shown[i] && ph.el) { ph.el.classList.toggle("on", on); shown[i] = on; }
    }
    if (t >= 7.95 && !final.classList.contains("on")) final.classList.add("on");
    if (t >= 9.35 && !final.classList.contains("marked")) final.classList.add("marked");
  }

  /* ---------- loop ---------- */
  var elapsed = 0, last = 0, startAt = 0, pausedTotal = 0, hiddenAt = 0;
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) hiddenAt = performance.now();
    else if (hiddenAt) { pausedTotal += performance.now() - hiddenAt; hiddenAt = 0; }
  });
  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (!last) last = now;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    // wall-clock timeline: the choreography keeps its real length on slow devices too
    elapsed = (now - startAt - pausedTotal) / 1000;
    if (finished) elapsed = DUR;
    var t = Math.min(elapsed, DUR + 0.001);

    cameraAt(t);
    var p = Math.min(1, elapsed / DUR);
    if (bar) bar.style.width = (p * 100).toFixed(2) + "%";

    data.rotation.y += dt * 0.028;
    points.rotation.y -= dt * 0.012;
    for (var i = 0; i < cols.children.length; i++) {
      var b = cols.children[i], ud = b.userData;
      b.position.y = (ud.base / 2) + Math.sin(elapsed * 0.55 + ud.ph) * (ud.base * 0.16);
      b.material.opacity = 0.10 + 0.22 * (0.5 + 0.5 * Math.sin(elapsed * 0.8 + ud.ph));
    }
    if (mixer) mixer.update(dt);

    var near = 1 - Math.min(1, Math.max(0, (t - 3.0) / 2.2));
    grid.material.opacity = 0.12 + 0.38 * near;
    pMat.opacity = 0.28 + 0.55 * near;

    var spot = Math.min(1, Math.max(0, (t - 2.9) / 2.0));
    cone.material.opacity = 0.038 * spot;
    pool.material.opacity = 0.16 * spot;
    ring.material.opacity = (0.32 * spot) * (0.72 + 0.28 * Math.sin(elapsed * 2.1));
    var endFade = Math.min(1, Math.max(0, (t - 7.6) / 2.2));
    // the figure steps back into the pool of light as the name takes the frame
    figure.position.y = -1.15 * endFade;
    figure.scale.setScalar(1 - 0.26 * endFade);
    key.intensity = (0.5 + 0.9 * spot) * (1 - 0.62 * endFade);
    rim.intensity = (2.4 + 4.0 * Math.min(1, Math.max(0, (t - 5.2) / 2.0))) * (1 - 0.35 * endFade);
    back.intensity = 4.5 + 3.5 * Math.min(1, Math.max(0, (t - 3.6) / 1.8));

    syncCaptions(t);
    renderer.render(scene, camera);
  }

  function resize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  }
  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", resize);

  /* ---------- controls ---------- */
  function finish(fast) {
    if (finished) return;
    finished = true;
    api.done();
    if (skipBtn) skipBtn.classList.add("gone");
    var ms = fast ? 420 : 720;
    host.style.transition = "opacity " + ms + "ms ease";
    host.style.opacity = "0";
    setTimeout(function () {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      root.removeAttribute("data-intro2");
      try { renderer.dispose(); } catch (e) {}
      if (host && host.parentNode) host.parentNode.removeChild(host);
      if (window.__intro2Cleaned) window.__intro2Cleaned();
    }, ms + 40);
  }
  api.finish = finish;
  api.hardAbort = function () {
    finished = true; running = false;
    if (raf) cancelAnimationFrame(raf);
    api.done();
    root.removeAttribute("data-intro2");
    if (host && host.parentNode) host.parentNode.removeChild(host);
  };

  if (skipBtn) skipBtn.addEventListener("click", function (e) { e.preventDefault(); finish(true); });
  var cta = document.getElementById("i2-enter");
  if (cta) cta.addEventListener("click", function (e) { e.preventDefault(); finish(false); });
  var again = document.getElementById("i2-again");
  if (again) again.addEventListener("click", function (e) {
    e.preventDefault();
    elapsed = 0; last = 0; startAt = performance.now(); pausedTotal = 0;
    final.classList.remove("on"); final.classList.remove("marked");
    shown = [];
    for (var i = 0; i < PHASES.length; i++) if (PHASES[i].el) PHASES[i].el.classList.remove("on");
    if (skipBtn) skipBtn.classList.remove("gone");
    if (bar) bar.style.width = "0%";
  });
  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { if (final.classList.contains("on")) finish(false); else finish(true); }
    if (e.key === "Enter" && final.classList.contains("on")) finish(false);
  });

  /* ---------- go ---------- */
  running = true; t0 = startAt = performance.now(); last = 0;
  raf = requestAnimationFrame(frame);
  if (bar) bar.style.width = "0.4%";
})();
