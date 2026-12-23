# 21. HUD i oprawa TV

**Etap:** E1 Krucza Grań w docelowej jakości, fala B. **Zależy od:** 10 (Ryzyko, odjazd i feel).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **HUD i oprawa TV**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Zrobić dwie warstwy: zegary w stylu grafiki wynikowej z transmisji z lat 2000-2005 i osobny interfejs gry, spójny z nimi, ale wyraźnie inny. Menu ze skocznią na cały ekran, w locie minimum informacji.

## Co wiadomo

- Dziś wielka odległość leży na środku dołu, wskaźnik balansu wchodzi na zeskok, a karta wyniku zasłania ćwierć ekranu.
- Wskaźnik pokazuje już prawdziwe `balance`, w locie i na odjeździe. Belka rywala w `ui/tv.js` działa, ale ma tymczasowy wygląd.
- **Styl wybrał Adam:** „klasyczne zegary w transmisjach FIS 2000-2005”, czyli belki z nazwiskiem, prędkością, odległością, notami i miejscem. Menu: skocznia na cały ekran, ← → zmienia skocznię, tryby na dole.
- **Plansza stylu** jest w `docs/raporty/21-plansza.jpg`: menu, belka, lot, wynik, tabela. **Przyjęta przez Adama z uwagą „jeszcze bardziej płaskie”:** układ z planszy, a wykończenie bez gradientów, cieni, połysku, kresek na krawędziach i zaokrągleń. Na planszy skrót klubu nachodzi na jego barwy, w grze ma stać obok.
- **Podział (decyzja Adama):** zegary do wyników są przyjęte, a elementy interfejsu gry mają się od nich odróżniać. Co gdzie należy: KIERUNEK.md, rozdział „Interfejs”. Na planszy menu wygląda jak zegary, a „Możesz jechać”, „Dalej”, „Powtórka” i „Menu” są doklejone do belki, więc te miejsca trzeba zaprojektować od nowa.
- **Punkty za wiatr i belkę** są już w wyniku (`windPts`, `gatePts`), a na planszy ich brakuje. Zegar wyniku musi mieć na nie miejsce. Dokładniejsze liczenie to zadanie 44.
- **W locie:** prędkość wyskakuje na progu i znika, odległość pojawia się po lądowaniu. Wskaźnik równowagi należy do wskazówek i znika razem z nimi.
- Własny układ. Bez logo FIS, nadawców i firm od pomiaru czasu. Krój Fira Sans Condensed (OFL).
- Kolejność informacji po skoku: KIERUNEK.md, rozdział „Interfejs”.

## Twoje pliki

- `src/game/ui/hud.js`
- `src/game/ui/tv.js`
- `src/game/ui/hud.css`
- `src/game/ui/result.js`
- `src/game/ui/menu.js`
- `src/game/ui/settings.js`
- `src/game/ui/standings.js`
- `src/game/ui/wind-editor.css`
- `src/game/style.css`
- `docs/raporty/21.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Wskaźnik równowagi blisko linii wzroku, ale poza sylwetką skoczka i miejscem lądowania. Działa w locie i na odjeździe. Kształt i ruch niosą informację, nie tylko kolor.
- Wybicie: pasek czasu tylko przy włączonych wskazówkach. Po progu krótka informacja o błędzie w ms.
- Wiatr: strzałka, wartość i pion, gdy `windUp` nie jest zerem.
- Interfejs gry: najpierw plansza dwóch wariantów obok zegarów, Adam wybiera, potem przeróbka.
- Belka TV przed skokiem i po nim: nazwisko, klub, numer, seria, lider, potrzebna odległość. Potem odległość, noty, miejsce.
- Karta wyniku z prostym wyjaśnieniem: wybicie, balans, lądowanie, a po upadku przyczyna i co zrobić inaczej.
- Własny styl. Nie kopiuj planszy żadnego nadawcy ani ekranów innych gier.

## Kryteria odbioru

- Na kadrach `prog`, `lot-tyl`, `lot-bok` i `ladowanie` nakładka nie dotyka skoczka ani strefy lądowania.
- Na każdym ekranie od razu widać, co jest grafiką transmisji, a co da się kliknąć.
- Wszystko czytelne przy 1280x720 i 1920x1080, na telefonie w poziomie nic nie wychodzi poza ekran.
- Każdy krok po skoku da się pominąć spacją albo Enterem, fokus zawsze jest widoczny.
- Kontrast tekstu co najmniej 4,5:1 także na jasnym śniegu.
- Koszt aktualizacji poniżej 0,3 ms na klatkę.

## Sprawdzenie

- `npm run shots` w dwóch rozdzielczościach.
- Przejście: menu, trening, skok, wynik, powtórka, wyłącznie z klawiatury.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/21-hud-i-oprawa-tv`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/21.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
