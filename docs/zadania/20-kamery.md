# 20. Kamery

**Etap:** E1 Krucza Grań w docelowej jakości, fala A. **Zależy od:** 02 (Narzędzia sprawdzania), 24 (Poprawki po testach Adama).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Kamery**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Dać kadry jak w transmisji i kamerę do grania, z której widać prędkość, wysokość i własny błąd.

## Co wiadomo

- „Wieża TV” pokazuje dziś małego skoczka na pustym tle, a maszty potrafią zasłonić kadr. Drzewa przed kamerami usuwa zadanie 24, razem z testem. Kamera za skoczkiem nie pokazuje cienia, więc trudno ocenić wysokość.
- Wygładzanie i wstrząsy są w `createCameraRig`. `performance.now()` w wstrząsach psuje powtarzalność kadrów.
- Opis każdej kamery: KIERUNEK.md. Punkty kamer TV: `anchors.tv`.

## Twoje pliki

- `src/game/cameras.js`
- `tests/cameras.test.js`
- `docs/raporty/20.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Sześć kamer pod tymi samymi klawiszami, z nowymi kadrami. Kamera za skoczkiem ma być najlepsza do grania: cień i miejsce lądowania zawsze widoczne.
- Wieża TV: wielkość skoczka 25–40% wysokości kadru, spóźniony operator z lekkim drżeniem, kilka stanowisk na gigantach.
- Oczami skoczka: dzioby nart w kadrze, ruch głowy, lekkie drżenie na rozbiegu.
- Reżyser: lista ujęć z warunkami i minimalnym czasem trwania. Osobna, dłuższa lista dla powtórek.
- Upadek: kamera zostaje przy skoczku, nie kręci się razem z ciałem i nie wchodzi pod śnieg.
- Reakcja na wybicie, podmuch i uderzenie przez `event(ev)`. Szum z czasu sceny, nie z zegara. Uszanuj `prefers-reduced-motion`: bez wstrząsów.

## Kryteria odbioru

- Test: skoczek jest w środkowych 70% kadru przez cały wzorcowy skok, w każdej kamerze i na każdej skoczni.
- Test: reżyser nie tnie w ostatniej 1,2 s przed progiem ani w ostatniej sekundzie przed lądowaniem.
- Test: kamera nigdy nie schodzi poniżej 0,4 m nad teren.
- Test: wielkość skoczka z wieży w zadanym zakresie przez co najmniej 80% lotu.

## Sprawdzenie

- `npm test`, plansza sześciu kamer w pięciu fazach na K65, K122 i K1000.
- Film całego skoku z reżysera.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/20-kamery`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/20.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
