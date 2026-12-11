#!/usr/bin/env node
/**
 * run.js — testy logiki. Zero zależności, tylko Node.
 * Uruchomienie: node tests/run.js
 */
"use strict";

const path = require("node:path");
const fs = require("node:fs");

const ROOT = path.resolve(__dirname, "..");
const L = require(path.join(ROOT, "assets", "lib.js"));
const profile = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "profile.json"), "utf8"));

let passed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log("  ok   " + name);
  } catch (error) {
    failures.push({ name, message: error.message });
    console.log("  FAIL " + name + " — " + error.message);
  }
}

function eq(actual, expected, label) {
  if (actual !== expected) {
    throw new Error((label || "wartość") + ": oczekiwano " + JSON.stringify(expected) + ", jest " + JSON.stringify(actual));
  }
}

function ok(value, label) {
  if (!value) throw new Error((label || "warunek") + " nie jest spełniony");
}

function group(title) {
  console.log("\n" + title);
}

/* ---------- dane ---------- */

group("Profil");

test("profil parsuje się i ma wymagane sekcje", () => {
  ok(profile.person, "person");
  ok(Array.isArray(profile.projects) && profile.projects.length, "projects");
  ok(Array.isArray(profile.experience) && profile.experience.length, "experience");
  ok(Array.isArray(profile.skills) && profile.skills.length, "skills");
  ok(profile.education, "education");
  ok(profile.labels.pl && profile.labels.en, "labels");
});

test("walidacja przechodzi bez błędów", () => {
  const result = L.validate(profile);
  eq(result.errors.length, 0, "błędy walidacji: " + result.errors.join("; "));
  ok(result.ok);
});

test("brak luk w tłumaczeniach PL/EN", () => {
  const gaps = L.translationGaps(profile);
  eq(gaps.length, 0, "luki: " + gaps.join("; "));
});

test("identyfikatory projektów są unikalne", () => {
  const ids = profile.projects.map((p) => p.id);
  eq(new Set(ids).size, ids.length);
});

test("każdy projekt ma demo albo repo", () => {
  profile.projects.forEach((p) => {
    ok(p.demo || p.repo, p.id + " bez linku");
  });
});

test("każdy projekt ma problem, rolę i stack w obu językach", () => {
  profile.projects.forEach((p) => {
    ok(p.problem.pl && p.problem.en, p.id + " problem");
    ok(p.role.pl && p.role.en, p.id + " role");
    ok(p.stack.length > 0, p.id + " stack");
  });
});

test("jest co najmniej 10 projektów", () => {
  ok(profile.projects.length >= 10, "jest " + profile.projects.length);
});

test("są co najmniej 3 projekty wyróżnione", () => {
  const featured = profile.projects.filter((p) => p.featured);
  ok(featured.length >= 3, "jest " + featured.length);
});

test("wszystkie adresy są https", () => {
  profile.projects.forEach((p) => {
    if (p.demo) ok(L.isHttpUrl(p.demo), p.id + " demo");
    if (p.repo) ok(L.isHttpUrl(p.repo), p.id + " repo");
  });
  ok(L.isHttpUrl(profile.person.github), "person.github");
});

test("demo prowadzą do szkrobol.github.io, repo do github.com/Szkrobol", () => {
  profile.projects.forEach((p) => {
    if (p.demo) ok(p.demo.startsWith("https://szkrobol.github.io/"), p.id + " demo: " + p.demo);
    if (p.repo) ok(p.repo.startsWith("https://github.com/Szkrobol/"), p.id + " repo: " + p.repo);
  });
});

test("e-mail kontaktowy jest poprawny", () => {
  ok(L.isEmail(profile.person.email), "e-mail: " + profile.person.email);
});

test("data aktualizacji ma format RRRR-MM-DD", () => {
  ok(/^\d{4}-\d{2}-\d{2}$/.test(profile.meta.updated), profile.meta.updated);
});

test("w treści nie ma znaczników zastępczych", () => {
  const dump = JSON.stringify(profile);
  ["TODO", "FIXME", "undefined", "lorem ipsum"].forEach((marker) => {
    ok(!dump.toLowerCase().includes(marker.toLowerCase()), "znaleziono: " + marker);
  });
});

test("etykiety nawigacji istnieją w obu językach", () => {
  ["projects", "experience", "skills", "education", "contact"].forEach((key) => {
    ok(profile.labels.pl.nav[key], "pl." + key);
    ok(profile.labels.en.nav[key], "en." + key);
  });
});

/* ---------- logika ---------- */

group("Funkcje pomocnicze");

test("pick zwraca właściwy język", () => {
  eq(L.pick({ pl: "Tak", en: "Yes" }, "pl"), "Tak");
  eq(L.pick({ pl: "Tak", en: "Yes" }, "en"), "Yes");
});

test("pick wraca do polskiego, gdy brak angielskiego", () => {
  eq(L.pick({ pl: "Tylko polski" }, "en"), "Tylko polski");
});

test("pick obsługuje zwykły tekst i tablice", () => {
  eq(L.pick("tekst", "en"), "tekst");
  eq(L.pick({ pl: ["a", "b"] }, "pl").length, 2);
});

test("normalizeLang i otherLang", () => {
  eq(L.normalizeLang("de"), "pl");
  eq(L.normalizeLang("en"), "en");
  eq(L.otherLang("pl"), "en");
  eq(L.otherLang("en"), "pl");
});

test("esc escapuje znaki HTML", () => {
  eq(L.esc('<a href="x">&</a>'), "&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;");
});

test("esc radzi sobie z null i undefined", () => {
  eq(L.esc(null), "");
  eq(L.esc(undefined), "");
});

test("slug usuwa polskie znaki", () => {
  eq(L.slug("Kalkulator pompy ciepła — 2026"), "kalkulator-pompy-ciepla-2026");
  eq(L.slug("ĄĆĘŁŃÓŚŹŻ"), "acelnoszz");
});

test("isHttpUrl przyjmuje tylko https", () => {
  ok(L.isHttpUrl("https://example.com"));
  ok(!L.isHttpUrl("http://example.com"));
  ok(!L.isHttpUrl("ftp://example.com"));
  ok(!L.isHttpUrl(""));
  ok(!L.isHttpUrl(null));
});

test("isEmail odrzuca śmieci", () => {
  ok(L.isEmail("a@b.pl"));
  ok(!L.isEmail("a@b"));
  ok(!L.isEmail("a b@c.pl"));
});

test("sortProjects stawia wyróżnione na początku", () => {
  const sorted = L.sortProjects(profile.projects);
  const firstNonFeatured = sorted.findIndex((p) => !p.featured);
  const lastFeatured = sorted.map((p) => !!p.featured).lastIndexOf(true);
  ok(lastFeatured < firstNonFeatured, "wyróżnione nie są pierwsze");
});

test("sortProjects nie gubi i nie dubluje projektów", () => {
  const sorted = L.sortProjects(profile.projects);
  eq(sorted.length, profile.projects.length);
  eq(new Set(sorted.map((p) => p.id)).size, profile.projects.length);
});

test("stats liczy projekty i działające demo", () => {
  const s = L.stats(profile);
  eq(s.projects, profile.projects.length);
  eq(s.demos, profile.projects.filter((p) => p.demo).length);
  ok(s.demos >= 10, "demo: " + s.demos);
});

test("collectLinks zbiera demo, repo i GitHuba", () => {
  const links = L.collectLinks(profile);
  const withDemo = profile.projects.filter((p) => p.demo).length;
  eq(links.length, profile.projects.length * 2 - (profile.projects.length - withDemo) + 1);
  links.forEach((item) => ok(L.isHttpUrl(item.url), item.label));
});

test("collectLinks nie ma duplikatów adresów", () => {
  const links = L.collectLinks(profile);
  const urls = links.map((l) => l.url);
  eq(new Set(urls).size, urls.length);
});

test("formatDate po polsku i angielsku", () => {
  eq(L.formatDate("2026-12-11", "pl"), "11 grudnia 2026");
  eq(L.formatDate("2026-12-11", "en"), "11 December 2026");
});

test("formatDate nie wywraca się na złej dacie", () => {
  eq(L.formatDate("bzdury", "pl"), "bzdury");
});

test("truncate skraca na granicy słowa", () => {
  eq(L.truncate("krótki tekst", 50), "krótki tekst");
  const out = L.truncate("długi tekst do skrócenia w tym miejscu", 20);
  ok(out.length <= 20, "długość: " + out.length);
  ok(out.endsWith("…"), out);
});

/* ---------- wydruk ---------- */

group("Wydruk CV");

test("arkusz wydruku ukrywa elementy interfejsu", () => {
  const css = fs.readFileSync(path.join(ROOT, "assets", "print.css"), "utf8");
  [".topbar", ".site-footer", ".cv-toolbar", "[data-ui]"].forEach((selector) => {
    ok(css.includes(selector), "brak reguły dla " + selector);
  });
  ok(/@page/.test(css), "brak @page");
  ok(/size:\s*A4/.test(css), "brak formatu A4");
});

test("strona CV istnieje i wskazuje ten sam plik danych", () => {
  const html = fs.readFileSync(path.join(ROOT, "cv.html"), "utf8");
  ok(html.includes('data-view="cv"'), "brak data-view=cv");
  ok(html.includes("assets/app.js"), "brak skryptu renderującego");
  ok(html.includes("print.css"), "brak arkusza wydruku");
});

test("strona główna ma meta tagi, OG i favicon", () => {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  ["og:title", "og:description", "og:image", "twitter:card", "canonical", "favicon.svg"].forEach((token) => {
    ok(html.includes(token), "brak " + token);
  });
});

test("grafika OG istnieje i ma wymiary 1200x630", () => {
  const png = fs.readFileSync(path.join(ROOT, "assets", "og.png"));
  eq(png.readUInt32BE(16), 1200, "szerokość");
  eq(png.readUInt32BE(20), 630, "wysokość");
});

test("zero odwołań do Base44 i do zewnętrznych CDN", () => {
  const files = ["index.html", "cv.html", "assets/app.js", "assets/lib.js", "assets/theme.css", "assets/print.css"];
  files.forEach((file) => {
    const content = fs.readFileSync(path.join(ROOT, file), "utf8").toLowerCase();
    ["base44", "cdn.jsdelivr", "unpkg.com", "cdnjs", "googleapis.com", "fonts.g"].forEach((token) => {
      ok(!content.includes(token), file + " zawiera " + token);
    });
  });
});

test("sitemap i robots istnieją", () => {
  const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
  ok(sitemap.includes("szkrobol.github.io/portfolio/"), "sitemap bez adresu strony");
  const robots = fs.readFileSync(path.join(ROOT, "robots.txt"), "utf8");
  ok(robots.includes("Sitemap:"), "robots bez sitemapy");
});

/* ---------- podsumowanie ---------- */

console.log("\n" + "-".repeat(52));
if (failures.length) {
  console.log("NIEPOWODZENIE: " + failures.length + " z " + (passed + failures.length) + " testów");
  failures.forEach((f) => console.log("  • " + f.name + " — " + f.message));
  process.exit(1);
}
console.log("Wszystkie " + passed + " testów przeszło.");
