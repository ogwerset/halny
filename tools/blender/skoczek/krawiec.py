"""Kroj: normalne, brzeg plastronu i siatka tkaniny."""
import numpy as np

from sdf import V


def normals(v, f):
    n = np.zeros_like(v)
    face = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for i in range(3):
        np.add.at(n, f[:, i], face)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


bump = lambda x, width: np.exp(-(x / width) ** 2)


def bib_edge(p):
    """Dodatnie pod plastronem, w metrach od jego brzegu."""
    x, y, z = p[:, 0], np.abs(p[:, 1]), p[:, 2]
    arm = np.interp(z, [.9, 1.2, 1.31, 1.4, 1.5], [.26, .24, .188, .167, .16]) - y
    neck = (np.hypot(y / .086, (z - 1.535 + .018 * np.clip(x / .05 + .5, 0, 1)) / .062) - 1) * .062
    return np.minimum(np.minimum(z - 1.0, arm), neck)


def wrap(v, f, scale=.12):
    """UV dla faktury materialu: rzut na te os, na ktora patrzy trojkat. Na rog trojkata, w jednostkach plytki."""
    p = v[f]
    n = np.abs(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]))
    axis = np.argmax(n * V(1, 1, .6), 1)
    pick = np.array([(1, 2), (0, 2), (0, 1)])[axis]
    return np.stack([np.take_along_axis(p, pick[:, None, i:i + 1].repeat(3, 1), 2)[..., 0] for i in (0, 1)], -1).reshape(-1, 2) / scale
