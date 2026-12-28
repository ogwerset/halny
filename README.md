# Halny

Gra o skokach narciarskich w przeglądarce, zrobiona od zera: własna fizyka, skocznie, zawodnicy, grafika i dźwięk. Three.js i Vite, bez kont. Pokoje na żywo i rekordy wszystkich graczy obsługuje mały serwer na Cloudflare.

![Lot w konkursie na Wielkim Orliku: wiatr, odległość potrzebna do prowadzenia i decyzja jury o belce](docs/zrzuty/konkurs.jpg)

**Wersja 1.13.0, dla jednego gracza i w pokoju na żywo dla 2-8 osób.** Zagraj: [halny.smakuwa.com](https://halny.smakuwa.com). Co działa, a czego brakuje: [docs/STAN.md](docs/STAN.md), co dalej: [docs/ROADMAP.md](docs/ROADMAP.md).

## Co jest w grze

- **Osiemnaście skoczni** od K50 do K1000, każda z własną okolicą, porą dnia i pogodą. Na największej lot trwa ok. 38 s.
- **Trzy skocznie zmyślonych sponsorów:** Hala Serowina, Pig Squeal Arena i Budowa Dżokerek. W treningu przebierają też cały interfejs.
- **Multiplayer:** pokój z linku albo kodu na 2-8 osób, bez konta. Wszyscy skaczą naraz albo po kolei, a wynik liczy serwer.
- **Rekordy wszystkich graczy:** tabela każdej skoczni, osobno dla prostego i trudnego sterowania.
- **Samouczek** z trzech skoków przy pierwszym wejściu.
- **Lot, który się prowadzi:** osobny kąt ciała i nart, wybicie rozłożone w czasie, noty i przeliczniki za wiatr i belkę jak w zawodach.
- **Trening, konkurs i puchar.** 50 zawodników, dwie serie, 30 w finale, jury zmienia belkę, zielona linia pokazuje, ile trzeba skoczyć, żeby prowadzić. Skocznie pucharu wybierasz sam.
- **Edytor wiatru:** od zwykłego po ultra, który wyrzuca w górę albo wbija w zeskok. Zestawy da się zapisać i wysłać kodem.
- **Upadki i zniszczenia:** ciało z ludzkim zakresem ruchu, łamiące się narty, leje w śniegu, pękające bandy. Da się wyłączyć.
- **Tryb arcade:** 26 figur łączonych w kombo.
- **Sześć kamer** i powtórki ujęciami z transmisji. Skok da się zapisać, a powtórkę pobrać jako film.
- **Strój:** 24 kaski, 19 gogli, 12 kombinezonów, 12 modeli nart i kraj skoczka.
- **Komputer i telefon,** klawiatura, mysz i dotyk. Jakość obrazu dobiera się sama.

| Skocznia | K | HS | Skocznia | K | HS |
|---|---|---|---|---|---|
| Mossbury | 50 | 55 | Hala Serowina | 140 | 158 |
| Zajęcza Górka | 55 | 60 | Budowa Dżokerek | 160 | 180 |
| Mgławy Żleb | 65 | 72 | Velika Senca | 185 | 206 |
| Hutniczy Garb | 84 | 92 | Wielki Orlik | 200 | 234 |
| Sørholm | 92 | 102 | Stormvidda | 200 | 240 |
| Pig Squeal Arena | 104 | 116 | Frostafell | 240 | 300 |
| Yukimine | 115 | 128 | Przepaść | 320 | 370 |
| Krucza Grań | 122 | 137 | Lodospad | 560 | 640 |
| Monte Ceniza | 130 | 147 | Koniec Świata | 1000 | 1120 |

## Zrzuty z gry

| | |
|---|---|
| ![Menu z Kruczą Granią nocą](docs/zrzuty/menu.jpg) | ![Budowa Dżokerek: skocznia sponsora przebiera całe menu](docs/zrzuty/sponsor.jpg) |
| Menu i 18 skoczni | Skocznia sponsora |
| ![Lot nad Końcem Świata, 61 m nad zeskokiem](docs/zrzuty/gigant.jpg) | ![Telemark na Wielkim Orliku i pasek równowagi](docs/zrzuty/ladowanie.jpg) |
| Koniec Świata, K1000 | Telemark i równowaga |
| ![Wynik skoku w konkursie: noty sędziów, wiatr i belka](docs/zrzuty/konkurs-wynik.jpg) | ![Tabela konkursu po pierwszej serii](docs/zrzuty/tabela.jpg) |
| Noty po skoku | Konkurs po 1. serii |
| ![Pokój na żywo z sześcioma graczami](docs/zrzuty/pokoj.jpg) | ![Wspólny lot: rywale jako niebieskie duchy z podpisami](docs/zrzuty/pokoj-lot.jpg) |
| Pokój na żywo | Wszyscy skaczą naraz |

![Edytor wiatru: strzałki wzdłuż zeskoku i próbny skok](docs/zrzuty/wiatr.jpg)

<p>
  <img src="docs/zrzuty/telefon-menu.jpg" width="32%" alt="Telefon: menu">
  <img src="docs/zrzuty/telefon-lot.jpg" width="32%" alt="Telefon: lot i pasek pozycji">
  <img src="docs/zrzuty/telefon-ladowanie.jpg" width="32%" alt="Telefon: pasek z przyciskami Telemark i Dwie nogi tuż przed ziemią">
</p>

## Uruchomienie

Potrzebny [Node](https://nodejs.org) 22 lub nowszy.

```bash
npm install
npm run dev      # http://localhost:5188
```

```bash
npm run build    # folder dist: wrzuć go w całości na serwer, może stać w podkatalogu
npm run plik     # out/halny.html: cała gra w jednym pliku, działa po dwukliku
```

Sam folder `dist` wystarcza dla jednego gracza. Pokoje i rekordy potrzebują serwera z katalogu `server/`, na własnym komputerze stawia go `node tools/serwer.mjs` (najpierw `npm run build`).

Aplikację na Maca z jakością Ultra buduje się z katalogu `mac/`: [mac/README.md](mac/README.md).

## Sterowanie

| Akcja | Klawiatura | Mysz |
|---|---|---|
| Start | Spacja | klik |
| Wybicie | trzymana Spacja, puszczona na progu | oba przyciski na progu, działa też lewy |
| Lot | ↑ na narty, ↓ do pionu, bez steru upadek | ruch góra i dół, bez trzymania |
| Telemark | Spacja | lewy klik |
| Lądowanie na dwie nogi | X lub Shift | oba, prawy albo dwuklik |
| Równowaga do linii upadku | ↑ i ↓ | ruch góra i dół |
| Kamera | C lub 1–6 | |
| Zoom kamery, każda pamięta swój | + i −, 0 wraca | kółko |
| Belka (trening) | ← → | |
| Edytor wiatru (na belce) | V | |
| Od nowa, pauza, dźwięk | R, Esc lub P, M | |
| Następny rywal | Spacja | klik |
| Od razu do swojej kolejki | przytrzymana Spacja | przytrzymany klik |

**Na telefonie:** przytrzymaj i puść na progu, potem prowadź palcem znacznik na pasku pozycji. Tuż przed ziemią pojawia się pasek z dwoma przyciskami, „Telemark” i „Dwie nogi”, a po lądowaniu palec trzyma równowagę aż do linii upadku.

**W trybie arcade:** ↓ do oporu to salto w tył, ↑↑ salto w przód, ← → beczki, Q i E helikopter, F poza, a Spacja w trakcie figury to chwyt narty. Na telefonie są przyciski, a pełną ściągę pokazują ustawienia i pauza.

## Sprawdzanie

```bash
npm test         # fizyka, skocznie, wiatr, zawody, model i świat
npm run controls # klawiatura, mysz, dotyk i edytor wiatru w przeglądarce
npm run cup      # cały puchar w przeglądarce, z samej klawiatury
npm run budget -- --hill sorholm # wywołania rysowania i trójkąty na trzech jakościach
npm run balance  # raport: prędkości, długości i czasy lotu na każdej skoczni
npm run risk     # ile razy upada bezbłędny, spóźniony, bierny... gracz
npm run wild     # 500 losowych chorych wiatrów na każdej skoczni
```

Prawdziwe klatki na sekundę mierzy tylko komputer albo telefon gracza: **Ustawienia, Zmierz płynność** ([opis](docs/POMIAR.md)).

## Narzędzia

Kadry, filmy, pomiary i robienie zasobów: [tools/README.md](tools/README.md).

Model skoczka przebudowuje `python tools/blender/skoczek.py` (biblioteki: `tools/blender/requirements.txt`), a potem `node tools/lod-skoczek.mjs`, który liczy jego lżejsze wersje na daleki kadr.

## Jak to jest zbudowane

- **`src/core/`:** czysta logika bez grafiki, stały krok 240 Hz, ten sam skok z tego samego ziarna.
- **`src/game/`:** obraz, dźwięk, kamery i interfejs. Czytają tylko migawkę skoku.
- **`tests/` i `tools/`:** testy i narzędzia, które oglądają grę w przeglądarce bez ekranu.
- **`src/online/` i `server/`:** pokój i rekordy. Serwer liczy każdy skok od nowa z ruchów gracza, na tym samym `src/core`.
- **`mac/`:** projekt Xcode z grą w środku.

Każda zmiana na `main` sama wydaje się na halny.smakuwa.com.

## Zasoby i licencje

Wszystko jest własne albo na wolnej licencji (głównie CC0), a pełny spis jest w [docs/ZRODLA.md](docs/ZRODLA.md). Maszyny na Budowie Dżokerek to przerobione modele z Sketchfaba na [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): [Excavator (CAT)](https://sketchfab.com/3d-models/excavator-cat-5f195244108c46e495a1e78040f02f7e), sarvesh12, [Dump Truck](https://sketchfab.com/3d-models/dump-truck-781c616da8f44982a59cb3fc3fa67f98), ElectroNick, i [Bulldozer](https://sketchfab.com/3d-models/bulldozer-2137d93b5a804161bc65b44d583aa68e), RobbyHollister. Nazwy skoczni, zawodników i sponsorów są zmyślone.

## Dokumentacja

- [docs/STAN.md](docs/STAN.md): co jest teraz, architektura, znane braki
- [docs/ROADMAP.md](docs/ROADMAP.md): co dalej i co już wiadomo
- [docs/PLAN-ONLINE.md](docs/PLAN-ONLINE.md): plan trybu online, stan każdego etapu i gotowe prompty
- [docs/NASTEPNA-ROZMOWA.md](docs/NASTEPNA-ROZMOWA.md): od czego zacząć następnym razem
- [docs/WYMAGANIA.md](docs/WYMAGANIA.md): czego chce właściciel projektu
- [docs/KIERUNEK.md](docs/KIERUNEK.md): docelowy wygląd, klimat i wyczucie
- [docs/INTERFEJSY.md](docs/INTERFEJSY.md): umowy między modułami
- [docs/PULAPKI.md](docs/PULAPKI.md): czego nie odkrywać drugi raz
- [docs/ZRODLA.md](docs/ZRODLA.md): zasoby, licencje i źródła liczb
- [docs/raporty/](docs/raporty/): raport z każdego etapu, ostatni to [57](docs/raporty/57.md)
- [docs/archiwum/](docs/archiwum/): dawna mapa i zadania z drogi do 1.0
