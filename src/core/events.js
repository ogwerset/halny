// Zdarzenia skoku dla obrazu i dzwieku. Czyta i oproznia je flow.js, fizyka nigdy do nich nie zaglada.
import { beginFall } from './fall.js';

export const emit = (s, type, data) => { s.events.push({ type, t: s.t, x: s.x, y: s.y, ...data }); };
export const fallFrom = (s, cause) => { if (cause && beginFall(s, cause)) emit(s, 'fall', { cause, dir: s.fallDir }); };
