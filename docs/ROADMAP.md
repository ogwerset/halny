# Mapa Halnego

Stan na 28.12.2026, wersja 1.13.0. Co działa i czego brakuje: [STAN.md](STAN.md). Droga do 1.0: [archiwum](archiwum/mapa-do-1.0.md).

## Co dalej, po kolei

Plan trybu online jest przyjęty: **[PLAN-ONLINE.md](PLAN-ONLINE.md)**. Prompt na najbliższą rozmowę jest w [NASTEPNA-ROZMOWA.md](NASTEPNA-ROZMOWA.md).

**Najbliżej:**

1. **Mocniejsze wybicie i masa w locie.** Jedna zmiana fizyki z nowym numerem `PHYSICS`. Wersję wybiera Adam.
2. **Poprawki po graniu Adama** w 1.13.0.
3. **Wieczór z kilku skoczni:** trzy albo pięć konkursów w jednym pokoju z klasyfikacją łączną.

**Potem etapy z planu:**

4. **Konta** (etap 6). Czekają na dwie decyzje Adama: kto jest administratorem danych i czy zgadza się na plan za 5 USD miesięcznie.
5. **Sześć języków i dokumentacja po angielsku.** Ostatni krok przed publicznym startem.
6. **Publiczny start** (etap 7): domena, nazwiska, regulamin, monitoring.
7. **Skok dnia** (etap 8).
8. **Sklep z wyglądem, reklamy, aplikacje** (etapy 9-11): dopiero gdy będą gracze.

**Zrobione z planu online:**

- **Etap 1,** dwa tryby na starcie i telefon: [raport 34](raporty/34.md), poprawki po testach: [raport 36](raporty/36.md)
- **Etap 2,** pokój na żywo i rekordy: [raport 37](raporty/37.md)
- **Etap 3,** pokój odporny na zerwania: [raport 44](raporty/44.md)
- **Etap 4,** waga i tańsza klatka: raporty [46](raporty/46.md) i [47](raporty/47.md). Liczbę klatek pokaże dopiero pomiar Adama.
- **Etap 5,** samouczek: [raport 49](raporty/49.md)
- **Poza planem:** wszyscy skaczą naraz ([51](raporty/51.md)), start gospodarza i „Gotowe” ([52](raporty/52.md)), lądowanie i balans na telefonie ([53](raporty/53.md), [55](raporty/55.md)), skocznie sponsorów ([38](raporty/38.md), [54](raporty/54.md), [56](raporty/56.md)), trzy nowe skocznie ([43](raporty/43.md))

Wymagania Adama: [WYMAGANIA.md, od punktu 36](WYMAGANIA.md#tryb-online-i-zarabianie-26122026).

## Co już wiadomo o trybie online

**Sprzyja:**

- **Rdzeń gry nie zna grafiki.** `src/core` działa w Node, więc serwer liczy każdy skok jeszcze raz z ziarna i ruchów gracza. Wyniku nie da się wpisać z palca.
- **Rekordy są rozdzielone** według wiatru, fizyki i sterowania.
- **Kask, gogle, narty i kombinezon** są wybieralne osobno, więc sklep z wyglądem ma na czym stanąć.
- **Licencje zasobów** (CC0, domena publiczna, OFL, własne) pozwalają na płatną grę.

**Rozwiązane:**

- **Czekanie na belce** dawało przewagę. W pokoju i w treningu na rekord wiatr rusza razem ze skoczkiem, a pomoc w równowadze jest jedna dla wszystkich.
- **Liczba klatek a wybicie:** liczy się chwila naciśnięcia, a nie klatka ([raport 42](raporty/42.md)). Skok na rekord i w pokoju nie zwalnia poniżej 10 FPS.
- **Palec:** nieruchomy nie kończy się już upadkiem, a znacznik idzie za nim ([raport 34](raporty/34.md)).
- **Zapis ruchów** (`src/core/tape.js`) służy duchowi, powtórkom, serwerowi i zapisanym skokom.
- **Przeglądarki:** silniki Chromium, Safari i Firefoksa dały te same wyniki w 15 z 15 skoków, iPhone Adama też (26.12, przed fizyką numer 3).
- **Waga:** do menu 5,9 MB zamiast 12 ([raport 46](raporty/46.md)).

**Zostaje:**

- **Płynność na prawdziwym sprzęcie:** jedyny pomiar to iPhone Adama, 17-30 FPS przed ostatnimi poprawkami. Androida, Maca i słabego laptopa nikt nie mierzył.
- **Równość urządzeń** oceniły automaty. Prawdę pokażą mediany klawiatury, myszy i palca po 500 skokach ludzi.
- **Zmiana fizyki a rekordy:** nowy numer `PHYSICS` zostawia stare rekordy w bazie. Zanim się zmieni, Adam ma wiedzieć, co się z nimi stanie.
- **Zapis gry** jest tylko w przeglądarce, bez konta i bez kopii. Na serwerze są same rekordy.
- **Ruch idzie przez `smakuwa-proxy`,** więc prawdopodobnie liczy się podwójnie do dziennego limitu [niesprawdzone]. Szczegóły w [NASTEPNA-ROZMOWA.md](NASTEPNA-ROZMOWA.md#0-rekordy-stan).
- **Statystyki Cloudflare** same doklejają się do strony. Przed publicznym startem trzeba zdecydować, czy zostają, i wpisać to do polityki prywatności.
- **Nazwiska zawodników** celowo przypominają prawdziwe. Przy reklamach i zakupach to ryzyko prawne, trzeba je rozstrzygnąć przed zarabianiem.

**Decyzje Adama z 26.12.2026:** na start konkurs na żywo, zakupy tylko na wygląd, telefon jako strona, sklepy z aplikacjami później.

## Zostaje bez zmian

- **Silnik:** Three.js z `WebGLRenderer`. Obraz, dźwięk i interfejs tylko czytają stan skoku.
- **Budżet na klatkę:** na wysokiej jakości 200 wywołań rysowania i 1,5 mln trójkątów z cieniami, na niskiej 100 i 400 tys. [Szczegóły](INTERFEJSY.md#render-i-jakość).
- **FPS** mierzymy tylko na prawdziwym sprzęcie ([jak](POMIAR.md)). W chmurze sprawdzamy budżety i czas pracy procesora.
- **Zasoby** własne albo na wolnej licencji, ze spisem w [ZRODLA.md](ZRODLA.md).
- **Jeden plik ma jednego właściciela,** gdy pracuje kilku agentów. Etap kończy się raportem w `docs/raporty/`.

## Kiedyś, gdy będzie czas

- Spiker i muzyka z nagrań od Adama. Trybuny już wiedzą, o co toczy się skok.
- Okolica w locie z boku: domy, trasa i światła za lasem, bo dziś widać prawie sam las.
- Miasta nocą pod Yukimine, więcej rodzajów domów i aut.
- Trybuny z bliska, dziś to płaskie obrazki.
- Plansze: zdjęcie zawodnika z gry, rekord życiowy, sędziowie.
- Przełomowe, arcade'owe sterowanie za przełącznikiem. Pomysł i decyzja są Adama.
