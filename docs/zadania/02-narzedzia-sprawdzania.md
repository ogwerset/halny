# 02. Narzędzia sprawdzania

**Etap:** E0 Fundament, fala po kolei. **Zależy od:** 01 (Podział kodu i kontrakty).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Narzędzia sprawdzania**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Dać każdemu kolejnemu agentowi te same, szybkie narzędzia: stałe kadry, budżety, raport ryzyka, puchar w przeglądarce i pomiar FPS na komputerze Adama.

## Co wiadomo

- W chmurze nie ma karty graficznej. Chromium rysuje programowo, więc **FPS stamtąd nic nie znaczy**. Miarodajne są: wywołania rysowania, trójkąty, tekstury i czas JS.
- Playwright i Chromium są w środowisku. Nie instaluj ich ponownie. Flagi: `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`.
- Pętla gry ucina krok do 0,1 s, więc przy wolnym rysowaniu gra zwalnia, a nie przeskakuje. Bot w stronie, sterujący w `requestAnimationFrame`, działa wtedy poprawnie.
- Blender działa jako paczka: `pip install bpy==5.3.1` w Pythonie 3.13. Eksport glTF sprawdzony, bez kompresji Draco i Meshopt. Kompresję zrób w Node (`@gltf-transform/cli`).

## Twoje pliki

- `tools/bot.js`
- `tools/shots.mjs`
- `tools/budget.mjs`
- `tools/risk.mjs`
- `tools/cup.mjs`
- `tools/README.md`
- `tools/blender/common.py`
- `tools/blender/requirements.txt`
- `src/game/perf.js`
- `src/game/main.js`
- `package.json`
- `package-lock.json`
- `.gitignore`
- `.github/workflows/ci.yml`
- `docs/POMIAR.md`
- `docs/raporty/02.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- `tools/bot.js`: gracz w przeglądarce, który wysyła prawdziwe zdarzenia klawiatury albo myszy, czyli idzie przez `input.js`. Parametry: moment wybicia, celowany kąt, moment i typ lądowania, opóźnienie reakcji, bierność.
- `npm run shots -- --hill krucza-gran --out out/przed`: kadry wzorcowe z KIERUNEK.md. Stałe ziarno, stały czas sceny, 1280x720, wynik także jako jedna plansza.
- `npm run budget -- --hill krucza-gran --quality high`: wywołania, trójkąty, tekstury, pamięć i czas JS w każdej fazie skoku. Kod wyjścia 1 po przekroczeniu budżetu z INTERFEJSY.md.
- `npm run risk`: czysty Node, 200 ziaren wiatru na skocznię i tabela upadków według typu gracza: bezbłędny, rywale, bierny w locie, bez wybicia, lądowanie 0,25 s i 0,16 s przed ziemią, reakcja spóźniona o 0,35 s, bierny na odjeździe.
- `npm run cup`: cały puchar z klawiatury, z zapisem tabel. Raport błędów w konsoli i niezgodnych miejsc.
- `?pomiar=1` (`src/game/perf.js`): odtwarza stały skok na Kruczej Grani i Końcu Świata na każdym poziomie jakości, potem pokazuje tabelę z medianą i najgorszym 1% czasu klatki, rozdzielczością i nazwą karty, z przyciskiem „Kopiuj”.
- `docs/POMIAR.md`: instrukcja dla Adama na pięć zdań.
- `tools/blender/common.py`: czysta scena, zapis GLB, podgląd PNG, liczenie trójkątów. W CI zostają testy, build i `npm run risk`.

## Kryteria odbioru

- Dwa kolejne uruchomienia `shots` dają kadry nie do odróżnienia, a `risk` identyczną tabelę.
- `budget` i `shots` kończą się w ok. minutę na skocznię.
- `risk` na kodzie sprzed zadania 10 potwierdza stan wyjściowy: bierny gracz na K65 z asystą 0,35 ląduje bezpiecznie w ok. 100%.
- `?pomiar=1` działa po `npm run build` i nie zmienia zapisu gracza.
- `npm test` przechodzi.

## Sprawdzenie

- Uruchom każde narzędzie dwa razy i porównaj wyniki.
- Celowo przekrocz budżet (np. dodatkowe obiekty lokalnie) i sprawdź, że `budget` to zgłasza. Cofnij zmianę.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/02-narzedzia-sprawdzania`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/02.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
