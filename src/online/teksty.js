// Wszystkie napisy trybu multiplayer w jednym miejscu. Serwer wysyla tylko id, a zdania powstaja tutaj, wiec tlumaczenie nie rusza reszty kodu.
const much = (n, one, few, many) => (n === 1 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? few : many);

export const T = {
  title: 'Multiplayer', about: 'Konkurs na żywo dla 2-8 osób. Każdy skacze u siebie, a reszta ogląda jego skok.',
  name: 'Twoje imię', namePlace: 'jak Cię podpisać', country: 'Kraj', create: 'Stwórz pokój', code: 'Kod pokoju', codePlace: 'np. KR7TA', join: 'Dołącz', back: 'Wróć', haveCode: 'Masz kod od znajomego?',
  invites: (who) => (who ? `${who} zaprasza na konkurs` : 'Zaproszenie na konkurs'), inviteAbout: (hill, people, seats) => `${hill}, w pokoju ${people} z ${seats} miejsc.`, inviteRuns: (hill) => `${hill}, konkurs już trwa. Obejrzysz go na żywo, a skaczesz w następnym.`, enter: 'Wchodzę', practice: 'Najpierw poćwiczę', asking: 'Sprawdzam pokój',
  joining: 'Łączę z pokojem', lost: 'Zerwane połączenie, łączę ponownie', found: 'Połączenie wróciło',
  room: 'Pokój', copy: 'Kopiuj link', send: 'Wyślij link', copied: 'Link skopiowany', copyFail: (link) => `Skopiuj ręcznie: ${link}`, invite: (code) => `Wpadaj na konkurs w Halnym, pokój ${code}`,
  people: 'Zawodnicy', host: 'gospodarz', you: 'Ty', computer: 'Komputer', state: { ready: 'gotowe', loading: 'wczytuje skocznię', off: 'zerwane połączenie' }, by: { key: 'klawiatura', mouse: 'mysz', touch: 'telefon' },
  terms: 'Warunki', hill: 'Skocznia', seats: 'Miejsca', control: 'Sterowanie', controls: { simple: 'Proste', hard: 'Trudne' }, wind: 'Wiatr', winds: { auto: 'Automat', own: 'Własny' }, setWind: 'Ustaw wiatr',
  hints: { hill: 'Ta sama dla wszystkich', seats: 'Wolne miejsca zajmie komputer', control: { simple: 'Wszyscy równoważą tylko w przód i w tył', hard: 'Wszyscy równoważą też na boki' }, wind: { auto: 'Losuje się na każdą serię, taki sam dla wszystkich', own: 'Twój wiatr z edytora, taki sam dla wszystkich' }, setWind: 'Otwiera edytor wiatru' },
  rules: ['Każdy skacze dwa razy. W drugiej serii ostatni rusza pierwszy.', 'Wiatr i belka są w serii takie same dla wszystkich.', 'Na zielonym masz 10 sekund, żeby ruszyć. Drugie przegapione zielone to 0 punktów.', 'Kto straci połączenie przed skokiem, ma 20 sekund na powrót, a potem raz skacze na końcu.'],
  start: 'Start', waitHost: (who) => `Zaczyna ${who}`, waiting: 'Czekamy na gospodarza',
  list: 'lista startowa', bib: (n) => `Masz numer ${n}`, begins: (s) => `Pierwszy skok za ${s} s.`, begin: 'Zaczynamy', half: 'po 1. serii', place: (n) => `${n}. miejsce`, halfSub: (s, gap) => `${gap ? `Do prowadzenia brakuje ${gap} pkt.` : 'Prowadzisz i skaczesz na końcu.'} Druga seria za ${s} s.`, second: 'Druga seria', leave: 'Wyjdź',
  podium: 'podium', results: 'wyniki końcowe', won: 'Wygrywasz!', wonBy: (gap) => `Przewaga nad drugim: ${gap} pkt.`, lostBy: (gap) => `Do zwycięstwa zabrakło ${gap} pkt.`, full: 'Pełne wyniki', again: 'Następny konkurs', tie: 'Tyle samo punktów co drugi zawodnik.',
  round: (n) => `${n}. seria`, soon: (n) => (n === 1 ? 'Skaczesz następny' : `Skaczesz za ${n} ${much(n, 'skok', 'skoki', 'skoków')}`), doneRound: 'Twój skok w tej serii oddany', now: 'Twój skok', guest: 'Oglądasz, skaczesz w następnym', guestTitle: 'Oglądasz', guestSub: (s) => `Skaczesz w następnym konkursie. ${s}`, guestHalf: (s) => `Druga seria za ${s} s.`, wonWho: (who) => `Wygrywa ${who}`,
  first: 'Skaczesz pierwszy', again2: 'Zielone zgasło. Masz jeszcze jedno, ostatnie', waits: (s) => `Czekamy na powrót, ${s} s`, stops: 'Przerwa w połączeniu', moved: 'Nie było Cię za długo, skaczesz na końcu kolejki',
  cheers: { trabka: 'Trąbka', brawa: 'Brawa', ooo: 'Ooo!' }, cheered: (who, what) => `${who}: ${what}`,
  ghost: 'Duch', noGhost: 'Bez ducha', ghostLead: 'Duch: lider', ghostOf: (who) => `Duch: ${who}`, ghostNone: 'Ducha włączysz, gdy ktoś już skoczy',
  counting: 'Liczymy', countingSub: 'Serwer sprawdza skok.', offline: 'Brak połączenia', offlineSub: 'Skok jest zapisany. Wynik dojdzie, gdy wróci sieć.', next: 'Czekaj na następny skok',
  ask: 'Wyjść z pokoju?', askSub: 'Za skoki, których nie oddasz, będzie 0 punktów. Reszta skacze dalej.', stay: 'Zostaję', go: 'Wychodzę',
  lostJump: 'Ten skok przepadł razem z połączeniem', newHost: 'Teraz Ty prowadzisz pokój',
  why: { brak: 'Nie ma takiego pokoju. Sprawdź kod.', kod: 'Kod ma 5 znaków, bez O, I, Q, V, zera i jedynki.', pelny: 'W tym pokoju nie ma już wolnych miejsc.', wersja: 'Pokój gra na innej wersji Halnego. Odśwież stronę.', siec: 'Nie ma połączenia z serwerem. Sprawdź internet.', poza: 'Multiplayer działa na halny.smakuwa.com', okno: 'Ten pokój otworzył się w drugim oknie.', zajete: 'Nie udało się założyć pokoju. Spróbuj jeszcze raz.', koniec: 'Pokój został zamknięty.', klucz: 'Przeglądarka nie zapisuje danych gry. Wyłącz tryb prywatny.' },
  // rekordy wszystkich graczy
  records: 'Rekordy', recordsOpen: 'Rekordy graczy', players: (n) => (n ? `${n} ${much(n, 'gracz', 'graczy', 'graczy')}` : ''), loading: 'Wczytuję tabelę', noTable: 'Nie ma połączenia z tabelą rekordów.', empty: 'Nikt tu jeszcze nie skakał. Pierwszy ustany skok w treningu prowadzi.', sign: 'Podpisz się', signHint: 'Bez imienia inni widzą „Gracz”.', gate: (n) => `belka ${n}`, windNow: (v) => `wiatr ${v} m/s`,
  tableSoon: 'Tabela graczy ruszy wkrótce. Do tego czasu rekordy zapisują się w tej przeglądarce.', recordsRule: 'Do tabeli wchodzą ustane skoki z treningu i z pokoju, w pogodzie skoczni i ze zwykłą fizyką. Każdy skok przelicza serwer.', roomRecord: (n) => `Twój rekord w tabeli graczy, ${n}. miejsce`,
  world: {
    checking: 'Sprawdzam skok w tabeli graczy', place: (n) => `${n}. miejsce w tabeli graczy`, best: (d, n) => `Twój najlepszy w tabeli graczy: ${d} m, ${n}. miejsce`,
    local: { wiatr: 'Własny wiatr: rekord tylko u Ciebie', arcade: 'Fizyka arcade: rekord tylko u Ciebie', pomoc: 'Zmieniona pomoc: rekord tylko u Ciebie', siec: 'Bez połączenia: rekord tylko u Ciebie', baza: 'Tabela graczy ruszy wkrótce, na razie rekord tylko u Ciebie', pauza: 'Skok z pauzą: rekord tylko u Ciebie' },
    no: { wolno: 'Gra szła wolniej niż zegar, skok nie wchodzi do tabeli graczy', wersja: 'Odśwież stronę, tabela graczy liczy już na nowszej wersji gry', zle: 'Skok nie wchodzi do tabeli graczy' },
  },
  voids: { bad: ['Skok nieuznany, 0 punktów', 'Zapis ruchów nie zgadza się z tym, co przyszło na żywo.'], slow: ['Skok nieuznany, 0 punktów', 'Gra szła wolniej niż zegar. Zmniejsz jakość obrazu w ustawieniach.'], quit: ['Skok przerwany, 0 punktów', 'Połączenie zniknęło w trakcie skoku i nie wróciło przez 30 sekund.'], gone: ['Skok przepadł, 0 punktów', 'Połączenie nie wróciło na czas.'], late: ['Czas minął, 0 punktów', 'Dwa razy zgasło zielone. Rusz, zanim zgaśnie.'] },
};
