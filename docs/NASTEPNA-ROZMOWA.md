# Prompt na kolejną rozmowę

Wklej całość jako pierwszą wiadomość w nowej rozmowie przy tym repo. Nawiasy uzupełnij albo wyślij uwagi później, w kolejnych wiadomościach.

```text
Pracujemy dalej nad Halnym, moją przeglądarkową grą o skokach narciarskich (repo ogwerset/halny, Three.js i Vite). Aktualna wersja jest na main i pod linkiem: https://claude.ai/artifact/DqVQHFL8YmcGzfW7zc7ckf

Ta rozmowa ma cztery kroki. Nie przeskakuj żadnego.

KROK 1. PRZYGOTUJ SIĘ
- Przeczytaj w całości: docs/STAN.md, docs/ROADMAP.md, docs/KIERUNEK.md, docs/NASTEPNA-ROZMOWA.md (część „Dla Claude”) i raporty 18, 21 i 24-29 w docs/raporty/. docs/INTERFEJSY.md dopiero przed budowaniem.
- Odpal grę i zrób kadry „przed”.
- Odpisz jednym zdaniem, że jesteś gotowy. Nic jeszcze nie zmieniaj w kodzie.

KROK 2. ZBIERAJ MÓJ FEEDBACK
- Będę wrzucał uwagi na bieżąco, chaotycznie, ze zrzutami i nagraniami. Czasem zaczną się od BLOKER, BRZYDKIE albo POMYSŁ.
- Niczego nie poprawiaj w trakcie. Odpowiadaj jednym zdaniem: jak rozumiesz uwagę. Pytaj tylko, gdy może znaczyć dwie różne rzeczy.
- Uwagi, które już masz:
  - BRZYDKIE: zegary w stylu FIS 2001/02.
  - BRZYDKIE: telegazeta w menu, ustawieniach i edytorze wiatru jest mało czytelna.
- Moje pierwsze uwagi: [wklej tu albo wyślij w kolejnych wiadomościach]
- Pomiar płynności z Ustawień: [wklej wynik]

KROK 3. PO SŁOWACH „KONIEC TESTÓW” ZAPROPONUJ KOLEJNĄ WERSJĘ
- Odtwórz u siebie każdą uwagę, którą się da. Napisz, z czego wynika. Oddziel to, co sprawdzone, od domysłów.
- Połącz moje uwagi z tym, co zostało na roadmapie. Jeśli uwaga i zadanie z mapy to ten sam problem, zrób z nich jedno.
- Zaproponuj JEDNĄ wersję, nie listę wszystkiego:
  - co wchodzi i w jakiej kolejności: blokery, płynność poniżej 60 klatek, wygląd, nowe rzeczy
  - po czym poznam, że każda rzecz jest skończona
  - co świadomie zostaje na później i dlaczego
  - co byś wyrzucił albo zrobił inaczej niż ja
  - najwyżej trzy decyzje, których potrzebujesz ode mnie, każda z twoją rekomendacją
- Zegary i telegazeta: najpierw po dwa-trzy warianty na obrazku, zrobione na prawdziwych kadrach z gry, na komputer i telefon. Kod dopiero po moim wyborze.
- Zapisz propozycję w docs/ROADMAP.md jako czekającą na akceptację. STOP, czekasz na moje „ok”.

KROK 4. PO MOIM „OK” ZBUDUJ
- Rób po kolei, commituj i wypychaj po każdej skończonej części, na swoją gałąź i na main, tylko do przodu.
- Na koniec: npm test, npm run build, npm run controls, npm run cup, npm run budget na wszystkich skoczniach, raport w docs/raporty/, aktualna roadmapa i gra pod tym samym linkiem.
- Pokaż przed i po, w ruchu. Potem krótka lista, co mam sprawdzić.

ZASADY
- Porównuj z prawdziwym zdjęciem albo nagraniem, zanim mi coś pokażesz, i sam mów, co odstaje. Po dwóch rundach poprawek bez efektu zatrzymaj się i powiedz wprost, czego nie da się tak osiągnąć.
- Patrz na grę tak jak ja: kamera gracza, komputer i telefon w pionie. Zielone testy to za mało.
- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla wrażeń z gry, ale nic z niego nie przenosimy: kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Zasoby tylko własne albo na licencji, która na to pozwala, ze spisem w docs/ZRODLA.md. Moich zrzutów z transmisji i zdjęć referencyjnych nie wrzucaj do repo. Bez prawdziwych marek i flag państw.
- Nic nie kupuj i nie pobieraj modeli beze mnie. Robisz sam, bez dzielenia między agentów, dopóki się nie zgodzę.
- Testów nie wyłączaj ani nie rozluźniaj. Jak celowo zmieniasz zachowanie gry, napisz w raporcie, który test się zmienił i dlaczego.
- Budżet: na high 200 wywołań rysowania i 1,5 mln trójkątów z cieniami, na low 100 i 400 tys. Ma działać płynnie na MacBooku M1.
- Gra stanie na moim serwerze, nie musi być jednym plikiem i może być cięższa. Bez PR i bez wrzucania na hosting, dopóki nie poproszę.

Pisz po polsku, na „ty”, krótko i konkretnie.
```

## Dla Claude: czego nie sprawdzać drugi raz

- **Wikimedia:** API i pobieranie zdjęć z Commons odmawiają z tego środowiska (za dużo zapytań). Działają miniatury filmów z `i.ytimg.com`. Same filmy na YouTube proszą o logowanie, nie obchodź tego. Oprawa zegarów powstała więc z małych miniatur, a nie z filmu, dlatego zrzut albo kadr od Adama jest wart więcej niż kolejna runda na wyczucie.
- **ambientCG:** serwer z plikami jest zablokowany przez sieć środowiska. Poly Haven działa.
- **Przepisy FIS:** `assets.fis-ski.com` i załączniki z `www.fis-ski.com/DB/v2/download/` działają z tego środowiska. `medias4.fis-ski.com` i starsze adresy `www.fis-ski.com/DB/pdf/` oddawały błąd 502.
- **Publikacje o skokach:** `pmc.ncbi.nlm.nih.gov` i `congress.cimne.com` działają. `cds.cern.ch` oddaje stronę sprawdzającą przeglądarkę zamiast pliku, nie obchodź tego. Najważniejsze liczby są już w ZRODLA.md.
- **MakeHuman:** paczka npm `ara3d` została zablokowana zabezpieczeniem. Nie szukaj obejścia. Jeśli baza MakeHuman miałaby wrócić, najpierw zgoda Adama.
- **Blender:** `pip install -r tools/blender/requirements.txt` w osobnym środowisku Pythona, potem `python tools/blender/skoczek.py`, ok. 10 s. Po zmianie póz w grze najpierw `node tools/pozy.mjs` i `python tools/blender/skoczek/faldy.py`, ok. 35 s.
- **Paczka Human Base Meshes:** nie trzeba jej pobierać drugi raz, ciało leży w `tools/blender/skoczek/czlowiek.npz`. Licencja CC0 sprawdzona w środku pliku.
- **Światło w fałdach:** kierunki powierzchni w kluczach kształtu muszą być policzone w zgiętej pozie (`normalne.py`). Eksport z Blendera liczy je w pozie spoczynkowej i robi czarne plamy.
- **Świerki od nowa:** pobierz skan z Poly Haven, potem `tools/blender/swierk.py` i `swierk_atlas.py`. Tekstury śniegu i skoczni: `tools/tekstury.py`.
- **Model „3D Male Base” z biblioteki Godota:** odpada, to prosta siatka low-poly. Szczegóły w ZRODLA.md.
- **Wersja pod linkiem:** to `out/halny.html` z `npm run plik`. Strona blokuje `fetch()` i WebAssembly, dlatego `assets.js` czyta wbudowane pliki bez nich.
- **Kupny model skoczka:** licencje sklepów wymagają zwykle, żeby gracz nie mógł wyjąć modelu z gry. W przeglądarce plik trafia do gracza, więc przed zakupem trzeba pisemnej zgody sprzedawcy.
- **FPS z chmury nic nie znaczy.** Prawdziwy pomiar to „Zmierz płynność” w Ustawieniach na Macu Adama.
- **Publikacje z PMC w paczce S3:** Adam odrzucił to pobranie. Nie ponawiaj, liczby do lotu są w ZRODLA.md i w `tests/flight.test.js`.
- **Sterowanie sprawdzaj człowiekiem, nie botem:** gracze „klawiatura” w `tools/players.mjs` idą tą samą drogą co klawisz. Bot z `pilot.js` omija `hands.js` i nie zauważy zepsutego klawisza.
- **Budżet na niskiej jakości jest prawie wykorzystany:** 99 ze 100 wywołań. Nowe rzeczy sklejaj z istniejącymi siatkami.
