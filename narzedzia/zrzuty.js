#!/usr/bin/env node
/**
 * zrzuty.js — zrzuty ekranu do kontroli wyglądu i wydruku.
 * Chrome headless przez CDP, bez zależności npm.
 *
 * Uruchomienie:
 *   node narzedzia/zrzuty.js https://szkrobol.github.io/portfolio/ katalog-wyjsciowy
 *
 * Tworzy: desktop.png (1280x900), mobile.png (360x800), cv-print.png (A4, media print).
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawn, execFileSync } = require("node:child_process");

const BASE = process.argv[2] || "http://127.0.0.1:8200/";
const OUT = path.resolve(process.argv[3] || "zrzuty");
const REMOTE_PORT = Number(process.env.REMOTE_PORT || 9411);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function findChrome() {
  for (const candidate of [process.env.CHROME_PATH, "google-chrome", "chromium", "chromium-browser"].filter(Boolean)) {
    try {
      execFileSync(candidate, ["--version"], { stdio: "ignore" });
      return candidate;
    } catch { /* następny */ }
  }
  throw new Error("Nie znaleziono Chrome");
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const chrome = spawn(findChrome(), [
    "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
    `--remote-debugging-port=${REMOTE_PORT}`,
    `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), "chrome-zrzuty-"))}`,
    "about:blank"
  ], { stdio: "ignore" });

  let info = null;
  for (let i = 0; i < 60 && !info; i++) {
    try {
      const response = await fetch(`http://127.0.0.1:${REMOTE_PORT}/json/version`);
      if (response.ok) info = await response.json();
    } catch { /* czekamy */ }
    if (!info) await sleep(250);
  }
  if (!info) throw new Error("Chrome nie wystartował");

  const ws = new WebSocket(info.webSocketDebuggerUrl);
  await new Promise((resolve) => ws.addEventListener("open", resolve, { once: true }));

  let id = 0;
  const pending = new Map();
  let sessionId = null;
  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      message.error ? reject(new Error(JSON.stringify(message.error))) : resolve(message.result);
    }
  });
  const send = (method, params = {}, useSession = true) => {
    const messageId = ++id;
    const payload = { id: messageId, method, params };
    if (useSession && sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      pending.set(messageId, { resolve, reject });
      ws.send(JSON.stringify(payload));
    });
  };

  const { targetId } = await send("Target.createTarget", { url: "about:blank" }, false);
  sessionId = (await send("Target.attachToTarget", { targetId, flatten: true }, false)).sessionId;
  await send("Page.enable");
  await send("Runtime.enable");

  async function shot(name, url, width, height, media) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    await send("Emulation.setEmulatedMedia", { media: media || "" });
    await send("Page.navigate", { url });
    await sleep(1600);
    const { data } = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    const file = path.join(OUT, name);
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    console.log(name, width + "x" + height, media ? "media=" + media : "media=screen");
  }

  await shot("desktop.png", BASE, 1280, 900);
  await shot("mobile.png", BASE, 360, 800);
  await shot("mobile-projekt.png", BASE + "#kalkulator-pompy-ciepla", 360, 1000);
  await shot("cv-print.png", BASE + "cv.html", 794, 1123, "print");

  ws.close();
  chrome.kill("SIGKILL");
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
