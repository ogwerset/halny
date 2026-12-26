# 42. Reakcje trybun i spiker

**Etap:** E3 Zawody, fala B. **Zależy od:** 40 (Przebieg konkursu).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Reakcje trybun i spiker**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Sprawić, żeby stadion wiedział, co się dzieje: zna lidera, faworytów i stawkę skoku.

## Co wiadomo

- Zadania 18 i 22 zrobiły reakcje na pojedynczy skok.
- Głos prawdziwej osoby nagrywamy tylko za jej zgodą. Syntezator nie może udawać znanego komentatora.

## Twoje pliki

- `src/game/audio/`
- `src/game/world/crowd.js`
- `public/assets/dzwiek/`
- `tests/audio.test.js`
- `docs/raporty/42.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Reguły emocji: walka o prowadzenie, miejscowy zawodnik, ostatni skok, upadek, rekord skoczni. Dane z konkursu, nie z grafiki.
- Spiker stadionowy jako krótkie zapowiedzi. Zacznij od napisów i dźwięków systemu nagłośnienia. Przygotuj wejście na nagrania i listę kwestii po polsku do nagrania przez Adama lub kogoś z jego ludzi.
- Trybuny odliczają do startu, skandują klub, cichną przed skokiem lidera.
- Bez powtarzania tej samej kwestii dwa razy pod rząd.

## Kryteria odbioru

- Te same dane dają tę samą kolejność reakcji (test).
- Pięć sytuacji konkursowych brzmi i wygląda różnie.
- Spiker nie zagłusza progu ani lądowania.
- Budżety kibiców i dźwięku z E1 zachowane.

## Sprawdzenie

- `npm test`, `npm run budget`.
- Film z dźwiękiem: skok lidera, skok słabszego zawodnika, upadek gracza.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/42-reakcje-i-spiker`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/42.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
