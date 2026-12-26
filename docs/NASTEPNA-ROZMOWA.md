# Od czego zacząć następnym razem

Uwagi z 25.12 opisuje [raport 31](raporty/31.md), a z ostatniego dnia, 26.12.2026, [raport 32](raporty/32.md). Wszystkie są zrobione. Adam odebrał wygląd i fizykę jako wersję 1.0, jest na `main` i pod linkiem. Potem doszedł nowy dźwięk według jego uwag ([raport 33](raporty/33.md)), czeka na odsłuch. Po nim, na słowo Adama: hosting (62) i multiplayer. Ten plik ma prompt na kolejną rozmowę, listę do sprawdzenia i rzeczy, których nie warto odkrywać drugi raz.

```text
Pracujemy dalej nad Halnym, moją przeglądarkową grą o skokach narciarskich (repo ogwerset/halny, Three.js i Vite). Najnowsza wersja jest na main, link do grania: https://claude.ai/artifact/DqVQHFL8YmcGzfW7zc7ckf

Przeczytaj docs/NASTEPNA-ROZMOWA.md, docs/STAN.md, docs/KIERUNEK.md i docs/raporty/33.md, a docs/INTERFEJSY.md przed budowaniem.

Moje uwagi po graniu: [wklej]. Są ważniejsze niż mapa.

ZASADY
- Porównuj z prawdziwym zdjęciem albo nagraniem, zanim mi coś pokażesz, i sam mów, co odstaje. Po dwóch rundach poprawek bez efektu zostaw to i napisz wprost, czego nie da się tak osiągnąć.
- Patrz na grę tak jak ja: kamera gracza, komputer i telefon w pionie. Zielone testy to za mało.
- Realizm to tekstury, ruch, detale i ujęcia, a nie kolejne postacie.
- Halny to osobna gra. Z Deluxe Ski Jump nic nie przenosimy. Zasoby tylko własne albo na wolnej licencji, ze spisem w docs/ZRODLA.md. Bez prawdziwych marek. Zawodnicy mają prawdziwe flagi krajów i nazwiska podobne do prawdziwych (decyzja Adama z 25.12.2026).
- Nic nie kupuj i nie pobieraj modeli beze mnie. Pracę możesz dzielić między agentów.
- Testów nie wyłączaj ani nie rozluźniaj.
- Budżet: na high 200 wywołań rysowania i 1,5 mln trójkątów z cieniami, na low 100 i 400 tys.
- Bez PR i bez wrzucania na hosting, dopóki nie poproszę.

Pisz po polsku, na „ty”, krótko i konkretnie.
```

## Co sprawdzić w grze

- **Płynność:** „Zmierz płynność” w Ustawieniach na iPhonie i na Macu, najpierw patrz na linię „bez rysowania”. Potem przełącz w menu kilka skoczni pod rząd, najlepiej z dziennej na nocną. Tego z chmury nie da się ocenić.
- **Upadek:** Krucza Grań, własny wiatr „Kafar”, kamera z boku, potem powtórka. Czy uderzenie jest płynne i czy narty łamią się wiarygodnie.
- **Nowe skocznie:** Zajęcza Górka, Hutniczy Garb, Yukimine, Velika Senca.
- **Kamery:** Reżyser na trzech różnych skokach, Wieża TV i Z zeskoku.
- **Sylwetka:** rozbieg i lot z przodu, czy skoczek nie jest już za chudy.
- **Arcade:** Przepaść albo Lodospad, salto + Q albo E w trakcie, potem F.
- **Puchar:** wybór skoczni, zielona linia prowadzenia i choć jeden konkurs do końca, z podium i klasyfikacją.
- **Lądowanie:** Przepaść albo mocny wiatr w górę, czy przysiad jest dość głęboki.
- **Jodełki:** z oczu skoczka i z boku, czy wyglądają jak w telewizji.
- **Dźwięk, na słuchawkach:** cisza w menu. Potem po jednym skoku na Kruczej Grani, Zajęczej Górce, Yukimine i Lodospadzie: czy różnią się od pierwszej sekundy. Konkurs do końca: czy trybuny cieszą się z prowadzenia. Upadek: cisza i brawa na pocieszenie. Czy „ziii” na Velikiej Sency brzmi jak ludzie.

## Kandydaci na dalszy ciąg

- **Okolica w locie z boku:** domy, trasa i światła za przerzedzonym lasem, bo dziś tło to prawie sam las. To najbardziej widoczna luka.
- **Miasta nocą:** więcej świateł pod Yukimine, więcej rodzajów domów i aut.
- **Spiker i muzyka** z nagrań od Adama (zadanie 42). Trybuny już wiedzą, o co toczy się skok.
- **Plansze:** zdjęcie zawodnika z gry, rekord życiowy, plansza sędziów.
- **Teleobiektyw** przy najmocniejszych uderzeniach i dźwig na gigantach.
- **Strój w ruchu:** zagniecenia przy kolanie i w pachwinie na rozbiegu, drżenie materiału od pędu.
- **Trybuny z bliska:** dziś to płaskie obrazki.
- **Słabsze laptopy** po pomiarze na Macu (zadanie 60).

## Dla Claude: czego nie sprawdzać drugi raz

- **Dźwięk bez uszu:** `node tools/sluch.mjs --hill id --konkurs 1` nagrywa skok do WAV, a `--menu 1` dokłada powrót do menu. Patrz na spektrogram nad medianą pasma, bo średnie widmo nie pokazuje rytmu klaskania ani trąbek.
- **Nagrania CC0, które da się stąd pobrać:** ESC-50 z GitHuba i paczka npm `game-sound-effects`, bierze je `tools/dzwiek_miejsca.py pobierz`. `Ohhh_ahhh.ogg` z Commons nie wchodzi (za dużo zapytań), więc `ciag.mp3` i `jek.mp3` zostaw, jak są.
- **Wikimedia:** API i pobieranie zdjęć z Commons odmawiają z tego środowiska (za dużo zapytań). Działają miniatury filmów z `i.ytimg.com`. Same filmy na YouTube proszą o logowanie, nie obchodź tego. Oprawa zegarów powstała więc z małych miniatur, a nie z filmu, dlatego zrzut albo kadr od Adama jest wart więcej niż kolejna runda na wyczucie.
- **ambientCG:** serwer z plikami jest zablokowany przez sieć środowiska. Poly Haven działa.
- **Przepisy FIS:** `assets.fis-ski.com` i załączniki z `www.fis-ski.com/DB/v2/download/` działają z tego środowiska. `medias4.fis-ski.com` i starsze adresy `www.fis-ski.com/DB/pdf/` oddawały błąd 502.
- **Publikacje o skokach:** `pmc.ncbi.nlm.nih.gov` i `congress.cimne.com` działają. `cds.cern.ch` oddaje stronę sprawdzającą przeglądarkę zamiast pliku, nie obchodź tego. Najważniejsze liczby są już w ZRODLA.md.
- **MakeHuman:** paczka npm `ara3d` została zablokowana zabezpieczeniem. Nie szukaj obejścia. Jeśli baza MakeHuman miałaby wrócić, najpierw zgoda Adama.
- **Blender:** `pip install -r tools/blender/requirements.txt` w osobnym środowisku Pythona, potem `python tools/blender/skoczek.py`, ok. 10 s. Po zmianie póz w grze najpierw `node tools/pozy.mjs`, potem `python tools/blender/skoczek/faldy.py --poza lot` i to samo z `dojazd`, na końcu `--mapy` i `skoczek.py`, razem ok. 2 minut. Bez tego strój jest ułożony na starej pozie i robi dołki przy barku. Pełne układanie z `--kroj` trwa ok. 4 minut. Pozy z poprzedniego układania leżą w `$TMPDIR`.
- **Paczka Human Base Meshes:** nie trzeba jej pobierać drugi raz, ciało leży w `tools/blender/skoczek/czlowiek.npz`. Licencja CC0 sprawdzona w środku pliku.
- **Światło w fałdach:** kierunki powierzchni w kluczach kształtu muszą być policzone w zgiętej pozie (`normalne.py`). Eksport z Blendera liczy je w pozie spoczynkowej i robi czarne plamy.
- **Świerki od nowa:** pobierz skan z Poly Haven, potem `tools/blender/swierk.py` i `swierk_atlas.py`. Tekstury śniegu i skoczni: `tools/tekstury.py`.
- **Model „3D Male Base” z biblioteki Godota:** odpada, to prosta siatka low-poly. Szczegóły w ZRODLA.md.
- **Wersja pod linkiem:** to `out/halny.html` z `npm run plik`. Strona blokuje `fetch()` i WebAssembly, dlatego `assets.js` czyta wbudowane pliki bez nich.
- **Kupny model skoczka:** licencje sklepów wymagają zwykle, żeby gracz nie mógł wyjąć modelu z gry. W przeglądarce plik trafia do gracza, więc przed zakupem trzeba pisemnej zgody sprzedawcy.
- **Aplikacja na Maca bez Maca:** składnię i typy sprawdza Swift z obrazu Docker `swift:6.0` (biblioteki Apple jako atrapy), a grę pod adresem `halny://` WebKitGTK z pakietu `gir1.2-webkit2-4.1` w `xvfb`. Samego Xcode nic tu nie zastąpi.
- **FPS z chmury nic nie znaczy.** Prawdziwy pomiar to „Zmierz płynność” w Ustawieniach na sprzęcie Adama. W chmurze trwa ponad 8 minut, więc sprawdzaj go w sztucznym czasie (`openGame({ query: '&pomiar=1' })`).
- **Skoczek po przebudowie:** po `skoczek.py` uruchom `node tools/lod-skoczek.mjs`, inaczej test `lod` nie przejdzie. Nowy rodzaj pliku w `public/assets` trzeba dopisać w `tools/jeden-plik.mjs` i `mac/Halny/Pliki.swift`.
- **Publikacje z PMC w paczce S3:** Adam odrzucił to pobranie. Nie ponawiaj, liczby do lotu są w ZRODLA.md i w `tests/flight.test.js`.
- **Sterowanie sprawdzaj człowiekiem, nie botem:** gracze „klawiatura” w `tools/players.mjs` idą tą samą drogą co klawisz. Bot z `pilot.js` omija `hands.js` i nie zauważy zepsutego klawisza.
- **Budżet na niskiej jakości:** na Kruczej Grani 73 ze 100 wywołań i 139 z 400 tys. trójkątów. Zapas jest w trójkątach, w wywołaniach mały.
- **Skoczek w Blenderze:** po zmianie proporcji w `cialo.py` trzeba poprawić `onCut` w `cloth.js` i `REST` w `ragdoll.js`. Pilnuje tego test. `tools/blisko.mjs` pokazuje sam kształt, a materiał dopiero `tools/zblizenie.mjs`.
- **Pełna gra z pliku** (klawiaturą, w czasie rzeczywistym) musi iść sama. Puszczona obok innych renderów nie zdąży i udaje błąd.
- **Fizyka lotu i przeliczniki:** po każdej zmianie w `aero.js` albo `tuning.js` policz `SHEET` od nowa przez `node tools/przeliczniki.mjs`.
- **Klatki z nagrań:** `*.us.archive.org` jest zablokowany, więc `archive.org` pokazuje opis, ale nie oddaje filmu. Zostają miniatury z `i.ytimg.com`.
- **Aplikacja na Maca:** `gh api -X POST repos/ogwerset/halny/actions/workflows/mac.yml/dispatches -f ref=main` buduje ją w ok. 1,5 minuty. Gotowego pliku nie da się pobrać do chmury (serwer GitHuba z plikami jest zablokowany), Adam pobiera go sam ze strony przebiegu.
- **Rozstaw nóg:** w locie noga ma być prosta od biodra do kostki także z przodu, pilnuje tego `tests/rozstaw.test.js`. Buty 53 cm od siebie wynikają z V i stykających się tyłów nart.
- **Szare smugi i dziury na jednej klatce:** kamera, która zaczyna rysować bliżej niż ok. 0,2 m, potrafi zgubić na klatkę kawałek długiej siatki i przebija spod niej stok. Najpierw sprawdź `camera.near`, potem szukaj dalej.
- **Canvas 2D maluje dopiero przy odczycie:** porcja pracy w tle musi kończyć się `getImageData`, inaczej cały koszt wraca w jednej klatce (`world/night/shade.js`).
- **Czas zmiany skoczni z chmury:** karta programowa nie ma `KHR_parallel_shader_compile`, więc składanie shaderów blokuje klatkę tylko tu. Skoki do ok. 0,6 s przy zmianie dnia na noc to właśnie to.
- **Dwie kopie gry naraz** ze wspólnym `node_modules` psują sobie nawzajem pamięć podręczną Vite. Porównanie ze starą wersją rób po kolei.
