# Tryb online Halnego

Przyjęty przez Adama 26.12.2026, ceny i zasady z tego samego dnia. Oznaczenia: **[źródło]** przeczytane w dokumentacji dostawcy, **[wyszukiwarka]** z wyników wyszukiwania, bo strony nie dało się otworzyć, **[pomiar]** policzone na kodzie gry, **[założenie]** moje, do poprawienia.

## Stan na 28.12.2026

Etapy 1-5 są na `main` i działają na [halny.smakuwa.com](https://halny.smakuwa.com). Reszta dokumentu to plan w brzmieniu z 26.12.2026, z dopisanym stanem etapów.

- **Zrobione:** etap 1 ([34](raporty/34.md)), poprawki po testach ([36](raporty/36.md)), etap 2 ([37](raporty/37.md)), etap 3 ([44](raporty/44.md)), etap 4 ([46](raporty/46.md), [47](raporty/47.md)) i etap 5 ([49](raporty/49.md)).
- **Zostaje:** 6 konta, etap językowy, 7 publiczny start, 8 Skok dnia, 9 sklep, 10 reklamy, 11 aplikacje.

**Co wyszło inaczej, niż mówi plan:**

- **Wszyscy skaczą naraz,** to domyślny tryb pokoju. Konkurs trwa 73 s bez względu na liczbę osób, a z „Gotowe” jeszcze krócej. Skakanie po kolei jest do wyboru ([51](raporty/51.md), [52](raporty/52.md)).
- **Start i spóźnienia:** gospodarz puszcza belkę, a kto przegapi start, ma 15 s na „Skacz teraz”. Naraz krótsza jest też cierpliwość: 8 s bez sieci w locie to 0 punktów za skok.
- **Rewanż** rusza sam 18 s po podium, na następnej skoczni z listy.
- **Kto wejdzie po starcie,** ogląda, a skacze w następnym konkursie ([48](raporty/48.md)).
- **Wieczór z kilku skoczni** z klasyfikacją łączną jest w kolejce na najbliższą rozmowę, chociaż sekcja 13 odkładała puchar online.
- **Mysz działa jak w DSJ,** na życzenie Adama z 26.12.2026.
- **Osobnej bazy testowej i podglądów gałęzi nie ma.** Narzędzia stawiają własną bazę lokalnie, a wydaje się tylko `main`.
- **Kopii bazy, monitoringu i alertu kosztów** jeszcze nie ma, są w etapie 7.
- **Ruch idzie przez `smakuwa-proxy`:** [NASTEPNA-ROZMOWA](NASTEPNA-ROZMOWA.md#0-rekordy-stan).

## 1. Decyzja w skrócie

- **Co budujemy:** „Multiplayer”. Na starcie gry wybierasz jeden z dwóch osobnych trybów: „Jeden gracz” albo „Multiplayer”. W multiplayerze zakładasz pokój, wysyłasz link, wchodzi 2-8 osób, skaczecie po kolei i oglądacie się na żywo. Dwie serie, wspólna tabela.
- **Od czego zaczynamy:** od nowego startu z dwoma trybami, poprawek na telefonie i własnego adresu gry. Pod spodem powstaje zapis ruchów, bez którego nie ma uczciwego multiplayera. Pokój na żywo jest zaraz potem, w etapie 2.
- **Gdzie stoi:** Cloudflare, które już masz. Do pokazania znajomym 0 USD, od publicznego startu 5 USD miesięcznie.
- **Konto:** niepotrzebne do gry. Pytamy dopiero, gdy ktoś chce zachować rekordy.
- **Pieniądze:** dopiero gdy ludzie wracają. Teraz zostawiamy tylko miejsce w budowie.

## 2. Co w pomyśle nie gra i jak to naprawiam

- **Puste pokoje.** Przy 100 graczach dziennie online jest średnio 1-2 osoby naraz, w szczycie około 6 [założenie: 20 minut na osobę]. Publiczna lista pokoi świeciłaby pustkami. **Lepiej:** wejście tylko z linku, a wolne miejsca zajmuje komputer, więc jedna osoba też gra od razu. Losowi rywale dopiero od około 1000 graczy dziennie.
- **Czekanie.** Przy 4 osobach 3/4 czasu patrzysz, przy 8 osobach 7/8. **Lepiej:** domyślnie 4 miejsca, 25 s na skok, oglądanie na żywo i reakcje jednym stuknięciem (trąbka, brawa, „ooo”). Bez czatu.
- **Telefon w kieszeni.** Kto czeka 2 minuty, blokuje ekran i zrywa połączenie. **Lepiej:** gra nie pozwala ekranowi zgasnąć, a powrót do pokoju trwa jedno stuknięcie.
- **Jeden ranking z pokoi nie będzie uczciwy.** Każdy pokój ma inny wiatr. **Lepiej:** pokój rozstrzyga konkurs między wami, a wspólną tabelę świata daje później „Skok dnia”, gdzie wszyscy mają ten sam wiatr.
- **Reklamy na start.** Bez graczy nie zarobią, a okno zgody psuje pierwsze wejście. **Lepiej:** od progu z sekcji 8.
- **Nazwiska podobne do prawdziwych.** W grze dla znajomych to żart, przy publicznym linku i pieniądzach realne ryzyko. Szczegóły w sekcji 9.

## 3. Rywalizacja: trzy warianty

| | Skok dnia | Pojedynek z duchem | Konkurs na żywo |
|---|---|---|---|
| Emocje | średnie | duże | największe |
| Budowa | tania | najtańsza | najdroższa |
| Puste pokoje | nie | nie | tak |
| Uczciwość | najwyższa | wysoka | wysoka |
| Zerwania | bez znaczenia | bez znaczenia | trudne |

- **Skok dnia:** jedna skocznia i jeden wiatr dziennie dla wszystkich, trzy próby, tabela świata.
- **Pojedynek z duchem:** skaczesz przeciwko zapisanemu skokowi znajomego, kiedy chcesz.
- **Konkurs na żywo:** pokój, kolejka, oglądanie, tabela.

**Na start konkurs na żywo, tak wybrałeś.** Ja polecałem Skok dnia, bo nie potrzebuje ludzi o tej samej porze. Pojedynku z duchem jako osobnej funkcji nie ma: bez przycisku „Wyzwij”, tak zdecydowałeś 26.12.2026. Duch zostaje w pokoju, we własnej kolejce. Skok dnia dochodzi w etapie 8 z tych samych klocków.

**Jak przebiega konkurs:**

- **Pokój:** 2-8 osób, bez konta. Wchodzisz z linku albo wpisujesz w menu krótki kod. Domyślnie 4 miejsca i Krucza Grań. Zakładający wybiera skocznię, liczbę miejsc, sterowanie i wiatr.
- **Wiatr (decyzja Adama z 26.12.2026):** taki sam dla wszystkich. Ustala go automat albo autor pokoju, w tym samym edytorze co w grze solo.
- **Komputer:** wypełnia wolne miejsca. Jego skoki to tylko wpis w tabeli, nikt na nie nie czeka.
- **Dwie serie:** pierwsza w losowej kolejności, druga od ostatniego do prowadzącego. Wszyscy ludzie skaczą dwa razy, bez odpadania.
- **Czas [założenie: 25 s na skok]:** 4 osoby około 3,5 minuty, 8 osób niecałe 7 minut.
- **Skocznie:** wszystkie oprócz Końca Świata, gdzie jeden skok trwa 51 s [pomiar].
- **Po konkursie:** podium i „Rewanż” w tym samym pokoju.
- **Duch:** we własnej kolejce jednym przyciskiem włączasz ducha prowadzącego albo wybranej osoby, która już skoczyła.

## 4. Uczciwość

**Warunki:**

- **Ten sam wiatr w serii.** Dziś zegar wiatru chodzi, gdy siedzisz na belce, i samo czekanie zmienia skok z 120,5 na 133 m [pomiar]. Online wiatr rusza dopiero z chwilą odbicia się od belki, dla każdego od tego samego miejsca.
- **Ta sama belka** przez całą serię.
- **Ta sama asysta:** stałe 0,12, suwak w pokoju nie działa.
- **Tylko zwykła fizyka,** bez arcade i zniszczeń zmieniających skok. Wiatr ustawiony przez autora pokoju jest dozwolony, bo wszyscy skaczą w tym samym, ale takie skoki nie wchodzą do rekordów globalnych.
- **Sędziowie:** odchylenia not losowane raz na serię, takie same dla wszystkich.
- **Jedno sterowanie w pokoju:** całe proste albo całe trudne. Rekordy też osobno.

**Różne urządzenia:**

- **Klatki nie mogą kosztować metrów.** Wybicie 33 ms za wcześnie zabiera na K122 11 m [pomiar]. Bierzemy dokładny czas zdarzenia z przeglądarki, a nie klatkę, w której gra je zauważyła.
- **Bez zwalniania.** Dziś poniżej 10 FPS gra zwalnia i daje więcej czasu. Online czas płynie zawsze tak samo, najwyżej rwie się obraz.
- **Palec ma dziś trudniej niż klawiatura [pomiar].** Na Kruczej Grani, bez wiatru, nieruchomy palec daje upadek po około 1 s, a przy puszczonym klawiszu skoczek leci dalej przez całe 2 s pomiaru. Palec podaje siłę mięśni, a klawiszowi pomaga `src/core/hands.js`. Etap 1 to zmienia: znacznik na pasku idzie za palcem.
- **Reszta różnic** między klawiaturą, myszą i palcem nie jest zmierzona. Przy wyniku stoi mała ikona urządzenia, a po 500 skokach porównujemy mediany. Dopiero wtedy decydujemy o osobnych tabelach.
- **Kto skacze później, widział, co robi wiatr.** Tak samo jest w prawdziwym konkursie. Odwrócona druga seria to częściowo wyrównuje.

**Sprawdzanie na serwerze:**

- Gra wysyła **zapis ruchów**, nie wynik. Serwer liczy ten sam skok od nowa i to jego wynik jest oficjalny.
- **To działa [pomiar]:** 180 z 180 skoków odtworzonych co do bitu, jeden skok to 0,6-3 kB. Serwerowi zajmuje to 3-27 ms.
- **Różne przeglądarki:** przy sztucznie zaburzonej ostatniej cyfrze obliczeń 0 z 180 skoków zmieniło odległość, notę albo upadek [pomiar]. Prawdziwe Safari i Firefox sprawdza etap 1.
- **Zegar:** ruchy płyną do serwera w trakcie skoku. Skok, który trwa dłużej, niż powinien, był zwolniony i dostaje 0 pkt.

**Oszustwa, wprost:** wpisany z palca wynik, zwolniona gra i zmieniona fizyka odpadają. Programu, który sam steruje za człowieka, nie zatrzyma nikt. Dlatego tabela świata jest tylko dla kont i nie ma nagród pieniężnych.

**Zerwane połączenie:**

- **Przed startem:** 20 s na powrót, potem raz przesunięcie na koniec kolejki, potem 0 pkt.
- **W trakcie skoku:** skok kończy się u ciebie normalnie, a gra ma 30 s na dosłanie reszty ruchów. Muszą pasować do tego, co serwer już dostał. Inaczej 0 pkt, żeby zerwanie nie dawało powtórki.
- **Brak startu:** dwa zielone światła bez ruszenia to 0 pkt.
- **Pauzy w locie nie ma.**
- **Gospodarz wyszedł:** pokój żyje na serwerze, rolę przejmuje następna osoba.
- **Wszyscy wyszli:** pokój znika po 10 minutach.

**Rankingi:** rekordy skoczni są globalne od etapu 2, bez konta (decyzja Adama z 26.12.2026), osobno dla prostego i trudnego sterowania, z wiatrem podanym przy wyniku. Liczą się tylko skoki sprawdzone na serwerze, w uczciwych warunkach i w pogodzie skoczni. Tabela na punkty tylko ze Skoku dnia.

## 5. Ekrany

Gra otwiera się na wyborze: **„Jeden gracz” albo „Multiplayer”**. To dwa osobne tryby, każdy z własnym menu. Kto wchodzi z linku, trafia prosto do pokoju. Dochodzą: ekran startu, zaproszenie, pokój i samouczek, reszta to istniejące plansze i zegary.

**Start: dwa tryby**

```text
KOMPUTER
┌──────────────────────────────────────────┐
│ HALNY                                    │
│                                          │
│ ▌JEDEN GRACZ    trening, konkurs, puchar │
│  MULTIPLAYER    2-8 osób na żywo         │
│                                          │
│  Ustawienia                              │
└──────────────────────────────────────────┘

TELEFON
┌──────────────────────┐
│ HALNY                │
│                      │
│ [   JEDEN GRACZ    ] │
│ [   MULTIPLAYER    ] │
│                      │
│ Ustawienia           │
└──────────────────────┘
```

- **Jeden gracz:** Trening, Konkurs, Puchar, a niżej fizyka, sterowanie, własny wiatr i zniszczenia. Wszystko, co jest dziś.
- **Multiplayer:** „Stwórz pokój” i „Dołącz kodem”. Nic więcej.
- **Wygląd:** wybrany w etapie 1, duże napisy na obrazie skoczni. Szkice niżej mówią, co jest na ekranie, a nie jak wygląda: wejście i pokój idą w stylu nowego menu ([raport 35](raporty/35.md)), oglądanie i wyniki w grafice transmisji.

**1. Pierwsze wejście z linku**

```text
KOMPUTER
┌──────────────────────────────────────────┐
│ HALNY                                    │
│                                          │
│ ▌KUBA ZAPRASZA NA KONKURS                │
│  Krucza Grań K122 · 2 serie · 3 z 4 osób │
│                                          │
│  Twoje imię  [ Ola            ]          │
│                                          │
│  [ WCHODZĘ ]     [ najpierw poćwiczę ]   │
└──────────────────────────────────────────┘

TELEFON
┌──────────────────────┐
│ HALNY                │
│                      │
│ KUBA ZAPRASZA        │
│ Krucza Grań K122     │
│ 2 serie · 3 z 4 osób │
│                      │
│ [ Ola              ] │
│ [     WCHODZĘ      ] │
│  najpierw poćwiczę   │
└──────────────────────┘
```

Kto wchodzi pierwszy raz, dostaje „najpierw poćwiczę” jako główny przycisk.

**2. Samouczek: trzy skoki, około minuty, zawsze do pominięcia**

Resztę skoku robi za ciebie komputer, więc uczysz się jednej rzeczy naraz.

1. **Wybicie:** ty tylko puszczasz na progu.
2. **Lot:** dochodzi pochylenie.
3. **Lądowanie:** cały skok jest twój.

```text
KOMPUTER
┌──────────────────────────────────────────┐
│          ● 1 z 3: WYBICIE        pomiń ›  │
│                                          │
│                [ skok ]                  │
│                                          │
│  Trzymaj SPACJĘ, puść na końcu progu     │
│  ░░░░░░░░░░░░░░█▌░░                      │
└──────────────────────────────────────────┘

TELEFON
┌──────────────────────┐
│ ● 1 z 3      pomiń › │
│                      │
│                      │
│       [ skok ]       │
│                      │
│ Trzymaj palec, puść  │
│ na końcu progu       │
│ ░░░░░░░░░░█▌░░       │
└──────────────────────┘
```

Po skoku jedno zdanie: „40 ms za wcześnie, to kosztowało 13 m. Jeszcze raz?”. Wiatr, noty i belkę wyjaśnia dotknięcie liczby na planszy wyniku, a nie osobny ekran.

**3. Pokój**

```text
KOMPUTER
┌──────────────────────────────────────────┐
│ KONKURS KUBY              Krucza Grań    │
│ 1  Kuba     ⌨  gotowy                    │
│ 2  Ola      ☝  gotowa                    │
│ 3  Marek    ⌨  ćwiczy...                 │
│ 4  Komputer                              │
│                                          │
│ [ KOPIUJ LINK ]            [ START ]     │
│ Sterowanie: proste · wiatr ten sam       │
└──────────────────────────────────────────┘

TELEFON
┌──────────────────────┐
│ KONKURS KUBY         │
│ Krucza Grań · proste │
│ 1 Kuba  ⌨ gotowy     │
│ 2 Ola   ☝ gotowa     │
│ 3 Marek ⌨ ćwiczy     │
│ 4 Komputer           │
│                      │
│ [   WYŚLIJ LINK    ] │
│ [      START       ] │
└──────────────────────┘
```

**4. Twoja kolej**

```text
KOMPUTER
┌──────────────────────────────────────────┐
│ TWOJA KOLEJ        ● zielone        ↗ 1,2│
│ Prowadzi Kuba 131,5 m. Potrzebujesz 133  │
│                                          │
│            [ skok + duch Kuby ]          │
│                                          │
│ [ duch: Kuba ▾ ]                         │
│ ═══════════ zegary jak dziś ════════════ │
└──────────────────────────────────────────┘

TELEFON
┌──────────────────────┐
│ TWOJA KOLEJ  ●  ↗1,2 │
│ Potrzebujesz 133 m   │
│                      │
│    [ skok + duch ]   │
│                      │
│        [ duch: Kuba ]│
│ ═══ zegary jak dziś ═│
└──────────────────────┘
```

Przed kolejką dźwięk i „Skaczesz następny”, żeby nikt nie przegapił.

**5. Oglądasz**

```text
KOMPUTER
┌──────────────────────────────────────────┐
│ SKACZE MAREK  3/4        1 Kuba   128,4  │
│                          2 Ola    121,0  │
│              [ jego skok ]               │
│                                          │
│ [ trąbka ] [ brawa ] [ ooo ]   ty za 1   │
└──────────────────────────────────────────┘

TELEFON
┌──────────────────────┐
│ SKACZE MAREK  3/4    │
│                      │
│     [ jego skok ]    │
│                      │
│ 1 Kuba 128,4         │
│ 2 Ola  121,0         │
│ [trąbka][brawa][ooo] │
│ ty za 1 skok         │
└──────────────────────┘
```

**6. Wynik**

```text
KOMPUTER
┌──────────────────────────────────────────┐
│ KONIEC KONKURSU           Krucza Grań    │
│ 1  Kuba    131,5   129,0      251,3      │
│ 2  Ola     124,0   133,5      248,9  -2,4│
│ 3  Marek   118,5   122,0      220,1 -31,2│
│                                          │
│ Do wygranej zabrakło ci 1,5 m            │
│ [ REWANŻ ]  [ zobacz skok ]  [ wyjdź ]   │
└──────────────────────────────────────────┘

TELEFON
┌──────────────────────┐
│ KONIEC KONKURSU      │
│ 1 Kuba         251,3 │
│ 2 Ola          248,9 │
│ 3 Marek        220,1 │
│                      │
│ Zabrakło ci 1,5 m    │
│ [      REWANŻ      ] │
│ zobacz skok · wyjdź  │
└──────────────────────┘
```

**Zasady wyników:** na planszy zawsze liczba z serwera, do jej przyjścia „liczymy”. Na telefonie w tabeli tylko miejsce, imię i suma, reszta po dotknięciu wiersza. Długie imię skracamy, tabela nigdy nie przewija się w bok. Remis to to samo miejsce.

## 6. Infrastruktura

**Co już masz podłączone (sprawdzone 26.12.2026):**

- **Cloudflare:** działa, 9 programów (m.in. `smakuwa-proxy`, `smakuwa-fe`). Bazy D1 i magazyn KV puste, R2 niewłączone.
- **Supabase:** plan darmowy, 3 projekty, wszystkie uśpione.
- **Vercel:** podłączony, ale bez dostępu do twojego zespołu. Domen nie widać.
- **Gra wtedy:** link na claude.ai, bez własnego adresu. Od 26.12.2026 stoi na `halny.smakuwa.com`, a od 1.7.1 ma bazę `halny-rekordy`.

**Warianty, koszt miesięcznie:**

| Graczy dziennie | A: Cloudflare | B: Supabase | C: własny serwer |
|---|---|---|---|
| 100 | 5 USD | 25 USD | 7 EUR |
| 1000 | 5-18 USD | 133 USD | 7 EUR |
| 10 000 | 6-81 USD | 1220 USD | 14 EUR |

**Polecam A.** Pokój z pamięcią i połączeniami jest tam gotowym elementem (Durable Objects), pliki gry są wysyłane za darmo, a konto już masz. B jest drogi, bo liczy każdą wiadomość osobno dla każdego widza, i i tak potrzebuje osobnego sędziego. C jest najtańszy na papierze, ale aktualizacje, awarie i kopie są na twojej głowie.

**Skąd te liczby [założenie]:** 4 skoki online na osobę dziennie, 4 osoby w pokoju, 100 wiadomości na skok, pokój 5,5 minuty. W A dolna liczba to pokój usypiany między wiadomościami, górna to pokój liczony przez cały czas. W C jeden serwer z kopią, przy 10 000 dwa. Bez domeny i podatku.

**Ceny u źródła, 26.12.2026:**

- **Cloudflare [źródło]:** plan płatny od 5 USD, w nim 10 mln zapytań. Pliki gry i transfer bez opłat ([Workers](https://developers.cloudflare.com/workers/platform/pricing/)). Pokoje: 1 mln zapytań i 400 tys. GB-s w cenie, dalej 0,15 i 12,50 USD za milion, 20 wiadomości liczy się jak 1 zapytanie ([Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/)). Baza: 5 GB w cenie ([D1](https://developers.cloudflare.com/d1/platform/pricing/)). Maile: 3000 miesięcznie w cenie, dalej 0,35 USD za 1000, usługa jest jeszcze w becie ([Email](https://developers.cloudflare.com/email-service/platform/pricing/)).
- **Cloudflare za darmo [źródło]:** 100 tys. zapytań dziennie i 10 ms procesora na zapytanie ([limity](https://developers.cloudflare.com/workers/platform/limits/)). Na testy ze znajomymi starczy, ale przeliczenie skoku na dużych skoczniach zajmuje do 27 ms [pomiar], więc przed publicznym startem i tak trzeba planu płatnego.
- **Supabase [źródło]:** Pro 25 USD, 5 mln wiadomości i 500 połączeń w cenie, dalej 2,50 USD za milion i 10 USD za 1000 ([Realtime](https://supabase.com/docs/guides/realtime/pricing), [plany](https://supabase.com/docs/guides/platform/billing-on-supabase)). Darmowe projekty usypiają po tygodniu bez ruchu [wyszukiwarka, [cennik](https://supabase.com/pricing)].
- **Hetzner [wyszukiwarka]:** CX23 5,49 EUR plus adres 0,50 EUR netto po podwyżce z 15.06.2026 ([zestawienie](https://webfin.org/hetzner-review/)). Hetzner potwierdza samą [podwyżkę](https://www.hetzner.com/pressroom/standardization-and-price-adjustment-of-our-server-products/), kwoty sprawdź w cenniku. Kopie doliczam jako 20% [założenie].
- **Vercel odpada:** plan Hobby jest tylko do użytku niekomercyjnego, reklamy i płatności to już komercja ([zasady](https://vercel.com/docs/limits/fair-use-guidelines)) [wyszukiwarka].

**Uwaga na smakuwę:** darmowe limity są wspólne dla całego konta. Gdyby Halny je wyczerpał, stanęłyby też przekierowania smakuwa.com. Na testy to bez znaczenia, przed publicznym startem plan płatny znosi dzienny limit. Zamiast twardego limitu wydatków ustawiamy alert mailowy, bo limit potrafi zatrzymać wszystkie programy na koncie.

**Jak to stoi:**

- **Adres:** na start `halny.smakuwa.com`, ukryty przed wyszukiwarkami. Własna domena przed publicznym startem. Dostępności i ceny nie udało się sprawdzić.
- **Pliki gry** i **serwer** w jednym programie Cloudflare, wydawane razem. Serwer używa tego samego `src/core` co gra.
- **Dane w UE:** pokoje i baza dostają obszar „eu” ([źródło](https://developers.cloudflare.com/durable-objects/reference/data-location/)). W bazie ustawia się to tylko przy zakładaniu, potem już nie ([źródło](https://developers.cloudflare.com/changelog/post/2025-11-05-d1-jurisdiction/)).
- **Testowe środowisko:** każda gałąź dostaje własny link z osobnymi pokojami ([podglądy](https://developers.cloudflare.com/workers/previews/get-started/)), do tego osobna baza testowa.
- **Wydanie:** po scaleniu na `main` i przejściu testów. Powrót do poprzedniej wersji jednym kliknięciem.
- **Numer fizyki:** każdy zapis ruchów nosi numer wersji `src/core`. Zmiana fizyki oznacza nowe duchy i nowe rekordy, stare zostają w archiwum. Pokój ze starą wersją prosi o odświeżenie.
- **Kopie:** baza cofa się do dowolnej minuty z 30 dni na planie płatnym, z 7 na darmowym ([źródło](https://developers.cloudflare.com/d1/reference/time-travel/)). Do tego co tydzień eksport w osobne miejsce.
- **Monitoring:** co 15 minut sztuczny gracz rozgrywa konkurs, przy błędzie mail do ciebie. Błędy z przeglądarek i liczba zerwanych pokoi w jednym widoku.

## 7. Konta i dane

- **Bez konta:** cała gra dla jednej osoby, pokoje, duch, samouczek.
- **Z kontem:** rekordy na wszystkich urządzeniach, tabela świata, później kupione rzeczy.
- **Kiedy pytamy:** raz, po pobiciu rekordu albo wygranym konkursie: „Zapisać na stałe?”. Nigdy przed pierwszym skokiem.
- **Jak:** kod na maila albo Google. Bez haseł. Logowanie Apple dopiero z aplikacją w App Store.
- **Przeniesienie zapisu:** przy zakładaniu konta gra bierze obecny zapis z przeglądarki, pokazuje, co przenosi, i zostawia kopię lokalną. Stare rekordy dostają oznaczenie „sprzed online”, bo nie ma do nich zapisu ruchów, więc do tabeli świata nie wchodzą.
- **Dwa urządzenia z różnym zapisem:** rekordy wygrywa lepszy, ustawienia nowszy.

**RODO:**

- **Zbieramy:** mail, imię w grze, skoki, urządzenie jako „klawiatura, mysz albo palec”. Nic więcej.
- **Gracz sam** pobiera swoje dane i usuwa konto w ustawieniach.
- **Pokoje bez konta:** imiona i ruchy znikają po 24 godzinach, chyba że ktoś wysłał powtórkę.
- **Ciasteczka:** dopóki nie ma reklam i obcej analityki, wystarczy zapis potrzebny do działania i okno zgody nie jest potrzebne [założenie, do potwierdzenia z prawnikiem].

**Niepełnoletni:** w Polsce samodzielna zgoda na dane online jest od 16 lat, bo nie obniżyliśmy progu z RODO [wyszukiwarka, [omówienie](https://rodoradar.pl/zgoda-dziecka-przetwarzanie-danych/); tekstu ustawy nie dało się otworzyć]. Konto jest więc od 16 lat, z pytaniem o ukończony wiek, bez daty urodzenia. Młodsi grają bez konta, bez reklam pod profil i bez zakupów. Brak czatu usuwa największy kłopot z dziećmi w sieci.

**Do ustalenia przez ciebie przed etapem 6:** kto jest administratorem danych, ty prywatnie czy firma.

## 8. Zarabianie

**Próg wejścia [założenie]:** 1000 graczy dziennie przez dwa tygodnie i co piąty wraca w ciągu 7 dni. Wcześniej reklamy i sklep to koszt bez przychodu.

**Teraz przygotowujemy tylko trzy rzeczy:**

- Konto ma stały numer, do którego da się dopisać kupione rzeczy.
- Lista posiadanych rzeczy jest na serwerze, a nie w przeglądarce.
- W kodzie jest jedno miejsce na reklamę: po zakończonym konkursie, nigdzie indziej.

**Zakupy:**

- **Co:** nowe kaski, gogle, narty i stroje. To, co dziś jest za darmo, zostaje za darmo. Online wszyscy skaczą na tym samym sprzęcie.
- **Bez monet i skrzynek.** Cena w złotówkach przy rzeczy. Unijne organy od marca 2025 wymagają pokazywania realnej ceny i ochrony dzieci, a we wrześniu 2026 ruszyły na firmy z grami ([Komisja](https://ec.europa.eu/commission/presscorner/detail/en/ip_25_831), [omówienie](https://pitch.law/academy/news/2026-11-in-game-virtual-currencies)) [wyszukiwarka].
- **Nie taniej niż około 15-19 zł.** Stałe opłaty zjadają małe kwoty: przy 5 zł pośrednik bierze około 25-40%, przy 19 zł około 10-15% [policzone z cenników niżej, przy założonym kursie 3,6 zł za dolara].
- **Płatności przez pośrednika, który sam jest sprzedawcą.** Rozlicza VAT w całej Unii i obsługuje zwroty. **Stripe Managed Payments:** 3,5% ponad zwykłą opłatę ([cennik](https://stripe.com/managed-payments/pricing)), karta 1,5% + 1 zł, BLIK 1,6% + 1 zł ([cennik](https://stripe.com/en-pl/pricing)). **Paddle:** 5% + 0,50 USD ([cennik](https://www.paddle.com/pricing)). Polecam Stripe ze względu na BLIK [wyszukiwarka, przed wyborem sprawdź, czy przyjmują gry].
- **Zwroty:** 14 dni bez pytania, zwrot zabiera rzecz. Prosto i z zapasem wobec przepisów. Unijny przycisk „odstąp od umowy” obowiązuje od 19.06.2026, ale polskiej ustawy jeszcze nie ma ([prawo.pl](https://www.prawo.pl/biznes/zwrot-jednym-kliknieciem-kto-i-kiedy-musi-wdrozyc,1546214.html)) [wyszukiwarka]. Budujemy go od razu.

**Reklamy w sieci:**

- **Google H5 Games Ads:** na wniosek, wymaga zatwierdzonego AdSense, bez gwarancji przyjęcia ([zasady](https://support.google.com/adsense/answer/9959170?hl=en)) [wyszukiwarka].
- **Okno zgody:** do reklam spersonalizowanych w Unii Google wymaga certyfikowanego narzędzia ([zasady](https://support.google.com/adsense/answer/13554116?hl=en)) [wyszukiwarka].
- **Ile zarobią:** nie mam wiarygodnej stawki, więc nie podaję kwoty. Policzymy z pierwszego miesiąca.

**Portale z grami to raczej źródło graczy niż pieniędzy:**

- **CrazyGames:** do 50 MB na start, do 20 MB na telefonową stronę główną, tylko ich reklamy, bez linków do sklepów ([wymagania](https://docs.crazygames.com/requirements/technical/)) [wyszukiwarka]. Halny ma 12,3 MB, więc się mieści.
- **Poki:** domyślnie wyłączność w sieci ([warunki](https://sdk.poki.com/deals)) [wyszukiwarka]. Nie na start, bo odbiera własny adres.

**Telefon: strona, sklepy później.** Link i ikona na ekranie głównym. Wymagania na przyszłość:

- **App Store [źródło]:** 99 USD rocznie ([program](https://developer.apple.com/programs/)), 15% prowizji do 1 mln USD ([program dla małych](https://developer.apple.com/app-store/small-business-program/)). Aplikacja musi być czymś więcej niż opakowaną stroną, zakupy cyfrowe idą przez Apple, konto da się usunąć w aplikacji, a przy logowaniu Google potrzebna jest druga, prywatna opcja ([zasady z 16.10.2026](https://developer.apple.com/app-store/review/guidelines/)).
- **Google Play [wyszukiwarka]:** 25 USD jednorazowo ([konto](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en)), nowe konto osobiste potrzebuje 12 testerów przez 14 dni ([test](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)). Prowizja w Unii 10% do 1 mln USD i 5% za ich płatności ([opłaty](https://support.google.com/googleplay/android-developer/answer/16954621?hl=en)).
- **Rzeczy kupione na stronie** mogą działać w aplikacji, jeśli da się je kupić też w niej.

## 9. Ryzyka prawne

To nie jest porada prawna. Punkty 1-3 pokaż prawnikowi przed etapem 7.

1. **Nazwiska zawodników, ryzyko wysokie przy publicznej grze.** „Domen Prelec”, „Ryota Kobayakawa”, „Stefan Krafner” czy „Piotr Żyłka” z flagą kraju wskazują konkretne osoby. Nazwisko chroni art. 23 i 24 k.c., a wykorzystanie w produkcie zarabiającym pogarsza sprawę. Wyroku o podobnym nazwisku w grze nie znalazłem, jest linia o komercyjnym użyciu nazwiska i wizerunku ([SN III CSK 134/18](https://www.sn.pl/sites/orzecznictwo/OrzeczeniaHTML/iii%20csk%20134-18-1.docx.html)). Sklepy też odrzucają aplikacje za cudzą własność. **Polecam** wyraźnie zmyślone nazwiska przed publicznym startem, flagi zostają. To zmienia twoją decyzję z 25.12, więc czeka na ciebie w etapie 7.
2. **Dane i dzieci:** sekcja 7. Potrzebna polityka prywatności i regulamin przed publicznym startem.
3. **Sprzedaż:** kto sprzedaje, regulamin, zwroty. Dopiero przy etapie 9.
4. **Nazwa HALNY:** nie sprawdziłem, czy ktoś ma znak towarowy dla gier. Przed kupnem domeny zajrzyj do wyszukiwarek UPRP i EUIPO.
5. **Bandy sponsorów:** marki są zmyślone, ale mają wyglądać prawdziwie. Przed publicznym startem jedno sprawdzenie, czy któraś nie istnieje.
6. **Imiona graczy:** ktoś wpisze wulgaryzm. Filtr słów, przycisk „zgłoś” i mail kontaktowy.
7. **Nagrody:** żadnych konkursów z nagrodami bez prawnika.

## 10. Co wykorzystujemy z gry, a co dochodzi

**Zostaje i pracuje dalej:**

- `src/core/physics.js`, `scoring.js`, `wind.js`, `start.js`, `rng.js`: serwer liczy na tych samych plikach.
- `src/core/pilot.js` i `playRival` w `competition.js`: komputer w pokoju i samouczek.
- `watch()` w `src/game/flow.js`: dziś pokazuje rywala, przyjmie skok na żywo i ducha.
- `FORFEIT` w `competition.js`: 0 pkt za przerwany skok.
- `src/game/ui/plansze.js`, `result.js`, `menu.js`: wyniki i menu w tej samej grafice.
- `src/game/jumper/lod.js`: lżejszy skoczek na ducha.
- `upgrade()` i `load()` w `src/game/store.js`: przeniesienie zapisu na konto.

**Do zmiany:**

- `src/game/input.js`: czas zdarzenia zamiast klatki.
- `keyLean()` z `src/game/keys.js` do `src/core`, bo serwer musi ją znać.
- `src/game/main.js`: online bez zwalniania poniżej 10 FPS.
- `src/game/contest.js`: zakłada jednego gracza, więc pokój dostaje własny plik.

**Nowe:** `src/core/tape.js` (zapis ruchów), `src/online/` (pokój po stronie gry), `server/` (pokój, sędzia, baza).

## 11. Płynność

- **Cel:** 60 FPS na Macu i zwykłym laptopie, 30 FPS bez zacięć na telefonie i słabym laptopie.
- **Dziś wiadomo tylko:** iPhone 17-30 FPS, przed ostatnimi poprawkami. Maca, Androida i słabego laptopa nikt nie mierzył.
- **Zrób przed etapem 1:** Ustawienia, Zmierz płynność, na iPhonie i Macu. Jeśli telefon ma mniej niż 30 FPS, etap 4 idzie przed etapem 2.
- **Po etapie 1** słaba płynność psuje przyjemność, ale nie zabiera już metrów.
- **Waga:** do menu 5,9 MB od etapu 4 ([raport 46](raporty/46.md)), cel był 8 MB. Kto wchodzi z linku, najpierw dostaje pokój, a skocznia dociąga się w tle.

## 12. Etapy

**Zasady dla każdego etapu:**

- Jedna rozmowa, własna gałąź, na koniec raport w `docs/raporty/` i prompt następnego etapu w `NASTEPNA-ROZMOWA.md`.
- Sprawdzenie okiem gracza na komputerze i telefonie w pionie, zanim cokolwiek pokażesz Adamowi. Testów nie wyłączamy.
- Bez nowych ekranów ponad ten plan.
- Zakupy, zakładanie usług i publikacja tylko za wyraźną zgodą w prompcie.
- Fizyka i wygląd dla jednego gracza są odebrane i się nie zmieniają. Wyjątki na życzenie Adama: menu, wygląd paska pozycji i sterowanie palcem w etapie 1.

### Etap 1. Dwa tryby i telefon

Zrobiony 26.12.2026: [raport 34](raporty/34.md).

**Efekt:** gra pod własnym adresem, z nowym startem i porządnym sterowaniem na telefonie. Znajomi mogą w nią zagrać u siebie, każdy sam. Razem gracie od etapu 2.

**Odbiór:**

- Po otwarciu gry wybierasz „Jeden gracz” albo „Multiplayer” (do etapu 2 z dopiskiem „wkrótce”).
- Na telefonie pasek pozycji jest czysty, bez jasnozielonego prostokąta.
- Pasek wygląda tak, jak wybrałeś ze zrzutów, i pokazuje to samo co dziś.
- Przesuwasz palec i trzymasz: znacznik idzie za nim i tam zostaje.
- Przycisk „Kamera” zmienia ujęcie w trakcie skoku i pamięta wybór.
- Na komputerze skacze się dokładnie tak jak przedtem.
- iPhone w trybie testowym pokazuje ten sam wynik skoku co komputer.

**Twój ruch:** wybór menu i paska ze zrzutów oraz podłączenie repozytorium w panelu Cloudflare, kilka kliknięć według instrukcji z rozmowy.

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

### Przed etapem 2. Poprawki po testach Adama

Zrobione 26.12.2026: [raport 36](raporty/36.md).

**Efekt:** 17 uwag Adama z 26.12.2026 do skoczka, belki, menu, zegarów i powtórki.

**Odbiór:** każdy z 17 punktów na zrzutach przed i po, na komputerze i na telefonie w pionie, a ruch (kamera, obracanie, belka) na krótkim filmie.

```text
Halny: poprawki po moich testach (repo ogwerset/halny). Zacznij od: git fetch origin ogserwer/hopeful-pasteur-divw1h && git merge FETCH_HEAD na swojej gałęzi. Potem przeczytaj docs/raporty/35.md, docs/KIERUNEK.md, docs/INTERFEJSY.md, docs/PULAPKI.md i zasady na końcu docs/NASTEPNA-ROZMOWA.md.

Nowy wygląd menu jest śliczny i zostaje, do poprawy są rzeczy niżej. Rób po kolei. Po każdej części pokaż mi zrzuty z komputera i telefonu w pionie i rób dalej, nie czekaj na odpowiedź. Tam, gdzie piszę „pokaż wersje”, wstaw do gry tę, którą uważasz za najlepszą, a resztę pokaż obok.

A. SKOCZEK
1. Kombinezon jest zbyt opinający i nie wygląda jak prawdziwy. Dziś strój odstaje od ciała tylko o grubość pianki, 6 mm, bez żadnego luzu (FOAM i slack() w tools/blender/skoczek/stroj.py). Przepisy FIS dają 2-4 cm luzu w obwodzie tułowia i rękawa i 2-5 cm w nogawce (docs/ZRODLA.md). Luz ma być widać w sylwetce i w fałdach pod pachą, w łokciu, kroku i kolanie. Uważaj na drugą stronę: 25.12 poprzedni strój był dla mnie „za luźny” i wyglądał jak dres, więc celuj pomiędzy i porównuj ze zdjęciami zawodników.
2. Ramiona są dziwnie spłaszczone. Widać to z boku i pod kątem 45 stopni: góra ramienia przy barku to szeroka, płaska płyta bez okrągłego mięśnia, a od połowy w dół jest dobrze. Szybki pomiar siatki: przy barku ok. 18 cm przód-tył na 9-10 cm w bok (przy pasze może zawyżać), przy łokciu prawie koło. Sprawdź cialo.py i faldy.py w tools/blender/skoczek oraz kości delt i shoulder w src/game/jumper/body.js. Punkty 1 i 2 rób razem, zrzuty przed i po na belce, w najeździe i w locie: node tools/blisko.mjs --set belka,korpusLot.
3. Wybór kraju skoczka w ustawieniach, z flagą. Dziś POL jest wpisane na sztywno (src/core/competition.js w dwóch miejscach, src/game/flow.js). Kraj ma być na stroju, zegarach i planszach. Flagi są w src/game/flagi.js.
4. Zmiana kasku: kamera przeskakuje ze skoczka na głowę. Ma płynnie dojeżdżać i wracać (mirror() w src/game/main.js zmienia ujęcie w jednej klatce). Chcę też złapać skoczka myszą albo palcem i obracać go, żeby obejrzeć strój i kask z każdej strony. Gdy trzymam, samo kołysanie kamery staje.

B. BELKA
5. Przestawianie belki ma ładnie wyglądać. Dziś belka i skoczek przeskakują w jednej klatce (moveGate w src/game/world/anchors.js, place w src/game/world/start-bar.js). Belka ma jechać po szynach razem ze skoczkiem i światłem startowym, a szybkie stuknięcia nie mogą czekać na koniec ruchu. Obejrzyj też napis „Jury obniża belkę” w konkursie. Start skoku od razu po zmianie dalej liczy się z nowej belki.
6. Za zawodnikiem na belce ma stać ścianka sponsorów, z tymi samymi wymyślonymi markami co na bandach (src/game/marki.js). Ma wypełniać tło w ujęciu z przodu (gate w src/game/cameras.js) i nie zasłaniać skoczka w kamerze zza pleców. Porównaj ze zdjęciami belki z zawodów.

C. MENU
7. Kropka przy wybranej rzeczy jest żółta i wygląda, jakby coś było w trakcie. Ma być zwykła biała, wszędzie tak samo, także na przyciskach po skoku (--lampa w src/game/style.css, plakat.css, start.css, wind-editor.css). „Tu trafi Enter” ma się dalej odróżniać od „wybrane”, które też jest białe.
8. Przyciski „Skacz” wyglądają jak z generatora AI. Zostają zielone i jeden na ekranie, ale mają mieć charakter tej gry i transmisji. Pokaż 2-3 wersje.
9. Wybór skoczni do pucharu jest nieczytelny. Ułóż go od nowa: od razu widać, które skocznie są w pucharze, w jakiej kolejności i jak je dodać, usunąć albo przestawić. Pokaż 2-3 wersje.
10. Kominy i dociski: zniknęło ich dodawanie i usuwanie. W kodzie są, ale tylko przy sile Mocny i Ultra, jako same plusy ze strzałkami bez słów. Mają być widoczne i podpisane („Dodaj komin”, „Dodaj docisk”, „Usuń”), a przy sile Zwykłej ma być przynajmniej jasne przejście do nich.
11. Oznaczenia wiatru: pogoda skoczni bez koloru, własny zwykły żółty, własny mocny pomarańczowy, własny ultra czerwony. Dziś mocny i ultra mają ten sam pomarańczowy. Tak samo w menu, pauzie, edytorze, na zegarach i w wynikach.
12. Ładowanie gry potrzebuje wskaźnika. Dziś jest samo logo, bez postępu (#start w index.html), a po nim pliki dociągają się w tle po cichu. Pokaż prawdziwy postęp, w stylu nowego menu, także przy zmianie skoczni, jeśli trzeba na nią czekać.

D. TRANSMISJA I SKOK
13. Wskaźnik wybicia i lądowania ma wyglądać tak samo jak nowy pasek pozycji. Tamten dostał przydymioną kapsułę z białym znacznikiem (src/game/ui/pasek.css), a ten został starym granatowym prostokątem (.timing w src/game/ui/hud.css). Zmienia się wygląd, nie chwile.
14. Zegary są trochę za duże i mają bardziej przypominać prawdziwą transmisję. Po skoku sam dolny pas zajmuje 16% wysokości ekranu, a z przyciskami i opisem skoku 35% [pomiar, 1440x810]. Zmniejsz, uspokój i porównaj z kadrami prawdziwych transmisji. Układ A zostaje. Pokaż 2 wersje.
15. Flagi wciągane na maszty po konkursie są niepotrzebne (podium w src/game/ui/plansze.js). Podium zostaje, mała flaga przy nazwisku też.
16. Strzałka wiatru jest zbyt nachalna: gruba, kolorowa, na granatowej tabliczce 242x100 px, która stoi przez cały skok. Ma być lżejsza i mniejsza, a kierunek i siła dalej czytelne jednym rzutem oka.
17. Powtórkę da się zapisać i pobrać. Zapis: lista moich skoków w grze, odtwarzana z zapisu ruchów (src/core/tape.js), więc zajmuje mało miejsca. Pobranie: plik wideo z powtórki, z odległością i nazwiskiem w obrazie. Zegary są w HTML, a nie na płótnie, więc samo nagranie płótna ich nie złapie. Sprawdź Chrome, Safari i Firefox, bo nagrywają w różnych formatach, oraz aplikację na Maca.

Zasady: fizyka, klawiatura i mysz w skoku zostają bez zmian. Nowe napisy po polsku. Testów nie rozluźniaj, a te, które pilnują starego wyglądu (np. koloru wiatru w tools/controls.mjs), zmień razem z nim. Na main wrzucasz po moim ok. Jeśli zabraknie miejsca, skończ całe części po kolei, a resztę przepisz do promptu na następną rozmowę.

Na koniec: raport 36 z listą 17 punktów i tym, co z każdym, oraz prompt etapu 2 online z docs/PLAN-ONLINE.md, gotowy do wklejenia.
```

### Etap 2. Pokój na żywo i rekordy globalne

Zrobiony 26.12.2026: [raport 37](raporty/37.md). Rekordy działają od wydania 1.7.1. W trakcie Adam zmienił sterowanie myszą na takie jak w DSJ, więc „mysz bez zmian” z promptu niżej jest nieaktualne.

**Efekt:** 2-8 osób w pokoju na żywo z wynikiem liczonym na serwerze i tabela rekordów wszystkich graczy.

**Odbiór:**

- „Multiplayer” na starcie otwiera „Stwórz pokój” i „Dołącz kodem”, już bez dopisku „wkrótce”.
- Mac i iPhone w jednym pokoju kończą cały konkurs.
- Skok drugiej osoby widzisz w trakcie, najwyżej z sekundą opóźnienia.
- Tabela na obu ekranach jest identyczna.
- Miejsca bez ludzi zajmuje komputer.
- Wiatr w pokoju jest ten sam dla wszystkich, z automatu albo ustawiony przez autora.
- Rekord ustanowiony na jednym urządzeniu widać w tabeli skoczni na drugim, także w multiplayerze.

```text
Halny online, etap 2: pokój na żywo i rekordy globalne (repo ogwerset/halny). Najpierw sprawdź, czy na main są poprawki po moich testach (docs/raporty/36.md). Jeśli ich nie ma, powiedz mi, na której gałęzi leżą, i dociągnij ją do swojej. Potem przeczytaj docs/PLAN-ONLINE.md (sekcje 3-6, 10, 12), docs/raporty/34.md, 35.md i 36.md, docs/INTERFEJSY.md, docs/PULAPKI.md i zasady na końcu docs/NASTEPNA-ROZMOWA.md.

A. POKÓJ NA ŻYWO. Zbuduj tryb „Multiplayer”: „Stwórz pokój” i „Dołącz kodem”, pokój z linku albo kodu na 2-8 osób bez konta, lista osób z krajami, start przez gospodarza, dwie serie (losowa kolejność, potem odwrócona), transmisja skoku z zapisu ruchów (src/core/tape.js), wynik liczony na serwerze przez src/core, wspólna tabela i podium. Wolne miejsca zajmuje komputer, jego skoki to tylko wpis w tabeli.
- Wiatr jest taki sam dla wszystkich. Autor pokoju wybiera: automat albo jego własny wiatr z edytora. Dziś uczciwe warunki w tape.js nie dopuszczają własnego wiatru, więc trzeba to zmienić.
- Serwer: Cloudflare Worker i jeden Durable Object na pokój, obszar „eu”, usypianie między wiadomościami.
- Wygląd: szkice 1, 3, 5 i 6 z planu mówią, co jest na ekranie, a nie jak wygląda. Wejście i pokój w stylu nowego menu (src/game/ui/plakat.css), oglądanie, tabela i podium na istniejących zegarach i planszach. Zacznij od serwera i zasad, ekran pokoju pokaż mi po drodze na zrzutach z komputera i telefonu w pionie, ale nie czekaj z resztą na odpowiedź.
- Zerwania, reakcje i rewanż są w etapie 3: tu wystarczy, że zerwanie nie wywraca pokoju.
- Dodaj test, w którym kilku sztucznych graczy rozgrywa cały konkurs.

B. REKORDY GLOBALNE. Rekordy zapisują się na serwerze, żeby można się było porównać z innymi graczami. Tabela skoczni jest w obu trybach: w multiplayerze i u jednego gracza.
- Bez konta: imię, kraj i losowy klucz w przeglądarce. Konta dochodzą w etapie 6 i przejmą te rekordy.
- Liczą się tylko skoki sprawdzone na serwerze, w uczciwych warunkach i w pogodzie skoczni, osobno dla prostego i trudnego sterowania, z wiatrem przy wyniku. Ziarno wiatru wydaje serwer. Arcade, własny wiatr i zmieniona pomoc zostają rekordami lokalnymi, a gra mówi to wprost.
- Skoki z pokoju z automatycznym wiatrem też liczą się do tabeli.
- Baza D1 z obszarem „eu” ustawionym przy zakładaniu, osobna testowa. Zgadzam się na ich założenie na darmowym planie.

Cloudflare: zgadzam się na wydanie pod halny.smakuwa.com na darmowym planie, nic nie kupuj. Sprawdź najpierw, czy repozytorium jest już podłączone. Jeśli nie, buduj i testuj lokalnie, a mnie przeprowadź przez kliknięcia. Dwie rzeczy do sprawdzenia na początku:
- Czy przeliczenie skoku (do 27 ms) mieści się w darmowym planie w Durable Object. Zwykły Worker ma tam 10 ms.
- Czy ruch gry nie idzie przez smakuwa-proxy. Trasa *.smakuwa.com/* miałaby pierwszeństwo i zjadała wspólny limit 100 tys. zapytań dziennie. Jeśli tak, zaproponuj mi wyjątek, sam tras smakuwy nie ruszaj.

Zasady: języki robimy na końcu, więc nowe ekrany są po polsku, ich napisy trzymaj w jednym pliku, a serwer niech wysyła id, nie gotowe zdania. Tryb „Jeden gracz”, fizyka, klawiatura i mysz zostają bez zmian, dochodzi tylko tabela rekordów. Na main wrzucasz po moim ok. Jeśli obu części będzie za dużo na jedną rozmowę, skończ A, a B zostaw na następną z gotowym promptem.

Odbiór: punkty z etapu 2 w planie, sprawdzone na dwóch przeglądarkach naraz, w tym jednej w rozmiarze telefonu w pionie.
```

### Etap 3. Pokój, który się nie sypie

Wydany 27.12.2026 w wersji 1.6.0: [raport 44](raporty/44.md).

**Efekt:** zerwania, powroty, duch w konkursie, reakcje, rewanż.

**Odbiór:**

- Tryb samolotowy w locie: skok się kończy i wynik dochodzi po powrocie sieci.
- Zablokowany telefon i zamknięta karta: wracasz do tego samego pokoju.
- Gospodarz wychodzi, konkurs trwa.
- We własnej kolejce włączasz ducha prowadzącego.
- „Rewanż” startuje bez nowego linku.

```text
Halny online, etap 3: pokój odporny na życie. Przeczytaj docs/PLAN-ONLINE.md (sekcje 2-5, 12) i raporty z etapów 1-2.

Zbuduj: powrót po zerwaniu według zasad z sekcji 4 (20 s przed startem, 30 s na dosłanie ruchów, dwa zielone światła), przejęcie roli gospodarza, sprawdzanie zegara skoku, ducha prowadzącego albo wybranej osoby we własnej kolejce, trzy reakcje bez czatu, „Skaczesz następny” z dźwiękiem, niegasnący ekran, rewanż w tym samym pokoju.

Napisz testy na każdy przypadek zerwania, także z opóźnioną i gubiącą siecią. Zgadzam się na wydanie pod halny.smakuwa.com.

Odbiór: punkty z etapu 3 w planie. Przygotuj mi krótką listę, co mam zrobić na telefonie, żeby to sprawdzić.
```

### Etap 4. Płynność i waga

Wydany 27.12.2026 w wersji 1.7.0: raporty [46](raporty/46.md) i [47](raporty/47.md). Pobieranie do menu to 5,9 MB. Liczba klatek czeka na pomiar Adama, więc pierwszy punkt odbioru jest otwarty.

**Efekt:** gra rusza szybciej i trzyma płynność na telefonie i słabym laptopie.

**Odbiór:**

- „Zmierz płynność”: iPhone co najmniej 30 FPS, Mac 60.
- Do menu najwyżej 8 MB.
- Na Macu obraz wygląda tak samo jak przedtem.

```text
Halny online, etap 4: płynność i waga. Przeczytaj docs/PLAN-ONLINE.md (sekcja 11), docs/POMIAR.md, docs/STAN.md i docs/PULAPKI.md. Moje pomiary: [wklej wyniki z iPhone'a, Maca i innych urządzeń].

Zejdź z pobieraniem do menu z 12,3 do 8 MB i popraw płynność tam, gdzie pomiary pokazują problem. Najpierw pokaż, co ile kosztuje, potem tnij od najdroższego. W pokoju na telefonie sprawdź osobno oglądanie i skok z duchem. Komputer jest ważniejszy niż telefon: wyglądu na Macu nie pogarszaj, porównaj zrzuty przed i po.

Odbiór: punkty z etapu 4 w planie. Napisz wprost, czego nie da się sprawdzić bez mojego sprzętu.
```

### Etap 5. Pierwsze wejście i samouczek

Wydany 27.12.2026 w wersji 1.7.0: [raport 49](raporty/49.md). Próby na kimś, kto nie zna gry, jeszcze nie było.

**Efekt:** ktoś, kto nigdy nie grał, po minucie umie skoczyć.

**Odbiór:**

- Dajesz telefon komuś, kto nie zna gry, i nic nie mówisz. Po samouczku ląduje własny skok.
- Samouczek da się pominąć i włączyć ponownie w ustawieniach.
- Dotknięcie wiatru, not i belki na planszy wyniku wyjaśnia je jednym zdaniem.

```text
Halny online, etap 5: pierwsze wejście i samouczek. Przeczytaj docs/PLAN-ONLINE.md (sekcja 5), docs/WYMAGANIA.md i raporty z poprzednich etapów.

Zbuduj samouczek z trzech prawdziwych skoków (wybicie, lot, lądowanie), w których resztę robi src/core/pilot.js, osobno dla klawiatury, myszy i palca. Po każdym skoku jedno zdanie, co poszło nie tak i ile kosztowało. Do tego wyjaśnienia liczb po dotknięciu na planszy wyniku. Grafika jak w reszcie gry, bez nowych stylów.

Najpierw pokaż mi zrzuty samouczka na komputerze i telefonie, potem dokończ.

Odbiór: punkty z etapu 5 w planie.
```

### Etap 6. Konta

**Efekt:** te same rekordy i ustawienia na wszystkich urządzeniach. Sama tabela rekordów działa od etapu 2, tu dostaje właścicieli.

**Odbiór:**

- Zakładasz konto kodem z maila, stary zapis się przenosi.
- Na drugim urządzeniu widzisz te same rekordy.
- Pobierasz swoje dane i usuwasz konto, po czym znika z tabeli.
- Bez konta wszystko działa jak dotąd.

**Twój ruch:** plan Cloudflare za 5 USD miesięcznie (bez niego maile idą tylko na twoje adresy) i decyzja, kto jest administratorem danych.

```text
Halny online, etap 6: konta i rekordy. Przeczytaj docs/PLAN-ONLINE.md (sekcje 4, 6, 7, 12) i raporty z poprzednich etapów. Administrator danych: [ja prywatnie / firma, nazwa].

Zbuduj logowanie kodem z maila i przez Google, bez haseł, na sprawdzonej bibliotece zamiast własnych zabezpieczeń. Baza D1 z obszarem „eu” ustawionym przy zakładaniu, osobna baza testowa. Pytanie o konto dopiero po rekordzie albo wygranej, wiek 16+. Przeniesienie zapisu z przeglądarki z podglądem i kopią, łączenie dwóch urządzeń, pobranie danych i usunięcie konta. Rekordy globalne z etapu 2, dotąd przypięte do przeglądarki, przechodzą na konto. Lista posiadanych rzeczy na serwerze, na razie pusta.

Zgadzam się na założenie baz i na plan płatny za 5 USD miesięcznie, resztę wydatków uzgodnij ze mną. Na koniec przejrzyj całość pod kątem bezpieczeństwa.

Odbiór: punkty z etapu 6 w planie.
```

### Etap językowy. Sześć języków i dokumentacja po angielsku

Dopisany na życzenie Adama 26.12.2026. Idzie jako ostatni przed publicznym startem, tak zdecydował tego samego dnia: najpierw cały tryb online, potem tłumaczymy wszystko naraz.

**Efekt:** gra mówi po angielsku, polsku, niemiecku, norwesku, fińsku i czesku, a dokumentacja projektu jest po angielsku.

**Odbiór:**

- Nowy gracz widzi grę po angielsku.
- Język zmieniasz selektorem na dole ekranu startowego, bez przeładowania, i wybór się zapisuje.
- W żadnym z sześciu języków nic się nie ucina ani nie nachodzi, na komputerze i na telefonie w pionie.
- Nie ma ani jednego napisu, który został po polsku w innym języku.
- Cała dokumentacja w repozytorium jest po angielsku, a linki między plikami działają.

**Twój ruch:** wybór selektora ze zrzutów.

```text
Halny, etap językowy: sześć języków i dokumentacja po angielsku (repo ogwerset/halny). Przeczytaj docs/STAN.md, docs/PLAN-ONLINE.md (sekcja 12), docs/INTERFEJSY.md, docs/PULAPKI.md i raporty z poprzednich etapów.

A. Języki w grze:
1. Domyślny jest angielski. Do tego polski, niemiecki, norweski (bokmål), fiński i czeski.
2. Wszystkie napisy przenieś do słowników, po jednym pliku na język, także te z src/core (nazwy skoczni i miejsc, gotowe wiatry, figury, przyczyny upadku), te rysowane na canvasie (tablice, plastrony) i te z multiplayera, które od etapu 2 leżą w jednym pliku. Zapisy gracza trzymają id, a nie przetłumaczone nazwy. Nazwy własne skoczni zostają.
3. Selektor języka na dole ekranu startowego, w stylu reszty startu i menu (ui/start.css, ui/plakat.css). Pokaż mi 2-3 wersje na zrzutach z komputera i telefonu w pionie i poczekaj na mój wybór. Zmiana działa od razu i się zapisuje.
4. Słownictwo ma być z transmisji skoków w danym kraju (np. K-point, Anlauf, tilløp, vauhti, nájezd), a nie dosłownym tłumaczeniem z polskiego. Sprawdź je w wynikach i regulaminach, a czego nie jesteś pewien, wypisz mi.
5. Liczby, przecinek i kropka dziesiętna, liczba mnoga i <html lang> według języka.
6. Test pilnuje, że każdy język ma wszystkie klucze i że w innym języku nie został polski napis. Narzędzia i testy, które dziś szukają polskich napisów, mają szukać kluczy.

B. Dokumentacja: cała po angielsku (README, docs, raporty, archiwum), z poprawionymi linkami i nazwami plików. Rozmowa ze mną dalej po polsku.

Fizyki, klawiatury i myszy nie zmieniaj. Odbiór: punkty z etapu językowego w docs/PLAN-ONLINE.md, sekcja 12. Sprawdź każdy język na komputerze i na telefonie w pionie, zanim mi pokażesz.
```

### Etap 7. Publiczny start

**Efekt:** link, który możesz wrzucić publicznie.

**Odbiór:**

- Gra działa pod własną domeną, link w komunikatorze ma obrazek i opis.
- Regulamin i polityka prywatności są w stopce menu.
- Wyłączasz serwer testowy i w 15 minut dostajesz maila.
- 200 sztucznych graczy naraz nie psuje pokoi.
- Nazwiska zawodników są takie, jak zdecydowałeś.

**Twój ruch:** domena, decyzja o nazwiskach, prawnik do punktów 1-3 z sekcji 9.

```text
Halny online, etap 7: publiczny start. Przeczytaj docs/PLAN-ONLINE.md (sekcje 6, 7, 9, 12) i raporty z poprzednich etapów. Domena: [adres]. Nazwiska: [zmyślone / zostają].

Zrób: podpięcie domeny, 23 nowe nazwiska do mojego wyboru (sprawdź, czy nie należą do prawdziwych skoczków), sprawdzenie marek na bandach, projekt regulaminu i polityki prywatności dla prawnika, filtr imion i „zgłoś”, obrazek i opis linku, monitoring ze sztucznym graczem i mailem, alert kosztów, cotygodniową kopię bazy z próbą odtworzenia, test obciążenia na 200 graczy i instrukcję „co robić, gdy padnie” na jedną stronę.

Pokaż mi listę wszystkiego, co czeka na moją decyzję, zanim wydasz publicznie.

Odbiór: punkty z etapu 7 w planie.
```

### Etap 8. Skok dnia

**Kiedy:** po publicznym starcie, niezależnie od liczby graczy. To powód, żeby wracać, gdy znajomych nie ma.

**Odbiór:**

- Codziennie nowa skocznia i wiatr, te same dla wszystkich, trzy próby.
- W tabeli widzisz swoje miejsce i osobę tuż przed tobą, z duchem do włączenia.
- Czwarta próba nie przechodzi, także po odświeżeniu strony.

```text
Halny online, etap 8: Skok dnia. Przeczytaj docs/PLAN-ONLINE.md (sekcje 3, 4, 12) i raporty z poprzednich etapów.

Zbuduj Skok dnia z istniejących klocków: jedna skocznia i jeden wiatr na dobę czasu polskiego, trzy próby na konto, osobna tabela dla prostego i trudnego sterowania, duch osoby tuż nad tobą, wczorajsze podium. Próba liczy się od ruszenia z belki, także gdy ktoś zerwie połączenie. Skoki sprawdza serwer. W menu jeden pas, bez nowych stylów.

Odbiór: punkty z etapu 8 w planie. Policz też różnicę median między klawiaturą, myszą i palcem i powiedz, czy trzeba dzielić tabele.
```

### Etap 9. Sklep z wyglądem

**Kiedy:** po przekroczeniu progu z sekcji 8.

**Odbiór:**

- Kupujesz kask BLIK-iem w trybie testowym, widać go u innych w pokoju.
- Zwrot jednym przyciskiem zabiera rzecz i oddaje pieniądze.
- Ten sam zapis ruchów daje ten sam wynik w darmowym i płatnym stroju.

```text
Halny online, etap 9: sklep z wyglądem. Przeczytaj docs/PLAN-ONLINE.md (sekcje 7-9, 12) i raporty z poprzednich etapów. Sprzedawca: [kto]. Pośrednik: [Stripe Managed Payments / Paddle].

Najpierw sprawdź u źródła aktualne opłaty, czy pośrednik przyjmuje gry i co dziś mówi polskie prawo o odstąpieniu od umowy. Potem zbuduj zakup kasków, gogli, nart i strojów za złotówki, bez monet i losowania, od 16 lat, ze zwrotem w 14 dni jednym przyciskiem. Zakup potwierdza serwer, nie przeglądarka. To, co dziś darmowe, zostaje darmowe. Test ma pilnować, że żadna rzecz nie zmienia skoku.

Wszystko w trybie testowym. Prawdziwe płatności włączam sam.

Odbiór: punkty z etapu 9 w planie.
```

### Etap 10. Reklamy

**Kiedy:** razem ze sklepem albo po nim, gdy Google przyjmie wniosek.

**Odbiór:**

- Reklama pojawia się tylko po konkursie, najwyżej raz na 5 minut, nigdy przed pierwszym skokiem.
- Odmowa zgody nie blokuje gry.
- Kto coś kupił, reklam nie widzi.

```text
Halny online, etap 10: reklamy. Przeczytaj docs/PLAN-ONLINE.md (sekcje 8, 9, 12). Stan wniosku do Google: [przyjęty / odrzucony / w toku].

Sprawdź u źródła aktualne zasady H5 Games Ads i okna zgody. Zbuduj jedno miejsce na reklamę po zakończonym konkursie, z limitem raz na 5 minut, certyfikowanym oknem zgody i wyłączeniem dla kupujących. Reklama nie może spowolnić skoku ani zatrzymać pokoju innym. Jeśli Google odmówił, porównaj CrazyGames i inne portale i zaproponuj jeden.

Odbiór: punkty z etapu 10 w planie.
```

### Etap 11. Aplikacje w sklepach

**Kiedy:** gdy ludzie wracają na telefonie i sklep działa.

**Odbiór:** aplikacja z TestFlight i z testów Google Play loguje na to samo konto i gra w tym samym pokoju co strona.

```text
Halny online, etap 11: aplikacje na telefon. Przeczytaj docs/PLAN-ONLINE.md (sekcje 8, 9, 12) i raporty z poprzednich etapów.

Sprawdź u źródła aktualne zasady App Store i Google Play. Zaproponuj, co aplikacja daje ponad stronę (powiadomienie o konkursie, gra bez sieci, wibracje), żeby Apple nie odrzucił jej jako opakowanej strony. Po mojej zgodzie zbuduj obie wersje z zakupami przez sklepy, logowaniem Apple i usuwaniem konta. Opłaty 99 USD rocznie i 25 USD jednorazowo płacę sam.

Odbiór: punkty z etapu 11 w planie.
```

## 13. Czego świadomie nie robimy na start

- Wyzwań wysyłanych linkiem i przycisku „Wyzwij”.
- Publicznej listy pokoi, losowych rywali i lig.
- Czatu tekstowego i głosowego.
- Więcej niż dwóch serii. Puchar online też był na tej liście, dziś jest w kolejce jako „wieczór z kilku skoczni”.
- Arcade i Końca Świata w pokojach.
- Haseł, logowania przez Facebooka i listy znajomych.
- Metrów za pieniądze, monet, skrzynek, karnetów i abonamentu.
- Reklam, sklepu i aplikacji przed progiem z sekcji 8.
- Nagród pieniężnych.

## 14. Założenia do poprawienia

- 20 minut gry i 4 skoki online na osobę dziennie.
- Domyślnie 4 miejsca i Krucza Grań.
- Próg zarabiania: 1000 graczy dziennie przez dwa tygodnie, co piąty wraca w ciągu 7 dni.
- Konto od 16 lat.
- Na start `halny.smakuwa.com`.
- Nazwiska zmieniamy przed publicznym startem.
