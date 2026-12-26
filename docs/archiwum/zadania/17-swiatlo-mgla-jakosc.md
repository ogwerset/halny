# 17. Światło, mgła i jakość obrazu

**Etap:** E1 Krucza Grań w docelowej jakości, fala A. **Zależy od:** 02 (Narzędzia sprawdzania).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Światło, mgła i jakość obrazu**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Zbudować nastrój wieczornego konkursu: maszty zalewające zeskok, ciepłe trybuny, mgła w dolinie i czytelny skoczek.

## Co wiadomo

- Dziś jedno światło kierunkowe z cieniem w ramce 28 x 28 m, światło nieba i liniowa mgła. Lampy masztów to białe prostokąty, które niczego nie oświetlają.
- Paleta `evening` jest na razie kopią `dusk` i czeka na Ciebie. Kolory i hierarchia światła: KIERUNEK.md.
- Zostajemy przy `WebGLRenderer`. Gotowe klasy (np. poświata, SMAA, wyjście z korekcją koloru) są w `three/examples/jsm/postprocessing`.
- Wiele prawdziwych reflektorów naraz jest za drogie. Obowiązuje technika opisana w KIERUNEK.md.

## Twoje pliki

- `src/game/world/lights.js`
- `src/game/render.js`
- `src/game/themes.js`
- `public/assets/swiatlo/`
- `docs/raporty/17.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Maszty z lampami w punktach `anchors.masts`. Funkcja plam światła do użycia w shaderach śniegu i lasu, udostępniona w `lights.js` i opisana w raporcie.
- Cień skoczka: ostry nisko, miękki i bledszy wysoko, widoczny do 10 m nad ziemią.
- Mgła zależna od wysokości, gęstsza w dolinie. Snopy światła przy lampach jako tanie płaszczyzny, bez liczenia objętości.
- Mapa otoczenia dla odbić w goglach, nartach i lodzie. Własna scena albo CC0.
- Postprocess: krzywa tonalna, poświata tylko z lamp, korekcja koloru, winieta, wygładzanie krawędzi.
- Poziomy `low`, `medium`, `high` i automatyczne obniżanie skali rozdzielczości, gdy klatka trwa za długo. Zmiana bez szarpnięcia.
- Skala rozdzielczości według tabeli budżetów, a nie wprost z `devicePixelRatio`, bo ekrany Retina zjedzą cały zapas.

## Kryteria odbioru

- Na kadrach z tyłu i z boku skoczek odcina się od tła, a śnieg nie jest prześwietlony.
- Zmierzona jasność: zeskok, trybuny, las w kolejności z KIERUNEK.md.
- Przełączanie jakości w trakcie skoku nie przerywa gry.
- Pozostałe siedem skoczni wygląda nie gorzej niż przed zmianą.
- `npm run budget` przechodzi na trzech poziomach.

## Sprawdzenie

- `npm run shots` na trzech poziomach jakości.
- Prośba do Adama o `?pomiar=1` na Macu i wpisanie wyniku do raportu. Bez tego wydajność oznacz jako niezmierzoną.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/17-swiatlo-mgla-jakosc`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/17.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
