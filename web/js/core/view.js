// Ajudas de visualização (puras, testáveis).

/** Escala para um planeta nunca parecer mais pequeno que `minAngle` (rad) visto de `dist` m. */
export function apparentScale(size, dist, minAngle = 0.05) {
  return Math.max(1, (minAngle * dist) / size);
}

/**
 * Posição no radar (círculo de raio 1): à frente do jogador = em cima.
 * target/player em metros no chão; player.heading em rad (0 = -z, positivo para +x).
 * @returns {{x:number, y:number, edge:boolean}}
 */
export function radarPoint(target, player, rangeM) {
  const dx = target.x - player.x;
  const dz = target.z - player.z;
  const h = player.heading;
  const fwd = dx * Math.sin(h) - dz * Math.cos(h);
  const right = dx * Math.cos(h) + dz * Math.sin(h);
  let x = right / rangeM;
  let y = -fwd / rangeM;
  const r = Math.hypot(x, y);
  const edge = r > 1;
  if (edge) { x /= r; y /= r; }
  return { x, y, edge };
}

/** Numa sala (< 20 m) os planetas encolhem na mesma proporção que as órbitas. */
export function bodyScaleFor(diameterM) {
  return diameterM < 20 ? diameterM / 20 : 1;
}
