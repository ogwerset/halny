// Ugiecie nart w metrach, plus w gore. Czyta stan skoku i nigdy w nim nie pisze.
// Na razie atrapa: narty sztywne. Model sprezysty dochodzi w zadaniu 11.
export const createSki = () => ({ l: { tip: 0, tail: 0 }, r: { tip: 0, tail: 0 } });

/** Wolane w petli 240 Hz zaraz po step(). */
export function stepSki(ski, jump, dt) {}
