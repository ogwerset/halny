# 25. Lot jak w pomiarach

**Etap:** E1 Krucza Grań w docelowej jakości, uwagi Adama. **Zależy od:** 24 (Poprawki po testach Adama).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Lot jak w pomiarach**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Przy zwykłym wietrze skok ma wyglądać i zachowywać się jak prawdziwy: skoczek kładzie się na nartach, a jego pozycja żyje przez cały lot.

## Co wiadomo

Uwaga Adama z 23.12.2026: „zawodnik jest za mało pochylony na nartach i za mało się zmienia jego pozycja względem nart w locie, fizyka wiatru i skoków ma być realistyczna, jak jest normalny wiatr”.

- **15 m za progiem, cisza.** Prawdziwe skoki: 29 zawodników słoweńskiej czołówki, HS95, średnia i odchylenie. Gra: Sørholm K92.
  - Tułów do poziomu: naprawdę 21 ± 5 stopni, w grze 32. **Tu jest błąd: skoczek jest o 11 stopni za bardzo wyprostowany.**
  - Biodro: naprawdę 152 ± 7, w grze 162.
  - Nogi do poziomu: 51 ± 6, w grze 51. Nogi do nart: 38 ± 8, w grze 35. Narty do poziomu: 15 ± 6, w grze 16. To się zgadza.
- **Dalszy lot.** Od pierwszej sekundy do przygotowania lądowania w grze nic się nie zmienia: nogi 31 stopni do nart, tułów 14, kąt natarcia 32. Według publikacji kąt natarcia powinien rosnąć przez cały lot, a kąt ciało-narty jak najszybciej spaść do minimum. Biodro ok. 160, rozwarcie nart ok. 35.
- **Skąd to się bierze:** `bestAttack` i `bestBody` w `tuning.js` są stałe, a `flightPose()` w `poses.js` bierze pozę wprost z nich. Samą pozą tego nie naprawisz.
- **Co już jest realistyczne i ma zostać:**
  - Wpływ wiatru na odległość. Sørholm: 8,0 i 12,0 punktu za 1 m/s, dokładnie jak na arkuszu prawdziwej HS102. Krucza Grań: 9,3 i 16,8, prawdziwa HS140 ma 10,8 i 16,2.
  - Wysokość lotu ok. 4,3 m i lądowanie odpowiadające upadkowi z ok. 0,6 m przy skoku na K122.
  - Wiatr pod narty zmiękcza lądowanie, a w plecy je utwardza, jeśli porównać skoki na tę samą odległość.
- **Czego nie wiadomo:** co dokładnie poza pozycją Adam odczuwa jako nierealne. Zapytaj raz, z konkretnym skokiem, zanim ruszysz stałe wiatru.
- Źródła: `docs/ZRODLA.md`, rozdział „Pozycja w locie”.

## Twoje pliki

- `src/core/aero.js`
- `src/core/physics.js`
- `src/core/tuning.js`
- `src/core/pilot.js`
- `src/game/jumper/poses.js`
- `src/game/jumper/motion.js`
- `tests/physics.test.js`
- `tests/risk.test.js`
- `tests/jumper.test.js`
- `tests/balance-report.js`
- `docs/ZRODLA.md`
- `docs/raporty/25.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Kąt natarcia rosnący w trakcie lotu i kąt ciało-narty malejący do minimum, a potem lekko pracujący. Gracz steruje odchyleniem od tego przebiegu.
- Poza: tułów niżej, mocniejsze zgięcie w biodrze tuż za progiem, potem prostowanie. W środku lotu tułów prawie równolegle do nart, głowa obok dziobów, jak na zdjęciach.
- Podmuch przy zwykłym wietrze ma być widać w ciele i nartach, zanim zobaczy się go na zegarze.
- Piloci rywali i dobór belki na nowym przebiegu. Odległości na wszystkich skoczniach mają zostać blisko dzisiejszych.
- Chory wiatr zostaw w spokoju, robi go zadanie 26.

## Kryteria odbioru

- Test: 15 m za progiem na Sørholm wszystkie pięć kątów mieści się w jednym odchyleniu od pomiarów.
- Test: od 1 s lotu do przygotowania lądowania kąt natarcia rośnie o co najmniej 5 stopni, a poza względem nart zmienia się w sposób widoczny z kamery TV.
- Wiatr dalej zgodny z arkuszami: Sørholm i Krucza Grań najwyżej 15% od liczb prawdziwych skoczni, liczone pod narty.
- Progi ryzyka z `tests/risk.test.js` spełnione bez rozluźniania.
- Plansza: pięć chwil lotu z boku obok prawdziwych zdjęć.

## Sprawdzenie

- `npm test`, `npm run balance` i `npm run risk` przed i po, z tabelą w raporcie. `npm run cup`.
- Film całego lotu z boku i zza skoczka, przed i po.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- **To zadanie ma zgodę na zmianę `src/core`**, ale tylko lotu przy zwykłym wietrze. `src/core` dalej nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/25-lot-jak-w-pomiarach`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/25.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
