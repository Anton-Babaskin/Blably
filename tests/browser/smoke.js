// In a real browser: every kind of session reaches its final screen, every interface language shows no raw keys,
// the app opens and runs a lesson without internet, and the console stays clean.
// Usage: python3 -m http.server 8000 & node tests/browser/smoke.js http://localhost:8000
// Needs Playwright with Chromium (only for this check, not part of the app). Not run by `node --test`.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = (process.argv[2] || 'http://localhost:8000').replace(/\/$/, '');
const results = [];
const check = (name, ok, note = '') => { results.push([name, ok, note]); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${note ? ' — ' + note : ''}`); };
const DAY = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);

const browser = await chromium.launch();
async function open(storage, lang = 'ru') {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU' });
  await ctx.addInitScript(([st]) => {
    HTMLMediaElement.prototype.play = () => Promise.resolve();
    if (st && !sessionStorage.getItem('seeded')) { localStorage.clear(); for (const k in st) localStorage.setItem(k, JSON.stringify(st[k])); sessionStorage.setItem('seeded', '1'); }
  }, [storage]);
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto(`${BASE}/?lang=${lang}`);
  await page.waitForSelector('#app .topbar');
  return { ctx, page, errors };
}

/* A learner who answers everything (sometimes wrongly) until the final screen */
async function play(page) {
  for (let n = 0; n < 200; n++) {
    await page.waitForTimeout(30);
    if (await page.$('#fin')) { const title = await page.textContent('.fin h2'); await page.click('#fin'); return title; }
    if (await page.$('#player .learn')) { await page.click('#cta'); continue; }
    if (await page.$('#player .match')) {
      for (const i of await page.$$eval('.mt[data-side="l"]', a => a.map(b => b.dataset.i))) { await page.click(`.mt[data-side="l"][data-i="${i}"]`); await page.click(`.mt[data-side="r"][data-i="${i}"]`); }
      await page.click('#cta'); continue;
    }
    if (await page.$('#reveal')) { await page.click('#cta'); await page.click(n % 2 ? '#yes' : '#no'); continue; }
    if (await page.$('#player .opt')) { await page.click(`#player .opt[data-i="${n % 2}"]`); await page.click('#cta'); }
    else if (await page.$('#field')) { await page.fill('#field', 'yanlis'); await page.click('#cta'); }
    else if (await page.$('#bank')) { await page.click('#bank .tile'); await page.click('#cta'); }
    else return null;
    await page.click('#cont');
  }
  return null;
}
async function session(name, page, errors, start) {
  try { await start(); const fin = await play(page); check(name, !!fin && !errors.length, fin ? errors.join(' | ') : 'no final screen'); }
  catch (e) { check(name, false, String(e).split('\n')[0]); }
  errors.length = 0;
}

/* 1. Every kind of session, starting from a fresh learner */
{
  const { ctx, page, errors } = await open({});
  const tab = t => page.click(`.tabs button[data-tab="${t}"]`);
  await session('lesson (conversation)', page, errors, () => page.click('.goal .btn[data-plan]'));
  await session('listening', page, errors, () => page.click('[data-plan="listen"]'));
  await session('say it aloud', page, errors, async () => { await tab('practice'); await page.click('#p-speak'); });
  await session('grammar, choosing', page, errors, () => page.click('#p-gram'));
  await session('grammar, typing', page, errors, async () => { await page.click('[data-mode="type"]'); await page.click('#p-gram'); });
  await session('my mistakes', page, errors, () => page.click('#p-mist'));
  await session('words: learn', page, errors, async () => { await tab('words'); await page.click('[data-cat="market"]'); await page.click('#c-learn'); });
  await session('words: listen', page, errors, () => page.click('#c-listen'));
  await session('lesson (grammar)', page, errors, async () => { await tab('course'); await page.click('[data-track="gram"]'); await page.click('[data-lesson="g1"]'); });
  await ctx.close();
}
/* 2. Review: phrases due today, from progress saved by the older version */
{
  const srs = Object.fromEntries(['Merhaba', 'Selam', 'Günaydın', 'Görüşürüz', 'Nasılsın?', 'Fena değil.'].map((k, i) => [k, { b: 1 + (i % 4), d: DAY - 1 }]));
  const { ctx, page, errors } = await open({ turkce_v3: { done: { t1: 100 }, srs, days: {}, xp: 10 } });
  await session('review (old progress carried over)', page, errors, () => page.click('[data-plan="rev"]'));
  await ctx.close();
}
/* 3. Interface languages: no raw keys on any tab or in settings */
for (const lang of ['ru', 'uk', 'en']) {
  const { ctx, page, errors } = await open({}, lang);
  const raw = new Set();
  for (const t of ['today', 'course', 'practice', 'words']) {
    await page.click(`.tabs button[data-tab="${t}"]`);
    (await page.evaluate(() => document.body.innerText.match(/\b[a-z]+\.[a-z][A-Za-z]+\b/g) || [])).forEach(k => raw.add(k));
  }
  await page.click('#gear');
  (await page.evaluate(() => document.body.innerText.match(/\b[a-z]+\.[a-z][A-Za-z]+\b/g) || [])).forEach(k => raw.add(k));
  check(`interface ${lang}`, !raw.size && !errors.length, [...raw, ...errors].join(' | '));
  await ctx.close();
}
/* 4. Without internet: after one visit the app opens and a lesson runs */
{
  const { ctx, page, errors } = await open({});
  try {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForTimeout(2500);
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForSelector('.goal', { timeout: 10000 });
    await session('offline: lesson after one visit', page, errors, () => page.click('.goal .btn[data-plan]'));
  } catch (e) { check('offline: lesson after one visit', false, String(e).split('\n')[0]); }
  await ctx.close();
}
await browser.close();
const bad = results.filter(r => !r[1]);
console.log(`\n${results.length - bad.length} of ${results.length} passed`);
process.exit(bad.length ? 1 : 0);
