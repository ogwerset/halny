"""Stawy skoczka w pozie A, z = 0 to podeszwa buta. Do nich dopasowane sa cialo (czlowiek.py), stroj i kosci."""
from sdf import V

HIP, KNEE, ANKLE = V(0.0, 0.094, 0.925), V(0.012, 0.108, 0.505), V(-0.012, 0.12, 0.105)
SHOULDER, ELBOW, WRIST = V(-0.014, 0.198, 1.446), V(-0.014, 0.362, 1.209), V(0.016, 0.507, 0.999)


def flip(part):
    (field, lo, hi), k = part
    return (lambda p: field(p * V(1, -1, 1)), V(lo[0], -hi[1], lo[2]), V(hi[0], -lo[1], hi[2])), k
