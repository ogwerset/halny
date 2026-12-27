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
Halny (repo ogwerset/halny): poprawki po moim graniu, rekordy, potem etap 4 online, waga i płynność. Rób po kolei od A do C. Jeśli nie zmieścisz wszystkiego, skończ i wypchnij całą część, a resztę zostaw w docs/NASTEPNA-ROZMOWA.md.

Najpierw przeczytaj docs/STAN.md, docs/raporty/40.md do 45.md, docs/INTERFEJSY.md (Online, Render i jakość), docs/PULAPKI.md i zasady na końcu docs/NASTEPNA-ROZMOWA.md. Puste pole poniżej znaczy, że tego nie sprawdziłem: pomiń je i nie zgaduj.

MOJE UWAGI
- Kara za próg i podmuchy na dole (za mocno, za słabo, w sam raz):
- Stormvidda, Frostafell, Mossbury (jak się skacze, jak wyglądają, nazwy):
- Maskotka, gejzery, głowa bez kasku:
- Pokój na telefonie, sześć prób z raportu 44:
- Duch i reakcje:
- Ładowanie (napisy, czy gdzieś jeszcze staje):
- Obraz na telefonie (płynność, ostrość):
- Dźwięk:
- Inne:

MÓJ POMIAR (Ustawienia, Obraz, Zmierz płynność)
- Mac:
- iPhone (na wersji 1.6.1 albo nowszej, bo automat jakości na telefonie jest poprawiony):

BAZA REKORDÓW (database_id z Cloudflare, jeśli już założyłem):

A. POPRAWKI PO MOICH UWAGACH
Każda w osobnym commicie. Zmiana fizyki oznacza nowy numer PHYSICS, taśmy i przeliczniki, a rekordy zaczynają się od zera, więc zrób wszystkie zmiany fizyki naraz i przed podłączeniem bazy.

B. REKORDY WSZYSTKICH GRACZY
Tylko jeśli podałem numer bazy: zrób sekcję 0 z docs/NASTEPNA-ROZMOWA.md, sprawdź node tools/rekordy.mjs i node tools/dwoje.mjs do końca, a po wydaniu żywą tabelę w menu i w pokoju.

C. ETAP 4: WAGA I PŁYNNOŚĆ
Przeczytaj docs/PLAN-ONLINE.md (sekcja 11 i etap 4), docs/POMIAR.md i docs/raporty/41.md i 45.md, tam jest już policzone, co ile kosztuje.
1. Waga: zmierz, ile pobiera się do menu i co z tego jest największe. Zejdź do 8 MB. Reszta ma się dociągać w tle, bez czekania przy pierwszym skoku.
2. Płynność: popraw to, co pokazuje mój pomiar, od najdroższego. Na telefonie w locie najwięcej biorą śnieg, skoczek i maszty. Bez pomiaru zostaw płynność i zrób samą wagę.
3. Pokój na telefonie: osobno oglądanie i skok z duchem. Duch dokłada 29 wywołań i na niskiej jakości zostaje po nim tylko kilka zapasu.
Komputer jest ważniejszy niż telefon: wyglądu na Macu nie pogarszaj, pokaż zrzuty przed i po obok siebie.

ZGODY: wszystko na gałąź, na main po moim ok. Przy wydaniu podbij wersję w package.json i MARKETING_VERSION w projekcie Maca. Gdy po wydaniu coś się zepsuje na żywej stronie, cofnij to commitem odwracającym.

ODBIÓR: przed końcem każdej części wszystkie testy, sterowanie, build, node tools/zerwania.mjs i obejrzane kadry, na komputerze i na telefonie w pionie. Potem raport w docs/raporty, zrzuty dla mnie i lista tego, czego nie wiadomo. Dla C punkty z etapu 4 w planie.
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
