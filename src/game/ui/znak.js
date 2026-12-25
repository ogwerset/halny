// Znak gry i flagi sedziow. Oba rysowane tutaj, zeby kazdy ekran bral je z jednego miejsca.

/** Napis HALNY jako sciezka (z kroju Alfa Slab One, OFL, pochylony o 8 stopni): wysokosc liter 100, y w dol. */
export const HALNY = { box: [2.6, 0.0, 536.5, 100.0], path: 'M116.5 21.1H110.1L101.9 78.9H108.4L105.4 100H56.8L59.8 78.9H65.9L68.9 57.7H50.9L47.9 78.9H54.1L51.2 100H2.6L5.5 78.9H12L20.1 21.1H13.7L16.6 0H65.2L62.2 21.1H56.1L53.3 40.6H71.3L74.1 21.1H67.9L70.9 0H119.5ZM210.4 78.9H215.6L212.6 100H162.2L165.2 78.9H172.9L172.3 68.6H154.8L151.3 78.9H159L156 100H112.1L115 78.9H120.2L153 0H199.8ZM159.5 55H171.4L169.7 29.4H168.4ZM219.3 100 222.2 78.9H228.7L236.8 21.1H230.4L233.3 0H287.6L284.6 21.1H272.8L264.7 78.9H276.2L277.9 67.1H303.5L298.8 100ZM393.9 0H436L433.1 21.1H426.6L415.6 100H379.4L349.9 42L344.7 78.9H350.9L347.9 100H305.8L308.7 78.9H315.2L323.3 21.1H316.9L319.8 0H366.2L392.8 51.5L397.1 21.1H390.9ZM499.7 0H539.1L536.2 21.1H531L500 65.6L498.1 78.9H504.5L501.5 100H452.7L455.7 78.9H462.1L464 65.6L444.6 21.1H439.5L442.5 0H492.2L489.2 21.1H484.7L489.5 41H490.8L501.2 21.1H496.7Z' };
export const NAPIS = `<svg class="halny" viewBox="${HALNY.box.join(' ')}" role="img" aria-label="Halny"><path d="${HALNY.path}"/></svg>`;
/** Czerwony napis na bialej tabliczce, jak reklama nad predkoscia. */
export const LOGO = `<span class="spon">${NAPIS}</span>`;

const poziome = (...c) => c.map((k, i) => `<path fill="${k}" d="M0 ${((20 / c.length) * i).toFixed(2)}H30V20H0Z"/>`).join('');
const pionowe = (...c) => c.map((k, i) => `<path fill="${k}" d="M${(30 / c.length) * i} 0H30V20H${(30 / c.length) * i}Z"/>`).join('');
/** Krzyz nordycki: x, y srodka ramion, w: grubosc */
const krzyz = (k, x, y, w) => `<path fill="${k}" d="M${x - w / 2} 0h${w}V20h-${w}ZM0 ${y - w / 2}H30v${w}H0Z"/>`;
/** Flagi panstw w polu 30 x 20, jak na grafice telewizyjnej: wszystkie w tym samym prostokacie. */
const FLAGI = {
  POL: ['Polska', poziome('#fff', '#d4213d')],
  GER: ['Niemcy', poziome('#111', '#dd0000', '#ffcc00')],
  AUT: ['Austria', poziome('#c8102e', '#fff', '#c8102e')],
  NOR: ['Norwegia', `<path fill="#ba0c2f" d="M0 0H30V20H0Z"/>${krzyz('#fff', 10.9, 10, 5)}${krzyz('#00205b', 10.9, 10, 2.5)}`],
  FIN: ['Finlandia', `<path fill="#fff" d="M0 0H30V20H0Z"/>${krzyz('#002f6c', 10.8, 10, 5.2)}`],
  SWE: ['Szwecja', `<path fill="#006aa7" d="M0 0H30V20H0Z"/>${krzyz('#fecc02', 11.2, 10, 3.9)}`],
  SLO: ['Słowenia', `${poziome('#fff', '#005da4', '#ed1c24')}<path fill="#005da4" stroke="#ed1c24" stroke-width=".55" d="M5 3.4h5.6v4.4c0 2.2-1.3 3.4-2.8 4.1C6.3 11.2 5 10 5 7.8Z"/><path fill="#fff" d="m5.6 9.3 1.1-1.7.5.5.6-1.9.6 1.9.5-.5 1.1 1.7c-.5.9-1.3 1.5-2.2 2-.9-.5-1.7-1.1-2.2-2Z"/>`],
  JPN: ['Japonia', '<path fill="#fff" d="M0 0H30V20H0Z"/><circle fill="#bc002d" cx="15" cy="10" r="6"/>'],
  SUI: ['Szwajcaria', '<path fill="#da291c" d="M0 0H30V20H0Z"/><path fill="#fff" d="M13 4h4v4h4v4h-4v4h-4v-4H9V8h4Z"/>'],
  CZE: ['Czechy', `${poziome('#fff', '#d7141a')}<path fill="#11457e" d="M0 0 15 10 0 20Z"/>`],
  ITA: ['Włochy', pionowe('#008c45', '#f4f5f0', '#cd212a')],
  FRA: ['Francja', pionowe('#000091', '#fff', '#e1000f')],
};
export const flaga = (code) => `<svg class="flaga" viewBox="0 0 30 20" preserveAspectRatio="none" role="img" aria-label="${FLAGI[code][0]}">${FLAGI[code][1]}</svg>`;

/** Pieciu sedziow z pieciu krajow, na kazdej skoczni swoj sklad, zawsze ten sam. */
export function judgesOf(hill) {
  let seed = [...hill.id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7); const left = Object.keys(FLAGI);
  return Array.from({ length: 5 }, () => { seed = (seed * 1103515245 + 12345) >>> 0; return left.splice((seed >>> 8) % left.length, 1)[0]; });
}
