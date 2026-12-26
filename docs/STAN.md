# Stan na 26.12.2026, wersja 1.0

Adam odebrał wygląd i fizykę 26.12.2026. Dźwięk jest zrobiony od nowa i czeka na jego odsłuch. Dalej idą kolejno: hosting, multiplayer.

## Co działa

- **Fizyka** (`src/core/physics.js`, `aero.js`, `landing.js`): stały krok 240 Hz, deterministyczna. Osobny kąt ciała i nart, wybicie rozłożone na 0,3 s, balans w locie i na odjeździe. Pozycja ciała zmienia opór i nośność, V każdej narty reaguje na wiatr i wybicie, a kto przesadzi z pochyleniem, kładzie się głową pod narty. [Raport](raporty/30.md).
- **Upadki** (`src/core/fall.js`, `ragdoll.js`): ciało to 15 brył z masą, stawy zginają się tylko w ludzkim zakresie. Narty wypinają się od siły i zsuwają dziobem w dół stoku. Na płaskim telemark puszcza. Każda przyczyna ma wyjaśnienie po skoku. Progi ryzyka pilnują testy. Gdy ciało stanie, odpięte narty i kawałki spadają dalej, aż legną. [Raport](raporty/25.md), [zmiany](raporty/31.md).
- **Zniszczenia** (`src/core/wreck.js`, `src/game/jumper/breakage.js`, `src/game/world/night/field.js`): narty pękają do sześciu kawałków w miejscach z ziarna skoku, śnieg przyjmuje kształt ciała, a studnia albo bruzda zależy od kąta. Bandy pękają, drzewa się łamią. Wyłącza się to w menu „Zniszczenia”.
- **Lądowanie** (`src/core/landing.js`): im mocniejsze uderzenie, tym głębszy i dłuższy przysiad całym ciałem. [Raport](raporty/32.md).
- **Dwanaście fikcyjnych skoczni** (`src/core/hills.js`): dziewięć zwykłych (K55-K200) i trzy giganty (K320, K560, K1000). Zajęcza Górka, Hutniczy Garb, Yukimine i Velika Senca doszły 26.12, z zeskokiem według normy FIS. Na K1000 wzorcowy lot trwa ok. 38 s.
- **Wiatr** (`src/core/wind.js`): naturalny z ziarna albo z edytora. W konkursie zmienia się powoli od skoku do skoku. Chory wiatr ma pion do 30 m/s, wzdłuż stoku do 40 m/s i pięć kominów lub docisków. Rekordy chorego wiatru są osobno. Chory skok liczy się zręcznościowo (`WILD_TUNING`): rzuca tak samo daleko i wysoko, ale da się go ustać. Bierny i spóźniony skoczek dalej leży, a w docisku telemark puszcza i trzeba lądować na dwie nogi.
- **Zawody** (`src/core/competition.js`, `src/game/contest.js`): 24 zawodników, dwie serie, 12 w finale, puchar na skoczniach wybranych przez gracza (od dwóch do dwunastu, domyślnie pięć). Zielona linia na zeskoku i liczba na zegarze mówią, ile trzeba skoczyć, żeby prowadzić. Rywale skaczą na ekranie tą samą fizyką co gracz, da się ich pominąć. Jury zmienia belkę po za długich skokach i gdy zmieni się wiatr. W pucharze skacze się od końca klasyfikacji, lider ma żółty plastron. Puchar wraca w połowie konkursu. Plansze jak w transmisji: czołówka, lista startowa, przerwa, podium z flagami, wyniki, klasyfikacja, koniec pucharu (`src/game/ui/plansze.js`).
- **Noty** (`src/core/scoring.js`): pięciu sędziów, skrajne noty odpadają, przeliczniki za wiatr i belkę liczone procedurą FIS, osobne dla każdej skoczni (`tools/przeliczniki.mjs`).
- **Sześć kamer**, każda z własnym zapamiętanym zoomem w obie strony, głębia ostrości, a oddalona kamera nie wyjeżdża za bandy ani w las. Operator ma masę, Reżyser trzy zestawy ujęć według planu kamer FIS. Powtórka idzie ujęciami z transmisji i sama zwalnia na progu i przy lądowaniu; do tego pięć zwykłych temp, pauza i przewijanie w obie strony.
- **Sterowanie** (`src/core/hands.js`, `src/game/keys.js`, `src/core/pro.js`): przysiad na trzymanie, wybicie na puszczenie, w locie skoczka trzeba prowadzić, a puszczony po chwili leci na głowę. Proste albo trudne, klawiatura, mysz i dotyk. [Raport](raporty/28.md).
- **Fizyka normalna albo arcade** (`src/core/arcade.js`): 26 figur łączonych w kombo z mnożnikiem i podmuch pod narty. Rywale też je robią. Rekordy osobno dla każdej pary ustawień.
- **Zapis** rekordów, ustawień i zestawów wiatru w `localStorage`.
- **Dwanaście skoczni na jednym silniku obrazu** (`src/game/world/night/`), wygląd każdej to opis w `src/game/looks.js`, a okolica w `src/game/okolice.js`: nocne maszty, słońce, zachód, zorza, morze chmur. Trzy kadry wzorcowe Kruczej Grani pod `?kadr=1..3`. [Raport](raporty/29.md).
- **Znaki na zeskoku** (`src/game/world/night/jodelki.js`, `snow.js`): metry wyznaczają rzędy jodełek jak na prawdziwych skoczniach, K i HS są malowane, laser zielony.
- **Zmiana skoczni w tle** (`src/game/sceny.js`): scena powstaje po kawałku, sąsiednie skocznie czekają gotowe.
- **Kibice** reagują na skok, do tego flagi, schody i telebim z odległością (`src/game/world/night/people.js`, `crowd.js`, `flags.js`, `screen.js`). [Raport](raporty/18.md).
- **Śnieg reaguje:** pył, wyrzut przy lądowaniu, bruzdy i kurzawa przy upadku, oddech (`src/game/fx/`).
- **Jakość obrazu** pilnuje się sama albo ustawia ją gracz (`src/game/quality.js`), od Niskiej do Ultra. Na ekranach 120 Hz gra trzyma równy rytm klatek. Skoczek z daleka i do cienia ma 3-6 razy mniej trójkątów (`src/game/jumper/lod.js`), a góry rysują się tylko przed kamerą. [Raport](raporty/27.md), zmiany w [30](raporty/30.md) i [32](raporty/32.md).
- **Aplikacja na Maca** (`mac/`): projekt Xcode z grą w środku, jakość Ultra, własny zapis. Działa u Adama, nową wersję buduje GitHub Actions.
- **Skoczek:** jeden model na wszystkich skoczniach, z ciałem ze skanu CC0 dopasowanym do wymiarów ze zdjęć zawodników. Kombinezon i plastron ułożone w symulacji tkaniny, z mapami zagnieceń dla lotu, najazdu i telemarku. Ruch liczony z fizyki skoku, uginające się narty, chwyt i odepchnięcie od belki, rytuał przed startem, reakcje po skoku i czekanie na notę. 14 wzorów kasku, 10 gogli, 12 modeli nart. [Raport](raporty/12.md), [zmiany](raporty/31.md).
- **Interfejs w jednej grafice:** oprawa w duchu transmisji FIS 2001/02 na każdym ekranie, od zegarów po menu, ustawienia i edytor wiatru. Prędkość na progu, światło startowe, czołówka, lista startowa, prawdziwe flagi sędziów. Komputer i telefon.
- **Dźwięk** (`src/game/audio/`): w menu cisza, każda skocznia ma własne otoczenie, echo i kibiców, trybuny znają stawkę skoku, a mikrofon jest w kamerze. Nagrania CC0 i dźwięki policzone od zera. [Raport](raporty/33.md).

Wyniki pomiarów: [raport zbiorczy](raporty/mechanika.md).

## Architektura

```
src/core/   czysta logika bez DOM i bez Three.js, testowana w Node
src/game/   main.js składa moduły, flow.js prowadzi grę, reszta to world, jumper, fx, audio, ui, kamery
tests/      node --test oraz raport balansu
```

Najważniejsza zasada: `src/core` nie wie nic o grafice. Oprawę w `src/game` można wymieniać bez ruszania fizyki i testów. Obraz, dźwięk i UI czytają tylko migawkę skoku (`frameOf` w `src/core/frame.js`) i zdarzenia `jump.events`. Pełne umowy: [INTERFEJSY.md](INTERFEJSY.md).

## Znane braki

- **Płynność:** iPhone Adama pokazał 17-30 FPS przed ostatnimi poprawkami. Po nich pomiaru jeszcze nie ma, a na Macu nikt nie mierzył.
- **Trybuny z bliska** to płaskie obrazki.
- **Chory wiatr** o największej sile zawsze kończy się na płaskim, więc upadkiem.
- Brak spikera i muzyki, czekają na nagrania od Adama. Ludzi przy bandach Adam nie chce.
- **Okolica z boku:** w kamerze bocznej w locie widać prawie sam las. Domy powtarzają kilka brył.
- **Zmiana dnia na noc** w menu potrafi zatrzymać obraz na ok. 0,6 s, zmierzone tylko w chmurze.
- Tor lotu jest liczony w płaszczyźnie pionowej. Przechył na boki liczy tryb trudny i silny wiatr z boku z edytora.
- Wiatr w konkursie to średnia z lotu, a nie z punktów pomiarowych jak w Pucharze Świata.
- Wyczucie sterowania stroił automat i raport balansu, a nie dłuższe granie człowieka.
- **Dźwięk** jest sprawdzony na wykresach, a nie na słuch. Okrzyki „hej”, „ziii” i „uuu” są policzone, nie nagrane.
- **Na serwer idzie folder `dist`** z `npm run build`: strona, kod w `dist/kod`, zasoby w `dist/assets`, ścieżki względne. Wystarczy zwykły serwer plików. `npm run plik` składa to samo w jeden plik do podglądu pod linkiem, bo tamta strona blokuje pobieranie.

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
