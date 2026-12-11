/* app.js — renderowanie strony i CV z data/profile.json. Zero zależności, zero sieci poza własnym JSON-em. */
(function () {
  "use strict";

  var L = window.ProfilLib;
  var STORAGE_LANG = "portfolio:lang";
  var STORAGE_THEME = "portfolio:theme";
  var state = { data: null, lang: "pl" };

  /* ---------- preferencje ---------- */

  function readParam(name) {
    var match = new RegExp("[?&]" + name + "=([^&]*)").exec(window.location.search);
    return match ? decodeURIComponent(match[1]) : null;
  }

  function readStorage(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }

  function writeStorage(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* tryb prywatny */ }
  }

  function initialLang() {
    var fromUrl = readParam("lang");
    if (fromUrl) return L.normalizeLang(fromUrl);
    var stored = readStorage(STORAGE_LANG);
    if (stored) return L.normalizeLang(stored);
    return "pl";
  }

  function initialTheme() {
    var stored = readStorage(STORAGE_THEME);
    return stored === "light" ? "light" : "dark";
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    var button = document.getElementById("theme-toggle");
    if (!button) return;
    var light = theme === "light";
    button.setAttribute("aria-pressed", light ? "true" : "false");
    var text = state.data
      ? L.pick(state.data.labels[state.lang].actions[light ? "themeDark" : "theme"], state.lang)
      : (light ? "Motyw ciemny" : "Motyw jasny");
    button.setAttribute("aria-label", text);
    var span = button.querySelector(".ctl-text");
    if (span) span.textContent = text;
  }

  /* ---------- kawałki widoku ---------- */

  function t(key) {
    var labels = state.data.labels[state.lang];
    return key.split(".").reduce(function (acc, part) {
      return acc && acc[part] !== undefined ? acc[part] : undefined;
    }, labels);
  }

  function text(key) {
    var value = t(key);
    return typeof value === "string" ? value : "";
  }

  function tr(value) {
    return L.esc(L.pick(value, state.lang));
  }

  function link(href, label, extra) {
    return '<a href="' + L.esc(href) + '"' + (extra || "") + ' rel="noopener">' + L.esc(label) + "</a>";
  }

  function iconArrow() {
    return '<svg class="ico ico-sm" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 17 17 7M9 7h8v8"/></svg>';
  }

  function renderHero(data) {
    var p = data.person;
    var s = L.stats(data);
    var facts = [
      '<span class="fact"><strong>' + s.projects + "</strong> " + L.esc(text("stats.projects")) + "</span>",
      '<span class="fact"><strong>' + s.demos + "</strong> " + L.esc(text("stats.demos")) + "</span>"
    ].join("");

    return [
      '<section class="hero" aria-labelledby="hero-title">',
      '<p class="eyebrow">' + tr(p.location) + ' <span class="dot" aria-hidden="true">·</span> ' + tr(p.availability) + "</p>",
      '<h1 id="hero-title">' + L.esc(p.name) + "</h1>",
      '<p class="role">' + tr(p.role) + "</p>",
      '<p class="headline">' + tr(p.headline) + "</p>",
      '<p class="positioning">' + tr(p.positioning) + "</p>",
      '<div class="actions" data-ui>',
      '<a class="btn primary" href="mailto:' + L.esc(p.email) + '">' + L.esc(text("actions.email")) + "</a>",
      '<a class="btn" href="' + L.esc(p.cvPage) + '">' + L.esc(text("actions.cv")) + iconArrow() + "</a>",
      '<a class="btn" href="' + L.esc(p.github) + '" rel="noopener">' + L.esc(text("actions.github")) + iconArrow() + "</a>",
      "</div>",
      '<p class="facts">' + facts + "</p>",
      "</section>"
    ].join("");
  }

  function renderProject(project, index) {
    var headingId = "proj-" + L.slug(project.id) + "-" + index;
    var links = [];
    if (project.demo) links.push(link(project.demo, text("actions.demo"), ' class="btn small"'));
    if (project.repo) links.push(link(project.repo, text("actions.repo"), ' class="btn small ghost"'));

    var parts = [
      '<details class="project" id="' + L.esc(project.id) + '">',
      '<summary aria-describedby="' + headingId + '">',
      '<span class="project-head">',
      '<span class="project-name">' + L.esc(project.name) + "</span>",
      '<span class="project-year">' + L.esc(project.year) + "</span>",
      "</span>",
      '<span class="project-hint" id="' + headingId + '">' + tr(project.problem) + "</span>",
      '<span class="chev" aria-hidden="true"></span>',
      "</summary>",
      '<div class="project-body">',
      '<p class="label">' + L.esc(text("project.problem")) + "</p>",
      '<p class="value">' + tr(project.problem) + "</p>",
      '<p class="label">' + L.esc(text("project.role")) + "</p>",
      '<p class="value">' + tr(project.role) + "</p>"
    ];

    if (project.result) {
      parts.push('<p class="label">' + L.esc(text("project.result")) + "</p>");
      parts.push('<p class="value result">' + tr(project.result) + "</p>");
    }

    parts.push('<p class="label">' + L.esc(text("project.stack")) + "</p>");
    parts.push('<ul class="chips">' + project.stack.map(function (item) {
      return "<li>" + L.esc(item) + "</li>";
    }).join("") + "</ul>");
    parts.push('<div class="project-links" data-ui>' + links.join("") + "</div>");
    parts.push("</div></details>");
    return parts.join("");
  }

  function renderProjects(data) {
    var list = L.sortProjects(data.projects);
    return [
      '<section id="projekty" class="section" aria-labelledby="projekty-title">',
      '<div class="section-head">',
      '<p class="section-index" aria-hidden="true">01</p>',
      '<h2 id="projekty-title">' + L.esc(text("sections.projects.title")) + "</h2>",
      '<p class="section-lead">' + L.esc(text("sections.projects.lead")) + "</p>",
      "</div>",
      '<div class="projects">',
      list.map(renderProject).join(""),
      "</div>",
      "</section>"
    ].join("");
  }

  function renderExperience(data) {
    var items = data.experience.map(function (job) {
      var points = L.pick(job.points, state.lang) || [];
      return [
        '<article class="job">',
        '<p class="period">' + tr(job.period) + "</p>",
        '<h3 class="job-title">' + tr(job.title) + "</h3>",
        '<p class="job-summary">' + tr(job.summary) + "</p>",
        points.length ? '<ul class="job-points">' + points.map(function (point) {
          return "<li>" + L.esc(point) + "</li>";
        }).join("") + "</ul>" : "",
        "</article>"
      ].join("");
    }).join("");

    var styleItems = L.pick(data.workStyle.items, state.lang) || [];
    var style = [
      '<aside class="howto">',
      '<h3>' + tr(data.workStyle.title) + "</h3>",
      '<ul class="job-points">' + styleItems.map(function (item) {
        return "<li>" + L.esc(item) + "</li>";
      }).join("") + "</ul>",
      "</aside>"
    ].join("");

    return [
      '<section id="doswiadczenie" class="section" aria-labelledby="doswiadczenie-title">',
      '<div class="section-head">',
      '<p class="section-index" aria-hidden="true">02</p>',
      '<h2 id="doswiadczenie-title">' + L.esc(text("sections.experience.title")) + "</h2>",
      '<p class="section-lead">' + L.esc(text("sections.experience.lead")) + "</p>",
      "</div>",
      '<div class="jobs">' + items + "</div>",
      style,
      "</section>"
    ].join("");
  }

  function renderSkills(data) {
    var groups = data.skills.map(function (group) {
      return [
        '<div class="skill-group">',
        '<h3>' + tr(group.group) + "</h3>",
        '<ul class="chips">' + group.items.map(function (item) {
          return "<li>" + L.esc(item) + "</li>";
        }).join("") + "</ul>",
        "</div>"
      ].join("");
    }).join("");

    return [
      '<section id="umiejetnosci" class="section" aria-labelledby="umiejetnosci-title">',
      '<div class="section-head">',
      '<p class="section-index" aria-hidden="true">03</p>',
      '<h2 id="umiejetnosci-title">' + L.esc(text("sections.skills.title")) + "</h2>",
      '<p class="section-lead">' + L.esc(text("sections.skills.lead")) + "</p>",
      "</div>",
      '<div class="skills">' + groups + "</div>",
      "</section>"
    ].join("");
  }

  function renderEducation(data) {
    var formal = (data.education.formal || []).map(function (entry) {
      return [
        '<article class="job">',
        '<p class="period">' + tr(entry.period) + "</p>",
        '<h3 class="job-title">' + tr(entry.title) + "</h3>",
        entry.summary ? '<p class="job-summary">' + tr(entry.summary) + "</p>" : "",
        "</article>"
      ].join("");
    }).join("");

    var self = data.education.selfTaught;
    var selfPoints = L.pick(self.points, state.lang) || [];
    var selfBlock = [
      '<article class="job">',
      '<p class="period">' + tr(self.period) + "</p>",
      '<h3 class="job-title">' + tr(self.title) + "</h3>",
      '<p class="job-summary">' + tr(self.summary) + "</p>",
      selfPoints.length ? '<ul class="job-points">' + selfPoints.map(function (point) {
        return "<li>" + L.esc(point) + "</li>";
      }).join("") + "</ul>" : "",
      "</article>"
    ].join("");

    return [
      '<section id="edukacja" class="section" aria-labelledby="edukacja-title">',
      '<div class="section-head">',
      '<p class="section-index" aria-hidden="true">04</p>',
      '<h2 id="edukacja-title">' + L.esc(text("sections.education.title")) + "</h2>",
      '<p class="section-lead">' + L.esc(text("sections.education.lead")) + "</p>",
      "</div>",
      '<div class="jobs">' + formal + selfBlock + "</div>",
      "</section>"
    ].join("");
  }

  function renderContact(data) {
    var p = data.person;
    var rows = [
      [text("contact.email"), link("mailto:" + p.email, p.email)],
      [text("contact.github"), link(p.github, p.github.replace(/^https?:\/\//, ""))],
      [text("contact.location"), tr(p.location)],
      [text("contact.availability"), tr(p.availability)],
      [text("contact.languages"), data.languages.map(function (lang) {
        return L.esc(L.pick(lang.name, state.lang)) + " (" + L.esc(L.pick(lang.level, state.lang)) + ")";
      }).join(", ")]
    ];

    return [
      '<section id="kontakt" class="section" aria-labelledby="kontakt-title">',
      '<div class="section-head">',
      '<p class="section-index" aria-hidden="true">05</p>',
      '<h2 id="kontakt-title">' + L.esc(text("sections.contact.title")) + "</h2>",
      '<p class="section-lead">' + L.esc(text("sections.contact.lead")) + "</p>",
      "</div>",
      '<dl class="contact">',
      rows.map(function (row) {
        return "<div><dt>" + L.esc(row[0]) + "</dt><dd>" + row[1] + "</dd></div>";
      }).join(""),
      "</dl>",
      '<div class="actions" data-ui>',
      '<a class="btn primary" href="mailto:' + L.esc(p.email) + '">' + L.esc(text("actions.email")) + "</a>",
      '<a class="btn" href="' + L.esc(p.cvPage) + '">' + L.esc(text("actions.cv")) + iconArrow() + "</a>",
      "</div>",
      "</section>"
    ].join("");
  }

  function renderIndex(data) {
    return [
      renderHero(data),
      renderProjects(data),
      renderExperience(data),
      renderSkills(data),
      renderEducation(data),
      renderContact(data)
    ].join("");
  }

  /* ---------- widok CV ---------- */

  function renderCv(data) {
    var p = data.person;
    var featured = L.sortProjects(data.projects).filter(function (project) {
      return project.featured;
    });

    var experience = data.experience.map(function (job) {
      var points = L.pick(job.points, state.lang) || [];
      return [
        '<section class="cv-item">',
        '<div class="cv-row"><h3>' + tr(job.title) + '</h3><span class="cv-period">' + tr(job.period) + "</span></div>",
        '<p class="cv-text">' + tr(job.summary) + "</p>",
        points.length ? "<ul>" + points.map(function (point) { return "<li>" + L.esc(point) + "</li>"; }).join("") + "</ul>" : "",
        "</section>"
      ].join("");
    }).join("");

    var projects = featured.map(function (project) {
      return [
        '<section class="cv-item">',
        '<div class="cv-row"><h3>' + L.esc(project.name) + '</h3><span class="cv-period">' + L.esc(project.year) + "</span></div>",
        '<p class="cv-text">' + tr(project.role) + "</p>",
        '<p class="cv-meta">' + L.esc(project.stack.join(" · ")) +
          (project.demo ? ' · <a href="' + L.esc(project.demo) + '">' + L.esc(project.demo.replace(/^https?:\/\//, "")) + "</a>" : "") +
        "</p>",
        "</section>"
      ].join("");
    }).join("");

    var skills = data.skills.map(function (group) {
      return "<li><strong>" + tr(group.group) + ":</strong> " + L.esc(group.items.join(", ")) + "</li>";
    }).join("");

    var education = [
      (data.education.formal || []).map(function (entry) {
        return '<section class="cv-item"><div class="cv-row"><h3>' + tr(entry.title) + '</h3><span class="cv-period">' + tr(entry.period) + "</span></div></section>";
      }).join(""),
      '<section class="cv-item"><div class="cv-row"><h3>' + tr(data.education.selfTaught.title) + '</h3><span class="cv-period">' + tr(data.education.selfTaught.period) + "</span></div>" +
      '<p class="cv-text">' + tr(data.education.selfTaught.summary) + "</p></section>"
    ].join("");

    var languages = data.languages.map(function (lang) {
      return L.esc(L.pick(lang.name, state.lang)) + " (" + L.esc(L.pick(lang.level, state.lang)) + ")";
    }).join(" · ");

    return [
      '<article class="cv">',
      '<header class="cv-head">',
      '<div>',
      '<h1>' + L.esc(p.name) + "</h1>",
      '<p class="cv-role">' + tr(p.role) + "</p>",
      "</div>",
      '<ul class="cv-contact">',
      "<li>" + L.esc(p.email) + "</li>",
      "<li>" + L.esc(p.github.replace(/^https?:\/\//, "")) + "</li>",
      "<li>" + tr(p.location) + "</li>",
      "</ul>",
      "</header>",
      '<section class="cv-block">',
      '<h2>' + L.esc(text("cv.summary")) + "</h2>",
      '<p class="cv-text">' + tr(p.headline) + " " + tr(p.positioning) + "</p>",
      "</section>",
      '<section class="cv-block"><h2>' + L.esc(text("cv.experience")) + "</h2>" + experience + "</section>",
      '<section class="cv-block"><h2>' + L.esc(text("cv.projects")) + "</h2>" + projects + "</section>",
      '<section class="cv-block"><h2>' + L.esc(text("cv.skills")) + '</h2><ul class="cv-skills">' + skills + "</ul></section>",
      '<section class="cv-block"><h2>' + L.esc(text("cv.education")) + "</h2>" + education +
        '<p class="cv-text"><strong>' + L.esc(text("contact.languages")) + ":</strong> " + languages + "</p></section>",
      '<footer class="cv-foot">' + L.esc(text("cv.generated")) + " · " + L.esc(L.formatDate(data.meta.updated, state.lang)) + "</footer>",
      "</article>"
    ].join("");
  }

  /* ---------- montaż ---------- */

  function updateChrome(data) {
    document.documentElement.lang = state.lang;
    var p = data.person;

    var title = p.name + " — " + (state.lang === "pl" ? "portfolio i CV" : "portfolio and CV");
    document.title = title;

    var description = state.lang === "pl"
      ? "Portfolio " + p.name + ": " + L.stats(data).projects + " projektów z działającymi demami, CV w PDF z tego samego źródła danych."
      : p.name + "'s portfolio: " + L.stats(data).projects + " projects with working demos, a PDF CV generated from the same data.";
    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", description);

    var ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute("content", title);

    var nav = document.getElementById("nav");
    if (nav) {
      var keys = ["projects", "experience", "skills", "education", "contact"];
      var links = nav.querySelectorAll("a");
      keys.forEach(function (key, i) {
        if (links[i]) links[i].textContent = L.pick(data.labels[state.lang].nav[key], state.lang);
      });
    }

    var skip = document.querySelector(".skip-link");
    if (skip) skip.textContent = text("actions.skip");

    var langButton = document.getElementById("lang-toggle");
    if (langButton) {
      langButton.textContent = L.pick(data.labels[state.lang].actions.lang, state.lang);
      langButton.setAttribute("aria-label", L.pick(data.labels[state.lang].actions.langLabel, state.lang));
    }

    var footerName = document.getElementById("footer-name");
    if (footerName) footerName.textContent = p.name;
    var footerUpdated = document.getElementById("footer-updated");
    if (footerUpdated) {
      footerUpdated.textContent = (state.lang === "pl" ? "aktualizacja " : "updated ") + L.formatDate(data.meta.updated, state.lang);
    }
  }

  function render() {
    var data = state.data;
    var main = document.getElementById("main");
    var view = document.body.getAttribute("data-view");

    updateChrome(data);

    if (view === "cv") {
      main.innerHTML = renderCv(data);
      var toolbar = document.querySelector(".cv-toolbar-title");
      if (toolbar) toolbar.textContent = data.person.name + " — " + L.pick(data.labels[state.lang].cv.title, state.lang);
      var printButton = document.getElementById("cv-print");
      if (printButton) printButton.textContent = text("actions.print");
      var back = document.getElementById("cv-back");
      if (back) back.textContent = text("actions.back");
    } else {
      main.innerHTML = renderIndex(data);
    }

    applyTheme(document.documentElement.getAttribute("data-theme") || "dark");
    document.body.setAttribute("data-ready", "true");
  }

  function announce(message) {
    var region = document.getElementById("live");
    if (region) {
      region.textContent = "";
      window.setTimeout(function () { region.textContent = message; }, 60);
    }
  }

  function bind() {
    var langButton = document.getElementById("lang-toggle");
    if (langButton) {
      langButton.addEventListener("click", function () {
        state.lang = L.otherLang(state.lang);
        writeStorage(STORAGE_LANG, state.lang);
        render();
        announce(state.lang === "pl" ? "Wersja polska" : "English version");
        langButton.focus();
      });
    }

    var themeButton = document.getElementById("theme-toggle");
    if (themeButton) {
      themeButton.addEventListener("click", function () {
        var next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
        writeStorage(STORAGE_THEME, next);
        applyTheme(next);
        themeButton.focus();
      });
    }

    var printButton = document.getElementById("cv-print");
    if (printButton) {
      printButton.addEventListener("click", function () { window.print(); });
    }

    window.addEventListener("beforeprint", function () {
      var closed = [];
      Array.prototype.forEach.call(document.querySelectorAll("details:not([open])"), function (item) {
        item.open = true;
        closed.push(item);
      });
      window.__closedBeforePrint = closed;
    });

    window.addEventListener("afterprint", function () {
      (window.__closedBeforePrint || []).forEach(function (item) { item.open = false; });
      window.__closedBeforePrint = [];
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "p" && (event.ctrlKey || event.metaKey)) return;
      if (event.key === "Escape") {
        var open = document.querySelector("details[open]");
        if (open) {
          open.open = false;
          var summary = open.querySelector("summary");
          if (summary) summary.focus();
        }
      }
    });
  }

  function showError(message) {
    var main = document.getElementById("main");
    if (main) {
      main.innerHTML = '<div class="notice" role="alert"><p>' + L.esc(message) + "</p></div>";
    }
  }

  function start() {
    state.lang = initialLang();
    applyTheme(initialTheme());

    fetch("data/profile.json", { cache: "no-cache" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (data) {
        var check = L.validate(data);
        if (!check.ok) {
          if (window.console) console.warn("Profil zawiera błędy:", check.errors);
        }
        state.data = data;
        render();
        bind();
      })
      .catch(function (error) {
        if (window.console) console.error(error);
        var fallback = "Nie udało się wczytać data/profile.json. Uruchom stronę przez serwer HTTP (patrz README).";
        try {
          fallback = L.pick(state.data ? state.data.labels[state.lang].actions.error : fallback, state.lang);
        } catch (e) { /* zostaje domyślny komunikat */ }
        showError(fallback);
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
