// Contador de passos com o acelerómetro (funciona sem giroscópio).
//
// - A gravidade é estimada continuamente (cada telemóvel tem um desvio diferente de 9,81).
// - O limiar adapta-se à força dos passos recentes: quem anda com o telemóvel firme
//   na mão tem oscilações pequenas, quem anda aos saltos tem grandes.

/**
 * push({x, y, z, t}) devolve o número de passos novos (normalmente 0 ou 1). t em ms.
 * Só conta quando há marcha: 3 "batidas" seguidas a ritmo de passo. Os passos dessas
 * 3 batidas são contados de uma vez quando a marcha é confirmada. Safanões soltos
 * (virar o telemóvel, apontar) não contam.
 */
export function createStepDetector({
  minIntervalMs = 300, // máx. ~3 passos/s
  smoothing = 0.35, // filtro passa-baixo do sinal
  minThreshold = 0.35, // m/s² — abaixo disto é ruído
  maxThreshold = 1.2,
  sensitivity = 0.35, // limiar = sensibilidade × força média dos passos recentes
} = {}) {
  let gravity = null;
  let f = 0;
  let armed = true;
  let last = -Infinity;
  let peak = 0;
  let peakAvg = 1.5; // força típica inicial de um passo
  const threshold = () => Math.min(maxThreshold, Math.max(minThreshold, sensitivity * peakAvg));
  const MIN_GAP = 250;
  const MAX_GAP = 1300; // mais lento que isto já não é andar
  const CONFIRM = 3;
  let walking = false;
  let pending = [];
  let lastBeat = -Infinity;

  // decide se uma "batida" é um passo
  function beat(t) {
    const gap = t - lastBeat;
    lastBeat = t;
    if (walking && gap <= MAX_GAP) return 1;
    walking = false;
    if (pending.length && (gap < MIN_GAP || gap > MAX_GAP)) pending = [];
    pending.push(t);
    if (pending.length >= CONFIRM) {
      walking = true;
      const n = pending.length;
      pending = [];
      return n;
    }
    return 0;
  }

  return {
    push({ x, y, z, t }) {
      const mag = Math.hypot(x, y, z);
      gravity = gravity === null ? mag : gravity + 0.01 * (mag - gravity);
      f += smoothing * (mag - gravity - f);

      if (!armed) {
        peak = Math.max(peak, f);
        if (f < 0) {
          // fim do passo: aprender a força dele
          peakAvg += 0.3 * (peak - peakAvg);
          armed = true;
        }
        return 0;
      }
      if (f > threshold() && t - last >= minIntervalMs) {
        armed = false;
        last = t;
        peak = f;
        return beat(t);
      }
      return 0;
    },
  };
}

/** Deslocação de um passo na direção `heading` (rad, 0 = -z, positivo para +x). */
export function stepOffset(heading, len) {
  return { dx: Math.sin(heading) * len, dz: -Math.cos(heading) * len };
}
