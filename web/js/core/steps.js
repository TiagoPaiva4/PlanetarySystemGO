// Contador de passos com o acelerómetro (funciona sem giroscópio).
//
// - A gravidade é estimada continuamente (cada telemóvel tem um desvio diferente de 9,81).
// - O limiar adapta-se à força dos passos recentes: quem anda com o telemóvel firme
//   na mão tem oscilações pequenas, quem anda aos saltos tem grandes.

/**
 * push({x, y, z, t}) devolve true quando há um passo novo. t em ms.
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
        return false;
      }
      if (f > threshold() && t - last >= minIntervalMs) {
        armed = false;
        last = t;
        peak = f;
        return true;
      }
      return false;
    },
  };
}

/** Deslocação de um passo na direção `heading` (rad, 0 = -z, positivo para +x). */
export function stepOffset(heading, len) {
  return { dx: Math.sin(heading) * len, dz: -Math.cos(heading) * len };
}
