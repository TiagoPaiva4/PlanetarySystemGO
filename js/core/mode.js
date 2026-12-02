// Escolha do modo de jogo.
// O Chrome pode dizer que suporta AR (ARCore instalado) num telemóvel sem giroscópio,
// onde a câmara fica preta — nesse caso usamos o AR leve.

/**
 * @param {{sim:boolean, arSupported:boolean, hasGyro:boolean|null, forceLite:boolean}} s
 *   hasGyro: true/false se já sabemos, null se ainda não chegaram dados dos sensores.
 * @returns {'sim'|'ar'|'lite'}
 */
export function chooseMode({ sim, arSupported, hasGyro, forceLite }) {
  if (sim) return 'sim';
  if (forceLite || !arSupported || hasGyro === false) return 'lite';
  return 'ar';
}

/** Escuta o acelerómetro uns instantes para saber se há giroscópio (rotationRate). */
export function probeGyro(ms = 1200) {
  return new Promise((resolve) => {
    let seen = false;
    const on = (e) => {
      seen = true;
      if (e.rotationRate && e.rotationRate.alpha != null) { done(true); }
    };
    const done = (v) => { window.removeEventListener('devicemotion', on); clearTimeout(t); resolve(v); };
    const t = setTimeout(() => done(seen ? false : null), ms);
    window.addEventListener('devicemotion', on);
  });
}
