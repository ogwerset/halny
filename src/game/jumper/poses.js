// Pozy skoczka jako dane.
// shin/thigh/torso/arm: katy w stopniach (0 = przod, 90 = gora); v: rozwarcie nart; split: wykrok; wide: rozlozenie rak
export const POSES = {
  sit:      { shin: 76, thigh: 172, torso: 62, arm: -60, v: 0, split: 0, wide: 0.1 },
  crouch:   { shin: 58, thigh: 158, torso: 6, arm: 184, v: 0, split: 0, wide: 0.04 },
  push:     { shin: 62, thigh: 72, torso: 38, arm: 205, v: 2, split: 0, wide: 0.08 },
  flight:   { shin: 34, thigh: 27, torso: 17, arm: 196, v: 15, split: 0, wide: 0.17 },
  reach:    { shin: 62, thigh: 78, torso: 58, arm: 20, v: 7, split: 0.12, wide: 0.55 },
  telemark: { shin: 74, thigh: 112, torso: 80, arm: 8, v: 0, split: 0.62, wide: 0.75 },
  parallel: { shin: 60, thigh: 138, torso: 50, arm: 5, v: 1, split: 0, wide: 0.6 },
  stand:    { shin: 84, thigh: 97, torso: 84, arm: -75, v: 4, split: 0, wide: 0.12 },
  cheer:    { shin: 84, thigh: 96, torso: 92, arm: 80, v: 4, split: 0, wide: 0.45 },
  sprawl:   { shin: 12, thigh: 25, torso: 5, arm: 30, v: 28, split: 0.5, wide: 0.7 },
};
