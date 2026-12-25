"""Szwy i ciecie siatki dokladnie po linii, wiec granica koloru jest rowna, a nie w zabki."""
import numpy as np

# szew boczny i wewnetrzny patrzac z boku: wysokosc i x. Dzieli noge i tulow na rowny przod i tyl, jak w przepisach FIS
SEAM = np.array([(.0, -.012), (.2, -.010), (.35, -.012), (.505, .003), (.62, .014), (.78, .022), (.9, .012), (1.0, .0), (1.2, -.012), (1.7, -.014)])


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
