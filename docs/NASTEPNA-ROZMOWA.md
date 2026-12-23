# Prompt na kolejną rozmowę

Uzupełnij nawiasy i wklej całość jako pierwszą wiadomość w nowej rozmowie przy tym repo.

```text
Pracujemy dalej nad Halnym, moją przeglądarkową grą o skokach narciarskich (repo ogwerset/halny, Three.js i Vite).

START
- Aktualna wersja gry jest na main.
- Przeczytaj w całości: docs/STAN.md, docs/ROADMAP.md (część „Gdzie jesteśmy”, „Następny krok” i „Decyzje”), docs/KIERUNEK.md, docs/INTERFEJSY.md i raporty 24-29 w docs/raporty/.
- Odpal grę i zrób kadry startowe, żebyśmy mieli „przed”.

MOJE DECYZJE
- Styl menu i belek z wynikami: [A arkusz / B tablice / C telegazeta], uwagi: [...]
- Odklejki do dopracowania (numery z docs/raporty/26-odklejki.jpg): [...], do wywalenia: [...]
- Pomiar płynności z Ustawień: [wklej wynik]

MOJA OCENA PO GRANIU
- Sterowanie proste i trudne: [...]
- Fizyka lotu, lądowania i upadków: [...]
- Wygląd skoczka i skoczni: [...]
- Dźwięk: [...]

KOLEJNOŚĆ
1. Poprawki z mojej oceny. Jeśli pomiar pokazuje poniżej 60 klatek, płynność idzie pierwsza.
2. Wybrany styl we wszystkich ekranach: menu, wynik, tabela, ustawienia, pauza, edytor wiatru. Zegary w trakcie skoku tylko tyle, żeby do niego pasowały.
3. Wybrane odklejki dopracowane.
4. Kibice (zadanie 18) i to, co zostało z 14, 19, 20 i 22.
5. Pokaż przed i po, w ruchu. STOP i czekasz na moją ocenę.

ZASADY
- Porównuj z prawdziwym zdjęciem albo nagraniem, zanim mi coś pokażesz. Sam mów, co odstaje. Po dwóch rundach poprawek bez efektu zatrzymaj się i powiedz wprost, czego nie da się tak osiągnąć.
- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń z gry, ale nie przenosimy z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Zasoby tylko własne albo na licencji, która na to pozwala, ze spisem w docs/ZRODLA.md. Zdjęć referencyjnych nie wrzucaj do repo. Bez prawdziwych marek.
- Nic nie kupuj i nie pobieraj modeli beze mnie. Robisz sam, bez dzielenia między agentów, dopóki się nie zgodzę.
- Testów nie wyłączaj ani nie rozluźniaj. Przed końcem: npm test, npm run build, npm run controls, npm run cup, npm run budget na wszystkich skoczniach.
- Budżet: na high 200 wywołań rysowania i 1,5 mln trójkątów z cieniami, na low 100 i 400 tys. Ma działać płynnie na MacBooku M1.
- Commity i push na bieżąco, raport do docs/raporty/, roadmapa aktualna. Bez PR, dopóki nie poproszę.
- Na koniec zaktualizuj grę pod tym samym linkiem: https://claude.ai/artifact/DqVQHFL8YmcGzfW7zc7ckf

Pisz po polsku, na „ty”, krótko i konkretnie.
```

## Dla Claude: czego nie sprawdzać drugi raz

- **Wikimedia:** API i pobieranie zdjęć z Commons odmawiają z tego środowiska (za dużo zapytań). Działają miniatury filmów z `i.ytimg.com`. Same filmy na YouTube proszą o logowanie, nie obchodź tego.
- **ambientCG:** serwer z plikami jest zablokowany przez sieć środowiska. Poly Haven działa.
- **Przepisy FIS:** `assets.fis-ski.com` i załączniki z `www.fis-ski.com/DB/v2/download/` działają z tego środowiska. `medias4.fis-ski.com` i starsze adresy `www.fis-ski.com/DB/pdf/` oddawały błąd 502.
- **Publikacje o skokach:** `pmc.ncbi.nlm.nih.gov` i `congress.cimne.com` działają. `cds.cern.ch` oddaje stronę sprawdzającą przeglądarkę zamiast pliku, nie obchodź tego. Najważniejsze liczby są już w ZRODLA.md.
- **MakeHuman:** paczka npm `ara3d` została zablokowana zabezpieczeniem. Nie szukaj obejścia. Jeśli baza MakeHuman miałaby wrócić, najpierw zgoda Adama.
- **Blender:** `pip install -r tools/blender/requirements.txt` w osobnym środowisku Pythona, potem `python tools/blender/skoczek.py`, ok. 10 s. Po zmianie póz w grze najpierw `node tools/pozy.mjs` i `python tools/blender/skoczek/faldy.py`, ok. 35 s.
- **Paczka Human Base Meshes:** nie trzeba jej pobierać drugi raz, ciało leży w `tools/blender/skoczek/czlowiek.npz`. Licencja CC0 sprawdzona w środku pliku.
- **Światło w fałdach:** kierunki powierzchni w kluczach kształtu muszą być policzone w zgiętej pozie (`normalne.py`). Eksport z Blendera liczy je w pozie spoczynkowej i robi czarne plamy.
- **Świerki od nowa:** pobierz skan z Poly Haven, potem `tools/blender/swierk.py` i `swierk_atlas.py`. Tekstury śniegu i skoczni: `tools/tekstury.py`.
- **Model „3D Male Base” z biblioteki Godota:** odpada, to prosta siatka low-poly. Szczegóły w ZRODLA.md.
- **Wersja pod linkiem:** to `out/halny.html` z dopisanym `<meta name="claude:search">` po `<title>`. Strona blokuje `fetch()` i WebAssembly, dlatego `assets.js` czyta wbudowane pliki bez nich.
- **Kupny model skoczka:** licencje sklepów wymagają zwykle, żeby gracz nie mógł wyjąć modelu z gry. W przeglądarce plik trafia do gracza, więc przed zakupem trzeba pisemnej zgody sprzedawcy.
- **FPS z chmury nic nie znaczy.** Prawdziwy pomiar to „Zmierz płynność” w Ustawieniach na Macu Adama.
- **Publikacje z PMC w paczce S3:** Adam odrzucił to pobranie. Nie ponawiaj, liczby do lotu są w ZRODLA.md i w `tests/flight.test.js`.
- **Plansze menu:** kroje Arimo, Barlow Condensed i VT323 (wszystkie OFL) pobrane z npm tylko do plansz. W grze ich nie ma, wybrany trzeba dołożyć do `src/game/ui/pismo/` ze wpisem w `ZRODLA.json`.
- **Budżet na niskiej jakości jest prawie wykorzystany:** 99 ze 100 wywołań. Nowe rzeczy sklejaj z istniejącymi siatkami.
