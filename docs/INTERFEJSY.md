# Interfejsy

Wspólne umowy między fizyką, skoczkiem, światem, kamerami, efektami, dźwiękiem i UI. Gdy pracuje kilku agentów, każdy ma własne pliki i nie zmienia umowy sam: opisuje potrzebę, a zmianę wprowadza ten, kto scala.

## Zasady

- `src/core` nie importuje niczego z `src/game`, nie zna DOM ani Three.js i działa w Node.
- Grafika, dźwięk i UI czytają stan, nigdy go nie zmieniają. Nic z warstwy obrazu nie wpływa na odległość, noty ani upadek.
- To samo ziarno i te same wejścia dają ten sam skok.
- Jednostki: metry, sekundy, m/s, radiany. Stopnie i km/h pojawiają się dopiero w UI.
- Osie: `x` w kierunku skoku, `y` w górę, `z` w bok (plus po prawej ręce skoczka). Próg jest w `(0, 0)`.
- Losowość w scenie zawsze przez `createRng`, żeby zrzuty ekranu były powtarzalne.

## Układ plików

```
src/core/
  frame.js        migawka skoku i mieszanie dwóch migawek
  ski.js          ugięcie nart
  fall.js         przebieg upadku
  physics.js      lot, rozbieg, odjazd; strojenie w tuning.js, siły w aero.js, lądowanie w landing.js
  ragdoll.js      ciało przy upadku: 15 brył z masą, ludzkie zakresy stawów, zderzenia, koziołkowanie, zerwany kask
  pro.js arcade.js   trudne sterowanie i figury
  wreck.js        co się psuje przy uderzeniu: lej, pękające narty, przebita banda; progi w `WRECK`, przełączniki w `RUIN`
  hands.js        ręce gracza w locie: ster (−1..1) na pochylenie dla step()
  ride.js         surowy ruch gracza (klawisze, drążek, palec) na ster: jedna droga dla gry i zapisu
  keys.js         jak klawisz zamienia się w płynny ster
  tape.js         zapis ruchów skoku i odtworzenie, uczciwe warunki, skok na żywo z kawałków
  coast.js        dojazd za gracza, gdy po lądowaniu kliknie po noty
  room.js         pokój online: zasady, kolejka, terminy, wyniki (działa na serwerze)
  ranked.js       skok na rekord wszystkich graczy: ziarno, czas, ocena (działa na serwerze)
  start.js        światło startowe: czerwone, żółte, zielone z odliczaniem
  wind.js         wiatr naturalny i z edytora, zmiana w trakcie konkursu (windDuring)
  hill.js hills.js pilot.js scoring.js competition.js rng.js
src/game/
  main.js         start strony, złożenie modułów, pętla klatki
  contest.js      przebieg konkursu i pucharu na ekranie
  flow.js         tryby gry: menu, skok, wynik, konkurs, puchar, powtórka
  sceny.js        sceny skoczni budowane w tle i kilka gotowych w zapasie
  ui/podglad.js   zdjęcie wybranej skoczni w menu, zanim stanie prawdziwa
  ui/samouczek.js, ui/wyjasnienia.js   słowa samouczka i zdania o wietrze, notach i belce
  maskotka.js     maskotka sponsora: co i kiedy zrobi po skoku (bez rysowania)
  ruch-maskotki.js   jej ruch policzony z góry: kroki, uścisk, piątka, chlust, poślizg
  okolice.js      co stoi wokół każdej skoczni (dane)
  replay.js       odtwarzanie nagranych migawek
  render.js       renderer, postprocess, poziomy jakości
  assets.js       ładowanie modeli, tekstur i dźwięków
  perf.js         pomiar płynności
  quality.js koszty.js   automat jakości i ile kosztuje każda część obrazu
  looks.js sites.js countries.js   światło i niebo skoczni, jej teren, budowle i sponsorzy band, barwy reprezentacji
  flagi.js marki.js   flagi państw (SVG i canvas), logotypy zmyślonych sponsorów (plik robi tools/marki.py)
  pismo.js        napisy w scenie: ten sam krój co w zegarach, rysowane jeszcze raz po wczytaniu
  cameras.js input.js store.js style.css
  skoki.js film.js podpisy.js   zapisane skoki, nagranie powtórki, napisy w obrazie filmu
  odjazd.js       równowaga po lądowaniu z palca i myszy, przed zapisem ruchów
  zjazd.js        jazda belki i skoczka po szynach przy zmianie belki
  duch.js plakietki.js   duch i rywale lecący obok, ich podpisy
  wyniki.js       co plansze i zegary piszą o skokach, wspólne dla konkursu i pokoju
  przymiarka.js   kamera przy skoczku w ustawieniach
  kaski.js gogle.js kombinezony.js narty.js kolory.js   strój do wyboru, jako dane
  hasla.js        hasła na bandy jako ścieżki (plik robi tools/hasla.py)
  wczytywanie.js  postęp i napisy ekranu ładowania
  jumper/   index.js  motion.js  poses.js  body.js  folds.js  tumble.js  rig.js  graphics.js  pack.js  lod.js
            cloth.js (wygląd i ruch materiału)  moods.js (belka, reakcje i czekanie na notę)
  world/    index.js  kit.js  ground.js  anchors.js  start-bar.js  scianka.js (ścianka sponsorów za belką)  streams.js (linie wiatru)
  world/night/  sceny wszystkich skoczni, dziennych też: masts.js (światło), lit.js (materiały), shade.js (cienie na śniegu), planting.js (gdzie rosną drzewa),
            snow, jodelki (metry na zeskoku), inrun, arena, forest, sprites (drzewa), people (kto gdzie stoi i jak reaguje), crowd (rysuje tłum), flags, screen (telebim), sky, mountains,
            ser (sery i napisy Serowiny), ferma (Pig Squeal Arena), budowa i plac (Budowa Dżokerek; `RUCH` w plac.js mówi, co się rusza przy dźwigach w dolinie, a `k.ruch` w inrun.js, co przy rozbiegu), maszyny (pojazdy z modeli `assets/budowa`, w shaderze z okolica.js), koparka (przeguby, siłowniki i cykl pracy, same liczby), lampy (lampy ostrzegawcze na bandach, włącza je `lampy` w sites.js), napisy (wielkie napisy i znaki sponsora), glacier (tafle lodu), glass (okna z wnętrzem), ruin (kawałki pękniętej bandy), maskotka (maskotka, chlust i dmuchany ser), ciecz (płynny ser), gejzer (po upadku), smaczki (gomółka i mysz),
            towers (rozbieg, domek, wieża sędziów), socks (rękawy wiatrowe), semaphore (światło startowe), build (wiele brył w jednym wywołaniu)
  proba/    liczby.js (czy przeglądarka liczy skok jak Node, ?test=1&liczby=1)  okno.js  tasmy.json (z tools/tasmy.mjs)
  kadr.js   trzy kadry wzorcowe, ?kadr=1..3
  post.js   obraz z kamery: poświata, mgła, rozmycie ruchu, krzywa, ziarno
  fx/       index.js  powder.js  flakes.js  tracks.js  points.js
  audio/    index.js (gra)  mix.js (pętle: co słychać w danej chwili i jak głośno)  miejsca.js (czym brzmi każda skocznia)  trybuny.js (co robią ludzie)  ucho.js (mikrofon w kamerze)
  ui/       zegary: tv.js  tv.css  wind-arrow.js  
            interfejs gry: index.js  dom.js  menu.js  puchar.js  pauza.js  settings.js  klawisze.js  opcje.js  wind-editor.js  wind-view.js  result.js  plansze.js  rivals.js  figury.js  skoki.js  hud.js  hud.css
            znak.js (napis HALNY i flagi sędziów)  toward.js (dokąd prowadzi strzałka na klawiaturze)
            plakat.css (wygląd menu, ustawień, pauzy i edytora wiatru)  skocznie/ (zdjęcia do paska w menu, robi je tools/miniatury.mjs)
            start.js  start.css (wybór trybu)  pasek.css (wygląd paska pozycji)
            ziemia.js (ile naprawdę zostało do ziemi, tylko do pokazywania)  palce.js (bez zoomu strony i lupki iOS)
            ser.css  pig.css  dzo.css (skórki sponsorów)
            pismo/  Archivo (OFL), licencja Alfa Slab One
src/online/  konkurs.js (pokój na ekranie)  polaczenie.js (WebSocket)  podglad.js (cudzy skok na żywo, duch)  naraz.js (wspólna seria)  rywal.js (przewidywanie lotu)  czuwanie.js (niegasnący ekran)  rekordy.js  ekrany.js  teksty.js (wszystkie napisy)  pokoj.css
server/      index.js (adresy /api/)  pokoj.js (Durable Object pokoju)  sedzia.js (Durable Object gracza)  rekordy.js (baza D1)
public/assets/<dział>/   pliki plus ZRODLA.json z pochodzeniem i licencją
tools/                   narzędzia sprawdzania i skrypty Blendera, spis w tools/README.md
docs/raporty/NN.md       raport z każdego etapu
```

## JumpFrame: jedyna migawka skoku

`src/core/frame.js`

```js
frameOf(jump, ski)      // -> JumpFrame, nowy zwykły obiekt, bez referencji do stanu symulacji
mixFrames(a, b, k)      // -> JumpFrame między a i b, k 0..1; przy zmianie fazy pola dyskretne z b
```

| Pole | Znaczenie |
|---|---|
| `t` | czas od startu z belki |
| `phase` | `gate`, `inrun`, `flight`, `outrun`, `crash` |
| `x`, `y`, `vx`, `vy` | położenie i prędkość; na belce prędkość 0 |
| `speed` | wartość prędkości |
| `pitch`, `spin` | obrót skoczka i prędkość obrotu |
| `slope` | nachylenie podłoża pod skoczkiem, dodatnie w dół |
| `attack`, `gamma` | kąt natarcia i kąt toru lotu |
| `lean` | pochylenie podane do `step()` od -1 (przód) do 1 (tył); w locie gracza liczy je `hold(s, ster)` z `hands.js`, rywala `pilot.js` |
| `balance` | -1 przewrót do przodu, 0 równowaga, 1 przewrót do tyłu; w locie i na odjeździe |
| `pushed`, `pushAge` | czy było wybicie i ile sekund temu |
| `takeoff` | jakość wybicia 0..1 |
| `body` | kąt między ciałem a nartami w radianach; poniżej zera tułów leży między nartami |
| `deep` | jak głęboko tułów zszedł między narty, 0..1; w zwykłym locie 0 |
| `vOpen` | ile minęło z rozkładania V, 0..1 |
| `vL`, `vR` | połowa kąta V lewej i prawej narty w radianach, każda osobno |
| `safe` | skok ustany: skoczek minął linię upadku |
| `air`, `height`, `ttg` | czas lotu, wysokość nad zeskokiem, sekundy do kontaktu |
| `distance` | odległość |
| `landing`, `landAge` | `null`, `telemark`, `parallel` i czas od przygotowania |
| `landedT`, `impact` | czas od kontaktu i równoważna wysokość upadku w metrach |
| `swerve` | o ile radianów skoczek obrócił narty w poprzek jazdy, żeby wyhamować; 0 do końca zjazdu |
| `load` | nacisk na narty w wielokrotnościach ciężaru |
| `wind`, `windUp`, `windSide` | wiatr wzdłuż stoku (plus pod narty), w pionie (plus w górę) i z boku (plus w prawo) |
| `gust`, `rise` | w locie: o ile m/s wieje teraz mocniej niż przed chwilą, wzdłuż stoku i w górę; to rzuca ciałem |
| `ski` | `{ l: { tip, tail, turn }, r: { tip, tail, turn } }`: ugięcie końców w metrach, plus w górę, i `turn`, czyli o ile radianów ta narta stoi inaczej niż `pitch` |
| `fall` | `null` albo `{ cause, dir, t, spin, speed, hit, up, z, free, points, turns }`: `points` to płaska lista `x, y, z` stawów względem `(x, y)`, `turns` to obroty tych samych brył jako kwaterniony po cztery liczby, wprost dla szkieletu modelu, `free` mówi, które narty się wypięły, `hit` to prędkość ostatniego uderzenia w śnieg i cichnie w 0,05 s, `up` i `z` to położenie środka ciała nad stokiem i w bok. Zniszczenia: `slam` to prędkość w głąb śniegu przy pierwszym zetknięciu, `torn` to samo dla stroju i gogli (0 przy wyłączonych uszkodzeniach), `broken` mówi, gdzie pękła narta (dziób i tył lewej, dziób i tył prawej), `bits` to jej oderwane kawałki według `BITS` z `wreck.js`, `breach` wyrwa w bandzie `{ side, from, to, x, v, speed, going, age }`, `tree` drzewo trafione ciałem, `limp` ciało bez napięcia mięśni, `cap` zerwany kask (położenie względem `(x, y)` i obrót, siedem liczb) albo `null` |
| `cracks` | plan pęknięć nart na ten skok, znany już na belce: `cut` (m od buta, kolejność `BITS`) i `hang` (ile s kawałek wisi na laminacie); `null`, gdy łamanie nart jest wyłączone |
| `hole` | `null` albo lej w śniegu `{ x, z, deep, across, back, ahead, time, age, vn, vt, well, warp }`; `well` 1: studnia, 0: długa bruzda; kształt liczy `bowl()` z `wreck.js`, tak samo dla fizyki i dla obrazu |
| `storm` | wiatr ponad skalę przy włączonych uszkodzeniach: drzewa się przewracają |
| `u` | odległość do progu na rozbiegu |
| `dip` | jak głęboko nogi ugięły się po lądowaniu, w metrach |
| `squat` | 0..1, ile z ratunkowego przysiadu przy lądowaniu za daleko; 0 przy zwykłym |
| `front`, `back` | ile miejsca zostało do przewrotu w przód i do zerwania na plecy |
| `held` | ile sekund trwa przysiad na rozbiegu, `null` poza nim |
| `pro`, `steer`, `side` | trudne sterowanie: czy włączone, ster na boki, przechył |
| `arcade`, `trick`, `turn`, `barrel`, `yaw`, `grab`, `tricks`, `gusts`, `boost` | arcade: czy włączona, trwająca figura, jej obrót w trzech osiach (salto, beczka, helikopter), chwyt narty, liczba udanych figur, zapas podmuchów i siła trwającego 0..1 |

`fall.cause`: `tumble` (przekręcenie do przodu), `stall` (zerwanie noszenia), `unprepared` (brak przygotowania), `impact` (za mocne uderzenie), `balance` (utrata równowagi po lądowaniu lub na odjeździe), `blown` (wiatr cofnął skoczka za próg), `early` (wybicie jeszcze na najeździe, 0 punktów). `fall.dir`: -1 przód, 1 tył.

Pola, których dany tryb nie liczy, `frameOf` wypełnia wartościami neutralnymi. Listę pól sprawdza `tests/frame.test.js`.

## JumpEvent

`jump.events` to tablica, do której `step()`, `push()` i `prepareLanding()` dopisują zdarzenia. `flow.js` opróżnia ją raz na klatkę i rozsyła do wszystkich modułów.

```js
{ type, t, x, y, ...dane }
```

| Typ | Dane |
|---|---|
| `release` | `quiet: true`, gdy skrót skoku rywala zaczyna się w locie: moduły tylko się zerują, bez dźwięku |
| `push` | `tau` |
| `takeoff` | `quality`, `speed` |
| `gust` | `wind`, `windUp`; próg opisuje `physics.js` |
| `prepare` | `landing` |
| `touchdown` | `impact`, `landing`, `distance` |
| `fall` | `cause`, `dir` |
| `load` | początek przysiadu |
| `trick`, `tricked` | początek figury i figura dokręcona; `tricked` niesie `combo` |
| `boost` | podmuch pod narty |
| `stop` | |

Poza zdarzeniami skoku `flow.js` i `contest.js` wysyłają do dźwięku `verdict`: `{ first, mine, slow }`, czyli wynik na tablicy (`first`: prowadzenie albo rekord, `slow`: miejsce pokaże się po chwili).

`fall` przychodzi przed `touchdown`, także gdy upadek zaczyna się dopiero przy kontakcie. Moduł, który inaczej reaguje na upadek, zapamiętuje go i czyści przy `release`. `tau` w `push` na rozbiegu to przewidywany czas do progu.

## Wind

```js
{ mean, gateMean?, at(t, x, h) -> m/s wzdłuż stoku, up?(t, x, h) -> m/s w górę, wild?: boolean }
```

`h` to wysokość nad zeskokiem. Brak `up` znaczy 0. `gateMean` to średnia bez chorej części, służy do wyboru belki. Naturalny wiatr i puchar nigdy nie mają `up` ani `wild`. `custom: true` ma wiatr z edytora, od niego zależą osobne rekordy i żółto-czarna etykieta.

`windDuring(hill, wind, seed, time)` dokłada powolną zmianę w ciągu zawodów: `time` to sekundy od pierwszego skoku, na początku zmiana wynosi zero. `flow.windAt(x, wysokość)` oddaje `[wzdłuż stoku, w pionie, w bok]` w danym miejscu i z niego żyją rękawy, strzałka i linie wiatru (`world/streams.js`). `world.update` dostaje też `streams` (czy gracz ma je włączone) i `rate` (tempo gry).

Chory wiatr z edytora: `wild = { on, along, up, spots: [{ at, width, power, reach }] }`, gdzie `at` to miejsce jako część drogi do HS. `WILD_TUNING` w `tuning.js` działa tylko przy `wind.wild`: mocniejszy ster, ratunek za granicą równowagi i miękkie lądowanie na stoku. Na płaskim nie ustoi nikt. Zwykły skok nigdy go nie czyta. Zakresy trzyma `WILD_LIMITS`, a `cleanWind`, `windCode` i `windFromCode` pilnują zapisu i kodów.

**Ponad limit:** `wild.mad: true` przełącza zakresy na `MAD_LIMITS` (90 m/s wzdłuż, 60 w pionie, komin 80). Kod zaczyna się wtedy od `H2_` i ma o jedną liczbę więcej. Gotowe zestawy są w `MAD_PRESETS`, a `wildWind(nazwa)` składa z nich pełny wiatr. W zapisie `setMad(save, nazwa)` odkłada zwykły wiatr do `save.calm` i oddaje go po wyłączeniu. Za taki wiatr przelicznik w `scoring.js` liczy najwyżej 5 m/s.

**Siła i osie:** gracz wybiera siłę w jednym miejscu, w edytorze: `STRENGTHS`, `strengthOf(wind)`, `readyWinds(siła)`. Osie są trzy (wzdłuż stoku, góra i dół, z boku) i nie powtarzają się w innych suwakach. `wild.side` działa także bez `mad` (kod `H3_`). `joined(wind)` skleja wiatr do obliczeń, `windPrint` i `windName` służą do porównania i podpisu. Każdy wiatr z edytora ma jedną etykietę, klasę `.wlasny`: zwykły jest żółty, mocny (`.ostry`) pomarańczowy, ultra (`.ultra`) czerwony.

**Co wolno zniszczyć:** `createJump(hill, wind, { ruin: { holes, breaks, damage } })`, domyślnie wszystko. Gracz ustawia to w `save.holes`, `save.breaks`, `save.damage`, a `flow.js` podaje dalej przez `ruinOf(save)`. Zniszczenia nie zmieniają odległości ani not, z jednym wyjątkiem: gdy ciało przebije bandę jeszcze w powietrzu, wychodzi do metra różnicy. Rywale mają zawsze wszystko włączone.

## Narty

`src/core/ski.js`

```js
createSki() -> stan
stepSki(ski, jump, dt)   // wołane w tej samej pętli 240 Hz zaraz po step()
```

Czyta stan skoku, nie zapisuje do niego. Parametry i jednostki są w `SKI`.

- **Koniec narty** to tłumiona sprężyna z masą. Śnieg nie wpuszcza jej pod siebie i oddaje `bounce` prędkości.
- **Podejście:** `skiAim(s, side)` mówi, do jakiego kąta kostka prowadzi nartę. `SKI.set` ma czasy i zapas pod tyłem, żeby tył dotknął pierwszy.
- **Upadek:** `ragdoll.js`. Długości ciała i narty są w `REST` i muszą zgadzać się ze szkieletem modelu, pilnuje tego test. `SNOW.across` to tarcie narty w poprzek od tyłu do dzioba, dlatego sama ustawia się dziobem w dół stoku. `SNOW.settle`, `roll` i `yaw` uspokajają wypiętą deskę, `PIVOT` obraca skoczka nogami w dół.

## Upadek i zniszczenia

- **Dziura:** `makeHole` dobiera kształt do kąta i prędkości, `bowl()` jest wspólny dla fizyki i obrazu. `yieldTo` w `ragdoll.js` ugina śnieg pod każdą częścią ciała osobno, `mire` hamuje ją w leju.
- **Ślad na śniegu:** `world/night/field.js` to siatka wysokości, w którą `crater.js` odciska ciało z kolejnych migawek. Po skoku w inne miejsce powtórki ślad powstaje od nowa z tego samego nagrania.
- **Pęknięcia nart:** plan na cały skok robi `cracksOf(ziarno)`, sześć kawałków w kolejności `BITS`. Kawałek wisi `hang` sekund na laminacie (`pin` w `stepBit`), potem odpada. Siatki przycięte buduje `jumper/breakage.js` już na belce; zalążek siatki musi mieć te same atrybuty co gotowa, inaczej program składa się w klatce uderzenia (pilnuje tego `tests/wreck.test.js`, a całą grę `tools/nowe.mjs`).
- **Koziołkowanie:** `catchOn` w `ragdoll.js`. Rozpędzone ciało co chwilę zahacza o śnieg i przewraca się przez to miejsce. Liczby są w `CATCH`, a obrót zawsze kosztuje więcej prędkości, niż daje.
- **Kask:** od `WRECK.helmet` m/s w śnieg albo w bandę pękają paski i `stepCap` prowadzi go osobno. Wyłącza go `damage: false`.
- **Po zatrzymaniu ciała** `stepLoose` prowadzi odpięte narty i kawałki dalej, aż spadną, a `jump.done` czeka na nie najwyżej 14 s. Bryły śniegu w `crater.js` lecą wtedy na czasie obrazu.
- **Wejście w upadek:** `tumble.js` miesza pozę lotu z ciałem i trzyma jedną stronę obrotu (`from.way`), dlatego dłoń nie przeskakuje przez ciało. Pilnuje tego `tests/przejscie.test.js`; gracz `drop` w `tools/players.mjs` robi do tego upadki.

## Arcade

`src/core/arcade.js`: `TRICKS` to lista 26 figur jako dane (obroty w trzech osiach albo poza), `trick(s, rodzaj)` zaczyna albo dokłada następną w trakcie poprzedniej (`JOIN`), `grab(s)` dokłada chwyt, `nextPose(s)` podaje kolejną pozę. Udane figury zapisują się jako tekst: `+` na początku to figura połączona, `*` na końcu chwyt. Czyta to `readTrick`, punkty i mnożnik liczy `trickList`. Nowa figura to wpis w `TRICKS`, poza w `FIGURE` (`jumper/poses.js`) i nazwa w `ui/figury.js`. Arkusz wszystkich figur: `node tools/figury.mjs`.

## Ciało w powietrzu

- **`aero(attack, body, open, prep, { deep, spread })`** oddaje opór i nośność w m². `body` to kąt ciała do nart, `deep` głębokie położenie, `spread` rozwarcie V. Stałe w `tuning.js`: `dragBody` (opór ciała stojącego do prądu), `flat` (jaką część oddaje ciało położone niżej niż wzorcowo), `bodyShut` (jaka część liczy się przy złożonym V), `liftBody` (ile nośności zabiera stojące ciało), `dragMove` (koszt ruchu ciała) i `yields` (prąd sam otwiera biodra).
- **Głębokie położenie:** `s.deep`. Zaczyna się dopiero, gdy ster przez `deepAfter` sekund ciągnie mocniej, niż trzeba do utrzymania równowagi, i trwa najwyżej `deepHold`. Nie działa na gigantach ani w arcade, a `pilot.js` z niego nie korzysta.
- **V:** `s.veeL` i `s.veeR` to sprężyny prowadzone przez `TUNING.vee`: napór powietrza, wiatr, jakość wybicia, podmuch.
- **Leżący w upadku:** `lying(body)` z `fall.js` mówi, od jakiego ułożenia zaczyna `ragdoll.js`.

## Skoczek

```js
createJumper(assets, look) -> {
  root,                    // THREE.Group; punkt zerowy: pod stopami, w połowie między nartami, na ślizgu
  head,                    // obiekt, z którego patrzy kamera oczami skoczka
  sockets,                 // tipL tailL tipR tailR footL footR mouth: Object3D dla efektów
  setLook({ suit, suitArt, trim, helmet, helmetArt, goggles, number, place, yellow, country, id }),   // barwy stroju, kraj na naszywce, id zawodnika (od niego sponsorzy i kolor nart), numer startowy, nazwa skoczni na plastronie, żółty plastron lidera
  ready,                   // Promise: model wczytany; wcześniej skoczka nie widać, ale API działa
  setHeadVisible(bool),
  setHill(hill),           // stok i rozmiar skoczni dla reakcji
  update(dt, frame), event(ev), snap(frame), dispose()
}
```

Ruch idzie w jedną stronę: `motion.js` zamienia migawkę na pozę (kilkanaście kątów z `poses.js`, w tym `bank`: przechył całej figury razem z nartami), `body.js` stawia narty, liczy nogi od butów w górę i pilnuje środka ciężkości nad stopami, `tumble.js` przy upadku ustawia kości wprost z `fall.turns`. `folds.js` dokłada fałdy kombinezonu tam, gdzie staw się zgina. `pack.js` skleja części modelu według materiału. Klatki do obejrzenia robi `npm run ruch`, a `tests/jumper.test.js` sprawdza każdą klatkę kilku skoków.

**Dłonie, które czegoś dotykają.** Poza ma klucze 0-1: `hold` (deska belki), `eyes` (ramka gogli) i `waist` (biodro) dla każdej ręki, `cap` (kask, prawa) oraz `open` (rozłożone palce). `touch()` w `body.js` prowadzi wtedy rękę od nadgarstka do miejsca z `HOLD`, `EYES`, `CAP` albo `WAIST` i samo puszcza, gdy cel jest za daleko. Wynik oddaje w `body.grasp` i `body.spread`, a `folds.js` zamienia to na klucze kształtu rękawic `chwyt_L/R` i `palce_L/R`. Gdzie jest belka względem stóp, mówi `src/core/seat.js`, wspólny dla belki i skoczka.

Model `tools/blender/wynik/skoczek.glb`: skala 1 = 1 m, przód w `+x`, poza spoczynkowa stojąca. Nazwy kości bez kropek, bo Three.js je usuwa:

`hips spine chest neck head`, a dla stron `_L` i `_R`: `shoulder upperarm forearm hand thigh shin foot toe`. Każda narta ma łańcuch `ski_L_0` (tył) do `ski_L_7` (dziób), wiązanie na `ski_L_3`, tak samo `_R`. Korzeniem łańcucha jest kość 3: jedna gałąź idzie do tyłu, druga do dziobu. Narty są osobnymi węzłami `ski_L` i `ski_R`, żeby dało się je wypiąć.

Kombinezon i plastron mają klucze kształtu `kolano`, `biodro`, `bark`, `kostka` i `reka`, każdy z `_L` i `_R`. Zero to lot, jedynka to dojazd (kolano, biodro, kostka), telemark (bark) albo ręka w górze (reka). Drobne zagniecenia są w trzech mapach `faldy-lot.webp`, `faldy-dojazd.webp` i `faldy-telemark.webp` (czerwony i zielony: kierunek powierzchni, niebieski: światło w głębi fałdy). `cloth.js` miesza je tymi samymi ilościami co klucze kształtu; miejsce na mapie to `uv` kombinezonu i `uv1` plastronu z naszywkami. Pozy, w których liczone są fałdy, wypisuje z gry `tools/pozy.mjs` do `tools/blender/skoczek/pozy.json`. **Po zmianie póz w `poses.js` trzeba puścić `pozy.mjs`, `faldy.py` i `skoczek.py`**, inaczej fałdy nie będą pasować.

Skrypty w `tools/blender/skoczek/`: `czlowiek.py` skan ciała, `cialo.py` dopasowanie do wymiarów zawodnika (`warp`), `szkielet.py` kości i wagi, `krawiec.py` krój kombinezonu i plastronu, `stroj.py` bryła kombinezonu, `pianka.py` wałki pianki w zgięciach, `faldy.py` układanie materiału (woła `wypal.py`, czyli mapy zagnieceń; `--kroj` od nowej siatki, `--siatka` samo dopasowanie do póz, `--mapy` to samo i mapy), `ubranie.py` cięcie na kolory i wykończenia, `sprzet.py` narty, buty i wiązania, `glowa.py` kask i gogle, `normalne.py` kierunki powierzchni w fałdach. `onCut` w `cloth.js` to odwrotność `warp`: zmiana jednego wymaga zmiany drugiego.

Materiały: `suit`, `helmet`, `visor`, `skin`, `boots`, `gloves`, `ski_top`, `ski_base`, `bib` (plastron i naszywki), `black` (czarne wykończenia, golf, paski). Części do podmiany mają stałe nazwy: `suit`, `helmet`, `goggles`, `visor`, `buckle`, `eyes`, `label` (napis na pasku gogli), `ski_L_*`, `ski_R_*`. Kolor wierzchołków to zacienienie zagłębień. Nadruki, fakturę i barwy klubu nakłada `dress(model, { number, place, suit, trim, env })` z `jumper/graphics.js`, a `env` to `skyLight(renderer)` z `render.js`.

**Głowa bez kasku.** Część `bare` w `skoczek.glb` to cała głowa ze skórą, uszami i oczami. `pack()` oddaje ją osobno (`bald`), a `heads()` w `jumper/index.js` pokazuje ją zamiast twarzy, gdy kask odleci. Podgląd: `tools/zblizenie.mjs --bez 1`.

**Strój ustępuje udu.** `jumper/styk.js` liczy, gdzie udo wchodzi w tułów, a `cloth.js` odsuwa tam materiał na karcie (`outfit.press(body)` w każdej klatce, po ułożeniu ciała).

**Lżejszy skoczek z daleka.** `lod.js` dokleja do każdej siatki dwie krótsze listy trójkątów na tych samych wierzchołkach: 83, 28 i 13 tys. Poziom wybiera wysokość skoczka na obrazie (`HIGH`: 640 i 280 px), cień bierze zawsze najlżejszy. Listy leżą w `tools/blender/wynik/lod.bin`. Po każdej zmianie `skoczek.glb` uruchom `node tools/lod-skoczek.mjs`, a potem `node tools/paczka.mjs`, pilnują tego testy.

**Paczka skoczka.** Gra pobiera `skoczek/skoczek.bin`: model i listy razem, 1,2 MB zamiast 4,3. `jumper/paczka.js` zaokrągla położenia (błąd do 0,03 mm) i kierunki, zapisuje różnice i ściska je zwykłym deflate. Po rozpakowaniu powstaje zwykły GLB, więc reszta kodu o paczce nie wie. Kod, który czyta `geometry.index`, ma brać zakres `userData.levels[0]`.

**Przysiad przy lądowaniu.** `bendLegs` w `core/landing.js` ugina nogi tym głębiej i dłużej, im mocniejsze uderzenie (`legsMax`, `legsGive`, `legsRise` w `tuning.js`), a `motion.js` dokłada plecy, głowę i ręce. Na dwie nogi w zwykłej fizyce `squatHold` pozwala ustać mocniejsze uderzenie w głębokim przysiadzie (`s.squat`, liczby `squat*` w `tuning.js`), a `scoring.js` odejmuje za niego noty.

**Palec w locie.** `TUNING.finger` w `hands.js` to ręka palca, bez bujania, które mają klawisze i mysz. `s.touched` w locie włącza mały stały opór `TUNING.touch`, żeby palec nie latał dalej niż klawiatura.

**Narty do wyboru.** `src/game/narty.js`: `NARTY` to lista modeli jako dane (producent z `marki.js`, barwy, skośne pola, naklejki partnerów), `drawSki(g, w, h, model, top)` rysuje ślizg albo wierzch. Gracz wybiera w Ustawieniach (`save.skis`), rywalom rozdaje `nartyRywala(n)`. Nowy model to jeden wpis.

**Kaski i gogle.** `kaski.js` ma 24 wzory kasku (`save.helmetArt`; wzór z `own` należy do sponsora i z rywali nosi go tylko zawodnik, którego ta firma sponsoruje), `kombinezony.js` 12 wzorów stroju z rysunkiem w shaderze (`save.suitArt`, nakłada je `cloth.js`, drugi kolor to `save.trim`, wzór drużyny daje `strojKraju`), `gogle.js` 19 modeli gogli (`save.goggles`, kształt szyby w `shape`), oba jako dane. Rywale dostają własne. `fitting()` w przymiarce zna kadry `'glowa'` i `'gogle'`.

## Świat

**Sceny w tle.** `createScenes({ prepare, keep, jumper })` z `sceny.js`: `want(hill)` buduje skocznię po kawałku na klatkę, `arrived` mówi, że jest gotowa, `awaited`, że gracz na nią czeka, `take(hill)` oddaje ją na ekran (brakującą kończy od razu), `spare(lista)` robi zapas, `work(ms)` to krok na klatkę: pracuje, dopóki starcza czasu. W menu gracz widzi wtedy zdjęcie skoczni (`ui/podglad.js`), więc krok może być długi. `buildWorld` i każda ciężka część są generatorami: `yield` co kilka-kilkanaście ms pracy. Canvas 2D maluje dopiero przy odczycie, dlatego porcja w `shade.js` kończy się małym `getImageData`. `render.prepare(scene, camera)` składa programy i wysyła siatki po trochu, a `jumper.twin()` podstawia na ten czas kopię skoczka. W pucharze następna skocznia (`contest.ahead`) szykuje się przy tabeli.

**Maskotka.** Skocznia z `mascot: true` w `sites.js` ma maskotkę. Wszystko liczy się z samej migawki, więc powtórka, przewijanie i pokój pokazują to samo.

- **Co zrobi:** `zamiar(frame, hill)` daje `uscisk`, `piatka`, `oblewa`, `poslizg` albo `martwi` (po upadku). `zegar(frame)` to sekundy spotkania, `STOI` to chwila, gdy skoczek staje, a `stanie(frame)` zna to miejsce wcześniej.
- **Ruch:** `ruch-maskotki.js` liczy każdy numer raz i podaje pozę na daną sekundę (`pozaMaskotki`). Liczby są w układzie skoczka: do przodu, w górę, w bok.
- **Styk ze skoczkiem:** `SPOTKANIE` czytają `moods.js` (ręce skoczka) i `cloth.js` (ser na stroju), a maskotka i ser czytają z niego prawdziwe ciało skoczka.
- **Ser:** `ciecz.js` liczy krople i ich powierzchnię. `gejzer.js` tryska po upadku z lotu (`tryska`): bryzgi biorą się z `fall.hits`, czyli z zapisanych uderzeń ciała (`ragdoll.js`, chwila, miejsce, prędkość), a chwile i siły dla dźwięku daje `burst`.
- **Kamera i nagranie:** `goscie()` i `slup()` rozszerzają kadr, a `ileDogrywa()`, `postoj()` i `dogrywka()` dopisują koniec sceny po zatrzymaniu.
- **Smaczek:** `smaczek(f, co)` w `maskotka.js` daje na skok najwyżej jeden: gomółkę, mysz albo nic.
- **Dźwięk:** `cheeseOf` w `audio/mix.js`. Podgląd: `tools/maskotka.mjs`.

**Skórka sponsora.** Pole `ui` w `sites.js` (`ser`, `pig` albo `dzo`) mówi, kto przejmuje interfejs. `ui.smak(trening, skocznia)` włącza tę klasę na `<html>`, tylko w treningu na tej skoczni, a cały wygląd jest w `ui/ser.css`, `ui/pig.css` i `ui/dzo.css`. Skórka zmienia barwy i kształt znaczników, nigdy układ, rozmiary ani sterowanie. Stany paska lądowania na telefonie (ciemny, zielony, biały) muszą zostać te same co wszędzie. Nowa skórka to plik CSS, wpis w `sites.js` i nazwa w `smak()` w `ui/dom.js`.

**Okolica.** `okolice.js` opisuje miejscowość, drogi i zabudowę każdej skoczni, `world/night/okolica.js` i `budynki.js` je stawiają. `taken(hill, x, z)` mówi drzewom, gdzie nie rosnąć, `shade.solid()` rzuca cień budynku. Kadry: `tools/miejsce.mjs`, koszt: `tools/miejsce-koszt.mjs`.


```js
yield* buildWorld(hill, look, assets, quality) -> {   // po kawałku, między częściami oddaje klatkę
  ready,                   // Promise: wszystkie pliki sceny wczytane
  wear(root),              // dopasowuje materiały skoczka do światła tej sceny
  scene, anchors, setGate(gate), setQuality(q),
  update(dt, { time, frame, camera, excitement }), event(ev), dispose()
}
```

Każda część świata ma tę samą formę i jest składana w `world/index.js`:

```js
createSnow(ctx) / createForest(ctx) / createLights(ctx) ... -> { object, update?(dt, c), event?(ev), setQuality?(q), dispose() }
ctx = { hill, look, assets, anchors, ground, rng, quality, scene }
```

- **Miejsce:** `siteOf(hill)` z `sites.js` opisuje teren, budowlę rozbiegu, domek, wieżę i bandy. Budują to `ground.js`, `towers.js` i `arena.js`. `raw: true` to skocznia usypana ze śniegu: wały zamiast band, ściana śniegu przy zeskoku, bez schodów, telebimu i podestu trenerów, a brzeg bliskiego terenu rozpływa się w dalszym, bo nie zasłania go las.
- **Linie:** `marks(hill)` z `snow.js` to miejsca znaków na zeskoku według FIS. `world.setLine(odległość albo null)` rysuje zieloną linię: w konkursie i pucharze tyle, ile daje prowadzenie, w treningu rekord. `metreStep(hill)` i `rowStep(hill)` mówią, co ile metrów stoi tablica i rząd jodełek.
- **Jodełki:** `jodelki.js` stawia rząd czubków świerka co 10 m (co 5 m poniżej K80, bo tam zeskok jest krótki), wszystkie w jednym wywołaniu. K i HS są malowane. W leju po upadku gałązki znikają.
- **Góry:** jedna siatka podzielona na 28 wycinków koła. `seenSlices()` wybiera ciągły łuk przed kamerą, reszta się nie rysuje.
- **Światło:** `ctx.masts` to jedno źródło dla śniegu, drzew, ludzi i skoczka, z masztów albo ze słońca. Materiał sceny powstaje przez `lit(material, masts, opcje)`. Opcja `attrs` deklaruje dodatkowe atrybuty siatki, a `front: true` oznacza rzecz, która znika, gdy zasłania skoczka (wspólna zmienna `FRONT`). O tym, ile metrów sprzątać, mówi ujęcie (`front`), a nie położenie kamery. `DECK` trzyma cień skoczka na torach rozbiegu. `UNDER` to cień tuż pod skoczkiem. Skoczek przechodzi między skoczniami w tych samych materiałach, więc `lit()` podmienia światło także w gotowym programie.
- `ctx.scene` jest po to, żeby światła i niebo mogły ustawić mgłę, tło i mapę otoczenia. Bryły część oddaje w `object`, sama ich do sceny nie dodaje.
- `world/kit.js`: `disposeTree(object)`, które zwalnia wszystko, co wisi pod obiektem.

- `world/ground.js`: `groundHeight(hill, x, z)` oraz `slopeHalfWidth(hill, x)`. Jedyne źródło wysokości terenu dla świata, kamer i efektów. `woodsFrom(hill, x, strona)` to odległość pierwszego pnia od osi, `CLEAR` odstęp, którego trzyma się kamera.
- `world/anchors.js`: `gate`, `table`, `masts[]`, `judges`, `stands[]`, `tv[]`, `coach`, `outrun`. Każdy punkt to `{ x, y, z, yaw }`, a trybuna ma jeszcze `length`. `yaw` 0 patrzy w kierunku skoku. `gate` przesuwa się razem z belką. Skoczek, lampy, trybuny i kamery biorą położenie stąd, a nie liczą go same.
- `dispose()` zwalnia geometrie, materiały, tekstury i mapy cieni świateł.

## Kamery

```js
CAMERAS[i] = { id, name, view(frame, hill, anchors, head, tape?, across?, take?) -> { pos, look, fov, cut?, fixed?, track?, lens?, iris?, front?, near?, bank? } }
createCameraRig(aspect, zoom) -> { camera, index, current, cut, zoom, zoomBy(factor | null), select(i), snap(), kick(v), event(ev), update(dt, frame, hill, anchors, head) }
```

`view` jest czystą funkcją. `front` to metry sprzątane sprzed kamery (zmienia się tylko na cięciu), `near` bliska płaszczyzna, `bank` kołysanie. `rig.take` wybiera jeden z trzech zestawów ujęć Reżysera, `across` stawia kamerę po drugiej stronie, `kick` przyjmuje siłę 0-1. `laneAt(hill, x, wysokość)` mówi, jak daleko w bok może stanąć kamera przed lasem, `seenBy(frame, hill)` daje kamerze ciało wygładzone po upadku. `iris` to przysłona kamery (1 = zwykła jasność), a `lens` średnica obiektywu w metrach. Z niej i z odległości do skoczka (`camera.userData.lens` i `focus`) `post.js` liczy głębię ostrości. `track` to operator, który trzyma skoczka w kadrze, nie jadąc za nim. Ujęcia wspólne dla kilku kamer są w `SHOTS`. Przy oddalaniu kamera cofa się tylko do band (`room`), resztę robi kąt obiektywu. Zmiana `cut` oznacza cięcie bez wygładzania. Kolejność i numery 1–6 zostają, bo gracz ma je pod klawiszami. `zoom` to obiekt `{ idKamery: krotność }` z zapisu gry (`save.zoom`), a `cut` jest prawdą w klatce, w której kamera przeskoczyła.

`camera.userData.shutter` mówi, jaką część klatki trwa smuga ruchu: cała w kamerze z oczu i zza pleców, 0,7 w telewizyjnych. Krótsza daje migotanie band i siatki.

## Efekty, dźwięk, UI

```js
createFx(ctx)   -> { object, update(dt, { frame, sockets, camera, time, rate }), event(ev), setQuality(q), dispose() }   // ślad i pył tylko z tych gniazd tail, foot, tip, które dotykają śniegu
createAudio()   -> { unlock(), ready, prepare(hill), toggle(), update(dt, frame, { mode, excitement, rate, view, hill, crowd, ear, goal, stake, light }), event(ev), play(name) }   // liczą mix.js, miejsca.js, trybuny.js i ucho.js (bez WebAudio, sprawdza je test), nagranie całego skoku robi tools/sluch.mjs
createEar()     -> { listen(dt, camera, frame, stands, hill) -> { near, pan, doppler, stands, up } }
createUi()      -> { menu, settings, wind, pause, result, board, hillShown, replayBar, hud: { init, update(frame, ctx), hide }, tv, toast, clear }
```

Skocznia bez wpisu w `miejsca.js` brzmi jak zwykły stadion, nowa powinna dostać własny: `echo`, `run`, `beds` (tła w pętli), `calls` (losowe głosy) i `fans`. Losowanie w trybunach i głosach wstrzykuje się przez `rng`, więc to samo ziarno daje te same reakcje. `goal` to metry na prowadzenie albo rekord, `stake` stawka skoku 0-1, `crowd` liczba kibiców 0-1.

`rate` to tempo obrazu: 0 w pauzie, ułamek w zwolnionej powtórce. Powtórka (`replay.js`) to nagrane migawki z tempami z `RATES`, pauzą i przewijaniem w obie strony; `createReplay(frames, { tv: true })` startuje w tempie transmisji, a `rig.tape = { land }` włącza w miejsce Reżysera jej ujęcia (`TAPE` w `cameras.js`). `ctx` w `hud.update` i `tv.update` to `{ camera, heading, paused, training }`; `heading` to kierunek patrzenia kamery, z niego `wind-arrow.js` liczy strzałkę wiatru widzianą z tej kamery. `tv` ma `jumper(entry, info)`, `update`, `result(r, { place, total, round, record }, slow)`, `skip()`, `event` i `hide`. Przy `slow` noty i miejsce wchodzą po kolei, a `skip()` pokazuje resztę od razu. `wind(save, hill, store, { back, jump })` dostaje obiekt akcji. W `ui/dom.js` są wspólne pomoce ekranów: `num`, `signed`, `esc`, `slider`, `createScreen`. `menu(save, hill, on)`: `on.cup(fresh)` zaczyna nowy puchar albo wraca do trwającego, `on.change()` zapisuje wybór.

Style: `ui/tv.css` ma zegary (`#tv`, `.zegar`), `style.css` kolory i ekrany gry, `ui/hud.css` nakładkę w trakcie skoku. Wszystkie biorą kolory z `:root` w `style.css`. Własny wiatr ma żółtą etykietę (`--wlasny`), mocny pomarańczową, ultra czerwoną. Menu, ustawienia, pauza i edytor wiatru mają klasę `.plakat` i własny wygląd z `ui/plakat.css`: bez granatowych pól, wybrane jest białe, a zielony (`.skacz`) jest na ekranie tylko jeden przycisk. Biała kropka to na każdym ekranie miejsce, w które trafi Enter. Wiersze listy robią `strip`, `field`, `option`, `slider` i `palette` z `ui/dom.js`; opis zaznaczonego wiersza (`data-opis`) wchodzi zawsze w to samo miejsce, `.podpis`. Wybierak na belce (`.ujecie` w `hud.js`) ma wiersze o stałych kolumnach: kamera, belka (tylko trening) i zoom; `hud.update` dostaje do niego `shot`, `name`, `zoom`, `gate` i `gates`. Klawisze rysuje `key()` z `ui/dom.js`, a pary strzałek siedzą w `<span class="para">`.

## Samouczek

`src/core/lesson.js` zna trzy skoki (`LESSONS`: `edge`, `air`, `land`) i dla każdego mówi, czym steruje gracz. `createGuide(number, jump)` oddaje ster komputera (`lean()`), a `mine` i `may(co)` mówią, kiedy ręka należy do gracza. `lessonVerdict` porównuje skok z tym samym skokiem bez błędu i oddaje powód oraz metry, a zdania składa `ui/samouczek.js`.

- **Ręki gracza nie czytaj, gdy leci komputer.** `ride.read` zostawia ślad w skoku (`led`), więc samo pytanie o ster skraca lot.
- **Samouczek nie zapisuje rekordu ani taśmy.** `save.lesson` mówi, że gracz ma go za sobą. Kto ma już rekord, nigdy go nie dostaje sam z siebie.
- **Narzędzia** (`page.mjs`) zaczynają z `lesson: true`. Samouczek włącza `save: { lesson: false }`.
- **Wyjaśnienia na planszy:** liczba z `data-co` (`noty`, `wiatr`, `belka`) po dotknięciu pokazuje jedno zdanie z `wyjasnienia.js`.

## Konkurs

`core/competition.js` trzyma zasady i wyniki, `game/contest.js` pokazuje je na ekranie. `flow.js` daje konkursowi `begin` (skok gracza) i `watch` (skok rywala, tryb `watch`). Każdy skok ma własne ziarno, więc oglądanie, pomijanie i wznowienie z zapisu dają ten sam wynik.

- **`createCompetition(hill, player, seed, { wind, arcade, cup })`:** `cup` to punkty pucharu. Ustalają kolejność od końca klasyfikacji, a lider dostaje `entry.yellow`.
- **Wiatr i belka:** `comp.day` to wiatr dnia (`null` przy wietrze z edytora), `weather(comp)` wiatr następnego skoku, `jury(comp, wynik)` przestawia belkę po trzech skokach z rzędu. Ostatnia zmiana jest w `comp.moved = { from, to, why: 'hs' | 'wind' }`.
- **Przeliczniki:** `factors(hill)` z `scoring.js` oddaje `{ head, tail, gate }`, `windPoints(head, wiatr)` punkty. Liczby skoczni są w `SHEET`. Po zmianie fizyki lotu trzeba je policzyć od nowa: `node tools/przeliczniki.mjs`, pilnuje tego test.
- **Plansze:** `ui.board(nazwa, …)` z `ui/plansze.js` rysuje czołówkę, listę startową, przerwę, podium, wyniki i klasyfikację. Gra stoi wtedy w trybie `table`. Zwycięzców konkursów pucharu trzyma `save.cup.log`.
- **Skocznie pucharu:** gracz klika je po kolei na pasku zdjęć w menu (`ui/puchar.js`), od `CUP_MIN` do wszystkich osiemnastu. Wybór jest w `save.cupHills`, a trwający puchar trzyma własną listę w `save.cup.hills`. Domyślnie to pięć z `CUP_CLASSIC`.
- **Na ekranie:** `startList()` pokazuje listę startową przed pierwszą serią, `top(entry)` czołówkę po skoku, a `news()` zmianę belki.

Puchar zapisuje `started: true`, gdy gracz ruszy z belki. Wznowienie z tą flagą liczy skok jako `{ distance: 0, total: 0, quit: true }`.

## Render i jakość

```js
createRender(canvas) -> { renderer, setStep(n), follow(camera, cut), warm(scene, camera), resize(w, h) /* działa przy najbliższym rysowaniu */, render(scene, camera, dt), info() }
```

`setStep(n)` ustawia szczebel z `quality.js`: wygląd i limit pikseli (na telefonie z listy `PHONE`). Pasek wczytywania (`wczytywanie.js`) dostaje postęp z budowy (`built`), plików (`filesNow`) i karty (`warmed`), a `statusOf` zamienia go na napis; `node tools/ladowanie.mjs` pokazuje, gdzie pasek stoi. Wygląd `q` to `low`, `medium`, `high` albo `ultra`. Ultra w przeglądarce włącza gracz, w aplikacji na Maca (`window.__APLIKACJA`) automat zaczyna od niego sam. Moduły dostają ją przez `setQuality` i same wiedzą, co obciąć.

| Budżet na klatkę | low | medium | high | ultra |
|---|---|---|---|---|
| Wywołania rysowania | 100 | 150 | 200 | 220 |
| Trójkąty z cieniami | 400 tys. | 900 tys. | 1,5 mln | 2 mln |
| Praca JS | 3 ms | 4 ms | 4 ms | 4 ms |
| Skala rozdzielczości | 0,75 | 1 | do 1,5 | do 2 |

`ultra` dokłada: cienie kontaktowe z głębi obrazu (przebiegi `AO` i `EVEN` w `post.js`), dwa razy ostrzejszy cień skoczka, grudki śniegu z bliska, tekstury śniegu ostre pod płaskim kątem i dwa razy więcej próbek rozmycia.

Na ekranach o gęstości od 1,5 obraz ma dwie próbki MSAA zamiast czterech (`DENSE` w `post.js`). `createRest` w `quality.js` po 10 s bez ruchu w menu, na planszy i w pauzie przepuszcza co drugą klatkę, a automat takich klatek nie ocenia.

**Obraz oszczędny.** Na `low` i `medium` `render.js` włącza `setLite(true)` z `lit.js`, a programy dostają `#define LITE`: dwa czytania cienia zamiast pięciu, na matowych powierzchniach światło bez odbicia, na śniegu ślady czytane tylko tam, gdzie są. `isLite()` czyta też `lod.js` (czwarty, najlżejszy poziom skoczka) i `odlew.js`. `high` i `ultra` dostają te same programy co wcześniej, co do piksela.

**Odlew** (`jumper/odlew.js`): skoczek w jednej siatce, na tych samych kościach i fałdach. `createShadeCast` rzuca za niego cień jednym wywołaniem zamiast trzynastu, na każdej jakości. Gdy pęka narta, spada kask albo kamera patrzy z oczu, `whole(false)` oddaje cień osobnym częściom. `castInstead` robi z niego całego ducha.

**Las** układa się od nowa tylko z drzew, które mieszczą się w stożku kadru z zapasem na ruch kamery (`LOOSE` w `sprites.js`).

Podział budżetu `high`: skoczek i narty 120 tys. trójkątów razem z cieniem, las 500 tys., stadion i kibice 400 tys., teren i skocznia 300 tys., reszta 180 tys. To cele projektowe, nie pomiary. Prawdziwy pomiar na Macu jeszcze czeka.

**Numer wersji.** `__WERSJA__` z `vite.config.js` to wersja z `package.json` i skrót commita. Pokazuje ją ekran startowy (`ui/start.js`). Przy wydaniu podbij też `MARKETING_VERSION` w projekcie Maca.

**Pomiar.** `perf.js` zaczyna od pustego ekranu (ile klatek w ogóle daje przeglądarka), potem robi skoki z FPS co 2 s, a na końcu zatrzymuje kadr i sprawdza każdą część obrazu w kolejności: jest, nie ma, nie ma, jest. Dzięki temu zwalniający zegar telefonu nie udaje oszczędności.

## Zasoby

- `loadJumper(path)`, `loadTexture(path, { srgb, repeat })`, `loadSound(path)`, `loadBytes(path)` w `assets.js`. Każdy moduł sam prosi o swoje pliki, nie ma wspólnego spisu.
- **Najpierw mniejsze, potem pełne.** Plik z siostrą `-maly.webp` (robi je `tools/male.py`, dziś świerki i kibice) startuje z mniejszej. `finish(now, all)` z `main.js` dociąga pełne w tle i podmienia obraz w tej samej teksturze tylko w menu, na planszy i przy cięciu na belkę, nigdy w skoku. Telefon na Niskiej i Średniej zostaje przy mniejszych. Aplikacja na Maca i gra w jednym pliku biorą od razu pełne. Pilnuje tego `node tools/waga.mjs`.
- Tekstury w WebP lub KTX2, najwyżej 2048 px, a 1024 px dla rzeczy oglądanych z daleka. Modele w GLB.
- Każdy katalog w `public/assets/` oprócz `podglady` (zdjęcia z gry) ma własny `ZRODLA.json`: `[{ "plik", "autor", "zrodlo", "licencja", "data", "zmiany" }]`. Dla własnych rzeczy `"licencja": "wlasne"` i ścieżka skryptu. Zbiorczy spis jest w `docs/ZRODLA.md`.

## Aplikacja na Maca

`mac/` to projekt Xcode z tą samą grą w `WKWebView`. Styk ma dwa miejsca, oba w `store.js`: aplikacja wstawia przed startem `window.__APLIKACJA = { zapis }`, a gra odsyła zapis przez `webkit.messageHandlers.zapis`. Nowy rodzaj pliku w `public/assets/` trzeba dopisać do `Pliki.swift` (pilnuje tego `mac.test.js`). Budowanie: [mac/README.md](../mac/README.md).

## Mysz i gładzik

`input.js` słucha zdarzeń myszy, a nie `pointer`: drugi przycisk przy wciśniętym pierwszym nie wysyła `pointerdown`. Wysyła dwie akcje, `click` (lewy) i `two` (oba, prawy albo dwuklik do 280 ms), a `flow.js` zamienia je na to, co pasuje do chwili: start, wybicie, lądowanie, podmuch, noty.

- **Drugi przycisk przychodzi po pierwszym,** więc lewy od razu zaczyna telemark, a `both` (`bothFeet` w `physics.js`) zmienia go na dwie nogi, jeśli minęło mniej niż `TUNING.bothIn`. W zapisie skoku to osobny ruch.
- **Ster nie wymaga trzymania przycisku.** Kto ruszył spacją i nie dotyka strzałek, temu ruch myszy sam oddaje ster. Strzałka zabiera go z powrotem.
- **Lądowanie** ma jeden zegar dla gry i paska: `groundIn(jump)`, który toczy lot w przód po profilu zeskoku. Granice są w `LAND`. Za wczesne kliknięcie czeka w `flow.waiting` na początek zielonego pola.
- **Pasek lądowania na telefonie** (`.lady` w `hud.js`): dwa przyciski w jednym pasku, Telemark i Dwie nogi. Wchodzi ok. 1 s przed ziemią (`SHOW` w `ui/ziemia.js`), klasa `laduj` znaczy dobrą chwilę, `pozno` już po niej.
- **Równowaga po lądowaniu** (`createRunout` w `odjazd.js`) siedzi przed zapisem ruchów i oddaje fizyce zwykły drążek, więc serwer i stare zapisy nic o niej nie wiedzą. Na telefonie znacznik stoi przy palcu, nierówności lekko nim chwieją (`SWAY`), a bez palca skoczek traci równowagę. Mysz działa po staremu, klawisze omijają ten plik.
- **Palec:** `calmTouch()` w `ui/palce.js` wyłącza zoom strony i lupkę iOS. Przytrzymanie strzałki belki pilnuje kierunku, a nie przycisku.
- **Kursor znika na czas skoku** (`capture()`, blokada wskaźnika), żeby ruch nie kończył się na krawędzi okna. Esc oddaje go i robi pauzę. Gdy przeglądarka odmówi blokady, ster działa dalej.

## Online

- **Pokój** to zwykły obiekt i czyste funkcje: `join`, `leave`, `act(room, id, wiadomość, now)`, `tick`, `wakeAt`. Każda oddaje listę wiadomości do wysłania. Durable Object tylko trzyma połączenia, zapisuje stan i budzi się na terminy z `TIMES`.
- **Skok na żywo:** gracz co 0,1 s wysyła nowe ruchy (`mv`), a u innych liczy go od nowa `followTape`. Na końcu idzie cały zapis (`end`) i tylko on daje wynik. `judged()` sprawdza warunki, początek zgodny z tym, co płynęło na żywo, i czas.
- **Serwer wysyła id powodów** (`late`, `quit`, `bad`, `slow`, `pelny`, `wersja`…), zdania są w `teksty.js`.
- **Naraz** (`room.mode: 'all'`, bez pola albo `'turns'` pokój skacze po kolei): etapy `race` i `notes` zamiast `gate`, `air`, `verdict`. `viewOf` oddaje `go`, czyli ms do wspólnego startu. Klient zna tę chwilę już z planszy (`plan` w `konkurs.js`) i bierze najwcześniejszy odczyt. Każdy ma własny termin (`limitOf`), więc jedna osoba nie trzyma reszty.
- **`createField`** (`naraz.js`) to lista rywali jednej serii. `run.to(t, dt, each)` prowadzi skok do chwili t: człowieka z ruchów i przewidywania (`rywal.js`), komputer z ziarna. `run.truth` to skok tylko z tego, co naprawdę przyszło. Obraz rysuje `ghost.race(field, hill)` w `duch.js`, a podpisy rozsuwa `plakietki.js`. Ciało (`createBody`) mają najwyżej dwaj najbliżsi (`FULL`), reszta to `createFlag`: punkt z nazwiskiem. Ilu widać, trzyma `save.others`: `all`, `near`, `none`.
- **Klient bez flagi `all`** w `hello` nie zna wspólnego startu: pusty pokój przełącza na „po kolei”, a do pokoju naraz nie wchodzi (`wersja`).
- **Start gospodarza** (`room.led`): w `race` gospodarz wysyła `launch`, a pokój ustawia start na `TIMES.three` od teraz. Bez kliknięcia belka rusza po `TIMES.arm`. Klient mówi, że to zna, flagą `led` w `hello`. Gdy w składzie jest człowiek bez niej, zostaje dawne odliczanie `TIMES.count`.
- **Zegar serwera:** `viewOf` w `race` oddaje też `clock`. Klient trzyma najmniejszą różnicę zegarów (`skew`), więc wiadomość spóźniona w sieci nie przesuwa startu.
- **`contest.call`** mówi, co widzi ten, kto siedzi na belce albo ogląda: `start`, `wait`, `count`, `late` („Skacz teraz”) albo `ok` („Gotowe”). HUD rysuje z tego `.wspolnie`.
- **„Gotowe”:** wiadomość `ok` po własnym skoku, w przerwie i na podium. `voters(room)` to ci, na których czekamy, czyli tylko obecni. Zgoda wszystkich skraca etap, a gotowość zeruje się przed następnym.
- **Spóźniony start:** w pokoju `led` ruszyć można do `TIMES.miss` po starcie. Powyżej `CATCH` gra nie rusza sama, tylko czeka na kliknięcie.
- **Rewanż:** w `done` pokój ma `next` (skocznia) i `held` (odliczanie stoi). Gospodarz wysyła `set {hill}`, `hold`, `next` albo `again` (poczekalnia). Bez jednego wybicia w konkursie (`stir`) odliczanie nie rusza, żeby zostawiona karta nie grała bez końca.
- **Widz:** kto wejdzie po starcie, jest w `people`, ale nie ma go w `entries`. Ma reakcje i tabelę, a skacze w następnym konkursie. Klient poznaje to po pustym `mine()`.
- **Wiatr pokoju:** `windSourceOf(room)`, ziarno serii i ewentualnie wiatr autora. Zegar wiatru rusza ze skoczkiem, więc każdy skacze w tym samym.
- **Rekord:** `POST /api/skok/ziarno` wydaje ziarno, `ruszyl` je zużywa i wydaje następne, `koniec` przyjmuje zapis. Ziarno stoi, dopóki gracz z niego nie ruszy, więc nie da się przebierać w wiatrach. Do tabeli wchodzi tylko skok ustany (`counts`), uczciwy i bez własnego wiatru (`ranked` w `tape.js`).
- **Tabela:** `GET /api/rekordy/skocznia/sterowanie`. W bazie jest skrót klucza gracza, a nie klucz. Jeden gracz ma jeden wiersz na skocznię i sterowanie.
- **Zgubiona odpowiedź:** `ruszyl` i `koniec` gra wysyła drugi raz po 0,7 s. Serwer poznaje powtórkę (to samo ziarno w ciągu 20 s, ten sam zapis) i oddaje tę samą odpowiedź, a czas liczy od pierwszego zgłoszenia.
- **Zerwania** (etap 3): zasady i liczby są w `room.js` (`TIMES`, `CHANCES`), a klient (`polaczenie.js`) wie tylko, jak wrócić. `room.call` liczy zielone światła jednej kolejki. Przerwa dłuższa niż `TIMES.hush` daje wynikowi `gap: true`, a taki skok nie idzie do rekordów.
- **Reakcje:** `cheer {kind}` z listy `CHEERS`, serwer pilnuje odstępu. Nowa reakcja to wpis w `CHEERS`, `teksty.js`, ikona w `ekrany.js` i dźwięk w `audio`.
- **Duch:** `ghost {of}` oddaje zapis skoku, `src/game/duch.js` rysuje go z `fromTape` albo `fromPilot`. Nie dotyka skoku gracza. Zapisy leżą w Durable Object pod osobnymi kluczami `skok:<id>` i do widoku pokoju nie wchodzą.
- **Bez bazy albo bez sieci** gra działa dalej, a rekord zostaje w przeglądarce. Bez bazy serwer oddaje `why: 'baza'`, a gra pisze, że tabela ruszy wkrótce.

## Uchwyt do testów

`window.__halny` jest dostępny w trybie deweloperskim i po dodaniu `?test=1`. Daje `jump`, `mode`, `frames`, `rig`, `renderer`, `act`, `setSeed(n)`, `flow`, `save`, `tape`. Narzędzia z `tools/` korzystają wyłącznie z niego i ze zdarzeń klawiatury i myszy.
