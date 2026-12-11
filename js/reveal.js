/* ============================================================
   REVEAL — IntersectionObserver scroll-reveal
   Standarta konstantes (fiksētas, lai nedreifē starp klientiem):
     threshold 0.12 · rootMargin "0px 0px -8% 0px" · klase "in"
   ============================================================ */
(function () {
  "use strict";

  /* Init opcijas caur data-atribūtiem uz PAŠA <script> taga (nav global
     mainīgo, nav ID sadursmju). Piem.:
     <script src="js/komponente.js" data-threshold="0.2" data-root-margin="0px 0px -15% 0px"></script> */
  var thisScript = document.currentScript;
  var ds = (thisScript && thisScript.dataset) || {};

  var CONFIG = {
    selector: ds.selector || ".reveal",
    activeClass: ds.activeClass || "in",
    threshold: ds.threshold ? parseFloat(ds.threshold) : 0.12,
    rootMargin: ds.rootMargin || "0px 0px -8% 0px"
  };

  var els = Array.prototype.slice.call(document.querySelectorAll(CONFIG.selector));
  if (!els.length) { return; }

  /* Katra elementa data-reveal-delay="150" (ms) → kāpņveida parādīšanās */
  els.forEach(function (el) {
    var delay = el.getAttribute("data-reveal-delay");
    if (delay) { el.style.setProperty("--reveal-delay", delay + "ms"); }
  });

  var show = function (el) { el.classList.add(CONFIG.activeClass); };

  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) {
    els.forEach(show);
    return;
  }

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          show(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: CONFIG.threshold, rootMargin: CONFIG.rootMargin });
    els.forEach(function (el) { io.observe(el); });
  } else {
    els.forEach(show);
  }

  /* Drošības tīkls: ja IO kādā vidē (vecs WebView, aizliegts API,
     klusa kļūda) nenostrādā, pati JS pārbauda ar scroll/resize/load, vai
     elements jau ir skatā, un atklāj to manuāli. */
  var pending = els.slice();
  var ticking = false;
  var checkPending = function () {
    ticking = false;
    pending = pending.filter(function (el) {
      if (el.classList.contains(CONFIG.activeClass)) { return false; }
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight - 40 && r.bottom > 0) {
        show(el);
        return false;
      }
      return true;
    });
    if (!pending.length) {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", checkPending);
    }
  };
  var onScroll = function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(checkPending);
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", checkPending);
  window.addEventListener("load", checkPending);
  window.setTimeout(checkPending, 500);
})();
