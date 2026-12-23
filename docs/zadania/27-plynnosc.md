# 27. Płynność na Macu

**Etap:** E1 Krucza Grań w docelowej jakości, uwagi Adama. **Zależy od:** 15 (Śnieg, tory i obiekt skoczni), 16 (Las, góry i niebo), 17 (Światło, mgła i jakość obrazu), 21 (HUD i oprawa TV).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Płynność na Macu**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Gra ma chodzić w stałych 60 klatkach na MacBooku M1, a na słabszym sprzęcie sama schodzić z jakości.

## Co wiadomo

Uwaga Adama z 23.12.2026: „gierka się zamula, nie działa tak płynnie, jak powinna”.

- **Gra zawsze chodzi na najwyższej jakości.** Automatycznego schodzenia z jakości nie ma, a w ustawieniach nie ma przełącznika. Poziomy `low` i `medium` istnieją, ale używa ich tylko pomiar.
- **Rysujemy za dużo pikseli.** `SCALE.high` w `render.js` to 1,75 na ekranie z siatkówką: 4,0 mln pikseli przy oknie 1440x900 i 4,5 mln przy 1512x982. Cel był liczony dla 1080p, czyli 2,1 mln.
- **Na każdy piksel idzie dużo pracy:** wygładzanie krawędzi razy 4 na obrazie 16-bitowym, do 18 próbek rozmycia ruchu, wszystkie maszty liczone we mgle, dwa cienie i do 8 tys. drzew z wycinaną krawędzią, które leżą jedno na drugim.
- Wywołania rysowania i trójkąty są w budżecie (najwyżej 97 i 380 tys.), więc to raczej nie one. **To wniosek z kodu, nie pomiar.** W chmurze nie ma karty graficznej.
- Możliwe są też krótkie przycięcia: pierwsze pokazanie materiału, wczytanie skoczni. Mediana ich nie pokaże, dlatego patrz też na najgorszy 1%.
- Pomiar od Adama: `docs/POMIAR.md`. Jeśli go nie ma, zacznij od poniższych zmian i dopiero potem poproś o wynik.

## Twoje pliki

- `src/game/render.js`
- `src/game/post.js`
- `src/game/perf.js`
- `src/game/main.js`
- `src/game/store.js`
- `src/game/ui/settings.js`
- `src/game/world/night/`
- `tools/budget.mjs`
- `docs/POMIAR.md`
- `docs/raporty/27.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- **Rozdzielczość sterowana czasem klatki:** gdy klatki trwają za długo, skala schodzi w dół, a wraca powoli. Bez skoków widocznych w trakcie lotu.
- **Jakość dobierana sama** i do zmiany w ustawieniach: automatyczna, niska, średnia, wysoka. Wybór zapamiętany.
- **Taniej na piksel:** mniej próbek rozmycia tam, gdzie obraz się prawie nie rusza, mgła z masztów w połowie rozdzielczości, drzewa rysowane od najbliższych, dalekie w tańszej wersji. Zostaje to, czego nie widać w porównaniu.
- **Przycięcia:** materiały przygotowane przed pierwszą klatką skoku, żadnego wczytywania w locie.
- **Pomiar:** `?pomiar=1` mierzy też z wyłączoną po kolei każdą drogą rzeczą, żeby jeden wynik od Adama pokazał, co kosztuje najwięcej. Uruchamiany także klawiszem, żeby działał pod linkiem.

## Kryteria odbioru

- 60 klatek na MacBooku M1 w pełnym oknie na Kruczej Grani, z pomiaru Adama. Najgorszy 1% poniżej 25 ms.
- Kadry na `high` przed i po: bez różnicy, którą Adam wskaże.
- Ustawienie jakości działa z klawiatury i jest zapamiętane.
- Bez wyniku z prawdziwego sprzętu w raporcie stoi „niezmierzone”.

## Sprawdzenie

- `npm test`, `npm run budget` na wszystkich skoczniach i trzech poziomach, `npm run shots` przed i po.
- Prośba do Adama o jeden pomiar przed zmianami i jeden po.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/27-plynnosc`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/27.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
