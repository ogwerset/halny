// Belka startowa wzgledem stop siedzacego skoczka, w ukladzie rozbiegu (m): along wzdluz najazdu, up prostopadle, drop w pionie. Korzysta z niej belka na skoczni i rece, ktore ja trzymaja.
export const SEAT = { along: -0.51, up: 0.36, drop: 0.105 };
/** Srodek belki (gora deski) wzgledem stop; tilt: spadek najazdu w radianach. */
export function seatAt(tilt) { const c = Math.cos(tilt), s = Math.sin(tilt); return [c * SEAT.along + s * SEAT.up, c * SEAT.up - s * SEAT.along - SEAT.drop]; }
