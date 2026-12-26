# 23. Złożenie Kruczej Grani i odbiór

**Etap:** E1 Krucza Grań w docelowej jakości, fala C. **Zależy od:** 13 (Ruch skoczka), 14 (Wygląd wywrotek), 15 (Śnieg, tory i obiekt skoczni), 16 (Las, góry i niebo), 17 (Światło, mgła i jakość obrazu), 18 (Stadion i kibice), 19 (Pył, ślady, oddech i śnieg w lampach), 20 (Kamery), 21 (HUD i oprawa TV), 22 (Dźwięk), 24 (Poprawki po testach Adama), 25 (Lot jak w pomiarach), 26 (Odklejka w chorym wietrze), 27 (Płynność na Macu).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Złożenie Kruczej Grani i odbiór**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Połączyć wszystkie części w jedną spójną skocznię, usunąć zgrzyty i przygotować ją Adamowi do grania.

## Co wiadomo

- To jedyne zadanie etapu, które może ruszać wszystkie pliki. Startuje, gdy pozostałe są scalone.
- Zbierz raporty wszystkich zadań: potrzebne zmiany w umowach, znane braki, prośby do innych.
- Poprzednie zadania pilnowały własnych budżetów. Tu liczy się suma.

## Twoje pliki

- `src/`
- `tests/`
- `docs/STAN.md`
- `docs/INTERFEJSY.md`
- `docs/KIERUNEK.md`
- `docs/ODCZUCIA.md`
- `docs/zadania/`
- `docs/raporty/23.md` (nowy raport z zadania)

To zadanie składa etap, więc ma szeroki zakres plików. Startuje dopiero, gdy nikt inny nie pracuje na tych plikach.

## Zrób

- Scal gałęzie, wprowadź zaległe zmiany w interfejsach, usuń martwy kod i atrapy.
- Ustaw wspólnie ekspozycję, mgłę, kontrast i głośności. Szukaj rzeczy, które do siebie nie pasują: skala faktur, ostrość cieni, jasność kibiców.
- Ustaw rytm: belka, start, próg, lot, lądowanie, reakcja, wynik. Gra nie może czekać bez powodu.
- Ekran ładowania z postępem i start gry przed doczytaniem reszty zasobów.
- Sprawdź wszystkie skocznie, konkurs z drugą serią, puchar, powtórkę, edytor wiatru.
- `docs/ODCZUCIA.md`: formularz dla Adama na 10 skoków. Pytania o wybicie, balans, lądowanie, odjazd, upadki, kamery i klimat, z kamerą i ustawieniem asysty.
- Zaktualizuj STAN.md. Odśwież prompty E2–E5 według tego, co wyszło.

## Kryteria odbioru

- `npm test`, `npm run build`, `npm run risk`, `npm run budget` (trzy poziomy) i `npm run cup` przechodzą.
- `?pomiar=1` na MacBooku M1 Adama: mediana do 16,7 ms i najgorszy 1% do 25 ms w 1080p.
- Do menu najwyżej 8 MB, całość do 25 MB.
- Cztery pytania kontrolne z KIERUNEK.md mają odpowiedź z uzasadnieniem i kadrem.
- Adam zagrał, a jego uwagi są rozpisane na poprawki lub świadomie odłożone.

## Sprawdzenie

- Komplet kadrów przed (stan z E0) i po, obok siebie.
- Film całego konkursowego skoku i jednego upadku.
- Test Adama. Bez niego etap nie jest zamknięty.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/23-zlozenie-i-odbior`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/23.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
