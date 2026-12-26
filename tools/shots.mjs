// Kadry gry w sztucznym czasie. npm run shots -- --set skok|kadr|upadki|konkurs|wiatr|menu|komin|chory [--preset Winda] [--hill krucza-gran] [--out out/kadry] [--width 960 --height 540] [--scale 1]
import { args, openGame } from './page.mjs';
import { WILD_PRESETS } from '../src/core/wind.js';

const o = args(), hill = o.hill ?? 'krucza-gran', out = o.out ?? 'out/kadry', width = +(o.width ?? 960), height = +(o.height ?? 540);
const open = (save = {}, query = '') => openGame({ query: query + (o.ui ? `&ui=${o.ui}` : ''), save: { hill, ...save }, width, height, scale: +(o.scale ?? 1), touch: !!o.touch });
const landed = "j.phase==='outrun'||j.phase==='crash'";
const SPOT = (power) => ({ on: true, base: 0, gust: 0.4, tempo: 1, profile: [0, 0, 0, 0, 0], wild: { on: true, along: 0, up: 0, spots: [{ at: 0.2, width: 25, power, reach: 200 }] } });

const SETS = {
  async skok(game, shot) {
    await game.click('[data-do=train]'); await game.bot(); await game.tick(2); await shot('1-belka');
    await game.tick(3000, "j.phase==='inrun'&&j.u<14"); await shot('2-rozbieg');
    await game.tick(3000, "j.phase==='flight'&&j.x>j.hill.n*0.4"); await shot('3-lot');
    await game.tick(6000, landed); await game.tick(6); await shot('4-ladowanie');
    await game.tick(60); await shot('5-odjazd');
    await game.tick(3000, "m==='result'"); await game.tick(20); await shot('6-wynik');
  },
  /** Trzy kadry wzorcowe z src/game/kadr.js, bez paska z przyciskami. */
  async kadr(game, shot) {
    await game.page.addStyleTag({ content: '.kadr { display: none !important; }' });
    for (const [i, id] of ['rozbieg', 'lot-tyl', 'lot-bok'].entries()) { await game.page.evaluate((n) => document.querySelector(`.kadr [data-i="${n}"]`).click(), i); await game.tick(3); await shot(id); }
  },
  async upadki(game, shot) {
    const cases = { stall: { air: false }, impact: { land: 0.15 }, unprepared: { land: 0.01 }, balance: { out: false, land: 0.2, type: 'parallel' }, tumble: { force: -1 } };
    await game.click('[data-do=train]');
    for (const [name, bot] of Object.entries(cases)) {
      for (let i = 0; i < 12; i++) {
        await game.bot(bot);
        await game.tick(9000, "j.fall||m==='result'");
        if (await game.page.evaluate((n) => __halny.jump.fall === n, name)) break;
        await game.tick(3000, "m==='result'"); await game.click('[data-do=next]');
      }
      await game.tick(12); await shot(`${name}-1`);
      await game.tick(6000, "j.phase==='crash'"); await game.tick(25); await shot(`${name}-2`);
      await game.tick(3000, "m==='result'"); await game.tick(5); await shot(`${name}-3-wynik`);
      await game.click('[data-do=next]');
    }
  },
  async konkurs(game, shot) {
    await game.bot(); await game.click('[data-do=comp]'); await game.tick(3); await shot('0-czolowka'); await game.click('[data-do=next]'); await game.tick(3); await shot('0-lista'); await game.click('[data-do=next]');
    await game.tick(20); await shot('1-rywal'); await game.tick(3000, "document.querySelector('.tvbar strong')"); await game.tick(5); await shot('2-wynik-rywala');
    await game.tick(20000, "m==='play'"); await game.tick(3); await shot('3-twoja-kolej');
    await game.tick(9000, "m==='result'"); await game.tick(110); await shot('4-twoj-wynik');
    await game.click('[data-do=next]'); await game.tick(20000, "m==='table'"); await shot('5-tabela');
  },
  async wiatr(game, shot) {
    await game.click('[data-do=wind]'); await game.page.waitForTimeout(400); await game.tick(3); await shot('1-zwykly');
    await game.click('[data-do=range][data-v=mocny]'); await game.click('[data-v="Pralka"]'); await game.page.waitForTimeout(400); await game.tick(3); await shot('2-chory');
    await game.page.evaluate(() => { document.querySelector('.pogoda').scrollTop = 9999; }); await shot('3-dol');
  },
  async menu(game, shot) { await game.tick(60); await shot('menu'); if (o.krotko) return; await game.click('[data-do=settings]'); await game.tick(2); await shot('ustawienia'); },
  /** Szesc kadrow lotu w chorym wietrze, rowno co kawalek czasu, i wynik. */
  async chory(game, shot) {
    await game.click('[data-do=train]'); await game.bot({ land: 0.6 });
    await game.tick(3000, "j.phase!=='gate'&&(j.phase!=='inrun'||j.u<1)");
    for (let i = 1; i <= 5; i++) { await game.tick(+(o.every ?? 1.5) * 60, landed); await shot(`${o.preset ?? 'Winda'}-${i}`); }
    await game.tick(12000, landed); await game.tick(20); await shot(`${o.preset ?? 'Winda'}-6-ziemia`);
    await game.tick(3000, "m==='result'"); await game.tick(5); await shot(`${o.preset ?? 'Winda'}-7-wynik`);
  },
  async komin(game, shot) {
    await game.click('[data-do=train]'); await game.bot({ land: 0.6 });
    await game.tick(3000, "j.phase==='flight'&&j.airTime>2.5"); await shot('1-w-gore'); await game.tick(3000, "j.phase==='flight'&&j.vy<-3&&j.airTime>4"); await shot('2-szczyt');
    await game.tick(6000, landed); await game.tick(20); await shot('3-gleba'); await game.tick(3000, "m==='result'"); await game.tick(5); await shot('4-wynik');
  },
};
const name = o.set ?? 'skok', game = await open(name === 'komin' ? { wind: SPOT(28) } : name === 'chory' ? { wind: { ...SPOT(0), wild: { on: true, ...WILD_PRESETS[o.preset ?? 'Winda'] } } } : {}, name === 'kadr' ? '&kadr=1' : '');
await SETS[name](game, (file) => game.shot(`${out}/${name}-${hill}-${width}-${file}.png`));
console.log(name, hill, width, game.errors.length ? game.errors : 'bez bledow');
await game.close();
