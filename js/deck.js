import { BANK, level as levelInfo } from './bank/index.js';
import { generate, hasGenerators } from './generators.js';

/** Сколько листков на каждом из трёх этапов. */
export function sheetsPerStage(level, kind) {
  return levelInfo(level).olympiad || kind === 'nonstandard' ? [2, 2, 2] : [2, 3, 4];
}

/**
 * Выдаёт задачи на листки: сначала нерешённые из банка, потом свежие от генератора,
 * и только когда всё закончилось — повторы.
 */
export function makeDeck({ grade, level, kind, solved, rng }) {
  const all = rng.shuffle(BANK[grade][level]);
  const olympiad = levelInfo(level).olympiad;
  const given = new Set();

  return function deal(slot) {
    const want = olympiad ? null : kind === 'mix' ? (slot % 3 === 0 ? 'school' : 'nonstandard') : kind;
    const pool = all.filter((t) => !want || t.kind === want);
    let task = pool.find((t) => !solved.includes(t.id) && !given.has(t.id));
    if (!task && want === 'school' && hasGenerators(grade, level)) {
      for (let i = 0; i < 30 && (!task || given.has(task.id)); i++) task = generate(grade, level, rng);
    }
    task ??= pool.find((t) => !given.has(t.id)) ?? rng.pick(pool);
    given.add(task.id);
    return task;
  };
}
