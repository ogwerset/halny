# Zoom kamer i chory wiatr do ustania

Dwie poprawki Adama z 23.12.2026.

## Zoom

- **Sterowanie:** kółko myszy, klawisze `+` i `−`, `0` wraca do zwykłego kadru. Na telefonie dwa przyciski.
- **Zakres:** od 0,35x do 5x. Każda z sześciu kamer pamięta swój, także po ponownym uruchomieniu. Działa w skoku, przy rywalu i w powtórce.
- **Oddalenie:** kamera jadąca za skoczkiem odsuwa się, zamiast rozszerzać kąt, bo szeroki kąt krzywi obraz.
- **Czego nie ma:** szczypania dwoma palcami na telefonie. Pierwszy palec jest już sygnałem do startu albo wybicia.

## Chory wiatr

**Przed:** w pięciu z sześciu gotowych zestawów na Kruczej Grani nie dało się ustać ani jednego skoku, nawet bezbłędnie. Uderzenie odpowiadało upadkowi z 4-20 m, a nogi trzymały 2,4-3,1 m.

**Po:** udział ustanych skoków, Krucza Grań, 12 prób (`npm run wild -- --presets --n 12 --hill krucza-gran`):

| Zestaw | Telemark | Dwie nogi | Za późno | Bez steru |
|---|---|---|---|---|
| Wystrzał | 100% | 100% | 0% | 0% |
| Walec | 0% | 100% | 0% | 0% |
| Pralka | 0% | 100% | 0% | 0% |
| Winda | 100% | 100% | 0% | 0% |
| Huragan | 100% | 100% | 0% | 100% |
| Kop | 100% | 100% | 100% | 100% |

Telemark i dwie nogi to gracz z klawiaturą i reakcją 0,2 s. „Za późno” to lądowanie wciśnięte 0,16 s przed ziemią.

- **Wiatr rzuca jak dawniej:** Winda 330 m i 73 m nad zeskokiem, Wystrzał 224 m i 58 m.
- **Co się zmieniło:** mocniejszy ster, pół sekundy na ratunek po utracie równowagi, śnieg amortyzuje duże uderzenia.
- **Nowa zasada:** gdy wiatr wgniata w zeskok, telemark puszcza, trzeba lądować na dwie nogi. Gra podpowiada to tuż przed ziemią.
- **Najtrudniejsze:** Pralka na K65 i Walec na K320 dają się ustać tylko części graczy.

**Zwykłe skoki bez zmian:** 1288 skoków na ośmiu skoczniach, naturalny wiatr i zwykłe zestawy, wszystkie liczby stanu identyczne przed i po.

Testy: 84 z 84, w tym trzy nowe. `npm run controls` przechodzi, doszło siedem sprawdzeń zoomu.
