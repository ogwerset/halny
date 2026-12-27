# Mapa Halnego

Stan na 26.12.2026. Wersja 1.0 dla jednego gracza jest odebrana, dźwięk zrobiony od nowa ([raport 33](raporty/33.md)). Co działa i czego brakuje: [STAN.md](STAN.md). Droga do 1.0: [archiwum](archiwum/mapa-do-1.0.md).

## Co dalej, po kolei

Plan trybu online jest przyjęty: **[PLAN-ONLINE.md](PLAN-ONLINE.md)**. Budowa idzie etapami, jeden na rozmowę, a prompt najbliższego jest w [NASTEPNA-ROZMOWA.md](NASTEPNA-ROZMOWA.md).

1. **Dwa tryby i telefon:** start z wyborem „Jeden gracz” albo „Multiplayer”, poprawki na telefonie, własny adres, zapis ruchów pod spodem.
2. **Poprawki po testach,** potem **Multiplayer:** pokój na żywo dla 2-8 osób, z linku albo kodu, i rekordy globalne.
3. **Pokój odporny:** zerwania, powroty, duch prowadzącego, rewanż. Wydany 27.12.2026 ([raport 44](raporty/44.md)).
4. **Płynność i waga:** 8 MB do menu, 30 FPS na telefonie. Waga i tańsza klatka są zrobione ([46](raporty/46.md), [47](raporty/47.md)), liczbę klatek pokaże dopiero pomiar Adama.
5. **Pierwsze wejście i samouczek.** Zrobione ([raport 49](raporty/49.md)). Skakanie wszystkich naraz i rewanż bez poczekalni też są zrobione ([raport 51](raporty/51.md)), a po nich start gospodarza i „Gotowe” ([raport 52](raporty/52.md)).
6. **Konta.**
7. **Publiczny start:** domena, nazwiska, regulamin, monitoring.
8. **Skok dnia.**
9. **Sklep z wyglądem, reklamy, aplikacje** (etapy 9-11): dopiero gdy będą gracze.

Wymagania Adama: [WYMAGANIA.md, punkty 36-49](WYMAGANIA.md#tryb-online-i-zarabianie-26122026).

## Co już wiadomo o trybie online

Sprawdzone 26.12.2026 w kodzie i pomiarami w Node, na sztucznych graczach.

**Sprzyja:**

- **Rdzeń gry nie zna grafiki.** `src/core` działa w Node i nie używa zegara ani `Math.random`, więc serwer może policzyć skok jeszcze raz z ziarna i ruchów gracza. Wyniku nie da się wtedy wpisać z palca.
- **Każdy skok rywala** ma własne ziarno, więc da się go policzyć od nowa i wychodzi tak samo.
- **Rekordy są rozdzielone** według wiatru, fizyki i sterowania. Tak samo muszą być rozdzielone rankingi.
- **Kask, gogle, narty i barwy stroju** są już wybieralne osobno.
- **Licencje zasobów** (CC0, domena publiczna, własne) pozwalają na płatną grę.

**Trzeba rozwiązać:**

- **Czekanie na belce to przewaga.** Zegar wiatru chodzi, gdy gracz siedzi. To samo wykonanie skoku przy starcie między 0 a 30 s daje na Kruczej Grani od 120,5 do 133 m i od 100,7 do 126,5 pkt, już po przeliczniku. Online wszyscy muszą dostać ten sam wiatr.
- **Liczba klatek a wybicie:** rozwiązane, liczy się chwila naciśnięcia, a nie klatka ([raport 42](raporty/42.md)).
- **Poniżej 10 FPS gra zwalnia,** więc na słabym sprzęcie jest więcej czasu na reakcję.
- **Palec ma trudniej niż klawiatura:** nieruchomy daje upadek po około 1 s, a przy puszczonym klawiszu skoczek leci dalej przez całe 2 s pomiaru. Poprawia to etap 1. Myszy i dalszych różnic nikt nie porównał.
- **Suwak asysty** zmienia fizykę. W rankingu musi być jeden, wspólny.
- **Powtórka zapisuje klatki, a nie ruchy.** Do ducha i sprawdzania na serwerze trzeba dodać zapis ruchów.
- **Prawdziwe Safari i Firefox** niesprawdzone. Przy sztucznie zaburzonej ostatniej cyfrze obliczeń 0 z 180 skoków zmieniło wynik, a z zapisu ruchów odtwarza się 180 na 180. Przeglądarki sprawdza etap 1.
- **Waga:** rozwiązana, do menu 5,9 MB zamiast 12 ([raport 46](raporty/46.md)).
- **Płynność na prawdziwym sprzęcie:** jedyny pomiar to iPhone Adama, 17-30 FPS przed ostatnimi poprawkami. Androida, Maca i słabego laptopa nikt nie mierzył.
- **Zapis gry** jest tylko w przeglądarce, bez konta i bez kopii.
- **Samouczka nie ma.** Są podpowiedzi w trakcie skoku i ściąga sterowania w menu.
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
