/* DA.HEMA premium layer: scroll reveal + project search.
   Both are progressive: with JavaScript off the page keeps every card and
   every section visible. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* reveal --------------------------------------------------------------- */
  function reveal() {
    var targets = document.querySelectorAll(".section .wrap > *, .card, .featured .wrap > *");
    if (reduce || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    Array.prototype.forEach.call(targets, function (el, i) {
      if (el.classList.contains("hero-grid") || el.closest(".hero")) return;
      el.classList.add("reveal");
      el.style.transitionDelay = Math.min(i % 4, 3) * 45 + "ms";
      io.observe(el);
    });
    // Safety net: if the observer never reports (an engine quirk, a blocked
    // callback, a script error above), nothing stays invisible for long.
    setTimeout(function () {
      Array.prototype.forEach.call(targets, function (el) {
        if (!el.classList.contains("is-in")) el.classList.add("is-in");
      });
    }, 2500);
  }

  /* search + combined filters -------------------------------------------- */
  function search() {
    var input = document.getElementById("workSearch");
    var grid = document.getElementById("workGrid");
    if (!input || !grid) return;
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".card"));
    var empty = document.getElementById("workEmpty");
    var clear = document.getElementById("workClear");
    var filters = Array.prototype.slice.call(document.querySelectorAll(".filter[data-filter]"));
    var active = [];

    function apply() {
      var q = input.value.trim().toLowerCase();
      var shown = 0;
      cards.forEach(function (card) {
        var cat = " " + (card.getAttribute("data-cat") || "") + " ";
        var text = (card.innerText || "").toLowerCase();
        var findings = (card.getAttribute("data-findings") || "").toLowerCase();
        var catOk = active.every(function (f) { return cat.indexOf(" " + f + " ") !== -1; });
        var qOk = !q || text.indexOf(q) !== -1 || findings.indexOf(q) !== -1;
        var ok = catOk && qOk;
        card.hidden = !ok;
        if (ok) shown++;
      });
      if (empty) empty.classList.toggle("show", shown === 0);
    }

    input.addEventListener("input", apply);
    filters.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var f = btn.getAttribute("data-filter");
        if (f === "all") active = [];
        else {
          var i = active.indexOf(f);
          if (i === -1) active.push(f); else active.splice(i, 1);
        }
        filters.forEach(function (o) {
          var of = o.getAttribute("data-filter");
          o.setAttribute("aria-pressed", String(of === "all" ? active.length === 0 : active.indexOf(of) !== -1));
        });
        apply();
      });
    });
    if (clear) clear.addEventListener("click", function () {
      active = [];
      filters.forEach(function (o) { o.setAttribute("aria-pressed", String(o.getAttribute("data-filter") === "all")); });
      input.value = "";
      apply();
      input.focus();
    });
    apply();
  }

  function boot() {
    document.documentElement.setAttribute("data-premium", "on");
    reveal(); search();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

/* pointer glow ------------------------------------------------------------ */
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;
  if (!window.matchMedia || !window.matchMedia("(hover:hover) and (pointer:fine)").matches) return;
  var el = document.createElement("div");
  el.className = "dh-cursor";
  el.setAttribute("aria-hidden", "true");
  document.body.appendChild(el);
  var tx = 0, ty = 0, x = 0, y = 0, live = false, raf = 0;
  function loop() {
    x += (tx - x) * 0.18; y += (ty - y) * 0.18;
    el.style.transform = "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0)";
    raf = Math.abs(tx - x) > 0.4 || Math.abs(ty - y) > 0.4 ? requestAnimationFrame(loop) : 0;
  }
  document.addEventListener("pointermove", function (e) {
    if (e.pointerType && e.pointerType !== "mouse") return;
    tx = e.clientX; ty = e.clientY;
    if (!live) { live = true; x = tx; y = ty; el.classList.add("on"); }
    if (!raf) raf = requestAnimationFrame(loop);
  }, { passive: true });
  document.addEventListener("pointerover", function (e) {
    var hot = e.target && e.target.closest && e.target.closest("a,button,.card,.thumb,.tag,.cert-thumb");
    el.classList.toggle("hot", !!hot);
  }, { passive: true });
  document.addEventListener("pointerleave", function () { el.classList.remove("on"); });
})();

/* technology ecosystem: pick a tool, dim the projects that do not use it --- */
(function () {
  var eco = document.querySelector(".eco");
  if (!eco) return;
  var nodes = Array.prototype.slice.call(eco.querySelectorAll(".eco-node"));
  var status = document.getElementById("ecoStatus");
  var cards = Array.prototype.slice.call(document.querySelectorAll("#work .card"));
  var current = null;
  function apply(tool) {
    var n = 0;
    cards.forEach(function (c) {
      var tags = Array.prototype.map.call(c.querySelectorAll(".tag"), function (t) { return t.textContent.trim(); });
      var hit = !tool || tags.indexOf(tool) !== -1;
      c.classList.toggle("is-dim", !!tool && !hit);
      if (tool && hit) n++;
    });
    nodes.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.tool === tool)); });
    if (status) {
      var ar = document.documentElement.getAttribute("lang") === "ar";
      status.textContent = tool
        ? (ar ? "بيعرض " + n + " من " + cards.length + " مشروع بيستخدموا " + tool + " — اضغط تاني تلغي الفلتر"
              : "Showing " + n + " of " + cards.length + " projects that use " + tool + " — click again to clear")
        : "";
    }
    current = tool;
  }
  nodes.forEach(function (b) {
    b.addEventListener("click", function () { apply(current === b.dataset.tool ? null : b.dataset.tool); });
  });
})();

/* timeline: collapse entries, jump by year, draw the rail as you scroll ----- */
(function () {
  var tl = document.querySelector("#experience .timeline");
  if (!tl) return;
  var jobs = Array.prototype.slice.call(tl.querySelectorAll(".job"));
  jobs.forEach(function (job) {
    var btn = job.querySelector(".job-toggle");
    var list = job.querySelector("ul");
    if (!btn || !list) return;
    // never cap the open height: a stale scrollHeight clipped the last bullet
    list.style.maxHeight = "none";
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      if (open) {
        list.style.maxHeight = list.scrollHeight + "px";
        requestAnimationFrame(function () {
          list.style.maxHeight = "0px";
          job.classList.add("is-collapsed");
        });
      } else {
        job.classList.remove("is-collapsed");
        list.style.maxHeight = list.scrollHeight + "px";
        list.addEventListener("transitionend", function done(e) {
          if (e.propertyName !== "max-height") return;
          list.removeEventListener("transitionend", done);
          if (btn.getAttribute("aria-expanded") === "true") list.style.maxHeight = "none";
        });
      }
    });
  });
  var chips = Array.prototype.slice.call(document.querySelectorAll(".tl-year"));
  var yearOf = function (job) {
    var w = job.querySelector(".when");
    return w ? (w.textContent.match(/20\d\d/g) || []) : [];
  };
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var y = chip.dataset.year;
      var active = chip.getAttribute("aria-pressed") === "true";
      chips.forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
      if (active) { jobs.forEach(function (j) { j.classList.remove("is-match", "is-faded"); }); return; }
      chip.setAttribute("aria-pressed", "true");
      var first = null;
      jobs.forEach(function (j) {
        var hit = yearOf(j).indexOf(y) !== -1;
        j.classList.toggle("is-match", hit);
        j.classList.toggle("is-faded", !hit);
        if (hit && !first) first = j;
      });
      if (first) first.scrollIntoView({ block: "center", behavior: "smooth" });
    });
  });
  var bar = tl.querySelector(".tl-progress");
  if (bar && !reduce()) {
    var onScroll = function () {
      var r = tl.getBoundingClientRect();
      var total = r.height || 1;
      var seen = Math.min(Math.max(window.innerHeight * 0.65 - r.top, 0), total);
      bar.style.height = seen + "px";
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
  }
  function reduce() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
})();

/* V2.0: reading progress, back-to-top, smart header ---------------------- */
(function () {
  "use strict";
  var bar = document.querySelector(".scroll-progress i");
  var top = document.getElementById("toTop");
  var header = document.querySelector(".site-header");
  var lastY = window.pageYOffset || 0;
  var ticking = false;

  function paint() {
    ticking = false;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.width = (h > 0 ? Math.min(100, (y / h) * 100) : 0).toFixed(2) + "%";
    if (top) top.classList.toggle("on", y > 700);
    if (header) {
      var menuOpen = document.querySelector(".nav-links.open");
      if (menuOpen || y < 240) header.classList.remove("is-hidden");
      else if (y > lastY + 6) header.classList.add("is-hidden");
      else if (y < lastY - 6) header.classList.remove("is-hidden");
    }
    lastY = y;
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", paint);
  paint();

  if (top) top.addEventListener("click", function () {
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  });
})();

/* V3.0: certificate category filter -------------------------------------- */
(function () {
  var btns = document.querySelectorAll(".cert-filter");
  var groups = document.querySelectorAll("[data-cert-group]");
  if (!btns.length || !groups.length) return;
  btns.forEach(function (b) {
    b.addEventListener("click", function () {
      var want = b.getAttribute("data-cert");
      btns.forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
      groups.forEach(function (g) {
        g.hidden = !(want === "all" || g.getAttribute("data-cert-group") === want);
      });
    });
  });
})();
