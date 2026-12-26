# Halny

Gra o skokach narciarskich w przeglądarce, zrobiona od zera: własna fizyka, skocznie, zawodnicy, grafika i dźwięk. Three.js i Vite, bez serwera i bez kont.

![Halny w grze: linia prowadzenia na Wielkim Orliku, lądowanie na Przepaści, lot i odjazd na Kruczej Grani](docs/raporty/32-w-grze.jpg)

**Status: grywalna wersja jednoosobowa.** Zagraj: [claude.ai/artifact/DqVQHFL8YmcGzfW7zc7ckf](https://claude.ai/artifact/DqVQHFL8YmcGzfW7zc7ckf). Co działa, a czego brakuje: [docs/STAN.md](docs/STAN.md), co dalej: [docs/ROADMAP.md](docs/ROADMAP.md).

## Co jest w grze

- **Dwanaście skoczni** od K55 do K1000, każda z własną okolicą, porą dnia i pogodą. Na największej lot trwa ok. 38 s.
- **Lot, który się prowadzi:** osobny kąt ciała i nart, wybicie rozłożone w czasie, noty i przeliczniki za wiatr i belkę jak w zawodach.
- **Trening, konkurs i puchar.** 24 zawodników, dwie serie, jury zmienia belkę, zielona linia pokazuje, ile trzeba skoczyć, żeby prowadzić. Skocznie pucharu wybierasz sam.
- **Edytor wiatru:** od zwykłego po ultra, który wyrzuca w górę albo wbija w zeskok. Zestawy da się zapisać i wysłać kodem.
- **Upadki i zniszczenia:** ciało z ludzkim zakresem ruchu, łamiące się narty, leje w śniegu, pękające bandy. Da się wyłączyć.
- **Tryb arcade:** 26 figur łączonych w kombo.
- **Sześć kamer** i powtórki ujęciami z transmisji.
- **Komputer i telefon,** klawiatura, mysz i dotyk. Jakość obrazu dobiera się sama.

| Skocznia | K | HS | Skocznia | K | HS |
|---|---|---|---|---|---|
| Zajęcza Górka | 55 | 60 | Monte Ceniza | 130 | 147 |
| Mgławy Żleb | 65 | 72 | Velika Senca | 185 | 206 |
| Hutniczy Garb | 84 | 92 | Wielki Orlik | 200 | 234 |
| Sørholm | 92 | 102 | Przepaść | 320 | 370 |
| Yukimine | 115 | 128 | Lodospad | 560 | 640 |
| Krucza Grań | 122 | 137 | Koniec Świata | 1000 | 1120 |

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

Aplikację na Maca z jakością Ultra buduje się z katalogu `mac/`: [mac/README.md](mac/README.md).

## Sterowanie

| Akcja | Klawiatura | Mysz |
|---|---|---|
| Start i wybicie | trzymana Spacja, puszczona na progu | trzymany przycisk |
| Lot | ↑ na narty, ↓ do pionu, bez steru upadek | ruch góra i dół |
| Telemark | Spacja | klik |
| Lądowanie na dwie nogi | X lub Shift | prawy klik |
| Kamera | C lub 1–6 | |
| Zoom kamery, każda pamięta swój | + i −, 0 wraca | kółko |
| Belka (trening) | ← → | |
| Edytor wiatru (na belce) | V | |
| Od nowa, pauza, dźwięk | R, Esc lub P, M | |
| Następny rywal | Spacja | klik |
| Od razu do swojej kolejki | przytrzymana Spacja | przytrzymany klik |

**W trybie arcade:** ↓ do oporu to salto w tył, ↑↑ salto w przód, ← → beczki, Q i E helikopter, F poza, a Spacja w trakcie figury to chwyt narty. Na telefonie są przyciski, a pełną ściągę pokazuje menu.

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

## Narzędzia do obrazu

```bash
npm run shots -- --set upadki    # kadry gry do out/kadry, --set kadr to trzy kadry wzorcowe
npm run ruch                     # klatki ruchu skoczka
npm run model -- --set pozy      # plansza skoczka do out/model.png
npm run podglad                  # skoczek do obracania, jeden plik w out/skoczek.html
node tools/film.mjs --set przod  # film ruchu w zwolnionym tempie
node tools/ekrany.mjs tel upadek # kadry ekranów: pc, tel albo poz
node tools/zblizenie.mjs         # skoczek z bliska, z materiałami z gry
node tools/przeliczniki.mjs      # punkty za wiatr i belkę na każdej skoczni
```

Model skoczka przebudowuje `python tools/blender/skoczek.py` (biblioteki: `tools/blender/requirements.txt`), a potem `node tools/lod-skoczek.mjs`, który liczy jego lżejsze wersje na daleki kadr.

## Jak to jest zbudowane

- **`src/core/`:** czysta logika bez grafiki, stały krok 240 Hz, ten sam skok z tego samego ziarna.
- **`src/game/`:** obraz, dźwięk, kamery i interfejs. Czytają tylko migawkę skoku.
- **`tests/` i `tools/`:** testy i narzędzia, które oglądają grę w przeglądarce bez ekranu.
- **`mac/`:** projekt Xcode z grą w środku.

## Zasoby i licencje

Wszystko jest własne albo na wolnej licencji (głównie CC0), a pełny spis jest w [docs/ZRODLA.md](docs/ZRODLA.md). Nazwy skoczni, zawodników i sponsorów są zmyślone.

## Dokumentacja

- [docs/STAN.md](docs/STAN.md): co jest teraz, architektura, znane braki
- [docs/ROADMAP.md](docs/ROADMAP.md): co zrobione, co dalej i [prompty zadań](docs/zadania/)
- [docs/NASTEPNA-ROZMOWA.md](docs/NASTEPNA-ROZMOWA.md): od czego zacząć następnym razem
- [docs/raporty/](docs/raporty/): raport z każdego etapu, ostatni to [32](docs/raporty/32.md)
- [docs/KIERUNEK.md](docs/KIERUNEK.md): docelowy wygląd, klimat i wyczucie
- [docs/INTERFEJSY.md](docs/INTERFEJSY.md): umowy między modułami
- [docs/WYMAGANIA.md](docs/WYMAGANIA.md): czego chce właściciel projektu
- [docs/ANALIZA.md](docs/ANALIZA.md): co wynika z oględzin instalatora DSJ4
