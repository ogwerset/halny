# 32. Giganty

**Etap:** E2 Chory wiatr i giganty, fala B. **Zależy od:** 30 (Wiatr pionowy w rdzeniu).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Giganty**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Dopracować trzy ogromne skocznie: skala ma robić wrażenie, a 40-sekundowy lot ma mieć napięcie i rytm.

## Co wiadomo

- Przepaść K320, Lodospad K560 i Koniec Świata K1000. Bot przeleciał K1000 klawiaturą (1087,5 m) i myszą (1081 m) po 39,6 s. **Człowiek jeszcze tego nie zrobił.**
- Kilkadziesiąt sekund bez zmian jest nudne, a zmęczenie dłoni realne.
- Budżety są takie same jak na K122.

## Twoje pliki

- `src/core/hills.js`
- `src/game/world/giants.js`
- `src/game/world/index.js`
- `src/game/cameras.js`
- `src/game/world/ground.js`
- `tests/cameras.test.js`
- `tests/giants.test.js`
- `docs/ODCZUCIA.md`
- `docs/raporty/32.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Poczucie skali: znaczniki co 100 m, kolejne strefy krajobrazu, chmury poniżej progu, ptaki, kolejka linowa, ludzie jako punkty odniesienia.
- Rytm lotu: strefy spokoju i niepokoju w terenie i wietrze, zapowiedziane wzrokiem i dźwiękiem.
- Kamery: kilka stanowisk TV z cięciami, dron z większym oddaleniem, czytelna wysokość nad ziemią. Obsłuż też loty z chorym wiatrem, kilkaset metrów nad skocznią.
- Sterowanie: sprawdź, czy 40 s balansu nie męczy. Jeśli tak, zaproponuj zmianę na liczbach, a do fizyki wprowadź ją dopiero w raporcie dla zadania 40.
- Płynność na całej długości: sektory, uproszczenia, brak przestojów przy wjeździe w nową strefę.

## Kryteria odbioru

- Budżet spełniony w każdym punkcie lotu na K1000.
- Test kamer przechodzi także dla skoczka 300 m nad zeskokiem.
- Kadry co 200 m różnią się od siebie krajobrazem.
- Adam przeleciał K1000 klawiaturą i myszą. Wynik i uwagi są w `docs/ODCZUCIA.md`.

## Sprawdzenie

- `npm run shots -- --hill koniec-swiata`, `npm run budget` na trzech gigantach.
- Lot bota z klawiatury i myszy przed oddaniem człowiekowi.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/32-giganty`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/32.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
