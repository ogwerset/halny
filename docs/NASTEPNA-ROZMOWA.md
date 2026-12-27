# Od czego zacząć następnym razem

Części A-D z nocy 27.12.2026 są na `main` (wersja 1.5.0): Serowina i skoczek, wydajność, próg i podmuchy, trzy skocznie. Część E, czyli etap 3 trybu online, jest gotowa na gałęzi `ogserwer/modest-darwin-f38e2h` i czeka na ok Adama: [raport 44](raporty/44.md). Tabela rekordów czeka na bazę. Kolejność dalej jest w [planie](PLAN-ONLINE.md), w sekcji 12, a języki idą na końcu, przed publicznym startem.

## 0. Włączenie rekordów, w tej kolejności

Nowa fizyka (numer 3) jest już wydana, więc bazę można zakładać i podłączać.

1. **Baza rekordów, klika Adam:** Cloudflare, D1 SQL Database, Create Database, nazwa `halny-rekordy`, Data location: Specify jurisdiction, European Union. Obszaru nie da się potem zmienić, a z GitHuba baza sama nie powstanie, bo tamten token nie ma do niej prawa. Tak samo druga, testowa: `halny-rekordy-proba`.
2. **Numer bazy** (`database_id`) wpisać do `wrangler.jsonc` i odkomentować linię `d1_databases`. Z pustym numerem całe wydanie padnie, a na stronie zostanie stara wersja. Dopiero wtedy działają też `tools/rekordy.mjs` i koniec `tools/dwoje.mjs`.
3. **Wydanie na `main`** i sprawdzenie, że tabela w menu pisze „Nikt” zamiast „ruszy wkrótce”.
4. **Po wydaniu:** `https://halny.smakuwa.com/api/stan` ma oddać `"przez": null`. Każda inna wartość znaczy, że ruch idzie przez smakuwa-proxy. Propozycja dla Adama: osobna trasa `halny.smakuwa.com/*` bez programu (Worker: None). Tras smakuwy nie ruszamy sami.
5. **Próba:** Mac i iPhone w jednym pokoju kończą konkurs, rekord z jednego widać na drugim.

## 1. Prompt na następną rozmowę

Najpierw wydanie etapu 3 i poprawki po graniu, potem etap 4 z planu. Zanim go wkleisz, uzupełnij uwagi i pomiar.

```text
Halny (repo ogwerset/halny): wydanie etapu 3, poprawki po moim graniu, potem etap 4 online, płynność i waga. Rób po kolei od A do C. Jeśli nie zmieścisz wszystkiego, skończ i wypchnij całą część, a resztę zostaw w docs/NASTEPNA-ROZMOWA.md.

Najpierw przeczytaj docs/STAN.md, docs/raporty/40.md do 44.md, docs/INTERFEJSY.md (Online, Render i jakość), docs/PULAPKI.md i zasady na końcu docs/NASTEPNA-ROZMOWA.md.

UWAGI PO GRANIU (Serowina, próg, podmuchy na dole, Stormvidda, Frostafell, Mossbury):
NAZWY SKOCZNI, jeśli zmieniam (propozycje w raporcie 43):
MÓJ POMIAR (Ustawienia, Obraz, Zmierz płynność), Mac i iPhone:

A. WYDANIE ETAPU 3
Zgadzam się, żeby etap 3 z gałęzi ogserwer/modest-darwin-f38e2h wszedł na main. Scal go jednym scaleniem, podbij wersję do 1.6.0 w package.json i MARKETING_VERSION w projekcie Maca, puść wszystkie testy, sterowanie, build, node tools/dwoje.mjs i node tools/zerwania.mjs. Po wydaniu sprawdź żywą stronę i zostaw mi listę na telefon z raportu 44. Gdy coś się zepsuje, cofnij to commitem odwracającym.
Jeśli baza rekordów już stoi, zrób też sekcję 0 z docs/NASTEPNA-ROZMOWA.md.

B. POPRAWKI PO MOICH UWAGACH
Każda w osobnym commicie, na gałąź, na main po moim ok. Zmiana fizyki oznacza nowy numer PHYSICS, taśmy i przeliczniki, więc zrób wszystkie zmiany fizyki naraz.

C. ETAP 4: PŁYNNOŚĆ I WAGA
Przeczytaj docs/PLAN-ONLINE.md (sekcja 11), docs/POMIAR.md i docs/raporty/41.md, tam jest już policzone, co ile kosztuje. Zejdź z pobieraniem do menu do 8 MB i popraw płynność tam, gdzie mój pomiar pokazuje problem. Tnij od najdroższego. W pokoju na telefonie sprawdź osobno oglądanie i skok z duchem: duch dokłada 29 wywołań i na niskiej jakości zostaje tylko kilka zapasu. Komputer jest ważniejszy niż telefon: wyglądu na Macu nie pogarszaj, porównaj zrzuty przed i po. Bez mojego pomiaru zrób samą wagę, a płynność zostaw.
Na gałąź, na main po moim ok.

ODBIÓR: po każdej części raport w docs/raporty, zrzuty dla mnie i lista tego, czego nie wiadomo. Dla C punkty z etapu 4 w planie.
```

## Wydania i jak je cofnąć

Każda część z nocy 27.12.2026 ma na `main` jedno scalenie. Cofa je `git revert -m 1 <numer>`.

- **A, Serowina i skoczek, 1.2.0:** 3f4d3b6, [raport 40](raporty/40.md)
- **B, wydajność, 1.3.0:** 09b2a34, [raport 41](raporty/41.md)
- **C, próg i podmuchy, 1.4.0:** 4c68019, [raport 42](raporty/42.md)
- **D, trzy skocznie, 1.5.0:** afd0ddb, [raport 43](raporty/43.md)
- **E, pokój odporny na zerwania:** tylko na gałęzi `ogserwer/modest-darwin-f38e2h`, [raport 44](raporty/44.md)

## Czeka na Adama

- **Ok na wydanie etapu 3** ([raport 44](raporty/44.md)), potem sześć prób na telefonie z tego raportu.
- **Granie w nowe rzeczy z `main`:** czy kara za próg jest w sam raz ([raport 42](raporty/42.md)), jak skacze się na trzech nowych skoczniach i czy zostają ich nazwy ([raport 43](raporty/43.md)).
- **Kroki z sekcji 0:** baza rekordów.
- **Mysz i gładzik:** czy czułość pasuje i czy sam lewy na progu nie przeszkadza.
- **iPhone:** `https://halny.smakuwa.com/?test=1&liczby=1` ma pokazać „ZGADZA SIĘ”. Do tego palec w locie i film z powtórki w Safari.
- **Odsłuch dźwięku,** na słuchawkach: cisza w menu, potem po jednym skoku na Kruczej Grani, Zajęczej Górce, Yukimine i Lodospadzie, konkurs do końca i jeden upadek. Czy „ziii” na Velikiej Sency brzmi jak ludzie.
- **Pomiar płynności** na iPhonie i na Macu ([jak](POMIAR.md)). Jeśli telefon ma mniej niż 30 FPS, płynność w etapie 4 idzie przed wagą.

## Zasady przy budowie, na kolejne rozmowy

- Porównuj z prawdziwym zdjęciem albo nagraniem, zanim coś pokażesz, i sam mów, co odstaje. Po dwóch rundach poprawek bez efektu zostaw to i napisz wprost, czego nie da się tak osiągnąć.
- Patrz na grę tak jak gracz: jego kamera, komputer i telefon w pionie. Zielone testy to za mało.
- Realizm to tekstury, ruch, detale i ujęcia, a nie kolejne postacie.
- Z Deluxe Ski Jump nic nie przenosimy. Zasoby tylko własne albo na wolnej licencji. Bez prawdziwych marek. Zawodnicy mają prawdziwe flagi krajów i nazwiska podobne do prawdziwych (decyzja Adama z 25.12.2026).
- Testów nie wyłączaj ani nie rozluźniaj. Budżet obrazu jest w [ROADMAP.md](ROADMAP.md#zostaje-bez-zmian).
- Bez zakupów, pobierania modeli i PR, dopóki Adam nie poprosi. Na `main` dopiero po jego ok, bo `main` sam się wydaje. Hosting tylko pod halny.smakuwa.com, na darmowym planie.
- Rzeczy już sprawdzone, których nie warto odkrywać drugi raz: [PULAPKI.md](PULAPKI.md).
