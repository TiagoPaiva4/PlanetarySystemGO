import { positionAt } from './orbits.js';

export const CATCH_M = 1.5; // distância para apanhar
export const NEAR_M = 4; // distância para "estás perto!"
export const STEP_M = 0.6; // um passo de criança
export const OUT_MARGIN_M = 2; // tolerância fora do espaço

/**
 * @param {number} distM               distância ao planeta
 * @param {number} playerRadiusFromSun distância do jogador ao Sol
 * @param {number} spaceRadius         raio do espaço de jogo
 * @returns {'out'|'catchable'|'near'|'far'}
 */
export function proximity(distM, playerRadiusFromSun, spaceRadius, catchM = CATCH_M, nearM = NEAR_M) {
  if (playerRadiusFromSun > spaceRadius + OUT_MARGIN_M) return 'out';
  if (distM < catchM) return 'catchable';
  if (distM < nearM) return 'near';
  return 'far';
}

/** Distâncias de captura para o tamanho do espaço (numa sala tudo encolhe). */
export function thresholdsFor(diameterM) {
  if (diameterM >= 20) return { catchM: CATCH_M, nearM: NEAR_M };
  const catchM = Math.max(0.4, diameterM * 0.12);
  return { catchM, nearM: catchM * 2.5 };
}

export function toSteps(distM) {
  return Math.max(1, Math.round(distM / STEP_M));
}

/**
 * Corpo por apanhar mais próximo do jogador.
 * bearing: ângulo em radianos no plano xz, 0 = -z, positivo para +x.
 */
export function nearestUncaught(player, orbits, caught, tSec) {
  let best = null;
  for (const o of orbits) {
    if (caught.has(o.id)) continue;
    const p = positionAt(o, tSec);
    const dx = p.x - player.x;
    const dz = p.z - player.z;
    const dist = Math.hypot(dx, dz);
    if (!best || dist < best.dist) best = { id: o.id, dist, bearing: Math.atan2(dx, -dz) };
  }
  return best;
}
