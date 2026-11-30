/* Core: what working without internet needs. Sizes of the audio packs from the voice index,
   and how much of it is saved. The service worker (sw.js) and the screens (ui/offline.js) do the storing. */

/* index: audio/<voice>/index.json = {pack: [[phrase, bytes], ...]} → {pack: bytes} */
export const packSizes = index => Object.fromEntries(Object.entries(index).map(([p, list]) => [p, list.reduce((a, [, n]) => a + n, 0)]));
/* saved: names of the packs already stored. Returns totals in bytes and what is still missing */
export function audioStatus(sizes, saved) {
  const total = Object.values(sizes).reduce((a, n) => a + n, 0);
  const have = Object.keys(sizes).filter(p => saved.includes(p));
  const missing = Object.keys(sizes).filter(p => !saved.includes(p));
  return { total, saved: have.reduce((a, p) => a + sizes[p], 0), missing, missingBytes: missing.reduce((a, p) => a + sizes[p], 0), complete: missing.length === 0 };
}
