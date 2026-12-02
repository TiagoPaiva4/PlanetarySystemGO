import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStepDetector, stepOffset } from '../js/core/steps.js';
import { orientationToQuaternion, headingFromQuaternion, slerp } from '../js/core/orientation.js';

const G = 9.81;
function feed(det, fn, seconds, hz = 60) {
  let steps = 0;
  for (let i = 0; i < seconds * hz; i++) {
    const t = (i / hz) * 1000;
    steps += Number(det.push({ x: 0, y: fn(i / hz), z: 0, t }));
  }
  return steps;
}

test('walking at 2 steps/s for 5 s counts about 10 steps', () => {
  const steps = feed(createStepDetector(), (s) => G + 3 * Math.sin(2 * Math.PI * 2 * s), 5);
  assert.ok(steps >= 9 && steps <= 11, String(steps));
});

test('gentle walking with the phone held steady still counts', () => {
  // telemóvel firme na mão: oscilação vertical pequena (~1 m/s²)
  const steps = feed(createStepDetector(), (s) => G + 1.0 * Math.sin(2 * Math.PI * 1.8 * s), 5);
  assert.ok(steps >= 8 && steps <= 10, String(steps));
});

test('slow walk with uneven steps counts every step', () => {
  // passos de força desigual: um forte, um fraco
  const steps = feed(createStepDetector(), (s) => G + (Math.floor(s * 1.6) % 2 ? 0.8 : 2.0) * Math.sin(2 * Math.PI * 1.6 * s), 5);
  assert.ok(steps >= 7 && steps <= 9, String(steps));
});

test('moving the phone around (isolated jolts) counts no steps', () => {
  // um safanão forte a cada 2 s: virar o telemóvel, apontar, guardar no bolso
  const jolt = (s) => { const p = s % 2; return p < 0.25 ? G + 4 * Math.sin((Math.PI * p) / 0.25) : G; };
  assert.equal(feed(createStepDetector(), jolt, 10), 0);
});

test('two jolts then stop is not walking', () => {
  const two = (s) => (s < 1 ? G + 3 * Math.sin(2 * Math.PI * 2 * s) : G);
  assert.equal(feed(createStepDetector(), two, 4), 0);
});

test('standing still with sensor noise counts no steps', () => {
  let seed = 1;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
  assert.equal(feed(createStepDetector(), () => G + 0.6 * rnd(), 5), 0);
});

test('fast shaking is capped by the minimum step interval', () => {
  const steps = feed(createStepDetector(), (s) => G + 4 * Math.sin(2 * Math.PI * 8 * s), 5);
  assert.ok(steps <= 17, String(steps));
});

test('stepOffset follows the heading convention (0 = -z, + toward +x)', () => {
  const n = stepOffset(0, 0.6);
  assert.ok(Math.abs(n.dx) < 1e-9 && Math.abs(n.dz + 0.6) < 1e-9);
  const e = stepOffset(Math.PI / 2, 0.6);
  assert.ok(Math.abs(e.dx - 0.6) < 1e-9 && Math.abs(e.dz) < 1e-9);
});

const deg = (r) => (r * 180) / Math.PI;
const close = (a, b, tol = 1) => Math.abs(((a - b + 540) % 360) - 180) <= tol;

test('phone held upright facing north has heading 0', () => {
  const q = orientationToQuaternion(0, 90, 0, 0);
  assert.ok(close(deg(headingFromQuaternion(q)), 0), deg(headingFromQuaternion(q)));
});

test('compass alpha turns heading the right way', () => {
  // alpha cresce no sentido anti-horário: 90 = virado a oeste (-x)
  assert.ok(close(deg(headingFromQuaternion(orientationToQuaternion(90, 90, 0, 0))), -90));
  assert.ok(close(deg(headingFromQuaternion(orientationToQuaternion(270, 90, 0, 0))), 90));
  assert.ok(close(deg(headingFromQuaternion(orientationToQuaternion(180, 80, 0, 0))), 180, 1));
});

test('slerp moves part of the way and keeps unit length', () => {
  const a = orientationToQuaternion(0, 90, 0, 0);
  const b = orientationToQuaternion(90, 90, 0, 0);
  const m = slerp(a, b, 0.5);
  assert.ok(Math.abs(Math.hypot(...m) - 1) < 1e-9);
  assert.ok(close(deg(headingFromQuaternion(m)), -45, 1));
  assert.deepEqual(slerp(a, a, 0.3).map((v) => +v.toFixed(9)), a.map((v) => +v.toFixed(9)));
});

test('noisy real-world walk (harmonics + noise) counts about right', () => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
  const sig = (s) => G + 0.3 + 1.3 * Math.sin(2 * Math.PI * 2 * s) + 0.5 * Math.sin(2 * Math.PI * 4 * s + 1) + 0.8 * rnd();
  const steps = feed(createStepDetector(), sig, 10);
  assert.ok(steps >= 18 && steps <= 22, String(steps));
});
