/* ============================================================
   LIGHTBOX — galerijas modālis ar pilnu klaviatūru.
   Inicializācija: visi [data-lightbox] elementi dokumentā (DOM secībā)
   + viens [data-lightbox-panel] panelis (skat. fragment.html).
   Bez bibliotēkām, bez ID — droši ielīmēt jebkurā lapā.
   ============================================================ */
(function () {
  'use strict';

  var panel = document.querySelector('[data-lightbox-panel]');
  var items = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));
  if (!panel || !items.length) return;

  var img = panel.querySelector('[data-lb-img]');
  var caption = panel.querySelector('[data-lb-caption]');
  var counter = panel.querySelector('[data-lb-counter]');
  var btnClose = panel.querySelector('[data-lb-close]');
  var btnPrev = panel.querySelector('[data-lb-prev]');
  var btnNext = panel.querySelector('[data-lb-next]');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Katrs sīktēls → {src, alt}: <a href> ņem href; <img> — data-full vai pats src.
     alt pārceļas no sīktēla <img> (vai data-alt pārraksta). */
  var uzSlaidu = function (el) {
    var thumb = el.tagName === 'IMG' ? el : el.querySelector('img');
    return {
      src: el.getAttribute('href') || el.getAttribute('data-full') || (thumb ? thumb.currentSrc || thumb.src : ''),
      alt: el.getAttribute('data-alt') || (thumb && thumb.alt) || ''
    };
  };

  /* Sarakstu savāc ATVEROT, nevis ielādē — citādi filtrējamā vai "rādīt vairāk"
     galerijā bultas šķirstītu arī paslēptos attēlus. Redzamību nosaka pēc
     getClientRects(): [hidden]/display:none elementiem tas ir tukšs.
     Ja nekas nav paslēpts, uzvedība ir identiska iepriekšējai. */
  var redzamie = function () {
    var r = items.filter(function (el) { return el.getClientRects().length > 0; });
    return r.length ? r : items;
  };

  var slides = [];
  var index = 0;
  var lastFocus = null;
  var vesture = false;   /* mūsu ieraksts pārlūka vēsturē: Android „Atpakaļ” / iOS svaips aizver foto, nevis pamet lapu */

  /* Atverot lasītājs nosauc foto un numuru: dialogu apraksta paraksta josla (ID piešķir JS — markupā ID nav) */
  var josla = caption.closest('figcaption') || caption;
  if (!josla.id) josla.id = 'lb-apraksts';
  panel.setAttribute('aria-describedby', josla.id);

  /* Modāls arī ekrāna lasītājam: kamēr atvērts, pārējie body bērni inert (atjauno tikai tos, ko iestatījām) */
  var inertie = [];
  var setInert = function (on) {
    if (on) {
      inertie = Array.prototype.filter.call(document.body.children, function (el) {
        return el !== panel && !el.inert && el.tagName !== 'SCRIPT';
      });
      inertie.forEach(function (el) { el.inert = true; });
    } else {
      inertie.forEach(function (el) { el.inert = false; });
      inertie = [];
    }
  };

  var show = function (i) {
    index = (i + slides.length) % slides.length;
    if (!reduceMotion && !panel.hidden) {
      img.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
    }
    img.src = slides[index].src;
    img.alt = '';   /* nosaukumu dod paraksts (aria-describedby) — citādi lasītājs to saka 2–3× */
    caption.textContent = slides[index].alt;
    counter.textContent = (index + 1) + ' / ' + slides.length;
  };

  var open = function (el) {
    var saraksts = redzamie();
    slides = saraksts.map(uzSlaidu);
    /* Ja tikai 1 attēls redzams — bultas nevajag */
    btnPrev.hidden = btnNext.hidden = slides.length < 2;

    lastFocus = el;   /* ne activeElement: Safari saiti ar klikšķi/pieskārienu nefokusē → fokuss aizietu uz body */
    show(Math.max(0, saraksts.indexOf(el)));  /* vēl hidden → bez atvēršanas mirgoņas */
    panel.hidden = false;
    setInert(true);
    document.body.style.overflow = 'hidden';   /* body scroll-lock */
    if (window.history && history.pushState) { history.pushState({ lightbox: 1 }, ''); vesture = true; }
    btnClose.focus();
  };

  var close = function () {
    if (panel.hidden) return;
    panel.hidden = true;
    setInert(false);
    document.body.style.overflow = '';
    /* Fokusa atgriešana — tikai ja atverošais elements vēl ir DOM */
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    if (vesture) { vesture = false; history.back(); }   /* aizvērts ar pogu/Esc → noņem savu vēstures ierakstu */
  };

  /* Focus-trap: Tab riņķo tikai pa paneļa redzamajām pogām */
  var trap = function (e) {
    var f = Array.prototype.filter.call(
      panel.querySelectorAll('button, a[href]'),
      function (el) { return !el.hidden; }
    );
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  items.forEach(function (el) {
    /* Kails <img> nav fokusējams — padara pieejamu klaviatūrai */
    if (el.tagName === 'IMG') {
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(el); }
      });
    }
    el.addEventListener('click', function (e) {
      e.preventDefault();
      open(el);
    });
  });

  btnClose.addEventListener('click', close);
  btnPrev.addEventListener('click', function () { show(index - 1); });
  btnNext.addEventListener('click', function () { show(index + 1); });

  /* Svaips telefonā: horizontāls vilciens > 40 px šķirsta; vertikālu neņem vērā (marianna-samuel 28.10) */
  var x0 = null, y0 = 0;
  panel.addEventListener('touchstart', function (e) {
    if (e.touches.length === 1) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } else { x0 = null; }
  }, { passive: true });
  panel.addEventListener('touchend', function (e) {
    if (x0 === null || slides.length < 2) { x0 = null; return; }
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) { show(index + (dx < 0 ? 1 : -1)); }
  });

  /* Klikšķis ārpus attēla (uz pārklājuma) aizver */
  panel.addEventListener('click', function (e) {
    if (e.target === panel) close();
  });

  document.addEventListener('keydown', function (e) {
    if (panel.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(index - 1);
    else if (e.key === 'ArrowRight') show(index + 1);
    else if (e.key === 'Tab') trap(e);
  });

  /* „Atpakaļ” ar atvērtu foto aizver tikai foto */
  window.addEventListener('popstate', function () {
    if (!panel.hidden) { vesture = false; close(); }
  });
})();
