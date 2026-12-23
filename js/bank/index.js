import g1 from './grade01.js';
import g2 from './grade02.js';
import g3 from './grade03.js';
import g4 from './grade04.js';
import g5 from './grade05.js';
import g6 from './grade06.js';
import g7 from './grade07.js';
import g8 from './grade08.js';
import g9 from './grade09.js';
import g10 from './grade10.js';
import g11 from './grade11.js';

export const BANK = { 1: g1, 2: g2, 3: g3, 4: g4, 5: g5, 6: g6, 7: g7, 8: g8, 9: g9, 10: g10, 11: g11 };
export const GRADES = Object.keys(BANK).map(Number);

export const LEVELS = [
  { key: 'start', name: 'Начинающий', note: 'Базовые задачи по программе и простая смекалка', olympiad: false },
  { key: 'next', name: 'Продолжающий', note: 'Сложнее: несколько шагов, перебор, логика', olympiad: false },
  { key: 'city', name: 'Городская олимпиада', note: 'Муниципальный этап', olympiad: true },
  { key: 'region', name: 'Региональная олимпиада', note: 'Региональный этап', olympiad: true },
  { key: 'russia', name: 'Всероссийская олимпиада', note: 'Заключительный этап', olympiad: true },
];

export const KINDS = [
  { key: 'mix', name: 'Вперемешку' },
  { key: 'school', name: 'Школьная программа' },
  { key: 'nonstandard', name: 'Нестандартные' },
];

export const level = (key) => LEVELS.find((l) => l.key === key);

/** Все задачи банка плоским списком с классом и уровнем. */
export function allTasks() {
  return GRADES.flatMap((grade) =>
    LEVELS.flatMap(({ key }) => BANK[grade][key].map((task) => ({ ...task, grade, level: key }))));
}
