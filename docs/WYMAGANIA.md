# Wymagania właściciela projektu

Zebrane z rozmów od 22.12.2026, stan na 28.12.2026 (wersja 1.12.0). Punkty 1-35 są zrobione i odebrane jako wersja 1.0. Multiplayer z punktu 17 też już działa, reszta tego punktu czeka.

**Otwarte:** 36 (płynność na prawdziwym sprzęcie), 42-43 (konta, zakupy, reklamy), 75 (pomiar na iPhonie), 98 i 107 (wybicie i masa w locie), 105 (balans w locie).

## Czego chce

1. **Realizm zamiast zabawki.** Ocena obecnej grafiki: dziecinna, bez ładnych tekstur, bez realizmu, bez klimatu. Całość do przemyślenia i zrobienia dużo lepiej.
2. **Żywy sprzęt i ciało.** Przede wszystkim narty wyginające się podczas skoku, do tego podobne efekty.
3. **Klimat skoków narciarskich**, którego teraz w ogóle nie czuć.
4. **Feel jak w DSJ.** Fizyka, balans i kamery mają dawać to samo wrażenie co Deluxe Ski Jump 4, na którym gra ma się mocno wzorować.
5. **Wbudowany edytor wiatru.** Jest pierwsza wersja.
6. **„Odklejone” wielkie skocznie** na bardzo długie loty, ale z realistycznym zachowaniem. Są trzy.
7. **Pełna obsługa z klawiatury** na laptopie, obok myszy. Jest, mysz według punktu 58.
8. **Działanie w przeglądarce.** Jest.

## Granica ustalona w rozmowie

Halny to osobna gra, a nie kopia DSJ4. DSJ jest punktem odniesienia dla gatunku i wrażeń z gry. Do repo nie trafiają kod, stałe fizyki, pliki skoczni, modele, tekstury, dźwięki, teksty ani wygląd ekranów z DSJ. Wrażenia odtwarzamy własnym strojeniem, a realizm opieramy na prawdziwych skokach.

## Materiał wyjściowy do mapy rozbudowy

- Czy zostajemy przy Three.js i jakiej jakości modele oraz tekstury są potrzebne (własne, zamówione, na wolnej licencji).
- Model ugięcia nart: sama animacja czy część fizyki.
- Jak mierzyć „feel”: lista odczuć od właściciela po grze, z konkretną skocznią i kamerą.
- Minimalny sprzęt, na którym ma być płynnie.

## Dopisane przy planowaniu, 23.12.2026

1. **Chory wiatr w edytorze.** Ma się dać ustawić absurdalne ilości wiatru, które wystrzeliwują zawodnika w powietrze albo przygniatają go do ziemi.
2. **Wywrotki.** Mają wyglądać realistycznie, a przede wszystkim ma się dać wywalić. Teraz praktycznie się nie da.
3. **Sprzęt:** płynnie na MacBooku M1.
4. **Wydanie:** strona pod linkiem. Dwuklik na jeden plik nie jest już wymagany.
5. **Pierwsza skocznia:** Krucza Grań, wieczór pod reflektorami.

6. **Kolejność:** najpierw mechanika i wszystko, co musi działać, dopiero potem realizm.
7. **Interfejs:** styl klasycznych zegarów z transmisji FIS 2000-2005, menu ze skocznią na cały ekran.
8. **Fizyka i wygląd skoczka** mają być realistyczne, nie zabawkowe.
9. **Skoczek i narty ze zdjęć prawdziwych zawodników.** Dopasowany kombinezon, nie dres, i narty o prawdziwym kształcie.
10. **Ocena po przebudowie skoczka:** wciąż bardzo daleko od realizmu.
11. **Zoom:** każdą kamerę da się przybliżyć i oddalić.
12. **Chory wiatr zręcznościowo:** skok ma się dać ustać, bardziej arcade, ale wiatr dalej ma działać.
13. **Zegary przyjęte**, ale jeszcze bardziej płaskie. Elementy interfejsu gry mają być od nich oddzielne: wizualnie spójne, ale się odróżniać.
14. **Przeliczniki za wiatr** tak jak w oficjalnych konkursach (zadanie 44).
15. **Skoczek:** darmowy model na licencji CC0 jako baza.
16. **Wydajność:** sprawdzić i dokręcić tak, żeby gra naprawdę mogła działać w internecie (zadanie 60).
17. **Kierunek na później, jeszcze nie teraz:** multiplayer z ludźmi przez sieć, przełomowe arcade'owe sterowanie, które utrzyma ludzi w grze, mikropłatności za elementy stroju, lepsze narty, smary albo trenera. Opis: [ROADMAP.md](ROADMAP.md#co-dalej-po-kolei).
18. **Po graniu 23.12.2026, wygląd i interfejs** (zadanie 24): selektory w menu, pozycja w najeździe, brzydki śnieg, drzewa zasłaniające kamery, drzewa glitchujące się w najeździe, zbyt AI-slopowe menu i belki, glitchująca się strzałka wiatru, belka startowa.
19. **Zwykły wiatr: realizm** (zadanie 25). Skoczek mocniej pochylony na nartach, a jego pozycja zmienia się w locie. Fizyka wiatru i skoków realistyczna.
20. **Chory wiatr: odklejka** (zadanie 26). Dużo różnych animacji.
21. **Płynność** (zadanie 27). Gra się zamula, ma chodzić płynnie.
22. **Tryby gry:** obecne sterowanie jako proste, do tego trudniejsze i bardziej wymagające. Fizyka do wyboru: normalna albo arcade. Więcej zabawy z samego grania.
23. **Ciało skoczka** ma nie wyglądać jak zabawka, w dużo lepszej wersji niż po zadaniu 12.
24. **Skok ma wyglądać jak prawdziwy:** reakcja skoczka i nart, a zderzenia z ziemią realistyczne.
25. **Najwyższa jakość nie może mulić,** a sterowanie ma mieć sens.

## Po graniu w nocy z 24 na 25.12.2026

26. **Realizm** to tekstury, ruch, detale i ujęcia, a nie dodawanie postaci. Ma wyglądać jak prawdziwe.
27. **Symulator, ale dalej grywalny.** Punktem odniesienia dla czucia lotu jest DSJ, bez kopiowania.
28. **Pozycja ciała zmienia tor lotu,** realistycznie.
29. **Kto się za bardzo pochyli,** może położyć się głową poniżej nart. To możliwość z fizyki, a nie domyślna pozycja.
30. **V zależy** od wiatru, wybicia i reszty.
31. **Na płaskim nie da się wylądować telemarkiem.** Zastępuje punkt 12 tam, gdzie skok kończy się za stokiem.
32. **Narty zostawiają ślad i podrywają śnieg.**
33. **Skoczek według zdjęć prawdziwych zawodników:** proporcje, ręce, materiał, plastron.
34. **Linie na zeskoku** jak w przepisach.
35. **Oprawa:** zegary A, menu 1, edytor wiatru 1, napis HALNY. Szczegóły w [KIERUNEK.md](KIERUNEK.md#interfejs).

## Tryb online i zarabianie, 26.12.2026

Plan przyjęty 26.12.2026. Etapy 1-5 są zrobione: [stan](PLAN-ONLINE.md#stan-na-28122026).

36. **Płynność** na różnych urządzeniach ma być w porządku.
37. **Wyniki** mają się dobrze wyświetlać.
38. **Uczciwość:** poprawna logika, fair liczenie i fair pokazywanie rezultatów.
39. **Duch rywala:** da się włączyć ducha zawodnika, z którym się rywalizuje. Zrobione w 1.6.0, [raport 44](raporty/44.md).
40. **Samouczek** i wyjaśnienie funkcji na początku. Zrobione, [raport 49](raporty/49.md).
41. **Prostota:** całość nie może być przekombinowana ani skomplikowana.
42. **Infrastruktura i hosting** dobrze zaplanowane.
43. **Przygotowanie pod rozbudowę:** reklamy na telefonie i w sieci, zakupy w grze, konta graczy.
44. **Telefon, pasek pozycji w locie:** usunąć dziwne paski, ma działać sprawniej i ładniej wyglądać, bez komplikowania. Zrobione, [raport 34](raporty/34.md).
45. **Telefon, kamera:** ma się dać wybrać inną. Zrobione, [raport 34](raporty/34.md).
46. **Dwa osobne tryby na starcie:** „Jeden gracz” i „Multiplayer”, do tego nowe menu. Zrobione, raporty [34](raporty/34.md) i [35](raporty/35.md).
47. **Bez „Wyzwij”:** zamiast tego gra w multiplayerze.
48. **Wiatr w pokoju** taki sam dla wszystkich, wybiera go automat albo autor pokoju. Zrobione, [raport 37](raporty/37.md).
49. **Rekordy globalne,** żeby porównywać się z innymi graczami, i tabela w multiplayerze. Zrobione, [raport 37](raporty/37.md), działa od 1.7.1.

## Uwagi po testach nowego menu, 26.12.2026

17 punktów: skoczek i kombinezon, belka, menu, zegary, strzałka wiatru, powtórka. Zrobione, lista z opisem jest w [raporcie 36](raporty/36.md).

## Wieczorem 26.12.2026, w trakcie etapu 2

50. **Reakcje po skoku:** więcej cieszynek i okazywania zawodu.
51. **Koniec odliczania na belce** to od razu 0 punktów, tak samo **wybicie jeszcze na najeździe**, które da się przewinąć.
52. **Po lądowaniu** jedno kliknięcie od razu pokazuje noty.
53. **Kamera TV i powtórka:** za każdym razem inne ujęcia, bez planszy zaglądającej zza skoczka.
54. **Klawisze 1, 2 i 3** wybierają tryb w menu.
55. **Wiatr w starym stylu,** pasujący do dolnej belki. **Wyniki zawodów** jak w transmisji i czytelne, a widok po zawodach na środku ekranu.
56. **Własny wiatr** także w zawodach i w multiplayerze.
57. **Zniszczenia** realistyczniejsze i brutalniejsze. Powtórka pamięta wiatr i to, czy były włączone.
58. **Mysz i gładzik jak w DSJ:** oba przyciski to wybicie, ruch pochyla, oba albo dwuklik lądują na dwie nogi, lewy telemarkiem. Zastępuje wcześniejsze „mysz bez zmian”.
59. **Próg:** wybicie za wcześnie albo za późno ma mocniej skracać skok, jak w prawdziwych zawodach. Zrobione w 1.4.0, [raport 42](raporty/42.md).
60. **Wiatr na dole:** podmuchy w końcówce lotu mają dawać więcej metrów. Zrobione w 1.4.0, [raport 42](raporty/42.md).
61. **Hala Serowina:** osobna skocznia sponsora z gry, najazd zwykły, śniegowy.
62. **Kask i kombinezon Serowiny** z fakturą sera, do wyboru w ustawieniach.
63. **Przy skoczni** domki z sera, dmuchany ser i maskotka, która po niektórych skokach przytula skoczka, a po niektórych oblewa go płynnym serem.
64. **Uścisk i oblewanie serem** mają wyglądać realistycznie, a maskotka ma mieć więcej animacji. Do tego kilka serowych smaczków.
65. **Wzór Serowiny** jest zwykłym wzorem wśród innych kombinezonów, bez osobnego przełącznika.
66. **Serowy gejzer** na Hali Serowinie, gdy skoczek wbije się w ziemię.
67. **Ruchy maskotki i gejzery** do poprawy, a gomółka i mysz nigdy naraz. Zrobione.
68. **Easter egg:** w treningu na Hali Serowinie cały interfejs robi się serowy. Zrobione.
69. **Wydajność:** Mac i przeglądarki mają to udźwignąć, potrzebny przegląd.
70. **Numer wersji** na ekranie startowym. Zrobione.
71. **Noga nie może wchodzić w brzuch** w żadnej pozycji. Zrobione.
72. **Łysa głowa** skoczka zamiast kominiary po spadnięciu kasku. Zrobione.
73. **Trzy nowe skocznie:** mamut o profilu Vikersund z długim i niskim lotem, śnieżna skocznia jak ta z lotu Kobayashiego na 291 m i mała, niska K50. Zrobione: Stormvidda, Frostafell i Mossbury, [raport 43](raporty/43.md). Nazwy do zatwierdzenia przez Adama.
74. **Ładowanie** ma mówić, co się teraz dzieje, zmieniać napisy i nie stawać na 95-98%, żeby gracz nie pomyślał, że gra się zepsuła. Gotowe w 1.6.1, [raport 45](raporty/45.md).
75. **Grafika na telefonie** ma chodzić płynniej. Pierwszy krok w 1.6.1, [raport 45](raporty/45.md), dalej po pomiarze na iPhonie.

## W trakcie etapów 4 i 5, 27.12.2026

76. **Migotanie** na niektórych kamerach, najbardziej z oczu skoczka, wygląda nierealistycznie. Zrobione, [raport 50](raporty/50.md).
77. **Powered by Serowina** pod logo Halnego w trybie serowym. Zrobione, [raport 50](raporty/50.md).
78. **Multiplayer:** sprawdzić, czy działa dobrze i wydajnie, i co usprawnić na wzór gier, które odniosły sukces online. [Raport 48](raporty/48.md).
79. **Gałązki na liniach** z daleka są za duże i nierealistyczne. Zrobione, [raport 50](raporty/50.md).
80. **Podgląd skoczni w menu** ma się ładować szybciej. Zrobione, [raport 50](raporty/50.md).
81. **W pokoju wszyscy skaczą naraz,** a nie po kolei. Zrobione ([raport 51](raporty/51.md)), do wyboru zostało też po kolei. Po podium następny konkurs rusza sam.

## Po graniu w 1.8.0, 27.12.2026

Zrobione w 1.8.1 i 1.9.0, [raport 52](raporty/52.md). Na telefonie do sprawdzenia przez Adama.

82. **Przycisk „gotowy”** po wyniku skoku i szybszy start następnego konkursu.
83. **Mniej tłoku** przy ośmiu osobach.
84. **Duch** nie może migać ani przeskakiwać, a wydajność ma wrócić.
85. **Skok po spóźnieniu** na wspólny start.
86. **Gospodarz** rozpoczyna skok dla wszystkich.
87. **Nowy puchar** ma ruszać z przycisku także na telefonie.
88. **Wysoka jakość** na telefonie wyglądała fatalnie.
89. **Lądowanie** było nieintuicyjne: przycisk nie wyskakiwał albo wyskakiwał za późno. Sprostowanie Adama po 1.9.0: samo lądowanie było ok, chodziło o balans do linii (punkt 91).
90. **Belka w górę** przez długie przytrzymanie, bez zoomu strony i bez lupki iOS.

Plan: [PLAN-ONLINE.md](PLAN-ONLINE.md). Mapa: [ROADMAP.md](ROADMAP.md).

## Po graniu w 1.9.0, 27.12.2026

Zrobione w 1.10.0 oprócz punktu 98, [raport 53](raporty/53.md).

91. **Balans do linii** był dziwnie sterowany i nieintuicyjnie pokazany.
92. **Przyciski lądowania** na telefonie mniejsze, z tym samym obszarem dotyku, i nie przez cały skok.
93. **Grafika na telefonie:** cień i piksele wyglądały fatalnie.
94. **Pauza:** wybór wiatru na kolejny skok i „Wróć do skoku” w linii z „Pauza”.
95. **Telefon przed skokiem** był zbyt skomplikowany, podpowiedzi mieszały się z interfejsem.
96. **Opisy i paski z zielonym polem** to osobne elementy, osobno do wyboru w ustawieniach.
97. **Pauza:** wiatr i ustawienia lepiej przez ikony niż przez tekst (sugestia). Bez wskaźników wybicie i położenie się na narty mają dalej być zrozumiałe.
98. **Wybicie** ma za mało eksplozywności dla dalszej dynamiki skoku, w DSJ jest inaczej. Osobna rozmowa o fizyce.

## Sponsorzy, 28.12.2026

Zrobione w 1.11.0, [raport 54](raporty/54.md), a punkty 100 i 106 w 1.12.0, [raport 56](raporty/56.md).

99. **Trzej nowi sponsorzy** z nazwami od Adama: Pig Squeal, Dżokerek, Lakukaracza. Żart w nazwie, logo jak u prawdziwej firmy z branży. Pig Squeal ma zakręcony ogonek, własną skocznię i interfejs, bez maskotki.
100. **Druga skocznia sponsora:** Dżokerek jako plac budowy, bez maskotki, z własną skórką interfejsu na poziomie Serowiny, bez przebudowy menu.
101. **Więcej kasków** w barwach sponsorów i **gogle** bardziej jak prawdziwe.
102. **Hasła na bandach** mają wyglądać reklamowo, a HALNY na tabliczce ma być większy niż dopisek ze sponsorem.
106. **Silosy Pig Squeal** nie mogą być puste od przodu.

## Po graniu w 1.10.0 na telefonie, 28.12.2026

Zrobione w 1.11.1 oprócz balansu w locie z punktu 105, [raport 55](raporty/55.md).

103. **Lądowanie na telefonie:** jeden cienki pasek z dwóch części, Telemark po lewej, Dwie nogi po prawej, z ikonkami i podpisami w środku. Szary, w dobrej chwili zielony, potem znowu szary, stany wyraźnie różne. Leży w poprzek pod paskiem balansu i robi z nim ramkę, nie wchodzi na skoczka; pole dotyku jest dużo większe niż rysunek.
104. **Podpowiedzi na telefonie** w małych pigułkach, menu lądowania ma nie wchodzić za wcześnie. W ustawieniach: „Podpowiedzi tekstowe” i „Wskazówki wybicia i lądowania”.
105. **Balans na telefonie, po lądowaniu i w locie:** był za łatwy, znacznik sam wracał do zielonego i nie dało się upaść. Nie może też sam mocno uciekać: ma być intuicyjnie.
107. **Masa w locie:** znacznik ma mieć bezwładność, która „pozwala się pobawić korygowaniem, ale premiuje stabilne trzymanie”, jak w DSJ. Czeka na rozmowę o fizyce, razem z punktem 98.

## Update Dżokerka, 28.12.2026

Zrobione na gałęzi, [raport 57](raporty/57.md).

108. **Budowa Dżokerek:** szata graficzna pomarańczowa zamiast żółtej i „jeszcze jakieś fajne elementy”.
109. **Maszyny na Budowie:** „wyglądają jak zabawkowe”, w ich miejsce modele na otwartej licencji.
