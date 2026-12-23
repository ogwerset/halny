# Stan na 23.12.2026

## Co działa

- **Fizyka** (`src/core/physics.js`): stały krok 240 Hz, deterministyczna. Najazd z tarciem i oporem, wybicie z jednym optimum czasowym, siła nośna i opór zależne od kąta natarcia, niestabilny balans, podmuchy, lądowanie zależne od siły uderzenia.
- **Osiem fikcyjnych skoczni** (`src/core/hills.js`): pięć zwykłych (K65–K200) i trzy giganty (K320, K560, K1000). Na K1000 wzorcowy lot trwa ok. 40 s.
- **Wiatr** (`src/core/wind.js`): naturalny z ziarna albo z edytora (siła, podmuchy, zmienność, pięć punktów wzdłuż zeskoku, gotowe zestawy, podgląd na żywo).
- **Zawody** (`src/core/competition.js`): 24 zawodników, dwie serie, 12 w finale, puchar z pięciu konkursów. Rywale skaczą tą samą fizyką co gracz.
- **Noty** (`src/core/scoring.js`): pięciu sędziów, skrajne noty odpadają, przeliczniki za wiatr i belkę.
- **Sześć kamer**: za skoczkiem, wieża TV, oczami skoczka, z zeskoku, dron, reżyser. Powtórka ze zwolnionym tempem.
- **Sterowanie**: klawiatura, mysz, dotyk. Zapis rekordów i ustawień w `localStorage`.
- **Dźwięk** syntezowany w WebAudio.

## Architektura

```
src/core/   czysta logika bez DOM i bez Three.js, testowana w Node
src/game/   scena, skoczek, kamery, dźwięk, wejście, interfejs, pętla gry
tests/      node --test oraz raport balansu
```

Najważniejsza zasada: `src/core` nie wie nic o grafice. Oprawę w `world.js`, `jumper.js` i `themes.js` można wymienić w całości bez ruszania fizyki i testów. Render czyta tylko migawkę stanu skoku (`snapState` w `main.js`).

## Znane braki

- Grafika jest low-poly i wygląda zabawkowo. Brak tekstur, realnego śniegu, pyłu spod nart i śladów.
- Narty są sztywne, nie wyginają się w locie ani przy lądowaniu.
- Skoczek jest zbudowany z kapsuł, nie ma ludzkich proporcji ani materiału kombinezonu.
- Brak klimatu zawodów: komentarza, oprawy TV, żywych kibiców, sceny na belce.
- Lot jest liczony w płaszczyźnie pionowej. Nie ma bocznego wiatru ani przechyłu.
- Po wylądowaniu gracz nie steruje już równowagą.
- Edytor wiatru w wąskim oknie łamie wartości liczbowe do dwóch linii.
- Wyczucie sterowania stroił automat i raport balansu, a nie dłuższe granie człowieka.
- Nie zmierzono wydajności na słabszych laptopach ani działania na telefonie.
