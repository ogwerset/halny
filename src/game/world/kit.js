// Sprzatanie po scenie.
/** Zwalnia pamiec karty: geometrie, materialy z teksturami, bufory instancji i mapy cieni swiatel. */
export function disposeTree(root) {
  root.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [o.material].flat()) {
      if (!m) continue;
      for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
      m.dispose();
    }
    if (o.isLight || o.isInstancedMesh) o.dispose();
  });
}
