# 26. Odklejka w chorym wietrze

**Etap:** E1 Krucza Grań w docelowej jakości, uwagi Adama. **Zależy od:** 25 (Lot jak w pomiarach).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Odklejka w chorym wietrze**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Przy chorym wietrze skoczek ma odlatywać na całego: dużo różnych, śmiesznych i czytelnych animacji zamiast jednej sztywnej pozy.

## Co wiadomo

Uwaga Adama z 23.12.2026: „jak jest wiatr chory, to ma być odklejka i więcej animacji różnych”.

- Dziś chory wiatr obraca całego skoczka razem z nartami, od -25 do +43 stopni w zestawie „Pralka”, a ciało zostaje w zwykłej pozie lotu.
- Jedyna reakcja ciała to `live` w `motion.js`: kilka stopni machania rękami.
- Fizyka chorego wiatru jest gotowa i zostaje. Zmienia się tylko obraz: `f.windUp`, `f.balance` i wysokość są w migawce skoku. Tego, że wiatr jest chory, migawka nie mówi. Wie to `flow.js` (`jump.wind.wild`) i musi przekazać skoczkowi.
- W zwykłym wietrze i w konkursie nie może się pokazać ani jedna z tych animacji.

## Twoje pliki

- `src/game/jumper/motion.js`
- `src/game/jumper/wild.js`
- `src/game/jumper/index.js`
- `src/game/flow.js`
- `tests/jumper.test.js`
- `docs/raporty/26.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- **Najpierw lista dla Adama:** co najmniej osiem zachowań, każde jednym zdaniem i jednym kadrem. Adam wybiera, dopiero potem dopracowanie. Propozycje na start:
  - wiatraki rękami przy utracie równowagi,
  - bieg w powietrzu, gdy prąd wynosi do góry,
  - „superman” na mocnym wietrze w twarz,
  - chorągiewka: ciało powiewa za nartami,
  - kulka z kolanami pod brodą przy docisku z góry,
  - szpagat i skrzyżowane narty w pralce,
  - pływanie żabką na dużej wysokości,
  - macha do trybun, gdy leci spokojnie bardzo wysoko.
- Wybór animacji z tego, co się dzieje: prąd w górę, docisk, wiatr w twarz, zmiana kierunku, wysokość, długi spokojny lot. Dwa takie same skoki dają te same animacje, bo powtórka musi się zgadzać.
- Płynne przejścia i powrót do pozycji lądowania na czas.
- Reakcja nart: drżenie i wyginanie mocniejsze niż w zwykłym locie.

## Kryteria odbioru

- Test: w zwykłym wietrze poza jest co do cyfry taka sama jak bez tego zadania.
- W każdym z sześciu gotowych zestawów chorego wiatru widać co najmniej trzy różne zachowania.
- Kolano, łokieć i szyja nie wyginają się w niemożliwą stronę, a narty nie przechodzą przez ciało.
- Lądowanie zawsze zaczyna się od czytelnej pozycji.
- Adam ogląda w ruchu i się śmieje.

## Sprawdzenie

- `npm test`, `npm run shots`, `npm run budget`.
- Film sześciu zestawów chorego wiatru, każdy z boku i zza skoczka.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/26-odklejka-w-chorym-wietrze`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/26.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
