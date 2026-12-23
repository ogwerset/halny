# Raport zbiorczy: mechanika (zadania 02, 10, 30, 31, 32, 40)

Adam zmienił kolejność: najpierw wszystko, co musi działać, dopiero potem realizm. Dlatego te zadania zrobiłem razem, przed modelem skoczka i oprawą. Mierzył bot i sztuczni gracze, nie człowiek.

## Zrobione

- **Lot od nowa (10):** osobny kąt ciała i nart, ster działa przez ciało, V otwiera się 0,75 s, wybicie trwa 0,3 s. Najwyżej 4,9 m nad zeskokiem na K122 (było 7,9 m). Wzorcowe lądowanie jest jak zeskok z 1,5 m (było ok. 2 m).
- **Upadki (10):** sześć przyczyn, każda z wyjaśnieniem w karcie wyniku. Po lądowaniu balansujesz dalej, aż do linii.
- **Klawiatura:** klawisz narasta stopniowo (`src/game/keys.js`). Stuknięcie to drobna korekta, dopiero przytrzymanie daje pełne wychylenie.
- **Chory wiatr (30, 31):** pion do 30 m/s, wzdłuż stoku do 40 m/s, pięć kominów i docisków. Edytor z podglądem lotu, zestawami, własnymi ustawieniami i kodem do wysłania. Rekordy osobno.
- **Konkurs (40):** rywale skaczą na ekranie, spacja pomija, przytrzymana spacja przewija do Twojej kolejki. Belka jury, remisy, odległość do prowadzenia, wznowienie pucharu w połowie.
- **Narzędzia (02):** `risk`, `wild`, `shots`, `cup`, `controls`.

## Upadki na 200 skoków (K1000: 40), asysta 0,12

| Gracz | K65 | K122 | K200 | K1000 |
|---|---|---|---|---|
| bezbłędny | 0% | 0% | 0% | 0% |
| dobry, 0,2 s | 0% | 0,5% | 0% | 0% |
| klawiatura, 0,2 s | 0% | 6% | 3,5% | 0% |
| bierny w locie | 83% | 100% | 100% | 100% |
| lądowanie 0,16 s | 100% | 60,5% | 66% | 100% |
| bierny na odjeździe | 19,5% | 11,5% | 10% | 27,5% |
| rywale | 0% | 1,5% | 2,5% | 7,5% |

Bez wybicia skok na K122 ma średnio 73 m zamiast 132 m.

## Kryteria

- **10, progi ryzyka: spełnione na K122, niespełnione dla rywali na gigantach.** W 30 pełnych konkursach rywale upadają w 1,4% na K122, ale w 2,5-4,4% na gigantach. Cel był 1-3%, test pilnuje 0,5-4% na K122.
- **30, skrajne ustawienia: spełnione.** 8 skoczni po 500 losowych ustawień, zero zepsutych skoków, najdłuższy 148 s, najwyższy 518 m, najdalszy 2374,5 m.
- **30, komin i docisk: spełnione.** Komin +25 wynosi powyżej 40 m, docisk -25 kładzie przed 60 m (testy).
- **30, zwykły skok bez zmian co do bitu: nie dotyczy.** Fizyka zmieniła się w tym samym kroku. Test pilnuje, że wyłączony chory wiatr nie zmienia niczego.
- **31, klawiatura i rekordy: spełnione.** `npm run controls` i `tests/store.test.js`.
- **31, szerokości 360, 390, 820, 1280: spełnione.** Liczby się nie łamią.
- **31, podgląd poniżej 30 ms: spełnione na pięciu zwykłych skoczniach i Przepaści.** Lodospad ok. 40 ms, Koniec Świata ok. 60 ms. Liczy się raz, 200 ms po ostatniej zmianie. Czasy z chmury.
- **40, czas do skoku: spełnione.** Z pomijaniem poniżej 1 s, bez pomijania 76 s i 46 s w finale na K122.
- **40, puchar i wznowienie: spełnione.** Pięć konkursów z samej klawiatury, przeładowanie strony w połowie, zero błędów.
- **32, giganty: częściowo.** Fizyka i kamery przy locie na 444 m działają. Skala, krajobraz i lot Adama czekają.
- **02, narzędzia: częściowo.** Kadry z dwóch uruchomień identyczne co do bajtu. Brakuje `budget`, `?pomiar=1` i `tools/blender/common.py`.

## Zmienione stare testy

- `frame.test.js`: lista pól ma też `body`, `vOpen`, `safe`.
- `competition.test.js`, „po 1. serii”: miejsce liczone z remisami. Wcześniej test zakładał, że remisów nie ma.

## Naprawione po drodze

- Licznik odległości stawał na 287 m na K122. Teraz odległość i teren sięgają daleko za skocznię.
- Enter na suwaku w edytorze od razu ruszał z belki.
- Powtórka lotu wysoko nad skocznią pokazywała samo niebo.
- Figura po upadku wisiała nad śniegiem albo w nim tkwiła.

## Słabe punkty

- **Wyczucie ocenia tylko człowiek.** Sztuczny gracz z klawiaturą ma refleks 0,2 s i nie uczy się.
- **Klawiatura traci do myszy:** na K122 średnio 122,5 m wobec 126,7 m, na K1000 904 m wobec 1072 m.
- **Upadek zachowuje punkty za odległość**, traci tylko noty. Przy chorym wietrze można więc wygrać, leżąc.
- **Skok w konkursie da się powtórzyć:** wyjście do menu przed lądowaniem i wznowienie pucharu daje drugą próbę.
- **Nie ma przerwy z powodu wiatru.** Jury tylko obniża belkę.
- **Wygląd upadków jest tymczasowy.** Figura leży i się przewala, ale to nadal sztywne kapsuły (zadanie 14).
- **Niesprawdzone:** prawdziwy telefon, prawdziwa karta graficzna, dźwięk na ucho.
