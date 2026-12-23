# 19. Pył, ślady, oddech i śnieg w lampach

**Etap:** E1 Krucza Grań w docelowej jakości, fala B. **Zależy od:** 15 (Śnieg, tory i obiekt skoczni), 17 (Światło, mgła i jakość obrazu), 24 (Poprawki po testach Adama).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Pył, ślady, oddech i śnieg w lampach**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Połączyć skoczka ze śniegiem: pył z torów, chmura przy lądowaniu, ślady nart, orka po upadku, oddech i płatki w świetle masztów.

## Co wiadomo

- Dziś jest tylko opad: do 500 punktów przesuwanych w JS.
- Punkty zaczepienia na skoczku: `sockets` z INTERFEJSY.md. Warstwę na ślady opisuje raport zadania 15, a plamy światła zadania 17.
- Jeśli gotowego skoczka z zadania 13 jeszcze nie ma, `sockets` ma też obecny model po zadaniu 01.

## Twoje pliki

- `src/game/fx/`
- `public/assets/efekty/`
- `docs/raporty/19.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Jeden wspólny system cząstek w instancjach, z pulą i twardym limitem, liczony głównie w shaderze. Miękkie krawędzie przy śniegu.
- Rozbieg: drobny pył za nartami rosnący z prędkością. Próg: krótki strzał śniegu.
- Lądowanie: chmura zależna od `impact`, najpierw spod tyłów nart. Odjazd: smuga i pióropusz przy hamowaniu.
- Upadek: orka, bryłki śniegu, pył za sunącym ciałem i osobno za nartami.
- Ślady: dwie linie nart od lądowania do zatrzymania oraz słabsze ślady poprzednich skoczków z ziarna konkursu.
- Opad w świetle masztów pochylony przez wiatr. Oddech na belce i po skoku.
- W kamerze oczami skoczka pojedyncze płatki na goglach, bez zasłaniania widoku.

## Kryteria odbioru

- Kadry `prog`, `ladowanie` i `upadek` pokazują śnieg w ruchu.
- Ślady leżą na śniegu bez migotania i zostają do końca powtórki.
- Opad pokazuje kierunek i siłę wiatru zgodnie z `frame.wind`.
- Do 12 wywołań rysowania i 0,6 ms JS na klatkę.
- Powtórka w zwolnionym tempie zwalnia też cząstki.

## Sprawdzenie

- `npm run shots`, `npm run budget` przy lądowaniu i upadku.
- Film: lądowanie miękkie i twarde obok siebie.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/19-pyl-slady-oddech`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/19.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
