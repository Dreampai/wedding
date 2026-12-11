/* ============================================================
   forma-wa-mailto — kontaktforma bez backend
   Validācija → WhatsApp deep-link un/vai mailto.
   Inicializējas pati katrai <form data-forma> lapā (bez ID).
   Telefons/e-pasts TIKAI data-atribūtos — NEKAD šeit kodā.
   ============================================================ */
(function () {
  "use strict";

  var reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.querySelectorAll("[data-forma]").forEach(init);

  function init(form) {
    var wa = (form.getAttribute("data-wa") || "").replace(/\D/g, "");
    var epasts = (form.getAttribute("data-epasts") || "").trim();
    /* data-temats lasām submit brīdī — valodas slēdzis to drīkst mainīt (marianna-samuel 2026-10-25) */
    function temats() { return form.getAttribute("data-temats") || "Pieteikums no mājaslapas"; }
    /* Statusa virknes pārrakstāmas ar data-msg-<atslēga> uz <form> (citai valodai); noklusējums LV */
    function msg(k, noklus) { return form.getAttribute("data-msg-" + k) || noklus; }
    var demo = form.hasAttribute("data-demo");
    var status = form.querySelector("[data-forma-status]");
    var btnWa = form.querySelector('[data-forma-sutit="wa"]');
    var btnEpasts = form.querySelector('[data-forma-sutit="epasts"]');
    var medus = form.querySelector("[data-forma-medus]");
    var demoZime = form.querySelector("[data-forma-demo]");

    /* Rāda tikai pogas ar konfigurētu kanālu */
    if (!wa && btnWa) { btnWa.hidden = true; }
    if (!epasts && btnEpasts) { btnEpasts.hidden = true; }
    if (!wa && !epasts) {
      if (window.console) { console.warn("[data-forma]: trūkst data-wa un data-epasts — forma atslēgta."); }
      return;
    }
    if (demo && demoZime) { demoZime.hidden = false; }

    /* Validāciju darām paši — izslēdzam pārlūka burbuļus */
    form.setAttribute("novalidate", "");

    /* ---------- Statusa ziņa (aria-live reģions) ---------- */
    function setStatus(teksts, irKluda, saite) {
      if (!status) { return; }
      status.textContent = teksts;
      status.classList.toggle("is-error", !!irKluda);
      if (saite) { /* saiti būvējam kā DOM mezglu, ne innerHTML */
        var a = document.createElement("a");
        a.href = saite.url;
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = saite.teksts;
        status.appendChild(a);
        status.appendChild(document.createTextNode("."));
      }
      status.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest" });
    }

    /* ---------- Validācija: is-invalid + kopīga kļūdas ziņa ---------- */
    function lauki() {
      return Array.prototype.filter.call(
        form.querySelectorAll("input, textarea, select"),
        function (el) { return el !== medus; }
      );
    }

    function validate() {
      var ok = true;
      var pirmais = null;
      lauki().forEach(function (el) {
        /* checkbox vērtība vienmēr ir "on" — obligātai rūtiņai skatāmies checked */
        var irRutina = el.type === "checkbox" || el.type === "radio";
        /* radio grupa: pietiek, ka VIENS grupas loceklis ir izvēlēts (citādi katrs neizvēlētais būtu kļūda) */
        var izvelets = el.type === "radio"
          ? !!form.querySelector('input[type="radio"][name="' + el.name + '"]:checked')
          : el.checked;
        var tukss = el.required && (irRutina ? !izvelets : !el.value.trim());
        var nepareizs = !irRutina && !!el.value.trim() && !el.checkValidity(); /* piem. e-pasta formāts */
        var invalid = tukss || nepareizs;
        el.classList.toggle("is-invalid", invalid);
        if (invalid) {
          el.setAttribute("aria-invalid", "true");
          if (!pirmais) { pirmais = el; }
          ok = false;
        } else {
          el.removeAttribute("aria-invalid");
        }
      });
      if (!ok) {
        setStatus(msg("invalid", "Lūdzu, aizpildi atzīmētos laukus."), true);
        if (pirmais) { pirmais.focus(); }
      }
      return ok;
    }

    /* Kļūdas atzīme pazūd, tiklīdz laukā kaut ko raksta */
    lauki().forEach(function (el) {
      el.addEventListener(el.type === "checkbox" || el.type === "radio" || el.tagName === "SELECT" ? "change" : "input", function () {
        el.classList.remove("is-invalid");
        el.removeAttribute("aria-invalid");
      });
    });

    /* ---------- Ziņas teksts no [data-zina-lauks] laukiem ---------- */
    function buildMessage() {
      var rindas = [temats(), ""];
      form.querySelectorAll("[data-zina-lauks]").forEach(function (el) {
        var v = (el.value || "").trim();
        if (v) { rindas.push(el.getAttribute("data-zina-lauks") + ": " + v); }
      });
      return rindas.join("\n");
    }

    /* ---------- Kanāli ---------- */
    function sutitWa(zina) {
      /* encodeURIComponent VISAM tekstam — \n kļūst %0A, & # nesalauž URL */
      var url = "https://wa.me/" + wa + "?text=" + encodeURIComponent(zina);
      var logs = window.open(url, "_blank", "noopener");
      if (!logs) { /* popup bloķēts → atveram tajā pašā cilnē */
        window.location.href = url;
        return;
      }
      setStatus(msg("wa", "Ziņa sagatavota! Turpini sarunu WhatsApp logā. Ja tas neatvērās, "),
        false, { url: url, teksts: msg("wa-saite", "atver WhatsApp šeit") });
    }

    function sutitEpastu(zina) {
      var url = "mailto:" + epasts +
        "?subject=" + encodeURIComponent(temats()) +
        "&body=" + encodeURIComponent(zina);
      window.location.href = url;
      /* Statuss OBLIGĀTS: bez tā lietotājs nesaprot, kas notika,
         ja e-pasta programma nav iestatīta un nekas neatveras. */
      setStatus(msg("mailto", "Atvērām tavu e-pasta programmu — apstiprini un nosūti sagatavoto vēstuli.") +
        (wa ? msg("mailto-wa", " Ja nekas neatvērās, izmanto WhatsApp pogu.") :
              msg("mailto-epasts", " Ja nekas neatvērās, uzraksti mums uz ") + epasts + "."), false);
    }

    /* ---------- Iesniegšana ---------- */
    form.addEventListener("submit", function (e) {
      e.preventDefault();

      /* Medus pods aizpildīts → bots. Izliekamies, ka viss ok, neko nedarām. */
      if (medus && medus.value) {
        setStatus(msg("ok", "Paldies! Ziņa sagatavota."), false);
        return;
      }

      setStatus("", false);
      if (!validate()) { return; }

      /* Kanāls no nospiestās pogas; Enter = pirmā pieejamā */
      var kanals = (e.submitter && e.submitter.getAttribute("data-forma-sutit")) || "";
      if (kanals !== "wa" && kanals !== "epasts") { kanals = wa ? "wa" : "epasts"; }
      if (kanals === "wa" && !wa) { kanals = "epasts"; }
      if (kanals === "epasts" && !epasts) { kanals = "wa"; }

      var zina = buildMessage();

      /* Demo režīms: neko nesūtām, parādām, KAS tiktu nosūtīts */
      if (demo) {
        setStatus(msg("demo", "Demo režīms — dati netiek sūtīti. Sagatavotā ziņa:"), false);
        var pre = document.createElement("span");
        pre.className = "fw-prieksskats";
        pre.lang = "ru";   /* ziņas etiķetes vienmēr krieviski (pāris lasa RU) — WCAG 3.1.2 */
        pre.textContent = zina;
        if (status) { status.appendChild(pre); }
        return;
      }

      if (kanals === "wa") { sutitWa(zina); } else { sutitEpastu(zina); }
    });
  }
})();
