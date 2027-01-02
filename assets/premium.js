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
