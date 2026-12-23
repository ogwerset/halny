# 12. Model skoczka i nart

**Etap:** E1 Krucza Grań w docelowej jakości, fala A. **Zależy od:** 02 (Narzędzia sprawdzania).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Model skoczka i nart**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Zbudować model skoczka z ludzkimi proporcjami, prawdziwym kombinezonem i sprzętem, ze szkieletem gotowym do animacji.

> Jeśli mimo pracy sylwetka wygląda sztucznie, napisz to wprost. Wariantem awaryjnym jest zamówiony model i lepiej wiedzieć o tym wcześnie.

## Co wiadomo

- Dziś skoczek to kapsuły. To najbardziej zabawkowy element gry i najtrudniejsze zadanie etapu.
- Ciało bazowe: dane MakeHuman na CC0 z paczki npm `ara3d-data` (wersja 1.4.0, licencja w `assets/LICENSE.txt`). `assets/base.pack` to gzip, po rozpakowaniu nagłówek `MHP1`, długość, JSON i dane binarne: 19 158 wierzchołków, 13 378 ścian, stawy. Odczyt sprawdzony, **import do Blendera jeszcze nie**.
- Animacje CMU z tej paczki mają inne warunki niż CC0. Nie używaj ich.
- Paczka ma ok. 100 MB. Pobieraj ją do katalogu tymczasowego (`npm pack`), nie dodawaj do zależności ani do repo.

## Twoje pliki

- `tools/blender/skoczek.py`
- `tools/blender/makehuman.py`
- `public/assets/skoczek/`
- `docs/raporty/12.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- **Najpierw próba (przed resztą):** wczytaj siatkę i szkielet do `bpy`, zapisz GLB, pokaż podgląd. Jeśli to nie wyjdzie, zatrzymaj się i opisz przeszkodę oraz dwa warianty zastępcze.
- Sylwetka: ok. 1,75 m, szczupła, długie nogi. Ciało pod kombinezonem usuń, zostaw głowę i szyję.
- Kombinezon jako osobna, grubsza powierzchnia: szwy, zamek, fałdy przy kolanach, pachach i pasie. Mapa normalnych na fakturę pianki i większe fałdy. Dwa materiały do kolorowania: `suit` i `trim`.
- Kask, gogle, rękawice, buty skokowe z wysoką tylną częścią, wiązania. Narty ok. 2,5 m z zadartym dziobem, rowkiem w ślizgu, grafiką i numerem ze zmyślonym sponsorem.
- Szkielet, osie, nazwy kości i materiałów dokładnie z INTERFEJSY.md. Każda narta z łańcuchem ośmiu kości. Wagi sprawdź na skrajnych pozach: głęboki przysiad, V, telemark, ręce szeroko.
- Trzy wersje szczegółowości: do 45 tys., 15 tys. i 4 tys. trójkątów. Ostatnia posłuży też rywalom w tle.
- `ZRODLA.json` z pochodzeniem ciała i spisem własnych elementów.

## Kryteria odbioru

- Cały model odtwarza jedna komenda, bez ręcznych kroków.
- GLB z teksturami do 4 MB, najwyżej 8 materiałów.
- W pięciu skrajnych pozach brak widocznych rozdarć i zapadniętych stawów.
- Zmiana `suit` i `trim` nie psuje cieniowania.
- Zrzut z 3 m: widać szwy, fałdy i sprzęt. Zrzut z 30 m: sylwetka od razu czyta się jako skoczek.

## Sprawdzenie

- Plansza podglądów: przód, bok, tył, pięć skrajnych póz, trzy wersje szczegółowości.
- Wczytanie w Three.js na pustej stronie testowej i lista kości oraz materiałów zgodna z umową.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/12-model-skoczka-i-nart`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/12.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
