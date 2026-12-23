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
src/game/   main.js składa moduły, flow.js prowadzi grę, reszta to world, jumper, fx, audio, ui, kamery
tests/      node --test oraz raport balansu
```

Najważniejsza zasada: `src/core` nie wie nic o grafice. Oprawę w `src/game` można wymieniać bez ruszania fizyki i testów. Obraz, dźwięk i UI czytają tylko migawkę skoku (`frameOf` w `src/core/frame.js`) i zdarzenia `jump.events`. Pełne umowy: [INTERFEJSY.md](INTERFEJSY.md).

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

## Oględziny z 23.12.2026

Gra uruchomiona na kopii repo, w chmurze, bez karty graficznej. Grał bot przez prawdziwe zdarzenia klawiatury i myszy, nie człowiek. Poprawki są rozpisane w [ROADMAP.md](ROADMAP.md).

### Sprawdzone

- **Testy i build:** 37 z 37, jeden plik 607 kB.
- **Puchar:** pięć konkursów z drugą serią, z samej klawiatury, bez błędów w konsoli.
- **K1000:** pełny lot z klawiatury (1087,5 m) i myszą (1081 m), po 39,6 s.

### Znalezione błędy

- **Złe miejsce po 1. serii:** w 39 z 40 prób tabela pokazuje 12. miejsce bez względu na wynik. Rywale skaczą drugą serię, zanim tabela się wyświetli (`finish()` w `main.js`). **Naprawione w zadaniu 01.**
- **Wyciek:** każda zmiana skoczni zostawia ok. 2 tekstury w pamięci karty. **Naprawione w zadaniu 01.**
- **Odległość za końcem skoczni:** licznik staje na 287 m na K122 i 1537 m na K1000. Przy normalnym wietrze tego nie widać.

### Upadki

Przy domyślnej asyście 0,35 na K65 i K122:

- **Brak wybicia i puszczone stery:** bezpieczne lądowanie w 100% prób na K65 i K122.
- **Dobre wybicie i puszczone stery na K122:** telemark wciśnięty 0,6 s przed ziemią to za twarde lądowanie w 56% prób, wciśnięty 0,25 s przed ziemią jest bezpieczny w 98%.
- **Lądowanie wciśnięte 0,16 s przed ziemią:** udane w 97–98%.
- **Reakcja spóźniona o 0,35 s:** ani jednego upadku.
- **Trzymanie klawisza do końca:** upadek zawsze.
- **Rywale na K122:** upadają w 5,8% skoków.

### Fizyka a prawdziwe skoki

- **Prędkość na progu:** zgodna (91 km/h na K122, 106 km/h na K200).
- **Wysokość lotu:** za duża, 7,9 m nad zeskokiem na K122.
- **Lądowanie:** za twarde, odpowiednik upadku z ok. 2 m.

Porównania i ich pewność opisuje [ZRODLA.md](ZRODLA.md).

### Koszt obrazu

- **W skoku:** ok. 95 wywołań rysowania, 67–199 tys. trójkątów.
- **W menu:** 147–272 wywołania.
- **FPS:** niezmierzony, bo wymaga prawdziwej karty graficznej.
