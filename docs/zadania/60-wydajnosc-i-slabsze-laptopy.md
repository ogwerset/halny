# 60. Wydajność i słabsze laptopy

**Etap:** E5 Wydanie, fala A. **Zależy od:** 51 (Cztery zwykłe skocznie), 52 (Wygląd trzech gigantów).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Wydajność i słabsze laptopy**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Doprowadzić grę do stanu, w którym naprawdę działa w internecie: 60 FPS na MacBooku M1 na każdej skoczni, szybkie wczytanie z linku i automatycznie dobrana jakość na słabszych laptopach i telefonach.

## Co wiadomo

- Automatyczną jakość i przełącznik w ustawieniach robi wcześniej zadanie 27, na Kruczej Grani. Tu zostaje reszta skoczni, telefony i wczytywanie z linku.
- W chmurze nie ma karty graficznej. Bez wyników z prawdziwych komputerów to zadanie jest niedokończone.
- Zadania 23 i 32 zostawiły pomiary K122 i K1000.
- Po kadrze wzorcowym cały build waży 7,6 MB, z czego 6,8 MB to zasoby jednej skoczni. Bez doczytywania według potrzeb osiem skoczni przekroczy limit.

## Twoje pliki

- `src/game/render.js`
- `src/game/assets.js`
- `src/game/perf.js`
- `tools/budget.mjs`
- `docs/POMIAR.md`
- `docs/raporty/60.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Zbierz `?pomiar=1` z Maca Adama i co najmniej jednego laptopa ze zintegrowaną grafiką Intela, jeśli uda się go zdobyć. Dołóż telefon.
- Automatyczny dobór poziomu przy pierwszym uruchomieniu, z krótką próbą i zapamiętaniem.
- Znajdź najdroższe elementy klatki i zetnij je. Najpierw rozdzielczość, cienie i przezroczystości.
- Kompresja tekstur (KTX2) i modeli, ładowanie według potrzeb, bez szarpnięcia przy pierwszym lądowaniu (rozgrzanie shaderów).
- Stabilna pamięć po 20 skokach i zmianach skoczni.

## Kryteria odbioru

- MacBook M1: mediana do 16,7 ms i najgorszy 1% do 25 ms na `high` w 1080p, na każdej skoczni.
- Laptop z Intelem: co najmniej 30 FPS na `low`. Jeśli nie było go pod ręką, wpisz „niezmierzone”.
- Telefon z ostatnich trzech lat: co najmniej 30 FPS w poziomie, bez przegrzania po 10 skokach. Jeśli nie było go pod ręką, wpisz „niezmierzone”.
- Na łączu komórkowym 10 Mb/s menu pokazuje się poniżej 8 s, a postęp wczytywania widać.
- Do menu najwyżej 8 MB, skocznia doczytuje się poniżej 5 s przy 50 Mb/s.
- Brak klatek dłuższych niż 50 ms w trakcie lotu.

## Sprawdzenie

- Tabela pomiarów w `docs/POMIAR.md` z nazwą sprzętu i datą.
- `npm run budget` na wszystkich skoczniach i poziomach.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/60-wydajnosc-i-slabsze-laptopy`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/60.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
