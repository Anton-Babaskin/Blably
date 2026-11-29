// Pictures made from the brand files and the running app: PNG icons, README banners (ru/uk/en),
// the strip of screens for the README and the social image.
// Usage: python3 -m http.server 8000   (in another terminal), then: node tools/draw-images.js [http://localhost:8000]
// Needs Playwright with Chromium, found the way require() finds it (for example NODE_PATH=$(npm root -g)).
// A tool for drawing only, not part of the app.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.argv[2] || 'http://localhost:8000';
const ROOT = new URL('../', import.meta.url);
const file = p => new URL(p, ROOT);
const svg = p => fs.readFileSync(file(p), 'utf8');
const dataUrl = buf => 'data:image/png;base64,' + buf.toString('base64');
/* Fonts go in as data: a page made with setContent may not read files from disk */
const font = p => 'data:font/woff2;base64,' + fs.readFileSync(file(p)).toString('base64');
const NUNITO = font('fonts/nunito-latin-800-normal.woff2'), NUNITO_CYR = font('fonts/nunito-cyrillic-800-normal.woff2');
const BANNER = {
  ru: { h: 'Учи языки<br>в обе стороны', p: 'Турецкий для русско- и украиноязычных, русский и украинский для турков. Фразы, грамматика, аудирование и повторение.' },
  uk: { h: 'Вчи мови<br>в обидва боки', p: 'Турецька для україно- й російськомовних, українська й російська для турків. Фрази, граматика, аудіювання та повторення.' },
  en: { h: 'Learn languages<br>both ways', p: 'Turkish for Russian and Ukrainian speakers, Russian and Ukrainian for Turks. Phrases, clear grammar, listening and spaced repetition.' }
};
const PILL = 'Türkçe ⇄ Українська · Русский';
const STYLE = `<style>
  @font-face{font-family:N;font-weight:800;src:url(${NUNITO}) format("woff2")}
  @font-face{font-family:N;font-weight:800;src:url(${NUNITO_CYR}) format("woff2");unicode-range:U+0400-045F,U+0490-0491}
  *{box-sizing:border-box}body{margin:0;font-family:-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif;color:#0E1B3D}
  .bg{background:radial-gradient(circle at 15% 0,#DCE7FF 0,transparent 55%),radial-gradient(circle at 100% 60%,#E3EAFF 0,transparent 50%),#F5F8FF}
  h1{font-family:N;font-weight:800;letter-spacing:-.02em;margin:0}
  .pill{display:inline-block;background:linear-gradient(180deg,#4A82FF,#2452E6);color:#fff;font-weight:700;border-radius:999px;box-shadow:0 10px 24px -10px rgba(47,107,255,.65)}
  .phone{position:absolute;border-radius:34px;overflow:hidden;background:#fff;box-shadow:0 2px 6px rgba(20,45,110,.08),0 30px 60px -24px rgba(20,45,110,.35);border:6px solid #fff}
  .phone img{display:block;width:100%}
</style>`;

const browser = await chromium.launch();
async function shoot(html, w, h, out) {
  const p = await browser.newPage({ viewport: { width: w, height: h } });
  await p.setContent(html, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: file(out).pathname, clip: { x: 0, y: 0, width: w, height: h } });
  await p.close();
  console.log(out);
}

/* 1. App icons */
for (const s of [1024, 512, 192, 180])
  await shoot(`<body style="margin:0">${svg('brand/talktonic-icon.svg').replace('<svg ', `<svg width="${s}" height="${s}" `)}</body>`, s, s, `brand/talktonic-icon-${s}.png`);

/* 2. Screens of the running app, fresh progress, fixed morning time */
async function screens(lang) {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await p.clock.setFixedTime(new Date('2026-11-27T10:00:00'));
  await p.addInitScript(() => { HTMLMediaElement.prototype.play = () => Promise.resolve(); });
  await p.goto(`${BASE}/?lang=${lang}`); await p.waitForSelector('.goal');
  const snap = async () => { await p.waitForTimeout(900); return p.screenshot(); };
  const out = {};
  out.today = await snap();
  await p.click('.tabs button[data-tab="course"]'); out.course = await snap();
  await p.click('.tabs button[data-tab="today"]'); await p.click('.goal .btn[data-plan]'); out.learn = await snap();
  await p.click('#plx'); if (await p.$('#leave')) await p.click('#leave');
  await p.click('.tabs button[data-tab="practice"]'); await p.click('#p-listen'); out.listen = await snap();
  await p.click('#plx'); if (await p.$('#leave')) await p.click('#leave');
  await p.click('#p-speak'); await p.click('#cta'); out.speak = await snap();
  for (let i = 0; i < 10 && !(await p.$('#fin')); i++) { if (await p.$('#cta') && !(await p.$('#yes'))) await p.click('#cta'); await p.click('#yes'); }
  out.done = await snap();
  await p.close();
  return out;
}

/* 3. README banners and the strip of screens */
const lockup = svg('brand/talktonic-lockup.svg').replace('<svg ', '<svg height="64" ');
for (const lang of ['ru', 'uk', 'en']) {
  const s = await screens(lang), T = BANNER[lang];
  const phone = (img, x, y, w, rot, z) => `<div class="phone" style="left:${x}px;top:${y}px;width:${w}px;transform:rotate(${rot}deg);z-index:${z}"><img src="${dataUrl(img)}"></div>`;
  await shoot(`${STYLE}<body><div class="bg" style="position:relative;width:1660px;height:760px;overflow:hidden;border-radius:40px">
    <div style="position:absolute;left:88px;top:80px;width:720px">${lockup}
      <h1 style="font-size:76px;line-height:1.08;margin:60px 0 28px">${T.h}</h1>
      <p style="font-size:33px;line-height:1.5;color:#3E4A6B;margin:0 0 44px">${T.p}</p>
      <span class="pill" style="font-size:31px;padding:20px 38px">${PILL}</span></div>
    ${phone(s.course, 960, 140, 330, -8, 1)}${phone(s.listen, 1400, 120, 330, 8, 1)}${phone(s.today, 1140, 70, 350, 0, 2)}
  </div></body>`, 1660, 760, `docs/assets/banner-${lang}.png`);
  if (lang === 'ru') {
    const row = ['today', 'course', 'learn', 'listen', 'speak', 'done'].map((k, i) => `<div class="phone" style="left:${50 + i * 263}px;top:40px;width:245px"><img src="${dataUrl(s[k])}"></div>`).join('');
    await shoot(`${STYLE}<body><div class="bg" style="position:relative;width:1660px;height:620px;overflow:hidden;border-radius:40px">${row}</div></body>`, 1660, 620, 'docs/assets/screens.png');
  }
}

/* 4. Social image (link previews) */
await shoot(`${STYLE}<body><div class="bg" style="width:1200px;height:630px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:44px">
  ${svg('brand/talktonic-lockup.svg').replace('<svg ', '<svg height="150" ')}
  <div style="font-size:34px;font-weight:600;color:#3E4A6B">Türkçe ⇄ Русский · турецкий и русский для жизни</div></div></body>`, 1200, 630, 'brand/og-image.png');
await browser.close();
