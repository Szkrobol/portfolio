#!/usr/bin/env node
/**
 * przeglad.js — sprawdzenie w prawdziwej przeglądarce (Chrome headless przez CDP).
 * Zero zależności npm: własny serwer statyczny, wbudowany WebSocket w Node 22+.
 *
 * Uruchomienie: node tests/przeglad.js
 * Wersja online: ADRES=https://szkrobol.github.io/portfolio/ node tests/przeglad.js
 */
"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { spawn, execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT || 8123);
const REMOTE_PORT = Number(process.env.REMOTE_PORT || 9333);
const EXTERNAL = process.env.ADRES || null;
const BASE = EXTERNAL || `http://127.0.0.1:${PORT}`;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".ico": "image/x-icon"
};

let passed = 0;
const failures = [];

function check(name, condition, detail) {
  if (condition) {
    passed++;
    console.log("  ok   " + name);
  } else {
    failures.push(name + (detail ? " — " + detail : ""));
    console.log("  FAIL " + name + (detail ? " — " + detail : ""));
  }
}

function group(title) {
  console.log("\n" + title);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* ---------- serwer statyczny ---------- */

function startServer() {
  const server = http.createServer((req, res) => {
    const clean = decodeURIComponent(req.url.split("?")[0]);
    let file = path.join(ROOT, clean);
    if (clean === "/" || clean.endsWith("/")) file = path.join(file, "index.html");
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404, { "content-type": "text/plain" });
      res.end("404");
      return;
    }
    res.writeHead(200, {
      "content-type": TYPES[path.extname(file)] || "application/octet-stream",
      "cache-control": "no-store"
    });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(PORT, "127.0.0.1", () => resolve(server)));
}

/* ---------- klient CDP ---------- */

function findChrome() {
  const candidates = [process.env.CHROME_PATH, "google-chrome", "chromium", "chromium-browser", "/usr/bin/google-chrome"].filter(Boolean);
  for (const candidate of candidates) {
    try {
      execFileSync(candidate, ["--version"], { stdio: "ignore" });
      return candidate;
    } catch { /* następny */ }
  }
  return null;
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.sessionId = null;
    ws.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(JSON.stringify(message.error)));
        else resolve(message.result);
      }
    });
  }

  send(method, params, useSession = true) {
    const id = ++this.id;
    const payload = { id, method, params: params || {} };
    if (useSession && this.sessionId) payload.sessionId = this.sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(payload));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error("timeout: " + method));
        }
      }, 20000);
    });
  }

  async evaluate(expression) {
    const result = await this.send("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true
    });
    if (result.exceptionDetails) {
      throw new Error("błąd w przeglądarce: " + (result.exceptionDetails.text || "") + " " + (result.exceptionDetails.exception?.description || ""));
    }
    return result.result.value;
  }

  async goto(url) {
    await this.send("Page.navigate", { url });
    for (let i = 0; i < 100; i++) {
      const ready = await this.evaluate("document.readyState === 'complete'").catch(() => false);
      if (ready) break;
      await sleep(100);
    }
    // czekamy aż render z JSON-a się skończy
    for (let i = 0; i < 100; i++) {
      const done = await this.evaluate("document.body.getAttribute('data-ready') === 'true' || !!document.querySelector('.notice')").catch(() => false);
      if (done) break;
      await sleep(100);
    }
  }

  async viewport(width, height) {
    await this.send("Emulation.setDeviceMetricsOverride", {
      width, height, deviceScaleFactor: 1, mobile: width < 600
    });
  }
}

async function connect() {
  const response = await fetch(`http://127.0.0.1:${REMOTE_PORT}/json/version`);
  const info = await response.json();
  const ws = new WebSocket(info.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  const cdp = new Cdp(ws);
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" }, false);
  const attached = await cdp.send("Target.attachToTarget", { targetId, flatten: true }, false);
  cdp.sessionId = attached.sessionId;
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  return { cdp, ws };
}

/* ---------- przebieg ---------- */

async function main() {
  const profile = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "profile.json"), "utf8"));
  let server = null;
  let chrome = null;
  let connection = null;

  try {
    if (!EXTERNAL) {
      server = await startServer();
      console.log("Serwer lokalny: " + BASE);
    } else {
      console.log("Testuję wersję online: " + BASE);
    }

    const binary = findChrome();
    if (!binary) throw new Error("brak Chrome/Chromium (ustaw CHROME_PATH)");
    chrome = spawn(binary, [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
      "--hide-scrollbars",
      `--remote-debugging-port=${REMOTE_PORT}`,
      `--user-data-dir=${fs.mkdtempSync(path.join(require("node:os").tmpdir(), "chrome-portfolio-"))}`,
      "about:blank"
    ], { stdio: "ignore" });

    for (let i = 0; i < 60; i++) {
      try {
        const probe = await fetch(`http://127.0.0.1:${REMOTE_PORT}/json/version`);
        if (probe.ok) break;
      } catch { /* jeszcze nie wstał */ }
      await sleep(200);
    }

    connection = await connect();
    const cdp = connection.cdp;

    /* ---------- strona główna ---------- */

    group("Strona główna");
    await cdp.viewport(1280, 900);
    await cdp.goto(BASE + "/");

    const title = await cdp.evaluate("document.title");
    check("tytuł zawiera nazwisko", title.includes(profile.person.name), title);

    const sections = await cdp.evaluate("document.querySelectorAll('main section').length");
    check("wszystkie sekcje się wyrenderowały", sections >= 6, "sekcji: " + sections);

    const cards = await cdp.evaluate("document.querySelectorAll('details.project').length");
    check("liczba kart projektów zgadza się z JSON-em", cards === profile.projects.length, "kart: " + cards);

    const names = await cdp.evaluate("Array.from(document.querySelectorAll('.project-name')).map(n => n.textContent)");
    check("każdy projekt z JSON-a jest na stronie", profile.projects.every((p) => names.includes(p.name)));

    const insecure = await cdp.evaluate(`Array.from(document.querySelectorAll('a[href^="http"]')).map(a => a.href).filter(h => !h.startsWith('https://'))`);
    check("wszystkie linki zewnętrzne są https", insecure.length === 0, insecure.join(", "));

    const externalRequests = await cdp.evaluate(`(async () => {
      const bad = [];
      for (const entry of performance.getEntriesByType('resource')) {
        if (!entry.name.startsWith(location.origin)) bad.push(entry.name);
      }
      return bad;
    })()`);
    check("zero requestów poza własną domeną", externalRequests.length === 0, externalRequests.join(", "));

    /* ---------- dostępność i klawiatura ---------- */

    group("Dostępność");
    const h1Count = await cdp.evaluate("document.querySelectorAll('h1').length");
    check("dokładnie jeden h1", h1Count === 1, "h1: " + h1Count);

    const lang = await cdp.evaluate("document.documentElement.lang");
    check("język dokumentu ustawiony", lang === "pl", lang);

    const skip = await cdp.evaluate("!!document.querySelector('.skip-link') && document.querySelector('.skip-link').getAttribute('href') === '#main'");
    check("link pomijający nawigację prowadzi do #main", skip);

    const labelled = await cdp.evaluate(`Array.from(document.querySelectorAll('button')).every(b => b.getAttribute('aria-label') || b.textContent.trim())`);
    check("każdy przycisk ma dostępną nazwę", labelled);

    const focusable = await cdp.evaluate(`(() => {
      const el = document.querySelector('#theme-toggle');
      el.focus();
      return document.activeElement === el;
    })()`);
    check("przycisk motywu przyjmuje fokus", focusable);

    const detailsKeyboard = await cdp.evaluate(`(() => {
      const d = document.querySelector('details.project');
      d.open = false;
      const s = d.querySelector('summary');
      s.focus();
      return document.activeElement === s;
    })()`);
    check("karta projektu jest obsługiwana z klawiatury", detailsKeyboard);

    /* ---------- responsywność ---------- */

    group("Responsywność");
    for (const [width, height] of [[360, 800], [414, 900], [768, 1024], [1440, 900]]) {
      await cdp.viewport(width, height);
      await sleep(120);
      const overflow = await cdp.evaluate(`(() => {
        const insideScroller = (el) => {
          let node = el.parentElement;
          while (node) {
            const ox = getComputedStyle(node).overflowX;
            if (ox === 'auto' || ox === 'scroll' || ox === 'hidden') return true;
            node = node.parentElement;
          }
          return false;
        };
        const offenders = Array.from(document.querySelectorAll('body *'))
          .filter(el => {
            const r = el.getBoundingClientRect();
            if (r.width <= 0) return false;
            if (r.right <= window.innerWidth + 1 && r.left >= -1) return false;
            return !insideScroller(el);
          })
          .slice(0, 5)
          .map(el => el.tagName.toLowerCase() + '.' + String(el.className || '').split(' ')[0]);
        return {
          scroll: document.documentElement.scrollWidth,
          body: document.body.scrollWidth,
          inner: window.innerWidth,
          offenders
        };
      })()`);
      check(`brak poziomego przewijania przy ${width} px`,
        overflow.scroll <= overflow.inner + 1 && overflow.body <= overflow.inner + 1 && overflow.offenders.length === 0,
        `scrollWidth ${overflow.scroll}, body ${overflow.body}, poza: ${overflow.offenders.join(', ')}`);
    }

    /* ---------- interakcje ---------- */

    group("Interakcje");
    await cdp.viewport(1280, 900);
    await sleep(120);

    const firstCard = await cdp.evaluate(`(() => {
      const d = document.querySelector('details.project');
      const before = d.open;
      d.querySelector('summary').click();
      const body = d.querySelector('.project-body');
      const visible = body.getBoundingClientRect().height > 0;
      return { before, after: d.open, visible };
    })()`);
    check("klik w kartę rozwija szczegóły", firstCard.after === true && firstCard.visible === true, JSON.stringify(firstCard));

    const langSwitch = await cdp.evaluate(`(() => {
      document.getElementById('lang-toggle').click();
      return {
        lang: document.documentElement.lang,
        nav: document.getElementById('nav').textContent,
        title: document.title
      };
    })()`);
    check("przełącznik zmienia język na angielski", langSwitch.lang === "en", langSwitch.lang);
    check("nawigacja tłumaczy się na angielski", langSwitch.nav.includes("Projects"), langSwitch.nav.trim().slice(0, 60));

    const englishContent = await cdp.evaluate("document.querySelector('.positioning').textContent");
    check("treść merytoryczna też się tłumaczy", /numbers|reports|trust|framework/i.test(englishContent), englishContent.slice(0, 60));

    const back = await cdp.evaluate(`(() => {
      document.getElementById('lang-toggle').click();
      return document.documentElement.lang;
    })()`);
    check("powrót do polskiego działa", back === "pl", back);

    const theme = await cdp.evaluate(`(() => {
      document.getElementById('theme-toggle').click();
      const light = document.documentElement.getAttribute('data-theme');
      const pressed = document.getElementById('theme-toggle').getAttribute('aria-pressed');
      document.getElementById('theme-toggle').click();
      return { light, pressed, back: document.documentElement.getAttribute('data-theme') };
    })()`);
    check("motyw jasny włącza się i wyłącza", theme.light === "light" && theme.back === "dark", JSON.stringify(theme));
    check("stan motywu jest w aria-pressed", theme.pressed === "true", theme.pressed);

    /* ---------- wydruk ---------- */

    group("Wydruk");
    await cdp.send("Emulation.setEmulatedMedia", { media: "print" });
    await sleep(120);

    const printUi = await cdp.evaluate(`(() => {
      const pick = (sel) => {
        const el = document.querySelector(sel);
        return el ? getComputedStyle(el).display : 'brak';
      };
      return {
        topbar: pick('.topbar'),
        footer: pick('.site-footer'),
        actions: pick('.actions'),
        links: pick('.project-links')
      };
    })()`);
    check("na wydruku nie ma paska nawigacji", printUi.topbar === "none", printUi.topbar);
    check("na wydruku nie ma stopki serwisu", printUi.footer === "none", printUi.footer);
    check("na wydruku nie ma przycisków", printUi.actions === "none", printUi.actions);
    check("na wydruku nie ma linków akcji w kartach", printUi.links === "none", printUi.links);

    await cdp.send("Emulation.setEmulatedMedia", { media: "" });

    /* ---------- CV ---------- */

    group("Widok CV");
    await cdp.goto(BASE + "/cv.html");

    const cv = await cdp.evaluate(`(() => {
      const article = document.querySelector('.cv');
      return {
        exists: !!article,
        name: article ? article.querySelector('h1').textContent : '',
        blocks: article ? article.querySelectorAll('.cv-block').length : 0,
        email: article ? article.textContent.includes('@') : false
      };
    })()`);
    check("CV się renderuje", cv.exists);
    check("CV zawiera imię i nazwisko", cv.name === profile.person.name, cv.name);
    check("CV ma wszystkie bloki", cv.blocks >= 5, "bloków: " + cv.blocks);
    check("CV zawiera kontakt", cv.email);

    await cdp.send("Emulation.setEmulatedMedia", { media: "print" });
    await sleep(120);
    const cvPrint = await cdp.evaluate(`(() => ({
      toolbar: getComputedStyle(document.querySelector('.cv-toolbar')).display,
      back: getComputedStyle(document.querySelector('#cv-back')).display,
      buttons: document.querySelector('#cv-print').offsetParent === null ? 'none' : 'flex',
      visibleText: Array.from(document.querySelectorAll('body *'))
        .filter(el => el.offsetParent !== null && el.children.length === 0 && el.textContent.trim())
        .map(el => el.textContent.trim())
    }))()`);
    check("na wydruku CV nie ma paska narzędzi", cvPrint.toolbar === "none", cvPrint.toolbar);
    check("na wydruku CV nie ma przycisku druku", cvPrint.buttons === "none", cvPrint.buttons);
    const uiWords = ["Drukuj", "Wróć", "Motyw", "Print", "Back", "Theme"];
    const leaked = cvPrint.visibleText.filter((text) => uiWords.some((word) => text === word));
    check("na wydruku CV nie ma słów interfejsu", leaked.length === 0, leaked.join(", "));

    await cdp.send("Emulation.setEmulatedMedia", { media: "" });
  } finally {
    if (connection) { try { connection.ws.close(); } catch { /* ignore */ } }
    if (chrome) { try { chrome.kill("SIGKILL"); } catch { /* ignore */ } }
    if (server) { try { server.close(); } catch { /* ignore */ } }
  }

  console.log("\n" + "-".repeat(52));
  if (failures.length) {
    console.log("NIEPOWODZENIE: " + failures.length + " z " + (passed + failures.length) + " sprawdzeń");
    failures.forEach((f) => console.log("  • " + f));
    process.exit(1);
  }
  console.log("Wszystkie " + passed + " sprawdzeń w przeglądarce przeszło.");
}

main().catch((error) => {
  console.error("Błąd przebiegu:", error.message);
  process.exit(1);
});
