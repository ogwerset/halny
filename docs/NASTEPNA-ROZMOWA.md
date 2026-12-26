# Od czego zacząć następnym razem

Etap 1 trybu online i poprawki po nim (konkurs 50 zawodników, nowe menu, ustawienia, edytor wiatru) są na `main`: raporty [34](raporty/34.md) i [35](raporty/35.md). Po nich poszły poprawki po testach Adama: raport [36](raporty/36.md), stan niżej. Teraz etap 2: pokój na żywo i rekordy globalne. Kolejność dalej jest w [planie](PLAN-ONLINE.md), w sekcji 12, a języki idą na końcu, przed publicznym startem.

## 0. Stan listy, 26.12.2026 wieczorem

Wszystkie 17 punktów i uwagi zgłoszone w trakcie są zrobione, spis w [raporcie 36](raporty/36.md).

- **Na `main`:** punkty 1-17 w wersji z pierwszego wrzucenia.
- **Na gałęzi `ogserwer/brave-feynman-pe9a8z`, czeka na ok Adama:** palec bez bujania, głęboki przysiad przy lądowaniu za daleko (fizyka 2), wybierak z belką i stałymi wierszami, wiatr w dawnym stylu, „Skacz” bez świateł, raport 36.
- **Do sprawdzenia na sprzęcie Adama:** film z powtórki w Safari, Firefoksie i w aplikacji na Maca, palec w locie na iPhonie.

## 1. Prompt na następną rozmowę: pokój na żywo i rekordy globalne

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
