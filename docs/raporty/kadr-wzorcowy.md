# Kadr wzorcowy: Krucza Grań wieczorem

Trzy ujęcia prawdziwej sceny gry, po lewej przed, po prawej po. **Przyjęte przez Adama 23.12.2026.** Do wymiany został skoczek. Zdjęć z transmisji, z którymi były porównywane, nie ma w repo ([źródła](../ZRODLA.md)).

![Przed i po](kadr-wzorcowy.jpg)

W grze: `?kadr=1` rozbieg, `?kadr=2` zza skoczka, `?kadr=3` kamera TV.

## Zrobione

- **Światło:** jedno źródło dla całej sceny, maszty (`world/night/masts.js`). Z niego biorą jasność śnieg, drzewa, ludzie i skoczek. Każda kamera ma własną przysłonę, jak w transmisji.
- **Obraz z kamery (`post.js`):** poświata lamp, mgła, rozmycie ruchu, krzywa, ziarno.
- **Śnieg:** skany Poly Haven, prążki ratraka wzdłuż spadku stoku (tak jest na zdjęciach, KIERUNEK mówił odwrotnie), tory w lodzie, linie K i HS, gałązki, bandy ze zmyślonymi napisami.
- **Las:** skany świerków zamienione w obrazy z ośmiu stron, zamiast stożków.
- **Skoczek:** nowy model skacze w grze, stary z kapsuł usunięty. Pozy, narty i nogi liczone są z fizyki skoku, ze środkiem ciężkości nad stopami. `tests/jumper.test.js` sprawdza każdą klatkę kilku skoków.
- **Reflektor w chorym wietrze:** leci nad skoczkiem, gdy wyrzuci go ponad maszty. Bez niego było czarno.

## Jasność w porównaniu ze zdjęciem (0-255)

| Miejsce | Gra | Zdjęcie |
|---|---|---|
| Tor rozbiegu | 209-214 | 197-214 |
| Beton rozbiegu | 124 | 118 |
| Zeskok z bliska | 219 | 222 |
| Zeskok, środek | 205 | 177 |
| Zeskok z boku | 145 | 100-184 |
| Las zza skoczka | 40 | 12-31 |

## Budżet na high

Belka 93-94 wywołania rysowania, lot 73-74, do 242 tys. trójkątów z cieniami, JS do 1,3 ms. Limit to 200 i 1,5 mln. **Płynność na prawdziwej karcie graficznej niezmierzona**, wymaga `?pomiar=1` na Macu.

## Co odstaje

- **Skoczek:** z bliska widać model gry. Brakuje twarzy, skóry i materiału z prawdziwymi fałdami.
- **Zeskok zza skoczka:** w połowie jaśniejszy niż na zdjęciu, a sam śnieg gładszy.
- **Las:** z bliska płaski, bo to obrazy.
- **Kamera zza skoczka:** dalej niż dron z referencji. Zoom przybliża.
- **Pozostałe siedem skoczni:** bez zmian, dalej low-poly.
