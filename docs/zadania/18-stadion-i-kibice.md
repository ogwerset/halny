# 18. Stadion i kibice

**Etap:** E1 Krucza Grań w docelowej jakości, fala B. **Zależy od:** 17 (Światło, mgła i jakość obrazu), 24 (Poprawki po testach Adama).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Stadion i kibice**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Zapełnić skocznię ludźmi i ruchem, żeby lądowanie było wejściem na stadion, a nie na pusty śnieg.

## Co wiadomo

- Dziś 1300 kolorowych klocków w idealnych rzędach podskakuje razem jako jeden obiekt.
- `excitement` 0..1 przychodzi w `update`, a zdarzenia skoku w `event(ev)`.
- Światło i ekspozycję ustala zadanie 17.

## Twoje pliki

- `src/game/world/stadium.js`
- `src/game/world/crowd.js`
- `tools/blender/kibic.py`
- `public/assets/kibice/`
- `public/assets/stadion/`
- `docs/raporty/18.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Kibice ze skryptu Blendera: co najmniej osiem sylwetek w zimowych ubraniach, z czapkami, szalikami i flagami. Pierwsze rzędy jako modele, dalsze jako płaskie obrazy.
- Ruch w shaderze, z fazą i temperamentem na osobę: stanie, klaskanie, podskok, flaga, telefon. Fale reakcji idą wzdłuż trybuny od miejsca lądowania.
- Reakcje na zdarzenia: wstawanie przy dobrym locie, wybuch przy lądowaniu, zamarcie przy upadku, brawa, gdy zawodnik wstanie.
- Trybuny z barierkami i schodami, strefa przy bandach, miejsce dla zawodników, tablica wyników z prawdziwymi danymi skoku.
- Obsługa: dmuchawy przy zeskoku, trener z chorągiewką, sędziowie za szybą, dwóch kamerzystów.
- Bandy i flagi ze zmyślonymi markami i barwami. Bez godeł, prawdziwych logo i nazwisk.

## Kryteria odbioru

- Na kadrze `odjazd` trybuny są pełne i nie widać siatki rzędów.
- Dwa skoki o różnym wyniku dają wyraźnie różną reakcję.
- Do 30 wywołań i 400 tys. trójkątów na `high`. Na `low` połowa kibiców bez animacji z bliska.
- Koszt JS poniżej 0,5 ms na klatkę.

## Sprawdzenie

- `npm run shots`, `npm run budget`.
- Film reakcji: rekord, krótki skok, upadek.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/18-stadion-i-kibice`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/18.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
