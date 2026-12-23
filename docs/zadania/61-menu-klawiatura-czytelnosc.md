# 61. Menu, klawiatura i czytelność

**Etap:** E5 Wydanie, fala A. **Zależy od:** 51 (Cztery zwykłe skocznie), 52 (Wygląd trzech gigantów).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Menu, klawiatura i czytelność**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Doprowadzić menu i ustawienia do poziomu gry i domknąć pełną obsługę z klawiatury.

## Co wiadomo

- Menu zasłania prawie połowę ekranu gęstym panelem, a przy 960x540 ostatnie przyciski są ucięte.
- Strzałki, Enter i Esc już działają. Fokus jest widoczny.
- Sterowanie dotykiem istnieje, ale nikt go nie sprawdził na telefonie.

## Twoje pliki

- `src/game/ui/menu.js`
- `src/game/ui/settings.js`
- `src/game/ui/tutorial.js`
- `src/game/ui/index.js`
- `src/game/input.js`
- `src/game/style.css`
- `src/game/ui/wind-editor.css`
- `index.html`
- `tests/input.test.js`
- `docs/raporty/61.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Menu, w którym najważniejsza jest skocznia i jej nastrój. Wybór skoczni zmienia scenę w tle.
- Zmiana klawiszy, czułość myszy, odwrócenie osi, jakość obrazu, głośności, wstrząsy kamery.
- Pierwszy skok prowadzony: trzy krótkie wskazówki w odpowiednich chwilach. Da się wyłączyć.
- Klawiatura bez myszy w każdym ekranie, bez pułapek fokusu. Podpowiedzi klawiszy na dole ekranu.
- Dotyk: sprawdź na prawdziwym telefonie w poziomie.
- Tryb bez wstrząsów i wersja wskaźników dla osób nierozróżniających czerwieni i zieleni.

## Kryteria odbioru

- Scenariusz bez myszy: zmiana skoczni, ustawień i wiatru, trening, konkurs, powtórka, powrót.
- Zrzuty wszystkich ekranów przy 360, 960, 1280 i 1920 px bez uciętych elementów.
- Zmienione klawisze działają w grze i w podpowiedziach.
- Dwie osoby spoza projektu skaczą powyżej 100 m na K122 w pierwszych pięciu próbach. Jeśli nie było kogo zapytać, napisz to.

## Sprawdzenie

- `npm test`, zrzuty ekranów, scenariusz klawiatury jako test w `tools/e2e/` opisany w raporcie.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/61-menu-klawiatura-czytelnosc`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/61.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
