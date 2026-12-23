// Wyglad wywrotki. Na razie obrot calej figury; prawdziwe upadki dochodza w zadaniu 14.
export function tumbleTurn(frame) {
  const slide = frame.phase === 'crash' ? Math.min(frame.landedT * 3, 6) : 0;
  return { roll: slide * 0.26, yaw: slide * 0.55 };
}
