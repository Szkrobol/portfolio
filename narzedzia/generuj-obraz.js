#!/usr/bin/env node
/**
 * generuj-obraz.js — renderuje assets/og.png (1200x630) z szablonu narzedzia/og-template.html.
 * Używa lokalnego Chrome/Chromium w trybie headless. Zero zależności npm.
 *
 * Uruchomienie: node narzedzia/generuj-obraz.js
 */
"use strict";

const { execFileSync } = require("node:child_process");
const { existsSync, mkdirSync, statSync } = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const TEMPLATE = path.join(ROOT, "narzedzia", "og-template.html");
const OUTPUT = path.join(ROOT, "assets", "og.png");

const CANDIDATES = [
  process.env.CHROME_PATH,
  "google-chrome",
  "google-chrome-stable",
  "chromium",
  "chromium-browser",
  "/usr/bin/google-chrome"
].filter(Boolean);

function findChrome() {
  for (const candidate of CANDIDATES) {
    try {
      execFileSync(candidate, ["--version"], { stdio: "ignore" });
      return candidate;
    } catch {
      /* próbujemy następny */
    }
  }
  return null;
}

function main() {
  if (!existsSync(TEMPLATE)) {
    console.error("Brak szablonu:", TEMPLATE);
    process.exit(1);
  }
  const chrome = findChrome();
  if (!chrome) {
    console.error("Nie znaleziono Chrome/Chromium. Ustaw CHROME_PATH i uruchom ponownie.");
    process.exit(1);
  }

  mkdirSync(path.dirname(OUTPUT), { recursive: true });

  execFileSync(chrome, [
    "--headless=new",
    "--no-sandbox",
    "--disable-gpu",
    "--hide-scrollbars",
    "--force-device-scale-factor=1",
    "--default-background-color=0b0f14",
    "--window-size=1200,630",
    "--virtual-time-budget=1500",
    `--screenshot=${OUTPUT}`,
    "file://" + TEMPLATE
  ], { stdio: "inherit" });

  if (!existsSync(OUTPUT)) {
    console.error("Chrome nie zapisał pliku:", OUTPUT);
    process.exit(1);
  }
  const size = statSync(OUTPUT).size;
  if (size < 10000) {
    console.error("Plik OG wygląda na pusty:", size, "B");
    process.exit(1);
  }
  console.log("OK:", path.relative(ROOT, OUTPUT), Math.round(size / 1024) + " kB, 1200x630");
}

main();
