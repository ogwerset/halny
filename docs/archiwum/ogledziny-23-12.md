# Oględziny gry z 23.12.2026, przed zmianami

To stan wyjściowy, zostawiony do porównań. Błędy z tej listy, upadki, wysokość lotu i twarde lądowanie są już poprawione.

Gra uruchomiona na kopii repo, w chmurze, bez karty graficznej. Grał bot przez prawdziwe zdarzenia klawiatury i myszy, nie człowiek. Poprawki są rozpisane w [ROADMAP.md](mapa-do-1.0.md).

## Sprawdzone

- **Testy i build:** 37 z 37, jeden plik 607 kB.
- **Puchar:** pięć konkursów z drugą serią, z samej klawiatury, bez błędów w konsoli.
- **K1000:** pełny lot z klawiatury (1087,5 m) i myszą (1081 m), po 39,6 s.

## Znalezione błędy

- **Złe miejsce po 1. serii:** w 39 z 40 prób tabela pokazuje 12. miejsce bez względu na wynik. Rywale skaczą drugą serię, zanim tabela się wyświetli (`finish()` w `main.js`). **Naprawione w zadaniu 01.**
- **Wyciek:** każda zmiana skoczni zostawia ok. 2 tekstury w pamięci karty. **Naprawione w zadaniu 01.**
- **Odległość za końcem skoczni:** licznik staje na 287 m na K122 i 1537 m na K1000. Przy normalnym wietrze tego nie widać.

## Upadki

Przy domyślnej asyście 0,35 na K65 i K122:

- **Brak wybicia i puszczone stery:** bezpieczne lądowanie w 100% prób na K65 i K122.
- **Dobre wybicie i puszczone stery na K122:** telemark wciśnięty 0,6 s przed ziemią to za twarde lądowanie w 56% prób, wciśnięty 0,25 s przed ziemią jest bezpieczny w 98%.
- **Lądowanie wciśnięte 0,16 s przed ziemią:** udane w 97–98%.
- **Reakcja spóźniona o 0,35 s:** ani jednego upadku.
- **Trzymanie klawisza do końca:** upadek zawsze.
- **Rywale na K122:** upadają w 5,8% skoków.

## Fizyka a prawdziwe skoki

- **Prędkość na progu:** zgodna (91 km/h na K122, 106 km/h na K200).
- **Wysokość lotu:** za duża, 7,9 m nad zeskokiem na K122.
- **Lądowanie:** za twarde, odpowiednik upadku z ok. 2 m.

Porównania i ich pewność opisuje [ZRODLA.md](../ZRODLA.md).

## Koszt obrazu

Po sklejeniu tablic, linii i masztów wszystkie osiem skoczni ma do 97 wywołań na belce i do 380 tys. trójkątów. Poniżej stan sprzed zmian:

- **W skoku:** ok. 95 wywołań rysowania, 67–199 tys. trójkątów.
- **W menu:** 147–272 wywołania.
- **FPS:** niezmierzony, bo wymaga prawdziwej karty graficznej.
