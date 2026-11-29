// Two-way courses: the engine works for any pair target/base, not only «Turkish on screen, Russian in answers».
// Checked on a small reverse course ru-tr (Russian taught in Turkish) that lives only here, in tests/fixtures/.
// Run: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PACK_FILES, checkPack } from '../core/pack.js';
import { indexCourse } from '../core/course.js';
import { restore, courseProgress, dayNumber } from '../core/progress.js';
import { createSRS } from '../core/srs.js';
import { createSessions } from '../core/sessions.js';
import { createRunner } from '../core/run.js';
import { listPhrases } from '../core/phrases.js';

const pack = Object.fromEntries(PACK_FILES.map(f => [f, JSON.parse(fs.readFileSync(new URL(`fixtures/ru-tr/${f}.json`, import.meta.url), 'utf8'))]));
const CYR = /[а-яё]/i, LAT = /[a-zçğıöşü]/i;
function setup() {
  const now = () => new Date(2026, 10, 28, 12), today = () => dayNumber(now());
  const G = restore({}, today()), S = courseProgress(G, 'ru-tr', pack.course.defaultTopics);
  const course = indexCourse(pack);
  const srs = createSRS(S, { today, has: k => course.DICT.has(k) });
  const runner = createRunner({ S, G, srs, now, grammar: pack.grammar, lang: course.lang });
  return { G, S, course, srs, runner, sessions: createSessions({ S, course, srs }) };
}
/* Answer every step right, as a learner would */
function playRight(runner, cfg) {
  assert.ok(runner.start(cfg));
  do {
    const s = runner.current();
    runner.prepare(s);
    const line = text => text.split(' ').map(w => s._t.find(x => x.w === w && !s._used?.has(x.i))).map(x => x.i);
    if (s.k === 'learn') continue;
    if (s.k === 'match') { runner.matchDone(0); continue; }
    if (s.k === 'speak') { runner.settle(s, true); continue; }
    const input = s.k === 'mc' || (s.k === 'listen' && s.m === 'mc') ? { sel: s._o.indexOf(s.o[0]) }
      : s.k === 'build' ? { line: line(s.a) } : s.m === 'build' ? { line: line(s.target) } : { given: s.target };
    const r = runner.check(s, input);
    assert.ok(r.ok, `${s.k} ${s.m || ''}: ${JSON.stringify(input)}`);
    runner.settle(s, r.ok);
  } while (runner.next());
  return runner.finish();
}

test('the reverse course is a valid package', () => {
  assert.deepEqual(checkPack(pack), []);
});

test('phrases are Russian, translations are Turkish', () => {
  const { course } = setup();
  assert.equal(course.lang.code, 'ru');
  assert.ok(course.TALK_ITEMS.length > 0);
  for (const it of [...course.TALK_ITEMS, ...course.BASE_ITEMS]) {
    assert.match(it.target, CYR, it.target);
    assert.doesNotMatch(it.target, LAT, it.target);
    assert.match(it.base, LAT, it.base);
  }
});

test('both lessons can be played to the end', () => {
  const { G, S, runner, sessions } = setup();
  for (const id of ['r1', 'r2']) assert.equal(playRight(runner, sessions.lesson(id)).acc, 100);
  assert.deepEqual(S.done, { r1: 100, r2: 100 });
  assert.ok(G.xp > 0);
  assert.ok(Object.keys(S.srs).every(k => CYR.test(k)), 'repetition keys are Russian phrases');
});

test('every kind of session works the other way round', () => {
  const { runner, sessions, course, srs } = setup();
  for (const it of course.TALK_ITEMS) srs.mark(it.target, true);
  const all = [sessions.listening(course.LISTEN_POOL), sessions.speaking(), sessions.words(course.catItems(course.catById('greet')), 'Selamlaşma')];
  for (const cfg of all) {
    assert.ok(cfg && cfg.steps.length, cfg && cfg.kind);
    for (const s of cfg.steps) if (s.target) assert.match(s.target, CYR);
    assert.equal(playRight(runner, cfg).acc, 100, cfg.kind);
  }
});

test('answers are compared by Russian rules', () => {
  const { course, runner } = setup();
  const step = course.steps.listen({ target: 'ещё', base: 'daha' }, course.BASE_ITEMS, 'type');
  runner.start({ steps: [step], kind: 'listen' });
  const r = runner.check(runner.current(), { given: 'Еще' });
  assert.equal(r.ok, true);
  assert.equal(r.note, 'letters', 'ё typed as е counts, with a note');
  assert.equal(course.lang.letters, '');
  const mc = runner.check(runner.current(), { given: 'нет' });
  assert.equal(mc.ok, false);
});

test('options in the language being learned can be spoken, translations not', () => {
  const { course, runner, sessions } = setup();
  runner.start(sessions.lesson('r1'));
  runner.next();
  const s = runner.current();
  runner.prepare(s);
  const r = runner.check(s, { sel: s._o.indexOf(s.o[0]) });
  assert.equal(r.answerIsTarget, true);
  assert.equal(r.say, 'Доброе утро');
  const phrases = Object.values(listPhrases([pack])).flat().map(([k]) => k);
  assert.ok(phrases.includes('Доброе утро') && phrases.includes('Пока'));
  assert.ok(phrases.every(k => !LAT.test(k)), 'no Turkish in the list of Russian recordings');
  assert.equal(course.wordOfDay(1).target.length > 3, true);
});
