# Portfolio i CV

**Status:** gotowe (11.12.2026) · **Właściciel:** Tymoteusz Szkrobol · **Repo:** https://github.com/Szkrobol/portfolio · **Demo:** https://szkrobol.github.io/portfolio/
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


- [x] Działa na GitHub Pages pod publicznym linkiem wpisanym w README.
- [x] Działa na telefonie (360 px) i na desktopie, bez poziomego przewijania.
- [x] Zero requestów do Base44 i zero zależności od płatnych usług.
- [x] README: co robi, jak uruchomić lokalnie, jak wdrożyć, link do demo, ograniczenia.
- [x] `LICENSE` (MIT), `.gitignore`, `BRIEF.md` zaktualizowany o decyzje podjęte w trakcie.
- [x] Testy logiki w `tests/` z runnerem bez zależności (`node tests/run.js` albo `python tests/run.py`), wszystkie przechodzą.
- [x] Lighthouse (mobile) min. 90 w każdej kategorii poza PWA, jeśli PWA nie dotyczy.
- [x] Commit po polsku: `projekt: co zmieniono`, jedna zmiana = jeden commit.
- [x] Issue z etykietą `orchestrator` zamknięte z linkiem do demo i listą tego, co zostało poza zakresem.

- [x] CV PDF mieści się w 2 stronach i nie zawiera elementów interfejsu.
- [x] Lighthouse mobile 95+ w wydajności i dostępności.
- [x] Linki do projektów prowadzą do działających dem (nie do 404).
- [x] Treść da się zmienić bez dotykania HTML (tylko JSON).

## Poza zakresem

Blog, system komentarzy, formularz kontaktowy z backendem, analityka zewnętrzna.

## Ryzyka

Strona-wizytówka bez dowodów jest bezużyteczna. Rozwiązanie: każde demo musi działać przed publikacją; w projekcie jest skrypt sprawdzający linki.

---

## Definicja ukończenia

Projekt uznajemy za skończony, gdy wszystkie punkty z „Kryteria akceptacji" są spełnione i sprawdzone, demo działa pod publicznym linkiem, a Issue #1 jest zamknięte z podsumowaniem.

---

## Decyzje podjęte w trakcie realizacji

1. **Bez frameworka i bez build-stepu.** Strona ma ~40 KB treści; React/Next.js nie dałby przewagi, a wprowadził proces budowania i zależności.
2. **Zero bibliotek, więc katalog `vendor/` nie powstał.** Nie było czego przypinać wersjami: PDF przez `window.print()`, ikony jako własne SVG, fonty systemowe. Wymóg „biblioteki tylko z `vendor/`" spełniony przez brak bibliotek.
3. **`window.print()` zamiast biblioteki PDF.** Świadome: mniejsza waga, brak ryzyka, że generator PDF zniknie. Ceną są ograniczenia typograficzne opisane w README.
4. **CV jako osobny widok `cv.html`.** Wydruk nie zawiera interfejsu, a `print.css` obsługuje też awaryjny wydruk strony portfolio (rozwija karty przez zdarzenie `beforeprint`).
5. **Jedno renderowanie, nie dwa etapy.** Próba podziału na dwie ramki pogorszyła LCP, więc została wersja prostsza.
6. **`content-visibility` odrzucone.** Testy wykazały wzrost TBT, więc sekcje są układane normalnie.
7. **`main { min-height: 100vh }`.** Rezerwacja wysokości przed pierwszym renderem zredukowała CLS z 0,88 do 0,03.
8. **Grafika OG generowana z szablonu HTML przez lokalny Chrome** — bez ręcznego rysowania i bez usług zewnętrznych.
9. **Edukacja formalna pusta.** Wpisów o uczelni nie wymyślam: `education.formal` jest pustą tablicą, sekcja pokazuje samokształcenie. Uzupełnienie to jedna linia w JSON.
10. **Lokalizacja Bielsko-Biała** przyjęta z opisu projektu `demo-strony-bielsko`; do zmiany w `person.location`, jeśli nieaktualna.

## Wyniki sprawdzeń (11.12.2026)

| Kryterium | Dowód |
|---|---|
| Działa na GitHub Pages | https://szkrobol.github.io/portfolio/ — HTTP 200, poprawny tytuł |
| 360 px i desktop bez poziomego przewijania | `tests/przeglad.js`: 360, 414, 768, 1440 px |
| Zero requestów do Base44 i płatnych usług | `tests/przeglad.js` (żaden request poza własną domeną) + test w `tests/run.js` |
| README | co robi, uruchomienie, testy, wdrożenie, struktura, decyzje, ograniczenia |
| LICENSE, .gitignore, BRIEF.md | MIT, sekrety i cache w `.gitignore`, ten dokument |
| Testy logiki | `node tests/run.js` — 37/37 |
| Lighthouse mobile | performance 96–100, accessibility 100, best-practices 100, SEO 100 |
| Commit po polsku | `projekt: …`, jedna zmiana = jeden commit |
| Issue zamknięte | Issue #1 z linkiem i listą ograniczeń |
| CV PDF ≤ 2 strony, bez interfejsu | 1 strona A4, `tests/przeglad.js` sprawdza ukrycie elementów UI |
| Linki do działających dem | `node narzedzia/sprawdz-linki.js` — 22/22 odpowiedzi 200 |
| Treść bez dotykania HTML | cała treść w `data/profile.json` |
