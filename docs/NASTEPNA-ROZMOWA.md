# Od czego zacząć następnym razem

Nocna lista i siedem uwag z 25.12.2026 są zrobione, opisuje je [raport 30](raporty/30.md). Ten plik ma prompt na kolejną rozmowę, listę do sprawdzenia i rzeczy, których nie warto odkrywać drugi raz.

```text
Pracujemy dalej nad Halnym, moją przeglądarkową grą o skokach narciarskich (repo ogwerset/halny, Three.js i Vite). Aktualna wersja jest na main i pod linkiem: https://claude.ai/artifact/DqVQHFL8YmcGzfW7zc7ckf

Przeczytaj docs/NASTEPNA-ROZMOWA.md, docs/STAN.md, docs/KIERUNEK.md i docs/raporty/30.md, a docs/INTERFEJSY.md przed budowaniem.

Moje uwagi po graniu: [wklej]. Są ważniejsze niż mapa.

ZASADY
- Porównuj z prawdziwym zdjęciem albo nagraniem, zanim mi coś pokażesz, i sam mów, co odstaje. Po dwóch rundach poprawek bez efektu zostaw to i napisz wprost, czego nie da się tak osiągnąć.
- Patrz na grę tak jak ja: kamera gracza, komputer i telefon w pionie. Zielone testy to za mało.
- Realizm to tekstury, ruch, detale i ujęcia, a nie kolejne postacie.
- Halny to osobna gra. Z Deluxe Ski Jump nic nie przenosimy. Zasoby tylko własne albo na wolnej licencji, ze spisem w docs/ZRODLA.md. Bez prawdziwych marek. Zawodnicy mają prawdziwe flagi krajów i nazwiska podobne do prawdziwych (decyzja Adama z 25.12.2026).
- Nic nie kupuj i nie pobieraj modeli beze mnie. Robisz sam, bez dzielenia między agentów.
- Testów nie wyłączaj ani nie rozluźniaj.
- Budżet: na high 200 wywołań rysowania i 1,5 mln trójkątów z cieniami, na low 100 i 400 tys.
- Bez PR i bez wrzucania na hosting, dopóki nie poproszę.

Pisz po polsku, na „ty”, krótko i konkretnie.
```

## Co sprawdzić w grze

- **Lot:** pięć skoków pod rząd na Kruczej Grani. Przejście z najazdu, V bez krzyżowania i migotania, kładzenie się na narty strzałką w górę.
- **Za wczesna spacja:** puść ją w połowie najazdu, skoczek ma się przewrócić i spaść z progu.
- **Wiatr:** linie w powietrzu przy podmuchu pod narty i w plecy (klawisz V zmienia wiatr na treningu).
- **Lodospad:** rozbieg i zeskok z bliska.
- **Twarz:** belka od przodu i powtórka po lądowaniu.
- **Konkurs:** nazwiska, flagi i sponsorzy na bandach i plastronach.
- **Dźwięk:** cały skok ze słuchawkami, bo tego z chmury nie da się ocenić.
- **Mac:** „Zmierz płynność” w Ustawieniach, potem aplikacja z [mac/README.md](../mac/README.md).

## Kandydaci na dalszy ciąg

- **Z uwag Adama, zapisane na później:** czytelne przełączniki symulacja/arcade i prosty/trudny, czystszy interfejs bez nakładania.
- **Spiker i trybuny,** które wiedzą, o co toczy się skok (zadanie 42).
- **Podium** po konkursie i pucharze (reszta zadania 41).
- **Słabsze laptopy** po pomiarze na Macu (zadanie 60).
- **Trybuny z bliska:** dziś to płaskie obrazki.

## Dla Claude: czego nie sprawdzać drugi raz

- **Wikimedia:** API i pobieranie zdjęć z Commons odmawiają z tego środowiska (za dużo zapytań). Działają miniatury filmów z `i.ytimg.com`. Same filmy na YouTube proszą o logowanie, nie obchodź tego. Oprawa zegarów powstała więc z małych miniatur, a nie z filmu, dlatego zrzut albo kadr od Adama jest wart więcej niż kolejna runda na wyczucie.
- **ambientCG:** serwer z plikami jest zablokowany przez sieć środowiska. Poly Haven działa.
- **Przepisy FIS:** `assets.fis-ski.com` i załączniki z `www.fis-ski.com/DB/v2/download/` działają z tego środowiska. `medias4.fis-ski.com` i starsze adresy `www.fis-ski.com/DB/pdf/` oddawały błąd 502.
- **Publikacje o skokach:** `pmc.ncbi.nlm.nih.gov` i `congress.cimne.com` działają. `cds.cern.ch` oddaje stronę sprawdzającą przeglądarkę zamiast pliku, nie obchodź tego. Najważniejsze liczby są już w ZRODLA.md.
- **MakeHuman:** paczka npm `ara3d` została zablokowana zabezpieczeniem. Nie szukaj obejścia. Jeśli baza MakeHuman miałaby wrócić, najpierw zgoda Adama.
- **Blender:** `pip install -r tools/blender/requirements.txt` w osobnym środowisku Pythona, potem `python tools/blender/skoczek.py`, ok. 10 s. Po zmianie póz w grze najpierw `node tools/pozy.mjs` i `python tools/blender/skoczek/faldy.py`, ok. 5 minut (z `--kroj` ok. 7). Gotowe pozy z poprzedniego układania leżą w `$TMPDIR`, wtedy `--mapy` trwa pół minuty.
- **Paczka Human Base Meshes:** nie trzeba jej pobierać drugi raz, ciało leży w `tools/blender/skoczek/czlowiek.npz`. Licencja CC0 sprawdzona w środku pliku.
- **Światło w fałdach:** kierunki powierzchni w kluczach kształtu muszą być policzone w zgiętej pozie (`normalne.py`). Eksport z Blendera liczy je w pozie spoczynkowej i robi czarne plamy.
- **Świerki od nowa:** pobierz skan z Poly Haven, potem `tools/blender/swierk.py` i `swierk_atlas.py`. Tekstury śniegu i skoczni: `tools/tekstury.py`.
- **Model „3D Male Base” z biblioteki Godota:** odpada, to prosta siatka low-poly. Szczegóły w ZRODLA.md.
- **Wersja pod linkiem:** to `out/halny.html` z `npm run plik`. Strona blokuje `fetch()` i WebAssembly, dlatego `assets.js` czyta wbudowane pliki bez nich.
- **Kupny model skoczka:** licencje sklepów wymagają zwykle, żeby gracz nie mógł wyjąć modelu z gry. W przeglądarce plik trafia do gracza, więc przed zakupem trzeba pisemnej zgody sprzedawcy.
- **Aplikacja na Maca bez Maca:** składnię i typy sprawdza Swift z obrazu Docker `swift:6.0` (biblioteki Apple jako atrapy), a grę pod adresem `halny://` WebKitGTK z pakietu `gir1.2-webkit2-4.1` w `xvfb`. Samego Xcode nic tu nie zastąpi.
- **FPS z chmury nic nie znaczy.** Prawdziwy pomiar to „Zmierz płynność” w Ustawieniach na Macu Adama.
- **Publikacje z PMC w paczce S3:** Adam odrzucił to pobranie. Nie ponawiaj, liczby do lotu są w ZRODLA.md i w `tests/flight.test.js`.
- **Sterowanie sprawdzaj człowiekiem, nie botem:** gracze „klawiatura” w `tools/players.mjs` idą tą samą drogą co klawisz. Bot z `pilot.js` omija `hands.js` i nie zauważy zepsutego klawisza.
- **Budżet na niskiej jakości:** na Kruczej Grani 72 ze 100 wywołań i 356 z 400 tys. trójkątów. Zapas jest w wywołaniach, w trójkątach prawie go nie ma.
- **Skoczek w Blenderze:** po zmianie proporcji w `cialo.py` trzeba poprawić `onCut` w `cloth.js` i `REST` w `ragdoll.js`. Pilnuje tego test. `tools/blisko.mjs` pokazuje sam kształt, a materiał dopiero `tools/zblizenie.mjs`.
- **Pełna gra z pliku** (klawiaturą, w czasie rzeczywistym) musi iść sama. Puszczona obok innych renderów nie zdąży i udaje błąd.
- **Fizyka lotu i przeliczniki:** po każdej zmianie w `aero.js` albo `tuning.js` policz `SHEET` od nowa przez `node tools/przeliczniki.mjs`.
- **Klatki z nagrań:** `*.us.archive.org` jest zablokowany, więc `archive.org` pokazuje opis, ale nie oddaje filmu. Zostają miniatury z `i.ytimg.com`.
