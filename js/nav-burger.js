/* ============================================================
   NAV-BURGER — mobilā izvēlne + galvenes scroll stāvoklis
   (studijas komponentes kopija 04.11; marianna-samuel: pogas aria RU/EN no valoda.js,
   izvēlnē iezīmē sadaļu, kurā esi — aria-current)
   Vanilla JS, bez atkarībām. Inicializējas automātiski uz katra
   [data-nav] — nekādu ID, drošs pret sadursmēm un vairākiem
   eksemplāriem lapā.
   ============================================================ */
(function () {
  "use strict";

  /* SASKAŅOTS ar @media (max-width: 900px) komponente.css failā! */
  var MOBILE_MQ = "(max-width: 900px)";
  var uid = 0;

  function initNav(header) {
    var toggle = header.querySelector("[data-nav-toggle]");
    var panel = header.querySelector("[data-nav-panel]");
    if (!toggle || !panel) return;

    var mq = window.matchMedia(MOBILE_MQ);
    var open = false;

    /* aria-controls bez HTML ID sadursmēm — id ģenerē JS */
    if (!panel.id) panel.id = "navb-panel-" + (++uid);
    toggle.setAttribute("aria-controls", panel.id);

    /* Fokusējamie elementi trap ciklam: VISI redzamie galvenē (zīmols, saites, zvana poga, burgers), DOM secībā.
       Agrāk [toggle, …saites] — poga DOM ir AIZ saitēm, tāpēc Tab no tās izkrita ārpus izvēlnes un ar Tab uz priekšu
       saites nebija sasniedzamas vispār. */
    function focusables() {
      var sel = "a[href], button:not([disabled]), input:not([disabled]), " +
        "select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";
      return Array.prototype.slice.call(header.querySelectorAll(sel)).filter(function (el) {
        return el.offsetParent !== null || el === document.activeElement;   /* display:none (piem. CTA mobilajā) ārā */
      });
    }

    function syncAria() {
      toggle.setAttribute("aria-expanded", String(open));
      var v = window.MSValoda, S = v ? v.STR[v.lang()] : { menu: "Меню", menuClose: "Закрыть меню" };
      toggle.setAttribute("aria-label", open ? S.menuClose : S.menu);
      if (mq.matches) {
        /* aria-hidden TIKAI mobilajā — desktopā panelis vienmēr redzams */
        panel.setAttribute("aria-hidden", String(!open));
      } else {
        panel.removeAttribute("aria-hidden");
      }
    }

    /* VIENĪGAIS ceļš, kā mainīt stāvokli — klase, aria un scroll-lock
       vienmēr paliek sinhroni */
    function setOpen(next, atdotFokusu) {
      open = next;
      header.classList.toggle("is-open", open);
      /* Scroll-lock: '' (ne 'auto') atjauno stila lapas vērtību */
      document.body.style.overflow = open ? "hidden" : "";
      syncAria();
      /* Aizverot fokusu atdod pogai, ja tas bija panelī (izņemot saites klikšķi — sk. zemāk) */
      if (!open && atdotFokusu !== false && panel.contains(document.activeElement)) toggle.focus();
    }

    toggle.addEventListener("click", function () { setOpen(!open); });

    /* Aizvēršana uz saites klikšķi panelī — BEZ fokusa atdošanas pogai: toggle.focus() tieši pirms
       #enkura ritināšanas (ar scroll-behavior: smooth) to apturēja, lapa palika vietā */
    panel.addEventListener("click", function (e) {
      if (open && e.target.closest("a")) setOpen(false, false);
    });

    /* Aizvēršana uz klikšķi ārpus galvenes */
    document.addEventListener("click", function (e) {
      if (open && !header.contains(e.target)) setOpen(false);
    });

    /* Esc aizver; Tab cikls (focus-trap) atvērtā panelī */
    document.addEventListener("keydown", function (e) {
      if (!open || !mq.matches) return;
      if (e.key === "Escape") { setOpen(false); toggle.focus(); return; }
      if (e.key !== "Tab") return;
      var f = focusables();
      var first = f[0];
      var last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      } else if (f.indexOf(document.activeElement) === -1) {
        /* fokuss aizklīdis ārpus izvēlnes — ievelk atpakaļ */
        e.preventDefault(); first.focus();
      }
    });

    /* Breakpoint maiņa (rotācija, loga izmērs): aizver un notīra
       scroll-lock, lai desktopā nepaliek iesprūdis overflow:hidden */
    var onMqChange = function () {
      if (open) setOpen(false); else syncAria();
    };
    if (mq.addEventListener) mq.addEventListener("change", onMqChange);
    else mq.addListener(onMqChange); /* vecāki Safari */

    /* Galvenes scroll stāvoklis (ēna + līnija pie scrollY > 8) */
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    syncAria();
    document.addEventListener("ms:lang", syncAria);

    /* Sadaļa, kurā esi (josla ekrāna vidū) → saitei aria-current + pasvītrojums (skice: „ПРОГРАММА” pasvītrota) */
    var saites = Array.prototype.slice.call(panel.querySelectorAll('a[href^="#"]'));
    if ("IntersectionObserver" in window && saites.length) {
      var pec = {};
      saites.forEach(function (a) { pec[a.getAttribute("href").slice(1)] = a; });
      var io = new IntersectionObserver(function (ieraksti) {
        ieraksti.forEach(function (ie) {
          if (!ie.isIntersecting) return;
          saites.forEach(function (a) { a.removeAttribute("aria-current"); });   /* sadaļa bez saites (dāvanas, pārsteigums) — nekas nav iezīmēts */
          if (pec[ie.target.id]) pec[ie.target.id].setAttribute("aria-current", "true");
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      Array.prototype.forEach.call(document.querySelectorAll("main section[id]"), function (s) { io.observe(s); });
    }
  }

  var headers = document.querySelectorAll("[data-nav]");
  for (var i = 0; i < headers.length; i++) initNav(headers[i]);
})();
