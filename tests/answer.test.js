import test from 'node:test';
import assert from 'node:assert/strict';
import { check, parseNumber } from '../js/answer.js';
import { toHtml } from '../js/markup.js';

test('числа читаются в привычной записи', () => {
  const cases = { '0,5': 0.5, '-3/4': -0.75, '−3/4': -0.75, '1 1/2': 1.5, '1 990': 1990, 'x = 5': 5, '20 см': 20, '15%': 15, '6 км/ч': 6, 'abc': null, '': null, '1/0': null, '- 4': -4 };
  for (const [s, v] of Object.entries(cases)) assert.equal(parseNumber(s), v, s);
});

test('ответы сравниваются по значению', () => {
  assert.equal(check('19/12', '1 7/12'), 'right');
  assert.equal(check('3/4', '0,75'), 'right');
  assert.equal(check(6.25, '6,25'), 'right');
  assert.equal(check(6, '7'), 'wrong');
  assert.equal(check(6, 'шесть'), 'unreadable');
  for (const s of ['2; 3', '3, 2', '3 2', '2 и 3', '2,3']) assert.equal(check([2, 3], s), 'right', s);
  assert.equal(check(['1/2', 3], '0,5; 3'), 'right');
  assert.equal(check([2, 3], '2'), 'wrong');
  assert.equal(check([2, 3], '2; 2'), 'wrong');
});

test('разметка', () => {
  assert.match(toHtml('x^2'), /<i>x<\/i><sup>2<\/sup>/);
  assert.match(toHtml('x_1^2'), /<sub>1<\/sub><sup>2<\/sup>/);
  assert.match(toHtml('[[1|x^2]]'), /class="frac"/);
  assert.match(toHtml('√{6 + 2√{5}}'), /class="root".*class="root"/);
  assert.equal(toHtml('a < b'), '<i>a</i> &lt; <i>b</i>');
});
