# 43. Test całego pucharu

**Etap:** E3 Zawody, fala C. **Zależy od:** 41 (Plansze TV i linia lidera), 42 (Reakcje trybun i spiker).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Test całego pucharu**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Zamknąć zawody automatycznym testem w przeglądarce i ręcznym przejściem przez człowieka.

## Co wiadomo

- Pierwszy pełny przejazd pucharu w przeglądarce, zrobiony przy planowaniu, wykrył fałszywe miejsce po 1. serii. Testy rdzenia go nie widziały, bo błąd był w kolejności wywołań.
- To zadanie składa etap, więc może poprawiać drobne błędy w `flow.js` i `competition.js`.

## Twoje pliki

- `tools/e2e/`
- `tools/cup.mjs`
- `.github/workflows/ci.yml`
- `package.json`
- `docs/STAN.md`
- `src/game/flow.js`
- `src/core/competition.js`
- `docs/raporty/43.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Scenariusze: puchar z klawiatury, konkurs myszą, konkurs z upadkiem, brak awansu, powrót po przeładowaniu, zmiana kamery i pauza w każdej fazie.
- Porównanie każdej tabeli na ekranie z niezależnym przeliczeniem z danych skoków.
- Zero błędów i ostrzeżeń w konsoli. Pamięć po pięciu konkursach nie rośnie.
- CI: krótki scenariusz przy każdej zmianie, pełny puchar na żądanie.
- Zaktualizuj STAN.md.

## Kryteria odbioru

- Pełny puchar przechodzi trzy razy z rzędu, bez powtórek nieudanych prób.
- Celowe cofnięcie poprawki tabeli z zadania 01 wywraca test.
- Krótki scenariusz w CI trwa poniżej 5 minut.
- Adam rozegrał jeden cały konkurs i zgłosił uwagi.

## Sprawdzenie

- Przebieg CI i lista scenariuszy z wynikami.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/43-test-calego-pucharu`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/43.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
