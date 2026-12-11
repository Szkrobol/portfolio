#!/usr/bin/env node
/**
 * sprawdz-linki.js — sprawdza, czy każdy link z data/profile.json odpowiada.
 * Wymóg z BRIEF.md: „Linki do projektów prowadzą do działających dem (nie do 404)".
 *
 * Uruchomienie:
 *   node narzedzia/sprawdz-linki.js
 *
 * Kod wyjścia 1, jeśli cokolwiek nie odpowiada kodem 200.
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const L = require(path.join(ROOT, "assets", "lib.js"));
const profile = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "profile.json"), "utf8"));

const TIMEOUT = 20000;

async function probe(url) {
  const attempt = async (method) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT);
    try {
      const response = await fetch(url, {
        method,
        redirect: "follow",
        signal: controller.signal,
        headers: { "user-agent": "portfolio-link-check/1.0" }
      });
      return { status: response.status, finalUrl: response.url };
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    const head = await attempt("HEAD");
    if (head.status === 200) return head;
    // GitHub Pages potrafi nie obsłużyć HEAD-a tak samo jak GET
    return await attempt("GET");
  } catch (error) {
    return { status: 0, error: error.message };
  }
}

async function main() {
  const links = L.collectLinks(profile);
  console.log("Sprawdzam " + links.length + " adresów…\n");

  const results = [];
  for (const item of links) {
    const result = await probe(item.url);
    const ok = result.status === 200;
    results.push({ ...item, ...result, ok });
    console.log((ok ? "  ok   " : "  BŁĄD ") + String(result.status).padEnd(4) + " " + item.label + " → " + item.url);
  }

  const broken = results.filter((r) => !r.ok);
  console.log("\n" + "-".repeat(52));
  if (broken.length) {
    console.log("Nie działa: " + broken.length + " z " + results.length);
    broken.forEach((b) => console.log("  • " + b.label + " → " + b.url + " (" + (b.error || b.status) + ")"));
    process.exit(1);
  }
  console.log("Wszystkie " + results.length + " adresów odpowiada kodem 200.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
