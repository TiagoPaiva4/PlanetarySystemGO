/* global AFRAME, THREE */
// "AR leve": para telemóveis sem ARCore/giroscópio (ex.: Galaxy A14 4G).
// Câmara ao fundo (getUserMedia) + orientação pela bússola + posição pelo contador de passos.
import { createStepDetector, stepOffset } from '../core/steps.js';
import { orientationToQuaternion, headingFromQuaternion, slerp } from '../core/orientation.js';
import { STEP_M } from '../core/catching.js';

const EYE_Y = 1.3;
const SMOOTH = 0.12; // quanto da orientação nova entra por frame (menos = mais estável, mais lento)
const SENSOR_TIMEOUT_MS = 2500;

const state = {
  running: false,
  target: null, // quaternião vindo dos sensores
  q: null, // quaternião suavizado
  x: 0,
  z: 0,
  steps: 0,
  samples: 0,
  source: null, // 'absolute' | 'relative' | 'ios'
  stream: null,
};

export function liteAvailable() {
  return typeof window !== 'undefined' && 'DeviceOrientationEvent' in window && !!navigator.mediaDevices?.getUserMedia;
}

function screenAngle() {
  return (screen.orientation && screen.orientation.angle) || window.orientation || 0;
}

function onOrientation(e) {
  if (e.alpha == null || e.beta == null || e.gamma == null) return;
  let alpha = e.alpha;
  let source = e.type === 'deviceorientationabsolute' || e.absolute ? 'absolute' : 'relative';
  if (typeof e.webkitCompassHeading === 'number') { alpha = 360 - e.webkitCompassHeading; source = 'ios'; }
  // Se já recebemos orientação absoluta, ignorar a relativa (evita misturar referências)
  if (state.source === 'absolute' && source === 'relative') return;
  state.source = source;
  state.target = orientationToQuaternion(alpha, e.beta, e.gamma, screenAngle());
  if (!state.q) state.q = state.target;
}

const detector = createStepDetector();
function onMotion(e) {
  const a = e.accelerationIncludingGravity;
  if (!a || a.x == null || !state.q) return;
  state.samples += 1;
  applySteps(detector.push({ x: a.x, y: a.y, z: a.z, t: e.timeStamp || performance.now() }));
}

/** Avança n passos na direção para onde o telemóvel aponta. */
function applySteps(n) {
  if (n <= 0 || !state.q) return;
  const { dx, dz } = stepOffset(headingFromQuaternion(state.q), STEP_M);
  state.x += dx * n;
  state.z += dz * n;
  state.steps += n;
}

/**
 * Tem de ser chamado dentro de um toque (pedidos de permissão).
 * Lança Error('sem-camara') ou Error('sem-bussola').
 */
export async function startLite({ video, cam }) {
  // iPhone: pedir permissão aos sensores (antes de qualquer await)
  const perms = [window.DeviceOrientationEvent?.requestPermission?.(), window.DeviceMotionEvent?.requestPermission?.()];

  window.addEventListener('deviceorientationabsolute', onOrientation);
  window.addEventListener('deviceorientation', onOrientation);
  window.addEventListener('devicemotion', onMotion);

  try { await Promise.all(perms); } catch { /* sem permissão → timeout abaixo */ }

  try {
    state.stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
  } catch (err) {
    stopLite();
    throw new Error('sem-camara');
  }
  video.srcObject = state.stream;
  video.hidden = false;
  try { await video.play(); } catch { /* autoplay com muted deve funcionar */ }

  const t0 = performance.now();
  while (!state.target && performance.now() - t0 < SENSOR_TIMEOUT_MS) {
    await new Promise((r) => setTimeout(r, 100));
  }
  if (!state.target) {
    stopLite(video);
    throw new Error('sem-bussola');
  }

  state.running = true;
  useVideoAsBackground(video, cam.sceneEl);
  cam.setAttribute('camera', 'fov', 60);
  cam.setAttribute('lite-camera', '');
  document.body.classList.add('lite');
  window.__lite = {
    ready: true,
    position: () => ({ x: state.x, z: state.z }),
    heading: () => (state.q ? headingFromQuaternion(state.q) : null),
    steps: () => state.steps,
    samples: () => state.samples,
    step: (n) => applySteps(n), // só para testes automáticos
    source: () => state.source,
    background: () => (state.bg && cam.sceneEl.object3D.background === state.bg.tex ? 'video' : 'nenhum'),
  };
}

/**
 * Desenha a câmara como fundo da própria cena 3D (em vez de um <video> por trás de um
 * canvas transparente, que em alguns Android aparece preto).
 */
function useVideoAsBackground(video, scene) {
  const tex = new THREE.VideoTexture(video);
  if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
  const fit = () => {
    const vw = video.videoWidth || 16;
    const vh = video.videoHeight || 9;
    const canvasAspect = window.innerWidth / window.innerHeight;
    const videoAspect = vw / vh;
    tex.repeat.set(1, 1);
    tex.offset.set(0, 0);
    if (videoAspect > canvasAspect) {
      tex.repeat.x = canvasAspect / videoAspect;
      tex.offset.x = (1 - tex.repeat.x) / 2;
    } else {
      tex.repeat.y = videoAspect / canvasAspect;
      tex.offset.y = (1 - tex.repeat.y) / 2;
    }
  };
  fit();
  video.addEventListener('loadedmetadata', fit);
  window.addEventListener('resize', fit);
  scene.object3D.background = tex;
  state.bg = { tex, fit, scene };
}

export function stopLite(video) {
  state.running = false;
  if (state.bg) {
    window.removeEventListener('resize', state.bg.fit);
    if (state.bg.scene.object3D.background === state.bg.tex) state.bg.scene.object3D.background = null;
    state.bg.tex.dispose();
    state.bg = null;
  }
  window.removeEventListener('deviceorientationabsolute', onOrientation);
  window.removeEventListener('deviceorientation', onOrientation);
  window.removeEventListener('devicemotion', onMotion);
  state.stream?.getTracks().forEach((t) => t.stop());
  state.stream = null;
  state.target = null;
  state.q = null;
  state.source = null;
  if (video) { video.srcObject = null; video.hidden = true; }
  document.body.classList.remove('lite');
}

export function liteSource() { return state.source; }

AFRAME.registerComponent('lite-camera', {
  tick() {
    if (!state.running || !state.target) return;
    state.q = slerp(state.q, state.target, SMOOTH);
    const o = this.el.object3D;
    o.quaternion.set(state.q[0], state.q[1], state.q[2], state.q[3]);
    o.position.set(state.x, EYE_Y, state.z);
  },
});
