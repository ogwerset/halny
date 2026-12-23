# 14. Wygląd wywrotek

**Etap:** E1 Krucza Grań w docelowej jakości, fala C. **Zależy od:** 10 (Ryzyko, odjazd i feel), 13 (Ruch skoczka), 24 (Poprawki po testach Adama), 26 (Odklejka w chorym wietrze).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Wygląd wywrotek**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Realistyczne upadki, różne w zależności od błędu: koziołkowanie, wypięte narty, sunięcie po śniegu, wstawanie albo leżenie.

## Co wiadomo

- Dziś upadek to jedna sztywna poza `sprawl` i obrót całej figury.
- Przyczynę, kierunek, prędkość i zatrzymanie liczy `src/core/fall.js`. Obraz dokłada ułożenie ciała i nie może przesunąć skoczka względem `frame.x`.
- Przebieg każdej przyczyny opisuje tabela „Wywrotki” w KIERUNEK.md.

## Twoje pliki

- `src/game/jumper/tumble.js`
- `tests/tumble.test.js`
- `docs/raporty/14.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Ciało jako prosty układ punktów połączonych prętami (tułów, głowa, ramiona, nogi) z ograniczeniem stawów, kolizją z terenem i tarciem. Prowadzi je `frame.fall`, a start przejmuje dokładnie ostatnią pozę z zadania 13.
- Początek upadku nadaje przyczyna: salto przez dzioby, plecy w dół, zapadnięte kolana, siad i obrót, podcięta narta.
- Narty wypinają się przy odpowiedniej sile, lecą i suną osobno, wbijają się albo zatrzymują.
- Zakończenia: siad z ręką w górze, wstanie i otrzepanie, leżenie. Wybór zależy od siły upadku i ziarna.
- Stały krok i deterministyczny szum, żeby powtórka pokazała ten sam upadek.

## Kryteria odbioru

- Pięć przyczyn wygląda wyraźnie inaczej na planszy klatek.
- Żaden punkt ciała nie schodzi więcej niż 5 cm pod śnieg i nic nie wylatuje w powietrze bez powodu, dla 100 ziaren na przyczynę (test).
- Stawy trzymają ludzkie zakresy.
- Powtórka daje ten sam upadek co oryginał.
- Koszt poniżej 1 ms na klatkę. Bez krwi i bez komizmu.

## Sprawdzenie

- `npm test`.
- Plansza: pięć przyczyn po sześć klatek, plus film dwóch upadków z dwóch kamer.
- `npm run budget` w trakcie upadku.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/14-wyglad-wywrotek`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/14.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
