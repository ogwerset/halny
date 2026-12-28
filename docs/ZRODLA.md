# Źródła

## Skąd się wzięły liczby

Przy planowaniu (23.12.2026) pełne teksty publikacji były niedostępne, bo sieć środowiska blokuje te strony. Poniższe fakty pochodzą ze streszczeń w wynikach wyszukiwania. **Przed użyciem liczby do strojenia trzeba otworzyć źródło.**

| Fakt | Źródło |
|---|---|
| Suma prędkości przy wybiciu osiąga szczyt ok. 0,3 s po jego rozpoczęciu | [Przegląd, PMC4780482](https://pmc.ncbi.nlm.nih.gov/articles/PMC4780482) |
| Pionowa prędkość wybicia co najmniej ok. 2,5 m/s; 0,1 m/s więcej to ok. 1,2 m odległości | [ISBS, za Müllerem 2009](https://ojs.ub.uni-konstanz.de/cpa/article/view/6076/5556) |
| Przykład obliczeń z kątem natarcia 35,5° i kątem ciało–narta 9,5°; siła nośna i opór tego samego rzędu | [Müller, The physics of ski jumping](https://cds.cern.ch/record/1009275/files/p269.pdf) |
| Symulacja lotu oparta na pomiarach w tunelu aerodynamicznym | [Müller i in., Nature 1995](https://www.nature.com/articles/375455a0.pdf) |
| Najlepszy stosunek siły nośnej do oporu przy ok. 25° | [Pomiary modelu w stylu V](https://www.researchgate.net/publication/226767330_Aerodynamic_force_data_for_a_V-style_ski_jumping_flight) |
| Ustawienie nart w locie a wynik | [MDPI Biology 11/671](https://www.mdpi.com/2079-7737/11/5/671) |
| Same narty: najlepszy stosunek 1,55 przy V 22,5° | [Sports Engineering 2019](https://link.springer.com/article/10.1007/s12283-019-0298-1) |
| Sztywność, częstotliwości i tłumienie nart skokowych w laboratorium | [Static and dynamic characteristics of jumping skis](https://sponet.de/sponet/Record/3049849?lng=en) |
| Równoważna wysokość upadku: h = v²/(2g), v prostopadłe do stoku | [Sports Engineering 2015](https://link.springer.com/article/10.1007/s12283-015-0182-6) |
| Większość lądowań odpowiada upadkowi z mniej niż 1 m | [NASA, przykład](https://pumas.gsfc.nasa.gov/sites/default/files/examples/05_10_99_1.pdf) i [arXiv 1611.04448](https://pdf.arxiv.org/pdf/1611.04448), za Müllerem; nie ustaliłem, z którego z nich pochodzi zdanie |
| Lot zwykle nie wyżej niż 3–4,5 m nad zeskokiem | [Smithsonian](https://ssec.si.edu/stemvisions-blog/falling-style-science-ski-jumping), źródło popularne, do potwierdzenia |
| Typowo ok. 95 km/h na dużej skoczni i 105 km/h na mamucie; nachylenie przy HS 31° i 28° | [Wikipedia: Ski jumping hill](https://en.wikipedia.org/wiki/Ski_jumping_hill), do potwierdzenia |
| Upadki przy lądowaniu to ok. 70% zdarzeń urazowych w PŚ kobiet | [PMC6923946](https://pmc.ncbi.nlm.nih.gov/articles/PMC6923946) i [kohorta z trzech sezonów](https://experts.umn.edu/en/publications/injuries-in-elite-womens-ski-jumping-a-cohort-study-following-thr/) |
| Narta do 145% wzrostu, zależnie od BMI | [FIS, sprzęt 2025/26](https://assets.fis-ski.com/f/252177/x/378627bb31/merged-specifications-for-cc_jp_nc_competiton-equipment_2025_26-marked-up.pdf) |

**Czego nie znaleźliśmy:** pomiarów ugięcia nart w locie, częstości upadków na jeden skok, dokładnych potrąceń sędziów na sezon 2026/27. Wartości gry w tych miejscach są decyzją projektową.

**Fizyka z `src/core/tuning.js`:** publikacji nie dało się otworzyć ze środowiska pracy, więc stałe siły nośnej, oporu, równowagi i lądowania są decyzją projektową, dobraną do prędkości na progu, długości i wysokości prawdziwych skoków. Nie są przepisane z żadnego źródła ani gry.

## Pozycja w locie

Do zadania 25. Przeczytane w oryginale 23.12.2026.

- **Pierwsze pół sekundy lotu:** oś ciała 63, potem 57 i 52 stopnie do poziomu, kąt do nart 75, 42 i 28, tułów 53, 30 i 20; narty podnoszą się o 34 stopnie i każda odchodzi w V o 13: [Yu 2023, PMC9983218](https://pmc.ncbi.nlm.nih.gov/articles/PMC9983218/), tabele 1 i 2. Stąd kolejność ruchu za progiem w `jumper/motion.js` i tempo V w `core/flight.js`
- **Pomiar 15 m za progiem:** 29 zawodników słoweńskiej czołówki, po siedem skoków, HS95, prawie bez wiatru. Średnio: tułów do poziomu 21 stopni, nogi do poziomu 51, nogi do nart 38, biodro 152, narty do poziomu 15. Odchylenia 5-8 stopni: [Kinematic Structure at the Early Flight Position, PMC3588694](https://pmc.ncbi.nlm.nih.gov/articles/PMC3588694/)
- **Jak ma się zmieniać:** kąt natarcia rośnie przez cały lot, kąt ciało-narty jak najszybciej spada do minimum, biodro ok. 160 stopni, rozwarcie nart ok. 35. Prędkość wybicia 2-3 m/s. W tunelu badano kąt natarcia 20-45 i kąt ciało-narty 0-20: [Jung, Staat, Müller 2014](https://congress.cimne.com/iacm-eccomas2014/admin/files/filePaper/p584.pdf)
- **Nie przeczytane:** Schmölzer i Müller 2005, pomiary z igrzysk 2002, znane tylko ze streszczenia. `cds.cern.ch` oddał zamiast pliku stronę sprawdzającą przeglądarkę.

## Przeliczniki za wiatr i belkę

Do zadania 44. Przeczytane w oryginale 23.12.2026: regulamin, norma budowy skoczni i dwa arkusze wyników. **W grze od 25.12.2026:** liczby każdej skoczni liczy tą samą procedurą `tools/przeliczniki.mjs`, a trzy skoki z arkuszy sprawdza `tests/scoring.test.js`.

**Jak to działa**

- **Każda skocznia ma własne liczby**, drukowane na arkuszu wyników. Nie ma jednego wzoru dla wszystkich. Liczy się je programem do projektowania skoczni: o ile metrów zmienia skok 3 m/s pod narty, 3 m/s w plecy i rozbieg krótszy o 3 m, wszystko podzielone przez 3 i przemnożone przez punkty za metr. Punkt odniesienia to skok w połowie między K i HS: [norma budowy skoczni 2018, rozdział 5](https://assets.fis-ski.com/f/252177/5ba64e29f2/construction-norm-2018-2.pdf)
- **Wiatr w plecy liczy się 1,5 raza mocniej** niż pod narty, na obu arkuszach.
- **Belka to punkty za metr rozbiegu**, a nie za numer belki.
- **Trener obniża belkę:** punkty tylko po skoku na co najmniej 95% HS: [regulamin ICR, art. 422.1](https://assets.fis-ski.com/f/252177/x/c67426c343/icr-ski-jumping-2024_e_clean.pdf)
- **Pomiar wiatru:** przyrządy co najmniej na progu, w połowie i na końcu odległości do K (art. 415.3).
- **Punkty za metr:** tabela w art. 433.2. K60-69 to 2,4, K135-164 to 1,6.

**Arkusze**

- [Zao, HS102, 26.01.2025](https://www.fis-ski.com/DB/v2/download/competition-attachment/c32f5468-64da-11f1-b635-1866da7ef77e.pdf): wiatr 8,00 / 12,00 punktu za 1 m/s, belka 7,00 punktu za metr. Wszystkie 30 skoków zgadza się z mnożeniem wiatru przez przelicznik, co do 0,1 punktu.
- [Klingenthal, HS140, 4.10.2026](https://www.fis-ski.com/DB/v2/download/competition-attachment/e967ebf5-d2bf-4ba5-99e1-fca44e45a9c6.pdf): wiatr 10,80 / 16,20, belka 7,67. Zgadza się wszystkich 48 skoków, które dało się odczytać.
- **Znane tylko ze streszczenia w wyszukiwarce**, bo serwer FIS oddał błąd: Predazzo HS141 (wiatr 12,60 / 18,90, belka 7,20) i HS107 (wiatr 9,00 / 13,50, belka 6,00).

**Czego nadal nie wiadomo:** w ilu punktach mierzy się wiatr w Pucharze Świata i z jakimi wagami liczy się średnią. Regulamin odsyła do osobnych zasad, których nie znaleźliśmy.

**Starsze źródła:** wzór (HS - 36) / 20 metrów na 1 m/s podaje [Uniwersytet Jyväskylä](https://jyx.jyu.fi/bitstreams/6adb9fc0-764d-4237-9d55-963655a3b7b0/download), ale na arkuszach wychodzi więcej: 4,0 m zamiast 3,3 na HS102 i 6,0 m zamiast 5,2 na HS140. Czy przeliczniki są sprawiedliwe, sprawdza [PMC7446911](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7446911/).

## Zegary z transmisji

Układ belek opisaliśmy z kadrów tych nagrań. Kadrów nie ma w repo i nic z nich nie jest skopiowane do gry. Samych filmów nie dało się odtworzyć ze środowiska pracy.

- [Zakopane 2002](https://www.youtube.com/watch?v=Kmxxo9PHzHI): pełna belka, noty w kolumnie
- [Garmisch-Partenkirchen 2003](https://www.youtube.com/watch?v=ofkDFvWiyOA): noty w dolnym pasie
- [Predazzo 2003](https://www.youtube.com/watch?v=59GuquJEZek) i [tam też](https://www.youtube.com/watch?v=wclSx3gRQgo): wariant z mistrzostw
- [Trondheim 2003](https://www.youtube.com/watch?v=Rbnilo7LMiY), [Kuusamo 2002](https://www.youtube.com/watch?v=aumcZRlxtdg): prędkość na progu
- [Oslo 2002](https://www.youtube.com/watch?v=UVdqrBOQPUw): odliczanie, [Małysz 2001](https://www.youtube.com/watch?v=Jiexhpz5WGk): pole wiatru, [Planica 2005](https://www.youtube.com/watch?v=KPFOqctuzK0): sama odległość
- [Zakopane 20.01.2002](https://www.youtube.com/watch?v=2vr1jMT6kTE) i [drugi zapis](https://www.youtube.com/watch?v=pHihJIGBhAY), [Garmisch-Partenkirchen 1.01.2001](https://www.youtube.com/watch?v=y1Yra9P8W8U): noty A-E w osobnych polach, czerwony pas, [Bischofshofen 6.01.2002](https://www.youtube.com/watch?v=elcK3EnYUWY): pole wiatru. To główny wzór obecnej oprawy

Tabeli wyników z epoki nie znaleźliśmy, jest zaprojektowana z tych samych elementów.

Flagi sędziów (`src/game/ui/znak.js`) są narysowane w kodzie, nie wzięte z żadnego pliku.

## Przepisy FIS w grze

Przeczytane w oryginale: [regulamin ICR 2024](https://assets.fis-ski.com/f/252177/x/c67426c343/icr-ski-jumping-2024_e_clean.pdf). Światło startowe według wydania z 2023.

| Artykuł | Co z niego wzięliśmy |
|---|---|
| 404.2.1 | tablice odległości wzdłuż zeskoku |
| 411.5.2 | bandy po obu stronach zeskoku |
| 415.4.1 | światło startowe: czerwone, żółte, zielone 10 s. Żółte trwa u nas od 2 s zamiast od 10 s, a zamiast dyskwalifikacji jest powtórzony start |
| 417.1 | tory rozbiegu: rozstaw 30-33 cm, szerokość 13-13,5 cm |
| 417.3, 417.4 | linia HS czerwona przy brzegach, w przepisach z gałązek, w grze malowana; po bokach pas niebieski przed K, czerwony od K do HS, zielony przed linią upadku; linia upadku |
| 433.2 | punkty za metr |

## Licencje źródeł zasobów

| Źródło | Licencja | Status |
|---|---|---|
| MakeHuman | CC0 | potwierdzone |
| Poly Haven | CC0 | potwierdzone |
| ambientCG | CC0 | potwierdzone |
| Sketchfab | zależy od modelu, używamy trzech na CC BY 4.0 | licencja odczytana z plików modeli, stron nie dało się stąd otworzyć |
| Mixamo | własna Adobe | nie używamy |
| Freesound | różne | do sprawdzenia |

- **MakeHuman (nieużywany):** paczka jest w środowisku pracy zablokowana, a ciało mamy z Human Base Meshes. Paczka npm `ara3d-data` 1.4.0 zawiera w `assets/LICENSE.txt` oświadczenie o przekazaniu siatki, szkieletu i skór na CC0. [Opis na stronie projektu](https://static.makehumancommunity.org/about/license.html). Animacje CMU z tej samej paczki mają inne warunki, więc ich nie bierzemy.
- **Poly Haven, ambientCG:** potwierdzone w ich dokumentacji widocznej w wynikach wyszukiwania ([Poly Haven](https://docs.polyhaven.com/en/faq), [ambientCG](https://docs.ambientcg.com/license)).
- **Mixamo:** [FAQ](https://helpx.adobe.com/be_en/creative-cloud/faq/mixamo-faq.html) pozwala na użycie w grach. Według wpisów na forum Adobe surowych plików nie wolno rozdawać osobno.
- **Freesound:** licencję ma każde nagranie z osobna. Bierzemy tylko CC0, sprawdzone na stronie konkretnego pliku.

## Spis zasobów w grze

Listy trójkątów lżejszego skoczka (`tools/blender/wynik/lod.bin`) liczy `tools/lod-skoczek.mjs` przez meshoptimizer (MIT), który jest w paczce Three.js. Wygląd jodełek na zeskoku powstał według oglądanych kadrów z transmisji z Zakopanego, Bischofshofen i Planicy; żaden kadr nie trafił do gry ani do repo.

Każdy katalog w `public/assets/` ma własny `ZRODLA.json` z linkiem i skryptem, który zrobił plik. Wyjątek to `podglady`: zdjęcia skoczni zrobione z samej gry przez `tools/podglady.mjs`.

Otoczenie skoczni (domy, hale, kościoły, wyciągi, pojazdy, lampy, dym) powstaje w całości w kodzie: `src/game/okolice.js`, `world/night/okolica.js`, `world/night/budynki.js`. Nie ma w nim żadnych modeli ani nowych plików, tylko istniejąca faktura `snieg/pole.webp`. Kształt zeskoków czterech nowych skoczni liczony jest według [normy FIS dla budowy skoczni](https://assets.fis-ski.com/f/252177/5ba64e29f2/construction-norm-2018-2.pdf).

| Katalog | Skąd | Licencja |
|---|---|---|
| `snieg` | Poly Haven: [snow_01](https://polyhaven.com/a/snow_01), [snow_02](https://polyhaven.com/a/snow_02), [snow_field_aerial](https://polyhaven.com/a/snow_field_aerial). Ratrak, ślady nart i deptanie nartami w poprzek stoku własne, liczone w `tools/snieg.py` | CC0 i własna |
| `skocznia` | Poly Haven: [concrete_wall_006](https://polyhaven.com/a/concrete_wall_006), [corrugated_iron_02](https://polyhaven.com/a/corrugated_iron_02), [wood_planks_grey](https://polyhaven.com/a/wood_planks_grey), [marble_cliff_04](https://polyhaven.com/a/marble_cliff_04) (skała na zboczach). Zamarznięty wodospad i tafla lodu własne, liczone w `tools/lod.py` | CC0 i własna |
| `las` | Poly Haven: [fir_tree_01](https://polyhaven.com/a/fir_tree_01), [fir_sapling_medium](https://polyhaven.com/a/fir_sapling_medium) | CC0 |
| `budowa` | Koparka: [Excavator (CAT)](https://sketchfab.com/3d-models/excavator-cat-5f195244108c46e495a1e78040f02f7e), sarvesh12. Wywrotka i podwozie betoniarki: [Dump Truck](https://sketchfab.com/3d-models/dump-truck-781c616da8f44982a59cb3fc3fa67f98), ElectroNick. Ładowarka: [Bulldozer](https://sketchfab.com/3d-models/bulldozer-2137d93b5a804161bc65b44d583aa68e), RobbyHollister. Uproszczone i przemalowane przez `tools/maszyny.mjs`, bez logo producenta. Gąsienice i nadbudowa betoniarki własne. Podpis autorów jest w Ustawieniach, w zakładce Obraz | CC BY 4.0, trzeba podpisać |
| `skoczek` | ciało, twarz i dłonie: [Human Base Meshes](https://www.blender.org/download/demo-files/) 1.4.1, Blender Studio, autor Dan Ulrich. Kombinezon, mapy zagnieceń i sprzęt własne | CC0 i własna |
| `dzwiek` | **ludzie:** ryk, wiwaty, gwar, oklaski i klaskanie z nagrań CC0 (freesound: AlaskaRobotics; OpenGameArt), przeciągłe „ooo” i jęk z [Ohhh ahhh](https://commons.wikimedia.org/wiki/File:Ohhh_ahhh.ogg) (starlite, pdsounds.org). **Otoczenie:** kruk, mewy, pies, dzwon, morze, śmigłowiec, wicher, grzmot, pociąg, miasto, sowa, świnie (felix.blume, TheAcidRomance), silniki na budowie (ibirdfilm, fastson), fajerwerki i oddech z freesound na CC0, wzięte ze zbioru [ESC-50](https://github.com/karolpiczak/ESC-50) (tylko klipy z grupy CC0) i z paczki npm [game-sound-effects](https://www.npmjs.com/package/game-sound-effects). **Policzone od zera:** narty, tory, śnieg, uderzenia, powietrze, trąbki, dzwonki, gwizdy, „ziii”, „uuu” i lód (`tools/dzwiek.py`, `tools/dzwiek_miejsca.py`). Autor i adres każdego nagrania są w `public/assets/dzwiek/ZRODLA.json` | CC0 i domena publiczna, reszta własna |
| `src/game/ui/pismo` | [Archivo](https://www.npmjs.com/package/@fontsource-variable/archivo) 6.0.0, Omnibus-Type, cały interfejs i napisy w scenie | OFL 1.1 |
| `src/game/ui/znak.js` | [Alfa Slab One](https://www.npmjs.com/package/@fontsource/alfa-slab-one) 5.3.1, JM Solé, pięć liter napisu HALNY zamienione na ścieżkę | OFL 1.1 |
| `src/game/marki.js` | Litery w logotypach zmyślonych sponsorów, zamienione na ścieżki przez `tools/marki.py` i `tools/loga.py` (Pig Squeal: Open Sans, Dżokerek: Archivo Black, Lakukaracza: Oleo Script): Archivo Black, Zilla Slab, Comfortaa, Kanit, Oleo Script, Montserrat, Barlow Condensed, Racing Sans One, Exo 2, Playfair Display, Rubik, Michroma, Open Sans (paczki [@fontsource](https://www.npmjs.com/org/fontsource)). Znaki obok liter są własne | OFL 1.1 |
| `src/game/hasla.js` | Hasła na bandach skoczni sponsorów, litery zamienione na ścieżki przez `tools/hasla.py`: Rubik Black Italic ([@fontsource/rubik](https://www.npmjs.com/package/@fontsource/rubik)) | OFL 1.1 |

Publiczność, bandy, plastron, tablice i narty są rysowane w kodzie. Wszystkie napisy na nich są zmyślone.

Biblioteki: Three.js (MIT).

## Zdjęcia zawodników i nart

Obejrzane i zmierzone do zadania 12. Kadrów nie ma w repo, model nie zawiera żadnych fragmentów zdjęć ani znaków firm.

- **Sylwetka z boku i pod kątem, krój nogawki:** [film o kombinezonach](https://www.youtube.com/watch?v=R0rxGUKBFZc)
- **Sylwetka z przodu, dojazd z góry:** [Titisee-Neustadt, 9.01.2021](https://www.youtube.com/watch?v=fz5hTBefGTE)
- **Lot z bliska, spód i dziób narty:** [materiał z Pekinu 2022](https://www.youtube.com/watch?v=eIBKTluyxGs), [narta z boku](https://www.youtube.com/watch?v=hp6JkoEoxCM)
- **Lot z boku:** [materiał o sprzęcie](https://www.youtube.com/watch?v=R5PhJOazMJQ)
- **Starszy krój, Planica 2012:** [transmisja](https://www.youtube.com/watch?v=22SnEIJ3RpI)

Wymiary nart i miejsce buta pochodzą dziś z rysunków w [przepisach FIS o sprzęcie 2025/26](https://assets.fis-ski.com/f/252177/x/378627bb31/merged-specifications-for-cc_jp_nc_competiton-equipment_2025_26-marked-up.pdf).

## Druga noc, raport 31

Obejrzane 25-26.12.2026 do [raportu 31](raporty/31.md). Same miniatury i strony z instrukcji, niczego z nich nie ma w repo ani w grze.

- **Sylwetka zawodnika:** [1](https://www.youtube.com/watch?v=HlrEg9MAtVY), [2](https://www.youtube.com/watch?v=gvGPbNHx7Aw), [3](https://www.youtube.com/watch?v=hp6JkoEoxCM), [4](https://www.youtube.com/watch?v=PPUfn6nHIos). Szerokości liczone w średnicach kasku.
- **Plansze konkursu:** Willingen 2001 [1](https://www.youtube.com/watch?v=0uV72d0pwe8), [2](https://www.youtube.com/watch?v=LUuEFZo-M7Q), Oberstdorf 2022 [1](https://www.youtube.com/watch?v=Djt8dR6owx0), [2](https://www.youtube.com/watch?v=Otq3Op1R044). Kolejność i zawartość plansz: [FIS Broadcaster Manual, skoki, 2021/22](https://assets.fis-ski.com/f/252177/8daddb225d/fis-broadcaster-manual-sj-2122.pdf) i [narciarstwo alpejskie, 2022/23](https://assets.fis-ski.com/f/252177/1d4272fa7d/fis-broadcaster-manual-ski-alpine.pdf).
- **Okolice skoczni:** [Sapporo, Okurayama](https://www.youtube.com/watch?v=xvWqNbp8H_8), [Zakopane](https://www.youtube.com/watch?v=qAI0PhzXdto), [Wielka Krokiew](https://www.youtube.com/watch?v=7BupmIejyaA). Zajęcza Górka, Hutniczy Garb, Velika Senca i Sørholm powstały bez zdjęcia wzorcowego.
- **Kształt zeskoku nowych skoczni:** [norma budowy skoczni FIS 2018](https://assets.fis-ski.com/f/252177/5ba64e29f2/construction-norm-2018-2.pdf).

## Noc nad realizmem

Obejrzane 24-25.12.2026 do [raportu 30](raporty/30.md). Same miniatury i klatki, kadrów nie ma w repo.

- **Upadki:** [Morgenstern](https://www.youtube.com/watch?v=PPUfn6nHIos), [Tande, Planica](https://www.youtube.com/watch?v=c4Vytz7--0Y), [tam też](https://www.youtube.com/watch?v=V5x85DN2G1c), [i jeszcze raz](https://www.youtube.com/watch?v=Lk8HTYt1FNQ), [Freitag 2018](https://www.youtube.com/watch?v=RtmOKShZWwo), [zestawienie](https://www.youtube.com/watch?v=i7nTie2qsyo), [drugie](https://www.youtube.com/watch?v=Z2JggGzyeRI)
- **Narty:** [zgięta narta z Predazzo](https://www.youtube.com/watch?v=UDyPFhn7ZyM), [narta z boku](https://www.youtube.com/watch?v=hp6JkoEoxCM)
- **Długie loty i lądowania:** [Prevc, 250 m](https://www.youtube.com/watch?v=hXXq1dFgnoA), [Fannemel, 251,5 m](https://www.youtube.com/watch?v=cpNkZGXPgJo), [tam też](https://www.youtube.com/watch?v=smOZKQCv3uY), [253,5 m](https://www.youtube.com/watch?v=ypllfVmFrdg), [Nika Prevc](https://www.youtube.com/watch?v=97vaZ3pSkIw)
- **Sylwetka i głębokie położenie, Domen Prevc:** [1](https://www.youtube.com/watch?v=6gcJoIOaYrM), [2](https://www.youtube.com/watch?v=S4vqPLcU7zU), [3](https://www.youtube.com/watch?v=omJpRHcNeVM), [opis stylu](https://www.sport1.de/news/wintersport/skispringen/2026/01/vierschanzentournee-er-hat-perfektioniert-was-eigentlich-als-unmoglich-gilt)
- **Kombinezon i plastron:** [1](https://www.youtube.com/watch?v=iZP6X9xGALw), [2](https://www.youtube.com/watch?v=R0rxGUKBFZc), [3](https://www.youtube.com/watch?v=eIBKTluyxGs), [4](https://www.youtube.com/watch?v=fBpI8CbqLSc), [5](https://www.youtube.com/watch?v=e2Blzs75ckY)
- **Pomiary lądowania i lotu:** [Yu 2023](https://www.nature.com/articles/s12938-023-01087-x), [Bessone 2018](https://www.mdpi.com/2504-3900/2/6/311), [Bessone 2019, PMC6603655](https://pmc.ncbi.nlm.nih.gov/articles/PMC6603655/), [przegląd z 2021](https://link.springer.com/article/10.1007/s42978-020-00096-9), Barnes, Tuplin i Walker 2022

## Kombinezon od nowa, 25.12 wieczorem

- **Krój i luz:** [przepisy FIS o sprzęcie 2026/27](https://assets.fis-ski.com/f/252177/x/378627bb31/merged-specifications-for-cc_jp_nc_competiton-equipment_2025_26-marked-up.pdf): laminat 4-6 mm, szwy tylko od środka, 2-4 cm luzu w obwodzie tułowia i rękawa, 2-5 cm w nogawce, czarna guma do 1,5 cm przy szyi, mankietach i nogawkach, nogawka z wycięciem na but.
- **Zdjęcia:** miniatury z YouTube i strony FIS (lot z przodu od dołu, rozbieg z boku, stojący zawodnik w białym stroju, kontrola sprzętu). Tylko do porównania, kadrów nie ma w repo.
- **Kształt ciała:** ten sam skan CC0 co niżej, teraz bez odchudzania ud. W całym stroju wychodzi z niego obwód i ustawienie nóg.
- **Nazwy nart i nowych sponsorów** (Skavlo, Aurvex, Hoppmar, Tretlan, Linjar, telvika, Paczkora, Kafetora, Oknovar, Wodalia, Granvolt, Lumirra, Serowina): wymyślone, 25.12.2026 wyszukiwarka nie znalazła takiej firmy ani marki. To nie jest sprawdzenie w rejestrze znaków towarowych.
- **Pig Squeal, Dżokerek, Lakukaracza:** nazwy podał Adam 28.12.2026. Wyszukiwarka nie znalazła firm o takich nazwach w tych branżach, rejestry znaków nie były sprawdzane. Logotypy narysowane w `tools/loga.py` po przejrzeniu znaków firm z branży, kształty są własne.

## Ciało skoczka CC0

**Human Base Meshes 1.4.1, Blender Studio, CC0.** Pobrane 23.12.2026 za zgodą Adama z `download.blender.org/demo/asset-bundles/human-base-meshes/`.

- **Co wzięliśmy:** jedną siatkę, „Body Male - Realistic”, autor Dan Ulrich. Wyciąga ją `tools/blender/skoczek/czlowiek_wyjmij.py` do `czlowiek.npz`.
- **Licencja sprawdzona w pliku:** tekst README w środku mówi, że wszystkie zasoby paczki są na CC0, a sam obiekt ma wpisaną licencję CC0 i autora.
- **Uwaga:** w tym samym pliku został tekst „License” o CC-BY 4.0. Dotyczy innej postaci (Rain Rig), której nie używamy.
- **Czego nie sprawdziłem:** strony blender.org, bo jest zablokowana w środowisku pracy. Licencję znam tylko z pliku.
- **Plik:** `human-base-meshes-bundle-v1.4.1.zip`, 50 643 039 B, sha256 `811f43accbb31a88266d932f8f5563b2d13586fca0ba2693aad1f5fe582b3515`.
- **Podobny plik:** starsze męskie ciało na stronie Blender Studio jest na CC-BY, a nie CC0. Nie używamy go.

## Kadry z transmisji do kadru wzorcowego

Obejrzane i zmierzone (jasność śniegu, cienia, lasu, układ kadru). Kadrów nie ma w repo ani w grze.

- **Rozbieg:** [Lillehammer, wieczór](https://www.youtube.com/watch?v=8jck3O4dQcU)
- **Zza skoczka:** [Wisła, wieczór](https://www.youtube.com/watch?v=SSTfwgk5UxQ)
- **Lot z boku:** [Pekin 2022, duża skocznia](https://www.youtube.com/watch?v=iZP6X9xGALw)
- **Ruch przy lądowaniu:** [pomiary lądowań, PMC6539877](https://pmc.ncbi.nlm.nih.gov/articles/PMC6539877) i [przegląd z 2021](https://link.springer.com/article/10.1007/s42978-020-00096-9), znane ze streszczeń

## Ustawienie kamer

Miejsca i zadania kamer w `src/game/cameras.js` idą za tym, jak realizuje się prawdziwe konkursy. Kadry służyły tylko do porównania, nie ma ich w repo.

- **Plan kamer:** [FIS Broadcaster Manual, skoki, 2021/22](https://assets.fis-ski.com/f/252177/8daddb225d/fis-broadcaster-manual-sj-2122.pdf). Kamera z boku progu 5-7 m od niego i co najmniej 0,5 m nad nim, główna na 2/3 drogi między progiem a K, 12-20 m od zeskoku, dźwig na wybiegu i dźwig za wieżą, kamera z poziomu śniegu przy lądowaniu, kamera na linie wzdłuż rozbiegu.
- **Drony FPV:** [NewscastStudio, igrzyska 2026](https://www.newscaststudio.com/2026/02/12/fpv-drones-deliver-athlete-perspective-with-winter-olympics-debut), [Sports Video Group, OBS](https://www.sportsvideo.org/2026/02/09/how-obs-uses-fpv-drones-360-degree-replay-to-enhance-storytelling/). Dron goni skoczka od rozbiegu, a w połowie lotu zostaje z tyłu, żeby było widać sylwetkę i odległość.
- **Garmisch-Partenkirchen:** [SVG Europe o realizacji ZDF](https://www.svgeurope.org/blog/headlines/zdf-goes-jumping-at-garmisch-partenkirchen/?print=1).
- **Zwyczaje kibiców:** okrzyk „ziiieh” na lot skoczka (hessenschau.de o Willingen, NBC o Bischofshofen 2014), ryk trąbek i gwizdków w Zakopanem (rp.pl „Zew Krupówek”, Wprost o Wielkiej Krokwi). To opisy, nie nagrania: samego dźwięku ze skoczni nie dało się stąd pobrać.
- **Kadry z miniatur YouTube:** przód z dźwigu [22SnEIJ3RpI](https://www.youtube.com/watch?v=22SnEIJ3RpI), [97vaZ3pSkIw](https://www.youtube.com/watch?v=97vaZ3pSkIw); rozbieg z ukosa [8jck3O4dQcU](https://www.youtube.com/watch?v=8jck3O4dQcU); lot z boku [iZP6X9xGALw](https://www.youtube.com/watch?v=iZP6X9xGALw), [ofkDFvWiyOA](https://www.youtube.com/watch?v=ofkDFvWiyOA); lądowanie z boku [Rbnilo7LMiY](https://www.youtube.com/watch?v=Rbnilo7LMiY), [hXXq1dFgnoA](https://www.youtube.com/watch?v=hXXq1dFgnoA).

## Zasoby CC0 do kadru wzorcowego

Użyte są tylko zasoby z tabeli wyżej, reszta to zapas. **ambientCG:** opis odpowiada, ale serwer z plikami jest w środowisku pracy zablokowany, więc nic stamtąd nie mamy.

- **[Poly Haven](https://polyhaven.com), śnieg:** `snow_01` do `snow_05`, `snow_field_aerial`, `snow_floor`.
- **Poly Haven, drzewa:** `fir_tree_01` (7,9 mln wielokątów), `fir_sapling_medium` (2,3 mln), `pine_tree_01` (17,4 mln). Za ciężkie do gry wprost, trzeba z nich zrobić lekkie wersje i obrazy na dalszy plan.
- **Poly Haven, niebo i odbicia:** m.in. `winter_evening`, `snowy_forest`, `snowy_hillside`, `rogland_clear_night`, `moonless_golf`.
- **[ambientCG](https://ambientcg.com):** `Snow001` do `Snow015`, `Footsteps001` do `Footsteps006`.
