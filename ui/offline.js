/* Screens: working without internet. Registers sw.js, saves what the first visit loaded before the worker started,
   saves all audio on request, and knows when to offer «add to Home Screen» on an iPhone. */
import { packSizes, audioStatus } from '../core/offline.js';
import { Sound } from './audio.js';
import { getFlag, setFlag } from './storage.js';

export const CACHE = 'talktonic-app-v1', AUDIO = 'talktonic-audio-v1';   // the same names as in sw.js
export const offlinePossible = () => 'serviceWorker' in navigator && 'caches' in window;
const abs = p => new URL(p, location.href).href;

export async function startOffline() {
  if (!offlinePossible()) return;
  try {
    await navigator.serviceWorker.register('sw.js');
    await navigator.serviceWorker.ready;
    await warm();
  } catch (e) { /* no worker: the app still works online */ }
}
/* Files the first visit fetched before the worker started: save them now, so the next visit works offline */
async function warm() {
  const urls = [...new Set(performance.getEntriesByType('resource').map(e => e.name.split('#')[0]).filter(u => u.startsWith(location.origin)))];
  const [app, audio] = await Promise.all([caches.open(CACHE), caches.open(AUDIO)]);
  for (const u of urls) {
    const c = /\.mp3(\?|$)/.test(u) ? audio : app;
    if (!/\/sw\.js(\?|$)/.test(u) && !(await c.match(u))) { try { await c.add(u); } catch (e) {} }
  }
}

/* How much of the course voice is saved: {total, saved, missing, missingBytes, complete} in bytes */
export async function audioOffline() {
  if (!offlinePossible()) return null;
  const { dir, index } = await Sound.info();
  const sizes = packSizes(index), cache = await caches.open(AUDIO), saved = [];
  for (const p of Object.keys(sizes)) if (await cache.match(abs(dir + p + '.mp3'))) saved.push(p);
  return { ...audioStatus(sizes, saved), sizes, dir };
}
/* Save every pack still missing; onProgress(0…1) after each one */
export async function saveAllAudio(onProgress) {
  const st = await audioOffline();
  if (!st || st.complete) return;
  const cache = await caches.open(AUDIO);
  let done = 0;
  for (const p of st.missing) {
    const url = abs(st.dir + p + '.mp3'), res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    await cache.put(url, res);
    done += st.sizes[p];
    onProgress(done / st.missingBytes);
  }
}

/* «Add to Home Screen»: only Safari on iPhone / iPad, only while not installed, only until closed once */
const HINT = 'talktonic_hint_home';
export function homeHintWanted() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  return ios && !installed && !getFlag(HINT);
}
export const homeHintDone = () => setFlag(HINT);
