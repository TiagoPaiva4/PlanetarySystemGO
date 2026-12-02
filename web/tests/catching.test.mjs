import { test } from 'node:test';
import assert from 'node:assert/strict';
import { proximity, toSteps, nearestUncaught, thresholdsFor, CATCH_M, NEAR_M, STEP_M } from '../js/core/catching.js';

test('constants', () => {
  assert.equal(CATCH_M, 1.5);
  assert.equal(NEAR_M, 4);
  assert.equal(STEP_M, 0.6);
});

test('proximity thresholds', () => {
  assert.equal(proximity(1.49, 5, 15), 'catchable');
  assert.equal(proximity(1.5, 5, 15), 'near');
  assert.equal(proximity(3.99, 5, 15), 'near');
  assert.equal(proximity(4, 5, 15), 'far');
});

test('out of bounds wins over catchable', () => {
  assert.equal(proximity(1, 17.01, 15), 'out');
  assert.equal(proximity(1, 17, 15), 'catchable');
});

test('toSteps', () => {
  assert.equal(toSteps(0.1), 1);
  assert.equal(toSteps(6), 10);
});

test('nearestUncaught', () => {
  const orbits = [
    { id: 'sol', radius: 0, omega: 0, startAngle: 0 },
    { id: 'a', radius: 2, omega: 0, startAngle: 0 }, // at (0, 2)? see positionAt convention
    { id: 'b', radius: 6, omega: 0, startAngle: 0 },
  ];
  const r = nearestUncaught({ x: 0, z: 0 }, orbits, new Set(['sol']), 0);
  assert.equal(r.id, 'a');
  assert.ok(Math.abs(r.dist - 2) < 1e-9);
  assert.equal(typeof r.bearing, 'number');
  assert.equal(nearestUncaught({ x: 0, z: 0 }, orbits, new Set(['sol', 'a', 'b']), 0), null);
});

test('thresholds shrink in a small room', () => {
  assert.deepEqual(thresholdsFor(30), { catchM: 1.5, nearM: 4 });
  const room = thresholdsFor(4);
  assert.ok(room.catchM >= 0.4 && room.catchM <= 0.6, String(room.catchM));
  assert.ok(room.nearM > room.catchM && room.nearM <= 1.5, String(room.nearM));
  assert.equal(proximity(0.45, 1, 2, room.catchM, room.nearM), 'catchable');
  assert.equal(proximity(1.0, 1, 2, room.catchM, room.nearM), 'near');
});
