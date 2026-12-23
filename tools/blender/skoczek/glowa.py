"""Glowa, kask i gogle. Widac tylko dol twarzy i szyje, wiec czubek glowy jest uproszczony."""
import numpy as np

from sdf import V, ball, box, mesh, tube, turn
from cialo import flip

EYES = 1.664


def head(step=0.0035):
    half = [
        (ball((0.056, 0.04, 1.632), (0.03, 0.022, 0.022)), .025),              # policzek
        (ball((0.101, 0.0105, 1.6205), (0.0095, 0.0075, 0.0075)), .008),        # skrzydelko nosa
        (tube((0.012, 0.056, 1.605), (0.06, 0.028, 1.566), [[0, .014, .014, .014, .014], [1, .013, .013, .013, .013]], front=(0, 0, 1)), .03),  # zuchwa
        (tube((-0.03, 0.05, 1.6), (0.012, 0.012, 1.485), [[0, .012, .012, .012, .012], [1, .009, .009, .009, .009]]), .03),                      # miesien szyi
    ]
    parts = [
        (ball((-0.012, 0, 1.69), (0.098, 0.077, 0.084)), 0),
        (ball((0.03, 0, 1.635), (0.062, 0.06, 0.085)), .03),
        (ball((0.04, 0, 1.588), (0.05, 0.046, 0.034)), .03),
        (ball((0.077, 0, 1.564), (0.017, 0.02, 0.0145)), .022),
        (tube((0.084, 0, 1.672), (0.109, 0, 1.6235), [[0, .008, .012, .0085, .0085], [.6, .0085, .014, .0085, .0085], [1, .0095, .012, .01, .01]]), .012),
        (tube((0.0885, -0.021, 1.6), (0.0885, 0.021, 1.6), [[0, .003, .008, .003, .003], [.5, .0075, .01, .0045, .005], [1, .003, .008, .003, .003]]), .006),
        (tube((0.0865, -0.018, 1.589), (0.0865, 0.018, 1.589), [[0, .003, .008, .003, .003], [.5, .0078, .01, .0055, .0055], [1, .003, .008, .003, .003]]), .006),
        (tube((-0.026, 0, 1.44), (-0.004, 0, 1.6), [[0, .058, .062, .062, .062], [.5, .052, .058, .056, .056], [1, .05, .06, .056, .056]]), .035),
        (ball((0.031, 0, 1.522), (0.012, 0.011, 0.014)), .02),                  # krtan
    ]
    for part in half:
        parts += [part, flip(part)]
    slit = (tube((0.0965, -0.024, 1.5948), (0.0965, 0.024, 1.5948), [[0, .004, .008, .0008, .0008], [1, .004, .008, .0008, .0008]]), .003)
    return mesh(parts, step, carve=[slit])


SHELL = V(-0.012, 0, 1.684), V(0.128, 0.104, 0.112)


def helmet(step=0.004):
    c, r = SHELL
    ear = (ball((0.004, 0.058, 1.632), (0.06, 0.042, 0.07)), .035)
    parts = [(ball(c, r), 0), (ball((-0.048, 0, 1.645), (0.083, 0.09, 0.075)), .05), ear, flip(ear)]
    carve = [
        (ball(c - V(0.002, 0, 0.004), r - 0.015), .004),
        (box((0.115, 0, 1.615), (0.085, 0.074, 0.093), .035, turn('y', -8)), .012),   # otwor na twarz
        (tube((-0.03, 0, 1.45), (0.0, 0, 1.64), [[0, .1, .066, .072, .072], [1, .09, .07, .078, .078]]), .012),
    ]
    return mesh(parts, step, carve=carve)


def _shell(points, normals, thick):
    """Zamknieta plytka z siatki punktow (n x m) o grubosci thick."""
    n, m = points.shape[:2]
    front, back = points.reshape(-1, 3), (points - normals * thick).reshape(-1, 3)
    at = np.arange(n * m).reshape(n, m)
    quads = np.stack([at[:-1, :-1], at[1:, :-1], at[1:, 1:], at[:-1, 1:]], -1).reshape(-1, 4)
    edge = np.concatenate([at[:, 0], at[-1, 1:], at[::-1, -1][1:], at[0, ::-1][1:-1]])
    ring = np.stack([np.roll(edge, -1), edge, edge + n * m, np.roll(edge, -1) + n * m], -1)
    return np.concatenate([front, back]), np.concatenate([quads, quads[:, ::-1] + n * m, ring])


def _band(phi, v, low, high, out):
    """Punkty na gietej tasmie gogli: phi w stopniach od przodu, v od -1 do 1."""
    a = np.radians(phi)
    flat = np.stack([np.cos(a) / 0.078, np.sin(a) / 0.092], -1)
    rad = 1 / np.linalg.norm(flat, axis=-1)
    bulge = out + 0.007 * (1 - v ** 2)
    n = np.stack([np.cos(a), np.sin(a), 0.25 * v], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    z = EYES + 0.004 + np.where(v > 0, v * high, v * low)
    p = np.stack([0.036 + rad * np.cos(a), rad * np.sin(a), z], -1) + n * bulge[..., None]
    return p, n


def _limits(phi):
    side = np.clip((np.abs(phi) - 38) / 32, 0, 1) ** 2
    nose = np.exp(-(phi / 11) ** 2)
    return 0.036 - 0.016 * side - 0.013 * nose, 0.036 - 0.014 * side


def goggles():
    """-> szyba, ramka z paskiem"""
    phi, v = np.meshgrid(np.linspace(-68, 68, 41), np.linspace(-1, 1, 11), indexing='ij')
    low, high = _limits(phi)
    lens = _shell(*_band(phi * .97, v, low - .004, high - .004, np.full_like(phi, .0095)), .004)
    rim = []
    for part in ((-1.0, -.8), (.8, 1.0)):
        q, w = np.meshgrid(np.linspace(-70, 70, 41), np.linspace(*part, 4), indexing='ij')
        lo, hi = _limits(q)
        rim.append(_shell(*_band(q, w, lo, hi, np.full_like(q, .0125)), .017))
    for part in ((-72, -66), (66, 72)):
        q, w = np.meshgrid(np.linspace(*part, 4), np.linspace(-1, 1, 9), indexing='ij')
        lo, hi = _limits(q)
        rim.append(_shell(*_band(q, w, lo, hi, np.full_like(q, .0125)), .017))
    c, r = SHELL
    q, w = np.meshgrid(np.radians(np.linspace(52, 308, 49)), np.linspace(-.02, .02, 4), indexing='ij')
    z = EYES + 0.006 + w + 0.01 * np.sin((q - np.radians(52)) / np.radians(256) * np.pi)
    k = np.sqrt(np.clip(1 - ((z - c[2]) / r[2]) ** 2, 0, 1))
    n = np.stack([np.cos(q) / r[0], np.sin(q) / r[1], np.zeros_like(q)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    p = np.stack([c[0] + r[0] * k * np.cos(q), c[1] + r[1] * k * np.sin(q), z], -1)
    # z tylu skorupa kasku jest grubsza niz elipsoida, wiec pasek lezy troche dalej
    p += n * (0.004 + 0.011 * np.clip(-np.cos(q), 0, 1) + 0.006 * np.abs(np.sin(q)))[..., None]
    rim.append(_shell(p, n, .004))
    vs, fs, at = [], [], 0
    for a, b in rim:
        vs.append(a); fs.append(b + at); at += len(a)
    return lens, (np.concatenate(vs), np.concatenate(fs))
