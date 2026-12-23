# Prompt na kolejną rozmowę

Wklej całość poniżej jako pierwszą wiadomość w nowej rozmowie przy tym repo.

```text
Pracujemy dalej nad Halnym, moją przeglądarkową grą o skokach narciarskich (repo ogwerset/halny, Three.js i Vite).

START
- Aktualna praca jest na gałęzi ogserwer/brave-keller-9vlm71. Jeśli na main nie ma pliku docs/raporty/kadr-wzorcowy.md, zacznij od tej gałęzi, bo main to stara wersja gry.
- Przeczytaj w całości: docs/STAN.md, docs/ROADMAP.md (część „Gdzie jesteśmy”, „Następny krok” i „Decyzje”), docs/KIERUNEK.md, docs/INTERFEJSY.md, docs/ZRODLA.md, docs/raporty/kadr-wzorcowy.md, docs/raporty/12.md oraz zadania 12 i 21. Potem kod w src/game/ui/, src/game/jumper/ i tools/blender/skoczek.py.
- Odpal grę i zrób kadry startowe, żebyśmy mieli „przed”.

GDZIE JESTEŚMY
- Mechanika jest skończona. Nie ruszaj jej.
- Nocna Krucza Grań jest przyjęta: światło, śnieg, las, kamery, ruch skoczka. Nie poleruj jej dalej.
- Najbardziej odstaje skoczek: z bliska to dalej model z gry. Interfejs jest jeszcze stary.

CEL TEJ ROZMOWY
Zegary i osobny interfejs gry oraz skoczek, który z bliska wygląda jak człowiek w kombinezonie.

KOLEJNOŚĆ
1. Zegary, czyli grafika transmisji: belka zawodnika, prędkość, wiatr, odległość, noty, miejsce, tabela. Plansza docs/raporty/21-plansza.jpg jest przyjęta, ale ma być jeszcze bardziej płaska: jednolite kolory, bez gradientów, cieni pod pismem, połysku, jasnych kresek na krawędziach i zaokrągleń. Układ i kolory z planszy. Popraw skrót klubu, który nachodzi na barwy, i dodaj miejsce na punkty za wiatr i belkę, bo gra już je liczy.
2. Interfejs gry: menu, przyciski po skoku, pauza, ustawienia, edytor wiatru, wskaźnik równowagi, podpowiedzi klawiszy, zoom i przyciski dotykowe. Ma być oddzielny od zegarów: wizualnie spójny, ale od razu widać, że to co innego. Na planszy menu i przyciski wyglądają jak zegary, więc tę część zaprojektuj od nowa. Przyślij mi jedną planszę z dwoma wariantami obok zegarów i swoją rekomendacją. Nie czekaj bezczynnie, rób w tym czasie skoczka. Do gry wstaw wariant, który wybiorę. Obie warstwy sprawdź na nocnej i dziennej skoczni oraz na telefonie w poziomie.
3. Skoczek, próba. Baza to realistyczne męskie ciało z paczki Human Base Meshes 1.4.1 od Blender Studio (CC0, link w docs/ZRODLA.md). Zgadzam się na pobranie tej paczki. Najpierw sprawdź licencję w środku. Zrób z niego szczupłego skoczka ok. 1,75 m i porównaj z obecnym modelem i z prawdziwym zdjęciem: przód, bok, lot. Jeśli nie jest wyraźnie lepszy od obecnego, zatrzymaj się i powiedz wprost, zanim zaczniesz go ubierać.
4. Skoczek, ubranie. Kombinezon z grubością, szwami i fałdami tam, gdzie pianka się zgina, dolna część twarzy i szyja jak u człowieka, kask, gogle, rękawice, buty, narty. Nazwy kości i materiałów z INTERFEJSY.md, żeby obecny ruch działał bez zmian. Kombinezon, kask, gogle i narty mają się dać podmieniać osobno.
5. Skoczek w grze: wszystkie skocznie, cały skok i upadki. Żadnych przenikających się części ani zapadniętych stawów w skrajnych pozach.
6. Pokaż przed, po i prawdziwe zdjęcie obok siebie: trzy ujęcia z kadru wzorcowego, zbliżenie skoczka na belce, ekrany z zegarami i ekrany interfejsu gry. STOP i czekasz na moją ocenę.

ZASADY
- Porównuj z prawdziwym zdjęciem po każdym kroku, w tym samym ujęciu, zanim mi coś pokażesz. Sam mów, co odstaje.
- Jeśli po dwóch rundach poprawek dalej wygląda sztucznie, zatrzymaj się i powiedz wprost, czego nie da się tak osiągnąć i co proponujesz.
- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń z gry, ale nie przenosimy z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Zasoby tylko własne albo na licencji, która na to pozwala, ze spisem w docs/ZRODLA.md. Zdjęć referencyjnych nie wrzucaj do repo. Bez prawdziwych marek.
- Poza paczką z punktu 3 nic nie kupuj, a innych modeli nie pobieraj beze mnie.
- Robisz sam, bez dzielenia między agentów, dopóki się nie zgodzę.
- src/core bez zmian, a testów nie wyłączaj ani nie rozluźniaj. Przed końcem: npm test, npm run build, npm run controls, npm run shots przed i po, npm run budget.
- Budżet na high: 200 wywołań rysowania, 1,5 mln trójkątów z cieniami. Plik skoczka do 4 MB. Ma działać płynnie na MacBooku M1.
- Commity i push na bieżąco, raport do docs/raporty/, roadmapa aktualna. Bez PR, dopóki nie poproszę.
- Na koniec daj mi out/halny.html (npm run plik) i zaktualizuj grę pod tym samym linkiem: https://claude.ai/artifact/DqVQHFL8YmcGzfW7zc7ckf

PRZY OKAZJI
- Przypomnij mi o pomiarze płynności na Macu (?pomiar=1), jeszcze go nie zrobiłem.
- Dokładne przeliczniki za wiatr jak w FIS to zadanie 44 na mapie, nie rób ich teraz. Przypomnij mi tylko, że trzeba do nich przepisów albo arkusza wyników z konkursu.

Pisz po polsku, na „ty”, krótko i konkretnie.
```

## Dla Claude: czego nie sprawdzać drugi raz

- **Wikimedia:** API i pobieranie zdjęć z Commons odmawiają z tego środowiska (za dużo zapytań). Działają miniatury filmów z `i.ytimg.com`. Same filmy na YouTube proszą o logowanie, nie obchodź tego.
- **ambientCG:** serwer z plikami jest zablokowany przez sieć środowiska. Poly Haven działa.
- **Przepisy FIS:** `assets.fis-ski.com` jest zablokowany przez sieć środowiska.
- **MakeHuman:** paczka npm `ara3d` została zablokowana zabezpieczeniem. Nie szukaj obejścia. Jeśli baza MakeHuman miałaby wrócić, najpierw zgoda Adama.
- **Blender:** `pip install -r tools/blender/requirements.txt` w osobnym środowisku Pythona, potem `python tools/blender/skoczek.py`. Budowa trwa kilka sekund.
- **Świerki od nowa:** pobierz skan z Poly Haven, potem `tools/blender/swierk.py` i `swierk_atlas.py`. Tekstury śniegu i skoczni: `tools/tekstury.py`.
- **Model „3D Male Base” z biblioteki Godota:** odpada, to prosta siatka low-poly. Szczegóły w ZRODLA.md.
- **Wersja pod linkiem:** to `out/halny.html` z dopisanym `<meta name="claude:search">` po `<title>`. Strona blokuje `fetch()` i WebAssembly, dlatego `assets.js` czyta wbudowane pliki bez nich.
- **Kupny model skoczka:** licencje sklepów wymagają zwykle, żeby gracz nie mógł wyjąć modelu z gry. W przeglądarce plik trafia do gracza, więc przed zakupem trzeba pisemnej zgody sprzedawcy.
- **FPS z chmury nic nie znaczy.** Prawdziwy pomiar to `?pomiar=1` na Macu Adama.
