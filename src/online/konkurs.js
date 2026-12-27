// Pokoj na ekranie: co serwer przyslal, to pokazuje gra. Zasady i wyniki sa w core/room.js po stronie serwera, a tu sa tylko plansze, zegary i skoki na zywo.
import { hillById } from '../core/hills.js';
import { createCustomWind, createWind, cleanWind } from '../core/wind.js';
import { distanceToLead, leader, placeOf, ranking } from '../core/competition.js';
import { timeToGround } from '../core/physics.js';
import { noJump } from '../core/scoring.js';
import { ROOM_HILLS, TIMES, headOf, robotPilot, roundOf, together as inAll, voters } from '../core/room.js';
import { FLAGI } from '../game/flagi.js';
import { VOID, forceOf, num } from '../game/ui/dom.js';
import { leapsOf, topOf } from '../game/wyniki.js';
import { createAwake } from './czuwanie.js';
import { createField } from './naraz.js';
import { createLive, fromPilot, fromTape } from './podglad.js';
import { connect, newKey } from './polaczenie.js';
import { T } from './teksty.js';

const CHUNK = 100; // ms miedzy kawalkami ruchow w trakcie skoku
const SHOUT = 2600; // ms, tyle reakcja stoi przy nazwisku
const READ = 2500, WORTH = 1200; // naraz: ms na moja karte, zanim kamera przejdzie do tych, ktorzy jeszcze leca, i ile lotu musi im zostac, zeby bylo warto
const SETTLED = 1.1; // s po ladowaniu, po ktorych ogladajacy dostaje noty

/**
 * flow daje: begin(source, wind, gate, entry, info, modes, field): moj skok, a z field (naraz.js) wszyscy obok, follow(live, info): cudzy, cut(verdict): serwer skonczyl moj skok, table(): plansza na tle skoczni, lobby(hill): pokoj z ta skocznia w tle, ready(hill): czy stoi, reach(hill, then), leave(): powrot do wejscia.
 */
export function createRoomShow({ save, store, ui, audio, flow, outfit, touch }) {
  let net = null, room = null, me = null, comp = null, winds = { key: '', wind: null }, ends = 0; // ends: do kiedy trwa ten etap, w ms zegara tej strony
  let shown = '', live = null, verdict = null, answer = null, done = '', told = ''; // shown: ktory etap stoi na ekranie, verdict: wynik cudzego skoku, ktory czeka na koniec obrazu, answer: karta mojego skoku czeka na serwer, done: ktory skok ma juz wynik
  let sent = 0, sentAt = 0, last = 0, head = null, whole = null, // head: naglowek zapisu mojego skoku, ktory trwa, whole: caly zapis, dopoki serwer nie odda wyniku
     asking = false, wasHost = false, clock = 0, second = 0;
  let call = 0, lated = 0, sentIn = 0, late = 0, cheered = -1e4, warned = ''; // call: ktore swiatla stoja na ekranie, lated: przy ktorych poszlo zgloszenie, ze zielone zgaslo, sentIn: seria mojego skoku w drodze, warned: przed ktorym skokiem bylo juz „Skaczesz nastepny”
  let skew = Infinity, called = null, field = null, carded = 0, plan = {}; // called: seria, ktora wlasnie puscilem jako gospodarz, plan: kiedy ruszy nastepna wspolna seria, policzone juz z planszy przed nia, field: wspolna seria, carded: kiedy stanela moja karta
  let rival = null, tapes = {}; // rival: czyj duch leci obok mnie ('lead' albo id), tapes: zapisy skokow, ktore juz przyszly
  /** „Gotowe”: dalem juz znac i ilu dalo. Sam przeciw komputerowi nie licze nikogo. */
  const nodded = () => !!room?.people.find((p) => p.id === me)?.ok, tally = () => { const all = voters(room); return all.length > 1 ? T.readyCount(all.filter((p) => p.ok).length, all.length) : T.ready; }, nodName = () => (nodded() ? tally() : T.ready);
  function nod() { if (!room || nodded() || (racing() && !jumped())) return; net?.send({ t: 'ok' }); carded = Math.min(carded, performance.now() - READ); } // przeczytalem: kamera moze isc do tych, ktorzy leca
  const shouts = new Map(), awake = createAwake(); // shouts: kto wlasnie reaguje

  const mine = () => comp?.entries.find((e) => e.id === me), entryOf = (id) => comp.entries.find((e) => e.id === id), racing = () => ['race', 'notes'].includes(room?.stage), turnId = () => (racing() ? null : room.order[room.index]), slot = () => (racing() ? `${room.source.seed}:${room.round}:naraz` : `${room.round}:${room.index}:${turnId()}`), host = () => room?.host === me;
  const lookFor = (e) => ({ ...e.look, country: e.country, id: e.id });

  // --- polaczenie ---
  function open(code) {
    close(); save.key ??= newKey(); store();
    net = connect(code, { key: save.key, all: true, led: true, name: save.name, country: save.country, look: outfit(), by: touch ? 'touch' : 'key' }, {
      message, lost: () => { ui.toast(T.lost, 60); if (whole) ui.counting(true); }, back: resume,
      closed: (why) => { const had = !!room; reset(); flow.closed(why, had); },
    });
  }
  /** Polaczenie wrocilo: wszystko o moim skoku, co moglo przepasc, idzie jeszcze raz. */
  function resume() { ui.toast(T.found); if (head) net.send({ t: 'go', hands: head.hands, by: head.by, at: sentAt }); sent = 0; if (whole) { net.send({ t: 'end', tape: whole }); ui.counting(false); } }
  function reset() { net = null; room = comp = me = live = verdict = answer = head = whole = field = null; shown = done = told = warned = ''; call = lated = late = 0; tapes = {}; rival = save.ghost ? 'lead' : null; shouts.clear(); awake.set(false); asking = wasHost = false; ui.standing(null); remember(null); }
  function close() { const n = net; reset(); n?.close(); }
  /** Kod pokoju zostaje w adresie, wiec odswiezenie strony wraca do srodka. */
  function remember(code) { try { const at = new URL(location.href); if (code) at.searchParams.set('pokoj', code); else at.searchParams.delete('pokoj'); if (at.href !== location.href) history.replaceState(null, '', at); if (code) sessionStorage.setItem('halny-pokoj', code); else sessionStorage.removeItem('halny-pokoj'); } catch { /* podglad w ramce */ } }

  function message(m) {
    if (m.t === 'you') { me = m.id; return; }
    if (m.t === 'room') return apply(m.room); if (m.t === 'record') return void ui.toast(T.roomRecord(m.place), 3);
    if (!room) return;
    if (m.t === 'cheer') return shout(m);
    if (m.t === 'ghost') { tapes[m.of] = m; return summon(); }
    if (m.id === me || `${m.round}` !== `${room.round}`) return;
    if (field) return heard(m);
    if (m.t === 'go') { if (live?.id !== m.id || live.slot !== slot()) watchTurn(); live?.tape.start(m.hands); }
    if (m.t === 'mv' && live?.id === m.id && !live.tape.feed(m.n, m.at, m.m)) live.torn = true;
  }
  /** Nowy stan pokoju. Ekran zmienia sie tylko wtedy, gdy zmienil sie etap. */
  function apply(next) {
    for (const p of [...next.people, ...next.entries]) if (!Object.hasOwn(FLAGI, p.country)) p.country = 'POL'; // kraj z nowszej wersji gry
    room = next; ends = performance.now() + (next.left ?? 0);
    const hill = hillById(room.hill); if (room.source) { const { seed, custom } = room.source, key = `${room.hill}:${seed}:${!!custom}`; if (winds.key !== key) winds = { key, wind: custom ? createCustomWind(hill, custom, seed) : createWind(hill, seed) }; }
    comp = { ...room, hill, wind: winds.wind, baseGate: room.gate, entries: room.entries.map((e) => ({ ...e, player: e.id === me })) }; comp.order = room.order.map((id) => comp.entries.find((e) => e.id === id));
    if (['list', 'half'].includes(room.stage)) { const key = `${room.source.seed}:${room.round}`, at = ends + TIMES.count; if (plan.key !== key) plan = { key, at }; else plan.at = Math.min(plan.at, at); }
    if (room.stage === 'race') { const sent = room.clock ?? performance.now(), late = performance.now() - sent; if (!(late >= skew && late < skew + 10000)) skew = late; // skew: o ile moj zegar rozni sie od zegara serwera, wedlug najszybszej wiadomosci
      const at = Math.min(sent + skew + room.go, !room.led && plan.key === `${room.source.seed}:${room.round}` ? plan.at : Infinity); if (field?.round !== room.round || field.seed !== room.source.seed) field = createField(room, me, at); else field.sooner(at); } else if (room.stage !== 'notes') field = null;
    remember(room.code); awake.set(true); if (host() && !wasHost && told) ui.toast(T.newHost, 3); wasHost = host(); told ||= 'x';
    if (asking) return; // pytanie o wyjscie stoi na ekranie, stan i tak juz jest nowy
    show();
  }
  function show(again = false) {
    const { stage } = room, at = stage === 'lobby' ? 'lobby' : ['gate', 'air', 'verdict'].includes(stage) ? `jump ${slot()}` : `${stage} ${room.round}`, mineNow = stage === 'gate' && turnId() === me, fresh = again || at !== shown || (mineNow && call !== room.call && !head); if (racing()) settleMine(); lostMine(); shown = at;
    if (stage === 'lobby') { if (fresh) { late = 0; live = verdict = answer = null; done = ''; tapes = {}; ui.standing(null); } return lobby(fresh); }
    if (stage === 'list') return fresh && list();
    if (stage === 'half') return fresh ? half() : void ui.boardNote(say?.(), { ok: nodName() });
    if (stage === 'done') { if (room.next) flow.want(hillById(room.next)); return fresh ? podium() : void ui.boardNote(say?.(), { hold: room.held ? T.toLobby : T.hold, ok: nodName() }); }
    if (racing()) { if (stage === 'race' && fresh && !again) race(); return together(); }
    if (fresh && !again) { if (turnId() === me) { if (stage === 'gate') jump(); else { if (stage === 'air' && !head) { net.send({ t: 'lost' }); ui.toast(T.lostJump, 4); } watchTurn(); } } else watchTurn(); }
    if (stage === 'verdict' && done !== slot()) { done = slot(); judge(); }
    standing(); warn();
    if (mine()?.moved === room.round && late !== room.round) { late = room.round; if (!mine().jumps[room.round - 1] && turnId() !== me) ui.toast(T.moved, 4); }
  }
  /** Moj skok, ktory byl w drodze, gdy siec stala: kolejka poszla dalej bez niego. */
  function lostMine() {
    if (!head || (['gate', 'air', 'verdict'].includes(room.stage) && turnId() === me && room.round === sentIn) || (room.stage === 'race' && room.round === sentIn)) return;
    const got = mine()?.jumps[sentIn - 1]; head = whole = answer = null; if (got?.void) ui.toast(T.lostJump, 4);
  }
  /** Ile skokow ludzi zostalo przede mna: 1 to nastepny. Skokow komputera nikt nie oglada. */
  const ahead = () => { const at = room.order.indexOf(me); return at > room.index ? 1 + comp.order.slice(room.index + 1, at).filter((e) => !e.bot).length : 0; };
  /** „Skaczesz nastepny”: napis, dzwiek i drgniecie telefonu, raz przed kazdym skokiem. */
  function warn() { const key = `${room.source?.seed}:${room.round}:${room.order.indexOf(me)}`; if (turnId() === me || ahead() !== 1 || warned === key) return; warned = key; ui.toast(T.soon(1), 3.5); audio.play('next'); buzz(); }
  const buzz = () => { try { if (touch) navigator.vibrate?.([90, 70, 90]); } catch { /* bez drgan */ } };

  // --- reakcje i duch ---
  function shout({ id, kind }) { if (!T.cheers[kind]) return; audio.cheer(kind); shouts.set(id, { kind, until: performance.now() + SHOUT }); if ((turnId() === me && room.stage === 'verdict' || (racing() && jumped())) && id !== me) ui.toast(T.cheered(entryOf(id)?.name ?? room.people.find((p) => p.id === id)?.name ?? '', T.cheers[kind]), 1.6); standing(); }
  /** Kogo mozna puscic obok siebie: kazdy, kto ma juz skok z odleglosca. */
  const rivals = () => ranking(comp).filter((e) => e.id !== me && e.jumps.some((r) => !r.void)), chosen = () => { const list = rivals(); return rival === null ? null : rival === 'lead' ? list[0] ?? null : list.find((e) => e.id === rival) ?? list[0] ?? null; };
  /** Skok ducha: komputer liczy sie z ziarna, a zapis czlowieka daje serwer. */
  function summon() {
    if (!room || room.stage !== 'gate' || turnId() !== me) return; const e = chosen(); if (!e) return flow.ghost(null); const n = e.jumps.findLastIndex((r) => !r.void) + 1;
    if (e.bot) { const at = roundOf(room, room.source, n); return flow.ghost(fromPilot(robotPilot(at, at.source, e)), e.name); }
    const got = tapes[e.id]; if (got?.round === n) { try { flow.ghost(fromTape(got.tape), e.name); } catch { flow.ghost(null); } return; }
    flow.ghost(null); net?.send({ t: 'ghost', of: e.id });
  }

  // --- skoki ---
  const clocks = (e) => ({ hill: comp.hill, round: room.round, gate: room.gate, goal: distanceToLead(comp), first: leader(comp), before: leapsOf(comp, e)[0] });
  function jump() {
    live = null; answer = null; head = whole = null; call = room.call; const e = mine(), at = slot(), now = call; if (e.missed) ui.toast(T.again2, 4);
    flow.reach(comp.hill, () => { if (!room || slot() !== at || call !== now || room.stage !== 'gate') return; ui.standing(null); flow.begin(room.source, comp.wind, room.gate, e, clocks(e), { pro: room.control === 'hard', arcade: false }); summon(); });
  }
  /** Skok kogos innego: skoczek siada na belce, a ruszy, gdy przyjda ruchy. */
  function watchTurn() {
    const e = entryOf(turnId()); if (!e || (live?.slot === slot() && live.id === e.id)) return; answer = verdict = null;
    live = { id: e.id, slot: slot(), tape: createLive(headOf(room, null)) }; const now = live;
    flow.reach(comp.hill, () => { if (live !== now) return; ui.tv.jumper({ ...e, player: false }, clocks(e)); flow.follow(live.tape, { gate: room.gate, look: lookFor(e), bib: e.bib, goal: distanceToLead(comp) }); });
  }
  // --- wszyscy naraz ---
  const infoOf = (e) => ({ hill: comp.hill, round: room.round, gate: room.gate, goal: null, first: null, together: true, before: leapsOf(comp, e)[0] }); // bez „ile do prowadzenia”: lider skacze w tej samej chwili
  const left = () => (field && room.stage === 'race' ? field.list.filter(field.aloft) : []), jumped = () => !!mine()?.jumps[room.round - 1];
  /** Kto przegapil wspolny start i siedzi jeszcze na belce. */
  const lateOnes = () => (field?.led && room.stage === 'race' && field.missed(performance.now()) ? field.list.filter((e) => !e.bot && !e.done && !e.run.live) : []);
  /** Wspolna seria: siadam na belce razem z innymi. Kto wszedl za pozno albo jest widzem, oglada. */
  function race() {
    live = answer = verdict = null; carded = 0; const e = mine(), now = field, flew = room.flying.includes(me);
    if (e && flew && !head) { net.send({ t: 'lost' }); ui.toast(T.lostJump, 4); } if (head) return;
    if (!e || flew || jumped()) return look();
    head = whole = null; flow.reach(comp.hill, () => { if (field !== now || room?.stage !== 'race' || jumped()) return; asking = false; ui.standing(null); flow.begin(room.source, comp.wind, room.gate, e, infoOf(e), { pro: room.control === 'hard', arcade: false }, now); });
  }
  /** Kamera na kogos, kto jeszcze leci, a jak nikogo nie ma, na pierwszego, kto ma ruszyc. was: kogo juz ogladalem, wtedy nie wraca do tych, ktorzy wyladowali. */
  function look(was = null) {
    const now = field, to = left()[0] ?? (jumped() ? null : now.list.find((e) => !e.bot && !e.done && !(was && e.run.live))) ?? null; if (!to || live?.id === to.id) return; const e = entryOf(to.id);
    live = { id: to.id, slot: slot(), begun: to.run.live, tape: now.live(to.id) }; const mineLive = live; answer = null;
    flow.reach(comp.hill, () => { if (live !== mineLive || field !== now) return; if (live.tape.ended) { live = null; look(); return together(); } /* skocznia wczytywala sie dluzej niz trwal ten skok */ ui.tv.jumper({ ...e, player: false }, infoOf(e)); flow.follow(live.tape, { gate: room.gate, look: lookFor(e), bib: e.bib, goal: null, all: now, id: to.id, at: () => to.at }); together(); });
  }
  /** Ruchy i wyniki reszty, gdy leca wszyscy. */
  function heard(m) {
    if (m.t === 'go') { field.go(m.id, m.hands, m.at); if (live?.id === m.id && !live.begun) { live.begun = true; live.tape.start(m.hands); } }
    if (m.t === 'mv') { field.feed(m.id, m.n, m.at, m.m); if (live?.id === m.id) live.tape.feed(m.n, m.at, m.m); }
    if (m.t === 'jump') { field.end(m.id); if (live?.id === m.id) live.tape.end(); }
  }
  /** Moj skok policzony: karta bez miejsca, bo reszta jeszcze skacze. Miejsca pokazuje wspolna tabela. */
  function settleMine() {
    const e = mine(), r = e?.jumps[room.round - 1], key = slot(); if (!r || done === key) return; done = key; head = whole = null; carded = performance.now();
    const v = { r, shown: { total: e.total, leaps: leapsOf(comp, e) }, note: '', next: T.ready, online: 'all' }; if (answer) { const go = answer; answer = null; go(v); } else if (!live) flow.cut(v);
  }
  /** Tabela wspolnej serii: kto ma juz skok, a kto leci. */
  function together() {
    if (!racing() || (room.stage === 'race' && !live && !jumped() && mine())) return ui.standing(null);
    ui.resultNext(nodName(), nodded()); const over = room.stage === 'notes', ready = voters(room).some((p) => p.ok) && voters(room).length > 1 ? `. ${tally()}` : '', all = [...ranking(comp), ...comp.entries.filter((e) => !e.jumps.length)].sort((a, b) => b.jumps.length - a.jumps.length), n = room.entries.filter((e) => !e.bot && e.jumps.length < room.round).length, slow = lateOnes(), gone = room.entries.some((e) => !e.bot && e.on === false && e.jumps.length < room.round);
    const rows = all.map((e) => { const got = e.jumps[room.round - 1]; return { place: over ? placeOf(comp, e) : '', name: e.name, country: e.country, total: got ? num(e.total) : '', far: got ? (got.void ? '-' : `${num(got.distance)} m`) : e.bot ? '' : slow.some((s) => s.id === e.id) ? T.onBar : T.flies, now: live?.id === e.id && !over, me: e.id === me, off: !e.bot && e.on === false, cheer: shouts.get(e.id)?.kind }; });
    ui.standing({ title: T.round(room.round), rows, wide: true, soon: false, foot: over ? `${room.round === 1 ? T.halfSoon : T.podiumSoon}${ready}` : slow.length && slow.length === n ? T.mayJump(slow.map((e) => e.name).join(', '), Math.ceil(field.left(performance.now()) / 1000)) : gone ? T.stops : !mine() ? T.guest : T.stillFly(n) });
  }
  const card = (e) => ({ place: placeOf(comp, e), total: e.total, top: topOf(comp, e), leaps: leapsOf(comp, e) });
  /** Serwer policzyl skok. Moj od razu idzie na karte, a na cudzy czeka obraz. */
  function judge() {
    const e = entryOf(turnId()), r = e?.jumps[room.round - 1]; if (!r) return;
    const v = { r, shown: card(e), note: '', next: null, online: true };
    if (e.id === me) { head = whole = null; if (answer) { const go = answer; answer = null; go(v); } else if (!live) flow.cut(v); return; }
    if (live) { live.tape.end(); verdict = { e, v }; if (r.void) reveal(); }
  }
  function reveal() { const { e, v } = verdict; verdict = null; ui.tv.result(v.r, { ...v.shown, top: null }); audio.event({ type: 'verdict', first: v.shown.place === 1 && !!v.shown.top && !v.r.fall, mine: false }); standing(); } // czolowke pokazuje mala tabela

  /** Mala tabela na zywo: kto jest ktory, kto teraz skacze i kiedy Ty. */
  function standing() {
    if (racing()) return together();
    if (!room || !['gate', 'air', 'verdict'].includes(room.stage) || turnId() === me && !live) return ui.standing(null);
    const hide = verdict?.e.id, seen = hide ? { ...comp, entries: comp.entries.map((e) => (e.id === hide ? { ...e, jumps: e.jumps.slice(0, -1), total: Math.round((e.total - e.jumps.at(-1).total) * 10) / 10 } : e)) } : comp; // miejsce nie moze zdradzic wyniku, zanim obraz doleci
    const all = [...ranking(seen), ...seen.entries.filter((e) => !e.jumps.length)], rows = all.map((e) => ({ place: e.jumps.length ? placeOf(seen, e) : '', name: e.name, country: e.country, total: e.jumps.length ? num(e.total) : '', now: e.id === turnId(), me: e.id === me, off: !e.bot && e.on === false, cheer: shouts.get(e.id)?.kind }));
    const left = ahead(), now = entryOf(turnId()), away = now && !now.bot && now.on === false && room.stage !== 'verdict';
    ui.standing({ title: T.round(room.round), rows, soon: left === 1 && !away, foot: away ? (room.stage === 'gate' ? T.waits(seconds()) : T.stops) : left > 0 ? T.soon(left) : mine() ? T.doneRound : T.guest });
  }

  // --- plansze ---
  const seconds = () => Math.max(0, Math.ceil((ends - performance.now()) / 1000)), rowsOf = () => ranking(comp).map((e) => ({ ...e, place: placeOf(comp, e), jumps: leapsOf(comp, e), yellow: false }));
  const board = (which, ...a) => { flow.table(); ui.standing(null); live = null; ui.board(which, ...a); }, quit = ['menu', T.leave, 'cichy'];
  let say = null; // tekst planszy, ktory co sekunde liczy na nowo
  function list() {
    late = 0; live = verdict = answer = null; done = ''; tapes = {}; // po podium nastepny konkurs przychodzi bez poczekalni
    const first = comp.order.find((e) => !e.bot)?.id === me; say = () => (mine() && room.led ? T.onGate(seconds()) : mine() && inAll(room) ? T.beginsAll(seconds() + TIMES.count / 1000) : mine() ? `${first ? `${T.first}. ` : ''}${T.begins(seconds())}` : T.guestSub(T.begins(seconds()))); flow.reach(comp.hill, () => { if (room?.stage !== 'list') return; const rows = comp.order.map((e) => ({ ...e, place: e.bib }));
      board('start', { hill: comp.hill.name, state: T.list, title: mine() ? T.bib(mine().bib) : T.guestTitle, sub: say(), buttons: host() ? [['next', T.begin], quit] : [quit] }, rows, { next: () => net.send({ t: 'next' }), menu: ask }); });
  }
  function half() {
    if (!flow.ready(comp.hill)) flow.want(comp.hill); // kto wszedl w przerwie, wczytuje skocznie juz przy tabeli, a nie dopiero na belce
    const rows = rowsOf(), e = mine(), gap = e ? rows[0].total - e.total : 0; say = () => (e ? (inAll(room) ? T.halfAll : T.halfSub)(seconds(), gap > 0 ? num(gap) : null) : T.guestSub(T.guestHalf(seconds())));
    board('half', { hill: comp.hill.name, state: T.half, title: e ? T.place(placeOf(comp, e)) : T.guestTitle, sub: say() }, rows, rows.length, host() ? [['next', T.second], quit] : e ? [['ok', nodName()], quit] : [quit], { next: () => net.send({ t: 'next' }), ok: nod, menu: ask });
  }
  function podium() {
    const rows = rowsOf(), e = mine() ?? rows[0], guest = !mine(), place = placeOf(comp, e), other = rows.find((r) => r.id !== e.id), gap = num(Math.abs(e.total - (place === 1 ? other.total : rows[0].total)));
    const title = guest ? T.wonWho(e.name) : place === 1 ? T.won : T.place(place), sub = place === 1 ? (other.total === e.total ? T.tie : T.wonBy(gap)) : T.lostBy(gap), medal = (r) => ({ ...r, detail: `${r.jumps.map((j) => (j.void ? VOID[j.void] : num(j.distance))).join(' i ')} m`, score: num(r.total) }), low = rows.findIndex((r) => r.player);
    if (place === 1 && !guest) audio.play('chime');
    say = () => { const count = voters(room).length > 1 && voters(room).some((p) => p.ok); return room.next ? `${guest ? `${T.joins} ` : count ? '' : `${sub} `}${room.held || !room.left ? T.thenHeld(hillById(room.next).name) : T.then(hillById(room.next).name, seconds())}${count ? ` ${tally()}.` : ''}` : sub; }; // licznik gotowych zastepuje zdanie o stracie, bo razem nie mieszcza sie w linii. bez next: pokoj sprzed rewanzu
    const lead = () => (host() && room.next ? [['hill', T.otherHill], ['hold', room.held ? T.toLobby : T.hold]] : []), on = {
      hill: () => { const at = ROOM_HILLS.findIndex((h) => h.id === room.next); net.send({ t: 'set', hill: ROOM_HILLS[(at + 1) % ROOM_HILLS.length].id }); }, hold: () => net.send({ t: room.held ? 'again' : 'hold' }), menu: leave };
    const full = () => board('results', { hill: comp.hill.name, state: T.results, title, sub: say() }, rows, host() ? [['next', room.next ? T.goNow : T.again], ...lead(), quit] : [quit], { ...on, next: () => net.send({ t: room.next ? 'next' : 'again' }) });
    board('podium', { hill: comp.hill.name, state: T.podium, title, sub: say() }, rows.slice(0, 3).map(medal), low > 2 ? medal(rows[low]) : null, [room.next ? ['ok', T.ready] : ['next', T.full], ...lead(), quit], { ...on, next: full, ok: () => { nod(); full(); } }); // jedno klikniecie: pelne wyniki, a serwer wie, ze na mnie nie trzeba czekac
  }

  // --- poczekalnia i wyjscie ---
  const set = (what) => net.send({ t: 'set', ...what }), own = () => { const { on, ...w } = save.wind; return cleanWind(w); };
  function lobby(fresh) {
    if (fresh) flow.lobby(comp.hill); else flow.stand(comp.hill);
    ui.room(room, { me, host: host(), force: room.wind ? forceOf(createCustomWind(comp.hill, room.wind, 1)) : null }, fresh, { set, own: () => set({ wind: own() }), start: () => net.send({ t: 'start' }), leave, records: (control) => { asking = true; flow.records(() => { asking = false; show(true); }, control); }, editor: () => { asking = true; flow.editor(() => { asking = false; set({ wind: own() }); show(true); }); } });
  }
  function leave() { close(); flow.leave(); }
  /** W trakcie konkursu wyjscie kosztuje, wiec gra pyta. Konkurs na to nie czeka. */
  function ask() {
    if (!room || room.stage === 'lobby' || room.stage === 'done' || !mine()) return leave(); if (asking) return;
    asking = true; const back = () => { asking = false; ui.clear(); if (!room) return; if (['list', 'half', 'done', 'lobby'].includes(room.stage)) shown = ''; show(); };
    ui.askLeave({ stay: back, go: leave });
  }

  return {
    online: true, open, close, ask, get room() { return room; }, get me() { return me; }, get comp() { return comp; }, get cup() { return false; }, get ahead() { return room?.stage === 'half' ? comp.hill : room?.stage === 'done' && room.next ? hillById(room.next) : null; }, get asking() { return asking; }, get net() { return net; },
    get source() { return room?.source; }, started() {}, turn: nod, skip() {}, skipAll() {},
    /** Wspolny start widziany z belki: what: start (gospodarz ma kliknac), wait (czekamy na niego) albo count (odliczanie), late: start mi uciekl i ruszam sam, a gdy ogladam po swoim skoku, ok („Gotowe”), left: ile s do konca tego etapu. null: pokoj, w ktorym belka rusza sama. */
    get call() {
      if (!room || !field) return null; if (live) return jumped() ? { what: 'ok', text: nodName(), done: nodded() } : null; if (!field.led) return null; const s = -field.since(performance.now()), three = TIMES.three; if (s <= 0) return field.missed(performance.now()) ? { what: 'late', left: Math.ceil(field.left(performance.now()) / 1000) } : null; if (s <= three + 30 || called === field) return { what: 'count', left: Math.ceil(Math.min(s, three) / 1000) };
      return { what: host() ? 'start' : 'wait', left: Math.ceil((s - three) / 1000), who: room.people.find((p) => p.id === room.host)?.name ?? '' };
    },
    launch() { if (net?.send({ t: 'launch' })) called = field; },
    /** Ruszylem z belki. */
    launched(tape, at = 0) { sent = 0; sentAt = Math.round(at); last = performance.now(); head = tape.cut(); sentIn = room.round; net?.send({ t: 'go', hands: head.hands, by: head.by, at: sentAt }); },
    /** Raz na klatke: nowe ruchy ida do pokoju. */
    stream(tape) { const now = performance.now(); if (!tape || now - last < CHUNK) return; const m = tape.since(sent); if (net?.send({ t: 'mv', n: tape.steps, at: sent, m })) sent += m.length; last = now; },
    /** Koniec mojego skoku. Karta czeka na serwer, bo tylko jego wynik sie liczy. */
    submit(jump, tape, then) { answer = then; whole = tape; ui.counting(!net?.send({ t: 'end', tape })); },
    forfeit(then) { answer = then; if (lated !== call && net?.send({ t: 'late', call })) lated = call; return noJump('late'); },
    /** Reakcja z klawisza albo przycisku: u mnie od razu, u innych przez serwer. */
    cheer(kind) { const now = performance.now(); if (!room || turnId() === me || (racing() && !live) || now - cheered < TIMES.cheer + 100 || !net?.send({ t: 'cheer', kind })) return; cheered = now; shout({ id: me, kind }); },
    /** Nastepny duch: bez, prowadzacy, potem kazdy, kto juz skoczyl. way: 1 albo -1 */
    nextGhost(way = 1) { if (field) { const all = Object.keys(T.others); save.others = all[(Math.max(0, all.indexOf(save.others)) + way + all.length) % all.length]; store(); return; } const list = rivals(); if (!list.length) return ui.toast(T.ghostNone, 2); const all = [null, 'lead', ...list.map((e) => e.id)], at = Math.max(0, all.indexOf(rival)); rival = all[(at + way + all.length) % all.length]; save.ghost = rival !== null; store(); summon(); },
    /** Napis w wybieraku na belce. */
    get ghostName() { if (field) return T.others[save.others] ?? T.others.all; const e = comp && chosen(); return !e ? T.noGhost : rival === 'lead' ? T.ghostLead : T.ghostOf(e.name.length > 12 ? e.name.split(' ').at(-1) : e.name); },
    /** Obraz cudzego skoku doszedl do ustania albo upadku. */
    seen(jump, wait) {
      if (field) { if (live && room.stage === 'race' && (live.tape.over || jump.landedT > SETTLED || (jump.phase === 'crash' && wait > SETTLED))) { const was = live; live = null; look(was); live ??= was; } return; }
      if (verdict && (live?.tape.over || (jump.phase === 'crash' ? wait > SETTLED : jump.landedT > SETTLED))) reveal();
    },
    /** Raz na klatke, takze w poczekalni. */
    tick() {
      if (!room || !net) return; const me_ = room.people.find((p) => p.id === me);
      if (room.stage === 'lobby' && me_ && !me_.ready && flow.ready(hillById(room.hill)) && performance.now() - clock > 700) { clock = performance.now(); net.send({ t: 'ready', hill: room.hill }); }
      if (performance.now() - second > 250) { second = performance.now(); let gone = false; for (const [id, s] of shouts) if (s.until < second) { shouts.delete(id); gone = true; } if (gone || (live || jumped() || !mine() ? lateOnes().length : 0) || (room.stage === 'gate' && entryOf(turnId())?.on === false)) standing(); }
      if (field && !live && !asking && carded && performance.now() - carded > READ && left().some((e) => e.run.truth.phase !== 'flight' || timeToGround(e.run.truth) * 1000 > WORTH)) look();
      if (say && ['list', 'half', 'done'].includes(room.stage) && !asking) ui.boardNote(say());
    },
  };
}
