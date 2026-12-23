# Prompt na kolejną rozmowę

Dopisz wynik pomiaru, jeśli go masz, i wklej całość jako pierwszą wiadomość w nowej rozmowie przy tym repo.

```text
Pracujemy dalej nad Halnym, moją przeglądarkową grą o skokach narciarskich (repo ogwerset/halny, Three.js i Vite).

START
- Aktualna wersja gry jest na main.
- Przeczytaj w całości: docs/STAN.md, docs/ROADMAP.md (część „Gdzie jesteśmy”, „Następny krok” i „Decyzje”), docs/KIERUNEK.md, docs/INTERFEJSY.md, docs/ZRODLA.md, docs/raporty/12.md, docs/raporty/21.md i zadania 27, 24, 25 i 26 w docs/zadania/. Te cztery robimy teraz, w tej kolejności.
- Odpal grę i zrób kadry startowe, żebyśmy mieli „przed”.

MOJA OCENA
1. Zawodnik ma dziwną i nienaturalną pozycję, szczególnie pośladki w najeździe i ramiona.
2. Tekstury śniegu są brzydkie, źle działają i wyglądają nierealistycznie.
3. Drzewa zasłaniają widok w niektórych kamerach.
4. Drzewa dziwnie się glitchują podczas najazdu.
5. Menu i belki z wynikami wyglądają zbyt AI-slopowo.
6. Strzałka wiatru w niektórych widokach się glitchuje.
7. Belka startowa do poprawy.
8. Menu ma zjebane selektory.
9. Zawodnik jest za mało pochylony na nartach i za mało się zmienia jego pozycja względem nart w locie. Fizyka wiatru i skoków ma być realistyczna, jak jest normalny wiatr.
10. Jak jest wiatr chory, to ma być odklejka i więcej różnych animacji.
11. Gra się zamula, nie działa tak płynnie, jak powinna.
- Pomiar płynności z Maca (?pomiar=1): [wynik]

KOLEJNOŚĆ
1. Płynność (zadanie 27).
2. Zadanie 24, zaczynając od tego, co ma już znalezioną przyczynę: selektory, strzałka, drzewa przed kamerą, drzewa w najeździe. Potem pozycja w najeździe, śnieg razem z cieniem w paski i belka startowa, porównane ze zdjęciami z zawodów.
3. Menu i belki z wynikami: 2-3 naprawdę różne plansze oparte na konkretnych wzorach. STOP, wybieram i mówię, czy reszta z punktów 1-2 jest ok.
4. Lot jak w pomiarach (zadanie 25).
5. Chory wiatr (zadanie 26): najpierw lista zachowań do wyboru, potem animacje.
6. Pokaż przed i po, w ruchu, a nie tylko na zrzutach. STOP i czekasz na moją ocenę. Wywrotki (14) i ślady w śniegu (19) dopiero, gdy to przyjmę.

ZASADY
- Porównuj z prawdziwym zdjęciem albo nagraniem, zanim mi coś pokażesz. Sam mów, co odstaje. Po dwóch rundach poprawek bez efektu zatrzymaj się i powiedz wprost, czego nie da się tak osiągnąć.
- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń z gry, ale nie przenosimy z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Zasoby tylko własne albo na licencji, która na to pozwala, ze spisem w docs/ZRODLA.md. Zdjęć referencyjnych nie wrzucaj do repo. Bez prawdziwych marek.
- Nic nie kupuj i nie pobieraj modeli beze mnie. Robisz sam, bez dzielenia między agentów, dopóki się nie zgodzę.
- src/core zmieniasz tylko w zadaniu 25, i tylko lot przy zwykłym wietrze. Testów nie wyłączaj ani nie rozluźniaj. Przed końcem: npm test, npm run build, npm run controls, npm run cup, npm run shots przed i po, npm run budget na wszystkich skoczniach.
- Budżet na high: 200 wywołań rysowania, 1,5 mln trójkątów z cieniami. Ma działać płynnie na MacBooku M1.
- Commity i push na bieżąco, raport do docs/raporty/, roadmapa aktualna. Bez PR, dopóki nie poproszę.
- Na koniec daj mi out/halny.html (npm run plik) i zaktualizuj grę pod tym samym linkiem: https://claude.ai/artifact/DqVQHFL8YmcGzfW7zc7ckf

PRZY OKAZJI
- Przeliczniki za wiatr jak w FIS to zadanie 44. Przepisy i arkusze są już przeczytane i opisane, niczego ode mnie nie trzeba. Teraz tego nie rób.

Pisz po polsku, na „ty”, krótko i konkretnie.
```

## Dla Claude: czego nie sprawdzać drugi raz

- **Wikimedia:** API i pobieranie zdjęć z Commons odmawiają z tego środowiska (za dużo zapytań). Działają miniatury filmów z `i.ytimg.com`. Same filmy na YouTube proszą o logowanie, nie obchodź tego.
- **ambientCG:** serwer z plikami jest zablokowany przez sieć środowiska. Poly Haven działa.
- **Przepisy FIS:** `assets.fis-ski.com` i załączniki z `www.fis-ski.com/DB/v2/download/` działają z tego środowiska. `medias4.fis-ski.com` i starsze adresy `www.fis-ski.com/DB/pdf/` oddawały błąd 502.
- **Publikacje o skokach:** `pmc.ncbi.nlm.nih.gov` i `congress.cimne.com` działają. `cds.cern.ch` oddaje stronę sprawdzającą przeglądarkę zamiast pliku, nie obchodź tego. Najważniejsze liczby są już w ZRODLA.md.
- **MakeHuman:** paczka npm `ara3d` została zablokowana zabezpieczeniem. Nie szukaj obejścia. Jeśli baza MakeHuman miałaby wrócić, najpierw zgoda Adama.
- **Blender:** `pip install -r tools/blender/requirements.txt` w osobnym środowisku Pythona, potem `python tools/blender/skoczek.py`, ok. 10 s. Po zmianie póz w grze najpierw `node tools/pozy.mjs` i `python tools/blender/skoczek/faldy.py`, ok. 35 s.
- **Paczka Human Base Meshes:** nie trzeba jej pobierać drugi raz, ciało leży w `tools/blender/skoczek/czlowiek.npz`. Licencja CC0 sprawdzona w środku pliku.
- **Światło w fałdach:** kierunki powierzchni w kluczach kształtu muszą być policzone w zgiętej pozie (`normalne.py`). Eksport z Blendera liczy je w pozie spoczynkowej i robi czarne plamy.
- **Świerki od nowa:** pobierz skan z Poly Haven, potem `tools/blender/swierk.py` i `swierk_atlas.py`. Tekstury śniegu i skoczni: `tools/tekstury.py`.
- **Model „3D Male Base” z biblioteki Godota:** odpada, to prosta siatka low-poly. Szczegóły w ZRODLA.md.
- **Wersja pod linkiem:** to `out/halny.html` z dopisanym `<meta name="claude:search">` po `<title>`. Strona blokuje `fetch()` i WebAssembly, dlatego `assets.js` czyta wbudowane pliki bez nich.
- **Kupny model skoczka:** licencje sklepów wymagają zwykle, żeby gracz nie mógł wyjąć modelu z gry. W przeglądarce plik trafia do gracza, więc przed zakupem trzeba pisemnej zgody sprzedawcy.
- **FPS z chmury nic nie znaczy.** Prawdziwy pomiar to `?pomiar=1` na Macu Adama.
