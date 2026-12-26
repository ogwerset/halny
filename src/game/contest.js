// Konkurs i puchar na ekranie: kto teraz skacze, co widac, tabele. Zasady i wyniki sa w core/competition.js.
import { cupHills } from '../core/hills.js';
import { flyOut } from '../core/pilot.js';
import { createCompetition, cupRanking, current, distanceToLead, finishRound, forfeit as noStart, advance, isHighlight, leader, placeOf, playRival, ranking, restoreCompetition, rivalPilot, saveCompetition, scoreCup, startTime, submitPlayer, windSource, FINALISTS, RIVALS } from '../core/competition.js';
import { factors } from '../core/scoring.js';
import { lookOf } from './looks.js';
import { COUNTRIES } from './countries.js';
import { modeOf } from './store.js';
import { forceOf, num, signed, VOID, windClass } from './ui/dom.js';

const RESULT_TIME = 1.6; // s, tyle wisi wynik rywala

export function createContest({ save, store, ui, audio, begin, watch, menu, table, reach, moveFrom, seed }) {
  let comp = null, hill = null, final = false, cup = false, seenRound = 1, timer = 0, last = null, shown = null; // shown: belka, ktora gracz widzial ostatnio
  const me = () => comp.entries.at(-1);

  function open(next, isCup) {
    final = false; comp = next; hill = comp.hill; cup = isCup; last = null; shown = comp.gate;
    seenRound = comp.round === 2 && comp.index === 0 ? 1 : comp.round;
    if (comp.round === 1 && comp.index === 0) opening(); else turn();
  }
  /** Wiatr z edytora, jesli gracz go wlaczyl: w konkursie i w pucharze ten sam dla calej stawki. */
  const own = () => (save.wind.on ? { custom: structuredClone(save.wind) } : {});
  const start = (onHill) => open(createCompetition(onHill, save, seed(), { ...own(), arcade: modeOf(save).arcade }), false);
  /** Kalendarz tego pucharu: skocznie w kolejnosci, w jakiej wybral je gracz. */
  const calendar = () => cupHills(save.cup);
  /** Kolejny konkurs pucharu albo ten, ktory gracz przerwal w polowie. */
  function startCup(hills) {
    // caly puchar idzie w fizyce, w ktorej sie zaczal, bo rywale skacza tak samo
    save.cup ??= { round: 0, points: {}, log: [], hills: [...(hills ?? save.cupHills)], ...(modeOf(save).arcade ? { arcade: true } : {}) };
    if (save.cup.round >= calendar().length) { cup = true; return season(); } // ktos wyszedl tuz po ostatnim konkursie, zanim zobaczyl podium pucharu
    const onHill = calendar()[save.cup.round];
    reach(onHill, () => enter(onHill));
  }
  function enter(onHill) {
    const next = save.cup.comp ? restoreCompetition(onHill, save, save.cup.comp, save.cup.points) : createCompetition(onHill, save, seed(), { ...own(), arcade: !!save.cup.arcade, cup: save.cup.points }), quit = save.cup.comp?.started;
    keep(next); open(next, true);
    if (quit) ui.toast('Przerwany skok: 0 punktów');
    else if (!!save.cup.arcade !== modeOf(save).arcade) ui.toast(save.cup.arcade ? 'Ten puchar idzie w trybie Arcade' : 'Ten puchar idzie w trybie Symulacja');
  }
  /** Od nowa: ten konkurs od listy startowej albo (whole) caly puchar na tych samych skoczniach. */
  function again(whole) { if (!cup && !whole) return start(hill); const same = cupHills(save.cup).map((h) => h.id); if (whole) save.cup = null; else save.cup.comp = null; startCup(same); }
  function keep(next = comp, started = false) { save.cup.comp = saveCompetition(next, started); store(); }
  /** Gracz ruszyl z belki. Od teraz wyjscie z pucharu kosztuje ten skok. */
  function started() { if (cup) keep(comp, true); }

  // --- kolejka ---
  function turn() {
    if (comp.finished || comp.round > seenRound) return standings();
    const entry = current(comp);
    if (entry.player) return news(begin(comp.wind, comp.gate, startTime(comp), entry, clocks(), { pro: modeOf(save).pro, arcade: !!comp.arcade }));
    if (final || save.rivals === 'all' || (save.rivals === 'best' && isHighlight(comp))) return showRival(entry);
    // skok liczy sie tak samo, tylko go nie widac
    playRival(comp); turn();
  }
  /** Jury ruszylo belke, odkad gracz ja ostatnio widzial. */
  function news() {
    if (comp.gate !== shown) { ui.toast(`Jury ${comp.gate < shown ? 'obniża' : 'podnosi'} belkę na ${comp.gate}`, 3); moveFrom(shown); }
    shown = comp.gate;
  }
  /** Czolowka po skoku entry, licza sie tylko ci, ktorzy maja tyle samo skokow; kto jest dalej niz trzeci, dostaje wlasny wiersz. */
  function top(entry) {
    const all = ranking(comp).filter((e) => e.jumps.length === entry.jumps.length).map((e) => ({ place: placeOf(comp, e), name: e.name, country: e.country, total: e.total, now: e === entry, me: e.player }));
    return all.length > 1 ? all.filter((e, i) => i < 3 || e.now || e.me) : null;
  }
  /** Skoki zawodnika z miejscem, jakie kazdy z nich daje w swojej serii: tak pisala je transmisja pod nazwiskiem. */
  const leaps = (e) => e.jumps.map((j, n) => ({ distance: j.distance, void: j.void ?? (j.quit ? 'quit' : null), place: 1 + comp.entries.filter((o) => o.jumps[n] && o.jumps[n].total > j.total).length }));
  /** Punkty i miejsca w pucharze przed tym konkursem: { id: { points, place } } albo null przed pierwszym. */
  function table0() {
    if (!cup || !save.cup.round || comp.scored) return comp?.cupBefore ?? null;
    const all = cupRanking(save.cup, save); return comp.cupBefore = Object.fromEntries(all.map((e) => [e.id, { points: e.points, place: 1 + all.filter((o) => o.points > e.points).length }]));
  }
  /** Co zegary pisza na belce przed skokiem: ile trzeba do prowadzenia, a pod nazwiskiem pierwszy skok albo miejsce w pucharze. */
  const clocks = (e = current(comp)) => ({ hill, round: comp.round, gate: comp.gate, goal: distanceToLead(comp), first: leader(comp), before: leaps(e)[0], season: table0()?.[e.id] });
  function showRival(entry) {
    const full = isHighlight(comp) && !hill.giant;
    ui.tv.jumper(entry, { ...clocks(), short: !full });
    timer = 0; last = null;
    // upadek dopiero na odjezdzie tez trzeba zobaczyc, zanim pojawi sie wynik
    watch(rivalPilot(comp), { gate: comp.gate, look: { ...COUNTRIES[entry.country], country: entry.country, id: entry.id }, bib: entry.bib, yellow: entry.yellow, full, falls: !!flyOut(rivalPilot(comp)).fall, goal: distanceToLead(comp) });
    news();
  }
  /** Rywal wyladowal i juz widac, czy ustal: zapisz i pokaz wynik, po chwili nastepny. */
  function rivalDone(dt) {
    if (!last) {
      const entry = current(comp), r = playRival(comp);
      last = { entry, r };
      const place = placeOf(comp, entry), best = top(entry);
      ui.tv.result(r, { place, total: entry.total, top: best, leaps: leaps(entry) }); audio.event({ type: 'verdict', first: place === 1 && !!best && !r.fall, mine: false });
    }
    if ((timer += dt) > RESULT_TIME) turn();
  }
  /** Spacja: nastepny zawodnik od razu. */
  function skip() {
    if (!last) { const entry = current(comp), r = playRival(comp); ui.toast(`${entry.name}: ${num(r.distance)} m, ${placeOf(comp, entry)}. miejsce`); }
    turn();
  }
  /** Przytrzymana spacja: prosto do kolejki gracza albo do tabeli. */
  function skipAll() { finishRound(comp, seenRound); turn(); }

  /** Wynik gracza dla karty po skoku. */
  const submit = (jump) => tally(() => submitPlayer(comp, jump));
  function tally(jumped) {
    const { round } = comp, r = jumped();
    if (cup) keep();
    const left = comp.round === round && !comp.finished ? comp.order.length - comp.index : 0;
    return { r, shown: { place: placeOf(comp, me()), total: me().total, top: top(me()), leaps: leaps(me()) }, note: left ? `Do końca serii: ${left}` : 'Koniec serii', next: left ? 'Dalej' : 'Wyniki' };
  }

  // --- plansze: czolowka, lista, przerwa, podium, wyniki, klasyfikacja ---
  const where = () => (cup ? `Puchar, konkurs ${save.cup.round + 1 - (comp.scored ? 1 : 0)} z ${calendar().length}` : 'Konkurs');
  /** Kalendarz pucharu. Zwyciezcow pisze log w zapisie, starszy zapis go nie ma, wiec tam zostaje sama kolejnosc. */
  const days = (now = -1) => calendar().map((h, i) => { const done = save.cup.log?.find((d) => d.hill === h.id); return { name: h.name, size: `K ${h.K}`, now: i === now, first: done && { name: done.first === 'player' ? save.name : RIVALS.find((r) => r.id === done.first)?.name ?? '', country: done.first === 'player' ? save.country : RIVALS.find((r) => r.id === done.first)?.country }, mine: done?.me }; });
  function opening() {
    table();
    const { sky, flakes, masts } = lookOf(hill), wind = comp.day ?? comp.wind, blow = Math.round((wind.gateMean ?? wind.mean) * 10) / 10, force = forceOf(wind);
    const weather = [masts ? 'przy światłach' : 'za dnia', ...(flakes > 300 ? ['pada śnieg'] : sky.stars > 0.5 ? ['bezchmurnie'] : []), force ? `<b class="${windClass(force)}">Własny wiatr</b>` : `wiatr ${blow ? `${num(Math.abs(blow))} m/s ${blow > 0 ? 'pod narty' : 'w plecy'}` : 'cichy'}`];
    ui.board('opening', { label: where(), hill, facts: [`K ${hill.K}`, `HS ${hill.HS}`, `Belka ${comp.gate}`], weather, days: cup ? days(save.cup.round) : null }, { next: startList, jumps: turn, menu });
  }
  function startList() {
    const before = table0(), rows = comp.order.map((e) => ({ ...e, place: e.bib, ...(before && { points: before[e.id].points, standing: before[e.id].points ? before[e.id].place : 0 }) })), f = factors(hill);
    ui.board('start', { hill: hill.name, state: 'lista startowa', title: `Masz numer ${me().bib}`, sub: `Do drugiej serii wchodzi ${FINALISTS}. Metr wiatru: pod narty ${num(-f.head)}, w plecy ${signed(f.tail)} pkt.` }, rows, { next: turn, menu });
  }
  function standings() {
    table();
    const place = placeOf(comp, me()), all = ranking(comp), rows = all.map((e) => ({ ...e, place: placeOf(comp, e), jumps: leaps(e), yellow: false }));
    if (!comp.finished) {
      const out = !comp.order.includes(me()), go = () => { seenRound = comp.round; turn(); }, end = () => { advance(comp); seenRound = comp.round; standings(); }, last = rows[comp.order.length - 1];
      const sub = out ? `Do awansu zabrakło ${num(last.total - me().total)} pkt.` : place === 1 ? 'Prowadzisz i skaczesz ostatni.' : `Do prowadzenia brakuje ${num(rows[0].total - me().total)} pkt.`;
      return ui.board('half', { hill: hill.name, state: 'po 1. serii', title: `${place}. miejsce`, sub }, rows, comp.order.length, [['next', out ? 'Wyniki końcowe' : 'Druga seria'], ...(out ? [['watch', 'Oglądaj finał']] : []), ['menu', 'Menu']], { next: out ? end : go, watch: () => { final = true; go(); }, menu });
    }
    if (cup && !comp.scored) { table0(); comp.scored = true; scoreCup(save.cup, comp); (save.cup.log ??= []).push({ hill: hill.id, first: all[0].id, me: place }); store(); }
    if (place === 1) audio.play('chime');
    const gap = Math.abs(me().total - all[place === 1 ? 1 : 0].total), title = place === 1 ? 'Wygrywasz!' : `${place}. miejsce`, sub = me().jumps.length < 2 ? 'Bez drugiej serii.' : place === 1 ? `Przewaga nad drugim: ${num(gap)} pkt.` : `Do zwycięstwa zabrakło ${num(gap)} pkt.`;
    const medal = (e) => ({ ...e, detail: e.jumps.map((j) => (j.void || j.quit ? VOID[j.void ?? 'quit'] : num(j.distance))).join(' i ') + ' m', score: num(e.total) }), low = rows.findIndex((e) => e.player);
    const next = cup ? ['next', 'Klasyfikacja pucharu'] : ['next', 'Jeszcze raz'], on = { next: cup ? cupTable : () => start(hill), menu };
    ui.board('podium', { hill: hill.name, state: 'podium', title, sub }, rows.slice(0, 3).map(medal), low > 2 ? medal(rows[low]) : null, [['next', 'Pełne wyniki'], ['menu', 'Menu']],
      { next: () => ui.board('results', { hill: hill.name, state: 'wyniki końcowe', title, sub }, rows, [next, ['menu', 'Menu']], on), menu });
  }
  /** Klasyfikacja pucharu z miejscami. was: to samo sprzed ostatniego konkursu. */
  function ranked(was) {
    const all = cupRanking(save.cup, save);
    return all.map((e) => { const place = 1 + all.filter((o) => o.points > e.points).length; return { ...e, place, yellow: e.points === all[0].points, won: e.points - (was?.[e.id].points ?? 0), moved: was ? was[e.id].place - place : 0 }; });
  }
  function cupTable() {
    const rows = ranked(comp.cupBefore), mine = rows.find((e) => e.player), { round } = save.cup, days = calendar(), over = round >= days.length, behind = rows[0].points - mine.points;
    const sub = `${behind ? `Do lidera ${behind} pkt.` : 'Prowadzisz w pucharze.'} ${over ? 'To był ostatni konkurs.' : `Dalej: ${days[round].name}.`}`;
    ui.board('standings', { hill: 'Puchar', state: `po ${round} z ${days.length} konkursów`, title: `${mine.place}. miejsce w pucharze`, sub }, rows.filter((e) => e.points || e.player), [['next', over ? 'Podium pucharu' : 'Następny konkurs'], ['menu', 'Menu']], { next: over ? season : () => startCup(), menu });
  }
  /** Koniec pucharu. Zapis znika dopiero tutaj, gdy gracz zobaczyl podium. */
  function season() {
    table();
    const rows = ranked(null).map((e) => ({ ...e, yellow: false, detail: '', score: e.points })), low = rows.findIndex((e) => e.player), mine = rows[low], won = days();
    save.cup = null; store(); if (mine.place === 1) audio.play('chime');
    ui.board('podium', { hill: 'Puchar', state: 'klasyfikacja końcowa', title: mine.place === 1 ? 'Puchar jest Twój!' : `${mine.place}. miejsce w pucharze`, sub: mine.place === 1 ? `Przewaga nad drugim: ${mine.points - rows[1].points} pkt.` : `Masz ${mine.points} pkt, zwycięzca ${rows[0].points}.` }, rows.slice(0, 3), low > 2 ? mine : null, [['next', 'Menu']], { next: menu, menu }, won);
  }
  return {
    start, startCup, again, started, turn, submit, forfeit: () => tally(() => noStart(comp)), skip, skipAll, rivalDone,
    /** Z czego powstal wiatr skoku gracza: idzie do zapisu ruchow. */
    get source() { return windSource(comp); },
    get comp() { return comp; }, get cup() { return cup; },
    /** Skocznia nastepnego konkursu pucharu, gdy ten juz policzony: moze sie szykowac, zanim gracz przeczyta tabele. */
    get ahead() { return (cup && comp?.scored && save.cup && calendar()[save.cup.round]) || null; },
  };
}
