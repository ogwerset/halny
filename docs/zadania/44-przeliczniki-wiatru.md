# 44. Przeliczniki za wiatr i belkę

**Etap:** E3 Zawody, fala A. **Zależy od:** 40 (Przebieg konkursu).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Przeliczniki za wiatr i belkę**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md`, `docs/ZRODLA.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Liczyć punkty za wiatr i belkę tak, jak robi się to w oficjalnych konkursach.

## Co wiadomo

- Gra już daje punkty za wiatr i belkę (`points` w `scoring.js`), ale upraszcza. Dziś liczy tak: średni wiatr z całego lotu razy (K - 36) / 20 metrów, tyle samo pod narty i w plecy.
- **Jak liczy FIS** (przeczytane w oryginale, linki w `docs/ZRODLA.md`, rozdział „Przeliczniki za wiatr i belkę”):
  - Każda skocznia ma trzy własne liczby: punkty za 1 m/s pod narty, za 1 m/s w plecy i za metr rozbiegu.
  - Biorą się z symulacji skoku w połowie między K i HS: 3 m/s pod narty, 3 m/s w plecy, rozbieg krótszy o 3 m. Zmiana odległości dzielona przez 3, razy punkty za metr.
  - Na arkuszach wiatr w plecy to dokładnie 1,5 raza wiatr pod narty.
  - Gdy belkę obniża trener, punkty za nią są dopiero po skoku na co najmniej 95% HS.
- **Skoki do testu, z prawdziwych arkuszy:**
  - HS102 (8,00 / 12,00): wiatr -0,63 to +7,6 punktu, wiatr -0,28 to +3,4, wiatr +0,52 to -4,2. Belka wyżej o jeden numer, czyli 0,5 m, to -3,5.
  - HS140 (10,80 / 16,20): wiatr +1,03 to -11,1, wiatr +1,51 to -16,3, wiatr +0,41 to -4,4.
- **Ta sama procedura na naszym pilocie** (próba z 23.12.2026, punkty za 1 m/s pod narty / w plecy, w nawiasie dzisiejsza gra):
  - Mgławy Żleb 5,5 / 6,6 (3,2). Sørholm 8,0 / 12,0 (5,6). Krucza Grań 9,3 / 16,8 (7,7). Monte Ceniza 9,6 / 20,4 (8,5). Wielki Orlik 8,2 / 25,0 (9,6).
  - Czyli dziś gra za mało wynagradza wiatr na zwykłych skoczniach, a w plecy najbardziej. Sørholm wychodzi co do liczby jak prawdziwa HS102.
  - **Propozycja:** wiatr pod narty z tej procedury, w plecy 1,5 raza tyle. Nasza fizyka karze za wiatr w plecy mocniej niż 1,5 raza, więc sama symulacja oddałaby za dużo punktów.
- **Punkty za metr na K65:** regulamin podaje 2,4, a gra liczy 2,2 (`meterValue`).
- **Czego nie wiadomo:** liczby i wag punktów pomiarowych w Pucharze Świata. Nie zgaduj ich, nazwij swoje wagi decyzją gry.
- Na gigantach wzór daje absurdalne wartości, dlatego `scoring.js` ma sufit 8 m na 1 m/s. To decyzja gry i zostaje.
- **To zadanie ma zgodę na zmianę `src/core`, ale tylko w liczeniu punktów.** Fizyka lotu zostaje.

## Twoje pliki

- `src/core/scoring.js`
- `src/core/physics.js`
- `tests/scoring.test.js`
- `docs/raporty/44.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Punkty pomiarowe wzdłuż zeskoku, z liczbą zależną od wielkości skoczni i z wagami (decyzja gry, opisana w raporcie).
- Osobny przelicznik pod narty i w plecy, stały dla skoczni, pokazywany przed konkursem jak na arkuszu wyników.
- Punkty za belkę: osobno zmiana jury i zmiana na życzenie trenera, jeśli gra ma ją dostać. Jeśli nie, opisz to w raporcie.
- `distanceFor` na nowych wzorach, bo z niej korzysta odległość do prowadzenia i linia lidera (zadanie 41).
- W wyniku skoku zwróć też średni wiatr i oba przeliczniki, żeby zegary mogły je pokazać.

## Kryteria odbioru

- Te same ziarna i wejścia dają te same odległości i upadki co przed zmianą. Zmieniają się tylko punkty.
- Trzy skoki z prawdziwego arkusza wyników dają w grze te same punkty za wiatr co na arkuszu, z dokładnością do 0,1 (test).
- Skok na odległość z `distanceFor` daje wynik w granicach 1 punktu od prowadzenia.
- Raport pokazuje, o ile punktów różni się ten sam skok pilota przy 2 m/s pod narty i 2 m/s w plecy, przed zmianą i po niej.

## Sprawdzenie

- `npm test`, `npm run balance`, `npm run cup`.
- Tabela: osiem skoczni, przeliczniki pod narty i w plecy, liczba punktów pomiarowych.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/44-przeliczniki-wiatru`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/44.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś.
