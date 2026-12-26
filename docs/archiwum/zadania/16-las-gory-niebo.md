# 16. Las, góry i niebo

**Etap:** E1 Krucza Grań w docelowej jakości, fala A. **Zależy od:** 02 (Narzędzia sprawdzania).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Las, góry i niebo**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Otoczyć skocznię wiarygodnym górskim lasem, graniami i zimowym niebem zamiast stożków i ostrosłupów.

## Co wiadomo

- Dziś drzewo to dwa stożki, a góry to 46 pięciokątnych ostrosłupów stojących w pierścieniu. Na K1000 las ma do 4200 drzew.
- Niebo to własny shader z gradientem, gwiazdami i zorzą. Zorza zostaje dla innych skoczni.
- Wieczorem las jest ciemny, ale pierwsze rzędy drzew łapią światło masztów.

## Twoje pliki

- `src/game/world/forest.js`
- `src/game/world/mountains.js`
- `src/game/world/sky.js`
- `tools/blender/swierk.py`
- `public/assets/las/`
- `public/assets/gory/`
- `docs/raporty/16.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Świerki ze skryptu Blendera: co najmniej sześć odmian, pień, gałęzie z kart z przezroczystością, okiść, złamane czubki, dwa młode drzewka i pniak.
- Trzy poziomy: pełny model blisko zeskoku, uproszczony dalej, płaskie obrazy z kilku kierunków w tle. Przejścia bez widocznego przeskoku. Wszystko w instancjach, z podziałem na sektory, żeby działało odrzucanie poza kadrem.
- Rozmieszczenie naturalne: skupiska, polany, młodnik na skraju, zero drzew w torze lotu, na trybunach i przed kamerami z `anchors.tv`.
- Delikatny ruch gałęzi od wiatru w shaderze, wyłączany na `low`.
- Góry: dwie lub trzy warstwy grani z rzeźbą żlebów, śniegiem i skałą, gasnące w mgle.
- Niebo wieczorne: chmury oświetlone od dołu, resztka granatu na horyzoncie, przygotowane na inne pory dnia.

## Kryteria odbioru

- Na kadrach `panorama`, `lot-tyl` i `belka` nie widać dwóch identycznych drzew obok siebie.
- Do 35 wywołań rysowania i 500 tys. trójkątów na `high`, 150 tys. na `low`.
- Brak migotania przezroczystości i przeskoków przy locie kamery.
- K1000 mieści się w tym samym budżecie co K122.

## Sprawdzenie

- `npm run shots` i `npm run budget` na K122 i K1000.
- Film lotu kamery wzdłuż zeskoku, 10 s.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/16-las-gory-niebo`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/16.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
