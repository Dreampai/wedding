/* ============================================================
   VALODA — RU (noklusējums) / EN slēdzis bez teksta cilpas.
   Redzamais teksts ir HTML dublētos spanos <span data-t lang="ru|en">, CSS :lang() slēpj otru.
   JS maina tikai <html lang>, atribūtus (alt/aria/option/temats/msg), title/description, pogas,
   localStorage 'ms.lang', ?lang= un izsūta 'ms:lang' (atskaite, forma pārrenderē).
   STR — vienīgā JS vārdnīca: tas, ko ģenerē JS (atskaites vienības, sr teikums, izvēlnes pogas aria).
   ============================================================ */
(function () {
  "use strict";
  var html = document.documentElement;

  var STR = {
    ru: {
      title: "Marianna & Samuel, 27.07.2027",
      desc: "Приглашение на свадьбу Marianna & Samuel, 27 июля 2027, поместье Румене",
      d: ["день", "дня", "дней"], h: ["час", "часа", "часов"], m: ["минута", "минуты", "минут"], s: ["секунда", "секунды", "секунд"],
      today: "Это сегодня", after: "Мы женаты. Спасибо, что были с\u00a0нами.",
      sr: "До свадьбы: {d} {dl}, {h} {hl}, {m} {ml}",
      menu: "Меню", menuClose: "Закрыть меню",
      opened: "Приглашение открыто"
    },
    en: {
      title: "Marianna & Samuel, 27.07.2027",
      desc: "Wedding invitation of Marianna & Samuel, 27 July 2027, Rūmene Manor",
      d: ["day", "days", "days"], h: ["hour", "hours", "hours"], m: ["minute", "minutes", "minutes"], s: ["second", "seconds", "seconds"],
      today: "It's today", after: "We're married. Thank you for being with us.",
      sr: "Until the wedding: {d} {dl}, {h} {hl}, {m} {ml}",
      menu: "Menu", menuClose: "Close menu",
      opened: "Invitation opened"
    }
  };

  function lang() { return html.lang === "en" ? "en" : "ru"; }

  /* RU: one/few/many (Intl.PluralRules, ar manuālu rezervi); EN: one/other */
  var rules = {};
  function plural(l, n, forms) {
    n = Math.abs(n);
    if (l === "ru") {
      try {
        rules.ru = rules.ru || new Intl.PluralRules("ru");
        var c = rules.ru.select(n);
        return c === "one" ? forms[0] : c === "few" ? forms[1] : forms[2];
      } catch (e) {
        var m10 = n % 10, m100 = n % 100;
        if (m10 === 1 && m100 !== 11) { return forms[0]; }
        if (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) { return forms[1]; }
        return forms[2];
      }
    }
    return n === 1 ? forms[0] : forms[1];
  }

  function attrs(l) {
    var o = l === "ru" ? "en" : "ru";
    /* alt / aria-label */
    document.querySelectorAll("[data-alt-" + l + "]").forEach(function (el) { el.setAttribute("alt", el.getAttribute("data-alt-" + l)); });
    document.querySelectorAll("[data-aria-" + l + "]").forEach(function (el) { el.setAttribute("aria-label", el.getAttribute("data-aria-" + l)); });
    /* <option data-ru data-en> — redzamais teksts; value paliek RU (pāris lasa krieviski) */
    document.querySelectorAll("option[data-" + l + "]").forEach(function (op) { op.textContent = op.getAttribute("data-" + l); });
    /* forma: data-temats + data-msg-* seko valodai */
    document.querySelectorAll("[data-forma]").forEach(function (f) {
      var t = f.getAttribute("data-temats-" + l); if (t) { f.setAttribute("data-temats", t); }
      Array.prototype.forEach.call(f.attributes, function (a) {
        var m = a.name.match(/^data-msg-(.+)-(ru|en)$/);
        if (m && m[2] === l) { f.setAttribute("data-msg-" + m[1], a.value); }
      });
    });
    var tog = document.querySelector("[data-nav-toggle]");
    if (tog) { tog.setAttribute("aria-label", tog.getAttribute("aria-expanded") === "true" ? STR[l].menuClose : STR[l].menu); }
    document.title = STR[l].title;
    var md = document.querySelector('meta[name="description"]'); if (md) { md.setAttribute("content", STR[l].desc); }
    document.querySelectorAll("[data-lang]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === l)); });
    void o;
  }

  function setLang(v, noUrl) {
    v = v === "en" ? "en" : "ru";
    html.lang = v;
    attrs(v);
    /* anketas statuss notīrās (nākamā iesniegšana — jau jaunajā valodā) */
    document.querySelectorAll("[data-forma-status]").forEach(function (st) { st.textContent = ""; st.classList.remove("is-error"); });
    try { localStorage.setItem("ms.lang", v); } catch (e) { /* privāts logs */ }
    if (!noUrl && window.history && history.replaceState) {
      var u = new URL(location.href);
      if (v === "en") { u.searchParams.set("lang", "en"); } else { u.searchParams.delete("lang"); }
      history.replaceState(null, "", u.pathname + (u.search || "") + u.hash);
    }
    document.dispatchEvent(new CustomEvent("ms:lang", { detail: v }));
  }

  window.MSValoda = { STR: STR, plural: plural, setLang: setLang, lang: lang };

  document.querySelectorAll("[data-lang]").forEach(function (b) {
    b.addEventListener("click", function () { setLang(b.getAttribute("data-lang")); });
  });
  attrs(lang());   /* pirmais kadrs jau ir pareizajā valodā (head skripts); šeit tikai atribūti */
})();
