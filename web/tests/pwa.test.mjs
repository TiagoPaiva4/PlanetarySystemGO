import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

test('service worker caches every shipped file and only existing ones', () => {
  const sw = readFileSync(join(root, 'sw.js'), 'utf8');
  const list = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]).filter(Boolean);
  for (const f of list) assert.ok(existsSync(join(root, f)), `missing ${f}`);
  const shipped = ['js', 'css', 'data', 'img', 'vendor']
    .flatMap((d) => walk(join(root, d)))
    .map((p) => relative(root, p).split('\\').join('/'))
    .filter((p) => !p.endsWith('.LICENSE'));
  for (const f of [...shipped, 'index.html', 'professor.html', 'sensores.html', 'manifest.json'])
    assert.ok(list.includes(f), `not cached: ${f}`);
  assert.match(sw, /psgo-kids-v5/);
});

test('manifest is valid', () => {
  const m = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
  assert.equal(m.lang, 'pt-PT');
  assert.equal(m.display, 'fullscreen');
  assert.ok(m.icons.length > 0);
  m.icons.forEach((i) => assert.ok(existsSync(join(root, i.src))));
});
