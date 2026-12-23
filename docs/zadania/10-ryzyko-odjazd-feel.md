# 10. Ryzyko, odjazd i feel

**Etap:** E1 Krucza Grań w docelowej jakości, fala A. **Zależy od:** 02 (Narzędzia sprawdzania).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Ryzyko, odjazd i feel**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Sprawić, żeby dało się naprawdę wywalić: przy wybiciu, w locie, przy lądowaniu i na odjeździe. Skok ma być nerwowy, ale czytelny i sprawiedliwy.

> To progi projektowe do korekty po graniu Adama, a nie dane z prawdziwych zawodów.

## Co wiadomo

- Wymaganie Adama: przede wszystkim ma się dać wywalić, bo dziś praktycznie się nie da.
- Dziś z domyślną asystą 0,35 brak wybicia i puszczone stery dają bezpieczne lądowanie w 100% na K65 i K122. Po dobrym wybiciu i puszczonych sterach K122 potrafi ukarać: telemark wciśnięty 0,6 s przed ziemią kończy się za twardym lądowaniem w 56% prób, ale wciśnięty 0,25 s przed ziemią jest bezpieczny w 98%. Lądowanie wciśnięte 0,16 s przed ziemią udaje się w 97–98%. Reakcja spóźniona o 0,35 s nie powoduje żadnego upadku.
- Zbyt późny telemark zamienia się po cichu w lądowanie na dwie nogi (`telemarkPrep`), więc późne lądowanie prawie nic nie kosztuje.
- Po dotknięciu śniegu `stepOutrun` nie czyta wejścia gracza. Upadek to tylko większe hamowanie.
- Lot na K122 jest za wysoki: 7,9 m nad zeskokiem. Popularne źródło podaje 3–4,5 m. Lądowanie odpowiada upadkowi z ok. 2 m, a u Müllera zwykle poniżej 1 m.
- Prędkości na progu są dobre (91 km/h na K122, 106 km/h na K200). Nie psuj ich.
- Rywale upadają dziś w 5,8% skoków na K122.

## Twoje pliki

- `src/core/physics.js`
- `src/core/fall.js`
- `src/core/scoring.js`
- `src/core/pilot.js`
- `src/core/hill.js`
- `src/core/hills.js`
- `src/game/store.js`
- `tests/physics.test.js`
- `tests/risk.test.js`
- `tests/hill.test.js`
- `tests/balance-report.js`
- `docs/raporty/10.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- **Wybicie:** duży błąd kosztuje odległość i równowagę. Bardzo spóźnione wybicie potrafi skończyć się przewrotem tuż za progiem.
- **Lot:** puszczone stery mają prowadzić do kłopotów, ale powoli i z ostrzeżeniem. `balance` narasta wcześniej, niż przychodzi upadek.
- **Lądowanie:** szansa ustania zależy płynnie od czasu przygotowania, siły uderzenia, równowagi i typu lądowania. Bez rzutu kostką: wynik zawsze wynika ze stanu skoku.
- **Odjazd:** balans przód–tył w tej samej konwencji sterowania aż do linii upadku. Trudność zależy od uderzenia, prędkości i równowagi przy kontakcie. Zdjęcie rąk ze sterów po twardym lądowaniu często kończy się upadkiem.
- **`fall.js`:** przebieg upadku (kierunek, prędkość, obrót, sunięcie, hamowanie, zatrzymanie) liczony deterministycznie z przyczyny i stanu w chwili upadku. Zapisuj `balance`, `load`, `fallDir`, `fallT`, `fallSpin` zgodnie z INTERFEJSY.md.
- **Tor lotu:** spłaszcz go do najwyżej ok. 5 m nad zeskokiem na K122 i zmiękcz lądowanie wzorcowego skoku. Wzorcowy skok nadal ląduje między K i HS na każdej skoczni, także na gigantach.
- **Noty i pilot:** odliczenia za chwianie i odjazd, rywale balansują po lądowaniu i czasem upadają.
- **Asysta:** nowa domyślna wartość ok. 0,1–0,15. Zapis gracza, który nigdy nie ruszył suwaka, przechodzi na nową wartość.

## Kryteria odbioru

- Progi na Kruczej Grani, 200 ziaren, domyślna asysta, zapisane jako testy:
  - bezbłędny gracz: najwyżej 2% upadków;
  - rywale: 1–3%;
  - bierny w locie: co najmniej 90% (na K65 co najmniej 50%);
  - lądowanie wciśnięte 0,16 s przed ziemią: co najmniej 40%;
  - bierny na odjeździe po uderzeniu powyżej 2,5 m: co najmniej 50%;
  - brak wybicia: skok krótszy o co najmniej 25%.
- Asysta 1 nadal pozwala początkującemu dolecieć i wylądować.
- Obecne testy fizyki przechodzą. Jeśli któryś opisuje zachowanie, które celowo zmieniasz, opisz to w raporcie przed zmianą testu.

## Sprawdzenie

- `npm test`, `npm run risk`, `npm run balance` przed i po, z tabelą w raporcie.
- 20 skoków w przeglądarce na K122 z myszy i klawiatury (bot może pomóc). Opisz pięć upadków jednym zdaniem: co gracz zrobił źle i czy było to widać.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/10-ryzyko-odjazd-feel`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/10.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
