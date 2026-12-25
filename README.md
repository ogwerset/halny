# Halny

Oryginalna gra o skokach narciarskich w przeglądarce. Własna nazwa, kod, skocznie, zawodnicy, grafika i dźwięk.

**Status: grywalna wersja jednoosobowa,** czeka na ocenę Adama. Mechanika działa i ma testy. Co już jest, a czego brakuje: [docs/STAN.md](docs/STAN.md).

## Uruchomienie

```bash
npm install
npm run dev      # http://localhost:5188
npm test         # testy fizyki, skoczni, wiatru i zawodów
npm run build    # folder dist: wrzuć go w całości na serwer, może stać w podkatalogu
npm run plik     # out/halny.html: cała gra w jednym pliku, działa po dwukliku
npm run balance  # raport: prędkości, długości i czasy lotu na każdej skoczni
npm run risk     # ile razy upada bezbłędny, spóźniony, bierny... gracz
npm run wild     # 500 losowych chorych wiatrów na każdej skoczni
npm run cup      # cały puchar w przeglądarce, z samej klawiatury
npm run controls # klawiatura, mysz, dotyk i edytor wiatru w przeglądarce
npm run shots -- --set upadki   # kadry gry do out/kadry, --set kadr to trzy kadry wzorcowe
npm run ruch                    # klatki ruchu skoczka
npm run model -- --set pozy     # plansza nowego skoczka do out/model.png
npm run podglad                 # nowy skoczek do obracania, jeden plik w out/skoczek.html
npm run budget -- --hill sorholm # wywołania rysowania i trójkąty na trzech jakościach
node tools/film.mjs --set przod # film ruchu w zwolnionym tempie
node tools/ekrany.mjs tel upadek # kadry ekranów: pc, tel albo poz
node tools/zblizenie.mjs         # skoczek z bliska, z materiałami z gry
node tools/przeliczniki.mjs      # punkty za wiatr i belkę na każdej skoczni
```

Model skoczka przebudowuje `python tools/blender/skoczek.py` (biblioteki: `tools/blender/requirements.txt`).

## Sterowanie

| Akcja | Klawiatura | Mysz |
|---|---|---|
| Start i wybicie | trzymana spacja, puszczona na progu | trzymany przycisk |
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

## Dokumentacja

- [docs/NASTEPNA-ROZMOWA.md](docs/NASTEPNA-ROZMOWA.md): od czego zacząć następnym razem
- [docs/ROADMAP.md](docs/ROADMAP.md): mapa rozbudowy, etapy i [prompty zadań](docs/zadania/)
- [docs/KIERUNEK.md](docs/KIERUNEK.md): docelowy wygląd, klimat i wyczucie
- [docs/INTERFEJSY.md](docs/INTERFEJSY.md): umowy między modułami
- [docs/ZRODLA.md](docs/ZRODLA.md): publikacje, licencje, zasoby
- [docs/STAN.md](docs/STAN.md): co jest teraz, architektura, znane braki
- [docs/WYMAGANIA.md](docs/WYMAGANIA.md): czego chce właściciel projektu
- [docs/ANALIZA.md](docs/ANALIZA.md): co wynika z oględzin instalatora DSJ4
