# 52. Wygląd trzech gigantów

**Etap:** E4 Pozostałe skocznie, fala B. **Zależy od:** 50 (Wygląd skoczni jako dane).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Wygląd trzech gigantów**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Dać Przepaści, Lodospadowi i Końcowi Świata wygląd, który uzasadnia ich rozmiar: odklejony, ale fizycznie wiarygodny.

## Co wiadomo

- Strefy krajobrazu i kamery zrobiło zadanie 32.
- Punkty wyjścia: urwisko północnej ściany, zamarznięty wodospad pod zorzą, skocznia ponad chmurami.
- Konstrukcja ma wyglądać na możliwą do zbudowania: podpory, wyciągi, drogi, budynki dla porównania skali.

## Twoje pliki

- `src/game/looks/przepasc.js`
- `src/game/looks/lodospad.js`
- `src/game/looks/koniec-swiata.js`
- `public/assets/przepasc/`
- `public/assets/lodospad/`
- `public/assets/koniec-swiata/`
- `docs/raporty/52.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Jedna skocznia naraz, tak samo jak w zadaniu 51.
- Kadr z belki jako najważniejszy: widać cały lot i robi się słabo.
- Zmiana światła i otoczenia wzdłuż lotu, bez przeskoków.

## Kryteria odbioru

- Kadry co 200 m lotu bez pustych fragmentów i bez widocznego końca świata.
- Budżet spełniony w każdym punkcie.
- Osoba bez wprowadzenia ocenia skalę na co najmniej kilkaset metrów.

## Sprawdzenie

- `npm run shots`, `npm run budget`.
- Film pełnego lotu na K1000 z reżysera.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/52-trzy-giganty-wyglad`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/52.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
