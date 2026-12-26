# Od czego zacząć następnym razem

Etap 1 trybu online i poprawki po nim (konkurs 50 zawodników, nowe menu, ustawienia, edytor wiatru) są na `main`: raporty [34](raporty/34.md) i [35](raporty/35.md). 17 uwag Adama po testach też tam jest, zostały dwie zmiany fizyki i dokumenty (niżej). Potem etap 2: pokój na żywo i rekordy globalne. Kolejność dalej jest w [planie](PLAN-ONLINE.md), w sekcji 12, a języki idą na końcu, przed publicznym startem.

## 0. Stan listy, 26.12.2026 wieczorem

**Na `main`:**

- **A. Skoczek (1-4):** luz w kombinezonie, okrągłe barki, wybór kraju, płynny dojazd kamery do kasku i obracanie skoczka.
- **B. Belka (5-6):** belka jedzie po szynach ze skoczkiem, za zawodnikiem stoi ścianka sponsorów.
- **C. Menu (7-12):** biała kropka, nowy „Skacz”, układ pucharu, podpisane kominy, kolory wiatru, pasek wczytywania, także na telefonie.
- **D. Transmisja (13-16):** pasek wybicia i lądowania jak pasek pozycji, zegary mniejsze (pas z 16% do ok. 10% wysokości, z przyciskami z 35% do 21%), podium bez masztów, mała strzałka wiatru.
- **17. Powtórki:** „Zapisz” po skoku, ekran „Moje skoki” (do 40, liczone z ruchów), „Pobierz film” z nazwiskiem i odległością w obrazie.
- **Dołożone w trakcie:** kamera i zoom do wyboru na belce, po ruszeniu chowają się; nowe przyciski lądowania na telefonie; drugi palec nie zabiera już steru pierwszemu.

**Czeka:**

- **Palec w locie (fizyka).** Zmierzone: znacznik sam buja się o ok. 6 px na K122 i 19 px na lotach (`sway` w `src/core/hands.js`), a przez pierwsze 1,5 s słabo słucha ruchu. Sprawdzone na próbnej kopii: `sway` 0, `feel` 4.5, `kick` 0.5, `calm` 0.8, `ask` [0.04, 0.12] i, żeby palec nie miał przewagi nad klawiaturą, stały opór tylko dla palca, od 0 na K140 do ok. 0.025 m2 na K200. Znacznik dochodzi do palca w 0,2-0,5 s i przy nim stoi. Klawiatura i mysz bez zmian.
- **Lądowanie na płaskim w Symulacji (fizyka).** Da się ustać dalej na dwie nogi, ale w bardzo głębokim przysiadzie, prawie na nartach, z niższą notą. Granice są w `src/core/landing.js` (`parallelFlat`, `parallelSlope`), ugięcie w `legsMax`, poza w `src/game/jumper/motion.js`. Chory wiatr zostaje jak jest.
- Po zmianie fizyki: `PHYSICS = 2` w `src/core/tuning.js` i `node tools/tasmy.mjs`.
- **Film w Safari, Firefoksie i w aplikacji na Maca:** sprawdzony tylko Chromium. Kod Maca jest napisany, ale nieskompilowany (workflow `mac.yml`).
- **Raport 36** i dokumenty: INTERFEJSY, KIERUNEK, ZRODLA, PULAPKI, `mac/README.md`.

## 1. Zrobione: poprawki po testach, treść zlecenia

```text
Halny: poprawki po moich testach (repo ogwerset/halny). Zacznij od: git fetch origin ogserwer/hopeful-pasteur-divw1h && git merge FETCH_HEAD na swojej gałęzi. Potem przeczytaj docs/raporty/35.md, docs/KIERUNEK.md, docs/INTERFEJSY.md, docs/PULAPKI.md i zasady na końcu docs/NASTEPNA-ROZMOWA.md.

Nowy wygląd menu jest śliczny i zostaje, do poprawy są rzeczy niżej. Rób po kolei. Po każdej części pokaż mi zrzuty z komputera i telefonu w pionie i rób dalej, nie czekaj na odpowiedź. Tam, gdzie piszę „pokaż wersje”, wstaw do gry tę, którą uważasz za najlepszą, a resztę pokaż obok.

A. SKOCZEK
1. Kombinezon jest zbyt opinający i nie wygląda jak prawdziwy. Dziś strój odstaje od ciała tylko o grubość pianki, 6 mm, bez żadnego luzu (FOAM i slack() w tools/blender/skoczek/stroj.py). Przepisy FIS dają 2-4 cm luzu w obwodzie tułowia i rękawa i 2-5 cm w nogawce (docs/ZRODLA.md). Luz ma być widać w sylwetce i w fałdach pod pachą, w łokciu, kroku i kolanie. Uważaj na drugą stronę: 25.12 poprzedni strój był dla mnie „za luźny” i wyglądał jak dres, więc celuj pomiędzy i porównuj ze zdjęciami zawodników.
2. Ramiona są dziwnie spłaszczone. Widać to z boku i pod kątem 45 stopni: góra ramienia przy barku to szeroka, płaska płyta bez okrągłego mięśnia, a od połowy w dół jest dobrze. Szybki pomiar siatki: przy barku ok. 18 cm przód-tył na 9-10 cm w bok (przy pasze może zawyżać), przy łokciu prawie koło. Sprawdź cialo.py i faldy.py w tools/blender/skoczek oraz kości delt i shoulder w src/game/jumper/body.js. Punkty 1 i 2 rób razem, zrzuty przed i po na belce, w najeździe i w locie: node tools/blisko.mjs --set belka,korpusLot.
3. Wybór kraju skoczka w ustawieniach, z flagą. Dziś POL jest wpisane na sztywno (src/core/competition.js w dwóch miejscach, src/game/flow.js). Kraj ma być na stroju, zegarach i planszach. Flagi są w src/game/flagi.js.
4. Zmiana kasku: kamera przeskakuje ze skoczka na głowę. Ma płynnie dojeżdżać i wracać (mirror() w src/game/main.js zmienia ujęcie w jednej klatce). Chcę też złapać skoczka myszą albo palcem i obracać go, żeby obejrzeć strój i kask z każdej strony. Gdy trzymam, samo kołysanie kamery staje.

B. BELKA
5. Przestawianie belki ma ładnie wyglądać. Dziś belka i skoczek przeskakują w jednej klatce (moveGate w src/game/world/anchors.js, place w src/game/world/start-bar.js). Belka ma jechać po szynach razem ze skoczkiem i światłem startowym, a szybkie stuknięcia nie mogą czekać na koniec ruchu. Obejrzyj też napis „Jury obniża belkę” w konkursie. Start skoku od razu po zmianie dalej liczy się z nowej belki.
6. Za zawodnikiem na belce ma stać ścianka sponsorów, z tymi samymi wymyślonymi markami co na bandach (src/game/marki.js). Ma wypełniać tło w ujęciu z przodu (gate w src/game/cameras.js) i nie zasłaniać skoczka w kamerze zza pleców. Porównaj ze zdjęciami belki z zawodów.

C. MENU
7. Kropka przy wybranej rzeczy jest żółta i wygląda, jakby coś było w trakcie. Ma być zwykła biała, wszędzie tak samo, także na przyciskach po skoku (--lampa w src/game/style.css, plakat.css, start.css, wind-editor.css). „Tu trafi Enter” ma się dalej odróżniać od „wybrane”, które też jest białe.
8. Przyciski „Skacz” wyglądają jak z generatora AI. Zostają zielone i jeden na ekranie, ale mają mieć charakter tej gry i transmisji. Pokaż 2-3 wersje.
9. Wybór skoczni do pucharu jest nieczytelny. Ułóż go od nowa: od razu widać, które skocznie są w pucharze, w jakiej kolejności i jak je dodać, usunąć albo przestawić. Pokaż 2-3 wersje.
10. Kominy i dociski: zniknęło ich dodawanie i usuwanie. W kodzie są, ale tylko przy sile Mocny i Ultra, jako same plusy ze strzałkami bez słów. Mają być widoczne i podpisane („Dodaj komin”, „Dodaj docisk”, „Usuń”), a przy sile Zwykłej ma być przynajmniej jasne przejście do nich.
11. Oznaczenia wiatru: pogoda skoczni bez koloru, własny zwykły żółty, własny mocny pomarańczowy, własny ultra czerwony. Dziś mocny i ultra mają ten sam pomarańczowy. Tak samo w menu, pauzie, edytorze, na zegarach i w wynikach.
12. Ładowanie gry potrzebuje wskaźnika. Dziś jest samo logo, bez postępu (#start w index.html), a po nim pliki dociągają się w tle po cichu. Pokaż prawdziwy postęp, w stylu nowego menu, także przy zmianie skoczni, jeśli trzeba na nią czekać.

D. TRANSMISJA I SKOK
13. Wskaźnik wybicia i lądowania ma wyglądać tak samo jak nowy pasek pozycji. Tamten dostał przydymioną kapsułę z białym znacznikiem (src/game/ui/pasek.css), a ten został starym granatowym prostokątem (.timing w src/game/ui/hud.css). Zmienia się wygląd, nie chwile.
14. Zegary są trochę za duże i mają bardziej przypominać prawdziwą transmisję. Po skoku sam dolny pas zajmuje 16% wysokości ekranu, a z przyciskami i opisem skoku 35% [pomiar, 1440x810]. Zmniejsz, uspokój i porównaj z kadrami prawdziwych transmisji. Układ A zostaje. Pokaż 2 wersje.
15. Flagi wciągane na maszty po konkursie są niepotrzebne (podium w src/game/ui/plansze.js). Podium zostaje, mała flaga przy nazwisku też.
16. Strzałka wiatru jest zbyt nachalna: gruba, kolorowa, na granatowej tabliczce 242x100 px, która stoi przez cały skok. Ma być lżejsza i mniejsza, a kierunek i siła dalej czytelne jednym rzutem oka.
17. Powtórkę da się zapisać i pobrać. Zapis: lista moich skoków w grze, odtwarzana z zapisu ruchów (src/core/tape.js), więc zajmuje mało miejsca. Pobranie: plik wideo z powtórki, z odległością i nazwiskiem w obrazie. Zegary są w HTML, a nie na płótnie, więc samo nagranie płótna ich nie złapie. Sprawdź Chrome, Safari i Firefox, bo nagrywają w różnych formatach, oraz aplikację na Maca.

Zasady: fizyka, klawiatura i mysz w skoku zostają bez zmian. Nowe napisy po polsku. Testów nie rozluźniaj, a te, które pilnują starego wyglądu (np. koloru wiatru w tools/controls.mjs), zmień razem z nim. Na main wrzucasz po moim ok. Jeśli zabraknie miejsca, skończ całe części po kolei, a resztę przepisz do promptu na następną rozmowę.

Na koniec: raport 36 z listą 17 punktów i tym, co z każdym, oraz prompt etapu 2 online z docs/PLAN-ONLINE.md, gotowy do wklejenia.
```

## 2. Potem: pokój na żywo i rekordy globalne

```text
Halny online, etap 2: pokój na żywo i rekordy globalne (repo ogwerset/halny). Najpierw sprawdź, czy na main są poprawki po moich testach (docs/raporty/36.md). Jeśli ich nie ma, powiedz mi, na której gałęzi leżą, i dociągnij ją do swojej. Potem przeczytaj docs/PLAN-ONLINE.md (sekcje 3-6, 10, 12), docs/raporty/34.md, 35.md i 36.md, docs/INTERFEJSY.md, docs/PULAPKI.md i zasady na końcu docs/NASTEPNA-ROZMOWA.md.

A. POKÓJ NA ŻYWO. Zbuduj tryb „Multiplayer”: „Stwórz pokój” i „Dołącz kodem”, pokój z linku albo kodu na 2-8 osób bez konta, lista osób z krajami, start przez gospodarza, dwie serie (losowa kolejność, potem odwrócona), transmisja skoku z zapisu ruchów (src/core/tape.js), wynik liczony na serwerze przez src/core, wspólna tabela i podium. Wolne miejsca zajmuje komputer, jego skoki to tylko wpis w tabeli.
- Wiatr jest taki sam dla wszystkich. Autor pokoju wybiera: automat albo jego własny wiatr z edytora. Dziś uczciwe warunki w tape.js nie dopuszczają własnego wiatru, więc trzeba to zmienić.
- Serwer: Cloudflare Worker i jeden Durable Object na pokój, obszar „eu”, usypianie między wiadomościami.
- Wygląd: szkice 1, 3, 5 i 6 z planu mówią, co jest na ekranie, a nie jak wygląda. Wejście i pokój w stylu nowego menu (src/game/ui/plakat.css), oglądanie, tabela i podium na istniejących zegarach i planszach. Zacznij od serwera i zasad, ekran pokoju pokaż mi po drodze na zrzutach z komputera i telefonu w pionie, ale nie czekaj z resztą na odpowiedź.
- Zerwania, reakcje i rewanż są w etapie 3: tu wystarczy, że zerwanie nie wywraca pokoju.
- Dodaj test, w którym kilku sztucznych graczy rozgrywa cały konkurs.

B. REKORDY GLOBALNE. Rekordy zapisują się na serwerze, żeby można się było porównać z innymi graczami. Tabela skoczni jest w obu trybach: w multiplayerze i u jednego gracza.
- Bez konta: imię, kraj i losowy klucz w przeglądarce. Konta dochodzą w etapie 6 i przejmą te rekordy.
- Liczą się tylko skoki sprawdzone na serwerze, w uczciwych warunkach i w pogodzie skoczni, osobno dla prostego i trudnego sterowania, z wiatrem przy wyniku. Ziarno wiatru wydaje serwer. Arcade, własny wiatr i zmieniona pomoc zostają rekordami lokalnymi, a gra mówi to wprost.
- Skoki z pokoju z automatycznym wiatrem też liczą się do tabeli.
- Baza D1 z obszarem „eu” ustawionym przy zakładaniu, osobna testowa. Zgadzam się na ich założenie na darmowym planie.

Cloudflare: zgadzam się na wydanie pod halny.smakuwa.com na darmowym planie, nic nie kupuj. Sprawdź najpierw, czy repozytorium jest już podłączone. Jeśli nie, buduj i testuj lokalnie, a mnie przeprowadź przez kliknięcia. Dwie rzeczy do sprawdzenia na początku:
- Czy przeliczenie skoku (do 27 ms) mieści się w darmowym planie w Durable Object. Zwykły Worker ma tam 10 ms.
- Czy ruch gry nie idzie przez smakuwa-proxy. Trasa *.smakuwa.com/* miałaby pierwszeństwo i zjadała wspólny limit 100 tys. zapytań dziennie. Jeśli tak, zaproponuj mi wyjątek, sam tras smakuwy nie ruszaj.

Zasady: języki robimy na końcu, więc nowe ekrany są po polsku, ich napisy trzymaj w jednym pliku, a serwer niech wysyła id, nie gotowe zdania. Tryb „Jeden gracz”, fizyka, klawiatura i mysz zostają bez zmian, dochodzi tylko tabela rekordów. Na main wrzucasz po moim ok. Jeśli obu części będzie za dużo na jedną rozmowę, skończ A, a B zostaw na następną z gotowym promptem.

Odbiór: punkty z etapu 2 w planie, sprawdzone na dwóch przeglądarkach naraz, w tym jednej w rozmiarze telefonu w pionie.
```

## Czeka na Adama

- **Cloudflare:** podłączenie repozytorium, gałąź produkcyjna `main`.
- **iPhone:** `https://halny.smakuwa.com/?test=1&liczby=1` ma pokazać „ZGADZA SIĘ”.
- **Odsłuch dźwięku,** na słuchawkach: cisza w menu, potem po jednym skoku na Kruczej Grani, Zajęczej Górce, Yukimine i Lodospadzie, konkurs do końca i jeden upadek. Czy „ziii” na Velikiej Sency brzmi jak ludzie.
- **Pomiar płynności** na iPhonie i na Macu ([jak](POMIAR.md)). Jeśli telefon ma mniej niż 30 FPS, etap 4 (płynność) idzie przed etapem 2.

## Zasady przy budowie, na kolejne rozmowy

- Porównuj z prawdziwym zdjęciem albo nagraniem, zanim coś pokażesz, i sam mów, co odstaje. Po dwóch rundach poprawek bez efektu zostaw to i napisz wprost, czego nie da się tak osiągnąć.
- Patrz na grę tak jak gracz: jego kamera, komputer i telefon w pionie. Zielone testy to za mało.
- Realizm to tekstury, ruch, detale i ujęcia, a nie kolejne postacie.
- Z Deluxe Ski Jump nic nie przenosimy. Zasoby tylko własne albo na wolnej licencji. Bez prawdziwych marek. Zawodnicy mają prawdziwe flagi krajów i nazwiska podobne do prawdziwych (decyzja Adama z 25.12.2026).
- Testów nie wyłączaj ani nie rozluźniaj. Budżet obrazu jest w [ROADMAP.md](ROADMAP.md#zostaje-bez-zmian).
- Bez zakupów, pobierania modeli i PR, dopóki Adam nie poprosi. Hosting tylko pod halny.smakuwa.com, na darmowym planie.
- Rzeczy już sprawdzone, których nie warto odkrywać drugi raz: [PULAPKI.md](PULAPKI.md).
