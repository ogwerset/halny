# Od czego zacząć następnym razem

Etap 1 trybu online i poprawki po nim (konkurs 50 zawodników, nowe menu, ustawienia, edytor wiatru) są na `main`: raporty [34](raporty/34.md) i [35](raporty/35.md). Adam testuje nowe menu w grze. Następna rozmowa zaczyna się od jego uwag, potem jest etap językowy, a po nim etap 2 (pokój na żywo), którego prompt jest w [planie](PLAN-ONLINE.md), w sekcji 12.

```text
Halny: moje uwagi po testach, potem etap językowy (repo ogwerset/halny). Przeczytaj docs/STAN.md, docs/raporty/35.md, docs/INTERFEJSY.md, docs/PULAPKI.md i zasady na końcu docs/NASTEPNA-ROZMOWA.md.

A. Moje uwagi po testach w grze:
[wklej tutaj]

Najpierw popraw to i pokaż mi zrzuty z komputera i telefonu. Układ menu „skocznia na pierwszym planie” zostaje, chyba że w uwagach piszę inaczej. Do części B i C przejdź po moim ok.

B. Języki w grze:
1. Domyślny jest angielski. Do tego polski, niemiecki, norweski (bokmål), fiński i czeski.
2. Wszystkie napisy przenieś do słowników, po jednym pliku na język, także te z src/core (nazwy skoczni i miejsc, gotowe wiatry, figury, przyczyny upadku) i te rysowane na canvasie (tablice, plastrony). Zapisy gracza trzymają id, a nie przetłumaczone nazwy. Nazwy własne skoczni zostają.
3. Selektor języka na dole ekranu startowego, w stylu reszty startu i menu (ui/start.css, ui/plakat.css). Pokaż mi 2-3 wersje na zrzutach z komputera i telefonu w pionie i poczekaj na mój wybór. Zmiana działa od razu i się zapisuje.
4. Słownictwo ma być z transmisji skoków w danym kraju (np. K-point, Anlauf, tilløp, vauhti, nájezd), a nie dosłownym tłumaczeniem z polskiego. Sprawdź je w wynikach i regulaminach, a czego nie jesteś pewien, wypisz mi.
5. Liczby, przecinek i kropka dziesiętna, liczba mnoga i <html lang> według języka.
6. Test pilnuje, że każdy język ma wszystkie klucze i że w innym języku nie został polski napis. Narzędzia i testy, które dziś szukają polskich napisów, mają szukać kluczy.

C. Dokumentacja: cała po angielsku (README, docs, raporty, archiwum), z poprawionymi linkami i nazwami plików. Rozmowa ze mną dalej po polsku.

Fizyki, klawiatury i myszy nie zmieniaj. Odbiór: punkty z etapu językowego w docs/PLAN-ONLINE.md, sekcja 12. Sprawdź każdy język na komputerze i na telefonie w pionie, zanim mi pokażesz.
```

## Czeka na Adama

- **Cloudflare:** podłączenie repozytorium, gałąź produkcyjna `main`.
- **iPhone:** `https://halny.smakuwa.com/?test=1&liczby=1` ma pokazać „ZGADZA SIĘ”.
- **Odsłuch dźwięku,** na słuchawkach: cisza w menu, potem po jednym skoku na Kruczej Grani, Zajęczej Górce, Yukimine i Lodospadzie, konkurs do końca i jeden upadek. Czy „ziii” na Velikiej Sency brzmi jak ludzie.
- **Pomiar płynności** na iPhonie i na Macu ([jak](POMIAR.md)). Jeśli telefon ma mniej niż 30 FPS, etap 4 (płynność) idzie przed etapem 2.

## Zasady przy budowie, na kolejne rozmowy

- Porównuj z prawdziwym zdjęciem albo nagraniem, zanim coś pokażesz, i sam mów, co odstaje. Po dwóch rundach poprawek bez efektu zostaw to i napisz wprost, czego nie da się tak osiągnąć.
- Patrz na grę tak jak gracz: jego kamera, komputer i telefon w pionie. Zielone testy to za mało.
- Realizm to tekstury, ruch, detale i ujęcia, a nie kolejne postacie.
- Z Deluxe Ski Jump nic nie przenosimy. Zasoby tylko własne albo na wolnej licencji. Bez prawdziwych marek. Zawodnicy mają prawdziwe flagi krajów i nazwiska podobne do prawdziwych (decyzja Adama z 25.12.2026).
- Testów nie wyłączaj ani nie rozluźniaj. Budżet obrazu jest w [ROADMAP.md](ROADMAP.md#zostaje-bez-zmian).
- Bez zakupów, pobierania modeli i PR, dopóki Adam nie poprosi. Hosting tylko pod halny.smakuwa.com, na darmowym planie.
- Rzeczy już sprawdzone, których nie warto odkrywać drugi raz: [PULAPKI.md](PULAPKI.md).
