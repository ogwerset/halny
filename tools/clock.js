// Wstrzykiwany przed gra: sztuczny czas i losowosc. Klatka idzie tylko po __tick(), wiec kadry sa zawsze te same.
(() => {
  let now = 1000, queue = [], id = 0, a = 12345;
  performance.now = () => now;
  Date.now = () => 1700000000000;
  Math.random = () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; };
  window.requestAnimationFrame = (f) => { queue.push([++id, f]); return id; };
  window.cancelAnimationFrame = (i) => { queue = queue.filter((x) => x[0] !== i); };
  window.__draw = false; window.__ms = 1000 / 60; // __ms: ile trwa klatka
  let last = null;
  /** n klatek po 1/60 s albo krocej, jesli until() zwroci prawde. */
  window.__tick = (n = 1, until = null) => {
    for (let k = 0; k < n; k++) {
      now += window.__ms;
      const run = queue; queue = [];
      for (const [, f] of run) f(now);
      const v = window.__halny?.view;
      if (v && !v.__real) { v.__real = v.render; v.render = (...x) => { last = x; if (window.__draw) v.__real(...x); }; }
      if (until?.()) return true;
    }
    return false;
  };
  window.__paint = () => { if (last) window.__halny.view.__real(...last); };
})();
