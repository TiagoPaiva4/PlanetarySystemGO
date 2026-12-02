import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame, restoreGame } from '../js/core/game.js';
import { saveGame, loadGame, clearGame } from '../js/core/storage.js';

const bodies = JSON.parse(readFileSync(new URL('../data/planets.json', import.meta.url))).bodies;
const team = { name: 'Os Foguetões', color: '#ff0000' };
const newGame = () => createGame({ team, diameter: 30, bodies, rng: () => 0 });
const right = (q) => q.rightAnswer;
const wrong = (q) => (q.rightAnswer + 1) % 4;

test('first-try correct gives 4 stars', () => {
  const g = newGame();
  const q = g.catch('terra');
  assert.deepEqual(q, bodies[3].questions[0]);
  assert.deepEqual(g.answer(right(q)), { correct: true, stars: 4, done: true });
  assert.equal(g.totalStars, 4);
  assert.ok(g.isCaught('terra'));
});

test('two wrong then right gives 2, many wrong floors at 1', () => {
  const g = newGame();
  let q = g.catch('marte');
  assert.deepEqual(g.answer(wrong(q)), { correct: false, stars: 0, done: false });
  g.answer(wrong(q));
  assert.equal(g.answer(right(q)).stars, 2);
  q = g.catch('sol');
  for (let i = 0; i < 4; i++) g.answer(wrong(q));
  assert.equal(g.answer(right(q)).stars, 1);
  assert.equal(g.totalStars, 3);
});

test('catch is stable while pending and throws when done', () => {
  const g = createGame({ team, diameter: 30, bodies, rng: Math.random });
  const q1 = g.catch('venus');
  assert.equal(g.catch('venus'), q1);
  g.answer(right(q1));
  assert.throws(() => g.catch('venus'));
});

test('answer after correct is ignored', () => {
  const g = newGame();
  const q = g.catch('terra');
  g.answer(right(q));
  assert.deepEqual(g.answer(right(q)), { correct: false, stars: 0, done: true });
  assert.equal(g.totalStars, 4);
});

test('completion and medals', () => {
  const g = newGame();
  for (const b of bodies) {
    const q = g.catch(b.id);
    g.answer(right(q));
  }
  assert.ok(g.isComplete());
  assert.equal(g.totalStars, 36);
  assert.equal(g.medal(), 'ouro');
  const m = (s) => { const x = newGame(); x.totalStars = s; return x.medal(); };
  assert.equal(m(30), 'ouro');
  assert.equal(m(29), 'prata');
  assert.equal(m(20), 'prata');
  assert.equal(m(19), 'bronze');
});

function memStorage() {
  const d = {};
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; } };
}

test('storage restores after reload', () => {
  globalThis.localStorage = memStorage();
  const g = newGame();
  const q = g.catch('terra');
  g.answer(right(q));
  saveGame(g);
  const r = loadGame(bodies);
  assert.deepEqual(r.caughtIds(), ['terra']);
  assert.equal(r.totalStars, 4);
  assert.deepEqual(r.team, team);
  assert.equal(r.diameter, 30);
  assert.deepEqual(restoreGame(g.toJSON(), bodies).caughtIds(), ['terra']);
  clearGame();
  assert.equal(loadGame(bodies), null);
});

test('storage survives throwing localStorage', () => {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('denied'); } });
  const g = newGame();
  assert.doesNotThrow(() => saveGame(g));
  assert.equal(loadGame(bodies), null);
  assert.doesNotThrow(() => clearGame());
  delete globalThis.localStorage;
});
