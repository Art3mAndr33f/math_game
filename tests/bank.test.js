import test from 'node:test';
import assert from 'node:assert/strict';
import { BANK, GRADES, LEVELS, allTasks } from '../js/bank/index.js';
import { check, isChoice, parseNumber } from '../js/answer.js';
import { toHtml } from '../js/markup.js';
import { generatorsOf } from '../js/generators.js';
import { makeRng } from '../js/rng.js';
import { VERIFY } from './verify.js';

const tasks = allTasks();
const asInput = (a) => (isChoice(a) ? a.right : Array.isArray(a) ? a.join('; ') : String(a));
const cleanHtml = (s) => !/undefined|NaN|\[\[|\]\]|\^/.test(toHtml(s));

test('в каждом классе есть все уровни и оба типа задач', () => {
  assert.equal(GRADES.length, 11);
  for (const g of GRADES) {
    for (const { key, olympiad } of LEVELS) {
      const list = BANK[g][key];
      assert.ok(list.length >= 6, `${g} ${key}`);
      assert.ok(list.some((t) => t.kind === 'nonstandard'));
      if (!olympiad) assert.ok(list.some((t) => t.kind === 'school'));
    }
  }
});

test('id и условия не повторяются, все поля заполнены и разбираются', () => {
  assert.equal(new Set(tasks.map((t) => t.id)).size, tasks.length);
  assert.equal(new Set(tasks.map((t) => t.q)).size, tasks.length);
  for (const t of tasks) {
    for (const k of ['topic', 'q', 'hint', 'sol']) assert.ok(t[k] && cleanHtml(t[k]), `${t.id}.${k}`);
    assert.equal(check(t.a, asInput(t.a)), 'right', t.id);
    if (isChoice(t.a)) assert.ok(t.a.wrong.length && !t.a.wrong.includes(t.a.right), t.id);
  }
});

const canon = (a) => (isChoice(a) ? a.right : Array.isArray(a) ? a.map(parseNumber).sort((x, y) => x - y) : parseNumber(a) ?? a);
for (const t of tasks.filter((x) => VERIFY[x.id])) {
  test(`пересчёт ${t.id}`, () => {
    const got = VERIFY[t.id]();
    const want = canon(t.a);
    const value = isChoice(t.a) ? got : canon(got);
    assert.deepEqual(value, want);
  });
}

test('генераторы дают корректные условия и ответы', () => {
  const rng = makeRng(7);
  for (const g of GRADES) {
    for (const level of ['start', 'next']) {
      const list = generatorsOf(g, level);
      assert.ok(list.length >= 3);
      for (const make of list) {
        for (let i = 0; i < 300; i++) {
          const t = make(rng);
          assert.ok(cleanHtml(t.q) && cleanHtml(t.sol) && cleanHtml(t.hint), t.q);
          assert.ok(!/\+ −|− −|[ =(]1x|[+−] 0\b(?!,)|\d\.\d/.test(t.q), t.q);
          for (const v of [t.a].flat()) assert.ok(Number.isFinite(parseNumber(v)), t.q);
          assert.equal(check(t.a, asInput(t.a)), 'right', t.q);
          if (g <= 4) assert.ok(Number.isInteger(t.a) && t.a >= 0, t.q);
        }
      }
    }
  }
});
