# Prompt na kolejną rozmowę

Najpierw oceń [kadr wzorcowy](raporty/kadr-wzorcowy.md). Potem uzupełnij miejsca w nawiasach kwadratowych i wklej całość jako pierwszą wiadomość w nowej rozmowie przy tym repo.

```text
Pracujemy dalej nad Halnym, moją przeglądarkową grą o skokach narciarskich (repo ogwerset/halny, Three.js i Vite).

START
- Aktualna praca jest na gałęzi ogserwer/brave-keller-9vlm71. Jeśli na main nie ma pliku docs/raporty/kadr-wzorcowy.md, zacznij od tej gałęzi, bo main to stara wersja gry.
- Przeczytaj w całości: docs/STAN.md, docs/ROADMAP.md (część „Gdzie jesteśmy” i „Następny krok”), docs/KIERUNEK.md, docs/INTERFEJSY.md, docs/ZRODLA.md i docs/raporty/kadr-wzorcowy.md. Potem kod w src/game/world/night/, src/game/jumper/, post.js i cameras.js.
- Odpal grę i zrób kadry startowe (npm run shots -- --set kadr), żebyśmy mieli „przed”.

MOJA OCENA KADRU
[co jest dobrze, co dalej wygląda sztucznie, przy którym ujęciu]

DECYZJE
- Skoczek: [zostaje własny model / bierzemy ten: link]
- Zegary z docs/raporty/21-plansza.jpg: [tak / nie, bo...]

CEL TEJ ROZMOWY
[jedna rzecz: poprawki kadru po mojej ocenie / nowy skoczek / reszta Kruczej Grani do poziomu kadru]

ZASADY
- Porównuj z prawdziwym zdjęciem po każdym kroku, w tym samym ujęciu, zanim mi coś pokażesz. Sam mów, co odstaje.
- Jeśli po dwóch rundach poprawek dalej wygląda sztucznie, zatrzymaj się i powiedz wprost, czego nie da się tak osiągnąć i co proponujesz.
- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń z gry, ale nie przenosimy z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Zasoby tylko własne albo na licencji, która na to pozwala, ze spisem w docs/ZRODLA.md. Zdjęć referencyjnych nie wrzucaj do repo. Bez prawdziwych marek.
- Robisz sam, bez dzielenia między agentów, dopóki się nie zgodzę.
- src/core bez zmian, a testów nie wyłączaj ani nie rozluźniaj. Przed końcem: npm test, npm run build, npm run controls, npm run shots przed i po, npm run budget.
- Budżet na high: 200 wywołań rysowania, 1,5 mln trójkątów z cieniami. Ma działać płynnie na MacBooku M1.
- Commity i push na bieżąco, raport do docs/raporty/, roadmapa aktualna. Bez PR, dopóki nie poproszę.
- Na koniec daj mi out/halny.html (npm run plik).

Pisz po polsku, na „ty”, krótko i konkretnie.
```

## Dla Claude: czego nie sprawdzać drugi raz

- **Wikimedia:** API i pobieranie zdjęć z Commons odmawiają z tego środowiska (za dużo zapytań). Działają miniatury filmów z `i.ytimg.com`. Same filmy na YouTube proszą o logowanie, nie obchodź tego.
- **ambientCG:** serwer z plikami jest zablokowany przez sieć środowiska. Poly Haven działa.
- **Przepisy FIS:** `assets.fis-ski.com` jest zablokowany przez sieć środowiska.
- **MakeHuman:** paczka npm `ara3d` została zablokowana zabezpieczeniem. Nie szukaj obejścia. Jeśli baza MakeHuman miałaby wrócić, najpierw zgoda Adama.
- **Blender:** `pip install -r tools/blender/requirements.txt` w osobnym środowisku Pythona, potem `python tools/blender/skoczek.py`. Budowa trwa kilka sekund.
- **Świerki od nowa:** pobierz skan z Poly Haven, potem `tools/blender/swierk.py` i `swierk_atlas.py`. Tekstury śniegu i skoczni: `tools/tekstury.py`.
- **Kupny model skoczka:** licencje sklepów wymagają zwykle, żeby gracz nie mógł wyjąć modelu z gry. W przeglądarce plik trafia do gracza, więc przed zakupem trzeba pisemnej zgody sprzedawcy.
- **FPS z chmury nic nie znaczy.** Prawdziwy pomiar to `?pomiar=1` na Macu Adama.
