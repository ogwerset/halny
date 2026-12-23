# 15. Śnieg, tory i obiekt skoczni

**Etap:** E1 Krucza Grań w docelowej jakości, fala A. **Zależy od:** 02 (Narzędzia sprawdzania).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Śnieg, tory i obiekt skoczni**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Zamienić gładką plamę w prawdziwy zeskok i rozbieg: śnieg z fakturą, ratrak, tory w lodzie, konstrukcja z materiałów.

## Co wiadomo

- Dziś teren to siatka co 3 m z kolorem wierzchołków i jednym materiałem. Rozbieg to pasy bez grubości, słupy to prostopadłościany, linie odległości to płaskie paski.
- Profil skoczni pochodzi z `hill.surface()` i `hill.inrunAt()`. Obraz musi leżeć na nim dokładnie, inaczej narty będą wisieć albo tonąć.
- Tekstury CC0: Poly Haven i ambientCG. Jeśli te hosty są zablokowane, poproś o dostęp zgodnie z dokumentacją środowiska, a do tego czasu użyj faktur generowanych.

## Twoje pliki

- `src/game/world/snow.js`
- `src/game/world/ground.js`
- `src/game/world/hill-build.js`
- `public/assets/snieg/`
- `public/assets/skocznia/`
- `docs/raporty/15.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Materiał śniegu z trzema skalami: kryształki z bliska, prążki ratraka ze średniej odległości, nierówne plamy z daleka. Ukryj powtarzanie tekstury.
- Iskrzenie zależne od kąta kamery i lampy, subtelne, wyłączane na `low`.
- Zagęść siatkę w pasie zeskoku i na buli, dalej rozrzedź. Nawiane krawędzie przy bandach, słupach i drzewach.
- Rozbieg: dwa tory w lodzie, listwy boczne, belka startowa, schody, barierki, światła startowe. Próg z widoczną krawędzią i grubością.
- Wieża najazdowa, słupy, wieża sędziów i platforma trenera z betonu, stali i drewna, z realnymi grubościami.
- Linie odległości jako barwiony śnieg lub gałązki, czytelne tablice, linia K i HS, linia upadku na odjeździe.
- Przekaż miejsce na ślady nart dla zadania 19: funkcja lub warstwa opisana w raporcie.

## Kryteria odbioru

- Wysokość rysowanej powierzchni różni się od `hill.surface()` o najwyżej 2 cm w pasie zeskoku (sprawdzenie skryptem).
- Kadry `lot-tyl` i `ladowanie` bez HUD pozwalają ocenić wysokość i prędkość.
- Z żadnej kamery nie widać powtarzającego się wzoru ani migotania z daleka.
- Do 60 wywołań rysowania i 300 tys. trójkątów razem z cieniami. Tekstury do 6 MB.
- Wszystkie osiem skoczni wczytuje się bez błędów.

## Sprawdzenie

- `npm run shots` i `npm run budget` przed i po.
- Zbliżenia: kamera 1 m, 10 m i 100 m od śniegu.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/15-snieg-tory-obiekt`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/15.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
