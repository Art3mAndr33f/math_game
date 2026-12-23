// Конструкторы задач. Формулы пишутся простой разметкой (см. js/markup.js):
//   x^2, 2^{10}, a_1, √{x+1}, [[3|4]] — дробь.
//
// Ответ: число, строка-дробь '3/4', массив (набор чисел в любом порядке)
// или pick('верно', 'неверно', …) — выбор из вариантов.

const make = (kind) => (id, topic, q, a, hint, sol, src = '') => ({ id, kind, topic, q, a, hint, sol, src });

/** Задача школьной программы. */
export const S = make('school');
/** Нестандартная задача. */
export const N = make('nonstandard');

export const pick = (right, ...wrong) => ({ right, wrong });
