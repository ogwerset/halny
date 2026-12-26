# Od czego zacząć następnym razem

Etap 1 trybu online i poprawki po nim (konkurs 50 zawodników, nowe menu, ustawienia, edytor wiatru) są na `main`: raporty [34](raporty/34.md) i [35](raporty/35.md). Teraz etap 2, pokój na żywo. Uwagi Adama po testach nowego menu wpadną w trakcie. Kolejność dalej jest w [planie](PLAN-ONLINE.md), w sekcji 12, a języki idą na końcu, przed publicznym startem.

```text
Halny online, etap 2: pokój na żywo (repo ogwerset/halny). Zacznij od: git fetch origin ogserwer/hopeful-pasteur-divw1h && git merge FETCH_HEAD na swojej gałęzi. Potem przeczytaj docs/PLAN-ONLINE.md (sekcje 3-6, 10, 12), docs/raporty/34.md i 35.md, docs/INTERFEJSY.md, docs/PULAPKI.md i zasady na końcu docs/NASTEPNA-ROZMOWA.md.

Zbuduj tryb „Multiplayer”: „Stwórz pokój” i „Dołącz kodem”, pokój z linku albo kodu na 2-8 osób bez konta, lista osób, start przez gospodarza, dwie serie (losowa kolejność, potem odwrócona), transmisja skoku z zapisu ruchów (src/core/tape.js), wynik liczony na serwerze przez src/core, wspólna tabela i podium. Wolne miejsca zajmuje komputer, jego skoki to tylko wpis w tabeli. Serwer: Cloudflare Worker i jeden Durable Object na pokój, obszar „eu”, usypianie między wiadomościami.

Wygląd: szkice 1, 3, 5 i 6 z planu mówią, co jest na ekranie, a nie jak wygląda. Wejście do pokoju i pokój robisz w stylu nowego menu (src/game/ui/plakat.css: skocznia w tle, duże pochylone napisy, jeden zielony przycisk), a oglądanie, tabelę i podium na istniejących zegarach i planszach. Zacznij od serwera i zasad. Ekran pokoju pokaż mi po drodze na zrzutach z komputera i telefonu w pionie, ale nie czekaj z resztą na odpowiedź.

Języki robimy na końcu, więc nowe ekrany są po polsku. Wszystkie ich napisy trzymaj w jednym pliku, a serwer niech wysyła id, nie gotowe zdania.

Zerwania, reakcje i rewanż są w etapie 3: tu wystarczy, że zerwanie nie wywraca pokoju. Dodaj test, w którym kilku sztucznych graczy rozgrywa cały konkurs. Tryb „Jeden gracz”, fizyka, klawiatura i mysz zostają bez zmian.

Zgadzam się na wydanie pod halny.smakuwa.com na darmowym planie, nic nie kupuj. Sprawdź najpierw, czy Cloudflare jest już podłączony do repozytorium. Jeśli nie, buduj i testuj lokalnie, a mnie przeprowadź przez kliknięcia. Na main wrzucasz po moim ok.

Moje uwagi po testach nowego menu wpadną w trakcie, osobną wiadomością.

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
