# Stan na 23.12.2026

## Co działa

- **Fizyka** (`src/core/physics.js`, `aero.js`, `landing.js`): stały krok 240 Hz, deterministyczna. Osobny kąt ciała i nart, otwieranie V, wybicie rozłożone na 0,3 s, balans w locie i na odjeździe.
- **Upadki** (`src/core/fall.js`): sześć przyczyn, każda z wyjaśnieniem po skoku. Progi ryzyka pilnują testy.
- **Osiem fikcyjnych skoczni** (`src/core/hills.js`): pięć zwykłych (K65–K200) i trzy giganty (K320, K560, K1000). Na K1000 wzorcowy lot trwa ok. 38 s.
- **Wiatr** (`src/core/wind.js`): naturalny z ziarna albo z edytora. Chory wiatr ma pion do 30 m/s, wzdłuż stoku do 40 m/s i pięć kominów lub docisków. Rekordy chorego wiatru są osobno. Chory skok liczy się zręcznościowo (`WILD_TUNING`): rzuca tak samo daleko i wysoko, ale da się go ustać. Bierny i spóźniony skoczek dalej leży, a w docisku telemark puszcza i trzeba lądować na dwie nogi.
- **Zawody** (`src/core/competition.js`, `src/game/contest.js`): 24 zawodników, dwie serie, 12 w finale, puchar z pięciu konkursów. Rywale skaczą na ekranie tą samą fizyką co gracz. Puchar wraca w połowie konkursu.
- **Noty** (`src/core/scoring.js`): pięciu sędziów, skrajne noty odpadają, przeliczniki za wiatr i belkę.
- **Sześć kamer**, każda z własnym zapamiętanym zoomem w obie strony, i powtórka ze zwolnionym tempem, także dla lotów kilkaset metrów nad skocznią.
- **Sterowanie**: klawiatura, mysz, dotyk. Zapis rekordów, ustawień i zestawów wiatru w `localStorage`.
- **Krucza Grań nocą:** osobna scena ze skanów (śnieg, beton, świerki), światło z masztów, obraz jak z kamery. Trzy kadry wzorcowe pod `?kadr=1..3`. [Raport](raporty/kadr-wzorcowy.md).
- **Skoczek:** jeden model na wszystkich skoczniach, z ciałem ze skanu CC0 i fałdami w stawach. Ruch liczony z fizyki skoku, uginające się narty, upadki tym samym modelem. [Raport](raporty/12.md).
- **Zegary i interfejs gry:** dwie osobne warstwy, na komputer i telefon. [Raport](raporty/21.md).
- **Dźwięk** syntezowany w WebAudio.

Wyniki pomiarów: [raport zbiorczy](raporty/mechanika.md).

## Architektura

```
src/core/   czysta logika bez DOM i bez Three.js, testowana w Node
src/game/   main.js składa moduły, flow.js prowadzi grę, reszta to world, jumper, fx, audio, ui, kamery
tests/      node --test oraz raport balansu
```

Najważniejsza zasada: `src/core` nie wie nic o grafice. Oprawę w `src/game` można wymieniać bez ruszania fizyki i testów. Obraz, dźwięk i UI czytają tylko migawkę skoku (`frameOf` w `src/core/frame.js`) i zdarzenia `jump.events`. Pełne umowy: [INTERFEJSY.md](INTERFEJSY.md).

## Znane braki

- **Gra się zamula** (Adam, 23.12.2026). Zawsze chodzi na najwyższej jakości, bez automatu i bez przełącznika. [Zadanie 27](zadania/27-plynnosc.md).
- **Lot przy zwykłym wietrze:** tułów o 11 stopni za wysoko wobec pomiarów, a po pierwszej sekundzie poza stoi w miejscu. [Zadanie 25](zadania/25-lot-jak-w-pomiarach.md).
- **Chory wiatr** obraca skoczka, ale nie ma własnych animacji. [Zadanie 26](zadania/26-odklejka-w-chorym-wietrze.md).
- **Pozostałe uwagi Adama są w [zadaniu 24](zadania/24-poprawki-po-testach.md):** gubiące się selektory w menu, pozycja w najeździe, śnieg i cień w paski, drzewa przed Wieżą TV, drzewa przeskakujące w najeździe, szablonowe menu i belki z wynikami, skacząca strzałka wiatru, belka startowa z jednego klocka.
- **Realizm jest tylko na Kruczej Grani.** Siedem pozostałych skoczni jest dalej low-poly.
- **Skoczek** poza pozycją w najeździe najbardziej odstaje od zdjęć w trzech miejscach: za gładki kombinezon poza stawami, za chude rękawice i jednolita skóra.
- Upadki mają dobrą mechanikę, ale prosty wygląd: figura koziołkuje i leży, bez śladów w śniegu.
- Na telefonie w pionie karta po skoku zasłania większość skoczka.
- Brak klimatu zawodów: komentarza, oprawy TV, żywych kibiców, sceny na belce.
- Lot jest liczony w płaszczyźnie pionowej. Nie ma bocznego wiatru ani przechyłu.
- Konkursu nie przerywa wiatr, jury tylko obniża belkę.
- Wyczucie sterowania stroił automat i raport balansu, a nie dłuższe granie człowieka.
- Nie zmierzono wydajności na prawdziwej karcie graficznej ani działania na prawdziwym telefonie.
- `dist/index.html` nie działa już po dwukliku, bo tekstury i model są osobnymi plikami. Do testów służy `npm run plik`: robi `out/halny.html` ze wszystkim w środku.

## Oględziny z 23.12.2026, przed zmianami

To stan wyjściowy, zostawiony do porównań. Błędy z tej listy, upadki, wysokość lotu i twarde lądowanie są już poprawione.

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

Po sklejeniu tablic, linii i masztów wszystkie osiem skoczni ma do 97 wywołań na belce i do 380 tys. trójkątów. Poniżej stan sprzed zmian:

- **W skoku:** ok. 95 wywołań rysowania, 67–199 tys. trójkątów.
- **W menu:** 147–272 wywołania.
- **FPS:** niezmierzony, bo wymaga prawdziwej karty graficznej.
