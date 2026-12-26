# Od czego zacząć następnym razem

Wersja 1.0 jest odebrana, dźwięk zrobiony od nowa. Następna rozmowa to samo planowanie trybu online, bez kodu. Kodowanie zaczyna się w kolejnych, po akceptacji planu przez Adama.

```text
Planujemy tryb online Halnego, mojej przeglądarkowej gry o skokach narciarskich (repo ogwerset/halny, Three.js i Vite, wersja 1.0 na main). W TEJ ROZMOWIE NIE KODUJEMY: ma powstać plan, który zaakceptuję, a budowa ruszy w kolejnych rozmowach.

Przeczytaj docs/ROADMAP.md, docs/STAN.md i docs/WYMAGANIA.md (punkty 36-43), a potem kod, od którego zależy plan: src/core, src/game/flow.js, contest.js, input.js, store.js i quality.js.

CZEGO CHCĘ
1. Płynność na różnych urządzeniach: telefony, słabe laptopy, Mac.
2. Dobrze wyświetlane wyniki.
3. Poprawna logika, uczciwe liczenie i uczciwe pokazywanie rezultatów.
4. Możliwość włączenia ducha zawodnika, z którym się rywalizuje.
5. Samouczek i wyjaśnienie funkcji na początku.
6. Całość prosta, bez kombinowania i bez nadmiaru ekranów.
7. Dobrze zaplanowana infrastruktura i hosting.
8. Przygotowanie pod rozbudowę: reklamy na telefonie i w sieci, zakupy w grze, konta graczy.

CO MA BYĆ W PLANIE (docs/PLAN-ONLINE.md)
- Jak wygląda rywalizacja online: 2-3 warianty (np. skok dnia, pojedynek z duchem, konkurs na żywo), jeden polecany na start i dlaczego.
- Zasady uczciwości: ten sam wiatr, ta sama asysta, osobne rankingi, sprawdzanie skoków na serwerze, różne urządzenia i sterowanie, oszustwa, zerwane połączenie.
- Ekrany po kolei, od pierwszego wejścia i samouczka do wyniku, na komputerze i telefonie w pionie. Szkice, bez kodu gry.
- Infrastruktura: hosting, serwer, baza, konta, kopie, monitoring, środowisko testowe. 2-3 warianty z kosztem przy 100, 1000 i 10 000 graczy dziennie, ceny sprawdzone na dziś u źródła. Najpierw sprawdź, które usługi mam już podłączone.
- Konta: co działa bez logowania, kiedy pytamy o konto, przeniesienie obecnego zapisu, RODO i niepełnoletni.
- Zarabianie: reklamy w sieci i na telefonie, zakupy, płatności i zwroty, wymagania sklepów. Czy telefon to strona, czy aplikacja w sklepach. Co przygotować teraz, a co dopiero, gdy będą gracze.
- Ryzyka prawne, w tym nazwiska zawodników podobne do prawdziwych.
- Etapy budowy: każdy na jedną rozmowę, z odbiorem, który sam sprawdzę w grze, i gotowym promptem. Pierwszy etap ma dać coś, co da się pokazać znajomym.
- Czego świadomie nie robimy na start.

JAK PRACUJEMY
- Zacznij od najwyżej 3 pytań o decyzje, które zmieniają cały plan. Przy każdej daj swoją rekomendację. Resztę załóż i napisz, co założyłeś.
- Fakty oddzielaj od założeń. Ceny, regulaminy sklepów i sieci reklamowych sprawdzaj w źródłach, z datą i linkiem.
- Mów wprost, co w moim pomyśle nie gra, i podaj lepszą wersję.
- Nie zmieniaj kodu gry, nie zakładaj kont ani usług, nic nie kupuj i nic nie wrzucaj na hosting.
- Dokumenty zapisuj na swojej gałęzi, bez PR.

Pisz po polsku, na „ty”, krótko i konkretnie.
```

## Czeka na Adama

- **Odsłuch dźwięku,** na słuchawkach: cisza w menu, potem po jednym skoku na Kruczej Grani, Zajęczej Górce, Yukimine i Lodospadzie, konkurs do końca i jeden upadek. Czy „ziii” na Velikiej Sency brzmi jak ludzie.
- **Pomiar płynności** na iPhonie i na Macu ([jak](POMIAR.md)). Przyda się do planu, bo od niego zależy, dla jakich urządzeń robimy tryb online.

## Zasady przy budowie, na kolejne rozmowy

- Porównuj z prawdziwym zdjęciem albo nagraniem, zanim coś pokażesz, i sam mów, co odstaje. Po dwóch rundach poprawek bez efektu zostaw to i napisz wprost, czego nie da się tak osiągnąć.
- Patrz na grę tak jak gracz: jego kamera, komputer i telefon w pionie. Zielone testy to za mało.
- Realizm to tekstury, ruch, detale i ujęcia, a nie kolejne postacie.
- Z Deluxe Ski Jump nic nie przenosimy. Zasoby tylko własne albo na wolnej licencji. Bez prawdziwych marek. Zawodnicy mają prawdziwe flagi krajów i nazwiska podobne do prawdziwych (decyzja Adama z 25.12.2026).
- Testów nie wyłączaj ani nie rozluźniaj. Budżet obrazu jest w [ROADMAP.md](ROADMAP.md#zostaje-bez-zmian).
- Bez zakupów, pobierania modeli, PR i wrzucania na hosting, dopóki Adam nie poprosi.
- Rzeczy już sprawdzone, których nie warto odkrywać drugi raz: [PULAPKI.md](PULAPKI.md).
