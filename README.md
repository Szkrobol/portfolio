# Portfolio i CV

Jedna strona z projektami, doświadczeniem i kontaktem plus CV w PDF generowane z **tego samego pliku danych**. Bez frameworka, bez backendu, bez bazy.

**Demo:** https://szkrobol.github.io/portfolio/ · **CV:** https://szkrobol.github.io/portfolio/cv.html · **Licencja:** MIT

---

## Co to robi

- **Strona portfolio** — nagłówek z pozycjonowaniem, 11 projektów (problem, co zrobiłem, stack, wynik, link do demo i kodu), doświadczenie, umiejętności, edukacja, kontakt.
- **CV w PDF** — osobny widok `cv.html` z arkuszem wydruku, mieści się na **jednej stronie A4**, bez elementów interfejsu. PDF powstaje przez `Ctrl+P` → „Zapisz jako PDF" w przeglądarce.
- **PL / EN** — przełącznik w pasku górnym, ten sam układ, zapamiętywany wybór.
- **Ciemny motyw domyślnie**, jasny jako opcja, zapamiętywany wybór.
- **Zmiana treści = edycja jednego pliku** `data/profile.json`. HTML-a nie trzeba dotykać.

Wszystkie liczby na stronie (liczba projektów, liczba działających demo) są liczone z JSON-a, nie wpisane na sztywno.

## Uruchomienie lokalne

Strona pobiera dane przez `fetch`, więc potrzebny jest serwer HTTP (nie `file://`):

```bash
git clone https://github.com/Szkrobol/portfolio.git
cd portfolio
python3 -m http.server 8000
# otwórz http://localhost:8000
```

## Testy

```bash
node tests/run.js        # 37 testów logiki i danych, zero zależności
node tests/przeglad.js   # 34 sprawdzenia w Chrome headless: render, PL/EN, motyw, 360 px, wydruk, CV
```

`tests/przeglad.js` sam stawia serwer statyczny i steruje Chrome przez CDP (wbudowany `WebSocket` w Node 22+, bez npm). Wymaga zainstalowanego Chrome/Chromium; ścieżkę można podać w `CHROME_PATH`. Wersję online sprawdzisz tak:

```bash
ADRES=https://szkrobol.github.io/portfolio/ node tests/przeglad.js
```

Sprawdzenie linków do dem (wymóg z briefu):

```bash
node narzedzia/sprawdz-linki.js
```

Regeneracja grafiki OG i zrzutów kontrolnych:

```bash
node narzedzia/generuj-obraz.js                       # assets/og.png 1200x630 z narzedzia/og-template.html
node narzedzia/zrzuty.js http://127.0.0.1:8000/ zrzuty  # desktop, mobile, podgląd wydruku A4
```

## Wdrożenie

GitHub Pages z gałęzi `main`, katalog główny. Push do `main` publikuje zmiany w ciągu ~1 minuty. Żadnych sekretów, żadnego build-stepu, żadnych zmiennych środowiskowych.

Warianty alternatywne (bez zmian w kodzie, bo to pliki statyczne):

- **Netlify / Cloudflare Pages:** katalog publikacji `/`, polecenie budowania puste.
- **Dowolny hosting statyczny:** wgraj zawartość repo.

## Struktura

```
.
├── index.html              # strona portfolio (szkielet + meta tagi)
├── cv.html                 # widok CV do wydruku
├── data/profile.json       # JEDYNE źródło treści (PL + EN)
├── assets/
│   ├── theme.css           # motyw: ciemny domyślnie, jasny jako opcja
│   ├── print.css           # arkusz wydruku (A4, bez interfejsu)
│   ├── lib.js              # czysta logika: tłumaczenia, walidacja, porządkowanie
│   ├── app.js              # renderowanie strony i CV z JSON-a
│   ├── favicon.svg
│   └── og.png              # grafika OG 1200x630, generowana z szablonu
├── narzedzia/
│   ├── generuj-obraz.js    # szablon → og.png
│   ├── sprawdz-linki.js    # kontrola, czy demo i repo odpowiadają
│   ├── zrzuty.js           # zrzuty ekranu i podgląd wydruku
│   └── og-template.html
├── tests/
│   ├── run.js              # testy logiki
│   └── przeglad.js         # testy w przeglądarce
├── sitemap.xml, robots.txt
├── BRIEF.md                # zakres, kryteria akceptacji, decyzje
└── README.md
```

## Jak zmienić treść

Wszystko w `data/profile.json`:

| Chcę zmienić | Klucz w JSON |
|---|---|
| Imię, rolę, opis, e-mail, lokalizację | `person` |
| Projekt (nazwa, problem, rola, stack, linki, wynik) | `projects[]` |
| Kolejność / wyróżnienie projektu | `featured: true` wynosi projekt na górę |
| Doświadczenie | `experience[]` |
| „Jak pracuję" | `workStyle` |
| Umiejętności | `skills[]` |
| Edukacja formalna (uczelnia, kierunek, lata) | `education.formal[]` — pusta tablica ukrywa sekcję |
| Samokształcenie | `education.selfTaught` |
| Języki | `languages[]` |
| Etykiety interfejsu PL/EN | `labels` |

Po edycji: `node tests/run.js` — walidacja sprawdzi, czy w obu językach są wszystkie teksty i czy linki są poprawnymi adresami `https`.

## Decyzje techniczne

- **Bez frameworka i bez build-stepu.** Strona to ~40 KB tekstu; React/Next nie dałby tu nic poza wagą i procesem budowania. Cały kod to HTML, CSS i JavaScript bez modułów zewnętrznych.
- **Zero bibliotek, zero CDN.** Nie ma katalogu `vendor/`, bo nie było czego do niego włożyć: PDF powstaje przez okno druku przeglądarki, ikony to własne SVG, fonty są systemowe. Dzięki temu nie ma czego przypinać wersjami i nie ma ryzyka, że coś zniknie.
- **`data/profile.json` jako jedyne źródło.** HTML nie zawiera ani jednego zdania treści merytorycznej, tylko szkielet, meta tagi i punkty montażu.
- **Dwa etapy druku:** `print.css` obsługuje osobny widok CV (`cv.html`) i awaryjny wydruk strony portfolio (rozwija karty projektów przed drukiem przez zdarzenie `beforeprint`).
- **Grafika OG generowana, nie rysowana ręcznie:** szablon HTML renderowany lokalnym Chrome do PNG 1200x630. Zmiana tekstu na grafice = edycja szablonu i jedno polecenie.
- **Testy bez zależności.** Runner to kilkadziesiąt linii; testy przeglądarkowe sterują Chrome przez CDP, więc nie trzeba instalować Puppeteera ani Playwrighta.

## Ograniczenia i rzeczy poza zakresem

- **Strona wymaga JavaScriptu** do wyświetlenia treści (dane są w osobnym pliku JSON). Bez JS widać komunikat i link do CV.
- **CV to jedna strona.** Przy dodaniu kilku pozycji doświadczenia treść może się nie zmieścić — wtedy trzeba skrócić opisy w `experience` albo poluzować odstępy w `print.css`.
- **Brak wersji angielskiej CV w osobnym pliku PDF** — język przełącza się przed drukiem, więc PDF w EN powstaje z tego samego widoku.
- **Poza zakresem:** blog, komentarze, formularz kontaktowy z backendem, analityka zewnętrzna, PWA.
- **Dane osobowe:** e-mail w repo jest publiczny (świadoma decyzja — to kontakt do CV). Telefonu nie ma.

## Wyniki sprawdzeń (11.12.2026)

| Sprawdzenie | Wynik |
|---|---|
| `node tests/run.js` | 37/37 |
| `node tests/przeglad.js` | 34/34 (360, 414, 768, 1440 px; PL/EN; motyw; wydruk; CV) |
| `node narzedzia/sprawdz-linki.js` | 22/22 adresów odpowiada 200 |
| Lighthouse mobile (5 przebiegów) | performance 100, 100, 100, 100, 96 · accessibility 100 · best-practices 100 · SEO 100 |
| CV PDF | 1 strona A4, 0 elementów interfejsu |

## Licencja

MIT — szczegóły w [LICENSE](LICENSE).
