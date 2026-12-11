# Portfolio i CV

**Status:** w budowie · **Właściciel:** Tymoteusz Szkrobol · **Repo:** https://github.com/Szkrobol/portfolio · **Demo:** https://szkrobol.github.io/portfolio/
**Brief z:** 11.12.2026 · **Orchestrator:** sesja Superagent, Issue #1

Portfolio i CV generowane z jednego źródła danych: strona na GitHub Pages plus PDF do wysyłki. PL/EN, ciemny motyw, OG image.

---

## Cel

Mieć jedną wiarygodną stronę, którą wysyła się rekruterowi i klientowi, oraz CV w PDF wygenerowane z tych samych danych, żeby nigdy się nie rozjechały.

## Dla kogo

Tymoteusz: aplikowanie o pracę i kontakt z klientami. Strona ma pokazywać dowody (działające demo, repo), nie listę technologii.

## Zakres MVP

- Sekcje: nagłówek z pozycjonowaniem, projekty (nazwa, problem, co zrobiłem, stack, link do demo i repo), doświadczenie, umiejętności, edukacja, kontakt.
- Dane w jednym pliku `data/profile.json`, komponenty renderowane z JS. Zmiana treści = edycja jednego pliku.
- Generowanie CV PDF przez `window.print()` z osobnym arkuszem `print.css`, 1-2 strony A4.
- Wersja PL i EN (przełącznik, ten sam układ).
- OG image i favicon generowane z szablonu, meta tagi, sitemap.
- Ciemny motyw domyślnie, jasny jako opcja, pełna obsługa klawiatury.

## Ekrany

1. Strona główna (jedna kolumna, sekcje).
2. Karta projektu (rozwijana, bez osobnych podstron).
3. Widok wydruku CV.

## Stos i ograniczenia


- **Frontend:** HTML + CSS + JavaScript (vanilla, bez frameworka i bez build-stepu). Jeśli okaże się, że framework daje realną korzyść, decyzja musi być uzasadniona w README.
- **Zależności:** tylko biblioteki ładowane lokalnie z `vendor/` (żadnych CDN w produkcji), wersje przypięte.
- **Dane:** pliki JSON w repo albo localStorage. Żadnych encji Base44, żadnych backend functions, żadnych workflowów Base44.
- **Hosting:** GitHub Pages z gałęzi `main`, katalog główny.
- **Sekrety:** `.env` lokalnie, GitHub Secrets w CI. Zero kluczy w repo i w historii commitów.
- **Wygląd:** wspólny motyw `assets/theme.css` (ciemny, responsywny, dostępny), własne SVG zamiast obrazków, bez zewnętrznych fontów.

- Żadnego CMS-a, żadnej bazy. Jedno źródło prawdy: `data/profile.json`.

## Kryteria akceptacji


- [ ] Działa na GitHub Pages pod publicznym linkiem wpisanym w README.
- [ ] Działa na telefonie (360 px) i na desktopie, bez poziomego przewijania.
- [ ] Zero requestów do Base44 i zero zależności od płatnych usług.
- [ ] README: co robi, jak uruchomić lokalnie, jak wdrożyć, link do demo, ograniczenia.
- [ ] `LICENSE` (MIT), `.gitignore`, `BRIEF.md` zaktualizowany o decyzje podjęte w trakcie.
- [ ] Testy logiki w `tests/` z runnerem bez zależności (`node tests/run.js` albo `python tests/run.py`), wszystkie przechodzą.
- [ ] Lighthouse (mobile) min. 90 w każdej kategorii poza PWA, jeśli PWA nie dotyczy.
- [ ] Commit po polsku: `projekt: co zmieniono`, jedna zmiana = jeden commit.
- [ ] Issue z etykietą `orchestrator` zamknięte z linkiem do demo i listą tego, co zostało poza zakresem.

- [ ] CV PDF mieści się w 2 stronach i nie zawiera elementów interfejsu.
- [ ] Lighthouse mobile 95+ w wydajności i dostępności.
- [ ] Linki do projektów prowadzą do działających dem (nie do 404).
- [ ] Treść da się zmienić bez dotykania HTML (tylko JSON).

## Poza zakresem

Blog, system komentarzy, formularz kontaktowy z backendem, analityka zewnętrzna.

## Ryzyka

Strona-wizytówka bez dowodów jest bezużyteczna. Rozwiązanie: każde demo musi działać przed publikacją; w projekcie jest skrypt sprawdzający linki.

---

## Definicja ukończenia

Projekt uznajemy za skończony, gdy wszystkie punkty z „Kryteria akceptacji" są spełnione i sprawdzone, demo działa pod publicznym linkiem, a Issue #1 jest zamknięte z podsumowaniem.
