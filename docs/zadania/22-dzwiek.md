# 22. Dźwięk

**Etap:** E1 Krucza Grań w docelowej jakości, fala A. **Zależy od:** 02 (Narzędzia sprawdzania).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Dźwięk**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Zbudować dźwięk, z którego bez obrazu da się poznać fazę skoku, prędkość i wynik.

## Co wiadomo

- Dziś wszystko to szum przez filtry i proste tony. Wybicie i lądowanie to krótki sinus.
- Zdarzenia: `jump.events`. Opis faz: KIERUNEK.md, rozdział „Dźwięk”.
- Freesound i podobne serwisy mogą być zablokowane w środowisku. Każde nagranie musi mieć licencję CC0 sprawdzoną na stronie konkretnego pliku.

## Twoje pliki

- `src/game/audio/`
- `public/assets/dzwiek/`
- `docs/raporty/22.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Warstwy rozbiegu: szum torów, stukot, wiatr. Głośność i barwa z prędkości, w łuku ciężej. Na progu szum urywa się w mniej niż 30 ms.
- Lot: wiatr z prędkości i kąta natarcia, łopot kombinezonu, furkot dziobów z `frame.ski` i `balance`.
- Lądowanie: trzask nart i tąpnięcie według `impact`, osobno telemark i dwie nogi. Upadek: uderzenia, sunięcie, narty.
- Trybuny w kilku warstwach: gwar, dzwonki, trąbki, narastanie za punktem K, ryk, jęk. Położenie w przestrzeni względem kamery.
- Miks: osobne szyny skoczka, świata, tłumu i interfejsu, limiter, wyciszenie w menu i przy utracie fokusu.
- Zwolnione tempo w powtórce obniża i rozciąga dźwięk.
- Wejście na muzykę w menu, powtórce i na podium. Zostaw je puste: utwory wybiera Adam.

## Kryteria odbioru

- Przebieg głośności skoku (wykres) pokazuje wyraźny próg, lądowanie i reakcję tłumu.
- Brak przesterowania: szczyt poniżej -1 dBFS w najgłośniejszym miejscu.
- Wyciszenie, pauza i zmiana karty działają od razu.
- Pliki do 4 MB, gra działa też bez nich na samej syntezie.
- Komplet licencji w `ZRODLA.json`.

## Sprawdzenie

- Nagranie całego skoku do pliku przez `OfflineAudioContext` lub zapis strumienia, z wykresem.
- Lista faz rozpoznanych z samego nagrania. Ostateczny odsłuch należy do Adama.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/22-dzwiek`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/22.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
