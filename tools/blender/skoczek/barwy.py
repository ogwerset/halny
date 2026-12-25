"""Podzial kombinezonu na dwa kolory. Siatka jest cieta dokladnie po linii, wiec granica jest rowna, a nie w zabki."""
import numpy as np

# tylny panel: wysokosc i linia szwu patrzac z boku; wszystko za nia jest w drugim kolorze
BACK = np.array([(.0, -.024), (.3, -.02), (.42, -.012), (.505, -.004), (.62, .002), (.78, .012), (.92, .022), (1.0, .02), (1.08, -.02), (1.16, -.3), (1.7, -.3)])


def border(v):
    """Dodatnie na rekawach i tylnym panelu, ujemne na przodzie. Zero to szew."""
    x, y, z = v[:, 0], np.abs(v[:, 1]), v[:, 2]
    back = np.interp(z, BACK[:, 0], BACK[:, 1]) - x
    sleeve = (y - .167) * .894 + (z - 1.342) * .447 + 1.6 * np.clip(z - 1.335, 0, .2) * np.clip(y - .06, 0, .1)
    sleeve = np.maximum(sleeve, np.minimum(y - .135, (z - 1.2) * .8))        # bok pod pacha jest z tego samego materialu co rekaw, szew chowa sie pod plastronem
    k = .03
    h = np.maximum(k - np.abs(back - sleeve), 0) / k
    return np.maximum(back, sleeve) + h ** 3 * k / 6


def split(v, f, g, snap=6e-4):
    """Tnie trojkaty wzdluz g = 0. -> wierzcholki, trojkaty, strona kazdego trojkata (True = dodatnia)."""
    g = np.where(np.abs(g) < snap, 0.0, g)
    points, cache = list(v), {}

    def cross(a, b):
        key = (min(a, b), max(a, b))
        if key not in cache:
            t = g[a] / (g[a] - g[b])
            points.append(v[a] + (v[b] - v[a]) * t)
            cache[key] = len(points) - 1
        return cache[key]

    out, side = [], []
    s = np.sign(g[f])
    whole = ~((s.max(1) > 0) & (s.min(1) < 0))
    out.append(f[whole]); side.append(s[whole].sum(1) > 0)
    extra, where = [], []
    for tri in f[~whole]:
        sign = np.sign(g[tri])
        if (sign == 0).any():
            i = int(np.nonzero(sign == 0)[0][0]); a, b, c = tri[i], tri[(i + 1) % 3], tri[(i + 2) % 3]
            m = cross(b, c)
            extra += [(a, b, m), (a, m, c)]; where += [g[b] > 0, g[c] > 0]
        else:
            i = int(np.nonzero(sign == -sign.sum())[0][0]); a, b, c = tri[i], tri[(i + 1) % 3], tri[(i + 2) % 3]
            m, n = cross(a, b), cross(a, c)
            extra += [(a, m, n), (m, b, c), (m, c, n)]; where += [g[a] > 0, g[b] > 0, g[b] > 0]
    if extra:
        out.append(np.array(extra)); side.append(np.array(where))
    return np.array(points), np.concatenate(out), np.concatenate(side)


def specks(f, flag, least):
    """Male wyspy (mniej niz least trojkatow) wsrod oznaczonych trojkatow: kropki po cieciu, nie prawdziwe czesci."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    at = np.flatnonzero(flag); g = f[at]; n = f.max() + 1
    a, b = np.concatenate([g[:, [0, 1]], g[:, [1, 2]]]).T
    group = connected_components(coo_matrix((np.ones(len(a)), (a, b)), (n, n)))[1][g[:, 0]]
    out = np.zeros(len(f), bool); out[at] = np.bincount(group)[group] < least
    return out
