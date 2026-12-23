import { HILLS } from '../src/core/hills.js';
import { pilotJump, chooseGate } from '../src/core/pilot.js';
import { calm } from '../src/core/wind.js';
for (const h of HILLS) {
  const gate = chooseGate(h, 0);
  const d = (o) => { const s = pilotJump(h, o.wind ?? calm, { gate, ...o }); return `${s.distance}m${s.fall ? '!' + s.fall : ''}`; };
  const s = pilotJump(h, calm, { gate });
  const w = (v) => ({ mean: v, at: () => v });
  console.log(h.name.padEnd(14), `K${h.K} HS${h.HS} belka ${gate}/${h.gates}`, `v=${(s.takeoffSpeed * 3.6).toFixed(1)}km/h`, `lot ${s.airTime.toFixed(2)}s`, `wys ${s.maxHeight.toFixed(1)}m`, `impakt ${s.impact.toFixed(2)}`, '| wzor', d({}), 'skill .8', d({ skill: 0.8 }), '.6', d({ skill: 0.6 }), '| wiatr +2', d({ wind: w(2) }), '-2', d({ wind: w(-2) }));
}
