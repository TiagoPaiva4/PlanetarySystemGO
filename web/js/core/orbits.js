// Órbitas à escala do recreio. Unidades: metros, segundos, radianos.
// Convenção: Sol na origem; ângulo 0 = à frente (-z), cresce no sentido horário visto de cima.

export const MAX_SPEED = 0.4; // m/s — passo calmo de criança
const INNER_RADIUS = 2;
const GOLDEN_ANGLE = 2.39996;

/**
 * @param {{id:string}[]} bodies  corpos ordenados (Sol primeiro)
 * @param {20|30|40} diameterM    diâmetro do espaço de jogo
 * @returns {{id:string, radius:number, omega:number, startAngle:number}[]}
 */
export function buildSystem(bodies, diameterM) {
  const outer = diameterM / 2 - 1;
  const planets = bodies.length - 1;
  const step = planets > 1 ? (outer - INNER_RADIUS) / (planets - 1) : 0;
  return bodies.map((b, i) => {
    if (i === 0) return { id: b.id, radius: 0, omega: 0, startAngle: 0 };
    const radius = INNER_RADIUS + (i - 1) * step;
    const speed = MAX_SPEED * Math.sqrt(INNER_RADIUS / radius);
    return { id: b.id, radius, omega: speed / radius, startAngle: i * GOLDEN_ANGLE };
  });
}

/** Posição no chão (x, z) relativa ao Sol no instante tSec. */
export function positionAt(orbit, tSec) {
  if (orbit.radius === 0) return { x: 0, z: 0 };
  const a = orbit.startAngle + orbit.omega * tSec;
  return { x: orbit.radius * Math.sin(a), z: -orbit.radius * Math.cos(a) };
}
