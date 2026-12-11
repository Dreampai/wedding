/* ============================================================
   SĀKUMS (v11, līgavas video 04.11) — aploksnes un paroles vietā: papīrs, slīdoša pāra foto lente ar monogrammu.
   Pieskāriens / klikšķis / Enter jebkur → ekrāns izgaist → lapa (bez paroles; lente slīd TIKAI šeit, lapā sākuma kustības nav).
   Atmiņa: sessionStorage 'ms.atverts' (demo). ?ievads=1 (vai vecais ?aploksne=1) rāda atkal, ?atverts=1 izlaiž.
   prefers-reduced-motion: lente stāv, ekrāns aizveras uzreiz.
   ============================================================ */
(function () {
  "use strict";
  var html = document.documentElement;
  var ekrans = document.getElementById("ievads");
  if (!ekrans) { return; }
  var poga = document.getElementById("ievads-atvert");
  var sr = document.getElementById("atv-sr");
  var lapa = document.querySelector(".lapa");
  var IZGAIST_MS = 650;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Stāsta foto (lazy) — ielādē pēc lapas load: sākuma ekrāna lentei konkurences nav, un pēc atvēršanas nav „pop-in” */
  window.addEventListener("load", function () {
    Array.prototype.forEach.call(document.querySelectorAll(".lente img"), function (i) { i.loading = "eager"; });
  });
  /* Stāsta lente: Tab pietura tikai tad, ja tiešām ritināma (datorā 5 kadri rindā — nav) */
  function lenteTab() {
    var l = document.querySelector(".lente"); if (!l) { return; }
    if (l.scrollWidth > l.clientWidth + 1) { l.tabIndex = 0; } else { l.removeAttribute("tabindex"); }
  }
  window.addEventListener("load", lenteTab); window.addEventListener("resize", lenteTab);

  if (!html.classList.contains("gate")) { ekrans.hidden = true; return; }

  function S() { return window.MSValoda ? window.MSValoda.STR[window.MSValoda.lang()] : {}; }

  function pabeigt() {
    window.scrollTo(0, 0);
    ekrans.hidden = true;
    html.classList.remove("gate");
    html.classList.add("atverts");
    if (lapa) { lapa.inert = false; }
    try { sessionStorage.setItem("ms.atverts", "1"); } catch (e) { /* privāts logs */ }
    var h = document.getElementById("vardi");
    if (h) { h.focus({ preventScroll: true }); }
    window.setTimeout(function () {
      if (!sr) { return; }
      sr.textContent = S().opened || "";
      window.setTimeout(function () { sr.textContent = ""; }, 8000);       /* nepaliek lapā uz visiem laikiem */
    }, 150);
    document.dispatchEvent(new CustomEvent("ms:atverts"));
  }

  document.addEventListener("ms:lang", function () { if (sr) { sr.textContent = ""; } });   /* krievu teikums nepaliek angļu lapā */

  /* Enter / atstarpe jebkur (ne uz RU/EN un ne uz pašas pogas — tā strādā pati) atver — tastatūrai uzreiz pēc ielādes */
  document.addEventListener("keydown", function (e) {
    if (!html.classList.contains("gate") || (e.key !== "Enter" && e.key !== " ")) { return; }
    if (e.target.closest && e.target.closest(".ievads__lang, #ievads-atvert")) { return; }
    e.preventDefault(); poga.click();
  });

  poga.addEventListener("click", function () {
    if (ekrans.classList.contains("prom")) { return; }
    window.scrollTo(0, 0);                                   /* izgaišanā redzama lapas augša, ne vidus */
    ekrans.classList.add("prom");
    if (reduce || html.classList.contains("qa")) { pabeigt(); return; }
    window.setTimeout(pabeigt, IZGAIST_MS);
  });
})();
