# 51. Cztery zwykłe skocznie

**Etap:** E4 Pozostałe skocznie, fala B. **Zależy od:** 50 (Wygląd skoczni jako dane).

Wszystko poniżej linii to gotowy prompt dla agenta.

---

Pracujesz nad Halnym, przeglądarkową grą o skokach narciarskich (repo `ogwerset/halny`, Three.js i Vite). Masz do zrobienia jedno zadanie: **Cztery zwykłe skocznie**.

Najpierw przeczytaj w całości: `docs/KIERUNEK.md`, `docs/INTERFEJSY.md`, `docs/STAN.md` i to zadanie. Potem kod plików z listy i raporty zadań, od których zależysz (`docs/raporty/`).

## Cel

Doprowadzić Mgławy Żleb, Sørholm, Monte Ceniza i Wielki Orlik do jakości Kruczej Grani, każdą z własnym charakterem.

## Co wiadomo

- Zaczynaj od opisów zaakceptowanych w zadaniu 50.
- Punkty wyjścia: mglisty poranek w świerkach, zatoka i zorza, kaldera o zmierzchu, wielki mamut w pełnym słońcu.
- Dzień jest najtrudniejszy: nic nie chowa się w mroku. Zrób Wielkiego Orlika na końcu.

## Twoje pliki

- `src/game/looks/mglawy-zleb.js`
- `src/game/looks/sorholm.js`
- `src/game/looks/monte-ceniza.js`
- `src/game/looks/wielki-orlik.js`
- `public/assets/mglawy-zleb/`
- `public/assets/sorholm/`
- `public/assets/monte-ceniza/`
- `public/assets/wielki-orlik/`
- `docs/raporty/51.md` (nowy raport z zadania)

Pliki innych zadań możesz czytać, ale ich nie zmieniaj. Jeśli potrzebujesz zmiany poza listą, opisz ją w raporcie i zostaw u siebie wersję, która działa bez niej.

## Zrób

- Jedna skocznia naraz: opis, światło, otoczenie, element charakterystyczny, dźwięk otoczenia, kadry, budżet.
- Zmiany tylko w plikach danych i zasobach. Brak w silniku świata zgłoś w raporcie, nie obchodź go.
- Sprawdź czytelność skoczka i cienia na każdej skoczni, szczególnie w mgle i na białym śniegu w słońcu.

## Kryteria odbioru

- Osiem kadrów wzorcowych na skocznię, bez błędów wizualnych.
- Budżet spełniony na każdej skoczni.
- Osoba, która widziała opisy, bezbłędnie dopasowuje zrzuty do nazw.

## Sprawdzenie

- `npm run shots` i `npm run budget` na czterech skoczniach.
- Plansza czterech panoram obok Kruczej Grani.

## Zasady

- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń. Nie przenoś z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Realizm opieraj na prawdziwych skokach: danych, przepisach, nagraniach i publikacjach.
- Zasoby tylko własne albo na licencji, która pozwala na publiczną grę. Każdy plik ma wpis w `ZRODLA.json` swojego katalogu. Bez prawdziwych marek, nazwisk i godeł.
- `src/core` nie zna grafiki, a grafika nie wpływa na wynik skoku. Umów z INTERFEJSY.md nie zmieniaj.
- Testów nie wyłączaj ani nie rozluźniaj, żeby przeszły. Jeśli test opisuje zachowanie, które to zadanie celowo zmienia, uzasadnij to w raporcie.
- FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej. Podawaj budżety i czas JS, a brak pomiaru na prawdziwym sprzęcie nazwij wprost.
- Wszystkie teksty dla gracza po polsku. Kod w stylu obecnego: małe moduły, bez zbędnych zależności.
- Pracuj na gałęzi, którą dostałeś, a jeśli żadnej nie dostałeś, na `zadanie/51-cztery-zwykle-skocznie`. Rób commity i push. Pull requesta otwórz tylko na wyraźną prośbę.

## Raport

W `docs/raporty/51.md`, najwyżej jedna strona: co zrobione, wynik każdego kryterium (spełnione, niespełnione, niesprawdzone) z liczbą lub zrzutem, co jest słabe, jakich zmian potrzebujesz od innych. „Gotowe” piszesz tylko o tym, co sprawdziłeś. W odpowiedzi pokaż kadry przed i po.
