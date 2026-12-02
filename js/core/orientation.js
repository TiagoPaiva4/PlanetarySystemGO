// Orientação do telemóvel a partir da bússola/acelerómetro (deviceorientation).
// Quaterniões como [x, y, z, w]. Mundo: -z = norte, +x = este, +y = cima.

const D2R = Math.PI / 180;

function fromEulerYXZ(x, y, z) {
  const c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2);
  const s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2);
  return [
    s1 * c2 * c3 + c1 * s2 * s3,
    c1 * s2 * c3 - s1 * c2 * s3,
    c1 * c2 * s3 - s1 * s2 * c3,
    c1 * c2 * c3 + s1 * s2 * s3,
  ];
}

export function multiply(a, b) {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  return [
    ax * bw + aw * bx + ay * bz - az * by,
    ay * bw + aw * by + az * bx - ax * bz,
    az * bw + aw * bz + ax * by - ay * bx,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}

const Q_CAMERA = [-Math.SQRT1_2, 0, 0, Math.SQRT1_2]; // câmara olha para fora do ecrã

/**
 * alpha, beta, gamma em graus (DeviceOrientationEvent); screenDeg = ângulo do ecrã (0 em retrato).
 * Mesma conversão que o DeviceOrientationControls do three.js.
 */
export function orientationToQuaternion(alpha, beta, gamma, screenDeg = 0) {
  let q = fromEulerYXZ(beta * D2R, alpha * D2R, -gamma * D2R);
  q = multiply(q, Q_CAMERA);
  const h = (-screenDeg * D2R) / 2;
  return multiply(q, [0, 0, Math.sin(h), Math.cos(h)]);
}

/** Direção para onde a câmara aponta, no plano do chão (rad, 0 = -z, positivo para +x). */
export function headingFromQuaternion([x, y, z, w]) {
  const fx = -2 * (x * z + w * y);
  const fz = -(1 - 2 * (x * x + y * y));
  return Math.atan2(fx, -fz);
}

/** Interpolação esférica: t = 0 → a, t = 1 → b. */
export function slerp(a, b, t) {
  let [bx, by, bz, bw] = b;
  let cos = a[0] * bx + a[1] * by + a[2] * bz + a[3] * bw;
  if (cos < 0) { cos = -cos; bx = -bx; by = -by; bz = -bz; bw = -bw; }
  let k0;
  let k1;
  if (cos > 0.9995) {
    k0 = 1 - t;
    k1 = t;
  } else {
    const th = Math.acos(cos);
    const s = Math.sin(th);
    k0 = Math.sin((1 - t) * th) / s;
    k1 = Math.sin(t * th) / s;
  }
  const r = [a[0] * k0 + bx * k1, a[1] * k0 + by * k1, a[2] * k0 + bz * k1, a[3] * k0 + bw * k1];
  const n = Math.hypot(...r);
  return r.map((v) => v / n);
}
