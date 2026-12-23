// Прогресс хранится в браузере ученика.
const KEY = 'maze-notebook-v1';
const EMPTY = { grade: 5, kind: 'mix', free: false, sound: true, clips: 0, solved: [], marks: {} };

function read() {
  try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { ...EMPTY }; }
}

export const store = read();

export function save(patch = {}) {
  Object.assign(store, patch);
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* приватный режим: играем без сохранения */ }
}

export const STAGES = 3;
export const markOf = (grade, level, stage) => store.marks[`${grade}:${level}:${stage}`] ?? 0;

export function setMark(grade, level, stage, mark) {
  const best = Math.max(mark, markOf(grade, level, stage));
  save({ marks: { ...store.marks, [`${grade}:${level}:${stage}`]: best } });
}

export function addSolved(id) {
  if (!store.solved.includes(id)) save({ solved: [...store.solved, id] });
}
