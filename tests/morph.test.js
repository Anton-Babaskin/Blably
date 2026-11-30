// Turkish morphology: every form shown in the tables of the grammar lessons, the exceptions and the softening.
// The engine (core/morph.js) must give exactly these forms.
// Run: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nounForm, pres, past, fut, aor, quest, abil, must, genQ, mkOptions } from '../core/morph.js';
import { setRandom } from '../core/text.js';
import { readPack } from '../tools/packs.js';

const G = readPack('tr-ru').grammar;
const N = w => { const n = G.nouns.find(x => x.w === w); assert.ok(n, `noun «${w}» is in grammar.json`); return n; };
const V = s => G.verbs.find(v => v.s === s) || { s };                  // verbs outside the list: just the stem
const J = r => r.parts.join('');
const noun = (k, list, p = 0) => list.forEach(([w, form]) => assert.equal(J(nounForm(N(w), k, p)), form, `${w} → ${form}`));
const PERSONS = [0, 1, 2, 3, 4, 5];
const conj = (fn, s, forms, ...rest) => forms.forEach((form, p) => assert.equal(J(fn(V(s), p, ...rest)), form, `${s}, person ${p + 1} → ${form}`));

test('g1, g2: many (-ler / -lar) and «my» (-im)', () => {
  noun('plural', [['ev', 'evler'], ['okul', 'okullar'], ['kalem', 'kalemler'], ['kitap', 'kitaplar'], ['göz', 'gözler'], ['telefon', 'telefonlar'], ['bilgisayar', 'bilgisayarlar']]);
  noun('poss', [['ev', 'evim'], ['kız', 'kızım'], ['okul', 'okulum'], ['göz', 'gözüm'], ['iş', 'işim'], ['araba', 'arabam'], ['kahve', 'kahvem']]);
});

test('g3–g6: where, where to, where from; hard letters d → t; softening', () => {
  noun('loc', [['ev', 'evde'], ['okul', 'okulda'], ['ofis', 'ofiste'], ['kitap', 'kitapta'], ['Beşiktaş', "Beşiktaş'ta"]]);
  noun('dat', [['ev', 'eve'], ['okul', 'okula'], ['ofis', 'ofise'], ['araba', 'arabaya'], ['kahve', 'kahveye'], ['iş', 'işe'], ['otobüs', 'otobüse'],
    ['İstanbul', "İstanbul'a"], ['Ankara', "Ankara'ya"], ['Kadıköy', "Kadıköy'e"]]);
  noun('abl', [['ev', 'evden'], ['ofis', 'ofisten'], ['İstanbul', "İstanbul'dan"], ['otobüs', 'otobüsten'], ['köpek', 'köpekten']]);
  noun('dat', [['kitap', 'kitaba'], ['ağaç', 'ağaca'], ['sokak', 'sokağa'], ['renk', 'renge'], ['park', 'parka'], ['süt', 'süte']]);
});

test('g7, g8: «that very one» (-i) and my / your / his', () => {
  noun('acc', [['kitap', 'kitabı'], ['araba', 'arabayı'], ['kahve', 'kahveyi']]);
  ['evim', 'evin', 'evi', 'evimiz', 'eviniz'].forEach((form, p) => assert.equal(J(nounForm(N('ev'), 'poss', p)), form));
  ['arabam', 'araban', 'arabası', 'arabamız', 'arabanız'].forEach((form, p) => assert.equal(J(nounForm(N('araba'), 'poss', p)), form));
});

test('g9: now (-iyor), including the exceptions', () => {
  conj(pres, 'gel', ['geliyorum', 'geliyorsun', 'geliyor', 'geliyoruz', 'geliyorsunuz', 'geliyorlar'], false);
  [['al', 'alıyorum'], ['gör', 'görüyorum'], ['otur', 'oturuyorum']].forEach(([s, f]) => assert.equal(J(pres(V(s), 0, false)), f));
  [['bekle', 'bekliyor'], ['anla', 'anlıyor'], ['oku', 'okuyor'], ['git', 'gidiyor'], ['de', 'diyor'], ['ye', 'yiyor']].forEach(([s, f]) => assert.equal(J(pres(V(s), 2, false)), f, f));
  [['gel', 'gelmiyorum'], ['anla', 'anlamıyorum']].forEach(([s, f]) => assert.equal(J(pres(V(s), 0, true)), f));
});

test('g10, g11: past (-di) and future (-ecek)', () => {
  conj(past, 'gel', ['geldim', 'geldin', 'geldi', 'geldik', 'geldiniz', 'geldiler'], false);
  [['git', 'gitti'], ['iç', 'içti']].forEach(([s, f]) => assert.equal(J(past(V(s), 2, false)), f));
  [['gel', 'gelmedim'], ['al', 'almadım']].forEach(([s, f]) => assert.equal(J(past(V(s), 0, true)), f));
  conj(fut, 'gel', ['geleceğim', 'geleceksin', 'gelecek', 'geleceğiz', 'geleceksiniz', 'gelecekler'], false);
  assert.equal(J(fut(V('bekle'), 0, false)), 'bekleyeceğim');
  assert.equal(J(fut(V('git'), 2, false)), 'gidecek');
  assert.equal(J(fut(V('de'), 2, false)), 'diyecek');
});

test('g12: usually (-ir / -ar), the 13 short verbs with -ir, and «usually not»', () => {
  [['oku', 'okur'], ['yap', 'yapar'], ['git', 'gider'], ['çalış', 'çalışır'], ['düşün', 'düşünür']].forEach(([s, f]) => assert.equal(J(aor(V(s), 2, false)), f));
  const ir = { al: 'alır', bil: 'bilir', bul: 'bulur', dur: 'durur', gel: 'gelir', gör: 'görür', kal: 'kalır', ol: 'olur', öl: 'ölür', san: 'sanır', ver: 'verir', var: 'varır', vur: 'vurur' };
  for (const [s, f] of Object.entries(ir)) assert.equal(J(aor(V(s), 2, false)), f, `${s} → ${f}`);
  [[0, 'gelmem'], [2, 'gelmez'], [3, 'gelmeyiz']].forEach(([p, f]) => assert.equal(J(aor(V('gel'), p, true)), f));
});

test('g13, g14: questions with mi, can and must', () => {
  assert.equal(J(quest(V('gel'), 1, 'pres')), 'geliyor musun');
  assert.equal(J(quest(V('gel'), 1, 'fut')), 'gelecek misin');
  assert.equal(J(quest(V('gel'), 1, 'past')), 'geldin mi');
  assert.equal(J(abil(V('gel'), 0)), 'gelebilirim');
  assert.equal(J(abil(V('oku'), 0)), 'okuyabilirim');
  assert.equal(J(must(V('git'), 0)), 'gitmeliyim');
});

test('the generator: the right answer is always among the options, and every explanation is there', () => {
  let seed = 1; setRandom(() => ((seed = (seed * 16807) % 2147483647) / 2147483647));
  try {
    for (const t of Object.keys(G.topics)) for (let i = 0; i < 60; i++) {
      const q = genQ(t, G), o = mkOptions(q);
      assert.ok(o.includes(q.answer), `${t}: ${q.answer}`);
      assert.equal(new Set(o).size, o.length, `${t}: options repeat`);
      assert.ok(q.why.length > 0 && q.parts.join('') === q.answer, t);
    }
  } finally { setRandom(null); }
});
