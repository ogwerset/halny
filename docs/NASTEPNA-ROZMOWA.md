# Prompt na kolejną rozmowę

Uzupełnij rozdział MOJA OCENA i wklej całość jako pierwszą wiadomość w nowej rozmowie przy tym repo.

```text
Pracujemy dalej nad Halnym, moją przeglądarkową grą o skokach narciarskich (repo ogwerset/halny, Three.js i Vite).

START
- Aktualna praca jest na gałęzi ogserwer/beautiful-tesla-oowhd8. Jeśli na main nie ma pliku docs/raporty/21.md, zacznij od tej gałęzi, bo main to stara wersja gry.
- Przeczytaj w całości: docs/STAN.md, docs/ROADMAP.md (część „Gdzie jesteśmy”, „Następny krok” i „Decyzje”), docs/KIERUNEK.md, docs/INTERFEJSY.md, docs/ZRODLA.md, docs/raporty/12.md, docs/raporty/21.md oraz zadania 14 i 19.
- Odpal grę i zrób kadry startowe, żebyśmy mieli „przed”.

MOJA OCENA
- Skórka interfejsu: [A albo B]
- Zegary: [uwagi albo „przyjęte”]
- Skoczek: [uwagi albo „przyjęty”]
- Pomiar płynności z Maca (?pomiar=1): [wynik]

KOLEJNOŚĆ
1. Zostaw wybraną skórkę interfejsu, drugą i przełącznik ?ui= usuń. Wprowadź uwagi do zegarów i skoczka.
2. Jeśli pomiar na Macu pokazał mniej niż 60 FPS, najpierw to napraw.
3. Wywrotki (zadanie 14) i ślady w śniegu, pył, oddech (zadanie 19) na Kruczej Grani. Upadek ma wyglądać boleśnie, ale bez krwi i komizmu.
4. Pokaż przed i po: pięć upadków po sześć klatek i lądowanie miękkie obok twardego. STOP i czekasz na moją ocenę.

ZASADY
- Porównuj z prawdziwym zdjęciem albo nagraniem, zanim mi coś pokażesz. Sam mów, co odstaje. Po dwóch rundach poprawek bez efektu zatrzymaj się i powiedz wprost, czego nie da się tak osiągnąć.
- Halny to osobna gra. Deluxe Ski Jump 4 jest punktem odniesienia dla gatunku i wrażeń z gry, ale nie przenosimy z niego kodu, stałych fizyki, skoczni, modeli, tekstur, dźwięków, tekstów ani wyglądu ekranów. Zasoby tylko własne albo na licencji, która na to pozwala, ze spisem w docs/ZRODLA.md. Zdjęć referencyjnych nie wrzucaj do repo. Bez prawdziwych marek.
- Nic nie kupuj i nie pobieraj modeli beze mnie. Robisz sam, bez dzielenia między agentów, dopóki się nie zgodzę.
- Mechanika jest skończona: src/core bez zmian, a testów nie wyłączaj ani nie rozluźniaj. Przed końcem: npm test, npm run build, npm run controls, npm run cup, npm run shots przed i po, npm run budget na wszystkich skoczniach.
- Budżet na high: 200 wywołań rysowania, 1,5 mln trójkątów z cieniami. Ma działać płynnie na MacBooku M1.
- Commity i push na bieżąco, raport do docs/raporty/, roadmapa aktualna. Bez PR, dopóki nie poproszę.
- Na koniec daj mi out/halny.html (npm run plik) i zaktualizuj grę pod tym samym linkiem: https://claude.ai/artifact/DqVQHFL8YmcGzfW7zc7ckf

PRZY OKAZJI
- Dokładne przeliczniki za wiatr jak w FIS to zadanie 44 na mapie. Przypomnij mi, że trzeba do nich przepisów albo arkusza wyników z konkursu.

Pisz po polsku, na „ty”, krótko i konkretnie.
```

## Dla Claude: czego nie sprawdzać drugi raz

- **Wikimedia:** API i pobieranie zdjęć z Commons odmawiają z tego środowiska (za dużo zapytań). Działają miniatury filmów z `i.ytimg.com`. Same filmy na YouTube proszą o logowanie, nie obchodź tego.
- **ambientCG:** serwer z plikami jest zablokowany przez sieć środowiska. Poly Haven działa.
- **Przepisy FIS:** `assets.fis-ski.com` jest zablokowany przez sieć środowiska.
- **MakeHuman:** paczka npm `ara3d` została zablokowana zabezpieczeniem. Nie szukaj obejścia. Jeśli baza MakeHuman miałaby wrócić, najpierw zgoda Adama.
- **Blender:** `pip install -r tools/blender/requirements.txt` w osobnym środowisku Pythona, potem `python tools/blender/skoczek.py`, ok. 10 s. Po zmianie póz w grze najpierw `node tools/pozy.mjs` i `python tools/blender/skoczek/faldy.py`, ok. 35 s.
- **Paczka Human Base Meshes:** nie trzeba jej pobierać drugi raz, ciało leży w `tools/blender/skoczek/czlowiek.npz`. Licencja CC0 sprawdzona w środku pliku.
- **Światło w fałdach:** kierunki powierzchni w kluczach kształtu muszą być policzone w zgiętej pozie (`normalne.py`). Eksport z Blendera liczy je w pozie spoczynkowej i robi czarne plamy.
- **Świerki od nowa:** pobierz skan z Poly Haven, potem `tools/blender/swierk.py` i `swierk_atlas.py`. Tekstury śniegu i skoczni: `tools/tekstury.py`.
- **Model „3D Male Base” z biblioteki Godota:** odpada, to prosta siatka low-poly. Szczegóły w ZRODLA.md.
- **Wersja pod linkiem:** to `out/halny.html` z dopisanym `<meta name="claude:search">` po `<title>`. Strona blokuje `fetch()` i WebAssembly, dlatego `assets.js` czyta wbudowane pliki bez nich.
- **Kupny model skoczka:** licencje sklepów wymagają zwykle, żeby gracz nie mógł wyjąć modelu z gry. W przeglądarce plik trafia do gracza, więc przed zakupem trzeba pisemnej zgody sprzedawcy.
- **FPS z chmury nic nie znaczy.** Prawdziwy pomiar to `?pomiar=1` na Macu Adama.
