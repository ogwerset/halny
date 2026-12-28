# Stan na 28.12.2026, wersja 1.13.0

Gra stoi na [halny.smakuwa.com](https://halny.smakuwa.com) i jest tą samą wersją co `main`. Fizyka ma numer 3 (`PHYSICS` w `src/core/tuning.js`).

- **Odebrane przez Adama:** wygląd i fizyka dla jednego gracza, 26.12.2026.
- **Tryb online:** etapy 1-5 z [planu](PLAN-ONLINE.md#stan-na-28122026) są zrobione. Następne są konta.
- **Czeka na Adama:** decyzja o mocniejszym wybiciu i masie w locie, odsłuch dźwięku, pomiar płynności na telefonie i Macu. Pełna lista i prompt na następną rozmowę: [NASTEPNA-ROZMOWA.md](NASTEPNA-ROZMOWA.md).

## Co działa

- **Fizyka** (`src/core/physics.js`, `aero.js`, `landing.js`): stały krok 240 Hz, deterministyczna. Osobny kąt ciała i nart, wybicie rozłożone na 0,3 s, zepsuty próg skraca skok w obie strony, a podmuch pod narty najmocniej niesie na dole ([raport](raporty/42.md)), balans w locie i na odjeździe. Pozycja ciała zmienia opór i nośność, V każdej narty reaguje na wiatr i wybicie, a kto przesadzi z pochyleniem, kładzie się głową pod narty. [Raport](raporty/30.md).
- **Upadki** (`src/core/fall.js`, `ragdoll.js`): ciało to 15 brył z masą, stawy zginają się tylko w ludzkim zakresie. Narty wypinają się od siły i zsuwają dziobem w dół stoku. Na płaskim telemark puszcza. Rozpędzone ciało koziołkuje, a przy najmocniejszych uderzeniach spada kask. Każda przyczyna ma wyjaśnienie po skoku. Progi ryzyka pilnują testy. Gdy ciało stanie, odpięte narty i kawałki spadają dalej, aż legną. [Raport](raporty/25.md), [zmiany](raporty/31.md).
- **Zniszczenia** (`src/core/wreck.js`, `src/game/jumper/breakage.js`, `src/game/world/night/field.js`): narty pękają do sześciu kawałków w miejscach z ziarna skoku, śnieg przyjmuje kształt ciała, a studnia albo bruzda zależy od kąta. Bandy pękają, drzewa się łamią. Wyłącza to jeden przełącznik w ustawieniach albo w pauzie.
- **Lądowanie** (`src/core/landing.js`): im mocniejsze uderzenie, tym głębszy i dłuższy przysiad całym ciałem. Za daleko na dwie nogi da się ustać w przysiadzie prawie na nartach, za niższe noty. [Raport](raporty/32.md), [zmiana](raporty/36.md).
- **Osiemnaście fikcyjnych skoczni** (`src/core/hills.js`): piętnaście zwykłych (K50-K240) i trzy giganty (K320, K560, K1000). Zajęcza Górka, Hutniczy Garb, Yukimine i Velika Senca doszły 26.12, z zeskokiem według normy FIS, a po nich Hala Serowina (K140) sponsora z gry. Od 27.12 są też Stormvidda (K200, profil z certyfikatu Vikersund), Frostafell (K240, cała ze śniegu) i Mossbury (K50): [raport 43](raporty/43.md). Od 28.12 dwie kolejne skocznie sponsorów: Pig Squeal Arena (K104) i Budowa Dżokerek (K160). Na K1000 wzorcowy lot trwa ok. 38 s.
- **Wiatr** (`src/core/wind.js`): naturalny z ziarna albo z edytora. W konkursie zmienia się powoli od skoku do skoku. Chory wiatr ma pion do 30 m/s, wzdłuż stoku do 40 m/s i pięć kominów lub docisków. Rekordy chorego wiatru są osobno. Chory skok liczy się zręcznościowo (`WILD_TUNING`): rzuca tak samo daleko i wysoko, ale da się go ustać. Bierny i spóźniony skoczek dalej leży, a w docisku telemark puszcza i trzeba lądować na dwie nogi.
- **Zawody** (`src/core/competition.js`, `src/game/contest.js`): 50 zawodników, dwie serie, 30 w finale, puchar na skoczniach wybranych przez gracza (od dwóch do osiemnastu, domyślnie pięć). Zielona linia na zeskoku i liczba na zegarze mówią, ile trzeba skoczyć, żeby prowadzić. Rywale skaczą na ekranie tą samą fizyką co gracz, da się ich pominąć. Jury zmienia belkę po za długich skokach i gdy zmieni się wiatr. W pucharze skacze się od końca klasyfikacji, lider ma żółty plastron. Puchar wraca w połowie konkursu. Plansze jak w transmisji: czołówka, lista startowa, przerwa, podium, wyniki, klasyfikacja, koniec pucharu (`src/game/ui/plansze.js`).
- **Noty** (`src/core/scoring.js`): pięciu sędziów, skrajne noty odpadają, przeliczniki za wiatr i belkę liczone procedurą FIS, osobne dla każdej skoczni (`tools/przeliczniki.mjs`).
- **Sześć kamer**, każda z własnym zapamiętanym zoomem w obie strony, do wyboru na belce razem z numerem belki, głębia ostrości, a oddalona kamera nie wyjeżdża za bandy ani w las. Operator ma masę, Reżyser trzy zestawy ujęć według planu kamer FIS. Powtórka idzie ujęciami z transmisji i sama zwalnia na progu i przy lądowaniu; do tego pięć zwykłych temp, pauza i przewijanie w obie strony.
- **Start** (`src/game/ui/start.js`): wybór trybu, „Jeden gracz” albo „Multiplayer”, też klawiszami. Same duże napisy na obrazie skoczni.
- **Multiplayer** (`src/core/room.js`, `src/online/`, `server/`): pokój z kodu albo linku na 2-8 osób, dwie serie, cudze skoki na żywo, wynik liczony na serwerze. Wolne miejsca zajmuje komputer, wiatr wybiera automat albo autor pokoju. [Raport](raporty/37.md). Od 1.8.0 wszyscy skaczą naraz, obok siebie, a konkurs trwa 73 s niezależnie od liczby osób; po podium następny rusza sam ([raport 51](raporty/51.md)). Od 1.9.0 belkę puszcza gospodarz, „Gotowe” skraca czekanie, a kto przegapi start, ma 15 s na „Skacz teraz” ([raport 52](raporty/52.md)). Skakanie po kolei jest do wyboru w warunkach pokoju. Od 1.6.0 pokój znosi zerwania, w swojej kolejce można skakać z duchem, a oglądający mają trzy reakcje: [raport 44](raporty/44.md). Kto wejdzie po starcie, ogląda i skacze w następnym konkursie: [raport 48](raporty/48.md).
- **Rekordy wszystkich graczy** (`src/core/ranked.js`, `server/rekordy.js`): tabela każdej skoczni w menu i w pokoju, osobno dla prostego i trudnego sterowania. Trening w zwykłych ustawieniach skacze w uczciwych warunkach na ziarnie z serwera. Działają od 1.7.1.
- **Menu** (`src/game/ui/menu.js`, `puchar.js`, `plakat.css`): skocznia na całym ekranie, zakładki Trening, Konkurs i Puchar, pasek zdjęć osiemnastu skoczni i jeden zielony przycisk, który rusza. W tym samym stylu ustawienia, pauza i edytor wiatru. [Raport](raporty/35.md).
- **Samouczek** (`src/core/lesson.js`, `src/game/ui/samouczek.js`): trzy skoki przy pierwszym wejściu, do pominięcia i do powtórzenia z ustawień. Na planszy wyniku dotknięte noty, wiatr i belka tłumaczą się jednym zdaniem. [Raport](raporty/49.md).
- **Zapis skoku** (`src/core/tape.js`, `ride.js`): ruchy gracza, z których Node i przeglądarka liczą ten sam skok. **Uczciwe warunki** działają według zegara, nie klatek. Idą na nich pokój i trening na rekord.
- **Moje skoki i film** (`src/game/skoki.js`, `film.js`, `podpisy.js`): zapisany skok to same ruchy i odtwarza się co do metra. Film nagrywa przeglądarka z powtórki, z podpisami w obrazie. Sprawdzony w Chromium.
- **Sterowanie** (`src/core/hands.js`, `src/core/keys.js`, `src/core/pro.js`): przysiad na trzymanie, wybicie na puszczenie, w locie skoczka trzeba prowadzić, a puszczony po chwili leci na głowę. Proste albo trudne, klawiatura, mysz i dotyk. Mysz i gładzik jak w DSJ: oba przyciski wybijają, ruch pochyla bez trzymania. Palec wskazuje miejsce na pasku pozycji i znacznik przy nim stoi. Po lądowaniu palec i mysz tak samo prowadzą znacznik równowagi (`src/game/odjazd.js`), aż do linii upadku. Na telefonie znacznik sam nie wraca do środka, a ląduje się jednym paskiem z dwóch przycisków, szarym, zielonym i znowu szarym ([raport 55](raporty/55.md)). „Podpowiedzi tekstowe” i „Wskazówki wybicia i lądowania” mają osobne przełączniki ([raport 53](raporty/53.md)). [Raport](raporty/28.md), [palec](raporty/36.md).
- **Fizyka normalna albo arcade** (`src/core/arcade.js`): 26 figur łączonych w kombo z mnożnikiem i podmuch pod narty. Rywale też je robią. Rekordy osobno dla każdej pary ustawień.
- **Zapis** rekordów, ustawień i zestawów wiatru w `localStorage`.
- **Osiemnaście skoczni na jednym silniku obrazu** (`src/game/world/night/`), wygląd każdej to opis w `src/game/looks.js`, a okolica w `src/game/okolice.js`: nocne maszty, słońce, zachód, zorza, morze chmur. Trzy kadry wzorcowe Kruczej Grani pod `?kadr=1..3`. [Raport](raporty/29.md).
- **Hala Serowina** (`src/game/maskotka.js`, `world/night/ser.js`, `maskotka.js`): serownia, stragany, domy z sera i dmuchany ser. Maskotka ma cztery finały (uścisk, piątka, oblanie serem, poślizg), a po upadku z lotu tryska serowy gejzer. Ser liczy się jako gęsta ciecz, a gejzery biorą się z uderzeń ciała. W treningu cały interfejs jest z sera. [Raport](raporty/38.md), zmiany w [39](raporty/39.md) i [40](raporty/40.md).
- **Budowa Dżokerek** (K160, `world/night/budowa.js`, `plac.js`, `maszyny.js`): rozbieg na rusztowaniu z windą, żuraw ze znakiem, który buja się na wietrze, na bandach lampy ostrzegawcze (`lampy.js`), na wybiegu brama z dwóch koparek, w dolinie plac budowy z pracującymi maszynami (prawdziwe modele, `tools/maszyny.mjs`). Barwy firmy to pomarańcz i czerń, także w interfejsie w treningu (`ui/dzo.css`). [Raport](raporty/56.md), zmiany w [57](raporty/57.md).
- **Pig Squeal Arena** (K104, `world/night/ferma.js`, `ui/pig.css`): rozbieg na rzędzie silosów, w dolinie chlewnie, wytwórnia pasz i wybieg ze świniami. W treningu interfejs ma barwy firmy; który sponsor przejmuje interfejs, mówi pole `ui` w `sites.js`. [Raport](raporty/54.md).
- **Znaki na zeskoku** (`src/game/world/night/jodelki.js`, `snow.js`): metry wyznaczają rzędy jodełek jak na prawdziwych skoczniach, K i HS są malowane, laser zielony.
- **Zmiana skoczni w tle** (`src/game/sceny.js`): scena powstaje po kawałku, sąsiednie skocznie czekają gotowe. W menu od razu staje zdjęcie wybranej skoczni ([raport 50](raporty/50.md)).
- **Kibice** reagują na skok, do tego flagi, schody i telebim z odległością (`src/game/world/night/people.js`, `crowd.js`, `flags.js`, `screen.js`). [Raport](raporty/18.md).
- **Śnieg reaguje:** pył, wyrzut przy lądowaniu, bruzdy i kurzawa przy upadku, oddech (`src/game/fx/`).
- **Jakość obrazu** pilnuje się sama albo ustawia ją gracz (`src/game/quality.js`), od Niskiej do Ultra. Na ekranach 120 Hz gra trzyma równy rytm klatek. Skoczek z daleka i do cienia ma 3-6 razy mniej trójkątów (`src/game/jumper/lod.js`), a góry rysują się tylko przed kamerą. [Raport](raporty/27.md), zmiany w [30](raporty/30.md), [32](raporty/32.md) i [41](raporty/41.md).
- **Aplikacja na Maca** (`mac/`): projekt Xcode z grą w środku, jakość Ultra, własny zapis. Działa u Adama, nową wersję buduje GitHub Actions. Ostatni gotowy plik to 1.11.1: przy 1.12.0 GitHub nie przydzielił maszyny.
- **Skoczek:** jeden model na wszystkich skoczniach, z ciałem ze skanu CC0 dopasowanym do wymiarów ze zdjęć zawodników. Kombinezon i plastron ułożone w symulacji tkaniny, z mapami zagnieceń dla lotu, najazdu i telemarku. Ruch liczony z fizyki skoku, uginające się narty, chwyt i odepchnięcie od belki, rytuał przed startem, reakcje po skoku i czekanie na notę. 24 wzory kasku, 12 wzorów kombinezonu, 19 gogli, 12 modeli nart. Strój ustępuje udu, a po spadnięciu kasku widać całą głowę. [Raport](raporty/12.md), zmiany w [31](raporty/31.md) i [40](raporty/40.md).
- **Oprawa transmisji** w duchu FIS 2001/02 na zegarach, planszach konkursu i karcie wyniku. Prędkość na progu, światło startowe, czołówka, lista startowa, prawdziwe flagi sędziów. Komputer i telefon.
- **Dźwięk** (`src/game/audio/`): w menu cisza, każda skocznia ma własne otoczenie, echo i kibiców, trybuny znają stawkę skoku, a mikrofon jest w kamerze. Nagrania CC0 i dźwięki policzone od zera. [Raport](raporty/33.md).

Wyniki pomiarów: [raport zbiorczy](raporty/mechanika.md).

## Architektura

```
src/core/   czysta logika bez DOM i bez Three.js, testowana w Node
src/game/   main.js składa moduły, flow.js prowadzi grę, reszta to world, jumper, fx, audio, ui, kamery
src/online/ pokój i rekordy po stronie gry
server/     Cloudflare Worker: pokoje (Durable Objects) i rekordy (baza D1), liczy skoki na src/core
mac/        aplikacja na Maca z tą samą grą
tests/      node --test oraz raport balansu
```

Najważniejsza zasada: `src/core` nie wie nic o grafice. Oprawę w `src/game` można wymieniać bez ruszania fizyki i testów. Obraz, dźwięk i UI czytają tylko migawkę skoku (`frameOf` w `src/core/frame.js`) i zdarzenia `jump.events`. Pełne umowy: [INTERFEJSY.md](INTERFEJSY.md).

## Hosting

- **Adres:** `halny.smakuwa.com`, jeden program Cloudflare `halny` z `wrangler.jsonc`: pliki z `dist` i serwer z `server/`. Każda zmiana na `main` sama się wydaje, inne gałęzie nie mają podglądu. Plan darmowy, strona ukryta przed wyszukiwarkami (`noindex`).
- **Dane:** pokoje i baza `halny-rekordy` stoją w obszarze UE.
- **Co działa na żywo:** `/api/stan` oddaje numer fizyki, a ekran startowy numer wersji i skrót commita.
- **iPhone Adama** (Safari 26.5, 26.12.2026) policzył 15 z 15 skoków tak samo jak Node, 38 ms na skok. To było przed fizyką numer 3.
- **Sam `dist`** z `npm run build` działa na zwykłym serwerze plików, ścieżki są względne, ale wtedy bez pokoi i rekordów. `npm run plik` składa grę w jeden plik do podglądu pod linkiem, bo tamta strona blokuje pobieranie.

## Znane braki

- **Wybicie** ma według Adama za mało mocy, a w locie brakuje **masy**, którą można korygować. Obie rzeczy wymagają nowego numeru fizyki i jego decyzji ([pomiary](raporty/55.md#masa-w-locie-próba-bez-zmiany-fizyki-wycofana)).
- **Płynność:** iPhone Adama pokazał 17-30 FPS przed ostatnimi poprawkami. Po nich pomiaru jeszcze nie ma, a na Macu nikt nie mierzył.
- **Trybuny z bliska** to płaskie obrazki.
- **Chory wiatr** o największej sile zawsze kończy się na płaskim, więc upadkiem.
- Brak spikera i muzyki, czekają na nagrania od Adama. Ludzi przy bandach Adam nie chce.
- **Okolica z boku:** w kamerze bocznej w locie widać prawie sam las. Domy powtarzają kilka brył.
- **Zmiana dnia na noc** w menu potrafi zatrzymać obraz na ok. 0,6 s, zmierzone tylko w chmurze.
- Tor lotu jest liczony w płaszczyźnie pionowej. Przechył na boki liczy tryb trudny i silny wiatr z boku z edytora.
- Wiatr w konkursie to średnia z lotu, a nie z punktów pomiarowych jak w Pucharze Świata.
- **Luka w pokoju po kolei:** kto straci sieć dokładnie w chwili ruszenia z belki, może skoczyć, odświeżyć stronę i skoczyć jeszcze raz w tym samym wietrze ([raport 44](raporty/44.md)).
- **Kopii bazy i monitoringu** jeszcze nie ma, są w planie na etap 7.
- **Rejestry znaków towarowych** nie były sprawdzane dla zmyślonych sponsorów ani dla nazwy HALNY.
- Wyczucie sterowania stroił automat i raport balansu, a nie dłuższe granie człowieka.
- **Dźwięk** jest sprawdzony na wykresach, a nie na słuch. Okrzyki „hej”, „ziii” i „uuu” są policzone, nie nagrane.
