/* ============================================================
   ATSKAITE — dzīva laika atskaite līdz 2027-07-27T16:30+03:00 (ceremonija, Katrīna 27.10) (Europe/Riga, EEST; fiksēta nobīde).
   setTimeout izlīdzināts uz sekundi (bez dreifa), pauze, kad lapa paslēpta; textContent tikai, ja mainās.
   RU plurāli caur MSValoda.plural; aria-live="off" cipariem, viens sr teikums reizi minūtē.
   Stāvokļi: pirms → tikšķ; diena → "Это сегодня"; pēc pusnakts → "Мы женаты…".
   ============================================================ */
(function () {
  "use strict";
  var el = document.querySelector("[data-atskaite]");
  if (!el || !window.MSValoda) { return; }
  var T = Date.parse(el.getAttribute("data-merkis"));
  var END = Date.parse(el.getAttribute("data-beigas"));
  var nums = {}, labs = {};
  ["d", "h", "m", "s"].forEach(function (k) {
    nums[k] = el.querySelector('[data-num="' + k + '"]');
    labs[k] = el.querySelector('[data-lab="' + k + '"]');
  });
  var pec = el.querySelector("[data-pec]");
  var sr = document.querySelector("[data-atskaite-sr]");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var last = {};
  var V = window.MSValoda;

  function S() { return V.STR[V.lang()]; }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function set(k, text, tik) {
    if (last[k] === text) { return; }
    last[k] = text;
    nums[k].textContent = text;
    if (tik && !reduce) {
      nums[k].classList.remove("tik"); void nums[k].offsetWidth; nums[k].classList.add("tik");
    }
  }
  function parts(now) {
    var diff = Math.max(0, Math.floor((T - now) / 1000));
    return { d: Math.floor(diff / 86400), h: Math.floor(diff % 86400 / 3600), m: Math.floor(diff % 3600 / 60), s: diff % 60 };
  }
  function render() {
    var now = Date.now();
    var units = el.querySelectorAll(".atskaite__vieniba");
    if (now >= END || now >= T) {
      units.forEach(function (u) { u.hidden = true; });
      pec.hidden = false;
      pec.textContent = now >= END ? S().after : S().today;
      return;
    }
    units.forEach(function (u) { u.hidden = false; });
    pec.hidden = true;
    var x = parts(now);
    set("d", String(x.d), false);
    set("h", pad(x.h), false);
    set("m", pad(x.m), false);
    set("s", pad(x.s), true);
    var L = S();
    labs.d.textContent = V.plural(V.lang(), x.d, L.d);
    labs.h.textContent = V.plural(V.lang(), x.h, L.h);
    labs.m.textContent = V.plural(V.lang(), x.m, L.m);
    labs.s.textContent = V.plural(V.lang(), x.s, L.s);
  }
  function srUpdate() {
    if (!sr) { return; }
    var now = Date.now();
    if (now >= T) { sr.textContent = now >= END ? S().after : S().today; return; }
    var x = parts(now), L = S(), l = V.lang();
    sr.textContent = L.sr.replace("{d}", x.d).replace("{dl}", V.plural(l, x.d, L.d))
      .replace("{h}", x.h).replace("{hl}", V.plural(l, x.h, L.h))
      .replace("{m}", x.m).replace("{ml}", V.plural(l, x.m, L.m));
  }
  var timer = 0;
  function tick() {
    render();
    timer = window.setTimeout(tick, 1000 - (Date.now() % 1000));
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { window.clearTimeout(timer); timer = 0; }
    else if (!timer) { tick(); }
  });
  document.addEventListener("ms:lang", function () { last = {}; render(); srUpdate(); });
  tick();
  srUpdate();
  window.setInterval(srUpdate, 60000);
})();
