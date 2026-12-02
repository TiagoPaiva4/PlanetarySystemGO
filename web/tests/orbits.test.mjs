import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSystem, positionAt } from '../js/core/orbits.js';

const bodies = JSON.parse(readFileSync(new URL('../data/planets.json', import.meta.url))).bodies;

for (const D of [20, 30, 40]) {
  test(`orbit radii for ${D} m`, () => {
    const s = buildSystem(bodies, D);
    assert.equal(s.length, 9);
    assert.equal(s[0].id, 'sol');
    assert.equal(s[0].radius, 0);
    assert.equal(s[0].omega, 0);
    assert.equal(s[1].radius, 2);
    assert.ok(Math.abs(s[8].radius - (D / 2 - 1)) < 1e-9);
    const gaps = s.slice(2).map((o, i) => o.radius - s[i + 1].radius);
    gaps.forEach((g) => assert.ok(Math.abs(g - gaps[0]) < 1e-9));
  });

  test(`orbit speeds for ${D} m`, () => {
    const s = buildSystem(bodies, D).slice(1);
    s.forEach((o) => assert.ok(o.omega * o.radius <= 0.4 + 1e-9));
    assert.ok(Math.abs(s[0].omega * s[0].radius - 0.4) < 1e-9);
    for (let i = 1; i < s.length; i++) assert.ok(s[i].omega < s[i - 1].omega);
  });
}

test('start angles are spread out', () => {
  const s = buildSystem(bodies, 30).slice(1);
  const norm = (a) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  for (let i = 0; i < s.length; i++)
    for (let j = i + 1; j < s.length; j++) {
      const d = Math.abs(norm(s[i].startAngle) - norm(s[j].startAngle));
      assert.ok(Math.min(d, 2 * Math.PI - d) > 0.3, `${s[i].id} vs ${s[j].id}`);
    }
});

test('positionAt stays on the orbit and loops', () => {
  const o = buildSystem(bodies, 30)[4];
  for (const t of [0, 3.3, 17, 120]) {
    const p = positionAt(o, t);
    assert.ok(Math.abs(Math.hypot(p.x, p.z) - o.radius) < 1e-9);
  }
  const p0 = positionAt(o, 0);
  const p1 = positionAt(o, (2 * Math.PI) / o.omega);
  assert.ok(Math.abs(p0.x - p1.x) < 1e-6 && Math.abs(p0.z - p1.z) < 1e-6);
  assert.deepEqual(positionAt(buildSystem(bodies, 30)[0], 50), { x: 0, z: 0 });
});

test('room size (4 m) fits the whole system and stays catchable', () => {
  const s = buildSystem(bodies, 4);
  assert.ok(s[1].radius >= 0.3 && s[1].radius <= 0.5, String(s[1].radius));
  assert.ok(Math.abs(s[8].radius - 1.8) < 1e-9, String(s[8].radius));
  s.slice(1).forEach((o) => assert.ok(o.omega * o.radius <= 0.1 + 1e-9, `${o.id} too fast`));
  // uma volta de Mercúrio não pode durar menos de ~25 s
  assert.ok((2 * Math.PI) / s[1].omega >= 25, String((2 * Math.PI) / s[1].omega));
});
