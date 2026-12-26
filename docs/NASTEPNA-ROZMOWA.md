# Od czego zacząć następnym razem

Etap 1 trybu online i poprawki po nim (konkurs 50 zawodników, nowe menu, ustawienia, edytor wiatru) są na `main`: raporty [34](raporty/34.md) i [35](raporty/35.md). Teraz uwagi Adama po testach i etap 2: pokój na żywo z rekordami globalnymi. Kolejność dalej jest w [planie](PLAN-ONLINE.md), w sekcji 12, a języki idą na końcu, przed publicznym startem.

```text
Halny: moje uwagi po testach i etap 2 online, pokój na żywo z rekordami globalnymi (repo ogwerset/halny). Zacznij od: git fetch origin ogserwer/hopeful-pasteur-divw1h && git merge FETCH_HEAD na swojej gałęzi. Potem przeczytaj docs/PLAN-ONLINE.md (sekcje 3-6, 10, 12), docs/raporty/34.md i 35.md, docs/INTERFEJSY.md, docs/PULAPKI.md i zasady na końcu docs/NASTEPNA-ROZMOWA.md.

Kolejność: A, B, C. Po A pokaż mi zrzuty z komputera i telefonu w pionie i rób dalej, nie czekaj na odpowiedź. Tam, gdzie piszę „pokaż wersje”, wstaw do gry tę, którą uważasz za najlepszą, a resztę pokaż obok.

A. MOJE UWAGI PO TESTACH. Nowy wygląd jest śliczny i zostaje, do poprawy są szczegóły:
1. Kropka przy wybranej rzeczy jest żółta i wygląda, jakby coś było w trakcie. Ma być zwykła biała, wszędzie tak samo (--lampa w src/game/style.css, plakat.css, start.css, wind-editor.css). Uważaj, żeby „tu trafi Enter” dało się dalej odróżnić od „wybrane”, które też jest białe.
2. Zmiana kasku: kamera przeskakuje ze skoczka na głowę. Ma płynnie dojeżdżać i wracać (mirror() w src/game/main.js zmienia ujęcie w jednej klatce). Do tego chcę złapać skoczka myszą albo palcem i obracać go, żeby obejrzeć strój i kask z każdej strony. Gdy trzymam, samo kołysanie kamery staje.
3. Wybór kraju skoczka w ustawieniach, z flagą. Dziś POL jest wpisane na sztywno (src/core/competition.js w dwóch miejscach, src/game/flow.js). Kraj ma być na stroju, zegarach, planszach i w pokoju. Flagi są w src/game/flagi.js.
4. Ramiona skoczka są dziwnie spłaszczone. Widać to z boku i pod kątem 45 stopni: góra ramienia przy barku to szeroka, płaska płyta, bez okrągłego mięśnia, a od połowy w dół jest już dobrze. Szybki pomiar siatki: przy barku ok. 18 cm przód-tył na 9-10 cm w bok (przy pasze może zaniżać), przy łokciu prawie koło. Sprawdź tools/blender/skoczek/cialo.py i faldy.py oraz kości delt i shoulder w src/game/jumper/body.js. Porównaj ze zdjęciami zawodników na belce, w najeździe i w locie, zrzuty przed i po: node tools/blisko.mjs --set belka,korpusLot.
5. Kominy i dociski: zniknęło ich dodawanie i usuwanie. W kodzie są, ale tylko przy sile Mocny i Ultra, jako same plusy ze strzałkami bez słów, więc nie da się ich znaleźć. Mają być widoczne i podpisane („Dodaj komin”, „Dodaj docisk”, „Usuń”), także w sile Zwykłej, albo z jasnym przejściem do Mocnego, jeśli Zwykły ma ich nie mieć.
6. Oznaczenia wiatru: pogoda skoczni bez koloru, własny zwykły żółty, własny mocny pomarańczowy, własny ultra czerwony. Dziś mocny i ultra mają ten sam pomarańczowy. Tak samo w menu, pauzie, edytorze, na zegarach i w wynikach.
7. Wybór skoczni do pucharu jest nieczytelny. Ułóż go od nowa: ma być od razu widać, które skocznie są w pucharze, w jakiej kolejności i jak je dodać, usunąć albo przestawić. Pokaż 2-3 wersje.
8. Przyciski „Skacz” wyglądają jak z generatora AI. Zostają zielone i jeden na ekranie, ale mają mieć charakter tej gry i transmisji. Pokaż 2-3 wersje.

B. POKÓJ NA ŻYWO. Zbuduj tryb „Multiplayer”: „Stwórz pokój” i „Dołącz kodem”, pokój z linku albo kodu na 2-8 osób bez konta, lista osób, start przez gospodarza, dwie serie (losowa kolejność, potem odwrócona), transmisja skoku z zapisu ruchów (src/core/tape.js), wynik liczony na serwerze przez src/core, wspólna tabela i podium. Wolne miejsca zajmuje komputer, jego skoki to tylko wpis w tabeli.
- Wiatr jest taki sam dla wszystkich. Autor pokoju wybiera: automat albo jego własny wiatr z edytora. Dziś tape.js odrzuca własny wiatr w uczciwych warunkach, więc trzeba to zmienić.
- Serwer: Cloudflare Worker i jeden Durable Object na pokój, obszar „eu”, usypianie między wiadomościami.
- Wygląd: szkice 1, 3, 5 i 6 z planu mówią, co jest na ekranie, a nie jak wygląda. Wejście i pokój w stylu nowego menu (src/game/ui/plakat.css), oglądanie, tabela i podium na istniejących zegarach i planszach. Zacznij od serwera i zasad, ekran pokoju pokaż mi po drodze.
- Zerwania, reakcje i rewanż są w etapie 3: tu wystarczy, że zerwanie nie wywraca pokoju.
- Dodaj test, w którym kilku sztucznych graczy rozgrywa cały konkurs.

C. REKORDY GLOBALNE. Rekordy zapisują się na serwerze, żeby można się było porównać z innymi graczami. Tabela skoczni jest w obu trybach: w multiplayerze i u jednego gracza.
- Bez konta: imię, kraj i losowy klucz w przeglądarce. Konta dochodzą w etapie 6 i przejmą te rekordy.
- Liczą się tylko skoki sprawdzone na serwerze, w uczciwych warunkach i w pogodzie skoczni, osobno dla prostego i trudnego sterowania, z wiatrem przy wyniku. Ziarno wiatru wydaje serwer. Arcade, własny wiatr i zmieniona pomoc zostają rekordami lokalnymi, a gra mówi to wprost.
- Skoki z pokoju z automatycznym wiatrem też liczą się do tabeli.
- Baza D1 z obszarem „eu” ustawionym przy zakładaniu, osobna testowa. Zgadzam się na ich założenie na darmowym planie.

Cloudflare: zgadzam się na wydanie pod halny.smakuwa.com na darmowym planie, nic nie kupuj. Sprawdź najpierw, czy repozytorium jest już podłączone. Jeśli nie, buduj i testuj lokalnie, a mnie przeprowadź przez kliknięcia. Dwie rzeczy do sprawdzenia na początku:
- Czy przeliczenie skoku (do 27 ms) mieści się w darmowym planie w Durable Object. Zwykły Worker ma tam 10 ms.
- Czy ruch gry nie idzie przez smakuwa-proxy. Trasa *.smakuwa.com/* miałaby pierwszeństwo i zjadała wspólny limit 100 tys. zapytań dziennie. Jeśli tak, zaproponuj mi wyjątek, sam tras smakuwy nie ruszaj.

Zasady: języki robimy na końcu, więc nowe ekrany są po polsku, ich napisy trzymaj w jednym pliku, a serwer niech wysyła id, nie gotowe zdania. Fizyka, klawiatura i mysz w skoku zostają bez zmian. Na main wrzucasz po moim ok. Jeśli wszystkiego będzie za dużo na jedną rozmowę, skończ A i B, a C zostaw na następną z gotowym promptem.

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
