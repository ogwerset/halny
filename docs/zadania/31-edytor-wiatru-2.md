# 31. Edytor wiatru 2.0

**Etap:** E2 Chory wiatr i giganty, fala B. **Zależy od:** 30 (Wiatr pionowy w rdzeniu).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Edytor wiatru 2.0**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Dopracować edytor: czytelny podgląd, tryb „chory” do zabawy, własne zestawy i pełna obsługa z klawiatury, także w wąskim oknie.

## Co wiadomo

- Edytor działa na belce (V), w pauzie i w menu. Ma pięć zestawów, trzy suwaki i pięć punktów wzdłuż zeskoku.
- Zwykłe zakresy zostają: siła ±4, podmuchy do 3, punkty ±3 m/s.
- W wąskim oknie (390 px) wartości i nazwy łamią się do dwóch linii, a podgląd nie pokazuje różnic, bo strzałki są za krótkie.
- Puchar ma własną pogodę i tak zostaje.

## Twoje pliki

- `src/game/ui/wind-editor.js`
- `src/game/store.js`
- `src/game/flow.js`
- `src/game/ui/wind-editor.css`
- `tests/store.test.js`
- `docs/raporty/31.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Przełącznik „Chory wiatr” z krótkim opisem skutków. Po włączeniu dochodzą większe zakresy, pion i do pięciu kominów lub docisków przeciąganych na podglądzie i przesuwanych klawiaturą.
- Podgląd: przekrój skoczni z wektorami wiatru, kominami i torem skoku pilota dla bieżących ustawień, przeliczany z opóźnieniem ok. 200 ms. Skala dopasowana do siły wiatru.
- Zestawy zwykłe i chore, np. wystrzał z progu, walec na zeskoku, pralka. Zapis i nazwanie własnych. Udostępnianie jako krótki kod tekstowy.
- Osobne rekordy dla chorego wiatru. Zwykłe rekordy, noty i puchar są nietykalne. Na karcie wyniku i w HUD widać oznaczenie.
- Klawiatura: każdy element osiągalny strzałkami i tabulatorem, drobny i duży krok, skrót „skocz od razu”.
- Układ od 360 px szerokości bez łamania liczb.
- Stary zapis gracza wczytuje się bez utraty ustawień.

## Kryteria odbioru

- Bez dotykania myszy: wejście do edytora, włączenie chorego wiatru, dodanie komina, skok, powrót.
- Skok 400 m z chorym wiatrem nie zmienia `save.best` ani pucharu (test).
- Zrzuty przy 360, 390, 820 i 1280 px bez złamanych liczb i bez poziomego przewijania.
- Podgląd nie obniża płynności: przeliczenie toru poniżej 30 ms.

## Sprawdzenie

- `npm test`, zrzuty w czterech szerokościach.
- Film: ustawienie „wystrzału” i skok.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/31-edytor-wiatru-2`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/31.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
