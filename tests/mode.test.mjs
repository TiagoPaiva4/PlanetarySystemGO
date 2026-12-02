import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chooseMode } from '../js/core/mode.js';

const base = { sim: false, arSupported: true, hasGyro: true, forceLite: false, secure: true };

test('simulation wins', () => {
  assert.equal(chooseMode({ ...base, sim: true }), 'sim');
});

test('ARCore phone with gyroscope uses full AR', () => {
  assert.equal(chooseMode(base), 'ar');
});

test('Chrome says AR but there is no gyroscope (Galaxy A14 4G) → lite', () => {
  assert.equal(chooseMode({ ...base, hasGyro: false }), 'lite');
});

test('no ARCore → lite', () => {
  assert.equal(chooseMode({ ...base, arSupported: false }), 'lite');
});

test('?modo=leve forces lite', () => {
  assert.equal(chooseMode({ ...base, forceLite: true }), 'lite');
});

test('gyroscope unknown (no motion events yet) does not block full AR', () => {
  assert.equal(chooseMode({ ...base, hasGyro: null }), 'ar');
});
