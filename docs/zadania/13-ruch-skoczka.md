# 13. Ruch skoczka

**Etap:** E1 Krucza Grań w docelowej jakości, fala B. **Zależy od:** 11 (Ugięcie nart), 12 (Model skoczka i nart).

**Zrobione poza kolejnością, razem z kadrem wzorcowym, przyjęte przez Adama.** Opis: [raport](../raporty/kadr-wzorcowy.md). Zamiast `skis.js` są `body.js` i `rig.js`, a test to `tests/jumper.test.js`. Prompt niżej zostaje jako lista rzeczy do sprawdzenia przy odbiorze: reakcja na odjeździe jest na razie jedna, a sceny na belce nie ma.

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Ruch skoczka**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Ożywić model: belka, rozbieg, wybicie, przejście do V, stabilny lot, telemark i odjazd, z żywymi korektami i uginającymi się nartami.

## Co wiadomo

- Dziś poza to siedem liczb, a przejście jest zwykłym wygładzaniem do celu (`POSES`, `update`). Ciało obraca się w całości z `pitch`, więc wygląda jak kłoda.
- Kości i nazwy materiałów: INTERFEJSY.md. Model: `public/assets/skoczek/skoczek.glb`. Ugięcie nart: `frame.ski`.
- Opis ruchu w każdej fazie: rozdział „Skoczek” w KIERUNEK.md.

## Twoje pliki

- `src/game/jumper/index.js`
- `src/game/jumper/motion.js`
- `src/game/jumper/skis.js`
- `src/game/jumper/poses.js`
- `tests/motion.test.js`
- `docs/raporty/13.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Pozy jako dane: obroty kości w stopniach, z osobnymi krzywymi czasu dla nóg, bioder, tułowia i rąk. Wybicie ma kolejność: kolana i biodra, tułów, ręce.
- Warstwy: poza fazy, korekta z `lean` i `balance` (biodra, dłonie, kąt nart), oddech, drgania od lodu i powietrza, praca materiału.
- Stopy przyklejone do nart, a narty do śniegu na rozbiegu i odjeździe (IK nóg). Zgięcie kolan przy lądowaniu zależne od `impact`.
- `skis.js`: kości nart z `frame.ski`, rozwarcie V, krawędziowanie. Kształt ma być łukiem, a nie złamaną kreską.
- Reakcje na odjeździe zależne od wyniku, co najmniej cztery. Belka: siedzenie, poprawianie gogli, zejście w tor.
- Powtórka w zwolnionym tempie używa tej samej ścieżki. `snap(frame)` ustawia każdą fazę bez mignięcia.

## Kryteria odbioru

- Żadna kość nie obraca się szybciej niż 25 rad/s poza upadkiem (test na pełnym skoku).
- Stopy nie ślizgają się względem nart, a narty nie przenikają śniegu o więcej niż 2 cm.
- Telemark i dwie nogi da się odróżnić na kadrze `ladowanie` z zeskoku.
- Na kadrze `lot-bok` widać ugięcie nart.
- Koszt poniżej 0,6 ms na klatkę.

## Sprawdzenie

- `npm test`, `npm run shots` przed i po.
- Krótki film całego skoku z boku i z tyłu, w normalnym i zwolnionym tempie.
- Porównanie z opisem faz w KIERUNEK.md, punkt po punkcie.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/13-ruch-skoczka`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/13.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
