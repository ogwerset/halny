# Prompt na kolejną rozmowę

Wklej całość poniżej jako pierwszą wiadomość w nowej rozmowie przy tym repo.

```text
Pracujemy dalej nad Halnym, moją przeglądarkową grą o skokach narciarskich (repo ogwerset/halny, Three.js i Vite).

START
- Aktualna praca jest na gałęzi ogserwer/peaceful-lamport-lu4an1. Jeśli na main nie ma pliku docs/NASTEPNA-ROZMOWA.md, pobierz tę gałąź i zacznij od niej, bo main to stara wersja gry.
- Przeczytaj w całości: docs/STAN.md, docs/ROADMAP.md (część „Gdzie jesteśmy” i „Następny krok”), docs/KIERUNEK.md, docs/INTERFEJSY.md, docs/WYMAGANIA.md, docs/ZRODLA.md i docs/raporty/12.md. Potem kod w src/game/world/, themes.js, render.js i cameras.js.
- Odpal grę i zrób kadry startowe, żebyśmy mieli „przed”.

GDZIE JESTEŚMY
- Mechanika jest skończona: fizyka, upadki, chory wiatr z edytorem, giganty, konkurs i puchar, klawiatura. Nie ruszaj jej.
- Nowy skoczek ma sylwetkę zmierzoną ze zdjęć, ale jest tylko w podglądzie. W grze skacze stary, z kapsuł.
- Obraz jest wciąż bardzo daleko od realizmu. Najbardziej psuje go scena: stożkowe choinki, gładki śnieg, fioletowo-pomarańczowe kolory, brak prawdziwego światła.

CEL TEJ ROZMOWY
Jeden kadr wzorcowy z Kruczej Grani wieczorem pod masztami, który postawiony obok zdjęcia z prawdziwej transmisji nie wygląda jak zabawka. Tylko ta skocznia i trzy ujęcia: lot z boku jak z kamery TV, kamera gracza zza skoczka, rozbieg. To ma być prawdziwa scena gry, a nie osobny render.

KOLEJNOŚĆ
1. Referencje: znajdź i obejrzyj prawdziwe kadry z wieczornych konkursów, wybierz trzy najbliższe moim ujęciom. Wypisz krótko, co na nich widać: jasność śniegu, kolor cienia, ciemność lasu, mgłę, światła, fakturę zeskoku.
2. Światło, niebo, mgła i kolory. To da najwięcej, więc idzie pierwsze.
3. Śnieg ze skanów z prążkami ratraka, tory w lodzie, konstrukcja skoczni z materiałów, bandy, gałązki, linie K i HS.
4. Las i góry: prawdziwe świerki zamiast stożków, z lekkimi wersjami na dalszy plan.
5. Obecny nowy model skoczka wstaw jako tymczasowy, w statycznej pozie do kadru (dress() z src/game/jumper/graphics.js, skyLight() z render.js). Nie poleruj go.
6. Pokaż trzy ujęcia: przed, po i prawdziwe zdjęcie obok siebie. STOP i czekasz na moją ocenę.

Sprawdzone, dostępne z tego środowiska i na licencji CC0: Poly Haven (snow_01 do snow_05, snow_field_aerial, fir_tree_01, fir_sapling_medium, nieba typu winter_evening i rogland_clear_night) i ambientCG (Snow001 do Snow015). Drzewa mają po kilka milionów wielokątów, więc zrób z nich lekkie wersje.

ZASADY
- Porównuj z prawdziwym zdjęciem po każdym kroku, w tym samym ujęciu, zanim mi coś pokażesz. Sam mów, co odstaje.
- Jeśli po dwóch rundach poprawek kadr dalej wygląda sztucznie, zatrzymaj się i powiedz wprost, czego nie da się tak osiągnąć i co proponujesz.
- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń z gry, ale nie przenosimy z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Zasoby tylko własne albo na licencji, która na to pozwala, ze spisem w docs/ZRODLA.md. Zdjęć referencyjnych nie wrzucaj do repo. Bez prawdziwych marek.
- Robisz sam, bez dzielenia między agentów, dopóki się nie zgodzę.
- src/core bez zmian, a testów nie wyłączaj ani nie rozluźniaj. Przed końcem: npm test, npm run build, npm run controls, npm run shots przed i po, npm run budget.
- Budżet na high: 200 wywołań rysowania, 1,5 mln trójkątów z cieniami. Ma działać płynnie na MacBooku M1.
- Commity i push na bieżąco, raport do docs/raporty/, roadmapa aktualna. Bez PR, dopóki nie poproszę.
- Na koniec daj mi wersję, którą sam odpalę. Teksturowana gra może przestać działać po dwukliku na jeden plik, więc od razu pomyśl, jak mam ją testować.

DWIE DECYZJE DO MNIE, przy okazji, nie blokują kadru
- Skoczek: znajdź dwa lub trzy konkretne modele człowieka albo narciarza, które da się ubrać w nasz kombinezon. Podaj link, cenę i czy licencja pozwala na grę w przeglądarce, gdzie plik modelu trafia do gracza. Nic nie kupuj i nie pobieraj beze mnie.
- Zegary: przypomnij mi docs/raporty/21-plansza.jpg do akceptacji.

Pisz po polsku, na „ty”, krótko i konkretnie.
```

## Dla Claude: czego nie sprawdzać drugi raz

- **Wikimedia:** API i pobieranie zdjęć z Commons odmawiają z tego środowiska (za dużo zapytań). Działają miniatury filmów z `i.ytimg.com`. Same filmy na YouTube proszą o logowanie, nie obchodź tego.
- **Przepisy FIS:** `assets.fis-ski.com` jest zablokowany przez sieć środowiska.
- **MakeHuman:** paczka npm `ara3d` została zablokowana zabezpieczeniem. Nie szukaj obejścia. Jeśli baza MakeHuman miałaby wrócić, najpierw zgoda Adama.
- **Blender:** `pip install -r tools/blender/requirements.txt` w osobnym środowisku Pythona, potem `python tools/blender/skoczek.py`. Budowa trwa kilka sekund. Pliku GLB nie ma w repo, dopóki model nie jest zaakceptowany.
- **Kadr z nowym skoczkiem w scenie gry:** model wczytany przez `GLTFLoader`, ubrany przez `dress()`, ustawiony przez `pose()` z `tools/model-poses.js`. Tak powstał `docs/raporty/12-w-grze.jpg`.
- **FPS z chmury nic nie znaczy.** Prawdziwy pomiar to `?pomiar=1` na Macu Adama.
