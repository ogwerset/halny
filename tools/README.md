# Narzędzia

Pełne opcje każdego są w pierwszych liniach pliku. Wyniki lądują w `out/`, którego nie ma w gicie. FPS z chmury nic nie znaczy, bo nie ma tam karty graficznej.

## Czy gra działa

- **`npm run controls`** (`controls.mjs`): klawiatura, mysz, dotyk i wszystkie ekrany, krok po kroku
- **`mysz.mjs`:** mysz i gładzik prawdziwymi zdarzeniami, od startu do lądowania
- **`dwoje.mjs`:** dwie przeglądarki, komputer i telefon, rozgrywają konkurs w pokoju (`--widz 1`: trzecia wchodzi w trakcie i ogląda); `psoty.mjs`: zerwania, odświeżenia i złe kody; `rekordy.mjs`: rekord z jednej przeglądarki w tabeli drugiej
- **`naraz.mjs`:** wszyscy skaczą naraz: komputer, telefon i sztuczni gracze na prawdziwym serwerze (`--seats 8`, `--widz 1`, `--rewanz 1`)
- **`zerwania.mjs`:** tryb samolotowy w locie, zamknięta karta, przegapione zielone, gospodarz wychodzi (`--tryb naraz`)
- **`przewidywanie.mjs`:** o ile metrów myli się obraz rywala, którego ruchy dochodzą z opóźnieniem
- **`uczciwe.mjs`:** ten sam gracz przy 60, 23 i 7 klatkach, z pauzą i czekaniem, ma mieć ten sam skok
- **`palec.mjs`:** jak znacznik idzie za palcem i czy palec nie ma łatwiej niż klawiatura
- **`tasmy.mjs`:** zestaw zapisanych skoków do porównania przeglądarek, do uruchomienia po każdej zmianie fizyki
- **`pokoj.mjs`:** sztuczni gracze przez sieć bez obrazu, `serwer.mjs` stawia do tego lokalny serwer (program `wrangler` bierze z npx albo ze zmiennej `WRANGLER`)
- **`npm run cup`** (`cup.mjs`): cały konkurs albo puchar z samej klawiatury
- **`npm run risk`** (`risk.mjs`): jak często upadają różne typy graczy
- **`npm run wild`** (`wild.mjs`): losowe chore wiatry, czy każdy skok się kończy
- **`npm run balance`** (`tests/balance-report.js`): prędkości, długości i czasy lotu na każdej skoczni
- **`przeliczniki.mjs`:** punkty za wiatr i belkę, do uruchomienia po każdej zmianie fizyki lotu

## Płynność

- **`npm run budget`** (`budget.mjs`): wywołania rysowania i trójkąty w każdej fazie skoku
- **`miejsce-koszt.mjs`:** to samo w skrócie dla wszystkich skoczni
- **`koszt.mjs`:** ile procent klatki zabiera każda część obrazu; `--obok <folder innej wersji>` porównuje dwie wersje gry na tej samej klatce
- **`duch-koszt.mjs`:** klatka z duchem i bez niego, faza po fazie (`--telefon 1`). Pada, gdy ducha nie widać albo budżet jest przekroczony
- **`samouczek.mjs`:** trzy skoki samouczka na zrzutach (`--telefon 1`, `--input mouse`, `--off 0.03` psuje wybicie)
- **`podglady.mjs`:** zdjęcia skoczni do menu. Puść od nowa po każdej zmianie wyglądu skoczni
- **`miniatury.mjs`:** małe zdjęcia do paska skoczni w menu. Też puść od nowa po zmianie wyglądu
- **`podglad-czas.mjs`:** ile po kliknięciu widać zdjęcie, a ile prawdziwą skocznię
- **`telefon.mjs`:** ten sam kadr na telefonie na kolejnych poziomach jakości, piksele i czas
- **`waga.mjs`:** ile megabajtów pobiera się do menu, co jest największe i czy pełne tekstury nie wchodzą w trakcie skoku
- **`ladowanie.mjs`:** ekran wczytywania na wolnym łączu, co pisze i gdzie stoi (`--zmiana yukimine` także zmiana skoczni)
- **`nowe.mjs`:** czy w trakcie skoku karta musi złożyć nowy program (przycięcie)
- **`uderzenie.mjs`:** klatka po klatce wokół upadku; `upadek.mjs`: arkusz całego upadku z kamery gracza
- **`zmiana.mjs`:** ile trwa zmiana skoczni w menu

## Jak gra wygląda

- **`npm run shots`** (`shots.mjs`): kadry gry w sztucznym czasie
- **`readme.mjs`:** zrzuty do README w jakości Ultra, prosto do `docs/zrzuty/` (`--co menu,pokoj` tylko wybrane). Puść od nowa po zmianie wyglądu; `pokoj` potrzebuje najpierw `npm run build`
- **`ekrany.mjs`:** wszystkie ekrany interfejsu, komputer i telefon
- **`kamery.mjs`:** wszystkie kamery przez jeden skok i co zasłania skoczka
- **`miejsce.mjs`:** okolica skoczni z kamer gracza
- **`oko.mjs`:** dowolne ujęcie skoczni
- **`maskotka.mjs`:** maskotka Serowiny po skoku, klatka po klatce (`--co uscisk|piatka|oblewa|poslizg|martwi|gejzer`, `--tasma 1` składa jeden obraz)
- **`npm run ruch`** (`ruch.mjs`), **`film.mjs`:** ruch skoczka jako klatki albo film
- **`zblizenie.mjs`, `blisko.mjs`:** skoczek z bliska, z materiałami z gry albo sam kształt
- **`przymiarka.mjs`:** wszystkie kaski, gogle i kombinezony (`--co stroje`)
- **`figury.mjs`:** figury arcade
- **`cieszynki.mjs`:** reakcje skoczka po skoku
- **`slad.mjs`:** ślad w śniegu po upadku
- **`migotanie.mjs`, `przeskoki.mjs`:** co miga, znika albo przeskakuje w jadącej kamerze
- **`npm run model`** (`model.mjs`), **`npm run podglad`** (`podglad.mjs`): sam model skoczka

## Jak gra brzmi

- **`sluch.mjs`:** dźwięk skoku, konkursu i powrotu do menu do pliku WAV

## Budowanie

- **`npm run plik`** (`jeden-plik.mjs`): cała gra w jednym pliku `out/halny.html`

## Robienie zasobów

- **Skoczek:** `blender/skoczek.py`, a po nim zawsze `lod-skoczek.mjs` i `paczka.mjs`. Po zmianie póz w grze najpierw `pozy.mjs` ([kolejność](../docs/PULAPKI.md))
- **Kibice i świerki:** `blender/kibic.py`, `blender/swierk.py` i ich `_atlas.py`
- **Mniejsze atlasy na start:** `male.py`, po każdej zmianie świerków albo kibiców
- **Śnieg, lód, tekstury:** `snieg.py`, `lod.py`, `tekstury.py`
- **Logotypy zmyślonych sponsorów:** `marki.py`, a trzy z 28.12.2026 `loga.py`
- **Hasła na bandy sponsorów:** `hasla.py`
- **Dźwięki:** `dzwiek.py` (skok), `dzwiek_miejsca.py` (trybuny i skocznie), `dzwiek_ser.py` (chlust i gejzer)

## Części wspólne

`page.mjs` otwiera grę w przeglądarce bez ekranu, `clock.js` daje sztuczny czas, `bot.js` gra prawdziwymi klawiszami, `players.mjs` to typy graczy do testów, `gracze.mjs` i `pokoj-proba.mjs` to sztuczni gracze i pokój bez sieci.
