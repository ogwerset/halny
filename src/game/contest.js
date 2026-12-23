// Konkurs i puchar na ekranie: kto teraz skacze, co widac, tabele. Zasady i wyniki sa w core/competition.js.
import { CUP_HILLS } from '../core/hills.js';
import { createCustomWind } from '../core/wind.js';
import { flyOut } from '../core/pilot.js';
import { createCompetition, cupRanking, current, distanceToLead, finishRound, advance, isHighlight, leader, placeOf, playRival, ranking, restoreCompetition, rivalPilot, saveCompetition, scoreCup, startTime, submitPlayer, FINALISTS } from '../core/competition.js';
import { CLUBS } from './themes.js';
import { num } from './ui/dom.js';

const RESULT_TIME = 1.6; // s, tyle wisi wynik rywala

export function createContest({ save, store, ui, audio, begin, watch, menu, table, setHill, seed }) {
  let comp = null, hill = null, cup = false, seenRound = 1, timer = 0, last = null;
  const me = () => comp.entries.at(-1);

  function open(next, isCup) {
    comp = next; hill = comp.hill; cup = isCup; last = null;
    seenRound = comp.round === 2 && comp.index === 0 ? 1 : comp.round;
    turn();
  }
  /** Zwykly konkurs. Uzywa wiatru z edytora, jesli gracz go wlaczyl. */
  function start(onHill) {
    const n = seed();
    open(createCompetition(onHill, save, n, save.wind.on ? { wind: createCustomWind(onHill, save.wind, n) } : {}), false);
  }
  /** Kolejny konkurs pucharu albo ten, ktory gracz przerwal w polowie. */
  function startCup() {
    save.cup ??= { round: 0, points: {} };
    const onHill = CUP_HILLS[save.cup.round];
    setHill(onHill);
    const next = save.cup.comp ? restoreCompetition(onHill, save, save.cup.comp) : createCompetition(onHill, save, seed()), quit = save.cup.comp?.started;
    keep(next); open(next, true);
    if (quit) ui.toast('Przerwany skok: 0 punktów');
  }
  function keep(next = comp, started = false) { save.cup.comp = saveCompetition(next, started); store(); }
  /** Gracz ruszyl z belki. Od teraz wyjscie z pucharu kosztuje ten skok. */
  function started() { if (cup) keep(comp, true); }

  // --- kolejka ---
  function turn() {
    if (comp.finished || comp.round > seenRound) return standings();
    const entry = current(comp), first = leader(comp), title = `${hill.name}, seria ${comp.round}`;
    if (!entry.player) return showRival(entry);
    const goal = distanceToLead(comp);
    begin(comp.wind, comp.gate, startTime(comp), title, `Belka ${comp.gate}. ${first ? `Prowadzi ${first.name}: ${num(first.total)}. Do prowadzenia: ${num(goal)} m` : 'Otwierasz serię'}`);
  }
  function showRival(entry) {
    const full = isHighlight(comp) && !hill.giant;
    ui.tv.jumper(entry, { hill, round: comp.round, gate: comp.gate, goal: distanceToLead(comp) });
    timer = 0; last = null;
    // upadek dopiero na odjezdzie tez trzeba zobaczyc, zanim pojawi sie wynik
    watch(rivalPilot(comp), { gate: comp.gate, look: CLUBS[entry.club], full, falls: !!flyOut(rivalPilot(comp)).fall });
  }
  /** Rywal wyladowal i juz widac, czy ustal: zapisz i pokaz wynik, po chwili nastepny. */
  function rivalDone(dt) {
    if (!last) {
      const entry = current(comp), r = playRival(comp);
      last = { entry, r };
      ui.tv.result(r, { place: placeOf(comp, entry), total: entry.total });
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
    const left = comp.round === round && !comp.finished ? comp.order.length - comp.index : 0, place = placeOf(comp, me());
    return { r, title: `${me().name}, ${left ? 'na razie ' : ''}${place}. miejsce${left ? `, do końca serii ${left}` : ''}`, next: left ? 'Dalej' : 'Wyniki' };
  }

  // --- tabele ---
  function standings() {
    table();
    const place = placeOf(comp, me()), out = comp.round === 2 && !comp.order.includes(me());
    const rows = ranking(comp).map((e) => ({ ...e, place: placeOf(comp, e), detail: e.jumps.map((j) => (j.quit ? 'brak' : num(j.distance))).join(' / '), points: num(e.total) }));
    if (!comp.finished) {
      const go = () => { seenRound = comp.round; turn(); }, end = () => { advance(comp); seenRound = comp.round; standings(); };
      return ui.standings(`${hill.name}, po 1. serii`, `Jesteś na ${place}. miejscu. Do drugiej serii wchodzi ${comp.order.length}.`, rows,
        { next: out ? 'Wyniki końcowe' : 'Druga seria', watch: out ? 'Oglądaj finał' : null }, { next: out ? end : go, watch: go, menu }, comp.order.length);
    }
    if (cup && !comp.scored) { comp.scored = true; scoreCup(save.cup, comp); store(); }
    if (place === 1) audio.play('chime');
    ui.standings(place === 1 ? 'Wygrywasz!' : `${place}. miejsce`, `${hill.name}, wyniki końcowe`, rows,
      { next: cup ? 'Klasyfikacja pucharu' : 'Jeszcze raz' }, { next: cup ? cupTable : () => start(hill), menu });
  }
  function cupTable() {
    const { round, points } = save.cup, all = cupRanking(save.cup, save.name), over = round >= CUP_HILLS.length;
    const rows = all.map((e) => ({ ...e, place: 1 + all.filter((o) => o.points > e.points).length, detail: '' })), place = rows.find((e) => e.player).place;
    if (over) { save.cup = null; store(); }
    const title = !over ? 'Klasyfikacja pucharu' : place === 1 ? 'Puchar jest Twój!' : `Puchar: ${place}. miejsce`;
    const sub = over ? 'Koniec sezonu' : `Po ${round} z ${CUP_HILLS.length} konkursów. Masz ${points.player} pkt. Dalej: ${CUP_HILLS[round].name}`;
    ui.standings(title, sub, rows, { next: over ? 'Menu' : 'Następny konkurs' }, { next: over ? menu : startCup, menu });
  }
  return {
    start, startCup, started, turn, submit, skip, skipAll, rivalDone,
    get comp() { return comp; }, get cup() { return cup; },
  };
}
