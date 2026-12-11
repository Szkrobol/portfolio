/* lib.js — czysta logika, bez DOM. Ładowana jako zwykły skrypt i przez require() w testach. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.ProfilLib = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var LANGS = ["pl", "en"];
  var FALLBACK = "pl";

  /** Zwraca tłumaczenie z obiektu {pl, en} albo samą wartość, jeśli to tekst. */
  function pick(value, lang) {
    if (value === null || value === undefined) return "";
    if (typeof value === "string") return value;
    if (Array.isArray(value)) return value.map(function (v) { return pick(v, lang); });
    if (typeof value === "object") {
      if (value[lang] !== undefined) return pick(value[lang], lang);
      if (value[FALLBACK] !== undefined) return pick(value[FALLBACK], lang);
      return "";
    }
    return String(value);
  }

  function normalizeLang(value) {
    return LANGS.indexOf(value) >= 0 ? value : FALLBACK;
  }

  function otherLang(lang) {
    return normalizeLang(lang) === "pl" ? "en" : "pl";
  }

  function esc(value) {
    return String(value === null || value === undefined ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function slug(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ł/g, "l")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function isHttpUrl(value) {
    return typeof value === "string" && /^https:\/\/[^\s]+$/.test(value);
  }

  function isEmail(value) {
    return typeof value === "string" && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(value);
  }

  /** Kolejność: wyróżnione najpierw, potem rok malejąco, potem kolejność z pliku. */
  function sortProjects(list) {
    return list
      .map(function (p, index) { return { p: p, i: index }; })
      .sort(function (a, b) {
        var fa = a.p.featured ? 1 : 0;
        var fb = b.p.featured ? 1 : 0;
        if (fa !== fb) return fb - fa;
        if ((b.p.year || 0) !== (a.p.year || 0)) return (b.p.year || 0) - (a.p.year || 0);
        return a.i - b.i;
      })
      .map(function (x) { return x.p; });
  }

  function stats(data) {
    var projects = (data && data.projects) || [];
    var demos = projects.filter(function (p) { return isHttpUrl(p.demo); }).length;
    return {
      projects: projects.length,
      demos: demos,
      repos: projects.filter(function (p) { return isHttpUrl(p.repo); }).length
    };
  }

  /** Zbiera wszystkie obiekty {pl, en} i zgłasza braki w którymkolwiek języku. */
  function translationGaps(data) {
    var gaps = [];
    function walk(node, path) {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) {
        node.forEach(function (item, i) { walk(item, path + "[" + i + "]"); });
        return;
      }
      var keys = Object.keys(node);
      var hasPl = typeof node.pl === "string";
      var hasEn = typeof node.en === "string";
      if (hasPl || hasEn) {
        if (!hasPl) gaps.push(path + ".pl");
        if (!hasEn) gaps.push(path + ".en");
        if (hasPl && !node.pl.trim()) gaps.push(path + ".pl (pusty)");
        if (hasEn && !node.en.trim()) gaps.push(path + ".en (pusty)");
        return;
      }
      keys.forEach(function (k) { walk(node[k], path ? path + "." + k : k); });
    }
    walk(data, "");
    return gaps;
  }

  function validate(data) {
    var errors = [];
    if (!data || typeof data !== "object") {
      return { ok: false, errors: ["profil nie jest obiektem"] };
    }
    if (!data.person || !data.person.name) errors.push("brak person.name");
    if (!data.person || !isEmail(data.person.email)) errors.push("brak poprawnego person.email");
    if (!data.person || !isHttpUrl(data.person.github)) errors.push("brak poprawnego person.github");
    if (!Array.isArray(data.projects) || !data.projects.length) errors.push("brak listy projektów");

    var ids = {};
    (data.projects || []).forEach(function (p, i) {
      var where = "projects[" + i + "]";
      if (!p.id) errors.push(where + ": brak id");
      else if (ids[p.id]) errors.push(where + ": powtórzone id " + p.id);
      else ids[p.id] = true;
      if (!p.name) errors.push(where + ": brak name");
      if (!p.demo && !p.repo) errors.push(where + ": brak demo i repo");
      if (p.demo && !isHttpUrl(p.demo)) errors.push(where + ": demo nie jest adresem https");
      if (p.repo && !isHttpUrl(p.repo)) errors.push(where + ": repo nie jest adresem https");
      if (!Array.isArray(p.stack) || !p.stack.length) errors.push(where + ": brak stack");
      ["problem", "role"].forEach(function (key) {
        if (!p[key] || !p[key].pl || !p[key].en) errors.push(where + ": brak " + key + " w obu językach");
      });
    });

    if (!Array.isArray(data.skills) || !data.skills.length) errors.push("brak listy umiejętności");
    if (!Array.isArray(data.languages) || !data.languages.length) errors.push("brak listy języków");
    if (!data.labels || !data.labels.pl || !data.labels.en) errors.push("brak etykiet PL/EN");

    var gaps = translationGaps(data);
    gaps.forEach(function (g) { errors.push("tłumaczenie: " + g); });

    return { ok: errors.length === 0, errors: errors };
  }

  function formatDate(iso, lang) {
    var months = {
      pl: ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"],
      en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
    };
    var parts = String(iso || "").split("-");
    if (parts.length !== 3) return String(iso || "");
    var month = months[normalizeLang(lang)][parseInt(parts[1], 10) - 1];
    return parseInt(parts[2], 10) + " " + month + " " + parts[0];
  }

  /** Adresy, które mają odpowiadać kodem 200 — do skryptu sprawdzającego linki. */
  function collectLinks(data) {
    var out = [];
    (data.projects || []).forEach(function (p) {
      if (p.demo) out.push({ label: p.id + " demo", url: p.demo });
      if (p.repo) out.push({ label: p.id + " repo", url: p.repo });
    });
    if (data.person && data.person.github) out.push({ label: "github", url: data.person.github });
    return out;
  }

  function truncate(value, max) {
    var text = String(value || "");
    if (text.length <= max) return text;
    return text.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
  }

  return {
    LANGS: LANGS,
    pick: pick,
    normalizeLang: normalizeLang,
    otherLang: otherLang,
    esc: esc,
    slug: slug,
    isHttpUrl: isHttpUrl,
    isEmail: isEmail,
    sortProjects: sortProjects,
    stats: stats,
    translationGaps: translationGaps,
    validate: validate,
    formatDate: formatDate,
    collectLinks: collectLinks,
    truncate: truncate
  };
});
