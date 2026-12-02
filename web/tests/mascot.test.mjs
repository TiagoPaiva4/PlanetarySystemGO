import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mascotSVG, MOODS } from '../js/ui/mascot.js';

test('every mood renders an svg', () => {
  assert.deepEqual(MOODS, ['acenar', 'feliz', 'pensar', 'animar', 'festa', 'preocupado']);
  for (const m of MOODS) {
    const s = mascotSVG(m);
    assert.match(s, /^<svg[\s\S]*<\/svg>$/);
    assert.match(s, new RegExp(`data-mood="${m}"`));
  }
});

test('unknown mood throws', () => {
  assert.throws(() => mascotSVG('zangado'));
});
