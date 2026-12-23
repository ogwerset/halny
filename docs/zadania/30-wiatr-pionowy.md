# 30. Wiatr pionowy w rdzeniu

**Etap:** E2 Chory wiatr i giganty, fala A. **Zależy od:** 23 (Złożenie Kruczej Grani i odbiór).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Wiatr pionowy w rdzeniu**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Dołożyć do fizyki prądy pionowe i skrajny wiatr, które wystrzeliwują skoczka w górę albo wgniatają go w zeskok, bez psucia zwykłych skoków.

## Co wiadomo

- Wymaganie Adama: w edytorze ma się dać ustawić absurdalne ilości wiatru, które wystrzeliwują zawodnika w powietrze albo przygniatają go do ziemi.
- `wind.at(t, x)` zwraca jedną liczbę wzdłuż stoku. Umowa na `up(t, x, h)` jest w INTERFEJSY.md.
- Sonda na starej fizyce (pion dołożony z zewnątrz, więc wartości orientacyjne): +15 m/s wzdłuż stoku na K122 daje 165 m i 30 m wysokości; +30 m/s cofa skoczka za próg i wynik to 0 m; pion +10 m/s daje lot za koniec skoczni; stałe +20 m/s nie pozwala wylądować (678 m nad ziemią po 160 s); -10 m/s kończy skok na 52 m.
- Licznik odległości staje na końcu tablicy: 287 m na K122 i 1537 m na K1000. Powodem jest `distanceAt`, które nie liczy dalej niż `endX`.

## Twoje pliki

- `src/core/wind.js`
- `src/core/physics.js`
- `src/core/hill.js`
- `src/core/frame.js`
- `tests/wind.test.js`
- `tests/hill.test.js`
- `docs/raporty/30.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- `up` wchodzi do prędkości względem powietrza razem z wiatrem wzdłuż stoku.
- Kominy i dociski mają miejsce, szerokość, siłę i wysokość zasięgu. Nad pułapem słabną do zera, więc skoczek zawsze wraca.
- `createCustomWind` przyjmuje opcjonalne ustawienia `wild`: siła wzdłuż stoku do ±40 m/s, pion do ±30 m/s, lista do pięciu kominów lub docisków.
- Zeskok i odległość liczą się dalej, za końcem skoczni: płaski wybieg, potem łagodny teren. Cofnięcie za próg to osobny, poprawnie nazwany przypadek, bez wchodzenia w rozbieg od spodu.
- Limit prędkości i obrotu przy skrajnych wartościach. Bez NaN.
- `chooseGate` i pilot nie zawieszają się przy żadnych ustawieniach.

## Kryteria odbioru

- Skoki bez `up` mają identyczny wynik jak przed zadaniem, co do bitu.
- Dla 500 losowych skrajnych ustawień na każdej skoczni skok kończy się w mniej niż 180 s symulacji, bez NaN, z sensowną odległością.
- Komin +25 m/s na buli K122 wynosi skoczka co najmniej 40 m nad zeskok. Docisk -25 m/s kładzie go przed 60 m.
- Odległość rośnie poprawnie co najmniej 500 m za HS.

## Sprawdzenie

- `npm test`, `npm run balance` przed i po (bez różnic).
- Tabela 12 skrajnych ustawień: odległość, wysokość, czas, wynik.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/30-wiatr-pionowy`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/30.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
