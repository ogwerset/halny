# 62. Strona pod linkiem, licencje i README

**Etap:** E5 Wydanie, fala B. **Zależy od:** 60 (Wydajność i słabsze laptopy), 61 (Menu, klawiatura i czytelność).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Strona pod linkiem, licencje i README**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Wydać Halnego jako stronę pod linkiem, z porządkiem w licencjach i dokumentacji.

## Co wiadomo

- Dziś build to jeden plik HTML (`vite-plugin-singlefile`). Decyzja: wersja docelowa to strona pod linkiem, dwuklik na plik nie jest wymagany.
- Repo jest prywatne, a gra będzie publiczna, więc pliki zasobów każdy może pobrać. Licencje muszą na to pozwalać.
- Hosting i adres wybiera Adam. **Nie publikuj niczego bez jego wyraźnego „tak”.**

## Twoje pliki

- `vite.config.js`
- `package.json`
- `package-lock.json`
- `README.md`
- `docs/ZRODLA.md`
- `docs/STAN.md`
- `tools/licencje.mjs`
- `.github/workflows/`
- `index.html`
- `public/`
- `docs/raporty/62.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Zwykły build z osobnymi zasobami, nazwami z sumą kontrolną i długim buforowaniem.
- `tools/licencje.mjs` zbiera wszystkie `ZRODLA.json` do `docs/ZRODLA.md` i zatrzymuje CI, gdy plik nie ma wpisu.
- Ekran „Źródła” w grze, jeśli wymaga tego licencja.
- Obrazek i opis do udostępniania linku, ikona, nazwa.
- Propozycja hostingu z kosztem i krokami. Podgląd na adresie testowym dopiero po zgodzie.
- README i STAN.md zgodne z rzeczywistością.

## Kryteria odbioru

- Każdy plik w `public/assets/` ma źródło i licencję, a CI tego pilnuje.
- Czysta przeglądarka: od linku do pierwszego skoku poniżej 15 s przy 50 Mb/s.
- Chrome, Safari i Firefox: trening i konkurs bez błędów.
- Adam zatwierdził adres przed publikacją.

## Sprawdzenie

- Przegląd wydania na trzech przeglądarkach.
- `npm test`, `npm run cup`, `npm run budget` na gotowym buildzie.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/62-strona-licencje-readme`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/62.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
