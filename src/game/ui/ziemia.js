// Ile naprawde zostalo do ziemi. ttg z fizyki zaklada stale tempo zblizania, a ono rosnie, wiec na malych skoczniach 1,3 s z licznika to 0,8 s na zegarku. Tylko do pokazywania: zielone pole i ladowanie licza sie dalej z ttg.
export const SHOW = 1; // s do ziemi, od ktorych na telefonie widac opis i przyciski ladowania: tyle, zeby bylo widac, jak z szarych robia sie zielone
const HIDE = 1.6;        // gdy podmuch jeszcze raz uniesie skoczka, chowaja sie z powrotem
const BACK = 0.1;        // s, z tylu lotu liczy sie, jak szybko rosnie tempo

export function createGround() {
  let log = [], near = false, from = 0;
  return {
    /** f: migawka skoku. Oddaje, czy to juz chwila na ladowanie, i ttg, przy ktorym weszla. */
    update(f, early) {
      if (f.phase !== 'flight') { log = []; near = false; return { near, from }; }
      if (!(f.ttg < 50)) { log = []; return { near: (near = false), from }; }
      const c = f.height / Math.max(f.ttg, 1e-3); while (log.length > 1 && log[1][0] <= f.air - BACK) log.shift();
      const [a, was] = log[0] ?? [f.air, c], grows = f.air > a ? (c - was) / (f.air - a) : 0, left = grows > 0.1 ? (Math.sqrt(c * c + 2 * grows * f.height) - c) / grows : f.ttg;
      if (!log.length || f.air > log.at(-1)[0]) log.push([f.air, c]);
      const now = left < (near ? HIDE : SHOW) && f.air > early; if (now && !near) from = f.ttg; near = now; return { near, from };
    },
  };
}
