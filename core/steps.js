/* Core: exercise steps built from phrase items {target, base}. A step is plain data;
   the screens decide how to draw it and which words to use for titles.
   ask: 'meaning' (what does it mean?) or 'translate' (how do you say it?);
   show: {text, lang: 'target' | 'base'} is the text in the question card;
   ol: 'target' when the options are in the language being learned (they can be spoken). */
import { shuffle, uniq } from './text.js';

export const uniqItems = a => { const seen = new Set(); return a.filter(x => !seen.has(x.target) && seen.add(x.target)); };
const others = (it, pool, n, field) => uniq(shuffle(pool.filter(x => x.target !== it.target && x.base !== it.base)).map(x => x[field])).slice(0, n);

/* L: the rules of the language being learned (langs.js) */
export const createSteps = L => ({
  recognize: (it, pool) => ({ k: 'mc', ask: 'meaning', show: { text: it.target, lang: 'target' }, say: it.target, auto: true, o: [it.base, ...others(it, pool, 3, 'base')], key: it.target }),
  recall: (it, pool) => ({ k: 'mc', ask: 'translate', show: { text: it.base, lang: 'base' }, o: [it.target, ...others(it, pool, 3, 'target')], ol: 'target', targetFont: true, key: it.target }),
  /* m: 'mc' pick the meaning, 'build' put the words in order, 'type' write what you hear */
  listen(it, pool, m) {
    const words = it.target.split(' ');
    if (m === 'build' && (words.length < 2 || words.length > 6)) m = 'mc';
    if (m === 'type' && (words.length > 3 || it.target.length > 24)) m = 'mc';
    const s = { k: 'listen', m, target: it.target, base: it.base, key: it.target };
    if (m === 'mc') s.o = [it.base, ...others(it, pool, 3, 'base')];
    if (m === 'build') { const own = words.map(L.lc); s.x = shuffle(uniq(pool.flatMap(x => x.target.split(' '))).filter(w => !own.includes(L.lc(w)))).slice(0, 2); }
    return s;
  },
  speak: it => ({ k: 'speak', target: it.target, base: it.base, key: it.target }),
  intro: (items, title) => ({ k: 'learn', t: title, note: 'listenRepeat', ex: items.map(x => [x.target, x.base]) }),
  match: items => ({ k: 'match', p: items.map(x => [x.target, x.base]) })
});
