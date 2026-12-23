# 40. Przebieg konkursu

**Etap:** E3 Zawody, fala A. **Zależy od:** 31 (Edytor wiatru 2.0), 32 (Giganty).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Przebieg konkursu**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Zamienić tabelkę wyników w zawody, które się oglądają: rywale skaczą po kolei, napięcie rośnie, druga seria ma sens.

## Co wiadomo

- Dziś `advance()` rozgrywa rywali w jednym rzucie, poza ekranem. Gracz widzi tylko tabele.
- 24 zawodników, dwie serie, 12 w finale w odwróconej kolejności, puchar z pięciu konkursów.
- Skok rywala to ta sama fizyka, więc da się go pokazać z zapisanych klatek.

## Twoje pliki

- `src/core/competition.js`
- `src/core/pilot.js`
- `src/game/flow.js`
- `tests/competition.test.js`
- `docs/raporty/40.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Konkurs krok po kroku: następny zawodnik, skok, wynik, miejsce. Logika zostaje w `core` i jest testowalna bez grafiki.
- Pokazuj pełne skoki kilku ważnych rywali: bezpośrednich przed graczem, lidera i trzech ostatnich w finale. Resztę skrótem: lądowanie i wynik.
- Pomijanie: spacja przeskakuje skok, przytrzymanie przewija do kolejki gracza.
- Zmiana belki przez jury z przelicznikiem. Przerwa z powodu wiatru jako krótka scena, nie częściej niż raz na konkurs.
- Zapis pucharu w połowie konkursu i powrót do niego.
- Wyniki tego samego ziarna nie zależą od tego, czy gracz pomijał skoki.

## Kryteria odbioru

- Miejsca po 1. serii i na końcu zgadzają się z niezależnym przeliczeniem dla 100 ziaren.
- Od startu konkursu do własnego skoku z pomijaniem poniżej 5 s, bez pomijania nie dłużej niż ok. 90 s.
- Zamknięcie karty w środku drugiej serii i powrót nie gubi wyniku.
- Remis, upadek gracza i brak awansu mają poprawny przebieg.

## Sprawdzenie

- `npm test`, `npm run cup` z pomijaniem i bez.
- Film: ostatnich pięć skoków finału.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/40-przebieg-konkursu`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/40.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
