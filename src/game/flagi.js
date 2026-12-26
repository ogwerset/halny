// Flagi panstw: sedziowie i zawodnicy na zegarach, naszywka na kombinezonie i flagi kibicow. Rysunek w jednym miejscu, raz dla strony, raz na canvas.
const poziome = (...c) => c.map((k, i) => `<path fill="${k}" d="M0 ${((20 / c.length) * i).toFixed(2)}H30V20H0Z"/>`).join('');
const pionowe = (...c) => c.map((k, i) => `<path fill="${k}" d="M${(30 / c.length) * i} 0H30V20H${(30 / c.length) * i}Z"/>`).join('');
/** Krzyz nordycki: x, y srodka ramion, w: grubosc */
const krzyz = (k, x, y, w) => `<path fill="${k}" d="M${x - w / 2} 0h${w}V20h-${w}ZM0 ${y - w / 2}H30v${w}H0Z"/>`;
/** Flagi panstw w polu 30 x 20, jak na grafice telewizyjnej: wszystkie w tym samym prostokacie. */
export const FLAGI = {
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
  EST: ['Estonia', poziome('#0072ce', '#111', '#fff')],
  UKR: ['Ukraina', poziome('#0057b7', '#ffd700')],
  BUL: ['Bułgaria', poziome('#fff', '#00966e', '#d62612')],
  USA: ['Stany Zjednoczone', `${poziome(...Array.from({ length: 13 }, (_, i) => (i % 2 ? '#fff' : '#b31942')))}<path fill="#0a3161" d="M0 0H12V10.77H0Z"/>${Array.from({ length: 50 }, (_, i) => { const row = Math.floor(i / 11) * 2 + (i % 11 > 5 ? 1 : 0), at = i % 11 > 5 ? i % 11 - 5 : i % 11 + 0.5; return `<circle fill="#fff" cx="${(at * 2).toFixed(1)}" cy="${((row + 1) * 1.077).toFixed(2)}" r=".42"/>`; }).join('')}`],
};
export const flaga = (code) => `<svg class="flaga" viewBox="0 0 30 20" preserveAspectRatio="none" role="img" aria-label="${FLAGI[code][0]}">${FLAGI[code][1]}</svg>`;

const PASY = 30;
/** Flaga na maszcie: pionowe paski tego samego rysunku, kazdy faluje chwile po poprzednim i tym mocniej, im dalej od drzewca (ruch w ui/plansze.css). */
export const powiewa = (code) => `<span class="flaga plotno" role="img" aria-label="${FLAGI[code][0]}">${Array.from({ length: PASY }, (_, i) => `<i style="--k:${((i + 0.5) / PASY).toFixed(3)}"><svg viewBox="${((30 / PASY) * i).toFixed(3)} 0 ${(30 / PASY).toFixed(3)} 20" preserveAspectRatio="none" aria-hidden="true">${FLAGI[code][1]}</svg></i>`).join('')}</span>`;

/** Ta sama flaga na canvas, w prostokacie x, y, w, h. */
export function drawFlag(g, code, x, y, w, h) {
  g.save(); g.translate(x, y); g.scale(w / 30, h / 20); g.beginPath(); g.rect(0, 0, 30, 20); g.clip();
  for (const [, tag, rest] of FLAGI[code][1].matchAll(/<(path|circle)([^>]*)\/>/g)) {
    const at = (name) => rest.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))?.[1], shape = new Path2D(tag === 'path' ? at('d') : undefined);
    if (tag === 'circle') shape.arc(+at('cx'), +at('cy'), +at('r'), 0, 2 * Math.PI);
    if (at('fill')) { g.fillStyle = at('fill'); g.fill(shape); }
    if (at('stroke')) { g.strokeStyle = at('stroke'); g.lineWidth = +(at('stroke-width') ?? 1); g.stroke(shape); }
  }
  g.restore();
}
