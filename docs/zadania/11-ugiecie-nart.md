# 11. Ugięcie nart

**Etap:** E1 Krucza Grań w docelowej jakości, fala A. **Zależy od:** 02 (Narzędzia sprawdzania).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Ugięcie nart**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Policzyć sprężyste ugięcie dziobu i tyłu każdej narty, żeby narty żyły w torach, przy wybiciu, w locie i przy lądowaniu, a ich drżenie ostrzegało o utracie równowagi.

## Co wiadomo

- Dziś narty to sztywny prostopadłościan 2,45 m i osobny klocek dziobu.
- Decyzja: model ugięcia jest w rdzeniu, ale działa w jedną stronę. Czyta stan skoku i niczego w nim nie zmienia, dzięki czemu nie trzeba stroić od nowa skoczni i rywali.
- Publicznych pomiarów ugięcia nart skokowych w locie nie znaleźliśmy. Są badania sztywności i częstotliwości drgań nart w laboratorium (`docs/ZRODLA.md`). Wielkość efektu stroimy z nagrań.
- Zadanie 10 równolegle dodaje pola `load` i `balance`. Do tego czasu przyjmuj, że może ich nie być, i licz obciążenie sam z prędkości, łuku rozbiegu i `impact`.

## Twoje pliki

- `src/core/ski.js`
- `tests/ski.test.js`
- `docs/raporty/11.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Każdy koniec narty to tłumiony oscylator: masa, sztywność, tłumienie. Tył sztywniejszy od dziobu. Parametry w jednym obiekcie na górze pliku, z jednostkami.
- Wymuszenia: nacisk w łuku rozbiegu i nierówności lodu, impuls wybicia i odciążenie za progiem, napór powietrza zależny od prędkości i kąta natarcia, turbulencja rosnąca z utratą równowagi, uderzenie przy lądowaniu (najpierw tyły).
- Lewa i prawa narta różnią się fazą szumu, przy telemarku też obciążeniem. Szum jest deterministyczny, z funkcji czasu, nie z `Math.random`.
- Zakres startowy: w locie 2–6 cm na dziobie, przy twardym lądowaniu do 15 cm. Twardy limit, żeby narta nie wygięła się w łuk.
- Krok 240 Hz ma być stabilny także przy skrajnych prędkościach i wietrze.

## Kryteria odbioru

- Skok z `stepSki` i bez niego daje identyczny wynik (test).
- Po ustaniu wymuszenia drganie gaśnie poniżej 10% w czasie do 0,6 s.
- Drżenie dziobów przy `balance` 0,7 jest co najmniej trzy razy większe niż w stabilnym locie.
- Przy lądowaniu szczyt ugięcia rośnie z `impact`, a tył reaguje przed dziobem.
- Brak NaN i przekroczenia limitu dla prędkości do 70 m/s.
- Koszt poniżej 0,1 ms na klatkę.

## Sprawdzenie

- `npm test`.
- Wykres ugięcia w czasie dla pełnego skoku na K122 (PNG w raporcie): dziób i tył, z zaznaczonym progiem i lądowaniem.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/11-ugiecie-nart`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/11.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
