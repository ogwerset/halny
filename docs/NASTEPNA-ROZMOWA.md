# Od czego zacząć następnym razem

Wersja 1.0 jest odebrana, a [plan trybu online](PLAN-ONLINE.md) przyjęty 26.12.2026. Następna rozmowa buduje etap 1: dwa tryby na starcie i telefon. Prompty kolejnych etapów są w planie, w sekcji 12.

```text
Halny online, etap 1: dwa tryby na starcie i telefon (repo ogwerset/halny).

Jeśli na main nie ma docs/PLAN-ONLINE.md, zacznij od: git fetch origin ogserwer/upbeat-sagan-33wq7h && git merge FETCH_HEAD na swojej gałęzi. Potem przeczytaj docs/PLAN-ONLINE.md (całość, zwłaszcza sekcje 4, 5, 10 i 12) i docs/PULAPKI.md.

A. Telefon, najpierw to:
1. Dziwne paski na pasku pozycji w locie. Przyczyna: .cel::before z src/game/ui/tv.css (linia 33, znaczek celu w tabeli) łapie też zielone pole wskaźnika .gauge .cel z hud.css i dokłada jasnozielony prostokąt w białej ramce. Rozdziel klasy i sprawdź, czy .gora, .dol i inne wspólne nazwy nie przeciekają tak samo. Potem obejrzyj cały pasek na telefonie, w prostym i trudnym sterowaniu, i usuń wszystko, co wygląda jak śmieć.
2. Pasek ma działać sprawniej. Dziś palec podaje siłę mięśni prosto do fizyki (grab() w src/core/hands.js), więc znacznik rusza po około 0,25 s i nie staje tam, gdzie palec, a nieruchomy palec kończy się upadkiem po około 1 s. Zrób tak, żeby palec ustawiał miejsce na pasku, a znacznik szedł za nim. Liczenie w src/core, bo serwer musi je znać. Fizyki lotu, klawiatury i myszy nie zmieniaj. Pokaż pomiar przed i po oraz to, czy palec nie dostał przewagi nad klawiaturą. Znacznik przesuwaj bez przeliczania układu strony.
3. Pasek ma też ładniej wyglądać, na telefonie i na komputerze. Ma cieszyć oko i być czytelny kątem oka w trakcie lotu, ale bez komplikowania: te same informacje (pozycja, dobre pole, granice), żadnych nowych liczb ani wskaźników. Grafika transmisji jak zegary. Pokaż mi 2-3 wersje na zrzutach z lotu, razem z wersjami menu z punktu 5, i poczekaj na mój wybór.
4. Wybór kamery na telefonie. W trakcie skoku są tylko + i −, a kamerę zmienia wyłącznie klawisz C i 1-6. Dodaj przycisk „Kamera” obok nich: stuknięcie to następna z sześciu, wybór się zapisuje.

B. Nowe menu:
5. Gra otwiera się na wyborze dwóch osobnych trybów: „Jeden gracz” i „Multiplayer”. Jeden gracz ma wszystko, co dziś. Multiplayer do etapu 2 ma dopisek „wkrótce”. Najpierw pokaż mi 2-3 wersje na zrzutach z komputera i telefonu w pionie i poczekaj na mój wybór. Grafika transmisji jak w reszcie gry. Żadnego przycisku „Wyzwij”.

C. Fundament pod multiplayer, niewidoczny dla gracza:
6. src/core/tape.js: zapis ruchów skoku (ster, akcje z numerem kroku, ziarno wiatru, belka, sterowanie, urządzenie, numer fizyki) i odtworzenie, które daje ten sam wynik.
7. Uczciwe warunki jako osobny tryb skoku, na razie bez wejścia z menu: zegar wiatru rusza przy odbiciu od belki, asysta 0,12, zwykła fizyka, bez pauzy w locie i bez zwalniania poniżej 10 FPS, wejście liczone z czasu zdarzenia, a nie z klatki.
8. Sprawdzenie w trybie testowym, czy mój iPhone, Safari, Firefox i Node liczą to samo.

Skoki na klawiaturze i myszy mają działać dokładnie jak dotąd. Zgadzam się na hosting pod halny.smakuwa.com w moim Cloudflare, ukryty przed wyszukiwarkami, na darmowym planie: przeprowadź mnie przez kliknięcia. Nic nie kupuj. Jeśli wszystkiego będzie za dużo na jedną rozmowę, kolejność jest A, B, C.

Odbiór: punkty z etapu 1 w planie. Sprawdź je sam na komputerze i na telefonie w pionie, zanim mi pokażesz.
```

## Czeka na Adama

- **Odsłuch dźwięku,** na słuchawkach: cisza w menu, potem po jednym skoku na Kruczej Grani, Zajęczej Górce, Yukimine i Lodospadzie, konkurs do końca i jeden upadek. Czy „ziii” na Velikiej Sency brzmi jak ludzie.
- **Pomiar płynności** na iPhonie i na Macu ([jak](POMIAR.md)), najlepiej przed etapem 1. Jeśli telefon ma mniej niż 30 FPS, etap 4 (płynność) idzie przed etapem 2.

## Zasady przy budowie, na kolejne rozmowy

- Porównuj z prawdziwym zdjęciem albo nagraniem, zanim coś pokażesz, i sam mów, co odstaje. Po dwóch rundach poprawek bez efektu zostaw to i napisz wprost, czego nie da się tak osiągnąć.
- Patrz na grę tak jak gracz: jego kamera, komputer i telefon w pionie. Zielone testy to za mało.
- Realizm to tekstury, ruch, detale i ujęcia, a nie kolejne postacie.
- Z Deluxe Ski Jump nic nie przenosimy. Zasoby tylko własne albo na wolnej licencji. Bez prawdziwych marek. Zawodnicy mają prawdziwe flagi krajów i nazwiska podobne do prawdziwych (decyzja Adama z 25.12.2026).
- Testów nie wyłączaj ani nie rozluźniaj. Budżet obrazu jest w [ROADMAP.md](ROADMAP.md#zostaje-bez-zmian).
- Bez zakupów, pobierania modeli, PR i wrzucania na hosting, dopóki Adam nie poprosi.
- Rzeczy już sprawdzone, których nie warto odkrywać drugi raz: [PULAPKI.md](PULAPKI.md).
