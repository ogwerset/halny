# Od czego zacząć następnym razem

Etap 2 trybu online (pokój na żywo, rekordy wszystkich graczy), 13 poprawek i mysz jak w DSJ są na `main`, tylko tabela rekordów jest wyłączona, bo baza w Cloudflare jeszcze nie stoi: [raport 37](raporty/37.md). Doszła też Hala Serowina z maskotką, płynnym serem i gejzerem: [raport 38](raporty/38.md) i [39](raporty/39.md). Kolejność dalej jest w [planie](PLAN-ONLINE.md), w sekcji 12, a języki idą na końcu, przed publicznym startem.

## 0. Włączenie rekordów, w tej kolejności

1. **Baza rekordów, klika Adam:** Cloudflare, D1 SQL Database, Create Database, nazwa `halny-rekordy`, Data location: Specify jurisdiction, European Union. Obszaru nie da się potem zmienić, a z GitHuba baza sama nie powstanie, bo tamten token nie ma do niej prawa. Tak samo druga, testowa: `halny-rekordy-proba`.
2. **Numer bazy** (`database_id`) wpisać do `wrangler.jsonc` i odkomentować linię `d1_databases`. Z pustym numerem całe wydanie padnie, a na stronie zostanie stara wersja. Dopiero wtedy działają też `tools/rekordy.mjs` i koniec `tools/dwoje.mjs`.
3. **Wydanie na `main`** i sprawdzenie, że tabela w menu pisze „Nikt” zamiast „ruszy wkrótce”.
4. **Po wydaniu:** `https://halny.smakuwa.com/api/stan` ma oddać `"przez": null`. Każda inna wartość znaczy, że ruch idzie przez smakuwa-proxy. Propozycja dla Adama: osobna trasa `halny.smakuwa.com/*` bez programu (Worker: None). Tras smakuwy nie ruszamy sami.
5. **Próba:** Mac i iPhone w jednym pokoju kończą konkurs, rekord z jednego widać na drugim.

## 1. Prompt na następną rozmowę: próg, wiatr na dole i pokój odporny na życie

```text
Halny: próg i wiatr na dole, a potem etap 3 online (repo ogwerset/halny). Najpierw sprawdź, czy etap 2 jest na main i czy https://halny.smakuwa.com/api/stan odpowiada. Jeśli nie, dokończ kroki z sekcji 0 w docs/NASTEPNA-ROZMOWA.md. Potem przeczytaj docs/PLAN-ONLINE.md (sekcje 2-5, 12), docs/raporty/37.md, docs/INTERFEJSY.md (Online, Mysz i gładzik), docs/PULAPKI.md i zasady na końcu docs/NASTEPNA-ROZMOWA.md.

Zacznij od moich uwag po graniu w pokoju i myszą, jeśli je tu dopisałem.

A. FIZYKA, NAJPIERW, zanim ludzie zaczną bić rekordy.
- Zepsuty próg, czyli wybicie za wcześnie albo za późno, ma mocniej skracać skok, tak jak w prawdziwych zawodach. Najpierw znajdź w źródłach, ile naprawdę kosztuje błąd, i pokaż mi liczby przed zmianą i po.
- Podmuchy na dole, w końcówce lotu nad zeskokiem, mają dawać więcej metrów.
- Stan przed zmianą, z komputerowym graczem i w ciszy, jest w docs/raporty/37.md: spóźnienie o 50 ms prawie nic nie kosztuje, a pośpiech o 50 ms już dużo.
- Bezbłędny skok bez wiatru ma lądować tam, gdzie dziś. Nowe kary i nagrody mają być takie same dla klawiatury, myszy, palca i komputera.
- Po zmianie: PHYSICS w górę, node tools/tasmy.mjs, node tools/przeliczniki.mjs, raport balansu i ryzyka. Tabela rekordów zaczyna się wtedy od zera.

B. ETAP 3: POKÓJ ODPORNY NA ŻYCIE.

Już jest: powrót po zerwaniu i po odświeżeniu strony, dosyłanie ruchów, przejęcie roli gospodarza, sprawdzanie zegara skoku, następny konkurs w tym samym pokoju. Zbuduj resztę: zasady zerwań z sekcji 4 do końca (30 s na dosłanie ruchów, dwa zielone światła), ducha prowadzącego albo wybranej osoby we własnej kolejce, trzy reakcje bez czatu, „Skaczesz następny” z dźwiękiem, niegasnący ekran telefonu.

Napisz testy na każdy przypadek zerwania, także z opóźnioną i gubiącą siecią. Nowe napisy tylko w src/online/teksty.js. Na main wrzucasz po moim ok.

Odbiór: tabela „przed i po” dla progu i wiatru na dole, a do tego punkty z etapu 3 w planie, na dwóch przeglądarkach naraz, w tym jednej w rozmiarze telefonu w pionie. Przygotuj mi krótką listę, co mam zrobić na telefonie, żeby to sprawdzić.
```

## Czeka na Adama

- **Kroki z sekcji 0:** baza rekordów.
- **Mysz i gładzik:** czy czułość pasuje i czy sam lewy na progu nie przeszkadza.
- **iPhone:** `https://halny.smakuwa.com/?test=1&liczby=1` ma pokazać „ZGADZA SIĘ”. Do tego palec w locie i film z powtórki w Safari.
- **Odsłuch dźwięku,** na słuchawkach: cisza w menu, potem po jednym skoku na Kruczej Grani, Zajęczej Górce, Yukimine i Lodospadzie, konkurs do końca i jeden upadek. Czy „ziii” na Velikiej Sency brzmi jak ludzie.
- **Pomiar płynności** na iPhonie i na Macu ([jak](POMIAR.md)). Jeśli telefon ma mniej niż 30 FPS, etap 4 (płynność) idzie przed etapem 3.

## Zasady przy budowie, na kolejne rozmowy

- Porównuj z prawdziwym zdjęciem albo nagraniem, zanim coś pokażesz, i sam mów, co odstaje. Po dwóch rundach poprawek bez efektu zostaw to i napisz wprost, czego nie da się tak osiągnąć.
- Patrz na grę tak jak gracz: jego kamera, komputer i telefon w pionie. Zielone testy to za mało.
- Realizm to tekstury, ruch, detale i ujęcia, a nie kolejne postacie.
- Z Deluxe Ski Jump nic nie przenosimy. Zasoby tylko własne albo na wolnej licencji. Bez prawdziwych marek. Zawodnicy mają prawdziwe flagi krajów i nazwiska podobne do prawdziwych (decyzja Adama z 25.12.2026).
- Testów nie wyłączaj ani nie rozluźniaj. Budżet obrazu jest w [ROADMAP.md](ROADMAP.md#zostaje-bez-zmian).
- Bez zakupów, pobierania modeli i PR, dopóki Adam nie poprosi. Na `main` dopiero po jego ok, bo `main` sam się wydaje. Hosting tylko pod halny.smakuwa.com, na darmowym planie.
- Rzeczy już sprawdzone, których nie warto odkrywać drugi raz: [PULAPKI.md](PULAPKI.md).
