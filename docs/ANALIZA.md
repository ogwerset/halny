# Oględziny instalatora DSJ4 (v1.13.2)

Zakres: tylko odczyt nagłówków i spisu plików instalatora. Program nie był uruchamiany, zawartość nie była wypakowana, a kod nie był dekompilowany. Nie wiemy więc z pliku nic o wewnętrznej fizyce, silniku ani kamerach.

## Fakty

- Plik ma 26,6 MB. To 32-bitowy program Windows (PE32, x86) z blokiem podpisu cyfrowego (sam podpis nie był weryfikowany).
- Jest to instalator Inno Setup 5.5.7. Właściwa gra siedzi w skompresowanej części za nagłówkiem.
- Po instalacji jest jeden główny plik wykonywalny i osobny katalog danych.
- Dane są rozdzielone na skocznie, stroje i języki. Interfejs ma sześć języków.
- Do każdej z 23 skoczni w spisie należy para plików: definicja i plik towarzyszący. Rola tego drugiego nie została ustalona.
- Stroje to opisy XML i obrazy PNG.

## Wnioski dla Halnego

| Obserwacja | Decyzja u nas |
|---|---|
| Treść oddzielona od programu | Skocznie, palety i wiatr są danymi, nie kodem |
| Skocznia jako osobny, wymienny obiekt | Jeden wpis w `hills.js` tworzy profil, scenę i zawody |
| Gra natywna tylko dla Windows | Przeglądarka, bez instalacji, jeden plik HTML |
