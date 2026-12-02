// Modo simulação (?sim=1): joga-se no computador num recreio virtual.
// WASD para andar, rato para olhar. Expõe window.__sim para testes automáticos.

export const isSim = new URLSearchParams(location.search).get('sim') === '1';

export function setupSim(scene, cam) {
  const floor = document.createElement('a-plane');
  floor.setAttribute('rotation', '-90 0 0');
  floor.setAttribute('width', 60);
  floor.setAttribute('height', 60);
  floor.setAttribute('material', 'color: #6b8f4e; roughness: 1');
  scene.appendChild(floor);
  const grid = document.createElement('a-entity');
  grid.setAttribute('position', '0 0.01 0');
  scene.appendChild(grid);
  for (let i = -30; i <= 30; i += 5) {
    const l1 = document.createElement('a-entity');
    l1.setAttribute('line', `start: ${i} 0 -30; end: ${i} 0 30; color: #4f6e38`);
    const l2 = document.createElement('a-entity');
    l2.setAttribute('line', `start: -30 0 ${i}; end: 30 0 ${i}; color: #4f6e38`);
    grid.append(l1, l2);
  }
  scene.setAttribute('background', 'color: #9fd3ff');
  cam.setAttribute('wasd-controls', 'acceleration: 25');
  cam.setAttribute('look-controls', 'enabled: true; pointerLockEnabled: false');
}

/**
 * @param {{system: any, getQuestion: () => any, getState: () => string, cam: Element}} deps
 */
export function exposeSimApi({ system, getQuestion, getState, cam }) {
  window.__sim = {
    ready: true,
    teleport(x, z) {
      const o = system.origin;
      cam.object3D.position.set(x + o.x, cam.object3D.position.y, z + o.z);
    },
    positions: () => system.positions(),
    visibleIds: () => system.visibleIds(),
    question: () => getQuestion(),
    state: () => getState(),
  };
}
