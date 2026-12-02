import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apparentScale, radarPoint, bodyScaleFor } from '../js/core/view.js';

test('near planets keep their size, far ones grow so they stay visible', () => {
  assert.equal(apparentScale(0.4, 2), 1);
  const far = apparentScale(0.4, 15);
  assert.ok(far > 1.5, String(far));
  // ângulo aparente mínimo ≈ 0.05 rad
  assert.ok(Math.abs((0.4 * far) / 15 - 0.05) < 1e-9);
});

test('radar puts what is in front of you at the top', () => {
  // jogador na origem a olhar para -z; planeta 5 m à frente
  const p = radarPoint({ x: 0, z: -5 }, { x: 0, z: 0, heading: 0 }, 10);
  assert.ok(Math.abs(p.x) < 1e-9 && Math.abs(p.y + 0.5) < 1e-9);
  // virado para +x (heading 90°): o planeta em -z fica à esquerda
  const q = radarPoint({ x: 0, z: -5 }, { x: 0, z: 0, heading: Math.PI / 2 }, 10);
  assert.ok(Math.abs(q.x + 0.5) < 1e-9 && Math.abs(q.y) < 1e-9, JSON.stringify(q));
});

test('radar clamps far points to the edge', () => {
  const p = radarPoint({ x: 30, z: 0 }, { x: 0, z: 0, heading: 0 }, 10);
  assert.ok(Math.abs(Math.hypot(p.x, p.y) - 1) < 1e-9);
  assert.equal(p.edge, true);
});

test('planet size scales down in a room and stays the same outdoors', () => {
  assert.equal(bodyScaleFor(30), 1);
  assert.equal(bodyScaleFor(20), 1);
  assert.ok(Math.abs(bodyScaleFor(4) - 0.2) < 1e-9);
});
