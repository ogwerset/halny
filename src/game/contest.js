// Konkurs i puchar na ekranie: kto teraz skacze, co widac, tabele. Zasady i wyniki sa w core/competition.js.
import { CUP_HILLS } from '../core/hills.js';
import { createCustomWind } from '../core/wind.js';
import { flyOut } from '../core/pilot.js';
import { createCompetition, cupRanking, current, distanceToLead, finishRound, advance, isHighlight, leader, placeOf, playRival, ranking, restoreCompetition, rivalPilot, saveCompetition, scoreCup, startTime, submitPlayer, FINALISTS } from '../core/competition.js';
import { factors } from '../core/scoring.js';
import { COUNTRIES } from './countries.js';
import { modeOf } from './store.js';
import { num } from './ui/dom.js';

const RESULT_TIME = 1.6; // s, tyle wisi wynik rywala

export function createContest({ save, store, ui, audio, begin, watch, menu, table, setHill, seed }) {
  let comp = null, hill = null, final = false, cup = false, seenRound = 1, timer = 0, last = null, shown = null; // shown: belka, ktora gracz widzial ostatnio
  const me = () => comp.entries.at(-1);

  function open(next, isCup) {
    final = false; comp = next; hill = comp.hill; cup = isCup; last = null; shown = comp.gate;
    seenRound = comp.round === 2 && comp.index === 0 ? 1 : comp.round;
    if (comp.round === 1 && comp.index === 0) startList(); else turn();
  }
  /** Zwykly konkurs. Uzywa wiatru z edytora, jesli gracz go wlaczyl. */
  function start(onHill) {
    const n = seed();
    open(createCompetition(onHill, save, n, { ...(save.wind.on ? { wind: createCustomWind(onHill, save.wind, n) } : {}), arcade: modeOf(save).arcade }), false);
  }
  /** Kolejny konkurs pucharu albo ten, ktory gracz przerwal w polowie. */
  function startCup() {
    // caly puchar idzie w fizyce, w ktorej sie zaczal, bo rywale skacza tak samo
    save.cup ??= { round: 0, points: {}, ...(modeOf(save).arcade ? { arcade: true } : {}) };
    const onHill = CUP_HILLS[save.cup.round];
    setHill(onHill);
    const next = save.cup.comp ? restoreCompetition(onHill, save, save.cup.comp, save.cup.points) : createCompetition(onHill, save, seed(), { arcade: !!save.cup.arcade, cup: save.cup.points }), quit = save.cup.comp?.started;
    keep(next); open(next, true);
    if (quit) ui.toast('Przerwany skok: 0 punktów');
    else if (!!save.cup.arcade !== modeOf(save).arcade) ui.toast(save.cup.arcade ? 'Ten puchar idzie w trybie Arcade' : 'Ten puchar idzie w trybie Symulacja');
  }
  /** Od nowa: ten konkurs od listy startowej albo (whole) caly puchar od pierwszej skoczni. */
  function again(whole) { if (!cup && !whole) return start(hill); if (whole) save.cup = null; else save.cup.comp = null; startCup(); }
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
    if (comp.gate !== shown) ui.toast(`Jury ${comp.gate < shown ? 'obniża' : 'podnosi'} belkę: ${shown} → ${comp.gate}`, 3);
    shown = comp.gate;
  }
  /** Czolowka po skoku entry, licza sie tylko ci, ktorzy maja tyle samo skokow; kto jest dalej niz trzeci, dostaje wlasny wiersz. */
  function top(entry) {
    const all = ranking(comp).filter((e) => e.jumps.length === entry.jumps.length).map((e) => ({ place: placeOf(comp, e), name: e.name, country: e.country, total: e.total, now: e === entry }));
    return all.length > 1 ? all.filter((e, i) => i < 3 || e.now).slice(0, 4) : null;
  }
  /** Co zegary pisza na belce przed skokiem. */
  const clocks = () => ({ hill, round: comp.round, gate: comp.gate, goal: distanceToLead(comp), first: leader(comp) });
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
      ui.tv.result(r, { place: placeOf(comp, entry), total: entry.total, top: top(entry) });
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
  function submit(jump) {
    const { round } = comp, r = submitPlayer(comp, jump);
    if (cup) keep();
    const left = comp.round === round && !comp.finished ? comp.order.length - comp.index : 0;
    return { r, shown: { place: placeOf(comp, me()), total: me().total, top: top(me()) }, note: left ? `Do końca serii: ${left}` : 'Koniec serii', next: left ? 'Dalej' : 'Wyniki' };
  }

  // --- tabele ---
  function startList() {
    table();
    const { points } = save.cup ?? {}, wind = comp.day ?? comp.wind, blow = Math.round((wind.gateMean ?? wind.mean) * 10) / 10;
    const rows = comp.order.map((e) => ({ ...e, place: e.bib, detail: '', points: cup && Object.keys(points).length ? `${points[e.id] ?? 0}` : '' }));
    ui.standings({ hill: hill.name, state: 'lista startowa', title: `Twój numer: ${me().bib}`, facts: [['Skocznia', `K ${hill.K}, HS ${hill.HS}`], ['Belka', comp.gate], ['Wiatr', `${blow > 0 ? 'pod narty' : blow < 0 ? 'w plecy' : 'cichy'}${blow ? ` ${num(Math.abs(blow))} m/s` : ''}`], ['Za 1 m/s', `${num(-factors(hill).head)} / +${num(factors(hill).tail)} pkt`]], sub: `Do drugiej serii wchodzi ${FINALISTS} najlepszych.` }, rows, { next: 'Zaczynamy' }, { next: turn, menu });
  }
  function standings() {
    table();
    const place = placeOf(comp, me()), out = comp.round === 2 && !comp.order.includes(me());
    const rows = ranking(comp).map((e) => ({ ...e, place: placeOf(comp, e), detail: e.jumps.map((j) => (j.quit ? 'brak' : num(j.distance))).join(' / '), points: num(e.total), yellow: false }));
    if (!comp.finished) {
      const go = () => { seenRound = comp.round; turn(); }, end = () => { advance(comp); seenRound = comp.round; standings(); };
      return ui.standings({ hill: hill.name, state: 'po 1. serii', title: `${place}. miejsce`, sub: out ? `Do drugiej serii wchodzi ${comp.order.length}. Tym razem bez Ciebie.` : `Do drugiej serii wchodzi ${comp.order.length}, Ty też.` }, rows,
        { next: out ? 'Wyniki końcowe' : 'Druga seria', watch: out ? 'Oglądaj finał' : null }, { next: out ? end : go, watch: () => { final = true; go(); }, menu }, comp.order.length);
    }
    if (cup && !comp.scored) { comp.scored = true; scoreCup(save.cup, comp); store(); }
    if (place === 1) audio.play('chime');
    const best = ranking(comp), gap = Math.abs(me().total - best[place === 1 ? 1 : 0].total);
    ui.standings({ hill: hill.name, state: 'wyniki końcowe', title: place === 1 ? 'Wygrywasz!' : `${place}. miejsce`, sub: me().jumps.length < 2 ? 'Bez drugiej serii.' : place === 1 ? `Przewaga nad drugim: ${num(gap)} pkt.` : `Do zwycięstwa zabrakło ${num(gap)} pkt.` }, rows,
      { next: cup ? 'Klasyfikacja pucharu' : 'Jeszcze raz' }, { next: cup ? cupTable : () => start(hill), menu });
  }
  function cupTable() {
    const { round, points } = save.cup, all = cupRanking(save.cup, save.name), over = round >= CUP_HILLS.length;
    const rows = all.map((e) => ({ ...e, place: 1 + all.filter((o) => o.points > e.points).length, detail: '', yellow: e.points === all[0].points })), place = rows.find((e) => e.player).place;
    if (over) { save.cup = null; store(); }
    const title = over && place === 1 ? 'Puchar jest Twój!' : `${place}. miejsce w pucharze`;
    const sub = over ? 'Koniec sezonu.' : `Masz ${points.player} pkt. Dalej: ${CUP_HILLS[round].name}.`;
    ui.standings({ hill: 'Puchar', state: `po ${round} z ${CUP_HILLS.length} konkursów`, title, sub }, rows, { next: over ? 'Menu' : 'Następny konkurs' }, { next: over ? menu : startCup, menu });
  }
  return {
    start, startCup, again, started, turn, submit, skip, skipAll, rivalDone,
    get comp() { return comp; }, get cup() { return cup; },
  };
}
