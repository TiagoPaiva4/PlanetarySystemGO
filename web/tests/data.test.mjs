import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const load = (p) => JSON.parse(readFileSync(p, 'utf8'));

test('planets.json has the 9 bodies with original questions', () => {
  const data = load(join(root, 'data/planets.json'));
  const src = load(join(root, 'tests/fixtures/original-questions.json')).planets;
  assert.deepEqual(
    data.bodies.map((b) => b.id),
    ['sol', 'mercurio', 'venus', 'terra', 'marte', 'jupiter', 'saturno', 'urano', 'neptuno']
  );
  data.bodies.forEach((b, i) => {
    assert.equal(b.order, i);
    assert.equal(b.name, src[i].name);
    const orig = src[i].questions.map(({ question, answers, rightAnswer }) => ({ question, answers, rightAnswer }));
    assert.deepEqual(b.questions, orig);
    assert.ok(b.fact.trim().length > 0);
    assert.ok(b.fact.trim().split(/\s+/).length <= 12, `fact too long: ${b.id}`);
    assert.ok(existsSync(join(root, b.texture)), `missing texture ${b.texture}`);
    assert.ok(b.size >= 0.25 && b.size <= 0.8);
    assert.match(b.color, /^#[0-9a-f]{6}$/i);
  });
  assert.equal(data.bodies[0].size, 0.8);
});

test('A-Frame is vendored locally', () => {
  assert.ok(existsSync(join(root, 'vendor/aframe.min.js')));
});
