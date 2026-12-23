# 01. Podział kodu i kontrakty

**Etap:** E0 Fundament, fala po kolei. **Zależy od:** nic, to pierwsze zadanie.

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Podział kodu i kontrakty**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Rozdzielić kod na moduły z INTERFEJSY.md, żeby kilku agentów mogło pracować równolegle bez konfliktów. Obraz i zachowanie gry zostają takie same, poza dwoma naprawionymi błędami.

## Co wiadomo

- `src/game/main.js` (256 linii) robi wszystko: renderer, tryby, konkurs, powtórkę, pętlę. `world.js` (267) i `ui.js` (166) też są w jednym kawałku.
- Migawka `snapState` w `main.js` jest odpowiednikiem przyszłego `frameOf`.
- **Błąd 1:** po 1. serii tabela pokazuje złe miejsce (39 z 40 prób, zawsze 12.). `finish()` woła `advance(comp)`, więc po ostatnim skoku pierwszej serii rywale od razu skaczą drugą, a `ranking()` ustawia wyżej tych, którzy mają dwa skoki.
- **Błąd 2:** każda zmiana skoczni zostawia ok. 2 tekstury w `renderer.info.memory.textures` (19, a po pełnym obiegu skoczni 35). Podejrzana jest mapa cienia światła, której `dispose()` w świecie nie zwalnia.
- Znacznik `import.meta.env.DEV` odsłania `window.__halny`. Ma dojść wariant `?test=1`.

## Twoje pliki

- `src/core/frame.js`
- `src/core/ski.js`
- `src/core/fall.js`
- `src/core/physics.js`
- `src/core/hills.js`
- `src/core/competition.js`
- `src/game/`
- `index.html`
- `tests/frame.test.js`
- `tests/competition.test.js`
- `docs/raporty/01.md` (nowy raport z zadania)

To zadanie składa etap, więc ma szeroki zakres plików. Startuje dopiero, gdy nikt inny nie pracuje na tych plikach.

## Zrób

- Utwórz układ plików z `docs/INTERFEJSY.md`. Przenoś istniejący kod, nie pisz go od nowa. Moduły, których jeszcze nie ma (`fx/`, `ui/tv.js`, `jumper/tumble.js`), dodaj jako puste, ale podłączone.
- Dodaj `frameOf`, `mixFrames` i zdarzenia `jump.events`. Skoczek, kamery, dźwięk, UI i powtórka czytają tylko `JumpFrame`.
- Dodaj atrapę `stepSki` (same zera) i wywołaj ją w pętli 240 Hz zaraz po `step()`.
- Podziel świat na części z `world/` składane w `world/index.js`. Wysokość terenu przenieś do `ground.js`, a położenia masztów, wieży, trybun i kamer do `anchors.js`.
- Podziel UI na ekrany. Do słownika upadków w `ui/result.js` dopisz przyczynę `balance`: „Utrata równowagi po lądowaniu”.
- Dodaj paletę `evening` jako dokładną kopię `dusk` i przypisz ją Kruczej Grani, żeby zadanie 17 nie ruszało `hills.js`.
- Napraw błąd 1: tabela po 1. serii pokazuje stan po 24 skokach, a druga seria rusza dopiero po przejściu dalej. Dopisz test, który bez poprawki nie przechodzi.
- Napraw błąd 2.

## Kryteria odbioru

- `npm test` i `npm run build` przechodzą, a stare testy nie są zmienione.
- Skoki pilota na wszystkich ośmiu skoczniach mają identyczne odległości, czasy i noty jak przed zmianą. Zapisz wyniki przed startem i porównaj po.
- Miejsce po 1. serii zgadza się z sortowaniem po pierwszym skoku dla 40 ziaren.
- Po dwóch pełnych obiegach wszystkich skoczni liczba tekstur i geometrii wraca do tej samej wartości.
- Żaden plik w `src/game` nie ma więcej niż ok. 200 linii, a `src/core` nadal nie importuje niczego z `src/game`.

## Sprawdzenie

- `npm test`, `npm run build`, `npm run balance` przed i po.
- Zrzuty menu, belki, lotu i lądowania na K65, K122 i K1000 przed i po. Mają wyglądać tak samo.
- Pełny konkurs w przeglądarce z klawiatury, razem z drugą serią.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/01-podzial-kodu-i-kontrakty`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/01.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
