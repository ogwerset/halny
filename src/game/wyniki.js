// Co plansze i zegary pisza o skokach w konkursie: wspolne dla jednego gracza i pokoju na zywo.
import { placeOf, ranking } from '../core/competition.js';

/** Skoki zawodnika z miejscem, jakie kazdy z nich daje w swojej serii: tak pisala je transmisja pod nazwiskiem. */
export const leapsOf = (comp, e) => e.jumps.map((j, n) => ({ distance: j.distance, void: j.void ?? (j.quit ? 'quit' : null), place: 1 + comp.entries.filter((o) => o.jumps[n] && o.jumps[n].total > j.total).length }));
/** Czolowka po skoku entry, licza sie tylko ci, ktorzy maja tyle samo skokow; kto jest dalej niz trzeci, dostaje wlasny wiersz. */
export function topOf(comp, entry) {
  const all = ranking(comp).filter((e) => e.jumps.length === entry.jumps.length).map((e) => ({ place: placeOf(comp, e), name: e.name, country: e.country, total: e.total, now: e === entry, me: e.player }));
  return all.length > 1 ? all.filter((e, i) => i < 3 || e.now || e.me) : null;
}
