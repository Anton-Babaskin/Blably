/* Core: text and randomness helpers. Pure functions, run the same in the browser and in Node. */

/* All randomness goes through random(). Tests can swap in a seeded generator. */
let rnd = null;
export const setRandom = fn => { rnd = fn || null; };
export const random = () => (rnd || Math.random)();
export const pick = a => a[Math.floor(random() * a.length)];
export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const uniq = a => [...new Set(a)];
/* The spoken form of a phrase in the language being learned: this is also the key of its audio clip */
export const speakKey = t => String(t).replace(/\(.*?\)/g, '').replace(/…|\.\.\./g, '').replace(/\s*\/\s*/g, ', ').replace(/\s+/g, ' ').replace(/^[\s,]+/, '').trim();
