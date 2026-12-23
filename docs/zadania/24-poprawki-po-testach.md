# 24. Poprawki po testach Adama

**Etap:** E1 Krucza Grań w docelowej jakości, fala B. **Zależy od:** 12, 13, 15, 16, 17, 21, 27 (Płynność na Macu).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Poprawki po testach Adama**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Naprawić osiem rzeczy, które Adam wytknął po graniu 23.12.2026, zanim dojdą wywrotki i ślady w śniegu.

## Co wiadomo

Uwagi Adama są w cudzysłowie. Przy każdej jest to, co widać w grze i w kodzie. „Podejrzenie” znaczy: nie sprawdzone.

1. **Pozycja w najeździe:** „dziwna i nienaturalna pozycja, szczególnie gyatt w najeździe i ramiona”.
   - Pośladki odstają jako osobna kula, a plecy wchodzą w nie załamaniem. Na zdjęciach plecy są jednym łukiem, który przechodzi w udo.
   - Ręce są proste jak kije, odsunięte na boki, z rozcapierzonymi palcami. Na zdjęciach łokcie są lekko ugięte, a dłonie leżą blisko bioder, luźne.
   - Miejsce: poza `dojazd` w `poses.js`, ale sama poza może nie wystarczyć, bo ciało pod kombinezonem jest tam obcisłe.
2. **Śnieg:** „tekstury śniegu są brzydkie i źle działają, nierealistycznie”.
   - Zeskok wygląda jak szczotkowana blacha: długie proste smugi zbiegające się w dali, bez ziarna i bez grudek.
   - Cień skoczka na odjeździe rozpada się na równe paski, jak grzebień. Podejrzenie: sztruks z `ridge()` w `snow.js` psuje światło albo czytanie cienia.
   - Rozbieg w jednych kamerach jest różowobeżowy jak beton, a z Wieży TV przepalony do gładkiej bieli.
3. **Drzewa zasłaniają widok:** „w niektórych kamerach”.
   - Wieża TV od połowy lotu do odjazdu: w kadrze jest prawie sama czarna gałąź.
   - Przyczyna: w `forest.js` przecinka dla kamery jest przy 0,55 długości zeskoku, a kamery w `anchors.js` stoją przy 0,7 i 1,35.
4. **Drzewa w najeździe:** „dziwnie się glitchują podczas najazdu”.
   - Każde drzewo to płaski obraz z ośmiu stron. Gdy kamera je mija, obraz przeskakuje na następny bez przejścia (`col` w `sprites.js`).
   - Zmierzone w najeździe, drzewa do 90 m w kadrze: 66 przeskoków na sekundę zza skoczka, 88 oczami skoczka, 72 u reżysera.
5. **Menu i belki z wynikami:** „wyglądają zbyt AI-slopowo”.
   - Najbardziej szablonowe: ten sam ścięty klocek na każdym przycisku, grafit z jednym pomarańczowym akcentem, gładkie wypełnienia bez faktury, logo jako napis w prostokącie. To ocena Claude'a, Adam wskazał tylko całość.
6. **Strzałka wiatru:** „w niektórych widokach się glitchuje”. Zmierzone klatka po klatce, `wind-arrow.js` i `tv.js`:
   - przy wietrze ok. 0 znika, a przy 0,1 m/s wraca od razu w połowie wielkości, w każdej kamerze,
   - gdy wiatr zmienia znak, obraca się o 180 stopni w jednej klatce,
   - z Wieży TV w środku najazdu odwraca się cały rysunek skoczni, a strzałka zatacza pół koła, bo kamera obraca się za skoczkiem.
7. **Belka startowa:** „belkę trzeba poprawić”.
   - To jeden żółty klocek na całą szerokość rozbiegu, bez mocowań i bez numerów, położony jak deska na bandach. Taki sam jest na siedmiu starych skoczniach (`hill-build.js`).
   - Przyjęliśmy, że chodzi o belkę, na której siedzi skoczek. Belki z wynikami są w punkcie 5.
8. **Selektory w menu:** „menu ma zjebane selektory”. Sprawdzone po kolei klawiaturą i myszą:
   - Klik obok przycisków kasuje zaznaczenie. Potem Enter nie robi nic.
   - Klik w strzałkę zmiany skoczni przenosi zaznaczenie na nią, a strzałka w dół wraca na „Trening”, a nie tam, gdzie gracz był.
   - Klawiatura i mysz mają osobne podświetlenia, więc naraz świecą dwie pozycje.
   - Powrót z ustawień i z edytora wiatru zawsze ląduje na „Trening”.
   - Ustawienia otwierają się na przycisku „Wskazówki w skoku” w połowie listy, a włączony od wyłączonego różni się tylko małym kwadratem.

## Twoje pliki

- `src/game/jumper/`
- `tools/blender/skoczek.py`
- `tools/blender/skoczek/`
- `public/assets/skoczek/`
- `src/game/world/night/`
- `src/game/world/hill-build.js`
- `src/game/world/anchors.js`
- `src/game/post.js`
- `src/game/cameras.js`
- `src/game/ui/`
- `src/game/style.css`
- `tests/jumper.test.js`
- `tests/cameras.test.js`
- `docs/raporty/24.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- **Zacznij od tego, co ma znaną przyczynę:** strzałka (6), przecinki dla kamer (3), przejście między obrazami drzew (4). Przyczynę cienia w paski (2) trzeba dopiero potwierdzić.
- **Strzałka:** stały rozmiar minimalny albo płynne wygaszanie, obrót rozłożony w czasie, rysunek skoczni nie odwraca się w trakcie skoku.
- **Drzewa:** dwa sąsiednie obrazy mieszane płynnie zamiast przeskoku. Najbliższe drzewa przy rozbiegu w razie potrzeby jako modele. Pilnuj budżetu.
- **Najazd:** poza, a jeśli trzeba, także kształt bioder i kombinezonu. Porównaj z boku, z tyłu i z przodu ze zdjęciami z zawodów. Potem obejrzyj też wybicie i siedzenie na belce, bo pozy przechodzą jedna w drugą.
- **Śnieg:** ziarno i grudki z bliska, nieregularny ratrak z oddali, jeden ciągły cień, lodowe tory na rozbiegu. Kolor rozbiegu ma być śniegiem w ciepłym świetle, nie betonem.
- **Belka startowa:** prawdziwa konstrukcja według zdjęć: wąska ława, uchwyty po bokach, numery belek przy rozbiegu.
- **Selektory:** jedno zaznaczenie wspólne dla klawiatury i myszy, którego nie da się zgubić i które pamięta miejsce po powrocie. Włączone i wyłączone czytelne z daleka.
- **Menu i belki z wynikami:** najpierw dwie lub trzy naprawdę różne plansze, oparte na konkretnych wzorach (oprawa TV z lat 2000-2005, druk, tablice na skoczniach). Adam wybiera, dopiero potem kod.

## Kryteria odbioru

- Najazd z boku, z tyłu i z przodu obok zdjęcia: plecy i uda tworzą jeden łuk, dłonie leżą przy biodrach.
- Cień skoczka jest jednym kształtem w każdej kamerze i na każdym poziomie jakości.
- Śnieg ma widoczną fakturę z 1 m, 10 m i 100 m, a rozbieg nie jest przepalony w żadnej kamerze.
- Test: przez cały wzorcowy skok na linii kamera-skoczek nie stoi żadne drzewo, w każdej z sześciu kamer.
- W najeździe zero skokowych zmian obrazu drzewa.
- Test: strzałka między dwiema klatkami tej samej kamery nie obraca się o więcej niż 12 stopni, nie znika i nie pojawia się nagle.
- Test: po dowolnym kliknięciu i powrocie z każdego ekranu dokładnie jedna pozycja jest zaznaczona, a Enter ją uruchamia.
- Styl menu i belek z wynikami wybrany przez Adama z plansz.
- Adam ogląda całość w ruchu i ją przyjmuje.

## Sprawdzenie

- `npm test`, `npm run controls`, `npm run cup`, `npm run shots` przed i po, `npm run budget` na wszystkich skoczniach.
- Plansza przed i po: osiem punktów, każdy obok prawdziwego zdjęcia, jeśli takie jest.
- Film najazdu zza skoczka i całego skoku z Wieży TV.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/24-poprawki-po-testach`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/24.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
