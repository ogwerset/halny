# Od czego zacząć następnym razem

Na `main` i na [halny.smakuwa.com](https://halny.smakuwa.com) jest **1.12.0**. Stan z 28.12.2026: [STAN.md](STAN.md).

**Na gałęzi `ogserwer/optimistic-hawking-tqsq1m`, czeka na ok Adama:** Budowa Dżokerek na pomarańczowo, z bramą z koparek, lampami i pracującym placem, maszyny z prawdziwych modeli ([raport 57](raporty/57.md)). Przy scaleniu podbić wersję.

**Ostatnie wydania:**

- **1.12.0:** Budowa Dżokerek z własnym interfejsem, silosy Pig Squeal ze znakiem od przodu, powtórka mieści się na telefonie ([raport 56](raporty/56.md))
- **1.11.1:** lądowanie na telefonie jednym paskiem z dwóch części i balans, który sam nie wraca do środka ([raport 55](raporty/55.md))
- **1.11.0:** Pig Squeal Arena, trzej nowi sponsorzy, dziewięć kasków i dziewięć gogli ([raport 54](raporty/54.md))
- **1.10.0:** równowaga po lądowaniu prowadzona palcem, lepszy obraz na telefonie, osobne opisy i paski, wiatr i ustawienia z pauzy ([raport 53](raporty/53.md))

**Otwarte po 1.11.1:** masa w locie. Próba bez zmiany fizyki nie wystarczyła i została wycofana, pomiary są w [raporcie 55](raporty/55.md#masa-w-locie-próba-bez-zmiany-fizyki-wycofana). Idzie razem z mocniejszym wybiciem, część A promptu niżej.

## 0. Rekordy, stan

- **Baza** `halny-rekordy` działa od 1.7.1, w obszarze UE. Druga, testowa, nie jest potrzebna: narzędzia stawiają własną lokalnie.
- **`/api/stan`** oddaje `"przez":"smakuwa.com"`, czyli ruch idzie przez smakuwa-proxy. Działa, ale zapytanie przechodzi wtedy przez dwa programy, więc prawdopodobnie liczy się podwójnie do dziennego limitu darmowego planu [niesprawdzone]. Propozycja dla Adama: osobna trasa `halny.smakuwa.com/*` bez programu (Worker: None). Tras smakuwy nie ruszamy sami.
- **Próba Adama:** skok na Macu i na iPhonie, rekord z jednego widać na drugim.

## 1. Prompt na następną rozmowę

Puste pola uzupełnia Adam, a puste zostawione znaczą „pomiń”.

```text
Halny (repo ogwerset/halny): mocniejsze wybicie i masa skoczka w locie, poprawki po moim graniu w 1.12.0, potem wieczór z kilku skoczni. Rób po kolei od A do D. Jeśli nie zmieścisz wszystkiego, skończ i wypchnij całą część, a resztę zostaw w docs/NASTEPNA-ROZMOWA.md.

W raporcie napisz, co założyłeś i co mam sprawdzić.

Najpierw przeczytaj docs/STAN.md, docs/raporty/42.md, 53.md, 55.md i 56.md, docs/INTERFEJSY.md, docs/PULAPKI.md i zasady na końcu docs/NASTEPNA-ROZMOWA.md.

A. WYBICIE I MASA W LOCIE (jeden nowy numer PHYSICS na obie zmiany)
A1. Wybicie.
Wybicie ma za mało eksplozywności dla dalszej dynamiki skoku. W DSJ czuć je mocniej. Najpierw zmierz, jak wybicie wpływa dziś na wysokość, prędkość i odległość, na małej, dużej i mamuciej skoczni, i porównaj z danymi z prawdziwych skoków. Pokaż mi dwie albo trzy propozycje z liczbami i napisz, co się stanie z rekordami w bazie. Ja wybieram, potem wdrażasz. To zgoda na zmianę fizyki wybicia i nowy numer PHYSICS, a nie na resztę fizyki poza A2.
Co czuję przy wybiciu (moc, wysokość, dźwięk, ruch skoczka):
A2. Masa w locie. W powietrzu znacznik nie ma bezwładności, która pozwala się pobawić korygowaniem, ale premiuje stabilne trzymanie. W DSJ działa to świetnie. Skoczek ma się rozpędzać, lekko przelecieć za palec i dać się skontrować, tak samo do przodu i do tyłu. Nie może sam uciekać ani bujać się bez końca przy nieruchomym palcu. Spokojna ręka ma lecieć najdalej. Najpierw przeczytaj w raporcie 55, co już nie zadziałało. To zgoda na zmianę sterowania w locie. Przed wdrożeniem pokaż mi dwie albo trzy wersje do zagrania.
Czy mysz i klawisze też mają to dostać (tak/nie):

B. MOJE UWAGI PO GRANIU
Każda w osobnym commicie. Puste pole znaczy, że tego nie sprawdziłem: pomiń je i nie zgaduj.
- Równowaga po lądowaniu, palcem i myszą (czy na telefonie jest dość trudna):
- Pasek lądowania na telefonie:
- Skocznie sponsorów, wygląd i płynność (Pig Squeal Arena, Budowa Dżokerek):
- Nazwy i hasła, które wymyślił Claude (Nowe Rusztowice, „trzyma poziom”, „kopie głębiej”):
- Obraz na iPhonie, z oszczędzaniem baterii i bez:
- Opisy i paski, razem i osobno:
- Skok bez pasków:
- Belka na telefonie (ikona kamery):
- Pauza (wiatr, ikony):
- Pokój: „Start”, „Gotowe”, duchy, rewanż:
- Rekordy (Mac i iPhone widzą się nawzajem):
- Dźwięk:
- Inne:

C. WIECZÓR Z KILKU SKOCZNI
Gospodarz wybiera w warunkach pokoju: jeden konkurs, trzy albo pięć. Po każdym konkursie jest klasyfikacja łączna z punktami Pucharu Świata, a po ostatnim podium całego wieczoru. Rewanż prowadzi do następnej skoczni. Kto dołączy w trakcie, skacze od następnego konkursu. Działa naraz i po kolei. Puchar dla jednego gracza już liczy taką klasyfikację, więc użyj tej samej logiki i plansz.

D. KONTA, tylko gdy uzupełniłem oba pola
Administrator danych (ja prywatnie albo firma, nazwa):
Zgoda na plan Cloudflare za 5 USD miesięcznie (tak/nie):
Zrób etap 6 z docs/PLAN-ONLINE.md, sekcja 12.

NIE RUSZAJ: fizyki i sterowania poza częścią A i uwagami wyżej. Zmiana fizyki to nowy numer PHYSICS, a rekordy ze starej wersji zostają w bazie: najpierw napisz mi, co się z nimi stanie. Nie ruszaj też kont i tras smakuwy.

ZGODY: wszystko na gałąź, każda część w osobnym commicie, na main po moim ok. Przy wydaniu podbij wersję w package.json i package-lock.json oraz MARKETING_VERSION w projekcie Maca. Pokój otwarty w chwili wydania ma dokończyć konkurs. Gdy po wydaniu coś się zepsuje na żywej stronie, cofnij to commitem odwracającym.

ODBIÓR: przed końcem każdej części wszystkie testy, sterowanie (node tools/controls.mjs, w porcjach), build, node tools/zerwania.mjs (też --tryb naraz), node tools/naraz.mjs --widz 1 --rewanz 1, node tools/dwoje.mjs --widz 1 i obejrzane kadry, na komputerze i na telefonie w pionie. Potem raport w docs/raporty, zrzuty dla mnie, lista tego, czego nie wiadomo, krótka lista rzeczy do sprawdzenia, gdy zagram, i prompt na kolejną rozmowę.
```

## Wydania i jak je cofnąć

Każda część z nocy 27.12.2026 ma na `main` jedno scalenie. Cofa je `git revert -m 1 <numer>`.

- **A, Serowina i skoczek, 1.2.0:** 3f4d3b6, [raport 40](raporty/40.md)
- **B, wydajność, 1.3.0:** 09b2a34, [raport 41](raporty/41.md)
- **C, próg i podmuchy, 1.4.0:** 4c68019, [raport 42](raporty/42.md)
- **D, trzy skocznie, 1.5.0:** afd0ddb, [raport 43](raporty/43.md)
- **E, pokój odporny na zerwania, 1.6.0:** `615a293`, [raport 44](raporty/44.md)
- **Ładowanie i obraz na telefonie, 1.6.1:** scalenie „Wydanie 1.6.1”, [raport 45](raporty/45.md)
- **Etapy 4 i 5, 1.7.0:** scalenie „Wydanie 1.7.0”, raporty [46](raporty/46.md), [47](raporty/47.md), [48](raporty/48.md), [49](raporty/49.md), [50](raporty/50.md)
- **Rekordy i uwagi Adama, 1.7.1:** ostatni commit 30876c5, bez scalenia
- **Pomoc w równowadze, 1.7.2:** 183a690, bez scalenia
- **Wszyscy naraz i rewanż, 1.8.0:** 2bb7546 do e85db37, bez scalenia
- **Nowy puchar z przycisku na telefonie, 1.8.1:** d9cf45c, bez scalenia
- **Start gospodarza, „Gotowe”, tłok, lądowanie, telefon, 1.9.0:** od 73d0159, każda część to osobny commit, [raport 52](raporty/52.md)
- **Równowaga po lądowaniu, obraz na telefonie, opisy i paski, pauza, 1.10.0:** od 3edc916, każda część to osobny commit, [raport 53](raporty/53.md)
- **Sponsorzy, Pig Squeal Arena, kaski i gogle, 1.11.0:** od 50b9bbd, każda część to osobny commit, [raport 54](raporty/54.md)
- **Lądowanie jednym paskiem i balans na telefonie, 1.11.1:** 8f72a15, 573f033, d44f8ae, bb54696, cdd2f19 i c7621b0, [raport 55](raporty/55.md)
- **Budowa Dżokerek, 1.12.0:** od 4c880a6, każda część to osobny commit, [raport 56](raporty/56.md)

## Czeka na Adama

- **Do sprawdzenia przy graniu,** od najważniejszego:
  1. Telefon, trening na Kruczej Grani: nowy pasek lądowania, równowaga po lądowaniu (czy jest dość trudna i czy znacznik idzie za palcem) i obraz, raz z oszczędzaniem baterii, raz bez. Potem jeden skok bez pasków.
  2. Pokój w dwie osoby, naraz: „Start”, „Gotowe” i czy duch przestał migać. Raz niech ktoś przegapi start.
  3. Telefon: Wysoka jakość, długie przytrzymanie belki, podwójne stuknięcie bez lupki.
  4. Skok na Macu i na iPhonie w zwykłych ustawieniach: czy oba są w tabeli.
  5. Kamera z oczu skoczka i zza pleców: czy migotanie zniknęło i czy rozmycie nie jest za duże.
  6. Menu: przeklikaj kilka skoczni. Czy zdjęcie staje od razu i czy widać przeskok na prawdziwą.
  7. Samouczek: Ustawienia, zakładka Skok, „Samouczek”. Najlepiej daj go komuś, kto nie grał, i nic nie mów.
  8. Pokój: niech ktoś wejdzie z linku w połowie konkursu. Ma oglądać, a w następnym skakać.
  9. Telefon: płynność na Budowie Dżokerek i Pig Squeal Arenie oraz powtórka w pionie i w poziomie.
  10. Gałązki na liniach z progu i z wieży, etykieta Serowiny w menu.
- **Decyzja o masie w locie:** czy mysz i klawisze też mają ją dostać. Claude poleca wszędzie, bo rekordy są wspólne.
- **Aplikacja na Maca 1.12.0:** GitHub nie przydzielił maszyny, więc gotowego pliku nie ma. Trzeba puścić budowanie drugi raz ([jak](PULAPKI.md)).
- **Pomiar płynności** na iPhonie i na Macu ([jak](POMIAR.md)).
- **Sześć prób na telefonie** w pokoju, lista w [raporcie 44](raporty/44.md).
- **Kara za próg** ([raport 42](raporty/42.md)) i trzy nowe skocznie z nazwami ([raport 43](raporty/43.md)).
- **Mysz i gładzik:** czy czułość pasuje i czy sam lewy na progu nie przeszkadza.
- **iPhone:** `https://halny.smakuwa.com/?test=1&liczby=1` jeszcze raz, bo od 26.12.2026, gdy zgodziło się 15 z 15 skoków, zmieniła się fizyka. Do tego film z powtórki w Safari.
- **Odsłuch dźwięku,** na słuchawkach: cisza w menu, potem po jednym skoku na Kruczej Grani, Zajęczej Górce, Yukimine i Lodospadzie, konkurs do końca i jeden upadek. Czy „ziii” na Velikiej Sency brzmi jak ludzie.

## Zasady przy budowie, na kolejne rozmowy

- Porównuj z prawdziwym zdjęciem albo nagraniem, zanim coś pokażesz, i sam mów, co odstaje. Po dwóch rundach poprawek bez efektu zostaw to i napisz wprost, czego nie da się tak osiągnąć.
- Patrz na grę tak jak gracz: jego kamera, komputer i telefon w pionie. Zielone testy to za mało.
- Realizm to tekstury, ruch, detale i ujęcia, a nie kolejne postacie.
- Z Deluxe Ski Jump nic nie przenosimy. Zasoby tylko własne albo na wolnej licencji. Bez prawdziwych marek. Zawodnicy mają prawdziwe flagi krajów i nazwiska podobne do prawdziwych (decyzja Adama z 25.12.2026).
- Testów nie wyłączaj ani nie rozluźniaj. Budżet obrazu jest w [ROADMAP.md](ROADMAP.md#zostaje-bez-zmian).
- Bez zakupów, pobierania modeli i PR, dopóki Adam nie poprosi. Na `main` dopiero po jego ok, bo `main` sam się wydaje. Hosting tylko pod halny.smakuwa.com, na darmowym planie.
- Po zmianie wyglądu skoczni zrób od nowa zdjęcia do menu: `node tools/podglady.mjs` i `node tools/miniatury.mjs`.
- Rzeczy już sprawdzone, których nie warto odkrywać drugi raz: [PULAPKI.md](PULAPKI.md).
