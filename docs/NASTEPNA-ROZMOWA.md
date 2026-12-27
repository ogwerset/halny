# Od czego zacząć następnym razem

Etapy 4 i 5 z planu są zbudowane i czekają na gałęzi `ogserwer/jolly-goldberg-vilsot` na ok Adama: waga ([46](raporty/46.md)), płynność na telefonie ([47](raporty/47.md)), pokój na telefonie i przegląd multi ([48](raporty/48.md)), samouczek ([49](raporty/49.md)), migotanie, gałązki, Serowina i podgląd w menu ([50](raporty/50.md)). Na `main` jest 1.6.1. Tabela rekordów czeka na bazę (sekcja 0).

## 0. Włączenie rekordów, w tej kolejności

Nowa fizyka (numer 3) jest już wydana, więc bazę można zakładać i podłączać.

1. **Baza rekordów, klika Adam:** Cloudflare, D1 SQL Database, Create Database, nazwa `halny-rekordy`, Data location: Specify jurisdiction, European Union. Obszaru nie da się potem zmienić, a z GitHuba baza sama nie powstanie, bo tamten token nie ma do niej prawa. Tak samo druga, testowa: `halny-rekordy-proba`.
2. **Numer bazy** (`database_id`) wpisać do `wrangler.jsonc` i odkomentować linię `d1_databases`. Z pustym numerem całe wydanie padnie, a na stronie zostanie stara wersja. Dopiero wtedy działają też `tools/rekordy.mjs` i koniec `tools/dwoje.mjs`.
3. **Wydanie na `main`** i sprawdzenie, że tabela w menu pisze „Nikt” zamiast „ruszy wkrótce”.
4. **Po wydaniu:** `https://halny.smakuwa.com/api/stan` ma oddać `"przez": null`. Każda inna wartość znaczy, że ruch idzie przez smakuwa-proxy. Propozycja dla Adama: osobna trasa `halny.smakuwa.com/*` bez programu (Worker: None). Tras smakuwy nie ruszamy sami.
5. **Próba:** Mac i iPhone w jednym pokoju kończą konkurs, rekord z jednego widać na drugim.

## 1. Prompt na następną rozmowę

Najpierw uwagi po graniu, potem skakanie wszystkich naraz. Puste pola uzupełnia Adam, a puste zostawione znaczą „pomiń”.

```text
Halny (repo ogwerset/halny): poprawki po moim graniu, potem multiplayer, w którym wszyscy skaczą naraz. Rób po kolei od A do C. Jeśli nie zmieścisz wszystkiego, skończ i wypchnij całą część, a resztę zostaw w docs/NASTEPNA-ROZMOWA.md.

Najpierw przeczytaj docs/STAN.md, docs/raporty/46.md do 50.md, docs/INTERFEJSY.md (Online, Samouczek, Render i jakość), docs/PULAPKI.md i zasady na końcu docs/NASTEPNA-ROZMOWA.md. Puste pole poniżej znaczy, że tego nie sprawdziłem: pomiń je i nie zgaduj.

MOJE UWAGI
- Migotanie z oczu skoczka i zza pleców (zniknęło, za dużo rozmycia, w sam raz):
- Gałązki na liniach z daleka:
- Podgląd skoczni w menu (szybkość, czy widać przeskok ze zdjęcia):
- Samouczek (klawiatura, mysz, palec, czy ktoś nowy sobie poradził):
- Powered by Serowina:
- Pokój na telefonie, oglądanie, duch, wejście w trakcie konkursu:
- Kara za próg i podmuchy na dole (za mocno, za słabo, w sam raz):
- Stormvidda, Frostafell, Mossbury (jak się skacze, nazwy):
- Dźwięk:
- Inne:

MÓJ POMIAR (Ustawienia, Obraz, Zmierz płynność)
- Mac:
- iPhone:

BAZA REKORDÓW (database_id z Cloudflare, jeśli już założyłem):

A. POPRAWKI PO MOICH UWAGACH
Każda w osobnym commicie. Zmiana fizyki oznacza nowy numer PHYSICS, taśmy i przeliczniki, a rekordy zaczynają się od zera, więc zrób wszystkie zmiany fizyki naraz i przed podłączeniem bazy. Jeśli podałem numer bazy, zrób sekcję 0 z docs/NASTEPNA-ROZMOWA.md.

B. WSZYSCY NARAZ
Drugi tryb pokoju z raportu 48. W serii każdy skacze swój skok w tej samej chwili, a pozostałych widzi na żywo jako duchy z imieniem. Potem wspólne noty, tabela i druga seria. Wiatr i belka takie same dla wszystkich, wynik liczy serwer z zapisu, tak jak dziś. Po kolei zostaje do wyboru w warunkach pokoju, a domyślnie „naraz” jest od czterech osób.
Dopilnuj: zerwanie jednej osoby nie zatrzymuje reszty, kto skoczył wcześniej, ogląda pozostałych, a siedem duchów mieści się w budżecie klatki na telefonie (sprawdź node tools/duch-koszt.mjs, w razie potrzeby pokaż najbliższych trzech). Zrób zrzuty na komputerze i telefonie.

C. REWANŻ BEZ POCZEKALNI
Po podium następny konkurs rusza sam po kilkunastu sekundach na kolejnej skoczni. Gospodarz może zmienić skocznię albo zatrzymać odliczanie. Widzowie wchodzą wtedy do gry.

NIE RUSZAJ: fizyki i sterowania poza moimi uwagami, kont, tras smakuwy.

ZGODY: wszystko na gałąź, każda część w osobnym commicie, na main po moim ok. Przy wydaniu podbij wersję w package.json i package-lock.json oraz MARKETING_VERSION w projekcie Maca. Gdy po wydaniu coś się zepsuje na żywej stronie, cofnij to commitem odwracającym.

ODBIÓR: przed końcem każdej części wszystkie testy, sterowanie (node tools/controls.mjs, w porcjach), build, node tools/zerwania.mjs, node tools/dwoje.mjs --widz 1 i obejrzane kadry, na komputerze i na telefonie w pionie. Potem raport w docs/raporty, zrzuty dla mnie, lista tego, czego nie wiadomo, i prompt na kolejną rozmowę.
```

## Wydania i jak je cofnąć

Każda część z nocy 27.12.2026 ma na `main` jedno scalenie. Cofa je `git revert -m 1 <numer>`.

- **A, Serowina i skoczek, 1.2.0:** 3f4d3b6, [raport 40](raporty/40.md)
- **B, wydajność, 1.3.0:** 09b2a34, [raport 41](raporty/41.md)
- **C, próg i podmuchy, 1.4.0:** 4c68019, [raport 42](raporty/42.md)
- **D, trzy skocznie, 1.5.0:** afd0ddb, [raport 43](raporty/43.md)
- **E, pokój odporny na zerwania, 1.6.0:** `615a293`, [raport 44](raporty/44.md)
- **Ładowanie i obraz na telefonie, 1.6.1:** scalenie „Wydanie 1.6.1”, [raport 45](raporty/45.md)

## Czeka na Adama

- **Ok na wydanie** etapów 4 i 5 na `main`.
- **Do sprawdzenia przy graniu,** od najważniejszego:
  1. Kamera z oczu skoczka i zza pleców: czy migotanie zniknęło i czy rozmycie nie jest za duże.
  2. Menu: przeklikaj kilka skoczni. Czy zdjęcie staje od razu i czy widać przeskok na prawdziwą.
  3. Samouczek: Ustawienia, zakładka Skok, „Samouczek”. Najlepiej daj go komuś, kto nie grał, i nic nie mów.
  4. Pokój: niech ktoś wejdzie z linku w połowie konkursu. Ma oglądać, a w następnym skakać.
  5. Gałązki na liniach z progu i z wieży, etykieta Serowiny w menu.
- **Pomiar płynności** na iPhonie i na Macu ([jak](POMIAR.md)).
- **Sześć prób na telefonie** w pokoju, lista w [raporcie 44](raporty/44.md).
- **Kara za próg** ([raport 42](raporty/42.md)) i trzy nowe skocznie z nazwami ([raport 43](raporty/43.md)).
- **Kroki z sekcji 0:** baza rekordów.
- **Mysz i gładzik:** czy czułość pasuje i czy sam lewy na progu nie przeszkadza.
- **iPhone:** `https://halny.smakuwa.com/?test=1&liczby=1` ma pokazać „ZGADZA SIĘ”. Do tego palec w locie i film z powtórki w Safari.
- **Odsłuch dźwięku,** na słuchawkach: cisza w menu, potem po jednym skoku na Kruczej Grani, Zajęczej Górce, Yukimine i Lodospadzie, konkurs do końca i jeden upadek. Czy „ziii” na Velikiej Sency brzmi jak ludzie.

## Zasady przy budowie, na kolejne rozmowy

- Porównuj z prawdziwym zdjęciem albo nagraniem, zanim coś pokażesz, i sam mów, co odstaje. Po dwóch rundach poprawek bez efektu zostaw to i napisz wprost, czego nie da się tak osiągnąć.
- Patrz na grę tak jak gracz: jego kamera, komputer i telefon w pionie. Zielone testy to za mało.
- Realizm to tekstury, ruch, detale i ujęcia, a nie kolejne postacie.
- Z Deluxe Ski Jump nic nie przenosimy. Zasoby tylko własne albo na wolnej licencji. Bez prawdziwych marek. Zawodnicy mają prawdziwe flagi krajów i nazwiska podobne do prawdziwych (decyzja Adama z 25.12.2026).
- Testów nie wyłączaj ani nie rozluźniaj. Budżet obrazu jest w [ROADMAP.md](ROADMAP.md#zostaje-bez-zmian).
- Bez zakupów, pobierania modeli i PR, dopóki Adam nie poprosi. Na `main` dopiero po jego ok, bo `main` sam się wydaje. Hosting tylko pod halny.smakuwa.com, na darmowym planie.
- Po zmianie wyglądu skoczni zrób od nowa zdjęcia do menu: `node tools/podglady.mjs`.
- Rzeczy już sprawdzone, których nie warto odkrywać drugi raz: [PULAPKI.md](PULAPKI.md).
