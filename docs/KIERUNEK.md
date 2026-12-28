# Kierunek: wygląd, klimat i wyczucie

Jedno źródło prawdy dla wszystkich agentów. Jeśli coś jest niejasne, wygrywa zdanie: **gracz ma mieć wrażenie, że włączył transmisję z wieczornego konkursu, a potem sam usiadł na belce.**

Wzorcem są prawdziwe zawody: nagrania, zdjęcia skoczni i publikacje. Nie wzorujemy się na ekranach, kolorach, modelach ani skoczniach z Deluxe Ski Jump.

## Krucza Grań wieczorem: scena wzorcowa

- **Pora:** ok. 19:00 w styczniu, zachmurzenie, lekki śnieg, -6°C.
- **Hierarchia światła:** najjaśniejszy jest zeskok, potem próg i rozbieg, potem trybuny, na końcu las. Tło ma być ciemne, ale nie czarne: granie i pierwsze rzędy drzew mają być czytelne.
- **Głębia:** trzy plany. Oświetlony obiekt, las gasnący w mgle, sylwety gór na resztce granatowego nieba.

### Kolory bazowe (sRGB)

| Element | Kolor |
|---|---|
| Niebo, góra | `#0B1220` |
| Niebo, horyzont | `#1B2A3F` |
| Mgła | `#1A2534` |
| Śnieg w świetle | `#DDE6EE` |
| Śnieg w cieniu | `#5C7592` |
| Las | `#0C1512` |
| Ciepłe okna, trybuny | `#FFC98A` |
| Akcent skoczni | `#FFD23F` |
| Akcent gry (UI) | `#FF6A3D` |

Żaden duży obszar nie ma nasyconego koloru. Kolor niosą kombinezony, bandy, flagi i kibice.

### Światło

- **Maszty:** po 4 z każdej strony zeskoku, 28–32 m, światło chłodne ok. 5600 K. Lampy lekko prześwietlone, z poświatą tylko wokół nich.
- **Technika:** jedno światło kierunkowe z mapą cienia podąża za skoczkiem i udaje sumę masztów. Plamy światła masztów na śniegu liczy shader. Najwyżej 4 dodatkowe światła bez cieni. Nie stawiamy kilkunastu prawdziwych reflektorów, bo to zabije wydajność.
- **Cień skoczka:** ostry przy ziemi, miękki i blady wysoko. To główna wskazówka wysokości, musi być widoczny w każdej kamerze śledzącej.
- **Ciepłe punkty:** wieża sędziów, domek na górze, bufet, telefony na trybunach.
- **Obróbka obrazu:** łagodna krzywa kontrastu, delikatna poświata, lekka winieta. Bez aberracji, bez silnego ziarna, bez rozmycia ruchu na skoczku.

## Materiały

- **Śnieg na zeskoku:** ubity i zratrakowany. Z bliska kryształki i drobne iskrzenie, ze średniej odległości prążki ratraka wzdłuż spadku stoku (tak jest na zdjęciach z transmisji), z daleka nierówne plamy jasności. Co 5 m delikatne ślady deptania przy liniach.
- **Śnieg obok:** miękki, z nawianymi krawędziami przy bandach, drzewach i słupach. Nic nie może wyrastać z idealnie płaskiej powierzchni.
- **Tory rozbiegu:** dwa rowki w lodzie z połyskiem lamp, szadź na brzegach, listwy boczne z materiałem i nadrukiem.
- **Konstrukcja:** beton, stal, deski i siatka z realnymi grubościami. Belka z podkładką, schodki, barierki, światła startowe.
- **Kombinezon:** pianka z satynowym wierzchem, gładkie duże pola koloru. Szwy na barkach, biodrach i nogach, zamek z przodu. Kilka szerokich załamań przy kolanach, biodrach i łokciach, w locie materiał napięty i lekko wydęty na plecach.
- **Plastron:** cienka siatka, leży na kombinezonie, nie odstaje.
- **Kask, gogle, narty:** kask z satynowym połyskiem, gogle odbijają światła, narty z lakierem, rysami i numerem. Wszystkie nazwy sponsorów są zmyślone.

## Skoczek

- **Budowa:** wymiary ze zdjęć zawodników, liczone w szerokościach kasku. Szczupły, długie nogi, wąskie łydki, ręce blisko ciała. Narta 2,40 m.
- **Belka:** siedzi, dłonie na belce, poprawia gogle, patrzy w dół, oddech w zimnym powietrzu. Przed startem odepchnięcie rękami i zejście w tor.
- **Rozbieg:** pozycja dojazdowa, tułów równolegle do torów, ręce wzdłuż ciała, kolana mocno zgięte. Drobne drgania od lodu, w łuku ciało lekko dociśnięte.
- **Wybicie:** ok. 0,3 s, ruch z bioder i kolan, tułów idzie w przód, ręce zostają z tyłu. Bez skoku w miejscu i bez machania.
- **Lot:** przejście do V w ok. 0,6–0,8 s, potem stabilna pozycja z ciałem blisko nart. Wejście gracza widać w biodrach, dłoniach i kącie nart, a nie w obrocie całej figury jak kłoda.
- **Lądowanie:** ręce szeroko, jedna noga w przód, przysiad pochłania uderzenie, potem powolne prostowanie. Telemark i lądowanie na dwie nogi mają być do odróżnienia z daleka.
- **Odjazd:** hamowanie pługiem lub skrętem, opuszczenie rąk, reakcja zależna od wyniku: zaciśnięta pięść, machnięcie ręką, zwieszona głowa.

### Narty w ruchu

- **Rozbieg:** sprężyste drżenie, w łuku dociśnięte środki.
- **Wybicie:** nacisk dogina środek, dzioby unoszą się tuż po progu.
- **Lot:** dzioby wygięte w górę od naporu powietrza, wolne falowanie. Przy utracie równowagi drżenie rośnie i staje się nerwowe. Gracz ma to widzieć wcześniej niż wskaźnik w HUD.
- **Lądowanie:** tyły uderzają pierwsze, narta kładzie się do dzioba w kilka setnych sekundy, drganie gaśnie po jednym, dwóch wychyleniach.
- **Skala:** w locie 6-15 cm na dziobie, według zdjęć z lotu. Pomiarów ugięcia nie znaleźliśmy.
- **V:** każda narta ma swoje rozwarcie. Zmienia je wiatr, prędkość, jakość wybicia i podmuch.

### Wywrotki

Każda przyczyna wygląda inaczej. Nie ma jednej animacji „upadek”.

| Przyczyna | Przebieg |
|---|---|
| Przewrót do przodu | dzioby w dół, salto, uderzenie barkiem |
| Zerwanie noszenia | plecy w dół, narty w górę |
| Brak przygotowania | zapadnięte kolana, twarz w śnieg |
| Za mocne uderzenie | siad, odbicie, obrót na bok |
| Odjazd | podcięta narta, ślizg na boku |

- Wiązania puszczają, narty jadą własną drogą i zatrzymują się w śniegu.
- Ciało sunie i zwalnia stopniowo, orze śnieg, zostawia ślad. Bez nagłego stopu i bez przenikania przez teren.
- Koniec: siada i podnosi rękę, wstaje otrzepany albo leży, a do niego biegną służby. Żadnej krwi ani przesady.
- Trybuny najpierw wciągają powietrze, brawa dopiero, gdy wstanie.

## Las, góry, niebo

- **Świerki:** 12–24 m, nieregularne, z okiścią na gałęziach i prześwitami. Zagęszczenie rośnie z odległością od zeskoku, na skraju młodsze drzewa, pniaki i nawiany śnieg.
- **Góry:** warstwy grani z prawdziwym rytmem żlebów i skał. Bez pojedynczych ostrosłupów.
- **Mgła:** gęstnieje w dolinie i między drzewami. Ma ukrywać koniec świata, a nie obiekt sportowy.

## Zawody

- **Kibice:** 4–6 tysięcy, w grupach, z przerwami, szalikami, flagami państw, trąbkami i dzwonkami. Ruch falami, nie wszyscy naraz.
- **Obsługi przy skoczni nie ma** (decyzja Adama z 25.12.2026). Realizm to tekstury, ruch, detale i ujęcia, a nie kolejne postacie. O starcie mówi światło startowe.
- **Bandy:** zmyślone marki. Prawdziwe logo tylko decyzją Adama.
- **Sponsorzy z żartem** (Adam, 28.12.2026): żart jest w nazwie, a logo ma wyglądać jak u poważnej firmy z branży. Hasła na bandach są złożone jak reklama, a HALNY na tabliczce jest większy niż dopisek ze sponsorem.

## Kamery

- **Za skoczkiem:** nisko i blisko, obiektyw ok. 55–65°, horyzont widoczny. Skoczek w dolnej jednej trzeciej, przed nim widać zeskok i cień.
- **Wieża TV:** długi obiektyw 10–25°, operator spóźnia się o ok. 0,1–0,2 s i dogania. Skoczek wypełnia 25–40% wysokości kadru.
- **Oczami skoczka:** widać dzioby nart i ich drżenie, gogle na brzegu kadru, ruch głowy.
- **Z zeskoku:** nisko, skoczek rośnie w kadrze, w tle rozbieg i maszty.
- **Dron z boku:** tor równoległy, widać wysokość nad bulą.
- **Reżyser:** belka z bliska, rozbieg z tyłu, próg z boku, lot z wieży, lądowanie z zeskoku, twarz na odjeździe. Najwyżej jedno cięcie na 1,5 s, nigdy w oknie wybicia ani w ostatniej sekundzie przed lądowaniem.

## Dźwięk

- **Belka:** wiatr, daleki tłum, oddech, skrzypnięcie wiązania.
- **Rozbieg:** szum torów rośnie z prędkością, w łuku niżej i ciężej.
- **Próg:** szum urywa się w jednej chwili. To najważniejszy dźwięk w grze.
- **Lot:** wiatr zależny od prędkości i kąta natarcia, łopot kombinezonu, furkot dziobów przy utracie równowagi. Trybuny narastają, gdy skoczek mija punkt K.
- **Lądowanie:** trzask nart i tąpnięcie zależne od siły, potem ryk albo jęk.
- **Muzyka:** tylko menu, powtórka i podium. Zostawiamy wejście na własne utwory Adama.

## Interfejs

- **W locie widać tylko:** wskaźnik równowagi, odległość i wiatr, a tuż przed ziemią lądowanie. Nic nie leży na skoczku ani na miejscu lądowania.
- **Telefon:** podpowiedzi w małych pigułkach. Lądowanie to jeden cienki pasek z dwóch części pod paskiem balansu, pole dotyku jest większe niż rysunek. Przed skokiem widać tylko to, co potrzebne na belce.
- **Podpowiedzi tekstowe i wskazówki z zielonym polem** to osobne elementy z osobnymi przełącznikami.
- **Dolna belka TV:** nazwisko, kraj z flagą, numer, seria, miejsce. Wysuwa się na belce i po skoku.
- **Po skoku:** odległość od razu, noty po ok. 1,5 s, miejsce na końcu. Każdy krok da się pominąć spacją.
- **Grafika transmisji (wybór Adama z 24-25.12.2026):** szkło na całą szerokość w duchu transmisji FIS 2001/02, inspirowane, nie skopiowane. Mają ją zegary, plansze konkursu, tabele i karta wyniku. Telegazeta odpadła jako nieczytelna.
  - **Menu, ustawienia, pauza i edytor wiatru (wybór Adama z 26.12.2026):** „skocznia na pierwszym planie”, czyli obraz skoczni, duże pochylone napisy, cienkie linie i jeden zielony przycisk. Menu z granatowych pasów odpadło jako nieintuicyjne.
  - **Zaznaczenie:** biała kropka to miejsce, w które trafi Enter. Na planszach leży na jasnoniebieskim pasie. Kończy się równo z ciemnym pasem i ma ten sam kształt.
  - **Znak gry:** napis HALNY, czerwony na białym, Alfa Slab One pochylony o 8 stopni. Bez symbolu.
  - **Wiatr:** mała tabliczka z transmisji z pełną strzałką, w prawym górnym rogu. Pogoda skoczni jest bez koloru, własny wiatr żółty, mocny pomarańczowy, ultra czerwony.
  - **Na belce** gracz wybiera kamerę, belkę i zoom, a po ruszeniu wybierak się chowa.
  - **Przycisk „Skacz”:** sam zielony, pochylony napis, bez świateł i ozdób.
  - **Na zegarach także:** prędkość na wyjściu z progu, światło startowe, czołówka po skoku, zielona linia prowadzenia na śniegu.
  - **Flagi:** prawdziwe, u zawodników i u sędziów, a nazwiska podobne do prawdziwych (decyzja Adama z 25.12.2026). Flag wciąganych na maszty po konkursie nie ma.
  - **Skórki sponsorów:** w treningu na Hali Serowinie, Pig Squeal Arenie i Budowie Dżokerek interfejs ma barwy firmy. Układ i sterowanie zostają te same.
- **Styl oprawy (wybór Adama):** opisany z prawdziwych kadrów ([źródła](ZRODLA.md#zegary-z-transmisji)). Granatowe szkło z gradientem, pod nim jasnoniebieski pas, jasna kreska na górnej krawędzi, cień pod pismem. Belka od krawędzi do krawędzi, noty A-E w osobnych polach. Wspólne kolory i kształty są w `:root` w `src/game/style.css`. Bez logo prawdziwych firm.
- **Skóra „Skos”** (grafit i pomarańcz) już nie obowiązuje, Adam uznał ją za niespójną z resztą.
- **Menu:** skocznia stoi na całym ekranie, ← → ją zmienia.
- **Krój:** Archivo zwężone do 80% (OFL, od 26.12.2026, wcześniej Open Sans), w zegarach i na wszystkich napisach w scenie.

## Wyczucie

- **Wybicie:** jedno okno. Bez straty jest do 8 ms od ideału, a 50 ms kosztuje na K122 ok. 12 m za późno i 24 m za wcześnie ([raport 42](raporty/42.md)). Gracz poznaje błąd po obrazie i dźwięku, zanim zobaczy kartę wyniku.
- **Balans:** powietrze stale wytrąca z równowagi. Krótkie stuknięcia wystarczają, trzymanie klawisza jest błędem. Najpierw ostrzegają narty, potem ciało, na końcu wskaźnik.
- **Lądowanie:** późne przygotowanie daje kilka metrów więcej, ale szansa na telemark i ustanie maleje płynnie, bez magicznej granicy.
- **Masa w locie, cel, jeszcze niezrobione:** skoczek rozpędza się, lekko przelatuje i daje się skontrować tak samo w obie strony, a najdalej leci spokojna ręka ([pomiary](raporty/55.md#masa-w-locie-próba-bez-zmiany-fizyki-wycofana)).
- **Odjazd:** po lądowaniu gracz dalej balansuje, aż do linii upadku. Im twardsze uderzenie, tym trudniej. Na telefonie znacznik nie wraca sam do środka, ale też sam mocno nie ucieka.
- **Sprawiedliwość:** po każdym upadku gracz potrafi powiedzieć, co zrobił źle.

Pierwotne progi ryzyka są w [zadaniu 10](archiwum/zadania/10-ryzyko-odjazd-feel.md), dziś pilnuje ich `tests/risk.test.js`.

## Kadry wzorcowe

Każde zadanie wizualne pokazuje te same kadry przed i po. Kadry z gry robi `npm run shots`.

| Nazwa | Co ma być widać |
|---|---|
| `belka` | skoczek z przodu, w tle zeskok |
| `rozbieg` | tory, prędkość, próg |
| `prog` | wybicie z boku |
| `lot-tyl` | skoczek, cień, zeskok |
| `lot-bok` | sylwetka, ugięte narty, wysokość |
| `ladowanie` | telemark, śnieg, tablice |
| `upadek` | ciało i narty w śniegu |
| `odjazd` | skoczek i pełne trybuny |
| `panorama` | cała skocznia z daleka |

## Pytania kontrolne

1. Czy pojedynczy zrzut ekranu ktoś mógłby pomylić z kadrem z transmisji przy szybkim przewijaniu telefonu?
2. Czy bez HUD wiadomo, jak szybko i jak wysoko leci skoczek?
3. Czy z samego dźwięku da się poznać fazę skoku?
4. Czy widać granicę między śniegiem a rzeczami, które na nim stoją? Jeśli tak, brakuje nawianych krawędzi.
