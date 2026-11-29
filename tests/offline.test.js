// Working without internet: audio sizes, which way the service worker answers each request, matching storage names.
// Run: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { packSizes, audioStatus } from '../core/offline.js';

const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
/* sw.js runs in a small stand-in for the worker's world, so its policy() can be asked directly */
function loadWorker() {
  const world = { self: { addEventListener() {}, location: { origin: 'http://x' } }, caches: {}, URL, console };
  vm.createContext(world);
  vm.runInContext(read('sw.js'), world);
  return world;
}

test('audio sizes come from the voice index', () => {
  const index = JSON.parse(read('audio/tr/index.json'));
  const sizes = packSizes(index);
  for (const p of Object.keys(index)) assert.equal(sizes[p], fs.statSync(new URL(`../audio/tr/${p}.mp3`, import.meta.url)).size, `${p}.mp3`);
  const st = audioStatus(sizes, ['course', 'words1']);
  assert.equal(st.saved, sizes.course + sizes.words1);
  assert.equal(st.missing.length, Object.keys(sizes).length - 2);
  assert.equal(st.saved + st.missingBytes, st.total);
  assert.equal(audioStatus(sizes, Object.keys(sizes)).complete, true);
});

test('the service worker: code from the network first, audio and pictures from the saved copy', () => {
  const { policy } = loadWorker();
  assert.equal(policy('/audio/tr/course.mp3'), 'audio');
  assert.equal(policy('/fonts/nunito-latin-800-normal.woff2'), 'static');
  assert.equal(policy('/brand/talktonic-icon-192.png'), 'static');
  for (const p of ['/', '/index.html', '/ui/main.js', '/app.css', '/i18n/ru.json', '/courses/tr-ru/lessons.json', '/audio/tr/index.json', '/manifest.webmanifest'])
    assert.equal(policy(p), 'network', p);
});

test('the worker and the screens use the same storage names', () => {
  const names = src => [...src.matchAll(/'(talktonic-[a-z]+-v\d+)'/g)].map(m => m[1]).sort();
  assert.deepEqual(names(read('sw.js')), names(read('ui/offline.js')));
  assert.equal(names(read('sw.js')).length, 2);
});

test('every path the app needs is relative, so it works on any domain', () => {
  const html = read('index.html');
  assert.doesNotMatch(html, /(src|href)="\//, 'index.html uses only relative paths');
  const man = JSON.parse(read('manifest.webmanifest'));
  assert.equal(man.start_url, './');
  for (const ic of man.icons) assert.ok(!ic.src.startsWith('/') && fs.existsSync(new URL(`../${ic.src}`, import.meta.url)), ic.src);
  assert.match(read('ui/offline.js'), /register\('sw\.js'\)/);
});
