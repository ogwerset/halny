# Interfejsy

Wspólne umowy między fizyką, skoczkiem, światem, kamerami, efektami, dźwiękiem i UI. Wprowadza je zadanie 01. Potem każdy agent pracuje na własnych plikach i zmienia tylko to, co jest po jego stronie umowy.

Zmiana umowy w trakcie etapu: agent nie robi jej sam. Opisuje potrzebę w raporcie z zadania, a zmianę wprowadza osoba lub agent, który scala falę, zanim ruszy następna.

## Zasady

- `src/core` nie importuje niczego z `src/game`, nie zna DOM ani Three.js i działa w Node.
- Grafika, dźwięk i UI czytają stan, nigdy go nie zmieniają. Nic z warstwy obrazu nie wpływa na odległość, noty ani upadek.
- To samo ziarno i te same wejścia dają ten sam skok.
- Jednostki: metry, sekundy, m/s, radiany. Stopnie i km/h pojawiają się dopiero w UI.
- Osie: `x` w kierunku skoku, `y` w górę, `z` w bok (plus po prawej ręce skoczka). Próg jest w `(0, 0)`.
- Losowość w scenie zawsze przez `createRng`, żeby zrzuty ekranu były powtarzalne.

## Układ plików po zadaniu 01

```
src/core/
  frame.js        migawka skoku i mieszanie dwóch migawek
  ski.js          ugięcie nart (w 01 atrapa zwracająca zera)
  fall.js         przebieg upadku (w 01 obecne zachowanie)
  physics.js      lot, rozbieg, odjazd; strojenie w tuning.js, siły w aero.js, lądowanie w landing.js
  ragdoll.js      ciało przy upadku: 15 brył z masą, ludzkie zakresy stawów, zderzenia
  pro.js arcade.js   trudne sterowanie i figury
  hands.js        ręce gracza w locie: ster (−1..1) na pochylenie dla step(), chwianie bez steru
  hill.js hills.js wind.js pilot.js scoring.js competition.js rng.js
src/game/
  main.js         start strony, złożenie modułów, pętla klatki
  contest.js      przebieg konkursu i pucharu na ekranie
  keys.js         jak klawisz zamienia się w płynny ster
  flow.js         tryby gry: menu, skok, wynik, konkurs, puchar, powtórka
  replay.js       odtwarzanie nagranych migawek
  render.js       renderer, postprocess, poziomy jakości
  assets.js       ładowanie modeli, tekstur i dźwięków
  perf.js         pomiar (zadanie 02)
  quality.js koszty.js   automat jakości i ile kosztuje każda część obrazu
  looks.js clubs.js      wygląd skoczni jako dane, barwy klubów
  cameras.js input.js store.js style.css
  jumper/   index.js  motion.js  poses.js  body.js  folds.js  tumble.js  rig.js  graphics.js  pack.js
            cloth.js (wygląd i ruch materiału)  moods.js (belka i reakcje po skoku)  wild.js (odklejki)
  world/    index.js  kit.js  ground.js  anchors.js  start-bar.js
  world/night/  sceny wszystkich skoczni, dziennych też: masts.js (światło), lit.js (materiały), shade.js (cienie na śniegu), planting.js (gdzie rosną drzewa),
            snow, inrun, arena, forest, sprites (drzewa), people (kto gdzie stoi i jak reaguje), crowd (rysuje tłum), flags, screen (telebim), sky, mountains
  kadr.js   trzy kadry wzorcowe, ?kadr=1..3
  post.js   obraz z kamery: poświata, mgła, rozmycie ruchu, krzywa, ziarno
  fx/       index.js  powder.js  flakes.js  tracks.js  points.js
  audio/    index.js
  ui/       zegary: tv.js  tv.css  wind-arrow.js  (tabelę rysuje standings.js)
            interfejs gry: index.js  dom.js  menu.js  settings.js  wind-editor.js  result.js  standings.js  hud.js  hud.css
            pismo/  Fira Sans Condensed (OFL)
public/assets/<dział>/   pliki plus ZRODLA.json z pochodzeniem i licencją
tools/                   narzędzia sprawdzania i skrypty Blendera
docs/raporty/NN.md       raport z każdego zadania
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
| `vL`, `vR` | połowa kąta V lewej i prawej narty w radianach |
| `safe` | skok ustany: skoczek minął linię upadku |
| `air`, `height`, `ttg` | czas lotu, wysokość nad zeskokiem, sekundy do kontaktu |
| `distance` | odległość |
| `landing`, `landAge` | `null`, `telemark`, `parallel` i czas od przygotowania |
| `landedT`, `impact` | czas od kontaktu i równoważna wysokość upadku w metrach |
| `load` | nacisk na narty w wielokrotnościach ciężaru |
| `wind`, `windUp` | wiatr wzdłuż stoku (plus pod narty) i w pionie (plus w górę) |
| `ski` | `{ l: { tip, tail }, r: { tip, tail } }`, ugięcie końców w metrach, plus w górę |
| `fall` | `null` albo `{ cause, dir, t, spin, speed, hit, up, z, free, points, turns }`: `points` to płaska lista `x, y, z` stawów względem `(x, y)`, `turns` to obroty tych samych brył jako kwaterniony po cztery liczby, wprost dla szkieletu modelu, `free` mówi, które narty się wypięły, `hit` to prędkość ostatniego uderzenia w śnieg i cichnie w 0,05 s, `up` i `z` to położenie środka ciała nad stokiem i w bok |
| `u` | odległość do progu na rozbiegu |
| `dip` | jak głęboko nogi ugięły się po lądowaniu, w metrach |
| `front`, `back` | ile miejsca zostało do przewrotu w przód i do zerwania na plecy |
| `held` | ile sekund trwa przysiad na rozbiegu, `null` poza nim |
| `pro`, `steer`, `side` | trudne sterowanie: czy włączone, ster na boki, przechył |
| `arcade`, `trick`, `turn`, `barrel`, `tricks`, `gusts`, `boost` | arcade: czy włączona, trwająca figura, jej obrót, liczba udanych figur, zapas podmuchów i siła trwającego 0..1 |

`fall.cause`: `tumble` (przekręcenie do przodu), `stall` (zerwanie noszenia), `unprepared` (brak przygotowania), `impact` (za mocne uderzenie), `balance` (utrata równowagi po lądowaniu lub na odjeździe), `blown` (wiatr cofnął skoczka za próg). `fall.dir`: -1 przód, 1 tył.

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
| `trick`, `tricked` | początek figury i figura dokręcona |
| `boost` | podmuch pod narty |
| `stop` | |

`fall` przychodzi przed `touchdown`, także gdy upadek zaczyna się dopiero przy kontakcie. Moduł, który inaczej reaguje na upadek, zapamiętuje go i czyści przy `release`. `tau` w `push` na rozbiegu to przewidywany czas do progu.

## Wind

```js
{ mean, gateMean?, at(t, x, h) -> m/s wzdłuż stoku, up?(t, x, h) -> m/s w górę, wild?: boolean }
```

`h` to wysokość nad zeskokiem. Brak `up` znaczy 0. `gateMean` to średnia bez chorej części, służy do wyboru belki. Naturalny wiatr i puchar nigdy nie mają `up` ani `wild`.

Chory wiatr z edytora: `wild = { on, along, up, spots: [{ at, width, power, reach }] }`, gdzie `at` to miejsce jako część drogi do HS. `WILD_TUNING` w `tuning.js` działa tylko przy `wind.wild`: mocniejszy ster, ratunek za granicą równowagi i miękkie lądowanie. Zwykły skok nigdy go nie czyta. Zakresy trzyma `WILD_LIMITS`, a `cleanWind`, `windCode` i `windFromCode` pilnują zapisu i kodów.

## Narty

`src/core/ski.js`

```js
createSki() -> stan
stepSki(ski, jump, dt)   // wołane w tej samej pętli 240 Hz zaraz po step()
```

Czyta stan skoku, nie zapisuje do niego. Parametry i jednostki są w `SKI`.

## Skoczek

```js
createJumper(assets, look) -> {
  root,                    // THREE.Group; punkt zerowy: pod stopami, w połowie między nartami, na ślizgu
  head,                    // obiekt, z którego patrzy kamera oczami skoczka
  sockets,                 // tipL tailL tipR tailR footL footR mouth: Object3D dla efektów
  setLook({ suit, trim, number, place }),   // barwy klubu, numer startowy, nazwa skoczni na plastronie
  ready,                   // Promise: model wczytany; wcześniej skoczka nie widać, ale API działa
  setHeadVisible(bool),
  setHill(hill, sick),     // stok i rozmiar skoczni dla reakcji; sick: chory wiatr, czyli wolno pokazywać odklejki
  update(dt, frame), event(ev), snap(frame), dispose()
}
```

Ruch idzie w jedną stronę: `motion.js` zamienia migawkę na pozę (kilkanaście kątów z `poses.js`, w tym `bank`: przechył całej figury razem z nartami), `body.js` stawia narty, liczy nogi od butów w górę i pilnuje środka ciężkości nad stopami, `tumble.js` przy upadku ustawia kości wprost z `fall.turns`. `folds.js` dokłada fałdy kombinezonu tam, gdzie staw się zgina. `pack.js` skleja części modelu według materiału. Klatki do obejrzenia robi `npm run ruch`, a `tests/jumper.test.js` sprawdza każdą klatkę kilku skoków.

Model `public/assets/skoczek/skoczek.glb`: skala 1 = 1 m, przód w `+x`, poza spoczynkowa stojąca. Nazwy kości bez kropek, bo Three.js je usuwa:

`hips spine chest neck head`, a dla stron `_L` i `_R`: `shoulder upperarm forearm hand thigh shin foot toe`. Każda narta ma łańcuch `ski_L_0` (tył) do `ski_L_7` (dziób), wiązanie na `ski_L_3`, tak samo `_R`. Korzeniem łańcucha jest kość 3: jedna gałąź idzie do tyłu, druga do dziobu. Narty są osobnymi węzłami `ski_L` i `ski_R`, żeby dało się je wypiąć.

Kombinezon, plastron i naszywki mają sześć kluczy kształtu: `kolano_L`, `biodro_L`, `bark_L` i to samo z `_R`. Zero to lot, jedynka to dojazd (kolano, biodro) albo telemark (bark). Pozy, w których liczone są fałdy, wypisuje z gry `tools/pozy.mjs` do `tools/blender/skoczek/pozy.json`. **Po zmianie póz w `poses.js` trzeba puścić `pozy.mjs`, `faldy.py` i `skoczek.py`**, inaczej fałdy nie będą pasować.

Skrypty w `tools/blender/skoczek/`: `czlowiek.py` ciało, `stroj.py` bryła kombinezonu, `faldy.py` układanie materiału (`--kroj` od nowej siatki, `--wygladz` samo wyrównanie), `ubranie.py` cięcie na kolory i naszywki, `normalne.py` kierunki powierzchni w fałdach.

Materiały: `suit`, `trim`, `helmet`, `visor`, `skin`, `boots`, `gloves`, `ski_top`, `ski_base`, `bib` (plastron i naszywki), `black` (czarne wykończenia, golf, paski). Części do podmiany mają stałe nazwy: `suit`, `helmet`, `goggles`, `visor`, `strap`, `label` (napis na pasku gogli), `ski_L_*`, `ski_R_*`. Kolor wierzchołków to zacienienie zagłębień. Nadruki, fakturę i barwy klubu nakłada `dress(model, { number, place, suit, trim, env })` z `jumper/graphics.js`, a `env` to `skyLight(renderer)` z `render.js`.

## Świat

```js
createWorld(hill, look, assets, quality) -> {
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

- **Światło:** `ctx.masts` to jedno źródło dla śniegu, drzew, ludzi i skoczka, z masztów albo ze słońca. Materiał sceny powstaje przez `lit(material, masts)`. Skoczek przechodzi między skoczniami w tych samych materiałach, więc `lit()` podmienia światło także w gotowym programie.
- `ctx.scene` jest po to, żeby światła i niebo mogły ustawić mgłę, tło i mapę otoczenia. Bryły część oddaje w `object`, sama ich do sceny nie dodaje.
- `world/kit.js`: `disposeTree(object)`, które zwalnia wszystko, co wisi pod obiektem.

- `world/ground.js`: `groundHeight(hill, x, z)` oraz `slopeHalfWidth(hill, x)`. Jedyne źródło wysokości terenu dla świata, kamer i efektów.
- `world/anchors.js`: `gate`, `table`, `masts[]`, `judges`, `stands[]`, `tv[]`, `coach`, `outrun`. Każdy punkt to `{ x, y, z, yaw }`, a trybuna ma jeszcze `length`. `yaw` 0 patrzy w kierunku skoku. `gate` przesuwa się razem z belką. Skoczek, lampy, trybuny i kamery biorą położenie stąd, a nie liczą go same.
- `dispose()` zwalnia geometrie, materiały, tekstury i mapy cieni świateł.

## Kamery

```js
CAMERAS[i] = { id, name, view(frame, hill, anchors, head) -> { pos, look, fov, cut?, fixed?, lag?, iris? } }
createCameraRig(aspect, zoom) -> { camera, index, current, cut, zoom, zoomBy(factor | null), select(i), snap(), kick(v), event(ev), update(dt, frame, hill, anchors, head) }
```

`view` jest czystą funkcją. `iris` to przysłona kamery (1 = zwykła jasność), czyta ją `post.js`. Zmiana `cut` oznacza cięcie bez wygładzania. Kolejność i numery 1–6 zostają, bo gracz ma je pod klawiszami. `zoom` to obiekt `{ idKamery: krotność }` z zapisu gry (`save.zoom`), a `cut` jest prawdą w klatce, w której kamera przeskoczyła.

## Efekty, dźwięk, UI

```js
createFx(ctx)   -> { object, update(dt, { frame, sockets, camera, time, rate }), event(ev), setQuality(q), dispose() }
createAudio()   -> { unlock(), toggle(), update(dt, frame, { mode, excitement, rate, camera }), event(ev), play(name) }
createUi()      -> { menu, settings, wind, pause, result, standings, replayBar, hud: { init, update(frame, ctx), hide }, tv, toast, clear }
```

`rate` to tempo obrazu: 0 w pauzie, 0,3 w zwolnionej powtórce. `ctx` w `hud.update` i `tv.update` to `{ camera, heading, paused, training }`; `heading` to kierunek patrzenia kamery, z niego `wind-arrow.js` liczy strzałkę wiatru widzianą z tej kamery. `tv` ma `jumper(entry, info)`, `update`, `result(r, { place, total, round, record }, slow)`, `skip()`, `event` i `hide`. Przy `slow` noty i miejsce wchodzą po kolei, a `skip()` pokazuje resztę od razu. `wind(save, hill, store, { back, jump })` dostaje obiekt akcji. W `ui/dom.js` są wspólne pomoce ekranów: `num`, `signed`, `esc`, `slider`, `createScreen`.

Style: `ui/tv.css` ma zegary (`#tv`, `.zegar`), `style.css` kolory i ekrany interfejsu gry (`.gra`), `ui/hud.css` nakładkę w trakcie skoku. Warstwy nie dzielą kolorów. Pomarańczowe jest zawsze jedno miejsce: to, w które trafi Enter. Klawisze rysuje `key()` z `ui/dom.js`, a pary strzałek siedzą w `<span class="para">`.

## Konkurs

`core/competition.js` trzyma zasady i wyniki, `game/contest.js` pokazuje je na ekranie. `flow.js` daje konkursowi `begin` (skok gracza) i `watch` (skok rywala, tryb `watch`). Każdy skok ma własne ziarno, więc oglądanie, pomijanie i wznowienie z zapisu dają ten sam wynik.

Puchar zapisuje `started: true`, gdy gracz ruszy z belki. Wznowienie z tą flagą liczy skok jako `{ distance: 0, total: 0, quit: true }`.

## Render i jakość

```js
createRender(canvas) -> { renderer, setStep(n), follow(camera, cut), warm(scene, camera), resize(w, h), render(scene, camera, dt), info() }
```

`setStep(n)` ustawia szczebel z `quality.js`: wygląd i limit pikseli. Wygląd `q` to `low`, `medium` albo `high`. Moduły dostają ją przez `setQuality` i same wiedzą, co obciąć.

| Budżet na klatkę | low | medium | high |
|---|---|---|---|
| Wywołania rysowania | 100 | 150 | 200 |
| Trójkąty z cieniami | 400 tys. | 900 tys. | 1,5 mln |
| Praca JS | 3 ms | 4 ms | 4 ms |
| Skala rozdzielczości | 0,75 | 1 | do 1,5 |

Podział budżetu `high`: skoczek i narty 120 tys. trójkątów razem z cieniem, las 500 tys., stadion i kibice 400 tys., teren i skocznia 300 tys., reszta 180 tys. To cele projektowe, nie pomiary. Koryguje je zadanie 23 po teście na Macu.

## Zasoby

- `loadModel(path)`, `loadTexture(path, { srgb, repeat })`, `loadSound(path)` w `assets.js`. Każdy moduł sam prosi o swoje pliki, nie ma wspólnego spisu.
- Tekstury w WebP lub KTX2, najwyżej 2048 px, a 1024 px dla rzeczy oglądanych z daleka. Modele w GLB.
- Każdy katalog w `public/assets/` ma własny `ZRODLA.json`: `[{ "plik", "autor", "zrodlo", "licencja", "data", "zmiany" }]`. Dla własnych rzeczy `"licencja": "wlasne"` i ścieżka skryptu. Zadanie 62 zbiera je do `docs/ZRODLA.md`.

## Uchwyt do testów

`window.__halny` jest dostępny w trybie deweloperskim i po dodaniu `?test=1`. Daje `jump`, `mode`, `frames`, `rig`, `renderer`, `act`, `setSeed(n)`. Narzędzia z `tools/` korzystają wyłącznie z niego i ze zdarzeń klawiatury i myszy.
