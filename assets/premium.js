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
  }

  /* search --------------------------------------------------------------- */
  function search() {
    var input = document.getElementById("workSearch");
    var grid = document.getElementById("workGrid");
    if (!input || !grid) return;
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".card"));
    var empty = document.getElementById("workEmpty");
    var filters = Array.prototype.slice.call(document.querySelectorAll(".filter"));
    var active = "all";

    function apply() {
      var q = input.value.trim().toLowerCase();
      var shown = 0;
      cards.forEach(function (card) {
        var text = (card.innerText || "").toLowerCase();
        var cat = (card.getAttribute("data-cat") || "").toLowerCase();
        var catOk = active === "all" || cat.indexOf(active) !== -1;
        var qOk = !q || text.indexOf(q) !== -1;
        var ok = catOk && qOk;
        card.hidden = !ok;
        if (ok) shown++;
      });
      if (empty) empty.classList.toggle("show", shown === 0);
    }

    input.addEventListener("input", apply);
    filters.forEach(function (btn) {
      btn.addEventListener("click", function () {
        active = btn.getAttribute("data-filter") || "all";
        apply();
      });
    });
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
