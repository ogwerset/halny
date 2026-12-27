# Od czego zacząć następnym razem

Etap 2 trybu online (pokój na żywo, rekordy wszystkich graczy), 13 poprawek i mysz jak w DSJ są na `main`, tylko tabela rekordów jest wyłączona, bo baza w Cloudflare jeszcze nie stoi: [raport 37](raporty/37.md). Doszła też Hala Serowina z maskotką, płynnym serem i gejzerem: [raport 38](raporty/38.md) i [39](raporty/39.md). Kolejność dalej jest w [planie](PLAN-ONLINE.md), w sekcji 12, a języki idą na końcu, przed publicznym startem.

## 0. Włączenie rekordów, w tej kolejności

Nowa fizyka (numer 3) jest już wydana, więc bazę można zakładać i podłączać.

1. **Baza rekordów, klika Adam:** Cloudflare, D1 SQL Database, Create Database, nazwa `halny-rekordy`, Data location: Specify jurisdiction, European Union. Obszaru nie da się potem zmienić, a z GitHuba baza sama nie powstanie, bo tamten token nie ma do niej prawa. Tak samo druga, testowa: `halny-rekordy-proba`.
2. **Numer bazy** (`database_id`) wpisać do `wrangler.jsonc` i odkomentować linię `d1_databases`. Z pustym numerem całe wydanie padnie, a na stronie zostanie stara wersja. Dopiero wtedy działają też `tools/rekordy.mjs` i koniec `tools/dwoje.mjs`.
3. **Wydanie na `main`** i sprawdzenie, że tabela w menu pisze „Nikt” zamiast „ruszy wkrótce”.
4. **Po wydaniu:** `https://halny.smakuwa.com/api/stan` ma oddać `"przez": null`. Każda inna wartość znaczy, że ruch idzie przez smakuwa-proxy. Propozycja dla Adama: osobna trasa `halny.smakuwa.com/*` bez programu (Worker: None). Tras smakuwy nie ruszamy sami.
5. **Próba:** Mac i iPhone w jednym pokoju kończą konkurs, rekord z jednego widać na drugim.

## 1. Prompt na następną rozmowę

Zebrane 27.12.2026 w nocy: uwagi Adama po Hali Serowinie, przegląd wydajności, nowe skocznie i to, co czekało wcześniej (próg, wiatr na dole, etap 3 online).

```text
Halny (repo ogwerset/halny): poprawki Serowiny i skoczka, wydajność, fizyka progu, trzy nowe skocznie, potem etap 3 online. Rób po kolei od A do E. Jeśli nie zmieścisz wszystkiego, skończ i wypchnij całą część, a resztę zostaw w docs/NASTEPNA-ROZMOWA.md.

Najpierw przeczytaj docs/STAN.md, docs/raporty/38.md i 39.md, docs/INTERFEJSY.md (Maskotka, Render i jakość, Online), docs/PULAPKI.md i zasady na końcu docs/NASTEPNA-ROZMOWA.md. Zacznij od moich uwag po graniu w pokoju i myszą, jeśli je tu dopisałem:
UWAGI PO GRANIU:

ZGODY: części A, B, C i D wrzucasz na main od razu, bez pytania mnie, żebym rano miał je gotowe do grania. Każdą osobno, gdy jest skończona: wszystkie testy, sterowanie, build i obejrzane kadry, potem main, sprawdzenie żywej strony i dokumentacja. Jeśli część nie przechodzi testów albo wygląda gorzej niż przedtem, zostaje na gałęzi, a Ty idziesz dalej. Gdy po wydaniu coś się zepsuje na żywej stronie, cofnij to commitem odwracającym. Część E tylko na gałąź, na main po moim ok. Każda część w osobnych commitach, a w raporcie napisz, którym commitem ją cofnąć. Przy każdym wydaniu podbij wersję w package.json i MARKETING_VERSION w projekcie Maca, bo numer widać na ekranie startowym.

A. SEROWINA I SKOCZEK
1. Ruchy maskotki czasami wyglądają dziwnie. Obejrzyj klatka po klatce każdy numer (uścisk, piątka, oblewanie, poślizg, zmartwienie, czekanie w miejscu) i przejścia między nimi: node tools/maskotka.mjs. Popraw dziwne pozy i przeskoki.
2. Tocząca się gomółka i mysz nie mogą być naraz. Przy jednym skoku najwyżej jeden smaczek, czasem żaden, wybrany z samego skoku, żeby powtórka i pokój pokazywały to samo (world/night/smaczki.js).
3. Gejzery, mechanika i wygląd (gejzer.js, ciecz.js). Teraz bryzgi idą w równych odstępach co 1,05 s, a ser to kule i płaskie placki. Miejsce i siła mają wynikać z uderzeń ciała o zeskok, a ser ma być gęsty i ciągnący się. Porównaj z prawdziwymi nagraniami gęstej cieczy i gejzerów.
4. Easter egg: gdy w treningu wybiorę Halę Serowinę, cały interfejs robi się serowy (menu, ustawienia, belka, pasek lotu, karta wyniku, powtórka, pauza). Inna skocznia albo inny tryb przywraca zwykły. Bez podpowiedzi w grze. Napisy czytelne, stany widoczne, układ i sterowanie bez zmian. Sprawdź na komputerze i na telefonie w pionie.
5. Noga wchodzi w brzuch w niektórych pozycjach. Zmierz to dla skoczka we wszystkich pozach: belka, najazd, telemark, głęboki przysiad po lądowaniu, cieszynki, upadki. Napisz, gdzie i o ile cm udo wchodziło w tułów przed i po. To samo sprawdź u maskotki. Dodaj test, który tego pilnuje.
6. Po spadnięciu kasku skoczek ma mieć łysą głowę, która wygląda naturalnie, zamiast kominiary. Teraz jest to prosta bryła hood() w src/game/jumper/breakage.js, bo model nie ma czaszki pod kaskiem. Zrób prawdziwą czaszkę z uszami i skórą dopasowaną do twarzy (tools/blender/skoczek: glowa.py, twarz.py), bez szwu na czole i karku, i pokaż ją z bliska z kilku stron. Po zmianie modelu puść lod-skoczek.mjs, kolejność jest w docs/PULAPKI.md.

B. PRZEGLĄD WYDAJNOŚCI
Aplikacja na MacBooku Air działa wolno, a Mac i przeglądarki powinny to udźwignąć. Cel: ten sam wygląd taniej, a nie obcinanie jakości. Prawdziwe FPS da tylko mój pomiar (Ustawienia, Obraz, Zmierz płynność), chmura pokazuje same proporcje.
MÓJ POMIAR:
Znalezione w kodzie, jeszcze niezmierzone:
- Aplikacja startuje od Ultra (do 6,5 mln pikseli, pełna Retina), a przeglądarka od Wysokiej (do 3,1 mln).
- post.js: obraz RGBA16F z MSAA 4x i głębią float, przy pełnej Retinie bardzo dużo pamięci na klatkę. Kandydat: 2 próbki, bo i tak jest osobny krok wygładzania SMOOTH.
- quality.js: automat schodzi ze szczebla tylko w spokojnej chwili, a w locie tnie same piksele i dopiero powyżej 30 ms na klatkę. Po dwóch obniżeniach bez efektu wraca wyżej i przestaje pilnować, co na ekranie 60 Hz może się zdarzyć przez zaokrąglanie klatek do 33 ms.
- Do sprawdzenia: shader śniegu, AO, FINAL, drzewa i tłum, sceny szykowane w tle zaraz po starcie, limit 30 klatek w trybie niskiego zużycia energii.
Oddaj listę: co ile kosztuje, co poprawione, obraz przed i po obok siebie.

C. FIZYKA, przed nowymi skoczniami, bo po niej i tak trzeba przeliczyć wszystkie
- Zepsuty próg, czyli wybicie za wcześnie albo za późno, ma mocniej skracać skok, tak jak w prawdziwych zawodach. Najpierw znajdź w źródłach, ile naprawdę kosztuje błąd, i zapisz w raporcie liczby przed zmianą i po. Nie czekaj na moją odpowiedź.
- Podmuchy na dole, w końcówce lotu nad zeskokiem, mają dawać więcej metrów.
- Stan przed zmianą jest w docs/raporty/37.md: spóźnienie o 50 ms prawie nic nie kosztuje, a pośpiech o 50 ms już dużo.
- Bezbłędny skok bez wiatru ma lądować tam, gdzie dziś. Kary i nagrody takie same dla klawiatury, myszy, palca i komputera.
- Po zmianie: PHYSICS w górę, node tools/tasmy.mjs, node tools/przeliczniki.mjs, raport balansu i ryzyka. Rekordy zaczynają się wtedy od zera, więc bazę D1 podłącz dopiero po wydaniu tej fizyki.

D. TRZY NOWE SKOCZNIE
Własne nazwy, okolice i sponsorzy z gry, bez prawdziwych nazw i marek. Nazwy zaproponuj sam, po trzy do wyboru, i zacznij od swojej pierwszej. Wzór, jak dodać skocznię do końca, to commit a630d13 (Hala Serowina): hills.js, sites.js, looks.js, okolice.js, dźwięk miejsca, przeliczniki, taśmy, miniatura w menu, testy, dokumenty.
1. Mamut o profilu takim jak Vikersund: leci się długo i nisko nad zeskokiem. Punkt wyjścia: K200, HS240, próg 2,64 m, najazd 36 stopni i 134 m, zeskok 34,3 stopnia, ok. 108 km/h na progu. Te liczby są ze skisprungschanzen.com i Wikipedii, resztę profilu weź z certyfikatu FIS. Ma się wyraźnie różnić od Wielkiego Orlika (K200, HS234, próg 3,9 m): pokaż wysokość lotu nad stokiem na obu.
2. Skocznia ze śniegu na zboczu góry, jak ta na Islandii (Hlíðarfjall, Akureyri), na której Ryoyu Kobayashi skoczył 291 m w kwietniu 2024. FIS nie uznał tego za rekord. Bez trybun i wieży, usypany rozbieg i próg, surowe góry, pusto. Najlepsze skoki mają dolatywać do okolic 290 m. Znana jest tylko największa stromizna, 36 stopni, więc resztę oszacuj ze zdjęć i nagrań i napisz, co jest szacunkiem.
3. Mała, niska skocznia K50, o charakterze Anglii K50 z Deluxe Ski Jump 2.1: krótki, niski lot. Bierzemy sam pomysł, a nie profil, liczby, grafikę ani nazwę z tamtej gry. Własny profil i angielska wieś dookoła. Ma się wyraźnie różnić od Zajęczej Górki (K55).
Na każdej: bezbłędny skok komputera przy K, długi lot da się ustać, ryzyko w granicach testów, kadry obok prawdziwych zdjęć.

E. ETAP 3: POKÓJ ODPORNY NA ŻYCIE
Przeczytaj docs/PLAN-ONLINE.md (sekcje 2-5 i 12) i docs/raporty/37.md. Sprawdź, czy https://halny.smakuwa.com/api/stan odpowiada.
Już jest: powrót po zerwaniu i po odświeżeniu strony, dosyłanie ruchów, przejęcie roli gospodarza, sprawdzanie zegara skoku, następny konkurs w tym samym pokoju. Zbuduj resztę: zasady zerwań z sekcji 4 do końca (30 s na dosłanie ruchów, dwa zielone światła), ducha prowadzącego albo wybranej osoby we własnej kolejce, trzy reakcje bez czatu, „Skaczesz następny” z dźwiękiem, niegasnący ekran telefonu.
Testy na każdy przypadek zerwania, także z opóźnioną i gubiącą siecią. Nowe napisy tylko w src/online/teksty.js.

ODBIÓR: po każdej części raport w docs/raporty, zrzuty dla mnie i lista tego, czego nie wiadomo. Dla C tabela przed i po. Dla E punkty z etapu 3 w planie, na dwóch przeglądarkach naraz, w tym jednej w rozmiarze telefonu w pionie, i krótka lista, co mam sprawdzić na telefonie.
```

## Wydania i jak je cofnąć

Każda część promptu z sekcji 1 ma na `main` jedno scalenie. Cofa je `git revert -m 1 <numer>`.

- **A, Serowina i skoczek, 1.2.0:** 3f4d3b6, [raport 40](raporty/40.md)
- **B, wydajność, 1.3.0:** 09b2a34, [raport 41](raporty/41.md)
- **C, próg i podmuchy, 1.4.0:** 4c68019, [raport 42](raporty/42.md)
- **D, trzy skocznie, 1.5.0:** NUMER_D, [raport 43](raporty/43.md)

## Czeka na Adama

- **Kroki z sekcji 0:** baza rekordów.
- **Mysz i gładzik:** czy czułość pasuje i czy sam lewy na progu nie przeszkadza.
- **iPhone:** `https://halny.smakuwa.com/?test=1&liczby=1` ma pokazać „ZGADZA SIĘ”. Do tego palec w locie i film z powtórki w Safari.
- **Odsłuch dźwięku,** na słuchawkach: cisza w menu, potem po jednym skoku na Kruczej Grani, Zajęczej Górce, Yukimine i Lodospadzie, konkurs do końca i jeden upadek. Czy „ziii” na Velikiej Sency brzmi jak ludzie.
- **Pomiar płynności** na iPhonie i na Macu ([jak](POMIAR.md)). Jeśli telefon ma mniej niż 30 FPS, etap 4 (płynność) idzie przed etapem 3.

## Zasady przy budowie, na kolejne rozmowy

- Porównuj z prawdziwym zdjęciem albo nagraniem, zanim coś pokażesz, i sam mów, co odstaje. Po dwóch rundach poprawek bez efektu zostaw to i napisz wprost, czego nie da się tak osiągnąć.
- Patrz na grę tak jak gracz: jego kamera, komputer i telefon w pionie. Zielone testy to za mało.
- Realizm to tekstury, ruch, detale i ujęcia, a nie kolejne postacie.
- Z Deluxe Ski Jump nic nie przenosimy. Zasoby tylko własne albo na wolnej licencji. Bez prawdziwych marek. Zawodnicy mają prawdziwe flagi krajów i nazwiska podobne do prawdziwych (decyzja Adama z 25.12.2026).
- Testów nie wyłączaj ani nie rozluźniaj. Budżet obrazu jest w [ROADMAP.md](ROADMAP.md#zostaje-bez-zmian).
- Bez zakupów, pobierania modeli i PR, dopóki Adam nie poprosi. Na `main` dopiero po jego ok, bo `main` sam się wydaje. Hosting tylko pod halny.smakuwa.com, na darmowym planie.
- Rzeczy już sprawdzone, których nie warto odkrywać drugi raz: [PULAPKI.md](PULAPKI.md).
