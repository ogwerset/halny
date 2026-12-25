# Prompt na kolejną rozmowę: noc nad realizmem

Wklej całość jako pierwszą wiadomość w nowej rozmowie przy tym repo. Uwagi z grania dopisz w nawiasie albo wyślij później.

```text
Pracujemy dalej nad Halnym, moją przeglądarkową grą o skokach narciarskich (repo ogwerset/halny, Three.js i Vite). Aktualna wersja jest na main i pod linkiem: https://claude.ai/artifact/DqVQHFL8YmcGzfW7zc7ckf

Pracujesz całą noc sam, ja śpię. Nie zatrzymuj się na pytaniach: gdy czegoś nie wiesz, wybierz to, co sam byś mi polecił, i zapisz decyzję w raporcie. Rano chcę zagrać w gotową wersję pod tym samym linkiem.

ZANIM ZACZNIESZ
- Przeczytaj docs/NASTEPNA-ROZMOWA.md w całości (tam jest nocna lista z kolejnością i warunkami odbioru), docs/STAN.md, docs/KIERUNEK.md, a docs/INTERFEJSY.md przed budowaniem.
- Odpal grę i zrób kadry oraz nagrania „przed”.

CO ROBISZ
- Nocną listę z docs/NASTEPNA-ROZMOWA.md, po kolei. Najważniejszy jest realizm: narty przy lądowaniu i w upadku oraz czucie lotu. Reszta dopiero, gdy to siedzi.
- Moje uwagi po dzisiejszym graniu: [wklej tu albo wyślij w kolejnych wiadomościach]. Są ważniejsze niż lista.
- Commituj i wypychaj po każdej skończonej części, na swoją gałąź i na main, tylko do przodu. Po każdej dużej części odśwież grę pod linkiem.
- Na koniec: npm test, npm run build, npm run controls, npm run cup, npm run wild, npm run budget na wszystkich skoczniach, raport w docs/raporty/, aktualna roadmapa. Pokaż przed i po, w ruchu. Potem krótka lista, co mam sprawdzić.

ZASADY
- Porównuj z prawdziwym zdjęciem albo nagraniem, zanim mi coś pokażesz, i sam mów, co odstaje. Po dwóch rundach poprawek bez efektu zostaw to i napisz wprost, czego nie da się tak osiągnąć. Idź do następnej rzeczy.
- Patrz na grę tak jak ja: kamera gracza, komputer i telefon w pionie. Zielone testy to za mało.
- Halny to osobna gra. Deluxe Ski Jump jest punktem odniesienia dla wrażeń z gry, ale nic z niego nie przenosimy: kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Zasoby tylko własne albo na licencji, która na to pozwala, ze spisem w docs/ZRODLA.md. Moich zrzutów z transmisji i zdjęć referencyjnych nie wrzucaj do repo. Bez prawdziwych marek. Prawdziwe flagi mają tylko sędziowie.
- Nic nie kupuj i nie pobieraj modeli beze mnie. Robisz sam, bez dzielenia między agentów.
- Testów nie wyłączaj ani nie rozluźniaj. Jak celowo zmieniasz zachowanie gry, napisz w raporcie, który test się zmienił i dlaczego.
- Budżet: na high 200 wywołań rysowania i 1,5 mln trójkątów z cieniami, na low 100 i 400 tys. Ma działać płynnie na MacBooku M1.
- Bez PR i bez wrzucania na hosting, dopóki nie poproszę.

Pisz po polsku, na „ty”, krótko i konkretnie.
```

## Nocna lista

Stan na 25.12.2026, 0:20. Pod linkiem jest wersja z nową oprawą. Wszystko poniżej jest otwarte. Kolejność to priorytet.

### 1. Narty: podejście do ziemi, uderzenie, wypięcie

Adam: „o ile upadki ciała wyglądają super realistycznie to impact nart o ziemię, ich wyginanie się, odczepianie od wiązań, wyginanie przy podejściu do lądowania to jest masakra i w ogóle nie wygląda jak w rzeczywistości”.

Nic z tego nie było jeszcze ruszane. Co wiadomo z kodu, a co jest domysłem:

- **Sprawdzone w kodzie:** ugięcie to dwie liczby na nartę, dziób i tył (`src/core/ski.js`), każda na słabo tłumionej sprężynie (0,13 tłumienia krytycznego, 6,2 i 9,5 Hz) z dodatkowym wzmocnieniem uderzenia `GAIN` i `slap`. W upadku narta jest sztywną bryłą (`src/core/ragdoll.js`), a jej ugięcie liczy osobno `ski.js`, bez związku z tym, czego dotyka.
- **Domysł:** stąd gumowe falowanie po przyziemieniu i brak dogięcia do stoku. Tuż przed ziemią narty mają też ustawiać się przez `axes` i `LANDING` w `src/game/jumper/motion.js`; to pierwsze miejsce do sprawdzenia skoku kąta.
- **Domysł:** pięta w upadku może odejść od narty do 48° (`RANGE.heel`), a w skoku do 22° (`LIMITS`). Wiązanie trzyma więc inaczej w locie i w upadku.

Do zrobienia:

- **Wzorzec:** opis i pomiar z prawdziwych nagrań lub zdjęć: ostatnie 0,7 s, kontakt, pierwsze 0,5 s po nim, i trzy różne upadki.
- **Podejście:** dzioby idą w dół płynnie, V zamyka się do równoległych, ugięcie maleje razem z naporem powietrza. Bez skoku kąta w żadnej klatce.
- **Kontakt:** tył dotyka pierwszy, narta kładzie się na śniegu do dzioba w kilka setnych sekundy, drganie gaśnie po jednym, dwóch wychyleniach. Żaden punkt narty nie wchodzi pod śnieg ani nie wisi nad nim po dociążeniu.
- **Upadek:** narta ugina się tam, gdzie naprawdę ma kontakt, wypina się przy skręceniu albo szarpnięciu, a potem ślizga się i obraca po śniegu jak deska o masie 3 kg, a nie lekki patyk. But zostaje na nodze. Wiązanie i trzpień zostają tam, gdzie w rzeczywistości.
- **Skończone, gdy:** klatka po klatce z boku i z bliska, w tempie 0,1x, nic nie wygląda na gumę, a testy pilnują przenikania, skoku kąta i czasu gaśnięcia.

### 2. Lot jak w symulatorze

Adam: „ciągle jest zbyt mało realistyczne a fizyka lotu nie daje funu z korzystania z tego, czuję się jakbym jak małpa kliknął dwa guziki a nie grał w symulator” oraz „deluxe ski jump ma tak dopierdoloną fizykę lotu”.

Po tej uwadze lot został przebudowany (skoczka trzeba prowadzić, za wczesne i za późne wybicie ma skutki, wiatr przesuwa granice). Adam jeszcze nie ocenił go na spokojnie.

- **Najpierw jego uwagi z grania**, potem własne pomysły.
- **Do sprawdzenia:** czy dobry i świetny skok różnią się prowadzeniem przez cały lot, a nie tylko wybiciem; czy małe ruchy mają widoczny skutek na ciele, nartach i odległości; czy widać i słychać, że zbliża się granica; czy każdy wiatr wymaga innego prowadzenia.
- **Miara:** gracze „klawiatura” z `tools/players.mjs` o różnej wprawie, rozrzut odległości i not. Bot `pilot.js` nie wystarczy.
- **Skończone, gdy:** pięć skoków pod rząd na tej samej belce daje pięć różnych, zrozumiałych wyników, a lepsze prowadzenie zawsze wygrywa ze staniem w miejscu.

### 3. Reszta realizmu

Adam 25.12: „realizm też myślę że jeszcze możemy podkręcić”. Propozycje, od najbardziej widocznych:

- **Skoczek z bliska:** kombinezon, plastron, kask i gogle obok zdjęcia współczesnego zawodnika, w locie, na belce i po lądowaniu.
- **Materiał w locie** reaguje na siłę wiatru, teraz ma jeden kształt.
- **Kibice i sztab:** trener przy progu, sędziowie w wieży, kamerzyści.
- **Śnieg:** ślad nart po lądowaniu i pył zgodne z tym, gdzie narta naprawdę dotyka.

### 4. Zegary i zawody

Adam: „wydaje mi się że tu jeszcze jest dużo do ulepszenia dla nas”.

- **Zrobione:** układ A, napis HALNY (Alfa Slab One, czerwony na białym), jasny pas równo z ciemnym, flagi sędziów, prędkość na progu, wiatr w prawym górnym rogu, żółto-czarna etykieta własnego wiatru, światło startowe na zegarach i na skoczni, pomijanie skoków rywali.
- **Światło, świadome odstępstwa od przepisów:** żółte trwa u nas od 2 s (naprawdę od 10 s), a po 10 s zielonego jury powtarza start (naprawdę dyskwalifikacja). W treningu zielone świeci od razu.
- **Do zrobienia:** linia lidera na zeskoku, wejście pasów i not w ruchu jak w transmisji, tabela trzech najlepszych po skoku, plansza z listą startową.
- **Konkurs przerywany przez wiatr:** jury już czeka na wiatr w korytarzu, ale nie zmienia belki z powodu wiatru.

### 5. Domknięcie tej wersji

- **Raport:** `docs/raporty/30.md` z listą zmienionych testów (niżej), kadrami przed i po, w ruchu.
- **Dokumenty nieaktualne:** STAN, ROADMAP, KIERUNEK, INTERFEJSY, WYMAGANIA, ZRODLA i README opisują jeszcze telegazetę, odklejki i stare kroje. Do opisania: `sites.js`, `towers.js`, `socks.js`, `semaphore.js`, `core/start.js`, `windAt`, opcje `attrs` i `front` w `lit`, `FRONT`, `UNDER`, powtórka, `wind.custom`. Do ZRODLA: Open Sans, Alfa Slab One, flagi narysowane w kodzie, przepisy FIS o nartach i o świetle startowym (ICR 415.4.1, wydanie 2023). Na końcu `node docs/zadania/sprawdz.mjs`.
- **Jeden krój w scenie:** `arena.js`, `start-bar.js` i `jumper/graphics.js` proszą o nieistniejący już Fira Sans. Napisy na bandach, belce, nartach i plastronie mają iść Halnym Pismem albo znakiem z `ui/znak.js`. Pilnuj, żeby krój był wczytany przed rysowaniem tekstury.
- **Nieobejrzane po zmianie oprawy:** telefon poziomo, tryb trudny i arcade, tabela pucharu, upadek na telefonie, menu na bardzo szerokim ekranie. Kadry robi `node tools/ekrany.mjs`.
- **Niesprawdzone:** budżet w tej wersji mierzony tylko na Kruczej Grani, `npm run wild`, `npm run shots`, widok z boku na telefonie na wszystkich skoczniach.
- **Drobne:** w `skoczek.py` i `graphics.js` komentarz o kolorach krawędzi narty jest odwrotny do tego, co widać.

### Testy zmienione od wersji `a066158`, do raportu

- `risk.test.js`: „kto nic nie robi w locie, ten ląduje bezpiecznie” → „skoczek nie leci sam”, bo skoczka trzeba teraz prowadzić. Doszły testy o stałym położeniu ciała i o wybiciu nie w porę. Progi bez zmian.
- `modes.test.js`: `to` 0,8 → 0,45, a test podmuchu i figury wybija słabiej i steruje w bok.
- `physics.test.js`: „brak reakcji” robi zwykłe wybicie, zanim trzyma skoczka w przód.
- `hands.test.js`: test chwiania zastąpiony testem równowagi po puszczeniu klawisza.
- `ski.test.js`: ugięcie dzioba w spokojnym locie 2–6,5 cm → 6–15 cm, według zdjęć z lotu.
- `stunts.test.js` usunięty razem z odklejkami, na prośbę Adama. Zastępuje go `wind-motion.test.js`.
- `store.test.js`: nowe nazwy i test przenoszenia starego zapisu.
- Nowe: `sites.test.js`, `replay.test.js`, `start.test.js`.
- `LIMITS.dorsi` 50 → 32 i `heel` 55 → 22 zmieniają to, co sprawdza `jumper.test.js`.
- `tools/controls.mjs`: czyta nowe menu. Kolejność to tryby, ustawienia, potem przełączniki. Jakość obrazu sprawdza się wartością w pasie, nie wciśniętym przyciskiem. Doszły sprawdzenia światła startowego i pomijania rywali.
- Rywale: `REACH` w `pilot.js` 11° → 7,5°, bo najsłabsi lądowali na 60% punktu K.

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
- **Budżet na niskiej jakości:** na Kruczej Grani 69 ze 100 wywołań i 358 z 400 tys. trójkątów. Zapas jest w wywołaniach, w trójkątach prawie go nie ma.
