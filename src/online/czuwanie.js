// Ekran telefonu nie gasnie, dopoki gracz jest w pokoju. Przegladarka zabiera te zgode, gdy karta znika, wiec po powrocie trzeba poprosic jeszcze raz.
export function createAwake(nav = globalThis.navigator, doc = globalThis.document) {
  let wanted = false, lock = null, asking = false;
  async function ask() {
    if (!wanted || lock || asking || !nav?.wakeLock || doc?.visibilityState === 'hidden') return; asking = true;
    try { const got = await nav.wakeLock.request('screen'); if (!wanted) await got.release(); else { lock = got; got.addEventListener?.('release', () => { if (lock === got) lock = null; }); } } catch { /* tryb oszczedzania baterii odmawia, gra dziala dalej */ }
    asking = false;
  }
  doc?.addEventListener('visibilitychange', ask);
  return { get on() { return !!lock; }, set(on) { if (wanted === on) { return void ask(); } wanted = on; if (on) return void ask(); const was = lock; lock = null; was?.release().catch(() => {}); } };
}
