# 41. Plansze TV i linia lidera

**Etap:** E3 Zawody, fala B. **Zależy od:** 40 (Przebieg konkursu), 44 (Przeliczniki za wiatr i belkę).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Plansze TV i linia lidera**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Dać konkursowi oprawę: lista startowa, linia do pobicia na zeskoku, tabele i podium.

## Co wiadomo

- Podstawę belki TV zrobiło zadanie 21.
- Odległość potrzebna do prowadzenia zależy od przeliczników, więc licz ją funkcją z `core`, a nie na oko. Jeśli takiej brakuje, zrób ją u siebie na danych z `scoring.js`.

## Twoje pliki

- `src/game/ui/tv.js`
- `src/game/ui/standings.js`
- `src/game/ui/tv.css`
- `src/game/world/tv-lines.js`
- `src/game/world/podium.js`
- `docs/raporty/41.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Linia lidera na zeskoku jako świetlna nakładka, zmienia się z wiatrem i belką.
- Lista startowa, wyniki na żywo, tabela po serii, klasyfikacja pucharu. Awans i spadek widoczne w ruchu.
- Karta zawodnika: klub, forma, rekord. Wszystko zmyślone.
- Podium: trzech skoczków, zmyślone flagi klubów, miejsce na muzykę Adama.
- Własny styl graficzny zgodny z KIERUNEK.md.

## Kryteria odbioru

- Skok dokładnie na linię lidera, z przeciętnymi notami, daje wynik w granicach 1 punktu od prowadzenia (test).
- Tabele czytelne przy 1280x720 bez przewijania pierwszej dwunastki.
- Całość obsługiwana z klawiatury.
- Na linię lidera i podium nie więcej niż 6 wywołań rysowania.

## Sprawdzenie

- `npm test`, zrzuty wszystkich plansz.
- `npm run cup` do końca, z podium.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/41-plansze-i-linia-lidera`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/41.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
