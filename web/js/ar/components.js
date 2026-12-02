/* global AFRAME, THREE */
// Componentes A-Frame: sistema solar à volta do Sol e leitura da posição do jogador.
import { positionAt } from '../core/orbits.js';
import { apparentScale } from '../core/view.js';

// O plano das órbitas acompanha a altura do telemóvel: a equipa está sempre ao nível
// dos planetas (nem por cima, nem por baixo). Um pouco abaixo dos olhos para as órbitas
// se verem como anéis e não como uma linha.
const EYE_OFFSET = 0.15;

AFRAME.registerComponent('solar-system', {
  init() {
    this.items = new Map(); // id -> { el, orbit, ring, frozen }
    this.origin = { x: 0, z: 0 };
    this.t0 = performance.now();
    this.pausedAt = null;
    this.el.object3D.visible = false;
  },

  /** Cria os corpos. bodies: planets.json; orbits: buildSystem(). */
  build(bodies, orbits, sizeScale = 1) {
    this.el.innerHTML = '';
    this.items.clear();
    bodies.forEach((src, i) => {
      const b = { ...src, size: src.size * sizeScale };
      const orbit = orbits[i];
      const isSun = orbit.radius === 0;
      const el = document.createElement('a-entity');
      const ball = document.createElement('a-sphere');
      ball.setAttribute('radius', b.size);
      ball.setAttribute('segments-width', 24);
      ball.setAttribute('segments-height', 16);
      ball.setAttribute('material', isSun
        ? `src: ${b.texture}; shader: flat`
        : `src: ${b.texture}; roughness: 1; metalness: 0`);
      ball.setAttribute('animation', `property: rotation; to: 0 360 0; loop: true; dur: ${isSun ? 30000 : 12000}; easing: linear`);
      el.appendChild(ball);
      if (b.id === 'saturno') {
        const r = document.createElement('a-ring');
        r.setAttribute('radius-inner', b.size * 1.3);
        r.setAttribute('radius-outer', b.size * 2);
        r.setAttribute('rotation', '-70 0 0');
        r.setAttribute('material', 'color: #f4d58d; side: double; opacity: 0.85; transparent: true; shader: flat');
        el.appendChild(r);
      }
      // anel de brilho quando a equipa está perto
      const glow = document.createElement('a-ring');
      glow.setAttribute('radius-inner', b.size * 1.15);
      glow.setAttribute('radius-outer', b.size * 1.45);
      glow.setAttribute('look-at-camera', '');
      glow.setAttribute('material', 'color: #ffd23f; shader: flat; side: double; transparent: true; opacity: 0.9');
      glow.setAttribute('visible', false);
      el.appendChild(glow);
      el.dataset.body = b.id;
      this.el.appendChild(el);

      let ring = null;
      if (!isSun) {
        ring = document.createElement('a-ring');
        const half = Math.max(0.015, 0.05 * sizeScale);
        ring.setAttribute('radius-inner', orbit.radius - half);
        ring.setAttribute('radius-outer', orbit.radius + half);
        ring.setAttribute('segments-theta', 96);
        ring.setAttribute('rotation', '-90 0 0');
        ring.setAttribute('material', `color: ${b.color}; shader: flat; transparent: true; opacity: 0.55; side: double`);
        this.el.appendChild(ring);
      }
      this.items.set(b.id, { el, glow, orbit, ring, frozen: null, isSun, hidden: false, size: b.size });
    });
    this._place(this.time());
  },

  setOrigin(x, z) {
    this.origin = { x, z };
    this.el.object3D.position.set(x, this._planeY(), z);
    this.el.object3D.visible = true;
  },

  _planeY() {
    const cam = this.el.sceneEl.camera;
    if (!cam) return 1.15;
    const v = this._cy || (this._cy = new THREE.Vector3());
    cam.getWorldPosition(v);
    return v.y - EYE_OFFSET;
  },

  restartClock() { this.t0 = performance.now(); this.pausedAt = null; },
  pause() { if (this.pausedAt === null) this.pausedAt = performance.now(); },
  resume() {
    if (this.pausedAt !== null) { this.t0 += performance.now() - this.pausedAt; this.pausedAt = null; }
  },
  time() { return ((this.pausedAt ?? performance.now()) - this.t0) / 1000; },

  hide(id) {
    const it = this.items.get(id);
    if (!it) return;
    it.hidden = true;
    it.el.setAttribute('visible', false);
    if (it.ring) it.ring.setAttribute('material', 'opacity', 0.15);
  },

  highlight(id, on) {
    this.highlighted = on ? id : null;
    for (const [bid, it] of this.items) it.glow.object3D.visible = this.highlighted === bid;
  },

  /** Posições atuais (relativas ao Sol) dos corpos visíveis. */
  positions() {
    const out = {};
    for (const [id, it] of this.items) if (!it.hidden) out[id] = this._pos(it, this.time());
    return out;
  },

  visibleIds() { return [...this.items].filter(([, it]) => !it.hidden).map(([id]) => id); },

  /** Posição do jogador relativa ao Sol + direção para onde olha (rad, 0 = -z). */
  player() {
    const cam = this.el.sceneEl.camera;
    if (!cam) return null;
    const p = new THREE.Vector3();
    cam.getWorldPosition(p);
    const d = new THREE.Vector3();
    cam.getWorldDirection(d);
    return { x: p.x - this.origin.x, z: p.z - this.origin.z, heading: Math.atan2(d.x, -d.z) };
  },

  _pos(it, t) { return positionAt(it.orbit, t); },

  _place(t) {
    for (const it of this.items.values()) {
      if (it.hidden) continue;
      const p = this._pos(it, t);
      it.el.object3D.position.set(p.x, 0, p.z);
    }
  },

  tick() {
    if (this.pausedAt === null) this._place(this.time());
    // seguir devagar a altura do telemóvel (criança baixa / alta, telemóvel mais em cima ou em baixo)
    const o = this.el.object3D.position;
    o.y += (this._planeY() - o.y) * 0.05;
    // planetas longe são desenhados maiores para nunca serem só um pontinho
    const cam = this.el.sceneEl.camera;
    if (!cam) return;
    cam.getWorldPosition(this._cam || (this._cam = new THREE.Vector3()));
    const w = this._w || (this._w = new THREE.Vector3());
    for (const [id, it] of this.items) {
      if (it.hidden) continue;
      it.el.object3D.getWorldPosition(w);
      const s = apparentScale(it.size, w.distanceTo(this._cam)) * (this.highlighted === id ? 1.25 : 1);
      it.el.object3D.scale.setScalar(s);
    }
  },
});

AFRAME.registerComponent('look-at-camera', {
  tick() {
    const cam = this.el.sceneEl.camera;
    if (!cam) return;
    const p = new THREE.Vector3();
    cam.getWorldPosition(p);
    this.el.object3D.lookAt(p);
  },
});

/** Deteta perda de rastreio em WebXR. */
AFRAME.registerComponent('tracking-watch', {
  init() { this.lost = false; this.everTracked = false; },
  tick() {
    const scene = this.el.sceneEl;
    if (!scene.is('ar-mode') || !scene.frame) { this.lost = false; return; }
    try {
      const ref = scene.renderer.xr.getReferenceSpace();
      const pose = scene.frame.getViewerPose(ref);
      this.lost = !pose || pose.emulatedPosition === true;
      if (!this.lost) this.everTracked = true;
    } catch {
      this.lost = false;
    }
  },
});

export async function arSupported() {
  try {
    return !!(navigator.xr && (await navigator.xr.isSessionSupported('immersive-ar')));
  } catch {
    return false;
  }
}

export function enterAR(scene) {
  return scene.enterAR();
}
