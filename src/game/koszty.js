// Drogie rzeczy w klatce, ktore pomiar umie wylaczyc po kolei: [nazwa, wylacz, wlacz].
export function costs({ view, world, jumper }) {
  const hide = (name, o) => [name, () => { o.visible = false; }, () => { o.visible = true; }], tune = (name, off, on) => [name, () => view.post.tune(off), () => view.post.tune(on)];
  const now = view.post.level;
  return [
    ...world.parts.filter((p) => p.name).map((p) => hide(p.name, p.object)), hide('skoczek', jumper.root),
    ['cienie', () => { view.renderer.shadowMap.autoUpdate = false; }, () => { view.renderer.shadowMap.autoUpdate = true; }],
    tune('rozmycie', { blur: 0 }, { blur: now.blur }), tune('mgła', { haze: 0 }, { haze: now.haze }), tune('krawędzie', { samples: 0 }, { samples: now.samples }),
  ];
}
