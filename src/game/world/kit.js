// Sprzatanie po scenie.
/** Zwalnia pamiec karty: geometrie, materialy z teksturami, bufory instancji i mapy cieni swiatel. Tekstury wspolne (shared) zostaja, bo zaraz wezmie je nastepna skocznia. */
export function disposeTree(root) {
  root.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [o.material].flat()) {
      if (!m) continue;
      for (const v of Object.values(m)) if (v?.isTexture && !v.shared) v.dispose();
      m.dispose();
    }
    if (o.isLight || o.isInstancedMesh) o.dispose();
  });
}
