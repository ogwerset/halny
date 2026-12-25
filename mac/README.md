# Halny na Maca

Aplikacja w Swifcie: jedno okno na pełnym ekranie, a w nim ta sama gra rysowana przez WebKit na Metalu. Ma jakość **Ultra**, własną ikonę, własny zapis i nie potrzebuje internetu.

## Budowanie

Potrzebne: macOS 13 lub nowszy, Xcode 15 lub nowszy, [Node](https://nodejs.org) 22 lub nowszy.

W Xcode: otwórz `mac/Halny.xcodeproj` i wciśnij ⌘R. Pierwsze budowanie trwa dłużej, bo pobiera biblioteki gry.

Albo jednym poleceniem z katalogu repo:

```bash
mac/zbuduj.sh
```

Powstanie `mac/Halny.app`, którą możesz przeciągnąć do Aplikacji. Konto dewelopera nie jest potrzebne. Aplikacja jest podpisana tylko lokalnie, więc na cudzym Macu system ją zatrzyma.

## Co jest czym

- `Halny/Start.swift`, `Aplikacja.swift`: okno, pełny ekran, wczytanie gry. Kto wyjdzie z pełnego ekranu, następnym razem dostanie okno.
- `Halny/Pliki.swift`: podaje grze jej pliki pod adresem `halny://gra/`.
- `Halny/Zapis.swift`: rekordy i ustawienia w aplikacji, osobne od przeglądarki.
- `gra.sh`: krok budowania, który odpala `npm run build` i wkłada grę do aplikacji.

## Czego się spodziewać

- Automat jakości zaczyna od Ultra i schodzi, gdy karta nie nadąża. W Ustawieniach można Ultra wymusić.
- WebKit rysuje strony najwyżej 60 razy na sekundę, także na ekranach 120 Hz, a w trybie niskiego zużycia energii 30 razy.
