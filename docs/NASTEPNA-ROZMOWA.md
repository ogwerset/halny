# Od czego zacząć następnym razem

Wszystkie części A-E z nocy 27.12.2026 oraz ładowanie i obraz na telefonie są na `main`, wersja 1.6.1: Serowina i skoczek, wydajność, próg i podmuchy, trzy skocznie, etap 3 trybu online. Tabela rekordów czeka na bazę (sekcja 0). Kolejność dalej jest w [planie](PLAN-ONLINE.md), w sekcji 12, a języki idą na końcu, przed publicznym startem.

## 0. Włączenie rekordów, w tej kolejności

Nowa fizyka (numer 3) jest już wydana, więc bazę można zakładać i podłączać.

1. **Baza rekordów, klika Adam:** Cloudflare, D1 SQL Database, Create Database, nazwa `halny-rekordy`, Data location: Specify jurisdiction, European Union. Obszaru nie da się potem zmienić, a z GitHuba baza sama nie powstanie, bo tamten token nie ma do niej prawa. Tak samo druga, testowa: `halny-rekordy-proba`.
2. **Numer bazy** (`database_id`) wpisać do `wrangler.jsonc` i odkomentować linię `d1_databases`. Z pustym numerem całe wydanie padnie, a na stronie zostanie stara wersja. Dopiero wtedy działają też `tools/rekordy.mjs` i koniec `tools/dwoje.mjs`.
3. **Wydanie na `main`** i sprawdzenie, że tabela w menu pisze „Nikt” zamiast „ruszy wkrótce”.
4. **Po wydaniu:** `https://halny.smakuwa.com/api/stan` ma oddać `"przez": null`. Każda inna wartość znaczy, że ruch idzie przez smakuwa-proxy. Propozycja dla Adama: osobna trasa `halny.smakuwa.com/*` bez programu (Worker: None). Tras smakuwy nie ruszamy sami.
5. **Próba:** Mac i iPhone w jednym pokoju kończą konkurs, rekord z jednego widać na drugim.

## 1. Prompt na następną rozmowę

Poprawki po graniu, rekordy, potem etap 4 z planu. Puste pola uzupełnia Adam, a puste zostawione znaczą „pomiń”.

```text
Halny (repo ogwerset/halny): budujemy dalej, etap 4 (waga, płynność, pokój na telefonie), potem etap 5 (samouczek). Rób po kolei od A do D. Jeśli nie zmieścisz wszystkiego, skończ i wypchnij całą część, a resztę zostaw w docs/NASTEPNA-ROZMOWA.md.

Na main jest wersja 1.6.1 (32236a4). Nie grałem jeszcze w ostatnie zmiany i nie mam pomiarów z iPhone'a ani Maca. Nie czekaj na nie i nie pytaj o nie: decyduj sam, a w raporcie napisz, co założyłeś i co mam sprawdzić, gdy będę grał. Dotyczy to tylko mojego grania. Twoje testy i oglądanie gry zostają bez zmian. Ten prompt jest nowszy niż ten w docs/NASTEPNA-ROZMOWA.md na main.

Najpierw przeczytaj docs/STAN.md, docs/raporty/41.md, 44.md i 45.md, docs/INTERFEJSY.md (Online, Render i jakość), docs/PULAPKI.md, docs/PLAN-ONLINE.md (sekcje 5, 11 i etapy 4-5) i zasady na końcu docs/NASTEPNA-ROZMOWA.md.

A. WAGA
Do menu pobiera się 11,2 MB, zejdź do 8 MB. Najwięcej ważą skoczek (skoczek.glb, 4 MB) i świerki (dwa pliki, razem 3,7 MB). Najpierw pokaż, co ile waży, potem tnij od największego. Czego nie widać w menu, dociągaj w tle, ale pierwszy skok nie może na to czekać ani zmieniać wyglądu w locie. Ładowanie sprawdź przez node tools/ladowanie.mjs, przed i po: ma być krótsze i dalej bez postojów.

B. PŁYNNOŚĆ BEZ MOJEGO POMIARU
Pracuj na proporcjach z node tools/koszt.mjs i node tools/telefon.mjs. Na telefonie w locie najwięcej biorą śnieg, skoczek i maszty. Potanij je na niskiej i średniej jakości, od najdroższego, i pokaż kadry przed i po obok siebie. Na wysokiej jakości i na Macu obraz ma zostać taki sam. FPS w chmurze nie da się zmierzyć, więc podawaj procenty i nie obiecuj klatek.

C. POKÓJ NA TELEFONIE
Osobno sprawdź oglądanie i skok z duchem. Duch dokłada 29 wywołań i na niskiej jakości zostaje po nim tylko kilka zapasu, więc go potanij.

D. SAMOUCZEK (ETAP 5)
Zbuduj go według etapu 5 w planie: trzy prawdziwe skoki (wybicie, lot, lądowanie), resztę robi src/core/pilot.js, osobno dla klawiatury, myszy i palca. Po każdym skoku jedno zdanie, co poszło nie tak i ile kosztowało. Da się go pominąć i włączyć ponownie w ustawieniach. Do tego wyjaśnienie wiatru, not i belki jednym zdaniem po dotknięciu na planszy wyniku. Bez nowych stylów i bez zaśmiecania menu. Plan każe pokazać mi zrzuty w połowie: tym razem wybierz sam najlepszą wersję, dokończ i pokaż zrzuty na końcu.

NIE RUSZAJ: fizyki i sterowania (jeszcze ich nie oceniłem), tabeli rekordów i kont (czekają na moją bazę w Cloudflare), tras smakuwy.

ZGODY: wszystko na gałąź, każda część w osobnym commicie, na main po moim ok. Przy wydaniu podbij wersję w package.json i package-lock.json oraz MARKETING_VERSION w projekcie Maca. Gdy po wydaniu coś się zepsuje na żywej stronie, cofnij to commitem odwracającym.

ODBIÓR: przed końcem każdej części wszystkie testy, sterowanie (node tools/controls.mjs, w porcjach), build, node tools/zerwania.mjs i obejrzane kadry, na komputerze i na telefonie w pionie. Potem raport w docs/raporty, zrzuty dla mnie, lista tego, czego nie wiadomo, krótka lista rzeczy do sprawdzenia, gdy zagram, i prompt na kolejną rozmowę.
```

## Wydania i jak je cofnąć

Każda część z nocy 27.12.2026 ma na `main` jedno scalenie. Cofa je `git revert -m 1 <numer>`.

- **A, Serowina i skoczek, 1.2.0:** 3f4d3b6, [raport 40](raporty/40.md)
- **B, wydajność, 1.3.0:** 09b2a34, [raport 41](raporty/41.md)
- **C, próg i podmuchy, 1.4.0:** 4c68019, [raport 42](raporty/42.md)
- **D, trzy skocznie, 1.5.0:** afd0ddb, [raport 43](raporty/43.md)
- **E, pokój odporny na zerwania, 1.6.0:** `615a293`, [raport 44](raporty/44.md)
- **Ładowanie i obraz na telefonie, 1.6.1:** `32236a4`, [raport 45](raporty/45.md)

## Czeka na Adama

- **Sześć prób na telefonie** w pokoju, lista w [raporcie 44](raporty/44.md).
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
