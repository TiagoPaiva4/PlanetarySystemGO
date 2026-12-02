// Contador de passos com o acelerómetro (funciona sem giroscópio).

const G = 9.81;

/**
 * Deteta passos a partir de amostras de aceleração com gravidade (m/s²).
 * push({x, y, z, t}) devolve true quando há um passo novo. t em ms.
 */
export function createStepDetector({ threshold = 1.2, minIntervalMs = 300, smoothing = 0.2 } = {}) {
  let f = 0;
  let armed = true;
  let last = -Infinity;
  return {
    push({ x, y, z, t }) {
      const m = Math.hypot(x, y, z) - G;
      f += smoothing * (m - f);
      if (armed && f > threshold && t - last >= minIntervalMs) {
        armed = false;
        last = t;
        return true;
      }
      if (!armed && f < threshold * 0.3) armed = true;
      return false;
    },
  };
}

/** Deslocação de um passo na direção `heading` (rad, 0 = -z, positivo para +x). */
export function stepOffset(heading, len) {
  return { dx: Math.sin(heading) * len, dz: -Math.cos(heading) * len };
}
