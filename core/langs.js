/* Core: rules of each language a course can teach (its target). How to lowercase, how answers are compared,
   which letters may be typed without their marks and still count, and the special letters for the on-screen keys.
   A language without its own entry gets the plain rules: its own lowercase, nothing folded, no extra keys. */

function rules(code, foldMap = {}, letters = '') {
  const lc = s => String(s).toLocaleLowerCase(code);
  /* Comparison forms: norm keeps punctuation, cmp drops it, fold drops the marks listed for the language */
  const norm = s => lc(s).replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim();
  const cmp = s => norm(s).replace(/[.,!?;:…]/g, '').replace(/\s+/g, ' ').trim();
  const fold = s => [...s].map(c => foldMap[c] || c).join('');
  return { code, letters, lc, norm, cmp, fold };
}

const LANGS = {
  tr: rules('tr', { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a' }, 'çğıöşü'),
  ru: rules('ru', { ё: 'е' })
};
export const langRules = code => LANGS[code] || rules(code);
