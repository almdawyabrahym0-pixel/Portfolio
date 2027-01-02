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
  var DUR = 13.2;                        // seconds of choreography before the CTA holds
  var START = 6.25;                      // one beat, not six: open on the last world
  var TS = 3.0 / (DUR - START);          // 3.0s from first frame to the CTA (was 11.5s)
  var host = document.getElementById("i2-root");
  var canvas = document.getElementById("i2-canvas");
  var bar = document.getElementById("i2-bar");
  var skipBtn = document.getElementById("i2-skip");
  var final = document.getElementById("i2-final");
  var caps = Array.prototype.slice.call(document.querySelectorAll(".i2-cap"));
  var finished = false, running = false, t0 = 0, raf = 0;

  api.ready = true;
  api.done = function () { try { localStorage.setItem("intro3d:v2", "1"); } catch (e) {} };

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
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, powerPreference: lowPower ? "low-power" : "high-performance" });
  } catch (e) { bail(); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  if (renderer.outputEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x04070E);
  scene.fog = new THREE.FogExp2(0x04070E, 0.052);
  camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 220);

  /* ---------- lights ---------- */
  scene.add(new THREE.HemisphereLight(0x22344f, 0x04060b, 0.55));
  var key = new THREE.SpotLight(0xCFEFFF, 1.15, 26, 0.72, 0.55, 1.4);
  key.position.set(1.6, 7.2, 3.2);
  key.target.position.set(0, 1.1, 0);
  scene.add(key); scene.add(key.target);
  var rim = new THREE.PointLight(0x22D3EE, 5.2, 20, 2);
  rim.position.set(2.2, 2.1, -2.4); scene.add(rim);
  var fill = new THREE.PointLight(0x14314f, 1.6, 20, 2);
  fill.position.set(3.4, 1.4, 2.2); scene.add(fill);
  var back = new THREE.SpotLight(0x9BE9F8, 7.0, 20, 0.95, 0.9, 1.1);
  back.position.set(-1.1, 4.2, -3.6);
  back.target.position.set(0, 1.2, 0);
  scene.add(back); scene.add(back.target);

  /* ---------- world 1: data field ---------- */
  var data = new THREE.Group(); scene.add(data);
  var grid = new THREE.GridHelper(160, 80, 0x0d4a63, 0x082231);
  grid.material.transparent = true; grid.material.opacity = 0.5; grid.position.y = 0;
  data.add(grid);

  var N = lowPower ? 700 : 1900;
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
  var pMat = new THREE.PointsMaterial({ color: 0x7DE9FB, size: 0.085, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
  var points = new THREE.Points(pGeo, pMat); data.add(points);

  var scan = new THREE.Mesh(
    new THREE.PlaneGeometry(64, 0.09),
    new THREE.MeshBasicMaterial({ color: 0x7DE9FB, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  scan.rotation.x = -Math.PI / 2; scan.position.y = 0.03; data.add(scan);
  var scan2 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.09, 64),
    new THREE.MeshBasicMaterial({ color: 0x22D3EE, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  scan2.rotation.x = -Math.PI / 2; scan2.position.y = 0.03; data.add(scan2);

  var cols = new THREE.Group(); data.add(cols);
  var colCount = lowPower ? 10 : 26;
  for (var c = 0; c < colCount; c++) {
    var h = 1.2 + Math.random() * 6.5;
    var g = new THREE.BoxGeometry(0.045, h, 0.045);
    var m = new THREE.MeshBasicMaterial({ color: 0x22D3EE, transparent: true, opacity: 0.16 + Math.random() * 0.3 });
    var bar1 = new THREE.Mesh(g, m);
    var ang = Math.random() * Math.PI * 2, rad = 2.6 + Math.random() * 13;
    bar1.position.set(Math.cos(ang) * rad, h / 2, Math.sin(ang) * rad);
    bar1.userData.base = h; bar1.userData.ph = Math.random() * 6.28;
    cols.add(bar1);
  }

  /* ---------- the figure (world 2/3) ---------- */
  var figure = new THREE.Group(); scene.add(figure);
  var figureReady = false, mixer = null, idleAction = null, figMats = [];

  var cone = new THREE.Mesh(
    new THREE.ConeGeometry(2.35, 7.4, 44, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x7DE9FB, transparent: true, opacity: 0.038, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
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
          var nm = (mm.name || '') + '';
          var isJacket = /jacket|suit/i.test(nm) && !/trouser/i.test(nm);
          mm.metalness = isJacket ? 0.18 : 0.0;
          mm.roughness = isJacket ? 0.62 : 1.0;
          if ('specularIntensity' in mm) mm.specularIntensity = isJacket ? 0.3 : 0.15;
          if ('clearcoat' in mm) mm.clearcoat = 0;
          if (mm.color) mm.color.setHex(isJacket ? 0x0d1a2c : 0x060a10);
          if (mm.emissive) { mm.emissive.setHex(isJacket ? 0x0a2b38 : 0x03151d); mm.emissiveIntensity = isJacket ? 0.5 : 0.35; }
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
    if (window.MeshoptDecoder && loader.setMeshoptDecoder) {
      try { loader.setMeshoptDecoder(window.MeshoptDecoder); } catch (e) {}
    }
    loader.load("assets/intro/character-opt.glb", function (g) { try { dressFigure(g); } catch (e) { window.__i2err = String((e && e.stack) || e).slice(0, 400); } },
      function (ev) { if (window.__i2bytes && ev && ev.total) window.__i2bytes(607784 + 103311 + 25217 + 24000 + ev.loaded, 680552); },
      function (e) { window.__i2err = "load:" + String(e).slice(0, 200); });
  }

  /* ---------- scene 3/4: the stack, a live-looking chart, the product ---------- */
  function labelTexture(lines, w, h, accent) {
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    var g = c.getContext("2d");
    g.fillStyle = "rgba(7,14,24,0.72)";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = accent || "rgba(96,214,255,0.55)";
    g.lineWidth = 3;
    g.strokeRect(1.5, 1.5, w - 3, h - 3);
    g.textBaseline = "middle";
    var y = h / 2;
    var pad = 30;
    function fit(text, px, weight, family) {
      var size = px;
      g.font = weight + " " + Math.round(size) + "px " + family;
      while (size > 10 && g.measureText(text).width > w - pad * 2) {
        size -= 2;
        g.font = weight + " " + Math.round(size) + "px " + family;
      }
      return size;
    }
    g.fillStyle = "#dcecff";
    fit(lines[0], h * 0.34, "600", "Outfit, system-ui, sans-serif");
    g.fillText(lines[0], pad, y - (lines[1] ? h * 0.13 : 0));
    if (lines[1]) {
      g.fillStyle = "#7fc6e8";
      fit(lines[1], h * 0.2, "500", "'Plus Jakarta Sans', system-ui, sans-serif");
      g.fillText(lines[1], pad, y + h * 0.2);
    }
    var t = new THREE.CanvasTexture(c);
    if (t.encoding !== undefined) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 2;
    return t;
  }

  function chartTexture() {
    var c = document.createElement("canvas");
    c.width = 512; c.height = 320;
    var g = c.getContext("2d");
    g.fillStyle = "rgba(7,14,24,0.78)"; g.fillRect(0, 0, 512, 320);
    g.strokeStyle = "rgba(96,214,255,0.5)"; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 509, 317);
    g.fillStyle = "#7fc6e8";
    g.font = "600 20px 'Plus Jakarta Sans', system-ui, sans-serif";
    g.fillText("POWER BI", 24, 40);
    g.strokeStyle = "rgba(120,200,240,0.25)"; g.lineWidth = 1;
    for (var i = 0; i < 4; i++) { var y = 80 + i * 56; g.beginPath(); g.moveTo(24, y); g.lineTo(488, y); g.stroke(); }
    g.strokeStyle = "#63e3ff"; g.lineWidth = 3; g.beginPath();
    var pts = [[24, 250], [95, 214], [166, 228], [237, 150], [308, 168], [379, 110], [450, 92]];
    pts.forEach(function (pt, k) { k ? g.lineTo(pt[0], pt[1]) : g.moveTo(pt[0], pt[1]); });
    g.stroke();
    g.fillStyle = "rgba(99,227,255,0.85)";
    pts.forEach(function (pt) { g.beginPath(); g.arc(pt[0], pt[1], 4, 0, 6.3); g.fill(); });
    g.fillStyle = "rgba(160,190,215,0.75)";
    g.font = "400 15px 'Plus Jakarta Sans', system-ui, sans-serif";
    g.fillText("monthly trend", 24, 300);
    var t = new THREE.CanvasTexture(c);
    if (t.encoding !== undefined) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function makePanel(tex, w, h, x, y, z, ry) {
    var m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.rotation.y = ry || 0;
    m.userData.inAt = 0;
    m.userData.x0 = x;
    m.userData.w = w;
    m.userData.h = h;
    scene.add(m);
    return m;
  }

  var panels = [];
  var stackLabels = [
    ["Python", "pandas  \u00b7 numpy", -2.30, 2.50, 0.40, 0.22],
    ["SQL Server", "T-SQL  \u00b7 modelling", 2.25, 2.45, 0.30, -0.20],
    ["Power BI", "DAX  \u00b7 dashboards", -2.15, 1.55, 0.35, 0.18],
    ["Excel", "power query", 2.15, 1.50, 0.25, -0.16],
    ["Business Intelligence", "decisions, not charts", 0.0, 3.05, -1.20, 0.0]
  ];
  stackLabels.forEach(function (l, i) {
    var w = l[0].length > 12 ? 2.4 : 1.85;
    var p = makePanel(labelTexture([l[0], l[1]], 512, 128), w, w * 0.25, l[2], l[3], l[4], l[5]);
    p.userData.inAt = 3.95 + i * 0.30;
    p.userData.outAt = 6.0;
    panels.push(p);
  });

  var chart = makePanel(chartTexture(), 1.75, 1.09, 0.15, 2.18, -1.65, 0.0);
  chart.userData.inAt = 4.35; chart.userData.outAt = 6.05; panels.push(chart);
  var product = makePanel(
    labelTexture(["DA.HEMA INTELLIGENCE", "self-hosted analytics platform"], 1024, 256, "rgba(120,235,255,0.75)"),
    3.5, 0.88, 0.0, 2.86, -1.9, 0.0
  );
  product.userData.inAt = 6.45; product.userData.outAt = 8.45; panels.push(product);
  var product2 = makePanel(
    labelTexture(["FastAPI  \u00b7  SQL  \u00b7  BI layer", "built and operated by Ibrahim"], 1024, 256, "rgba(120,235,255,0.5)"),
    2.7, 0.68, 0.0, 2.16, -1.9, 0.0
  );
  product2.userData.inAt = 6.95; product2.userData.outAt = 8.45; panels.push(product2);

  /* ---------- camera choreography ---------- */
  var KEYS = [
    { t: 0.0,  p: [0.0, 1.50, 16.8], l: [0.0, 1.45, 0.0] },
    { t: 2.0,  p: [1.0, 1.70, 12.2], l: [0.0, 1.35, 0.0] },
    { t: 3.9,  p: [1.7, 1.90, 9.0],  l: [0.0, 1.30, 0.0] },
    { t: 6.3,  p: [0.0, 2.05, 9.4],  l: [0.0, 1.45, 0.0] },
    { t: 8.7,  p: [0.0, 2.40, 9.5],  l: [0.0, 1.80, 0.0] },
    { t: 11.2, p: [0.0, 2.62, 9.3],  l: [0.0, 1.86, 0.0] },
    { t: 13.2, p: [0.0, 2.58, 9.4],  l: [0.0, 1.82, 0.0] }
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
    { from: 0.55, to: 3.05, el: caps[0] },
    { from: 3.35, to: 5.95, el: caps[1] },
    { from: 6.25, to: 8.35, el: caps[2] }
  ];
  var shown = [false, false, false], finalOn = false, finalMarked = false, finalDone = false;
  var countEl = document.getElementById("i2-count");
  var countPct = countEl ? countEl.querySelector("i") : null;
  var countIdx = countEl ? countEl.querySelector("b") : null;
  function syncCounter(t) {
    if (!countPct) return;
    countPct.textContent = Math.round(Math.max(0, Math.min(1, (t - START) / (DUR - START))) * 100) + "%";
    var scene = t < 3.2 ? "01" : t < 6.1 ? "02" : t < 8.5 ? "03" : t < 10.1 ? "04" : "05";
    if (countIdx.textContent !== scene) countIdx.textContent = scene;
  }
  var capCur = -1, capPending = -1, capPendingAt = 0, CAP_GAP = 0.26;
  function syncCaptions(t) {
    var want = -1;
    for (var i = 0; i < PHASES.length; i++) {
      if (t >= PHASES[i].from && t <= PHASES[i].to) { want = i; break; }
    }
    if (want !== capCur) {
      if (capCur >= 0 && PHASES[capCur].el) { PHASES[capCur].el.classList.remove("on"); shown[capCur] = false; }
      capCur = want;
      if (want >= 0) { capPending = want; capPendingAt = t + CAP_GAP; }
      else capPending = -1;
    }
    if (capPending >= 0 && t >= capPendingAt && PHASES[capPending].el) {
      PHASES[capPending].el.classList.add("on"); shown[capPending] = true; capPending = -1;
    }
    if (t >= 8.75 && !finalOn) { finalOn = true; final.classList.add("on"); }
    if (t >= 10.1 && !finalMarked) { finalMarked = true; final.classList.add("marked"); }
    if (t >= DUR - 0.06 && !finalDone) { finalDone = true; final.classList.add("done"); }
  }

  /* ---------- loop ---------- */
  var elapsed = START, last = 0, startAt = 0, pausedTotal = 0, hiddenAt = 0, lastDom = 0;
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) hiddenAt = performance.now();
    else if (hiddenAt) { pausedTotal += performance.now() - hiddenAt; hiddenAt = 0; }
  });
  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (!last) last = now;
    var dt = Math.min(1 / 30, (now - last) / 1000); last = now;
    // wall-clock timeline: the choreography keeps its real length on slow devices too
    elapsed = START + (now - startAt - pausedTotal) / 1000 / TS;
    if (finished) elapsed = DUR;
    var t = Math.min(elapsed, DUR + 0.001);

    cameraAt(t);
    var p = Math.max(0, Math.min(1, (elapsed - START) / (DUR - START)));
    if (now - lastDom > 160) {
      lastDom = now;
      if (bar) bar.style.width = (p * 100).toFixed(1) + "%";
      syncCounter(t);
    }

    scan.position.z = -30 + ((t * 9) % 60);
    scan.material.opacity = 0.6 * Math.max(0, 1 - t / 3.6);
    scan2.position.x = -30 + ((t * 6.5) % 60);
    scan2.material.opacity = 0.34 * Math.max(0, 1 - t / 3.6);
    data.rotation.y += dt * 0.028;
    points.rotation.y -= dt * 0.012;
    for (var i = 0; i < cols.children.length; i++) {
      var b = cols.children[i], ud = b.userData;
      b.position.y = (ud.base / 2) + Math.sin(elapsed * 0.55 + ud.ph) * (ud.base * 0.16);
      b.material.opacity = (0.10 + 0.22 * (0.5 + 0.5 * Math.sin(elapsed * 0.8 + ud.ph))) * (1 - 0.72 * Math.min(1, Math.max(0, (t - 8.3) / 1.5)));
    }
    if (mixer) mixer.update(dt);

    var near = 1 - Math.min(1, Math.max(0, (t - 3.0) / 2.2));
    grid.material.opacity = (0.12 + 0.38 * near) * (1 - 0.7 * Math.min(1, Math.max(0, (t - 8.3) / 1.5)));
    pMat.opacity = 0.55 + 0.4 * near;

    var spot = Math.min(1, Math.max(0, (t - 0.55) / 1.5));
    cone.material.opacity = 0.038 * spot;
    pool.material.opacity = 0.16 * spot;
    ring.material.opacity = (0.32 * spot) * (0.72 + 0.28 * Math.sin(elapsed * 2.1));
    var endFade = Math.min(1, Math.max(0, (t - 7.6) / 2.2));
    // floating stack panels: rise and fade in on their cue, drift while they live, clear out for the identity
    for (var pi = 0; pi < panels.length; pi++) {
      var pn = panels[pi], inAt = pn.userData.inAt;
      var pIn = Math.min(1, Math.max(0, (t - inAt) / 0.55));
      var e = pIn * pIn * (3 - 2 * pIn);
      var pOut = Math.min(1, Math.max(0, (t - (pn.userData.outAt || 99)) / 0.4));
      pOut = pOut * pOut * (3 - 2 * pOut);
      pn.material.opacity = 0.94 * e * (1 - pOut);
      pn.position.y = pn.userData.y0 === undefined ? (pn.userData.y0 = pn.position.y) : pn.userData.y0;
      pn.position.y = pn.userData.y0 + (1 - e) * -0.22 + Math.sin(t * 0.9 + pi) * 0.012;
      pn.visible = pn.material.opacity > 0.004;
    }
    // scene 1 is the system alone: the figure only exists once the beam finds it
    var reveal = Math.min(1, Math.max(0, (t - 1.35) / 0.9));
    reveal = reveal * reveal * (3 - 2 * reveal);
    for (var fm = 0; fm < figMats.length; fm++) {
      figMats[fm].opacity = reveal;
      figMats[fm].transparent = reveal < 0.995;
      figMats[fm].depthWrite = reveal >= 0.995;
    }
    // the data field recedes behind the identity card
    var fieldDim = 1 - 0.7 * Math.min(1, Math.max(0, (t - 8.3) / 1.5));
    pMat.opacity = (0.28 + 0.55 * near) * fieldDim;
    // the figure steps back into the pool of light as the name takes the frame
    figure.position.y = -1.02 * endFade;
    figure.scale.setScalar(1.18 - 0.10 * endFade);
    key.intensity = (0.22 + 1.1 * spot) * (1 - 0.62 * endFade);
    rim.intensity = (2.4 + 4.0 * Math.min(1, Math.max(0, (t - 5.2) / 2.0))) * (1 - 0.35 * endFade);
    back.intensity = 5.8 + 3.8 * Math.min(1, Math.max(0, (t - 3.6) / 1.8));

    syncCaptions(t);
    renderer.render(scene, camera);
    if (!api.painted) {
      api.painted = true;
      var st = document.getElementById("i2-static");
      if (st) { st.style.transition = "none"; st.style.opacity = "0"; st.style.display = "none"; if (st.parentNode) st.parentNode.removeChild(st); }
    }
  }

  // portrait screens have a much narrower field, so the floating cards tuck inward
  function layoutPanels() {
    var aspect = camera.aspect;
    // visible half-width at the panels' depth on the closest camera key (z = 9.0)
    var halfH = 9.0 * Math.tan(camera.fov * Math.PI / 360);
    var halfW = halfH * aspect;
    var narrow = aspect < 1;
    var sc = narrow ? 0.72 : 1;
    var margin = Math.max(0.05, halfW * 0.035);
    for (var i = 0; i < panels.length; i++) {
      var p = panels[i];
      p.scale.setScalar(sc);
      var hw = (p.userData.w || 1.85) * 0.5 * sc;
      var maxX = Math.max(0.10, halfW - hw - margin);
      var x0 = p.userData.x0 || 0;
      p.position.x = x0 > maxX ? maxX : (x0 < -maxX ? -maxX : x0);
    }
  }
  function resize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    layoutPanels();
  }
  layoutPanels();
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
    elapsed = START; last = 0; startAt = performance.now(); pausedTotal = 0;
    final.classList.remove("on"); final.classList.remove("marked"); final.classList.remove("done");
    finalDone = false;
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
